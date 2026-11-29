// node cli/score.mjs <timeline.json> [<silent.mp4> <out.mp4>] — a soundtrack made by code, timed to the figure.
// A quiet lo-fi bed (four warm chords, a soft kick and brushed hats, a little vinyl hiss), a bell at every page turn
// or step start, and a soft pluck at each designed event (a coin landing, a column growing), pitched from the chord
// underneath. Seeded, so the same timeline gives the same sound. Then ffmpeg's loudnorm, two passes, to −14 LUFS
// integrated and −1 dBTP, and a measuring pass to prove it. With a video, the audio is muxed in (video copied).
// Without one it writes <timeline>.wav. Needs ffmpeg on PATH.
import fs from 'node:fs';
import { execFileSync, spawnSync } from 'node:child_process';
import { rng } from '../engine/rng.js';
import { synthSfxSamples, resolveVoiceSfx, encodeWav } from '../engine/sfx.js';

const [timelineFile, silentVideo, outVideo] = process.argv.slice(2);
if (!timelineFile) { console.log('usage: node cli/score.mjs <timeline.json> [<silent.mp4> <out.mp4>]'); process.exit(2); }
const T = JSON.parse(fs.readFileSync(timelineFile, 'utf8'));
if (!Number.isFinite(T.duration) || T.duration <= 0) { console.error('FAIL invalid timeline duration'); process.exit(2); }
const rawStarts = Array.isArray(T.starts) ? T.starts : [];
const rawEvents = Array.isArray(T.events) ? T.events : [];
const SR = 48000, N = Math.ceil((T.duration + 0.05) * SR);
const L = new Float32Array(N), Rt = new Float32Array(N);
const fgL = new Float32Array(N), fgR = new Float32Array(N);
const rand = rng(20261030);
const hz = m => 440 * 2 ** ((m - 69) / 12);
const add = (i, l, r = l) => { if (i >= 0 && i < N) { L[i] += l; Rt[i] += r; } };
const addFg = (i, l, r = l) => { if (i >= 0 && i < N) { L[i] += l; Rt[i] += r; fgL[i] += l; fgR[i] += r; } };

// ---------- the bed: 72 bpm, a chord every two bars ----------
const BEAT = 60 / 72, BAR = 4 * BEAT, CHORD = 2 * BAR;
const CHORDS = [[53, 57, 60, 64, 67], [50, 53, 57, 60, 64], [46, 53, 57, 62, 65], [48, 55, 57, 62, 64]];   // Fmaj9 Dm9 B♭maj9 C6/9
const chordAt = t => CHORDS[Math.max(0, Math.floor(t / CHORD)) % CHORDS.length];
for (let c = 0; c * CHORD < T.duration; c++) {
  const start = c * CHORD, notes = CHORDS[c % CHORDS.length];
  const a = 1.6, len = CHORD + 1.8;   // slow swell in, ring over the next chord
  notes.forEach((m, k) => {
    const f = hz(m), det = 1 + (k - 2) * 0.0012, pan = 0.5 + (k - 2) * 0.12;
    for (let j = 0; j < len * SR; j++) {
      const t = j / SR, env = Math.min(1, t / a) * Math.min(1, Math.max(0, (len - t) / 1.8));
      const ph = 2 * Math.PI * f * det * t, v = (Math.sin(ph) + 0.18 * Math.sin(2 * ph + 0.3) + 0.05 * Math.sin(3 * ph)) * env * 0.035;
      add(Math.round((start + t) * SR), v * (1 - pan) * 2, v * pan * 2);
    }
  });
  // the root an octave down, for warmth
  const f = hz(notes[0] - 12);
  for (let j = 0; j < len * SR; j++) {
    const t = j / SR, env = Math.min(1, t / a) * Math.min(1, Math.max(0, (len - t) / 1.8));
    add(Math.round((start + t) * SR), Math.sin(2 * Math.PI * f * t) * env * 0.05);
  }
}
// kick on 1 and 3, hats on the off-beats, all soft
for (let b = 0; b * BEAT < T.duration; b++) {
  const at = Math.round(b * BEAT * SR);
  if (b % 2 === 0) for (let j = 0; j < 0.35 * SR; j++) {
    const t = j / SR, f = 48 + 60 * Math.exp(-t * 30);
    add(at + j, Math.sin(2 * Math.PI * f * t) * Math.exp(-t * 9) * 0.16);
  }
  const off = at + Math.round(BEAT * SR / 2);
  for (let j = 0; j < 0.05 * SR; j++) { const v = (rand.next() * 2 - 1) * Math.exp(-j / SR * 90) * 0.022; add(off + j, v * 0.8, v * 1.2); }
}
// vinyl hiss and the odd crackle
for (let i = 0; i < N; i++) {
  const h = (rand.next() * 2 - 1) * 0.0025; add(i, h, h);
  if (rand.next() < 0.00004) { const v = (rand.next() * 2 - 1) * 0.05; add(i, v, v * 0.6); }
}

// ---------- the figure: a bell at each page or step, a pluck at each event ----------
const bell = (t0, gain) => {
  const notes = chordAt(t0), f = hz(notes[notes.length - 1] + 12);
  for (let j = 0; j < 2.2 * SR; j++) {
    const t = j / SR, e = Math.exp(-t * 2.2);
    addFg(Math.round((t0 + t) * SR), (Math.sin(2 * Math.PI * f * t) + 0.4 * Math.sin(2 * Math.PI * f * 2.76 * t) * Math.exp(-t * 4)) * e * gain);
  }
};
const pluck = (t0, k, gain) => {
  const notes = chordAt(t0), f = hz(notes[k % notes.length] + 24), pan = 0.3 + 0.4 * ((k * 0.618) % 1);
  for (let j = 0; j < 0.5 * SR; j++) {
    const t = j / SR, e = Math.exp(-t * 11) * Math.min(1, t * 400);
    const v = (Math.sin(2 * Math.PI * f * t) + 0.3 * Math.sin(4 * Math.PI * f * t)) * e * gain;
    addFg(Math.round((t0 + t) * SR), v * (1 - pan) * 2, v * pan * 2);
  }
};
const starts = new Set(rawStarts.map(t => Math.round(t * 100)));
rawStarts.forEach(t => bell(t + 0.02, 0.07));
// events: one sound per 60 ms at most; dense runs (a coin a month) play softer, so they read as a texture
const ev = [...new Set(rawEvents.map(t => Math.round(t * 100) / 100))].filter(t => t >= 0 && t < T.duration && !starts.has(Math.round(t * 100))).sort((a, b) => a - b);
const playedEvents = [];
let last = -1;
ev.forEach((t, k) => {
  if (t - last < 0.06) return;
  const gap = Math.min(t - last, (ev[k + 1] ?? Infinity) - t); last = t;
  pluck(t, k, gap < 0.3 ? 0.03 : 0.06);
  playedEvents.push(t);
});

// optional jsfxr cues (shared with live engine/sound.js) keyed by T.voice / T.cues
const cueTimes = [];
if (Array.isArray(T.cues)) {
  T.cues.forEach((cueSpec, idx) => {
    const t0 = Number(cueSpec?.t);
    if (!Number.isFinite(t0) || t0 < 0 || t0 >= T.duration) return;
    const recipe = cueSpec.recipe ?? resolveVoiceSfx(cueSpec.voice || T.voice || 'bugged-sketchbook', cueSpec.cue || 'click');
    const pcm = synthSfxSamples(recipe, {
      sampleRate: SR,
      seed: (idx + 1) * 131,
      pitchScale: cueSpec.pitchScale ?? 1,
      velocity: cueSpec.velocity ?? 1,
    });
    const gain = Math.max(0, Math.min(1, cueSpec.gain ?? 0.35));
    const pan = Math.max(-1, Math.min(1, cueSpec.pan ?? 0));
    const lGain = gain * Math.cos((pan + 1) * Math.PI * 0.25) * 1.414;
    const rGain = gain * Math.sin((pan + 1) * Math.PI * 0.25) * 1.414;
    const at = Math.round(t0 * SR);
    for (let j = 0; j < pcm.length; j++) addFg(at + j, pcm[j] * lGain, pcm[j] * rGain);
    cueTimes.push(t0);
  });
}

// fade in and out
for (let i = 0; i < N; i++) {
  const t = i / SR, g = Math.min(1, t / 1.0) * Math.min(1, Math.max(0, (T.duration - t) / 2.0));
  L[i] *= g; Rt[i] *= g; fgL[i] *= g; fgR[i] *= g;
}

// ---------- A/V impulse cross-correlation sync check ----------
const BIN_MS = 10, BIN_SAMPLES = Math.round(SR * (BIN_MS / 1000)), NBINS = Math.ceil(N / BIN_SAMPLES);
const envBins = new Float64Array(NBINS);
for (let i = 0; i < N; i++) {
  envBins[Math.floor(i / BIN_SAMPLES)] += 0.5 * (fgL[i] * fgL[i] + fgR[i] * fgR[i]);
}
const onsetBins = new Float64Array(NBINS);
for (let b = 1; b < NBINS; b++) onsetBins[b] = Math.max(0, envBins[b] - envBins[b - 1]);
const expectedBeats = [
  ...rawStarts.map(t => ({ t, w: 1.0 })),
  ...playedEvents.map(t => ({ t, w: 0.6 })),
  ...cueTimes.map(t => ({ t, w: 0.75 })),
].filter(b => b.t >= 0.2 && b.t <= T.duration - 0.5);
let bestLagMs = 0, syncOk = true;
if (expectedBeats.length > 0 && envBins.some(v => v > 0)) {
  let bestScore = -Infinity;
  for (let lagBins = -10; lagBins <= 10; lagBins++) {
    let score = 0;
    for (const beat of expectedBeats) {
      const idx = Math.floor(Math.round(beat.t * SR) / BIN_SAMPLES) + lagBins;
      for (let d = 0; d <= 2; d++) {
        if (idx + d >= 0 && idx + d < NBINS) score += beat.w * onsetBins[idx + d] * (1 - d * 0.25);
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestLagMs = lagBins * BIN_MS;
    }
  }
  syncOk = bestLagMs >= -10 && bestLagMs <= 30;
}
console.log(syncOk ? 'PASS' : 'FAIL', `av-sync impulse offset ${bestLagMs >= 0 ? '+' : ''}${bestLagMs} ms (target -10..+30 ms across ${expectedBeats.length} cues)`);

// ---------- write, normalise, measure ----------
const stem = timelineFile.replace(/(?:\.timeline)?\.json$/, '');
const raw = stem + '.raw.wav', wav = stem + '.wav';
let peak = 0;
for (let i = 0; i < N; i++) peak = Math.max(peak, Math.abs(L[i]), Math.abs(Rt[i]));
if (peak > 0.95) {
  const s = 0.95 / peak;
  for (let i = 0; i < N; i++) { L[i] *= s; Rt[i] *= s; }
}
fs.writeFileSync(raw, encodeWav(L, Rt, SR));

const ff = a => execFileSync('ffmpeg', ['-hide_banner', '-nostats', ...a], { stdio: ['ignore', 'pipe', 'pipe'] });
const ffSpawn = a => {
  const res = spawnSync('ffmpeg', ['-hide_banner', '-nostats', ...a], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  if (res.status !== 0) throw new Error(res.stderr || `ffmpeg failed with status ${res.status}`);
  return `${res.stdout || ''}\n${res.stderr || ''}`;
};
// pass 1: measure
try {
  const p1 = ffSpawn(['-i', raw, '-af', 'loudnorm=I=-14:TP=-1:LRA=11:print_format=json', '-f', 'null', '-']);
  const m = JSON.parse(p1.slice(p1.lastIndexOf('{'), p1.lastIndexOf('}') + 1));
  // pass 2: correct, linearly where it can
  ff(['-y', '-i', raw, '-af', `loudnorm=I=-14:TP=-1:LRA=11:measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}:offset=${m.target_offset}:linear=true,aresample=48000`, '-c:a', 'pcm_s16le', wav]);
} finally {
  if (fs.existsSync(raw)) fs.unlinkSync(raw);
}
// measure what came out
const p3 = ffSpawn(['-i', wav, '-af', 'ebur128=peak=true', '-f', 'null', '-']);
const mI = p3.match(/Integrated loudness:\s+I:\s+(-?[\d.]+)/);
const mTP = p3.match(/True peak:\s+Peak:\s+(-?[\d.]+)/);
const I = mI ? Number(mI[1]) : -Infinity;
const TP = mTP ? Number(mTP[1]) : Infinity;
const loudOk = Number.isFinite(I) && Number.isFinite(TP) && Math.abs(I + 14) <= 1 && TP <= -0.9;
const ok = loudOk && syncOk;
console.log(loudOk ? 'PASS' : 'FAIL', `loudness ${I} LUFS (target −14 ±1), true peak ${TP} dBTP (limit −1)`);

// waveform PNG with beat markers (page/step starts in red, designed events in amber) for visual sync check
const wavePng = stem + '.wave.png';
const W_WAVE = 1600, H_WAVE = 240;
const boxes = [
  ...rawStarts.map(t => `drawbox=x=${Math.min(W_WAVE - 2, Math.max(0, Math.round((t / T.duration) * W_WAVE)))}:y=0:w=2:h=${H_WAVE}:color=#e5484d@0.8:t=fill`),
  ...playedEvents.slice(0, 48).map(t => `drawbox=x=${Math.min(W_WAVE - 1, Math.max(0, Math.round((t / T.duration) * W_WAVE)))}:y=0:w=1:h=${H_WAVE}:color=#d97706@0.45:t=fill`),
];
try {
  ff(['-y', '-i', wav, '-filter_complex', [`aformat=channel_layouts=mono`, `showwavespic=s=${W_WAVE}x${H_WAVE}:colors=#18181a`, ...boxes].join(','), '-frames:v', '1', wavePng]);
} catch {
  try { ff(['-y', '-i', wav, '-filter_complex', `aformat=channel_layouts=mono,showwavespic=s=${W_WAVE}x${H_WAVE}:colors=#18181a`, '-frames:v', '1', wavePng]); } catch {}
}

if (silentVideo && outVideo) {
  ff(['-y', '-i', silentVideo, '-i', wav, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', outVideo]);
  fs.unlinkSync(silentVideo); fs.unlinkSync(wav);
}
process.exit(ok ? 0 : 1);
