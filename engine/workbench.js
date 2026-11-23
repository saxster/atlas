// Course Workbench Grammar for @saxster/atlas (zero top-level Three.js imports).
// Combines a collapsible module tree + progress tracker, center isometric/3D stage with live HUD & horizontal
// stepper, and a right pedagogical rail with beat badges, auto-computed step diffs, synchronized pseudocode,
// progressive YOU'LL LEARN objectives (moments.js), live scrubbable overrides, and integrated Practice checks.
import {
  bindProse, codeBlock, diffList, diffStepState,
  beatBadge, calloutBox, learnChecklist, stateTable,
} from './prose.js';
import { interpViewBox } from './chart.js';
import { clamp, clamp01, smooth } from './motion.js';
import {
  applyVoice, resolveVoice, deriveAccentTokens, applyAccentTokens,
  parseColor, srgbLuminance,
} from './theme.js';
import { computeOutcome } from './moments.js';
import { mountPresentMode } from './present.js';
import { mountStageOverlay, decodeReviewPins } from './review.js';

const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const clampNum = (v, lo, hi) => Math.min(hi, Math.max(lo, Number(v) || 0));

const THEME_KEY = 'atlas:wb:theme';
const PROGRESS_PREFIX = 'atlas:wb:progress:';

// ---------- Pure Node-testable helpers ----------

export function computeWorkbenchTour(steps = [], { dwell = 3.2, transition = 0.6 } = {}) {
  const list = Array.isArray(steps) && steps.length ? steps : [{ id: 'step-1', label: 'Step 1' }];
  const dwells = list.map(s => Math.max(0.4, Number(s?.play ?? dwell) || dwell));
  const starts = [];
  let acc = 0;
  for (const d of dwells) {
    starts.push(acc);
    acc += d;
  }
  const duration = Math.max(0.4, acc);
  const at = t => {
    const clamped = clamp(Number(t) || 0, 0, duration);
    let idx = list.length - 1;
    for (let i = 0; i < list.length; i++) {
      if (clamped < starts[i] + dwells[i] || i === list.length - 1) {
        idx = i;
        break;
      }
    }
    const localT = clamp(clamped - starts[idx], 0, dwells[idx]);
    const tr = Math.min(Math.max(0.01, transition), dwells[idx]);
    const transU = clamp01(localT / tr);
    return {
      step: idx,
      prevStep: Math.max(0, idx - 1),
      localT,
      transU,
      progress: localT / dwells[idx],
    };
  };
  return { starts, dwells, duration, at };
}

export function normalizeCurriculum(curriculum = null, currentId = '') {
  const rawMods = Array.isArray(curriculum?.modules) && curriculum.modules.length
    ? curriculum.modules
    : [{
        id: 'module-1',
        title: curriculum?.moduleTitle || '01. Lesson',
        lessons: [{ id: currentId || 'lesson-1', title: curriculum?.title || 'Interactive Lesson', href: './' }],
      }];
  const modules = rawMods.map((m, mi) => ({
    id: String(m.id || `mod-${mi + 1}`),
    title: String(m.title || `Module ${mi + 1}`),
    lessons: (Array.isArray(m.lessons) ? m.lessons : []).map((l, li) => ({
      id: String(l.id || `lesson-${mi + 1}-${li + 1}`),
      title: String(l.title || `Lesson ${li + 1}`),
      href: String(l.href || './'),
      moduleId: String(m.id || `mod-${mi + 1}`),
    })),
  }));
  const lessons = modules.flatMap(m => m.lessons);
  const activeLessonIndex = Math.max(0, lessons.findIndex(l => l.id === currentId));
  const activeLesson = lessons[activeLessonIndex] || lessons[0] || null;
  const activeModuleIndex = Math.max(0, modules.findIndex(m => m.id === activeLesson?.moduleId));
  const activeMod = modules[activeModuleIndex] || modules[0];
  const lessonNumberInModule = activeMod
    ? Math.max(1, activeMod.lessons.findIndex(l => l.id === activeLesson?.id) + 1)
    : 1;
  return {
    courseId: String(curriculum?.courseId || 'atlas-course'),
    title: String(curriculum?.title || 'Course'),
    modules,
    lessons,
    totalLessons: lessons.length,
    activeModuleIndex,
    activeLessonIndex,
    moduleLessonCount: activeMod?.lessons?.length || 1,
    lessonNumberInModule,
  };
}

export function computeWorkbenchProgress(courseId = 'atlas-course', completedIds = [], total = 1) {
  const safeTotal = Math.max(1, Math.floor(Number(total) || 1));
  const uniq = [...new Set((Array.isArray(completedIds) ? completedIds : [...(completedIds || [])]).map(String).filter(Boolean))];
  const done = Math.min(safeTotal, uniq.length);
  return {
    courseId: String(courseId || 'atlas-course'),
    done,
    total: safeTotal,
    pct: Math.round((done / safeTotal) * 100),
    ids: uniq.slice(0, safeTotal),
  };
}

export function buildStepOutcome(steps = [], visitedSteps = new Set(), solvedSkills = new Set(), goals = []) {
  const list = Array.isArray(goals) && goals.length
    ? goals
    : (Array.isArray(steps) ? steps : []).map((s, idx) => ({
        id: s.goalId || s.id || `goal-${idx}`,
        text: s.goal || s.title || s.label || `Step ${idx + 1}`,
        fromStep: idx,
        skill: s.skill || s.goalId || s.id || `goal-${idx}`,
      }));
  const visited = visitedSteps instanceof Set ? visitedSteps : new Set(visitedSteps || []);
  const solved = solvedSkills instanceof Set ? solvedSkills : new Set(solvedSkills || []);
  const focuses = list.map(g => ({ id: g.id, goals: [g.text] }));
  const skills = list.map(g => ({ id: g.skill || g.id, title: g.text, focuses: [g.id] }));
  const learning = [];
  for (const g of list) {
    const stepReq = Number.isFinite(g.fromStep) ? g.fromStep : 0;
    const isSeen = [...visited].some(idx => idx >= stepReq);
    if (isSeen) {
      learning.push({ focus: g.id, interpretation: 'acknowledged', evidence: `Step ${stepReq + 1}` });
    }
    if (solved.has(g.id) || (g.skill && solved.has(g.skill))) {
      learning.push({ focus: g.id, interpretation: 'understood', assisted: false, evidence: 'Practice verified' });
    }
  }
  const outcome = computeOutcome({ lessonId: 'workbench', skills, focuses, learning });
  const statesById = {};
  list.forEach((g, idx) => {
    const row = outcome.skills[idx];
    statesById[g.id] = row?.state === 'own' ? 'own' : row?.state === 'seen' || row?.state === 'help' ? 'seen' : 'none';
  });
  return { outcome, statesById, goals: list };
}

function readLocalSet(key) {
  try {
    const raw = localStorage.getItem(key);
    const arr = raw ? JSON.parse(raw) : [];
    return new Set(Array.isArray(arr) ? arr.map(String) : []);
  } catch { return new Set(); }
}

function writeLocalSet(key, set) {
  try { localStorage.setItem(key, JSON.stringify([...set])); } catch {}
}

function applyWorkbenchTheme(voiceId, themeMode) {
  const root = document.documentElement;
  const voice = resolveVoice(voiceId);
  root.dataset.voice = voice.id;
  root.dataset.theme = themeMode;
  if (themeMode === 'dark') {
    applyVoice(root, voice.id, { setSurfaces: false, syncMotion: true });
    for (const p of ['--page', '--card', '--board', '--faint', '--muted', '--text', '--strong', '--ink-line',
      '--accent', '--accent-mid', '--accent-deep', '--accent-soft', '--accent-ink', '--accent-on', '--accent-tone-40', '--accent-tone-90']) {
      root.style.removeProperty(p);
    }
    if (voice.id !== 'iso-print' && voice.id !== 'system-notebook') {
      const darkTok = deriveAccentTokens(voice.accent, {
        page: '#111214', card: '#191a1e', ink: '#f2f0ea', tintNeutrals: true,
      });
      applyAccentTokens(root, darkTok, { tintNeutrals: false });
    }
    root.style.colorScheme = 'dark';
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', voice.id === 'system-notebook' ? '#211e1a' : '#0c0d10');
  } else {
    applyVoice(root, voice.id, { setSurfaces: true, syncMotion: true });
    const lum = srgbLuminance(parseColor(voice.paper || '#f7f4ee'));
    root.style.colorScheme = lum < 0.2 ? 'dark' : 'light';
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', voice.paper);
  }
}

// ---------- Interactive Workbench Shell ----------

export function startWorkbench(figure) {
  if (typeof document === 'undefined') return null;
  const Q = new URLSearchParams(location.search);
  const RENDER = Q.has('render');
  const EMBED = Q.has('embed');
  const CALM = !RENDER && (Q.has('calm') || (EMBED && !Q.has('auto')));

  if (RENDER) document.documentElement.classList.add('render');
  if (EMBED) document.documentElement.classList.add('embed');
  document.body.classList.add('wb-body');

  const steps = Array.isArray(figure.steps) && figure.steps.length ? figure.steps : [];
  const N = steps.length;
  if (!N) throw new Error('startWorkbench requires at least one step in figure.steps');

  const voiceId = resolveVoice(Q.get('voice') || figure.voice || 'iso-print').id;
  let themeMode = Q.get('theme') === 'dark' || Q.get('theme') === 'light'
    ? Q.get('theme')
    : (localStorage.getItem(THEME_KEY) === 'dark' ? 'dark' : 'light');
  applyWorkbenchTheme(voiceId, themeMode);

  const curr = normalizeCurriculum(figure.curriculum, figure.lessonId || figure.id || 'lesson-1');
  const progressKey = PROGRESS_PREFIX + curr.courseId;
  const completedLessons = readLocalSet(progressKey);
  const activeLessonId = curr.lessons[curr.activeLessonIndex]?.id || figure.lessonId || figure.id || 'lesson-1';

  const tour = computeWorkbenchTour(steps, { dwell: figure.dwell ?? 3.2, transition: figure.transition ?? 0.6 });
  const hashStep = Number(String(location.hash || '').replace(/^#/, ''));
  let stepIdx = !RENDER && Number.isFinite(hashStep) && hashStep >= 1 && hashStep <= N
    ? Math.floor(hashStep) - 1
    : clampNum(Q.get('step') ? Number(Q.get('step')) - 1 : 0, 0, N - 1);
  let prevStepIdx = stepIdx;
  let camAnim = 1;
  let animT = 0;
  let paused = CALM;
  let modeTab = 'learn';
  let userZoom = 1;
  let userPan = [0, 0];
  let liveOverrides = {};
  const visitedSteps = new Set([stepIdx]);
  const solvedSkills = new Set();
  const answeredPractice = {};

  // Playback lifecycle (zero three.js import)
  let reduced = !RENDER && typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  let pageHidden = typeof document !== 'undefined' && document.hidden;
  const redMQ = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
  const onReducedChange = () => {
    reduced = !RENDER && Boolean(redMQ?.matches);
    syncPlayButton();
  };
  redMQ?.addEventListener?.('change', onReducedChange);
  const onVisChange = () => {
    pageHidden = document.hidden;
    if (!pageHidden && !RENDER && !raf) { lastNow = performance.now(); raf = requestAnimationFrame(tick); }
  };
  document.addEventListener('visibilitychange', onVisChange);

  // Build semantic shell
  const rootHost = document.getElementById('wb-root') || document.body;
  const brandTitle = figure.brand || curr.title || figure.title;
  const brandWords = String(brandTitle).trim().split(/\s+/);
  const brandFirst = brandWords[0] || 'Atlas';
  const brandRest = brandWords.slice(1).join(' ');
  const modTitle = curr.modules[curr.activeModuleIndex]?.title || figure.breadcrumb || '';
  const hasPractice = Array.isArray(figure.practice) && figure.practice.length > 0;
  const legendItems = Array.isArray(figure.legend) ? figure.legend : [];
  const baseViewBox = figure.viewBox || steps[0]?.viewBox || [0, 0, 620, 420];
  let currentViewBoxStr = baseViewBox.join(' ');

  const menuIcon = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><line x1="4" y1="7" x2="20" y2="7"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="17" x2="20" y2="17"/></svg>';
  const closeIcon = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>';
  const searchIcon = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>';
  const sunMoonIcon = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>';
  const brandSvg = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><polygon points="12 3 21 8 12 13 3 8"/><polyline points="3 13 12 18 21 13"/></svg>';
  const backArrowSvg = '<svg class="wb-arrow-back" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>';
  const nextArrowSvg = '<svg class="wb-arrow-next" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>';

  rootHost.innerHTML = `
    <a class="skip-link" href="#wb-main">Skip to lesson</a>
    <div class="wb-window">
      <header class="wb-topbar">
        <button type="button" class="wb-menu-btn" id="wb-menu-btn" aria-label="Course contents" aria-expanded="false">${menuIcon}</button>
        <a class="wb-brand" href="../">
          <span class="wb-brand-mark">${brandSvg}</span>
          <span class="wb-brand-text">${esc(brandFirst)}</span>
          ${brandRest ? `<span class="wb-brand-tag">${esc(brandRest)}</span>` : ''}
        </a>
        <nav class="wb-nav" aria-label="Lesson mode">
          <button type="button" class="wb-nav-btn" data-wb-mode="learn" aria-pressed="true">Learn</button>
          ${hasPractice ? '<button type="button" class="wb-nav-btn" data-wb-mode="practice" aria-pressed="false">Practice</button>' : ''}
        </nav>
        <div class="wb-topbar-spacer"></div>
        <button type="button" class="wb-search-btn" id="wb-search-btn" aria-label="Search course or jump step"><span aria-hidden="true">${searchIcon}</span><span class="wb-search-lbl">Search lessons…</span><kbd class="wb-kbd">⌘K</kbd></button>
        <button type="button" class="wb-icon-btn" id="wb-theme-btn" aria-label="Toggle color theme">${sunMoonIcon}</button>
        <button type="button" class="wb-icon-btn wb-present-btn" id="wb-present-btn" title="Presentation mode (Shift+P)">Present</button>
        <a class="wb-home-link" href="../">Subject</a>
      </header>
      <div class="wb-drawer-backdrop" id="wb-backdrop"></div>
      <div class="wb-shell">
        <aside class="wb-sidebar" id="wb-sidebar" aria-label="Course curriculum">
          <div class="wb-course-head">
            <span class="wb-course-title">${esc(curr.title)}</span>
            <span class="wb-course-count">${curr.totalLessons} ${curr.totalLessons === 1 ? 'lesson' : 'lessons'}</span>
            <button type="button" class="wb-drawer-close" id="wb-drawer-close" aria-label="Close course drawer">${closeIcon}</button>
          </div>
          <nav class="wb-tree" id="wb-tree" aria-label="Modules"></nav>
          <div class="wb-progress-box" id="wb-progress-box">
            <div class="wb-progress-row"><span>Progress</span><span id="wb-progress-val">0 / ${curr.totalLessons}</span></div>
            <div class="wb-progress-track"><div class="wb-progress-fill" id="wb-progress-fill"></div></div>
          </div>
        </aside>
        <main class="wb-main" id="wb-main">
          <header class="wb-head">
            <div class="wb-head-text">
              <div class="wb-crumb">${esc(modTitle)} · Lesson ${curr.lessonNumberInModule} of ${curr.moduleLessonCount}</div>
              <div class="wb-title-row">
                <h1 class="wb-title" id="wb-title">${esc(figure.title)}</h1>
                <div class="wb-meta-pills">
                  ${figure.meta?.minutes ? `<span class="wb-meta-pill">${esc(figure.meta.minutes)} min</span>` : ''}
                  ${figure.meta?.level ? `<span class="wb-meta-pill">${esc(figure.meta.level)}</span>` : ''}
                  <span class="wb-meta-pill">${N} steps</span>
                </div>
              </div>
              <p class="wb-subtitle" id="wb-subtitle">${esc(figure.subtitle || figure.question || '')}</p>
            </div>
            ${figure.emblemSvg ? `<div class="wb-emblem" aria-hidden="true">${figure.emblemSvg()}</div>` : ''}
          </header>
          <section class="wb-stage" id="right" aria-label="Interactive diagram stage">
            <div class="wb-hud" id="wb-hud"></div>
            <div class="wb-tools">
              <button type="button" class="wb-tool-btn" id="wb-reset-view" hidden>Reset view</button>
              <button type="button" class="wb-tool-btn" id="wb-replay" title="Replay step (R)">Replay</button>
              <button type="button" class="wb-tool-btn" id="wb-pause" title="Pause animation (Space)">Pause</button>
            </div>
            <div class="wb-stage-canvas" id="gl">
              <div class="wb-svg-wrap" id="wb-svg-wrap"></div>
            </div>
            ${legendItems.length ? `<div class="wb-legend" id="wb-legend">${legendItems.map(it => `<span class="wb-legend-item"><i class="wb-legend-dot" style="background:${esc(it.color || '#d97a4f')}"></i><span>${esc(it.label)}</span></span>`).join('')}</div>` : ''}
          </section>
          <footer class="wb-timeline" aria-label="Lesson steps">
            <div class="wb-tl-head"><span>IN THIS LESSON</span><span id="wb-tl-count">Step ${stepIdx + 1} of ${N}</span></div>
            <div class="wb-tl-row">
              <button type="button" class="wb-rail-arrow" id="wb-rail-prev" aria-label="Scroll earlier steps">${backArrowSvg}</button>
              <div class="wb-rail" id="wb-rail" role="list"></div>
              <button type="button" class="wb-rail-arrow" id="wb-rail-next" aria-label="Scroll later steps">${nextArrowSvg}</button>
            </div>
          </footer>
        </main>
        <aside class="wb-guide" id="wb-guide" aria-label="Step guide"></aside>
      </div>
    </div>
    <div class="wb-finder-backdrop" id="wb-finder-backdrop" hidden>
      <div class="wb-finder" role="dialog" aria-modal="true" aria-label="Jump to step or lesson">
        <div class="wb-finder-bar">
          <input type="search" class="wb-finder-in" id="wb-finder-in" enterkeyhint="go" placeholder="Jump to step or lesson…" autocomplete="off" aria-label="Jump to step or lesson">
          <button type="button" class="wb-override-reset" id="wb-finder-close">Esc</button>
        </div>
        <div class="wb-finder-list" id="wb-finder-list" role="listbox"></div>
        <div class="wb-finder-foot">↑↓ move · Enter open · Esc close</div>
      </div>
    </div>`;

  const $ = id => document.getElementById(id);
  const svgWrap = $('wb-svg-wrap');
  const hudEl = $('wb-hud');
  const railEl = $('wb-rail');
  const guideEl = $('wb-guide');
  const stageCanvas = $('gl');
  const stageContainer = $('right');
  const treeEl = $('wb-tree');
  const pauseBtn = $('wb-pause');
  const resetViewBtn = $('wb-reset-view');

  // Render static HUD skeleton
  const chips = Array.isArray(figure.chips) ? figure.chips : [];
  hudEl.innerHTML = chips.map((c, i) => `<div class="wb-chip" data-chip="${i}"><span class="wb-chip-lbl">${esc(c.label)}</span><span class="wb-chip-val">—</span></div>`).join('');
  const chipEls = [...hudEl.querySelectorAll('.wb-chip')];

  function renderTree() {
    treeEl.innerHTML = curr.modules.map((m, mi) => {
      const doneInMod = m.lessons.filter(l => completedLessons.has(l.id)).length;
      const open = mi === curr.activeModuleIndex;
      return `<div class="wb-mod">` +
        `<button type="button" class="wb-mod-btn" data-wb-mod="${mi}" aria-expanded="${open}"><span>${esc(m.title)}</span><span class="wb-mod-meta">${doneInMod}/${m.lessons.length}</span></button>` +
        `<ul class="wb-mod-list" data-wb-mod-list="${mi}"${open ? '' : ' hidden'}>` +
          m.lessons.map(l => {
            const cur = l.id === activeLessonId ? ' aria-current="page"' : '';
            const doneMark = completedLessons.has(l.id) ? '<span class="wb-lesson-done" aria-label="Completed">✓</span>' : '';
            return `<li><a class="wb-lesson-link" href="${esc(l.href)}"${cur}><span>${esc(l.title)}</span>${doneMark}</a></li>`;
          }).join('') +
        `</ul>` +
      `</div>`;
    }).join('');
    const prog = computeWorkbenchProgress(curr.courseId, completedLessons, curr.totalLessons);
    $('wb-progress-val').textContent = `${prog.done} / ${prog.total}`;
    $('wb-progress-fill').style.setProperty('--wb-prog', String(prog.total ? prog.done / prog.total : 0));
  }
  renderTree();

  treeEl.addEventListener('click', e => {
    const btn = e.target.closest('[data-wb-mod]');
    if (!btn) return;
    const mi = btn.dataset.wbMod;
    const list = treeEl.querySelector(`[data-wb-mod-list="${mi}"]`);
    if (!list) return;
    const nextOpen = list.hidden;
    list.hidden = !nextOpen;
    btn.setAttribute('aria-expanded', String(nextOpen));
  });

  // Render bottom step rail
  railEl.innerHTML = steps.map((s, i) => (
    `<button type="button" class="wb-step-node" data-wb-step="${i}" role="listitem">` +
      `<span class="wb-step-num">${i + 1}</span>` +
      `<span class="wb-step-lab">${esc(s.shortLabel || s.label || `Step ${i + 1}`)}</span>` +
    `</button>`
  )).join('');
  const railBtns = [...railEl.querySelectorAll('.wb-step-node')];

  function stepBaseParams(idx = stepIdx) {
    const base = { ...(figure.params || {}) };
    const st = steps[idx];
    if (st && typeof st === 'object') {
      for (const k of Object.keys(base)) {
        if (st[k] !== undefined) base[k] = st[k];
      }
      if (st.params && typeof st.params === 'object') Object.assign(base, st.params);
    }
    return base;
  }

  function currentParams(idx = stepIdx) {
    return { ...stepBaseParams(idx), ...liveOverrides };
  }

  function hasLiveOverrides() {
    return Object.keys(liveOverrides).length > 0;
  }

  function computeStateFor(idx, t, params) {
    if (typeof figure.state === 'function') return figure.state(t, idx, params, { reduced: reduced || RENDER });
    return { step: idx, t, params };
  }

  function syncPlayButton() {
    if (!pauseBtn) return;
    const isPaused = paused || reduced;
    pauseBtn.textContent = isPaused ? 'Play' : 'Pause';
    pauseBtn.setAttribute('aria-pressed', String(isPaused));
  }
  syncPlayButton();

  function syncRailAndTitle() {
    $('wb-tl-count').textContent = `Step ${stepIdx + 1} of ${N}`;
    railBtns.forEach((b, i) => {
      b.classList.toggle('is-passed', i < stepIdx);
      if (i === stepIdx) b.setAttribute('aria-current', 'step');
      else b.removeAttribute('aria-current');
    });
    if (!RENDER && railBtns[stepIdx]) {
      railBtns[stepIdx].scrollIntoView?.({ block: 'nearest', inline: 'center' });
    }
    const maxScroll = Math.max(0, railEl.scrollWidth - railEl.clientWidth);
    $('wb-rail-prev').disabled = railEl.scrollLeft <= 2;
    $('wb-rail-next').disabled = maxScroll <= 2 || railEl.scrollLeft >= maxScroll - 2;
  }

  // Right pedagogical rail rendering & bindProse
  let proseCtl = null;
  let lastState = null;

  function renderGuideCard() {
    proseCtl?.destroy?.();
    proseCtl = null;

    const params = currentParams(stepIdx);
    const state = computeStateFor(stepIdx, animT, params);
    lastState = state;
    const st = steps[stepIdx];

    if (modeTab === 'practice' && hasPractice) {
      const qsHtml = figure.practice.map((q, qi) => {
        const rec = answeredPractice[qi] || null;
        const body = q.choices
          ? `<ol class="wb-choices">${q.choices.map((c, ci) => {
              const cls = rec ? (ci === rec.expected ? ' is-right' : (ci === rec.picked ? ' is-wrong' : '')) : '';
              return `<li><button type="button" class="wb-choice-btn${cls}" data-pq="${qi}" data-pc="${ci}"${rec ? ' disabled' : ''}><span>${'ABCDE'[ci]}.</span><span>${esc(c)}</span></button></li>`;
            }).join('')}</ol>`
          : `<div class="wb-num-row"><input type="number" step="any" class="wb-num-input" data-pnum="${qi}" aria-label="Numeric answer" value="${rec ? esc(rec.picked) : ''}"${rec ? ' disabled' : ''}><button type="button" class="wb-btn-back" data-pcheck="${qi}"${rec ? ' disabled' : ''}>Check</button></div>`;
        const whyText = rec ? (typeof q.why === 'function' ? q.why(params) : (q.why || '')) : '';
        return `<article class="wb-q-card" data-pcard="${qi}">` +
          `<p class="wb-q-text">${qi + 1}. ${esc(typeof q.q === 'function' ? q.q(params) : q.q)}</p>` +
          body +
          `<div class="wb-q-why"${rec ? '' : ' hidden'}>${rec ? `<strong>${rec.ok ? 'Verified.' : 'Not quite.'}</strong> ${whyText}` : ''}</div>` +
        `</article>`;
      }).join('');
      const { statesById, goals } = buildStepOutcome(steps, visitedSteps, solvedSkills, figure.goals);
      guideEl.innerHTML = `<section class="wb-card">` +
        `<div class="wb-step-meta"><span class="wb-step-counter">PRACTICE</span><button type="button" class="wb-override-reset" data-wb-mode="learn">Back to lesson</button></div>` +
        `<h2 class="wb-step-title">Check your intuition</h2>` +
        `<div class="wb-practice-list">${qsHtml}</div>` +
      `</section>` +
      `<section class="wb-card">${learnChecklist(goals, { states: statesById })}</section>`;
      return;
    }

    const bodyHtml = typeof st.body === 'function' ? st.body(state, params) : (st.body || '');
    const callHtml = st.callout
      ? calloutBox(typeof st.callout.html === 'function' ? st.callout.html(state, params) : (st.callout.html || ''), {
          kind: st.callout.kind || 'key-idea',
          title: st.callout.title || '',
        })
      : '';
    let diffItems = typeof st.diff === 'function' ? st.diff(state, params) : st.diff;
    if (!diffItems && Array.isArray(figure.diffFields) && stepIdx > 0) {
      const prevParams = stepBaseParams(stepIdx - 1);
      const prevSt = computeStateFor(stepIdx - 1, 0, prevParams);
      diffItems = diffStepState(prevSt, state, figure.diffFields);
    }
    const diffHtml = diffItems && diffItems.length ? diffList(diffItems, { title: 'What changed' }) : '';
    const nextStep = stepIdx < N - 1 ? steps[stepIdx + 1] : null;
    const nextBtnLabel = nextStep
      ? `Next: ${nextStep.shortLabel || nextStep.label || nextStep.title}`
      : (hasPractice ? 'Practice what you learned' : 'Restart lesson');

    const codeCardHtml = figure.code
      ? `<section class="wb-card">${codeBlock(figure.code.lines, { title: figure.code.title || 'Pseudocode', lineVar: figure.code.lineVar || 'activeLine' })}</section>`
      : '';
    const tableData = typeof figure.stateTable === 'function' ? figure.stateTable(state, params, stepIdx) : null;
    const tableCardHtml = tableData
      ? `<section class="wb-card" id="wb-state-card">${stateTable(tableData.rows, { title: tableData.title, foot: tableData.foot })}</section>`
      : '';
    const { statesById, goals } = buildStepOutcome(steps, visitedSteps, solvedSkills, figure.goals);
    const learnCardHtml = goals.length
      ? `<section class="wb-card" id="wb-learn-card">${learnChecklist(goals, { states: statesById })}</section>`
      : '';

    const overrideBar = hasLiveOverrides()
      ? `<div class="wb-override-bar"><span>Live model override active</span><button type="button" class="wb-override-reset" id="wb-reset-params">Reset to step</button></div>`
      : '';

    guideEl.innerHTML = `<section class="wb-card">` +
      `<div class="wb-step-meta">` +
        `<span class="wb-step-counter">STEP ${stepIdx + 1} / ${N}</span>` +
        beatBadge(st.beat || 'concept', st.beatLabel || '') +
      `</div>` +
      `<h2 class="wb-step-title">${esc(st.title || st.label)}</h2>` +
      `<div class="wb-step-body" aria-live="polite">${bodyHtml}</div>` +
      callHtml +
      diffHtml +
      overrideBar +
      `<div class="wb-nav-actions">` +
        `<button type="button" class="wb-btn-back" id="wb-back"${stepIdx === 0 ? ' disabled' : ''}>${backArrowSvg}<span>Back</span></button>` +
        `<button type="button" class="wb-btn-next" id="wb-next"><span class="wb-btn-next-label">${esc(nextBtnLabel)}</span>${nextArrowSvg}</button>` +
      `</div>` +
      `<div class="wb-key-hint">← → step · R replay · Space pause</div>` +
    `</section>` + codeCardHtml + tableCardHtml + learnCardHtml;

    proseCtl = bindProse(guideEl, {
      getStage: () => stageAdapter,
      getParams: () => currentParams(stepIdx),
      setParam: (k, v) => {
        liveOverrides = { ...liveOverrides, [k]: v };
        renderGuideCard();
        drawFrame(true);
      },
      formatters: figure.formatters || {},
      onPartSelect: partKey => {
        stageAdapter.select(partKey);
      },
    });
    proseCtl.sync(state, params);
  }

  let activePartHighlight = null;
  const stageAdapter = {
    voice: voiceId,
    pickIntercept: null,
    litOverride: null,
    getCameraPose: () => ({ target: [0, 0, 0], az: 0, el: 0, dist: 1, fov: 18 }),
    setCameraAdjust() {},
    setVoice(id) {
      applyWorkbenchTheme(id, themeMode);
      stageAdapter.voice = resolveVoice(id).id;
      drawFrame(true);
    },
    hoverExtern(keys) {
      const k = Array.isArray(keys) ? keys[0] : keys;
      activePartHighlight = k || null;
      svgWrap.querySelectorAll('[data-part]').forEach(el => {
        const hit = Boolean(activePartHighlight && el.dataset.part?.split(',').includes(activePartHighlight));
        el.classList.toggle('is-lit', hit);
      });
    },
    select(key) {
      if (stageAdapter.pickIntercept) {
        stageAdapter.pickIntercept(key);
        return;
      }
      stageAdapter.hoverExtern(key);
    },
    fit() {
      drawFrame(true);
    },
  };

  function computeEffectiveViewBox() {
    const boxA = steps[prevStepIdx]?.viewBox || baseViewBox;
    const boxB = steps[stepIdx]?.viewBox || baseViewBox;
    const interpStr = interpViewBox(boxA, boxB, smooth(0, 1, camAnim));
    const [vx, vy, vw, vh] = interpStr.split(/\s+/).map(Number);
    if (userZoom === 1 && userPan[0] === 0 && userPan[1] === 0) {
      return [vx, vy, vw, vh];
    }
    const zw = vw / userZoom;
    const zh = vh / userZoom;
    const cx = vx + vw * 0.5 + userPan[0];
    const cy = vy + vh * 0.5 + userPan[1];
    return [cx - zw * 0.5, cy - zh * 0.5, zw, zh];
  }

  let lastStaticKey = '';
  let lastSvgHtml = '';
  function drawFrame(forceTable = false) {
    const params = currentParams(stepIdx);
    const state = computeStateFor(stepIdx, animT, params);
    lastState = state;
    const vb = computeEffectiveViewBox();
    currentViewBoxStr = vb.map(n => n.toFixed(2)).join(' ');

    // 1. HUD KPIs
    chips.forEach((c, i) => {
      const chipEl = chipEls[i];
      if (!chipEl) return;
      const earned = stepIdx + 1 >= (c.from ?? 1);
      const valText = earned ? String(c.value(state, params)) : '—';
      const valEl = chipEl.querySelector('.wb-chip-val');
      if (valEl && valEl.textContent !== valText) valEl.textContent = valText;
      chipEl.classList.toggle('is-on', earned);
      const tone = earned && typeof c.tone === 'function' ? (c.tone(state, params) || '') : '';
      if (tone) chipEl.dataset.tone = tone;
      else chipEl.removeAttribute('data-tone');
    });

    // 2. Render SVG diagram
    if (typeof figure.renderSvg === 'function') {
      const out = figure.renderSvg(state, steps[stepIdx], {
        t: animT,
        reduced: reduced || RENDER,
        params,
        viewBox: vb,
        theme: themeMode,
        voice: stageAdapter.voice,
        stepIdx,
      });
      if (typeof out === 'string') {
        if (out !== lastSvgHtml) {
          lastSvgHtml = out;
          svgWrap.innerHTML = out;
        }
        const svg = svgWrap.querySelector('svg');
        if (svg) svg.setAttribute('viewBox', currentViewBoxStr);
      } else if (out && typeof out === 'object') {
        const sk = String(out.key ?? stepIdx);
        if (sk !== lastStaticKey || !svgWrap.querySelector('svg')) {
          lastStaticKey = sk;
          svgWrap.innerHTML = out.svg || '';
        }
        const svg = svgWrap.querySelector('svg');
        if (svg) {
          svg.setAttribute('viewBox', currentViewBoxStr);
          out.update?.(svg, state, params, animT);
        }
      }
      if (activePartHighlight) stageAdapter.hoverExtern(activePartHighlight);
    }

    // 3. Live prose val() + activeLine sync + optional stateTable sync
    proseCtl?.sync(state, params);
    if (forceTable || modeTab === 'learn') {
      const tableData = typeof figure.stateTable === 'function' ? figure.stateTable(state, params, stepIdx) : null;
      const tableCard = $('wb-state-card');
      if (tableData && tableCard) {
        const nextHtml = stateTable(tableData.rows, { title: tableData.title, foot: tableData.foot });
        if (tableCard._lastHtml !== nextHtml) {
          tableCard._lastHtml = nextHtml;
          tableCard.innerHTML = nextHtml;
        }
      }
    }
  }

  function setStep(idx, { preserveOverrides = false } = {}) {
    const nextIdx = clampNum(idx, 0, N - 1);
    prevStepIdx = stepIdx;
    stepIdx = nextIdx;
    camAnim = (RENDER || reduced || prevStepIdx === stepIdx) ? 1 : 0;
    if (!preserveOverrides) liveOverrides = {};
    visitedSteps.add(stepIdx);
    if (visitedSteps.size >= N || stepIdx === N - 1) {
      completedLessons.add(activeLessonId);
      writeLocalSet(progressKey, completedLessons);
      renderTree();
    }
    if (!RENDER) {
      try { history.replaceState(null, '', `#${stepIdx + 1}`); } catch {}
    }
    syncRailAndTitle();
    renderGuideCard();
    drawFrame(true);
    presentCtl?.sync();
    overlay?.refreshPins();
  }

  function setModeTab(next) {
    modeTab = next === 'practice' && hasPractice ? 'practice' : 'learn';
    rootHost.querySelectorAll('[data-wb-mode]').forEach(b => {
      b.setAttribute('aria-pressed', String(b.dataset.wbMode === modeTab));
    });
    renderGuideCard();
    drawFrame(true);
  }

  // Interactions
  rootHost.addEventListener('click', e => {
    const modeBtn = e.target.closest('[data-wb-mode]');
    if (modeBtn) { setModeTab(modeBtn.dataset.wbMode); return; }

    const stepBtn = e.target.closest('[data-wb-step]');
    if (stepBtn) { setStep(Number(stepBtn.dataset.wbStep)); return; }

    if (e.target.closest('#wb-back')) {
      if (stepIdx > 0) setStep(stepIdx - 1);
      return;
    }
    if (e.target.closest('#wb-next')) {
      if (stepIdx < N - 1) setStep(stepIdx + 1);
      else if (hasPractice) setModeTab('practice');
      else setStep(0);
      return;
    }
    if (e.target.closest('#wb-reset-params')) {
      liveOverrides = {};
      renderGuideCard();
      drawFrame(true);
      return;
    }
    if (e.target.closest('#wb-replay')) {
      prevStepIdx = Math.max(0, stepIdx - 1);
      camAnim = reduced ? 1 : 0;
      animT = 0;
      drawFrame(true);
      return;
    }
    if (e.target.closest('#wb-pause')) {
      paused = !paused;
      syncPlayButton();
      return;
    }
    if (e.target.closest('#wb-reset-view')) {
      userZoom = 1;
      userPan = [0, 0];
      resetViewBtn.hidden = true;
      stageCanvas.classList.remove('is-zoomed');
      drawFrame(true);
      return;
    }
    if (e.target.closest('#wb-theme-btn')) {
      themeMode = themeMode === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem(THEME_KEY, themeMode); } catch {}
      applyWorkbenchTheme(stageAdapter.voice, themeMode);
      drawFrame(true);
      return;
    }
    if (e.target.closest('#wb-menu-btn')) {
      const open = !document.documentElement.classList.contains('wb-drawer-open');
      document.documentElement.classList.toggle('wb-drawer-open', open);
      $('wb-menu-btn')?.setAttribute('aria-expanded', String(open));
      return;
    }
    if (e.target.closest('#wb-drawer-close') || e.target.closest('#wb-backdrop')) {
      document.documentElement.classList.remove('wb-drawer-open');
      $('wb-menu-btn')?.setAttribute('aria-expanded', 'false');
      return;
    }
    if (e.target.closest('#wb-rail-prev')) { railEl.scrollBy?.({ left: -220, behavior: 'smooth' }); return; }
    if (e.target.closest('#wb-rail-next')) { railEl.scrollBy?.({ left: 220, behavior: 'smooth' }); return; }
    if (e.target.closest('#wb-present-btn')) { presentCtl?.toggle(); return; }
    if (e.target.closest('#wb-search-btn')) {
      openFinder();
      return;
    }
    if (e.target.closest('#wb-finder-close') || e.target === $('wb-finder-backdrop')) {
      closeFinder();
      return;
    }
    const fJump = e.target.closest('[data-wb-find-step]');
    if (fJump) {
      closeFinder();
      setStep(Number(fJump.dataset.wbFindStep));
      return;
    }

    // Practice grading
    const choiceBtn = e.target.closest('[data-pq][data-pc]');
    if (choiceBtn && hasPractice) {
      const qi = Number(choiceBtn.dataset.pq), ci = Number(choiceBtn.dataset.pc);
      const q = figure.practice[qi];
      if (!q || answeredPractice[qi]) return;
      const params = currentParams(stepIdx);
      const expected = typeof q.answer === 'function' ? q.answer(params) : q.answer;
      const ok = ci === expected;
      answeredPractice[qi] = { picked: ci, expected, ok };
      if (ok) solvedSkills.add(q.goalId || q.id || `goal-${qi}`);
      renderGuideCard();
      return;
    }
    const numBtn = e.target.closest('[data-pcheck]');
    if (numBtn && hasPractice) {
      const qi = Number(numBtn.dataset.pcheck);
      const q = figure.practice[qi];
      const inp = guideEl.querySelector(`input[data-pnum="${qi}"]`);
      if (!q || !inp || answeredPractice[qi]) return;
      const picked = Number(inp.value);
      const params = currentParams(stepIdx);
      const expected = typeof q.target === 'function' ? q.target(params) : q.target;
      const tol = q.tol ?? 0.5;
      const ok = Number.isFinite(picked) && Math.abs(picked - expected) <= tol;
      answeredPractice[qi] = { picked, expected, ok };
      if (ok) solvedSkills.add(q.goalId || q.id || `goal-${qi}`);
      renderGuideCard();
      return;
    }

    // Stage SVG [data-part] click for ?inspect overlay
    const partEl = e.target.closest?.('#wb-svg-wrap [data-part]');
    if (partEl && stageAdapter.pickIntercept) {
      const firstPart = partEl.dataset.part.split(',')[0];
      stageAdapter.pickIntercept(firstPart);
    }
  });

  railEl.addEventListener('scroll', () => {
    const maxScroll = Math.max(0, railEl.scrollWidth - railEl.clientWidth);
    $('wb-rail-prev').disabled = railEl.scrollLeft <= 2;
    $('wb-rail-next').disabled = maxScroll <= 2 || railEl.scrollLeft >= maxScroll - 2;
  }, { passive: true });

  // Stage pointer pan + wheel zoom (desktop or Ctrl-wheel; disabled in ?render)
  if (!RENDER) {
    stageCanvas.addEventListener('pointerdown', e => {
      if (e.button !== 0 || e.target.closest?.('.wb-hud, .wb-tools')) return;
      const x0 = e.clientX, y0 = e.clientY, p0 = [...userPan];
      stageCanvas.classList.add('is-dragging');
      const onMove = ev => {
        const dx = ev.clientX - x0, dy = ev.clientY - y0;
        const box = stageCanvas.getBoundingClientRect();
        const vb = computeEffectiveViewBox();
        const scaleX = vb[2] / Math.max(1, box.width);
        const scaleY = vb[3] / Math.max(1, box.height);
        userPan = [p0[0] - dx * scaleX, p0[1] - dy * scaleY];
        resetViewBtn.hidden = false;
        drawFrame(false);
      };
      const onUp = () => {
        stageCanvas.classList.remove('is-dragging');
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
      };
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
    });
    stageCanvas.addEventListener('wheel', e => {
      if (window.innerWidth < 1120 && !e.ctrlKey && userZoom === 1) return;
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.12 : 0.89;
      userZoom = clamp(userZoom * factor, 0.7, 2.4);
      resetViewBtn.hidden = Math.abs(userZoom - 1) < 0.02 && Math.hypot(userPan[0], userPan[1]) < 1;
      drawFrame(false);
    }, { passive: false });
  }

  // Built-in Cmd/Ctrl+K Quick-Finder across lesson steps & curriculum lessons
  const finderBackdrop = $('wb-finder-backdrop');
  const finderIn = $('wb-finder-in');
  const finderList = $('wb-finder-list');
  let finderActive = 0;
  const finderEntries = [
    ...steps.map((s, idx) => ({ kind: 'step', idx, title: `${idx + 1}. ${s.title || s.label}`, sub: s.beat || 'step' })),
    ...curr.lessons.filter(l => l.id !== activeLessonId).map(l => ({ kind: 'lesson', href: l.href, title: l.title, sub: 'lesson' })),
  ];
  function renderFinder(q = '') {
    if (!finderList) return;
    const tks = String(q || '').trim().toLowerCase().split(/\s+/).filter(Boolean);
    const matches = finderEntries.filter(e => tks.every(t => `${e.title} ${e.sub}`.toLowerCase().includes(t)));
    finderActive = 0;
    finderList.innerHTML = matches.length
      ? matches.map((m, i) => (m.kind === 'step'
        ? `<button type="button" class="wb-finder-item${i === 0 ? ' is-active' : ''}" data-wb-find-step="${m.idx}" role="option"><span>${esc(m.title)}</span><span class="wb-finder-tag">${esc(m.sub)}</span></button>`
        : `<a class="wb-finder-item${i === 0 ? ' is-active' : ''}" href="${esc(m.href)}" role="option"><span>${esc(m.title)}</span><span class="wb-finder-tag">lesson</span></a>`
      )).join('')
      : '<div class="wb-finder-foot">No matching step or lesson</div>';
  }
  function openFinder() {
    if (!finderBackdrop || !finderIn) return;
    finderBackdrop.hidden = false;
    finderIn.value = '';
    renderFinder('');
    finderIn.focus();
  }
  function closeFinder() {
    if (finderBackdrop) finderBackdrop.hidden = true;
  }
  finderIn?.addEventListener('input', () => renderFinder(finderIn.value));

  // Keyboard navigation
  const onKeyDown = e => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (finderBackdrop?.hidden) openFinder(); else closeFinder();
      return;
    }
    if (finderBackdrop && !finderBackdrop.hidden) {
      const items = [...(finderList?.querySelectorAll('.wb-finder-item') || [])];
      if (e.key === 'Escape') { e.preventDefault(); closeFinder(); return; }
      if (e.key === 'ArrowDown' && items.length) {
        e.preventDefault();
        items[finderActive]?.classList.remove('is-active');
        finderActive = (finderActive + 1) % items.length;
        items[finderActive]?.classList.add('is-active');
        items[finderActive]?.scrollIntoView?.({ block: 'nearest' });
        return;
      }
      if (e.key === 'ArrowUp' && items.length) {
        e.preventDefault();
        items[finderActive]?.classList.remove('is-active');
        finderActive = (finderActive - 1 + items.length) % items.length;
        items[finderActive]?.classList.add('is-active');
        items[finderActive]?.scrollIntoView?.({ block: 'nearest' });
        return;
      }
      if (e.key === 'Enter' && items[finderActive]) {
        e.preventDefault();
        items[finderActive].click();
        return;
      }
      return;
    }
    if (e.defaultPrevented || e.target.closest?.('.tk-scrub, input, textarea, select, [contenteditable]')) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); if (stepIdx < N - 1) setStep(stepIdx + 1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); if (stepIdx > 0) setStep(stepIdx - 1); }
    else if (e.key === 'r' || e.key === 'R') {
      e.preventDefault();
      prevStepIdx = Math.max(0, stepIdx - 1);
      camAnim = reduced ? 1 : 0;
      animT = 0;
      drawFrame(true);
    } else if (e.key === ' ') {
      if (!e.target.closest?.('button, a')) {
        e.preventDefault();
        paused = !paused;
        syncPlayButton();
      }
    } else if (e.key === 'Escape') {
      document.documentElement.classList.remove('wb-drawer-open');
      $('wb-menu-btn')?.setAttribute('aria-expanded', 'false');
    }
  };
  addEventListener('keydown', onKeyDown);

  // ?inspect & ?present integrations
  let overlay = null;
  if (!RENDER && !EMBED && (Q.has('inspect') || Q.has('review') || Q.has('reviewData'))) {
    overlay = mountStageOverlay(() => stageAdapter, stageContainer, {
      figureId: location.pathname.split('/').filter(Boolean).slice(-2).join('/'),
      getPage: () => stepIdx,
      getTotalPages: () => N,
      getClock: () => animT,
      getModelState: () => lastState,
      initialMode: Q.has('inspect') ? 'inspect' : 'pins',
      initialPins: decodeReviewPins(Q.get('reviewData')),
      reviewUrl: Q.get('review'),
    });
  }

  let presentCtl = null;
  if (!EMBED) {
    presentCtl = mountPresentMode({
      kind: 'workbench',
      title: figure.title,
      count: N,
      getIndex: () => stepIdx,
      goTo: idx => setStep(idx),
      getSlideMeta: idx => {
        const s = steps[idx];
        return {
          kicker: `${curr.title} · Step ${idx + 1}/${N}`,
          title: s?.title || s?.label || figure.title,
          sub: figure.subtitle || '',
          notesHtml: `<p>${s?.title || s?.label || ''}</p>`,
        };
      },
      getStage: () => stageAdapter,
      initialActive: Q.has('present'),
      renderOnly: RENDER,
    });
  }

  // Optional 3D stage mount when buildWorld is provided
  if (typeof figure.buildWorld === 'function') {
    import('./stage.js').then(({ createStage }) => {
      const glCanvas = document.createElement('canvas');
      glCanvas.className = 'wb-gl-canvas';
      const labelsEl = document.createElement('div');
      stageCanvas.append(glCanvas, labelsEl);
      createStage(glCanvas, labelsEl, figure, { reduced });
    }).catch(() => {});
  }

  // Animation loop
  let raf = 0;
  let lastNow = typeof performance !== 'undefined' ? performance.now() : 0;
  function tick(now) {
    const dt = Math.min(0.05, Math.max(0, (now - lastNow) / 1000));
    lastNow = now;
    if (!paused && !reduced) {
      animT += dt;
    }
    if (camAnim < 1) {
      camAnim = Math.min(1, camAnim + dt / 0.42);
    }
    drawFrame(false);
    if (!RENDER && !pageHidden) raf = requestAnimationFrame(tick);
    else raf = 0;
  }

  syncRailAndTitle();
  renderGuideCard();
  drawFrame(true);

  if (!RENDER) {
    raf = requestAnimationFrame(tick);
  }

  window.__atlas = {
    kind: 'workbench',
    N,
    tour: { starts: tour.starts, dwells: tour.dwells, turn: 0 },
    overlay,
    present: presentCtl,
    setPresent: f => presentCtl?.setActive(f),
    togglePresent: () => presentCtl?.toggle(),
    setStep,
    setTheme: m => {
      themeMode = m === 'dark' ? 'dark' : 'light';
      applyWorkbenchTheme(stageAdapter.voice, themeMode);
      drawFrame(true);
    },
    setVoice: v => stageAdapter.setVoice(v),
    setParam: (k, v) => { liveOverrides = { ...liveOverrides, [k]: v }; renderGuideCard(); drawFrame(true); },
    get state() { return { step: stepIdx, paused, theme: themeMode, voice: stageAdapter.voice, modeTab, model: lastState }; },
    get params() { return currentParams(stepIdx); },
    get clock() { return animT; },
  };

  if (RENDER) {
    window.DURATION = tour.duration;
    window.seek = t => {
      const clamped = clamp(Number(t) || 0, 0, tour.duration);
      const pos = tour.at(clamped);
      if (pos.step !== stepIdx) {
        stepIdx = pos.step;
        prevStepIdx = pos.prevStep;
        liveOverrides = {};
        visitedSteps.add(stepIdx);
        syncRailAndTitle();
        renderGuideCard();
      } else {
        prevStepIdx = pos.prevStep;
      }
      camAnim = pos.transU;
      animT = pos.localT;
      drawFrame(true);
      return clamped;
    };
    window.seek(0);
  }

  return {
    setStep,
    setModeTab,
    get state() { return window.__atlas.state; },
    destroy() {
      if (raf) cancelAnimationFrame(raf);
      removeEventListener('keydown', onKeyDown);
      document.removeEventListener('visibilitychange', onVisChange);
      redMQ?.removeEventListener?.('change', onReducedChange);
      proseCtl?.destroy?.();
    },
  };
}
