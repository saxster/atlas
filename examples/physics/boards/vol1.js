// examples/physics/boards/vol1.js — Volume I Physics Boards (Ch 0–4: 15 boards = 8 worked examples + 7 misconception micro-boards).

import { drawAngleDiagram, drawNumberLine, drawBarModel, drawBalanceScale } from '@saxster/atlas/board_diagrams.js';
import { drawFreeBody, drawMotionGraph, drawFieldLines } from '@saxster/atlas/phys_board_diagrams.js';
import { eratosthenesCircumference, vtKinematics, newtonSecondLaw, recoilSpeed, fmtPhys } from './model.js';

function makeEratosthenesBoard(idx = 0) {
  const presets = [
    { arc: 800, deg: 7.2, cityA: 'Syene', cityB: 'Alexandria' },
    { arc: 1000, deg: 9, cityA: 'Town A', cityB: 'Town B' },
    { arc: 500, deg: 4.5, cityA: 'South well', cityB: 'North tower' },
  ];
  const p = presets[idx % presets.length];
  const res = eratosthenesCircumference(p.arc, p.deg);
  return {
    id: 'phys00-eratosthenes',
    subject: 'physics',
    kind: 'example',
    chapter: 0,
    sectionCode: '0.4',
    kicker: 'Ch 0 · Scale and Geometry',
    title: 'Measuring Earth from one shadow',
    prompt: `Noon sun shines straight down at ${p.cityA}, and tilts by {given:${p.deg}\\circ} at ${p.cityB}, {given:${p.arc} km} north. Find Earth's circumference.`,
    sayBack: 'A shadow angle equals the central slice of Earth, so multiplying arc distance by 360° ÷ angle gives the whole planet.',
    variantCount: presets.length,
    makeVariant: makeEratosthenesBoard,
    steps: [
      {
        id: 'slice',
        label: 'Match the shadow angle to Earth’s centre',
        math: `{given:\\theta = ${p.deg}\\circ}  ->  \\frac{360\\circ}{${p.deg}\\circ} = {stays:${res.fractionOfCircle}}`,
        reason: 'Parallel sunlight cuts both verticals, so the shadow angle equals the central angle.',
        caption: `A ${p.deg} degree shadow is one ${res.fractionOfCircle}th of a full circle.`,
      },
      {
        id: 'scale',
        label: 'Scale the ground distance round the whole circle',
        math: `{given:${p.arc}\\text{ km}} \\times {stays:${res.fractionOfCircle}} = {proven:${res.circumferenceKm}\\text{ km}}`,
        reason: 'Every equal central angle spans the same ground arc along the meridian.',
        caption: `Multiply ${p.arc} km by ${res.fractionOfCircle} to get ${res.circumferenceKm} km around Earth.`,
        kind: 'answer',
      },
    ],
    renderDiagram(pose) {
      const s = pose.stepIndex;
      return drawAngleDiagram({
        ariaLabel: 'Eratosthenes shadow angle and Earth arc',
        banner: 'PARALLEL SUNLIGHT · EQUAL ALTERNATE ANGLES',
        badges: [
          { text: `Arc = ${p.arc} km`, role: 'given' },
          { text: s >= 1 ? `C = ${res.circumferenceKm} km` : `360° ÷ ${p.deg}° = ${res.fractionOfCircle}`, role: s >= 1 ? 'proven' : 'stays' },
        ],
        lines: [
          { x1: 88, y1: 214, x2: 330, y2: 214, role: 'given' },
          { x1: 88, y1: 214, x2: 318, y2: 112, role: 'moves' },
        ],
        arcs: [
          { cx: 88, cy: 214, r: 62, startDeg: 0, endDeg: 24, label: `${p.deg}°`, role: 'moves' },
        ],
      }, pose);
    },
  };
}

const phys00Powers10 = {
  id: 'phys00-powers10',
  subject: 'physics',
  kind: 'example',
  chapter: 0,
  sectionCode: '0.3',
  kicker: 'Ch 0 · Powers of Ten',
  title: 'From millimetres to kilometres in powers of ten',
  prompt: 'Convert {given:4.5 km} into millimetres using powers of ten.',
  sayBack: 'Each metric prefix shifts the power of ten by 3, so km to mm multiplies by 10^6.',
  steps: [
    {
      id: 'km-m',
      label: 'Step from kilometres to metres',
      math: `{given:4.5\\text{ km}} = 4.5 \\times {moves:10^3}\\text{ m}`,
      reason: 'Kilo means one thousand, or ten to the power three.',
      caption: 'Kilo multiplies by 10 cubed, giving 4500 metres.',
    },
    {
      id: 'm-mm',
      label: 'Step from metres to millimetres',
      math: `4.5 \\times 10^3 \\times {moves:10^3}\\text{ mm} = {proven:4.5 \\times 10^6\\text{ mm}}`,
      reason: 'Each metre holds 1000 millimetres, adding three more to the exponent.',
      caption: 'Multiplying powers of ten adds the exponents: 3 plus 3 gives 10 to the power 6.',
      kind: 'answer',
    },
  ],
  renderDiagram(pose) {
    const s = pose.stepIndex;
    return drawNumberLine({
      ariaLabel: 'Powers of ten exponent line',
      banner: 'METRIC LADDER · ADD EXPONENTS',
      badges: [
        { text: '1 km = 10³ m', role: 'given' },
        { text: s >= 1 ? '4.5 × 10⁶ mm' : '4.5 × 10³ m', role: s >= 1 ? 'proven' : 'moves' },
      ],
      min: 0,
      max: 6,
      ticks: [0, 3, 6],
      highlightTicks: [0, 3, 6],
      provenTick: s >= 1 ? 6 : undefined,
      hops: s === 0
        ? [{ from: 0, to: 3, label: '× 10³ (m)', role: 'moves' }]
        : [
            { from: 0, to: 3, label: '× 10³ (m)', role: 'given' },
            { from: 3, to: 6, label: '× 10³ (mm)', role: 'proven' },
          ],
    }, pose);
  },
};

const phys00ScaleTrap = {
  id: 'phys00-scale-trap',
  subject: 'physics',
  kind: 'mistake',
  chapter: 0,
  sectionCode: '0.3',
  kicker: 'Ch 0 · Watch Out',
  title: 'Why 10× then 10× is 100×, not 20×',
  ctaLabel: 'See why 10× then 10× is 100×',
  prompt: 'A lens magnifies by {given:10\\times} and a second lens magnifies by {given:10\\times}.',
  sayBack: 'Chained scale steps multiply rather than add: 10 times 10 is 100.',
  steps: [
    {
      id: 'trap',
      kind: 'mistake',
      label: 'Tempting mistake: adding the factors',
      math: '{moves:10 + 10 = 20\\times}  \\text{(wrong)}',
      reason: 'Adding treats the second zoom as tacked beside the first rather than zooming into it.',
      caption: 'Adding 10 plus 10 gives 20, which undercounts the second zoom.',
    },
    {
      id: 'fix',
      kind: 'answer',
      label: 'Real rule: multiply chained scale factors',
      math: '{given:10} \\times {given:10} = {proven:100\\times = 10^2}',
      reason: 'Each of the 10 stretched strips gets stretched 10 times again.',
      caption: 'Every one of the 10 enlarged units splits into 10 more, making 100.',
    },
  ],
  renderDiagram(pose) {
    const s = pose.stepIndex;
    return drawBarModel({
      ariaLabel: 'Comparing additive 20 vs multiplicative 100',
      banner: 'CHAINED SCALING MULTIPLIES',
      badges: [{ text: s === 0 ? '10 + 10 = 20 (wrong)' : '10 × 10 = 100 (right)', role: s === 0 ? 'moves' : 'proven' }],
      bars: [
        { label: 'Added (wrong)', segments: [{ weight: 1, label: '10', role: 'moves' }, { weight: 1, label: '10', role: 'moves' }] },
        { label: 'Multiplied', segments: [{ weight: 10, label: '10 × 10 = 100', role: 'proven' }] },
      ],
    }, pose);
  },
};

const phys00PrecisionTrap = {
  id: 'phys00-precision-trap',
  subject: 'physics',
  kind: 'mistake',
  chapter: 0,
  sectionCode: '0.2',
  kicker: 'Ch 0 · Watch Out',
  title: 'Repeating the same reading five times is not accuracy',
  ctaLabel: 'See precision vs accuracy',
  prompt: 'A bathroom scale starts at {moves:+2 kg} when empty and reads {given:42.0 kg} five times.',
  sayBack: 'Tight repeats prove precision, but a zero offset ruins accuracy until you subtract the offset.',
  steps: [
    {
      id: 'trap',
      kind: 'mistake',
      label: 'Tempting mistake: trusting tight repeats',
      math: '42.0, 42.0, 42.0 -> {moves:\\text{precise, not accurate}}',
      reason: 'Every trial shares the same +2 kg zero error.',
      caption: 'Five identical readings show precision, yet every reading is 2 kg too high.',
    },
    {
      id: 'fix',
      kind: 'answer',
      label: 'Subtract the zero offset first',
      math: '{given:42.0\\text{ kg}} - {moves:2.0\\text{ kg}} = {proven:40.0\\text{ kg}}',
      reason: 'Checking the zero mark removes systematic bias before measuring.',
      caption: 'Subtracting the 2 kg zero error recovers the true mass of 40.0 kg.',
    },
  ],
  renderDiagram(pose) {
    const s = pose.stepIndex;
    return drawNumberLine({
      ariaLabel: 'Zero error offset on mass scale',
      banner: 'PRECISE CLUSTER VS TRUE VALUE',
      badges: [
        { text: 'True mass = 40 kg', role: 'proven' },
        { text: s === 0 ? 'Zero error +2 kg' : 'Corrected = 40 kg', role: s === 0 ? 'moves' : 'proven' },
      ],
      min: 38,
      max: 44,
      ticks: [38, 40, 42, 44],
      highlightTicks: [40, 42],
      provenTick: 40,
      movesTick: s === 0 ? 42 : undefined,
      hops: s >= 1 ? [{ from: 42, to: 40, label: '−2 kg zero fix', role: 'proven' }] : [],
    }, pose);
  },
};

function makeVTGraphBoard(idx = 0) {
  const presets = [
    { u0: 0, v1: 12, dt: 4 },
    { u0: 0, v1: 18, dt: 6 },
    { u0: 4, v1: 16, dt: 4 },
  ];
  const p = presets[idx % presets.length];
  const r = vtKinematics(p.u0, p.v1, p.dt);
  return {
    id: 'phys01-vt-graph',
    subject: 'physics',
    kind: 'example',
    chapter: 1,
    sectionCode: '1.3',
    kicker: 'Ch 1 · Speed–Time Graphs',
    title: 'Slope gives acceleration; area gives distance',
    prompt: `A train speeds up uniformly from {given:${p.u0} m/s} to {given:${p.v1} m/s} in {given:${p.dt} s}. Find acceleration and distance.`,
    sayBack: 'On a speed-time graph, steepness is acceleration and the shaded area underneath is distance travelled.',
    variantCount: presets.length,
    makeVariant: makeVTGraphBoard,
    steps: [
      {
        id: 'slope',
        label: 'Read acceleration from the slope',
        math: `a = \\frac{\\Delta v}{\\Delta t} = \\frac{${p.v1} - ${p.u0}}{${p.dt}} = {moves:${fmtPhys(r.a)}\\text{ m/s}^2}`,
        reason: 'Rise divided by run tells how many m/s the speed gains each second.',
        caption: `Speed rises by ${r.dv} m/s across ${p.dt} seconds, so acceleration is ${fmtPhys(r.a)} metres per second squared.`,
      },
      {
        id: 'predict-area',
        kind: 'predict-gate',
        label: 'Predict how to find the distance',
        math: 'd = \\text{area under the } v\\text{–}t\\text{ line}',
        reason: 'Speed is changing steadily, so average speed is halfway between start and finish.',
        caption: 'Before computing, decide which shape under the line gives the distance.',
        predict: {
          prompt: `Why is the distance smaller than ${p.v1} × ${p.dt} = ${p.v1 * p.dt} m?`,
          choices: [
            { id: 'avg', label: 'The train only reached top speed at the end', role: 'proven', isCorrect: true, feedback: 'Exactly: its average speed was halfway between start and finish, matching the area under the line.' },
            { id: 'slope', label: 'Because distance equals the slope of the line', role: 'moves', isCorrect: false, feedback: 'Slope is acceleration (m/s²). Distance is the area (m/s × s = m).' },
          ],
        },
      },
      {
        id: 'area',
        kind: 'answer',
        label: 'Compute the shaded area under the line',
        math: `d = \\frac{${p.u0} + ${p.v1}}{2} \\times ${p.dt} = {proven:${fmtPhys(r.dist)}\\text{ m}}`,
        reason: 'Multiplying metres per second by seconds leaves metres.',
        caption: `The shaded area equals ${fmtPhys(r.dist)} metres.`,
      },
    ],
    renderDiagram(pose) {
      const s = pose.stepIndex;
      return drawMotionGraph({
        ariaLabel: 'Speed-time graph showing slope and shaded area',
        banner: s === 0 ? 'SLOPE = ACCELERATION' : 'SHADED AREA = DISTANCE',
        badges: [
          { text: `a = ${fmtPhys(r.a)} m/s²`, role: 'moves' },
          { text: s >= 2 ? `d = ${fmtPhys(r.dist)} m` : 'Area = distance', role: s >= 2 ? 'proven' : 'given' },
        ],
        xMin: 0,
        xMax: p.dt + 1,
        yMin: 0,
        yMax: p.v1 + 4,
        xTicks: [0, p.dt],
        yTicks: p.u0 > 0 ? [0, p.u0, p.v1] : [0, p.v1],
        xLabel: 't (s)',
        yLabel: 'v (m/s)',
        curves: [{ points: [[0, p.u0], [p.dt, p.v1]], role: 'given', bold: true }],
        slope: s === 0 ? { xA: 0, yA: p.u0, xB: p.dt, yB: p.v1, runLabel: `${p.dt} s`, riseLabel: `+${r.dv} m/s`, role: 'moves' } : null,
        shadeArea: s >= 1 ? { points: [[0, p.u0], [p.dt, p.v1]], role: s >= 2 ? 'proven' : 'given', label: s >= 2 ? `${fmtPhys(r.dist)} m` : 'Area = ?' } : null,
      }, pose);
    },
  };
}

const phys01RelativeTrains = {
  id: 'phys01-relative-trains',
  subject: 'physics',
  kind: 'example',
  chapter: 1,
  sectionCode: '1.2',
  kicker: 'Ch 1 · Relative Motion',
  title: 'Two Western Line trains passing each other',
  prompt: 'Train A moves north at {given:15 m/s}. Train B moves south at {moves:20 m/s}. Find their closing speed.',
  sayBack: 'Opposite directions add speeds; same-direction motion subtracts speeds.',
  steps: [
    {
      id: 'frame',
      label: 'Pick Train A as the reference frame',
      math: 'v_A = {given:+15\\text{ m/s}},  v_B = {moves:-20\\text{ m/s}}',
      reason: 'Sign marks direction: north is positive, south is negative.',
      caption: 'Give north a plus sign and south a minus sign.',
    },
    {
      id: 'subtract',
      kind: 'answer',
      label: 'Subtract signed velocities to get relative speed',
      math: 'v_{\\text{rel}} = 15 - (-20) = {proven:35\\text{ m/s}}',
      reason: 'Each second, the gap between the trains shrinks by 15 m plus 20 m.',
      caption: 'The two trains close the gap at 35 metres every second.',
    },
  ],
  renderDiagram(pose) {
    return drawFreeBody({
      ariaLabel: 'Relative velocity vectors of opposing trains',
      banner: 'OPPOSITE VELOCITIES ADD CLOSING SPEED',
      badges: [{ text: pose.stepIndex >= 1 ? 'Closing = 35 m/s' : 'North + · South −', role: pose.stepIndex >= 1 ? 'proven' : 'given' }],
      bodyLabel: 'Gap',
      surfaceLabel: 'Western Line track',
      forces: [
        { dir: 'right', len: 68, label: 'A: +15 m/s', role: 'given' },
        { dir: 'left', len: 86, label: 'B: −20 m/s', role: 'moves' },
      ],
      resultantLabel: pose.stepIndex >= 1 ? 'Gap shrinks 35 m every second' : 'Compare directions with signs',
      resultantRole: pose.stepIndex >= 1 ? 'proven' : 'stays',
    }, pose);
  },
};

const phys01TopThrowTrap = {
  id: 'phys01-top-throw-trap',
  subject: 'physics',
  kind: 'mistake',
  chapter: 1,
  sectionCode: '1.5',
  kicker: 'Ch 1 · Watch Out',
  title: 'Why acceleration is still 9.8 m/s² at the top of a throw',
  ctaLabel: 'See why a ≠ 0 at the peak',
  prompt: 'A ball is thrown straight up and pauses for an instant at its highest point.',
  sayBack: 'Velocity hits zero at the top, but gravity never switches off, so acceleration stays 9.8 m/s² downward.',
  steps: [
    {
      id: 'trap',
      kind: 'mistake',
      label: 'Tempting mistake: mixing up v = 0 with a = 0',
      math: 'v = 0  \\text{ does NOT mean }  {moves:a = 0}',
      reason: 'If acceleration were zero when v = 0, the ball would hover in mid-air forever.',
      caption: 'Zero speed at the peak does not mean zero acceleration.',
    },
    {
      id: 'fix',
      kind: 'answer',
      label: 'Check the slope of v–t right through v = 0',
      math: 'v: +9.8 -> 0 -> -9.8\\text{ m/s}  ->  {proven:a = -9.8\\text{ m/s}^2}',
      reason: 'The speed-time line crosses zero with an unbroken downward slope.',
      caption: 'Because speed keeps dropping past zero, acceleration stays −9.8 metres per second squared.',
    },
  ],
  renderDiagram(pose) {
    return drawMotionGraph({
      ariaLabel: 'Velocity crossing zero with constant downward slope',
      banner: 'VELOCITY CROSSES ZERO · SLOPE STAYS CONSTANT',
      badges: [{ text: 'At peak: v = 0, a = −9.8 m/s²', role: 'proven' }],
      xMin: 0,
      xMax: 2,
      yMin: -12,
      yMax: 12,
      xTicks: [0, 1, 2],
      yTicks: [-10, 0, 10],
      xLabel: 't (s)',
      yLabel: 'v (m/s)',
      curves: [{ points: [[0, 9.8], [1, 0], [2, -9.8]], role: 'given', bold: true }],
      dots: [{ x: 1, y: 0, label: 'Peak: v=0, slope=−9.8', role: 'moves', dy: -16 }],
    }, pose);
  },
};

const phys01GraphPathTrap = {
  id: 'phys01-graph-path-trap',
  subject: 'physics',
  kind: 'mistake',
  chapter: 1,
  sectionCode: '1.2',
  kicker: 'Ch 1 · Watch Out',
  title: 'A distance–time graph is not a picture of a hill',
  ctaLabel: 'See graph vs real path',
  prompt: 'A flat horizontal line on a distance–time graph sits high up at {given:40 m}.',
  sayBack: 'Height on a distance-time graph is position; a flat line means standing still, not walking along a plateau.',
  steps: [
    {
      id: 'trap',
      kind: 'mistake',
      label: 'Tempting mistake: reading the line as a road shape',
      math: '\\text{Flat line } \\neq \\text{ walking on flat ground}',
      reason: 'The horizontal axis is time, not sideways ground distance.',
      caption: 'Time marches right while distance stays stuck at 40 metres.',
    },
    {
      id: 'fix',
      kind: 'answer',
      label: 'Check the slope: zero rise means zero speed',
      math: 'v = \\frac{\\Delta s}{\\Delta t} = \\frac{0\\text{ m}}{4\\text{ s}} = {proven:0\\text{ m/s}}',
      reason: 'When distance does not change as time ticks on, the object is stopped.',
      caption: 'Zero change in distance over 4 seconds means speed is 0 m/s.',
    },
  ],
  renderDiagram(pose) {
    return drawMotionGraph({
      ariaLabel: 'Flat distance-time line meaning zero speed',
      banner: 'FLAT s–t LINE = STOPPED',
      badges: [{ text: 'Δs = 0 → v = 0 m/s', role: 'proven' }],
      xMin: 0,
      xMax: 6,
      yMin: 0,
      yMax: 50,
      xTicks: [0, 2, 6],
      yTicks: [0, 40],
      xLabel: 't (s)',
      yLabel: 's (m)',
      curves: [{ points: [[0, 0], [2, 40], [6, 40]], role: 'given', bold: true }],
      dots: [{ x: 4, y: 40, label: 'Stopped at 40 m', role: 'moves', dy: -12 }],
    }, pose);
  },
};

const phys02FrictionBalance = {
  id: 'phys02-friction-balance',
  subject: 'physics',
  kind: 'example',
  chapter: 2,
  sectionCode: '2.5',
  kicker: 'Ch 2 · Newton’s First Law',
  title: 'Steady speed means zero net force',
  prompt: 'A crate slides at a steady {stays:3 m/s} while you push right with {given:40 N}. Find the friction force.',
  sayBack: 'Steady speed in a straight line means zero acceleration, so forward push and backward friction balance to 0 N.',
  steps: [
    {
      id: 'steady',
      label: 'Translate steady speed into acceleration',
      math: 'v = {stays:3\\text{ m/s (constant)}}  ->  a = {stays:0\\text{ m/s}^2}',
      reason: 'Acceleration measures change in velocity, not velocity itself.',
      caption: 'Constant velocity means zero acceleration.',
    },
    {
      id: 'predict-fric',
      kind: 'predict-gate',
      label: 'Predict the size of friction',
      math: 'F_{\\text{net}} = F_{\\text{push}} - F_{\\text{friction}} = 0',
      reason: 'Balanced forces leave motion unchanged.',
      caption: 'Before solving, compare friction with the 40 N push.',
      predict: {
        prompt: 'If the crate moves steadily at 3 m/s under a 40 N push, how big is friction?',
        choices: [
          { id: 'eq', label: 'Exactly 40 N backward', role: 'proven', isCorrect: true, feedback: 'Yes: 40 N forward and 40 N backward cancel to 0 N net force, keeping velocity steady.' },
          { id: 'less', label: 'Less than 40 N so it can keep moving', role: 'moves', isCorrect: false, feedback: 'If push beat friction, net force would be positive and the crate would keep speeding up.' },
        ],
      },
    },
    {
      id: 'solve',
      kind: 'answer',
      label: 'Balance the opposing forces',
      math: '{given:40\\text{ N}} - {proven:40\\text{ N}} = {stays:0\\text{ N}}',
      reason: 'Zero net force maintains constant motion.',
      caption: 'Friction must equal 40 N to the left so the resultant force is 0 N.',
    },
  ],
  renderDiagram(pose) {
    const balanced = pose.stepIndex >= 2;
    return drawFreeBody({
      ariaLabel: 'Balanced push and friction on sliding crate',
      banner: 'STEADY SPEED → BALANCED FORCES',
      badges: [{ text: balanced ? 'F_net = 0 N' : 'v = 3 m/s steady', role: balanced ? 'proven' : 'stays' }],
      bodyLabel: 'Crate',
      surfaceLabel: 'Rough floor',
      forces: [
        { dir: 'right', len: 80, label: 'Push 40 N', role: 'given' },
        { dir: 'left', len: balanced ? 80 : 48, label: balanced ? 'Friction 40 N' : 'Friction ?', role: balanced ? 'proven' : 'moves' },
      ],
      resultantLabel: balanced ? 'Balanced: 40 N − 40 N = 0 N' : 'Velocity stays constant',
      resultantRole: balanced ? 'proven' : 'stays',
    }, pose);
  },
};

const phys02SpacecraftTrap = {
  id: 'phys02-spacecraft-trap',
  subject: 'physics',
  kind: 'mistake',
  chapter: 2,
  sectionCode: '2.4',
  kicker: 'Ch 2 · Watch Out',
  title: 'Why a spacecraft coasts forever with engines off',
  ctaLabel: 'See why motion needs no push',
  prompt: 'Voyager switches its thrusters off in deep space while travelling at {given:17 km/s}.',
  sayBack: 'Force is needed to change motion, never to maintain motion when friction is absent.',
  steps: [
    {
      id: 'trap',
      kind: 'mistake',
      label: 'Tempting mistake: thinking motion runs out',
      math: 'F = 0  \\neq  {moves:\\text{slowing down}}',
      reason: 'On Earth, friction slows things down, tricking us into thinking motion needs fuel.',
      caption: 'Objects only slow down when an opposing force like friction pushes back.',
    },
    {
      id: 'fix',
      kind: 'answer',
      label: 'In vacuum, zero force means constant velocity',
      math: 'F_{\\text{net}} = 0  ->  v = {proven:17\\text{ km/s (unchanged)}}',
      reason: 'Newton’s first law: inertia keeps velocity straight and steady.',
      caption: 'With zero net force in space, Voyager coasts at 17 km/s indefinitely.',
    },
  ],
  renderDiagram(pose) {
    return drawFreeBody({
      ariaLabel: 'Spacecraft coasting with zero net force',
      banner: 'DEEP SPACE · ZERO FRICTION',
      badges: [{ text: 'F_net = 0 N → v stays 17 km/s', role: 'proven' }],
      bodyLabel: 'Voyager',
      surface: false,
      forces: [
        { dir: 'right', len: 84, dashed: true, label: 'v = 17 km/s (inertia)', role: 'proven' },
      ],
      resultantLabel: 'No engine push needed to keep coasting',
      resultantRole: 'proven',
    }, pose);
  },
};

function makeFmaBoard(idx = 0) {
  const presets = [
    { drive: 32, drag: 12, mass: 5 },
    { drive: 50, drag: 14, mass: 6 },
    { drive: 45, drag: 9, mass: 9 },
  ];
  const p = presets[idx % presets.length];
  const r = newtonSecondLaw(p.drive, p.drag, p.mass);
  return {
    id: 'phys03-fma-net',
    subject: 'physics',
    kind: 'example',
    chapter: 3,
    sectionCode: '3.2',
    kicker: 'Ch 3 · Newton’s Second Law',
    title: 'Find net force first, then divide by mass',
    prompt: `A {given:${p.mass} kg} trolley gets a {given:${p.drive} N} forward push against {moves:${p.drag} N} of drag. Find its acceleration.`,
    sayBack: 'Always subtract opposing forces to get resultant force before dividing by mass: a = F_net ÷ m.',
    variantCount: presets.length,
    makeVariant: makeFmaBoard,
    steps: [
      {
        id: 'net',
        label: 'Find the resultant (net) force first',
        math: `F_{\\text{net}} = {given:${p.drive}\\text{ N}} - {moves:${p.drag}\\text{ N}} = {stays:${fmtPhys(r.netN)}\\text{ N}}`,
        reason: 'Only the unbalanced leftover force changes the trolley’s speed.',
        caption: `Subtract ${p.drag} N of drag from the ${p.drive} N push to get ${fmtPhys(r.netN)} N net force.`,
      },
      {
        id: 'div',
        kind: 'answer',
        label: 'Divide net force by mass',
        math: `a = \\frac{F_{\\text{net}}}{m} = \\frac{${fmtPhys(r.netN)}\\text{ N}}{${p.mass}\\text{ kg}} = {proven:${fmtPhys(r.accel)}\\text{ m/s}^2}`,
        reason: 'More mass resists acceleration proportionally.',
        caption: `Dividing ${fmtPhys(r.netN)} N by ${p.mass} kg gives ${fmtPhys(r.accel)} metres per second squared.`,
      },
    ],
    renderDiagram(pose) {
      return drawFreeBody({
        ariaLabel: 'Trolley net force and acceleration diagram',
        banner: 'RESULTANT FORCE DRIVES ACCELERATION',
        badges: [
          { text: `F_net = ${fmtPhys(r.netN)} N`, role: 'stays' },
          { text: pose.stepIndex >= 1 ? `a = ${fmtPhys(r.accel)} m/s²` : `m = ${p.mass} kg`, role: pose.stepIndex >= 1 ? 'proven' : 'given' },
        ],
        bodyLabel: `${p.mass} kg`,
        surfaceLabel: 'Track',
        forces: [
          { dir: 'right', len: 92, label: `Push ${p.drive} N`, role: 'given' },
          { dir: 'left', len: 42, label: `Drag ${p.drag} N`, role: 'moves' },
        ],
        resultantLabel: pose.stepIndex >= 1 ? `a = ${fmtPhys(r.netN)} ÷ ${p.mass} = ${fmtPhys(r.accel)} m/s²` : `F_net = ${p.drive} − ${p.drag} = ${fmtPhys(r.netN)} N`,
        resultantRole: pose.stepIndex >= 1 ? 'proven' : 'stays',
      }, pose);
    },
  };
}

const phys03MomentumRocket = {
  id: 'phys03-momentum-rocket',
  subject: 'physics',
  kind: 'example',
  chapter: 3,
  sectionCode: '3.5',
  kicker: 'Ch 3 · Momentum Conservation',
  title: 'Rocket recoil: equal and opposite momentum',
  prompt: 'A {given:100 kg} probe starts still and fires {moves:2 kg} of gas backward at {moves:250 m/s}. Find the probe’s forward speed.',
  sayBack: 'Total momentum before firing is zero, so forward rocket momentum must equal backward gas momentum.',
  steps: [
    {
      id: 'gas',
      label: 'Find the momentum carried backward by the gas',
      math: 'p_{\\text{gas}} = {moves:2\\text{ kg}} \\times {moves:250\\text{ m/s}} = {stays:500\\text{ kg m/s}}',
      reason: 'Momentum equals mass multiplied by velocity.',
      caption: 'The exhaust gas carries 500 kg m/s of momentum backward.',
    },
    {
      id: 'probe',
      kind: 'answer',
      label: 'Match the probe’s forward momentum',
      math: 'v_{\\text{probe}} = \\frac{500}{100} = {proven:5\\text{ m/s}}',
      reason: 'The heavier probe moves slower so total momentum stays 0.',
      caption: 'Dividing 500 by 100 kg gives a forward speed of 5 m/s.',
    },
  ],
  renderDiagram(pose) {
    const r = recoilSpeed(2, 250, 100);
    return drawBalanceScale({
      ariaLabel: 'Momentum balance between exhaust gas and probe',
      banner: 'TOTAL MOMENTUM STAYS ZERO',
      badges: [{ text: `p = ${r.p} kg·m/s each way`, role: 'stays' }],
      leftItems: [{ label: 'Gas: 2 × 250', role: 'moves' }],
      rightItems: [{ label: pose.stepIndex >= 1 ? 'Probe: 100 × 5' : 'Probe: 100 × v', role: pose.stepIndex >= 1 ? 'proven' : 'given' }],
      tilt: 0,
    }, pose);
  },
};

const phys03PairsTrap = {
  id: 'phys03-pairs-trap',
  subject: 'physics',
  kind: 'mistake',
  chapter: 3,
  sectionCode: '3.4',
  kicker: 'Ch 3 · Watch Out',
  title: 'Why a lorry and a car hit each other with equal force',
  ctaLabel: 'See Newton 3 force pairs',
  prompt: 'A heavy lorry collides with a small car.',
  sayBack: 'Forces in a collision are always equal and opposite; the car suffers greater acceleration because its mass is smaller.',
  steps: [
    {
      id: 'trap',
      kind: 'mistake',
      label: 'Tempting mistake: thinking bigger mass means bigger force',
      math: 'F_{\\text{lorry on car}} \\neq \\text{bigger than } F_{\\text{car on lorry}}',
      reason: 'A collision is one interaction with two equal ends.',
      caption: 'The lorry cannot push the car harder than the car pushes back.',
    },
    {
      id: 'fix',
      kind: 'answer',
      label: 'Equal force on smaller mass causes larger acceleration',
      math: '{stays:F_{\\text{pair}} \\text{ equal}}  ->  a_{\\text{car}} = \\frac{F}{m_{\\text{small}}} > a_{\\text{lorry}}',
      reason: 'Newton’s second law explains the dramatic jolt without breaking Newton’s third law.',
      caption: 'Equal forces act on unequal masses, so the lighter car accelerates much more.',
    },
  ],
  renderDiagram(pose) {
    return drawFreeBody({
      ariaLabel: 'Equal and opposite Newton 3 collision forces',
      banner: 'EQUAL FORCES · UNEQUAL MASSES',
      badges: [{ text: 'F_A on B = −F_B on A', role: 'proven' }],
      bodyLabel: 'Impact',
      surfaceLabel: 'Road',
      forces: [
        { dir: 'left', len: 78, label: 'Car on lorry: F', role: 'given' },
        { dir: 'right', len: 78, label: 'Lorry on car: F', role: 'moves' },
      ],
      resultantLabel: 'Same force size · smaller mass gets bigger a',
      resultantRole: 'proven',
    }, pose);
  },
};

const phys03TableTrap = {
  id: 'phys03-table-trap',
  subject: 'physics',
  kind: 'mistake',
  chapter: 3,
  sectionCode: '3.3',
  kicker: 'Ch 3 · Watch Out',
  title: 'Why a solid wooden table pushes upward',
  ctaLabel: 'See how a table pushes up',
  prompt: 'A {given:5 kg} kettle rests still on a teak table.',
  sayBack: 'Solid tables bend microscopically like stiff springs, pushing upward with a normal force equal to the kettle’s weight.',
  steps: [
    {
      id: 'trap',
      kind: 'mistake',
      label: 'Tempting mistake: thinking passive objects cannot push',
      math: '\\text{Weight } = 49\\text{ N down},  {moves:\\text{upward push} = 0?}',
      reason: 'If upward force were zero, 49 N downward would accelerate the kettle through the floor.',
      caption: 'Without an upward push, the kettle would fall straight through the table.',
    },
    {
      id: 'fix',
      kind: 'answer',
      label: 'Compressed atomic bonds push back up with 49 N',
      math: 'N = {proven:49\\text{ N up}}  \\text{ balances }  W = {given:49\\text{ N down}}',
      reason: 'Add more water and the teak bends a hair deeper to push up harder.',
      caption: 'The table bends microscopically and pushes up with 49 N.',
    },
  ],
  renderDiagram(pose) {
    const showUp = pose.stepIndex >= 1;
    return drawFreeBody({
      ariaLabel: 'Normal reaction balancing kettle weight',
      banner: 'MICROSCOPIC SPRING REACTION',
      badges: [{ text: showUp ? 'N = 49 N balances W = 49 N' : 'Only weight? It would fall', role: showUp ? 'proven' : 'moves' }],
      bodyLabel: '5 kg',
      surfaceLabel: 'Teak table bends slightly',
      forces: [
        { dir: 'down', len: 62, label: 'Weight 49 N', role: 'given' },
        ...(showUp ? [{ dir: 'up', len: 62, label: 'Normal 49 N', role: 'proven' }] : []),
      ],
    }, pose);
  },
};

const phys04ProjectileSplit = {
  id: 'phys04-projectile-split',
  subject: 'physics',
  kind: 'example',
  chapter: 4,
  sectionCode: '4.4',
  kicker: 'Ch 4 · Two-Dimensional Motion',
  title: 'Horizontal coast and vertical drop stay independent',
  prompt: 'A marble rolls off a {given:20 m} cliff horizontally at {given:10 m/s}. How long to hit the ground and how far out?',
  sayBack: 'Gravity pulls vertically only, so drop time depends solely on height while sideways speed stays constant.',
  steps: [
    {
      id: 'predict-time',
      kind: 'predict-gate',
      label: 'Predict whether sideways speed changes drop time',
      math: 'h = {given:20\\text{ m}},  v_x = {given:10\\text{ m/s}}',
      reason: 'Compare a dropped marble with one launched horizontally from the same height.',
      caption: 'Decide which marble hits the floor first.',
      predict: {
        prompt: 'Which marble reaches the ground first: one dropped from rest, or one rolled horizontally at 10 m/s?',
        choices: [
          { id: 'tie', label: 'Both land at the exact same time', role: 'proven', isCorrect: true, feedback: 'Correct: sideways speed does not pull up or down, so both fall under gravity together.' },
          { id: 'drop', label: 'The dropped marble lands first', role: 'moves', isCorrect: false, feedback: 'Gravity pulls both downward identically, regardless of sideways coasting.' },
        ],
      },
    },
    {
      id: 'drop',
      label: 'Find the vertical drop time (using g = 10 m/s²)',
      math: 't = \\sqrt{\\frac{2h}{g}} = \\sqrt{\\frac{40}{10}} = {stays:2\\text{ s}}',
      reason: 'Vertical motion starts from v_y = 0 and accelerates downward.',
      caption: 'Falling 20 metres takes 2 seconds.',
    },
    {
      id: 'range',
      kind: 'answer',
      label: 'Multiply constant horizontal speed by drop time',
      math: 'x = v_x \\times t = {given:10\\text{ m/s}} \\times {stays:2\\text{ s}} = {proven:20\\text{ m}}',
      reason: 'With negligible air drag, horizontal velocity never changes.',
      caption: 'At 10 m/s for 2 seconds, the marble lands 20 metres out.',
    },
  ],
  renderDiagram(pose) {
    return drawMotionGraph({
      ariaLabel: 'Parabolic projectile trajectory',
      banner: 'SIDEWAYS COAST + VERTICAL FALL',
      badges: [
        { text: 'Drop time = 2 s', role: 'stays' },
        { text: pose.stepIndex >= 2 ? 'Range = 20 m' : 'v_x = 10 m/s constant', role: pose.stepIndex >= 2 ? 'proven' : 'given' },
      ],
      xMin: 0,
      xMax: 24,
      yMin: 0,
      yMax: 24,
      xTicks: [0, 10, 20],
      yTicks: [0, 10, 20],
      xLabel: 'x (m)',
      yLabel: 'height (m)',
      curves: [
        { points: [[0, 20], [5, 18.75], [10, 15], [15, 8.75], [20, 0]], role: 'given', bold: true, label: 'Rolled' },
        { points: [[0.4, 20], [0.4, 15], [0.4, 0]], role: 'moves', dashed: true, label: 'Dropped' },
      ],
      dots: [
        { x: 10, y: 15, label: 't = 1 s', role: 'stays' },
        { x: 20, y: 0, label: 't = 2 s', role: 'proven', dy: -12 },
      ],
    }, pose);
  },
};

const phys04HeavyFallTrap = {
  id: 'phys04-heavy-fall-trap',
  subject: 'physics',
  kind: 'mistake',
  chapter: 4,
  sectionCode: '4.1',
  kicker: 'Ch 4 · Watch Out',
  title: 'Why heavy and light objects fall together in vacuum',
  ctaLabel: 'See why mass cancels out',
  prompt: 'Drop a {given:10 kg} iron shot and a {given:1 kg} stone in vacuum.',
  sayBack: 'Ten times the mass gets ten times the weight, but also ten times the inertia, so acceleration g stays identical.',
  steps: [
    {
      id: 'trap',
      kind: 'mistake',
      label: 'Tempting mistake: looking only at weight',
      math: 'W_{10} = 10 \\times W_1  \\neq  {moves:10\\times \\text{ faster}}',
      reason: 'A heavier shot is harder to accelerate by the exact same factor.',
      caption: 'Bigger weight pulls harder, yet bigger mass resists harder too.',
    },
    {
      id: 'fix',
      kind: 'answer',
      label: 'Divide weight by mass: m cancels out',
      math: 'a = \\frac{m g}{m} = {proven:g = 9.8\\text{ m/s}^2}',
      reason: 'Every kilogram gets pulled by 9.8 N, giving the same acceleration.',
      caption: 'Mass cancels from numerator and denominator, leaving 9.8 metres per second squared for both.',
    },
  ],
  renderDiagram(pose) {
    return drawBarModel({
      ariaLabel: 'Weight and inertia scaling together',
      banner: 'WEIGHT ÷ MASS = CONSTANT g',
      badges: [{ text: '10m·g ÷ 10m = g', role: 'proven' }],
      bars: [
        { label: '10 kg shot', segments: [{ weight: 10, label: '98 N ÷ 10 kg = 9.8 m/s²', role: 'given' }] },
        { label: '1 kg stone', segments: [{ weight: 10, label: '9.8 N ÷ 1 kg = 9.8 m/s²', role: 'proven' }] },
      ],
    }, pose);
  },
};

const phys04CentrifugalTrap = {
  id: 'phys04-centrifugal-trap',
  subject: 'physics',
  kind: 'mistake',
  chapter: 4,
  sectionCode: '4.5',
  kicker: 'Ch 4 · Watch Out',
  title: 'Circular motion needs an inward pull, not an outward force',
  ctaLabel: 'See what happens if the string snaps',
  prompt: 'Whirl a rubber bung on a string in a circle, then let go.',
  sayBack: 'Only the inward tension curves the path; release the string and inertia flies the bung off along a straight tangent.',
  steps: [
    {
      id: 'trap',
      kind: 'mistake',
      label: 'Tempting mistake: imagining an outward push',
      math: '\\text{String snaps}  \\neq  {moves:\\text{flies straight outward}}',
      reason: 'No outward object is pushing the bung away from the centre.',
      caption: 'Nothing pushes radially outward when the string lets go.',
    },
    {
      id: 'fix',
      kind: 'answer',
      label: 'With inward force gone, inertia goes straight along the tangent',
      math: 'F_{\\text{inward}} -> 0  ->  {proven:\\text{straight tangent line}}',
      reason: 'Newton’s first law takes over at the exact release point.',
      caption: 'Once tension vanishes, the bung flies straight ahead along the tangent.',
    },
  ],
  renderDiagram(pose) {
    return drawFieldLines({
      ariaLabel: 'Inward centripetal pull and straight tangent velocity',
      banner: 'INWARD FORCE CURVES · TANGENT IS INERTIA',
      badges: [{ text: 'Release → straight tangent', role: 'proven' }],
      mode: 'orbit',
      centerLabel: 'Hand',
      inwardLabel: 'Inward tension',
      tangentLabel: 'Tangent path',
    }, pose);
  },
};

export const BOARDS = {
  'phys00-eratosthenes': makeEratosthenesBoard(0),
  'phys00-powers10': phys00Powers10,
  'phys00-scale-trap': phys00ScaleTrap,
  'phys00-precision-trap': phys00PrecisionTrap,
  'phys01-vt-graph': makeVTGraphBoard(0),
  'phys01-relative-trains': phys01RelativeTrains,
  'phys01-top-throw-trap': phys01TopThrowTrap,
  'phys01-graph-path-trap': phys01GraphPathTrap,
  'phys02-friction-balance': phys02FrictionBalance,
  'phys02-spacecraft-trap': phys02SpacecraftTrap,
  'phys03-fma-net': makeFmaBoard(0),
  'phys03-momentum-rocket': phys03MomentumRocket,
  'phys03-pairs-trap': phys03PairsTrap,
  'phys03-table-trap': phys03TableTrap,
  'phys04-projectile-split': phys04ProjectileSplit,
  'phys04-heavy-fall-trap': phys04HeavyFallTrap,
  'phys04-centrifugal-trap': phys04CentrifugalTrap,
};
