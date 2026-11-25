// Pure RC charging model + @export-style paramSchema for the minimal `story` grammar.
// Zero DOM, zero Three.js.
import { defineParamSchema, validateParams } from '@saxster/atlas/motion.js';

export const PARAM_SCHEMA = defineParamSchema({
  V: { value: 6, min: 1, max: 12, step: 0.5, unit: ' V', label: 'Source V', group: 'Circuit' },
  R: { value: 2, min: 0.5, max: 10, step: 0.5, unit: ' kΩ', label: 'Resistor R', group: 'Circuit' },
  C: { value: 2, min: 0.5, max: 10, step: 0.5, unit: ' mF', label: 'Capacitor C', group: 'Circuit' },
});

export function tauSeconds(params = {}) {
  const v = validateParams(PARAM_SCHEMA, params).values;
  return v.R * v.C; // kOhm * mF = seconds
}

export function rcStateAt(t = 0, params = {}) {
  const v = validateParams(PARAM_SCHEMA, params).values;
  const tau = tauSeconds(v);
  const time = Math.max(0, Number(t) || 0);
  const frac = 1 - Math.exp(-time / tau);
  const vc = v.V * frac;
  const currentMa = ((v.V - vc) / v.R);
  return { ...v, t: time, tau, vc, currentMa, chargePct: frac * 100 };
}
