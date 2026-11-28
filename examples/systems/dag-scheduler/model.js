// Pure mathematical model for Build DAG Scheduler: Topological Sort, Critical Path & Cycle Detection.
// Zero DOM, zero Three.js imports — imports only pure @saxster/atlas/graph.js.
import { layoutLayered, toposort, findCycles, criticalPath, neighborhood } from '@saxster/atlas/graph.js';

export const DURATION = 7.5;

export const BASE_TASKS = Object.freeze([
  { id: 'parse',     label: 'Parse',     duration: 2, w: 86, h: 32 },
  { id: 'typecheck', label: 'Typecheck', duration: 3, w: 96, h: 32 },
  { id: 'lint',      label: 'Lint',      duration: 2, w: 80, h: 32 },
  { id: 'compile',   label: 'Compile',   duration: 6, w: 92, h: 32 },
  { id: 'assets',    label: 'Assets',    duration: 4, w: 86, h: 32 },
  { id: 'bundle',    label: 'Bundle',    duration: 3, w: 88, h: 32 },
  { id: 'deploy',    label: 'Deploy',    duration: 2, w: 86, h: 32 },
]);

export const BASE_EDGES = Object.freeze([
  { id: 'parse->typecheck', from: 'parse',     to: 'typecheck' },
  { id: 'parse->lint',      from: 'parse',     to: 'lint' },
  { id: 'parse->assets',    from: 'parse',     to: 'assets' },
  { id: 'typecheck->compile', from: 'typecheck', to: 'compile' },
  { id: 'lint->bundle',     from: 'lint',      to: 'bundle' },
  { id: 'compile->bundle',  from: 'compile',   to: 'bundle' },
  { id: 'assets->bundle',   from: 'assets',    to: 'bundle' },
  { id: 'bundle->deploy',   from: 'bundle',    to: 'deploy' },
]);

export const CYCLE_EDGE = Object.freeze({
  id: 'deploy->parse',
  from: 'deploy',
  to: 'parse',
  label: 'cycle',
});

export function buildTaskGraph({ compileMs = 6, assetsMs = 4, injectCycle = 0 } = {}) {
  const nodes = BASE_TASKS.map(t => ({
    ...t,
    duration: t.id === 'compile' ? Number(compileMs) : t.id === 'assets' ? Number(assetsMs) : t.duration,
  }));
  const edges = BASE_EDGES.map(e => ({ ...e }));
  if (Number(injectCycle) >= 0.5) edges.push({ ...CYCLE_EDGE });
  return { directed: true, nodes, edges };
}

export function analyzeSchedule({ compileMs = 6, assetsMs = 4, injectCycle = 0 } = {}) {
  const graph = buildTaskGraph({ compileMs, assetsMs, injectCycle });
  const topo = toposort(graph);
  const cycles = findCycles(graph);
  const critical = criticalPath(graph);

  // Lay out the stable acyclic backbone + optional feedback edge (reversed cleanly by layoutLayered)
  const layout = layoutLayered(graph, {
    direction: 'LR',
    nodeSep: 52,
    rankSep: 64,
    margin: 26,
    routing: 'polyline',
  });

  const critNodeSet = new Set(critical.criticalNodes);
  const critEdgeSet = new Set(critical.criticalEdges.map(e => e.id));
  const cycleNodeSet = new Set(cycles.cycles.flat());
  const cycleEdgeSet = new Set(
    cycles.hasCycle
      ? graph.edges.filter(e => cycleNodeSet.has(e.from) && cycleNodeSet.has(e.to)).map(e => e.id)
      : [],
  );

  // Enrich laid-out nodes/edges with semantic labels & tones for 2D/3D renderers
  const enrichedNodes = layout.nodes.map(n => {
    const sched = critical.schedule[n.id];
    const isCycle = cycleNodeSet.has(n.id);
    const isCrit = critNodeSet.has(n.id);
    const sub = isCycle
      ? 'cycle!'
      : sched
        ? `${sched.duration}s · +${sched.slack}s`
        : `${n.duration}s`;
    return {
      ...n,
      sub,
      tone: isCycle ? 'danger' : isCrit ? 'accent' : 'sky',
      cycle: isCycle,
      isCritical: isCrit,
    };
  });

  const enrichedEdges = layout.edges.map(e => {
    const isCycle = cycleEdgeSet.has(e.id);
    const isCrit = critEdgeSet.has(e.id);
    return {
      ...e,
      tone: isCycle ? 'danger' : isCrit ? 'accent' : 'ink',
      dashed: e.id === CYCLE_EDGE.id,
      cycle: isCycle,
      isCritical: isCrit,
    };
  });

  const enrichedLayout = { ...layout, nodes: enrichedNodes, edges: enrichedEdges };

  // Precompute branch comparison (compile branch vs assets branch)
  const compileBranch = Number(compileMs) + 3; // typecheck(3) + compile
  const assetsBranch = Number(assetsMs);       // assets
  const lintBranch = 2;                        // lint
  const dominantBranch = compileBranch > assetsBranch
    ? 'Typecheck → Compile'
    : assetsBranch > compileBranch
      ? 'Assets'
      : 'Tied (Compile & Assets)';

  return {
    params: { compileMs: Number(compileMs), assetsMs: Number(assetsMs), injectCycle: Number(injectCycle) >= 0.5 ? 1 : 0 },
    graph,
    layout: enrichedLayout,
    topo,
    cycles,
    critical,
    makespan: critical.makespan,
    critNodeSet,
    critEdgeSet,
    cycleNodeSet,
    cycleEdgeSet,
    dominantBranch,
    compileBranch,
    assetsBranch,
    lintBranch,
  };
}

export function getTaskNeighborhood(analysis, taskId) {
  if (!taskId) return null;
  return neighborhood(analysis.graph, taskId, { hops: 1, directed: false });
}

export function run(params = {}) {
  return analyzeSchedule(params);
}

export function snapshot(e, t = 0) {
  const frac = Math.max(0, Math.min(1, (Number(t) || 0) / DURATION));
  if (!e.critical.acyclic) {
    return { frac, elapsed: 0, activeTasks: [...e.cycleNodeSet], completedTasks: [], stalled: true };
  }
  const elapsed = frac * e.makespan;
  const activeTasks = [];
  const completedTasks = [];
  for (const id of e.topo.order) {
    const s = e.critical.schedule[id];
    if (!s) continue;
    if (elapsed >= s.ef - 1e-6) completedTasks.push(id);
    else if (elapsed >= s.es - 1e-6) activeTasks.push(id);
  }
  return { frac, elapsed, activeTasks, completedTasks, stalled: false };
}
