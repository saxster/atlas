// Chapter 1: Negative Numbers, Primes & Powers — 8 parameterized Byrne boards (5 examples + 3 mistakes).
import { drawNumberLine, drawFactorTree, drawVenn, drawBarModel } from '@saxster/atlas/board_diagrams.js';
import { defineBoard } from './factory.js';
import { ch01Model, ch01HcfLcmModel, ch01SurdsModel } from '../models/vol1.js';

function fmtSigned(n) {
  return n < 0 ? `(−${Math.abs(n)})` : String(n);
}

function fmtSignedPlain(n) {
  return n < 0 ? `−${Math.abs(n)}` : `+${n}`;
}

export const CH01_BOARDS = [
  // 1.1 Directed numbers (preserved ID + predict-gate + schoolTopicCodes)
  defineBoard({
    id: 'ch01-directed',
    chapter: 1,
    sectionCode: '1.1',
    kind: 'example',
    schoolTopicCodes: ['1.1', '1.2'],
  }, v => {
    const m = ch01Model(v);
    const exprTitle = `${fmtSigned(m.a)} × ${fmtSigned(m.b)} ÷ ${fmtSigned(m.c)}`;
    const isPos = m.result > 0;
    const ansStr = fmtSignedPlain(m.result);
    const turnWord = m.negCount === 1 ? 'ONE ABOUT-TURN (180°)' : 'TWO ABOUT-TURNS (360°)';
    const dirWord = isPos ? 'forward' : 'backward';
    const turnMath = m.negCount === 1
      ? `{moves:(−1)} = {moves:−1}   ({moves:180°})`
      : `{moves:(−1) × (−1)} = {proven:+1}   ({moves:360°})`;
    const aPart = m.a < 0 ? `({moves:−}{given:${m.absA}})` : `{given:${m.absA}}`;
    const bPart = m.b < 0 ? `({moves:−}{given:${m.absB}})` : `{given:${m.absB}}`;
    const cPart = m.c < 0 ? `({moves:−}{given:${m.absC}})` : `{given:${m.absC}}`;

    return {
      title: `Work out ${exprTitle}`,
      prompt: 'Handle the {given:sizes} first, then count the {moves:about-turns}. Every minus sign turns the arrow around.',
      sayBack: 'Multiplying or dividing by a negative is an {moves:about-turn}, so count the turns to find the sign.',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        if (i === 0) {
          return drawNumberLine({
            banner: `STEP 1 · MULTIPLY SIZES: ${m.absA} × ${m.absB} = ${m.magProd}`,
            badges: [{ role: 'given', text: `Size: ${m.absA} → ${m.magProd}` }],
            min: m.minTick,
            max: m.maxTick,
            ticks: m.ticks,
            plusSign: true,
            highlightTicks: [0, m.magProd],
            arrow: { origin: 0, fromLen: m.absA, len: m.magProd, deg: 0, role: 'given' },
          }, pose);
        }
        if (i === 1) {
          return drawNumberLine({
            banner: `STEP 2 · DIVIDE SIZES: ${m.magProd} ÷ ${m.absC} = ${m.magFinal}`,
            badges: [{ role: 'stays', text: `Size stays ${m.magFinal}` }],
            min: m.minTick,
            max: m.maxTick,
            ticks: m.ticks,
            plusSign: true,
            highlightTicks: [0, m.magFinal],
            arrow: { origin: 0, fromLen: m.magProd, len: m.magFinal, deg: 0, role: 'given' },
          }, pose);
        }
        if (i === 2) {
          return drawNumberLine({
            banner: `PREDICT · ${m.negCount} MINUS SIGN${m.negCount === 1 ? '' : 'S'} ON SIZE ${m.magFinal}`,
            badges: [
              { role: 'stays', text: `Size stays ${m.magFinal}` },
              { role: 'moves', text: `${m.negCount} about-turn${m.negCount === 1 ? '' : 's'}` },
            ],
            min: m.minTick,
            max: m.maxTick,
            ticks: m.ticks,
            plusSign: true,
            highlightTicks: [0, m.magFinal, -m.magFinal],
            arrow: { origin: 0, len: m.magFinal, deg: 0, role: 'stays' },
          }, pose);
        }
        if (i === 3) {
          return drawNumberLine({
            banner: `STEP 3 · ${m.negCount} MINUS SIGN${m.negCount === 1 ? '' : 'S'} = ${turnWord}`,
            badges: [
              { role: 'stays', text: `Size stays ${m.magFinal}` },
              { role: 'moves', text: `${m.negCount} × 180° turn${m.negCount === 1 ? '' : 's'}` },
            ],
            min: m.minTick,
            max: m.maxTick,
            ticks: m.ticks,
            plusSign: true,
            highlightTicks: [0, m.result],
            provenTick: m.result,
            arrow: { origin: 0, len: m.magFinal, fromDeg: 0, deg: m.turnDeg, role: 'moves', showArcs: true },
          }, pose);
        }
        return drawNumberLine({
          banner: `FINAL · SIZE ${m.magFinal} FACING ${dirWord.toUpperCase()} = ${ansStr}`,
          badges: [{ role: 'proven', text: `Answer: ${ansStr}` }],
          min: m.minTick,
          max: m.maxTick,
          ticks: m.ticks,
          plusSign: true,
          highlightTicks: [0, m.result],
          provenTick: m.result,
          arrow: { origin: 0, len: m.magFinal, deg: m.turnDeg, role: 'proven', showArcs: true },
        }, pose);
      },
      steps: [
        {
          id: 'mul',
          label: 'Multiply the sizes first',
          math: `{given:${m.absA} × ${m.absB}} = {given:${m.magProd}}`,
          reason: `Ignore the minus signs for a moment and stretch the arrow to ${m.magProd}.`,
          caption: `Start with sizes alone: {given:${m.absA} × ${m.absB} = ${m.magProd}}.`,
        },
        {
          id: 'div',
          label: 'Divide the sizes',
          math: `\\frac{{given:${m.magProd}}}{{given:${m.absC}}} = {stays:${m.magFinal}}`,
          reason: `Dividing by ${m.absC} shrinks the arrow to length ${m.magFinal}, which stays fixed.`,
          caption: `Divide by ${m.absC} so the arrow settles at size {stays:${m.magFinal}}.`,
        },
        {
          id: 'predict',
          label: 'Predict the sign before turning',
          kind: 'predict-gate',
          math: `{stays:${m.magFinal}}   \\text{with } {moves:${m.negCount}} \\text{ minus sign${m.negCount === 1 ? '' : 's'}}`,
          reason: 'An even number of about-turns faces forward; an odd number faces backward.',
          caption: `Count the {moves:${m.negCount}} minus sign${m.negCount === 1 ? '' : 's'} and predict the final sign.`,
          predict: {
            prompt: 'Will the answer be positive or negative?',
            choices: [
              {
                id: 'pos',
                label: `Positive (+${m.magFinal})`,
                role: isPos ? 'proven' : 'moves',
                isCorrect: isPos,
                feedback: isPos
                  ? `Correct. Two 180° about-turns bring the arrow back to forward (+${m.magFinal}).`
                  : `One minus sign is a single 180° turn, leaving the arrow pointing left (−${m.magFinal}).`,
              },
              {
                id: 'neg',
                label: `Negative (−${m.magFinal})`,
                role: isPos ? 'moves' : 'proven',
                isCorrect: !isPos,
                feedback: !isPos
                  ? `Correct. One 180° about-turn flips the arrow to −${m.magFinal}.`
                  : `Two minus signs make two 180° turns, so the arrow faces forward again (+${m.magFinal}).`,
              },
            ],
          },
        },
        {
          id: 'turns',
          label: `Apply the ${m.negCount === 1 ? 'single minus sign' : 'two minus signs'}`,
          math: turnMath,
          reason: m.negCount === 1
            ? `One minus sign turns the arrow 180° to −${m.magFinal}.`
            : `One minus turns to −${m.magFinal}; the second turns forward to +${m.magFinal}.`,
          caption: m.negCount === 1
            ? `Apply {moves:one about-turn} to land at −${m.magFinal}.`
            : `Apply {moves:two about-turns}: −${m.magFinal} on the first, back to +${m.magFinal} on the second.`,
        },
        {
          id: 'ans',
          label: 'Combine size and direction',
          kind: 'answer',
          math: `${aPart} × ${bPart} ÷ ${cPart} = {proven:${ansStr}}`,
          reason: `Size ${m.magFinal} facing ${dirWord} gives ${ansStr}.`,
          caption: `Size {stays:${m.magFinal}} facing ${dirWord} gives {proven:${ansStr}}.`,
        },
      ],
    };
  }, 3),

  // 1.1 Directed trap (preserved ID + misconceptionIds + ctaLabel)
  defineBoard({
    id: 'ch01-directed-trap',
    chapter: 1,
    sectionCode: '1.1',
    kind: 'mistake',
    schoolTopicCodes: [],
    misconceptionIds: ['sign-of-product', 'dropped-minus'],
    ctaLabel: 'See why −3 − 4 is −7, not +7',
  }, v => {
    const m = ch01Model(v);
    const sStr = `−${Math.abs(m.trapStart)}`;
    const tStr = `−${Math.abs(m.trap)}`;
    const hops = [];
    for (let k = 0; k < m.trapSub; k++) {
      hops.push({ from: m.trapStart - k, to: m.trapStart - k - 1, role: 'moves' });
    }
    return {
      title: `Why ${sStr} − ${m.trapSub} is ${tStr}, not +${m.wrongSign}`,
      sayBack: 'Two minuses make an about-turn only when multiplying or dividing. Subtracting walks left.',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        return drawNumberLine({
          banner: i === 0
            ? `NO MULTIPLYING HERE · WALK ${m.trapSub} LEFT FROM ${sStr}`
            : `LANDED AT ${tStr} (${m.trapSub} FURTHER LEFT)`,
          note: i === 0
            ? `Start at ${sStr} and take ${m.trapSub} steps left (no about-turn)`
            : `${sStr} − ${m.trapSub} = ${tStr}, never +${m.wrongSign}`,
          noteRole: i === 0 ? 'stays' : 'moves',
          min: m.minTick,
          max: m.maxTick,
          ticks: m.ticks,
          plusSign: true,
          highlightTicks: [m.trapStart, m.trap, 0],
          movesTick: m.trap,
          hops,
          points: [
            { at: m.trapStart, role: 'given', label: `Start ${sStr}` },
            { from: m.trapStart, at: m.trap, role: 'moves', label: tStr },
          ],
        }, pose);
      },
      steps: [
        {
          id: 'walk',
          label: `Start at ${sStr} and walk ${m.trapSub} left`,
          kind: 'mistake',
          math: `{given:${sStr}} {moves:− ${m.trapSub}} = {moves:${tStr}}   (not +${m.wrongSign})`,
          reason: `There is no × or ÷ sign. Subtracting ${m.trapSub} moves ${m.trapSub} steps further below zero.`,
          caption: `Start at {given:${sStr}} and walk {moves:${m.trapSub} steps left} to reach {moves:${tStr}}.`,
        },
        {
          id: 'compare',
          label: 'Compare with multiplying',
          kind: 'answer',
          math: `({moves:${sStr}}) × ({moves:−${m.trapSub}}) = {proven:+${m.mulProduct}},   {given:${sStr}} {moves:− ${m.trapSub}} = {moves:${tStr}}`,
          reason: 'About-turns belong to multiplying and dividing; walking belongs to adding and subtracting.',
          caption: `Multiplying turns around to {proven:+${m.mulProduct}}; subtracting walks left to {moves:${tStr}}.`,
        },
      ],
    };
  }, 3),

  // 1.2 Prime factorisation (preserved ID + schoolTopicCodes)
  defineBoard({
    id: 'ch01-primes',
    chapter: 1,
    sectionCode: '1.2',
    kind: 'example',
    schoolTopicCodes: ['1.3', '1.4'],
  }, v => {
    const m = ch01Model(v);
    const pfStr = m.pf.join(' × ');
    const pfA = `${m.bridgeA} = ${m.bridgeSplit.onlyA.concat(m.bridgeSplit.shared).sort((a, b) => a - b).join('×')}`;
    const pfB = `${m.bridgeB} = ${m.bridgeSplit.onlyB.concat(m.bridgeSplit.shared).sort((a, b) => a - b).join('×')}`;
    return {
      title: `Write ${m.primeN} as a product of prime factors`,
      prompt: `Split {given:${m.primeN}} until every branch stops at a {proven:prime number}.`,
      sayBack: 'Every whole number bigger than 1 builds from primes in one unique way.',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        if (i === 3) {
          return drawVenn({
            banner: `PRIME INGREDIENTS ALSO GIVE HCF & LCM OF ${m.bridgeA} AND ${m.bridgeB}`,
            labelA: pfA,
            labelB: pfB,
            onlyA: m.bridgeSplit.onlyA.join(', ') || '1',
            both: m.bridgeSplit.shared.join(', '),
            bothSub: `HCF = ${m.hcf}`,
            onlyB: m.bridgeSplit.onlyB.join(', ') || '1',
            badges: [{ role: 'proven', text: `HCF × LCM = ${m.hcf * m.lcm}` }],
            highlight: 'both',
          }, pose);
        }
        return drawFactorTree({
          banner: `FACTOR TREE FOR ${m.primeN} (RINGED = PRIME)`,
          nodes: [
            { id: 'n0', x: 185, y: 58, label: String(m.primeN), active: i === 0 },
            { id: 'p1', x: 112, y: 120, label: String(m.p1), prime: true, animate: i === 0 },
            { id: 'm1', x: 258, y: 120, label: String(m.mid1), active: i === 1, animate: i === 0 },
            { id: 'p2', x: 188, y: 182, label: String(m.p2), prime: true, visible: i >= 1, animate: i === 1 },
            { id: 'm2', x: 326, y: 182, label: String(m.mid2), active: i === 2, visible: i >= 1, animate: i === 1 },
            { id: 'p3', x: 266, y: 242, label: String(m.p3), prime: true, visible: i >= 2, animate: i === 2 },
            { id: 'p4', x: 382, y: 242, label: String(m.p4), prime: true, visible: i >= 2, animate: i === 2 },
          ],
          edges: [
            { from: 'n0', to: 'p1', animate: i === 0 },
            { from: 'n0', to: 'm1', animate: i === 0 },
            { from: 'm1', to: 'p2', visible: i >= 1, animate: i === 1 },
            { from: 'm1', to: 'm2', visible: i >= 1, animate: i === 1 },
            { from: 'm2', to: 'p3', visible: i >= 2, animate: i === 2 },
            { from: 'm2', to: 'p4', visible: i >= 2, animate: i === 2 },
          ],
          callout: i === 2 ? { kicker: 'ALL PRIME · CHECK', main: pfStr, sub: m.checkStr } : null,
        }, pose);
      },
      steps: [
        {
          id: 's1',
          label: `Split ${m.primeN} by ${m.p1}`,
          math: `{given:${m.primeN}} = {proven:${m.p1}} × {moves:${m.mid1}}`,
          reason: `${m.primeN} is even, so ${m.p1} divides it cleanly.`,
          caption: `Pull out {proven:${m.p1}}: ${m.primeN} breaks into {proven:${m.p1}} and {moves:${m.mid1}}.`,
        },
        {
          id: 's2',
          label: `Split ${m.mid1} by ${m.p2}`,
          math: `{given:${m.mid1}} = {proven:${m.p2}} × {moves:${m.mid2}}`,
          reason: `${m.p2} divides ${m.mid1} cleanly, leaving ${m.mid2}.`,
          caption: `${m.mid1} splits into {proven:${m.p2}} and {moves:${m.mid2}}.`,
        },
        {
          id: 's3',
          label: `Split ${m.mid2} into primes`,
          kind: 'answer',
          math: `{given:${m.primeN}} = {proven:${pfStr}} = {proven:${m.indexForm}}`,
          reason: `${m.mid2} splits into ${m.p3} × ${m.p4}. Check: ${m.checkStr}.`,
          caption: `${m.mid2} splits into {proven:${m.p3} × ${m.p4}}, giving {proven:${m.indexForm} = ${m.primeN}}.`,
        },
        {
          id: 's4',
          label: `Bridge to HCF & LCM of ${m.bridgeA} and ${m.bridgeB}`,
          math: `{proven:HCF} × {stays:LCM} = {proven:${m.hcf}} × {stays:${m.lcm}} = {given:${m.bridgeA * m.bridgeB}}`,
          reason: 'Shared primes give HCF; all primes together give LCM.',
          caption: `${m.bridgeA} and ${m.bridgeB} share {proven:${m.hcf}} and cover {stays:${m.lcm}} together.`,
        },
      ],
    };
  }, 3),

  // 1.3 HCF and LCM — bus depot (NEW)
  defineBoard({
    id: 'ch01-hcf-lcm',
    chapter: 1,
    sectionCode: '1.3',
    kind: 'example',
    schoolTopicCodes: ['1.4'],
  }, v => {
    const m = ch01HcfLcmModel(v);
    const ticks = Array.from(new Set([0, ...m.multA, ...m.multB])).sort((x, y) => x - y);
    return {
      title: `Two ${m.vehicle} leave every ${m.a} and ${m.b} ${m.unit}`,
      prompt: `One leaves every {given:${m.a}} ${m.unit}, the other every {moves:${m.b}}. When do they next leave together?`,
      sayBack: 'The HCF is built from the prime pieces two numbers share, and the LCM from every piece either one needs.',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        if (i === 0) {
          const hops = m.multA.map((val, idx) => ({
            from: idx === 0 ? 0 : m.multA[idx - 1],
            to: val,
            role: 'given',
            label: `+${m.a}`,
          }));
          return drawNumberLine({
            banner: `STEP 1 · ROUTE A DEPARTS AT ${m.multA.join(', ')} MIN`,
            badges: [{ role: 'given', text: `Every ${m.a} min` }],
            min: 0,
            max: m.lcm + 2,
            ticks,
            highlightTicks: [0, m.lcm],
            hops,
            points: m.multA.map(x => ({ at: x, role: 'given' })),
          }, pose);
        }
        if (i === 1) {
          const hops = m.multB.map((val, idx) => ({
            from: idx === 0 ? 0 : m.multB[idx - 1],
            to: val,
            role: 'moves',
            label: `+${m.b}`,
          }));
          return drawNumberLine({
            banner: `STEP 2 · ROUTE B DEPARTS AT ${m.multB.join(', ')} → MEET AT ${m.lcm}`,
            badges: [
              { role: 'moves', text: `Every ${m.b} min` },
              { role: 'proven', text: `First match: ${m.lcm}` },
            ],
            min: 0,
            max: m.lcm + 2,
            ticks,
            highlightTicks: [0, m.lcm],
            provenTick: m.lcm,
            hops,
            points: [{ at: m.lcm, role: 'proven', label: `${m.lcm} min` }],
          }, pose);
        }
        return drawVenn({
          banner: `PRIME CHECK · HCF = ${m.hcf}, LCM = ${m.lcm}`,
          labelA: `${m.a} = ${m.pfA.join('×')}`,
          labelB: `${m.b} = ${m.pfB.join('×')}`,
          onlyA: m.split.onlyA.join(' × ') || '1',
          both: m.split.shared.join(' × '),
          bothSub: `HCF = ${m.hcf}`,
          onlyB: m.split.onlyB.join(' × ') || '1',
          badges: [{ role: 'proven', text: `LCM = ${m.lcm} min` }],
          highlight: 'union',
        }, pose);
      },
      steps: [
        {
          id: 'ma',
          label: `List multiples of ${m.a}`,
          math: `{given:${m.multA.join(', ')}}`,
          reason: `The first route leaves at every multiple of ${m.a} minutes.`,
          caption: `Route A departs at {given:${m.multA.join(', ')}} minutes.`,
        },
        {
          id: 'mb',
          label: `List multiples of ${m.b} to find the first match`,
          math: `{moves:${m.multB.join(', ')}}   ->   {proven:LCM = ${m.lcm}}`,
          reason: `${m.lcm} is the smallest time that sits on both timetables.`,
          caption: `Route B departs at {moves:${m.multB.join(', ')}}. Both meet at {proven:${m.lcm}} minutes.`,
        },
        {
          id: 'venn',
          label: 'Check with the prime-factor Venn diagram',
          kind: 'answer',
          math: `{proven:HCF} = ${m.hcf},   {proven:LCM} = ${m.split.onlyA.concat(m.split.shared, m.split.onlyB).join(' × ')} = {proven:${m.lcm}} \\text{ ${m.unit}}`,
          reason: `Shared primes multiply to HCF (${m.hcf}); every prime in the Venn multiplies to LCM (${m.lcm}).`,
          caption: `They next leave together after {proven:${m.lcm} ${m.unit}}.`,
        },
      ],
    };
  }, 3),

  // 1.3 HCF vs LCM trap (NEW mistake micro-board)
  defineBoard({
    id: 'ch01-hcf-lcm-trap',
    chapter: 1,
    sectionCode: '1.3',
    kind: 'mistake',
    schoolTopicCodes: [],
    misconceptionIds: ['hcf-lcm-swapped', 'lcm-as-product', 'common-factor-left'],
    ctaLabel: 'See why HCF and LCM are opposites',
  }, v => {
    const m = ch01HcfLcmModel(v);
    return {
      title: `Why LCM(${m.a}, ${m.b}) is ${m.lcm}, not ${m.naiveProd}`,
      sayBack: 'HCF fits inside both numbers; LCM holds both numbers without multiplying shared primes twice.',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        return drawBarModel({
          banner: i === 0
            ? `MULTIPLYING ${m.a} × ${m.b} = ${m.naiveProd} COUNTS HCF (${m.hcf}) TWICE`
            : `DIVIDE BY SHARED HCF (${m.hcf}) → TRUE LCM = ${m.lcm}`,
          badges: [
            { role: 'given', text: `HCF = ${m.hcf} (≤ ${m.a})` },
            { role: 'proven', text: `LCM = ${m.lcm} (≥ ${m.b})` },
          ],
          bars: [
            {
              label: `HCF (${m.hcf})`,
              scale: Math.max(0.14, m.hcf / m.naiveProd),
              segments: [{ label: String(m.hcf), role: 'given' }],
            },
            {
              label: `LCM (${m.lcm})`,
              scale: Math.max(0.28, m.lcm / m.naiveProd),
              segments: [{ label: `${m.lcm}`, role: 'proven', active: i >= 1 }],
            },
            {
              label: `${m.a}×${m.b}`,
              scale: 1,
              segments: [{
                label: i === 0 ? `${m.naiveProd} (${m.overshootFactor}× too big)` : `${m.naiveProd} ÷ ${m.hcf} = ${m.lcm}`,
                role: i === 0 ? 'moves' : 'stays',
                active: i === 0,
              }],
            },
          ],
        }, pose);
      },
      steps: [
        {
          id: 'prod',
          label: `Multiplying ${m.a} × ${m.b} counts the shared HCF twice`,
          kind: 'mistake',
          math: `{given:${m.a}} × {moves:${m.b}} = {moves:${m.naiveProd}}  (${m.overshootFactor}× \\text{ too big})`,
          reason: `Because ${m.a} and ${m.b} share HCF = ${m.hcf}, multiplying them puts ${m.hcf} in twice.`,
          caption: `{moves:${m.naiveProd}} is a multiple, not the lowest one, because the shared {given:${m.hcf}} was doubled.`,
        },
        {
          id: 'fix',
          label: 'Keep HCF small and divide out one shared copy for LCM',
          kind: 'answer',
          math: `{given:HCF} = {given:${m.hcf}},   {proven:LCM} = \\frac{${m.a} × ${m.b}}{${m.hcf}} = {proven:${m.lcm}}`,
          reason: `HCF (${m.hcf}) is a factor so it cannot exceed ${m.a}; LCM (${m.lcm}) is a multiple so it is at least ${m.b}.`,
          caption: `Divide ${m.naiveProd} by the shared {given:${m.hcf}} to get {proven:LCM = ${m.lcm}}.`,
        },
      ],
    };
  }, 3),

  // 1.4 Powers (preserved ID)
  defineBoard({
    id: 'ch01-powers',
    chapter: 1,
    sectionCode: '1.4',
    kind: 'example',
    schoolTopicCodes: [],
  }, v => {
    const m = ch01Model(v);
    const b = m.powBase;
    const leftChain = Array.from({ length: m.powM }, () => String(b)).join('×');
    const rightChain = Array.from({ length: m.powN }, () => String(b)).join('×');
    const leftSegs = Array.from({ length: m.powM }, () => ({ label: String(b), role: 'given' }));
    const rightSegs = Array.from({ length: m.powN }, () => ({ label: String(b), role: 'moves' }));
    return {
      title: `Work out ${b}^${m.powM} × ${b}^${m.powN} without expanding everything`,
      prompt: `Count how many {given:${b}s} are multiplied in a row.`,
      sayBack: 'When multiplying powers of the same base, add the exponents.',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        return drawBarModel({
          banner: i < 2
            ? 'WRITE OUT THE MULTIPLYING CHAIN'
            : `${m.powSumExp} COPIES OF ${b} = ${b}^${m.powSumExp} = ${m.powTotal}`,
          badges: [
            { role: 'given', text: `${b}^${m.powM} = ${m.powLeft}` },
            { role: 'moves', text: `${b}^${m.powN} = ${m.powRight}` },
            { role: 'proven', text: `${m.powLeft} × ${m.powRight} = ${m.powTotal}` },
          ],
          bars: [
            { label: `${b}^${m.powM}`, scale: m.powM / m.powSumExp, segments: leftSegs },
            { label: `${b}^${m.powN}`, scale: m.powN / m.powSumExp, segments: rightSegs },
            {
              label: `${b}^${m.powM}×${b}^${m.powN}`,
              scale: 1,
              segments: [
                ...leftSegs.map(s => ({ ...s, animate: i >= 1 })),
                ...rightSegs.map(s => ({ ...s, animate: i >= 1 })),
              ],
              totalLabel: i >= 1 ? `${m.powM} + ${m.powN} = ${m.powSumExp} copies of ${b}` : '',
            },
          ],
        }, pose);
      },
      steps: [
        {
          id: 'p1',
          label: 'Read each power as a chain',
          math: `{given:${b}^${m.powM}} = ${leftChain},   {moves:${b}^${m.powN}} = ${rightChain}`,
          reason: `The small raised number counts how many ${b}s multiply.`,
          caption: `{given:${b}^${m.powM}} is ${m.powM} copies of ${b}, and {moves:${b}^${m.powN}} is ${m.powN} copies.`,
        },
        {
          id: 'p2',
          label: 'Join the two chains',
          math: `{given:${b}^${m.powM}} × {moves:${b}^${m.powN}} = {proven:${b}^{${m.powM}+${m.powN}}} = {proven:${b}^${m.powSumExp}}`,
          reason: `${m.powM} copies followed by ${m.powN} copies makes ${m.powSumExp} in a row.`,
          caption: `Put them end to end: ${m.powM} + ${m.powN} makes {proven:${m.powSumExp} copies of ${b}}.`,
        },
        {
          id: 'p3',
          label: 'Check with real numbers',
          kind: 'answer',
          math: `{given:${m.powLeft}} × {moves:${m.powRight}} = {proven:${m.powTotal}} = {proven:${b}^${m.powSumExp}}`,
          reason: `${m.powLeft} × ${m.powRight} is ${m.powTotal}, matching ${b}^${m.powSumExp} (never ${b}^${m.powProdExp} = ${m.powTrap}).`,
          caption: `${m.powLeft} × ${m.powRight} = {proven:${m.powTotal}}, matching {proven:${b}^${m.powSumExp}}.`,
        },
      ],
    };
  }, 3),

  // 1.4 Powers trap (preserved ID + predict-gate + misconceptionIds + ctaLabel)
  defineBoard({
    id: 'ch01-powers-trap',
    chapter: 1,
    sectionCode: '1.4',
    kind: 'mistake',
    schoolTopicCodes: [],
    misconceptionIds: ['power-as-multiply'],
    ctaLabel: 'See why 2³ × 2⁴ is 2⁷, not 2¹²',
  }, v => {
    const m = ch01Model(v);
    const b = m.powBase;
    return {
      title: `Why ${b}^${m.powM} × ${b}^${m.powN} is ${b}^${m.powSumExp}, not ${b}^${m.powProdExp}`,
      sayBack: 'Multiplying powers of the same base joins the two chains, so you add exponents instead of multiplying them.',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        return drawBarModel({
          banner: i < 2
            ? `MULTIPLYING EXPONENTS GIVES ${b}^${m.powProdExp} = ${m.powTrap} (${m.powRatio}× TOO BIG)`
            : `ADDING EXPONENTS GIVES ${b}^${m.powSumExp} = ${m.powTotal} = ${m.powLeft} × ${m.powRight}`,
          bars: [
            {
              label: `${b}^${m.powM} × ${b}^${m.powN}`,
              scale: m.powSumExp / m.powProdExp,
              segments: [
                { weight: m.powM, label: `${m.powM} copies`, role: 'given' },
                { weight: m.powN, label: `${m.powN} copies`, role: 'proven', active: i >= 2 },
              ],
              totalLabel: `${m.powSumExp} copies = ${m.powTotal}`,
            },
            {
              label: `${b}^${m.powProdExp} (wrong)`,
              scale: 1,
              segments: [{
                weight: m.powProdExp,
                label: i < 2 ? `${m.powProdExp} copies = ${m.powTrap}` : `${m.powRatio}× too big`,
                role: 'moves',
                active: i === 0,
              }],
            },
          ],
        }, pose);
      },
      steps: [
        {
          id: 'pt1',
          label: `Multiplying exponents gives ${m.powTrap} instead of ${m.powTotal}`,
          kind: 'mistake',
          math: `${b}^{${m.powM}×${m.powN}} = {moves:${b}^{${m.powProdExp}}} = {moves:${m.powTrap}} ≠ ${m.powLeft} × ${m.powRight}`,
          reason: `${m.powM} copies followed by ${m.powN} copies makes ${m.powSumExp} copies, not ${m.powProdExp}.`,
          caption: `Multiplying ${m.powM} × ${m.powN} gives {moves:${b}^${m.powProdExp} = ${m.powTrap}}, far above ${m.powTotal}.`,
        },
        {
          id: 'predict',
          label: 'Predict what happens to the exponents',
          kind: 'predict-gate',
          math: `{given:${b}^${m.powM}} × {moves:${b}^${m.powN}} = ${b}^{?}`,
          reason: 'Joining two chains of the same base counts how many factors stand in line.',
          caption: `Choose the true exponent for {given:${b}^${m.powM}} × {moves:${b}^${m.powN}}.`,
          predict: {
            prompt: `What is the exponent of ${b}^${m.powM} × ${b}^${m.powN}?`,
            choices: [
              {
                id: 'add',
                label: `${m.powSumExp} (add ${m.powM} + ${m.powN})`,
                role: 'proven',
                isCorrect: true,
                feedback: `Yes. Putting ${m.powM} and ${m.powN} copies in a row gives ${m.powSumExp} copies.`,
              },
              {
                id: 'mul',
                label: `${m.powProdExp} (multiply ${m.powM} × ${m.powN})`,
                role: 'moves',
                isCorrect: false,
                feedback: `Multiplying exponents belongs to (${b}^${m.powM})^${m.powN}, not ${b}^${m.powM} × ${b}^${m.powN}.`,
              },
            ],
          },
        },
        {
          id: 'pt2',
          label: 'Add the exponents instead',
          kind: 'answer',
          math: `{given:${b}^${m.powM}} × {moves:${b}^${m.powN}} = ${b}^{${m.powM}+${m.powN}} = {proven:${b}^${m.powSumExp}} = {proven:${m.powTotal}}`,
          reason: `Count the copies end to end: ${m.powM} + ${m.powN} = ${m.powSumExp}.`,
          caption: `Joining both chains gives {proven:${b}^${m.powSumExp} = ${m.powTotal}}.`,
        },
      ],
    };
  }, 3),

  // 1.5 Surds — trap √N between consecutive integers (NEW + predict-gate)
  defineBoard({
    id: 'ch01-surds',
    chapter: 1,
    sectionCode: '1.5',
    kind: 'example',
    schoolTopicCodes: [],
  }, v => {
    const m = ch01SurdsModel(v);
    const closerLo = m.closer === m.lo;
    return {
      title: `Locate √${m.n} between two whole numbers`,
      prompt: `Find the two {given:square numbers} on either side of {moves:${m.n}} to trap √${m.n} on the number line.`,
      sayBack: 'A square root asks what number times itself gives this one, and nearby squares trap it on the number line.',
      renderDiagram(pose) {
        const i = pose.stepIndex;
        const min = m.lo - 1;
        const max = m.hi + 1;
        const ticks = [m.lo - 1, m.lo, m.hi, m.hi + 1];
        const pts = i === 0
          ? [{ at: m.lo, role: 'given', label: `${m.lo} (sq ${m.loSq})` }, { at: m.hi, role: 'moves', label: `${m.hi} (sq ${m.hiSq})` }]
          : i === 1
            ? [{ at: m.lo, role: 'given', label: `${m.lo}` }, { at: m.hi, role: 'moves', label: `${m.hi}` }, { at: (m.lo + m.hi) / 2, role: 'stays', label: `√${m.n} ?` }]
            : [{ at: m.lo, role: 'given', label: `${m.lo}` }, { at: m.hi, role: 'moves', label: `${m.hi}` }, { from: (m.lo + m.hi) / 2, at: m.val, role: 'proven', label: `√${m.n} ≈ ${m.val}` }];
        return drawNumberLine({
          banner: i === 0
            ? `STEP 1 · TRAP ${m.n} BETWEEN ${m.lo}² = ${m.loSq} AND ${m.hi}² = ${m.hiSq}`
            : i === 1
              ? `PREDICT · IS √${m.n} CLOSER TO ${m.lo} OR ${m.hi}?`
              : `FINAL · √${m.n} ≈ ${m.val} (CLOSER TO ${m.closer})`,
          badges: [
            { role: 'given', text: `${m.lo}² = ${m.loSq}` },
            { role: 'moves', text: `${m.hi}² = ${m.hiSq}` },
          ],
          min,
          max,
          ticks,
          highlightTicks: [m.lo, m.hi],
          points: pts,
        }, pose);
      },
      steps: [
        {
          id: 'squares',
          label: `Bracket ${m.n} between two perfect squares`,
          math: `{given:${m.lo}^2 = ${m.loSq}} < {stays:${m.n}} < {moves:${m.hi}^2 = ${m.hiSq}}`,
          reason: `${m.n} sits between ${m.loSq} and ${m.hiSq}, so its square root sits between ${m.lo} and ${m.hi}.`,
          caption: `Since {given:${m.loSq}} < ${m.n} < {moves:${m.hiSq}}, √${m.n} lies between ${m.lo} and ${m.hi}.`,
        },
        {
          id: 'predict',
          label: `Predict whether √${m.n} is closer to ${m.lo} or ${m.hi}`,
          kind: 'predict-gate',
          math: `${m.n} − ${m.loSq} = {given:${m.distLo}},   ${m.hiSq} − ${m.n} = {moves:${m.distHi}}`,
          reason: `Compare how far ${m.n} sits from ${m.loSq} and from ${m.hiSq}.`,
          caption: `Look at the two gaps ({given:${m.distLo}} vs {moves:${m.distHi}}) and predict which end √${m.n} hugs.`,
          predict: {
            prompt: `Which whole number is √${m.n} closer to?`,
            choices: [
              {
                id: 'lo',
                label: `Closer to ${m.lo}`,
                role: closerLo ? 'proven' : 'moves',
                isCorrect: closerLo,
                feedback: closerLo
                  ? `Yes. ${m.n} is only ${m.distLo} above ${m.loSq}, so √${m.n} ≈ ${m.val} hugs ${m.lo}.`
                  : `Check the gaps: ${m.n} is ${m.distHi} below ${m.hiSq} but ${m.distLo} above ${m.loSq}.`,
              },
              {
                id: 'hi',
                label: `Closer to ${m.hi}`,
                role: closerLo ? 'moves' : 'proven',
                isCorrect: !closerLo,
                feedback: !closerLo
                  ? `Yes. ${m.n} is only ${m.distHi} below ${m.hiSq}, so √${m.n} ≈ ${m.val} hugs ${m.hi}.`
                  : `Check the gaps: ${m.n} is only ${m.distLo} above ${m.loSq}, far closer to ${m.lo}.`,
              },
            ],
          },
        },
        {
          id: 'place',
          label: `Place √${m.n} on the number line`,
          kind: 'answer',
          math: `{given:${m.lo}} < \\sqrt{{stays:${m.n}}} < {moves:${m.hi}}   (\\sqrt{${m.n}} ≈ {proven:${m.val}})`,
          reason: `${m.n} is not a perfect square, so √${m.n} is an irrational number near ${m.val}.`,
          caption: `√${m.n} sits between {given:${m.lo}} and {moves:${m.hi}}, near {proven:${m.val}}.`,
        },
      ],
    };
  }, 3),
];
