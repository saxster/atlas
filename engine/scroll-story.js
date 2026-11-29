// engine/scroll-story.js — Pure-leaf scroll-driven story primitives (P = k + f, at, ramp, win, cam, prefers-reduced-motion snap).
// Zero Three.js dependencies; works identically in Node unit tests and browser scroll containers.

export const clamp01 = x => (x <= 0 ? 0 : x >= 1 ? 1 : x);

export function smoothstep(x) {
  const t = clamp01(x);
  return t * t * (3 - 2 * t);
}

/** Continuous scroll progress P = k + f from section rectangles and viewport trigger line. */
export function scrollProgress(sectionTops, viewportHeight, triggerFraction = 0.5) {
  if (!Array.isArray(sectionTops) || sectionTops.length === 0) return 0;
  if (sectionTops.length === 1) return 0;
  const triggerY = viewportHeight * triggerFraction;
  for (let k = 0; k < sectionTops.length - 1; k++) {
    const a = sectionTops[k];
    const b = sectionTops[k + 1];
    if (triggerY <= a) return k;
    if (triggerY < b) {
      const span = Math.max(1e-6, b - a);
      return k + clamp01((triggerY - a) / span);
    }
  }
  return sectionTops.length - 1;
}

/** Returns 0 before beat a, smoothly ramps to 1 at beat b. */
export function ramp(P, a, b, { smooth = true } = {}) {
  if (b <= a) return P >= a ? 1 : 0;
  const raw = clamp01((P - a) / (b - a));
  return smooth ? smoothstep(raw) : raw;
}

/** Convenience alias: 1 once P passes beat k (with optional transition width). */
export function at(P, k, width = 0.35) {
  return ramp(P, k - width * 0.5, k + width * 0.5);
}

/** Bell-like window active strictly inside [a, b], fading smoothly at edges. */
export function win(P, a, b, edge = 0.15) {
  if (b <= a) return 0;
  const e = Math.min(edge, (b - a) * 0.45);
  return ramp(P, a, a + e) * (1 - ramp(P, b - e, b));
}

/** Interpolates numeric camera pose keyframes indexed by beat P. */
export function cam(P, keyframes = []) {
  if (!Array.isArray(keyframes) || keyframes.length === 0) {
    return { target: [0, 0, 0], az: 0, el: 0, dist: 6, fov: 22 };
  }
  const sorted = [...keyframes].sort((a, b) => (a.p ?? 0) - (b.p ?? 0));
  if (P <= (sorted[0].p ?? 0)) return clonePose(sorted[0]);
  const last = sorted[sorted.length - 1];
  if (P >= (last.p ?? sorted.length - 1)) return clonePose(last);
  for (let i = 0; i < sorted.length - 1; i++) {
    const k0 = sorted[i];
    const k1 = sorted[i + 1];
    const p0 = k0.p ?? i;
    const p1 = k1.p ?? (i + 1);
    if (P >= p0 && P <= p1) {
      const u = smoothstep(clamp01((P - p0) / Math.max(1e-6, p1 - p0)));
      const t0 = k0.target || [0, 0, 0];
      const t1 = k1.target || [0, 0, 0];
      return {
        target: [
          t0[0] + (t1[0] - t0[0]) * u,
          t0[1] + (t1[1] - t0[1]) * u,
          t0[2] + (t1[2] - t0[2]) * u,
        ],
        az: (k0.az ?? 0) + ((k1.az ?? 0) - (k0.az ?? 0)) * u,
        el: (k0.el ?? 0) + ((k1.el ?? 0) - (k0.el ?? 0)) * u,
        dist: (k0.dist ?? 6) + ((k1.dist ?? 6) - (k0.dist ?? 6)) * u,
        fov: (k0.fov ?? 22) + ((k1.fov ?? 22) - (k0.fov ?? 22)) * u,
      };
    }
  }
  return clonePose(last);
}

function clonePose(k) {
  return {
    target: Array.isArray(k.target) ? [...k.target] : [0, 0, 0],
    az: k.az ?? 0,
    el: k.el ?? 0,
    dist: k.dist ?? 6,
    fov: k.fov ?? 22,
  };
}

/** Under prefers-reduced-motion, snaps continuous P to the nearest integer beat. */
export function snapReducedMotion(P, reduced) {
  return reduced ? Math.round(P) : P;
}

/** Browser controller binding section elements + sticky stage renderer + window.scrollyRender(P). */
export function createScrollStory({
  sections = [],
  render = () => {},
  triggerFraction = 0.5,
  reducedMotion = null,
} = {}) {
  const isReduced = () => {
    if (typeof reducedMotion === 'boolean') return reducedMotion;
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
    return false;
  };
  let currentP = 0;
  let raf = 0;

  function applyProgress(rawP) {
    const maxP = Math.max(0, sections.length - 1);
    const clamped = Math.max(0, Math.min(maxP, Number(rawP) || 0));
    currentP = snapReducedMotion(clamped, isReduced());
    render(currentP, {
      beat: Math.round(currentP),
      at: (k, w) => at(currentP, k, w),
      ramp: (a, b, o) => ramp(currentP, a, b, o),
      win: (a, b, e) => win(currentP, a, b, e),
    });
    return currentP;
  }

  function measureAndRender() {
    if (typeof window === 'undefined') return currentP;
    const tops = sections.map(el => el.getBoundingClientRect().top);
    const rawP = scrollProgress(tops, window.innerHeight || 800, triggerFraction);
    return applyProgress(rawP);
  }

  const onScroll = () => {
    if (raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      measureAndRender();
    });
  };

  if (typeof window !== 'undefined') {
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    window.scrollyRender = (p) => applyProgress(p);
    window.__scrollyMeta = { beats: sections.length };
  }

  applyProgress(0);

  return {
    getProgress: () => currentP,
    renderAt: applyProgress,
    destroy() {
      if (raf) cancelAnimationFrame(raf);
      if (typeof window !== 'undefined') {
        window.removeEventListener('scroll', onScroll);
        window.removeEventListener('resize', onScroll);
      }
    },
  };
}
