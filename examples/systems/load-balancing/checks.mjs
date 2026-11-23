import { checks, near, bisect } from '../../../engine/checks.js';
import { evaluateCluster, atStep, BASE_MS, CAP_PER_SERVER } from './model.js';

const C = checks();

// 1. Arrival-rate conservation across all strategies and failover states
let conservesLambda = true;
for (const cfg of [
  { reqPerSec: 2800, hasLB: false },
  { reqPerSec: 6000, hasLB: true, strategy: 'round-robin', heavySkew: false, serverC: 'up' },
  { reqPerSec: 6000, hasLB: true, strategy: 'least-conn', heavySkew: true, serverC: 'up' },
  { reqPerSec: 5400, hasLB: true, strategy: 'least-conn', heavySkew: false, serverC: 'down' },
]) {
  const res = evaluateCluster(cfg);
  const sumLambda = res.servers.reduce((acc, s) => acc + s.lambda, 0);
  if (!near(sumLambda, cfg.reqPerSec, 1e-6)) conservesLambda = false;
}
C.check('arrival rate conserved across servers (sum(lambda_i) === reqPerSec)', conservesLambda);

// 2. Little's Law L_i = lambda_eff_i * W_i
const rr = evaluateCluster({ reqPerSec: 6000, hasLB: true, strategy: 'round-robin', heavySkew: false });
const littlesOk = rr.servers.every(s => {
  if (!s.up || s.served <= 0) return s.activeConns === 0;
  return near(s.activeConns, s.served * (s.meanMs / 1000), 1e-9);
});
C.check("Little's Law L = lambda * W holds on every healthy server", littlesOk);

// 3. M/M/1 p95 latency against independent numerical CDF bisection
const sA = rr.servers[0];
const effMuMs = (sA.cap / CAP_PER_SERVER) / BASE_MS; // rate in ms^-1 corresponding to meanMs = 1 / (effMuMs * (1 - rho))
const numP95 = bisect(t => 1 - Math.exp(-effMuMs * (1 - sA.rho) * t) - 0.95, 0, 50000);
C.check('M/M/1 p95 quantile matches numerical CDF inversion 1 - exp(-mu(1-rho)t) = 0.95',
  near(sA.p95Ms, numP95, 1e-5), `model=${sA.p95Ms.toFixed(3)} num=${numP95.toFixed(3)}`);

// 4. Least connections beats round robin under heavy-work skew
const skewRR = evaluateCluster({ reqPerSec: 6000, hasLB: true, strategy: 'round-robin', heavySkew: true });
const skewLC = evaluateCluster({ reqPerSec: 6000, hasLB: true, strategy: 'least-conn', heavySkew: true });
C.check('least-conn strictly lowers p95 latency & Server B CPU vs round-robin under heavy skew',
  skewLC.p95Ms < skewRR.p95Ms * 0.5 && skewLC.servers[1].cpuPct < skewRR.servers[1].cpuPct,
  `RR=${skewRR.p95Ms}ms LC=${skewLC.p95Ms}ms`);

// 5. Failover shifts 100% of traffic off Server C with zero error at 5400 req/s
const failSt = atStep(5);
C.check('health-check failover drains Server C cleanly onto A and B with 0% errors',
  failSt.healthyCount === 2
  && failSt.servers[2].lambda === 0
  && near(failSt.servers[0].lambda + failSt.servers[1].lambda, 5400, 1e-6)
  && failSt.errorPct === 0);

C.report();
