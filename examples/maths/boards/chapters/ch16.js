// Chapter 16 worked-example & misconception micro-boards (Bayes — Updating a Belief).
import { drawAreaBox, drawBarModel } from '@saxster/atlas/board_diagrams.js';
import { defineBoard } from './factory.js';
import { ch16ConditionalModel, ch16FalseAlarmsModel, ch16Model } from '../models/vol4.js';

export const CH16_BOARDS = [
  defineBoard(
    {
      id: 'ch16-conditional-table',
      chapter: 16,
      sectionCode: '16.1',
      kind: 'example',
      schoolTopicCodes: [],
    },
    v => {
      const m = ch16ConditionalModel(v);
      return {
        title: `Shrink the denominator for P(${m.labelB} | ${m.labelA})`,
        prompt: `In a two-way table, {given:${m.groupA} students} do ${m.labelA}, and {proven:${m.both}} of them also do ${m.labelB}.`,
        sayBack: 'Conditional probability P(A | B) shrinks the denominator to only the cases where B happened.',
        renderDiagram(pose) {
          const i = pose.stepIndex;
          return drawAreaBox({
            banner: i === 0
              ? `ALL ${m.total} STUDENTS IN THE TWO-WAY TABLE`
              : (i === 1
                ? `CLUE: ${m.labelA.toUpperCase()} ONLY → DENOMINATOR SHRINKS FROM ${m.total} TO ${m.groupA}`
                : `INSIDE ${m.labelA.toUpperCase()}: ${m.both} OF ${m.groupA} DO ${m.labelB.toUpperCase()} = ${m.pNum}/${m.pDen}`),
            cols: [
              { label: `${m.labelA} (${m.groupA})`, weight: 1.2, role: 'given' },
              { label: `No ${m.labelA} (${m.notA})`, weight: 1.2, role: 'muted' },
            ],
            rows: [
              { label: m.labelB, weight: 1, role: 'proven' },
              { label: `No ${m.labelB}`, weight: 1, role: 'muted' },
            ],
            cells: [
              { label: `${m.both} both`, role: 'proven', active: i >= 2 },
              { label: `${m.onlyB}`, role: 'muted', hidden: i >= 1, crossed: i >= 1 },
              { label: `${m.onlyA} only`, role: 'given', active: i === 1 },
              { label: `${m.neither}`, role: 'muted', hidden: i >= 1, crossed: i >= 1 },
            ],
          }, pose);
        },
        steps: [
          {
            id: 'ct1',
            label: 'Read the full two-way table first',
            math: `\\text{Total} = {given:${m.total}},   \\text{${m.labelA}} = {given:${m.groupA}},   \\text{Both} = {proven:${m.both}}`,
            reason: `Before hearing any clue, the sample space has all ${m.total} students.`,
            caption: `Across the whole group of ${m.total} students, {given:${m.groupA}} do ${m.labelA} and {proven:${m.both}} do both.`,
          },
          {
            id: 'ct2',
            label: `Cross out everyone outside ${m.labelA}`,
            math: `\\text{New denominator} = {given:${m.groupA}} \\text{ (${m.labelA} players)}`,
            reason: `Knowing the student does ${m.labelA} rules out the ${m.notA} students outside that column.`,
            caption: `The clue narrows the world from ${m.total} down to the {given:${m.groupA}} students in ${m.labelA}.`,
          },
          {
            id: 'ct3',
            label: `Count ${m.labelB} inside the narrowed group`,
            kind: 'answer',
            math: `P(\\text{${m.labelB}} \\mid \\text{${m.labelA}}) = \\frac{{proven:${m.both}}}{{given:${m.groupA}}} = \\frac{{proven:${m.pNum}}}{${m.pDen}}`,
            reason: `${m.both} out of those ${m.groupA} students also do ${m.labelB}, simplifying to ${m.pNum}/${m.pDen}.`,
            caption: `Given ${m.labelA}, the chance of ${m.labelB} is ${m.both} ÷ ${m.groupA} = {proven:${m.pNum}/${m.pDen}}.`,
          },
        ],
      };
    },
    3,
  ),

  defineBoard(
    {
      id: 'ch16-false-alarms',
      chapter: 16,
      sectionCode: '16.2',
      kind: 'example',
      schoolTopicCodes: [],
    },
    v => {
      const m = ch16FalseAlarmsModel(v);
      return {
        title: `Count false alarms among ${m.healthy} healthy people`,
        prompt: `A test has {given:${m.specPct}% specificity} on {given:${m.healthy} healthy people}. How many still get a false alarm?`,
        sayBack: 'Specificity measures true clears among healthy people; the remaining healthy percentage produces false alarms.',
        renderDiagram(pose) {
          const i = pose.stepIndex;
          return drawBarModel({
            banner: i === 0
              ? `${m.specPct}% SPECIFICITY CLEARS ${m.trueNeg} OF ${m.healthy} HEALTHY PEOPLE`
              : `REMAINING ${m.fpPct}% OF ${m.healthy} = ${m.falsePos} FALSE POSITIVES`,
            bars: [
              {
                label: `Healthy (${m.healthy})`,
                segments: [
                  { weight: m.trueNeg, label: `${m.trueNeg} test − (${m.specPct}%)`, role: 'given', active: i === 0 },
                  { weight: Math.max(m.falsePos, m.healthy * 0.12), label: i >= 1 ? `${m.falsePos} false +` : '?', role: 'moves', active: i >= 1 },
                ],
              },
              {
                label: 'False alarms',
                scale: 0.42,
                segments: [
                  { weight: m.falsePos, label: i >= 1 ? `${m.falsePos} healthy flagged +` : '?', role: 'moves', animate: i >= 1, active: i >= 1 },
                ],
              },
            ],
          }, pose);
        },
        steps: [
          {
            id: 'fa1',
            label: 'Find how many healthy people test negative',
            math: `{given:${m.specPct}\\%} × ${m.healthy} = {given:${m.trueNeg}} \\text{ true negatives}`,
            reason: `Specificity (${m.specPct}%) tells what fraction of healthy people are cleared accurately.`,
            caption: `At ${m.specPct}% specificity, {given:${m.trueNeg} of ${m.healthy}} healthy people test negative.`,
          },
          {
            id: 'fa2',
            label: 'Count the remaining false positives',
            kind: 'answer',
            math: `{moves:${m.fpPct}\\%} × ${m.healthy} = ${m.healthy} − ${m.trueNeg} = {proven:${m.falsePos}} \\text{ false alarms}`,
            reason: `Even a tiny ${m.fpPct}% error rate generates ${m.falsePos} false alarms across ${m.healthy} healthy people.`,
            caption: `The remaining ${m.fpPct}% of ${m.healthy} gives {proven:${m.falsePos} false positives}.`,
          },
        ],
      };
    },
    3,
  ),

  defineBoard(
    {
      id: 'ch16-baserate-trap',
      chapter: 16,
      sectionCode: '16.2',
      kind: 'mistake',
      schoolTopicCodes: [],
      misconceptionIds: ['conditional-reversed', 'wrong-total'],
      ctaLabel: 'See why 95% accurate is not 95% chance',
    },
    v => {
      const m = ch16Model(v);
      const postStr = m.posteriorPct.toFixed(1);
      return {
        title: `Why "${m.accPct}% accurate" does not mean ${m.accPct}% chance you have it`,
        sayBack: 'A test’s accuracy ignores how rare the condition is—always check the base rate first.',
        renderDiagram(pose) {
          const i = pose.stepIndex;
          return drawBarModel({
            banner: i === 0
              ? `IGNORING RARITY GUESSES ${m.accPct}% — FAR TOO HIGH`
              : `COUNTING REAL POSITIVES: ${m.truePos} OF ${m.allPos} ≈ ${postStr}% ✓`,
            bars: [
              {
                label: `${m.accPct}% Guess`,
                segments: [
                  { weight: m.accPct, label: `${m.accPct}%? (ignores base rate)`, role: 'moves', active: i === 0 },
                  { weight: m.errPct, label: '', role: 'muted' },
                ],
              },
              {
                label: 'Positive room',
                segments: [
                  { weight: m.truePos, label: String(m.truePos), role: 'proven', active: i >= 1 },
                  { weight: m.falsePos, label: `${m.falsePos} false alarms`, role: 'stays', active: i >= 1 },
                ],
                totalLabel: i >= 1 ? `Only ${postStr}% true positive` : '',
              },
            ],
          }, pose);
        },
        steps: [
          {
            id: 'brt1',
            label: 'Test accuracy is not the chance you are sick',
            kind: 'mistake',
            math: `P(\\text{test}+ \\mid \\text{sick}) = ${m.accPct}\\%  !=  P(\\text{sick} \\mid \\text{test}+)`,
            reason: 'Those two questions reverse the condition when the healthy crowd is huge.',
            caption: `${m.accPct}% is the chance a sick person tests positive—not the reverse.`,
          },
          {
            id: 'brt2',
            label: `Include the rarity (${m.prevPct}% base rate)`,
            kind: 'answer',
            math: `P(\\text{sick} \\mid \\text{test}+) = \\frac{${m.truePos}}{${m.allPos}} ≈ {proven:${postStr}\\%}`,
            reason: 'Counting real people in a 1,000-person square protects you from base-rate neglect.',
            caption: `Including the ${m.prevPct}% rarity drops the real chance to {proven:${postStr}%}.`,
          },
        ],
      };
    },
    3,
  ),

  defineBoard(
    {
      id: 'ch16-bayes-square',
      chapter: 16,
      sectionCode: '16.3',
      kind: 'example',
      schoolTopicCodes: ['15.4'],
    },
    v => {
      const m = ch16Model(v);
      const postStr = m.posteriorPct.toFixed(1);
      return {
        title: `Why a ${m.accPct}% test on a rare condition is right ~${Math.round(m.posteriorPct)}% of the time`,
        prompt: `Picture {given:1,000 people}: only {proven:${m.sick}} have the condition, while {moves:${m.well}} are healthy.`,
        sayBack: 'Count inside the positive room: rare true hits can be outnumbered by false alarms from the healthy crowd.',
        renderDiagram(pose) {
          const i = pose.stepIndex;
          return drawAreaBox({
            banner: i === 0
              ? `1,000 PEOPLE: ${m.sick} SICK (${m.prevPct}%) vs ${m.well} HEALTHY (${100 - m.prevPct}%)`
              : (i < 3
                ? `POSITIVE ROOM: ${m.truePos} TRUE + ${m.falsePos} FALSE = ${m.allPos} POSITIVE TESTS`
                : `INSIDE POSITIVE ROOM: ${m.truePos} ÷ ${m.allPos} ≈ ${postStr}%`),
            cols: [
              { label: `Sick (${m.sick})`, weight: 1.35, role: 'proven' },
              { label: `Healthy (${m.well})`, weight: 2.15, role: 'given' },
            ],
            rows: [
              { label: 'Test +', weight: 1, role: 'moves' },
              { label: 'Test −', weight: 1.6, role: 'muted' },
            ],
            cells: [
              { label: `${m.truePos} true +`, role: 'proven', active: i >= 1 },
              { label: `${m.falsePos} false +`, role: 'moves', active: i >= 1 },
              { label: `${m.falseNeg} missed`, role: 'muted', hidden: i >= 1 },
              { label: `${m.trueNeg} true −`, role: 'given', hidden: i >= 1 },
            ],
          }, pose);
        },
        steps: [
          {
            id: 'by1',
            label: 'Split 1,000 people by how rare it is',
            math: `{proven:${m.sick} \\text{ sick}}   (${m.prevPct}\\%),   {given:${m.well} \\text{ healthy}}   (${100 - m.prevPct}\\%)`,
            reason: `At ${m.prevPct}% prevalence, almost everyone taking the test is healthy.`,
            caption: `Out of 1,000 people, {proven:${m.sick}} have it and {given:${m.well}} do not.`,
          },
          {
            id: 'by2',
            label: 'Count everyone who tests positive',
            math: `{proven:${m.truePos}} + {moves:${m.falsePos}} = {stays:${m.allPos}} \\text{ positive tests}`,
            reason: `${m.accPct}% of ${m.sick} gives ${m.truePos} true hits; ${m.errPct}% errors on ${m.well} gives ${m.falsePos} false alarms.`,
            caption: `${m.errPct}% false alarms on ${m.well} healthy people creates {moves:${m.falsePos} false positives}.`,
          },
          {
            id: 'by-pred',
            label: 'Predict your real chance after testing positive',
            kind: 'predict-gate',
            math: `P(\\text{sick} \\mid \\text{test}+) = \\frac{{proven:${m.truePos}}}{{stays:${m.allPos}}} ≈ ?`,
            reason: 'Compare the true positives against everyone standing in the positive room.',
            caption: `There are ${m.truePos} true hits and ${m.falsePos} false alarms. Estimate the real chance.`,
            predict: {
              prompt: 'Given a positive test, roughly what is your chance of having the condition?',
              choices: [
                {
                  id: 'high',
                  label: `Close to ${m.accPct}%`,
                  role: 'moves',
                  isCorrect: false,
                  feedback: `${m.accPct}% ignores the ${m.falsePos} false alarms from the ${m.well} healthy people.`,
                },
                {
                  id: 'half',
                  label: 'Around 50%',
                  role: 'stays',
                  isCorrect: false,
                  feedback: `False alarms (${m.falsePos}) outnumber true positives (${m.truePos}), pulling the chance below half.`,
                },
                {
                  id: 'true-share',
                  label: `About ${postStr}% (${m.truePos} of ${m.allPos})`,
                  role: 'proven',
                  isCorrect: true,
                  feedback: `Right — inside the positive room, only ${m.truePos} of ${m.allPos} truly have it.`,
                },
              ],
            },
          },
          {
            id: 'by3',
            label: 'Count inside the positive room',
            kind: 'answer',
            math: `\\frac{{proven:${m.truePos}}}{{stays:${m.allPos}}} ≈ {proven:${postStr}\\%}`,
            reason: 'Most positive results come from false alarms in the much larger healthy crowd.',
            caption: `Inside the positive room, only {proven:${m.truePos} of ${m.allPos} (≈ ${postStr}%)} truly have it.`,
          },
        ],
      };
    },
    3,
  ),
];
