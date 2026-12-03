// examples/biology/boards/checks.mjs — Independent verification of all 50 Biology worked-example boards.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { checks } from '../../../engine/checks.js';
import { buildBoardTimeline, boardPoseAt, renderByrneMathHTML, stripByrneMarkup } from '../../../engine/board.js';
import {
  magnificationFromMm,
  actualSizeUm,
  cubeSAV,
  osmosisPercentChange,
  atpYield,
  chargaffPercentages,
  trophicTransfer,
  cardiacOutputLMin,
} from './model.js';
import { BOARDS as VOL1 } from './vol1.js';
import { BOARDS as VOL2 } from './vol2.js';
import { BOARDS as VOL3 } from './vol3.js';
import { BOARDS as VOL4 } from './vol4.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const C = checks();

// 1. Quantitative Biology model tests
const mag = magnificationFromMm(25, 50);
C.check('model.js: magnification 25 mm / 50 µm = ×500', mag.imageUm === 25000 && mag.M === 500);
const act = actualSizeUm(30, 600);
C.check('model.js: actual size 30 mm / ×600 = 50 µm', act.actualUm === 50);
const c1 = cubeSAV(1), c3 = cubeSAV(3);
C.check('model.js: cube SA:V drops 6:1 -> 2:1 when side triples', c1.ratio === 6 && c3.ratio === 2);
const osm = osmosisPercentChange(2.50, 2.85);
C.check('model.js: osmosis 2.50 g -> 2.85 g = +14%', Math.abs(osm.pct - 14) < 1e-9);
C.check('model.js: ATP yield 1 glucose = 32 aerobic vs 2 anaerobic', atpYield(1, true) === 32 && atpYield(1, false) === 2);
const cg = chargaffPercentages(28);
C.check('model.js: Chargaff 28% A -> 28% T, 22% C, 22% G', cg.T === 28 && cg.C === 22 && cg.G === 22);
const tr = trophicTransfer(10000, 3, 0.1);
C.check('model.js: 10% trophic transfer 10000 -> 1000 -> 100 -> 10', tr[3] === 10);
const co = cardiacOutputLMin(60, 85);
C.check('model.js: cardiac output 60 bpm × 85 mL = 5.1 L/min', Math.abs(co.lPerMin - 5.1) < 1e-9);

// 2. Self-containment check: bio_board_diagrams.js must NEVER import phys_board_diagrams or chem_board_diagrams
const bioDiagSrc = fs.readFileSync(path.resolve(__dirname, '../../../engine/bio_board_diagrams.js'), 'utf8');
const bioImports = bioDiagSrc.split('\n').filter(l => /^\s*import\b/.test(l)).join('\n');
C.check(
  'bio_board_diagrams.js: 100% self-contained (zero phys/chem cross-imports)',
  !bioImports.includes('phys_board_diagrams') && !bioImports.includes('chem_board_diagrams')
);

// 3. Manifest & module parity across all 16 chapters (Ch 0-15)
const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, 'manifest.json'), 'utf8'));
const ALL = { ...VOL1, ...VOL2, ...VOL3, ...VOL4 };
const manifestIds = new Set(manifest.boards.map(b => b.id));
const moduleIds = new Set(Object.keys(ALL));
const missingFromMod = [...manifestIds].filter(id => !moduleIds.has(id));
const missingFromMan = [...moduleIds].filter(id => !manifestIds.has(id));
const chaptersCovered = Array.from({ length: 16 }, (_, ch) => {
  const list = manifest.boards.filter(b => b.chapter === ch);
  return list.some(b => b.kind === 'example') && list.some(b => b.kind === 'mistake');
}).every(Boolean);

C.check(
  'manifest.json: all 50 biology boards match modules and cover 16/16 chapters with example + mistake',
  manifest.boards.length === 50 && missingFromMod.length === 0 && missingFromMan.length === 0 && chaptersCovered,
  `manifest=${manifest.boards.length} modules=${moduleIds.size} chaptersCovered=${chaptersCovered}`
);

// 4. Prose, math, TTS, and deterministic SVG checks across all 50 boards & variants
const HEDGE_RE = /\b(simply|just|obviously|clearly|basically|trivially)\b/i;
const FLOAT_TAIL_RE = /\d+\.\d{5,}/;
const proseIssues = [];
const svgIssues = [];

for (const [id, spec] of Object.entries(ALL)) {
  const variants = Array.isArray(spec.variants) && typeof spec.buildVariant === 'function'
    ? spec.variants.map(v => spec.buildVariant(v))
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
      const spokenMath = stripByrneMarkup(beat.math, { subject: 'biology' });
      if (/\{(?:given|moves|stays|proven|blue|red|amber|green):/i.test(spokenMath)) {
        proseIssues.push(`${id}[v${vi}].${beat.id}: unstripped Byrne tag in TTS`);
      }
      const plain = `${stripByrneMarkup(beat.reason, { subject: 'biology' })} ${stripByrneMarkup(beat.caption, { subject: 'biology' })}`;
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

C.check('biology boards prose, math & TTS: zero raw backslashes, zero float tails, zero hedge/hype',
  proseIssues.length === 0, proseIssues.slice(0, 6).join('; '));
C.check('biology boards SVG diagrams: deterministic valid SVG across all boards, variants, and poses',
  svgIssues.length === 0, svgIssues.slice(0, 6).join('; '));

C.report();
