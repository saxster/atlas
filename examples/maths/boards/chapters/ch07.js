// Chapter 7 Byrne worked-example & misconception micro-boards (Straight-Line Graphs).
import {
  drawCoordGraph,
  drawProbTree,
} from '@saxster/atlas/board_diagrams.js';
import { defineBoard } from './factory.js';
import {
  ch07Model,
  ch07FunctionMachineModel,
  ch07CoordsGridModel,
  ch07HowSteepModel,
  ch07ParallelLinesModel,
  ch07InverseTrapModel,
  ch07CoordsPerpTrapModel,
} from '../models/vol2.js';

const sNum = n => (n < 0 ? `−${Math.abs(n)}` : String(n));
const signedTerm = n => (n >= 0 ? `+ ${n}` : `− ${Math.abs(n)}`);
const invSignedTerm = n => (n >= 0 ? `− ${n}` : `+ ${Math.abs(n)}`);

export const CH07_BOARDS = [
  // 7.1 Machines that follow a rule (functions & inverses)
  defineBoard({
    id: 'ch07-function-machine',
    chapter: 7,
    sectionCode: '7.1',
    kind: 'example',
    schoolTopicCodes: [],
  }, v => {
    const M = ch07FunctionMachineModel(v);
    const fwdOp = signedTerm(M.b);
    const invOp = invSignedTerm(M.b);
    const exprStr = `${M.a}x ${fwdOp}`;
    return {
      title: `Run f(x) = ${exprStr} forwards and backwards`,
      prompt: `Feed {given:x = ${M.xIn}} through the machine in order, then reverse every step to build {proven:f⁻¹(x)}.`,
      sayBack: 'A function machine follows its steps in order, and its inverse undoes them in reverse order.',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        const nodes = [
          { id: 'in', x: 64, y: 112, w: 66, label: `x = ${M.xIn}`, role: 'given', highlight: i === 0 },
          { id: 'mid', x: 220, y: 112, w: 72, label: `${M.afterMult}`, role: 'stays', highlight: i === 0 },
          { id: 'out', x: 376, y: 112, w: 68, label: `f(${M.xIn}) = ${M.yOut}`, role: 'moves', highlight: i === 0 },
          ...(i >= 1 ? [
            { id: 'rIn', x: 376, y: 204, w: 68, label: `${M.yOut}`, role: 'moves' },
            { id: 'rMid', x: 220, y: 204, w: 72, label: `${M.invAfterShift}`, role: 'stays', highlight: i === 1 },
          ] : []),
          ...(i >= 2 ? [
            { id: 'rOut', x: 64, y: 204, w: 68, label: `${M.invOut}`, role: 'proven', highlight: true },
          ] : []),
        ];
        const edges = [
          { from: 'in', to: 'mid', label: `× ${M.a}`, role: 'given' },
          { from: 'mid', to: 'out', label: fwdOp, role: 'moves' },
          ...(i >= 1 ? [{ from: 'rIn', to: 'rMid', label: invOp, role: 'stays', highlight: i === 1, animate: i === 1, dy: 18 }] : []),
          ...(i >= 2 ? [{ from: 'rMid', to: 'rOut', label: `÷ ${M.a}`, role: 'proven', highlight: true, animate: true, dy: 18 }] : []),
        ];
        return drawProbTree({
          banner: i === 0
            ? `FORWARD: ${M.xIn} → × ${M.a} → ${fwdOp} → ${M.yOut}`
            : (i === 1 ? `REVERSE LAST STEP FIRST: (${M.yOut} ${invOp}) = ${M.invAfterShift}` : `INVERSE f⁻¹(x) = (x ${invOp}) ÷ ${M.a} → f⁻¹(${M.yOut}) = ${M.invOut}`),
          nodes,
          edges,
        }, pose);
      },
      steps: [
        {
          id: 'fm1',
          label: `Evaluate f(${M.xIn}) in forward order`,
          math: `f({given:${M.xIn}}) = ${M.a} × {given:${M.xIn}} ${fwdOp} = ${M.afterMult} ${fwdOp} = {moves:${M.yOut}}`,
          reason: `Multiply by ${M.a} first, then apply ${fwdOp}.`,
          caption: `Feeding {given:${M.xIn}} through f(x) = ${exprStr} outputs {moves:${M.yOut}}.`,
        },
        {
          id: 'fm2',
          label: 'Reverse the steps for the inverse',
          math: `f^{-1}(x) = \\frac{x {stays:${invOp}}}{{given:${M.a}}}`,
          reason: `Undo the last step (${fwdOp}) first with ${invOp}, then undo × ${M.a} by dividing by ${M.a}.`,
          caption: `Reversing the chain builds {stays:f⁻¹(x) = (x ${invOp}) ÷ ${M.a}}.`,
        },
        {
          id: 'fm3',
          label: `Check f⁻¹(${M.yOut}) returns ${M.invOut}`,
          kind: 'answer',
          math: `f^{-1}({moves:${M.yOut}}) = \\frac{${M.yOut} ${invOp}}{${M.a}} = \\frac{${M.invAfterShift}}{${M.a}} = {proven:${M.invOut}}`,
          reason: `Putting the output ${M.yOut} into the inverse brings back the starting input ${M.invOut}.`,
          caption: `Checking f⁻¹(${M.yOut}) gives {proven:${M.invOut}}, matching the original input.`,
        },
      ],
    };
  }, 3),

  // 7.2 Points on a grid
  defineBoard({
    id: 'ch07-coords-grid',
    chapter: 7,
    sectionCode: '7.2',
    kind: 'example',
    schoolTopicCodes: [],
  }, v => {
    const M = ch07CoordsGridModel(v);
    const p1Lbl = `(${sNum(M.x1)}, ${sNum(M.y1)})`;
    const p2Lbl = `(${sNum(M.x2)}, ${sNum(M.y2)})`;
    return {
      title: `Plot ${p1Lbl} and ${p2Lbl} from the origin`,
      prompt: 'Walk {given:across along x} first, then go {moves:up or down along y}.',
      sayBack: 'Coordinates (x, y) say how far across, then how far up.',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        return drawCoordGraph({
          banner: i === 0
            ? `${p1Lbl}: ${M.x1} RIGHT, THEN ${Math.abs(M.y1)} DOWN`
            : (i === 1 ? `${p2Lbl}: ${Math.abs(M.x2)} LEFT, THEN ${M.y2} UP` : 'ALWAYS READ x ACROSS FIRST, THEN y UP OR DOWN'),
          xMin: -5,
          xMax: 5,
          yMin: -4,
          yMax: 4,
          xTicks: [-4, -2, 0, 2, 4],
          yTicks: [-4, -2, 0, 2, 4],
          slopeTri: i === 0
            ? { x1: 0, y1: 0, x2: M.x1, y2: M.y1, runLabel: `+${M.x1} right`, riseLabel: `${sNum(M.y1)}` }
            : (i === 1 ? { x1: 0, y1: 0, x2: M.x2, y2: M.y2, runLabel: `${sNum(M.x2)} left`, riseLabel: `+${M.y2}` } : null),
          points: [
            { x: M.x1, y: M.y1, role: i === 0 ? 'given' : 'proven', label: p1Lbl, dx: -52, dy: 16 },
            ...(i >= 1 ? [{ x: M.x2, y: M.y2, role: i === 1 ? 'moves' : 'proven', label: p2Lbl, dx: 8, dy: -8 }] : []),
          ],
        }, pose);
      },
      steps: [
        {
          id: 'cg1',
          label: `Locate ${p1Lbl}`,
          math: `({given:${sNum(M.x1)}}, {moves:${sNum(M.y1)}})  ->  \\text{${M.x1} right, ${Math.abs(M.y1)} down}`,
          reason: `Positive x = ${M.x1} moves right from (0, 0), and negative y = ${sNum(M.y1)} moves down.`,
          caption: `For {given:${p1Lbl}}, go ${M.x1} right along x, then ${Math.abs(M.y1)} down.`,
        },
        {
          id: 'cg2',
          label: `Locate ${p2Lbl}`,
          math: `({given:${sNum(M.x2)}}, {moves:${sNum(M.y2)}})  ->  \\text{${Math.abs(M.x2)} left, ${M.y2} up}`,
          reason: `Negative x = ${sNum(M.x2)} moves left from (0, 0), and positive y = ${M.y2} moves up.`,
          caption: `For {moves:${p2Lbl}}, go ${Math.abs(M.x2)} left along x, then ${M.y2} up.`,
        },
        {
          id: 'cg3',
          label: 'Lock in the order (x, y)',
          kind: 'answer',
          math: `({given:x}, {moves:y}) = (\\text{across}, \\text{up or down})`,
          reason: 'The x-coordinate always comes first, before the y-coordinate.',
          caption: 'Both points sit on the grid by moving across first, then up or down.',
        },
      ],
    };
  }, 3),

  // 7.3 How steep? (gradient from two points)
  defineBoard({
    id: 'ch07-how-steep',
    chapter: 7,
    sectionCode: '7.3',
    kind: 'example',
    schoolTopicCodes: [],
  }, v => {
    const M = ch07HowSteepModel(v);
    const p1Lbl = `(${sNum(M.x1)}, ${sNum(M.y1)})`;
    const p2Lbl = `(${sNum(M.x2)}, ${sNum(M.y2)})`;
    const yMin = 0;
    const yMax = Math.max(M.y1, M.y2) + 2;
    const xMin = Math.min(M.x1, 0) - 1;
    const xMax = Math.max(M.x2, 0) + 1;
    const yTicks = [0, Math.min(M.y1, M.y2), Math.max(M.y1, M.y2)];
    return {
      title: `Find the gradient between ${p1Lbl} and ${p2Lbl}`,
      prompt: 'Subtract y-values for the {moves:rise} and x-values in the same order for the {stays:run}.',
      sayBack: 'The gradient is the rise divided by the run, and it is negative when the line goes down.',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        return drawCoordGraph({
          banner: i === 0
            ? `RISE = ${M.y2} − ${M.y1} = ${sNum(M.rise)} · RUN = ${M.x2} − (${sNum(M.x1)}) = ${M.run}`
            : `GRADIENT = ${sNum(M.rise)} ÷ ${M.run} = ${sNum(M.gradient)}`,
          xMin,
          xMax,
          yMin,
          yMax,
          xTicks: [M.x1, 0, M.x2],
          yTicks,
          curves: [{ points: [[M.x1, M.y1], [M.x2, M.y2]], role: i === 0 ? 'given' : 'proven' }],
          slopeTri: {
            x1: M.x1,
            y1: M.y1,
            x2: M.x2,
            y2: M.y2,
            runLabel: `run = ${M.run}`,
            riseLabel: `rise = ${sNum(M.rise)}`,
          },
          points: [
            { x: M.x1, y: M.y1, role: 'given', label: p1Lbl, dx: 6, dy: -8 },
            { x: M.x2, y: M.y2, role: 'proven', label: p2Lbl, dx: -56, dy: -8 },
          ],
        }, pose);
      },
      steps: [
        {
          id: 'hs1',
          label: 'Find the change in y (rise)',
          math: `{moves:\\text{rise}} = ${M.y2} − ${M.y1} = {moves:${sNum(M.rise)}}`,
          reason: M.rise >= 0
            ? `Moving from ${p1Lbl} to ${p2Lbl} climbs by ${M.rise} units.`
            : `Moving from ${p1Lbl} to ${p2Lbl} drops by ${Math.abs(M.rise)} units, so rise is negative.`,
          caption: `Subtract the y-values: rise = {moves:${sNum(M.rise)}}.`,
        },
        {
          id: 'hs2',
          label: 'Find the change in x (run)',
          math: `{stays:\\text{run}} = ${M.x2} − (${sNum(M.x1)}) = {stays:${M.run}}`,
          reason: `Subtracting a negative adds: ${M.x2} − (${sNum(M.x1)}) = ${M.x2} + ${Math.abs(M.x1)} = ${M.run}.`,
          caption: `Subtract the x-values in the same order: run = {stays:${M.run}}.`,
        },
        {
          id: 'hs3',
          label: 'Divide rise by run',
          kind: 'answer',
          math: `m = \\frac{{moves:${sNum(M.rise)}}}{{stays:${M.run}}} = {proven:${sNum(M.gradient)}}`,
          reason: M.gradient >= 0
            ? `Every 1 unit across lifts the line by ${M.gradient}.`
            : `Every 1 unit across drops the line by ${Math.abs(M.gradient)}.`,
          caption: `Dividing rise by run gives gradient {proven:${sNum(M.gradient)}}.`,
        },
      ],
    };
  }, 3),

  // 7.4 Gradient & y = mx + c (PRESERVED ID, parameterized 3 variants)
  defineBoard({
    id: 'ch07-gradient',
    chapter: 7,
    sectionCode: '7.4',
    kind: 'example',
    schoolTopicCodes: ['14.2'],
  }, v => {
    const M = ch07Model(v);
    const yEnd = M.pts[3][1];
    const yMax = yEnd + 2;
    const xEnd = Math.min(3.6, (yMax - M.c) / M.m);
    const mStr = M.m === 1 ? '' : String(M.m);
    const eqStr = `y = ${mStr}x + ${M.c}`;
    return {
      title: `Read ${eqStr} from its graph`,
      prompt: 'Measure {moves:rise ÷ run} for the slope, and read where the line crosses {given:x = 0}.',
      sayBack: 'In y = mx + c, m is rise over run and c is where the line crosses the y-axis.',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        return drawCoordGraph({
          banner: i === 0
            ? `CROSSES y-AXIS AT (0, ${M.c}) → c = ${M.c}`
            : `RISE ${M.rise} ÷ RUN ${M.run} = SLOPE ${M.slope} → ${eqStr}`,
          xMin: 0,
          xMax: 4,
          yMin: 0,
          yMax,
          xTicks: [0, 1, 2, 3, 4],
          yTicks: [0, M.c, M.pts[1][1], yEnd],
          curves: [{ points: [[0, M.c], [xEnd, M.m * xEnd + M.c]], role: 'given' }],
          slopeTri: i >= 1
            ? { x1: M.pts[1][0], y1: M.pts[1][1], x2: M.pts[3][0], y2: yEnd, runLabel: `run = ${M.run}`, riseLabel: `rise = ${M.rise}` }
            : null,
          points: [
            { x: 0, y: M.c, role: 'stays', label: `(0, ${M.c})` },
            ...(i >= 1 ? [{ x: M.pts[1][0], y: M.pts[1][1], role: 'given' }, { x: M.pts[3][0], y: yEnd, role: 'proven', label: `(3, ${yEnd})`, dx: -46, dy: -8 }] : []),
          ],
        }, pose);
      },
      steps: [
        {
          id: 'l1',
          label: 'Read the y-intercept c',
          math: `\\text{At } x = 0,  y = {stays:${M.c}}  ->  {stays:c = ${M.c}}`,
          reason: 'Where the line crosses the vertical axis gives the starting height c.',
          caption: `The line crosses the y-axis at {stays:(0, ${M.c})}, so c = ${M.c}.`,
        },
        {
          id: 'l2',
          label: 'Divide rise by run',
          kind: 'answer',
          math: `m = \\frac{{moves:rise}}{{stays:run}} = \\frac{{moves:${M.rise}}}{{stays:${M.run}}} = {proven:${M.slope}}  ->  y = {proven:${M.slope}}x + {stays:${M.c}}`,
          reason: `Going ${M.run} across lifts the line by ${M.rise}, so each step right rises by ${M.slope}.`,
          caption: `Rise ${M.rise} over run ${M.run} gives slope {proven:${M.slope}}, so y = {proven:${M.slope}}x + {stays:${M.c}}.`,
        },
      ],
    };
  }, 3),

  // 7.5 Lines that never meet (parallel lines)
  defineBoard({
    id: 'ch07-parallel-lines',
    chapter: 7,
    sectionCode: '7.5',
    kind: 'example',
    schoolTopicCodes: [],
  }, v => {
    const M = ch07ParallelLinesModel(v);
    const origEq = `y = ${M.m}x ${signedTerm(M.c0)}`;
    const newEq = `y = ${M.m}x ${signedTerm(M.cNew)}`;
    const xEnd = M.px + 1;
    const yMin = Math.min(0, M.c0, M.cNew) - 1;
    const yMax = Math.max(M.m * xEnd + M.c0, M.m * xEnd + M.cNew, M.py) + 2;
    return {
      title: `Find the line parallel to ${origEq} through (${M.px}, ${M.py})`,
      prompt: `Keep the {given:same gradient ${M.m}}, then substitute {moves:(${M.px}, ${M.py})} to find c.`,
      sayBack: 'Parallel lines have the same gradient and cross the y-axis at different places.',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        return drawCoordGraph({
          banner: i === 0
            ? `PARALLEL TO ${origEq} → SAME GRADIENT m = ${M.m}`
            : (i === 1
              ? `PUT IN (${M.px}, ${M.py}): ${M.py} = ${M.mx} + c → c = ${sNum(M.cNew)}`
              : `NEW LINE: ${newEq} (SAME SLOPE, NEW INTERCEPT)`),
          xMin: 0,
          xMax: xEnd,
          yMin,
          yMax,
          xTicks: [0, 1, 2, 3, 4].filter(t => t <= xEnd),
          yTicks: [M.c0, M.cNew, M.py].filter((val, idx, arr) => arr.indexOf(val) === idx).sort((a, b) => a - b),
          curves: [
            { points: [[0, M.c0], [xEnd, M.m * xEnd + M.c0]], role: 'given' },
            ...(i >= 1 ? [{ points: [[0, M.cNew], [xEnd, M.m * xEnd + M.cNew]], role: 'proven', animate: i === 1 }] : []),
          ],
          points: [
            { x: M.px, y: M.py, role: 'moves', label: `(${M.px}, ${M.py})`, dx: -52, dy: -8 },
            ...(i >= 1 ? [{ x: 0, y: M.cNew, role: 'proven', label: `(0, ${sNum(M.cNew)})`, dx: 8, dy: 4 }] : []),
          ],
        }, pose);
      },
      steps: [
        {
          id: 'pl1',
          label: 'Match the gradient m',
          math: `y = {given:${M.m}}x + c`,
          reason: `Parallel lines tilt at the exact same slope, so both have gradient ${M.m}.`,
          caption: `Copy the gradient {given:m = ${M.m}} to write y = {given:${M.m}}x + c.`,
        },
        {
          id: 'pl2',
          label: `Substitute (${M.px}, ${M.py}) to find c`,
          math: `{moves:${M.py}} = {given:${M.m}}({moves:${M.px}}) + c  ->  ${M.py} = ${M.mx} + c  ->  {proven:c = ${sNum(M.cNew)}}`,
          reason: `Because (${M.px}, ${M.py}) lies on the line, its coordinates make the equation true.`,
          caption: `Putting in x = ${M.px} and y = ${M.py} gives {proven:c = ${sNum(M.cNew)}}.`,
        },
        {
          id: 'pl3',
          label: 'Write the parallel line equation',
          kind: 'answer',
          math: `{proven:${newEq}}`,
          reason: `Check (${M.px}, ${M.py}): ${M.m} × ${M.px} ${signedTerm(M.cNew)} = ${M.py}.`,
          caption: `The parallel line through (${M.px}, ${M.py}) is {proven:${newEq}}.`,
        },
      ],
    };
  }, 3),

  // 7.6 Travel graph (PRESERVED ID, parameterized 3 variants)
  defineBoard({
    id: 'ch07-travel-graph',
    chapter: 7,
    sectionCode: '7.6',
    kind: 'example',
    schoolTopicCodes: [],
  }, v => {
    const M = ch07Model(v);
    return {
      title: 'Read speed from a Mumbai train journey graph',
      prompt: 'Steeper slope means faster speed; a {stays:flat section} means the train has stopped.',
      sayBack: 'On a distance-time graph, speed is the slope: distance divided by time.',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        return drawCoordGraph({
          banner: i === 0
            ? `LEG 1: ${M.leg1Dist} km IN ${M.leg1Time} h → ${M.leg1Speed} km/h`
            : (i === 1
              ? `LEG 2 (${M.leg1Time}h–${M.stopEnd}h): FLAT LINE = 0 km/h (STOPPED)`
              : `LEG 3: +${M.leg3Dist} km IN ${M.leg3Time} h → ${M.leg3Speed} km/h (FASTEST)`),
          xMin: 0,
          xMax: M.endTime,
          yMin: 0,
          yMax: M.endDist + 15,
          xTicks: [0, 1, 2, 3, 4, 5],
          yTicks: [0, M.leg1Dist, M.endDist],
          curves: [{ points: [[0, 0], [M.leg1Time, M.leg1Dist], [M.stopEnd, M.leg1Dist], [M.endTime, M.endDist]], role: 'given', animate: i === 0 }],
          slopeTri: i === 2
            ? { x1: M.stopEnd, y1: M.leg1Dist, x2: M.endTime, y2: M.endDist, runLabel: `${M.leg3Time} h`, riseLabel: `+${M.leg3Dist} km` }
            : null,
          points: [
            { x: M.leg1Time, y: M.leg1Dist, role: 'stays', label: `${M.leg1Dist} km` },
            { x: M.stopEnd, y: M.leg1Dist, role: 'stays', label: 'Stop' },
            { x: M.endTime, y: M.endDist, role: 'proven', label: `${M.endDist} km`, dx: -48, dy: -8 },
          ],
        }, pose);
      },
      steps: [
        {
          id: 'tr1',
          label: 'First leg speed',
          math: `\\frac{{given:${M.leg1Dist}\\text{ km}}}{${M.leg1Time}\\text{ h}} = {given:${M.leg1Speed}\\text{ km/h}}`,
          reason: `Distance climbed ${M.leg1Dist} km over ${M.leg1Time} hours.`,
          caption: `Leg 1 covers ${M.leg1Dist} km in ${M.leg1Time} hours: {given:${M.leg1Speed} km/h}.`,
        },
        {
          id: 'tr2',
          label: 'Middle flat segment',
          math: '\\frac{0\\text{ km}}{1\\text{ h}} = {stays:0\\text{ km/h}}',
          reason: `Distance stays at ${M.leg1Dist} km while time ticks on, so the train is stopped.`,
          caption: `From ${M.leg1Time} h to ${M.stopEnd} h the line is flat: {stays:stopped (0 km/h)}.`,
        },
        {
          id: 'tr3',
          label: 'Final steep leg',
          kind: 'answer',
          math: `\\frac{{moves:${M.endDist} − ${M.leg1Dist}}}{${M.endTime} − ${M.stopEnd}} = \\frac{${M.leg3Dist}}{${M.leg3Time}} = {proven:${M.leg3Speed}\\text{ km/h}}`,
          reason: `Steeper slope means higher speed: ${M.leg3Speed} km/h.`,
          caption: `Leg 3 is steepest: +${M.leg3Dist} km in ${M.leg3Time} hours = {proven:${M.leg3Speed} km/h}.`,
        },
      ],
    };
  }, 3),

  // 7.1 Mistake micro-board: inverse wrong order / reciprocal
  defineBoard({
    id: 'ch07-inverse-fn-trap',
    chapter: 7,
    sectionCode: '7.1',
    kind: 'mistake',
    schoolTopicCodes: [],
    misconceptionIds: ['inverse-wrong-order', 'inverse-as-reciprocal'],
    ctaLabel: 'See why you undo the last step first',
  }, v => {
    const M = ch07InverseTrapModel(v);
    return {
      title: `Why the inverse of ${M.a}x + ${M.b} is (x − ${M.b}) ÷ ${M.a}`,
      sayBack: 'To invert a function, undo the last step first; never invert in forward order or take 1 over f(x).',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        const nodes = [
          { id: 'f0', x: 64, y: 108, w: 66, label: `x = ${M.xIn}`, role: 'given' },
          { id: 'f1', x: 220, y: 108, w: 72, label: `${M.a * M.xIn}`, role: 'stays' },
          { id: 'f2', x: 376, y: 108, w: 66, label: `y = ${M.yOut}`, role: 'given' },
          { id: 'r0', x: 376, y: 204, w: 66, label: `${M.yOut}`, role: 'stays' },
          { id: 'r1', x: 220, y: 204, w: 76, label: i === 0 ? `${M.wrongDiv}` : `${M.rightSub}`, role: i === 0 ? 'moves' : 'stays', highlight: true },
          { id: 'r2', x: 64, y: 204, w: 74, label: i === 0 ? `${sNum(M.wrongOrder)} ≠ ${M.xIn}` : `${M.rightOut} ✓`, role: i === 0 ? 'moves' : 'proven', highlight: true },
        ];
        const edges = [
          { from: 'f0', to: 'f1', label: `× ${M.a}`, role: 'given' },
          { from: 'f1', to: 'f2', label: `+ ${M.b}`, role: 'given' },
          { from: 'r0', to: 'r1', label: i === 0 ? `÷ ${M.a}` : `− ${M.b}`, role: i === 0 ? 'moves' : 'proven', highlight: true, dy: 18 },
          { from: 'r1', to: 'r2', label: i === 0 ? `− ${M.b}` : `÷ ${M.a}`, role: i === 0 ? 'moves' : 'proven', highlight: true, dy: 18 },
        ];
        return drawProbTree({
          banner: i === 0
            ? `WRONG ORDER: ${M.yOut} ÷ ${M.a} − ${M.b} = ${sNum(M.wrongOrder)} (NOT ${M.xIn})`
            : `UNDO LAST STEP FIRST: (${M.yOut} − ${M.b}) ÷ ${M.a} = ${M.rightOut} ✓`,
          nodes,
          edges,
        }, pose);
      },
      steps: [
        {
          id: 'iv1',
          label: 'Undoing in forward order or flipping to 1/f fails',
          kind: 'mistake',
          math: `\\frac{${M.yOut}}{${M.a}} − ${M.b} = {moves:${sNum(M.wrongOrder)}} \\not= ${M.xIn},   \\frac{1}{${M.yOut}} \\not= ${M.xIn}`,
          reason: `Dividing by ${M.a} first breaks +${M.b}, and 1/${M.yOut} is a reciprocal, not an inverse function.`,
          caption: `Wrong order gives {moves:${sNum(M.wrongOrder)}} instead of ${M.xIn}, and 1/${M.yOut} misses too.`,
        },
        {
          id: 'iv2',
          label: 'Undo the last step first',
          kind: 'answer',
          math: `f^{-1}(x) = \\frac{x − {stays:${M.b}}}{{given:${M.a}}}   (\\text{at } x = ${M.yOut}: \\frac{${M.yOut} − ${M.b}}{${M.a}} = {proven:${M.rightOut}})`,
          reason: `Subtracting ${M.b} peels off the outer layer first, then dividing by ${M.a} recovers ${M.rightOut}.`,
          caption: `Subtract ${M.b} first, then divide by ${M.a}: f⁻¹(${M.yOut}) = {proven:${M.rightOut}}.`,
        },
      ],
    };
  }, 3),

  // 7.2 Mistake micro-board: swapped coordinates, midpoint half-difference, perpendicular gradient
  defineBoard({
    id: 'ch07-coords-perp-trap',
    chapter: 7,
    sectionCode: '7.2',
    kind: 'mistake',
    schoolTopicCodes: [],
    misconceptionIds: ['swapped-coordinates', 'half-difference', 'perpendicular-gradient'],
    ctaLabel: 'See why x comes first and gradients flip',
  }, v => {
    const M = ch07CoordsPerpTrapModel(v);
    const lineEndX = Math.min(5, 5 / M.m);
    const wrongPerpEndX = Math.min(2, 2.6 / M.m);
    return {
      title: `Keep (${M.px}, ${M.py}) in x-then-y order and flip slopes to −1/${M.m}`,
      sayBack: 'Read x before y, average coordinates for a midpoint, and flip-and-negate slopes for 90° lines.',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        if (i === 0) {
          return drawCoordGraph({
            banner: `SWAPPING (${M.px}, ${M.py}) TO (${M.py}, ${M.px}) MOVES TO THE WRONG SPOT`,
            xMin: -1,
            xMax: 6,
            yMin: -1,
            yMax: 6,
            xTicks: [0, 1, 2, 3, 4, 5],
            yTicks: [0, 1, 2, 3, 4, 5],
            slopeTri: { x1: 0, y1: 0, x2: M.px, y2: M.py, runLabel: `x = ${M.px}`, riseLabel: `y = ${M.py}` },
            points: [
              { x: M.px, y: M.py, role: 'proven', label: `(${M.px}, ${M.py}) right`, dx: -10, dy: -10 },
              { x: M.py, y: M.px, role: 'moves', label: `(${M.py}, ${M.px}) swapped`, dx: 8, dy: 4 },
            ],
          }, pose);
        }
        return drawCoordGraph({
          banner: i === 1
            ? `SLOPE ${M.m} WITH −${M.m} IS NOT 90° → NEED −1/${M.m}`
            : `TRUE 90° SLOPE IS −1/${M.m} (${M.m} × (−1/${M.m}) = −1)`,
          xMin: -1,
          xMax: 6,
          yMin: -3,
          yMax: 6,
          xTicks: [0, 2, 4, 6],
          yTicks: [-2, 0, 2, 4, 6],
          curves: [
            { points: [[0, 0], [lineEndX, M.m * lineEndX]], role: 'given' },
            ...(i === 1
              ? [{ points: [[0, 0], [wrongPerpEndX, M.wrongPerp * wrongPerpEndX]], role: 'moves', dashed: true }]
              : [{ points: [[0, 0], [5, M.perpSlope * 5]], role: 'proven' }]),
          ],
          points: [
            { x: M.midX, y: M.midY, role: 'stays', label: `Mid (${M.midX}, ${M.midY})`, dx: 8, dy: 4 },
          ],
        }, pose);
      },
      steps: [
        {
          id: 'cp1',
          label: 'Do not swap (x, y) or subtract for midpoints',
          kind: 'mistake',
          math: `({proven:${M.px}}, {proven:${M.py}}) \\not= ({moves:${M.py}}, {moves:${M.px}}),   \\text{mid of }(0,0)\\text{ and }(${M.endX},${M.endY}) = ({stays:${M.midX}}, {stays:${M.midY}})`,
          reason: 'x always walks across first, and a midpoint adds coordinates before dividing by 2.',
          caption: `(${M.px}, ${M.py}) goes ${M.px} across then ${M.py} up, while midpoints average by adding.`,
        },
        {
          id: 'cp2',
          label: `Negating slope ${M.m} to −${M.m} does not make 90°`,
          kind: 'mistake',
          math: `${M.m} × ({moves:−${M.m}}) = {moves:−${M.m * M.m}} \\not= −1`,
          reason: 'Two lines meet at 90° only when their gradients multiply to −1.',
          caption: `Using {moves:−${M.m}} gives product −${M.m * M.m}, not −1, so the angle is not 90°.`,
        },
        {
          id: 'cp3',
          label: 'Flip and negate for the perpendicular gradient',
          kind: 'answer',
          math: `m_{\\text{perp}} = {proven:−\\frac{1}{${M.m}}}   (${M.m} × (−\\frac{1}{${M.m}}) = {proven:−1})`,
          reason: `Take the negative reciprocal −1/${M.m} so the product of both gradients equals −1.`,
          caption: `Keep x first, add to average midpoints, and flip gradient ${M.m} to {proven:−1/${M.m}}.`,
        },
      ],
    };
  }, 3),

  // 7.3 Mistake micro-board: rise ÷ run trap (PRESERVED ID, with predict-gate)
  defineBoard({
    id: 'ch07-slope-trap',
    chapter: 7,
    sectionCode: '7.3',
    kind: 'mistake',
    schoolTopicCodes: [],
    misconceptionIds: ['divided-wrong-way-round'],
    ctaLabel: 'See why slope is rise ÷ run',
  }, v => {
    const M = ch07Model(v);
    const yMax = M.trapY2 + 2;
    const xEnd = Math.min(3.5, (yMax - M.trapC) / M.trapSlope);
    return {
      title: 'Why slope is rise ÷ run, never run ÷ rise',
      sayBack: 'A steeper climb must have a bigger slope number, which only rise ÷ run gives.',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        const showWrong = i <= 1;
        return drawCoordGraph({
          banner: i === 0
            ? `RISE = ${M.trapRise}, RUN = ${M.trapRun}: WHICH DIVISION GIVES THE SLOPE?`
            : (i === 1
              ? `RUN ÷ RISE = ${M.trapRun} ÷ ${M.trapRise} = ${M.trapWrong} (TINY FOR A STEEP LINE)`
              : `RISE ÷ RUN = ${M.trapRise} ÷ ${M.trapRun} = ${M.trapSlope} (STEEP = BIGGER NUMBER ✓)`),
          xMin: 0,
          xMax: 4,
          yMin: 0,
          yMax,
          xTicks: [0, 1, 2, 3, 4],
          yTicks: [0, M.trapY1, M.trapY2].filter((val, idx, arr) => arr.indexOf(val) === idx),
          curves: [{ points: [[0, M.trapC], [xEnd, M.trapSlope * xEnd + M.trapC]], role: showWrong ? 'moves' : 'proven' }],
          slopeTri: {
            x1: M.trapX1,
            y1: M.trapY1,
            x2: M.trapX2,
            y2: M.trapY2,
            runLabel: `run = ${M.trapRun}`,
            riseLabel: `rise = ${M.trapRise}`,
          },
        }, pose);
      },
      steps: [
        {
          id: 'sl0',
          kind: 'predict-gate',
          label: 'Predict the slope from rise and run',
          math: `\\text{rise} = {moves:${M.trapRise}},   \\text{run} = {stays:${M.trapRun}}  ->  m = ?`,
          reason: 'A steep line climbs fast for every 1 unit across.',
          caption: `With rise ${M.trapRise} and run ${M.trapRun}, is the slope ${M.trapWrong} or ${M.trapSlope}?`,
          predict: {
            prompt: `A line rises ${M.trapRise} while running ${M.trapRun} across. What is its gradient?`,
            choices: [
              { id: 'wrong', label: `${M.trapWrong} (run ÷ rise)`, role: 'moves', isCorrect: false, feedback: `${M.trapRun} ÷ ${M.trapRise} = ${M.trapWrong} puts run on top, making a steep line look flat.` },
              { id: 'right', label: `${M.trapSlope} (rise ÷ run)`, role: 'proven', isCorrect: true, feedback: `Correct. Rise ÷ run = ${M.trapRise} ÷ ${M.trapRun} = ${M.trapSlope} up for every 1 across.` },
            ],
          },
        },
        {
          id: 'sl1',
          label: 'Swapping run and rise flips steepness upside down',
          kind: 'mistake',
          math: `\\frac{run}{rise} = \\frac{${M.trapRun}}{${M.trapRise}} = {moves:${M.trapWrong}}   (\\text{too small})`,
          reason: 'If you put run on top, a steep wall looks flatter than a gentle ramp.',
          caption: `Run ÷ rise gives {moves:${M.trapWrong}} for a steep climb—backwards.`,
        },
        {
          id: 'sl2',
          label: 'Always divide up by across',
          kind: 'answer',
          math: `\\frac{{proven:rise}}{run} = \\frac{${M.trapRise}}{${M.trapRun}} = {proven:${M.trapSlope}}`,
          reason: 'Vertical change on top means steeper lines always have bigger slopes.',
          caption: `Rise ÷ run = {proven:${M.trapSlope}}: climb ${M.trapSlope} up for every 1 across.`,
        },
      ],
    };
  }, 3),
];
