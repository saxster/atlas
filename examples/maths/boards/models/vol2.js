// Pure mathematical models for Volume II (Ch 4, Ch 5, Ch 6, Ch 7) of The Patterned World boards.
// Zero DOM, zero drawing — every number on every Vol II board comes from here with 3 clean presets (v = 0, 1, 2).
// Preset 0 matches the exact textbook / original board numbers for 100% compatibility.

import { pickPreset } from '../chapters/factory.js';

// ===================== CH 4: BRACKETS & FACTORISING =====================

export function ch04Model(v = 0) {
  const p = pickPreset([
    { a: 3, b: 5, xTest: 4, sqA: 5, sqB: 3 },
    { a: 2, b: 7, xTest: 3, sqA: 7, sqB: 2 },
    { a: 4, b: 6, xTest: 5, sqA: 8, sqB: 3 },
  ], v);
  const { a, b, xTest, sqA, sqB } = p;
  const mid = a + b;
  const prod = a * b;
  const evalLeft = (xTest + a) * (xTest + b);
  const evalRight = xTest * xTest + mid * xTest + prod;
  const diffSq = sqA * sqA - sqB * sqB;
  const factSq = (sqA + sqB) * (sqA - sqB);
  const trapFull = (xTest + a) ** 2;
  const trapWrong = xTest ** 2 + a ** 2;
  const missing = 2 * xTest * a;
  return {
    a, b, mid, prod, xTest, evalLeft, evalRight,
    sqA, sqB, diffSq, factSq,
    trapFull, trapWrong, missing,
  };
}

export function ch04LettersModel(v = 0) {
  const p = pickPreset([
    { penPrice: 12, bookPrice: 30, pens: 4, books: 2 },
    { penPrice: 15, bookPrice: 25, pens: 3, books: 4 },
    { penPrice: 10, bookPrice: 40, pens: 5, books: 2 },
  ], v);
  const penCost = p.penPrice * p.pens;
  const bookCost = p.bookPrice * p.books;
  const total = penCost + bookCost;
  return { ...p, penCost, bookCost, total };
}

export function ch04SubstituteModel(v = 0) {
  const p = pickPreset([
    { a: 3, b: 2, x: -2, y: 5 },
    { a: 2, b: 3, x: -3, y: 4 },
    { a: 4, b: 5, x: -2, y: 3 },
  ], v);
  const xSq = p.x * p.x;
  const wrongXSq = -xSq;
  const firstTerm = p.a * xSq;
  const secondTerm = p.b * p.y;
  const value = firstTerm - secondTerm;
  const wrongValue = p.a * wrongXSq - secondTerm;
  return { ...p, xSq, wrongXSq, firstTerm, secondTerm, value, wrongValue };
}

export function ch04LikeTermsModel(v = 0) {
  const p = pickPreset([
    { a1: 5, b1: 3, a2: 2, b2: 1 },
    { a1: 7, b1: 2, a2: 3, b2: 4 },
    { a1: 6, b1: 5, a2: 4, b2: 1 },
  ], v);
  const aSum = p.a1 - p.a2;
  const bSum = p.b1 + p.b2;
  return { ...p, aSum, bSum };
}

export function ch04SingleBracketModel(v = 0) {
  const p = pickPreset([
    { k1: 3, c1: 2, d1: 5, k2: 2, d2: 4 },
    { k1: 4, c1: 2, d1: 3, k2: 3, d2: 2 },
    { k1: 5, c1: 2, d1: 1, k2: 4, d2: 3 },
  ], v);
  const x1 = p.k1 * p.c1;
  const n1 = p.k1 * p.d1;
  const x2 = -p.k2;
  const n2 = p.k2 * p.d2;
  const xSum = x1 + x2;
  const nSum = n1 + n2;
  return { ...p, x1, n1, x2, n2, xSum, nSum };
}

export function ch04FactoriseModel(v = 0) {
  const p = pickPreset([
    { hcf: 4, m1: 5, m2: 2 },
    { hcf: 6, m1: 3, m2: 2 },
    { hcf: 5, m1: 3, m2: 4 },
  ], v);
  const c1 = p.hcf * p.m1;
  const c2 = p.hcf * p.m2;
  return { ...p, c1, c2 };
}

export function ch04BracketTrapModel(v = 0) {
  const p = pickPreset([
    { k: 3, c: 4, xTest: 5 },
    { k: 4, c: 3, xTest: 5 },
    { k: 5, c: 2, xTest: 4 },
  ], v);
  const expandedConst = p.k * p.c;
  const trueVal = p.k * (p.xTest + p.c);
  const wrongVal = p.k * p.xTest + p.c;
  const shortfall = trueVal - wrongVal;
  return { ...p, expandedConst, trueVal, wrongVal, shortfall };
}

// ===================== CH 5: EQUATIONS, FORMULAS & INEQUALITIES =====================

export function ch05Model(v = 0) {
  const p = pickPreset([
    { coeff: 3, add: 4, rhs: 19, ineqCoeff: -2, ineqAdd: 1, ineqRhs: 7, badX: -5, okX: 0 },
    { coeff: 4, add: 3, rhs: 27, ineqCoeff: -3, ineqAdd: 2, ineqRhs: 14, badX: -5, okX: 0 },
    { coeff: 2, add: 7, rhs: 21, ineqCoeff: -2, ineqAdd: 5, ineqRhs: 9, badX: -4, okX: 0 },
  ], v);
  const afterSub = p.rhs - p.add;
  const sol = afterSub / p.coeff;
  const ineqAfterSub = p.ineqRhs - p.ineqAdd;
  const ineqBound = ineqAfterSub / p.ineqCoeff;
  const badProd = p.ineqCoeff * p.badX;
  const okProd = p.ineqCoeff * p.okX;
  const testOk = okProd < ineqAfterSub;
  const testBad = badProd < ineqAfterSub;
  return {
    coeff: p.coeff,
    add: p.add,
    rhs: p.rhs,
    afterSub,
    sol,
    ineqCoeff: p.ineqCoeff,
    ineqAdd: p.ineqAdd,
    ineqRhs: p.ineqRhs,
    ineqAfterSub,
    ineqBound,
    badX: p.badX,
    okX: p.okX,
    badProd,
    okProd,
    testOk,
    testBad,
  };
}

export function ch05ThinkNumberModel(v = 0) {
  const p = pickPreset([
    { div: 4, sub: 2, target: 3 },
    { div: 3, sub: 4, target: 5 },
    { div: 5, sub: 1, target: 4 },
  ], v);
  const afterAdd = p.target + p.sub;
  const n = afterAdd * p.div;
  return { ...p, afterAdd, n };
}

export function ch05BracketsEqModel(v = 0) {
  const p = pickPreset([
    { k1: 4, a1: 2, b1: 1, k2: 3, b2: 7 },
    { k1: 3, a1: 2, b1: 2, k2: 2, b2: 5 },
    { k1: 5, a1: 2, b1: 3, k2: 3, b2: 9 },
  ], v);
  const lhsX = p.k1 * p.a1;
  const lhsC = p.k1 * p.b1;
  const rhsX = p.k2;
  const rhsC = p.k2 * p.b2;
  const diffX = lhsX - rhsX;
  const sumC = rhsC + lhsC;
  const sol = sumC / diffX;
  const lhsInside = p.a1 * sol - p.b1;
  const rhsInside = sol + p.b2;
  const checkVal = p.k1 * lhsInside;
  return { ...p, lhsX, lhsC, rhsX, rhsC, diffX, sumC, sol, lhsInside, rhsInside, checkVal };
}

export function ch05FormulaRuleModel(v = 0) {
  const p = pickPreset([
    { L: 7, w: 4 },
    { L: 9, w: 5 },
    { L: 11, w: 6 },
  ], v);
  const semi = p.L + p.w;
  const P = 2 * semi;
  const twoL = 2 * p.L;
  const twoW = 2 * p.w;
  return { ...p, semi, P, twoL, twoW };
}

export function ch05ChangeSubjectModel(v = 0) {
  const p = pickPreset([
    { u: 2, a: 3, t: 4 },
    { u: 5, a: 4, t: 3 },
    { u: 3, a: 5, t: 6 },
  ], v);
  const at = p.a * p.t;
  const vVal = p.u + at;
  const diff = vVal - p.u;
  const checkT = diff / p.a;
  return { ...p, at, vVal, diff, checkT };
}

export function ch05RearrangeTrapModel(v = 0) {
  const p = pickPreset([
    { add: 7, rhs: 12 },
    { add: 9, rhs: 15 },
    { add: 6, rhs: 14 },
  ], v);
  const sol = p.rhs - p.add;
  const wrongSol = p.rhs + p.add;
  const wrongCheck = wrongSol + p.add;
  return { ...p, sol, wrongSol, wrongCheck };
}

// ===================== CH 6: SEQUENCES & THE NTH TERM =====================

export function ch06Model(v = 0) {
  const p = pickPreset([
    { d: 4, c: 1, nGauss: 10, trapD: 4, trapC: 1 },
    { d: 3, c: 2, nGauss: 12, trapD: 3, trapC: 1 },
    { d: 5, c: 3, nGauss: 20, trapD: 5, trapC: 1 },
  ], v);
  const { d, c, nGauss, trapD, trapC } = p;
  const terms = [1, 2, 3, 4].map(n => d * n + c);
  const term10 = d * 10 + c;
  const pairSum = nGauss + 1;
  const gaussTotal = (nGauss * pairSum) / 2;
  const trapTerms = [1, 2, 3, 4].map(n => trapD * n + trapC);
  const wrongTrapTerms = [1, 2, 3, 4].map(n => n + trapD);
  return {
    d, c, terms, term10,
    nGauss, pairSum, gaussTotal,
    trapD, trapC, trapTerms, wrongTrapTerms,
  };
}

export function ch06TermToTermModel(v = 0) {
  const p = pickPreset([
    { multStart: 2, factor: 2, subStart: 50, subStep: 6 },
    { multStart: 3, factor: 2, subStart: 40, subStep: 5 },
    { multStart: 1, factor: 3, subStart: 60, subStep: 8 },
  ], v);
  const multTerms = [0, 1, 2, 3, 4].map(k => p.multStart * (p.factor ** k));
  const subTerms = [0, 1, 2, 3].map(k => p.subStart - k * p.subStep);
  return { ...p, multTerms, subTerms };
}

export function ch06EqualStepsModel(v = 0) {
  const p = pickPreset([
    { start: 7, diff: -3 },
    { start: 11, diff: -4 },
    { start: 9, diff: -5 },
  ], v);
  const terms = [0, 1, 2, 3, 4].map(k => p.start + k * p.diff);
  const nextTerm = p.start + 5 * p.diff;
  return { ...p, terms, nextTerm };
}

export function ch06InListModel(v = 0) {
  const p = pickPreset([
    { d: 7, c: -6, target: 99 },
    { d: 5, c: 6, target: 71 },
    { d: 6, c: -4, target: 70 },
  ], v);
  const rhsAfter = p.target - p.c;
  const quotient = Math.floor(rhsAfter / p.d);
  const remainder = rhsAfter % p.d;
  const isMember = remainder === 0 && quotient >= 1;
  const checkVal = p.d * quotient + p.c;
  return { ...p, rhsAfter, quotient, remainder, isMember, checkVal };
}

export function ch06QuadraticSeqModel(v = 0) {
  const p = pickPreset([
    { b: 1, c: 0, remRule: 'n', rule: 'n² + n' },
    { b: 2, c: 0, remRule: '2n', rule: 'n² + 2n' },
    { b: 0, c: 3, remRule: '3', rule: 'n² + 3' },
  ], v);
  const ns = [1, 2, 3, 4, 5];
  const terms = ns.map(n => n * n + p.b * n + p.c);
  const squares = ns.map(n => n * n);
  const d1 = [0, 1, 2, 3].map(i => terms[i + 1] - terms[i]);
  const d2 = [0, 1, 2].map(i => d1[i + 1] - d1[i]);
  const rem = ns.map((n, i) => terms[i] - squares[i]);
  return { ...p, ns, terms, squares, d1, d2, rem };
}

// ===================== CH 7: STRAIGHT-LINE GRAPHS =====================

export function ch07Model(v = 0) {
  const p = pickPreset([
    {
      m: 2, c: 3,
      leg1Dist: 60, leg1Time: 2, stopEnd: 3, endDist: 140, endTime: 5,
      trapX1: 1, trapY1: 5, trapX2: 3, trapY2: 9, trapC: 3,
    },
    {
      m: 3, c: 1,
      leg1Dist: 80, leg1Time: 2, stopEnd: 3, endDist: 180, endTime: 5,
      trapX1: 0, trapY1: 1, trapX2: 2, trapY2: 9, trapC: 1,
    },
    {
      m: 1, c: 4,
      leg1Dist: 50, leg1Time: 2, stopEnd: 3, endDist: 120, endTime: 5,
      trapX1: 0, trapY1: 0, trapX2: 2, trapY2: 10, trapC: 0,
    },
  ], v);
  const pts = [0, 1, 2, 3].map(x => [x, p.m * x + p.c]);
  const rise = pts[3][1] - pts[1][1];
  const run = pts[3][0] - pts[1][0];
  const slope = rise / run;
  const wrongSlope = Number((run / rise).toFixed(2));
  const leg1Speed = p.leg1Dist / p.leg1Time;
  const leg3Dist = p.endDist - p.leg1Dist;
  const leg3Time = p.endTime - p.stopEnd;
  const leg3Speed = leg3Dist / leg3Time;
  const trapRise = p.trapY2 - p.trapY1;
  const trapRun = p.trapX2 - p.trapX1;
  const trapSlope = trapRise / trapRun;
  const trapWrong = Number((trapRun / trapRise).toFixed(2));
  return {
    m: p.m, c: p.c, pts, rise, run, slope, wrongSlope,
    leg1Dist: p.leg1Dist, leg1Time: p.leg1Time, stopEnd: p.stopEnd,
    endDist: p.endDist, endTime: p.endTime, leg3Dist, leg3Time,
    leg1Speed, leg3Speed,
    trapX1: p.trapX1, trapY1: p.trapY1, trapX2: p.trapX2, trapY2: p.trapY2,
    trapC: p.trapC, trapRise, trapRun, trapSlope, trapWrong,
  };
}

export function ch07FunctionMachineModel(v = 0) {
  const p = pickPreset([
    { a: 5, b: -4, xIn: 3 },
    { a: 3, b: 2, xIn: 4 },
    { a: 4, b: -3, xIn: 5 },
  ], v);
  const afterMult = p.a * p.xIn;
  const yOut = afterMult + p.b;
  const invAfterShift = yOut - p.b;
  const invOut = invAfterShift / p.a;
  return { ...p, afterMult, yOut, invAfterShift, invOut };
}

export function ch07CoordsGridModel(v = 0) {
  const p = pickPreset([
    { x1: 3, y1: -2, x2: -4, y2: 1 },
    { x1: 2, y1: -3, x2: -3, y2: 2 },
    { x1: 4, y1: -1, x2: -2, y2: 3 },
  ], v);
  return { ...p };
}

export function ch07HowSteepModel(v = 0) {
  const p = pickPreset([
    { x1: -2, y1: 1, x2: 4, y2: 13 },
    { x1: -1, y1: 2, x2: 3, y2: 14 },
    { x1: -2, y1: 9, x2: 2, y2: 1 },
  ], v);
  const rise = p.y2 - p.y1;
  const run = p.x2 - p.x1;
  const gradient = rise / run;
  return { ...p, rise, run, gradient };
}

export function ch07ParallelLinesModel(v = 0) {
  const p = pickPreset([
    { m: 3, c0: -1, px: 2, py: 11 },
    { m: 2, c0: -3, px: 3, py: 10 },
    { m: 4, c0: 1, px: 2, py: 5 },
  ], v);
  const mx = p.m * p.px;
  const cNew = p.py - mx;
  return { ...p, mx, cNew };
}

export function ch07InverseTrapModel(v = 0) {
  const p = pickPreset([
    { a: 2, b: 6, xIn: 5 },
    { a: 3, b: 6, xIn: 4 },
    { a: 4, b: 8, xIn: 3 },
  ], v);
  const yOut = p.a * p.xIn + p.b;
  const wrongDiv = yOut / p.a;
  const wrongOrder = wrongDiv - p.b;
  const rightSub = yOut - p.b;
  const rightOut = rightSub / p.a;
  return { ...p, yOut, wrongDiv, wrongOrder, rightSub, rightOut };
}

export function ch07CoordsPerpTrapModel(v = 0) {
  const p = pickPreset([
    { px: 3, py: 1, m: 2, endX: 4, endY: 2 },
    { px: 4, py: 1, m: 4, endX: 6, endY: 2 },
    { px: 5, py: 2, m: 5, endX: 4, endY: 4 },
  ], v);
  const midX = p.endX / 2;
  const midY = p.endY / 2;
  const perpSlope = Number((-1 / p.m).toFixed(2));
  const wrongPerp = -p.m;
  return { ...p, midX, midY, perpSlope, wrongPerp };
}
