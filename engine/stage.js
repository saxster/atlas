// The stage: one chapter's world drawn on a canvas and posed by a page position s (2.5 is halfway from page 2 to
// page 3), with everything the reader does to the figure itself: hover lights a thing, a click or tap breaks it down,
// drag turns the camera, shift-drag pans. The book (book.js) puts pages, text and controls around it; a textbook's
// widget (adapters/kym-live.js) mounts it alone. The caller owns time: it calls step() once per frame.
import { createEngine, MEDIUMS, QUIRKS, DEFAULT_QUIRK, QUIRK_PRESETS, resolveQuirk } from './render.js';
import { frameAssemblies, separateLabels, autoFrameCamera } from './framing.js';
import { themeScene, setLiveAccent } from './parts.js';
import { ACCENT_SWATCHES, deriveAccentTokens, applyAccentTokens, mountSwatchBar, mountVoiceBar, applyVoice } from './theme.js';
import { VOICES, VOICE_IDS, resolveVoice } from './voices.js';
import { wireModeBar, ensureInkChromeDefs } from './diegetic.js';

export { wireModeBar, ensureInkChromeDefs, mountSwatchBar, mountVoiceBar, autoFrameCamera };
import {
  TAU, clamp01, clamp, lerp, fract, mod, smooth, smoothstep, ease,
  phase, win, warpTime, spring, settleShake, squashStretch, eases,
  hash, rand, rrange, loopNoise,
  planArea, planBounds, planPose, logFovLerp, glide,
  cubicBezier, bez, rubberband, projectMomentum, stagger, dwell, pingPong, anticipate, followThrough, pulseBeat, posterizeTime,
  camDolly, camZoom, camOrbit, camCrane, camDollyZoom, camHandheld,
  settledFlowPhase, createMotionGovernor, sharedAnchorDelta,
  sCurveIndex, snapLogStop, eventKeyframes,
  MOTION_FEELS, MOTION_PRESETS, SPRING_PRESETS, springFromDurationBounce, normalizeMotionFeel, applyMotionFeel,
  stepSpring, areaSquash, leadFollowAxes, sizeWeightedPull,
  timeline, createFixedStepper, stepFixed, defineParamSchema, validateParams, fuzzParamSamples,
} from './motion.js';

export {
  MEDIUMS, QUIRKS, DEFAULT_QUIRK, QUIRK_PRESETS, resolveQuirk,
  TAU, clamp01, clamp, lerp, fract, mod, smooth, smoothstep, ease,
  phase, win, warpTime, spring, settleShake, squashStretch, eases,
  hash, rand, rrange, loopNoise,
  planArea, planBounds, planPose, logFovLerp, glide,
  cubicBezier, bez, rubberband, projectMomentum, stagger, dwell, pingPong, anticipate, followThrough, pulseBeat, posterizeTime,
  camDolly, camZoom, camOrbit, camCrane, camDollyZoom, camHandheld,
  settledFlowPhase, createMotionGovernor, sharedAnchorDelta,
  sCurveIndex, snapLogStop, eventKeyframes,
  MOTION_FEELS, MOTION_PRESETS, SPRING_PRESETS, springFromDurationBounce, normalizeMotionFeel, applyMotionFeel,
  stepSpring, areaSquash, leadFollowAxes, sizeWeightedPull,
  timeline, createFixedStepper, stepFixed, defineParamSchema, validateParams, fuzzParamSamples,
};

// Godot-inspired typed event bus for decoupling audio, evidence tracking, undo, and overlays.
export function createSignalBus() {
  const listeners = new Map();
  const on = (type, fn) => {
    if (!type || typeof fn !== 'function') return () => {};
    let set = listeners.get(type);
    if (!set) { set = new Set(); listeners.set(type, set); }
    set.add(fn);
    return () => off(type, fn);
  };
  const off = (type, fn) => {
    const set = listeners.get(type);
    if (!set) return;
    set.delete(fn);
    for (const l of set) {
      if (l._orig === fn) set.delete(l);
    }
    if (set.size === 0) listeners.delete(type);
  };
  const once = (type, fn) => {
    if (typeof fn !== 'function') return () => {};
    const wrap = payload => { off(type, wrap); fn(payload); };
    wrap._orig = fn;
    return on(type, wrap);
  };
  const emit = (type, payload = undefined) => {
    const set = listeners.get(type);
    if (!set || set.size === 0) return 0;
    let count = 0;
    for (const fn of [...set]) {
      fn(payload);
      count++;
    }
    return count;
  };
  const clear = (type = null) => {
    if (type) listeners.delete(type);
    else listeners.clear();
  };
  const listenerCount = type => listeners.get(type)?.size || 0;
  return { on, once, off, emit, clear, listenerCount };
}

// Live playback lifecycle tracker: responds dynamically to prefers-reduced-motion changes,
// document.hidden tab visibility changes, and optional IntersectionObserver visibility on targetEl.
export function bindPlaybackLifecycle({ targetEl = null, getReducedExtra = () => false, onChange = null } = {}) {
  const mq = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
  let hidden = typeof document !== 'undefined' ? !!document.hidden : false;
  let visible = true;
  let reduced = Boolean(mq?.matches || getReducedExtra?.());
  let lastKey = `${reduced}|${hidden}|${visible}`;

  const snapshot = () => ({
    reduced,
    hidden,
    visible,
    active: !reduced && !hidden && visible,
  });

  const sync = () => {
    reduced = Boolean(mq?.matches || getReducedExtra?.());
    hidden = typeof document !== 'undefined' ? !!document.hidden : false;
    const key = `${reduced}|${hidden}|${visible}`;
    if (key !== lastKey) {
      lastKey = key;
      onChange?.(snapshot());
    }
    return snapshot();
  };

  const onMq = () => sync();
  if (mq?.addEventListener) mq.addEventListener('change', onMq);
  else if (mq?.addListener) mq.addListener(onMq);

  const onVis = () => sync();
  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVis);

  let io = null;
  if (targetEl && typeof IntersectionObserver !== 'undefined') {
    io = new IntersectionObserver(([entry]) => {
      if (!entry) return;
      visible = entry.isIntersecting;
      sync();
    });
    io.observe(targetEl);
  }

  return {
    get reduced() { return Boolean(mq?.matches || getReducedExtra?.()); },
    get hidden() { return typeof document !== 'undefined' ? !!document.hidden : false; },
    get visible() { return visible; },
    get active() { return !this.reduced && !this.hidden && visible; },
    sync,
    destroy() {
      if (mq?.removeEventListener) mq.removeEventListener('change', onMq);
      else if (mq?.removeListener) mq.removeListener(onMq);
      if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVis);
      io?.disconnect();
    },
  };
}

// Pure skew-line closest-point solver for camera-angle-invariant 1D rail/axis dragging.
// Given camera ray (rayOrigin, rayDir) and axis (axisOrigin, axisVec), returns { s, sWorld, tRay }
// where axisPt = axisOrigin + s * axisVec, or null when nearly collinear or behind the camera (tRay <= 0).
export function rayAxisClosest(rayOrigin, rayDir, axisOrigin, axisVec) {
  const dLen = Math.hypot(rayDir[0], rayDir[1], rayDir[2]);
  const L = Math.hypot(axisVec[0], axisVec[1], axisVec[2]);
  if (dLen < 1e-9 || L < 1e-9) return null;
  const dx = rayDir[0] / dLen, dy = rayDir[1] / dLen, dz = rayDir[2] / dLen;
  const ux = axisVec[0] / L, uy = axisVec[1] / L, uz = axisVec[2] / L;
  const wx = rayOrigin[0] - axisOrigin[0], wy = rayOrigin[1] - axisOrigin[1], wz = rayOrigin[2] - axisOrigin[2];
  const b = dx * ux + dy * uy + dz * uz;
  const denom = 1 - b * b;
  if (denom < 1e-4) return null;
  const wu = wx * ux + wy * uy + wz * uz;
  const wd = wx * dx + wy * dy + wz * dz;
  const sWorld = (wu - b * wd) / denom;
  const tRay = (b * wu - wd) / denom;
  if (tRay <= 1e-3) return null;
  return { s: sWorld / L, sWorld, tRay };
}

// Advances a damped/loaded draggable one dt step toward d.targetValue.
// Accepts d.load as a custom function (target, cur, dt) => next, a numeric time-constant in seconds,
// or an analytical spring config object `{ omega, zeta }` / `{ duration, bounce }`.
export function stepDraggableLoad(d, dt) {
  if (!d?.load || d.targetValue === null || d.targetValue === undefined || d.value === null || d.value === undefined) return null;
  if (typeof d.load === 'function') return d.load(d.targetValue, d.value, dt);
  if (typeof d.load === 'object') {
    if (typeof d.targetValue === 'number' && typeof d.value === 'number') {
      const s = { x: d.value, v: d._vel || 0 };
      const moving = stepSpring(s, d.targetValue, d.load, dt);
      d._vel = moving ? s.v : 0;
      return s.x;
    }
    if (Array.isArray(d.targetValue) && Array.isArray(d.value)) {
      if (!Array.isArray(d._velArr) || d._velArr.length !== d.targetValue.length) {
        d._velArr = new Array(d.targetValue.length).fill(0);
      }
      return d.targetValue.map((tv, i) => {
        const s = { x: d.value[i] ?? tv, v: d._velArr[i] || 0 };
        const moving = stepSpring(s, tv, d.load, dt);
        d._velArr[i] = moving ? s.v : 0;
        return s.x;
      });
    }
    return d.targetValue;
  }
  const tau = Math.max(0.015, Number(d.load) || 0.15);
  const a = 1 - Math.exp(-Math.max(0, dt) / tau);
  if (typeof d.targetValue === 'number' && typeof d.value === 'number') {
    return d.value + (d.targetValue - d.value) * a;
  }
  if (Array.isArray(d.targetValue) && Array.isArray(d.value)) {
    return d.targetValue.map((tv, i) => (d.value[i] ?? tv) + (tv - (d.value[i] ?? tv)) * a);
  }
  return d.targetValue;
}

export function mountMediumBar(anchorEl, figure, getStage, { initialMedium = null, place = 'after', onChange = null, pill: usePill = true } = {}) {
  if (!figure.mediums?.length || !anchorEl) return null;
  const labels = {
    'paper-ink': 'Textbook',
    ciechanow: 'Mechanism',
    'pencil-wash': 'Sketchbook',
    moebius: 'Ligne-claire',
    risograph: 'Risograph',
  };
  let cur = initialMedium || figure.medium || figure.mediums[0] || 'pencil-wash';
  const bar = document.createElement('div');
  bar.className = 'mode mediumbar';
  bar.setAttribute('role', 'group');
  bar.setAttribute('aria-label', 'Visual medium');
  bar.innerHTML = figure.mediums.map(m => `<button type="button" data-medium="${m}" aria-pressed="${m === cur}">${labels[m] || m}</button>`).join('');
  if (place === 'before') anchorEl.before(bar);
  else anchorEl.after(bar);
  const pill = usePill ? wireModeBar(bar) : null;
  const apply = m => {
    cur = m;
    bar.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.medium === cur)));
    pill?.sync();
    document.documentElement.dataset.medium = cur;
    getStage()?.setMedium?.(cur);
    onChange?.(cur);
  };
  bar.addEventListener('click', e => {
    const b = e.target.closest('[data-medium]');
    if (b) apply(b.dataset.medium);
  });
  return { el: bar, apply, get medium() { return cur; }, destroy() { pill?.destroy?.(); bar.remove(); } };
}

export function mountQuirkBar(anchorEl, figure, getStage, { initialQuirk = null, place = 'after', onChange = null, pill: usePill = true } = {}) {
  if (!anchorEl) return null;
  const list = Array.isArray(figure?.quirks) && figure.quirks.length ? figure.quirks : QUIRKS;
  let cur = resolveQuirk(initialQuirk || figure?.quirk || DEFAULT_QUIRK).id;
  const bar = document.createElement('div');
  bar.className = 'mode quirkbar';
  bar.setAttribute('role', 'group');
  bar.setAttribute('aria-label', 'Design quirk spectrum (Bland to Wild & Whacky)');
  bar.innerHTML = list.map(q => {
    const p = resolveQuirk(q);
    return `<button type="button" data-quirk="${p.id}" aria-pressed="${p.id === cur}" title="${p.summary}">${p.label}</button>`;
  }).join('');
  if (place === 'before') anchorEl.before(bar);
  else anchorEl.after(bar);
  const pill = usePill ? wireModeBar(bar) : null;
  const apply = q => {
    const p = resolveQuirk(q);
    cur = p.id;
    bar.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.quirk === cur)));
    pill?.sync();
    if (typeof document !== 'undefined') {
      document.documentElement.dataset.quirk = cur;
      document.documentElement.dataset.medium = p.medium;
    }
    getStage()?.setQuirk?.(cur);
    onChange?.(cur, p);
  };
  bar.addEventListener('click', e => {
    const b = e.target.closest('[data-quirk]');
    if (b) apply(b.dataset.quirk);
  });
  return { el: bar, apply, get quirk() { return cur; }, destroy() { pill?.destroy?.(); bar.remove(); } };
}

export function mountShareButton(anchorEl, shareUrl, cls = 'again sharebtn', syncUrl = null) {
  if (!anchorEl) return null;
  const shareB = document.createElement('button');
  shareB.type = 'button';
  shareB.className = cls;
  shareB.id = 'share';
  shareB.textContent = 'Copy link';
  anchorEl.after(shareB);
  let resetTimer = 0;
  shareB.onclick = () => {
    const url = shareUrl();
    if (syncUrl) syncUrl();
    else history.replaceState(null, '', url);
    navigator.clipboard?.writeText(url).catch(() => {});
    shareB.textContent = 'Copied link';
    if (resetTimer) clearTimeout(resetTimer);
    resetTimer = setTimeout(() => { shareB.textContent = 'Copy link'; }, 1400);
  };
  return shareB;
}

export function mountCutBar(anchorEl, figure, getStage, { initialMode = null, place = 'after', onChange = null, pill: usePill = true } = {}) {
  if (!figure.cuts?.length || !anchorEl) return null;
  let cutMode = initialMode || 'solid';
  let userOverrode = initialMode !== null;
  const cutBar = document.createElement('div');
  cutBar.className = 'mode cutbar';
  cutBar.id = 'cuts';
  cutBar.setAttribute('role', 'group');
  cutBar.setAttribute('aria-label', 'Cutaway mode');
  const labels = { solid: 'Solid', xray: 'X-ray', section: 'Section' };
  cutBar.innerHTML = figure.cuts.map(c => `<button type="button" data-cut="${c}" aria-pressed="${c === cutMode}">${labels[c] || c}</button>`).join('');
  if (place === 'before') anchorEl.before(cutBar);
  else anchorEl.after(cutBar);
  const pill = usePill ? wireModeBar(cutBar) : null;
  const syncButtons = m => {
    cutMode = m;
    cutBar.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.cut === cutMode)));
    pill?.sync();
  };
  const apply = (c, fromUser = true) => {
    userOverrode = fromUser;
    syncButtons(c);
    const S = getStage();
    if (S) {
      S.cutOverride = userOverrode ? cutMode : null;
      const cp = figure.cutPlane || [0, 0, -1, 0];
      S.E.setXray(cutMode === 'xray' ? 1 : 0, figure.xrayKeys || null);
      S.E.setCutaway(cutMode === 'section' ? cp : null, figure.cutKeys || null, { poche: Math.abs(cp[1] || 0) > 0.5 });
    }
    if (onChange) onChange(cutMode, userOverrode);
  };
  cutBar.addEventListener('click', e => {
    const b = e.target.closest('[data-cut]'); if (!b) return;
    apply(b.dataset.cut, true);
  });
  return {
    el: cutBar,
    apply,
    syncFromLook(look) {
      if (userOverrode) return;
      const isCutY = look.cutY !== undefined && look.cutY < (figure.cutOpenY ?? 9.9);
      const next = (look.section > 0.5 || isCutY) ? 'section' : look.xray > 0.5 ? 'xray' : 'solid';
      if (next !== cutMode) syncButtons(next);
    },
    reset() {
      userOverrode = false;
      const S = getStage();
      if (S) S.cutOverride = null;
    },
    destroy() { pill?.destroy?.(); cutBar.remove(); },
    get mode() { return cutMode; },
    get overridden() { return userOverrode; },
  };
}

// draggable(target, { axes?, plane?, axis?, load?, constrain?, onDrag?, onStart?, onEnd?, onReset?, anchor?, pad?, autoMove? })
// Makes any 3D mesh, vector, arrow or group directly grabbable on the canvas.
// - axes: optional prims.axes instance; when given, constrain/onDrag/axis work in data coordinates [x, y, z].
// - plane: 'xy' (default), 'xz', 'yz', 'camera', [nx, ny, nz] normal, or THREE.Plane.
// - axis: { origin: [x,y,z], dir: [dx,dy,dz], min?, max? } camera-invariant 1D rail projection (never blows up edge-on).
// - load(targetPt, curPt, dt): optional damped resistance filter (e.g. Lenz eddy drag or spring load) stepped each frame.
// - constrain(pt): maps raw [x, y, z] to constrained [x, y, z] (e.g. snapping to a curve y = f(x)).
// - onDrag(pt, worldPt): called as the reader drags the handle in 3D.
export function draggable(target, opts = {}) {
  const obj = target?.object || target;
  if (!obj) throw new Error('draggable: missing target mesh or object');
  const spec = {
    obj,
    target,
    axes: opts.axes || null,
    plane: opts.plane || null,
    axis: opts.axis || null,
    load: opts.load || null,
    constrain: opts.constrain || null,
    onDrag: opts.onDrag || null,
    onStart: opts.onStart || null,
    onEnd: opts.onEnd || null,
    onReset: opts.onReset || null,
    anchor: opts.anchor || null,
    pad: opts.pad ?? 28,
    autoMove: opts.autoMove ?? true,
    active: false,
    value: null,
    targetValue: null,
    _vel: 0,
    _velArr: null,
    rubberOffset: 0,
    _wasRubber: false,
    get() {
      return spec.value;
    },
    set(pt) {
      spec.targetValue = null;
      spec._vel = 0;
      spec._velArr = null;
      spec.rubberOffset = 0;
      return spec.project(pt);
    },
    project(pt, worldPt = null) {
      let p = Array.isArray(pt) ? [...pt] : pt?.isVector3 ? [pt.x, pt.y, pt.z] : pt;
      if (spec.axis && typeof p === 'number') {
        p = clamp(p, spec.axis.min ?? -Infinity, spec.axis.max ?? Infinity);
      }
      if (spec.constrain) p = spec.constrain(p);
      spec.value = p;
      if (spec.autoMove && !obj.userData?.arrow) {
        if (spec.axis && typeof p === 'number' && obj.position) {
          const ao = spec.axis.origin || [0, 0, 0], ad = spec.axis.dir || [1, 0, 0];
          obj.position.set(ao[0] + p * ad[0], ao[1] + p * ad[1], (ao[2] ?? 0) + p * (ad[2] ?? 0));
          if (obj.userData?.home) obj.userData.home.copy(obj.position);
        } else if (Array.isArray(p)) {
          if (spec.axes?.to) {
            const lp = spec.axes.to(p[0], p[1], p[2] ?? 0);
            obj.position?.copy(lp);
            if (obj.userData?.home) obj.userData.home.copy(lp);
          } else if (obj.position) {
            obj.position.set(p[0], p[1], p[2] ?? 0);
            if (obj.userData?.home) obj.userData.home.copy(obj.position);
          }
        }
      }
      if (spec.onDrag) spec.onDrag(p, worldPt);
      return p;
    },
    reset() {
      spec.value = null;
      spec.targetValue = null;
      spec._vel = 0;
      spec._velArr = null;
      spec.rubberOffset = 0;
      spec._wasRubber = false;
      spec.active = false;
      if (spec.onReset) spec.onReset();
    },
  };
  obj.userData = obj.userData || {};
  obj.userData.draggable = spec;
  return spec;
}

// chapter: { PAGES, buildWorld(E), lookKeys, state(clock, reduced), medium?, quirk?, voice?, forceLook?(selected, look), clock0? }
// opts: { reduced, touch, theme (see parts.js applyTheme), medium, quirk, voice, dprCap }
// hooks (assign after creating): onHover(key | null), onSelect(key | null), onPointerDown(), onDrag(spec, pt)
export function createStage(canvas, labelsEl, chapter, { reduced = false, touch = false, theme = null, medium = null, quirk = null, voice = null, transparent = false, dprCap, frameParts = false, labelTopInset = () => 24, retainContext = false, onContextLost = null, onContextRestored = null } = {}) {
  const { PAGES } = chapter;
  const N = PAGES.length;
  const urlParams = typeof location !== 'undefined' ? new URLSearchParams(location.search) : null;
  const urlVoice = urlParams ? urlParams.get('voice') : null;
  const urlMedium = urlParams ? urlParams.get('medium') : null;
  const urlQuirk = urlParams ? urlParams.get('quirk') : null;
  const RENDER_MODE = typeof location !== 'undefined' && /[?&]render\b/.test(location.search);
  const SYNC_TAKES = urlParams?.get('sync') === 'takes';
  let isReduced = !!reduced;
  const resolvedVoice = (urlVoice || voice || chapter.voice) ? resolveVoice(urlVoice || voice || chapter.voice) : null;
  let activeVoice = resolvedVoice ? resolvedVoice.id : null;
  let activeQuirk = resolveQuirk(urlQuirk || quirk || chapter.quirk || resolvedVoice?.quirk || DEFAULT_QUIRK);
  let activeMedium = (urlMedium && MEDIUMS.includes(urlMedium))
    ? urlMedium
    : (medium || chapter.medium || resolvedVoice?.medium || activeQuirk.medium);
  if (typeof document !== 'undefined') {
    document.documentElement.dataset.quirk = activeQuirk.id;
    document.documentElement.dataset.medium = activeMedium;
    if (resolvedVoice) applyVoice(document.documentElement, resolvedVoice, { setSurfaces: false });
    ensureInkChromeDefs();
  }
  const E = createEngine(canvas, { fov: 18, near: 0.2, far: 300, transparent: Boolean(transparent || chapter.transparent), theme: theme || chapter.theme || null, medium: activeMedium, quirk: activeQuirk.id, retainContext, onContextLost, onContextRestored });
  E.draggable = draggable;
  const W = chapter.buildWorld(E);
  E.setMedium(activeMedium);                     // apply headlight/poche uniforms to newly built world meshes
  themeScene(E.scene, E.theme);                  // a host theme: the chapter's greys become this paper's ink
  const hooks = { onHover() {}, onSelect() {}, onPointerDown() {}, onDrag() {} };
  const bus = createSignalBus();
  const off = [];                                // listeners to remove on destroy
  const on = (el, ev, fn, opt) => { el.addEventListener(ev, fn, opt); off.push(() => el.removeEventListener(ev, fn, opt)); };

  // the canvas's box, read once per resize: reading it every frame forced a layout after each DOM write.
  // Its size is the layout size, so the book zooming open (cover.js) cannot shrink the canvas; cover.js refits after.
  let rect;
  const fit = () => { const b = canvas.getBoundingClientRect(); rect = { left: b.left, top: b.top, width: canvas.clientWidth || 1, height: canvas.clientHeight || 1 }; E.resize(rect.width, rect.height); };
  on(window, 'resize', fit);
  const ro = new ResizeObserver(fit); ro.observe(canvas); fit();
  // the box moves when the page around it scrolls (a textbook widget): re-read it, once, after a scroll
  let moved = false;
  on(window, 'scroll', () => { moved = true; }, { passive: true, capture: true });
  const box = () => { if (moved) { moved = false; const b = canvas.getBoundingClientRect(); rect.left = b.left; rect.top = b.top; } return rect; };
  if (dprCap) E.setDprCap(dprCap);

  // ---------- labels anchored to the scene (with optional SVG leader lines) ----------
  const leaderSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  leaderSvg.setAttribute('class', 'leaders');
  leaderSvg.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;overflow:visible';
  labelsEl.appendChild(leaderSvg);

  const labels = (W.labels || []).map(L => {
    const initHtml = L.html ?? (typeof L.text === 'string' ? L.text : '');
    const textFn = typeof L.text === 'function' ? L.text : null;
    const el = document.createElement('div');
    el.className = 'lbl ' + L.cls + (L.normal ? ' no-fade-lag' : '');
    el.innerHTML = initHtml;
    labelsEl.appendChild(el);
    let line = null, dot = null;
    const autoLeader = frameParts && L.cls.split(/\s+/).includes('board') && !L.leader;
    if (L.leader || autoLeader) {
      line = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
      line.setAttribute('fill', 'none');
      line.setAttribute('stroke', 'var(--muted, #86868c)');
      line.setAttribute('stroke-width', '1');
      leaderSvg.appendChild(line);
      dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      dot.setAttribute('r', '2.5');
      dot.setAttribute('fill', 'var(--muted, #86868c)');
      leaderSvg.appendChild(dot);
    }
    return {
      el, line, dot, autoLeader,
      leader: L.leader || null, anchor: L.anchor || null, at: L.at, on: L.on || null,
      normal: L.normal || null, lift: L.lift || 0,
      text: textFn, last: initHtml,
    };
  });
  const tmpSurf = new E.THREE.Vector3(), tmpCamDir = new E.THREE.Vector3(), tmpNorm = new E.THREE.Vector3();
  function placeLabels(w, h) {
    const shown = [];
    for (const L of labels) {
      if (L.on && !L.on()) { L.el.style.opacity = 0; if (L.line) L.line.style.opacity = 0; if (L.dot) L.dot.style.opacity = 0; continue; }
      const p = L.at();
      if (!p) { L.el.style.opacity = 0; if (L.line) L.line.style.opacity = 0; if (L.dot) L.dot.style.opacity = 0; continue; }
      const rawAp = L.anchor ? L.anchor() : null;
      const surfRef = rawAp || p;
      tmpSurf.copy(surfRef);
      let vis = 1;
      if (L.normal || L.lift) {
        tmpCamDir.subVectors(E.camera.position, surfRef).normalize();
        if (L.normal) {
          const nw = L.normal();
          if (nw) {
            if (Array.isArray(nw)) tmpNorm.set(nw[0], nw[1], nw[2] ?? 0).normalize();
            else tmpNorm.copy(nw).normalize();
            vis = smooth(0.0, 0.28, tmpNorm.dot(tmpCamDir));
          }
        }
        if (L.lift) tmpSurf.addScaledVector(tmpCamDir, L.lift);
      }
      const labelPt = !rawAp && L.lift ? tmpSurf : p;
      const [px, py, front] = E.toScreen(labelPt, w, h);
      const off = typeof L.leader === 'function' ? L.leader() : L.leader;
      let ax = px, ay = py, aFront = front, x = px, y = py;
      if (Array.isArray(off)) {
        x = ax + off[0]; y = ay + off[1];
      } else if (rawAp) {
        [ax, ay, aFront] = E.toScreen(tmpSurf, w, h);
      }
      const on = front && aFront && vis > 0.01 && x > 8 && x < w - 8 && y > 8 && y < h - 8;
      L.el.style.opacity = on ? vis : 0;
      L.el.style.left = `${x}px`; L.el.style.top = `${y}px`;
      if (L.line) {
        L.line.style.opacity = on ? 0.78 * vis : 0;
        L.dot.style.opacity = on ? 0.85 * vis : 0;
        if (on) {
          const elbowX = ax + (x - ax) * 0.65;
          L.line.setAttribute('points', `${ax.toFixed(1)},${ay.toFixed(1)} ${elbowX.toFixed(1)},${y.toFixed(1)} ${x.toFixed(1)},${y.toFixed(1)}`);
          L.dot.setAttribute('cx', ax.toFixed(1));
          L.dot.setAttribute('cy', ay.toFixed(1));
        }
      }
      if (L.text) { const h = L.text(); if (h !== L.last) { L.el.innerHTML = h; L.last = h; } }
      if (on) shown.push([L, x, y, ax, ay, vis]);
    }
    // a label whose anchor is near an edge slides in, so its words stay inside the figure (one layout read for all)
    if (!shown.length) return;
    const left = labelsEl.getBoundingClientRect().left, boxes = shown.map(([L]) => L.el.getBoundingClientRect());
    shown.forEach(([L, x], i) => {
      const over = boxes[i].right - left - (w - 6), under = 6 - (boxes[i].left - left);
      if (over > 0) L.el.style.left = `${x - over}px`; else if (under > 0) L.el.style.left = `${x + under}px`;
    });
    if (frameParts) {
      const rootBox = labelsEl.getBoundingClientRect();
      const measured = shown.map(([L]) => { const b = L.el.getBoundingClientRect(); return { x: b.left - rootBox.left, y: b.top - rootBox.top, width: b.width, height: b.height, fixed: !L.el.classList.contains('board') }; });
      const offsets = separateLabels(measured, h, labelTopInset() + 20);
      shown.forEach(([L, x, y, ax, ay, vis], index) => {
        const placedY = y + offsets[index]; L.el.style.top = `${placedY}px`;
        if (L.line) {
          const placedX = parseFloat(L.el.style.left), elbowX = ax + (placedX - ax) * .65;
          L.line.setAttribute('points', `${ax},${ay} ${elbowX},${placedY} ${placedX},${placedY}`);
          if (L.autoLeader) {
            const shifted = Math.abs(placedX - ax) > 1 || Math.abs(placedY - ay) > 1;
            L.line.style.opacity = shifted ? .65 * vis : 0; L.dot.style.opacity = shifted ? .8 * vis : 0;
          }
        }
      });
    }
  }

  // ---------- hover / click / direct 3D drag ----------
  let hovered = null, hoveredDrag = null, externLit = null, externIso = null, selected = null, litOverride = null, pageLit = PAGES[0].lit;
  let pickIntercept = null;
  const relight = () => E.setLit(externLit || hovered || selected || litOverride || pageLit);
  function hoverExtern(keys = null, { isolate = false } = {}) {
    externLit = keys || null;
    externIso = keys && isolate ? (isolate === 'wash' ? { keys, mode: 'wash' } : keys) : null;
    if (externIso) E.setIsolate(externIso);
    else E.setIsolate(lastLook?.isolate ?? null);
    relight();
  }
  const dRay = new E.THREE.Raycaster(), dNdc = new E.THREE.Vector2(), dHit = new E.THREE.Vector3();
  function liveDraggables() {
    const out = [];
    E.scene.traverseVisible(o => { if (o.userData?.draggable) out.push(o.userData.draggable); });
    return out;
  }
  function handleWorldPos(d) {
    if (d.anchor) return d.anchor();
    E.scene.updateMatrixWorld(true);
    if (d.obj.userData?.arrow?.tip) return d.obj.userData.arrow.tip.getWorldPosition(new E.THREE.Vector3());
    return d.obj.getWorldPosition(new E.THREE.Vector3());
  }
  function pickDraggable(clientX, clientY) {
    const r = box(), x = clientX - r.left, y = clientY - r.top, w = r.width, h = r.height;
    let best = null, bestDist = Infinity;
    for (const d of liveDraggables()) {
      const wp = handleWorldPos(d);
      if (!wp) continue;
      const [sx, sy, front] = E.toScreen(wp, w, h);
      if (!front || sx < -32 || sx > w + 32 || sy < -32 || sy > h + 32) continue;
      const dist = Math.hypot(x - sx, y - sy);
      if (dist <= d.pad && dist < bestDist) { best = d; bestDist = dist; }
    }
    return best;
  }
  function makeDragPlane(d, wp0) {
    if (d.plane?.isPlane) return d.plane.clone();
    let n;
    if (d.plane === 'xz') n = new E.THREE.Vector3(0, 1, 0);
    else if (d.plane === 'yz') n = new E.THREE.Vector3(1, 0, 0);
    else if (d.plane === 'camera') n = E.camera.getWorldDirection(new E.THREE.Vector3()).negate();
    else if (Array.isArray(d.plane)) n = new E.THREE.Vector3(...d.plane).normalize();
    else if (d.axes?.z && d.plane !== 'xy') n = new E.THREE.Vector3(0, 1, 0);
    else n = new E.THREE.Vector3(0, 0, 1);
    return new E.THREE.Plane().setFromNormalAndCoplanarPoint(n, wp0);
  }
  function axisWorldEndpoints(d) {
    const ax = d.axis;
    const orig = ax.origin || [0, 0, 0];
    const dir = ax.dir || [1, 0, 0];
    const end = [orig[0] + dir[0], orig[1] + dir[1], orig[2] + dir[2]];
    let p0, p1;
    if (d.axes?.toWorld) {
      p0 = d.axes.toWorld(...orig);
      p1 = d.axes.toWorld(...end);
    } else if (d.obj.parent) {
      d.obj.parent.updateWorldMatrix(true, false);
      p0 = d.obj.parent.localToWorld(new E.THREE.Vector3(...orig));
      p1 = d.obj.parent.localToWorld(new E.THREE.Vector3(...end));
    } else {
      p0 = new E.THREE.Vector3(...orig);
      p1 = new E.THREE.Vector3(...end);
    }
    return { orig, dir, p0: p0.toArray(), vec: p1.sub(p0).toArray() };
  }
  function rayToAxisParam(clientX, clientY, d) {
    const r = box(), x = clientX - r.left, y = clientY - r.top;
    dNdc.set((x / r.width) * 2 - 1, -(y / r.height) * 2 + 1);
    dRay.setFromCamera(dNdc, E.camera);
    const { orig, dir, p0, vec } = axisWorldEndpoints(d);
    const hit = rayAxisClosest(dRay.ray.origin.toArray(), dRay.ray.direction.toArray(), p0, vec);
    return hit ? { s: hit.s, orig, dir, p0, vec } : null;
  }
  function rayToPlane(clientX, clientY, plane) {
    const r = box(), x = clientX - r.left, y = clientY - r.top;
    dNdc.set((x / r.width) * 2 - 1, -(y / r.height) * 2 + 1);
    dRay.setFromCamera(dNdc, E.camera);
    return dRay.ray.intersectPlane(plane, dHit) ? dHit.clone() : null;
  }

  // hover is re-checked every frame at the pointer's last spot, so moving things light up as they
  // pass under a still cursor and a click lands on whatever is lit at that moment
  // Hover is latched: once something lights up it stays lit (and time stays stopped) until the
  // pointer moves LATCH px from where it caught it, so a moving thing can't slip out from under it.
  let pointer = null, anchor = null, timeRate = 1;
  const LATCH = 40;
  function hoverAt(fromMove) {
    if (!pointer || (drag && drag.moved)) return;
    const dHit = pickDraggable(pointer.x, pointer.y);
    if (dHit !== hoveredDrag) {
      hoveredDrag = dHit;
      canvas.classList.toggle('draggable-hover', !!dHit);
      if (dHit) timeRate = 0;
    }
    if (hovered && anchor && Math.hypot(pointer.x - anchor.x, pointer.y - anchor.y) < LATCH) return;
    if (!fromMove && hovered) return;            // per-frame checks only catch new things passing under
    const r = box();
    const k = E.pick(pointer.x - r.left, pointer.y - r.top, r.width, r.height);
    if (k) anchor = { ...pointer };
    if (k !== hovered) {
      const prev = hovered;
      hovered = k; relight();
      if (k) timeRate = 0;                       // stop at once, so it stays where it was caught
      canvas.classList.toggle('pointing', !!(k || hoveredDrag));
      hooks.onHover(k);
      bus.emit('part:hover', { key: k, prev });
    } else {
      canvas.classList.toggle('pointing', !!(hovered || hoveredDrag));
    }
  }
  function select(k) {
    if (k && !E.ASM[k]) return;
    const prev = selected;
    selected = k;
    for (const [key, g] of Object.entries(E.ASM)) g.userData.target = key === k ? 1 : 0;
    relight();
    hooks.onSelect(k);
    bus.emit('part:click', { key: k, prev });
  }
  // drag turns the camera around the subject; shift- or right-drag pans; a still click selects; grabbing a handle drags it in 3D
  const orbit = { az: 0, el: 0, pan: new E.THREE.Vector3() };
  const lookAt = new E.THREE.Vector3();
  let drag = null;
  on(canvas, 'contextmenu', e => e.preventDefault());
  on(canvas, 'pointerdown', e => {
    if (drag) return;
    hooks.onPointerDown();
    const pan = e.shiftKey || e.button === 2, scrub = e.altKey;
    const item = !pan && !scrub && e.button === 0 ? pickDraggable(e.clientX, e.clientY) : null;
    drag = { pointerId: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, pan, scrub, item, moved: false };
    try { canvas.setPointerCapture?.(e.pointerId); } catch {}
  });
  function finishDrag(e = null, cancelled = false) {
    if (!drag) return;
    if (e?.pointerId !== undefined && drag.pointerId !== undefined && e.pointerId !== drag.pointerId) return;
    if (drag.item && drag.moved) {
      drag.item.active = false;
      if (cancelled) drag.item.rubberOffset = 0;
      drag.item.onEnd?.(drag.item.value);
      bus.emit('drag:end', { item: drag.item, value: drag.item.value, cancelled });
    } else if (!cancelled && drag && !drag.moved && (!e || e.button === 0)) {
      // a finger has no hover: a tap picks whatever is under it
      const r = box();
      const cx = e ? e.clientX : drag.x, cy = e ? e.clientY : drag.y;
      const k = e?.pointerType === 'mouse' ? hovered : E.pick(cx - r.left, cy - r.top, r.width, r.height);
      if (pickIntercept) {
        pickIntercept(k);
      } else {
        select(k && k !== selected ? k : null);
      }
    } else if (drag.item) {
      drag.item.active = false;
      if (cancelled) drag.item.rubberOffset = 0;
    }
    drag = null; canvas.classList.remove('dragging');
  }
  on(canvas, 'pointerup', e => finishDrag(e, false));
  on(canvas, 'pointercancel', e => finishDrag(e, true));
  on(canvas, 'lostpointercapture', e => finishDrag(e, true));
  on(window, 'blur', () => finishDrag(null, true));
  on(canvas, 'dblclick', () => {
    orbit.az = 0; orbit.el = 0; orbit.pan.set(0, 0, 0);
    for (const d of liveDraggables()) d.reset();
  });
  on(canvas, 'keydown', e => {
    if (document.activeElement !== canvas) return;
    if (e.key === 'ArrowLeft') { e.preventDefault(); orbitHome = false; orbit.az -= 6; }
    else if (e.key === 'ArrowRight') { e.preventDefault(); orbitHome = false; orbit.az += 6; }
    else if (e.key === 'ArrowUp') { e.preventDefault(); orbitHome = false; orbit.el = Math.min(85, orbit.el + 5); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); orbitHome = false; orbit.el = Math.max(-45, orbit.el - 5); }
    else if (e.key === 'Home' || e.key === '0') { e.preventDefault(); orbitHome = true; orbitReturnRate = 4.5; }
  });
  on(canvas, 'pointermove', e => {
    if (drag) {
      if (drag.pointerId !== undefined && e.pointerId !== undefined && e.pointerId !== drag.pointerId) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.moved && Math.hypot(dx, dy) < 4) return;
      if (!drag.moved && drag.item) {
        const wp0 = handleWorldPos(drag.item);
        if (drag.item.axis) {
          const ah0 = rayToAxisParam(drag.x0, drag.y0, drag.item);
          let curS = 0;
          const curVal = drag.item.value;
          if (typeof curVal === 'number') {
            curS = curVal;
          } else if (Array.isArray(curVal) && ah0) {
            const { orig, dir } = ah0;
            const d2 = dir[0] ** 2 + dir[1] ** 2 + dir[2] ** 2 || 1;
            curS = ((curVal[0] - orig[0]) * dir[0] + (curVal[1] - orig[1]) * dir[1] + ((curVal[2] ?? 0) - orig[2]) * dir[2]) / d2;
          }
          drag.sOffset = ah0 ? curS - ah0.s : 0;
        } else {
          drag.plane = makeDragPlane(drag.item, wp0);
          const hit0 = rayToPlane(drag.x0, drag.y0, drag.plane);
          drag.offset = hit0 ? wp0.clone().sub(hit0) : new E.THREE.Vector3();
        }
        drag.item.active = true;
        drag.item.onStart?.();
        bus.emit('drag:start', { item: drag.item, value: drag.item.value });
      }
      drag.moved = true; drag.x = e.clientX; drag.y = e.clientY;
      canvas.classList.add('dragging');
      if (drag.item) {
        timeRate = 0;
        let pt = null, worldPt = null;
        if (drag.item.axis) {
          const ah = rayToAxisParam(e.clientX, e.clientY, drag.item);
          if (ah) {
            const rawS = ah.s + (drag.sOffset || 0);
            let sParam = rawS;
            const minS = drag.item.axis.min, maxS = drag.item.axis.max;
            if (minS !== undefined) sParam = Math.max(minS, sParam);
            if (maxS !== undefined) sParam = Math.min(maxS, sParam);
            if (!RENDER_MODE && !isReduced && drag.item.axis.rubberband !== false && rawS !== sParam) {
              const span = (Number.isFinite(minS) && Number.isFinite(maxS) && maxS > minS) ? (maxS - minS) : 1;
              drag.item.rubberOffset = rubberband(rawS - sParam, span * 0.18, 0.55);
            } else {
              drag.item.rubberOffset = 0;
            }
            pt = sParam;
            worldPt = new E.THREE.Vector3(ah.p0[0] + sParam * ah.vec[0], ah.p0[1] + sParam * ah.vec[1], ah.p0[2] + sParam * ah.vec[2]);
          }
        } else {
          const hit = rayToPlane(e.clientX, e.clientY, drag.plane);
          if (hit) {
            worldPt = hit.add(drag.offset);
            if (drag.item.axes?.fromWorld) pt = drag.item.axes.fromWorld(worldPt);
            else if (drag.item.obj.parent) {
              drag.item.obj.parent.updateWorldMatrix(true, false);
              pt = drag.item.obj.parent.worldToLocal(worldPt.clone()).toArray();
            } else pt = worldPt.toArray();
          }
        }
        if (pt !== null) {
          if (drag.item.load && !RENDER_MODE && !isReduced) {
            drag.item.targetValue = pt;
            drag.item.lastWorldPt = worldPt;
            if (drag.item.value === null || drag.item.value === undefined) {
              const val = drag.item.project(pt, worldPt);
              hooks.onDrag(drag.item, val);
            }
          } else {
            const val = drag.item.project(pt, worldPt);
            hooks.onDrag(drag.item, val);
          }
        }
      } else if (drag.scrub) {
        clock = Math.max(0, clock + dx * 0.025);
        scrubbed = clock;
        timeRate = 0;
      } else if (drag.pan) {
        // world units per screen pixel at the target's depth, so the scene follows the cursor
        const cam = E.camera, k = 2 * Math.tan(E.THREE.MathUtils.degToRad(cam.fov / 2)) * cam.position.distanceTo(lookAt) / Math.max(1, rect.height);
        const right = new E.THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0), up = new E.THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1);
        orbit.pan.addScaledVector(right, -dx * k).addScaledVector(up, dy * k);
        if (SYNC_TAKES && typeof window !== 'undefined' && window.parent !== window) {
          window.parent.postMessage({ type: 'atlas:orbit', az: orbit.az, el: orbit.el, pan: orbit.pan.toArray() }, '*');
        }
      } else {
        orbit.az -= dx * 0.35; orbit.el = clamp(orbit.el + dy * 0.25, -85, 85);
        if (SYNC_TAKES && typeof window !== 'undefined' && window.parent !== window) {
          window.parent.postMessage({ type: 'atlas:orbit', az: orbit.az, el: orbit.el, pan: orbit.pan.toArray() }, '*');
        }
      }
      return;
    }
    pointer = { x: e.clientX, y: e.clientY };
    hoverAt(true);
  });
  on(canvas, 'pointerleave', () => { pointer = null; anchor = null; hoveredDrag = null; if (hovered) { const prev = hovered; hovered = null; relight(); hooks.onHover(null); bus.emit('part:hover', { key: null, prev }); } canvas.classList.remove('pointing', 'draggable-hover'); });

  // a breakdown's camera: the assembly's own view, or a sphere around its visible parts
  function focusOf(k) {
    const g = E.ASM[k];
    // an assembly may name its own breakdown view: userData.focus = () => ({ target: [x, y, z], radius })
    if (g.userData.focus) { const f = g.userData.focus(); return { target: f.target, dist: Math.max(E.distFor(f.radius), g.userData.minDist ?? 2) }; }
    const bb = new E.THREE.Box3();
    g.updateMatrixWorld(true);
    const shown = o => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };   // hidden parents too
    g.traverse(o => { if (o.isMesh && o.userData.part !== undefined && shown(o)) bb.expandByObject(o); });
    const s = bb.getBoundingSphere(new E.THREE.Sphere());
    return { target: s.center.toArray(), dist: Math.max(E.distFor(Math.max(s.radius, g.userData.minRadius ?? 1.2)), g.userData.minDist ?? 8) };   // a scene may allow a closer zoom
  }

  // ---------- one frame ----------
  // s: the page position; litPage: whose lit thing is lit (the page whose text shows); running: time may advance
  // (false while paused or still); clockAt: set the clock outright (a recorded tour) instead of advancing it.
  let clock = chapter.clock0 || 0, scrubbed = null, lastClockAt, focusAmt = 0, lastFocus = null, orbitPage = 0, orbitHome = false, orbitReturnRate = 3.5, cutOverride = null, lastLook = {};
  let camAdjust = null;
  let camHeldPose = null;
  let camHoldOn = false;
  let lastCamPose = { target: [0, 0, 0], az: 0, el: 18, dist: 10, fov: 18 };
  // blend: 'turn' eases each page's camera and look in over the second part of the scroll (a book's page turn);
  // 'linear' follows s as it is, for a caller that already eases s (a machine's step).
  function step({ now, dt, s, litPage = Math.round(s), running = true, narrow = false, narrowZoom = 1, clockAt, blend = 'turn' }) {
    s = Math.min(Math.max(s, 0), N - 1);
    const i = Math.min(Math.floor(s), N - 1), f = s - i, j = Math.min(i + 1, N - 1);
    if (PAGES[litPage].lit !== pageLit) { pageLit = PAGES[litPage].lit; relight(); }

    // camera: the scroll path, blended toward the opened thing (shortest-way azimuth + mid-swing pull-back on wide turns)
    const u = blend === 'linear' ? f : ease(smooth(0.3, 1, f));
    const A = PAGES[i].cam, B = PAGES[j].cam;
    const dAz = ((((B.az - A.az) % 360) + 540) % 360) - 180;
    const swing = Math.max(0, (Math.abs(dAz) - 65) / 115);
    const pullBack = 1 + 0.18 * swing * Math.sin(Math.PI * u);
    let cam;
    if (A.fov !== undefined || B.fov !== undefined) {
      cam = logFovLerp(A, B, u, pullBack);
    } else {
      cam = { target: A.target.map((v, k) => lerp(v, B.target[k], u)), az: A.az + dAz * u, el: lerp(A.el, B.el, u), dist: lerp(A.dist, B.dist, u) * pullBack };
    }
    // a canvas narrower than the cameras were framed for pulls back; a page may say its own (a close-up in a wide figure)
    const fa = k => PAGES[k].frameAspect ?? chapter.frameAspect ?? 1.25;
    cam.dist *= Math.max(1, lerp(fa(i), fa(j), u) / E.camera.aspect);
    if (narrow) cam.dist *= narrowZoom;
    if (!isReduced && !drag && running) cam.az += Math.sin(now / 5200) * 1.2;
    const page = Math.round(s);
    if (page !== orbitPage) { orbitPage = page; orbitHome = true; }
    if (drag && drag.moved) orbitHome = false;
    if (orbitHome) {
      if (RENDER_MODE || isReduced || dt <= 0) {
        orbit.az = 0; orbit.el = 0; orbit.pan.set(0, 0, 0); orbitHome = false;
      } else {
        const k = Math.exp(-dt * orbitReturnRate);
        orbit.az *= k; orbit.el *= k; orbit.pan.multiplyScalar(k);
        if (Math.hypot(orbit.az, orbit.el, orbit.pan.length()) < 1e-3) {
          orbit.az = 0; orbit.el = 0; orbit.pan.set(0, 0, 0); orbitHome = false;
        }
      }
    }
    focusAmt += ((selected ? 1 : 0) - focusAmt) * (1 - Math.exp(-dt * 4));
    if (selected) lastFocus = focusOf(selected);
    if (focusAmt > 0.001 && lastFocus) {
      const F = lastFocus;
      cam = { ...cam, target: cam.target.map((v, k) => lerp(v, F.target[k], focusAmt)), az: cam.az, el: lerp(cam.el, Math.max(cam.el, 6), focusAmt), dist: lerp(cam.dist, F.dist, focusAmt) };
    }
    cam.az += orbit.az + (camAdjust?.dAz || 0);
    const maxEl = (A.el > 85 || B.el > 85) ? 89.6 : 85;
    cam.el = Math.min(Math.max(cam.el + orbit.el + (camAdjust?.dEl || 0), -4), maxEl);
    const baseDist = camAdjust?.dist ?? cam.dist;
    if (camAdjust?.dist !== null && camAdjust?.dist !== undefined || camAdjust?.dDist) {
      cam.dist = Math.max(0.4, baseDist + (camAdjust?.dDist || 0));
    }
    if (camAdjust?.fov !== null && camAdjust?.fov !== undefined && Number.isFinite(+camAdjust.fov)) {
      cam.fov = Math.max(2, Math.min(95, +camAdjust.fov));
    }
    const baseTarget = Array.isArray(camAdjust?.target) && camAdjust.target.length === 3
      ? camAdjust.target.map((v, k) => (Number.isFinite(+v) ? +v : cam.target[k]))
      : cam.target;
    cam.target = baseTarget.map((v, k) => v + orbit.pan.getComponent(k));
    if (camHoldOn) {
      if (!camHeldPose) camHeldPose = { target: [...cam.target], az: cam.az, el: cam.el, dist: cam.dist, fov: cam.fov ?? E.camera.fov };
      cam = { ...camHeldPose, target: [...camHeldPose.target] };
    }
    lastCamPose = {
      target: cam.target.map(n => +n.toFixed(3)),
      az: +cam.az.toFixed(2),
      el: +cam.el.toFixed(2),
      dist: +cam.dist.toFixed(3),
      fov: +(cam.fov ?? E.camera.fov).toFixed(2),
    };
    lookAt.fromArray(cam.target);
    E.placeCamera(cam);

    // time eases to a stop while something is pointed at, open, or being scrubbed/dragged, so moving things can be caught and read
    timeRate = selected || hovered || hoveredDrag || externLit || !running || drag?.scrub || drag?.item ? 0 : timeRate + (1 - timeRate) * (1 - Math.exp(-dt * 4));
    if (clockAt !== undefined) {
      if (clockAt !== lastClockAt) { lastClockAt = clockAt; if (!drag?.scrub) scrubbed = null; }
      clock = scrubbed ?? clockAt;
    } else if (!isReduced) clock += dt * timeRate;

    // Advance any spring/Lenz load-coupled draggables smoothly during live interaction
    if (!RENDER_MODE && !isReduced && dt > 0) {
      for (const d of liveDraggables()) {
        const nextPt = stepDraggableLoad(d, dt);
        if (nextPt !== null) {
          const val = d.project(nextPt, d.lastWorldPt || null);
          hooks.onDrag(d, val);
        }
      }
    }

    const state = chapter.state(clock, isReduced);
    const LA = PAGES[i].look || {}, LB = PAGES[j].look || {}, look = {};
    for (const key of chapter.lookKeys || []) {
      if (key === 'isolate') continue;
      look[key] = lerp(LA[key] || 0, LB[key] || 0, u);
    }
    for (const key of ['xray', 'section', 'ex', 'cutY']) {
      if (look[key] === undefined && (LA[key] !== undefined || LB[key] !== undefined)) {
        const defVal = key === 'cutY' ? (chapter.cutOpenY ?? 10) : 0;
        look[key] = lerp(LA[key] ?? defVal, LB[key] ?? defVal, u);
      }
    }
    if (LA.isolate !== undefined || LB.isolate !== undefined) {
      look.isolate = (u < 0.5 ? LA.isolate : LB.isolate) ?? null;
    }
    if (chapter.forceLook) chapter.forceLook(selected, look);
    if (!cutOverride) {
      if (look.cutY !== undefined) {
        const cutMax = chapter.cutOpenY ?? 9.9;
        E.setCutaway(look.cutY < cutMax ? [0, -1, 0, look.cutY] : null, chapter.cutKeys || null, { poche: true });
      } else if (look.xray !== undefined || look.section !== undefined) {
        E.setXray(look.xray || 0, chapter.xrayKeys || null);
        E.setCutaway((look.section || 0) > 0.5 ? (chapter.cutPlane || [0, 0, -1, 0]) : null, chapter.cutKeys || null);
      }
    }
    if (externIso) E.setIsolate(externIso);
    else if (look.isolate !== undefined) E.setIsolate(look.isolate);
    if (look.ex !== undefined && !selected) E.setExplode(look.ex, null, true);
    lastLook = look;
    E.resetExplode?.();
    W.update(state, look);
    if (!RENDER_MODE && !isReduced) {
      for (const d of liveDraggables()) {
        if (!d.axis || !d.autoMove || d.obj.userData?.arrow || typeof d.value !== 'number' || !d.obj.position) continue;
        if (!d.active && Math.abs(d.rubberOffset) > 1e-5 && dt > 0) {
          d.rubberOffset *= Math.exp(-dt * 18);
          if (Math.abs(d.rubberOffset) < 1e-4) d.rubberOffset = 0;
        }
        if (Math.abs(d.rubberOffset) > 1e-5 || d._wasRubber) {
          const ao = d.axis.origin || [0, 0, 0], ad = d.axis.dir || [1, 0, 0];
          const sVis = d.value + (d.rubberOffset || 0);
          d.obj.position.set(ao[0] + sVis * ad[0], ao[1] + sVis * ad[1], (ao[2] ?? 0) + sVis * (ad[2] ?? 0));
          if (d.obj.userData?.home) d.obj.userData.home.set(ao[0] + d.value * ad[0], ao[1] + d.value * ad[1], (ao[2] ?? 0) + d.value * (ad[2] ?? 0));
          d._wasRubber = Math.abs(d.rubberOffset) > 1e-5;
        }
      }
    }
    E.stepExplode(dt);

    const boilRate = activeQuirk.boilRate ?? (activeMedium === 'pencil-wash' ? 6 : 0);
    const boil = (!RENDER_MODE && !isReduced && boilRate > 0) ? (Math.floor(((now || 0) / 1000) * boilRate) % 8) : 0;
    E.setMedium(activeMedium, { boil });

    if (frameParts) {
      const keys = selected ? [selected] : PAGES[page].parts || [PAGES[page].lit];
      const framed = frameAssemblies(E.THREE, E.camera, cam, keys.map(key => E.ASM[key]), { pan: orbit.pan });
      lastCamPose.dist = +framed.dist.toFixed(3);
      E.placeCamera(framed);
    }
    hoverAt(false);
    E.render();
    placeLabels(rect.width, rect.height);
    return state;
  }

  // for tools/labels.mjs: every label on screen, its box, and whether a solid stands between it and the camera
  const ray = new E.THREE.Raycaster(), anchorV = new E.THREE.Vector3();
  function labelReport() {
    const solids = [];
    // arrows draw over solids and glass shows through: neither hides a label
    E.scene.traverse(o => { if (o.isMesh && o.visible && o.userData.part !== undefined && o.material.depthTest !== false && !o.material.transparent) solids.push(o); });
    const cb = canvas.getBoundingClientRect();
    // a vector's label rides its arrow, which is drawn over the solids as in a free-body diagram: never hidden
    return labels.filter(L => +L.el.style.opacity > 0.15).map(L => {
      const p = L.anchor?.() || L.at(), r = L.el.getBoundingClientRect();
      anchorV.copy(p);
      if (L.lift) anchorV.addScaledVector(E.camera.position.clone().sub(anchorV).normalize(), L.lift);
      const d = E.camera.position.distanceTo(anchorV);
      ray.set(E.camera.position, anchorV.clone().sub(E.camera.position).normalize()); ray.far = d * 0.97;
      const hit = ray.intersectObjects(solids, false).find(h => { for (let o = h.object; o; o = o.parent) if (!o.visible) return false; return true; });
      return { text: L.el.textContent, box: [r.left - cb.left, r.top - cb.top, r.width, r.height], hiddenBy: hit && !L.el.classList.contains('vec') && !L.leader ? (hit.object.userData.part || 'a solid') : null };
    });
  }

  // for cli/scene.mjs: framing of the active lit assembly (or scene), occlusion of the lit assembly by opaque solids,
  // and optional 3D bounding-box interpenetration between assemblies.
  function sceneReport({ margin = 0.02, checkIntersections = false, intersectionTol = 0.025 } = {}) {
    E.scene.updateMatrixWorld(true);
    const shown = o => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
    const w = rect.width || canvas.clientWidth || 1, h = rect.height || canvas.clientHeight || 1;
    const litGroup = pageLit && E.ASM[pageLit] && shown(E.ASM[pageLit]) ? E.ASM[pageLit] : null;
    const litMeshes = [];
    if (litGroup) litGroup.traverse(o => { if (o.isMesh && shown(o) && o.userData.part !== undefined) litMeshes.push(o); });
    const allMeshes = [];
    E.scene.traverse(o => { if (o.isMesh && shown(o)) allMeshes.push(o); });
    const targetMeshes = litMeshes.length ? litMeshes : allMeshes;

    const subjectBox = new E.THREE.Box3();
    for (const m of targetMeshes) subjectBox.expandByObject(m);

    let framing = { subject: litMeshes.length ? pageLit : 'scene', inFrame: true, center: [0.5, 0.5], empty: subjectBox.isEmpty() };
    if (!subjectBox.isEmpty()) {
      const center3 = subjectBox.getCenter(new E.THREE.Vector3());
      const [cx, cy, cFront] = E.toScreen(center3, w, h);
      const cu = cx / w, cv = cy / h;
      let uMin = Infinity, vMin = Infinity, uMax = -Infinity, vMax = -Infinity, anyFront = false;
      const corner = new E.THREE.Vector3();
      for (let i = 0; i < 8; i++) {
        corner.set(
          i & 1 ? subjectBox.max.x : subjectBox.min.x,
          i & 2 ? subjectBox.max.y : subjectBox.min.y,
          i & 4 ? subjectBox.max.z : subjectBox.min.z,
        );
        const [sx, sy, front] = E.toScreen(corner, w, h);
        if (front) {
          anyFront = true;
          uMin = Math.min(uMin, sx / w); uMax = Math.max(uMax, sx / w);
          vMin = Math.min(vMin, sy / h); vMax = Math.max(vMax, sy / h);
        }
      }
      const centerIn = cFront && cu >= margin && cu <= 1 - margin && cv >= margin && cv <= 1 - margin;
      const boxOverlaps = anyFront && uMax >= margin + 0.04 && uMin <= 1 - margin - 0.04 && vMax >= margin + 0.04 && vMin <= 1 - margin - 0.04;
      framing = {
        subject: litMeshes.length ? pageLit : 'scene',
        inFrame: centerIn || boxOverlaps,
        centerInFrame: centerIn,
        center: [+cu.toFixed(3), +cv.toFixed(3)],
        bounds: anyFront ? [+uMin.toFixed(3), +vMin.toFixed(3), +uMax.toFixed(3), +vMax.toFixed(3)] : null,
      };
    }

    // Occlusion: when a page highlights a specific assembly (pageLit), verify it is not 100% hidden behind
    // an opaque, unclipped solid from another assembly.
    let occlusion = { subject: litMeshes.length ? pageLit : null, blocked: false, occludedBy: null };
    if (litMeshes.length) {
      const ownSet = new Set(litMeshes);
      const otherSolids = [];
      E.scene.traverse(o => {
        if (!o.isMesh || !shown(o) || ownSet.has(o) || o.userData.part === undefined) return;
        const mat = o.material;
        if (!mat || mat.transparent || mat.depthTest === false || mat.clipping) return;
        const op = mat.uniforms?.uOpacity ? mat.uniforms.uOpacity.value : (mat.opacity ?? 1);
        if (op <= 0.5) return;
        otherSolids.push(o);
      });
      if (otherSolids.length) {
        const samples = [subjectBox.getCenter(new E.THREE.Vector3())];
        const topPt = subjectBox.getCenter(new E.THREE.Vector3());
        topPt.y = lerp(subjectBox.min.y, subjectBox.max.y, 0.88);
        samples.push(topPt);
        for (const m of litMeshes.slice(0, 6)) {
          const mb = new E.THREE.Box3().setFromObject(m);
          if (!mb.isEmpty()) samples.push(mb.getCenter(new E.THREE.Vector3()));
        }
        let blockedCount = 0, firstBlocker = null;
        for (const pt of samples) {
          const d = E.camera.position.distanceTo(pt);
          if (d < 1e-4) continue;
          ray.set(E.camera.position, pt.clone().sub(E.camera.position).normalize());
          ray.far = d * 0.96;
          const hit = ray.intersectObjects(otherSolids, false)[0];
          if (hit) {
            blockedCount++;
            if (!firstBlocker) {
              let p = hit.object;
              while (p && !p.userData?.asm) p = p.parent;
              firstBlocker = p?.userData?.asm || hit.object.userData.part || 'a solid';
            }
          }
        }
        if (blockedCount === samples.length && samples.length > 0) {
          occlusion = { subject: pageLit, blocked: true, occludedBy: firstBlocker };
        }
      }
    }

    // Optional interpenetration audit between distinct assemblies (skips cutaway housings/xray shells and plot/curve tubes that cross at axes)
    const intersections = [];
    const wantInter = checkIntersections || Object.values(E.ASM).some(g => g.userData?.auditIntersections);
    if (wantInter) {
      const onlyOptIn = !checkIntersections && Object.values(E.ASM).some(g => g.userData?.auditIntersections);
      const cutSet = new Set([...(chapter.xrayKeys || []), ...(chapter.cutKeys || [])]);
      const isSolidPart = o => {
        if (!o.isMesh || !shown(o) || o.userData.part === undefined) return false;
        const mat = o.material;
        if (!mat || mat.transparent || mat.depthTest === false || mat.clipping) return false;
        const op = mat.uniforms?.uOpacity ? mat.uniforms.uOpacity.value : (mat.opacity ?? 1);
        return op > 0.5 && o.geometry?.type !== 'TubeGeometry' && !o.isInstancedMesh;
      };
      const entries = [];
      for (const [k, g] of Object.entries(E.ASM)) {
        if (!shown(g) || cutSet.has(k) || g.userData?.xray || g.userData?.housing || g.userData?.noPick) continue;
        if (onlyOptIn && !g.userData?.auditIntersections) continue;
        const boxes = [];
        g.traverse(o => {
          if (isSolidPart(o)) {
            const mb = new E.THREE.Box3().setFromObject(o);
            if (!mb.isEmpty()) boxes.push(mb);
          }
        });
        if (boxes.length) entries.push([k, boxes]);
      }
      for (let i = 0; i < entries.length; i++) {
        for (let j = i + 1; j < entries.length; j++) {
          const [ka, boxesA] = entries[i], [kb, boxesB] = entries[j];
          let maxMinO = 0;
          for (const ba of boxesA) {
            for (const bb of boxesB) {
              if (ba.containsBox(bb) || bb.containsBox(ba)) continue;
              const ox = Math.min(ba.max.x, bb.max.x) - Math.max(ba.min.x, bb.min.x);
              const oy = Math.min(ba.max.y, bb.max.y) - Math.max(ba.min.y, bb.min.y);
              const oz = Math.min(ba.max.z, bb.max.z) - Math.max(ba.min.z, bb.min.z);
              const minO = Math.min(ox, oy, oz);
              if (minO > maxMinO) maxMinO = minO;
            }
          }
          if (maxMinO > intersectionTol) intersections.push({ pair: [ka, kb], overlap: +maxMinO.toFixed(4) });
        }
      }
    }

    return { framing, occlusion, intersections };
  }

  const isKeyActiveLit = (spec, key) => {
    if (!spec) return false;
    if (Array.isArray(spec) || spec instanceof Set) return [...spec].includes(key);
    return String(spec).split(',').map(s => s.trim()).includes(key);
  };

  function inspectSceneGraph() {
    E.scene.updateMatrixWorld(true);
    const shown = o => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
    const w = rect?.width || canvas.clientWidth || 1;
    const h = rect?.height || canvas.clientHeight || 1;
    const assemblies = [];
    let totalTriangles = 0;
    const corner = new E.THREE.Vector3();
    const activeLit = externLit || hovered || selected || litOverride || pageLit;
    for (const [key, g] of Object.entries(E.ASM)) {
      const visible = shown(g);
      const box3 = new E.THREE.Box3();
      let triCount = 0;
      let anyIsolated = false;
      g.traverse(o => {
        if (!o.isMesh || !shown(o)) return;
        box3.expandByObject(o);
        if (o.userData?._isolatedDim || o.userData?._isolatedWash) anyIsolated = true;
        const geo = o.geometry;
        if (geo) {
          const count = geo.index ? geo.index.count : (geo.attributes?.position?.count || 0);
          triCount += Math.round((count / 3) * (o.isInstancedMesh ? o.count : 1));
        }
      });
      totalTriangles += triCount;
      let ndcBox = null;
      if (!box3.isEmpty()) {
        let u0 = Infinity, v0 = Infinity, u1 = -Infinity, v1 = -Infinity, anyFront = false;
        for (let i = 0; i < 8; i++) {
          corner.set(
            i & 1 ? box3.max.x : box3.min.x,
            i & 2 ? box3.max.y : box3.min.y,
            i & 4 ? box3.max.z : box3.min.z,
          );
          const [sx, sy, front] = E.toScreen(corner, w, h);
          if (front) {
            anyFront = true;
            u0 = Math.min(u0, sx / w); u1 = Math.max(u1, sx / w);
            v0 = Math.min(v0, sy / h); v1 = Math.max(v1, sy / h);
          }
        }
        if (anyFront) ndcBox = [+u0.toFixed(3), +v0.toFixed(3), +u1.toFixed(3), +v1.toFixed(3)];
      }
      assemblies.push({
        key,
        title: g.userData?.title || key,
        visible,
        triCount,
        worldBox: box3.isEmpty() ? null : {
          min: box3.min.toArray().map(n => +n.toFixed(4)),
          max: box3.max.toArray().map(n => +n.toFixed(4)),
        },
        ndcBox,
        lit: isKeyActiveLit(activeLit, key),
        isolated: anyIsolated,
        explode: +(g.userData?.explode || 0).toFixed(3),
      });
    }
    const info = E.renderer?.info?.render || {};
    return {
      assemblies,
      drawCalls: info.calls ?? 0,
      triangles: info.triangles ?? totalTriangles,
      totalMeshTriangles: totalTriangles,
      camera: { ...lastCamPose, target: [...lastCamPose.target], aspect: +(w / h).toFixed(3) },
      viewport: { width: Math.round(w), height: Math.round(h) },
      voice: activeVoice,
      medium: activeMedium,
      quirk: activeQuirk.id,
      clock: +Number(clock || 0).toFixed(4),
      selected,
      hovered,
      pageLit,
    };
  }

  function destroy() {
    for (const f of off) f();
    bus.clear();
    ro.disconnect();
    for (const L of labels) L.el.remove();
    leaderSvg.remove();
    E.dispose();
    if (typeof window !== 'undefined' && window.__atlasStage === stageApi) {
      delete window.__atlasStage;
      delete window.__atlasInspect;
    }
  }

  function setMedium(m) {
    if (MEDIUMS.includes(m)) {
      const prev = activeMedium;
      activeMedium = m;
      E.setMedium(m);
      if (prev !== m) bus.emit('medium:change', { medium: m, prev });
    }
  }

  function setQuirk(q, { syncMedium = true } = {}) {
    activeQuirk = E.setQuirk(q, { syncMedium });
    if (syncMedium && MEDIUMS.includes(activeQuirk.medium)) {
      activeMedium = activeQuirk.medium;
    }
    if (typeof document !== 'undefined') {
      document.documentElement.dataset.quirk = activeQuirk.id;
      document.documentElement.dataset.medium = activeMedium;
    }
    return activeQuirk;
  }

  let activeAccent = urlParams?.get('accent') || chapter.accent || resolvedVoice?.accent || null;
  function setAccent(hex, surfaces = {}) {
    activeAccent = hex;
    const sheetHex = E.theme?.sheet || surfaces.page || '#f2efe7';
    const inkHex = E.theme?.ink || surfaces.ink || '#231e16';
    const tokens = deriveAccentTokens(hex, { page: sheetHex, card: surfaces.card || '#fffdf6', ink: inkHex });
    if (typeof document !== 'undefined') applyAccentTokens(document.documentElement, tokens);
    setLiveAccent(tokens.accent, { sheet: sheetHex, ink: inkHex });
    E.render();
    return tokens;
  }
  if (activeAccent) setAccent(activeAccent, resolvedVoice ? { page: resolvedVoice.paper, card: resolvedVoice.card, ink: resolvedVoice.ink } : {});

  function setVoice(id, { targetEl = null, setSurfaces = false } = {}) {
    const v = resolveVoice(id);
    activeVoice = v.id;
    setQuirk(v.quirk, { syncMedium: false });
    setMedium(v.medium);
    setAccent(v.accent, { page: v.paper, card: v.card, ink: v.ink });
    if (typeof document !== 'undefined') {
      applyVoice(targetEl || document.documentElement, v, { stage: null, setSurfaces });
    }
    bus.emit('voice:change', { voice: v.id, preset: v });
    return v;
  }

  function setCameraAdjust(adj = null) {
    const rawFov = adj && adj.fov !== undefined && adj.fov !== null && adj.fov !== '' ? Number(adj.fov) : null;
    const rawDist = adj && adj.dist !== undefined && adj.dist !== null && adj.dist !== '' ? Number(adj.dist) : null;
    const rawTarget = Array.isArray(adj?.target) && adj.target.length === 3 && adj.target.every(v => Number.isFinite(+v))
      ? adj.target.map(Number)
      : null;
    camAdjust = adj ? {
      dAz: Number(adj.dAz) || 0,
      dEl: Number(adj.dEl) || 0,
      dDist: Number(adj.dDist) || 0,
      dist: Number.isFinite(rawDist) && rawDist > 0 ? rawDist : null,
      fov: Number.isFinite(rawFov) && rawFov > 0 ? rawFov : null,
      target: rawTarget,
    } : null;
  }

  if (SYNC_TAKES && typeof window !== 'undefined') {
    on(window, 'message', e => {
      const msg = e?.data;
      if (!msg || typeof msg !== 'object' || !String(msg.type || '').startsWith('atlas:')) return;
      if (msg.type === 'atlas:orbit') {
        orbitHome = false;
        if (typeof msg.az === 'number') orbit.az = msg.az;
        if (typeof msg.el === 'number') orbit.el = msg.el;
        if (Array.isArray(msg.pan) && msg.pan.length === 3) orbit.pan.fromArray(msg.pan);
      } else if (msg.type === 'atlas:seek' && typeof msg.t === 'number') {
        if (typeof window.seek === 'function') window.seek(msg.t);
        else { clock = msg.t; scrubbed = msg.t; }
      } else if (msg.type === 'atlas:voice' && msg.voice) {
        setVoice(msg.voice, { setSurfaces: true });
      } else if (msg.type === 'atlas:audit') {
        const sr = sceneReport();
        const lr = labelReport();
        window.parent?.postMessage({
          type: 'atlas:audit-result',
          id: msg.id || null,
          framing: sr.framing,
          occlusion: sr.occlusion,
          labelHidden: lr.filter(x => x.hiddenBy).length,
          labelCount: lr.length,
          voice: activeVoice,
          medium: activeMedium,
          quirk: activeQuirk.id,
        }, '*');
      }
    });
  }

  const stageApi = {
    E, W, N, hooks, step, select, relight, hoverExtern, setMedium, setQuirk, setAccent, setVoice,
    setCameraAdjust, getCameraPose: () => ({ ...lastCamPose, target: [...lastCamPose.target] }),
    easeOrbitHome({ rate = 3.5 } = {}) {
      orbitReturnRate = Math.max(0.5, Number(rate) || 3.5);
      if (RENDER_MODE || isReduced) {
        orbit.az = 0; orbit.el = 0; orbit.pan.set(0, 0, 0); orbitHome = false;
      } else {
        orbitHome = true;
      }
    },
    getOrbitOffset: () => ({ az: +orbit.az.toFixed(3), el: +orbit.el.toFixed(3), pan: orbit.pan.toArray().map(n => +n.toFixed(3)) }),
    setOrbitOffset({ az, el, pan } = {}) {
      orbitHome = false;
      if (typeof az === 'number' && Number.isFinite(az)) orbit.az = az;
      if (typeof el === 'number' && Number.isFinite(el)) orbit.el = el;
      if (Array.isArray(pan) && pan.length === 3) orbit.pan.fromArray(pan.map(Number));
    },
    holdCamera(on = true) {
      camHoldOn = !!on;
      if (!camHoldOn) camHeldPose = null;
      else camHeldPose = { target: [...lastCamPose.target], az: lastCamPose.az, el: lastCamPose.el, dist: lastCamPose.dist, fov: lastCamPose.fov };
    },
    resetOrbit() { orbit.az = 0; orbit.el = 0; orbit.pan.set(0, 0, 0); orbitHome = false; camAdjust = null; },
    setReduced(flag) { isReduced = !!flag; }, labelReport, sceneReport, inspectSceneGraph, destroy, fit, draggable,
    on: bus.on, once: bus.once, off: bus.off, emit: bus.emit,
    get reduced() { return isReduced; },
    get medium() { return activeMedium; },
    get quirk() { return activeQuirk.id; },
    get quirkPreset() { return activeQuirk; },
    get voice() { return activeVoice; },
    get accent() { return activeAccent; },
    get pickIntercept() { return pickIntercept; }, set pickIntercept(fn) { pickIntercept = fn; },
    get cutOverride() { return cutOverride; }, set cutOverride(v) { cutOverride = v; },
    get litOverride() { return litOverride; }, set litOverride(v) { litOverride = v; relight(); },
    get lastLook() { return lastLook; },
    get selected() { return selected; }, get hovered() { return hovered; }, get dragging() { return !!drag; },
    get clock() { return clock; }, set clock(c) { clock = c; },
  };
  if (typeof window !== 'undefined') {
    window.__atlasStage = stageApi;
    window.__atlasInspect = () => stageApi.inspectSceneGraph();
  }
  return stageApi;
}
