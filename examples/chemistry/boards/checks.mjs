// examples/chemistry/boards/checks.mjs — Independent verification of all 44 Chemistry boards (Ch 0–11).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { checks, near } from '../../../engine/checks.js';
import { buildBoardTimeline, boardPoseAt, renderByrneMathHTML, stripByrneMarkup } from '../../../engine/board.js';
import * as M from './model.js';
import { BOARDS as V1 } from './vol1.js';
import { BOARDS as V2 } from './vol2.js';
import { BOARDS as V3 } from './vol3.js';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const manifest = JSON.parse(fs.readFileSync(path.join(DIR, 'manifest.json'), 'utf8'));
const ALL = { ...V1, ...V2, ...V3 };
const C = checks();

// 1. Independent stoichiometry, enthalpy, gas law, pH, and carbon mass checks
C.check('model.js: Al3+ (Z=13, A=27, q=+3) has 13 p+, 14 n0, 10 e-',
  M.ionAccounting(13, 27, 3).neutrons === 14 && M.ionAccounting(13, 27, 3).electrons === 10);
C.check('model.js: Cl isotope weighted mean (75% Cl-35, 25% Cl-37) = 35.5',
  near(M.isotopeWeightedMean(35, 75, 37, 25).ar, 35.5, 1e-9));
C.check('model.js: Al3+ + O2- neutral ratio is 2:3 (Al2O3)',
  M.ionicRatio(3, 2).nPos === 2 && M.ionicRatio(3, 2).nNeg === 3);
C.check('model.js: Boyle law 100 kPa × 6 dm³ / 3 dm³ = 200 kPa',
  near(M.boyleLaw(100, 6, 3).P2, 200, 1e-9));
C.check('model.js: bond enthalpy 679 - 864 = -185 kJ/mol (exothermic)',
  M.bondEnthalpy(679, 864).deltaH === -185 && M.bondEnthalpy(679, 864).isExothermic);
C.check('model.js: mole bridge 4 g H2 -> 2 mol -> 36 g H2O',
  near(M.moleBridge(4, 2, 1, 18).massOutG, 36, 1e-9));
C.check('model.js: concentration 0.10 mol / 250 cm³ = 0.40 mol/dm³',
  near(M.concentrationCalc(0.10, 250).conc, 0.40, 1e-9));
C.check('model.js: titration 0.20 M × 25 cm³ / 20 cm³ = 0.25 M',
  near(M.titrationOneToOne(0.20, 25, 20).cBase, 0.25, 1e-9));
C.check('model.js: pH 3 vs pH 5 = 100x [H+]',
  near(M.phConcentrationRatio(3, 5).factor, 100, 1e-9));
C.check('model.js: 1 kg carbon -> 3.67 kg CO2',
  near(M.carbonToCO2(1).co2Kg, 3.67, 1e-9));

// 2. Manifest parity & 12/12 chapter coverage (.example + .mistake)
const manifestIds = manifest.boards.map(b => b.id);
const moduleIds = Object.keys(ALL);
const idsMatch = manifestIds.length === moduleIds.length && manifestIds.every(id => Boolean(ALL[id]));
const chaptersCovered = Array.from({ length: 12 }, (_, ch) => ch).every(ch => {
  const inCh = manifest.boards.filter(b => b.chapter === ch);
  return inCh.some(b => b.kind === 'example') && inCh.some(b => b.kind === 'mistake');
});
C.check(`manifest.json: all ${manifestIds.length} chemistry boards match modules and cover 12/12 chapters with example + mistake`,
  idsMatch && chaptersCovered && manifestIds.length >= 38,
  `manifest=${manifestIds.length} modules=${moduleIds.length} chaptersCovered=${chaptersCovered}`);

// 3. Deterministic SVG, zero raw backslashes, zero float tails, zero ion-TTS bugs, zero hedge words/hype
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
      const spokenMath = stripByrneMarkup(beat.math, { subject: 'chemistry' });
      if (/to the power of \d*[+-](?![0-9])/.test(spokenMath)) {
        proseIssues.push(`${id}[v${vi}].${beat.id}: ion charge misread as exponent ("${spokenMath}")`);
      }
      if (/\{(?:given|moves|stays|proven|blue|red|amber|green):/i.test(spokenMath)) {
        proseIssues.push(`${id}[v${vi}].${beat.id}: unstripped Byrne tag in TTS ("${spokenMath}")`);
      }
      const plain = `${stripByrneMarkup(beat.reason, { subject: 'chemistry' })} ${stripByrneMarkup(beat.caption, { subject: 'chemistry' })}`;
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

C.check('chemistry boards prose, math & ion TTS: zero raw backslashes, zero float tails, zero ion-TTS errors, zero hedge/hype',
  proseIssues.length === 0, proseIssues.slice(0, 6).join('; '));
C.check('chemistry boards SVG diagrams: deterministic valid SVG across all boards, variants, and poses',
  svgIssues.length === 0, svgIssues.slice(0, 6).join('; '));

C.report();
