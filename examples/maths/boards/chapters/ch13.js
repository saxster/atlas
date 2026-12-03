// Chapter 13 worked-example & misconception micro-boards (Samples You Can Trust).
import { drawBarModel, drawPegboardBell } from '@saxster/atlas/board_diagrams.js';
import { defineBoard } from './factory.js';
import {
  ch13RandomSampleModel,
  ch13BiasTrapModel,
  ch13Model,
  ch13RootNWobbleModel,
} from '../models/vol4.js';

export const CH13_BOARDS = [
  defineBoard(
    {
      id: 'ch13-random-sample',
      chapter: 13,
      sectionCode: '13.1',
      kind: 'example',
      schoolTopicCodes: [],
    },
    v => {
      const m = ch13RandomSampleModel(v);
      return {
        title: `Draw a random sample of ${m.sample} from ${m.pop} ${m.item}`,
        prompt: `Number all {given:${m.pop} ${m.item}} in the ${m.place}, then let a computer pick {proven:${m.sample}} numbers with equal chance.`,
        sayBack: 'The population is the whole group, a sample is the part tested, and random sampling gives equal chance.',
        renderDiagram(pose) {
          const i = pose.stepIndex;
          return drawBarModel({
            banner: i === 0
              ? `POPULATION: ${m.pop} ${m.item.toUpperCase()} → SAMPLE: ${m.sample} CHOSEN`
              : `EQUAL CHANCE PER PERSON: ${m.sample} / ${m.pop} = ${m.num}/${m.den} (${m.pct}%)`,
            bars: [
              {
                label: `Population (${m.pop})`,
                segments: [
                  { weight: m.sample, label: `${m.sample}`, role: 'proven', active: i >= 1 },
                  { weight: m.rest, label: `Remaining ${m.rest} ${m.item}`, role: 'given', active: i === 0 },
                ],
              },
              {
                label: `Sample (${m.sample})`,
                scale: 0.45,
                segments: [
                  { weight: m.sample, label: i >= 1 ? `${m.num}/${m.den} (${m.pct}%) each` : `${m.sample} random`, role: 'proven', animate: i >= 1, active: i >= 1 },
                ],
              },
            ],
          }, pose);
        },
        steps: [
          {
            id: 'rs1',
            label: 'Identify the population and the sample',
            math: `\\text{Population} = {given:${m.pop}},   \\text{Sample} = {proven:${m.sample}}`,
            reason: `All ${m.pop} ${m.item} form the population; the ${m.sample} selected form the sample.`,
            caption: `The whole ${m.place} of {given:${m.pop} ${m.item}} is the population, and {proven:${m.sample}} is the sample.`,
          },
          {
            id: 'rs2',
            label: 'Check each person’s chance of being picked',
            kind: 'answer',
            math: `\\frac{{proven:${m.sample}}}{{given:${m.pop}}} = \\frac{{proven:${m.num}}}{${m.den}} = {proven:${m.pct}\\%}`,
            reason: `Every number from 1 to ${m.pop} has the exact same ${m.num} in ${m.den} chance.`,
            caption: `A computer draw gives every person the same {proven:${m.num}/${m.den} (${m.pct}%)} chance.`,
          },
        ],
      };
    },
    3,
  ),

  defineBoard(
    {
      id: 'ch13-bias-trap',
      chapter: 13,
      sectionCode: '13.1',
      kind: 'mistake',
      schoolTopicCodes: [],
      misconceptionIds: ['equal-split'],
      ctaLabel: 'See why a bigger biased sample still misleads',
    },
    v => {
      const m = ch13BiasTrapModel(v);
      return {
        title: 'Why a bigger biased sample still misleads you',
        sayBack: `Asking ${m.biasedN} people in one biased place loses to asking ${m.randomN} chosen at random.`,
        renderDiagram(pose) {
          const i = pose.stepIndex;
          return drawBarModel({
            banner: i === 0
              ? `${m.biasedN} ASKED AT A ${m.spot.toUpperCase()} → SKEWED`
              : `${m.randomN} CHOSEN AT RANDOM ACROSS ${m.group.toUpperCase()} → FAIR PICTURE ✓`,
            bars: [
              {
                label: `${m.biasedN} Biased`,
                segments: [
                  { weight: m.biasedYes, label: `${m.biasedPct}% ${m.topic}`, role: 'moves', active: i === 0 },
                  { weight: m.biasedNo, label: `${m.biasedOtherPct}%`, role: 'muted' },
                ],
              },
              {
                label: `${m.randomN} Random`,
                segments: [
                  { weight: m.randomYes, label: `${m.randomPct}% ${m.topic}`, role: 'proven', active: i >= 1 },
                  { weight: m.randomNo, label: `${m.randomOtherPct}% other`, role: 'given' },
                ],
              },
            ],
          }, pose);
        },
        steps: [
          {
            id: 'bt1',
            label: 'Bigger size cannot fix a skewed starting place',
            kind: 'mistake',
            math: `{moves:${m.biasedN} \\text{ at ${m.spot}}} -> {moves:${m.biasedPct}\\% \\text{ distorted}}`,
            reason: 'More biased answers only repeat the same bias louder.',
            caption: `Surveying ${m.biasedN} people at a ${m.spot} exaggerates ${m.topic} to {moves:${m.biasedPct}%}.`,
          },
          {
            id: 'bt2',
            label: 'Randomness beats raw size',
            kind: 'answer',
            math: `{proven:${m.randomN} \\text{ random}} -> {proven:${m.randomPct}\\% \\text{ honest slice}}`,
            reason: `Give every person in the ${m.group} an equal chance of being chosen.`,
            caption: `A {proven:random sample of ${m.randomN}} reflects the whole ${m.group} honestly.`,
          },
        ],
      };
    },
    3,
  ),

  defineBoard(
    {
      id: 'ch13-stratified',
      chapter: 13,
      sectionCode: '13.2',
      kind: 'example',
      schoolTopicCodes: ['4.2'],
    },
    v => {
      const m = ch13Model(v);
      return {
        title: `Pick a fair stratified sample of ${m.sample} students`,
        prompt: `${m.groupLabel} is {given:${m.year8} of ${m.pop}} students—so ${m.groupLabel} gets that same share of the {moves:${m.sample}-person sample}.`,
        sayBack: 'Match each group’s fraction of the whole school inside your sample.',
        renderDiagram(pose) {
          const i = pose.stepIndex;
          return drawBarModel({
            banner: i === 0
              ? `${m.groupLabel.toUpperCase()} IS ${m.year8} / ${m.pop} = ${m.pct}% OF THE SCHOOL`
              : `${m.pct}% OF ${m.sample} SAMPLE SPOTS = ${m.y8Pick} ${m.groupLabel.toUpperCase()} STUDENTS`,
            bars: [
              {
                label: `School (${m.pop})`,
                segments: [
                  { weight: m.year8, label: `${m.groupLabel}: ${m.year8}`, role: 'given', active: true },
                  { weight: m.otherPop, label: `Other years: ${m.otherPop}`, role: 'muted' },
                ],
              },
              {
                label: `Sample (${m.sample})`,
                segments: [
                  { weight: m.y8Pick, label: i >= 1 ? `Pick ${m.y8Pick}` : '?', role: 'proven', animate: i >= 1, active: i >= 1 },
                  { weight: m.otherPick, label: `Others: ${m.otherPick}`, role: 'muted' },
                ],
              },
            ],
          }, pose);
        },
        steps: [
          {
            id: 'st1',
            label: `Find ${m.groupLabel}’s fraction of the school`,
            math: `\\frac{{given:${m.year8}}}{${m.pop}} = \\frac{${m.fracNum}}{${m.fracDen}} = {given:${m.pct}\\%}`,
            reason: `${m.year8} out of ${m.pop} students simplifies to ${m.fracNum}/${m.fracDen} of the school.`,
            caption: `${m.groupLabel} makes up {given:${m.year8} / ${m.pop} = ${m.pct}%} of the school.`,
          },
          {
            id: 'st2',
            label: `Take the same fraction of the ${m.sample} sample spots`,
            kind: 'answer',
            math: `\\frac{${m.fracNum}}{${m.fracDen}} × {moves:${m.sample}} = {proven:${m.y8Pick}}`,
            reason: `${m.y8Pick} out of ${m.sample} is also ${m.pct}%, so every group is represented fairly.`,
            caption: `Pick {proven:${m.y8Pick}} students from ${m.groupLabel} to match their exact share.`,
          },
        ],
      };
    },
    3,
  ),

  defineBoard(
    {
      id: 'ch13-survivorship',
      chapter: 13,
      sectionCode: '13.3',
      kind: 'example',
      schoolTopicCodes: [],
    },
    v => {
      const m = ch13Model(v);
      return {
        title: 'Why the missing planes hold the real clue',
        prompt: `Returning planes show {given:${m.survivedHits} wing hits} and {moves:${m.engineHits} engine hits}—where should the armour go?`,
        sayBack: 'Always ask who is missing from the data before trusting what survives.',
        renderDiagram(pose) {
          const i = pose.stepIndex;
          return drawBarModel({
            banner: i < 2
              ? `RETURNING PLANES: ${m.survivedHits} WING HITS vs ${m.engineHits} ENGINE HITS`
              : 'ARMOUR THE ENGINE — PLANES HIT THERE DID NOT RETURN',
            bars: [
              {
                label: 'Wing hits',
                segments: [{ weight: m.survivedHits, label: `${m.survivedHits} returned safely`, role: 'given', active: i === 0 }],
              },
              {
                label: 'Engine hits',
                scale: 0.78,
                segments: [
                  { weight: m.engineHits, label: String(m.engineHits), role: 'stays' },
                  { weight: m.missingHits, label: i >= 2 ? 'Missing planes (fatal)' : '?', role: 'moves', animate: i >= 2, active: i >= 2 },
                ],
              },
            ],
          }, pose);
        },
        steps: [
          {
            id: 'sv1',
            label: 'Count hits on the planes that made it home',
            math: `{given:${m.survivedHits}\\text{ wing hits}},   {stays:${m.engineHits}\\text{ engine hits}}`,
            reason: 'Looking only at survivors makes the wings look most vulnerable.',
            caption: `Planes that flew home have {given:${m.survivedHits} wing hits} and only {stays:${m.engineHits} engine hits}.`,
          },
          {
            id: 'sv-pred',
            label: 'Predict where extra armour helps most',
            kind: 'predict-gate',
            math: `\\text{Armour where? }   {given:\\text{Wings}}   \\text{ or }   {proven:\\text{Engines}}`,
            reason: 'Think about which planes never reached the runway.',
            caption: 'Pause and choose where the armour belongs before revealing the missing data.',
            predict: {
              prompt: 'Where should the extra armour go?',
              choices: [
                {
                  id: 'wings',
                  label: `On the wings (${m.survivedHits} hits seen)`,
                  role: 'given',
                  isCorrect: false,
                  feedback: 'Planes hit on the wings still flew home safely.',
                },
                {
                  id: 'engines',
                  label: `On the engines (${m.engineHits} hits seen)`,
                  role: 'proven',
                  isCorrect: true,
                  feedback: 'Right — planes hit in the engine rarely made it back.',
                },
                {
                  id: 'equal',
                  label: 'Spread evenly over the whole plane',
                  role: 'stays',
                  isCorrect: false,
                  feedback: 'Spreading armour everywhere wastes weight on survivable spots.',
                },
              ],
            },
          },
          {
            id: 'sv2',
            label: 'Account for the planes missing from the runway',
            kind: 'answer',
            math: `{proven:\\text{Armour the engines}}   (\\text{missing data bias})`,
            reason: 'Wing hits let planes fly home; engine hits brought planes down.',
            caption: 'Put armour on the {proven:engines}, because planes hit there never came back.',
          },
        ],
      };
    },
    3,
  ),

  defineBoard(
    {
      id: 'ch13-root-n-wobble',
      chapter: 13,
      sectionCode: '13.4',
      kind: 'example',
      schoolTopicCodes: [],
    },
    v => {
      const m = ch13RootNWobbleModel(v);
      const quarterErr = Number((m.se1 / 4).toFixed(2));
      return {
        title: `Why ${m.ratio}× the sample halves the standard error`,
        prompt: `With spread {given:σ = ${m.sigma} ${m.unit}}, compare standard error for {moves:n = ${m.n1}} and {proven:n = ${m.n2}}.`,
        sayBack: 'Standard error is σ ÷ √n, so four times the sample size cuts the typical error in half.',
        renderDiagram(pose) {
          const i = pose.stepIndex;
          const tight = i >= 2;
          return drawPegboardBell({
            banner: tight
              ? `n = ${m.n2}: SE = ${m.sigma} ÷ √${m.n2} = ${m.se2} ${m.unit} (HALF THE WOBBLE)`
              : `n = ${m.n1}: SE = ${m.sigma} ÷ √${m.n1} = ${m.se1} ${m.unit} (WIDER SPREAD)`,
            badges: [
              { text: `σ = ${m.sigma} ${m.unit}`, role: 'given' },
              { text: tight ? `SE = ${m.se2} ${m.unit}` : `SE = ${m.se1} ${m.unit}`, role: tight ? 'proven' : 'moves' },
            ],
            pegRows: 0,
            counts: tight ? m.tightCounts : m.wideCounts,
            labels: m.offsetLabels,
            highlightIndex: 3,
            showCurve: true,
          }, pose);
        },
        steps: [
          {
            id: 'rw1',
            label: `Find standard error at n = ${m.n1}`,
            math: `\\text{SE} = \\frac{σ}{\\sqrt{n}} = \\frac{{given:${m.sigma}}}{\\sqrt{${m.n1}}} = \\frac{${m.sigma}}{${m.root1}} = {moves:${m.se1}\\text{ ${m.unit}}}`,
            reason: `Divide population spread ${m.sigma} by √${m.n1} = ${m.root1}.`,
            caption: `At n = ${m.n1}, the sample mean wobbles by {moves:${m.se1} ${m.unit}}.`,
          },
          {
            id: 'rw-pred',
            label: `Predict what happens at n = ${m.n2}`,
            kind: 'predict-gate',
            math: `n: ${m.n1} -> {proven:${m.n2}}   (4× \\text{ larger})`,
            reason: 'The denominator uses √n, not n directly.',
            caption: `Sample size grows 4× from ${m.n1} to ${m.n2}. Predict the new standard error.`,
            predict: {
              prompt: `At n = ${m.n2} (4× larger), what is the new standard error?`,
              choices: [
                {
                  id: 'quarter',
                  label: `A quarter: ${quarterErr} ${m.unit}`,
                  role: 'moves',
                  isCorrect: false,
                  feedback: 'Dividing by 4 forgets the square root around n.',
                },
                {
                  id: 'half',
                  label: `Half: ${m.se2} ${m.unit}`,
                  role: 'proven',
                  isCorrect: true,
                  feedback: `Correct — √4 = 2, so the error halves from ${m.se1} to ${m.se2} ${m.unit}.`,
                },
                {
                  id: 'same',
                  label: `Unchanged: ${m.se1} ${m.unit}`,
                  role: 'given',
                  isCorrect: false,
                  feedback: 'A larger random sample pulls the sample mean closer to the truth.',
                },
              ],
            },
          },
          {
            id: 'rw2',
            label: `Divide by √${m.n2} = ${m.root2}`,
            kind: 'answer',
            math: `\\frac{{given:${m.sigma}}}{\\sqrt{${m.n2}}} = \\frac{${m.sigma}}{${m.root2}} = {proven:${m.se2}\\text{ ${m.unit}}}`,
            reason: `Multiplying n by 4 multiplies √n by 2, cutting standard error in half.`,
            caption: `At n = ${m.n2}, standard error drops to {proven:${m.se2} ${m.unit}}—exact half of ${m.se1}.`,
          },
        ],
      };
    },
    3,
  ),
];
