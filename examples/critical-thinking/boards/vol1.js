// examples/critical-thinking/boards/vol1.js — Chapters 1-5 Critical Thinking worked-example & fallacy micro-boards.

import {
  drawDenominatorGrid,
  drawSurvivorshipPlot,
  drawSimpsonBars,
  drawBayesTree,
  drawEvidenceAudit,
} from '@saxster/atlas/ct_board_diagrams.js';
import { ratePer100k, bayesPosteriorPct, simpsonSummary } from './model.js';

const DENOM_PRESETS = [
  { aEvents: 420, aPop: 100000, bEvents: 150, bPop: 25000 },
  { aEvents: 600, aPop: 200000, bEvents: 180, bPop: 30000 },
  { aEvents: 250, aPop: 100000, bEvents: 90, bPop: 20000 },
];

function makeDenominatorBoard(idx = 0) {
  const v = DENOM_PRESETS[((idx % DENOM_PRESETS.length) + DENOM_PRESETS.length) % DENOM_PRESETS.length];
  const rA = ratePer100k(v.aEvents, v.aPop);
  const rB = ratePer100k(v.bEvents, v.bPop);
  return {
    id: 'ct01-denominator-doubt',
    subject: 'critical-thinking',
    kind: 'example',
    chapter: 1,
    sectionCode: '1.2',
    title: 'Never Compare Raw Counts Without a Denominator',
    prompt: `City A reports ${v.aEvents} bike accidents in ${(v.aPop / 1000).toFixed(0)}k riders. City B reports ${v.bEvents} in ${(v.bPop / 1000).toFixed(0)}k riders. Which city has the higher risk per rider?`,
    sayBack: 'A raw numerator hides population size — always divide by the matching denominator before comparing risk.',
    ctaLabel: 'Compare rates with denominators',
    variantCount: DENOM_PRESETS.length,
    makeVariant: makeDenominatorBoard,
    steps: [
      {
        id: 's1',
        label: 'Spot the missing denominator',
        math: `{given:A: ${v.aEvents} events} \\quad vs \\quad {moves:B: ${v.bEvents} events}`,
        reason: 'Raw counts alone make the larger city look more dangerous even when each rider is safer.',
        caption: 'Start by writing both raw counts alongside the total population exposed.',
      },
      {
        id: 's2',
        kind: 'predict-gate',
        label: 'Predict which city is riskier per 100k riders',
        math: `{stays:Rate} = \\frac{Events}{Population} \\times 100,000`,
        reason: 'Normalising both cities to the same 100,000-rider base lets us compare fairly.',
        caption: 'Before calculating, predict whether City A or City B has the higher accident rate.',
        predict: {
          prompt: 'Which city has the higher accident rate per 100,000 riders?',
          choices: [
            { id: 'a', label: `City A (${v.aEvents} > ${v.bEvents})`, isCorrect: rA > rB, feedback: rA > rB ? 'Correct.' : 'Look at the denominator: City A has far more riders.' },
            { id: 'b', label: 'City B (smaller denominator)', isCorrect: rB > rA, feedback: rB > rA ? 'Right! Dividing by a much smaller rider pool pushes City B’s rate above City A’s.' : 'Check both ratios carefully.' },
          ],
        },
      },
      {
        id: 's3',
        kind: 'answer',
        label: 'Compute both normalised rates',
        math: `{given:A = ${rA}/100k}, \\quad {moves:B = ${rB}/100k} \\implies {proven:City B is ${(rB / rA).toFixed(1)}× riskier}`,
        reason: 'Once both numbers share the exact same denominator, the risk ranking flips cleanly.',
        caption: 'Always ask: out of how many?',
      },
    ],
    renderDiagram: (pose) => {
      const normalized = (pose?.stepIndex ?? 0) >= 2;
      return drawDenominatorGrid({
        banner: normalized ? 'Rate per 100k riders' : 'Raw counts only (before dividing)',
        groups: normalized
          ? [
            { label: 'City A', rawText: `${v.aEvents} / ${(v.aPop / 1000).toFixed(0)}k riders`, rate: rA, rateLabel: `${rA}`, role: 'given' },
            { label: 'City B', rawText: `${v.bEvents} / ${(v.bPop / 1000).toFixed(0)}k riders`, rate: rB, rateLabel: `${rB}`, role: 'moves' },
          ]
          : [
            { label: 'City A', rawText: `${v.aEvents} events (${(v.aPop / 1000).toFixed(0)}k riders)`, rate: v.aEvents, rateLabel: `${v.aEvents}`, role: 'given' },
            { label: 'City B', rawText: `${v.bEvents} events (${(v.bPop / 1000).toFixed(0)}k riders)`, rate: v.bEvents, rateLabel: `${v.bEvents}`, role: 'moves' },
          ],
        footerLabel: normalized ? `City B rate is ${(rB / rA).toFixed(1)}× higher` : 'Divide by exposed population first',
      }, pose);
    },
  };
}

const ct01Trap = {
  id: 'ct01-raw-count-trap',
  subject: 'critical-thinking',
  kind: 'mistake',
  chapter: 1,
  sectionCode: '1.3',
  title: 'Trap: Comparing Headline Totals Without Base Size',
  prompt: 'A headline claims "10× more hospital visits happen after eating rice than after eating wild mushrooms — so rice is deadlier!" Expose the denominator fallacy.',
  sayBack: 'Huge base exposure produces large raw totals even when per-serving risk is tiny.',
  ctaLabel: 'See why raw totals lie',
  steps: [
    {
      id: 'm1',
      kind: 'mistake',
      label: 'The seductive numerator trap',
      math: `{moves:Visits(rice) = 500} > {given:Visits(mushroom) = 50}`,
      reason: 'Comparing raw counts treats 100 million rice meals and 200 mushroom meals as equal exposure.',
      caption: 'The headline only prints the numerator.',
    },
    {
      id: 'm2',
      kind: 'answer',
      label: 'Restore the hidden denominator',
      math: `{stays:Risk(rice) \\approx 0.0005%} \\ll {proven:Risk(wild mushroom) = 25%}`,
      reason: 'Dividing by total meals served immediately reveals which food is genuinely dangerous.',
      caption: 'Every count needs its denominator before it becomes a risk.',
    },
  ],
  renderDiagram: (pose) => drawDenominatorGrid({
    banner: pose.stepIndex === 0 ? 'Trap: Numerator only' : 'Fix: Per-serving risk',
    groups: [
      { label: 'Rice', rawText: '500 / 100M meals', rate: 0.05, rateLabel: '0.0005%', role: 'given' },
      { label: 'Wild fungi', rawText: '50 / 200 meals', rate: 25, rateLabel: '25.0%', role: 'moves' },
    ],
    footerLabel: 'Exposure size reverses the headline',
  }, pose),
};

const SURVIVOR_PRESETS = [
  { returnedWingHits: 84, returnedEngineHits: 12, lostPlanes: 40 },
  { returnedWingHits: 112, returnedEngineHits: 9, lostPlanes: 52 },
  { returnedWingHits: 68, returnedEngineHits: 15, lostPlanes: 31 },
];

function makeSurvivorshipBoard(idx = 0) {
  const v = SURVIVOR_PRESETS[((idx % SURVIVOR_PRESETS.length) + SURVIVOR_PRESETS.length) % SURVIVOR_PRESETS.length];
  return {
    id: 'ct02-wald-survivorship',
    subject: 'critical-thinking',
    kind: 'example',
    chapter: 2,
    sectionCode: '2.1',
    title: 'Abraham Wald & the Missing Bomber Hits',
    prompt: `Returning aircraft show ${v.returnedWingHits} bullet holes on the wings and only ${v.returnedEngineHits} on the engines, while ${v.lostPlanes} aircraft never returned. Where should extra armour go?`,
    sayBack: 'Visible records only show who survived the filter — armour the regions where hits are conspicuously absent.',
    ctaLabel: 'Locate the silent evidence',
    variantCount: SURVIVOR_PRESETS.length,
    makeVariant: makeSurvivorshipBoard,
    steps: [
      {
        id: 's1',
        label: 'Inspect the visible sample',
        math: `{given:Wings: ${v.returnedWingHits} hits}, \\quad {stays:Engines: ${v.returnedEngineHits} hits}`,
        reason: 'Our sample only contains planes that flew all the way back to base.',
        caption: 'Bullet holes cluster on the wings of surviving aircraft.',
      },
      {
        id: 's2',
        kind: 'predict-gate',
        label: 'Account for the missing aircraft',
        math: `{moves:Silent sample: ${v.lostPlanes} lost aircraft}`,
        reason: 'If flak hits randomly across the airframe, where did the missing engine hits go?',
        caption: 'Predict where Wald recommended adding armour.',
        predict: {
          prompt: 'Where should engineers bolt the limited extra armour?',
          choices: [
            { id: 'wings', label: 'The wings (most holes seen)', isCorrect: false, feedback: 'Planes with wing holes made it home — wings are NOT the fatal weak spot!' },
            { id: 'engines', label: 'The engines (fewest holes on survivors)', isCorrect: true, feedback: 'Spot on! Engine hits knocked aircraft out of the returning sample.' },
          ],
        },
      },
      {
        id: 's3',
        kind: 'answer',
        label: 'Armour the silent-evidence zone',
        math: `{stays:Uniform fire} - {given:Returned hits} = {proven:Fatal engine hits}`,
        reason: 'Missing data in a filtered sample carries the decisive causal clue.',
        caption: 'Always ask: which cases disappeared before I counted?',
      },
    ],
    renderDiagram: (pose) => drawSurvivorshipPlot({
      banner: pose.stepIndex === 0 ? 'Survivors only' : 'Include silent losses',
      visibleLabel: `Returned (${v.returnedWingHits} wing)`,
      silentLabel: `Lost (${v.lostPlanes} planes)`,
      showSilent: pose.stepIndex >= 1,
      footerLabel: pose.stepIndex >= 2 ? 'Armour the engines, not the wings' : 'Who is missing from the dataset?',
    }, pose),
  };
}

const ct02Trap = {
  id: 'ct02-survivor-bias-trap',
  subject: 'critical-thinking',
  kind: 'mistake',
  chapter: 2,
  sectionCode: '2.3',
  title: 'Trap: Copying Winners Without Counting Failures',
  prompt: 'A podcast says "Three billionaires dropped out of college, so dropping out causes huge success!" Spot the silent denominator.',
  sayBack: 'Sampling only on the winning outcome hides the vast graveyard of identical bets that failed.',
  ctaLabel: 'Expose the survivor filter',
  steps: [
    {
      id: 'm1',
      kind: 'mistake',
      label: 'Look only at the spotlighted winners',
      math: `{moves:3 famous dropouts} \\rightarrow wrong rule: "drop out to win"`,
      reason: 'Selecting cases because they succeeded guarantees 100% success inside the story.',
      caption: 'The spotlight hides everyone who tried the same move and vanished.',
    },
    {
      id: 'm2',
      kind: 'answer',
      label: 'Restore the unseen failure column',
      math: `{proven:P(success \\mid dropout) \\ll P(dropout \\mid famous headline)}`,
      reason: 'You must compare outcomes across all people who took the action, not only those on magazine covers.',
      caption: 'Draw the graveyard beside the trophy shelf.',
    },
  ],
  renderDiagram: (pose) => drawSurvivorshipPlot({
    banner: 'Trophy shelf vs graveyard',
    visibleLabel: 'Spotlighted winners',
    silentLabel: 'Unseen non-winners',
    showSilent: pose.stepIndex >= 1,
    footerLabel: 'Count every attempt, not just survivors',
  }, pose),
};

const SNOW_PRESETS = [
  { context: 'In 1854 London', banner: '1854 Grand Experiment (per 10k houses)', swDeaths: 1263, swHouses: 40046, lamDeaths: 98, lamHouses: 26107 },
  { context: 'In a river-ward natural experiment', banner: 'Interleaved Pipes (per 10k houses)', swDeaths: 950, swHouses: 35000, lamDeaths: 82, lamHouses: 25000 },
  { context: 'In a harbour-district audit', banner: 'Interleaved Pipes (per 10k houses)', swDeaths: 1400, swHouses: 42000, lamDeaths: 110, lamHouses: 28000 },
];

function makeSnowConfounderBoard(idx = 0) {
  const v = SNOW_PRESETS[((idx % SNOW_PRESETS.length) + SNOW_PRESETS.length) % SNOW_PRESETS.length];
  const swRate = Math.round((v.swDeaths / v.swHouses) * 10000);
  const lamRate = Math.round((v.lamDeaths / v.lamHouses) * 10000);
  const ratio = (swRate / lamRate).toFixed(1);
  return {
    id: 'ct03-john-snow-confounder',
    subject: 'critical-thinking',
    kind: 'example',
    chapter: 3,
    sectionCode: '3.2',
    title: 'John Snow’s Natural Experiment Against Confounders',
    prompt: `${v.context}, two water companies piped interleaved houses on the same streets: Southwark (${v.swDeaths} deaths / ${v.swHouses} houses) vs Lambeth (${v.lamDeaths} deaths / ${v.lamHouses} houses). Why did interleaved streets defeat the miasma theory?`,
    sayBack: 'Holding air, wealth, and street constant isolates the water supply as the true causal lever.',
    ctaLabel: 'Isolate the confounder',
    variantCount: SNOW_PRESETS.length,
    makeVariant: makeSnowConfounderBoard,
    steps: [
      {
        id: 's1',
        label: 'List the rival confounder',
        math: `{given:Rival claim: bad air (miasma) in poor districts}`,
        reason: 'Comparing rich hills to poor riverbanks mixes water quality with air, crowding, and income.',
        caption: 'A confounder varies alongside both the suspected cause and the outcome.',
      },
      {
        id: 's2',
        label: 'Match neighbours on identical streets',
        math: `{stays:Same street, same air} + {moves:Different water pipe}`,
        reason: 'Because Southwark and Lambeth pipes interlaced door-to-door, air and income stayed equal.',
        caption: 'Interleaved delivery created a grand natural experiment.',
      },
      {
        id: 's3',
        kind: 'answer',
        label: 'Compare deaths per 10,000 houses',
        math: `{moves:Southwark: ${swRate}} \\quad vs \\quad {proven:Lambeth: ${lamRate}} \\; (${ratio}×)`,
        reason: `A ${ratio}× gap between next-door neighbours rules out air and nails sewage-tainted water.`,
        caption: 'Control confounders by holding rival causes equal.',
      },
    ],
    renderDiagram: (pose) => drawDenominatorGrid({
      banner: v.banner,
      groups: [
        { label: 'Southwark', rawText: `${v.swDeaths} / ${v.swHouses} houses`, rate: swRate, rateLabel: `${swRate}`, role: 'moves' },
        { label: 'Lambeth', rawText: `${v.lamDeaths} / ${v.lamHouses} houses`, rate: lamRate, rateLabel: `${lamRate}`, role: 'proven' },
      ],
      footerLabel: 'Same air & street → water pipe caused the gap',
    }, pose),
  };
}

const ct03Trap = {
  id: 'ct03-correlation-confounder-trap',
  subject: 'critical-thinking',
  kind: 'mistake',
  chapter: 3,
  sectionCode: '3.4',
  title: 'Trap: Confusing a Shared Confounder With Causation',
  prompt: 'Ice-cream sales and drowning incidents rise together every May. Does banning ice cream prevent drownings?',
  sayBack: 'When a hidden third variable (summer heat) drives both series, changing one does nothing to the other.',
  ctaLabel: 'Find the hidden third variable',
  steps: [
    {
      id: 'm1',
      kind: 'mistake',
      label: 'Jumping from correlation to causation',
      math: `{moves:Ice cream \\uparrow and Drownings \\uparrow} \\not\\implies Ice cream causes drowning`,
      reason: 'Two curves moving together do not tell you which arrow — if any — connects them.',
      caption: 'Look for a common cause upstream of both.',
    },
    {
      id: 'm2',
      kind: 'answer',
      label: 'Draw the confounder fork',
      math: `{stays:Hot weather} \\rightarrow {given:More swimming} \\; \\land \\; {proven:More ice cream}`,
      reason: 'Holding temperature constant (comparing hot days to hot days) makes the spurious link vanish.',
      caption: 'Always hunt for the hidden fork before prescribing an intervention.',
    },
  ],
  renderDiagram: (pose) => drawEvidenceAudit({
    banner: 'Confounder fork',
    cards: [
      { title: 'Hidden Cause', detail: 'Summer heat', sub: 'Drives both', role: 'stays' },
      { title: 'Series A', detail: 'Ice-cream sales', sub: 'Correlated', role: 'given' },
      { title: 'Series B', detail: 'Beach swimming', sub: 'True exposure', role: 'moves' },
    ],
    footerLabel: 'Stratify by temperature → spurious link disappears',
  }, pose),
};

const SIMPSON_PRESETS = [
  { mildA: [81, 87], mildB: [234, 270], sevA: [192, 263], sevB: [55, 80] },
  { mildA: [92, 100], mildB: [270, 300], sevA: [140, 200], sevB: [33, 50] },
  { mildA: [46, 50], mildB: [220, 250], sevA: [150, 200], sevB: [35, 50] },
];

function makeSimpsonBoard(idx = 0) {
  const v = SIMPSON_PRESETS[((idx % SIMPSON_PRESETS.length) + SIMPSON_PRESETS.length) % SIMPSON_PRESETS.length];
  const s = simpsonSummary(v.mildA, v.mildB, v.sevA, v.sevB);
  return {
    id: 'ct04-simpsons-paradox',
    subject: 'critical-thinking',
    kind: 'example',
    chapter: 4,
    sectionCode: '4.1',
    title: 'Simpson’s Paradox: Subgroup Winner Loses the Pool',
    prompt: `Treatment A beats B on mild cases (${s.mildA}% vs ${s.mildB}%) AND on severe cases (${s.sevA}% vs ${s.sevB}%), yet B wins overall (${s.pooledB}% vs ${s.pooledA}%). How can both be mathematically true?`,
    sayBack: 'Unequal subgroup weights let a harder caseload drag down the better treatment’s pooled average.',
    ctaLabel: 'Unpack the pooled reversal',
    variantCount: SIMPSON_PRESETS.length,
    makeVariant: makeSimpsonBoard,
    steps: [
      {
        id: 's1',
        label: 'Check both subgroups separately',
        math: `{proven:Mild: A ${s.mildA}% > B ${s.mildB}%}, \\quad {proven:Severe: A ${s.sevA}% > B ${s.sevB}%}`,
        reason: 'Within every severity band, Treatment A has the higher recovery rate.',
        caption: 'Start by inspecting stratified subgroups.',
      },
      {
        id: 's2',
        kind: 'predict-gate',
        label: 'Check who received the hard cases',
        math: `{moves:A got ${v.sevA[1]} severe cases} \\quad vs \\quad {given:B got ${v.sevB[1]} severe cases}`,
        reason: 'Doctors assigned far more severe patients to Treatment A and easy mild patients to Treatment B.',
        caption: 'Predict what happens when you lump mild and severe together.',
        predict: {
          prompt: 'Which treatment should a patient with a known severity choose?',
          choices: [
            { id: 'a', label: 'Treatment A (wins in both mild & severe)', isCorrect: true, feedback: 'Correct! Severity is a confounder affecting treatment choice, so the stratified rate is causal.' },
            { id: 'b', label: 'Treatment B (higher pooled average)', isCorrect: false, feedback: 'B’s pooled average is inflated only because it got mostly easy mild cases.' },
          ],
        },
      },
      {
        id: 's3',
        kind: 'answer',
        label: 'Pooled average reverses from caseload weighting',
        math: `{moves:Pooled: A ${s.pooledA}% < B ${s.pooledB}%} \\implies {stays:Always check subgroup mix!}`,
        reason: 'Weighted averages depend on both subgroup rates AND subgroup sizes.',
        caption: 'Never trust a pooled total without checking the subgroup mix.',
      },
    ],
    renderDiagram: (pose) => drawSimpsonBars({
      banner: 'Subgroups vs pooled average',
      rows: [
        { label: 'Mild · A vs B', aPct: Math.round(s.mildA), bPct: Math.round(s.mildB) },
        { label: 'Severe · A vs B', aPct: Math.round(s.sevA), bPct: Math.round(s.sevB) },
        { label: 'Pooled Total', aPct: Math.round(s.pooledA), bPct: Math.round(s.pooledB), highlight: pose.stepIndex >= 2 },
      ],
      footerLabel: 'Heavy severe caseload drags A’s pooled score down',
    }, pose),
  };
}

const ct04Trap = {
  id: 'ct04-pooled-average-trap',
  subject: 'critical-thinking',
  kind: 'mistake',
  chapter: 4,
  sectionCode: '4.3',
  title: 'Trap: Treating a Pooled Average as Fair Across Unequal Difficulty',
  prompt: 'Hospital X has a higher death rate than Clinic Y (4% vs 1%), so a commentator calls Clinic Y safer. What subgroup split exposes the trap?',
  sayBack: 'A trauma centre receives critical emergencies while a walk-in clinic sees minor colds — always stratify by severity.',
  ctaLabel: 'See how case-mix flips totals',
  steps: [
    {
      id: 'm1',
      kind: 'mistake',
      label: 'Headline pooled comparison',
      math: `{moves:Trauma Centre: 4%} > {given:Walk-in Clinic: 1%}`,
      reason: 'Pooling ignores that critically injured patients are routed exclusively to the trauma centre.',
      caption: 'Unequal patient mix creates a false safety ranking.',
    },
    {
      id: 'm2',
      kind: 'answer',
      label: 'Stratify by case severity',
      math: `{proven:Within identical severity, Trauma Centre saves more lives}`,
      reason: 'Comparing like with like removes selection bias in patient intake.',
      caption: 'Always ask: did both groups face the same difficulty mix?',
    },
  ],
  renderDiagram: (pose) => drawSimpsonBars({
    banner: 'Case-mix reversal',
    rows: [
      { label: 'Minor · H vs C', aPct: 99, bPct: 98 },
      { label: 'Critical · H vs C', aPct: 88, bPct: 70 },
      { label: 'Pooled Survival', aPct: 96, bPct: 99, highlight: true },
    ],
    footerLabel: 'Always stratify by difficulty before ranking',
  }, pose),
};

const BAYES_PRESETS = [
  { prev: 10, sens: 0.90, fpr: 0.05 },
  { prev: 20, sens: 0.90, fpr: 0.05 },
  { prev: 10, sens: 0.90, fpr: 0.10 },
];

function makeBayesBoard(idx = 0) {
  const v = BAYES_PRESETS[((idx % BAYES_PRESETS.length) + BAYES_PRESETS.length) % BAYES_PRESETS.length];
  const b = bayesPosteriorPct(v.prev, v.sens, v.fpr);
  return {
    id: 'ct05-bayes-natural-freq',
    subject: 'critical-thinking',
    kind: 'example',
    chapter: 5,
    sectionCode: '5.1',
    title: 'Bayesian Base Rates With 1,000 Natural Frequencies',
    prompt: `A rare fault affects ${v.prev} in 1,000 parts. A scanner catches ${Math.round(v.sens * 100)}% of real faults but triggers a ${Math.round(v.fpr * 100)}% false alarm on good parts. If the alarm beeps, what is the chance the part is truly faulty?`,
    sayBack: 'When a condition is rare, false alarms from the huge healthy majority can outnumber true hits.',
    ctaLabel: 'Count the 1,000-part tree',
    variantCount: BAYES_PRESETS.length,
    makeVariant: makeBayesBoard,
    steps: [
      {
        id: 's1',
        label: 'Split 1,000 parts by base rate',
        math: `{proven:${v.prev} faulty} + {given:${1000 - v.prev} healthy} = 1,000`,
        reason: 'Turning percentages into concrete counts out of 1,000 keeps base rates impossible to forget.',
        caption: 'Start every Bayes update with a concrete cohort of 1,000.',
      },
      {
        id: 's2',
        kind: 'predict-gate',
        label: 'Count true alarms vs false alarms',
        math: `{proven:True alarms = ${b.truePos}}, \\quad {moves:False alarms = ${b.falsePos}}`,
        reason: `${Math.round(v.fpr * 100)}% of ${1000 - v.prev} healthy parts creates ${b.falsePos} false alarms!`,
        caption: 'Predict whether a positive beep is mostly true or mostly a false alarm.',
        predict: {
          prompt: 'After one alarm beep, roughly what chance is the part truly faulty?',
          choices: [
            { id: 'high', label: `About ${Math.round(v.sens * 100)}% (same as scanner accuracy)`, isCorrect: false, feedback: 'That ignores the base rate! Look at how many false alarms came from the healthy majority.' },
            { id: 'low', label: `About ${Math.round(b.posteriorPct)}% (${b.truePos} of ${b.totalPos} beeps)`, isCorrect: true, feedback: 'Exactly right! Natural frequencies reveal why a second independent check is essential.' },
          ],
        },
      },
      {
        id: 's3',
        kind: 'answer',
        label: 'Divide true alarms by all alarms',
        math: `P(fault \\mid beep) = \\frac{{proven:${b.truePos}}}{{proven:${b.truePos}} + {moves:${b.falsePos}}} = {proven:${b.posteriorPct}%}`,
        reason: 'Updating from prior to posterior requires both the test likelihood AND the starting base rate.',
        caption: 'Base rate × likelihood beats intuition every time.',
      },
    ],
    renderDiagram: (pose) => drawBayesTree({
      banner: '1,000-part natural frequency tree',
      rootLabel: '1,000 parts',
      leftBranch: { label: `Faulty: ${v.prev}`, leaf: `True beeps: ${b.truePos}`, role: 'proven' },
      rightBranch: { label: `Good: ${1000 - v.prev}`, leaf: `False beeps: ${b.falsePos}`, role: 'moves' },
      footerLabel: pose.stepIndex >= 2 ? `True / All beeps = ${b.posteriorPct}%` : 'Compare true hits to false alarms',
    }, pose),
  };
}

const ct05Trap = {
  id: 'ct05-base-rate-neglect-trap',
  subject: 'critical-thinking',
  kind: 'mistake',
  chapter: 5,
  sectionCode: '5.3',
  title: 'Trap: Confusing P(Beep | Fault) With P(Fault | Beep)',
  prompt: 'A test is "95% accurate", so someone assumes a positive result means a 95% chance of disease. Expose the inverse fallacy.',
  sayBack: 'The probability of a signal given a cause is NOT the probability of the cause given the signal.',
  ctaLabel: 'Fix the inverse fallacy',
  steps: [
    {
      id: 'm1',
      kind: 'mistake',
      label: 'Flipping the conditional arrow',
      math: `{moves:P(positive \\mid rare) = 95%} \\neq P(rare \\mid positive)`,
      reason: 'Almost all sharks live in water, yet almost no creatures in water are sharks.',
      caption: 'Never swap the condition and the target.',
    },
    {
      id: 'm2',
      kind: 'answer',
      label: 'Multiply by the prior base rate first',
      math: `{proven:Posterior odds = Prior odds \\times Likelihood ratio}`,
      reason: 'A rare prior requires much stronger evidence before posterior belief crosses 50%.',
      caption: 'Always write out 1,000 cases to keep the arrow straight.',
    },
  ],
  renderDiagram: (pose) => drawBayesTree({
    banner: 'Base-rate neglect check',
    rootLabel: '1,000 people',
    leftBranch: { label: 'Rare: 5', leaf: 'True +: 5', role: 'proven' },
    rightBranch: { label: 'Healthy: 995', leaf: 'False +: 50', role: 'moves' },
    footerLabel: '5 / 55 = 9.1%, NOT 95%!',
  }, pose),
};

export const BOARDS = {
  'ct01-denominator-doubt': makeDenominatorBoard(0),
  'ct01-raw-count-trap': ct01Trap,
  'ct02-wald-survivorship': makeSurvivorshipBoard(0),
  'ct02-survivor-bias-trap': ct02Trap,
  'ct03-john-snow-confounder': makeSnowConfounderBoard(0),
  'ct03-correlation-confounder-trap': ct03Trap,
  'ct04-simpsons-paradox': makeSimpsonBoard(0),
  'ct04-pooled-average-trap': ct04Trap,
  'ct05-bayes-natural-freq': makeBayesBoard(0),
  'ct05-base-rate-neglect-trap': ct05Trap,
};
