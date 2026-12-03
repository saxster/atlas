// engine/board.js — Scrubbable Byrne-coloured animated mathematical board (pure-leaf, zero Three.js / WebGL).
// Pairs a deterministic seek(t) timeline, live synced plain-English captions, playback speed control,
// stacked Byrne-coloured math steps, a synchronized 2D SVG diagram stage, and an instant Text Solution view.

import { clamp, clamp01, ease } from './motion.js';

export const BOARD_SPEEDS = Object.freeze([0.75, 1, 1.25, 1.5]);

export const BOARD_SUBJECT_PRESETS = Object.freeze({
  maths: Object.freeze({
    legend: Object.freeze([
      { role: 'given', label: 'Starting numbers' },
      { role: 'moves', label: 'What changes' },
      { role: 'stays', label: 'What stays the same' },
    ]),
    variantLabel: 'New numbers',
    textModeLabel: 'Text solution',
    diagramAriaLabel: 'Mathematical diagram',
  }),
  physics: Object.freeze({
    legend: Object.freeze([
      { role: 'given', label: 'Given quantities' },
      { role: 'moves', label: 'What changes' },
      { role: 'stays', label: 'What is conserved' },
    ]),
    variantLabel: 'New conditions',
    textModeLabel: 'Text solution',
    diagramAriaLabel: 'Physics diagram',
  }),
  chemistry: Object.freeze({
    legend: Object.freeze([
      { role: 'given', label: 'Starting substances' },
      { role: 'moves', label: 'What shifts' },
      { role: 'stays', label: 'Conserved atoms & charge' },
    ]),
    variantLabel: 'New conditions',
    textModeLabel: 'Text walkthrough',
    diagramAriaLabel: 'Chemistry diagram',
  }),
  biology: Object.freeze({
    legend: Object.freeze([
      { role: 'given', label: 'Structure & starting state' },
      { role: 'moves', label: 'Active process' },
      { role: 'stays', label: 'Living rule' },
    ]),
    variantLabel: 'New specimen',
    textModeLabel: 'Text walkthrough',
    diagramAriaLabel: 'Biology diagram',
  }),
  'critical-thinking': Object.freeze({
    legend: Object.freeze([
      { role: 'given', label: 'Claim & evidence' },
      { role: 'moves', label: 'Test or counterfactual' },
      { role: 'stays', label: 'Reasoning invariant' },
    ]),
    variantLabel: 'New case',
    textModeLabel: 'Text walkthrough',
    diagramAriaLabel: 'Critical thinking diagram',
  }),
});

const SCIENCE_MACROS = Object.freeze({
  rightleftharpoons: '⇌',
  rightarrow: '→',
  leftarrow: '←',
  implies: '⇒',
  to: '→',
  land: '∧',
  Delta: 'Δ',
  lambda: 'λ',
  Omega: 'Ω',
  mu: 'μ',
  theta: 'θ',
  pi: 'π',
  rho: 'ρ',
  Phi: 'Φ',
  phi: 'φ',
  alpha: 'α',
  beta: 'β',
  gamma: 'γ',
  delta: 'δ',
  Psi: 'Ψ',
  uparrow: '↑',
  downarrow: '↓',
  quad: '  ',
  cdot: '·',
  cdots: '⋯',
  times: '×',
  circ: '°',
  neq: '≠',
  approx: '≈',
  sim: '∼',
  propto: '∝',
  perp: '⊥',
  gg: '≫',
  ll: '≪',
  pm: '±',
});

const ION_CHARGE_RE = /^\d*[+−-]$/;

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
    .replace(/&lt;=&gt;/g, '⇌')
    .replace(/&lt;-&gt;/g, '⇌')
    .replace(/&lt;=/g, '≤')
    .replace(/&gt;=/g, '≥')
    .replace(/!=/g, '≠')
    .replace(/-&gt;/g, '→')
    .replace(/\+-/g, '±');
}

function formatChargeText(text) {
  return formatPlainMathText(text).replace(/-/g, '−');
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
    // \xrightleftharpoons{label}
    if (raw.startsWith('\\xrightleftharpoons{', i)) {
      const grp = readBraceGroup(raw, i + 19);
      if (grp) {
        out += `<span class="ab-xarrow ab-eq-arrow"><span class="ab-xarrow-lbl">${renderByrneMathHTML(grp.content)}</span><span class="ab-xarrow-sym" aria-hidden="true">⇌</span></span>`;
        i = grp.nextIndex;
        continue;
      }
    }
    // Escaped symbols: \%, \&, \mid, \not<, \not>, \not= and science macros
    if (raw.startsWith('\\%', i)) {
      out += '%';
      i += 2;
      continue;
    }
    if (raw.startsWith('\\$', i)) {
      out += '$';
      i += 2;
      continue;
    }
    if (raw.startsWith('\\&', i)) {
      out += '&amp;';
      i += 2;
      continue;
    }
    if (raw.startsWith('\\;', i) || raw.startsWith('\\,', i)) {
      out += ' ';
      i += 2;
      continue;
    }
    if (raw.startsWith('{,}', i)) {
      out += ',';
      i += 3;
      continue;
    }
    if (raw.startsWith('\\{', i)) {
      out += '{';
      i += 2;
      continue;
    }
    if (raw.startsWith('\\}', i)) {
      out += '}';
      i += 2;
      continue;
    }
    if (raw.startsWith('\\mid', i) && !/[A-Za-z]/.test(raw[i + 4] || '')) {
      out += '<span class="ab-mid">|</span>';
      i += 4;
      continue;
    }
    if (raw.startsWith('\\not\\implies', i) && !/[A-Za-z]/.test(raw[i + 12] || '')) {
      out += '⇏';
      i += 12;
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
    if (raw[i] === '\\') {
      const mMacro = /^\\([A-Za-z]+)/.exec(raw.slice(i));
      if (mMacro && Object.prototype.hasOwnProperty.call(SCIENCE_MACROS, mMacro[1])) {
        out += SCIENCE_MACROS[mMacro[1]];
        i += mMacro[0].length;
        continue;
      }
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
    // Superscript ^{...} or ^ionCharge / ^token
    if (raw[i] === '^') {
      if (raw[i + 1] === '{') {
        const grp = readBraceGroup(raw, i + 1);
        if (grp) {
          const trimmed = grp.content.trim();
          if (ION_CHARGE_RE.test(trimmed)) {
            out += `<sup class="ab-sup ab-charge">${formatChargeText(trimmed)}</sup>`;
          } else {
            out += `<sup class="ab-sup">${renderByrneMathHTML(grp.content)}</sup>`;
          }
          i = grp.nextIndex;
          continue;
        }
      } else {
        const mCharge = /^(\d*[+−-])(?![0-9])/.exec(raw.slice(i + 1));
        if (mCharge) {
          out += `<sup class="ab-sup ab-charge">${formatChargeText(mCharge[1])}</sup>`;
          i += 1 + mCharge[1].length;
          continue;
        }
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
 * Science-aware: speaks ionic charges (Fe^{2+} -> "Fe 2 plus"), equilibrium arrows (⇌ / <=> ->
 * "is in equilibrium with"), chemical subscripts (H_2O -> "H 2 O", SO_4^{2-} -> "S O 4 2 minus"),
 * and common SI compound units cleanly.
 */
export function stripByrneMarkup(expr, opts = {}) {
  const arrowPhrase = opts?.subject === 'chemistry' ? ' reacts to form ' : ' gives ';
  let out = String(expr ?? '');
  let prev = '';
  while (out !== prev) {
    prev = out;
    out = out
      .replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, '$1 over $2')
      .replace(/\\sqrt\{([^{}]+)\}/g, 'square root of $1')
      .replace(/\\quad(?![A-Za-z])/g, ', ')
      .replace(/\\circ(?![A-Za-z])/g, ' degrees')
      .replace(/\\text\{([^{}]*)\}/g, '$1')
      .replace(/\\xrightleftharpoons\{([^{}]*)\}/g, ' ($1) is in equilibrium with ')
      .replace(/\\xrightarrow\{([^{}]*)\}/g, ' ($1) to ')
      .replace(/\\rightleftharpoons(?![A-Za-z])/g, ' is in equilibrium with ')
      .replace(/\\not\\implies(?![A-Za-z])/g, ' does not imply ')
      .replace(/\\implies(?![A-Za-z])/g, ' implies ')
      .replace(/\\rightarrow(?![A-Za-z])/g, arrowPhrase)
      .replace(/\\to(?![A-Za-z])/g, arrowPhrase)
      .replace(/\\land(?![A-Za-z])/g, ' and ')
      .replace(/\\leftarrow(?![A-Za-z])/g, ' pulls left from ')
      .replace(/\\Delta(?![A-Za-z])/g, 'delta ')
      .replace(/\\delta(?![A-Za-z])/g, 'partial ')
      .replace(/\\Psi(?![A-Za-z])/g, 'water potential ')
      .replace(/\\uparrow(?![A-Za-z])/g, ' increases ')
      .replace(/\\downarrow(?![A-Za-z])/g, ' decreases ')
      .replace(/\\;|\\,/g, ' ')
      .replace(/\\\{|\\\}/g, '')
      .replace(/\{,\}/g, ',')
      .replace(/\\\$/g, '$')
      .replace(/\\lambda(?![A-Za-z])/g, 'lambda ')
      .replace(/\\Omega(?![A-Za-z])/g, ' ohms')
      .replace(/\\mu(?![A-Za-z])/g, 'micro')
      .replace(/\\theta(?![A-Za-z])/g, 'theta ')
      .replace(/\\pi(?![A-Za-z])/g, 'pi')
      .replace(/\\rho(?![A-Za-z])/g, 'rho ')
      .replace(/\\Phi(?![A-Za-z])/g, 'flux ')
      .replace(/\\phi(?![A-Za-z])/g, 'threshold ')
      .replace(/\\alpha(?![A-Za-z])/g, 'alpha ')
      .replace(/\\beta(?![A-Za-z])/g, 'beta ')
      .replace(/\\gamma(?![A-Za-z])/g, 'gamma ')
      .replace(/\\cdots(?![A-Za-z])/g, ' and so on ')
      .replace(/\\cdot(?![A-Za-z])/g, ' ')
      .replace(/\\times(?![A-Za-z])/g, ' times ')
      .replace(/\\neq(?![A-Za-z])/g, ' does not equal ')
      .replace(/\\approx(?![A-Za-z])/g, ' is about ')
      .replace(/\\sim(?![A-Za-z])/g, ' about ')
      .replace(/\\propto(?![A-Za-z])/g, ' is proportional to ')
      .replace(/\\perp(?![A-Za-z])/g, ' is perpendicular to ')
      .replace(/\\gg(?![A-Za-z])/g, ' is much greater than ')
      .replace(/\\ll(?![A-Za-z])/g, ' is much less than ')
      .replace(/\\pm(?![A-Za-z])/g, ' plus or minus ')
      .replace(/\\&/g, ' and ')
      .replace(/\\%/g, '%')
      .replace(/\\mid(?![A-Za-z])/g, ' given ')
      .replace(/\\not</g, ' is not less than ')
      .replace(/\\not>/g, ' is not greater than ')
      .replace(/\\not=/g, ' does not equal ')
      .replace(/\{(?:given|blue|moves|red|stays|amber|yellow|proven|green):([^{}]*)\}/gi, '$1');
  }

  // Separate element symbols inside chemical formulas with subscripts/charges (e.g. FeSO_4 -> Fe S O_4, SO_4^{2-} -> S O_4^{2-}, CO_2 -> C O_2)
  out = out
    .replace(/([a-z])([A-Z])(?=[A-Za-z0-9]*[_^])/g, '$1 $2')
    .replace(/([A-Z])([A-Z])(?=[_^])/g, '$1 $2');

  // SI negative/compound units before generic powers
  out = out
    .replace(/\bm\s*s\^\{?[−-]2\}?(?![A-Za-z0-9])/g, 'metres per second squared')
    .replace(/\bm\/s\^\{?2\}?(?![A-Za-z0-9])/g, 'metres per second squared')
    .replace(/\bm\s*s\^\{?[−-]1\}?(?![A-Za-z0-9])/g, 'metres per second')
    .replace(/\bmol\s*dm\^\{?[−-]3\}?(?![A-Za-z0-9])/g, 'moles per decimetre cubed')
    .replace(/\bmol\/dm\^\{?3\}?(?![A-Za-z0-9])/g, 'moles per decimetre cubed');

  // Ionic charges BEFORE mathematical exponents: Fe^{2+}, SO_4^{2-}, Na^+, OH^-, Fe^2+
  out = out
    .replace(/\^\{(\d*)([+−-])\}/g, (_, n, s) => ` ${n ? `${n} ` : ''}${s === '+' ? 'plus' : 'minus'}`)
    .replace(/\^(\d*)([+−-])(?![0-9])/g, (_, n, s) => ` ${n ? `${n} ` : ''}${s === '+' ? 'plus' : 'minus'}`);

  // Mathematical exponents & chemical/math subscripts
  out = out
    .replace(/\^\{([^{}]+)\}/g, (_, p) => (p === '2' ? ' squared' : p === '3' ? ' cubed' : ` to the power of ${p}`))
    .replace(/\^([−-]?\d+|[A-Za-z])/g, (_, p) => (p === '2' ? ' squared' : p === '3' ? ' cubed' : ` to the power of ${p}`))
    .replace(/_\{([^{}]+)\}(?=[A-Z])/g, ' $1 ')
    .replace(/_\{([^{}]+)\}/g, ' $1')
    .replace(/_(\d+|[A-Za-z])(?=[A-Z])/g, ' $1 ')
    .replace(/_(\d+|[A-Za-z])/g, ' $1');

  // Unwrap outer Byrne role tags that previously enclosed braced superscripts/subscripts (e.g. {moves:10^{-9}})
  prev = '';
  while (out !== prev) {
    prev = out;
    out = out.replace(/\{(?:given|blue|moves|red|stays|amber|yellow|proven|green):([^{}]*)\}/gi, '$1');
  }

  return out
    .replace(/<=>|<->|⇌/g, ' is in equilibrium with ')
    .replace(/->|→/g, arrowPhrase)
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
    const kind = raw.kind === 'mistake' ? 'mistake'
      : (raw.kind === 'answer' ? 'answer'
        : (raw.kind === 'predict-gate' ? 'predict-gate' : 'step'));
    const predict = raw.predict && Array.isArray(raw.predict.choices) && raw.predict.choices.length >= 2
      ? {
          prompt: String(raw.predict.prompt || raw.label || 'Predict what happens next'),
          choices: raw.predict.choices.map((c, ci) => ({
            id: String(c?.id || `c-${ci + 1}`),
            label: String(c?.label || ''),
            role: ROLE_ALIASES[String(c?.role || '').toLowerCase()] || 'given',
            isCorrect: Boolean(c?.isCorrect),
            feedback: String(c?.feedback || ''),
          })),
        }
      : null;
    beats.push({
      index: i,
      id: String(raw.id || `step-${i + 1}`),
      label: String(raw.label || `Step ${i + 1}`),
      math: String(raw.math || ''),
      reason: String(raw.reason || ''),
      caption: String(raw.caption || raw.reason || raw.label || ''),
      kind,
      predict,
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
    const cls = beat.kind === 'mistake' ? 'ab-text-step is-mistake'
      : (beat.kind === 'answer' ? 'ab-text-step is-answer'
        : (beat.kind === 'predict-gate' ? 'ab-text-step is-predict' : 'ab-text-step'));
    const badge = beat.kind === 'mistake' ? 'Watch out'
      : (beat.kind === 'predict-gate' ? 'Predict first' : `Step ${beat.index + 1}`);
    if (beat.kind === 'predict-gate' && beat.predict) {
      const correctChoice = beat.predict.choices.find(c => c.isCorrect);
      const choicesText = beat.predict.choices.map(c => renderByrneMathHTML(c.label)).join(' · ');
      return (
        `<li class="${cls}" data-step-index="${beat.index}">` +
        `  <div class="ab-text-head">` +
        `    <span class="ab-step-badge">${esc(badge)}</span>` +
        `    <strong class="ab-text-label">${renderByrneMathHTML(beat.predict.prompt)}</strong>` +
        `  </div>` +
        `  <p class="ab-text-reason">Choices: ${choicesText}</p>` +
        `  <details class="ab-text-predict"><summary>Check the prediction</summary>` +
        (correctChoice ? `<p class="ab-text-reason"><strong>${renderByrneMathHTML(correctChoice.label)}</strong> — ${renderByrneMathHTML(correctChoice.feedback)}</p>` : '') +
        `  </details>` +
        `</li>`
      );
    }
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
 * synchronized 2D SVG diagram rendering, keyboard shortcuts, Predict-Then-Play checkpoints,
 * parameterized "New numbers" replay, Clara voice-synced playback, and parallel "Text solution" toggle.
 */
export function mountBoard(containerEl, spec = {}, opts = {}) {
  if (!containerEl || typeof document === 'undefined') return null;

  const variantCount = (typeof spec.makeVariant === 'function' && Number(spec.variantCount) > 1)
    ? Math.floor(Number(spec.variantCount))
    : 1;
  let activeVariantIndex = variantCount > 1
    ? ((Math.floor(Number(opts.initialVariant) || 0) % variantCount) + variantCount) % variantCount
    : 0;
  let activeSpec = variantCount > 1 ? spec.makeVariant(activeVariantIndex) : spec;
  let timeline = buildBoardTimeline(activeSpec.steps || []);

  const reducedMotion = Boolean(
    opts.reducedMotion ?? (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches)
  );
  const renderOnly = Boolean(opts.renderOnly);

  let mode = opts.initialMode === 'text' ? 'text' : 'board';
  let speed = BOARD_SPEEDS.includes(Number(opts.initialSpeed)) ? Number(opts.initialSpeed) : 1;
  let captionsOn = opts.captions !== false;
  let voiceSync = Boolean(opts.voiceSync);
  let voiceHolding = false;
  let stepsExpanded = false;
  let t = clamp(Number(opts.initialTime ?? (reducedMotion ? stepSettledTime(timeline, 0) : 0)) || 0, 0, timeline.totalDuration);
  let playing = Boolean(opts.autoplay && !reducedMotion && !renderOnly);
  let assistedFired = false;
  let lastStepIndex = -1;
  let raf = 0;
  let lastFrameTs = 0;
  let autoUnlockTimer = 0;
  let destroyed = false;
  const answeredGates = new Map();

  const root = document.createElement('section');
  const variant = opts.variant || (activeSpec.kind === 'mistake' ? 'micro' : 'full');
  const getSubjectKey = () => {
    const raw = String(activeSpec.subject || spec.subject || opts.subject || 'maths').toLowerCase();
    return Object.prototype.hasOwnProperty.call(BOARD_SUBJECT_PRESETS, raw) ? raw : 'maths';
  };
  const getPreset = () => BOARD_SUBJECT_PRESETS[getSubjectKey()] || BOARD_SUBJECT_PRESETS.maths;
  root.className = variant === 'micro' ? 'ab-board is-micro' : 'ab-board';
  root.dataset.subject = getSubjectKey();
  root.setAttribute('aria-label', activeSpec.title || 'Worked example board');
  root.tabIndex = 0;

  let boardPane, textPane, diagramSlot, counterEl, captionBar, captionStepEl, captionEl;
  let predictSlot, playBtn, prevBtn, nextBtn, replayBtn, scrubInput, timeOut, ccBtn;
  let stepsCard, stepsToggleBtn, speedCycleBtn, variantBtn;
  let lineEls = [], tickEls = [], pillEls = [], modeBtns = [], speedBtns = [];

  function buildMarkup() {
    const preset = getPreset();
    root.dataset.subject = getSubjectKey();
    const legend = Array.isArray(activeSpec.legend) && activeSpec.legend.length
      ? activeSpec.legend
      : preset.legend;

    const stepRowsHTML = timeline.beats.map(beat => {
      const kindCls = beat.kind === 'mistake' ? ' is-mistake'
        : (beat.kind === 'answer' ? ' is-answer'
          : (beat.kind === 'predict-gate' ? ' is-predict' : ''));
      const numLabel = beat.kind === 'mistake' ? '!'
        : (beat.kind === 'predict-gate' ? '?' : String(beat.index + 1));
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
      const cls = beat.kind === 'predict-gate' ? 'ab-tick is-predict' : 'ab-tick';
      return `<button type="button" class="${cls}" data-ab-tick="${beat.index}" style="left:${pct.toFixed(2)}%" title="Jump to step ${beat.index + 1}: ${esc(beat.label)}" aria-label="Jump to step ${beat.index + 1}: ${esc(beat.label)}"></button>`;
    }).join('');

    const stepPillsHTML = timeline.beats.map(beat => {
      const numLabel = beat.kind === 'mistake' ? '!'
        : (beat.kind === 'predict-gate' ? '?' : String(beat.index + 1));
      const kindCls = beat.kind === 'mistake' ? ' is-mistake'
        : (beat.kind === 'predict-gate' ? ' is-predict' : '');
      return `<button type="button" class="ab-step-pill${kindCls}" data-ab-pill="${beat.index}" aria-current="false" aria-label="Step ${beat.index + 1}: ${esc(beat.label)}">${esc(numLabel)}</button>`;
    }).join('');

    const legendHTML = legend.map(item => {
      const role = ROLE_ALIASES[String(item.role || '').toLowerCase()] || 'given';
      return `<span class="ab-key-item"><span class="ab-dot ab-dot-${role}" aria-hidden="true"></span>${esc(item.label)}</span>`;
    }).join('');

    const speedButtonsHTML = BOARD_SPEEDS.map(sp =>
      `<button type="button" class="ab-speed-opt" data-ab-speed="${sp}" aria-pressed="${sp === speed}">${sp}×</button>`
    ).join('');

    const variantLabel = activeSpec.variantLabel || spec.variantLabel || preset.variantLabel;
    const textModeLabel = activeSpec.textModeLabel || spec.textModeLabel || preset.textModeLabel;
    const diagramAria = activeSpec.diagramAlt || activeSpec.title || preset.diagramAriaLabel;

    const variantBtnHTML = variantCount > 1
      ? `<button type="button" class="ab-ctl-btn ab-variant-btn" data-ab-variant aria-label="${esc(variantLabel)}, set ${activeVariantIndex + 1} of ${variantCount}">${esc(variantLabel)} (${activeVariantIndex + 1}/${variantCount})</button>`
      : '';

    root.setAttribute('aria-label', activeSpec.title || 'Worked example board');
    root.innerHTML = [
      `<header class="ab-head">`,
      `  <div class="ab-head-text">`,
      activeSpec.kicker ? `    <span class="ab-kicker">${esc(activeSpec.kicker)}</span>` : '',
      `    <h2 class="ab-title">${esc(activeSpec.title || 'Worked example')}</h2>`,
      activeSpec.prompt ? `    <p class="ab-prompt">${renderByrneMathHTML(activeSpec.prompt)}</p>` : '',
      `  </div>`,
      `  <div class="ab-head-actions">`,
      variantBtnHTML,
      `    <div class="ab-mode-bar" role="group" aria-label="Explanation format">`,
      `      <button type="button" class="ab-mode-btn" data-ab-mode="board" aria-pressed="${mode === 'board'}">Play the board</button>`,
      `      <button type="button" class="ab-mode-btn" data-ab-mode="text" aria-pressed="${mode === 'text'}">${esc(textModeLabel)}</button>`,
      `    </div>`,
      `  </div>`,
      `</header>`,
      `<div class="ab-board-pane" data-ab-pane="board"${mode !== 'board' ? ' hidden' : ''}>`,
      `  <div class="ab-stage-grid${typeof activeSpec.renderDiagram === 'function' ? ' has-diagram' : ''}">`,
      typeof activeSpec.renderDiagram === 'function'
        ? `    <div class="ab-diagram-card"><div class="ab-diagram-head"><span class="ab-kicker">Picture</span><div class="ab-key">${legendHTML}</div></div><div class="ab-diagram-slot" data-ab-diagram></div></div>`
        : '',
      `    <div class="ab-steps-card${stepsExpanded ? ' is-steps-expanded' : ''}" data-ab-steps-card>`,
      `      <div class="ab-steps-head"><span class="ab-kicker">Step by step</span><div class="ab-step-pills" role="group" aria-label="Jump to step">${stepPillsHTML}</div><div class="ab-steps-meta"><span class="ab-step-counter" data-ab-counter>1 / ${Math.max(1, timeline.count)}</span><button type="button" class="ab-steps-toggle" data-ab-steps-toggle aria-expanded="${stepsExpanded}">${stepsExpanded ? 'Hide steps ▴' : `All ${Math.max(1, timeline.count)} steps ▾`}</button></div></div>`,
      `      <div class="ab-lines" data-ab-lines>${stepRowsHTML}</div>`,
      `    </div>`,
      `  </div>`,
      `  <div class="ab-predict-slot" data-ab-predict-slot hidden></div>`,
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
      renderBoardTextSolutionHTML(activeSpec, timeline),
      `</div>`,
    ].filter(Boolean).join('\n');

    boardPane = root.querySelector('[data-ab-pane="board"]');
    textPane = root.querySelector('[data-ab-pane="text"]');
    diagramSlot = root.querySelector('[data-ab-diagram]');
    counterEl = root.querySelector('[data-ab-counter]');
    captionBar = root.querySelector('[data-ab-caption-bar]');
    captionStepEl = root.querySelector('[data-ab-caption-step]');
    captionEl = root.querySelector('[data-ab-caption]');
    predictSlot = root.querySelector('[data-ab-predict-slot]');
    playBtn = root.querySelector('[data-ab-play]');
    prevBtn = root.querySelector('[data-ab-prev]');
    nextBtn = root.querySelector('[data-ab-next]');
    replayBtn = root.querySelector('[data-ab-replay]');
    scrubInput = root.querySelector('[data-ab-scrub]');
    timeOut = root.querySelector('[data-ab-time]');
    ccBtn = root.querySelector('[data-ab-cc]');
    stepsCard = root.querySelector('[data-ab-steps-card]');
    stepsToggleBtn = root.querySelector('[data-ab-steps-toggle]');
    speedCycleBtn = root.querySelector('[data-ab-speed-cycle]');
    variantBtn = root.querySelector('[data-ab-variant]');
    lineEls = [...root.querySelectorAll('[data-ab-step]')];
    tickEls = [...root.querySelectorAll('[data-ab-tick]')];
    pillEls = [...root.querySelectorAll('[data-ab-pill]')];
    modeBtns = [...root.querySelectorAll('[data-ab-mode]')];
    speedBtns = [...root.querySelectorAll('[data-ab-speed]')];
  }

  buildMarkup();
  containerEl.innerHTML = '';
  containerEl.appendChild(root);

  function notifyAssisted(source) {
    if (assistedFired) return;
    assistedFired = true;
    opts.onAssisted?.({ source, boardId: activeSpec.id || spec.id || '' });
  }

  function clearAutoUnlock() {
    if (autoUnlockTimer) {
      clearTimeout(autoUnlockTimer);
      autoUnlockTimer = 0;
    }
  }

  function firstLockedGateBefore(targetStepIndex) {
    if (renderOnly) return -1;
    for (let i = 0; i < Math.min(targetStepIndex, timeline.beats.length); i++) {
      const b = timeline.beats[i];
      if (b.kind === 'predict-gate' && b.predict && !answeredGates.has(b.id)) {
        return i;
      }
    }
    return -1;
  }

  function isWaitingOnGate(pose) {
    return !renderOnly
      && pose?.step?.kind === 'predict-gate'
      && Boolean(pose.step.predict)
      && !answeredGates.has(pose.step.id);
  }

  function emitPlaybackState(pose) {
    const p = pose || boardPoseAt(timeline, t);
    opts.onPlaybackStateChange?.({
      boardId: activeSpec.id || spec.id || '',
      playing,
      stepIndex: p.stepIndex,
      isComplete: p.isComplete,
      waitingForPredict: isWaitingOnGate(p),
    });
  }

  function buildStepContext(pose) {
    const p = pose || boardPoseAt(timeline, t);
    const beat = p.step;
    const subject = getSubjectKey();
    const speechOpts = { subject };
    return {
      boardId: activeSpec.id || spec.id || '',
      subject,
      title: activeSpec.title || '',
      variantIndex: activeVariantIndex,
      variantCount,
      stepIndex: p.stepIndex,
      stepCount: timeline.count,
      label: beat?.label || '',
      math: beat?.math || '',
      plainMath: stripByrneMarkup(beat?.math || '', speechOpts),
      reason: beat?.reason || '',
      plainReason: stripByrneMarkup(beat?.reason || '', speechOpts),
      plainCaption: stripByrneMarkup(p.caption || '', speechOpts),
      sayBack: stripByrneMarkup(activeSpec.sayBack || '', speechOpts),
      kind: beat?.kind || 'step',
      waitingForPredict: isWaitingOnGate(p),
      predictPrompt: beat?.predict ? stripByrneMarkup(beat.predict.prompt, speechOpts) : '',
    };
  }

  function renderPredictCard(pose) {
    if (!predictSlot) return;
    const beat = pose.step;
    if (!beat || beat.kind !== 'predict-gate' || !beat.predict) {
      predictSlot.hidden = true;
      predictSlot.innerHTML = '';
      return;
    }
    const answered = answeredGates.get(beat.id) || null;
    const choicesHTML = beat.predict.choices.map((c, idx) => {
      let stateCls = '';
      if (answered && answered.choiceId === c.id) {
        stateCls = c.isCorrect ? ' is-chosen-right' : ' is-chosen-wrong';
      } else if (answered && c.isCorrect) {
        stateCls = ' is-reveal-right';
      }
      return (
        `<button type="button" class="ab-predict-choice ab-role-${c.role}${stateCls}" data-ab-predict-choice="${esc(c.id)}" data-ab-predict-step="${esc(beat.id)}" aria-pressed="${answered?.choiceId === c.id}">` +
        `  <span class="ab-predict-key" aria-hidden="true">${idx + 1}</span>` +
        `  <span class="ab-predict-label">${renderByrneMathHTML(c.label)}</span>` +
        `</button>`
      );
    }).join('');

    let feedbackHTML = '';
    if (answered) {
      const picked = beat.predict.choices.find(c => c.id === answered.choiceId);
      const fbText = answered.skipped
        ? 'Skipped — watch how the proof settles it.'
        : (picked?.feedback || '');
      feedbackHTML = fbText
        ? `<p class="ab-predict-feedback ${answered.isCorrect ? 'is-right' : 'is-nudge'}" role="status">${renderByrneMathHTML(fbText)}</p>`
        : '';
    }

    const skipHTML = !answered
      ? `<button type="button" class="ab-predict-skip" data-ab-predict-skip="${esc(beat.id)}">Skip &amp; reveal</button>`
      : '';

    predictSlot.hidden = false;
    predictSlot.innerHTML =
      `<div class="ab-predict-card" role="group" aria-label="Predict before the reveal">` +
      `  <div class="ab-predict-head">` +
      `    <span class="ab-kicker">Predict first</span>` +
      `    ${skipHTML}` +
      `  </div>` +
      `  <p class="ab-predict-prompt">${renderByrneMathHTML(beat.predict.prompt)}</p>` +
      `  <div class="ab-predict-choices">${choicesHTML}</div>` +
      `  ${feedbackHTML}` +
      `</div>`;
  }

  function render() {
    const pose = boardPoseAt(timeline, t);
    const waitingGate = isWaitingOnGate(pose);

    if (counterEl) {
      counterEl.textContent = `${pose.stepIndex + 1} / ${Math.max(1, timeline.count)}`;
    }
    if (captionStepEl && pose.step) {
      captionStepEl.textContent = pose.step.kind === 'mistake'
        ? 'Watch out'
        : (pose.step.kind === 'predict-gate'
          ? `Predict · ${pose.step.label}`
          : `Step ${pose.stepIndex + 1} · ${pose.step.label}`);
    }
    if (captionEl) {
      captionEl.innerHTML = renderByrneMathHTML(pose.caption);
    }
    if (captionBar) {
      captionBar.hidden = !captionsOn;
    }
    if (scrubInput) {
      scrubInput.max = timeline.totalDuration.toFixed(3);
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
    if (nextBtn) nextBtn.disabled = (pose.stepIndex >= timeline.count - 1 && pose.stepProgress >= 1) || waitingGate;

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

    renderPredictCard(pose);

    if (diagramSlot && typeof activeSpec.renderDiagram === 'function') {
      diagramSlot.innerHTML = activeSpec.renderDiagram(pose, activeSpec);
    }

    if (pose.stepIndex !== lastStepIndex) {
      lastStepIndex = pose.stepIndex;
      opts.onStepChange?.(pose.stepIndex, pose.step, {
        ...pose,
        ...buildStepContext(pose),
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
    const prevPose = boardPoseAt(timeline, t);
    let nextT = clamp(t + dt * speed, 0, timeline.totalDuration);

    // Pause cleanly at the settled end of an unanswered predict-gate
    if (!renderOnly && prevPose.step?.kind === 'predict-gate' && prevPose.step.predict && !answeredGates.has(prevPose.step.id)) {
      if (nextT >= prevPose.step.activeEnd) {
        t = prevPose.step.activeEnd;
        playing = false;
        voiceHolding = false;
        const gatePose = render();
        stopLoop();
        emitPlaybackState(gatePose);
        return;
      }
    }

    // In voiceSync mode, animate the active beat to activeEnd, then hold patiently for Clara to finish speaking.
    if (voiceSync && prevPose.step && nextT >= prevPose.step.activeEnd) {
      t = prevPose.step.activeEnd;
      voiceHolding = true;
      render();
      stopLoop();
      return;
    }

    t = nextT;
    const pose = render();
    if (pose.isComplete) {
      playing = false;
      voiceHolding = false;
      render();
      stopLoop();
      emitPlaybackState(pose);
      return;
    }
    raf = requestAnimationFrame(tick);
  }

  function play() {
    if (renderOnly || destroyed) return;
    clearAutoUnlock();
    notifyAssisted('play');
    const cur = boardPoseAt(timeline, t);
    if (isWaitingOnGate(cur)) {
      predictSlot?.querySelector('.ab-predict-choice')?.focus?.();
      emitPlaybackState(cur);
      return;
    }
    if (t >= timeline.totalDuration - 1e-4) {
      answeredGates.clear();
      t = 0;
      lastStepIndex = -1;
    }
    playing = true;
    voiceHolding = false;
    const pose = render();
    emitPlaybackState(pose);
    stopLoop();
    raf = requestAnimationFrame(tick);
  }

  function pause() {
    clearAutoUnlock();
    playing = false;
    voiceHolding = false;
    stopLoop();
    const pose = render();
    emitPlaybackState(pose);
  }

  function seek(nextT) {
    clearAutoUnlock();
    let clamped = clamp(Number(nextT) || 0, 0, timeline.totalDuration);
    if (!renderOnly) {
      const targetPose = boardPoseAt(timeline, clamped);
      const lockedIdx = firstLockedGateBefore(targetPose.stepIndex);
      if (lockedIdx >= 0) {
        clamped = stepSettledTime(timeline, lockedIdx);
      }
    }
    t = clamped;
    return render();
  }

  function setStep(idx, { settled = false } = {}) {
    clearAutoUnlock();
    playing = false;
    voiceHolding = false;
    stopLoop();
    let targetIdx = clamp(Math.floor(Number(idx) || 0), 0, Math.max(0, timeline.count - 1));
    const lockedIdx = firstLockedGateBefore(targetIdx);
    if (lockedIdx >= 0) {
      targetIdx = lockedIdx;
      settled = true;
    }
    t = settled ? stepSettledTime(timeline, targetIdx) : stepStartTime(timeline, targetIdx);
    const pose = render();
    emitPlaybackState(pose);
    return pose;
  }

  function setVoiceSync(enabled) {
    voiceSync = Boolean(enabled);
    voiceHolding = false;
    if (!voiceSync && playing && !raf) {
      raf = requestAnimationFrame(tick);
    }
  }

  function advanceFromVoice() {
    if (destroyed || !voiceSync || !playing) return false;
    const cur = boardPoseAt(timeline, t);
    if (isWaitingOnGate(cur)) {
      playing = false;
      voiceHolding = false;
      emitPlaybackState(cur);
      return false;
    }
    if (cur.stepIndex >= timeline.count - 1) {
      t = timeline.totalDuration;
      playing = false;
      voiceHolding = false;
      stopLoop();
      const donePose = render();
      emitPlaybackState(donePose);
      return false;
    }
    const nextIdx = cur.stepIndex + 1;
    t = stepStartTime(timeline, nextIdx);
    voiceHolding = false;
    const nextPose = render();
    emitPlaybackState(nextPose);
    stopLoop();
    if (!reducedMotion) {
      raf = requestAnimationFrame(tick);
    } else {
      t = stepSettledTime(timeline, nextIdx);
      render();
    }
    return true;
  }

  function handlePredictChoice(stepId, choiceId, skipped = false) {
    const beat = timeline.beats.find(b => b.id === stepId);
    if (!beat || !beat.predict) return;
    const picked = skipped ? null : beat.predict.choices.find(c => c.id === choiceId);
    if (!skipped && !picked) return;
    answeredGates.set(beat.id, {
      choiceId: picked?.id || null,
      isCorrect: Boolean(picked?.isCorrect),
      skipped,
    });
    const pose = render();
    opts.onPredict?.({
      boardId: activeSpec.id || spec.id || '',
      stepId: beat.id,
      choiceId: picked?.id || '',
      isCorrect: Boolean(picked?.isCorrect),
      skipped,
      feedbackPlain: picked ? stripByrneMarkup(picked.feedback, { subject: getSubjectKey() }) : '',
    });

    const nextIdx = Math.min(timeline.count - 1, beat.index + 1);
    if (voiceSync) {
      playing = true;
      if (skipped) {
        advanceFromVoice();
      }
      return;
    }

    clearAutoUnlock();
    const delay = (skipped || reducedMotion) ? 0 : 650;
    autoUnlockTimer = setTimeout(() => {
      autoUnlockTimer = 0;
      if (destroyed) return;
      if (nextIdx > beat.index) {
        if (reducedMotion) {
          setStep(nextIdx, { settled: true });
        } else {
          t = stepStartTime(timeline, nextIdx);
          playing = true;
          const nextPose = render();
          emitPlaybackState(nextPose);
          stopLoop();
          raf = requestAnimationFrame(tick);
        }
      }
    }, delay);
  }

  function setVariant(nextIndex) {
    if (variantCount <= 1 || typeof spec.makeVariant !== 'function') return activeVariantIndex;
    clearAutoUnlock();
    playing = false;
    voiceHolding = false;
    stopLoop();
    answeredGates.clear();
    activeVariantIndex = ((Math.floor(Number(nextIndex) || 0) % variantCount) + variantCount) % variantCount;
    activeSpec = spec.makeVariant(activeVariantIndex);
    timeline = buildBoardTimeline(activeSpec.steps || []);
    t = reducedMotion ? stepSettledTime(timeline, 0) : 0;
    lastStepIndex = -1;
    buildMarkup();
    const pose = render();
    opts.onVariantChange?.({
      boardId: activeSpec.id || spec.id || '',
      variantIndex: activeVariantIndex,
      variantCount,
      totalDuration: timeline.totalDuration,
    });
    emitPlaybackState(pose);
    return activeVariantIndex;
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
    opts.onSpeedChange?.(speed);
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
    const predictChoiceBtn = e.target.closest('[data-ab-predict-choice]');
    if (predictChoiceBtn) {
      handlePredictChoice(predictChoiceBtn.dataset.abPredictStep, predictChoiceBtn.dataset.abPredictChoice, false);
      return;
    }
    const predictSkipBtn = e.target.closest('[data-ab-predict-skip]');
    if (predictSkipBtn) {
      handlePredictChoice(predictSkipBtn.dataset.abPredictSkip, null, true);
      return;
    }
    if (e.target.closest('[data-ab-variant]')) {
      setVariant((activeVariantIndex + 1) % variantCount);
      return;
    }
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
      clearAutoUnlock();
      answeredGates.clear();
      t = 0;
      lastStepIndex = -1;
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
    voiceHolding = false;
    stopLoop();
    seek(Number(scrubInput.value));
    emitPlaybackState();
  };

  const onPointerDown = e => {
    if (e.target === scrubInput && typeof scrubInput.setPointerCapture === 'function') {
      try { scrubInput.setPointerCapture(e.pointerId); } catch (_) {}
    }
  };

  const onPointerUp = e => {
    if (e.target === scrubInput && typeof scrubInput.releasePointerCapture === 'function') {
      try { scrubInput.releasePointerCapture(e.pointerId); } catch (_) {}
    }
  };

  const onKeyDown = e => {
    if (e.target.closest?.('input, textarea, select')) return;
    if (mode !== 'board') return;
    const cur = boardPoseAt(timeline, t);
    const waitingGate = isWaitingOnGate(cur);
    if (waitingGate && (e.key === '1' || e.key === '2' || e.key === '3')) {
      const choice = cur.step.predict.choices[Number(e.key) - 1];
      if (choice) {
        e.preventDefault();
        handlePredictChoice(cur.step.id, choice.id, false);
      }
      return;
    }
    if (e.key === ' ') {
      e.preventDefault();
      if (waitingGate) {
        predictSlot?.querySelector('.ab-predict-choice')?.focus?.();
      } else if (playing) {
        pause();
      } else {
        play();
      }
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      if (waitingGate) {
        predictSlot?.querySelector('.ab-predict-choice')?.focus?.();
      } else {
        notifyAssisted('step');
        setStep(Math.min(timeline.count - 1, cur.stepIndex + 1), { settled: true });
      }
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      notifyAssisted('step');
      setStep(Math.max(0, cur.stepIndex - 1), { settled: true });
    } else if (e.key === 'r' || e.key === 'R') {
      e.preventDefault();
      clearAutoUnlock();
      answeredGates.clear();
      t = 0;
      lastStepIndex = -1;
      if (reducedMotion) render();
      else play();
    }
  };

  root.addEventListener('click', onClick);
  root.addEventListener('input', onInput);
  root.addEventListener('pointerdown', onPointerDown);
  root.addEventListener('pointerup', onPointerUp);
  root.addEventListener('pointercancel', onPointerUp);
  root.addEventListener('keydown', onKeyDown);

  render();
  if (playing) raf = requestAnimationFrame(tick);

  return {
    root,
    get timeline() { return timeline; },
    getTimeline: () => timeline,
    seek,
    play,
    pause,
    setStep,
    setMode,
    setSpeed,
    setVariant,
    setVoiceSync,
    advanceFromVoice,
    getActiveStepContext: () => buildStepContext(),
    getPose: () => boardPoseAt(timeline, t),
    destroy() {
      destroyed = true;
      clearAutoUnlock();
      stopLoop();
      root.removeEventListener('click', onClick);
      root.removeEventListener('input', onInput);
      root.removeEventListener('pointerdown', onPointerDown);
      root.removeEventListener('pointerup', onPointerUp);
      root.removeEventListener('pointercancel', onPointerUp);
      root.removeEventListener('keydown', onKeyDown);
    },
  };
}
