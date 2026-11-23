import { checks } from '../../../engine/checks.js';
import { KEYS_COUNT, evaluateRing, atStep } from './model.js';

const C = checks();

// 1. Total key conservation across all healthy servers
let conserved = true;
for (const cfg of [
  { mode: 'modulo', servers: 4, vnodes: 1 },
  { mode: 'ring', servers: 3, vnodes: 1 },
  { mode: 'ring', servers: 4, vnodes: 1 },
  { mode: 'ring', servers: 4, vnodes: 1, downServer: 'C' },
  { mode: 'ring', servers: 4, vnodes: 32 },
]) {
  const r = evaluateRing(cfg);
  const sum = r.activeServers.reduce((s, id) => s + (r.counts[id] || 0), 0);
  if (sum !== KEYS_COUNT) conserved = false;
}
C.check('every key maps to exactly one healthy server (sum(counts) === 120)', conserved);

// 2. Consistent hashing moves vastly fewer keys than modulo hashing on 3 -> 4 resize
const mod4 = evaluateRing({ mode: 'modulo', servers: 4, vnodes: 1 });
const ring4 = evaluateRing({ mode: 'ring', servers: 4, vnodes: 32 });
C.check('modulo 3->4 reshuffles >= 65% of keys whereas consistent ring moves <= 38%',
  mod4.movedPct >= 65 && ring4.movedPct <= 38,
  `modulo=${mod4.movedPct}% ring=${ring4.movedPct}%`);

// 3. Virtual nodes strictly tighten balance compared to 1 token per node
const vn1 = evaluateRing({ mode: 'ring', servers: 4, vnodes: 1 });
const vn32 = evaluateRing({ mode: 'ring', servers: 4, vnodes: 32 });
C.check('virtual nodes (v=32) strictly reduce maxSharePct and stdDevPct vs v=1',
  vn32.maxSharePct < vn1.maxSharePct && vn32.stdDevPct < vn1.stdDevPct,
  `v1=${vn1.maxSharePct}% (sd ${vn1.stdDevPct}) -> v32=${vn32.maxSharePct}% (sd ${vn32.stdDevPct})`);

// 4. Node failure moves ONLY keys owned by the failed node (zero collateral disruption)
const failC = atStep(4);
C.check('when Server C fails, 0 keys owned by A, B, or D move (otherKeysMoved === 0)',
  failC.downServer === 'C' && failC.healthyCount === 3 && failC.otherKeysMoved === 0 && failC.movedPct > 0,
  `moved=${failC.movedPct}% collateral=${failC.otherKeysMoved}`);

// 5. Linear-scan independent oracle agrees with binary-search ring assignment
const ringTest = evaluateRing({ mode: 'ring', servers: 5, vnodes: 8 });
let scanMatches = true;
for (const k of ringTest.keys) {
  const firstGE = ringTest.tokens.find(tk => tk.hash >= k.hash) || ringTest.tokens[0];
  if (firstGE.srv !== k.owner) scanMatches = false;
}
C.check('binary search ring lookup matches independent linear scan oracle on 120 keys', scanMatches);

C.report();
