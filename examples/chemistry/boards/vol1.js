// examples/chemistry/boards/vol1.js — Volume I Chemistry Boards (Ch 0–3: 13 boards = 7 worked examples + 6 misconception micro-boards).

import { drawBarModel, drawBalanceScale, drawVectorMatrix } from '@saxster/atlas/board_diagrams.js';
import { drawBohrAtom, drawParticleBox } from '@saxster/atlas/chem_board_diagrams.js';
import { ionAccounting, isotopeWeightedMean, ionicRatio, boyleLaw, fmtChem } from './model.js';

function makeUnitDominoesBoard(idx = 0) {
  const presets = [
    { nm: 0.35, label: 'water molecule', sci: '3.5 \\times 10^{-10}' },
    { nm: 0.15, label: 'carbon–carbon bond', sci: '1.5 \\times 10^{-10}' },
    { nm: 2.0, label: 'DNA helix width', sci: '2.0 \\times 10^{-9}' },
  ];
  const p = presets[idx % presets.length];
  return {
    id: 'chem00-unit-dominoes',
    subject: 'chemistry',
    kind: 'example',
    chapter: 0,
    sectionCode: '0.2',
    kicker: 'Ch 0 · Atomic Scale',
    title: 'Converting nanometres to metres with unit dominoes',
    prompt: `A ${p.label} is {given:${p.nm} nm} wide. Convert its width into metres.`,
    sayBack: 'One nanometre is 10⁻⁹ metres, so multiply nanometres by 10⁻⁹ and keep units cancelling cleanly.',
    variantCount: presets.length,
    makeVariant: makeUnitDominoesBoard,
    steps: [
      {
        id: 'factor',
        label: 'Replace nano with 10⁻⁹',
        math: `{given:${p.nm}\\text{ nm}} = ${p.nm} \\times {moves:10^{-9}}\\text{ m}`,
        reason: 'The prefix nano always means one billionth (10⁻⁹).',
        caption: `Replace nm with 10 to the power minus 9 metres.`,
      },
      {
        id: 'norm',
        kind: 'answer',
        label: 'Write cleanly in standard form',
        math: `{given:${p.nm}\\text{ nm}} = {proven:${p.sci}\\text{ m}}`,
        reason: 'Keep the leading digit between 1 and 10 and adjust the exponent.',
        caption: `In standard form, ${p.nm} nanometres equals ${p.sci} metres.`,
      },
    ],
    renderDiagram(pose) {
      return drawBarModel({
        ariaLabel: 'Nanometre to metre power-of-ten scale',
        banner: '1 nm = 10⁻⁹ m · TEN TIMES BIGGER THAN AN ATOM',
        badges: [{ text: `${p.nm} nm`, role: 'proven' }],
        bars: [
          { label: 'Atom (0.1 nm)', segments: [{ weight: 1, label: '10⁻¹⁰ m', role: 'given' }] },
          { label: 'Target', segments: [{ weight: Math.max(2, Math.round(p.nm * 5)), label: `${p.nm} nm`, role: 'proven' }] },
        ],
      }, pose);
    },
  };
}

const chem00VanishingMassTrap = {
  id: 'chem00-vanishing-mass-trap',
  subject: 'chemistry',
  kind: 'mistake',
  chapter: 0,
  sectionCode: '0.1',
  kicker: 'Ch 0 · Watch Out',
  title: 'Dissolving hides crystals from sight, never destroys their mass',
  ctaLabel: 'Check the scale after dissolving',
  prompt: 'Stir {given:15 g} of sugar into {given:100 g} of warm water until it vanishes.',
  sayBack: 'Invisible dissolved molecules are still inside the beaker, so total mass stays 100 g + 15 g = 115 g.',
  steps: [
    {
      id: 'trap',
      kind: 'mistake',
      label: 'Tempting mistake: assuming invisible means gone',
      math: '\\text{Clear water} \\neq {moves:100\\text{ g}}',
      reason: 'Sugar molecules separate into single particles smaller than light waves, so they turn transparent.',
      caption: 'Turning transparent does not destroy a single atom of sugar.',
    },
    {
      id: 'fix',
      kind: 'answer',
      label: 'Add every atom still inside the beaker',
      math: '{given:100\\text{ g}} + {given:15\\text{ g}} = {proven:115\\text{ g}}',
      reason: 'Every sugar molecule stays suspended between water molecules, adding its full mass.',
      caption: 'The balance still reads 115 grams because every sugar molecule remains inside.',
    },
  ],
  renderDiagram(pose) {
    return drawParticleBox({
      ariaLabel: 'Sugar dissolving into water with total mass conserved at 115 g',
      banner: 'MATTER CONSERVED · 100 g + 15 g = 115 g',
      badges: [{ text: 'Mass stays 115 g', role: 'proven' }],
      boxes: [
        { label: 'Before (115 g)', sub: 'Visible crystals', count: 8, role: 'given', bonded: true },
        { label: 'After (115 g)', sub: 'Spread out', count: 8, role: 'proven', splitCount: 4 },
      ],
    }, pose);
  },
};

function makeIonAccountingBoard(idx = 0) {
  const presets = [
    { sym: 'Al^{3+}', plainSym: 'Al³⁺', Z: 13, A: 27, q: 3, shells: [2, 8], name: 'aluminium ion' },
    { sym: 'Mg^{2+}', plainSym: 'Mg²⁺', Z: 12, A: 24, q: 2, shells: [2, 8], name: 'magnesium ion' },
    { sym: 'O^{2-}', plainSym: 'O²⁻', Z: 8, A: 16, q: -2, shells: [2, 8], name: 'oxide ion' },
  ];
  const p = presets[idx % presets.length];
  const r = ionAccounting(p.Z, p.A, p.q);
  const chargeText = p.q > 0 ? `+${p.q}` : `−${Math.abs(p.q)}`;
  return {
    id: 'chem01-ion-accounting',
    subject: 'chemistry',
    kind: 'example',
    chapter: 1,
    sectionCode: '1.4',
    kicker: 'Ch 1 · Atomic Accounting',
    title: 'Counting protons, neutrons, and electrons in an ion',
    prompt: `Count protons, neutrons, and electrons in {given:${p.sym}} with atomic number {stays:Z = ${p.Z}} and mass number {given:A = ${p.A}}.`,
    sayBack: 'Protons equal Z, neutrons equal A − Z, and electrons equal Z − charge (positive ions lost electrons, negative ions gained them).',
    variantCount: presets.length,
    makeVariant: makeIonAccountingBoard,
    steps: [
      {
        id: 'nuc',
        label: 'Count nuclear particles (protons and neutrons)',
        math: `p^+ = {stays:${r.protons}},  n^0 = ${p.A} - ${p.Z} = {given:${r.neutrons}}`,
        reason: 'Chemical ionisation never touches the nucleus; only outer electrons move.',
        caption: `The nucleus holds ${r.protons} protons and ${r.neutrons} neutrons.`,
      },
      {
        id: 'predict-e',
        kind: 'predict-gate',
        label: 'Predict the electron count from the charge',
        math: `q = p^+ - e^- = ${chargeText}`,
        reason: 'Each electron carries a −1 charge, so losing electrons leaves a positive charge.',
        caption: `Decide how many electrons surround the ${p.name}.`,
        predict: {
          prompt: `For ${p.plainSym} (${r.protons} protons, charge ${chargeText}), how many electrons remain?`,
          choices: [
            { id: 'ok', label: `${r.electrons} electrons`, role: 'proven', isCorrect: true, feedback: `Exactly: ${r.protons} − (${chargeText}) = ${r.electrons} electrons.` },
            { id: 'flip', label: `${p.Z + p.q} electrons`, role: 'moves', isCorrect: false, feedback: 'Watch the minus sign on electrons: a positive charge means fewer electrons than protons, not more.' },
          ],
        },
      },
      {
        id: 'ans',
        kind: 'answer',
        label: 'Check net charge: protons minus electrons',
        math: `e^- = ${r.protons} - (${chargeText}) = {proven:${r.electrons}\\text{ e}^-}`,
        reason: 'Adding protons (+1) and electrons (−1) recovers the exact ion charge.',
        caption: `${r.protons} protons and ${r.electrons} electrons give net charge ${chargeText}.`,
      },
    ],
    renderDiagram(pose) {
      return drawBohrAtom({
        ariaLabel: `Bohr diagram and particle accounting for ${p.plainSym}`,
        banner: 'PROTONS FIX ELEMENT · ELECTRONS SET CHARGE',
        badges: [{ text: `${p.plainSym}: ${r.protons}p⁺, ${r.neutrons}n⁰, ${r.electrons}e⁻`, role: 'proven' }],
        symbol: p.plainSym,
        shells: p.shells,
        protons: r.protons,
        neutrons: r.neutrons,
        electrons: r.electrons,
        chargeText,
        highlightValence: pose.stepIndex >= 1,
      }, pose);
    },
  };
}

const chem01IsotopeMean = {
  id: 'chem01-isotope-mean',
  subject: 'chemistry',
  kind: 'example',
  chapter: 1,
  sectionCode: '1.3',
  kicker: 'Ch 1 · Isotopes',
  title: 'Why chlorine’s atomic mass is 35.5, not a whole number',
  prompt: 'Natural chlorine is {given:75%} Cl-35 and {moves:25%} Cl-37. Find its weighted average mass.',
  sayBack: 'No single atom has half a neutron; 35.5 is the weighted mean of 75% Cl-35 and 25% Cl-37.',
  steps: [
    {
      id: 'weight',
      label: 'Multiply each isotope mass by its abundance fraction',
      math: '(35 \\times {given:0.75}) + (37 \\times {moves:0.25}) = 26.25 + 9.25',
      reason: 'Cl-35 is three times more abundant, so it pulls the average closer to 35.',
      caption: 'Three quarters of 35 is 26.25, and one quarter of 37 is 9.25.',
    },
    {
      id: 'sum',
      kind: 'answer',
      label: 'Add the weighted contributions',
      math: '26.25 + 9.25 = {proven:35.5}',
      reason: 'Every real chlorine atom still has either 18 or 20 whole neutrons.',
      caption: 'The weighted mean is 35.5, sitting one quarter of the way from 35 to 37.',
    },
  ],
  renderDiagram(pose) {
    const r = isotopeWeightedMean(35, 75, 37, 25);
    return drawBarModel({
      ariaLabel: 'Weighted abundance bar for Cl-35 and Cl-37',
      banner: 'WEIGHTED MEAN · NO ATOM HAS HALF A NEUTRON',
      badges: [{ text: `A_r(Cl) = ${r.ar}`, role: 'proven' }],
      bars: [
        { label: 'Natural Cl', segments: [{ weight: 75, label: '75% Cl-35', role: 'given' }, { weight: 25, label: '25% Cl-37', role: 'moves' }] },
      ],
    }, pose);
  },
};

const chem01IonElementTrap = {
  id: 'chem01-ion-element-trap',
  subject: 'chemistry',
  kind: 'mistake',
  chapter: 1,
  sectionCode: '1.4',
  kicker: 'Ch 1 · Watch Out',
  title: 'Why Na⁺ with 10 electrons is still sodium, not neon',
  ctaLabel: 'Check what fixes the element',
  prompt: 'A sodium atom ({stays:11 p⁺, 11 e⁻}) loses one electron to become {given:Na^+} ({moves:10 e⁻}).',
  sayBack: 'Proton count Z alone defines the element; Na⁺ and Ne share 10 electrons, yet 11 protons keep Na⁺ sodium forever.',
  steps: [
    {
      id: 'trap',
      kind: 'mistake',
      label: 'Tempting mistake: matching element identity by electron count',
      math: '10\\text{ e}^- \\neq {moves:\\text{neon atom}}',
      reason: 'Electrons come and go in every chemical reaction, while the nucleus stays locked.',
      caption: 'Having 10 electrons gives Na⁺ a neon-like shell, not a neon nucleus.',
    },
    {
      id: 'fix',
      kind: 'answer',
      label: 'Always read proton count Z to name the element',
      math: '{stays:Z = 11\\text{ p}^+} -> {proven:\\text{still Sodium (Na}^+\\text{)}}',
      reason: 'Only nuclear reactions can change proton count Z.',
      caption: 'Eleven protons guarantee the particle is sodium, now carrying a +1 charge.',
    },
  ],
  renderDiagram(pose) {
    return drawBohrAtom({
      ariaLabel: 'Sodium ion retaining 11 protons with 10 electrons',
      banner: 'Z = 11 PROTONS ALWAYS MEANS SODIUM',
      badges: [{ text: 'Na⁺: 11 p⁺ (Sodium), 10 e⁻', role: 'proven' }],
      symbol: 'Na⁺',
      shells: [2, 8],
      protons: 11,
      neutrons: 12,
      electrons: 10,
      chargeText: '+1',
    }, pose);
  },
};

const chem01OctetWantTrap = {
  id: 'chem01-octet-want-trap',
  subject: 'chemistry',
  kind: 'mistake',
  chapter: 1,
  sectionCode: '1.6',
  kicker: 'Ch 1 · Watch Out',
  title: 'Atoms do not want full shells; electrostatic energy drives bonding',
  ctaLabel: 'See forces instead of desires',
  prompt: 'Sodium and chlorine react to form solid {proven:NaCl} crystal.',
  sayBack: 'Atoms have no feelings; NaCl forms because the huge lattice attraction between Na⁺ and Cl⁻ pays back the ionisation cost with energy to spare.',
  steps: [
    {
      id: 'trap',
      kind: 'mistake',
      label: 'Tempting mistake: saying sodium wants to throw away an electron',
      math: '\\text{Na} -> \\text{Na}^+ + e^-  \\text{ COSTS } {moves:+496\\text{ kJ/mol}}',
      reason: 'Pulling a negative electron away from a positive nucleus always requires energy.',
      caption: 'An isolated sodium atom never sheds an electron on its own; doing so costs 496 kJ/mol.',
    },
    {
      id: 'fix',
      kind: 'answer',
      label: 'Strong opposite-charge lattice attraction drives the reaction',
      math: '\\text{Lattice pull } ({proven:-787\\text{ kJ/mol}}) \\text{ more than repays ionisation}',
      reason: 'Electrostatic attraction between Na⁺ and Cl⁻ ions lowers total potential energy.',
      caption: 'Packing Na⁺ and Cl⁻ into a crystal releases 787 kJ/mol, making solid salt stable.',
    },
  ],
  renderDiagram(pose) {
    return drawBarModel({
      ariaLabel: 'Ionisation cost vs ionic lattice electrostatic payback',
      banner: 'ELECTROSTATIC ATTRACTION DRIVES IONIC BONDING',
      badges: [{ text: 'Lattice payback beats ionisation cost', role: 'proven' }],
      bars: [
        { label: 'Ionise Na', segments: [{ weight: 5, label: '+496 kJ cost', role: 'moves' }] },
        { label: 'Crystal pull', segments: [{ weight: 8, label: '−787 kJ release', role: 'proven' }] },
      ],
    }, pose);
  },
};

function makeIonicRatioBoard(idx = 0) {
  const presets = [
    { cat: 'Mg^{2+}', an: 'Cl^-', qPos: 2, qNeg: 1, formula: 'MgCl_2', plain: 'MgCl₂' },
    { cat: 'Al^{3+}', an: 'O^{2-}', qPos: 3, qNeg: 2, formula: 'Al_2O_3', plain: 'Al₂O₃' },
    { cat: 'Ca^{2+}', an: 'N^{3-}', qPos: 2, qNeg: 3, formula: 'Ca_3N_2', plain: 'Ca₃N₂' },
  ];
  const p = presets[idx % presets.length];
  const r = ionicRatio(p.qPos, p.qNeg);
  return {
    id: 'chem02-ionic-ratio',
    subject: 'chemistry',
    kind: 'example',
    chapter: 2,
    sectionCode: '2.5',
    kicker: 'Ch 2 · Ionic Formulas',
    title: 'Balancing ion charges to zero for a neutral crystal',
    prompt: `Combine {given:${p.cat}} and {moves:${p.an}} into the simplest electrically neutral formula.`,
    sayBack: 'Pick whole-number ion counts so total positive charge equals total negative charge, making net charge 0.',
    variantCount: presets.length,
    makeVariant: makeIonicRatioBoard,
    steps: [
      {
        id: 'match',
        label: 'Match total positive and negative charge',
        math: `${r.nPos}({given:${p.cat}}) = {stays:+${r.totalPos}},  ${r.nNeg}({moves:${p.an}}) = {stays:-${r.totalNeg}}`,
        reason: 'Bulk ionic solids must be electrically neutral overall.',
        caption: `${r.nPos} positive ions give +${r.totalPos}, balanced by ${r.nNeg} negative ions giving −${r.totalNeg}.`,
      },
      {
        id: 'write',
        kind: 'answer',
        label: 'Write the simplest whole-number subscript ratio',
        math: `{stays:+${r.totalPos} - ${r.totalNeg} = 0}  ->  {proven:${p.formula}}`,
        reason: 'Subscripts report the ratio of ions in the giant crystal lattice.',
        caption: `Total charge cancels to zero, giving the formula ${p.plain}.`,
      },
    ],
    renderDiagram(pose) {
      return drawBalanceScale({
        ariaLabel: `Charge balance scale for ${p.plain}`,
        banner: 'NET CRYSTAL CHARGE MUST EQUAL ZERO',
        badges: [{ text: `${p.plain}: +${r.totalPos} and −${r.totalNeg}`, role: 'proven' }],
        leftItems: [{ label: `${r.nPos} × (+${p.qPos})`, role: 'given' }],
        rightItems: [{ label: `${r.nNeg} × (−${p.qNeg})`, role: 'moves' }],
        tilt: 0,
      }, pose);
    },
  };
}

const chem02PolarCO2 = {
  id: 'chem02-polar-co2',
  subject: 'chemistry',
  kind: 'example',
  chapter: 2,
  sectionCode: '2.7',
  kicker: 'Ch 2 · Molecular Polarity',
  title: 'Why CO₂ is non-polar even though both C=O bonds are polar',
  prompt: 'Oxygen pulls electrons harder than carbon in linear {given:O=C=O} (180°).',
  sayBack: 'Bond dipoles are vectors: two equal C=O pulls pointing 180° apart cancel completely, making CO₂ non-polar overall.',
  steps: [
    {
      id: 'bonds',
      label: 'Each C=O bond pulls electron density toward oxygen',
      math: '\\delta^-\\text{O} \\leftarrow {given:\\text{C}} \\rightarrow \\text{O}\\delta^-',
      reason: 'Oxygen is more electronegative than carbon.',
      caption: 'Both carbon–oxygen double bonds pull strongly outward toward oxygen.',
    },
    {
      id: 'predict-pol',
      kind: 'predict-gate',
      label: 'Predict the net dipole of linear O=C=O',
      math: '\\text{Angle} = {stays:180\\circ}',
      reason: 'Think of two equally strong teams pulling opposite ends of a tug-of-war rope.',
      caption: 'Decide if linear CO₂ has a net molecular dipole.',
      predict: {
        prompt: 'Two equal bond pulls point straight opposite at 180°. The whole CO₂ molecule is:',
        choices: [
          { id: 'nonpolar', label: 'Non-polar, because opposite vectors cancel to zero', role: 'proven', isCorrect: true, feedback: 'Spot on: symmetry cancels the two equal dipoles, unlike bent H₂O.' },
          { id: 'polar', label: 'Polar, because it contains polar C=O bonds', role: 'moves', isCorrect: false, feedback: 'Polar bonds only make a polar molecule when geometry leaves an unbalanced pull.' },
        ],
      },
    },
    {
      id: 'cancel',
      kind: 'answer',
      label: 'Equal and opposite bond vectors sum to zero',
      math: '{moves:-\\mu} + {moves:+\\mu} = {proven:0\\text{ (non-polar)}}',
      reason: 'Geometry determines whether individual bond dipoles reinforce or cancel.',
      caption: 'Opposite pulls cancel to zero, so carbon dioxide is non-polar.',
    },
  ],
  renderDiagram(pose) {
    return drawVectorMatrix({
      ariaLabel: 'Cancelling opposite bond dipole vectors in linear CO2',
      banner: 'LINEAR 180° SYMMETRY CANCELS BOND DIPOLES',
      badges: [{ text: 'Net dipole = 0 (non-polar)', role: 'proven' }],
      vectors: [
        { to: [-2.2, 0], label: 'C→O (−μ)', role: 'moves' },
        { to: [2.2, 0], label: 'C→O (+μ)', role: 'given' },
      ],
    }, pose);
  },
};

const chem02NaClMoleculeTrap = {
  id: 'chem02-nacl-molecule-trap',
  subject: 'chemistry',
  kind: 'mistake',
  chapter: 2,
  sectionCode: '2.5',
  kicker: 'Ch 2 · Watch Out',
  title: 'Table salt is a giant ionic lattice, never isolated NaCl pairs',
  ctaLabel: 'See crystal lattice vs pair',
  prompt: 'Zoom into a single grain of solid sodium chloride ({given:NaCl}).',
  sayBack: 'Every Na⁺ ion is surrounded by six Cl⁻ neighbours in a 3D lattice; NaCl is the 1:1 ratio, not a two-atom molecule.',
  steps: [
    {
      id: 'trap',
      kind: 'mistake',
      label: 'Tempting mistake: picturing floating two-atom Na–Cl pairs',
      math: '\\text{Solid NaCl} \\neq {moves:\\text{separate Na–Cl molecules}}',
      reason: 'Electric attraction acts in all directions, pulling six Cl⁻ ions around every Na⁺.',
      caption: 'No single Na⁺ belongs exclusively to one Cl⁻ partner inside the crystal.',
    },
    {
      id: 'fix',
      kind: 'answer',
      label: 'Read NaCl as a 1:1 empirical ratio in a giant 3D grid',
      math: '{stays:\\text{Na}^+ : \\text{Cl}^- = 1 : 1}  \\text{ across billions of ions}',
      reason: 'Strong attraction in all three dimensions explains salt’s high 801 °C melting point.',
      caption: 'Every ion bonds to six opposite neighbours in a continuous 3D lattice.',
    },
  ],
  renderDiagram(pose) {
    return drawParticleBox({
      ariaLabel: 'Comparing isolated pairs vs giant 3D ionic crystal lattice',
      banner: 'EMPIRICAL RATIO 1:1 · GIANT 3D LATTICE',
      badges: [{ text: '6 neighbours each · mp 801 °C', role: 'proven' }],
      midSymbol: '≠',
      boxes: [
        { label: 'Not isolated pairs', sub: 'Wrong picture', count: 4, role: 'moves', bonded: true },
        { label: 'Giant 3D lattice', sub: 'Alternating Na⁺/Cl⁻', count: 12, role: 'proven', splitCount: 6 },
      ],
    }, pose);
  },
};

const chem02CoulombDistTrap = {
  id: 'chem02-coulomb-dist-trap',
  subject: 'chemistry',
  kind: 'mistake',
  chapter: 2,
  sectionCode: '2.2',
  kicker: 'Ch 2 · Watch Out',
  title: 'Doubling distance between charges quarters the force, not halves it',
  ctaLabel: 'Check Coulomb’s 1/r² law',
  prompt: 'Pull a {given:Na^+} and {moves:Cl^-} ion twice as far apart ({moves:r -> 2r}).',
  sayBack: 'Coulomb force obeys 1/r², so doubling separation divides electrostatic attraction by 2² = 4.',
  steps: [
    {
      id: 'trap',
      kind: 'mistake',
      label: 'Tempting mistake: dividing force by 2 instead of 2²',
      math: 'r -> 2r  \\neq  {moves:\\frac{1}{2} F}',
      reason: 'Distance is squared in the denominator of Coulomb’s law.',
      caption: 'Forgetting the square on r predicts half the force instead of a quarter.',
    },
    {
      id: 'fix',
      kind: 'answer',
      label: 'Square the distance factor: 1 ÷ 2² = 1/4',
      math: 'F \\propto \\frac{1}{(2r)^2} = {proven:\\frac{1}{4} F}',
      reason: 'Small ions sit closer together and hold much stronger ionic bonds.',
      caption: 'Doubling ion separation cuts electrostatic attraction down to one quarter.',
    },
  ],
  renderDiagram(pose) {
    return drawBarModel({
      ariaLabel: 'Coulomb force dropping to one quarter at double distance',
      banner: 'COULOMB LAW · F ∝ 1 / r²',
      badges: [{ text: '2r → ¼ force (not ½)', role: 'proven' }],
      bars: [
        { label: 'At r', segments: [{ weight: 4, label: '100% F', role: 'given' }] },
        { label: 'At 2r', segments: [{ weight: 1, label: '25% F', role: 'proven' }] },
      ],
    }, pose);
  },
};

function makeBoylePistonBoard(idx = 0) {
  const presets = [
    { P1: 100, V1: 6, V2: 3 },
    { P1: 120, V1: 4, V2: 2 },
    { P1: 80, V1: 9, V2: 3 },
  ];
  const p = presets[idx % presets.length];
  const r = boyleLaw(p.P1, p.V1, p.V2);
  return {
    id: 'chem03-boyle-piston',
    subject: 'chemistry',
    kind: 'example',
    chapter: 3,
    sectionCode: '3.4',
    kicker: 'Ch 3 · Gas Collisions',
    title: 'Compressing a syringe at constant temperature: P₁V₁ = P₂V₂',
    prompt: `Sealed air at {given:${p.P1} kPa} fills {given:${p.V1} dm^3}. Compress it slowly to {moves:${p.V2} dm^3} at fixed temperature. Find P₂.`,
    sayBack: 'Squeezing the same molecules into less space packs more wall hits per second, keeping P × V constant.',
    variantCount: presets.length,
    makeVariant: makeBoylePistonBoard,
    steps: [
      {
        id: 'pv',
        label: 'Find the conserved P × V product',
        math: `P_1 V_1 = {given:${p.P1}} \\times {given:${p.V1}} = {stays:${r.pv}\\text{ kPa}\\cdot\\text{dm}^3}`,
        reason: 'Fixed particle count and fixed temperature keep P × V invariant.',
        caption: `Multiply ${p.P1} kPa by ${p.V1} dm³ to get the conserved product ${r.pv}.`,
      },
      {
        id: 'p2',
        kind: 'answer',
        label: 'Divide by the smaller volume to get P₂',
        math: `P_2 = \\frac{${r.pv}}{${p.V2}} = {proven:${fmtChem(r.P2)}\\text{ kPa}}`,
        reason: 'Smaller volume means molecules strike the walls proportionally more often.',
        caption: `Dividing ${r.pv} by ${p.V2} dm³ raises the pressure to ${fmtChem(r.P2)} kilopascals.`,
      },
    ],
    renderDiagram(pose) {
      return drawParticleBox({
        ariaLabel: 'Gas syringe compression raising pressure inversely with volume',
        banner: 'BOYLE’S LAW · P₁V₁ = P₂V₂ AT CONSTANT T',
        badges: [{ text: `P₂ = ${fmtChem(r.P2)} kPa`, role: 'proven' }],
        boxes: [
          { label: `V₁ = ${p.V1} dm³`, sub: `P₁ = ${p.P1} kPa`, count: 8, role: 'given', pistonFrac: 0.08 },
          { label: `V₂ = ${p.V2} dm³`, sub: `P₂ = ${fmtChem(r.P2)} kPa`, count: 8, role: 'proven', fromPistonFrac: 0.08, pistonFrac: 0.52 },
        ],
      }, pose);
    },
  };
}

const chem03ImfBoiling = {
  id: 'chem03-imf-boiling',
  subject: 'chemistry',
  kind: 'example',
  chapter: 3,
  sectionCode: '3.6',
  kicker: 'Ch 3 · Intermolecular Forces',
  title: 'Why water boils at 100 °C while methane boils at −162 °C',
  prompt: 'Compare {given:H_2O} (mass 18) with {moves:CH_4} (mass 16). Nearly equal mass, yet a 262 °C gap.',
  sayBack: 'Strong hydrogen bonds glue water molecules together tightly, needing far more thermal energy to escape into gas than non-polar methane.',
  steps: [
    {
      id: 'compare',
      label: 'Rule out molecular mass: both weigh nearly the same',
      math: 'M(H_2O) = {stays:18},  M(CH_4) = {stays:16}',
      reason: 'Mass alone cannot explain a 262 °C boiling-point difference.',
      caption: 'Water and methane have almost identical molecular masses.',
    },
    {
      id: 'imf',
      kind: 'answer',
      label: 'Hydrogen bonds hold liquid H₂O far more tightly',
      math: '\\text{H-bonds in } H_2O \\gg \\text{weak dispersion in } CH_4  ->  {proven:100\\circ\\text{C} \\text{ vs } -162\\circ\\text{C}}',
      reason: 'Boiling must overcome attractions *between* neighbouring molecules.',
      caption: 'Strong hydrogen bonding between water molecules raises its boiling point to 100 °C.',
    },
  ],
  renderDiagram(pose) {
    return drawBarModel({
      ariaLabel: 'Comparing intermolecular attraction strength in methane vs water',
      banner: 'SIMILAR MASS · HUGE INTERMOLECULAR FORCE GAP',
      badges: [{ text: 'H₂O 100 °C vs CH₄ −162 °C', role: 'proven' }],
      bars: [
        { label: 'CH₄ (16)', segments: [{ weight: 1, label: 'Weak dispersion', role: 'moves' }] },
        { label: 'H₂O (18)', segments: [{ weight: 6, label: 'Strong H-bonds', role: 'proven' }] },
      ],
    }, pose);
  },
};

const chem03BoilBondsTrap = {
  id: 'chem03-boil-bonds-trap',
  subject: 'chemistry',
  kind: 'mistake',
  chapter: 3,
  sectionCode: '3.3',
  kicker: 'Ch 3 · Watch Out',
  title: 'Boiling separates H₂O molecules; it never breaks O–H covalent bonds',
  ctaLabel: 'See what sits inside steam bubbles',
  prompt: 'A kettle boils liquid {given:H_2O(l)} at 100 °C into steam bubbles.',
  sayBack: 'Steam bubbles are intact H₂O(g) molecules spread apart; boiling breaks weak intermolecular attractions, never the covalent O–H bonds inside water.',
  steps: [
    {
      id: 'trap',
      kind: 'mistake',
      label: 'Tempting mistake: thinking steam bubbles are H₂ and O₂ gas',
      math: 'H_2O(l) \\xrightarrow{100\\circ\\text{C}} {moves:\\text{NOT } H_2(g) + O_2(g)}',
      reason: 'If kettles made explosive H₂ and O₂ gas, every kitchen kettle would explode.',
      caption: 'Boiling does not split water into hydrogen and oxygen gases.',
    },
    {
      id: 'fix',
      kind: 'answer',
      label: 'Every H₂O molecule stays intact; only spacing changes',
      math: '{given:H_2O(l)} -> {proven:H_2O(g)}  \\text{(physical state change)}',
      reason: 'Breaking O–H covalent bonds takes far more energy (electrolysis) than 100 °C heating.',
      caption: 'Steam is gaseous H₂O: the same molecules, just separated from their neighbours.',
    },
  ],
  renderDiagram(pose) {
    return drawParticleBox({
      ariaLabel: 'Liquid H2O molecules separating into gaseous H2O molecules intact',
      banner: 'COVALENT O–H BONDS STAY INTACT IN STEAM',
      badges: [{ text: 'Bubbles = H₂O(g), never H₂ + O₂', role: 'proven' }],
      boxes: [
        { label: 'Liquid H₂O(l)', sub: 'Close neighbours', count: 8, role: 'given', bonded: true, pistonFrac: 0.42 },
        { label: 'Steam H₂O(g)', sub: 'Same H₂O, far apart', count: 8, role: 'proven', bonded: true, pistonFrac: 0.04 },
      ],
    }, pose);
  },
};

export const BOARDS = {
  'chem00-unit-dominoes': makeUnitDominoesBoard(0),
  'chem00-vanishing-mass-trap': chem00VanishingMassTrap,
  'chem01-ion-accounting': makeIonAccountingBoard(0),
  'chem01-isotope-mean': chem01IsotopeMean,
  'chem01-ion-element-trap': chem01IonElementTrap,
  'chem01-octet-want-trap': chem01OctetWantTrap,
  'chem02-ionic-ratio': makeIonicRatioBoard(0),
  'chem02-polar-co2': chem02PolarCO2,
  'chem02-nacl-molecule-trap': chem02NaClMoleculeTrap,
  'chem02-coulomb-dist-trap': chem02CoulombDistTrap,
  'chem03-boyle-piston': makeBoylePistonBoard(0),
  'chem03-imf-boiling': chem03ImfBoiling,
  'chem03-boil-bonds-trap': chem03BoilBondsTrap,
};
