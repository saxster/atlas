// 3D paper-and-ink Contact & Collision Sandbox: ramp, rigid bodies, spin indicator, and live normal & friction contact arrows.
import * as THREE from 'three';
import { part, box, cyl, arrow, setArrow } from '@saxster/atlas/parts.js';
import { axes } from '@saxster/atlas/prims.js';
import { DIMS } from './model.js';

export function buildWorld(E, params = {}) {
  const { scene, asm } = E;
  const root = new THREE.Group();
  scene.add(root);

  const sx = 6.4 / 10;
  const sy = 3.2 / 5;
  const A = axes(root, {
    x: [-5, 5], y: [-2, 3], size: [6.4, 3.2], at: [0, -0.32, 0],
    ticks: 5, grid: true, names: { x: 'x (m)', y: 'y (m)' },
  });

  const bodiesAsm = asm('bodies', root, { title: 'Rigid Bodies', sub: 'blocks, rolling sphere, and tilted ramp' });
  const forcesAsm = asm('forces', root, { title: 'Contact Impulses', sub: 'normal (red) & Coulomb friction (ink) vectors' });

  const floorMesh = part(bodiesAsm, box(DIMS.floor.w * sx, DIMS.floor.h * sy, 0.85), { tone: 'lo', pal: 'board', name: 'Ramp floor' });
  const bumperMesh = part(bodiesAsm, box(DIMS.bumper.w * sx, DIMS.bumper.h * sy, 0.85), { tone: 'mid', pal: 'housing', name: 'End bumper' });
  const blockAMesh = part(bodiesAsm, box(DIMS.blockA.w * sx, DIMS.blockA.h * sy, 0.45), { tone: 'hi', pal: 'accent', name: 'Block A' });
  const ballBMesh = part(bodiesAsm, cyl(DIMS.ballB.radius * sx, 0.44, 28).rotateX(Math.PI / 2), { tone: 'hi', pal: 'blue', name: 'Ball B' });
  part(ballBMesh, box(DIMS.ballB.radius * sx * 1.75, 0.045, 0.465), { tone: 'hi', pal: 'ink', name: 'Spin spoke' });
  const blockCMesh = part(bodiesAsm, box(DIMS.blockC.w * sx, DIMS.blockC.h * sy, 0.45), { tone: 'mid', pal: 'ochre', name: 'Crate C' });

  const meshById = {
    floor: floorMesh,
    bumper: bumperMesh,
    blockA: blockAMesh,
    ballB: ballBMesh,
    blockC: blockCMesh,
  };

  // Pool of live normal (accent) and tangential friction (ink) impulse arrows
  const POOL = 12;
  const normArrows = Array.from({ length: POOL }, (_, i) => arrow(forcesAsm, 'red', { r: 0.02, head: 0.11, headR: 0.055, name: `Normal ${i}` }));
  const fricArrows = Array.from({ length: POOL }, (_, i) => arrow(forcesAsm, 'ink', { r: 0.016, head: 0.09, headR: 0.045, name: `Friction ${i}` }));
  for (let i = 0; i < POOL; i++) {
    normArrows[i].visible = false;
    fricArrows[i].visible = false;
  }

  const fromV = new THREE.Vector3();
  const vecV = new THREE.Vector3();

  function update(state) {
    for (const b of state.bodies || []) {
      const m = meshById[b.id];
      if (!m) continue;
      const wp = A.to(b.x, b.y);
      m.position.set(wp.x, wp.y, 0);
      m.rotation.set(0, 0, b.angle);
      m.userData.home.copy(m.position);
    }
    const contacts = state.contacts || [];
    for (let i = 0; i < POOL; i++) {
      const c = contacts[i];
      if (!c) {
        normArrows[i].visible = false;
        fricArrows[i].visible = false;
        continue;
      }
      const pt = A.to(c.point[0], c.point[1]);
      fromV.set(pt.x, pt.y, 0.25);
      const nLen = Math.min(1.5, Math.max(0.08, c.normalImpulse * 0.28));
      vecV.set(c.normal[0] * nLen, c.normal[1] * nLen, 0);
      setArrow(normArrows[i], fromV, vecV);

      const tx = -c.normal[1], ty = c.normal[0];
      const fLen = Math.min(1.1, Math.abs(c.tangentImpulse) * 0.45);
      if (fLen > 0.04) {
        const sgn = c.tangentImpulse >= 0 ? 1 : -1;
        vecV.set(tx * fLen * sgn, ty * fLen * sgn, 0);
        setArrow(fricArrows[i], fromV, vecV);
      } else {
        fricArrows[i].visible = false;
      }
    }
  }

  return { update, labels: [...A.labels] };
}
