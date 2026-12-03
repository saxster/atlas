// Volume V worked-example & misconception micro-boards (Ch 17, Ch 18, Ch 19, Ch 20).
import { drawCoordGraph, drawVectorMatrix } from '@saxster/atlas/board_diagrams.js';
import { ch17Model, ch18Model, ch19Model, ch20Model } from './model.js';

const M17 = ch17Model();
const M18 = ch18Model();
const M19 = ch19Model();
const M20 = ch20Model();

const parabolaPts = Array.from({ length: 25 }, (_, i) => {
  const x = i * 0.2;
  return [x, x * x];
});

export const BOARDS = [
  // ===================== CH 17: SLOPES OF CURVES =====================
  {
    id: 'ch17-secant-slope',
    chapter: 17,
    sectionCode: '17.1',
    kind: 'example',
    title: 'Find the slope of y = x² right at x = 3',
    prompt: 'Slide a second point {moves:Δx} closer and closer to {given:x = 3} and watch the chord slope settle.',
    sayBack: 'A curve’s slope at one point is the number the two-point chord slope settles toward as the gap shrinks.',
    renderDiagram(pose) {
      const i = pose.stepIndex;
      const dx = i === 0 ? 1.0 : (i === 1 ? 0.5 : 0.1);
      const x2 = M17.x + dx, y2 = x2 * x2;
      const sl = (y2 - M17.y) / dx;
      return drawCoordGraph({
        banner: i < 2 ? `GAP Δx = ${dx} → CHORD SLOPE = ${sl.toFixed(1)}` : `GAP → 0: SLOPE SETTLES AT 2(3) = ${M17.exactSlope}`,
        xMin: 0, xMax: 4.5, yMin: 0, yMax: 18, xTicks: [0, 1, 2, 3, 4], yTicks: [0, 9, 16],
        curves: [
          { points: parabolaPts, role: 'given' },
          { points: [[1.5, M17.y - sl * 1.5], [4.3, M17.y + sl * 1.3]], role: i === 2 ? 'proven' : 'moves', dashed: i < 2 },
        ],
        points: [
          { x: M17.x, y: M17.y, role: 'given', label: '(3, 9)' },
          ...(i < 2 ? [{ x: x2, y: y2, role: 'moves', label: `Δx=${dx}` }] : []),
        ],
      }, pose);
    },
    steps: [
      { id: 'c17a', label: 'Start with gap Δx = 1', math: `\\frac{4^2 − 3^2}{1} = \\frac{7}{1} = {moves:${M17.slopes[0].slope}}`, reason: 'Between x = 3 and x = 4, the chord climbs 7 units across 1.', caption: 'With gap Δx = 1, the chord slope is {moves:7}.' },
      { id: 'c17b', label: 'Shrink the gap to 0.5, then 0.1', math: `Δx = 0.5 -> {stays:${M17.slopes[1].slope}},   Δx = 0.1 -> {stays:${M17.slopes[2].slope.toFixed(1)}}`, reason: 'Each step simplifies to 6 + Δx, closing straight in on 6.', caption: 'Slopes shrink cleanly: 7 → 6.5 → 6.1, homing in on 6.' },
      { id: 'c17c', label: 'Read the settled slope at x = 3', kind: 'answer', math: `\\text{Slope of } x^2 \\text{ at } x = 3 \\text{ is } 2(3) = {proven:${M17.exactSlope}}`, reason: 'As Δx shrinks toward zero, 6 + Δx settles cleanly at 6.', caption: 'The tangent slope at x = 3 settles at {proven:6}.' },
    ],
  },
  {
    id: 'ch17-zero-trap',
    chapter: 17,
    sectionCode: '17.2',
    kind: 'mistake',
    title: 'Why you cancel Δx before letting Δx reach 0',
    sayBack: 'Plugging Δx = 0 too early gives 0/0; simplify 6 + Δx first, then let Δx vanish.',
    renderDiagram(pose) {
      const i = pose.stepIndex;
      return drawCoordGraph({
        banner: i === 0 ? 'PLUG Δx = 0 TOO EARLY → 0 / 0 (STUCK)' : 'CANCEL Δx FIRST → (6Δx + Δx²)/Δx = 6 + Δx → 6 ✓',
        xMin: 0, xMax: 4.5, yMin: 0, yMax: 18, xTicks: [0, 1, 2, 3, 4], yTicks: [0, 9, 16],
        curves: [
          { points: parabolaPts, role: 'given' },
          { points: [[1.5, 0], [4.5, 18]], role: i === 0 ? 'moves' : 'proven', dashed: i === 0 },
        ],
        points: [{ x: 3, y: 9, role: i === 0 ? 'moves' : 'proven', label: i === 0 ? '0/0?' : 'slope = 6 ✓' }],
      }, pose);
    },
    steps: [
      { id: 'zt1', label: 'Putting Δx = 0 first gives 0 ÷ 0', kind: 'mistake', math: '\\frac{3^2 − 3^2}{0} = \\frac{{moves:0}}{{moves:0}}', reason: 'Dividing zero by zero has no answer.', caption: 'Setting Δx = 0 immediately traps you at {moves:0 / 0}.' },
      { id: 'zt2', label: 'Divide out Δx while it is still non-zero', kind: 'answer', math: '\\frac{6Δx + Δx^2}{Δx} = {proven:6 + Δx} -> {proven:6}', reason: 'Now letting Δx shrink to 0 cleanly leaves 6.', caption: 'Simplify to {proven:6 + Δx} first; as Δx vanishes, {proven:6} remains.' },
    ],
  },

  // ===================== CH 18: AREAS UNDER CURVES =====================
  {
    id: 'ch18-riemann-area',
    chapter: 18,
    sectionCode: '18.1',
    kind: 'example',
    title: 'Find the area under y = t from 0 to 4',
    prompt: 'Pack thinner {given:midpoint strips} under the line and watch them match {proven:½ × 4² = 8}.',
    sayBack: 'The area under y = t from 0 to x is a triangle of area ½x², whose slope right back is x.',
    renderDiagram(pose) {
      const i = pose.stepIndex;
      const n = i === 0 ? 4 : 8;
      const dx = M18.xEnd / n;
      const rects = Array.from({ length: n }, (_, k) => ({
        x0: k * dx, x1: (k + 1) * dx, y: (k + 0.5) * dx,
        role: i === 2 ? 'proven' : 'given', animate: i === 0,
      }));
      return drawCoordGraph({
        banner: i === 0 ? `4 MIDPOINT STRIPS → AREA = ${M18.mid4}` : (i === 1 ? `8 THINNER STRIPS → AREA = ${M18.mid8}` : `EXACT TRIANGLE AREA = ½ × 4 × 4 = ${M18.exactArea}`),
        xMin: 0, xMax: 4.5, yMin: 0, yMax: 4.5, xTicks: [0, 1, 2, 3, 4], yTicks: [0, 2, 4],
        rects,
        curves: [{ points: [[0, 0], [4.2, 4.2]], role: 'moves' }],
      }, pose);
    },
    steps: [
      { id: 'ar1', label: 'Slice 0 to 4 into 4 midpoint strips', math: `1×0.5 + 1×1.5 + 1×2.5 + 1×3.5 = {given:${M18.mid4}}`, reason: 'Each strip’s extra corner above the line cancels its missing corner below.', caption: 'Adding 4 midpoint strips already gives {given:8}.' },
      { id: 'ar2', label: 'Make the strips twice as thin (8 strips)', math: `\\text{8 strips of width } 0.5 -> {given:${M18.mid8}}`, reason: 'Thinner strips hug the slope even tighter.', caption: 'Eight thinner strips hug the line and still sum to {given:8}.' },
      { id: 'ar3', label: 'Match the triangle formula ½x²', kind: 'answer', math: `\\text{Area}(0..4) = \\frac{1}{2} × 4^2 = {proven:${M18.exactArea}}`, reason: 'Notice the reverse link: the slope of ½x² is x, the line we started with.', caption: 'Area under y = t from 0 to 4 is {proven:½ × 4² = 8}.' },
    ],
  },
  {
    id: 'ch18-signed-area-trap',
    chapter: 18,
    sectionCode: '18.2',
    kind: 'mistake',
    title: 'Area below the x-axis counts negative in an integral',
    sayBack: 'An integral adds signed area (above minus below); split at the crossing to find total painted area.',
    renderDiagram(pose) {
      const i = pose.stepIndex;
      return drawCoordGraph({
        banner: i === 0 ? 'NET INTEGRAL OF y = x − 2 ON [0,4]: −2 + 2 = 0' : 'TOTAL PAINTED AREA: |−2| + 2 = 4 ✓',
        xMin: 0, xMax: 4.2, yMin: -2.4, yMax: 2.4, xTicks: [0, 1, 2, 3, 4], yTicks: [-2, 0, 2],
        rects: [
          { x0: 0, x1: 1, y: -1.5, role: 'moves' }, { x0: 1, x1: 2, y: -0.5, role: 'moves' },
          { x0: 2, x1: 3, y: 0.5, role: 'proven' }, { x0: 3, x1: 4, y: 1.5, role: 'proven' },
        ],
        curves: [{ points: [[0, -2], [4, 2]], role: 'ink' }],
      }, pose);
    },
    steps: [
      { id: 'sa1', label: 'Equal parts below and above cancel to 0', kind: 'mistake', math: '{moves:−2} + {proven:+2} = {stays:0}', reason: 'The integral gives net change (0), not how much paint covers the triangles.', caption: 'Below the axis counts {moves:−2} and above counts {proven:+2}, cancelling to 0.' },
      { id: 'sa2', label: 'Split at x = 2 for total painted area', kind: 'answer', math: `|{moves:−2}| + {proven:2} = {proven:${M18.unsignedTotal}}`, reason: 'Flip the sign of any region below the axis when you want total physical area.', caption: 'Split at the crossing to add both triangles: 2 + 2 = {proven:4}.' },
    ],
  },

  // ===================== CH 19: VECTORS =====================
  {
    id: 'ch19-tip-to-tail',
    chapter: 19,
    sectionCode: '19.1',
    kind: 'example',
    title: 'Add vectors (3, 1) and (1, 2) nose to tail',
    prompt: 'Walk along {given:a = (3, 1)}, then start {moves:b = (1, 2)} right where {given:a} ends.',
    sayBack: 'Adding vectors places them nose to tail, which adds their x-steps and y-steps directly.',
    renderDiagram(pose) {
      const i = pose.stepIndex;
      return drawVectorMatrix({
        banner: i === 0 ? 'WALK a = (3, 1), THEN b = (1, 2) NOSE TO TAIL' : `SHORTCUT a + b = (4, 3), LENGTH = √(4² + 3²) = ${M19.lenSum}`,
        ox: 96, oy: 212, scale: 42,
        vectors: [
          { from: [0, 0], to: M19.a, role: 'given', label: 'a = (3,1)', dy: 18 },
          { from: M19.a, to: M19.sum, role: 'moves', label: 'b = (1,2)', dx: 14, dy: 0 },
          ...(i >= 1 ? [{ from: [0, 0], to: M19.sum, role: 'proven', label: 'a + b = (4,3)', dx: -34, dy: -16 }] : []),
        ],
      }, pose);
    },
    steps: [
      { id: 'v1', label: 'Add the horizontal and vertical steps', math: `({given:3 + 1}, {moves:1 + 2}) = ({proven:${M19.sum[0]}}, {proven:${M19.sum[1]}})`, reason: 'Walking 3 right then 1 right moves 4 right; 1 up then 2 up moves 3 up.', caption: 'Add x-steps and y-steps separately: {proven:(4, 3)}.' },
      { id: 'v2', label: 'Find the shortcut length', kind: 'answer', math: `|a + b| = \\sqrt{4^2 + 3^2} = \\sqrt{25} = {proven:${M19.lenSum}}`, reason: 'Pythagoras on the 4-by-3 right triangle gives length 5.', caption: 'The straight-line shortcut has length {proven:5}.' },
    ],
  },
  {
    id: 'ch19-sub-trap',
    chapter: 19,
    sectionCode: '19.1',
    kind: 'mistake',
    title: 'Watch the arrow direction for a − b',
    sayBack: 'a − b means walk a, then walk b backwards—pointing from b’s tip toward a’s tip.',
    renderDiagram(pose) {
      const i = pose.stepIndex;
      return drawVectorMatrix({
        banner: i === 0 ? 'b − a POINTS THE WRONG WAY (−2, 1)' : 'a − b = a + (−b) = (2, −1) ✓',
        ox: 140, oy: 170, scale: 40,
        vectors: [
          { from: [0, 0], to: M19.a, role: 'given', label: 'a', dy: 14 },
          { from: [0, 0], to: M19.b, role: 'stays', label: 'b', dx: -14, dy: -4 },
          i === 0
            ? { from: M19.a, to: M19.b, role: 'moves', dashed: true, label: 'b − a (wrong way)', dy: -12 }
            : { from: M19.b, to: M19.a, role: 'proven', label: 'a − b = (2, −1)', dy: -12 },
        ],
      }, pose);
    },
    steps: [
      { id: 'vt1', label: 'Swapping order reverses the arrow', kind: 'mistake', math: 'b − a = ({moves:−2}, {moves:1}) != a − b', reason: 'Vector subtraction is not reversible: reversing order flips the arrow 180°.', caption: 'Going from a to b gives {moves:b − a = (−2, 1)}, opposite of a − b.' },
      { id: 'vt2', label: 'Walk a, then −b', kind: 'answer', math: `a − b = (3 − 1, 1 − 2) = ({proven:${M19.diff[0]}}, {proven:${M19.diff[1]}})`, reason: 'Check: b + (a − b) = (1, 2) + (2, −1) = (3, 1) = a.', caption: 'From b’s tip to a’s tip gives {proven:(2, −1)}.' },
    ],
  },

  // ===================== CH 20: MATRICES =====================
  {
    id: 'ch20-matrix-det',
    chapter: 20,
    sectionCode: '20.3',
    kind: 'example',
    title: 'How matrix [[2, 1], [0, 3]] stretches area by 6',
    prompt: 'Columns tell you where {given:(1, 0)} and {moves:(0, 1)} land; the new parallelogram area is {proven:ad − bc}.',
    sayBack: 'A 2×2 matrix moves the two grid arrows to its columns, scaling every area by ad − bc.',
    renderDiagram(pose) {
      const i = pose.stepIndex;
      const animPose = i >= 1 ? { ...pose, eased: 1 } : pose;
      return drawVectorMatrix({
        banner: i === 0 ? 'COLUMNS MOVE (1,0) → (2,0) AND (0,1) → (1,3)' : `NEW PARALLELOGRAM AREA = 2×3 − 1×0 = ${M20.detA}`,
        ox: 112, oy: 214, scale: 38,
        parallelogram: { i: [2, 0], j: [1, 3] },
        vectors: [
          { from: [0, 0], fromTo: [1, 0], to: [2, 0], role: 'given', label: '(2, 0)', dy: 16 },
          { from: [0, 0], fromTo: [0, 1], to: [1, 3], role: 'moves', label: '(1, 3)', dx: -36, dy: -6 },
        ],
      }, animPose);
    },
    steps: [
      { id: 'm1', label: 'Read where each grid arrow lands', math: '{given:(1, 0) -> (2, 0)},   {moves:(0, 1) -> (1, 3)}', reason: 'The first column is the new x-arrow; the second column is the new y-arrow.', caption: 'The unit square stretches into a parallelogram with sides {given:(2, 0)} and {moves:(1, 3)}.' },
      { id: 'm2', label: 'Compute the area scale ad − bc', kind: 'answer', math: `\\text{Area scale} = 2×3 − 1×0 = {proven:${M20.detA}}`, reason: 'Base 2 times height 3 equals 6: every shape’s area grows 6 times bigger.', caption: 'Every unit square stretches to area {proven:6}.' },
    ],
  },
  {
    id: 'ch20-order-trap',
    chapter: 20,
    sectionCode: '20.2',
    kind: 'mistake',
    title: 'Why matrix order matters: Rotate then Flip ≠ Flip then Rotate',
    sayBack: 'Matrices are moves, and doing two moves in the opposite order can land in a different spot.',
    renderDiagram(pose) {
      const i = pose.stepIndex;
      return drawVectorMatrix({
        banner: i === 0 ? 'ROTATE 90° THEN FLIP LANDS AT (−1, −2)' : 'FLIP THEN ROTATE 90° LANDS AT (1, 2) — OPPOSITE',
        ox: 220, oy: 158, scale: 34,
        vectors: [
          { from: [0, 0], to: M20.p, role: 'given', label: 'Start (2, 1)', dx: 10, dy: 14 },
          i === 0
            ? { from: [0, 0], to: M20.RthenF, role: 'moves', label: 'R then F: (−1,−2)', dx: -56, dy: 16 }
            : { from: [0, 0], to: M20.FthenR, role: 'proven', label: 'F then R: (1, 2)', dx: 8, dy: -16 },
        ],
      }, pose);
    },
    steps: [
      { id: 'mt1', label: 'Rotate 90° first, then flip across x-axis', kind: 'mistake', math: `(2, 1) -> (-1, 2) -> ({moves:${M20.RthenF[0]}}, {moves:${M20.RthenF[1]}})`, reason: 'Turning first puts the arrow in the top-left; flipping sends it bottom-left.', caption: 'Rotate then flip sends (2, 1) to {moves:(−1, −2)}.' },
      { id: 'mt2', label: 'Swap the order: flip first, then rotate 90°', kind: 'answer', math: `(2, 1) -> (2, -1) -> ({proven:${M20.FthenR[0]}}, {proven:${M20.FthenR[1]}})`, reason: 'Reversing the order lands at (1, 2)—the exact opposite quadrant.', caption: 'Flip then rotate lands at {proven:(1, 2)}, proving AB ≠ BA.' },
    ],
  },
];
