// Chapter 17 worked-example & misconception micro-boards (Slopes of Curves).
import { drawAreaBox, drawCoordGraph } from '@saxster/atlas/board_diagrams.js';
import { defineBoard } from './factory.js';
import {
  ch17Model,
  ch17InstantSpeedModel,
  ch17PowerRuleModel,
  ch17TurningPointModel,
} from '../models/vol5.js';

function clipSegmentToBox(x0, y0, slope, xMin, xMax, yMin, yMax) {
  let xa = xMin;
  let xb = xMax;
  let ya = y0 + slope * (xa - x0);
  let yb = y0 + slope * (xb - x0);
  if (Math.abs(slope) > 1e-6) {
    if (ya < yMin) { xa = x0 + (yMin - y0) / slope; ya = yMin; }
    if (ya > yMax) { xa = x0 + (yMax - y0) / slope; ya = yMax; }
    if (yb < yMin) { xb = x0 + (yMin - y0) / slope; yb = yMin; }
    if (yb > yMax) { xb = x0 + (yMax - y0) / slope; yb = yMax; }
  }
  return [[Number(xa.toFixed(2)), Number(ya.toFixed(2))], [Number(xb.toFixed(2)), Number(yb.toFixed(2))]];
}

export const CH17_BOARDS = [
  defineBoard(
    {
      id: 'ch17-secant-slope',
      chapter: 17,
      sectionCode: '17.1',
      kind: 'example',
      schoolTopicCodes: [],
    },
    v => {
      const m = ch17Model(v);
      const xMax = m.x + 1.5;
      const yMax = Math.ceil(((m.x + 1) ** 2 + 2) / 2) * 2;
      const curvePts = Array.from({ length: 28 }, (_, k) => {
        const px = (k / 27) * (m.x + 1.25);
        return [Number(px.toFixed(2)), Number((px * px).toFixed(2))];
      });
      const xTicks = Array.from({ length: m.x + 2 }, (_, k) => k);
      const yTicks = [0, m.y, (m.x + 1) ** 2];

      return {
        title: `Find the slope of y = x² right at x = ${m.x}`,
        prompt: `Slide a second point {moves:Δx} closer to {given:x = ${m.x}} and watch the chord slope settle.`,
        sayBack: 'A curve’s slope at one point is the number the two-point chord slope settles toward as the gap shrinks.',
        renderDiagram(pose) {
          const i = pose.stepIndex;
          const dx = i === 0 ? 1.0 : (i === 1 ? 0.5 : 0.1);
          const x2 = Number((m.x + dx).toFixed(1));
          const y2 = Number((x2 * x2).toFixed(2));
          const sl = i === 3 ? m.exactSlope : Number(((y2 - m.y) / dx).toFixed(1));
          const seg = clipSegmentToBox(m.x, m.y, sl, Math.max(0, m.x - 1.6), xMax - 0.15, 0, yMax);
          const banner = i < 2
            ? `GAP Δx = ${dx} → CHORD SLOPE = ${sl.toFixed(1)}`
            : (i === 2
              ? `GAP Δx = 0.1 → CHORD SLOPE = ${sl.toFixed(1)} (PREDICT Δx → 0)`
              : `GAP → 0: SLOPE SETTLES AT 2(${m.x}) = ${m.exactSlope}`);
          return drawCoordGraph({
            banner,
            xMin: 0,
            xMax,
            yMin: 0,
            yMax,
            xTicks,
            yTicks,
            curves: [
              { points: curvePts, role: 'given' },
              { points: seg, role: i === 3 ? 'proven' : 'moves', dashed: i < 3 },
            ],
            points: [
              { x: m.x, y: m.y, role: 'given', label: `(${m.x}, ${m.y})` },
              ...(i < 3 ? [{ x: x2, y: y2, role: 'moves', label: `Δx=${dx}` }] : []),
            ],
          }, pose);
        },
        steps: [
          {
            id: 'c17a',
            label: 'Start with gap Δx = 1',
            math: `\\frac{${m.x + 1}^2 − ${m.x}^2}{1} = \\frac{${(m.x + 1) ** 2 - m.y}}{1} = {moves:${m.slopes[0].slope}}`,
            reason: `Between x = ${m.x} and x = ${m.x + 1}, the chord climbs ${(m.x + 1) ** 2 - m.y} units across 1.`,
            caption: `With gap Δx = 1, the chord slope is {moves:${m.slopes[0].slope}}.`,
          },
          {
            id: 'c17b',
            label: 'Shrink the gap to 0.5, then 0.1',
            math: `Δx = 0.5 -> {stays:${m.slopes[1].slope}},   Δx = 0.1 -> {stays:${m.slopes[2].slope.toFixed(1)}}`,
            reason: `Each step simplifies to ${m.exactSlope} + Δx, closing in on ${m.exactSlope}.`,
            caption: `Slopes shrink cleanly: ${m.slopes[0].slope} → ${m.slopes[1].slope} → ${m.slopes[2].slope.toFixed(1)}.`,
          },
          {
            id: 'c17p',
            kind: 'predict-gate',
            label: 'Predict the settled slope as Δx shrinks to 0',
            math: `${m.exactSlope} + Δx -> ?`,
            reason: 'Watch what happens to the extra Δx term as the gap vanishes.',
            caption: `The slopes went ${m.slopes[0].slope}, ${m.slopes[1].slope}, ${m.slopes[2].slope.toFixed(1)}. Predict the limit.`,
            predict: {
              prompt: `As the gap Δx shrinks toward 0, what slope does ${m.exactSlope} + Δx settle at?`,
              choices: [
                {
                  id: 'exact',
                  label: `${m.exactSlope}`,
                  role: 'proven',
                  isCorrect: true,
                  feedback: `Right. As Δx vanishes, ${m.exactSlope} + Δx settles at ${m.exactSlope}.`,
                },
                {
                  id: 'sec1',
                  label: `${m.slopes[0].slope}`,
                  role: 'moves',
                  isCorrect: false,
                  feedback: `${m.slopes[0].slope} keeps the wide gap Δx = 1 instead of shrinking it to 0.`,
                },
                {
                  id: 'half',
                  label: `${m.x}`,
                  role: 'stays',
                  isCorrect: false,
                  feedback: `${m.x} misses the factor of 2 in 2x; compare with ${m.slopes[2].slope.toFixed(1)}.`,
                },
              ],
            },
          },
          {
            id: 'c17c',
            label: `Read the settled slope at x = ${m.x}`,
            kind: 'answer',
            math: `\\text{Slope of } x^2 \\text{ at } x = ${m.x} \\text{ is } 2(${m.x}) = {proven:${m.exactSlope}}`,
            reason: `As Δx shrinks toward zero, ${m.exactSlope} + Δx settles cleanly at ${m.exactSlope}.`,
            caption: `The tangent slope at x = ${m.x} settles at {proven:${m.exactSlope}}.`,
          },
        ],
      };
    },
    3,
  ),

  defineBoard(
    {
      id: 'ch17-instant-speed',
      chapter: 17,
      sectionCode: '17.2',
      kind: 'example',
      schoolTopicCodes: [],
    },
    v => {
      const m = ch17InstantSpeedModel(v);
      const yMax = Math.ceil((m.samples[2].dist + 6) / 5) * 5;
      const curvePts = Array.from({ length: 28 }, (_, k) => {
        const t = (k / 27) * 3.2;
        return [Number(t.toFixed(2)), Number((m.k * t * t).toFixed(2))];
      });
      const tanSeg = clipSegmentToBox(m.focusT, m.focusDist, m.focusSpeed, 0.2, 3.3, 0, yMax);

      return {
        title: `Find a falling stone’s instant speed for y = ${m.k}t²`,
        prompt: `Differentiate {given:y = ${m.k}t²} to get {moves:dy/dt = ${m.derivCoeff}t}, then read speed at each second.`,
        sayBack: 'The derivative dy/dx gives the instantaneous rate of change, the slope of the tangent line at x.',
        renderDiagram(pose) {
          const i = pose.stepIndex;
          const banner = i === 0
            ? `DISTANCE FALLEN: y = ${m.k}t² METRES`
            : (i === 1
              ? `INSTANT SPEED FORMULA: dy/dt = ${m.derivCoeff}t m/s`
              : `AT t = ${m.focusT} s, TANGENT SLOPE = ${m.focusSpeed} m/s`);
          return drawCoordGraph({
            banner,
            xMin: 0,
            xMax: 3.4,
            yMin: 0,
            yMax,
            xTicks: [0, 1, 2, 3],
            yTicks: [0, m.samples[1].dist, m.samples[2].dist],
            curves: [
              { points: curvePts, role: 'given' },
              ...(i >= 1 ? [{ points: tanSeg, role: i === 2 ? 'proven' : 'moves', dashed: i === 1 }] : []),
            ],
            points: i === 0
              ? m.samples.map(s => ({ x: s.t, y: s.dist, role: 'given', label: `(${s.t}, ${s.dist})`, dx: -38, dy: -8 }))
              : [{ x: m.focusT, y: m.focusDist, role: i === 2 ? 'proven' : 'moves', label: `${m.focusSpeed} m/s`, dx: -56, dy: -10 }],
          }, pose);
        },
        steps: [
          {
            id: 'is1',
            label: 'Track distance fallen at t = 1, 2, 3 s',
            math: `y = {given:${m.k}t^2} -> ${m.samples.map(s => `${s.dist} \\text{ m}`).join(',   ')}`,
            reason: 'The stone covers more metres each second because gravity speeds it up.',
            caption: `From y = {given:${m.k}t²}, distances grow fast: ${m.samples.map(s => `${s.dist} m`).join(', ')}.`,
          },
          {
            id: 'is2',
            label: 'Take the derivative for instant speed',
            math: `\\frac{dy}{dt} = ${m.k}(2t) = {moves:${m.derivCoeff}t}`,
            reason: 'Because t² has slope 2t, multiplying by the constant scales the slope too.',
            caption: `The derivative gives instant speed at any second: {moves:dy/dt = ${m.derivCoeff}t}.`,
          },
          {
            id: 'is3',
            label: 'Plug in t = 1, 2, and 3 seconds',
            kind: 'answer',
            math: `t = 1, 2, 3 -> {proven:${m.samples.map(s => `${s.speed}`).join(', ')} \\text{ m/s}}`,
            reason: `Each second adds ${m.derivCoeff} m/s, matching the tangent slope on the graph.`,
            caption: `The stone falls at {proven:${m.samples[0].speed}}, {proven:${m.samples[1].speed}}, and {proven:${m.samples[2].speed} m/s}.`,
          },
        ],
      };
    },
    3,
  ),

  defineBoard(
    {
      id: 'ch17-zero-trap',
      chapter: 17,
      sectionCode: '17.2',
      kind: 'mistake',
      schoolTopicCodes: [],
    },
    v => {
      const m = ch17Model(v);
      const xMax = m.x + 1.5;
      const yMax = Math.ceil(((m.x + 1) ** 2 + 2) / 2) * 2;
      const curvePts = Array.from({ length: 28 }, (_, k) => {
        const px = (k / 27) * (m.x + 1.25);
        return [Number(px.toFixed(2)), Number((px * px).toFixed(2))];
      });
      const tanSeg = clipSegmentToBox(m.x, m.y, m.exactSlope, Math.max(0, m.x - 1.6), xMax - 0.15, 0, yMax);

      return {
        title: 'Why you cancel Δx before letting Δx reach 0',
        sayBack: `Plugging Δx = 0 too early gives 0/0; simplify ${m.exactSlope} + Δx first, then let Δx vanish.`,
        renderDiagram(pose) {
          const i = pose.stepIndex;
          return drawCoordGraph({
            banner: i === 0
              ? 'PLUG Δx = 0 TOO EARLY → 0 / 0 (STUCK)'
              : `CANCEL Δx FIRST → (${m.exactSlope}Δx + Δx²)/Δx = ${m.exactSlope} + Δx → ${m.exactSlope} ✓`,
            xMin: 0,
            xMax,
            yMin: 0,
            yMax,
            xTicks: Array.from({ length: m.x + 2 }, (_, k) => k),
            yTicks: [0, m.y, (m.x + 1) ** 2],
            curves: [
              { points: curvePts, role: 'given' },
              { points: tanSeg, role: i === 0 ? 'moves' : 'proven', dashed: i === 0 },
            ],
            points: [
              { x: m.x, y: m.y, role: i === 0 ? 'moves' : 'proven', label: i === 0 ? '0/0?' : `slope = ${m.exactSlope} ✓` },
            ],
          }, pose);
        },
        steps: [
          {
            id: 'zt1',
            label: 'Putting Δx = 0 first gives 0 ÷ 0',
            kind: 'mistake',
            math: `\\frac{${m.x}^2 − ${m.x}^2}{0} = \\frac{{moves:0}}{{moves:0}}`,
            reason: 'Dividing zero by zero has no answer.',
            caption: 'Setting Δx = 0 immediately traps you at {moves:0 / 0}.',
          },
          {
            id: 'zt2',
            label: 'Divide out Δx while it is still non-zero',
            kind: 'answer',
            math: `\\frac{${m.exactSlope}Δx + Δx^2}{Δx} = {proven:${m.exactSlope} + Δx} -> {proven:${m.exactSlope}}`,
            reason: `Now letting Δx shrink to 0 cleanly leaves ${m.exactSlope}.`,
            caption: `Simplify to {proven:${m.exactSlope} + Δx} first; as Δx vanishes, {proven:${m.exactSlope}} remains.`,
          },
        ],
      };
    },
    3,
  ),

  defineBoard(
    {
      id: 'ch17-power-rule',
      chapter: 17,
      sectionCode: '17.3',
      kind: 'example',
      schoolTopicCodes: [],
    },
    v => {
      const m = ch17PowerRuleModel(v);
      return {
        title: `Differentiate x^${m.powerN} and ${m.a}x² + ${m.b}x − ${m.cAbs} with the power rule`,
        prompt: 'Grow a square by {moves:Δx} to see {stays:2x Δx}, then apply the power rule term by term.',
        sayBack: 'The power rule differentiates xⁿ to n xⁿ⁻¹, and a constant term differentiates to 0.',
        renderDiagram(pose) {
          const i = pose.stepIndex;
          const banner = i === 0
            ? 'GROWING A SQUARE ADDS TWO x·Δx STRIPS + TINY (Δx)²'
            : (i === 1
              ? `POWER RULE: x^${m.powerN} → ${m.powerN}x^${m.powerMinus1} (DROP POWER BY 1)`
              : `TERM BY TERM: ${m.a}x² + ${m.b}x − ${m.cAbs} → ${m.d1}x + ${m.d2}`);
          return drawAreaBox({
            banner,
            cols: [
              { label: 'x', weight: 2.6, role: 'given' },
              { label: '+Δx', weight: 0.75, role: 'moves' },
            ],
            rows: [
              { label: 'x', weight: 2.6, role: 'given' },
              { label: '+Δx', weight: 0.75, role: 'moves' },
            ],
            cells: [
              { label: 'x²', role: 'given', active: i === 0 },
              { label: 'x·Δx', role: i === 2 ? 'proven' : 'moves', active: i >= 1, animate: i === 0 },
              { label: 'x·Δx', role: i === 2 ? 'proven' : 'moves', active: i >= 1, animate: i === 0 },
              { label: '(Δx)²', role: 'stays', crossed: i >= 1, dashed: true },
            ],
          }, pose);
        },
        steps: [
          {
            id: 'pr1',
            label: 'See two strips on a growing square',
            math: `(x + Δx)^2 − x^2 = {moves:2x} Δx + (Δx)^2 -> \\frac{d}{dx}(x^2) = {stays:2x}`,
            reason: 'The tiny (Δx)² corner vanishes when divided by Δx, leaving two strips of length x.',
            caption: 'Two long {moves:x·Δx} strips explain why x² differentiates to {stays:2x}.',
          },
          {
            id: 'pr2',
            label: `Apply the power rule to x^${m.powerN}`,
            math: `\\frac{d}{dx}(x^${m.powerN}) = {proven:${m.powerN}x^${m.powerMinus1}}`,
            reason: `Multiply by the old power ${m.powerN}, then subtract 1 from the exponent.`,
            caption: `For x^${m.powerN}, bring down ${m.powerN} and lower the power to get {proven:${m.powerN}x^${m.powerMinus1}}.`,
          },
          {
            id: 'pr3',
            label: 'Differentiate the polynomial term by term',
            kind: 'answer',
            math: `\\frac{d}{dx}(${m.a}x^2 + ${m.b}x − ${m.cAbs}) = ${m.a}(2x) + ${m.b}(1) − 0 = {proven:${m.d1}x + ${m.d2}}`,
            reason: `The constant −${m.cAbs} never changes with x, so its rate of change is 0.`,
            caption: `Each term gives {proven:${m.d1}x + ${m.d2}}, and the constant −${m.cAbs} drops to 0.`,
          },
        ],
      };
    },
    3,
  ),

  defineBoard(
    {
      id: 'ch17-turning-point',
      chapter: 17,
      sectionCode: '17.4',
      kind: 'example',
      schoolTopicCodes: [],
    },
    v => {
      const m = ch17TurningPointModel(v);
      const yMax = Math.ceil((m.hPeak + 5) / 5) * 5;
      const curvePts = Array.from({ length: 32 }, (_, k) => {
        const t = (k / 31) * m.tLand;
        const h = m.v0 * t - m.a * t * t;
        return [Number(t.toFixed(2)), Number(h.toFixed(2))];
      });
      const hAt1 = m.v0 - m.a;
      const climbSeg = clipSegmentToBox(1, hAt1, m.slopeAt1, 0.2, m.tPeak + 0.3, 0, yMax);
      const flatSeg = [[Math.max(0.2, m.tPeak - 1.1), m.hPeak], [Math.min(m.tLand - 0.2, m.tPeak + 1.1), m.hPeak]];

      return {
        title: `Find the peak of h(t) = ${m.v0}t − ${m.a}t²`,
        prompt: `Differentiate {given:h(t) = ${m.v0}t − ${m.a}t²} and find where the tangent turns {proven:flat}.`,
        sayBack: 'At a stationary point the tangent line is horizontal (dy/dx = 0), marking a smooth peak or trough.',
        renderDiagram(pose) {
          const i = pose.stepIndex;
          const banner = i === 0
            ? `CLIMB RATE: dh/dt = ${m.v0} − ${m.twoA}t`
            : (i === 1
              ? 'PREDICT: WHAT IS dh/dt AT THE VERY TOP?'
              : (i === 2
                ? `SET dh/dt = 0 → ${m.v0} − ${m.twoA}t = 0 → t = ${m.tPeak} s`
                : `PEAK AT (${m.tPeak}, ${m.hPeak}): FLAT TANGENT dh/dt = 0`));
          return drawCoordGraph({
            banner,
            xMin: 0,
            xMax: m.tLand + 0.4,
            yMin: 0,
            yMax,
            xTicks: Array.from({ length: m.tLand + 1 }, (_, k) => k),
            yTicks: [0, Math.round(m.hPeak / 2), m.hPeak],
            curves: [
              { points: curvePts, role: 'given' },
              ...(i <= 1 ? [{ points: climbSeg, role: 'moves', dashed: true }] : []),
              ...(i >= 2 ? [{ points: flatSeg, role: 'proven' }] : []),
            ],
            points: i <= 1
              ? [
                  { x: 1, y: hAt1, role: 'moves', label: `slope ${m.slopeAt1}` },
                  { x: m.tPeak, y: m.hPeak, role: 'stays', label: 'Peak (?)' },
                ]
              : [
                  { x: m.tPeak, y: m.hPeak, role: 'proven', label: `(${m.tPeak}, ${m.hPeak})`, dx: 10, dy: -10 },
                ],
          }, pose);
        },
        steps: [
          {
            id: 'tp1',
            label: 'Differentiate height to get vertical speed',
            math: `\\frac{dh}{dt} = {moves:${m.v0} − ${m.twoA}t}`,
            reason: 'The derivative tracks how fast the ball is rising at any second t.',
            caption: `The vertical speed is {moves:dh/dt = ${m.v0} − ${m.twoA}t} m/s.`,
          },
          {
            id: 'tp_gate',
            kind: 'predict-gate',
            label: 'Predict the slope at the highest point',
            math: `\\text{At the peak, } \\frac{dh}{dt} = ?`,
            reason: 'Think about the ball for the instant between rising and falling.',
            caption: 'At the exact top of the flight, what must the tangent slope dh/dt be?',
            predict: {
              prompt: 'At the peak of the ball’s flight, what does the derivative dh/dt equal?',
              choices: [
                {
                  id: 'zero',
                  label: '0',
                  role: 'proven',
                  isCorrect: true,
                  feedback: 'Right. For one instant the ball stops rising before falling, so the tangent is flat.',
                },
                {
                  id: 'v0',
                  label: `${m.v0}`,
                  role: 'moves',
                  isCorrect: false,
                  feedback: `${m.v0} m/s is the launch speed at t = 0, when the ball climbs fastest.`,
                },
                {
                  id: 'neg',
                  label: `−${m.twoA}`,
                  role: 'stays',
                  isCorrect: false,
                  feedback: `−${m.twoA} is how much speed drops every second, not the speed at the peak.`,
                },
              ],
            },
          },
          {
            id: 'tp2',
            label: 'Solve dh/dt = 0 for the peak time',
            math: `${m.v0} − ${m.twoA}t = 0 -> {stays:t = ${m.tPeak} \\text{ s}}`,
            reason: `Divide ${m.v0} by ${m.twoA} to find when upward speed hits zero.`,
            caption: `Setting ${m.v0} − ${m.twoA}t = 0 gives the peak time {stays:t = ${m.tPeak} s}.`,
          },
          {
            id: 'tp3',
            label: `Plug t = ${m.tPeak} back into h(t)`,
            kind: 'answer',
            math: `h(${m.tPeak}) = ${m.v0}(${m.tPeak}) − ${m.a}(${m.tPeak * m.tPeak}) = {proven:${m.hPeak} \\text{ m}}`,
            reason: 'Substitute the stationary time into the height formula to read peak height.',
            caption: `The ball reaches its peak height of {proven:${m.hPeak} metres} at t = ${m.tPeak} s.`,
          },
        ],
      };
    },
    3,
  ),
];
