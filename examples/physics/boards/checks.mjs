// examples/physics/boards/checks.mjs — Independent verification of all 53 Physics boards (Ch 0–15).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { checks, near } from '../../../engine/checks.js';
import { buildBoardTimeline, boardPoseAt, renderByrneMathHTML, stripByrneMarkup } from '../../../engine/board.js';
import * as M from './model.js';
import { BOARDS as V1 } from './vol1.js';
import { BOARDS as V2 } from './vol2.js';
import { BOARDS as V3 } from './vol3.js';
import { BOARDS as V4 } from './vol4.js';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const manifest = JSON.parse(fs.readFileSync(path.join(DIR, 'manifest.json'), 'utf8'));
const ALL = { ...V1, ...V2, ...V3, ...V4 };
const C = checks();

// 1. Independent physics formula checks
C.check('model.js: Eratosthenes 800 km / 7.2° = 40000 km',
  M.eratosthenesCircumference(800, 7.2).circumferenceKm === 40000);
C.check('model.js: v-t kinematics 0 -> 12 m/s in 4 s gives a = 3 m/s² and d = 24 m',
  near(M.vtKinematics(0, 12, 4).a, 3, 1e-9) && near(M.vtKinematics(0, 12, 4).dist, 24, 1e-9));
C.check('model.js: Newton 2nd law (32 - 12) N / 5 kg = 4 m/s²',
  near(M.newtonSecondLaw(32, 12, 5).accel, 4, 1e-9));
C.check('model.js: recoil speed 2 kg × 250 m/s / 100 kg = 5 m/s',
  near(M.recoilSpeed(2, 250, 100).vRocket, 5, 1e-9));
C.check('model.js: inverse-square gravity at 2R is 1/4 g0',
  near(M.inverseSquareGravity(10, 2).gNew, 2.5, 1e-9));
C.check('model.js: hydrostatic pressure at 4 m = 40 kPa',
  near(M.hydrostaticPressure(1000, 10, 4).kPa, 40, 1e-9));
C.check('model.js: kinetic energy quadruples when speed doubles',
  near(M.kineticEnergy(2, 3).keJ, 9, 1e-9) && near(M.kineticEnergy(2, 3).doubleSpeedKeJ, 36, 1e-9) && M.kineticEnergy(2, 3).ratio === 4);
C.check('model.js: wave equation 170 Hz × 2 m = 340 m/s',
  near(M.waveEquation(170, 2).speedMs, 340, 1e-9));
C.check('model.js: Ohm law 12 V / 4 Ω = 3 A and 36 W',
  near(M.ohmsLaw(12, 4).currentA, 3, 1e-9) && near(M.ohmsLaw(12, 4).powerW, 36, 1e-9));
C.check('model.js: radioactive half-life 800 Bq after 3 half-lives = 100 Bq',
  near(M.halfLifeDecay(800, 3).remaining, 100, 1e-9));

// 2. Manifest parity & 16/16 chapter coverage (.example + .mistake)
const manifestIds = manifest.boards.map(b => b.id);
const moduleIds = Object.keys(ALL);
const idsMatch = manifestIds.length === moduleIds.length && manifestIds.every(id => Boolean(ALL[id]));
const chaptersCovered = Array.from({ length: 16 }, (_, ch) => ch).every(ch => {
  const inCh = manifest.boards.filter(b => b.chapter === ch);
  return inCh.some(b => b.kind === 'example') && inCh.some(b => b.kind === 'mistake');
});
C.check(`manifest.json: all ${manifestIds.length} physics boards match modules and cover 16/16 chapters with example + mistake`,
  idsMatch && chaptersCovered && manifestIds.length >= 44,
  `manifest=${manifestIds.length} modules=${moduleIds.length} chaptersCovered=${chaptersCovered}`);

// 3. Deterministic SVG, zero raw backslashes, zero float tails, zero hedge words / hype !, <= 25 words/sentence
const HEDGE_RE = /\b(?:basically|actually|simply|literally|obviously)\b/i;
const FLOAT_TAIL_RE = /\d+\.\d{5,}/;
const proseIssues = [];
const svgIssues = [];

for (const [id, spec] of Object.entries(ALL)) {
  const variants = typeof spec.makeVariant === 'function' && spec.variantCount > 1
    ? Array.from({ length: spec.variantCount }, (_, vi) => spec.makeVariant(vi))
    : [spec];

  for (let vi = 0; vi < variants.length; vi++) {
    const vSpec = variants[vi];
    const tl = buildBoardTimeline(vSpec.steps);
    for (const beat of tl.beats) {
      const renderedMath = renderByrneMathHTML(beat.math);
      const renderedReason = renderByrneMathHTML(beat.reason);
      if (renderedMath.includes('\\') || renderedReason.includes('\\')) {
        proseIssues.push(`${id}[v${vi}].${beat.id}: raw backslash after render`);
      }
      if (FLOAT_TAIL_RE.test(beat.math) || FLOAT_TAIL_RE.test(beat.reason) || FLOAT_TAIL_RE.test(beat.caption)) {
        proseIssues.push(`${id}[v${vi}].${beat.id}: float tail`);
      }
      const plain = `${stripByrneMarkup(beat.reason)} ${stripByrneMarkup(beat.caption)}`;
      if (HEDGE_RE.test(plain) || /!/.test(plain)) {
        proseIssues.push(`${id}[v${vi}].${beat.id}: hedge word or hype exclamation`);
      }
      for (const sent of plain.split(/[.?!]+/).map(s => s.trim()).filter(Boolean)) {
        const wc = sent.split(/\s+/).length;
        if (wc > 25) proseIssues.push(`${id}[v${vi}].${beat.id}: sentence too long (${wc} words)`);
      }
    }
    if (typeof vSpec.renderDiagram !== 'function') {
      svgIssues.push(`${id}[v${vi}]: missing renderDiagram`);
      continue;
    }
    for (const frac of [0, 0.5, 1]) {
      const pose = boardPoseAt(tl, tl.totalDuration * frac);
      const svg1 = vSpec.renderDiagram(pose, vSpec);
      const svg2 = vSpec.renderDiagram(pose, vSpec);
      if (svg1 !== svg2 || !svg1.startsWith('<svg') || !svg1.endsWith('</svg>') || /\bNaN\b|\bundefined\b/.test(svg1)) {
        svgIssues.push(`${id}[v${vi}]@${frac}: invalid or non-deterministic SVG`);
      }
    }
  }
}

C.check('physics boards prose & math rendering: zero raw backslashes, zero float tails, zero hedge/hype, <= 25 words/sentence',
  proseIssues.length === 0, proseIssues.slice(0, 6).join('; '));
C.check('physics boards SVG diagrams: deterministic valid SVG across all boards, variants, and poses',
  svgIssues.length === 0, svgIssues.slice(0, 6).join('; '));

C.report();
