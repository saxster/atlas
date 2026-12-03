// examples/chemistry/boards/vol2.js — Volume II Chemistry Boards (Ch 4–6: 13 boards = 7 worked examples + 6 misconception micro-boards).

import { drawBarModel, drawBalanceScale } from '@saxster/atlas/board_diagrams.js';
import { drawReactionBalance, drawEnthalpyProfile, drawParticleBox } from '@saxster/atlas/chem_board_diagrams.js';
import { bondEnthalpy, moleBridge, concentrationCalc, fmtChem } from './model.js';

const chem04BalanceWater = {
  id: 'chem04-balance-water',
  subject: 'chemistry',
  kind: 'example',
  chapter: 4,
  sectionCode: '4.3',
  kicker: 'Ch 4 · Balancing Equations',
  title: 'Balancing 2H₂ + O₂ → 2H₂O by counting atoms',
  prompt: 'Balance {given:H_2 + O_2 -> H_2O} without ever altering a chemical subscript.',
  sayBack: 'Only change leading coefficients to scale whole molecules until every element’s atom count matches on both sides.',
  steps: [
    {
      id: 'count',
      label: 'Count atoms before balancing: oxygen is short on the right',
      math: 'H_2 + O_2 -> H_2O  \\text{ (O: } {moves:2\\text{ L} \\neq 1\\text{ R}}\\text{)}',
      reason: 'An O₂ molecule brings two oxygen atoms, so one H₂O leaves an orphan oxygen atom.',
      caption: 'The left side holds 2 oxygen atoms, while one water molecule holds only 1.',
    },
    {
      id: 'predict-coeff',
      kind: 'predict-gate',
      label: 'Choose the legal way to get 2 oxygen atoms on the right',
      math: 'H_2 + O_2 -> \\text{?}',
      reason: 'Remember: subscripts define identity; coefficients count whole molecules.',
      caption: 'Pick the move that balances oxygen while keeping the product water.',
      predict: {
        prompt: 'How do we legally get 2 oxygen atoms on the right-hand side?',
        choices: [
          { id: 'coeff', label: 'Put coefficient 2 in front: 2 H₂O', role: 'proven', isCorrect: true, feedback: 'Yes: 2 H₂O keeps water as water and gives 2 O atoms (then use 2 H₂ on the left).' },
          { id: 'sub', label: 'Change H₂O into H₂O₂', role: 'moves', isCorrect: false, feedback: 'H₂O₂ is hydrogen peroxide (bleach), a completely different substance.' },
        ],
      },
    },
    {
      id: 'done',
      kind: 'answer',
      label: 'Match hydrogen with 2 H₂ on the left',
      math: '{proven:2H_2 + O_2 -> 2H_2O}  \\text{ (4 H, 2 O both sides)}',
      reason: 'Every atom on the left now appears intact on the right.',
      caption: 'Two H₂ plus one O₂ reacts to form two H₂O, conserving 4 H and 2 O atoms.',
    },
  ],
  renderDiagram(pose) {
    const bal = pose.stepIndex >= 2;
    return drawReactionBalance({
      ariaLabel: 'Balancing hydrogen and oxygen into water',
      banner: 'COEFFICIENTS SCALE MOLECULES · SUBSCRIPTS STAY LOCKED',
      badges: [{ text: bal ? 'Balanced: 4 H, 2 O both sides' : 'Unbalanced: 2 O vs 1 O', role: bal ? 'proven' : 'moves' }],
      left: [
        { label: bal ? '2 H₂' : 'H₂', count: bal ? 2 : 1, role: 'given', atoms: [{ dx: -6, r: 6 }, { dx: 6, r: 6 }] },
        { label: 'O₂', count: 1, role: 'moves', atoms: [{ dx: -8, r: 8 }, { dx: 8, r: 8 }] },
      ],
      right: [
        { label: bal ? '2 H₂O' : 'H₂O', count: bal ? 2 : 1, role: 'proven', atoms: [{ dx: 0, r: 8, role: 'moves' }, { dx: -10, dy: 5, r: 5, role: 'given' }, { dx: 10, dy: 5, r: 5, role: 'given' }] },
      ],
      inventory: [
        { element: 'Hydrogen (H)', left: bal ? 4 : 2, right: bal ? 4 : 2 },
        { element: 'Oxygen (O)', left: 2, right: bal ? 2 : 1 },
      ],
    }, pose);
  },
};

const chem04NetIonic = {
  id: 'chem04-net-ionic',
  subject: 'chemistry',
  kind: 'example',
  chapter: 4,
  sectionCode: '4.3',
  kicker: 'Ch 4 · Precipitation',
  title: 'Net ionic equation: drop spectator ions to see the solid form',
  prompt: 'Mix {given:AgNO_3(aq)} with {given:NaCl(aq)} to precipitate white {proven:AgCl(s)}.',
  sayBack: 'Cancel aqueous spectator ions that stay unchanged on both sides to expose the real bond-forming reaction.',
  steps: [
    {
      id: 'full',
      label: 'Split dissolved salts into separate mobile ions',
      math: 'Ag^+ + NO_3^- + Na^+ + Cl^- -> {proven:AgCl(s)} + Na^+ + NO_3^-',
      reason: 'Soluble ionic salts float as separate hydrated ions in water.',
      caption: 'Notice Na⁺ and NO₃⁻ sit identically dissolved on both sides.',
    },
    {
      id: 'net',
      kind: 'answer',
      label: 'Cancel spectator ions (Na⁺ and NO₃⁻)',
      math: '{given:Ag^+(aq)} + {moves:Cl^-(aq)} -> {proven:AgCl(s)}',
      reason: 'Both atoms and total charge (+1 − 1 = 0) are conserved.',
      caption: 'Silver ions and chloride ions lock together into solid silver chloride.',
    },
  ],
  renderDiagram(pose) {
    return drawReactionBalance({
      ariaLabel: 'Net ionic precipitation of Ag+ and Cl- into solid AgCl',
      banner: 'DROP SPECTATORS · CHARGE & ATOMS CONSERVED',
      badges: [{ text: 'Ag⁺(aq) + Cl⁻(aq) → AgCl(s)', role: 'proven' }],
      left: [
        { label: 'Ag⁺(aq)', count: 1, role: 'given', atoms: [{ r: 10 }] },
        { label: 'Cl⁻(aq)', count: 1, role: 'moves', atoms: [{ r: 10 }] },
      ],
      right: [
        { label: 'AgCl(s)', count: 1, role: 'proven', atoms: [{ dx: -9, r: 9, role: 'given' }, { dx: 9, r: 9, role: 'moves' }] },
      ],
      inventory: [
        { element: 'Atoms (Ag, Cl)', left: 2, right: 2 },
        { element: 'Net charge', left: 0, right: 0 },
      ],
    }, pose);
  },
};

const chem04SubscriptTrap = {
  id: 'chem04-subscript-trap',
  subject: 'chemistry',
  kind: 'mistake',
  chapter: 4,
  sectionCode: '4.3',
  kicker: 'Ch 4 · Watch Out',
  title: 'Why changing H₂O to H₂O₂ mutates the substance',
  ctaLabel: 'See subscript vs coefficient',
  prompt: 'Trying to balance {given:H_2 + O_2} by editing the small subscript on {moves:H_2O}.',
  sayBack: 'Subscripts define which molecule exists; drinking H₂O keeps you alive, whereas H₂O₂ is corrosive bleach.',
  steps: [
    {
      id: 'trap',
      kind: 'mistake',
      label: 'Tempting mistake: sneaking a 2 onto the O subscript',
      math: 'H_2 + O_2 -> {moves:H_2O_2}  \\text{(wrong product)}',
      reason: 'Altering a subscript invents a totally different compound with different bonds.',
      caption: 'Changing H₂O to H₂O₂ turns drinking water into hydrogen peroxide.',
    },
    {
      id: 'fix',
      kind: 'answer',
      label: 'Put coefficients in front of intact formulas only',
      math: '{proven:2H_2 + O_2 -> 2H_2O}',
      reason: 'A leading coefficient counts whole unchanged molecules.',
      caption: 'Scale the front numbers to 2 H₂ and 2 H₂O so every molecule remains water.',
    },
  ],
  renderDiagram(pose) {
    return drawReactionBalance({
      ariaLabel: 'Comparing illegal subscript change H2O2 vs legal 2 H2O',
      banner: 'NEVER EDIT SUBSCRIPTS WHEN BALANCING',
      badges: [{ text: 'H₂O₂ = peroxide · 2 H₂O = water', role: 'proven' }],
      arrow: '≠',
      left: [
        { label: 'H₂O₂ (peroxide)', count: 1, role: 'moves', atoms: [{ dx: -14, r: 5, role: 'given' }, { dx: -5, r: 8, role: 'moves' }, { dx: 7, r: 8, role: 'moves' }, { dx: 16, r: 5, role: 'given' }] },
      ],
      right: [
        { label: '2 H₂O (water)', count: 2, role: 'proven', atoms: [{ dx: 0, r: 8, role: 'moves' }, { dx: -9, dy: 4, r: 5, role: 'given' }, { dx: 9, dy: 4, r: 5, role: 'given' }] },
      ],
    }, pose);
  },
};

const chem04OpenFlaskTrap = {
  id: 'chem04-open-flask-trap',
  subject: 'chemistry',
  kind: 'mistake',
  chapter: 4,
  sectionCode: '4.1',
  kicker: 'Ch 4 · Watch Out',
  title: 'Escaping CO₂ gas has real mass; no atoms disappeared',
  ctaLabel: 'Weigh the open vs sealed flask',
  prompt: 'Acid fizzes on marble chips in an open flask, and the balance reading drops by {moves:2.2 g}.',
  sayBack: 'Gases have mass: the missing 2.2 g is CO₂ that floated into the room; seal the flask with a balloon and total mass stays unchanged.',
  steps: [
    {
      id: 'trap',
      kind: 'mistake',
      label: 'Tempting mistake: thinking mass was destroyed during fizzing',
      math: '\\text{Scale drops } 2.2\\text{ g} \\neq {moves:\\text{atoms destroyed}}',
      reason: 'An open flask is an open system; gas molecules leave the weighing pan.',
      caption: 'The balance only weighs what stays inside the open flask.',
    },
    {
      id: 'fix',
      kind: 'answer',
      label: 'Trap the CO₂ gas in a sealed flask: mass stays constant',
      math: 'm_{\\text{flask}} + m_{CO_2\\text{ gas}} = {proven:\\text{starting mass (unchanged)}}',
      reason: 'Lavoisier proved mass conservation by sealing reactions inside closed vessels.',
      caption: 'Include the 2.2 grams of escaped carbon dioxide and total mass is conserved.',
    },
  ],
  renderDiagram(pose) {
    return drawBalanceScale({
      ariaLabel: 'Mass conserved when CO2 gas is weighed with the flask',
      banner: 'CLOSED SYSTEM · MASS BEFORE = MASS AFTER',
      badges: [{ text: 'Missing 2.2 g = escaped CO₂ gas', role: 'proven' }],
      leftItems: [{ label: 'Acid + marble', role: 'given' }],
      rightItems: [{ label: 'Salt + 2.2 g CO₂', role: 'proven' }],
      tilt: 0,
    }, pose);
  },
};

function makeBondEnthalpyBoard(idx = 0) {
  const presets = [
    { label: 'H₂ + Cl₂ → 2 HCl', eBreak: 679, eMake: 864 },
    { label: '2 H₂ + O₂ → 2 H₂O', eBreak: 1370, eMake: 1856 },
    { label: 'CH₄ + 2 O₂ → CO₂ + 2 H₂O', eBreak: 2648, eMake: 3466 },
  ];
  const p = presets[idx % presets.length];
  const r = bondEnthalpy(p.eBreak, p.eMake);
  return {
    id: 'chem05-bond-enthalpy',
    subject: 'chemistry',
    kind: 'example',
    chapter: 5,
    sectionCode: '5.2',
    kicker: 'Ch 5 · Bond Enthalpy',
    title: 'Reaction enthalpy: energy put in minus energy paid back',
    prompt: `For ${p.label}, breaking reactant bonds costs {moves:+${p.eBreak} kJ/mol} and forming product bonds releases {proven:−${p.eMake} kJ/mol}. Find ΔH.`,
    sayBack: 'Breaking bonds always costs positive energy; making bonds releases negative energy; ΔH equals cost minus payback.',
    variantCount: presets.length,
    makeVariant: makeBondEnthalpyBoard,
    steps: [
      {
        id: 'ledger',
        label: 'Subtract bond-making payback from bond-breaking cost',
        math: `\\Delta H = {moves:+${p.eBreak}} - {proven:${p.eMake}} = {proven:${fmtChem(r.deltaH)}\\text{ kJ/mol}}`,
        reason: 'When new product bonds are stronger than broken reactant bonds, spare energy warms the surroundings.',
        caption: `Putting in ${p.eBreak} kJ and getting back ${p.eMake} kJ leaves net ΔH of ${fmtChem(r.deltaH)} kJ/mol.`,
      },
      {
        id: 'sign',
        kind: 'answer',
        label: 'Read the minus sign: net exothermic release',
        math: `\\Delta H < 0  ->  {proven:\\text{exothermic (surroundings warm up)}}`,
        reason: 'Products sit lower in chemical energy than reactants.',
        caption: 'Negative ΔH confirms an exothermic reaction that warms the beaker.',
      },
    ],
    renderDiagram(pose) {
      return drawEnthalpyProfile({
        ariaLabel: `Exothermic enthalpy profile with ΔH = ${fmtChem(r.deltaH)} kJ/mol`,
        banner: 'ΔH = (+E_BREAK) − (E_MAKE)',
        badges: [{ text: `ΔH = ${fmtChem(r.deltaH)} kJ/mol`, role: 'proven' }],
        reactantLabel: 'Reactants',
        productLabel: 'Products (stronger bonds)',
        eaLabel: `+${p.eBreak} kJ in`,
        dhLabel: `ΔH = ${fmtChem(r.deltaH)} kJ`,
        exo: true,
      }, pose);
    },
  };
}

const chem05CatalystPathway = {
  id: 'chem05-catalyst-pathway',
  subject: 'chemistry',
  kind: 'example',
  chapter: 5,
  sectionCode: '5.6',
  kicker: 'Ch 5 · Catalysts & Rates',
  title: 'A catalyst lowers activation energy without changing ΔH',
  prompt: 'Add an iron catalyst to speed up a reaction between {given:reactants} and {proven:products}.',
  sayBack: 'A catalyst opens a lower-hill pathway (smaller E_a) so more collisions succeed, leaving start height, end height, and ΔH untouched.',
  steps: [
    {
      id: 'hill',
      label: 'A catalyst offers an alternate route with a lower barrier',
      math: 'E_{a,\\text{cat}} < {moves:E_{a,\\text{uncat}}}  ->  \\text{faster rate}',
      reason: 'More colliding molecules now exceed the smaller activation energy.',
      caption: 'The dashed catalytic pathway cuts the hill height dramatically.',
    },
    {
      id: 'predict-dh',
      kind: 'predict-gate',
      label: 'Predict whether a catalyst changes overall ΔH',
      math: '\\Delta H = E_{\\text{products}} - E_{\\text{reactants}}',
      reason: 'Check whether the starting valley or finishing valley moved.',
      caption: 'Decide if the catalyst changes the total energy released.',
      predict: {
        prompt: 'Adding a catalyst lowers the activation peak. What happens to overall ΔH?',
        choices: [
          { id: 'same', label: 'ΔH stays completely unchanged', role: 'proven', isCorrect: true, feedback: 'Exactly: reactants and products sit at the exact same energy levels; only the pass between them got lower.' },
          { id: 'more', label: 'ΔH becomes more negative', role: 'moves', isCorrect: false, feedback: 'A catalyst speeds up the trip without changing start or finish elevation.' },
        ],
      },
    },
    {
      id: 'stays',
      kind: 'answer',
      label: 'Lower peak, identical ΔH, catalyst regenerated at the end',
      math: '{stays:\\Delta H \\text{ unchanged}},  {proven:\\text{rate increases}}',
      reason: 'Like a tunnel through a mountain, start and finish altitudes stay equal.',
      caption: 'The catalyst lowers E_a while leaving ΔH completely unchanged.',
    },
  ],
  renderDiagram(pose) {
    return drawEnthalpyProfile({
      ariaLabel: 'Catalysed vs uncatalysed reaction pathway showing lower Ea and unchanged ΔH',
      banner: 'CATALYST LOWERS E_a · ΔH STAYS FIXED',
      badges: [{ text: 'Same start, same finish, lower hill', role: 'proven' }],
      showCatalyst: true,
      eaLabel: 'Uncatalysed Ea',
      catalystLabel: 'Catalyst lower Ea',
      dhLabel: 'ΔH unchanged',
      exo: true,
    }, pose);
  },
};

const chem05LeChatelier = {
  id: 'chem05-le-chatelier',
  subject: 'chemistry',
  kind: 'example',
  chapter: 5,
  sectionCode: '5.8',
  kicker: 'Ch 5 · Dynamic Equilibrium',
  title: 'Disturbing equilibrium: N₂ + 3H₂ ⇌ 2NH₃ under higher pressure',
  prompt: 'Squeeze {given:N_2(g) + 3H_2(g)} ({moves:4 gas moles}) ⇌ {proven:2NH_3(g)} ({proven:2 gas moles}) into higher pressure.',
  sayBack: 'Higher pressure favours the side with fewer gas molecules, shifting equilibrium right toward 2 NH₃ to relieve the crowding.',
  steps: [
    {
      id: 'moles',
      label: 'Count gas molecules on each side',
      math: '\\text{Left: } 1 + 3 = {moves:4\\text{ gas mol}}  \\rightleftharpoons  \\text{Right: } {proven:2\\text{ gas mol}}',
      reason: 'More gas molecules in the same container create higher pressure.',
      caption: 'Four reactant gas molecules collapse into only two ammonia molecules.',
    },
    {
      id: 'shift',
      kind: 'answer',
      label: 'Equilibrium shifts right to relieve the extra pressure',
      math: '\\text{Higher } P -> \\text{shifts toward fewer gas moles } ({proven:2NH_3})',
      reason: 'Le Chatelier’s principle: the system partially counteracts the imposed squeeze.',
      caption: 'Raising pressure shifts the balance right, raising ammonia yield.',
    },
  ],
  renderDiagram(pose) {
    return drawReactionBalance({
      ariaLabel: 'Haber equilibrium shifting from 4 gas moles to 2 gas moles',
      banner: 'HIGHER PRESSURE FAVOURS FEWER GAS MOLECULES',
      badges: [{ text: '4 gas mol ⇌ 2 gas mol', role: 'proven' }],
      arrow: '⇌',
      left: [
        { label: 'N₂ + 3 H₂ (4 mol)', count: 4, role: 'moves', atoms: [{ r: 6 }] },
      ],
      right: [
        { label: '2 NH₃ (2 mol)', count: 2, role: 'proven', atoms: [{ r: 8 }] },
      ],
    }, pose);
  },
};

const chem05BondEnergyTrap = {
  id: 'chem05-bond-energy-trap',
  subject: 'chemistry',
  kind: 'mistake',
  chapter: 5,
  sectionCode: '5.2',
  kicker: 'Ch 5 · Watch Out',
  title: 'Breaking chemical bonds ALWAYS absorbs energy, never releases it',
  ctaLabel: 'See why breaking bonds costs energy',
  prompt: 'Pull two stuck magnets (or two bonded atoms) apart.',
  sayBack: 'Stuck magnets take work to pull apart and click with energy when snapping together; chemical bonds work the exact same way.',
  steps: [
    {
      id: 'trap',
      kind: 'mistake',
      label: 'Tempting mistake: thinking fuel releases energy when bonds break',
      math: '\\text{Break bond} \\neq {moves:\\text{energy released}}',
      reason: 'If breaking bonds released energy, every molecule in your body would fall apart spontaneously.',
      caption: 'Pulling attracted atoms apart always requires energy input.',
    },
    {
      id: 'fix',
      kind: 'answer',
      label: 'Energy comes out when stronger NEW product bonds form',
      math: '\\text{Break: } {moves:+E\\text{ (in)}}  \\mid  \\text{Make: } {proven:-E\\text{ (out)}}',
      reason: 'Fuel burns hot because forming tight CO₂ and H₂O bonds pays back far more energy than breaking fuel bonds cost.',
      caption: 'Breaking costs energy; snapping stronger new bonds together releases the heat.',
    },
  ],
  renderDiagram(pose) {
    return drawEnthalpyProfile({
      ariaLabel: 'Breaking bonds climbs up; forming stronger product bonds drops down',
      banner: 'BREAK = CLIMB UP (+) · MAKE = DROP DOWN (−)',
      badges: [{ text: 'Breaking ALWAYS absorbs energy', role: 'proven' }],
      eaLabel: 'Break bonds (+ in)',
      dhLabel: 'Make bonds (− out)',
      exo: true,
    }, pose);
  },
};

const chem05EqEqualTrap = {
  id: 'chem05-eq-equal-trap',
  subject: 'chemistry',
  kind: 'mistake',
  chapter: 5,
  sectionCode: '5.7',
  kicker: 'Ch 5 · Watch Out',
  title: 'At equilibrium, rates are equal — amounts are usually NOT 50:50',
  ctaLabel: 'See equal rates vs equal amounts',
  prompt: 'A reversible reaction reaches dynamic equilibrium: {given:A} ⇌ {proven:B}.',
  sayBack: 'Equilibrium means forward rate equals reverse rate so concentrations stay constant, even if the mixture is 90% B and 10% A.',
  steps: [
    {
      id: 'trap',
      kind: 'mistake',
      label: 'Tempting mistake: assuming equilibrium means 50% reactants, 50% products',
      math: '\\text{Rate}_{\\text{fwd}} = \\text{Rate}_{\\text{rev}} \\neq {moves:50\\% : 50\\%}',
      reason: 'Just as a busy shop can hold 80 customers inside while 2 enter and 2 leave per minute.',
      caption: 'Equal entry and exit rates keep the count constant at any ratio.',
    },
    {
      id: 'fix',
      kind: 'answer',
      label: 'Equal opposing rates keep concentrations constant',
      math: '{stays:\\text{Rate}_{\\text{fwd}} = \\text{Rate}_{\\text{rev}}}  ->  {proven:[A], [B] \\text{ stay constant}}',
      reason: 'Neither reaction stops; both continue at identical speed.',
      caption: 'At equilibrium, forward and reverse speeds match so concentrations hold steady.',
    },
  ],
  renderDiagram(pose) {
    return drawBarModel({
      ariaLabel: 'Equilibrium with unequal constant amounts and equal forward/reverse rates',
      banner: 'EQUAL RATES · CONSTANT (NOT EQUAL) AMOUNTS',
      badges: [{ text: 'Fwd rate = Rev rate', role: 'proven' }],
      bars: [
        { label: 'Amounts', segments: [{ weight: 2, label: '20% A', role: 'given' }, { weight: 8, label: '80% B', role: 'proven' }] },
        { label: 'Rates', segments: [{ weight: 5, label: 'Fwd 5/s', role: 'stays' }, { weight: 5, label: 'Rev 5/s', role: 'stays' }] },
      ],
    }, pose);
  },
};

function makeMoleBridgeBoard(idx = 0) {
  const presets = [
    { mass: 4, M_in: 2, ratio: 1, M_out: 18, react: 'H_2', prod: 'H_2O' },
    { mass: 8, M_in: 2, ratio: 1, M_out: 18, react: 'H_2', prod: 'H_2O' },
    { mass: 24, M_in: 12, ratio: 1, M_out: 44, react: 'C', prod: 'CO_2' },
  ];
  const p = presets[idx % presets.length];
  const r = moleBridge(p.mass, p.M_in, p.ratio, p.M_out);
  return {
    id: 'chem06-mole-bridge',
    subject: 'chemistry',
    kind: 'example',
    chapter: 6,
    sectionCode: '6.3',
    kicker: 'Ch 6 · The Mole Bridge',
    title: 'Mass-to-mass stoichiometry via moles: grams → moles → grams',
    prompt: `Burn {given:${p.mass} g} of {given:${p.react}} (M = ${p.M_in}) in excess oxygen. Find the mass of {proven:${p.prod}} (M = ${p.M_out}) produced.`,
    sayBack: 'Never compare grams directly across a chemical equation: convert grams to moles first, apply the mole ratio, then convert back to grams.',
    variantCount: presets.length,
    makeVariant: makeMoleBridgeBoard,
    steps: [
      {
        id: 'moles',
        label: 'Step 1: Convert starting grams to moles (n = m ÷ M)',
        math: `n(${p.react}) = \\frac{${p.mass}\\text{ g}}{${p.M_in}\\text{ g/mol}} = {stays:${fmtChem(r.molesIn)}\\text{ mol}}`,
        reason: 'Chemical equations count particles (moles), not grams.',
        caption: `Divide ${p.mass} g by molar mass ${p.M_in} to get ${fmtChem(r.molesIn)} moles.`,
      },
      {
        id: 'mass',
        kind: 'answer',
        label: 'Step 2: Apply 1:1 mole ratio and multiply by product molar mass',
        math: `m(${p.prod}) = {stays:${fmtChem(r.molesOut)}\\text{ mol}} \\times ${p.M_out}\\text{ g/mol} = {proven:${fmtChem(r.massOutG)}\\text{ g}}`,
        reason: 'Each mole of product weighs M_out grams.',
        caption: `${fmtChem(r.molesOut)} moles times ${p.M_out} g/mol yields ${fmtChem(r.massOutG)} grams.`,
      },
    ],
    renderDiagram(pose) {
      return drawBarModel({
        ariaLabel: 'Three-step mole bridge from reactant mass to product mass',
        banner: 'GRAMS → MOLES → RATIO → GRAMS',
        badges: [{ text: `${p.mass} g → ${fmtChem(r.molesIn)} mol → ${fmtChem(r.massOutG)} g`, role: 'proven' }],
        bars: [
          { label: 'Reactant', segments: [{ weight: 3, label: `${p.mass} g`, role: 'given' }, { weight: 3, label: `${fmtChem(r.molesIn)} mol`, role: 'stays' }] },
          { label: 'Product', segments: [{ weight: 3, label: `${fmtChem(r.molesOut)} mol`, role: 'stays' }, { weight: 5, label: `${fmtChem(r.massOutG)} g`, role: 'proven' }] },
        ],
      }, pose);
    },
  };
}

const chem06LimitingTray = {
  id: 'chem06-limiting-tray',
  subject: 'chemistry',
  kind: 'example',
  chapter: 6,
  sectionCode: '6.4',
  kicker: 'Ch 6 · Limiting Reactant',
  title: 'Which reactant runs out first: 3 mol H₂ + 2 mol O₂?',
  prompt: 'React {given:3 mol H_2} with {moves:2 mol O_2} in {stays:2H_2 + O_2 -> 2H_2O}.',
  sayBack: 'The limiting reactant is the one that runs out first under the equation ratio, capping product yield even if you have more moles of it.',
  steps: [
    {
      id: 'need',
      label: 'Compare how much H₂ is needed per mole of O₂',
      math: '2\\text{ mol } O_2 \\text{ needs } {moves:4\\text{ mol } H_2}  \\text{ (we only have } {given:3\\text{ mol}}\\text{)}',
      reason: 'The recipe demands 2 H₂ for every 1 O₂.',
      caption: 'Using all 2 moles of O₂ would need 4 moles of H₂, yet only 3 are available.',
    },
    {
      id: 'predict-lim',
      kind: 'predict-gate',
      label: 'Identify the limiting reactant',
      math: '{given:3\\text{ mol } H_2} + {moves:2\\text{ mol } O_2}',
      reason: 'Remember: fewer moles does not automatically mean limiting.',
      caption: 'Pick which gas runs out first.',
      predict: {
        prompt: 'In 2H₂ + O₂ → 2H₂O with 3 mol H₂ and 2 mol O₂, which reactant limits the yield?',
        choices: [
          { id: 'h2', label: 'H₂ runs out first (3 mol makes only 3 mol H₂O)', role: 'proven', isCorrect: true, feedback: 'Spot on: H₂ is consumed twice as fast, leaving 0.5 mol of O₂ untouched.' },
          { id: 'o2', label: 'O₂, because 2 mol is smaller than 3 mol', role: 'moves', isCorrect: false, feedback: 'Compare against the 2:1 recipe: 3 ÷ 2 = 1.5 batches of H₂, versus 2 ÷ 1 = 2 batches of O₂.' },
        ],
      },
    },
    {
      id: 'yield',
      kind: 'answer',
      label: 'Calculate yield from the limiting reactant H₂',
      math: '{given:3\\text{ mol } H_2} -> {proven:3\\text{ mol } H_2O}  \\text{(0.5 mol } O_2 \\text{ left over)}',
      reason: 'Once H₂ hits zero, the reaction stops immediately.',
      caption: 'Three moles of H₂ produce 3 moles of water, with 0.5 moles of O₂ left in excess.',
    },
  ],
  renderDiagram(pose) {
    return drawReactionBalance({
      ariaLabel: 'Limiting reactant 3 mol H2 with 2 mol O2 leaving 0.5 mol O2 excess',
      banner: 'DIVIDE BY COEFFICIENT TO FIND LIMITING REACTANT',
      badges: [{ text: 'H₂ limits → 3 mol H₂O max', role: 'proven' }],
      left: [
        { label: '3 mol H₂ (limits)', count: 3, role: 'given', atoms: [{ dx: -5, r: 5 }, { dx: 5, r: 5 }] },
        { label: '2 mol O₂ (excess)', count: 2, role: 'moves', atoms: [{ dx: -7, r: 7 }, { dx: 7, r: 7 }] },
      ],
      right: [
        { label: '3 mol H₂O', count: 3, role: 'proven', atoms: [{ r: 7 }] },
      ],
    }, pose);
  },
};

const chem06Concentration = {
  id: 'chem06-concentration',
  subject: 'chemistry',
  kind: 'example',
  chapter: 6,
  sectionCode: '6.6',
  kicker: 'Ch 6 · Solution Concentration',
  title: 'Molar concentration in dm³: C = n ÷ V',
  prompt: 'Dissolve {given:0.10 mol} of NaCl in {moves:250 cm^3} of water. Find concentration in mol/dm³.',
  sayBack: 'Always convert volume from cm³ to dm³ by dividing by 1000 before computing C = n ÷ V.',
  steps: [
    {
      id: 'vol',
      label: 'Convert cm³ to dm³ (divide by 1000)',
      math: 'V = \\frac{250}{1000} = {moves:0.25\\text{ dm}^3}',
      reason: 'One cubic decimetre equals 1000 cm³ (1 litre).',
      caption: 'Two hundred and fifty cm³ is 0.25 dm³.',
    },
    {
      id: 'conc',
      kind: 'answer',
      label: 'Divide moles by volume in dm³',
      math: 'C = \\frac{0.10\\text{ mol}}{0.25\\text{ dm}^3} = {proven:0.40\\text{ mol/dm}^3}',
      reason: 'Four 250 cm³ portions make 1 dm³, holding 4 × 0.10 = 0.40 moles.',
      caption: 'Dividing 0.10 moles by 0.25 dm³ gives 0.40 moles per decimetre cubed.',
    },
  ],
  renderDiagram(pose) {
    const r = concentrationCalc(0.1, 250);
    return drawParticleBox({
      ariaLabel: 'Concentration of 0.10 mol solute in 0.25 dm3 solution',
      banner: 'CONVERT cm³ → dm³ (÷ 1000) FIRST',
      badges: [{ text: `C = ${r.conc} mol/dm³`, role: 'proven' }],
      boxes: [
        { label: '250 cm³ (0.25 dm³)', sub: '0.10 mol NaCl', count: 4, role: 'given' },
        { label: 'Scaled to 1 dm³', sub: '0.40 mol / dm³', count: 16, role: 'proven' },
      ],
    }, pose);
  },
};

const chem06CoeffMolarMassTrap = {
  id: 'chem06-coeff-molar-mass-trap',
  subject: 'chemistry',
  kind: 'mistake',
  chapter: 6,
  sectionCode: '6.3',
  kicker: 'Ch 6 · Watch Out',
  title: 'Why the molar mass of 2 H₂O is still 18 g/mol, never 36',
  ctaLabel: 'Check molar mass vs coefficient',
  prompt: 'In {stays:2H_2 + O_2 -> 2H_2O}, someone uses M = {moves:36 g/mol} for water.',
  sayBack: 'Molar mass M is the mass of ONE mole of H₂O (18 g/mol); the leading 2 belongs in the mole-ratio step, never inside M.',
  steps: [
    {
      id: 'trap',
      kind: 'mistake',
      label: 'Tempting mistake: multiplying M by the balancing coefficient',
      math: 'M(H_2O) \\neq 2 \\times 18 = {moves:36\\text{ g/mol}}',
      reason: 'Multiplying M by 2 and ALSO using the 2:1 ratio double-counts the coefficient.',
      caption: 'One mole of water molecules always weighs 18 grams, regardless of the equation.',
    },
    {
      id: 'fix',
      kind: 'answer',
      label: 'Keep M = 18 g/mol for 1 mole; use 2 only for mole ratio',
      math: '{stays:M(H_2O) = 18\\text{ g/mol}},  \\text{then } 2\\text{ mol} \\times 18 = {proven:36\\text{ g total}}',
      reason: 'Separating molar mass from mole ratio prevents double-counting every time.',
      caption: 'Molar mass stays 18 g/mol; two moles then weigh 36 grams.',
    },
  ],
  renderDiagram(pose) {
    return drawBarModel({
      ariaLabel: 'Molar mass of one mole H2O is always 18 g/mol',
      banner: 'M = MASS OF 1 MOLE · NEVER INCLUDE COEFFICIENT',
      badges: [{ text: 'M(H₂O) = 18 g/mol always', role: 'proven' }],
      bars: [
        { label: '1 mol H₂O', segments: [{ weight: 18, label: 'M = 18 g/mol', role: 'given' }] },
        { label: '2 mol H₂O', segments: [{ weight: 18, label: '18 g', role: 'proven' }, { weight: 18, label: '18 g', role: 'proven' }] },
      ],
    }, pose);
  },
};

const chem06MassRatioTrap = {
  id: 'chem06-mass-ratio-trap',
  subject: 'chemistry',
  kind: 'mistake',
  chapter: 6,
  sectionCode: '6.7',
  kicker: 'Ch 6 · Watch Out',
  title: 'A 2:1 mole ratio does NOT mean 2 grams react with 1 gram',
  ctaLabel: 'See mole ratio vs gram ratio',
  prompt: 'In {stays:2H_2 + O_2 -> 2H_2O}, compare {given:2 g H_2} with {moves:1 g O_2}.',
  sayBack: 'One O₂ molecule is 16 times heavier than one H₂ molecule, so 2 moles H₂ (4 g) actually need 1 mole O₂ (32 g).',
  steps: [
    {
      id: 'trap',
      kind: 'mistake',
      label: 'Tempting mistake: reading 2:1 coefficients as grams',
      math: '2\\text{ mol } H_2 : 1\\text{ mol } O_2  \\neq  {moves:2\\text{ g} : 1\\text{ g}}',
      reason: 'Different molecules have wildly different weights, like comparing ping-pong balls with bowling balls.',
      caption: 'Equations count molecules, not grams.',
    },
    {
      id: 'fix',
      kind: 'answer',
      label: 'Convert each mole count into its own molar mass',
      math: '(2 \\times 2\\text{ g } H_2) + (1 \\times 32\\text{ g } O_2) -> {proven:36\\text{ g } H_2O}',
      reason: '4 g of light H₂ reacts completely with 32 g of heavy O₂.',
      caption: 'The true reacting mass ratio is 4 g hydrogen to 32 g oxygen (1 : 8 by mass).',
    },
  ],
  renderDiagram(pose) {
    return drawBarModel({
      ariaLabel: 'Comparing 2:1 mole ratio with 4g:32g mass ratio',
      banner: '2:1 BY MOLES = 4 g : 32 g BY MASS',
      badges: [{ text: 'O₂ weighs 16× as much as H₂', role: 'proven' }],
      bars: [
        { label: 'Moles (2:1)', segments: [{ weight: 2, label: '2 mol H₂', role: 'given' }, { weight: 1, label: '1 mol O₂', role: 'moves' }] },
        { label: 'Grams (1:8)', segments: [{ weight: 1, label: '4 g', role: 'given' }, { weight: 8, label: '32 g O₂', role: 'proven' }] },
      ],
    }, pose);
  },
};

export const BOARDS = {
  'chem04-balance-water': chem04BalanceWater,
  'chem04-net-ionic': chem04NetIonic,
  'chem04-subscript-trap': chem04SubscriptTrap,
  'chem04-open-flask-trap': chem04OpenFlaskTrap,
  'chem05-bond-enthalpy': makeBondEnthalpyBoard(0),
  'chem05-catalyst-pathway': chem05CatalystPathway,
  'chem05-le-chatelier': chem05LeChatelier,
  'chem05-bond-energy-trap': chem05BondEnergyTrap,
  'chem05-eq-equal-trap': chem05EqEqualTrap,
  'chem06-mole-bridge': makeMoleBridgeBoard(0),
  'chem06-limiting-tray': chem06LimitingTray,
  'chem06-concentration': chem06Concentration,
  'chem06-coeff-molar-mass-trap': chem06CoeffMolarMassTrap,
  'chem06-mass-ratio-trap': chem06MassRatioTrap,
};
