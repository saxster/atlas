// Chapter 20 worked-example & misconception micro-boards (Matrices).
import { drawVectorMatrix, fmtNum } from '@saxster/atlas/board_diagrams.js';
import { defineBoard } from './factory.js';
import {
  ch20Model,
  ch20BasisColumnsModel,
  ch20ComposeModel,
  ch20EigenModel,
} from '../models/vol5.js';

const fmtVec = ([x, y]) => `(${fmtNum(x)}, ${fmtNum(y)})`;
const fmtMat = M => `[[${fmtNum(M[0][0])}, ${fmtNum(M[0][1])}], [${fmtNum(M[1][0])}, ${fmtNum(M[1][1])}]]`;

export const CH20_BOARDS = [
  defineBoard(
    {
      id: 'ch20-basis-columns',
      chapter: 20,
      sectionCode: '20.1',
      kind: 'example',
      schoolTopicCodes: [],
    },
    v => {
      const m = ch20BasisColumnsModel(v);
      const scale = Math.min(36, Math.floor(126 / Math.max(m.sx, m.sy)));
      return {
        title: `Stretch the grid with matrix ${fmtMat(m.M)} on ${fmtVec(m.p)}`,
        prompt: `Read where {given:î = (1, 0)} and {moves:ĵ = (0, 1)} land in the columns, then map {proven:${fmtVec(m.p)}}.`,
        sayBack: 'A 2×2 matrix records where î and ĵ land in its columns, sending (x, y) to x(col 1) + y(col 2).',
        renderDiagram(pose) {
          const i = pose.stepIndex;
          const animPose = i >= 1 ? { ...pose, eased: 1 } : pose;
          const banner = i === 0
            ? `COLUMNS: î → ${fmtVec(m.col1)} AND ĵ → ${fmtVec(m.col2)}`
            : (i === 1
              ? `STRETCH x BY ${m.sx} AND y BY ${m.sy} ACROSS THE WHOLE GRID`
              : `${fmtVec(m.p)} → ${m.p[0]}${fmtVec(m.col1)} + ${m.p[1]}${fmtVec(m.col2)} = ${fmtVec(m.out)}`);
          return drawVectorMatrix({
            banner,
            ox: 118,
            oy: 214,
            scale,
            parallelogram: { i: m.col1, j: m.col2 },
            vectors: [
              { from: [0, 0], fromTo: [1, 0], to: m.col1, role: 'given', label: `col 1 ${fmtVec(m.col1)}`, dx: 6, dy: 18 },
              { from: [0, 0], fromTo: [0, 1], to: m.col2, role: 'moves', label: `col 2 ${fmtVec(m.col2)}`, dx: 10, dy: -6 },
            ],
          }, animPose);
        },
        steps: [
          {
            id: 'bc1',
            label: 'Read the two basis columns',
            math: `\\text{col } 1 = {given:${fmtVec(m.col1)}},   \\text{col } 2 = {moves:${fmtVec(m.col2)}}`,
            reason: `Every horizontal step stretches by ${m.sx}, and every vertical step stretches by ${m.sy}.`,
            caption: `The matrix sends î to {given:${fmtVec(m.col1)}} and ĵ to {moves:${fmtVec(m.col2)}}.`,
          },
          {
            id: 'bc2',
            label: `Combine ${m.p[0]} copies of col 1 and ${m.p[1]} copies of col 2`,
            math: `${m.p[0]} × {given:${fmtVec(m.col1)}} + ${m.p[1]} × {moves:${fmtVec(m.col2)}}`,
            reason: 'Any point (x, y) is x steps along î plus y steps along ĵ.',
            caption: `Take ${m.p[0]} copies of the first column and ${m.p[1]} copies of the second.`,
          },
          {
            id: 'bc3',
            label: 'Read the transformed coordinates',
            kind: 'answer',
            math: `(${m.sx}×${m.p[0]}, ${m.sy}×${m.p[1]}) = {proven:${fmtVec(m.out)}}`,
            reason: 'The matrix scales x and y independently without mixing them.',
            caption: `The point ${fmtVec(m.p)} lands at {proven:${fmtVec(m.out)}}.`,
          },
        ],
      };
    },
    3,
  ),

  defineBoard(
    {
      id: 'ch20-compose-matrices',
      chapter: 20,
      sectionCode: '20.2',
      kind: 'example',
      schoolTopicCodes: [],
    },
    v => {
      const m = ch20ComposeModel(v);
      const maxX = Math.max(m.bCol1[0], m.bCol2[0], m.abCol1[0], m.abCol2[0], 4);
      const maxY = Math.max(m.bCol1[1], m.bCol2[1], m.abCol1[1], m.abCol2[1], 3);
      const scale = Math.max(18, Math.min(34, Math.floor(240 / maxX), Math.floor(136 / maxY)));
      return {
        title: `Multiply A = ${fmtMat(m.A)} by B = ${fmtMat(m.B)}`,
        prompt: 'Apply {moves:A} to each column of {given:B} to find the single combined matrix {proven:AB}.',
        sayBack: 'Matrix multiplication applies the left matrix to each column of the right matrix, and order matters.',
        renderDiagram(pose) {
          const i = pose.stepIndex;
          const banner = i === 0
            ? `B MOVES GRID TO COLUMNS ${fmtVec(m.bCol1)} AND ${fmtVec(m.bCol2)}`
            : (i === 1
              ? `APPLY A TO COL 1: ${fmtVec(m.bCol1)} → ${fmtVec(m.abCol1)}`
              : `APPLY A TO COL 2: ${fmtVec(m.bCol2)} → ${fmtVec(m.abCol2)} → AB = ${fmtMat(m.AB)}`);
          return drawVectorMatrix({
            banner,
            ox: 82,
            oy: 214,
            scale,
            parallelogram: i === 2 ? { i: m.abCol1, j: m.abCol2 } : undefined,
            vectors: i === 0
              ? [
                  { from: [0, 0], to: m.bCol1, role: 'given', label: `B₁ ${fmtVec(m.bCol1)}`, dx: 8, dy: 14 },
                  { from: [0, 0], to: m.bCol2, role: 'stays', label: `B₂ ${fmtVec(m.bCol2)}`, dx: 10, dy: -8 },
                ]
              : (i === 1
                ? [
                    { from: [0, 0], fromTo: m.bCol1, to: m.abCol1, role: 'moves', label: `AB₁ ${fmtVec(m.abCol1)}`, dx: 8, dy: 14 },
                    { from: [0, 0], to: m.bCol2, role: 'stays', dashed: true, label: `B₂ ${fmtVec(m.bCol2)}`, dx: 10, dy: -8 },
                  ]
                : [
                    { from: [0, 0], to: m.abCol1, role: 'proven', label: `AB₁ ${fmtVec(m.abCol1)}`, dx: 8, dy: 14 },
                    { from: [0, 0], fromTo: m.bCol2, to: m.abCol2, role: 'proven', label: `AB₂ ${fmtVec(m.abCol2)}`, dx: -16, dy: -12 },
                  ]),
          }, pose);
        },
        steps: [
          {
            id: 'cm1',
            label: 'Read B’s two columns first (B acts first)',
            math: `B_1 = {given:${fmtVec(m.bCol1)}},   B_2 = {stays:${fmtVec(m.bCol2)}}`,
            reason: 'In AB, the right matrix B transforms the grid before A acts.',
            caption: `First B moves the basis arrows to {given:${fmtVec(m.bCol1)}} and {stays:${fmtVec(m.bCol2)}}.`,
          },
          {
            id: 'cm2',
            label: 'Apply A to B’s first column',
            math: `A B_1 = (${m.A[0][0]}×${m.bCol1[0]} + ${m.A[0][1]}×${m.bCol1[1]}, ${m.A[1][0]}×${m.bCol1[0]} + ${m.A[1][1]}×${m.bCol1[1]}) = {moves:${fmtVec(m.abCol1)}}`,
            reason: 'Multiply each row of A by B’s first column to form the new first column.',
            caption: `Matrix A sends B’s first column to {moves:${fmtVec(m.abCol1)}}.`,
          },
          {
            id: 'cm3',
            label: 'Apply A to B’s second column and assemble AB',
            kind: 'answer',
            math: `A B_2 = {proven:${fmtVec(m.abCol2)}} -> AB = {proven:${fmtMat(m.AB)}}`,
            reason: 'Place the two transformed columns side by side to write AB.',
            caption: `A sends B’s second column to {proven:${fmtVec(m.abCol2)}}, giving AB = {proven:${fmtMat(m.AB)}}.`,
          },
        ],
      };
    },
    3,
  ),

  defineBoard(
    {
      id: 'ch20-order-trap',
      chapter: 20,
      sectionCode: '20.2',
      kind: 'mistake',
      schoolTopicCodes: [],
    },
    v => {
      const m = ch20Model(v);
      const maxC = Math.max(Math.abs(m.p[0]), Math.abs(m.p[1]), 2);
      const scale = Math.min(34, Math.floor(82 / maxC));
      return {
        title: 'Why matrix order matters: Rotate then Flip ≠ Flip then Rotate',
        sayBack: 'Matrices are moves, and doing two moves in the opposite order can land in a different spot.',
        renderDiagram(pose) {
          const i = pose.stepIndex;
          const banner = i === 0
            ? `START AT ${fmtVec(m.p)}: DOES ROTATE-THEN-FLIP MATCH FLIP-THEN-ROTATE?`
            : (i === 1
              ? `ROTATE 90° THEN FLIP LANDS AT ${fmtVec(m.RthenF)}`
              : `FLIP THEN ROTATE 90° LANDS AT ${fmtVec(m.FthenR)} — OPPOSITE`);
          return drawVectorMatrix({
            banner,
            ox: 220,
            oy: 158,
            scale,
            vectors: [
              { from: [0, 0], to: m.p, role: 'given', label: `Start ${fmtVec(m.p)}`, dx: 10, dy: 14 },
              ...(i === 1
                ? [{ from: [0, 0], to: m.RthenF, role: 'moves', label: `R then F: ${fmtVec(m.RthenF)}`, dx: -64, dy: 16 }]
                : []),
              ...(i === 2
                ? [{ from: [0, 0], to: m.FthenR, role: 'proven', label: `F then R: ${fmtVec(m.FthenR)}`, dx: 8, dy: -16 }]
                : []),
            ],
          }, pose);
        },
        steps: [
          {
            id: 'mt_gate',
            kind: 'predict-gate',
            label: 'Predict whether swapping the two moves gives the same result',
            math: `F(R(${fmtVec(m.p)})) \\text{ vs } R(F(${fmtVec(m.p)}))`,
            reason: 'Track which quadrant the arrow enters after each turn and mirror flip.',
            caption: `Starting from ${fmtVec(m.p)}, does rotating 90° then flipping match flipping then rotating 90°?`,
            predict: {
              prompt: `For ${fmtVec(m.p)}, rotate 90° then flip across x gives ${fmtVec(m.RthenF)}. What does flip then rotate give?`,
              choices: [
                {
                  id: 'opp',
                  label: `Opposite spot: ${fmtVec(m.FthenR)}`,
                  role: 'proven',
                  isCorrect: true,
                  feedback: `Right. Flipping first sends it to ${fmtVec(m.flipP)}, then rotating 90° lands at ${fmtVec(m.FthenR)}.`,
                },
                {
                  id: 'same',
                  label: `Same spot: ${fmtVec(m.RthenF)}`,
                  role: 'moves',
                  isCorrect: false,
                  feedback: 'Matrix multiplication does not commute here; swapping order changes the quadrant.',
                },
                {
                  id: 'start',
                  label: `Back to start: ${fmtVec(m.p)}`,
                  role: 'stays',
                  isCorrect: false,
                  feedback: 'Flip and 90° turn do not undo each other, so the arrow lands elsewhere.',
                },
              ],
            },
          },
          {
            id: 'mt1',
            label: 'Rotate 90° first, then flip across x-axis',
            kind: 'mistake',
            math: `${fmtVec(m.p)} -> ${fmtVec(m.rotP)} -> ({moves:${fmtNum(m.RthenF[0])}}, {moves:${fmtNum(m.RthenF[1])}})`,
            reason: 'Turning first puts the arrow top-left; flipping sends it bottom-left.',
            caption: `Rotate then flip sends ${fmtVec(m.p)} to {moves:${fmtVec(m.RthenF)}}.`,
          },
          {
            id: 'mt2',
            label: 'Swap the order: flip first, then rotate 90°',
            kind: 'answer',
            math: `${fmtVec(m.p)} -> ${fmtVec(m.flipP)} -> ({proven:${fmtNum(m.FthenR[0])}}, {proven:${fmtNum(m.FthenR[1])}})`,
            reason: `Reversing the order lands at ${fmtVec(m.FthenR)}—the exact opposite quadrant.`,
            caption: `Flip then rotate lands at {proven:${fmtVec(m.FthenR)}}, proving AB ≠ BA.`,
          },
        ],
      };
    },
    3,
  ),

  defineBoard(
    {
      id: 'ch20-matrix-det',
      chapter: 20,
      sectionCode: '20.3',
      kind: 'example',
      schoolTopicCodes: [],
    },
    v => {
      const m = ch20Model(v);
      const col1 = [m.A[0][0], m.A[1][0]];
      const col2 = [m.A[0][1], m.A[1][1]];
      const scale = Math.min(38, Math.floor(126 / Math.max(col1[0] + col2[0], col1[1] + col2[1], 3)));
      return {
        title: `How matrix ${fmtMat(m.A)} stretches area by ${m.detA}`,
        prompt: 'Columns tell where {given:(1, 0)} and {moves:(0, 1)} land; the new parallelogram area is {proven:ad − bc}.',
        sayBack: 'A 2×2 matrix moves the two grid arrows to its columns, scaling every area by ad − bc.',
        renderDiagram(pose) {
          const i = pose.stepIndex;
          const animPose = i >= 1 ? { ...pose, eased: 1 } : pose;
          return drawVectorMatrix({
            banner: i === 0
              ? `COLUMNS MOVE (1,0) → ${fmtVec(col1)} AND (0,1) → ${fmtVec(col2)}`
              : `NEW PARALLELOGRAM AREA = ${m.A[0][0]}×${m.A[1][1]} − ${m.A[0][1]}×${m.A[1][0]} = ${m.detA}`,
            ox: 112,
            oy: 214,
            scale,
            parallelogram: { i: col1, j: col2 },
            vectors: [
              { from: [0, 0], fromTo: [1, 0], to: col1, role: 'given', label: fmtVec(col1), dy: 16 },
              { from: [0, 0], fromTo: [0, 1], to: col2, role: 'moves', label: fmtVec(col2), dx: -36, dy: -6 },
            ],
          }, animPose);
        },
        steps: [
          {
            id: 'm1',
            label: 'Read where each grid arrow lands',
            math: `{given:(1, 0) -> ${fmtVec(col1)}},   {moves:(0, 1) -> ${fmtVec(col2)}}`,
            reason: 'The first column is the new x-arrow; the second column is the new y-arrow.',
            caption: `The unit square stretches into a parallelogram with sides {given:${fmtVec(col1)}} and {moves:${fmtVec(col2)}}.`,
          },
          {
            id: 'm2',
            label: 'Compute the area scale ad − bc',
            kind: 'answer',
            math: `\\text{Area scale} = ${m.A[0][0]}×${m.A[1][1]} − ${m.A[0][1]}×${m.A[1][0]} = {proven:${m.detA}}`,
            reason: `Every shape’s area grows ${m.detA} times bigger under this matrix.`,
            caption: `Every unit square stretches to area {proven:${m.detA}}.`,
          },
        ],
      };
    },
    3,
  ),

  defineBoard(
    {
      id: 'ch20-eigenvalues',
      chapter: 20,
      sectionCode: '20.4',
      kind: 'example',
      schoolTopicCodes: [],
    },
    v => {
      const m = ch20EigenModel(v);
      const maxC = Math.max(Math.abs(m.Aw[0]), Math.abs(m.Av[0]), 3);
      const scale = Math.min(30, Math.floor(86 / maxC));
      return {
        title: `Find the eigenvalue of ${fmtMat(m.A)} along v = ${fmtVec(m.vec)}`,
        prompt: `Multiply {given:A} by {moves:v = ${fmtVec(m.vec)}} and check whether Av stays on the same line.`,
        sayBack: 'An eigenvector v stays on its own line when multiplied by A (Av = λv), and λ is its eigenvalue.',
        renderDiagram(pose) {
          const i = pose.stepIndex;
          const banner = i === 0
            ? `MULTIPLY A = ${fmtMat(m.A)} BY v = ${fmtVec(m.vec)}`
            : (i === 1
              ? `Av = ${fmtVec(m.Av)} = λ × ${fmtVec(m.vec)} — PREDICT λ`
              : (i === 2
                ? `v STAYS ON ITS OWN LINE: Av = ${fmtNum(m.lambda1)} × v`
                : `EIGEN-LINES: λ₁ = ${fmtNum(m.lambda1)} ALONG (1,−1), λ₂ = ${fmtNum(m.lambda2)} ALONG (1,1)`));
          return drawVectorMatrix({
            banner,
            ox: 204,
            oy: 164,
            scale,
            eigenAxes: [
              { dir: m.vec, role: 'proven', label: i >= 2 ? `λ=${fmtNum(m.lambda1)}` : 'line v' },
              { dir: m.w, role: 'stays', label: i >= 3 ? `λ=${fmtNum(m.lambda2)}` : 'line w' },
            ],
            vectors: [
              { from: [0, 0], to: m.vec, role: 'given', label: `v ${fmtVec(m.vec)}`, dx: 12, dy: 14 },
              ...(i >= 2 ? [{ from: [0, 0], fromTo: m.vec, to: m.Av, role: 'proven', label: `Av ${fmtVec(m.Av)}`, dx: -16, dy: -14 }] : []),
              ...(i >= 3 ? [{ from: [0, 0], fromTo: m.w, to: m.Aw, role: 'stays', label: `Aw ${fmtVec(m.Aw)}`, dx: 10, dy: -6 }] : []),
            ],
          }, pose);
        },
        steps: [
          {
            id: 'eg1',
            label: `Multiply A by v = ${fmtVec(m.vec)}`,
            math: `Av = (${m.a} − ${m.b}, ${m.b} − ${m.a}) = {moves:${fmtVec(m.Av)}}`,
            reason: 'Take row 1 dot v for the new x, and row 2 dot v for the new y.',
            caption: `Multiplying A by v = ${fmtVec(m.vec)} produces {moves:Av = ${fmtVec(m.Av)}}.`,
          },
          {
            id: 'eg_gate',
            kind: 'predict-gate',
            label: 'Predict the eigenvalue λ in Av = λv',
            math: `${fmtVec(m.Av)} = λ × ${fmtVec(m.vec)} -> λ = ?`,
            reason: 'Compare each component of Av with the matching component of v.',
            caption: `Since Av = ${fmtVec(m.Av)} and v = ${fmtVec(m.vec)}, what stretch factor λ matches Av = λv?`,
            predict: {
              prompt: `If v = ${fmtVec(m.vec)} and Av = ${fmtVec(m.Av)}, what is the eigenvalue λ?`,
              choices: [
                {
                  id: 'l1',
                  label: `λ = ${fmtNum(m.lambda1)}`,
                  role: 'proven',
                  isCorrect: true,
                  feedback: `Right. Multiplying ${fmtVec(m.vec)} by ${fmtNum(m.lambda1)} gives ${fmtVec(m.Av)} on the exact same line.`,
                },
                {
                  id: 'l2',
                  label: `λ = ${fmtNum(m.lambda2)}`,
                  role: 'stays',
                  isCorrect: false,
                  feedback: `${fmtNum(m.lambda2)} is the stretch factor along (1, 1), not along ${fmtVec(m.vec)}.`,
                },
                {
                  id: 'zero',
                  label: 'λ = 0',
                  role: 'moves',
                  isCorrect: false,
                  feedback: 'An eigenvalue of 0 would crush v to (0, 0).',
                },
              ],
            },
          },
          {
            id: 'eg2',
            label: 'Confirm v stays on its own line',
            math: `Av = {proven:${fmtNum(m.lambda1)}} × {given:${fmtVec(m.vec)}}`,
            reason: 'Because Av is a scalar multiple of v, the matrix does not rotate v off its line.',
            caption: `Arrow v stays on its own line with stretch factor {proven:λ = ${fmtNum(m.lambda1)}}.`,
          },
          {
            id: 'eg3',
            label: 'Spot both eigen-lines of A',
            kind: 'answer',
            math: `v = (1, −1): {proven:λ = ${fmtNum(m.lambda1)}},   w = (1, 1): {stays:λ = ${fmtNum(m.lambda2)}}`,
            reason: `Along w = (1, 1), Aw = ${fmtVec(m.Aw)} = ${fmtNum(m.lambda2)}w, giving the second fixed direction.`,
            caption: `Eigenvector (1, −1) has {proven:λ = ${fmtNum(m.lambda1)}}, and (1, 1) has {stays:λ = ${fmtNum(m.lambda2)}}.`,
          },
        ],
      };
    },
    3,
  ),
];
