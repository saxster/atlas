// Volume III worked-example & misconception micro-boards (Ch 8, Ch 9, Ch 10, Ch 11, Ch 12).
import { drawAngleDiagram, drawShapeGeometry } from '@saxster/atlas/board_diagrams.js';
import { ch08Model, ch09Model, ch10Model, ch11Model, ch12Model } from './model.js';

const M8 = ch08Model();
const M9 = ch09Model();
const M10 = ch10Model();
const M11 = ch11Model();
const M12 = ch12Model();

export const BOARDS = [
  // ===================== CH 8: ANGLES & PROOF =====================
  {
    id: 'ch08-parallel-angles',
    chapter: 8,
    sectionCode: '8.3',
    kind: 'example',
    title: 'Find alternate (Z) and co-interior (C) angles',
    prompt: 'Two {given:parallel lines} cut by a {moves:crossing line} lock matching and supplementary angles together.',
    sayBack: 'Between parallel lines, Z-angles are equal and C-angles add to 180°.',
    renderDiagram(pose) {
      const i = pose.stepIndex;
      return drawAngleDiagram({
        banner: i === 0 ? `ALTERNATE (Z) ANGLES ARE EQUAL: ${M8.givenAngle}° = ${M8.alternate}°` : `CO-INTERIOR (C) ANGLES SUM TO 180°: 180° − 65° = ${M8.coInterior}°`,
        lines: [
          { x1: 48, y1: 102, x2: 392, y2: 102, role: 'given', width: 2.5 },
          { x1: 48, y1: 196, x2: 392, y2: 196, role: 'given', width: 2.5 },
          { x1: 274, y1: 64, x2: 162, y2: 236, role: 'moves', width: 2.4 },
        ],
        arcs: [
          { cx: 249, cy: 102, r: 28, startDeg: 123, endDeg: 180, role: 'given', label: `${M8.givenAngle}°` },
          ...(i === 0 ? [{ cx: 188, cy: 196, r: 28, startDeg: 0, endDeg: -57, role: 'proven', label: `${M8.alternate}°`, animate: true }] : []),
          ...(i >= 1 ? [{ cx: 188, cy: 196, r: 28, startDeg: -57, endDeg: -180, role: 'stays', label: `${M8.coInterior}°`, animate: true }] : []),
        ],
        labels: [{ x: 374, y: 94, text: '≫', role: 'given' }, { x: 374, y: 188, text: '≫', role: 'given' }],
      }, pose);
    },
    steps: [
      { id: 'a1', label: 'Alternate (Z) angles match', math: `{given:${M8.givenAngle}°} = {proven:${M8.alternate}°}`, reason: 'Sliding along the crossing line turns the Z-corner cleanly onto its twin.', caption: 'The Z-corner matches directly: {proven:65°}.' },
      { id: 'a2', label: 'Co-interior (C) angles make a straight line', kind: 'answer', math: `{given:${M8.givenAngle}°} + {stays:${M8.coInterior}°} = {proven:180°}`, reason: 'Together the two inside C-angles fold into a half-turn of 180°.', caption: 'Inside the C-shape: 180° − 65° = {stays:115°}.' },
    ],
  },
  {
    id: 'ch08-parallel-trap',
    chapter: 8,
    sectionCode: '8.2',
    kind: 'mistake',
    title: 'Never assume lines are parallel without arrow marks',
    sayBack: 'Z and C angle rules only hold when the lines are marked parallel.',
    renderDiagram(pose) {
      const i = pose.stepIndex;
      return drawAngleDiagram({
        banner: i === 0 ? 'NO PARALLEL ARROWS · LINES TILT BY 8°' : 'ONLY ARROW MARKS GUARANTEE Z/C EQUALITY',
        lines: [
          { x1: 48, y1: 102, x2: 392, y2: i === 0 ? 118 : 102, role: i === 0 ? 'moves' : 'proven', width: 2.5 },
          { x1: 48, y1: 196, x2: 392, y2: 196, role: 'given', width: 2.5 },
          { x1: 274, y1: 64, x2: 162, y2: 236, role: 'ink', width: 2.2 },
        ],
        labels: i === 0
          ? [{ x: 220, y: 152, text: '65° ≠ 73° (not parallel)', role: 'moves' }]
          : [{ x: 374, y: 94, text: '≫', role: 'proven' }, { x: 374, y: 188, text: '≫', role: 'proven' }, { x: 220, y: 152, text: 'Marked parallel → 65° = 65°', role: 'proven' }],
      }, pose);
    },
    steps: [
      { id: 'pt1', label: 'Looking parallel is not proof', kind: 'mistake', math: '\\text{Slightly tilted lines: } 65° != {moves:73°}', reason: 'A small tilt is hard to spot by eye but breaks Z and C angle rules.', caption: 'Without parallel arrows, the two corners do not have to match.' },
      { id: 'pt2', label: 'Check for matching arrows first', kind: 'answer', math: '\\text{Arrows } (≫)  ->  {proven:Z \\text{ and } C \\text{ rules apply}}', reason: 'Always verify the parallel arrows or prove them first.', caption: 'Check for the {proven:parallel arrows} before using Z or C angles.' },
    ],
  },
  {
    id: 'ch08-polygon-turns',
    chapter: 8,
    sectionCode: '8.6',
    kind: 'example',
    title: 'Find each corner angle of a regular pentagon',
    prompt: 'Walk all the way around {given:5 equal corners}: your outside turns add to {stays:360°}.',
    sayBack: 'Outside turns around any polygon always sum to 360°, and each inside corner is 180° minus the outside turn.',
    renderDiagram(pose) {
      const i = pose.stepIndex;
      const cx = 220, cy = 158, r = 64;
      const pts = Array.from({ length: 5 }, (_, k) => {
        const a = -Math.PI / 2 + (k * 2 * Math.PI) / 5;
        return [Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r)];
      });
      return drawShapeGeometry({
        banner: i === 0 ? `5 EQUAL OUTSIDE TURNS = 360° → ${M8.pentExt}° EACH` : `INSIDE CORNER = 180° − ${M8.pentExt}° = ${M8.pentInt}°`,
        polygons: [{ points: pts, role: 'given', fillOpacity: 0.16 }],
        lines: [{ x1: pts[0][0], y1: pts[0][1], x2: pts[1][0] + 34, y2: pts[1][1] + 24, role: 'moves', dashed: true }],
        labels: [
          { x: pts[1][0] + 44, y: pts[1][1] + 4, text: `Turn ${M8.pentExt}°`, role: 'moves', size: 12 },
          ...(i >= 1 ? [{ x: cx, y: cy + 6, text: `Inside = ${M8.pentInt}°`, role: 'proven', size: 14 }] : []),
        ],
      }, pose);
    },
    steps: [
      { id: 'pg1', label: 'Divide one full turn (360°) by 5 corners', math: `\\frac{{stays:360°}}{{given:${M8.pentSides}}} = {moves:${M8.pentExt}°}`, reason: 'Walking around a closed shape turns you once full circle: 360°.', caption: 'Each outside turn of a regular pentagon is {moves:72°}.' },
      { id: 'pg2', label: 'Subtract from 180° for the inside angle', kind: 'answer', math: `180° − {moves:${M8.pentExt}°} = {proven:${M8.pentInt}°}`, reason: 'The outside turn and inside corner meet on a straight line of 180°.', caption: 'Every inside angle of a regular pentagon is {proven:108°}.' },
    ],
  },

  // ===================== CH 9: CONSTRUCTIONS, BEARINGS & NETS =====================
  {
    id: 'ch09-bearings',
    chapter: 9,
    sectionCode: '9.6',
    kind: 'example',
    title: 'Find the back-bearing from B to A',
    prompt: 'If B is on a bearing of {given:065°} from A, add {moves:180°} to turn straight back toward A.',
    sayBack: 'A back-bearing adds or subtracts 180° so you face directly back along the same line.',
    renderDiagram(pose) {
      const i = pose.stepIndex;
      return drawAngleDiagram({
        banner: i === 0 ? 'BEARING OF B FROM A = 065° CLOCKWISE FROM NORTH' : `BACK-BEARING OF A FROM B = 065° + 180° = ${M9.backBA}°`,
        lines: [
          { x1: 120, y1: 190, x2: 120, y2: 88, role: 'given', dashed: true },
          { x1: 292, y1: 112, x2: 292, y2: 52, role: 'given', dashed: true },
          { x1: 120, y1: 190, x2: 292, y2: 112, role: 'ink', width: 2.5 },
        ],
        arcs: [
          { cx: 120, cy: 190, r: 30, startDeg: -90, endDeg: -25, role: 'given', label: '065°' },
          ...(i >= 1 ? [{ cx: 292, cy: 112, r: 30, startDeg: -90, endDeg: 155, role: 'proven', label: `${M9.backBA}°`, animate: true }] : []),
        ],
        labels: [
          { x: 120, y: 78, text: 'N', role: 'given', mono: true },
          { x: 292, y: 44, text: 'N', role: 'given', mono: true },
          { x: 108, y: 206, text: 'A', role: 'ink' },
          { x: 308, y: 122, text: 'B', role: 'ink' },
        ],
      }, pose);
    },
    steps: [
      { id: 'br1', label: 'Measure clockwise from North at A', math: '\\text{Bearing } A -> B = {given:065°}', reason: 'Always start pointing due North, turn clockwise, and write three digits.', caption: 'From North at A, turn clockwise {given:065°} toward B.' },
      { id: 'br2', label: 'Add 180° at B to face back', kind: 'answer', math: `{given:065°} + {moves:180°} = {proven:${M9.backBA}°}`, reason: 'The two North lines are parallel, so turning back adds a half-turn of 180°.', caption: 'Turn a half-circle back from B: 065° + 180° = {proven:245°}.' },
    ],
  },
  {
    id: 'ch09-bearing-trap',
    chapter: 9,
    sectionCode: '9.6',
    kind: 'mistake',
    title: 'Always measure bearings clockwise from North',
    sayBack: 'Measuring from East or anticlockwise gives the wrong compass heading.',
    renderDiagram(pose) {
      const i = pose.stepIndex;
      return drawAngleDiagram({
        banner: i === 0 ? `FROM EAST GIVES ${M9.wrongFromEast}° — WRONG COMPASS LINE` : 'START AT NORTH (000°) AND TURN CLOCKWISE → 065°',
        lines: [
          { x1: 210, y1: 180, x2: 210, y2: 74, role: 'given', dashed: true },
          { x1: 210, y1: 180, x2: 330, y2: 180, role: 'muted', dashed: true },
          { x1: 210, y1: 180, x2: 318, y2: 130, role: 'ink', width: 2.5 },
        ],
        arcs: i === 0
          ? [{ cx: 210, cy: 180, r: 38, startDeg: 0, endDeg: -25, role: 'moves', label: `${M9.wrongFromEast}°?` }]
          : [{ cx: 210, cy: 180, r: 38, startDeg: -90, endDeg: -25, role: 'proven', label: '065° ✓', animate: true }],
        labels: [{ x: 210, y: 66, text: 'N', role: 'given', mono: true }, { x: 342, y: 184, text: 'E', role: 'muted', mono: true }],
      }, pose);
    },
    steps: [
      { id: 'bt1', label: 'Measuring from East gives 25° instead of 065°', kind: 'mistake', math: '90° − 65° = {moves:25°}   (\\text{not a bearing})', reason: 'Bearings always start at North (000°), never East.', caption: 'Measuring up from East gives {moves:25°}, which points far too far North.' },
      { id: 'bt2', label: 'Start at North, turn clockwise, use 3 digits', kind: 'answer', math: '{proven:065°}', reason: 'Include the leading zero so 65° is read cleanly as 065°.', caption: 'From North clockwise, the true bearing is {proven:065°}.' },
    ],
  },

  // ===================== CH 10: CIRCLES, PRISMS & VOLUME =====================
  {
    id: 'ch10-circle-area',
    chapter: 10,
    sectionCode: '10.4',
    kind: 'example',
    title: 'Find the area of a circle of radius 5 cm',
    prompt: 'Comb the circle’s wedges into a rectangle of height {given:r} and width {moves:πr}.',
    sayBack: 'A circle of radius r rearranges into a rectangle of r by πr, giving area πr².',
    renderDiagram(pose) {
      const i = pose.stepIndex;
      return drawShapeGeometry({
        banner: i === 0 ? 'SLICE CIRCLE (r = 5) INTO WEDGES' : `COMB INTO RECTANGLE (5 × 5π) → ${M10.exactPiCoeff}π ≈ ${M10.area.toFixed(1)} cm²`,
        circles: [{ cx: 112, cy: 154, r: 54, role: 'given', fill: true }],
        lines: [0, 1, 2, 3, 4, 5].map(k => {
          const a = (k * Math.PI) / 3;
          return { x1: 112, y1: 154, x2: 112 + Math.cos(a) * 54, y2: 154 + Math.sin(a) * 54, role: 'moves', width: 1.5 };
        }),
        polygons: i >= 1 ? [{ points: [[212, 122], [386, 122], [386, 186], [212, 186]], role: 'proven', fillOpacity: 0.2 }] : [],
        labels: [
          { x: 112, y: 228, text: 'r = 5 cm', role: 'given' },
          ...(i >= 1 ? [{ x: 299, y: 112, text: 'half-circumference = πr = 5π', role: 'moves', size: 12 }, { x: 404, y: 158, text: 'r = 5', role: 'given', size: 12 }, { x: 299, y: 160, text: 'Area = 25π', role: 'proven', size: 15 }] : []),
        ],
      }, pose);
    },
    steps: [
      { id: 'ca1', label: 'Square the radius first', math: '{given:r} = 5  ->  {given:r^2} = {given:25}', reason: 'The area formula uses the radius r, never the full diameter.', caption: 'With radius {given:5 cm}, r² is {given:25}.' },
      { id: 'ca2', label: 'Multiply by π', kind: 'answer', math: `A = π × {given:5^2} = {proven:${M10.exactPiCoeff}π} ≈ {proven:${M10.area.toFixed(1)}\\text{ cm}^2}`, reason: 'Exact answer 25π cm², or about 78.5 cm² to 1 decimal place.', caption: 'Area = {proven:25π cm²} (about {proven:78.5 cm²}).' },
    ],
  },
  {
    id: 'ch10-diameter-trap',
    chapter: 10,
    sectionCode: '10.4',
    kind: 'mistake',
    title: 'Why using diameter instead of radius is 4× too big',
    sayBack: 'Halve the diameter before squaring—squaring doubles the error into a 4× mistake.',
    renderDiagram(pose) {
      const i = pose.stepIndex;
      return drawShapeGeometry({
        banner: i === 0 ? 'USING d = 10 GIVES 100π (4× TOO BIG)' : 'HALVE d = 10 TO r = 5 FIRST → 25π ✓',
        circles: [
          { cx: 220, cy: 154, r: 72, role: i === 0 ? 'moves' : 'muted', dashed: i >= 1, fill: i === 0 },
          { cx: 220, cy: 154, r: 36, role: 'proven', fill: true },
        ],
        labels: [
          { x: 220, y: 158, text: '25π (r=5)', role: 'proven', size: 12 },
          { x: 220, y: 102, text: i === 0 ? '100π (d=10 → 4× error)' : 'Always halve d first', role: i === 0 ? 'moves' : 'muted', size: 12 },
        ],
      }, pose);
    },
    steps: [
      { id: 'dt1', label: 'Plugging d = 10 into πr² quadruples the area', kind: 'mistake', math: 'π × {moves:10^2} = {moves:100π}   (4× \\text{ too big})', reason: 'Because r is squared, using 2r makes the area 2² = 4 times too large.', caption: 'Using diameter 10 gives {moves:100π}—four times the real circle.' },
      { id: 'dt2', label: 'Halve the diameter first', kind: 'answer', math: 'r = \\frac{10}{2} = {proven:5}  ->  A = {proven:25π}', reason: 'Half of 10 is 5, and π × 5² = 25π.', caption: 'Halve 10 to {proven:r = 5} first, giving {proven:25π}.' },
    ],
  },
  {
    id: 'ch10-prism-volume',
    chapter: 10,
    sectionCode: '10.6',
    kind: 'example',
    title: 'Find the volume of a trapezium prism',
    prompt: 'Find the {given:front trapezium face} first, then sweep it along the {moves:length 8 cm}.',
    sayBack: 'Any prism’s volume is its front cross-section area multiplied by its length.',
    renderDiagram(pose) {
      const i = pose.stepIndex;
      return drawShapeGeometry({
        banner: i === 0 ? `TRAPEZIUM FACE = ½(6 + 10) × 4 = ${M10.trapArea} cm²` : `VOLUME = ${M10.trapArea} × 8 = ${M10.prismVol} cm³`,
        polygons: [
          { points: [[88, 198], [218, 198], [192, 134], [114, 134]], role: 'given', fillOpacity: 0.25 },
          ...(i >= 1 ? [
            { points: [[192, 134], [312, 92], [338, 156], [218, 198]], role: 'proven', fillOpacity: 0.18 },
            { points: [[114, 134], [234, 92], [312, 92], [192, 134]], role: 'moves', fillOpacity: 0.14 },
          ] : []),
        ],
        labels: [
          { x: 153, y: 174, text: `Face = ${M10.trapArea}`, role: 'given', size: 13 },
          { x: 153, y: 124, text: '6 cm', role: 'given', size: 11.5 },
          { x: 153, y: 216, text: '10 cm', role: 'given', size: 11.5 },
          ...(i >= 1 ? [{ x: 300, y: 186, text: 'Length = 8 cm', role: 'moves', size: 12 }] : []),
        ],
      }, pose);
    },
    steps: [
      { id: 'pv1', label: 'Find the front trapezium face area', math: `\\frac{1}{2}({given:6 + 10}) × {given:4} = {given:${M10.trapArea}\\text{ cm}^2}`, reason: 'Average the two parallel sides (8) and multiply by height 4.', caption: 'The front trapezium face has area {given:32 cm²}.' },
      { id: 'pv2', label: 'Multiply face area by length 8', kind: 'answer', math: `{given:${M10.trapArea}} × {moves:8} = {proven:${M10.prismVol}\\text{ cm}^3}`, reason: 'Stacking 8 layers of 32 cm² sweeps out 256 cubic centimetres.', caption: 'Sweeping 32 cm² across 8 cm gives volume {proven:256 cm³}.' },
    ],
  },

  // ===================== CH 11: MOVING & RESIZING SHAPES =====================
  {
    id: 'ch11-enlargement-area',
    chapter: 11,
    sectionCode: '11.8',
    kind: 'example',
    title: 'Double every side (k = 2): what happens to area?',
    prompt: 'Doubling both {given:width} and {moves:height} fits {proven:4 copies} of the original rectangle.',
    sayBack: 'When lengths scale by k, area scales by k² because both width and height grow by k.',
    renderDiagram(pose) {
      const i = pose.stepIndex;
      return drawShapeGeometry({
        banner: i === 0 ? `START RECTANGLE: 3 × 2 = ${M11.area1}` : `SCALE BY k = 2 → 6 × 4 = ${M11.area2} (AREA × ${M11.areaFactor})`,
        polygons: [
          { points: [[80, 148], [158, 148], [158, 200], [80, 200]], role: 'given', fillOpacity: 0.26 },
          ...(i >= 1 ? [
            { points: [[158, 148], [236, 148], [236, 200], [158, 200]], role: 'proven', fillOpacity: 0.2 },
            { points: [[80, 96], [158, 96], [158, 148], [80, 148]], role: 'proven', fillOpacity: 0.2 },
            { points: [[158, 96], [236, 96], [236, 148], [158, 148]], role: 'proven', fillOpacity: 0.2 },
          ] : []),
        ],
        labels: [
          { x: 119, y: 178, text: '3×2=6', role: 'given', size: 12 },
          ...(i >= 1 ? [{ x: 332, y: 152, text: '4 copies → 24', role: 'proven', size: 14 }] : []),
        ],
      }, pose);
    },
    steps: [
      { id: 'en1', label: 'Scale both sides by k = 2', math: '{given:3} × 2 = 6,   {given:2} × 2 = 4', reason: 'Enlarging multiplies both width and height by 2.', caption: 'Width doubles from 3 to 6, and height doubles from 2 to 4.' },
      { id: 'en2', label: 'Area multiplies by k² = 4', kind: 'answer', math: `{given:${M11.area1}} × {proven:2^2} = {proven:${M11.area2}}`, reason: 'Four copies of the 3 × 2 rectangle tile the enlarged 6 × 4 shape.', caption: 'Area scales by {proven:2^2 = 4}, growing from 6 to {proven:24}.' },
    ],
  },
  {
    id: 'ch11-area-trap',
    chapter: 11,
    sectionCode: '11.8',
    kind: 'mistake',
    title: 'Why doubling lengths does not double area by 2',
    sayBack: 'Length scales by k, but 2D area scales by k × k = k².',
    renderDiagram(pose) {
      const i = pose.stepIndex;
      return drawShapeGeometry({
        banner: i === 0 ? 'ONLY 2 COPIES (12) LEAVES HALF THE SHAPE EMPTY' : 'ALL 4 COPIES (24 = 6 × 2²) FILL THE ENLARGEMENT ✓',
        polygons: [
          { points: [[120, 148], [198, 148], [198, 200], [120, 200]], role: 'given', fillOpacity: 0.24 },
          { points: [[198, 148], [276, 148], [276, 200], [198, 200]], role: 'given', fillOpacity: 0.24 },
          { points: [[120, 96], [276, 96], [276, 148], [120, 148]], role: i === 0 ? 'moves' : 'proven', dashed: i === 0, fillOpacity: i === 0 ? 0.1 : 0.24 },
        ],
        labels: [{ x: 198, y: 126, text: i === 0 ? 'Missing 2 copies' : '2 more → 24', role: i === 0 ? 'moves' : 'proven', size: 12.5 }],
      }, pose);
    },
    steps: [
      { id: 'et1', label: 'Multiplying area by k = 2 misses half', kind: 'mistake', math: '6 × 2 = {moves:12}   (\\text{only 2 copies fit})', reason: '2 copies only double the width, forgetting that height doubled too.', caption: 'Multiplying area by 2 gives {moves:12}—leaving the top half empty.' },
      { id: 'et2', label: 'Multiply area by k²', kind: 'answer', math: '6 × {proven:2^2} = {proven:24}', reason: 'Both dimensions doubled, so area grows by 2 × 2 = 4.', caption: 'Square the scale factor: 6 × {proven:2^2 = 24}.' },
    ],
  },

  // ===================== CH 12: PYTHAGORAS & TRIGONOMETRY =====================
  {
    id: 'ch12-pythagoras',
    chapter: 12,
    sectionCode: '12.2',
    kind: 'example',
    title: 'Find the longest side of a 3–4 right triangle',
    prompt: 'Add the squares on the {given:two shorter sides} to get the square on the {proven:longest side}.',
    sayBack: 'In any right-angled triangle, the two smaller squares add up to the square on the longest side.',
    renderDiagram(pose) {
      const i = pose.stepIndex;
      return drawShapeGeometry({
        banner: i === 0 ? 'SQUARES ON SHORT SIDES: 3² = 9 AND 4² = 16' : `9 + 16 = 25 → LONGEST SIDE = √25 = ${M12.c}`,
        polygons: [
          { points: [[156, 188], [244, 188], [244, 122]], role: 'stays', fillOpacity: 0.28 },
          { points: [[156, 188], [244, 188], [244, 240], [156, 240]], role: 'moves', fillOpacity: 0.2 },
          { points: [[244, 122], [298, 122], [298, 188], [244, 188]], role: 'given', fillOpacity: 0.2 },
        ],
        labels: [
          { x: 200, y: 218, text: '4² = 16', role: 'moves' },
          { x: 272, y: 158, text: '3² = 9', role: 'given' },
          { x: 184, y: 146, text: i >= 1 ? 'c = √25 = 5' : 'c = ?', role: 'proven' },
        ],
      }, pose);
    },
    steps: [
      { id: 'py1', label: 'Square and add the two shorter sides', math: `{given:${M12.a}^2} + {moves:${M12.b}^2} = ${M12.aSq} + ${M12.bSq} = {stays:${M12.cSq}}`, reason: 'The squares built on 3 and 4 hold 9 and 16 unit squares: 25 total.', caption: 'Add the two smaller squares: 9 + 16 = {stays:25}.' },
      { id: 'py2', label: 'Take the square root to get the side', kind: 'answer', math: `c = \\sqrt{{stays:${M12.cSq}}} = {proven:${M12.c}}`, reason: 'A square of area 25 has side length 5.', caption: 'Square root of 25 gives longest side {proven:5}.' },
    ],
  },
  {
    id: 'ch12-unit-circle',
    chapter: 12,
    sectionCode: '12.5',
    kind: 'example',
    title: 'Read sin 30° and cos 30° on the unit circle',
    prompt: 'Turn a {stays:radius of length 1} up by {given:30°}: height is {moves:sin 30°} and across is {proven:cos 30°}.',
    sayBack: 'On a radius-1 circle, sine is the height and cosine is the horizontal reach.',
    renderDiagram(pose) {
      const i = pose.stepIndex;
      const cx = 210, cy = 162, r = 74;
      const rad = (M12.deg * Math.PI) / 180;
      const px = Math.round(cx + Math.cos(rad) * r);
      const py = Math.round(cy - Math.sin(rad) * r);
      return drawShapeGeometry({
        banner: i === 0 ? 'RADIUS = 1 TURNED UP 30°' : `HEIGHT sin 30° = ${M12.sin30.toFixed(1)}, ACROSS cos 30° ≈ ${M12.cos30.toFixed(2)}`,
        circles: [{ cx, cy, r, role: 'given', fill: false }],
        lines: [
          { x1: cx - r - 18, y1: cy, x2: cx + r + 18, y2: cy, role: 'muted', width: 1.4 },
          { x1: cx, y1: cy - r - 14, x2: cx, y2: cy + r + 14, role: 'muted', width: 1.4 },
          { x1: cx, y1: cy, x2: px, y2: py, role: 'stays', width: 2.6 },
          { x1: px, y1: cy, x2: px, y2: py, role: 'moves', width: 2.6 },
          { x1: cx, y1: cy, x2: px, y2: cy, role: 'proven', width: 2.6 },
        ],
        labels: [
          { x: px + 48, y: Math.round((cy + py) / 2) + 4, text: `sin 30° = ${M12.sin30.toFixed(1)}`, role: 'moves', size: 12 },
          ...(i >= 1 ? [{ x: Math.round((cx + px) / 2), y: cy + 18, text: `cos 30° ≈ ${M12.cos30.toFixed(2)}`, role: 'proven', size: 12 }] : []),
          { x: cx + 26, y: cy - 26, text: '1', role: 'stays', size: 12 },
        ],
      }, pose);
    },
    steps: [
      { id: 'uc1', label: 'Read the height for sin 30°', math: `\\text{sin } 30° = {moves:${M12.sin30.toFixed(1)}} = \\frac{1}{2}`, reason: 'At 30°, the vertical drop is half the radius of 1.', caption: 'The vertical height at 30° is {moves:0.5} (half the radius).' },
      { id: 'uc2', label: 'Read the horizontal reach for cos 30°', kind: 'answer', math: `\\text{cos } 30° ≈ {proven:${M12.cos30.toFixed(2)}}   (0.5^2 + 0.87^2 = 1)`, reason: 'Pythagoras on the radius-1 triangle locks sin² + cos² = 1.', caption: 'Horizontal reach is {proven:0.87}, and height² + reach² stays equal to 1.' },
    ],
  },
  {
    id: 'ch12-short-side-trap',
    chapter: 12,
    sectionCode: '12.1',
    kind: 'mistake',
    title: 'Finding a shorter side? Subtract, never add',
    sayBack: 'The hypotenuse is always the longest side—finding a shorter side must subtract.',
    renderDiagram(pose) {
      const i = pose.stepIndex;
      return drawShapeGeometry({
        banner: i === 0 ? `ADDING GIVES √136 ≈ ${M12.wrongLeg.toFixed(1)} — LONGER THAN HYPOTENUSE 10` : `SUBTRACTING GIVES √(100 − 36) = √64 = ${M12.trueLeg} ✓`,
        polygons: [{ points: [[132, 206], [296, 206], [296, 108]], role: 'given', fillOpacity: 0.16 }],
        labels: [
          { x: 184, y: 138, text: 'Longest = 10', role: 'given' },
          { x: 326, y: 162, text: '6', role: 'stays' },
          { x: 214, y: 226, text: i === 0 ? '11.7? Impossible (> 10)' : 'a = 8 (< 10 ✓)', role: i === 0 ? 'moves' : 'proven' },
        ],
      }, pose);
    },
    steps: [
      { id: 'pst1', label: 'Adding makes a short side longer than the hypotenuse', kind: 'mistake', math: '\\sqrt{10^2 + 6^2} = {moves:11.7} > 10', reason: 'No short side can ever be longer than the longest side (10).', caption: 'Adding gives {moves:11.7}, which cannot fit inside a triangle whose longest side is 10.' },
      { id: 'pst2', label: 'Subtract the smaller square from 10²', kind: 'answer', math: `a = \\sqrt{10^2 − 6^2} = \\sqrt{64} = {proven:${M12.trueLeg}}`, reason: 'Check: 8² + 6² = 64 + 36 = 100 = 10².', caption: 'Subtracting gives √64 = {proven:8}, cleanly shorter than 10.' },
    ],
  },
];
