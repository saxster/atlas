// Building blocks: the pieces most figures are made of, each one call. Every primitive is
//   prim(parent, spec) → { object, labels, ...extras }
// object: a THREE.Object3D added to parent. labels: the stage's label format ([{ cls, html, at() → Vector3 | null }]),
// so a world returns [...a.labels, ...b.labels]. A label hides with its object (object.visible = false).
// Any prim given { axes } takes points in the axes' data coordinates; without, in parent coordinates. Points are
// [x, y, z?] arrays or Vector3s. Give a prim the same parent as its axes (to() returns parent coordinates).
//
// axes(parent, { x: [min, max], y: [min, max], z?, size?: [wx, wy, wz] (world length of each axis, default 4),
//   at?: [x, y, z] (world point where the axes cross: data 0 on each axis, or its min when 0 is out of range),
//   ticks?: n | { x, y, z } (about n numbered ticks; 0 for none), names?: { x, y, z } (html), grid?: bool })
//   → { object, labels, to(x, y, z = 0, out?) → Vector3, x, y, z }
//   Without a z range the plane is upright: data y is up, z is a world offset toward the viewer. With one, z is up
//   and data y runs into the page (right-handed), the usual picture of z = f(x, y).
// plot(parent, f, { axes, x?, samples = 200, color = 'hi', width = 0.04 }) → { object, labels, update(f, { x? }?) }   y = f(x)
// area(parent, f, { axes, x?, y0 = 0, bars = 0, rule = 'mid', samples = 120, pal = 'blue', opacity = 0.26 })
//   → { object, labels, update(f, { x?, y0?, bars?, rule? }) }   shaded region or n Riemann bars between y0 and f(x)
// surface(parent, f, { axes, x?, y?, n = 40, pal = 'paper' }) → { object, labels, update(f) }               z = f(x, y)
// curve(parent, r, { t: [a, b], samples = 200, radius = 0.02, axes?, color = 'hi' }) → { object, labels, update(r) }
// vector(parent, from, to, { color = 'red', label?, axes?, side = 1, gap = 0.22 }) → { object, labels, set(from, to, side?) }
//   the label stands gap world units off the arrow's middle
// field(parent, fn, { axes, x?, y?, z?, n = [7, 5], scale = 0.35, color = 'blue' }) → { object, labels, arrows, update(fn, scale?) }
// streamline(parent, fn, { axes, from = [0, 0, 0], dt = 0.04, steps = 80, radius = 0.018, color = 'blue' })
//   → { object, labels, points, update(fn, from?) }
// lattice(parent, fn, { axes, x?, y?, n = [6, 6], samples = 36, color = '#8a8a8f', opacity = 0.72 }) → { object, labels, update(fn) }
// blob(parent, { radius = 0.5, lobes = 14, amp = 0.14, cleft = 0, seed = 1, rings = 24, segs = 36, pal = 'green', tone = 'mid', pos })
//   → { object, mesh, labels, update(spec) }
// particles(parent, count, { radius = 0.05, color = 'red', axes? }) → { object, labels, set(i, p), show(n) }
// molecule(parent, xyz, { scale = 1, names = true }) → { object, labels, atoms: [{ elem, pos }], bonds: [[i, j]] }
//   xyz: XYZ text in ångström; atoms are centred on their centroid, pos as given in the text. Bonds join atoms closer
//   than 1.15 × the sum of their covalent radii.
// linkage(parent, { joints, links, r = 0.028, pinR = 0.048, pinDepth = 0.09, z = 0, axes?, pal = 'ink', pinPal = 'paper', name = 'Linkage' })
//   → { object, labels, bars, pins, update(joints) }
// canvasPlate(parent, drawFn, { width = 1.2, height = 0.75, pxWidth = 256, pxHeight = 160, bezel = 0.04, pal = 'ink', pos = [0, 0, 0], rot, axes?, name = 'Readout plate' })
//   → { object, screen, texture, labels, update(state, t?) }   stateless 2D-canvas-on-3D instrument screen/gauge
// billboard(parent, { kind = 'flame' | 'plume' | 'ring', width = 0.8, height = 1.1, color = 'red', pos = [0, 0, 0], rot, faceCamera?, axes?, name = 'Phenomenon' })
//   → { object, mesh, labels, update(phase, { amp?, pos?, visible? }?) }   cel-banded SDF plane synced to the ink-outline pass
// Colours: 'hi' (ink), 'grey', any PALETTE name ('red', 'blue', 'paper' …), 'ochre', 'green', or '#hex'.
// update/set rewrite geometry in place, so they can run every frame.
import * as THREE from 'three';
import { part, box, arrow, setArrow, rod, cyl, zAxis, lines, liveTube, shadeMat, PALETTE, TONE, V } from './parts.js';
import { rng } from './rng.js';
import { neighborhood } from './graph.js';

const EXTRA = { ochre: '#c8962e', amber: '#c8962e', green: '#3f8a63' };
// a colour as a palette name, made on first use for '#hex', 'ochre' and 'green' (a theme may have replaced PALETTE since)
function palOf(c) {
  if (c === 'hi' || c === 'ink') return 'ink';
  if (c === 'grey' || c === 'gray') return 'dark';
  if (PALETTE[c]) return c;
  const hex = c.startsWith?.('#') ? c : EXTRA[c];
  if (!hex) throw new Error(`prims: no colour '${c}'`);
  const b = new THREE.Color(hex), mix = (to, u) => '#' + b.clone().lerp(new THREE.Color(to), u).getHexString();
  PALETTE[c] = [mix('#ffffff', 0.35), '#' + b.getHexString(), mix('#000000', 0.22)];
  return c;
}
const shown = o => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
// a label riding obj: local is in obj's parent's frame (where prims build), returned in world coordinates
const pin = (cls, html, obj, local) => ({ cls, html, at: () => { const p = local(); return p && shown(obj) ? (obj.parent ? obj.parent.localToWorld(p.clone()) : p.clone()) : null; } });
const toOf = axes => axes ? axes.to : (x, y, z = 0, out = V()) => out.set(x, y, z);
const point = (to, p, out) => p.isVector3 ? to(p.x, p.y, p.z, out) : to(p[0], p[1], p[2] ?? 0, out);
const num = v => { const s = String(+v.toFixed(6)); return s.startsWith('-') ? '−' + s.slice(1) : s; };
// about n ticks at round steps (1, 2 or 5 × 10^k) inside [a, b]
function tickValues([a, b], n) {
  if (!n || b <= a) return [];
  const raw = (b - a) / n, p = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 5, 10].map(k => k * p).find(s => s >= raw * 0.99);
  const out = [], i0 = Math.ceil(a / step - 1e-9);
  for (let i = i0; i * step <= b + step * 1e-9; i++) out.push(i === 0 ? 0 : +(i * step).toPrecision(12));
  return out;
}

export function axes(parent, { x, y, z, size = [4, 4, 4], at = [0, 0, 0], ticks = 5, names = {}, grid = false } = {}) {
  const R = { x, y, z: z || [0, 0] }, o = {}, k = {};
  for (const [i, a] of ['x', 'y', 'z'].entries()) {
    const [lo, hi] = R[a];
    o[a] = Math.min(Math.max(0, lo), hi);
    k[a] = hi > lo ? size[i] / (hi - lo) : 1;
  }
  const up = !!z;
  const to = (px, py, pz = 0, out = V()) => {
    const dx = (px - o.x) * k.x, dy = (py - o.y) * k.y, dz = (pz - o.z) * k.z;
    return up ? out.set(at[0] + dx, at[1] + dz, at[2] - dy) : out.set(at[0] + dx, at[1] + dy, at[2] + dz);
  };
  const from = p => {
    const [wx, wy, wz = 0] = p.isVector3 ? [p.x, p.y, p.z] : p;
    const dx = (wx - at[0]) / k.x, dy = (up ? -(wz - at[2]) : (wy - at[1])) / k.y, dz = (up ? (wy - at[1]) : (wz - at[2])) / k.z;
    return [o.x + dx, o.y + dy, o.z + dz];
  };
  const object = new THREE.Group(); parent.add(object);
  const fromWorld = w => {
    const v = w.isVector3 ? w.clone() : V(...w);
    if (object.parent) { object.parent.updateWorldMatrix(true, false); object.parent.worldToLocal(v); }
    return from(v);
  };
  const toWorld = (px, py, pz = 0) => {
    const v = to(px, py, pz);
    if (object.parent) { object.parent.updateWorldMatrix(true, false); object.parent.localToWorld(v); }
    return v;
  };
  const labels = [], seg = [], t = typeof ticks === 'number' ? { x: ticks, y: ticks, z: ticks } : ticks;
  const P = (a, v) => [a === 'x' ? v : o.x, a === 'y' ? v : o.y, a === 'z' ? v : o.z];
  // ticks and their numbers stand off below the x axis and left of the others, in world units
  const WAY = { x: V(0, -1, 0), y: V(-1, 0, 0), z: V(-1, 0, 0) }, off = (a, v, d) => to(...P(a, v)).addScaledVector(WAY[a], d);
  for (const a of up ? ['x', 'y', 'z'] : ['x', 'y']) {
    seg.push(...to(...P(a, R[a][0])).toArray(), ...to(...P(a, R[a][1])).toArray());
    for (const v of tickValues(R[a], t[a] ?? 0)) {
      if (v === o[a]) continue;
      seg.push(...off(a, v, 0).toArray(), ...off(a, v, 0.06).toArray());
      // x numbers centre under their tick; the label class right-aligns, so shift the text back by half its width
      const html = a === 'x' ? `<span style="display:inline-block;transform:translateX(50%)">${num(v)}</span>` : num(v);
      labels.push(pin('tick', html, object, () => off(a, v, 0.22)));
    }
    // the name over the axis's far end (right-aligned: it ends at the axis), clear of that end's tick number
    if (names[a]) labels.push(pin('axis', names[a], object, () => to(...P(a, R[a][1])).add(a === 'y' && up ? V(-0.16, 0, 0) : V(0, 0.3, 0))));
  }
  if (grid) {
    const base = up ? R.z[0] : o.z, faint = [];
    for (const v of tickValues(R.x, t.x ?? 0)) faint.push(...to(v, R.y[0], base).toArray(), ...to(v, R.y[1], base).toArray());
    for (const v of tickValues(R.y, t.y ?? 0)) faint.push(...to(R.x[0], v, base).toArray(), ...to(R.x[1], v, base).toArray());
    lines(object, faint, '#ececE8').position.z = up ? 0 : -0.01;
  }
  lines(object, seg, '#8a8a8f');
  return { object, labels, to, from, fromWorld, toWorld, x: R.x, y: R.y, z: z || null };
}

// a tube along n + 1 points, rewritten in place (liveTube); thin enough to be its own stroke, so no edge pass
function tube(parent, n, radius, color, name) {
  const mesh = part(parent, liveTube(n, radius, 8), { pal: palOf(color), tone: 'hi', name });
  if (radius < 0.03) mesh.userData.noEdge = true;
  mesh.frustumCulled = false;
  return { mesh, pts: Array.from({ length: n + 1 }, () => V()) };
}

export function plot(parent, f, { axes, x, samples = 200, color = 'hi', width = 0.04, name = 'Plot' } = {}) {
  let curX = x || axes.x, curF = f;
  const to = toOf(axes), { mesh, pts } = tube(parent, samples, width / 2, color, name);
  const update = (g = curF, opts = {}) => {
    curF = g; if (opts.x) curX = opts.x;
    const [a, b] = curX;
    for (let i = 0; i <= samples; i++) { const u = a + (b - a) * i / samples; to(u, curF(u), 0, pts[i]); }
    mesh.geometry.update(pts);
  };
  update(f);
  return { object: mesh, labels: [], update };
}

export function area(parent, f, { axes, x, y0 = 0, bars = 0, rule = 'mid', samples = 120, pal = 'blue', opacity = 0.26, name = 'Area' } = {}) {
  const to = toOf(axes), max = Math.max(samples, bars || 0), idx = [];
  for (let i = 0; i < max; i++) { const q = 4 * i; idx.push(q, q + 2, q + 1, q + 2, q + 3, q + 1); }
  const geo = new THREE.BufferGeometry(), pos = new Float32Array(max * 12);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setIndex(idx);
  const mat = shadeMat(palOf(pal), { opacity });
  mat.side = THREE.DoubleSide;
  const mesh = part(parent, geo, { pal: palOf(pal), tone: 'lo', name, mat });
  mesh.userData.noEdge = true; mesh.frustumCulled = false; mesh.renderOrder = 1;
  const lpos = new Float32Array(max * 24), lgeo = new THREE.BufferGeometry();
  lgeo.setAttribute('position', new THREE.BufferAttribute(lpos, 3));
  const outline = new THREE.LineSegments(lgeo, new THREE.LineBasicMaterial({ color: '#6e6e74' }));
  outline.userData = { noEdge: true }; outline.frustumCulled = false; mesh.add(outline);
  let curF = f, curX = x || axes.x, curY0 = y0, curBars = bars, curRule = rule;
  const p0 = V(), p1 = V(), p2 = V(), p3 = V();
  const update = (g = curF, opts = {}) => {
    curF = g; if (opts.x) curX = opts.x; if (opts.y0 !== undefined) curY0 = opts.y0;
    if (opts.bars !== undefined) curBars = opts.bars; if (opts.rule) curRule = opts.rule;
    const [a, b] = curX, base = typeof curY0 === 'function' ? curY0 : () => curY0;
    const n = curBars > 0 ? Math.min(curBars, max) : max, z = -0.006, zl = 0.004;
    for (let i = 0; i < max; i++) {
      const u0 = i < n ? a + (b - a) * i / n : b, u1 = i < n ? a + (b - a) * (i + 1) / n : b;
      const us = curRule === 'left' ? u0 : curRule === 'right' ? u1 : (u0 + u1) / 2;
      const yl = curBars > 0 ? curF(us) : curF(u0), yr = curBars > 0 ? yl : curF(u1);
      const bl = base(u0), br = curBars > 0 ? base(us) : base(u1);
      // order lower/upper y so quad faces always wind counter-clockwise (+z normal) whether f >= y0 or f < y0
      const flip = (yl - bl) + (yr - br) < 0;
      const y0L = flip ? yl : bl, y1L = flip ? bl : yl;
      const y0R = flip ? yr : br, y1R = flip ? br : yr;
      to(u0, y0L, z, p0).toArray(pos, 12 * i); to(u0, y1L, z, p1).toArray(pos, 12 * i + 3);
      to(u1, y0R, z, p2).toArray(pos, 12 * i + 6); to(u1, y1R, z, p3).toArray(pos, 12 * i + 9);
      if (curBars > 0 && i < n) {
        to(u0, y0L, zl, p0); to(u0, y1L, zl, p1); to(u1, y0R, zl, p2); to(u1, y1R, zl, p3);
        const o = 24 * i;
        p0.toArray(lpos, o); p1.toArray(lpos, o + 3); p1.toArray(lpos, o + 6); p3.toArray(lpos, o + 9);
        p3.toArray(lpos, o + 12); p2.toArray(lpos, o + 15); p2.toArray(lpos, o + 18); p0.toArray(lpos, o + 21);
      } else lpos.fill(0, 24 * i, 24 * (i + 1));
    }
    outline.visible = curBars > 0;
    if (curBars > 0) lgeo.attributes.position.needsUpdate = true;
    geo.attributes.position.needsUpdate = true; geo.computeVertexNormals(); geo.computeBoundingSphere(); geo.computeBoundingBox();
  };
  update(f);
  return { object: mesh, labels: [], update };
}

export function curve(parent, r, { t: [a, b] = [0, 1], samples = 200, radius = 0.02, axes, color = 'hi', name = 'Curve' } = {}) {
  const to = toOf(axes), { mesh, pts } = tube(parent, samples, radius, color, name);
  const update = g => { for (let i = 0; i <= samples; i++) point(to, g(a + (b - a) * i / samples), pts[i]); mesh.geometry.update(pts); };
  update(r);
  return { object: mesh, labels: [], update };
}

export function surface(parent, f, { axes, x, y, n = 40, pal = 'paper', name = 'Surface' } = {}) {
  const [x0, x1] = x || axes.x, [y0, y1] = y || axes.y, to = toOf(axes), m = n + 1;
  const geo = new THREE.BufferGeometry(), pos = new Float32Array(m * m * 3), idx = [], p = V();
  // counter-clockwise seen from +z in data, so the faces look up when z is up
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const q = j * m + i; idx.push(q, q + 1, q + m, q + 1, q + m + 1, q + m); }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setIndex(idx);
  const mesh = part(parent, geo, { pal: palOf(pal), tone: 'mid', name });
  const update = g => {
    for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) {
      const u = x0 + (x1 - x0) * i / n, v = y0 + (y1 - y0) * j / n;
      to(u, v, g(u, v), p).toArray(pos, 3 * (j * m + i));
    }
    geo.attributes.position.needsUpdate = true; geo.computeVertexNormals(); geo.computeBoundingSphere(); geo.computeBoundingBox();
  };
  update(f);
  return { object: mesh, labels: [], update };
}

export function vector(parent, from, to, { color = 'red', label, axes, side = 1, gap = 0.22, name = 'Vector' } = {}) {
  const map = toOf(axes), object = arrow(parent, palOf(color), { name });
  const A = V(), B = V(), D = V(), off = V();
  const set = (f, t, s = side) => { side = s; point(map, f, A); point(map, t, B); setArrow(object, A, D.subVectors(B, A)); };
  set(from, to);
  // the label beside the arrow's middle, in the picture plane: side 1 is its clockwise side (below a rightward arrow),
  // −1 the other; set(from, to, side) moves it, so it can stay out of the way of what the arrow sits in
  const at = () => { off.set(D.y, -D.x, 0); if (off.lengthSq() < 1e-6 * D.lengthSq() + 1e-12) off.set(0, 1, 0); return A.clone().lerp(B, 0.5).addScaledVector(off.normalize(), gap * side); };
  const cls = ['red', 'blue', 'grey'].includes(color) ? `vec ${color}` : 'vec';
  return { object, labels: label ? [pin(cls, label, object, at)] : [], set };
}

export function field(parent, fn, { axes, x, y, z, n = [7, 5], scale = 0.35, color = 'blue', name = 'Field' } = {}) {
  const map = toOf(axes), [x0, x1] = x || axes.x, [y0, y1] = y || axes.y, [z0, z1] = z || axes?.z || [0, 0];
  const [nx, ny, nz = 1] = Array.isArray(n) ? n : [n, n, 1], pal = palOf(color);
  const object = new THREE.Group(); object.name = name; parent.add(object);
  const grid = [], arrows = [], A = V(), B = V(), D = V();
  const step = (lo, hi, count, i) => count <= 1 ? (lo + hi) / 2 : lo + (hi - lo) * (i + 0.5) / count;
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    grid.push([step(x0, x1, nx, i), step(y0, y1, ny, j), step(z0, z1, nz, k)]);
    arrows.push(arrow(object, pal, { r: 0.022, head: 0.11, headR: 0.06, name }));
  }
  let curFn = fn, curScale = scale;
  const update = (g = curFn, s = curScale) => {
    curFn = g; curScale = s;
    for (let i = 0; i < grid.length; i++) {
      const [px, py, pz] = grid[i], [vx = 0, vy = 0, vz = 0] = curFn(px, py, pz);
      map(px, py, pz, A); map(px + vx * s, py + vy * s, pz + vz * s, B);
      setArrow(arrows[i], A, D.subVectors(B, A));
    }
  };
  update(fn, scale);
  return { object, labels: [], arrows, update };
}

export function streamline(parent, fn, startOrOpts = [0, 0, 0], maybeOpts = {}) {
  const isSpec = !Array.isArray(startOrOpts) && !startOrOpts?.isVector3;
  const opts = isSpec ? startOrOpts : maybeOpts;
  const { axes, from = [0, 0, 0], dt = 0.04, steps = 80, radius = 0.018, color = 'blue', name = 'Streamline' } = opts;
  const start = isSpec ? from : startOrOpts;
  const to = toOf(axes), { mesh, pts } = tube(parent, steps, radius, color, name);
  let curFn = fn, curStart = start;
  const step3 = (g, x, y, z, t) => { const [vx = 0, vy = 0, vz = 0] = g(x, y, z, t); return [vx, vy, vz]; };
  const update = (g = curFn, s = curStart) => {
    curFn = g; curStart = s;
    let [x, y, z = 0] = s.isVector3 ? [s.x, s.y, s.z] : s;
    for (let i = 0; i <= steps; i++) {
      const t = i * dt;
      to(x, y, z, pts[i]);
      if (i === steps) break;
      const [k1x, k1y, k1z] = step3(g, x, y, z, t);
      const [k2x, k2y, k2z] = step3(g, x + 0.5 * dt * k1x, y + 0.5 * dt * k1y, z + 0.5 * dt * k1z, t + 0.5 * dt);
      const [k3x, k3y, k3z] = step3(g, x + 0.5 * dt * k2x, y + 0.5 * dt * k2y, z + 0.5 * dt * k2z, t + 0.5 * dt);
      const [k4x, k4y, k4z] = step3(g, x + dt * k3x, y + dt * k3y, z + dt * k3z, t + dt);
      x += (dt / 6) * (k1x + 2 * k2x + 2 * k3x + k4x);
      y += (dt / 6) * (k1y + 2 * k2y + 2 * k3y + k4y);
      z += (dt / 6) * (k1z + 2 * k2z + 2 * k3z + k4z);
    }
    mesh.geometry.update(pts);
  };
  update(fn, start);
  return { object: mesh, labels: [], points: pts, update };
}

export function lattice(parent, fn = (u, v) => [u, v], { axes, x, y, n, divisions, samples = 36, color = '#8a8a8f', opacity = 0.72, name = 'Lattice' } = {}) {
  const to = toOf(axes), [x0, x1] = x || axes.x, [y0, y1] = y || axes.y;
  const div = n ?? divisions ?? [6, 6];
  const [nx, ny] = Array.isArray(div) ? div : [div, div];
  const nSeg = ((nx + 1) + (ny + 1)) * samples;
  const pos = new Float32Array(nSeg * 6), geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const object = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color, transparent: opacity < 1, opacity }));
  object.userData = { noEdge: true }; object.frustumCulled = false; object.name = name; parent.add(object);
  let curFn = fn;
  const pA = V(), pB = V();
  const mapPt = (g, u, v, out) => { const [X, Y, Z = 0] = g(u, v); return to(X, Y, Z, out); };
  const update = (g = curFn) => {
    curFn = g;
    let k = 0;
    for (let i = 0; i <= nx; i++) {
      const u = x0 + (x1 - x0) * i / nx;
      for (let s = 0; s < samples; s++) {
        const v0 = y0 + (y1 - y0) * s / samples, v1 = y0 + (y1 - y0) * (s + 1) / samples;
        mapPt(g, u, v0, pA).toArray(pos, k); mapPt(g, u, v1, pB).toArray(pos, k + 3); k += 6;
      }
    }
    for (let j = 0; j <= ny; j++) {
      const v = y0 + (y1 - y0) * j / ny;
      for (let s = 0; s < samples; s++) {
        const u0 = x0 + (x1 - x0) * s / samples, u1 = x0 + (x1 - x0) * (s + 1) / samples;
        mapPt(g, u0, v, pA).toArray(pos, k); mapPt(g, u1, v, pB).toArray(pos, k + 3); k += 6;
      }
    }
    geo.attributes.position.needsUpdate = true; geo.computeBoundingSphere(); geo.computeBoundingBox();
  };
  update(fn);
  return { object, labels: [], update };
}

export function blob(parent, spec = {}) {
  const {
    radius, r = 0.5, lobes, bumps = 14, amp = 0.14, cleft = 0, seed = 1,
    rings = 24, segs = 36, pal, color = 'green', tone = 'mid', pos = [0, 0, 0], ex = [0, 0, 0], name = 'Blob',
  } = spec;
  const baseGeo = new THREE.SphereGeometry(1, segs, rings);
  const basePos = Float32Array.from(baseGeo.attributes.position.array);
  const geo = baseGeo.clone();
  const attr = geo.attributes.position;

  let cur = {
    rad: radius ?? r,
    nLobes: lobes ?? bumps,
    amp,
    cleft,
    seed,
  };

  function update(next = {}) {
    if (next.radius !== undefined || next.r !== undefined) cur.rad = next.radius ?? next.r;
    if (next.lobes !== undefined || next.bumps !== undefined) cur.nLobes = next.lobes ?? next.bumps;
    if (next.amp !== undefined) cur.amp = next.amp;
    if (next.cleft !== undefined) cur.cleft = next.cleft;
    if (next.seed !== undefined) cur.seed = next.seed;
    const rand = rng(cur.seed);
    const dirs = Array.from({ length: cur.nLobes }, () => {
      const z = rand.next() * 2 - 1, a = rand.next() * Math.PI * 2, w = Math.sqrt(Math.max(0, 1 - z * z));
      return { x: w * Math.cos(a), y: w * Math.sin(a), z, s: (rand.next() - 0.35) * cur.amp };
    });
    for (let i = 0; i < attr.count; i++) {
      const nx = basePos[3 * i], ny = basePos[3 * i + 1], nz = basePos[3 * i + 2];
      let scale = 1;
      for (const d of dirs) {
        const dot = nx * d.x + ny * d.y + nz * d.z;
        if (dot > 0) scale += d.s * dot * dot * dot;
      }
      // optional binding cleft along +x (for active-site pockets)
      if (cur.cleft > 0 && nx > 0.35 && Math.abs(ny) < 0.45) {
        const pocket = ((nx - 0.35) / 0.65) * (1 - (ny / 0.45) ** 2);
        scale -= cur.cleft * Math.max(0, pocket);
      }
      attr.setXYZ(i, nx * cur.rad * scale, ny * cur.rad * scale, nz * cur.rad * scale);
    }
    attr.needsUpdate = true;
    geo.computeVertexNormals(); geo.computeBoundingSphere(); geo.computeBoundingBox();
  }
  update();
  const object = part(parent, geo, { pal: palOf(pal ?? color), tone, pos, ex, name });
  return { object, mesh: object, labels: [], update };
}

export function particles(parent, count, { radius = 0.05, color = 'red', axes, name = 'Particles' } = {}) {
  const to = toOf(axes), object = new THREE.InstancedMesh(new THREE.SphereGeometry(radius, 16, 12), shadeMat(palOf(color)), count);
  object.userData = { tone: TONE.mid, baseTone: TONE.mid, part: name, home: V(), ex: V() };
  object.frustumCulled = false; parent.add(object);
  const m4 = new THREE.Matrix4(), p = V();
  return {
    object, labels: [],
    set(i, xyz) { point(to, xyz, p); object.setMatrixAt(i, m4.makeTranslation(p.x, p.y, p.z)); object.instanceMatrix.needsUpdate = true; object.boundingSphere = null; object.boundingBox = null; },
    show(n) { object.count = Math.max(0, Math.min(count, n)); object.boundingSphere = null; object.boundingBox = null; },
  };
}

// covalent radii, Å (Cordero et al. 2008)
const COV = { H: 0.31, B: 0.84, C: 0.76, N: 0.71, O: 0.66, F: 0.57, Si: 1.11, P: 1.07, S: 1.05, Cl: 1.02, Br: 1.2, I: 1.39 };
const ELEM_PAL = { C: 'ink', H: 'paper', N: 'blue', O: 'red', P: 'ochre', S: 'ochre' };
export function parseXYZ(xyz) {
  const rows = xyz.trim().split('\n'), body = /^\s*\d+\s*$/.test(rows[0]) ? rows.slice(2, 2 + +rows[0]) : rows;
  return body.map(l => l.trim().split(/\s+/)).filter(w => w.length >= 4).map(([e, ...c]) => ({ elem: e[0].toUpperCase() + e.slice(1).toLowerCase(), pos: c.slice(0, 3).map(Number) }));
}
export function molecule(parent, xyz, { scale = 1, names = true, name = 'Molecule' } = {}) {
  const atoms = parseXYZ(xyz), bonds = [], cov = e => COV[e] ?? 0.75;
  for (let i = 0; i < atoms.length; i++) for (let j = i + 1; j < atoms.length; j++) {
    const d = Math.hypot(...atoms[i].pos.map((c, k) => c - atoms[j].pos[k]));
    if (d < (cov(atoms[i].elem) + cov(atoms[j].elem)) * 1.15) bonds.push([i, j]);
  }
  const object = new THREE.Group(); object.name = name; parent.add(object);
  const c = atoms.reduce((s, a) => s.add(V(...a.pos)), V()).divideScalar(atoms.length || 1);
  const at = atoms.map(a => V(...a.pos).sub(c).multiplyScalar(scale)), r = a => (0.16 + 0.26 * cov(a.elem)) * scale, spheres = {};
  atoms.forEach((a, i) => {
    const rr = r(a), geo = spheres[rr] ??= new THREE.SphereGeometry(rr, 28, 18);
    part(object, geo, { pal: palOf(ELEM_PAL[a.elem] || 'dark'), tone: 'mid', pos: at[i].toArray(), name: a.elem });
  });
  const stick = new THREE.CylinderGeometry(0.07 * scale, 0.07 * scale, 1, 16), UP = V(0, 1, 0);
  for (const [i, j] of bonds) {
    const d = at[j].clone().sub(at[i]), m = part(object, stick, { pal: 'base', tone: 'lo', pos: at[i].clone().lerp(at[j], 0.5).toArray(), name: 'Bond' });
    m.scale.y = d.length(); m.quaternion.setFromUnitVectors(UP, d.normalize());
  }
  const labels = names ? atoms.map((a, i) => pin('mark', a.elem, object, () => object.position.clone().add(at[i]).add(V(0, r(a) + 0.16 * scale, 0)))) : [];
  return { object, labels, atoms, bonds };
}

// Multi-bar planar or 3D linkage: builds cylindrical rods for each [keyA, keyB, label?] link and pin bosses for each
// joint in joints = { key: [x, y, z?] }. update(joints) repositions every bar, pin, and label in one call.
export function linkage(parent, {
  joints = {},
  links = [],
  r = 0.028,
  pinR = 0.048,
  pinDepth = 0.09,
  z = 0,
  axes,
  pal = 'ink',
  pinPal = 'paper',
  tone = 'hi',
  name = 'Linkage',
} = {}) {
  const to = toOf(axes);
  const object = new THREE.Group(); object.name = name; parent.add(object);
  const barPal = palOf(pal), pPal = palOf(pinPal);
  const bars = links.map(([a, b, lab, linkPal]) => ({
    a, b, lab,
    mesh: rod(object, { r, pal: linkPal ? palOf(linkPal) : barPal, tone, name: lab || `${a}–${b}` }),
  }));
  const pinGeo = zAxis(cyl(pinR, pinDepth, 20));
  const pins = {};
  const jointKeys = [...new Set([...Object.keys(joints), ...links.flatMap(([a, b]) => [a, b])])];
  for (const k of jointKeys) {
    pins[k] = part(object, pinGeo, { pal: pPal, tone: 'mid', name: `Joint ${k}` });
  }
  let curJoints = { ...joints };
  const worldOf = k => {
    const p = curJoints[k];
    if (!p) return null;
    return p.isVector3 ? to(p.x, p.y, p.z) : to(p[0], p[1], p[2] ?? z);
  };
  const labels = [];
  for (const b of bars) {
    if (b.lab) {
      labels.push(pin('mark', b.lab, object, () => {
        const pa = worldOf(b.a), pb = worldOf(b.b);
        return pa && pb ? pa.clone().lerp(pb, 0.5).add(V(0, r * 3.5 + 0.08, 0)) : null;
      }));
    }
  }
  function update(nextJoints = curJoints) {
    curJoints = nextJoints;
    for (const k of jointKeys) {
      const wp = worldOf(k);
      if (wp && pins[k]) {
        pins[k].visible = true;
        pins[k].position.copy(wp);
        pins[k].userData.home.copy(wp);
      } else if (pins[k]) pins[k].visible = false;
    }
    for (const b of bars) {
      const pa = worldOf(b.a), pb = worldOf(b.b);
      if (pa && pb) b.mesh.set(pa, pb);
      else b.mesh.visible = false;
    }
  }
  update(joints);
  return { object, labels, bars: bars.map(b => b.mesh), pins, update };
}

// Batched multi-streamline field bundle with optional InstancedMesh direction cones (inspired by thebuggeddev/electromagnetism).
// Integrates x' = fn(x, y, z) by RK4 from each seed in `seeds` and updates all tubes + cones in place.
export function fieldLines(parent, fn, {
  axes,
  seeds = [[0, 0, 0]],
  dt = 0.04,
  steps = 64,
  radius = 0.015,
  color = 'blue',
  conesEvery = 0,
  coneRadius = radius * 2.4,
  coneLength = radius * 5.8,
  normalizeField = false,
  name = 'Field lines',
} = {}) {
  const map = toOf(axes);
  const pal = palOf(color);
  const object = new THREE.Group();
  object.name = name;
  parent.add(object);
  const tubes = seeds.map((_, idx) => {
    const geo = liveTube(steps, radius, 6);
    const mesh = part(object, geo, { pal, tone: 'mid', name: `${name} ${idx + 1}` });
    const pts = Array.from({ length: steps + 1 }, () => V());
    return { mesh, pts };
  });

  const maxConesPerLine = conesEvery > 0 ? Math.max(1, Math.floor(steps / conesEvery)) : 0;
  const maxCones = seeds.length * maxConesPerLine;
  let cones = null;
  const coneMat = new THREE.Matrix4(), coneQuat = new THREE.Quaternion(), coneScale = V(1, 1, 1), upV = V(0, 1, 0), dirV = V();
  if (maxCones > 0) {
    const cGeo = new THREE.ConeGeometry(coneRadius, coneLength, 12);
    cones = new THREE.InstancedMesh(cGeo, shadeMat(pal), maxCones);
    cones.userData = { tone: TONE.hi, baseTone: TONE.hi, part: name, home: V(), ex: V(), noSeam: true };
    cones.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    object.add(cones);
  }

  let curFn = fn, curSeeds = seeds;
  const stepDeriv = (f, p) => {
    const [vx = 0, vy = 0, vz = 0] = f(p[0], p[1], p[2]);
    if (!normalizeField) return [vx, vy, vz];
    const m = Math.hypot(vx, vy, vz);
    return m > 1e-9 ? [vx / m, vy / m, vz / m] : [0, 0, 0];
  };

  function update(nextFn = curFn, nextSeeds = curSeeds) {
    curFn = nextFn;
    curSeeds = nextSeeds;
    let coneIdx = 0;
    for (let li = 0; li < tubes.length; li++) {
      const tb = tubes[li];
      const s0 = curSeeds[li];
      if (!s0) { tb.mesh.visible = false; continue; }
      tb.mesh.visible = true;
      let y = s0.isVector3 ? [s0.x, s0.y, s0.z] : [s0[0], s0[1], s0[2] ?? 0];
      map(y[0], y[1], y[2], tb.pts[0]);
      for (let i = 1; i <= steps; i++) {
        const k1 = stepDeriv(curFn, y);
        const k2 = stepDeriv(curFn, [y[0] + 0.5 * dt * k1[0], y[1] + 0.5 * dt * k1[1], y[2] + 0.5 * dt * k1[2]]);
        const k3 = stepDeriv(curFn, [y[0] + 0.5 * dt * k2[0], y[1] + 0.5 * dt * k2[1], y[2] + 0.5 * dt * k2[2]]);
        const k4 = stepDeriv(curFn, [y[0] + dt * k3[0], y[1] + dt * k3[1], y[2] + dt * k3[2]]);
        y = [
          y[0] + (dt / 6) * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]),
          y[1] + (dt / 6) * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]),
          y[2] + (dt / 6) * (k1[2] + 2 * k2[2] + 2 * k3[2] + k4[2]),
        ];
        map(y[0], y[1], y[2], tb.pts[i]);
        if (cones && conesEvery > 0 && i % conesEvery === 0 && coneIdx < maxCones) {
          dirV.subVectors(tb.pts[i], tb.pts[i - 1]);
          if (dirV.lengthSq() > 1e-10) {
            coneQuat.setFromUnitVectors(upV, dirV.normalize());
            coneMat.compose(tb.pts[i], coneQuat, coneScale);
            cones.setMatrixAt(coneIdx++, coneMat);
          }
        }
      }
      tb.mesh.geometry.update(tb.pts);
    }
    if (cones) {
      cones.count = coneIdx;
      cones.instanceMatrix.needsUpdate = true;
    }
  }
  update(fn, seeds);
  return { object, labels: [], tubes: tubes.map(t => t.mesh), cones, update };
}

// Stateless InstancedMesh carrier beads/chevrons moving along a closed or open 3D polyline/curve r(u) for u in [0, 1]
// (inspired by thebuggeddev/electric-motor & spaceship signal/current pulses).
export function flowBeads(parent, pathOrFn, {
  axes,
  count = 16,
  radius = 0.032,
  color = 'ochre',
  shape = 'sphere',
  name = 'Flow beads',
} = {}) {
  const map = toOf(axes);
  const pal = palOf(color);
  const geo = shape === 'cone' ? new THREE.ConeGeometry(radius, radius * 2.4, 14) : new THREE.SphereGeometry(radius, 14, 10);
  const inst = new THREE.InstancedMesh(geo, shadeMat(pal), count);
  inst.name = name;
  inst.userData = { tone: TONE.hi, baseTone: TONE.hi, part: name, home: V(), ex: V(), noSeam: true };
  inst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  parent.add(inst);

  const samplePath = (src, u) => {
    const uu = ((u % 1) + 1) % 1;
    if (typeof src === 'function') return src(uu);
    if (Array.isArray(src) && src.length >= 2) {
      const f = uu * (src.length - 1);
      const i = Math.min(src.length - 2, Math.floor(f));
      const t = f - i;
      const rawA = src[i], rawB = src[i + 1];
      const a = rawA?.isVector3 ? [rawA.x, rawA.y, rawA.z] : rawA;
      const b = rawB?.isVector3 ? [rawB.x, rawB.y, rawB.z] : rawB;
      return [
        a[0] + (b[0] - a[0]) * t,
        a[1] + (b[1] - a[1]) * t,
        (a[2] ?? 0) + ((b[2] ?? 0) - (a[2] ?? 0)) * t,
      ];
    }
    return [0, 0, 0];
  };

  let curPath = pathOrFn;
  const p = V(), pNext = V(), dir = V(), upV = V(0, 1, 0), q = new THREE.Quaternion(), m4 = new THREE.Matrix4(), sc = V(1, 1, 1);

  function update(phaseOffset = 0, { path = curPath, visibleCount = count, scale = 1 } = {}) {
    curPath = path;
    const n = Math.max(0, Math.min(count, visibleCount));
    inst.count = n;
    sc.set(scale, scale, scale);
    for (let i = 0; i < n; i++) {
      const u = ((i / count + phaseOffset) % 1 + 1) % 1;
      point(map, samplePath(curPath, u), p);
      if (shape === 'cone') {
        point(map, samplePath(curPath, u + 0.01), pNext);
        dir.subVectors(pNext, p);
        if (dir.lengthSq() > 1e-10) q.setFromUnitVectors(upV, dir.normalize());
        else q.identity();
      } else {
        q.identity();
      }
      m4.compose(p, q, sc);
      inst.setMatrixAt(i, m4);
    }
    inst.instanceMatrix.needsUpdate = true;
  }
  update(0);
  return { object: inst, labels: [], update };
}

function makeHeadless2DContext(w, h, data) {
  const noop = () => {};
  return {
    canvas: { width: w, height: h },
    fillStyle: '#fbfbfa', strokeStyle: '#18181a', lineWidth: 1, font: '12px monospace',
    textAlign: 'left', textBaseline: 'alphabetic', globalAlpha: 1,
    save: noop, restore: noop, beginPath: noop, closePath: noop, moveTo: noop, lineTo: noop,
    arc: noop, quadraticCurveTo: noop, bezierCurveTo: noop, rect: noop, roundRect: noop,
    fill: noop, stroke: noop, strokeRect: noop, fillText: noop, strokeText: noop,
    setLineDash: noop, translate: noop, rotate: noop, scale: noop, setTransform: noop, clip: noop,
    clearRect() { data.fill(0); },
    fillRect() { if (data.length >= 4) data[3] = 255; },
    measureText: s => ({ width: String(s ?? '').length * 7 }),
  };
}

// Diegetic 2D-canvas-on-3D instrument screen, OLED, gauge, or reticle. Redraws purely from (state, t) so ?render
// seeking stays 100% stateless, and degrades cleanly to a DataTexture in headless Node checks.
export function canvasPlate(parent, drawFn, {
  axes,
  width = 1.2,
  height = 0.75,
  pxWidth = 256,
  pxHeight = 160,
  bezel = 0.04,
  pal = 'ink',
  screenBg = '#fbfbfa',
  tone = 'hi',
  pos = [0, 0, 0],
  rot,
  name = 'Readout plate',
} = {}) {
  const map = toOf(axes);
  const object = new THREE.Group();
  object.name = name;
  point(map, pos, object.position);
  if (rot) object.rotation.set(...rot);
  parent.add(object);

  if (bezel > 0) {
    part(object, box(width + bezel * 2, height + bezel * 2, bezel, Math.min(0.03, bezel * 0.45)), {
      pal: palOf(pal),
      tone,
      name: `${name} bezel`,
    });
  }

  let ctx = null, texture = null;
  if (typeof document !== 'undefined') {
    const cv = document.createElement('canvas');
    cv.width = pxWidth; cv.height = pxHeight;
    ctx = cv.getContext('2d');
    texture = new THREE.CanvasTexture(cv);
  } else if (typeof OffscreenCanvas !== 'undefined') {
    const cv = new OffscreenCanvas(pxWidth, pxHeight);
    ctx = cv.getContext('2d');
    texture = new THREE.CanvasTexture(cv);
  }
  if (!ctx || !texture) {
    const buf = new Uint8Array(pxWidth * pxHeight * 4);
    ctx = makeHeadless2DContext(pxWidth, pxHeight, buf);
    texture = new THREE.DataTexture(buf, pxWidth, pxHeight, THREE.RGBAFormat);
  }
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;

  const screenGeo = new THREE.PlaneGeometry(width, height);
  const screenMat = new THREE.MeshBasicMaterial({ map: texture, toneMapped: false });
  const screen = new THREE.Mesh(screenGeo, screenMat);
  screen.position.z = bezel > 0 ? bezel * 0.5 + 0.004 : 0;
  screen.userData = {
    tone: TONE[tone] ?? TONE.hi,
    baseTone: TONE[tone] ?? TONE.hi,
    idOff: 0.03,
    part: name,
    home: screen.position.clone(),
    ex: V(),
  };
  object.add(screen);

  function update(state = null, t = 0) {
    if (ctx) {
      ctx.save();
      if (screenBg) {
        ctx.fillStyle = screenBg;
        ctx.fillRect(0, 0, pxWidth, pxHeight);
      } else {
        ctx.clearRect(0, 0, pxWidth, pxHeight);
      }
      drawFn?.(ctx, { w: pxWidth, h: pxHeight, state, t });
      ctx.restore();
    }
    texture.needsUpdate = true;
  }
  update(null, 0);
  return { object, screen, texture, labels: [], update };
}

const BILLBOARD_SDF = `
  float billboardField(vec2 uv, float kind, float ph, float amp) {
    float tau = 6.28318530718;
    if (kind < 0.5) {
      // 'flame': tapered teardrop tongue with exact 1-period harmonic sway (loop-clean)
      float y = clamp(uv.y, 0.0, 1.0);
      float sway = (0.11 * sin(y * 7.0 - ph * tau) + 0.05 * sin(y * 13.0 - ph * tau * 2.0 + 1.3)) * y * amp;
      float halfW = mix(0.36, 0.015, pow(y, 0.82)) * smoothstep(0.0, 0.14, y) * max(0.25, amp);
      float dx = abs(uv.x - 0.5 - sway) / max(0.015, halfW);
      float dy = max(0.0, (y - 0.88) * 10.5);
      return max(dx, dy);
    }
    if (kind < 1.5) {
      // 'plume': scalloped 5-lobe cloud puff
      vec2 p = (uv - 0.5) * 2.25;
      float ang = atan(p.y, p.x);
      float r = length(p) / max(0.25, amp);
      float lobes = 0.84 + 0.12 * sin(ang * 5.0 + ph * tau) + 0.05 * cos(ang * 3.0 - ph * tau);
      return r / lobes;
    }
    // 'ring': concentric wave annulus (e.g. sonar, RF, ripple)
    vec2 p = (uv - 0.5) * 2.15;
    float rad = mix(0.22, 0.86, fract(ph));
    float halfBand = 0.085 * max(0.35, amp);
    return abs(length(p) - rad) / halfBand;
  }
`;

// Stateless cel-shaded procedural phenomenon plane ('flame', 'plume', 'ring') whose curved SDF silhouette
// writes directly into render.js's normal/ink pass via userData.normalMat so outlines wrap animated tongues/rings.
export function billboard(parent, {
  axes,
  kind = 'flame',
  width = 0.8,
  height = 1.1,
  color = 'red',
  tone = 'hi',
  pos = [0, 0, 0],
  rot,
  faceCamera = kind !== 'ring',
  name = 'Phenomenon',
} = {}) {
  const map = toOf(axes);
  const palName = palOf(color);
  const [topHex, midHex, darkHex] = PALETTE[palName] || PALETTE.red;
  const kindId = kind === 'plume' ? 1 : kind === 'ring' ? 2 : 0;

  const object = new THREE.Group();
  object.name = name;
  point(map, pos, object.position);
  if (rot) object.rotation.set(...rot);
  parent.add(object);

  const sharedPhase = { value: 0 };
  const sharedAmp = { value: 1 };
  const sharedKind = { value: kindId };

  const mat = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: {
      uTop: { value: new THREE.Color(topHex) },
      uMid: { value: new THREE.Color(midHex) },
      uDark: { value: new THREE.Color(darkHex) },
      uPhase: sharedPhase,
      uAmp: sharedAmp,
      uKind: sharedKind,
      uLit: { value: 0 },
      uOpacity: { value: 1 },
    },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      uniform vec3 uTop, uMid, uDark;
      uniform float uPhase, uAmp, uKind, uLit, uOpacity;
      varying vec2 vUv;
      ${BILLBOARD_SDF}
      void main() {
        float d = billboardField(vUv, uKind, uPhase, uAmp);
        if (d > 1.0 || uOpacity < 0.02) discard;
        vec3 c = d < 0.38 ? uTop : (d < 0.74 ? uMid : uDark);
        c = mix(c, uTop, uLit * 0.3);
        gl_FragColor = vec4(c, uOpacity);
        #include <colorspace_fragment>
      }
    `,
  });

  const cutoutNormalMat = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: {
      uTone: { value: TONE[tone] ?? TONE.hi },
      uPhase: sharedPhase,
      uAmp: sharedAmp,
      uKind: sharedKind,
    },
    vertexShader: `
      varying vec2 vUv; varying vec3 vN;
      void main() {
        vUv = uv;
        vN = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTone, uPhase, uAmp, uKind;
      varying vec2 vUv; varying vec3 vN;
      ${BILLBOARD_SDF}
      void main() {
        float d = billboardField(vUv, uKind, uPhase, uAmp);
        if (d > 1.0) discard;
        vec3 n = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0);
        gl_FragColor = vec4(n * 0.5 + 0.5, uTone);
      }
    `,
  });

  const geo = new THREE.PlaneGeometry(width, height);
  if (kind === 'ring' && !rot) geo.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.userData = {
    tone: TONE[tone] ?? TONE.hi,
    baseTone: TONE[tone] ?? TONE.hi,
    idOff: 0.04,
    part: name,
    home: V(),
    ex: V(),
    normalMat: cutoutNormalMat,
  };

  if (faceCamera) {
    const camLocal = V();
    mesh.onBeforeRender = (_r, _s, camera) => {
      if (!camera || !object.parent) return;
      camLocal.copy(camera.position);
      object.worldToLocal(camLocal);
      if (kind === 'flame') {
        mesh.rotation.set(0, Math.atan2(camLocal.x, camLocal.z), 0);
      } else {
        mesh.lookAt(camera.position);
      }
    };
  }
  object.add(mesh);

  function update(phaseVal = 0, { amp = 1, pos: nextPos, visible } = {}) {
    sharedPhase.value = phaseVal;
    sharedAmp.value = amp;
    if (nextPos) point(map, nextPos, object.position);
    if (visible !== undefined) object.visible = Boolean(visible);
  }

  return { object, mesh, labels: [], update };
}

// 3D paper-and-ink node-link graph renderer (3d-force-graph idioms rendered natively in Atlas stage/render passes).
// Supports 2D (mapped to XZ tabletop) and 3D (dim === 3) layouts, elevated curved link tubes, stateless t-pure
// flowBeads, optional E.asm() node registration, in-place edge state updates, and 1-hop neighborhood focus().
export function graph3D(parent, laidOut = {}, {
  E = null,
  scale = 0.014,
  yOffset = 0,
  nodeShape = 'box',
  nodeHeight = 0.22,
  edgeRadius = 0.034,
  arcLift = 0.32,
  flowEdges = null,
  flowCount = 3,
  flowColor = 'red',
  flowSpeed = 0.45,
  names = true,
  name = 'Graph',
} = {}) {
  const object = new THREE.Group();
  object.name = name;
  parent.add(object);

  const srcNodes = Array.isArray(laidOut.nodes) ? laidOut.nodes : [];
  const srcEdges = Array.isArray(laidOut.edges) ? laidOut.edges : [];
  const is3D = laidOut.dim === 3;
  const b = laidOut.bounds || {};
  const cx = Number.isFinite(b.width) ? (b.x || 0) + b.width * 0.5 : (srcNodes.reduce((s, n) => s + (n.x || 0), 0) / Math.max(1, srcNodes.length));
  const cy = Number.isFinite(b.height) ? (b.y || 0) + b.height * 0.5 : (srcNodes.reduce((s, n) => s + (n.y || 0), 0) / Math.max(1, srcNodes.length));
  const cz = is3D ? (Number.isFinite(b.depth) ? (b.z || 0) + b.depth * 0.5 : (srcNodes.reduce((s, n) => s + (n.z || 0), 0) / Math.max(1, srcNodes.length))) : 0;

  const toWorld = (px, py, pz = 0) => is3D
    ? [(px - cx) * scale, (py - cy) * scale + yOffset, (pz - cz) * scale]
    : [(px - cx) * scale, yOffset, (py - cy) * scale];

  const tonePalette = tone => {
    if (tone === 'danger' || tone === 'red') return 'red';
    if (tone === 'accent' || tone === 'ochre') return 'ochre';
    if (tone === 'ok' || tone === 'green') return 'green';
    if (tone === 'sky' || tone === 'blue') return 'blue';
    if (tone === 'paper') return 'paper';
    return 'paper';
  };

  const nodeMeshes = new Map();
  const nodePositions = new Map();
  const labels = [];

  for (const n of srcNodes) {
    const [wx, wy, wz] = toWorld(n.x || 0, n.y || 0, n.z || 0);
    nodePositions.set(n.id, [wx, wy, wz]);

    const holder = E && typeof E.asm === 'function'
      ? E.asm(n.id, object, { title: n.label || n.id, sub: n.sub || '' })
      : object;
    const nw = Math.max(0.28, (n.w || 84) * scale * 0.85);
    const nd = Math.max(0.22, (n.h || 32) * scale * 0.95);
    const nh = Math.max(0.12, n.height3d ?? nodeHeight);
    const shape = n.shape || nodeShape;
    let geo;
    if (shape === 'sphere') {
      geo = new THREE.SphereGeometry(Math.max(0.16, (n.r || 18) * scale * 0.7), 20, 14);
    } else if (shape === 'cyl') {
      geo = cyl(Math.max(0.16, nw * 0.45), nh, 20);
    } else {
      geo = box(nw, nh, nd, Math.min(0.04, nh * 0.2));
    }

    const pal = palOf(n.color || tonePalette(n.tone));
    const mesh = part(holder, geo, { pal, tone: 'hi', pos: [wx, wy + (shape === 'sphere' ? 0 : nh * 0.5), wz], name: n.label || n.id });
    mesh.material = mesh.material.clone();
    mesh.userData.basePal = pal;
    nodeMeshes.set(n.id, mesh);

    if (names) {
      const lift = shape === 'sphere' ? Math.max(0.26, (n.r || 18) * scale * 0.9) : nh + 0.18;
      labels.push(pin('part', n.label || n.id, mesh, () => V(wx, wy + lift, wz)));
    }
  }

  const edgeGroup = new THREE.Group();
  edgeGroup.name = `${name} edges`;
  object.add(edgeGroup);

  const safeRadius = Math.max(0.032, edgeRadius);
  const edgeMeshes = new Map();
  const beads = new Map();
  const flowSet = flowEdges === true ? null : (Array.isArray(flowEdges) ? new Set(flowEdges) : new Set());

  for (const e of srcEdges) {
    const aPos = nodePositions.get(e.from);
    const bPos = nodePositions.get(e.to);
    if (!aPos || !bPos) continue;

    const samples = 20;
    const curvePts = [];
    const baseLift = (nodeShape === 'sphere' ? 0 : nodeHeight * 0.5);

    if (e.from === e.to) {
      // Clean raised self-loop so liveTube never encounters zero-length tangents
      const rLoop = Math.max(0.28, arcLift);
      for (let i = 0; i <= samples; i++) {
        const ang = (i / samples) * Math.PI * 2;
        curvePts.push([
          aPos[0] + Math.cos(ang) * rLoop * 0.65,
          aPos[1] + baseLift + Math.sin(ang) * rLoop * 0.4 + rLoop * 0.55,
          aPos[2] + Math.sin(ang) * rLoop * 0.55,
        ]);
      }
    } else {
      const midLift = e.arcLift ?? (e.reversed ? arcLift * 1.6 : arcLift);
      const rawPts = Array.isArray(e.points) && e.points.length >= 2
        ? e.points.map(p => toWorld(p[0], p[1], p[2] || 0))
        : [aPos, bPos];
      const pStart = rawPts[0];
      const pEnd = rawPts[rawPts.length - 1];
      const dist = Math.hypot(pEnd[0] - pStart[0], pEnd[1] - pStart[1], pEnd[2] - pStart[2]);

      if (dist < 1e-4) {
        for (let i = 0; i <= samples; i++) {
          const u = i / samples;
          curvePts.push([aPos[0] + u * 0.2, aPos[1] + baseLift + Math.sin(u * Math.PI) * 0.2, aPos[2]]);
        }
      } else {
        const ctrl = rawPts.map((p, idx) => {
          const u = idx / (rawPts.length - 1);
          const lift = Math.sin(u * Math.PI) * midLift;
          return V(p[0], p[1] + baseLift + lift, p[2]);
        });
        if (ctrl.length === 2) {
          const mx = (ctrl[0].x + ctrl[1].x) * 0.5;
          const my = (ctrl[0].y + ctrl[1].y) * 0.5 + midLift;
          const mz = (ctrl[0].z + ctrl[1].z) * 0.5 + (e.reversed ? midLift * 0.7 : 0);
          ctrl.splice(1, 0, V(mx, my, mz));
        }
        const spline = new THREE.CatmullRomCurve3(ctrl);
        for (let i = 0; i <= samples; i++) {
          const sp = spline.getPoint(i / samples);
          curvePts.push([sp.x, sp.y, sp.z]);
        }
      }
    }

    const edgeColor = e.color || (e.tone === 'danger' ? 'red' : e.tone === 'accent' ? 'ochre' : 'grey');
    const { mesh, pts } = tube(edgeGroup, samples, safeRadius, edgeColor, e.id);
    mesh.material = mesh.material.clone();
    mesh.material.transparent = true;
    mesh.material.opacity = 1;
    for (let i = 0; i <= samples; i++) pts[i].set(curvePts[i][0], curvePts[i][1], curvePts[i][2]);
    mesh.geometry.update(pts);
    mesh.userData.baseTone = TONE.mid;
    mesh.userData.tone = TONE.mid;
    if (e.hidden) mesh.visible = false;
    edgeMeshes.set(e.id, { mesh, edge: e, curvePts, baseColor: edgeColor });

    const wantsFlow = flowEdges === true || (flowSet && flowSet.has(e.id));
    if (wantsFlow || e.allowFlow) {
      const fb = flowBeads(edgeGroup, curvePts, {
        count: e.flowCount ?? flowCount,
        radius: safeRadius * 1.45,
        color: e.flowColor || (e.tone === 'danger' ? 'red' : flowColor),
        shape: 'cone',
        name: `${e.id} flow`,
      });
      fb.object.visible = Boolean(wantsFlow && !e.hidden);
      beads.set(e.id, fb);
    }
  }

  function applyMatPalette(mat, colName) {
    const pal = PALETTE[palOf(colName)] || PALETTE.paper;
    if (mat?.uniforms?.uTop?.value?.set) {
      mat.uniforms.uTop.value.set(pal[0]);
      mat.uniforms.uLight?.value?.set?.(pal[1]);
      mat.uniforms.uDark?.value?.set?.(pal[2]);
    } else if (mat?.color?.set) {
      mat.color.set(pal[1]);
    }
  }

  function applyEdgeColor(entry, colName) {
    applyMatPalette(entry.mesh.material, colName);
  }

  function setNodeColor(nodeId, colName) {
    const mesh = nodeMeshes.get(nodeId);
    if (!mesh) return;
    applyMatPalette(mesh.material, colName);
  }

  function setEdgeState(edgeId, { visible, color, flow, tone } = {}) {
    const entry = edgeMeshes.get(edgeId);
    if (!entry) return;
    if (visible !== undefined) entry.mesh.visible = Boolean(visible);
    if (color !== undefined) applyEdgeColor(entry, color);
    if (tone !== undefined) {
      entry.mesh.userData.baseTone = TONE[tone] ?? tone;
      entry.mesh.userData.tone = TONE[tone] ?? tone;
    }
    const fb = beads.get(edgeId);
    if (fb && (flow !== undefined || visible !== undefined)) {
      const nextVis = (visible === undefined ? entry.mesh.visible : Boolean(visible)) && (flow === undefined ? fb.object.visible : Boolean(flow));
      fb.object.visible = nextVis;
    }
  }

  function focus(nodeId = null, { hops = 1, directed = false } = {}) {
    if (!nodeId || !nodeMeshes.has(nodeId)) {
      if (E && typeof E.setIsolate === 'function') E.setIsolate(null);
      for (const mesh of nodeMeshes.values()) {
        mesh.userData.tone = mesh.userData.baseTone ?? TONE.hi;
      }
      for (const entry of edgeMeshes.values()) {
        entry.mesh.userData.tone = entry.mesh.userData.baseTone ?? TONE.mid;
        if (entry.mesh.material?.uniforms?.uOpacity) entry.mesh.material.uniforms.uOpacity.value = 1;
        entry.mesh.material.opacity = 1;
      }
      return { center: null, nodes: [...nodeMeshes.keys()], edges: [...edgeMeshes.keys()] };
    }

    const nb = neighborhood(laidOut, nodeId, { hops, directed });
    const nodeSet = new Set(nb.nodes);
    const edgeSet = new Set(nb.edges.map(e => e.id));

    if (E && typeof E.setIsolate === 'function') {
      E.setIsolate({ keys: nb.nodes, mode: 'wash' });
    }
    for (const [id, mesh] of nodeMeshes.entries()) {
      mesh.userData.tone = id === nodeId ? TONE.lit : (nodeSet.has(id) ? TONE.hi : TONE.faint);
    }
    for (const [eid, entry] of edgeMeshes.entries()) {
      const active = edgeSet.has(eid);
      entry.mesh.userData.tone = active ? TONE.hi : TONE.faint;
      const op = active ? 1 : 0.24;
      if (entry.mesh.material?.uniforms?.uOpacity) entry.mesh.material.uniforms.uOpacity.value = op;
      entry.mesh.material.opacity = op;
    }
    return nb;
  }

  function update(t = 0) {
    const phaseVal = ((Number(t) || 0) * flowSpeed) % 1;
    for (const fb of beads.values()) {
      if (fb.object.visible) fb.update(phaseVal);
    }
  }

  return { object, nodeMeshes, edgeMeshes, beads, labels, update, focus, setEdgeState, setNodeColor };
}
