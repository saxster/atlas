// Chapter 3: Ratio, Proportions, Percentages & Growth — 10 parameterized Byrne boards (6 examples + 4 mistakes).
import { drawBarModel, drawShapeGeometry } from '@saxster/atlas/board_diagrams.js';
import { defineBoard } from './factory.js';
import {
  ch03Model,
  ch03RatioTrapModel,
  ch03UnitaryModel,
  ch03InversePropModel,
  ch03InverseTrapModel,
  ch03MultiplierModel,
  ch03ReversePctModel,
} from '../models/vol1.js';

export const CH03_BOARDS = [
  // 3.1 Ratio bar sharing (preserved ID + schoolTopicCodes 12.3)
  defineBoard({
    id: 'ch03-ratio-bar',
    chapter: 3,
    sectionCode: '3.1',
    kind: 'example',
    schoolTopicCodes: ['12.3'],
  }, v => {
    const m = ch03Model(v);
    return {
      title: `Share ₹${m.total} in the ratio ${m.pA} : ${m.pB}`,
      prompt: `Draw {given:${m.pA} equal bars} and {moves:${m.pB} equal bars}, then find the value of {stays:1 bar}.`,
      sayBack: 'Count the total equal parts first, find one part, then multiply.',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        const lbl = i >= 1 ? `₹${m.onePart}` : '1 part';
        const segsA = Array.from({ length: m.pA }, () => ({ label: lbl, role: 'given' }));
        const segsB = Array.from({ length: m.pB }, () => ({ label: lbl, role: 'moves' }));
        return drawBarModel({
          banner: i === 0
            ? `${m.parts} EQUAL PARTS MAKE ₹${m.total}`
            : `EACH PART = ₹${m.onePart} → ₹${m.shareA} AND ₹${m.shareB}`,
          badges: [{ role: 'stays', text: `1 part = ₹${m.onePart}` }],
          bars: [
            { label: `Share A (${m.pA})`, scale: m.pA / m.pB, segments: segsA, totalLabel: i >= 2 ? `₹${m.shareA}` : '' },
            { label: `Share B (${m.pB})`, scale: 1, segments: segsB, totalLabel: i >= 2 ? `₹${m.shareB}` : '' },
          ],
        }, pose);
      },
      steps: [
        {
          id: 'b1',
          label: 'Count all equal parts',
          math: `{given:${m.pA}} + {moves:${m.pB}} = {stays:${m.parts}} \\text{ parts}`,
          reason: `All ${m.parts} boxes are the exact same size.`,
          caption: `${m.pA} parts plus ${m.pB} parts gives {stays:${m.parts} equal parts}.`,
        },
        {
          id: 'b2',
          label: 'Find the value of 1 part',
          math: `\\frac{₹${m.total}}{{stays:${m.parts}}} = {stays:₹${m.onePart}}`,
          reason: `Divide ₹${m.total} equally across the ${m.parts} boxes.`,
          caption: `Each box holds {stays:₹${m.onePart}}.`,
        },
        {
          id: 'b3',
          label: 'Read both shares and check',
          kind: 'answer',
          math: `{given:₹${m.shareA}} \\text{ and } {moves:₹${m.shareB}}   ({proven:${m.shareA} + ${m.shareB} = ${m.total}})`,
          reason: `${m.pA} × ${m.onePart} = ₹${m.shareA} and ${m.pB} × ${m.onePart} = ₹${m.shareB}. They add back to ₹${m.total}.`,
          caption: `The shares are {given:₹${m.shareA}} and {moves:₹${m.shareB}}, summing back to {proven:₹${m.total}}.`,
        },
      ],
    };
  }, 3),

  // 3.1 Ratio parts difference trap (NEW mistake micro-board)
  defineBoard({
    id: 'ch03-ratio-parts-trap',
    chapter: 3,
    sectionCode: '3.1',
    kind: 'mistake',
    schoolTopicCodes: [],
    misconceptionIds: ['wrong-units-for-difference', 'unmatched-middle', 'stopped-early'],
    ctaLabel: 'See why extra parts match the difference',
  }, v => {
    const m = ch03RatioTrapModel(v);
    return {
      title: `Ratio ${m.pA} : ${m.pB} with ₹${m.diffVal} difference: divide by ${m.diffParts}, not ${m.totalParts}`,
      sayBack: 'Match a given amount to the exact boxes it represents before dividing.',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        const segsA = Array.from({ length: m.pA }, () => ({ label: i >= 1 ? `₹${m.onePart}` : '1', role: 'given' }));
        const segsB = [
          ...Array.from({ length: m.pA }, () => ({ label: i >= 1 ? `₹${m.onePart}` : '1', role: 'given', muted: true })),
          ...Array.from({ length: m.diffParts }, () => ({ label: i >= 1 ? `₹${m.onePart}` : '+1', role: i === 0 ? 'moves' : 'proven', active: true })),
        ];
        return drawBarModel({
          banner: i === 0
            ? `₹${m.diffVal} IS THE ${m.diffParts} EXTRA BOXES — NOT ALL ${m.totalParts} BOXES`
            : `${m.diffParts} EXTRA PARTS = ₹${m.diffVal} → 1 PART = ₹${m.onePart}`,
          badges: [
            { role: 'moves', text: `Difference = ₹${m.diffVal}` },
            { role: 'proven', text: `Extra parts = ${m.diffParts}` },
          ],
          bars: [
            { label: `Share A (${m.pA})`, scale: m.pA / m.pB, segments: segsA },
            { label: `Share B (${m.pB})`, scale: 1, segments: segsB, totalLabel: i >= 1 ? `Total = ${m.totalParts} × ₹${m.onePart} = ₹${m.total}` : `${m.diffParts} overhanging boxes = ₹${m.diffVal}` },
          ],
        }, pose);
      },
      steps: [
        {
          id: 'wrong',
          label: `Dividing ₹${m.diffVal} by all ${m.totalParts} parts mismatches the boxes`,
          kind: 'mistake',
          math: `\\frac{₹${m.diffVal}}{{moves:${m.totalParts}}} = {moves:₹${m.wrongPart}}   (\\text{wrong boxes})`,
          reason: `₹${m.diffVal} is how much MORE B gets than A, not the whole sum of both shares.`,
          caption: `Dividing by all {moves:${m.totalParts} parts} treats a difference as if it were the grand total.`,
        },
        {
          id: 'fix',
          label: `Divide ₹${m.diffVal} by the ${m.diffParts} extra parts`,
          kind: 'answer',
          math: `{proven:${m.pB} − ${m.pA} = ${m.diffParts}} \\text{ parts} = ₹${m.diffVal}  ->  1 \\text{ part} = {proven:₹${m.onePart}},   \\text{Total} = {proven:₹${m.total}}`,
          reason: `The ${m.diffParts} overhanging boxes hold ₹${m.diffVal}, so each box is ₹${m.onePart} and all ${m.totalParts} boxes hold ₹${m.total}.`,
          caption: `Match the overhang: ${m.diffParts} extra parts = ₹${m.diffVal}, giving {proven:₹${m.onePart}} per part.`,
        },
      ],
    };
  }, 3),

  // 3.2 Unitary method — find one first (NEW)
  defineBoard({
    id: 'ch03-unitary',
    chapter: 3,
    sectionCode: '3.2',
    kind: 'example',
    schoolTopicCodes: [],
  }, v => {
    const m = ch03UnitaryModel(v);
    const segs1 = Array.from({ length: m.count1 }, () => ({ label: `₹${m.unitCost}`, role: 'given' }));
    const segs2 = Array.from({ length: m.count2 }, () => ({ label: `₹${m.unitCost}`, role: 'proven' }));
    return {
      title: `${m.count1} ${m.item} cost ₹${m.cost1}. What do ${m.count2} cost?`,
      prompt: `Divide by {given:${m.count1}} to find {stays:1 ${m.itemOne}}, then multiply by {moves:${m.count2}}.`,
      sayBack: 'Find what one is worth, then multiply by how many you need.',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        return drawBarModel({
          banner: i === 0
            ? `STEP 1 · ${m.count1} EQUAL ${m.item.toUpperCase()} = ₹${m.cost1}`
            : i === 1
              ? `STEP 2 · ONE ${m.itemOne.toUpperCase()} = ₹${m.cost1} ÷ ${m.count1} = ₹${m.unitCost}`
              : `FINAL · ${m.count2} × ₹${m.unitCost} = ₹${m.cost2}`,
          badges: [{ role: 'stays', text: `1 ${m.itemOne} = ₹${m.unitCost}` }],
          bars: [
            {
              label: `${m.count1} ${m.item}`,
              scale: m.count1 / m.count2,
              segments: i === 0
                ? Array.from({ length: m.count1 }, () => ({ label: '1', role: 'given' }))
                : segs1,
              totalLabel: `₹${m.cost1}`,
            },
            {
              label: `1 ${m.itemOne}`,
              scale: 1 / m.count2,
              segments: [{ label: i >= 1 ? `₹${m.unitCost}` : '?', role: 'stays', active: i === 1 }],
            },
            {
              label: `${m.count2} ${m.item}`,
              scale: 1,
              segments: i >= 2
                ? segs2.map(s => ({ ...s, animate: true }))
                : [{ label: '?', role: 'muted', muted: true }],
              totalLabel: i >= 2 ? `Total = ₹${m.cost2}` : '',
            },
          ],
        }, pose);
      },
      steps: [
        {
          id: 'one',
          label: `Find the price of 1 ${m.itemOne}`,
          math: `\\frac{{given:₹${m.cost1}}}{{given:${m.count1}}} = {stays:₹${m.unitCost}}`,
          reason: `Split ₹${m.cost1} equally across the ${m.count1} identical ${m.item}.`,
          caption: `One ${m.itemOne} costs ₹${m.cost1} ÷ ${m.count1} = {stays:₹${m.unitCost}}.`,
        },
        {
          id: 'scale',
          label: `Multiply the unit price by ${m.count2}`,
          math: `{moves:${m.count2}} × {stays:₹${m.unitCost}}`,
          reason: `Every ${m.itemOne} costs the same ₹${m.unitCost}, so ${m.count2} cost ${m.count2} times as much.`,
          caption: `Now scale the single unit up by {moves:${m.count2}}.`,
        },
        {
          id: 'ans',
          label: 'Compute and sanity-check the total',
          kind: 'answer',
          math: `{moves:${m.count2}} × {stays:₹${m.unitCost}} = {proven:₹${m.cost2}}`,
          reason: `${m.count2} is less than double ${m.count1}, and ₹${m.cost2} is less than double ₹${m.cost1}.`,
          caption: `${m.count2} ${m.item} cost {proven:₹${m.cost2}} in total.`,
        },
      ],
    };
  }, 3),

  // 3.3 Inverse proportion (NEW + predict-gate)
  defineBoard({
    id: 'ch03-inverse-prop',
    chapter: 3,
    sectionCode: '3.3',
    kind: 'example',
    schoolTopicCodes: [],
  }, v => {
    const m = ch03InversePropModel(v);
    const w1 = 120;
    const h1 = 100;
    const w2 = Math.round(w1 * (m.n2 / m.n1));
    const h2 = Math.round(h1 * (m.t2 / m.t1));
    return {
      title: `Fixed supply: ${m.n1} ${m.thing} for ${m.t1} ${m.unit} → ${m.n2} ${m.thing}`,
      prompt: `Find the fixed total ({stays:${m.totalWork} ${m.thingOne}-${m.unit}}) first, then share it among {moves:${m.n2} ${m.thing}}.`,
      sayBack: 'When more of one thing means less of the other, find the total first, then share it out.',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        const x0 = 56;
        const baseY = 224;
        const rect1 = [[x0, baseY - h1], [x0 + w1, baseY - h1], [x0 + w1, baseY], [x0, baseY]];
        const x2 = 226;
        const rect2 = [[x2, baseY - h2], [x2 + w2, baseY - h2], [x2 + w2, baseY], [x2, baseY]];
        const polys = i < 2
          ? [{ points: rect1, role: 'given', fillOpacity: 0.22 }]
          : [
              { points: rect1, role: 'given', fillOpacity: 0.14 },
              { points: rect2, fromPoints: [[x2, baseY - h1], [x2 + w1, baseY - h1], [x2 + w1, baseY], [x2, baseY]], role: 'proven', fillOpacity: 0.24 },
            ];
        const labels = [
          { x: x0 + w1 / 2, y: baseY + 18, text: `${m.n1} ${m.thing}`, role: 'given', size: 12 },
          { x: x0 - 10, y: baseY - h1 / 2 + 4, text: `${m.t1}`, role: 'given', anchor: 'end', size: 13 },
          { x: x0 + w1 / 2, y: baseY - h1 / 2 + 5, text: `${m.totalWork}`, role: 'stays', size: 16 },
        ];
        if (i >= 2) {
          labels.push(
            { x: x2 + w2 / 2, y: baseY + 18, text: `${m.n2} ${m.thing}`, role: 'moves', size: 12 },
            { x: x2 - 10, y: baseY - h2 / 2 + 4, text: `${m.t2}`, role: 'proven', anchor: 'end', size: 13 },
            { x: x2 + w2 / 2, y: baseY - h2 / 2 + 5, text: `Same ${m.totalWork}`, role: 'proven', size: 13 },
          );
        }
        return drawShapeGeometry({
          banner: i === 0
            ? `STEP 1 · FIXED TOTAL = ${m.n1} × ${m.t1} = ${m.totalWork}`
            : i === 1
              ? `PREDICT · MORE ${m.thing.toUpperCase()} SHARE THE SAME ${m.totalWork}`
              : `SAME AREA: ${m.n2} × ${m.t2} = ${m.totalWork} → ${m.t2} ${m.unit.toUpperCase()}`,
          badges: [
            { role: 'stays', text: `Total stays ${m.totalWork}` },
            { role: 'proven', text: i >= 2 ? `${m.t2} ${m.unit}` : `${m.n1} → ${m.n2} ${m.thing}` },
          ],
          polygons: polys,
          labels,
        }, pose);
      },
      steps: [
        {
          id: 'total',
          label: 'Multiply to find the fixed total amount',
          math: `{given:${m.n1}} × {given:${m.t1}} = {stays:${m.totalWork}} \\text{ ${m.thingOne}-${m.unit}}`,
          reason: `The total work or supply stays fixed at ${m.totalWork} no matter how many share it.`,
          caption: `First compute the constant total: {given:${m.n1} × ${m.t1}} = {stays:${m.totalWork}}.`,
        },
        {
          id: 'predict',
          label: 'Predict whether the time goes up or down',
          kind: 'predict-gate',
          math: `{moves:${m.n2} ${m.thing}}  (> ${m.n1})   ->   \\text{time } ?`,
          reason: 'Sharing the exact same fixed supply among more people means each share finishes sooner.',
          caption: `More ${m.thing} ({moves:${m.n2}} instead of ${m.n1}) share the same fixed total.`,
          predict: {
            prompt: `With ${m.n2} ${m.thing} instead of ${m.n1}, will it last more or fewer ${m.unit}?`,
            choices: [
              {
                id: 'fewer',
                label: `Fewer than ${m.t1} ${m.unit}`,
                role: 'proven',
                isCorrect: true,
                feedback: `Yes. More ${m.thing} divide the same fixed total, so the time shrinks.`,
              },
              {
                id: 'more',
                label: `More than ${m.t1} ${m.unit}`,
                role: 'moves',
                isCorrect: false,
                feedback: `More ${m.thing} cannot make the same fixed total last longer.`,
              },
            ],
          },
        },
        {
          id: 'share',
          label: `Divide the fixed total by ${m.n2}`,
          kind: 'answer',
          math: `\\frac{{stays:${m.totalWork}}}{{moves:${m.n2}}} = {proven:${m.t2}} \\text{ ${m.unit}}`,
          reason: `Check: ${m.n2} × ${m.t2} = ${m.totalWork}, matching ${m.n1} × ${m.t1} = ${m.totalWork}.`,
          caption: `Share {stays:${m.totalWork}} across {moves:${m.n2}} to get {proven:${m.t2} ${m.unit}}.`,
        },
      ],
    };
  }, 3),

  // 3.3 Inverse proportion trap (NEW mistake micro-board)
  defineBoard({
    id: 'ch03-inverse-prop-trap',
    chapter: 3,
    sectionCode: '3.3',
    kind: 'mistake',
    schoolTopicCodes: [],
    misconceptionIds: ['direct-for-inverse', 'multiplied-instead-of-divided'],
    ctaLabel: 'See why more workers take less time',
  }, v => {
    const m = ch03InverseTrapModel(v);
    return {
      title: `Why ${m.n2} workers take ${m.t2} ${m.unit}, not ${m.wrongT2}`,
      sayBack: 'Doubling the workers halves the time; multiplying the time treats an inverse problem as direct.',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        return drawBarModel({
          banner: i === 0
            ? `TEMPTING MISTAKE · DOUBLING ${m.t1} TO ${m.wrongT2} ${m.unit.toUpperCase()}`
            : `CONSTANT JOB = ${m.totalWork} WORKER-HOURS → ${m.totalWork} ÷ ${m.n2} = ${m.t2} ${m.unit.toUpperCase()}`,
          badges: [{ role: 'stays', text: `Total work = ${m.totalWork}` }],
          bars: [
            {
              label: `${m.n1} workers`,
              scale: m.t1 / m.wrongT2,
              segments: [{ label: `${m.t1} ${m.unit}`, role: 'given' }],
            },
            {
              label: `${m.n2} (wrong)`,
              scale: 1,
              segments: [{ label: `${m.wrongT2} ${m.unit} (2× slower)`, role: 'moves', active: i === 0 }],
            },
            {
              label: `${m.n2} (right)`,
              scale: m.t2 / m.wrongT2,
              segments: [{ label: i >= 1 ? `${m.t2} ${m.unit}` : '?', role: 'proven', animate: i >= 1, active: i >= 1 }],
            },
          ],
        }, pose);
      },
      steps: [
        {
          id: 'wrong',
          label: 'Multiplying time by 2 makes extra workers slower',
          kind: 'mistake',
          math: `${m.t1} × ${m.factor} = {moves:${m.wrongT2}} \\text{ ${m.unit}}   (\\text{absurd})`,
          reason: `Hiring twice as many workers cannot double the time needed to finish the same job.`,
          caption: `Scaling time up to {moves:${m.wrongT2} ${m.unit}} moves in the wrong direction.`,
        },
        {
          id: 'fix',
          label: `Keep total work at ${m.totalWork} and divide by ${m.n2}`,
          kind: 'answer',
          math: `{given:${m.n1}} × {given:${m.t1}} = {stays:${m.totalWork}}  ->  \\frac{${m.totalWork}}{${m.n2}} = {proven:${m.t2}} \\text{ ${m.unit}}`,
          reason: `When workers double (${m.n1} → ${m.n2}), the time halves (${m.t1} → ${m.t2}).`,
          caption: `Divide {stays:${m.totalWork}} worker-hours by ${m.n2} workers to get {proven:${m.t2} ${m.unit}}.`,
        },
      ],
    };
  }, 3),

  // 3.4 Percentage multiplier (NEW)
  defineBoard({
    id: 'ch03-multiplier',
    chapter: 3,
    sectionCode: '3.4',
    kind: 'example',
    schoolTopicCodes: [],
  }, v => {
    const m = ch03MultiplierModel(v);
    return {
      title: `A ₹${m.priceStr} ${m.item} rises by ${m.pct}%`,
      prompt: `Combine {given:100%} and {moves:+${m.pct}%} into one decimal multiplier, then multiply once.`,
      sayBack: 'A percentage change is one multiplication, and changes in a row multiply.',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        return drawBarModel({
          banner: i === 0
            ? `STEP 1 · 100% + ${m.pct}% = ${100 + m.pct}% = ${m.multStr}`
            : `STEP 2 · ₹${m.priceStr} × ${m.multStr} = ₹${m.finalStr}`,
          badges: [{ role: 'moves', text: `Multiplier = × ${m.multStr}` }],
          bars: [
            {
              label: 'Old (100%)',
              scale: 100 / (100 + m.pct),
              segments: [{ label: `₹${m.priceStr}`, role: 'given' }],
            },
            {
              label: `New (${100 + m.pct}%)`,
              scale: 1,
              segments: [
                { weight: 100, label: `₹${m.priceStr}`, role: 'given' },
                { weight: m.pct, label: i >= 1 ? `+₹${m.gainStr}` : `+${m.pct}%`, role: 'proven', animate: i >= 1, active: i >= 1 },
              ],
              totalLabel: i >= 1 ? `New price = ₹${m.finalStr}` : '',
            },
          ],
        }, pose);
      },
      steps: [
        {
          id: 'mult',
          label: `Turn a ${m.pct}% rise into one multiplier`,
          math: `{given:100\\%} + {moves:${m.pct}\\%} = ${100 + m.pct}\\% = {moves:${m.multStr}}`,
          reason: `Keeping 100% and adding ${m.pct}% means multiplying by ${m.multStr}.`,
          caption: `One multiplication by {moves:${m.multStr}} adds ${m.pct}% in a single step.`,
        },
        {
          id: 'apply',
          label: `Multiply ₹${m.priceStr} by ${m.multStr}`,
          kind: 'answer',
          math: `{given:₹${m.priceStr}} × {moves:${m.multStr}} = {proven:₹${m.finalStr}}`,
          reason: `Check: ${m.pct}% of ₹${m.priceStr} is ₹${m.gainStr}, and ₹${m.priceStr} + ₹${m.gainStr} = ₹${m.finalStr}.`,
          caption: `Multiplying once gives the new price {proven:₹${m.finalStr}}.`,
        },
      ],
    };
  }, 3),

  // 3.5 Reverse percentage (NEW)
  defineBoard({
    id: 'ch03-reverse-pct',
    chapter: 3,
    sectionCode: '3.5',
    kind: 'example',
    schoolTopicCodes: [],
  }, v => {
    const m = ch03ReversePctModel(v);
    return {
      title: `After a ${m.pct}% rise, the ${m.item} is ₹${m.afterStr}. Find the old price`,
      prompt: `Write the forward arrow ({moves:× ${m.multStr}}), then reverse it by {proven:dividing by ${m.multStr}}.`,
      sayBack: 'To undo a percentage change, divide by its multiplier.',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        return drawBarModel({
          banner: i === 0
            ? `OLD × ${m.multStr} = ₹${m.afterStr} (${100 + m.pct}% OF OLD)`
            : `UNDO × ${m.multStr} BY DIVIDING: ₹${m.afterStr} ÷ ${m.multStr} = ₹${m.origStr}`,
          badges: [{ role: 'moves', text: `Forward: × ${m.multStr}` }, { role: 'proven', text: `Undo: ÷ ${m.multStr}` }],
          bars: [
            {
              label: `New (${100 + m.pct}%)`,
              scale: 1,
              segments: [{ label: `₹${m.afterStr}`, role: 'given' }],
            },
            {
              label: 'Old (100%)',
              scale: 100 / (100 + m.pct),
              segments: [{ label: i >= 1 ? `₹${m.origStr}` : '? (100%)', role: 'proven', animate: i >= 1, active: i >= 1 }],
              totalLabel: i >= 2 ? `Check: ₹${m.origStr} × ${m.multStr} = ₹${m.afterStr}` : '',
            },
          ],
        }, pose);
      },
      steps: [
        {
          id: 'fwd',
          label: 'Write the forward multiplier equation',
          math: `{proven:\\text{Old}} × {moves:${m.multStr}} = {given:₹${m.afterStr}}`,
          reason: `₹${m.afterStr} represents ${100 + m.pct}% of the original ${m.item}, not 100%.`,
          caption: `A ${m.pct}% rise multiplied the old ${m.item} by {moves:${m.multStr}} to reach {given:₹${m.afterStr}}.`,
        },
        {
          id: 'undo',
          label: `Divide by ${m.multStr} to step backwards`,
          math: `{proven:\\text{Old}} = \\frac{{given:₹${m.afterStr}}}{{moves:${m.multStr}}}`,
          reason: `The inverse of multiplying by ${m.multStr} is dividing by ${m.multStr} (never subtracting ${m.pct}% of ₹${m.afterStr}).`,
          caption: `Undo {moves:× ${m.multStr}} by dividing ₹${m.afterStr} by ${m.multStr}.`,
        },
        {
          id: 'ans',
          label: 'Compute and verify forwards',
          kind: 'answer',
          math: `\\frac{₹${m.afterStr}}{{moves:${m.multStr}}} = {proven:₹${m.origStr}}   (₹${m.origStr} × ${m.multStr} = ₹${m.afterStr})`,
          reason: `Check forwards: increasing ₹${m.origStr} by ${m.pct}% lands back on ₹${m.afterStr}.`,
          caption: `The original ${m.item} was {proven:₹${m.origStr}}.`,
        },
      ],
    };
  }, 3),

  // 3.5 Reverse percentage trap (preserved ID + predict-gate + misconceptionIds + ctaLabel)
  defineBoard({
    id: 'ch03-reverse-pct-trap',
    chapter: 3,
    sectionCode: '3.5',
    kind: 'mistake',
    schoolTopicCodes: [],
    misconceptionIds: ['percentages-cancel', 'percent-of-wrong-amount'],
    ctaLabel: 'See why +10% then −10% ≠ ₹100',
  }, v => {
    const m = ch03Model(v);
    return {
      title: `Why +${m.trapPct}% then −${m.trapPct}% does not return to ₹${m.base}`,
      sayBack: `The −${m.trapPct}% takes a bite out of the bigger number, so you land below where you started.`,
      renderDiagram(pose) {
        const i = pose.stepIndex;
        return drawBarModel({
          banner: i === 0
            ? `UP ${m.trapPct}% ADDS ₹${m.upGain} → ₹${m.afterUp}`
            : i === 1
              ? `PREDICT · NOW TAKE ${m.trapPct}% OFF THE BIGGER ₹${m.afterUp}`
              : `DOWN ${m.trapPct}% OF ₹${m.afterUp} REMOVES ₹${m.downLoss} → ₹${m.afterDown}`,
          bars: [
            { label: 'Start', scale: m.base / m.afterUp, segments: [{ label: `₹${m.base}`, role: 'given' }] },
            {
              label: `+${m.trapPct}%`,
              scale: 1,
              segments: [
                { weight: m.base, label: `₹${m.base}`, role: 'given' },
                { weight: m.upGain, label: `+₹${m.upGain}`, role: 'stays' },
              ],
            },
            {
              label: `Then −${m.trapPct}%`,
              scale: m.afterDown / m.afterUp,
              segments: [{ label: i >= 2 ? `₹${m.afterDown} (lost ₹${m.netLoss})` : '?', role: 'moves', active: i >= 2 }],
            },
          ],
        }, pose);
      },
      steps: [
        {
          id: 'up',
          label: `Step up by ${m.trapPct}% first`,
          math: `{given:₹${m.base}} × ${m.upMultStr} = {stays:₹${m.afterUp}}   (+₹${m.upGain})`,
          reason: `The first ${m.trapPct}% is taken from ₹${m.base}, adding ₹${m.upGain}.`,
          caption: `Going up ${m.trapPct}% adds ₹${m.upGain}, reaching {stays:₹${m.afterUp}}.`,
        },
        {
          id: 'predict',
          label: `Predict where −${m.trapPct}% lands`,
          kind: 'predict-gate',
          math: `{stays:₹${m.afterUp}} × ${m.downMultStr} = ?`,
          reason: `Now ${m.trapPct}% is calculated on ₹${m.afterUp}, which is bigger than ₹${m.base}.`,
          caption: `Decide whether subtracting ${m.trapPct}% of ₹${m.afterUp} returns to ₹${m.base}.`,
          predict: {
            prompt: `After +${m.trapPct}% and then −${m.trapPct}%, where do you land?`,
            choices: [
              {
                id: 'below',
                label: `Below ₹${m.base}`,
                role: 'proven',
                isCorrect: true,
                feedback: `Right. ${m.trapPct}% of ₹${m.afterUp} is ₹${m.downLoss}, which removes more than the ₹${m.upGain} added.`,
              },
              {
                id: 'same',
                label: `Back at ₹${m.base}`,
                role: 'moves',
                isCorrect: false,
                feedback: `Percentages act on different bases: ₹${m.upGain} added is smaller than ₹${m.downLoss} removed.`,
              },
              {
                id: 'above',
                label: `Above ₹${m.base}`,
                role: 'given',
                isCorrect: false,
                feedback: `The downward step is ${m.trapPct}% of the larger amount, so it drops past ₹${m.base}.`,
              },
            ],
          },
        },
        {
          id: 'u1',
          label: `See the ₹${m.netLoss} drop`,
          kind: 'mistake',
          math: `{stays:₹${m.afterUp}} × ${m.downMultStr} = {moves:₹${m.afterDown}}   (≠ ₹${m.base})`,
          reason: `${m.trapPct}% of ${m.afterUp} is ${m.downLoss}, which is larger than the ${m.upGain} added earlier.`,
          caption: `Coming down ${m.trapPct}% removes ₹${m.downLoss}, landing at {moves:₹${m.afterDown}}.`,
        },
        {
          id: 'u2',
          label: `Undo × ${m.upMultStr} by dividing by ${m.upMultStr}`,
          kind: 'answer',
          math: `\\frac{₹${m.afterUp}}{{proven:${m.upMultStr}}} = {proven:₹${m.base}}`,
          reason: `To undo multiplying by ${m.upMultStr}, divide by ${m.upMultStr}.`,
          caption: `Dividing by {proven:${m.upMultStr}} brings you cleanly back to {proven:₹${m.base}}.`,
        },
      ],
    };
  }, 3),

  // 3.6 Compound growth (preserved ID + predict-gate + schoolTopicCodes 9.3)
  defineBoard({
    id: 'ch03-compound',
    chapter: 3,
    sectionCode: '3.6',
    kind: 'example',
    schoolTopicCodes: ['9.3'],
  }, v => {
    const m = ch03Model(v);
    return {
      title: `Grow ₹${m.start} by ${m.ratePct}% for 2 years`,
      prompt: `Multiply by {moves:${m.multStr}} each year so year 2 earns interest on year 1’s growth too.`,
      sayBack: 'Repeated percentage growth multiplies by the same multiplier each year.',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        return drawBarModel({
          banner: i === 0
            ? `YEAR 1 ADDS ${m.ratePct}% OF ₹${m.start} (+₹${m.yr1Gain})`
            : i === 1
              ? `PREDICT · YEAR 2 TAKES ${m.ratePct}% OF ₹${m.yr1}, NOT ₹${m.start}`
              : `YEAR 2 ADDS ₹${m.yr2Gain} → ₹${m.yr2} (₹${m.extra} ABOVE SIMPLE)`,
          bars: [
            { label: 'Start', scale: m.start / m.yr2, segments: [{ label: `₹${m.start}`, role: 'given' }] },
            {
              label: 'Year 1',
              scale: m.yr1 / m.yr2,
              segments: [
                { weight: m.start, label: `₹${m.start}`, role: 'given' },
                { weight: m.yr1Gain, label: `+${m.yr1Gain}`, role: 'stays', animate: i === 0 },
              ],
            },
            {
              label: 'Year 2',
              scale: 1,
              segments: [
                { weight: m.start, label: `₹${m.start}`, role: 'given' },
                { weight: m.yr1Gain, label: `+${m.yr1Gain}`, role: 'stays' },
                { weight: m.yr2Gain, label: i >= 2 ? `+${m.yr2Gain}` : '+?', role: 'proven', animate: i >= 2, active: i >= 2 },
              ],
              totalLabel: i >= 2 ? `₹${m.yr2} (₹${m.extra} more than simple ₹${m.simple2})` : '',
            },
          ],
        }, pose);
      },
      steps: [
        {
          id: 'c1',
          label: 'Find the 1-year multiplier and year 1 total',
          math: `100\\% + ${m.ratePct}\\% = {moves:${m.multStr}}  ->  {given:₹${m.start}} × {moves:${m.multStr}} = {stays:₹${m.yr1}}`,
          reason: `Multiplying by ${m.multStr} adds ${m.ratePct}% in one clean step, adding ₹${m.yr1Gain}.`,
          caption: `Year 1 multiplies by {moves:${m.multStr}} to reach {stays:₹${m.yr1}}.`,
        },
        {
          id: 'predict',
          label: 'Predict year 2’s rupee gain',
          kind: 'predict-gate',
          math: `${m.ratePct}\\% \\text{ of } {stays:₹${m.yr1}}   \\text{vs}   ₹${m.yr1Gain}`,
          reason: `In year 2, ${m.ratePct}% is calculated on the new total ₹${m.yr1}, including year 1’s gain.`,
          caption: `Compare year 2’s growth with year 1’s +₹${m.yr1Gain} before computing.`,
          predict: {
            prompt: `Will year 2 add the same ₹${m.yr1Gain} as year 1, or more?`,
            choices: [
              {
                id: 'more',
                label: `More than ₹${m.yr1Gain}`,
                role: 'proven',
                isCorrect: true,
                feedback: `Yes. ${m.ratePct}% of ₹${m.yr1} is ₹${m.yr2Gain}, which is ₹${m.extra} more than year 1.`,
              },
              {
                id: 'same',
                label: `The exact same ₹${m.yr1Gain}`,
                role: 'moves',
                isCorrect: false,
                feedback: `Adding the same ₹${m.yr1Gain} is simple interest; compound interest grows on the new ₹${m.yr1}.`,
              },
            ],
          },
        },
        {
          id: 'c2',
          label: 'Apply the multiplier twice',
          kind: 'answer',
          math: `{given:₹${m.start}} × {moves:${m.multStr}^2} = {proven:₹${m.yr2}}`,
          reason: `Year 1 reaches ₹${m.yr1}; ${m.ratePct}% of ₹${m.yr1} is ₹${m.yr2Gain}, reaching ₹${m.yr2}.`,
          caption: `Year 2 earns interest on the interest, reaching {proven:₹${m.yr2}}.`,
        },
      ],
    };
  }, 3),

  // 3.6 Compound vs simple trap (NEW mistake micro-board)
  defineBoard({
    id: 'ch03-compound-trap',
    chapter: 3,
    sectionCode: '3.6',
    kind: 'mistake',
    schoolTopicCodes: [],
    misconceptionIds: ['simple-not-compound'],
    ctaLabel: 'See why year 2 grows on the new total',
  }, v => {
    const m = ch03Model(v);
    const simplePct = 2 * m.ratePct;
    return {
      title: `Why ${m.ratePct}% compound for 2 years is ₹${m.yr2}, not ₹${m.simple2}`,
      sayBack: 'Adding percentages gives simple interest; compound interest multiplies on the updated total each year.',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        return drawBarModel({
          banner: i === 0
            ? `SIMPLE +${simplePct}% = ₹${m.simple2} (MISSES ₹${m.extra} INTEREST ON INTEREST)`
            : `COMPOUND × ${m.multStr}² = ₹${m.yr2} (GROWS ON YEAR 1’S ₹${m.yr1})`,
          bars: [
            {
              label: `Simple (+${simplePct}%)`,
              scale: m.simple2 / m.yr2,
              segments: [
                { weight: m.start, label: `₹${m.start}`, role: 'given' },
                { weight: 2 * m.yr1Gain, label: `+₹${2 * m.yr1Gain}`, role: 'moves', active: i === 0 },
              ],
              totalLabel: `₹${m.simple2}`,
            },
            {
              label: 'Compound',
              scale: 1,
              segments: [
                { weight: m.start, label: `₹${m.start}`, role: 'given' },
                { weight: m.yr1Gain, label: `+${m.yr1Gain}`, role: 'stays' },
                { weight: m.yr2Gain, label: i >= 1 ? `+${m.yr2Gain}` : '+?', role: 'proven', animate: i >= 1, active: i >= 1 },
              ],
              totalLabel: i >= 1 ? `₹${m.yr2} (+₹${m.extra} extra)` : '',
            },
          ],
        }, pose);
      },
      steps: [
        {
          id: 'simple',
          label: `Doubling ${m.ratePct}% to ${simplePct}% ignores year 1’s gain`,
          kind: 'mistake',
          math: `{given:₹${m.start}} + 2 × ₹${m.yr1Gain} = {moves:₹${m.simple2}}   (\\text{misses } ₹${m.extra})`,
          reason: `Taking ${m.ratePct}% of ₹${m.start} twice leaves year 1’s ₹${m.yr1Gain} sitting idle.`,
          caption: `Simple addition lands at {moves:₹${m.simple2}}, missing {proven:₹${m.extra}} of compound growth.`,
        },
        {
          id: 'fix',
          label: `Multiply by ${m.multStr} each year instead`,
          kind: 'answer',
          math: `{given:₹${m.start}} × {proven:${m.multStr}^2} = {proven:₹${m.yr2}}`,
          reason: `Year 2 takes ${m.ratePct}% of ₹${m.yr1} (+₹${m.yr2Gain}), beating simple interest by ₹${m.extra}.`,
          caption: `Compounding on the new total reaches {proven:₹${m.yr2}}.`,
        },
      ],
    };
  }, 3),
];
