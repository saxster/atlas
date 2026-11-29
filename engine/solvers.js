// Subject-free, pure mathematical solvers for model.js and checks.mjs (zero DOM, zero three.js imports):
//   - solveNetwork: G_min-regularized linear conservation-network solver (MNA / hydraulic / thermal / flow graphs)
//   - quantileSeeds: inverse-CDF 1D / radial equal-flux seed placement over non-negative weight functions
//   - traceAxisymmetricRays: 3D conic/aspheric/toric surface ray intersection + vector Snell refraction along +X

// Partial-pivoting Gaussian elimination on dense N x N linear system A * x = b.
export function solveLinear(A, b) {
  const n = b.length;
  const M = A.map((row, i) => [...row, b[i]]);
  for (let col = 0; col < n; col++) {
    let piv = col, maxAbs = Math.abs(M[col][col]);
    for (let r = col + 1; r < n; r++) {
      const v = Math.abs(M[r][col]);
      if (v > maxAbs) { maxAbs = v; piv = r; }
    }
    if (maxAbs < 1e-15) throw new Error(`solveLinear: singular matrix at column ${col}`);
    if (piv !== col) { const tmp = M[col]; M[col] = M[piv]; M[piv] = tmp; }
    const diag = M[col][col];
    for (let r = col + 1; r < n; r++) {
      const f = M[r][col] / diag;
      if (f === 0) continue;
      for (let c = col; c <= n; c++) M[r][c] -= f * M[col][c];
    }
  }
  const x = new Float64Array(n);
  for (let i = n - 1; i >= 0; i--) {
    let s = M[i][n];
    for (let j = i + 1; j < n; j++) s -= M[i][j] * x[j];
    x[i] = s / M[i][i];
  }
  return x;
}

// Solves a conserved potential/flow network with reference node 0 (V[0] = 0) and nodes 1..nodeCount.
// Supported branch specs (flow convention: positive flow moves from `from` -> `to`):
//   - { type: 'conductance' | 'R', from, to, G?, R? }                 -> flow = G * (V[from] - V[to])
//   - { type: 'flow' | 'I', from, to, flow?, I? }                     -> fixed flow from `from` to `to`
//   - { type: 'source' | 'V', from, to, diff?, V?, Rint = 0 }         -> enforces V[from] - V[to] - Rint * flow = diff
//   - { type: 'storage' | 'C', from, to, cap, prevDiff = 0, dt = 1 }  -> Backward-Euler companion: flow = (cap/dt) * ((V[from]-V[to]) - prevDiff)
export function solveNetwork(nodeCount, branches, { gmin = 1e-9 } = {}) {
  if (!Number.isInteger(nodeCount) || nodeCount < 1) throw new Error('solveNetwork: nodeCount must be >= 1');
  const srcList = [];
  branches.forEach((br, idx) => {
    const t = br.type || (br.V !== undefined || br.diff !== undefined ? 'source' : br.I !== undefined || br.flow !== undefined ? 'flow' : 'conductance');
    if (t === 'source' || t === 'V') srcList.push({ br, idx });
  });

  const m = srcList.length;
  const dim = nodeCount + m;
  const A = Array.from({ length: dim }, () => new Array(dim).fill(0));
  const rhs = new Float64Array(dim);

  // Diagonal G_min regularization keeps floating subgraphs well-conditioned
  for (let i = 0; i < nodeCount; i++) A[i][i] = gmin;

  const stampG = (n1, n2, g) => {
    if (n1 > 0) A[n1 - 1][n1 - 1] += g;
    if (n2 > 0) A[n2 - 1][n2 - 1] += g;
    if (n1 > 0 && n2 > 0) {
      A[n1 - 1][n2 - 1] -= g;
      A[n2 - 1][n1 - 1] -= g;
    }
  };
  const stampI = (n1, n2, cur) => {
    if (n1 > 0) rhs[n1 - 1] -= cur;
    if (n2 > 0) rhs[n2 - 1] += cur;
  };

  let sIdx = 0;
  const srcRowOf = new Map();
  for (let k = 0; k < branches.length; k++) {
    const br = branches[k];
    const n1 = br.from | 0, n2 = br.to | 0;
    const t = br.type || (br.V !== undefined || br.diff !== undefined ? 'source' : br.I !== undefined || br.flow !== undefined ? 'flow' : 'conductance');
    if (t === 'conductance' || t === 'R') {
      const g = br.G !== undefined ? br.G : 1 / Math.max(1e-12, br.R);
      stampG(n1, n2, g);
    } else if (t === 'flow' || t === 'I') {
      const f = br.flow ?? br.I ?? 0;
      stampI(n1, n2, f);
    } else if (t === 'storage' || t === 'C') {
      const dt = Math.max(1e-12, br.dt ?? 1);
      const geq = (br.cap ?? br.C ?? 0) / dt;
      const prev = br.prevDiff ?? 0;
      stampG(n1, n2, geq);
      stampI(n1, n2, -geq * prev);
    } else if (t === 'source' || t === 'V') {
      const row = nodeCount + sIdx;
      srcRowOf.set(k, row);
      if (n1 > 0) { A[n1 - 1][row] += 1; A[row][n1 - 1] += 1; }
      if (n2 > 0) { A[n2 - 1][row] -= 1; A[row][n2 - 1] -= 1; }
      A[row][row] -= (br.Rint ?? 0);
      rhs[row] = br.diff ?? br.V ?? 0;
      sIdx++;
    } else {
      throw new Error(`solveNetwork: unknown branch type "${t}"`);
    }
  }

  const sol = solveLinear(A, rhs);
  const potentials = new Float64Array(nodeCount + 1);
  for (let i = 1; i <= nodeCount; i++) potentials[i] = sol[i - 1];

  const flows = new Array(branches.length);
  const powers = new Array(branches.length);
  const nodeNet = new Float64Array(nodeCount + 1);

  for (let k = 0; k < branches.length; k++) {
    const br = branches[k];
    const n1 = br.from | 0, n2 = br.to | 0;
    const dv = potentials[n1] - potentials[n2];
    const t = br.type || (br.V !== undefined || br.diff !== undefined ? 'source' : br.I !== undefined || br.flow !== undefined ? 'flow' : 'conductance');
    let f = 0;
    if (t === 'conductance' || t === 'R') {
      const g = br.G !== undefined ? br.G : 1 / Math.max(1e-12, br.R);
      f = g * dv;
    } else if (t === 'flow' || t === 'I') {
      f = br.flow ?? br.I ?? 0;
    } else if (t === 'storage' || t === 'C') {
      const geq = (br.cap ?? br.C ?? 0) / Math.max(1e-12, br.dt ?? 1);
      f = geq * (dv - (br.prevDiff ?? 0));
    } else if (t === 'source' || t === 'V') {
      f = sol[srcRowOf.get(k)];
    }
    flows[k] = f;
    powers[k] = dv * f; // > 0 means branch absorbs energy; < 0 means branch supplies energy
    nodeNet[n1] += f;
    nodeNet[n2] -= f;
  }

  let maxKclResidual = 0;
  for (let i = 1; i <= nodeCount; i++) {
    const leak = gmin * potentials[i];
    maxKclResidual = Math.max(maxKclResidual, Math.abs(nodeNet[i] + leak));
  }
  return { potentials, flows, powers, maxKclResidual };
}

// Inverse-CDF midpoint quantile placer over a non-negative 1D density w(r) >= 0 on [r0, r1].
// Places `count` samples so each interval carries 1/count of the total integral ∫ w(r) dr
// (e.g. w(r) = 2 * Math.PI * r * Math.abs(Bz(r)) for equal-flux streamline seeding).
export function quantileSeeds(weightFn, [r0, r1], count, { samples = 256 } = {}) {
  if (count <= 0) return [];
  const n = Math.max(16, samples | 0);
  const rs = new Float64Array(n + 1);
  const cdf = new Float64Array(n + 1);
  const dr = (r1 - r0) / n;
  let prevW = Math.max(0, weightFn(r0));
  rs[0] = r0;
  cdf[0] = 0;
  for (let i = 1; i <= n; i++) {
    const r = r0 + i * dr;
    const w = Math.max(0, weightFn(r));
    rs[i] = r;
    cdf[i] = cdf[i - 1] + 0.5 * (prevW + w) * dr;
    prevW = w;
  }
  const total = cdf[n];
  if (total <= 1e-15) {
    return Array.from({ length: count }, (_, k) => r0 + ((k + 0.5) / count) * (r1 - r0));
  }
  const out = new Array(count);
  let j = 0;
  for (let k = 0; k < count; k++) {
    const target = ((k + 0.5) / count) * total;
    while (j < n - 1 && cdf[j + 1] < target) j++;
    const span = cdf[j + 1] - cdf[j];
    const u = span > 1e-18 ? (target - cdf[j]) / span : 0.5;
    out[k] = rs[j] + u * (rs[j + 1] - rs[j]);
  }
  return out;
}

// Conic + 4th-order aspheric/toric sag x = x0 + sag(y, z) along the +X optical axis (matches cad_kit.js revolveSection).
// R > 0: center of curvature to the +X side (convex facing -X); R = 0 or Infinity: flat plane.
export function opticSag(surf, y, z) {
  const c = (!surf.R || !Number.isFinite(surf.R)) ? 0 : 1 / surf.R;
  const zs = surf.zScale ?? 1;
  const rho2 = y * y + (zs * z) * (zs * z);
  const k = surf.k ?? 0;
  const disc = Math.max(1e-8, 1 - (1 + k) * c * c * rho2);
  const conic = (c * rho2) / (1 + Math.sqrt(disc));
  const a4 = surf.a4 ?? 0;
  const raw = conic + a4 * rho2 * rho2;
  const cap = surf.maxSag;
  return cap ? cap * Math.tanh(raw / cap) : raw;
}

function opticNormal(surf, y, z) {
  const eps = 1e-5;
  const dsy = (opticSag(surf, y + eps, z) - opticSag(surf, y - eps, z)) / (2 * eps);
  const dsz = (opticSag(surf, y, z + eps) - opticSag(surf, y, z - eps)) / (2 * eps);
  // Implicit surface F(x, y, z) = x - x0 - sag(y, z) = 0 -> grad F = (1, -dsy, -dsz)
  const len = Math.hypot(1, dsy, dsz);
  return [1 / len, -dsy / len, -dsz / len];
}

// Traces 3D rays [{ origin: [x,y,z], dir: [dx,dy,dz], wavelengthNm? }] through ordered +X surfaces:
//   [{ x0, R, k?, a4?, zScale?, aperture = 1, n1 = 1, n2 = 1.5, reflect = false }, ...]
// Returns [{ points: [[x,y,z], ...], dir: [dx,dy,dz], tir: boolean, clipped: boolean, virtualBack?: [x,y,z] }]
export function traceAxisymmetricRays(surfaces, rays, { xEnd = null, virtualBackLen = 2.5 } = {}) {
  return rays.map(ray => {
    let [ox, oy, oz] = ray.origin;
    const dLen = Math.hypot(ray.dir[0], ray.dir[1], ray.dir[2]) || 1;
    let [dx, dy, dz] = [ray.dir[0] / dLen, ray.dir[1] / dLen, ray.dir[2] / dLen];
    const points = [[ox, oy, oz]];
    let tir = false, clipped = false;

    for (const surf of surfaces) {
      if (Math.abs(dx) < 1e-8) { clipped = true; break; }
      let t = (surf.x0 - ox) / dx;
      for (let it = 0; it < 14; it++) {
        const px = ox + t * dx, py = oy + t * dy, pz = oz + t * dz;
        const f = px - (surf.x0 + opticSag(surf, py, pz));
        if (Math.abs(f) < 1e-11) break;
        const [nx, ny, nz] = opticNormal(surf, py, pz);
        const dfdt = dx * nx + dy * ny + dz * nz;
        if (Math.abs(dfdt) < 1e-9) break;
        t -= f / dfdt;
      }
      if (t < 1e-7) { clipped = true; break; }
      const hx = ox + t * dx, hy = oy + t * dy, hz = oz + t * dz;
      const ap = surf.aperture ?? Infinity;
      if (Math.hypot(hy, hz) > ap) {
        points.push([hx, hy, hz]);
        clipped = true;
        break;
      }
      points.push([hx, hy, hz]);
      let [nx, ny, nz] = opticNormal(surf, hy, hz);
      // Orient normal against incoming ray so cosI = -dot(d, n) >= 0
      let cosI = -(dx * nx + dy * ny + dz * nz);
      if (cosI < 0) { nx = -nx; ny = -ny; nz = -nz; cosI = -cosI; }

      if (surf.reflect) {
        dx += 2 * cosI * nx; dy += 2 * cosI * ny; dz += 2 * cosI * nz;
      } else {
        const eta = (surf.n1 ?? 1) / (surf.n2 ?? 1.5);
        const sin2T = eta * eta * Math.max(0, 1 - cosI * cosI);
        if (sin2T > 1) {
          // Total internal reflection
          tir = true;
          dx += 2 * cosI * nx; dy += 2 * cosI * ny; dz += 2 * cosI * nz;
        } else {
          const cosT = Math.sqrt(1 - sin2T);
          const kRef = eta * cosI - cosT;
          dx = eta * dx + kRef * nx;
          dy = eta * dy + kRef * ny;
          dz = eta * dz + kRef * nz;
        }
      }
      const nrm = Math.hypot(dx, dy, dz) || 1;
      dx /= nrm; dy /= nrm; dz /= nrm;
      ox = hx; oy = hy; oz = hz;
    }

    let virtualBack = null;
    if (!clipped) {
      // Backward virtual extension from the final surface exit point (for diverging virtual images)
      virtualBack = [ox - dx * virtualBackLen, oy - dy * virtualBackLen, oz - dz * virtualBackLen];
      if (xEnd !== null && Math.abs(dx) > 1e-6) {
        const tEnd = (xEnd - ox) / dx;
        if (tEnd > 0) points.push([ox + tEnd * dx, oy + tEnd * dy, oz + tEnd * dz]);
      }
    }
    return { points, exitOrigin: [ox, oy, oz], dir: [dx, dy, dz], tir, clipped, virtualBack };
  });
}

const clamp01 = v => (!Number.isFinite(v) ? 0 : v < 0 ? 0 : v > 1 ? 1 : v);
const smoothstep = (a, b, x) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/**
 * Luminance-preserving power-curve brightening: `L' = L^(1 / (1 + amount))`.
 * Pure black `[0, 0, 0]` and pure white `[1, 1, 1]` remain exact while midtones brighten without washing out ink.
 */
export function perceptualGlow(rgb, amount = 0) {
  const r = clamp01(Number(rgb?.[0]) || 0);
  const g = clamp01(Number(rgb?.[1]) || 0);
  const b = clamp01(Number(rgb?.[2]) || 0);
  const amt = Math.max(0, Number(amount) || 0);
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  if (amt <= 0 || lum <= 1e-6) return [r, g, b];
  const nextLum = Math.pow(Math.min(1, lum), 1 / (1 + amt));
  const gain = nextLum / lum;
  return [clamp01(r * gain), clamp01(g * gain), clamp01(b * gain)];
}

function sdRoundBox(px, py, bx, by, r = 0) {
  const qx = Math.abs(px) - bx + r;
  const qy = Math.abs(py) - by + r;
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
}

function sdEllipse2D(px, py, a, b) {
  const ax = Math.max(1e-4, a);
  const by = Math.max(1e-4, b);
  const k0 = Math.hypot(px / ax, py / by);
  const k1 = Math.hypot(px / (ax * ax), py / (by * by));
  return k1 === 0 ? -Math.min(ax, by) : (k0 * (k0 - 1)) / k1;
}

/**
 * Pure analytical 2D optical refraction displacement field (`Float32Array` + packed R/G `Uint8ClampedArray`).
 * Supports separated geometry vs `fieldRadius` SDFs so near-square shapes avoid diagonal optical creases.
 */
export function computeRefractionField({
  shape = 'circle',
  width = 128,
  height = 128,
  radius = 24,
  fieldRadius = null,
  strength = 0.08,
  power = 4,
  basis = null,
} = {}) {
  const w = Math.max(2, Math.round(Number(width) || 128));
  const h = Math.max(2, Math.round(Number(height) || 128));
  const bw = Math.max(1, Number(basis?.width) || w);
  const bh = Math.max(1, Number(basis?.height) || h);
  const hx = w * 0.5;
  const hy = h * 0.5;
  const minHalf = Math.min(hx, hy);
  const rGeom = Math.max(0, Math.min(Number(radius) || 0, minHalf));
  const rField = fieldRadius !== null && fieldRadius !== undefined
    ? Math.max(rGeom, Math.min(Number(fieldRadius) || 0, minHalf))
    : rGeom;
  const str = Math.max(0, Number(strength) || 0);
  const expPow = Math.max(0.5, Number(power) || 4);

  const offsets = new Float32Array(w * h * 2);
  let maxAbs = 0;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const px = x + 0.5 - hx;
      const py = y + 0.5 - hy;
      let dGeom;
      let dField;
      let ratio;
      if (shape === 'circle') {
        const rad = Math.hypot(px, py);
        dGeom = rad - minHalf;
        dField = dGeom;
        ratio = clamp01(rad / Math.max(1e-4, minHalf));
      } else if (shape === 'ellipse') {
        dGeom = sdEllipse2D(px, py, hx, hy);
        dField = dGeom;
        ratio = clamp01(Math.hypot(px / hx, py / hy));
      } else if (shape === 'rectangle') {
        dGeom = sdRoundBox(px, py, hx, hy, 0);
        dField = rField > 0 ? sdRoundBox(px, py, hx, hy, rField) : dGeom;
        ratio = clamp01(1 - Math.abs(dField) / Math.max(1e-4, minHalf));
      } else {
        dGeom = sdRoundBox(px, py, hx, hy, rGeom);
        dField = sdRoundBox(px, py, hx, hy, rField);
        ratio = clamp01(1 - Math.abs(dField) / Math.max(1e-4, minHalf));
      }

      const len = Math.max(Math.hypot(px, py), 1e-4);
      const k = str * Math.pow(ratio, expPow) * smoothstep(1.5, -0.5, dGeom);
      const ox = (-px / len) * k * bw;
      const oy = (-py / len) * k * bh;
      const idx = (y * w + x) * 2;
      offsets[idx] = ox;
      offsets[idx + 1] = oy;
      if (Math.abs(ox) > maxAbs) maxAbs = Math.abs(ox);
      if (Math.abs(oy) > maxAbs) maxAbs = Math.abs(oy);
    }
  }

  const scale = Math.max(maxAbs * 2, 1);
  const rgba = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    const ox = offsets[i * 2];
    const oy = offsets[i * 2 + 1];
    rgba[i * 4] = Math.max(0, Math.min(255, Math.round((ox / scale + 0.5) * 255)));
    rgba[i * 4 + 1] = Math.max(0, Math.min(255, Math.round((oy / scale + 0.5) * 255)));
    rgba[i * 4 + 2] = 128;
    rgba[i * 4 + 3] = 255;
  }

  return { shape, width: w, height: h, scale, maxOffset: maxAbs, offsets, rgba };
}

// ---------------------------------------------------------------------------
// Pure 2D Deterministic Rigid-Body Impulse/XPBD Micro-Solver
// (matter.js simplicity + Jolt-style velocity sleeping, zero DOM/Three/WASM)
// ---------------------------------------------------------------------------
const fin2d = (v, fb) => (v !== undefined && v !== null && v !== '' && typeof v !== 'boolean' && Number.isFinite(Number(v)) ? Number(v) : fb);

export function createWorld2D({
  gravity = [0, -9.81],
  sleepLinVel = 0.03,
  sleepAngVel = 0.04,
  sleepTime = 0.45,
  iterations = 8,
  baumgarte = 0.22,
  slop = 0.004,
} = {}) {
  return {
    gravity: [fin2d(gravity?.[0], 0), fin2d(gravity?.[1], -9.81)],
    sleepLinVel: Math.max(0, fin2d(sleepLinVel, 0.03)),
    sleepAngVel: Math.max(0, fin2d(sleepAngVel, 0.04)),
    sleepTime: Math.max(0.05, fin2d(sleepTime, 0.45)),
    iterations: Math.max(1, Math.floor(fin2d(iterations, 8))),
    baumgarte: clamp01(fin2d(baumgarte, 0.22)),
    slop: Math.max(0, fin2d(slop, 0.004)),
    bodies: [],
    constraints: [],
    contacts: [],
    time: 0,
    steps: 0,
  };
}

export function addBody2D(world, spec = {}) {
  const shape = spec.shape === 'box' ? 'box' : 'circle';
  const isStatic = Boolean(spec.isStatic || spec.static || spec.mass === 0);
  const mass = isStatic ? 0 : Math.max(1e-4, fin2d(spec.mass, 1));
  const radius = Math.max(1e-3, fin2d(spec.radius, 0.5));
  const w = Math.max(1e-3, fin2d(spec.w, 1));
  const h = Math.max(1e-3, fin2d(spec.h, 1));
  const inertia = isStatic
    ? 0
    : (shape === 'circle' ? 0.5 * mass * radius * radius : (mass * (w * w + h * h)) / 12);

  const body = {
    id: spec.id ?? `b-${world.bodies.length}`,
    shape,
    x: fin2d(spec.x, 0),
    y: fin2d(spec.y, 0),
    vx: fin2d(spec.vx, 0),
    vy: fin2d(spec.vy, 0),
    angle: fin2d(spec.angle, 0),
    omega: fin2d(spec.omega, 0),
    radius,
    w,
    h,
    mass,
    invMass: isStatic ? 0 : 1 / mass,
    inertia,
    invI: isStatic || inertia <= 0 ? 0 : 1 / inertia,
    restitution: clamp01(fin2d(spec.restitution, 0.5)),
    friction: Math.max(0, fin2d(spec.friction, 0.4)),
    isStatic,
    sleeping: Boolean(spec.sleeping && !isStatic),
    sleepClock: 0,
  };
  world.bodies.push(body);
  return body;
}

export function addConstraint2D(world, spec = {}) {
  const resolveBody = ref => (typeof ref === 'number' ? world.bodies[ref] : world.bodies.find(b => b.id === ref)) || ref;
  const a = resolveBody(spec.a);
  const b = resolveBody(spec.b);
  if (!a || !b) throw new Error('addConstraint2D: valid body references a, b required');
  const anchorA = Array.isArray(spec.anchorA) ? [fin2d(spec.anchorA[0], 0), fin2d(spec.anchorA[1], 0)] : [0, 0];
  const anchorB = Array.isArray(spec.anchorB) ? [fin2d(spec.anchorB[0], 0), fin2d(spec.anchorB[1], 0)] : [0, 0];
  const wa = localToWorld2D(a, anchorA[0], anchorA[1]);
  const wb = localToWorld2D(b, anchorB[0], anchorB[1]);
  const initDist = Math.hypot(wb[0] - wa[0], wb[1] - wa[1]);
  const type = spec.type === 'spring' || spec.type === 'pin' || spec.type === 'hinge' ? spec.type : 'distance';
  const defaultRest = (type === 'pin' || type === 'hinge') ? 0 : initDist;
  const c = {
    type,
    a,
    b,
    anchorA,
    anchorB,
    restLen: spec.restLen !== undefined && spec.restLen !== null ? Math.max(0, fin2d(spec.restLen, defaultRest)) : defaultRest,
    stiffness: Math.max(0.01, Math.min(1, fin2d(spec.stiffness, 0.85))),
    k: spec.k !== undefined ? Math.max(0, fin2d(spec.k, 25)) : null,
    damping: Math.max(0, fin2d(spec.damping, 0.05)),
  };
  world.constraints.push(c);
  return c;
}

function localToWorld2D(body, lx, ly) {
  const c = Math.cos(body.angle), s = Math.sin(body.angle);
  return [body.x + lx * c - ly * s, body.y + lx * s + ly * c];
}

function bodyAABB2D(b) {
  if (b.shape === 'circle') {
    return [b.x - b.radius, b.y - b.radius, b.x + b.radius, b.y + b.radius];
  }
  const c = Math.abs(Math.cos(b.angle)), s = Math.abs(Math.sin(b.angle));
  const ex = 0.5 * (b.w * c + b.h * s);
  const ey = 0.5 * (b.w * s + b.h * c);
  return [b.x - ex, b.y - ey, b.x + ex, b.y + ey];
}

function boxAxes2D(b) {
  const c = Math.cos(b.angle), s = Math.sin(b.angle);
  return [[c, s], [-s, c]];
}

function boxVertices2D(b) {
  const hw = b.w * 0.5, hh = b.h * 0.5;
  const c = Math.cos(b.angle), s = Math.sin(b.angle);
  return [
    [b.x + (-hw * c - -hh * s), b.y + (-hw * s + -hh * c)],
    [b.x + (hw * c - -hh * s), b.y + (hw * s + -hh * c)],
    [b.x + (hw * c - hh * s), b.y + (hw * s + hh * c)],
    [b.x + (-hw * c - hh * s), b.y + (-hw * s + hh * c)],
  ];
}

function projectVerts2D(verts, ax, ay) {
  let min = Infinity, max = -Infinity;
  for (let i = 0; i < verts.length; i++) {
    const p = verts[i][0] * ax + verts[i][1] * ay;
    if (p < min) min = p;
    if (p > max) max = p;
  }
  return [min, max];
}

function collideBodies2D(a, b) {
  if (a.shape === 'circle' && b.shape === 'circle') {
    const dx = b.x - a.x, dy = b.y - a.y;
    const rSum = a.radius + b.radius;
    const d2 = dx * dx + dy * dy;
    if (d2 >= rSum * rSum) return null;
    const d = Math.sqrt(d2);
    const nx = d > 1e-8 ? dx / d : 0;
    const ny = d > 1e-8 ? dy / d : 1;
    const depth = rSum - d;
    return [{ a, b, point: [a.x + nx * (a.radius - depth * 0.5), a.y + ny * (a.radius - depth * 0.5)], normal: [nx, ny], depth }];
  }

  if (a.shape === 'circle' && b.shape === 'box') {
    const res = collideCircleBox2D(a, b);
    return res ? [res] : null;
  }
  if (a.shape === 'box' && b.shape === 'circle') {
    const res = collideCircleBox2D(b, a);
    if (!res) return null;
    return [{ a, b, point: res.point, normal: [-res.normal[0], -res.normal[1]], depth: res.depth }];
  }

  // Box-Box SAT with interval-midpoint normal orientation and 2D Sutherland-Hodgman edge clipping
  const va = boxVertices2D(a), vb = boxVertices2D(b);
  const axesA = boxAxes2D(a), axesB = boxAxes2D(b);
  const axes = [...axesA, ...axesB];
  let bestDepth = Infinity;
  let bestAxis = [0, 1];
  let bestOwner = 0; // 0 = A, 1 = B
  for (let i = 0; i < axes.length; i++) {
    const [ax, ay] = axes[i];
    const [minA, maxA] = projectVerts2D(va, ax, ay);
    const [minB, maxB] = projectVerts2D(vb, ax, ay);
    const overlap = Math.min(maxA, maxB) - Math.max(minA, minB);
    if (overlap <= 0) return null;
    if (overlap < bestDepth) {
      bestDepth = overlap;
      bestOwner = i < 2 ? 0 : 1;
      const midA = 0.5 * (minA + maxA), midB = 0.5 * (minB + maxB);
      bestAxis = midB >= midA ? [ax, ay] : [-ax, -ay];
    }
  }
  const [nx, ny] = bestAxis;

  // Choose reference face on reference box most parallel to outward normal, and clip best face of incident box
  const refIsB = bestOwner === 1;
  const refBox = refIsB ? b : a;
  const incBox = refIsB ? a : b;
  const refNorm = refIsB ? [-nx, -ny] : [nx, ny];

  const faceSeg = (bx, dirX, dirY) => {
    const [ux, uy] = boxAxes2D(bx)[0];
    const [vx, vy] = boxAxes2D(bx)[1];
    const dotU = ux * dirX + uy * dirY;
    const dotV = vx * dirX + vy * dirY;
    let fnx, fny, tangX, tangY, halfDepth, halfSpan;
    if (Math.abs(dotU) >= Math.abs(dotV)) {
      const s = dotU >= 0 ? 1 : -1;
      fnx = ux * s; fny = uy * s;
      tangX = -fny; tangY = fnx;
      halfDepth = bx.w * 0.5; halfSpan = bx.h * 0.5;
    } else {
      const s = dotV >= 0 ? 1 : -1;
      fnx = vx * s; fny = vy * s;
      tangX = -fny; tangY = fnx;
      halfDepth = bx.h * 0.5; halfSpan = bx.w * 0.5;
    }
    const cx = bx.x + fnx * halfDepth;
    const cy = bx.y + fny * halfDepth;
    return {
      v0: [cx - tangX * halfSpan, cy - tangY * halfSpan],
      v1: [cx + tangX * halfSpan, cy + tangY * halfSpan],
      normal: [fnx, fny],
      tang: [tangX, tangY],
      span: halfSpan,
      center: [cx, cy],
    };
  };

  const ref = faceSeg(refBox, refNorm[0], refNorm[1]);
  const inc = faceSeg(incBox, -refNorm[0], -refNorm[1]);

  const clipLine = (pts, sideX, sideY, offset) => {
    if (pts.length < 2) return pts;
    const out = [];
    const d0 = pts[0][0] * sideX + pts[0][1] * sideY - offset;
    const d1 = pts[1][0] * sideX + pts[1][1] * sideY - offset;
    if (d0 >= 0) out.push(pts[0]);
    if (d1 >= 0) out.push(pts[1]);
    if (d0 * d1 < 0) {
      const u = d0 / (d0 - d1);
      out.push([pts[0][0] + (pts[1][0] - pts[0][0]) * u, pts[0][1] + (pts[1][1] - pts[0][1]) * u]);
    }
    return out;
  };

  let seg = [inc.v0, inc.v1];
  const refTanOff = ref.center[0] * ref.tang[0] + ref.center[1] * ref.tang[1];
  seg = clipLine(seg, ref.tang[0], ref.tang[1], refTanOff - ref.span);
  seg = clipLine(seg, -ref.tang[0], -ref.tang[1], -(refTanOff + ref.span));

  const outContacts = [];
  for (const pt of seg) {
    const sep = (pt[0] - ref.center[0]) * ref.normal[0] + (pt[1] - ref.center[1]) * ref.normal[1];
    if (sep <= 1e-4) {
      outContacts.push({
        a, b,
        point: pt,
        normal: [nx, ny],
        depth: Math.max(0, -sep),
      });
    }
  }
  if (!outContacts.length) {
    outContacts.push({
      a, b,
      point: [ref.center[0], ref.center[1]],
      normal: [nx, ny],
      depth: bestDepth,
    });
  }
  return outContacts.slice(0, 2);
}

function collideCircleBox2D(circ, bx) {
  const c = Math.cos(-bx.angle), s = Math.sin(-bx.angle);
  const dx = circ.x - bx.x, dy = circ.y - bx.y;
  const lx = dx * c - dy * s;
  const ly = dx * s + dy * c;
  const hw = bx.w * 0.5, hh = bx.h * 0.5;
  const cx = Math.max(-hw, Math.min(hw, lx));
  const cy = Math.max(-hh, Math.min(hh, ly));
  let rx = lx - cx, ry = ly - cy;
  let dist2 = rx * rx + ry * ry;
  if (dist2 > circ.radius * circ.radius) return null;

  let lnx, lny, depth;
  if (dist2 > 1e-10) {
    const d = Math.sqrt(dist2);
    lnx = -rx / d;
    lny = -ry / d;
    depth = circ.radius - d;
  } else {
    const penX = hw - Math.abs(lx);
    const penY = hh - Math.abs(ly);
    if (penX < penY) {
      lnx = lx >= 0 ? -1 : 1; lny = 0; depth = circ.radius + penX;
    } else {
      lnx = 0; lny = ly >= 0 ? -1 : 1; depth = circ.radius + penY;
    }
  }
  const cw = Math.cos(bx.angle), sw = Math.sin(bx.angle);
  const nx = lnx * cw - lny * sw;
  const ny = lnx * sw + lny * cw;
  const px = bx.x + cx * cw - cy * sw;
  const py = bx.y + cx * sw + cy * cw;
  return { a: circ, b: bx, point: [px, py], normal: [nx, ny], depth };
}

export function stepWorld2D(world, dt = 1 / 120) {
  const h = Math.max(1e-5, Math.min(0.05, fin2d(dt, 1 / 120)));
  const bodies = world.bodies;
  const n = bodies.length;
  const [gx, gy] = world.gravity;
  const wakeBody = b => {
    if (b && !b.isStatic && b.sleeping) { b.sleeping = false; b.sleepClock = 0; }
  };

  // Wake sleeping bodies attached via constraint to an active/moving body
  for (let k = 0; k < world.constraints.length; k++) {
    const con = world.constraints[k];
    if (!con.a.isStatic && !con.b.isStatic && (con.a.sleeping !== con.b.sleeping)) {
      wakeBody(con.a);
      wakeBody(con.b);
    }
  }

  // 1. Integrate velocities & Hookean spring constraints once per step
  for (let i = 0; i < n; i++) {
    const b = bodies[i];
    if (b.isStatic || b.sleeping) continue;
    b.vx += gx * h;
    b.vy += gy * h;
  }

  for (let k = 0; k < world.constraints.length; k++) {
    const con = world.constraints[k];
    if (con.type !== 'spring') continue;
    const { a, b } = con;
    const wa = localToWorld2D(a, con.anchorA[0], con.anchorA[1]);
    const wb = localToWorld2D(b, con.anchorB[0], con.anchorB[1]);
    const dx = wb[0] - wa[0], dy = wb[1] - wa[1];
    const dist = Math.hypot(dx, dy);
    if (dist < 1e-8) continue;
    const nx = dx / dist, ny = dy / dist;
    const rax = wa[0] - a.x, ray = wa[1] - a.y;
    const rbx = wb[0] - b.x, rby = wb[1] - b.y;
    const vax = a.vx - a.omega * ray, vay = a.vy + a.omega * rax;
    const vbx = b.vx - b.omega * rby, vby = b.vy + b.omega * rbx;
    const relV = (vbx - vax) * nx + (vby - vay) * ny;
    const raCn = rax * ny - ray * nx;
    const rbCn = rbx * ny - rby * nx;
    const kHooke = con.k !== null ? con.k : con.stiffness * 40;
    const cDamp = con.damping * 2 * Math.sqrt(Math.max(1e-4, kHooke));
    const force = -kHooke * (dist - con.restLen) - cDamp * relV;
    const imp = force * h;
    if (Math.abs(imp) > 1e-8) {
      wakeBody(a); wakeBody(b);
      a.vx -= imp * nx * a.invMass; a.vy -= imp * ny * a.invMass; a.omega -= raCn * imp * a.invI;
      b.vx += imp * nx * b.invMass; b.vy += imp * ny * b.invMass; b.omega += rbCn * imp * b.invI;
    }
  }

  // 2. Broadphase AABB + iterative wake propagation + narrowphase contacts
  const aabbs = new Array(n);
  for (let i = 0; i < n; i++) aabbs[i] = bodyAABB2D(bodies[i]);

  // Propagate wake through chains of overlapping sleeping dynamic bodies touched by moving awake bodies
  let wokeAny = true;
  while (wokeAny) {
    wokeAny = false;
    for (let i = 0; i < n; i++) {
      const a = bodies[i], ba = aabbs[i];
      if (a.isStatic) continue;
      for (let j = i + 1; j < n; j++) {
        const b = bodies[j], bb = aabbs[j];
        if (b.isStatic || (a.sleeping === b.sleeping)) continue;
        if (ba[2] < bb[0] || ba[0] > bb[2] || ba[3] < bb[1] || ba[1] > bb[3]) continue;
        const awake = a.sleeping ? b : a;
        const asleep = a.sleeping ? a : b;
        if (Math.hypot(awake.vx, awake.vy) > world.sleepLinVel || Math.abs(awake.omega) > world.sleepAngVel) {
          if (collideBodies2D(a, b)) {
            wakeBody(asleep);
            wokeAny = true;
          }
        }
      }
    }
  }

  const restSlop = Math.max(0.02, Math.hypot(gx, gy) * h * 2.5);
  const manifolds = [];
  for (let i = 0; i < n; i++) {
    const a = bodies[i], ba = aabbs[i];
    for (let j = i + 1; j < n; j++) {
      const b = bodies[j], bb = aabbs[j];
      if (a.isStatic && b.isStatic) continue;
      if ((a.isStatic || a.sleeping) && (b.isStatic || b.sleeping)) continue;
      if (ba[2] < bb[0] || ba[0] > bb[2] || ba[3] < bb[1] || ba[1] > bb[3]) continue;
      const hits = collideBodies2D(a, b);
      if (!hits) continue;
      for (const hit of hits) {
        const rax0 = hit.point[0] - a.x, ray0 = hit.point[1] - a.y;
        const rbx0 = hit.point[0] - b.x, rby0 = hit.point[1] - b.y;
        const vax0 = a.vx - a.omega * ray0, vay0 = a.vy + a.omega * rax0;
        const vbx0 = b.vx - b.omega * rby0, vby0 = b.vy + b.omega * rbx0;
        const vn0 = (vbx0 - vax0) * hit.normal[0] + (vby0 - vay0) * hit.normal[1];
        const e = vn0 < -restSlop ? Math.max(a.restitution, b.restitution) : 0;
        manifolds.push({
          ...hit,
          restitutionBias: e * vn0,
          normalImpulse: 0,
          tangentImpulse: 0,
          count: hits.length,
        });
      }
    }
  }

  // 3. Sequential impulse solver (normal + Coulomb friction + distance / 2-DOF pin/hinge constraints)
  for (let iter = 0; iter < world.iterations; iter++) {
    for (let m = 0; m < manifolds.length; m++) {
      const c = manifolds[m];
      const { a, b, point, normal } = c;
      const [nx, ny] = normal;
      const rax = point[0] - a.x, ray = point[1] - a.y;
      const rbx = point[0] - b.x, rby = point[1] - b.y;
      const vax = a.vx - a.omega * ray, vay = a.vy + a.omega * rax;
      const vbx = b.vx - b.omega * rby, vby = b.vy + b.omega * rbx;
      const rvx = vbx - vax, rvy = vby - vay;
      const vn = rvx * nx + rvy * ny;
      const raCn = rax * ny - ray * nx;
      const rbCn = rbx * ny - rby * nx;
      const denomN = a.invMass + b.invMass + raCn * raCn * a.invI + rbCn * rbCn * b.invI;
      if (denomN <= 1e-12) continue;
      const jRaw = -(vn + c.restitutionBias) / denomN;
      const prevJn = c.normalImpulse;
      c.normalImpulse = Math.max(0, prevJn + jRaw);
      const dJn = c.normalImpulse - prevJn;
      if (dJn !== 0) {
        if (Math.abs(dJn) > Math.min(a.mass || Infinity, b.mass || Infinity) * Math.max(1e-4, world.sleepLinVel) * 0.25) {
          wakeBody(a); wakeBody(b);
        }
        const px = dJn * nx, py = dJn * ny;
        a.vx -= px * a.invMass; a.vy -= py * a.invMass; a.omega -= raCn * dJn * a.invI;
        b.vx += px * b.invMass; b.vy += py * b.invMass; b.omega += rbCn * dJn * b.invI;
      }

      // Tangent Coulomb friction
      const tx = -ny, ty = nx;
      const vax2 = a.vx - a.omega * ray, vay2 = a.vy + a.omega * rax;
      const vbx2 = b.vx - b.omega * rby, vby2 = b.vy + b.omega * rbx;
      const vt = (vbx2 - vax2) * tx + (vby2 - vay2) * ty;
      const raCt = rax * ty - ray * tx;
      const rbCt = rbx * ty - rby * tx;
      const denomT = a.invMass + b.invMass + raCt * raCt * a.invI + rbCt * rbCt * b.invI;
      if (denomT > 1e-12) {
        const mu = Math.sqrt(a.friction * b.friction);
        const jtRaw = -vt / denomT;
        const maxJt = mu * c.normalImpulse;
        const prevJt = c.tangentImpulse;
        c.tangentImpulse = Math.max(-maxJt, Math.min(maxJt, prevJt + jtRaw));
        const dJt = c.tangentImpulse - prevJt;
        if (dJt !== 0) {
          const px = dJt * tx, py = dJt * ty;
          a.vx -= px * a.invMass; a.vy -= py * a.invMass; a.omega -= raCt * dJt * a.invI;
          b.vx += px * b.invMass; b.vy += py * b.invMass; b.omega += rbCt * dJt * b.invI;
        }
      }
    }

    for (let k = 0; k < world.constraints.length; k++) {
      const con = world.constraints[k];
      if (con.type === 'spring') continue;
      const { a, b } = con;
      const wa = localToWorld2D(a, con.anchorA[0], con.anchorA[1]);
      const wb = localToWorld2D(b, con.anchorB[0], con.anchorB[1]);
      const dx = wb[0] - wa[0], dy = wb[1] - wa[1];
      const rax = wa[0] - a.x, ray = wa[1] - a.y;
      const rbx = wb[0] - b.x, rby = wb[1] - b.y;
      const vax = a.vx - a.omega * ray, vay = a.vy + a.omega * rax;
      const vbx = b.vx - b.omega * rby, vby = b.vy + b.omega * rbx;

      if (con.type === 'pin' || con.type === 'hinge') {
        const invM = a.invMass + b.invMass;
        const kxx = invM + ray * ray * a.invI + rby * rby * b.invI;
        const kxy = -rax * ray * a.invI - rbx * rby * b.invI;
        const kyy = invM + rax * rax * a.invI + rbx * rbx * b.invI;
        const det = kxx * kyy - kxy * kxy;
        if (Math.abs(det) <= 1e-12) continue;
        const bx = -((vbx - vax) + (con.stiffness / h) * dx);
        const by = -((vby - vay) + (con.stiffness / h) * dy);
        const jx = (kyy * bx - kxy * by) / det;
        const jy = (kxx * by - kxy * bx) / det;
        if (Math.hypot(jx, jy) > 1e-7) { wakeBody(a); wakeBody(b); }
        a.vx -= jx * a.invMass; a.vy -= jy * a.invMass; a.omega -= (rax * jy - ray * jx) * a.invI;
        b.vx += jx * b.invMass; b.vy += jy * b.invMass; b.omega += (rbx * jy - rby * jx) * b.invI;
        continue;
      }

      const dist = Math.hypot(dx, dy);
      if (dist < 1e-8) continue;
      const nx = dx / dist, ny = dy / dist;
      const relV = (vbx - vax) * nx + (vby - vay) * ny;
      const raCn = rax * ny - ray * nx;
      const rbCn = rbx * ny - rby * nx;
      const denom = a.invMass + b.invMass + raCn * raCn * a.invI + rbCn * rbCn * b.invI;
      if (denom <= 1e-12) continue;
      const err = dist - con.restLen;
      const bias = (err * con.stiffness) / h;
      const imp = -(relV + bias) / denom;
      if (Math.abs(imp) > 1e-7) { wakeBody(a); wakeBody(b); }
      a.vx -= imp * nx * a.invMass; a.vy -= imp * ny * a.invMass; a.omega -= raCn * imp * a.invI;
      b.vx += imp * nx * b.invMass; b.vy += imp * ny * b.invMass; b.omega += rbCn * imp * b.invI;
    }
  }

  // 4. Integrate positions & positional Baumgarte correction + Jolt-style sleeping
  for (let i = 0; i < n; i++) {
    const b = bodies[i];
    if (b.isStatic || b.sleeping) continue;
    b.x += b.vx * h;
    b.y += b.vy * h;
    b.angle += b.omega * h;
  }

  for (let m = 0; m < manifolds.length; m++) {
    const c = manifolds[m];
    const corr = Math.max(0, c.depth - world.slop) * world.baumgarte / (c.a.invMass + c.b.invMass || 1) / c.count;
    if (corr > 0) {
      c.a.x -= corr * c.a.invMass * c.normal[0];
      c.a.y -= corr * c.a.invMass * c.normal[1];
      c.b.x += corr * c.b.invMass * c.normal[0];
      c.b.y += corr * c.b.invMass * c.normal[1];
    }
  }

  for (let i = 0; i < n; i++) {
    const b = bodies[i];
    if (b.isStatic || b.sleeping) continue;
    if (Math.hypot(b.vx, b.vy) < world.sleepLinVel && Math.abs(b.omega) < world.sleepAngVel) {
      b.sleepClock += h;
      if (b.sleepClock >= world.sleepTime) {
        b.vx = 0; b.vy = 0; b.omega = 0;
        b.sleeping = true;
      }
    } else {
      b.sleepClock = 0;
    }
  }

  world.contacts = manifolds.map(m => ({
    a: m.a.id,
    b: m.b.id,
    point: m.point,
    normal: m.normal,
    depth: m.depth,
    normalImpulse: m.normalImpulse,
    tangentImpulse: m.tangentImpulse,
  }));
  world.time += h;
  world.steps += 1;
  return world;
}

export function worldMomentum2D(world) {
  let px = 0, py = 0, L = 0;
  for (const b of world?.bodies || []) {
    if (b.isStatic) continue;
    px += b.mass * b.vx;
    py += b.mass * b.vy;
    L += b.inertia * b.omega + b.mass * (b.x * b.vy - b.y * b.vx);
  }
  return { px, py, L };
}

export function worldEnergy2D(world, ref = 0) {
  let ke = 0, pe = 0;
  const gx = world?.gravity?.[0] ?? 0;
  const gy = world?.gravity?.[1] ?? -9.81;
  const xRef = Array.isArray(ref) ? fin2d(ref[0], 0) : 0;
  const yRef = Array.isArray(ref) ? fin2d(ref[1], 0) : fin2d(ref, 0);
  for (const b of world?.bodies || []) {
    if (b.isStatic) continue;
    ke += 0.5 * b.mass * (b.vx * b.vx + b.vy * b.vy) + 0.5 * b.inertia * b.omega * b.omega;
    pe += b.mass * (-gx * (b.x - xRef) - gy * (b.y - yRef));
  }
  return { ke, pe, total: ke + pe };
}

const sim2dCheckpoints = new WeakMap();

function snapshotWorld2D(w) {
  return {
    time: w.time,
    steps: w.steps,
    contacts: (w.contacts || []).map(c => ({ ...c, point: [...c.point], normal: [...c.normal] })),
    bodies: w.bodies.map(b => ({
      x: b.x, y: b.y, vx: b.vx, vy: b.vy, angle: b.angle, omega: b.omega,
      sleeping: b.sleeping, sleepClock: b.sleepClock,
    })),
  };
}

function restoreWorld2D(w, snap) {
  w.time = snap.time;
  w.steps = snap.steps;
  w.contacts = (snap.contacts || []).map(c => ({ ...c, point: [...c.point], normal: [...c.normal] }));
  for (let i = 0; i < w.bodies.length; i++) {
    Object.assign(w.bodies[i], snap.bodies[i]);
  }
}

export function simulateWorld2D(buildFn, t = 0, {
  dt = 1 / 120,
  maxSteps = 2400,
  checkpointEvery = 30,
  cacheKey = null,
} = {}) {
  if (typeof buildFn !== 'function') throw new TypeError('simulateWorld2D: buildFn required');
  const h = Math.max(1e-5, fin2d(dt, 1 / 120));
  const targetSteps = Math.max(0, Math.min(maxSteps, Math.round(Math.max(0, Number(t) || 0) / h)));
  const world = buildFn();

  const fullKey = `${cacheKey || '_default'}@${h}`;
  let cache = sim2dCheckpoints.get(buildFn)?.get(fullKey);
  if (!cache) {
    let byKey = sim2dCheckpoints.get(buildFn);
    if (!byKey) { byKey = new Map(); sim2dCheckpoints.set(buildFn, byKey); }
    cache = new Map([[0, snapshotWorld2D(world)]]);
    byKey.set(fullKey, cache);
  }

  let bestStep = 0;
  for (const s of cache.keys()) {
    if (s <= targetSteps && s > bestStep) bestStep = s;
  }
  if (bestStep > 0 && cache.has(bestStep)) {
    restoreWorld2D(world, cache.get(bestStep));
  }
  const stride = Math.max(1, Math.floor(checkpointEvery));
  for (let s = bestStep + 1; s <= targetSteps; s++) {
    stepWorld2D(world, h);
    if (s % stride === 0 && !cache.has(s) && cache.size < 120) {
      cache.set(s, snapshotWorld2D(world));
    }
  }
  return world;
}

// ===========================================================================
// Stateless Periodic Wind Kinematics (exact parity with engine/shader_chunks.js WIND_GLSL)
// ===========================================================================

function norm3(v, fallback = [0, 1, 0]) {
  const x = Number(v?.[0]) || 0;
  const y = Number(v?.[1]) || 0;
  const z = Number(v?.[2]) || 0;
  const l = Math.hypot(x, y, z);
  return l > 1e-8 ? [x / l, y / l, z / l] : [...fallback];
}

function cross3(a, b) {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

function dot3(a, b) {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

export function windFrame(axis = [0, 1, 0], windDir = [1, 0, 0]) {
  const a = norm3(axis, [0, 1, 0]);
  const wx = Number(windDir?.[0]) || 0;
  const wy = Number(windDir?.[1]) || 0;
  const wz = Number(windDir?.[2]) || 0;
  const d = wx * a[0] + wy * a[1] + wz * a[2];
  let px = wx - d * a[0];
  let py = wy - d * a[1];
  let pz = wz - d * a[2];
  if (Math.hypot(px, py, pz) < 1e-5) {
    const fb = Math.abs(a[0]) < 0.8 ? [1, 0, 0] : [0, 0, 1];
    const df = dot3(fb, a);
    px = fb[0] - df * a[0];
    py = fb[1] - df * a[1];
    pz = fb[2] - df * a[2];
  }
  const t1 = norm3([px, py, pz], [1, 0, 0]);
  const t2 = norm3(cross3(a, t1), [0, 0, 1]);
  return { t1, t2, axis: a };
}

export function windSample(t = 0, { period = 5, strength = 0.6, seed = 0 } = {}) {
  const p = Math.max(0.05, Number(period) || 5);
  const s = Math.max(0, Math.min(2, Number(strength) || 0));
  const w = (Math.PI * 2 * (Number(t) || 0)) / (3 * p);
  const ph = (Number(seed) || 0) * 1.7320508;
  const along = s * (0.58
    + 0.24 * Math.sin(w + ph)
    + 0.13 * Math.cos(2 * w + 1.3 * ph)
    + 0.07 * Math.sin(3 * w - 0.7 * ph)
    + 0.04 * Math.cos(6 * w + 2.1 * ph));
  const twist = s * (0.45 * Math.sin(2 * w + 0.6 * ph) + 0.25 * Math.cos(3 * w + 1.9 * ph));
  const cross = s * (0.40 * Math.cos(w + 2.4 * ph) + 0.20 * Math.sin(4 * w - 0.4 * ph));
  return { along, twist, cross };
}

export function windVelocity(field = {}, worldPos = [0, 0, 0], t = 0) {
  const mean = field.mean || [2, 0, 0];
  const speed = Math.hypot(mean[0] || 0, mean[1] || 0, mean[2] || 0);
  const period = Number(field.period ?? 5);
  const wavelength = Number(field.wavelength ?? 12);
  if (speed <= 1e-8 || period <= 0 || wavelength <= 0) return [mean[0] || 0, mean[1] || 0, mean[2] || 0];
  const dir = [mean[0] / speed, mean[1] / speed, mean[2] / speed];
  const up = norm3(field.up || [0, 1, 0], [0, 1, 0]);
  const side = norm3(cross3(up, dir), [0, 0, 1]);
  const strength = clamp01(field.strength ?? 0.6);
  const eddy = clamp01(field.eddy ?? 0.4);
  const px = Number(worldPos[0]) || 0;
  const py = Number(worldPos[1]) || 0;
  const pz = Number(worldPos[2]) || 0;
  const travel = dot3([px, py, pz], dir) / wavelength - (Number(t) || 0) / period;
  const wPhase = Math.PI * 2 * travel;
  const gust = 1 + strength * (0.34 * Math.sin(wPhase) + 0.14 * Math.cos(2 * wPhase + 0.7));
  const crossMag = speed * eddy * (0.25 * Math.sin(wPhase + pz * 0.5) + 0.12 * Math.cos(wPhase * (2 / 3) + px * 0.35));
  const liftMag = speed * eddy * 0.16 * Math.sin(wPhase * (4 / 3) + py * 0.6);
  return [
    dir[0] * speed * gust + side[0] * crossMag + up[0] * liftMag,
    dir[1] * speed * gust + side[1] * crossMag + up[1] * liftMag,
    dir[2] * speed * gust + side[2] * crossMag + up[2] * liftMag,
  ];
}

function windBendVal(z, span, amp) {
  if (z <= 0) return 0;
  const sp = Math.max(1e-4, span);
  if (z <= sp) {
    const u = z / sp;
    return amp * 0.5 * u * u * (3 - u);
  }
  return amp * (1 + 1.5 * (z - sp) / sp);
}

function windBendDeriv(z, span, amp) {
  if (z <= 0) return 0;
  const sp = Math.max(1e-4, span);
  if (z <= sp) {
    const u = z / sp;
    return (amp / sp) * 1.5 * u * (2 - u);
  }
  return 1.5 * (amp / sp);
}

function windTwistVal(z, span, twistAmp) {
  if (z <= 0) return 0;
  const sp = Math.max(1e-4, span);
  if (z >= sp) return twistAmp;
  const u = z / sp;
  return twistAmp * u * u * (3 - 2 * u);
}

function windTwistDeriv(z, span, twistAmp) {
  if (z <= 0 || z >= span) return 0;
  const sp = Math.max(1e-4, span);
  const u = z / sp;
  return (twistAmp / sp) * 6 * u * (1 - u);
}

function toLocal(p, anchor, frame) {
  const dx = p[0] - anchor[0];
  const dy = p[1] - anchor[1];
  const dz = p[2] - anchor[2];
  return [
    frame.t1[0] * dx + frame.t1[1] * dy + frame.t1[2] * dz,
    frame.t2[0] * dx + frame.t2[1] * dy + frame.t2[2] * dz,
    frame.axis[0] * dx + frame.axis[1] * dy + frame.axis[2] * dz,
  ];
}

function fromLocal(q, anchor, frame, addAnchor = true) {
  const ox = addAnchor ? anchor[0] : 0;
  const oy = addAnchor ? anchor[1] : 0;
  const oz = addAnchor ? anchor[2] : 0;
  return [
    ox + frame.t1[0] * q[0] + frame.t2[0] * q[1] + frame.axis[0] * q[2],
    oy + frame.t1[1] * q[0] + frame.t2[1] * q[1] + frame.axis[1] * q[2],
    oz + frame.t1[2] * q[0] + frame.t2[2] * q[1] + frame.axis[2] * q[2],
  ];
}

export function windDeform(point, { anchor = [0, 0, 0], frame = windFrame(), span = 1, pose = [0, 0] } = {}) {
  const q = toLocal(point, anchor, frame);
  const theta = windTwistVal(q[2], span, pose[1] || 0);
  const c = Math.cos(theta);
  const s = Math.sin(theta);
  const rx = c * q[0] - s * q[1];
  const ry = s * q[0] + c * q[1];
  return fromLocal([rx + windBendVal(q[2], span, pose[0] || 0), ry, q[2]], anchor, frame, true);
}

export function windRestPoint(movedPoint, { anchor = [0, 0, 0], frame = windFrame(), span = 1, pose = [0, 0] } = {}) {
  const Q = toLocal(movedPoint, anchor, frame);
  const theta = windTwistVal(Q[2], span, pose[1] || 0);
  const c = Math.cos(theta);
  const s = Math.sin(theta);
  const ux = Q[0] - windBendVal(Q[2], span, pose[0] || 0);
  const uy = Q[1];
  return fromLocal([c * ux + s * uy, -s * ux + c * uy, Q[2]], anchor, frame, true);
}

export function windDeformNormal(point, normal, { anchor = [0, 0, 0], frame = windFrame(), span = 1, pose = [0, 0] } = {}) {
  const q = toLocal(point, anchor, frame);
  const nl = toLocal(normal, [0, 0, 0], frame);
  const theta = windTwistVal(q[2], span, pose[1] || 0);
  const dtheta = windTwistDeriv(q[2], span, pose[1] || 0);
  const dbend = windBendDeriv(q[2], span, pose[0] || 0);
  const c = Math.cos(theta);
  const s = Math.sin(theta);
  const ux = c * q[0] - s * q[1];
  const uy = s * q[0] + c * q[1];
  const a = -dtheta * uy + dbend;
  const b = dtheta * ux;
  const wx = c * nl[0] - s * nl[1];
  const wy = s * nl[0] + c * nl[1];
  const wz = nl[2] - (wx * a + wy * b);
  return norm3(fromLocal([wx, wy, wz], [0, 0, 0], frame, false), normal);
}

// ===========================================================================
// Spectral Colorimetry, Wave Optics & Radiative Transfer Solvers
// ===========================================================================

// Wyman-Sloan-Shirley (JCGT 2013) multi-lobe analytic CIE-1931 XYZ color matching functions.
export function cie1931XYZ(nm) {
  const w = Number(nm) || 550;
  const t1 = (w - 442.0) * (w < 442.0 ? 0.0624 : 0.0374);
  const t2 = (w - 599.8) * (w < 599.8 ? 0.0264 : 0.0323);
  const t3 = (w - 501.1) * (w < 501.1 ? 0.0490 : 0.0382);
  const X = Math.max(0, 0.362 * Math.exp(-0.5 * t1 * t1) + 1.056 * Math.exp(-0.5 * t2 * t2) - 0.065 * Math.exp(-0.5 * t3 * t3));
  const u1 = (w - 568.8) * (w < 568.8 ? 0.0213 : 0.0247);
  const u2 = (w - 530.9) * (w < 530.9 ? 0.0613 : 0.0322);
  const Y = Math.max(0, 0.821 * Math.exp(-0.5 * u1 * u1) + 0.286 * Math.exp(-0.5 * u2 * u2));
  const v1 = (w - 437.0) * (w < 437.0 ? 0.0845 : 0.0278);
  const v2 = (w - 459.0) * (w < 459.0 ? 0.0385 : 0.0725);
  const Z = Math.max(0, 1.217 * Math.exp(-0.5 * v1 * v1) + 0.681 * Math.exp(-0.5 * v2 * v2));
  return [X, Y, Z];
}

export function xyzToLinearSRGB([X = 0, Y = 0, Z = 0]) {
  return [
    Math.max(0, 3.2406 * X - 1.5372 * Y - 0.4986 * Z),
    Math.max(0, -0.9689 * X + 1.8758 * Y + 0.0415 * Z),
    Math.max(0, 0.0557 * X - 0.2040 * Y + 1.0570 * Z),
  ];
}

function linearToSRGB(c) {
  const v = clamp01(c);
  return v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055;
}

export function wavelengthToLinearSRGB(nm) {
  const raw = xyzToLinearSRGB(cie1931XYZ(nm));
  const mx = Math.max(raw[0], raw[1], raw[2]);
  return mx > 1e-8 ? [raw[0] / mx, raw[1] / mx, raw[2] / mx] : [0, 0, 0];
}

export function fresnelDielectric(cosI, n1 = 1, n2 = 1.5) {
  const c = clamp01(Math.abs(Number(cosI) || 0));
  const a = Math.max(1e-4, Number(n1) || 1);
  const b = Math.max(1e-4, Number(n2) || 1.5);
  const eta = a / b;
  const sin2T = eta * eta * Math.max(0, 1 - c * c);
  if (sin2T >= 1) {
    return { rs: 1, rp: 1, R: 1, T: 0, tir: true, cosT: 0 };
  }
  const cosT = Math.sqrt(1 - sin2T);
  const rs = (a * c - b * cosT) / Math.max(1e-9, a * c + b * cosT);
  const rp = (b * c - a * cosT) / Math.max(1e-9, b * c + a * cosT);
  const R = 0.5 * (rs * rs + rp * rp);
  return { rs, rp, R, T: 1 - R, tir: false, cosT };
}

function integrateSpectrum(bins, evalFn) {
  const n = Math.max(4, Math.round(bins || 16));
  const step = 300 / n;
  let r = 0, g = 0, b = 0;
  let nr = 0, ng = 0, nb = 0;
  for (let i = 0; i < n; i++) {
    const nm = 400 + (i + 0.5) * step;
    const val = evalFn(nm, step);
    const w = xyzToLinearSRGB(cie1931XYZ(nm));
    r += val * w[0]; g += val * w[1]; b += val * w[2];
    nr += w[0]; ng += w[1]; nb += w[2];
  }
  const linearRgb = [
    clamp01(nr > 1e-8 ? r / nr : 0),
    clamp01(ng > 1e-8 ? g / ng : 0),
    clamp01(nb > 1e-8 ? b / nb : 0),
  ];
  return {
    linearRgb,
    rgb: [linearToSRGB(linearRgb[0]), linearToSRGB(linearRgb[1]), linearToSRGB(linearRgb[2])],
  };
}

// Exact two-beam Airy reflectance with finite-bin sinc(delta_d / 2) coherence damping.
export function thinFilmReflectance({
  thicknessNm = 320,
  ior = 1.333,
  cosThetaI = 1,
  n0 = 1,
  nSub = 1,
  bins = 16,
} = {}) {
  const d = Math.max(0, Number(thicknessNm) || 0);
  const n1 = Math.max(1e-4, Number(ior) || 1.333);
  const na = Math.max(1e-4, Number(n0) || 1);
  const ns = Math.max(1e-4, Number(nSub) || 1);
  const f12 = fresnelDielectric(cosThetaI, na, n1);
  const f23 = fresnelDielectric(f12.cosT, n1, ns);
  const opdNm = 2 * n1 * d * f12.cosT;
  let cohAccum = 0;
  let meanR = 0;
  const nBins = Math.max(4, Math.round(bins || 16));
  const spec = integrateSpectrum(nBins, (nm, binNm) => {
    const delta = (Math.PI * 2 * opdNm) / nm;
    const dDelta = (Math.PI * 2 * opdNm * binNm) / (nm * nm);
    const coh = dDelta > 1e-4 ? Math.sin(0.5 * dDelta) / (0.5 * dDelta) : 1;
    const cosTerm = coh * Math.cos(delta);
    const rsNum = f12.rs * f12.rs + f23.rs * f23.rs + 2 * f12.rs * f23.rs * cosTerm;
    const rsDen = 1 + f12.rs * f12.rs * f23.rs * f23.rs + 2 * f12.rs * f23.rs * cosTerm;
    const rpNum = f12.rp * f12.rp + f23.rp * f23.rp + 2 * f12.rp * f23.rp * cosTerm;
    const rpDen = 1 + f12.rp * f12.rp * f23.rp * f23.rp + 2 * f12.rp * f23.rp * cosTerm;
    const R = 0.5 * (rsNum / Math.max(1e-8, rsDen) + rpNum / Math.max(1e-8, rpDen));
    cohAccum += coh;
    meanR += R;
    return clamp01(R);
  });
  return {
    ...spec,
    meanR: meanR / nBins,
    opdNm,
    coherence: cohAccum / nBins,
  };
}

// Laplace-Young septum sphere and Plateau 120-deg junction check for two touching soap bubbles.
export function soapBubbleSeptum({
  c1 = [-0.25, 0, 0],
  r1 = 0.62,
  c2 = [0.30, 0, 0],
  r2 = 0.44,
} = {}) {
  const R1 = Math.max(1e-4, Number(r1) || 0.62);
  const R2 = Math.max(1e-4, Number(r2) || 0.44);
  const plateauDistance = Math.sqrt(Math.max(0, R1 * R1 + R2 * R2 - R1 * R2));
  const dx = (c2[0] ?? 0) - (c1[0] ?? 0);
  const dy = (c2[1] ?? 0) - (c1[1] ?? 0);
  const dz = (c2[2] ?? 0) - (c1[2] ?? 0);
  const d = Math.hypot(dx, dy, dz);
  const dr = R2 - R1;
  const septumRadius = Math.abs(dr) < 1e-6 ? Infinity : (R1 * R2) / Math.abs(dr);
  const septumCenter = Math.abs(dr) < 1e-6
    ? [0.5 * ((c1[0] ?? 0) + (c2[0] ?? 0)), 0.5 * ((c1[1] ?? 0) + (c2[1] ?? 0)), 0.5 * ((c1[2] ?? 0) + (c2[2] ?? 0))]
    : [
      (R2 * (c1[0] ?? 0) - R1 * (c2[0] ?? 0)) / dr,
      (R2 * (c1[1] ?? 0) - R1 * (c2[1] ?? 0)) / dr,
      (R2 * (c1[2] ?? 0) - R1 * (c2[2] ?? 0)) / dr,
    ];
  let junctionAngleDeg = 180;
  if (d > Math.abs(R1 - R2) + 1e-6 && d < R1 + R2 - 1e-6) {
    const cosExt = Math.max(-1, Math.min(1, (R1 * R1 + R2 * R2 - d * d) / (2 * R1 * R2)));
    junctionAngleDeg = (Math.acos(-cosExt) * 180) / Math.PI;
  }
  return { plateauDistance, septumRadius, septumCenter, junctionAngleDeg };
}

export function diffractionGrating({
  pitchNm = 1600,
  order = 1,
  incidenceRad = 0,
  wavelengthNm = 550,
  slitFraction = 0.5,
} = {}) {
  const d = Math.max(1, Number(pitchNm) || 1600);
  const m = Math.round(Number(order) || 0);
  const lam = Math.max(1, Number(wavelengthNm) || 550);
  const sinI = Math.sin(Number(incidenceRad) || 0);
  const sinTheta = sinI + (m * lam) / d;
  const valid = Math.abs(sinTheta) <= 1;
  const thetaRad = valid ? Math.asin(sinTheta) : NaN;
  const beta = Math.PI * clamp01(slitFraction) * m;
  const sinc = Math.abs(beta) < 1e-5 ? 1 : Math.sin(beta) / beta;
  return { valid, sinTheta, thetaRad, intensity: valid ? sinc * sinc : 0 };
}

export function diffractionSpectrum({
  pitchNm = 1600,
  incidenceRad = 0,
  viewRad = 0.35,
  maxOrder = 3,
  slitFraction = 0.5,
} = {}) {
  const d = Math.max(1, Number(pitchNm) || 1600);
  const sinDiff = Math.sin(Number(viewRad) || 0) - Math.sin(Number(incidenceRad) || 0);
  const orders = [];
  let r = 0, g = 0, b = 0;
  const mMax = Math.max(1, Math.min(6, Math.round(maxOrder || 3)));
  for (let m = -mMax; m <= mMax; m++) {
    if (m === 0) continue;
    const nm = (d * sinDiff) / m;
    if (nm < 380 || nm > 740) continue;
    const beta = Math.PI * clamp01(slitFraction) * m;
    const sinc = Math.abs(beta) < 1e-5 ? 1 : Math.sin(beta) / beta;
    const intensity = sinc * sinc;
    const c = xyzToLinearSRGB(cie1931XYZ(nm));
    r += c[0] * intensity; g += c[1] * intensity; b += c[2] * intensity;
    orders.push({ order: m, wavelengthNm: nm, intensity });
  }
  const linearRgb = [clamp01(r), clamp01(g), clamp01(b)];
  return {
    linearRgb,
    rgb: [linearToSRGB(linearRgb[0]), linearToSRGB(linearRgb[1]), linearToSRGB(linearRgb[2])],
    orders,
  };
}

export function photoelasticStressColor({
  stressDiffPa = 8e6,
  thicknessM = 0.005,
  stressOpticCoeff = 5e-11,
  crossed = true,
  bins = 16,
} = {}) {
  const opdNm = Math.abs(Number(stressDiffPa) || 0) * Math.max(0, Number(thicknessM) || 0) * Math.max(0, Number(stressOpticCoeff) || 0) * 1e9;
  const spec = integrateSpectrum(bins, nm => {
    const phase = (Math.PI * opdNm) / nm;
    const s = Math.sin(phase);
    return crossed ? s * s : 1 - s * s;
  });
  return {
    ...spec,
    fringeOrder: opdNm / 550,
    retardanceAt550: opdNm / 550,
  };
}

export function birefringenceSplit({
  dir = [1, 0, 0],
  normal = [-1, 0, 0],
  opticAxis = [0, 0.70710678, 0.70710678],
  nO = 1.658,
  nE = 1.486,
} = {}) {
  let d = norm3(dir, [1, 0, 0]);
  let n = norm3(normal, [-1, 0, 0]);
  if (dot3(d, n) > 0) n = [-n[0], -n[1], -n[2]];
  const ax = norm3(opticAxis, [0, 0, 1]);
  const refractWith = eta => {
    const cosI = -dot3(d, n);
    const sin2T = eta * eta * Math.max(0, 1 - cosI * cosI);
    if (sin2T >= 1) return [d[0] + 2 * cosI * n[0], d[1] + 2 * cosI * n[1], d[2] + 2 * cosI * n[2]];
    const k = eta * cosI - Math.sqrt(1 - sin2T);
    return norm3([eta * d[0] + k * n[0], eta * d[1] + k * n[1], eta * d[2] + k * n[2]], d);
  };
  const dirO = refractWith(1 / Math.max(1e-4, nO));
  let nEffE = nO;
  let kE = refractWith(1 / Math.max(1e-4, nEffE));
  for (let it = 0; it < 4; it++) {
    const cosPhi = Math.max(-1, Math.min(1, dot3(kE, ax)));
    const sin2Phi = Math.max(0, 1 - cosPhi * cosPhi);
    nEffE = 1 / Math.sqrt((cosPhi * cosPhi) / (nO * nO) + sin2Phi / (nE * nE));
    kE = refractWith(1 / Math.max(1e-4, nEffE));
  }
  const kPar = dot3(kE, ax);
  const pVec = [
    (kE[0] - kPar * ax[0]) / (nO * nO) + (kPar * ax[0]) / (nE * nE),
    (kE[1] - kPar * ax[1]) / (nO * nO) + (kPar * ax[1]) / (nE * nE),
    (kE[2] - kPar * ax[2]) / (nO * nO) + (kPar * ax[2]) / (nE * nE),
  ];
  const dirE = norm3(pVec, kE);
  const walkoffRad = Math.acos(Math.max(-1, Math.min(1, dot3(dirO, dirE))));
  return { dirO, dirE, walkoffRad, nEffE };
}

// RK4 eikonal ray tracer for radial GRIN medium n^2(r) = n0^2 * max(0.01, 1 - g^2 * r^2) along +X.
export function traceGrinRay({
  origin = [0, 0.25, 0],
  dir = [1, 0, 0],
  n0 = 1.6,
  gradCoeff = 0.4,
  length = 4,
  steps = 120,
} = {}) {
  const N = Math.max(8, Math.round(steps || 120));
  const N0 = Math.max(1, Number(n0) || 1.6);
  const g = Math.max(0, Number(gradCoeff) || 0);
  const d0 = norm3(dir, [1, 0, 0]);
  const r0 = [origin[0] || 0, origin[1] || 0, origin[2] || 0];
  const nAt = (y, z) => N0 * Math.sqrt(Math.max(0.01, 1 - g * g * (y * y + z * z)));
  const nStart = nAt(r0[1], r0[2]);
  // Optical ray vector v = n * dr/ds, integrated over parameter sigma (ds = n * dsigma):
  // dr/dsigma = v,  dv/dsigma = grad(0.5 * n^2) = -N0^2 * g^2 * [0, y, z]
  let x = r0[0], y = r0[1], z = r0[2];
  let vx = nStart * d0[0], vy = nStart * d0[1], vz = nStart * d0[2];
  const k2 = N0 * N0 * g * g;
  const dSigma = Math.max(1e-4, (Number(length) || 4) / (N * Math.max(0.2, vx)));
  const points = [[x, y, z]];
  const derivState = (sy, sz, svx, svy, svz) => [svx, svy, svz, 0, -k2 * sy, -k2 * sz];
  for (let i = 0; i < N; i++) {
    const k1a = derivState(y, z, vx, vy, vz);
    const k2a = derivState(y + 0.5 * dSigma * k1a[1], z + 0.5 * dSigma * k1a[2], vx + 0.5 * dSigma * k1a[3], vy + 0.5 * dSigma * k1a[4], vz + 0.5 * dSigma * k1a[5]);
    const k3a = derivState(y + 0.5 * dSigma * k2a[1], z + 0.5 * dSigma * k2a[2], vx + 0.5 * dSigma * k2a[3], vy + 0.5 * dSigma * k2a[4], vz + 0.5 * dSigma * k2a[5]);
    const k4a = derivState(y + dSigma * k3a[1], z + dSigma * k3a[2], vx + dSigma * k3a[3], vy + dSigma * k3a[4], vz + dSigma * k3a[5]);
    x += (dSigma / 6) * (k1a[0] + 2 * k2a[0] + 2 * k3a[0] + k4a[0]);
    y += (dSigma / 6) * (k1a[1] + 2 * k2a[1] + 2 * k3a[1] + k4a[1]);
    z += (dSigma / 6) * (k1a[2] + 2 * k2a[2] + 2 * k3a[2] + k4a[2]);
    vx += (dSigma / 6) * (k1a[3] + 2 * k2a[3] + 2 * k3a[3] + k4a[3]);
    vy += (dSigma / 6) * (k1a[4] + 2 * k2a[4] + 2 * k3a[4] + k4a[4]);
    vz += (dSigma / 6) * (k1a[5] + 2 * k2a[5] + 2 * k3a[5] + k4a[5]);
    points.push([x, y, z]);
  }
  return {
    points,
    exitOrigin: [x, y, z],
    exitDir: norm3([vx, vy, vz], d0),
    pitchLength: g > 1e-6 ? (Math.PI * 2) / g : Infinity,
  };
}

// Generates a closed 2D meridian contour [[x, r], ...] suitable for cad_kit.js revolveSection({ axis: 'x' }).
export function fresnelLensProfile({
  focalLength = 1.5,
  radius = 0.9,
  ior = 1.5,
  zones = 6,
  baseThickness = 0.06,
} = {}) {
  const f = Math.max(0.25, Number(focalLength) || 1.5);
  const R = Math.max(0.1, Number(radius) || 0.9);
  const n = Math.max(1.05, Number(ior) || 1.5);
  const nz = Math.max(2, Math.round(zones || 6));
  const base = Math.max(0.015, Number(baseThickness) || 0.06);
  const sagAt = r => (r * r) / (2 * (n - 1) * f);
  const zoneRadii = [];
  const grooveDepths = [];
  // Walk CCW in (x, r): flat back face [-base, 0] -> [-base, R] -> grooved front face -> [0, 0]
  const profile = [[-base, 0], [-base, R]];
  for (let i = nz; i >= 1; i--) {
    const rOut = (i / nz) * R;
    const rIn = ((i - 1) / nz) * R;
    const depth = Math.max(0.012, sagAt(rOut) - sagAt(rIn));
    zoneRadii.unshift(rOut);
    grooveDepths.unshift(depth);
    profile.push([0, rOut]);
    profile.push([depth, rIn]);
  }
  const last = profile[profile.length - 1];
  if (Math.hypot(last[0], last[1]) > 1e-5) profile.push([0, 0]);
  return { profile, zoneRadii, grooveDepths };
}

export function beerLambert(sigmaT = 0.5, dist = 1) {
  return Math.exp(-Math.max(0, Number(sigmaT) || 0) * Math.max(0, Number(dist) || 0));
}

export function rayleighPhase(cosTheta = 0) {
  const c = Math.max(-1, Math.min(1, Number(cosTheta) || 0));
  return (3 / (16 * Math.PI)) * (1 + c * c);
}

export function henyeyGreensteinPhase(cosTheta = 0, g = 0.5) {
  const c = Math.max(-1, Math.min(1, Number(cosTheta) || 0));
  const gg = Math.max(-0.98, Math.min(0.98, Number(g) || 0));
  const g2 = gg * gg;
  return (1 - g2) / (4 * Math.PI * Math.pow(Math.max(1e-4, 1 + g2 - 2 * gg * c), 1.5));
}
