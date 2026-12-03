// Chapter 4 Byrne worked-example & misconception micro-boards (Brackets & Factorising).
import { drawAreaBox, drawBarModel, drawNumberLine } from '@saxster/atlas/board_diagrams.js';
import { defineBoard } from './factory.js';
import {
  ch04Model,
  ch04LettersModel,
  ch04SubstituteModel,
  ch04LikeTermsModel,
  ch04SingleBracketModel,
  ch04FactoriseModel,
  ch04BracketTrapModel,
} from '../models/vol2.js';

const sNum = n => (n < 0 ? `−${Math.abs(n)}` : String(n));

export const CH04_BOARDS = [
  // 4.1 Letters for numbers
  defineBoard({
    id: 'ch04-letters',
    chapter: 4,
    sectionCode: '4.1',
    kind: 'example',
    schoolTopicCodes: [],
  }, v => {
    const M = ch04LettersModel(v);
    return {
      title: `Write a cost rule for ₹${M.penPrice} pens and ₹${M.bookPrice} notebooks`,
      prompt: `Use {given:p} for pens and {moves:n} for notebooks, then find the bill for ${M.pens} pens and ${M.books} notebooks.`,
      sayBack: 'A variable stands for a number that can change, and an expression is a rule built from it.',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        const penSegs = Array.from({ length: M.pens }, () => ({ label: `₹${M.penPrice}`, weight: 1, role: 'given', active: i >= 1 }));
        const bookSegs = Array.from({ length: M.books }, () => ({ label: `₹${M.bookPrice}`, weight: 1.5, role: 'moves', active: i >= 1 }));
        return drawBarModel({
          banner: i === 0
            ? `RULE: ${M.penPrice}p + ${M.bookPrice}n RUPEES`
            : `PUT IN p = ${M.pens}, n = ${M.books} → ₹${M.penCost} + ₹${M.bookCost} = ₹${M.total}`,
          bars: [
            { label: `${M.pens} pens`, segments: penSegs, totalLabel: i >= 1 ? `${M.penPrice} × ${M.pens} = ₹${M.penCost}` : `${M.penPrice}p`, totalRole: 'given' },
            { label: `${M.books} books`, segments: bookSegs, totalLabel: i >= 1 ? `${M.bookPrice} × ${M.books} = ₹${M.bookCost}` : `${M.bookPrice}n`, totalRole: 'moves' },
            ...(i >= 2 ? [{
              label: 'Total bill',
              segments: [
                { label: `₹${M.penCost}`, weight: M.penCost, role: 'given' },
                { label: `₹${M.bookCost}`, weight: M.bookCost, role: 'moves' },
              ],
              totalLabel: `Total = ₹${M.total}`,
              totalRole: 'proven',
            }] : []),
          ],
        }, pose);
      },
      steps: [
        {
          id: 'lt1',
          label: 'Build the rule with letters',
          math: `{given:${M.penPrice}p} + {moves:${M.bookPrice}n}`,
          reason: `Each pen adds ₹${M.penPrice} and each notebook adds ₹${M.bookPrice}.`,
          caption: `Write {given:${M.penPrice}p} for the pens and {moves:${M.bookPrice}n} for the notebooks.`,
        },
        {
          id: 'lt2',
          label: `Substitute p = ${M.pens} and n = ${M.books}`,
          math: `{given:${M.penPrice} × ${M.pens}} + {moves:${M.bookPrice} × ${M.books}} = {given:${M.penCost}} + {moves:${M.bookCost}}`,
          reason: 'Replace each letter with its count, then multiply each group separately.',
          caption: `Multiply each group: ₹{given:${M.penCost}} for pens and ₹{moves:${M.bookCost}} for notebooks.`,
        },
        {
          id: 'lt3',
          label: 'Add both parts for the total bill',
          kind: 'answer',
          math: `{given:${M.penCost}} + {moves:${M.bookCost}} = {proven:₹${M.total}}`,
          reason: `Combining ₹${M.penCost} and ₹${M.bookCost} gives the exact bill ₹${M.total}.`,
          caption: `The order costs {proven:₹${M.total}} in total.`,
        },
      ],
    };
  }, 3),

  // 4.2 Putting numbers in (with predict-gate on (−2)²)
  defineBoard({
    id: 'ch04-substitute',
    chapter: 4,
    sectionCode: '4.2',
    kind: 'example',
    schoolTopicCodes: [],
  }, v => {
    const M = ch04SubstituteModel(v);
    const sx = sNum(M.x);
    return {
      title: `Find ${M.a}x² − ${M.b}y when x = ${sx} and y = ${M.y}`,
      prompt: `Put each number inside brackets first: {given:${M.a} × (${sx})²} − {moves:${M.b} × (${M.y})}.`,
      sayBack: 'Substitute each number in a bracket, then work out powers before you multiply.',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        if (i <= 1) {
          return drawNumberLine({
            banner: i === 0
              ? `PREDICT: WHAT IS (${sx})² = (${sx}) × (${sx})?`
              : `POWER FIRST: (${sx})² = +${M.xSq} (NEGATIVE × NEGATIVE = POSITIVE)`,
            min: -Math.max(10, M.xSq + 2),
            max: Math.max(10, M.xSq + 2),
            ticks: [-M.xSq, M.x, 0, Math.abs(M.x), M.xSq],
            highlightTicks: [M.x, 0, M.xSq],
            provenTick: i >= 1 ? M.xSq : null,
            movesTick: i === 0 ? -M.xSq : null,
            points: i === 0
              ? [{ at: M.x, role: 'given', label: `x = ${sx}` }]
              : [{ at: M.xSq, from: M.x, role: 'proven', label: `(${sx})² = +${M.xSq}` }],
          }, pose);
        }
        return drawBarModel({
          banner: `MULTIPLY THEN SUBTRACT: ${M.firstTerm} − ${M.secondTerm} = ${M.value}`,
          bars: [
            { label: `${M.a}x²`, segments: [{ label: `${M.a} × ${M.xSq} = ${M.firstTerm}`, weight: M.firstTerm, role: 'given', active: true }] },
            { label: `−${M.b}y`, segments: [{ label: `${M.b} × ${M.y} = ${M.secondTerm}`, weight: M.secondTerm, role: 'moves' }, { label: `${M.value}`, weight: Math.max(1.5, M.value), role: 'proven', active: true }], totalLabel: `${M.firstTerm} − ${M.secondTerm} = ${M.value}`, totalRole: 'proven' },
          ],
        }, pose);
      },
      steps: [
        {
          id: 'sub0',
          kind: 'predict-gate',
          label: `Predict the value of (${sx})²`,
          math: `{given:(${sx})²} = (${sx}) × (${sx}) = ?`,
          reason: 'Brackets keep the minus sign attached to the number being squared.',
          caption: `Before multiplying by ${M.a}, decide what ({given:${sx}})² equals.`,
          predict: {
            prompt: `What is (${sx})² when you substitute x = ${sx} in brackets?`,
            choices: [
              { id: 'neg', label: `${sNum(M.wrongXSq)}`, role: 'moves', isCorrect: false, feedback: `A negative times a negative is positive, so (${sx}) × (${sx}) is +${M.xSq}.` },
              { id: 'pos', label: `+${M.xSq}`, role: 'proven', isCorrect: true, feedback: `Correct. Squaring (${sx}) multiplies ${sx} by ${sx}, giving +${M.xSq}.` },
            ],
          },
        },
        {
          id: 'sub1',
          label: 'Work out the power first',
          math: `${M.a} × {given:(${sx})^2} − ${M.b} × ({moves:${M.y}}) = ${M.a} × {proven:${M.xSq}} − ${M.b} × {moves:${M.y}}`,
          reason: `Powers come before multiplication, and (${sx}) × (${sx}) equals +${M.xSq}.`,
          caption: `Square inside the brackets first: ({given:${sx}})² = {proven:${M.xSq}}.`,
        },
        {
          id: 'sub2',
          label: 'Multiply, then subtract',
          kind: 'answer',
          math: `{given:${M.firstTerm}} − {moves:${M.secondTerm}} = {proven:${M.value}}`,
          reason: `Multiply ${M.a} × ${M.xSq} = ${M.firstTerm} and ${M.b} × ${M.y} = ${M.secondTerm}, then subtract.`,
          caption: `Now subtract: {given:${M.firstTerm}} − {moves:${M.secondTerm}} = {proven:${M.value}}.`,
        },
      ],
    };
  }, 3),

  // 4.3 Tidying up (collecting like terms)
  defineBoard({
    id: 'ch04-like-terms',
    chapter: 4,
    sectionCode: '4.3',
    kind: 'example',
    schoolTopicCodes: [],
  }, v => {
    const M = ch04LikeTermsModel(v);
    const b2Text = M.b2 === 1 ? 'b' : `${M.b2}b`;
    return {
      title: `Simplify ${M.a1}a + ${M.b1}b − ${M.a2}a + ${b2Text}`,
      prompt: 'Group the {given:a terms} together and the {moves:b terms} together in separate rows.',
      sayBack: 'Only like terms can be added, so collect each letter on its own.',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        const aSegs = i === 0
          ? [
              { label: `${M.aSum}a`, weight: M.aSum, role: 'given', active: true },
              { label: `−${M.a2}a`, weight: M.a2, role: 'stays', muted: true },
            ]
          : [{ label: `${M.aSum}a`, weight: M.aSum, role: 'given', active: true }];
        const bSegs = i < 2
          ? [
              { label: `${M.b1}b`, weight: M.b1, role: 'moves', active: i === 1 },
              { label: `+${b2Text}`, weight: M.b2, role: 'moves', active: i === 1, animate: i === 1 },
            ]
          : [{ label: `${M.bSum}b`, weight: M.bSum, role: 'proven', active: true }];
        return drawBarModel({
          banner: i === 0
            ? `COLLECT a TERMS: ${M.a1}a − ${M.a2}a = ${M.aSum}a`
            : (i === 1 ? `COLLECT b TERMS: ${M.b1}b + ${b2Text} = ${M.bSum}b` : `COMBINE SEPARATE GROUPS: ${M.aSum}a + ${M.bSum}b`),
          bars: [
            { label: 'a terms', segments: aSegs, scale: (i === 0 ? M.a1 : M.aSum) / Math.max(M.a1, M.bSum), totalLabel: `${M.a1}a − ${M.a2}a = ${M.aSum}a`, totalRole: 'given' },
            { label: 'b terms', segments: bSegs, scale: M.bSum / Math.max(M.a1, M.bSum), totalLabel: `${M.b1}b + ${M.b2}b = ${M.bSum}b`, totalRole: i >= 2 ? 'proven' : 'moves' },
          ],
        }, pose);
      },
      steps: [
        {
          id: 'lk1',
          label: 'Collect the a terms',
          math: `{given:${M.a1}a − ${M.a2}a} = {given:${M.aSum}a}`,
          reason: `Take the minus sign with ${M.a2}a: ${M.a1} minus ${M.a2} leaves ${M.aSum}a.`,
          caption: `The a terms {given:${M.a1}a} and {given:−${M.a2}a} combine to {given:${M.aSum}a}.`,
        },
        {
          id: 'lk2',
          label: 'Collect the b terms',
          math: `{moves:${M.b1}b + ${b2Text}} = {moves:${M.bSum}b}`,
          reason: M.b2 === 1 ? 'A letter on its own has coefficient 1, so 3b + 1b = 4b.' : `Add the b counts: ${M.b1} + ${M.b2} = ${M.bSum}.`,
          caption: `The b terms {moves:${M.b1}b} and {moves:${b2Text}} combine to {moves:${M.bSum}b}.`,
        },
        {
          id: 'lk3',
          label: 'Keep a and b separate',
          kind: 'answer',
          math: `${M.a1}a + ${M.b1}b − ${M.a2}a + ${b2Text} = {proven:${M.aSum}a + ${M.bSum}b}`,
          reason: 'Because a and b represent different numbers, stop once each letter is collected.',
          caption: `Put both collected groups together: {proven:${M.aSum}a + ${M.bSum}b}.`,
        },
      ],
    };
  }, 3),

  // 4.4 Multiplying out a bracket
  defineBoard({
    id: 'ch04-single-bracket',
    chapter: 4,
    sectionCode: '4.4',
    kind: 'example',
    schoolTopicCodes: [],
  }, v => {
    const M = ch04SingleBracketModel(v);
    return {
      title: `Expand and simplify ${M.k1}(${M.c1}x + ${M.d1}) − ${M.k2}(x − ${M.d2})`,
      prompt: 'Multiply every term inside each bracket, keeping the {moves:minus sign} on the second factor.',
      sayBack: 'The number outside a bracket multiplies every term inside it, sign and all.',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        return drawAreaBox({
          banner: i === 0
            ? `FIRST BRACKET: ${M.k1}(${M.c1}x + ${M.d1}) = ${M.x1}x + ${M.n1}`
            : (i === 1 ? `SECOND BRACKET: −${M.k2}(x − ${M.d2}) = −${M.k2}x + ${M.n2}` : `ADD COLUMNS: ${M.xSum}x + ${M.nSum}`),
          cols: [{ label: 'x term', weight: 1.4, role: 'given' }, { label: 'number', weight: 1.1, role: 'stays' }],
          rows: [{ label: `× ${M.k1}`, weight: 1, role: 'given' }, { label: `× (−${M.k2})`, weight: 1, role: 'moves' }],
          cells: [
            { label: `${M.x1}x`, role: 'given', active: i === 0 || i === 2 },
            { label: `+${M.n1}`, role: 'stays', active: i === 0 || i === 2 },
            { label: `−${M.k2}x`, role: 'moves', active: i >= 1, animate: i === 1 },
            { label: `+${M.n2}`, role: 'proven', active: i >= 1, animate: i === 1 },
          ],
        }, pose);
      },
      steps: [
        {
          id: 'sb1',
          label: 'Expand the first bracket',
          math: `{given:${M.k1}}(${M.c1}x + ${M.d1}) = {given:${M.x1}x} + {stays:${M.n1}}`,
          reason: `Multiply both terms inside by ${M.k1}: ${M.k1} × ${M.c1}x = ${M.x1}x and ${M.k1} × ${M.d1} = ${M.n1}.`,
          caption: `The first bracket expands to {given:${M.x1}x} + {stays:${M.n1}}.`,
        },
        {
          id: 'sb2',
          label: 'Expand the negative bracket carefully',
          math: `{moves:−${M.k2}}(x − ${M.d2}) = {moves:−${M.k2}x} + {proven:${M.n2}}`,
          reason: `A negative times a negative is positive: (−${M.k2}) × (−${M.d2}) = +${M.n2}.`,
          caption: `The second bracket gives {moves:−${M.k2}x} and {proven:+${M.n2}}.`,
        },
        {
          id: 'sb3',
          label: 'Collect like terms',
          kind: 'answer',
          math: `({given:${M.x1}x} {moves:− ${M.k2}x}) + ({stays:${M.n1}} + {proven:${M.n2}}) = {proven:${M.xSum}x + ${M.nSum}}`,
          reason: `Combine x terms (${M.x1} − ${M.k2} = ${M.xSum}) and numbers (${M.n1} + ${M.n2} = ${M.nSum}).`,
          caption: `Collecting columns gives {proven:${M.xSum}x + ${M.nSum}}.`,
        },
      ],
    };
  }, 3),

  // 4.5 Putting the bracket back (factorising)
  defineBoard({
    id: 'ch04-factorise',
    chapter: 4,
    sectionCode: '4.5',
    kind: 'example',
    schoolTopicCodes: [],
  }, v => {
    const M = ch04FactoriseModel(v);
    return {
      title: `Factorise ${M.c1}p²q + ${M.c2}pq`,
      prompt: 'Pull the {stays:highest common factor} outside one bracket, then check by expanding.',
      sayBack: 'To factorise, take the HCF outside a bracket, then check by expanding.',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        return drawAreaBox({
          banner: i === 0
            ? `SHARED FACTOR OF ${M.c1}p²q AND ${M.c2}pq IS ${M.hcf}pq`
            : `FACTOR OUT ${M.hcf}pq → ${M.hcf}pq(${M.m1}p + ${M.m2})`,
          cols: [
            { label: i >= 1 ? `${M.m1}p` : '?', weight: 1.5, role: 'proven' },
            { label: i >= 1 ? `+${M.m2}` : '?', weight: 1, role: 'proven' },
          ],
          rows: [{ label: `${M.hcf}pq`, weight: 1, role: 'stays' }],
          cells: [
            { label: `${M.c1}p²q`, role: 'given', active: i === 0 },
            { label: `+${M.c2}pq`, role: 'moves', active: i === 0 },
          ],
        }, pose);
      },
      steps: [
        {
          id: 'fac1',
          label: 'Find the HCF of both terms',
          math: `\\text{HCF}({given:${M.c1}p^2q}, {moves:${M.c2}pq}) = {stays:${M.hcf}pq}`,
          reason: `The HCF of ${M.c1} and ${M.c2} is ${M.hcf}, and both terms share p and q.`,
          caption: `Both rooms share a common height of {stays:${M.hcf}pq}.`,
        },
        {
          id: 'fac2',
          label: 'Divide each term by the HCF',
          math: `\\frac{{given:${M.c1}p^2q}}{{stays:${M.hcf}pq}} = {proven:${M.m1}p},   \\frac{{moves:${M.c2}pq}}{{stays:${M.hcf}pq}} = {proven:${M.m2}}`,
          reason: `Dividing each room's area by height ${M.hcf}pq gives its width along the top.`,
          caption: `The two widths inside the bracket are {proven:${M.m1}p} and {proven:+${M.m2}}.`,
        },
        {
          id: 'fac3',
          label: 'Write the factorised form and check',
          kind: 'answer',
          math: `{given:${M.c1}p^2q} + {moves:${M.c2}pq} = {stays:${M.hcf}pq}({proven:${M.m1}p + ${M.m2}})`,
          reason: `Check by expanding: ${M.hcf}pq × ${M.m1}p = ${M.c1}p²q and ${M.hcf}pq × ${M.m2} = ${M.c2}pq.`,
          caption: `The factorised expression is {proven:${M.hcf}pq(${M.m1}p + ${M.m2})}.`,
        },
      ],
    };
  }, 3),

  // 4.6 Two brackets (PRESERVED ID, parameterized 3 variants)
  defineBoard({
    id: 'ch04-two-brackets',
    chapter: 4,
    sectionCode: '4.6',
    kind: 'example',
    schoolTopicCodes: ['2.2'],
  }, v => {
    const M = ch04Model(v);
    const xSqVal = M.xTest * M.xTest;
    const midVal = M.mid * M.xTest;
    return {
      title: `Expand (x + ${M.a})(x + ${M.b}) as four rooms`,
      prompt: `Draw a rectangle of width {given:x + ${M.a}} and height {moves:x + ${M.b}} and add all four rooms.`,
      sayBack: 'Two brackets make a rectangle with four rooms: x², two x-strips, and the corner.',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        return drawAreaBox({
          banner: i < 2
            ? 'MULTIPLY SIDE × SIDE FOR EACH OF THE 4 ROOMS'
            : `ADD ROOMS: x² + ${M.mid}x + ${M.prod} (AT x=${M.xTest}: ${M.evalLeft} = ${M.evalRight})`,
          cols: [{ label: 'x', weight: 1.6, role: 'given' }, { label: `+${M.a}`, weight: 1, role: 'given' }],
          rows: [{ label: 'x', weight: 1.6, role: 'moves' }, { label: `+${M.b}`, weight: 1, role: 'moves' }],
          cells: [
            { label: 'x²', role: 'given', active: i === 0 },
            { label: `+${M.a}x`, role: 'stays', active: i === 1, animate: i === 0 },
            { label: `+${M.b}x`, role: 'stays', active: i === 1, animate: i === 0 },
            { label: `+${M.prod}`, role: 'proven', active: i === 2, animate: i === 1 },
          ],
        }, pose);
      },
      steps: [
        {
          id: 'e1',
          label: 'Fill the four rooms',
          math: `{given:x^2},  {stays:${M.a}x},  {stays:${M.b}x},  {proven:${M.prod}}`,
          reason: 'Every term in the first bracket multiplies every term in the second.',
          caption: `The four room areas are {given:x^2}, {stays:${M.a}x}, {stays:${M.b}x}, and {proven:${M.prod}}.`,
        },
        {
          id: 'e2',
          label: 'Combine the two x-strips',
          math: `{stays:${M.a}x + ${M.b}x} = {stays:${M.mid}x}`,
          reason: 'The two middle strips are both multiples of x, so they add together.',
          caption: `Combine the two strips: {stays:${M.a}x + ${M.b}x = ${M.mid}x}.`,
        },
        {
          id: 'e3',
          label: `Write the sum and check at x = ${M.xTest}`,
          kind: 'answer',
          math: `({given:x + ${M.a}})({moves:x + ${M.b}}) = {given:x^2} + {stays:${M.mid}x} + {proven:${M.prod}}`,
          reason: `Check with x = ${M.xTest}: ${M.xTest + M.a} × ${M.xTest + M.b} = ${M.evalLeft}, and ${xSqVal} + ${midVal} + ${M.prod} = ${M.evalRight}.`,
          caption: `Check with x = ${M.xTest}: both sides equal {proven:${M.evalRight}}.`,
        },
      ],
    };
  }, 3),

  // 4.7 Difference of two squares (PRESERVED ID, parameterized 3 variants)
  defineBoard({
    id: 'ch04-diff-squares',
    chapter: 4,
    sectionCode: '4.7',
    kind: 'example',
    schoolTopicCodes: [],
  }, v => {
    const M = ch04Model(v);
    const diff = M.sqA - M.sqB;
    const sum = M.sqA + M.sqB;
    return {
      title: 'Factorise a² − b² by slicing a square',
      prompt: 'Cut a {moves:b × b corner} from an {given:a × a square} and swing the strip to make one rectangle.',
      sayBack: 'Removing a corner square leaves an L-shape that rearranges into (a + b)(a − b).',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        return drawAreaBox({
          banner: i === 0
            ? `START: ${M.sqA}² − ${M.sqB}² = ${M.sqA * M.sqA} − ${M.sqB * M.sqB} = ${M.diffSq}`
            : `SWING STRIP → (${M.sqA} + ${M.sqB})(${M.sqA} − ${M.sqB}) = ${sum} × ${diff} = ${M.factSq}`,
          cols: [{ label: `a − b (${diff})`, weight: 1, role: 'given' }, { label: `b (${M.sqB})`, weight: 1.4, role: 'moves' }],
          rows: [{ label: `a − b (${diff})`, weight: 1, role: 'given' }, { label: `b (${M.sqB})`, weight: 1.4, role: 'stays' }],
          cells: [
            { label: '(a−b)²', role: 'given', active: i === 0 },
            { label: 'b(a−b)', role: 'proven', active: i >= 1, shiftX: i >= 1 ? 10 : 0 },
            { label: 'b(a−b)', role: 'stays', active: i >= 1 },
            { label: 'b² cut', role: 'moves', crossed: true, dashed: true },
          ],
        }, pose);
      },
      steps: [
        {
          id: 'd1',
          label: 'Cut the b² corner out',
          math: `{given:a^2} − {moves:b^2}   (${M.sqA}^2 − ${M.sqB}^2 = ${M.diffSq})`,
          reason: 'Removing the small corner square leaves an L-shape of thickness (a − b).',
          caption: `Cut {moves:${M.sqB}^2 = ${M.sqB * M.sqB}} out of {given:${M.sqA}^2 = ${M.sqA * M.sqA}}, leaving area ${M.diffSq}.`,
        },
        {
          id: 'd2',
          label: 'Swing the strip into one rectangle',
          kind: 'answer',
          math: '{given:a^2} − {moves:b^2} = ({proven:a + b})({given:a − b})',
          reason: `Check with ${M.sqA} and ${M.sqB}: (${M.sqA} + ${M.sqB})(${M.sqA} − ${M.sqB}) = ${sum} × ${diff} = ${M.factSq}.`,
          caption: `The rearranged rectangle is {proven:(a + b)(a − b)}: ${sum} × ${diff} = ${M.factSq}.`,
        },
      ],
    };
  }, 3),

  // 4.4 Mistake micro-board: expanding first term only
  defineBoard({
    id: 'ch04-bracket-trap',
    chapter: 4,
    sectionCode: '4.4',
    kind: 'mistake',
    schoolTopicCodes: [],
    misconceptionIds: ['expand-first-term-only'],
    ctaLabel: 'See why every term inside gets multiplied',
  }, v => {
    const M = ch04BracketTrapModel(v);
    return {
      title: `Why ${M.k}(x + ${M.c}) is ${M.k}x + ${M.expandedConst}, not ${M.k}x + ${M.c}`,
      sayBack: 'The outside factor multiplies every room inside the bracket, not only the first term.',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        return drawAreaBox({
          banner: i === 0
            ? `AT x = ${M.xTest}: ${M.k}x + ${M.c} GIVES ${M.wrongVal}, SHORT BY ${M.shortfall}`
            : `BOTH ROOMS MULTIPLIED: ${M.k}x + ${M.expandedConst} = ${M.trueVal}`,
          cols: [{ label: `x (${M.xTest})`, weight: 1.4, role: 'given' }, { label: `+${M.c}`, weight: 1, role: 'stays' }],
          rows: [{ label: `× ${M.k}`, weight: 1, role: 'moves' }],
          cells: [
            { label: `${M.k}x = ${M.k * M.xTest}`, role: 'given' },
            { label: i === 0 ? `Forgot ×${M.k}: +${M.c}` : `${M.k} × ${M.c} = +${M.expandedConst}`, role: i === 0 ? 'moves' : 'proven', dashed: i === 0, active: true },
          ],
        }, pose);
      },
      steps: [
        {
          id: 'bt1',
          label: `Test ${M.k}x + ${M.c} at x = ${M.xTest}`,
          kind: 'mistake',
          math: `${M.k}(${M.xTest} + ${M.c}) = {proven:${M.trueVal}},   ${M.k}(${M.xTest}) + ${M.c} = {moves:${M.wrongVal}}`,
          reason: `Leaving ${M.c} unmultiplied drops ${M.shortfall} from the rectangle's right room.`,
          caption: `At x = ${M.xTest}, ${M.k}(${M.xTest} + ${M.c}) is {proven:${M.trueVal}}, not {moves:${M.wrongVal}}.`,
        },
        {
          id: 'bt2',
          label: `Multiply both terms by ${M.k}`,
          kind: 'answer',
          math: `{moves:${M.k}}({given:x} + {stays:${M.c}}) = {given:${M.k}x} + {proven:${M.expandedConst}}`,
          reason: `Check at x = ${M.xTest}: ${M.k * M.xTest} + ${M.expandedConst} = ${M.trueVal}.`,
          caption: `Multiply every term inside to get {proven:${M.k}x + ${M.expandedConst}}.`,
        },
      ],
    };
  }, 3),

  // 4.6 Mistake micro-board: (x + a)² trap (PRESERVED ID, with predict-gate)
  defineBoard({
    id: 'ch04-square-trap',
    chapter: 4,
    sectionCode: '4.6',
    kind: 'mistake',
    schoolTopicCodes: [],
    misconceptionIds: ['square-of-difference'],
    ctaLabel: 'See why (x + 3)² is not x² + 9',
  }, v => {
    const M = ch04Model(v);
    const aSq = M.a * M.a;
    const xSq = M.xTest * M.xTest;
    const stripVal = M.a * M.xTest;
    return {
      title: `Why (x + ${M.a})² is not x² + ${aSq}`,
      sayBack: `Squaring (x + ${M.a}) leaves two ${M.a}x strips in the corners that x² + ${aSq} forgets.`,
      renderDiagram(pose) {
        const i = pose.stepIndex;
        return drawAreaBox({
          banner: i <= 1
            ? `AT x = ${M.xTest}: ${M.xTest}² + ${M.a}² = ${M.trapWrong}, MISSING ${M.missing}`
            : `ALL 4 ROOMS: ${xSq} + ${stripVal} + ${stripVal} + ${aSq} = ${M.trapFull}`,
          cols: [{ label: `x (${M.xTest})`, weight: 1.4, role: 'given' }, { label: `+${M.a}`, weight: 1, role: 'given' }],
          rows: [{ label: `x (${M.xTest})`, weight: 1.4, role: 'given' }, { label: `+${M.a}`, weight: 1, role: 'given' }],
          cells: [
            { label: `x² = ${xSq}`, role: 'given' },
            { label: i <= 1 ? `Missing ${M.a}x` : `${M.a}x = ${stripVal}`, role: 'moves', dashed: i <= 1, active: true },
            { label: i <= 1 ? `Missing ${M.a}x` : `${M.a}x = ${stripVal}`, role: 'moves', dashed: i <= 1, active: true },
            { label: `${aSq}`, role: 'stays' },
          ],
        }, pose);
      },
      steps: [
        {
          id: 'st0',
          kind: 'predict-gate',
          label: `Predict (${M.xTest} + ${M.a})² before expanding`,
          math: `(x + ${M.a})^2 \\text{ at } x = ${M.xTest}:  ${M.xTest}^2 + ${M.a}^2 \\text{ or } (${M.xTest} + ${M.a})^2?`,
          reason: 'A square of side (x + a) has four rooms, not two.',
          caption: `Test x = ${M.xTest}: does (x + ${M.a})² equal ${M.trapWrong} or ${M.trapFull}?`,
          predict: {
            prompt: `At x = ${M.xTest}, what is the true area of the square (x + ${M.a})²?`,
            choices: [
              { id: 'wrong', label: `${M.trapWrong} (from x² + ${aSq})`, role: 'moves', isCorrect: false, feedback: `${xSq} + ${aSq} = ${M.trapWrong} leaves out both ${M.a}x corner strips.` },
              { id: 'right', label: `${M.trapFull} (all four rooms)`, role: 'proven', isCorrect: true, feedback: `Correct. (${M.xTest} + ${M.a})² = ${M.xTest + M.a}² = ${M.trapFull}, including both ${M.a}x strips.` },
            ],
          },
        },
        {
          id: 'st1',
          label: `Test with x = ${M.xTest}`,
          kind: 'mistake',
          math: `(${M.xTest} + ${M.a})^2 = {proven:${M.trapFull}},   ${M.xTest}^2 + ${M.a}^2 = {moves:${M.trapWrong}}`,
          reason: `x² + ${aSq} leaves out the two red ${M.a}x rectangles, worth ${M.missing} when x = ${M.xTest}.`,
          caption: `At x = ${M.xTest}, (${M.xTest} + ${M.a})² is {proven:${M.trapFull}}, while ${M.xTest}² + ${M.a}² is only {moves:${M.trapWrong}}.`,
        },
        {
          id: 'st2',
          label: `Include both ${M.a}x strips`,
          kind: 'answer',
          math: `(x + ${M.a})^2 = {given:x^2} + {moves:${2 * M.a}x} + {stays:${aSq}}`,
          reason: `Adding the two ${M.a}x rooms fixes the missing ${M.missing}: ${xSq} + ${M.missing} + ${aSq} = ${M.trapFull}.`,
          caption: `Keep both ${M.a}x rooms to get {proven:x^2 + ${2 * M.a}x + ${aSq}}.`,
        },
      ],
    };
  }, 3),
];
