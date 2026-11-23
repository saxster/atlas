import { scrub, paramChip, val, term } from '../../../engine/prose.js';
import { SYSTEMS_CURRICULUM } from '../curriculum.js';
import * as M from './model.js';
import { renderConsistentHashingScene, emblemSvg } from './scene.js';

export const FIGURE = {
  id: 'consistent-hashing',
  courseId: SYSTEMS_CURRICULUM.courseId,
  brand: 'Algo Lab',
  title: 'Consistent Hashing',
  subtitle: 'Add or remove cache servers while moving only 1/N of the keys.',
  voice: 'iso-print',
  meta: { minutes: 9, level: 'Intermediate' },
  curriculum: SYSTEMS_CURRICULUM,
  lessonId: 'consistent-hashing',
  emblemSvg,
  viewBox: [0, 0, 640, 430],
  params: { mode: 'modulo', servers: 4, vnodes: 1, downServer: 'none', showKeys: true },
  diffFields: [
    { key: 'mode', label: 'Placement', kind: 'value', part: 'ring' },
    { key: 'healthyCount', label: 'Healthy nodes', kind: 'value' },
    { key: 'movedPct', label: 'Keys moved', kind: 'value', fmt: v => `${v}%` },
    { key: 'maxSharePct', label: 'Biggest share', kind: 'value', fmt: v => `${v}%` },
  ],
  chips: [
    { label: 'Servers', from: 1, value: s => String(s.healthyCount) },
    { label: 'Keys moved', from: 1, value: s => `${s.movedPct}%`, tone: s => (s.movedPct >= 60 ? 'danger' : s.movedPct > 0 ? 'warn' : 'ok') },
    { label: 'Biggest share', from: 1, value: s => `${s.maxSharePct}%`, tone: s => (s.maxSharePct >= 42 ? 'danger' : s.maxSharePct >= 34 ? 'warn' : 'ok') },
    { label: 'Vnodes', from: 2, value: s => String(s.vnodes) },
  ],
  legend: [
    { label: 'static key', color: '#fbf9f5' },
    { label: 'moved key', color: '#c94930' },
  ],
  goals: [
    { id: 'ch-mod', text: 'Why modulo hashing reshuffles almost every key when N changes', fromStep: 0, skill: 'ch-mod' },
    { id: 'ch-ring', text: 'Clockwise assignment on a 0 → 2³² ring', fromStep: 2, skill: 'ch-ring' },
    { id: 'ch-fail', text: 'Why adding or dropping a node touches only one arc', fromStep: 4, skill: 'ch-fail' },
    { id: 'ch-vnode', text: 'How virtual nodes smooth out shard skew', fromStep: 5, skill: 'ch-vnode' },
  ],
  code: {
    title: 'Ring lookup',
    lineVar: 'activeLine',
    lines: [
      { html: '<b>owner</b>(key, ring):', part: 'ring' },
      { html: '  if mode == "modulo": return srv[hash(key) % N]', part: 'ring' },
      { html: ' ' },
      { html: '  h = fnv1a(key)               // map to [0, 2³²)', part: 'ring' },
      { html: '  // binary search clockwise on sorted tokens:', part: 'ring' },
      { html: '  idx = lowerBound(ring.tokens, h)', part: 'ring' },
      { html: '  if idx == ring.length: idx = 0', part: 'ring' },
      { html: '  return ring.tokens[idx].server', part: 'srvD' },
      { html: ' ' },
      { html: '  // v virtual tokens per server tighten balance', part: 'ring' },
    ],
  },
  stateTable(s) {
    return {
      title: 'Key shares (120 keys)',
      foot: `Std dev across healthy shards: ±${s.stdDevPct}%`,
      rows: s.listedServers.map(srv => {
        const down = s.downServer === srv;
        const cnt = s.counts[srv] || 0;
        const pct = Math.round((cnt / 120) * 100);
        return {
          label: `Server ${srv}`,
          sub: down ? 'offline' : `${cnt} keys`,
          value: down ? 'DOWN' : `${pct}%`,
          part: `srv${srv}`,
          active: !down && pct === s.maxSharePct,
        };
      }),
    };
  },
  steps: [
    {
      ...M.STEPS_META[0],
      play: 3.0,
      viewBox: [0, 0, 640, 430],
      body: (s, p) => `<p>With naive <code>hash(key) % N</code> across ${scrub('servers', { value: p.servers, min: 3, max: 6, step: 1, unit: ' servers', label: 'Servers' })}, resizing from 3 to 4 moves <strong>${val('movedPct')}%</strong> of all keys!</p>`,
      callout: { kind: 'notice', html: '<p>Nearly every cache key misses at once when the modulo divisor changes.</p>' },
    },
    {
      ...M.STEPS_META[1],
      play: 2.8,
      viewBox: [0, 0, 640, 430],
      body: () => `<p>Instead, hash every server ID onto a fixed ${term('ring', '0 → 2³² circle')}. The coordinate space never resizes when servers come or go.</p>`,
      callout: { kind: 'key-idea', html: '<p>Shared coordinates decouple key placement from server count N.</p>' },
    },
    {
      ...M.STEPS_META[2],
      play: 3.0,
      viewBox: [0, 0, 640, 430],
      body: () => `<p>Hash each key onto the ${term('ring', 'ring')} and walk clockwise to the first server token. With 3 static servers, zero keys migrate.</p>`,
    },
    {
      ...M.STEPS_META[3],
      play: 3.2,
      viewBox: [0, 0, 640, 430],
      body: (s, p) => `<p>Add ${term('srvD', 'Server D')} (${scrub('servers', { value: p.servers, min: 3, max: 6, step: 1, unit: ' servers', label: 'Servers' })}). Only the single arc immediately before D moves—just <strong>${val('movedPct')}%</strong> of keys.</p>`,
      callout: { kind: 'good-to-know', html: '<p>Adding one server to an N-node ring moves roughly <code>1 / (N + 1)</code> of the keys.</p>' },
    },
    {
      ...M.STEPS_META[4],
      play: 3.2,
      viewBox: [0, 0, 640, 430],
      body: (s, p) => `<p>Take ${term('srvC', 'Server C')} ${paramChip('downServer', { value: p.downServer, choices: ['C', 'none'], part: 'srvC', label: 'Failed node' })}. Only C’s arc shifts clockwise—collateral moves on A, B, and D equal <strong>0</strong>.</p>`,
    },
    {
      ...M.STEPS_META[5],
      play: 3.2,
      viewBox: [0, 0, 640, 430],
      body: (s, p) => `<p>Give each server ${paramChip('vnodes', { value: p.vnodes, choices: [1, 3, 8, 32], part: 'ring', label: 'Virtual nodes per server' })} virtual tokens on the ring. Biggest share shrinks to <strong>${val('maxSharePct')}%</strong> (close to an ideal 25%).</p>`,
      callout: { kind: 'key-idea', html: '<p>Click <code>32</code> above to toggle back to <code>1</code> vnode and watch one hot shard grab over 40% of keys.</p>' },
    },
  ],
  formatters: {
    movedPct: s => String(s.movedPct),
    maxSharePct: s => String(s.maxSharePct),
  },
  state: (t, stepIdx, params) => M.atStep(stepIdx, params),
  renderSvg: (state, step, opts) => renderConsistentHashingScene(state, step, opts),
  practice: [
    {
      id: 'q-mod',
      goalId: 'ch-mod',
      q: () => 'Growing a 3-node cluster to 4 nodes using hash(key) % N moves roughly what share of keys in this model?',
      choices: ['~25%', `${M.evaluateRing({ mode: 'modulo', servers: 4, vnodes: 1 }).movedPct}% (over two-thirds)`, '0%'],
      answer: () => 1,
      why: () => {
        const m = M.evaluateRing({ mode: 'modulo', servers: 4, vnodes: 1 });
        return `Modulo hashing moves ${m.movedCount} of 120 keys (${m.movedPct}%), causing a massive cache stampede.`;
      },
    },
    {
      id: 'q-fail',
      goalId: 'ch-fail',
      q: 'When Server C fails on the consistent ring, how many keys originally owned by Servers A, B, or D get displaced?',
      target: () => M.atStep(4).otherKeysMoved,
      tol: 0,
      why: () => `Strictly ${M.atStep(4).otherKeysMoved} collateral keys move—only Server C's own arc transfers clockwise.`,
    },
    {
      id: 'q-vnode',
      goalId: 'ch-vnode',
      q: 'How does max shard share change when increasing vnodes from 1 to 32 across 4 servers?',
      choices: ['Drops significantly toward 25%', 'Jumps above 80%', 'Stays identical'],
      answer: () => 0,
      why: () => {
        const v1 = M.evaluateRing({ mode: 'ring', servers: 4, vnodes: 1 });
        const v32 = M.evaluateRing({ mode: 'ring', servers: 4, vnodes: 32 });
        return `Biggest share drops from ${v1.maxSharePct}% (v=1) to ${v32.maxSharePct}% (v=32).`;
      },
    },
  ],
};
