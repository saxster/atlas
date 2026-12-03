// Independent verification for all 57 Byrne worked-example & misconception micro-boards (Ch 0–Ch 20).
// Checks: (1) independent math recomputation for all 21 chapters, (2) manifest + OUP topic coverage,
// (3) deterministic SVG rendering at t=0/mid/end with zero NaN/undefined/float artifacts,
// (4) zero raw LaTeX leaks, (5) CONTENT_BRIEF.md prose rules (<= 25 words, zero banned jargon/hedges/hype !).

import { readFileSync } from 'node:fs';
import { checks, near } from '@saxster/atlas/checks.js';
import {
  buildBoardTimeline,
  boardPoseAt,
  renderByrneMathHTML,
  renderBoardTextSolutionHTML,
  stripByrneMarkup,
} from '@saxster/atlas/board.js';
import * as M from './model.js';

const C = checks('maths/boards (all 21 chapters, 57 boards)');

// 1. Independent mathematical verification for Ch 0 – Ch 20
{
  const m0 = M.ch00VennModel();
  C.check('Ch 0 inclusion-exclusion matches independent set arithmetic',
    m0.onlyA === 12 && m0.onlyB === 9 && m0.union === 27 && m0.outside === 3 && m0.naiveSum - m0.both === m0.union);

  const m1 = M.ch01Model();
  const prodPf = m1.pf84.reduce((a, b) => a * b, 1);
  C.check('Ch 1 directed numbers, primes of 84, HCF/LCM, and 2^3 * 2^4 match independently',
    m1.result === 8 && m1.trap === -7 && prodPf === 84 && m1.pf84.join('*') === '2*2*3*7'
    && m1.hcf === 4 && m1.lcm === 60 && m1.hcf * m1.lcm === 12 * 20
    && m1.powLeft * m1.powRight === m1.powTotal && m1.powTotal === 128 && m1.powTrap === 4096);

  const m2 = M.ch02Model();
  C.check('Ch 2 fraction division, recurring 0.777... = 7/9, and 1/2 + 1/3 = 5/6',
    m2.piecesFit === 6 && near(m2.digit / m2.denom, 7 / 9, 1e-12) && near(m2.trueNum / m2.trueDen, 1 / 2 + 1 / 3, 1e-12));

  const m3 = M.ch03Model();
  C.check('Ch 3 ratio 3:5 of 240, 10% compound 2y, and +10%/-10% = 99',
    m3.shareA === 90 && m3.shareB === 150 && m3.shareA + m3.shareB === 240
    && near(m3.yr2, 1210, 1e-9) && m3.yr2 > m3.simple2 && near(m3.afterDown, 99, 1e-9));

  const m4 = M.ch04Model();
  C.check('Ch 4 expanding (x+3)(x+5), difference of squares, and missing 2ab cross-terms',
    m4.evalLeft === 63 && m4.evalRight === 63 && m4.diffSq === 16 && m4.factSq === 16
    && m4.trapFull - m4.trapWrong === m4.missing && m4.missing === 24);

  const m5 = M.ch05Model();
  C.check('Ch 5 balance 3x + 4 = 19 -> x = 5 and inequality flip -2x < 6',
    3 * m5.sol + 4 === 19 && m5.sol === 5 && m5.ineqBound === -3 && m5.testOk === true && m5.testBad === false);

  const m6 = M.ch06Model();
  let sum10 = 0;
  for (let i = 1; i <= 10; i++) sum10 += i;
  C.check('Ch 6 nth term 4n+1 and Gauss staircase 1..10 = 55',
    m6.terms.join(',') === '5,9,13,17' && m6.term10 === 41 && m6.gaussTotal === sum10 && sum10 === 55);

  const m7 = M.ch07Model();
  C.check('Ch 7 straight-line y = 2x + 3 gradient and Mumbai train speeds',
    m7.slope === 2 && m7.wrongSlope === 0.5 && m7.leg1Speed === 30 && m7.leg3Speed === 40);

  const m8 = M.ch08Model();
  C.check('Ch 8 parallel Z/C angles and regular pentagon exterior/interior angles',
    m8.alternate === 65 && m8.coInterior === 115 && m8.alternate + m8.coInterior === 180
    && m8.pentExt === 72 && m8.pentInt === 108);

  const m9 = M.ch09Model();
  C.check('Ch 9 bearing 065° back-bearing 245° and clockwise-from-North rule',
    m9.backBA === 245 && m9.backBA - m9.bearingAB === 180 && m9.wrongFromEast === 25);

  const m10 = M.ch10Model();
  C.check('Ch 10 circle area 25pi, diameter 4x error, and trapezium prism volume',
    m10.exactPiCoeff === 25 && near(m10.area, Math.PI * 25, 1e-12) && near(m10.trapRatio, 4, 1e-12)
    && m10.trapArea === 32 && m10.prismVol === 256);

  const m11 = M.ch11Model();
  C.check('Ch 11 enlargement k=2 multiplies area by k^2 = 4',
    m11.area1 === 6 && m11.area2 === 24 && m11.areaFactor === 4);

  const m12 = M.ch12Model();
  C.check('Ch 12 Pythagoras 3-4-5, short-side 10/6 -> 8, and sin 30° = 0.5',
    m12.aSq + m12.bSq === m12.cSq && m12.c === 5 && m12.trueLeg === 8 && near(m12.sin30, 0.5, 1e-12));

  const m13 = M.ch13Model();
  C.check('Ch 13 stratified sample 120/400 of 40 = 12 and survivorship counts',
    m13.y8Pick === 12 && m13.survivedHits === 18 && m13.engineHits === 2);

  const m14 = M.ch14Model();
  C.check('Ch 14 unequal-width histogram areas and variance/SD',
    m14.b1.fd * m14.b1.w === 20 && m14.b2.fd * m14.b2.w === 30 && m14.b2.count > m14.b1.count && m14.b2.fd < m14.b1.fd
    && m14.mean === 5 && m14.variance === 5 && near(m14.sd, Math.sqrt(5), 1e-12));

  const m15 = M.ch15Model();
  C.check('Ch 15 probability tree without replacement = 3/10 (vs 9/25 with replacement) and combos/perms',
    near(m15.pBothNoRep, 0.3, 1e-12) && near(m15.pBothWithRep, 0.36, 1e-12) && m15.combos === 6 && m15.perms === 12);

  const m16 = M.ch16Model();
  const indPosterior = (0.01 * 0.95) / (0.01 * 0.95 + 0.99 * 0.05) * 100;
  C.check('Ch 16 natural-frequency Bayes square matches Bayes formula to 1e-9',
    near(m16.truePos, 9.5, 1e-12) && near(m16.falsePos, 49.5, 1e-12) && near(m16.allPos, 59, 1e-12)
    && near(m16.posteriorPct, indPosterior, 1e-9));

  const m17 = M.ch17Model();
  C.check('Ch 17 secant slopes of y = x^2 at x = 3 approach 6 as dx -> 0',
    near(m17.slopes[0].slope, 7, 1e-12) && near(m17.slopes[1].slope, 6.5, 1e-12)
    && near(m17.slopes[2].slope, 6.1, 1e-12) && m17.exactSlope === 6);

  const m18 = M.ch18Model();
  C.check('Ch 18 midpoint Riemann sums of y = t on [0,4] equal 8 and signed area cancels to 0',
    near(m18.exactArea, 8, 1e-12) && near(m18.mid4, 8, 1e-12) && near(m18.mid8, 8, 1e-12)
    && m18.signedNet === 0 && m18.unsignedTotal === 4);

  const m19 = M.ch19Model();
  C.check('Ch 19 vectors (3,1)+(1,2)=(4,3) of length 5 and a-b=(2,-1)',
    m19.sum[0] === 4 && m19.sum[1] === 3 && m19.lenSum === 5 && m19.diff[0] === 2 && m19.diff[1] === -1);

  const m20 = M.ch20Model();
  C.check('Ch 20 matrix det([[2,1],[0,3]]) = 6 and Rotate-then-Flip != Flip-then-Rotate',
    m20.detA === 6 && m20.RthenF[0] === -1 && m20.RthenF[1] === -2 && m20.FthenR[0] === 1 && m20.FthenR[1] === 2);
}

// 2. Load manifest & all volume modules
const manifestUrl = new URL('./manifest.json', import.meta.url);
const manifest = JSON.parse(readFileSync(manifestUrl, 'utf8'));
const moduleCache = new Map();

async function loadSpec(entry) {
  if (!moduleCache.has(entry.volumeModule)) {
    const m = await import(new URL(entry.volumeModule, import.meta.url));
    moduleCache.set(entry.volumeModule, m.BOARDS || m.default || []);
  }
  return moduleCache.get(entry.volumeModule).find(b => b.id === entry.id) || null;
}

const ids = new Set();
const dupes = [];
const missingSpecs = [];
const specs = [];

for (const entry of manifest.boards) {
  if (ids.has(entry.id)) dupes.push(entry.id);
  ids.add(entry.id);
  const spec = await loadSpec(entry);
  if (!spec) missingSpecs.push(entry.id);
  else specs.push({ entry, spec });
}

C.check('Manifest loads all 57 unique board specs across vol1.js–vol5.js',
  manifest.boards.length === 57 && dupes.length === 0 && missingSpecs.length === 0,
  `count=${manifest.boards.length}, dupes=${dupes.join(',')}, missing=${missingSpecs.join(',')}`);

// Chapter coverage: every chapter 0..20 has >= 1 example AND >= 1 mistake board
const missingExampleCh = [];
const missingMistakeCh = [];
for (let ch = 0; ch <= 20; ch++) {
  if (!manifest.boards.some(b => b.chapter === ch && b.kind === 'example')) missingExampleCh.push(ch);
  if (!manifest.boards.some(b => b.chapter === ch && b.kind === 'mistake')) missingMistakeCh.push(ch);
}
C.check('Every chapter Ch 0–Ch 20 has at least one worked-example board and one misconception micro-board',
  missingExampleCh.length === 0 && missingMistakeCh.length === 0,
  `missingExample=[${missingExampleCh}], missingMistake=[${missingMistakeCh}]`);

// OUP 16-unit coverage
const OUP_TOPICS = ['1.4', '2.2', '3.3', '4.2', '5.2', '6.3', '7.3', '8.1', '9.3', '10.3', '11.2', '12.3', '13.5', '14.2', '15.4', '16.2'];
const missingOup = OUP_TOPICS.filter(code => !manifest.boards.some(b => b.kind === 'example' && (b.schoolTopicCodes || []).includes(code)));
C.check('All 16 OUP school topic codes resolve to a dedicated worked-example board',
  missingOup.length === 0,
  `missingOup=[${missingOup.join(',')}]`);

// 3. Deterministic timeline + SVG diagram rendering + zero LaTeX/float leaks + CONTENT_BRIEF prose check
const BANNED_WORDS = [
  'invariant', 'lockstep', 'horizon', 'symbolic', 'anatomy', 'duality',
  'renormalise', 'renormalize', 'heuristic', 'mensuration', 'kinematics', 'bayesian',
  'simply', 'just', 'obviously', 'clearly',
];
const BANNED_PHRASES = ["don't worry", "do not worry", "it's easy", "it is easy"];

const svgFailures = [];
const latexLeaks = [];
const floatArtifacts = [];
const bannedHits = [];
const hypeExclamations = [];
const longSentences = [];

function checkProse(boardId, field, raw) {
  const plain = stripByrneMarkup(raw);
  const lower = plain.toLowerCase();
  for (const w of BANNED_WORDS) {
    if (new RegExp(`\\b${w}\\b`, 'i').test(lower)) {
      bannedHits.push(`${boardId}.${field}: "${w}"`);
    }
  }
  for (const ph of BANNED_PHRASES) {
    if (lower.includes(ph)) bannedHits.push(`${boardId}.${field}: "${ph}"`);
  }
  if (plain.includes('!')) {
    hypeExclamations.push(`${boardId}.${field}: ${plain}`);
  }
  const sentences = plain.split(/[.!?]+/).map(s => s.trim()).filter(Boolean);
  for (const s of sentences) {
    const words = s.split(/\s+/).filter(Boolean).length;
    if (words > 25) {
      longSentences.push(`${boardId}.${field} (${words}w): ${s}`);
    }
  }
}

for (const { entry, spec } of specs) {
  const tl = buildBoardTimeline(spec.steps);
  if (tl.count < 2 || tl.totalDuration <= 0) {
    svgFailures.push(`${entry.id}: invalid timeline`);
    continue;
  }
  for (const frac of [0, 0.45, 1]) {
    const t = frac * tl.totalDuration;
    const p1 = boardPoseAt(tl, t);
    const p2 = boardPoseAt(tl, t);
    const svg1 = spec.renderDiagram(p1, spec);
    const svg2 = spec.renderDiagram(p2, spec);
    if (
      typeof svg1 !== 'string'
      || !svg1.startsWith('<svg')
      || !svg1.endsWith('</svg>')
      || svg1 !== svg2
      || /\bNaN\b|\bundefined\b/.test(svg1)
    ) {
      svgFailures.push(`${entry.id}@${frac}`);
    }
    const visibleSvgText = svg1.replace(/<[^>]+>/g, ' ');
    if (/\d+\.\d{5,}/.test(visibleSvgText)) {
      floatArtifacts.push(`${entry.id}@${frac}.svg`);
    }
    if (visibleSvgText.includes('!')) {
      hypeExclamations.push(`${entry.id}@${frac}.svg`);
    }
  }

  const txtHtml = renderBoardTextSolutionHTML(spec, tl);
  if (!txtHtml.includes('ab-text-list') || txtHtml.includes('\\')) {
    latexLeaks.push(`${entry.id}.textSolution`);
  }
  if (/\d+\.\d{5,}/.test(txtHtml.replace(/<[^>]+>/g, ' '))) {
    floatArtifacts.push(`${entry.id}.textSolution`);
  }

  checkProse(entry.id, 'title', spec.title);
  if (spec.prompt) checkProse(entry.id, 'prompt', spec.prompt);
  if (spec.sayBack) checkProse(entry.id, 'sayBack', spec.sayBack);

  for (const step of spec.steps) {
    const mathHtml = renderByrneMathHTML(step.math);
    const capPlain = stripByrneMarkup(step.caption);
    const mathPlain = stripByrneMarkup(step.math);
    if (mathHtml.includes('\\') || capPlain.includes('\\') || mathPlain.includes('\\')) {
      latexLeaks.push(`${entry.id}.${step.id}: ${step.math}`);
    }
    if (step.math.replace(/!=/g, '').includes('!')) {
      hypeExclamations.push(`${entry.id}.${step.id}.math`);
    }
    checkProse(entry.id, `${step.id}.label`, step.label);
    checkProse(entry.id, `${step.id}.caption`, step.caption);
    checkProse(entry.id, `${step.id}.reason`, step.reason);
  }
}

C.check('All 57 boards render deterministic, NaN-free <svg> diagrams at t=0, mid, and end',
  svgFailures.length === 0,
  svgFailures.slice(0, 5).join('; '));

C.check('Zero raw LaTeX backslashes leak into rendered math HTML, Text Solution, or spoken captions',
  latexLeaks.length === 0,
  latexLeaks.slice(0, 5).join('; '));

C.check('Zero IEEE-754 floating-point artifacts (>= 5 decimal places) appear in visible SVG or step copy',
  floatArtifacts.length === 0,
  floatArtifacts.slice(0, 5).join('; '));

C.check('CONTENT_BRIEF.md prose lint: zero banned jargon or condescending hedges across all 57 boards',
  bannedHits.length === 0,
  bannedHits.slice(0, 5).join('; '));

C.check('CONTENT_BRIEF.md voice lint: zero hype exclamation marks in prose, prompts, or SVG banners',
  hypeExclamations.length === 0,
  hypeExclamations.slice(0, 5).join('; '));

C.check('CONTENT_BRIEF.md sentence cap: every title, prompt, caption, reason, and say-back <= 25 words',
  longSentences.length === 0,
  longSentences.slice(0, 5).join('; '));

C.report();
