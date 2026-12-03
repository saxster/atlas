// Chapter 10 worked-example & misconception micro-boards (Circles, Prisms & Volume).
import { drawShapeGeometry, drawAngleDiagram, fmtNum } from '@saxster/atlas/board_diagrams.js';
import { defineBoard } from './factory.js';
import {
  ch10Model,
  ch10RadiusDiameterModel,
  ch10CircumferenceModel,
  ch10SlantedAreaModel,
  ch10ShapeMeasureTrapModel,
  ch10SectorArcModel,
  ch10SurfaceAreaModel,
  ch10CavalieriModel,
} from '../models/vol3.js';

export const CH10_BOARDS = [
  // 10.1 Across a circle (radius & diameter)
  defineBoard({
    id: 'ch10-radius-diameter',
    chapter: 10,
    sectionCode: '10.1',
    kind: 'example',
    schoolTopicCodes: [],
  }, v => {
    const m = ch10RadiusDiameterModel(v);
    return {
      title: `Switch between radius and diameter (${m.coinD} mm coin)`,
      prompt: `The {moves:diameter} runs straight across through the centre and equals twice the {given:radius}.`,
      sayBack: 'The radius runs from the centre to the edge. The diameter runs right across through the centre, and is twice the radius.',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        return drawShapeGeometry({
          banner: i === 0
            ? `COIN DIAMETER = ${m.coinD} MM → RADIUS = ${m.coinD} ÷ 2 = ${m.coinR} MM`
            : `TABLE RADIUS = ${m.tableR} CM → DIAMETER = 2 × ${m.tableR} = ${m.tableD} CM`,
          circles: [
            { cx: 122, cy: 158, r: 54, role: 'given', fill: true },
            ...(i >= 1 ? [{ cx: 318, cy: 158, r: 62, role: 'proven', fill: true }] : []),
          ],
          lines: [
            { x1: 68, y1: 158, x2: 176, y2: 158, role: 'moves', width: 2.5 },
            { x1: 122, y1: 158, x2: 176, y2: 158, role: 'given', width: 3.2 },
            ...(i >= 1 ? [{ x1: 256, y1: 158, x2: 380, y2: 158, role: 'proven', width: 2.8, animate: true }] : []),
          ],
          labels: [
            { x: 122, y: 146, text: `d = ${m.coinD} mm`, role: 'moves', size: 12 },
            { x: 148, y: 176, text: `r = ${m.coinR}`, role: 'given', size: 12 },
            ...(i >= 1 ? [
              { x: 318, y: 146, text: `d = ${m.tableD} cm`, role: 'proven', size: 12.5 },
              { x: 348, y: 176, text: `r = ${m.tableR}`, role: 'stays', size: 12 },
            ] : []),
          ],
        }, pose);
      },
      steps: [
        {
          id: 'rd1',
          label: 'Halve the coin diameter to find the radius',
          math: `r = \\frac{{moves:${m.coinD}\\text{ mm}}}{2} = {given:${m.coinR}\\text{ mm}}`,
          reason: 'Radius runs from the centre to the edge: half the distance right across.',
          caption: `A coin with diameter {moves:${m.coinD} mm} has radius {given:${m.coinR} mm}.`,
        },
        {
          id: 'rd2',
          label: 'Double the table radius to find its diameter',
          kind: 'answer',
          math: `d = 2 × {stays:${m.tableR}\\text{ cm}} = {proven:${m.tableD}\\text{ cm}}`,
          reason: 'Two radii placed end to end through the centre make one full diameter.',
          caption: `A round table of radius {stays:${m.tableR} cm} has diameter {proven:${m.tableD} cm}.`,
        },
      ],
    };
  }, 3),

  // 10.2 The distance round (circumference)
  defineBoard({
    id: 'ch10-circumference',
    chapter: 10,
    sectionCode: '10.2',
    kind: 'example',
    schoolTopicCodes: [],
  }, v => {
    const m = ch10CircumferenceModel(v);
    return {
      title: `Find the circumference of a ${m.d} cm plate`,
      prompt: `Unroll a circle of diameter {given:${m.d} cm}: the rim stretches to {moves:π} diameters.`,
      sayBack: 'Every circle’s circumference is π times its diameter, and π is about 3.14.',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        return drawShapeGeometry({
          banner: i === 0
            ? `PLATE DIAMETER d = ${m.d} CM → EXACT RIM = ${m.d}π CM`
            : `UNROLLED RIM ≈ 3.14 × ${m.d} = ${fmtNum(m.circApprox)} CM`,
          circles: [{ cx: 102, cy: 146, r: 46, role: 'given', fill: true }],
          lines: [
            { x1: 56, y1: 146, x2: 148, y2: 146, role: 'given', width: 2.6 },
            ...(i >= 1 ? [
              { x1: 176, y1: 192, x2: 396, y2: 192, role: 'proven', width: 3.2, animate: true },
              { x1: 246, y1: 184, x2: 246, y2: 200, role: 'stays', width: 1.8 },
              { x1: 316, y1: 184, x2: 316, y2: 200, role: 'stays', width: 1.8 },
              { x1: 386, y1: 184, x2: 386, y2: 200, role: 'stays', width: 1.8 },
            ] : []),
          ],
          labels: [
            { x: 102, y: 138, text: `d = ${m.d} cm`, role: 'given', size: 12 },
            ...(i >= 1 ? [
              { x: 211, y: 214, text: '1d', role: 'stays', size: 11 },
              { x: 281, y: 214, text: '2d', role: 'stays', size: 11 },
              { x: 351, y: 214, text: '3d', role: 'stays', size: 11 },
              { x: 286, y: 172, text: `C ≈ ${fmtNum(m.circApprox)} cm`, role: 'proven', size: 14 },
            ] : []),
          ],
        }, pose);
      },
      steps: [
        {
          id: 'cf1',
          label: 'Write the exact circumference as π × diameter',
          math: `C = {moves:π} × {given:${m.d}} = {stays:${m.d}π\\text{ cm}}`,
          reason: 'Every circle wraps a little over three diameters (π ≈ 3.14) around its rim.',
          caption: `With diameter {given:${m.d} cm}, the exact circumference is {stays:${m.d}π cm}.`,
        },
        {
          id: 'cf2',
          label: 'Multiply by 3.14 to estimate in centimetres',
          kind: 'answer',
          math: `C ≈ 3.14 × {given:${m.d}} = {proven:${fmtNum(m.circApprox)}\\text{ cm}}`,
          reason: 'Using π ≈ 3.14 turns the exact answer into a practical measurement.',
          caption: `The distance round the plate is about {proven:${fmtNum(m.circApprox)} cm}.`,
        },
      ],
    };
  }, 3),

  // 10.3 Slanted shapes (trapezium area)
  defineBoard({
    id: 'ch10-slanted-area',
    chapter: 10,
    sectionCode: '10.3',
    kind: 'example',
    schoolTopicCodes: [],
  }, v => {
    const m = ch10SlantedAreaModel(v);
    return {
      title: `Find the area of a trapezium (${m.a} cm and ${m.b} cm, height ${m.h} cm)`,
      prompt: `Average the {given:two parallel sides}, then multiply by the {moves:straight-up height}.`,
      sayBack: 'A parallelogram’s area is base × height. A trapezium’s is half the two parallel sides added, × height. Use the straight-up height.',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        return drawShapeGeometry({
          banner: i === 0
            ? `AVERAGE PARALLEL SIDES: ½(${m.a} + ${m.b}) = ${fmtNum(m.avg)} CM`
            : `AREA = ${fmtNum(m.avg)} × STRAIGHT HEIGHT ${m.h} = ${fmtNum(m.area)} CM²`,
          polygons: [{ points: [[96, 206], [344, 206], [292, 108], [148, 108]], role: 'given', fillOpacity: 0.18 }],
          lines: [
            { x1: 148, y1: 108, x2: 148, y2: 206, role: 'moves', dashed: true, width: 2.5 },
            ...(i >= 1 ? [{ x1: 122, y1: 157, x2: 318, y2: 157, role: 'proven', dashed: true, width: 2.2 }] : []),
          ],
          labels: [
            { x: 220, y: 98, text: `Top = ${m.a} cm`, role: 'given', size: 12.5 },
            { x: 220, y: 226, text: `Base = ${m.b} cm`, role: 'given', size: 12.5 },
            { x: 176, y: 162, text: `h = ${m.h}`, role: 'moves', size: 12.5 },
            ...(i >= 1 ? [{ x: 256, y: 148, text: `Area = ${fmtNum(m.area)} cm²`, role: 'proven', size: 14 }] : []),
          ],
        }, pose);
      },
      steps: [
        {
          id: 'sl1',
          label: 'Average the two parallel sides',
          math: `\\frac{{given:${m.a}} + {given:${m.b}}}{2} = \\frac{${m.sumAB}}{2} = {stays:${fmtNum(m.avg)}\\text{ cm}}`,
          reason: 'Trimming one end and flipping it turns the trapezium into a rectangle of average width.',
          caption: `The average width of the parallel sides is {stays:${fmtNum(m.avg)} cm}.`,
        },
        {
          id: 'sl2',
          label: 'Multiply by the straight-up height',
          kind: 'answer',
          math: `{stays:${fmtNum(m.avg)}} × {moves:${m.h}} = {proven:${fmtNum(m.area)}\\text{ cm}^2}`,
          reason: 'Height must meet the parallel sides at 90°, never along the slanted edge.',
          caption: `Multiplying average width by straight height ${m.h} gives {proven:${fmtNum(m.area)} cm²}.`,
        },
      ],
    };
  }, 3),

  // 10.3 Mistake micro-board (forgot half / slant vs height / unit slip)
  defineBoard({
    id: 'ch10-shape-measure-trap',
    chapter: 10,
    sectionCode: '10.3',
    kind: 'mistake',
    schoolTopicCodes: [],
    misconceptionIds: ['forgot-half', 'height-slant-mixed', 'missing-edges', 'unit-slip'],
    ctaLabel: 'See why area needs ½ × base × straight height',
  }, v => {
    const m = ch10ShapeMeasureTrapModel(v);
    return {
      title: 'Use ½ × base × straight height, never slant edge or unhalved box',
      sayBack: 'A triangle is half its bounding rectangle, and area always uses the straight-up height in square units.',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        return drawShapeGeometry({
          banner: i === 0
            ? `FORGETTING ½ GIVES ${m.forgotHalfArea}, OR SLANT ${m.slant} GIVES ${fmtNum(m.slantArea)} — BOTH WRONG`
            : `TRUE AREA = ½ × ${m.base} × ${m.height} = ${fmtNum(m.trueArea)} CM²`,
          polygons: [
            { points: [[102, 206], [318, 206], [318, 108], [102, 108]], role: 'muted', dashed: true, fillOpacity: 0.05 },
            { points: [[102, 206], [318, 206], [190, 108]], role: i === 0 ? 'moves' : 'proven', fillOpacity: 0.22 },
          ],
          lines: [
            { x1: 190, y1: 108, x2: 190, y2: 206, role: 'proven', dashed: true, width: 2.5 },
          ],
          labels: [
            { x: 210, y: 226, text: `base = ${m.base} cm`, role: 'given', size: 12 },
            { x: 220, y: 162, text: `straight h = ${m.height}`, role: 'proven', size: 12 },
            { x: 274, y: 148, text: `slant = ${m.slant}`, role: 'moves', size: 11.5 },
          ],
        }, pose);
      },
      steps: [
        {
          id: 'smt1',
          label: 'Forgetting ½ or using the slant edge overcounts area',
          kind: 'mistake',
          math: `${m.base} × ${m.height} = {moves:${m.forgotHalfArea}}   \\text{or}   \\frac{1}{2} × ${m.base} × {moves:${m.slant}} = {moves:${fmtNum(m.slantArea)}}`,
          reason: 'Base times height is the full rectangle, and the slanted edge is longer than the straight height.',
          caption: `Skipping ½ counts the whole box ({moves:${m.forgotHalfArea}}), and the slanted side inflates height.`,
        },
        {
          id: 'smt2',
          label: 'Halve base × straight height and write square units',
          kind: 'answer',
          math: `A = \\frac{1}{2} × {given:${m.base}} × {proven:${m.height}} = {proven:${fmtNum(m.trueArea)}\\text{ cm}^2}`,
          reason: 'Every area counts flat squares (cm²), whereas perimeter adds all outside edges in cm.',
          caption: `Using straight height {proven:${m.height} cm} with ½ gives {proven:${fmtNum(m.trueArea)} cm²}.`,
        },
      ],
    };
  }, 3),

  // 10.4 Circle area (preserved ID)
  defineBoard({
    id: 'ch10-circle-area',
    chapter: 10,
    sectionCode: '10.4',
    kind: 'example',
    schoolTopicCodes: [],
  }, v => {
    const m = ch10Model(v);
    const area1 = Number(m.area.toFixed(1));
    return {
      title: `Find the area of a circle of radius ${m.r} cm`,
      prompt: 'Comb the circle’s wedges into a rectangle of height {given:r} and width {moves:πr}.',
      sayBack: 'A circle of radius r rearranges into a rectangle of r by πr, giving area πr².',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        return drawShapeGeometry({
          banner: i === 0
            ? `SLICE CIRCLE (r = ${m.r}) INTO WEDGES`
            : `COMB INTO RECTANGLE (${m.r} × ${m.r}π) → ${m.exactPiCoeff}π ≈ ${area1} CM²`,
          circles: [{ cx: 112, cy: 154, r: 54, role: 'given', fill: true }],
          lines: [0, 1, 2, 3, 4, 5].map(k => {
            const a = (k * Math.PI) / 3;
            return { x1: 112, y1: 154, x2: Number((112 + Math.cos(a) * 54).toFixed(1)), y2: Number((154 + Math.sin(a) * 54).toFixed(1)), role: 'moves', width: 1.5 };
          }),
          polygons: i >= 1 ? [{ points: [[212, 122], [386, 122], [386, 186], [212, 186]], role: 'proven', fillOpacity: 0.2 }] : [],
          labels: [
            { x: 112, y: 228, text: `r = ${m.r} cm`, role: 'given' },
            ...(i >= 1 ? [
              { x: 299, y: 112, text: `half-rim = πr = ${m.r}π`, role: 'moves', size: 12 },
              { x: 406, y: 158, text: `r = ${m.r}`, role: 'given', size: 12 },
              { x: 299, y: 160, text: `Area = ${m.exactPiCoeff}π`, role: 'proven', size: 15 },
            ] : []),
          ],
        }, pose);
      },
      steps: [
        {
          id: 'ca1',
          label: 'Square the radius first',
          math: `{given:r} = ${m.r}  ->  {given:r^2} = {given:${m.exactPiCoeff}}`,
          reason: 'The area formula uses the radius r, never the full diameter.',
          caption: `With radius {given:${m.r} cm}, r² is {given:${m.exactPiCoeff}}.`,
        },
        {
          id: 'ca2',
          label: 'Multiply by π',
          kind: 'answer',
          math: `A = π × {given:${m.r}^2} = {proven:${m.exactPiCoeff}π} ≈ {proven:${area1}\\text{ cm}^2}`,
          reason: `Exact answer ${m.exactPiCoeff}π cm², or about ${area1} cm² to 1 decimal place.`,
          caption: `Area = {proven:${m.exactPiCoeff}π cm²} (about {proven:${area1} cm²}).`,
        },
      ],
    };
  }, 3),

  // 10.4 Mistake micro-board (preserved ID + predict-gate)
  defineBoard({
    id: 'ch10-diameter-trap',
    chapter: 10,
    sectionCode: '10.4',
    kind: 'mistake',
    schoolTopicCodes: [],
    misconceptionIds: ['radius-diameter-mixed'],
    ctaLabel: 'See why using diameter is 4× too big',
  }, v => {
    const m = ch10Model(v);
    return {
      title: 'Why using diameter instead of radius is 4× too big',
      sayBack: 'Halve the diameter before squaring—squaring doubles the error into a 4× mistake.',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        return drawShapeGeometry({
          banner: i === 0
            ? `USING d = ${m.d} GIVES ${m.wrongPiCoeff}π (4× TOO BIG)`
            : i === 1
              ? `PREDICT HOW MANY TIMES TOO BIG πd² IS`
              : `HALVE d = ${m.d} TO r = ${m.r} FIRST → ${m.exactPiCoeff}π ✓`,
          circles: [
            { cx: 220, cy: 154, r: 72, role: i < 2 ? 'moves' : 'muted', dashed: i >= 2, fill: i < 2 },
            { cx: 220, cy: 154, r: 36, role: 'proven', fill: true },
          ],
          labels: [
            { x: 220, y: 158, text: `${m.exactPiCoeff}π (r=${m.r})`, role: 'proven', size: 12 },
            { x: 220, y: 102, text: i < 2 ? `${m.wrongPiCoeff}π (d=${m.d})` : 'Always halve d first', role: i < 2 ? 'moves' : 'muted', size: 12 },
          ],
        }, pose);
      },
      steps: [
        {
          id: 'dt1',
          label: `Plugging d = ${m.d} into πr² inflates the circle`,
          kind: 'mistake',
          math: `π × {moves:${m.d}^2} = {moves:${m.wrongPiCoeff}π}`,
          reason: `The diameter is twice the radius, so squaring d squares the factor of 2 as well.`,
          caption: `Using diameter ${m.d} gives {moves:${m.wrongPiCoeff}π}, far larger than the real circle.`,
        },
        {
          id: 'dt-pred',
          kind: 'predict-gate',
          label: 'Predict how many times too big the wrong area is',
          math: `\\frac{πd^2}{πr^2} = ?`,
          reason: 'Compare the big red circle (radius d) with the true green circle (radius r).',
          caption: 'If you square the diameter instead of the radius, how many times too large is your answer?',
          predict: {
            prompt: 'Using diameter d instead of radius r in πr² makes the area how many times too big?',
            choices: [
              { id: 'c1', label: '2× too big', role: 'moves', isCorrect: false, feedback: 'Diameter is 2× radius, and squaring multiplies that factor by itself.' },
              { id: 'c2', label: '4× too big', role: 'proven', isCorrect: true, feedback: `Yes: (2r)² = 4r², so ${m.wrongPiCoeff}π is 4 times ${m.exactPiCoeff}π.` },
              { id: 'c3', label: 'Half as big', role: 'stays', isCorrect: false, feedback: 'Diameter is larger than radius, so squaring it overcounts.' },
            ],
          },
        },
        {
          id: 'dt2',
          label: 'Halve the diameter first',
          kind: 'answer',
          math: `r = \\frac{${m.d}}{2} = {proven:${m.r}}  ->  A = {proven:${m.exactPiCoeff}π}`,
          reason: `Half of ${m.d} is ${m.r}, and π × ${m.r}² = ${m.exactPiCoeff}π.`,
          caption: `Halve ${m.d} to {proven:r = ${m.r}} first, giving {proven:${m.exactPiCoeff}π}.`,
        },
      ],
    };
  }, 3),

  // 10.5 Slices of a circle (sector area & arc length)
  defineBoard({
    id: 'ch10-sector-arc',
    chapter: 10,
    sectionCode: '10.5',
    kind: 'example',
    schoolTopicCodes: [],
  }, v => {
    const m = ch10SectorArcModel(v);
    return {
      title: `Find area and arc length of a ${m.theta}° sector (r = ${m.r} cm)`,
      prompt: `A {moves:${m.theta}°} slice is {stays:${m.fracWord}} of a full circle, so take {stays:${m.fracWord}} of area and circumference.`,
      sayBack: 'A sector with angle θ is θ/360 of its circle. Its area and its arc length are that share of the whole.',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        const cx = 196, cy = 166, r = 68;
        const rad = (-m.theta * Math.PI) / 180;
        const ex = Math.round(cx + Math.cos(rad) * r);
        const ey = Math.round(cy + Math.sin(rad) * r);
        return drawAngleDiagram({
          banner: i === 0
            ? `SHARE OF CIRCLE: ${m.theta}° ÷ 360° = ${m.fracWord}`
            : `SECTOR AREA = ${fmtNum(m.sectorArea)} CM² · ARC = ${fmtNum(m.arcLen)} CM`,
          circles: [{ cx, cy, r, role: 'muted', dashed: true }],
          lines: [
            { x1: cx, y1: cy, x2: cx + r, y2: cy, role: 'given', width: 2.5 },
            { x1: cx, y1: cy, x2: ex, y2: ey, role: 'given', width: 2.5 },
          ],
          arcs: [
            { cx, cy, r, startDeg: -m.theta, endDeg: 0, role: 'proven', label: i >= 1 ? `Arc ${fmtNum(m.arcLen)}` : `${m.fracWord} rim`, animate: true },
            { cx, cy, r: 26, startDeg: -m.theta, endDeg: 0, role: 'moves', label: `${m.theta}°` },
          ],
          labels: [
            { x: cx + 34, y: cy + 18, text: `r = ${m.r} cm`, role: 'given', size: 12 },
            ...(i >= 1 ? [{ x: 350, y: 158, text: `Area = ${fmtNum(m.sectorArea)} cm²`, role: 'proven', size: 13 }] : []),
          ],
        }, pose);
      },
      steps: [
        {
          id: 'sa1',
          label: `Find the fraction of the full circle (${m.theta}° ÷ 360°)`,
          math: `\\frac{{moves:${m.theta}°}}{360°} = {stays:\\frac{1}{${m.fracDen}}}`,
          reason: 'A full circle turns 360°, so divide the slice angle by 360°.',
          caption: `A {moves:${m.theta}°} slice is {stays:${m.fracWord}} of the whole circle.`,
        },
        {
          id: 'sa2',
          label: `Take ${m.fracWord} of full area and circumference`,
          kind: 'answer',
          math: `\\text{Area} = \\frac{${fmtNum(m.fullArea)}}{${m.fracDen}} = {proven:${fmtNum(m.sectorArea)}\\text{ cm}^2},   \\text{Arc} = \\frac{${fmtNum(m.fullCirc)}}{${m.fracDen}} = {proven:${fmtNum(m.arcLen)}\\text{ cm}}`,
          reason: `Full area is about ${fmtNum(m.fullArea)} cm² and full rim is about ${fmtNum(m.fullCirc)} cm.`,
          caption: `Sector area is {proven:${fmtNum(m.sectorArea)} cm²}, and arc length is {proven:${fmtNum(m.arcLen)} cm}.`,
        },
      ],
    };
  }, 3),

  // 10.6 Prism volume (preserved ID + schoolTopicCodes)
  defineBoard({
    id: 'ch10-prism-volume',
    chapter: 10,
    sectionCode: '10.6',
    kind: 'example',
    schoolTopicCodes: ['5.2'],
  }, v => {
    const m = ch10Model(v);
    return {
      title: 'Find the volume of a trapezium prism',
      prompt: `Find the {given:front trapezium face} first, then sweep it along the {moves:length ${m.prismL} cm}.`,
      sayBack: 'Any prism’s volume is its front cross-section area multiplied by its length.',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        return drawShapeGeometry({
          banner: i === 0
            ? `TRAPEZIUM FACE = ½(${m.trapA} + ${m.trapB}) × ${m.trapH} = ${m.trapArea} CM²`
            : `VOLUME = ${m.trapArea} × ${m.prismL} = ${m.prismVol} CM³`,
          polygons: [
            { points: [[88, 198], [218, 198], [192, 134], [114, 134]], role: 'given', fillOpacity: 0.25 },
            ...(i >= 1 ? [
              { points: [[192, 134], [312, 92], [338, 156], [218, 198]], role: 'proven', fillOpacity: 0.18 },
              { points: [[114, 134], [234, 92], [312, 92], [192, 134]], role: 'moves', fillOpacity: 0.14 },
            ] : []),
          ],
          labels: [
            { x: 153, y: 174, text: `Face = ${m.trapArea}`, role: 'given', size: 13 },
            { x: 153, y: 124, text: `${m.trapA} cm`, role: 'given', size: 11.5 },
            { x: 153, y: 216, text: `${m.trapB} cm`, role: 'given', size: 11.5 },
            ...(i >= 1 ? [{ x: 300, y: 186, text: `Length = ${m.prismL} cm`, role: 'moves', size: 12 }] : []),
          ],
        }, pose);
      },
      steps: [
        {
          id: 'pv1',
          label: 'Find the front trapezium face area',
          math: `\\frac{1}{2}({given:${m.trapA} + ${m.trapB}}) × {given:${m.trapH}} = {given:${m.trapArea}\\text{ cm}^2}`,
          reason: `Average the two parallel sides (${(m.trapA + m.trapB) / 2}) and multiply by height ${m.trapH}.`,
          caption: `The front trapezium face has area {given:${m.trapArea} cm²}.`,
        },
        {
          id: 'pv2',
          label: `Multiply face area by length ${m.prismL}`,
          kind: 'answer',
          math: `{given:${m.trapArea}} × {moves:${m.prismL}} = {proven:${m.prismVol}\\text{ cm}^3}`,
          reason: `Stacking ${m.prismL} layers of ${m.trapArea} cm² sweeps out ${m.prismVol} cubic centimetres.`,
          caption: `Sweeping ${m.trapArea} cm² across ${m.prismL} cm gives volume {proven:${m.prismVol} cm³}.`,
        },
      ],
    };
  }, 3),

  // 10.7 Wrapping a solid (surface area from net)
  defineBoard({
    id: 'ch10-surface-area',
    chapter: 10,
    sectionCode: '10.7',
    kind: 'example',
    schoolTopicCodes: [],
  }, v => {
    const m = ch10SurfaceAreaModel(v);
    const s = 44;
    const sq = (gx, gy, role) => ({
      points: [[116 + gx * s, 72 + gy * s], [116 + (gx + 1) * s, 72 + gy * s], [116 + (gx + 1) * s, 72 + (gy + 1) * s], [116 + gx * s, 72 + (gy + 1) * s]],
      role,
      fillOpacity: 0.2,
    });
    return {
      title: `Find the surface area of a ${m.edge} cm cube from its net`,
      prompt: `Unfold the cube into {stays:6 equal square faces}, each measuring {given:${m.edge} × ${m.edge} cm}.`,
      sayBack: 'Surface area adds up the area of every face. Its net lays every face out flat to count.',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        const polys = [
          sq(1, 1, 'given'),
          ...(i >= 1 ? [sq(0, 1, 'proven'), sq(2, 1, 'proven'), sq(3, 1, 'proven'), sq(1, 0, 'proven'), sq(1, 2, 'proven')] : []),
        ];
        return drawShapeGeometry({
          banner: i === 0
            ? `ONE SQUARE FACE = ${m.edge} × ${m.edge} = ${m.faceArea} CM²`
            : `6 EQUAL FACES ON THE NET → 6 × ${m.faceArea} = ${m.surfaceArea} CM²`,
          polygons: polys,
          labels: [
            { x: 116 + 1.5 * s, y: 72 + 1.5 * s + 5, text: `${m.faceArea}`, role: 'given', size: 13 },
            ...(i >= 1 ? [
              { x: 356, y: 190, text: `Total = ${m.surfaceArea} cm²`, role: 'proven', size: 14 },
              { x: 116 + 1.5 * s, y: 72 + 0.5 * s + 5, text: `${m.faceArea}`, role: 'proven', size: 12 },
              { x: 116 + 0.5 * s, y: 72 + 1.5 * s + 5, text: `${m.faceArea}`, role: 'proven', size: 12 },
              { x: 116 + 2.5 * s, y: 72 + 1.5 * s + 5, text: `${m.faceArea}`, role: 'proven', size: 12 },
              { x: 116 + 3.5 * s, y: 72 + 1.5 * s + 5, text: `${m.faceArea}`, role: 'proven', size: 12 },
              { x: 116 + 1.5 * s, y: 72 + 2.5 * s + 5, text: `${m.faceArea}`, role: 'proven', size: 12 },
            ] : []),
          ],
        }, pose);
      },
      steps: [
        {
          id: 'su1',
          label: 'Find the area of one square face',
          math: `{given:${m.edge}} × {given:${m.edge}} = {given:${m.faceArea}\\text{ cm}^2}`,
          reason: `Every face of the cube is a ${m.edge} cm by ${m.edge} cm square.`,
          caption: `One face has area {given:${m.faceArea} cm²}.`,
        },
        {
          id: 'su2',
          label: 'Multiply by all 6 faces on the net',
          kind: 'answer',
          math: `{stays:6} × {given:${m.faceArea}} = {proven:${m.surfaceArea}\\text{ cm}^2}`,
          reason: 'Counting all 6 squares in the flat net ensures no face is missed.',
          caption: `All 6 faces together give surface area {proven:${m.surfaceArea} cm²}.`,
        },
      ],
    };
  }, 3),

  // 10.8 Leaning stacks (Cavalieri's principle on a cylinder)
  defineBoard({
    id: 'ch10-cavalieri',
    chapter: 10,
    sectionCode: '10.8',
    kind: 'example',
    schoolTopicCodes: [],
  }, v => {
    const m = ch10CavalieriModel(v);
    return {
      title: `Find cylinder volume (r = ${m.r} cm, h = ${m.h} cm) upright or leaning`,
      prompt: `Every horizontal coin slice has area {given:π × ${m.r}²}, so leaning the stack keeps volume unchanged.`,
      sayBack: 'Equal slices at every height give equal volumes. Leaning a stack does not change how much it holds.',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        const shift = i >= 1 ? 36 : 0;
        const slices = [0, 1, 2, 3, 4].map(k => {
          const y = 204 - k * 24;
          const x = 132 + (k / 4) * shift;
          return { points: [[x - 42, y], [x + 42, y], [x + 42, y - 16], [x - 42, y - 16]], role: 'given', fillOpacity: 0.2 };
        });
        const leanSlices = [0, 1, 2, 3, 4].map(k => {
          const y = 204 - k * 24;
          const x = 286 + (k / 4) * 44;
          return { points: [[x - 42, y], [x + 42, y], [x + 42, y - 16], [x - 42, y - 16]], role: 'proven', fillOpacity: 0.2 };
        });
        return drawShapeGeometry({
          banner: i === 0
            ? `SLICE AREA ≈ 3.14 × ${m.rSq} = ${fmtNum(m.sliceArea)} CM²`
            : `VOLUME = ${fmtNum(m.sliceArea)} × ${m.h} = ${fmtNum(m.vol)} CM³ (UPRIGHT OR LEANING)`,
          polygons: i === 0 ? slices : [...slices, ...leanSlices],
          labels: [
            { x: 132, y: 226, text: `r = ${m.r}, h = ${m.h}`, role: 'given', size: 12 },
            ...(i >= 1 ? [{ x: 308, y: 226, text: `Same volume = ${fmtNum(m.vol)} cm³`, role: 'proven', size: 12 }] : []),
          ],
        }, pose);
      },
      steps: [
        {
          id: 'cv1',
          label: 'Find the area of one circular slice',
          math: `\\text{Slice} ≈ 3.14 × {given:${m.r}^2} = 3.14 × ${m.rSq} = {given:${fmtNum(m.sliceArea)}\\text{ cm}^2}`,
          reason: `Every horizontal layer through the tin is a circle of radius ${m.r} cm.`,
          caption: `Each circular slice has area about {given:${fmtNum(m.sliceArea)} cm²}.`,
        },
        {
          id: 'cv2',
          label: `Multiply by straight height ${m.h} cm`,
          kind: 'answer',
          math: `V ≈ {given:${fmtNum(m.sliceArea)}} × {moves:${m.h}} = {proven:${fmtNum(m.vol)}\\text{ cm}^3}`,
          reason: 'Sliding the slices sideways into a leaning stack does not change any slice or the height.',
          caption: `The tin holds about {proven:${fmtNum(m.vol)} cm³}, whether upright or leaning.`,
        },
      ],
    };
  }, 3),
];
