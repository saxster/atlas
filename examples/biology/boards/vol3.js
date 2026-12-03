// examples/biology/boards/vol3.js — Volume III Biology worked-example & misconception boards (Ch 7–10, 15 boards).

import { drawBarModel } from '../../../engine/board_diagrams.js';
import { drawEnzymeCurve, drawCircuitFlow, drawFeedbackLoop } from '../../../engine/bio_board_diagrams.js';

const bio07EmulsifyLipase = {
  id: 'bio07-emulsify-lipase',
  subject: 'biology',
  kind: 'example',
  chapter: 7,
  sectionCode: '7.3',
  kicker: 'Ch 7 · Fat Digestion',
  title: 'Bile breaks fat drops apart; lipase breaks chemical bonds',
  prompt: 'Track a large droplet of olive oil entering the small intestine with {given:bile} and {moves:lipase}.',
  sayBack: 'Bile physically emulsifies large oil globs into tiny droplets to boost surface area; lipase then chemically hydrolyses lipids into fatty acids and glycerol.',
  steps: [
    {
      id: 'emulsify',
      label: 'Bile splits one big oil drop into thousands of tiny droplets',
      math: '\\text{Large glob} \\xrightarrow{\\text{bile (physical)}} {given:\\text{tiny droplets (huge SA)}}',
      reason: 'No covalent bonds inside fat molecules break during emulsification.',
      caption: 'Emulsifying multiplies the surface area lipase molecules can attack.',
    },
    {
      id: 'predict-bile',
      kind: 'predict-gate',
      label: 'Predict which molecule actually breaks the ester bonds in fat',
      math: '\\text{Lipid} \\rightarrow \\text{Glycerol} + 3\\text{ Fatty acids}',
      reason: 'Separate physical mixing from enzyme-catalysed chemical breakdown.',
      caption: 'Identify which agent performs chemical digestion of fat.',
      predict: {
        prompt: 'Which substance chemically splits lipid molecules into fatty acids and glycerol?',
        choices: [
          { id: 'lipase', label: 'Lipase enzyme (bile only increases surface area)', role: 'proven', isCorrect: true, feedback: 'Exact: bile emulsifies physically; lipase digests chemically.' },
          { id: 'bile', label: 'Bile salts act as the fat-digesting enzyme', role: 'moves', isCorrect: false, feedback: 'Bile contains zero enzymes; it only emulsifies and neutralises stomach acid.' },
        ],
      },
    },
    {
      id: 'lipase',
      kind: 'answer',
      label: 'Lipase hydrolyses droplets rapidly across the expanded surface',
      math: '\\text{Lipid droplets} \\xrightarrow{\\text{lipase}} {proven:\\text{glycerol} + \\text{fatty acids}}',
      reason: 'Together, alkaline bile and pancreatic lipase speed up fat digestion dramatically.',
      caption: 'Physical emulsification sets up fast chemical hydrolysis by lipase.',
    },
  ],
  renderDiagram(pose) {
    return drawBarModel({
      ariaLabel: 'Emulsification multiplies surface area for lipase enzyme',
      banner: 'BILE = PHYSICAL SURFACE AREA · LIPASE = CHEMICAL',
      badges: [{ text: 'More droplets = faster lipase rate', role: 'proven' }],
      bars: [
        { label: 'Step 1: Bile', segments: [{ weight: 10, label: 'Big oil glob -> tiny droplets (huge SA)', role: 'given' }] },
        { label: 'Step 2: Lipase', segments: [{ weight: 10, label: 'Lipid -> Glycerol + Fatty acids (chemical)', role: 'proven' }] },
      ],
    }, pose);
  },
};

const bio07VillusRoutes = {
  id: 'bio07-villus-routes',
  subject: 'biology',
  kind: 'example',
  chapter: 7,
  sectionCode: '7.4',
  kicker: 'Ch 7 · Intestinal Absorption',
  title: 'Two exit highways from a villus: blood capillary vs lacteal',
  prompt: 'Sort digested {given:glucose \\& amino acids} vs {moves:fatty acids \\& glycerol} inside an intestinal villus.',
  sayBack: 'Water-soluble glucose and amino acids enter villus blood capillaries; reassembled fats enter the central lymphatic lacteal.',
  steps: [
    {
      id: 'water-sol',
      label: 'Water-soluble sugars and amino acids cross into the blood capillary',
      math: '{given:\\text{Glucose, amino acids}} \\rightarrow \\text{Blood capillary} \\rightarrow \\text{Liver}',
      reason: 'The hepatic portal vein brings fresh nutrients straight to the liver first.',
      caption: 'One-cell-thick villus walls keep the diffusion distance tiny.',
    },
    {
      id: 'fat-sol',
      kind: 'answer',
      label: 'Fats enter the central lacteal vessel of the lymphatic system',
      math: '{moves:\\text{Fatty acids + glycerol}} \\rightarrow {proven:\\text{Lacteal (lymph)}}',
      reason: 'Re-packaged lipid droplets are carried through lymph before joining blood.',
      caption: 'Microvilli and rich capillaries maximise absorption across the gut wall.',
    },
  ],
  renderDiagram(pose) {
    return drawCircuitFlow({
      mode: 'synapse',
      ariaLabel: 'Villus absorption into blood capillaries and lacteal',
      banner: 'TWO ABSORPTION ROUTES INSIDE EVERY VILLUS',
      badges: [{ text: '1-cell wall + huge microvilli area', role: 'proven' }],
      nodes: [
        { label: 'Gut Lumen', sub: 'Digested food', role: 'given' },
        { label: 'Microvilli', sub: 'Huge area', role: 'stays' },
        { label: 'Capillary', sub: 'Glucose, AA', role: 'proven' },
        { label: 'Lacteal', sub: 'Fats (lymph)', role: 'moves' },
      ],
      footerLabel: 'Sugars & amino acids -> blood · fats -> lacteal',
    }, pose);
  },
};

const bio07BileDigestTrap = {
  id: 'bio07-bile-digest-trap',
  subject: 'biology',
  kind: 'mistake',
  chapter: 7,
  sectionCode: '7.3',
  kicker: 'Ch 7 · Watch Out',
  title: 'Bile is NOT an enzyme and does NOT digest starch or protein',
  ctaLabel: 'Check bile’s two exact jobs',
  prompt: 'State the two roles of bile made in the liver and stored in the gall bladder.',
  sayBack: 'Bile neutralises acidic stomach chyme to alkaline pH for intestinal enzymes, and emulsifies fat physically without breaking chemical bonds.',
  steps: [
    {
      id: 'trap',
      kind: 'mistake',
      label: 'Tempting mistake: calling bile an enzyme made in the gall bladder',
      math: '\\text{Bile} \\neq {moves:\\text{enzyme}}',
      reason: 'The liver makes bile; the gall bladder only stores and releases it.',
      caption: 'Bile salts act like dish soap on oil, never like a catalytic enzyme.',
    },
    {
      id: 'fix',
      kind: 'answer',
      label: 'Two roles: neutralise stomach HCl and emulsify fats physically',
      math: '\\text{Bile} = {proven:\\text{Alkaline pH}} + {proven:\\text{Emulsification}}',
      reason: 'Both roles prepare ideal conditions for pancreatic lipase to work fast.',
      caption: 'Made in liver, stored in gall bladder, zero enzymes inside.',
    },
  ],
  renderDiagram(pose) {
    return drawEnzymeCurve({
      ariaLabel: 'Alkaline optimum pH maintained by bile in small intestine',
      banner: 'BILE SETS ALKALINE pH & EMULSIFIES OIL',
      badges: [{ text: 'Made in liver · zero enzymes', role: 'proven' }],
      xLabel: 'Intestinal pH',
      optLabel: 'pH ~8 (lipase)',
      fitLabel: 'Alkaline pH',
      fitSub: 'Lipase optimal',
      denatLabel: 'Acidic pH 2',
      denatSub: 'Lipase unfolds',
    }, pose);
  },
};

const bio07EgestionTrap = {
  id: 'bio07-egestion-trap',
  subject: 'biology',
  kind: 'mistake',
  chapter: 7,
  sectionCode: '7.1',
  kicker: 'Ch 7 · Watch Out',
  title: 'Passing faeces is egestion, NOT metabolic excretion',
  ctaLabel: 'Compare excretion with egestion',
  prompt: 'Classify urea in urine, CO₂ from lungs, and undigested cellulose in faeces.',
  sayBack: 'Excretion removes metabolic waste made inside cells (CO₂, urea); egestion removes undigested food that never entered body cells.',
  steps: [
    {
      id: 'trap',
      kind: 'mistake',
      label: 'Tempting mistake: listing faeces as an excretory product',
      math: '\\text{Faeces (undigested fibre)} \\neq {moves:\\text{excretion}}',
      reason: 'Undigested cellulose stayed inside the hollow gut tube from mouth to anus.',
      caption: 'Material that never entered a cell cannot be metabolic waste.',
    },
    {
      id: 'fix',
      kind: 'answer',
      label: 'Excretion = CO₂ + urea from cells; egestion = undigested faeces',
      math: '\\text{Excretion: } {proven:\\text{CO}_2, \\text{urea}} \\quad | \\quad \\text{Egestion: } {stays:\\text{faeces}}',
      reason: 'Keeping cellular waste distinct from gut residue clarifies both systems.',
      caption: 'Lungs and kidneys excrete cellular waste; the gut egests leftover fibre.',
    },
  ],
  renderDiagram(pose) {
    return drawBarModel({
      ariaLabel: 'Excretion vs egestion biological definitions',
      banner: 'EXCRETION = CELL WASTE · EGESTION = GUT RESIDUE',
      badges: [{ text: 'CO₂ & urea = excreted · fibre = egested', role: 'proven' }],
      bars: [
        { label: 'Excretion', segments: [{ weight: 5, label: 'CO₂ (lungs)', role: 'proven' }, { weight: 5, label: 'Urea (kidneys)', role: 'given' }] },
        { label: 'Egestion', segments: [{ weight: 10, label: 'Undigested faeces (never in cells)', role: 'stays' }] },
      ],
    }, pose);
  },
};

const bio08DoublePump = {
  id: 'bio08-double-pump',
  subject: 'biology',
  kind: 'example',
  chapter: 8,
  sectionCode: '8.3',
  kicker: 'Ch 8 · Double Circulation',
  title: 'Why the left ventricle wall is three times thicker than the right',
  prompt: 'Compare the {given:pulmonary loop (lungs)} with the {moves:systemic loop (whole body)}.',
  sayBack: 'Both ventricles pump the same volume per beat, but the left ventricle generates far higher pressure to push blood all the way around the body.',
  steps: [
    {
      id: 'right',
      label: 'Right ventricle sends blood softly to delicate nearby lungs',
      math: '\\text{Right ventricle} \\rightarrow {given:\\text{Lungs (low pressure)}}',
      reason: 'High pressure would burst the thin alveolar capillaries in the lungs.',
      caption: 'A thinner right wall matches the short, low-resistance lung circuit.',
    },
    {
      id: 'predict-left',
      kind: 'predict-gate',
      label: 'Predict why the left ventricle needs thick muscle',
      math: '\\text{Left ventricle} \\rightarrow {moves:\\text{Head, legs \\& organs}}',
      reason: 'Compare the flow resistance of the whole body to the nearby lungs.',
      caption: 'Decide what thicker left ventricular muscle actually changes.',
      predict: {
        prompt: 'The left ventricle has a much thicker muscular wall so it can:',
        choices: [
          { id: 'pressure', label: 'Generate higher pressure for the long body circuit', role: 'proven', isCorrect: true, feedback: 'Exact: same stroke volume (~70 mL), much higher driving pressure.' },
          { id: 'volume', label: 'Hold three times more blood per beat than the right', role: 'moves', isCorrect: false, feedback: 'Both sides must pump equal volume per beat or blood would pool.' },
        ],
      },
    },
    {
      id: 'ans',
      kind: 'answer',
      label: 'Double circulation keeps lungs gentle and body flow fast',
      math: 'V_L = V_R\\text{ per beat},\\quad {proven:P_L \\gg P_R}',
      reason: 'Separating oxygenated and deoxygenated blood supports warm-blooded metabolism.',
      caption: 'Two side-by-side pumps solve the pressure tradeoff cleanly.',
    },
  ],
  renderDiagram(pose) {
    return drawCircuitFlow({
      ariaLabel: 'Double circulatory pulmonary and systemic loops',
      banner: 'SAME VOLUME PER BEAT · DIFFERENT PRESSURES',
      badges: [{ text: 'Thin R wall (lungs) · thick L wall (body)', role: 'proven' }],
    }, pose);
  },
};

const bio08BreathingPressure = {
  id: 'bio08-breathing-pressure',
  subject: 'biology',
  kind: 'example',
  chapter: 8,
  sectionCode: '8.1',
  kicker: 'Ch 8 · Ventilation Mechanics',
  title: 'Diaphragm flattens → chest expands → air is pushed in',
  prompt: 'Trace what happens inside the thorax when you inhale.',
  sayBack: 'Contracting the diaphragm and external intercostals enlarges chest volume, which lowers lung pressure below atmospheric pressure so air flows in.',
  steps: [
    {
      id: 'expand',
      label: 'Diaphragm contracts flat and ribs lift upward and outward',
      math: '\\text{Muscles contract} \\rightarrow {given:\\text{Thorax volume } \\uparrow}',
      reason: 'Lungs contain zero muscles; the ribcage and diaphragm stretch them.',
      caption: 'Enlarging the chest cavity gives trapped air molecules more room.',
    },
    {
      id: 'pressure',
      kind: 'answer',
      label: 'Lower internal pressure lets outside air push down into the lungs',
      math: 'V_{\\text{lungs}} \\uparrow \\rightarrow P_{\\text{lungs}} < P_{\\text{atm}} \\rightarrow {proven:\\text{Air pushed in}}',
      reason: 'Boyle’s law governs breathing: higher volume means lower pressure.',
      caption: 'Atmospheric pressure pushes air into the expanded lungs.',
    },
  ],
  renderDiagram(pose) {
    return drawCircuitFlow({
      mode: 'synapse',
      ariaLabel: 'Inhale mechanics causal chain from diaphragm to air entry',
      banner: 'VOLUME UP -> PRESSURE DOWN -> AIR PUSHED IN',
      badges: [{ text: 'Lungs have zero muscles of their own', role: 'proven' }],
      nodes: [
        { label: 'Diaphragm', sub: 'Flattens', role: 'given' },
        { label: 'Volume', sub: 'Increases', role: 'stays' },
        { label: 'Pressure', sub: 'Drops < atm', role: 'moves' },
        { label: 'Airflow', sub: 'Pushed in', role: 'proven' },
      ],
      footerLabel: 'Breathing works by Boyle’s law pressure differences',
    }, pose);
  },
};

const bio08BlueBloodTrap = {
  id: 'bio08-blue-blood-trap',
  subject: 'biology',
  kind: 'mistake',
  chapter: 8,
  sectionCode: '8.4',
  kicker: 'Ch 8 · Watch Out',
  title: 'Deoxygenated blood is dark red, NEVER blue',
  ctaLabel: 'Why diagrams colour veins blue',
  prompt: 'Look at wrist veins under skin versus real venous blood in a clinic tube.',
  sayBack: 'Human blood uses iron-rich haemoglobin, so it is bright scarlet when oxygenated and deep maroon-red when deoxygenated — never blue.',
  steps: [
    {
      id: 'trap',
      kind: 'mistake',
      label: 'Tempting mistake: thinking venous blood is blue until it touches air',
      math: '\\text{Venous blood} \\neq {moves:\\text{blue liquid}}',
      reason: 'Skin scatters blue light more strongly than red, creating an optical illusion.',
      caption: 'Textbook blue arrows are only a colour-coding convention.',
    },
    {
      id: 'fix',
      kind: 'answer',
      label: 'Oxygenated blood is bright red; deoxygenated blood is dark red',
      math: '\\text{HbO}_2 = {moves:\\text{bright red}},\\quad \\text{Hb} = {proven:\\text{dark maroon-red}}',
      reason: 'Haemoglobin stays red in every state of oxygen binding.',
      caption: 'Both arteries and veins carry red blood; only oxygen saturation differs.',
    },
  ],
  renderDiagram(pose) {
    return drawBarModel({
      ariaLabel: 'Oxygenated bright red vs deoxygenated dark red blood',
      banner: 'HUMAN BLOOD IS ALWAYS RED (IRON HAEMOGLOBIN)',
      badges: [{ text: 'Blue in diagrams = colour code only', role: 'proven' }],
      bars: [
        { label: 'Arterial (HbO₂)', segments: [{ weight: 10, label: 'Bright scarlet red (~98% O₂)', role: 'moves' }] },
        { label: 'Venous (Hb)', segments: [{ weight: 7, label: 'Dark maroon-red (~75% O₂)', role: 'given' }, { weight: 3, label: 'Never blue', role: 'stays' }] },
      ],
    }, pose);
  },
};

const bio09ReflexSynapse = {
  id: 'bio09-reflex-synapse',
  subject: 'biology',
  kind: 'example',
  chapter: 9,
  sectionCode: '9.2',
  kicker: 'Ch 9 · Reflex Arc & Synapses',
  title: 'Electrical impulse along axon → chemical neurotransmitters across gap',
  prompt: 'Pull your hand off a hot kettle via {given:sensory -> relay -> motor} neurones.',
  sayBack: 'Nerve impulses travel electrically along each neurone, then switch to diffusing chemical neurotransmitters across the tiny synaptic cleft.',
  steps: [
    {
      id: 'arc',
      label: 'Receptor fires an electrical impulse straight to the spinal cord',
      math: '{given:\\text{Receptor}} \\rightarrow \\text{Sensory} \\rightarrow \\text{Relay (spine)} \\rightarrow {proven:\\text{Motor}}',
      reason: 'Routing through the spinal cord protects skin before conscious thought arrives.',
      caption: 'The reflex arc bypasses conscious brain delay for speed.',
    },
    {
      id: 'predict-gap',
      kind: 'predict-gate',
      label: 'Predict how the signal crosses the microscopic gap between neurones',
      math: '\\text{Pre-synaptic axon} \\;\\; [\\text{cleft}] \\;\\; \\text{Post-synaptic receptor}',
      reason: 'Electricity cannot jump across watery extracellular fluid directly.',
      caption: 'Identify what carries the message across the synaptic gap.',
      predict: {
        prompt: 'Across the synaptic gap between two neurones, the signal travels as:',
        choices: [
          { id: 'chem', label: 'Neurotransmitter chemicals diffusing to matching receptors', role: 'proven', isCorrect: true, feedback: 'Exact: chemical diffusion also enforces one-way signal traffic.' },
          { id: 'spark', label: 'A tiny electric spark leaping through the gap', role: 'moves', isCorrect: false, feedback: 'Neurones convert electrical spikes into chemical neurotransmitters at synapses.' },
        ],
      },
    },
    {
      id: 'ans',
      kind: 'answer',
      label: 'Synapses guarantee one-way signalling and signal integration',
      math: '\\text{Electrical} \\rightarrow {moves:\\text{Chemical diffusion}} \\rightarrow {proven:\\text{New electrical spike}}',
      reason: 'Vesicles sit only on the sending side and receptors only on the receiving side.',
      caption: 'That asymmetry guarantees impulses travel strictly in one direction.',
    },
  ],
  renderDiagram(pose) {
    return drawCircuitFlow({
      mode: 'synapse',
      ariaLabel: 'Reflex arc electrical to chemical synapse relay',
      banner: 'ELECTRICAL ALONG AXON · CHEMICAL ACROSS GAP',
      badges: [{ text: 'Synapses enforce 1-way flow', role: 'proven' }],
      footerLabel: 'Receptor -> Sensory -> Synapse (chemical) -> Motor -> Muscle',
    }, pose);
  },
};

const bio09EyeFocus = {
  id: 'bio09-eye-focus',
  subject: 'biology',
  kind: 'example',
  chapter: 9,
  sectionCode: '9.3',
  kicker: 'Ch 9 · Eye Accommodation',
  title: 'Focusing on a near book: ciliary muscle contracts, lens fattens',
  prompt: 'Shift your gaze from a distant mountain to a {given:near book page}.',
  sayBack: 'To focus near light strongly, the circular ciliary muscle contracts, suspensory ligaments slacken, and the elastic lens bulges thicker.',
  steps: [
    {
      id: 'muscle',
      label: 'Circular ciliary muscle contracts inward like a drawstring',
      math: '\\text{Ciliary muscle: } {moves:\\text{contracts}} \\rightarrow \\text{Ligaments: } {stays:\\text{slacken}}',
      reason: 'Shrinking the ring releases outward tension on the suspensory ligaments.',
      caption: 'Remember the counter-intuitive pair: muscle contracts, ligaments go slack.',
    },
    {
      id: 'lens',
      kind: 'answer',
      label: 'Elastic lens rebounds thicker to bend diverging near rays onto retina',
      math: '\\text{Lens thickens} \\rightarrow {proven:\\text{Strong refraction -> sharp retina image}}',
      reason: 'Near objects emit diverging rays that need a fatter, stronger lens.',
      caption: 'For distant viewing, ciliary muscles relax and ligaments pull the lens thin.',
    },
  ],
  renderDiagram(pose) {
    return drawCircuitFlow({
      mode: 'eye',
      near: true,
      ariaLabel: 'Eye lens accommodation focusing near object sharply on retina',
      banner: 'NEAR FOCUS: CILIARY CONTRACTS -> LIGAMENTS SLACK',
      badges: [{ text: 'Fatter lens bends diverging rays harder', role: 'proven' }],
    }, pose);
  },
};

const bio09ImpulseHeightTrap = {
  id: 'bio09-impulse-height-trap',
  subject: 'biology',
  kind: 'mistake',
  chapter: 9,
  sectionCode: '9.2',
  kicker: 'Ch 9 · Watch Out',
  title: 'Stronger stimuli raise spike FREQUENCY, not voltage height',
  ctaLabel: 'Compare gentle touch vs strong press',
  prompt: 'Record a sensory neurone during a soft tap versus a hard press.',
  sayBack: 'Action potentials are all-or-nothing spikes of identical amplitude; the brain measures stimulus strength by how many spikes fire per second.',
  steps: [
    {
      id: 'trap',
      kind: 'mistake',
      label: 'Tempting mistake: drawing taller spikes for stronger stimuli',
      math: '\\text{Stronger stimulus} \\neq {moves:\\text{taller voltage spike}}',
      reason: 'Every action potential peaks at the exact same voltage (~+40 mV).',
      caption: 'Amplitude stays locked like digital Morse-code pulses.',
    },
    {
      id: 'fix',
      kind: 'answer',
      label: 'Higher intensity fires more identical spikes per second',
      math: '\\text{Height} = {stays:\\text{constant}},\\quad \\text{Frequency} = {proven:\\text{increases}}',
      reason: 'Frequency coding resists electrical noise over long nerve fibres.',
      caption: 'A hard press sends rapid bursts of identical spikes.',
    },
  ],
  renderDiagram(pose) {
    return drawBarModel({
      ariaLabel: 'Stimulus strength encoded as spike frequency not amplitude',
      banner: 'ALL-OR-NOTHING SPIKES · FREQUENCY ENCODES STRENGTH',
      badges: [{ text: 'Same height · more spikes per second', role: 'proven' }],
      bars: [
        { label: 'Gentle touch', segments: [{ weight: 2, label: '2 spikes/s', role: 'given' }, { weight: 8, label: 'Quiet gap', role: 'stays' }] },
        { label: 'Hard press', segments: [{ weight: 8, label: '8 identical spikes/s', role: 'proven' }, { weight: 2, label: 'Gap', role: 'stays' }] },
      ],
    }, pose);
  },
};

const bio09AuxinSunTrap = {
  id: 'bio09-auxin-sun-trap',
  subject: 'biology',
  kind: 'mistake',
  chapter: 9,
  sectionCode: '9.4',
  kicker: 'Ch 9 · Watch Out',
  title: 'Auxin migrates to the shaded side — sunlight does NOT destroy it',
  ctaLabel: 'See why stems bend toward light',
  prompt: 'Shine light from the left onto a growing oat shoot tip.',
  sayBack: 'Auxin redistributes sideways to the shaded side of a shoot, making shaded cells elongate faster so the stem curves toward the light.',
  steps: [
    {
      id: 'trap',
      kind: 'mistake',
      label: 'Tempting mistake: saying sunlight destroys auxin or shoots pull toward sun',
      math: '\\text{Lit side auxin} \\neq {moves:\\text{destroyed by sun}}',
      reason: 'Total auxin stays conserved; lateral transport shifts it to the darker side.',
      caption: 'The shoot has no muscles pulling it toward the window.',
    },
    {
      id: 'fix',
      kind: 'answer',
      label: 'Higher auxin on shaded side lengthens shaded cells more, bending stem',
      math: '\\text{Shaded side: } {proven:\\text{more auxin -> longer cells}} \\rightarrow \\text{Bends to light}',
      reason: 'Differential cell elongation pushes the stem tip gracefully toward light.',
      caption: 'Unequal growth on opposite flanks curves the shoot smoothly.',
    },
  ],
  renderDiagram(pose) {
    return drawBarModel({
      ariaLabel: 'Auxin concentration and cell elongation on lit vs shaded shoot flank',
      banner: 'AUXIN SHIFTS TO SHADED SIDE -> LONGER CELLS',
      badges: [{ text: 'Shaded flank grows faster -> bends to light', role: 'proven' }],
      bars: [
        { label: 'Lit flank', segments: [{ weight: 3, label: '30% auxin -> shorter', role: 'given' }] },
        { label: 'Shaded flank', segments: [{ weight: 7, label: '70% auxin -> longer', role: 'proven' }] },
      ],
    }, pose);
  },
};

const bio10GlucoseLoop = {
  id: 'bio10-glucose-loop',
  subject: 'biology',
  kind: 'example',
  chapter: 10,
  sectionCode: '10.1',
  kicker: 'Ch 10 · Homeostasis',
  title: 'Insulin & glucagon: keeping blood glucose near 5 mmol/L',
  prompt: 'Track blood glucose after a {moves:sweet meal} and during a {given:long fast}.',
  sayBack: 'Negative feedback reverses any drift from the setpoint: insulin stores excess glucose as liver glycogen, while glucagon releases glucose back into blood.',
  steps: [
    {
      id: 'high',
      label: 'High blood glucose triggers pancreas insulin release',
      math: '\\text{Glucose } \\uparrow \\rightarrow {moves:\\text{Insulin}} \\rightarrow \\text{Liver stores glycogen}',
      reason: 'Removing excess glucose pulls blood concentration back down to setpoint.',
      caption: 'Insulin tells liver and muscle cells to absorb and store glucose.',
    },
    {
      id: 'predict-low',
      kind: 'predict-gate',
      label: 'Predict which hormone restores low blood glucose during fasting',
      math: '\\text{Glucose } \\downarrow \\rightarrow {given:\\text{?}} \\rightarrow \\text{Glycogen } \\rightarrow \\text{Glucose}',
      reason: 'Notice the exact spelling difference between the storage carb and the hormone.',
      caption: 'Pick the pancreas hormone that raises falling blood glucose.',
      predict: {
        prompt: 'When blood glucose drops too low, the pancreas releases:',
        choices: [
          { id: 'glucagon', label: 'Glucagon, telling the liver to break glycogen into glucose', role: 'proven', isCorrect: true, feedback: 'Exact: glucagon ("glucose-gone") brings glucose back up.' },
          { id: 'glycogen', label: 'Glycogen directly into the bloodstream', role: 'moves', isCorrect: false, feedback: 'Glycogen is the insoluble storage polymer; glucagon is the hormone.' },
        ],
      },
    },
    {
      id: 'ans',
      kind: 'answer',
      label: 'Opposing hormones hold blood glucose steady around setpoint',
      math: '\\text{High: } \\text{Insulin } (\\downarrow) \\quad | \\quad \\text{Low: } {proven:\\text{Glucagon } (\\uparrow)}',
      reason: 'Two antagonistic effectors counteract rises and drops smoothly.',
      caption: 'Negative feedback always pushes a drifting variable back toward normal.',
    },
  ],
  renderDiagram(pose) {
    return drawFeedbackLoop({
      ariaLabel: 'Insulin and glucagon negative feedback blood glucose loop',
      banner: 'NEGATIVE FEEDBACK REVERSES DRIFT FROM SETPOINT',
      badges: [{ text: 'Insulin lowers · Glucagon raises', role: 'proven' }],
      setpoint: 'Blood ~5 mmol/L',
    }, pose);
  },
};

const bio10NephronLedger = {
  id: 'bio10-nephron-ledger',
  subject: 'biology',
  kind: 'example',
  chapter: 10,
  sectionCode: '10.3',
  kicker: 'Ch 10 · Kidney Nephron',
  title: 'Ultrafiltration + 100% selective glucose reabsorption',
  prompt: 'Follow {given:proteins}, {proven:glucose}, and {moves:urea} through a kidney nephron.',
  sayBack: 'High pressure filters small solutes into the nephron while keeping large proteins in blood; the tubule then reabsorbs 100% of glucose and leaves urea in urine.',
  steps: [
    {
      id: 'filter',
      label: 'Glomerulus filters small molecules; huge proteins stay in blood',
      math: '\\text{Filtered: } {given:\\text{H}_2\\text{O, glucose, urea}} \\quad | \\quad \\text{Kept in blood: } {stays:\\text{proteins}}',
      reason: 'Size-selective ultrafiltration happens under high arterial pressure.',
      caption: 'Healthy urine contains zero large plasma proteins.',
    },
    {
      id: 'reabsorb',
      kind: 'answer',
      label: 'Tubule actively reabsorbs 100% of glucose; urea exits in urine',
      math: '\\text{Reabsorbed: } {proven:100\\%\\text{ glucose}} \\quad | \\quad \\text{Urine: } {moves:\\text{urea + excess H}_2\\text{O}}',
      reason: 'Selective reabsorption saves valuable fuel while flushing toxic urea.',
      caption: 'Finding glucose in urine signals that blood glucose overwhelmed the pumps.',
    },
  ],
  renderDiagram(pose) {
    return drawBarModel({
      ariaLabel: 'Nephron ultrafiltration and selective reabsorption ledger',
      banner: 'FILTER BY SIZE · REABSORB 100% GLUCOSE',
      badges: [{ text: 'Proteins stay in blood · urea leaves', role: 'proven' }],
      bars: [
        { label: 'Proteins', segments: [{ weight: 10, label: '100% stays in blood (too big)', role: 'stays' }] },
        { label: 'Glucose', segments: [{ weight: 5, label: 'Filtered', role: 'given' }, { weight: 5, label: '100% reabsorbed', role: 'proven' }] },
        { label: 'Urea', segments: [{ weight: 10, label: 'Filtered -> excreted in urine', role: 'moves' }] },
      ],
    }, pose);
  },
};

const bio10CapillaryMoveTrap = {
  id: 'bio10-capillary-move-trap',
  subject: 'biology',
  kind: 'mistake',
  chapter: 10,
  sectionCode: '10.2',
  kicker: 'Ch 10 · Watch Out',
  title: 'Skin arterioles widen — capillaries NEVER migrate closer to skin',
  ctaLabel: 'Fix the vasodilation mechanism',
  prompt: 'Explain why skin flushes warm and red during exercise.',
  sayBack: 'Capillaries are anchored in place; muscular arterioles supplying them widen (vasodilate), sending more warm blood near the skin surface to radiate heat.',
  steps: [
    {
      id: 'trap',
      kind: 'mistake',
      label: 'Tempting mistake: writing "capillaries move up closer to the skin"',
      math: '\\text{Capillaries} \\neq {moves:\\text{moving upward}}',
      reason: 'Blood vessels stay anchored in tissue; they cannot crawl through skin.',
      caption: 'Examiners flag "capillaries move closer" as a classic misconception.',
    },
    {
      id: 'fix',
      kind: 'answer',
      label: 'Arterioles vasodilate so MORE blood flows through surface capillaries',
      math: '\\text{Arterioles widen (vasodilation)} \\rightarrow {proven:\\text{more surface blood flow -> heat loss}}',
      reason: 'More warm blood flowing near the air accelerates heat loss by radiation.',
      caption: 'The vessel diameter changes, never the capillary’s depth.',
    },
  ],
  renderDiagram(pose) {
    return drawFeedbackLoop({
      ariaLabel: 'Skin arteriole vasodilation and vasoconstriction at fixed depth',
      banner: 'ARTERIOLES WIDEN OR NARROW · DEPTH STAYS FIXED',
      badges: [{ text: 'Capillaries stay anchored in place', role: 'proven' }],
      setpoint: 'Core ~37 °C',
      highBranch: 'Too hot -> Arterioles vasodilate + sweat',
      lowBranch: 'Too cold -> Arterioles vasoconstrict + shiver',
    }, pose);
  },
};

const bio10VaccineTrap = {
  id: 'bio10-vaccine-trap',
  subject: 'biology',
  kind: 'mistake',
  chapter: 10,
  sectionCode: '10.4',
  kicker: 'Ch 10 · Watch Out',
  title: 'Vaccines train memory cells; they do NOT inject permanent antibodies',
  ctaLabel: 'See why memory cells beat re-infection',
  prompt: 'Explain how a childhood vaccine protects you years later.',
  sayBack: 'A vaccine presents harmless antigens so your own white blood cells make long-lived memory lymphocytes that respond faster and stronger to a real pathogen.',
  steps: [
    {
      id: 'trap',
      kind: 'mistake',
      label: 'Tempting mistake: thinking vaccines are antibiotics or injected antibodies',
      math: '\\text{Vaccine} \\neq {moves:\\text{antibiotic or permanent drug}}',
      reason: 'Injected antibodies fade in weeks; antibiotics never work on viruses.',
      caption: 'Lasting immunity comes from your own trained immune memory.',
    },
    {
      id: 'fix',
      kind: 'answer',
      label: 'Harmless antigens trigger memory cells for rapid secondary response',
      math: '\\text{Antigen} \\rightarrow {proven:\\text{Memory lymphocytes}} \\rightarrow \\text{Fast antibody surge later}',
      reason: 'If the real pathogen arrives, memory cells flood blood with antibodies immediately.',
      caption: 'Training the immune system safely prevents illness before symptoms start.',
    },
  ],
  renderDiagram(pose) {
    return drawCircuitFlow({
      mode: 'synapse',
      ariaLabel: 'Vaccine antigen to memory cell to rapid secondary antibody surge',
      banner: 'VACCINES TRAIN LONG-LIVED MEMORY CELLS',
      badges: [{ text: 'Active immunity · faster 2nd response', role: 'proven' }],
      nodes: [
        { label: 'Vaccine', sub: 'Safe antigen', role: 'given' },
        { label: 'Lymphocyte', sub: 'Recognises', role: 'stays' },
        { label: 'Memory Cell', sub: 'Stays years', role: 'proven' },
        { label: 'Real Germ', sub: 'Fast surge', role: 'moves' },
      ],
      footerLabel: 'Memory cells mount a faster, bigger antibody surge on exposure',
    }, pose);
  },
};

export const BOARDS = {
  'bio07-emulsify-lipase': bio07EmulsifyLipase,
  'bio07-villus-routes': bio07VillusRoutes,
  'bio07-bile-digest-trap': bio07BileDigestTrap,
  'bio07-egestion-trap': bio07EgestionTrap,
  'bio08-double-pump': bio08DoublePump,
  'bio08-breathing-pressure': bio08BreathingPressure,
  'bio08-blue-blood-trap': bio08BlueBloodTrap,
  'bio09-reflex-synapse': bio09ReflexSynapse,
  'bio09-eye-focus': bio09EyeFocus,
  'bio09-impulse-height-trap': bio09ImpulseHeightTrap,
  'bio09-auxin-sun-trap': bio09AuxinSunTrap,
  'bio10-glucose-loop': bio10GlucoseLoop,
  'bio10-nephron-ledger': bio10NephronLedger,
  'bio10-capillary-move-trap': bio10CapillaryMoveTrap,
  'bio10-vaccine-trap': bio10VaccineTrap,
};
