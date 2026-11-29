// Pure-leaf Figure-as-Question controller & BigInt exact rational grading helpers.
// Layers cleanly onto engine/guided-controls.js with zero Three.js or DOM-global requirements.
import { resolveControlLockMap, applyControlLocksToDOM } from './guided-controls.js';

function gcdBigInt(a, b) {
  let x = a < 0n ? -a : a;
  let y = b < 0n ? -b : b;
  while (y !== 0n) {
    const r = x % y;
    x = y;
    y = r;
  }
  return x === 0n ? 1n : x;
}

function stripCurrencyAndGrouping(raw) {
  let s = String(raw ?? '').trim();
  if (!s) return '';
  // Normalize Unicode minus / dashes to ASCII '-'
  s = s.replace(/[\u2212\u2013\u2014]/g, '-');
  // Strip leading/trailing currency symbols ($ € £ ¥ ₹)
  s = s.replace(/^([+-]?)\s*[$€£¥₹]\s*/, '$1');
  s = s.replace(/\s*[$€£¥₹]$/, '').trim();
  // Normalize narrow/non-breaking spaces to regular spaces
  s = s.replace(/[\u00A0\u202F\u2009]/g, ' ');
  // Strip thousands commas when used as standard 3-digit grouping (`1,250` or `1,250.5`)
  if (/^[+-]?\d{1,3}(?:,\d{3})+(?:\.\d+)?$/.test(s)) {
    s = s.replace(/,/g, '');
  }
  // Strip space-grouped thousands (`1 250` or `1 250.5`) when NOT a mixed number (`2 1/4`)
  if (!s.includes('/') && /^[+-]?\d{1,3}(?: \d{3})+(?:\.\d+)?$/.test(s)) {
    s = s.replace(/ /g, '');
  }
  return s.trim();
}

/**
 * Exact BigInt rational parser accepting integers, fractions (`3/4`, `-6/8`),
 * mixed numbers (`2 1/4`, `-2 1/4`), terminating decimals (`0.75`),
 * currency (`$60`, `5 €`), and grouped thousands (`1 250`, `1,250`).
 * Returns `{ num: BigInt, den: BigInt, reduced: boolean }` or `null` if invalid / zero denominator.
 */
export function parseExactRational(raw) {
  const s = stripCurrencyAndGrouping(raw);
  if (!s) return null;

  // Mixed number: `-2 1/4` or `2 3/8`
  const mixed = s.match(/^([+-]?)(\d+)\s+(\d+)\s*\/\s*(\d+)$/);
  if (mixed) {
    const sign = mixed[1] === '-' ? -1n : 1n;
    const whole = BigInt(mixed[2]);
    const n = BigInt(mixed[3]);
    const d = BigInt(mixed[4]);
    if (d === 0n) return null;
    const rawNum = sign * (whole * d + n);
    const g = gcdBigInt(rawNum, d);
    return { num: rawNum / g, den: d / g, reduced: g === 1n && n < d };
  }

  // Plain fraction: `a/b`
  const frac = s.match(/^([+-]?\d+)\s*\/\s*([+-]?\d+)$/);
  if (frac) {
    let n = BigInt(frac[1]);
    let d = BigInt(frac[2]);
    if (d === 0n) return null;
    if (d < 0n) { n = -n; d = -d; }
    const g = gcdBigInt(n, d);
    return { num: n / g, den: d / g, reduced: g === 1n };
  }

  // Integer or terminating decimal (optionally with leading dot like .5 / -.25 or exponent like 1.5e-2)
  const dec = s.match(/^([+-]?)(?:(\d+)(?:\.(\d+))?|\.(\d+))(?:[eE]([+-]?\d+))?$/);
  if (dec) {
    const sign = dec[1] === '-' ? -1n : 1n;
    const intPart = dec[2] || '0';
    const fracPart = dec[3] || dec[4] || '';
    const exp = dec[5] ? Number(dec[5]) : 0;
    if (!Number.isInteger(exp) || Math.abs(exp) > 18) return null;
    const digits = BigInt(intPart + fracPart);
    const shift = exp - fracPart.length;
    let n = sign * digits;
    let d = 1n;
    if (shift >= 0) n *= 10n ** BigInt(shift);
    else d = 10n ** BigInt(-shift);
    const g = gcdBigInt(n, d);
    return { num: n / g, den: d / g, reduced: true };
  }

  return null;
}

function toFiniteNumber(v) {
  if (v === null || v === undefined || typeof v === 'boolean') return NaN;
  if (typeof v === 'string' && v.trim() === '') return NaN;
  const n = Number(v);
  return Number.isFinite(n) ? n : NaN;
}

function canMatchBipartite(constraints, actualVals) {
  const m = constraints.length;
  const n = actualVals.length;
  if (m > n) return false;
  const used = new Uint8Array(n);
  const dfs = ci => {
    if (ci === m) return true;
    const c = constraints[ci];
    const target = toFiniteNumber(c.targetValue);
    if (!Number.isFinite(target)) return false;
    const tol = Math.max(0, Number(c.tolerance) || 0);
    for (let i = 0; i < n; i++) {
      if (used[i]) continue;
      if (Math.abs(actualVals[i] - target) <= tol + 1e-9) {
        used[i] = 1;
        if (dfs(ci + 1)) return true;
        used[i] = 0;
      }
    }
    return false;
  };
  return dfs(0);
}

export function rationalsEqual(aRaw, bRaw) {
  const a = typeof aRaw === 'object' && aRaw?.num !== undefined ? aRaw : parseExactRational(aRaw);
  const b = typeof bRaw === 'object' && bRaw?.num !== undefined ? bRaw : parseExactRational(bRaw);
  if (!a || !b) return false;
  return a.num * b.den === b.num * a.den;
}

export function isLowestTerms(raw) {
  const r = parseExactRational(raw);
  return Boolean(r && r.reduced);
}

/**
 * Evaluates a `BookKitFigureStateAnswerSpec` against a live parameter + derived-state snapshot.
 * Supports numeric constraints, unordered tuple keys, token selections, ring sorting, and grid picks.
 */
export function evaluateFigureGoal(goalSpec, snapshot = {}) {
  if (!goalSpec || typeof goalSpec !== 'object') {
    return { ok: false, failedConstraints: [], message: 'No figure goal configured.' };
  }
  const merged = { ...(snapshot.params || {}), ...(snapshot.derived || {}), ...(snapshot.values || {}) };
  const kind = goalSpec.interactionKind || 'atlasParameterState';

  if (kind === 'setRingSorter' && goalSpec.expectedRingAssignments) {
    const actual = snapshot.ringAssignments || {};
    const missed = [];
    for (const [item, expectedRing] of Object.entries(goalSpec.expectedRingAssignments)) {
      if (actual[item] !== expectedRing) missed.push(item);
    }
    return {
      ok: missed.length === 0,
      failedConstraints: missed,
      message: missed.length === 0 ? 'Every item is in the right ring.' : `Check placement for: ${missed.join(', ')}.`,
    };
  }

  if ((kind === 'expressionTokenTap' || kind === 'numberLineTap') && Array.isArray(goalSpec.expectedSelections)) {
    const actualSet = new Set((snapshot.selections || []).map(String));
    const expectedSet = new Set(goalSpec.expectedSelections.map(String));
    const ok = actualSet.size === expectedSet.size && [...expectedSet].every(x => actualSet.has(x));
    return {
      ok,
      failedConstraints: ok ? [] : [...expectedSet].filter(x => !actualSet.has(x)),
      message: ok ? 'Exact selection matched.' : 'Re-check the highlighted position on the figure.',
    };
  }

  const constraints = Array.isArray(goalSpec.constraints) ? goalSpec.constraints : [];
  if (constraints.length === 0) {
    return { ok: false, failedConstraints: [], message: 'No constraints configured.' };
  }

  const evalScalar = list => {
    const failed = [];
    let firstHint = null;
    for (const c of list) {
      const actual = toFiniteNumber(merged[c.key]);
      const target = toFiniteNumber(c.targetValue);
      const tol = Math.max(0, Number(c.tolerance) || 0);
      if (!Number.isFinite(actual) || !Number.isFinite(target) || Math.abs(actual - target) > tol + 1e-9) {
        failed.push(c.key);
        if (!firstHint && c.hintOnMissRich) firstHint = c.hintOnMissRich;
      }
    }
    return { failed, firstHint };
  };

  if (Array.isArray(goalSpec.unorderedTupleKeys) && goalSpec.unorderedTupleKeys.length > 1) {
    const keys = goalSpec.unorderedTupleKeys;
    const tupleConstraints = constraints.filter(c => keys.includes(c.key));
    const extraConstraints = constraints.filter(c => !keys.includes(c.key));
    const actualVals = keys.map(k => toFiniteNumber(merged[k]));
    const extraRes = evalScalar(extraConstraints);

    if (actualVals.some(v => !Number.isFinite(v))) {
      return {
        ok: false,
        failedConstraints: [...new Set([...keys, ...extraRes.failed])],
        message: 'Move all required controls before checking.',
      };
    }

    if (!canMatchBipartite(tupleConstraints, actualVals)) {
      const firstTuple = tupleConstraints[0];
      const msg = firstTuple?.hintOnMissRich || extraRes.firstHint || `Adjust ${keys.join(', ')} toward the target values.`;
      return {
        ok: false,
        failedConstraints: [...new Set([...keys, ...extraRes.failed])],
        message: msg,
      };
    }

    if (extraRes.failed.length > 0) {
      return {
        ok: false,
        failedConstraints: extraRes.failed,
        message: extraRes.firstHint || `Adjust ${extraRes.failed.join(', ')} and check again.`,
      };
    }
    return { ok: true, failedConstraints: [], message: 'State matches the target invariant.' };
  }

  const { failed, firstHint } = evalScalar(constraints);
  return {
    ok: failed.length === 0,
    failedConstraints: failed,
    message: failed.length === 0 ? 'State matches the target invariant.' : (firstHint || `Adjust ${failed.join(', ')} and check again.`),
  };
}

function cloneParams(obj) {
  try {
    return typeof structuredClone === 'function' ? structuredClone(obj || {}) : JSON.parse(JSON.stringify(obj || {}));
  } catch {
    return { ...(obj || {}) };
  }
}

/**
 * Unified Figure-as-Question controller (`live(on, { only })`, `evaluateGoal`, `reveal`, `reset`).
 * Toggles `touch-action: none` strictly on live draggable elements and bumps `gen` on reset.
 */
export function createFigureTaskController({
  getParams = () => ({}),
  setParams = () => {},
  getState = () => ({}),
  sliderRegistry = [],
  draggables = [],
  onStateSettled = null,
} = {}) {
  let isLive = false;
  let gen = 0;
  let initialSnapshot = null;
  let activeOnly = null;

  function applyDraggableTouchAction(lockMap) {
    for (const entry of draggables || []) {
      const el = entry?.el || entry;
      if (!el || !el.style) continue;
      const key = entry?.key || entry?.id || el.dataset?.ctl || '';
      const locked = !isLive || (key && lockMap?.get?.(key)?.locked);
      el.style.touchAction = locked ? '' : 'none';
      if (locked) el.setAttribute?.('aria-disabled', 'true');
      else el.removeAttribute?.('aria-disabled');
    }
  }

  function live(on, { only = null, locked = [] } = {}) {
    isLive = Boolean(on);
    activeOnly = Array.isArray(only) ? only.map(String) : null;
    if (isLive) {
      gen += 1;
      initialSnapshot = cloneParams(getParams());
    }
    const keySet = new Set();
    for (const e of sliderRegistry || []) {
      const k = String(e?.id || e?.key || '');
      if (k) keySet.add(k);
    }
    for (const entry of draggables || []) {
      const el = entry?.el || entry;
      const k = String(entry?.key || entry?.id || el?.dataset?.ctl || '');
      if (k) keySet.add(k);
    }
    const allKeys = [...keySet];
    const lockMap = isLive
      ? resolveControlLockMap(allKeys, { activeControls: activeOnly || [], lockedControls: locked })
      : resolveControlLockMap(allKeys, { activeControls: [], lockedControls: allKeys });
    applyControlLocksToDOM(sliderRegistry, lockMap);
    applyDraggableTouchAction(lockMap);
    return { live: isLive, gen, lockMap };
  }

  function snapshot() {
    return { params: { ...(getParams() || {}) }, derived: { ...(getState() || {}) } };
  }

  function check(goalSpec) {
    const res = evaluateFigureGoal(goalSpec, snapshot());
    if (typeof onStateSettled === 'function') onStateSettled({ gen, ...res, snapshot: snapshot() });
    return res;
  }

  function reveal(solutionParameters) {
    if (solutionParameters && typeof solutionParameters === 'object') {
      setParams(solutionParameters);
    }
    live(false);
    return snapshot();
  }

  function reset() {
    gen += 1;
    if (initialSnapshot) setParams(initialSnapshot);
    return snapshot();
  }

  return {
    live,
    check,
    reveal,
    reset,
    snapshot,
    get isLive() { return isLive; },
    get gen() { return gen; },
  };
}
