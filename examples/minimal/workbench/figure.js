import { scrub, val, term, diffStepState } from '../../../engine/prose.js';
import * as M from './model.js';
import { renderBigOScene, emblemSvg } from './scene.js';

export const FIGURE = {
  id: 'workbench',
  courseId: 'atlas-minimal-workbench',
  brand: 'Algo Lab',
  title: 'Big-O Growth Steps',
  subtitle: 'Count steps instead of wall-clock seconds as input size n grows.',
  voice: 'iso-print',
  meta: { minutes: 5, level: 'Beginner' },
  curriculum: {
    courseId: 'atlas-minimal-workbench',
    title: 'Minimal Workbench',
    modules: [
      {
        id: 'foundations',
        title: '01. Foundations',
        lessons: [{ id: 'workbench', title: 'Big-O Growth Steps', href: './' }],
      },
    ],
  },
  lessonId: 'workbench',
  emblemSvg,
  viewBox: [0, 0, 620, 420],
  params: { n: 2 },
  diffFields: [
    { key: 'n', label: 'Input n', kind: 'value' },
    { key: 'logarithmic', label: 'O(log n)', kind: 'value', part: 'logarithmic', fmt: v => `${v} steps` },
    { key: 'linear', label: 'O(n)', kind: 'value', part: 'linear', fmt: v => `${v} steps` },
    { key: 'quadratic', label: 'O(n²)', kind: 'value', part: 'quadratic', fmt: v => `${v} steps` },
  ],
  chips: [
    { label: 'Input n', from: 1, value: s => String(s.n) },
    { label: 'O(1)', from: 1, value: s => String(s.constant), tone: () => 'ok' },
    { label: 'O(log n)', from: 1, value: s => String(s.logarithmic) },
    { label: 'O(n)', from: 1, value: s => String(s.linear) },
    { label: 'O(n²)', from: 1, value: s => String(s.quadratic), tone: s => (s.quadratic >= 64 ? 'danger' : '') },
  ],
  goals: [
    { id: 'goal-steps', text: 'Why Big-O counts machine-independent steps', fromStep: 0, skill: 'goal-steps' },
    { id: 'goal-scale', text: 'How doubling n separates O(log n), O(n), and O(n²)', fromStep: 1, skill: 'goal-scale' },
    { id: 'goal-halving', text: 'Why binary halving stays flat as input grows', fromStep: 3, skill: 'goal-halving' },
    { id: 'goal-quad', text: 'When nested loops trigger quadratic blow-up', fromStep: 4, skill: 'goal-quad' },
  ],
  code: {
    title: 'Pseudocode',
    lineVar: 'activeLine',
    lines: [
      { html: '<b>first</b>(a):', part: 'constant' },
      { html: '  return a[0]            // 1 step', part: 'constant' },
      { html: ' ' },
      { html: '<b>search</b>(a, x):', part: 'logarithmic' },
      { html: '  repeat: keep one half  // ⌈log₂ n⌉ steps', part: 'logarithmic' },
      { html: ' ' },
      { html: '<b>total</b>(a):', part: 'linear' },
      { html: '  for item in a: add it  // n steps', part: 'linear' },
      { html: ' ' },
      { html: '<b>any_pair</b>(a):', part: 'quadratic' },
      { html: '  for x in a: for y in a // n² steps', part: 'quadratic' },
    ],
  },
  stateTable(s) {
    return {
      title: 'Steps taken',
      foot: `Steps for n = ${s.n} items (scrub n above to test any size).`,
      rows: [
        { label: 'O(1)', sub: 'constant', value: String(s.constant), part: 'constant', active: s.activeClass === 'constant' },
        { label: 'O(log n)', sub: 'logarithmic', value: String(s.logarithmic), part: 'logarithmic', active: s.activeClass === 'logarithmic' },
        { label: 'O(n)', sub: 'linear', value: String(s.linear), part: 'linear', active: s.activeClass === 'linear' },
        { label: 'O(n²)', sub: 'quadratic', value: String(s.quadratic), part: 'quadratic', active: s.activeClass === 'quadratic' },
      ],
    };
  },
  steps: [
    {
      ...M.STEPS_META[0],
      play: 3.0,
      viewBox: [20, 20, 580, 390],
      body: (s, p) => `<p>Machine speeds change, so Big-O counts <strong>steps</strong> as a function of input size ${scrub('n', { value: p.n, min: 2, max: 16, step: 2, label: 'Input size n' })}.</p>` +
        `<p>At <code>n = ${val('n')}</code>, ${term('constant', 'constant')} (${val('constant')}), ${term('logarithmic', 'logarithmic')} (${val('logarithmic')}), and ${term('linear', 'linear')} (${val('linear')}) barely differ.</p>`,
      callout: { kind: 'notice', html: '<p>On small inputs almost anything looks fast. Separation emerges when <em>n</em> doubles.</p>' },
    },
    {
      ...M.STEPS_META[1],
      play: 3.0,
      viewBox: [10, 10, 600, 405],
      body: (s, p) => `<p>Double the input to ${scrub('n', { value: p.n, min: 2, max: 16, step: 2, label: 'Input size n' })} items. ${term('linear', 'Linear')} work doubles (${val('linear')} steps), while ${term('quadratic', 'quadratic')} jumps 4× to ${val('quadratic')}.</p>`,
      callout: { kind: 'read-as', html: '<p>Doubling <em>n</em> multiplies O(n²) work by 2² = 4.</p>' },
    },
    {
      ...M.STEPS_META[2],
      play: 3.0,
      viewBox: [0, 0, 620, 420],
      body: (s, p) => `<p>At ${scrub('n', { value: p.n, min: 2, max: 16, step: 2, label: 'Input size n' })} items, ${term('quadratic', 'O(n²)')} reaches <strong>${val('quadratic')} steps</strong> while ${term('constant', 'O(1)')} never budges from 1.</p>`,
      callout: { kind: 'key-idea', html: '<p>Big-O names the shape of growth and ignores constant factors.</p>' },
    },
    {
      ...M.STEPS_META[3],
      play: 3.0,
      viewBox: [20, 15, 580, 390],
      body: (s, p) => `<p>Each comparison in ${term('logarithmic', 'binary search')} discards half the remaining items. For ${scrub('n', { value: p.n, min: 2, max: 16, step: 2, label: 'Input size n' })} items it needs just <strong>${val('logarithmic')} steps</strong>.</p>`,
      callout: { kind: 'good-to-know', html: '<p>Doubling <em>n</em> adds only 1 extra halving step to O(log n).</p>' },
    },
    {
      ...M.STEPS_META[4],
      play: 3.2,
      viewBox: [20, 10, 585, 395],
      body: (s, p) => `<p>Checking every pair runs <em>n</em> outer iterations times <em>n</em> inner checks: for ${scrub('n', { value: p.n, min: 2, max: 16, step: 2, label: 'Input size n' })}, that costs <strong>${val('quadratic')} steps</strong>.</p>`,
      callout: { kind: 'notice', html: '<p>Try scrubbing <code>n</code> up to 16 above to watch O(n²) climb to 256 steps while O(log n) stays at 4.</p>' },
    },
  ],
  state: (t, stepIdx, params) => M.atStep(stepIdx, params),
  renderSvg: (state, step, opts) => renderBigOScene(state, step, opts),
  practice: [
    {
      id: 'q-quad',
      goalId: 'goal-quad',
      q: 'For n = 8 items, how many steps does a nested O(n²) loop perform?',
      choices: ['8 steps', '16 steps', '64 steps', '512 steps'],
      answer: () => 2,
      why: () => `n² = 8 × 8 = ${M.practiceAnswer('quadratic-at-8')} steps.`,
    },
    {
      id: 'q-log',
      goalId: 'goal-halving',
      q: 'If n doubles from 8 to 16, how many worst-case steps does O(log n) binary halving take?',
      target: () => M.practiceAnswer('log-at-16'),
      tol: 0,
      why: () => `Doubling n adds exactly 1 halving step: ⌈log₂ 16⌉ = ${M.practiceAnswer('log-at-16')}.`,
    },
  ],
};
