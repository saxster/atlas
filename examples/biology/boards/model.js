// examples/biology/boards/model.js — Pure deterministic Biology quantitative helpers (zero DOM / Three.js).

export function magnificationFromMm(imageMm, actualUm) {
  const imageUm = imageMm * 1000;
  return { imageUm, M: imageUm / actualUm };
}

export function actualSizeUm(imageMm, M) {
  const imageUm = imageMm * 1000;
  return { imageUm, actualUm: imageUm / M };
}

export function cubeSAV(side) {
  const sa = 6 * side * side;
  const vol = side * side * side;
  return { sa, vol, ratio: sa / vol };
}

export function osmosisPercentChange(initialG, finalG) {
  const delta = finalG - initialG;
  return { delta, pct: (delta / initialG) * 100 };
}

export function atpYield(glucoseMol, aerobic = true) {
  return glucoseMol * (aerobic ? 32 : 2);
}

export function chargaffPercentages(adeninePct) {
  const T = adeninePct;
  const remaining = 100 - (adeninePct + T);
  const C = remaining / 2;
  const G = remaining / 2;
  return { A: adeninePct, T, C, G };
}

export function trophicTransfer(producerKj, steps = 3, efficiency = 0.1) {
  const levels = [producerKj];
  for (let i = 0; i < steps; i++) {
    levels.push(levels[levels.length - 1] * efficiency);
  }
  return levels;
}

export function cardiacOutputLMin(heartRateBpm, strokeVolumeMl) {
  const mlPerMin = heartRateBpm * strokeVolumeMl;
  return { mlPerMin, lPerMin: mlPerMin / 1000 };
}
