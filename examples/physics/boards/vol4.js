// examples/physics/boards/vol4.js — Volume IV Physics Boards (Ch 12–15: 12 boards = 7 worked examples + 5 misconception micro-boards).

import { drawBarModel } from '@saxster/atlas/board_diagrams.js';
import { drawCircuitLoop, drawFieldLines, drawNuclearSpectrum } from '@saxster/atlas/phys_board_diagrams.js';
import { ohmsLaw, halfLifeDecay, fmtPhys } from './model.js';

function makeOhmsLawBoard(idx = 0) {
  const presets = [
    { V: 12, R: 4 },
    { V: 9, R: 3 },
    { V: 15, R: 5 },
  ];
  const p = presets[idx % presets.length];
  const r = ohmsLaw(p.V, p.R);
  return {
    id: 'phys12-ohms-law',
    subject: 'physics',
    kind: 'example',
    chapter: 12,
    sectionCode: '12.4',
    kicker: 'Ch 12 · Electric Circuits',
    title: 'Current from voltage and resistance: I = V ÷ R',
    prompt: `A {given:${p.V} V} battery pushes current through a {moves:${p.R} \\Omega} resistor. Find current I and power P.`,
    sayBack: 'Voltage pushes charge, resistance opposes flow, so current equals voltage divided by resistance: I = V ÷ R.',
    variantCount: presets.length,
    makeVariant: makeOhmsLawBoard,
    steps: [
      {
        id: 'current',
        label: 'Divide voltage by resistance',
        math: `I = \\frac{V}{R} = \\frac{${p.V}\\text{ V}}{${p.R}\\text{ \\Omega}} = {proven:${fmtPhys(r.currentA)}\\text{ A}}`,
        reason: 'Higher voltage increases flow; higher resistance cuts flow.',
        caption: `Dividing ${p.V} volts by ${p.R} ohms gives a current of ${fmtPhys(r.currentA)} amperes.`,
      },
      {
        id: 'power',
        kind: 'answer',
        label: 'Check power delivered: P = V × I',
        math: `P = {given:${p.V}\\text{ V}} \\times {proven:${fmtPhys(r.currentA)}\\text{ A}} = {stays:${fmtPhys(r.powerW)}\\text{ W}}`,
        reason: 'Each coulomb carries V joules, and I coulombs pass every second.',
        caption: `Power equals ${p.V} V times ${fmtPhys(r.currentA)} A, delivering ${fmtPhys(r.powerW)} watts.`,
      },
    ],
    renderDiagram(pose) {
      return drawCircuitLoop({
        ariaLabel: 'Single-loop circuit applying Ohm’s law',
        banner: 'I = V ÷ R · CURRENT CONSERVED ROUND THE LOOP',
        badges: [
          { text: `I = ${fmtPhys(r.currentA)} A`, role: 'proven' },
          { text: pose.stepIndex >= 1 ? `P = ${fmtPhys(r.powerW)} W` : `V = ${p.V} V`, role: 'stays' },
        ],
        batteryLabel: `${p.V} V`,
        components: [{ x: 220, y: 92, label: `${p.R} Ω`, role: 'moves' }],
        meters: [{ x: 220, y: 216, label: `${fmtPhys(r.currentA)} A`, role: 'proven' }],
        footerLabel: `Same ${fmtPhys(r.currentA)} A enters and leaves the resistor`,
      }, pose);
    },
  };
}

const phys12SeriesParallel = {
  id: 'phys12-series-parallel',
  subject: 'physics',
  kind: 'example',
  chapter: 12,
  sectionCode: '12.5',
  kicker: 'Ch 12 · Series vs Parallel',
  title: 'Why adding a parallel branch increases total battery current',
  prompt: 'Connect two identical {moves:6 Ω} bulbs across a {given:12 V} battery in parallel.',
  sayBack: 'Each parallel branch gets the full battery voltage on its own path, so opening a new branch lowers total resistance and raises battery current.',
  steps: [
    {
      id: 'branch',
      label: 'Each branch gets the full 12 V independently',
      math: 'I_{\\text{branch}} = \\frac{12\\text{ V}}{6\\text{ \\Omega}} = {given:2\\text{ A per branch}}',
      reason: 'Both branches connect directly to the battery’s + and − terminals.',
      caption: 'Each 6 ohm branch draws 2 amperes across the full 12 volts.',
    },
    {
      id: 'predict-par',
      kind: 'predict-gate',
      label: 'Predict total battery current with two parallel branches',
      math: 'I_{\\text{total}} = I_1 + I_2',
      reason: 'Compare opening a second checkout lane at a supermarket.',
      caption: 'Decide whether adding a parallel bulb raises or lowers total current from the battery.',
      predict: {
        prompt: 'Adding a second identical 6 Ω bulb in parallel makes the battery current:',
        choices: [
          { id: 'up', label: 'Double to 4 A (an extra lane opens)', role: 'proven', isCorrect: true, feedback: 'Yes: 2 A through Branch 1 plus 2 A through Branch 2 equals 4 A from the battery.' },
          { id: 'down', label: 'Drop to 1 A because there are two bulbs', role: 'moves', isCorrect: false, feedback: 'In series two bulbs share one lane and cut current to 1 A; in parallel they add a second lane.' },
        ],
      },
    },
    {
      id: 'sum',
      kind: 'answer',
      label: 'Add branch currents at the junction',
      math: 'I_{\\text{total}} = 2\\text{ A} + 2\\text{ A} = {proven:4\\text{ A}}  ->  R_{\\text{eq}} = \\frac{12}{4} = {stays:3\\text{ \\Omega}}',
      reason: 'Total current splits at the junction and reunites on the way back.',
      caption: 'Total battery current is 4 A, matching an equivalent resistance of 3 ohms.',
    },
  ],
  renderDiagram(pose) {
    return drawCircuitLoop({
      ariaLabel: 'Parallel circuit with two 6 ohm branches across 12 V',
      banner: 'PARALLEL BRANCHES SHARE FULL VOLTAGE · ADD CURRENTS',
      badges: [{ text: pose.stepIndex >= 2 ? 'I_total = 4 A (2 A + 2 A)' : 'Each branch gets 12 V', role: 'proven' }],
      topology: 'parallel',
      batteryLabel: '12 V',
      components: [
        { x: 228, y: 92, label: '6 Ω (2 A)', role: 'moves' },
        { x: 228, y: 154, label: '6 Ω (2 A)', role: 'moves' },
      ],
      meters: [{ x: 228, y: 216, label: '4 A', role: 'proven' }],
      footerLabel: 'More parallel lanes → lower R_eq, higher I_total',
    }, pose);
  },
};

const phys12CurrentUsedTrap = {
  id: 'phys12-current-used-trap',
  subject: 'physics',
  kind: 'mistake',
  chapter: 12,
  sectionCode: '12.3',
  kicker: 'Ch 12 · Watch Out',
  title: 'Why current is the same before and after a bulb',
  ctaLabel: 'Check both ammeters',
  prompt: 'Place Ammeter 1 before a glowing bulb and Ammeter 2 right after it.',
  sayBack: 'A bulb transfers energy out of the charges, never destroying the charges themselves, so current in equals current out.',
  steps: [
    {
      id: 'trap',
      kind: 'mistake',
      label: 'Tempting mistake: thinking the bulb eats up current',
      math: 'I_{\\text{after}} \\neq {moves:\\text{less than } I_{\\text{before}}}',
      reason: 'Charges flow in a closed ring like bicycle-chain links; none vanish in the filament.',
      caption: 'If current disappeared in the bulb, electrons would pile up inside the wire.',
    },
    {
      id: 'fix',
      kind: 'answer',
      label: 'Energy drops across the bulb; current stays conserved',
      math: '{stays:I_1 = 2.0\\text{ A}} = {proven:I_2 = 2.0\\text{ A}}',
      reason: 'Voltage (energy per coulomb) drops across the bulb, while flow rate stays equal everywhere.',
      caption: 'Both ammeters read 2.0 A because electric charge is conserved around the loop.',
    },
  ],
  renderDiagram(pose) {
    return drawCircuitLoop({
      ariaLabel: 'Equal ammeter readings before and after a bulb',
      banner: 'ENERGY IS TRANSFERRED · CHARGE FLOW IS CONSERVED',
      badges: [{ text: 'A₁ = 2.0 A · A₂ = 2.0 A', role: 'proven' }],
      batteryLabel: '6 V',
      components: [{ x: 220, y: 92, label: 'Bulb', role: 'moves' }],
      meters: [
        { x: 130, y: 92, label: '2.0 A', role: 'proven' },
        { x: 310, y: 92, label: '2.0 A', role: 'proven' },
      ],
      footerLabel: 'Current is identical before and after the bulb',
    }, pose);
  },
};

const phys13InductionLenz = {
  id: 'phys13-induction-lenz',
  subject: 'physics',
  kind: 'example',
  chapter: 13,
  sectionCode: '13.5',
  kicker: 'Ch 13 · Electromagnetic Induction',
  title: 'Changing magnetic flux induces current (Faraday & Lenz)',
  prompt: 'Push the north pole of a bar magnet rapidly into a copper coil.',
  sayBack: 'Only a changing magnetic field through a coil induces voltage, and the induced current always pushes back against the change.',
  steps: [
    {
      id: 'change',
      label: 'Moving magnet changes the field lines cutting the coil',
      math: '\\text{Induced EMF} \\propto {moves:\\text{rate of flux change } \\frac{\\Delta \\Phi}{\\Delta t}}',
      reason: 'Faster movement or more coil turns gives a larger induced voltage.',
      caption: 'As the magnet plunges in, magnetic flux rises rapidly and drives current.',
    },
    {
      id: 'predict-lenz',
      kind: 'predict-gate',
      label: 'Predict which pole the coil creates facing the incoming N pole',
      math: '\\text{Lenz’s Law: conserve energy}',
      reason: 'If the coil pulled the magnet in for free, you would get electrical energy from nothing.',
      caption: 'Decide whether the coil repels or attracts the incoming north pole.',
      predict: {
        prompt: 'As you push the north pole into the coil, the induced current makes the near end of the coil:',
        choices: [
          { id: 'repel', label: 'A north pole that pushes back against you', role: 'proven', isCorrect: true, feedback: 'Exactly: you must do mechanical work pushing against the repulsion to create electrical energy.' },
          { id: 'attract', label: 'A south pole that sucks the magnet in for free', role: 'moves', isCorrect: false, feedback: 'Pulling the magnet in while generating electricity would create energy out of nothing.' },
        ],
      },
    },
    {
      id: 'conserve',
      kind: 'answer',
      label: 'Mechanical push converts into electrical energy',
      math: '\\text{Work pushing against Lenz repulsion} = {proven:\\text{electrical energy}}',
      reason: 'Lenz’s law is conservation of energy wearing a magnetic hat.',
      caption: 'The coil opposes your push so your hand supplies the energy for the current.',
    },
  ],
  renderDiagram(pose) {
    return drawFieldLines({
      ariaLabel: 'Moving bar magnet inducing current in solenoid coil',
      banner: 'CHANGING MAGNETIC FLUX INDUCES CURRENT',
      badges: [{ text: 'Lenz: coil opposes the change', role: 'proven' }],
      mode: 'induction',
      magnetStartX: 66,
      magnetEndX: 164,
      meterLabel: 'Current flows (+I)',
    }, pose);
  },
};

const phys13StaticMagnetTrap = {
  id: 'phys13-static-magnet-trap',
  subject: 'physics',
  kind: 'mistake',
  chapter: 13,
  sectionCode: '13.5',
  kicker: 'Ch 13 · Watch Out',
  title: 'Why a strong stationary magnet generates zero current',
  ctaLabel: 'See why motion is required',
  prompt: 'Park a powerful neodymium magnet completely still inside a copper coil.',
  sayBack: 'A steady magnetic field induces zero voltage no matter how strong it is; only change in magnetic flux generates current.',
  steps: [
    {
      id: 'trap',
      kind: 'mistake',
      label: 'Tempting mistake: thinking strong field alone makes electricity',
      math: '\\text{Strong still magnet}  \\neq  {moves:\\text{free electricity}}',
      reason: 'With nothing moving, no mechanical work enters the coil.',
      caption: 'Even the strongest magnet induces nothing once it stops moving.',
    },
    {
      id: 'fix',
      kind: 'answer',
      label: 'Zero rate of change means zero induced current',
      math: '\\frac{\\Delta \\Phi}{\\Delta t} = 0  ->  {proven:I_{\\text{induced}} = 0\\text{ A}}',
      reason: 'Move the magnet or spin the coil to change flux and wake up the meter.',
      caption: 'Because the magnetic flux through the coil is constant, the ammeter reads 0 A.',
    },
  ],
  renderDiagram(pose) {
    return drawFieldLines({
      ariaLabel: 'Stationary bar magnet inside coil reading zero current',
      banner: 'STATIONARY MAGNET → ZERO FLUX CHANGE → 0 A',
      badges: [{ text: 'ΔΦ/Δt = 0 → I = 0 A', role: 'proven' }],
      mode: 'induction',
      magnetStartX: 144,
      magnetEndX: 144,
      meterLabel: '0.0 A (still)',
    }, pose);
  },
};

const phys14SeasonsTilt = {
  id: 'phys14-seasons-tilt',
  subject: 'physics',
  kind: 'example',
  chapter: 14,
  sectionCode: '14.2',
  kicker: 'Ch 14 · Earth & Seasons',
  title: 'How Earth’s 23.5° axial tilt creates the seasons',
  prompt: 'In June, Earth’s northern axis leans {given:23.5°} toward the Sun while the south leans away.',
  sayBack: 'Axial tilt concentrates sunlight onto a smaller area and lengthens daylight in the tilted-toward hemisphere, driving summer.',
  steps: [
    {
      id: 'spread',
      label: 'Direct sunlight packs more watts into each square metre',
      math: '\\text{High sun angle} -> {proven:\\text{concentrated beam + longer days}}',
      reason: 'A slanted beam spreads the exact same solar power over a wider patch of ground.',
      caption: 'When a hemisphere leans toward the Sun, sunlight hits more directly and stays up longer.',
    },
    {
      id: 'predict-hemi',
      kind: 'predict-gate',
      label: 'Predict the season in Australia during June',
      math: '\\text{North tilts toward Sun}  ->  \\text{South tilts away}',
      reason: 'Both hemispheres share the exact same distance to the Sun.',
      caption: 'Test the tilt model on the Southern Hemisphere in June.',
      predict: {
        prompt: 'In June, when India and Europe have summer, what season does Australia have?',
        choices: [
          { id: 'winter', label: 'Winter, because the south tilts away from the Sun', role: 'proven', isCorrect: true, feedback: 'Right: opposite seasons at the same time prove tilt, not distance, causes seasons.' },
          { id: 'summer', label: 'Summer too, because Earth is closer to the Sun', role: 'moves', isCorrect: false, feedback: 'If distance caused seasons, both hemispheres would have summer together.' },
        ],
      },
    },
    {
      id: 'proof',
      kind: 'answer',
      label: 'Opposite seasons prove axial tilt is the cause',
      math: '{given:\\text{June: North summer}}  \\text{ and }  {moves:\\text{South winter}}',
      reason: 'Earth’s tilt stays pointed toward Polaris all year long.',
      caption: 'Tilting toward the Sun brings summer; tilting away brings winter.',
    },
  ],
  renderDiagram(pose) {
    return drawFieldLines({
      ariaLabel: 'Parallel sunlight striking Earth tilted at 23.5 degrees',
      banner: '23.5° AXIAL TILT · DIRECT VS SLANTED SUNLIGHT',
      badges: [{ text: 'Opposite hemispheres = opposite seasons', role: 'proven' }],
      mode: 'earth',
      tiltDeg: 23.5,
      rayLabel: 'Parallel sunlight',
      earthLabel: 'June: North leans in · South away',
    }, pose);
  },
};

const phys14DoubleTide = {
  id: 'phys14-double-tide',
  subject: 'physics',
  kind: 'example',
  chapter: 14,
  sectionCode: '14.5',
  kicker: 'Ch 14 · Tides at Haji Ali',
  title: 'Why coasts get two high tides every day',
  prompt: 'Earth spins once every 24 hours beneath the Moon’s gravitational stretch.',
  sayBack: 'The Moon pulls near ocean water harder than Earth’s centre, and pulls Earth’s centre harder than far water, creating two opposite bulges.',
  steps: [
    {
      id: 'diff',
      label: 'Gravity is stronger on the near side than the far side',
      math: 'g_{\\text{near}} > g_{\\text{centre}} > g_{\\text{far}}',
      reason: 'Inverse-square gravity stretches Earth’s oceans along the Earth–Moon line.',
      caption: 'Near water is pulled ahead of Earth; Earth is pulled ahead of far water.',
    },
    {
      id: 'two',
      kind: 'answer',
      label: 'One spin carries Haji Ali through both bulges',
      math: '\\text{2 bulges per spin} -> {proven:\\text{high tide every } \\sim 12\\text{ h } 25\\text{ min}}',
      reason: 'The Moon advances along its orbit each day, adding about 50 minutes to the tidal cycle.',
      caption: 'Spinning through both opposite bulges produces two high tides each day.',
    },
  ],
  renderDiagram(pose) {
    return drawFieldLines({
      ariaLabel: 'Two opposite tidal bulges on Earth from lunar gravity difference',
      banner: 'TIDAL STRETCH CREATES TWO OPPOSITE BULGES',
      badges: [{ text: '2 high tides each day (~12h 25m apart)', role: 'proven' }],
      mode: 'earth',
      showTideBulges: true,
      tiltDeg: 0,
      rayLabel: 'Moon gravity gradient',
      earthLabel: 'Near bulge + Far bulge',
    }, pose);
  },
};

const phys14SummerCloseTrap = {
  id: 'phys14-summer-close-trap',
  subject: 'physics',
  kind: 'mistake',
  chapter: 14,
  sectionCode: '14.2',
  kicker: 'Ch 14 · Watch Out',
  title: 'Why summer is caused by tilt, not closeness to the Sun',
  ctaLabel: 'Check Earth’s January distance',
  prompt: 'Earth is actually closest to the Sun in early {moves:January}.',
  sayBack: 'Earth reaches perihelion in January during Northern winter; sunlight angle from the 23.5° tilt outweighs the tiny 3% distance change.',
  steps: [
    {
      id: 'trap',
      kind: 'mistake',
      label: 'Tempting mistake: blaming seasons on orbital distance',
      math: '\\text{Closest in Jan}  \\neq  {moves:\\text{Northern summer}}',
      reason: 'Earth’s orbit is nearly circular, varying by only about 3% in distance.',
      caption: 'Earth is nearest the Sun in January, right in the middle of Northern winter.',
    },
    {
      id: 'fix',
      kind: 'answer',
      label: 'Axial tilt controls sun height and daylight hours',
      math: '23.5\\circ\\text{ tilt} -> {proven:\\text{controls beam angle \\& day length}}',
      reason: 'High summer Sun heats every square metre far more strongly than low winter Sun.',
      caption: 'Sunlight angle and day length from axial tilt drive the seasons.',
    },
  ],
  renderDiagram(pose) {
    return drawBarModel({
      ariaLabel: 'Comparing orbital distance change vs axial tilt effect',
      banner: 'EARTH IS CLOSEST TO SUN IN JANUARY',
      badges: [{ text: 'Tilt beats distance', role: 'proven' }],
      bars: [
        { label: 'Orbit (3%)', segments: [{ weight: 3, label: '3%', role: 'muted' }] },
        { label: 'Axial tilt', segments: [{ weight: 30, label: 'Dominant driver', role: 'proven' }] },
      ],
    }, pose);
  },
};

const phys14MoonShadowTrap = {
  id: 'phys14-moon-shadow-trap',
  subject: 'physics',
  kind: 'mistake',
  chapter: 14,
  sectionCode: '14.3',
  kicker: 'Ch 14 · Watch Out',
  title: 'Moon phases are not caused by Earth’s shadow',
  ctaLabel: 'See phases vs lunar eclipse',
  prompt: 'We see a crescent or half Moon every month.',
  sayBack: 'Half of the Moon is always lit by the Sun; phases come from our viewing angle as it orbits, while Earth’s shadow causes rare lunar eclipses.',
  steps: [
    {
      id: 'trap',
      kind: 'mistake',
      label: 'Tempting mistake: blaming monthly phases on Earth’s shadow',
      math: '\\text{Monthly phases}  \\neq  {moves:\\text{Earth’s shadow}}',
      reason: 'The Moon’s orbit tilts 5°, so it usually misses Earth’s shadow completely.',
      caption: 'Earth’s shadow only touches the Moon during rare lunar eclipses.',
    },
    {
      id: 'fix',
      kind: 'answer',
      label: 'Viewing angle shows different fractions of the Moon’s lit half',
      math: '\\text{Always } {stays:50\\%\\text{ lit}}  ->  {proven:\\text{orbit changes what we see}}',
      reason: 'A torch and ball in a dark room reproduces every phase in one turn.',
      caption: 'As the Moon orbits Earth, we view its sun-lit half from changing angles.',
    },
  ],
  renderDiagram(pose) {
    return drawFieldLines({
      ariaLabel: 'Moon orbiting Earth showing changing viewing angle of sunlit half',
      banner: '50% ALWAYS LIT · VIEWING ANGLE MAKES PHASES',
      badges: [{ text: 'Earth shadow = rare eclipse only', role: 'proven' }],
      mode: 'orbit',
      centerLabel: 'Earth',
      inwardLabel: 'View angle shifts',
      tangentLabel: 'Monthly orbit',
    }, pose);
  },
};

const phys15Photoelectric = {
  id: 'phys15-photoelectric',
  subject: 'physics',
  kind: 'example',
  chapter: 15,
  sectionCode: '15.1',
  kicker: 'Ch 15 · Quantum Light',
  title: 'Why dim violet light frees electrons while bright red fails',
  prompt: 'Shine bright red light, then dim violet light, onto a clean zinc plate.',
  sayBack: 'Light arrives in energy packets E = hf; if one photon’s frequency is below threshold, even millions of bright red photons cannot eject an electron.',
  steps: [
    {
      id: 'quantum',
      label: 'One photon collides with one electron',
      math: 'E_{\\text{photon}} = h f',
      reason: 'Higher frequency means higher energy per single packet.',
      caption: 'Each electron absorbs one photon at a time.',
    },
    {
      id: 'predict-pe',
      kind: 'predict-gate',
      label: 'Predict what happens when you double the brightness of red light',
      math: 'h f_{\\text{red}} < \\phi\\text{ (threshold)}',
      reason: 'Brightness raises the number of photons per second, not the energy of each photon.',
      caption: 'Decide if making red light ten times brighter frees electrons.',
      predict: {
        prompt: 'Red photons are below zinc’s threshold energy. Making the red beam 10× brighter will:',
        choices: [
          { id: 'zero', label: 'Still eject zero electrons', role: 'proven', isCorrect: true, feedback: 'Correct: more undersized packets still cannot pay the single-electron escape energy.' },
          { id: 'eject', label: 'Eject electrons because total energy is larger', role: 'moves', isCorrect: false, feedback: 'Classical waves predicted that, but experiment showed zero electrons below threshold frequency.' },
        ],
      },
    },
    {
      id: 'violet',
      kind: 'answer',
      label: 'Dim violet photons clear the threshold immediately',
      math: 'h f_{\\text{violet}} > \\phi  ->  {proven:\\text{electrons ejected instantly}}',
      reason: 'Every single violet photon carries enough energy to free an electron.',
      caption: 'Even a faint violet beam ejects electrons immediately because hf exceeds the threshold.',
    },
  ],
  renderDiagram(pose) {
    return drawNuclearSpectrum({
      ariaLabel: 'Photoelectric threshold comparing bright red vs dim violet photons',
      banner: 'E = hf · FREQUENCY SETS PACKET ENERGY',
      badges: [{ text: 'Bright red = 0 e⁻ · Dim violet = e⁻ out', role: 'proven' }],
      mode: 'photoelectric',
      thresholdLabel: 'Zinc escape threshold φ',
      photons: [
        { label: 'Bright Red (low f)', energy: 0.62, role: 'moves', result: '0 e⁻ (below φ)' },
        { label: 'Dim Violet (high f)', energy: 1.32, role: 'proven', result: 'e⁻ ejected' },
      ],
    }, pose);
  },
};

function makeHalfLifeBoard(idx = 0) {
  const presets = [
    { N0: 800, k: 3, tHalf: 6, unit: 'hours' },
    { N0: 640, k: 3, tHalf: 10, unit: 'minutes' },
    { N0: 1200, k: 3, tHalf: 4, unit: 'days' },
  ];
  const p = presets[idx % presets.length];
  const r = halfLifeDecay(p.N0, p.k);
  const totalTime = p.k * p.tHalf;
  return {
    id: 'phys15-half-life',
    subject: 'physics',
    kind: 'example',
    chapter: 15,
    sectionCode: '15.2',
    kicker: 'Ch 15 · Radioactive Decay',
    title: 'Counting half-lives: dividing by 2 each step',
    prompt: `A sample starts at {given:${p.N0} Bq} with half-life {stays:${p.tHalf} ${p.unit}}. Find its activity after {moves:${totalTime} ${p.unit}}.`,
    sayBack: 'Divide elapsed time by one half-life to count steps k, then halve the starting amount k times.',
    variantCount: presets.length,
    makeVariant: makeHalfLifeBoard,
    steps: [
      {
        id: 'count',
        label: 'Count how many half-lives fit in the elapsed time',
        math: `k = \\frac{${totalTime}}{${p.tHalf}} = {stays:${p.k}\\text{ half-lives}}`,
        reason: 'Each half-life cuts the remaining undecayed nuclei in half.',
        caption: `${totalTime} ${p.unit} divided by ${p.tHalf} ${p.unit} equals ${p.k} half-lives.`,
      },
      {
        id: 'halve',
        kind: 'answer',
        label: `Halve ${p.N0} three times in a row`,
        math: `{given:${p.N0}} -> ${r.series[1].value} -> ${r.series[2].value} -> {proven:${r.remaining}\\text{ Bq}}`,
        reason: 'Halving k times divides by 2 to the power k, never subtracts a fixed chunk.',
        caption: `After ${p.k} half-lives, activity drops from ${p.N0} to ${r.remaining} becquerels.`,
      },
    ],
    renderDiagram(pose) {
      return drawNuclearSpectrum({
        ariaLabel: 'Radioactive half-life halving bars',
        banner: 'EXPONENTIAL HALVING · SAME FRACTION EACH t½',
        badges: [{ text: `After ${p.k} t½: ${r.remaining} Bq`, role: 'proven' }],
        mode: 'halflife',
        bars: r.series.map((pt, i) => ({
          label: `${pt.k} t½`,
          value: pt.value,
          valueLabel: `${pt.value} Bq`,
          role: i === 0 ? 'given' : (i === r.series.length - 1 ? 'proven' : 'moves'),
        })),
      }, pose);
    },
  };
}

const phys15IrradiatedTrap = {
  id: 'phys15-irradiated-trap',
  subject: 'physics',
  kind: 'mistake',
  chapter: 15,
  sectionCode: '15.2',
  kicker: 'Ch 15 · Watch Out',
  title: 'Irradiation does not make an object radioactive',
  ctaLabel: 'See irradiation vs contamination',
  prompt: 'Surgical scissors pass through a gamma steriliser, then leave the chamber.',
  sayBack: 'Irradiation means radiation passed through an object and stopped; contamination means radioactive atoms are physically left on it.',
  steps: [
    {
      id: 'trap',
      kind: 'mistake',
      label: 'Tempting mistake: confusing irradiation with contamination',
      math: '\\text{Gamma beam passes through}  \\neq  {moves:\\text{scissors glow radioactive}}',
      reason: 'Just as X-raying your wrist does not make your bones emit X-rays, gamma rays leave no radioactive atoms behind.',
      caption: 'Sterilising gamma rays kill microbes and vanish once the beam turns off.',
    },
    {
      id: 'fix',
      kind: 'answer',
      label: 'Distinguish beam exposure from leftover unstable nuclei',
      math: '\\text{Irradiation: beam stops}  \\mid  \\text{Contamination: } {proven:\\text{unstable atoms stay}}',
      reason: 'Only unstable nuclei physically stuck on or inside an object keep emitting radiation.',
      caption: 'Sterilised scissors are completely safe to handle because no radioactive atoms remain on them.',
    },
  ],
  renderDiagram(pose) {
    return drawBarModel({
      ariaLabel: 'Comparing irradiation exposure vs radioactive contamination',
      banner: 'IRRADIATION STOPS · CONTAMINATION PERSISTS',
      badges: [{ text: 'Gamma-sterilised tools = 0 residual source', role: 'proven' }],
      bars: [
        { label: 'Irradiated', segments: [{ weight: 1, label: '0 emitted', role: 'proven' }] },
        { label: 'Contaminated', segments: [{ weight: 10, label: 'Keeps emitting', role: 'moves' }] },
      ],
    }, pose);
  },
};

export const BOARDS = {
  'phys12-ohms-law': makeOhmsLawBoard(0),
  'phys12-series-parallel': phys12SeriesParallel,
  'phys12-current-used-trap': phys12CurrentUsedTrap,
  'phys13-induction-lenz': phys13InductionLenz,
  'phys13-static-magnet-trap': phys13StaticMagnetTrap,
  'phys14-seasons-tilt': phys14SeasonsTilt,
  'phys14-double-tide': phys14DoubleTide,
  'phys14-summer-close-trap': phys14SummerCloseTrap,
  'phys14-moon-shadow-trap': phys14MoonShadowTrap,
  'phys15-photoelectric': phys15Photoelectric,
  'phys15-half-life': makeHalfLifeBoard(0),
  'phys15-irradiated-trap': phys15IrradiatedTrap,
};
