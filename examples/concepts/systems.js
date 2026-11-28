export const CONCEPTS = [
  {
    id: 'asymptotic-growth',
    name: 'Asymptotic step growth (Big-O)',
    formula: 'O(1) &lt; O(log <i>n</i>) &lt; O(<i>n</i>) &lt; O(<i>n</i><sup>2</sup>)',
    shownIn: ['minimal/workbench'],
  },
  {
    id: 'littles-law',
    name: 'Little’s Law (active requests in flight)',
    formula: '<i>L</i> = λ · <i>W</i>',
    shownIn: ['systems/load-balancing'],
  },
  {
    id: 'mm1-queueing-latency',
    name: 'M/M/1 queueing latency near saturation',
    formula: '<i>E</i>[<i>T</i>] = <i>T</i><sub>0</sub> / (1 − ρ), &nbsp;<i>p</i><sub>95</sub> = ln(20) · <i>E</i>[<i>T</i>]',
    shownIn: ['systems/load-balancing'],
  },
  {
    id: 'consistent-hashing',
    name: 'Consistent hash ring & minimal key migration',
    formula: 'keys moved ≈ 1 / <i>N</i> &nbsp;(vs. (<i>N</i> − 1) / <i>N</i> for mod <i>N</i>)',
    shownIn: ['systems/consistent-hashing'],
  },
  {
    id: 'dag-critical-path',
    name: 'DAG topological order & critical-path makespan',
    formula: '<i>T</i><sub>min</sub> = max<sub><i>p</i> ∈ paths</sub> Σ<sub><i>v</i> ∈ <i>p</i></sub> <i>d</i>(<i>v</i>), &nbsp;slack(<i>v</i>) = <i>LS</i>(<i>v</i>) − <i>ES</i>(<i>v</i>)',
    shownIn: ['systems/dag-scheduler'],
  },
];
