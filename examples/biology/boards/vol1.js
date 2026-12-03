// examples/biology/boards/vol1.js — Volume I Biology worked-example & misconception boards (Ch 0–3, 11 boards).

import { drawBarModel } from '../../../engine/board_diagrams.js';
import { drawScaleLadder, drawMembraneFlux, drawMetabolicCycle } from '../../../engine/bio_board_diagrams.js';
import { magnificationFromMm, cubeSAV } from './model.js';

const MAG_VARIANTS = [
  { label: 'Onion cell: 25 mm at 50 µm', imageMm: 25, actualUm: 50 },
  { label: 'Cheek cell: 30 mm at 60 µm', imageMm: 30, actualUm: 60 },
  { label: 'Chloroplast: 12 mm at 6 µm', imageMm: 12, actualUm: 6 },
];

const bio00Magnification = {
  id: 'bio00-magnification',
  subject: 'biology',
  kind: 'example',
  chapter: 0,
  sectionCode: '0.4',
  kicker: 'Ch 0 · Microscope Scale',
  title: 'Magnification M = I ÷ A with mm → µm conversion',
  prompt: 'A micrograph image of an onion cell measures {given:25\\text{ mm}}. Its real length is {stays:50\\text{ }\\mu\\text{m}}. Find M.',
  sayBack: 'Convert millimetres to micrometres (× 1,000) before dividing image size by actual size.',
  variants: MAG_VARIANTS,
  buildVariant(v) {
    const { imageUm, M } = magnificationFromMm(v.imageMm, v.actualUm);
    return {
      ...this,
      prompt: `A micrograph image measures {given:${v.imageMm}\\text{ mm}}. Its actual length is {stays:${v.actualUm}\\text{ }\\mu\\text{m}}. Find magnification M.`,
      steps: [
        {
          id: 'convert',
          label: 'Convert image size from mm to µm (× 1,000)',
          math: `I = ${v.imageMm}\\text{ mm} \\times 1000 = {moves:${imageUm}\\text{ }\\mu\\text{m}}`,
          reason: 'Both image and actual length must share the exact same unit before dividing.',
          caption: `Multiplying ${v.imageMm} millimetres by 1,000 converts it to ${imageUm} micrometres.`,
        },
        {
          id: 'predict-m',
          kind: 'predict-gate',
          label: 'Check which way the magnification ratio divides',
          math: `M = \\frac{I}{A} = \\frac{${imageUm}}{${v.actualUm}}`,
          reason: 'Magnification tells how many times bigger the image is than the real cell.',
          caption: 'Decide the magnification number from the matching micrometre sizes.',
          predict: {
            prompt: `With image = ${imageUm} µm and actual = ${v.actualUm} µm, magnification M is:`,
            choices: [
              { id: 'ok', label: `×${M}`, role: 'proven', isCorrect: true, feedback: `Exact: ${imageUm} ÷ ${v.actualUm} = ×${M} (units cancel cleanly).` },
              { id: 'mm', label: `×${(v.imageMm / v.actualUm).toFixed(1)}`, role: 'moves', isCorrect: false, feedback: 'That divides mm directly by µm without converting by 1,000 first.' },
            ],
          },
        },
        {
          id: 'ans',
          kind: 'answer',
          label: 'Divide matching units to get magnification',
          math: `M = \\frac{${imageUm}\\text{ }\\mu\\text{m}}{${v.actualUm}\\text{ }\\mu\\text{m}} = {proven:\\times ${M}}`,
          reason: 'Magnification is a pure ratio with no units.',
          caption: `The microscope image is ${M} times larger than the living cell.`,
        },
      ],
      renderDiagram(pose) {
        return drawScaleLadder({
          ariaLabel: `Magnification M = ${M} from ${v.imageMm} mm and ${v.actualUm} um`,
          banner: 'MATCH UNITS FIRST: 1 mm = 1,000 µm',
          badges: [{ text: `${imageUm} µm ÷ ${v.actualUm} µm = ×${M}`, role: 'proven' }],
          footerLabel: 'Image and actual size must match units before dividing',
        }, pose);
      },
    };
  },
  steps: [],
};
Object.assign(bio00Magnification, bio00Magnification.buildVariant(MAG_VARIANTS[0]));

const bio00ControlledTest = {
  id: 'bio00-controlled-test',
  subject: 'biology',
  kind: 'example',
  chapter: 0,
  sectionCode: '0.3',
  kicker: 'Ch 0 · Experimental Evidence',
  title: 'Pasteur’s swan-neck flask: isolating one variable',
  prompt: 'Boil two flasks of broth. Keep flask A’s {given:curved neck intact}; break flask B’s neck {moves:open to dust}.',
  sayBack: 'A fair control changes one variable at a time so air entry is separated from falling microbes.',
  steps: [
    {
      id: 'setup',
      label: 'Both flasks receive air; only flask B receives airborne dust',
      math: '\\text{Air} = {stays:\\text{same in A \\& B}},\\quad \\text{Dust} = {moves:\\text{only B}}',
      reason: 'The bent glass neck lets air in while trapping heavy dust particles.',
      caption: 'Keeping air constant proves air alone does not spoil boiled broth.',
    },
    {
      id: 'result',
      kind: 'answer',
      label: 'Broth stays clear until microbes fall in',
      math: '\\text{Flask A: clear} \\quad \\text{vs} \\quad \\text{Flask B: } {proven:\\text{cloudy with microbes}}',
      reason: 'Microbes come from parent microbes carried on dust, never from empty air.',
      caption: 'The single changed variable isolates dust-borne cells as the real cause.',
    },
  ],
  renderDiagram(pose) {
    return drawBarModel({
      ariaLabel: 'Pasteur swan-neck flask variable comparison',
      banner: 'CHANGE ONE VARIABLE · KEEP AIR CONSTANT',
      badges: [{ text: 'Air enters both · dust enters B only', role: 'proven' }],
      bars: [
        { label: 'Flask A (intact)', segments: [{ weight: 5, label: 'Air in', role: 'given' }, { weight: 5, label: '0 dust -> clear', role: 'proven' }] },
        { label: 'Flask B (open)', segments: [{ weight: 5, label: 'Air in', role: 'given' }, { weight: 5, label: 'Dust -> cloudy', role: 'moves' }] },
      ],
    }, pose);
  },
};

const bio00SizeSpeckTrap = {
  id: 'bio00-size-speck-trap',
  subject: 'biology',
  kind: 'mistake',
  chapter: 0,
  sectionCode: '0.4',
  kicker: 'Ch 0 · Watch Out',
  title: 'Viruses, bacteria, and plant cells span 1,000× in size',
  ctaLabel: 'Compare microscopic scales on the ladder',
  prompt: 'Do not lump every invisible object into one "tiny speck" bucket.',
  sayBack: 'A plant cell (~50 µm) is 25× wider than a bacterium (~2 µm) and 500× wider than a virus (~100 nm).',
  steps: [
    {
      id: 'trap',
      kind: 'mistake',
      label: 'Tempting mistake: treating viruses, bacteria, and cells as similar sizes',
      math: '\\text{Virus} \\neq {moves:\\text{Bacterium}} \\neq {moves:\\text{Plant cell}}',
      reason: 'Light microscopes see plant cells easily, struggle with bacteria, and miss viruses.',
      caption: 'Being invisible to the naked eye hides huge factors of ten.',
    },
    {
      id: 'fix',
      kind: 'answer',
      label: 'Step by powers of ten: 100 nm → 2 µm → 50 µm',
      math: '100\\text{ nm} \\ll 2,000\\text{ nm} \\ll {proven:50,000\\text{ nm}}',
      reason: 'Each biological layer sits orders of magnitude apart on the scale ladder.',
      caption: 'Converting everything to nanometres reveals the 500-fold gap immediately.',
    },
  ],
  renderDiagram(pose) {
    return drawScaleLadder({
      ariaLabel: 'Size ladder comparing virus, bacterium, and plant cell',
      banner: 'MICROSCOPIC OBJECTS SPAN ORDERS OF MAGNITUDE',
      badges: [{ text: 'Plant cell is ~500× wider than a virus', role: 'proven' }],
      footerLabel: '1 µm = 1,000 nm · 1 mm = 1,000 µm',
    }, pose);
  },
};

const bio01AtpCoin = {
  id: 'bio01-atp-coin',
  subject: 'biology',
  kind: 'example',
  chapter: 1,
  sectionCode: '1.3',
  kicker: 'Ch 1 · Cellular Energy Currency',
  title: 'Coupled ATP → ADP + Pi energy currency',
  prompt: 'Cells break glucose into small {given:ATP coins} that power muscles, pumps, and protein builders.',
  sayBack: 'ATP is a rechargeable cellular battery: splitting off one phosphate releases usable energy, and respiration recharges ADP back into ATP.',
  steps: [
    {
      id: 'charge',
      label: 'Respiration recharges ADP + Pi into ATP',
      math: '{given:\\text{Glucose} + O_2} \\rightarrow \\text{ADP} + P_i \\rightarrow {proven:\\text{ATP}}',
      reason: 'Burning glucose in one burst would cook the cell; ATP parcels energy safely.',
      caption: 'Mitochondria transfer chemical energy from glucose into rechargeable ATP packets.',
    },
    {
      id: 'predict-atp',
      kind: 'predict-gate',
      label: 'Predict what happens to ADP after ATP powers a pump',
      math: '{moves:\\text{ATP}} \\rightarrow \\text{ADP} + P_i + \\text{work}',
      reason: 'Check whether the ADP molecule is destroyed or recycled.',
      caption: 'Decide the fate of ADP once its energy coin is spent.',
      predict: {
        prompt: 'After ATP splits into ADP + Pi to drive a membrane pump, the ADP molecule is:',
        choices: [
          { id: 'recycled', label: 'Recycled back into ATP during respiration', role: 'proven', isCorrect: true, feedback: 'Exact: each human recycles its own body weight in ATP every day.' },
          { id: 'destroyed', label: 'Destroyed as waste and exhaled as CO₂', role: 'moves', isCorrect: false, feedback: 'ADP stays in the cell to be recharged again and again.' },
        ],
      },
    },
    {
      id: 'cycle',
      kind: 'answer',
      label: 'ATP and ADP cycle continuously inside every living cell',
      math: '\\text{ADP} + P_i \\rightleftharpoons {proven:\\text{ATP}}',
      reason: 'Energy flows through the cell while ATP/ADP molecules are reused.',
      caption: 'Cells recharge the same ADP pool thousands of times each hour.',
    },
  ],
  renderDiagram(pose) {
    return drawMetabolicCycle({
      ariaLabel: 'ATP and ADP rechargeable cellular energy cycle',
      banner: 'ATP IS A RECHARGEABLE ENERGY COIN',
      badges: [{ text: 'Energy flows · ADP recycles', role: 'proven' }],
      leftTitle: 'Respiration',
      leftSub: 'Recharges ADP + Pi',
      leftNote: 'From glucose oxidation',
      rightTitle: 'Cell Work',
      rightSub: 'Pumps · movement · growth',
      rightNote: 'Spends ATP -> ADP',
      topFlow: 'Charged ATP ->',
      bottomFlow: '<- Spent ADP + Pi',
      footerLabel: 'Cells recycle ADP into ATP continuously',
    }, pose);
  },
};

const bio01PlantRespireTrap = {
  id: 'bio01-plant-respire-trap',
  subject: 'biology',
  kind: 'mistake',
  chapter: 1,
  sectionCode: '1.2',
  kicker: 'Ch 1 · Watch Out',
  title: 'Plants respire 24/7, not only in the dark',
  ctaLabel: 'Check daylight vs night plant metabolism',
  prompt: 'Compare chloroplast photosynthesis with mitochondrial respiration in a sunlit leaf.',
  sayBack: 'Plants photosynthesise in light to build glucose, and respire day and night to spend glucose as ATP.',
  steps: [
    {
      id: 'trap',
      kind: 'mistake',
      label: 'Tempting mistake: thinking animals respire while plants only photosynthesise',
      math: '\\text{Plants} \\neq {moves:\\text{photosynthesis only}}',
      reason: 'Photosynthesis builds fuel; it does not directly power root pumps or cell division.',
      caption: 'Every living plant cell needs ATP continuously, day and night.',
    },
    {
      id: 'fix',
      kind: 'answer',
      label: 'Plants photosynthesise in light AND respire 24/7',
      math: '\\text{Day: } {proven:\\text{Photosynthesis + Respiration}},\\quad \\text{Night: } {stays:\\text{Respiration}}',
      reason: 'In bright sun, photosynthesis runs faster than respiration, giving net O₂ output.',
      caption: 'Respiration never pauses; bright daylight masks its CO₂ output.',
    },
  ],
  renderDiagram(pose) {
    return drawMetabolicCycle({
      ariaLabel: 'Plant chloroplast and mitochondrion working together',
      banner: 'PLANTS RESPIRE 24 HOURS A DAY',
      badges: [{ text: 'Day: both run · Night: respiration runs', role: 'proven' }],
      footerLabel: 'Chloroplasts build glucose · mitochondria spend it as ATP 24/7',
    }, pose);
  },
};

const SAV_VARIANTS = [
  { label: '1 cm vs 3 cm cube', a: 1, b: 3 },
  { label: '1 cm vs 2 cm cube', a: 1, b: 2 },
  { label: '2 cm vs 6 cm cube', a: 2, b: 6 },
];

const bio02SavCubes = {
  id: 'bio02-sav-cubes',
  subject: 'biology',
  kind: 'example',
  chapter: 2,
  sectionCode: '2.3',
  kicker: 'Ch 2 · Surface Area to Volume',
  title: 'Why growing a cell 3× wider slashes its SA:V ratio',
  prompt: 'Compare a small {given:1\\text{ cm}} cube with a larger {moves:3\\text{ cm}} cube.',
  sayBack: 'Surface area grows as L², while volume grows as L³, so SA:V = 6 ÷ L shrinks whenever a cell gets wider.',
  variants: SAV_VARIANTS,
  buildVariant(v) {
    const small = cubeSAV(v.a);
    const big = cubeSAV(v.b);
    return {
      ...this,
      prompt: `Compare a {given:${v.a}\\text{ cm}} cube with a {moves:${v.b}\\text{ cm}} cube. Compute each SA:V ratio.`,
      steps: [
        {
          id: 'small',
          label: `Calculate SA and V for the ${v.a} cm cube`,
          math: `\\text{SA} = 6(${v.a})^2 = ${small.sa},\\quad V = (${v.a})^3 = ${small.vol} \\rightarrow \\frac{\\text{SA}}{V} = {given:${small.ratio}\\text{ cm}^{-1}}`,
          reason: 'A cube has 6 equal square faces and volume L³.',
          caption: `The smaller ${v.a} cm cube has ${small.ratio} units of surface per unit of volume.`,
        },
        {
          id: 'predict-sav',
          kind: 'predict-gate',
          label: `Predict SA:V for the larger ${v.b} cm cube`,
          math: `\\text{SA} = ${big.sa},\\quad V = ${big.vol}`,
          reason: 'Volume grows faster than surface area when side length increases.',
          caption: 'Decide whether the larger cube has a higher or lower SA:V ratio.',
          predict: {
            prompt: `For the larger ${v.b} cm cube (SA = ${big.sa}, V = ${big.vol}), the SA:V ratio is:`,
            choices: [
              { id: 'drop', label: `${big.ratio}:1 (smaller than ${small.ratio}:1)`, role: 'proven', isCorrect: true, feedback: `Spot on: ${big.sa} ÷ ${big.vol} = ${big.ratio}, which is ${v.b / v.a}× lower.` },
              { id: 'grow', label: `Bigger than ${small.ratio}:1 because SA grew`, role: 'moves', isCorrect: false, feedback: 'SA grew by L², but volume grew by L³, so the ratio drops.' },
            ],
          },
        },
        {
          id: 'ans',
          kind: 'answer',
          label: 'Larger cells starve their centre by slow diffusion',
          math: `\\frac{\\text{SA}}{V} = \\frac{6}{L}:\\quad {given:${small.ratio}:1} \\rightarrow {proven:${big.ratio}:1}`,
          reason: 'Dividing into many small cells restores high surface area for gas exchange.',
          caption: `Growing from ${v.a} cm to ${v.b} cm cuts SA:V from ${small.ratio}:1 to ${big.ratio}:1.`,
        },
      ],
      renderDiagram(pose) {
        return drawBarModel({
          ariaLabel: `Surface area to volume ratio drop from ${small.ratio} to ${big.ratio}`,
          banner: 'SA GROWS AS L² · VOLUME GROWS AS L³',
          badges: [{ text: `SA:V drops ${small.ratio}:1 -> ${big.ratio}:1`, role: 'proven' }],
          bars: [
            { label: `${v.a} cm cube`, segments: [{ weight: small.ratio, label: `SA:V = ${small.ratio}:1`, role: 'given' }] },
            { label: `${v.b} cm cube`, segments: [{ weight: big.ratio, label: `SA:V = ${big.ratio}:1`, role: 'moves' }] },
          ],
        }, pose);
      },
    };
  },
  steps: [],
};
Object.assign(bio02SavCubes, bio02SavCubes.buildVariant(SAV_VARIANTS[0]));

const bio02PlantMitoTrap = {
  id: 'bio02-plant-mito-trap',
  subject: 'biology',
  kind: 'mistake',
  chapter: 2,
  sectionCode: '2.1',
  kicker: 'Ch 2 · Watch Out',
  title: 'Plant cells carry BOTH chloroplasts and mitochondria',
  ctaLabel: 'Check the organelle inventory',
  prompt: 'Inspect a green palisade leaf cell under an electron microscope.',
  sayBack: 'Chloroplasts make sugar in daylight; mitochondria unlock ATP from that sugar all day and night.',
  steps: [
    {
      id: 'trap',
      kind: 'mistake',
      label: 'Tempting mistake: thinking chloroplasts replace mitochondria in plants',
      math: '\\text{Plant cell} \\neq {moves:\\text{chloroplasts only}}',
      reason: 'Root cells underground have zero chloroplasts yet still need mitochondria for ATP.',
      caption: 'Every eukaryotic plant cell contains mitochondria alongside its cytoplasm.',
    },
    {
      id: 'fix',
      kind: 'answer',
      label: 'Leaf cells hold BOTH organelles for building and spending fuel',
      math: '\\text{Leaf cell} = {proven:\\text{Chloroplasts + Mitochondria}}',
      reason: 'Chloroplasts are solar factories; mitochondria are the cellular power stations.',
      caption: 'Both organelles cooperate inside the exact same green plant cell.',
    },
  ],
  renderDiagram(pose) {
    return drawMetabolicCycle({
      ariaLabel: 'Plant cell contains both chloroplast and mitochondrion',
      banner: 'PLANT CELLS HAVE BOTH ORGANELLES',
      badges: [{ text: 'Chloroplasts build · mitochondria spend', role: 'proven' }],
      footerLabel: 'Roots lack chloroplasts, yet every living plant cell has mitochondria',
    }, pose);
  },
};

const bio02BiggerCellTrap = {
  id: 'bio02-bigger-cell-trap',
  subject: 'biology',
  kind: 'mistake',
  chapter: 2,
  sectionCode: '2.3',
  kicker: 'Ch 2 · Watch Out',
  title: 'Elephants have MORE cells, not giant cells',
  ctaLabel: 'Compare mouse and elephant cell sizes',
  prompt: 'Compare a liver cell from a mouse with a liver cell from an elephant.',
  sayBack: 'Diffusion limits single-cell width, so large animals grow by adding trillions more tiny cells.',
  steps: [
    {
      id: 'trap',
      kind: 'mistake',
      label: 'Tempting mistake: scaling cell diameter up with body size',
      math: '\\text{Elephant cell} \\neq {moves:100\\times \\text{ mouse cell}}',
      reason: 'A metre-wide cell would suffocate before oxygen diffused to its nucleus.',
      caption: 'Physical diffusion sets a strict ceiling on cell radius.',
    },
    {
      id: 'fix',
      kind: 'answer',
      label: 'Both animals share ~20 µm cells; the elephant has ~100,000× more',
      math: '\\text{Cell width} \\approx {stays:20\\text{ }\\mu\\text{m}},\\quad \\text{Count} \\approx {proven:10^{15}\\text{ cells}}',
      reason: 'Keeping cells microscopic preserves a high SA:V ratio for rapid transport.',
      caption: 'Elephants build giant bodies by multiplying tiny high-SA:V cells.',
    },
  ],
  renderDiagram(pose) {
    return drawBarModel({
      ariaLabel: 'Mouse vs elephant cell size and total cell count',
      banner: 'SAME ~20 µm CELL SIZE · MANY MORE CELLS',
      badges: [{ text: 'High SA:V keeps cells microscopic', role: 'proven' }],
      bars: [
        { label: 'Mouse', segments: [{ weight: 2, label: '~10¹⁰ cells', role: 'given' }] },
        { label: 'Elephant', segments: [{ weight: 10, label: '~10¹⁵ cells (same ~20 µm width)', role: 'proven' }] },
      ],
    }, pose);
  },
};

const bio03OsmosisPotato = {
  id: 'bio03-osmosis-potato',
  subject: 'biology',
  kind: 'example',
  chapter: 3,
  sectionCode: '3.2',
  kicker: 'Ch 3 · Osmosis & Turgor',
  title: 'Potato cylinders: pure water vs strong sucrose solution',
  prompt: 'Place two identical {given:2.50\\text{ g}} potato strips into pure water and concentrated salt water.',
  sayBack: 'Water moves by osmosis across a partially permeable membrane from higher water potential (dilute) to lower water potential (concentrated).',
  steps: [
    {
      id: 'pure',
      label: 'In pure water, water enters the vacuole and builds turgor',
      math: '\\text{Pure water (high }\\Psi\\text{)} \\rightarrow {proven:\\text{Cell swells (turgid)}}',
      reason: 'The rigid cellulose cell wall resists bursting and keeps stems upright.',
      caption: 'Mass rises from 2.50 g to 2.85 g (+14%) as water enters.',
    },
    {
      id: 'predict-salt',
      kind: 'predict-gate',
      label: 'Predict the net water direction in strong sucrose solution',
      math: '\\text{Cell interior} \\quad \\text{vs} \\quad {moves:\\text{Concentrated sucrose}}',
      reason: 'Concentrated solute lowers the outside water potential.',
      caption: 'Decide which way net water flows when the outside solution is salty.',
      predict: {
        prompt: 'In concentrated sucrose solution, water molecules have a net flow:',
        choices: [
          { id: 'out', label: 'Out of the potato cell, making it flaccid/plasmolysed', role: 'proven', isCorrect: true, feedback: 'Exact: water leaves down its water-potential gradient, lowering mass.' },
          { id: 'in', label: 'Into the potato cell because sucrose pushes water in', role: 'moves', isCorrect: false, feedback: 'Higher solute outside means fewer free water molecules outside, so net water exits.' },
        ],
      },
    },
    {
      id: 'pct',
      kind: 'answer',
      label: 'Always divide mass change by the INITIAL mass',
      math: '\\%\\Delta m = \\frac{2.85 - 2.50}{2.50} \\times 100 = {proven:+14\\%}',
      reason: 'Dividing by starting mass lets strips of slightly different sizes be compared fairly.',
      caption: 'Percentage change uses the initial 2.50 g mass in the denominator.',
    },
  ],
  renderDiagram(pose) {
    return drawMembraneFlux({
      mode: 'cells',
      ariaLabel: 'Turgid vs plasmolysed plant cells in osmosis',
      banner: 'OSMOSIS: HIGH WATER POTENTIAL -> LOW',
      badges: [{ text: 'Wall prevents bursting · divide by initial mass', role: 'proven' }],
    }, pose);
  },
};

const bio03ActivePump = {
  id: 'bio03-active-pump',
  subject: 'biology',
  kind: 'example',
  chapter: 3,
  sectionCode: '3.4',
  kicker: 'Ch 3 · Active Transport',
  title: 'Root hair cells pumping nitrate ions uphill with ATP',
  prompt: 'Soil holds {given:0.2\\text{ mmol/L}} nitrate while the root cell already holds {moves:4.0\\text{ mmol/L}}.',
  sayBack: 'Active transport uses membrane carrier proteins and ATP from respiration to pump ions from low to high concentration.',
  steps: [
    {
      id: 'why-not-diff',
      label: 'Passive diffusion would leak nitrate OUT of the root',
      math: '4.0\\text{ mmol/L (root)} > 0.2\\text{ mmol/L (soil)}',
      reason: 'Diffusion only flows downhill from high to low concentration.',
      caption: 'To absorb scarce soil minerals, the root must pump uphill.',
    },
    {
      id: 'pump',
      kind: 'answer',
      label: 'Carrier proteins spend ATP from root mitochondria to pull nitrate in',
      math: '{given:\\text{Low (soil)}} \\xrightarrow{\\text{ATP pump}} {proven:\\text{High (root)}}',
      reason: 'Root hair cells pack extra mitochondria and fail if soil lacks oxygen.',
      caption: 'Active transport requires both carrier proteins and aerobic respiration.',
    },
  ],
  renderDiagram(pose) {
    return drawMembraneFlux({
      mode: 'active',
      ariaLabel: 'Active transport pump moving nitrate ions uphill using ATP',
      banner: 'ACTIVE TRANSPORT: LOW -> HIGH USING ATP',
      badges: [{ text: 'Needs O₂ & mitochondria', role: 'moves' }],
      leftLabel: 'Soil (low NO₃⁻)',
      rightLabel: 'Root (high NO₃⁻)',
      leftCount: 3,
      rightCount: 10,
      fluxLabel: 'Carrier protein pumps NO₃⁻ uphill with ATP',
    }, pose);
  },
};

const bio03EquilibriumStopTrap = {
  id: 'bio03-equilibrium-stop-trap',
  subject: 'biology',
  kind: 'mistake',
  chapter: 3,
  sectionCode: '3.1',
  kicker: 'Ch 3 · Watch Out',
  title: 'At diffusion equilibrium, molecules NEVER stop moving',
  ctaLabel: 'Watch both sides at dynamic equilibrium',
  prompt: 'Wait until purple dye spreads evenly across a beaker of water.',
  sayBack: 'Thermal motion continues forever above absolute zero; equilibrium means equal movement in both directions, so net flow is zero.',
  steps: [
    {
      id: 'trap',
      kind: 'mistake',
      label: 'Tempting mistake: thinking uniform colour means particles froze in place',
      math: '\\text{Net flux} = 0 \\neq {moves:\\text{particles stopped}}',
      reason: 'Water and dye molecules keep colliding randomly at room temperature.',
      caption: 'Zero net change hides constant microscopic motion in both directions.',
    },
    {
      id: 'fix',
      kind: 'answer',
      label: 'Forward and reverse crossings cancel to zero net flux',
      math: '\\text{Rate}_{\\rightarrow} = \\text{Rate}_{\\leftarrow} \\rightarrow {proven:\\Delta\\text{concentration} = 0}',
      reason: 'For every molecule crossing left to right, another crosses right to left.',
      caption: 'Dynamic equilibrium means balanced motion, never stillness.',
    },
  ],
  renderDiagram(pose) {
    return drawMembraneFlux({
      mode: 'equilibrium',
      ariaLabel: 'Dynamic equilibrium with equal bidirectional crossings',
      banner: 'DYNAMIC EQUILIBRIUM: EQUAL MOTION BOTH WAYS',
      badges: [{ text: 'Net flux = 0 · thermal motion continues', role: 'proven' }],
      leftLabel: 'Side A (equal)',
      rightLabel: 'Side B (equal)',
      leftCount: 6,
      rightCount: 6,
    }, pose);
  },
};

export const BOARDS = {
  'bio00-magnification': bio00Magnification,
  'bio00-controlled-test': bio00ControlledTest,
  'bio00-size-speck-trap': bio00SizeSpeckTrap,
  'bio01-atp-coin': bio01AtpCoin,
  'bio01-plant-respire-trap': bio01PlantRespireTrap,
  'bio02-sav-cubes': bio02SavCubes,
  'bio02-plant-mito-trap': bio02PlantMitoTrap,
  'bio02-bigger-cell-trap': bio02BiggerCellTrap,
  'bio03-osmosis-potato': bio03OsmosisPotato,
  'bio03-active-pump': bio03ActivePump,
  'bio03-equilibrium-stop-trap': bio03EquilibriumStopTrap,
};
