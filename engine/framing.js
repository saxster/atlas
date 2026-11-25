// Fit all assemblies named by a page, not just its highlighted part. The floor
// and neighbouring stations are deliberately excluded. Keep the authored aim
// and view angle; only pull back enough to retain the complete subject.
export function frameAssemblies(THREE, camera, pose, groups, { top = .62, bottom = .84, horizontal = .86, pan = null } = {}) {
  const bounds = new THREE.Box3();
  for (const group of groups) if (group) { group.updateWorldMatrix(true, true); bounds.expandByObject(group); }
  if (bounds.isEmpty()) return pose;
  const tanY = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const tanX = tanY * camera.aspect;
  const point = new THREE.Vector3();
  let distance = pose.dist;
  for (let i = 0; i < 8; i++) {
    point.set(i & 1 ? bounds.max.x : bounds.min.x, i & 2 ? bounds.max.y : bounds.min.y, i & 4 ? bounds.max.z : bounds.min.z);
    // Fit the unpanned composition, then retain the reader’s chosen pan.
    if (pan) point.add(pan);
    point.applyMatrix4(camera.matrixWorldInverse);
    const depth = Math.max(Math.abs(point.x) / (tanX * horizontal), Math.abs(point.y) / (tanY * (point.y > 0 ? top : bottom)));
    distance = Math.max(distance, pose.dist + point.z + depth * 1.03);
  }
  return { ...pose, dist: distance };
}

// Keep nearby projected labels distinct. Inputs are measured once after their
// horizontal edge adjustment; each frame starts from the original anchors.
export function separateLabels(boxes, height, top = 44, bottom = 28, gap = 4) {
  const placed = boxes.filter(box => box.fixed);
  return boxes.map(box => {
    if (box.fixed) return 0;
    const start = Math.max(top, Math.min(height - bottom - box.height, box.y));
    let y = start;
    for (let step = 0; step < 24; step++) {
      const offset = step ? Math.ceil(step / 2) * (box.height + gap) * (step % 2 ? 1 : -1) : 0;
      const candidate = { ...box, y: start + offset };
      if (candidate.y < top || candidate.y + box.height > height - bottom) continue;
      const overlaps = placed.some(p => candidate.x < p.x + p.width + gap && candidate.x + candidate.width + gap > p.x && candidate.y < p.y + p.height + gap && candidate.y + candidate.height + gap > p.y);
      if (!overlaps) { y = candidate.y;break; }
    }
    placed.push({ ...box, y });return y - box.y;
  });
}

// Pure Babylon-inspired bounding-box camera auto-framer: computes centroid target and minimal dist
// from all 8 AABB corners so desktop (1440x900) and phone (390x844) views fit without clipping.
// Accepts plain `{ min: [x,y,z], max: [x,y,z] }` (in Node) or a Three.js `Box3`.
export function autoFrameCamera(bounds, {
  fov = 18,
  aspect = 1.4,
  az = 28,
  el = 22,
  pad = 1.15,
  top = 0.68,
  bottom = 0.84,
  horizontal = 0.86,
} = {}) {
  const fin = (v, fb) => (v !== undefined && v !== null && v !== '' && typeof v !== 'boolean' && Number.isFinite(Number(v)) ? Number(v) : fb);
  const empty = typeof bounds?.isEmpty === 'function' && bounds.isEmpty();
  const rawMin = empty ? [-1, -1, -1] : (Array.isArray(bounds?.min)
    ? bounds.min
    : [bounds?.min?.x ?? -1, bounds?.min?.y ?? -1, bounds?.min?.z ?? -1]);
  const rawMax = empty ? [1, 1, 1] : (Array.isArray(bounds?.max)
    ? bounds.max
    : [bounds?.max?.x ?? 1, bounds?.max?.y ?? 1, bounds?.max?.z ?? 1]);
  const min = [fin(rawMin[0], -1), fin(rawMin[1], -1), fin(rawMin[2], -1)];
  const max = [fin(rawMax[0], 1), fin(rawMax[1], 1), fin(rawMax[2], 1)];

  const cx = 0.5 * (min[0] + max[0]);
  const cy = 0.5 * (min[1] + max[1]);
  const cz = 0.5 * (min[2] + max[2]);
  const target = [+cx.toFixed(4), +cy.toFixed(4), +cz.toFixed(4)];

  const deg = Math.PI / 180;
  const azNum = fin(az, 28);
  const elNum = Math.max(-89.9, Math.min(89.9, fin(el, 22)));
  const a = azNum * deg;
  const e = elNum * deg;
  const sinA = Math.sin(a), cosA = Math.cos(a);
  const sinE = Math.sin(e), cosE = Math.cos(e);

  // Camera back vector (+Z in camera space, matching render.js placeCamera spherical convention)
  const backX = sinA * cosE;
  const backY = sinE;
  const backZ = cosA * cosE;
  // Right vector = normalize(worldUp x back)
  let rightX = cosA, rightY = 0, rightZ = -sinA;
  if (Math.abs(cosE) < 1e-5) { rightX = 1; rightY = 0; rightZ = 0; }
  // Camera up = back x right
  const upX = backY * rightZ - backZ * rightY;
  const upY = backZ * rightX - backX * rightZ;
  const upZ = backX * rightY - backY * rightX;

  const fovNum = Math.max(1, Math.min(150, fin(fov, 18)));
  const aspectNum = Math.max(0.2, fin(aspect, 1.4));
  const topFrac = Math.max(0.1, Math.min(1, fin(top, 0.68)));
  const bottomFrac = Math.max(0.1, Math.min(1, fin(bottom, 0.84)));
  const horizFrac = Math.max(0.1, Math.min(1, fin(horizontal, 0.86)));
  const halfFovRad = fovNum * 0.5 * deg;
  const tanY = Math.tan(halfFovRad);
  const tanX = tanY * aspectNum;
  const padMul = Math.max(1, fin(pad, 1.15));

  let dist = 0.5;
  for (let i = 0; i < 8; i++) {
    const px = (i & 1 ? max[0] : min[0]) - cx;
    const py = (i & 2 ? max[1] : min[1]) - cy;
    const pz = (i & 4 ? max[2] : min[2]) - cz;

    const xCam = px * rightX + py * rightY + pz * rightZ;
    const yCam = px * upX + py * upY + pz * upZ;
    const zCam = px * backX + py * backY + pz * backZ;

    const depthNeed = Math.max(
      Math.abs(xCam) / (tanX * horizFrac),
      Math.abs(yCam) / (tanY * (yCam >= 0 ? topFrac : bottomFrac)),
    );
    const minFront = zCam > 0 ? Math.max(zCam + 0.35, zCam / 0.82) : 0.5;
    dist = Math.max(dist, zCam + depthNeed * padMul, minFront);
  }

  return {
    target,
    az: +azNum.toFixed(2),
    el: +elNum.toFixed(2),
    dist: +Math.max(0.5, dist).toFixed(3),
    fov: +fovNum.toFixed(2),
  };
}
