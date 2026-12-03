// Chapter 12 worked-example & misconception micro-boards (Pythagoras & Trigonometry).
import { drawShapeGeometry, drawAngleDiagram, drawRightTriangleTrig, fmtNum } from '@saxster/atlas/board_diagrams.js';
import { defineBoard } from './factory.js';
import {
  ch12Model,
  ch12HypotenuseModel,
  ch12TrigRampModel,
  ch12TrigLadderModel,
  ch12RadiansModel,
  ch12SineRuleModel,
  ch12CosineRuleModel,
} from '../models/vol3.js';

export const CH12_BOARDS = [
  // 12.1 The longest side (spotting the hypotenuse)
  defineBoard({
    id: 'ch12-hypotenuse',
    chapter: 12,
    sectionCode: '12.1',
    kind: 'example',
    schoolTopicCodes: [],
  }, v => {
    const m = ch12HypotenuseModel(v);
    return {
      title: `Spot the hypotenuse of a ${m.s1}–${m.s2}–${m.hyp} right triangle`,
      prompt: `Find the {given:90° right-angle corner}. The side facing straight across from it is the {stays:hypotenuse}.`,
      sayBack: 'In a right-angled triangle, the side across from the right angle is the hypotenuse, the longest side.',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        return drawRightTriangleTrig({
          banner: i === 0
            ? `RIGHT ANGLE SITS BETWEEN ${m.s1} CM AND ${m.s2} CM`
            : `SIDE FACING 90° IS HYPOTENUSE = ${m.hyp} CM (LONGEST SIDE)`,
          adjLabel: `${m.s2} cm (short leg)`,
          oppLabel: `${m.s1} cm`,
          hypLabel: i >= 1 ? `Hypotenuse = ${m.hyp} cm` : `${m.hyp} cm`,
          adjRole: 'given',
          oppRole: 'given',
          hypRole: i >= 1 ? 'proven' : 'stays',
          ratioText: i >= 1 ? `${m.hyp} > ${m.s2} > ${m.s1}` : 'Faces 90°',
        }, pose);
      },
      steps: [
        {
          id: 'hy1',
          label: 'Locate the 90° corner between the two shorter legs',
          math: `\\text{Legs meeting at } 90°: {given:${m.s1}\\text{ cm}} \\text{ and } {given:${m.s2}\\text{ cm}}`,
          reason: 'The square corner mark always sits between the two shorter sides.',
          caption: `The right angle sits between the {given:${m.s1} cm} and {given:${m.s2} cm} sides.`,
        },
        {
          id: 'hy2',
          label: 'Name the side straight across as the hypotenuse',
          kind: 'answer',
          math: `\\text{Hypotenuse} = {proven:${m.hyp}\\text{ cm}}   (${m.hyp} > ${m.s2} > ${m.s1})`,
          reason: 'Facing the largest angle (90°) forces this side to be the longest in the triangle.',
          caption: `The {proven:${m.hyp} cm} side faces the right angle, so it is the hypotenuse.`,
        },
      ],
    };
  }, 3),

  // 12.1 Mistake micro-board (preserved ID + predict-gate)
  defineBoard({
    id: 'ch12-short-side-trap',
    chapter: 12,
    sectionCode: '12.1',
    kind: 'mistake',
    schoolTopicCodes: [],
    misconceptionIds: ['added-sides', 'forgot-square-root'],
    ctaLabel: 'See why a shorter side subtracts',
  }, v => {
    const m = ch12Model(v);
    const wrong1 = Number(m.wrongLeg.toFixed(1));
    return {
      title: 'Finding a shorter side? Subtract, never add',
      sayBack: 'The hypotenuse is always the longest side—finding a shorter side must subtract, then take the square root.',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        return drawShapeGeometry({
          banner: i === 0
            ? `ADDING GIVES √${m.sumSq} ≈ ${wrong1} — LONGER THAN HYPOTENUSE ${m.hyp}`
            : i === 1
              ? `PREDICT THE MISSING SHORT SIDE (HYPOTENUSE = ${m.hyp}, LEG = ${m.leg})`
              : `SUBTRACTING GIVES √(${m.hypSq} − ${m.legSq}) = √${m.diffSq} = ${m.trueLeg} ✓`,
          polygons: [{ points: [[132, 206], [296, 206], [296, 108]], role: 'given', fillOpacity: 0.16 }],
          labels: [
            { x: 184, y: 138, text: `Longest = ${m.hyp}`, role: 'given' },
            { x: 326, y: 162, text: `${m.leg}`, role: 'stays' },
            { x: 214, y: 226, text: i === 0 ? `${wrong1}? (> ${m.hyp})` : i === 1 ? 'a = ?' : `a = ${m.trueLeg} (< ${m.hyp} ✓)`, role: i === 0 ? 'moves' : (i === 1 ? 'stays' : 'proven') },
          ],
        }, pose);
      },
      steps: [
        {
          id: 'pst1',
          label: 'Adding makes a short side longer than the hypotenuse',
          kind: 'mistake',
          math: `\\sqrt{${m.hyp}^2 + ${m.leg}^2} = {moves:${wrong1}} > ${m.hyp}`,
          reason: `No short side can ever be longer than the longest side (${m.hyp}).`,
          caption: `Adding gives {moves:${wrong1}}, which cannot fit inside a triangle with longest side ${m.hyp}.`,
        },
        {
          id: 'pst-pred',
          kind: 'predict-gate',
          label: 'Predict the missing shorter leg a',
          math: `a = \\sqrt{${m.hyp}^2 − ${m.leg}^2}`,
          reason: 'Subtract the smaller square from the hypotenuse square, then take the square root.',
          caption: `With hypotenuse ${m.hyp} and one leg ${m.leg}, what is the other short side?`,
          predict: {
            prompt: `Hypotenuse = ${m.hyp}, one leg = ${m.leg}. What is the other short leg?`,
            choices: [
              { id: 'c1', label: `${m.diffSq}`, role: 'moves', isCorrect: false, feedback: `${m.diffSq} is a², before taking the square root.` },
              { id: 'c2', label: `${m.trueLeg}`, role: 'proven', isCorrect: true, feedback: `Yes: √(${m.hypSq} − ${m.legSq}) = √${m.diffSq} = ${m.trueLeg}.` },
              { id: 'c3', label: `${wrong1}`, role: 'stays', isCorrect: false, feedback: `Adding gives ${wrong1}, which is longer than the hypotenuse ${m.hyp}.` },
            ],
          },
        },
        {
          id: 'pst2',
          label: `Subtract the smaller square from ${m.hyp}², then root`,
          kind: 'answer',
          math: `a = \\sqrt{${m.hyp}^2 − ${m.leg}^2} = \\sqrt{${m.diffSq}} = {proven:${m.trueLeg}}`,
          reason: `Check: ${m.trueLeg}² + ${m.leg}² = ${m.diffSq} + ${m.legSq} = ${m.hypSq} = ${m.hyp}².`,
          caption: `Subtracting gives √${m.diffSq} = {proven:${m.trueLeg}}, cleanly shorter than ${m.hyp}.`,
        },
      ],
    };
  }, 3),

  // 12.2 Pythagoras (preserved ID)
  defineBoard({
    id: 'ch12-pythagoras',
    chapter: 12,
    sectionCode: '12.2',
    kind: 'example',
    schoolTopicCodes: [],
  }, v => {
    const m = ch12Model(v);
    return {
      title: `Find the longest side of a ${m.a}–${m.b} right triangle`,
      prompt: 'Add the squares on the {given:two shorter sides} to get the square on the {proven:longest side}.',
      sayBack: 'In any right-angled triangle, the two smaller squares add up to the square on the longest side.',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        return drawShapeGeometry({
          banner: i === 0
            ? `SQUARES ON SHORT SIDES: ${m.a}² = ${m.aSq} AND ${m.b}² = ${m.bSq}`
            : `${m.aSq} + ${m.bSq} = ${m.cSq} → LONGEST SIDE = √${m.cSq} = ${m.c}`,
          polygons: [
            { points: [[156, 188], [244, 188], [244, 122]], role: 'stays', fillOpacity: 0.28 },
            { points: [[156, 188], [244, 188], [244, 240], [156, 240]], role: 'moves', fillOpacity: 0.2 },
            { points: [[244, 122], [298, 122], [298, 188], [244, 188]], role: 'given', fillOpacity: 0.2 },
          ],
          labels: [
            { x: 200, y: 218, text: `${m.b}² = ${m.bSq}`, role: 'moves' },
            { x: 272, y: 158, text: `${m.a}² = ${m.aSq}`, role: 'given' },
            { x: 184, y: 146, text: i >= 1 ? `c = √${m.cSq} = ${m.c}` : 'c = ?', role: 'proven' },
          ],
        }, pose);
      },
      steps: [
        {
          id: 'py1',
          label: 'Square and add the two shorter sides',
          math: `{given:${m.a}^2} + {moves:${m.b}^2} = ${m.aSq} + ${m.bSq} = {stays:${m.cSq}}`,
          reason: `The squares built on ${m.a} and ${m.b} hold ${m.aSq} and ${m.bSq} unit squares: ${m.cSq} total.`,
          caption: `Add the two smaller squares: ${m.aSq} + ${m.bSq} = {stays:${m.cSq}}.`,
        },
        {
          id: 'py2',
          label: 'Take the square root to get the side',
          kind: 'answer',
          math: `c = \\sqrt{{stays:${m.cSq}}} = {proven:${m.c}}`,
          reason: `A square of area ${m.cSq} has side length ${m.c}.`,
          caption: `Square root of ${m.cSq} gives longest side {proven:${m.c}}.`,
        },
      ],
    };
  }, 3),

  // 12.3 How steep is a ramp: tan θ = opp / adj (includes predict-gate)
  defineBoard({
    id: 'ch12-trig-ramp',
    chapter: 12,
    sectionCode: '12.3',
    kind: 'example',
    schoolTopicCodes: [],
  }, v => {
    const m = ch12TrigRampModel(v);
    return {
      title: `Measure ramp steepness: tan θ = ${m.opp} ÷ ${m.adj}`,
      prompt: `Divide the {moves:vertical rise (${m.opp} m)} by the {given:ground run (${m.adj} m)} to get tan θ.`,
      sayBack: 'tan θ is the rise ÷ the run. It depends on the angle θ, not on how big the ramp is.',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        return drawRightTriangleTrig({
          banner: i === 0
            ? `RAMP RISES ${m.opp} M OVER ${m.adj} M ALONG THE GROUND`
            : i === 1
              ? `PREDICT tan θ = RISE ÷ RUN`
              : `tan θ = ${m.opp} ÷ ${m.adj} = ${fmtNum(m.tanVal)} (θ ≈ ${m.deg}°)`,
          adjLabel: `run = ${m.adj} m`,
          oppLabel: `rise = ${m.opp} m`,
          hypLabel: 'ramp',
          angleLabel: 'θ',
          adjRole: 'given',
          oppRole: 'moves',
          hypRole: 'stays',
          ratioText: i >= 2 ? `tan θ = ${fmtNum(m.tanVal)}` : 'tan θ = opp ÷ adj',
        }, pose);
      },
      steps: [
        {
          id: 'trm1',
          label: 'Identify opposite (rise) and adjacent (run) to θ',
          math: `\\text{opp} = {moves:${m.opp}\\text{ m}},   \\text{adj} = {given:${m.adj}\\text{ m}}`,
          reason: 'Opposite sits across from θ; adjacent runs along the ground beside θ.',
          caption: `The ramp rises {moves:${m.opp} m} over {given:${m.adj} m} along the ground.`,
        },
        {
          id: 'trm-pred',
          kind: 'predict-gate',
          label: 'Predict the value of tan θ',
          math: `\\text{tan } θ = \\frac{\\text{opp}}{\\text{adj}} = ?`,
          reason: 'Divide rise by run, keeping opposite on top.',
          caption: `Before calculating, predict tan θ for rise ${m.opp} m and run ${m.adj} m.`,
          predict: {
            prompt: `A ramp rises ${m.opp} m over ${m.adj} m along the ground. What is tan θ?`,
            choices: [
              { id: 'c1', label: `${fmtNum(m.tanVal)}`, role: 'proven', isCorrect: true, feedback: `Yes: tan θ = rise ÷ run = ${m.opp} ÷ ${m.adj} = ${fmtNum(m.tanVal)}.` },
              { id: 'c2', label: `${fmtNum(m.wrongTan)}`, role: 'moves', isCorrect: false, feedback: `That divides run ÷ rise (${m.adj} ÷ ${m.opp}) upside down.` },
              { id: 'c3', label: `${m.opp + m.adj}`, role: 'stays', isCorrect: false, feedback: 'tan θ is a ratio (rise divided by run), not a sum.' },
            ],
          },
        },
        {
          id: 'trm2',
          label: 'Compute tan θ = opp ÷ adj',
          kind: 'answer',
          math: `\\text{tan } θ = \\frac{{moves:${m.opp}}}{{given:${m.adj}}} = {proven:${fmtNum(m.tanVal)}}`,
          reason: `Any scaled ramp rising ${fmtNum(m.tanVal)} m per metre along makes the same angle (about ${m.deg}°).`,
          caption: `tan θ = ${m.opp} ÷ ${m.adj} = {proven:${fmtNum(m.tanVal)}}, locking the ramp angle at ${m.deg}°.`,
        },
      ],
    };
  }, 3),

  // 12.4 Height for every metre of slope (sin / cos ladder)
  defineBoard({
    id: 'ch12-trig-ladder',
    chapter: 12,
    sectionCode: '12.4',
    kind: 'example',
    schoolTopicCodes: [],
  }, v => {
    const m = ch12TrigLadderModel(v);
    return {
      title: `Find wall height of a ${m.hyp} m ladder at ${m.deg}°`,
      prompt: `Multiply the {stays:ladder length (${m.hyp} m)} by {moves:sin ${m.deg}°} to get height up the wall.`,
      sayBack: 'sin θ is height ÷ hypotenuse and cos θ is across ÷ hypotenuse. Both belong to the angle, whatever the size.',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        return drawRightTriangleTrig({
          banner: i === 0
            ? `LADDER = ${m.hyp} M AT ${m.deg}° · sin ${m.deg}° ≈ ${fmtNum(m.sinVal)}`
            : `WALL HEIGHT = ${m.hyp} × ${fmtNum(m.sinVal)} = ${fmtNum(m.height)} M`,
          adjLabel: i >= 1 ? `base ≈ ${fmtNum(m.reach)} m` : 'ground',
          oppLabel: i >= 1 ? `h = ${fmtNum(m.height)} m` : 'height = ?',
          hypLabel: `ladder = ${m.hyp} m`,
          angleLabel: `${m.deg}°`,
          adjRole: 'given',
          oppRole: i >= 1 ? 'proven' : 'moves',
          hypRole: 'stays',
          ratioText: `h = ${m.hyp} × sin ${m.deg}°`,
        }, pose);
      },
      steps: [
        {
          id: 'ld1',
          label: `Link height and ladder with sin ${m.deg}°`,
          math: `\\text{sin } ${m.deg}° = \\frac{\\text{height}}{{stays:${m.hyp}}} = {moves:${fmtNum(m.sinVal)}}`,
          reason: `Every 1 m along a ${m.deg}° slope climbs ${fmtNum(m.sinVal)} m straight up.`,
          caption: `At ${m.deg}°, sine gives vertical height per metre of ladder: {moves:${fmtNum(m.sinVal)}}.`,
        },
        {
          id: 'ld2',
          label: `Multiply ladder length by sin ${m.deg}°`,
          kind: 'answer',
          math: `\\text{height} = {stays:${m.hyp}} × {moves:${fmtNum(m.sinVal)}} = {proven:${fmtNum(m.height)}\\text{ m}}`,
          reason: `Horizontal ground reach uses cosine: ${m.hyp} × ${fmtNum(m.cosVal)} ≈ ${fmtNum(m.reach)} m.`,
          caption: `The ladder reaches {proven:${fmtNum(m.height)} m} up the wall.`,
        },
      ],
    };
  }, 3),

  // 12.5 Unit circle sin & cos (preserved ID)
  defineBoard({
    id: 'ch12-unit-circle',
    chapter: 12,
    sectionCode: '12.5',
    kind: 'example',
    schoolTopicCodes: [],
  }, v => {
    const m = ch12Model(v);
    const sTxt = fmtNum(m.sinVal);
    const cTxt = fmtNum(m.cosVal);
    return {
      title: `Read sin ${m.deg}° and cos ${m.deg}° on the unit circle`,
      prompt: `Turn a {stays:radius of length 1} up by {given:${m.deg}°}: height is {moves:sin ${m.deg}°} and across is {proven:cos ${m.deg}°}.`,
      sayBack: 'On a radius-1 circle, sine is the height and cosine is the horizontal reach.',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        const cx = 210, cy = 162, r = 74;
        const rad = (m.deg * Math.PI) / 180;
        const px = Math.round(cx + Math.cos(rad) * r);
        const py = Math.round(cy - Math.sin(rad) * r);
        return drawShapeGeometry({
          banner: i === 0
            ? `RADIUS = 1 TURNED UP ${m.deg}°`
            : `HEIGHT sin ${m.deg}° ≈ ${sTxt}, ACROSS cos ${m.deg}° ≈ ${cTxt}`,
          circles: [{ cx, cy, r, role: 'given', fill: false }],
          lines: [
            { x1: cx - r - 18, y1: cy, x2: cx + r + 18, y2: cy, role: 'muted', width: 1.4 },
            { x1: cx, y1: cy - r - 14, x2: cx, y2: cy + r + 14, role: 'muted', width: 1.4 },
            { x1: cx, y1: cy, x2: px, y2: py, role: 'stays', width: 2.6 },
            { x1: px, y1: cy, x2: px, y2: py, role: 'moves', width: 2.6 },
            { x1: cx, y1: cy, x2: px, y2: cy, role: 'proven', width: 2.6 },
          ],
          labels: [
            { x: px + 54, y: Math.round((cy + py) / 2) + 4, text: `sin ${m.deg}° ≈ ${sTxt}`, role: 'moves', size: 12 },
            ...(i >= 1 ? [{ x: Math.round((cx + px) / 2), y: cy + 18, text: `cos ${m.deg}° ≈ ${cTxt}`, role: 'proven', size: 12 }] : []),
            { x: cx + 22, y: cy - 28, text: '1', role: 'stays', size: 12 },
          ],
        }, pose);
      },
      steps: [
        {
          id: 'uc1',
          label: `Read the height for sin ${m.deg}°`,
          math: `\\text{sin } ${m.deg}° ≈ {moves:${sTxt}}`,
          reason: `At ${m.deg}°, the vertical drop from the tip to the x-axis measures ${sTxt} of the radius.`,
          caption: `The vertical height at ${m.deg}° is {moves:${sTxt}}.`,
        },
        {
          id: 'uc2',
          label: `Read the horizontal reach for cos ${m.deg}°`,
          kind: 'answer',
          math: `\\text{cos } ${m.deg}° ≈ {proven:${cTxt}}   (${sTxt}^2 + ${cTxt}^2 = 1)`,
          reason: 'Pythagoras on the radius-1 triangle locks sin² + cos² = 1.',
          caption: `Horizontal reach is {proven:${cTxt}}, and height² + reach² stays equal to 1.`,
        },
      ],
    };
  }, 3),

  // 12.6 Measuring a turn by its arc (radians)
  defineBoard({
    id: 'ch12-radians',
    chapter: 12,
    sectionCode: '12.6',
    kind: 'example',
    schoolTopicCodes: [],
  }, v => {
    const m = ch12RadiansModel(v);
    const cx = 220, cy = 166, r = 68;
    const rad = (-m.deg * Math.PI) / 180;
    const ex = Math.round(cx + Math.cos(rad) * r);
    const ey = Math.round(cy + Math.sin(rad) * r);
    return {
      title: `Convert ${m.deg}° into radians (${m.piFrac})`,
      prompt: `A half turn of {given:180°} equals {stays:π radians}, so divide π by {moves:${m.den}} for ${m.deg}°.`,
      sayBack: 'One radian is the angle whose arc is one radius long. A full turn is 2π radians.',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        return drawAngleDiagram({
          banner: i === 0
            ? `HALF TURN 180° = π RADIANS (≈ 3.14)`
            : `${m.deg}° = 180° ÷ ${m.den} = ${m.piFrac} RADIANS (≈ ${m.radApprox})`,
          circles: [{ cx, cy, r, role: 'muted', dashed: true }],
          lines: [
            { x1: cx - r, y1: cy, x2: cx + r, y2: cy, role: 'given', width: 2 },
            { x1: cx, y1: cy, x2: ex, y2: ey, role: 'proven', width: 2.6, animate: true },
          ],
          arcs: [
            { cx, cy, r, startDeg: -180, endDeg: 0, role: 'stays', label: 'π rad (180°)' },
            ...(i >= 1 ? [{ cx, cy, r: 42, startDeg: -m.deg, endDeg: 0, role: 'proven', label: m.piFrac, animate: true }] : []),
          ],
          labels: [
            { x: cx + 38, y: cy + 18, text: 'r = 1', role: 'given', size: 12 },
          ],
        }, pose);
      },
      steps: [
        {
          id: 'ra1',
          label: 'Anchor on a half turn: 180° = π radians',
          math: `{given:180°} = {stays:π\\text{ radians}} ≈ 3.14`,
          reason: 'A full circle rim is 2π radii long, so half a turn covers π radii.',
          caption: `A half turn of {given:180°} is {stays:π radians}, about 3.14.`,
        },
        {
          id: 'ra2',
          label: `Take 1/${m.den} of a half turn for ${m.deg}°`,
          kind: 'answer',
          math: `${m.deg}° = \\frac{{stays:π}}{{moves:${m.den}}} ≈ {proven:${m.radApprox}\\text{ radians}}`,
          reason: `Since ${m.deg}° is 1/${m.den} of 180°, divide π by ${m.den}.`,
          caption: `${m.deg}° equals {proven:${m.piFrac} radians}, about {proven:${m.radApprox}}.`,
        },
      ],
    };
  }, 3),

  // 12.7 Triangles with no right angle (sine rule)
  defineBoard({
    id: 'ch12-sine-rule',
    chapter: 12,
    sectionCode: '12.7',
    kind: 'example',
    schoolTopicCodes: [],
  }, v => {
    const m = ch12SineRuleModel(v);
    return {
      title: `Find side b using the sine rule (a = ${m.a}, sin A = ${fmtNum(m.sinA)})`,
      prompt: `Pair each side with the {moves:sine of the angle across from it}. Both ratios stay equal.`,
      sayBack: 'In any triangle, each side ÷ the sine of the angle across from it gives the same number.',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        return drawRightTriangleTrig({
          banner: i === 0
            ? `KNOWN PAIR: a ÷ sin A = ${m.a} ÷ ${fmtNum(m.sinA)} = ${fmtNum(m.ratio)}`
            : `SIDE b = ${fmtNum(m.ratio)} × sin B (${fmtNum(m.sinB)}) = ${fmtNum(m.b)} CM`,
          A: [78, 210],
          B: [346, 210],
          C: [252, 86],
          rightAt: null,
          adjLabel: `sin A = ${fmtNum(m.sinA)} · sin B = ${fmtNum(m.sinB)}`,
          oppLabel: `a = ${m.a} cm`,
          hypLabel: i >= 1 ? `b = ${fmtNum(m.b)} cm` : 'b = ?',
          adjRole: 'stays',
          oppRole: 'given',
          hypRole: i >= 1 ? 'proven' : 'moves',
          angleLabel: 'A',
          ratioText: `a/sin A = b/sin B = ${fmtNum(m.ratio)}`,
        }, pose);
      },
      steps: [
        {
          id: 'sr1',
          label: 'Find the constant ratio a ÷ sin A',
          math: `\\frac{{given:${m.a}}}{{stays:${fmtNum(m.sinA)}}} = {stays:${fmtNum(m.ratio)}}`,
          reason: 'Every side-to-opposite-sine pair in this triangle shares this exact diameter ratio.',
          caption: `Dividing side a by sin A gives the shared ratio {stays:${fmtNum(m.ratio)}}.`,
        },
        {
          id: 'sr2',
          label: 'Multiply by sin B to find side b',
          kind: 'answer',
          math: `b = {stays:${fmtNum(m.ratio)}} × {moves:${fmtNum(m.sinB)}} = {proven:${fmtNum(m.b)}\\text{ cm}}`,
          reason: 'Keeping b ÷ sin B equal to the same ratio solves directly for b.',
          caption: `Multiplying by sin B gives side b = {proven:${fmtNum(m.b)} cm}.`,
        },
      ],
    };
  }, 3),

  // 12.8 Pythagoras with a correction (cosine rule)
  defineBoard({
    id: 'ch12-cosine-rule',
    chapter: 12,
    sectionCode: '12.8',
    kind: 'example',
    schoolTopicCodes: [],
  }, v => {
    const m = ch12CosineRuleModel(v);
    return {
      title: `Use the cosine rule on sides ${m.a} cm and ${m.b} cm at ${m.degC}°`,
      prompt: `Start with {given:${m.a}² + ${m.b}²}, then subtract the angle correction {moves:2ab cos ${m.degC}°}.`,
      sayBack: 'The cosine rule c² = a² + b² − 2ab cos C is Pythagoras’ theorem with a correction for the angle.',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        return drawRightTriangleTrig({
          banner: i === 0
            ? `c² = ${m.aSq} + ${m.bSq} − 2×${m.a}×${m.b}×${fmtNum(m.cosC)} = ${fmtNum(m.cSq)}`
            : `SQUARE ROOT: c = √${fmtNum(m.cSq)} ≈ ${fmtNum(m.c)} CM`,
          A: [84, 210],
          B: [334, 210],
          C: [204, 96],
          rightAt: null,
          adjLabel: `b = ${m.b} cm`,
          oppLabel: i >= 1 ? `c ≈ ${fmtNum(m.c)} cm` : 'c = ?',
          hypLabel: `a = ${m.a} cm`,
          angleLabel: `${m.degC}°`,
          adjRole: 'given',
          oppRole: i >= 1 ? 'proven' : 'moves',
          hypRole: 'given',
          ratioText: `cos ${m.degC}° = ${fmtNum(m.cosC)}`,
        }, pose);
      },
      steps: [
        {
          id: 'co1',
          label: 'Add a² + b² and subtract the 2ab cos C correction',
          math: `c^2 = {given:${m.aSq} + ${m.bSq}} − {moves:2 × ${m.a} × ${m.b} × ${fmtNum(m.cosC)}} = ${m.aSq + m.bSq} − ${fmtNum(m.corr)} = {stays:${fmtNum(m.cSq)}}`,
          reason: `Because ${m.degC}° is sharper than 90°, the third side is shorter than Pythagoras predicts.`,
          caption: `Subtracting the angle correction ${fmtNum(m.corr)} leaves c² = {stays:${fmtNum(m.cSq)}}.`,
        },
        {
          id: 'co2',
          label: 'Take the square root to find side c',
          kind: 'answer',
          math: `c = \\sqrt{{stays:${fmtNum(m.cSq)}}} ≈ {proven:${fmtNum(m.c)}\\text{ cm}}`,
          reason: 'When the angle is 90°, cos 90° = 0 and the correction vanishes back to Pythagoras.',
          caption: `Taking the square root gives side c ≈ {proven:${fmtNum(m.c)} cm}.`,
        },
      ],
    };
  }, 3),
];
