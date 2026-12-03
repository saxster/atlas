// Chapter 15 worked-example & misconception micro-boards (Counting Outcomes).
import { drawAreaBox, drawProbTree, drawBarModel, drawPegboardBell } from '@saxster/atlas/board_diagrams.js';
import { defineBoard } from './factory.js';
import { ch15DiceGridModel, ch15Model, ch15PegboardModel } from '../models/vol4.js';

export const CH15_BOARDS = [
  defineBoard(
    {
      id: 'ch15-dice-grid',
      chapter: 15,
      sectionCode: '15.1',
      kind: 'example',
      schoolTopicCodes: [],
    },
    v => {
      const m = ch15DiceGridModel(v);
      const dieLabels = [1, 2, 3, 4, 5, 6];
      const cols = dieLabels.map(d => ({ label: String(d), weight: 1, role: 'given' }));
      const rows = dieLabels.map(d => ({ label: String(d), weight: 1, role: 'moves' }));
      return {
        title: `Find P(sum = ${m.targetSum}) on the 36-square dice grid`,
        prompt: `Roll two fair dice for {given:36 equally likely squares}. Count how many squares add to {moves:${m.targetSum}}.`,
        sayBack: 'List equally likely outcomes first; probability is wanted outcomes ÷ total outcomes, and P(not A) = 1 − P(A).',
        renderDiagram(pose) {
          const i = pose.stepIndex;
          const cells = [];
          for (let r = 1; r <= 6; r++) {
            for (let c = 1; c <= 6; c++) {
              const s = r + c;
              const isHit = s === m.targetSum;
              cells.push({
                label: String(s),
                role: i >= 2 ? (isHit ? 'moves' : 'proven') : (isHit ? 'moves' : 'given'),
                active: i >= 1 && isHit,
                hidden: i === 1 && !isHit,
                animate: i === 1 && isHit,
              });
            }
          }
          return drawAreaBox({
            banner: i === 0
              ? 'TWO FAIR DICE MAKE 6 × 6 = 36 EQUALLY LIKELY SQUARES'
              : (i === 1
                ? `${m.hits} SQUARES ADD TO ${m.targetSum} → P(SUM ${m.targetSum}) = ${m.hits}/36 = ${m.pNum}/${m.pDen}`
                : `COMPLEMENT: P(NOT ${m.targetSum}) = 1 − ${m.pNum}/${m.pDen} = ${m.compNum}/${m.compDen}`),
            cols,
            rows,
            cells,
          }, pose);
        },
        steps: [
          {
            id: 'dg1',
            label: 'Count all equally likely pairs on the grid',
            math: `6 × 6 = {given:${m.total}} \\text{ equally likely outcomes}`,
            reason: 'Die 1 has 6 faces and Die 2 has 6 faces, forming 36 equal squares.',
            caption: 'Two fair dice produce {given:36 equally likely squares} in the sample space.',
          },
          {
            id: 'dg2',
            label: `Count the squares that add to ${m.targetSum}`,
            math: `P(\\text{sum } ${m.targetSum}) = \\frac{{moves:${m.hits}}}{{given:${m.total}}} = \\frac{{moves:${m.pNum}}}{${m.pDen}}`,
            reason: `Exactly ${m.hits} squares add to ${m.targetSum}, simplifying to ${m.pNum}/${m.pDen}.`,
            caption: `Highlighting sum ${m.targetSum} finds {moves:${m.hits} of 36 squares}, which simplifies to {moves:${m.pNum}/${m.pDen}}.`,
          },
          {
            id: 'dg3',
            label: `Subtract from 1 for P(not ${m.targetSum})`,
            kind: 'answer',
            math: `P(\\text{not } ${m.targetSum}) = 1 − \\frac{${m.pNum}}{${m.pDen}} = \\frac{{proven:${m.compNum}}}{${m.compDen}}`,
            reason: 'All 36 squares add to probability 1, so every other square belongs to the complement.',
            caption: `The chance of not getting ${m.targetSum} is 1 − ${m.pNum}/${m.pDen} = {proven:${m.compNum}/${m.compDen}}.`,
          },
        ],
      };
    },
    3,
  ),

  defineBoard(
    {
      id: 'ch15-outcomes-trap',
      chapter: 15,
      sectionCode: '15.1',
      kind: 'mistake',
      schoolTopicCodes: [],
      misconceptionIds: ['unequal-outcomes', 'order-mixed'],
      ctaLabel: 'See why 7 beats 12 six ways to one',
    },
    v => {
      const m = ch15DiceGridModel(v);
      const dieLabels = [1, 2, 3, 4, 5, 6];
      const cols = dieLabels.map(d => ({ label: String(d), weight: 1, role: 'given' }));
      const rows = dieLabels.map(d => ({ label: String(d), weight: 1, role: 'moves' }));
      return {
        title: `Why sum ${m.mostSum} beats sum ${m.rareSum} (${m.mostCount} ways to ${m.rareCount})`,
        sayBack: 'Different dice totals are not equally likely—count ordered squares on the 36-cell grid.',
        renderDiagram(pose) {
          const i = pose.stepIndex;
          const cells = [];
          for (let r = 1; r <= 6; r++) {
            for (let c = 1; c <= 6; c++) {
              const s = r + c;
              const isMost = s === m.mostSum;
              const isRare = s === m.rareSum;
              cells.push({
                label: String(s),
                role: isMost ? 'proven' : (isRare ? 'moves' : 'muted'),
                active: i >= 1 && (isMost || isRare),
                hidden: i >= 1 && !isMost && !isRare,
              });
            }
          }
          return drawAreaBox({
            banner: i === 0
              ? '11 POSSIBLE SUMS (2 TO 12) ARE NOT EQUALLY LIKELY (NOT 1/11)'
              : `GRID COUNTS: SUM ${m.mostSum} HAS ${m.mostCount} SQUARES vs SUM ${m.rareSum} HAS ${m.rareCount} ✓`,
            cols,
            rows,
            cells,
          }, pose);
        },
        steps: [
          {
            id: 'ot1',
            label: 'Counting 11 totals treats unequal sums as equal',
            kind: 'mistake',
            math: `P(\\text{sum } ${m.mostSum}) != \\frac{{moves:1}}{11},   P(\\text{sum } ${m.rareSum}) != \\frac{{moves:1}}{11}`,
            reason: 'Listing sums 2 to 12 hides how many ordered dice pairs build each total.',
            caption: 'Saying each sum has a {moves:1/11 chance} ignores how many pairs make it.',
          },
          {
            id: 'ot2',
            label: 'Count ordered squares on the 6 × 6 grid',
            kind: 'answer',
            math: `P(${m.mostSum}) = \\frac{{proven:${m.mostCount}}}{36}   \\text{ vs }   P(${m.rareSum}) = \\frac{{moves:${m.rareCount}}}{36}`,
            reason: `Sum ${m.mostSum} fills ${m.mostCount} squares across the grid, while sum ${m.rareSum} fills only ${m.rareCount}.`,
            caption: `On the 36-square grid, sum ${m.mostSum} wins {proven:${m.mostCount} ways to ${m.rareCount}} over sum ${m.rareSum}.`,
          },
        ],
      };
    },
    3,
  ),

  defineBoard(
    {
      id: 'ch15-prob-tree',
      chapter: 15,
      sectionCode: '15.2',
      kind: 'example',
      schoolTopicCodes: [],
    },
    v => {
      const m = ch15Model(v);
      const remRed = m.red - 1;
      const remTotal = m.total - 1;
      return {
        title: 'Two red marbles in a row without putting back',
        prompt: `A bag holds {moves:${m.red} red} and {given:${m.blue} blue}. Pick two without replacing the first.`,
        sayBack: 'Multiply along the branches, remembering both counts drop by 1 when you do not replace.',
        renderDiagram(pose) {
          const i = pose.stepIndex;
          return drawProbTree({
            banner: i < 2
              ? `FIRST PICK: ${m.red} RED OUT OF ${m.total} MARBLES`
              : `SECOND PICK: ${remRed} RED LEFT OF ${remTotal} → ${m.red}/${m.total} × ${remRed}/${remTotal} = ${m.noRepNum}/${m.noRepDen}`,
            nodes: [
              { id: 's', x: 56, y: 152, label: `${m.red}R, ${m.blue}B`, w: 66, role: 'given' },
              { id: 'r1', x: 200, y: 108, label: `Red (${remRed}R,${m.blue}B)`, w: 94, role: 'moves', highlight: true },
              { id: 'b1', x: 200, y: 202, label: 'Blue', w: 68, role: 'muted' },
              { id: 'rr', x: 364, y: 84, label: 'Red, Red', w: 82, role: 'proven', highlight: i >= 2 },
              { id: 'rb', x: 364, y: 142, label: 'Red, Blue', w: 82, role: 'muted' },
            ],
            edges: [
              { from: 's', to: 'r1', label: `${m.red}/${m.total}`, role: 'moves', highlight: true },
              { from: 's', to: 'b1', label: `${m.blue}/${m.total}`, role: 'muted', dy: 14 },
              ...(i >= 2 ? [
                { from: 'r1', to: 'rr', label: `${remRed}/${remTotal}`, role: 'proven', highlight: true, animate: true },
                { from: 'r1', to: 'rb', label: `${m.blue}/${remTotal}`, role: 'muted', dy: 14 },
              ] : []),
            ],
          }, pose);
        },
        steps: [
          {
            id: 'pr1',
            label: 'First pick is red',
            math: `P(\\text{1st Red}) = \\frac{{moves:${m.red}}}{${m.total}}`,
            reason: `${m.red} of the ${m.total} marbles are red.`,
            caption: `Chance of red first is {moves:${m.red}/${m.total}}.`,
          },
          {
            id: 'pr-pred',
            label: 'Predict the second red branch',
            kind: 'predict-gate',
            math: `P(\\text{2nd Red} \\mid \\text{1st Red}) = ?`,
            reason: 'Keep the first red marble in your hand before picking again.',
            caption: 'One red marble stays out of the bag. Predict the second branch fraction.',
            predict: {
              prompt: 'With one red marble out, what is P(2nd Red)?',
              choices: [
                {
                  id: 'unchanged',
                  label: `${m.red}/${m.total} (same bag)`,
                  role: 'moves',
                  isCorrect: false,
                  feedback: 'The first red marble was not put back into the bag.',
                },
                {
                  id: 'both-drop',
                  label: `${remRed}/${remTotal} (red and total drop by 1)`,
                  role: 'proven',
                  isCorrect: true,
                  feedback: `Correct — ${remRed} red marbles remain out of ${remTotal} total.`,
                },
                {
                  id: 'top-only',
                  label: `${remRed}/${m.total} (only red drops)`,
                  role: 'given',
                  isCorrect: false,
                  feedback: 'Removing a marble also drops the total count in the bag.',
                },
              ],
            },
          },
          {
            id: 'pr2',
            label: 'Update the bag for the second pick',
            math: `P(\\text{2nd Red}) = \\frac{{proven:${remRed}}}{${remTotal}}`,
            reason: `One red is in your hand, leaving ${remRed} red out of ${remTotal} marbles.`,
            caption: `With one red gone, only {proven:${remRed} of ${remTotal}} remaining marbles are red.`,
          },
          {
            id: 'pr3',
            label: 'Multiply along the winning path',
            kind: 'answer',
            math: `\\frac{{moves:${m.red}}}{${m.total}} × \\frac{{proven:${remRed}}}{${remTotal}} = \\frac{${m.rawNoRepNum}}{${m.rawNoRepDen}} = \\frac{{proven:${m.noRepNum}}}{${m.noRepDen}}`,
            reason: `Simplify ${m.rawNoRepNum}/${m.rawNoRepDen} to get ${m.noRepNum}/${m.noRepDen}.`,
            caption: `Multiply along the path: ${m.red}/${m.total} × ${remRed}/${remTotal} = {proven:${m.noRepNum}/${m.noRepDen}}.`,
          },
        ],
      };
    },
    3,
  ),

  defineBoard(
    {
      id: 'ch15-replace-trap',
      chapter: 15,
      sectionCode: '15.2',
      kind: 'mistake',
      schoolTopicCodes: [],
      misconceptionIds: ['with-replacement'],
      ctaLabel: 'See why the denominator drops when a marble stays out',
    },
    v => {
      const m = ch15Model(v);
      const remRed = m.red - 1;
      const remTotal = m.total - 1;
      return {
        title: `Do not keep ${m.red}/${m.total} when the marble stays out`,
        sayBack: 'Without replacement, both the remaining red count and the total drop by 1.',
        renderDiagram(pose) {
          const i = pose.stepIndex;
          return drawProbTree({
            banner: i === 0
              ? `${m.red}/${m.total} × ${m.red}/${m.total} = ${m.withRepNum}/${m.withRepDen} (${m.pBothWithRep.toFixed(2)}) ASSUMES YOU PUT IT BACK`
              : `WITHOUT REPLACING: ${m.red}/${m.total} × ${remRed}/${remTotal} = ${m.noRepNum}/${m.noRepDen} (${m.pBothNoRep.toFixed(2)}) ✓`,
            nodes: [
              { id: 's', x: 64, y: 152, label: `Start ${m.total}`, w: 72, role: 'given' },
              { id: 'r1', x: 214, y: 152, label: i === 0 ? `Still ${m.total}?` : `Now ${remTotal} left`, w: 92, role: i === 0 ? 'moves' : 'proven', highlight: true },
              { id: 'rr', x: 368, y: 152, label: i === 0 ? `${m.withRepNum}/${m.withRepDen} ✗` : `${m.noRepNum}/${m.noRepDen} ✓`, w: 82, role: i === 0 ? 'moves' : 'proven', highlight: true },
            ],
            edges: [
              { from: 's', to: 'r1', label: `${m.red}/${m.total}`, role: 'given', highlight: true },
              { from: 'r1', to: 'rr', label: i === 0 ? `${m.red}/${m.total}?` : `${remRed}/${remTotal}`, role: i === 0 ? 'moves' : 'proven', highlight: true },
            ],
          }, pose);
        },
        steps: [
          {
            id: 'rt1',
            label: `Repeating ${m.red}/${m.total} assumes the first red jumped back in`,
            kind: 'mistake',
            math: `\\frac{${m.red}}{${m.total}} × \\frac{{moves:${m.red}}}{${m.total}} = \\frac{{moves:${m.withRepNum}}}{${m.withRepDen}} = ${m.pBothWithRep.toFixed(2)}`,
            reason: `You already took one red marble out—only ${remRed} reds and ${remTotal} marbles remain.`,
            caption: `Keeping ${m.red}/${m.total} gives {moves:${m.withRepNum}/${m.withRepDen}}, which only holds if you put the marble back.`,
          },
          {
            id: 'rt2',
            label: 'Drop both counts by 1',
            kind: 'answer',
            math: `\\frac{${m.red}}{${m.total}} × \\frac{{proven:${remRed}}}{${remTotal}} = \\frac{{proven:${m.noRepNum}}}{${m.noRepDen}} = ${m.pBothNoRep.toFixed(2)}`,
            reason: `${remRed} reds out of ${remTotal} remaining marbles gives the true probability ${m.noRepNum}/${m.noRepDen}.`,
            caption: `Updating to {proven:${remRed}/${remTotal}} gives the true chance {proven:${m.noRepNum}/${m.noRepDen}}.`,
          },
        ],
      };
    },
    3,
  ),

  defineBoard(
    {
      id: 'ch15-combos-perms',
      chapter: 15,
      sectionCode: '15.3',
      kind: 'example',
      schoolTopicCodes: [],
    },
    v => {
      const m = ch15Model(v);
      const n1 = m.nPlayers;
      const n2 = m.nPlayers - 1;
      return {
        title: `Pick 2 players from ${n1}: when does order matter?`,
        prompt: `Captain and Vice-Captain have {given:${m.perms} ordered pairs}; a plain pair of teammates has {proven:${m.combos} groups}.`,
        sayBack: 'When order does not matter, divide the ordered count by how many ways each group rearranges.',
        renderDiagram(pose) {
          const i = pose.stepIndex;
          return drawBarModel({
            banner: i === 0
              ? `ORDERED ROLES (CAPTAIN, VICE): ${n1} × ${n2} = ${m.perms}`
              : `UNORDERED PAIR: DIVIDE BY 2 → ${m.perms} ÷ 2 = ${m.combos}`,
            bars: [
              {
                label: `Ordered (${m.perms})`,
                segments: [
                  { weight: m.combos, label: `${m.combos} pairs (AB, AC…)`, role: 'given' },
                  { weight: m.combos, label: `${m.combos} flips (BA, CA…)`, role: 'moves', muted: i >= 1 },
                ],
              },
              {
                label: `Groups (${m.combos})`,
                scale: 0.5,
                segments: [
                  { weight: m.combos, label: i >= 1 ? `${m.combos} unique pairs` : '?', role: 'proven', animate: i >= 1, active: i >= 1 },
                ],
              },
            ],
          }, pose);
        },
        steps: [
          {
            id: 'cp1',
            label: 'Count ordered choices first',
            math: `{given:${n1}} × {given:${n2}} = {given:${m.perms}} \\text{ ordered pairs}`,
            reason: `${n1} choices for Captain, then ${n2} remaining choices for Vice-Captain.`,
            caption: `With distinct roles, ${n1} × ${n2} gives {given:${m.perms} ordered pairs}.`,
          },
          {
            id: 'cp2',
            label: 'Divide by 2 when AB and BA are the same team',
            kind: 'answer',
            math: `\\frac{{given:${m.perms}}}{{moves:2}} = {proven:${m.combos}} \\text{ teams}`,
            reason: `Every pair of teammates was listed twice (AB and BA), so halve ${m.perms}.`,
            caption: `Dividing by 2 removes repeats, leaving {proven:${m.combos} unordered teams}.`,
          },
        ],
      };
    },
    3,
  ),

  defineBoard(
    {
      id: 'ch15-pegboard',
      chapter: 15,
      sectionCode: '15.4',
      kind: 'example',
      schoolTopicCodes: [],
    },
    v => {
      const m = ch15PegboardModel(v);
      return {
        title: `Drop balls through ${m.rows} rows of pegs to slot ${m.slot}`,
        prompt: `With {given:${m.rows} rows} at 50% left or right, there are {given:${m.totalPaths} equal paths}. Find slot {moves:${m.slot}}’s share.`,
        sayBack: 'Slot k after n rows collects C(n, k) paths, piling most balls in the middle into a bell curve.',
        renderDiagram(pose) {
          const i = pose.stepIndex;
          return drawPegboardBell({
            banner: i === 0
              ? `${m.rows} PEG ROWS AT 50% → 2^${m.rows} = ${m.totalPaths} EQUALLY LIKELY PATHS`
              : (i === 1
                ? `PREDICT WHERE MOST BALLS LAND AFTER ${m.rows} ROWS`
                : `SLOT ${m.slot} COLLECTS ${m.slotPaths} OF ${m.totalPaths} PATHS = ${m.pNum}/${m.pDen} (${m.pct}%)`),
            pegRows: m.rows,
            counts: m.counts,
            labels: m.counts.map((_, idx) => String(idx)),
            highlightIndex: i >= 2 ? m.slot : -1,
            showCurve: i >= 2,
          }, pose);
        },
        steps: [
          {
            id: 'pg1',
            label: `Count all paths through ${m.rows} rows`,
            math: `2^{${m.rows}} = {given:${m.totalPaths}} \\text{ equally likely paths}`,
            reason: `Every row doubles the number of left-or-right paths, reaching ${m.totalPaths}.`,
            caption: `Across ${m.rows} peg rows, each ball follows one of {given:${m.totalPaths} equal paths}.`,
          },
          {
            id: 'pg-pred',
            label: 'Predict where balls pile up most',
            kind: 'predict-gate',
            math: `\\text{Edges: } ${m.edgePaths} \\text{ path}   \\text{ vs }   \\text{Middle slot } ${m.slot}: ?`,
            reason: 'Compare how many ways a ball can reach an edge versus the centre.',
            caption: 'Where do the balls pile up tallest at the bottom of the board?',
            predict: {
              prompt: `Where do most balls land after ${m.rows} rows of pegs?`,
              choices: [
                {
                  id: 'even',
                  label: 'Flat and even across every slot',
                  role: 'given',
                  isCorrect: false,
                  feedback: 'Only 1 path reaches each edge, while many zig-zag paths meet in the middle.',
                },
                {
                  id: 'middle',
                  label: `Piled in the middle (slot ${m.slot})`,
                  role: 'proven',
                  isCorrect: true,
                  feedback: `Right — slot ${m.slot} collects ${m.slotPaths} different zig-zag paths.`,
                },
                {
                  id: 'edges',
                  label: 'Mostly in the two outer slots',
                  role: 'moves',
                  isCorrect: false,
                  feedback: `Reaching an edge means turning the same way all ${m.rows} times—only 1 path.`,
                },
              ],
            },
          },
          {
            id: 'pg2',
            label: `Divide slot ${m.slot}’s paths by ${m.totalPaths}`,
            kind: 'answer',
            math: `P(\\text{slot } ${m.slot}) = \\frac{{moves:${m.slotPaths}}}{{given:${m.totalPaths}}} = \\frac{{proven:${m.pNum}}}{${m.pDen}} = {proven:${m.pct}\\%}`,
            reason: `Slot ${m.slot} has C(${m.rows}, ${m.slot}) = ${m.slotPaths} paths out of ${m.totalPaths}.`,
            caption: `Slot ${m.slot} collects ${m.slotPaths} of ${m.totalPaths} paths, giving {proven:${m.pNum}/${m.pDen} = ${m.pct}%}.`,
          },
        ],
      };
    },
    3,
  ),
];
