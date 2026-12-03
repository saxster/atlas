// Volume I worked-example & misconception micro-boards (Ch 0, Ch 1, Ch 2, Ch 3).
import { drawNumberLine, drawFactorTree, drawVenn, drawBarModel, drawAreaBox } from '@saxster/atlas/board_diagrams.js';
import { ch00VennModel, ch01Model, ch02Model, ch03Model } from './model.js';

const M0 = ch00VennModel();
const M1 = ch01Model();
const M2 = ch02Model();
const M3 = ch03Model();

export const BOARDS = [
  // ===================== CH 0: SETS AND LOGIC =====================
  {
    id: 'ch00-venn-count',
    chapter: 0,
    sectionCode: '0.3',
    kind: 'example',
    title: 'Count students playing cricket or football',
    prompt: '18 play {given:cricket}, 15 play {moves:football}, and 6 play {proven:both}. How many play at least one?',
    sayBack: 'Add the two circles, then subtract the overlap once so nobody is counted twice.',
    renderDiagram(pose) {
      const i = pose.stepIndex;
      if (i === 0) {
        return drawVenn({
          banner: 'STEP 1 · PLACE THE 6 WHO PLAY BOTH FIRST',
          labelA: 'Cricket (18)', labelB: 'Football (15)',
          onlyA: '?', both: String(M0.both), bothSub: 'in both', onlyB: '?',
          highlight: 'both',
        }, pose);
      }
      if (i === 1) {
        return drawVenn({
          banner: 'STEP 2 · FILL EACH OUTER CRESCENT',
          labelA: 'Cricket (18)', labelB: 'Football (15)',
          onlyA: String(M0.onlyA), both: String(M0.both), onlyB: String(M0.onlyB),
          highlight: 'union',
        }, pose);
      }
      return drawVenn({
        banner: `TOTAL IN AT LEAST ONE = ${M0.union} (OUTSIDE: ${M0.outside})`,
        universalLabel: `Class = ${M0.total}`,
        labelA: 'Cricket', labelB: 'Football',
        onlyA: String(M0.onlyA), both: String(M0.both), onlyB: String(M0.onlyB),
        outside: M0.outside,
        highlight: 'union',
      }, pose);
    },
    steps: [
      {
        id: 'middle',
        label: 'Put the overlap in the middle first',
        math: `{proven:Both} = {proven:${M0.both}}`,
        reason: 'Start in the middle so you know who is shared by both sets.',
        caption: `Write {proven:${M0.both}} in the overlap first. Those 6 students belong to both circles.`,
      },
      {
        id: 'outer',
        label: 'Find each outer piece',
        math: `{given:18 − 6 = ${M0.onlyA}},   {moves:15 − 6 = ${M0.onlyB}}`,
        reason: 'Subtract the 6 shared students from each club total.',
        caption: `Cricket-only is {given:${M0.onlyA}} and football-only is {moves:${M0.onlyB}}.`,
      },
      {
        id: 'total',
        label: 'Add the three separate regions',
        kind: 'answer',
        math: `{given:${M0.onlyA}} + {proven:${M0.both}} + {moves:${M0.onlyB}} = {proven:${M0.union}}`,
        reason: `Or use the quick rule: 18 + 15 − 6 = ${M0.union}. In a class of ${M0.total}, ${M0.outside} play neither.`,
        caption: `Every student is counted once, giving {proven:${M0.union}} players and ${M0.outside} outside.`,
      },
    ],
  },
  {
    id: 'ch00-venn-trap',
    chapter: 0,
    sectionCode: '0.3',
    kind: 'mistake',
    title: 'Why 18 + 15 = 33 breaks',
    sayBack: 'Adding two whole circles counts the middle group twice.',
    renderDiagram(pose) {
      const i = pose.stepIndex;
      return drawVenn({
        banner: i === 0 ? 'TEMPTING MISTAKE · 18 + 15 = 33 > 30' : `SUBTRACT THE OVERLAP ONCE → ${M0.union}`,
        universalLabel: `Class = ${M0.total}`,
        labelA: 'Cricket (18)', labelB: 'Football (15)',
        onlyA: String(M0.onlyA), both: i === 0 ? '6 × 2' : '6 once',
        bothRole: i === 0 ? 'moves' : 'proven',
        onlyB: String(M0.onlyB),
        highlight: 'both',
      }, pose);
    },
    steps: [
      {
        id: 'wrong',
        label: 'Try adding 18 + 15 straight away',
        kind: 'mistake',
        math: `{given:18} + {moves:15} = {moves:${M0.naiveSum}}   (> ${M0.total} students)`,
        reason: '33 is larger than the whole class of 30 because 6 students were counted twice.',
        caption: `Adding {given:18} and {moves:15} gives {moves:${M0.naiveSum}}—more than the 30 students in class.`,
      },
      {
        id: 'fix',
        label: 'Take away the double-counted 6 once',
        kind: 'answer',
        math: `{given:18} + {moves:15} − {proven:6} = {proven:${M0.union}}`,
        reason: 'Subtracting 6 once leaves every student counted exactly once.',
        caption: `Remove the overlap once and the count drops cleanly to {proven:${M0.union}}.`,
      },
    ],
  },

  // ===================== CH 1: NEGATIVE NUMBERS, PRIMES & POWERS =====================
  {
    id: 'ch01-directed',
    chapter: 1,
    sectionCode: '1.1',
    kind: 'example',
    title: 'Work out (−4) × 6 ÷ (−3)',
    prompt: 'Handle the {given:sizes} first, then count the {moves:about-turns}. Every minus sign turns the arrow around.',
    sayBack: 'Multiplying or dividing by a negative is an {moves:about-turn}, so two of them face forward.',
    renderDiagram(pose) {
      const i = pose.stepIndex;
      if (i === 0) {
        return drawNumberLine({
          banner: 'STEP 1 · MULTIPLY SIZES: 4 × 6 = 24',
          badges: [{ role: 'given', text: 'Size: 4 → 24' }],
          min: -26, max: 26, ticks: [-24, -16, -8, 0, 8, 16, 24], plusSign: true, highlightTicks: [0, 24],
          arrow: { origin: 0, fromLen: 4, len: 24, deg: 0, role: 'given' },
        }, pose);
      }
      if (i === 1) {
        return drawNumberLine({
          banner: 'STEP 2 · DIVIDE SIZES: 24 ÷ 3 = 8',
          badges: [{ role: 'stays', text: 'Size stays 8' }],
          min: -26, max: 26, ticks: [-24, -16, -8, 0, 8, 16, 24], plusSign: true, highlightTicks: [0, 8],
          arrow: { origin: 0, fromLen: 24, len: 8, deg: 0, role: 'given' },
        }, pose);
      }
      if (i === 2) {
        return drawNumberLine({
          banner: 'STEP 3 · TWO MINUS SIGNS = TWO ABOUT-TURNS (360°)',
          badges: [{ role: 'stays', text: 'Size stays 8' }, { role: 'moves', text: 'Two 180° turns' }],
          min: -26, max: 26, ticks: [-24, -16, -8, 0, 8, 16, 24], plusSign: true, highlightTicks: [0, 8], provenTick: 8,
          arrow: { origin: 0, len: 8, fromDeg: 0, deg: 360, role: 'moves', showArcs: true },
        }, pose);
      }
      return drawNumberLine({
        banner: 'FINAL · SIZE 8 FACING FORWARD = +8',
        badges: [{ role: 'proven', text: 'Answer: +8' }],
        min: -26, max: 26, ticks: [-24, -16, -8, 0, 8, 16, 24], plusSign: true, highlightTicks: [0, 8], provenTick: 8,
        arrow: { origin: 0, len: 8, deg: 360, role: 'proven', showArcs: true },
      }, pose);
    },
    steps: [
      {
        id: 'mul', label: 'Multiply the sizes first',
        math: '{given:4 × 6} = {given:24}',
        reason: 'Ignore the minus signs for a moment and stretch the arrow to 24.',
        caption: 'Start with sizes alone: {given:4 × 6 = 24}.',
      },
      {
        id: 'div', label: 'Divide the sizes',
        math: '\\frac{{given:24}}{{given:3}} = {stays:8}',
        reason: 'Dividing by 3 shrinks the arrow to length 8, which now stays fixed.',
        caption: 'Divide by 3 so the arrow settles at size {stays:8}.',
      },
      {
        id: 'turns', label: 'Count the two minus signs',
        math: '{moves:(−1) × (−1)} = {proven:+1}   ({moves:360°})',
        reason: 'One minus turns you to −8; the second turns you forward again.',
        caption: 'Apply {moves:two about-turns}: −8 on the first turn, back to +8 on the second.',
      },
      {
        id: 'ans', label: 'Combine size and direction', kind: 'answer',
        math: '({moves:−}{given:4}) × {given:6} ÷ ({moves:−}{given:3}) = {proven:+8}',
        reason: 'Size 8 facing forward gives +8.',
        caption: 'Size {stays:8} facing forward gives {proven:+8}.',
      },
    ],
  },
  {
    id: 'ch01-directed-trap',
    chapter: 1,
    sectionCode: '1.1',
    kind: 'mistake',
    title: 'Why −3 − 4 is −7, not +7',
    sayBack: 'Two minuses make an about-turn only when multiplying or dividing. Subtracting walks left.',
    renderDiagram(pose) {
      const i = pose.stepIndex;
      return drawNumberLine({
        banner: i === 0 ? 'NO MULTIPLYING HERE · WALK 4 LEFT FROM −3' : 'LANDED AT −7 (4 FURTHER LEFT)',
        note: i === 0 ? 'Start at −3 and take 4 steps left (no about-turn)' : '−3 − 4 = −7, never +7',
        noteRole: i === 0 ? 'stays' : 'moves',
        min: -10, max: 10, ticks: [-10, -7, -5, -3, 0, 5, 10], plusSign: true, highlightTicks: [-3, -7, 0], movesTick: -7,
        hops: [
          { from: -3, to: -4, role: 'moves' },
          { from: -4, to: -5, role: 'moves' },
          { from: -5, to: -6, role: 'moves' },
          { from: -6, to: -7, role: 'moves' },
        ],
        points: [{ at: -3, role: 'given', label: 'Start −3' }, { from: -3, at: -7, role: 'moves', label: '−7' }],
      }, pose);
    },
    steps: [
      {
        id: 'walk', label: 'Start at −3 and walk 4 left', kind: 'mistake',
        math: '{given:−3} {moves:− 4} = {moves:−7}   (not +7)',
        reason: 'There is no × or ÷ sign. Subtracting 4 moves 4 steps further below zero.',
        caption: 'Start at {given:−3} and walk {moves:4 steps left} to reach {moves:−7}.',
      },
      {
        id: 'compare', label: 'Compare with multiplying', kind: 'answer',
        math: '({moves:−3}) × ({moves:−4}) = {proven:+12},   {given:−3} {moves:− 4} = {moves:−7}',
        reason: 'About-turns belong to multiplying and dividing; walking belongs to adding and subtracting.',
        caption: 'Multiplying turns around to {proven:+12}; subtracting walks left to {moves:−7}.',
      },
    ],
  },
  {
    id: 'ch01-primes',
    chapter: 1,
    sectionCode: '1.2',
    kind: 'example',
    title: 'Write 84 as a product of prime factors',
    prompt: 'Split {given:84} until every branch stops at a {proven:prime number}.',
    sayBack: 'Every whole number bigger than 1 builds from primes in exactly one way.',
    renderDiagram(pose) {
      const i = pose.stepIndex;
      if (i === 3) {
        return drawVenn({
          banner: 'PRIME INGREDIENTS ALSO GIVE HCF & LCM OF 12 AND 20',
          labelA: '12 = 2×2×3', labelB: '20 = 2×2×5',
          onlyA: '3', both: '2, 2', bothSub: `HCF = ${M1.hcf}`, onlyB: '5',
          badges: [{ role: 'proven', text: `HCF × LCM = ${M1.hcf * M1.lcm}` }],
          highlight: 'both',
        }, pose);
      }
      return drawFactorTree({
        banner: 'FACTOR TREE FOR 84 (RINGED = PRIME)',
        nodes: [
          { id: '84', x: 185, y: 58, label: '84', active: i === 0 },
          { id: '2a', x: 112, y: 120, label: '2', prime: true, animate: i === 0 },
          { id: '42', x: 258, y: 120, label: '42', active: i === 1, animate: i === 0 },
          { id: '2b', x: 188, y: 182, label: '2', prime: true, visible: i >= 1, animate: i === 1 },
          { id: '21', x: 326, y: 182, label: '21', active: i === 2, visible: i >= 1, animate: i === 1 },
          { id: '3', x: 266, y: 242, label: '3', prime: true, visible: i >= 2, animate: i === 2 },
          { id: '7', x: 382, y: 242, label: '7', prime: true, visible: i >= 2, animate: i === 2 },
        ],
        edges: [
          { from: '84', to: '2a', animate: i === 0 }, { from: '84', to: '42', animate: i === 0 },
          { from: '42', to: '2b', visible: i >= 1, animate: i === 1 }, { from: '42', to: '21', visible: i >= 1, animate: i === 1 },
          { from: '21', to: '3', visible: i >= 2, animate: i === 2 }, { from: '21', to: '7', visible: i >= 2, animate: i === 2 },
        ],
        callout: i === 2 ? { kicker: 'ALL PRIME · CHECK', main: '2 × 2 × 3 × 7', sub: '4 × 21 = 84' } : null,
      }, pose);
    },
    steps: [
      { id: 's1', label: 'Split 84 by 2', math: '{given:84} = {proven:2} × {moves:42}', reason: '84 is even, so 2 divides it cleanly.', caption: 'Pull out {proven:2}: 84 breaks into {proven:2} and {moves:42}.' },
      { id: 's2', label: 'Split 42 by 2', math: '{given:42} = {proven:2} × {moves:21}', reason: '42 is still even, leaving 21.', caption: '42 splits into {proven:2} and {moves:21}.' },
      { id: 's3', label: 'Split 21 into primes', kind: 'answer', math: '{given:84} = {proven:2 × 2 × 3 × 7} = {proven:2^2 × 3 × 7}', reason: '21 is odd, not prime: 21 = 3 × 7. Check: 4 × 21 = 84.', caption: '21 splits into {proven:3 × 7}, giving {proven:2^2 × 3 × 7 = 84}.' },
      { id: 's4', label: 'Bridge to HCF & LCM of 12 and 20', math: `{proven:HCF} × {stays:LCM} = {proven:${M1.hcf}} × {stays:${M1.lcm}} = {given:240}`, reason: 'Shared primes give HCF; all primes together give LCM.', caption: '12 and 20 share {proven:2 × 2 = 4} and cover {stays:60} together.' },
    ],
  },
  {
    id: 'ch01-powers',
    chapter: 1,
    sectionCode: '1.4',
    kind: 'example',
    title: 'Work out 2³ × 2⁴ without expanding everything',
    prompt: 'Count how many {given:2s} are multiplied in a row.',
    sayBack: 'When multiplying powers of the same base, add the exponents.',
    renderDiagram(pose) {
      const i = pose.stepIndex;
      return drawBarModel({
        banner: i < 2 ? 'WRITE OUT THE MULTIPLYING CHAIN' : `7 COPIES OF 2 = 2⁷ = ${M1.powTotal}`,
        badges: [{ role: 'given', text: '2³ = 8' }, { role: 'moves', text: '2⁴ = 16' }, { role: 'proven', text: `8 × 16 = ${M1.powTotal}` }],
        bars: [
          { label: '2³', scale: 3 / 7, segments: [{ label: '2', role: 'given' }, { label: '2', role: 'given' }, { label: '2', role: 'given' }] },
          { label: '2⁴', scale: 4 / 7, segments: [{ label: '2', role: 'moves' }, { label: '2', role: 'moves' }, { label: '2', role: 'moves' }, { label: '2', role: 'moves' }] },
          { label: '2³×2⁴', scale: 1, segments: [
            { label: '2', role: 'given', animate: i >= 1 }, { label: '2', role: 'given', animate: i >= 1 }, { label: '2', role: 'given', animate: i >= 1 },
            { label: '2', role: 'moves', animate: i >= 1 }, { label: '2', role: 'moves', animate: i >= 1 }, { label: '2', role: 'moves', animate: i >= 1 }, { label: '2', role: 'moves', animate: i >= 1 },
          ], totalLabel: i >= 1 ? '3 + 4 = 7 copies of 2' : '' },
        ],
      }, pose);
    },
    steps: [
      { id: 'p1', label: 'Read each power as a chain', math: '{given:2^3} = 2×2×2,   {moves:2^4} = 2×2×2×2', reason: 'The small raised number counts how many 2s multiply.', caption: '{given:2^3} is three 2s and {moves:2^4} is four 2s.' },
      { id: 'p2', label: 'Join the two chains', math: '{given:2^3} × {moves:2^4} = {proven:2^{3+4}} = {proven:2^7}', reason: 'Three 2s followed by four 2s makes seven 2s in a row.', caption: 'Put them end to end: 3 + 4 makes {proven:7 copies of 2}.' },
      { id: 'p3', label: 'Check with real numbers', kind: 'answer', math: `{given:${M1.powLeft}} × {moves:${M1.powRight}} = {proven:${M1.powTotal}} = {proven:2^7}`, reason: '8 × 16 is 128, which matches 2⁷ exactly (never 2¹² = 4096).', caption: '8 × 16 = {proven:128}, matching {proven:2^7} (not 2¹²).' },
    ],
  },
  {
    id: 'ch01-powers-trap',
    chapter: 1,
    sectionCode: '1.4',
    kind: 'mistake',
    title: 'Why 2³ × 2⁴ is 2⁷, not 2¹²',
    sayBack: 'Multiplying powers of the same base joins the two chains, so you add exponents instead of multiplying them.',
    renderDiagram(pose) {
      const i = pose.stepIndex;
      return drawBarModel({
        banner: i === 0 ? `MULTIPLYING EXPONENTS GIVES 2¹² = ${M1.powTrap} (32× TOO BIG)` : `ADDING EXPONENTS GIVES 2⁷ = ${M1.powTotal} = 8 × 16 ✓`,
        bars: [
          { label: '2³ × 2⁴', scale: 7 / 12, segments: [{ weight: 3, label: '3 twos', role: 'given' }, { weight: 4, label: '4 twos', role: 'proven', active: i >= 1 }], totalLabel: `7 twos = ${M1.powTotal}` },
          { label: '2¹² (wrong)', scale: 1, segments: [{ weight: 12, label: i === 0 ? '12 twos = 4096' : '32× too big', role: 'moves', active: i === 0 }] },
        ],
      }, pose);
    },
    steps: [
      { id: 'pt1', label: 'Multiplying exponents gives 4096 instead of 128', kind: 'mistake', math: `2^{3×4} = {moves:2^{12}} = {moves:${M1.powTrap}} != 8 × 16`, reason: 'Three 2s followed by four 2s makes 7 copies of 2, not 12 copies.', caption: 'Multiplying 3 × 4 gives {moves:2^12 = 4096}, far above 8 × 16 = 128.' },
      { id: 'pt2', label: 'Add the exponents instead', kind: 'answer', math: `{given:2^3} × {moves:2^4} = 2^{3+4} = {proven:2^7} = {proven:${M1.powTotal}}`, reason: 'Count the copies end to end: 3 + 4 = 7.', caption: 'Joining both chains gives {proven:2^7 = 128}.' },
    ],
  },

  // ===================== CH 2: FRACTIONS & RECURRING DECIMALS =====================
  {
    id: 'ch02-divide-fractions',
    chapter: 2,
    sectionCode: '2.3',
    kind: 'example',
    title: 'Why 2 ÷ 1/3 equals 2 × 3 = 6',
    prompt: 'Ask: how many {moves:thirds} fit inside {given:2 wholes}?',
    sayBack: 'Dividing by a fraction counts how many of those pieces fit, which flips and multiplies.',
    renderDiagram(pose) {
      const i = pose.stepIndex;
      return drawBarModel({
        banner: i === 0 ? 'START WITH 2 WHOLE BARS' : `CUT EACH WHOLE INTO 3 THIRDS → ${M2.piecesFit} PIECES FIT`,
        badges: [{ role: 'given', text: '2 wholes' }, { role: 'moves', text: 'Each whole = 3 thirds' }],
        bars: [
          { label: 'Bar 1', segments: [{ label: i === 0 ? '1 whole' : '1/3 · 1/3 · 1/3', role: 'given', subdivide: i >= 1 ? 3 : 1, active: i >= 1 }] },
          { label: 'Bar 2', segments: [{ label: i === 0 ? '1 whole' : '1/3 · 1/3 · 1/3', role: 'given', subdivide: i >= 1 ? 3 : 1, active: i >= 1 }], totalLabel: i >= 1 ? `Total thirds = 2 × 3 = ${M2.piecesFit}` : '' },
        ],
      }, pose);
    },
    steps: [
      { id: 'f1', label: 'Picture 2 whole bars', math: '{given:2} ÷ \\frac{1}{{moves:3}}', reason: 'Dividing by 1/3 asks how many 1/3-sized pieces fit inside 2.', caption: 'Start with {given:2 whole bars} and ask how many thirds fit inside.' },
      { id: 'f2', label: 'Slice each whole into 3 thirds', math: '1 = \\frac{{moves:3}}{3}  ->  {given:2} \\text{ wholes} = {given:2} × {moves:3}', reason: 'Every whole holds 3 thirds, so 2 wholes hold 2 × 3 thirds.', caption: 'Cut each bar into {moves:3 thirds}. Two bars give 2 × 3 slices.' },
      { id: 'f3', label: 'That is why flip-and-multiply works', kind: 'answer', math: `{given:2} ÷ \\frac{1}{{moves:3}} = {given:2} × {moves:3} = {proven:${M2.piecesFit}}`, reason: 'Six thirds fit into 2 wholes, so dividing by 1/3 is multiplying by 3.', caption: 'Count the slices: {proven:6 thirds} fit inside 2.' },
    ],
  },
  {
    id: 'ch02-recurring-decimal',
    chapter: 2,
    sectionCode: '2.6',
    kind: 'example',
    title: 'Turn 0.777… into an exact fraction',
    prompt: 'Shift the repeating tail by {moves:× 10} so the infinite tails match and cancel.',
    sayBack: 'Multiply by 10 to line up the repeating tail, then subtract to make the tail vanish.',
    renderDiagram(pose) {
      const i = pose.stepIndex;
      return drawBarModel({
        banner: i < 2 ? 'LINE UP THE INFINITE TAILS' : 'SUBTRACT: THE TAIL VANISHES, LEAVING 9x = 7',
        bars: [
          { label: '10x', segments: [{ weight: 7, label: '7', role: 'proven', active: i >= 1 }, { weight: 2, label: '.777…', role: 'moves', muted: i >= 2 }] },
          { label: '1x', scale: 2 / 9, segments: [{ weight: 2, label: '0.777…', role: 'moves', muted: i >= 2 }] },
          { label: '9x', scale: 7 / 9, segments: [{ weight: 7, label: i >= 1 ? '7 exact' : '?', role: 'proven', animate: i >= 1, active: i >= 1 }], totalLabel: i >= 2 ? 'x = 7/9' : '' },
        ],
      }, pose);
    },
    steps: [
      { id: 'r1', label: 'Name the repeating number x', math: '{given:x} = 0.{moves:777…}', reason: 'Call the number x so we can shift its decimal point cleanly.', caption: 'Let {given:x} stand for 0.{moves:777…}.' },
      { id: 'r2', label: 'Multiply by 10 to shift one digit', math: '{given:10x} = {proven:7}.{moves:777…}', reason: 'Shifting one place puts one 7 in front while keeping the exact same tail.', caption: 'Multiply by 10: {given:10x = 7}.{moves:777…} has the same infinite tail.' },
      { id: 'r3', label: 'Subtract to cancel the tail', kind: 'answer', math: `{given:10x − x} = {proven:${M2.digit}}  ->  {given:${M2.denom}x} = {proven:${M2.digit}}  ->  {given:x} = \\frac{{proven:${M2.digit}}}{{given:${M2.denom}}}`, reason: 'The two .777… tails cancel completely, leaving 9x = 7.', caption: 'Subtracting cancels the tail cleanly, leaving {proven:7/9}.' },
    ],
  },
  {
    id: 'ch02-add-frac-trap',
    chapter: 2,
    sectionCode: '2.2',
    kind: 'mistake',
    title: 'Why 1/2 + 1/3 is not 2/5',
    sayBack: 'You can only add pieces of the same size; cut both bars into sixths first.',
    renderDiagram(pose) {
      const i = pose.stepIndex;
      return drawBarModel({
        banner: i === 0 ? '2/5 IS SMALLER THAN 1/2 ALONE' : 'CUT BOTH INTO SIXTHS: 3/6 + 2/6 = 5/6',
        bars: [
          { label: '1/2', scale: 0.5, segments: [{ label: i === 0 ? '1/2' : '3/6', role: 'given', subdivide: i >= 1 ? 3 : 1, active: true }] },
          { label: '1/3', scale: 1 / 3, segments: [{ label: i === 0 ? '1/3' : '2/6', role: 'stays', subdivide: i >= 1 ? 2 : 1, active: true }] },
          { label: i === 0 ? '2/5 ?' : '5/6 ✓', scale: i === 0 ? 0.4 : 5 / 6, segments: [{ label: i === 0 ? '2/5 (< 1/2)' : '5/6', role: i === 0 ? 'moves' : 'proven', active: true }] },
        ],
      }, pose);
    },
    steps: [
      { id: 't1', label: 'Adding tops and bottoms shrinks the answer', kind: 'mistake', math: '\\frac{1}{2} + \\frac{1}{3} != \\frac{{moves:2}}{{moves:5}}', reason: '2/5 is 0.4, which is smaller than 1/2 alone. Adding pieces cannot make less.', caption: '{moves:2/5} is shorter than 1/2 alone, so adding bottoms breaks.' },
      { id: 't2', label: 'Use equal sixths instead', kind: 'answer', math: '\\frac{{given:3}}{6} + \\frac{{stays:2}}{6} = \\frac{{proven:5}}{6}', reason: 'Cut the half into 3 sixths and the third into 2 sixths: 5 sixths total.', caption: 'In sixths, {given:3/6} + {stays:2/6} = {proven:5/6}.' },
    ],
  },

  // ===================== CH 3: RATIO, PERCENTAGES & GROWTH =====================
  {
    id: 'ch03-ratio-bar',
    chapter: 3,
    sectionCode: '3.1',
    kind: 'example',
    title: 'Share ₹240 in the ratio 3 : 5',
    prompt: 'Draw {given:3 equal bars} and {moves:5 equal bars}, then find the value of {stays:1 bar}.',
    sayBack: 'Count the total equal parts first, find one part, then multiply.',
    renderDiagram(pose) {
      const i = pose.stepIndex;
      const lbl = i >= 1 ? `₹${M3.onePart}` : '1 part';
      return drawBarModel({
        banner: i === 0 ? '8 EQUAL PARTS MAKE ₹240' : `EACH PART = ₹${M3.onePart} → ₹${M3.shareA} AND ₹${M3.shareB}`,
        badges: [{ role: 'stays', text: `1 part = ₹${M3.onePart}` }],
        bars: [
          { label: 'Share A (3)', scale: 3 / 5, segments: [{ label: lbl, role: 'given' }, { label: lbl, role: 'given' }, { label: lbl, role: 'given' }], totalLabel: i >= 2 ? `₹${M3.shareA}` : '' },
          { label: 'Share B (5)', scale: 1, segments: [{ label: lbl, role: 'moves' }, { label: lbl, role: 'moves' }, { label: lbl, role: 'moves' }, { label: lbl, role: 'moves' }, { label: lbl, role: 'moves' }], totalLabel: i >= 2 ? `₹${M3.shareB}` : '' },
        ],
      }, pose);
    },
    steps: [
      { id: 'b1', label: 'Count all equal parts', math: `{given:${M3.pA}} + {moves:${M3.pB}} = {stays:${M3.parts}} \\text{ parts}`, reason: 'All 8 boxes are the exact same size.', caption: '3 parts plus 5 parts gives {stays:8 equal parts}.' },
      { id: 'b2', label: 'Find the value of 1 part', math: `\\frac{₹${M3.total}}{{stays:${M3.parts}}} = {stays:₹${M3.onePart}}`, reason: 'Divide ₹240 equally across the 8 boxes.', caption: 'Each box holds {stays:₹30}.' },
      { id: 'b3', label: 'Read both shares and check', kind: 'answer', math: `{given:₹${M3.shareA}} \\text{ and } {moves:₹${M3.shareB}}   ({proven:${M3.shareA} + ${M3.shareB} = ${M3.total}})`, reason: '3 × 30 = ₹90 and 5 × 30 = ₹150. They add back to ₹240.', caption: 'The shares are {given:₹90} and {moves:₹150}, summing back to {proven:₹240}.' },
    ],
  },
  {
    id: 'ch03-compound',
    chapter: 3,
    sectionCode: '3.6',
    kind: 'example',
    title: 'Grow ₹1000 by 10% for 2 years',
    prompt: 'Multiply by {moves:1.10} each year so year 2 earns interest on year 1’s growth too.',
    sayBack: 'Repeated percentage growth multiplies by the same multiplier each year.',
    renderDiagram(pose) {
      const i = pose.stepIndex;
      return drawBarModel({
        banner: i < 2 ? 'YEAR 1 ADDS 10% OF ₹1000 (+₹100)' : 'YEAR 2 ADDS 10% OF ₹1100 (+₹110, NOT +₹100)',
        bars: [
          { label: 'Start', scale: 0.72, segments: [{ label: '₹1000', role: 'given' }] },
          { label: 'Year 1', scale: 0.85, segments: [{ weight: 72, label: '₹1000', role: 'given' }, { weight: 15, label: '+100', role: 'stays', animate: i >= 0 }] },
          { label: 'Year 2', scale: 1, segments: [{ weight: 72, label: '₹1000', role: 'given' }, { weight: 15, label: '+100', role: 'stays' }, { weight: 17, label: '+110', role: 'proven', animate: i >= 1, active: i >= 1 }], totalLabel: i >= 1 ? `₹${M3.yr2} (₹10 more than simple +20%)` : '' },
        ],
      }, pose);
    },
    steps: [
      { id: 'c1', label: 'Find the 1-year multiplier', math: '100\\% + 10\\% = 110\\% = {moves:1.10}', reason: 'Multiplying by 1.10 adds 10% in one clean step.', caption: 'A 10% increase is one multiplication by {moves:1.10}.' },
      { id: 'c2', label: 'Apply it twice', kind: 'answer', math: `{given:1000} × {moves:1.10^2} = {proven:₹${M3.yr2}}`, reason: 'Year 1 reaches ₹1100; 10% of ₹1100 is ₹110, reaching ₹1210.', caption: 'Year 2 earns interest on the interest, reaching {proven:₹1210}.' },
    ],
  },
  {
    id: 'ch03-reverse-pct-trap',
    chapter: 3,
    sectionCode: '3.5',
    kind: 'mistake',
    title: 'Why +10% then −10% does not return to ₹100',
    sayBack: 'The −10% takes a bite out of the bigger number, so you land below where you started.',
    renderDiagram(pose) {
      const i = pose.stepIndex;
      return drawBarModel({
        banner: i === 0 ? 'UP 10% ADDS ₹10 → ₹110' : 'DOWN 10% OF ₹110 REMOVES ₹11 → ₹99',
        bars: [
          { label: 'Start', scale: 0.84, segments: [{ label: '₹100', role: 'given' }] },
          { label: '+10%', scale: 1, segments: [{ weight: 84, label: '₹100', role: 'given' }, { weight: 16, label: '+₹10', role: 'stays' }] },
          { label: 'Then −10%', scale: 0.83, segments: [{ weight: 99, label: i >= 1 ? '₹99 (lost ₹1)' : '?', role: 'moves', active: i >= 1 }] },
        ],
      }, pose);
    },
    steps: [
      { id: 'u1', label: 'Go up 10%, then down 10%', kind: 'mistake', math: '{given:100} × 1.10 = 110,   110 × 0.90 = {moves:99}', reason: '10% of 110 is 11, which is bigger than the 10 you added.', caption: 'Going up 10% adds ₹10, but coming down 10% removes ₹11, landing at {moves:₹99}.' },
      { id: 'u2', label: 'Undo × 1.10 by dividing by 1.10', kind: 'answer', math: '\\frac{110}{{proven:1.10}} = {proven:100}', reason: 'To undo multiplying by 1.10, divide by 1.10.', caption: 'Dividing by {proven:1.10} brings you cleanly back to {proven:₹100}.' },
    ],
  },
];
