// 3D Build DAG Scheduler world: paper-and-ink tabletop stage rendered natively via graph3D() + flowBeads().
// Updates critical path & cycle edge visibility IN PLACE (zero WebGL context churn on slider/cycle changes).
import * as THREE from 'three';
import { part, box } from '@saxster/atlas/parts.js';
import { graph3D } from '@saxster/atlas/prims.js';
import * as M from './model.js';

export function buildWorld(E, initialParams) {
  const { scene } = E;
  const root = new THREE.Group();
  scene.add(root);

  // Tabletop drafting plinth
  part(root, box(9.4, 0.08, 4.8, 0.04), { tone: 'faint', pal: 'board', pos: [0, -0.05, 0], name: 'DAG Plinth' });

  // Build layout with the cycle edge included so all 9 edge tubes + flowBeads exist for in-place toggling
  const fullAnalysis = M.analyzeSchedule({ ...initialParams, injectCycle: 1 });
  const baseLayout = {
    ...fullAnalysis.layout,
    edges: fullAnalysis.layout.edges.map(e => ({
      ...e,
      allowFlow: true,
      hidden: e.id === M.CYCLE_EDGE.id && !(Number(initialParams?.injectCycle) >= 0.5),
    })),
  };

  const g3 = graph3D(root, baseLayout, {
    E,
    scale: 0.0115,
    yOffset: 0.02,
    nodeShape: 'box',
    nodeHeight: 0.24,
    edgeRadius: 0.034,
    arcLift: 0.36,
    flowEdges: [],
    flowCount: 3,
    flowColor: 'red',
    flowSpeed: 0.42,
    names: true,
    name: 'Build DAG',
  });

  function applyAnalysis(analysis) {
    const hasCycle = analysis.cycles.hasCycle;
    for (const n of analysis.layout.nodes) {
      const col = n.cycle ? 'red' : n.isCritical ? 'ochre' : 'blue';
      g3.setNodeColor(n.id, col);
    }
    for (const e of baseLayout.edges) {
      const isCycleEdge = e.id === M.CYCLE_EDGE.id;
      const visible = !isCycleEdge || hasCycle;
      const inCycle = hasCycle && analysis.cycleEdgeSet.has(e.id);
      const isCrit = !hasCycle && analysis.critEdgeSet.has(e.id);
      const color = inCycle ? 'red' : isCrit ? 'ochre' : 'grey';
      g3.setEdgeState(e.id, {
        visible,
        color,
        flow: inCycle || isCrit,
        tone: (inCycle || isCrit) ? 'hi' : 'lo',
      });
    }
  }

  let focusedId = null;

  function focus(nodeId) {
    focusedId = nodeId && focusedId === nodeId ? null : (nodeId || null);
    return g3.focus(focusedId, { hops: 1, directed: false });
  }

  function update(state) {
    applyAnalysis(state.analysis);
    g3.update(state.t);
  }

  applyAnalysis(M.analyzeSchedule(initialParams));
  return { update, focus, labels: g3.labels, graph: g3 };
}
