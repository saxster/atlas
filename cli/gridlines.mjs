// cli/gridlines.mjs — Automated Puppeteer optical ink-edge alignment check using engine/gridlines-probe.js.
import fs from 'node:fs';
import path from 'node:path';
import { serve, launch, open } from './render.mjs';
import { createReviewPin } from '../engine/review.js';

export async function gridlinesOnPage(page, { driftTolerance = 3, showOverlay = false, selectors = null } = {}) {
  return page.evaluate(async ({ driftTolerance, showOverlay, selectors }) => {
    const modUrl = new URL('/engine/gridlines-probe.js', location.origin).href;
    const { measureGridlines, DEFAULT_GRIDLINE_CONTAINERS } = await import(modUrl);
    return measureGridlines({
      driftTolerance,
      showOverlay,
      selectors: Array.isArray(selectors) && selectors.length ? selectors : DEFAULT_GRIDLINE_CONTAINERS,
    });
  }, { driftTolerance, showOverlay, selectors });
}

function isFigureDir(root, rel) {
  const clean = String(rel || '').replace(/^\/+|\/+$/g, '');
  if (!clean || clean === '.' || clean.endsWith('.html')) return false;
  const dir = path.resolve(root, clean);
  return fs.existsSync(path.join(dir, 'chapter.js'))
    || fs.existsSync(path.join(dir, 'world.js'))
    || fs.existsSync(path.join(dir, 'pages.js'));
}

export async function gridlines(list = ['.'], {
  root = process.cwd(),
  pins = null,
  driftTolerance = 3,
  strict = false,
  json = false,
  viewports = [[1440, 900, 'desk'], [390, 844, 'phone']],
} = {}) {
  const targets = (Array.isArray(list) && list.length ? list : ['.']).map(s => String(s));
  const { server, base } = serve(root);
  const browser = await launch();
  let findingsCount = 0;
  const results = [];

  try {
    for (const rawTarget of targets) {
      const cleanTarget = rawTarget.replace(/^\/+|\/+$/g, '') || '.';
      const asFigure = isFigureDir(root, cleanTarget);

      for (const [w, h, tag] of viewports) {
        const pageFindings = [];
        if (asFigure) {
          const R = await open(browser, base, cleanTarget, w, h);
          try {
            const pagesToCheck = Math.min(R.pages, 3);
            for (let i = 0; i < pagesToCheck; i++) {
              const t = R.mid(i);
              await R.seek(t);
              const rep = await gridlinesOnPage(R.page, { driftTolerance });
              for (const iss of rep.issues) {
                if (strict || iss.severity === 'error' || iss.severity === 'warn') {
                  pageFindings.push({ page: i, t, ...iss });
                }
                if (pins && (iss.severity === 'error' || iss.severity === 'warn')) {
                  pins.push(createReviewPin({
                    figure: cleanTarget,
                    page: i,
                    t,
                    source: 'gridlines',
                    severity: iss.severity,
                    viewport: tag,
                    selector: iss.selector,
                    xPct: iss.xPct,
                    yPct: iss.yPct,
                    text: `p${i} [${tag}] ${iss.kind}: ${iss.label} (${iss.deltaPx >= 0 ? '+' : ''}${iss.deltaPx}px ${iss.axis})`,
                  }));
                }
              }
            }
          } finally {
            await R.page.close();
          }
        } else {
          const page = await browser.newPage();
          try {
            await page.setViewport({ width: w, height: h, deviceScaleFactor: 1 });
            const urlPath = cleanTarget === '.' ? '' : (cleanTarget.endsWith('.html') ? cleanTarget : `${cleanTarget}/`);
            await page.goto(`${base}/${urlPath}`, { waitUntil: 'networkidle0' });
            await page.evaluate(() => document.fonts?.ready);
            const rep = await gridlinesOnPage(page, { driftTolerance });
            for (const iss of rep.issues) {
              if (strict || iss.severity === 'error' || iss.severity === 'warn') {
                pageFindings.push({ page: 0, t: 0, ...iss });
              }
              if (pins && (iss.severity === 'error' || iss.severity === 'warn')) {
                pins.push(createReviewPin({
                  figure: cleanTarget,
                  page: 0,
                  t: 0,
                  source: 'gridlines',
                  severity: iss.severity,
                  viewport: tag,
                  selector: iss.selector,
                  xPct: iss.xPct,
                  yPct: iss.yPct,
                  text: `[${tag}] ${iss.kind}: ${iss.label} (${iss.deltaPx >= 0 ? '+' : ''}${iss.deltaPx}px ${iss.axis})`,
                }));
              }
            }
          } finally {
            await page.close();
          }
        }

        const failHits = pageFindings.filter(f => (strict ? true : f.severity === 'error'));
        findingsCount += failHits.length;
        results.push({ target: cleanTarget, viewport: tag, issues: pageFindings });
        if (!json) {
          const summary = pageFindings.length
            ? `${pageFindings.length} GRIDLINES DRIFTS\n  ` + pageFindings.slice(0, 8).map(f => `${f.kind} ${f.deltaPx >= 0 ? '+' : ''}${f.deltaPx}px ${f.selector}`).join('\n  ')
            : 'clean';
          console.log(cleanTarget.padEnd(24), tag.padEnd(6), summary);
        }
      }
    }
  } finally {
    await browser.close();
    server.close();
  }

  if (json) console.log(JSON.stringify({ findingsCount, results }, null, 2));
  return findingsCount;
}
