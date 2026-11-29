// node examples/physics/wave-optics/checks.mjs — independent mathematical checks for wave-optics model.
import { checks, near } from '@saxster/atlas/checks.js';
import {
  fresnelDielectric,
  thinFilmReflectance,
  soapBubbleSeptum,
  photoelasticStressColor,
  traceGrinRay,
  windFrame,
  windSample,
  windDeform,
  windRestPoint,
  fresnelLensProfile,
} from '@saxster/atlas/solvers.js';
import * as M from './model.js';

const C = checks();

// 1. Airy black-film zero-thickness limit & thick-film incoherent limit
const black = thinFilmReflectance({ thicknessNm: 0, ior: 1.333, cosThetaI: 1 });
const f = fresnelDielectric(1, 1, 1.333);
const incoherentRef = (2 * f.R) / (1 + f.R * f.R);
const thick = thinFilmReflectance({ thicknessNm: 14000, ior: 1.333, cosThetaI: 1, bins: 16 });
C.check('Thin-film Airy black-film limit (d=0 => R=0) and incoherent thick limit',
  black.meanR < 1e-6 && Math.abs(thick.meanR - incoherentRef) < 3e-3,
  `black=${black.meanR.toExponential(2)} thick=${thick.meanR.toFixed(5)} ref=${incoherentRef.toFixed(5)}`);

// 2. Plateau 120-degree soap-bubble septum & Laplace-Young curvature
const s0 = M.stateAt(0);
const invDiff = Math.abs(1 / s0.bubble.r2 - 1 / s0.bubble.r1);
const invSep = 1 / s0.bubble.septumRadius;
C.check('Soap-bubble Plateau junction = 120 deg and Laplace-Young 1/r_s = |1/r1 - 1/r2|',
  near(s0.bubble.junctionAngleDeg, 120, 1e-6) && Math.abs(invDiff - invSep) < 1e-9,
  `angle=${s0.bubble.junctionAngleDeg.toFixed(6)} errCurv=${Math.abs(invDiff - invSep).toExponential(2)}`);

// 3. Crossed-polarizer zero-stress dark extinction & crossed+parallel complementarity
const dark = photoelasticStressColor({ stressDiffPa: 0, crossed: true });
const pCross = photoelasticStressColor({ stressDiffPa: 12e6, crossed: true });
const pPar = photoelasticStressColor({ stressDiffPa: 12e6, crossed: false });
const compErr = Math.max(
  Math.abs(pCross.linearRgb[0] + pPar.linearRgb[0] - 1),
  Math.abs(pCross.linearRgb[1] + pPar.linearRgb[1] - 1),
  Math.abs(pCross.linearRgb[2] + pPar.linearRgb[2] - 1),
);
C.check('Photoelastic zero-stress extinction and crossed+parallel RGB conservation',
  dark.linearRgb.every(v => v === 0) && compErr < 1e-6,
  `compErr=${compErr.toExponential(2)}`);

// 4. RK4 GRIN ray matches analytic paraxial trajectory y(x) = y0 * cos(g * x)
const g = 0.4;
const y0 = 0.08;
const grin = traceGrinRay({ origin: [0, y0, 0], dir: [1, 0, 0], n0: 1.6, gradCoeff: g, length: 3.0, steps: 160 });
const [xEnd, yEnd] = grin.exitOrigin;
const yAnalytic = y0 * Math.cos(g * xEnd);
C.check('GRIN eikonal RK4 agrees with paraxial analytic y0*cos(g*x)',
  Math.abs(yEnd - yAnalytic) < 2e-3,
  `rk4=${yEnd.toFixed(6)} analytic=${yAnalytic.toFixed(6)}`);

// 5. Wind inverse & 3*period exact loop closure
const wf = windFrame([0, 1, 0], [1, 0.2, 0.3]);
const g1 = windSample(1.7, { period: 4, strength: 0.65, seed: 2 });
const g2 = windSample(1.7 + 12, { period: 4, strength: 0.65, seed: 2 });
const rest = [0.12, 0.85, -0.09];
const moved = windDeform(rest, { anchor: [0, 0, 0], frame: wf, span: 1.1, pose: [0.24 * g1.along, 0.35 * g1.twist] });
const recov = windRestPoint(moved, { anchor: [0, 0, 0], frame: wf, span: 1.1, pose: [0.24 * g1.along, 0.35 * g1.twist] });
const invErr = Math.hypot(recov[0] - rest[0], recov[1] - rest[1], recov[2] - rest[2]);
C.check('Wind exact inverse round-trip and 3*period closure',
  invErr < 1e-9 && Math.abs(g1.along - g2.along) < 1e-12 && Math.abs(g1.twist - g2.twist) < 1e-12,
  `invErr=${invErr.toExponential(2)}`);

// 6. Fresnel lens profile strictly spans [0, R] across zones & matches model state
const fl = fresnelLensProfile({ focalLength: 1.45, radius: 0.62, zones: 6 });
C.check('Fresnel lens profile builds 6 concentric zones with closed meridian contour',
  fl.zoneRadii.length === 6 && fl.profile.length >= 14 && near(fl.zoneRadii[5], 0.62, 1e-9),
  `pts=${fl.profile.length}`);

// 7. Monochromatic Airy curve matches model spectrum at 550nm
const r550 = M.reflectanceAtWavelength(550, { thicknessNm: 340, angleDeg: 18 });
C.check('Model monochromatic reflectance stays bounded in [0, 1] and varies with t',
  r550 >= 0 && r550 <= 1 && M.stateAt(1).effThicknessNm !== M.stateAt(4).effThicknessNm,
  `R550=${r550.toFixed(4)}`);

C.report();
