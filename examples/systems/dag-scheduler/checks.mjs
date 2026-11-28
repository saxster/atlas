// Independent mathematical verification for examples/systems/dag-scheduler/model.js.
import { checks, near } from '@saxster/atlas/checks.js';
import { buildTaskGraph, analyzeSchedule, snapshot, DURATION } from './model.js';

const C = checks('Build DAG Scheduler (dag-scheduler)');

// Independent brute-force source-to-sink longest-path solver
function bruteForceMakespan(graph) {
  const byId = new Map(graph.nodes.map(n => [n.id, n]));
  const out = new Map(graph.nodes.map(n => [n.id, []]));
  const inDeg = new Map(graph.nodes.map(n => [n.id, 0]));
  for (const e of graph.edges) {
    out.get(e.from).push(e.to);
    inDeg.set(e.to, inDeg.get(e.to) + 1);
  }
  let best = 0;
  const dfs = (u, acc) => {
    const total = acc + byId.get(u).duration;
    const nexts = out.get(u);
    if (!nexts.length) {
      if (total > best) best = total;
      return;
    }
    for (const v of nexts) dfs(v, total);
  };
  for (const n of graph.nodes) if (inDeg.get(n.id) === 0) dfs(n.id, 0);
  return best;
}

const aDefault = analyzeSchedule({ compileMs: 6, assetsMs: 4, injectCycle: 0 });
const bfDefault = bruteForceMakespan(buildTaskGraph({ compileMs: 6, assetsMs: 4, injectCycle: 0 }));
C.check('Critical-path makespan matches independent brute-force path enumeration (default)',
  near(aDefault.makespan, bfDefault, 1e-9) && aDefault.makespan === 16,
  `makespan=${aDefault.makespan} brute=${bfDefault}`);

const aAssets = analyzeSchedule({ compileMs: 3, assetsMs: 11, injectCycle: 0 });
const bfAssets = bruteForceMakespan(buildTaskGraph({ compileMs: 3, assetsMs: 11, injectCycle: 0 }));
C.check('Shifting bottleneck to Assets flips critical path and matches brute-force makespan',
  near(aAssets.makespan, bfAssets, 1e-9) && aAssets.makespan === 18
  && aAssets.critNodeSet.has('assets') && !aAssets.critNodeSet.has('compile'),
  `makespan=${aAssets.makespan} dominant=${aAssets.dominantBranch}`);

// Slack invariant: changing assetsMs within slack (4 -> 8, still <= 9) leaves makespan unchanged; 10 increases it
const aWithinSlack = analyzeSchedule({ compileMs: 6, assetsMs: 8, injectCycle: 0 });
const aOverSlack = analyzeSchedule({ compileMs: 6, assetsMs: 10, injectCycle: 0 });
C.check('Slack invariance: +4s on non-critical Assets leaves makespan=16; +6s raises makespan=17',
  aWithinSlack.makespan === 16 && aOverSlack.makespan === 17 && aDefault.critical.schedule.assets.slack === 5,
  `slack(assets)=${aDefault.critical.schedule.assets.slack} within=${aWithinSlack.makespan} over=${aOverSlack.makespan}`);

// Topological edge order invariant
const pos = new Map(aDefault.topo.order.map((id, i) => [id, i]));
const topoValid = aDefault.graph.edges.every(e => pos.get(e.from) < pos.get(e.to));
C.check('Every directed edge satisfies topological ordering pos[from] < pos[to]',
  aDefault.topo.acyclic && topoValid && aDefault.topo.order.length === 7,
  aDefault.topo.order.join(' -> '));

// Zero AABB overlap invariant on laid-out node boxes
let maxOv = 0;
const ns = aDefault.layout.nodes;
for (let i = 0; i < ns.length; i++) {
  for (let j = i + 1; j < ns.length; j++) {
    const ox = (ns[i].w + ns[j].w) * 0.5 - Math.abs(ns[j].x - ns[i].x);
    const oy = (ns[i].h + ns[j].h) * 0.5 - Math.abs(ns[j].y - ns[i].y);
    if (ox > 0 && oy > 0) maxOv = Math.max(maxOv, Math.min(ox, oy));
  }
}
C.check('Sugiyama layoutLayered produces zero node box overlaps',
  maxOv === 0 && aDefault.layout.crossings === 0,
  `maxOv=${maxOv} crossings=${aDefault.layout.crossings}`);

// Cycle detection invariant
const aCycle = analyzeSchedule({ compileMs: 6, assetsMs: 4, injectCycle: 1 });
const cycleSet = new Set(aCycle.cycles.cycles[0] || []);
C.check('Cycle injection breaks toposort and Tarjan SCC identifies all 7 cyclic tasks',
  !aCycle.topo.acyclic && !aCycle.critical.acyclic && aCycle.cycles.hasCycle && cycleSet.size === 7 && cycleSet.has('deploy') && cycleSet.has('parse'),
  `cycles=${JSON.stringify(aCycle.cycles.cycles)}`);

// Stateless snapshot determinism
const sMid1 = snapshot(aDefault, DURATION * 0.5);
const sEnd = snapshot(aDefault, DURATION);
const sMid2 = snapshot(aDefault, DURATION * 0.5);
C.check('Stateless snapshot(e, t) is order-independent and completes all 7 tasks at t=DURATION',
  JSON.stringify(sMid1) === JSON.stringify(sMid2) && sEnd.completedTasks.length === 7 && !sEnd.stalled,
  `t=0.5 active=${sMid1.activeTasks.join(',')} endDone=${sEnd.completedTasks.length}`);

C.report();
