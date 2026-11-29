// node tools/site.mjs [--check] — writes the examples' shelf (examples/index.html) and each subject's contents page
// (examples/<subject>/index.html) from the subject.js manifests, so a new chapter or figure appears by adding it there once.
// A subject with contents: false keeps a hand-made page (physics). --check fails if any written page is stale.
// Each subject.js gives name, blurb, and cards: { id: { title, sub, alt, section? } }; a card's picture is
// <subject>/img/<id>.jpg (node tools/cards.mjs draws them). cover: the id whose picture stands for the subject on the shelf.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { ROOT, EXAMPLES, subjects } from './chapters.mjs';
import { XREFS } from '../examples/xrefs.js';
import { THREADS } from '../examples/concepts/threads.js';
import { VOICE_IDS } from '../engine/voices.js';
import { WIDGET_IDS } from '../examples/ink-ui/model.js';

export const GRAMMAR_SPECS = Object.freeze([
  {
    id: 'book',
    verb: 'Read',
    module: 'engine/book.js',
    templateDir: 'examples/minimal/book',
    summary: 'Scroll-turned chapters with 3D camera choreography, breakdowns, practice questions, and embeds.',
    useFor: 'Multi-page narrative chapters with progressive concepts and practice checks.',
    notFor: 'Single-screen parameter sandboxes or fixed-viewport step workbenches.',
  },
  {
    id: 'machine',
    verb: 'Step',
    module: 'engine/machine.js',
    templateDir: 'examples/minimal/machine',
    summary: 'Numbered step sequences, Manual/Auto playback, optional `cuts: [\'solid\', \'xray\', \'section\']`.',
    useFor: 'Sequential mechanisms, cycles, and causal step-by-step explanations.',
    notFor: 'Free-form multi-item placement or continuous open-ended experimentation.',
  },
  {
    id: 'explorer',
    verb: 'Experiment',
    module: 'engine/explorer.js',
    templateDir: 'examples/minimal/explorer',
    summary: 'Predict first, adjust sliders/controls, run seeded simulation + 2D live SVG charts.',
    useFor: 'Hypothesis-driven labs with live parameters, curves, and prediction prompts.',
    notFor: 'Linear step-by-step mechanical teardowns.',
  },
  {
    id: 'sandbox',
    verb: 'Build',
    module: 'engine/sandbox.js',
    templateDir: 'examples/minimal/sandbox',
    summary: 'Constructive play with presets, matrix inputs, piece palette, 3D dragging, and undo-over-confirm receipts.',
    useFor: 'Interactive placement, circuits, lattices, or user-assembled configurations.',
    notFor: 'Fixed narrative tours without constructive user edits.',
  },
  {
    id: 'teardown',
    verb: 'Disassemble',
    module: 'examples/minimal/teardown',
    templateDir: 'examples/minimal/teardown',
    summary: 'Multi-part hardware/system disassembly & assembly plates.',
    useFor: 'Exploded hardware anatomy, part inspection, and spatial BOM walkthroughs.',
    notFor: 'Abstract algebraic or equation-only proofs.',
  },
  {
    id: 'blueprint',
    verb: 'Draft',
    module: 'examples/minimal/blueprint',
    templateDir: 'examples/minimal/blueprint',
    summary: 'Watertight CSG & orthographic architectural/floorplan construction with section cuts.',
    useFor: '2D-to-3D architectural plans, cross-sections, and pochè cutaways.',
    notFor: 'Particle clouds or stochastic statistical distributions.',
  },
  {
    id: 'workbench',
    verb: 'Study',
    module: 'engine/workbench.js',
    templateDir: 'examples/minimal/workbench',
    summary: '3-column fixed-viewport course workbench with curriculum tree, live KPI HUD, horizontal stepper, auto-computed `WHAT CHANGED` step diffs, synchronized `codeBlock`, progressive `YOU\'LL LEARN` (`moments.js`), live `scrub()` overrides, and light/dark isometric themes.',
    useFor: 'Multi-lesson structured courses with diffs, code traces, and mastery checklists.',
    notFor: 'Long-form scrolling essays or textbook inline figure embeds.',
  },
  {
    id: 'story',
    verb: 'Branch',
    module: 'engine/story-runner.js',
    templateDir: 'examples/minimal/story',
    summary: 'Branching Socratic case studies & diagnostics driven by Ink-subset scripts (`parseInk`, `createStory`, `auditStoryGraph`) whose `# cam:`, `# set:`, `# lit:`, `# sfx:`, and `# check:` tags control the 3D stage and `moments.js` mastery.',
    useFor: 'Misconception triage, incident debugging, clinical diagnosis, and interactive choice-driven tours.',
    notFor: 'Free-form 3D placement sandboxes or continuous slider-only experiments.',
  },
]);

const CHECK = process.argv.includes('--check');
// the shelf's order and the subjects still in preparation, so the root page shows the whole plan
const SHELF = [
  ['physics', 'Physics', 'mechanics, electricity and magnetism'],
  ['maths', 'Mathematics', 'trigonometry, calculus, linear algebra'],
  ['statistics', 'Statistics', 'probability, sampling, inference'],
  ['critical-thinking', 'Critical Thinking', 'arguments, denominators, causal inference and evidence'],
  ['chemistry', 'Chemistry', 'molecules, reactions, energy'],
  ['economics', 'Economics', 'money, markets, growth'],
  ['biology', 'Biology', 'cells, molecules, living machines'],
  ['systems', 'Systems & Algorithms', 'load balancing, consistent hashing, complexity and distributed flows'],
];
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const strip = s => String(s).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const head = (title, up, extra = '') => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#f2f2ef">
<title>${esc(title)}</title>
<link rel="icon" href="data:,">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=EB+Garamond:ital,wght@0,400;0,500;1,400&family=Inter:wght@400;500&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">
<link rel="stylesheet" href="${up}engine/atlas.css">
<link rel="stylesheet" href="${up}engine/shelf.css">
<link rel="describedby" href="${up}llms.txt" type="text/plain">
<script type="module" src="${up}engine/search.js"></script>
${extra}</head>
`;
const GENERATED = '<!-- written by tools/site.mjs from the subject.js manifests: edit those, then run it -->\n';

const SHELF_COLORS = {
  physics: '#5a79c2',
  maths: '#3aa57a',
  statistics: '#8c6bb5',
  'critical-thinking': '#d63a24',
  chemistry: '#ef6a4c',
  economics: '#c98a18',
  biology: '#226b48',
  systems: '#2e6f40',
};

function rootPage(all) {
  const byId = Object.fromEntries(all.map(s => [s.id, s]));
  const deckRows = [];
  let cardIdx = 0;
  const cards = SHELF.map(([id, name, blurb]) => {
    const s = byId[id], items = s ? [...(s.chapters || []), ...(s.figures || [])] : [];
    if (!items.length) return `    <div class="card soon"><div class="no"><span>in preparation</span></div><h2>${name}</h2><i>${blurb}</i><span class="wait">coming</span></div>`;
    const first = s.cover || items[0];
    const hasImg = fs.existsSync(path.join(EXAMPLES, id, 'img', `${first}.jpg`));
    const priorityAttr = cardIdx === 0 ? ' fetchpriority="high"' : (cardIdx > 1 ? ' loading="lazy"' : '');
    if (hasImg) cardIdx++;
    const img = hasImg ? `\n      <img src="${id}/img/${first}.jpg" width="900" height="800" decoding="async"${priorityAttr} alt="${esc(s.cards?.[first]?.alt || '')}">` : '';
    const count = `${items.length} ${items.length === 1 ? (s.chapters?.length ? 'chapter' : 'figure') : (s.figures?.length && !s.chapters?.length ? 'figures' : 'chapters')}`;
    deckRows.push({
      id,
      label: name,
      color: SHELF_COLORS[id] || '#ef6a4c',
      items: items.map(itemId => {
        const c = s.cards?.[itemId] || {};
        const thumbPath = path.join(EXAMPLES, id, 'img', `${itemId}.jpg`);
        return {
          id: itemId,
          kicker: name,
          title: c.title || itemId,
          sub: c.sub || '',
          href: `${id}/${itemId}/`,
          ...(fs.existsSync(thumbPath) ? { img: `${id}/img/${itemId}.jpg` } : {}),
        };
      }),
    });
    return `    <a class="card" href="${id}/"><div class="no"><span>${count}</span></div><h2>${name}</h2><i>${esc(s.blurb || blurb)}</i>${img}</a>`;
  });
  const deckJson = JSON.stringify(deckRows).replace(/</g, '\\u003c');
  return head('Atlas', '../', '<link rel="alternate" type="text/markdown" href="catalog.md" title="Atlas catalog">\n') + `<body>
  <a class="skip-link" href="#main">Skip to content</a>
${GENERATED}  <header><b>Atlas</b><span>Ideas, taken apart</span></header>
  <main id="main">
  <section class="hero">
    <h1>Every subject, taken apart.</h1>
    <p>Each idea as one working figure: a model you can check, a thing you can move</p>
  </section>
  <div class="shelf-view-bar">
    <div class="shelf-view-seg" role="group" aria-label="Shelf view">
      <button type="button" data-shelf-view="grid" aria-pressed="true">Grid</button>
      <button type="button" data-shelf-view="deck" aria-pressed="false">2D Deck</button>
    </div>
  </div>
  <section class="shelf" id="shelf-grid">
${cards.join('\n')}
  </section>
  <section class="shelf-deck" id="shelf-deck" hidden aria-label="2D subject and figure deck"></section>
  <section class="shelf-toc" id="shelf-toc" aria-label="Interactive Book Map">
    <div class="shelf-toc-head">
      <span class="shelf-toc-eyebrow">Interactive Book Map</span>
      <h2>Preview any subject's chapters before opening</h2>
    </div>
    <div class="shelf-toc-grid">
      <div class="shelf-toc-tabs" id="shelf-toc-tabs" role="tablist" aria-label="Subjects"></div>
      <div class="shelf-toc-panel" id="shelf-toc-panel" role="tabpanel"></div>
    </div>
  </section>
  </main>
  <details class="shelf-colophon">
    <summary>Reader Contract &amp; Edition Colophon — What Stays Fixed vs. What Evolves</summary>
    <div class="shelf-colophon-body">
      <p><strong>What stays fixed:</strong> Every interactive figure rests on a pure, testable model (<code>model.js</code>) paired with independent checks (<code>checks.mjs</code>). Governing laws and conserved quantities stay invariant across devices.</p>
      <p><strong>What evolves:</strong> Examples, voice palettes, camera choreography, and Companion Markdown indices expand as new subjects and chapters are authored.</p>
      <p><strong>Formats included:</strong> Interactive 3D &amp; 2D figures, deterministic <code>?render</code> tour stills, and hierarchical agent-ready Markdown (<code>llms.txt</code>, <code>examples/catalog.md</code>, and per-subject <code>overview.md</code>).</p>
    </div>
  </details>
  <p class="foot"><a href="concepts/">Every idea, and the figures that show it</a> · <a href="ink-ui/">Corner Atelier (${WIDGET_IDS.length} live ink controls)</a> · <a href="catalog.md">catalog.md</a> · <a href="grammars.md">grammars.md</a> · <a href="../llms.txt">llms.txt</a></p>
  <script type="application/json" id="atlas-deck-data">${deckJson}</script>
  <script type="module">
    const grid = document.getElementById('shelf-grid');
    const deck = document.getElementById('shelf-deck');
    const btns = [...document.querySelectorAll('[data-shelf-view]')];
    const rows = JSON.parse(document.getElementById('atlas-deck-data')?.textContent || '[]');
    let mounted = null;
    async function setView(v) {
      const showDeck = v === 'deck';
      grid.hidden = showDeck;
      deck.hidden = !showDeck;
      btns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.shelfView === v)));
      if (showDeck && !mounted) {
        const { mountSpaceDeck } = await import('../engine/diegetic.js');
        mounted = mountSpaceDeck(deck, { rows });
      }
    }
    btns.forEach(b => b.addEventListener('click', () => setView(b.dataset.shelfView)));
    const tabsEl = document.getElementById('shelf-toc-tabs');
    const panelEl = document.getElementById('shelf-toc-panel');
    const escHtml = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    function selectTocSubject(subjectId) {
      if (!tabsEl || !panelEl || !rows.length) return;
      const row = rows.find(r => r.id === subjectId) || rows[0];
      [...tabsEl.querySelectorAll('button')].forEach(b => b.setAttribute('aria-selected', String(b.dataset.tocSubject === row.id)));
      const headHtml = '<div class="shelf-toc-panel-head"><h3>' + escHtml(row.label) + '</h3><a class="shelf-toc-all" href="' + escHtml(row.id) + '/">Open ' + escHtml(row.label) + ' shelf →</a></div>';
      const listHtml = '<ol class="shelf-toc-list">' + row.items.map((it, idx) =>
        '<li><a href="' + escHtml(it.href) + '"><span class="st-idx">' + String(idx + 1).padStart(2, '0') + '</span><span class="st-title">' + escHtml(it.title) + '</span><span class="st-sub">' + escHtml(it.sub || '') + '</span></a></li>'
      ).join('') + '</ol>';
      panelEl.innerHTML = headHtml + listHtml;
    }
    if (tabsEl && panelEl && rows.length) {
      tabsEl.innerHTML = rows.map(r => '<button type="button" role="tab" data-toc-subject="' + escHtml(r.id) + '" aria-selected="false"><span>' + escHtml(r.label) + '</span><em>' + r.items.length + '</em></button>').join('');
      tabsEl.addEventListener('click', e => {
        const btn = e.target.closest('button[data-toc-subject]');
        if (btn) selectTocSubject(btn.dataset.tocSubject);
      });
      selectTocSubject(rows[0].id);
    }
    addEventListener('keydown', e => {
      if (!mounted || deck.hidden || e.target?.closest?.('input, textarea, select, [contenteditable]')) return;
      if (e.shiftKey && (e.code === 'Digit0' || e.key === ')')) { e.preventDefault(); mounted.setZoom(1.0); }
      else if (e.shiftKey && (e.code === 'Digit1' || e.key === '!')) { e.preventDefault(); mounted.setZoom(0.72); }
      else if (e.shiftKey && (e.code === 'Digit2' || e.key === '@')) { e.preventDefault(); mounted.setZoom(1.12); }
    });
  </script>
</body>
</html>
`;
}

function subjectPage(s) {
  const items = [...(s.chapters || []).map(id => ({ id, kind: 'book' })), ...(s.figures || []).map(id => ({ id, kind: 'figure' }))];
  const sections = [];
  for (const it of items) {
    const c = s.cards?.[it.id] || {}, name = c.section || '';
    let sec = sections.find(x => x.name === name); if (!sec) sections.push(sec = { name, items: [] });
    sec.items.push({ ...it, ...c });
  }
  let n = 0;
  const body = sections.map(sec => `${sec.name ? `  <h2 class="section">${esc(sec.name)}</h2>\n` : ''}  <section class="shelf">
${sec.items.map(it => {
    n++;
    const hasImg = fs.existsSync(path.join(EXAMPLES, s.id, 'img', `${it.id}.jpg`));
    const priorityAttr = n === 1 ? ' fetchpriority="high"' : (n > 2 ? ' loading="lazy"' : '');
    const img = hasImg ? `\n      <img src="img/${it.id}.jpg" width="900" height="800" decoding="async"${priorityAttr} alt="${esc(it.alt || '')}">` : '';
    const kind = it.kind === 'book' ? (it.pages ? `${it.pages} pages` : 'book') : (it.grammar || 'figure');
    return `    <div class="card-slot"><a class="card" href="${it.id}/">
      <div class="no"><span>No. ${String(n).padStart(2, '0')}</span><span>${esc(kind)}</span></div>
      <h2>${esc(it.title || it.id)}</h2><i>${esc(it.sub || '')}</i>${img}
    </a><div class="card-tools"><button type="button" data-card-remix="${esc(s.id)}/${esc(it.id)}" data-card-grammar="${esc(it.kind === 'book' ? 'book' : (it.grammar || 'machine'))}">Remix</button><button type="button" data-card-embed="${esc(s.id)}/${esc(it.id)}">Embed</button><a href="${it.id}/?present">Slides</a></div></div>`;
  }).join('\n')}
  </section>`).join('\n');
  const links = (s.links || []).map(l => `<a href="${esc(l.href.replace(/^\.\.\//, ''))}">${esc(l.label)}</a>`).join('');
  const overviewLink = fs.existsSync(path.join(EXAMPLES, s.id, 'overview.md'))
    ? `<link rel="alternate" type="text/markdown" href="overview.md" title="${esc(s.name)} overview">\n`
    : '';
  return head(s.name, '../../', `<script src="../../engine/cover.js" data-contents></script>\n${overviewLink}`) + `<body>
  <a class="skip-link" href="#main">Skip to content</a>
${GENERATED}  <header><a class="home" href="../">Atlas</a><span>${links}<a href="../concepts/">Concepts</a></span></header>
  <main id="main">
  <section class="hero">
    <h1>${esc(s.hero || s.name)}</h1>
    <p>${esc(s.tagline || s.blurb || '')}</p>
  </section>
${body}
  </main>
  <div class="shelf-toast" id="shelf-toast" role="status" aria-live="polite"></div>
  <script>
    let toastTimer = 0;
    document.addEventListener('click', async e => {
      const toast = document.getElementById('shelf-toast');
      const rBtn = e.target.closest('[data-card-remix]');
      if (rBtn) {
        const fig = rBtn.dataset.cardRemix, g = rBtn.dataset.cardGrammar || 'machine';
        const txt = 'Remix @saxster/atlas figure examples/' + fig + '/ (' + g + '). First run \`npx atlas boot ' + g + '\` and preserve pure model.js + checks.mjs.';
        try { await navigator.clipboard?.writeText(txt); } catch {}
        if (toast) {
          toast.textContent = 'Copied remix prompt for ' + fig;
          clearTimeout(toastTimer);
          toastTimer = setTimeout(() => { toast.textContent = ''; }, 2000);
        }
        return;
      }
      const eBtn = e.target.closest('[data-card-embed]');
      if (eBtn) {
        const fig = eBtn.dataset.cardEmbed;
        const txt = ':::live atlas ' + fig + ' #0\\n<!-- or HTML iframe -->\\n<iframe src="https://saxster.github.io/atlas/examples/' + fig + '/?embed&page=0" loading="lazy" style="width:100%;height:480px;border:0"></iframe>';
        try { await navigator.clipboard?.writeText(txt); } catch {}
        if (toast) {
          toast.textContent = 'Copied embed snippet for ' + fig;
          clearTimeout(toastTimer);
          toastTimer = setTimeout(() => { toast.textContent = ''; }, 2000);
        }
      }
    });
  </script>
</body>
</html>
`;
}

async function searchIndexJs(all) {
  const entries = [];
  const conceptShownIn = new Map();
  for (const s of all) {
    if (s.id === 'minimal') continue;
    const subjName = s.name.replace(/^Atlas of /, '');
    for (const c of s.chapters || []) {
      const card = s.cards?.[c] || {};
      entries.push({ id: `${s.id}/${c}`, kind: 'chapter', subject: subjName, title: card.title || c, sub: card.sub || '', text: card.alt || '', href: `${s.id}/${c}/` });
      const pFile = path.join(EXAMPLES, s.id, c, 'pages.js');
      if (fs.existsSync(pFile)) {
        const src = fs.readFileSync(pFile, 'utf8');
        [...src.matchAll(/kicker:\s*'([^']*)',\s*title:\s*'([^']*)'/g)].forEach(([, k, t], i) => {
          entries.push({ id: `${s.id}/${c}/${i}`, kind: 'page', subject: subjName, title: t, sub: `${card.title || c} · ${k}`, href: `${s.id}/${c}/#${i}` });
        });
      }
      const qFile = path.join(EXAMPLES, s.id, c, 'practice.js');
      if (fs.existsSync(qFile)) {
        try {
          const { PRACTICE } = await import(pathToFileURL(qFile).href);
          for (const [pg, qs] of Object.entries(PRACTICE || {})) {
            (qs || []).forEach((q, qi) => {
              const qText = strip(q.q || '');
              if (qText) entries.push({ id: `${s.id}/${c}/${pg}/q${qi}`, kind: 'practice', subject: subjName, title: qText.slice(0, 110), sub: `${card.title || c} · p.${+pg + 1}`, text: qText, href: `${s.id}/${c}/#${pg}` });
            });
          }
        } catch {}
      }
    }
    for (const f of s.figures || []) {
      const card = s.cards?.[f] || {};
      entries.push({ id: `${s.id}/${f}`, kind: card.grammar || 'figure', subject: subjName, title: card.title || f, sub: card.sub || '', text: card.alt || '', href: `${s.id}/${f}/` });
    }
  }
  const cDir = path.join(EXAMPLES, 'concepts');
  if (fs.existsSync(cDir)) {
    const files = fs.readdirSync(cDir).filter(f => f.endsWith('.js') && f !== 'threads.js').sort();
    for (const file of files) {
      const subjId = file.slice(0, -3);
      const subjName = subjId === 'maths' ? 'Mathematics' : (subjId === 'critical-thinking' ? 'Critical Thinking' : subjId[0].toUpperCase() + subjId.slice(1));
      const { CONCEPTS } = await import(pathToFileURL(path.join(cDir, file)).href);
      for (const c of CONCEPTS) {
        conceptShownIn.set(c.id, c.shownIn || []);
        const firstRef = c.shownIn?.[0];
        let href = `concepts/#${c.id}`;
        if (firstRef) {
          const parts = firstRef.split('/');
          href = parts.length === 3 ? `${parts[0]}/${parts[1]}/#${parts[2]}` : `${parts[0]}/${parts[1]}/`;
        }
        entries.push({ id: `concept:${c.id}`, kind: 'concept', subject: subjName, title: c.name, formula: strip(c.formula || ''), formulaHtml: c.formula || '', href });
      }
    }
  }
  for (const t of THREADS) {
    entries.push({
      id: `thread:${t.id}`,
      kind: 'thread',
      subject: 'Across subjects',
      title: t.name,
      sub: 'Thread',
      text: t.idea,
      href: `concepts/#thread-${t.id}`,
    });
  }
  const byId = new Map(entries.map(e => [e.id, e]));
  const addLink = (fromId, toId, why) => {
    if (!fromId || !toId || fromId === toId || !byId.has(fromId) || !byId.has(toId)) return;
    const src = byId.get(fromId);
    src.links ||= [];
    if (!src.links.some(l => l.to === toId)) src.links.push({ to: toId, why });
  };
  for (const [a, , b, , whyHtml] of XREFS) {
    const why = `Compare · ${strip(whyHtml)}`;
    addLink(a, b, why);
    addLink(b, a, why);
  }
  for (const t of THREADS) {
    const why = `Thread · ${t.name}`;
    const threadId = `thread:${t.id}`;
    const threadRefs = [];
    for (const cid of t.concepts) {
      const cEntryId = `concept:${cid}`;
      addLink(threadId, cEntryId, why);
      addLink(cEntryId, threadId, why);
      for (const otherCid of t.concepts) addLink(cEntryId, `concept:${otherCid}`, why);
      for (const ref of conceptShownIn.get(cid) || []) {
        addLink(threadId, ref, why);
        addLink(ref, threadId, why);
        addLink(cEntryId, ref, why);
        addLink(ref, cEntryId, why);
        threadRefs.push(ref);
      }
    }
    for (const r1 of threadRefs) {
      for (const r2 of threadRefs) addLink(r1, r2, why);
    }
  }
  for (const [cid, refs] of conceptShownIn.entries()) {
    const cEntry = byId.get(`concept:${cid}`);
    const why = `Concept · ${cEntry?.title || cid}`;
    for (const ref of refs) {
      addLink(`concept:${cid}`, ref, why);
      addLink(ref, `concept:${cid}`, why);
    }
  }
  return `// written by tools/site.mjs — do not edit by hand\nexport const SEARCH_INDEX = ${JSON.stringify(entries, null, 2)};\n`;
}

export const RETIRED_ROUTES = Object.freeze({});

export function resolveRoute(id) {
  const clean = String(id || '').replace(/^\/+|\/+$/g, '');
  if (clean in RETIRED_ROUTES) {
    return { id: clean, retired: true, target: RETIRED_ROUTES[clean] };
  }
  return { id: clean, retired: false, target: clean };
}

export function buildGrammarsMd(root = ROOT) {
  const lines = [
    '# @saxster/atlas · Grammars Guide',
    '',
    '> Single-source grammar reference generated by `tools/site.mjs` from live `examples/minimal/<grammar>/` skeletons. Pick by the pedagogical verb.',
    '',
    '| Verb | Grammar | Module | Use it for | Not for |',
    '| --- | --- | --- | --- | --- |',
  ];
  for (const g of GRAMMAR_SPECS) {
    lines.push(`| ${g.verb} | \`${g.id}\` | \`${g.module}\` | ${g.useFor} | ${g.notFor} |`);
  }
  lines.push('');
  for (const g of GRAMMAR_SPECS) {
    const modelFile = path.join(root, g.templateDir, 'model.js');
    const excerpt = fs.existsSync(modelFile)
      ? fs.readFileSync(modelFile, 'utf8').trimEnd().split('\n').slice(0, 28).join('\n')
      : '';
    lines.push(
      `## ${g.verb} · \`${g.id}\` (\`${g.module}\`)`,
      '',
      g.summary,
      '',
      `**Use it for:** ${g.useFor}`,
      '',
      `**Not for:** ${g.notFor}`,
      '',
      '```bash',
      `npx atlas new <subject>/<id> --grammar ${g.id}`,
      `npx atlas boot ${g.id}`,
      '```',
      '',
    );
    if (excerpt) {
      lines.push(`### Minimal \`model.js\` (\`${g.templateDir}/model.js\`)`, '', '```js', excerpt, '```', '');
    }
  }
  return lines.join('\n');
}

export function buildLlmsTxt(all) {
  const realSubjects = all.filter(s => s.id !== 'minimal');
  const totalCount = realSubjects.reduce((acc, s) => acc + (s.chapters?.length || 0) + (s.figures?.length || 0), 0);
  const subjLines = realSubjects.map(s => {
    const n = (s.chapters?.length || 0) + (s.figures?.length || 0);
    return `- **${s.name}** (\`examples/${s.id}/\` · \`examples/${s.id}/overview.md\`): ${n} figures/chapters — ${s.blurb || s.tagline || ''}`.trim();
  });
  const grammarLines = GRAMMAR_SPECS.map(g => (
    `- **${g.verb}** · \`${g.id}\` (\`${g.module}\`): ${g.summary} **Use it for:** ${g.useFor} **Not for:** ${g.notFor}`
  ));
  return `# @saxster/atlas

> Paper-and-ink 3D and 2D interactive teaching figures for any subject: a pure checked \`model.js\`, independent verification in \`checks.mjs\`, ${GRAMMAR_SPECS.length} pedagogical grammars, ${VOICE_IDS.length} creator voices, stateless \`?render\` video/still tours, and textbook embeds. Zero runtime dependencies beyond \`three\`.

## Quickstart

\`\`\`bash
npm install github:saxster/atlas three
npx atlas new <subject>/<id> --grammar machine
npx atlas boot <grammar|kit|voice>
npx atlas check examples/<subject>/<id>
\`\`\`

## ${GRAMMAR_SPECS.length} Grammars (One Verb Each)

${grammarLines.join('\n')}

## Engine Modules & Kits

- \`@saxster/atlas/stage.js\`, \`render.js\`, \`parts.js\`, \`prims.js\`, \`cad_kit.js\`: Three.js paper-and-ink renderer, 5 art mediums, flush-part \`idOff\` seams, \`createRenderDiff\` idle-skip, \`createSharedBlitPool\`, \`webglcontextlost\` recovery, \`RectSolid\` CSG, STEM 2D-to-3D compilers, and 3D \`fieldLines\` / \`flowBeads\`.
- \`@saxster/atlas/draft_kit.js\` & \`iso_kit.js\`: pure 2D orthographic construction plates (\`DRAFT_STANDARD\`) and keylined 2.5D isometric primitives.
- \`@saxster/atlas/diegetic.js\`: 8 illustrated control schemas, \`statusOrb\`, \`compareCurtain\`, \`previewStage\`, \`mountFloatingDock\`, \`createUndoStack\`, \`showActionReceipt\`, \`mountSpaceDeck\`, \`holdToConfirm\`, \`slideToConfirm\`, \`bindPullPhysics\`, \`createRefractionMap\`, and \`mountOpticalLoupe\`.
- \`@saxster/atlas/chart.js\`: 2D SVG charts (\`moveCursor\`, \`moveTangent\`, \`setLivePath\`), \`waterfallChart\`, \`sankeyChart\`, \`sequenceLanes\`, \`isoStackChart\`, and nested \`spanTimeline\`.
- \`@saxster/atlas/prose.js\`: Bret Victor \`scrub\`, \`val\`, \`term\`, \`byrne\`, \`aside\`, \`paramChip\`, \`codeBlock\`, \`foilCard\`, \`diffList\`, \`frameInspector\`, and \`anatomyOverlay\`.
- \`@saxster/atlas/theme.js\` & \`motion.js\`: perceptual \`tonalScale\`, WCAG-clamped \`deriveAccentTokens\`, \`resolveCssColor\`, \`observeThemeChanges\`, optional \`tintNeutrals\`, \`TYPOGRAPHY_PRESETS\`, \`controlRadius\`, \`mountThemeStudio\`, \`applyVoice\`, \`mountVoiceBar\`, \`31\` \`eases\`, \`stepSpring\`, \`areaSquash\`, \`leadFollowAxes\`, \`sizeWeightedPull\`, \`rubberband\`, \`projectMomentum\`, \`createMotionGovernor\`, and decoupled \`MOTION_FEELS\`.
- \`@saxster/atlas/voices.js\`, \`review.js\`, \`present.js\`, \`takes.js\`: single-source \`VOICES\` manifest, spatial \`mountStageOverlay\` & critique pins (+ optical Loupe), \`?present\` 16:9 lecture mode, and synchronized \`mountTakesBoard\`.
- \`@saxster/atlas/solvers.js\`, \`kinematics.js\`, \`sfx.js\`, \`sound.js\`, \`layout.js\`, \`bbmodel.js\`, \`story.js\`, \`graph.js\`, \`room.js\`, \`moments.js\`: pure domain-agnostic solvers (\`solveNetwork\`, \`quantileSeeds\`, \`traceAxisymmetricRays\`, \`perceptualGlow\`, \`computeRefractionField\`, 2D rigid-body \`createWorld2D\`/\`simulateWorld2D\`), kinematics, unified \`jsfxr\` PCM synth + Howler-hardened spatial WebAudio, LDtk/grid \`layout.js\` compilers, \`.bbmodel\` low-poly props, Ink branching stories (\`storyToGraph\`), pure deterministic graph layouts & queries (\`layoutLayered\`, \`resolveOverlap\`, \`layoutForce\`, \`criticalPath\`, \`findCycles\`, \`draftGraph\`/\`isoGraph\`/\`graphChart\`/\`graph3D\`, plus on-demand \`adapters/graph-layout.js\`), \`BroadcastChannel\` classroom sync, and lesson moments.

## CLI & MCP Tooling

- \`npx atlas mcp\`: local stdio MCP server exposing \`atlas_boot\`, \`atlas_voices\`, \`atlas_list_examples\`, \`atlas_search_concepts\`, \`atlas_check\`, \`atlas_gate\`, \`atlas_svg_lint\`, \`atlas_critic\`, \`atlas_stills\`, \`atlas_corpus_stats\`, \`atlas_ui_lint\`, \`atlas_new\`, \`atlas_run_inspect\`, \`atlas_auto_frame\`, and \`atlas://catalog.json\`.
- \`npx atlas gridlines\`, \`npx atlas ui-lint\`, \`npx atlas perf\`, \`npx atlas gate --finish\`, \`npx atlas boot --deal\`: optical alignment probes, static UI/anti-slop linting, median-of-3 perf budgets, bounded finish gates, and least-recently-used voice dealing.
- \`npx atlas takes <figure>\` & \`npx atlas slides <figure> --pdf deck.pdf\`: synchronized 3-take exploration boards and 16:9 presentation slide PDFs.
- URL modes on any figure: \`?voice=<id>\`, \`?present\`, \`?inspect\`, \`?reviewData=<base64url>\`, \`?embed\`, \`?calm\`, \`?render\`.

## Published Examples (${totalCount} Figures & Chapters + Showcases)

${subjLines.join('\n')}
- **Corner Atelier** (\`examples/ink-ui/\`): ${WIDGET_IDS.length} live 2.5D ink widgets, Theme Studio, Voice Gallery, State Matrix, Floating Dock, Split Compare, Span Timeline, Orbs & Space Deck, plus UI Craft & Stress Lab.
- **Concepts & Threads** (\`examples/concepts/\`): cross-subject concept ledger & spatial thread board.
- **Full Catalog & Discovery**: \`examples/catalog.md\`, \`examples/grammars.md\`, \`catalog.json\`, and \`.well-known/skills/index.json\`.

## Docs

- \`llms-full.txt\`: full combined API reference, ${VOICE_IDS.length} Creator Voices catalog, and verification rubric.
- \`docs/API.md\`, \`docs/voices/catalog.md\`, \`docs/decisions.md\`, \`docs/verification-rubric.md\`, \`examples/grammars.md\`.
`;
}

export function buildCatalogMd(all) {
  const realSubjects = all.filter(s => s.id !== 'minimal');
  const lines = [
    '# @saxster/atlas · Examples Catalog',
    '',
    '> Machine-readable catalog generated by `tools/site.mjs`. Start the local stdio MCP server with `npx atlas mcp`.',
    '',
  ];
  for (const s of realSubjects) {
    lines.push(`## ${s.name} (\`examples/${s.id}/\`)`, '', s.blurb || s.tagline || '', '', '| ID | Grammar | Title | Subtitle | Path | Present URL |', '| --- | --- | --- | --- | --- | --- |');
    for (const id of s.chapters || []) {
      const c = s.cards?.[id] || {};
      lines.push(`| \`${s.id}/${id}\` | \`book\` | ${c.title || id} | ${c.sub || ''} | \`examples/${s.id}/${id}/\` | \`examples/${s.id}/${id}/?present\` |`);
    }
    for (const id of s.figures || []) {
      const c = s.cards?.[id] || {};
      lines.push(`| \`${s.id}/${id}\` | \`${c.grammar || 'figure'}\` | ${c.title || id} | ${c.sub || ''} | \`examples/${s.id}/${id}/\` | \`examples/${s.id}/${id}/?present\` |`);
    }
    lines.push('');
  }
  return lines.join('\n');
}

export function buildSubjectOverviewMd(s) {
  const lines = [
    `# ${s.name} (@saxster/atlas)`,
    '',
    `> ${s.blurb || s.tagline || ''}`,
    '',
    '## Interactive Figures & Chapters',
    '',
  ];
  for (const id of s.chapters || []) {
    const c = s.cards?.[id] || {};
    lines.push(`- **${c.title || id}** (\`${s.id}/${id}/\`): ${c.sub || ''}`.trim());
  }
  for (const id of s.figures || []) {
    const c = s.cards?.[id] || {};
    lines.push(`- **${c.title || id}** (\`${s.id}/${id}/\` · \`${c.grammar || 'figure'}\`): ${c.sub || ''}`.trim());
  }
  lines.push('', '## Navigation', '', '- [All Subjects (`llms.txt`)](../../llms.txt)', '- [Full Catalog (`catalog.md`)](../catalog.md)', '');
  return lines.join('\n');
}

export function buildCatalogJson(all) {
  const realSubjects = all.filter(s => s.id !== 'minimal');
  const examples = [];
  for (const s of realSubjects) {
    for (const id of s.chapters || []) {
      const c = s.cards?.[id] || {};
      const figDir = path.join(EXAMPLES, s.id, id);
      examples.push({
        subject: s.id,
        id,
        grammar: 'book',
        title: c.title || id,
        sub: c.sub || '',
        path: `examples/${s.id}/${id}`,
        url: `examples/${s.id}/${id}/`,
        presentUrl: `examples/${s.id}/${id}/?present`,
        hasModel: fs.existsSync(path.join(figDir, 'model.js')),
        hasChecks: fs.existsSync(path.join(figDir, 'checks.mjs')),
      });
    }
    for (const id of s.figures || []) {
      const c = s.cards?.[id] || {};
      const figDir = path.join(EXAMPLES, s.id, id);
      examples.push({
        subject: s.id,
        id,
        grammar: c.grammar || 'figure',
        title: c.title || id,
        sub: c.sub || '',
        path: `examples/${s.id}/${id}`,
        url: `examples/${s.id}/${id}/`,
        presentUrl: `examples/${s.id}/${id}/?present`,
        hasModel: fs.existsSync(path.join(figDir, 'model.js')),
        hasChecks: fs.existsSync(path.join(figDir, 'checks.mjs')),
      });
    }
  }
  return JSON.stringify({
    schema: 'atlas.catalog.v1',
    total: examples.length,
    subjects: realSubjects.map(s => ({
      id: s.id,
      name: s.name,
      count: (s.chapters?.length || 0) + (s.figures?.length || 0),
    })),
    examples,
  }, null, 2) + '\n';
}

export function buildWellKnownSkillsIndex(artifacts = []) {
  const entries = (Array.isArray(artifacts) ? artifacts : []).map(a => {
    const buf = Buffer.from(String(a.content || ''), 'utf8');
    const sha256 = crypto.createHash('sha256').update(buf).digest('hex');
    return {
      name: a.name,
      path: a.path,
      mediaType: a.mediaType,
      size: buf.byteLength,
      sha256,
    };
  });
  return JSON.stringify({
    schema: 'atlas.skills-index.v1',
    name: '@saxster/atlas',
    entries,
  }, null, 2) + '\n';
}

export function buildLlmsFullTxt(all) {
  const parts = [buildLlmsTxt(all).trimEnd()];
  for (const rel of ['docs/API.md', 'docs/voices/catalog.md', 'docs/verification-rubric.md']) {
    const abs = path.join(ROOT, rel);
    if (fs.existsSync(abs)) {
      parts.push(`\n---\n<!-- ${rel} -->\n\n${fs.readFileSync(abs, 'utf8').trimEnd()}`);
    }
  }
  return parts.join('\n') + '\n';
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))) {
  const all = await subjects();
  const catalogMd = buildCatalogMd(all);
  const grammarsMd = buildGrammarsMd(ROOT);
  const catalogJson = buildCatalogJson(all);
  const llmsTxt = buildLlmsTxt(all);
  const llmsFullTxt = buildLlmsFullTxt(all);
  const skillsIndexJson = buildWellKnownSkillsIndex([
    { name: 'llms-summary', path: 'llms.txt', mediaType: 'text/plain', content: llmsTxt },
    { name: 'llms-full', path: 'llms-full.txt', mediaType: 'text/plain', content: llmsFullTxt },
    { name: 'examples-catalog-json', path: 'catalog.json', mediaType: 'application/json', content: catalogJson },
    { name: 'examples-catalog-md', path: 'examples/catalog.md', mediaType: 'text/markdown', content: catalogMd },
    { name: 'examples-grammars-md', path: 'examples/grammars.md', mediaType: 'text/markdown', content: grammarsMd },
  ]);
  const pages = [
    [path.join(EXAMPLES, 'index.html'), 'index.html', rootPage(all)],
    ...all.filter(s => s.contents !== false).map(s => [path.join(EXAMPLES, `${s.id}/index.html`), `${s.id}/index.html`, subjectPage(s)]),
    ...all.filter(s => s.id !== 'minimal' && ((s.chapters?.length || 0) + (s.figures?.length || 0) > 0)).map(s => [path.join(EXAMPLES, `${s.id}/overview.md`), `${s.id}/overview.md`, buildSubjectOverviewMd(s)]),
    [path.join(EXAMPLES, 'search-index.js'), 'search-index.js', await searchIndexJs(all)],
    [path.join(EXAMPLES, 'catalog.md'), 'examples/catalog.md', catalogMd],
    [path.join(EXAMPLES, 'grammars.md'), 'examples/grammars.md', grammarsMd],
    [path.join(ROOT, 'catalog.json'), 'catalog.json', catalogJson],
    [path.join(ROOT, 'llms.txt'), 'llms.txt', llmsTxt],
    [path.join(ROOT, 'llms-full.txt'), 'llms-full.txt', llmsFullTxt],
    [path.join(ROOT, '.well-known', 'skills', 'index.json'), '.well-known/skills/index.json', skillsIndexJson],
  ];
  let stale = 0;
  for (const [p, label, html] of pages) {
    const now = fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : '';
    if (now === html) { console.log('same   ', label); continue; }
    if (CHECK) { stale++; console.log('STALE  ', label); continue; }
    fs.mkdirSync(path.dirname(p), { recursive: true });
    fs.writeFileSync(p, html); console.log('wrote  ', label);
  }
  if (CHECK) {
    for (const idxFile of ['index.html', ...all.map(s => `${s.id}/index.html`)]) {
      const p = path.join(EXAMPLES, idxFile);
      if (!fs.existsSync(p)) continue;
      const dir = path.dirname(p), src = fs.readFileSync(p, 'utf8');
      for (const [, imgRel] of src.matchAll(/<img\s+[^>]*src="([^"]+)"/g)) {
        if (!fs.existsSync(path.join(dir, imgRel))) { stale++; console.log('MISSING', path.join(path.dirname(idxFile), imgRel)); }
      }
    }
  }
  if (stale) { console.log('run: node tools/site.mjs && node tools/cards.mjs'); process.exit(1); }
}
