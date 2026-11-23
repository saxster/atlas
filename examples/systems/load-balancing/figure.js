import { scrub, paramChip, val, term } from '../../../engine/prose.js';
import { SYSTEMS_CURRICULUM } from '../curriculum.js';
import * as M from './model.js';
import { renderLoadBalancingScene, emblemSvg } from './scene.js';

export const FIGURE = {
  id: 'load-balancing',
  courseId: SYSTEMS_CURRICULUM.courseId,
  brand: 'System Design',
  title: 'Load Balancing',
  subtitle: 'One front door for many servers — and how routing rules keep queues from exploding.',
  voice: 'system-notebook',
  meta: { minutes: 8, level: 'Beginner' },
  curriculum: SYSTEMS_CURRICULUM,
  lessonId: 'load-balancing',
  emblemSvg,
  viewBox: [0, 0, 640, 430],
  params: { reqPerSec: 2800, strategy: 'single', serverC: 'up', hasLB: false, heavySkew: false },
  diffFields: [
    { key: 'hasLB', label: 'Load Balancer', kind: 'presence', part: 'lb' },
    { key: 'strategy', label: 'Strategy', kind: 'value', part: 'lb' },
    { key: 'healthyCount', label: 'Healthy servers', kind: 'value' },
    { key: 'p95Ms', label: 'p95 latency', kind: 'value', fmt: v => `${v} ms` },
  ],
  chips: [
    { label: 'Users', from: 1, value: s => `${Math.round(s.users / 1000)},000` },
    { label: 'Req / s', from: 1, value: s => s.reqPerSec.toLocaleString('en-US') },
    { label: 'p95 latency', from: 1, value: s => `${s.p95Ms} ms`, tone: s => (s.p95Ms >= 500 ? 'danger' : s.p95Ms >= 200 ? 'warn' : 'ok') },
    { label: 'Errors', from: 1, value: s => `${s.errorPct}%`, tone: s => (s.errorPct > 0 ? 'danger' : 'ok') },
    { label: 'Healthy', from: 2, value: s => `${s.healthyCount} / ${s.serverCount}`, tone: s => (s.healthyCount < s.serverCount ? 'warn' : 'ok') },
  ],
  legend: [
    { label: 'request', color: '#d97a4f' },
    { label: 'heavy work', color: '#c94930' },
    { label: 'response', color: '#4caf50' },
    { label: 'dropped', color: '#d63a24' },
  ],
  goals: [
    { id: 'lb-pool', text: 'Why queueing latency spikes above ~80% CPU utilization', fromStep: 0, skill: 'lb-pool' },
    { id: 'lb-rr', text: 'How round robin splits identical traffic across servers', fromStep: 1, skill: 'lb-rr' },
    { id: 'lb-lc', text: 'Why least connections adapts when heavy queries skew one node', fromStep: 4, skill: 'lb-lc' },
    { id: 'lb-hc', text: 'How health checks drain a dead backend cleanly', fromStep: 5, skill: 'lb-hc' },
  ],
  code: {
    title: 'Router logic',
    lineVar: 'activeLine',
    lines: [
      { html: '<b>route</b>(req, servers):', part: 'lb' },
      { html: '  if !lb: return servers[0]', part: 'srvA' },
      { html: '  pool = servers.filter(s => s.healthy)', part: 'lb' },
      { html: '  if strategy == "round-robin":', part: 'lb' },
      { html: '    return pool[nextIdx++ % pool.length]', part: 'lb' },
      { html: '  // blind turns ignore queue depth!', part: 'srvB' },
      { html: '  if strategy == "least-conn":', part: 'lb' },
      { html: '    return minBy(pool, s => s.activeConns)', part: 'lb' },
      { html: '  // unhealthy nodes drain to zero:', part: 'srvC' },
      { html: '  healthCheck(pool, interval = 2s)', part: 'srvC' },
    ],
  },
  stateTable(s) {
    return {
      title: 'Backend utilization',
      foot: `Total served: ${Math.round(s.totalServed)} req/s · Dropped: ${Math.round(s.totalDropped)} req/s`,
      rows: s.servers.map(srv => ({
        label: `Server ${srv.id}`,
        sub: srv.up ? `${Math.round(srv.lambda)} req/s · ${Math.round(srv.activeConns)} active` : 'offline',
        value: srv.up ? `${srv.cpuPct}% · ${Math.round(srv.p95Ms)} ms` : 'DOWN',
        part: `srv${srv.id}`,
        active: srv.up && srv.cpuPct >= 85,
      })),
    };
  },
  steps: [
    {
      ...M.STEPS_META[0],
      play: 3.0,
      viewBox: [0, 0, 640, 430],
      body: (s, p) => `<p>Before adding a balancer, every request from ${term('client', 'clients')} hits ${term('srvA', 'Server A')} directly at ${scrub('reqPerSec', { value: p.reqPerSec, min: 1000, max: 3100, step: 200, unit: ' req/s', label: 'Requests per second' })}.</p>` +
        `<p>As utilization approaches 100%, M/M/1 queueing latency spikes to <strong>${val('p95Ms')} ms</strong>.</p>`,
      callout: { kind: 'notice', html: '<p>Latency grows as <code>1 / (1 − ρ)</code>: moving from 50% to 90% CPU multiplies queue wait 5×.</p>' },
      formatters: {},
    },
    {
      ...M.STEPS_META[1],
      play: 3.0,
      viewBox: [0, 0, 640, 430],
      body: (s, p) => `<p>Adding a ${term('lb', 'Load Balancer')} splits ${scrub('reqPerSec', { value: p.reqPerSec, min: 2000, max: 9000, step: 500, unit: ' req/s', label: 'Requests per second' })} across 3 servers, dropping utilization per node well below saturation.</p>`,
      callout: { kind: 'key-idea', html: '<p>Stateless servers share no local session data, so any healthy node can handle any request.</p>' },
    },
    {
      ...M.STEPS_META[2],
      play: 3.0,
      viewBox: [0, 0, 640, 430],
      body: (s, p) => `<p>With ${paramChip('strategy', { value: p.strategy, choices: ['round-robin', 'least-conn', 'power-of-two'], part: 'lb', label: 'Routing strategy' })}, each server receives an equal share of ${scrub('reqPerSec', { value: p.reqPerSec, min: 2000, max: 9000, step: 500, unit: ' req/s', label: 'Requests per second' })}.</p>` +
        `<p>When every query costs ~28 ms, p95 stays calm at <strong>${val('p95Ms')} ms</strong>.</p>`,
    },
    {
      ...M.STEPS_META[3],
      play: 3.2,
      viewBox: [40, 45, 520, 375],
      body: (s, p) => `<p>Now ${term('srvB', 'Server B')} catches expensive slow queries, cutting its effective throughput. Blind ${paramChip('strategy', { value: p.strategy, choices: ['round-robin', 'least-conn', 'power-of-two'], part: 'lb', label: 'Routing strategy' })} keeps sending 1/3 of all traffic into the pileup!</p>`,
      callout: { kind: 'notice', html: '<p>Click the strategy pill above to switch to <code>least-conn</code> live and watch Server B cool down.</p>' },
    },
    {
      ...M.STEPS_META[4],
      play: 3.2,
      viewBox: [40, 45, 520, 375],
      body: (s, p) => `<p>Switching to ${paramChip('strategy', { value: p.strategy, choices: ['least-conn', 'round-robin', 'power-of-two'], part: 'lb', label: 'Routing strategy' })} tracks open connections (Little’s Law: <code>L = λ · W</code>) and shifts traffic away from busy ${term('srvB', 'Server B')}.</p>`,
      callout: { kind: 'good-to-know', html: '<p>Power-of-two choices samples just two random nodes and picks the less busy one—almost matching global least-connections at huge scale.</p>' },
    },
    {
      ...M.STEPS_META[5],
      play: 3.2,
      viewBox: [0, 0, 640, 430],
      body: (s, p) => `<p>${term('srvC', 'Server C')} is ${paramChip('serverC', { value: p.serverC, choices: ['down', 'up'], part: 'srvC', label: 'Server C status' })}. Active health checks remove it from the pool so zero requests hit a dead socket.</p>` +
        `<p>Scrub load to ${scrub('reqPerSec', { value: p.reqPerSec, min: 2000, max: 9000, step: 500, unit: ' req/s', label: 'Requests per second' })} to see when two survivors saturate.</p>`,
      callout: { kind: 'key-idea', html: '<p>Always leave headroom for N − 1 survival so one crashed server never cascades into a full outage.</p>' },
    },
  ],
  formatters: {
    p95Ms: s => String(s.p95Ms),
  },
  state: (t, stepIdx, params) => M.atStep(stepIdx, params),
  renderSvg: (state, step, opts) => renderLoadBalancingScene(state, step, opts),
  practice: [
    {
      id: 'q-mm1',
      goalId: 'lb-pool',
      q: 'In an M/M/1 server with 28 ms base service time, what happens to mean latency when utilization rises from 50% (ρ=0.5) to 90% (ρ=0.9)?',
      choices: ['Doubles (2×)', 'Grows 5×', 'Stays constant', 'Drops by half'],
      answer: () => 1,
      why: () => 'E[T] = T₀ / (1 − ρ): at ρ = 0.5 it is 2·T₀ (56 ms); at ρ = 0.9 it is 10·T₀ (280 ms) — 5× slower.',
    },
    {
      id: 'q-lc',
      goalId: 'lb-lc',
      q: () => 'Under heavy query skew on Server B at 6,000 req/s, which routing strategy produces lower p95 latency?',
      choices: ['Round robin', 'Least connections'],
      answer: () => {
        const rr = M.evaluateCluster({ reqPerSec: 6000, hasLB: true, strategy: 'round-robin', heavySkew: true });
        const lc = M.evaluateCluster({ reqPerSec: 6000, hasLB: true, strategy: 'least-conn', heavySkew: true });
        return lc.p95Ms < rr.p95Ms ? 1 : 0;
      },
      why: () => {
        const rr = M.evaluateCluster({ reqPerSec: 6000, hasLB: true, strategy: 'round-robin', heavySkew: true });
        const lc = M.evaluateCluster({ reqPerSec: 6000, hasLB: true, strategy: 'least-conn', heavySkew: true });
        return `Least connections lowers p95 from ${rr.p95Ms} ms (round robin) down to ${lc.p95Ms} ms by shedding load from Server B.`;
      },
    },
    {
      id: 'q-hc',
      goalId: 'lb-hc',
      q: 'With 2 healthy servers left (nominal capacity 3,200 req/s each), what is the healthy pool capacity at 5,400 req/s?',
      target: () => 5400,
      tol: 0,
      why: () => {
        const st = M.atStep(5);
        return `Both surviving nodes stay below 98% saturation, serving all ${Math.round(st.totalServed)} req/s with ${st.errorPct}% dropped errors.`;
      },
    },
  ],
};
