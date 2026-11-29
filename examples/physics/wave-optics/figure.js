// Fig. 20 · Wave Optics & Interference Bench (Explorer grammar).
import { chart, samples, moveCursor } from '@saxster/atlas/chart.js';
import { buildWorld } from './world.js';
import * as M from './model.js';

const RANGE = { x0: 400, x1: 700, y0: 0, y1: 0.25, w: 420, h: 164 };

export const FIGURE = {
  no: 20,
  title: 'Wave Optics & Interference Bench',
  question: 'How do thin-film thickness, incidence angle, and birefringent stress sculpt light into color and caustics?',
  bigIdea: 'wave phase difference Δ = 2 n d cos θ_t selectively cancels or reinforces wavelengths across 400–700 nm, while refractive groove geometry concentrates incident wavefronts into bright table caustics.',
  medium: 'pencil-wash',
  mediums: ['paper-ink', 'ciechanow', 'pencil-wash', 'moebius', 'risograph'],
  PAGES: [
    {
      cam: { target: [0, 0.32, 0.05], az: 20, el: 30, dist: 11.6 },
      lit: null,
      fig: 'An optical bench combining Airy soap-film interference, a revolved Fresnel lens with live table caustics, a photoelastic beam, and a wind-swayed silk ribbon.',
    },
  ],
  narrowZoom: 1.2,
  paramSchema: M.PARAM_SCHEMA,
  params: { thicknessNm: 340, angleDeg: 18, stressMPa: 12, focalLength: 1.45 },
  controls: [
    { key: 'thicknessNm', label: 'Film thickness d', min: 40, max: 1200, step: 10, fmt: v => `${Math.round(v)} nm` },
    { key: 'angleDeg', label: 'Incidence θ_i', min: 0, max: 70, step: 2, fmt: v => `${Math.round(v)}°` },
    { key: 'stressMPa', label: 'Beam stress Δσ', min: 0, max: 36, step: 1, fmt: v => `${Math.round(v)} MPa` },
    { key: 'focalLength', label: 'Fresnel focal f', min: 1.0, max: 2.3, step: 0.05, fmt: v => `${(+v).toFixed(2)} m` },
  ],
  predict: {
    q: 'If a free soap film drains until its thickness approaches zero (d → 0 nm), what happens to its reflected intensity?',
    choices: [
      'It reflects pure white light equally across all wavelengths',
      'It glows deep violet because short waves reflect strongest',
      'It doubles in brightness due to constructive interference',
      'Destructive interference between front/back reflections turns it black (R → 0)',
    ],
    answer: () => 3,
    why: p => {
      const thin = M.stateAt(0, { ...p, thicknessNm: 10 }).film.meanR;
      const peak = M.stateAt(0, { ...p, thicknessNm: 340 }).film.meanR;
      return `The front air→water reflection suffers a half-wave (π) phase flip while the back water→air reflection does not. As d → 0, optical path difference 2 n d cos θ_t vanishes, so the two beams cancel destructively across the visible band (R = ${(thin * 100).toFixed(2)}% at 10 nm vs ${(peak * 100).toFixed(1)}% at 340 nm).`;
    },
  },
  run: { label: 'Sweep Optics', duration: () => M.DURATION, real: () => M.DURATION },
  buildWorld: (E, p) => {
    const W = buildWorld(E, p);
    return { update: s => W.update(s), labels: W.labels };
  },
  lookKeys: [],
  state: (clock, reduced, p) => M.stateAt(reduced ? 2.2 : Math.min(clock, M.DURATION), p),
  chart: (_state, params) => {
    const key = `wo:${Math.round(params.thicknessNm)}:${Math.round(params.angleDeg)}`;
    const pts = samples(400, 700, 90, nm => M.reflectanceAtWavelength(nm, params));
    const svg = chart({
      ...RANGE,
      id: 'wave-optics-spectrum',
      xlabel: 'wavelength λ (nm)',
      ylabel: 'Airy R(λ)',
      label: 'Two-beam Airy thin-film reflectance spectrum',
      desc: 'Spectral reflectance across 400 to 700 nm showing constructive and destructive interference fringes.',
      series: [{ cls: 'curve blue', fill: true, pts, part: 'film' }],
      marks: [[550, 0, '550 nm']],
      cursors: ['spec550'],
    });
    return {
      key,
      svg,
      update(el, s) {
        const r550 = M.reflectanceAtWavelength(550, { ...s.params, thicknessNm: s.effThicknessNm });
        moveCursor(el, 'spec550', RANGE, 550, Math.min(0.245, r550));
      },
    };
  },
  readout: s => `d ${Math.round(s.effThicknessNm)} nm  R ${(s.film.meanR * 100).toFixed(1)}%\nθ₁ ${s.grating.valid ? ((s.grating.thetaRad * 180) / Math.PI).toFixed(1) + '°' : 'evanescent'}  order ${s.stress.fringeOrder.toFixed(2)}`,
  chips: [
    { label: 'Mean Airy R', value: s => `${(s.film.meanR * 100).toFixed(1)}%` },
    { label: 'Coherence', value: s => s.film.coherence.toFixed(2) },
    { label: 'Plateau angle', value: s => `${s.bubble.junctionAngleDeg.toFixed(1)}°` },
    { label: 'Fringe order', value: s => s.stress.fringeOrder.toFixed(2) },
  ],
  PLATES: {
    film: { text: 'Two touching soap bubbles meet at exactly 120° along a Plateau border; the shared septum sphere curves toward the larger bubble with 1/r_s = 1/r₂ − 1/r₁.' },
    lens: { text: 'Each concentric Fresnel groove matches the local slope of a convex lens while collapsing bulk glass thickness onto a flat stepped substrate and focusing light into table caustics.' },
    stress: { text: 'Mechanical stress splits refractive index along principal directions, delaying one polarization relative to the other so crossed polarizers transmit Michel-Lévy interference colors.' },
    ribbon: { text: 'Deformed vertices and analytic inverse-transpose normals keep the paper-and-ink silhouette outlines locked onto the swaying ribbon.' },
  },
};
