// Pure, deterministic graph normalization, graph-theory queries, Sugiyama layered DAG layout,
// WebCola-inspired constraint/overlap solver, seeded 2D/3D velocity-Verlet force layout, and
// isometric world-space compiler for @saxster/atlas.
// Pure leaf module: imports ONLY ./rng.js (zero DOM, zero Three.js, zero Math.random).
import { rng } from './rng.js';

const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));
const EPS = 1e-9;

function finiteOr(v, fallback) {
  return typeof v === 'number' && Number.isFinite(v) ? v : fallback;
}

function clamp01(v) {
  return v <= 0 ? 0 : v >= 1 ? 1 : v;
}

// ---------- 1. Canonical Graph Normalization ----------

export function normalizeGraph(input = {}, {
  directed = true,
  defaultWidth = 84,
  defaultHeight = 32,
  autoCreateNodes = false,
} = {}) {
  if (!input || typeof input !== 'object') {
    throw new TypeError('normalizeGraph: expected { nodes, edges } object');
  }
  const rawNodes = Array.isArray(input.nodes) ? input.nodes : [];
  const rawEdges = Array.isArray(input.edges) ? input.edges : [];
  const isDirected = input.directed !== undefined ? Boolean(input.directed) : Boolean(directed);

  const nodes = [];
  const byId = new Map();
  const out = new Map();
  const inc = new Map();
  const adj = new Map();

  const addNode = raw => {
    const isStr = typeof raw === 'string' || typeof raw === 'number';
    const obj = isStr ? { id: String(raw) } : raw;
    if (!obj || typeof obj !== 'object') throw new TypeError('normalizeGraph: invalid node entry');
    const id = String(obj.id ?? '').trim();
    if (!id) throw new TypeError('normalizeGraph: node missing non-empty id');
    if (byId.has(id)) throw new Error(`normalizeGraph: duplicate node id "${id}"`);

    const w = Math.max(1, finiteOr(obj.w ?? obj.width, defaultWidth));
    const h = Math.max(1, finiteOr(obj.h ?? obj.height, defaultHeight));
    const r = finiteOr(obj.r ?? obj.radius, 0.5 * Math.hypot(w, h));
    const node = {
      ...obj,
      id,
      index: nodes.length,
      label: obj.label !== undefined ? String(obj.label) : id,
      w,
      h,
      r: Math.max(1, r),
      fixed: Boolean(obj.fixed || (Number.isFinite(obj.fx) && Number.isFinite(obj.fy))),
    };
    nodes.push(node);
    byId.set(id, node);
    out.set(id, []);
    inc.set(id, []);
    adj.set(id, []);
    return node;
  };

  for (const n of rawNodes) addNode(n);

  const edges = [];
  const seenEdgeIds = new Set();
  for (let i = 0; i < rawEdges.length; i++) {
    const raw = rawEdges[i];
    const obj = Array.isArray(raw) ? { from: raw[0], to: raw[1], weight: raw[2] } : raw;
    if (!obj || typeof obj !== 'object') throw new TypeError(`normalizeGraph: invalid edge at index ${i}`);
    const from = String(obj.from ?? obj.source ?? '').trim();
    const to = String(obj.to ?? obj.target ?? '').trim();
    if (!from || !to) throw new TypeError(`normalizeGraph: edge ${i} missing from/to endpoint`);
    if (!byId.has(from)) {
      if (autoCreateNodes) addNode({ id: from });
      else throw new Error(`normalizeGraph: edge ${i} references unknown node "${from}"`);
    }
    if (!byId.has(to)) {
      if (autoCreateNodes) addNode({ id: to });
      else throw new Error(`normalizeGraph: edge ${i} references unknown node "${to}"`);
    }
    let id = obj.id !== undefined ? String(obj.id) : `e_${i}_${from}->${to}`;
    while (seenEdgeIds.has(id)) id = `${id}_${i}`;
    seenEdgeIds.add(id);

    const edgeDirected = obj.directed !== undefined ? Boolean(obj.directed) : isDirected;
    const weight = finiteOr(obj.weight, 1);
    const edge = {
      ...obj,
      id,
      index: i,
      from,
      to,
      weight,
      directed: edgeDirected,
      label: obj.label !== undefined ? String(obj.label) : '',
    };
    edges.push(edge);
    out.get(from).push(edge);
    inc.get(to).push(edge);
    adj.get(from).push({ edge, neighbor: to });
    if (from !== to) adj.get(to).push({ edge, neighbor: from });
  }

  return { directed: isDirected, nodes, edges, byId, out, in: inc, adj };
}

// ---------- 2. Pure Graph-Theory Queries ----------

export function toposort(input) {
  const g = normalizeGraph(input);
  const inDeg = new Map();
  for (const n of g.nodes) inDeg.set(n.id, 0);
  for (const e of g.edges) inDeg.set(e.to, inDeg.get(e.to) + 1);

  const ready = [];
  for (const n of g.nodes) {
    if (inDeg.get(n.id) === 0) ready.push(n.index);
  }
  ready.sort((a, b) => a - b);

  const order = [];
  while (ready.length) {
    const idx = ready.shift();
    const u = g.nodes[idx].id;
    order.push(u);
    for (const e of g.out.get(u)) {
      const next = inDeg.get(e.to) - 1;
      inDeg.set(e.to, next);
      if (next === 0) {
        const vIdx = g.byId.get(e.to).index;
        // Binary insert keeps deterministic index order
        let lo = 0, hi = ready.length;
        while (lo < hi) {
          const mid = (lo + hi) >>> 1;
          if (ready[mid] < vIdx) lo = mid + 1;
          else hi = mid;
        }
        ready.splice(lo, 0, vIdx);
      }
    }
  }

  const orderedSet = new Set(order);
  const cycleNodes = g.nodes.filter(n => !orderedSet.has(n.id)).map(n => n.id);
  return { order, acyclic: cycleNodes.length === 0, cycleNodes };
}

export function findCycles(input) {
  const g = normalizeGraph(input);
  const indexMap = new Map();
  const lowlink = new Map();
  const onStack = new Set();
  const tarjanStack = [];
  const sccs = [];
  let nextIndex = 0;

  // Iterative Tarjan SCC so arbitrarily deep graphs never hit call-stack limits
  for (const root of g.nodes) {
    if (indexMap.has(root.id)) continue;
    const callStack = [{ id: root.id, edgeIdx: 0 }];
    indexMap.set(root.id, nextIndex);
    lowlink.set(root.id, nextIndex);
    nextIndex++;
    tarjanStack.push(root.id);
    onStack.add(root.id);

    while (callStack.length) {
      const top = callStack[callStack.length - 1];
      const outs = g.out.get(top.id);
      if (top.edgeIdx < outs.length) {
        const w = outs[top.edgeIdx++].to;
        if (!indexMap.has(w)) {
          indexMap.set(w, nextIndex);
          lowlink.set(w, nextIndex);
          nextIndex++;
          tarjanStack.push(w);
          onStack.add(w);
          callStack.push({ id: w, edgeIdx: 0 });
        } else if (onStack.has(w)) {
          lowlink.set(top.id, Math.min(lowlink.get(top.id), indexMap.get(w)));
        }
      } else {
        callStack.pop();
        if (callStack.length) {
          const parent = callStack[callStack.length - 1].id;
          lowlink.set(parent, Math.min(lowlink.get(parent), lowlink.get(top.id)));
        }
        if (lowlink.get(top.id) === indexMap.get(top.id)) {
          const comp = [];
          while (true) {
            const w = tarjanStack.pop();
            onStack.delete(w);
            comp.push(w);
            if (w === top.id) break;
          }
          comp.sort((a, b) => g.byId.get(a).index - g.byId.get(b).index);
          sccs.push(comp);
        }
      }
    }
  }

  const selfLoops = new Set(g.edges.filter(e => e.from === e.to).map(e => e.from));
  const cycles = sccs.filter(c => c.length > 1 || (c.length === 1 && selfLoops.has(c[0])));

  // Deterministic DFS feedback-arc set (back-edges + self-loops)
  const color = new Map(); // 0=unvisited, 1=visiting, 2=done
  const feedbackEdges = [];
  const roots = [
    ...g.nodes.filter(n => g.in.get(n.id).length === 0),
    ...g.nodes.filter(n => g.in.get(n.id).length > 0),
  ];
  for (const r of roots) {
    if (color.get(r.id)) continue;
    const stack = [{ id: r.id, edgeIdx: 0 }];
    color.set(r.id, 1);
    while (stack.length) {
      const top = stack[stack.length - 1];
      const outs = g.out.get(top.id);
      if (top.edgeIdx < outs.length) {
        const e = outs[top.edgeIdx++];
        const st = color.get(e.to) || 0;
        if (st === 1) {
          feedbackEdges.push(e);
        } else if (st === 0) {
          color.set(e.to, 1);
          stack.push({ id: e.to, edgeIdx: 0 });
        }
      } else {
        color.set(top.id, 2);
        stack.pop();
      }
    }
  }

  return { sccs, cycles, hasCycle: cycles.length > 0, feedbackEdges };
}

export function connectedComponents(input) {
  const g = normalizeGraph(input);
  const visited = new Set();
  const comps = [];
  for (const n of g.nodes) {
    if (visited.has(n.id)) continue;
    const comp = [];
    const queue = [n.id];
    visited.add(n.id);
    while (queue.length) {
      const u = queue.shift();
      comp.push(u);
      for (const { neighbor } of g.adj.get(u)) {
        if (!visited.has(neighbor)) {
          visited.add(neighbor);
          queue.push(neighbor);
        }
      }
    }
    comp.sort((a, b) => g.byId.get(a).index - g.byId.get(b).index);
    comps.push(comp);
  }
  return comps;
}

class MinHeap {
  constructor() { this.items = []; }
  get size() { return this.items.length; }
  push(key, val) {
    const a = this.items;
    a.push({ key, val });
    let i = a.length - 1;
    while (i > 0) {
      const p = (i - 1) >>> 1;
      if (a[p].key <= a[i].key) break;
      const tmp = a[p]; a[p] = a[i]; a[i] = tmp;
      i = p;
    }
  }
  pop() {
    const a = this.items;
    if (!a.length) return null;
    const top = a[0];
    const last = a.pop();
    if (a.length) {
      a[0] = last;
      let i = 0;
      const n = a.length;
      while (true) {
        const l = (i << 1) + 1, r = l + 1;
        let sm = i;
        if (l < n && a[l].key < a[sm].key) sm = l;
        if (r < n && a[r].key < a[sm].key) sm = r;
        if (sm === i) break;
        const tmp = a[i]; a[i] = a[sm]; a[sm] = tmp;
        i = sm;
      }
    }
    return top;
  }
}

export function shortestPath(input, from, to, {
  directed = true,
  weightFn = e => e.weight ?? 1,
} = {}) {
  const g = normalizeGraph(input);
  const src = String(from ?? '');
  const dst = String(to ?? '');
  if (!g.byId.has(src) || !g.byId.has(dst)) {
    return { found: false, distance: Infinity, nodes: [], edges: [] };
  }
  for (const e of g.edges) {
    const w = weightFn(e);
    if (typeof w !== 'number' || !Number.isFinite(w) || w < 0) {
      throw new RangeError(`shortestPath: edge "${e.id}" has invalid negative or non-finite weight (${w})`);
    }
  }
  if (src === dst) return { found: true, distance: 0, nodes: [src], edges: [] };

  const dist = new Map([[src, 0]]);
  const prevNode = new Map();
  const prevEdge = new Map();
  const settled = new Set();
  const heap = new MinHeap();
  heap.push(0, src);

  while (heap.size) {
    const cur = heap.pop();
    const u = cur.val;
    if (settled.has(u)) continue;
    settled.add(u);
    if (u === dst) break;

    const neighbors = directed
      ? g.out.get(u).map(edge => ({ edge, neighbor: edge.to }))
      : g.adj.get(u);

    for (const { edge, neighbor } of neighbors) {
      if (settled.has(neighbor)) continue;
      const alt = cur.key + weightFn(edge);
      const best = dist.has(neighbor) ? dist.get(neighbor) : Infinity;
      if (alt < best - EPS) {
        dist.set(neighbor, alt);
        prevNode.set(neighbor, u);
        prevEdge.set(neighbor, edge);
        heap.push(alt, neighbor);
      }
    }
  }

  if (!dist.has(dst)) return { found: false, distance: Infinity, nodes: [], edges: [] };
  const nodes = [];
  const edges = [];
  let cur = dst;
  while (cur !== undefined) {
    nodes.push(cur);
    const pe = prevEdge.get(cur);
    if (pe) edges.push(pe);
    cur = prevNode.get(cur);
  }
  nodes.reverse();
  edges.reverse();
  return { found: true, distance: dist.get(dst), nodes, edges };
}

export function criticalPath(input, {
  durationFn = n => (typeof n.duration === 'number' && Number.isFinite(n.duration) ? n.duration : 1),
} = {}) {
  const g = normalizeGraph(input);
  const topo = toposort(g);
  if (!topo.acyclic) {
    return {
      acyclic: false,
      makespan: Infinity,
      criticalNodes: [],
      criticalEdges: [],
      schedule: {},
      cycleNodes: topo.cycleNodes,
    };
  }

  const dur = new Map();
  const es = new Map();
  const ef = new Map();
  for (const id of topo.order) {
    const node = g.byId.get(id);
    const d = Math.max(0, finiteOr(durationFn(node), 1));
    dur.set(id, d);
    let start = 0;
    for (const e of g.in.get(id)) {
      const f = ef.get(e.from) ?? 0;
      if (f > start) start = f;
    }
    es.set(id, start);
    ef.set(id, start + d);
  }

  let makespan = 0;
  for (const v of ef.values()) if (v > makespan) makespan = v;

  const ls = new Map();
  const lf = new Map();
  for (let i = topo.order.length - 1; i >= 0; i--) {
    const id = topo.order[i];
    let finish = makespan;
    for (const e of g.out.get(id)) {
      const s = ls.get(e.to);
      if (s < finish) finish = s;
    }
    lf.set(id, finish);
    ls.set(id, finish - dur.get(id));
  }

  const schedule = {};
  const criticalSet = new Set();
  const criticalNodes = [];
  for (const id of topo.order) {
    const slack = Math.max(0, ls.get(id) - es.get(id));
    const isCritical = slack <= 1e-9;
    if (isCritical) {
      criticalSet.add(id);
      criticalNodes.push(id);
    }
    schedule[id] = {
      duration: dur.get(id),
      es: es.get(id),
      ef: ef.get(id),
      ls: ls.get(id),
      lf: lf.get(id),
      slack,
      isCritical,
    };
  }

  const criticalEdges = g.edges.filter(
    e => criticalSet.has(e.from) && criticalSet.has(e.to) && Math.abs(ef.get(e.from) - es.get(e.to)) <= 1e-9,
  );

  return { acyclic: true, makespan, criticalNodes, criticalEdges, schedule, cycleNodes: [] };
}

export function neighborhood(input, nodeId, {
  hops = 1,
  directed = false,
  includeInduced = false,
} = {}) {
  const g = normalizeGraph(input);
  const center = String(nodeId ?? '');
  if (!g.byId.has(center)) {
    return { center, nodes: [], edges: [], distances: {} };
  }
  const maxHops = Math.max(0, Math.floor(finiteOr(hops, 1)));
  const dist = new Map([[center, 0]]);
  const queue = [center];

  while (queue.length) {
    const u = queue.shift();
    const d = dist.get(u);
    if (d >= maxHops) continue;
    const neighbors = directed
      ? g.out.get(u).map(edge => edge.to)
      : g.adj.get(u).map(x => x.neighbor);
    for (const v of neighbors) {
      if (!dist.has(v)) {
        dist.set(v, d + 1);
        queue.push(v);
      }
    }
  }

  const nodes = [...dist.keys()].sort((a, b) => g.byId.get(a).index - g.byId.get(b).index);
  const edges = g.edges.filter(e => {
    if (!dist.has(e.from) || !dist.has(e.to)) return false;
    const dU = dist.get(e.from), dV = dist.get(e.to);
    if (directed) {
      return dU < maxHops && dV <= maxHops && (includeInduced || dV <= dU + 1);
    }
    if (includeInduced) return true;
    return Math.min(dU, dV) < maxHops && Math.max(dU, dV) <= maxHops;
  });

  const distances = Object.fromEntries(dist.entries());
  return { center, nodes, edges, distances };
}

export function graphMetrics(input, { damping = 0.85, iterations = 40 } = {}) {
  const g = normalizeGraph(input);
  const N = g.nodes.length;
  const M = g.edges.length;
  const comps = connectedComponents(g);
  const topo = toposort(g);

  // PageRank with uniform dangling-sink redistribution (exact conservation: sum === 1)
  const pr = new Float64Array(N);
  const nextPr = new Float64Array(N);
  if (N > 0) {
    pr.fill(1 / N);
    const outDeg = g.nodes.map(n => g.out.get(n.id).length);
    for (let it = 0; it < iterations; it++) {
      let sinkMass = 0;
      for (let i = 0; i < N; i++) if (outDeg[i] === 0) sinkMass += pr[i];
      const base = (1 - damping) / N + (damping * sinkMass) / N;
      nextPr.fill(base);
      for (const e of g.edges) {
        const uIdx = g.byId.get(e.from).index;
        const vIdx = g.byId.get(e.to).index;
        if (outDeg[uIdx] > 0) nextPr[vIdx] += (damping * pr[uIdx]) / outDeg[uIdx];
      }
      pr.set(nextPr);
    }
  }

  // Brandes unweighted betweenness centrality
  const betweenness = new Float64Array(N);
  for (let s = 0; s < N; s++) {
    const stack = [];
    const pred = Array.from({ length: N }, () => []);
    const sigma = new Float64Array(N);
    const dist = new Int32Array(N).fill(-1);
    sigma[s] = 1;
    dist[s] = 0;
    const queue = [s];

    while (queue.length) {
      const v = queue.shift();
      stack.push(v);
      const vId = g.nodes[v].id;
      const nbrs = g.directed
        ? g.out.get(vId).map(e => g.byId.get(e.to).index)
        : g.adj.get(vId).map(x => g.byId.get(x.neighbor).index);
      for (const w of nbrs) {
        if (dist[w] < 0) {
          queue.push(w);
          dist[w] = dist[v] + 1;
        }
        if (dist[w] === dist[v] + 1) {
          sigma[w] += sigma[v];
          pred[w].push(v);
        }
      }
    }

    const delta = new Float64Array(N);
    while (stack.length) {
      const w = stack.pop();
      for (const v of pred[w]) {
        if (sigma[w] > 0) delta[v] += (sigma[v] / sigma[w]) * (1 + delta[w]);
      }
      if (w !== s) betweenness[w] += delta[w];
    }
  }
  if (!g.directed) {
    for (let i = 0; i < N; i++) betweenness[i] *= 0.5;
  }

  const nodes = {};
  for (let i = 0; i < N; i++) {
    const id = g.nodes[i].id;
    const inDegree = g.in.get(id).length;
    const outDegree = g.out.get(id).length;
    nodes[id] = {
      inDegree,
      outDegree,
      degree: g.directed ? inDegree + outDegree : g.adj.get(id).length,
      pageRank: pr[i],
      betweenness: betweenness[i],
    };
  }

  const maxPossibleEdges = g.directed ? N * (N - 1) : (N * (N - 1)) / 2;
  const density = maxPossibleEdges > 0 ? M / maxPossibleEdges : 0;

  return {
    nodeCount: N,
    edgeCount: M,
    density,
    componentCount: comps.length,
    acyclic: topo.acyclic,
    nodes,
  };
}

// ---------- 3. Constraint & AABB Overlap Solver (WebCola-inspired) ----------

function project1D(vars, sepList, alignList, { maxPasses = 48 } = {}) {
  const n = vars.length;
  if (!n) return 0;

  // 1. Apply alignment groups via union-find cluster averaging (respecting fixed anchors)
  const parent = Array.from({ length: n }, (_, i) => i);
  const find = x => { while (parent[x] !== x) { parent[x] = parent[parent[x]]; x = parent[x]; } return x; };
  const union = (a, b) => { const ra = find(a), rb = find(b); if (ra !== rb) parent[rb] = ra; };

  for (const al of alignList) {
    for (let i = 1; i < al.indices.length; i++) union(al.indices[0], al.indices[i]);
  }

  const clusters = new Map();
  for (let i = 0; i < n; i++) {
    const r = find(i);
    if (!clusters.has(r)) clusters.set(r, []);
    clusters.get(r).push(i);
  }

  const alignClusters = () => {
    for (const members of clusters.values()) {
      if (members.length < 2) continue;
      let fixedVal = null;
      let sum = 0;
      for (const idx of members) {
        if (vars[idx].fixed && fixedVal === null) fixedVal = vars[idx].pos;
        sum += vars[idx].pos;
      }
      const target = fixedVal !== null ? fixedVal : sum / members.length;
      for (const idx of members) {
        if (!vars[idx].fixed) vars[idx].pos = target;
      }
    }
  };
  alignClusters();

  if (!sepList.length) return 0;

  // 2. Active-set VPSC-style iterative block projection for 1D separation inequalities
  // Each block holds { members: [{ idx, off }], anchorPos, weight, fixed }
  const blockOf = Array.from({ length: n }, (_, i) => i);
  const blocks = new Map();
  for (const [root, members] of clusters.entries()) {
    let fixed = false;
    let fixedPos = 0;
    let sum = 0;
    for (const idx of members) {
      blockOf[idx] = root;
      if (vars[idx].fixed) { fixed = true; fixedPos = vars[idx].pos; }
      sum += vars[idx].pos;
    }
    const anchorPos = fixed ? fixedPos : sum / members.length;
    blocks.set(root, {
      id: root,
      members: members.map(idx => ({ idx, off: 0 })),
      pos: anchorPos,
      weight: members.length,
      fixed,
    });
  }

  const posOf = idx => {
    const b = blocks.get(blockOf[idx]);
    const m = b.members.find(x => x.idx === idx);
    return b.pos + m.off;
  };

  for (let pass = 0; pass < maxPasses; pass++) {
    let worst = null;
    let worstViol = 1e-7;
    for (const c of sepList) {
      const viol = (posOf(c.left) + c.gap) - posOf(c.right);
      if (viol > worstViol) {
        worstViol = viol;
        worst = c;
      }
    }
    if (!worst) break;

    const bL = blocks.get(blockOf[worst.left]);
    const bR = blocks.get(blockOf[worst.right]);
    if (bL === bR) break; // cyclic infeasible constraint within same block

    const offL = bL.members.find(x => x.idx === worst.left).off;
    const offR = bR.members.find(x => x.idx === worst.right).off;
    const shift = offL + worst.gap - offR; // bR.pos must equal bL.pos + shift

    // Merge bR into bL preserving weighted mean (or fixed anchor)
    let newPos;
    if (bL.fixed && bR.fixed) {
      break;
    } else if (bL.fixed) {
      newPos = bL.pos;
    } else if (bR.fixed) {
      newPos = bR.pos - shift;
    } else {
      const wL = bL.weight, wR = bR.weight;
      newPos = (wL * bL.pos + wR * (bR.pos - shift)) / (wL + wR);
    }

    bL.pos = newPos;
    bL.weight += bR.weight;
    bL.fixed = bL.fixed || bR.fixed;
    for (const m of bR.members) {
      bL.members.push({ idx: m.idx, off: m.off + shift });
      blockOf[m.idx] = bL.id;
    }
    blocks.delete(bR.id);
  }

  for (const b of blocks.values()) {
    for (const m of b.members) {
      if (!vars[m.idx].fixed) vars[m.idx].pos = b.pos + m.off;
    }
  }

  let maxViol = 0;
  for (const c of sepList) {
    const v = (vars[c.left].pos + c.gap) - vars[c.right].pos;
    if (v > maxViol) maxViol = v;
  }
  for (const al of alignList) {
    let mn = Infinity, mx = -Infinity;
    for (const idx of al.indices) {
      if (vars[idx].pos < mn) mn = vars[idx].pos;
      if (vars[idx].pos > mx) mx = vars[idx].pos;
    }
    if (mx - mn > maxViol) maxViol = mx - mn;
  }
  return maxViol;
}

function computeBoxBounds(nodes, groups = []) {
  if (!nodes.length) return { x: 0, y: 0, width: 0, height: 0 };
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const n of nodes) {
    minX = Math.min(minX, n.x - n.w * 0.5);
    minY = Math.min(minY, n.y - n.h * 0.5);
    maxX = Math.max(maxX, n.x + n.w * 0.5);
    maxY = Math.max(maxY, n.y + n.h * 0.5);
  }
  for (const g of groups) {
    minX = Math.min(minX, g.x);
    minY = Math.min(minY, g.y);
    maxX = Math.max(maxX, g.x + g.width);
    maxY = Math.max(maxY, g.y + g.height);
  }
  return { x: minX, y: minY, width: Math.max(0, maxX - minX), height: Math.max(0, maxY - minY) };
}

export function resolveOverlap(boxes = [], {
  pad = 8,
  maxIter = 80,
  eps = 1e-3,
  constraints = [],
} = {}) {
  const nodes = boxes.map((b, i) => ({
    ...b,
    id: String(b.id ?? `n_${i}`),
    x: finiteOr(b.x, 0),
    y: finiteOr(b.y, 0),
    w: Math.max(1, finiteOr(b.w ?? b.width, 84)),
    h: Math.max(1, finiteOr(b.h ?? b.height, 32)),
    fixed: Boolean(b.fixed),
  }));
  const idxById = new Map(nodes.map((n, i) => [n.id, i]));

  const sepX = [], sepY = [], alignX = [], alignY = [], groupSpecs = [];
  const alignedXSet = new Set();
  const alignedYSet = new Set();

  for (const c of constraints || []) {
    if (!c || typeof c !== 'object') continue;
    if (c.type === 'sep') {
      const li = idxById.get(String(c.left));
      const ri = idxById.get(String(c.right));
      if (li === undefined || ri === undefined || li === ri) continue;
      const axis = c.axis === 'y' ? 'y' : 'x';
      const baseSpan = c.centerToCenter
        ? 0
        : (axis === 'x' ? (nodes[li].w + nodes[ri].w) * 0.5 : (nodes[li].h + nodes[ri].h) * 0.5);
      const gap = baseSpan + finiteOr(c.gap, 0);
      (axis === 'x' ? sepX : sepY).push({ left: li, right: ri, gap });
    } else if (c.type === 'align') {
      const indices = (c.ids || []).map(id => idxById.get(String(id))).filter(i => i !== undefined);
      if (indices.length < 2) continue;
      const axis = c.axis === 'y' ? 'y' : 'x';
      (axis === 'x' ? alignX : alignY).push({ indices });
      for (const idx of indices) (axis === 'x' ? alignedXSet : alignedYSet).add(idx);
    } else if (c.type === 'group') {
      const indices = (c.ids || []).map(id => idxById.get(String(id))).filter(i => i !== undefined);
      if (indices.length) {
        groupSpecs.push({ id: String(c.id ?? `g_${groupSpecs.length}`), indices, ids: indices.map(i => nodes[i].id), pad: finiteOr(c.pad, 12) });
      }
    }
  }

  const projectBothAxes = () => {
    const vx = nodes.map(n => ({ pos: n.x, fixed: n.fixed }));
    const vy = nodes.map(n => ({ pos: n.y, fixed: n.fixed }));
    const violX = project1D(vx, sepX, alignX);
    const violY = project1D(vy, sepY, alignY);
    for (let i = 0; i < nodes.length; i++) {
      nodes[i].x = vx[i].pos;
      nodes[i].y = vy[i].pos;
    }
    return Math.max(violX, violY);
  };

  let iterations = 0;
  let maxResidualOverlap = 0;
  let maxConstraintViol = projectBothAxes();

  for (let iter = 0; iter < maxIter; iter++) {
    iterations = iter + 1;
    let moved = false;

    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const a = nodes[i], b = nodes[j];
        if (a.fixed && b.fixed) continue;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const needX = (a.w + b.w) * 0.5 + pad;
        const needY = (a.h + b.h) * 0.5 + pad;
        const ox = needX - Math.abs(dx);
        const oy = needY - Math.abs(dy);
        if (ox <= eps || oy <= eps) continue;

        moved = true;
        // Prefer separating along the non-aligned axis when both boxes share an alignment constraint
        const bothAlignX = alignedXSet.has(i) && alignedXSet.has(j) && Math.abs(dx) < eps;
        const bothAlignY = alignedYSet.has(i) && alignedYSet.has(j) && Math.abs(dy) < eps;
        let useX;
        if (bothAlignX && !bothAlignY) useX = false;
        else if (bothAlignY && !bothAlignX) useX = true;
        else useX = ox <= oy;

        if (useX) {
          const dir = dx > eps ? 1 : dx < -eps ? -1 : (i < j ? 1 : -1);
          const push = ox + eps * 0.5;
          if (a.fixed) b.x += dir * push;
          else if (b.fixed) a.x -= dir * push;
          else { a.x -= dir * push * 0.5; b.x += dir * push * 0.5; }
        } else {
          const dir = dy > eps ? 1 : dy < -eps ? -1 : (i < j ? 1 : -1);
          const push = oy + eps * 0.5;
          if (a.fixed) b.y += dir * push;
          else if (b.fixed) a.y -= dir * push;
          else { a.y -= dir * push * 0.5; b.y += dir * push * 0.5; }
        }
      }
    }

    maxConstraintViol = projectBothAxes();

    maxResidualOverlap = 0;
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const a = nodes[i], b = nodes[j];
        if (a.fixed && b.fixed) continue;
        const ox = (a.w + b.w) * 0.5 + pad - Math.abs(b.x - a.x);
        const oy = (a.h + b.h) * 0.5 + pad - Math.abs(b.y - a.y);
        if (ox > 0 && oy > 0) {
          const pen = Math.min(ox, oy);
          if (pen > maxResidualOverlap) maxResidualOverlap = pen;
        }
      }
    }

    if (!moved && maxResidualOverlap <= eps && maxConstraintViol <= eps) break;
  }

  const groups = groupSpecs.map(gs => {
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const idx of gs.indices) {
      const n = nodes[idx];
      minX = Math.min(minX, n.x - n.w * 0.5 - gs.pad);
      minY = Math.min(minY, n.y - n.h * 0.5 - gs.pad);
      maxX = Math.max(maxX, n.x + n.w * 0.5 + gs.pad);
      maxY = Math.max(maxY, n.y + n.h * 0.5 + gs.pad);
    }
    return { id: gs.id, ids: gs.ids, x: minX, y: minY, width: Math.max(0, maxX - minX), height: Math.max(0, maxY - minY) };
  });

  return {
    nodes,
    groups,
    bounds: computeBoxBounds(nodes, groups),
    iterations,
    maxResidualOverlap,
    satisfied: maxResidualOverlap <= eps * 2 && maxConstraintViol <= eps * 2,
  };
}

// ---------- 4. Geometry Helpers (Box Perimeter Clipping & Routing) ----------

export function clipSegmentToBox(box, pInside, pOutside) {
  const dx = pOutside[0] - pInside[0];
  const dy = pOutside[1] - pInside[1];
  const len = Math.hypot(dx, dy);
  if (len <= 1e-9) return [box.x, box.y];
  const hw = box.w * 0.5;
  const hh = box.h * 0.5;
  const tx = Math.abs(dx) > 1e-9 ? hw / Math.abs(dx) : Infinity;
  const ty = Math.abs(dy) > 1e-9 ? hh / Math.abs(dy) : Infinity;
  const t = Math.min(1, Math.min(tx, ty));
  return [pInside[0] + dx * t, pInside[1] + dy * t];
}

function dedupePolyline(pts) {
  const out = [];
  for (const p of pts) {
    if (!out.length || Math.hypot(p[0] - out[out.length - 1][0], p[1] - out[out.length - 1][1]) > 1e-4) {
      out.push([p[0], p[1]]);
    }
  }
  return out;
}

function sampleCatmullRom(pts, segmentsPerSpan = 6) {
  if (pts.length <= 2) return pts;
  const out = [pts[0]];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    for (let s = 1; s <= segmentsPerSpan; s++) {
      const t = s / segmentsPerSpan;
      const t2 = t * t, t3 = t2 * t;
      const x = 0.5 * (
        (2 * p1[0]) +
        (-p0[0] + p2[0]) * t +
        (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 +
        (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3
      );
      const y = 0.5 * (
        (2 * p1[1]) +
        (-p0[1] + p2[1]) * t +
        (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 +
        (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3
      );
      out.push([x, y]);
    }
  }
  return dedupePolyline(out);
}

// ---------- 5. Sugiyama Layered DAG Layout (dagre-inspired) ----------

function countLayerCrossings(upperIds, lowerIds, edgesFromUpper) {
  const lowerPos = new Map(lowerIds.map((id, i) => [id, i]));
  const pairs = [];
  for (let uIdx = 0; uIdx < upperIds.length; uIdx++) {
    const targets = edgesFromUpper.get(upperIds[uIdx]) || [];
    for (const vId of targets) {
      const vIdx = lowerPos.get(vId);
      if (vIdx !== undefined) pairs.push([uIdx, vIdx]);
    }
  }
  let crossings = 0;
  for (let i = 0; i < pairs.length; i++) {
    const [u1, v1] = pairs[i];
    for (let j = i + 1; j < pairs.length; j++) {
      const [u2, v2] = pairs[j];
      if ((u1 < u2 && v1 > v2) || (u1 > u2 && v1 < v2)) crossings++;
    }
  }
  return crossings;
}

export function layoutLayered(input, {
  direction = 'LR',
  nodeSep = 28,
  rankSep = 64,
  edgeSep = 16,
  margin = 24,
  routing = 'polyline',
  ranker = 'longest-path',
  maxSweeps = 12,
  pinRanks = true,
} = {}) {
  const g = normalizeGraph(input);
  if (!g.nodes.length) {
    return { nodes: [], edges: [], ranks: [], crossings: 0, bounds: { x: 0, y: 0, width: 0, height: 0 }, direction };
  }

  // Step 1: Break cycles deterministically via DFS back-edge reversal
  const { feedbackEdges } = findCycles(g);
  const feedbackIds = new Set(feedbackEdges.map(e => e.id));
  const selfLoops = [];
  const workEdges = [];
  for (const e of g.edges) {
    if (e.from === e.to) {
      selfLoops.push(e);
    } else if (feedbackIds.has(e.id)) {
      workEdges.push({ ...e, workFrom: e.to, workTo: e.from, reversed: true });
    } else {
      workEdges.push({ ...e, workFrom: e.from, workTo: e.to, reversed: false });
    }
  }

  // Step 2: Rank assignment on acyclic working edges
  const workOut = new Map(g.nodes.map(n => [n.id, []]));
  const workIn = new Map(g.nodes.map(n => [n.id, []]));
  for (const we of workEdges) {
    workOut.get(we.workFrom).push(we);
    workIn.get(we.workTo).push(we);
  }
  const workTopo = toposort({
    nodes: g.nodes.map(n => ({ id: n.id })),
    edges: workEdges.map(e => ({ from: e.workFrom, to: e.workTo })),
  });
  const rank = new Map();
  for (const id of workTopo.order) {
    const node = g.byId.get(id);
    let r = 0;
    for (const e of workIn.get(id)) {
      r = Math.max(r, (rank.get(e.workFrom) ?? 0) + 1);
    }
    if (pinRanks && Number.isInteger(node.rank)) {
      r = Math.max(r, node.rank);
    }
    rank.set(id, r);
  }

  if (ranker === 'tight') {
    for (let i = workTopo.order.length - 1; i >= 0; i--) {
      const id = workTopo.order[i];
      const node = g.byId.get(id);
      if (pinRanks && Number.isInteger(node.rank)) continue;
      const outs = workOut.get(id);
      if (!outs.length) continue;
      const minChildRank = Math.min(...outs.map(e => rank.get(e.workTo)));
      if (minChildRank - 1 > rank.get(id)) rank.set(id, minChildRank - 1);
    }
  }

  const minRank = Math.min(...rank.values());
  let maxRank = 0;
  for (const [id, r] of rank.entries()) {
    const nr = r - minRank;
    rank.set(id, nr);
    if (nr > maxRank) maxRank = nr;
  }

  // Step 3: Insert virtual dummy nodes for edges spanning > 1 rank
  const layers = Array.from({ length: maxRank + 1 }, () => []);
  const itemMeta = new Map();
  for (const n of g.nodes) {
    const r = rank.get(n.id);
    layers[r].push(n.id);
    itemMeta.set(n.id, { id: n.id, isDummy: false, w: n.w, h: n.h, orderKey: n.index });
  }

  const segOut = new Map();
  const segIn = new Map();
  const ensureSeg = id => {
    if (!segOut.has(id)) segOut.set(id, []);
    if (!segIn.has(id)) segIn.set(id, []);
  };
  for (const n of g.nodes) ensureSeg(n.id);

  const edgeChains = new Map();
  let dummyCount = 0;
  for (const we of workEdges) {
    const r0 = rank.get(we.workFrom);
    const r1 = rank.get(we.workTo);
    const chain = [we.workFrom];
    let prev = we.workFrom;
    for (let r = r0 + 1; r < r1; r++) {
      const dId = `__dummy_${dummyCount++}`;
      ensureSeg(dId);
      layers[r].push(dId);
      itemMeta.set(dId, { id: dId, isDummy: true, w: edgeSep, h: edgeSep, orderKey: 1e6 + dummyCount });
      segOut.get(prev).push(dId);
      segIn.get(dId).push(prev);
      chain.push(dId);
      prev = dId;
    }
    segOut.get(prev).push(we.workTo);
    segIn.get(we.workTo).push(prev);
    chain.push(we.workTo);
    edgeChains.set(we.id, { edge: we, chain });
  }

  // Step 4: Crossing minimization via alternating barycenter sweeps + adjacent swap polish
  const totalCrossings = ls => {
    let sum = 0;
    for (let r = 0; r < ls.length - 1; r++) sum += countLayerCrossings(ls[r], ls[r + 1], segOut);
    return sum;
  };

  let curLayers = layers.map(l => [...l]);
  let bestLayers = curLayers.map(l => [...l]);
  let bestCrossings = totalCrossings(curLayers);

  for (let sweep = 0; sweep < maxSweeps && bestCrossings > 0; sweep++) {
    const downward = sweep % 2 === 0;
    const startR = downward ? 1 : curLayers.length - 2;
    const endR = downward ? curLayers.length : -1;
    const stepR = downward ? 1 : -1;

    for (let r = startR; r !== endR; r += stepR) {
      const refLayer = curLayers[r - stepR];
      const refPos = new Map(refLayer.map((id, idx) => [id, idx]));
      const curPos = new Map(curLayers[r].map((id, idx) => [id, idx]));
      const adjMap = downward ? segIn : segOut;

      const scored = curLayers[r].map(id => {
        const nbrs = (adjMap.get(id) || []).map(nid => refPos.get(nid)).filter(p => p !== undefined);
        const bary = nbrs.length ? nbrs.reduce((a, b) => a + b, 0) / nbrs.length : curPos.get(id);
        return { id, bary, cur: curPos.get(id), key: itemMeta.get(id).orderKey };
      });
      scored.sort((a, b) => (a.bary - b.bary) || (a.cur - b.cur) || (a.key - b.key));
      curLayers[r] = scored.map(x => x.id);

      // Adjacent transposition polish
      for (let i = 0; i < curLayers[r].length - 1; i++) {
        const before = (r > 0 ? countLayerCrossings(curLayers[r - 1], curLayers[r], segOut) : 0) +
          (r < curLayers.length - 1 ? countLayerCrossings(curLayers[r], curLayers[r + 1], segOut) : 0);
        const tmp = curLayers[r][i];
        curLayers[r][i] = curLayers[r][i + 1];
        curLayers[r][i + 1] = tmp;
        const after = (r > 0 ? countLayerCrossings(curLayers[r - 1], curLayers[r], segOut) : 0) +
          (r < curLayers.length - 1 ? countLayerCrossings(curLayers[r], curLayers[r + 1], segOut) : 0);
        if (after > before) {
          curLayers[r][i + 1] = curLayers[r][i];
          curLayers[r][i] = tmp;
        }
      }
    }

    const c = totalCrossings(curLayers);
    if (c < bestCrossings) {
      bestCrossings = c;
      bestLayers = curLayers.map(l => [...l]);
    }
  }

  // Step 5: Coordinate placement respecting individual { w, h } and direction
  const isHoriz = direction === 'LR' || direction === 'RL';
  const isReversedDir = direction === 'RL' || direction === 'BT';
  const primaryDim = meta => (isHoriz ? meta.w : meta.h);
  const secondaryDim = meta => (isHoriz ? meta.h : meta.w);

  const rankPrimaryCenter = [];
  let cursor = 0;
  for (let r = 0; r < bestLayers.length; r++) {
    const maxP = bestLayers[r].reduce((m, id) => Math.max(m, primaryDim(itemMeta.get(id))), 1);
    rankPrimaryCenter.push(cursor + maxP * 0.5);
    cursor += maxP + rankSep;
  }

  const posPrimary = new Map();
  const posSecondary = new Map();
  for (let r = 0; r < bestLayers.length; r++) {
    const layer = bestLayers[r];
    let secCursor = 0;
    const rawSec = [];
    for (let i = 0; i < layer.length; i++) {
      const m = itemMeta.get(layer[i]);
      const d = secondaryDim(m);
      const sep = m.isDummy ? edgeSep : nodeSep;
      if (i > 0) secCursor += sep;
      rawSec.push(secCursor + d * 0.5);
      secCursor += d;
    }
    const halfSpan = secCursor * 0.5;
    for (let i = 0; i < layer.length; i++) {
      posPrimary.set(layer[i], rankPrimaryCenter[r]);
      posSecondary.set(layer[i], rawSec[i] - halfSpan);
    }
  }

  // Straighten dummy chains slightly toward neighbor median while keeping rank order & separation
  for (let pass = 0; pass < 2; pass++) {
    for (let r = 0; r < bestLayers.length; r++) {
      const layer = bestLayers[r];
      const target = layer.map(id => {
        const m = itemMeta.get(id);
        if (!m.isDummy) return posSecondary.get(id);
        const nbrs = [...(segIn.get(id) || []), ...(segOut.get(id) || [])];
        if (!nbrs.length) return posSecondary.get(id);
        return nbrs.reduce((s, nid) => s + posSecondary.get(nid), 0) / nbrs.length;
      });
      // Enforce non-overlap along layer order
      for (let i = 1; i < layer.length; i++) {
        const prevM = itemMeta.get(layer[i - 1]);
        const curM = itemMeta.get(layer[i]);
        const minGap = (secondaryDim(prevM) + secondaryDim(curM)) * 0.5 + (prevM.isDummy || curM.isDummy ? edgeSep : nodeSep);
        if (target[i] < target[i - 1] + minGap) target[i] = target[i - 1] + minGap;
      }
      for (let i = 0; i < layer.length; i++) posSecondary.set(layer[i], target[i]);
    }
  }

  const maxPrimarySpan = rankPrimaryCenter.length ? rankPrimaryCenter[rankPrimaryCenter.length - 1] : 0;
  const toXY = id => {
    const p = isReversedDir ? maxPrimarySpan - posPrimary.get(id) : posPrimary.get(id);
    const s = posSecondary.get(id);
    return isHoriz ? [p, s] : [s, p];
  };

  const laidNodes = g.nodes.map(n => {
    const [x, y] = toXY(n.id);
    return { ...n, x, y, rank: rank.get(n.id) };
  });
  const nodeMap = new Map(laidNodes.map(n => [n.id, n]));

  // Step 6: Edge routing & box perimeter clipping
  const laidEdges = [];
  for (const e of g.edges) {
    if (e.from === e.to) {
      const n = nodeMap.get(e.from);
      const rx = n.w * 0.5, ry = n.h * 0.5;
      const loopW = Math.max(24, nodeSep * 0.9);
      const loopH = Math.max(22, nodeSep * 0.8);
      const pts = [
        [n.x + rx * 0.45, n.y - ry],
        [n.x + rx * 0.45, n.y - ry - loopH],
        [n.x + rx + loopW, n.y - ry - loopH],
        [n.x + rx + loopW, n.y],
        [n.x + rx, n.y],
      ];
      laidEdges.push({ ...e, reversed: false, points: routing === 'spline' ? sampleCatmullRom(pts) : pts });
      continue;
    }

    const entry = edgeChains.get(e.id);
    const rawPts = entry.chain.map(id => toXY(id));
    if (entry.edge.reversed) rawPts.reverse();

    const fromNode = nodeMap.get(e.from);
    const toNode = nodeMap.get(e.to);
    const clipped = rawPts.map(p => [p[0], p[1]]);
    clipped[0] = clipSegmentToBox(fromNode, rawPts[0], rawPts[1]);
    clipped[clipped.length - 1] = clipSegmentToBox(toNode, rawPts[rawPts.length - 1], rawPts[rawPts.length - 2]);

    let finalPts = dedupePolyline(clipped);
    if (finalPts.length < 2) {
      finalPts = [
        [fromNode.x, fromNode.y],
        [toNode.x, toNode.y],
      ];
    }

    if (routing === 'ortho') {
      const ortho = [finalPts[0]];
      for (let i = 0; i < finalPts.length - 1; i++) {
        const a = finalPts[i], b = finalPts[i + 1];
        if (isHoriz) {
          const midX = (a[0] + b[0]) * 0.5;
          ortho.push([midX, a[1]], [midX, b[1]], b);
        } else {
          const midY = (a[1] + b[1]) * 0.5;
          ortho.push([a[0], midY], [b[0], midY], b);
        }
      }
      finalPts = dedupePolyline(ortho);
    } else if (routing === 'spline') {
      finalPts = sampleCatmullRom(finalPts);
    }

    laidEdges.push({ ...e, reversed: entry.edge.reversed, points: finalPts });
  }

  // Shift so bounds start cleanly at (margin, margin)
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const n of laidNodes) {
    minX = Math.min(minX, n.x - n.w * 0.5);
    minY = Math.min(minY, n.y - n.h * 0.5);
    maxX = Math.max(maxX, n.x + n.w * 0.5);
    maxY = Math.max(maxY, n.y + n.h * 0.5);
  }
  for (const e of laidEdges) {
    for (const [px, py] of e.points) {
      minX = Math.min(minX, px); minY = Math.min(minY, py);
      maxX = Math.max(maxX, px); maxY = Math.max(maxY, py);
    }
  }
  const shiftX = margin - minX;
  const shiftY = margin - minY;
  for (const n of laidNodes) { n.x += shiftX; n.y += shiftY; }
  for (const e of laidEdges) { e.points = e.points.map(([px, py]) => [px + shiftX, py + shiftY]); }

  const ranks = bestLayers.map(layer => layer.filter(id => !itemMeta.get(id).isDummy));
  return {
    nodes: laidNodes,
    edges: laidEdges,
    ranks,
    crossings: bestCrossings,
    bounds: {
      x: 0,
      y: 0,
      width: Math.max(0, maxX - minX) + margin * 2,
      height: Math.max(0, maxY - minY) + margin * 2,
    },
    direction,
  };
}

// ---------- 6. Deterministic Seeded 2D/3D Force Layout (d3-force-inspired) ----------

function buildQuadtree(nodes) {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const n of nodes) {
    if (n.x < minX) minX = n.x;
    if (n.y < minY) minY = n.y;
    if (n.x > maxX) maxX = n.x;
    if (n.y > maxY) maxY = n.y;
  }
  const size = Math.max(1, maxX - minX, maxY - minY) + 1;
  const root = { x0: minX, y0: minY, size, mass: 0, cx: 0, cy: 0, body: null, children: null };

  const insert = (cell, body, depth) => {
    const newMass = cell.mass + 1;
    cell.cx = (cell.cx * cell.mass + body.x) / newMass;
    cell.cy = (cell.cy * cell.mass + body.y) / newMass;
    cell.mass = newMass;

    if (depth >= 16) {
      if (!cell.body) cell.body = body;
      return;
    }
    if (cell.mass === 1) {
      cell.body = body;
      return;
    }
    if (!cell.children) {
      const half = cell.size * 0.5;
      cell.children = [
        { x0: cell.x0, y0: cell.y0, size: half, mass: 0, cx: 0, cy: 0, body: null, children: null },
        { x0: cell.x0 + half, y0: cell.y0, size: half, mass: 0, cx: 0, cy: 0, body: null, children: null },
        { x0: cell.x0, y0: cell.y0 + half, size: half, mass: 0, cx: 0, cy: 0, body: null, children: null },
        { x0: cell.x0 + half, y0: cell.y0 + half, size: half, mass: 0, cx: 0, cy: 0, body: null, children: null },
      ];
      const prev = cell.body;
      cell.body = null;
      if (prev) {
        const q = (prev.x >= cell.x0 + half ? 1 : 0) + (prev.y >= cell.y0 + half ? 2 : 0);
        insert(cell.children[q], prev, depth + 1);
      }
    }
    const half = cell.size * 0.5;
    const q = (body.x >= cell.x0 + half ? 1 : 0) + (body.y >= cell.y0 + half ? 2 : 0);
    insert(cell.children[q], body, depth + 1);
  };

  for (const n of nodes) insert(root, n, 0);
  return root;
}

function applyQuadtreeCharge(cell, node, charge, alpha, theta2, rand) {
  if (!cell || cell.mass === 0) return;
  if (cell.body === node && !cell.children) return;
  let dx = cell.cx - node.x;
  let dy = cell.cy - node.y;
  let d2 = dx * dx + dy * dy;
  if (d2 < 1e-4) {
    dx = (rand.next() - 0.5) * 1e-2;
    dy = (rand.next() - 0.5) * 1e-2;
    d2 = dx * dx + dy * dy + 1e-4;
  }
  if (!cell.children || (cell.size * cell.size) / d2 < theta2) {
    const k = (charge * cell.mass * alpha) / Math.max(4, d2);
    node.vx += dx * k;
    node.vy += dy * k;
    return;
  }
  for (let i = 0; i < 4; i++) {
    if (cell.children[i].mass > 0) applyQuadtreeCharge(cell.children[i], node, charge, alpha, theta2, rand);
  }
}

function buildOctree(nodes) {
  let minX = Infinity, minY = Infinity, minZ = Infinity;
  let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
  for (const n of nodes) {
    if (n.x < minX) minX = n.x; if (n.y < minY) minY = n.y; if (n.z < minZ) minZ = n.z;
    if (n.x > maxX) maxX = n.x; if (n.y > maxY) maxY = n.y; if (n.z > maxZ) maxZ = n.z;
  }
  const size = Math.max(1, maxX - minX, maxY - minY, maxZ - minZ) + 1;
  const root = { x0: minX, y0: minY, z0: minZ, size, mass: 0, cx: 0, cy: 0, cz: 0, body: null, children: null };

  const insert = (cell, body, depth) => {
    const newMass = cell.mass + 1;
    cell.cx = (cell.cx * cell.mass + body.x) / newMass;
    cell.cy = (cell.cy * cell.mass + body.y) / newMass;
    cell.cz = (cell.cz * cell.mass + body.z) / newMass;
    cell.mass = newMass;
    if (depth >= 14) { if (!cell.body) cell.body = body; return; }
    if (cell.mass === 1) { cell.body = body; return; }
    if (!cell.children) {
      const h = cell.size * 0.5;
      cell.children = [];
      for (let o = 0; o < 8; o++) {
        cell.children.push({
          x0: cell.x0 + (o & 1 ? h : 0),
          y0: cell.y0 + (o & 2 ? h : 0),
          z0: cell.z0 + (o & 4 ? h : 0),
          size: h, mass: 0, cx: 0, cy: 0, cz: 0, body: null, children: null,
        });
      }
      const prev = cell.body;
      cell.body = null;
      if (prev) {
        const o = (prev.x >= cell.x0 + h ? 1 : 0) + (prev.y >= cell.y0 + h ? 2 : 0) + (prev.z >= cell.z0 + h ? 4 : 0);
        insert(cell.children[o], prev, depth + 1);
      }
    }
    const h = cell.size * 0.5;
    const o = (body.x >= cell.x0 + h ? 1 : 0) + (body.y >= cell.y0 + h ? 2 : 0) + (body.z >= cell.z0 + h ? 4 : 0);
    insert(cell.children[o], body, depth + 1);
  };

  for (const n of nodes) insert(root, n, 0);
  return root;
}

function applyOctreeCharge(cell, node, charge, alpha, theta2, rand) {
  if (!cell || cell.mass === 0) return;
  if (cell.body === node && !cell.children) return;
  let dx = cell.cx - node.x;
  let dy = cell.cy - node.y;
  let dz = cell.cz - node.z;
  let d2 = dx * dx + dy * dy + dz * dz;
  if (d2 < 1e-4) {
    dx = (rand.next() - 0.5) * 1e-2;
    dy = (rand.next() - 0.5) * 1e-2;
    dz = (rand.next() - 0.5) * 1e-2;
    d2 = dx * dx + dy * dy + dz * dz + 1e-4;
  }
  if (!cell.children || (cell.size * cell.size) / d2 < theta2) {
    const k = (charge * cell.mass * alpha) / Math.max(4, d2);
    node.vx += dx * k;
    node.vy += dy * k;
    node.vz += dz * k;
    return;
  }
  for (let i = 0; i < 8; i++) {
    if (cell.children[i].mass > 0) applyOctreeCharge(cell.children[i], node, charge, alpha, theta2, rand);
  }
}

function runForceSimulation(g, opts, stopTicks, captureAt = null) {
  const {
    dim = 2,
    seed = 1,
    linkDistance = 80,
    linkStrength = null,
    charge = -220,
    collide = true,
    collidePad = 6,
    centerStrength = 0.08,
    groupStrength = 0,
    alphaDecay = 0.0228,
    velocityDecay = 0.4,
    theta = 0.9,
  } = opts;

  const is3D = dim === 3;
  const rand = rng(seed);
  const N = g.nodes.length;
  const sphereScale = 14 * Math.cbrt(Math.max(1, N));

  const simNodes = g.nodes.map((n, i) => {
    let x, y, z = 0;
    if (Number.isFinite(n.fx) && Number.isFinite(n.fy)) {
      x = n.fx; y = n.fy; z = is3D ? finiteOr(n.fz, 0) : 0;
    } else if (Number.isFinite(n.x) && Number.isFinite(n.y)) {
      x = n.x; y = n.y; z = is3D ? finiteOr(n.z, 0) : 0;
    } else if (is3D) {
      const fy = 1 - (2 * (i + 0.5)) / Math.max(1, N);
      const rad = Math.sqrt(Math.max(0, 1 - fy * fy));
      const ang = i * GOLDEN_ANGLE;
      x = Math.cos(ang) * rad * sphereScale;
      y = fy * sphereScale;
      z = Math.sin(ang) * rad * sphereScale;
    } else {
      const rad = 10 * Math.sqrt(0.5 + i);
      const ang = i * GOLDEN_ANGLE;
      x = rad * Math.cos(ang);
      y = rad * Math.sin(ang);
    }
    return {
      ...n,
      x, y, z,
      vx: 0, vy: 0, vz: 0,
      deg: Math.max(1, g.adj.get(n.id).length),
      colR: n.r + collidePad,
    };
  });

  const simById = new Map(simNodes.map(n => [n.id, n]));
  const simEdges = g.edges.map(e => {
    const a = simById.get(e.from);
    const b = simById.get(e.to);
    const dist = typeof linkDistance === 'function' ? linkDistance(e) : finiteOr(e.distance, linkDistance);
    const str = typeof linkStrength === 'function'
      ? linkStrength(e)
      : (Number.isFinite(linkStrength) ? linkStrength : 1 / Math.min(a.deg, b.deg));
    const bias = a.deg / (a.deg + b.deg);
    return { edge: e, a, b, dist, str, bias };
  });

  const groupsMap = new Map();
  if (groupStrength > 0) {
    for (const n of simNodes) {
      if (n.group === undefined || n.group === null) continue;
      const gk = String(n.group);
      if (!groupsMap.has(gk)) groupsMap.set(gk, []);
      groupsMap.get(gk).push(n);
    }
  }

  let alpha = 1;
  const keepVel = 1 - velocityDecay;
  const theta2 = theta * theta;
  let captured = null;

  const snap = () => simNodes.map(n => [n.x, n.y, n.z]);
  if (captureAt === 0) captured = snap();

  for (let tick = 1; tick <= stopTicks; tick++) {
    alpha += (0 - alpha) * alphaDecay;

    // 1. Link spring force (degree-weighted bias, matching d3-force)
    for (const l of simEdges) {
      let dx = l.b.x + l.b.vx - l.a.x - l.a.vx;
      let dy = l.b.y + l.b.vy - l.a.y - l.a.vy;
      let dz = is3D ? (l.b.z + l.b.vz - l.a.z - l.a.vz) : 0;
      let d = Math.hypot(dx, dy, dz);
      if (d < 1e-4) {
        dx = (rand.next() - 0.5) * 1e-2;
        dy = (rand.next() - 0.5) * 1e-2;
        dz = is3D ? (rand.next() - 0.5) * 1e-2 : 0;
        d = Math.hypot(dx, dy, dz) || 1e-2;
      }
      const k = ((d - l.dist) / d) * alpha * l.str;
      const fx = dx * k, fy = dy * k, fz = dz * k;
      if (!l.b.fixed) { l.b.vx -= fx * l.bias; l.b.vy -= fy * l.bias; if (is3D) l.b.vz -= fz * l.bias; }
      if (!l.a.fixed) { l.a.vx += fx * (1 - l.bias); l.a.vy += fy * (1 - l.bias); if (is3D) l.a.vz += fz * (1 - l.bias); }
    }

    // 2. Many-body repulsion (exact O(N^2) for N <= 120, Barnes-Hut for N > 120)
    if (charge !== 0 && N > 1) {
      if (N <= 120) {
        for (let i = 0; i < N; i++) {
          const a = simNodes[i];
          for (let j = i + 1; j < N; j++) {
            const b = simNodes[j];
            let dx = b.x - a.x, dy = b.y - a.y, dz = is3D ? (b.z - a.z) : 0;
            let d2 = dx * dx + dy * dy + dz * dz;
            if (d2 < 1e-4) {
              dx = (rand.next() - 0.5) * 1e-2;
              dy = (rand.next() - 0.5) * 1e-2;
              dz = is3D ? (rand.next() - 0.5) * 1e-2 : 0;
              d2 = dx * dx + dy * dy + dz * dz + 1e-4;
            }
            const k = (charge * alpha) / Math.max(4, d2);
            if (!a.fixed) { a.vx += dx * k; a.vy += dy * k; if (is3D) a.vz += dz * k; }
            if (!b.fixed) { b.vx -= dx * k; b.vy -= dy * k; if (is3D) b.vz -= dz * k; }
          }
        }
      } else if (is3D) {
        const tree = buildOctree(simNodes);
        for (const n of simNodes) if (!n.fixed) applyOctreeCharge(tree, n, charge, alpha, theta2, rand);
      } else {
        const tree = buildQuadtree(simNodes);
        for (const n of simNodes) if (!n.fixed) applyQuadtreeCharge(tree, n, charge, alpha, theta2, rand);
      }
    }

    // 3. Collision repulsion
    if (collide && N > 1) {
      for (let i = 0; i < N; i++) {
        const a = simNodes[i];
        for (let j = i + 1; j < N; j++) {
          const b = simNodes[j];
          if (a.fixed && b.fixed) continue;
          const minDist = a.colR + b.colR;
          let dx = (b.x + b.vx) - (a.x + a.vx);
          let dy = (b.y + b.vy) - (a.y + a.vy);
          let dz = is3D ? ((b.z + b.vz) - (a.z + a.vz)) : 0;
          let d2 = dx * dx + dy * dy + dz * dz;
          if (d2 >= minDist * minDist) continue;
          if (d2 < 1e-6) {
            dx = (rand.next() - 0.5) * 1e-2;
            dy = (rand.next() - 0.5) * 1e-2;
            dz = is3D ? (rand.next() - 0.5) * 1e-2 : 0;
            d2 = dx * dx + dy * dy + dz * dz + 1e-6;
          }
          const d = Math.sqrt(d2);
          const push = ((minDist - d) / d) * 0.5;
          if (!a.fixed) { a.vx -= dx * push; a.vy -= dy * push; if (is3D) a.vz -= dz * push; }
          if (!b.fixed) { b.vx += dx * push; b.vy += dy * push; if (is3D) b.vz += dz * push; }
        }
      }
    }

    // 4. Centering gravity & optional group pull
    if (centerStrength > 0) {
      const k = centerStrength * alpha;
      for (const n of simNodes) {
        if (n.fixed) continue;
        n.vx -= n.x * k;
        n.vy -= n.y * k;
        if (is3D) n.vz -= n.z * k;
      }
    }
    if (groupStrength > 0 && groupsMap.size) {
      const k = groupStrength * alpha;
      for (const members of groupsMap.values()) {
        if (members.length < 2) continue;
        let cx = 0, cy = 0, cz = 0;
        for (const n of members) { cx += n.x; cy += n.y; cz += n.z; }
        cx /= members.length; cy /= members.length; cz /= members.length;
        for (const n of members) {
          if (n.fixed) continue;
          n.vx += (cx - n.x) * k;
          n.vy += (cy - n.y) * k;
          if (is3D) n.vz += (cz - n.z) * k;
        }
      }
    }

    // 5. Velocity Verlet integration
    for (const n of simNodes) {
      if (n.fixed) { n.vx = 0; n.vy = 0; n.vz = 0; continue; }
      n.vx *= keepVel;
      n.vy *= keepVel;
      n.x += n.vx;
      n.y += n.vy;
      if (is3D) { n.vz *= keepVel; n.z += n.vz; }
    }

    if (captureAt === tick) captured = snap();
  }

  return { simNodes, captured };
}

function finalizeForceLayout(g, rawNodes, { dim = 2, margin = 24, preventOverlap = false, constraints = [], collidePad = 6, seed = 1, ticks = 180 }) {
  const is3D = dim === 3;
  let nodes = rawNodes.map(({ vx, vy, vz, deg, colR, ...rest }) => ({ ...rest, z: is3D ? rest.z : 0 }));
  let groups = [];

  if (!is3D && (preventOverlap || (constraints && constraints.length))) {
    const res = resolveOverlap(nodes, { pad: collidePad, constraints });
    nodes = res.nodes.map(n => ({ ...n, z: 0 }));
    groups = res.groups;
  }

  let minX = Infinity, minY = Infinity, minZ = Infinity;
  let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
  for (const n of nodes) {
    minX = Math.min(minX, n.x - (is3D ? n.r : n.w * 0.5));
    minY = Math.min(minY, n.y - (is3D ? n.r : n.h * 0.5));
    maxX = Math.max(maxX, n.x + (is3D ? n.r : n.w * 0.5));
    maxY = Math.max(maxY, n.y + (is3D ? n.r : n.h * 0.5));
    if (is3D) {
      minZ = Math.min(minZ, n.z - n.r);
      maxZ = Math.max(maxZ, n.z + n.r);
    }
  }
  for (const grp of groups) {
    minX = Math.min(minX, grp.x); minY = Math.min(minY, grp.y);
    maxX = Math.max(maxX, grp.x + grp.width); maxY = Math.max(maxY, grp.y + grp.height);
  }

  if (!is3D && nodes.length) {
    const sx = margin - minX;
    const sy = margin - minY;
    for (const n of nodes) { n.x += sx; n.y += sy; }
    for (const grp of groups) { grp.x += sx; grp.y += sy; }
  }

  const nodeMap = new Map(nodes.map(n => [n.id, n]));
  const edges = g.edges.map(e => {
    const a = nodeMap.get(e.from);
    const b = nodeMap.get(e.to);
    if (is3D) {
      return { ...e, points: [[a.x, a.y, a.z], [b.x, b.y, b.z]] };
    }
    if (a.id === b.id) {
      const rx = a.w * 0.5, ry = a.h * 0.5;
      return {
        ...e,
        points: [
          [a.x + rx * 0.4, a.y - ry],
          [a.x + rx * 0.4, a.y - ry - 24],
          [a.x + rx + 24, a.y - ry - 24],
          [a.x + rx + 24, a.y],
          [a.x + rx, a.y],
        ],
      };
    }
    const p0 = clipSegmentToBox(a, [a.x, a.y], [b.x, b.y]);
    const p1 = clipSegmentToBox(b, [b.x, b.y], [a.x, a.y]);
    return { ...e, points: [p0, p1] };
  });

  const bounds = !nodes.length
    ? (is3D ? { x: 0, y: 0, z: 0, width: 0, height: 0, depth: 0 } : { x: 0, y: 0, width: 0, height: 0 })
    : is3D
      ? { x: minX, y: minY, z: minZ, width: Math.max(0, maxX - minX), height: Math.max(0, maxY - minY), depth: Math.max(0, maxZ - minZ) }
      : { x: 0, y: 0, width: Math.max(0, maxX - minX) + margin * 2, height: Math.max(0, maxY - minY) + margin * 2 };

  return { nodes, edges, groups, bounds, ticks, dim, seed };
}

export function layoutForce(input, opts = {}) {
  const g = normalizeGraph(input);
  const ticks = Math.max(0, Math.floor(finiteOr(opts.ticks, 180)));
  const { simNodes } = runForceSimulation(g, opts, ticks);
  return finalizeForceLayout(g, simNodes, { ...opts, ticks });
}

export function layoutForceAt(input, u = 1, opts = {}) {
  const g = normalizeGraph(input);
  const maxTicks = Math.max(1, Math.floor(finiteOr(opts.ticks, 180)));
  const progress = clamp01(finiteOr(u, 1));
  const exact = progress * maxTicks;
  const k0 = Math.floor(exact);
  const k1 = Math.ceil(exact);
  const frac = exact - k0;

  const { simNodes, captured } = runForceSimulation(g, opts, k1, k0);
  if (captured && k1 > k0 && frac > 0 && frac < 1) {
    for (let i = 0; i < simNodes.length; i++) {
      simNodes[i].x = captured[i][0] + (simNodes[i].x - captured[i][0]) * frac;
      simNodes[i].y = captured[i][1] + (simNodes[i].y - captured[i][1]) * frac;
      simNodes[i].z = captured[i][2] + (simNodes[i].z - captured[i][2]) * frac;
    }
  } else if (captured && k1 === k0) {
    for (let i = 0; i < simNodes.length; i++) {
      simNodes[i].x = captured[i][0];
      simNodes[i].y = captured[i][1];
      simNodes[i].z = captured[i][2];
    }
  }
  return finalizeForceLayout(g, simNodes, { ...opts, ticks: exact });
}

// ---------- 7. Isometric World-Space Compiler ----------

export function graphToIsoSpec(laidOut = {}, {
  scale = 1,
  z = 0,
  defaultShape = 'hex',
  defaultTone = 'sky',
} = {}) {
  const srcNodes = Array.isArray(laidOut.nodes) ? laidOut.nodes : [];
  const srcEdges = Array.isArray(laidOut.edges) ? laidOut.edges : [];
  const b = laidOut.bounds || computeBoxBounds(srcNodes);
  const cx = (b.x || 0) + (b.width || 0) * 0.5;
  const cy = (b.y || 0) + (b.height || 0) * 0.5;
  const s = finiteOr(scale, 1);

  const mapPt = ([px, py, pz = z]) => [(px - cx) * s, (py - cy) * s, finiteOr(pz, z)];

  const nodes = srcNodes.map(n => {
    const [wx, wy, wz] = mapPt([n.x ?? 0, n.y ?? 0, n.z ?? z]);
    return {
      id: n.id,
      x: wx,
      y: wy,
      z: wz,
      shape: n.shape || defaultShape,
      tone: n.tone || defaultTone,
      title: n.title ?? n.label ?? n.id,
      sub: n.sub ?? '',
      part: n.part ?? n.id,
      status: n.status ?? '',
      rx: n.rx,
      ry: n.ry,
      h: n.isoH,
    };
  });

  const nodeMap = new Map(nodes.map(n => [n.id, n]));
  const wires = srcEdges.map(e => {
    const rawPts = Array.isArray(e.points) && e.points.length >= 2
      ? e.points.map(mapPt)
      : (() => {
          const a = nodeMap.get(e.from);
          const bNode = nodeMap.get(e.to);
          return a && bNode ? [[a.x, a.y, a.z], [bNode.x, bNode.y, bNode.z]] : [];
        })();
    return {
      id: e.id,
      from: e.from,
      to: e.to,
      points: rawPts,
      tone: e.tone || 'ink',
      dashed: Boolean(e.dashed),
      label: e.label || '',
      part: e.part || e.id,
    };
  });

  return {
    nodes,
    wires,
    bounds: {
      width: (b.width || 0) * s,
      height: (b.height || 0) * s,
    },
  };
}
