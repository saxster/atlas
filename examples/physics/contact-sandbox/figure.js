import { buildWorld } from './world.js';
import * as M from './model.js';
import { playKnock } from '@saxster/atlas/sound.js';

let lastKnockT = -1;

export const FIGURE = {
  no: 19,
  title: 'Contact & Impulse Sandbox',
  question: 'How do normal impulses, Coulomb friction, and restitution reshape multi-body collisions?',
  bigIdea: 'every collision resolves in two orthogonal impulses: a non-penetrating normal impulse Jₙ (scaled by restitution e) and a tangential friction impulse clamped to |Jₜ| ≤ μ Jₙ.',
  PAGES: [{ cam: { target: [0, -0.05, 0], az: 0, el: 8, dist: 14.4 }, lit: 'forces', fig: 'Block A slides down the tilted ramp, strikes Ball B and Crate C, and reveals live normal and friction contact arrows.' }],
  narrowZoom: 1.15,
  paramSchema: M.PARAM_SCHEMA,
  params: { restitution: 0.92, friction: 0.35, tilt: 12, v0: 3.2 },
  controls: [
    { key: 'restitution', label: 'Restitution e', min: 0.0, max: 1.0, step: 0.05, fmt: v => v.toFixed(2) },
    { key: 'friction', label: 'Friction μ', min: 0.0, max: 1.0, step: 0.05, fmt: v => v.toFixed(2) },
    { key: 'tilt', label: 'Ramp tilt', min: 0, max: 25, step: 1, fmt: v => `${v}°` },
    { key: 'v0', label: 'Launch speed', min: 1.0, max: 5.0, step: 0.2, fmt: v => `${v.toFixed(1)} m/s` },
  ],
  predict: {
    q: 'If you raise restitution e from 0.1 to 0.95 while keeping mass and launch speed fixed, what happens to the total kinetic energy retained after collision?',
    choices: ['It drops toward zero', 'More kinetic energy is conserved', 'It stays identical', 'Friction reverses gravity'],
    answer: () => 1,
    why: p => {
      const keLow = M.stateAt(1.3, { ...p, restitution: 0.1 }).energy.ke;
      const keHigh = M.stateAt(1.3, { ...p, restitution: 0.95 }).energy.ke;
      return `At t = 1.30 s, elastic restitution e = 0.95 retains <b>${keHigh.toFixed(2)} J</b> of kinetic energy vs <b>${keLow.toFixed(2)} J</b> at e = 0.10: higher e rebounds relative normal velocity instead of dissipating it, while friction stays bounded by |Jₜ| ≤ μ Jₙ.`;
    },
  },
  run: { label: 'Simulate', duration: () => M.DURATION, real: () => M.DURATION },
  buildWorld: (E, p) => {
    lastKnockT = -1;
    const W = buildWorld(E, p);
    return { update: s => W.update(s), labels: W.labels };
  },
  lookKeys: [],
  state: (clock, reduced, p) => {
    const t = reduced ? 0.90 : Math.min(clock, M.DURATION);
    return M.stateAt(t, p);
  },
  sonify(ctx, state) {
    if (!state || state.t < lastKnockT) lastKnockT = -1;
    const dynHit = state.contacts?.find(c => c.a !== 'floor' && c.b !== 'floor');
    if (dynHit && state.t - lastKnockT > 0.14 && dynHit.normalImpulse > 0.4) {
      lastKnockT = state.t;
      playKnock(ctx, { velocity: Math.min(1.5, dynHit.normalImpulse * 0.28), minV: 0.15 });
    }
  },
  chart: (state, params) => {
    const pts = M.energySeries(params, 28);
    const maxKe = Math.max(12, ...pts.map(p => p.ke));
    return {
      title: 'System kinetic energy KE(t)',
      x: [0, M.DURATION],
      y: [0, Math.ceil(maxKe)],
      line: pts.map(p => [p.t, p.ke]),
      cursor: [state.t, state.energy.ke],
    };
  },
  readout: s => `t ${s.t.toFixed(2)} s\ncontacts ${s.contacts.length}  max Jₙ ${s.maxImpulse.toFixed(2)}`,
  chips: [
    { label: 'Total momentum pₓ', value: s => `${s.momentum.px.toFixed(2)} kg·m/s` },
    { label: 'Kinetic energy', tone: 'ink', value: s => `${s.energy.ke.toFixed(2)} J` },
    { label: 'Active contacts', value: s => String(s.contacts.length) },
    { label: 'Awake bodies', value: s => `${s.activeCount} / 3` },
  ],
  PLATES: {
    bodies: { text: 'Rigid bodies settle into velocity-threshold sleeping when motionless, eliminating jitter in stacked piles while waking immediately on impact.' },
    forces: { text: 'Red arrows show non-penetrating normal impulse Jₙ; dark ink arrows show Coulomb friction impulses clamped inside the friction cone |Jₜ| ≤ μ Jₙ.' },
  },
};
