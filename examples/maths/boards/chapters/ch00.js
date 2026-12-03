// Chapter 0: Sets and Logic — 8 parameterized Byrne mathematical boards (7 examples + 1 mistake).
import { drawNumberLine, drawVenn, drawBarModel, drawTruthTable } from '@saxster/atlas/board_diagrams.js';
import { defineBoard } from './factory.js';
import {
  ch00SetsModel,
  ch00IntersectUnionModel,
  ch00VennModel,
  ch00SubsetsModel,
  ch00ImplicationModel,
  ch00ContrapositiveModel,
  ch00DeMorganModel,
} from '../models/vol1.js';

export const CH00_BOARDS = [
  // 0.1 What makes a set
  defineBoard({
    id: 'ch00-sets',
    chapter: 0,
    sectionCode: '0.1',
    kind: 'example',
    schoolTopicCodes: [],
  }, v => {
    const m = ch00SetsModel(v);
    const listStr = m.pass.join(', ');
    return {
      title: `Find the ${m.ruleName} from ${m.rangeText}`,
      prompt: `Start with whole numbers {given:${m.rangeText}}. Test each one with the yes-or-no rule: {moves:${m.ruleShort}}`,
      sayBack: 'A set is a collection with a yes-or-no rule, and each member counts once.',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        const points = i === 0
          ? m.xi.map(x => ({ at: x, role: 'given' }))
          : i === 1
            ? m.xi.map(x => ({ at: x, role: m.pass.includes(x) ? 'proven' : 'muted', label: m.pass.includes(x) ? String(x) : '' }))
            : m.pass.map(x => ({ at: x, role: 'proven', label: String(x) }));
        return drawNumberLine({
          banner: i === 0
            ? `STEP 1 · UNIVERSAL SET ξ = {1, 2, …, ${m.maxN}}`
            : i === 1
              ? `STEP 2 · TEST EACH NUMBER: ${m.ruleShort.toUpperCase()}`
              : `FINAL SET = {${listStr}} (${m.count} MEMBERS)`,
          badges: [
            { role: 'given', text: `ξ: ${m.rangeText}` },
            { role: 'proven', text: i >= 1 ? `${m.count} pass` : m.ruleShort },
          ],
          min: 0,
          max: m.maxN + 1,
          ticks: m.xi,
          highlightTicks: i >= 1 ? m.pass : [],
          provenTick: i >= 1 ? m.pass[m.pass.length - 1] : undefined,
          points,
        }, pose);
      },
      steps: [
        {
          id: 'xi',
          label: `List the universe ξ from ${m.rangeText}`,
          math: `{given:ξ} = {{given:1, 2, …, ${m.maxN}}}`,
          reason: 'Every candidate we test must come from the universal set ξ.',
          caption: `Begin with all whole numbers from {given:${m.rangeText}}.`,
        },
        {
          id: 'filter',
          label: `Test each number: ${m.ruleShort}`,
          math: `{moves:${m.ruleShort}}  ->  {proven:${listStr}}`,
          reason: 'Each number either passes the rule or stays out. There is no middle ground.',
          caption: `Keep the numbers that pass: {proven:${listStr}}.`,
        },
        {
          id: 'count',
          label: 'Write the set in curly braces',
          kind: 'answer',
          math: `{proven:S} = {{proven:${listStr}}},   n(S) = {proven:${m.count}}`,
          reason: `List each passing number once inside braces. The set has ${m.count} members.`,
          caption: `The final set is {{proven:${listStr}}}, with {proven:${m.count}} members.`,
        },
      ],
    };
  }, 3),

  // 0.2 Where two sets meet
  defineBoard({
    id: 'ch00-intersect-union',
    chapter: 0,
    sectionCode: '0.2',
    kind: 'example',
    schoolTopicCodes: [],
  }, v => {
    const m = ch00IntersectUnionModel(v);
    const aStr = m.A.join(', ');
    const bStr = m.B.join(', ');
    const onlyAStr = m.onlyA.join(', ');
    const interStr = m.inter.join(', ');
    const onlyBStr = m.onlyB.join(', ');
    const unionStr = m.union.join(', ');
    return {
      title: `Find A ∩ B and A ∪ B for {${aStr}} and {${bStr}}`,
      prompt: `Find what {given:A} and {moves:B} share ({proven:A ∩ B}), then combine both once each ({stays:A ∪ B}).`,
      sayBack: 'The intersection is what two sets share, and the union is everything in either one, counted once.',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        return drawVenn({
          banner: i === 0
            ? `STEP 1 · PLACE SHARED MEMBERS {${interStr}} IN THE MIDDLE`
            : i === 1
              ? `STEP 2 · PLACE REMAINING MEMBERS IN EACH SIDE`
              : `UNION A ∪ B = {${unionStr}} (${m.countUnion} UNIQUE)`,
          labelA: `A = {${aStr}}`,
          labelB: `B = {${bStr}}`,
          onlyA: i >= 1 ? onlyAStr : '?',
          both: interStr,
          bothSub: 'A ∩ B',
          onlyB: i >= 1 ? onlyBStr : '?',
          highlight: i === 0 ? 'both' : 'union',
        }, pose);
      },
      steps: [
        {
          id: 'inter',
          label: 'Spot what appears in both lists',
          math: `{proven:A ∩ B} = {{proven:${interStr}}}`,
          reason: 'The arch symbol ∩ keeps only members that belong to A and B together.',
          caption: `Both sets contain {proven:${interStr}}, so that goes in the middle.`,
        },
        {
          id: 'sides',
          label: 'Place the remaining members on each side',
          math: `{given:Only A} = {{given:${onlyAStr}}},   {moves:Only B} = {{moves:${onlyBStr}}}`,
          reason: 'Remove the shared members so nobody is written in two regions.',
          caption: `Put {given:${onlyAStr}} on the left and {moves:${onlyBStr}} on the right.`,
        },
        {
          id: 'union',
          label: 'Read all three regions for the union',
          kind: 'answer',
          math: `{proven:A ∪ B} = {{proven:${unionStr}}}`,
          reason: `The cup symbol ∪ gathers all ${m.countUnion} unique members across both circles.`,
          caption: `Combine all three regions once each: {{proven:${unionStr}}}.`,
        },
      ],
    };
  }, 3),

  // 0.3 Count students playing cricket or football (preserved ID)
  defineBoard({
    id: 'ch00-venn-count',
    chapter: 0,
    sectionCode: '0.3',
    kind: 'example',
    schoolTopicCodes: [],
  }, v => {
    const m = ch00VennModel(v);
    const lowA = m.labelA.toLowerCase();
    const lowB = m.labelB.toLowerCase();
    return {
      title: `Count students playing ${lowA} or ${lowB}`,
      prompt: `${m.a} do {given:${lowA}}, ${m.b} do {moves:${lowB}}, and ${m.both} do {proven:both}. How many do at least one?`,
      sayBack: 'Add the two circles, then subtract the overlap once so nobody is counted twice.',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        if (i === 0) {
          return drawVenn({
            banner: `STEP 1 · PLACE THE ${m.both} WHO DO BOTH FIRST`,
            labelA: `${m.labelA} (${m.a})`,
            labelB: `${m.labelB} (${m.b})`,
            onlyA: '?',
            both: String(m.both),
            bothSub: 'in both',
            onlyB: '?',
            highlight: 'both',
          }, pose);
        }
        if (i === 1) {
          return drawVenn({
            banner: 'STEP 2 · FILL EACH OUTER CRESCENT',
            labelA: `${m.labelA} (${m.a})`,
            labelB: `${m.labelB} (${m.b})`,
            onlyA: String(m.onlyA),
            both: String(m.both),
            onlyB: String(m.onlyB),
            highlight: 'union',
          }, pose);
        }
        return drawVenn({
          banner: `TOTAL IN AT LEAST ONE = ${m.union} (OUTSIDE: ${m.outside})`,
          universalLabel: `Class = ${m.total}`,
          labelA: m.labelA,
          labelB: m.labelB,
          onlyA: String(m.onlyA),
          both: String(m.both),
          onlyB: String(m.onlyB),
          outside: m.outside,
          highlight: 'union',
        }, pose);
      },
      steps: [
        {
          id: 'middle',
          label: 'Put the overlap in the middle first',
          math: `{proven:Both} = {proven:${m.both}}`,
          reason: 'Start in the middle so you know who is shared by both sets.',
          caption: `Write {proven:${m.both}} in the overlap first. Those ${m.both} students belong to both circles.`,
        },
        {
          id: 'outer',
          label: 'Find each outer piece',
          math: `{given:${m.a} − ${m.both} = ${m.onlyA}},   {moves:${m.b} − ${m.both} = ${m.onlyB}}`,
          reason: `Subtract the ${m.both} shared students from each club total.`,
          caption: `${m.labelA}-only is {given:${m.onlyA}} and ${lowB}-only is {moves:${m.onlyB}}.`,
        },
        {
          id: 'total',
          label: 'Add the three separate regions',
          kind: 'answer',
          math: `{given:${m.onlyA}} + {proven:${m.both}} + {moves:${m.onlyB}} = {proven:${m.union}}`,
          reason: `Or use the quick rule: ${m.a} + ${m.b} − ${m.both} = ${m.union}. In a class of ${m.total}, ${m.outside} do neither.`,
          caption: `Every student is counted once, giving {proven:${m.union}} in clubs and ${m.outside} outside.`,
        },
      ],
    };
  }, 3),

  // 0.3 Mistake micro-board (preserved ID + predict-gate)
  defineBoard({
    id: 'ch00-venn-trap',
    chapter: 0,
    sectionCode: '0.3',
    kind: 'mistake',
    schoolTopicCodes: [],
    misconceptionIds: ['venn-double-count'],
    ctaLabel: 'See why adding both circles breaks',
  }, v => {
    const m = ch00VennModel(v);
    return {
      title: `Why ${m.a} + ${m.b} = ${m.naiveSum} breaks`,
      sayBack: 'Adding two whole circles counts the middle group twice.',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        return drawVenn({
          banner: i < 2
            ? `TEMPTING MISTAKE · ${m.a} + ${m.b} = ${m.naiveSum} > ${m.total}`
            : `SUBTRACT THE OVERLAP ONCE → ${m.union}`,
          universalLabel: `Class = ${m.total}`,
          labelA: `${m.labelA} (${m.a})`,
          labelB: `${m.labelB} (${m.b})`,
          onlyA: String(m.onlyA),
          both: i < 2 ? `${m.both} × 2` : `${m.both} once`,
          bothRole: i < 2 ? 'moves' : 'proven',
          onlyB: String(m.onlyB),
          highlight: 'both',
        }, pose);
      },
      steps: [
        {
          id: 'wrong',
          label: `Try adding ${m.a} + ${m.b} straight away`,
          kind: 'mistake',
          math: `{given:${m.a}} + {moves:${m.b}} = {moves:${m.naiveSum}}   (> ${m.total} students)`,
          reason: `${m.naiveSum} is larger than the whole class of ${m.total} because ${m.both} students were counted twice.`,
          caption: `Adding {given:${m.a}} and {moves:${m.b}} gives {moves:${m.naiveSum}}, more than the ${m.total} students in class.`,
        },
        {
          id: 'predict',
          label: 'Predict how to fix the double count',
          kind: 'predict-gate',
          math: `{given:${m.a}} + {moves:${m.b}}  ?  {proven:${m.both}}`,
          reason: `The ${m.both} students in both circles were counted twice, so remove one extra copy.`,
          caption: `Decide what to do with the {proven:${m.both}} students in the overlap.`,
          predict: {
            prompt: `How many times should we subtract the ${m.both} shared students?`,
            choices: [
              {
                id: 'once',
                label: `Subtract ${m.both} once`,
                role: 'proven',
                isCorrect: true,
                feedback: `Yes. They were counted twice, so subtracting ${m.both} once leaves them counted once.`,
              },
              {
                id: 'twice',
                label: `Subtract ${m.both} twice`,
                role: 'moves',
                isCorrect: false,
                feedback: `Subtracting twice would remove those ${m.both} students from the class altogether.`,
              },
              {
                id: 'none',
                label: 'Keep the sum as is',
                role: 'given',
                isCorrect: false,
                feedback: `Keeping ${m.naiveSum} is impossible because only ${m.total} students are in the class.`,
              },
            ],
          },
        },
        {
          id: 'fix',
          label: `Take away the double-counted ${m.both} once`,
          kind: 'answer',
          math: `{given:${m.a}} + {moves:${m.b}} − {proven:${m.both}} = {proven:${m.union}}`,
          reason: `Subtracting ${m.both} once leaves every student counted once.`,
          caption: `Remove the overlap once and the count drops cleanly to {proven:${m.union}}.`,
        },
      ],
    };
  }, 3),

  // 0.4 Sets inside sets (subsets & 2^n)
  defineBoard({
    id: 'ch00-subsets',
    chapter: 0,
    sectionCode: '0.4',
    kind: 'example',
    schoolTopicCodes: [],
  }, v => {
    const m = ch00SubsetsModel(v);
    const [first, second] = m.pairItems;
    return {
      title: `Count the subsets of ${m.setText}`,
      prompt: `Each member is either {proven:in} or {moves:out}. Count all subsets of {{given:${m.items.join(', ')}}}.`,
      sayBack: 'A subset is any choice of members from a set, and each new member doubles the number of choices.',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        if (i === 0) {
          return drawTruthTable({
            banner: `STEP 1 · IN OR OUT FOR ${first.toUpperCase()} AND ${second.toUpperCase()}`,
            cols: [first, second, 'Subset'],
            rows: [
              { cells: ['Out', 'Out', m.pairSubsets[0]], highlight: false },
              { cells: ['In', 'Out', m.pairSubsets[1]], highlight: false },
              { cells: ['Out', 'In', m.pairSubsets[2]], highlight: false },
              { cells: ['In', 'In', m.pairSubsets[3]], highlight: true, role: 'proven' },
            ],
            note: m.n === 2 ? '4 subsets from 2 independent choices' : `First 2 items give 4 subsets; ${m.n - 2} more to go`,
          }, pose);
        }
        const bars = m.chain.slice(1).map((val, idx) => ({
          label: `${idx + 1} item${idx === 0 ? '' : 's'}`,
          scale: val / m.count,
          segments: [{
            label: `${val} subset${val === 1 ? '' : 's'}`,
            role: idx === m.n - 1 ? 'proven' : 'given',
            active: idx === m.n - 1,
            animate: i >= 1 && idx === m.n - 1,
          }],
        }));
        return drawBarModel({
          banner: i === 1
            ? 'STEP 2 · EACH NEW MEMBER DOUBLES THE SUBSETS'
            : `FINAL · ${m.n} MEMBERS GIVE 2^${m.n} = ${m.count} SUBSETS`,
          badges: [
            { role: 'given', text: `${m.n} members` },
            { role: 'proven', text: `2^${m.n} = ${m.count}` },
          ],
          bars,
        }, pose);
      },
      steps: [
        {
          id: 'choices',
          label: `List in-or-out choices for ${first} and ${second}`,
          math: `{ },  {{given:${first}}},  {{moves:${second}}},  {{proven:${first}, ${second}}}`,
          reason: 'Every member has 2 choices: include it or leave it out. The empty set counts too.',
          caption: `Two members give four subsets, from the empty set to {{proven:${first}, ${second}}}.`,
        },
        {
          id: 'double',
          label: 'Double for each member in the set',
          math: `{moves:${m.chain.join(' → ')}}`,
          reason: 'Adding one new member lets every old subset stay as is or gain the new member.',
          caption: `Each member multiplies the subset count by 2: {moves:${m.chain.join(' → ')}}.`,
        },
        {
          id: 'power',
          label: 'Write the total as a power of 2',
          kind: 'answer',
          math: `{given:2}^{{moves:${m.n}}} = {proven:${m.count}} \\text{ subsets}`,
          reason: `With ${m.n} members, 2 multiplied ${m.n} times gives ${m.count} subsets in total.`,
          caption: `A set with ${m.n} members has {proven:${m.count}} subsets, matching 2^${m.n}.`,
        },
      ],
    };
  }, 3),

  // 0.5 If this, then that (implication + truth table + predict-gate)
  defineBoard({
    id: 'ch00-implication',
    chapter: 0,
    sectionCode: '0.5',
    kind: 'example',
    schoolTopicCodes: [],
  }, v => {
    const m = ch00ImplicationModel(v);
    return {
      title: `Test: if ${m.pText}, then ${m.qText}`,
      prompt: `Check the promise {given:P → Q}: if a number is {given:${m.pText}}, must it be {moves:${m.qText}}?`,
      sayBack: 'An if-then statement is a promise, and one counterexample is enough to break it.',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        return drawTruthTable({
          banner: i === 0
            ? 'STEP 1 · CHECK EVERY COMBINATION OF P AND Q'
            : i === 1
              ? 'ONLY ROW 2 (P TRUE, Q FALSE) BREAKS A PROMISE'
              : `NO COUNTEREXAMPLE EXISTS · ${m.algebraProof.toUpperCase()}`,
          cols: [`P (${m.pShort})`, `Q (${m.qShort})`, 'P → Q'],
          rows: [
            { cells: [`T (${m.exTT})`, 'T', 'T'], highlight: i === 2, role: 'proven' },
            { cells: ['T (none)', 'F', 'F'], highlight: i <= 1, role: 'moves' },
            { cells: [`F (${m.exFT})`, 'T', 'T'], highlight: false },
            { cells: [`F (${m.exFF})`, 'F', 'T'], highlight: false },
          ],
          note: i === 2 ? `Row 2 is impossible because ${m.algebraProof}` : 'A promise breaks only when P holds and Q fails',
        }, pose);
      },
      steps: [
        {
          id: 'promise',
          label: 'Read the statement as a promise',
          math: `{given:P} \\xrightarrow{\\text{promises}} {moves:Q}`,
          reason: `Whenever ${m.pText} holds, the promise says ${m.qText} must hold too.`,
          caption: `Treat "if {given:${m.pText}}, then {moves:${m.qText}}" as a testable promise.`,
        },
        {
          id: 'predict',
          label: 'Predict which row breaks an if-then promise',
          kind: 'predict-gate',
          math: `{given:P} = ?,   {moves:Q} = ?   ->   {moves:broken}`,
          reason: 'A promise is broken only when the "if" part happens and the "then" part fails.',
          caption: 'Pick the single truth-table row that serves as a counterexample.',
          predict: {
            prompt: 'Which row breaks the promise P → Q?',
            choices: [
              {
                id: 'tf',
                label: 'P is True and Q is False',
                role: 'proven',
                isCorrect: true,
                feedback: 'Right. The condition happened, yet the promised result failed.',
              },
              {
                id: 'ft',
                label: 'P is False and Q is True',
                role: 'given',
                isCorrect: false,
                feedback: `Not a break. ${m.exFT} is ${m.qText} without being ${m.pText}, and the promise said nothing about it.`,
              },
              {
                id: 'ff',
                label: 'P is False and Q is False',
                role: 'moves',
                isCorrect: false,
                feedback: `Not a break. When P is false (like ${m.exFF}), the promise was never triggered.`,
              },
            ],
          },
        },
        {
          id: 'verify',
          label: 'Prove no counterexample can exist',
          kind: 'answer',
          math: `{given:${m.factor}k} = {proven:${m.subFactor} × (${m.quotient}k)}  ->  {proven:always true}`,
          reason: `Every multiple of ${m.factor} splits as ${m.subFactor} times a whole number, so Row 2 never happens.`,
          caption: `Since {given:${m.algebraProof}}, no counterexample exists and the promise is {proven:true}.`,
        },
      ],
    };
  }, 3),

  // 0.6 The same promise, read backwards (contrapositive + truth table)
  defineBoard({
    id: 'ch00-contrapositive',
    chapter: 0,
    sectionCode: '0.6',
    kind: 'example',
    schoolTopicCodes: [],
  }, v => {
    const m = ch00ContrapositiveModel(v);
    return {
      title: `Write the contrapositive: if ${m.pText}, then ${m.qText}`,
      prompt: `Swap {given:P} and {moves:Q}, then negate both to read the exact same promise backwards.`,
      sayBack: 'Swap the two parts and say not to both, and you get the same promise read from the outside in.',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        return drawTruthTable({
          banner: i === 0
            ? 'STEP 1 · ORIGINAL PROMISE P → Q'
            : i === 1
              ? 'STEP 2 · SWAP AND NEGATE: ¬Q → ¬P'
              : 'BOTH COLUMNS MATCH IN EVERY ROW (T, F, T, T)',
          cols: ['P', 'Q', 'P → Q', '¬Q → ¬P'],
          rows: [
            { cells: ['T', 'T', 'T', i >= 1 ? 'T' : '?'], highlight: i >= 2, role: 'proven' },
            { cells: ['T', 'F', 'F', i >= 1 ? 'F' : '?'], highlight: i >= 1, role: 'moves' },
            { cells: ['F', 'T', 'T', i >= 1 ? 'T' : '?'], highlight: i >= 2, role: 'proven' },
            { cells: ['F', 'F', 'T', i >= 1 ? 'T' : '?'], highlight: i >= 2, role: 'proven' },
          ],
          note: i >= 2 ? `Test ${m.exampleOut}: ${m.notQText}, so ${m.notPText}` : 'Compare P → Q with ¬Q → ¬P row by row',
        }, pose);
      },
      steps: [
        {
          id: 'orig',
          label: 'Identify the two parts P and Q',
          math: `{given:P}: ${m.pText}   ->   {moves:Q}: ${m.qText}`,
          reason: 'Keep the two clauses separate before swapping them.',
          caption: `Here {given:P} is "${m.pText}" and {moves:Q} is "${m.qText}".`,
        },
        {
          id: 'swap',
          label: 'Swap the parts and negate both',
          math: `{moves:¬Q} (${m.notQText})  ->  {given:¬P} (${m.notPText})`,
          reason: 'Swapping without negating changes the meaning; negating both keeps the same promise.',
          caption: `Reverse and negate both: if {moves:${m.notQText}}, then {given:${m.notPText}}.`,
        },
        {
          id: 'match',
          label: 'Confirm both truth columns match',
          kind: 'answer',
          math: `({given:P} -> {moves:Q})  =  ({moves:¬Q} -> {given:¬P})   ({proven:T, F, T, T})`,
          reason: `Both fail only when P is true and Q is false. Check ${m.exampleOut}: ${m.notQText}, so ${m.notPText}.`,
          caption: `Every row gives the same verdict, so {proven:¬Q → ¬P} is the same promise.`,
        },
      ],
    };
  }, 3),

  // 0.7 Not this and not that (De Morgan's law — Venn + truth table)
  defineBoard({
    id: 'ch00-demorgan',
    chapter: 0,
    sectionCode: '0.7',
    kind: 'example',
    schoolTopicCodes: [],
  }, v => {
    const m = ch00DeMorganModel(v);
    const xiStr = m.xi.join(', ');
    const aStr = m.A.join(', ');
    const bStr = m.B.join(', ');
    const interStr = m.inter.join(', ');
    const compInterStr = m.compInter.join(', ');
    const compAStr = m.compA.join(', ');
    const compBStr = m.compB.join(', ');
    return {
      title: `Check (A ∩ B)′ = A′ ∪ B′ on {${xiStr}}`,
      prompt: `With {given:A} = {{given:${aStr}}} and {moves:B} = {{moves:${bStr}}}, check both sides of De Morgan's law.`,
      sayBack: 'Outside both circles together means outside at least one circle, so the dash flips ∩ into ∪.',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        if (i < 2) {
          return drawVenn({
            banner: i === 0
              ? `STEP 1 · FIND A ∩ B = {${interStr}}, THEN TAKE OUTSIDE`
              : `STEP 2 · COMBINE A′ = {${compAStr}} AND B′ = {${compBStr}}`,
            universalLabel: `ξ = {${xiStr}}`,
            labelA: `A = {${aStr}}`,
            labelB: `B = {${bStr}}`,
            onlyA: m.onlyA.join(', '),
            both: interStr,
            bothSub: i === 0 ? 'A ∩ B' : 'excluded',
            bothRole: i === 0 ? 'moves' : 'muted',
            onlyB: m.onlyB.join(', '),
            outside: m.outside.join(', '),
            highlight: i === 0 ? 'both' : 'union',
          }, pose);
        }
        return drawTruthTable({
          banner: `FINAL · BOTH SIDES GIVE {${compInterStr}}`,
          cols: ['Element', 'In A ∩ B', '(A ∩ B)′', 'A′ ∪ B′'],
          rows: m.xi.slice(0, 4).map(x => {
            const inInter = m.inter.includes(x);
            return {
              cells: [String(x), inInter ? 'T' : 'F', inInter ? 'F' : 'T', inInter ? 'F' : 'T'],
              highlight: !inInter,
              role: 'proven',
            };
          }),
          note: `(A ∩ B)′ = A′ ∪ B′ = {${compInterStr}}`,
        }, pose);
      },
      steps: [
        {
          id: 'lhs',
          label: 'Find the intersection, then take its complement',
          math: `A ∩ B = {{moves:${interStr}}}  ->  (A ∩ B)′ = {{proven:${compInterStr}}}`,
          reason: `Remove {${interStr}} from ξ = {${xiStr}} to keep everything outside the overlap.`,
          caption: `The overlap is {{moves:${interStr}}}, so everything outside it is {{proven:${compInterStr}}}.`,
        },
        {
          id: 'rhs',
          label: 'Find A′ and B′, then take their union',
          math: `A′ = {{given:${compAStr}}},   B′ = {{moves:${compBStr}}}  ->  A′ ∪ B′ = {{proven:${compInterStr}}}`,
          reason: 'Anything missing from A or missing from B fails to sit inside both circles.',
          caption: `Join A′ and B′ once each to get {{proven:${compInterStr}}}.`,
        },
        {
          id: 'equal',
          label: 'Verify both sides match element by element',
          kind: 'answer',
          math: `(A ∩ B)′ = A′ ∪ B′ = {{proven:${compInterStr}}}`,
          reason: 'Negating an overlap turns "and" into "or", flipping ∩ into ∪.',
          caption: `Both sides give the exact same set: {{proven:${compInterStr}}}.`,
        },
      ],
    };
  }, 3),
];
