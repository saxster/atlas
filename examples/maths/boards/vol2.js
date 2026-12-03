// Volume II worked-example & misconception micro-boards (Ch 4, Ch 5, Ch 6, Ch 7).
import { drawAreaBox, drawBalanceScale, drawNumberLine, drawStaircase, drawCoordGraph } from '@saxster/atlas/board_diagrams.js';
import { ch04Model, ch05Model, ch06Model, ch07Model } from './model.js';

const M4 = ch04Model();
const M5 = ch05Model();
const M6 = ch06Model();
const M7 = ch07Model();

export const BOARDS = [
  // ===================== CH 4: BRACKETS & FACTORISING =====================
  {
    id: 'ch04-two-brackets',
    chapter: 4,
    sectionCode: '4.6',
    kind: 'example',
    title: 'Expand (x + 3)(x + 5) as four rooms',
    prompt: 'Draw a rectangle of width {given:x + 3} and height {moves:x + 5} and add all four rooms.',
    sayBack: 'Two brackets make a rectangle with four rooms: x², two x-strips, and the corner.',
    renderDiagram(pose) {
      const i = pose.stepIndex;
      return drawAreaBox({
        banner: i < 2 ? 'MULTIPLY SIDE × SIDE FOR EACH OF THE 4 ROOMS' : `ADD ROOMS: x² + ${M4.mid}x + ${M4.prod} (AT x=4: ${M4.evalLeft} = ${M4.evalRight})`,
        cols: [{ label: 'x', weight: 1.6, role: 'given' }, { label: '+3', weight: 1, role: 'given' }],
        rows: [{ label: 'x', weight: 1.6, role: 'moves' }, { label: '+5', weight: 1, role: 'moves' }],
        cells: [
          { label: 'x²', role: 'given', active: i === 0 },
          { label: '+3x', role: 'stays', active: i === 1, animate: i === 0 },
          { label: '+5x', role: 'stays', active: i === 1, animate: i === 0 },
          { label: `+${M4.prod}`, role: 'proven', active: i === 2, animate: i === 1 },
        ],
      }, pose);
    },
    steps: [
      { id: 'e1', label: 'Fill the four rooms', math: '{given:x^2},  {stays:3x},  {stays:5x},  {proven:15}', reason: 'Every term in the first bracket multiplies every term in the second.', caption: 'The four room areas are {given:x^2}, {stays:3x}, {stays:5x}, and {proven:15}.' },
      { id: 'e2', label: 'Combine the two x-strips', math: '{stays:3x + 5x} = {stays:8x}', reason: 'The two middle strips are both multiples of x, so they add together.', caption: 'Combine the two strips: {stays:3x + 5x = 8x}.' },
      { id: 'e3', label: 'Write the sum and check at x = 4', kind: 'answer', math: `({given:x + 3})({moves:x + 5}) = {given:x^2} + {stays:8x} + {proven:15}`, reason: `Check with x = 4: 7 × 9 = ${M4.evalLeft}, and 16 + 32 + 15 = ${M4.evalRight}.`, caption: 'Check with x = 4: both sides equal {proven:63}.' },
    ],
  },
  {
    id: 'ch04-diff-squares',
    chapter: 4,
    sectionCode: '4.7',
    kind: 'example',
    title: 'Factorise a² − b² by slicing a square',
    prompt: 'Cut a {moves:b × b corner} from an {given:a × a square} and swing the strip to make one rectangle.',
    sayBack: 'Removing a corner square leaves an L-shape that rearranges into (a + b)(a − b).',
    renderDiagram(pose) {
      const i = pose.stepIndex;
      return drawAreaBox({
        banner: i === 0 ? `START: 5² − 3² = 25 − 9 = ${M4.diffSq}` : `SWING STRIP → (5 + 3)(5 − 3) = 8 × 2 = ${M4.factSq}`,
        cols: [{ label: 'a − b (2)', weight: 1, role: 'given' }, { label: 'b (3)', weight: 1.4, role: 'moves' }],
        rows: [{ label: 'a − b (2)', weight: 1, role: 'given' }, { label: 'b (3)', weight: 1.4, role: 'stays' }],
        cells: [
          { label: '(a−b)²', role: 'given', active: i === 0 },
          { label: 'b(a−b)', role: 'proven', active: i >= 1, shiftX: i >= 1 ? 10 : 0 },
          { label: 'b(a−b)', role: 'stays', active: i >= 1 },
          { label: 'b² cut', role: 'moves', crossed: true, dashed: true },
        ],
      }, pose);
    },
    steps: [
      { id: 'd1', label: 'Cut the b² corner out', math: '{given:a^2} − {moves:b^2}   (5^2 − 3^2 = 16)', reason: 'Removing the small corner square leaves an L-shape of thickness (a − b).', caption: 'Cut {moves:3^2 = 9} out of {given:5^2 = 25}, leaving area 16.' },
      { id: 'd2', label: 'Swing the strip into one rectangle', kind: 'answer', math: '{given:a^2} − {moves:b^2} = ({proven:a + b})({given:a − b})', reason: 'Check with 5 and 3: (5 + 3)(5 − 3) = 8 × 2 = 16.', caption: 'The rearranged rectangle is {proven:(a + b)(a − b)}: 8 × 2 = 16.' },
    ],
  },
  {
    id: 'ch04-square-trap',
    chapter: 4,
    sectionCode: '4.6',
    kind: 'mistake',
    title: 'Why (x + 3)² is not x² + 9',
    sayBack: 'Squaring (x + 3) leaves two 3x strips in the corners that x² + 9 forgets.',
    renderDiagram(pose) {
      const i = pose.stepIndex;
      return drawAreaBox({
        banner: i === 0 ? `AT x = 4: 4² + 3² = ${M4.trapWrong}, MISSING ${M4.missing}` : `ALL 4 ROOMS: 16 + 12 + 12 + 9 = ${M4.trapFull}`,
        cols: [{ label: 'x (4)', weight: 1.4, role: 'given' }, { label: '+3', weight: 1, role: 'given' }],
        rows: [{ label: 'x (4)', weight: 1.4, role: 'given' }, { label: '+3', weight: 1, role: 'given' }],
        cells: [
          { label: 'x² = 16', role: 'given' },
          { label: i === 0 ? 'Missing 3x' : '3x = 12', role: 'moves', dashed: i === 0, active: true },
          { label: i === 0 ? 'Missing 3x' : '3x = 12', role: 'moves', dashed: i === 0, active: true },
          { label: '9', role: 'stays' },
        ],
      }, pose);
    },
    steps: [
      { id: 'st1', label: 'Test with x = 4', kind: 'mistake', math: `(4 + 3)^2 = {proven:${M4.trapFull}},   4^2 + 3^2 = {moves:${M4.trapWrong}}`, reason: 'x² + 9 leaves out the two red 3x rectangles (worth 24 when x = 4).', caption: 'At x = 4, (4 + 3)² is {proven:49}, while 4² + 3² is only {moves:25}.' },
      { id: 'st2', label: 'Include both 3x strips', kind: 'answer', math: '(x + 3)^2 = {given:x^2} + {moves:6x} + {stays:9}', reason: 'Adding the two 3x rooms fixes the missing 24: 16 + 24 + 9 = 49.', caption: 'Keep both 3x rooms to get {proven:x^2 + 6x + 9}.' },
    ],
  },

  // ===================== CH 5: EQUATIONS, FORMULAS & INEQUALITIES =====================
  {
    id: 'ch05-balance',
    chapter: 5,
    sectionCode: '5.2',
    kind: 'example',
    title: 'Solve 3x + 4 = 19 on a balance',
    prompt: 'Keep the beam level by doing the exact same move to both pans.',
    sayBack: 'Whatever you take from one pan, take from the other so the equals sign stays true.',
    renderDiagram(pose) {
      const i = pose.stepIndex;
      if (i === 0) {
        return drawBalanceScale({
          banner: 'STEP 1 · REMOVE 4 FROM BOTH PANS',
          leftItems: [{ label: 'x', role: 'given' }, { label: 'x', role: 'given' }, { label: 'x', role: 'given' }, { label: '4', role: 'moves', removing: true }],
          rightItems: [{ label: '15', role: 'proven' }, { label: '4', role: 'moves', removing: true }],
          leftLabel: '3x + 4 − 4', rightLabel: '19 − 4 = 15', tilt: 0,
        }, pose);
      }
      return drawBalanceScale({
        banner: `STEP 2 · SPLIT BOTH PANS INTO 3 EQUAL GROUPS → x = ${M5.sol}`,
        leftItems: [{ label: 'x', role: 'given' }],
        rightItems: [{ label: String(M5.sol), role: 'proven' }],
        leftLabel: 'x', rightLabel: `${M5.sol}`, tilt: 0,
      }, pose);
    },
    steps: [
      { id: 'bal1', label: 'Subtract 4 from both pans', math: '{given:3x} + {moves:4 − 4} = 19 − {moves:4}  ->  {given:3x} = {proven:15}', reason: 'Removing 4 from both sides keeps the balance perfectly level.', caption: 'Take {moves:4} off both pans: {given:3x = 15}.' },
      { id: 'bal2', label: 'Divide both sides by 3', kind: 'answer', math: `\\frac{{given:3x}}{3} = \\frac{15}{3}  ->  {given:x} = {proven:${M5.sol}}`, reason: 'Check back: 3 × 5 + 4 = 19.', caption: 'Split into 3 equal groups: {proven:x = 5}. Check: 3(5) + 4 = 19.' },
    ],
  },
  {
    id: 'ch05-inequality-ex',
    chapter: 5,
    sectionCode: '5.6',
    kind: 'example',
    title: 'Solve −2x + 1 < 7 on the number line',
    prompt: 'Subtract {given:1} first, then divide by {moves:−2} and flip the sign.',
    sayBack: 'Solve an inequality like an equation, flipping the sign whenever you multiply or divide by a negative.',
    renderDiagram(pose) {
      const i = pose.stepIndex;
      return drawNumberLine({
        banner: i === 0 ? 'SUBTRACT 1 FROM BOTH SIDES → −2x < 6' : `DIVIDE BY −2 AND FLIP → x > ${M5.ineqBound}`,
        min: -6, max: 6, ticks: [-6, -3, 0, 3, 6], highlightTicks: [-3, 0], provenTick: 0,
        ray: i >= 1 ? { from: M5.ineqBound, dir: 1, closed: false, role: 'proven' } : null,
        points: i >= 1 ? [{ at: 0, role: 'proven', label: '0 works' }] : [{ at: -3, role: 'stays', label: 'Boundary −3' }],
      }, pose);
    },
    steps: [
      { id: 'ie1', label: 'Subtract 1 from both sides', math: '{moves:−2}x + {given:1} − {given:1} < 7 − {given:1}  ->  {moves:−2}x < 6', reason: 'Adding or subtracting keeps the inequality direction unchanged.', caption: 'Subtract {given:1} from both sides to reach {moves:−2x < 6}.' },
      { id: 'ie2', label: 'Divide by −2 and flip the sign', kind: 'answer', math: `x {proven:>} \\frac{6}{{moves:−2}}  ->  {proven:x > ${M5.ineqBound}}`, reason: 'Dividing by a negative mirrors the number line. Test x = 0: 1 < 7 holds.', caption: 'Flip the sign to {proven:x > −3} with an open circle at −3.' },
    ],
  },
  {
    id: 'ch05-inequality-flip',
    chapter: 5,
    sectionCode: '5.6',
    kind: 'mistake',
    title: 'Why −2x < 6 flips to x > −3',
    sayBack: 'Multiplying or dividing an inequality by a negative mirrors the number line, flipping the sign.',
    renderDiagram(pose) {
      const i = pose.stepIndex;
      return drawNumberLine({
        banner: i === 0 ? 'TEST x = −5 IN −2x < 6: +10 < 6 IS FALSE' : 'MIRROR FLIPS SIGN: x > −3 (TEST x = 0: 0 < 6 TRUE)',
        min: -6, max: 6, ticks: [-6, -5, -3, 0, 3, 6], highlightTicks: [-3, 0], provenTick: 0, movesTick: -5,
        ray: { from: -3, dir: i === 0 ? -1 : 1, closed: false, role: i === 0 ? 'moves' : 'proven' },
        points: i === 0 ? [{ at: -5, role: 'moves', label: '−5 fails' }] : [{ at: 0, role: 'proven', label: '0 works' }],
      }, pose);
    },
    steps: [
      { id: 'in1', label: 'Forgetting to flip points the wrong way', kind: 'mistake', math: 'x < -3 \\text{ fails at } x = -5:  (-2)(-5) = {moves:10} \\not< 6', reason: 'Multiplying by a negative flips left and right on the number line.', caption: 'If you keep <, testing x = −5 gives {moves:10 < 6}, which is false.' },
      { id: 'in2', label: 'Flip the sign when dividing by −2', kind: 'answer', math: '{moves:−2}x < 6  ->  x {proven:>} {proven:−3}', reason: 'Check x = 0: (−2)(0) = 0 < 6, true.', caption: 'Flip the sign to {proven:x > −3}. Testing 0 gives 0 < 6, true.' },
    ],
  },

  // ===================== CH 6: SEQUENCES & THE NTH TERM =====================
  {
    id: 'ch06-nth-term',
    chapter: 6,
    sectionCode: '6.3',
    kind: 'example',
    title: 'Find the nth term of 5, 9, 13, 17…',
    prompt: 'The {moves:step size +4} matches the {given:4× table}, shifted up by {stays:+1}.',
    sayBack: 'Compare your list with the times table of its step size, then add the constant shift.',
    renderDiagram(pose) {
      const i = pose.stepIndex;
      return drawStaircase({
        banner: i === 0 ? 'EACH STEP ADDS +4 (LIKE THE 4× TABLE)' : `SHIFTED UP BY +1 → 4n + 1 (10th TERM = ${M6.term10})`,
        maxVal: 20, yLabel: 'TERM VALUE',
        bars: M6.terms.map((v, idx) => ({
          value: i === 0 ? 4 * (idx + 1) : v,
          topLabel: i === 0 ? `${4 * (idx + 1)}` : `${v}`,
          insideLabel: i >= 1 ? `+1` : '',
          bottomLabel: `n=${idx + 1}`,
          role: i === 0 ? 'given' : 'proven',
          active: idx === 3,
          animate: i === 1,
        })),
      }, pose);
    },
    steps: [
      { id: 'n1', label: 'Find the equal step', math: '5 \\xrightarrow{{moves:+4}} 9 \\xrightarrow{{moves:+4}} 13 \\xrightarrow{{moves:+4}} 17', reason: 'Jumping by +4 each time means the rule starts with 4n.', caption: 'Every jump is {moves:+4}, so compare with the {given:4n} table: 4, 8, 12, 16.' },
      { id: 'n2', label: 'Spot the constant shift', kind: 'answer', math: '{given:4n} {stays:+ 1}   (\\text{at } n = 10: 40 + 1 = {proven:41})', reason: 'Every term sits 1 above the 4× table, so the nth term is 4n + 1.', caption: 'Each bar sits {stays:1 higher} than 4n, giving {proven:4n + 1} (and 41 at n = 10).' },
    ],
  },
  {
    id: 'ch06-gauss-staircase',
    chapter: 6,
    sectionCode: '6.6',
    kind: 'example',
    title: 'Add 1 + 2 + … + 10 in one glance',
    prompt: 'Flip a copy of the {given:staircase} upside down to form a {stays:10 × 11 rectangle}.',
    sayBack: 'Two staircases make an n × (n + 1) rectangle, so one staircase is half of that.',
    renderDiagram(pose) {
      const i = pose.stepIndex;
      const sample = [1, 2, 3, 4, 5];
      return drawStaircase({
        banner: i === 0 ? 'ONE STAIRCASE OF HEIGHTS 1, 2, 3, …' : `TWO COPIES FORM A RECTANGLE → HALF IS ${M6.gaussTotal}`,
        maxVal: 7, touching: true,
        bars: sample.map(v => ({
          value: v,
          mirrorVal: i >= 1 ? (6 - v) : 0,
          bottomLabel: String(v),
          role: 'given',
        })),
      }, pose);
    },
    steps: [
      { id: 'g1', label: 'Pair first with last', math: '({given:1} + {moves:10}) = {stays:11},   ({given:2} + {moves:9}) = {stays:11}', reason: 'Every column of the doubled rectangle has the exact same height, 11.', caption: 'Each upside-down pair adds to {stays:11}.' },
      { id: 'g2', label: 'Take half the rectangle', kind: 'answer', math: `\\frac{{given:10} × {stays:11}}{2} = {proven:${M6.gaussTotal}}`, reason: '10 columns of 11 make 110; half of 110 is 55.', caption: 'Half of 10 × 11 gives {proven:55} immediately.' },
    ],
  },
  {
    id: 'ch06-step-trap',
    chapter: 6,
    sectionCode: '6.3',
    kind: 'mistake',
    title: 'Why the nth term is 4n + 1, not n + 4',
    sayBack: 'n + 4 only grows by 1 each step; the step size always multiplies n.',
    renderDiagram(pose) {
      const i = pose.stepIndex;
      return drawStaircase({
        banner: i === 0 ? 'n + 4 GIVES 5, 6, 7, 8 (STEP +1 ONLY)' : '4n + 1 GIVES 5, 9, 13, 17 (STEP +4 ✓)',
        maxVal: 18,
        bars: [1, 2, 3, 4].map(n => ({
          value: i === 0 ? n + 4 : 4 * n + 1,
          topLabel: String(i === 0 ? n + 4 : 4 * n + 1),
          bottomLabel: `n=${n}`,
          role: i === 0 ? 'moves' : 'proven',
          animate: true,
        })),
      }, pose);
    },
    steps: [
      { id: 'nt1', label: 'Try n + 4 on n = 1, 2, 3, 4', kind: 'mistake', math: '{moves:n + 4}  ->  5, {moves:6, 7, 8}', reason: 'Only the first term matches. Adding 4 once only climbs by 1 each step.', caption: '{moves:n + 4} gives 5, 6, 7, 8—it misses 9, 13, 17.' },
      { id: 'nt2', label: 'Multiply n by the step size 4', kind: 'answer', math: '{proven:4n + 1}  ->  5, 9, 13, 17', reason: 'Multiplying n by 4 adds 4 every time n goes up by 1.', caption: '{proven:4n + 1} hits 5, 9, 13, 17 every single time.' },
    ],
  },

  // ===================== CH 7: STRAIGHT-LINE GRAPHS =====================
  {
    id: 'ch07-gradient',
    chapter: 7,
    sectionCode: '7.4',
    kind: 'example',
    title: 'Read y = 2x + 3 from its graph',
    prompt: 'Measure {moves:rise ÷ run} for the slope, and read where the line crosses {given:x = 0}.',
    sayBack: 'In y = mx + c, m is rise over run and c is where the line crosses the y-axis.',
    renderDiagram(pose) {
      const i = pose.stepIndex;
      return drawCoordGraph({
        banner: i === 0 ? 'CROSSES y-AXIS AT (0, 3) → c = 3' : `RISE ${M7.rise} ÷ RUN ${M7.run} = SLOPE ${M7.slope} → y = 2x + 3`,
        xMin: 0, xMax: 4, yMin: 0, yMax: 10, xTicks: [0, 1, 2, 3, 4], yTicks: [0, 3, 5, 9],
        curves: [{ points: [[0, 3], [3.5, 10]], role: 'given' }],
        slopeTri: i >= 1 ? { x1: 1, y1: 5, x2: 3, y2: 9, runLabel: `run = ${M7.run}`, riseLabel: `rise = ${M7.rise}` } : null,
        points: [
          { x: 0, y: 3, role: 'stays', label: '(0, 3)' },
          ...(i >= 1 ? [{ x: 1, y: 5, role: 'given' }, { x: 3, y: 9, role: 'proven', label: '(3, 9)' }] : []),
        ],
      }, pose);
    },
    steps: [
      { id: 'l1', label: 'Read the y-intercept c', math: '\\text{At } x = 0,  y = {stays:3}  ->  {stays:c = 3}', reason: 'Where the line crosses the vertical axis gives the starting height c.', caption: 'The line crosses the y-axis at {stays:(0, 3)}, so c = 3.' },
      { id: 'l2', label: 'Divide rise by run', kind: 'answer', math: `m = \\frac{{moves:rise}}{{stays:run}} = \\frac{{moves:${M7.rise}}}{{stays:${M7.run}}} = {proven:${M7.slope}}  ->  y = {proven:2}x + {stays:3}`, reason: 'Going 2 across lifts the line by 4, so each step right rises by 2.', caption: 'Rise 4 over run 2 gives slope {proven:2}, so y = {proven:2}x + {stays:3}.' },
    ],
  },
  {
    id: 'ch07-travel-graph',
    chapter: 7,
    sectionCode: '7.6',
    kind: 'example',
    title: 'Read speed from a Mumbai train journey graph',
    prompt: 'Steeper slope means faster speed; a {stays:flat section} means the train has stopped.',
    sayBack: 'On a distance-time graph, speed is the slope: distance divided by time.',
    renderDiagram(pose) {
      const i = pose.stepIndex;
      return drawCoordGraph({
        banner: i === 0 ? `LEG 1: 60 km IN 2 h → ${M7.leg1Speed} km/h` : (i === 1 ? 'LEG 2 (2h–3h): FLAT LINE = 0 km/h (STOPPED)' : `LEG 3: +80 km IN 2 h → ${M7.leg3Speed} km/h (FASTEST)`),
        xMin: 0, xMax: 5, yMin: 0, yMax: 150, xTicks: [0, 1, 2, 3, 4, 5], yTicks: [0, 60, 140],
        curves: [{ points: [[0, 0], [2, 60], [3, 60], [5, 140]], role: 'given', animate: i === 0 }],
        slopeTri: i === 2 ? { x1: 3, y1: 60, x2: 5, y2: 140, runLabel: '2 h', riseLabel: '+80 km' } : null,
        points: [
          { x: 2, y: 60, role: 'stays', label: '60 km' },
          { x: 3, y: 60, role: 'stays', label: 'Stop' },
          { x: 5, y: 140, role: 'proven', label: '140 km', dx: -46, dy: -8 },
        ],
      }, pose);
    },
    steps: [
      { id: 'tr1', label: 'First leg speed', math: `\\frac{{given:60\\text{ km}}}{2\\text{ h}} = {given:${M7.leg1Speed}\\text{ km/h}}`, reason: 'Distance climbed 60 km over 2 hours.', caption: 'Leg 1 covers 60 km in 2 hours: {given:30 km/h}.' },
      { id: 'tr2', label: 'Middle flat segment', math: '\\frac{0\\text{ km}}{1\\text{ h}} = {stays:0\\text{ km/h}}', reason: 'Distance stays at 60 km while time ticks on, so the train is stopped.', caption: 'From 2 h to 3 h the line is flat: {stays:stopped (0 km/h)}.' },
      { id: 'tr3', label: 'Final steep leg', kind: 'answer', math: `\\frac{{moves:140 − 60}}{5 − 3} = \\frac{80}{2} = {proven:${M7.leg3Speed}\\text{ km/h}}`, reason: 'Steeper slope means higher speed: 40 km/h.', caption: 'Leg 3 is steepest: +80 km in 2 hours = {proven:40 km/h}.' },
    ],
  },
  {
    id: 'ch07-slope-trap',
    chapter: 7,
    sectionCode: '7.3',
    kind: 'mistake',
    title: 'Why slope is rise ÷ run, never run ÷ rise',
    sayBack: 'A steeper climb must have a bigger slope number, which only rise ÷ run gives.',
    renderDiagram(pose) {
      const i = pose.stepIndex;
      return drawCoordGraph({
        banner: i === 0 ? `RUN ÷ RISE = 2 ÷ 4 = ${M7.wrongSlope} (TINY FOR A STEEP LINE)` : `RISE ÷ RUN = 4 ÷ 2 = ${M7.slope} (STEEP = BIGGER NUMBER ✓)`,
        xMin: 0, xMax: 4, yMin: 0, yMax: 10, xTicks: [0, 1, 2, 3, 4], yTicks: [0, 5, 9],
        curves: [{ points: [[0, 3], [3.5, 10]], role: i === 0 ? 'moves' : 'proven' }],
        slopeTri: { x1: 1, y1: 5, x2: 3, y2: 9, runLabel: 'run = 2', riseLabel: 'rise = 4' },
      }, pose);
    },
    steps: [
      { id: 'sl1', label: 'Swapping run and rise flips steepness upside down', kind: 'mistake', math: '\\frac{run}{rise} = \\frac{2}{4} = {moves:0.5}   (\\text{too small})', reason: 'If you put run on top, a steep wall looks flatter than a gentle ramp.', caption: 'Run ÷ rise gives {moves:0.5} for a steep climb—backwards.' },
      { id: 'sl2', label: 'Always divide up by across', kind: 'answer', math: '\\frac{{proven:rise}}{run} = \\frac{4}{2} = {proven:2}', reason: 'Vertical change on top means steeper lines always have bigger slopes.', caption: 'Rise ÷ run = {proven:2}: climb 2 up for every 1 across.' },
    ],
  },
];
