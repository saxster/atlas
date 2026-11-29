// Optional on-demand Rapier WASM physics adapter (zero static external imports; passes auditImportClosure).
// Provides deterministic checkpointed world seeking (`window.seek(t)` under ?render) and live
// contact-force arrow + velocity-knock + Stage signal-bus synchronization.
import { playKnock } from '../engine/sound.js';
import { setArrow, V } from '../engine/parts.js';

const Z_AXIS = V(0, 0, 1);
const _p = V();
const _v = V();

export async function loadRapier({ dim = 3, moduleUrl = null, importer = null } = {}) {
  const pkg = moduleUrl || (dim === 2
    ? 'https://cdn.jsdelivr.net/npm/@dimforge/rapier2d-compat@0.14.0/+esm'
    : 'https://cdn.jsdelivr.net/npm/@dimforge/rapier3d-compat@0.14.0/+esm');
  const mod = typeof importer === 'function' ? await importer(pkg) : await import(/* @vite-ignore */ pkg);
  const rapier = mod?.default && typeof mod.default.init === 'function' ? mod.default : mod;
  if (typeof rapier?.init === 'function') await rapier.init();
  return rapier;
}

export function createCheckpointedWorld(RAPIER, buildFn, {
  dt = 1 / 60,
  checkpointEvery = 30,
  maxSteps = 3600,
} = {}) {
  if (!RAPIER || typeof buildFn !== 'function') {
    throw new TypeError('createCheckpointedWorld: RAPIER and buildFn required');
  }
  const h = Math.max(1e-4, Number(dt) || 1 / 60);
  const stride = Math.max(1, Math.floor(checkpointEvery));
  let world = buildFn(RAPIER);
  if (typeof world.timestep === 'number') world.timestep = h;
  let eventQueue = typeof RAPIER.EventQueue === 'function' ? new RAPIER.EventQueue(true) : null;
  const checkpoints = new Map();
  if (typeof world.takeSnapshot === 'function') checkpoints.set(0, world.takeSnapshot());
  let currentStep = 0;
  let disposed = false;

  function stepOne() {
    if (disposed || !world) throw new Error('createCheckpointedWorld: world disposed');
    if (eventQueue) world.step(eventQueue);
    else world.step();
    currentStep += 1;
    if (currentStep % stride === 0 && typeof world.takeSnapshot === 'function' && !checkpoints.has(currentStep) && checkpoints.size < 120) {
      checkpoints.set(currentStep, world.takeSnapshot());
    }
  }

  function seek(t = 0) {
    if (disposed || !world) throw new Error('createCheckpointedWorld: world disposed');
    const targetStep = Math.max(0, Math.min(maxSteps, Math.round(Math.max(0, Number(t) || 0) / h)));
    if (targetStep === currentStep) return world;
    if (targetStep < currentStep) {
      let best = 0;
      for (const s of checkpoints.keys()) {
        if (s <= targetStep && s > best) best = s;
      }
      if (checkpoints.has(best) && typeof RAPIER.World?.restoreSnapshot === 'function') {
        world.free?.();
        world = RAPIER.World.restoreSnapshot(checkpoints.get(best));
        if (typeof world.timestep === 'number') world.timestep = h;
        currentStep = best;
      } else {
        world.free?.();
        world = buildFn(RAPIER);
        if (typeof world.timestep === 'number') world.timestep = h;
        currentStep = 0;
      }
    }
    while (currentStep < targetStep) stepOne();
    return world;
  }

  return {
    get world() { return world; },
    get stepCount() { return currentStep; },
    get time() { return currentStep * h; },
    step: () => { stepOne(); return world; },
    seek,
    contacts: () => (disposed || !world ? [] : extractContactForces(world, eventQueue)),
    dispose() {
      if (disposed) return;
      disposed = true;
      eventQueue?.free?.();
      world?.free?.();
      eventQueue = null;
      world = null;
      checkpoints.clear();
    },
  };
}

function localToWorldRapier(pt, collider) {
  if (!collider || typeof collider.translation !== 'function') return [pt.x ?? 0, pt.y ?? 0, pt.z ?? 0];
  const tr = collider.translation();
  const rot = typeof collider.rotation === 'function' ? collider.rotation() : null;
  const px = pt.x ?? 0, py = pt.y ?? 0, pz = pt.z ?? 0;
  if (typeof rot === 'number') {
    const c = Math.cos(rot), s = Math.sin(rot);
    return [(tr.x ?? 0) + px * c - py * s, (tr.y ?? 0) + px * s + py * c, tr.z ?? pz];
  }
  if (rot && typeof rot === 'object') {
    const qx = rot.x ?? 0, qy = rot.y ?? 0, qz = rot.z ?? 0, qw = rot.w ?? 1;
    const tx = 2 * (qy * pz - qz * py);
    const ty = 2 * (qz * px - qx * pz);
    const tz = 2 * (qx * py - qy * px);
    return [
      (tr.x ?? 0) + px + qw * tx + (qy * tz - qz * ty),
      (tr.y ?? 0) + py + qw * ty + (qz * tx - qx * tz),
      (tr.z ?? 0) + pz + qw * tz + (qx * ty - qy * tx),
    ];
  }
  return [(tr.x ?? 0) + px, (tr.y ?? 0) + py, (tr.z ?? 0) + pz];
}

export function extractContactForces(world, eventQueue = null) {
  const out = [];
  if (!world) return out;
  const pushManifold = (h1, h2, manifold, flipped = false, c1 = null) => {
    const n = manifold?.normal?.() || { x: 0, y: 1, z: 0 };
    const s = flipped ? -1 : 1;
    const nx = (n.x ?? 0) * s, ny = (n.y ?? 1) * s, nz = (n.z ?? 0) * s;
    const count = typeof manifold?.numContacts === 'function' ? Math.max(1, manifold.numContacts()) : 1;
    for (let i = 0; i < count; i++) {
      const worldPt = manifold?.solverContactPoint?.(i)
        ? [manifold.solverContactPoint(i).x ?? 0, manifold.solverContactPoint(i).y ?? 0, manifold.solverContactPoint(i).z ?? 0]
        : localToWorldRapier(manifold?.localContactPoint1?.(i) || { x: 0, y: 0, z: 0 }, c1);
      const imp = manifold?.contactImpulse?.(i) ?? 0;
      out.push({ a: h1, b: h2, point: worldPt, normal: [nx, ny, nz], impulse: Number(imp) || 0 });
    }
  };

  if (typeof world.forEachCollider === 'function' && typeof world.contactPairsWith === 'function' && typeof world.contactPair === 'function') {
    const seen = new Set();
    world.forEachCollider(c1 => {
      const h1 = c1.handle;
      world.contactPairsWith(c1, c2 => {
        const h2 = c2.handle;
        const key = h1 < h2 ? `${h1}|${h2}` : `${h2}|${h1}`;
        if (seen.has(key)) return;
        seen.add(key);
        world.contactPair(c1, c2, (manifold, flipped) => {
          pushManifold(h1, h2, manifold, Boolean(flipped), c1);
        });
      });
    });
    if (eventQueue && typeof eventQueue.drainCollisionEvents === 'function') eventQueue.drainCollisionEvents(() => {});
    return out;
  }

  if (eventQueue && typeof eventQueue.drainCollisionEvents === 'function') {
    eventQueue.drainCollisionEvents((handle1, handle2, started) => {
      if (!started) return;
      if (typeof world.contactPair === 'function') {
        const c1 = typeof world.getCollider === 'function' ? world.getCollider(handle1) : handle1;
        const c2 = typeof world.getCollider === 'function' ? world.getCollider(handle2) : handle2;
        if (c1 !== undefined && c2 !== undefined) {
          world.contactPair(c1, c2, (manifold, flipped) => {
            pushManifold(handle1, handle2, manifold, Boolean(flipped), typeof c1 === 'object' ? c1 : null);
          });
        }
      } else {
        out.push({ a: handle1, b: handle2, point: [0, 0, 0], normal: [0, 1, 0], impulse: 1 });
      }
    });
  }
  return out;
}

export function syncPhysicsToStage(world, bodyMap, {
  arrowPool = null,
  contacts = [],
  soundCtx = null,
  stageBus = null,
  minKnockV = 0.25,
  forceScale = 0.35,
} = {}) {
  if (bodyMap) {
    const entries = bodyMap instanceof Map ? bodyMap.entries() : Object.entries(bodyMap);
    for (const [rbKey, mesh] of entries) {
      if (!mesh) continue;
      const rb = (typeof rbKey === 'number' || (typeof rbKey === 'string' && /^\d+$/.test(rbKey)))
        ? world?.getRigidBody?.(Number(rbKey))
        : rbKey;
      if (!rb) continue;
      const t = typeof rb.translation === 'function' ? rb.translation() : rb;
      if (t && mesh.position) mesh.position.set(t.x ?? 0, t.y ?? 0, t.z ?? 0);
      const r = typeof rb.rotation === 'function' ? rb.rotation() : null;
      if (typeof r === 'number' && mesh.quaternion) {
        mesh.quaternion.setFromAxisAngle(Z_AXIS, r);
      } else if (r && mesh.quaternion) {
        mesh.quaternion.set(r.x ?? 0, r.y ?? 0, r.z ?? 0, r.w ?? 1);
      }
    }
  }

  let maxImpulse = 0;
  for (let i = 0; i < contacts.length; i++) {
    const c = contacts[i];
    const imp = Number(c.impulse ?? c.normalImpulse ?? 0);
    if (imp > maxImpulse) maxImpulse = imp;
    if (arrowPool && arrowPool[i]) {
      const a = arrowPool[i];
      const len = Math.min(2.4, Math.max(0.15, imp * forceScale));
      const p = c.point || [0, 0, 0];
      const n = c.normal || [0, 1, 0];
      const vx = n[0] * len, vy = n[1] * len, vz = (n[2] ?? 0) * len;
      if (a.userData?.arrow) {
        _p.set(p[0] ?? 0, p[1] ?? 0, p[2] ?? 0);
        _v.set(vx, vy, vz);
        setArrow(a, _p, _v);
      } else if (typeof a.set === 'function') {
        a.set(p, [p[0] + vx, p[1] + vy, (p[2] ?? 0) + vz]);
        if (a.object) a.object.visible = true;
      }
    }
  }
  if (arrowPool) {
    for (let i = contacts.length; i < arrowPool.length; i++) {
      const a = arrowPool[i];
      if (!a) continue;
      if (a.userData?.arrow) a.visible = false;
      else if (a.object) a.object.visible = false;
    }
  }

  if (contacts.length && maxImpulse >= minKnockV) {
    stageBus?.emit?.('collision', { count: contacts.length, maxImpulse, contacts });
    if (soundCtx) playKnock(soundCtx, { velocity: maxImpulse, minV: minKnockV });
  }
}
