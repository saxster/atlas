// engine/board.js — Scrubbable Byrne-coloured animated mathematical board (pure-leaf, zero Three.js / WebGL).
// Pairs a deterministic seek(t) timeline, live synced plain-English captions, playback speed control,
// stacked Byrne-coloured math steps, a synchronized 2D SVG diagram stage, and an instant Text Solution view.

import { clamp, clamp01, ease } from './motion.js';

export const BOARD_SPEEDS = Object.freeze([0.75, 1, 1.25, 1.5]);

const esc = s => String(s ?? '')
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&#39;');

const ROLE_ALIASES = Object.freeze({
  given: 'given',
  blue: 'given',
  moves: 'moves',
  red: 'moves',
  stays: 'stays',
  amber: 'stays',
  yellow: 'stays',
  proven: 'proven',
  green: 'proven',
});

function readBraceGroup(str, openIdx) {
  if (str[openIdx] !== '{') return null;
  let depth = 1;
  let i = openIdx + 1;
  while (i < str.length && depth > 0) {
    if (str[i] === '{') depth++;
    else if (str[i] === '}') depth--;
    i++;
  }
  if (depth !== 0) return null;
  return { content: str.slice(openIdx + 1, i - 1), nextIndex: i };
}

function formatPlainMathText(text) {
  return esc(text)
    .replace(/&lt;=/g, '≤')
    .replace(/&gt;=/g, '≥')
    .replace(/!=/g, '≠')
    .replace(/-&gt;/g, '→')
    .replace(/\+-/g, '±');
}

/**
 * Pure offline Byrne math renderer (zero CDN / KaTeX dependency).
 * Supports semantic Byrne roles `{given:...}`, `{moves:...}`, `{stays:...}`, `{proven:...}`
 * (and `{blue:...}`, `{red:...}`, `{amber:...}`, `{yellow:...}`, `{green:...}`),
 * stacked fractions `\frac{a}{b}`, roots `\sqrt{x}`, superscripts `^{n}` / `^n`, and subscripts `_{n}` / `_n`.
 */
export function renderByrneMathHTML(expr) {
  const raw = String(expr ?? '');
  let out = '';
  let i = 0;
  while (i < raw.length) {
    // \frac{num}{den}
    if (raw.startsWith('\\frac{', i)) {
      const num = readBraceGroup(raw, i + 5);
      if (num && raw[num.nextIndex] === '{') {
        const den = readBraceGroup(raw, num.nextIndex);
        if (den) {
          out += `<span class="ab-frac"><span class="ab-num">${renderByrneMathHTML(num.content)}</span><span class="ab-den">${renderByrneMathHTML(den.content)}</span></span>`;
          i = den.nextIndex;
          continue;
        }
      }
    }
    // \sqrt{radicand}
    if (raw.startsWith('\\sqrt{', i)) {
      const rad = readBraceGroup(raw, i + 5);
      if (rad) {
        out += `<span class="ab-sqrt"><span class="ab-sqrt-sign" aria-hidden="true">√</span><span class="ab-rad">${renderByrneMathHTML(rad.content)}</span></span>`;
        i = rad.nextIndex;
        continue;
      }
    }
    // \text{...}
    if (raw.startsWith('\\text{', i)) {
      const grp = readBraceGroup(raw, i + 5);
      if (grp) {
        out += `<span class="ab-text">${renderByrneMathHTML(grp.content)}</span>`;
        i = grp.nextIndex;
        continue;
      }
    }
    // \xrightarrow{label}
    if (raw.startsWith('\\xrightarrow{', i)) {
      const grp = readBraceGroup(raw, i + 12);
      if (grp) {
        out += `<span class="ab-xarrow"><span class="ab-xarrow-lbl">${renderByrneMathHTML(grp.content)}</span><span class="ab-xarrow-sym" aria-hidden="true">→</span></span>`;
        i = grp.nextIndex;
        continue;
      }
    }
    // Escaped symbols: \%, \mid, \not<, \not>, \not=
    if (raw.startsWith('\\%', i)) {
      out += '%';
      i += 2;
      continue;
    }
    if (raw.startsWith('\\mid', i) && !/[A-Za-z]/.test(raw[i + 4] || '')) {
      out += '<span class="ab-mid">|</span>';
      i += 4;
      continue;
    }
    if (raw.startsWith('\\not<', i)) {
      out += '≮';
      i += 5;
      continue;
    }
    if (raw.startsWith('\\not>', i)) {
      out += '≯';
      i += 5;
      continue;
    }
    if (raw.startsWith('\\not=', i)) {
      out += '≠';
      i += 5;
      continue;
    }
    // Byrne role span: {role:inner}
    if (raw[i] === '{') {
      const colon = raw.indexOf(':', i + 1);
      if (colon > i + 1 && colon - i <= 10) {
        const tag = raw.slice(i + 1, colon).toLowerCase();
        const role = ROLE_ALIASES[tag];
        if (role) {
          const grp = readBraceGroup(raw, i);
          if (grp) {
            const inner = grp.content.slice(colon - i);
            out += `<span class="ab-byrne ab-byrne-${role}" data-byrne="${role}">${renderByrneMathHTML(inner)}</span>`;
            i = grp.nextIndex;
            continue;
          }
        }
      }
    }
    // Superscript ^{...} or ^token
    if (raw[i] === '^') {
      if (raw[i + 1] === '{') {
        const grp = readBraceGroup(raw, i + 1);
        if (grp) {
          out += `<sup class="ab-sup">${renderByrneMathHTML(grp.content)}</sup>`;
          i = grp.nextIndex;
          continue;
        }
      } else {
        const m = /^([−-]?\d+|[A-Za-z])/.exec(raw.slice(i + 1));
        if (m) {
          out += `<sup class="ab-sup">${formatPlainMathText(m[1])}</sup>`;
          i += 1 + m[1].length;
          continue;
        }
      }
    }
    // Subscript _{...} or _token
    if (raw[i] === '_') {
      if (raw[i + 1] === '{') {
        const grp = readBraceGroup(raw, i + 1);
        if (grp) {
          out += `<sub class="ab-sub">${renderByrneMathHTML(grp.content)}</sub>`;
          i = grp.nextIndex;
          continue;
        }
      } else {
        const m = /^(\d+|[A-Za-z])/.exec(raw.slice(i + 1));
        if (m) {
          out += `<sub class="ab-sub">${formatPlainMathText(m[1])}</sub>`;
          i += 1 + m[1].length;
          continue;
        }
      }
    }
    // Consume plain text until next special token
    let j = i + 1;
    while (j < raw.length && raw[j] !== '{' && raw[j] !== '\\' && raw[j] !== '^' && raw[j] !== '_') j++;
    out += formatPlainMathText(raw.slice(i, j));
    i = j;
  }
  return out;
}

/**
 * Strips Byrne role tags and TeX-like markup into clean spoken/plain English text for voice narration.
 */
export function stripByrneMarkup(expr) {
  let out = String(expr ?? '');
  let prev = '';
  while (out !== prev) {
    prev = out;
    out = out
      .replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, '$1 over $2')
      .replace(/\\sqrt\{([^{}]+)\}/g, 'square root of $1')
      .replace(/\\text\{([^{}]*)\}/g, '$1')
      .replace(/\\xrightarrow\{([^{}]*)\}/g, ' ($1) to ')
      .replace(/\\%/g, '%')
      .replace(/\\mid(?![A-Za-z])/g, ' given ')
      .replace(/\\not</g, ' is not less than ')
      .replace(/\\not>/g, ' is not greater than ')
      .replace(/\\not=/g, ' does not equal ')
      .replace(/\{(?:given|blue|moves|red|stays|amber|yellow|proven|green):([^{}]*)\}/gi, '$1')
      .replace(/\^\{([^{}]+)\}/g, ' to the power of $1')
      .replace(/\^([−-]?\d+|[A-Za-z])/g, (_, p) => (p === '2' ? ' squared' : p === '3' ? ' cubed' : ` to the power of ${p}`))
      .replace(/_\{([^{}]+)\}/g, ' $1')
      .replace(/_(\d+|[A-Za-z])/g, ' $1');
  }
  return out
    .replace(/->/g, ' gives ')
    .replace(/!=/g, ' does not equal ')
    .replace(/<=/g, ' is at most ')
    .replace(/>=/g, ' is at least ')
    .replace(/\+-/g, ' plus or minus ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Formats seconds as `m:ss` (tabular numerals).
 */
export function formatBoardTime(seconds) {
  const s = Math.max(0, Math.floor(Number(seconds) || 0));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

/**
 * Normalizes an ordered list of worked-example steps into a deterministic, cumulative timeline.
 * Each step has `duration` (animation play seconds, default 2.2) and `pause` (dwell seconds, default 0.9).
 */
export function buildBoardTimeline(steps = []) {
  const list = Array.isArray(steps) ? steps : [];
  const beats = [];
  let cursor = 0;
  for (let i = 0; i < list.length; i++) {
    const raw = list[i] || {};
    const duration = Math.max(0.2, Number(raw.duration) || 2.2);
    const pause = Math.max(0, raw.pause === undefined ? 0.9 : Number(raw.pause) || 0);
    const start = cursor;
    const activeEnd = start + duration;
    const end = activeEnd + pause;
    beats.push({
      index: i,
      id: String(raw.id || `step-${i + 1}`),
      label: String(raw.label || `Step ${i + 1}`),
      math: String(raw.math || ''),
      reason: String(raw.reason || ''),
      caption: String(raw.caption || raw.reason || raw.label || ''),
      kind: raw.kind === 'mistake' ? 'mistake' : (raw.kind === 'answer' ? 'answer' : 'step'),
      duration,
      pause,
      start,
      activeEnd,
      end,
      data: raw.data || null,
    });
    cursor = end;
  }
  return {
    beats,
    count: beats.length,
    totalDuration: cursor,
  };
}

/**
 * Pure, stateless pose evaluation for any timestamp `t` in `[0, timeline.totalDuration]`.
 * Order-independent so scrubbing backwards, jumping to steps, and `?render` `window.seek(t)` match identically.
 */
export function boardPoseAt(timeline, t = 0) {
  const beats = timeline?.beats || [];
  const totalDuration = Math.max(0, Number(timeline?.totalDuration) || 0);
  if (!beats.length || totalDuration <= 0) {
    return {
      t: 0,
      duration: 0,
      progress: 0,
      stepIndex: 0,
      step: null,
      localT: 0,
      stepProgress: 0,
      eased: 0,
      visibleCount: 0,
      caption: '',
      isComplete: true,
    };
  }
  const ct = clamp(Number(t) || 0, 0, totalDuration);
  let idx = beats.length - 1;
  for (let i = 0; i < beats.length; i++) {
    if (ct < beats[i].end - 1e-9) {
      idx = i;
      break;
    }
  }
  const beat = beats[idx];
  const localT = clamp(ct - beat.start, 0, beat.end - beat.start);
  const stepProgress = clamp01(localT / beat.duration);
  return {
    t: ct,
    duration: totalDuration,
    progress: totalDuration > 0 ? ct / totalDuration : 0,
    stepIndex: idx,
    step: beat,
    localT,
    stepProgress,
    eased: ease(stepProgress),
    visibleCount: idx + 1,
    caption: beat.caption,
    isComplete: ct >= totalDuration - 1e-6,
  };
}

export function stepStartTime(timeline, index) {
  const beats = timeline?.beats || [];
  if (!beats.length) return 0;
  const i = clamp(Math.floor(Number(index) || 0), 0, beats.length - 1);
  return beats[i].start;
}

export function stepSettledTime(timeline, index) {
  const beats = timeline?.beats || [];
  if (!beats.length) return 0;
  const i = clamp(Math.floor(Number(index) || 0), 0, beats.length - 1);
  return beats[i].activeEnd;
}

/**
 * Pure static HTML renderer for the parallel "Text solution" view (accessible in Node tests & browser).
 */
export function renderBoardTextSolutionHTML(spec = {}, timeline = null) {
  const tl = timeline || buildBoardTimeline(spec.steps || []);
  const items = tl.beats.map(beat => {
    const cls = beat.kind === 'mistake' ? 'ab-text-step is-mistake' : (beat.kind === 'answer' ? 'ab-text-step is-answer' : 'ab-text-step');
    const badge = beat.kind === 'mistake' ? 'Watch out' : `Step ${beat.index + 1}`;
    return (
      `<li class="${cls}" data-step-index="${beat.index}">` +
      `  <div class="ab-text-head">` +
      `    <span class="ab-step-badge">${esc(badge)}</span>` +
      `    <strong class="ab-text-label">${esc(beat.label)}</strong>` +
      `  </div>` +
      (beat.math ? `  <div class="ab-math-line">${renderByrneMathHTML(beat.math)}</div>` : '') +
      (beat.reason ? `  <p class="ab-text-reason">${renderByrneMathHTML(beat.reason)}</p>` : '') +
      `</li>`
    );
  }).join('\n');

  const summary = spec.sayBack
    ? `<aside class="ab-sayback"><span class="ab-kicker">Say it back</span><p>${renderByrneMathHTML(spec.sayBack)}</p></aside>`
    : '';

  return `<ol class="ab-text-list">${items}</ol>${summary}`;
}

/**
 * Mounts an interactive scrubbable Byrne Mathematical Board into `containerEl`.
 * Supports Play/Pause, continuous scrub bar with step markers, speed toggle, live synced captions,
 * synchronized 2D SVG diagram rendering, keyboard shortcuts, and parallel "Text solution" toggle.
 */
export function mountBoard(containerEl, spec = {}, opts = {}) {
  if (!containerEl || typeof document === 'undefined') return null;

  const timeline = buildBoardTimeline(spec.steps || []);
  const reducedMotion = Boolean(
    opts.reducedMotion ?? (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches)
  );
  const renderOnly = Boolean(opts.renderOnly);

  let mode = opts.initialMode === 'text' ? 'text' : 'board';
  let speed = BOARD_SPEEDS.includes(Number(opts.initialSpeed)) ? Number(opts.initialSpeed) : 1;
  let captionsOn = opts.captions !== false;
  let stepsExpanded = false;
  let t = clamp(Number(opts.initialTime ?? (reducedMotion ? stepSettledTime(timeline, 0) : 0)) || 0, 0, timeline.totalDuration);
  let playing = Boolean(opts.autoplay && !reducedMotion && !renderOnly);
  let assistedFired = false;
  let lastStepIndex = -1;
  let raf = 0;
  let lastFrameTs = 0;
  let destroyed = false;

  const legend = Array.isArray(spec.legend) && spec.legend.length
    ? spec.legend
    : [
        { role: 'given', label: 'Starting numbers' },
        { role: 'moves', label: 'What changes' },
        { role: 'stays', label: 'What stays the same' },
      ];

  const root = document.createElement('section');
  const variant = opts.variant || (spec.kind === 'mistake' ? 'micro' : 'full');
  root.className = variant === 'micro' ? 'ab-board is-micro' : 'ab-board';
  root.setAttribute('aria-label', spec.title || 'Worked example board');
  root.tabIndex = 0;

  const stepRowsHTML = timeline.beats.map(beat => {
    const kindCls = beat.kind === 'mistake' ? ' is-mistake' : (beat.kind === 'answer' ? ' is-answer' : '');
    const numLabel = beat.kind === 'mistake' ? '!' : String(beat.index + 1);
    return (
      `<button type="button" class="ab-line${kindCls}" data-ab-step="${beat.index}" aria-current="false">` +
      `  <span class="ab-line-num" aria-hidden="true">${esc(numLabel)}</span>` +
      `  <span class="ab-line-body">` +
      `    <span class="ab-line-label">${esc(beat.label)}</span>` +
      (beat.math ? `    <span class="ab-math-line">${renderByrneMathHTML(beat.math)}</span>` : '') +
      (beat.reason ? `    <span class="ab-line-reason">${renderByrneMathHTML(beat.reason)}</span>` : '') +
      `  </span>` +
      `</button>`
    );
  }).join('\n');

  const tickButtonsHTML = timeline.beats.map(beat => {
    const pct = timeline.totalDuration > 0 ? (beat.start / timeline.totalDuration) * 100 : 0;
    return `<button type="button" class="ab-tick" data-ab-tick="${beat.index}" style="left:${pct.toFixed(2)}%" title="Jump to step ${beat.index + 1}: ${esc(beat.label)}" aria-label="Jump to step ${beat.index + 1}: ${esc(beat.label)}"></button>`;
  }).join('');

  const stepPillsHTML = timeline.beats.map(beat => {
    const numLabel = beat.kind === 'mistake' ? '!' : String(beat.index + 1);
    const kindCls = beat.kind === 'mistake' ? ' is-mistake' : '';
    return `<button type="button" class="ab-step-pill${kindCls}" data-ab-pill="${beat.index}" aria-current="false" aria-label="Step ${beat.index + 1}: ${esc(beat.label)}">${esc(numLabel)}</button>`;
  }).join('');

  const legendHTML = legend.map(item => {
    const role = ROLE_ALIASES[String(item.role || '').toLowerCase()] || 'given';
    return `<span class="ab-key-item"><span class="ab-dot ab-dot-${role}" aria-hidden="true"></span>${esc(item.label)}</span>`;
  }).join('');

  const speedButtonsHTML = BOARD_SPEEDS.map(sp =>
    `<button type="button" class="ab-speed-opt" data-ab-speed="${sp}" aria-pressed="${sp === speed}">${sp}×</button>`
  ).join('');

  root.innerHTML = [
    `<header class="ab-head">`,
    `  <div class="ab-head-text">`,
    spec.kicker ? `    <span class="ab-kicker">${esc(spec.kicker)}</span>` : '',
    `    <h2 class="ab-title">${esc(spec.title || 'Worked example')}</h2>`,
    spec.prompt ? `    <p class="ab-prompt">${renderByrneMathHTML(spec.prompt)}</p>` : '',
    `  </div>`,
    `  <div class="ab-mode-bar" role="group" aria-label="Explanation format">`,
    `    <button type="button" class="ab-mode-btn" data-ab-mode="board" aria-pressed="${mode === 'board'}">Play the board</button>`,
    `    <button type="button" class="ab-mode-btn" data-ab-mode="text" aria-pressed="${mode === 'text'}">Text solution</button>`,
    `  </div>`,
    `</header>`,
    `<div class="ab-board-pane" data-ab-pane="board"${mode !== 'board' ? ' hidden' : ''}>`,
    `  <div class="ab-stage-grid${typeof spec.renderDiagram === 'function' ? ' has-diagram' : ''}">`,
    typeof spec.renderDiagram === 'function'
      ? `    <div class="ab-diagram-card"><div class="ab-diagram-head"><span class="ab-kicker">Picture</span><div class="ab-key">${legendHTML}</div></div><div class="ab-diagram-slot" data-ab-diagram role="img" aria-label="${esc(spec.diagramAlt || spec.title || 'Mathematical diagram')}"></div></div>`
      : '',
    `    <div class="ab-steps-card" data-ab-steps-card>`,
    `      <div class="ab-steps-head"><span class="ab-kicker">Step by step</span><div class="ab-step-pills" role="group" aria-label="Jump to step">${stepPillsHTML}</div><div class="ab-steps-meta"><span class="ab-step-counter" data-ab-counter>1 / ${Math.max(1, timeline.count)}</span><button type="button" class="ab-steps-toggle" data-ab-steps-toggle aria-expanded="false">All ${Math.max(1, timeline.count)} steps ▾</button></div></div>`,
    `      <div class="ab-lines" data-ab-lines>${stepRowsHTML}</div>`,
    `    </div>`,
    `  </div>`,
    `  <div class="ab-caption-bar" data-ab-caption-bar${!captionsOn ? ' hidden' : ''} aria-live="polite">`,
    `    <span class="ab-caption-step" data-ab-caption-step>Step 1</span>`,
    `    <p class="ab-caption-text" data-ab-caption></p>`,
    `  </div>`,
    `  <div class="ab-transport" role="region" aria-label="Board playback controls">`,
    `    <div class="ab-transport-main">`,
    `      <button type="button" class="ab-play-btn" data-ab-play aria-pressed="${playing}">${playing ? 'Pause' : 'Play'}</button>`,
    `      <button type="button" class="ab-ctl-btn" data-ab-prev aria-label="Previous step">←</button>`,
    `      <button type="button" class="ab-ctl-btn" data-ab-next aria-label="Next step">→</button>`,
    `      <button type="button" class="ab-ctl-btn ab-speed-cycle" data-ab-speed-cycle aria-label="Playback speed ${speed}×">${speed}×</button>`,
    `      <button type="button" class="ab-ctl-btn ab-replay-btn" data-ab-replay aria-label="Replay from start">Replay</button>`,
    `      <div class="ab-scrub-wrap">`,
    `        <div class="ab-ticks" aria-hidden="false">${tickButtonsHTML}</div>`,
    `        <input type="range" class="ab-scrub" data-ab-scrub min="0" max="${timeline.totalDuration.toFixed(3)}" step="0.01" value="${t.toFixed(3)}" aria-label="Board timeline">`,
    `      </div>`,
    `      <output class="ab-time" data-ab-time>${formatBoardTime(t)} / ${formatBoardTime(timeline.totalDuration)}</output>`,
    `    </div>`,
    `    <div class="ab-transport-meta">`,
    `      <div class="ab-speed-group" role="group" aria-label="Playback speed"><span class="ab-speed-label">Speed</span>${speedButtonsHTML}</div>`,
    `      <button type="button" class="ab-ctl-btn ab-cc-btn" data-ab-cc aria-pressed="${captionsOn}">Captions</button>`,
    `    </div>`,
    `  </div>`,
    `</div>`,
    `<div class="ab-text-pane" data-ab-pane="text"${mode !== 'text' ? ' hidden' : ''}>`,
    renderBoardTextSolutionHTML(spec, timeline),
    `</div>`,
  ].filter(Boolean).join('\n');

  containerEl.innerHTML = '';
  containerEl.appendChild(root);

  const boardPane = root.querySelector('[data-ab-pane="board"]');
  const textPane = root.querySelector('[data-ab-pane="text"]');
  const diagramSlot = root.querySelector('[data-ab-diagram]');
  const counterEl = root.querySelector('[data-ab-counter]');
  const captionBar = root.querySelector('[data-ab-caption-bar]');
  const captionStepEl = root.querySelector('[data-ab-caption-step]');
  const captionEl = root.querySelector('[data-ab-caption]');
  const playBtn = root.querySelector('[data-ab-play]');
  const prevBtn = root.querySelector('[data-ab-prev]');
  const nextBtn = root.querySelector('[data-ab-next]');
  const replayBtn = root.querySelector('[data-ab-replay]');
  const scrubInput = root.querySelector('[data-ab-scrub]');
  const timeOut = root.querySelector('[data-ab-time]');
  const ccBtn = root.querySelector('[data-ab-cc]');
  const stepsCard = root.querySelector('[data-ab-steps-card]');
  const stepsToggleBtn = root.querySelector('[data-ab-steps-toggle]');
  const speedCycleBtn = root.querySelector('[data-ab-speed-cycle]');
  const lineEls = [...root.querySelectorAll('[data-ab-step]')];
  const tickEls = [...root.querySelectorAll('[data-ab-tick]')];
  const pillEls = [...root.querySelectorAll('[data-ab-pill]')];
  const modeBtns = [...root.querySelectorAll('[data-ab-mode]')];
  const speedBtns = [...root.querySelectorAll('[data-ab-speed]')];

  function notifyAssisted(source) {
    if (assistedFired) return;
    assistedFired = true;
    opts.onAssisted?.({ source, boardId: spec.id || '' });
  }

  function render() {
    const pose = boardPoseAt(timeline, t);

    if (counterEl) {
      counterEl.textContent = `${pose.stepIndex + 1} / ${Math.max(1, timeline.count)}`;
    }
    if (captionStepEl && pose.step) {
      captionStepEl.textContent = pose.step.kind === 'mistake'
        ? 'Watch out'
        : `Step ${pose.stepIndex + 1} · ${pose.step.label}`;
    }
    if (captionEl) {
      captionEl.innerHTML = renderByrneMathHTML(pose.caption);
    }
    if (captionBar) {
      captionBar.hidden = !captionsOn;
    }
    if (scrubInput) {
      scrubInput.value = pose.t.toFixed(3);
      const pct = timeline.totalDuration > 0 ? (pose.t / timeline.totalDuration) * 100 : 0;
      scrubInput.style.setProperty('--ab-fill', `${pct.toFixed(2)}%`);
    }
    if (timeOut) {
      timeOut.textContent = `${formatBoardTime(pose.t)} / ${formatBoardTime(timeline.totalDuration)}`;
    }
    if (playBtn) {
      playBtn.setAttribute('aria-pressed', String(playing));
      playBtn.textContent = playing ? 'Pause' : (pose.isComplete ? 'Replay' : 'Play');
    }
    if (prevBtn) prevBtn.disabled = pose.stepIndex <= 0 && pose.localT <= 0.05;
    if (nextBtn) nextBtn.disabled = pose.stepIndex >= timeline.count - 1 && pose.stepProgress >= 1;

    for (let i = 0; i < lineEls.length; i++) {
      const el = lineEls[i];
      const isActive = i === pose.stepIndex;
      const isDone = i < pose.stepIndex;
      const isFuture = i > pose.stepIndex;
      el.classList.toggle('is-active', isActive);
      el.classList.toggle('is-done', isDone);
      el.classList.toggle('is-future', isFuture);
      el.setAttribute('aria-current', isActive ? 'step' : 'false');
    }

    for (let i = 0; i < tickEls.length; i++) {
      tickEls[i].classList.toggle('is-active', i === pose.stepIndex);
      tickEls[i].classList.toggle('is-done', i < pose.stepIndex);
    }

    for (let i = 0; i < pillEls.length; i++) {
      pillEls[i].classList.toggle('is-active', i === pose.stepIndex);
      pillEls[i].classList.toggle('is-done', i < pose.stepIndex);
      pillEls[i].setAttribute('aria-current', i === pose.stepIndex ? 'step' : 'false');
    }

    if (diagramSlot && typeof spec.renderDiagram === 'function') {
      diagramSlot.innerHTML = spec.renderDiagram(pose, spec);
    }

    if (pose.stepIndex !== lastStepIndex) {
      lastStepIndex = pose.stepIndex;
      opts.onStepChange?.(pose.stepIndex, pose.step, {
        ...pose,
        plainCaption: stripByrneMarkup(pose.caption),
      });
    }

    return pose;
  }

  function stopLoop() {
    if (raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
    lastFrameTs = 0;
  }

  function tick(ts) {
    if (destroyed || !playing) {
      stopLoop();
      return;
    }
    const dt = lastFrameTs ? Math.min(0.05, Math.max(0, (ts - lastFrameTs) / 1000)) : 0;
    lastFrameTs = ts;
    t = clamp(t + dt * speed, 0, timeline.totalDuration);
    const pose = render();
    if (pose.isComplete) {
      playing = false;
      render();
      stopLoop();
      return;
    }
    raf = requestAnimationFrame(tick);
  }

  function play() {
    if (renderOnly || destroyed) return;
    notifyAssisted('play');
    if (t >= timeline.totalDuration - 1e-4) t = 0;
    playing = true;
    render();
    stopLoop();
    raf = requestAnimationFrame(tick);
  }

  function pause() {
    playing = false;
    stopLoop();
    render();
  }

  function seek(nextT) {
    t = clamp(Number(nextT) || 0, 0, timeline.totalDuration);
    return render();
  }

  function setStep(idx, { settled = false } = {}) {
    playing = false;
    stopLoop();
    t = settled ? stepSettledTime(timeline, idx) : stepStartTime(timeline, idx);
    return render();
  }

  function setMode(nextMode) {
    mode = nextMode === 'text' ? 'text' : 'board';
    if (mode === 'text') {
      notifyAssisted('text');
      pause();
    }
    if (boardPane) boardPane.hidden = mode !== 'board';
    if (textPane) textPane.hidden = mode !== 'text';
    for (const btn of modeBtns) {
      btn.setAttribute('aria-pressed', String(btn.dataset.abMode === mode));
    }
  }

  function setSpeed(nextSpeed) {
    const val = Number(nextSpeed);
    if (!Number.isFinite(val) || val <= 0) return;
    speed = val;
    for (const btn of speedBtns) {
      btn.setAttribute('aria-pressed', String(Number(btn.dataset.abSpeed) === speed));
    }
    if (speedCycleBtn) {
      speedCycleBtn.textContent = `${speed}×`;
      speedCycleBtn.setAttribute('aria-label', `Playback speed ${speed}×`);
    }
  }

  function setStepsExpanded(nextExpanded) {
    stepsExpanded = Boolean(nextExpanded);
    if (stepsCard) stepsCard.classList.toggle('is-steps-expanded', stepsExpanded);
    if (stepsToggleBtn) {
      stepsToggleBtn.setAttribute('aria-expanded', String(stepsExpanded));
      stepsToggleBtn.textContent = stepsExpanded
        ? 'Hide steps ▴'
        : `All ${Math.max(1, timeline.count)} steps ▾`;
    }
  }

  const onClick = e => {
    const modeBtn = e.target.closest('[data-ab-mode]');
    if (modeBtn) {
      setMode(modeBtn.dataset.abMode);
      return;
    }
    const speedBtn = e.target.closest('[data-ab-speed]');
    if (speedBtn) {
      setSpeed(Number(speedBtn.dataset.abSpeed));
      return;
    }
    if (e.target.closest('[data-ab-speed-cycle]')) {
      const idx = BOARD_SPEEDS.indexOf(speed);
      const next = BOARD_SPEEDS[(idx + 1) % BOARD_SPEEDS.length];
      setSpeed(next);
      return;
    }
    if (e.target.closest('[data-ab-steps-toggle]')) {
      setStepsExpanded(!stepsExpanded);
      return;
    }
    if (e.target.closest('[data-ab-play]')) {
      if (playing) pause();
      else play();
      return;
    }
    if (e.target.closest('[data-ab-prev]')) {
      const cur = boardPoseAt(timeline, t);
      const target = cur.localT > 0.35 ? cur.stepIndex : Math.max(0, cur.stepIndex - 1);
      setStep(target, { settled: reducedMotion });
      return;
    }
    if (e.target.closest('[data-ab-next]')) {
      notifyAssisted('step');
      const cur = boardPoseAt(timeline, t);
      const target = Math.min(timeline.count - 1, cur.stepIndex + 1);
      setStep(target, { settled: true });
      return;
    }
    if (e.target.closest('[data-ab-replay]')) {
      t = 0;
      if (reducedMotion) render();
      else play();
      return;
    }
    if (e.target.closest('[data-ab-cc]')) {
      captionsOn = !captionsOn;
      if (ccBtn) ccBtn.setAttribute('aria-pressed', String(captionsOn));
      render();
      return;
    }
    const lineBtn = e.target.closest('[data-ab-step]');
    if (lineBtn) {
      notifyAssisted('line');
      setStep(Number(lineBtn.dataset.abStep), { settled: true });
      return;
    }
    const tickBtn = e.target.closest('[data-ab-tick]');
    if (tickBtn) {
      notifyAssisted('tick');
      setStep(Number(tickBtn.dataset.abTick), { settled: true });
      return;
    }
    const pillBtn = e.target.closest('[data-ab-pill]');
    if (pillBtn) {
      notifyAssisted('pill');
      setStep(Number(pillBtn.dataset.abPill), { settled: true });
    }
  };

  const onInput = e => {
    if (e.target !== scrubInput) return;
    notifyAssisted('scrub');
    playing = false;
    stopLoop();
    seek(Number(scrubInput.value));
  };

  const onKeyDown = e => {
    if (e.target.closest?.('input, textarea, select')) return;
    if (mode !== 'board') return;
    if (e.key === ' ') {
      e.preventDefault();
      if (playing) pause();
      else play();
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      notifyAssisted('step');
      const cur = boardPoseAt(timeline, t);
      setStep(Math.min(timeline.count - 1, cur.stepIndex + 1), { settled: true });
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      notifyAssisted('step');
      const cur = boardPoseAt(timeline, t);
      setStep(Math.max(0, cur.stepIndex - 1), { settled: true });
    } else if (e.key === 'r' || e.key === 'R') {
      e.preventDefault();
      t = 0;
      if (reducedMotion) render();
      else play();
    }
  };

  root.addEventListener('click', onClick);
  root.addEventListener('input', onInput);
  root.addEventListener('keydown', onKeyDown);

  render();
  if (playing) raf = requestAnimationFrame(tick);

  return {
    root,
    timeline,
    seek,
    play,
    pause,
    setStep,
    setMode,
    setSpeed,
    getPose: () => boardPoseAt(timeline, t),
    destroy() {
      destroyed = true;
      stopLoop();
      root.removeEventListener('click', onClick);
      root.removeEventListener('input', onInput);
      root.removeEventListener('keydown', onKeyDown);
    },
  };
}
