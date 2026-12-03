// Pure mathematical models for Volume IV boards (Ch 13, Ch 14, Ch 15, Ch 16).
// Zero DOM, zero drawing — every number shown on any Vol IV board comes from here.
// Preset 0 matches the exact textbook worked examples and existing checks.mjs invariants.

import { pickPreset } from '../chapters/factory.js';

function gcd(a, b) {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return Math.max(1, x);
}

function nCr(n, k) {
  if (k < 0 || k > n) return 0;
  let num = 1;
  let den = 1;
  const r = Math.min(k, n - k);
  for (let i = 1; i <= r; i++) {
    num *= (n - r + i);
    den *= i;
  }
  return Math.round(num / den);
}

// ===================== CH 13: SAMPLES YOU CAN TRUST =====================

const CH13_RANDOM_PRESETS = [
  { pop: 600, sample: 30, place: 'school', item: 'students' },
  { pop: 400, sample: 40, place: 'club', item: 'members' },
  { pop: 500, sample: 25, place: 'college', item: 'readers' },
];

export function ch13RandomSampleModel(v = 0) {
  const p = pickPreset(CH13_RANDOM_PRESETS, v);
  const g = gcd(p.sample, p.pop);
  const num = p.sample / g;
  const den = p.pop / g;
  const pct = Number(((p.sample / p.pop) * 100).toFixed(1));
  const rest = p.pop - p.sample;
  return { ...p, num, den, pct, rest };
}

const CH13_BIAS_PRESETS = [
  { biasedN: 200, biasedPct: 95, randomN: 40, randomPct: 55, spot: 'cricket shop', topic: 'cricket', group: 'school' },
  { biasedN: 150, biasedPct: 90, randomN: 50, randomPct: 48, spot: 'library door', topic: 'reading', group: 'town' },
  { biasedN: 300, biasedPct: 92, randomN: 60, randomPct: 50, spot: 'bus stand', topic: 'buses', group: 'city' },
];

export function ch13BiasTrapModel(v = 0) {
  const p = pickPreset(CH13_BIAS_PRESETS, v);
  const biasedYes = Math.round((p.biasedN * p.biasedPct) / 100);
  const biasedNo = p.biasedN - biasedYes;
  const randomYes = Math.round((p.randomN * p.randomPct) / 100);
  const randomNo = p.randomN - randomYes;
  const randomOtherPct = 100 - p.randomPct;
  const biasedOtherPct = 100 - p.biasedPct;
  return { ...p, biasedYes, biasedNo, randomYes, randomNo, randomOtherPct, biasedOtherPct };
}

const CH13_CORE_PRESETS = [
  { pop: 400, year8: 120, sample: 40, groupLabel: 'Year 8', survivedHits: 18, engineHits: 2, missingHits: 12 },
  { pop: 500, year8: 150, sample: 50, groupLabel: 'Year 9', survivedHits: 24, engineHits: 3, missingHits: 15 },
  { pop: 300, year8: 75, sample: 60, groupLabel: 'Year 7', survivedHits: 20, engineHits: 2, missingHits: 14 },
];

export function ch13Model(v = 0) {
  const p = pickPreset(CH13_CORE_PRESETS, v);
  const y8Pick = Math.round((p.year8 / p.pop) * p.sample);
  const otherPop = p.pop - p.year8;
  const otherPick = p.sample - y8Pick;
  const g = gcd(p.year8, p.pop);
  const fracNum = p.year8 / g;
  const fracDen = p.pop / g;
  const pct = Math.round((p.year8 / p.pop) * 100);
  return {
    pop: p.pop,
    year8: p.year8,
    sample: p.sample,
    y8Pick,
    groupLabel: p.groupLabel,
    otherPop,
    otherPick,
    fracNum,
    fracDen,
    pct,
    survivedHits: p.survivedHits,
    engineHits: p.engineHits,
    missingHits: p.missingHits,
  };
}

const CH13_WOBBLE_PRESETS = [
  { sigma: 12, n1: 16, n2: 64, unit: 'cm' },
  { sigma: 20, n1: 25, n2: 100, unit: 'g' },
  { sigma: 18, n1: 9, n2: 36, unit: 's' },
];

export function ch13RootNWobbleModel(v = 0) {
  const p = pickPreset(CH13_WOBBLE_PRESETS, v);
  const root1 = Math.round(Math.sqrt(p.n1));
  const root2 = Math.round(Math.sqrt(p.n2));
  const se1 = Number((p.sigma / root1).toFixed(2));
  const se2 = Number((p.sigma / root2).toFixed(2));
  const ratio = Math.round(p.n2 / p.n1);
  const wideCounts = [4, 10, 18, 24, 18, 10, 4];
  const tightCounts = [1, 3, 14, 40, 14, 3, 1];
  const offsetLabels = [`−${se1 * 2}`, `−${se1}`, `−${se2}`, '0', `+${se2}`, `+${se1}`, `+${se1 * 2}`];
  return { ...p, root1, root2, se1, se2, ratio, wideCounts, tightCounts, offsetLabels };
}

// ===================== CH 14: SPREAD, HISTOGRAMS & STD DEV =====================

const CH14_MA_PRESETS = [
  { vals: [10, 14, 18, 22], unit: 'sales' },
  { vals: [12, 15, 21, 24], unit: 'cups' },
  { vals: [15, 18, 24, 30], unit: 'orders' },
];

export function ch14MovingAvgModel(v = 0) {
  const p = pickPreset(CH14_MA_PRESETS, v);
  const sum1 = p.vals[0] + p.vals[1] + p.vals[2];
  const sum2 = p.vals[1] + p.vals[2] + p.vals[3];
  const ma1 = sum1 / 3;
  const ma2 = sum2 / 3;
  const yMax = Math.ceil((Math.max(...p.vals) + 4) / 5) * 5;
  return { vals: p.vals, unit: p.unit, sum1, sum2, ma1, ma2, yMax };
}

const CH14_STEM_PRESETS = [
  { vals: [12, 15, 17, 20, 24, 29, 31], unit: 'marks' },
  { vals: [11, 14, 18, 22, 26, 30, 39], unit: 'runs' },
  { vals: [13, 18, 21, 25, 28, 30, 45], unit: 'mins' },
];

export function ch14StemIqrModel(v = 0) {
  const p = pickPreset(CH14_STEM_PRESETS, v);
  const sorted = [...p.vals].sort((a, b) => a - b);
  const low = sorted[0];
  const q1 = sorted[1];
  const median = sorted[3];
  const q3 = sorted[5];
  const high = sorted[6];
  const iqr = q3 - q1;
  const fullRange = high - low;
  const stemMap = new Map();
  for (const val of sorted) {
    const stem = String(Math.floor(val / 10));
    const leaf = val % 10;
    if (!stemMap.has(stem)) stemMap.set(stem, []);
    stemMap.get(stem).push(leaf);
  }
  const stemRows = [...stemMap.entries()].map(([stem, leaves]) => ({ stem, leaves }));
  return {
    vals: sorted,
    unit: p.unit,
    low,
    q1,
    median,
    q3,
    high,
    iqr,
    fullRange,
    lowerHalf: sorted.slice(0, 3),
    upperHalf: sorted.slice(4, 7),
    stemRows,
  };
}

const CH14_CORE_PRESETS = [
  {
    b1: { w: 10, count: 20, range: '0–10' },
    b2: { w: 20, count: 30, range: '10–30' },
    vals: [2, 4, 6, 8],
  },
  {
    b1: { w: 5, count: 15, range: '0–5' },
    b2: { w: 15, count: 30, range: '5–20' },
    vals: [1, 5, 7, 11],
  },
  {
    b1: { w: 10, count: 25, range: '0–10' },
    b2: { w: 20, count: 40, range: '10–30' },
    vals: [4, 6, 10, 12],
  },
];

export function ch14Model(v = 0) {
  const p = pickPreset(CH14_CORE_PRESETS, v);
  const b1 = { ...p.b1, fd: Number((p.b1.count / p.b1.w).toFixed(2)) };
  const b2 = { ...p.b2, fd: Number((p.b2.count / p.b2.w).toFixed(2)) };
  const vals = p.vals;
  const sum = vals.reduce((s, x) => s + x, 0);
  const mean = sum / vals.length;
  const diffs = vals.map(x => x - mean);
  const sqDiffs = diffs.map(d => d * d);
  const sumSq = sqDiffs.reduce((s, x) => s + x, 0);
  const variance = sumSq / vals.length;
  const sd = Math.sqrt(variance);
  const maxFd = Math.ceil((Math.max(b1.fd, b2.fd) + 0.5) * 2) / 2;
  const maxVal = Math.max(...vals) + 2;
  return { b1, b2, vals, sum, mean, diffs, sqDiffs, sumSq, variance, sd, maxFd, maxVal };
}

// ===================== CH 15: COUNTING OUTCOMES =====================

const CH15_DICE_PRESETS = [
  { targetSum: 9, mostSum: 7, rareSum: 12 },
  { targetSum: 7, mostSum: 7, rareSum: 2 },
  { targetSum: 10, mostSum: 8, rareSum: 12 },
];

export function ch15DiceGridModel(v = 0) {
  const p = pickPreset(CH15_DICE_PRESETS, v);
  const total = 36;
  const waysFor = s => {
    const pairs = [];
    for (let r = 1; r <= 6; r++) {
      for (let c = 1; c <= 6; c++) {
        if (r + c === s) pairs.push([r, c]);
      }
    }
    return pairs;
  };
  const targetPairs = waysFor(p.targetSum);
  const hits = targetPairs.length;
  const g = gcd(hits, total);
  const pNum = hits / g;
  const pDen = total / g;
  const compNum = pDen - pNum;
  const compDen = pDen;
  const mostPairs = waysFor(p.mostSum);
  const rarePairs = waysFor(p.rareSum);
  const mostCount = mostPairs.length;
  const rareCount = rarePairs.length;
  return {
    targetSum: p.targetSum,
    total,
    hits,
    targetPairs,
    pNum,
    pDen,
    compNum,
    compDen,
    mostSum: p.mostSum,
    rareSum: p.rareSum,
    mostCount,
    rareCount,
    mostPairs,
    rarePairs,
  };
}

const CH15_CORE_PRESETS = [
  { red: 3, blue: 2, nPlayers: 4 },
  { red: 4, blue: 1, nPlayers: 5 },
  { red: 2, blue: 3, nPlayers: 6 },
];

export function ch15Model(v = 0) {
  const p = pickPreset(CH15_CORE_PRESETS, v);
  const red = p.red;
  const blue = p.blue;
  const total = red + blue;
  const pFirst = red / total;
  const pSecond = (red - 1) / (total - 1);
  const pBothNoRep = pFirst * pSecond;
  const pBothWithRep = pFirst * pFirst;

  const rawNoRepNum = red * (red - 1);
  const rawNoRepDen = total * (total - 1);
  const gNoRep = gcd(rawNoRepNum, rawNoRepDen);
  const noRepNum = rawNoRepNum / gNoRep;
  const noRepDen = rawNoRepDen / gNoRep;

  const rawWithRepNum = red * red;
  const rawWithRepDen = total * total;
  const gWithRep = gcd(rawWithRepNum, rawWithRepDen);
  const withRepNum = rawWithRepNum / gWithRep;
  const withRepDen = rawWithRepDen / gWithRep;

  const nPlayers = p.nPlayers;
  const perms = nPlayers * (nPlayers - 1);
  const combos = perms / 2;

  return {
    red,
    blue,
    total,
    pFirst,
    pSecond,
    pBothNoRep,
    pBothWithRep,
    rawNoRepNum,
    rawNoRepDen,
    noRepNum,
    noRepDen,
    rawWithRepNum,
    rawWithRepDen,
    withRepNum,
    withRepDen,
    nPlayers,
    combos,
    perms,
  };
}

const CH15_PEGBOARD_PRESETS = [
  { rows: 6, slot: 3 },
  { rows: 4, slot: 2 },
  { rows: 5, slot: 2 },
];

export function ch15PegboardModel(v = 0) {
  const p = pickPreset(CH15_PEGBOARD_PRESETS, v);
  const totalPaths = 2 ** p.rows;
  const counts = [];
  for (let k = 0; k <= p.rows; k++) counts.push(nCr(p.rows, k));
  const slotPaths = counts[p.slot];
  const g = gcd(slotPaths, totalPaths);
  const pNum = slotPaths / g;
  const pDen = totalPaths / g;
  const pct = Number(((slotPaths / totalPaths) * 100).toFixed(2));
  const edgePaths = counts[0];
  return {
    rows: p.rows,
    slot: p.slot,
    totalPaths,
    counts,
    slotPaths,
    pNum,
    pDen,
    pct,
    edgePaths,
  };
}

// ===================== CH 16: BAYES — UPDATING A BELIEF =====================

const CH16_COND_PRESETS = [
  { total: 60, groupA: 30, both: 12, onlyB: 10, labelA: 'Chess', labelB: 'Tabla' },
  { total: 80, groupA: 40, both: 15, onlyB: 15, labelA: 'Choir', labelB: 'Drama' },
  { total: 50, groupA: 24, both: 18, onlyB: 8, labelA: 'Swim', labelB: 'Cycle' },
];

export function ch16ConditionalModel(v = 0) {
  const p = pickPreset(CH16_COND_PRESETS, v);
  const onlyA = p.groupA - p.both;
  const groupB = p.both + p.onlyB;
  const notA = p.total - p.groupA;
  const neither = notA - p.onlyB;
  const g = gcd(p.both, p.groupA);
  const pNum = p.both / g;
  const pDen = p.groupA / g;
  const pct = Number(((p.both / p.groupA) * 100).toFixed(1));
  return { ...p, onlyA, groupB, notA, neither, pNum, pDen, pct };
}

const CH16_FALSE_ALARM_PRESETS = [
  { healthy: 500, specPct: 98 },
  { healthy: 400, specPct: 95 },
  { healthy: 1000, specPct: 96 },
];

export function ch16FalseAlarmsModel(v = 0) {
  const p = pickPreset(CH16_FALSE_ALARM_PRESETS, v);
  const fpPct = 100 - p.specPct;
  const trueNeg = Math.round((p.healthy * p.specPct) / 100);
  const falsePos = p.healthy - trueNeg;
  return { ...p, fpPct, trueNeg, falsePos };
}

const CH16_CORE_PRESETS = [
  { pop: 1000, sick: 10, sens: 0.95, spec: 0.95 },
  { pop: 1000, sick: 20, sens: 0.9, spec: 0.9 },
  { pop: 1000, sick: 50, sens: 0.9, spec: 0.9 },
];

export function ch16Model(v = 0) {
  const p = pickPreset(CH16_CORE_PRESETS, v);
  const pop = p.pop;
  const sick = p.sick;
  const well = pop - sick;
  const truePos = Number((sick * p.sens).toFixed(1));
  const falseNeg = Number((sick - truePos).toFixed(1));
  const falsePos = Number((well * (1 - p.spec)).toFixed(1));
  const trueNeg = Number((well - falsePos).toFixed(1));
  const allPos = Number((truePos + falsePos).toFixed(1));
  const posteriorPct = (truePos / allPos) * 100;
  const prevPct = Number(((sick / pop) * 100).toFixed(1));
  const accPct = Math.round(p.sens * 100);
  const errPct = 100 - accPct;
  return {
    pop,
    sick,
    well,
    sens: p.sens,
    spec: p.spec,
    truePos,
    falseNeg,
    falsePos,
    trueNeg,
    allPos,
    posteriorPct,
    prevPct,
    accPct,
    errPct,
  };
}
