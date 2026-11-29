// Optional on-demand external graph layout adapters for @saxster/atlas.
// Zero static external imports (passes tools/style.mjs auditImportClosure).
// - loadElk / layoutWithElk: dynamic import of elkjs (EPL-2.0, loaded on demand from jsDelivr; never vendored in engine/)
// - loadMsagl / layoutWithMsagl: dynamic import of @msagl/core (MIT, loaded on demand from jsDelivr)
// - layoutAuto: automatic graceful offline fallback to pure MIT engine/graph.js (layoutLayered + resolveOverlap)
import { normalizeGraph, layoutLayered, resolveOverlap, clipSegmentToBox } from '../engine/graph.js';

export const DEFAULT_ELK_URL = 'https://cdn.jsdelivr.net/npm/elkjs@0.12.2/lib/elk.bundled.js/+esm';
export const DEFAULT_MSAGL_URL = 'https://cdn.jsdelivr.net/npm/@msagl/core@1.1.25/+esm';

const ELK_DIR = {
  LR: 'RIGHT',
  RL: 'LEFT',
  TB: 'DOWN',
  BT: 'UP',
  RIGHT: 'RIGHT',
  LEFT: 'LEFT',
  DOWN: 'DOWN',
  UP: 'UP',
};

const PORT_SIDE = {
  N: 'NORTH', NORTH: 'NORTH',
  S: 'SOUTH', SOUTH: 'SOUTH',
  E: 'EAST', EAST: 'EAST',
  W: 'WEST', WEST: 'WEST',
};

export async function loadElk({ moduleUrl = DEFAULT_ELK_URL, importer = null } = {}) {
  const mod = typeof importer === 'function'
    ? await importer(moduleUrl)
    : await import(/* @vite-ignore */ moduleUrl);
  const Ctor = mod?.default?.default || mod?.default || mod?.ELK || mod;
  if (typeof Ctor === 'function') return new Ctor();
  if (Ctor && typeof Ctor.layout === 'function') return Ctor;
  throw new Error('loadElk: resolved module does not expose an ELK constructor or layout() method');
}

export async function layoutWithElk(input, {
  algorithm = 'layered',
  direction = 'LR',
  nodeSep = 28,
  rankSep = 64,
  edgeRouting = 'ORTHOGONAL',
  ports = null,
  groups = null,
  elk = null,
  moduleUrl = DEFAULT_ELK_URL,
  importer = null,
} = {}) {
  const g = normalizeGraph(input);
  const instance = elk || await loadElk({ moduleUrl, importer });
  const elkDir = ELK_DIR[String(direction || 'LR').toUpperCase()] || 'RIGHT';

  const portLookup = new Map();
  if (ports && typeof ports === 'object') {
    for (const [nodeId, list] of Object.entries(ports)) {
      portLookup.set(nodeId, (list || []).map((p, idx) => ({
        id: String(p.id || `${nodeId}_p${idx}`),
        width: Number(p.w ?? p.width ?? 6) || 6,
        height: Number(p.h ?? p.height ?? 6) || 6,
        layoutOptions: p.side ? { 'elk.port.side': PORT_SIDE[String(p.side).toUpperCase()] || 'EAST' } : undefined,
      })));
    }
  }

  const groupMembers = new Map();
  const nodeGroup = new Map();
  for (const grp of groups || []) {
    const gid = String(grp.id);
    groupMembers.set(gid, []);
    for (const nid of grp.ids || []) nodeGroup.set(String(nid), gid);
  }

  const makeElkNode = n => {
    const nPorts = portLookup.get(n.id);
    const out = { id: n.id, width: n.w, height: n.h };
    if (nPorts && nPorts.length) {
      out.ports = nPorts;
      out.layoutOptions = { 'elk.portConstraints': 'FIXED_SIDE' };
    }
    return out;
  };

  const rootChildren = [];
  for (const n of g.nodes) {
    const gid = nodeGroup.get(n.id);
    if (gid && groupMembers.has(gid)) groupMembers.get(gid).push(makeElkNode(n));
    else rootChildren.push(makeElkNode(n));
  }
  for (const grp of groups || []) {
    const gid = String(grp.id);
    const pad = Number(grp.pad ?? 16) || 16;
    rootChildren.push({
      id: gid,
      children: groupMembers.get(gid) || [],
      layoutOptions: {
        'elk.padding': `[top=${pad},left=${pad},bottom=${pad},right=${pad}]`,
      },
    });
  }

  const elkGraph = {
    id: 'root',
    layoutOptions: {
      'elk.algorithm': algorithm,
      'elk.direction': elkDir,
      'elk.spacing.nodeNode': String(nodeSep),
      'elk.layered.spacing.nodeNodeBetweenLayers': String(rankSep),
      'elk.edgeRouting': edgeRouting,
    },
    children: rootChildren,
    edges: g.edges.map(e => ({
      id: e.id,
      sources: [e.fromPort || e.from],
      targets: [e.toPort || e.to],
    })),
  };

  const laid = await instance.layout(elkGraph);
  const posById = new Map();
  const outGroups = [];

  const collectChildren = (parent, ox = 0, oy = 0) => {
    for (const ch of parent.children || []) {
      const gx = ox + (Number(ch.x) || 0);
      const gy = oy + (Number(ch.y) || 0);
      const gw = Number(ch.width) || 0;
      const gh = Number(ch.height) || 0;
      if (ch.children && ch.children.length) {
        outGroups.push({
          id: ch.id,
          ids: ch.children.map(c => c.id),
          x: gx,
          y: gy,
          width: gw,
          height: gh,
        });
        collectChildren(ch, gx, gy);
      } else {
        posById.set(ch.id, { x: gx + gw * 0.5, y: gy + gh * 0.5, w: gw, h: gh, ports: ch.ports || [] });
      }
    }
  };
  collectChildren(laid, 0, 0);

  const edgeSections = new Map();
  const collectEdges = (container, ox = 0, oy = 0) => {
    for (const e of container.edges || []) {
      const pts = [];
      for (const sec of e.sections || []) {
        if (sec.startPoint) pts.push([ox + sec.startPoint.x, oy + sec.startPoint.y]);
        for (const bp of sec.bendPoints || []) pts.push([ox + bp.x, oy + bp.y]);
        if (sec.endPoint) pts.push([ox + sec.endPoint.x, oy + sec.endPoint.y]);
      }
      if (pts.length >= 2) edgeSections.set(e.id, pts);
    }
    for (const ch of container.children || []) {
      if (ch.children && ch.children.length) {
        collectEdges(ch, ox + (Number(ch.x) || 0), oy + (Number(ch.y) || 0));
      }
    }
  };
  collectEdges(laid, 0, 0);

  const nodes = g.nodes.map(n => {
    const p = posById.get(n.id);
    return {
      ...n,
      x: p ? p.x : 0,
      y: p ? p.y : 0,
      w: p && p.w > 0 ? p.w : n.w,
      h: p && p.h > 0 ? p.h : n.h,
      ports: p?.ports || [],
    };
  });
  const nodeMap = new Map(nodes.map(n => [n.id, n]));
  const edges = g.edges.map(e => {
    const pts = edgeSections.get(e.id) || [
      [nodeMap.get(e.from).x, nodeMap.get(e.from).y],
      [nodeMap.get(e.to).x, nodeMap.get(e.to).y],
    ];
    return { ...e, points: pts };
  });

  const width = Number(laid.width) || Math.max(0, ...nodes.map(n => n.x + n.w * 0.5));
  const height = Number(laid.height) || Math.max(0, ...nodes.map(n => n.y + n.h * 0.5));

  return {
    nodes,
    edges,
    groups: outGroups,
    bounds: { x: 0, y: 0, width, height },
    engine: 'elk',
  };
}

export async function loadMsagl({ moduleUrl = DEFAULT_MSAGL_URL, importer = null } = {}) {
  const mod = typeof importer === 'function'
    ? await importer(moduleUrl)
    : await import(/* @vite-ignore */ moduleUrl);
  const core = mod?.Graph ? mod : (mod?.default?.Graph ? mod.default : mod);
  if (!core || typeof core !== 'object') {
    throw new Error('loadMsagl: resolved module is not a valid @msagl/core namespace');
  }
  return core;
}

function sampleMsaglCurve(curve, fallbackA, fallbackB) {
  if (!curve) return [fallbackA, fallbackB];
  if (Array.isArray(curve)) return curve.map(p => [Number(p.x ?? p[0]) || 0, Number(p.y ?? p[1]) || 0]);
  if (typeof curve.value === 'function' && Number.isFinite(curve.parStart) && Number.isFinite(curve.parEnd)) {
    const pts = [];
    const steps = 10;
    for (let i = 0; i <= steps; i++) {
      const t = curve.parStart + ((curve.parEnd - curve.parStart) * i) / steps;
      const p = curve.value(t);
      if (p) pts.push([Number(p.x) || 0, Number(p.y) || 0]);
    }
    if (pts.length >= 2) return pts;
  }
  if (curve.start && curve.end) {
    return [[Number(curve.start.x) || 0, Number(curve.start.y) || 0], [Number(curve.end.x) || 0, Number(curve.end.y) || 0]];
  }
  return [fallbackA, fallbackB];
}

export async function layoutWithMsagl(input, {
  direction = 'LR',
  nodeSep = 28,
  rankSep = 64,
  margin = 24,
  msagl = null,
  moduleUrl = DEFAULT_MSAGL_URL,
  importer = null,
} = {}) {
  const g = normalizeGraph(input);
  const core = msagl || await loadMsagl({ moduleUrl, importer });
  const { Graph, Node, Edge, GeomGraph, GeomNode, GeomEdge, CurveFactory, Point, SugiyamaLayoutSettings, LayerDirectionEnum, layoutGraphWithSugiyama, layoutGraphWithSugiayma } = core;

  const graph = new Graph('atlas');
  const geomGraph = new GeomGraph(graph);
  const gNodes = new Map();

  for (const n of g.nodes) {
    const node = new Node(n.id);
    graph.addNode(node);
    const gn = new GeomNode(node);
    if (CurveFactory?.mkRectangleWithRoundedCorners && Point) {
      gn.boundaryCurve = CurveFactory.mkRectangleWithRoundedCorners(n.w, n.h, 4, 4, new Point(0, 0));
    } else {
      gn.width = n.w;
      gn.height = n.h;
    }
    gNodes.set(n.id, gn);
  }

  const gEdges = new Map();
  for (const e of g.edges) {
    const src = graph.findNode(e.from);
    const dst = graph.findNode(e.to);
    const edge = new Edge(src, dst);
    const ge = new GeomEdge(edge);
    gEdges.set(e.id, ge);
  }

  const settings = SugiyamaLayoutSettings ? new SugiyamaLayoutSettings() : {};
  if (settings) {
    settings.NodeSeparation = nodeSep;
    settings.LayerSeparation = rankSep;
    if (LayerDirectionEnum) {
      const dirKey = String(direction || 'LR').toUpperCase();
      settings.layerDirection = LayerDirectionEnum[dirKey] ?? LayerDirectionEnum.LR;
    }
  }
  geomGraph.layoutSettings = settings;

  const sugiyamaFn = typeof layoutGraphWithSugiyama === 'function' ? layoutGraphWithSugiyama : layoutGraphWithSugiayma;
  if (typeof sugiyamaFn === 'function') {
    sugiyamaFn(geomGraph, null, true);
  } else if (typeof core.layoutGeomGraph === 'function') {
    core.layoutGeomGraph(geomGraph);
  } else {
    throw new Error('layoutWithMsagl: module missing layoutGraphWithSugiyama / layoutGeomGraph');
  }

  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  const rawNodes = g.nodes.map(n => {
    const gn = gNodes.get(n.id);
    const cx = Number(gn?.center?.x ?? gn?.x ?? 0) || 0;
    const cy = Number(gn?.center?.y ?? gn?.y ?? 0) || 0;
    minX = Math.min(minX, cx - n.w * 0.5);
    minY = Math.min(minY, cy - n.h * 0.5);
    maxX = Math.max(maxX, cx + n.w * 0.5);
    maxY = Math.max(maxY, cy + n.h * 0.5);
    return { ...n, x: cx, y: cy };
  });

  const shiftX = rawNodes.length ? margin - minX : 0;
  const shiftY = rawNodes.length ? margin - minY : 0;
  const nodes = rawNodes.map(n => ({ ...n, x: n.x + shiftX, y: n.y + shiftY }));
  const nodeMap = new Map(nodes.map(n => [n.id, n]));

  const edges = g.edges.map(e => {
    const ge = gEdges.get(e.id);
    const a = nodeMap.get(e.from), b = nodeMap.get(e.to);
    const rawPts = sampleMsaglCurve(ge?.curve, [a.x - shiftX, a.y - shiftY], [b.x - shiftX, b.y - shiftY]);
    return { ...e, points: rawPts.map(([px, py]) => [px + shiftX, py + shiftY]) };
  });

  return {
    nodes,
    edges,
    groups: [],
    bounds: {
      x: 0,
      y: 0,
      width: rawNodes.length ? Math.max(0, maxX - minX) + margin * 2 : 0,
      height: rawNodes.length ? Math.max(0, maxY - minY) + margin * 2 : 0,
    },
    engine: 'msagl',
  };
}

export async function layoutAuto(input, {
  engine = 'builtin',
  fallback = true,
  preventOverlap = false,
  constraints = [],
  ...opts
} = {}) {
  const runBuiltin = (engineTag = 'builtin', fallbackReason = null) => {
    const laid = layoutLayered(input, opts);
    if (preventOverlap || (constraints && constraints.length)) {
      const ov = resolveOverlap(laid.nodes, { pad: opts.nodeSep ? Math.min(12, opts.nodeSep * 0.4) : 8, constraints });
      laid.nodes = ov.nodes;
      laid.groups = ov.groups;
      laid.bounds = ov.bounds;
      const nodeMap = new Map(laid.nodes.map(n => [n.id, n]));
      laid.edges = laid.edges.map(e => {
        const src = nodeMap.get(e.from);
        const dst = nodeMap.get(e.to);
        if (!src || !dst || src.id === dst.id) return e;
        const p1 = clipSegmentToBox(src, [src.x, src.y], [dst.x, dst.y]);
        const p2 = clipSegmentToBox(dst, [dst.x, dst.y], [src.x, src.y]);
        const pts = Array.isArray(e.points) && e.points.length > 2
          ? [p1, ...e.points.slice(1, -1), p2]
          : [p1, p2];
        return { ...e, points: pts };
      });
    }
    return fallbackReason ? { ...laid, engine: engineTag, fallbackReason } : { ...laid, engine: engineTag };
  };

  if (engine === 'builtin') return runBuiltin('builtin');
  try {
    if (engine === 'elk') return await layoutWithElk(input, opts);
    if (engine === 'msagl') return await layoutWithMsagl(input, opts);
    throw new RangeError(`layoutAuto: unknown engine "${engine}" (expected "builtin", "elk", or "msagl")`);
  } catch (err) {
    if (!fallback || engine === 'builtin' || (engine !== 'elk' && engine !== 'msagl')) throw err;
    return runBuiltin('builtin-fallback', err?.message || String(err));
  }
}
