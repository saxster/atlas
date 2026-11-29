// node tools/gpuchecktest.mjs — Headless Chrome verification of:
// 1. All 4 WebGL2 RGBA8 shader-assertion suites + 4 negative controls (cli/gpu-checks.mjs).
// 2. examples/physics/wave-optics/ across paper-ink (bland), pencil-wash, ciechanow, moebius, and risograph mediums:
//    zero console/WebGL errors, ?render seek(t) determinism, distinct medium pixel renders,
//    and desktop (1440x900) / phone (390x844) overflow <= 1 px.
import { serve, launch } from '../cli/render.mjs';
import { runGpuChecks } from '../cli/gpu-checks.mjs';

const rows = [];
const check = (name, ok, info = '') => rows.push([ok ? 'PASS' : 'FAIL', name, info]);
const wait = ms => new Promise(r => setTimeout(r, ms));

const { server, base } = serve();
const browser = await launch();

try {
  // 1. Headless WebGL2 GPU shader assertions + negative controls
  const gpuRes = await runGpuChecks({ browser });
  for (const s of gpuRes.suites) {
    check(
      `GPU suite ${s.name}: pos=${s.posPassPixels}/${s.totalPixels} neg(${s.negChannel})=${s.negZeroPixels}/${s.totalPixels}`,
      s.passed,
      s.error || ''
    );
  }

  // 2. Wave-optics figure: load ?render once, test out-of-order determinism + live medium/quirk switching + overflow
  const p = await browser.newPage();
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });

  await p.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
  await p.goto(`${base}/examples/physics/wave-optics/?render`, { waitUntil: 'networkidle0' });
  await p.waitForFunction('typeof window.seek === "function" && window.__atlasStage');
  await p.evaluate(() => window.seek(0));
  await p.screenshot();
  await p.evaluate(async () => { await document.fonts.ready; });

  const shotAt = async t => {
    await p.evaluate(ts => window.seek(ts), t);
    await wait(80);
    return (await p.$('#gl')).screenshot({ encoding: 'base64' });
  };

  // Warm frames before comparing
  await shotAt(2.2);
  await shotAt(5.6);

  const sPencilA = await shotAt(2.2);
  const sPencil56 = await shotAt(5.6);
  const sPencilB = await shotAt(2.2);

  const captureLook = async (quirk, medium) => {
    await p.evaluate(({ q, m }) => {
      window.__atlasStage.setQuirk(q, { syncMedium: false });
      window.__atlasStage.setMedium(m);
      window.seek(2.2);
    }, { q: quirk, m: medium });
    await wait(80);
    return (await p.$('#gl')).screenshot({ encoding: 'base64' });
  };

  const sBland = await captureLook('bland', 'paper-ink');
  const sRiso = await captureLook('playful', 'risograph');
  const sMoebius = await captureLook('wild', 'moebius');
  const sCiechanow = await captureLook('atelier', 'ciechanow');

  check('wave-optics ?render seek(t) is bit-identical out-of-order and animates over time',
    sPencilA === sPencilB && sPencilA !== sPencil56);
  check('wave-optics renders distinct visual outputs across bland, pencil-wash, risograph, moebius, ciechanow',
    new Set([sBland, sPencilA, sRiso, sMoebius, sCiechanow]).size === 5);

  const deskOv = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
  await p.evaluate(() => window.seek(2.2));
  await wait(80);
  const mobOv = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

  check('wave-optics desktop/phone overflow <= 1 and zero console/WebGL errors',
    errs.length === 0 && deskOv <= 1 && mobOv <= 1,
    `errs=${errs.length} ov=${deskOv}/${mobOv} ${errs.slice(0, 2).join(' | ')}`);
  await p.close();
} finally {
  await browser.close().catch(() => {});
  server.close();
}

for (const r of rows) console.log(r.filter(Boolean).join('  '));
process.exit(rows.every(r => r[0] === 'PASS') ? 0 : 1);
