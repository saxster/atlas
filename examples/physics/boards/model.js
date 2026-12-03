// examples/physics/boards/model.js — Pure Physics calculation helpers for all 44 worked-example & misconception boards.
// Zero DOM, zero Three.js: deterministic exact/cleanly rounded calculations verified independently by checks.mjs.

export const roundClean = (n, dp = 2) => {
  const f = 10 ** dp;
  const r = Math.round(Number(n) * f) / f;
  return Object.is(r, -0) ? 0 : r;
};

export const fmtPhys = (n, dp = 2) => {
  const r = roundClean(n, dp);
  return r < 0 ? `−${Math.abs(r)}` : String(r);
};

// Ch 0: Eratosthenes Earth circumference from arc distance d (km) and shadow angle theta (deg)
export function eratosthenesCircumference(arcKm, angleDeg) {
  const fractionOfCircle = 360 / angleDeg;
  const circumferenceKm = roundClean(arcKm * fractionOfCircle, 0);
  return { arcKm, angleDeg, fractionOfCircle: roundClean(fractionOfCircle, 2), circumferenceKm };
}

// Ch 1: Constant acceleration on v–t graph (u0 -> v1 in dt s)
export function vtKinematics(u0, v1, dt) {
  const dv = roundClean(v1 - u0, 2);
  const a = roundClean(dv / dt, 2);
  const dist = roundClean(0.5 * (u0 + v1) * dt, 2);
  return { u0, v1, dt, dv, a, dist };
}

// Ch 3: Newton's second law (driving force - drag = F_net, a = F_net / m)
export function newtonSecondLaw(driveN, dragN, massKg) {
  const netN = roundClean(driveN - dragN, 2);
  const accel = roundClean(netN / massKg, 2);
  return { driveN, dragN, massKg, netN, accel };
}

// Ch 3: Recoil momentum conservation (m1 * v1 = m2 * v2)
export function recoilSpeed(mExhaust, vExhaust, mRocket) {
  const p = roundClean(mExhaust * vExhaust, 2);
  const vRocket = roundClean(p / mRocket, 2);
  return { mExhaust, vExhaust, mRocket, p, vRocket };
}

// Ch 5: Inverse-square gravity scaling (g at distance factor k * R)
export function inverseSquareGravity(g0, factor) {
  const divisor = factor * factor;
  const gNew = roundClean(g0 / divisor, 2);
  return { g0, factor, divisor, gNew };
}

// Ch 6: Hydrostatic pressure P = rho * g * h
export function hydrostaticPressure(rho, g, depthM) {
  const pascals = roundClean(rho * g * depthM, 0);
  const kPa = roundClean(pascals / 1000, 1);
  return { rho, g, depthM, pascals, kPa };
}

// Ch 7: Kinetic energy E_k = 1/2 m v^2
export function kineticEnergy(massKg, speedMs) {
  const vSq = roundClean(speedMs * speedMs, 2);
  const keJ = roundClean(0.5 * massKg * vSq, 2);
  const doubleSpeedKeJ = roundClean(0.5 * massKg * (2 * speedMs) ** 2, 2);
  return { massKg, speedMs, vSq, keJ, doubleSpeedKeJ, ratio: roundClean(doubleSpeedKeJ / keJ, 2) };
}

// Ch 9: Wave equation v = f * lambda & echo distance d = v * t / 2
export function waveEquation(freqHz, lambdaM) {
  const speedMs = roundClean(freqHz * lambdaM, 2);
  return { freqHz, lambdaM, speedMs };
}

// Ch 12: Ohm's law V = I * R
export function ohmsLaw(voltageV, resistanceOhm) {
  const currentA = roundClean(voltageV / resistanceOhm, 2);
  const powerW = roundClean(voltageV * currentA, 2);
  return { voltageV, resistanceOhm, currentA, powerW };
}

// Ch 15: Radioactive half-life decay N(k) = N0 / 2^k
export function halfLifeDecay(initialCount, halfLives) {
  const remaining = roundClean(initialCount / (2 ** halfLives), 2);
  const series = [];
  for (let k = 0; k <= halfLives; k++) {
    series.push({ k, value: roundClean(initialCount / (2 ** k), 2) });
  }
  return { initialCount, halfLives, remaining, series };
}
