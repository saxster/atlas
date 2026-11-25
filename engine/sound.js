// Multi-sensory procedural WebAudio synthesis kit for @saxster/atlas (zero external audio files).
// Consolidates playTone across phys_kit/bio_kit/chem_kit and adds tactile micro-cues inspired by
// Josh Comeau (rising-pitch boops), Nicky Case (directional stereo clicks), Bruno Simon (velocity knocks),
// thebuggeddev/electric-motor (continuous resonant motor/field hum + muted-by-default sound pill),
// jsfxr (unified deterministic PCM recipe synth via engine/sfx.js), and Howler.js (limiter, voice cap,
// tab-visibility ducking, iOS unlock, and 3D spatial panner).
// Safe to import in headless Node (selftest.mjs): touches window/document/AudioContext only when called.
import { synthSfxSamples, normalizeSfxRecipe, resolveVoiceSfx } from './sfx.js';

function connectOut(ctx, node, pan = 0, destination = null) {
  const dest = destination || ctx.destination;
  if (pan && typeof ctx.createStereoPanner === 'function') {
    const p = ctx.createStereoPanner();
    p.pan.setValueAtTime(Math.max(-1, Math.min(1, pan)), ctx.currentTime);
    node.connect(p);
    p.connect(dest);
  } else {
    node.connect(dest);
  }
}

function readyCtx(ctx) {
  if (!ctx || ctx.state === 'closed') return false;
  if (ctx.state === 'suspended') ctx.resume?.().catch?.(() => {});
  return true;
}

// Gentle pitched tone with optional exponential pitch slide and stereo pan.
export function playTone(ctx, { freq = 220, dur = 0.07, type = 'sine', gain = 0.04, slideTo = null, pan = 0 } = {}) {
  if (!readyCtx(ctx)) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(Math.max(40, Math.min(3200, freq)), now);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(40, Math.min(3200, slideTo)), now + dur);
  g.gain.setValueAtTime(Math.max(0.0001, gain), now);
  g.gain.exponentialRampToValueAtTime(0.0005, now + dur);
  osc.connect(g);
  connectOut(ctx, g, pan);
  osc.start(now);
  osc.stop(now + dur + 0.015);
}

// Josh Comeau style playful spring boop: consecutive steps/streaks ascend by semitones (2^(streak/12)).
export function playBoop(ctx, { streak = 0, baseFreq = 330, dur = 0.075, gain = 0.045, pan = 0 } = {}) {
  const semi = Math.max(0, Math.min(12, streak));
  const f0 = baseFreq * (2 ** (semi / 12));
  playTone(ctx, { freq: f0 * 0.92, slideTo: f0 * 1.12, dur, type: 'triangle', gain, pan });
}

// Directional detent / brush commutator click: crisp filtered noise burst + subtle up/down pitch chirp.
let noiseCache = new WeakMap();
function getClickBuffer(ctx) {
  if (noiseCache.has(ctx)) return noiseCache.get(ctx);
  const len = Math.max(64, Math.floor(ctx.sampleRate * 0.028));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  let s = 0x5eed1234;
  for (let i = 0; i < len; i++) {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    const white = (s / 0xffffffff) * 2 - 1;
    const env = (1 - i / len) ** 3;
    d[i] = white * env;
  }
  noiseCache.set(ctx, buf);
  return buf;
}

export function playClick(ctx, { dir = 1, pan = 0, gain = 0.08 } = {}) {
  if (!readyCtx(ctx)) return;
  const now = ctx.currentTime;
  if (typeof ctx.createBufferSource === 'function' && typeof ctx.createBiquadFilter === 'function') {
    const src = ctx.createBufferSource();
    src.buffer = getClickBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(dir >= 0 ? 2350 : 1650, now);
    bp.Q.setValueAtTime(2.2, now);
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, now);
    src.connect(bp);
    bp.connect(g);
    connectOut(ctx, g, pan);
    src.start(now);
  }
  playTone(ctx, { freq: dir >= 0 ? 480 : 380, slideTo: dir >= 0 ? 640 : 270, dur: 0.032, type: 'sine', gain: gain * 0.35, pan });
}

// Bruno Simon velocity-gated tabletop knock with quadratic perceptual loudness and 60ms cooldown.
let lastKnockAt = 0;
export function playKnock(ctx, { velocity = 1, minV = 0.15, maxV = 4, jitter = 0, gain = 0.09, pan = 0 } = {}) {
  if (!readyCtx(ctx) || velocity < minV) return;
  const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
  if (nowMs - lastKnockAt < 60) return;
  lastKnockAt = nowMs;
  const norm = Math.max(0.15, Math.min(1, (velocity - minV) / Math.max(1e-6, maxV - minV)));
  const vol = gain * norm * norm;
  const rate = 1 + Math.max(-0.2, Math.min(0.25, jitter));
  const f = 195 * rate;
  playTone(ctx, { freq: f, slideTo: f * 0.62, dur: 0.055, type: 'triangle', gain: vol, pan });
  playTone(ctx, { freq: f * 1.58, dur: 0.032, type: 'sine', gain: vol * 0.45, pan });
}

const finiteOr = (v, fb) => (v !== undefined && v !== null && v !== '' && typeof v !== 'boolean' && Number.isFinite(Number(v)) ? Number(v) : fb);

// Continuous speed-coupled resonant hum (inspired by thebuggeddev/electric-motor sound.ts).
export function createHum(ctx, { baseFreq = 55, maxBoost = 75, maxGain = 0.06, destination = null } = {}) {
  if (!readyCtx(ctx) || typeof ctx.createBiquadFilter !== 'function') {
    return { update() {}, stop() {} };
  }
  const now = ctx.currentTime;
  const osc1 = ctx.createOscillator();
  const osc2 = ctx.createOscillator();
  const lp = ctx.createBiquadFilter();
  const g = ctx.createGain();
  osc1.type = 'sawtooth';
  osc2.type = 'triangle';
  osc1.frequency.setValueAtTime(baseFreq, now);
  osc2.frequency.setValueAtTime(baseFreq * 2, now);
  lp.type = 'lowpass';
  lp.Q.setValueAtTime(2.0, now);
  lp.frequency.setValueAtTime(280, now);
  g.gain.setValueAtTime(0.0001, now);
  osc1.connect(lp);
  osc2.connect(lp);
  lp.connect(g);
  g.connect(destination || ctx.destination);
  osc1.start(now);
  osc2.start(now);
  let stopped = false;
  return {
    update(speedNorm = 0) {
      if (stopped || !readyCtx(ctx)) return;
      const a = Math.max(0, Math.min(1, Math.abs(speedNorm)));
      const t = ctx.currentTime;
      const f = baseFreq + maxBoost * a;
      osc1.frequency.setTargetAtTime(f, t, 0.08);
      osc2.frequency.setTargetAtTime(f * 2, t, 0.08);
      lp.frequency.setTargetAtTime(280 + 880 * a, t, 0.08);
      g.gain.setTargetAtTime(a < 0.01 ? 0.0001 : maxGain * (0.2 + 0.8 * a), t, 0.1);
    },
    stop() {
      if (stopped) return;
      stopped = true;
      try {
        const t = ctx.currentTime;
        g.gain.setTargetAtTime(0.0001, t, 0.04);
        osc1.stop(t + 0.15);
        osc2.stop(t + 0.15);
      } catch {}
    },
  };
}

// Muted-by-default Sound toggle pill for standalone figures (never plays in ?render or without explicit click).
export function mountSoundToggle(anchorEl, { onToggle = null, place = 'after', label = 'Sound', engine = null } = {}) {
  if (!anchorEl || typeof document === 'undefined') return null;
  if (typeof location !== 'undefined' && /[?&]render\b/.test(location.search)) return null;
  let on = engine ? !engine.muted : false, ctx = null;
  const wrap = document.createElement('button');
  wrap.type = 'button';
  wrap.className = 'playbtn soundtoggle';
  wrap.setAttribute('aria-pressed', String(on));
  const sync = () => {
    wrap.textContent = on ? `${label}: On` : label;
    wrap.setAttribute('aria-pressed', String(on));
  };
  sync();
  if (place === 'before') anchorEl.before(wrap);
  else anchorEl.after(wrap);
  wrap.onclick = () => {
    on = !on;
    if (engine) {
      engine.setMuted(!on);
      if (on) engine.unlock?.();
      if (on && engine.ctx) playBoop(engine.ctx, { streak: 2, gain: 0.03 });
      sync();
      onToggle?.(on, engine.ctx);
      return;
    }
    if (on && !ctx && typeof window !== 'undefined') {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (Ctor) { try { ctx = new Ctor(); } catch {} }
    }
    if (on && ctx) {
      readyCtx(ctx);
      playBoop(ctx, { streak: 2, gain: 0.03 });
    } else if (!on && ctx) {
      ctx.suspend?.().catch?.(() => {});
    }
    sync();
    onToggle?.(on, ctx);
  };
  return {
    el: wrap,
    get on() { return on; },
    get ctx() { return engine ? engine.ctx : ctx; },
    destroy() {
      on = false;
      if (!engine) {
        try { ctx?.close?.(); } catch {}
      }
      wrap.remove();
    },
  };
}

// ---------- jsfxr recipe playback, bounded AudioBuffer cache, Howler-style voice-capped engine & 3D spatial ----------
const recipeBufferCache = new WeakMap();
const MAX_CACHED_BUFFERS = 64;

function getRecipeAudioBuffer(ctx, recipe, { pitchScale = 1, velocity = 1, seed = 1 } = {}) {
  if (typeof ctx.createBuffer !== 'function') return null;
  const sr = ctx.sampleRate || 48000;
  const key = JSON.stringify([recipe, sr, +Number(pitchScale).toFixed(3), +Number(velocity).toFixed(2), seed]);
  let map = recipeBufferCache.get(ctx);
  if (!map) {
    map = new Map();
    recipeBufferCache.set(ctx, map);
  }
  const hit = map.get(key);
  if (hit) {
    map.delete(key);
    map.set(key, hit);
    return hit;
  }
  const samples = synthSfxSamples(recipe, { sampleRate: sr, seed, pitchScale, velocity });
  const buf = ctx.createBuffer(1, samples.length, sr);
  if (typeof buf.copyToChannel === 'function') buf.copyToChannel(samples, 0);
  else buf.getChannelData(0).set(samples);
  if (map.size >= MAX_CACHED_BUFFERS) {
    const oldest = map.keys().next().value;
    if (oldest !== undefined) map.delete(oldest);
  }
  map.set(key, buf);
  return buf;
}

export function playRecipe(ctx, recipeOrName, {
  pitchScale = 1,
  velocity = 1,
  pan = 0,
  gain = 1,
  seed = 1,
  voice = null,
  destination = null,
  onVoiceStart = null,
} = {}) {
  const gainVal = Math.max(0, Math.min(2, finiteOr(gain, 1)));
  const velVal = Math.max(0, Math.min(2, finiteOr(velocity, 1)));
  const vol = gainVal * velVal;
  if (vol <= 0 || !readyCtx(ctx) || typeof ctx.createBufferSource !== 'function') return null;
  const recipe = typeof recipeOrName === 'string' && voice
    ? resolveVoiceSfx(voice, recipeOrName)
    : normalizeSfxRecipe(recipeOrName);
  const buf = getRecipeAudioBuffer(ctx, recipe, { pitchScale, velocity: 1, seed });
  if (!buf) return null;
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const g = ctx.createGain();
  const now = ctx.currentTime;
  g.gain.setValueAtTime(Math.max(0.0001, vol), now);
  src.connect(g);
  connectOut(ctx, g, pan, destination);
  onVoiceStart?.(src, g);
  src.start(now);
  return src;
}

function toVec3(v) {
  if (!v) return [0, 0, 0];
  if (Array.isArray(v)) return [Number(v[0]) || 0, Number(v[1]) || 0, Number(v[2]) || 0];
  if (typeof v === 'object') return [Number(v.x) || 0, Number(v.y) || 0, Number(v.z) || 0];
  return [0, 0, 0];
}

function cameraBasis(camera) {
  const pos = toVec3(camera?.position ?? camera?.pos ?? [0, 0, 10]);
  let right = camera?.right ? toVec3(camera.right) : null;
  let forward = camera?.forward ? toVec3(camera.forward) : null;
  let up = camera?.up ? toVec3(camera.up) : null;
  const m = camera?.matrixWorld?.elements;
  if ((!right || !forward || !up) && m && m.length >= 11) {
    if (!right) right = [m[0], m[1], m[2]];
    if (!up) up = [m[4], m[5], m[6]];
    if (!forward) forward = [-m[8], -m[9], -m[10]];
  }
  if (!right) right = [1, 0, 0];
  if (!up) up = [0, 1, 0];
  if (!forward) forward = [0, 0, -1];
  return { pos, right, forward, up };
}

export function computeSpatialMix(worldPos, camera, { refDistance = 4, maxDistance = 40, rolloff = 1 } = {}) {
  const [wx, wy, wz] = toVec3(worldPos);
  const { pos, right } = cameraBasis(camera);
  const dx = wx - pos[0], dy = wy - pos[1], dz = wz - pos[2];
  const dist = Math.hypot(dx, dy, dz);
  if (dist < 1e-6) return { pan: 0, gain: 1, dist: 0, dx: 0, dy: 0, dz: 0 };
  const invD = 1 / dist;
  const rLen = Math.hypot(right[0], right[1], right[2]) || 1;
  const pan = Math.max(-1, Math.min(1, ((dx * right[0] + dy * right[1] + dz * right[2]) * invD) / rLen));
  const clampedDist = Math.min(Math.max(dist, refDistance), maxDistance);
  const atten = refDistance / (refDistance + rolloff * Math.max(0, clampedDist - refDistance));
  return { pan, gain: Math.max(0.05, Math.min(1, atten)), dist, dx, dy, dz };
}

export function playSpatial(ctx, recipeOrName, worldPos, camera, {
  refDistance = 4,
  maxDistance = 40,
  rolloff = 1,
  gain = 1,
  ...opts
} = {}) {
  const mix = computeSpatialMix(worldPos, camera, { refDistance, maxDistance, rolloff });
  const gainVal = Math.max(0, Math.min(2, finiteOr(gain, 1)));
  const velVal = Math.max(0, Math.min(2, finiteOr(opts.velocity, 1)));
  const vol = gainVal * velVal;
  if (vol <= 0 || !readyCtx(ctx)) return null;
  if (typeof ctx.createPanner === 'function') {
    const recipe = typeof recipeOrName === 'string' && opts.voice
      ? resolveVoiceSfx(opts.voice, recipeOrName)
      : normalizeSfxRecipe(recipeOrName);
    const buf = getRecipeAudioBuffer(ctx, recipe, { pitchScale: opts.pitchScale ?? 1, velocity: 1, seed: opts.seed ?? 1 });
    if (!buf || typeof ctx.createBufferSource !== 'function') return null;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const g = ctx.createGain();
    g.gain.setValueAtTime(Math.max(0.0001, vol), ctx.currentTime);
    const panner = ctx.createPanner();
    panner.panningModel = 'equalpower';
    panner.distanceModel = 'inverse';
    panner.refDistance = refDistance;
    panner.maxDistance = maxDistance;
    panner.rolloffFactor = rolloff;
    const [wx, wy, wz] = toVec3(worldPos);
    const { pos, forward, up } = cameraBasis(camera);
    if (panner.positionX) {
      panner.positionX.setValueAtTime(wx, ctx.currentTime);
      panner.positionY.setValueAtTime(wy, ctx.currentTime);
      panner.positionZ.setValueAtTime(wz, ctx.currentTime);
    } else panner.setPosition?.(wx, wy, wz);
    const listener = ctx.listener;
    if (listener?.positionX) {
      listener.positionX.setValueAtTime(pos[0], ctx.currentTime);
      listener.positionY.setValueAtTime(pos[1], ctx.currentTime);
      listener.positionZ.setValueAtTime(pos[2], ctx.currentTime);
      listener.forwardX?.setValueAtTime(forward[0], ctx.currentTime);
      listener.forwardY?.setValueAtTime(forward[1], ctx.currentTime);
      listener.forwardZ?.setValueAtTime(forward[2], ctx.currentTime);
      listener.upX?.setValueAtTime(up[0], ctx.currentTime);
      listener.upY?.setValueAtTime(up[1], ctx.currentTime);
      listener.upZ?.setValueAtTime(up[2], ctx.currentTime);
    } else if (listener) {
      listener.setPosition?.(pos[0], pos[1], pos[2]);
      listener.setOrientation?.(forward[0], forward[1], forward[2], up[0], up[1], up[2]);
    }
    src.connect(g);
    g.connect(panner);
    panner.connect(opts.destination || ctx.destination);
    opts.onVoiceStart?.(src, g);
    src.start(ctx.currentTime);
    return src;
  }
  return playRecipe(ctx, recipeOrName, { ...opts, pan: mix.pan, gain: gainVal * mix.gain, velocity: velVal });
}

export function createSoundEngine({
  maxVoices = 12,
  masterGain = 0.85,
  voice = null,
  lifecycle = null,
  renderOnly = false,
} = {}) {
  const isRender = Boolean(renderOnly || (typeof location !== 'undefined' && /[?&]render\b/.test(location.search)));
  const voiceCap = Math.max(1, Math.floor(finiteOr(maxVoices, 12)));
  let ctx = null;
  let master = null;
  let limiter = null;
  let muted = true;
  let hidden = typeof document !== 'undefined' ? !!document.hidden : false;
  let activeVoiceId = voice;
  let gainLevel = Math.max(0, Math.min(1, finiteOr(masterGain, 0.85)));
  const active = new Set();
  const hums = new Set();
  let destroyed = false;

  const ensureBus = () => {
    if (destroyed || isRender || typeof window === 'undefined') return null;
    if (!ctx) {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return null;
      try { ctx = new Ctor(); } catch { return null; }
      master = ctx.createGain();
      master.gain.setValueAtTime(muted || hidden ? 0.0001 : gainLevel, ctx.currentTime);
      if (typeof ctx.createDynamicsCompressor === 'function') {
        limiter = ctx.createDynamicsCompressor();
        limiter.threshold.setValueAtTime(-6, ctx.currentTime);
        limiter.knee.setValueAtTime(12, ctx.currentTime);
        limiter.ratio.setValueAtTime(8, ctx.currentTime);
        limiter.attack.setValueAtTime(0.002, ctx.currentTime);
        limiter.release.setValueAtTime(0.08, ctx.currentTime);
        master.connect(limiter);
        limiter.connect(ctx.destination);
      } else {
        master.connect(ctx.destination);
      }
    }
    return ctx;
  };

  const syncGain = () => {
    if (!ctx || !master) return;
    const target = muted || hidden ? 0.0001 : gainLevel;
    master.gain.setTargetAtTime(target, ctx.currentTime, 0.03);
  };

  const trackVoice = src => {
    if (!src) return;
    while (active.size >= voiceCap) {
      const oldest = active.values().next().value;
      active.delete(oldest);
      try { oldest.stop?.(); } catch {}
    }
    active.add(src);
    src.onended = () => active.delete(src);
  };

  const onVis = () => {
    hidden = typeof document !== 'undefined' ? !!document.hidden : false;
    syncGain();
  };
  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVis);

  const onGestureUnlock = () => {
    if (muted || isRender || destroyed) return;
    const c = ensureBus();
    if (c) readyCtx(c);
  };
  if (typeof window !== 'undefined') {
    window.addEventListener('pointerdown', onGestureUnlock, { passive: true });
    window.addEventListener('keydown', onGestureUnlock, { passive: true });
  }

  return {
    get muted() { return muted; },
    get activeVoices() { return active.size; },
    get ctx() { return ctx; },
    setVoice(v) { activeVoiceId = v; },
    setMuted(flag) {
      muted = Boolean(flag);
      if (!muted) {
        const c = ensureBus();
        if (c) readyCtx(c);
      }
      syncGain();
      return muted;
    },
    setHidden(flag) {
      hidden = Boolean(flag);
      syncGain();
    },
    setMasterGain(v) {
      gainLevel = Math.max(0, Math.min(1, finiteOr(v, gainLevel)));
      syncGain();
    },
    unlock() {
      if (muted || isRender) return false;
      const c = ensureBus();
      if (!c) return false;
      readyCtx(c);
      syncGain();
      return true;
    },
    play(recipeOrName, opts = {}) {
      if (muted || hidden || isRender || (lifecycle && lifecycle.active === false)) return null;
      const c = ensureBus();
      if (!c) return null;
      return playRecipe(c, recipeOrName, {
        voice: activeVoiceId,
        ...opts,
        destination: master,
        onVoiceStart: trackVoice,
      });
    },
    playSpatial(recipeOrName, worldPos, camera, opts = {}) {
      if (muted || hidden || isRender || (lifecycle && lifecycle.active === false)) return null;
      const c = ensureBus();
      if (!c) return null;
      return playSpatial(c, recipeOrName, worldPos, camera, {
        voice: activeVoiceId,
        ...opts,
        destination: master,
        onVoiceStart: trackVoice,
      });
    },
    hum(opts = {}) {
      const c = ensureBus();
      if (!c) return { update() {}, stop() {} };
      const h = createHum(c, { ...opts, destination: opts.destination ?? master });
      hums.add(h);
      return {
        update(v) { if (!muted && !hidden) h.update(v); },
        stop() { hums.delete(h); h.stop(); },
      };
    },
    destroy() {
      destroyed = true;
      if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVis);
      if (typeof window !== 'undefined') {
        window.removeEventListener('pointerdown', onGestureUnlock);
        window.removeEventListener('keydown', onGestureUnlock);
      }
      for (const h of hums) try { h.stop(); } catch {}
      hums.clear();
      for (const src of active) try { src.stop?.(); } catch {}
      active.clear();
      try { ctx?.close?.(); } catch {}
      ctx = null;
      master = null;
      limiter = null;
    },
  };
}
