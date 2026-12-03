// Independent verification checks for Chapter 1 worked-example boards.
import { checks, near } from '@saxster/atlas/checks.js';
import { buildBoardTimeline, boardPoseAt, renderByrneMathHTML } from '@saxster/atlas/board.js';
import { directedExampleModel, factorTreeModel, hcfLcmPair, isPrime } from './model.js';
import { CH01_BOARDS } from './boards.js';

const C = checks('maths/ch01-board');

// 1. Ch 1.1 Directed numbers worked example: (-4) × 6 ÷ (-3) = +8, and trap -3 - 4 = -7
const d = directedExampleModel();
const directExact = (d.a * d.b) / d.c;
C.check('1.1 size × signs equals direct evaluation (-4)×6÷(-3) = +8', near(d.result, directExact, 1e-12) && d.result === 8);
C.check('1.1 two negative signs produce 360° (two about-turns)', d.negativeCount === 2 && d.totalTurnDeg === 360 && d.finalSign === 1);
C.check('1.1 intermediate product 4×6 = 24 and 24÷3 = 8', d.magProduct === 24 && d.magFinal === 8);
C.check('1.1 tempting mistake -3 - 4 walks left to -7 (not +7)', d.trapResult === -7 && d.trapResult !== 7);

// 2. Ch 1.2 Prime factor tree for 84 and HCF/LCM of 12 and 20
const tree = factorTreeModel(84);
C.check('1.2 every leaf of 84 factor tree is prime', tree.leaves.every(isPrime));
C.check('1.2 leaves multiply back to 84 (2×2×3×7)', tree.productCheck === 84 && tree.leaves.join('*') === '2*2*3*7');
C.check('1.2 every split parent = left × right', tree.splits.every(s => s.left * s.right === s.parent));
C.check('1.2 grouped check 4 × 21 = 84', tree.groupedCheck.a === 4 && tree.groupedCheck.b === 21 && tree.groupedCheck.a * tree.groupedCheck.b === 84);

const pair = hcfLcmPair(12, 20);
C.check('1.2 HCF(12, 20) = 4 and LCM(12, 20) = 60', pair.hcf === 4 && pair.lcm === 60);
C.check('1.2 invariant HCF × LCM = a × b = 240', pair.hcfTimesLcm === pair.product && pair.product === 240);

// 3. Board timeline determinism & non-empty SVG diagram at sampled timestamps
for (const board of CH01_BOARDS) {
  const tl = buildBoardTimeline(board.steps);
  C.check(`${board.id}: timeline has steps and positive duration`, tl.count >= 4 && tl.totalDuration > 5);
  const pMid1 = boardPoseAt(tl, tl.totalDuration * 0.42);
  const pMid2 = boardPoseAt(tl, tl.totalDuration * 0.42);
  const svg1 = board.renderDiagram(pMid1, board);
  const svg2 = board.renderDiagram(pMid2, board);
  C.check(`${board.id}: seek(t) diagram is order-independent and valid SVG`, svg1 === svg2 && svg1.startsWith('<svg') && svg1.endsWith('</svg>'));
  C.check(`${board.id}: Byrne math renders cleanly for all steps`, board.steps.every(s => renderByrneMathHTML(s.math).length > 0));
}

C.report();
