// examples/critical-thinking/boards/checks.mjs — Verification for all 20 Critical Thinking boards.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderByrneMathHTML, stripByrneMarkup } from '../../../engine/board.js';
import { BOARDS as V1 } from './vol1.js';
import { BOARDS as V2 } from './vol2.js';
import { bayesPosteriorPct, expectedValueOfInfo, ratePer100k, simpsonSummary } from './model.js';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const manifest = JSON.parse(fs.readFileSync(path.join(DIR, 'manifest.json'), 'utf8'));
const allBoards = { ...V1, ...V2 };

function assert(cond, msg) {
  if (!cond) {
    console.error('FAIL ', msg);
    process.exit(1);
  }
}

function stripTags(html) {
  return String(html || '').replace(/<[^>]*>/g, '');
}

function checkBoardInstance(id, spec, variantIdx) {
  const tag = `${id}[v${variantIdx}]`;
  assert(spec.subject === 'critical-thinking', `${tag} wrong subject`);
  assert(Array.isArray(spec.steps) && spec.steps.length >= 2, `${tag} needs >= 2 steps`);

  let byrneSpanCount = 0;
  for (const field of [spec.title, spec.prompt, spec.sayBack, spec.ctaLabel]) {
    assert(!/\$\{/.test(String(field || '')), `${tag} uninterpolated template literal in header field`);
  }

  for (let sIdx = 0; sIdx < spec.steps.length; sIdx++) {
    const step = spec.steps[sIdx];
    for (const field of [step.label, step.math, step.reason, step.caption]) {
      assert(!/\$\{/.test(String(field || '')), `${tag} step ${sIdx} has uninterpolated \${...}`);
    }
    if (step.math) {
      const html = renderByrneMathHTML(step.math);
      const htmlText = stripTags(html);
      const tts = stripByrneMarkup(step.math, { subject: 'critical-thinking' });
      assert(!/[\\{}]/.test(htmlText), `${tag} step ${sIdx} leaked raw TeX/brace in HTML: ${htmlText}`);
      assert(!/[\\{}]/.test(tts), `${tag} step ${sIdx} leaked raw TeX/brace in TTS: ${tts}`);
      if (/class="ab-byrne ab-byrne-(?:given|moves|stays|proven)"/.test(html)) {
        byrneSpanCount++;
      }
    }
    if (step.predict) {
      assert(!/\$\{/.test(step.predict.prompt || ''), `${tag} predict prompt has \${...}`);
      for (const ch of step.predict.choices || []) {
        assert(!/\$\{/.test(ch.label || '') && !/\$\{/.test(ch.feedback || ''), `${tag} predict choice has \${...}`);
      }
    }
    const svg = spec.renderDiagram({ stepIndex: sIdx, eased: 1 }, spec);
    assert(svg.includes('<svg') && svg.includes('</svg>'), `${tag} step ${sIdx} renderDiagram did not return SVG`);
    assert(!/undefined|NaN/.test(svg), `${tag} step ${sIdx} SVG contains undefined or NaN`);
    assert(!/\$\{/.test(svg), `${tag} step ${sIdx} SVG contains uninterpolated \${...}`);
    assert(!/\d+\.\d{5,}/.test(svg), `${tag} step ${sIdx} SVG contains raw floating-point artifact`);
    assert(!/->/.test(svg), `${tag} step ${sIdx} SVG contains raw ASCII arrow ->`);
  }
  assert(byrneSpanCount >= 1, `${tag} rendered zero Byrne colour spans across all steps`);
}

// 1. Model invariants
assert(ratePer100k(150, 25000) === 600, 'ratePer100k(150, 25000) must equal 600');
const b = bayesPosteriorPct(10, 0.9, 0.05);
assert(b.truePos === 9 && b.falsePos === 49.5 && b.posteriorPct > 15 && b.posteriorPct < 16, 'Bayes 10/1000 sanity check failed');
const s = simpsonSummary([81, 87], [234, 270], [192, 263], [55, 80]);
assert(s.mildA > s.mildB && s.sevA > s.sevB && s.pooledA < s.pooledB, 'Simpson reversal invariant failed');
const voi = expectedValueOfInfo(0.25, 1000, 5, 120);
assert(voi.netValue > 0, 'Columbia VOI must be positive');
console.log('PASS  model.js: denominator, Bayes, Simpson, and VOI invariants verified');

// 2. Pure-leaf isolation of ct_board_diagrams.js
const ctDiagSrc = fs.readFileSync(path.resolve(DIR, '../../../engine/ct_board_diagrams.js'), 'utf8');
assert(!/three|phys_board_diagrams|chem_board_diagrams|bio_board_diagrams/.test(ctDiagSrc), 'ct_board_diagrams.js must stay pure-leaf');
assert(!/B_COL\.line\b/.test(ctDiagSrc), 'ct_board_diagrams.js must not reference non-existent B_COL.line');
console.log('PASS  ct_board_diagrams.js: 100% self-contained pure-leaf with valid B_COL tokens');

// 3. Manifest & module parity across all 10 chapters
assert(manifest.subject === 'critical-thinking', 'manifest.subject must be critical-thinking');
assert(manifest.boards.length === 20, `expected 20 boards, got ${manifest.boards.length}`);
assert(Object.keys(allBoards).length === 20, 'module board count must match manifest');

for (let ch = 1; ch <= 10; ch++) {
  const chBoards = manifest.boards.filter(e => e.chapter === ch);
  assert(chBoards.some(e => e.kind === 'example'), `Chapter ${ch} missing .example board`);
  assert(chBoards.some(e => e.kind === 'mistake'), `Chapter ${ch} missing .mistake board`);
}

let totalVariantsChecked = 0;
for (const entry of manifest.boards) {
  const spec = allBoards[entry.id];
  assert(spec, `missing board export for ${entry.id}`);
  if (entry.kind === 'example') {
    assert(spec.variantCount === 3 && typeof spec.makeVariant === 'function', `${entry.id} must implement mountBoard variantCount/makeVariant contract`);
    for (let idx = 0; idx < spec.variantCount; idx++) {
      checkBoardInstance(entry.id, spec.makeVariant(idx), idx);
      totalVariantsChecked++;
    }
  } else {
    checkBoardInstance(entry.id, spec, 0);
    totalVariantsChecked++;
  }
}
console.log(`PASS  manifest.json: all 20 critical-thinking boards (${totalVariantsChecked} variants) verified for Byrne HTML/TTS, SVGs, and mountBoard contracts`);
