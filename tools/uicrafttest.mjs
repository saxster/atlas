// node tools/uicrafttest.mjs — headless browser E2E suite for UI craft, STEM comparison charts,
// tactile controls, stress presets (?stress=demo|worst|empty|single|rtl), ?inspect Guides, and GPU .mode-pill.
import { serve, launch } from '../cli/render.mjs';

const { server, base } = serve();
const browser = await launch();
const errors = [];
const rows = [];
const check = (name, ok, info = '') => rows.push([ok ? 'PASS' : 'FAIL', name, info]);
const wait = ms => new Promise(r => setTimeout(r, ms));

try {
  // 1. Root showcase index.html (desktop + mobile 390px)
  const pRoot = await browser.newPage();
  pRoot.on('pageerror', e => errors.push(`index.html: ${e.message}`));
  pRoot.on('console', m => { if (m.type() === 'error') errors.push(`index.html: ${m.text()}`); });
  await pRoot.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
  await pRoot.goto(`${base}/index.html`, { waitUntil: 'networkidle0' });
  const rootDesk = await pRoot.evaluate(() => ({
    hasSkip: Boolean(document.querySelector('a.skip-link[href="#main"]')),
    hasMain: Boolean(document.querySelector('#main')),
    overflow: document.documentElement.scrollWidth - window.innerWidth,
  }));
  await pRoot.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
  await wait(80);
  const rootMob = await pRoot.evaluate(() => ({
    overflow: document.documentElement.scrollWidth - window.innerWidth,
  }));
  check('index.html: skip-link, #main landmark, 0 overflow on desktop (1440px) & phone (390px)',
    rootDesk.hasSkip && rootDesk.hasMain && rootDesk.overflow <= 1 && rootMob.overflow <= 1,
    `deskOverflow=${rootDesk.overflow} mobOverflow=${rootMob.overflow}`);
  await pRoot.close();

  // 2. Corner Atelier (#craft-lab + #stress-lab) at 1440x900 & 390x844
  const pInk = await browser.newPage();
  pInk.on('pageerror', e => errors.push(`ink-ui: ${e.message}`));
  pInk.on('console', m => { if (m.type() === 'error') errors.push(`ink-ui: ${m.text()}`); });
  await pInk.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
  await pInk.goto(`${base}/examples/ink-ui/`, { waitUntil: 'networkidle0' });
  await pInk.waitForFunction('window.__atlas');

  const chartsInit = await pInk.evaluate(() => ({
    bentoCount: document.querySelectorAll('#bento-grid [data-widget]').length,
    slopeLines: document.querySelectorAll('#craft-slope-host svg .slope-line').length,
    waffleCells: document.querySelectorAll('#craft-waffle-host svg .waffle-cell').length,
    brushHandles: document.querySelectorAll('#craft-brush-host [data-brush-handle]').length,
    holdBtn: Boolean(document.querySelector('#craft-hold-host [data-htc]')),
    slideTrack: Boolean(document.querySelector('#craft-slide-host [role="slider"]')),
    loupeBtn: Boolean(document.querySelector('#craft-loupe-btn')),
    digitStrips: document.querySelectorAll('#craft-digits-host .rd-strip').length,
    railTabs: document.querySelectorAll('#craft-rail-host [role="tab"]').length,
  }));

  // Brush keyboard interaction + rollDigits step + previewRail ArrowRight + slideToConfirm Enter
  await pInk.evaluate(() => document.querySelector('#craft-brush-host [data-brush-handle="start"]')?.focus());
  await pInk.keyboard.press('ArrowRight');
  await pInk.click('#craft-digit-step');
  const railFirst = await pInk.$('#craft-rail-host [role="tab"]');
  await railFirst?.focus();
  await pInk.keyboard.press('ArrowRight');
  await pInk.focus('#craft-slide-host [role="slider"]');
  await pInk.keyboard.press('End');
  await wait(140);
  const interactionsOk = await pInk.evaluate(() => ({
    brushNow: document.querySelector('#craft-brush-host [data-brush-handle="start"]')?.getAttribute('aria-valuenow'),
    digitsLabel: document.querySelector('#craft-digits-host .rd-wrap')?.getAttribute('aria-label') || '',
    railSecondSelected: document.querySelectorAll('#craft-rail-host [role="tab"]')[1]?.getAttribute('aria-selected'),
    slideState: document.querySelector('#craft-slide-host [data-stc]')?.dataset?.stcState,
  }));
  check('ink-ui #craft-lab: mounts STEM charts (slope/100-cell waffle/brush) & tactile controls without altering 24 bento cards',
    chartsInit.bentoCount === 24
    && chartsInit.slopeLines === 3
    && chartsInit.waffleCells === 100
    && chartsInit.brushHandles === 2
    && chartsInit.holdBtn && chartsInit.slideTrack && chartsInit.loupeBtn && chartsInit.digitStrips >= 2 && chartsInit.railTabs === 3
    && Number(interactionsOk.brushNow) === 22
    && interactionsOk.digitsLabel.includes('26')
    && interactionsOk.railSecondSelected === 'true'
    && interactionsOk.slideState === 'confirmed',
    JSON.stringify({ chartsInit, interactionsOk }));

  // Check all 5 stress modes on desktop & mobile 390px
  let stressAllClean = true;
  for (const mode of ['demo', 'worst', 'empty', 'single', 'rtl']) {
    await pInk.click(`#stress-bar [data-stress-mode="${mode}"]`);
    await pInk.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
    await wait(30);
    const st = await pInk.evaluate(() => ({
      mode: document.querySelector('#stress-stage')?.dataset?.stress,
      dir: document.querySelector('#stress-stage')?.getAttribute('dir'),
      overflow: document.documentElement.scrollWidth - window.innerWidth,
      emptyShown: Boolean(document.querySelector('#stress-stage .stress-empty')),
    }));
    await pInk.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
    if (st.mode !== mode || st.overflow > 1) stressAllClean = false;
    if (mode === 'rtl' && st.dir !== 'rtl') stressAllClean = false;
    if (mode === 'empty' && !st.emptyShown) stressAllClean = false;
  }
  check('ink-ui #stress-lab: all 5 stress modes (demo/worst/empty/single/rtl) render & stay <=1px overflow at 390px', stressAllClean);
  await pInk.close();

  // 3. Standalone atelier-ink-ui.html bundle also mounts #craft-lab cleanly
  const pBundle = await browser.newPage();
  pBundle.on('pageerror', e => errors.push(`atelier-ink-ui.html: ${e.message}`));
  await pBundle.setViewport({ width: 1280, height: 800, deviceScaleFactor: 1 });
  await pBundle.goto(`${base}/examples/ink-ui/atelier-ink-ui.html`, { waitUntil: 'networkidle0' });
  await pBundle.waitForFunction('window.__atlas');
  const bundleOk = await pBundle.evaluate(() => (
    document.querySelectorAll('#craft-waffle-host svg .waffle-cell').length === 100
    && Boolean(document.querySelector('#craft-slide-host [role="slider"]'))
    && Boolean(document.querySelector('#stress-stage'))
  ));
  check('examples/ink-ui/atelier-ink-ui.html: bundled #craft-lab & #stress-lab render with zero errors', bundleOk);
  await pBundle.close();

  // 4. ?inspect Guides toggle + 4-mode toolbar intact in explorer + .dot-tip & clipPath .mode-pill
  const pExp = await browser.newPage();
  pExp.on('pageerror', e => errors.push(`explorer ?inspect: ${e.message}`));
  await pExp.setViewport({ width: 1280, height: 800, deviceScaleFactor: 1 });
  await pExp.goto(`${base}/examples/minimal/explorer/?inspect`, { waitUntil: 'networkidle0' });
  await pExp.waitForFunction('window.__atlas');
  await wait(120);
  const modeCount = await pExp.evaluate(() => document.querySelectorAll('.atlas-ov-bar button[data-ov-mode]').length);
  await pExp.click('[data-ov-act="toggle-guides"]');
  await wait(40);
  const guidesMounted = await pExp.evaluate(() => ({
    pressed: document.querySelector('[data-ov-act="toggle-guides"]')?.getAttribute('aria-pressed'),
    hasLayer: Boolean(document.querySelector('#atlas-gridlines-layer')),
  }));
  await pExp.click('[data-ov-act="toggle-guides"]');
  const guidesCleared = await pExp.evaluate(() => !document.querySelector('#atlas-gridlines-layer'));
  await pExp.click('[data-ov-act="toggle-loupe"]');
  await wait(40);
  const loupeMounted = await pExp.evaluate(() => ({
    pressed: document.querySelector('[data-ov-act="toggle-loupe"]')?.getAttribute('aria-pressed'),
    hasLoupe: Boolean(document.querySelector('.atlas-loupe')),
  }));
  await pExp.click('[data-ov-act="toggle-loupe"]');
  const loupeCleared = await pExp.evaluate(() => !document.querySelector('.atlas-loupe'));
  check('minimal/explorer/?inspect: keeps 4 ov-mode buttons & toggles #atlas-gridlines-layer + .atlas-loupe',
    modeCount === 4 && guidesMounted.pressed === 'true' && guidesMounted.hasLayer && guidesCleared
    && loupeMounted.pressed === 'true' && loupeMounted.hasLoupe && loupeCleared,
    JSON.stringify({ modeCount, guidesMounted, guidesCleared, loupeMounted, loupeCleared }));
  await pExp.close();

  const pMach = await browser.newPage();
  pMach.on('pageerror', e => errors.push(`minimal/machine: ${e.message}`));
  await pMach.setViewport({ width: 1280, height: 800, deviceScaleFactor: 1 });
  await pMach.goto(`${base}/examples/minimal/machine/`, { waitUntil: 'networkidle0' });
  await pMach.waitForFunction('window.__atlas');
  const pillOk = await pMach.evaluate(() => {
    const p = document.querySelector('.mode > .mode-pill');
    return Boolean(p && (p.style.clipPath || '').includes('inset('));
  });
  check('minimal/machine: .mode-pill uses GPU clip-path: inset(...) instead of layout width/height', pillOk);
  await pMach.close();

  const pBook = await browser.newPage();
  pBook.on('pageerror', e => errors.push(`minimal/book: ${e.message}`));
  await pBook.setViewport({ width: 1280, height: 800, deviceScaleFactor: 1 });
  await pBook.goto(`${base}/examples/minimal/book/`, { waitUntil: 'networkidle0' });
  await pBook.waitForFunction('window.__atlas');
  const dotOk = await pBook.evaluate(() => {
    const tip = document.querySelector('#dots button .dot-tip');
    return Boolean(tip && tip.textContent.trim().length > 0 && tip.getAttribute('aria-hidden') === 'true');
  });
  check('minimal/book: #dots buttons include aria-hidden .dot-tip chapter tooltips', dotOk);
  await pBook.close();
} finally {
  await browser.close();
  server.close();
}

check('uicrafttest: zero console or runtime page errors', errors.length === 0, errors.join(' | '));
for (const [s, n, info] of rows) console.log(`${s.padEnd(4)}  ${n}${info ? '  ' + info : ''}`);
process.exit(rows.some(([s]) => s === 'FAIL') ? 1 : 0);
