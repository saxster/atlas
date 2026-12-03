// Volume IV worked-example & misconception micro-boards (Ch 13, Ch 14, Ch 15, Ch 16).
import { drawProbTree, drawStaircase, drawAreaBox, drawBarModel } from '@saxster/atlas/board_diagrams.js';
import { ch13Model, ch14Model, ch15Model, ch16Model } from './model.js';

const M13 = ch13Model();
const M14 = ch14Model();
const M15 = ch15Model();
const M16 = ch16Model();

export const BOARDS = [
  // ===================== CH 13: SAMPLES YOU CAN TRUST =====================
  {
    id: 'ch13-stratified',
    chapter: 13,
    sectionCode: '13.2',
    kind: 'example',
    title: 'Pick a fair stratified sample of 40 students',
    prompt: 'Year 8 is {given:120 of 400} students—so Year 8 gets that same share of the {moves:40-person sample}.',
    sayBack: 'Match each group’s fraction of the whole school inside your sample.',
    renderDiagram(pose) {
      const i = pose.stepIndex;
      return drawBarModel({
        banner: i === 0 ? 'YEAR 8 IS 120 / 400 = 30% OF THE SCHOOL' : `30% OF 40 SAMPLE SPOTS = ${M13.y8Pick} YEAR 8 STUDENTS`,
        bars: [
          { label: 'School (400)', segments: [{ weight: 120, label: 'Year 8: 120', role: 'given', active: true }, { weight: 280, label: 'Other years: 280', role: 'muted' }] },
          { label: 'Sample (40)', segments: [{ weight: 12, label: i >= 1 ? `Pick ${M13.y8Pick}` : '?', role: 'proven', animate: i >= 1, active: i >= 1 }, { weight: 28, label: 'Others: 28', role: 'muted' }] },
        ],
      }, pose);
    },
    steps: [
      { id: 'st1', label: 'Find Year 8’s fraction of the school', math: `\\frac{{given:${M13.year8}}}{${M13.pop}} = \\frac{3}{10} = {given:30\\%}`, reason: '120 out of 400 students is 3 tenths of the whole school.', caption: 'Year 8 makes up {given:120 / 400 = 30%} of the school.' },
      { id: 'st2', label: 'Take the same fraction of the 40 sample spots', kind: 'answer', math: `\\frac{3}{10} × {moves:${M13.sample}} = {proven:${M13.y8Pick}}`, reason: '12 out of 40 is also 30%, so every group is represented fairly.', caption: 'Pick {proven:12} students from Year 8 to match their exact share.' },
    ],
  },
  {
    id: 'ch13-bias-trap',
    chapter: 13,
    sectionCode: '13.1',
    kind: 'mistake',
    title: 'Why a bigger biased sample still misleads you',
    sayBack: 'Asking 200 people in one biased place loses to asking 40 chosen at random.',
    renderDiagram(pose) {
      const i = pose.stepIndex;
      return drawBarModel({
        banner: i === 0 ? '200 ASKED OUTSIDE A CRICKET SHOP → SKEWED' : '40 CHOSEN AT RANDOM ACROSS SCHOOL → FAIR PICTURE ✓',
        bars: [
          { label: '200 Biased', segments: [{ weight: 190, label: '95% cricket', role: 'moves', active: i === 0 }, { weight: 10, label: '5%', role: 'muted' }] },
          { label: '40 Random', segments: [{ weight: 22, label: '55% cricket', role: 'proven', active: i >= 1 }, { weight: 18, label: '45% other', role: 'given' }] },
        ],
      }, pose);
    },
    steps: [
      { id: 'bt1', label: 'Bigger size cannot fix a skewed starting place', kind: 'mistake', math: '{moves:200 \\text{ at cricket shop}} -> {moves:95\\% \\text{ distorted}}', reason: 'More biased answers only repeat the same bias louder.', caption: 'Surveying 200 fans at a cricket shop exaggerates cricket to {moves:95%}.' },
      { id: 'bt2', label: 'Randomness beats raw size', kind: 'answer', math: '{proven:40 \\text{ random}} -> {proven:\\text{honest slice of the school}}', reason: 'Give every student an equal chance of being chosen.', caption: 'A {proven:random sample of 40} reflects the whole school honestly.' },
    ],
  },
  {
    id: 'ch13-survivorship',
    chapter: 13,
    sectionCode: '13.3',
    kind: 'example',
    title: 'Why the missing planes hold the real clue',
    prompt: 'Returning planes show {given:18 wing hits} and {moves:2 engine hits}—where should the armour go?',
    sayBack: 'Always ask who is missing from the data before trusting what survives.',
    renderDiagram(pose) {
      const i = pose.stepIndex;
      return drawBarModel({
        banner: i === 0 ? `RETURNING PLANES: ${M13.survivedHits} WING HITS vs ${M13.engineHits} ENGINE HITS` : 'ARMOUR THE ENGINE — PLANES HIT THERE DID NOT RETURN',
        bars: [
          { label: 'Wing hits', segments: [{ weight: M13.survivedHits, label: `${M13.survivedHits} returned safely`, role: 'given' }] },
          { label: 'Engine hits', scale: 0.78, segments: [{ weight: M13.engineHits, label: '2', role: 'stays' }, { weight: 12, label: i >= 1 ? 'Missing planes (fatal)' : '?', role: 'moves', active: i >= 1 }] },
        ],
      }, pose);
    },
    steps: [
      { id: 'sv1', label: 'Count hits on the planes that made it home', math: `{given:${M13.survivedHits}\\text{ wing hits}},   {stays:${M13.engineHits}\\text{ engine hits}}`, reason: 'Looking only at survivors makes the wings look most vulnerable.', caption: 'Planes that flew home have {given:18 wing hits} and only {stays:2 engine hits}.' },
      { id: 'sv2', label: 'Account for the planes missing from the runway', kind: 'answer', math: `{proven:\\text{Armour the engines}}   (\\text{missing data bias})`, reason: 'Wing hits let planes fly home; engine hits brought planes down.', caption: 'Put armour on the {proven:engines}, because planes hit there never came back.' },
    ],
  },

  // ===================== CH 14: SPREAD, HISTOGRAMS & STD DEV =====================
  {
    id: 'ch14-histogram-area',
    chapter: 14,
    sectionCode: '14.3',
    kind: 'example',
    title: 'Read counts from an unequal-width histogram',
    prompt: 'When bar widths differ, {proven:count = width × height} (area, not height).',
    sayBack: 'On an unequal-width histogram, the area of each bar is the number of items.',
    renderDiagram(pose) {
      const i = pose.stepIndex;
      return drawStaircase({
        banner: i === 0 ? 'BAR 1 IS TALLER (2.0), BAR 2 IS WIDER (20)' : 'AREAS: 10×2.0 = 20 vs 20×1.5 = 30 (BAR 2 HAS MORE)',
        maxVal: 2.5, touching: true, yLabel: 'DENSITY',
        bars: [
          { width: M14.b1.w, value: M14.b1.fd, topLabel: `h = ${M14.b1.fd}`, insideLabel: i >= 1 ? `Area=${M14.b1.count}` : 'w=10', bottomLabel: '0–10', role: 'given', active: i === 0 },
          { width: M14.b2.w, value: M14.b2.fd, topLabel: `h = ${M14.b2.fd}`, insideLabel: i >= 1 ? `Area=${M14.b2.count}` : 'w=20', bottomLabel: '10–30', role: 'proven', active: i >= 1 },
        ],
      }, pose);
    },
    steps: [
      { id: 'h1', label: 'Find the first bar’s area', math: `{given:${M14.b1.w}} × {given:${M14.b1.fd}} = {given:${M14.b1.count}}`, reason: 'Width 10 times density 2.0 holds 20 items.', caption: 'Bar 1 has width 10 and height 2.0, holding {given:20 items}.' },
      { id: 'h2', label: 'Find the wider bar’s area', kind: 'answer', math: `{proven:${M14.b2.w}} × {proven:${M14.b2.fd}} = {proven:${M14.b2.count}}`, reason: 'Even though bar 2 is shorter, its double width gives 30 items—more than bar 1.', caption: 'Bar 2 has width 20 and height 1.5, holding {proven:30 items}—more than bar 1.' },
    ],
  },
  {
    id: 'ch14-mean-sd',
    chapter: 14,
    sectionCode: '14.4',
    kind: 'example',
    title: 'Measure spread around the mean of 2, 4, 6, 8',
    prompt: 'Balance {given:2, 4, 6, 8} at mean {stays:5}, then average the squared distances from 5.',
    sayBack: 'Standard deviation is the typical distance of the data from its mean balance point.',
    renderDiagram(pose) {
      const i = pose.stepIndex;
      return drawStaircase({
        banner: i === 0 ? `MEAN BALANCE POINT = ${M14.mean}` : `VARIANCE = ${M14.variance}, STANDARD DEVIATION = √${M14.variance} ≈ ${M14.sd.toFixed(2)}`,
        maxVal: 10,
        bars: M14.vals.map(v => ({
          value: v,
          topLabel: i === 0 ? String(v) : `(${v - M14.mean})²=${(v - M14.mean) ** 2}`,
          bottomLabel: `x=${v}`,
          role: Math.abs(v - M14.mean) > 2 ? 'moves' : 'given',
          active: i >= 1,
        })),
      }, pose);
    },
    steps: [
      { id: 'ms1', label: 'Find the mean balance point', math: `\\frac{2 + 4 + 6 + 8}{4} = {stays:${M14.mean}}`, reason: 'Distances below 5 (−3, −1) balance distances above 5 (+1, +3).', caption: 'The mean balance point sits right at {stays:5}.' },
      { id: 'ms2', label: 'Average the squared gaps, then take the root', kind: 'answer', math: `\\text{Var} = \\frac{9 + 1 + 1 + 9}{4} = {given:${M14.variance}}  ->  \\text{SD} = \\sqrt{5} ≈ {proven:${M14.sd.toFixed(2)}}`, reason: 'Squaring keeps gaps positive; the square root returns to original units.', caption: 'Average squared gap is {given:5}, giving standard deviation {proven:√5 ≈ 2.24}.' },
    ],
  },
  {
    id: 'ch14-hist-trap',
    chapter: 14,
    sectionCode: '14.3',
    kind: 'mistake',
    title: 'Why the tallest bar does not always have the most items',
    sayBack: 'Always multiply width by height on unequal bins; height alone ignores how wide the bin is.',
    renderDiagram(pose) {
      const i = pose.stepIndex;
      return drawStaircase({
        banner: i === 0 ? 'READING HEIGHT ALONE PICKS BAR 1 (2.0 > 1.5) — WRONG' : 'MULTIPLYING WIDTH × HEIGHT SHOWS 30 > 20 ✓',
        maxVal: 2.5, touching: true, yLabel: 'DENSITY',
        bars: [
          { width: 10, value: 2.0, topLabel: '2.0', insideLabel: '20', bottomLabel: 'w=10', role: i === 0 ? 'moves' : 'given' },
          { width: 20, value: 1.5, topLabel: '1.5', insideLabel: '30', bottomLabel: 'w=20', role: 'proven', active: i >= 1 },
        ],
      }, pose);
    },
    steps: [
      { id: 'ht1', label: 'Height alone misleads on unequal widths', kind: 'mistake', math: '{moves:2.0 > 1.5} \\text{ ignores width } 20', reason: 'Bar 2 spans twice as many values as Bar 1.', caption: 'Comparing heights {moves:2.0 vs 1.5} forgets Bar 2 is twice as wide.' },
      { id: 'ht2', label: 'Compare areas instead', kind: 'answer', math: '{proven:20 × 1.5 = 30} > {given:10 × 2.0 = 20}', reason: 'Area equals frequency: 30 items beat 20 items.', caption: 'Areas prove Bar 2 holds {proven:30}, beating Bar 1’s 20.' },
    ],
  },

  // ===================== CH 15: COUNTING OUTCOMES =====================
  {
    id: 'ch15-prob-tree',
    chapter: 15,
    sectionCode: '15.2',
    kind: 'example',
    title: 'Two red marbles in a row without putting back',
    prompt: 'A bag holds {moves:3 red} and {given:2 blue}. Pick two without replacing the first.',
    sayBack: 'Multiply along the branches, remembering the denominator drops by 1 when you do not replace.',
    renderDiagram(pose) {
      const i = pose.stepIndex;
      return drawProbTree({
        banner: i === 0 ? 'FIRST PICK: 3 RED OUT OF 5 MARBLES' : 'SECOND PICK: ONLY 2 RED LEFT OUT OF 4 → 3/5 × 2/4 = 3/10',
        nodes: [
          { id: 's', x: 56, y: 152, label: '3R, 2B', w: 66, role: 'given' },
          { id: 'r1', x: 200, y: 108, label: 'Red (2R,2B)', w: 94, role: 'moves', highlight: true },
          { id: 'b1', x: 200, y: 202, label: 'Blue', w: 68, role: 'muted' },
          { id: 'rr', x: 364, y: 84, label: 'Red, Red', w: 82, role: 'proven', highlight: i >= 1 },
          { id: 'rb', x: 364, y: 142, label: 'Red, Blue', w: 82, role: 'muted' },
        ],
        edges: [
          { from: 's', to: 'r1', label: '3/5', role: 'moves', highlight: true },
          { from: 's', to: 'b1', label: '2/5', role: 'muted', dy: 14 },
          ...(i >= 1 ? [
            { from: 'r1', to: 'rr', label: '2/4', role: 'proven', highlight: true, animate: true },
            { from: 'r1', to: 'rb', label: '2/4', role: 'muted', dy: 14 },
          ] : []),
        ],
      }, pose);
    },
    steps: [
      { id: 'pr1', label: 'First pick is red', math: 'P(\\text{1st Red}) = \\frac{{moves:3}}{5}', reason: '3 of the 5 marbles are red.', caption: 'Chance of red first is {moves:3/5}.' },
      { id: 'pr2', label: 'Update the bag for the second pick', math: 'P(\\text{2nd Red}) = \\frac{{proven:2}}{4}', reason: 'One red is now in your hand, leaving 2 red out of 4 marbles.', caption: 'With one red gone, only {proven:2 of 4} remaining marbles are red.' },
      { id: 'pr3', label: 'Multiply along the winning path', kind: 'answer', math: '\\frac{{moves:3}}{5} × \\frac{{proven:2}}{4} = \\frac{6}{20} = \\frac{{proven:3}}{10}', reason: 'Simplify 6/20 by dividing top and bottom by 2 to get 3/10.', caption: 'Multiply along the path: 3/5 × 2/4 = {proven:3/10}.' },
    ],
  },
  {
    id: 'ch15-replace-trap',
    chapter: 15,
    sectionCode: '15.2',
    kind: 'mistake',
    title: 'Do not keep 3/5 when the marble stays out',
    sayBack: 'Without replacement, both the remaining red count and the total drop by 1.',
    renderDiagram(pose) {
      const i = pose.stepIndex;
      return drawProbTree({
        banner: i === 0 ? '3/5 × 3/5 = 9/25 (0.36) ASSUMES YOU PUT IT BACK' : 'WITHOUT REPLACING: 3/5 × 2/4 = 3/10 (0.30) ✓',
        nodes: [
          { id: 's', x: 64, y: 152, label: 'Start 5', w: 72, role: 'given' },
          { id: 'r1', x: 214, y: 152, label: i === 0 ? 'Still 5?' : 'Now 4 left', w: 92, role: i === 0 ? 'moves' : 'proven', highlight: true },
          { id: 'rr', x: 368, y: 152, label: i === 0 ? '9/25 ✗' : '3/10 ✓', w: 82, role: i === 0 ? 'moves' : 'proven', highlight: true },
        ],
        edges: [
          { from: 's', to: 'r1', label: '3/5', role: 'given', highlight: true },
          { from: 'r1', to: 'rr', label: i === 0 ? '3/5?' : '2/4', role: i === 0 ? 'moves' : 'proven', highlight: true },
        ],
      }, pose);
    },
    steps: [
      { id: 'rt1', label: 'Repeating 3/5 assumes the first red jumped back in', kind: 'mistake', math: '\\frac{3}{5} × \\frac{{moves:3}}{5} = \\frac{{moves:9}}{25} = 0.36', reason: 'You already took one red marble out—only 2 reds and 4 marbles remain.', caption: 'Keeping 3/5 gives {moves:9/25}, which only holds if you put the marble back.' },
      { id: 'rt2', label: 'Drop both counts by 1', kind: 'answer', math: '\\frac{3}{5} × \\frac{{proven:2}}{4} = \\frac{{proven:3}}{10} = 0.30', reason: '2 reds out of 4 remaining marbles gives the true probability 3/10.', caption: 'Updating to {proven:2/4} gives the true chance {proven:3/10}.' },
    ],
  },
  {
    id: 'ch15-combos-perms',
    chapter: 15,
    sectionCode: '15.3',
    kind: 'example',
    title: 'Pick 2 players from 4: when does order matter?',
    prompt: 'Captain and Vice-Captain have {given:12 ordered pairs}; a plain pair of teammates has {proven:6 groups}.',
    sayBack: 'When order does not matter, divide the ordered count by how many ways each group can rearrange.',
    renderDiagram(pose) {
      const i = pose.stepIndex;
      return drawBarModel({
        banner: i === 0 ? `ORDERED ROLES (CAPTAIN, VICE): 4 × 3 = ${M15.perms}` : `UNORDERED PAIR: DIVIDE BY 2 → ${M15.perms} ÷ 2 = ${M15.combos}`,
        bars: [
          { label: 'Ordered (12)', segments: [{ weight: 6, label: '6 pairs (AB, AC…)', role: 'given' }, { weight: 6, label: '6 flips (BA, CA…)', role: 'moves', muted: i >= 1 }] },
          { label: 'Groups (6)', scale: 0.5, segments: [{ weight: 6, label: i >= 1 ? `${M15.combos} unique pairs` : '?', role: 'proven', animate: i >= 1, active: i >= 1 }] },
        ],
      }, pose);
    },
    steps: [
      { id: 'cp1', label: 'Count ordered choices first', math: `{given:4} × {given:3} = {given:${M15.perms}} \\text{ ordered pairs}`, reason: '4 choices for Captain, then 3 remaining choices for Vice-Captain.', caption: 'With distinct roles, 4 × 3 gives {given:12 ordered pairs}.' },
      { id: 'cp2', label: 'Divide by 2 when AB and BA are the same team', kind: 'answer', math: `\\frac{{given:${M15.perms}}}{{moves:2}} = {proven:${M15.combos}} \\text{ teams}`, reason: 'Every pair of teammates was listed twice (AB and BA), so halve 12.', caption: 'Dividing by 2 removes repeats, leaving {proven:6 unordered teams}.' },
    ],
  },

  // ===================== CH 16: BAYES — UPDATING A BELIEF =====================
  {
    id: 'ch16-bayes-square',
    chapter: 16,
    sectionCode: '16.3',
    kind: 'example',
    title: 'Why a 95% test on a rare condition is right ~16% of the time',
    prompt: 'Picture {given:1,000 people}: only {proven:10} have the condition, while {moves:990} are healthy.',
    sayBack: 'Count inside the positive room: rare true positives can be outnumbered by false alarms from the huge healthy crowd.',
    renderDiagram(pose) {
      const i = pose.stepIndex;
      return drawAreaBox({
        banner: i === 0 ? '1,000 PEOPLE: 10 SICK (1%) vs 990 HEALTHY (99%)' : `POSITIVE ROOM: ${M16.truePos} TRUE + ${M16.falsePos} FALSE = ${M16.allPos} → ${M16.posteriorPct.toFixed(1)}%`,
        cols: [{ label: 'Sick (10)', weight: 1.35, role: 'proven' }, { label: 'Healthy (990)', weight: 2.15, role: 'given' }],
        rows: [{ label: 'Test +', weight: 1, role: 'moves' }, { label: 'Test −', weight: 1.6, role: 'muted' }],
        cells: [
          { label: `${M16.truePos} true +`, role: 'proven', active: i >= 1 },
          { label: `${M16.falsePos} false +`, role: 'moves', active: i >= 1 },
          { label: '0.5 missed', role: 'muted', hidden: i >= 1 },
          { label: '940.5 true −', role: 'given', hidden: i >= 1 },
        ],
      }, pose);
    },
    steps: [
      { id: 'by1', label: 'Split 1,000 people by how rare it is', math: '{proven:10 \\text{ sick}}   (1\\%),   {given:990 \\text{ healthy}}   (99\\%)', reason: 'When a condition affects 1 in 100, almost everyone tested is healthy.', caption: 'Out of 1,000 people, {proven:10} have it and {given:990} do not.' },
      { id: 'by2', label: 'Count everyone who tests positive', math: `{proven:${M16.truePos}} + {moves:${M16.falsePos}} = {stays:${M16.allPos}} \\text{ positive tests}`, reason: '95% of 10 sick gives 9.5 true positives; 5% errors on 990 healthy gives 49.5 false alarms.', caption: '5% false alarms on 990 healthy people creates {moves:49.5 false positives}.' },
      { id: 'by3', label: 'Count inside the positive room', kind: 'answer', math: `\\frac{{proven:${M16.truePos}}}{{stays:${M16.allPos}}} ≈ {proven:${M16.posteriorPct.toFixed(1)}\\%}`, reason: 'Only about 1 in 6 positive results comes from someone who actually has the condition.', caption: 'Inside the positive room, only {proven:9.5 of 59 (≈ 16%)} truly have it.' },
    ],
  },
  {
    id: 'ch16-baserate-trap',
    chapter: 16,
    sectionCode: '16.2',
    kind: 'mistake',
    title: 'Why "95% accurate" does not mean 95% chance you have it',
    sayBack: 'A test’s accuracy ignores how rare the condition is—always check the base rate first.',
    renderDiagram(pose) {
      const i = pose.stepIndex;
      return drawBarModel({
        banner: i === 0 ? 'IGNORING RARITY GUESSES 95% — FAR TOO HIGH' : 'COUNTING REAL POSITIVES: 9.5 OF 59 ≈ 16.1% ✓',
        bars: [
          { label: '95% Guess', segments: [{ weight: 95, label: '95%? (ignores base rate)', role: 'moves', active: i === 0 }, { weight: 5, label: '', role: 'muted' }] },
          { label: 'Positive room', segments: [{ weight: 9.5, label: '9.5', role: 'proven', active: i >= 1 }, { weight: 49.5, label: '49.5 false alarms', role: 'stays', active: i >= 1 }], totalLabel: i >= 1 ? 'Only 16.1% true positive' : '' },
        ],
      }, pose);
    },
    steps: [
      { id: 'brt1', label: 'Test accuracy is not the chance you are sick', kind: 'mistake', math: 'P(\\text{test}+ \\mid \\text{sick}) = 95\\%  !=  P(\\text{sick} \\mid \\text{test}+)', reason: 'Those two questions ask completely different things when the healthy crowd is huge.', caption: '95% is the chance a sick person tests positive—not the reverse.' },
      { id: 'brt2', label: 'Include the rarity (1% base rate)', kind: 'answer', math: `P(\\text{sick} \\mid \\text{test}+) = \\frac{9.5}{59} ≈ {proven:${M16.posteriorPct.toFixed(1)}\\%}`, reason: 'Counting real people in a 1,000-person square protects you from base-rate neglect.', caption: 'Including the 1% rarity drops the real chance to {proven:16.1%}.' },
    ],
  },
];
