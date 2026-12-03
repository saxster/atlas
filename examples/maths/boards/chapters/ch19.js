// Chapter 19 worked-example & misconception micro-boards (Vectors).
import { drawVectorMatrix, fmtNum } from '@saxster/atlas/board_diagrams.js';
import { defineBoard } from './factory.js';
import {
  ch19Model,
  ch19MagnitudeScaleModel,
  ch19CollinearModel,
  ch19DotProductModel,
} from '../models/vol5.js';

const fmtVec = ([x, y]) => `(${fmtNum(x)}, ${fmtNum(y)})`;

function fitOriginScale(points, defaultScale = 36) {
  let minX = 0, maxX = 0, minY = 0, maxY = 0;
  for (const [x, y] of points) {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  const spanX = Math.max(1, maxX - minX);
  const spanY = Math.max(1, maxY - minY);
  const scale = Math.max(10, Math.min(defaultScale, Math.floor(290 / spanX), Math.floor(136 / spanY)));
  const ox = Math.round(76 - minX * scale);
  const oy = Math.round(218 + minY * scale);
  return { ox, oy, scale };
}

export const CH19_BOARDS = [
  defineBoard(
    {
      id: 'ch19-tip-to-tail',
      chapter: 19,
      sectionCode: '19.1',
      kind: 'example',
      schoolTopicCodes: ['16.2'],
    },
    v => {
      const m = ch19Model(v);
      const { ox, oy, scale } = fitOriginScale([[0, 0], m.a, m.sum], 42);
      return {
        title: `Add vectors ${fmtVec(m.a)} and ${fmtVec(m.b)} nose to tail`,
        prompt: `Walk along {given:a = ${fmtVec(m.a)}}, then start {moves:b = ${fmtVec(m.b)}} where {given:a} ends.`,
        sayBack: 'Adding vectors places them nose to tail, which adds their x-steps and y-steps directly.',
        renderDiagram(pose) {
          const i = pose.stepIndex;
          return drawVectorMatrix({
            banner: i === 0
              ? `WALK a = ${fmtVec(m.a)}, THEN b = ${fmtVec(m.b)} NOSE TO TAIL`
              : `SHORTCUT a + b = ${fmtVec(m.sum)}, LENGTH = √(${m.sum[0]}² + ${m.sum[1]}²) = ${m.lenSum}`,
            ox,
            oy,
            scale,
            vectors: [
              { from: [0, 0], to: m.a, role: 'given', label: `a = ${fmtVec(m.a)}`, dy: 18 },
              { from: m.a, to: m.sum, role: 'moves', label: `b = ${fmtVec(m.b)}`, dx: 14, dy: 0 },
              ...(i >= 1 ? [{ from: [0, 0], to: m.sum, role: 'proven', label: `a + b = ${fmtVec(m.sum)}`, dx: -36, dy: -16 }] : []),
            ],
          }, pose);
        },
        steps: [
          {
            id: 'v1',
            label: 'Add the horizontal and vertical steps',
            math: `({given:${m.a[0]} + ${m.b[0]}}, {moves:${m.a[1]} + ${m.b[1]}}) = ({proven:${m.sum[0]}}, {proven:${m.sum[1]}})`,
            reason: `Walking ${m.a[0]} right then ${m.b[0]} right moves ${m.sum[0]} right; ${m.a[1]} up then ${m.b[1]} up moves ${m.sum[1]} up.`,
            caption: `Add x-steps and y-steps separately: {proven:${fmtVec(m.sum)}}.`,
          },
          {
            id: 'v2',
            label: 'Find the shortcut length',
            kind: 'answer',
            math: `|a + b| = \\sqrt{${m.sum[0]}^2 + ${m.sum[1]}^2} = \\sqrt{${m.lenSumSq}} = {proven:${m.lenSum}}`,
            reason: `Pythagoras on the ${m.sum[0]}-by-${m.sum[1]} right triangle gives length ${m.lenSum}.`,
            caption: `The straight-line shortcut has length {proven:${m.lenSum}}.`,
          },
        ],
      };
    },
    3,
  ),

  defineBoard(
    {
      id: 'ch19-sub-trap',
      chapter: 19,
      sectionCode: '19.1',
      kind: 'mistake',
      schoolTopicCodes: [],
      misconceptionIds: ['vector-combined-wrongly'],
      ctaLabel: 'See why a − b points from b to a',
    },
    v => {
      const m = ch19Model(v);
      const { ox, oy, scale } = fitOriginScale([[0, 0], m.a, m.b], 40);
      return {
        title: 'Watch the arrow direction for a − b',
        sayBack: 'a − b means walk a, then walk b backwards—pointing from b’s tip toward a’s tip.',
        renderDiagram(pose) {
          const i = pose.stepIndex;
          const banner = i === 0
            ? `PREDICT: WHICH WAY DOES a − b POINT FOR a=${fmtVec(m.a)}, b=${fmtVec(m.b)}?`
            : (i === 1
              ? `b − a POINTS THE WRONG WAY ${fmtVec(m.wrongDiff)}`
              : `a − b = a + (−b) = ${fmtVec(m.diff)} ✓`);
          return drawVectorMatrix({
            banner,
            ox,
            oy,
            scale,
            vectors: [
              { from: [0, 0], to: m.a, role: 'given', label: 'a', dy: 14 },
              { from: [0, 0], to: m.b, role: 'stays', label: 'b', dx: -16, dy: -4 },
              ...(i === 1
                ? [{ from: m.a, to: m.b, role: 'moves', dashed: true, label: 'b − a (wrong way)', dy: -12 }]
                : []),
              ...(i === 2
                ? [{ from: m.b, to: m.a, role: 'proven', label: `a − b = ${fmtVec(m.diff)}`, dy: -12 }]
                : []),
            ],
          }, pose);
        },
        steps: [
          {
            id: 'vt_gate',
            kind: 'predict-gate',
            label: 'Predict the arrow for a − b',
            math: `a − b = ${fmtVec(m.a)} − ${fmtVec(m.b)} = ?`,
            reason: 'Check which arrow satisfies b + (a − b) = a.',
            caption: 'Where does a − b start and end when a and b share the origin?',
            predict: {
              prompt: `With a = ${fmtVec(m.a)} and b = ${fmtVec(m.b)}, what is a − b?`,
              choices: [
                {
                  id: 'right',
                  label: `From b to a: ${fmtVec(m.diff)}`,
                  role: 'proven',
                  isCorrect: true,
                  feedback: `Right. Starting at b and adding ${fmtVec(m.diff)} lands directly on a.`,
                },
                {
                  id: 'flipped',
                  label: `From a to b: ${fmtVec(m.wrongDiff)}`,
                  role: 'moves',
                  isCorrect: false,
                  feedback: `That arrow is b − a; reversing subtraction flips the arrow by 180°.`,
                },
                {
                  id: 'sum',
                  label: `Add them: ${fmtVec(m.sum)}`,
                  role: 'stays',
                  isCorrect: false,
                  feedback: `${fmtVec(m.sum)} is a + b, not a − b.`,
                },
              ],
            },
          },
          {
            id: 'vt1',
            label: 'Swapping order reverses the arrow',
            kind: 'mistake',
            math: `b − a = ({moves:${fmtNum(m.wrongDiff[0])}}, {moves:${fmtNum(m.wrongDiff[1])}}) != a − b`,
            reason: 'Vector subtraction is not reversible: reversing order flips the arrow 180°.',
            caption: `Going from a to b gives {moves:b − a = ${fmtVec(m.wrongDiff)}}, opposite of a − b.`,
          },
          {
            id: 'vt2',
            label: 'Walk a, then −b',
            kind: 'answer',
            math: `a − b = (${m.a[0]} − ${m.b[0]}, ${m.a[1]} − ${m.b[1]}) = ({proven:${fmtNum(m.diff[0])}}, {proven:${fmtNum(m.diff[1])}})`,
            reason: `Check: b + (a − b) = ${fmtVec(m.b)} + ${fmtVec(m.diff)} = ${fmtVec(m.a)} = a.`,
            caption: `From b’s tip to a’s tip gives {proven:${fmtVec(m.diff)}}.`,
          },
        ],
      };
    },
    3,
  ),

  defineBoard(
    {
      id: 'ch19-magnitude-scale',
      chapter: 19,
      sectionCode: '19.2',
      kind: 'example',
      schoolTopicCodes: [],
    },
    v => {
      const m = ch19MagnitudeScaleModel(v);
      const { ox, oy, scale } = fitOriginScale([[0, 0], m.a, m.scaledA, m.scaledB, m.comb], 28);
      return {
        title: `Find |a| and ${m.k1}a − ${m.k2}b for a = ${fmtVec(m.a)}, b = ${fmtVec(m.b)}`,
        prompt: `Measure {given:|a|} by Pythagoras, then scale both components to form {proven:${m.k1}a − ${m.k2}b}.`,
        sayBack: 'The magnitude |v| = √(x² + y²) is the arrow’s length by Pythagoras, and kv scales both components by k.',
        renderDiagram(pose) {
          const i = pose.stepIndex;
          const banner = i === 0
            ? `LENGTH |a| = √(${m.a[0]}² + ${m.a[1]}²) = ${m.magA}`
            : (i === 1
              ? `SCALE ARROWS: ${m.k1}a = ${fmtVec(m.scaledA)}, ${m.k2}b = ${fmtVec(m.scaledB)}`
              : `COMBINATION ${m.k1}a − ${m.k2}b = ${fmtVec(m.comb)}`);
          return drawVectorMatrix({
            banner,
            ox,
            oy,
            scale,
            vectors: [
              { from: [0, 0], to: m.a, role: 'given', label: `a = ${fmtVec(m.a)}`, dx: 10, dy: 14 },
              ...(i >= 1 ? [{ from: [0, 0], fromTo: m.a, to: m.scaledA, role: 'stays', label: `${m.k1}a`, dx: -26, dy: -8 }] : []),
              ...(i >= 1 ? [{ from: [0, 0], to: m.scaledB, role: 'moves', dashed: i === 2, label: `${m.k2}b`, dx: 10, dy: 12 }] : []),
              ...(i === 2 ? [{ from: [0, 0], to: m.comb, role: 'proven', label: `${fmtVec(m.comb)}`, dx: 10, dy: -8 }] : []),
            ],
          }, pose);
        },
        steps: [
          {
            id: 'ms1',
            label: 'Find the magnitude |a| by Pythagoras',
            math: `|a| = \\sqrt{${m.a[0]}^2 + ${m.a[1]}^2} = \\sqrt{${m.magSqA}} = {given:${m.magA}}`,
            reason: `Horizontal step ${m.a[0]} and vertical step ${m.a[1]} form the legs of a right triangle.`,
            caption: `The arrow a = ${fmtVec(m.a)} has length {given:${m.magA}}.`,
          },
          {
            id: 'ms2',
            label: 'Multiply each component by its scalar',
            math: `${m.k1}a = {stays:${fmtVec(m.scaledA)}},   ${m.k2}b = {moves:${fmtVec(m.scaledB)}}`,
            reason: 'A scalar stretches both the x-component and the y-component by the same factor.',
            caption: `Scaling gives {stays:${m.k1}a = ${fmtVec(m.scaledA)}} and {moves:${m.k2}b = ${fmtVec(m.scaledB)}}.`,
          },
          {
            id: 'ms3',
            label: 'Subtract the scaled vectors component by component',
            kind: 'answer',
            math: `${m.k1}a − ${m.k2}b = ${fmtVec(m.scaledA)} − ${fmtVec(m.scaledB)} = {proven:${fmtVec(m.comb)}}`,
            reason: 'Subtracting a negative y-component adds its size.',
            caption: `Combining both scaled vectors gives {proven:${fmtVec(m.comb)}}.`,
          },
        ],
      };
    },
    3,
  ),

  defineBoard(
    {
      id: 'ch19-collinear',
      chapter: 19,
      sectionCode: '19.3',
      kind: 'example',
      schoolTopicCodes: [],
    },
    v => {
      const m = ch19CollinearModel(v);
      const { ox, oy, scale } = fitOriginScale([[0, 0], m.ab, m.ac], 28);
      return {
        title: `Show A, B, C are collinear from AB = ${fmtVec(m.ab)} and BC = ${fmtVec(m.bc)}`,
        prompt: `Check whether {moves:BC} is a scalar multiple of {given:AB}, then check the shared point {proven:B}.`,
        sayBack: 'When one vector is a scalar multiple of another they are parallel; sharing a point makes them collinear.',
        renderDiagram(pose) {
          const i = pose.stepIndex;
          const banner = i === 0
            ? `COMPARE RATIOS: ${m.bc[0]}÷${m.ab[0]} = ${m.k} AND ${m.bc[1]}÷${m.ab[1]} = ${m.k}`
            : (i === 1
              ? `BC = ${m.k} × AB → SAME DIRECTION (PARALLEL)`
              : `SHARED POINT B LOCKS A, B, C ON ONE STRAIGHT LINE ✓`);
          return drawVectorMatrix({
            banner,
            ox,
            oy,
            scale,
            vectors: [
              { from: [0, 0], to: m.ab, role: 'given', label: `AB = ${fmtVec(m.ab)}`, dx: 14, dy: 12 },
              { from: m.ab, to: m.ac, role: i === 2 ? 'proven' : 'moves', label: `BC = ${fmtVec(m.bc)}`, dx: 14, dy: 10 },
            ],
          }, pose);
        },
        steps: [
          {
            id: 'cl1',
            label: 'Compare x-ratios and y-ratios',
            math: `\\frac{${m.bc[0]}}{${m.ab[0]}} = {stays:${m.k}},   \\frac{${m.bc[1]}}{${m.ab[1]}} = {stays:${m.k}}`,
            reason: 'Both components scale by the exact same factor.',
            caption: `Both the x-step and y-step grow by the same factor {stays:${m.k}}.`,
          },
          {
            id: 'cl2',
            label: 'Write BC as a scalar multiple of AB',
            math: `{moves:BC} = {stays:${m.k}} × {given:AB}`,
            reason: 'A positive scalar multiple preserves direction, so AB and BC are parallel.',
            caption: `Because {moves:BC = ${m.k} × AB}, the two segments point in the same direction.`,
          },
          {
            id: 'cl3',
            label: 'Cite the shared point B for collinearity',
            kind: 'answer',
            math: `\\text{Parallel + shared point } B -> {proven:A, B, C \\text{ are collinear}}`,
            reason: 'Parallel segments joined at a common point must lie on one straight line.',
            caption: `Parallel vectors meeting at B prove {proven:A, B, and C are collinear}.`,
          },
        ],
      };
    },
    3,
  ),

  defineBoard(
    {
      id: 'ch19-dot-product',
      chapter: 19,
      sectionCode: '19.4',
      kind: 'example',
      schoolTopicCodes: [],
    },
    v => {
      const m = ch19DotProductModel(v);
      const { ox, oy, scale } = fitOriginScale([[0, 0], m.u, m.w], 30);
      const secondTerm = m.py < 0 ? `− ${Math.abs(m.py)}` : `+ ${m.py}`;
      const angleSentence = m.angleKind === 'acute'
        ? `Because ${fmtNum(m.dot)} > 0, the angle is acute (less than 90°).`
        : (m.angleKind === 'right'
          ? 'Because u · v = 0, the two arrows meet at a 90° right angle.'
          : `Because ${fmtNum(m.dot)} < 0, the angle is obtuse (more than 90°).`);

      return {
        title: `Test the angle between u = ${fmtVec(m.u)} and v = ${fmtVec(m.w)}`,
        prompt: `Compute the dot product {stays:u · v = x₁x₂ + y₁y₂} and read the angle’s type from its sign.`,
        sayBack: 'The dot product u · v = x₁x₂ + y₁y₂ = |u||v| cos θ equals 0 whenever two vectors are perpendicular.',
        renderDiagram(pose) {
          const i = pose.stepIndex;
          const banner = i === 0
            ? `MULTIPLY PAIRS: (${fmtNum(m.u[0])}×${fmtNum(m.w[0])}) AND (${fmtNum(m.u[1])}×${fmtNum(m.w[1])})`
            : (i === 1
              ? `DOT PRODUCT: u · v = ${fmtNum(m.px)} ${secondTerm} = ${fmtNum(m.dot)}`
              : (i === 2
                ? `PREDICT ANGLE TYPE WHEN u · v = ${fmtNum(m.dot)}`
                : `u · v = ${fmtNum(m.dot)} → ANGLE IS ${m.angleKind.toUpperCase()} (${m.angleTag})`));
          return drawVectorMatrix({
            banner,
            ox,
            oy,
            scale,
            dotAngle: {
              a: m.u,
              b: m.w,
              role: i === 3 ? 'proven' : 'stays',
              label: i === 3 ? m.angleTag : 'θ',
            },
            vectors: [
              { from: [0, 0], to: m.u, role: 'given', label: `u = ${fmtVec(m.u)}`, dx: 10, dy: -8 },
              { from: [0, 0], to: m.w, role: 'moves', label: `v = ${fmtVec(m.w)}`, dx: 10, dy: 14 },
            ],
          }, pose);
        },
        steps: [
          {
            id: 'dp1',
            label: 'Multiply matching x and y components',
            math: `x_1 x_2 = ${fmtNum(m.u[0])} × ${fmtNum(m.w[0])} = {given:${fmtNum(m.px)}},   y_1 y_2 = ${fmtNum(m.u[1])} × (${fmtNum(m.w[1])}) = {moves:${fmtNum(m.py)}}`,
            reason: 'Pair x with x and y with y before combining them.',
            caption: `Component products are {given:${fmtNum(m.px)}} and {moves:${fmtNum(m.py)}}.`,
          },
          {
            id: 'dp2',
            label: 'Add the products for u · v',
            math: `u · v = ${fmtNum(m.px)} ${secondTerm} = {stays:${fmtNum(m.dot)}}`,
            reason: 'The dot product collapses two vectors into one signed number.',
            caption: `Adding the products gives {stays:u · v = ${fmtNum(m.dot)}}.`,
          },
          {
            id: 'dp_gate',
            kind: 'predict-gate',
            label: 'Predict the angle from the sign of u · v',
            math: `u · v = ${fmtNum(m.dot)} -> θ \\text{ is ?}`,
            reason: 'Remember u · v = |u||v| cos θ, so its sign matches cos θ.',
            caption: `With u · v = ${fmtNum(m.dot)}, is the angle between u and v acute, right, or obtuse?`,
            predict: {
              prompt: `Since u · v = ${fmtNum(m.dot)}, what kind of angle sits between u and v?`,
              choices: [
                {
                  id: 'acute',
                  label: 'Acute (< 90°)',
                  role: 'given',
                  isCorrect: m.angleKind === 'acute',
                  feedback: m.angleKind === 'acute'
                    ? `Right. A positive dot product (${fmtNum(m.dot)} > 0) means cos θ > 0, so θ < 90°.`
                    : 'Acute angles have positive dot products (u · v > 0).',
                },
                {
                  id: 'right',
                  label: 'Right angle (90°)',
                  role: 'proven',
                  isCorrect: m.angleKind === 'right',
                  feedback: m.angleKind === 'right'
                    ? 'Right. Zero dot product means cos θ = 0, so the vectors are perpendicular.'
                    : 'A 90° right angle happens only when u · v = 0.',
                },
                {
                  id: 'obtuse',
                  label: 'Obtuse (> 90°)',
                  role: 'moves',
                  isCorrect: m.angleKind === 'obtuse',
                  feedback: m.angleKind === 'obtuse'
                    ? `Right. A negative dot product (${fmtNum(m.dot)} < 0) means cos θ < 0, so θ > 90°.`
                    : 'Obtuse angles have negative dot products (u · v < 0).',
                },
              ],
            },
          },
          {
            id: 'dp3',
            label: 'Read the angle verdict',
            kind: 'answer',
            math: `u · v = {proven:${fmtNum(m.dot)}} -> {proven:${m.angleKind} (${m.angleTag})}`,
            reason: angleSentence,
            caption: angleSentence,
          },
        ],
      };
    },
    3,
  ),
];
