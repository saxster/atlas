// examples/biology/boards/vol2.js — Volume II Biology worked-example & misconception boards (Ch 4–6, 9 boards).

import { drawBarModel, drawCoordGraph } from '../../../engine/board_diagrams.js';
import { drawEnzymeCurve, drawMetabolicCycle } from '../../../engine/bio_board_diagrams.js';
import { atpYield } from './model.js';

const bio04EnzymeTemp = {
  id: 'bio04-enzyme-temp',
  subject: 'biology',
  kind: 'example',
  chapter: 4,
  sectionCode: '4.4',
  kicker: 'Ch 4 · Enzymes & Temperature',
  title: 'Why reaction rate rises gently, then crashes past optimum',
  prompt: 'Track amylase breaking down starch from {given:10\\circ\\text{C}} up to {moves:65\\circ\\text{C}}.',
  sayBack: 'Warming raises collision speed up to the optimum, but overheating breaks weak bonds and unfolds the active site (denaturation).',
  steps: [
    {
      id: 'rise',
      label: 'Below optimum, faster motion creates more enzyme-substrate collisions',
      math: '10\\circ\\text{C} \\rightarrow 37\\circ\\text{C}:\\quad {given:\\text{higher } E_k \\rightarrow \\text{faster rate}}',
      reason: 'More frequent collisions form more enzyme-substrate complexes per second.',
      caption: 'Rate climbs steadily toward the 37 °C optimum.',
    },
    {
      id: 'predict-hot',
      kind: 'predict-gate',
      label: 'Predict why the rate plunges sharply above 50 °C',
      math: 'T > 50\\circ\\text{C} \\rightarrow {moves:\\text{rate drops to } 0}',
      reason: 'Think about the 3D shape of the folded enzyme protein.',
      caption: 'Identify the physical mechanism behind the steep high-temperature crash.',
      predict: {
        prompt: 'Above 55 °C, enzyme activity falls to zero because:',
        choices: [
          { id: 'denature', label: 'Vibration breaks bonds and unfolds the active site', role: 'proven', isCorrect: true, feedback: 'Exact: substrate can no longer fit the distorted active site.' },
          { id: 'die', label: 'The enzyme organism gets burned and dies', role: 'moves', isCorrect: false, feedback: 'Enzymes are protein molecules, not living organisms; they denature.' },
        ],
      },
    },
    {
      id: 'ans',
      kind: 'answer',
      label: 'Shape equals function: denaturation ruins substrate fit',
      math: '\\text{Unfolded active site} \\rightarrow {proven:\\text{no substrate fit (denatured)}}',
      reason: 'Unlike cold slowing, thermal denaturation is usually irreversible.',
      caption: 'Once the active site unfolds, collisions no longer catalyse the reaction.',
    },
  ],
  renderDiagram(pose) {
    return drawEnzymeCurve({
      ariaLabel: 'Enzyme temperature rate curve and active site unfolding',
      banner: 'FASTER COLLISIONS -> THEN ACTIVE-SITE UNFOLDING',
      badges: [{ text: 'Optimum ~37 °C · denatures when overheated', role: 'proven' }],
      optLabel: 'Optimum 37 °C',
    }, pose);
  },
};

const bio04EnzymeDieTrap = {
  id: 'bio04-enzyme-die-trap',
  subject: 'biology',
  kind: 'mistake',
  chapter: 4,
  sectionCode: '4.4',
  kicker: 'Ch 4 · Watch Out',
  title: 'Enzymes are proteins — they denature, never "die"',
  ctaLabel: 'Compare unfolding with living cells',
  prompt: 'Explain what boiling does to catalase enzyme in potato juice.',
  sayBack: 'Only living cells can die; enzymes are non-living protein molecules whose 3D active site unfolds (denatures) when heated.',
  steps: [
    {
      id: 'trap',
      kind: 'mistake',
      label: 'Tempting mistake: writing "boiling killed the enzyme"',
      math: '\\text{Boiling catalase} \\neq {moves:\\text{"killed the enzyme"}}',
      reason: 'Examiners deduct marks because molecules were never alive.',
      caption: 'A protein chain cannot die; it loses its folded 3D shape.',
    },
    {
      id: 'fix',
      kind: 'answer',
      label: 'State that heat breaks bonds and denatures the active site',
      math: '\\text{High heat} \\rightarrow {proven:\\text{active site unfolds (denatured)}}',
      reason: 'The substrate no longer fits, so catalysis stops completely.',
      caption: 'Always use the precise mechanism: active site denatures.',
    },
  ],
  renderDiagram(pose) {
    return drawEnzymeCurve({
      ariaLabel: 'Protein denaturation vs active site',
      banner: 'PROTEINS DENATURE · THEY NEVER "DIE"',
      badges: [{ text: '3D shape lost -> substrate cannot bind', role: 'moves' }],
      optLabel: 'Folded peak',
      denatLabel: 'Denatured',
      denatSub: 'Shape lost',
    }, pose);
  },
};

const bio04UsedUpTrap = {
  id: 'bio04-used-up-trap',
  subject: 'biology',
  kind: 'mistake',
  chapter: 4,
  sectionCode: '4.3',
  kicker: 'Ch 4 · Watch Out',
  title: 'Catalysts are reused unchanged after every turnover',
  ctaLabel: 'Track one enzyme molecule across 1,000 reactions',
  prompt: 'Add a tiny drop of catalase to hydrogen peroxide and wait until fizzing stops.',
  sayBack: 'Enzymes are biological catalysts: they release the product and return unchanged, ready for the next substrate molecule.',
  steps: [
    {
      id: 'trap',
      kind: 'mistake',
      label: 'Tempting mistake: thinking fizzing stopped because the enzyme ran out',
      math: '\\text{Reaction stops} \\neq {moves:\\text{enzyme used up}}',
      reason: 'Adding fresh hydrogen peroxide restarts fizzing right away.',
      caption: 'The substrate ran out while the enzyme remained intact.',
    },
    {
      id: 'fix',
      kind: 'answer',
      label: 'One catalase molecule breaks millions of H₂O₂ molecules per second',
      math: 'E + S \\rightarrow ES \\rightarrow {proven:E\\text{ (unchanged)}} + P',
      reason: 'Because enzymes regenerate after each turn, cells only need trace amounts.',
      caption: 'The enzyme emerges identical after releasing every product molecule.',
    },
  ],
  renderDiagram(pose) {
    return drawBarModel({
      ariaLabel: 'Substrate consumed while enzyme stays constant',
      banner: 'SUBSTRATE IS CONSUMED · ENZYME IS REUSED',
      badges: [{ text: 'Add fresh substrate -> fizzing restarts', role: 'proven' }],
      bars: [
        { label: 'Enzyme E', segments: [{ weight: 4, label: 'Start: 100%', role: 'stays' }, { weight: 4, label: 'End: 100%', role: 'proven' }] },
        { label: 'Substrate S', segments: [{ weight: 7, label: 'Start: 100%', role: 'given' }, { weight: 1, label: '0%', role: 'moves' }] },
      ],
    }, pose);
  },
};

const bio05LimitingFactor = {
  id: 'bio05-limiting-factor',
  subject: 'biology',
  kind: 'example',
  chapter: 5,
  sectionCode: '5.2',
  kicker: 'Ch 5 · Limiting Factors',
  title: 'Reading the rising slope and flat plateau on a light graph',
  prompt: 'Increase light intensity on pondweed while keeping CO₂ and temperature fixed.',
  sayBack: 'Where the curve slopes upward, the x-axis factor (light) is limiting; where it flattens into a plateau, a different factor (CO₂ or temperature) has taken over.',
  steps: [
    {
      id: 'slope',
      label: 'On the rising slope, more light directly raises photosynthesis rate',
      math: '\\text{Rising slope} \\rightarrow {given:\\text{light is the limiting factor}}',
      reason: 'Giving more light unlocks extra rate because light was the bottleneck.',
      caption: 'In dim light, adding brighter lamps immediately speeds up oxygen bubbles.',
    },
    {
      id: 'predict-flat',
      kind: 'predict-gate',
      label: 'Predict what limits the rate on the flat plateau',
      math: '\\text{More light} \\rightarrow {moves:\\text{zero extra rate}}',
      reason: 'If adding more x-axis light changes nothing, light is no longer scarce.',
      caption: 'Identify the bottleneck once the curve goes completely horizontal.',
      predict: {
        prompt: 'On the flat horizontal plateau, the limiting factor is:',
        choices: [
          { id: 'other', label: 'Another factor such as CO₂ concentration or temperature', role: 'proven', isCorrect: true, feedback: 'Spot on: only raising CO₂ or temperature lifts a light-saturated plateau.' },
          { id: 'light', label: 'Still light intensity', role: 'moves', isCorrect: false, feedback: 'Light is already in excess on the flat plateau.' },
        ],
      },
    },
    {
      id: 'ans',
      kind: 'answer',
      label: 'Read slope = x-axis limits; plateau = another factor limits',
      math: '\\text{Slope} = \\text{light limits},\\quad \\text{Plateau} = {proven:\\text{CO}_2\\text{ or temp limits}}',
      reason: 'Raising CO₂ lifts the entire plateau to a higher ceiling.',
      caption: 'The flat line marks the exact hand-off to a new limiting factor.',
    },
  ],
  renderDiagram(pose) {
    return drawCoordGraph({
      ariaLabel: 'Photosynthesis rate vs light intensity limiting factor plateau',
      banner: 'SLOPE: LIGHT LIMITS · PLATEAU: CO₂ OR TEMP LIMITS',
      badges: [{ text: 'Flat line = another bottleneck took over', role: 'proven' }],
      xMin: 0, xMax: 10, yMin: 0, yMax: 10,
      xTicks: [0, 2, 4, 6, 8, 10],
      yTicks: [0, 5, 10],
      curves: [
        { points: [[0, 0], [4.5, 6.5], [10, 6.5]], role: 'given', animate: true },
        { points: [[0, 0], [6.2, 8.8], [10, 8.8]], role: 'proven', dashed: true },
      ],
    }, pose);
  },
};

const bio05WillowMass = {
  id: 'bio05-willow-mass',
  subject: 'biology',
  kind: 'example',
  chapter: 5,
  sectionCode: '5.1',
  kicker: 'Ch 5 · Mass Conservation in Plants',
  title: 'Van Helmont’s willow: 74 kg of wood built from air and water',
  prompt: 'A willow sapling gained {proven:74\\text{ kg}} in 5 years while its pot of dry soil lost only {stays:57\\text{ g}}.',
  sayBack: 'Photosynthesis locks invisible CO₂ gas from air together with water into solid cellulose and sugar biomass.',
  steps: [
    {
      id: 'soil',
      label: 'Soil minerals accounted for less than 0.1% of the new tree mass',
      math: '\\Delta m_{\\text{soil}} = {stays:-0.057\\text{ kg}} \\ll {proven:+74\\text{ kg wood}}',
      reason: 'Dry soil supplies essential mineral ions, not bulk carbon skeleton.',
      caption: 'Weighing the dried soil ruled out dirt as the source of wood.',
    },
    {
      id: 'air',
      kind: 'answer',
      label: 'Carbon atoms in dry wood come from atmospheric CO₂ + water',
      math: '{given:6\\text{CO}_2 + 6\\text{H}_2\\text{O}} \\xrightarrow{\\text{light}} {proven:\\text{C}_6\\text{H}_{12}\\text{O}_6} + 6\\text{O}_2',
      reason: 'Gases have real mass; plants assemble solid trunks straight out of air.',
      caption: 'Every carbon atom in timber entered through leaf stomata as CO₂ gas.',
    },
  ],
  renderDiagram(pose) {
    return drawBarModel({
      ariaLabel: 'Mass budget of Van Helmont willow tree',
      banner: 'WOOD MASS COMES FROM CO₂ AIR + WATER',
      badges: [{ text: 'Soil lost 57 g · tree gained 74,000 g', role: 'proven' }],
      bars: [
        { label: 'Soil lost', segments: [{ weight: 1, label: '57 g', role: 'stays' }] },
        { label: 'Tree gained', segments: [{ weight: 9, label: '74 kg (CO₂ + H₂O)', role: 'proven' }] },
      ],
    }, pose);
  },
};

const bio05SoilFoodTrap = {
  id: 'bio05-soil-food-trap',
  subject: 'biology',
  kind: 'mistake',
  chapter: 5,
  sectionCode: '5.1',
  kicker: 'Ch 5 · Watch Out',
  title: 'Plants do NOT "eat" soil through their roots',
  ctaLabel: 'Separate mineral ions from glucose food',
  prompt: 'Clarify what roots absorb versus what leaves build.',
  sayBack: 'Roots absorb water and trace mineral ions (like nitrates and magnesium), while leaves manufacture organic glucose from CO₂ and light.',
  steps: [
    {
      id: 'trap',
      kind: 'mistake',
      label: 'Tempting mistake: calling soil fertiliser "plant food" for mass',
      math: '\\text{Soil} \\neq {moves:\\text{organic carbon food}}',
      reason: 'Hydroponic crops grow huge with zero soil using only mineral water and air.',
      caption: 'Minerals are tiny building helpers, not bulk energy fuel.',
    },
    {
      id: 'fix',
      kind: 'answer',
      label: 'Leaves fix carbon from CO₂; roots deliver water and trace ions',
      math: '\\text{Leaves: } {proven:\\text{CO}_2 \\rightarrow \\text{glucose}},\\quad \\text{Roots: } {given:\\text{H}_2\\text{O} + \\text{minerals}}',
      reason: 'Both organs contribute distinct ingredients to the photosynthesis ledger.',
      caption: 'Organic food is made inside green chloroplasts, never eaten from dirt.',
    },
  ],
  renderDiagram(pose) {
    return drawMetabolicCycle({
      ariaLabel: 'Leaves fix CO2 while roots supply water and trace minerals',
      banner: 'LEAVES MAKE FOOD · ROOTS SUPPLY WATER & IONS',
      badges: [{ text: 'Hydroponics works with zero soil', role: 'proven' }],
      leftTitle: 'Leaves (Air)',
      leftSub: 'CO₂ + sunlight',
      leftNote: 'Builds >95% dry mass',
      rightTitle: 'Roots (Soil)',
      rightSub: 'H₂O + NO₃⁻, Mg²⁺',
      rightNote: 'Water + trace minerals',
      topFlow: 'Glucose ->',
      bottomFlow: '<- Water + minerals',
      footerLabel: 'Soil minerals are essential helpers, never bulk food',
    }, pose);
  },
};

const ATP_VARIANTS = [
  { label: '1 glucose: 32 vs 2 ATP', mol: 1 },
  { label: '5 glucose: 160 vs 10 ATP', mol: 5 },
  { label: '10 glucose: 320 vs 20 ATP', mol: 10 },
];

const bio06AtpYield = {
  id: 'bio06-atp-yield',
  subject: 'biology',
  kind: 'example',
  chapter: 6,
  sectionCode: '6.2',
  kicker: 'Ch 6 · Cellular Respiration',
  title: 'Aerobic (~32 ATP) vs anaerobic (2 ATP) per glucose',
  prompt: 'Compare ATP released when {given:1\\text{ glucose}} oxidises fully with O₂ versus partially without O₂.',
  sayBack: 'Aerobic respiration oxidises glucose completely to CO₂ and H₂O for ~32 ATP, whereas anaerobic stops early at lactic acid for only 2 ATP.',
  variants: ATP_VARIANTS,
  buildVariant(v) {
    const aero = atpYield(v.mol, true);
    const ana = atpYield(v.mol, false);
    return {
      ...this,
      prompt: `Compare ATP yield from {given:${v.mol}\\text{ glucose}} in aerobic vs anaerobic respiration.`,
      steps: [
        {
          id: 'aero',
          label: 'Complete aerobic oxidation extracts ~32 ATP per glucose',
          math: `${v.mol} \\times 32 = {proven:${aero}\\text{ ATP (with O}_2\\text{)}}`,
          reason: 'Mitochondria dismantle every C–C and C–H bond to CO₂ and H₂O.',
          caption: `${v.mol} glucose yields about ${aero} ATP when oxygen is abundant.`,
        },
        {
          id: 'ana',
          kind: 'answer',
          label: 'Incomplete anaerobic breakdown leaves energy locked in lactic acid',
          math: `${v.mol} \\times 2 = {moves:${ana}\\text{ ATP (no O}_2\\text{)}} \\quad (${aero / ana}\\times \\text{ less})`,
          reason: 'Lactic acid still holds most of the original chemical energy.',
          caption: `Without oxygen, ${v.mol} glucose yields only ${ana} ATP, sixteen times less.`,
        },
      ],
      renderDiagram(pose) {
        return drawBarModel({
          ariaLabel: `Aerobic ${aero} ATP vs anaerobic ${ana} ATP`,
          banner: 'COMPLETE OXIDATION UNLOCKS 16× MORE ATP',
          badges: [{ text: `${aero} ATP vs ${ana} ATP`, role: 'proven' }],
          bars: [
            { label: 'Aerobic (+O₂)', segments: [{ weight: 16, label: `${aero} ATP`, role: 'proven' }] },
            { label: 'Anaerobic', segments: [{ weight: 1, label: `${ana}`, role: 'moves' }, { weight: 15, label: 'Left in lactic acid', role: 'stays' }] },
          ],
        }, pose);
      },
    };
  },
  steps: [],
};
Object.assign(bio06AtpYield, bio06AtpYield.buildVariant(ATP_VARIANTS[0]));

const bio06RespirationMass = {
  id: 'bio06-respiration-mass',
  subject: 'biology',
  kind: 'example',
  chapter: 6,
  sectionCode: '6.3',
  kicker: 'Ch 6 · Conservation of Mass',
  title: 'Counting oxygen mass in aerobic oxidation',
  prompt: 'Oxidise {given:180\\text{ g glucose}} with {stays:192\\text{ g O}_2} into CO₂ and H₂O.',
  sayBack: 'Respiration obeys conservation of mass: 180 g glucose + 192 g O₂ equals 264 g CO₂ + 108 g H₂O (372 g on both sides).',
  steps: [
    {
      id: 'in',
      label: 'Sum the masses of both reactants, including invisible O₂',
      math: '{given:180\\text{ g glucose}} + {stays:192\\text{ g O}_2} = 372\\text{ g}',
      reason: 'Every oxygen atom inhaled enters the chemical reaction.',
      caption: 'Reactant mass totals 372 grams before oxidation.',
    },
    {
      id: 'out',
      kind: 'answer',
      label: 'Exhaled CO₂ and H₂O carry the exact same 372 g of atoms',
      math: '{proven:264\\text{ g CO}_2 + 108\\text{ g H}_2\\text{O}} = {proven:372\\text{ g}}',
      reason: 'When you lose weight exercising, most lost carbon leaves as exhaled CO₂.',
      caption: 'Not a single atom vanishes during cellular respiration.',
    },
  ],
  renderDiagram(pose) {
    return drawBarModel({
      ariaLabel: 'Mass conservation ledger for glucose respiration',
      banner: 'TOTAL MASS CONSERVED: 372 g IN = 372 g OUT',
      badges: [{ text: 'Weight leaves mainly as exhaled CO₂', role: 'proven' }],
      bars: [
        { label: 'Reactants', segments: [{ weight: 180, label: '180 g glucose', role: 'given' }, { weight: 192, label: '192 g O₂', role: 'stays' }] },
        { label: 'Products', segments: [{ weight: 264, label: '264 g CO₂', role: 'proven' }, { weight: 108, label: '108 g H₂O', role: 'proven' }] },
      ],
    }, pose);
  },
};

const bio06BreathingTrap = {
  id: 'bio06-breathing-trap',
  subject: 'biology',
  kind: 'mistake',
  chapter: 6,
  sectionCode: '6.1',
  kicker: 'Ch 6 · Watch Out',
  title: 'Breathing is ventilation; respiration happens inside every cell',
  ctaLabel: 'Separate lung airflow from cellular chemistry',
  prompt: 'Distinguish mechanical breathing in the thorax from chemical respiration in cells.',
  sayBack: 'Breathing (ventilation) moves air into and out of lungs; respiration is the chemical reaction inside every cell that releases energy as ATP.',
  steps: [
    {
      id: 'trap',
      kind: 'mistake',
      label: 'Tempting mistake: defining respiration as "breathing in and out"',
      math: '\\text{Respiration} \\neq {moves:\\text{lung ventilation}}',
      reason: 'Plants and bacteria have no lungs, yet both respire continuously.',
      caption: 'Lungs only deliver O₂ and remove CO₂ for the cells.',
    },
    {
      id: 'fix',
      kind: 'answer',
      label: 'Ventilation moves air; respiration oxidises glucose to make ATP',
      math: '\\text{Lungs: } {given:\\text{gas delivery}} \\rightarrow \\text{Cells: } {proven:\\text{glucose} + O_2 \\rightarrow \\text{ATP}}',
      reason: 'Keeping the two levels distinct avoids one of biology’s biggest exam traps.',
      caption: 'Breathing is physical airflow; respiration is cellular chemistry.',
    },
  ],
  renderDiagram(pose) {
    return drawMetabolicCycle({
      ariaLabel: 'Lung ventilation feeds cellular respiration',
      banner: 'BREATHING = DELIVERY · RESPIRATION = CELL CHEMISTRY',
      badges: [{ text: 'Plants respire without lungs', role: 'proven' }],
      leftTitle: 'Breathing (Lungs)',
      leftSub: 'Mechanical airflow',
      leftNote: 'Delivers O₂, clears CO₂',
      rightTitle: 'Respiration (Cells)',
      rightSub: 'Glucose + O₂ -> ATP',
      rightNote: 'Chemical energy release',
      topFlow: 'O₂ in blood ->',
      bottomFlow: '<- CO₂ to lungs',
      footerLabel: 'Every living cell respires; only animals with lungs breathe',
    }, pose);
  },
};

export const BOARDS = {
  'bio04-enzyme-temp': bio04EnzymeTemp,
  'bio04-enzyme-die-trap': bio04EnzymeDieTrap,
  'bio04-used-up-trap': bio04UsedUpTrap,
  'bio05-limiting-factor': bio05LimitingFactor,
  'bio05-willow-mass': bio05WillowMass,
  'bio05-soil-food-trap': bio05SoilFoodTrap,
  'bio06-atp-yield': bio06AtpYield,
  'bio06-respiration-mass': bio06RespirationMass,
  'bio06-breathing-trap': bio06BreathingTrap,
};
