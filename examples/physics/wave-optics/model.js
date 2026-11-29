// Pure mathematical model for Fig. 20: Wave Optics & Interference Bench.
// Zero DOM, zero Three.js imports: verified independently by node examples/physics/wave-optics/checks.mjs.
import {
  windFrame,
  windSample,
  windDeform,
  fresnelDielectric,
  thinFilmReflectance,
  soapBubbleSeptum,
  diffractionGrating,
  photoelasticStressColor,
  fresnelLensProfile,
} from '@saxster/atlas/solvers.js';
import { clamp01, defineParamSchema } from '@saxster/atlas/motion.js';

export const DURATION = 8.0;

export const PARAM_SCHEMA = defineParamSchema({
  thicknessNm: { default: 340, min: 40, max: 1200, step: 10 },
  angleDeg: { default: 18, min: 0, max: 70, step: 2 },
  stressMPa: { default: 12, min: 0, max: 36, step: 1 },
  focalLength: { default: 1.45, min: 1.0, max: 2.3, step: 0.05 },
});

const RIBBON_FRAME = windFrame([0, 1, 0], [1, 0, 0]);
const FILM_IOR = 1.333;

export function reflectanceAtWavelength(nm, params = {}) {
  const thicknessNm = Math.max(0, Number(params.thicknessNm ?? 340));
  const angleRad = ((Number(params.angleDeg ?? 18)) * Math.PI) / 180;
  const f12 = fresnelDielectric(Math.cos(angleRad), 1.0, FILM_IOR);
  const f23 = fresnelDielectric(f12.cosT, FILM_IOR, 1.0);
  const opd = 2 * FILM_IOR * thicknessNm * f12.cosT;
  const delta = (Math.PI * 2 * opd) / Math.max(200, Number(nm) || 550);
  const cosD = Math.cos(delta);
  const rsNum = f12.rs * f12.rs + f23.rs * f23.rs + 2 * f12.rs * f23.rs * cosD;
  const rsDen = 1 + f12.rs * f12.rs * f23.rs * f23.rs + 2 * f12.rs * f23.rs * cosD;
  const rpNum = f12.rp * f12.rp + f23.rp * f23.rp + 2 * f12.rp * f23.rp * cosD;
  const rpDen = 1 + f12.rp * f12.rp * f23.rp * f23.rp + 2 * f12.rp * f23.rp * cosD;
  return 0.5 * (rsNum / Math.max(1e-8, rsDen) + rpNum / Math.max(1e-8, rpDen));
}

export function stateAt(t = 0, rawParams = {}) {
  const time = Math.max(0, Number(t) || 0);
  const p = {
    thicknessNm: Number(rawParams.thicknessNm ?? 340),
    angleDeg: Number(rawParams.angleDeg ?? 18),
    stressMPa: Number(rawParams.stressMPa ?? 12),
    focalLength: Number(rawParams.focalLength ?? 1.45),
  };
  const scan = clamp01(time / DURATION);
  const effThicknessNm = Math.max(20, p.thicknessNm + 140 * Math.sin(scan * Math.PI));
  const effStressMPa = Math.max(0, p.stressMPa * (0.75 + 0.5 * Math.sin(scan * Math.PI * 1.5)));
  const angleRad = (p.angleDeg * Math.PI) / 180;

  const film = thinFilmReflectance({
    thicknessNm: effThicknessNm,
    ior: FILM_IOR,
    cosThetaI: Math.cos(angleRad),
    bins: 16,
  });

  const r1 = 0.44;
  const r2 = 0.30;
  const dPlateau = Math.sqrt(r1 * r1 + r2 * r2 - r1 * r2);
  const bubble = soapBubbleSeptum({
    c1: [-0.5 * dPlateau, 0, 0],
    r1,
    c2: [0.5 * dPlateau, 0, 0],
    r2,
  });

  const stress = photoelasticStressColor({
    stressDiffPa: effStressMPa * 1e6,
    thicknessM: 0.005,
    stressOpticCoeff: 5e-11,
    crossed: true,
    bins: 16,
  });

  const grating = diffractionGrating({
    pitchNm: 1600,
    order: 1,
    incidenceRad: angleRad,
    wavelengthNm: 550,
  });

  const lens = fresnelLensProfile({
    focalLength: p.focalLength,
    radius: 0.62,
    ior: 1.5,
    zones: 6,
    baseThickness: 0.055,
  });

  const wind = windSample(time, { period: 4, strength: 0.65, seed: 2 });
  const ribbonTip = windDeform([0, 1.1, 0], {
    anchor: [0, 0, 0],
    frame: RIBBON_FRAME,
    span: 1.1,
    pose: [0.22 * 1.1 * wind.along, 0.35 * wind.twist],
  });

  return {
    t: time,
    params: p,
    effThicknessNm,
    effStressMPa,
    angleRad,
    film,
    bubble: {
      r1,
      r2,
      dPlateau,
      ...bubble,
    },
    stress,
    grating,
    lens,
    wind,
    ribbonTip,
  };
}
