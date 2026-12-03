// Pure mathematical models for all 21 chapters (Ch 0–Ch 20) of The Patterned World boards.
// Zero DOM, zero drawing — every number shown on any board comes from here and is independently verified in checks.mjs.

export function gcd(a, b) {
  let x = Math.abs(Math.round(a)), y = Math.abs(Math.round(b));
  while (y !== 0) { const t = y; y = x % y; x = t; }
  return Math.max(1, x);
}

export function lcm(a, b) {
  return (Math.abs(a) / gcd(a, b)) * Math.abs(b);
}

export function primeFactors(n) {
  let r = Math.abs(Math.round(n)), d = 2;
  const out = [];
  while (d * d <= r) {
    while (r % d === 0) { out.push(d); r = Math.floor(r / d); }
    d++;
  }
  if (r > 1) out.push(r);
  return out;
}

// Ch 0: Inclusion-Exclusion
export function ch00VennModel(a = 18, b = 15, both = 6, total = 30) {
  const onlyA = a - both;
  const onlyB = b - both;
  const union = a + b - both;
  const naiveSum = a + b;
  const outside = total - union;
  return { a, b, both, total, onlyA, onlyB, union, naiveSum, outside };
}

// Ch 1: Directed numbers, primes, index laws
export function ch01Model() {
  const a = -4, b = 6, c = -3;
  const magProd = Math.abs(a) * Math.abs(b);
  const magFinal = magProd / Math.abs(c);
  const result = (a * b) / c;
  const trap = -3 - 4;
  const pf84 = primeFactors(84);
  const hcf = gcd(12, 20), l = lcm(12, 20);
  const powLeft = 2 ** 3, powRight = 2 ** 4, powTotal = 2 ** (3 + 4), powTrap = 2 ** (3 * 4);
  return { a, b, c, magProd, magFinal, result, trap, pf84, hcf, lcm: l, powLeft, powRight, powTotal, powTrap };
}

// Ch 2: Dividing fractions, recurring decimals, fraction addition trap
export function ch02Model() {
  // 2 ÷ (1/3) = 6; (3/4) ÷ (1/8) = 6
  const wholes = 2, sliceDen = 3, piecesFit = wholes * sliceDen;
  // 0.777... -> 10x - x = 7 -> x = 7/9
  const digit = 7, mult = 10, denom = mult - 1;
  // Trap: 1/2 + 1/3 = 3/6 + 2/6 = 5/6 (not 2/5)
  const trueNum = 3 + 2, trueDen = 6, wrongNum = 2, wrongDen = 5;
  return { wholes, sliceDen, piecesFit, digit, mult, denom, trueNum, trueDen, wrongNum, wrongDen };
}

// Ch 3: Ratio sharing, compound growth, reverse percentage trap
export function ch03Model() {
  const total = 240, pA = 3, pB = 5, parts = pA + pB, onePart = total / parts;
  const shareA = pA * onePart, shareB = pB * onePart;
  const start = 1000, rate = 0.1, yr1 = start * (1 + rate), yr2 = yr1 * (1 + rate);
  const simple2 = start * (1 + 2 * rate);
  // Reverse percentage trap: 100 -> +10% = 110 -> -10% = 99 (not 100)
  const base = 100, afterUp = base * 1.1, afterDown = afterUp * 0.9;
  return { total, pA, pB, parts, onePart, shareA, shareB, start, yr1, yr2, simple2, base, afterUp, afterDown };
}

// Ch 4: Expanding (x+3)(x+5), difference of squares x^2-9, (x+3)^2 trap
export function ch04Model() {
  const a = 3, b = 5, mid = a + b, prod = a * b;
  // Check at x = 4: (4+3)(4+5) = 63 = 16 + 32 + 15
  const xTest = 4, evalLeft = (xTest + a) * (xTest + b), evalRight = xTest * xTest + mid * xTest + prod;
  // Difference of squares: a=5, b=3 -> 25 - 9 = 16 = (5+3)(5-3)
  const sqA = 5, sqB = 3, diffSq = sqA * sqA - sqB * sqB, factSq = (sqA + sqB) * (sqA - sqB);
  // Trap: (4+3)^2 = 49, whereas 4^2 + 3^2 = 25 (missing 2*4*3 = 24)
  const trapFull = (xTest + a) ** 2, trapWrong = xTest ** 2 + a ** 2, missing = 2 * xTest * a;
  return { a, b, mid, prod, xTest, evalLeft, evalRight, sqA, sqB, diffSq, factSq, trapFull, trapWrong, missing };
}

// Ch 5: Balance 3x + 4 = 19, inequality -2x < 6
export function ch05Model() {
  const coeff = 3, add = 4, rhs = 19, afterSub = rhs - add, sol = afterSub / coeff;
  // Inequality: -2x < 6 -> x > -3; test x = 0 (-2*0 = 0 < 6 true) vs x = -5 (-2*-5 = 10 < 6 false)
  const ineqBound = -3, testOk = -2 * 0 < 6, testBad = -2 * -5 < 6;
  return { coeff, add, rhs, afterSub, sol, ineqBound, testOk, testBad };
}

// Ch 6: nth term of 5, 9, 13, 17... (4n+1) and Gauss staircase 1..10 = 55
export function ch06Model() {
  const d = 4, c = 1;
  const terms = [1, 2, 3, 4].map(n => d * n + c);
  const term10 = d * 10 + c;
  const nGauss = 10, pairSum = nGauss + 1, gaussTotal = (nGauss * pairSum) / 2;
  return { d, c, terms, term10, nGauss, pairSum, gaussTotal };
}

// Ch 7: Straight-line y = 2x + 3 and travel graph speed
export function ch07Model() {
  const m = 2, c = 3;
  const pts = [0, 1, 2, 3].map(x => [x, m * x + c]);
  const rise = pts[3][1] - pts[1][1], run = pts[3][0] - pts[1][0], slope = rise / run;
  const wrongSlope = run / rise;
  // Travel: 0->2h goes 60 km (30 km/h), 2->3h stops (0 km/h), 3->5h goes 60->140 (40 km/h)
  const leg1Speed = 60 / 2, leg3Speed = (140 - 60) / 2;
  return { m, c, pts, rise, run, slope, wrongSlope, leg1Speed, leg3Speed };
}

// Ch 8: Parallel angles Z/C and polygon exterior turns
export function ch08Model() {
  const givenAngle = 65, alternate = givenAngle, coInterior = 180 - givenAngle;
  const pentSides = 5, pentExt = 360 / pentSides, pentInt = 180 - pentExt;
  return { givenAngle, alternate, coInterior, pentSides, pentExt, pentInt };
}

// Ch 9: Bearings & back-bearings, perpendicular bisector
export function ch09Model() {
  const bearingAB = 65, backBA = bearingAB + 180;
  const wrongFromEast = 90 - bearingAB;
  return { bearingAB, backBA, wrongFromEast };
}

// Ch 10: Circle area r=5 (25π ≈ 78.54) & diameter trap (100π = 4× error), prism volume
export function ch10Model() {
  const r = 5, d = 2 * r;
  const exactPiCoeff = r * r;
  const area = Math.PI * r * r;
  const wrongArea = Math.PI * d * d;
  const trapRatio = wrongArea / area;
  // Trapezium prism: parallel sides 6 and 10, height 4, length 8
  const trapArea = 0.5 * (6 + 10) * 4;
  const prismVol = trapArea * 8;
  return { r, d, exactPiCoeff, area, wrongArea, trapRatio, trapArea, prismVol };
}

// Ch 11: Enlargement k=2, area scale k^2 = 4
export function ch11Model() {
  const w = 3, h = 2, k = 2;
  const area1 = w * h, w2 = w * k, h2 = h * k, area2 = w2 * h2;
  const areaFactor = area2 / area1;
  return { w, h, k, area1, w2, h2, area2, areaFactor };
}

// Ch 12: Pythagoras 3-4-5 & short-side trap, unit circle at 30°
export function ch12Model() {
  const a = 3, b = 4, c = Math.hypot(a, b);
  const aSq = a * a, bSq = b * b, cSq = c * c;
  // Short-side trap: hyp=10, leg=6 -> true leg = sqrt(100-36) = 8; wrong = sqrt(100+36) ≈ 11.66
  const hyp = 10, leg = 6, trueLeg = Math.sqrt(hyp * hyp - leg * leg), wrongLeg = Math.sqrt(hyp * hyp + leg * leg);
  const deg = 30, sin30 = Math.sin((deg * Math.PI) / 180), cos30 = Math.cos((deg * Math.PI) / 180);
  return { a, b, c, aSq, bSq, cSq, hyp, leg, trueLeg, wrongLeg, deg, sin30, cos30 };
}

// Ch 13: Stratified sample & survivorship
export function ch13Model() {
  const pop = 400, year8 = 120, sample = 40, y8Pick = (year8 / pop) * sample;
  const survivedHits = 18, engineHits = 2;
  return { pop, year8, sample, y8Pick, survivedHits, engineHits };
}

// Ch 14: Unequal-width histogram (area = count) & mean fulcrum
export function ch14Model() {
  // Bin 1: width 10, count 20 -> density 2.0; Bin 2: width 20, count 30 -> density 1.5
  const b1 = { w: 10, count: 20, fd: 20 / 10 };
  const b2 = { w: 20, count: 30, fd: 30 / 20 };
  const vals = [2, 4, 6, 8], mean = vals.reduce((s, v) => s + v, 0) / vals.length;
  const sqDiffs = vals.map(v => (v - mean) ** 2);
  const variance = sqDiffs.reduce((s, v) => s + v, 0) / vals.length;
  const sd = Math.sqrt(variance);
  return { b1, b2, vals, mean, variance, sd };
}

// Ch 15: Probability tree without replacement (3 red, 2 blue -> two reds = 3/5 * 2/4 = 6/20 = 3/10)
export function ch15Model() {
  const red = 3, blue = 2, total = red + blue;
  const pFirst = red / total, pSecond = (red - 1) / (total - 1);
  const pBothNoRep = pFirst * pSecond; // 0.3 = 3/10
  const pBothWithRep = pFirst * pFirst; // 0.36 = 9/25
  const combos = (4 * 3) / 2; // 4C2 = 6
  const perms = 4 * 3; // 4P2 = 12
  return { red, blue, total, pFirst, pSecond, pBothNoRep, pBothWithRep, combos, perms };
}

// Ch 16: Bayes 1,000-person natural frequency square (1% prevalence, 95% accurate test)
export function ch16Model() {
  const pop = 1000, sick = 10, well = pop - sick;
  const sens = 0.95, spec = 0.95;
  const truePos = Number((sick * sens).toFixed(1)); // 9.5
  const falsePos = Number((well * (1 - spec)).toFixed(1)); // 49.5
  const allPos = Number((truePos + falsePos).toFixed(1)); // 59
  const posteriorPct = (truePos / allPos) * 100; // ~16.1%
  return { pop, sick, well, truePos, falsePos, allPos, posteriorPct };
}

// Ch 17: Derivative of y = x^2 at x = 3 via shrinking secant chord
export function ch17Model() {
  const x = 3, y = x * x;
  const slopes = [1, 0.5, 0.1].map(dx => ({ dx, slope: ((x + dx) ** 2 - y) / dx }));
  const exactSlope = 2 * x;
  return { x, y, slopes, exactSlope };
}

// Ch 18: Area under f'(t) = t from 0 to 4 (Riemann sums -> 1/2 * 4^2 = 8) & signed area trap
export function ch18Model() {
  const xEnd = 4;
  const exactArea = 0.5 * xEnd * xEnd; // 8
  const riemannMid = n => {
    const dx = xEnd / n;
    let s = 0;
    for (let i = 0; i < n; i++) s += (i + 0.5) * dx * dx;
    return s;
  };
  const mid4 = riemannMid(4), mid8 = riemannMid(8);
  // Signed area of y = x - 2 on [0, 4]: [-2, 0] area = -2, [2, 4] area = +2 -> net = 0, unsigned = 4
  const signedNet = -2 + 2, unsignedTotal = 2 + 2;
  return { xEnd, exactArea, mid4, mid8, signedNet, unsignedTotal };
}

// Ch 19: Vectors tip-to-tail a=(3,1), b=(1,2) -> a+b=(4,3); midpoint & subtraction direction trap
export function ch19Model() {
  const a = [3, 1], b = [1, 2];
  const sum = [a[0] + b[0], a[1] + b[1]];
  const diff = [a[0] - b[0], a[1] - b[1]]; // a - b = (2, -1)
  const wrongDiff = [b[0] - a[0], b[1] - a[1]]; // (-2, 1)
  const lenSum = Math.hypot(sum[0], sum[1]); // 5
  return { a, b, sum, diff, wrongDiff, lenSum };
}

// Ch 20: 2x2 Matrix A = [[2,1],[0,3]] -> det = 6, eigenvector (1,0) scales by 2; AB != BA trap
export function ch20Model() {
  const A = [[2, 1], [0, 3]];
  const detA = A[0][0] * A[1][1] - A[0][1] * A[1][0];
  // Non-commutativity: R = 90° rot [[0,-1],[1,0]], F = x-flip [[1,0],[0,-1]] on (2,1)
  const p = [2, 1];
  const RthenF = [-p[1], -p[0]]; // (-1, -2)
  const FthenR = [p[1], p[0]];   // (1, 2)
  return { A, detA, p, RthenF, FthenR };
}
