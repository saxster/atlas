// Pure physics model for the 2D Contact & Collision Sandbox (zero DOM, zero Three.js).
// Powered by the pure 2D impulse/XPBD rigid-body micro-solver in @saxster/atlas/solvers.js.
import { createWorld2D, addBody2D, addConstraint2D, stepWorld2D, worldMomentum2D, worldEnergy2D, simulateWorld2D } from '@saxster/atlas/solvers.js';
import { defineParamSchema, validateParams } from '@saxster/atlas/motion.js';

export { createWorld2D, addBody2D, addConstraint2D, stepWorld2D, worldMomentum2D, worldEnergy2D, simulateWorld2D };

export const DURATION = 3.2;
export const DIMS = Object.freeze({
  floor: Object.freeze({ w: 9.4, h: 0.4 }),
  bumper: Object.freeze({ w: 0.4, h: 0.72 }),
  blockA: Object.freeze({ w: 0.72, h: 0.56, mass: 2.0 }),
  ballB: Object.freeze({ radius: 0.34, mass: 1.2 }),
  blockC: Object.freeze({ w: 0.64, h: 0.64, mass: 1.5 }),
});

export const PARAM_SCHEMA = defineParamSchema({
  restitution: { value: 0.92, min: 0.0, max: 1.0, step: 0.05, label: 'Restitution e', group: 'Contact' },
  friction: { value: 0.35, min: 0.0, max: 1.0, step: 0.05, label: 'Friction μ', group: 'Contact' },
  tilt: { value: 12, min: 0, max: 25, step: 1, unit: '°', label: 'Ramp tilt', group: 'Geometry' },
  v0: { value: 3.2, min: 1.0, max: 5.0, step: 0.2, unit: ' m/s', label: 'Launch speed', group: 'Initial' },
});

const scenarioCache = new Map();

export function scenarioKey(params = {}) {
  const v = validateParams(PARAM_SCHEMA, params).values;
  return `${v.restitution}|${v.friction}|${v.tilt}|${v.v0}`;
}

export function buildScenario(params = {}) {
  const v = validateParams(PARAM_SCHEMA, params).values;
  const key = `${v.restitution}|${v.friction}|${v.tilt}|${v.v0}`;
  if (scenarioCache.has(key)) return scenarioCache.get(key);

  const e = v.restitution;
  const mu = v.friction;
  const tilt = (v.tilt * Math.PI) / 180;
  const v0 = v.v0;
  const tx = Math.cos(tilt), ty = -Math.sin(tilt);
  const nx = Math.sin(tilt), ny = Math.cos(tilt);
  const onRamp = (s, halfH) => [
    s * tx + (DIMS.floor.h * 0.5 + halfH) * nx,
    -0.35 + s * ty + (DIMS.floor.h * 0.5 + halfH) * ny,
  ];

  const buildFn = () => {
    const w = createWorld2D({ gravity: [0, -9.81], iterations: 12, sleepTime: 0.35 });
    // Tilted ramp floor + right end bumper so colliding crates remain cleanly in frame
    addBody2D(w, {
      id: 'floor',
      shape: 'box',
      x: 0,
      y: -0.35,
      angle: -tilt,
      w: DIMS.floor.w,
      h: DIMS.floor.h,
      isStatic: true,
      restitution: 0.05,
      friction: mu,
    });
    const bumpPos = onRamp(4.45, DIMS.bumper.h * 0.5);
    addBody2D(w, {
      id: 'bumper',
      shape: 'box',
      x: bumpPos[0],
      y: bumpPos[1],
      angle: -tilt,
      w: DIMS.bumper.w,
      h: DIMS.bumper.h,
      isStatic: true,
      restitution: 0.35,
      friction: mu,
    });
    // Left sliding striker block (flush on ramp, tangent launch velocity)
    const pA = onRamp(-2.8, DIMS.blockA.h * 0.5);
    addBody2D(w, {
      id: 'blockA',
      shape: 'box',
      x: pA[0],
      y: pA[1],
      vx: v0 * tx,
      vy: v0 * ty,
      angle: -tilt,
      w: DIMS.blockA.w,
      h: DIMS.blockA.h,
      mass: DIMS.blockA.mass,
      restitution: e,
      friction: mu,
    });
    // Middle target ball
    const pB = onRamp(-0.35, DIMS.ballB.radius);
    addBody2D(w, {
      id: 'ballB',
      shape: 'circle',
      x: pB[0],
      y: pB[1],
      radius: DIMS.ballB.radius,
      mass: DIMS.ballB.mass,
      restitution: e,
      friction: mu * 0.7,
    });
    // Right target crate
    const pC = onRamp(1.45, DIMS.blockC.h * 0.5);
    addBody2D(w, {
      id: 'blockC',
      shape: 'box',
      x: pC[0],
      y: pC[1],
      angle: -tilt,
      w: DIMS.blockC.w,
      h: DIMS.blockC.h,
      mass: DIMS.blockC.mass,
      restitution: e,
      friction: mu,
    });
    return w;
  };
  if (scenarioCache.size >= 48) scenarioCache.clear();
  scenarioCache.set(key, buildFn);
  return buildFn;
}

export function stateAt(t = 0, params = {}) {
  const checked = validateParams(PARAM_SCHEMA, params).values;
  const key = scenarioKey(checked);
  const buildFn = buildScenario(checked);
  const clampedT = Math.max(0, Math.min(DURATION, Number(t) || 0));
  const w = simulateWorld2D(buildFn, clampedT, {
    dt: 1 / 120,
    checkpointEvery: 24,
    cacheKey: key,
  });
  let contacts = w.contacts;
  const hasDynamicImpact = contacts.some(c => c.a !== 'floor' && c.b !== 'floor');
  if (!hasDynamicImpact && clampedT > 0.02) {
    // Preserve brief impulse-arrow afterglow (<= 0.12 s) across 60 fps display ticks & static stills
    for (let k = 1; k <= 14; k++) {
      const prevT = clampedT - k * (1 / 120);
      if (prevT < 0) break;
      const wp = simulateWorld2D(buildFn, prevT, { dt: 1 / 120, checkpointEvery: 24, cacheKey: key });
      const hits = wp.contacts.filter(c => c.a !== 'floor' && c.b !== 'floor');
      if (hits.length) {
        const fade = Math.max(0.2, 1 - k / 15);
        contacts = [
          ...contacts,
          ...hits.map(c => ({
            ...c,
            normalImpulse: c.normalImpulse * fade,
            tangentImpulse: c.tangentImpulse * fade,
          })),
        ];
        break;
      }
    }
  }
  const mom = worldMomentum2D(w);
  const eng = worldEnergy2D(w, -0.35);
  const activeCount = w.bodies.filter(b => !b.isStatic && !b.sleeping).length;
  const maxImpulse = contacts.reduce((m, c) => Math.max(m, c.normalImpulse), 0);
  return {
    t: w.time,
    bodies: w.bodies.map(b => ({
      id: b.id, shape: b.shape, x: b.x, y: b.y, vx: b.vx, vy: b.vy,
      angle: b.angle, omega: b.omega, w: b.w, h: b.h, radius: b.radius,
      isStatic: b.isStatic, sleeping: b.sleeping,
    })),
    contacts,
    momentum: mom,
    energy: eng,
    activeCount,
    maxImpulse,
  };
}

export function energySeries(params = {}, samples = 32) {
  const checked = validateParams(PARAM_SCHEMA, params).values;
  const buildFn = buildScenario(checked);
  const key = scenarioKey(checked);
  const out = [];
  for (let i = 0; i <= samples; i++) {
    const t = (i / samples) * DURATION;
    const w = simulateWorld2D(buildFn, t, { dt: 1 / 120, checkpointEvery: 24, cacheKey: key });
    out.push({ t, ke: worldEnergy2D(w, -0.35).ke });
  }
  return out;
}

export function predictBestRestitution(params = {}) {
  return (params.restitution ?? 0.92) >= 0.85 ? 1 : 0;
}
