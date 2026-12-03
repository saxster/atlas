// Chapter 11 worked-example & misconception micro-boards (Moving & Resizing Shapes).
import { drawShapeGeometry, drawTransformGrid, fmtNum } from '@saxster/atlas/board_diagrams.js';
import { defineBoard } from './factory.js';
import {
  ch11Model,
  ch11TranslationModel,
  ch11ColumnVectorModel,
  ch11ReflectionModel,
  ch11RotationModel,
  ch11SymmetryModel,
  ch11EnlargeCentreModel,
  ch11TransformTrapModel,
  ch11SimilarShapesModel,
} from '../models/vol3.js';

const ptStr = ([x, y]) => `(${fmtNum(x)}, ${fmtNum(y)})`;

export const CH11_BOARDS = [
  // 11.1 Sliding a shape (translation)
  defineBoard({
    id: 'ch11-translation',
    chapter: 11,
    sectionCode: '11.1',
    kind: 'example',
    schoolTopicCodes: [],
  }, v => {
    const m = ch11TranslationModel(v);
    return {
      title: `Translate a triangle ${m.dx} right and ${m.dy} up`,
      prompt: `Slide every corner {moves:${m.dx} right} and {moves:${m.dy} up}. Size, shape, and direction stay unchanged.`,
      sayBack: 'A translation slides every point of a shape by the same amount. Its shape, its size and the way it faces stay the same.',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        return drawTransformGrid({
          banner: i === 0
            ? `CORNER ${ptStr(m.tri[0])} SLIDES BY (+${m.dx}, +${m.dy}) → ${ptStr(m.img[0])}`
            : `ALL THREE CORNERS SLIDE TOGETHER → CONGRUENT IMAGE`,
          ox: 170,
          oy: 186,
          scale: 22,
          object: m.tri,
          objectLabel: 'A',
          image: i >= 1 ? m.img : m.tri,
          imageLabel: i >= 1 ? "A'" : '',
          imageRole: 'proven',
        }, pose);
      },
      steps: [
        {
          id: 'tl1',
          label: `Slide the first corner ${ptStr(m.tri[0])}`,
          math: `{given:${ptStr(m.tri[0])}} + ({moves:${m.dx}}, {moves:${m.dy}}) = {proven:${ptStr(m.img[0])}}`,
          reason: `Add ${m.dx} to the x-coordinate and ${m.dy} to the y-coordinate.`,
          caption: `The corner {given:${ptStr(m.tri[0])}} slides to {proven:${ptStr(m.img[0])}}.`,
        },
        {
          id: 'tl2',
          label: 'Apply the same slide to every corner',
          kind: 'answer',
          math: `${ptStr(m.tri[1])} -> {proven:${ptStr(m.img[1])}},   ${ptStr(m.tri[2])} -> {proven:${ptStr(m.img[2])}}`,
          reason: 'Moving every corner by the same step preserves side lengths and orientation.',
          caption: `All corners shift together to {proven:${ptStr(m.img[0])}}, {proven:${ptStr(m.img[1])}}, and {proven:${ptStr(m.img[2])}}.`,
        },
      ],
    };
  }, 3),

  // 11.2 Two numbers for a slide (column vector)
  defineBoard({
    id: 'ch11-column-vector',
    chapter: 11,
    sectionCode: '11.2',
    kind: 'example',
    schoolTopicCodes: [],
  }, v => {
    const m = ch11ColumnVectorModel(v);
    const triObj = [m.p, [m.p[0] + 1, m.p[1]], [m.p[0], m.p[1] + 1]];
    const triImg = triObj.map(([x, y]) => [x + m.dx, y + m.dy]);
    return {
      title: `Slide ${ptStr(m.p)} by column vector (${fmtNum(m.dx)}, ${fmtNum(m.dy)})`,
      prompt: `The top number {moves:${fmtNum(m.dx)}} slides across, and the bottom number {stays:${fmtNum(m.dy)}} slides up.`,
      sayBack: 'A column vector has the step across on top and the step up below. Add them to a point’s coordinates to slide it.',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        return drawTransformGrid({
          banner: i === 0
            ? `START AT ${ptStr(m.p)} · STEP ACROSS ${fmtNum(m.dx)}, UP ${fmtNum(m.dy)}`
            : `NEW POSITION = (${fmtNum(m.p[0])} + ${fmtNum(m.dx)}, ${fmtNum(m.p[1])} + ${fmtNum(m.dy)}) = ${ptStr(m.q)}`,
          ox: 160,
          oy: 220,
          scale: 20,
          object: triObj,
          objectLabel: 'P',
          image: i >= 1 ? triImg : triObj,
          imageLabel: i >= 1 ? "P'" : '',
          imageRole: 'proven',
        }, pose);
      },
      steps: [
        {
          id: 'cv1',
          label: 'Add the top number to the x-coordinate',
          math: `x' = {given:${fmtNum(m.p[0])}} + {moves:${fmtNum(m.dx)}} = {proven:${fmtNum(m.q[0])}}`,
          reason: 'The top entry of a column vector controls horizontal movement.',
          caption: `Adding {moves:${fmtNum(m.dx)}} across moves x from ${fmtNum(m.p[0])} to {proven:${fmtNum(m.q[0])}}.`,
        },
        {
          id: 'cv2',
          label: 'Add the bottom number to the y-coordinate',
          kind: 'answer',
          math: `y' = {given:${fmtNum(m.p[1])}} + {stays:${fmtNum(m.dy)}} = {proven:${fmtNum(m.q[1])}}  ->  {proven:${ptStr(m.q)}}`,
          reason: 'The bottom entry controls vertical movement.',
          caption: `Adding {stays:${fmtNum(m.dy)}} up lands cleanly at {proven:${ptStr(m.q)}}.`,
        },
      ],
    };
  }, 3),

  // 11.3 Mirror images (reflection)
  defineBoard({
    id: 'ch11-reflection',
    chapter: 11,
    sectionCode: '11.3',
    kind: 'example',
    schoolTopicCodes: [],
  }, v => {
    const m = ch11ReflectionModel(v);
    return {
      title: `Reflect ${ptStr(m.pt)} across the x-axis`,
      prompt: `Count straight to the {stays:mirror line (y = 0)}, then go the same distance on the far side.`,
      sayBack: 'A reflection sends each point to the far side of the mirror line, the same distance away, measured straight across.',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        return drawTransformGrid({
          banner: i === 0
            ? `${ptStr(m.pt)} IS ${m.pt[1]} SQUARE ABOVE THE X-AXIS MIRROR`
            : `MIRROR IMAGE LANDS ${m.pt[1]} BELOW → ${ptStr(m.q)}`,
          ox: 220,
          oy: 156,
          scale: 22,
          mirrorLine: [[-7, 0], [7, 0]],
          mirrorLabel: 'Mirror (x-axis)',
          object: m.tri,
          objectLabel: 'A',
          image: i >= 1 ? m.img : m.tri,
          imageLabel: i >= 1 ? "A'" : '',
          imageRole: 'proven',
        }, pose);
      },
      steps: [
        {
          id: 'rf1',
          label: 'Measure straight down to the x-axis mirror',
          math: `\\text{Height above mirror} = {given:${m.pt[1]}}`,
          reason: 'Measure at right angles to the mirror line; x stays fixed.',
          caption: `${ptStr(m.pt)} sits {given:${m.pt[1]}} unit above the x-axis.`,
        },
        {
          id: 'rf2',
          label: 'Step the same distance on the far side',
          kind: 'answer',
          math: `{given:${ptStr(m.pt)}}  ->  {proven:${ptStr(m.q)}}`,
          reason: 'Crossing the x-axis flips the sign of y while keeping x identical.',
          caption: `Going ${m.pt[1]} below the mirror lands at {proven:${ptStr(m.q)}}.`,
        },
      ],
    };
  }, 3),

  // 11.4 Turning about a point (rotation 90° anticlockwise)
  defineBoard({
    id: 'ch11-rotation',
    chapter: 11,
    sectionCode: '11.4',
    kind: 'example',
    schoolTopicCodes: [],
  }, v => {
    const m = ch11RotationModel(v);
    return {
      title: `Rotate ${ptStr(m.pt)} by 90° anticlockwise about (0, 0)`,
      prompt: `Turn the step {given:${m.pt[0]} right, ${m.pt[1]} up} a quarter turn anticlockwise around {proven:(0, 0)}.`,
      sayBack: 'A rotation turns every point about one centre through the same angle. Describe it by its centre, its angle and its direction.',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        return drawTransformGrid({
          banner: i === 0
            ? `START: ${ptStr(m.pt)} (${m.pt[0]} RIGHT, ${m.pt[1]} UP FROM CENTRE)`
            : `90° ANTICLOCKWISE TURN → ${ptStr(m.q)} (${m.pt[1]} LEFT, ${m.pt[0]} UP)`,
          ox: 220,
          oy: 196,
          scale: 24,
          centre: [0, 0],
          centreLabel: '(0, 0)',
          object: m.tri,
          objectLabel: 'A',
          image: i >= 1 ? m.img : m.tri,
          imageLabel: i >= 1 ? "A'" : '',
          imageRole: 'proven',
        }, pose);
      },
      steps: [
        {
          id: 'ro1',
          label: 'Read the L-step from centre (0, 0)',
          math: `\\text{Step from } (0,0) = {given:${m.pt[0]}\\text{ right, } ${m.pt[1]}\\text{ up}}`,
          reason: 'Rotating the L-shaped step makes quarter turns easy to track.',
          caption: `From (0, 0), reach ${ptStr(m.pt)} by going {given:${m.pt[0]} right} and {given:${m.pt[1]} up}.`,
        },
        {
          id: 'ro2',
          label: 'Turn the L-step 90° anticlockwise',
          kind: 'answer',
          math: `{given:(${m.pt[0]}, ${m.pt[1]})}  ->  {proven:${ptStr(m.q)}}`,
          reason: 'Right turns into up, and up turns into left on a 90° anticlockwise turn.',
          caption: `${m.pt[0]} right becomes ${m.pt[0]} up, and ${m.pt[1]} up becomes ${m.pt[1]} left: {proven:${ptStr(m.q)}}.`,
        },
      ],
    };
  }, 3),

  // 11.5 Shapes that fit themselves (symmetry)
  defineBoard({
    id: 'ch11-symmetry',
    chapter: 11,
    sectionCode: '11.5',
    kind: 'example',
    schoolTopicCodes: [],
  }, v => {
    const m = ch11SymmetryModel(v);
    return {
      title: `Count mirror lines and turn order of a ${m.name}`,
      prompt: `Count every {moves:mirror fold} and count how often a {proven:full 360° turn} fits the shape onto itself.`,
      sayBack: 'A line of symmetry flips a shape onto itself. The order of rotational symmetry counts how often it fits in one full turn.',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        const poly = m.lines === 2
          ? [[124, 108], [316, 108], [316, 204], [124, 204]]
          : m.lines === 3
            ? [[220, 88], [308, 212], [132, 212]]
            : [[154, 90], [286, 90], [286, 222], [154, 222]];
        const lines = m.lines === 2
          ? [
              { x1: 220, y1: 86, x2: 220, y2: 226, role: 'moves', dashed: true },
              { x1: 98, y1: 156, x2: 342, y2: 156, role: 'moves', dashed: true },
            ]
          : m.lines === 3
            ? [
                { x1: 220, y1: 72, x2: 220, y2: 226, role: 'moves', dashed: true },
                { x1: 118, y1: 222, x2: 274, y2: 140, role: 'moves', dashed: true },
                { x1: 322, y1: 222, x2: 166, y2: 140, role: 'moves', dashed: true },
              ]
            : [
                { x1: 220, y1: 74, x2: 220, y2: 238, role: 'moves', dashed: true },
                { x1: 134, y1: 156, x2: 306, y2: 156, role: 'moves', dashed: true },
                { x1: 138, y1: 74, x2: 302, y2: 238, role: 'moves', dashed: true },
                { x1: 302, y1: 74, x2: 138, y2: 238, role: 'moves', dashed: true },
              ];
        return drawShapeGeometry({
          banner: i === 0
            ? `${m.name.toUpperCase()}: ${m.lines} LINES OF SYMMETRY`
            : `FITS EVERY ${m.turnDeg}° → ROTATIONAL SYMMETRY ORDER ${m.rotOrder}`,
          polygons: [{ points: poly, role: 'given', fillOpacity: 0.16 }],
          lines,
          labels: [
            { x: 368, y: 122, text: `${m.lines} mirror lines`, role: 'moves', size: 12 },
            ...(i >= 1 ? [{ x: 368, y: 176, text: `Order = ${m.rotOrder}`, role: 'proven', size: 13.5 }] : []),
          ],
        }, pose);
      },
      steps: [
        {
          id: 'sy1',
          label: 'Count every fold line that matches both halves',
          math: `\\text{Lines of symmetry} = {moves:${m.lines}}`,
          reason: `Folding a ${m.name} along any of these ${m.lines} lines maps every corner onto a matching corner.`,
          caption: `A ${m.name} has {moves:${m.lines} lines of symmetry}.`,
        },
        {
          id: 'sy2',
          label: 'Count how many times it fits in one full turn',
          kind: 'answer',
          math: `\\frac{360°}{${m.turnDeg}°} = {proven:${m.rotOrder}}   (\\text{order } {proven:${m.rotOrder}})`,
          reason: `Turning by ${m.turnDeg}° fits the shape cleanly back onto its outline.`,
          caption: `It fits every ${m.turnDeg}°, so its rotational symmetry order is {proven:${m.rotOrder}}.`,
        },
      ],
    };
  }, 3),

  // 11.6 Growing from a point (enlargement from centre)
  defineBoard({
    id: 'ch11-enlarge-centre',
    chapter: 11,
    sectionCode: '11.6',
    kind: 'example',
    schoolTopicCodes: [],
  }, v => {
    const m = ch11EnlargeCentreModel(v);
    const triObj = [[m.pt[0] - 1, m.pt[1] - 1], [m.pt[0], m.pt[1] - 1], m.pt];
    const triImg = triObj.map(([x, y]) => [x * m.k, y * m.k]);
    return {
      title: `Enlarge P${ptStr(m.pt)} by scale factor ${m.k} about (0, 0)`,
      prompt: `Multiply the step from {proven:centre (0, 0)} by scale factor {moves:${m.k}} (and try {stays:½} to shrink).`,
      sayBack: 'An enlargement multiplies every distance from its centre by the scale factor. The image keeps its shape and the way it faces.',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        return drawTransformGrid({
          banner: i === 0
            ? `P${ptStr(m.pt)} × SCALE FACTOR ${m.k} → P'${ptStr(m.q)}`
            : `SCALE FACTOR ½ SHRINKS P${ptStr(m.pt)} → ${ptStr(m.qHalf)}`,
          ox: 112,
          oy: 224,
          scale: 22,
          centre: m.c,
          centreLabel: 'C(0, 0)',
          object: triObj,
          objectLabel: 'P',
          image: i >= 1 ? triImg : triObj,
          imageLabel: i >= 1 ? "P'" : '',
          imageRole: 'proven',
        }, pose);
      },
      steps: [
        {
          id: 'ec1',
          label: `Multiply the step from C(0, 0) by k = ${m.k}`,
          math: `{given:${ptStr(m.pt)}} × {moves:${m.k}} = {proven:${ptStr(m.q)}}`,
          reason: `Distance across and distance up from C both multiply by ${m.k}.`,
          caption: `From C(0, 0), P${ptStr(m.pt)} enlarges to {proven:P'${ptStr(m.q)}}.`,
        },
        {
          id: 'ec2',
          label: 'Compare with fractional scale factor ½',
          kind: 'answer',
          math: `k = \\frac{1}{2}  ->  {stays:${ptStr(m.qHalf)}}`,
          reason: 'A scale factor between 0 and 1 pulls the shape halfway back toward the centre.',
          caption: `With scale factor ½, P moves halfway to C at {stays:${ptStr(m.qHalf)}}.`,
        },
      ],
    };
  }, 3),

  // 11.6 Mistake micro-board (centre ignored / wrong mirror / wrong turn direction)
  defineBoard({
    id: 'ch11-transform-trap',
    chapter: 11,
    sectionCode: '11.6',
    kind: 'mistake',
    schoolTopicCodes: [],
    misconceptionIds: ['centre-ignored', 'wrong-mirror-line', 'wrong-turn-direction'],
    ctaLabel: 'See why the centre and mirror stay fixed',
  }, v => {
    const m = ch11TransformTrapModel(v);
    const triObj = [m.pt, [m.pt[0] + 1, m.pt[1]], [m.pt[0], m.pt[1] + 1]];
    const triWrong = triObj.map(([x, y]) => [x * m.k, y * m.k]);
    const triTrue = triObj.map(([x, y]) => [m.c[0] + m.k * (x - m.c[0]), m.c[1] + m.k * (y - m.c[1])]);
    return {
      title: `Never ignore the centre C${ptStr(m.c)} when enlarging`,
      sayBack: 'Measure from the stated centre (or mirror line) first, never blindly from the origin.',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        return drawTransformGrid({
          banner: i === 0
            ? `MULTIPLYING RAW COORDS BY ${m.k} GIVES ${ptStr(m.wrongQ)} — IGNORES C${ptStr(m.c)}`
            : `STEP FROM C${ptStr(m.c)} IS (${m.step[0]}, ${m.step[1]}) × ${m.k} → ${ptStr(m.trueQ)} ✓`,
          ox: 82,
          oy: 224,
          scale: 24,
          centre: m.c,
          centreLabel: `C${ptStr(m.c)}`,
          object: triObj,
          objectLabel: 'P',
          image: i === 0 ? triWrong : triTrue,
          imageLabel: i === 0 ? 'Wrong' : "P'",
          imageRole: i === 0 ? 'moves' : 'proven',
        }, pose);
      },
      steps: [
        {
          id: 'tt1',
          label: `Multiplying raw coordinates by ${m.k} ignores C${ptStr(m.c)}`,
          kind: 'mistake',
          math: `${ptStr(m.pt)} × ${m.k} = {moves:${ptStr(m.wrongQ)}}   (\\text{wrong centre})`,
          reason: 'Raw multiplication assumes the centre is (0, 0), shifting the image off target.',
          caption: `Multiplying straight from (0, 0) lands at {moves:${ptStr(m.wrongQ)}}, missing the fixed centre C.`,
        },
        {
          id: 'tt2',
          label: `Scale the step from C${ptStr(m.c)}, then add back to C`,
          kind: 'answer',
          math: `${ptStr(m.c)} + ${m.k} × (${m.step[0]}, ${m.step[1]}) = {proven:${ptStr(m.trueQ)}}`,
          reason: 'Every transformation locks its anchor: centre of enlargement, mirror line, or turn direction.',
          caption: `Doubling the step (${m.step[0]}, ${m.step[1]}) from C${ptStr(m.c)} gives {proven:${ptStr(m.trueQ)}}.`,
        },
      ],
    };
  }, 3),

  // 11.7 Same shape, different size (similar shapes)
  defineBoard({
    id: 'ch11-similar-shapes',
    chapter: 11,
    sectionCode: '11.7',
    kind: 'example',
    schoolTopicCodes: [],
  }, v => {
    const m = ch11SimilarShapesModel(v);
    return {
      title: `Test if ${m.s1.join(', ')} cm and ${m.s2.join(', ')} cm triangles are similar`,
      prompt: `Divide each matching pair of sides. Every ratio must hit the {proven:same scale factor ${fmtNum(m.k)}}.`,
      sayBack: 'Similar shapes have equal angles, and every length in one is the matching length in the other times one scale factor.',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        return drawShapeGeometry({
          banner: i === 0
            ? `CHECK RATIO ON SHORTEST PAIR: ${fmtNum(m.s2[0])} ÷ ${m.s1[0]} = ${fmtNum(m.k)}`
            : `ALL THREE SIDES SCALE BY ×${fmtNum(m.k)} → SIMILAR TRIANGLES`,
          polygons: [
            { points: [[56, 206], [164, 206], [128, 134]], role: 'given', fillOpacity: 0.18 },
            { points: [[224, 206], [386, 206], [332, 98]], role: i >= 1 ? 'proven' : 'moves', fillOpacity: 0.18 },
          ],
          labels: [
            { x: 110, y: 224, text: `${m.s1[2]} cm`, role: 'given', size: 12 },
            { x: 78, y: 162, text: `${m.s1[0]}`, role: 'given', size: 12 },
            { x: 158, y: 162, text: `${m.s1[1]}`, role: 'given', size: 12 },
            { x: 305, y: 224, text: `${fmtNum(m.s2[2])} cm`, role: 'proven', size: 12 },
            { x: 262, y: 146, text: `${fmtNum(m.s2[0])}`, role: 'proven', size: 12 },
            { x: 374, y: 146, text: `${fmtNum(m.s2[1])}`, role: 'proven', size: 12 },
            ...(i >= 1 ? [{ x: 196, y: 126, text: `× ${fmtNum(m.k)}`, role: 'proven', size: 14 }] : []),
          ],
        }, pose);
      },
      steps: [
        {
          id: 'ss1',
          label: 'Find the scale factor from the matching shortest sides',
          math: `k = \\frac{{moves:${fmtNum(m.s2[0])}}}{{given:${m.s1[0]}}} = {stays:${fmtNum(m.k)}}`,
          reason: 'Match shortest with shortest, middle with middle, longest with longest.',
          caption: `The shortest sides scale by {stays:${fmtNum(m.k)}}.`,
        },
        {
          id: 'ss2',
          label: 'Verify every other side uses the same factor',
          kind: 'answer',
          math: `\\frac{${fmtNum(m.s2[1])}}{${m.s1[1]}} = {proven:${fmtNum(m.k)}},   \\frac{${fmtNum(m.s2[2])}}{${m.s1[2]}} = {proven:${fmtNum(m.k)}}`,
          reason: 'All three side ratios match, so the two triangles have identical angles.',
          caption: `Every side multiplies by {proven:${fmtNum(m.k)}}, proving the triangles are similar.`,
        },
      ],
    };
  }, 3),

  // 11.8 Enlargement area k^2 (preserved ID + schoolTopicCodes + predict-gate)
  defineBoard({
    id: 'ch11-enlargement-area',
    chapter: 11,
    sectionCode: '11.8',
    kind: 'example',
    schoolTopicCodes: ['13.5'],
  }, v => {
    const m = ch11Model(v);
    const tileW = m.k === 3 ? 54 : 78;
    const tileH = m.k === 3 ? 42 : 52;
    const tiles = [];
    for (let r = 0; r < m.k; r++) {
      for (let c = 0; c < m.k; c++) {
        const isBase = r === 0 && c === 0;
        const x0 = 76 + c * tileW;
        const y1 = 212 - r * tileH;
        tiles.push({
          points: [[x0, y1 - tileH], [x0 + tileW, y1 - tileH], [x0 + tileW, y1], [x0, y1]],
          role: isBase ? 'given' : 'proven',
          fillOpacity: isBase ? 0.28 : 0.18,
        });
      }
    }
    return {
      title: `Scale every side by k = ${m.k}: what happens to area?`,
      prompt: `Multiplying both {given:width} and {moves:height} by ${m.k} fits {proven:${m.areaFactor} copies} of the original rectangle.`,
      sayBack: 'When lengths scale by k, area scales by k² because both width and height grow by k.',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        return drawShapeGeometry({
          banner: i === 0
            ? `START RECTANGLE: ${m.w} × ${m.h} = ${m.area1}`
            : i === 1
              ? `PREDICT THE NEW AREA FOR SCALE FACTOR k = ${m.k}`
              : `SCALE BY k = ${m.k} → ${m.w2} × ${m.h2} = ${m.area2} (AREA × ${m.areaFactor})`,
          polygons: i < 2 ? [tiles[0]] : tiles,
          labels: [
            { x: 76 + tileW / 2, y: 212 - tileH / 2 + 4, text: `${m.w}×${m.h}=${m.area1}`, role: 'given', size: 11.5 },
            ...(i >= 2 ? [{ x: 344, y: 152, text: `${m.areaFactor} copies → ${m.area2}`, role: 'proven', size: 13.5 }] : []),
          ],
        }, pose);
      },
      steps: [
        {
          id: 'en1',
          label: `Scale both sides by k = ${m.k}`,
          math: `{given:${m.w}} × ${m.k} = ${m.w2},   {given:${m.h}} × ${m.k} = ${m.h2}`,
          reason: `Enlarging multiplies both width and height by ${m.k}.`,
          caption: `Width grows from ${m.w} to ${m.w2}, and height grows from ${m.h} to ${m.h2}.`,
        },
        {
          id: 'en-pred',
          kind: 'predict-gate',
          label: 'Predict the enlarged area',
          math: `{given:${m.area1}} × ? = \\text{New area}`,
          reason: `Think about how many ${m.w} × ${m.h} tiles fit inside ${m.w2} × ${m.h2}.`,
          caption: `Before tiling, predict the new area after scaling every side by ${m.k}.`,
          predict: {
            prompt: `A rectangle has area ${m.area1}. Every side scales by k = ${m.k}. What is the new area?`,
            choices: [
              { id: 'c1', label: `${m.wrongArea}`, role: 'moves', isCorrect: false, feedback: `That multiplies area by k = ${m.k}, scaling one direction instead of both.` },
              { id: 'c2', label: `${m.area2}`, role: 'proven', isCorrect: true, feedback: `Yes: area scales by k² = ${m.areaFactor}, so ${m.area1} × ${m.areaFactor} = ${m.area2}.` },
              { id: 'c3', label: `${m.area1 + m.k}`, role: 'stays', isCorrect: false, feedback: 'Enlargement multiplies dimensions rather than adding k.' },
            ],
          },
        },
        {
          id: 'en2',
          label: `Area multiplies by k² = ${m.areaFactor}`,
          kind: 'answer',
          math: `{given:${m.area1}} × {proven:${m.k}^2} = {proven:${m.area2}}`,
          reason: `${m.areaFactor} copies of the ${m.w} × ${m.h} rectangle tile the enlarged ${m.w2} × ${m.h2} shape.`,
          caption: `Area scales by {proven:${m.k}^2 = ${m.areaFactor}}, growing from ${m.area1} to {proven:${m.area2}}.`,
        },
      ],
    };
  }, 3),

  // 11.8 Mistake micro-board (preserved ID)
  defineBoard({
    id: 'ch11-area-trap',
    chapter: 11,
    sectionCode: '11.8',
    kind: 'mistake',
    schoolTopicCodes: [],
    misconceptionIds: ['area-by-length-factor'],
    ctaLabel: 'See why doubling sides multiplies area by 4',
  }, v => {
    const m = ch11Model(v);
    return {
      title: `Why scaling lengths by ${m.k} does not scale area by ${m.k}`,
      sayBack: 'Length scales by k, but 2D area scales by k × k = k².',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        return drawShapeGeometry({
          banner: i === 0
            ? `ONLY ${m.k} COPIES (${m.wrongArea}) LEAVES UPPER ROWS EMPTY`
            : `ALL ${m.areaFactor} COPIES (${m.area2} = ${m.area1} × ${m.k}²) FILL THE SHAPE ✓`,
          polygons: [
            { points: [[120, 148], [198, 148], [198, 200], [120, 200]], role: 'given', fillOpacity: 0.24 },
            { points: [[198, 148], [276, 148], [276, 200], [198, 200]], role: 'given', fillOpacity: 0.24 },
            { points: [[120, 96], [276, 96], [276, 148], [120, 148]], role: i === 0 ? 'moves' : 'proven', dashed: i === 0, fillOpacity: i === 0 ? 0.1 : 0.24 },
          ],
          labels: [{ x: 198, y: 126, text: i === 0 ? 'Missing top rows' : `All ${m.areaFactor} copies → ${m.area2}`, role: i === 0 ? 'moves' : 'proven', size: 12.5 }],
        }, pose);
      },
      steps: [
        {
          id: 'et1',
          label: `Multiplying area by k = ${m.k} misses the height growth`,
          kind: 'mistake',
          math: `${m.area1} × ${m.k} = {moves:${m.wrongArea}}   (\\text{only one row})`,
          reason: `Using k copies stretches the width while ignoring that height also scaled by ${m.k}.`,
          caption: `Multiplying area by ${m.k} gives {moves:${m.wrongArea}}, leaving the rest of the enlargement empty.`,
        },
        {
          id: 'et2',
          label: 'Multiply area by k²',
          kind: 'answer',
          math: `${m.area1} × {proven:${m.k}^2} = {proven:${m.area2}}`,
          reason: `Both width and height scaled by ${m.k}, so area grows by ${m.k} × ${m.k} = ${m.areaFactor}.`,
          caption: `Square the scale factor: ${m.area1} × {proven:${m.k}^2 = ${m.area2}}.`,
        },
      ],
    };
  }, 3),
];
