// examples/physics/boards/vol2.js — Volume II Physics Boards (Ch 5–8: 12 boards = 6 worked examples + 6 misconception micro-boards).

import { drawAreaBox, drawBarModel } from '@saxster/atlas/board_diagrams.js';
import { drawFreeBody, drawEnergySankey, drawMotionGraph, drawFieldLines } from '@saxster/atlas/phys_board_diagrams.js';
import { inverseSquareGravity, hydrostaticPressure, kineticEnergy, fmtPhys } from './model.js';

function makeInverseSquareBoard(idx = 0) {
  const presets = [
    { g0: 10, factor: 2 },
    { g0: 9.8, factor: 2 },
    { g0: 9, factor: 3 },
  ];
  const p = presets[idx % presets.length];
  const r = inverseSquareGravity(p.g0, p.factor);
  return {
    id: 'phys05-inverse-square',
    subject: 'physics',
    kind: 'example',
    chapter: 5,
    sectionCode: '5.1',
    kicker: 'Ch 5 · Universal Gravity',
    title: 'Inverse-square gravity across distance',
    prompt: `Surface gravity is {given:${p.g0} N/kg} at distance {given:1 R} from Earth's centre. Find gravity at {moves:${p.factor} R}.`,
    sayBack: 'Multiplying distance from the centre by k spreads gravity over k squared area, dividing its pull by k squared.',
    variantCount: presets.length,
    makeVariant: makeInverseSquareBoard,
    steps: [
      {
        id: 'square',
        label: 'Square the distance factor',
        math: `k = {moves:${p.factor}}  ->  k^2 = {stays:${r.divisor}}`,
        reason: 'Gravity spreads over a sphere whose area grows as radius squared.',
        caption: `Multiplying distance by ${p.factor} spreads the pull over ${r.divisor} times the area.`,
      },
      {
        id: 'divide',
        kind: 'answer',
        label: 'Divide surface gravity by distance squared',
        math: `g = \\frac{${p.g0}}{${r.divisor}} = {proven:${fmtPhys(r.gNew)}\\text{ N/kg}}`,
        reason: 'Inverse square means divide by k squared, never divide by k.',
        caption: `Dividing ${p.g0} by ${r.divisor} gives ${fmtPhys(r.gNew)} newtons per kilogram.`,
      },
    ],
    renderDiagram(pose) {
      return drawAreaBox({
        ariaLabel: 'Inverse-square area spread grid',
        banner: 'SPHERE AREA GROWS AS DISTANCE SQUARED',
        badges: [{ text: `At ${p.factor}R: g = ${fmtPhys(r.gNew)} N/kg`, role: 'proven' }],
        cols: Array.from({ length: p.factor }, (_, i) => ({ label: `R${i + 1}`, role: 'given' })),
        rows: Array.from({ length: p.factor }, (_, i) => ({ label: `R${i + 1}`, role: 'moves' })),
        cells: Array.from({ length: r.divisor }, () => ({ label: `1/${r.divisor} g`, role: 'proven' })),
      }, pose);
    },
  };
}

const phys05NewtonCannon = {
  id: 'phys05-newton-cannon',
  subject: 'physics',
  kind: 'example',
  chapter: 5,
  sectionCode: '5.2',
  kicker: 'Ch 5 · Orbits',
  title: 'Newton’s cannon: falling around Earth',
  prompt: 'Earth’s horizon drops {stays:5 m} every {given:8 km}. How fast must a cannonball travel sideways to stay in orbit?',
  sayBack: 'An orbit is continuous free fall where sideways speed carries you 8 km in the same second you drop 5 m.',
  steps: [
    {
      id: 'drop',
      label: 'Measure one second of free fall',
      math: 'h = \\frac{1}{2} g t^2 = \\frac{1}{2}(10)(1^2) = {moves:5\\text{ m}}',
      reason: 'Near Earth, any freely falling object drops about 5 metres in its first second.',
      caption: 'In one second, gravity pulls the cannonball 5 metres downward.',
    },
    {
      id: 'curve',
      kind: 'answer',
      label: 'Match Earth’s curvature to stay at the same altitude',
      math: 'v_{\\text{orbit}} = \\frac{8\\text{ km}}{1\\text{ s}} = {proven:8\\text{ km/s}}',
      reason: 'Earth curves away by 5 metres over 8 kilometres, so the ball keeps missing the ground.',
      caption: 'At 8 kilometres per second sideways, the ball falls right around Earth.',
    },
  ],
  renderDiagram(pose) {
    return drawFieldLines({
      ariaLabel: 'Orbital free fall around Earth',
      banner: 'FALLING 5 m WHILE MOVING 8 km SIDEWAYS',
      badges: [{ text: 'v_orbit ≈ 8 km/s', role: 'proven' }],
      mode: 'orbit',
      centerLabel: 'Earth',
      inwardLabel: 'Gravity falls 5 m/s',
      tangentLabel: '8 km/s sideways',
    }, pose);
  },
};

const phys05SpaceGravityTrap = {
  id: 'phys05-space-gravity-trap',
  subject: 'physics',
  kind: 'mistake',
  chapter: 5,
  sectionCode: '5.2',
  kicker: 'Ch 5 · Watch Out',
  title: 'Why astronauts float even with 90% of Earth’s gravity',
  ctaLabel: 'See why astronauts float',
  prompt: 'The International Space Station orbits {given:400 km} above Earth.',
  sayBack: 'Gravity on the station is nearly 90% of surface strength; astronauts float because both they and the station fall together.',
  steps: [
    {
      id: 'trap',
      kind: 'mistake',
      label: 'Tempting mistake: assuming space has zero gravity',
      math: '\\text{Floating}  \\neq  {moves:g = 0}',
      reason: 'If gravity vanished at 400 km, the station would shoot straight off into deep space.',
      caption: 'Without strong gravity, the station could never stay in orbit.',
    },
    {
      id: 'fix',
      kind: 'answer',
      label: 'Astronaut and cabin fall together at 8.7 m/s²',
      math: 'g_{\\text{ISS}} \\approx {proven:8.7\\text{ m/s}^2}  \\text{(free fall together)}',
      reason: 'When floor and person fall at the same rate, the floor exerts zero normal push.',
      caption: 'Weightlessness is shared free fall, not the absence of gravity.',
    },
  ],
  renderDiagram(pose) {
    return drawFieldLines({
      ariaLabel: 'ISS and astronaut falling together in orbit',
      banner: 'SHARED FREE FALL = WEIGHTLESSNESS',
      badges: [{ text: 'g_ISS ≈ 8.7 m/s² (89% of surface)', role: 'proven' }],
      mode: 'orbit',
      centerLabel: 'Earth',
      inwardLabel: 'Both fall at 8.7 m/s²',
      tangentLabel: 'Station + crew',
    }, pose);
  },
};

function makePressureDepthBoard(idx = 0) {
  const presets = [
    { rho: 1000, g: 10, h: 4 },
    { rho: 1000, g: 10, h: 12 },
    { rho: 1025, g: 10, h: 8 },
  ];
  const p = presets[idx % presets.length];
  const r = hydrostaticPressure(p.rho, p.g, p.h);
  return {
    id: 'phys06-pressure-depth',
    subject: 'physics',
    kind: 'example',
    chapter: 6,
    sectionCode: '6.4',
    kicker: 'Ch 6 · Fluid Pressure',
    title: 'Water pressure depends on depth: P = ρgh',
    prompt: `Find the extra water pressure at depth {given:${p.h} m} in water of density {given:${p.rho} kg/m^3} (use g = ${p.g} N/kg).`,
    sayBack: 'Fluid pressure grows linearly with depth and density: P equals rho times g times h.',
    variantCount: presets.length,
    makeVariant: makePressureDepthBoard,
    steps: [
      {
        id: 'formula',
        label: 'Multiply density, gravity, and vertical depth',
        math: `P = {given:${p.rho}} \\times {stays:${p.g}} \\times {moves:${p.h}} = {proven:${r.pascals}\\text{ Pa}}`,
        reason: 'Each square metre supports a vertical column of water of height h.',
        caption: `Multiplying ${p.rho} by ${p.g} by ${p.h} gives ${r.pascals} pascals.`,
      },
      {
        id: 'kpa',
        kind: 'answer',
        label: 'Express cleanly in kilopascals',
        math: `P = \\frac{${r.pascals}}{1000} = {proven:${fmtPhys(r.kPa, 1)}\\text{ kPa}}`,
        reason: 'One kilopascal equals 1000 pascals.',
        caption: `Divide by 1000 to write the pressure as ${fmtPhys(r.kPa, 1)} kilopascals.`,
      },
    ],
    renderDiagram(pose) {
      return drawBarModel({
        ariaLabel: 'Hydrostatic pressure growing with depth',
        banner: 'P = ρgh · LINEAR WITH DEPTH',
        badges: [{ text: `At ${p.h} m: ${fmtPhys(r.kPa, 1)} kPa`, role: 'proven' }],
        bars: [
          { label: `${p.h / 2} m depth`, segments: [{ weight: 1, label: `${fmtPhys(r.kPa / 2, 1)} kPa`, role: 'given' }] },
          { label: `${p.h} m depth`, segments: [{ weight: 2, label: `${fmtPhys(r.kPa, 1)} kPa`, role: 'proven' }] },
        ],
      }, pose);
    },
  };
}

const phys06BuoyancyHull = {
  id: 'phys06-buoyancy-hull',
  subject: 'physics',
  kind: 'example',
  chapter: 6,
  sectionCode: '6.5',
  kicker: 'Ch 6 · Buoyancy',
  title: 'Why a hollow steel ship floats',
  prompt: 'A {given:5000 t} steel ship shapes a hollow hull displacing {proven:5000 t} of seawater.',
  sayBack: 'A ship floats when the hollow hull lowers its average density below water so displaced water weighs as much as the ship.',
  steps: [
    {
      id: 'density',
      label: 'Compare solid steel block vs hollow hull',
      math: '\\rho_{\\text{steel}} = {moves:7800\\text{ kg/m}^3}  >  \\rho_{\\text{water}} = {stays:1025\\text{ kg/m}^3}',
      reason: 'A solid steel lump displaces too little water to match its own weight.',
      caption: 'Solid steel is nearly eight times denser than seawater.',
    },
    {
      id: 'displace',
      kind: 'answer',
      label: 'Hollow air space lets upthrust match weight',
      math: 'F_{\\text{upthrust}} = W_{\\text{displaced water}} = {proven:W_{\\text{ship}}}',
      reason: 'Including trapped air drops the ship’s average density below water.',
      caption: 'When displaced water weighs as much as the ship, upthrust balances weight.',
    },
  ],
  renderDiagram(pose) {
    return drawFreeBody({
      ariaLabel: 'Balanced weight and upthrust on floating steel hull',
      banner: 'ARCHIMEDES · UPTHRUST = DISPLACED WATER WEIGHT',
      badges: [{ text: 'Avg density < water', role: 'proven' }],
      shape: 'hull',
      bodyLabel: 'Hull + air',
      surfaceLabel: 'Waterline',
      forces: [
        { dir: 'down', len: 64, label: 'Ship weight', role: 'given' },
        { dir: 'up', len: 64, label: 'Upthrust', role: 'proven' },
      ],
      resultantLabel: 'Balanced: hull floats cleanly',
      resultantRole: 'proven',
    }, pose);
  },
};

const phys06SuctionTrap = {
  id: 'phys06-suction-trap',
  subject: 'physics',
  kind: 'mistake',
  chapter: 6,
  sectionCode: '6.3',
  kicker: 'Ch 6 · Watch Out',
  title: 'Nothing sucks: the atmosphere pushes the drink up',
  ctaLabel: 'See how a straw really works',
  prompt: 'You lower the air pressure inside a drinking straw.',
  sayBack: 'A vacuum cannot pull; lowering pressure inside a straw lets outside air pressure push liquid up from the glass.',
  steps: [
    {
      id: 'trap',
      kind: 'mistake',
      label: 'Tempting mistake: thinking empty space pulls liquid',
      math: '\\text{Vacuum}  \\neq  {moves:\\text{pulling force}}',
      reason: 'Missing molecules cannot grab onto water and tug it upward.',
      caption: 'Empty space has nothing inside it to pull the drink upward.',
    },
    {
      id: 'fix',
      kind: 'answer',
      label: 'Higher outside air pressure pushes the drink up',
      math: '{given:P_{\\text{atm}} = 101\\text{ kPa}}  >  {moves:P_{\\text{straw}}}  ->  {proven:\\text{liquid pushed up}}',
      reason: 'Fluids move from higher pressure to lower pressure.',
      caption: 'The 101 kPa atmosphere pressing on the cup drives the drink up the straw.',
    },
  ],
  renderDiagram(pose) {
    return drawBarModel({
      ariaLabel: 'Atmospheric pressure pushing against lower straw pressure',
      banner: 'PRESSURE DIFFERENCE PUSHES LIQUID UP',
      badges: [{ text: 'Outside air pushes · straw does not pull', role: 'proven' }],
      bars: [
        { label: 'Outside air', segments: [{ weight: 101, label: '101 kPa', role: 'given' }] },
        { label: 'Inside straw', segments: [{ weight: 88, label: '88 kPa', role: 'moves' }] },
      ],
    }, pose);
  },
};

const phys06DamVolumeTrap = {
  id: 'phys06-dam-volume-trap',
  subject: 'physics',
  kind: 'mistake',
  chapter: 6,
  sectionCode: '6.4',
  kicker: 'Ch 6 · Watch Out',
  title: 'Depth sets water pressure, not how wide the lake is',
  ctaLabel: 'See why lake width drops out',
  prompt: 'Compare a {given:10 m} deep narrow well with a {given:10 m} deep huge reservoir.',
  sayBack: 'Bottom pressure depends only on vertical depth h, so a narrow pipe and a vast lake at the same depth feel equal pressure.',
  steps: [
    {
      id: 'trap',
      kind: 'mistake',
      label: 'Tempting mistake: thinking more total water means more pressure',
      math: '\\text{Wider lake}  \\neq  {moves:\\text{higher bottom pressure}}',
      reason: 'The extra sideways water is supported by the lakebed underneath it, not the dam wall.',
      caption: 'Water far away rests on the lakebed, not on the dam wall.',
    },
    {
      id: 'fix',
      kind: 'answer',
      label: 'Only vertical height h enters P = ρgh',
      math: 'P = \\rho g {stays:h} = 1000 \\times 10 \\times 10 = {proven:100\\text{ kPa (both)}}',
      reason: 'Same fluid, same gravity, same depth means identical bottom pressure.',
      caption: 'Both the narrow well and the huge reservoir have 100 kPa at 10 metres depth.',
    },
  ],
  renderDiagram(pose) {
    return drawBarModel({
      ariaLabel: 'Equal hydrostatic pressure at equal depth regardless of lake width',
      banner: 'SAME DEPTH → SAME PRESSURE',
      badges: [{ text: 'Both = 100 kPa at 10 m', role: 'proven' }],
      bars: [
        { label: 'Well (10 m)', segments: [{ weight: 10, label: '100 kPa', role: 'given' }] },
        { label: 'Lake (10 m)', segments: [{ weight: 10, label: '100 kPa', role: 'proven' }] },
      ],
    }, pose);
  },
};

function makeKESpeedBoard(idx = 0) {
  const presets = [
    { m: 2, v: 3 },
    { m: 4, v: 5 },
    { m: 6, v: 4 },
  ];
  const p = presets[idx % presets.length];
  const r = kineticEnergy(p.m, p.v);
  return {
    id: 'phys07-ke-speed',
    subject: 'physics',
    kind: 'example',
    chapter: 7,
    sectionCode: '7.2',
    kicker: 'Ch 7 · Kinetic Energy',
    title: 'Double the speed gives four times the kinetic energy',
    prompt: `A {given:${p.m} kg} scooter moves at {given:${p.v} m/s}, then doubles to {moves:${p.v * 2} m/s}. Compare kinetic energy.`,
    sayBack: 'Because speed is squared in E_k = 1/2 m v², doubling speed quadruples kinetic energy and stopping distance.',
    variantCount: presets.length,
    makeVariant: makeKESpeedBoard,
    steps: [
      {
        id: 'base',
        label: 'Compute starting kinetic energy (include the 1/2)',
        math: `E_k = \\frac{1}{2}({given:${p.m}})({given:${p.v}}^2) = {given:${fmtPhys(r.keJ)}\\text{ J}}`,
        reason: 'Square the speed first, then multiply by half the mass.',
        caption: `At ${p.v} m/s, kinetic energy is ${fmtPhys(r.keJ)} joules.`,
      },
      {
        id: 'predict-double',
        kind: 'predict-gate',
        label: 'Predict kinetic energy at double speed',
        math: `v: ${p.v} -> ${p.v * 2}\\text{ m/s}`,
        reason: 'Notice the exponent 2 on speed v.',
        caption: 'Before calculating, predict what doubling speed does to kinetic energy.',
        predict: {
          prompt: `When speed doubles from ${p.v} m/s to ${p.v * 2} m/s, what happens to kinetic energy?`,
          choices: [
            { id: 'quad', label: `Quadruples to ${fmtPhys(r.doubleSpeedKeJ)} J (×4)`, role: 'proven', isCorrect: true, feedback: 'Exactly right: 2 squared is 4, so energy jumps fourfold.' },
            { id: 'double', label: `Doubles to ${fmtPhys(r.keJ * 2)} J (×2)`, role: 'moves', isCorrect: false, feedback: 'Look at v²: doubling v multiplies v² by 2 × 2 = 4, not 2.' },
          ],
        },
      },
      {
        id: 'quad',
        kind: 'answer',
        label: 'Verify at double speed',
        math: `E_k = \\frac{1}{2}({given:${p.m}})({moves:${p.v * 2}}^2) = {proven:${fmtPhys(r.doubleSpeedKeJ)}\\text{ J}} = 4 \\times ${fmtPhys(r.keJ)}\\text{ J}`,
        reason: 'The 2 inside the square becomes a factor of 4 outside.',
        caption: `Doubling speed raises kinetic energy fourfold to ${fmtPhys(r.doubleSpeedKeJ)} joules.`,
      },
    ],
    renderDiagram(pose) {
      return drawEnergySankey({
        ariaLabel: 'Kinetic energy quadrupling when speed doubles',
        banner: 'v DOUBLES → E_k QUADRUPLES (2² = 4)',
        badges: [{ text: pose.stepIndex >= 2 ? `${fmtPhys(r.keJ)} J → ${fmtPhys(r.doubleSpeedKeJ)} J (×4)` : 'E_k = ½ m v²', role: pose.stepIndex >= 2 ? 'proven' : 'given' }],
        maxVal: r.doubleSpeedKeJ,
        unit: 'J',
        stores: [
          { label: `At ${p.v} m/s`, from: r.keJ, to: r.keJ, role: 'given' },
          { label: `At ${p.v * 2} m/s`, from: pose.stepIndex >= 2 ? r.keJ : r.keJ, to: pose.stepIndex >= 2 ? r.doubleSpeedKeJ : r.keJ, role: pose.stepIndex >= 2 ? 'proven' : 'moves' },
        ],
        totalLabel: 'Halving or forgetting ½ breaks conservation',
      }, pose);
    },
  };
}

const phys07EnergySankey = {
  id: 'phys07-energy-sankey',
  subject: 'physics',
  kind: 'example',
  chapter: 7,
  sectionCode: '7.3',
  kicker: 'Ch 7 · Conservation of Energy',
  title: 'Tracing stores and transfers in an LED lamp',
  prompt: 'An LED lamp receives {given:100 J} electrically: {proven:75 J} leaves as light and the rest warms the room.',
  sayBack: 'Energy is never used up: input joules always equal useful output joules plus wasted thermal joules.',
  steps: [
    {
      id: 'subtract',
      label: 'Find the thermal waste by conservation',
      math: '{given:100\\text{ J}} - {proven:75\\text{ J}} = {moves:25\\text{ J thermal}}',
      reason: 'Total joules leaving must match total joules entering.',
      caption: 'The remaining 25 joules warm the lamp casing and surrounding air.',
    },
    {
      id: 'eff',
      kind: 'answer',
      label: 'Compute efficiency from the useful branch',
      math: '\\text{Efficiency} = \\frac{75}{100} = {proven:75\\%}',
      reason: 'Efficiency compares useful output to total input.',
      caption: 'Seventy-five out of 100 joules become light, so efficiency is 75 percent.',
    },
  ],
  renderDiagram(pose) {
    return drawEnergySankey({
      ariaLabel: 'LED lamp Sankey diagram',
      banner: 'TOTAL ENERGY STAYS EQUAL (100 J = 75 J + 25 J)',
      badges: [{ text: 'Efficiency = 75%', role: 'proven' }],
      mode: 'sankey',
      inputValue: 100,
      inputLabel: '100 J electric',
      branches: [
        { value: 75, label: '75 J light', role: 'proven' },
        { value: 25, label: '25 J heat', role: 'moves' },
      ],
      totalLabel: '75 J + 25 J = 100 J conserved',
    }, pose);
  },
};

const phys07KwhTrap = {
  id: 'phys07-kwh-trap',
  subject: 'physics',
  kind: 'mistake',
  chapter: 7,
  sectionCode: '7.5',
  kicker: 'Ch 7 · Watch Out',
  title: 'Why kilowatt-hour (kWh) is energy, not power',
  ctaLabel: 'See why kWh is energy',
  prompt: 'An electricity bill charges for {given:1 kWh}.',
  sayBack: 'Kilowatt is power (J/s); multiplying power by hours cancels time and gives energy in joules.',
  steps: [
    {
      id: 'trap',
      kind: 'mistake',
      label: 'Tempting mistake: seeing watt and assuming power',
      math: '\\text{kWh} \\neq {moves:\\text{kW per hour}}',
      reason: 'There is no slash: kWh means kilowatt multiplied by hour.',
      caption: 'Kilowatt-hour multiplies power by time rather than dividing.',
    },
    {
      id: 'fix',
      kind: 'answer',
      label: 'Multiply 1000 J/s by 3600 s',
      math: '1\\text{ kWh} = 1000\\text{ J/s} \\times 3600\\text{ s} = {proven:3.6 \\times 10^6\\text{ J}}',
      reason: 'Seconds cancel out, leaving pure energy in megajoules.',
      caption: 'One kilowatt-hour equals 3.6 million joules of energy.',
    },
  ],
  renderDiagram(pose) {
    return drawEnergySankey({
      ariaLabel: 'kWh as power times time giving 3.6 MJ',
      banner: 'POWER × TIME = ENERGY',
      badges: [{ text: '1 kWh = 3.6 MJ', role: 'proven' }],
      maxVal: 3.6,
      unit: 'MJ',
      stores: [
        { label: '1 kW for 30 min', from: 1.8, to: 1.8, role: 'given' },
        { label: '1 kW for 1 hr', from: 1.8, to: 3.6, role: 'proven' },
      ],
      totalLabel: 'Seconds cancel: (J/s) × s = J',
    }, pose);
  },
};

const phys07WorkHoldTrap = {
  id: 'phys07-work-hold-trap',
  subject: 'physics',
  kind: 'mistake',
  chapter: 7,
  sectionCode: '7.3',
  kicker: 'Ch 7 · Watch Out',
  title: 'Holding a heavy bag still does 0 J of mechanical work',
  ctaLabel: 'See why W = 0 when d = 0',
  prompt: 'You hold a {given:50 N} schoolbag completely still at shoulder height.',
  sayBack: 'Mechanical work requires movement in the direction of force: W = F × d = 50 N × 0 m = 0 J.',
  steps: [
    {
      id: 'trap',
      kind: 'mistake',
      label: 'Tempting mistake: equating tired muscles with physics work',
      math: '\\text{Effort} \\neq {moves:\\text{mechanical work on bag}}',
      reason: 'Your muscles burn chemical energy internally, yet the bag gains zero height or speed.',
      caption: 'Your arms tire, yet the bag neither rises nor speeds up.',
    },
    {
      id: 'fix',
      kind: 'answer',
      label: 'Check displacement in W = F × d',
      math: 'W = {given:50\\text{ N}} \\times {stays:0\\text{ m}} = {proven:0\\text{ J}}',
      reason: 'Zero distance moved along the force means zero mechanical work transferred to the bag.',
      caption: 'Fifty newtons times zero metres gives zero joules of work on the bag.',
    },
  ],
  renderDiagram(pose) {
    return drawFreeBody({
      ariaLabel: 'Holding bag stationary with zero displacement',
      banner: 'W = F × d · ZERO DISTANCE MEANS ZERO WORK',
      badges: [{ text: 'd = 0 m → W = 0 J', role: 'proven' }],
      bodyLabel: '50 N bag',
      surface: false,
      forces: [
        { dir: 'up', len: 62, label: 'Hold 50 N', role: 'given' },
        { dir: 'down', len: 62, label: 'Weight 50 N', role: 'moves' },
      ],
      resultantLabel: 'No movement → 0 J transferred to bag',
      resultantRole: 'proven',
    }, pose);
  },
};

const phys08HeatingCurve = {
  id: 'phys08-heating-curve',
  subject: 'physics',
  kind: 'example',
  chapter: 8,
  sectionCode: '8.5',
  kicker: 'Ch 8 · Latent Heat',
  title: 'Why temperature stays flat while ice melts',
  prompt: 'A steady heater warms ice from {given:−10 °C} through {stays:0 °C} to liquid water at {proven:+20 °C}.',
  sayBack: 'During a state change, added heat breaks intermolecular attractions rather than speeding molecules up, so temperature stays flat.',
  steps: [
    {
      id: 'warm',
      label: 'Solid ice warms up to 0 °C',
      math: '-10\\circ\\text{C} -> {given:0\\circ\\text{C}}  \\text{(kinetic energy rises)}',
      reason: 'Heat makes particles vibrate faster until melting begins.',
      caption: 'From minus 10 to 0 degrees, heating raises temperature.',
    },
    {
      id: 'predict-flat',
      kind: 'predict-gate',
      label: 'Predict what happens on the 0 °C plateau',
      math: 'T = {stays:0\\circ\\text{C (flat)}} \\text{ while heater stays ON}',
      reason: 'Energy keeps flowing in even though the thermometer stops climbing.',
      caption: 'Decide where the heater energy goes during the flat plateau.',
      predict: {
        prompt: 'While ice melts at a steady 0 °C, where does the heater’s energy go?',
        choices: [
          { id: 'bonds', label: 'Breaking rigid attractions between water molecules', role: 'proven', isCorrect: true, feedback: 'Yes: latent heat goes into potential energy, freeing molecules from the solid lattice.' },
          { id: 'stop', label: 'The heater stops transferring energy', role: 'moves', isCorrect: false, feedback: 'The flame is still on; the energy is busy breaking solid bonds instead of raising speed.' },
        ],
      },
    },
    {
      id: 'liquid',
      kind: 'answer',
      label: 'Once all ice melts, liquid water warms again',
      math: '0\\circ\\text{C} -> {proven:+20\\circ\\text{C}}',
      reason: 'Now added heat speeds liquid molecules up again.',
      caption: 'After melting finishes, temperature climbs steadily again.',
    },
  ],
  renderDiagram(pose) {
    return drawMotionGraph({
      ariaLabel: 'Heating curve of ice with flat melting plateau at 0 C',
      banner: 'FLAT PLATEAU = LATENT HEAT BREAKING BONDS',
      badges: [{ text: '0 °C plateau: T stays flat', role: 'stays' }],
      xMin: 0,
      xMax: 10,
      yMin: -15,
      yMax: 25,
      xTicks: [0, 3, 7, 10],
      yTicks: [-10, 0, 20],
      xLabel: 'Heat added',
      yLabel: 'T (°C)',
      curves: [
        { points: [[0, -10], [3, 0], [7, 0], [10, 20]], role: 'given', bold: true },
      ],
      dots: [
        { x: 5, y: 0, label: 'Melting (latent heat)', role: 'moves', dy: -16 },
      ],
    }, pose);
  },
};

const phys08MetalColdTrap = {
  id: 'phys08-metal-cold-trap',
  subject: 'physics',
  kind: 'mistake',
  chapter: 8,
  sectionCode: '8.3',
  kicker: 'Ch 8 · Watch Out',
  title: 'Why metal feels colder than wood at the same room temperature',
  ctaLabel: 'See temperature vs conduction',
  prompt: 'A steel spoon and a wooden spoon sit in the same {stays:24 °C} kitchen.',
  sayBack: 'Both spoons are at 24 °C; metal feels colder because it conducts heat out of your 37 °C skin far faster.',
  steps: [
    {
      id: 'trap',
      kind: 'mistake',
      label: 'Tempting mistake: trusting skin as a thermometer',
      math: '\\text{Feels colder}  \\neq  {moves:\\text{lower temperature}}',
      reason: 'Skin nerves measure rate of heat loss, not absolute temperature.',
      caption: 'Skin feels how fast heat leaves your hand, not the object’s temperature.',
    },
    {
      id: 'fix',
      kind: 'answer',
      label: 'Same temperature, faster conduction rate',
      math: 'T_{\\text{metal}} = T_{\\text{wood}} = {stays:24\\circ\\text{C}},  \\text{flow}_{\\text{metal}} \\gg \\text{flow}_{\\text{wood}}',
      reason: 'Free electrons in metal whisk heat away rapidly from your fingertips.',
      caption: 'Both spoons sit at 24 °C; steel carries heat away much faster than wood.',
    },
  ],
  renderDiagram(pose) {
    return drawEnergySankey({
      ariaLabel: 'Comparing heat flow rate from hand to wood vs metal',
      banner: 'SAME 24 °C · DIFFERENT HEAT FLOW RATE',
      badges: [{ text: 'Both at 24 °C', role: 'stays' }],
      maxVal: 100,
      unit: '%',
      stores: [
        { label: 'Heat into wood', from: 15, to: 15, role: 'given', valueLabel: 'Slow flow' },
        { label: 'Heat into metal', from: 20, to: 90, role: 'moves', valueLabel: 'Fast flow' },
      ],
      totalLabel: 'Skin senses heat-loss rate, not temperature',
    }, pose);
  },
};

const phys08SweaterTrap = {
  id: 'phys08-sweater-trap',
  subject: 'physics',
  kind: 'mistake',
  chapter: 8,
  sectionCode: '8.4',
  kicker: 'Ch 8 · Watch Out',
  title: 'Sweaters slow heat flow; they never make heat',
  ctaLabel: 'See what a sweater actually does',
  prompt: 'Wrap a thermometer or an ice cube inside a thick woollen jumper.',
  sayBack: 'Wool traps pockets of still air that slow conduction, keeping warm bodies warm and ice cubes cold longer.',
  steps: [
    {
      id: 'trap',
      kind: 'mistake',
      label: 'Tempting mistake: thinking wool generates warmth',
      math: '\\text{Wool jumper}  \\neq  {moves:\\text{heater}}',
      reason: 'If a sweater created heat, wrapping an ice cube in wool would melt it faster.',
      caption: 'An empty jumper on a chair never warms up above room temperature.',
    },
    {
      id: 'fix',
      kind: 'answer',
      label: 'Trapped air slows heat transfer in either direction',
      math: '\\text{Insulator} -> {proven:\\text{slows heat out AND heat in}}',
      reason: 'Your body makes the 37 °C heat; wool only slows its escape.',
      caption: 'A jumper slows heat flow both ways, so it keeps a snowman frozen longer too.',
    },
  ],
  renderDiagram(pose) {
    return drawEnergySankey({
      ariaLabel: 'Wool insulation slowing heat loss',
      banner: 'INSULATION SLOWS FLOW · MAKES ZERO HEAT',
      badges: [{ text: 'Trapped air = poor conductor', role: 'proven' }],
      maxVal: 100,
      unit: '%',
      stores: [
        { label: 'Bare skin loss', from: 90, to: 90, role: 'moves', valueLabel: 'Fast escape' },
        { label: 'With wool air', from: 90, to: 24, role: 'proven', valueLabel: 'Slow escape' },
      ],
      totalLabel: 'Body makes heat; wool only slows its leak',
    }, pose);
  },
};

export const BOARDS = {
  'phys05-inverse-square': makeInverseSquareBoard(0),
  'phys05-newton-cannon': phys05NewtonCannon,
  'phys05-space-gravity-trap': phys05SpaceGravityTrap,
  'phys06-pressure-depth': makePressureDepthBoard(0),
  'phys06-buoyancy-hull': phys06BuoyancyHull,
  'phys06-suction-trap': phys06SuctionTrap,
  'phys06-dam-volume-trap': phys06DamVolumeTrap,
  'phys07-ke-speed': makeKESpeedBoard(0),
  'phys07-energy-sankey': phys07EnergySankey,
  'phys07-kwh-trap': phys07KwhTrap,
  'phys07-work-hold-trap': phys07WorkHoldTrap,
  'phys08-heating-curve': phys08HeatingCurve,
  'phys08-metal-cold-trap': phys08MetalColdTrap,
  'phys08-sweater-trap': phys08SweaterTrap,
};
