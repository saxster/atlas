// Chapter 5 Byrne worked-example & misconception micro-boards (Equations, Formulas & Inequalities).
import {
  drawBalanceScale,
  drawNumberLine,
  drawProbTree,
  drawShapeGeometry,
} from '@saxster/atlas/board_diagrams.js';
import { defineBoard } from './factory.js';
import {
  ch05Model,
  ch05ThinkNumberModel,
  ch05BracketsEqModel,
  ch05FormulaRuleModel,
  ch05ChangeSubjectModel,
  ch05RearrangeTrapModel,
} from '../models/vol2.js';

const sNum = n => (n < 0 ? `−${Math.abs(n)}` : String(n));

export const CH05_BOARDS = [
  // 5.1 Think of a number
  defineBoard({
    id: 'ch05-think-number',
    chapter: 5,
    sectionCode: '5.1',
    kind: 'example',
    schoolTopicCodes: [],
  }, v => {
    const M = ch05ThinkNumberModel(v);
    return {
      title: `Work backwards to solve n ÷ ${M.div} − ${M.sub} = ${M.target}`,
      prompt: `Undo the last step ({moves:− ${M.sub}}) first, then undo ({given:÷ ${M.div}}) to recover {proven:n}.`,
      sayBack: 'Undo each step with its inverse operation, starting from the last step.',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        const nodes = [
          { id: 'n', x: 64, y: 112, w: 66, label: i >= 2 ? `n = ${M.n}` : 'n = ?', role: i >= 2 ? 'proven' : 'given', highlight: i >= 2 },
          { id: 'mid', x: 220, y: 112, w: 72, label: i >= 1 ? `${M.afterAdd}` : `n ÷ ${M.div}`, role: i >= 1 ? 'stays' : 'given', highlight: i === 1 },
          { id: 'end', x: 376, y: 112, w: 66, label: `${M.target}`, role: 'moves', highlight: i === 0 },
          ...(i >= 1 ? [
            { id: 'rEnd', x: 376, y: 204, w: 66, label: `${M.target}`, role: 'moves' },
            { id: 'rMid', x: 220, y: 204, w: 72, label: `${M.afterAdd}`, role: 'stays', highlight: i === 1 },
          ] : []),
          ...(i >= 2 ? [
            { id: 'rStart', x: 64, y: 204, w: 66, label: `${M.n}`, role: 'proven', highlight: true },
          ] : []),
        ];
        const edges = [
          { from: 'n', to: 'mid', label: `÷ ${M.div}`, role: 'given' },
          { from: 'mid', to: 'end', label: `− ${M.sub}`, role: 'moves' },
          ...(i >= 1 ? [{ from: 'rEnd', to: 'rMid', label: `+ ${M.sub}`, role: 'stays', highlight: i === 1, animate: i === 1, dy: 18 }] : []),
          ...(i >= 2 ? [{ from: 'rMid', to: 'rStart', label: `× ${M.div}`, role: 'proven', highlight: true, animate: true, dy: 18 }] : []),
        ];
        return drawProbTree({
          banner: i === 0
            ? `FORWARD CHAIN: n → ÷ ${M.div} → − ${M.sub} → ${M.target}`
            : (i === 1 ? `UNDO LAST STEP FIRST: ${M.target} + ${M.sub} = ${M.afterAdd}` : `UNDO DIVIDE: ${M.afterAdd} × ${M.div} = ${M.n}`),
          nodes,
          edges,
        }, pose);
      },
      steps: [
        {
          id: 'tn1',
          label: 'Trace the forward steps',
          math: `{given:n} \\xrightarrow{÷ ${M.div}} \\frac{n}{${M.div}} \\xrightarrow{{moves:− ${M.sub}}} {moves:${M.target}}`,
          reason: `The puzzle divides n by ${M.div} first, then subtracts ${M.sub} to land on ${M.target}.`,
          caption: `Forward order: divide by {given:${M.div}}, then subtract {moves:${M.sub}} to get ${M.target}.`,
        },
        {
          id: 'tn2',
          label: `Undo − ${M.sub} first`,
          math: `{moves:${M.target}} + {stays:${M.sub}} = {stays:${M.afterAdd}}`,
          reason: `Adding ${M.sub} is the opposite of subtracting ${M.sub}.`,
          caption: `Reverse the last step first: ${M.target} + ${M.sub} = {stays:${M.afterAdd}}.`,
        },
        {
          id: 'tn3',
          label: `Undo ÷ ${M.div} and check`,
          kind: 'answer',
          math: `{stays:${M.afterAdd}} × {given:${M.div}} = {proven:${M.n}}   (\\text{check: } ${M.n} ÷ ${M.div} − ${M.sub} = ${M.target})`,
          reason: `Multiplying by ${M.div} undoes dividing by ${M.div}. Check: ${M.n} ÷ ${M.div} − ${M.sub} = ${M.target}.`,
          caption: `Now multiply by ${M.div} to find {proven:n = ${M.n}}.`,
        },
      ],
    };
  }, 3),

  // 5.2 Balance scale (PRESERVED ID, parameterized 3 variants)
  defineBoard({
    id: 'ch05-balance',
    chapter: 5,
    sectionCode: '5.2',
    kind: 'example',
    schoolTopicCodes: ['7.3'],
  }, v => {
    const M = ch05Model(v);
    const xBlocks = M.coeff <= 3
      ? Array.from({ length: M.coeff }, () => ({ label: 'x', role: 'given' }))
      : [{ label: '2x', role: 'given' }, { label: '2x', role: 'given' }];
    return {
      title: `Solve ${M.coeff}x + ${M.add} = ${M.rhs} on a balance`,
      prompt: 'Keep the beam level by doing the exact same move to both pans.',
      sayBack: 'Whatever you take from one pan, take from the other so the equals sign stays true.',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        if (i === 0) {
          return drawBalanceScale({
            banner: `STEP 1 · REMOVE ${M.add} FROM BOTH PANS`,
            leftItems: [...xBlocks, { label: String(M.add), role: 'moves', removing: true }],
            rightItems: [{ label: String(M.afterSub), role: 'proven' }, { label: String(M.add), role: 'moves', removing: true }],
            leftLabel: `${M.coeff}x + ${M.add} − ${M.add}`,
            rightLabel: `${M.rhs} − ${M.add} = ${M.afterSub}`,
            tilt: 0,
          }, pose);
        }
        return drawBalanceScale({
          banner: `STEP 2 · SPLIT BOTH PANS INTO ${M.coeff} EQUAL GROUPS → x = ${M.sol}`,
          leftItems: [{ label: 'x', role: 'given' }],
          rightItems: [{ label: String(M.sol), role: 'proven' }],
          leftLabel: 'x',
          rightLabel: `${M.sol}`,
          tilt: 0,
        }, pose);
      },
      steps: [
        {
          id: 'bal1',
          label: `Subtract ${M.add} from both pans`,
          math: `{given:${M.coeff}x} + {moves:${M.add} − ${M.add}} = ${M.rhs} − {moves:${M.add}}  ->  {given:${M.coeff}x} = {proven:${M.afterSub}}`,
          reason: `Removing ${M.add} from both sides keeps the balance level.`,
          caption: `Take {moves:${M.add}} off both pans: {given:${M.coeff}x = ${M.afterSub}}.`,
        },
        {
          id: 'bal2',
          label: `Divide both sides by ${M.coeff}`,
          kind: 'answer',
          math: `\\frac{{given:${M.coeff}x}}{${M.coeff}} = \\frac{${M.afterSub}}{${M.coeff}}  ->  {given:x} = {proven:${M.sol}}`,
          reason: `Check back: ${M.coeff} × ${M.sol} + ${M.add} = ${M.rhs}.`,
          caption: `Split into ${M.coeff} equal groups: {proven:x = ${M.sol}}. Check: ${M.coeff}(${M.sol}) + ${M.add} = ${M.rhs}.`,
        },
      ],
    };
  }, 3),

  // 5.3 Brackets and fractions
  defineBoard({
    id: 'ch05-brackets-eq',
    chapter: 5,
    sectionCode: '5.3',
    kind: 'example',
    schoolTopicCodes: [],
  }, v => {
    const M = ch05BracketsEqModel(v);
    return {
      title: `Solve ${M.k1}(${M.a1}x − ${M.b1}) = ${M.k2}(x + ${M.b2})`,
      prompt: 'Expand both brackets first, then collect the {given:x terms} on one pan and the {stays:numbers} on the other.',
      sayBack: 'Clear the brackets and fractions first, then do the same to both sides as before.',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        if (i === 0) {
          return drawBalanceScale({
            banner: `EXPAND BOTH SIDES: ${M.lhsX}x − ${M.lhsC} = ${M.rhsX}x + ${M.rhsC}`,
            leftItems: [{ label: `${M.lhsX}x`, role: 'given' }, { label: `−${M.lhsC}`, role: 'moves' }],
            rightItems: [{ label: `${M.rhsX}x`, role: 'given' }, { label: `+${M.rhsC}`, role: 'stays' }],
            leftLabel: `${M.lhsX}x − ${M.lhsC}`,
            rightLabel: `${M.rhsX}x + ${M.rhsC}`,
            tilt: 0,
          }, pose);
        }
        if (i === 1) {
          return drawBalanceScale({
            banner: `SUBTRACT ${M.rhsX}x FROM BOTH PANS → ${M.diffX}x − ${M.lhsC} = ${M.rhsC}`,
            leftItems: [{ label: `${M.diffX}x`, role: 'given' }, { label: `${M.rhsX}x`, role: 'moves', removing: true }, { label: `−${M.lhsC}`, role: 'stays' }],
            rightItems: [{ label: `${M.rhsX}x`, role: 'moves', removing: true }, { label: `${M.rhsC}`, role: 'stays' }],
            leftLabel: `${M.diffX}x − ${M.lhsC}`,
            rightLabel: `${M.rhsC}`,
            tilt: 0,
          }, pose);
        }
        return drawBalanceScale({
          banner: `ADD ${M.lhsC}, THEN DIVIDE BY ${M.diffX} → x = ${M.sol} (CHECK: ${M.checkVal} = ${M.checkVal})`,
          leftItems: [{ label: 'x', role: 'given' }],
          rightItems: [{ label: String(M.sol), role: 'proven' }],
          leftLabel: `${M.diffX}x = ${M.sumC}`,
          rightLabel: `x = ${M.sol}`,
          tilt: 0,
        }, pose);
      },
      steps: [
        {
          id: 'be1',
          label: 'Expand brackets on both sides',
          math: `{given:${M.lhsX}x} − {moves:${M.lhsC}} = {given:${M.rhsX}x} + {stays:${M.rhsC}}`,
          reason: `Multiply out both sides: ${M.k1}(${M.a1}x − ${M.b1}) = ${M.lhsX}x − ${M.lhsC} and ${M.k2}(x + ${M.b2}) = ${M.rhsX}x + ${M.rhsC}.`,
          caption: `Clear both brackets to get {given:${M.lhsX}x} − ${M.lhsC} = {given:${M.rhsX}x} + ${M.rhsC}.`,
        },
        {
          id: 'be2',
          label: `Subtract ${M.rhsX}x from both sides`,
          math: `{given:${M.diffX}x} − {moves:${M.lhsC}} = {stays:${M.rhsC}}`,
          reason: `Taking ${M.rhsX}x from both pans leaves all the x terms on the left.`,
          caption: `Remove {moves:${M.rhsX}x} from both sides: {given:${M.diffX}x} − ${M.lhsC} = ${M.rhsC}.`,
        },
        {
          id: 'be3',
          label: `Add ${M.lhsC} and divide by ${M.diffX}`,
          kind: 'answer',
          math: `{given:${M.diffX}x} = {proven:${M.sumC}}  ->  {proven:x = ${M.sol}}`,
          reason: `Check both sides: ${M.k1} × ${M.lhsInside} = ${M.checkVal}, and ${M.k2} × ${M.rhsInside} = ${M.checkVal}.`,
          caption: `Add ${M.lhsC} to get ${M.diffX}x = ${M.sumC}, so {proven:x = ${M.sol}}.`,
        },
      ],
    };
  }, 3),

  // 5.4 A rule with a name (P = 2(L + w))
  defineBoard({
    id: 'ch05-formula-rule',
    chapter: 5,
    sectionCode: '5.4',
    kind: 'example',
    schoolTopicCodes: [],
  }, v => {
    const M = ch05FormulaRuleModel(v);
    return {
      title: `Use P = 2(L + w) for a ${M.L} cm by ${M.w} cm rectangle`,
      prompt: `Substitute {given:L = ${M.L}} and {moves:w = ${M.w}} into the perimeter formula.`,
      sayBack: 'A formula links named quantities, and you use it by substituting the ones you know.',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        return drawShapeGeometry({
          banner: i === 0
            ? `HALFWAY AROUND: L + w = ${M.L} + ${M.w} = ${M.semi} cm`
            : `FULL PERIMETER: P = 2(${M.semi}) = ${M.P} cm = ${M.twoL} + ${M.twoW}`,
          polygons: [{ points: [[110, 92], [330, 92], [330, 206], [110, 206]], role: 'given', fillOpacity: 0.1 }],
          lines: [
            { x1: 110, y1: 92, x2: 330, y2: 92, role: 'given', width: 3 },
            { x1: 330, y1: 92, x2: 330, y2: 206, role: 'moves', width: 3 },
            ...(i >= 1 ? [
              { x1: 330, y1: 206, x2: 110, y2: 206, role: 'proven', width: 3, animate: true },
              { x1: 110, y1: 206, x2: 110, y2: 92, role: 'proven', width: 3, animate: true },
            ] : []),
          ],
          labels: [
            { x: 220, y: 82, text: `L = ${M.L} cm`, role: 'given' },
            { x: 374, y: 154, text: `w = ${M.w} cm`, role: 'moves' },
            ...(i >= 1 ? [
              { x: 220, y: 226, text: `L = ${M.L} cm`, role: 'proven' },
              { x: 66, y: 154, text: `w = ${M.w} cm`, role: 'proven' },
            ] : []),
            { x: 220, y: 154, text: i === 0 ? `L + w = ${M.semi}` : `P = ${M.P} cm`, role: i === 0 ? 'stays' : 'proven', size: 15 },
          ],
        }, pose);
      },
      steps: [
        {
          id: 'fr1',
          label: 'Add one length and one width',
          math: `{given:L} + {moves:w} = {given:${M.L}} + {moves:${M.w}} = {stays:${M.semi}\\text{ cm}}`,
          reason: 'One length plus one width takes you halfway around the rectangle.',
          caption: `Substitute L = ${M.L} and w = ${M.w}: halfway around is {stays:${M.semi} cm}.`,
        },
        {
          id: 'fr2',
          label: 'Double for the full perimeter',
          kind: 'answer',
          math: `P = 2({stays:${M.semi}}) = {proven:${M.P}\\text{ cm}}   (\\text{same as } 2L + 2w = ${M.twoL} + ${M.twoW})`,
          reason: `The expanded formula 2L + 2w gives ${M.twoL} + ${M.twoW} = ${M.P} cm too.`,
          caption: `Doubling ${M.semi} cm gives {proven:P = ${M.P} cm}, matching 2L + 2w.`,
        },
      ],
    };
  }, 3),

  // 5.5 Turning a formula round (v = u + at -> make t the subject)
  defineBoard({
    id: 'ch05-change-subject',
    chapter: 5,
    sectionCode: '5.5',
    kind: 'example',
    schoolTopicCodes: [],
  }, v => {
    const M = ch05ChangeSubjectModel(v);
    return {
      title: `Make t the subject of v = u + at (check at u = ${M.u}, a = ${M.a})`,
      prompt: 'Undo {moves:+ u} first, then undo {stays:× a} on both sides of the equals sign.',
      sayBack: 'To change the subject, undo what was done to the letter, in reverse order, on both sides.',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        if (i === 0) {
          return drawBalanceScale({
            banner: 'STEP 1 · SUBTRACT u FROM BOTH SIDES',
            leftItems: [{ label: 'v', role: 'given' }],
            rightItems: [{ label: 'at', role: 'stays' }, { label: 'u', role: 'moves', removing: true }],
            leftLabel: 'v − u',
            rightLabel: 'at',
            tilt: 0,
          }, pose);
        }
        return drawBalanceScale({
          banner: `STEP 2 · DIVIDE BY a → t = (v − u)/a (CHECK: (${M.vVal} − ${M.u})/${M.a} = ${M.checkT})`,
          leftItems: [{ label: 'v−u', role: 'given' }, { label: '÷a', role: 'stays' }],
          rightItems: [{ label: 't', role: 'proven' }],
          leftLabel: '(v − u) / a',
          rightLabel: `t (check = ${M.checkT})`,
          tilt: 0,
        }, pose);
      },
      steps: [
        {
          id: 'cs1',
          label: 'Subtract u from both sides',
          math: '{given:v} − {moves:u} = {stays:at}',
          reason: 'To isolate t, undo the last operation done to it, which is adding u.',
          caption: 'Take {moves:u} away from both sides to get {given:v − u} = {stays:at}.',
        },
        {
          id: 'cs2',
          label: 'Divide both sides by a',
          math: '\\frac{{given:v − u}}{{stays:a}} = {proven:t}',
          reason: 'Dividing both sides by a undoes multiplying t by a.',
          caption: 'Divide both sides by {stays:a} to leave {proven:t} on its own.',
        },
        {
          id: 'cs3',
          label: `Check with u = ${M.u}, a = ${M.a}, t = ${M.t}`,
          kind: 'answer',
          math: `{proven:t} = \\frac{v − u}{a}   (\\text{at } v = ${M.vVal}: \\frac{${M.vVal} − ${M.u}}{${M.a}} = \\frac{${M.diff}}{${M.a}} = {proven:${M.checkT}})`,
          reason: `In v = u + at, v = ${M.u} + ${M.a} × ${M.t} = ${M.vVal}, and (${M.vVal} − ${M.u}) ÷ ${M.a} returns ${M.checkT}.`,
          caption: `Number check confirms {proven:t = (v − u) / a} gives ${M.checkT}.`,
        },
      ],
    };
  }, 3),

  // 5.6 Inequality example (PRESERVED ID, parameterized 3 variants)
  defineBoard({
    id: 'ch05-inequality-ex',
    chapter: 5,
    sectionCode: '5.6',
    kind: 'example',
    schoolTopicCodes: [],
  }, v => {
    const M = ch05Model(v);
    const sc = sNum(M.ineqCoeff);
    const sb = sNum(M.ineqBound);
    return {
      title: `Solve ${sc}x + ${M.ineqAdd} < ${M.ineqRhs} on the number line`,
      prompt: `Subtract {given:${M.ineqAdd}} first, then divide by {moves:${sc}} and flip the sign.`,
      sayBack: 'Solve an inequality like an equation, flipping the sign whenever you multiply or divide by a negative.',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        return drawNumberLine({
          banner: i === 0
            ? `SUBTRACT ${M.ineqAdd} FROM BOTH SIDES → ${sc}x < ${M.ineqAfterSub}`
            : `DIVIDE BY ${sc} AND FLIP → x > ${sb}`,
          min: -6,
          max: 6,
          ticks: [-6, M.ineqBound, 0, 3, 6],
          highlightTicks: [M.ineqBound, 0],
          provenTick: 0,
          ray: i >= 1 ? { from: M.ineqBound, dir: 1, closed: false, role: 'proven' } : null,
          points: i >= 1
            ? [{ at: 0, role: 'proven', label: '0 works' }]
            : [{ at: M.ineqBound, role: 'stays', label: `Boundary ${sb}` }],
        }, pose);
      },
      steps: [
        {
          id: 'ie1',
          label: `Subtract ${M.ineqAdd} from both sides`,
          math: `{moves:${sc}}x + {given:${M.ineqAdd}} − {given:${M.ineqAdd}} < ${M.ineqRhs} − {given:${M.ineqAdd}}  ->  {moves:${sc}}x < ${M.ineqAfterSub}`,
          reason: 'Adding or subtracting keeps the inequality direction unchanged.',
          caption: `Subtract {given:${M.ineqAdd}} from both sides to reach {moves:${sc}x < ${M.ineqAfterSub}}.`,
        },
        {
          id: 'ie2',
          label: `Divide by ${sc} and flip the sign`,
          kind: 'answer',
          math: `x {proven:>} \\frac{${M.ineqAfterSub}}{{moves:${sc}}}  ->  {proven:x > ${sb}}`,
          reason: `Dividing by a negative mirrors the number line. Test x = 0: ${M.ineqAdd} < ${M.ineqRhs} holds.`,
          caption: `Flip the sign to {proven:x > ${sb}} with an open circle at ${sb}.`,
        },
      ],
    };
  }, 3),

  // 5.2 Mistake micro-board: moving across without reversing sign
  defineBoard({
    id: 'ch05-rearrange-sign-trap',
    chapter: 5,
    sectionCode: '5.2',
    kind: 'mistake',
    schoolTopicCodes: [],
    misconceptionIds: ['rearranged-sign'],
    ctaLabel: 'See why moving across does the opposite',
  }, v => {
    const M = ch05RearrangeTrapModel(v);
    return {
      title: `Why x + ${M.add} = ${M.rhs} gives x = ${M.sol}, not ${M.wrongSol}`,
      sayBack: 'To remove an added number from one pan, subtract it from both pans.',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        if (i === 0) {
          return drawBalanceScale({
            banner: `ADDING +${M.add} ON THE RIGHT TIPS THE BEAM: ${M.wrongSol} + ${M.add} = ${M.wrongCheck} ≠ ${M.rhs}`,
            leftItems: [{ label: 'x', role: 'given' }],
            rightItems: [{ label: String(M.rhs), role: 'stays' }, { label: `+${M.add}`, role: 'moves' }],
            leftLabel: `x = ${M.wrongSol}?`,
            rightLabel: `${M.rhs} + ${M.add} = ${M.wrongSol}`,
            fromTilt: 0,
            tilt: 12,
          }, pose);
        }
        return drawBalanceScale({
          banner: `SUBTRACT ${M.add} FROM BOTH PANS → x = ${M.sol} (CHECK: ${M.sol} + ${M.add} = ${M.rhs})`,
          leftItems: [{ label: 'x', role: 'given' }, { label: String(M.add), role: 'moves', removing: true }],
          rightItems: [{ label: String(M.sol), role: 'proven' }, { label: String(M.add), role: 'moves', removing: true }],
          leftLabel: 'x',
          rightLabel: `${M.rhs} − ${M.add} = ${M.sol}`,
          fromTilt: 12,
          tilt: 0,
        }, pose);
      },
      steps: [
        {
          id: 'rs1',
          label: `Adding ${M.add} to the right breaks the balance`,
          kind: 'mistake',
          math: `x = ${M.rhs} + {moves:${M.add}} = {moves:${M.wrongSol}}   (\\text{check: } ${M.wrongSol} + ${M.add} = {moves:${M.wrongCheck}} \\not= ${M.rhs})`,
          reason: `You took ${M.add} off the left pan but added ${M.add} to the right pan.`,
          caption: `Adding ${M.add} gives x = {moves:${M.wrongSol}}, which fails because ${M.wrongSol} + ${M.add} = ${M.wrongCheck}.`,
        },
        {
          id: 'rs2',
          label: `Subtract ${M.add} from both pans`,
          kind: 'answer',
          math: `x + ${M.add} − {moves:${M.add}} = ${M.rhs} − {moves:${M.add}}  ->  {proven:x = ${M.sol}}`,
          reason: `Doing the opposite operation removes +${M.add}. Check: ${M.sol} + ${M.add} = ${M.rhs}.`,
          caption: `Subtract {moves:${M.add}} from both sides to reach {proven:x = ${M.sol}}.`,
        },
      ],
    };
  }, 3),

  // 5.6 Mistake micro-board: inequality flip (PRESERVED ID, with predict-gate)
  defineBoard({
    id: 'ch05-inequality-flip',
    chapter: 5,
    sectionCode: '5.6',
    kind: 'mistake',
    schoolTopicCodes: [],
    misconceptionIds: ['inequality-not-flipped'],
    ctaLabel: 'See why −2x < 6 flips to x > −3',
  }, v => {
    const M = ch05Model(v);
    const sc = sNum(M.ineqCoeff);
    const sb = sNum(M.ineqBound);
    const sBad = sNum(M.badX);
    return {
      title: `Why ${sc}x < ${M.ineqAfterSub} flips to x > ${sb}`,
      sayBack: 'Multiplying or dividing an inequality by a negative mirrors the number line, flipping the sign.',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        const showWrong = i <= 1;
        return drawNumberLine({
          banner: i === 0
            ? `DIVIDING ${sc}x < ${M.ineqAfterSub} BY ${sc}: WILL < STAY OR FLIP?`
            : (i === 1
              ? `TEST x = ${sBad} IN ${sc}x < ${M.ineqAfterSub}: +${M.badProd} < ${M.ineqAfterSub} IS FALSE`
              : `MIRROR FLIPS SIGN: x > ${sb} (TEST x = 0: 0 < ${M.ineqAfterSub} TRUE)`),
          min: -6,
          max: 6,
          ticks: [-6, M.badX, M.ineqBound, 0, 3, 6],
          highlightTicks: [M.ineqBound, 0],
          provenTick: 0,
          movesTick: M.badX,
          ray: { from: M.ineqBound, dir: showWrong ? -1 : 1, closed: false, role: showWrong ? 'moves' : 'proven' },
          points: showWrong
            ? [{ at: M.badX, role: 'moves', label: `${sBad} fails` }]
            : [{ at: 0, role: 'proven', label: '0 works' }],
        }, pose);
      },
      steps: [
        {
          id: 'in0',
          kind: 'predict-gate',
          label: 'Will the inequality sign flip?',
          math: `{moves:${sc}}x < ${M.ineqAfterSub}  ->  x \\text{ ? } ${sb}`,
          reason: `You are about to divide both sides by the negative number ${sc}.`,
          caption: `Before dividing by {moves:${sc}}, predict whether the < sign stays or flips.`,
          predict: {
            prompt: 'Will the inequality sign flip?',
            choices: [
              { id: 'stay', label: `No, it stays x < ${sb}`, role: 'moves', isCorrect: false, feedback: `Test x = ${sBad}: (${sc})(${sBad}) = ${M.badProd}, which is not less than ${M.ineqAfterSub}.` },
              { id: 'flip', label: `Yes, it flips to x > ${sb}`, role: 'proven', isCorrect: true, feedback: `Correct. Dividing by negative ${sc} mirrors the number line, so < flips to >.` },
            ],
          },
        },
        {
          id: 'in1',
          label: 'Forgetting to flip points the wrong way',
          kind: 'mistake',
          math: `x < ${sb} \\text{ fails at } x = ${sBad}:  (${sc})(${sBad}) = {moves:${M.badProd}} \\not< ${M.ineqAfterSub}`,
          reason: 'Multiplying by a negative flips left and right on the number line.',
          caption: `If you keep <, testing x = ${sBad} gives {moves:${M.badProd} < ${M.ineqAfterSub}}, which is false.`,
        },
        {
          id: 'in2',
          label: `Flip the sign when dividing by ${sc}`,
          kind: 'answer',
          math: `{moves:${sc}}x < ${M.ineqAfterSub}  ->  x {proven:>} {proven:${sb}}`,
          reason: `Check x = 0: (${sc})(0) = 0 < ${M.ineqAfterSub}, true.`,
          caption: `Flip the sign to {proven:x > ${sb}}. Testing 0 gives 0 < ${M.ineqAfterSub}, true.`,
        },
      ],
    };
  }, 3),
];
