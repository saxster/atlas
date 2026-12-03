// examples/critical-thinking/boards/model.js — Pure calculation helpers for Critical Thinking worked boards.

export function ratePer100k(events, population) {
  return Math.round((events / population) * 100000 * 10) / 10;
}

export function bayesPosteriorPct(prevalencePer1000, sensitivity, falsePositiveRate) {
  const truePos = prevalencePer1000 * sensitivity;
  const falsePos = (1000 - prevalencePer1000) * falsePositiveRate;
  const totalPos = truePos + falsePos;
  return {
    truePos: Math.round(truePos * 10) / 10,
    falsePos: Math.round(falsePos * 10) / 10,
    totalPos: Math.round(totalPos * 10) / 10,
    posteriorPct: Math.round((truePos / totalPos) * 1000) / 10,
  };
}

export function simpsonSummary(mildA, mildB, sevA, sevB) {
  const rate = ([s, n]) => Math.round((s / n) * 1000) / 10;
  const pooledA = rate([mildA[0] + sevA[0], mildA[1] + sevA[1]]);
  const pooledB = rate([mildB[0] + sevB[0], mildB[1] + sevB[1]]);
  return {
    mildA: rate(mildA),
    mildB: rate(mildB),
    sevA: rate(sevA),
    sevB: rate(sevB),
    pooledA,
    pooledB,
  };
}

export function expectedValueOfInfo(probDisaster, disasterLoss, testCost, actionCost) {
  const doNothingLoss = probDisaster * disasterLoss;
  const actAlwaysCost = actionCost;
  const baselineBest = Math.min(doNothingLoss, actAlwaysCost);
  const withInfoCost = testCost + probDisaster * actionCost;
  return {
    baselineBest: Math.round(baselineBest),
    withInfoCost: Math.round(withInfoCost),
    netValue: Math.round(baselineBest - withInfoCost),
  };
}
