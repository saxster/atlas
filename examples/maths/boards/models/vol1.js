// Pure parameterized mathematical models for Volume I boards (Ch 0–Ch 3).
// Zero DOM, zero drawing — every number on every variant (v = 0, 1, 2) derives from here.
// Preset 0 matches the exact textbook examples and existing regression checks.

import { pickPreset } from '../chapters/factory.js';

export function gcd(a, b) {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return Math.max(1, x);
}

export function lcm(a, b) {
  return (Math.abs(a) / gcd(a, b)) * Math.abs(b);
}

export function primeFactors(n) {
  let r = Math.abs(Math.round(n));
  let d = 2;
  const out = [];
  while (d * d <= r) {
    while (r % d === 0) {
      out.push(d);
      r = Math.floor(r / d);
    }
    d++;
  }
  if (r > 1) out.push(r);
  return out;
}

function splitPrimeMultisets(pfA, pfB) {
  const bPool = [...pfB];
  const shared = [];
  const onlyA = [];
  for (const p of pfA) {
    const idx = bPool.indexOf(p);
    if (idx !== -1) {
      shared.push(p);
      bPool.splice(idx, 1);
    } else {
      onlyA.push(p);
    }
  }
  return { onlyA, shared, onlyB: bPool };
}

function formatRupees(n) {
  return Math.round(n).toLocaleString('en-US');
}

// ============================================================================
// CH 0: SETS AND LOGIC
// ============================================================================

export function ch00SetsModel(v = 0) {
  const p = pickPreset([
    { maxN: 10, ruleName: 'even numbers', ruleShort: 'Even?', test: x => x % 2 === 0 },
    { maxN: 12, ruleName: 'multiples of 3', ruleShort: 'Mult of 3?', test: x => x % 3 === 0 },
    { maxN: 10, ruleName: 'prime numbers', ruleShort: 'Prime?', test: x => x > 1 && primeFactors(x).length === 1 },
  ], v);
  const xi = Array.from({ length: p.maxN }, (_, i) => i + 1);
  const pass = xi.filter(p.test);
  const fail = xi.filter(x => !p.test(x));
  return {
    ...p,
    xi,
    pass,
    fail,
    count: pass.length,
    rangeText: `1 to ${p.maxN}`,
  };
}

export function ch00IntersectUnionModel(v = 0) {
  const p = pickPreset([
    { A: [1, 2, 3, 4], B: [3, 4, 5] },
    { A: [2, 4, 6, 8], B: [4, 8, 10] },
    { A: [1, 3, 5, 7], B: [5, 7, 9] },
  ], v);
  const setB = new Set(p.B);
  const setA = new Set(p.A);
  const onlyA = p.A.filter(x => !setB.has(x));
  const inter = p.A.filter(x => setB.has(x));
  const onlyB = p.B.filter(x => !setA.has(x));
  const union = [...new Set([...p.A, ...p.B])].sort((x, y) => x - y);
  return {
    A: p.A,
    B: p.B,
    onlyA,
    inter,
    onlyB,
    union,
    countA: p.A.length,
    countB: p.B.length,
    countInter: inter.length,
    countUnion: union.length,
  };
}

// Backwards-compatible: ch00VennModel() or ch00VennModel(v) uses preset v;
// ch00VennModel(a, b, both, total) computes directly from explicit counts.
export function ch00VennModel(aOrV = 0, bArg, bothArg, totalArg) {
  let labelA = 'Cricket';
  let labelB = 'Football';
  let a;
  let b;
  let both;
  let total;

  if (bArg !== undefined) {
    a = aOrV;
    b = bArg;
    both = bothArg ?? 6;
    total = totalArg ?? 30;
  } else {
    const p = pickPreset([
      { labelA: 'Cricket', labelB: 'Football', a: 18, b: 15, both: 6, total: 30 },
      { labelA: 'Music', labelB: 'Drama', a: 20, b: 14, both: 5, total: 32 },
      { labelA: 'Chess', labelB: 'Art', a: 18, b: 14, both: 6, total: 28 },
    ], aOrV);
    ({ labelA, labelB, a, b, both, total } = p);
  }

  const onlyA = a - both;
  const onlyB = b - both;
  const union = a + b - both;
  const naiveSum = a + b;
  const outside = total - union;
  return { labelA, labelB, a, b, both, total, onlyA, onlyB, union, naiveSum, outside };
}

export function ch00SubsetsModel(v = 0) {
  const p = pickPreset([
    { items: ['red', 'blue'], kindLabel: 'colours' },
    { items: ['1', '2', '3'], kindLabel: 'numbers' },
    { items: ['a', 'b', 'c', 'd'], kindLabel: 'letters' },
  ], v);
  const n = p.items.length;
  const count = 2 ** n;
  const pairItems = p.items.slice(0, 2);
  const pairSubsets = [
    '{ }',
    `{${pairItems[0]}}`,
    `{${pairItems[1]}}`,
    `{${pairItems[0]}, ${pairItems[1]}}`,
  ];
  const chain = [];
  for (let k = 0; k <= n; k++) chain.push(2 ** k);
  return {
    items: p.items,
    kindLabel: p.kindLabel,
    n,
    count,
    pairItems,
    pairSubsets,
    chain,
    setText: `{${p.items.join(', ')}}`,
  };
}

export function ch00ImplicationModel(v = 0) {
  return pickPreset([
    {
      pText: 'a multiple of 4',
      qText: 'even',
      pShort: 'Mult of 4',
      qShort: 'Even',
      factor: 4,
      subFactor: 2,
      quotient: 2,
      exTT: 12,
      exFT: 6,
      exFF: 5,
      algebraProof: '4k = 2 × (2k)',
    },
    {
      pText: 'a multiple of 6',
      qText: 'a multiple of 3',
      pShort: 'Mult of 6',
      qShort: 'Mult of 3',
      factor: 6,
      subFactor: 3,
      quotient: 2,
      exTT: 12,
      exFT: 9,
      exFF: 5,
      algebraProof: '6k = 3 × (2k)',
    },
    {
      pText: 'a multiple of 10',
      qText: 'a multiple of 5',
      pShort: 'Mult of 10',
      qShort: 'Mult of 5',
      factor: 10,
      subFactor: 5,
      quotient: 2,
      exTT: 20,
      exFT: 15,
      exFF: 7,
      algebraProof: '10k = 5 × (2k)',
    },
  ], v);
}

export function ch00ContrapositiveModel(v = 0) {
  return pickPreset([
    {
      pText: 'a multiple of 10',
      qText: 'ends in 0',
      notQText: 'does not end in 0',
      notPText: 'not a multiple of 10',
      pShort: 'P',
      qShort: 'Q',
      exampleIn: '30',
      exampleOut: '24',
    },
    {
      pText: 'a multiple of 4',
      qText: 'is even',
      notQText: 'is odd',
      notPText: 'not a multiple of 4',
      pShort: 'P',
      qShort: 'Q',
      exampleIn: '12',
      exampleOut: '9',
    },
    {
      pText: 'a multiple of 6',
      qText: 'divisible by 3',
      notQText: 'not divisible by 3',
      notPText: 'not a multiple of 6',
      pShort: 'P',
      qShort: 'Q',
      exampleIn: '18',
      exampleOut: '10',
    },
  ], v);
}

export function ch00DeMorganModel(v = 0) {
  const p = pickPreset([
    { xi: [1, 2, 3, 4], A: [1, 2], B: [2, 3] },
    { xi: [1, 2, 3, 4, 5], A: [1, 2, 3], B: [3, 4] },
    { xi: [1, 2, 3, 4, 5, 6], A: [2, 4], B: [4, 6] },
  ], v);
  const sA = new Set(p.A);
  const sB = new Set(p.B);
  const inter = p.xi.filter(x => sA.has(x) && sB.has(x));
  const onlyA = p.xi.filter(x => sA.has(x) && !sB.has(x));
  const onlyB = p.xi.filter(x => !sA.has(x) && sB.has(x));
  const outside = p.xi.filter(x => !sA.has(x) && !sB.has(x));
  const compInter = p.xi.filter(x => !(sA.has(x) && sB.has(x)));
  const compA = p.xi.filter(x => !sA.has(x));
  const compB = p.xi.filter(x => !sB.has(x));
  const unionComps = p.xi.filter(x => !sA.has(x) || !sB.has(x));
  return {
    xi: p.xi,
    A: p.A,
    B: p.B,
    inter,
    onlyA,
    onlyB,
    outside,
    compInter,
    compA,
    compB,
    unionComps,
  };
}

// ============================================================================
// CH 1: NEGATIVE NUMBERS, PRIMES & POWERS
// ============================================================================

export function ch01Model(v = 0) {
  const dir = pickPreset([
    { a: -4, b: 6, c: -3, minTick: -26, maxTick: 26, ticks: [-24, -16, -8, 0, 8, 16, 24] },
    { a: -5, b: 4, c: -2, minTick: -22, maxTick: 22, ticks: [-20, -10, 0, 10, 20] },
    { a: -3, b: 8, c: 4, minTick: -26, maxTick: 26, ticks: [-24, -18, -12, -6, 0, 6, 12, 18, 24] },
  ], v);
  const absA = Math.abs(dir.a);
  const absB = Math.abs(dir.b);
  const absC = Math.abs(dir.c);
  const magProd = absA * absB;
  const magFinal = magProd / absC;
  const result = (dir.a * dir.b) / dir.c;
  const negCount = [dir.a, dir.b, dir.c].filter(x => x < 0).length;
  const turnDeg = negCount * 180;

  const walk = pickPreset([
    { trapStart: -3, trapSub: 4, minTick: -10, maxTick: 10, ticks: [-10, -7, -5, -3, 0, 5, 10] },
    { trapStart: -2, trapSub: 6, minTick: -10, maxTick: 10, ticks: [-10, -8, -5, -2, 0, 5, 10] },
    { trapStart: -5, trapSub: 4, minTick: -10, maxTick: 10, ticks: [-10, -9, -5, 0, 5, 10] },
  ], v);
  const trap = walk.trapStart - walk.trapSub;
  const wrongSign = Math.abs(trap);
  const mulProduct = walk.trapStart * -walk.trapSub;

  const pr = pickPreset([
    { primeN: 84, p1: 2, mid1: 42, p2: 2, mid2: 21, p3: 3, p4: 7, bridgeA: 12, bridgeB: 20, indexForm: '2^2 × 3 × 7', checkStr: '4 × 21 = 84' },
    { primeN: 60, p1: 2, mid1: 30, p2: 2, mid2: 15, p3: 3, p4: 5, bridgeA: 18, bridgeB: 24, indexForm: '2^2 × 3 × 5', checkStr: '4 × 15 = 60' },
    { primeN: 90, p1: 2, mid1: 45, p2: 3, mid2: 15, p3: 3, p4: 5, bridgeA: 15, bridgeB: 25, indexForm: '2 × 3^2 × 5', checkStr: '6 × 15 = 90' },
  ], v);
  const pf = primeFactors(pr.primeN);
  const pf84 = primeFactors(84);
  const hcf = gcd(pr.bridgeA, pr.bridgeB);
  const l = lcm(pr.bridgeA, pr.bridgeB);
  const bridgeSplit = splitPrimeMultisets(primeFactors(pr.bridgeA), primeFactors(pr.bridgeB));

  const pw = pickPreset([
    { powBase: 2, powM: 3, powN: 4 },
    { powBase: 3, powM: 2, powN: 3 },
    { powBase: 2, powM: 2, powN: 3 },
  ], v);
  const powLeft = pw.powBase ** pw.powM;
  const powRight = pw.powBase ** pw.powN;
  const powSumExp = pw.powM + pw.powN;
  const powProdExp = pw.powM * pw.powN;
  const powTotal = pw.powBase ** powSumExp;
  const powTrap = pw.powBase ** powProdExp;
  const powRatio = powTrap / powTotal;

  return {
    ...dir,
    absA,
    absB,
    absC,
    magProd,
    magFinal,
    result,
    negCount,
    turnDeg,
    ...walk,
    trap,
    wrongSign,
    mulProduct,
    ...pr,
    pf,
    pf84,
    hcf,
    lcm: l,
    bridgeSplit,
    ...pw,
    powLeft,
    powRight,
    powSumExp,
    powProdExp,
    powTotal,
    powTrap,
    powRatio,
  };
}

export function ch01HcfLcmModel(v = 0) {
  const p = pickPreset([
    { a: 12, b: 18, vehicle: 'buses', unit: 'minutes' },
    { a: 8, b: 12, vehicle: 'trains', unit: 'minutes' },
    { a: 10, b: 15, vehicle: 'ferries', unit: 'minutes' },
  ], v);
  const h = gcd(p.a, p.b);
  const l = lcm(p.a, p.b);
  const pfA = primeFactors(p.a);
  const pfB = primeFactors(p.b);
  const split = splitPrimeMultisets(pfA, pfB);
  const multA = [];
  for (let m = p.a; m <= l; m += p.a) multA.push(m);
  const multB = [];
  for (let m = p.b; m <= l; m += p.b) multB.push(m);
  return {
    ...p,
    hcf: h,
    lcm: l,
    naiveProd: p.a * p.b,
    overshootFactor: (p.a * p.b) / l,
    pfA,
    pfB,
    split,
    multA,
    multB,
  };
}

export function ch01SurdsModel(v = 0) {
  const p = pickPreset([
    { n: 50 },
    { n: 30 },
    { n: 75 },
  ], v);
  const lo = Math.floor(Math.sqrt(p.n));
  const hi = lo + 1;
  const loSq = lo * lo;
  const hiSq = hi * hi;
  const val = Number(Math.sqrt(p.n).toFixed(2));
  const distLo = p.n - loSq;
  const distHi = hiSq - p.n;
  const closer = distLo <= distHi ? lo : hi;
  return { n: p.n, lo, hi, loSq, hiSq, val, distLo, distHi, closer };
}

// ============================================================================
// CH 2: FRACTIONS, DECIMALS & ROUNDING
// ============================================================================

export function ch02Model(v = 0) {
  const divP = pickPreset([
    { wholes: 2, sliceDen: 3, sliceWord: 'thirds' },
    { wholes: 3, sliceDen: 4, sliceWord: 'quarters' },
    { wholes: 2, sliceDen: 5, sliceWord: 'fifths' },
  ], v);
  const piecesFit = divP.wholes * divP.sliceDen;

  const recP = pickPreset([
    { digit: 7, mult: 10 },
    { digit: 4, mult: 10 },
    { digit: 5, mult: 10 },
  ], v);
  const denom = recP.mult - 1;
  const recApprox = Number((recP.digit / denom).toFixed(3));
  const termVal = Number((recP.digit / 10).toFixed(1));

  const addP = pickPreset([
    { aNum: 1, aDen: 2, bNum: 1, bDen: 3, unitWord: 'sixths' },
    { aNum: 1, aDen: 2, bNum: 1, bDen: 4, unitWord: 'quarters' },
    { aNum: 1, aDen: 3, bNum: 1, bDen: 4, unitWord: 'twelfths' },
  ], v);
  const trueDen = lcm(addP.aDen, addP.bDen);
  const aScale = trueDen / addP.aDen;
  const bScale = trueDen / addP.bDen;
  const aScaled = addP.aNum * aScale;
  const bScaled = addP.bNum * bScale;
  const trueNum = aScaled + bScaled;
  const wrongNum = addP.aNum + addP.bNum;
  const wrongDen = addP.aDen + addP.bDen;

  return {
    ...divP,
    piecesFit,
    ...recP,
    denom,
    recApprox,
    termVal,
    ...addP,
    trueDen,
    aScale,
    bScale,
    aScaled,
    bScaled,
    trueNum,
    wrongNum,
    wrongDen,
  };
}

export function ch02EquivModel(v = 0) {
  const p = pickPreset([
    { num: 18, den: 24 },
    { num: 12, den: 18 },
    { num: 20, den: 35 },
  ], v);
  const h = gcd(p.num, p.den);
  const simpNum = p.num / h;
  const simpDen = p.den / h;
  return { ...p, hcf: h, simpNum, simpDen };
}

export function ch02SubtractModel(v = 0) {
  const p = pickPreset([
    { w1: 3, n1: 1, d1: 4, w2: 1, n2: 2, d2: 3 },
    { w1: 2, n1: 1, d1: 2, w2: 1, n2: 2, d2: 3 },
    { w1: 4, n1: 1, d1: 5, w2: 1, n2: 1, d2: 2 },
  ], v);
  const imp1 = p.w1 * p.d1 + p.n1;
  const imp2 = p.w2 * p.d2 + p.n2;
  const cd = lcm(p.d1, p.d2);
  const s1 = imp1 * (cd / p.d1);
  const s2 = imp2 * (cd / p.d2);
  const resNum = s1 - s2;
  const resWhole = Math.floor(resNum / cd);
  const resRem = resNum % cd;
  return { ...p, imp1, imp2, cd, s1, s2, resNum, resWhole, resRem };
}

export function ch02DecimalDivideModel(v = 0) {
  const p = pickPreset([
    { a: 4.5, b: 0.15, aStr: '4.5', bStr: '0.15', scale: 100 },
    { a: 4.8, b: 0.12, aStr: '4.8', bStr: '0.12', scale: 100 },
    { a: 6.3, b: 0.09, aStr: '6.3', bStr: '0.09', scale: 100 },
  ], v);
  const sa = Math.round(p.a * p.scale);
  const sb = Math.round(p.b * p.scale);
  const quotient = sa / sb;
  return { ...p, sa, sb, quotient };
}

export function ch02SigFigsModel(v = 0) {
  return pickPreset([
    { raw: '0.3064', sf: 3, kept: ['3', '0', '6'], nextDigit: '4', rounded: '0.306', roundsUp: false },
    { raw: '0.4087', sf: 3, kept: ['4', '0', '8'], nextDigit: '7', rounded: '0.409', roundsUp: true },
    { raw: '0.5023', sf: 3, kept: ['5', '0', '2'], nextDigit: '3', rounded: '0.502', roundsUp: false },
  ], v);
}

export function ch02RoundingTrapModel(v = 0) {
  return pickPreset([
    { raw: '0.0487', sf: 2, firstSf: '4', secondSf: '8', decideDigit: '7', wrong2dp: '0.05', correct2sf: '0.049', roundsUp: true },
    { raw: '0.0368', sf: 2, firstSf: '3', secondSf: '6', decideDigit: '8', wrong2dp: '0.04', correct2sf: '0.037', roundsUp: true },
    { raw: '0.0729', sf: 2, firstSf: '7', secondSf: '2', decideDigit: '9', wrong2dp: '0.07', correct2sf: '0.073', roundsUp: true },
  ], v);
}

// ============================================================================
// CH 3: RATIO, PROPORTIONS, PERCENTAGES & GROWTH
// ============================================================================

export function ch03Model(v = 0) {
  const rat = pickPreset([
    { total: 240, pA: 3, pB: 5 },
    { total: 350, pA: 2, pB: 5 },
    { total: 360, pA: 4, pB: 5 },
  ], v);
  const parts = rat.pA + rat.pB;
  const onePart = rat.total / parts;
  const shareA = rat.pA * onePart;
  const shareB = rat.pB * onePart;

  const cmp = pickPreset([
    { start: 1000, ratePct: 10, rate: 0.1 },
    { start: 2000, ratePct: 10, rate: 0.1 },
    { start: 5000, ratePct: 20, rate: 0.2 },
  ], v);
  const mult = Number((1 + cmp.rate).toFixed(2));
  const multStr = mult.toFixed(2);
  const yr1 = Math.round(cmp.start * mult);
  const yr1Gain = yr1 - cmp.start;
  const yr2 = Math.round(yr1 * mult);
  const yr2Gain = yr2 - yr1;
  const simple2 = Math.round(cmp.start * (1 + 2 * cmp.rate));
  const extra = yr2 - simple2;

  const rev = pickPreset([
    { base: 100, trapPct: 10, upRate: 1.1, downRate: 0.9 },
    { base: 200, trapPct: 20, upRate: 1.2, downRate: 0.8 },
    { base: 500, trapPct: 10, upRate: 1.1, downRate: 0.9 },
  ], v);
  const afterUp = Math.round(rev.base * rev.upRate);
  const upGain = afterUp - rev.base;
  const afterDown = Math.round(afterUp * rev.downRate);
  const downLoss = afterUp - afterDown;
  const netLoss = rev.base - afterDown;

  return {
    ...rat,
    parts,
    onePart,
    shareA,
    shareB,
    ...cmp,
    mult,
    multStr,
    yr1,
    yr1Gain,
    yr2,
    yr2Gain,
    simple2,
    extra,
    ...rev,
    upMultStr: rev.upRate.toFixed(2),
    downMultStr: rev.downRate.toFixed(2),
    afterUp,
    upGain,
    afterDown,
    downLoss,
    netLoss,
  };
}

export function ch03RatioTrapModel(v = 0) {
  const p = pickPreset([
    { pA: 3, pB: 5, diffVal: 60 },
    { pA: 2, pB: 5, diffVal: 210 },
    { pA: 3, pB: 7, diffVal: 80 },
  ], v);
  const diffParts = p.pB - p.pA;
  const totalParts = p.pA + p.pB;
  const onePart = p.diffVal / diffParts;
  const shareA = p.pA * onePart;
  const shareB = p.pB * onePart;
  const total = totalParts * onePart;
  const wrongPart = Number((p.diffVal / totalParts).toFixed(1));
  return { ...p, diffParts, totalParts, onePart, shareA, shareB, total, wrongPart };
}

export function ch03UnitaryModel(v = 0) {
  const p = pickPreset([
    { item: 'notebooks', itemOne: 'notebook', count1: 5, cost1: 180, count2: 8 },
    { item: 'pens', itemOne: 'pen', count1: 4, cost1: 100, count2: 7 },
    { item: 'bottles', itemOne: 'bottle', count1: 6, cost1: 210, count2: 9 },
  ], v);
  const unitCost = p.cost1 / p.count1;
  const cost2 = unitCost * p.count2;
  return { ...p, unitCost, cost2 };
}

export function ch03InversePropModel(v = 0) {
  const p = pickPreset([
    { thing: 'students', thingOne: 'student', unit: 'days', unitOne: 'day', n1: 12, t1: 10, n2: 15, supply: 'a sack of rice' },
    { thing: 'workers', thingOne: 'worker', unit: 'hours', unitOne: 'hour', n1: 6, t1: 12, n2: 9, supply: 'a wall-painting job' },
    { thing: 'taps', thingOne: 'tap', unit: 'minutes', unitOne: 'minute', n1: 8, t1: 15, n2: 10, supply: 'filling one tank' },
  ], v);
  const totalWork = p.n1 * p.t1;
  const t2 = totalWork / p.n2;
  return { ...p, totalWork, t2 };
}

export function ch03InverseTrapModel(v = 0) {
  const p = pickPreset([
    { n1: 4, t1: 6, n2: 8, unit: 'hours' },
    { n1: 3, t1: 8, n2: 6, unit: 'hours' },
    { n1: 5, t1: 10, n2: 10, unit: 'hours' },
  ], v);
  const totalWork = p.n1 * p.t1;
  const t2 = totalWork / p.n2;
  const factor = p.n2 / p.n1;
  const wrongT2 = p.t1 * factor;
  return { ...p, totalWork, t2, factor, wrongT2 };
}

export function ch03MultiplierModel(v = 0) {
  const p = pickPreset([
    { item: 'phone', price: 15000, pct: 8 },
    { item: 'jacket', price: 12000, pct: 15 },
    { item: 'bicycle', price: 20000, pct: 12 },
  ], v);
  const mult = Number((1 + p.pct / 100).toFixed(2));
  const multStr = mult.toFixed(2);
  const finalPrice = Math.round(p.price * mult);
  const gain = finalPrice - p.price;
  return {
    ...p,
    mult,
    multStr,
    finalPrice,
    gain,
    priceStr: formatRupees(p.price),
    finalStr: formatRupees(finalPrice),
    gainStr: formatRupees(gain),
  };
}

export function ch03ReversePctModel(v = 0) {
  const p = pickPreset([
    { item: 'rent', pct: 12, afterVal: 5600 },
    { item: 'ticket', pct: 20, afterVal: 4800 },
    { item: 'bill', pct: 15, afterVal: 2300 },
  ], v);
  const mult = Number((1 + p.pct / 100).toFixed(2));
  const multStr = mult.toFixed(2);
  const origVal = Math.round(p.afterVal / mult);
  const wrongSub = Math.round(p.afterVal * (1 - p.pct / 100));
  return {
    ...p,
    mult,
    multStr,
    origVal,
    wrongSub,
    afterStr: formatRupees(p.afterVal),
    origStr: formatRupees(origVal),
    wrongSubStr: formatRupees(wrongSub),
  };
}
