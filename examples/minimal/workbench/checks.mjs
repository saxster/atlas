import { checks } from '../../../engine/checks.js';
import { workCounts, atStep, STEPS_META, practiceAnswer } from './model.js';

const C = checks();

// Independent direct loop-counting simulation
function simConstant() { return 1; }
function simBinarySearchWorst(n) {
  let lo = 0, hi = n - 1, steps = 0;
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    const leftCount = mid - lo + 1;
    const rightCount = hi - mid;
    if (leftCount >= rightCount) hi = mid;
    else lo = mid + 1;
    steps++;
  }
  return Math.max(1, steps);
}
function simLinear(n) {
  let steps = 0;
  for (let i = 0; i < n; i++) steps++;
  return steps;
}
function simQuadratic(n) {
  let steps = 0;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) steps++;
  }
  return steps;
}

let allMatch = true;
for (let n = 2; n <= 16; n++) {
  const w = workCounts(n);
  if (w.constant !== simConstant()) allMatch = false;
  if (w.logarithmic !== simBinarySearchWorst(n)) allMatch = false;
  if (w.linear !== simLinear(n)) allMatch = false;
  if (w.quadratic !== simQuadratic(n)) allMatch = false;
}
C.check('workCounts matches direct loop-counter simulation across n = 2..16', allMatch);

const w4 = workCounts(4), w8 = workCounts(8), w16 = workCounts(16);
C.check('doubling input n scales O(1)=1, O(log n)+1, O(n)*2, O(n^2)*4',
  w4.constant === 1 && w8.constant === 1 && w16.constant === 1
  && w8.logarithmic === w4.logarithmic + 1
  && w16.logarithmic === w8.logarithmic + 1
  && w8.linear === w4.linear * 2
  && w8.quadratic === w4.quadratic * 4);

C.check('strict dominance O(1) <= O(log n) <= O(n) <= O(n^2) for n >= 2',
  [2, 3, 6, 8, 12, 16].every(n => {
    const w = workCounts(n);
    return w.constant <= w.logarithmic && w.logarithmic <= w.linear && w.linear <= w.quadratic;
  }));

C.check('atStep returns valid step state and respects parameter override',
  atStep(0).n === 2 && atStep(2).n === 8 && atStep(2, { n: 12 }).n === 12
  && atStep(2, { n: 12 }).quadratic === 144 && STEPS_META.length === 5);

C.check('practice answers match independent loop counts',
  practiceAnswer('quadratic-at-8') === simQuadratic(8)
  && practiceAnswer('log-at-16') === simBinarySearchWorst(16));

C.report();
