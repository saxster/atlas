// node tools/workbenchtest.mjs [subject/figure ...] — Course Workbench grammar browser tests:
// 1. Desktop (1440x900), mobile (390x844), narrow (320x568): zero errors, zero horizontal overflow, unclipped step rail
// 2. Navigation (#wb-next, #wb-back, [data-wb-step], ArrowRight/Left, R replay, Space pause) + HUD/diff/code/checklist/localStorage sync
// 3. Light/dark theme toggle (#wb-theme-btn) applies iso-print (#0c0d10) and system-notebook (#211e1a) dark backgrounds cleanly
// 4. Live inline scrub() + paramChip() + window.__atlas.setParam() activate overrides, update stage, and #wb-reset-params clears them
// 5. Practice tab upgrades YOU'LL LEARN goal state to data-state="own"
// 6. Cmd/Ctrl+K Quick-Finder opens, filters, and jumps steps cleanly
// 7. ?embed, ?present, ?inspect modes load with zero errors and active controls
// 8. ?render determinism: seek(t) over [2, 9, 0.5, 2] yields pixel-identical #right captures for matching t
import { serve, launch } from '../cli/render.mjs';

const FIXTURES = [
  {
    slug: 'examples/minimal/workbench',
    voice: 'iso-print',
    darkBg: 'rgb(12, 13, 16)',
    hasCode: true,
    paramStep: 2,
    paramKind: 'scrub',
    practicePick: { qi: 0, ci: 2 },
    renderTimes: [2, 5, 0.5, 2],
  },
  {
    slug: 'examples/systems/load-balancing',
    voice: 'system-notebook',
    darkBg: 'rgb(33, 30, 26)',
    hasCode: false,
    paramStep: 4,
    paramKind: 'chip',
    practicePick: { qi: 0, ci: 1 },
    renderTimes: [2, 9, 0.5, 2],
  },
  {
    slug: 'examples/systems/consistent-hashing',
    voice: 'iso-print',
    darkBg: 'rgb(12, 13, 16)',
    hasCode: true,
    paramStep: 5,
    paramKind: 'chip',
    practicePick: { qi: 0, ci: 1 },
    renderTimes: [2, 9, 0.5, 2],
  },
];

const reqArgs = process.argv.slice(2).filter(Boolean);
const targets = reqArgs.length
  ? FIXTURES.filter(f => reqArgs.some(a => f.slug.includes(a)))
  : FIXTURES;

if (!targets.length) {
  console.error('No matching workbench fixture for args:', reqArgs.join(', '));
  process.exit(1);
}

const rows = [];
const check = (name, ok, info = '') => rows.push([ok ? 'PASS' : 'FAIL', name, info]);
const wait = ms => new Promise(r => setTimeout(r, ms));

const { server, base } = serve();
const browser = await launch();

try {
  const p = await browser.newPage();
  const runtimeErrors = [];
  p.on('pageerror', e => runtimeErrors.push(`pageerror: ${e.message}`));
  p.on('console', m => {
    if (m.type() === 'error') runtimeErrors.push(`console: ${m.text()}`);
  });

  for (const fx of targets) {
    const errStart = runtimeErrors.length;
    const url = `${base}/${fx.slug}/`;

    // A. Responsive overflow & unclipped step-rail geometry
    await p.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
    await p.goto(url, { waitUntil: 'networkidle0' });
    await p.waitForFunction('window.__atlas && window.__atlas.kind === "workbench"');
    await wait(220);

    const desktopGeo = await p.evaluate(() => {
      const ov = document.documentElement.scrollWidth - window.innerWidth;
      const rail = document.getElementById('wb-rail');
      const nodes = [...document.querySelectorAll('.wb-step-node')];
      const rRect = rail ? rail.getBoundingClientRect() : null;
      const firstRect = nodes[0]?.getBoundingClientRect();
      const lastRect = nodes[nodes.length - 1]?.getBoundingClientRect();
      const labelsOk = nodes.length > 0 && nodes.every(n => {
        const lbl = n.querySelector('.wb-step-lbl');
        const br = n.getBoundingClientRect();
        return br.width >= 30 && br.height >= 24 && (!lbl || (lbl.scrollWidth <= lbl.clientWidth + 2));
      });
      const edgesUnclipped = Boolean(
        rail && rRect && firstRect && lastRect
        && (rail.scrollWidth <= rail.clientWidth + 2
          ? (firstRect.left >= rRect.left - 1 && lastRect.right <= rRect.right + 1)
          : (firstRect.width > 0 && lastRect.width > 0))
      );
      return {
        ov,
        steps: nodes.length,
        labelsOk,
        edgesUnclipped,
        voice: document.documentElement.dataset.voice,
      };
    });
    check(`${fx.slug}: desktop 1440x900 overflow <= 1 & step rail unclipped (${desktopGeo.steps} steps)`,
      desktopGeo.ov <= 1 && desktopGeo.labelsOk && desktopGeo.edgesUnclipped && desktopGeo.voice === fx.voice,
      JSON.stringify(desktopGeo));

    for (const vp of [{ w: 390, h: 844, name: 'mobile 390x844' }, { w: 320, h: 568, name: 'narrow 320x568' }]) {
      await p.setViewport({ width: vp.w, height: vp.h, deviceScaleFactor: 1 });
      await wait(120);
      const mGeo = await p.evaluate(() => ({
        ov: document.documentElement.scrollWidth - window.innerWidth,
        menuVisible: getComputedStyle(document.getElementById('wb-menu-btn')).display !== 'none',
        stageH: document.getElementById('right')?.getBoundingClientRect().height || 0,
      }));
      check(`${fx.slug}: ${vp.name} overflow <= 1 & stage visible`,
        mGeo.ov <= 1 && mGeo.menuVisible && mGeo.stageH > 120,
        JSON.stringify(mGeo));
    }

    // Back to desktop for interactive suite
    await p.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
    await p.evaluate(() => localStorage.clear());
    await p.goto(url, { waitUntil: 'networkidle0' });
    await p.waitForFunction('window.__atlas && window.__atlas.kind === "workbench"');
    await wait(180);

    // B. Navigation (#wb-next, [data-wb-step], #wb-back, ArrowRight/Left, R, Space) + state sync
    const step0Hud = await p.$eval('#wb-hud', el => el.textContent.trim());
    await p.click('#wb-next');
    await wait(160);
    const step1 = await p.evaluate(() => ({
      step: window.__atlas.state.step,
      hud: document.getElementById('wb-hud')?.textContent?.trim() || '',
      hasDiffBody: Boolean(document.querySelector('.tk-diffs-body .tk-diff-row')),
      activeCodeLines: document.querySelectorAll('.tk-code-line.is-active').length,
      seenGoals: document.querySelectorAll('.tk-learn-item[data-state="seen"]').length,
    }));

    await p.click('[data-wb-step="2"]');
    await wait(160);
    const step2Val = await p.evaluate(() => window.__atlas.state.step);

    await p.click('#wb-back');
    await wait(120);
    const afterBack = await p.evaluate(() => window.__atlas.state.step);

    await p.keyboard.press('ArrowRight');
    await wait(100);
    const afterArrowR = await p.evaluate(() => window.__atlas.state.step);

    await p.keyboard.press('ArrowLeft');
    await wait(100);
    const afterArrowL = await p.evaluate(() => window.__atlas.state.step);

    await p.keyboard.press('Space');
    await wait(80);
    const pausedAfterSpace = await p.evaluate(() => window.__atlas.state.paused);
    await p.keyboard.press('Space');
    await wait(80);

    await wait(240);
    await p.keyboard.press('r');
    await wait(60);
    const clockAfterR = await p.evaluate(() => window.__atlas.clock);

    // Visit remaining steps so curriculum completion writes localStorage
    const totalSteps = await p.evaluate(() => window.__atlas.N);
    for (let si = 0; si < totalSteps; si++) {
      await p.click(`[data-wb-step="${si}"]`);
      await wait(60);
    }
    const storedProgress = await p.evaluate(() => {
      const keys = Object.keys(localStorage).filter(k => k.startsWith('atlas:wb:progress:'));
      return keys.length ? JSON.parse(localStorage.getItem(keys[0]) || '[]') : [];
    });

    check(`${fx.slug}: nav controls, arrows, Space/R, HUD, diffs, code highlight, checklist & progress sync`,
      step1.step === 1
      && step1.hud.length > 0 && step1.hud !== step0Hud
      && step1.hasDiffBody
      && (!fx.hasCode || step1.activeCodeLines >= 1)
      && step1.seenGoals >= 1
      && step2Val === 2 && afterBack === 1 && afterArrowR === 2 && afterArrowL === 1
      && pausedAfterSpace === true
      && clockAfterR < 0.25
      && Array.isArray(storedProgress) && storedProgress.length >= 1,
      JSON.stringify({ step1, step2Val, afterBack, afterArrowR, afterArrowL, pausedAfterSpace, clockAfterR, storedProgress }));

    // C. Light / Dark theme toggle
    await p.click('#wb-theme-btn');
    await wait(140);
    const darkCheck = await p.evaluate(() => ({
      theme: document.documentElement.dataset.theme,
      bodyBg: getComputedStyle(document.body).backgroundColor,
    }));
    await p.click('#wb-theme-btn');
    await wait(140);
    const lightCheck = await p.evaluate(() => ({
      theme: document.documentElement.dataset.theme,
    }));
    check(`${fx.slug}: #wb-theme-btn toggles dark (${fx.darkBg}) and back to light cleanly`,
      darkCheck.theme === 'dark' && darkCheck.bodyBg === fx.darkBg && lightCheck.theme === 'light',
      JSON.stringify({ darkCheck, lightCheck }));

    // D. Inline scrub() / paramChip() + #wb-reset-params
    await p.click(`[data-wb-step="${fx.paramStep}"]`);
    await wait(120);
    const beforeSvg = await p.$eval('#wb-svg-wrap', el => el.innerHTML);
    let domInteracted = false;
    if (fx.paramKind === 'scrub') {
      const sc = await p.$('.tk-scrub[data-param]');
      if (sc) {
        await sc.focus();
        await p.keyboard.press('ArrowRight');
        domInteracted = true;
      }
    } else {
      const chip = await p.$('.tk-param[data-param]');
      if (chip) {
        await chip.click();
        domInteracted = true;
      }
    }
    await wait(120);
    const afterDomSvg = await p.$eval('#wb-svg-wrap', el => el.innerHTML);
    const resetVisible = Boolean(await p.$('#wb-reset-params'));
    if (resetVisible) {
      await p.click('#wb-reset-params');
      await wait(100);
    }
    const resetGone = !(await p.$('#wb-reset-params'));
    await p.evaluate(() => window.__atlas.setParam('__probeOverride', 42));
    await wait(80);
    const apiResetVisible = Boolean(await p.$('#wb-reset-params'));
    if (apiResetVisible) await p.click('#wb-reset-params');
    check(`${fx.slug}: inline ${fx.paramKind} + __atlas.setParam triggers live override & #wb-reset-params clears`,
      domInteracted && beforeSvg !== afterDomSvg && resetVisible && resetGone && apiResetVisible,
      JSON.stringify({ domInteracted, svgChanged: beforeSvg !== afterDomSvg, resetVisible, resetGone, apiResetVisible }));

    // E. Practice tab grades answer & upgrades YOU'LL LEARN to data-state="own"
    await p.click('[data-wb-mode="practice"]');
    await wait(120);
    await p.click(`[data-pq="${fx.practicePick.qi}"][data-pc="${fx.practicePick.ci}"]`);
    await wait(120);
    const practiceRes = await p.evaluate(qi => ({
      whyText: document.querySelector(`[data-pcard="${qi}"] .wb-q-why`)?.textContent || '',
      owned: document.querySelectorAll('.tk-learn-item[data-state="own"]').length,
    }), fx.practicePick.qi);
    check(`${fx.slug}: Practice grading verifies answer & upgrades checklist to data-state="own"`,
      practiceRes.whyText.includes('Verified.') && practiceRes.owned >= 1,
      JSON.stringify(practiceRes));

    // F. Cmd/Ctrl+K Quick-Finder modal
    await p.click('[data-wb-mode="learn"]');
    await wait(80);
    await p.click('#wb-search-btn');
    await wait(100);
    const finderOpen = await p.$eval('#wb-finder-backdrop', el => !el.hidden);
    await p.type('#wb-finder-in', '1');
    await wait(80);
    const finderItems = await p.$$eval('.wb-finder-item', els => els.length);
    await p.keyboard.press('Enter');
    await wait(120);
    const finderClosedAfterEnter = await p.$eval('#wb-finder-backdrop', el => el.hidden);
    check(`${fx.slug}: Quick-Finder opens, filters (${finderItems} match), jumps on Enter & closes`,
      finderOpen && finderItems >= 1 && finderClosedAfterEnter,
      JSON.stringify({ finderOpen, finderItems, finderClosedAfterEnter }));

    // G. ?embed, ?present, ?inspect modes
    await p.goto(`${url}?embed`, { waitUntil: 'networkidle0' });
    await p.waitForFunction('window.__atlas');
    const embedOk = await p.evaluate(() => document.documentElement.classList.contains('embed')
      && getComputedStyle(document.querySelector('.wb-topbar')).display === 'none');

    await p.goto(`${url}?present`, { waitUntil: 'networkidle0' });
    await p.waitForFunction('window.__atlas && window.__atlas.present');
    const presentOk = await p.evaluate(() => Boolean(document.querySelector('.prs-shell') || document.body.dataset.present));

    await p.goto(`${url}?inspect`, { waitUntil: 'networkidle0' });
    await p.waitForFunction('window.__atlas && window.__atlas.overlay');
    const inspectOk = await p.evaluate(() => Boolean(document.querySelector('.atlas-ov-root, .atlas-inspector, [data-atlas-review]')));

    check(`${fx.slug}: ?embed, ?present, ?inspect modes load cleanly`,
      embedOk && presentOk && inspectOk,
      JSON.stringify({ embedOk, presentOk, inspectOk }));

    // H. ?render pixel-for-pixel determinism across non-monotonic seek(t)
    await p.goto(`${url}?render`, { waitUntil: 'networkidle0' });
    await p.waitForFunction('typeof window.seek === "function" && window.DURATION > 0');
    await p.evaluate(async () => {
      for (let t = 0; t <= window.DURATION; t += window.DURATION / 10) window.seek(t);
      await document.fonts.ready;
    });
    await wait(240);
    const capAt = async t => {
      await p.evaluate(v => window.seek(v), t);
      await wait(40);
      return (await p.$('#right')).screenshot({ encoding: 'base64' });
    };
    for (const wt of fx.renderTimes.slice(0, 3)) await capAt(wt);
    await p.evaluate(() => document.fonts.ready);
    await wait(160);
    const [t0, t1, t2, t3] = fx.renderTimes;
    const a = await capAt(t0);
    const b = await capAt(t1);
    const c = await capAt(t2);
    const d = await capAt(t3);
    check(`${fx.slug}: ?render deterministic seek(${JSON.stringify(fx.renderTimes)}) (a===d && a!==b && b!==c)`,
      a === d && a !== b && b !== c,
      `a===d:${a === d} a!==b:${a !== b} b!==c:${b !== c}`);

    const fxErrors = runtimeErrors.slice(errStart);
    check(`${fx.slug}: zero uncaught runtime or console errors`,
      fxErrors.length === 0,
      fxErrors.join(' | '));
  }
} finally {
  await browser.close();
  server.close();
}

for (const r of rows) console.log(r.filter(Boolean).join('  '));
process.exit(rows.every(r => r[0] === 'PASS') ? 0 : 1);
