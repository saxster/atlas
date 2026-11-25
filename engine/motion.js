// Pure, stateless procedural motion, easing, closed-loop spring, and periodic noise helpers.
// Every function depends on time t (or phase u in [0, 1]) alone — no DOM, no Three.js, no frame-to-frame state —
// so model.js, world.js, checks.mjs, and out-of-order ?render seeks all compute identical values.

export const TAU = Math.PI * 2;
export const clamp01 = x => Math.min(Math.max(x, 0), 1);
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, u) => a + (b - a) * u;
export const fract = x => x - Math.floor(x);
export const mod = (x, m) => ((x % m) + m) % m;
export const smooth = (a, b, x) => { const u = clamp01((x - a) / (b - a)); return u * u * (3 - 2 * u); };
export const smoothstep = smooth;
export const ease = u => (u = clamp01(u), u < 0.5 ? 4 * u ** 3 : 1 - (-2 * u + 2) ** 3 / 2);

// Phase 0..1 of a cycle of `period` seconds. When `period` divides a tour or loop length, the cycle closes cleanly.
export const phase = (t, period = 1, offset = 0) => fract((t + offset) / period);

// Windowed progress 0..1 inside a [0, 1] phase: 0 before a, ramps 0 -> 1 over [a, b], holds 1 after b.
// Optional easing function `fn` (e.g. `ease` or `eases.outCubic`) shapes the 0..1 ramp.
export const win = (p, a, b, fn = null) => {
  const u = clamp01((p - a) / (b - a));
  return fn ? fn(u) : u;
};

// Periodic time warp: surges and slows inside `period` while keeping warpTime(t + period) = warpTime(t) + period.
// Clamps amplitude so |a * TAU / period| <= 0.9 and time never runs backwards.
export function warpTime(t, period = 12, amp = 0.15) {
  const maxAmp = (0.9 * period) / TAU;
  const a = clamp(amp, -maxAmp, maxAmp);
  return t + a * Math.sin((TAU * t) / period);
}

// Closed-loop underdamped spring from 0 to 1 (zeta: 0.2 bouncy to 1.0 critical), pinned to 0 at u <= 0
// and smoothly blended to 1 at u >= 1 so periodic cycles close with zero seam jump.
export function spring(u, zeta = 0.35, freq = 3.2) {
  if (u <= 0) return 0;
  if (u >= 1) return 1;
  const z = clamp(zeta, 0.01, 0.9999);
  const w = TAU * freq;
  const wd = w * Math.sqrt(Math.max(1e-6, 1 - z * z));
  const v = 1 - Math.exp(-z * w * u) * (Math.cos(wd * u) + ((z * w) / wd) * Math.sin(wd * u));
  return lerp(v, 1, smooth(0.85, 1, u));
}

// Decaying sinusoidal after-shake that reaches exactly 0 by tau = end.
export function settleShake(tau, freq = 6, decay = 0.25, end = 1) {
  if (tau <= 0 || tau >= end) return 0;
  return Math.exp(-tau / decay) * Math.sin(TAU * freq * tau) * (1 - smooth(end * 0.7, end, tau));
}

// Volume-preserving squash and stretch scale [sx, sy, sz] for a vertical scale sy.
export function squashStretch(sy, power = 0.75) {
  const s = Math.max(0.05, sy);
  const lat = 1 / Math.pow(s, power);
  return [lat, s, lat];
}

// Complete easing family on [0, 1] -> [0, 1] (with overshoot for Back/Elastic/Spring).
export const eases = {
  linear: u => clamp01(u),
  inSine: u => 1 - Math.cos((clamp01(u) * Math.PI) / 2),
  outSine: u => Math.sin((clamp01(u) * Math.PI) / 2),
  inOutSine: u => -(Math.cos(Math.PI * clamp01(u)) - 1) / 2,
  inQuad: u => { const k = clamp01(u); return k * k; },
  outQuad: u => { const k = clamp01(u); return 1 - (1 - k) * (1 - k); },
  inOutQuad: u => { const k = clamp01(u); return k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; },
  inCubic: u => { const k = clamp01(u); return k * k * k; },
  outCubic: u => { const k = clamp01(u); return 1 - Math.pow(1 - k, 3); },
  inOutCubic: ease,
  inQuart: u => { const k = clamp01(u); return k * k * k * k; },
  outQuart: u => { const k = clamp01(u); return 1 - Math.pow(1 - k, 4); },
  inOutQuart: u => { const k = clamp01(u); return k < 0.5 ? 8 * k * k * k * k : 1 - Math.pow(-2 * k + 2, 4) / 2; },
  inQuint: u => { const k = clamp01(u); return k * k * k * k * k; },
  outQuint: u => { const k = clamp01(u); return 1 - Math.pow(1 - k, 5); },
  inOutQuint: u => { const k = clamp01(u); return k < 0.5 ? 16 * k * k * k * k * k : 1 - Math.pow(-2 * k + 2, 5) / 2; },
  inExpo: u => { const k = clamp01(u); return k === 0 ? 0 : Math.pow(2, 10 * k - 10); },
  outExpo: u => { const k = clamp01(u); return k === 1 ? 1 : 1 - Math.pow(2, -10 * k); },
  inOutExpo: u => {
    const k = clamp01(u);
    return k === 0 ? 0 : k === 1 ? 1 : k < 0.5 ? Math.pow(2, 20 * k - 10) / 2 : (2 - Math.pow(2, -20 * k + 10)) / 2;
  },
  inCirc: u => { const k = clamp01(u); return 1 - Math.sqrt(1 - k * k); },
  outCirc: u => { const k = clamp01(u); return Math.sqrt(1 - Math.pow(k - 1, 2)); },
  inOutCirc: u => {
    const k = clamp01(u);
    return k < 0.5 ? (1 - Math.sqrt(1 - Math.pow(2 * k, 2))) / 2 : (Math.sqrt(1 - Math.pow(-2 * k + 2, 2)) + 1) / 2;
  },
  inBack: (u, s = 1.70158) => { const k = clamp01(u); return (s + 1) * k * k * k - s * k * k; },
  outBack: (u, s = 1.70158) => { const k = clamp01(u); return 1 + (s + 1) * Math.pow(k - 1, 3) + s * Math.pow(k - 1, 2); },
  inOutBack: (u, s = 1.70158 * 1.525) => {
    const k = clamp01(u);
    return k < 0.5
      ? (Math.pow(2 * k, 2) * ((s + 1) * 2 * k - s)) / 2
      : (Math.pow(2 * k - 2, 2) * ((s + 1) * (k * 2 - 2) + s) + 2) / 2;
  },
  outElastic: u => {
    const k = clamp01(u);
    return k === 0 ? 0 : k === 1 ? 1 : Math.pow(2, -10 * k) * Math.sin((k * 10 - 0.75) * (TAU / 3)) + 1;
  },
  outBounce: u => {
    let k = clamp01(u);
    const n1 = 7.5625, d1 = 2.75;
    if (k < 1 / d1) return n1 * k * k;
    if (k < 2 / d1) return n1 * (k -= 1.5 / d1) * k + 0.75;
    if (k < 2.5 / d1) return n1 * (k -= 2.25 / d1) * k + 0.9375;
    return n1 * (k -= 2.625 / d1) * k + 0.984375;
  },
  spring,
};

// Stateless deterministic hash and element randoms (never use Math.random or Date in a figure).
export const hash = n => fract(Math.sin(n * 127.1 + 311.7) * 43758.5453123);
export const rand = (i, salt = 0) => hash(i * 12.9898 + salt * 78.233 + 0.5);
export const rrange = (i, a, b, salt = 0) => lerp(a, b, rand(i, salt));

// Smooth multi-octave noise on a circle that repeats seamlessly every `period` seconds in [-1, 1].
export function loopNoise(t, seed = 0, period = 12, octaves = 2) {
  let v = 0, amp = 1, norm = 0;
  for (let o = 0; o < octaves; o++) {
    v += amp * Math.sin(TAU * (o + 1) * (t / period) + rand(seed + o, 1) * TAU);
    norm += amp;
    amp *= 0.5;
  }
  return norm > 0 ? v / norm : 0;
}

const DEG = Math.PI / 180;

// Signed/unsigned polygon area in the XZ plane. Accepts [[x, z], ...] or [x0, z0, x1, z1].
export function planArea(polyOrBox) {
  if (!Array.isArray(polyOrBox) || !polyOrBox.length) return 0;
  if (typeof polyOrBox[0] === 'number' && polyOrBox.length === 4) {
    return Math.abs((polyOrBox[2] - polyOrBox[0]) * (polyOrBox[3] - polyOrBox[1]));
  }
  let s = 0;
  const n = polyOrBox.length;
  for (let i = 0; i < n; i++) {
    const [x0, z0] = polyOrBox[i];
    const [x1, z1] = polyOrBox[(i + 1) % n];
    s += x0 * z1 - x1 * z0;
  }
  return 0.5 * Math.abs(s);
}

// Bounding box, room areas, and centroid of a declarative 2D plan specification.
export function planBounds(spec = {}) {
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  const includePt = (x, z) => {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (z < minZ) minZ = z;
    if (z > maxZ) maxZ = z;
  };
  const roomAreas = {};
  let totalArea = 0;

  for (const r of spec.rooms || []) {
    if (r.box) {
      const [x0, z0, x1, z1] = r.box;
      includePt(x0, z0); includePt(x1, z1);
      const a = planArea(r.box);
      if (r.key) roomAreas[r.key] = a;
      totalArea += a;
    } else if (r.poly) {
      for (const [x, z] of r.poly) includePt(x, z);
      const a = planArea(r.poly);
      if (r.key) roomAreas[r.key] = a;
      totalArea += a;
    }
  }
  for (const w of spec.walls || []) {
    const [x0, z0, x1, z1] = Array.isArray(w) ? w : [w.x0, w.z0, w.x1, w.z1];
    const th = (Array.isArray(w) ? w[4] : w.thickness) ?? spec.wallThickness ?? 0.2;
    includePt(Math.min(x0, x1) - th * 0.5, Math.min(z0, z1) - th * 0.5);
    includePt(Math.max(x0, x1) + th * 0.5, Math.max(z0, z1) + th * 0.5);
  }
  if (Array.isArray(spec.border) && spec.border.length >= 4) {
    includePt(spec.border[0], spec.border[1]);
    includePt(spec.border[2], spec.border[3]);
  }
  if (!Number.isFinite(minX)) { minX = -2; maxX = 2; minZ = -2; maxZ = 2; }
  const width = maxX - minX;
  const depth = maxZ - minZ;
  const cx = 0.5 * (minX + maxX);
  const cz = 0.5 * (minZ + maxZ);
  return { minX, maxX, minZ, maxZ, width, depth, center: [cx, 0, cz], roomAreas, totalArea };
}

// Computes a top-down telephoto camera pose so a 2D plan reads like a flat orthographic blueprint
// while remaining a single PerspectiveCamera that can smoothly dolly-zoom into 3D perspective.
export function planPose(boundsOrSpec, { fov = 3, el = 89.4, az = 0, aspect = 1.25, pad = 1.18, y = 0 } = {}) {
  const b = boundsOrSpec && typeof boundsOrSpec.width === 'number' ? boundsOrSpec : planBounds(boundsOrSpec);
  const tanHalf = Math.tan((fov * DEG) / 2);
  const frameHeight = Math.max(b.depth, b.width / Math.max(0.2, aspect)) * pad;
  const dist = frameHeight / (2 * tanHalf);
  const cx = b.center ? b.center[0] : (b.cx ?? 0);
  const cz = b.center ? b.center[2] : (b.cz ?? 0);
  return {
    target: [cx, y, cz],
    az,
    el,
    fov,
    dist,
    frameHeight,
  };
}

// Logarithmic FOV + logarithmic frame-height interpolation (the Casa Serra / Casa Larga dolly-zoom law).
// Keeps apparent subject size steady when transitioning between a 2-3 deg telephoto blueprint and a 20-55 deg perspective view.
export function logFovLerp(camA, camB, t, pullBack = 1) {
  const u = clamp01(t);
  const fovA = camA.fov ?? 18;
  const fovB = camB.fov ?? 18;
  const tanA = Math.tan((fovA * DEG) / 2);
  const tanB = Math.tan((fovB * DEG) / 2);
  const frameA = 2 * Math.max(0.01, camA.dist) * tanA;
  const frameB = 2 * Math.max(0.01, camB.dist) * tanB;

  const tanU = Math.exp(lerp(Math.log(tanA), Math.log(tanB), u));
  const frameU = Math.exp(lerp(Math.log(frameA), Math.log(frameB), u));
  const fov = (2 * Math.atan(tanU)) / DEG;
  const dist = (frameU / (2 * tanU)) * pullBack;

  const dAz = ((((camB.az - camA.az) % 360) + 540) % 360) - 180;
  const target = [
    lerp(camA.target[0], camB.target[0], u),
    lerp(camA.target[1], camB.target[1], u),
    lerp(camA.target[2], camB.target[2], u),
  ];
  const az = camA.az + dAz * u;
  const el = lerp(camA.el, camB.el, u);
  const near = Math.max(0.08, dist > 40 ? dist * 0.18 : 0.1);
  const far = Math.max(300, dist * 2.4 + 120);
  return { target, az, el, fov, dist, frameHeight: frameU, near, far };
}

// Fritsch-Carlson monotone cubic Hermite 1D interpolator over sorted (ts, ys).
// Zeroes tangents at local extrema/plateaus so camera and parameter tracks never overshoot.
function monotoneSpline1D(ts, ys) {
  const n = ts.length;
  if (n === 0) return () => 0;
  if (n === 1) return () => ys[0];
  const dx = new Array(n - 1);
  const dy = new Array(n - 1);
  const sec = new Array(n - 1);
  for (let i = 0; i < n - 1; i++) {
    dx[i] = Math.max(1e-9, ts[i + 1] - ts[i]);
    dy[i] = ys[i + 1] - ys[i];
    sec[i] = dy[i] / dx[i];
  }
  const m = new Array(n).fill(0);
  m[0] = sec[0];
  m[n - 1] = sec[n - 2];
  for (let i = 1; i < n - 1; i++) {
    if (sec[i - 1] * sec[i] <= 0) m[i] = 0;
    else m[i] = 0.5 * (sec[i - 1] + sec[i]);
  }
  for (let i = 0; i < n - 1; i++) {
    if (Math.abs(sec[i]) < 1e-12) {
      m[i] = 0;
      m[i + 1] = 0;
    } else {
      const a = m[i] / sec[i];
      const b = m[i + 1] / sec[i];
      const h = Math.hypot(a, b);
      if (h > 3) {
        const tau = 3 / h;
        m[i] = tau * a * sec[i];
        m[i + 1] = tau * b * sec[i];
      }
    }
  }
  return t => {
    if (t <= ts[0]) return ys[0];
    if (t >= ts[n - 1]) return ys[n - 1];
    let lo = 0, hi = n - 2;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (t < ts[mid]) hi = mid - 1;
      else if (t > ts[mid + 1]) lo = mid + 1;
      else { lo = mid; break; }
    }
    const i = lo;
    const h = dx[i];
    const s = (t - ts[i]) / h;
    const s2 = s * s, s3 = s2 * s;
    const h00 = 2 * s3 - 3 * s2 + 1;
    const h10 = s3 - 2 * s2 + s;
    const h01 = -2 * s3 + 3 * s2;
    const h11 = s3 - s2;
    return h00 * ys[i] + h10 * h * m[i] + h01 * ys[i + 1] + h11 * h * m[i + 1];
  };
}

// Multi-keyframe Fritsch-Carlson monotone cubic spline rig (adapted from Casa Larga rig.js `glide`).
// Accepts keyframes `[{ t, target?, az?, el?, fov?, dist?, ...scalarProps }, ...]` and returns `t => pose`.
// Automatically unwraps `az` shortest-way and interpolates `(fov, dist)` in logarithmic telephoto space.
export function glide(keyframes = []) {
  const keys = [...keyframes].sort((a, b) => a.t - b.t);
  if (!keys.length) return () => ({});
  const ts = keys.map(k => k.t);
  const propNames = [...new Set(keys.flatMap(k => Object.keys(k)))].filter(k => k !== 't');

  // Unwrap azimuth angles so transitions take the shortest arc
  const unwrappedAz = [];
  if (propNames.includes('az')) {
    let cur = keys[0].az ?? 0;
    unwrappedAz.push(cur);
    for (let i = 1; i < keys.length; i++) {
      const raw = keys[i].az ?? cur;
      const d = ((((raw - cur) % 360) + 540) % 360) - 180;
      cur += d;
      unwrappedAz.push(cur);
    }
  }

  // Logarithmic fov/dist channels when both fov and dist are present
  const hasFovDist = propNames.includes('fov') && propNames.includes('dist');
  let logTanTrack = null, logFrameTrack = null;
  if (hasFovDist) {
    const logTans = keys.map(k => Math.log(Math.tan(((k.fov ?? 18) * DEG) / 2)));
    const logFrames = keys.map((k, i) => Math.log(2 * Math.max(0.01, k.dist ?? 10) * Math.exp(logTans[i])));
    logTanTrack = monotoneSpline1D(ts, logTans);
    logFrameTrack = monotoneSpline1D(ts, logFrames);
  }

  const tracks = {};
  for (const name of propNames) {
    if (hasFovDist && (name === 'fov' || name === 'dist')) continue;
    if (name === 'az') {
      tracks.az = monotoneSpline1D(ts, unwrappedAz);
      continue;
    }
    const sample = keys.find(k => k[name] !== undefined)?.[name];
    if (Array.isArray(sample)) {
      const dim = sample.length;
      const compTracks = Array.from({ length: dim }, (_, d) =>
        monotoneSpline1D(ts, keys.map(k => (k[name] ?? sample)[d])),
      );
      tracks[name] = t => compTracks.map(fn => fn(t));
    } else if (typeof sample === 'number') {
      tracks[name] = monotoneSpline1D(ts, keys.map(k => k[name] ?? sample));
    }
  }

  return t => {
    const out = { t };
    for (const [name, fn] of Object.entries(tracks)) out[name] = fn(t);
    if (hasFovDist) {
      const tanU = Math.exp(logTanTrack(t));
      const frameU = Math.exp(logFrameTrack(t));
      out.fov = (2 * Math.atan(tanU)) / DEG;
      out.dist = frameU / (2 * tanU);
    }
    return out;
  };
}

// ---------------------------------------------------------------------------
// Motion Prompt choreography & 3D cinematography primitives
// Ported from Motion Prompt (#002, #027-#034, #121-#128, #169) · MIT License (c) 2026 Shohei Ohtaki
// https://showheyohtaki.github.io/motion-prompt/
// Adapted for @saxster/atlas pure stateless u in [0, 1] / time t and 3D { target, az, el, fov, dist } poses.
// ---------------------------------------------------------------------------

// Arbitrary CSS cubic-bezier(x1, y1, x2, y2) solver via 40-step bisection.
// Pinned to exact 0 at u <= 0 and exact 1 at u >= 1 so bisection residuals (~1e-12) never fire early.
export function cubicBezier(x1, y1, x2, y2) {
  const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
  const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
  const sampleX = t => ((ax * t + bx) * t + cx) * t;
  const sampleY = t => ((ay * t + by) * t + cy) * t;
  return u => {
    if (u <= 0) return 0;
    if (u >= 1) return 1;
    let lo = 0, hi = 1, t = u;
    for (let i = 0; i < 40; i++) {
      if (sampleX(t) < u) lo = t;
      else hi = t;
      t = 0.5 * (lo + hi);
    }
    return sampleY(t);
  };
}
export const bez = cubicBezier;

// Emil Kowalski / Apple UI custom cubic-bezier curves (registered on `eases` for uniform lookup).
eases.uiOut = cubicBezier(0.23, 1, 0.32, 1);
eases.uiInOut = cubicBezier(0.77, 0, 0.175, 1);
eases.drawer = cubicBezier(0.32, 0.72, 0, 1);

// Apple WWDC (Designing Fluid Interfaces) progressive boundary resistance:
// returns a signed displacement strictly bounded by `dimension`, with initial slope `constant` at overshoot = 0.
export function rubberband(overshoot, dimension, constant = 0.55) {
  const d = Math.abs(dimension);
  if (!overshoot || d <= 0 || constant <= 0) return 0;
  const x = Math.abs(overshoot);
  return Math.sign(overshoot) * ((x * d * constant) / (d + constant * x));
}

// Apple WWDC exponential-decay momentum projection: projects where a gesture with `velocity` (units/s)
// comes to rest at `decelerationRate` (0.998 normal scroll feel, 0.99 snappier).
export function projectMomentum(velocity, decelerationRate = 0.998) {
  if (!velocity) return 0;
  const d = clamp(decelerationRate, 0.5, 0.9999);
  return ((velocity / 1000) * d) / (1 - d);
}

// #002 Stagger: maps overall progress u in [0, 1] to item `index` of `count` items.
// `overlap` in [0, 0.95] controls how much adjacent items overlap in time (0 = sequential, 0.5 = half-overlap).
// Guaranteed 0 at u <= 0 and 1 at u >= 1 for every item.
export function stagger(u, index, count, overlap = 0.5, fn = ease) {
  const n = Math.max(1, count | 0);
  const i = clamp(index | 0, 0, n - 1);
  if (u <= 0) return 0;
  if (u >= 1) return 1;
  if (n === 1) return fn ? fn(clamp01(u)) : clamp01(u);
  const ov = clamp(overlap, 0, 0.95);
  const step = (1 - ov) / (n - 1 + (1 - ov));
  const dur = 1 - step * (n - 1);
  const t0 = i * step;
  const local = clamp01((u - t0) / Math.max(1e-9, dur));
  return fn ? fn(local) : local;
}

// Enter -> Hold -> Exit envelope over u in [0, 1]: ramps 0 -> 1 over [0, inEnd], holds 1 on [inEnd, outStart],
// and ramps 1 -> 0 over [outStart, 1]. Pinned to 0 at u <= 0 and u >= 1.
export function dwell(u, inEnd = 0.25, outStart = 0.75, fnIn = eases.outCubic, fnOut = eases.inCubic) {
  if (u <= 0 || u >= 1) return 0;
  const a = clamp(inEnd, 1e-6, 0.999);
  const b = clamp(outStart, a, 0.9999);
  if (u < a) return win(u, 0, a, fnIn);
  if (u <= b) return 1;
  return 1 - win(u, b, 1, fnOut);
}

// #127 Ping-pong loop: symmetric 0 -> 1 -> 0 out-and-back excursion over u in [0, 1] with optional peak hold.
export function pingPong(u, hold = 0, fn = ease) {
  const h = clamp(hold, 0, 0.9);
  const half = 0.5 * (1 - h);
  return dwell(u, half, half + h, fn, fn);
}

// #121 Anticipation: pulls back to -pullback over [0, split] to wind up, then launches to 1 over [split, 1]
// with slight overshoot. Pinned to 0 at u <= 0 and 1 at u >= 1.
export function anticipate(u, pullback = 0.14, split = 0.28, overshoot = 1.1) {
  if (u <= 0) return 0;
  if (u >= 1) return 1;
  const s = clamp(split, 0.05, 0.85);
  if (u < s) {
    const w = u / s;
    // Smooth wind-up curve that reaches -pullback at u = s with zero velocity
    return -pullback * Math.sin(w * (Math.PI / 2)) ** 2;
  }
  const launchU = (u - s) / (1 - s);
  return lerp(-pullback, 1, eases.outBack(launchU, overshoot));
}

// #122 Follow-through: secondary-motion whip/lag offset for an appendage, label, or indicator that trails behind
// a primary move stopping at `stopAt` in (0, 1), then rings with damped harmonic oscillation and settles to 0 at u = 1.
export function followThrough(u, stopAt = 0.55, amp = 0.22, freq = 3.5, decay = 5.0) {
  if (u <= 0 || u >= 1) return 0;
  const s = clamp(stopAt, 0.1, 0.9);
  if (u < s) {
    const p = u / s;
    return -amp * Math.sin(p * Math.PI * 0.5);
  }
  const tau = (u - s) / (1 - s);
  const env = Math.exp(-decay * tau) * (1 - smooth(0.75, 1, tau));
  return -amp * env * Math.cos(TAU * freq * tau);
}

// #125 Pulse: N-beat heartbeat/throb excursion in [0, 1] that starts and ends at 0.
export function pulseBeat(u, beats = 2, sharpness = 4) {
  if (u <= 0 || u >= 1) return 0;
  const b = Math.max(1, beats | 0);
  const s = Math.pow(Math.max(0, Math.sin(u * b * Math.PI)), sharpness);
  const env = Math.sin(u * Math.PI);
  return s * env;
}

// #128 Stop-motion style: quantizes u in [0, 1] into `steps` discrete holds while pinning 0 at u <= 0 and 1 at u >= 1.
export function posterizeTime(u, steps = 8) {
  if (u <= 0) return 0;
  if (u >= 1) return 1;
  const n = Math.max(2, steps | 0);
  return Math.floor(u * n) / n;
}

// #027 Dolly in / out: moves camera distance along the view ray from pose.dist to pose.dist * factor while keeping FOV fixed.
export function camDolly(pose, u, factor = 0.6, fn = ease) {
  const k = fn ? fn(clamp01(u)) : clamp01(u);
  const d0 = pose.dist ?? 10;
  return { ...pose, dist: lerp(d0, d0 * factor, k) };
}

// #028 Optical zoom: scales focal length (via tan(fov/2) * factor) while keeping camera distance fixed.
export function camZoom(pose, u, factor = 0.5, fn = ease) {
  const k = fn ? fn(clamp01(u)) : clamp01(u);
  const fov0 = pose.fov ?? 18;
  const tan0 = Math.tan((fov0 * DEG) / 2);
  const tan1 = tan0 * Math.max(0.02, factor);
  const fov = (2 * Math.atan(lerp(tan0, tan1, k))) / DEG;
  return { ...pose, fov };
}

// #030 Orbit (Arc shot): sweeps azimuth by dAz degrees and elevation by dEl degrees around pose.target.
export function camOrbit(pose, u, dAz = 45, dEl = 0, fn = ease) {
  const k = fn ? fn(clamp01(u)) : clamp01(u);
  return {
    ...pose,
    az: (pose.az ?? 0) + dAz * k,
    el: (pose.el ?? 20) + dEl * k,
  };
}

// #031 Crane up & #169 Pedestal: shifts target vertical height by dY while tilting elevation by dEl (dEl = 0 is pure pedestal).
export function camCrane(pose, u, { dY = 1.5, dEl = 16, dDist = 0 } = {}, fn = ease) {
  const k = fn ? fn(clamp01(u)) : clamp01(u);
  const tgt = pose.target || [0, 0, 0];
  return {
    ...pose,
    target: [tgt[0], tgt[1] + dY * k, tgt[2]],
    el: (pose.el ?? 18) + dEl * k,
    dist: (pose.dist ?? 10) + dDist * k,
  };
}

// #032 Dolly zoom (Vertigo): changes FOV to targetFov while counter-scaling distance in log space so the subject stays the same size.
export function camDollyZoom(pose, u, targetFov = 42, fn = ease) {
  const k = fn ? fn(clamp01(u)) : clamp01(u);
  const fov0 = pose.fov ?? 18;
  const dist0 = pose.dist ?? 10;
  const tan0 = Math.tan((fov0 * DEG) / 2);
  const tan1 = Math.tan(( clamp(targetFov, 1, 120) * DEG) / 2);
  const endPose = { ...pose, fov: targetFov, dist: (dist0 * tan0) / tan1 };
  return logFovLerp(pose, endPose, k);
}

// #034 Handheld / #173 Steadicam: adds exact-period seamless loopNoise sway to a camera pose.
export function camHandheld(pose, t, { ampAz = 0.45, ampEl = 0.3, ampY = 0.02, period = 12, seed = 1, octaves = 2 } = {}) {
  const tgt = pose.target || [0, 0, 0];
  const nAz = loopNoise(t, seed, period, octaves);
  const nEl = loopNoise(t, seed + 17, period, octaves);
  const nY = loopNoise(t, seed + 37, period, octaves);
  return {
    ...pose,
    target: [tgt[0], tgt[1] + ampY * nY, tgt[2]],
    az: (pose.az ?? 0) + ampAz * nAz,
    el: (pose.el ?? 18) + ampEl * nEl,
  };
}

// Settled Flow: runs `cycles` finite ambient pass(es) of length `period`, then permanently
// settles at `clamp01(settleAt)` so ambient diagrams do not loop forever. Pure function of `t`.
export function settledFlowPhase(t, period = 4, { cycles = 1, settleAt = 1 } = {}) {
  const p = Math.max(1e-6, Number(period) || 4);
  const c = Math.max(1, Math.floor(Number(cycles) || 1));
  if (!(t > 0)) return 0;
  if (t >= c * p) return clamp01(settleAt);
  return fract(t / p);
}

export const MOTION_FEELS = Object.freeze(['spring', 'smooth', 'instant']);

export const SPRING_PRESETS = Object.freeze({
  snappy: Object.freeze({
    duration: 0.24,
    bounce: 0.0,
    zeta: 1.0,
    cssEase: 'cubic-bezier(0.23, 1, 0.32, 1)',
    durationMs: 240,
  }),
  smooth: Object.freeze({
    duration: 0.26,
    bounce: 0.0,
    zeta: 1.0,
    cssEase: 'cubic-bezier(0.2, 0, 0, 1)',
    durationMs: 260,
  }),
  gentle: Object.freeze({
    duration: 0.42,
    bounce: 0.08,
    zeta: 0.92,
    cssEase: 'cubic-bezier(0.22, 1, 0.36, 1)',
    durationMs: 420,
  }),
  bouncy: Object.freeze({
    duration: 0.36,
    bounce: 0.24,
    zeta: 0.76,
    cssEase: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
    durationMs: 360,
  }),
  immediate: Object.freeze({
    duration: 0.0,
    bounce: 0.0,
    zeta: 1.0,
    cssEase: 'linear',
    durationMs: 0,
  }),
});

function springUnitStep(t, omega0, zeta) {
  if (Math.abs(zeta - 1) < 1e-4) {
    const x = omega0 * t;
    return 1 - Math.exp(-x) * (1 + x);
  }
  if (zeta < 1) {
    const wd = omega0 * Math.sqrt(1 - zeta * zeta);
    const env = Math.exp(-zeta * omega0 * t);
    return 1 - env * (Math.cos(wd * t) + ((zeta * omega0) / wd) * Math.sin(wd * t));
  }
  const wh = omega0 * Math.sqrt(zeta * zeta - 1);
  const env = Math.exp(-zeta * omega0 * t);
  return 1 - env * (Math.cosh(wh * t) + ((zeta * omega0) / wh) * Math.sinh(wh * t));
}

export function springFromDurationBounce(u, duration = 0.24, bounce = 0) {
  const numU = Number(u);
  const dur = Number(duration);
  if (!(numU > 0)) return 0;
  if (numU >= 1 || !(dur > 0)) return 1;
  const b = Math.max(-0.99, Math.min(0.99, Number(bounce) || 0));
  const zeta = b >= 0 ? Math.max(0.02, 1 - b) : 1 / (1 + b);
  const omega0 = (2 * Math.PI) / dur;
  const raw = springUnitStep(numU * dur, omega0, zeta);
  const end = springUnitStep(dur, omega0, zeta);
  return raw + (1 - end) * Math.pow(numU, 4);
}

export const MOTION_PRESETS = Object.freeze({
  spring: Object.freeze({
    label: 'Spring',
    durationScale: 1,
    cssEase: 'cubic-bezier(0.23, 1, 0.32, 1)',
    bouncyEase: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
    fastDurationMs: 140,
    durationMs: 240,
    panelDurationMs: 320,
  }),
  smooth: Object.freeze({
    label: 'Smooth',
    durationScale: 0.85,
    cssEase: 'cubic-bezier(0.2, 0, 0, 1)',
    bouncyEase: 'cubic-bezier(0.2, 0, 0, 1)',
    fastDurationMs: 120,
    durationMs: 220,
    panelDurationMs: 280,
  }),
  instant: Object.freeze({
    label: 'Instant',
    durationScale: 0,
    cssEase: 'linear',
    bouncyEase: 'linear',
    fastDurationMs: 0,
    durationMs: 0,
    panelDurationMs: 0,
  }),
});

export function normalizeMotionFeel(feel = 'spring') {
  const k = String(feel || '').trim().toLowerCase();
  return MOTION_FEELS.includes(k) ? k : 'spring';
}

export function applyMotionFeel(el, feel = 'spring') {
  const resolved = normalizeMotionFeel(feel);
  const preset = MOTION_PRESETS[resolved];
  if (el?.dataset) el.dataset.motion = resolved;
  if (el?.style?.setProperty) {
    el.style.setProperty('--atlas-ease', preset.cssEase);
    el.style.setProperty('--atlas-ease-bouncy', preset.bouncyEase || preset.cssEase);
    el.style.setProperty('--atlas-dur-fast', `${preset.fastDurationMs}ms`);
    el.style.setProperty('--atlas-dur', `${preset.durationMs}ms`);
    el.style.setProperty('--atlas-dur-ui', `${preset.durationMs}ms`);
    el.style.setProperty('--atlas-dur-panel', `${preset.panelDurationMs}ms`);
  }
  return { feel: resolved, ...preset };
}

const GOVERNOR_PRIORITY = Object.freeze({
  ambient: 10,
  hover: 20,
  step: 30,
  tour: 40,
  scrub: 50,
  still: 100,
  hidden: 100,
  reduced: 100,
});

// Single-Owner Motion Governor: tokenized priority-lease arbiter so ambient loops, hover previews,
// step/tour playback, scrubbing, Still mode, reduced-motion, and motion feel never race or leave stale callbacks.
export function createMotionGovernor({ reduced = false, still = false, hidden = false, feel = 'spring' } = {}) {
  let isReduced = !!reduced;
  let isStill = !!still;
  let isHidden = !!hidden;
  let motionFeel = normalizeMotionFeel(feel);
  let nextToken = 1;
  let activeOwner = null;
  let activeKind = null;
  let activeToken = 0;

  const mode = () => (isReduced ? 'reduced' : isHidden ? 'hidden' : isStill ? 'still' : 'live');
  const blocked = () => isReduced || isStill || isHidden;

  function clearActive() {
    activeOwner = null;
    activeKind = null;
    activeToken = ++nextToken;
  }

  return {
    acquire(owner, kind = 'step') {
      const name = String(owner || '').trim();
      if (!name || blocked()) {
        return { granted: false, token: 0, activeOwner, activeKind };
      }
      const prio = GOVERNOR_PRIORITY[kind] ?? GOVERNOR_PRIORITY.step;
      const curPrio = activeKind ? (GOVERNOR_PRIORITY[activeKind] ?? 0) : 0;
      if (activeOwner && activeOwner !== name && prio < curPrio) {
        return { granted: false, token: 0, activeOwner, activeKind };
      }
      activeOwner = name;
      activeKind = kind;
      activeToken = ++nextToken;
      return { granted: true, token: activeToken, activeOwner, activeKind };
    },
    release(token) {
      if (!token || token !== activeToken || !activeOwner) return false;
      clearActive();
      return true;
    },
    setStill(flag) {
      isStill = !!flag;
      if (isStill) clearActive();
      return this.state();
    },
    setHidden(flag) {
      isHidden = !!flag;
      if (isHidden) clearActive();
      return this.state();
    },
    setReduced(flag) {
      isReduced = !!flag;
      if (isReduced) clearActive();
      return this.state();
    },
    setFeel(nextFeel) {
      motionFeel = normalizeMotionFeel(nextFeel);
      return this.state();
    },
    transition(u, { zeta = 0.35, freq = 3.2 } = {}) {
      const t = clamp01(u);
      if (isReduced || motionFeel === 'instant') return t <= 0 ? 0 : 1;
      if (motionFeel === 'smooth') return eases.outCubic(t);
      return spring(t, zeta, freq);
    },
    state() {
      const effectiveFeel = isReduced ? 'instant' : motionFeel;
      return {
        mode: mode(),
        activeOwner,
        activeKind,
        token: activeToken,
        feel: motionFeel,
        effectiveFeel,
        durationScale: MOTION_PRESETS[effectiveFeel].durationScale,
      };
    },
  };
}

// Shared Anchor Handoff: computes deterministic `stay / enter / leave` continuity sets and the
// primary surviving anchor element across consecutive step or page transitions.
export function sharedAnchorDelta(prevIds = [], nextIds = []) {
  const norm = (list, label) => {
    if (!Array.isArray(list)) throw new Error(`sharedAnchorDelta: ${label} must be an array`);
    const seen = new Set();
    const out = [];
    for (const raw of list) {
      const id = typeof raw === 'string' ? raw.trim() : '';
      if (!id) throw new Error(`sharedAnchorDelta: empty or non-string ID in ${label}`);
      if (seen.has(id)) throw new Error(`sharedAnchorDelta: duplicate ID "${id}" in ${label}`);
      seen.add(id);
      out.push(id);
    }
    return { list: out, set: seen };
  };
  const prev = norm(prevIds, 'prevIds');
  const next = norm(nextIds, 'nextIds');
  const stay = prev.list.filter(id => next.set.has(id));
  const enter = next.list.filter(id => !prev.set.has(id));
  const leave = prev.list.filter(id => !next.set.has(id));
  const anchor = stay[0] ?? null;
  return {
    stay,
    enter,
    leave,
    anchor,
    status: anchor ? 'anchored' : 'no-anchor',
    counts: { stay: stay.length, enter: enter.length, leave: leave.length },
    summary: `=${stay.length} +${enter.length} −${leave.length}`,
  };
}

// 7-segment jerk-limited S-curve indexing motion (symmetric cubic accel ramp-in/out, constant cruise,
// symmetric cubic brake ramp-in/out). Exact C2 position/velocity/acceleration continuity and pinned endpoints.
export function sCurveIndex(t, { start = 0, travel = 1, accel = 0.2, brake = accel, distance = 1, origin = 0 } = {}) {
  if (!(travel > 0) || !Number.isFinite(travel)) throw new RangeError('sCurveIndex: travel must be positive');
  if (accel < 0 || !Number.isFinite(accel)) throw new RangeError('sCurveIndex: accel must be non-negative');
  if (brake < 0 || !Number.isFinite(brake)) throw new RangeError('sCurveIndex: brake must be non-negative');
  const tau = t - start;
  if (tau <= 0) return origin;
  if (tau >= travel) return origin + distance;

  let a = accel;
  let b = brake;
  if (a + b > travel) {
    const scale = travel / (a + b);
    a *= scale;
    b *= scale;
  }
  const cruiseDenom = travel - 0.5 * (a + b);
  const v = cruiseDenom > 1e-12 ? distance / cruiseDenom : 0;

  const rampDisp = (u, T) => {
    if (T <= 0 || u <= 0) return 0;
    if (u >= T) return 0.5 * v * T;
    const half = 0.5 * T;
    const k = (2 * v) / (3 * T * T);
    if (u <= half) return k * u * u * u;
    const w = T - u;
    return 0.5 * v * T - v * w + k * w * w * w;
  };

  if (tau < a) return origin + rampDisp(tau, a);
  if (tau <= travel - b) return origin + 0.5 * v * a + v * (tau - a);
  return origin + distance - rampDisp(travel - tau, b);
}

// Logarithmic nearest-stop snapping for optical f-stops, musical ratios, or calibrated engineering detents.
export function snapLogStop(value, stops) {
  if (!(value > 0) || !Number.isFinite(value)) throw new RangeError('snapLogStop: value must be positive');
  if (!Array.isArray(stops) || !stops.length) throw new TypeError('snapLogStop: stops must be a non-empty array');
  let best = null;
  let bestErr = Infinity;
  for (const cand of stops) {
    if (!(cand > 0) || !Number.isFinite(cand)) throw new RangeError('snapLogStop: every stop must be positive');
    const err = Math.abs(Math.log(cand / value));
    if (err < bestErr) {
      bestErr = err;
      best = cand;
    }
  }
  return best;
}

// Sorted, deduplicated timeline timestamps combining uniform 1/fps samples with exact analytical event timestamps
// (e.g. contact, wall-crossing, apex) so discrete transitions never suffer 1-frame overshoot.
export function eventKeyframes(t0, t1, { fps = 60, events = [] } = {}) {
  if (!Number.isFinite(t0) || !Number.isFinite(t1) || t0 >= t1) {
    throw new RangeError('eventKeyframes: require finite t0 < t1');
  }
  if (!(fps > 0) || !Number.isFinite(fps)) throw new RangeError('eventKeyframes: fps must be positive');
  const raw = [t0, t1];
  const steps = Math.max(1, Math.round((t1 - t0) * fps));
  for (let i = 1; i < steps; i++) raw.push(t0 + (i / steps) * (t1 - t0));
  for (const ev of events || []) {
    if (typeof ev === 'number' && Number.isFinite(ev) && ev >= t0 - 1e-12 && ev <= t1 + 1e-12) {
      raw.push(clamp(ev, t0, t1));
    }
  }
  raw.sort((a, b) => a - b);
  const out = [];
  for (const v of raw) {
    if (!out.length || Math.abs(v - out[out.length - 1]) > 1e-9) out.push(v);
  }
  if (out[out.length - 1] !== t1) out[out.length - 1] = t1;
  return out;
}

/**
 * Interactive-only analytical damped-harmonic spring integrator (`state = { x, v }`).
 * Never call inside stateless `?render` `model.js` or `world.js` time curves (use `spring(u)` there).
 * Mutates `state.x` and `state.v` in place and returns `true` while still moving, `false` once settled.
 */
export function stepSpring(state, target, opts = {}, dt = 1 / 60) {
  if (!state || typeof state !== 'object') throw new TypeError('stepSpring: state must be an object { x, v }');
  const tgt = Number(target);
  if (!Number.isFinite(tgt)) throw new RangeError('stepSpring: target must be finite');
  const h = clamp(Number(dt) || 0, 0, 0.1);

  let omega = Number(opts?.omega);
  let zeta = Number(opts?.zeta);
  if (!(omega > 0) || !Number.isFinite(omega)) {
    const dur = Number(opts?.duration);
    if (dur > 0 && Number.isFinite(dur)) {
      omega = TAU / Math.max(0.01, dur);
    } else {
      omega = 16;
    }
  }
  if (!Number.isFinite(zeta)) {
    if (opts?.bounce !== undefined && opts?.bounce !== null && Number.isFinite(Number(opts.bounce))) {
      const b = clamp(Number(opts.bounce), -0.95, 0.98);
      zeta = b >= 0 ? Math.max(0.02, 1 - b) : 1 / (1 + b);
    } else {
      zeta = 1;
    }
  }
  zeta = Math.max(0.01, zeta);

  const scale = Math.max(1, Math.abs(tgt));
  const posTol = 5e-4 * scale;
  const velTol = 0.005 * scale;
  const x0 = Number.isFinite(Number(state.x)) ? Number(state.x) : tgt;
  const v0 = Number.isFinite(Number(state.v)) ? Number(state.v) : 0;

  if (h <= 0) {
    state.x = x0;
    state.v = v0;
    const settled = Math.abs(x0 - tgt) < posTol && Math.abs(v0) < velTol;
    if (settled) {
      state.x = tgt;
      state.v = 0;
    }
    return !settled;
  }

  const d = x0 - tgt;
  let xNext;
  let vNext;
  if (Math.abs(zeta - 1) <= 5e-4) {
    const b = v0 + omega * d;
    const e = Math.exp(-omega * h);
    xNext = tgt + (d + b * h) * e;
    vNext = (v0 - omega * b * h) * e;
  } else if (zeta < 1 - 5e-4) {
    const wd = omega * Math.sqrt(1 - zeta * zeta);
    const b = (v0 + zeta * omega * d) / wd;
    const e = Math.exp(-zeta * omega * h);
    const cos = Math.cos(wd * h);
    const sin = Math.sin(wd * h);
    const xDisp = (d * cos + b * sin) * e;
    xNext = tgt + xDisp;
    vNext = e * wd * (b * cos - d * sin) - zeta * omega * xDisp;
  } else {
    const wh = omega * Math.sqrt(zeta * zeta - 1);
    const r1 = -zeta * omega + wh;
    const r2 = -zeta * omega - wh;
    const c1 = (v0 - r2 * d) / (r1 - r2);
    const c2 = d - c1;
    const e1 = Math.exp(r1 * h);
    const e2 = Math.exp(r2 * h);
    xNext = tgt + c1 * e1 + c2 * e2;
    vNext = c1 * r1 * e1 + c2 * r2 * e2;
  }

  const settled = Math.abs(xNext - tgt) < posTol && Math.abs(vNext) < velTol;
  if (settled) {
    state.x = tgt;
    state.v = 0;
    return false;
  }
  state.x = xNext;
  state.v = vNext;
  return true;
}

/**
 * Area-preserving 2D squash and stretch scale factors `{ sx, sy }` for directional extensions `kx >= 0, ky >= 0`.
 */
export function areaSquash(kx = 0, ky = 0, { power = 0.5 } = {}) {
  const ax = Math.max(0, Number(kx) || 0);
  const ay = Math.max(0, Number(ky) || 0);
  const p = clamp(Number(power) || 0.5, 0, 1);
  return {
    sx: (1 + ax) / Math.pow(1 + ay, p),
    sy: (1 + ay) / Math.pow(1 + ax, p),
  };
}

/**
 * Asymmetric two-axis expansion curve (`primary` leads as `1 - (1 - u)^lead`, `cross` follows as `u^follow`).
 */
export function leadFollowAxes(p, { lead = 1.6, follow = 1.4 } = {}) {
  const u = clamp01(p);
  if (u <= 0) return { primary: 0, cross: 0 };
  if (u >= 1) return { primary: 1, cross: 1 };
  return {
    primary: 1 - Math.pow(1 - u, Math.max(0.1, Number(lead) || 1.6)),
    cross: Math.pow(u, Math.max(0.1, Number(follow) || 1.4)),
  };
}

/**
 * Size-adaptive rubberband pull displacement and inertia-weighted follow time constant.
 */
export function sizeWeightedPull(dx, dy, { width = 48, height = 48, smallUntil = 72, resistance = 0.55 } = {}) {
  const size = Math.max(1, Number(width) || 0, Number(height) || 0);
  const isSmall = size <= smallUntil;
  const limit = isSmall ? 4 + 0.15 * size : Math.min(10, 3 + 0.04 * size);
  const followSec = 0.18 + 5e-4 * size;
  return {
    tx: rubberband(Number(dx) || 0, limit, resistance),
    ty: rubberband(Number(dy) || 0, limit, resistance),
    limit,
    followSec,
    isSmall,
  };
}

/**
 * Pure stateless Phaser-style declarative keyframe timeline evaluator.
 * Evaluates `{ prop, at?, after?, dur, from, to, ease }` segments purely as a function of `t`
 * so `?render` `window.seek(t)` can jump to any timestamp in any order.
 */
export function timeline(tracks = [], t = 0, { loop = false, period = null } = {}) {
  const list = Array.isArray(tracks) ? tracks : [];
  const resolved = [];
  const endById = new Map();
  const endByProp = new Map();
  let cursor = 0;
  let maxEnd = 0;

  for (let i = 0; i < list.length; i++) {
    const tr = list[i];
    if (!tr || !tr.prop) continue;
    const rawDur = tr.dur;
    const dur = (rawDur !== undefined && rawDur !== null && rawDur !== '' && typeof rawDur !== 'boolean' && Number.isFinite(Number(rawDur)))
      ? Math.max(0, Number(rawDur))
      : 0.5;
    let start;
    if (tr.at !== undefined && tr.at !== null && tr.at !== '' && Number.isFinite(Number(tr.at))) {
      start = Number(tr.at);
    } else if (tr.after !== undefined && tr.after !== null) {
      const refEnd = endById.has(tr.after) ? endById.get(tr.after) : endByProp.get(tr.after);
      start = (refEnd !== undefined ? refEnd : cursor) + (Number(tr.delay) || 0);
    } else {
      start = cursor + (Number(tr.delay) || 0);
    }
    const end = start + dur;
    cursor = end;
    if (tr.id !== undefined) endById.set(tr.id, end);
    endByProp.set(tr.prop, end);
    if (end > maxEnd) maxEnd = end;
    resolved.push({ ...tr, start, end, dur, _order: i });
  }
  resolved.sort((a, b) => (a.start - b.start) || (a._order - b._order));

  const totalDur = period !== null && period !== undefined && Number(period) > 0
    ? Number(period)
    : maxEnd;
  let evalT = Number(t) || 0;
  if (loop && totalDur > 0) {
    evalT = mod(evalT, totalDur);
  }

  const out = {};
  for (const seg of resolved) {
    if (!(seg.prop in out)) {
      out[seg.prop] = Array.isArray(seg.from) ? [...seg.from] : seg.from;
    }
    if (evalT < seg.start) continue;
    const rawU = seg.dur <= 1e-9 ? 1 : clamp01((evalT - seg.start) / seg.dur);
    const fn = typeof seg.ease === 'function' ? seg.ease : (eases[seg.ease || 'inOutCubic'] || ease);
    const u = rawU >= 1 ? 1 : fn(rawU);
    if (Array.isArray(seg.from) && Array.isArray(seg.to)) {
      const n = Math.min(seg.from.length, seg.to.length);
      const arr = new Array(n);
      for (let k = 0; k < n; k++) arr[k] = lerp(Number(seg.from[k]) || 0, Number(seg.to[k]) || 0, u);
      out[seg.prop] = arr;
    } else if (typeof seg.from === 'number' && typeof seg.to === 'number') {
      out[seg.prop] = lerp(seg.from, seg.to, u);
    } else {
      out[seg.prop] = u < 0.5 ? seg.from : seg.to;
    }
  }
  out.duration = totalDur;
  return out;
}

/**
 * Bevy-style fixed-timestep accumulator state for deterministic simulation stepping.
 */
export function createFixedStepper({ dt = 1 / 60, maxSubsteps = 8, maxFrameDt = 0.25 } = {}) {
  return {
    dt: Math.max(1e-4, Number(dt) || 1 / 60),
    maxSubsteps: Math.max(1, Math.floor(Number(maxSubsteps) || 8)),
    maxFrameDt: Math.max(1e-4, Number(maxFrameDt) || 0.25),
    acc: 0,
    simTime: 0,
    steps: 0,
  };
}

export function stepFixed(stepper, frameDt, onTick = null) {
  if (!stepper || typeof stepper !== 'object') throw new TypeError('stepFixed: stepper object required');
  const clamped = Math.max(0, Math.min(stepper.maxFrameDt, Number(frameDt) || 0));
  stepper.acc += clamped;
  let ticks = 0;
  while (stepper.acc >= stepper.dt && ticks < stepper.maxSubsteps) {
    stepper.steps += 1;
    stepper.simTime = stepper.steps * stepper.dt;
    ticks += 1;
    stepper.acc -= stepper.dt;
    onTick?.(stepper.dt, stepper.simTime, stepper.steps);
  }
  if (ticks === stepper.maxSubsteps && stepper.acc >= stepper.dt) {
    stepper.acc = 0;
  }
  return { ticks, alpha: stepper.acc / stepper.dt, simTime: stepper.simTime, steps: stepper.steps };
}

/**
 * Godot @export-style pure parameter schema definition, validation & deterministic fuzz sampling.
 */
const isFiniteNum = v => v !== undefined && v !== null && v !== '' && typeof v !== 'boolean' && Number.isFinite(Number(v));

export function defineParamSchema(spec = {}) {
  const out = {};
  for (const [key, raw] of Object.entries(spec || {})) {
    if (!raw || typeof raw !== 'object') continue;
    const type = raw.type || (typeof raw.value === 'boolean' ? 'boolean' : (Array.isArray(raw.options) ? 'enum' : 'number'));
    const entry = {
      key,
      type,
      label: String(raw.label || key),
      group: String(raw.group || 'Parameters'),
      unit: raw.unit ? String(raw.unit) : '',
    };
    if (type === 'number') {
      let min = isFiniteNum(raw.min) ? Number(raw.min) : -Infinity;
      let max = isFiniteNum(raw.max) ? Number(raw.max) : Infinity;
      if (min > max) [min, max] = [max, min];
      const step = isFiniteNum(raw.step) && Number(raw.step) > 0 ? Number(raw.step) : 0;
      const val = isFiniteNum(raw.value) ? Number(raw.value) : (Number.isFinite(min) ? min : 0);
      entry.min = min;
      entry.max = max;
      entry.step = step;
      entry.value = Math.min(max, Math.max(min, val));
    } else if (type === 'boolean') {
      entry.value = Boolean(raw.value);
    } else {
      const opts = Array.isArray(raw.options) && raw.options.length > 0 ? [...raw.options] : [raw.value];
      entry.options = Object.freeze(opts);
      entry.value = entry.options.includes(raw.value) ? raw.value : entry.options[0];
    }
    out[key] = Object.freeze(entry);
  }
  return Object.freeze(out);
}

export function validateParams(schema, params = {}) {
  const values = {};
  const clamped = [];
  const errors = [];
  for (const [key, def] of Object.entries(schema || {})) {
    const raw = params && key in params ? params[key] : def.value;
    if (def.type === 'number') {
      if (!isFiniteNum(raw)) {
        errors.push(`${key}: expected finite number`);
        values[key] = def.value;
        continue;
      }
      const num = Number(raw);
      let next = Math.min(def.max, Math.max(def.min, num));
      if (def.step > 0) {
        const anchor = Number.isFinite(def.min) ? def.min : 0;
        next = anchor + Math.round((next - anchor) / def.step) * def.step;
        next = Math.min(def.max, Math.max(def.min, +next.toFixed(8)));
      }
      if (Math.abs(next - num) > 1e-9) clamped.push(key);
      values[key] = next;
    } else if (def.type === 'boolean') {
      values[key] = typeof raw === 'string' ? raw === 'true' || raw === '1' : Boolean(raw);
    } else {
      const opts = def.options?.length ? def.options : [def.value];
      if (opts.includes(raw)) {
        values[key] = raw;
      } else {
        errors.push(`${key}: invalid option "${raw}"`);
        values[key] = def.value;
      }
    }
  }
  return { ok: errors.length === 0, values, clamped, errors };
}

export function fuzzParamSamples(schema, seed = 1, count = 12) {
  const keys = Object.keys(schema || {});
  const n = isFiniteNum(count) ? Math.max(0, Math.floor(Number(count))) : 12;
  const out = [];
  for (let i = 0; i < n; i++) {
    const sample = {};
    keys.forEach((key, kIdx) => {
      const def = schema[key];
      if (def.type === 'number') {
        const lo = Number.isFinite(def.min) ? def.min : def.value - 10;
        const hi = Number.isFinite(def.max) ? def.max : def.value + 10;
        let v;
        if (i === 0) v = lo;
        else if (i === 1) v = hi;
        else v = lerp(lo, hi, rand(i * 31 + kIdx + 1, seed));
        if (def.step > 0) v = lo + Math.round((v - lo) / def.step) * def.step;
        sample[key] = Math.min(hi, Math.max(lo, +v.toFixed(8)));
      } else if (def.type === 'boolean') {
        sample[key] = i === 0 ? false : (i === 1 ? true : rand(i * 19 + kIdx, seed) >= 0.5);
      } else {
        const opts = def.options?.length ? def.options : [def.value];
        sample[key] = i < opts.length
          ? opts[i]
          : opts[Math.floor(rand(i * 17 + kIdx, seed) * opts.length) % opts.length];
      }
    });
    out.push(sample);
  }
  return out;
}



