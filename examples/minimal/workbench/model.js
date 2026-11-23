// Pure Big-O complexity growth model (zero DOM, zero Three.js).

export const STEPS_META = [
  {
    id: 'count-steps',
    label: 'Count steps, not seconds',
    shortLabel: 'Count steps',
    title: 'Count steps, not seconds',
    beat: 'concept',
    n: 2,
    activeClass: 'all',
    activeLine: 2,
  },
  {
    id: 'double-4',
    label: 'Double the input',
    shortLabel: 'Double (n=4)',
    title: 'Double the input to 4 items',
    beat: 'grow',
    n: 4,
    activeClass: 'all',
    activeLine: 5,
  },
  {
    id: 'double-8',
    label: 'Double it again',
    shortLabel: 'Double (n=8)',
    title: 'Double again to 8 items',
    beat: 'grow',
    n: 8,
    activeClass: 'all',
    activeLine: 8,
  },
  {
    id: 'logarithmic',
    label: 'O(log n): logarithmic',
    shortLabel: 'O(log n)',
    title: 'Halving keeps work tiny',
    beat: 'technique',
    n: 8,
    activeClass: 'logarithmic',
    activeLine: 5,
  },
  {
    id: 'quadratic',
    label: 'O(n²): quadratic',
    shortLabel: 'O(n²)',
    title: 'Nested loops multiply fast',
    beat: 'recap',
    n: 8,
    activeClass: 'quadratic',
    activeLine: 11,
  },
];

export function workCounts(nInput = 2) {
  const n = Math.max(2, Math.min(16, Math.round(Number(nInput) || 2)));
  return {
    n,
    constant: 1,
    logarithmic: Math.ceil(Math.log2(n)),
    linear: n,
    quadratic: n * n,
  };
}

export function atStep(stepIdx = 0, params = {}) {
  const idx = Math.max(0, Math.min(STEPS_META.length - 1, Math.floor(Number(stepIdx) || 0)));
  const meta = STEPS_META[idx];
  const n = params.n !== undefined ? params.n : meta.n;
  const counts = workCounts(n);
  return {
    stepIdx: idx,
    id: meta.id,
    activeClass: meta.activeClass,
    activeLine: meta.activeLine,
    ...counts,
  };
}

export function practiceAnswer(kind, params = {}) {
  const c = workCounts(params.n ?? 8);
  if (kind === 'quadratic-at-8') return workCounts(8).quadratic;
  if (kind === 'log-at-16') return workCounts(16).logarithmic;
  return c.quadratic;
}
