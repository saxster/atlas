// Pure mathematical model for Chapter 1 worked-example boards (zero DOM, zero drawing).
// Every number displayed in the diagram or derivation reads from this module and is checked in checks.mjs.

export function gcd(a, b) {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return Math.max(1, x);
}

export function lcm(a, b) {
  const A = Math.abs(Math.round(a));
  const B = Math.abs(Math.round(b));
  if (A === 0 || B === 0) return 0;
  return (A / gcd(A, B)) * B;
}

export function isPrime(n) {
  const k = Math.round(n);
  if (k < 2) return false;
  for (let d = 2; d * d <= k; d++) {
    if (k % d === 0) return false;
  }
  return true;
}

export function primeFactors(n) {
  let rem = Math.abs(Math.round(n));
  const out = [];
  let d = 2;
  while (d * d <= rem) {
    while (rem % d === 0) {
      out.push(d);
      rem = Math.floor(rem / d);
    }
    d++;
  }
  if (rem > 1) out.push(rem);
  return out;
}

/**
 * Pure model for Ch 1.1 worked example: work out (a) × (b) ÷ (c),
 * separating size from about-turns, plus the tempting addition trap (trapStart + trapDelta).
 */
export function directedExampleModel({ a = -4, b = 6, c = -3, trapStart = -3, trapDelta = -4 } = {}) {
  const magA = Math.abs(a);
  const magB = Math.abs(b);
  const magC = Math.abs(c);
  const magProduct = magA * magB;
  const magFinal = magProduct / magC;
  const negativeCount = [a, b, c].filter(v => v < 0).length;
  const totalTurnDeg = negativeCount * 180;
  const finalSign = negativeCount % 2 === 0 ? 1 : -1;
  const result = finalSign * magFinal;
  const trapResult = trapStart + trapDelta;
  return {
    a, b, c,
    magA, magB, magC,
    magProduct,
    magFinal,
    negativeCount,
    totalTurnDeg,
    finalSign,
    result,
    trapStart,
    trapDelta,
    trapResult,
  };
}

/**
 * Pure factor-tree model splitting `n` by its smallest prime factor at each stage.
 */
export function factorTreeModel(n = 84) {
  const start = Math.max(2, Math.round(n));
  const splits = [];
  let current = start;
  while (!isPrime(current)) {
    let p = 2;
    while (current % p !== 0) p++;
    const quotient = current / p;
    splits.push({
      parent: current,
      left: p,
      right: quotient,
      leftPrime: isPrime(p),
      rightPrime: isPrime(quotient),
    });
    current = quotient;
  }
  const leaves = primeFactors(start);
  const productCheck = leaves.reduce((acc, v) => acc * v, 1);
  return {
    n: start,
    splits,
    leaves,
    productCheck,
    groupedCheck: splits.length >= 2 ? { a: splits[0].left * splits[1].left, b: splits[1].right } : null,
  };
}

export function hcfLcmPair(a = 12, b = 20) {
  const hcf = gcd(a, b);
  const l = lcm(a, b);
  return {
    a, b,
    factorsA: primeFactors(a),
    factorsB: primeFactors(b),
    hcf,
    lcm: l,
    product: a * b,
    hcfTimesLcm: hcf * l,
  };
}
