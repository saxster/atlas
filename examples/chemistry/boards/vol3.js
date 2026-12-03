// examples/chemistry/boards/vol3.js — Volume III Chemistry Boards (Ch 7–11: 16 boards = 10 worked examples + 6 misconception micro-boards).

import { drawBarModel } from '@saxster/atlas/board_diagrams.js';
import {
  drawPhTitration,
  drawParticleBox,
  drawElectroCell,
  drawReactionBalance,
  drawPeriodicTrend,
  drawCarbonSkeleton,
} from '@saxster/atlas/chem_board_diagrams.js';
import { titrationOneToOne, phConcentrationRatio, carbonToCO2, fmtChem } from './model.js';

function makeTitrationBoard(idx = 0) {
  const presets = [
    { cAcid: 0.20, vAcid: 25, vBase: 20 },
    { cAcid: 0.10, vAcid: 30, vBase: 25 },
    { cAcid: 0.40, vAcid: 15, vBase: 20 },
  ];
  const p = presets[idx % presets.length];
  const r = titrationOneToOne(p.cAcid, p.vAcid, p.vBase);
  return {
    id: 'chem07-titration-calc',
    subject: 'chemistry',
    kind: 'example',
    chapter: 7,
    sectionCode: '7.4',
    kicker: 'Ch 7 · Neutralisation Titration',
    title: 'Finding unknown alkali concentration at equivalence',
    prompt: `{given:${p.vAcid} cm^3} of {given:${p.cAcid} mol/dm^3} HCl neutralises {moves:${p.vBase} cm^3} of NaOH (1:1). Find [NaOH].`,
    sayBack: 'At a 1:1 equivalence point, moles of H⁺ equal moles of OH⁻, so C₁V₁ = C₂V₂.',
    variantCount: presets.length,
    makeVariant: makeTitrationBoard,
    steps: [
      {
        id: 'moles',
        label: 'Find moles of acid (convert cm³ to dm³)',
        math: `n(HCl) = {given:${p.cAcid}} \\times \\frac{${p.vAcid}}{1000} = {stays:${fmtChem(r.moles, 4)}\\text{ mol}}`,
        reason: 'Moles equals concentration multiplied by volume in dm³.',
        caption: `The acid flask delivers ${fmtChem(r.moles, 4)} moles of hydrogen ions.`,
      },
      {
        id: 'cbase',
        kind: 'answer',
        label: 'Divide equal moles of NaOH by alkali volume in dm³',
        math: `C(NaOH) = \\frac{${fmtChem(r.moles, 4)}}{${fmtChem(p.vBase / 1000, 3)}} = {proven:${fmtChem(r.cBase, 3)}\\text{ mol/dm}^3}`,
        reason: 'In 1:1 HCl + NaOH → NaCl + H₂O, moles of base equal moles of acid.',
        caption: `Dividing by ${fmtChem(p.vBase / 1000, 3)} dm³ gives ${fmtChem(r.cBase, 3)} moles per decimetre cubed.`,
      },
    ],
    renderDiagram(pose) {
      return drawPhTitration({
        ariaLabel: 'Strong acid-strong base titration curve reaching pH 7 equivalence',
        banner: 'EQUIVALENCE · MOLES H⁺ = MOLES OH⁻',
        badges: [{ text: `[NaOH] = ${fmtChem(r.cBase, 3)} mol/dm³`, role: 'proven' }],
        mode: 'curve',
        eqVol: p.vBase,
        maxVol: 45,
        eqLabel: `Eq (${p.vBase} cm³, pH 7)`,
      }, pose);
    },
  };
}

const chem07PhTenfold = {
  id: 'chem07-ph-tenfold',
  subject: 'chemistry',
  kind: 'example',
  chapter: 7,
  sectionCode: '7.3',
  kicker: 'Ch 7 · Logarithmic pH Scale',
  title: 'Why pH 3 has 100× more H⁺ ions than pH 5',
  prompt: 'Compare vinegar at {moves:pH 3} with rainwater at {given:pH 5}.',
  sayBack: 'Each single pH step multiplies or divides H⁺ concentration by 10, so a 2-unit drop means 10² = 100× more H⁺ ions.',
  steps: [
    {
      id: 'predict-ph',
      kind: 'predict-gate',
      label: 'Predict how many times more acidic pH 3 is than pH 5',
      math: '\\Delta\\text{pH} = 5 - 3 = {stays:2\\text{ units}}',
      reason: 'pH is a base-10 logarithm, not a linear ruler.',
      caption: 'Decide how much higher H⁺ concentration is at pH 3 than at pH 5.',
      predict: {
        prompt: 'Compared to pH 5, a solution at pH 3 has how many times the H⁺ ion concentration?',
        choices: [
          { id: '100x', label: '100× more H⁺ ions (10 × 10)', role: 'proven', isCorrect: true, feedback: 'Exactly: each pH unit downward multiplies H⁺ by 10, so two units multiply by 100.' },
          { id: '2x', label: '2× more H⁺ ions', role: 'moves', isCorrect: false, feedback: 'The pH scale is logarithmic: subtracting 1 multiplies H⁺ by 10, not adds 1.' },
        ],
      },
    },
    {
      id: 'pow',
      kind: 'answer',
      label: 'Raise 10 to the pH difference',
      math: '\\frac{[H^+]_{pH 3}}{[H^+]_{pH 5}} = \\frac{10^{-3}}{10^{-5}} = 10^2 = {proven:100\\times}',
      reason: 'Lower pH always means higher H⁺ concentration.',
      caption: 'Ten to the power 2 equals 100 times more hydrogen ions.',
    },
  ],
  renderDiagram(pose) {
    const r = phConcentrationRatio(3, 5);
    return drawPhTitration({
      ariaLabel: 'Logarithmic pH ladder showing 100x H+ jump from pH 5 to pH 3',
      banner: 'LOGARITHMIC SCALE · EACH pH STEP = ×10 [H⁺]',
      badges: [{ text: `pH 5 → pH 3 = ${r.factor}× [H⁺]`, role: 'proven' }],
      mode: 'ladder',
      fromPh: 5,
      toPh: 3,
      jumpLabel: '×100 [H⁺] (2 steps)',
    }, pose);
  },
};

const chem07BufferReserve = {
  id: 'chem07-buffer-reserve',
  subject: 'chemistry',
  kind: 'example',
  chapter: 7,
  sectionCode: '7.5',
  kicker: 'Ch 7 · Buffers',
  title: 'How blood buffers absorb extra acid without crashing pH',
  prompt: 'Add a splash of {moves:H^+} into bicarbonate buffer ({given:H_2CO_3} / {proven:HCO_3^-}).',
  sayBack: 'A buffer holds both a weak acid and its conjugate base reserve so added H⁺ or OH⁻ gets mopped up before pH swings.',
  steps: [
    {
      id: 'mop',
      label: 'Conjugate base HCO₃⁻ captures incoming H⁺ ions',
      math: '{moves:H^+} + {proven:HCO_3^-} \\rightleftharpoons {given:H_2CO_3}',
      reason: 'Free H⁺ ions are converted into weakly ionised carbonic acid.',
      caption: 'Bicarbonate ions soak up added H⁺, preventing a dangerous pH drop.',
    },
    {
      id: 'steady',
      kind: 'answer',
      label: 'Blood stays safely inside pH 7.35–7.45',
      math: '\\text{Added } H^+ \\text{ absorbed}  ->  {proven:\\text{pH stays near 7.4}}',
      reason: 'Buffer equilibrium resists pH jumps in either direction until one reserve runs dry.',
      caption: 'Because the conjugate base absorbs incoming H⁺, blood pH holds steady near 7.4.',
    },
  ],
  renderDiagram(pose) {
    return drawBarModel({
      ariaLabel: 'Buffer reserves absorbing added H+ to keep pH steady',
      banner: 'BUFFER RESERVES MOP UP ADDED H⁺ OR OH⁻',
      badges: [{ text: 'Blood pH stays ~7.4', role: 'proven' }],
      bars: [
        { label: 'Weak acid', segments: [{ weight: 4, label: 'H₂CO₃', role: 'given' }] },
        { label: 'Base reserve', segments: [{ weight: 6, label: 'HCO₃⁻ mops H⁺', role: 'proven' }] },
      ],
    }, pose);
  },
};

const chem07StrongConcTrap = {
  id: 'chem07-strong-conc-trap',
  subject: 'chemistry',
  kind: 'mistake',
  chapter: 7,
  sectionCode: '7.2',
  kicker: 'Ch 7 · Watch Out',
  title: 'Diluting a strong acid never turns it into a weak acid',
  ctaLabel: 'See strong vs concentrated',
  prompt: 'Add water to {given:HCl(aq)} until its concentration drops from 2.0 to {moves:0.01 mol/dm^3}.',
  sayBack: 'Strength means fraction of molecules ionised (100% for HCl); concentration means total moles per dm³. Adding water dilutes HCl, yet every molecule still splits 100%.',
  steps: [
    {
      id: 'trap',
      kind: 'mistake',
      label: 'Tempting mistake: mixing up dilute with weak',
      math: '\\text{Dilute HCl} \\neq {moves:\\text{weak acid}}',
      reason: 'Diluting spaces ions out; it never makes H⁺ and Cl⁻ re-bond into HCl molecules.',
      caption: 'Watering down hydrochloric acid makes it dilute, never weak.',
    },
    {
      id: 'fix',
      kind: 'answer',
      label: 'Keep two axes separate: strength (% split) vs concentration (mol/dm³)',
      math: 'HCl -> {proven:100\\%\\text{ split (strong, dilute)}}  \\mid  CH_3COOH -> {stays:<5\\%\\text{ split (weak)}}',
      reason: 'Vinegar can be concentrated yet still weak; 0.01 M HCl is dilute yet still strong.',
      caption: 'Every HCl molecule stays 100% ionised even in a dilute beaker.',
    },
  ],
  renderDiagram(pose) {
    return drawParticleBox({
      ariaLabel: 'Comparing dilute strong acid (100% split) vs concentrated weak acid (mostly intact)',
      banner: 'STRENGTH = % IONISED · CONCENTRATION = MOLES PER dm³',
      badges: [{ text: 'Dilute HCl is STILL 100% strong', role: 'proven' }],
      midSymbol: 'vs',
      boxes: [
        { label: 'Dilute HCl (strong)', sub: 'Few, 100% split', count: 4, role: 'proven', splitCount: 4 },
        { label: 'Conc. vinegar (weak)', sub: 'Many, mostly intact', count: 10, role: 'given', bonded: true, splitCount: 1 },
      ],
    }, pose);
  },
};

const chem08RedoxElectrons = {
  id: 'chem08-redox-electrons',
  subject: 'chemistry',
  kind: 'example',
  chapter: 8,
  sectionCode: '8.2',
  kicker: 'Ch 8 · Redox & Electrons',
  title: 'Balancing electron transfer: Mg + 2Ag⁺ → Mg²⁺ + 2Ag',
  prompt: 'Magnesium metal dips into silver nitrate solution ({given:Ag^+}). Track the electrons.',
  sayBack: 'Oxidation loses electrons (OIL), reduction gains electrons (RIG), and total electrons lost must equal total electrons gained.',
  steps: [
    {
      id: 'ox',
      label: 'Each Mg atom loses 2 electrons (oxidation)',
      math: 'Mg -> {moves:Mg^{2+} + 2e^-}',
      reason: 'Magnesium sits higher in the reactivity series than silver.',
      caption: 'One magnesium atom releases two electrons into the silver ions.',
    },
    {
      id: 'predict-ag',
      kind: 'predict-gate',
      label: 'Predict how many Ag⁺ ions receive those 2 electrons',
      math: 'Ag^+ + e^- -> Ag',
      reason: 'Each silver ion only accepts 1 electron.',
      caption: 'Balance the electron budget between Mg and Ag⁺.',
      predict: {
        prompt: 'One Mg atom gives up 2 electrons. How many Ag⁺ ions are reduced to silver metal?',
        choices: [
          { id: 'two', label: '2 Ag⁺ ions (2 × 1 e⁻ = 2 e⁻)', role: 'proven', isCorrect: true, feedback: 'Spot on: charge balances too (+2 on the left matches +2 on the right).' },
          { id: 'one', label: '1 Ag⁺ ion', role: 'moves', isCorrect: false, feedback: 'One Ag⁺ takes only 1 electron, leaving 1 stray electron unaccounted for.' },
        ],
      },
    },
    {
      id: 'sum',
      kind: 'answer',
      label: 'Combine half-equations so electrons cancel cleanly',
      math: '{given:Mg} + {moves:2Ag^+} -> {proven:Mg^{2+} + 2Ag}  \\text{(net charge +2 both sides)}',
      reason: 'Both atoms and total electric charge are conserved.',
      caption: 'One magnesium reacts with two silver ions to form Mg²⁺ and two silver atoms.',
    },
  ],
  renderDiagram(pose) {
    return drawReactionBalance({
      ariaLabel: 'Electron transfer from one Mg to two Ag+ ions',
      banner: 'OIL RIG · ELECTRONS LOST = ELECTRONS GAINED',
      badges: [{ text: '2 e⁻ transferred · charge +2 both sides', role: 'proven' }],
      left: [
        { label: 'Mg (0)', count: 1, role: 'given', atoms: [{ r: 10 }] },
        { label: '2 Ag⁺', count: 2, role: 'moves', atoms: [{ r: 8 }] },
      ],
      right: [
        { label: 'Mg²⁺', count: 1, role: 'moves', atoms: [{ r: 9 }] },
        { label: '2 Ag (0)', count: 2, role: 'proven', atoms: [{ r: 8 }] },
      ],
      inventory: [
        { element: 'Electrons', left: 2, right: 2 },
        { element: 'Total charge', left: '+2', right: '+2' },
      ],
    }, pose);
  },
};

const chem08DaniellCell = {
  id: 'chem08-daniell-cell',
  subject: 'chemistry',
  kind: 'example',
  chapter: 8,
  sectionCode: '8.4',
  kicker: 'Ch 8 · Electrochemical Cells',
  title: 'Daniell cell: electrons in the wire, ions in the salt bridge',
  prompt: 'Connect a zinc half-cell ({moves:Zn/Zn^{2+}}) to a copper half-cell ({given:Cu^{2+}/Cu}) with a wire and salt bridge.',
  sayBack: 'Zinc oxidises and sends electrons through the outer wire to copper, while salt-bridge ions flow into the beakers to keep both solutions neutral.',
  steps: [
    {
      id: 'wire',
      label: 'Electrons travel through the metal wire from Zn to Cu',
      math: 'Zn -> Zn^{2+} + {moves:2e^-\\text{ (outer wire)}} -> Cu^{2+} + 2e^- -> {proven:Cu}',
      reason: 'Zinc donates electrons more readily than copper, creating ~1.1 V.',
      caption: 'Electrons flow externally through the wire from the zinc anode to the copper cathode.',
    },
    {
      id: 'bridge',
      kind: 'answer',
      label: 'Salt-bridge ions keep each beaker electrically neutral',
      math: 'NO_3^- -> \\text{Zn beaker},  K^+ -> \\text{Cu beaker}',
      reason: 'Without ion migration, charge build-up would halt the cell in a split second.',
      caption: 'Ions move through the salt bridge to balance charge so current keeps flowing.',
    },
  ],
  renderDiagram(pose) {
    return drawElectroCell({
      ariaLabel: 'Zinc-copper Daniell cell showing electrons in wire and ions in salt bridge',
      banner: 'WIRE CARRIES ELECTRONS · SALT BRIDGE CARRIES IONS',
      badges: [{ text: 'Zn/Cu cell ≈ 1.10 V', role: 'proven' }],
      anodeLabel: 'Zn → Zn²⁺ + 2e⁻',
      cathodeLabel: 'Cu²⁺ + 2e⁻ → Cu',
      wireLabel: '2e⁻ move through wire →',
      bridgeLabel: 'K⁺ / NO₃⁻ ions balance beakers',
    }, pose);
  },
};

const chem08SaltBridgeTrap = {
  id: 'chem08-salt-bridge-trap',
  subject: 'chemistry',
  kind: 'mistake',
  chapter: 8,
  sectionCode: '8.4',
  kicker: 'Ch 8 · Watch Out',
  title: 'Electrons NEVER swim through water or the salt bridge',
  ctaLabel: 'Check what flows where',
  prompt: 'Trace a complete electrical circuit through a galvanic cell.',
  sayBack: 'Free electrons move strictly inside solid metal wires and electrodes; aqueous solutions and salt bridges conduct exclusively by moving ions.',
  steps: [
    {
      id: 'trap',
      kind: 'mistake',
      label: 'Tempting mistake: drawing electrons looping back through the salt bridge',
      math: '\\text{Salt bridge} \\neq {moves:\\text{electron tunnel}}',
      reason: 'Bare electrons do not float freely through aqueous salt water.',
      caption: 'Electrons stay inside the metal wire and never swim through the salt bridge.',
    },
    {
      id: 'fix',
      kind: 'answer',
      label: 'Metals conduct via electrons; solutions conduct via ions',
      math: '\\text{Wire: } {moves:e^-}  \\mid  \\text{Salt bridge: } {proven:\\text{mobile ions (K}^+, \\text{NO}_3^-\\text{)}}',
      reason: 'Moving ions complete the charge circuit without a single electron entering the water.',
      caption: 'Electrons travel in the metal wire while ions carry charge across the salt bridge.',
    },
  ],
  renderDiagram(pose) {
    return drawElectroCell({
      ariaLabel: 'Electrons restricted to wire while ions travel through salt bridge',
      banner: 'ZERO ELECTRONS IN SOLUTION · IONS COMPLETE THE LOOP',
      badges: [{ text: 'Wire = e⁻ · Solution = ions', role: 'proven' }],
      wireLabel: 'e⁻ ONLY in solid metal wire',
      bridgeLabel: 'IONS ONLY in salt bridge (no e⁻)',
    }, pose);
  },
};

const chem09ZeffShrink = {
  id: 'chem09-zeff-shrink',
  subject: 'chemistry',
  kind: 'example',
  chapter: 9,
  sectionCode: '9.1',
  kicker: 'Ch 9 · Periodic Trends',
  title: 'Why atoms SHRINK as you move left to right across a period',
  prompt: 'Move across Period 2 from lithium ({given:3 p^+}) to fluorine ({proven:9 p^+}).',
  sayBack: 'Across a row, electrons enter the SAME shell while nuclear proton pull climbs steadily, drawing the outer shell tighter.',
  steps: [
    {
      id: 'predict-rad',
      kind: 'predict-gate',
      label: 'Predict whether fluorine is larger or smaller than lithium',
      math: 'Li (3 p^+, 2\\text{ shells})  \\text{ vs }  F (9 p^+, 2\\text{ shells})',
      reason: 'Count both the number of shells AND the positive charge pulling them inward.',
      caption: 'Decide which atom has the smaller radius.',
      predict: {
        prompt: 'Fluorine has 9 protons and 9 electrons in 2 shells; lithium has 3 of each in 2 shells. Which atom is smaller?',
        choices: [
          { id: 'f', label: 'Fluorine is smaller (9 protons pull the 2nd shell tighter)', role: 'proven', isCorrect: true, feedback: 'Exactly: stronger effective nuclear charge pulls the same shell much closer.' },
          { id: 'li', label: 'Lithium is smaller because it has fewer electrons', role: 'moves', isCorrect: false, feedback: 'Extra electrons in the same shell barely shield each other, so the extra protons win and shrink the atom.' },
        ],
      },
    },
    {
      id: 'shrink',
      kind: 'answer',
      label: 'Higher effective nuclear charge Z_eff pulls the same shell inward',
      math: 'Z_{\\text{eff}}: Li (+1) -> F ({proven:+7})  ->  r_{F} < r_{Li}',
      reason: 'Radius jumps larger only when you step DOWN to a brand-new outer shell.',
      caption: 'More protons pulling on the same shell shrink fluorine to less than half lithium’s radius.',
    },
  ],
  renderDiagram(pose) {
    return drawPeriodicTrend({
      ariaLabel: 'Atomic radius shrinking from lithium to fluorine across Period 2',
      banner: 'ACROSS A PERIOD · SAME SHELL + MORE PROTONS = SMALLER',
      badges: [{ text: 'Li (152 pm) → F (64 pm)', role: 'proven' }],
      mode: 'radii',
    }, pose);
  },
};

const chem09IeCliff = {
  id: 'chem09-ie-cliff',
  subject: 'chemistry',
  kind: 'example',
  chapter: 9,
  sectionCode: '9.2',
  kicker: 'Ch 9 · Ionisation Energy',
  title: 'Reading the massive ionisation cliff to spot shell structure',
  prompt: 'Sodium’s first ionisation energy is {given:496 kJ/mol}, and its second leaps to {moves:4562 kJ/mol}.',
  sayBack: 'A giant jump between successive ionisation energies reveals you just finished the outer valence shell and hit a tightly held inner core shell.',
  steps: [
    {
      id: 'first',
      label: '1st electron sits alone in outer shell 3',
      math: 'Na (2,8,1) -> Na^+ (2,8) + e^-  \\text{(costs } {given:496\\text{ kJ/mol}}\\text{)}',
      reason: 'Shielded by 10 inner electrons, the single 3rd-shell electron is far from the nucleus.',
      caption: 'Removing sodium’s lone outer electron costs 496 kJ/mol.',
    },
    {
      id: 'cliff',
      kind: 'answer',
      label: '2nd electron comes from inner shell 2: 9× harder',
      math: 'Na^+ (2,8) -> Na^{2+} (2,7) + e^-  \\text{(costs } {moves:4562\\text{ kJ/mol}}\\text{)}',
      reason: 'Shell 2 sits much closer to all 11 protons with far less shielding.',
      caption: 'The 9-fold jump after the 1st electron proves sodium sits in Group 1.',
    },
  ],
  renderDiagram(pose) {
    return drawPeriodicTrend({
      ariaLabel: 'Successive ionisation energy cliff for sodium after 1st valence electron',
      banner: 'GIANT IONISATION CLIFF = NEW INNER CORE SHELL',
      badges: [{ text: 'Cliff after 1st e⁻ → Group 1 (Na)', role: 'proven' }],
      mode: 'ie',
    }, pose);
  },
};

const chem09LoseEnergyTrap = {
  id: 'chem09-lose-energy-trap',
  subject: 'chemistry',
  kind: 'mistake',
  chapter: 9,
  sectionCode: '9.2',
  kicker: 'Ch 9 · Watch Out',
  title: 'Removing an electron from sodium ALWAYS costs energy',
  ctaLabel: 'Check the sign of ionisation energy',
  prompt: 'Pull an electron off a gaseous sodium atom: {given:Na(g)} → {moves:Na^+(g) + e^-}.',
  sayBack: 'Negative electrons are attracted to positive nuclei; every single ionisation energy of every element is positive (endothermic).',
  steps: [
    {
      id: 'trap',
      kind: 'mistake',
      label: 'Tempting mistake: thinking metals release energy by losing electrons',
      math: 'IE_1(Na) \\neq {moves:\\text{negative}}',
      reason: 'Opposite charges always attract, so pulling an electron away requires work.',
      caption: 'Even alkali metals never eject electrons for free.',
    },
    {
      id: 'fix',
      kind: 'answer',
      label: 'All ionisation energies are positive (+kJ/mol)',
      math: 'IE_1(Na) = {proven:+496\\text{ kJ/mol (endothermic)}}',
      reason: 'Sodium is reactive because +496 is relatively low, never negative.',
      caption: 'Ionising sodium costs +496 kJ/mol, far less than most other metals.',
    },
  ],
  renderDiagram(pose) {
    return drawBarModel({
      ariaLabel: 'Positive ionisation energy costs for Na and Cl',
      banner: 'ALL IONISATION ENERGIES ARE POSITIVE (+)',
      badges: [{ text: 'Low cost (+496), never negative', role: 'proven' }],
      bars: [
        { label: 'Na (1st IE)', segments: [{ weight: 5, label: '+496 kJ/mol', role: 'proven' }] },
        { label: 'Cl (1st IE)', segments: [{ weight: 12, label: '+1251 kJ/mol', role: 'given' }] },
      ],
    }, pose);
  },
};

const chem10IsomersC4H10 = {
  id: 'chem10-isomers-c4h10',
  subject: 'chemistry',
  kind: 'example',
  chapter: 10,
  sectionCode: '10.4',
  kicker: 'Ch 10 · Organic Isomers',
  title: 'Same formula C₄H₁₀, different shape, different boiling point',
  prompt: 'Compare straight-chain {given:n-butane} (bp −0.5 °C) with branched {moves:isobutane} (bp −11.7 °C).',
  sayBack: 'Structural isomers share identical atoms yet differ in connectivity; straight chains pack with more surface contact, raising boiling point.',
  steps: [
    {
      id: 'predict-iso',
      kind: 'predict-gate',
      label: 'Predict which C₄H₁₀ isomer boils at a higher temperature',
      math: 'C_4H_{10}: \\text{straight chain vs compact branch}',
      reason: 'Dispersion attractions grow with surface-to-surface contact area.',
      caption: 'Compare how tightly long ribbons stack versus round balls.',
      predict: {
        prompt: 'Both isomers have formula C₄H₁₀. Which boils at a higher temperature?',
        choices: [
          { id: 'straight', label: 'Straight n-butane (more surface contact between chains)', role: 'proven', isCorrect: true, feedback: 'Right: straight chains lie closer along their length, giving stronger attractions (−0.5 °C vs −11.7 °C).' },
          { id: 'same', label: 'Exact same boiling point since both are C₄H₁₀', role: 'moves', isCorrect: false, feedback: 'Molecular shape controls how closely neighbours pack, shifting boiling point by over 11 °C.' },
        ],
      },
    },
    {
      id: 'shape',
      kind: 'answer',
      label: 'Connectivity and 3D shape control physical properties',
      math: '\\text{n-butane } ({given:-0.5\\circ\\text{C}}) > \\text{isobutane } ({moves:-11.7\\circ\\text{C}})',
      reason: 'Carbon’s 4-bond versatility turns one formula into distinct substances.',
      caption: 'Straight n-butane packs with greater contact area, boiling 11.2 °C higher.',
    },
  ],
  renderDiagram(pose) {
    return drawCarbonSkeleton({
      ariaLabel: 'Comparing straight n-butane and branched isobutane structural isomers',
      banner: 'SAME FORMULA C₄H₁₀ · SHAPE SETS BOILING POINT',
      badges: [{ text: 'n-butane −0.5 °C > isobutane −11.7 °C', role: 'proven' }],
      mode: 'isomers',
    }, pose);
  },
};

const chem10EsterLedger = {
  id: 'chem10-ester-ledger',
  subject: 'chemistry',
  kind: 'example',
  chapter: 10,
  sectionCode: '10.7',
  kicker: 'Ch 10 · Condensation & Esters',
  title: 'Making fruity ethyl ethanoate while accounting for H₂O',
  prompt: 'React {given:ethanoic acid (60 g)} with {moves:ethanol (46 g)} to form {proven:ethyl ethanoate + H_2O}.',
  sayBack: 'Condensation joins two organic molecules by removing one H₂O molecule; ester mass plus water mass equals exact reactant mass.',
  steps: [
    {
      id: 'condense',
      label: 'Clip –OH from the acid and –H from the alcohol to form H₂O',
      math: 'CH_3COOH + C_2H_5OH \\rightleftharpoons {proven:CH_3COOC_2H_5 + H_2O}',
      reason: 'The oxygen bridge links the two carbon skeletons into an ester.',
      caption: 'Joining the acid and alcohol clips out one water molecule.',
    },
    {
      id: 'ledger',
      kind: 'answer',
      label: 'Verify the atom and mass ledger (106 g = 106 g)',
      math: '{given:60\\text{ g}} + {moves:46\\text{ g}} = {proven:88\\text{ g ester} + 18\\text{ g } H_2O}',
      reason: 'Every C, H, and O atom is accounted for cleanly.',
      caption: 'Eighty-eight grams of ester plus 18 grams of water match the 106 grams of reactants.',
    },
  ],
  renderDiagram(pose) {
    return drawCarbonSkeleton({
      ariaLabel: 'Condensation of ethanoic acid and ethanol producing ester plus water',
      banner: 'CONDENSATION · JOINS CHAINS + RELEASES H₂O',
      badges: [{ text: '60 g + 46 g = 88 g + 18 g', role: 'proven' }],
      mode: 'condensation',
    }, pose);
  },
};

const chem10EsterMassTrap = {
  id: 'chem10-ester-mass-trap',
  subject: 'chemistry',
  kind: 'mistake',
  chapter: 10,
  sectionCode: '10.7',
  kicker: 'Ch 10 · Watch Out',
  title: 'Condensation produces H₂O alongside the ester — zero mass vanishes',
  ctaLabel: 'Check the missing 18 g',
  prompt: 'One mole of acid (60 g) + one mole of alcohol (46 g) yields only {given:88 g} of ester.',
  sayBack: 'The missing 18 g per mole is the H₂O condensation by-product, never destroyed matter.',
  steps: [
    {
      id: 'trap',
      kind: 'mistake',
      label: 'Tempting mistake: expecting 60 g + 46 g = 106 g of pure ester',
      math: 'M(\\text{ester}) = 88 \\neq {moves:106\\text{ g/mol}}',
      reason: 'Adding reactants directly ignores the water molecule clipped out during condensation.',
      caption: 'Forgetting water makes it look like 18 grams went missing.',
    },
    {
      id: 'fix',
      kind: 'answer',
      label: 'Subtract H₂O (18 g/mol) to get ester molar mass',
      math: '106 - {stays:18\\text{ (}H_2O\\text{)}} = {proven:88\\text{ g/mol ester}}',
      reason: 'Every polymerisation and esterification step conserves 100% of atoms.',
      caption: 'Count both products (88 g ester + 18 g water) and all 106 grams are conserved.',
    },
  ],
  renderDiagram(pose) {
    return drawCarbonSkeleton({
      ariaLabel: 'Mass conservation ledger for esterification including 18 g H2O',
      banner: '18 g/mol BECOMES H₂O · ZERO ATOMS LOST',
      badges: [{ text: '88 g ester + 18 g H₂O = 106 g', role: 'proven' }],
      mode: 'condensation',
    }, pose);
  },
};

const chem11OceanBuffer = {
  id: 'chem11-ocean-buffer',
  subject: 'chemistry',
  kind: 'example',
  chapter: 11,
  sectionCode: '11.1',
  kicker: 'Ch 11 · Ocean Carbon Equilibrium',
  title: 'How extra atmospheric CO₂ shifts seawater carbonate balance',
  prompt: 'Trace {given:CO_2(g) + H_2O(l)} ⇌ {moves:H_2CO_3(aq)} ⇌ {proven:H^+(aq) + HCO_3^-(aq)}.',
  sayBack: 'Rising atmospheric CO₂ pushes the ocean equilibrium right, adding H⁺ ions that consume carbonate CO₃²⁻ needed by corals and shells.',
  steps: [
    {
      id: 'dissolve',
      label: 'More CO₂ in air drives more dissolved carbonic acid',
      math: '{given:CO_2} + H_2O \\rightleftharpoons H_2CO_3 \\rightleftharpoons {moves:H^+} + HCO_3^-',
      reason: 'Le Chatelier’s principle shifts equilibrium toward products when reactant CO₂ rises.',
      caption: 'Higher CO₂ shifts ocean equilibrium right, raising hydrogen ion concentration.',
    },
    {
      id: 'shells',
      kind: 'answer',
      label: 'Extra H⁺ binds free carbonate ions needed for shells',
      math: '{moves:H^+} + {given:CO_3^{2-}} \\rightleftharpoons {proven:HCO_3^-}',
      reason: 'Shell-building sea creatures have less free CO₃²⁻ available for CaCO₃ skeletons.',
      caption: 'Extra H⁺ converts carbonate into bicarbonate, starving coral reefs of building blocks.',
    },
  ],
  renderDiagram(pose) {
    return drawPhTitration({
      ariaLabel: 'Ocean surface pH shifting from 8.2 toward 8.1',
      banner: 'CO₂ + H₂O ⇌ H⁺ + HCO₃⁻ · STILL ALKALINE, YET MORE H⁺',
      badges: [{ text: 'pH 8.2 → 8.1 ≈ +26% [H⁺]', role: 'moves' }],
      mode: 'ladder',
      minPh: 6,
      maxPh: 10,
      ticks: [6, 7, 8, 8.2, 9, 10],
      fromPh: 8.2,
      toPh: 8.1,
      jumpLabel: 'pH 8.2 → 8.1 (+26% H⁺)',
    }, pose);
  },
};

function makeCarbonMassBoard(idx = 0) {
  const presets = [
    { cKg: 1 },
    { cKg: 3 },
    { cKg: 6 },
  ];
  const p = presets[idx % presets.length];
  const r = carbonToCO2(p.cKg);
  return {
    id: 'chem11-carbon-mass',
    subject: 'chemistry',
    kind: 'example',
    chapter: 11,
    sectionCode: '11.2',
    kicker: 'Ch 11 · Carbon Accounting',
    title: 'Why burning 1 kg of carbon produces 3.67 kg of CO₂',
    prompt: `Burn {given:${p.cKg} kg} of carbon (M = 12) completely in air to form {proven:CO_2} (M = 44). Find the mass of CO₂ emitted.`,
    sayBack: 'Each carbon atom (12) grabs two heavier oxygen atoms (32) from the air, multiplying fuel carbon mass by 44 ÷ 12 = 3.67.',
    variantCount: presets.length,
    makeVariant: makeCarbonMassBoard,
    steps: [
      {
        id: 'ratio',
        label: 'Compare molar mass of CO₂ (44) to C (12)',
        math: '\\frac{M(CO_2)}{M(C)} = \\frac{12 + 32}{12} = \\frac{44}{12} = {stays:3.67}',
        reason: 'Two oxygen atoms from the air weigh 32 units for every 12 units of carbon.',
        caption: 'Oxygen pulled from the atmosphere makes CO₂ 3.67 times heavier than the carbon alone.',
      },
      {
        id: 'mass',
        kind: 'answer',
        label: 'Multiply carbon mass by 44 ÷ 12',
        math: `{given:${p.cKg}\\text{ kg C}} + {moves:${fmtChem(r.oxygenKg)}\\text{ kg } O_2} = {proven:${fmtChem(r.co2Kg)}\\text{ kg } CO_2}`,
        reason: 'Total mass is conserved because air supplied the extra oxygen.',
        caption: `${p.cKg} kg of carbon combines with ${fmtChem(r.oxygenKg)} kg of atmospheric oxygen to make ${fmtChem(r.co2Kg)} kg of CO₂.`,
      },
    ],
    renderDiagram(pose) {
      return drawBarModel({
        ariaLabel: 'Mass of carbon plus atmospheric oxygen equalling CO2 mass',
        banner: 'C (12) + O₂ FROM AIR (32) = CO₂ (44)',
        badges: [{ text: `${p.cKg} kg C → ${fmtChem(r.co2Kg)} kg CO₂`, role: 'proven' }],
        bars: [
          { label: 'Carbon', segments: [{ weight: 12, label: `${p.cKg} kg C`, role: 'given' }] },
          { label: 'CO₂ gas', segments: [{ weight: 12, label: 'C', role: 'given' }, { weight: 32, label: `+ ${fmtChem(r.oxygenKg)} kg O₂`, role: 'proven' }] },
        ],
      }, pose);
    },
  };
}

const chem11OceanAcidTrap = {
  id: 'chem11-ocean-acid-trap',
  subject: 'chemistry',
  kind: 'mistake',
  chapter: 11,
  sectionCode: '11.1',
  kicker: 'Ch 11 · Watch Out',
  title: 'Ocean acidification shifts pH from 8.2 to 8.1 — seawater is still alkaline',
  ctaLabel: 'Check the seawater pH number',
  prompt: 'Hear the phrase "ocean acidification" and check surface ocean pH.',
  sayBack: 'Acidification means moving toward lower pH (more H⁺), just as warming from −10 °C to −2 °C is warming even though it stays below zero.',
  steps: [
    {
      id: 'trap',
      kind: 'mistake',
      label: 'Tempting mistake: assuming seawater dropped below pH 7',
      math: '\\text{Acidification} \\neq {moves:\\text{seawater below pH 7}}',
      reason: 'Surface ocean pH stays around 8.1 (mildly alkaline), never battery acid.',
      caption: 'The ocean has not turned acidic below pH 7; it has shifted closer to neutral.',
    },
    {
      id: 'fix',
      kind: 'answer',
      label: 'On a log scale, −0.1 pH still means ~26% more H⁺ ions',
      math: '10^{0.1} \\approx {proven:1.26}  ->  \\text{26\\% rise in } [H^+] \\text{ at pH 8.1}',
      reason: 'Even a 0.1-unit log shift significantly lowers carbonate ions for corals.',
      caption: 'Dropping from pH 8.2 to 8.1 keeps seawater alkaline while raising H⁺ by 26 percent.',
    },
  ],
  renderDiagram(pose) {
    return drawPhTitration({
      ariaLabel: 'Seawater remaining above pH 7 while shifting from 8.2 to 8.1',
      banner: 'ALKALINE (>7) YET SHIFTING LOWER = ACIDIFICATION',
      badges: [{ text: 'pH 8.1 > 7 (still alkaline)', role: 'proven' }],
      mode: 'ladder',
      minPh: 6,
      maxPh: 10,
      ticks: [6, 7, 8, 8.2, 9, 10],
      fromPh: 8.2,
      toPh: 8.1,
      jumpLabel: 'Still > 7, +26% H⁺',
    }, pose);
  },
};

const chem11BatteryWeightTrap = {
  id: 'chem11-battery-weight-trap',
  subject: 'chemistry',
  kind: 'mistake',
  chapter: 11,
  sectionCode: '11.2',
  kicker: 'Ch 11 · Watch Out',
  title: 'Charging a phone battery shuffles internal Li⁺ ions — it adds no weight',
  ctaLabel: 'See what moves during charging',
  prompt: 'Charge a sealed lithium-ion phone battery from {given:5%} to {proven:100%}.',
  sayBack: 'A battery is a closed loop: charging pumps existing Li⁺ ions and electrons from one internal electrode back to the other, conserving mass.',
  steps: [
    {
      id: 'trap',
      kind: 'mistake',
      label: 'Tempting mistake: thinking a charger fills the battery with electrons',
      math: '\\text{Charger} \\neq {moves:\\text{pumping extra electrons in}}',
      reason: 'For every electron entering one terminal, an equal electron leaves the other terminal.',
      caption: 'Zero net electrons accumulate inside a charging battery.',
    },
    {
      id: 'fix',
      kind: 'answer',
      label: 'Charging lifts internal Li⁺ ions back up an energy hill',
      math: '{stays:\\text{Total atoms \\& } e^- \\text{ unchanged}}  ->  {proven:\\Delta m \\approx 0}',
      reason: 'Chemical potential energy rises, while the count of lithium atoms and electrons stays constant.',
      caption: 'Charging moves existing lithium ions inside the sealed cell without adding measurable weight.',
    },
  ],
  renderDiagram(pose) {
    return drawElectroCell({
      ariaLabel: 'Closed lithium-ion cell shuttling Li+ ions internally during charging',
      banner: 'CLOSED CELL · SAME Li⁺ IONS SHUTTLE BACK & FORTH',
      badges: [{ text: 'No extra electrons stored · mass stays equal', role: 'proven' }],
      anodeLabel: 'Graphite (stores Li)',
      cathodeLabel: 'Oxide (releases Li)',
      wireLabel: 'e⁻ loop externally (zero net gain)',
      bridgeLabel: 'Li⁺ ions shuttle internally',
    }, pose);
  },
};

export const BOARDS = {
  'chem07-titration-calc': makeTitrationBoard(0),
  'chem07-ph-tenfold': chem07PhTenfold,
  'chem07-buffer-reserve': chem07BufferReserve,
  'chem07-strong-conc-trap': chem07StrongConcTrap,
  'chem08-redox-electrons': chem08RedoxElectrons,
  'chem08-daniell-cell': chem08DaniellCell,
  'chem08-salt-bridge-trap': chem08SaltBridgeTrap,
  'chem09-zeff-shrink': chem09ZeffShrink,
  'chem09-ie-cliff': chem09IeCliff,
  'chem09-lose-energy-trap': chem09LoseEnergyTrap,
  'chem10-isomers-c4h10': chem10IsomersC4H10,
  'chem10-ester-ledger': chem10EsterLedger,
  'chem10-ester-mass-trap': chem10EsterMassTrap,
  'chem11-ocean-buffer': chem11OceanBuffer,
  'chem11-carbon-mass': makeCarbonMassBoard(0),
  'chem11-ocean-acid-trap': chem11OceanAcidTrap,
  'chem11-battery-weight-trap': chem11BatteryWeightTrap,
};
