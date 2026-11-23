// Pure FNV-1a consistent hash ring model (zero DOM, zero Three.js).

export const KEYS_COUNT = 120;
export const SERVER_NAMES = ['A', 'B', 'C', 'D', 'E', 'F'];

export function fnv1a32(str) {
  let h = 0x811c9dc5;
  const s = String(str);
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

export const STEPS_META = [
  {
    id: 'modulo-problem',
    label: 'The problem',
    shortLabel: 'Modulo % N',
    title: 'hash(key) % N reshuffles almost everything',
    beat: 'problem',
    mode: 'modulo',
    servers: 4,
    vnodes: 1,
    downServer: 'none',
    showKeys: true,
    activeLine: 2,
  },
  {
    id: 'the-ring',
    label: 'The ring',
    shortLabel: 'Hash ring',
    title: 'Map servers and keys onto one 0 → 2³² ring',
    beat: 'concept',
    mode: 'ring',
    servers: 3,
    vnodes: 1,
    downServer: 'none',
    showKeys: false,
    activeLine: 4,
  },
  {
    id: 'place-keys',
    label: 'Keys',
    shortLabel: 'Clockwise',
    title: 'Each key walks clockwise to the next server',
    beat: 'technique',
    mode: 'ring',
    servers: 3,
    vnodes: 1,
    downServer: 'none',
    showKeys: true,
    activeLine: 6,
  },
  {
    id: 'add-server',
    label: 'Add a server',
    shortLabel: '+ Server D',
    title: 'Adding D only takes one arc from its neighbor',
    beat: 'grow',
    mode: 'ring',
    servers: 4,
    vnodes: 1,
    downServer: 'none',
    showKeys: true,
    activeLine: 7,
  },
  {
    id: 'node-failure',
    label: 'Remove one',
    shortLabel: 'Node fails',
    title: 'When C goes down, only C’s arc moves to D',
    beat: 'case',
    mode: 'ring',
    servers: 4,
    vnodes: 1,
    downServer: 'C',
    showKeys: true,
    activeLine: 8,
  },
  {
    id: 'virtual-nodes',
    label: 'Virtual nodes',
    shortLabel: 'Virtual nodes',
    title: 'Virtual nodes smooth out uneven arcs',
    beat: 'recap',
    mode: 'ring',
    servers: 4,
    vnodes: 32,
    downServer: 'none',
    showKeys: true,
    activeLine: 10,
  },
];

function buildRingTokens(activeServers, vnodes) {
  const tokens = [];
  for (const srv of activeServers) {
    for (let v = 0; v < vnodes; v++) {
      const h = fnv1a32(`srv:${srv}#v${v}`);
      tokens.push({ srv, v, hash: h, frac: h / 4294967296 });
    }
  }
  tokens.sort((a, b) => a.hash - b.hash || a.srv.localeCompare(b.srv));
  return tokens;
}

export function assignKey(keyIndex, { mode = 'ring', activeServers = ['A', 'B', 'C'], tokens = [] } = {}) {
  const kh = fnv1a32(`key:${keyIndex}:item`);
  if (mode === 'modulo') {
    const idx = kh % activeServers.length;
    return { keyIndex, hash: kh, frac: kh / 4294967296, owner: activeServers[idx] };
  }
  // Binary search clockwise on sorted ring tokens
  let lo = 0, hi = tokens.length - 1, ans = 0;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (tokens[mid].hash >= kh) {
      ans = mid;
      hi = mid - 1;
    } else {
      lo = mid + 1;
    }
  }
  return { keyIndex, hash: kh, frac: kh / 4294967296, owner: tokens[ans]?.srv || activeServers[0] };
}

export function evaluateRing(params = {}) {
  const mode = params.mode === 'modulo' ? 'modulo' : 'ring';
  const servers = Math.max(3, Math.min(6, Math.round(Number(params.servers ?? 4))));
  const vnodes = Math.max(1, Math.min(64, Math.round(Number(params.vnodes ?? 1))));
  const downServer = params.downServer === 'C' ? 'C' : 'none';
  const showKeys = params.showKeys !== undefined ? Boolean(params.showKeys) : true;

  const listedServers = SERVER_NAMES.slice(0, servers);
  const activeServers = listedServers.filter(s => s !== downServer);
  const tokens = buildRingTokens(activeServers, vnodes);

  // Baseline: 3 healthy servers [A, B, C] (or when downServer==='C' on 4 servers, baseline is 4 healthy servers [A, B, C, D])
  const baseNames = downServer === 'C' ? listedServers : SERVER_NAMES.slice(0, 3);
  const baseTokens = buildRingTokens(baseNames, vnodes);

  const counts = Object.fromEntries(listedServers.map(s => [s, 0]));
  let movedCount = 0;
  let otherKeysMoved = 0;
  const keys = [];

  for (let i = 0; i < KEYS_COUNT; i++) {
    const cur = assignKey(i, { mode, activeServers, tokens });
    const base = assignKey(i, { mode, activeServers: baseNames, tokens: baseTokens });
    const moved = cur.owner !== base.owner;
    if (moved) {
      movedCount++;
      if (downServer !== 'none' && base.owner !== downServer) otherKeysMoved++;
    }
    counts[cur.owner] = (counts[cur.owner] || 0) + 1;
    keys.push({ ...cur, prevOwner: base.owner, moved });
  }

  const shares = activeServers.map(s => (counts[s] / KEYS_COUNT) * 100);
  const maxSharePct = Math.round(Math.max(...shares));
  const minSharePct = Math.round(Math.min(...shares));
  const meanShare = 100 / activeServers.length;
  const stdDevPct = +Math.sqrt(shares.reduce((a, p) => a + (p - meanShare) ** 2, 0) / activeServers.length).toFixed(1);

  return {
    mode,
    servers,
    vnodes,
    downServer,
    showKeys,
    listedServers,
    activeServers,
    healthyCount: activeServers.length,
    counts,
    movedCount,
    movedPct: Math.round((movedCount / KEYS_COUNT) * 100),
    otherKeysMoved,
    maxSharePct,
    minSharePct,
    stdDevPct,
    tokens,
    keys,
  };
}

export function atStep(stepIdx = 0, params = {}) {
  const idx = Math.max(0, Math.min(STEPS_META.length - 1, Math.floor(Number(stepIdx) || 0)));
  const meta = STEPS_META[idx];
  const merged = {
    mode: params.mode ?? meta.mode,
    servers: params.servers ?? meta.servers,
    vnodes: params.vnodes ?? meta.vnodes,
    downServer: params.downServer ?? meta.downServer,
    showKeys: params.showKeys ?? meta.showKeys,
  };
  return {
    stepIdx: idx,
    id: meta.id,
    activeLine: meta.activeLine,
    ...evaluateRing(merged),
  };
}
