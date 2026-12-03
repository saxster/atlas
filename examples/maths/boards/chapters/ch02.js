// Chapter 2: Fractions, Decimals & Rounding — 9 parameterized Byrne boards (6 examples + 3 mistakes).
import { drawBarModel, drawNumberLine } from '@saxster/atlas/board_diagrams.js';
import { defineBoard } from './factory.js';
import {
  ch02Model,
  ch02EquivModel,
  ch02SubtractModel,
  ch02DecimalDivideModel,
  ch02SigFigsModel,
  ch02RoundingTrapModel,
} from '../models/vol1.js';

export const CH02_BOARDS = [
  // 2.1 Equivalent fractions & simplest form (NEW)
  defineBoard({
    id: 'ch02-equiv-fractions',
    chapter: 2,
    sectionCode: '2.1',
    kind: 'example',
    schoolTopicCodes: ['6.1'],
  }, v => {
    const m = ch02EquivModel(v);
    const ratio = m.num / m.den;
    const rem = m.den - m.num;
    const simpRem = m.simpDen - m.simpNum;
    return {
      title: `Write ${m.num}/${m.den} in its simplest form`,
      prompt: `Find the largest factor shared by {given:${m.num}} and {moves:${m.den}}, then divide top and bottom by it.`,
      sayBack: 'Multiplying or dividing the top and bottom by the same number gives a new name for the same amount.',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        return drawBarModel({
          banner: i === 0
            ? `START WITH ${m.num} SHADED OUT OF ${m.den} EQUAL PIECES`
            : i === 1
              ? `GROUP EVERY ${m.hcf} PIECES TOGETHER (HCF = ${m.hcf})`
              : `SAME SHADED LENGTH: ${m.num}/${m.den} = ${m.simpNum}/${m.simpDen}`,
          badges: [
            { role: 'stays', text: `HCF(${m.num}, ${m.den}) = ${m.hcf}` },
            { role: 'proven', text: `Same amount = ${Math.round(ratio * 100)}%` },
          ],
          bars: [
            {
              label: `${m.num}/${m.den}`,
              segments: [
                { weight: m.num, label: `${m.num} parts`, role: 'given', subdivide: m.simpNum, active: i === 0 },
                { weight: rem, label: `${rem}`, role: 'muted', muted: true },
              ],
            },
            {
              label: i >= 1 ? `${m.simpNum}/${m.simpDen}` : 'Grouped',
              segments: [
                { weight: m.simpNum, label: i >= 1 ? `${m.simpNum} groups` : '?', role: 'proven', animate: i >= 1, active: i >= 1 },
                { weight: simpRem, label: i >= 1 ? `${simpRem}` : '', role: 'muted', muted: true },
              ],
              totalLabel: i >= 2 ? `${m.simpNum} and ${m.simpDen} share no factor above 1` : '',
            },
          ],
        }, pose);
      },
      steps: [
        {
          id: 'hcf',
          label: `Find the HCF of ${m.num} and ${m.den}`,
          math: `\\text{HCF}({given:${m.num}}, {moves:${m.den}}) = {stays:${m.hcf}}`,
          reason: `${m.hcf} is the largest whole number that divides both ${m.num} and ${m.den} cleanly.`,
          caption: `Spot the highest common factor: {stays:${m.hcf}} divides both ${m.num} and ${m.den}.`,
        },
        {
          id: 'div',
          label: `Divide top and bottom by ${m.hcf}`,
          math: `\\frac{{given:${m.num}} ÷ {stays:${m.hcf}}}{{moves:${m.den}} ÷ {stays:${m.hcf}}} = \\frac{{proven:${m.simpNum}}}{{proven:${m.simpDen}}}`,
          reason: `Grouping every ${m.hcf} small pieces into 1 larger piece keeps the shaded length unchanged.`,
          caption: `Divide both by {stays:${m.hcf}} to get {proven:${m.simpNum}/${m.simpDen}}.`,
        },
        {
          id: 'check',
          label: 'Check that no common factor remains',
          kind: 'answer',
          math: `\\frac{{given:${m.num}}}{{moves:${m.den}}} = \\frac{{proven:${m.simpNum}}}{{proven:${m.simpDen}}}`,
          reason: `${m.simpNum} and ${m.simpDen} share only 1, so ${m.simpNum}/${m.simpDen} is in simplest form.`,
          caption: `Check: ${m.simpNum} and ${m.simpDen} have no shared factor above 1, so {proven:${m.simpNum}/${m.simpDen}} is final.`,
        },
      ],
    };
  }, 3),

  // 2.2 Subtracting mixed numbers (NEW + schoolTopicCodes 6.1, 6.2)
  defineBoard({
    id: 'ch02-subtract-fractions',
    chapter: 2,
    sectionCode: '2.2',
    kind: 'example',
    schoolTopicCodes: ['6.1', '6.2'],
  }, v => {
    const m = ch02SubtractModel(v);
    const mixedRes = m.resWhole > 0 ? `${m.resWhole} \\frac{${m.resRem}}{${m.cd}}` : `\\frac{${m.resNum}}{${m.cd}}`;
    const mixedPlain = m.resWhole > 0 ? `${m.resWhole} ${m.resRem}/${m.cd}` : `${m.resNum}/${m.cd}`;
    return {
      title: `Work out ${m.w1} ${m.n1}/${m.d1} − ${m.w2} ${m.n2}/${m.d2}`,
      prompt: `Turn both mixed numbers into improper fractions, give them denominator {stays:${m.cd}}, then subtract.`,
      sayBack: 'To add or take away fractions, first cut them into pieces of the same size, then count the pieces.',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        const maxVal = m.s1;
        return drawBarModel({
          banner: i === 0
            ? `STEP 1 · IMPROPER FRACTIONS: ${m.imp1}/${m.d1} AND ${m.imp2}/${m.d2}`
            : i === 1
              ? `STEP 2 · CUT BOTH INTO ${m.cd}THS: ${m.s1}/${m.cd} − ${m.s2}/${m.cd}`
              : `FINAL · ${m.s1} − ${m.s2} = ${m.resNum}/${m.cd} = ${mixedPlain}`,
          badges: [{ role: 'stays', text: `Common denominator = ${m.cd}` }],
          bars: [
            {
              label: `${m.w1} ${m.n1}/${m.d1}`,
              scale: 1,
              segments: [{
                label: i === 0 ? `${m.imp1}/${m.d1}` : `${m.s1}/${m.cd}`,
                role: 'given',
                subdivide: i >= 1 ? Math.min(6, m.cd / m.d1) : 1,
                active: i <= 1,
              }],
            },
            {
              label: `${m.w2} ${m.n2}/${m.d2}`,
              scale: m.s2 / maxVal,
              segments: [{
                label: i === 0 ? `${m.imp2}/${m.d2}` : `${m.s2}/${m.cd}`,
                role: 'moves',
                subdivide: i >= 1 ? Math.min(6, m.cd / m.d2) : 1,
                active: i === 1,
              }],
            },
            {
              label: 'Left over',
              scale: m.resNum / maxVal,
              segments: [{
                label: i >= 2 ? `${m.resNum}/${m.cd} = ${mixedPlain}` : '?',
                role: 'proven',
                animate: i >= 2,
                active: i >= 2,
              }],
            },
          ],
        }, pose);
      },
      steps: [
        {
          id: 'imp',
          label: 'Write both as improper fractions',
          math: `{given:${m.w1} \\frac{${m.n1}}{${m.d1}}} = \\frac{{given:${m.imp1}}}{${m.d1}},   {moves:${m.w2} \\frac{${m.n2}}{${m.d2}}} = \\frac{{moves:${m.imp2}}}{${m.d2}}`,
          reason: 'Turning mixed numbers into single fractions avoids borrowing errors.',
          caption: `Convert both mixed numbers to {given:${m.imp1}/${m.d1}} and {moves:${m.imp2}/${m.d2}}.`,
        },
        {
          id: 'cd',
          label: `Scale both to denominator ${m.cd}`,
          math: `\\frac{{given:${m.s1}}}{{stays:${m.cd}}} − \\frac{{moves:${m.s2}}}{{stays:${m.cd}}}`,
          reason: `LCM(${m.d1}, ${m.d2}) = ${m.cd}, so every slice now has the exact same size.`,
          caption: `Rewrite both in ${m.cd}ths: {given:${m.s1}/${m.cd}} minus {moves:${m.s2}/${m.cd}}.`,
        },
        {
          id: 'sub',
          label: 'Subtract the numerators',
          kind: 'answer',
          math: `\\frac{${m.s1} − ${m.s2}}{{stays:${m.cd}}} = \\frac{{proven:${m.resNum}}}{{stays:${m.cd}}} = {proven:${mixedRes}}`,
          reason: `Keep the piece size ${m.cd} unchanged and take ${m.s2} pieces from ${m.s1}.`,
          caption: `Subtract tops: ${m.s1} − ${m.s2} = ${m.resNum}, giving {proven:${mixedPlain}}.`,
        },
      ],
    };
  }, 3),

  // 2.2 Mistake micro-board (preserved ID + predict-gate + misconceptionIds + ctaLabel)
  defineBoard({
    id: 'ch02-add-frac-trap',
    chapter: 2,
    sectionCode: '2.2',
    kind: 'mistake',
    schoolTopicCodes: [],
    misconceptionIds: ['added-denominators', 'split-mixed-number'],
    ctaLabel: 'See why 1/2 + 1/3 breaks 2/5',
  }, v => {
    const m = ch02Model(v);
    const aVal = m.aNum / m.aDen;
    const bVal = m.bNum / m.bDen;
    const wrongVal = m.wrongNum / m.wrongDen;
    const trueVal = m.trueNum / m.trueDen;
    return {
      title: `Why ${m.aNum}/${m.aDen} + ${m.bNum}/${m.bDen} is not ${m.wrongNum}/${m.wrongDen}`,
      sayBack: `You can only add pieces of the same size; cut both bars into ${m.unitWord} first.`,
      renderDiagram(pose) {
        const i = pose.stepIndex;
        return drawBarModel({
          banner: i < 2
            ? `${m.wrongNum}/${m.wrongDen} IS SMALLER THAN ${m.aNum}/${m.aDen} ALONE`
            : `CUT BOTH INTO ${m.unitWord.toUpperCase()}: ${m.aScaled}/${m.trueDen} + ${m.bScaled}/${m.trueDen} = ${m.trueNum}/${m.trueDen}`,
          bars: [
            {
              label: `${m.aNum}/${m.aDen}`,
              scale: aVal,
              segments: [{ label: i < 2 ? `${m.aNum}/${m.aDen}` : `${m.aScaled}/${m.trueDen}`, role: 'given', subdivide: i >= 2 ? m.aScale : 1, active: true }],
            },
            {
              label: `${m.bNum}/${m.bDen}`,
              scale: bVal,
              segments: [{ label: i < 2 ? `${m.bNum}/${m.bDen}` : `${m.bScaled}/${m.trueDen}`, role: 'stays', subdivide: i >= 2 ? m.bScale : 1, active: true }],
            },
            {
              label: i < 2 ? `${m.wrongNum}/${m.wrongDen} ?` : `${m.trueNum}/${m.trueDen}`,
              scale: i < 2 ? wrongVal : trueVal,
              segments: [{ label: i < 2 ? `${m.wrongNum}/${m.wrongDen} (< ${m.aNum}/${m.aDen})` : `${m.trueNum}/${m.trueDen}`, role: i < 2 ? 'moves' : 'proven', active: true }],
            },
          ],
        }, pose);
      },
      steps: [
        {
          id: 't1',
          label: 'Adding tops and bottoms shrinks the answer',
          kind: 'mistake',
          math: `\\frac{${m.aNum}}{${m.aDen}} + \\frac{${m.bNum}}{${m.bDen}} ≠ \\frac{{moves:${m.wrongNum}}}{{moves:${m.wrongDen}}}`,
          reason: `${m.wrongNum}/${m.wrongDen} is smaller than ${m.aNum}/${m.aDen} alone. Adding two positive pieces cannot make less.`,
          caption: `{moves:${m.wrongNum}/${m.wrongDen}} is shorter than ${m.aNum}/${m.aDen} alone, so adding denominators breaks.`,
        },
        {
          id: 'predict',
          label: 'Use a quick size check before adding',
          kind: 'predict-gate',
          math: `\\frac{${m.aNum}}{${m.aDen}} + \\frac{${m.bNum}}{${m.bDen}}   ?   \\frac{${m.aNum}}{${m.aDen}}`,
          reason: 'A quick size estimate catches denominator-addition errors immediately.',
          caption: `Compare the true sum against {given:${m.aNum}/${m.aDen}} before computing.`,
          predict: {
            prompt: `Must ${m.aNum}/${m.aDen} + ${m.bNum}/${m.bDen} be bigger or smaller than ${m.aNum}/${m.aDen}?`,
            choices: [
              {
                id: 'bigger',
                label: `Bigger than ${m.aNum}/${m.aDen}`,
                role: 'proven',
                isCorrect: true,
                feedback: `Yes. Adding ${m.bNum}/${m.bDen} makes it larger, which rules out ${m.wrongNum}/${m.wrongDen} right away.`,
              },
              {
                id: 'smaller',
                label: `Smaller than ${m.aNum}/${m.aDen}`,
                role: 'moves',
                isCorrect: false,
                feedback: `Adding a positive fraction can never shrink the amount.`,
              },
            ],
          },
        },
        {
          id: 't2',
          label: `Use equal ${m.unitWord} instead`,
          kind: 'answer',
          math: `\\frac{{given:${m.aScaled}}}{${m.trueDen}} + \\frac{{stays:${m.bScaled}}}{${m.trueDen}} = \\frac{{proven:${m.trueNum}}}{${m.trueDen}}`,
          reason: `Convert both into ${m.unitWord}, then add the numerators while keeping ${m.trueDen} on the bottom.`,
          caption: `In ${m.unitWord}, {given:${m.aScaled}/${m.trueDen}} + {stays:${m.bScaled}/${m.trueDen}} = {proven:${m.trueNum}/${m.trueDen}}.`,
        },
      ],
    };
  }, 3),

  // 2.3 Dividing fractions (preserved ID)
  defineBoard({
    id: 'ch02-divide-fractions',
    chapter: 2,
    sectionCode: '2.3',
    kind: 'example',
    schoolTopicCodes: [],
  }, v => {
    const m = ch02Model(v);
    const sliceStrip = Array.from({ length: Math.min(3, m.sliceDen) }, () => `1/${m.sliceDen}`).join(' · ') + (m.sliceDen > 3 ? ' …' : '');
    return {
      title: `Why ${m.wholes} ÷ 1/${m.sliceDen} equals ${m.wholes} × ${m.sliceDen} = ${m.piecesFit}`,
      prompt: `Ask: how many {moves:${m.sliceWord}} fit inside {given:${m.wholes} wholes}?`,
      sayBack: 'Dividing by a fraction counts how many of those pieces fit, which flips and multiplies.',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        const bars = Array.from({ length: m.wholes }, (_, idx) => ({
          label: `Bar ${idx + 1}`,
          segments: [{
            label: i === 0 ? '1 whole' : sliceStrip,
            role: 'given',
            subdivide: i >= 1 ? m.sliceDen : 1,
            active: i >= 1,
          }],
          totalLabel: idx === m.wholes - 1 && i >= 1 ? `Total ${m.sliceWord} = ${m.wholes} × ${m.sliceDen} = ${m.piecesFit}` : '',
        }));
        return drawBarModel({
          banner: i === 0
            ? `START WITH ${m.wholes} WHOLE BARS`
            : `CUT EACH WHOLE INTO ${m.sliceDen} ${m.sliceWord.toUpperCase()} → ${m.piecesFit} PIECES FIT`,
          badges: [
            { role: 'given', text: `${m.wholes} wholes` },
            { role: 'moves', text: `Each whole = ${m.sliceDen} ${m.sliceWord}` },
          ],
          bars,
        }, pose);
      },
      steps: [
        {
          id: 'f1',
          label: `Picture ${m.wholes} whole bars`,
          math: `{given:${m.wholes}} ÷ \\frac{1}{{moves:${m.sliceDen}}}`,
          reason: `Dividing by 1/${m.sliceDen} asks how many 1/${m.sliceDen}-sized pieces fit inside ${m.wholes}.`,
          caption: `Start with {given:${m.wholes} whole bars} and ask how many ${m.sliceWord} fit inside.`,
        },
        {
          id: 'f2',
          label: `Slice each whole into ${m.sliceDen} ${m.sliceWord}`,
          math: `1 = \\frac{{moves:${m.sliceDen}}}{${m.sliceDen}}  ->  {given:${m.wholes}} \\text{ wholes} = {given:${m.wholes}} × {moves:${m.sliceDen}}`,
          reason: `Every whole holds ${m.sliceDen} ${m.sliceWord}, so ${m.wholes} wholes hold ${m.wholes} × ${m.sliceDen} pieces.`,
          caption: `Cut each bar into {moves:${m.sliceDen} ${m.sliceWord}}. All ${m.wholes} bars give ${m.wholes} × ${m.sliceDen} slices.`,
        },
        {
          id: 'f3',
          label: 'That is why flip-and-multiply works',
          kind: 'answer',
          math: `{given:${m.wholes}} ÷ \\frac{1}{{moves:${m.sliceDen}}} = {given:${m.wholes}} × {moves:${m.sliceDen}} = {proven:${m.piecesFit}}`,
          reason: `${m.piecesFit} pieces fit into ${m.wholes} wholes, so dividing by 1/${m.sliceDen} multiplies by ${m.sliceDen}.`,
          caption: `Count the slices: {proven:${m.piecesFit} ${m.sliceWord}} fit inside ${m.wholes}.`,
        },
      ],
    };
  }, 3),

  // 2.4 Dividing by a decimal (NEW)
  defineBoard({
    id: 'ch02-decimal-divide',
    chapter: 2,
    sectionCode: '2.4',
    kind: 'example',
    schoolTopicCodes: [],
  }, v => {
    const m = ch02DecimalDivideModel(v);
    return {
      title: `Work out ${m.aStr} ÷ ${m.bStr}`,
      prompt: `Multiply both numbers by {moves:${m.scale}} so the divisor becomes a clean whole number.`,
      sayBack: 'To divide by a decimal, scale both numbers together until you divide by a whole number.',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        return drawBarModel({
          banner: i === 0
            ? `AWKWARD DIVISOR: ${m.aStr} ÷ ${m.bStr}`
            : i === 1
              ? `SCALE BOTH BY × ${m.scale} → ${m.sa} ÷ ${m.sb}`
              : `WHOLE-NUMBER DIVISION: ${m.sa} ÷ ${m.sb} = ${m.quotient}`,
          badges: [
            { role: 'moves', text: `Scale both × ${m.scale}` },
            { role: 'stays', text: 'Ratio stays equal' },
          ],
          bars: [
            {
              label: 'Original',
              scale: 0.72,
              segments: [
                { weight: 3, label: m.aStr, role: 'given' },
                { weight: 1, label: `÷ ${m.bStr}`, role: 'moves' },
              ],
            },
            {
              label: `× ${m.scale}`,
              scale: 1,
              segments: [
                { weight: 3, label: i >= 1 ? String(m.sa) : '?', role: 'given', animate: i >= 1, active: i >= 1 },
                { weight: 1, label: i >= 1 ? `÷ ${m.sb}` : '?', role: 'stays', animate: i >= 1, active: i >= 1 },
              ],
              totalLabel: i >= 2 ? `${m.sa} ÷ ${m.sb} = ${m.quotient}` : '',
            },
          ],
        }, pose);
      },
      steps: [
        {
          id: 'frac',
          label: 'Write the division as a fraction',
          math: `\\frac{{given:${m.aStr}}}{{moves:${m.bStr}}}`,
          reason: 'A fraction lets you scale top and bottom by the same factor without changing its value.',
          caption: `Rewrite {given:${m.aStr}} ÷ {moves:${m.bStr}} as one fraction.`,
        },
        {
          id: 'scale',
          label: `Multiply top and bottom by ${m.scale}`,
          math: `\\frac{${m.aStr} × {moves:${m.scale}}}{${m.bStr} × {moves:${m.scale}}} = \\frac{{given:${m.sa}}}{{stays:${m.sb}}}`,
          reason: `${m.bStr} has two decimal places, so multiplying by ${m.scale} makes it whole (${m.sb}).`,
          caption: `Shift both decimal points two places right to get {given:${m.sa}} ÷ {stays:${m.sb}}.`,
        },
        {
          id: 'ans',
          label: 'Divide the whole numbers',
          kind: 'answer',
          math: `\\frac{{given:${m.sa}}}{{stays:${m.sb}}} = {proven:${m.quotient}}`,
          reason: `Check backwards: ${m.quotient} × ${m.bStr} = ${m.aStr}.`,
          caption: `${m.sa} divided by ${m.sb} gives {proven:${m.quotient}}.`,
        },
      ],
    };
  }, 3),

  // 2.5 Significant figures (NEW)
  defineBoard({
    id: 'ch02-sig-figs',
    chapter: 2,
    sectionCode: '2.5',
    kind: 'example',
    schoolTopicCodes: [],
  }, v => {
    const m = ch02SigFigsModel(v);
    const [d1, d2, d3] = m.kept;
    return {
      title: `Round ${m.raw} to ${m.sf} significant figures`,
      prompt: `Skip leading zeros, keep the first {given:${m.sf} measured digits}, and check the {moves:next digit} to round.`,
      sayBack: 'Significant figures start at the first non-zero digit, and zeros trapped between measured digits count.',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        return drawBarModel({
          banner: i === 0
            ? `STEP 1 · START COUNTING AT THE FIRST NON-ZERO DIGIT (${d1})`
            : i === 1
              ? `STEP 2 · TRAPPED ZERO COUNTS → KEEP ${d1}, ${d2}, ${d3}`
              : `FINAL · CHECK DIGIT ${m.nextDigit} → ${m.rounded}`,
          badges: [
            { role: 'given', text: `Keep: ${d1}, ${d2}, ${d3}` },
            { role: 'moves', text: `Decider: ${m.nextDigit}` },
          ],
          bars: [
            {
              label: 'Digits',
              segments: [
                { weight: 1, label: '0.', role: 'muted', muted: true },
                { weight: 1, label: d1, role: 'given', active: i >= 0 },
                { weight: 1, label: d2, role: i >= 1 ? 'stays' : 'given', active: i >= 1 },
                { weight: 1, label: d3, role: 'given', active: i >= 1 },
                { weight: 1, label: m.nextDigit, role: 'moves', active: i >= 2 },
              ],
              totalLabel: i >= 1 ? `1st = ${d1}, 2nd = ${d2} (trapped), 3rd = ${d3}` : 'Leading 0 does not count',
            },
            {
              label: 'Rounded',
              scale: 0.8,
              segments: [{
                label: i >= 2 ? m.rounded : '?',
                role: 'proven',
                animate: i >= 2,
                active: i >= 2,
              }],
            },
          ],
        }, pose);
      },
      steps: [
        {
          id: 'start',
          label: `Skip the leading zero and start at ${d1}`,
          math: `0.{given:${d1}}${d2}${d3}${m.nextDigit}   ->   \\text{1st s.f. is } {given:${d1}}`,
          reason: 'Leading zeros only set the place value; they are not measured significant figures.',
          caption: `Ignore the leading zero and start counting at {given:${d1}}.`,
        },
        {
          id: 'trapped',
          label: `Count the trapped zero as the 2nd figure`,
          math: `0.{given:${d1}}{stays:${d2}}{given:${d3}}{moves:${m.nextDigit}}`,
          reason: `The zero sits between ${d1} and ${d3}, so it counts. The three figures are ${d1}, ${d2}, and ${d3}.`,
          caption: `Keep three figures: {given:${d1}}, trapped {stays:${d2}}, and {given:${d3}}.`,
        },
        {
          id: 'round',
          label: `Check the next digit (${m.nextDigit}) and round`,
          kind: 'answer',
          math: `${m.raw}  \\xrightarrow{${m.sf}\\text{ s.f.}}  {proven:${m.rounded}}`,
          reason: m.roundsUp
            ? `The next digit is ${m.nextDigit} (5 or more), so ${d3} rounds up to give ${m.rounded}.`
            : `The next digit is ${m.nextDigit} (below 5), so ${d3} stays as is, giving ${m.rounded}.`,
          caption: `Deciding digit {moves:${m.nextDigit}} gives the rounded value {proven:${m.rounded}}.`,
        },
      ],
    };
  }, 3),

  // 2.5 Rounding trap: 2 s.f. vs 2 d.p. (NEW mistake micro-board)
  defineBoard({
    id: 'ch02-rounding-trap',
    chapter: 2,
    sectionCode: '2.5',
    kind: 'mistake',
    schoolTopicCodes: [],
    misconceptionIds: ['decimal-places-not-sf', 'truncated', 'place-value-shift'],
    ctaLabel: 'See why 2 s.f. is not 2 d.p.',
  }, v => {
    const m = ch02RoundingTrapModel(v);
    return {
      title: `Why ${m.raw} to 2 s.f. is ${m.correct2sf}, not ${m.wrong2dp}`,
      sayBack: 'Decimal places count from the dot; significant figures start at the first non-zero digit.',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        return drawBarModel({
          banner: i === 0
            ? `STOPPING AT 2 D.P. GIVES ${m.wrong2dp} (ONLY 1 S.F.)`
            : `SKIP LEADING ZEROS, KEEP ${m.firstSf} AND ${m.secondSf} → ${m.correct2sf}`,
          bars: [
            {
              label: m.raw,
              segments: [
                { weight: 1, label: '0.', role: 'muted', muted: true },
                { weight: 1, label: '0', role: 'muted', muted: true },
                { weight: 1, label: m.firstSf, role: 'given', active: true },
                { weight: 1, label: m.secondSf, role: i >= 1 ? 'proven' : 'given', active: i >= 1 },
                { weight: 1, label: m.decideDigit, role: 'moves' },
              ],
            },
            {
              label: '2 d.p. (wrong)',
              scale: 0.6,
              segments: [{ label: `${m.wrong2dp} (1 s.f.)`, role: 'moves', active: i === 0 }],
            },
            {
              label: '2 s.f. (right)',
              scale: 0.8,
              segments: [{ label: i >= 1 ? `${m.correct2sf} (2 s.f.)` : '?', role: 'proven', animate: i >= 1, active: i >= 1 }],
            },
          ],
        }, pose);
      },
      steps: [
        {
          id: 'dp',
          label: `Rounding to 2 decimal places leaves only 1 significant figure`,
          kind: 'mistake',
          math: `${m.raw}  \\xrightarrow{2\\text{ d.p.}}  {moves:${m.wrong2dp}}   (\\text{only 1 s.f.})`,
          reason: `The zero right after the decimal point is a placeholder, not a significant figure.`,
          caption: `{moves:${m.wrong2dp}} has 2 decimal places, yet only one significant figure.`,
        },
        {
          id: 'sf',
          label: `Start counting at ${m.firstSf} and keep two figures`,
          kind: 'answer',
          math: `0.0{given:${m.firstSf}}{proven:${m.secondSf}}{moves:${m.decideDigit}}  \\xrightarrow{2\\text{ s.f.}}  {proven:${m.correct2sf}}`,
          reason: `Count ${m.firstSf} as 1st and ${m.secondSf} as 2nd; the next digit ${m.decideDigit} rounds ${m.secondSf} up.`,
          caption: `Skipping both leading zeros gives {proven:${m.correct2sf}} to 2 significant figures.`,
        },
      ],
    };
  }, 3),

  // 2.6 Recurring decimal to fraction (preserved ID + schoolTopicCodes 6.3)
  defineBoard({
    id: 'ch02-recurring-decimal',
    chapter: 2,
    sectionCode: '2.6',
    kind: 'example',
    schoolTopicCodes: ['6.3'],
  }, v => {
    const m = ch02Model(v);
    const tail = `${m.digit}${m.digit}${m.digit}…`;
    return {
      title: `Turn 0.${tail} into an exact fraction`,
      prompt: `Shift the repeating tail by {moves:× ${m.mult}} so the infinite tails match and cancel.`,
      sayBack: 'Multiply by 10 to line up the repeating tail, then subtract to make the tail vanish.',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        return drawBarModel({
          banner: i < 2
            ? 'LINE UP THE INFINITE TAILS'
            : `SUBTRACT: THE TAIL VANISHES, LEAVING ${m.denom}x = ${m.digit}`,
          bars: [
            {
              label: `${m.mult}x`,
              segments: [
                { weight: 7, label: String(m.digit), role: 'proven', active: i >= 1 },
                { weight: 2, label: `.${tail}`, role: 'moves', muted: i >= 2 },
              ],
            },
            {
              label: '1x',
              scale: 2 / 9,
              segments: [{ weight: 2, label: `0.${tail}`, role: 'moves', muted: i >= 2 }],
            },
            {
              label: `${m.denom}x`,
              scale: 7 / 9,
              segments: [{ weight: 7, label: i >= 1 ? `${m.digit} exact` : '?', role: 'proven', animate: i >= 1, active: i >= 1 }],
              totalLabel: i >= 2 ? `x = ${m.digit}/${m.denom}` : '',
            },
          ],
        }, pose);
      },
      steps: [
        {
          id: 'r1',
          label: 'Name the repeating number x',
          math: `{given:x} = 0.{moves:${tail}}`,
          reason: 'Call the number x so we can shift its decimal point cleanly.',
          caption: `Let {given:x} stand for 0.{moves:${tail}}.`,
        },
        {
          id: 'r2',
          label: `Multiply by ${m.mult} to shift one digit`,
          math: `{given:${m.mult}x} = {proven:${m.digit}}.{moves:${tail}}`,
          reason: `Shifting one place puts one ${m.digit} in front while keeping the exact same tail.`,
          caption: `Multiply by ${m.mult}: {given:${m.mult}x = ${m.digit}}.{moves:${tail}} has the same infinite tail.`,
        },
        {
          id: 'r3',
          label: 'Subtract to cancel the tail',
          kind: 'answer',
          math: `{given:${m.mult}x − x} = {proven:${m.digit}}  ->  {given:${m.denom}x} = {proven:${m.digit}}  ->  {given:x} = \\frac{{proven:${m.digit}}}{{given:${m.denom}}}`,
          reason: `The two .${tail} tails cancel completely, leaving ${m.denom}x = ${m.digit}.`,
          caption: `Subtracting cancels the tail cleanly, leaving {proven:${m.digit}/${m.denom}}.`,
        },
      ],
    };
  }, 3),

  // 2.6 Recurring trap: 0.777... is 7/9, not 7/10 (NEW mistake micro-board)
  defineBoard({
    id: 'ch02-recurring-trap',
    chapter: 2,
    sectionCode: '2.6',
    kind: 'mistake',
    schoolTopicCodes: [],
    misconceptionIds: ['recurring-as-terminating'],
    ctaLabel: 'See why 0.777… is 7/9, not 7/10',
  }, v => {
    const m = ch02Model(v);
    const tail = `${m.digit}${m.digit}${m.digit}…`;
    const lo = Number(((m.digit - 0.5) / 10).toFixed(2));
    const hi = Number(((m.digit + 1.2) / 10).toFixed(2));
    const ticks = [
      Number((m.digit / 10).toFixed(2)),
      Number(((m.digit + 0.5) / 10).toFixed(2)),
      Number(((m.digit + 1) / 10).toFixed(2)),
    ];
    return {
      title: `Why 0.${tail} is ${m.digit}/${m.denom}, not ${m.digit}/10`,
      sayBack: 'A terminating tenth stops dead; an endless repeating tail pushes the fraction up to ninths.',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        return drawNumberLine({
          banner: i === 0
            ? `${m.digit}/10 = 0.${m.digit} STOPS DEAD — MISSING THE .0${tail} TAIL`
            : `${m.digit}/${m.denom} ≈ ${m.recApprox} SITS ABOVE ${m.digit}/10 = ${m.termVal}`,
          badges: [
            { role: 'moves', text: `${m.digit}/10 = ${m.termVal}` },
            { role: 'proven', text: `${m.digit}/${m.denom} ≈ ${m.recApprox}` },
          ],
          min: lo,
          max: hi,
          ticks,
          highlightTicks: [m.termVal],
          points: i === 0
            ? [{ at: m.termVal, role: 'moves', label: `${m.digit}/10` }]
            : [
                { at: m.termVal, role: 'moves', label: `${m.digit}/10` },
                { from: m.termVal, at: m.recApprox, role: 'proven', label: `${m.digit}/${m.denom}` },
              ],
        }, pose);
      },
      steps: [
        {
          id: 'term',
          label: `${m.digit}/10 stops after one digit`,
          kind: 'mistake',
          math: `\\frac{{moves:${m.digit}}}{10} = {moves:${m.termVal}} < 0.${tail}`,
          reason: `Writing ${m.digit}/10 drops the endless tail 0.0${tail}, which is strictly larger than zero.`,
          caption: `{moves:${m.digit}/10} equals ${m.termVal} exactly and throws away the repeating tail.`,
        },
        {
          id: 'ninth',
          label: `Use 10x − x = ${m.denom}x to capture the whole tail`,
          kind: 'answer',
          math: `0.${tail} = \\frac{{proven:${m.digit}}}{{proven:${m.denom}}} ≈ {proven:${m.recApprox}} > \\frac{${m.digit}}{10}`,
          reason: `Dividing by ${m.denom} instead of 10 makes each slice slightly bigger, matching the infinite tail.`,
          caption: `The repeating tail lifts the exact fraction to {proven:${m.digit}/${m.denom}}.`,
        },
      ],
    };
  }, 3),
];
