// Chapter 18 worked-example & misconception micro-boards (Areas Under Curves).
import { drawCoordGraph, fmtNum } from '@saxster/atlas/board_diagrams.js';
import { defineBoard } from './factory.js';
import { ch18Model, ch18DefiniteModel, ch18FtcModel } from '../models/vol5.js';

export const CH18_BOARDS = [
  defineBoard(
    {
      id: 'ch18-riemann-area',
      chapter: 18,
      sectionCode: '18.1',
      kind: 'example',
      schoolTopicCodes: [],
    },
    v => {
      const m = ch18Model(v);
      const dx4 = m.xEnd / 4;
      const dx8 = m.xEnd / 8;
      const stripTerms = Array.from({ length: 4 }, (_, k) => `${fmtNum(dx4)}×${fmtNum((k + 0.5) * dx4)}`).join(' + ');
      const xTicks = Array.from({ length: m.xEnd + 1 }, (_, k) => k);
      const yTicks = [0, m.xEnd / 2, m.xEnd];

      return {
        title: `Find the area under y = t from 0 to ${m.xEnd}`,
        prompt: `Pack thinner {given:midpoint strips} under the line and match {proven:½ × ${m.xEnd}² = ${m.exactArea}}.`,
        sayBack: 'The area under y = t from 0 to x is a triangle of area ½x², whose slope right back is x.',
        renderDiagram(pose) {
          const i = pose.stepIndex;
          const n = i === 0 ? 4 : 8;
          const dx = m.xEnd / n;
          const rects = Array.from({ length: n }, (_, k) => ({
            x0: Number((k * dx).toFixed(2)),
            x1: Number(((k + 1) * dx).toFixed(2)),
            y: Number(((k + 0.5) * dx).toFixed(2)),
            role: i === 2 ? 'proven' : 'given',
            animate: i === 0,
          }));
          return drawCoordGraph({
            banner: i === 0
              ? `4 MIDPOINT STRIPS → AREA = ${m.mid4}`
              : (i === 1
                ? `8 THINNER STRIPS → AREA = ${m.mid8}`
                : `EXACT TRIANGLE AREA = ½ × ${m.xEnd} × ${m.xEnd} = ${m.exactArea}`),
            xMin: 0,
            xMax: m.xEnd + 0.5,
            yMin: 0,
            yMax: m.xEnd + 0.5,
            xTicks,
            yTicks,
            rects,
            curves: [{ points: [[0, 0], [m.xEnd + 0.2, m.xEnd + 0.2]], role: 'moves' }],
          }, pose);
        },
        steps: [
          {
            id: 'ar1',
            label: `Slice 0 to ${m.xEnd} into 4 midpoint strips`,
            math: `${stripTerms} = {given:${m.mid4}}`,
            reason: 'Each strip’s extra corner above the line cancels its missing corner below.',
            caption: `Adding 4 midpoint strips already gives {given:${m.mid4}}.`,
          },
          {
            id: 'ar2',
            label: 'Make the strips twice as thin (8 strips)',
            math: `\\text{8 strips of width } ${fmtNum(dx8)} -> {given:${m.mid8}}`,
            reason: 'Thinner strips hug the diagonal line even tighter.',
            caption: `Eight thinner strips hug the line and still sum to {given:${m.mid8}}.`,
          },
          {
            id: 'ar3',
            label: 'Match the triangle formula ½x²',
            kind: 'answer',
            math: `\\text{Area}(0..${m.xEnd}) = \\frac{1}{2} × ${m.xEnd}^2 = {proven:${m.exactArea}}`,
            reason: 'Notice the reverse link: the slope of ½x² is x, the line we started with.',
            caption: `Area under y = t from 0 to ${m.xEnd} is {proven:½ × ${m.xEnd}² = ${m.exactArea}}.`,
          },
        ],
      };
    },
    3,
  ),

  defineBoard(
    {
      id: 'ch18-definite-integral',
      chapter: 18,
      sectionCode: '18.2',
      kind: 'example',
      schoolTopicCodes: [],
    },
    v => {
      const m = ch18DefiniteModel(v);
      const yMax = m.height + 2;
      const xTicks = Array.from({ length: m.b + 1 }, (_, k) => k);
      const yTicks = [0, Math.round(m.height / 2), m.height];

      return {
        title: `Find the definite integral of y = ${m.m}x from 0 to ${m.b}`,
        prompt: `Let {given:Riemann strips} under y = ${m.m}x become thinner until they fill the exact {proven:triangle}.`,
        sayBack: 'The definite integral ∫ₐᵇ f(x) dx is the exact limit of the Riemann sum and measures signed area.',
        renderDiagram(pose) {
          const i = pose.stepIndex;
          const n = i === 0 ? m.nCoarse : (i === 1 ? m.nFine : m.nFine * 2);
          const dx = m.b / n;
          const rects = Array.from({ length: n }, (_, k) => ({
            x0: Number((k * dx).toFixed(2)),
            x1: Number(((k + 1) * dx).toFixed(2)),
            y: Number((m.m * (k + 0.5) * dx).toFixed(2)),
            role: i === 2 ? 'proven' : 'given',
            animate: i === 0,
          }));
          return drawCoordGraph({
            banner: i === 0
              ? `${m.nCoarse} MIDPOINT STRIPS UNDER y = ${m.m}x → SUM = ${m.midCoarse}`
              : (i === 1
                ? `${m.nFine} THINNER STRIPS → BASE ${m.b}, HEIGHT ${m.height}`
                : `EXACT INTEGRAL = ½ × ${m.b} × ${m.height} = ${m.exactArea}`),
            xMin: 0,
            xMax: m.b + 0.6,
            yMin: 0,
            yMax,
            xTicks,
            yTicks,
            rects,
            curves: [{ points: [[0, 0], [m.b + 0.3, m.m * (m.b + 0.3)]], role: 'moves' }],
            points: [{ x: m.b, y: m.height, role: 'moves', label: `(${m.b}, ${m.height})`, dx: -44, dy: -8 }],
          }, pose);
        },
        steps: [
          {
            id: 'di1',
            label: `Pack ${m.nCoarse} midpoint strips from 0 to ${m.b}`,
            math: `\\text{Sum of ${m.nCoarse} strips under } y = ${m.m}x -> {given:${m.midCoarse}}`,
            reason: 'Each rectangle has width 1 and height at the midpoint of its slice.',
            caption: `The first ${m.nCoarse} midpoint strips already add up to {given:${m.midCoarse}}.`,
          },
          {
            id: 'di2',
            label: 'Read the triangle’s base and height as strips narrow',
            math: `\\text{Base} = {given:${m.b}},   \\text{Height} = ${m.m}(${m.b}) = {moves:${m.height}}`,
            reason: `At x = ${m.b}, the line reaches height ${m.height}, bounding a right triangle.`,
            caption: `As strips get thinner, they fill a triangle of base {given:${m.b}} and height {moves:${m.height}}.`,
          },
          {
            id: 'di3',
            label: 'Compute the exact definite integral',
            kind: 'answer',
            math: `∫_0^${m.b} ${m.m}x \\text{ } dx = \\frac{1}{2} × ${m.b} × ${m.height} = {proven:${m.exactArea}}`,
            reason: 'Half times base times height gives the exact limit of the Riemann sums.',
            caption: `The definite integral from 0 to ${m.b} is {proven:${m.exactArea}}.`,
          },
        ],
      };
    },
    3,
  ),

  defineBoard(
    {
      id: 'ch18-signed-area-trap',
      chapter: 18,
      sectionCode: '18.2',
      kind: 'mistake',
      schoolTopicCodes: [],
    },
    v => {
      const m = ch18Model(v);
      const lineExpr = m.signedSlope === 1 ? `x − ${m.signedIntercept}` : `${m.signedSlope}x − ${m.signedIntercept}`;
      const stripW = m.signedEnd / 4;
      const rects = Array.from({ length: 4 }, (_, k) => {
        const x0 = Number((k * stripW).toFixed(2));
        const x1 = Number(((k + 1) * stripW).toFixed(2));
        const xm = (x0 + x1) / 2;
        const y = Number((m.signedSlope * xm - m.signedIntercept).toFixed(2));
        return { x0, x1, y, role: y < 0 ? 'moves' : 'proven' };
      });
      const yPad = m.signedIntercept * 1.2;

      return {
        title: 'Area below the x-axis counts negative in an integral',
        sayBack: 'An integral adds signed area (above minus below); split at the crossing for total painted area.',
        renderDiagram(pose) {
          const i = pose.stepIndex;
          const banner = i === 0
            ? `PREDICT: NET INTEGRAL OF y = ${lineExpr} ON [0, ${m.signedEnd}]?`
            : (i === 1
              ? `NET INTEGRAL: −${m.signedPart} + ${m.signedPart} = 0 (SIGNED CANCEL)`
              : `TOTAL PAINTED AREA: |−${m.signedPart}| + ${m.signedPart} = ${m.unsignedTotal} ✓`);
          return drawCoordGraph({
            banner,
            xMin: 0,
            xMax: m.signedEnd + 0.4,
            yMin: Number((-yPad).toFixed(1)),
            yMax: Number(yPad.toFixed(1)),
            xTicks: [0, m.signedCross, m.signedEnd],
            yTicks: [-m.signedIntercept, 0, m.signedIntercept],
            rects,
            curves: [{ points: [[0, -m.signedIntercept], [m.signedEnd, m.signedIntercept]], role: 'ink' }],
            points: [{ x: m.signedCross, y: 0, role: 'stays', label: `x = ${m.signedCross}`, dx: 6, dy: -10 }],
          }, pose);
        },
        steps: [
          {
            id: 'sa_gate',
            kind: 'predict-gate',
            label: 'Predict the net integral across both triangles',
            math: `∫_0^${m.signedEnd} (${lineExpr}) \\text{ } dx = ?`,
            reason: `Notice one triangle sits below the axis and an equal one sits above.`,
            caption: `The line y = ${lineExpr} crosses at x = ${m.signedCross}. Predict the signed integral.`,
            predict: {
              prompt: `Each triangle has size ${m.signedPart}, one below and one above the axis. What is the signed integral?`,
              choices: [
                {
                  id: 'zero',
                  label: '0',
                  role: 'proven',
                  isCorrect: true,
                  feedback: `Right. Below counts −${m.signedPart} and above counts +${m.signedPart}, so the signed integral is 0.`,
                },
                {
                  id: 'total',
                  label: `${m.unsignedTotal}`,
                  role: 'moves',
                  isCorrect: false,
                  feedback: `${m.unsignedTotal} is the total painted area, not the signed integral.`,
                },
                {
                  id: 'neg',
                  label: `−${m.signedPart}`,
                  role: 'stays',
                  isCorrect: false,
                  feedback: `−${m.signedPart} counts only the left triangle and ignores the positive triangle on the right.`,
                },
              ],
            },
          },
          {
            id: 'sa1',
            label: 'Equal parts below and above cancel to 0',
            kind: 'mistake',
            math: `{moves:−${m.signedPart}} + {proven:+${m.signedPart}} = {stays:0}`,
            reason: 'The integral gives net change (0), not how much paint covers the triangles.',
            caption: `Below counts {moves:−${m.signedPart}} and above counts {proven:+${m.signedPart}}, cancelling to 0.`,
          },
          {
            id: 'sa2',
            label: `Split at x = ${m.signedCross} for total painted area`,
            kind: 'answer',
            math: `|{moves:−${m.signedPart}}| + {proven:${m.signedPart}} = {proven:${m.unsignedTotal}}`,
            reason: 'Flip the sign of any region below the axis when you want total physical area.',
            caption: `Split at x = ${m.signedCross} to add both triangles: ${m.signedPart} + ${m.signedPart} = {proven:${m.unsignedTotal}}.`,
          },
        ],
      };
    },
    3,
  ),

  defineBoard(
    {
      id: 'ch18-ftc-bridge',
      chapter: 18,
      sectionCode: '18.3',
      kind: 'example',
      schoolTopicCodes: [],
    },
    v => {
      const m = ch18FtcModel(v);
      const yMax = Math.ceil((m.maxY + 3) / 3) * 3;
      const curvePts = Array.from({ length: 30 }, (_, k) => {
        const px = (k / 29) * (m.b + 0.35);
        return [Number(px.toFixed(2)), Number((3 * px * px).toFixed(2))];
      });
      const nStrips = 8;
      const dx = (m.b - m.a) / nStrips;
      const rects = Array.from({ length: nStrips }, (_, k) => {
        const x0 = Number((m.a + k * dx).toFixed(2));
        const x1 = Number((m.a + (k + 1) * dx).toFixed(2));
        const xm = (x0 + x1) / 2;
        return { x0, x1, y: Number((3 * xm * xm).toFixed(2)) };
      });
      const xTicks = Array.from({ length: m.b + 1 }, (_, k) => k);
      const yTicks = [0, Math.round(m.maxY / 2), m.maxY];

      return {
        title: `Find ∫ from ${m.a} to ${m.b} of 3x² using F(b) − F(a)`,
        prompt: `Reverse the derivative of {given:3x²} to get {stays:F(x)}, then subtract endpoints for the exact {proven:area}.`,
        sayBack: 'An antiderivative F(x) reverses the derivative, and the fundamental theorem of calculus says ∫ₐᵇ f(x) dx = F(b) − F(a).',
        renderDiagram(pose) {
          const i = pose.stepIndex;
          const banner = i === 0
            ? `AREA UNDER y = 3x² FROM x = ${m.a} TO x = ${m.b}`
            : (i === 1
              ? 'PREDICT: WHICH F(x) DIFFERENTIATES TO 3x²?'
              : (i === 2
                ? `ANTIDERIVATIVE F(x) = x³: F(${m.b}) = ${m.Fb}, F(${m.a}) = ${m.Fa}`
                : `EXACT AREA = F(${m.b}) − F(${m.a}) = ${m.Fb} − ${m.Fa} = ${m.exactArea}`));
          return drawCoordGraph({
            banner,
            xMin: 0,
            xMax: m.b + 0.5,
            yMin: 0,
            yMax,
            xTicks,
            yTicks,
            rects: rects.map(r => ({ ...r, role: i === 3 ? 'proven' : 'given', animate: i === 0 })),
            curves: [{ points: curvePts, role: 'moves' }],
            points: [
              { x: m.a, y: 3 * m.a * m.a, role: 'stays', label: `a=${m.a}`, dx: 6, dy: -8 },
              { x: m.b, y: m.maxY, role: i === 3 ? 'proven' : 'moves', label: `b=${m.b}`, dx: -28, dy: -8 },
            ],
          }, pose);
        },
        steps: [
          {
            id: 'ft1',
            label: `Frame the area under 3x² on [${m.a}, ${m.b}]`,
            math: `\\text{Area} = ∫_${m.a}^${m.b} {given:3x^2} \\text{ } dx`,
            reason: 'Unlike a straight line, this curved boundary is not a single triangle.',
            caption: `We want the exact area under {given:y = 3x²} between x = ${m.a} and x = ${m.b}.`,
          },
          {
            id: 'ft_gate',
            kind: 'predict-gate',
            label: 'Predict an antiderivative of 3x²',
            math: `\\frac{d}{dx} F(x) = 3x^2 -> F(x) = ?`,
            reason: 'Run the power rule backwards: raise the power by 1 and check its derivative.',
            caption: 'Which function F(x) has derivative equal to 3x²?',
            predict: {
              prompt: 'Which function F(x) differentiates back to 3x²?',
              choices: [
                {
                  id: 'cube',
                  label: 'x^3',
                  role: 'proven',
                  isCorrect: true,
                  feedback: 'Right. By the power rule, differentiating x³ gives 3x².',
                },
                {
                  id: 'deriv',
                  label: '6x',
                  role: 'moves',
                  isCorrect: false,
                  feedback: '6x is the derivative of 3x², which moves forward instead of reversing it.',
                },
                {
                  id: 'triple',
                  label: '3x^3',
                  role: 'stays',
                  isCorrect: false,
                  feedback: 'Differentiating 3x³ gives 9x², which is three times too large.',
                },
              ],
            },
          },
          {
            id: 'ft2',
            label: `Evaluate F(x) = x³ at x = ${m.b} and x = ${m.a}`,
            math: `F(${m.b}) = ${m.b}^3 = {stays:${m.Fb}},   F(${m.a}) = ${m.a}^3 = {stays:${m.Fa}}`,
            reason: 'The antiderivative tracks cumulative area from zero up to each endpoint.',
            caption: `At the two ends, F(${m.b}) = {stays:${m.Fb}} and F(${m.a}) = {stays:${m.Fa}}.`,
          },
          {
            id: 'ft3',
            label: 'Subtract endpoints: F(b) − F(a)',
            kind: 'answer',
            math: `∫_${m.a}^${m.b} 3x^2 \\text{ } dx = ${m.Fb} − ${m.Fa} = {proven:${m.exactArea}}`,
            reason: 'Subtracting lower from upper endpoint removes any area before x = a.',
            caption: `The exact area under 3x² from ${m.a} to ${m.b} is {proven:${m.exactArea}}.`,
          },
        ],
      };
    },
    3,
  ),
];
