import { checks, near } from '@saxster/atlas/checks.js';
import { createWorld2D, addBody2D, addConstraint2D, stepWorld2D, worldMomentum2D, worldEnergy2D, simulateWorld2D, buildScenario, stateAt } from './model.js';

const C = checks();

// 1. Elastic 1D head-on circle collision conserves linear momentum & kinetic energy
{
  const w = createWorld2D({ gravity: [0, 0], iterations: 12 });
  addBody2D(w, { id: 'a', shape: 'circle', x: -1.2, y: 0, vx: 2.4, vy: 0, radius: 0.4, mass: 2, restitution: 1, friction: 0 });
  addBody2D(w, { id: 'b', shape: 'circle', x: 0.6, y: 0, vx: -0.6, vy: 0, radius: 0.4, mass: 1, restitution: 1, friction: 0 });
  const p0 = worldMomentum2D(w);
  const e0 = worldEnergy2D(w);
  for (let i = 0; i < 180; i++) stepWorld2D(w, 1 / 120);
  const p1 = worldMomentum2D(w);
  const e1 = worldEnergy2D(w);
  C.check('elastic 2-body collision conserves momentum and kinetic energy',
    near(p1.px, p0.px, 1e-5) && near(p1.py, p0.py, 1e-5) && near(e1.ke, e0.ke, 5e-3),
    `dp=(${(p1.px - p0.px).toExponential(1)}), dKE=${(e1.ke - e0.ke).toExponential(1)}`);
}

// 2. Rotated box-box collision & off-center angular momentum conservation in 0g
{
  const w = createWorld2D({ gravity: [0, 0], iterations: 12 });
  addBody2D(w, { id: 'b1', shape: 'box', x: -1.2, y: 0.18, angle: 0.35, vx: 2.0, vy: 0, w: 0.8, h: 0.5, mass: 2, restitution: 1, friction: 0.2 });
  addBody2D(w, { id: 'b2', shape: 'box', x: 0.5, y: 0, angle: -0.25, vx: 0, vy: 0, w: 0.8, h: 0.8, mass: 2, restitution: 1, friction: 0.2 });
  const m0 = worldMomentum2D(w);
  for (let i = 0; i < 160; i++) stepWorld2D(w, 1 / 120);
  const m1 = worldMomentum2D(w);
  C.check('rotated box-box off-center impact transfers spin and conserves angular momentum L',
    Math.abs(w.bodies[1].omega) > 0.05 && near(m1.px, m0.px, 1e-4) && near(m1.py, m0.py, 1e-4) && near(m1.L, m0.L, 5e-3),
    `omega2=${w.bodies[1].omega.toFixed(3)} dL=${(m1.L - m0.L).toExponential(1)}`);
}

// 3. Sandbox multi-body impacts, Coulomb friction cone |Jt| <= mu * Jn & predict claim
{
  const mu = 0.35;
  let observedContacts = 0;
  let valid = true;
  let sawAtoB = false;
  let sawBtoC = false;
  const build = buildScenario({ restitution: 0.92, friction: mu, tilt: 12, v0: 3.2 });
  for (let i = 0; i <= 320; i++) {
    const w = simulateWorld2D(build, i * 0.01, { dt: 1 / 120 });
    observedContacts += w.contacts.length;
    for (const c of w.contacts) {
      if (Math.abs(c.tangentImpulse) > mu * c.normalImpulse + 1e-6) valid = false;
      const pair = [c.a, c.b].sort().join('-');
      if (pair === 'ballB-blockA') sawAtoB = true;
      if (pair === 'ballB-blockC') sawBtoC = true;
    }
  }
  const keLo = stateAt(1.3, { restitution: 0.1, friction: mu, tilt: 12, v0: 3.2 }).energy.ke;
  const keHi = stateAt(1.3, { restitution: 0.95, friction: mu, tilt: 12, v0: 3.2 }).energy.ke;
  C.check('sandbox executes A->B->C impacts under Coulomb cone and higher restitution retains more KE',
    observedContacts > 0 && valid && sawAtoB && sawBtoC && keHi > keLo,
    `contacts=${observedContacts} A->B=${sawAtoB} B->C=${sawBtoC} keHi=${keHi.toFixed(2)}>${keLo.toFixed(2)}`);
}

// 4. Jolt sleeping settles resting stack and wakes immediately on impact
{
  const w = createWorld2D({ gravity: [0, -9.81], sleepLinVel: 0.05, sleepAngVel: 0.06, sleepTime: 0.3 });
  addBody2D(w, { id: 'floor', shape: 'box', x: 0, y: -0.5, w: 8, h: 1, isStatic: true, restitution: 0.1, friction: 0.8 });
  const crate = addBody2D(w, { id: 'crate', shape: 'box', x: 0, y: 0.31, w: 0.6, h: 0.6, mass: 1, restitution: 0.05, friction: 0.8 });
  for (let i = 0; i < 240; i++) stepWorld2D(w, 1 / 120);
  const settledAsleep = crate.sleeping === true;
  const striker = addBody2D(w, { id: 'striker', shape: 'circle', x: -1.1, y: 0.31, vx: 2.5, radius: 0.25, mass: 1, restitution: 0.7 });
  for (let i = 0; i < 45; i++) stepWorld2D(w, 1 / 120);
  C.check('resting body sleeps and wakes cleanly on low/mid-speed impact',
    settledAsleep && crate.sleeping === false && Math.hypot(crate.vx, crate.vy) > 0.1 && striker.x > -1.0);
}

// 5. Constraints: 2-DOF hinge/pin stays pinned and spring conserves free-flight velocity
{
  const wh = createWorld2D({ gravity: [0, -9.81], iterations: 12 });
  const anc = addBody2D(wh, { id: 'anchor', shape: 'circle', x: 0, y: 1, radius: 0.1, isStatic: true });
  const bar = addBody2D(wh, { id: 'bar', shape: 'box', x: 0.5, y: 1, w: 1, h: 0.2, mass: 1 });
  addConstraint2D(wh, { a: anc, b: bar, anchorA: [0, 0], anchorB: [-0.5, 0], type: 'hinge', stiffness: 0.9 });
  for (let i = 0; i < 90; i++) stepWorld2D(wh, 1 / 120);
  const pivotX = bar.x - 0.5 * Math.cos(bar.angle);
  const pivotY = bar.y - 0.5 * Math.sin(bar.angle);
  const hingeDrift = Math.hypot(pivotX - 0, pivotY - 1);

  const ws = createWorld2D({ gravity: [0, 0] });
  const p1 = addBody2D(ws, { id: 'p1', shape: 'circle', x: 0, y: 0, isStatic: true });
  const p2 = addBody2D(ws, { id: 'p2', shape: 'circle', x: 1, y: 0, vx: 5, radius: 0.2, mass: 1 });
  addConstraint2D(ws, { a: p1, b: p2, restLen: 1, type: 'spring', stiffness: 0.2, damping: 0 });
  stepWorld2D(ws, 1 / 120);
  C.check('2-DOF hinge stays pinned under gravity and spring preserves transverse speed at restLen',
    hingeDrift < 0.03 && near(p2.vx, 5, 1e-4), `hingeDrift=${hingeDrift.toFixed(4)} vx=${p2.vx.toFixed(4)}`);
}

// 6. Deterministic ?render seeking gives identical coordinates regardless of seek order
{
  const a1 = stateAt(1.35, { restitution: 0.85, friction: 0.3, tilt: 10, v0: 3 });
  stateAt(2.8, { restitution: 0.85, friction: 0.3, tilt: 10, v0: 3 });
  const a2 = stateAt(1.35, { restitution: 0.85, friction: 0.3, tilt: 10, v0: 3 });
  const same = a1.bodies.every((b, i) => near(b.x, a2.bodies[i].x, 1e-12) && near(b.y, a2.bodies[i].y, 1e-12));
  C.check('simulateWorld2D seeking is 100% order-independent', same);
}

C.report();
