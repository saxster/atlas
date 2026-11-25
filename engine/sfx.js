// Pure, zero-dep procedural SFX synthesizer (jsfxr-style recipe -> deterministic Float32Array PCM & WAV).
// Shared by live WebAudio (engine/sound.js) and offline video scoring (cli/score.mjs) so interactive figures
// and rendered MP4s speak the exact same sonic language. Zero DOM, zero Three.js, zero Node built-ins.
import { rng } from './rng.js';
import { resolveVoice } from './voices.js';

export const SFX_WAVEFORMS = Object.freeze(['sine', 'triangle', 'square', 'saw', 'noise']);

const BASE_RECIPE = Object.freeze({
  wave: 'sine',
  freq: 440,
  slide: 0,
  deltaSlide: 0,
  attack: 0.004,
  sustain: 0.03,
  decay: 0.09,
  duty: 0.5,
  dutySweep: 0,
  vibratoDepth: 0,
  vibratoFreq: 0,
  arpMult: 1,
  arpTime: 0,
  lpf: 12000,
  hpf: 20,
  gain: 0.2,
});

export const SFX_PRESETS = Object.freeze({
  click: Object.freeze({
    ...BASE_RECIPE,
    wave: 'triangle',
    freq: 520,
    slide: -0.35,
    attack: 0.001,
    sustain: 0.008,
    decay: 0.032,
    lpf: 4800,
    hpf: 180,
    gain: 0.16,
  }),
  detent: Object.freeze({
    ...BASE_RECIPE,
    wave: 'noise',
    freq: 1900,
    slide: -0.4,
    attack: 0.001,
    sustain: 0.005,
    decay: 0.024,
    lpf: 3600,
    hpf: 850,
    gain: 0.18,
  }),
  boop: Object.freeze({
    ...BASE_RECIPE,
    wave: 'triangle',
    freq: 330,
    slide: 0.22,
    attack: 0.003,
    sustain: 0.022,
    decay: 0.065,
    lpf: 4200,
    hpf: 90,
    gain: 0.18,
  }),
  coin: Object.freeze({
    ...BASE_RECIPE,
    wave: 'triangle',
    freq: 880,
    arpMult: 1.5,
    arpTime: 0.055,
    attack: 0.003,
    sustain: 0.04,
    decay: 0.16,
    lpf: 6800,
    hpf: 140,
    gain: 0.22,
  }),
  confirm: Object.freeze({
    ...BASE_RECIPE,
    wave: 'sine',
    freq: 523.25,
    arpMult: 1.498,
    arpTime: 0.06,
    attack: 0.005,
    sustain: 0.05,
    decay: 0.18,
    lpf: 6000,
    hpf: 80,
    gain: 0.2,
  }),
  step: Object.freeze({
    ...BASE_RECIPE,
    wave: 'sine',
    freq: 392,
    slide: 0.08,
    attack: 0.003,
    sustain: 0.014,
    decay: 0.055,
    lpf: 3400,
    hpf: 100,
    gain: 0.14,
  }),
  knock: Object.freeze({
    ...BASE_RECIPE,
    wave: 'triangle',
    freq: 195,
    slide: -0.45,
    attack: 0.001,
    sustain: 0.01,
    decay: 0.06,
    lpf: 1400,
    hpf: 60,
    gain: 0.26,
  }),
  impact: Object.freeze({
    ...BASE_RECIPE,
    wave: 'noise',
    freq: 260,
    slide: -0.55,
    attack: 0.001,
    sustain: 0.018,
    decay: 0.11,
    lpf: 1800,
    hpf: 45,
    gain: 0.28,
  }),
  zap: Object.freeze({
    ...BASE_RECIPE,
    wave: 'saw',
    freq: 740,
    slide: -0.75,
    deltaSlide: -0.15,
    duty: 0.4,
    attack: 0.002,
    sustain: 0.025,
    decay: 0.095,
    lpf: 5200,
    hpf: 180,
    gain: 0.18,
  }),
  whoosh: Object.freeze({
    ...BASE_RECIPE,
    wave: 'noise',
    freq: 420,
    slide: 0.35,
    deltaSlide: -0.5,
    attack: 0.045,
    sustain: 0.05,
    decay: 0.16,
    lpf: 2400,
    hpf: 220,
    gain: 0.15,
  }),
  alert: Object.freeze({
    ...BASE_RECIPE,
    wave: 'square',
    freq: 440,
    arpMult: 0.75,
    arpTime: 0.075,
    duty: 0.35,
    attack: 0.004,
    sustain: 0.045,
    decay: 0.14,
    lpf: 3200,
    hpf: 120,
    gain: 0.16,
  }),
  paperTurn: Object.freeze({
    ...BASE_RECIPE,
    wave: 'noise',
    freq: 920,
    slide: -0.2,
    attack: 0.018,
    sustain: 0.025,
    decay: 0.09,
    lpf: 2600,
    hpf: 420,
    gain: 0.11,
  }),
});

const clampNum = (v, lo, hi, fallback) => {
  if (v === undefined || v === null || v === '' || typeof v === 'boolean') return fallback;
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : fallback;
};

export function normalizeSfxRecipe(input = 'click') {
  const raw = typeof input === 'string'
    ? (Object.hasOwn(SFX_PRESETS, input) ? SFX_PRESETS[input] : SFX_PRESETS.click)
    : (input && typeof input === 'object' ? input : SFX_PRESETS.click);
  const presetBase = typeof raw.preset === 'string' && Object.hasOwn(SFX_PRESETS, raw.preset) ? SFX_PRESETS[raw.preset] : BASE_RECIPE;
  const wave = SFX_WAVEFORMS.includes(raw.wave) ? raw.wave : presetBase.wave;
  return {
    wave,
    freq: clampNum(raw.freq, 30, 12000, presetBase.freq),
    slide: clampNum(raw.slide, -2, 2, presetBase.slide),
    deltaSlide: clampNum(raw.deltaSlide, -4, 4, presetBase.deltaSlide),
    attack: clampNum(raw.attack, 0, 1.0, presetBase.attack),
    sustain: clampNum(raw.sustain, 0, 2.0, presetBase.sustain),
    decay: clampNum(raw.decay, 0.005, 2.5, presetBase.decay),
    duty: clampNum(raw.duty, 0.05, 0.95, presetBase.duty),
    dutySweep: clampNum(raw.dutySweep, -1, 1, presetBase.dutySweep),
    vibratoDepth: clampNum(raw.vibratoDepth, 0, 0.5, presetBase.vibratoDepth),
    vibratoFreq: clampNum(raw.vibratoFreq, 0, 60, presetBase.vibratoFreq),
    arpMult: clampNum(raw.arpMult, 0.25, 4, presetBase.arpMult),
    arpTime: clampNum(raw.arpTime, 0, 1.5, presetBase.arpTime),
    lpf: clampNum(raw.lpf, 80, 20000, presetBase.lpf),
    hpf: clampNum(raw.hpf, 10, 8000, presetBase.hpf),
    gain: clampNum(raw.gain, 0, 1, presetBase.gain),
  };
}

export function resolveVoiceSfx(voiceOrId, cue = 'click') {
  const voice = voiceOrId && typeof voiceOrId === 'object' && voiceOrId.sfx
    ? voiceOrId
    : resolveVoice(voiceOrId);
  const entry = voice?.sfx && Object.hasOwn(voice.sfx, cue) ? voice.sfx[cue] : cue;
  return normalizeSfxRecipe(entry);
}

export function synthSfxSamples(recipeOrName, { sampleRate = 48000, seed = 1, pitchScale = 1, velocity = 1 } = {}) {
  const r = normalizeSfxRecipe(recipeOrName);
  const sr = Math.max(8000, Math.min(96000, Math.round(Number(sampleRate) || 48000)));
  const totalSec = Math.max(0.012, r.attack + r.sustain + r.decay);
  const n = Math.max(1, Math.ceil(totalSec * sr));
  const out = new Float32Array(n);

  const pScale = clampNum(pitchScale, 0.1, 8, 1);
  const vScale = clampNum(velocity, 0, 2, 1);
  const rand = rng(seed || 1);

  const atkSamples = Math.max(1, Math.round(r.attack * sr));
  const susSamples = Math.round(r.sustain * sr);
  const decSamples = Math.max(1, n - atkSamples - susSamples);
  const arpSample = r.arpTime > 0 ? Math.round(r.arpTime * sr) : -1;

  // 1-pole IIR filter coefficients
  const rcLp = 1 / (2 * Math.PI * Math.min(r.lpf, sr * 0.45));
  const dt = 1 / sr;
  const alphaLp = dt / (rcLp + dt);
  const rcHp = 1 / (2 * Math.PI * Math.max(5, r.hpf));
  const alphaHp = rcHp / (rcHp + dt);

  let phase = 0;
  let vibPhase = 0;
  let freq = r.freq * pScale;
  let slideRate = r.slide;
  let duty = r.duty;
  let arpApplied = false;
  let noiseSample = rand.next() * 2 - 1;
  let prevPhase = 0;
  let lp = 0;
  let hp = 0;
  let prevRaw = 0;
  const tailSamples = Math.min(n, Math.max(1, Math.round(0.002 * sr)));

  for (let i = 0; i < n; i++) {
    if (!arpApplied && arpSample >= 0 && i >= arpSample) {
      freq *= r.arpMult;
      arpApplied = true;
    }
    slideRate += r.deltaSlide * dt;
    freq = Math.max(25, Math.min(sr * 0.45, freq * (1 + slideRate * dt * 2.5)));
    duty = Math.max(0.05, Math.min(0.95, duty + r.dutySweep * dt));

    let instFreq = freq;
    if (r.vibratoDepth > 0 && r.vibratoFreq > 0) {
      vibPhase += (2 * Math.PI * r.vibratoFreq) * dt;
      instFreq *= 1 + r.vibratoDepth * Math.sin(vibPhase);
    }

    phase += instFreq * dt;
    if (phase >= 1) {
      phase -= Math.floor(phase);
      if (r.wave === 'noise') noiseSample = rand.next() * 2 - 1;
    } else if (r.wave === 'noise' && Math.floor(phase * 2) !== Math.floor(prevPhase * 2)) {
      noiseSample = rand.next() * 2 - 1;
    }
    prevPhase = phase;

    let raw = 0;
    if (r.wave === 'sine') raw = Math.sin(2 * Math.PI * phase);
    else if (r.wave === 'triangle') raw = 1 - 4 * Math.abs(Math.round(phase - 0.25) - (phase - 0.25));
    else if (r.wave === 'square') raw = phase < duty ? 1 : -1;
    else if (r.wave === 'saw') raw = 2 * phase - 1;
    else raw = noiseSample;

    // Filter stage
    lp += alphaLp * (raw - lp);
    hp = alphaHp * (hp + lp - prevRaw);
    prevRaw = lp;

    // Envelope stage
    let env;
    if (i < atkSamples) env = i / atkSamples;
    else if (i < atkSamples + susSamples) env = 1;
    else {
      const u = (i - atkSamples - susSamples) / decSamples;
      env = Math.max(0, 1 - u);
      env = env * env;
    }

    // Soft micro-fade over final 2 ms so loops/buffers never click at end
    const tailFade = i > n - tailSamples ? (n - i) / tailSamples : 1;
    const sample = hp * env * tailFade * r.gain * vScale;
    out[i] = sample < -1 ? -1 : sample > 1 ? 1 : sample;
  }

  return out;
}

export function encodeWav(left, right = left, sampleRate = 48000) {
  const sr = Math.max(8000, Math.min(96000, Math.round(Number(sampleRate) || 48000)));
  const L = left instanceof Float32Array ? left : Float32Array.from(left || []);
  const R = right instanceof Float32Array ? right : Float32Array.from(right || L);
  const frames = Math.min(L.length, R.length);
  const dataBytes = frames * 4;
  const buf = new Uint8Array(44 + dataBytes);
  const view = new DataView(buf.buffer);

  const writeAscii = (offset, str) => {
    for (let i = 0; i < str.length; i++) buf[offset + i] = str.charCodeAt(i);
  };
  writeAscii(0, 'RIFF');
  view.setUint32(4, 36 + dataBytes, true);
  writeAscii(8, 'WAVEfmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 2, true);
  view.setUint32(24, sr, true);
  view.setUint32(28, sr * 4, true);
  view.setUint16(32, 4, true);
  view.setUint16(34, 16, true);
  writeAscii(36, 'data');
  view.setUint32(40, dataBytes, true);

  for (let i = 0; i < frames; i++) {
    const sl = Math.max(-1, Math.min(1, L[i]));
    const srVal = Math.max(-1, Math.min(1, R[i]));
    view.setInt16(44 + i * 4, Math.round(sl * 32767), true);
    view.setInt16(46 + i * 4, Math.round(srVal * 32767), true);
  }
  return buf;
}
