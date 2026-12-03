// examples/critical-thinking/boards/vol2.js — Chapters 6-10 Critical Thinking worked-example & fallacy micro-boards.

import {
  drawRiskMatrix,
  drawEvidenceAudit,
  drawDenominatorGrid,
} from '@saxster/atlas/ct_board_diagrams.js';
import { expectedValueOfInfo } from './model.js';

const GOODHART_PRESETS = [
  {
    org: 'A support desk',
    targetName: 'tickets closed/hr',
    realGoal: 'customer resolution',
    shortGoal: 'solve issue',
    shortcut: 'Close hard tickets early',
    shortcutDetail: 'Splitting one real problem into three quick re-opened tickets inflates the counter.',
    badBonus: 'Double the bonus per closed ticket',
    counterMetric: 're-open rate & audit',
    gamingDrop: 40,
  },
  {
    org: 'A software team',
    targetName: 'lines of code/day',
    realGoal: 'software reliability',
    shortGoal: 'ship clean code',
    shortcut: 'Pad bloated boilerplate',
    shortcutDetail: 'Copy-pasting repetitive code inflates line counts while making bugs harder to spot.',
    badBonus: 'Double the bonus per line written',
    counterMetric: 'defect rate & code review',
    gamingDrop: 35,
  },
  {
    org: 'A research desk',
    targetName: 'pages written/wk',
    realGoal: 'decision clarity',
    shortGoal: 'clear insight',
    shortcut: 'Stretch thin memos into long reports',
    shortcutDetail: 'Padding drafts with filler hits the page quota while burying the real answer.',
    badBonus: 'Double the bonus per page filed',
    counterMetric: 'reader clarity & accuracy audit',
    gamingDrop: 45,
  },
];

function makeGoodhartBoard(idx = 0) {
  const v = GOODHART_PRESETS[((idx % GOODHART_PRESETS.length) + GOODHART_PRESETS.length) % GOODHART_PRESETS.length];
  return {
    id: 'ct06-goodhart-proxy',
    subject: 'critical-thinking',
    kind: 'example',
    chapter: 6,
    sectionCode: '6.2',
    title: 'Goodhart’s Law: When a Metric Becomes a Target',
    prompt: `${v.org} starts rewarding staff purely on "${v.targetName}". Metric scores double, yet ${v.realGoal} drops by ${v.gamingDrop}%. Trace how proxy gaming broke the goal.`,
    sayBack: 'When a proxy metric becomes a high-stakes target, people optimise the shortcut and hollow out the real goal.',
    ctaLabel: 'Trace the Goodhart split',
    variantCount: GOODHART_PRESETS.length,
    makeVariant: makeGoodhartBoard,
    steps: [
      {
        id: 's1',
        label: 'Separate true goal from proxy',
        math: `{given:Goal: ${v.shortGoal}} \\quad \\neq \\quad {moves:Proxy: ${v.targetName}}`,
        reason: 'Before incentives are attached, the proxy tracks the goal fairly well.',
        caption: 'Every metric is only a shadow of the real goal.',
      },
      {
        id: 's2',
        kind: 'predict-gate',
        label: 'Attach a single high-stakes reward',
        math: `{moves:${v.shortcut}} \\implies Proxy \\uparrow\\uparrow, \\; Real quality \\downarrow ${v.gamingDrop}%`,
        reason: v.shortcutDetail,
        caption: 'Predict what fixes Goodhart drift without scrapping measurement.',
        predict: {
          prompt: 'What best prevents proxy gaming while keeping accountability?',
          choices: [
            { id: 'bonus', label: v.badBonus, isCorrect: false, feedback: 'Higher stakes accelerate proxy gaming.' },
            { id: 'pair', label: `Pair speed with a counter-metric (${v.counterMetric})`, isCorrect: true, feedback: 'Right! Counter-metrics close the loophole so shortcuts show up immediately.' },
          ],
        },
      },
      {
        id: 's3',
        kind: 'answer',
        label: 'Guard every proxy with a counter-metric',
        math: `{proven:Healthy check = Proxy + Counter-metric + Random audit}`,
        reason: 'Balanced pairs measure both speed and genuine outcome quality.',
        caption: 'Ask: how could someone hit this number while failing the mission?',
      },
    ],
    renderDiagram: (pose) => drawRiskMatrix({
      banner: 'Goodhart divergence under pressure',
      xLabel: 'Incentive pressure on proxy',
      yLabel: 'Real quality',
      thresholdX: 0.45,
      points: [
        { x: 0.15, y: 0.72, role: 'given', label: 'Unpressured' },
        { x: 0.35, y: 0.78, role: 'proven' },
        { x: 0.62, y: 0.44, role: 'stays', label: 'Gaming starts' },
        { x: 0.86, y: 0.18, role: 'moves', label: 'Hollowed out' },
      ],
      footerLabel: 'Pair every metric with a counter-metric',
    }, pose),
  };
}

const ct06Trap = {
  id: 'ct06-selection-fee-trap',
  subject: 'critical-thinking',
  kind: 'mistake',
  chapter: 6,
  sectionCode: '6.4',
  title: 'Trap: Paying High Fees for Selection Illusion',
  prompt: 'An elite prep academy boasts 95% top grades — but admits only students who already scored 95% on its entrance test. Did the academy cause the grades?',
  sayBack: 'Check whether an institution creates value (treatment effect) or merely filters who gets in (selection effect).',
  ctaLabel: 'Separate selection from treatment',
  steps: [
    {
      id: 'm1',
      kind: 'mistake',
      label: 'Crediting intake selection as value added',
      math: `{moves:High exit score} \\neq Large learning gain`,
      reason: 'If entrants already scored 95%, leaving at 95% is zero net gain.',
      caption: 'Always inspect the starting baseline of who entered.',
    },
    {
      id: 'm2',
      kind: 'answer',
      label: 'Compare exit score against matched intake peers',
      math: `{proven:True value added = Exit score - Matched entry baseline}`,
      reason: 'Lottery or matched-baseline studies separate genuine teaching from clever screening.',
      caption: 'Ask: how well did equally strong entrants do elsewhere?',
    },
  ],
  renderDiagram: (pose) => drawEvidenceAudit({
    banner: 'Selection vs value added',
    cards: [
      { title: 'Intake Filter', detail: 'Already 95%', sub: 'Selection', role: 'moves' },
      { title: 'Exit Score', detail: 'Still 95%', sub: 'Zero gain', role: 'given' },
      { title: 'True Test', detail: 'Matched peers', sub: 'Delta check', role: 'proven' },
    ],
    footerLabel: 'Measure value added, not intake screening',
  }, pose),
};

const CHALLENGER_PRESETS = [
  { launchTempF: 31, coldDamage: 4, warmZeroDamage: 17 },
  { launchTempF: 29, coldDamage: 4, warmZeroDamage: 16 },
  { launchTempF: 36, coldDamage: 4, warmZeroDamage: 17 },
];

function makeChallengerBoard(idx = 0) {
  const v = CHALLENGER_PRESETS[((idx % CHALLENGER_PRESETS.length) + CHALLENGER_PRESETS.length) % CHALLENGER_PRESETS.length];
  return {
    id: 'ct07-challenger-oring',
    subject: 'critical-thinking',
    kind: 'example',
    chapter: 7,
    sectionCode: '7.1',
    title: 'Challenger O-Rings: Plotting the Zero-Damage Flights',
    prompt: `Engineers debated launching at ${v.launchTempF}°F. Their slide showed only damaged flights (${v.coldDamage} cold, 3 warm) and omitted ${v.warmZeroDamage} undamaged warm flights. Why did restoring the zeros change the conclusion?`,
    sayBack: 'Omitting non-failure observations hides the temperature cliff — always plot every trial, including the zeros.',
    ctaLabel: 'Restore the omitted zero flights',
    variantCount: CHALLENGER_PRESETS.length,
    makeVariant: makeChallengerBoard,
    steps: [
      {
        id: 's1',
        label: 'Look at the truncated chart (damage only)',
        math: `{given:Damaged flights: 53°F to 75°F} \\implies "looks flat"`,
        reason: 'When you throw away every flight with zero damage, warm and cold launches look equally risky.',
        caption: 'Filtering out zeros erases the contrast.',
      },
      {
        id: 's2',
        kind: 'predict-gate',
        label: 'Restore all undamaged warm flights',
        math: `{stays:Above 65°F: ${v.warmZeroDamage} safe} \\quad vs \\quad {moves:Below 65°F: 100% damaged!}`,
        reason: `Every single launch below 65°F suffered O-ring erosion, and ${v.launchTempF}°F was far colder than any prior test.`,
        caption: 'Predict what restoring the zero-damage flights proves.',
        predict: {
          prompt: `What does restoring the undamaged warm flights reveal about a ${v.launchTempF}°F launch?`,
          choices: [
            { id: 'safe', label: 'Temperature has no effect on O-ring seals', isCorrect: false, feedback: 'Look below 65°F: 100% of cold flights had seal erosion!' },
            { id: 'danger', label: 'Cold launches sit in a 100% erosion zone with zero safe data', isCorrect: true, feedback: 'Right! Plotting all observations turns a blurry cloud into a stark cliff.' },
          ],
        },
      },
      {
        id: 's3',
        kind: 'answer',
        label: 'Invert the burden of proof for irreversible risk',
        math: `{proven:Prove safe to launch} \\quad instead of \\quad {moves:"prove it will fail"}`,
        reason: 'When failure is catastrophic and irreversible, extrapolating outside tested conditions demands proof of safety.',
        caption: 'Plot the zeros — and protect technical dissent before launch.',
      },
    ],
    renderDiagram: (pose) => drawRiskMatrix({
      banner: pose.stepIndex === 0 ? 'Damaged flights only' : 'All flights (zeros restored)',
      xLabel: 'Launch temperature (°F)',
      yLabel: 'O-ring erosion severity',
      thresholdX: 0.48,
      points: pose.stepIndex === 0
        ? [
          { x: 0.36, y: 0.72, role: 'moves', label: '53°F' },
          { x: 0.44, y: 0.48, role: 'moves' },
          { x: 0.72, y: 0.36, role: 'stays', label: '75°F' },
        ]
        : [
          { x: 0.12, y: 0.88, role: 'moves', label: `${v.launchTempF}°F?` },
          { x: 0.36, y: 0.72, role: 'moves', label: '53°F' },
          { x: 0.44, y: 0.48, role: 'moves' },
          { x: 0.64, y: 0.06, role: 'proven', label: 'Safe zeros' },
          { x: 0.78, y: 0.06, role: 'proven' },
          { x: 0.88, y: 0.06, role: 'proven' },
        ],
      footerLabel: 'Restoring zero-damage flights exposes the cold cliff',
    }, pose),
  };
}

const ct07Trap = {
  id: 'ct07-burden-flip-trap',
  subject: 'critical-thinking',
  kind: 'mistake',
  chapter: 7,
  sectionCode: '7.3',
  title: 'Trap: Normalising Past Near-Misses as Proof of Safety',
  prompt: 'Managers said "O-rings eroded on earlier flights and the shuttle did not explode, so erosion is acceptable." Name and break this fallacy.',
  sayBack: 'Surviving a near-miss shrinks safety margin — it never proves the backup seal will hold next time.',
  ctaLabel: 'Break normalisation of deviance',
  steps: [
    {
      id: 'm1',
      kind: 'mistake',
      label: 'Mistaking luck for safety margin',
      math: `{moves:Near-miss survived} \\not\\implies System is safe`,
      reason: 'A primary seal failing means the shuttle survived only because a backup held by luck.',
      caption: 'Each lucky escape silently redefines danger as "normal".',
    },
    {
      id: 'm2',
      kind: 'answer',
      label: 'Treat every near-miss as a live warning signal',
      math: `{proven:Primary seal erosion = Stop-and-fix trigger}`,
      reason: 'High-reliability teams investigate near-misses with the exact same rigor as accidents.',
      caption: 'Silence from luck is not evidence of safety.',
    },
  ],
  renderDiagram: (pose) => drawEvidenceAudit({
    banner: 'Normalisation of deviance',
    cards: [
      { title: 'Near-Miss', detail: 'Primary seal burns', sub: 'Warning!', role: 'moves' },
      { title: 'Bad Lesson', detail: '"It held last time"', sub: 'Margin gone', role: 'stays' },
      { title: 'Safe Rule', detail: 'Stop & redesign', sub: 'Restore margin', role: 'proven' },
    ],
    footerLabel: 'A lucky escape is a warning, never a green light',
  }, pose),
};

const PONZI_PRESETS = [
  { fundBn: 65, marketCapBn: 20, claimedReturn: 12 },
  { fundBn: 50, marketCapBn: 15, claimedReturn: 11 },
  { fundBn: 80, marketCapBn: 25, claimedReturn: 14 },
];

function makePonziBoard(idx = 0) {
  const v = PONZI_PRESETS[((idx % PONZI_PRESETS.length) + PONZI_PRESETS.length) % PONZI_PRESETS.length];
  return {
    id: 'ct08-ponzi-capacity',
    subject: 'critical-thinking',
    kind: 'example',
    chapter: 8,
    sectionCode: '8.2',
    title: 'Anatomy of a Scam: The Capacity & Volatility Audit',
    prompt: `A fund claims ${v.claimedReturn}% steady annual returns with almost zero down months on $${v.fundBn}B, trading a market whose entire options capacity is $${v.marketCapBn}B. How did Harry Markopolos prove it was a fraud in minutes?`,
    sayBack: 'When claimed volume exceeds the physical capacity of the real market, the trades cannot exist.',
    ctaLabel: 'Run the capacity audit',
    variantCount: PONZI_PRESETS.length,
    makeVariant: makePonziBoard,
    steps: [
      {
        id: 's1',
        label: 'Check the smoothness red flag',
        math: `{given:Claim: +${v.claimedReturn}%/yr, nearly zero volatility}`,
        reason: 'Real equity markets swing wildly; a straight 45-degree return line defies market physics.',
        caption: 'Impossible consistency is a warning sign, not genius.',
      },
      {
        id: 's2',
        kind: 'predict-gate',
        label: 'Compare claimed trade size to market capacity',
        math: `{moves:Claimed trades: $${v.fundBn}B} \\quad > \\quad {stays:Entire market: $${v.marketCapBn}B}`,
        reason: 'You cannot buy more contracts than exist on the entire exchange.',
        caption: 'Predict the only mechanism that pays steady returns without real trades.',
        predict: {
          prompt: 'If claimed trades exceed total market capacity, where do payouts come from?',
          choices: [
            { id: 'secret', label: 'A secret proprietary algorithm', isCorrect: false, feedback: 'No algorithm can trade contracts that do not exist on any exchange.' },
            { id: 'ponzi', label: 'New investors’ cash paying old investors (Ponzi)', isCorrect: true, feedback: 'Exactly! Arithmetic capacity limits expose scams without needing insider confessions.' },
          ],
        },
      },
      {
        id: 's3',
        kind: 'answer',
        label: 'Verify custody, auditor, and physical capacity',
        math: `{proven:Independent custodian + Capacity check = Scam shield}`,
        reason: 'Self-custody, a tiny unknown auditor, and impossible volume form an unmistakable fraud triad.',
        caption: 'Always test big claims against physical limits.',
      },
    ],
    renderDiagram: (pose) => drawDenominatorGrid({
      banner: 'Claimed volume vs entire market ($B)',
      groups: [
        { label: 'Claimed fund', rawText: `$${v.fundBn}B claimed options`, rate: v.fundBn, rateLabel: `$${v.fundBn}B`, role: 'moves' },
        { label: 'Real market', rawText: `$${v.marketCapBn}B total open interest`, rate: v.marketCapBn, rateLabel: `$${v.marketCapBn}B`, role: 'stays' },
      ],
      footerLabel: 'Claimed trades exceed market capacity → impossible',
    }, pose),
  };
}

const ct08Trap = {
  id: 'ct08-affinity-trust-trap',
  subject: 'critical-thinking',
  kind: 'mistake',
  chapter: 8,
  sectionCode: '8.4',
  title: 'Trap: Substituting Social Prestige for Independent Verification',
  prompt: 'Investors trusted Madoff because "he chaired Nasdaq and my neighbours all made money." Why does social proof fail against fraud?',
  sayBack: 'Scams weaponise prestige and early payouts to bypass independent verification.',
  ctaLabel: 'See how affinity fraud works',
  steps: [
    {
      id: 'm1',
      kind: 'mistake',
      label: 'Outsourcing verification to the crowd',
      math: `{moves:"Everyone trusts him"} \\neq Independent audit`,
      reason: 'If every neighbour assumes the previous neighbour checked the books, nobody checked.',
      caption: 'Social proof can propagate an unchecked illusion.',
    },
    {
      id: 'm2',
      kind: 'answer',
      label: 'Demand independent third-party custody',
      math: `{proven:Verify the custodian, not the reputation}`,
      reason: 'Legitimate managers welcome independent verification; frauds punish questions with exclusivity.',
      caption: 'Secrecy plus urgency is always a stop sign.',
    },
  ],
  renderDiagram: (pose) => drawEvidenceAudit({
    banner: 'Affinity fraud triad',
    cards: [
      { title: 'Prestige', detail: 'Famous title', sub: 'Halo effect', role: 'given' },
      { title: 'Secrecy', detail: '"Too complex"', sub: 'Blocks audit', role: 'moves' },
      { title: 'Shield', detail: '3rd-party audit', sub: 'Breaks scam', role: 'proven' },
    ],
    footerLabel: 'Verify the mechanism, never just the reputation',
  }, pose),
};

const BOUNDARY_PRESETS = [
  { pressure: 'Act in 5 minutes or lose access' },
  { pressure: 'Keep this secret just between us' },
  { pressure: 'Click now to claim your prize' },
];

function makeBoundariesBoard(idx = 0) {
  const v = BOUNDARY_PRESETS[((idx % BOUNDARY_PRESETS.length) + BOUNDARY_PRESETS.length) % BOUNDARY_PRESETS.length];
  return {
    id: 'ct09-trust-boundaries',
    subject: 'critical-thinking',
    kind: 'example',
    chapter: 9,
    sectionCode: '9.1',
    title: 'Trust & Personal Boundaries: The 3-Step Verification Pause',
    prompt: `A message from an unfamiliar account creates sudden urgency ("${v.pressure}") and asks you not to tell a parent or teacher. Apply the boundary audit.`,
    sayBack: 'Artificial urgency paired with secrecy is a manipulation pattern — pause, verify on an independent channel, and loop in a trusted adult.',
    ctaLabel: 'Walk the 3-step boundary check',
    variantCount: BOUNDARY_PRESETS.length,
    makeVariant: makeBoundariesBoard,
    steps: [
      {
        id: 's1',
        label: 'Spot the manipulation pair',
        math: `{moves:Artificial urgency} + {moves:Demanded secrecy} = Red-flag pair`,
        reason: 'Trustworthy requests never require hiding from parents, teachers, or independent checks.',
        caption: 'Notice emotions being rushed before evidence is checked.',
      },
      {
        id: 's2',
        kind: 'predict-gate',
        label: 'Break the single-channel loop',
        math: `{stays:Never verify using the sender’s own link or number}`,
        reason: 'A spoofed message can easily spoof its own reply channel.',
        caption: 'Choose the safest next action.',
        predict: {
          prompt: 'What is the smartest move when a message mixes urgency with secrecy?',
          choices: [
            { id: 'reply', label: 'Reply quickly to ask if they are genuine', isCorrect: false, feedback: 'Asking the suspicious channel itself gives a manipulator another chance to pressure you.' },
            { id: 'pause', label: 'Pause, ignore their link, and check with a trusted adult', isCorrect: true, feedback: 'Exactly right! Breaking urgency and secrecy immediately removes the manipulator’s leverage.' },
          ],
        },
      },
      {
        id: 's3',
        kind: 'answer',
        label: 'Keep the verifiable boundary rule',
        math: `{proven:Pause \\rightarrow Independent channel \\rightarrow Trusted adult}`,
        reason: 'Healthy trust grows from transparency and consent, never from pressure or isolation.',
        caption: 'Real help welcomes daylight.',
      },
    ],
    renderDiagram: (pose) => drawEvidenceAudit({
      banner: '3-step personal boundary shield',
      cards: [
        { title: '1. Pause', detail: 'Refuse rush', sub: 'Break panic', role: 'given' },
        { title: '2. Channel', detail: 'Verify outside', sub: 'No reply link', role: 'moves' },
        { title: '3. Daylight', detail: 'Tell an adult', sub: 'End secrecy', role: 'proven' },
      ],
      footerLabel: 'Urgency + secrecy = automatic stop & check',
    }, pose),
  };
}

const ct09Trap = {
  id: 'ct09-false-politeness-trap',
  subject: 'critical-thinking',
  kind: 'mistake',
  chapter: 9,
  sectionCode: '9.2',
  title: 'Trap: Confusing Firm Boundaries With Being Rude',
  prompt: 'Someone tries to guilt you by saying "If you really trusted me, you wouldn’t check with your parents." Expose the boundary trap.',
  sayBack: 'Anyone who punishes verification is showing you why verification was necessary.',
  ctaLabel: 'Spot the guilt-pressure trap',
  steps: [
    {
      id: 'm1',
      kind: 'mistake',
      label: 'Treating safety checks as disrespect',
      math: `{moves:"Checking = distrust"} \\implies Drops safety boundary`,
      reason: 'Manipulators frame basic safety habits as impoliteness to make you comply.',
      caption: 'Politeness never overrides personal safety.',
    },
    {
      id: 'm2',
      kind: 'answer',
      label: 'Reframe verification as normal maturity',
      math: `{proven:Trustworthy people respect clear boundaries}`,
      reason: 'Genuine mentors and friends are happy when you verify and keep trusted adults in the loop.',
      caption: 'A boundary test reveals character fast.',
    },
  ],
  renderDiagram: (pose) => drawEvidenceAudit({
    banner: 'Boundary literacy check',
    cards: [
      { title: 'Guilt Hook', detail: '"Don’t tell"', sub: 'Red flag', role: 'moves' },
      { title: 'Reality', detail: 'Safety > polite', sub: 'Clear rule', role: 'stays' },
      { title: 'Response', detail: 'Hold boundary', sub: 'Tell adult', role: 'proven' },
    ],
    footerLabel: 'Real trust never fears verification',
  }, pose),
};

const VOI_PRESETS = [
  { probDisaster: 0.25, disasterLoss: 1000, testCost: 5, actionCost: 120 },
  { probDisaster: 0.20, disasterLoss: 1000, testCost: 10, actionCost: 100 },
  { probDisaster: 0.30, disasterLoss: 1200, testCost: 8, actionCost: 150 },
];

function makeColumbiaVOIBoard(idx = 0) {
  const v = VOI_PRESETS[((idx % VOI_PRESETS.length) + VOI_PRESETS.length) % VOI_PRESETS.length];
  const voi = expectedValueOfInfo(v.probDisaster, v.disasterLoss, v.testCost, v.actionCost);
  const doNothingLoss = Math.round(v.probDisaster * v.disasterLoss);
  return {
    id: 'ct10-columbia-voi',
    subject: 'critical-thinking',
    kind: 'example',
    chapter: 10,
    sectionCode: '10.1',
    title: 'Columbia Capstone: Value of Information Under Pressure',
    prompt: `Foam hit the wing (p = ${Math.round(v.probDisaster * 100)}% catastrophic loss = ${v.disasterLoss} units). Requesting satellite imagery costs ${v.testCost} units and unlocks a ${v.actionCost}-unit rescue option if damaged. Compute the Value of Information (VOI).`,
    sayBack: 'Cheap diagnostic evidence that can change a high-stakes decision has enormous expected value — never skip the look.',
    ctaLabel: 'Compute Value of Information',
    variantCount: VOI_PRESETS.length,
    makeVariant: makeColumbiaVOIBoard,
    steps: [
      {
        id: 's1',
        label: 'Price acting blindly without imagery',
        math: `{moves:E[Do nothing] = ${v.probDisaster} \\times ${v.disasterLoss} = ${doNothingLoss}}, \\quad {given:Blind rescue = ${v.actionCost}}`,
        reason: `Without checking, your cheapest blind option still costs ${voi.baselineBest} units in expected loss.`,
        caption: 'First compute the best blind baseline cost.',
      },
      {
        id: 's2',
        kind: 'predict-gate',
        label: 'Price checking first with satellite imagery',
        math: `{stays:With info} = ${v.testCost} + (${v.probDisaster} \\times ${v.actionCost}) = {proven:${voi.withInfoCost}}`,
        reason: `You pay the tiny ${v.testCost}-unit imaging cost up front, and only pay the ${v.actionCost}-unit rescue cost if damage is actually confirmed.`,
        caption: 'Predict whether buying the diagnostic image saves expected value.',
        predict: {
          prompt: 'How does the expected cost WITH imagery compare to acting blind?',
          choices: [
            { id: 'worth', label: `Saves ${voi.netValue} units (huge positive VOI)`, isCorrect: true, feedback: 'Spot on! Cheap evidence before an irreversible decision is one of the highest-leverage moves in critical thinking.' },
            { id: 'waste', label: `Wastes the ${v.testCost}-unit imaging cost`, isCorrect: false, feedback: `Compare ${voi.withInfoCost} units with imagery against ${voi.baselineBest}–${doNothingLoss} units blind!` },
          ],
        },
      },
      {
        id: 's3',
        kind: 'answer',
        label: 'State the Value of Information invariant',
        math: `{proven:VOI = ${voi.baselineBest} - ${voi.withInfoCost} = +${voi.netValue} units saved}`,
        reason: 'Information has value whenever it is cheap, fast, and capable of changing your decision.',
        caption: 'When a cheap check can avert catastrophe, always look.',
      },
    ],
    renderDiagram: (pose) => drawEvidenceAudit({
      banner: 'Value of Information decision audit',
      cards: [
        { title: 'Blind Cost', detail: `${voi.baselineBest} units`, sub: 'No imagery', role: 'moves' },
        { title: 'Look First', detail: `${voi.withInfoCost} units`, sub: `Test (${v.testCost}) + p·act`, role: 'given' },
        { title: 'Net VOI', detail: `+${voi.netValue} saved`, sub: 'Always look!', role: 'proven' },
      ],
      footerLabel: 'Cheap test + irreversible stakes = massive VOI',
    }, pose),
  };
}

const ct10Trap = {
  id: 'ct10-sunk-inertia-trap',
  subject: 'critical-thinking',
  kind: 'mistake',
  chapter: 10,
  sectionCode: '10.3',
  title: 'Trap: Refusing Information Because "Nothing Could Be Done Anyway"',
  prompt: 'Managers cancelled satellite photos of Columbia’s wing assuming no rescue existed — before verifying rescue options. Expose the premature closure trap.',
  sayBack: 'Never refuse cheap diagnostic evidence on an untested assumption that no action exists.',
  ctaLabel: 'Break premature closure',
  steps: [
    {
      id: 'm1',
      kind: 'mistake',
      label: 'Assuming zero options without checking',
      math: `{moves:"Even if damaged, we can't fix it"} \\implies Don't look`,
      reason: 'Shutting off information guarantees you can never discover a rescue or mitigation path.',
      caption: 'Fatalism destroys Value of Information.',
    },
    {
      id: 'm2',
      kind: 'answer',
      label: 'Separate gathering evidence from choosing the rescue',
      math: `{proven:Step 1: Get cheap facts \\rightarrow Step 2: Map every option}`,
      reason: 'NASA’s post-accident review found two feasible rescue paths existed had imagery confirmed the breach in time.',
      caption: 'Look first — never let assumptions blind the sensors.',
    },
  ],
  renderDiagram: (pose) => drawEvidenceAudit({
    banner: 'Premature closure trap',
    cards: [
      { title: 'Assumption', detail: '"No rescue"', sub: 'Unverified', role: 'moves' },
      { title: 'Blinded', detail: 'Skip photos', sub: 'Zero data', role: 'stays' },
      { title: 'Discipline', detail: 'Look first!', sub: 'Unlock options', role: 'proven' },
    ],
    footerLabel: 'Gather cheap facts before declaring options impossible',
  }, pose),
};

export const BOARDS = {
  'ct06-goodhart-proxy': makeGoodhartBoard(0),
  'ct06-selection-fee-trap': ct06Trap,
  'ct07-challenger-oring': makeChallengerBoard(0),
  'ct07-burden-flip-trap': ct07Trap,
  'ct08-ponzi-capacity': makePonziBoard(0),
  'ct08-affinity-trust-trap': ct08Trap,
  'ct09-trust-boundaries': makeBoundariesBoard(0),
  'ct09-false-politeness-trap': ct09Trap,
  'ct10-columbia-voi': makeColumbiaVOIBoard(0),
  'ct10-sunk-inertia-trap': ct10Trap,
};
