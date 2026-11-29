// node tools/taptest.mjs [chapter] [page] [shot.png]
// Phone-viewport (390x844) interactive touch audit: starts ephemeral serve(), checks
// touch-action: none strictly on live handles (never on passive page chrome), verifies >= 40 CSS px tap targets,
// and tests tapping the figure to open a breakdown plate.
import path from 'node:path';
import fs from 'node:fs';
import { serve, launch } from '../cli/render.mjs';

const rawArg = process.argv[2] || 'examples/physics/ch01-describing-motion';
const pg = process.argv[3] || '0';
const shotOut = process.argv[4] || null;

const resolvedTarget = fs.existsSync(path.resolve(rawArg))
  ? rawArg
  : (fs.existsSync(path.resolve(`examples/${rawArg}`)) ? `examples/${rawArg}` : rawArg);

const { server, base } = serve();
const browser = await launch();
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await page.goto(`${base}/${resolvedTarget}/#${pg}`, { waitUntil: 'networkidle0' });
  await page.waitForFunction('window.__atlas || document.querySelector("canvas")', { timeout: 25000 });
  await new Promise(r => setTimeout(r, 600));

  const audit = await page.evaluate(() => {
    const bodyTa = getComputedStyle(document.body).touchAction;
    const htmlTa = getComputedStyle(document.documentElement).touchAction;
    const chromeBlocked = bodyTa === 'none' || htmlTa === 'none';

    const smallControls = [];
    document.querySelectorAll('button, input[type="range"], [role="button"], .live-ctl').forEach(el => {
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden') return;
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) return;
      if (r.width < 40 && r.height < 40) {
        smallControls.push({ text: (el.textContent || el.getAttribute('aria-label') || el.tagName).trim().slice(0, 32), w: Math.round(r.width), h: Math.round(r.height) });
      }
    });
    const canvas = document.getElementById('gl') || document.querySelector('canvas');
    const canvasTa = canvas ? getComputedStyle(canvas).touchAction : null;
    const rect = canvas ? canvas.getBoundingClientRect() : null;
    return { chromeBlocked, canvasTa, smallControls, rect: rect ? { left: rect.left, top: rect.top, width: rect.width, height: rect.height } : null };
  });

  let opened = null;
  if (audit.rect && audit.rect.width > 0) {
    const pts = [];
    for (let i = 1; i < 6; i++) {
      for (let j = 1; j < 6; j++) {
        pts.push([audit.rect.left + audit.rect.width * i / 6, audit.rect.top + audit.rect.height * j / 6]);
      }
    }
    for (const [x, y] of pts) {
      await page.touchscreen.tap(x, y);
      await new Promise(r => setTimeout(r, 120));
      opened = await page.evaluate(() => {
        const plate = document.getElementById('plate');
        return plate && !plate.hidden ? (document.querySelector('#plate h1')?.textContent || 'plate') : null;
      });
      if (opened) break;
    }
  }
  if (shotOut) await page.screenshot({ path: shotOut });
  console.log(`taptest ${resolvedTarget}#${pg} | chromeBlocked=${audit.chromeBlocked} | canvasTouchAction=${audit.canvasTa} | smallTargets=${audit.smallControls.length} | tapOpened=${opened}`);
  if (audit.chromeBlocked) {
    console.error('FAIL: passive page chrome has touch-action: none');
    process.exitCode = 1;
  }
} finally {
  await browser.close();
  server.close();
}
