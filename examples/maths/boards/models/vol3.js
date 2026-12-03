// Pure mathematical models for Volume III (Ch 8, Ch 9, Ch 10, Ch 11, Ch 12) Byrne mathematical boards.
// Zero DOM, zero drawing — every number shown on any Vol III board is computed here across 3 presets (v = 0, 1, 2).

import { pickPreset } from '../chapters/factory.js';

const padBearing = deg => `${String(Math.round(deg)).padStart(3, '0')}°`;

// ===================== CH 8: ANGLES & PROOF =====================

// Backwards-compatible ch08Model(v = 0) covering parallel Z/C angles and regular polygon turns.
export function ch08Model(v = 0) {
  const p = pickPreset([
    { givenAngle: 65, tiltErr: 8, pentSides: 5, polyName: 'pentagon' },
    { givenAngle: 52, tiltErr: 9, pentSides: 6, polyName: 'hexagon' },
    { givenAngle: 74, tiltErr: 7, pentSides: 8, polyName: 'octagon' },
  ], v);
  const alternate = p.givenAngle;
  const coInterior = 180 - p.givenAngle;
  const tiltedAngle = p.givenAngle + p.tiltErr;
  const pentExt = 360 / p.pentSides;
  const pentInt = 180 - pentExt;
  return {
    givenAngle: p.givenAngle,
    alternate,
    coInterior,
    tiltErr: p.tiltErr,
    tiltedAngle,
    pentSides: p.pentSides,
    polyName: p.polyName,
    pentExt,
    pentInt,
  };
}

// 8.1 Crossing lines: vertically opposite & straight-line supplementary
export function ch08CrossingModel(v = 0) {
  const p = pickPreset([
    { angle: 38 },
    { angle: 54 },
    { angle: 72 },
  ], v);
  const opp = p.angle;
  const adj = 180 - p.angle;
  const total = p.angle + adj + opp + adj;
  return { angle: p.angle, opp, adj, total };
}

// 8.2 Transversal across parallel lines: corresponding (F) angles
export function ch08TransversalModel(v = 0) {
  const p = pickPreset([
    { topLeft: 112 },
    { topLeft: 125 },
    { topLeft: 104 },
  ], v);
  const corresponding = p.topLeft;
  const supplementary = 180 - p.topLeft;
  return { topLeft: p.topLeft, corresponding, supplementary };
}

// 8.4 Triangle angle sum = 180°
export function ch08TriangleSumModel(v = 0) {
  const p = pickPreset([
    { a: 47, b: 68 },
    { a: 52, b: 73 },
    { a: 39, b: 84 },
  ], v);
  const sumTwo = p.a + p.b;
  const c = 180 - sumTwo;
  return { a: p.a, b: p.b, sumTwo, c, total: p.a + p.b + c };
}

// 8.5 Exterior angle of a triangle equals sum of remote interiors
export function ch08ExteriorAngleModel(v = 0) {
  const p = pickPreset([
    { a: 35, b: 85 },
    { a: 42, b: 76 },
    { a: 50, b: 65 },
  ], v);
  const ext = p.a + p.b;
  const third = 180 - ext;
  return { a: p.a, b: p.b, ext, third };
}

// 8.7 Midpoint between two coordinates
export function ch08MidpointModel(v = 0) {
  const p = pickPreset([
    { A: [-3, 4], B: [5, -2] },
    { A: [-2, 6], B: [6, 2] },
    { A: [-4, -1], B: [2, 5] },
  ], v);
  const sumX = p.A[0] + p.B[0];
  const sumY = p.A[1] + p.B[1];
  const M = [sumX / 2, sumY / 2];
  return { A: p.A, B: p.B, sumX, sumY, M };
}

// ===================== CH 9: CONSTRUCTIONS, BEARINGS & NETS =====================

// Backwards-compatible ch09Model(v = 0) for bearings & back-bearings
export function ch09Model(v = 0) {
  const p = pickPreset([
    { bearingAB: 65 },
    { bearingAB: 40 },
    { bearingAB: 75 },
  ], v);
  const backBA = p.bearingAB + 180;
  const wrongFromEast = 90 - p.bearingAB;
  return {
    bearingAB: p.bearingAB,
    backBA,
    wrongFromEast,
    bearingStr: padBearing(p.bearingAB),
    backStr: padBearing(backBA),
  };
}

// 9.1 Circle locus at fixed distance from O
export function ch09CircleLocusModel(v = 0) {
  const p = pickPreset([
    { r: 2, insideDist: 1, outsideDist: 3 },
    { r: 4, insideDist: 2, outsideDist: 5 },
    { r: 3, insideDist: 1.5, outsideDist: 4 },
  ], v);
  return { ...p };
}

// 9.2 Perpendicular bisector of AB
export function ch09PerpBisectorModel(v = 0) {
  const p = pickPreset([
    { ab: 8, arcR: 5 },
    { ab: 10, arcR: 6 },
    { ab: 6, arcR: 4 },
  ], v);
  return { ab: p.ab, half: p.ab / 2, arcR: p.arcR };
}

// 9.3 Angle bisector
export function ch09AngleBisectorModel(v = 0) {
  const p = pickPreset([
    { angle: 130, armDist: 4 },
    { angle: 100, armDist: 3 },
    { angle: 84, armDist: 5 },
  ], v);
  return { angle: p.angle, half: p.angle / 2, armDist: p.armDist };
}

// 9.4 Congruent triangles (SAS)
export function ch09CongruentTriModel(v = 0) {
  const p = pickPreset([
    { ab: 6, angleA: 40, ac: 9 },
    { ab: 5, angleA: 55, ac: 8 },
    { ab: 7, angleA: 45, ac: 10 },
  ], v);
  return { ...p, rule: 'SAS' };
}

// 9.5 Quadrilaterals and diagonals (kite)
export function ch09QuadDiagonalsModel(v = 0) {
  const p = pickPreset([
    { a1: 110, a2: 110, a3: 50 },
    { a1: 105, a2: 105, a3: 70 },
    { a1: 115, a2: 115, a3: 60 },
  ], v);
  const knownSum = p.a1 + p.a2 + p.a3;
  const a4 = 360 - knownSum;
  return { ...p, knownSum, a4 };
}

// 9.7 Flat drawings of a solid (plan, front, side elevations)
export function ch09SolidViewsModel(v = 0) {
  const p = pickPreset([
    { L: 5, W: 3, H: 2 },
    { L: 6, W: 4, H: 3 },
    { L: 7, W: 3, H: 4 },
  ], v);
  return {
    ...p,
    planArea: p.L * p.W,
    frontArea: p.L * p.H,
    sideArea: p.W * p.H,
  };
}

// 9.8 Euler's polyhedron formula V - E + F = 2
export function ch09EulerPolyhedraModel(v = 0) {
  const p = pickPreset([
    { name: 'triangular pyramid', V: 4, E: 6, F: 4, V2: 12, E2: 30, name2: 'icosahedron' },
    { name: 'cube', V: 8, E: 12, F: 6, V2: 6, E2: 12, name2: 'octahedron' },
    { name: 'square pyramid', V: 5, E: 8, F: 5, V2: 20, E2: 30, name2: 'dodecahedron' },
  ], v);
  const eulerCheck = p.V - p.E + p.F;
  const F2 = p.E2 - p.V2 + 2;
  return { ...p, eulerCheck, F2 };
}

// ===================== CH 10: CIRCLES, PRISMS & VOLUME =====================

// Backwards-compatible ch10Model(v = 0) for circle area, diameter trap, and trapezium prism
export function ch10Model(v = 0) {
  const p = pickPreset([
    { r: 5, trapA: 6, trapB: 10, trapH: 4, prismL: 8 },
    { r: 4, trapA: 4, trapB: 8, trapH: 5, prismL: 6 },
    { r: 6, trapA: 5, trapB: 11, trapH: 3, prismL: 10 },
  ], v);
  const d = 2 * p.r;
  const exactPiCoeff = p.r * p.r;
  const wrongPiCoeff = d * d;
  const area = Math.PI * p.r * p.r;
  const wrongArea = Math.PI * d * d;
  const trapRatio = wrongArea / area;
  const trapArea = 0.5 * (p.trapA + p.trapB) * p.trapH;
  const prismVol = trapArea * p.prismL;
  return {
    r: p.r,
    d,
    exactPiCoeff,
    wrongPiCoeff,
    area,
    wrongArea,
    trapRatio,
    trapA: p.trapA,
    trapB: p.trapB,
    trapH: p.trapH,
    prismL: p.prismL,
    trapArea,
    prismVol,
  };
}

// 10.1 Radius & diameter
export function ch10RadiusDiameterModel(v = 0) {
  const p = pickPreset([
    { coinD: 24, tableR: 75 },
    { coinD: 30, tableR: 60 },
    { coinD: 18, tableR: 45 },
  ], v);
  return {
    coinD: p.coinD,
    coinR: p.coinD / 2,
    tableR: p.tableR,
    tableD: p.tableR * 2,
  };
}

// 10.2 Circumference = pi * d
export function ch10CircumferenceModel(v = 0) {
  const p = pickPreset([
    { d: 20 },
    { d: 10 },
    { d: 30 },
  ], v);
  const r = p.d / 2;
  const circApprox = Number((3.14 * p.d).toFixed(1));
  return { d: p.d, r, circApprox };
}

// 10.3 Slanted shapes (trapezium area)
export function ch10SlantedAreaModel(v = 0) {
  const p = pickPreset([
    { a: 5, b: 9, h: 4, slant: 5 },
    { a: 4, b: 10, h: 6, slant: 7 },
    { a: 6, b: 12, h: 5, slant: 6 },
  ], v);
  const sumAB = p.a + p.b;
  const avg = sumAB / 2;
  const area = avg * p.h;
  return { ...p, sumAB, avg, area };
}

// 10.3 Mistake: forgot half / slant vs straight height / missing edges / unit slip
export function ch10ShapeMeasureTrapModel(v = 0) {
  const p = pickPreset([
    { base: 8, height: 5, slant: 6 },
    { base: 10, height: 4, slant: 5 },
    { base: 6, height: 8, slant: 10 },
  ], v);
  const trueArea = 0.5 * p.base * p.height;
  const forgotHalfArea = p.base * p.height;
  const slantArea = 0.5 * p.base * p.slant;
  return { ...p, trueArea, forgotHalfArea, slantArea };
}

// 10.5 Sectors & arcs
export function ch10SectorArcModel(v = 0) {
  const p = pickPreset([
    { r: 10, theta: 90, fracDen: 4, fracWord: '¼' },
    { r: 10, theta: 180, fracDen: 2, fracWord: '½' },
    { r: 6, theta: 60, fracDen: 6, fracWord: '1/6' },
  ], v);
  const fullArea = Number((3.14 * p.r * p.r).toFixed(2));
  const fullCirc = Number((3.14 * 2 * p.r).toFixed(2));
  const sectorArea = Number((fullArea / p.fracDen).toFixed(2));
  const arcLen = Number((fullCirc / p.fracDen).toFixed(2));
  return { ...p, fullArea, fullCirc, sectorArea, arcLen };
}

// 10.7 Surface area of a cube from its net
export function ch10SurfaceAreaModel(v = 0) {
  const p = pickPreset([
    { edge: 3 },
    { edge: 4 },
    { edge: 5 },
  ], v);
  const faceArea = p.edge * p.edge;
  const surfaceArea = 6 * faceArea;
  return { edge: p.edge, faceArea, faces: 6, surfaceArea };
}

// 10.8 Cavalieri's principle (upright vs leaning cylinder)
export function ch10CavalieriModel(v = 0) {
  const p = pickPreset([
    { r: 4, h: 10 },
    { r: 5, h: 8 },
    { r: 3, h: 10 },
  ], v);
  const rSq = p.r * p.r;
  const sliceArea = Number((3.14 * rSq).toFixed(2));
  const vol = Number((sliceArea * p.h).toFixed(1));
  return { ...p, rSq, sliceArea, vol };
}

// ===================== CH 11: MOVING & RESIZING SHAPES =====================

// Backwards-compatible ch11Model(v = 0) for enlargement & area scaling
export function ch11Model(v = 0) {
  const p = pickPreset([
    { w: 3, h: 2, k: 2 },
    { w: 2, h: 2, k: 3 },
    { w: 4, h: 3, k: 2 },
  ], v);
  const area1 = p.w * p.h;
  const w2 = p.w * p.k;
  const h2 = p.h * p.k;
  const area2 = w2 * h2;
  const areaFactor = area2 / area1;
  const wrongArea = area1 * p.k;
  return { w: p.w, h: p.h, k: p.k, area1, w2, h2, area2, areaFactor, wrongArea };
}

// 11.1 Translation of a triangle
export function ch11TranslationModel(v = 0) {
  const p = pickPreset([
    { tri: [[1, 1], [3, 1], [1, 2]], dx: 4, dy: 1 },
    { tri: [[-4, 0], [-2, 0], [-4, 2]], dx: 5, dy: 1 },
    { tri: [[-3, -2], [-1, -2], [-3, 0]], dx: 4, dy: 3 },
  ], v);
  const img = p.tri.map(([x, y]) => [x + p.dx, y + p.dy]);
  return { ...p, img };
}

// 11.2 Column vector slide
export function ch11ColumnVectorModel(v = 0) {
  const p = pickPreset([
    { p: [1, 2], dx: 3, dy: 4 },
    { p: [-2, 1], dx: 5, dy: 2 },
    { p: [2, -1], dx: -4, dy: 3 },
  ], v);
  const q = [p.p[0] + p.dx, p.p[1] + p.dy];
  return { p: p.p, dx: p.dx, dy: p.dy, q };
}

// 11.3 Reflection in the x-axis
export function ch11ReflectionModel(v = 0) {
  const p = pickPreset([
    { pt: [4, 1], tri: [[2, 1], [4, 1], [4, 3]] },
    { pt: [3, 2], tri: [[1, 1], [3, 2], [1, 3]] },
    { pt: [-3, 2], tri: [[-5, 1], [-3, 2], [-5, 3]] },
  ], v);
  const q = [p.pt[0], -p.pt[1]];
  const img = p.tri.map(([x, y]) => [x, -y]);
  return { pt: p.pt, q, tri: p.tri, img };
}

// 11.4 Rotation 90° anticlockwise about (0, 0)
export function ch11RotationModel(v = 0) {
  const p = pickPreset([
    { pt: [4, 1], tri: [[2, 1], [4, 1], [4, 2]] },
    { pt: [3, 2], tri: [[1, 1], [3, 2], [1, 2]] },
    { pt: [3, 1], tri: [[1, 0], [3, 1], [1, 1]] },
  ], v);
  const q = [-p.pt[1], p.pt[0]];
  const img = p.tri.map(([x, y]) => [-y, x]);
  return { pt: p.pt, q, tri: p.tri, img, deg: 90 };
}

// 11.5 Lines of symmetry & rotational symmetry
export function ch11SymmetryModel(v = 0) {
  const p = pickPreset([
    { name: 'rectangle', lines: 2, rotOrder: 2, turnDeg: 180 },
    { name: 'equilateral triangle', lines: 3, rotOrder: 3, turnDeg: 120 },
    { name: 'square', lines: 4, rotOrder: 4, turnDeg: 90 },
  ], v);
  return { ...p };
}

// 11.6 Enlargement from a centre
export function ch11EnlargeCentreModel(v = 0) {
  const p = pickPreset([
    { pt: [3, 3], c: [0, 0], k: 2 },
    { pt: [2, 1], c: [0, 0], k: 3 },
    { pt: [2, 2], c: [0, 0], k: 2 },
  ], v);
  const q = [p.c[0] + p.k * (p.pt[0] - p.c[0]), p.c[1] + p.k * (p.pt[1] - p.c[1])];
  const qHalf = [Number((p.pt[0] * 0.5).toFixed(1)), Number((p.pt[1] * 0.5).toFixed(1))];
  return { ...p, q, qHalf };
}

// 11.6 Mistake: centre ignored when enlarging from C != (0,0)
export function ch11TransformTrapModel(v = 0) {
  const p = pickPreset([
    { c: [1, 1], pt: [3, 2], k: 2 },
    { c: [1, 0], pt: [3, 2], k: 2 },
    { c: [2, 1], pt: [4, 2], k: 2 },
  ], v);
  const step = [p.pt[0] - p.c[0], p.pt[1] - p.c[1]];
  const scaled = [step[0] * p.k, step[1] * p.k];
  const trueQ = [p.c[0] + scaled[0], p.c[1] + scaled[1]];
  const wrongQ = [p.pt[0] * p.k, p.pt[1] * p.k];
  return { ...p, step, scaled, trueQ, wrongQ };
}

// 11.7 Similar shapes
export function ch11SimilarShapesModel(v = 0) {
  const p = pickPreset([
    { s1: [4, 6, 8], k: 1.5 },
    { s1: [3, 4, 5], k: 2.5 },
    { s1: [2, 5, 6], k: 2 },
  ], v);
  const s2 = p.s1.map(x => Number((x * p.k).toFixed(1)));
  return { s1: p.s1, k: p.k, s2 };
}

// ===================== CH 12: PYTHAGORAS & TRIGONOMETRY =====================

// Backwards-compatible ch12Model(v = 0) for Pythagoras, short-side trap, and unit circle
export function ch12Model(v = 0) {
  const p = pickPreset([
    { a: 3, b: 4, hyp: 10, leg: 6, deg: 30 },
    { a: 5, b: 12, hyp: 13, leg: 5, deg: 60 },
    { a: 6, b: 8, hyp: 15, leg: 9, deg: 45 },
  ], v);
  const c = Math.hypot(p.a, p.b);
  const aSq = p.a * p.a;
  const bSq = p.b * p.b;
  const cSq = c * c;
  const hypSq = p.hyp * p.hyp;
  const legSq = p.leg * p.leg;
  const diffSq = hypSq - legSq;
  const sumSq = hypSq + legSq;
  const trueLeg = Math.sqrt(diffSq);
  const wrongLeg = Math.sqrt(sumSq);
  const sinVal = Math.sin((p.deg * Math.PI) / 180);
  const cosVal = Math.cos((p.deg * Math.PI) / 180);
  return {
    a: p.a,
    b: p.b,
    c,
    aSq,
    bSq,
    cSq,
    hyp: p.hyp,
    leg: p.leg,
    hypSq,
    legSq,
    diffSq,
    sumSq,
    trueLeg,
    wrongLeg,
    deg: p.deg,
    sinVal,
    cosVal,
    sin30: sinVal,
    cos30: cosVal,
  };
}

// 12.1 Spotting the hypotenuse (longest side across from right angle)
export function ch12HypotenuseModel(v = 0) {
  const p = pickPreset([
    { s1: 6, s2: 8, hyp: 10 },
    { s1: 5, s2: 12, hyp: 13 },
    { s1: 9, s2: 12, hyp: 15 },
  ], v);
  return { ...p };
}

// 12.3 Tangent ratio of a ramp: tan theta = opp / adj
export function ch12TrigRampModel(v = 0) {
  const p = pickPreset([
    { opp: 2, adj: 5 },
    { opp: 3, adj: 4 },
    { opp: 3, adj: 6 },
  ], v);
  const tanVal = Number((p.opp / p.adj).toFixed(2));
  const wrongTan = Number((p.adj / p.opp).toFixed(2));
  const deg = Number(((Math.atan(p.opp / p.adj) * 180) / Math.PI).toFixed(1));
  return { opp: p.opp, adj: p.adj, tanVal, wrongTan, deg };
}

// 12.4 Sine and cosine on a ladder
export function ch12TrigLadderModel(v = 0) {
  const p = pickPreset([
    { hyp: 6, deg: 30 },
    { hyp: 8, deg: 30 },
    { hyp: 10, deg: 60 },
  ], v);
  const sinVal = Number(Math.sin((p.deg * Math.PI) / 180).toFixed(2));
  const cosVal = Number(Math.cos((p.deg * Math.PI) / 180).toFixed(2));
  const height = Number((p.hyp * sinVal).toFixed(1));
  const reach = Number((p.hyp * cosVal).toFixed(1));
  return { ...p, sinVal, cosVal, height, reach };
}

// 12.6 Radians from arc = radius
export function ch12RadiansModel(v = 0) {
  const p = pickPreset([
    { deg: 90, den: 2, piFrac: 'π ÷ 2', radApprox: 1.57 },
    { deg: 60, den: 3, piFrac: 'π ÷ 3', radApprox: 1.05 },
    { deg: 45, den: 4, piFrac: 'π ÷ 4', radApprox: 0.79 },
  ], v);
  return { ...p, halfDeg: 180 };
}

// 12.7 Sine rule in a non-right triangle
export function ch12SineRuleModel(v = 0) {
  const p = pickPreset([
    { a: 6, sinA: 0.5, sinB: 0.8 },
    { a: 8, sinA: 0.5, sinB: 0.75 },
    { a: 10, sinA: 0.5, sinB: 0.6 },
  ], v);
  const ratio = Number((p.a / p.sinA).toFixed(1));
  const b = Number((ratio * p.sinB).toFixed(1));
  return { ...p, ratio, b };
}

// 12.8 Cosine rule: Pythagoras with a correction
export function ch12CosineRuleModel(v = 0) {
  const p = pickPreset([
    { a: 3, b: 5, degC: 60, cosC: 0.5 },
    { a: 4, b: 7, degC: 60, cosC: 0.5 },
    { a: 5, b: 8, degC: 60, cosC: 0.5 },
  ], v);
  const aSq = p.a * p.a;
  const bSq = p.b * p.b;
  const corr = Number((2 * p.a * p.b * p.cosC).toFixed(1));
  const cSq = Number((aSq + bSq - corr).toFixed(1));
  const c = Number(Math.sqrt(cSq).toFixed(2));
  return { ...p, aSq, bSq, corr, cSq, c };
}
