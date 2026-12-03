// Chapter 6 Byrne worked-example & misconception micro-boards (Sequences & the nth Term).
import {
  drawBalanceScale,
  drawNumberLine,
  drawStaircase,
} from '@saxster/atlas/board_diagrams.js';
import { defineBoard } from './factory.js';
import {
  ch06Model,
  ch06TermToTermModel,
  ch06EqualStepsModel,
  ch06InListModel,
  ch06QuadraticSeqModel,
} from '../models/vol2.js';

const sNum = n => (n < 0 ? `−${Math.abs(n)}` : String(n));

export const CH06_BOARDS = [
  // 6.1 What comes next? (term-to-term rules)
  defineBoard({
    id: 'ch06-term-to-term',
    chapter: 6,
    sectionCode: '6.1',
    kind: 'example',
    schoolTopicCodes: [],
  }, v => {
    const M = ch06TermToTermModel(v);
    const multList = M.multTerms.join(', ');
    const subList = M.subTerms.join(', ');
    return {
      title: `Build sequences by multiplying by ${M.factor} or subtracting ${M.subStep}`,
      prompt: `Compare a {given:multiply by ${M.factor}} rule starting at ${M.multStart} with a {moves:subtract ${M.subStep}} rule starting at ${M.subStart}.`,
      sayBack: 'A sequence follows a rule, and a term-to-term rule makes each term from the one before.',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        if (i === 0) {
          const maxM = Math.max(...M.multTerms) + 4;
          return drawStaircase({
            banner: `START AT ${M.multStart}, MULTIPLY BY ${M.factor}: ${multList}`,
            maxVal: maxM,
            yLabel: 'TERM VALUE',
            bars: M.multTerms.map((val, idx) => ({
              value: val,
              topLabel: String(val),
              bottomLabel: `T${idx + 1}`,
              role: 'given',
              active: idx === M.multTerms.length - 1,
              animate: true,
            })),
          }, pose);
        }
        const maxS = M.subStart + 8;
        return drawStaircase({
          banner: `START AT ${M.subStart}, SUBTRACT ${M.subStep}: ${subList}`,
          maxVal: maxS,
          yLabel: 'TERM VALUE',
          bars: M.subTerms.map((val, idx) => ({
            value: val,
            topLabel: String(val),
            insideLabel: idx > 0 ? `−${M.subStep}` : '',
            bottomLabel: `T${idx + 1}`,
            role: i === 1 ? 'moves' : 'proven',
            active: idx === M.subTerms.length - 1,
            animate: i === 1,
          })),
        }, pose);
      },
      steps: [
        {
          id: 'tt1',
          label: `Start at ${M.multStart} and multiply by ${M.factor}`,
          math: `${M.multTerms[0]} \\xrightarrow{{given:× ${M.factor}}} ${M.multTerms[1]} \\xrightarrow{{given:× ${M.factor}}} ${M.multTerms[2]} \\xrightarrow{{given:× ${M.factor}}} ${M.multTerms[3]} \\xrightarrow{{given:× ${M.factor}}} {given:${M.multTerms[4]}}`,
          reason: `Each bar is ${M.factor} times taller than the bar before it.`,
          caption: `Multiplying by {given:${M.factor}} each time gives ${multList}.`,
        },
        {
          id: 'tt2',
          label: `Start at ${M.subStart} and subtract ${M.subStep}`,
          math: `${M.subTerms[0]} \\xrightarrow{{moves:− ${M.subStep}}} ${M.subTerms[1]} \\xrightarrow{{moves:− ${M.subStep}}} ${M.subTerms[2]} \\xrightarrow{{moves:− ${M.subStep}}} {moves:${M.subTerms[3]}}`,
          reason: `Taking away ${M.subStep} each step drops the bars by the same height every time.`,
          caption: `Subtracting {moves:${M.subStep}} each time gives ${subList}.`,
        },
        {
          id: 'tt3',
          label: 'State each term-to-term rule',
          kind: 'answer',
          math: `\\text{Rule 1: }{given:× ${M.factor}}   \\text{Rule 2: }{proven:− ${M.subStep}}`,
          reason: 'A term-to-term rule tells you how to get the next term from the current one.',
          caption: `The two term-to-term rules are {given:multiply by ${M.factor}} and {proven:subtract ${M.subStep}}.`,
        },
      ],
    };
  }, 3),

  // 6.2 Equal steps (arithmetic sequence with negative common difference)
  defineBoard({
    id: 'ch06-equal-steps',
    chapter: 6,
    sectionCode: '6.2',
    kind: 'example',
    schoolTopicCodes: [],
  }, v => {
    const M = ch06EqualStepsModel(v);
    const listStr = M.terms.map(sNum).join(', ');
    const sd = sNum(M.diff);
    const sn = sNum(M.nextTerm);
    const minTick = M.nextTerm - 2;
    const maxTick = M.start + 2;
    return {
      title: `Find the common difference and next term of ${listStr}`,
      prompt: 'Check the jump between every pair of neighbours, then take one more {moves:equal step}.',
      sayBack: 'An arithmetic sequence goes up or down by its common difference every time.',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        const hops = [
          { from: M.terms[0], to: M.terms[1], label: sd, role: 'moves' },
          { from: M.terms[1], to: M.terms[2], label: sd, role: 'moves' },
          { from: M.terms[2], to: M.terms[3], label: sd, role: 'moves' },
          { from: M.terms[3], to: M.terms[4], label: sd, role: 'moves' },
          ...(i >= 1 ? [{ from: M.terms[4], to: M.nextTerm, label: sd, role: 'proven' }] : []),
        ];
        return drawNumberLine({
          banner: i === 0
            ? `EVERY HOP MOVES BY ${sd} → COMMON DIFFERENCE = ${sd}`
            : `ONE MORE HOP FROM ${sNum(M.terms[4])} BY ${sd} → NEXT TERM = ${sn}`,
          min: minTick,
          max: maxTick,
          ticks: [...M.terms, M.nextTerm].reverse(),
          highlightTicks: [M.terms[0], M.terms[4], M.nextTerm],
          provenTick: i >= 1 ? M.nextTerm : null,
          hops,
          points: [
            { at: M.terms[0], role: 'given', label: sNum(M.terms[0]) },
            ...(i >= 1 ? [{ at: M.nextTerm, from: M.terms[4], role: 'proven', label: sn }] : []),
          ],
        }, pose);
      },
      steps: [
        {
          id: 'eq1',
          label: 'Measure the equal step between neighbours',
          math: `${sNum(M.terms[0])} \\xrightarrow{{moves:${sd}}} ${sNum(M.terms[1])} \\xrightarrow{{moves:${sd}}} ${sNum(M.terms[2])} \\xrightarrow{{moves:${sd}}} ${sNum(M.terms[3])} \\xrightarrow{{moves:${sd}}} ${sNum(M.terms[4])}`,
          reason: `Every term is ${Math.abs(M.diff)} less than the term before it, so the step stays constant.`,
          caption: `Each hop goes down by ${Math.abs(M.diff)}, giving common difference {moves:${sd}}.`,
        },
        {
          id: 'eq2',
          label: 'Step once more to find the next term',
          kind: 'answer',
          math: `${sNum(M.terms[4])} + ({moves:${sd}}) = {proven:${sn}}`,
          reason: `Starting at ${sNum(M.terms[4])} and stepping ${Math.abs(M.diff)} further left lands on ${sn}.`,
          caption: `Common difference is {moves:${sd}}, and the next term is {proven:${sn}}.`,
        },
      ],
    };
  }, 3),

  // 6.3 nth term (PRESERVED ID, parameterized 3 variants)
  defineBoard({
    id: 'ch06-nth-term',
    chapter: 6,
    sectionCode: '6.3',
    kind: 'example',
    schoolTopicCodes: ['11.2'],
  }, v => {
    const M = ch06Model(v);
    const listStr = M.terms.join(', ');
    const tableStr = [1, 2, 3, 4].map(n => M.d * n).join(', ');
    const maxVal = M.terms[3] + 4;
    return {
      title: `Find the nth term of ${listStr}…`,
      prompt: `The {moves:step size +${M.d}} matches the {given:${M.d}× table}, shifted up by {stays:+${M.c}}.`,
      sayBack: 'Compare your list with the times table of its step size, then add the constant shift.',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        return drawStaircase({
          banner: i === 0
            ? `EACH STEP ADDS +${M.d} (LIKE THE ${M.d}× TABLE)`
            : `SHIFTED UP BY +${M.c} → ${M.d}n + ${M.c} (10th TERM = ${M.term10})`,
          maxVal,
          yLabel: 'TERM VALUE',
          bars: M.terms.map((val, idx) => ({
            value: i === 0 ? M.d * (idx + 1) : val,
            topLabel: i === 0 ? `${M.d * (idx + 1)}` : `${val}`,
            insideLabel: i >= 1 ? `+${M.c}` : '',
            bottomLabel: `n=${idx + 1}`,
            role: i === 0 ? 'given' : 'proven',
            active: idx === 3,
            animate: i === 1,
          })),
        }, pose);
      },
      steps: [
        {
          id: 'n1',
          label: 'Find the equal step',
          math: `${M.terms[0]} \\xrightarrow{{moves:+${M.d}}} ${M.terms[1]} \\xrightarrow{{moves:+${M.d}}} ${M.terms[2]} \\xrightarrow{{moves:+${M.d}}} ${M.terms[3]}`,
          reason: `Jumping by +${M.d} each time means the rule starts with ${M.d}n.`,
          caption: `Every jump is {moves:+${M.d}}, so compare with the {given:${M.d}n} table: ${tableStr}.`,
        },
        {
          id: 'n2',
          label: 'Spot the constant shift',
          kind: 'answer',
          math: `{given:${M.d}n} {stays:+ ${M.c}}   (\\text{at } n = 10: ${M.d * 10} + ${M.c} = {proven:${M.term10}})`,
          reason: `Every term sits ${M.c} above the ${M.d}× table, so the nth term is ${M.d}n + ${M.c}.`,
          caption: `Each bar sits {stays:${M.c} higher} than ${M.d}n, giving {proven:${M.d}n + ${M.c}} (and ${M.term10} at n = 10).`,
        },
      ],
    };
  }, 3),

  // 6.4 Is it in the list? (with predict-gate)
  defineBoard({
    id: 'ch06-in-list',
    chapter: 6,
    sectionCode: '6.4',
    kind: 'example',
    schoolTopicCodes: [],
  }, v => {
    const M = ch06InListModel(v);
    const ruleStr = M.c >= 0 ? `${M.d}n + ${M.c}` : `${M.d}n − ${Math.abs(M.c)}`;
    const undoWord = M.c >= 0 ? `Subtract ${M.c}` : `Add ${Math.abs(M.c)}`;
    const undoSym = M.c >= 0 ? `− ${M.c}` : `+ ${Math.abs(M.c)}`;
    const absC = Math.abs(M.c);
    return {
      title: `Is ${M.target} a term of ${ruleStr}?`,
      prompt: `Set {given:${ruleStr}} equal to {moves:${M.target}} and check if n is a whole number.`,
      sayBack: 'Set the nth term equal to the number and solve. A whole number answer is its position.',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        if (i <= 1) {
          return drawBalanceScale({
            banner: i === 0
              ? `SOLVE ${ruleStr} = ${M.target}: WILL n BE A WHOLE NUMBER?`
              : `${undoWord.toUpperCase()} ON BOTH SIDES → ${M.d}n = ${M.rhsAfter}`,
            leftItems: [{ label: `${M.d}n`, role: 'given' }, ...(i === 0 ? [{ label: M.c >= 0 ? `+${absC}` : `−${absC}`, role: 'stays' }] : [])],
            rightItems: [{ label: String(i === 0 ? M.target : M.rhsAfter), role: i === 0 ? 'moves' : 'stays' }],
            leftLabel: i === 0 ? ruleStr : `${M.d}n`,
            rightLabel: i === 0 ? `${M.target}` : `${M.target} ${undoSym} = ${M.rhsAfter}`,
            tilt: 0,
          }, pose);
        }
        return drawBalanceScale({
          banner: M.isMember
            ? `${M.rhsAfter} ÷ ${M.d} = ${M.quotient} EXACTLY → YES, TERM ${M.quotient}`
            : `${M.rhsAfter} ÷ ${M.d} = ${M.quotient} REM ${M.remainder} → NOT A WHOLE NUMBER`,
          leftItems: [{ label: 'n', role: 'given' }],
          rightItems: [{ label: M.isMember ? String(M.quotient) : `${M.quotient} r${M.remainder}`, role: M.isMember ? 'proven' : 'moves' }],
          leftLabel: 'n',
          rightLabel: M.isMember ? `n = ${M.quotient} (whole)` : `not whole (rem ${M.remainder})`,
          tilt: M.isMember ? 0 : 8,
        }, pose);
      },
      steps: [
        {
          id: 'il0',
          kind: 'predict-gate',
          label: `Predict if ${M.target} belongs to ${ruleStr}`,
          math: `{given:${ruleStr}} = {moves:${M.target}}  ->  {given:${M.d}n} = {stays:${M.rhsAfter}}`,
          reason: `A number is in the list only when ${M.rhsAfter} divides cleanly by ${M.d}.`,
          caption: `Does ${M.d} divide into {stays:${M.rhsAfter}} with zero remainder?`,
          predict: {
            prompt: `After reaching ${M.d}n = ${M.rhsAfter}, is ${M.target} in the sequence ${ruleStr}?`,
            choices: [
              {
                id: 'yes',
                label: 'Yes, n is a whole number',
                role: M.isMember ? 'proven' : 'moves',
                isCorrect: M.isMember,
                feedback: M.isMember
                  ? `Correct. ${M.rhsAfter} ÷ ${M.d} = ${M.quotient} with no remainder, so ${M.target} is term ${M.quotient}.`
                  : `${M.rhsAfter} ÷ ${M.d} leaves remainder ${M.remainder}, so n is not a whole number.`,
              },
              {
                id: 'no',
                label: 'No, there is a remainder',
                role: M.isMember ? 'moves' : 'proven',
                isCorrect: !M.isMember,
                feedback: M.isMember
                  ? `Check ${M.d} × ${M.quotient} = ${M.rhsAfter}. It divides with zero remainder.`
                  : `Correct. ${M.rhsAfter} ÷ ${M.d} = ${M.quotient} remainder ${M.remainder}, so ${M.target} is not in the list.`,
              },
            ],
          },
        },
        {
          id: 'il1',
          label: `${undoWord} on both sides`,
          math: `{given:${M.d}n} = ${M.target} {stays:${undoSym}} = {stays:${M.rhsAfter}}`,
          reason: `Undo the constant term first so ${M.d}n stands alone.`,
          caption: `${undoWord} on both sides to reach {given:${M.d}n} = {stays:${M.rhsAfter}}.`,
        },
        {
          id: 'il2',
          label: `Divide by ${M.d} and check whole number`,
          kind: 'answer',
          math: M.isMember
            ? `n = \\frac{{stays:${M.rhsAfter}}}{${M.d}} = {proven:${M.quotient}}   (\\text{check: } ${M.d} × ${M.quotient} ${M.c >= 0 ? `+ ${absC}` : `− ${absC}`} = ${M.checkVal})`
            : `\\frac{{stays:${M.rhsAfter}}}{${M.d}} = {moves:${M.quotient}\\text{ rem }${M.remainder}}  ->  \\text{not in list}`,
          reason: M.isMember
            ? `Because ${M.quotient} is a positive whole number, ${M.target} is the ${M.quotient}th term.`
            : `Positions must be whole numbers, and remainder ${M.remainder} proves ${M.target} sits between two terms.`,
          caption: M.isMember
            ? `Yes, {proven:n = ${M.quotient}}, so ${M.target} is term ${M.quotient}.`
            : `No, ${M.rhsAfter} ÷ ${M.d} leaves remainder ${M.remainder}, so ${M.target} is not in the list.`,
        },
      ],
    };
  }, 3),

  // 6.5 When the steps grow (quadratic sequences)
  defineBoard({
    id: 'ch06-quadratic-seq',
    chapter: 6,
    sectionCode: '6.5',
    kind: 'example',
    schoolTopicCodes: [],
  }, v => {
    const M = ch06QuadraticSeqModel(v);
    const listStr = M.terms.join(', ');
    const d1Str = M.d1.join(', ');
    const remStr = M.rem.join(', ');
    const maxVal = M.terms[4] + 5;
    return {
      title: `Find the nth term of ${listStr}`,
      prompt: 'Check the second differences to find the {given:n²} part, then subtract {given:1, 4, 9, 16, 25}.',
      sayBack: 'Equal second differences mean a quadratic sequence, with half the second difference in front of n².',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        return drawStaircase({
          banner: i === 0
            ? `1st DIFFS: ${d1Str} · 2nd DIFFS ALL 2 → START WITH n²`
            : (i === 1
              ? `SUBTRACT n² (1, 4, 9, 16, 25) → LEAVES ${remStr}`
              : `COMBINE n² AND LEFTOVER ${M.remRule} → ${M.rule}`),
          maxVal: i === 1 ? Math.max(...M.rem) + 4 : maxVal,
          yLabel: i === 1 ? 'LEFTOVER' : 'TERM VALUE',
          bars: M.ns.map((n, idx) => ({
            value: i === 1 ? M.rem[idx] : M.terms[idx],
            topLabel: String(i === 1 ? M.rem[idx] : M.terms[idx]),
            insideLabel: i === 0 ? (idx > 0 ? `+${M.d1[idx - 1]}` : '') : (i === 2 ? `${M.squares[idx]}+${M.rem[idx]}` : ''),
            bottomLabel: `n=${n}`,
            role: i === 0 ? 'given' : (i === 1 ? 'moves' : 'proven'),
            active: idx === 4,
            animate: i <= 1,
          })),
        }, pose);
      },
      steps: [
        {
          id: 'qs1',
          label: 'Find first and second differences',
          math: `\\text{1st diffs: }{moves:${d1Str}}   \\text{2nd diffs: }{stays:2, 2, 2}  ->  {given:1n^2}`,
          reason: 'All second differences equal 2, and half of 2 is 1, so the rule starts with n².',
          caption: `First differences grow by {stays:2} each time, so begin with {given:n^2}.`,
        },
        {
          id: 'qs2',
          label: 'Subtract n² from every term',
          math: `(${listStr}) − ({given:1, 4, 9, 16, 25}) = {moves:${remStr}}`,
          reason: `Removing n² leaves the simple pattern ${remStr}, whose rule is ${M.remRule}.`,
          caption: `Subtracting n² leaves {moves:${remStr}}, which matches {moves:${M.remRule}}.`,
        },
        {
          id: 'qs3',
          label: 'Add both parts together',
          kind: 'answer',
          math: `\\text{nth term} = {given:n^2} + {moves:${M.remRule}} = {proven:${M.rule}}`,
          reason: `Check n = 5: 5² + ${M.rem[4]} = 25 + ${M.rem[4]} = ${M.terms[4]}.`,
          caption: `Putting both pieces together gives {proven:${M.rule}}.`,
        },
      ],
    };
  }, 3),

  // 6.6 Gauss staircase (PRESERVED ID, parameterized 3 variants)
  defineBoard({
    id: 'ch06-gauss-staircase',
    chapter: 6,
    sectionCode: '6.6',
    kind: 'example',
    schoolTopicCodes: [],
  }, v => {
    const M = ch06Model(v);
    const rectArea = M.nGauss * M.pairSum;
    return {
      title: `Add 1 + 2 + … + ${M.nGauss} in one glance`,
      prompt: `Flip a copy of the {given:staircase} upside down to form a {stays:${M.nGauss} × ${M.pairSum} rectangle}.`,
      sayBack: 'Two staircases make an n × (n + 1) rectangle, so one staircase is half of that.',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        const sample = [1, 2, 3, 4, 5];
        return drawStaircase({
          banner: i === 0
            ? `ONE STAIRCASE OF HEIGHTS 1, 2, …, ${M.nGauss}`
            : `TWO COPIES FORM ${M.nGauss} × ${M.pairSum} → HALF IS ${M.gaussTotal}`,
          maxVal: 7,
          touching: true,
          bars: sample.map(val => ({
            value: val,
            mirrorVal: i >= 1 ? (6 - val) : 0,
            bottomLabel: String(val),
            role: 'given',
          })),
        }, pose);
      },
      steps: [
        {
          id: 'g1',
          label: 'Pair first with last',
          math: `({given:1} + {moves:${M.nGauss}}) = {stays:${M.pairSum}},   ({given:2} + {moves:${M.nGauss - 1}}) = {stays:${M.pairSum}}`,
          reason: `Every column of the doubled rectangle has the exact same height, ${M.pairSum}.`,
          caption: `Each upside-down pair adds to {stays:${M.pairSum}}.`,
        },
        {
          id: 'g2',
          label: 'Take half the rectangle',
          kind: 'answer',
          math: `\\frac{{given:${M.nGauss}} × {stays:${M.pairSum}}}{2} = {proven:${M.gaussTotal}}`,
          reason: `${M.nGauss} columns of ${M.pairSum} make ${rectArea}; half of ${rectArea} is ${M.gaussTotal}.`,
          caption: `Half of ${M.nGauss} × ${M.pairSum} gives {proven:${M.gaussTotal}} immediately.`,
        },
      ],
    };
  }, 3),

  // 6.3 Mistake micro-board: step-size trap (PRESERVED ID, with predict-gate)
  defineBoard({
    id: 'ch06-step-trap',
    chapter: 6,
    sectionCode: '6.3',
    kind: 'mistake',
    schoolTopicCodes: [],
    misconceptionIds: ['off-by-one'],
    ctaLabel: 'See why nth term is 4n + 1, not n + 4',
  }, v => {
    const M = ch06Model(v);
    const rightList = M.trapTerms.join(', ');
    const wrongList = M.wrongTrapTerms.join(', ');
    const maxVal = M.trapTerms[3] + 3;
    return {
      title: `Why the nth term is ${M.trapD}n + ${M.trapC}, not n + ${M.trapD}`,
      sayBack: `n + ${M.trapD} only grows by 1 each step; the step size always multiplies n.`,
      renderDiagram(pose) {
        const i = pose.stepIndex;
        const showWrong = i <= 1;
        return drawStaircase({
          banner: i === 0
            ? `WHICH RULE MAKES ${rightList}?`
            : (i === 1
              ? `n + ${M.trapD} GIVES ${wrongList} (STEP +1 ONLY)`
              : `${M.trapD}n + ${M.trapC} GIVES ${rightList} (STEP +${M.trapD} ✓)`),
          maxVal,
          bars: [1, 2, 3, 4].map((n, idx) => ({
            value: showWrong ? M.wrongTrapTerms[idx] : M.trapTerms[idx],
            topLabel: String(showWrong ? M.wrongTrapTerms[idx] : M.trapTerms[idx]),
            bottomLabel: `n=${n}`,
            role: showWrong ? 'moves' : 'proven',
            animate: true,
          })),
        }, pose);
      },
      steps: [
        {
          id: 'nt0',
          kind: 'predict-gate',
          label: 'Predict the 2nd term of n + step',
          math: `\\text{Sequence: } ${rightList}   \\text{Try } n = 2 \\text{ in } n + ${M.trapD}`,
          reason: `The sequence jumps by +${M.trapD} each time, not +1.`,
          caption: `At n = 2, does n + ${M.trapD} hit ${M.trapTerms[1]} or only ${M.wrongTrapTerms[1]}?`,
          predict: {
            prompt: `Which formula generates ${rightList}?`,
            choices: [
              { id: 'add', label: `n + ${M.trapD}`, role: 'moves', isCorrect: false, feedback: `At n = 2, n + ${M.trapD} gives ${M.wrongTrapTerms[1]}, not ${M.trapTerms[1]}.` },
              { id: 'mult', label: `${M.trapD}n + ${M.trapC}`, role: 'proven', isCorrect: true, feedback: `Correct. Multiplying n by ${M.trapD} adds ${M.trapD} on every single step.` },
            ],
          },
        },
        {
          id: 'nt1',
          label: `Try n + ${M.trapD} on n = 1, 2, 3, 4`,
          kind: 'mistake',
          math: `{moves:n + ${M.trapD}}  ->  ${M.wrongTrapTerms[0]}, {moves:${M.wrongTrapTerms.slice(1).join(', ')}}`,
          reason: `Only the first term matches. Adding ${M.trapD} once only climbs by 1 each step.`,
          caption: `{moves:n + ${M.trapD}} gives ${wrongList}—it misses ${M.trapTerms.slice(1).join(', ')}.`,
        },
        {
          id: 'nt2',
          label: `Multiply n by the step size ${M.trapD}`,
          kind: 'answer',
          math: `{proven:${M.trapD}n + ${M.trapC}}  ->  ${rightList}`,
          reason: `Multiplying n by ${M.trapD} adds ${M.trapD} every time n goes up by 1.`,
          caption: `{proven:${M.trapD}n + ${M.trapC}} hits ${rightList} every single time.`,
        },
      ],
    };
  }, 3),
];
