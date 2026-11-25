import { buildWorld } from './world.js';
import { PARAM_SCHEMA, rcStateAt } from './model.js';
import { COMPILED_STORY } from './story.ink.js';

export const FIGURE = {
  no: 8,
  title: 'Why Does Doubling R Double τ?',
  question: 'Diagnose why changing resistance or capacitance shifts the RC charging curve.',
  bigIdea: 'time constant τ = R·C sets how quickly a capacitor charges: larger R throttles current I = V / R, while larger C holds more charge Q = C·V.',
  story: COMPILED_STORY,
  paramSchema: PARAM_SCHEMA,
  params: { V: 6, R: 2, C: 2 },
  PAGES: [
    { id: 'overview', tab: 'Overview', cam: { target: [0, 0.3, 0], az: 26, el: 22, dist: 12.2 }, lit: 'circuit', fig: 'RC circuit overview' },
    { id: 'resistor', tab: 'Resistor R', cam: { target: [-0.2, 0.3, -0.6], az: -18, el: 20, dist: 9.2 }, lit: 'resistor', fig: 'Resistor current bottleneck' },
    { id: 'capacitor', tab: 'Capacitor C', cam: { target: [1.5, 0.4, 0], az: 38, el: 18, dist: 8.8 }, lit: 'capacitor', fig: 'Capacitor plate charge' },
  ],
  tourChoices: [1, 0, 0],
  moments: {
    lessonId: 'minimal-story-rc',
    topics: ['circuits', 'rc-time-constant'],
    skills: [
      { id: 'rc_tau', title: 'RC time constant', focuses: ['rc_tau'] },
    ],
    focuses: [{ id: 'rc_tau', goals: ['Relate τ = R·C to charging current and capacitance'] }],
  },
  buildWorld: (E, p) => buildWorld(E, p),
  state: (clock, reduced, p) => rcStateAt(reduced ? p.R * p.C : (clock % 12), p),
  readout: s => `τ = ${s.tau.toFixed(1)} s\nVc(t) ${s.vc.toFixed(2)} V   I ${s.currentMa.toFixed(2)} mA`,
  chips: [
    { label: 'Time constant τ', tone: 'ink', value: s => `${s.tau.toFixed(1)} s` },
    { label: 'Resistance R', value: s => `${s.R.toFixed(1)} kΩ` },
    { label: 'Capacitance C', value: s => `${s.C.toFixed(1)} mF` },
    { label: 'Capacitor Vc', value: s => `${s.vc.toFixed(2)} V` },
  ],
  PLATES: {
    circuit: { text: 'The battery maintains 6 V across the loop while current falls exponentially as capacitor voltage Vc climbs.' },
    resistor: { text: 'Higher resistance R limits peak charging current I = V / R, stretching the time needed to fill the capacitor.' },
    capacitor: { text: 'Larger capacitance C stores more charge per volt (Q = C·Vc), requiring more total charge flow to reach 63.2% of source voltage.' },
  },
};
