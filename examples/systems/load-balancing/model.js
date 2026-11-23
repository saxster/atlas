// Pure M/M/1 queueing-network model for Load Balancing (zero DOM, zero Three.js).

export const CAP_PER_SERVER = 3200; // req/s nominal capacity per backend (mu = 3200/s? baseMs = 28 -> service rate 3200 req/s pool)
export const BASE_MS = 28;
export const MAX_RHO = 0.98;
export const STRATEGIES = ['single', 'round-robin', 'least-conn', 'power-of-two'];

export const STEPS_META = [
  {
    id: 'hotspot',
    label: 'Hot spot',
    shortLabel: 'Hot spot',
    title: 'One server hits the ceiling',
    beat: 'problem',
    reqPerSec: 2800,
    hasLB: false,
    strategy: 'single',
    heavySkew: false,
    serverC: 'up',
    activeLine: 2,
  },
  {
    id: 'add-lb',
    label: 'Add an LB',
    shortLabel: 'Add LB',
    title: 'One front door for three servers',
    beat: 'technique',
    reqPerSec: 4500,
    hasLB: true,
    strategy: 'round-robin',
    heavySkew: false,
    serverC: 'up',
    activeLine: 4,
  },
  {
    id: 'round-robin',
    label: 'Round robin',
    shortLabel: 'Round robin',
    title: 'Taking turns works when jobs are equal',
    beat: 'concept',
    reqPerSec: 6000,
    hasLB: true,
    strategy: 'round-robin',
    heavySkew: false,
    serverC: 'up',
    activeLine: 5,
  },
  {
    id: 'heavy-skew',
    label: 'Heavy work',
    shortLabel: 'Heavy skew',
    title: 'Slow requests pile up behind blind turns',
    beat: 'case',
    reqPerSec: 6000,
    hasLB: true,
    strategy: 'round-robin',
    heavySkew: true,
    serverC: 'up',
    activeLine: 6,
  },
  {
    id: 'least-conn',
    label: 'Least conns',
    shortLabel: 'Least conns',
    title: 'Route new work to the least busy server',
    beat: 'technique',
    reqPerSec: 6000,
    hasLB: true,
    strategy: 'least-conn',
    heavySkew: true,
    serverC: 'up',
    activeLine: 8,
  },
  {
    id: 'failover',
    label: 'Failover',
    shortLabel: 'Failover',
    title: 'Health checks drain a dead node',
    beat: 'recap',
    reqPerSec: 5400,
    hasLB: true,
    strategy: 'least-conn',
    heavySkew: false,
    serverC: 'down',
    activeLine: 10,
  },
];

export function evaluateCluster(params = {}) {
  const reqPerSec = Math.max(400, Math.min(12000, Number(params.reqPerSec ?? 6000)));
  const hasLB = params.hasLB !== undefined ? Boolean(params.hasLB) : true;
  const strategy = hasLB ? (STRATEGIES.includes(params.strategy) ? params.strategy : 'round-robin') : 'single';
  const heavySkew = Boolean(params.heavySkew);
  const serverC = params.serverC === 'down' ? 'down' : 'up';

  const caps = [
    CAP_PER_SERVER,
    heavySkew ? CAP_PER_SERVER * 0.655 : CAP_PER_SERVER,
    CAP_PER_SERVER,
  ];
  const ups = hasLB ? [true, true, serverC === 'up'] : [true, false, false];
  const healthyIndices = ups.map((u, i) => (u ? i : -1)).filter(i => i >= 0);

  const weights = [0, 0, 0];
  if (!hasLB || strategy === 'single') {
    weights[0] = 1;
  } else if (strategy === 'round-robin') {
    for (const i of healthyIndices) weights[i] = 1 / healthyIndices.length;
  } else if (strategy === 'least-conn') {
    const sumCap = healthyIndices.reduce((s, i) => s + caps[i], 0) || 1;
    for (const i of healthyIndices) weights[i] = caps[i] / sumCap;
  } else {
    // power-of-two choices blends uniform and capacity-proportional balancing
    const sumCap = healthyIndices.reduce((s, i) => s + caps[i], 0) || 1;
    for (const i of healthyIndices) {
      const uni = 1 / healthyIndices.length;
      const opt = caps[i] / sumCap;
      weights[i] = uni * 0.28 + opt * 0.72;
    }
  }

  let totalDropped = 0;
  let weightedP95 = 0;
  let totalServed = 0;
  const ids = ['A', 'B', 'C'];

  const servers = ids.map((id, i) => {
    const up = ups[i];
    const cap = caps[i];
    const lambda = reqPerSec * weights[i];
    if (!up || lambda <= 0) {
      return { id, up, cap, lambda: 0, served: 0, dropped: 0, rho: 0, cpuPct: 0, meanMs: 0, p95Ms: 0, activeConns: 0 };
    }
    const maxServe = MAX_RHO * cap;
    const served = Math.min(lambda, maxServe);
    const dropped = Math.max(0, lambda - maxServe);
    const rho = served / cap;
    const baseServiceMs = BASE_MS * (CAP_PER_SERVER / cap);
    const meanMs = baseServiceMs / (1 - rho);
    const p95Ms = Math.LN10 * 1.30103 ? Math.log(20) * meanMs : 2.995732273553991 * meanMs;
    const activeConns = served * (meanMs / 1000);
    totalDropped += dropped;
    totalServed += served;
    weightedP95 = Math.max(weightedP95, p95Ms);
    return {
      id,
      up,
      cap,
      lambda,
      served,
      dropped,
      rho,
      cpuPct: Math.min(99, Math.round(rho * 100)),
      meanMs,
      p95Ms,
      activeConns,
    };
  });

  const errorPct = reqPerSec > 0 ? (totalDropped / reqPerSec) * 100 : 0;
  return {
    reqPerSec,
    users: Math.round((reqPerSec * 100) / 3),
    hasLB,
    strategy,
    heavySkew,
    serverC,
    serverCount: hasLB ? 3 : 1,
    healthyCount: healthyIndices.length,
    servers,
    p95Ms: Math.round(weightedP95),
    errorPct: +errorPct.toFixed(1),
    totalServed,
    totalDropped,
  };
}

export function atStep(stepIdx = 0, params = {}) {
  const idx = Math.max(0, Math.min(STEPS_META.length - 1, Math.floor(Number(stepIdx) || 0)));
  const meta = STEPS_META[idx];
  const merged = {
    reqPerSec: params.reqPerSec ?? meta.reqPerSec,
    hasLB: params.hasLB ?? meta.hasLB,
    strategy: params.strategy ?? meta.strategy,
    heavySkew: params.heavySkew ?? meta.heavySkew,
    serverC: params.serverC ?? meta.serverC,
  };
  return {
    stepIdx: idx,
    id: meta.id,
    activeLine: meta.activeLine,
    ...evaluateCluster(merged),
  };
}
