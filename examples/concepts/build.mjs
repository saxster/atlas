// node concepts/build.mjs [--check] — writes concepts/index.html: every idea, its formula, and the figures that show
// it, across subjects. Threads (threads.js) lead: one idea seen in several subjects. Then each subject's own list.
// --check builds nothing; it fails on a bad link or a stale page (tools/check.mjs runs it).
//
// concepts/<subject>.js exports CONCEPTS: [{ id, name, formula (HTML), shownIn: [refs], level? }]
//   a ref is subject/chapter/page (a book's page) or subject/figure (a machine or an explorer);
//   shownIn: [] marks an idea no figure shows yet, so the gaps stay visible.
// Book page labels come from each chapter's pages.js (kicker + title), figure labels from subject.js cards.
// Also checked here: every engine/xrefs.js pair points at a page that exists, so cross-subject links can't rot.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { EXAMPLES as ROOT, subjects } from '../../tools/chapters.mjs';
import { THREADS } from './threads.js';
import { XREFS } from '../xrefs.js';
import { layoutForce, neighborhood } from '@saxster/atlas/graph.js';
import { textAdvanceEm } from '@saxster/atlas/chart.js';

const CHECK = process.argv.includes('--check');
const all = await subjects();
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

// ---------- what can be linked to ----------
const targets = {};   // ref → { label, href (from concepts/) }
for (const s of all) {
  for (const c of s.chapters || []) {
    const src = fs.readFileSync(path.join(ROOT, s.id, c, 'pages.js'), 'utf8');
    [...src.matchAll(/kicker:\s*'([^']*)',\s*title:\s*'([^']*)'/g)].forEach(([, k, t], i) => {
      const no = k.startsWith('Chapter') ? 'Ch. ' + k.split(' ')[1] : k.split(' ')[0];
      targets[`${s.id}/${c}/${i}`] = { label: `${no} ${t}`, href: `../${s.id}/${c}/#${i}` };
    });
  }
  for (const f of s.figures || []) targets[`${s.id}/${f}`] = { label: `Fig. ${s.cards?.[f]?.title || f}`, href: `../${s.id}/${f}/` };
}

// ---------- the concepts ----------
// a subject may have ideas before it has a figure (biology): its file is read all the same, in the shelf's order
const ORDER = ['physics', 'maths', 'statistics', 'critical-thinking', 'chemistry', 'economics', 'biology', 'systems'];
const NAMES = { ...Object.fromEntries(ORDER.map(id => [id, id[0].toUpperCase() + id.slice(1)])), maths: 'Mathematics',
  ...Object.fromEntries(all.map(s => [s.id, s.name.replace(/^Atlas of /, '')])) };
const files = fs.readdirSync(path.join(ROOT, 'concepts')).filter(f => f.endsWith('.js') && f !== 'threads.js').map(f => f.slice(0, -3))
  .sort((a, b) => (ORDER.indexOf(a) + 1 || 99) - (ORDER.indexOf(b) + 1 || 99));
const bySubject = [], byId = {}, problems = [];
for (const subject of files) {
  const { CONCEPTS } = await import(pathToFileURL(path.join(ROOT, 'concepts', `${subject}.js`)).href);
  bySubject.push({ subject, concepts: CONCEPTS });
  for (const c of CONCEPTS) {
    if (byId[c.id]) problems.push(`concept ${c.id} is defined twice`);
    byId[c.id] = { ...c, subject };
    if (!Array.isArray(c.shownIn)) problems.push(`concept ${c.id} has no shownIn list (use [] for "not shown yet")`);
    for (const r of c.shownIn || []) if (!targets[r]) problems.push(`concept ${c.id}: no page ${r}`);
  }
}
for (const t of THREADS) for (const id of t.concepts) if (!byId[id]) problems.push(`thread ${t.id}: no concept ${id}`);
for (const [a, , b] of XREFS) for (const r of [a, b]) if (!targets[r]) problems.push(`engine/xrefs.js: no page ${r}`);
if (problems.length) { for (const p of problems) console.log('FAIL', p); process.exit(1); }

const chips = c => c.shownIn.length
  ? c.shownIn.map(r => `<a href="${targets[r].href}"><span class="subj">${esc(NAMES[r.split('/')[0]])}</span>${esc(targets[r].label)}</a>`).join('')
  : '<span class="none">not shown yet</span>';
const row = c => `      <li class="${c.shownIn.length ? '' : 'unshown'}" id="${c.id}"><div class="e" translate="no">${c.formula}</div><div class="m"><div class="n">${esc(c.name)}<span class="home">${esc(NAMES[c.subject])}</span></div><div class="chips">${chips(c)}<button type="button" class="concept-remix" data-concept-remix="${esc(c.id)}" data-concept-name="${esc(c.name)}">Remix</button></div></div></li>`;

const threads = THREADS.map(t => `  <section class="group thread" id="thread-${t.id}">
    <h3>${esc(t.name)}</h3>
    <p class="idea">${esc(t.idea)}</p>
    <ul>
${t.concepts.map(id => row(byId[id])).join('\n')}
    </ul>
  </section>`).join('\n');
const inThread = new Set(THREADS.flatMap(t => t.concepts));
const subjectsHtml = bySubject.map(({ subject, concepts }) => `  <section class="group" id="${subject}">
    <h3>${esc(NAMES[subject])}</h3>
    <ul>
${concepts.map(c => row({ ...c, subject })).join('\n')}
    </ul>
  </section>`).join('\n');
const shown = Object.values(byId).filter(c => c.shownIn.length).length, total = Object.keys(byId).length;

// ---------- build-time deterministic Concept & Thread Map (engine/graph.js) ----------
const shortLabel = (str, maxChars = 24) => {
  const clean = String(str || '').replace(/\s*\([^)]*\)\s*/g, ' ').replace(/\s+/g, ' ').trim();
  return clean.length > maxChars ? `${clean.slice(0, maxChars - 1)}…` : clean;
};

const threadOfConcept = new Map();
for (const t of THREADS) for (const cid of t.concepts) if (!threadOfConcept.has(cid)) threadOfConcept.set(cid, t.id);

const refToConcepts = new Map();
for (const c of Object.values(byId)) {
  for (const r of c.shownIn || []) {
    if (!refToConcepts.has(r)) refToConcepts.set(r, []);
    refToConcepts.get(r).push(c.id);
  }
}

const mapNodes = [];
const mapEdges = [];
for (const t of THREADS) {
  const lbl = shortLabel(t.name, 26);
  const w = Math.max(96, Math.min(188, Math.ceil(textAdvanceEm(lbl, true) * 10 + 22)));
  mapNodes.push({
    id: `thread:${t.id}`,
    label: lbl,
    fullName: t.name,
    kind: 'thread',
    threadId: t.id,
    idea: t.idea,
    group: t.id,
    w,
    h: 30,
  });
}
for (const c of Object.values(byId)) {
  const lbl = shortLabel(c.name, 22);
  const w = Math.max(76, Math.min(168, Math.ceil(textAdvanceEm(lbl, true) * 10 + 18)));
  mapNodes.push({
    id: c.id,
    label: lbl,
    fullName: c.name,
    kind: 'concept',
    subject: c.subject,
    subjectName: NAMES[c.subject],
    formula: c.formula,
    shown: c.shownIn.length > 0,
    searchText: `${c.name} ${c.subject} ${NAMES[c.subject]} ${c.formula.replace(/<[^>]+>/g, '')}`.toLowerCase(),
    chips: c.shownIn.map(r => ({ label: targets[r].label, href: targets[r].href, subj: NAMES[r.split('/')[0]] })),
    group: threadOfConcept.get(c.id) || c.subject,
    w,
    h: 26,
  });
}

for (const t of THREADS) {
  for (const cid of t.concepts) {
    mapEdges.push({ id: `th_${t.id}_${cid}`, from: `thread:${t.id}`, to: cid, kind: 'thread' });
  }
}
const seenXrefPairs = new Set();
for (const [refA, , refB, , note] of XREFS) {
  const listA = refToConcepts.get(refA) || [];
  const listB = refToConcepts.get(refB) || [];
  for (const a of listA) {
    for (const b of listB) {
      if (a === b) continue;
      const pairKey = a < b ? `${a}|${b}` : `${b}|${a}`;
      if (seenXrefPairs.has(pairKey)) continue;
      seenXrefPairs.add(pairKey);
      const [u, v] = a < b ? [a, b] : [b, a];
      mapEdges.push({ id: `xr_${u}_${v}`, from: u, to: v, kind: 'xref', note });
    }
  }
}

const mapLayout = layoutForce(
  { directed: false, nodes: mapNodes, edges: mapEdges },
  {
    seed: 42,
    ticks: 220,
    linkDistance: e => (e.kind === 'thread' ? 76 : 92),
    charge: -220,
    groupStrength: 0.16,
    collide: true,
    collidePad: 8,
    preventOverlap: true,
    margin: 28,
  },
);

const mapW = Math.max(780, Math.ceil(mapLayout.bounds.width));
const mapH = Math.max(420, Math.ceil(mapLayout.bounds.height));
const mapAdjacency = {};
for (const n of mapLayout.nodes) {
  const nb = neighborhood(mapLayout, n.id, { hops: 1, directed: false });
  mapAdjacency[n.id] = { nodes: nb.nodes, edges: nb.edges.map(e => e.id) };
}
const mapDataPayload = JSON.stringify({
  nodes: Object.fromEntries(mapLayout.nodes.map(n => [n.id, {
    id: n.id,
    kind: n.kind,
    title: n.fullName,
    subject: n.subject || '',
    subjectName: n.subjectName || 'Cross-Subject Thread',
    formula: n.formula || '',
    idea: n.idea || '',
    shown: n.kind === 'thread' ? true : Boolean(n.shown),
    searchText: (n.searchText || `${n.fullName} ${n.idea || ''}`).toLowerCase(),
    threadId: n.threadId || '',
    chips: n.chips || [],
  }])),
  adj: mapAdjacency,
}).replace(/<\//g, '<\\/');

const mapSvgEdges = mapLayout.edges.map(e => {
  const [p0, p1] = e.points;
  const cls = e.kind === 'xref' ? 'cm-edge is-xref' : 'cm-edge';
  return `<line class="${cls}" data-edge="${esc(e.id)}" data-from="${esc(e.from)}" data-to="${esc(e.to)}" x1="${p0[0].toFixed(1)}" y1="${p0[1].toFixed(1)}" x2="${p1[0].toFixed(1)}" y2="${p1[1].toFixed(1)}"/>`;
}).join('');

const mapSvgNodes = mapLayout.nodes.map(n => {
  const cls = n.kind === 'thread' ? 'cm-node is-thread' : (n.shown ? 'cm-node is-shown' : 'cm-node is-gap');
  const rx = n.kind === 'thread' ? 15 : 6;
  return `<g class="${cls}" data-node="${esc(n.id)}" data-kind="${esc(n.kind)}" role="button" tabindex="0" aria-label="${esc(n.fullName)}">` +
    `<rect x="${(n.x - n.w * 0.5).toFixed(1)}" y="${(n.y - n.h * 0.5).toFixed(1)}" width="${n.w.toFixed(1)}" height="${n.h.toFixed(1)}" rx="${rx}"/>` +
    `<text x="${n.x.toFixed(1)}" y="${(n.y + 3.5).toFixed(1)}" text-anchor="middle">${esc(n.label)}</text>` +
    `</g>`;
}).join('');

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#f2f2ef">
<title>Concepts · Atlas</title>
<link rel="icon" href="data:,">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=EB+Garamond:ital,wght@0,400;0,500;1,400&family=Inter:wght@400;500&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">
<link rel="stylesheet" href="../../engine/atlas.css">
<link rel="stylesheet" href="concepts.css">
<script type="module" src="../../engine/search.js"></script>
</head>
<body>
  <a class="skip-link" href="#main">Skip to content</a>
<!-- written by concepts/build.mjs from concepts/*.js: edit those, then run it -->
  <header><a href="../">Atlas</a><span>${shown} of ${total} ideas have a figure</span></header>
  <section class="hero">
    <h1>One idea, many subjects.</h1>
    <p>Every idea in the atlases, and the figures that show it</p>
    <div class="concept-filter-wrap">
      <input type="search" id="concept-filter" class="concept-filter" enterkeyhint="search" placeholder="Filter concepts, formulas, or subjects… (or press ⌘K)" aria-label="Filter concepts">
      <div class="concept-status-bar" role="group" aria-label="Filter by figure coverage">
        <button type="button" data-concept-status="all" aria-pressed="true">All (${total})</button>
        <button type="button" data-concept-status="shown" aria-pressed="false">Shown (${shown})</button>
        <button type="button" data-concept-status="gaps" aria-pressed="false">Gaps (${total - shown})</button>
        <span class="concept-view-toggle" role="group" aria-label="View mode">
          <button type="button" data-concept-view="list" aria-pressed="true">List</button>
          <button type="button" data-concept-view="map" aria-pressed="false">Concept Map</button>
        </span>
        <span id="concept-copy-status" role="status" aria-live="polite" style="font:500 11px/1 var(--mono);color:var(--accent-ink,var(--muted))"></span>
      </div>
    </div>
  </section>
  <nav><div class="in"><a href="#threads">Threads</a>${bySubject.map(b => `<a href="#${b.subject}">${esc(NAMES[b.subject])}</a>`).join('')}<a href="../physics/equations/">AP equation sheets</a></div></nav>
  <section class="concept-map-panel" id="concept-map" aria-label="Interactive Concept and Thread Map" hidden>
    <div class="concept-map-head">
      <div class="concept-map-legend">
        <span><i class="concept-map-swatch is-thread"></i>Thread hub (${THREADS.length})</span>
        <span><i class="concept-map-swatch is-shown"></i>Shown (${shown})</span>
        <span><i class="concept-map-swatch is-gap"></i>Gap (${total - shown})</span>
      </div>
      <div class="concept-map-legend">
        <span>Solid: thread link · Dashed: cross-subject analogy · Click a node for 1-hop neighbors</span>
      </div>
    </div>
    <div class="concept-map-canvas">
      <svg class="concept-map-svg" viewBox="0 0 ${mapW} ${mapH}" width="${mapW}" height="${mapH}" role="img" aria-label="Concept and Thread network map across all Atlas subjects">
        <title>Atlas Concept and Thread Map</title>
        <g class="cm-edges">${mapSvgEdges}</g>
        <g class="cm-nodes">${mapSvgNodes}</g>
      </svg>
    </div>
    <aside class="concept-map-detail" id="concept-map-detail" aria-live="polite">
      <div>
        <h4>Select any thread or concept node</h4>
        <div class="cm-meta">1-hop neighborhood inspection · synced with search &amp; coverage filters</div>
      </div>
    </aside>
  </section>
  <main id="main">
  <h2 class="part" id="threads">Threads</h2>
${threads}
  <h2 class="part">By subject</h2>
${subjectsHtml}
  </main>
  <script type="application/json" id="concept-map-data">${mapDataPayload}</script>
  <script>
    (() => {
      const dataEl = document.getElementById('concept-map-data');
      const mapPanel = document.getElementById('concept-map');
      const mainEl = document.getElementById('main');
      const detailEl = document.getElementById('concept-map-detail');
      const viewBtns = [...document.querySelectorAll('[data-concept-view]')];
      const mapData = dataEl ? JSON.parse(dataEl.textContent) : { nodes: {}, adj: {} };
      const nodeEls = [...document.querySelectorAll('#concept-map .cm-node')];
      const edgeEls = [...document.querySelectorAll('#concept-map .cm-edge')];
      let activeId = null;

      function setView(mode) {
        const isMap = mode === 'map';
        if (mapPanel) mapPanel.hidden = !isMap;
        if (mainEl) mainEl.hidden = isMap;
        viewBtns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.conceptView === mode)));
      }

      function renderDetail(id) {
        if (!detailEl) return;
        const n = id ? mapData.nodes[id] : null;
        if (!n) {
          detailEl.innerHTML = '<div><h4>Select any thread or concept node</h4><div class="cm-meta">1-hop neighborhood inspection · synced with search &amp; coverage filters</div></div>';
          return;
        }
        const adj = mapData.adj[id] || { nodes: [] };
        const nbrNames = adj.nodes.filter(x => x !== id).map(x => mapData.nodes[x]?.title || x);
        const chipsHtml = (n.chips || []).map(ch =>
          '<a href="' + ch.href + '"><span class="subj">' + ch.subj + '</span>' + ch.label + '</a>'
        ).join('');
        detailEl.innerHTML =
          '<div>' +
            '<div class="cm-meta">' + n.subjectName + (n.kind === 'concept' ? (n.shown ? ' · Shown' : ' · Gap') : ' · Thread') + ' · ' + nbrNames.length + ' neighbor(s)</div>' +
            '<h4>' + n.title + '</h4>' +
            (n.formula ? '<div class="cm-formula" translate="no">' + n.formula + '</div>' : '') +
            (n.idea ? '<p class="idea">' + n.idea + '</p>' : '') +
            (chipsHtml ? '<div class="chips">' + chipsHtml + '</div>' : '') +
          '</div>' +
          '<div class="cm-actions">' +
            '<button type="button" data-cm-jump="' + n.id + '">Jump in list</button>' +
            '<button type="button" data-cm-clear="">Clear focus</button>' +
          '</div>';
      }

      function focusNode(id) {
        activeId = (id && activeId === id) ? null : (id || null);
        const nb = activeId ? (mapData.adj[activeId] || { nodes: [activeId], edges: [] }) : null;
        const nSet = nb ? new Set(nb.nodes) : null;
        const eSet = nb ? new Set(nb.edges) : null;
        for (const el of nodeEls) {
          const nid = el.dataset.node;
          el.classList.toggle('is-active', nid === activeId);
          el.classList.toggle('is-neighbor', Boolean(nSet && nid !== activeId && nSet.has(nid)));
          el.classList.toggle('is-dim', Boolean(nSet && !nSet.has(nid)));
        }
        for (const el of edgeEls) {
          const eid = el.dataset.edge;
          el.classList.toggle('is-hi', Boolean(eSet && eSet.has(eid)));
          el.classList.toggle('is-dim', Boolean(eSet && !eSet.has(eid)));
        }
        renderDetail(activeId);
      }

      document.addEventListener('atlas:concept-filter', e => {
        const { tokens = [], status = 'all' } = e.detail || {};
        const visibleIds = new Set();
        for (const el of nodeEls) {
          const nid = el.dataset.node;
          const n = mapData.nodes[nid];
          if (!n) continue;
          const textOk = tokens.every(tk => n.searchText.includes(tk));
          const statusOk = n.kind === 'thread' || status === 'all' || (status === 'shown' ? n.shown : !n.shown);
          const ok = textOk && statusOk;
          el.classList.toggle('is-hidden', !ok);
          if (ok) visibleIds.add(nid);
        }
        for (const el of edgeEls) {
          const ok = visibleIds.has(el.dataset.from) && visibleIds.has(el.dataset.to);
          el.classList.toggle('is-hidden', !ok);
        }
      });

      document.addEventListener('click', async e => {
        const vBtn = e.target.closest('[data-concept-view]');
        if (vBtn) { setView(vBtn.dataset.conceptView); return; }

        const nEl = e.target.closest('#concept-map .cm-node');
        if (nEl) { focusNode(nEl.dataset.node); return; }

        const clearBtn = e.target.closest('[data-cm-clear]');
        if (clearBtn) { focusNode(null); return; }

        const jumpBtn = e.target.closest('[data-cm-jump]');
        if (jumpBtn) {
          const targetId = jumpBtn.dataset.cmJump;
          setView('list');
          const rowEl = targetId.startsWith('thread:')
            ? document.getElementById('thread-' + targetId.slice(7))
            : (document.querySelector('#main section.group:not(.thread) li[id="' + targetId + '"]') || document.getElementById(targetId));
          if (rowEl) {
            rowEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }
          return;
        }

        const btn = e.target.closest('[data-concept-remix]');
        if (!btn) return;
        const name = btn.dataset.conceptName || btn.dataset.conceptRemix;
        const txt = 'Build a new @saxster/atlas interactive figure teaching "' + name + '". First run \`npx atlas boot explorer\` and prove the pure model in model.js + checks.mjs.';
        try { await navigator.clipboard?.writeText(txt); } catch {}
        const st = document.getElementById('concept-copy-status');
        if (st) { st.textContent = 'Copied prompt for ' + name; setTimeout(() => { st.textContent = ''; }, 2000); }
      });

      document.addEventListener('keydown', e => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        const nEl = e.target.closest?.('#concept-map .cm-node');
        if (!nEl) return;
        e.preventDefault();
        focusNode(nEl.dataset.node);
      });
    })();
  </script>
</body>
</html>
`;

const out = path.join(ROOT, 'concepts', 'index.html');
const same = fs.existsSync(out) && fs.readFileSync(out, 'utf8') === html;
if (CHECK) {
  console.log(same ? 'PASS' : 'FAIL', `concepts/index.html ${same ? 'is current' : 'is stale: run node concepts/build.mjs'}`);
  console.log('PASS', `${total} concepts in ${THREADS.length} threads, ${shown} shown, every link resolves; ${XREFS.length} xrefs resolve`);
  process.exit(same ? 0 : 1);
}
fs.writeFileSync(out, html);
console.log(`wrote concepts/index.html: ${total} concepts (${shown} shown, ${[...inThread].length} in threads), ${XREFS.length} xrefs checked`);
