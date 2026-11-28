// Build DAG Scheduler Explorer: Topological Sort, Critical Path Slack & Tarjan Cycle Detection.
import { graphChart } from '@saxster/atlas/chart.js';
import { term } from '@saxster/atlas/prose.js';
import { buildWorld } from './world.js';
import * as M from './model.js';

let worldHandle = null;
let focusedTask = null;
let chartBound = false;

function bindChartClicks() {
  if (chartBound || typeof document === 'undefined') return;
  const chartEl = document.getElementById('chart');
  if (!chartEl) return;
  chartBound = true;
  chartEl.addEventListener('click', e => {
    const nodeEl = e.target.closest?.('[data-node]');
    if (!nodeEl) return;
    const id = nodeEl.dataset.node;
    focusedTask = focusedTask === id ? null : id;
    worldHandle?.focus?.(focusedTask);
  });
}

export const FIGURE = {
  no: 3,
  title: 'Build DAG Scheduler',
  question: 'Which task slowdown actually delays the whole build?',
  bigIdea: `a parallel build finishes no faster than its longest dependency chain (the critical path). Speeding up a non-critical step with slack — like ${term('assets', 'Assets')} or ${term('lint', 'Lint')} — does not move total makespan, while a single feedback dependency (${term('deploy', 'Deploy')} → ${term('parse', 'Parse')}) destroys topological order and locks every task in a strongly connected cycle.`,
  PAGES: [{
    cam: { target: [0, 0.2, 0], az: 10, el: 46, dist: 16.4 },
    lit: 'compile',
    fig: 'Seven build tasks laid out left-to-right by topological rank',
  }],
  narrowZoom: 1.28,
  params: { compileMs: 6, assetsMs: 4, injectCycle: 0 },
  controls: [
    { key: 'compileMs', label: 'Compile duration', min: 1, max: 12, step: 1, fmt: v => `${v} s` },
    { key: 'assetsMs', label: 'Assets duration', min: 1, max: 12, step: 1, fmt: v => `${v} s` },
    { key: 'injectCycle', label: 'Inject cycle', min: 0, max: 1, step: 1, fmt: v => (v >= 0.5 ? 'Cycle (deploy → parse)' : 'Acyclic') },
  ],
  predict: {
    q: 'At default durations (Compile 6 s, Assets 4 s), adding +3 s to Assets raises total build time by how much?',
    choices: ['0 s (within slack)', '+1 s', '+3 s', 'Build deadlocks'],
    answer: () => 0,
    why: p => {
      const base = M.analyzeSchedule({ compileMs: p.compileMs, assetsMs: p.assetsMs, injectCycle: 0 });
      const slack = base.critical.schedule.assets.slack;
      const bumped = M.analyzeSchedule({ compileMs: p.compileMs, assetsMs: p.assetsMs + 3, injectCycle: 0 });
      return `Assets runs in parallel with Typecheck (3 s) + Compile (${p.compileMs} s = ${base.compileBranch} s). ` +
        `Because Assets has ${slack} s of slack at default durations (4 s vs 9 s), adding +3 s still finishes before Compile, so makespan stays ${base.makespan} s (at current sliders: ${base.makespan} s → ${bumped.makespan} s).`;
    },
  },
  run: { label: 'Run pipeline', duration: () => M.DURATION },
  buildWorld: (E, p) => {
    worldHandle = buildWorld(E, p);
    focusedTask = null;
    bindChartClicks();
    return { update: s => worldHandle.update(s), labels: worldHandle.labels };
  },
  onSelect: key => {
    focusedTask = key || null;
    worldHandle?.focus?.(focusedTask);
  },
  lookKeys: [],
  state: (clock, reduced, p) => {
    const analysis = M.analyzeSchedule(p);
    const t = reduced ? M.DURATION * 0.5 : clock;
    const snap = M.snapshot(analysis, t);
    return { ...p, t, analysis, snap, focusedTask };
  },
  readout: s => {
    if (!s.analysis.critical.acyclic) {
      return `DEADLOCK · Cycle detected\nSCC: ${s.analysis.cycles.cycles[0]?.length || 0} tasks locked`;
    }
    return `t ${s.snap.elapsed.toFixed(1)} / ${s.analysis.makespan.toFixed(0)} s\nCritical: ${s.analysis.dominantBranch}`;
  },
  chips: [
    { label: 'Makespan', value: s => (s.analysis.critical.acyclic ? `${s.analysis.makespan} s` : '∞ (cycle)') },
    { label: 'Critical branch', value: s => (s.analysis.critical.acyclic ? s.analysis.dominantBranch : 'Blocked by cycle') },
    { label: 'Assets slack', value: s => (s.analysis.critical.acyclic ? `+${s.analysis.critical.schedule.assets.slack} s` : '—') },
    { label: 'Topo / SCC', value: s => (s.analysis.topo.acyclic ? `${s.analysis.topo.order.length} ranked` : `${s.analysis.cycles.cycles[0]?.length || 0}-node SCC`) },
  ],
  chart: s => {
    const a = s.analysis;
    const hiNodes = focusedTask
      ? M.getTaskNeighborhood(a, focusedTask)?.nodes
      : (a.cycles.hasCycle ? [...a.cycleNodeSet] : [...a.critNodeSet]);
    const hiEdges = focusedTask
      ? M.getTaskNeighborhood(a, focusedTask)?.edges.map(e => e.id)
      : (a.cycles.hasCycle ? [...a.cycleEdgeSet] : [...a.critEdgeSet]);
    const key = `${a.params.compileMs}|${a.params.assetsMs}|${a.params.injectCycle}|${focusedTask || ''}`;
    return {
      key,
      svg: graphChart(a.layout, {
        pad: 18,
        focusId: focusedTask,
        highlightNodes: hiNodes,
        highlightEdges: hiEdges,
        label: 'Build dependency DAG with task durations and slack',
        desc: 'Layered graph of seven build tasks showing critical path or detected cycle.',
        id: 'dag-scheduler-chart',
      }),
    };
  },
  PLATES: {
    parse: { text: 'Root task: parses source files before Typecheck, Lint, and Assets can fan out in parallel.' },
    typecheck: { text: 'Runs sequentially before Compile; any delay here shifts the Compile branch directly.' },
    lint: { text: 'Lightweight parallel check (2 s) with generous slack before Bundle.' },
    compile: { text: 'Usually dominates the critical path; shortening Compile lowers total makespan until Assets catches up.' },
    assets: { text: 'Runs in parallel with Typecheck + Compile. Delays within its slack do not affect total makespan.' },
    bundle: { text: 'Join barrier: cannot start until Lint, Compile, and Assets have all completed.' },
    deploy: { text: 'Terminal sink task. Adding a feedback edge back to Parse creates a cycle that breaks topological sorting.' },
  },
};
