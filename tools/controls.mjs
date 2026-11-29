// node tools/controls.mjs [subject/chapter] — the book's controls in a browser (needs the static server on :8137):
// Play/Pause, calm mode (?calm: still until asked), a page's parts as keyboard buttons, Esc returning focus, and
// the top bar fitting phones from 360 px, ?render determinism and ?embed. Exit 1 on any failure.
import puppeteer from 'puppeteer-core';
import { chapters as allChapters, key } from './chapters.mjs';
import { CHROME, GL_ARGS } from '../cli/chrome.mjs';

const c = key(process.argv[2] || 'physics/newton'), base = 'http://127.0.0.1:8137';
const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: GL_ARGS });
const rows = [], check = (name, ok, info = '') => rows.push([ok ? 'PASS' : 'FAIL', name, info]);
try {
const p = await browser.newPage(); await p.setViewport({ width: 1440, height: 900 });
const errors = []; p.on('pageerror', e => errors.push(e.message));
const wait = ms => new Promise(r => setTimeout(r, ms));
const open = async url => { await p.goto(base + url, { waitUntil: 'networkidle0' }); await p.waitForFunction('window.__atlas'); };
const clock = () => p.evaluate(() => __atlas.clock);

await open(`/${c}/`); await wait(600);
check('plays at once by default', await p.evaluate(() => __atlas.started) && await p.$eval('#play', e => e.getAttribute('aria-label')) === 'Pause');

await open(`/${c}/?calm&t=4.25#1`);
const c0 = await clock(); await wait(900);
check('calm: still until asked and honors ?t=4.25', Math.abs(c0 - 4.25) < 0.05 && c0 === await clock() && await p.$eval('#play', e => e.getAttribute('aria-pressed')) === 'false' && !!await p.$('#share'));
await p.click('#play'); await p.waitForFunction(c => __atlas.clock > c, { timeout: 15000 }, c0).catch(() => {}); const c1 = await clock();
check('calm: Play starts it', c1 > c0, `clock ${c1.toFixed(2)} s`);
await p.click('#play'); await wait(300); const c2 = await clock(); await wait(700);
check('Pause stops it', c2 === await clock());

// Live prefers-reduced-motion media toggle responds without reload across lifecycle, stage & #play
await open(`/${c}/`); await wait(250);
await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
await wait(120);
const redOn = await p.evaluate(() => ({
  life: window.__atlas.lifecycle?.reduced,
  stage: window.__atlas.S?.reduced,
  playHidden: document.getElementById('play')?.hidden,
}));
await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'no-preference' }]);
await wait(120);
const redOff = await p.evaluate(() => ({
  life: window.__atlas.lifecycle?.reduced,
  stage: window.__atlas.S?.reduced,
  playHidden: document.getElementById('play')?.hidden,
}));
check('live prefers-reduced-motion toggle updates lifecycle, stage.reduced & #play visibility',
  redOn.life === true && redOn.stage === true && redOn.playHidden === true
  && redOff.life === false && redOff.stage === false && redOff.playHidden === false,
  JSON.stringify({ redOn, redOff }));

// the first page with a part button: open it from the keyboard, close with Esc, focus comes back
const n = await p.evaluate(() => __atlas.N);
let page = -1;
for (let i = 0; i < n && page < 0; i++) { await p.evaluate(i => __atlas.goto(i, true), i); await wait(250); if (await p.$('#sheet .parts button')) page = i; }
check('pages list their parts as buttons', page >= 0, `first on page ${page}`);
if (page >= 0) {
  const key = await p.$eval('#sheet .parts button', b => b.dataset.part);
  await p.focus('#sheet .parts button'); await p.keyboard.press('Enter'); await wait(500);
  check('Enter on a part opens its breakdown, focus on Close', await p.evaluate(() => !document.getElementById('plate').hidden && document.activeElement.classList.contains('close')));
  await p.keyboard.press('Escape'); await wait(300);
  check('Esc closes it and focus returns to the part', await p.evaluate(k => document.getElementById('plate').hidden && document.activeElement.dataset.part === k, key));
}

// ?render: seek(t) is a pure function of t, so the same t gives the same pixels in any order
await open(`/${c}/?render`);
await p.evaluate(async () => { for (let t = 0; t <= DURATION; t += DURATION / 12) seek(t); await document.fonts.ready; }); await wait(300);   // pre-roll: fonts settle
await p.evaluate(() => seek(0)); await p.screenshot();
// the figure (canvas, labels, readout): the top bar's dots re-rasterise a few pixels differently after a repaint
const at = async t => { await p.evaluate(t => seek(t), t); return (await p.$('#right')).screenshot({ encoding: 'base64' }); };
const f1 = await at(3.2), f2 = await at(20), f3 = await at(1), f4 = await at(3.2);
check('render: seek(3.2) identical twice, out of order', f1 === f4 && f1 !== f2 && f2 !== f3);
check('render: DURATION covers every page', await p.evaluate(() => DURATION > __atlas.N * 4));

// ?embed&page=i: only the figure, held on that page, still until asked
await open(`/${c}/?embed&page=2`); await wait(500);
const e0 = await clock(); await wait(600);
check('embed: figure only, page held, calm', await p.evaluate(() => getComputedStyle(document.querySelector('.page.left')).display === 'none' && getComputedStyle(document.querySelector('.topbar')).display === 'none') &&
  await p.$eval('#pagenum', e => e.textContent.startsWith('3 /')) && e0 === await clock() && !!await p.$('.figure #play'));

// sceneReport & "See the real specimen" viewer on examples/maths/multivariable
await p.setViewport({ width: 1440, height: 900 });
await open('/examples/maths/multivariable/#3'); await wait(400);
const sr = await p.evaluate(() => window.__atlas.sceneReport({ checkIntersections: true }));
check('sceneReport: framing, occlusion, and intersections report cleanly', sr && sr.framing.inFrame && !sr.occlusion.blocked && Array.isArray(sr.intersections));
const specBtn = await p.$('#sheet .specbtn');
check('specimen: page with specimen renders "See the real specimen" button', !!specBtn);
if (specBtn) {
  await specBtn.click();
  await p.waitForFunction(() => !!document.querySelector('.specpanel .molview canvas'), { timeout: 10000 });
  await wait(300);
  check('specimen: clicking button mounts audited 3D specimen canvas in panel', await p.evaluate(() => !!document.querySelector('.specpanel .molview canvas') && document.querySelector('.specpanel .molsrc')?.textContent.includes('audit pass')));
  await p.click('.specpanel .close'); await wait(250);
  check('specimen: Close button closes panel, disposes viewer, and restores focus to .specbtn', await p.evaluate(() => !document.getElementById('specpanel') && !document.querySelector('.specpanel') && document.activeElement?.classList.contains('specbtn')));
}

// Instant search modal & 1-hop XREFS analogy spreading on /examples/
await p.goto(base + '/examples/', { waitUntil: 'networkidle0' });
await p.waitForSelector('.search-trigger');
await p.click('.search-trigger');
await p.waitForSelector('#atlas-search-input');
await p.type('#atlas-search-input', 'LC oscillations');
await wait(250);
const searchState = await p.evaluate(() => {
  const titles = [...document.querySelectorAll('#atlas-search-results .sr-title')].map(e => e.textContent);
  const whys = [...document.querySelectorAll('#atlas-search-results .sr-why')].map(e => e.textContent);
  const foot = document.querySelector('.search-modal .search-foot')?.textContent || '';
  return { titles, whys, foot };
});
check('search: modal opens on /examples/, renders keyboard legend & surfaces direct LC oscillations hit and 1-hop SHM analogy (.sr-why)',
  searchState.titles.includes('LC oscillations') && searchState.titles.includes('The SHM equation')
  && searchState.whys.some(w => w.startsWith('Compare ·')) && searchState.foot.includes('Esc'));
await p.keyboard.press('Escape');
await wait(100);

// the top bar fits phones, for every chapter at the narrowest width
const narrow = [];
for (const ch of await allChapters()) for (const w of [360, 390]) {
  await p.setViewport({ width: w, height: 800, isMobile: true, hasTouch: true });
  await open(`/${ch}/`);
  const r = await p.evaluate(() => Math.max(...[...document.querySelectorAll('.topbar > *')].filter(e => getComputedStyle(e).display !== 'none').map(e => e.getBoundingClientRect().right)));
  if (r > w) narrow.push(`${ch}@${w}: ${r.toFixed(0)}px`);
}
check('top bar fits phones (360, 390) in every chapter', !narrow.length, narrow.join(', '));
check('no page errors', !errors.length, errors.join(' | '));
} finally {
  await browser.close().catch(() => {});
}
for (const r of rows) console.log(r.filter(Boolean).join('  '));
process.exit(rows.every(r => r[0] === 'PASS') ? 0 : 1);
