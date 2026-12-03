// examples/chemistry/boards/model.js — Pure Chemistry calculation helpers for all 40 worked-example & misconception boards.
// Zero DOM, zero Three.js: deterministic stoichiometry, enthalpy, pH, gas-law, and atomic-accounting functions.

export const roundClean = (n, dp = 2) => {
  const f = 10 ** dp;
  const r = Math.round(Number(n) * f) / f;
  return Object.is(r, -0) ? 0 : r;
};

export const fmtChem = (n, dp = 2) => {
  const r = roundClean(n, dp);
  return r < 0 ? `−${Math.abs(r)}` : String(r);
};

// Ch 0: Nanometres to metres
export function nmToMetres(nm) {
  return { nm, metresExp: `${roundClean(nm * 10, 2)} × 10⁻¹⁰ m`, exactM: nm * 1e-9 };
}

// Ch 1: Ion accounting (Z, A, q -> protons, neutrons, electrons)
export function ionAccounting(Z, A, charge) {
  const protons = Z;
  const neutrons = A - Z;
  const electrons = Z - charge;
  return { Z, A, charge, protons, neutrons, electrons };
}

// Ch 1: Isotope weighted mean (e.g. 75% Cl-35, 25% Cl-37 -> 35.5)
export function isotopeWeightedMean(m1, pct1, m2, pct2) {
  const ar = roundClean((m1 * pct1 + m2 * pct2) / 100, 2);
  return { m1, pct1, m2, pct2, ar };
}

// Ch 2: Neutral ionic formula ratio (lcm of |q+| and |q-|)
export function ionicRatio(qPos, qNeg) {
  const gcd = (a, b) => (b === 0 ? a : gcd(b, a % b));
  const g = gcd(qPos, qNeg);
  const nPos = qNeg / g;
  const nNeg = qPos / g;
  return { qPos, qNeg, nPos, nNeg, totalPos: nPos * qPos, totalNeg: nNeg * qNeg };
}

// Ch 3: Boyle's law P1 * V1 = P2 * V2
export function boyleLaw(P1, V1, V2) {
  const pv = roundClean(P1 * V1, 2);
  const P2 = roundClean(pv / V2, 2);
  return { P1, V1, V2, pv, P2 };
}

// Ch 5: Bond enthalpy ΔH = sum(E_break) - sum(E_make)
export function bondEnthalpy(eBreak, eMake) {
  const deltaH = roundClean(eBreak - eMake, 0);
  return { eBreak, eMake, deltaH, isExothermic: deltaH < 0 };
}

// Ch 6: Mole bridge n = m / M, then product mass = n * ratio * M_prod
export function moleBridge(massG, molarMassG, moleRatio, prodMolarMassG) {
  const molesIn = roundClean(massG / molarMassG, 2);
  const molesOut = roundClean(molesIn * moleRatio, 2);
  const massOutG = roundClean(molesOut * prodMolarMassG, 2);
  return { massG, molarMassG, moleRatio, prodMolarMassG, molesIn, molesOut, massOutG };
}

// Ch 6: Concentration C = n / V (V in dm^3)
export function concentrationCalc(moles, volCm3) {
  const volDm3 = roundClean(volCm3 / 1000, 3);
  const conc = roundClean(moles / volDm3, 2);
  return { moles, volCm3, volDm3, conc };
}

// Ch 7: Titration neutralization C1 * V1 = C2 * V2 (1:1 HCl + NaOH)
export function titrationOneToOne(cAcid, vAcidCm3, vBaseCm3) {
  const moles = roundClean(cAcid * (vAcidCm3 / 1000), 4);
  const cBase = roundClean((cAcid * vAcidCm3) / vBaseCm3, 3);
  return { cAcid, vAcidCm3, vBaseCm3, moles, cBase };
}

// Ch 7: pH tenfold ratio 10^(phHigh - phLow)
export function phConcentrationRatio(phLow, phHigh) {
  const diff = roundClean(phHigh - phLow, 2);
  const factor = roundClean(10 ** diff, 1);
  return { phLow, phHigh, diff, factor };
}

// Ch 11: Carbon to CO2 mass ratio (44 / 12)
export function carbonToCO2(carbonKg) {
  const co2Kg = roundClean(carbonKg * (44 / 12), 2);
  const oxygenKg = roundClean(co2Kg - carbonKg, 2);
  return { carbonKg, oxygenKg, co2Kg };
}
