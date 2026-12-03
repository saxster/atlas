// Pure mathematical models for Volume V (Ch 17–Ch 20) of The Patterned World boards.
// Zero DOM, zero drawing — every number shown on any board comes from here across 3 presets (v = 0, 1, 2).

import { pickPreset } from '../chapters/factory.js';

const roundClean = n => (Math.abs(n - Math.round(n)) < 1e-9 ? Math.round(n) : Number(n.toFixed(2)));

// ===================== CH 17: SLOPES OF CURVES =====================

// 17.1 Secant slope of y = x^2 at x, plus 17.2 zero-cancellation trap
const CH17_SECANT_PRESETS = [
  { x: 3 },
  { x: 2 },
  { x: 4 },
];

export function ch17Model(v = 0) {
  const { x } = pickPreset(CH17_SECANT_PRESETS, v);
  const y = x * x;
  const slopes = [1, 0.5, 0.1].map(dx => ({
    dx,
    slope: roundClean(((x + dx) ** 2 - y) / dx),
  }));
  const exactSlope = 2 * x;
  return { x, y, slopes, exactSlope };
}

// 17.2 Instantaneous speed of a falling stone y = k t^2
const CH17_SPEED_PRESETS = [
  { k: 5, focusT: 2 },
  { k: 3, focusT: 2 },
  { k: 4, focusT: 3 },
];

export function ch17InstantSpeedModel(v = 0) {
  const { k, focusT } = pickPreset(CH17_SPEED_PRESETS, v);
  const derivCoeff = 2 * k;
  const times = [1, 2, 3];
  const samples = times.map(t => ({
    t,
    dist: k * t * t,
    speed: derivCoeff * t,
  }));
  const focusDist = k * focusT * focusT;
  const focusSpeed = derivCoeff * focusT;
  return { k, derivCoeff, times, samples, focusT, focusDist, focusSpeed };
}

// 17.3 Growing square 2x dx & power rule for x^n and ax^2 + bx + c
const CH17_POWER_PRESETS = [
  { powerN: 4, a: 3, b: 5, c: -7 },
  { powerN: 5, a: 4, b: 3, c: -9 },
  { powerN: 3, a: 2, b: 7, c: -4 },
];

export function ch17PowerRuleModel(v = 0) {
  const { powerN, a, b, c } = pickPreset(CH17_POWER_PRESETS, v);
  const powerMinus1 = powerN - 1;
  const d1 = 2 * a;
  const d2 = b;
  const cAbs = Math.abs(c);
  return { powerN, powerMinus1, a, b, c, cAbs, d1, d2 };
}

// 17.4 Stationary turning point of projectile height h(t) = v0 t - a t^2
const CH17_PEAK_PRESETS = [
  { v0: 20, a: 5 },
  { v0: 30, a: 5 },
  { v0: 16, a: 4 },
];

export function ch17TurningPointModel(v = 0) {
  const { v0, a } = pickPreset(CH17_PEAK_PRESETS, v);
  const twoA = 2 * a;
  const tPeak = v0 / twoA;
  const hPeak = v0 * tPeak - a * tPeak * tPeak;
  const tLand = 2 * tPeak;
  const slopeAt1 = v0 - twoA * 1;
  return { v0, a, twoA, tPeak, hPeak, tLand, slopeAt1 };
}

// ===================== CH 18: AREAS UNDER CURVES =====================

// 18.1 Midpoint Riemann sums under y = t on [0, xEnd] & 18.2 signed-area trap
const CH18_BASE_PRESETS = [
  { xEnd: 4, signedSlope: 1, signedCross: 2 },
  { xEnd: 6, signedSlope: 2, signedCross: 2 },
  { xEnd: 2, signedSlope: 1, signedCross: 4 },
];

export function ch18Model(v = 0) {
  const { xEnd, signedSlope, signedCross } = pickPreset(CH18_BASE_PRESETS, v);
  const exactArea = roundClean(0.5 * xEnd * xEnd);
  const riemannMid = n => {
    const dx = xEnd / n;
    let s = 0;
    for (let i = 0; i < n; i++) s += (i + 0.5) * dx * dx;
    return roundClean(s);
  };
  const mid4 = riemannMid(4);
  const mid8 = riemannMid(8);
  const signedEnd = 2 * signedCross;
  const signedIntercept = signedSlope * signedCross;
  const signedPart = roundClean(0.5 * signedCross * signedIntercept);
  const signedNet = roundClean(-signedPart + signedPart);
  const unsignedTotal = roundClean(signedPart + signedPart);
  return {
    xEnd,
    exactArea,
    mid4,
    mid8,
    signedSlope,
    signedCross,
    signedEnd,
    signedIntercept,
    signedPart,
    signedNet,
    unsignedTotal,
  };
}

// 18.2 Definite integral of y = m x from 0 to b (triangle area)
const CH18_DEF_PRESETS = [
  { m: 2, b: 3 },
  { m: 2, b: 4 },
  { m: 3, b: 4 },
];

export function ch18DefiniteModel(v = 0) {
  const { m, b } = pickPreset(CH18_DEF_PRESETS, v);
  const height = m * b;
  const exactArea = roundClean(0.5 * b * height);
  const riemannMid = n => {
    const dx = b / n;
    let s = 0;
    for (let i = 0; i < n; i++) {
      const xm = (i + 0.5) * dx;
      s += m * xm * dx;
    }
    return roundClean(s);
  };
  const nCoarse = b;
  const nFine = b * 2;
  return {
    m,
    b,
    height,
    exactArea,
    nCoarse,
    nFine,
    midCoarse: riemannMid(nCoarse),
    midFine: riemannMid(nFine),
  };
}

// 18.3 Fundamental theorem of calculus: integral of 3x^2 from a to b = b^3 - a^3
const CH18_FTC_PRESETS = [
  { a: 0, b: 2 },
  { a: 1, b: 3 },
  { a: 0, b: 3 },
];

export function ch18FtcModel(v = 0) {
  const { a, b } = pickPreset(CH18_FTC_PRESETS, v);
  const Fa = a ** 3;
  const Fb = b ** 3;
  const exactArea = Fb - Fa;
  const maxY = 3 * b * b;
  return { a, b, Fa, Fb, exactArea, maxY };
}

// ===================== CH 19: VECTORS =====================

// 19.1 Tip-to-tail addition & subtraction direction trap
const CH19_BASE_PRESETS = [
  { a: [3, 1], b: [1, 2] },
  { a: [2, 3], b: [1, 1] },
  { a: [5, 2], b: [3, 4] },
];

export function ch19Model(v = 0) {
  const { a, b } = pickPreset(CH19_BASE_PRESETS, v);
  const sum = [a[0] + b[0], a[1] + b[1]];
  const diff = [a[0] - b[0], a[1] - b[1]];
  const wrongDiff = [b[0] - a[0], b[1] - a[1]];
  const lenSumSq = sum[0] * sum[0] + sum[1] * sum[1];
  const lenSum = roundClean(Math.hypot(sum[0], sum[1]));
  return { a, b, sum, diff, wrongDiff, lenSumSq, lenSum };
}

// 19.2 Magnitude & linear combination k1*a - k2*b
const CH19_MAG_PRESETS = [
  { a: [3, 4], b: [2, -1], k1: 2, k2: 3 },
  { a: [6, 8], b: [1, 2], k1: 2, k2: 3 },
  { a: [4, 3], b: [1, -2], k1: 3, k2: 2 },
];

export function ch19MagnitudeScaleModel(v = 0) {
  const { a, b, k1, k2 } = pickPreset(CH19_MAG_PRESETS, v);
  const magSqA = a[0] * a[0] + a[1] * a[1];
  const magA = roundClean(Math.hypot(a[0], a[1]));
  const scaledA = [k1 * a[0], k1 * a[1]];
  const scaledB = [k2 * b[0], k2 * b[1]];
  const comb = [scaledA[0] - scaledB[0], scaledA[1] - scaledB[1]];
  return { a, b, k1, k2, magSqA, magA, scaledA, scaledB, comb };
}

// 19.3 Parallel & collinear vectors AB and BC = k * AB
const CH19_COLLINEAR_PRESETS = [
  { ab: [2, 3], k: 3 },
  { ab: [3, 1], k: 2 },
  { ab: [1, 2], k: 4 },
];

export function ch19CollinearModel(v = 0) {
  const { ab, k } = pickPreset(CH19_COLLINEAR_PRESETS, v);
  const bc = [k * ab[0], k * ab[1]];
  const ac = [ab[0] + bc[0], ab[1] + bc[1]];
  return { ab, k, bc, ac };
}

// 19.4 Dot product & angle test
const CH19_DOT_PRESETS = [
  { u: [2, 5], w: [4, -1] },
  { u: [2, 4], w: [4, -2] },
  { u: [-2, 3], w: [4, 1] },
];

export function ch19DotProductModel(v = 0) {
  const { u, w } = pickPreset(CH19_DOT_PRESETS, v);
  const px = u[0] * w[0];
  const py = u[1] * w[1];
  const dot = px + py;
  const angleKind = dot > 0 ? 'acute' : (dot === 0 ? 'right' : 'obtuse');
  const angleTag = dot > 0 ? '< 90°' : (dot === 0 ? '90°' : '> 90°');
  return { u, w, px, py, dot, angleKind, angleTag };
}

// ===================== CH 20: MATRICES =====================

// 20.3 Determinant area stretch & 20.2 Rotate-vs-Flip non-commutativity trap
const CH20_BASE_PRESETS = [
  { A: [[2, 1], [0, 3]], p: [2, 1] },
  { A: [[3, 1], [1, 2]], p: [3, 1] },
  { A: [[3, 1], [0, 3]], p: [1, 2] },
];

export function ch20Model(v = 0) {
  const { A, p } = pickPreset(CH20_BASE_PRESETS, v);
  const detA = A[0][0] * A[1][1] - A[0][1] * A[1][0];
  // R = 90° CCW rotation [[0, -1], [1, 0]], F = x-axis flip [[1, 0], [0, -1]]
  const rotP = [-p[1], p[0]];
  const RthenF = [-p[1], -p[0]];
  const flipP = [p[0], -p[1]];
  const FthenR = [p[1], p[0]];
  return { A, detA, p, rotP, RthenF, flipP, FthenR };
}

// 20.1 Basis columns scaling matrix [[sx, 0], [0, sy]] on point p
const CH20_BASIS_PRESETS = [
  { sx: 2, sy: 3, p: [4, 5] },
  { sx: 3, sy: 2, p: [2, 4] },
  { sx: 2, sy: 4, p: [3, 2] },
];

export function ch20BasisColumnsModel(v = 0) {
  const { sx, sy, p } = pickPreset(CH20_BASIS_PRESETS, v);
  const M = [[sx, 0], [0, sy]];
  const col1 = [sx, 0];
  const col2 = [0, sy];
  const out = [sx * p[0], sy * p[1]];
  return { sx, sy, M, col1, col2, p, out };
}

// 20.2 Matrix composition A * B applied column by column
const CH20_COMPOSE_PRESETS = [
  { A: [[1, 2], [0, 1]], B: [[2, 0], [1, 3]] },
  { A: [[2, 1], [0, 1]], B: [[1, 2], [1, 1]] },
  { A: [[1, 1], [0, 2]], B: [[2, 1], [1, 2]] },
];

function matVec(M, vec) {
  return [
    M[0][0] * vec[0] + M[0][1] * vec[1],
    M[1][0] * vec[0] + M[1][1] * vec[1],
  ];
}

export function ch20ComposeModel(v = 0) {
  const { A, B } = pickPreset(CH20_COMPOSE_PRESETS, v);
  const bCol1 = [B[0][0], B[1][0]];
  const bCol2 = [B[0][1], B[1][1]];
  const abCol1 = matVec(A, bCol1);
  const abCol2 = matVec(A, bCol2);
  const AB = [
    [abCol1[0], abCol2[0]],
    [abCol1[1], abCol2[1]],
  ];
  return { A, B, bCol1, bCol2, abCol1, abCol2, AB };
}

// 20.4 Eigenvectors & eigenvalues of symmetric [[a, b], [b, a]]
const CH20_EIGEN_PRESETS = [
  { a: 2, b: 1 },
  { a: 3, b: 1 },
  { a: 1, b: 2 },
];

export function ch20EigenModel(v = 0) {
  const { a, b } = pickPreset(CH20_EIGEN_PRESETS, v);
  const A = [[a, b], [b, a]];
  const vec = [1, -1];
  const Av = matVec(A, vec);
  const lambda1 = a - b;
  const w = [1, 1];
  const Aw = matVec(A, w);
  const lambda2 = a + b;
  return { a, b, A, vec, Av, lambda1, w, Aw, lambda2 };
}
