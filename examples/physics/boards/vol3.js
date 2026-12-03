// examples/physics/boards/vol3.js — Volume III Physics Boards (Ch 9–11: 10 boards = 6 worked examples + 4 misconception micro-boards).

import { drawBarModel } from '@saxster/atlas/board_diagrams.js';
import { drawWaveDiagram, drawRayBench } from '@saxster/atlas/phys_board_diagrams.js';
import { waveEquation, fmtPhys } from './model.js';

function makeWaveSpeedBoard(idx = 0) {
  const presets = [
    { f: 170, lam: 2.0 },
    { f: 340, lam: 1.0 },
    { f: 680, lam: 0.5 },
  ];
  const p = presets[idx % presets.length];
  const r = waveEquation(p.f, p.lam);
  return {
    id: 'phys09-wave-speed',
    subject: 'physics',
    kind: 'example',
    chapter: 9,
    sectionCode: '9.3',
    kicker: 'Ch 9 · Waves & Sound',
    title: 'Wave speed from frequency and wavelength: v = fλ',
    prompt: `A sound wave vibrates at {given:${p.f} Hz} with wavelength {moves:${p.lam} m}. Find its wave speed in air.`,
    sayBack: 'Wave speed equals how many crests pass per second multiplied by the spacing between crests: v = f × λ.',
    variantCount: presets.length,
    makeVariant: makeWaveSpeedBoard,
    steps: [
      {
        id: 'read',
        label: 'Count crests per second and crest spacing',
        math: `f = {given:${p.f}\\text{ Hz}},  \\lambda = {moves:${p.lam}\\text{ m}}`,
        reason: 'Frequency counts waves per second; wavelength measures metres per wave.',
        caption: `${p.f} crests pass every second, each ${p.lam} metres long.`,
      },
      {
        id: 'mul',
        kind: 'answer',
        label: 'Multiply frequency by wavelength',
        math: `v = f \\lambda = ${p.f} \\times ${p.lam} = {proven:${fmtPhys(r.speedMs)}\\text{ m/s}}`,
        reason: 'Higher frequency in the same air gives proportionally shorter wavelength so speed stays constant.',
        caption: `Multiplying ${p.f} Hz by ${p.lam} m gives ${fmtPhys(r.speedMs)} metres per second.`,
      },
    ],
    renderDiagram(pose) {
      return drawWaveDiagram({
        ariaLabel: 'Sound wave showing wavelength and frequency',
        banner: 'v = f × λ · CONSTANT SPEED IN AIR',
        badges: [
          { text: `f = ${p.f} Hz`, role: 'given' },
          { text: pose.stepIndex >= 1 ? `v = ${fmtPhys(r.speedMs)} m/s` : `λ = ${p.lam} m`, role: pose.stepIndex >= 1 ? 'proven' : 'moves' },
        ],
        cycles: p.lam <= 0.6 ? 4 : (p.lam <= 1.2 ? 3 : 2),
        amplitude: 38,
        traveling: true,
        lambdaLabel: `λ = ${p.lam} m`,
      }, pose);
    },
  };
}

const phys09Doppler = {
  id: 'phys09-doppler',
  subject: 'physics',
  kind: 'example',
  chapter: 9,
  sectionCode: '9.7',
  kicker: 'Ch 9 · Doppler Effect',
  title: 'Why an approaching train whistle sounds higher pitched',
  prompt: 'A horn emits waves while racing rightward toward a platform listener.',
  sayBack: 'A moving source chases its own front crests, squashing wavelength and raising heard frequency, while stretching crests behind.',
  steps: [
    {
      id: 'chase',
      label: 'The moving source catches up with its front crests',
      math: '\\lambda_{\\text{front}} < \\lambda_0  ->  f_{\\text{front}} = \\frac{v}{\\lambda_{\\text{front}}} > {moves:f_0}',
      reason: 'Sound speed in air stays fixed, so shorter spacing means more crests reach your ear each second.',
      caption: 'Compressed front crests arrive faster, raising the pitch you hear.',
    },
    {
      id: 'pass',
      kind: 'answer',
      label: 'Once it passes, stretched crests drop the pitch',
      math: '\\lambda_{\\text{back}} > \\lambda_0  ->  f_{\\text{back}} < {proven:f_0}',
      reason: 'Behind the train, each new crest starts farther back, widening the spacing.',
      caption: 'Wider spacing behind the train means fewer crests per second and a lower pitch.',
    },
  ],
  renderDiagram(pose) {
    return drawWaveDiagram({
      ariaLabel: 'Doppler effect compressed front wavefronts and stretched rear wavefronts',
      banner: 'MOVING SOURCE SQUASHES FRONT λ · STRETCHES REAR λ',
      badges: [{ text: 'Air wave speed v stays fixed', role: 'stays' }],
      mode: 'doppler',
      frontLabel: 'Squashed λ · higher pitch',
      backLabel: 'Stretched λ · lower pitch',
    }, pose);
  },
};

const phys09PendulumMassTrap = {
  id: 'phys09-pendulum-mass-trap',
  subject: 'physics',
  kind: 'mistake',
  chapter: 9,
  sectionCode: '9.1',
  kicker: 'Ch 9 · Watch Out',
  title: 'Why a heavier child does not swing faster',
  ctaLabel: 'See why pendulum mass cancels',
  prompt: 'Two playground swings have the same chain length {stays:2.5 m}, carrying {given:25 kg} and {moves:50 kg}.',
  sayBack: 'Just like free fall, doubling the rider doubles both restoring gravity pull and inertia, so swing period depends only on chain length.',
  steps: [
    {
      id: 'trap',
      kind: 'mistake',
      label: 'Tempting mistake: assuming heavier means faster swing',
      math: '\\text{Double mass}  \\neq  {moves:\\text{faster period}}',
      reason: 'Greater weight pulls harder, yet greater mass resists acceleration equally.',
      caption: 'Doubling mass adds equal inertia, cancelling out the larger gravitational pull.',
    },
    {
      id: 'fix',
      kind: 'answer',
      label: 'Period depends only on length L and gravity g',
      math: 'T = 2\\pi \\sqrt{\\frac{{stays:L}}{g}}  \\text{(mass } m \\text{ drops out)}',
      reason: 'Shorten the chains to swing faster; changing mass keeps period unchanged.',
      caption: 'Both swings complete one back-and-forth cycle in the exact same time.',
    },
  ],
  renderDiagram(pose) {
    return drawBarModel({
      ariaLabel: 'Equal swing period for different rider masses at same chain length',
      banner: 'SAME LENGTH L → SAME PERIOD T',
      badges: [{ text: 'Mass m cancels completely', role: 'proven' }],
      bars: [
        { label: '25 kg · L = 2.5 m', segments: [{ weight: 32, label: 'T = 3.2 s', role: 'given' }] },
        { label: '50 kg · L = 2.5 m', segments: [{ weight: 32, label: 'T = 3.2 s', role: 'proven' }] },
      ],
    }, pose);
  },
};

const phys09WaveWaterTrap = {
  id: 'phys09-wave-water-trap',
  subject: 'physics',
  kind: 'mistake',
  chapter: 9,
  sectionCode: '9.3',
  kicker: 'Ch 9 · Watch Out',
  title: 'Ocean waves carry energy forward, not water',
  ctaLabel: 'Watch the floating cork',
  prompt: 'A wave crest sweeps right across a calm pond past a floating cork.',
  sayBack: 'A wave passes disturbance and energy from neighbour to neighbour while the cork and water only bob up and down in place.',
  steps: [
    {
      id: 'trap',
      kind: 'mistake',
      label: 'Tempting mistake: thinking the water rides with the crest',
      math: '\\text{Crest moves right}  \\neq  {moves:\\text{water moves right}}',
      reason: 'Watch the cork: it stays at the same horizontal mark after each crest passes.',
      caption: 'If deep-water waves carried water, the whole ocean would pile up on the beach.',
    },
    {
      id: 'fix',
      kind: 'answer',
      label: 'Energy travels horizontally; particles oscillate locally',
      math: '\\text{Wave travel} \\perp \\text{cork motion}  ->  {proven:\\text{energy moves, cork stays}}',
      reason: 'Each bit of water hands kinetic energy to the next bit and returns to rest.',
      caption: 'The wave energy races across the pond while the cork bobs up and down in place.',
    },
  ],
  renderDiagram(pose) {
    return drawWaveDiagram({
      ariaLabel: 'Transverse wave with floating cork bobbing vertically in place',
      banner: 'ENERGY TRAVELS RIGHT · CORK BOBS IN PLACE',
      badges: [{ text: 'Transverse oscillation', role: 'proven' }],
      cycles: 2.5,
      amplitude: 38,
      traveling: true,
      corkX: 0.48,
      corkLabel: 'Cork stays at x = 0.48',
    }, pose);
  },
};

const phys10MirrorRay = {
  id: 'phys10-mirror-ray',
  subject: 'physics',
  kind: 'example',
  chapter: 10,
  sectionCode: '10.3',
  kicker: 'Ch 10 · Reflection & Mirrors',
  title: 'Tracing a virtual image behind a flat mirror',
  prompt: 'A candle stands {given:30 cm} in front of a plane mirror. Where does the eye locate the image?',
  sayBack: 'Light bounces off the mirror with equal angles, and the brain traces the reflected rays straight back to a virtual image equally far behind.',
  steps: [
    {
      id: 'reflect',
      label: 'Reflect rays using angle of incidence = angle of reflection',
      math: '{given:\\theta_i} = {moves:\\theta_r}',
      reason: 'Measure both angles from the dashed normal line perpendicular to the mirror.',
      caption: 'Light from the candle bounces into the eye at the exact same angle to the normal.',
    },
    {
      id: 'predict-img',
      kind: 'predict-gate',
      label: 'Predict where the image appears',
      math: 'd_{\\text{object}} = {given:30\\text{ cm}}',
      reason: 'The brain assumes light travelled in a straight line without bending.',
      caption: 'Decide where the virtual image forms.',
      predict: {
        prompt: 'If the candle is 30 cm in front of the mirror, where does its image appear?',
        choices: [
          { id: 'behind', label: '30 cm behind the mirror surface', role: 'proven', isCorrect: true, feedback: 'Spot on: extending the reflected rays straight back meets 30 cm behind the glass.' },
          { id: 'on', label: 'Painted flat right on the glass surface', role: 'moves', isCorrect: false, feedback: 'Trace the diverging rays back: they cross behind the mirror, not on the glass.' },
        ],
      },
    },
    {
      id: 'virtual',
      kind: 'answer',
      label: 'Extend dashed sightlines straight behind the mirror',
      math: 'd_{\\text{image}} = {proven:30\\text{ cm behind mirror (virtual)}}',
      reason: 'No light passes behind the mirror, so the image is virtual.',
      caption: 'The reflected rays seem to come from a candle 30 cm behind the mirror.',
    },
  ],
  renderDiagram(pose) {
    const showVirtual = pose.stepIndex >= 2;
    return drawRayBench({
      ariaLabel: 'Plane mirror reflection and virtual image formation',
      banner: 'EQUAL ANGLES · VIRTUAL IMAGE EQUALLY FAR BEHIND',
      badges: [{ text: showVirtual ? 'Image 30 cm behind' : 'θ_i = θ_r', role: showVirtual ? 'proven' : 'given' }],
      element: 'mirror',
      mirrorX: 220,
      rays: [
        { x1: 110, y1: 154, x2: 220, y2: 114, role: 'given', label: 'Incident', lx: 158, ly: 118 },
        { x1: 220, y1: 114, x2: 110, y2: 80, role: 'moves', label: 'Reflected', lx: 158, ly: 84 },
        ...(showVirtual ? [{ x1: 220, y1: 114, x2: 330, y2: 154, role: 'proven', dashed: true, noArrow: true, label: 'Sightline', lx: 282, ly: 120 }] : []),
      ],
      markers: [
        { x: 110, y: 154, label: 'Candle (30 cm)', role: 'given' },
        ...(showVirtual ? [{ x: 330, y: 154, label: 'Virtual image', role: 'proven', hollow: true }] : []),
      ],
    }, pose);
  },
};

const phys10RefractionCoin = {
  id: 'phys10-refraction-coin',
  subject: 'physics',
  kind: 'example',
  chapter: 10,
  sectionCode: '10.4',
  kicker: 'Ch 10 · Refraction',
  title: 'Why a coin in water looks shallower than it is',
  prompt: 'Light leaves a coin at the bottom of a bowl of water and enters air.',
  sayBack: 'Speeding up in air bends rays away from the normal; tracing those rays straight back makes the coin look shallower.',
  steps: [
    {
      id: 'bend',
      label: 'Light speeds up leaving water, bending away from the normal',
      math: 'v_{\\text{air}} > v_{\\text{water}}  ->  {moves:\\text{bends away from normal}}',
      reason: 'The side of the wavefront entering air first races ahead, pivoting the beam.',
      caption: 'At the water surface, light speeds up and bends away from the vertical normal.',
    },
    {
      id: 'apparent',
      kind: 'answer',
      label: 'Brain projects straight back to a shallower depth',
      math: 'd_{\\text{apparent}} < {proven:d_{\\text{real}}}',
      reason: 'Your eyes follow the tilted air ray straight down into the water.',
      caption: 'Extending the air ray straight back lifts the apparent coin closer to the surface.',
    },
  ],
  renderDiagram(pose) {
    return drawRayBench({
      ariaLabel: 'Refraction of light from coin in water into air',
      banner: 'WATER → AIR · BENDS AWAY FROM NORMAL',
      badges: [{ text: 'Apparent depth < Real depth', role: 'proven' }],
      element: 'interface',
      mirrorX: 220,
      interfaceY: 148,
      topMedium: 'Air (faster)',
      bottomMedium: 'Water (slower)',
      rays: [
        { x1: 150, y1: 230, x2: 220, y2: 148, role: 'given', label: 'In water', lx: 162, ly: 196 },
        { x1: 220, y1: 148, x2: 336, y2: 96, role: 'moves', label: 'Bends away', lx: 294, ly: 102 },
        ...(pose.stepIndex >= 1 ? [{ x1: 220, y1: 148, x2: 150, y2: 180, role: 'proven', dashed: true, noArrow: true }] : []),
      ],
      markers: [
        { x: 150, y: 230, label: 'Real coin', role: 'given', dy: 16 },
        ...(pose.stepIndex >= 1 ? [{ x: 150, y: 180, label: 'Apparent', role: 'proven', hollow: true, dy: -12 }] : []),
      ],
    }, pose);
  },
};

const phys10ExtramissionTrap = {
  id: 'phys10-extramission-trap',
  subject: 'physics',
  kind: 'mistake',
  chapter: 10,
  sectionCode: '10.1',
  kicker: 'Ch 10 · Watch Out',
  title: 'Light enters your eye; nothing leaves your eye',
  ctaLabel: 'Check ray arrow direction',
  prompt: 'Draw a ray diagram showing how you see a red apple under a lamp.',
  sayBack: 'We see non-luminous objects because lamp light reflects off the object and travels into our eyes.',
  steps: [
    {
      id: 'trap',
      kind: 'mistake',
      label: 'Tempting mistake: drawing arrows pointing out of the eye',
      math: '\\text{Eye} \\xrightarrow{\\text{wrong}} \\text{Apple}',
      reason: 'If eyes emitted seeing-beams, you could see an apple inside a pitch-black cupboard.',
      caption: 'Eyes are light detectors, never torches.',
    },
    {
      id: 'fix',
      kind: 'answer',
      label: 'Draw arrows from lamp to apple, then into the eye',
      math: '\\text{Lamp} -> {given:\\text{Apple}} -> {proven:\\text{Eye}}',
      reason: 'Every arrow on a ray diagram shows the path of light energy.',
      caption: 'Lamp light bounces off the apple and enters the pupil.',
    },
  ],
  renderDiagram(pose) {
    return drawRayBench({
      ariaLabel: 'Light traveling from lamp to apple into eye',
      banner: 'ARROWS ALWAYS POINT INTO THE EYE',
      badges: [{ text: 'Source → Object → Eye', role: 'proven' }],
      element: 'eye',
      rays: [
        { x1: 76, y1: 86, x2: 186, y2: 154, role: 'given', label: 'Lamp light', lx: 118, ly: 104 },
        { x1: 186, y1: 154, x2: 314, y2: 154, role: 'proven', label: 'Into eye', lx: 250, ly: 142 },
      ],
      markers: [
        { x: 76, y: 86, label: 'Lamp', role: 'stays', dy: 18 },
        { x: 186, y: 154, label: 'Apple', role: 'moves', dy: 20 },
      ],
    }, pose);
  },
};

const phys11PrismColour = {
  id: 'phys11-prism-colour',
  subject: 'physics',
  kind: 'example',
  chapter: 11,
  sectionCode: '11.1',
  kicker: 'Ch 11 · Dispersion & Colour',
  title: 'Splitting white light and recombining it with a second prism',
  prompt: 'White sunlight hits a glass prism and fans out from red to violet.',
  sayBack: 'White light already contains every wavelength; glass slows violet more than red, separating colours that a second prism recombines.',
  steps: [
    {
      id: 'split',
      label: 'Different wavelengths slow by different amounts in glass',
      math: 'v_{\\text{red}} > v_{\\text{violet}}  ->  {moves:\\text{violet bends more}}',
      reason: 'Shorter-wavelength violet refracts more sharply than longer-wavelength red.',
      caption: 'Glass bends violet light more steeply than red light, fanning out the spectrum.',
    },
    {
      id: 'recombine',
      kind: 'answer',
      label: 'Proving colours were inside sunlight all along',
      math: '\\text{Red} + \\cdots + \\text{Violet} -> {proven:\\text{White light again}}',
      reason: 'Newton passed a single red beam through a second prism and saw no new colours appear.',
      caption: 'Recombining the spectrum restores white light, proving the glass added nothing.',
    },
  ],
  renderDiagram(pose) {
    return drawRayBench({
      ariaLabel: 'Glass prism dispersing white sunlight into red and violet rays',
      banner: 'DISPERSION · DIFFERENT WAVELENGTHS BEND DIFFERENTLY',
      badges: [{ text: 'Violet bends most · Red least', role: 'proven' }],
      element: 'prism',
      rays: [
        { x1: 58, y1: 162, x2: 204, y2: 162, role: 'stays', label: 'White light', lx: 118, ly: 148 },
        { x1: 236, y1: 164, x2: 386, y2: 148, role: 'moves', label: 'Red (less bend)', lx: 332, ly: 136 },
        { x1: 236, y1: 170, x2: 386, y2: 204, role: 'given', label: 'Violet (more bend)', lx: 330, ly: 218 },
      ],
    }, pose);
  },
};

const phys11RayleighSky = {
  id: 'phys11-rayleigh-sky',
  subject: 'physics',
  kind: 'example',
  chapter: 11,
  sectionCode: '11.3',
  kicker: 'Ch 11 · Atmospheric Scattering',
  title: 'One rule explains both blue midday sky and orange sunset',
  prompt: 'Sunlight crosses air molecules: short blue waves scatter strongly while long red waves pass through.',
  sayBack: 'Air scatters short blue light sideways to paint the sky blue; at sunset the extra long path strips blue away, leaving red-orange.',
  steps: [
    {
      id: 'noon',
      label: 'Midday: blue scatters sideways into your eyes',
      math: '\\text{Scattering} \\propto \\frac{1}{\\lambda^4}  ->  {given:\\text{blue scatters } \\sim 10\\times \\text{ more}}',
      reason: 'Looking away from the Sun collects the scattered short-wavelength blue light.',
      caption: 'Short blue waves bounce off air molecules in all directions, filling the sky.',
    },
    {
      id: 'sunset',
      kind: 'answer',
      label: 'Sunset: thick air removes blue, leaving red-orange',
      math: '\\text{Long air path} -> \\text{blue scattered away} -> {moves:\\text{orange-red sun}}',
      reason: 'The low Sun shines through far more atmosphere before reaching your eye.',
      caption: 'Only the unscattered longer red and orange wavelengths survive the long sunset path.',
    },
  ],
  renderDiagram(pose) {
    return drawBarModel({
      ariaLabel: 'Comparing blue vs red atmospheric scattering strength',
      banner: 'RAYLEIGH SCATTERING ∝ 1 / λ⁴',
      badges: [{ text: 'Same rule: blue sky + orange sunset', role: 'proven' }],
      bars: [
        { label: 'Blue (450 nm)', segments: [{ weight: 10, label: 'Strong scatter → sky', role: 'given' }] },
        { label: 'Red (650 nm)', segments: [{ weight: 2, label: 'Passes → sunset', role: 'moves' }] },
      ],
    }, pose);
  },
};

const phys11PrismAddsTrap = {
  id: 'phys11-prism-adds-trap',
  subject: 'physics',
  kind: 'mistake',
  chapter: 11,
  sectionCode: '11.1',
  kicker: 'Ch 11 · Watch Out',
  title: 'A prism separates colours; it never creates them',
  ctaLabel: 'See Newton’s two-prism test',
  prompt: 'Pass only the isolated red ray from Prism 1 into Prism 2.',
  sayBack: 'If glass manufactured colours, Prism 2 would turn pure red into another rainbow; instead pure red stays pure red.',
  steps: [
    {
      id: 'trap',
      kind: 'mistake',
      label: 'Tempting mistake: thinking glass dyes white light',
      math: '\\text{Pure red} + \\text{Prism 2}  \\neq  {moves:\\text{new rainbow}}',
      reason: 'Before Newton, people believed glass polluted pure white light.',
      caption: 'If glass invented colours, a second prism would split pure red into new colours.',
    },
    {
      id: 'fix',
      kind: 'answer',
      label: 'Newton’s crucial experiment: pure red stays red',
      math: '{moves:\\text{Pure red}} -> \\text{Prism 2} -> {proven:\\text{Pure red (only bends)}}',
      reason: 'A prism only sorts wavelengths that were already present.',
      caption: 'Pure red bends slightly and stays pure red, proving sunlight held every colour already.',
    },
  ],
  renderDiagram(pose) {
    return drawRayBench({
      ariaLabel: 'Isolated red ray staying red through a second prism',
      banner: 'NEWTON’S CRUCIAL EXPERIMENT',
      badges: [{ text: 'Pure red stays pure red', role: 'proven' }],
      element: 'prism',
      rays: [
        { x1: 58, y1: 162, x2: 204, y2: 162, role: 'moves', label: 'Pure red in', lx: 118, ly: 148 },
        { x1: 236, y1: 164, x2: 386, y2: 176, role: 'moves', label: 'Still pure red', lx: 326, ly: 154 },
      ],
    }, pose);
  },
};

export const BOARDS = {
  'phys09-wave-speed': makeWaveSpeedBoard(0),
  'phys09-doppler': phys09Doppler,
  'phys09-pendulum-mass-trap': phys09PendulumMassTrap,
  'phys09-wave-water-trap': phys09WaveWaterTrap,
  'phys10-mirror-ray': phys10MirrorRay,
  'phys10-refraction-coin': phys10RefractionCoin,
  'phys10-extramission-trap': phys10ExtramissionTrap,
  'phys11-prism-colour': phys11PrismColour,
  'phys11-rayleigh-sky': phys11RayleighSky,
  'phys11-prism-adds-trap': phys11PrismAddsTrap,
};
