// Chapter 9 worked-example & misconception micro-boards (Constructions, Bearings & Nets).
import { drawAngleDiagram, drawShapeGeometry, drawCompassLocus } from '@saxster/atlas/board_diagrams.js';
import { defineBoard } from './factory.js';
import {
  ch09Model,
  ch09CircleLocusModel,
  ch09PerpBisectorModel,
  ch09AngleBisectorModel,
  ch09CongruentTriModel,
  ch09QuadDiagonalsModel,
  ch09SolidViewsModel,
  ch09EulerPolyhedraModel,
} from '../models/vol3.js';

export const CH09_BOARDS = [
  // 9.1 Every point at one distance (circle locus)
  defineBoard({
    id: 'ch09-circle-locus',
    chapter: 9,
    sectionCode: '9.1',
    kind: 'example',
    schoolTopicCodes: [],
  }, v => {
    const m = ch09CircleLocusModel(v);
    return {
      title: `Draw the locus of points ${m.r} cm from point O`,
      prompt: `Every point at distance {given:${m.r} cm} from O lies on one circle of radius {given:${m.r} cm}.`,
      sayBack: 'A locus is every point that obeys a rule. Points at one distance from a point make a circle.',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        const cx = 220, cy = 156, rad = 64;
        return drawCompassLocus({
          banner: i === 0
            ? `COMPASS SET TO ${m.r} CM SWEEPS EVERY POINT ON THE CIRCLE`
            : `${m.r} CM LEFT IS ON IT · ${m.insideDist} CM IS INSIDE (NOT ON LOCUS)`,
          arcs: [
            { cx, cy, r: rad, role: 'given', dashed: false, fill: true, animate: i === 0 },
          ],
          segments: [
            { x1: cx, y1: cy, x2: cx - rad, y2: cy, role: 'proven', label: `${m.r} cm`, dy: -10 },
            ...(i >= 1 ? [{ x1: cx, y1: cy, x2: cx + Math.round(rad * (m.insideDist / m.r)), y2: cy + 16, role: 'moves', dashed: true, label: `${m.insideDist} cm`, dy: 16 }] : []),
          ],
          points: [
            { x: cx, y: cy, role: 'ink', label: 'O', dx: 8, dy: -8 },
            { x: cx - rad, y: cy, role: 'proven', label: 'On locus', dx: -66, dy: 4 },
            ...(i >= 1 ? [{ x: cx + Math.round(rad * (m.insideDist / m.r)), y: cy + 16, role: 'moves', label: 'Inside', dx: 8, dy: 4 }] : []),
          ],
        }, pose);
      },
      steps: [
        {
          id: 'cl1',
          label: `Sweep a circle of radius ${m.r} cm around O`,
          math: `\\text{Distance from } O = {given:${m.r}\\text{ cm}}  ->  \\text{circle}`,
          reason: 'Keeping compass arms fixed sweeps every single point at that exact distance.',
          caption: `The point {proven:${m.r} cm} to the left of O sits right on the circle.`,
        },
        {
          id: 'cl2',
          label: `Test a point ${m.insideDist} cm from O`,
          kind: 'answer',
          math: `{moves:${m.insideDist}\\text{ cm}} < {given:${m.r}\\text{ cm}}  ->  \\text{inside, not on locus}`,
          reason: 'Points closer than the radius fall inside the circle and miss the rule.',
          caption: `A point {moves:${m.insideDist} cm} from O is inside the circle, so it is not on the locus.`,
        },
      ],
    };
  }, 3),

  // 9.2 Equally far from two points (perpendicular bisector)
  defineBoard({
    id: 'ch09-perp-bisector',
    chapter: 9,
    sectionCode: '9.2',
    kind: 'example',
    schoolTopicCodes: [],
  }, v => {
    const m = ch09PerpBisectorModel(v);
    return {
      title: `Construct the perpendicular bisector of AB (${m.ab} cm)`,
      prompt: `Open the compass to {moves:${m.arcR} cm} (more than half) and strike matching arcs from A and B.`,
      sayBack: 'Every point on the perpendicular bisector of AB is as far from A as it is from B.',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        const ax = 148, bx = 292, y = 158, r = 92;
        return drawCompassLocus({
          banner: i === 0
            ? `EQUAL ARCS (${m.arcR} CM) FROM A AND B CROSS ABOVE AND BELOW`
            : `LINE THROUGH CROSSINGS CUTS AB AT ${m.half} CM AND 90°`,
          arcs: [
            { cx: ax, cy: y, r, role: 'given', animate: i === 0 },
            { cx: bx, cy: y, r, role: 'moves', animate: i === 0 },
          ],
          segments: [
            { x1: ax, y1: y, x2: bx, y2: y, role: 'ink', label: `AB = ${m.ab} cm`, dy: 18 },
            ...(i >= 1 ? [{ x1: 220, y1: 72, x2: 220, y2: 244, role: 'proven', width: 2.8, animate: true, label: '90°', dx: 20, dy: -12 }] : []),
          ],
          points: [
            { x: ax, y, role: 'given', label: 'A', dx: -18, dy: 5 },
            { x: bx, y, role: 'moves', label: 'B', dx: 10, dy: 5 },
            { x: 220, y: 101, role: 'proven', label: 'P', dx: 10, dy: -4 },
            { x: 220, y: 215, role: 'proven', label: 'Q', dx: 10, dy: 12 },
          ],
        }, pose);
      },
      steps: [
        {
          id: 'pb1',
          label: `Strike equal ${m.arcR} cm arcs from A and B`,
          math: `\\text{Radius } {moves:${m.arcR}\\text{ cm}} > \\frac{${m.ab}}{2} = {given:${m.half}\\text{ cm}}`,
          reason: 'Opening wider than half guarantees the two arcs cross above and below AB.',
          caption: `Both crossings P and Q sit {moves:${m.arcR} cm} from A and from B.`,
        },
        {
          id: 'pb2',
          label: 'Join the two crossings P and Q',
          kind: 'answer',
          math: `AM = MB = {proven:${m.half}\\text{ cm}},   \\text{angle} = {proven:90°}`,
          reason: 'By symmetry, the line PQ cuts AB cleanly in half at a right angle.',
          caption: `The bisector meets AB {proven:${m.half} cm} from each end at {proven:90°}.`,
        },
      ],
    };
  }, 3),

  // 9.3 Cutting an angle in half (angle bisector)
  defineBoard({
    id: 'ch09-angle-bisector',
    chapter: 9,
    sectionCode: '9.3',
    kind: 'example',
    schoolTopicCodes: [],
  }, v => {
    const m = ch09AngleBisectorModel(v);
    return {
      title: `Bisect a ${m.angle}° angle into two ${m.half}° halves`,
      prompt: `Swing one arc across both arms, then matching arcs from those crossings to split {given:${m.angle}°}.`,
      sayBack: 'An angle bisector cuts an angle into two equal halves, and its points are equally far from both arms.',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        const ox = 110, oy = 170;
        const halfRad = ((m.half / 2) * Math.PI) / 180;
        const xTop = Math.round(ox + Math.cos(-halfRad) * 240);
        const yTop = Math.round(oy + Math.sin(-halfRad) * 240);
        const xBot = Math.round(ox + Math.cos(halfRad) * 240);
        const yBot = Math.round(oy + Math.sin(halfRad) * 240);
        const r1 = 88;
        const c1x = Math.round(ox + Math.cos(-halfRad) * r1);
        const c1y = Math.round(oy + Math.sin(-halfRad) * r1);
        const c2x = Math.round(ox + Math.cos(halfRad) * r1);
        const c2y = Math.round(oy + Math.sin(halfRad) * r1);
        return drawCompassLocus({
          banner: i === 0
            ? `SWING ARCS FROM BOTH ARMS OF THE ${m.angle}° ANGLE`
            : `BISECTOR SPLITS ${m.angle}° INTO ${m.half}° AND ${m.half}°`,
          arcs: [
            { cx: ox, cy: oy, r: r1, role: 'given' },
            { cx: c1x, cy: c1y, r: 74, role: 'moves', animate: i === 0 },
            { cx: c2x, cy: c2y, r: 74, role: 'moves', animate: i === 0 },
          ],
          segments: [
            { x1: ox, y1: oy, x2: xTop, y2: yTop, role: 'ink', width: 2.4 },
            { x1: ox, y1: oy, x2: xBot, y2: yBot, role: 'ink', width: 2.4 },
            ...(i >= 1 ? [{ x1: ox, y1: oy, x2: 360, y2: oy, role: 'proven', width: 2.8, animate: true, label: `${m.half}° | ${m.half}°`, dy: -12 }] : []),
          ],
          points: [
            { x: ox, y: oy, role: 'ink', label: 'O', dx: -16, dy: 5 },
            { x: c1x, y: c1y, role: 'given' },
            { x: c2x, y: c2y, role: 'given' },
            ...(i >= 1 ? [{ x: 266, y: oy, role: 'proven', label: `${m.armDist} cm to each arm`, dx: 8, dy: 16 }] : []),
          ],
        }, pose);
      },
      steps: [
        {
          id: 'ab1',
          label: `Halve ${m.angle}° with equal compass arcs`,
          math: `\\frac{{given:${m.angle}°}}{2} = {proven:${m.half}°}`,
          reason: 'Matching compass arcs build two mirror-image triangles sharing the middle ray.',
          caption: `The bisector splits {given:${m.angle}°} into two equal {proven:${m.half}°} angles.`,
        },
        {
          id: 'ab2',
          label: 'Check the equal distance to both arms',
          kind: 'answer',
          math: `\\text{Distance to arm 1} = \\text{Distance to arm 2} = {proven:${m.armDist}\\text{ cm}}`,
          reason: 'Every point on the bisector is equally far from both rays.',
          caption: `A point {proven:${m.armDist} cm} from one arm is {proven:${m.armDist} cm} from the other arm too.`,
        },
      ],
    };
  }, 3),

  // 9.4 Triangles that must match (congruence SAS)
  defineBoard({
    id: 'ch09-congruent-tri',
    chapter: 9,
    sectionCode: '9.4',
    kind: 'example',
    schoolTopicCodes: [],
  }, v => {
    const m = ch09CongruentTriModel(v);
    return {
      title: `Prove two triangles match by SAS (${m.ab} cm, ${m.angleA}°, ${m.ac} cm)`,
      prompt: `Lock two sides {given:${m.ab} cm} and {moves:${m.ac} cm} with the {stays:${m.angleA}°} angle between them.`,
      sayBack: 'Congruent shapes match exactly. SSS, SAS or ASA is enough to show that two triangles are congruent.',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        return drawShapeGeometry({
          banner: i === 0
            ? `GIVEN: AB = ${m.ab} CM, ∠A = ${m.angleA}°, AC = ${m.ac} CM`
            : `ONLY ONE CLOSING SIDE FITS → CONGRUENT BY ${m.rule}`,
          polygons: [
            { points: [[56, 206], [198, 206], [156, 108]], role: 'given', fillOpacity: 0.16 },
            ...(i >= 1 ? [{ points: [[242, 206], [384, 206], [342, 108]], role: 'proven', fillOpacity: 0.18 }] : []),
          ],
          labels: [
            { x: 127, y: 224, text: `AC = ${m.ac} cm`, role: 'moves', size: 12 },
            { x: 88, y: 146, text: `AB = ${m.ab}`, role: 'given', size: 12 },
            { x: 96, y: 194, text: `${m.angleA}°`, role: 'stays', size: 12 },
            ...(i >= 1 ? [
              { x: 313, y: 224, text: `${m.ac} cm`, role: 'proven', size: 12 },
              { x: 274, y: 146, text: `${m.ab} cm`, role: 'proven', size: 12 },
              { x: 282, y: 194, text: `${m.angleA}°`, role: 'stays', size: 12 },
              { x: 220, y: 158, text: '≅', role: 'proven', size: 18 },
            ] : []),
          ],
        }, pose);
      },
      steps: [
        {
          id: 'ct1',
          label: 'Check side, included angle, side',
          math: `{given:AB = ${m.ab}},   {stays:∠A = ${m.angleA}°},   {moves:AC = ${m.ac}}`,
          reason: `The ${m.angleA}° angle sits directly between the two known sides.`,
          caption: `Two sides and the angle between them fix points B and C in place.`,
        },
        {
          id: 'ct2',
          label: 'Conclude exact match by SAS',
          kind: 'answer',
          math: `\\text{Triangles match completely by } {proven:${m.rule}}`,
          reason: 'With B and C fixed, only one third side BC can join them.',
          caption: `Every triangle with these three facts is congruent by {proven:${m.rule}}.`,
        },
      ],
    };
  }, 3),

  // 9.5 Four sides and two diagonals (kite)
  defineBoard({
    id: 'ch09-quad-diagonals',
    chapter: 9,
    sectionCode: '9.5',
    kind: 'example',
    schoolTopicCodes: [],
  }, v => {
    const m = ch09QuadDiagonalsModel(v);
    return {
      title: `Find the fourth angle of a kite (${m.a1}°, ${m.a2}°, ${m.a3}°)`,
      prompt: `All four angles in any quadrilateral add to {stays:360°}, and a kite’s diagonals cross at {proven:90°}.`,
      sayBack: 'A quadrilateral has four sides and angles adding to 360°. Its sides and diagonals tell which kind it is.',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        return drawShapeGeometry({
          banner: i === 0
            ? `KNOWN ANGLES SUM: ${m.a1}° + ${m.a2}° + ${m.a3}° = ${m.knownSum}°`
            : `FOURTH ANGLE = 360° − ${m.knownSum}° = ${m.a4}° · DIAGONALS AT 90°`,
          polygons: [{ points: [[220, 72], [306, 146], [220, 232], [134, 146]], role: 'given', fillOpacity: 0.14 }],
          lines: [
            { x1: 220, y1: 72, x2: 220, y2: 232, role: 'proven', dashed: true, width: 1.8 },
            { x1: 134, y1: 146, x2: 306, y2: 146, role: 'proven', dashed: true, width: 1.8 },
          ],
          labels: [
            { x: 112, y: 150, text: `${m.a1}°`, role: 'given', size: 13 },
            { x: 328, y: 150, text: `${m.a2}°`, role: 'given', size: 13 },
            { x: 220, y: 248, text: `${m.a3}°`, role: 'moves', size: 13 },
            { x: 220, y: 64, text: i >= 1 ? `${m.a4}°` : '?', role: 'proven', size: 14 },
            ...(i >= 1 ? [{ x: 244, y: 136, text: '90°', role: 'proven', size: 11.5 }] : []),
          ],
        }, pose);
      },
      steps: [
        {
          id: 'qd1',
          label: 'Add the three known angles',
          math: `{given:${m.a1}°} + {given:${m.a2}°} + {moves:${m.a3}°} = {stays:${m.knownSum}°}`,
          reason: 'A quadrilateral splits into two triangles, so its four angles sum to 360°.',
          caption: `The three known kite angles add to {stays:${m.knownSum}°}.`,
        },
        {
          id: 'qd2',
          label: 'Subtract from 360° and check diagonals',
          kind: 'answer',
          math: `360° − {stays:${m.knownSum}°} = {proven:${m.a4}°}`,
          reason: 'A kite has one line of symmetry, forcing its two diagonals to meet at 90°.',
          caption: `The fourth angle is {proven:${m.a4}°}, and the diagonals cross at {proven:90°}.`,
        },
      ],
    };
  }, 3),

  // 9.6 Bearings & back-bearings (preserved ID + schoolTopicCodes + predict-gate)
  defineBoard({
    id: 'ch09-bearings',
    chapter: 9,
    sectionCode: '9.6',
    kind: 'example',
    schoolTopicCodes: ['3.3'],
  }, v => {
    const m = ch09Model(v);
    const rad = ((m.bearingAB - 90) * Math.PI) / 180;
    const bx = Math.round(120 + Math.cos(rad) * 185);
    const by = Math.round(190 + Math.sin(rad) * 185);
    return {
      title: `Find the back-bearing from B to A (${m.bearingStr})`,
      prompt: `If B is on a bearing of {given:${m.bearingStr}} from A, add {moves:180°} to turn straight back toward A.`,
      sayBack: 'A back-bearing adds or subtracts 180° so you face directly back along the same line.',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        return drawAngleDiagram({
          banner: i === 0
            ? `BEARING OF B FROM A = ${m.bearingStr} CLOCKWISE FROM NORTH`
            : i === 1
              ? `PREDICT THE BACK-BEARING OF A FROM B`
              : `BACK-BEARING OF A FROM B = ${m.bearingStr} + 180° = ${m.backStr}`,
          lines: [
            { x1: 120, y1: 190, x2: 120, y2: 88, role: 'given', dashed: true },
            { x1: bx, y1: by, x2: bx, y2: Math.max(46, by - 64), role: 'given', dashed: true },
            { x1: 120, y1: 190, x2: bx, y2: by, role: 'ink', width: 2.5 },
          ],
          arcs: [
            { cx: 120, cy: 190, r: 30, startDeg: -90, endDeg: m.bearingAB - 90, role: 'given', label: m.bearingStr },
            ...(i === 1 ? [{ cx: bx, cy: by, r: 28, startDeg: -90, endDeg: m.backBA - 90, role: 'moves', label: '?', animate: true }] : []),
            ...(i >= 2 ? [{ cx: bx, cy: by, r: 28, startDeg: -90, endDeg: m.backBA - 90, role: 'proven', label: m.backStr, animate: true }] : []),
          ],
          labels: [
            { x: 120, y: 78, text: 'N', role: 'given', mono: true },
            { x: bx, y: Math.max(38, by - 72), text: 'N', role: 'given', mono: true },
            { x: 106, y: 206, text: 'A', role: 'ink' },
            { x: bx + 16, y: by + 10, text: 'B', role: 'ink' },
          ],
        }, pose);
      },
      steps: [
        {
          id: 'br1',
          label: 'Measure clockwise from North at A',
          math: `\\text{Bearing } A -> B = {given:${m.bearingStr}}`,
          reason: 'Always start pointing due North, turn clockwise, and write three digits.',
          caption: `From North at A, turn clockwise {given:${m.bearingStr}} toward B.`,
        },
        {
          id: 'br-pred',
          kind: 'predict-gate',
          label: 'Predict the back-bearing from B to A',
          math: `{given:${m.bearingStr}} + ? = \\text{Back-bearing}`,
          reason: 'Both North lines are parallel, and you must reverse direction.',
          caption: `Predict the bearing to walk straight back from B to A.`,
          predict: {
            prompt: `B is on bearing ${m.bearingStr} from A. What is the bearing of A from B?`,
            choices: [
              { id: 'c1', label: m.backStr, role: 'proven', isCorrect: true, feedback: `Yes: ${m.bearingStr} + 180° = ${m.backStr} turns straight back along the line.` },
              { id: 'c2', label: `${180 - m.bearingAB}°`, role: 'moves', isCorrect: false, feedback: `180° − ${m.bearingAB}° is the co-interior angle, not the clockwise turn from North.` },
              { id: 'c3', label: `${360 - m.bearingAB}°`, role: 'stays', isCorrect: false, feedback: `360° − ${m.bearingAB}° turns the wrong way instead of adding a half-turn.` },
            ],
          },
        },
        {
          id: 'br2',
          label: 'Add 180° at B to face back',
          kind: 'answer',
          math: `{given:${m.bearingStr}} + {moves:180°} = {proven:${m.backStr}}`,
          reason: 'The two North lines are parallel, so turning back adds a half-turn of 180°.',
          caption: `Turn a half-circle back from B: ${m.bearingStr} + 180° = {proven:${m.backStr}}.`,
        },
      ],
    };
  }, 3),

  // 9.6 Mistake micro-board (preserved ID)
  defineBoard({
    id: 'ch09-bearing-trap',
    chapter: 9,
    sectionCode: '9.6',
    kind: 'mistake',
    schoolTopicCodes: [],
    misconceptionIds: ['back-bearing'],
    ctaLabel: 'See why bearings turn clockwise from North',
  }, v => {
    const m = ch09Model(v);
    const rad = ((m.bearingAB - 90) * Math.PI) / 180;
    const tx = Math.round(210 + Math.cos(rad) * 116);
    const ty = Math.round(180 + Math.sin(rad) * 116);
    return {
      title: 'Always measure bearings clockwise from North',
      sayBack: 'Measuring from East or anticlockwise gives the wrong compass heading.',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        return drawAngleDiagram({
          banner: i === 0
            ? `FROM EAST GIVES ${m.wrongFromEast}° — WRONG COMPASS LINE`
            : `START AT NORTH (000°) AND TURN CLOCKWISE → ${m.bearingStr}`,
          lines: [
            { x1: 210, y1: 180, x2: 210, y2: 74, role: 'given', dashed: true },
            { x1: 210, y1: 180, x2: 330, y2: 180, role: 'muted', dashed: true },
            { x1: 210, y1: 180, x2: tx, y2: ty, role: 'ink', width: 2.5 },
          ],
          arcs: i === 0
            ? [{ cx: 210, cy: 180, r: 38, startDeg: 0, endDeg: m.bearingAB - 90, role: 'moves', label: `${m.wrongFromEast}°?` }]
            : [{ cx: 210, cy: 180, r: 38, startDeg: -90, endDeg: m.bearingAB - 90, role: 'proven', label: `${m.bearingStr} ✓`, animate: true }],
          labels: [
            { x: 210, y: 66, text: 'N', role: 'given', mono: true },
            { x: 342, y: 184, text: 'E', role: 'muted', mono: true },
          ],
        }, pose);
      },
      steps: [
        {
          id: 'bt1',
          label: `Measuring from East gives ${m.wrongFromEast}° instead of ${m.bearingStr}`,
          kind: 'mistake',
          math: `90° − ${m.bearingAB}° = {moves:${m.wrongFromEast}°}   (\\text{not a bearing})`,
          reason: 'Bearings always start at North (000°), never East.',
          caption: `Measuring up from East gives {moves:${m.wrongFromEast}°}, which points along the wrong heading.`,
        },
        {
          id: 'bt2',
          label: 'Start at North, turn clockwise, use 3 digits',
          kind: 'answer',
          math: `{proven:${m.bearingStr}}`,
          reason: `Include the leading zero so ${m.bearingAB}° is read cleanly as ${m.bearingStr}.`,
          caption: `From North clockwise, the true bearing is {proven:${m.bearingStr}}.`,
        },
      ],
    };
  }, 3),

  // 9.7 Flat drawings of a solid (plan, front & side elevations)
  defineBoard({
    id: 'ch09-solid-views',
    chapter: 9,
    sectionCode: '9.7',
    kind: 'example',
    schoolTopicCodes: [],
  }, v => {
    const m = ch09SolidViewsModel(v);
    const sc = 18;
    const planW = m.L * sc, planH = m.W * sc;
    const frontW = m.L * sc, frontH = m.H * sc;
    const sideW = m.W * sc, sideH = m.H * sc;
    return {
      title: `Draw plan, front, and side views of a ${m.L}×${m.W}×${m.H} cuboid`,
      prompt: `Look straight from {given:above (plan)}, the {moves:front}, and the {proven:side} to read each rectangle.`,
      sayBack: 'A net of a solid folds up into it. The plan view and the elevations show it from above, the front and the side.',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        return drawShapeGeometry({
          banner: i === 0
            ? `PLAN (ABOVE): ${m.L} × ${m.W} CM · FRONT: ${m.L} × ${m.H} CM`
            : `ALL THREE FLAT VIEWS: PLAN ${m.L}×${m.W}, FRONT ${m.L}×${m.H}, SIDE ${m.W}×${m.H}`,
          polygons: [
            { points: [[34, 90], [34 + planW, 90], [34 + planW, 90 + planH], [34, 90 + planH]], role: 'given', fillOpacity: 0.2 },
            { points: [[194, 112], [194 + frontW, 112], [194 + frontW, 112 + frontH], [194, 112 + frontH]], role: 'moves', fillOpacity: 0.2 },
            ...(i >= 1 ? [{ points: [[342, 112], [342 + sideW, 112], [342 + sideW, 112 + sideH], [342, 112 + sideH]], role: 'proven', fillOpacity: 0.22 }] : []),
          ],
          labels: [
            { x: 34 + planW / 2, y: 80, text: 'Plan (top)', role: 'given', size: 11.5 },
            { x: 34 + planW / 2, y: 90 + planH + 18, text: `${m.L} × ${m.W}`, role: 'given', size: 12 },
            { x: 194 + frontW / 2, y: 102, text: 'Front', role: 'moves', size: 11.5 },
            { x: 194 + frontW / 2, y: 112 + frontH + 18, text: `${m.L} × ${m.H}`, role: 'moves', size: 12 },
            ...(i >= 1 ? [
              { x: 342 + sideW / 2, y: 102, text: 'Side', role: 'proven', size: 11.5 },
              { x: 342 + sideW / 2, y: 112 + sideH + 18, text: `${m.W} × ${m.H}`, role: 'proven', size: 12 },
            ] : []),
          ],
        }, pose);
      },
      steps: [
        {
          id: 'sv1',
          label: 'Read the plan view from directly above',
          math: `\\text{Plan} = {given:${m.L}\\text{ cm} × ${m.W}\\text{ cm}},   \\text{Front} = {moves:${m.L}\\text{ cm} × ${m.H}\\text{ cm}}`,
          reason: 'From above you see length and width; from the front you see length and height.',
          caption: `Plan is {given:${m.L} by ${m.W} cm}, and front elevation is {moves:${m.L} by ${m.H} cm}.`,
        },
        {
          id: 'sv2',
          label: 'Read the side elevation from the end',
          kind: 'answer',
          math: `\\text{Side elevation} = {proven:${m.W}\\text{ cm} × ${m.H}\\text{ cm}}`,
          reason: 'From the side you see width across and height up.',
          caption: `The side elevation is a {proven:${m.W} cm by ${m.H} cm} rectangle.`,
        },
      ],
    };
  }, 3),

  // 9.8 Euler's polyhedron formula V - E + F = 2 (includes predict-gate)
  defineBoard({
    id: 'ch09-euler-polyhedra',
    chapter: 9,
    sectionCode: '9.8',
    kind: 'example',
    schoolTopicCodes: [],
  }, v => {
    const m = ch09EulerPolyhedraModel(v);
    return {
      title: `Count corners, edges, and faces with V − E + F = 2`,
      prompt: `Check {given:V − E + F = 2} on a ${m.name}, then predict faces for a solid with {moves:${m.V2} vertices} and {stays:${m.E2} edges}.`,
      sayBack: 'Count the vertices, the edges and the faces. For a solid with no holes, V − E + F = 2.',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        return drawShapeGeometry({
          banner: i === 0
            ? `${m.name.toUpperCase()}: V=${m.V}, E=${m.E}, F=${m.F} → ${m.V} − ${m.E} + ${m.F} = 2`
            : i === 1
              ? `PREDICT FACES FOR V = ${m.V2} AND E = ${m.E2}`
              : `F = ${m.E2} − ${m.V2} + 2 = ${m.F2} FACES (${m.name2.toUpperCase()})`,
          polygons: [
            { points: [[84, 198], [186, 198], [135, 92]], role: 'given', fillOpacity: 0.16 },
            { points: [[186, 198], [218, 166], [135, 92]], role: 'moves', fillOpacity: 0.14 },
          ],
          lines: [
            { x1: 84, y1: 198, x2: 218, y2: 166, role: 'muted', dashed: true },
          ],
          labels: [
            { x: 146, y: 222, text: `V=${m.V}, E=${m.E}, F=${m.F}`, role: 'given', size: 12 },
            { x: 326, y: 120, text: `V = ${m.V2}, E = ${m.E2}`, role: 'moves', size: 13 },
            { x: 326, y: 156, text: i >= 2 ? `F = ${m.F2}` : 'F = ?', role: 'proven', size: 16 },
            { x: 326, y: 186, text: 'V − E + F = 2', role: 'stays', mono: true, size: 11.5 },
          ],
        }, pose);
      },
      steps: [
        {
          id: 'eu1',
          label: `Verify V − E + F = 2 on a ${m.name}`,
          math: `{given:${m.V}} − {moves:${m.E}} + {proven:${m.F}} = {stays:${m.eulerCheck}}`,
          reason: 'Every closed solid with no holes always lands on 2.',
          caption: `A ${m.name} has ${m.V} vertices, ${m.E} edges, and ${m.F} faces: ${m.V} − ${m.E} + ${m.F} = 2.`,
        },
        {
          id: 'eu-pred',
          kind: 'predict-gate',
          label: `Predict faces F when V = ${m.V2} and E = ${m.E2}`,
          math: `${m.V2} − ${m.E2} + F = 2`,
          reason: 'Rearrange V − E + F = 2 to solve for F.',
          caption: `How many faces does a closed solid with ${m.V2} vertices and ${m.E2} edges have?`,
          predict: {
            prompt: `A solid with no holes has ${m.V2} vertices and ${m.E2} edges. How many faces F does it have?`,
            choices: [
              { id: 'c1', label: `${m.E2 - m.V2} faces`, role: 'moves', isCorrect: false, feedback: `Do not forget the + 2 from Euler’s formula V − E + F = 2.` },
              { id: 'c2', label: `${m.F2} faces`, role: 'proven', isCorrect: true, feedback: `Yes: ${m.V2} − ${m.E2} + ${m.F2} = 2.` },
              { id: 'c3', label: `${m.E2 - m.V2 - 2} faces`, role: 'stays', isCorrect: false, feedback: `Check: ${m.V2} − ${m.E2} + ${m.E2 - m.V2 - 2} gives −2 instead of +2.` },
            ],
          },
        },
        {
          id: 'eu2',
          label: 'Solve F = E − V + 2',
          kind: 'answer',
          math: `F = {stays:${m.E2}} − {moves:${m.V2}} + 2 = {proven:${m.F2}}`,
          reason: `Check: ${m.V2} − ${m.E2} + ${m.F2} = 2.`,
          caption: `A solid with ${m.V2} vertices and ${m.E2} edges must have {proven:${m.F2} faces}.`,
        },
      ],
    };
  }, 3),
];
