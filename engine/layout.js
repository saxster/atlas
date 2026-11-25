// Pure declarative 2D grid / LDtk layout parser, auto-tile bitmask solver, and compiler into
// Atlas CAD plans (cad_kit.js), Isometric diagrams (iso_kit.js), and conservation networks (solvers.js).
// Zero DOM, zero Three.js, zero Node built-ins.

const fin = (v, fb) => (v !== undefined && v !== null && v !== '' && typeof v !== 'boolean' && Number.isFinite(Number(v)) ? Number(v) : fb);

export function normalizeLayout(spec = {}) {
  const cellSize = Math.max(0.05, fin(spec.cellSize, 1));
  const origin = Array.isArray(spec.origin) ? [fin(spec.origin[0], 0), fin(spec.origin[1], 0)] : [0, 0];
  let rawGrid = spec.grid;
  let rows = 0;
  let cols = 0;
  let grid = [];

  if (Array.isArray(rawGrid) && rawGrid.length) {
    if (typeof rawGrid[0] === 'string') {
      rows = rawGrid.length;
      cols = Math.max(...rawGrid.map(r => r.length), 0);
      grid = rawGrid.map(r => Array.from({ length: cols }, (_, c) => r[c] ?? '.'));
    } else if (Array.isArray(rawGrid[0])) {
      rows = rawGrid.length;
      cols = Math.max(...rawGrid.map(r => r.length), 0);
      grid = rawGrid.map(r => Array.from({ length: cols }, (_, c) => (r[c] === undefined ? 0 : r[c])));
    }
  } else {
    rows = Math.max(0, Math.floor(fin(spec.rows, 0)));
    cols = Math.max(0, Math.floor(fin(spec.cols, 0)));
    grid = Array.from({ length: rows }, () => Array(cols).fill(0));
  }

  const entities = (spec.entities || []).map((e, idx) => ({
    id: String(e.id || e.iid || `ent-${idx}`),
    type: String(e.type || e.__identifier || 'node'),
    gx: fin(e.gx ?? e.x, 0),
    gy: fin(e.gy ?? e.y, 0),
    gz: fin(e.gz ?? e.z, 0),
    props: { ...(e.props || {}) },
  }));

  const links = (spec.links || [])
    .filter(l => l && l.from !== undefined && l.from !== null && l.to !== undefined && l.to !== null)
    .map((l, idx) => ({
      id: String(l.id || `link-${idx}`),
      from: String(l.from),
      to: String(l.to),
      kind: String(l.kind || 'wire'),
      props: { ...(l.props || {}) },
    }));

  const out = { cellSize, origin, cols, rows, grid, entities, links };
  if (Array.isArray(spec.worldOrigin)) out.worldOrigin = [fin(spec.worldOrigin[0], 0), fin(spec.worldOrigin[1], 0)];
  return out;
}

function ldtkFieldsToObject(fieldInstances = []) {
  const out = {};
  for (const f of fieldInstances || []) {
    if (!f || !f.__identifier) continue;
    out[f.__identifier] = f.__value;
  }
  return out;
}

function sanitizeScalarProps(props = {}) {
  const clean = {};
  for (const [k, v] of Object.entries(props)) {
    if (v === null || v === undefined) continue;
    if (typeof v === 'object') continue;
    clean[k] = v;
  }
  return clean;
}

export function parseLdtk(ldtkJson, { levelIndex = 0, levelId = null, intGridLayer = null, cellSize = 1 } = {}) {
  if (!ldtkJson || typeof ldtkJson !== 'object') throw new TypeError('parseLdtk: JSON object required');
  const levels = Array.isArray(ldtkJson.levels) ? ldtkJson.levels : [];
  let level = null;
  if (levelId !== null && levelId !== undefined) {
    level = levels.find(l => l && (l.identifier === levelId || l.iid === levelId)) || null;
  }
  if (!level) {
    level = levels[Math.max(0, Math.min(levels.length - 1, levelIndex | 0))] || ldtkJson;
  }
  const layers = Array.isArray(level.layerInstances) ? level.layerInstances : [];

  let cols = 0;
  let rows = 0;
  let intGridPx = 0;
  let grid = [];
  const entities = [];
  const links = [];

  // Process IntGrid layers first (matching requested intGridLayer or first non-empty IntGrid)
  for (const layer of layers) {
    if (grid.length) break;
    const isIntGrid = layer.__type === 'IntGrid' || Array.isArray(layer.intGridCsv);
    if (!isIntGrid || !layer.intGridCsv?.length) continue;
    if (intGridLayer && layer.__identifier !== intGridLayer && layer.layerDefUid !== intGridLayer) continue;
    cols = Math.max(1, Number(layer.__cWid) || 1);
    rows = Math.max(1, Number(layer.__cHei) || Math.ceil(layer.intGridCsv.length / cols));
    intGridPx = Math.max(1, Number(layer.__gridSize) || 16);
    grid = Array.from({ length: rows }, (_, r) =>
      Array.from({ length: cols }, (_, c) => layer.intGridCsv[r * cols + c] ?? 0),
    );
  }

  // Process Entity layers and convert EntityRef fields into typed links
  for (const layer of layers) {
    if (!Array.isArray(layer.entityInstances)) continue;
    const gridPx = Math.max(1, Number(layer.__gridSize) || 16);
    const targetGridPx = intGridPx || gridPx;
    if (!cols && layer.__cWid) cols = Number(layer.__cWid);
    if (!rows && layer.__cHei) rows = Number(layer.__cHei);
    for (const ent of layer.entityInstances) {
      const id = String(ent.iid || ent.__identifier || `e-${entities.length}`);
      const props = ldtkFieldsToObject(ent.fieldInstances);
      const scalarProps = sanitizeScalarProps(props);
      const useLayerGrid = Array.isArray(ent.__grid) && targetGridPx === gridPx;
      const gx = useLayerGrid ? ent.__grid[0] : (Array.isArray(ent.px) ? (ent.px[0] || 0) / targetGridPx : 0);
      const gy = useLayerGrid ? ent.__grid[1] : (Array.isArray(ent.px) ? (ent.px[1] || 0) / targetGridPx : 0);
      entities.push({ id, type: String(ent.__identifier || 'Entity'), gx, gy, gz: 0, props });

      for (const [fKey, fVal] of Object.entries(props)) {
        const refs = Array.isArray(fVal) ? fVal : (fVal && typeof fVal === 'object' && fVal.entityIid ? [fVal] : []);
        for (const ref of refs) {
          if (ref && typeof ref === 'object' && ref.entityIid) {
            links.push({
              id: `${id}->${ref.entityIid}:${fKey}`,
              from: id,
              to: String(ref.entityIid),
              kind: fKey,
              props: { ...scalarProps },
            });
          }
        }
      }
    }
  }

  return normalizeLayout({
    cellSize: cellSize || 1,
    worldOrigin: [fin(level.worldX, 0), fin(level.worldY, 0)],
    cols: cols || Math.max(1, ...entities.map(e => e.gx + 1), 1),
    rows: rows || Math.max(1, ...entities.map(e => e.gy + 1), 1),
    grid: grid.length ? grid : undefined,
    entities,
    links,
  });
}

// 4-bit cardinal neighbor bitmask: N=1, E=2, S=4, W=8.
export function resolveAutoTiles(gridOrLayout, matchFn = cell => cell !== '.' && cell !== ' ' && cell !== 0 && cell !== null && cell !== undefined) {
  const grid = Array.isArray(gridOrLayout?.grid) ? gridOrLayout.grid : (Array.isArray(gridOrLayout) ? gridOrLayout : []);
  const rows = grid.length;
  const cols = rows ? Math.max(0, ...grid.map(r => (Array.isArray(r) ? r.length : 0))) : 0;
  const occ = (r, c) => (r >= 0 && r < rows && c >= 0 && c < (grid[r]?.length || 0) && matchFn(grid[r][c], r, c));

  const tiles = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (!occ(r, c)) continue;
      const n = occ(r - 1, c) ? 1 : 0;
      const e = occ(r, c + 1) ? 2 : 0;
      const s = occ(r + 1, c) ? 4 : 0;
      const w = occ(r, c - 1) ? 8 : 0;
      const mask = n | e | s | w;
      const deg = (n ? 1 : 0) + (e ? 1 : 0) + (s ? 1 : 0) + (w ? 1 : 0);
      let kind = 'isolated';
      if (deg === 1) kind = 'end';
      else if (deg === 2) kind = (mask === 5 || mask === 10) ? 'straight' : 'corner';
      else if (deg === 3) kind = 'tee';
      else if (deg === 4) kind = 'cross';
      tiles.push({ x: c, y: r, value: grid[r][c], mask, kind, n: !!n, e: !!e, s: !!s, w: !!w });
    }
  }
  return tiles;
}

export function layoutToPlanSpec(layoutInput, {
  wallCells = ['#', 1, 'W'],
  wallHeight = 2.6,
  wallThickness = 0.2,
} = {}) {
  const L = normalizeLayout(layoutInput);
  const wallSet = new Set(wallCells);
  const isWall = (r, c) => r >= 0 && r < L.rows && c >= 0 && c < L.cols && wallSet.has(L.grid[r][c]);
  const ox = L.origin[0] - (L.cols * L.cellSize) * 0.5;
  const oz = L.origin[1] - (L.rows * L.cellSize) * 0.5;
  const walls = [];
  const rooms = [];
  const doors = [];
  const windows = [];

  // Merge horizontal and vertical runs center-to-center so orthogonal corners join cleanly without overhangs
  for (let r = 0; r < L.rows; r++) {
    let c = 0;
    while (c < L.cols) {
      if (!isWall(r, c)) { c++; continue; }
      const start = c;
      while (c < L.cols && isWall(r, c)) c++;
      const len = c - start;
      const hasVerticalOnly = len === 1 && (isWall(r - 1, start) || isWall(r + 1, start));
      if (!hasVerticalOnly) {
        const z = oz + (r + 0.5) * L.cellSize;
        const cx0 = ox + (start + 0.5) * L.cellSize;
        const cx1 = ox + (c - 0.5) * L.cellSize;
        walls.push({
          x0: len === 1 ? cx0 - wallThickness * 0.5 : cx0,
          z0: z,
          x1: len === 1 ? cx0 + wallThickness * 0.5 : cx1,
          z1: z,
          height: wallHeight,
          thickness: wallThickness,
        });
      }
    }
  }
  for (let c = 0; c < L.cols; c++) {
    let r = 0;
    while (r < L.rows) {
      if (!isWall(r, c)) { r++; continue; }
      const start = r;
      while (r < L.rows && isWall(r, c)) r++;
      const len = r - start;
      if (len > 1) {
        const x = ox + (c + 0.5) * L.cellSize;
        walls.push({
          x0: x,
          z0: oz + (start + 0.5) * L.cellSize,
          x1: x,
          z1: oz + (r - 0.5) * L.cellSize,
          height: wallHeight,
          thickness: wallThickness,
        });
      }
    }
  }

  for (const ent of L.entities) {
    const tLow = ent.type.toLowerCase();
    const x0 = ox + ent.gx * L.cellSize;
    const z0 = oz + ent.gy * L.cellSize;
    if (tLow === 'room' || ent.props?.w || ent.props?.h) {
      const w = (Number(ent.props?.w) || 1) * L.cellSize;
      const h = (Number(ent.props?.h) || 1) * L.cellSize;
      rooms.push({ key: ent.id, box: [x0, z0, x0 + w, z0 + h], label: ent.props?.label || ent.id });
    } else if (tLow === 'door') {
      doors.push({ x: x0 + L.cellSize * 0.5, z: z0 + L.cellSize * 0.5, width: Number(ent.props?.width) || 0.9, label: ent.props?.label || ent.id });
    } else if (tLow === 'window') {
      windows.push({ x: x0 + L.cellSize * 0.5, z: z0 + L.cellSize * 0.5, width: Number(ent.props?.width) || 1.2, label: ent.props?.label || ent.id });
    }
  }

  return {
    cellSize: L.cellSize,
    wallHeight,
    wallThickness,
    border: [ox, oz, ox + L.cols * L.cellSize, oz + L.rows * L.cellSize],
    rooms,
    walls,
    doors,
    windows,
    openings: [...doors, ...windows],
    entities: L.entities,
  };
}

export function layoutToIsoSpec(layoutInput, { cellScale = 1 } = {}) {
  const L = normalizeLayout(layoutInput);
  const s = L.cellSize * cellScale;
  const cells = [];
  for (let r = 0; r < L.rows; r++) {
    for (let c = 0; c < L.cols; c++) {
      const v = L.grid[r][c];
      if (v !== '.' && v !== ' ' && v !== 0) cells.push({ gx: c, gy: r, x: c * s, y: r * s, value: v });
    }
  }
  const entById = new Map(L.entities.map(e => [e.id, e]));
  const nodes = L.entities.map(e => ({
    id: e.id,
    type: e.type,
    x: e.gx * s,
    y: e.gy * s,
    z: e.gz * s,
    props: e.props,
  }));
  const wires = L.links
    .filter(l => entById.has(l.from) && entById.has(l.to))
    .map(l => {
      const a = entById.get(l.from);
      const b = entById.get(l.to);
      return {
        id: l.id,
        from: l.from,
        to: l.to,
        kind: l.kind,
        points: [[a.gx * s, a.gy * s, a.gz * s], [b.gx * s, b.gy * s, b.gz * s]],
        props: l.props,
      };
    });
  return { cols: L.cols, rows: L.rows, cellSize: s, cells, nodes, wires };
}

export function layoutToNetwork(layoutInput, { groundType = 'ground', defaultR = 1 } = {}) {
  const L = normalizeLayout(layoutInput);
  const nodeMap = {};
  let nextIdx = 1;
  for (const e of L.entities) {
    const isGround = e.type === groundType || e.id === groundType || e.props?.ground === true || e.props?.node === 0;
    nodeMap[e.id] = isGround ? 0 : nextIdx++;
  }
  const numOr = (v, fb) => (v !== undefined && v !== null && typeof v !== 'object' && Number.isFinite(Number(v)) ? Number(v) : fb);
  const branches = L.links
    .filter(l => l.from in nodeMap && l.to in nodeMap)
    .map(l => {
      const from = nodeMap[l.from];
      const to = nodeMap[l.to];
      const p = l.props || {};
      const linkKind = l.kind && l.kind !== 'wire' ? l.kind : null;
      const explicitType = p.type || linkKind;
      if (explicitType) {
        if (explicitType === 'V' || explicitType === 'source') {
          return { type: 'source', from, to, diff: numOr(p.diff, numOr(p.V, 5)), Rint: numOr(p.Rint, 0) };
        }
        if (explicitType === 'I' || explicitType === 'flow') {
          return { type: 'flow', from, to, flow: numOr(p.flow, numOr(p.I, 1)) };
        }
        if (explicitType === 'C' || explicitType === 'storage') {
          return { type: 'storage', from, to, cap: numOr(p.cap, numOr(p.C, 1)), prevDiff: numOr(p.prevDiff, 0), dt: numOr(p.dt, 1) };
        }
        if (explicitType === 'G' || explicitType === 'conductance') {
          return { type: 'conductance', from, to, G: numOr(p.G, 1) };
        }
        if (explicitType === 'R') {
          return { type: 'R', from, to, R: numOr(p.R, defaultR) };
        }
      }
      if (numOr(p.V, null) !== null || numOr(p.diff, null) !== null) {
        return { type: 'source', from, to, diff: numOr(p.diff, numOr(p.V, 5)), Rint: numOr(p.Rint, 0) };
      }
      if (numOr(p.I, null) !== null || numOr(p.flow, null) !== null) {
        return { type: 'flow', from, to, flow: numOr(p.flow, numOr(p.I, 1)) };
      }
      if (numOr(p.cap, null) !== null || numOr(p.C, null) !== null) {
        return { type: 'storage', from, to, cap: numOr(p.cap, numOr(p.C, 1)), prevDiff: numOr(p.prevDiff, 0), dt: numOr(p.dt, 1) };
      }
      if (numOr(p.G, null) !== null) {
        return { type: 'conductance', from, to, G: numOr(p.G, 1) };
      }
      return { type: 'R', from, to, R: numOr(p.R, defaultR) };
    });
  return { nodeCount: Math.max(1, nextIdx - 1), branches, nodeMap };
}
