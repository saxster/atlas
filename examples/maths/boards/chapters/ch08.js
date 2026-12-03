// Chapter 8 worked-example & misconception micro-boards (Angles & Proof).
import { drawAngleDiagram, drawShapeGeometry, drawCoordGraph, fmtNum } from '@saxster/atlas/board_diagrams.js';
import { defineBoard } from './factory.js';
import {
  ch08Model,
  ch08CrossingModel,
  ch08TransversalModel,
  ch08TriangleSumModel,
  ch08ExteriorAngleModel,
  ch08MidpointModel,
} from '../models/vol3.js';

export const CH08_BOARDS = [
  // 8.1 Crossing lines
  defineBoard({
    id: 'ch08-crossing-lines',
    chapter: 8,
    sectionCode: '8.1',
    kind: 'example',
    schoolTopicCodes: [],
  }, v => {
    const m = ch08CrossingModel(v);
    return {
      title: `Find all angles where two lines cross at ${m.angle}°`,
      prompt: `Two straight lines cross at {given:${m.angle}°}. Opposite angles match and neighbours make {stays:180°}.`,
      sayBack: 'Vertically opposite angles are equal, and angles side by side on a straight line add to 180°.',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        return drawAngleDiagram({
          banner: i === 0
            ? `OPPOSITE ANGLE MATCHES: ${m.angle}° = ${m.opp}°`
            : `STRAIGHT LINE NEIGHBOUR: 180° − ${m.angle}° = ${m.adj}°`,
          lines: [
            { x1: 66, y1: 156, x2: 374, y2: 156, role: 'ink', width: 2.4 },
            { x1: 120, y1: 222, x2: 320, y2: 90, role: 'given', width: 2.4 },
          ],
          arcs: [
            { cx: 220, cy: 156, r: 34, startDeg: -33, endDeg: 0, role: 'given', label: `${m.angle}°` },
            { cx: 220, cy: 156, r: 34, startDeg: 147, endDeg: 180, role: 'proven', label: `${m.opp}°`, animate: true },
            ...(i >= 1 ? [
              { cx: 220, cy: 156, r: 46, startDeg: -180, endDeg: -33, role: 'moves', label: `${m.adj}°`, animate: true },
              { cx: 220, cy: 156, r: 46, startDeg: 0, endDeg: 147, role: 'stays', label: `${m.adj}°`, animate: true },
            ] : []),
          ],
          labels: i >= 1
            ? [{ x: 220, y: 244, text: `Check: ${m.angle}° + ${m.adj}° + ${m.opp}° + ${m.adj}° = ${m.total}°`, role: 'proven', mono: true, size: 11 }]
            : [],
        }, pose);
      },
      steps: [
        {
          id: 'cr1',
          label: 'Vertically opposite angles are equal',
          math: `{given:${m.angle}°} = {proven:${m.opp}°}`,
          reason: 'Two straight lines open equally wide on both opposite sides of the crossing.',
          caption: `The angle opposite {given:${m.angle}°} is also {proven:${m.opp}°}.`,
        },
        {
          id: 'cr2',
          label: 'Find the angles on the straight line',
          kind: 'answer',
          math: `{stays:180°} − {given:${m.angle}°} = {moves:${m.adj}°}`,
          reason: `Side-by-side angles form a straight line, and ${m.angle} + ${m.adj} + ${m.opp} + ${m.adj} = ${m.total}.`,
          caption: `Each neighbouring angle is {moves:${m.adj}°}, and all four add to ${m.total}°.`,
        },
      ],
    };
  }, 3),

  // 8.2 Transversal across parallel lines
  defineBoard({
    id: 'ch08-transversal',
    chapter: 8,
    sectionCode: '8.2',
    kind: 'example',
    schoolTopicCodes: [],
  }, v => {
    const m = ch08TransversalModel(v);
    return {
      title: `Match corresponding (F) angles at ${m.topLeft}°`,
      prompt: `A {moves:transversal} crosses two {given:parallel lines} at the same slant, locking matching corners together.`,
      sayBack: 'A transversal meets parallel lines at the same slant, so its corresponding angles are equal.',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        return drawAngleDiagram({
          banner: i === 0
            ? `TOP-LEFT ANGLE AT UPPER CROSSING = ${m.topLeft}°`
            : `SLIDE DOWN THE TRANSVERSAL → CORRESPONDING ANGLE = ${m.corresponding}°`,
          lines: [
            { x1: 52, y1: 106, x2: 388, y2: 106, role: 'given', width: 2.5 },
            { x1: 52, y1: 194, x2: 388, y2: 194, role: 'given', width: 2.5 },
            { x1: 170, y1: 62, x2: 266, y2: 242, role: 'moves', width: 2.4 },
          ],
          arcs: [
            { cx: 194, cy: 106, r: 28, startDeg: -180, endDeg: -62, role: 'given', label: `${m.topLeft}°` },
            ...(i >= 1 ? [
              { cx: 241, cy: 194, r: 28, startDeg: -180, endDeg: -62, role: 'proven', label: `${m.corresponding}°`, animate: true },
            ] : []),
          ],
          labels: [
            { x: 368, y: 98, text: '≫', role: 'given' },
            { x: 368, y: 186, text: '≫', role: 'given' },
            ...(i >= 1 ? [{ x: 318, y: 152, text: `Other side = ${m.supplementary}°`, role: 'stays', size: 11.5 }] : []),
          ],
        }, pose);
      },
      steps: [
        {
          id: 'tr1',
          label: 'Spot the top-left corner above the first parallel line',
          math: `\\text{Top crossing (above, left)} = {given:${m.topLeft}°}`,
          reason: 'Both horizontal lines carry matching arrows, so they point in the same direction.',
          caption: `At the upper crossing, the top-left angle is {given:${m.topLeft}°}.`,
        },
        {
          id: 'tr2',
          label: 'Slide the corner down to the matching F-position',
          kind: 'answer',
          math: `\\text{Corresponding angle} = {proven:${m.corresponding}°}`,
          reason: 'Sliding along the straight transversal keeps the exact same slant at the lower line.',
          caption: `The corresponding angle below is also {proven:${m.corresponding}°}, with {stays:${m.supplementary}°} beside it.`,
        },
      ],
    };
  }, 3),

  // 8.2 Mistake micro-board (preserved ID)
  defineBoard({
    id: 'ch08-parallel-trap',
    chapter: 8,
    sectionCode: '8.2',
    kind: 'mistake',
    schoolTopicCodes: [],
    misconceptionIds: ['co-interior-as-equal'],
    ctaLabel: 'See why co-interior angles add to 180°',
  }, v => {
    const m = ch08Model(v);
    return {
      title: 'Never assume lines are parallel or co-interior angles are equal',
      sayBack: 'Check for parallel arrows first, and remember co-interior C-angles add to 180° instead of matching.',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        return drawAngleDiagram({
          banner: i === 0
            ? `CO-INTERIOR ANGLES ARE NOT EQUAL (${m.givenAngle}° + ${m.givenAngle}° ≠ 180°)`
            : `PARALLEL ARROWS → C-ANGLES SUM TO 180° (${m.givenAngle}° + ${m.coInterior}°)`,
          lines: [
            { x1: 48, y1: 102, x2: 392, y2: i === 0 ? 116 : 102, role: i === 0 ? 'moves' : 'proven', width: 2.5 },
            { x1: 48, y1: 196, x2: 392, y2: 196, role: 'given', width: 2.5 },
            { x1: 274, y1: 64, x2: 162, y2: 236, role: 'ink', width: 2.2 },
          ],
          arcs: i === 0
            ? [
                { cx: 249, cy: 109, r: 26, startDeg: 123, endDeg: 180, role: 'given', label: `${m.givenAngle}°` },
                { cx: 188, cy: 196, r: 26, startDeg: -57, endDeg: -180, role: 'moves', label: `${m.givenAngle}°?` },
              ]
            : [
                { cx: 249, cy: 102, r: 26, startDeg: 123, endDeg: 180, role: 'given', label: `${m.givenAngle}°` },
                { cx: 188, cy: 196, r: 26, startDeg: -57, endDeg: -180, role: 'proven', label: `${m.coInterior}°`, animate: true },
              ],
          labels: i === 0
            ? [{ x: 316, y: 152, text: `No arrows → ${m.givenAngle}° ≠ ${m.tiltedAngle}°`, role: 'moves', size: 11.5 }]
            : [
                { x: 374, y: 94, text: '≫', role: 'proven' },
                { x: 374, y: 188, text: '≫', role: 'proven' },
                { x: 318, y: 152, text: `${m.givenAngle}° + ${m.coInterior}° = 180°`, role: 'proven', size: 11.5 },
              ],
        }, pose);
      },
      steps: [
        {
          id: 'pt1',
          label: 'Watch out: tilted lines or calling C-angles equal fails',
          kind: 'mistake',
          math: `{given:${m.givenAngle}°} + {moves:${m.givenAngle}°} != 180°`,
          reason: 'One C-corner is acute and its partner is obtuse, and without arrows the lines may tilt.',
          caption: `Copying {moves:${m.givenAngle}°} into the other C-corner breaks the 180° straight-line sum.`,
        },
        {
          id: 'pt2',
          label: 'Verify parallel arrows, then subtract from 180°',
          kind: 'answer',
          math: `180° − {given:${m.givenAngle}°} = {proven:${m.coInterior}°}`,
          reason: 'With matching arrows (≫), co-interior C-angles always fold together into 180°.',
          caption: `With parallel arrows marked, the co-interior angle is {proven:${m.coInterior}°}.`,
        },
      ],
    };
  }, 3),

  // 8.3 Parallel angles Z and C (preserved ID + schoolTopicCodes + predict-gate)
  defineBoard({
    id: 'ch08-parallel-angles',
    chapter: 8,
    sectionCode: '8.3',
    kind: 'example',
    schoolTopicCodes: ['8.1'],
  }, v => {
    const m = ch08Model(v);
    return {
      title: 'Find alternate (Z) and co-interior (C) angles',
      prompt: 'Two {given:parallel lines} cut by a {moves:crossing line} lock matching and supplementary angles together.',
      sayBack: 'Between parallel lines, Z-angles are equal and C-angles add to 180°.',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        return drawAngleDiagram({
          banner: i === 0
            ? `ALTERNATE (Z) ANGLES ARE EQUAL: ${m.givenAngle}° = ${m.alternate}°`
            : i === 1
              ? `PREDICT THE INSIDE C-ANGLE BESIDE ${m.givenAngle}°`
              : `CO-INTERIOR (C) ANGLES SUM TO 180°: 180° − ${m.givenAngle}° = ${m.coInterior}°`,
          lines: [
            { x1: 48, y1: 102, x2: 392, y2: 102, role: 'given', width: 2.5 },
            { x1: 48, y1: 196, x2: 392, y2: 196, role: 'given', width: 2.5 },
            { x1: 274, y1: 64, x2: 162, y2: 236, role: 'moves', width: 2.4 },
          ],
          arcs: [
            { cx: 249, cy: 102, r: 28, startDeg: 123, endDeg: 180, role: 'given', label: `${m.givenAngle}°` },
            ...(i === 0 ? [{ cx: 188, cy: 196, r: 28, startDeg: 0, endDeg: -57, role: 'proven', label: `${m.alternate}°`, animate: true }] : []),
            ...(i === 1 ? [{ cx: 188, cy: 196, r: 28, startDeg: -57, endDeg: -180, role: 'moves', label: '?', animate: true }] : []),
            ...(i >= 2 ? [{ cx: 188, cy: 196, r: 28, startDeg: -57, endDeg: -180, role: 'stays', label: `${m.coInterior}°`, animate: true }] : []),
          ],
          labels: [{ x: 374, y: 94, text: '≫', role: 'given' }, { x: 374, y: 188, text: '≫', role: 'given' }],
        }, pose);
      },
      steps: [
        {
          id: 'a1',
          label: 'Alternate (Z) angles match',
          math: `{given:${m.givenAngle}°} = {proven:${m.alternate}°}`,
          reason: 'Sliding along the crossing line turns the Z-corner cleanly onto its twin.',
          caption: `The Z-corner matches directly: {proven:${m.alternate}°}.`,
        },
        {
          id: 'a-pred',
          kind: 'predict-gate',
          label: 'Predict the co-interior (C) angle',
          math: `{given:${m.givenAngle}°} + ? = 180°`,
          reason: 'Both C-angles sit on the same side of the crossing line.',
          caption: `Before we calculate, predict the co-interior angle paired with {given:${m.givenAngle}°}.`,
          predict: {
            prompt: `What is the co-interior (C) angle paired with ${m.givenAngle}°?`,
            choices: [
              { id: 'c1', label: `${m.givenAngle}°`, role: 'moves', isCorrect: false, feedback: `That matches the Z-angle, not the wider obtuse C-angle.` },
              { id: 'c2', label: `${m.coInterior}°`, role: 'proven', isCorrect: true, feedback: `Yes: ${m.givenAngle}° + ${m.coInterior}° = 180° inside the C-shape.` },
              { id: 'c3', label: `${90 - m.givenAngle}°`, role: 'stays', isCorrect: false, feedback: `Co-interior angles sum to 180°, not 90°.` },
            ],
          },
        },
        {
          id: 'a2',
          label: 'Co-interior (C) angles make a straight line',
          kind: 'answer',
          math: `{given:${m.givenAngle}°} + {stays:${m.coInterior}°} = {proven:180°}`,
          reason: 'Together the two inside C-angles fold into a half-turn of 180°.',
          caption: `Inside the C-shape: 180° − ${m.givenAngle}° = {stays:${m.coInterior}°}.`,
        },
      ],
    };
  }, 3),

  // 8.4 Why a triangle's angles make 180°
  defineBoard({
    id: 'ch08-triangle-sum',
    chapter: 8,
    sectionCode: '8.4',
    kind: 'example',
    schoolTopicCodes: [],
  }, v => {
    const m = ch08TriangleSumModel(v);
    return {
      title: `Find the third angle of a ${m.a}° and ${m.b}° triangle`,
      prompt: `A parallel line across the top vertex brings {given:${m.a}°} and {moves:${m.b}°} beside the top corner.`,
      sayBack: 'A proof gives a reason for every step, so its fact holds for every triangle.',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        return drawShapeGeometry({
          banner: i === 0
            ? `PARALLEL LINE AT TOP COPIES ${m.a}° AND ${m.b}° BY Z-ANGLES`
            : `STRAIGHT LINE AT TOP: 180° − ${m.a}° − ${m.b}° = ${m.c}°`,
          polygons: [{ points: [[96, 206], [344, 206], [234, 96]], role: 'given', fillOpacity: 0.14 }],
          lines: [
            { x1: 112, y1: 96, x2: 356, y2: 96, role: 'stays', dashed: true, width: 2.2 },
          ],
          labels: [
            { x: 138, y: 196, text: `${m.a}°`, role: 'given', size: 13 },
            { x: 304, y: 196, text: `${m.b}°`, role: 'moves', size: 13 },
            { x: 188, y: 88, text: `${m.a}°`, role: 'given', size: 12 },
            { x: 278, y: 88, text: `${m.b}°`, role: 'moves', size: 12 },
            { x: 234, y: 128, text: i >= 1 ? `${m.c}°` : '?', role: 'proven', size: 14 },
          ],
        }, pose);
      },
      steps: [
        {
          id: 'ts1',
          label: 'Add the two known angles',
          math: `{given:${m.a}°} + {moves:${m.b}°} = {stays:${m.sumTwo}°}`,
          reason: 'Alternate angles move both base angles up onto the straight line at the top.',
          caption: `The two base angles combine to {stays:${m.sumTwo}°}.`,
        },
        {
          id: 'ts2',
          label: 'Subtract from 180° for the third angle',
          kind: 'answer',
          math: `180° − {stays:${m.sumTwo}°} = {proven:${m.c}°}`,
          reason: 'All three angles meet on a straight line of 180° in every triangle.',
          caption: `The third angle is 180° − ${m.sumTwo}° = {proven:${m.c}°}.`,
        },
      ],
    };
  }, 3),

  // 8.5 The angle outside a triangle
  defineBoard({
    id: 'ch08-exterior-angle',
    chapter: 8,
    sectionCode: '8.5',
    kind: 'example',
    schoolTopicCodes: [],
  }, v => {
    const m = ch08ExteriorAngleModel(v);
    return {
      title: `Find the exterior angle from ${m.a}° and ${m.b}°`,
      prompt: `Extend one base side past the corner. The outside turn equals {given:${m.a}°} + {moves:${m.b}°}.`,
      sayBack: 'An exterior angle of a triangle equals the two angles at the other corners added together.',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        return drawShapeGeometry({
          banner: i === 0
            ? `TWO REMOTE CORNERS: ${m.a}° AND ${m.b}°`
            : `EXTERIOR ANGLE = ${m.a}° + ${m.b}° = ${m.ext}° (INSIDE = ${m.third}°)`,
          polygons: [{ points: [[78, 198], [268, 198], [186, 94]], role: 'given', fillOpacity: 0.14 }],
          lines: [
            { x1: 268, y1: 198, x2: 382, y2: 198, role: 'proven', width: 2.6, animate: true },
          ],
          labels: [
            { x: 118, y: 186, text: `${m.a}°`, role: 'given', size: 13 },
            { x: 186, y: 126, text: `${m.b}°`, role: 'moves', size: 13 },
            { x: 240, y: 186, text: `${m.third}°`, role: 'stays', size: 12.5 },
            { x: 322, y: 178, text: i >= 1 ? `Exterior = ${m.ext}°` : 'Exterior = ?', role: 'proven', size: 13.5 },
          ],
        }, pose);
      },
      steps: [
        {
          id: 'ex1',
          label: 'Add the two opposite interior angles',
          math: `{given:${m.a}°} + {moves:${m.b}°} = {proven:${m.ext}°}`,
          reason: 'Both the exterior angle and the two other corners complete 180° with the third corner.',
          caption: `Adding the two opposite corners gives {proven:${m.ext}°}.`,
        },
        {
          id: 'ex2',
          label: 'Check with the third corner on the straight line',
          kind: 'answer',
          math: `180° − {proven:${m.ext}°} = {stays:${m.third}°},   ${m.a}° + ${m.b}° + {stays:${m.third}°} = 180°`,
          reason: 'The straight-line check confirms all three inside angles sum to 180°.',
          caption: `The third angle is {stays:${m.third}°}, checking out cleanly to 180°.`,
        },
      ],
    };
  }, 3),

  // 8.6 Regular polygon exterior & interior angles (preserved ID)
  defineBoard({
    id: 'ch08-polygon-turns',
    chapter: 8,
    sectionCode: '8.6',
    kind: 'example',
    schoolTopicCodes: [],
  }, v => {
    const m = ch08Model(v);
    return {
      title: `Find each corner angle of a regular ${m.polyName}`,
      prompt: `Walk all the way around {given:${m.pentSides} equal corners}: your outside turns add to {stays:360°}.`,
      sayBack: 'Outside turns around any polygon always sum to 360°, and each inside corner is 180° minus the outside turn.',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        const cx = 220, cy = 158, r = 64;
        const pts = Array.from({ length: m.pentSides }, (_, k) => {
          const a = -Math.PI / 2 + (k * 2 * Math.PI) / m.pentSides;
          return [Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r)];
        });
        const dx = pts[1][0] - pts[0][0];
        const dy = pts[1][1] - pts[0][1];
        const len = Math.hypot(dx, dy) || 1;
        const extX = Math.round(pts[1][0] + (dx / len) * 42);
        const extY = Math.round(pts[1][1] + (dy / len) * 42);
        return drawShapeGeometry({
          banner: i === 0
            ? `${m.pentSides} EQUAL OUTSIDE TURNS = 360° → ${m.pentExt}° EACH`
            : `INSIDE CORNER = 180° − ${m.pentExt}° = ${m.pentInt}°`,
          polygons: [{ points: pts, role: 'given', fillOpacity: 0.16 }],
          lines: [{ x1: pts[0][0], y1: pts[0][1], x2: extX, y2: extY, role: 'moves', dashed: true }],
          labels: [
            { x: Math.min(392, extX + 28), y: Math.max(76, extY - 8), text: `Turn ${m.pentExt}°`, role: 'moves', size: 12 },
            ...(i >= 1 ? [{ x: cx, y: cy + 6, text: `Inside = ${m.pentInt}°`, role: 'proven', size: 14 }] : []),
          ],
        }, pose);
      },
      steps: [
        {
          id: 'pg1',
          label: `Divide one full turn (360°) by ${m.pentSides} corners`,
          math: `\\frac{{stays:360°}}{{given:${m.pentSides}}} = {moves:${m.pentExt}°}`,
          reason: 'Walking around a closed shape turns you one full circle: 360°.',
          caption: `Each outside turn of a regular ${m.polyName} is {moves:${m.pentExt}°}.`,
        },
        {
          id: 'pg2',
          label: 'Subtract from 180° for the inside angle',
          kind: 'answer',
          math: `180° − {moves:${m.pentExt}°} = {proven:${m.pentInt}°}`,
          reason: 'The outside turn and inside corner meet on a straight line of 180°.',
          caption: `Every inside angle of a regular ${m.polyName} is {proven:${m.pentInt}°}.`,
        },
      ],
    };
  }, 3),

  // 8.6 Mistake: confusing 360°/n (exterior) with the interior angle
  defineBoard({
    id: 'ch08-polygon-angle-trap',
    chapter: 8,
    sectionCode: '8.6',
    kind: 'mistake',
    schoolTopicCodes: [],
    misconceptionIds: ['interior-for-exterior'],
    ctaLabel: 'See why 360° ÷ n gives the outside turn',
  }, v => {
    const m = ch08Model(v);
    return {
      title: `Why 360° ÷ ${m.pentSides} is the outside turn, not the inside corner`,
      sayBack: '360° divided by n gives the exterior turn; subtract it from 180° to get the interior corner.',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        const cx = 200, cy = 158, r = 62;
        const pts = Array.from({ length: m.pentSides }, (_, k) => {
          const a = -Math.PI / 2 + (k * 2 * Math.PI) / m.pentSides;
          return [Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r)];
        });
        return drawShapeGeometry({
          banner: i === 0
            ? `CALLING INSIDE CORNER ${m.pentExt}° IS TOO SHARP`
            : `OUTSIDE TURN = ${m.pentExt}° → INSIDE CORNER = ${m.pentInt}°`,
          polygons: [{ points: pts, role: i === 0 ? 'moves' : 'proven', fillOpacity: 0.16 }],
          lines: [{ x1: pts[0][0], y1: pts[0][1], x2: pts[1][0] + 44, y2: pts[1][1] + 22, role: 'stays', dashed: true }],
          labels: [
            { x: 334, y: 122, text: `Outside = ${m.pentExt}°`, role: 'stays', size: 12 },
            { x: cx, y: cy + 5, text: i === 0 ? `${m.pentExt}° inside? Wrong` : `Inside = ${m.pentInt}°`, role: i === 0 ? 'moves' : 'proven', size: 13 },
          ],
        }, pose);
      },
      steps: [
        {
          id: 'pat1',
          label: `Using 360° ÷ ${m.pentSides} as the inside angle is wrong`,
          kind: 'mistake',
          math: `\\text{Inside angle} != \\frac{360°}{${m.pentSides}} = {moves:${m.pentExt}°}`,
          reason: `A regular ${m.polyName} has wide obtuse corners, not sharp ${m.pentExt}° corners.`,
          caption: `{moves:${m.pentExt}°} is how much you turn outside at each corner, not the angle inside.`,
        },
        {
          id: 'pat2',
          label: 'Subtract the outside turn from 180°',
          kind: 'answer',
          math: `\\text{Inside} = 180° − {stays:${m.pentExt}°} = {proven:${m.pentInt}°}`,
          reason: 'Inside and outside angles share a straight line of 180°.',
          caption: `Subtracting {stays:${m.pentExt}°} from 180° gives the true inside angle {proven:${m.pentInt}°}.`,
        },
      ],
    };
  }, 3),

  // 8.7 Midpoint between two points
  defineBoard({
    id: 'ch08-midpoint',
    chapter: 8,
    sectionCode: '8.7',
    kind: 'example',
    schoolTopicCodes: [],
  }, v => {
    const m = ch08MidpointModel(v);
    const ptStr = ([x, y]) => `(${fmtNum(x)}, ${fmtNum(y)})`;
    return {
      title: `Find the midpoint of ${ptStr(m.A)} and ${ptStr(m.B)}`,
      prompt: `Average the two {given:x-coordinates}, then average the two {moves:y-coordinates}.`,
      sayBack: 'A midpoint averages the x-coordinates of the ends, then their y-coordinates.',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        return drawCoordGraph({
          banner: i === 0
            ? `AVERAGE x: (${fmtNum(m.A[0])} + ${fmtNum(m.B[0])}) ÷ 2 = ${fmtNum(m.M[0])}`
            : `MIDPOINT M = ${ptStr(m.M)} HALFWAY BETWEEN A AND B`,
          xMin: -5,
          xMax: 7,
          yMin: -3,
          yMax: 7,
          xTicks: [-4, -2, 0, 2, 4, 6],
          yTicks: [-2, 0, 2, 4, 6],
          curves: [{ points: [m.A, m.B], role: 'given', width: 2.5 }],
          points: [
            { x: m.A[0], y: m.A[1], role: 'given', label: `A${ptStr(m.A)}`, dx: 8, dy: -8 },
            { x: m.B[0], y: m.B[1], role: 'moves', label: `B${ptStr(m.B)}`, dx: -52, dy: 16 },
            ...(i >= 1 ? [{ x: m.M[0], y: m.M[1], fromX: m.A[0], fromY: m.A[1], role: 'proven', label: `M${ptStr(m.M)}`, dx: 10, dy: -8 }] : []),
          ],
        }, pose);
      },
      steps: [
        {
          id: 'mp1',
          label: 'Average the two x-coordinates',
          math: `x_M = \\frac{{given:${fmtNum(m.A[0])}} + {moves:${fmtNum(m.B[0])}}}{2} = \\frac{${fmtNum(m.sumX)}}{2} = {proven:${fmtNum(m.M[0])}}`,
          reason: 'Halfway across is the mean of the left and right x-values.',
          caption: `Averaging the x-coordinates gives {proven:${fmtNum(m.M[0])}}.`,
        },
        {
          id: 'mp2',
          label: 'Average the two y-coordinates',
          kind: 'answer',
          math: `y_M = \\frac{{given:${fmtNum(m.A[1])}} + {moves:${fmtNum(m.B[1])}}}{2} = {proven:${fmtNum(m.M[1])}}  ->  M = {proven:${ptStr(m.M)}}`,
          reason: 'Halfway up is the mean of the two y-values.',
          caption: `Averaging the y-coordinates gives {proven:${fmtNum(m.M[1])}}, so the midpoint is {proven:${ptStr(m.M)}}.`,
        },
      ],
    };
  }, 3),
];
