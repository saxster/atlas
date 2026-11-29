// cli/perf.mjs — Budgeted median-of-3 browser performance telemetry & gate (FCP, CLS, long tasks, FPS, script bytes).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { serve, launch } from './render.mjs';

export const DEFAULT_PERF_BUDGETS = Object.freeze({
  fcpMs: 1800,
  cls: 0.08,
  longTaskMs: 120,
  minFps: 45,
  maxLayoutShiftCount: 8,
  scriptBytes: 600000,
});

export function median(values = []) {
  const nums = (Array.isArray(values) ? values : [])
    .map(Number)
    .filter(n => Number.isFinite(n))
    .sort((a, b) => a - b);
  if (!nums.length) return 0;
  const mid = nums.length >> 1;
  return nums.length % 2 ? nums[mid] : (nums[mid - 1] + nums[mid]) * 0.5;
}

export function getHostLoadRatio() {
  const cores = Math.max(1, os.cpus()?.length || 1);
  const load1 = Number(os.loadavg?.()?.[0]) || 0;
  return +(load1 / cores).toFixed(3);
}

export function evaluatePerfBudgets(sample = {}, budgets = DEFAULT_PERF_BUDGETS, opts = {}) {
  const b = { ...DEFAULT_PERF_BUDGETS, ...(budgets || {}) };
  const loadRatio = Number.isFinite(Number(opts.loadRatio)) ? Number(opts.loadRatio) : getHostLoadRatio();
  const cpuBusy = loadRatio > 0.50;

  const checks = [
    {
      metric: 'cls',
      actual: +(Number(sample.cls) || 0).toFixed(4),
      budget: b.cls,
      cpuSensitive: false,
      ok: (Number(sample.cls) || 0) <= b.cls,
    },
    {
      metric: 'maxLayoutShiftCount',
      actual: Math.round(Number(sample.layoutShiftCount) || 0),
      budget: b.maxLayoutShiftCount,
      cpuSensitive: false,
      ok: (Number(sample.layoutShiftCount) || 0) <= b.maxLayoutShiftCount,
    },
    {
      metric: 'scriptBytes',
      actual: Math.round(Number(sample.scriptBytes) || 0),
      budget: b.scriptBytes,
      cpuSensitive: false,
      ok: (Number(sample.scriptBytes) || 0) <= b.scriptBytes,
    },
    {
      metric: 'fcpMs',
      actual: Math.round(Number(sample.fcpMs) || 0),
      budget: b.fcpMs,
      cpuSensitive: true,
      ok: (Number(sample.fcpMs) || 0) <= b.fcpMs,
    },
    {
      metric: 'longTaskMs',
      actual: Math.round(Number(sample.longTaskMs) || 0),
      budget: b.longTaskMs,
      cpuSensitive: true,
      ok: (Number(sample.longTaskMs) || 0) <= b.longTaskMs,
    },
    {
      metric: 'minFps',
      actual: +(Number(sample.fps) || 0).toFixed(1),
      budget: b.minFps,
      cpuSensitive: true,
      ok: (Number(sample.fps) || 0) >= b.minFps,
    },
  ];

  const evaluated = checks.map(c => {
    if (c.ok) return { ...c, status: 'pass' };
    if (c.cpuSensitive && cpuBusy) return { ...c, status: 'advisory', reason: `host CPU load ${loadRatio} > 0.50` };
    return { ...c, status: 'fail' };
  });

  const hardFailures = evaluated.filter(c => c.status === 'fail');
  const advisories = evaluated.filter(c => c.status === 'advisory');
  return {
    pass: hardFailures.length === 0,
    advisoryOnly: hardFailures.length === 0 && advisories.length > 0,
    cpuBusy,
    loadRatio,
    checks: evaluated,
    failures: hardFailures,
    advisories,
    metrics: sample,
  };
}

function targetToUrlPath(target) {
  const clean = String(target || '.').replace(/^\/+|\/+$/g, '');
  if (!clean || clean === '.') return '';
  if (clean.endsWith('.html')) return clean;
  return `${clean}/`;
}

export async function measurePerf(target = '.', {
  runs = 3,
  width = 1280,
  height = 800,
  budgets = DEFAULT_PERF_BUDGETS,
  root = process.cwd(),
  loadRatio = null,
} = {}) {
  const count = Math.max(1, Math.min(7, Number(runs) || 3));
  const { server, base } = serve(root);
  const browser = await launch();
  const samples = [];
  const urlPath = targetToUrlPath(target);

  try {
    for (let r = 0; r < count; r++) {
      const page = await browser.newPage();
      try {
        await page.setViewport({ width, height, deviceScaleFactor: 1 });
        await page.evaluateOnNewDocument(() => {
          window.__atlasPerf = { cls: 0, layoutShiftCount: 0, longTaskMs: 0, fcpMs: 0 };
          try {
            new PerformanceObserver(list => {
              for (const entry of list.getEntries()) {
                if (!entry.hadRecentInput) {
                  window.__atlasPerf.cls += entry.value || 0;
                  window.__atlasPerf.layoutShiftCount += 1;
                }
              }
            }).observe({ type: 'layout-shift', buffered: true });
          } catch {}
          try {
            new PerformanceObserver(list => {
              for (const entry of list.getEntries()) {
                window.__atlasPerf.longTaskMs = Math.max(window.__atlasPerf.longTaskMs, entry.duration || 0);
              }
            }).observe({ type: 'longtask', buffered: true });
          } catch {}
          try {
            new PerformanceObserver(list => {
              for (const entry of list.getEntries()) {
                if (entry.name === 'first-contentful-paint') {
                  window.__atlasPerf.fcpMs = Math.max(window.__atlasPerf.fcpMs, entry.startTime || 0);
                }
              }
            }).observe({ type: 'paint', buffered: true });
          } catch {}
        });

        await page.goto(`${base}/${urlPath}`, { waitUntil: 'networkidle0' });
        await page.evaluate(() => document.fonts?.ready);
        const s = await page.evaluate(async () => {
          const perf = window.__atlasPerf || { cls: 0, layoutShiftCount: 0, longTaskMs: 0, fcpMs: 0 };
          const paint = performance.getEntriesByType('paint').find(e => e.name === 'first-contentful-paint');
          const fcpMs = perf.fcpMs || paint?.startTime || 0;
          const scripts = performance.getEntriesByType('resource').filter(r => r.initiatorType === 'script');
          const scriptBytes = scripts.reduce((sum, r) => sum + (r.encodedBodySize || r.transferSize || 0), 0);

          const fps = await new Promise(resolve => {
            const times = [];
            const start = performance.now();
            function tick(now) {
              times.push(now);
              if (now - start >= 360 || times.length >= 24) {
                const elapsed = Math.max(16, times[times.length - 1] - times[0]);
                const frames = Math.max(1, times.length - 1);
                resolve((frames * 1000) / elapsed);
                return;
              }
              requestAnimationFrame(tick);
            }
            requestAnimationFrame(tick);
          });

          return {
            fcpMs: +fcpMs.toFixed(1),
            cls: +perf.cls.toFixed(4),
            layoutShiftCount: perf.layoutShiftCount,
            longTaskMs: +perf.longTaskMs.toFixed(1),
            fps: +Math.min(120, fps).toFixed(1),
            scriptBytes,
          };
        });
        samples.push(s);
      } finally {
        await page.close();
      }
    }
  } finally {
    await browser.close();
    server.close();
  }

  const medSample = {
    fcpMs: +median(samples.map(x => x.fcpMs)).toFixed(1),
    cls: +median(samples.map(x => x.cls)).toFixed(4),
    layoutShiftCount: Math.round(median(samples.map(x => x.layoutShiftCount))),
    longTaskMs: +median(samples.map(x => x.longTaskMs)).toFixed(1),
    fps: +median(samples.map(x => x.fps)).toFixed(1),
    scriptBytes: Math.round(median(samples.map(x => x.scriptBytes))),
  };
  const evalResult = evaluatePerfBudgets(medSample, budgets, { loadRatio });
  return {
    target,
    runs: count,
    samples,
    median: medSample,
    ...evalResult,
  };
}

export function parseRefSpec(refStr) {
  if (!refStr || typeof refStr !== 'string') return null;
  const [figAndPage, tPart] = refStr.split('@');
  const [figure, pageStr] = figAndPage.split(':');
  return {
    figure: figure?.trim() || '',
    page: pageStr !== undefined ? Math.max(0, Number(pageStr) || 0) : null,
    t: tPart !== undefined ? Number(tPart) : null,
  };
}

export async function perfCli(targets = ['.'], {
  budgetsPath = null,
  runs = 3,
  json = false,
  ref = null,
  windowSec = 0.5,
  root = process.cwd(),
} = {}) {
  let budgets = { ...DEFAULT_PERF_BUDGETS };
  if (budgetsPath) {
    const abs = path.resolve(root, budgetsPath);
    if (fs.existsSync(abs)) budgets = { ...budgets, ...JSON.parse(fs.readFileSync(abs, 'utf8')) };
  }
  const refParsed = parseRefSpec(ref);
  let refReport = null;
  if (refParsed && refParsed.figure) {
    refReport = await measurePerf(refParsed.figure, { runs, budgets, root });
  }
  const list = Array.isArray(targets) && targets.length ? targets : ['.'];
  const reports = [];
  for (const t of list) {
    const r = await measurePerf(t, { runs, budgets, root });
    if (refReport) {
      r.refComparison = {
        ref: refParsed,
        windowSec: Number(windowSec) || 0.5,
        fcpDeltaMs: +(r.median.fcpMs - refReport.median.fcpMs).toFixed(1),
        fpsDelta: +(r.median.fps - refReport.median.fps).toFixed(1),
        scriptDeltaKB: Math.round((r.median.scriptBytes - refReport.median.scriptBytes) / 1024),
      };
    }
    reports.push(r);
  }
  const ok = reports.every(r => r.pass);
  if (json) {
    console.log(JSON.stringify({ ok, budgets, ref: refReport, reports }, null, 2));
  } else {
    for (const r of reports) {
      const m = r.median;
      const status = r.pass ? (r.advisoryOnly ? 'WARN(cpu)' : 'PASS') : 'FAIL';
      const refTag = r.refComparison
        ? `  [vs ${r.refComparison.ref.figure} ΔFCP=${r.refComparison.fcpDeltaMs >= 0 ? '+' : ''}${r.refComparison.fcpDeltaMs}ms ΔFPS=${r.refComparison.fpsDelta >= 0 ? '+' : ''}${r.refComparison.fpsDelta}]`
        : '';
      console.log(`${status.padEnd(10)} ${r.target.padEnd(22)} FCP=${m.fcpMs}ms  CLS=${m.cls}  LT=${m.longTaskMs}ms  FPS=${m.fps}  JS=${Math.round(m.scriptBytes / 1024)}KB  (load=${r.loadRatio})${refTag}`);
      for (const f of r.failures) {
        console.log(`  FAIL ${f.metric}: actual=${f.actual} > budget=${f.budget}`);
      }
      for (const a of r.advisories) {
        console.log(`  ADVISORY ${a.metric}: actual=${a.actual} (${a.reason})`);
      }
    }
  }
  return ok ? 0 : 1;
}
