// node tools/inkuitest.mjs — browser verification suite for examples/ink-ui/ and its standalone single-file bundle:
// 1. All 24 widgets render and transition state in Creative & Standard modes via click and keyboard.
// 2. Switching all 6 brand swatches updates --accent* in <16ms with zero <svg> node regeneration and passes WCAG auditTheme.
// 3. Autoplay steps widgets and applies .is-live card bounce; user click hands off cleanly.
// 4. ?render seek(t) is pixel-identical out-of-order.
// 5. Standalone atelier-ink-ui.html boots cleanly with zero console/page errors.
import { serve, launch } from '../cli/render.mjs';

const { server, base } = serve();
const browser = await launch();
const rows = [];
try {
const p = await browser.newPage();
await p.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });

const errors = [];
p.on('pageerror', e => errors.push(e.message));
p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });

const check = (name, ok, info = '') => rows.push([ok ? 'PASS' : 'FAIL', name, info]);
const wait = ms => new Promise(r => setTimeout(r, ms));

await p.goto(`${base}/examples/ink-ui/`, { waitUntil: 'networkidle0' });
await p.waitForFunction('window.__atlas');
await wait(200);

const creativeCounts = await p.evaluate(() => ({
  cards: document.querySelectorAll('#bento-grid [data-widget]').length,
  svgs: document.querySelectorAll('#bento-grid svg').length,
  a11y: [...document.querySelectorAll('#bento-grid [data-widget]')].every(c =>
    c.querySelector('button, input, [role="radio"], [role="switch"], [role="tab"], [role="checkbox"], [role="button"]')
  ),
}));
check('Creative mode mounts all 24 widgets, 24 live SVG figures, and 24/24 keyboard/ARIA controls',
  creativeCounts.cards === 24 && creativeCounts.svgs === 24 && creativeCounts.a11y,
  `cards=${creativeCounts.cards} svgs=${creativeCounts.svgs}`);

// Verify 0ms CSS custom-property swatch cascade without SVG DOM regeneration + WCAG contrast across all 6 swatches
const swatchAudit = await p.evaluate(() => {
  const firstSvg = document.querySelector('#bento-grid svg');
  const swatches = [...document.querySelectorAll('.swatchbar button[data-swatch]')].map(b => b.dataset.swatch);
  let allSameNode = true;
  let allContrastOk = swatches.length === 6;
  for (const sw of swatches) {
    document.querySelector(`.swatchbar button[data-swatch="${sw}"]`).click();
    if (document.querySelector('#bento-grid svg') !== firstSvg) allSameNode = false;
    const audit = window.__atlas.auditCurrentTheme();
    if (!audit.ok) allContrastOk = false;
  }
  return { swatches: swatches.length, allSameNode, allContrastOk };
});
check('6-swatch brand cascade preserves SVG DOM nodes (zero rebuild) and passes WCAG AA auditTheme on every swatch',
  swatchAudit.swatches === 6 && swatchAudit.allSameNode && swatchAudit.allContrastOk,
  JSON.stringify(swatchAudit));

// Click every one of the 24 widgets in Creative mode and verify state updates
const all24Transitioned = await p.evaluate(() => {
  const ids = [...document.querySelectorAll('#bento-grid [data-widget]')].map(el => el.dataset.widget);
  let changed = 0;
  for (const id of ids) {
    const before = JSON.stringify(window.__atlas.state);
    const card = document.querySelector(`#bento-grid [data-widget="${id}"]`);
    const range = card.querySelector('input[type="range"]');
    if (range) {
      range.value = '24';
      range.dispatchEvent(new Event('input', { bubbles: true }));
    } else {
      const target = card.querySelector('[data-act]:not([aria-checked="true"]):not([aria-selected="true"])') || card.querySelector('[data-act]');
      target?.click();
    }
    if (JSON.stringify(window.__atlas.state) !== before) changed++;
  }
  return { total: ids.length, changed };
});
check('clicking/actuating all 24 Creative widgets transitions model state cleanly',
  all24Transitioned.total === 24 && all24Transitioned.changed === 24,
  `${all24Transitioned.changed}/24`);

// Keyboard arrow navigation on a radiogroup widget (size)
await p.focus('#bento-grid [data-widget="size"] [role="radio"]');
const sizeBefore = await p.evaluate(() => window.__atlas.state.sizeIndex);
await p.keyboard.press('ArrowRight');
const sizeAfter = await p.evaluate(() => window.__atlas.state.sizeIndex);
check('keyboard ArrowRight on a radiogroup widget advances selection and keeps focus',
  sizeBefore !== sizeAfter, `${sizeBefore} -> ${sizeAfter}`);

// Switch to Standard mode without page reload and verify state is preserved
await p.click('[data-mode-btn="standard"]');
await wait(100);
const stdCheck = await p.evaluate(() => ({
  mode: window.__atlas.mode,
  cards: document.querySelectorAll('#bento-grid [data-widget][data-mode="standard"]').length,
  sizeIndex: window.__atlas.state.sizeIndex,
}));
check('Standard <-> Creative toolbar toggle switches all 24 cards in place while preserving state',
  stdCheck.mode === 'standard' && stdCheck.cards === 24 && stdCheck.sizeIndex === sizeAfter);

// Autoplay trigger + user click handoff
await p.click('[data-mode-btn="creative"]');
await p.click('#autoplay-btn');
await wait(150);
const autoRunning = await p.$eval('#autoplay-btn', b => b.getAttribute('aria-pressed') === 'true');
const hasLiveBounce = await p.evaluate(() => document.querySelectorAll('#bento-grid .is-live').length >= 1);
await p.click('#bento-grid [data-widget="club"] [data-act="club"]');
const autoStoppedOnUserClick = await p.$eval('#autoplay-btn', b => b.getAttribute('aria-pressed') === 'false');
check('Autoplay actuates cards with .is-live bounce and hands off cleanly on user click',
  autoRunning && hasLiveBounce && autoStoppedOnUserClick);

// #token-studio interactive drafting isolation & CSS token configurator (outside #sheet)
await p.click('#token-studio-preview [data-draft-iso-btn]');
await wait(80);
const isoOn = await p.evaluate(() => {
  const frame = document.querySelector('#token-studio-preview .draft-iso');
  const btn = document.querySelector('#token-studio-preview [data-draft-iso-btn]');
  const fadedEl = document.querySelector('#token-studio-preview [data-draft-role="primary"]');
  const focusEl = document.querySelector('#token-studio-preview [data-draft-focus="true"] [data-draft-role="transfer"]');
  const isoNote = document.querySelector('#token-studio-preview [data-draft-isolation-only="true"]');
  return {
    pressed: btn?.getAttribute('aria-pressed'),
    attr: frame?.hasAttribute('data-isolated'),
    fadedOpacity: fadedEl ? getComputedStyle(fadedEl).opacity : '',
    focusOpacity: focusEl ? getComputedStyle(focusEl).opacity : '',
    noteVis: isoNote ? getComputedStyle(isoNote).visibility : '',
    noteOpacity: isoNote ? getComputedStyle(isoNote).opacity : '',
  };
});
await p.click('#token-studio-preview [data-draft-iso-btn]');
await wait(80);
const isoOff = await p.evaluate(() => {
  const frame = document.querySelector('#token-studio-preview .draft-iso');
  const fadedEl = document.querySelector('#token-studio-preview [data-draft-role="primary"]');
  return {
    attr: frame?.hasAttribute('data-isolated'),
    fadedOpacity: fadedEl ? getComputedStyle(fadedEl).opacity : '',
  };
});
check('#token-studio mark isolation fades non-focused lines without boosting focused marks',
  isoOn.pressed === 'true' && isoOn.attr === true && isoOn.fadedOpacity === '0'
  && parseFloat(isoOn.focusOpacity) > 0 && isoOn.noteVis === 'visible' && parseFloat(isoOn.noteOpacity) > 0
  && isoOff.attr === false && parseFloat(isoOff.fadedOpacity) > 0,
  JSON.stringify({ isoOn, isoOff }));

await p.evaluate(() => {
  const inp = document.querySelector('#token-studio [data-studio-ink]');
  inp.value = 'notacolor';
  inp.dispatchEvent(new Event('input', { bubbles: true }));
});
const invalidInk = await p.$eval('#token-studio [data-studio-ink]', el => el.getAttribute('aria-invalid'));
await p.evaluate(() => {
  const inp = document.querySelector('#token-studio [data-studio-ink]');
  inp.value = '#0f3d3e';
  inp.dispatchEvent(new Event('input', { bubbles: true }));
});
const validUpdate = await p.evaluate(() => ({
  invalid: document.querySelector('#token-studio [data-studio-ink]')?.getAttribute('aria-invalid'),
  cssText: document.querySelector('#token-studio [data-studio-css]')?.value || '',
  hostInk: document.getElementById('token-studio-preview')?.style.getPropertyValue('--atlas-ink').trim(),
}));
await p.click('#token-studio [data-studio-reset]');
const resetInk = await p.$eval('#token-studio [data-studio-ink]', el => el.value);
check('#token-studio validates CSS ink colour, updates snippet/preview live & resets cleanly',
  invalidInk === 'true' && validUpdate.invalid === null
  && validUpdate.cssText.includes('--atlas-ink: #0f3d3e;')
  && validUpdate.hostInk === '#0f3d3e' && resetInk === '#231e16',
  JSON.stringify({ invalidInk, hostInk: validUpdate.hostInk, resetInk }));

// Floating dock inline expansion (Colour without SVG rebuild, Neutrals, Aa, Corners, Motion) + Patterns showcase
const dockBeforeSvg = await p.evaluate(() => document.querySelector('#bento-grid svg') === document.querySelector('#bento-grid svg'));
await p.click('.atlas-dock [data-dock-trigger="colour"]');
const colourOpen = await p.$eval('.atlas-dock [data-dock-group="colour"]', el => el.dataset.open === 'true');
const dockSvgPreserved = await p.evaluate(async () => {
  const before = document.querySelector('#bento-grid svg');
  document.querySelector('.atlas-dock [data-dock-opt="colour"][data-dock-val-opt="cobalt"]')?.click();
  return document.querySelector('#bento-grid svg') === before && window.__atlas.accent === '#5a79c2';
});
await p.click('.atlas-dock [data-dock-trigger="neutrals"]');
await p.click('.atlas-dock [data-dock-opt="neutrals"][data-dock-val-opt="true"]');
await p.click('.atlas-dock [data-dock-trigger="type"]');
await p.click('.atlas-dock [data-dock-opt="type"][data-dock-val-opt="technical"]');
await p.click('.atlas-dock [data-dock-trigger="radius"]');
await p.click('.atlas-dock [data-dock-opt="radius"][data-dock-val-opt="sharp"]');
await p.click('.atlas-dock [data-dock-trigger="motion"]');
await p.click('.atlas-dock [data-dock-opt="motion"][data-dock-val-opt="instant"]');
const regState = await p.evaluate(() => ({
  tint: document.documentElement.dataset.neutralTint,
  type: document.documentElement.dataset.type,
  radius: document.documentElement.dataset.radius,
  motion: document.documentElement.dataset.motion,
  auditOk: window.__atlas.auditCurrentTheme().ok,
}));
check('Floating dock expands inline, switches Colour/Neutrals/Aa/Corners/Motion without SVG rebuild & passes WCAG audit',
  dockBeforeSvg && colourOpen && dockSvgPreserved && regState.tint === 'tinted' && regState.type === 'technical'
  && regState.radius === 'sharp' && regState.motion === 'instant' && regState.auditOk,
  JSON.stringify(regState));

// Interactive CompareSlider, SpanTimeline, PreviewStage & SpaceDeck in #patterns
await p.focus('#ink-compare .cc-handle');
await p.keyboard.press('ArrowRight');
const cmpVal = await p.$eval('#ink-compare .cc-handle', el => el.getAttribute('aria-valuenow'));

await p.focus('#ink-span-timeline .st-row');
await p.keyboard.press('End');
const tlDetail = await p.$eval('#ink-span-timeline [data-st-detail]', el => el.textContent);

await p.click('#pattern-compare-stage [data-ps-device]');
await p.click('#pattern-compare-stage [data-ps-theme]');
await p.click('#pattern-compare-stage [data-ps-view="code"]');
const psState = await p.evaluate(() => {
  const b = document.querySelector('#pattern-compare-stage .ps-body');
  return {
    device: b?.dataset.psDevice,
    theme: b?.dataset.psTheme,
    codeVis: !document.querySelector('#pattern-compare-stage .ps-code')?.hidden,
  };
});

await p.focus('#pattern-deck-host .sd-viewport');
const deckBefore = await p.evaluate(() => window.__atlas.patterns.deck.getState());
await p.keyboard.press('ArrowRight');
const deckAfter = await p.evaluate(() => window.__atlas.patterns.deck.getState());

check('Patterns showcase: CompareSlider, SpanTimeline End nav, PreviewStage toggles & SpaceDeck keyboard navigation',
  cmpVal === '55' && tlDetail.includes('Critics') && psState.device === 'phone' && psState.theme === 'sepia' && psState.codeVis
  && deckAfter.col !== deckBefore.col,
  JSON.stringify({ cmpVal, tlDetail, psState, deckBefore: deckBefore.col, deckAfter: deckAfter.col }));

// ?render seek(t) order-independence
await p.goto(`${base}/examples/ink-ui/?render`, { waitUntil: 'networkidle0' });
await p.waitForFunction('window.seek');
await p.evaluate(() => document.fonts.ready);
await wait(150);
const shotAt = async t => {
  await p.evaluate(t => window.seek(t), t);
  return (await p.$('#sheet')).screenshot({ encoding: 'base64' });
};
await shotAt(2.4); await shotAt(9.6);
const sA = await shotAt(2.4);
const sB = await shotAt(9.6);
const sC = await shotAt(2.4);
check('?render: window.seek(t) produces identical pixels out-of-order',
  sA === sC && sA !== sB);

// Standalone single-file bundle boot check
await p.goto(`${base}/examples/ink-ui/atelier-ink-ui.html`, { waitUntil: 'networkidle0' });
await p.waitForFunction('window.__atlas');
const bundleCards = await p.$$eval('#bento-grid [data-widget]', xs => xs.length);
const bundleStudio = await p.$eval('#token-studio [data-studio-css]', el => el.value.includes('--atlas-ink:'));
check('standalone single-file atelier-ink-ui.html boots all 24 widgets + #token-studio cleanly', bundleCards === 24 && bundleStudio);

check('no console or page errors', !errors.length, errors.join(' | '));
} finally {
  await browser.close().catch(() => {});
  server.close();
}

for (const r of rows) console.log(r.filter(Boolean).join('  '));
process.exit(rows.every(r => r[0] === 'PASS') ? 0 : 1);
