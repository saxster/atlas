// The book: scroll turns the pages and moves the camera; hover lights a thing; click breaks
// it down. A chapter supplies its pages, breakdowns, world and clock; this does the rest. The figure itself is the
// stage (stage.js); the book is everything around it: pages, the leaf turning, practice, the top bar, Play.
// From kym_physics' port (source/spread/): a Pause button, every page's parts as buttons so a breakdown opens from
// the keyboard, focus back where it was after Esc, Still mode, and calm: nothing moves until the reader asks.
import { createStage, bindPlaybackLifecycle, smooth, ease, clamp01, mountShareButton, sharedAnchorDelta } from './stage.js';
import { bindProse, foilCard } from './prose.js';
import { mountSoundToggle, playBoop, playClick } from './sound.js';
import { renderComicStripHTML } from './comic.js';
import { statusOrb } from './diegetic.js';
import { mountStageOverlay, decodeReviewPins } from './review.js';
import { mountPresentMode } from './present.js';

const $ = id => document.getElementById(id);
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

// chapter: { no, subject, PAGES, PLATES, buildWorld(E), lookKeys, state(clock, reduced), readout(state),
//            forceLook?(selected, look), onFrame?(state, sheetEls), clock0? }
// subject: the subject's manifest (<subject>/subject.js): { links: [{ label, href, cls }], source, calm?, xrefs? }
//   xrefs: [[subject/dir/page, label, subject/dir/page, label, note]], shown on both pages as a "Compare" note
// calm (chapter or subject): the figure is still until the reader scrolls, taps, presses a key or presses Play.
// still?(): true when the reader's own settings ask for no motion (a book's Still mode); counts as reduced motion.
// tourDwell?: seconds each page holds in the ?render tour (default 4); a page may set its own dwell.
// molecule?: a page's measured structure (XYZ text, or () => XYZ): a button opens it in 3Dmol over the figure
// (adapters/molecule.js, loaded only when asked). narrowZoom?: camera distance factor on phones. A page may list parts: ['ball', 'vArrow'], the things on it that
// open a breakdown; without a list, the page's lit thing is its part.
export function startBook(chapter) {
  const touch = matchMedia('(pointer: coarse)').matches;
  const CLOSE_HINT = touch ? 'Tap empty space to close' : 'Click empty space or press Esc to close';
  const DEFAULT_HINT = touch ? 'Drag to turn · tap a part' : 'Drag to turn · shift-drag to pan · click to break it down';
  // this chapter as cross-references name it, subject and directory: physics/kinematics (pages are #3 after it)
  const DIR = location.pathname.split('/').filter(s => s && s !== 'index.html').slice(-2).join('/');
  const { PAGES, PLATES } = chapter;
  const N = PAGES.length;
  // the ?render tour: each page holds for its dwell, then the next turns in over TURN seconds
  const TURN = 1.4, dwell = i => PAGES[i].dwell ?? chapter.tourDwell ?? 4;
  const TOUR = PAGES.map((_, i) => dwell(i) + (i < N - 1 ? TURN : 0)), DURATION = TOUR.reduce((a, b) => a + b, 0);
  function tourAt(t) {                           // page position s at tour time t
    let i = 0;
    for (; i < N - 1 && t >= TOUR[i]; i++) t -= TOUR[i];
    return i + (t <= dwell(i) ? 0 : ease((t - dwell(i)) / TURN));
  }
  const Q = new URLSearchParams(location.search);
  // ?embed&page=i: only the figure, held on page i (an iframe or a book's widget). Calm unless &auto.
  // ?render: no clock of its own; window.seek(t) draws the page tour at time t, so any frame can be drawn in any order
  const EMBED = Q.has('embed'), RENDER = Q.has('render');
  let S = null, playB = null, raf = 0, frameReady = false, last = 0, last0 = 0;
  const offs = [];
  const listen = (tgt, ev, fn, opt) => { tgt.addEventListener(ev, fn, opt); offs.push(() => tgt.removeEventListener(ev, fn, opt)); };
  const life = RENDER ? { reduced: false, hidden: false, visible: true, active: true, destroy() {} } : bindPlaybackLifecycle({
    targetEl: EMBED ? $('gl') : null,
    getReducedExtra: () => !!chapter.still?.(),
    onChange(st) {
      S?.setReduced?.(st.reduced);
      if (playB) playB.hidden = st.reduced;
      if (!frameReady) return;
      const shouldDraw = !st.hidden && st.visible;
      if (!shouldDraw && raf) { cancelAnimationFrame(raf); raf = 0; }
      if (shouldDraw && !raf) {
        last = performance.now(); last0 = last;
        raf = requestAnimationFrame(frame);
      }
    },
  });
  const params = { ...(chapter.params || {}) };
  for (const k of Object.keys(params)) if (Q.has(k)) params[k] = Number.isNaN(+Q.get(k)) ? Q.get(k) : +Q.get(k);
  const calm = !RENDER && (chapter.calm ?? chapter.subject?.calm ?? (Q.has('calm') || (EMBED && !Q.has('auto'))));
  if (EMBED) document.documentElement.classList.add('embed');
  if (RENDER) document.documentElement.classList.add('render');
  const narrowQ = matchMedia('(max-width: 900px), (max-height: 520px)'), narrow = () => narrowQ.matches;
  // one page of scroll; held steady while a phone's toolbar slides in and out (only a width change resizes it)
  let pageH = innerHeight, lastW = innerWidth;
  // one block per page, so touch scrolling can snap to whole pages (book.css)
  $('space').innerHTML = '<div></div>'.repeat(N);
  const sizeSpace = () => { for (const d of $('space').children) d.style.height = `${pageH}px`; };
  listen(window, 'resize', () => { if (innerWidth !== lastW || !touch) { lastW = innerWidth; pageH = innerHeight; sizeSpace(); } });

  // ---------- pages ----------
  sizeSpace();
  let PRACTICE = {}, lastState = null;
  // practice questions live beside the chapter (practice.js: { pageIndex: [question, ...] }); a chapter may have none
  import(new URL('practice.js', location.href).href).then(m => { PRACTICE = m.PRACTICE || {}; shown = leafFor = -1; }, () => {});
  const numHtml = q => q.numeric ? `<div class="numrow"><input type="number" step="any" inputmode="decimal" enterkeyhint="done" class="numin" placeholder="${esc(q.numeric.placeholder || 'Type a number…')}" aria-label="Numeric answer">${q.numeric.unit ? `<span class="numunit">${q.numeric.unit}</span>` : ''}<button type="button" class="numcheck">Check</button><span class="numstatus" aria-live="polite"></span></div>` : '';
  const targetHtml = q => q.target ? `<div class="targetrow"><button type="button" class="targetcheck">${q.target.label || 'Check figure position'}</button><span class="targetstatus" aria-live="polite">${q.target.hint || 'Drag the point in the 3D figure, then check'}</span></div>` : '';
  const pickHtml = q => q.pickPart ? `<div class="targetrow"><button type="button" class="targetcheck pickbtn">${q.pickPart.label || 'Locate on the figure'}</button><span class="targetstatus pickstatus" aria-live="polite">${q.pickPart.hint || 'Click to arm, then tap the matching part in 3D'}</span></div>` : '';
  const practiceHtml = i => {
    const qs = PRACTICE[i] || [];
    if (!qs.length) return '';
    const holes = qs.map((_, n) => `<i class="p-hole" data-hole="${n}" aria-hidden="true"></i>`).join('');
    return `<section class="practice"><div class="practice-head"><div class="kicker">Practice</div><span class="practice-stamps" title="Punch card progress">${holes}</span></div>${qs.map((q, n) => `<div class="q" data-q="${n}">
      <p class="qtext"><span class="qn">${n + 1}</span>${q.q}</p>
      ${targetHtml(q)}${pickHtml(q)}${numHtml(q)}${q.choices ? `<ol class="choices">${q.choices.map((c, k) => `<li><button type="button" data-c="${k}"><span class="letter">${'ABCDE'[k]}</span><span>${c}</span></button></li>`).join('')}</ol>`
        : (!q.numeric && !q.target && !q.pickPart ? '<button type="button" class="reveal">Show the solution</button>' : '')}
      <div class="why" hidden>${q.why || q.solution}</div></div>`).join('')}</section>`;
  };
  const xrefHtml = i => {
    const here = `${DIR}/${i}`, links = (chapter.subject?.xrefs || []).flatMap(([a, al, b, bl, note]) => a === here ? [[b, bl, note]] : b === here ? [[a, al, note]] : []);
    if (!links.length) return '';
    return `<aside class="xref"><div class="kicker">Compare</div>${links.map(([to, label, note]) => {
      const d = to.slice(0, to.lastIndexOf('/')), k = to.slice(to.lastIndexOf('/') + 1);
      const subj = d.split('/')[0], other = subj !== DIR.split('/')[0] ? `${subj[0].toUpperCase()}${subj.slice(1)} · ` : '';   // another subject says so
      return `<p><a href="${d === DIR ? '' : `../../${d}/`}#${k}">${other}${label} →</a> ${note}</p>`; }).join('')}</aside>`;
  };
  // the parts of this page's figure, as buttons: the keyboard's way into a breakdown
  const partsOf = i => [...new Set((PAGES[i]?.parts || (PAGES[i]?.lit ? [PAGES[i].lit] : [])).filter(k => PLATES[k] && E.ASM[k]))];
  const partsHtml = i => {
    const ks = partsOf(i);
    if (!ks.length) return '';
    return `<div class="kicker parts-k">Take the figure apart</div><ul class="parts">${ks.map(k => { const u = E.ASM[k].userData;
      return `<li><button type="button" data-part="${k}">${PLATES[k].title || u.title || k}<span>${PLATES[k].sub || u.sub || ''}</span></button></li>`; }).join('')}</ul>`;
  };
  // a page with a measured structure or 3D specimen offers it beside the drawn model
  const moleculeHtml = i => PAGES[i].molecule ? `<button type="button" class="molbtn" data-molecule="${i}">See the real molecule <span>measured bond lengths and angles, in 3D</span></button>` : '';
  const specimenHtml = i => {
    const sp = PAGES[i].specimen;
    if (!sp) return '';
    const label = sp.label || 'See the real specimen';
    const sub = sp.sub || 'inspected 3D mesh, drag to turn';
    return `<button type="button" class="molbtn specbtn" data-specimen="${i}">${label} <span>${sub}</span></button>`;
  };
  let mol = null;
  async function openOverlayPanel(from, { kicker, cls = '', loadingText, errorText, mount }) {
    closeMolecule();
    const panel = document.createElement('div');
    panel.className = `molpanel ${cls}`.trim();
    panel.innerHTML = `<div class="molhead"><span class="kicker">${kicker}</span><button type="button" class="close">Close</button></div><div class="molview"><div class="molnote">${statusOrb('orbit', { label: loadingText, pill: true })}</div></div>`;
    $('gl').parentElement.appendChild(panel);
    panel.querySelector('.close').onclick = () => closeMolecule(true);
    panel.querySelector('.close').focus();
    const mine = mol = { panel, from };   // closed (or replaced) while loading: what loads is dropped
    try {
      const el = panel.querySelector('.molview');
      const { view, footer } = await mount(el, getComputedStyle(panel).backgroundColor);
      if (mol !== mine) return view.destroy();
      mine.view = view;
      panel.insertAdjacentHTML('beforeend', `<p class="molsrc">${footer}</p>`);
    } catch (e) {
      if (mol === mine) panel.querySelector('.molview').innerHTML = `<p class="molnote">${errorText}</p>`;
    }
  }
  async function openMolecule(i, from) {
    const xyz = typeof PAGES[i].molecule === 'function' ? PAGES[i].molecule() : PAGES[i].molecule;
    return openOverlayPanel(from, {
      kicker: 'The real molecule',
      loadingText: 'Loading the molecule viewer…',
      errorText: 'The molecule viewer needs the internet, and it could not be reached. The drawn model shows the same angles.',
      async mount(el, background) {
        const { showMolecule } = await import('../adapters/molecule.js');
        el.innerHTML = '';
        const view = await showMolecule(el, xyz, { background });
        return { view, footer: `Drag to turn · ${view.source || ''}` };
      },
    });
  }
  async function openSpecimen(i, from) {
    const spec = PAGES[i].specimen;
    return openOverlayPanel(from, {
      kicker: spec?.kicker || 'The real specimen',
      cls: 'specpanel',
      loadingText: 'Loading the 3D specimen…',
      errorText: 'The 3D specimen could not be loaded. The drawn figure shows the same structure.',
      async mount(el, background) {
        const { showSpecimen } = await import('../adapters/specimen.js');
        el.innerHTML = '';
        const view = await showSpecimen(el, spec, { background });
        const badge = view.audit?.pass ? `${view.audit.tris.toLocaleString()} tris · audit pass` : `${view.audit?.errors?.[0] || 'mesh warning'}`;
        return { view, footer: `Drag to turn · ${view.source ? `${view.source} · ` : ''}${badge}` };
      },
    });
  }
  function closeMolecule(restoreFocus = false) {
    if (!mol) return;
    const back = mol.from;
    mol.view?.destroy();
    mol.panel.remove();
    mol = null;
    if (restoreFocus) back?.focus();
  }
  // small screens: the page ends with a way on to the next (book.css shows it there)
  const turnHtml = i => i < N - 1 ? `<button type="button" class="turn" data-turn="${i + 1}"><span class="kicker">Next page</span>${PAGES[i + 1].title} →</button>` : '';
  const prologueHtml = i => (i === 0 && chapter.PROLOGUE_STRIP) ? renderComicStripHTML(chapter.PROLOGUE_STRIP) : '';
  const openerHtml = i => PAGES[i].openerStrip ? renderComicStripHTML(PAGES[i].openerStrip) : '';
  const closerHtml = i => PAGES[i].closerStrip ? renderComicStripHTML(PAGES[i].closerStrip) : '';
  const foilHtml = i => PAGES[i].foil ? foilCard(PAGES[i].foil, { currentDir: DIR }) : '';
  const sheetHtml = i => { const p = PAGES[i]; return `${prologueHtml(i)}<div class="kicker">${p.kicker ?? p.fig ?? ''}</div><h1>${p.title ?? p.tab ?? ''}</h1>${openerHtml(i)}<div class="sub">${p.sub ?? p.alt ?? ''}</div>${moleculeHtml(i)}${specimenHtml(i)}${p.body ?? ''}${partsHtml(i)}${foilHtml(i)}${xrefHtml(i)}${practiceHtml(i)}${closerHtml(i)}${turnHtml(i)}`; };
  // answering: click a choice, check a numeric answer, or check a dragged 3D target position
  const markRight = (q, item) => {
    q.classList.add('done');
    const hole = q.closest('.practice')?.querySelector(`.p-hole[data-hole="${q.dataset.q}"]`);
    if (hole) hole.classList.add('stamped');
    q.querySelectorAll('[data-c]').forEach(c => { c.disabled = true; c.classList.toggle('right', +c.dataset.c === item.answer); });
    q.querySelector('.why').hidden = false;
  };
  const checkNumeric = (q, item) => {
    const inp = q.querySelector('.numin'), st = q.querySelector('.numstatus');
    if (!inp || !item.numeric) return;
    const val = parseFloat(inp.value.replace('−', '-'));
    if (Number.isNaN(val)) { if (st) st.textContent = 'Enter a number'; return; }
    const ok = Math.abs(val - item.numeric.answer) <= (item.numeric.tol ?? 0.02);
    inp.classList.toggle('right', ok); inp.classList.toggle('wrong', !ok);
    if (st) { st.textContent = ok ? `✓ ${item.numeric.answer}` : 'Try again'; st.className = `numstatus ${ok ? 'right' : 'wrong'}`; }
    if (ok) { inp.disabled = true; markRight(q, item); }
  };
  const checkTarget = (q, item) => {
    const b = q.querySelector('.targetcheck'), st = q.querySelector('.targetstatus');
    if (!b || !item.target) return;
    const ok = !!item.target.check(lastState, S.W, E);
    b.classList.toggle('right', ok); b.classList.toggle('wrong', !ok);
    if (st) { st.textContent = ok ? '✓ Target matched in figure!' : (item.target.tryAgain || 'Drag the handle in the figure closer to the target and check again.'); st.className = `targetstatus ${ok ? 'right' : 'wrong'}`; }
    if (ok) markRight(q, item);
  };
  let armedPick = null;
  function disarmPick() {
    if (!armedPick) return;
    armedPick = null;
    if (typeof S !== 'undefined' && S) { S.pickIntercept = null; S.litOverride = null; }
    $('sheet')?.querySelectorAll('.parts button').forEach(btn => { btn.style.visibility = ''; });
  }
  const armPickPart = (q, item) => {
    const b = q.querySelector('.pickbtn'), st = q.querySelector('.pickstatus');
    if (!b || !item.pickPart || q.classList.contains('done')) return;
    disarmPick();
    armedPick = { q, item };
    if (st) { st.textContent = 'Now click the part directly on the 3D figure →'; st.className = 'targetstatus pickstatus'; }
    // Temporarily hide part-breakdown labels on the left page so they don't give away the answer
    $('sheet')?.querySelectorAll('.parts button').forEach(btn => { btn.style.visibility = 'hidden'; });
    S.pickIntercept = clickedKey => {
      if (!clickedKey) return;
      const rightKey = typeof item.pickPart === 'string' ? item.pickPart : item.pickPart.asm;
      const ok = clickedKey === rightKey;
      disarmPick();
      b.classList.toggle('right', ok); b.classList.toggle('wrong', !ok);
      if (ok) {
        if (st) { st.textContent = `✓ Found ${E.ASM[rightKey]?.userData?.title || rightKey}!`; st.className = 'targetstatus pickstatus right'; }
        S.litOverride = rightKey;
        setTimeout(() => { if (S.litOverride === rightKey) S.litOverride = null; }, 1600);
        markRight(q, item);
      } else {
        // Dual highlight: show both the clicked assembly and the true target simultaneously (inspired by anatomy)
        const clickedName = E.ASM[clickedKey]?.userData?.title || clickedKey;
        const rightName = E.ASM[rightKey]?.userData?.title || rightKey;
        if (st) { st.textContent = `That was ${clickedName} — look where ${rightName} is lit`; st.className = 'targetstatus pickstatus wrong'; }
        S.litOverride = [clickedKey, rightKey];
        setTimeout(() => { S.litOverride = null; }, 1800);
      }
    };
  };
  $('sheet').addEventListener('click', e => {
    const b = e.target.closest('button'), q = b && b.closest('.q');
    if (b?.dataset.turn) return goto(+b.dataset.turn);
    if (b?.dataset.part && !b.classList.contains('byrne-chip')) { begin(); return select(b.dataset.part, b); }
    if (b?.dataset.molecule) return openMolecule(+b.dataset.molecule, b);
    if (b?.dataset.specimen) return openSpecimen(+b.dataset.specimen, b);
    if (!q) return;
    const item = PRACTICE[shown][+q.dataset.q];
    if (b.classList.contains('numcheck')) return checkNumeric(q, item);
    if (b.classList.contains('pickbtn')) return armPickPart(q, item);
    if (b.classList.contains('targetcheck')) return checkTarget(q, item);
    if (b.dataset.c !== undefined) {
      if (q.classList.contains('done')) return;
      markRight(q, item);
      if (+b.dataset.c !== item.answer) b.classList.add('wrong');
    } else if (b.classList.contains('reveal')) { b.hidden = true; q.querySelector('.why').hidden = false; }
  });
  $('sheet').addEventListener('keydown', e => {
    if (e.key === 'Enter' && e.target.classList?.contains('numin')) {
      e.preventDefault();
      const q = e.target.closest('.q');
      if (q) checkNumeric(q, PRACTICE[shown][+q.dataset.q]);
    }
  });
  let shown = -1, leafFor = -1, lastHandoff = null;
  // the leaf's back is the next left page: the same folio at its foot
  $('leaf')?.setAttribute('aria-hidden', 'true');
  const leafFolio = $('folio').parentNode.cloneNode(true); leafFolio.lastElementChild.removeAttribute('id');
  document.querySelector('.leaf-back').append(leafFolio);
  function showPage(i) {
    if (i === shown) return;
    const prevShown = shown;
    shown = i;
    disarmPick();
    closeMolecule();
    $('sheet').innerHTML = sheetHtml(i);
    const prevParts = prevShown >= 0 ? partsOf(prevShown) : [];
    const currParts = partsOf(i);
    lastHandoff = sharedAnchorDelta(prevParts, currParts);
    if ($('sheet')) {
      $('sheet').dataset.anchorStatus = lastHandoff.status;
      $('sheet').dataset.sharedAnchor = lastHandoff.anchor || '';
      if (lastHandoff.stay.length) {
        const staySet = new Set(lastHandoff.stay);
        $('sheet').querySelectorAll('.parts button[data-part]').forEach(btn => {
          if (staySet.has(btn.dataset.part)) {
            btn.classList.add('shared-anchor');
            btn.dataset.handoff = 'stay';
          }
        });
      }
    }
    $('left').scrollTop = 0;
    $('pagenum').textContent = `${i + 1} / ${N}`;
    $('left')?.style.setProperty('--left-stack', (N > 1 ? i / (N - 1) : 0).toFixed(3));
    $('right')?.style.setProperty('--right-stack', (N > 1 ? 1 - i / (N - 1) : 0).toFixed(3));
    // the address names the page, so it can be bookmarked or linked: kinematics/#3
    history.replaceState(null, '', i ? `#${i}` : location.pathname);
    $('folio').textContent = i + 1;
    $('figno').textContent = `Fig. ${chapter.no}${i ? '.' + i : ''}`;
    $('figtitle').textContent = PAGES[i].fig;
    if (partsOf(i).length) $('gl').setAttribute('aria-label', `Figure ${chapter.no}${i ? '.' + i : ''}: ${PAGES[i].fig}. ${PAGES[i].alt || ''} The buttons under the text take it apart.`);
    [...$('dots').children].forEach((b, k) => {
      b.setAttribute('aria-current', k === i);
      if (k < i) b.dataset.passed = 'true';
      else delete b.dataset.passed;
    });
    const jumpSel = document.querySelector('.pager select.page-jump');
    if (jumpSel) jumpSel.value = String(i);
    overlay?.refreshPins();
    presentCtl?.sync();
  }
  const goto = (i, now) => (now || begin(), scrollTo({ top: Math.max(0, Math.min(N - 1, i)) * pageH, behavior: life.reduced || now ? 'auto' : 'smooth' }));
  const fromHash = () => { const m = /^#(\d+)$/.exec(location.hash); return m && +m[1] < N ? +m[1] : null; };
  history.scrollRestoration = 'manual';
  listen(window, 'hashchange', () => { const k = fromHash(); if (k !== null) goto(k); });
  // a compact pager for small screens, where a row of dots would not fit
  const { links: barLinks = [], source } = chapter.subject || {};
  $('dots').insertAdjacentHTML('afterend', `<span class="pager"><button type="button" aria-label="Previous page">‹</button><span class="pager-jump-wrap"><span id="pagenum"></span>${!EMBED && !RENDER ? '<select class="page-jump" aria-label="Jump to page"></select>' : ''}</span><button type="button" aria-label="Next page">›</button></span>`
    + '<button type="button" class="playbtn" id="play" aria-pressed="false">Play</button>'
    + barLinks.map(l => `<a class="${l.cls || ''}" href="${l.href}">${l.label}</a>`).join('')
    + (source ? `<a class="gh" href="${source}" aria-label="Source on GitHub"><svg viewBox="0 0 16 16" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"/></svg></a>` : ''));
  const jumpSel = document.querySelector('.pager select.page-jump');
  if (jumpSel) {
    PAGES.forEach((p, idx) => {
      const opt = document.createElement('option');
      opt.value = String(idx);
      opt.textContent = `${idx + 1} / ${N} · ${p.title}`;
      jumpSel.appendChild(opt);
    });
    jumpSel.addEventListener('change', () => goto(+jumpSel.value));
  }
  // Play / Pause. Calm chapters start still: the reader's scrolling, a key, a tap or Play starts them; a deep link doesn't
  let started = !calm, userPaused = false;
  playB = $('play');
  if (playB) playB.hidden = life.reduced;
  if (EMBED && playB) { playB.classList.add('playbtn-embed'); $('gl').parentElement.appendChild(playB); }   // no top bar in an embed
  const syncPlay = () => {
    if (!playB) return;
    const on = started && !userPaused, word = on ? 'Pause' : 'Play';
    playB.innerHTML = `<span class="word">${word}</span><span class="icon" aria-hidden="true">${on ? '❚❚' : '▶'}</span>`;
    playB.setAttribute('aria-label', word); playB.setAttribute('aria-pressed', String(on));
  };
  function begin() { if (!started) { started = true; syncPlay(); } }
  if (playB) playB.onclick = () => { if (!started) { started = true; userPaused = false; } else userPaused = !userPaused; syncPlay(); };
  syncPlay();
  for (const ev of ['wheel', 'touchmove']) listen(window, ev, begin, { passive: true });
  const [prevB, nextB] = document.querySelectorAll('.pager button');
  prevB.onclick = () => goto(Math.round(scrollY / pageH) - 1); nextB.onclick = () => goto(Math.round(scrollY / pageH) + 1);
  PAGES.forEach((p, i) => {
    const b = document.createElement('button');
    b.setAttribute('aria-label', `Page ${i + 1}: ${p.title}`);
    const tip = document.createElement('span');
    tip.className = 'dot-tip';
    tip.setAttribute('aria-hidden', 'true');
    tip.textContent = p.title;
    b.appendChild(tip);
    b.onclick = () => goto(i);
    $('dots').appendChild(b);
  });

  // ---------- scene ----------
  const stageChapter = { ...chapter, state: (c, r) => chapter.state(c, r, params) };
  S = createStage($('gl'), $('labels'), stageChapter, { reduced: life.reduced, touch, dprCap: touch ? 1.5 : 2 });
  const E = S.E;
  let soundCtl = null;
  if (!EMBED && chapter.sonify) {
    soundCtl = mountSoundToggle(playB || document.querySelector('.pager'), { label: 'Sound' });
  }
  const prose = bindProse($('sheet'), {
    getStage: () => S,
    getParams: () => params,
    setParam: (k, v) => { params[k] = v; begin(); },
    formatters: chapter.proseFormat || chapter.formatters || {},
    onPartSelect: (k, fromEl) => { if (PLATES?.[k]) { begin(); select(k, fromEl); } },
    onSound: (kind, dir) => { if (soundCtl?.on && soundCtl.ctx) (kind === 'scrub' ? playClick : playBoop)(soundCtl.ctx, { dir, streak: 1 }); },
  });

  // ---------- hover / click: the stage reports, the book shows ----------
  let returnFocus = null, pendingFrom = null, selectScroll = 0;
  S.hooks.onPointerDown = () => begin();
  S.hooks.onHover = k => {
    prose.highlightPart(k);
    if (armedPick) { $('hint').textContent = k ? 'Tap to submit this part as your answer' : 'Tap the matching part on the 3D figure'; return; }
    $('hint').textContent = k ? `${E.ASM[k].userData.title} — click to break it down` : S.selected ? CLOSE_HINT : DEFAULT_HINT;
  };
  S.hooks.onSelect = k => {
    returnFocus = pendingFrom; pendingFrom = null;
    selectScroll = scrollY;
    const plate = $('plate');
    if (!k) { plate.hidden = true; $('hint').textContent = DEFAULT_HINT; return; }
    const u = E.ASM[k].userData;
    plate.innerHTML = `
      <button class="close" type="button">${touch ? 'Close' : 'Close · Esc'}</button>
      <div class="kicker">Breakdown</div>
      <h1>${u.title}</h1>
      <div class="sub">${u.sub}</div>
      <p>${PLATES[k].text}</p>
      <table class="data" id="facts" aria-live="off"></table>`;
    plate.hidden = false;
    plate.querySelector('.close').onclick = () => { const back = returnFocus; select(null); back?.focus(); };
    if (returnFocus) plate.querySelector('.close').focus();
    $('hint').textContent = CLOSE_HINT;
  };
  // from: the button that asked (a part button), so focus can go back to it when the breakdown closes
  function select(k, from) { pendingFrom = from || null; S.select(k); }
  listen(window, 'keydown', e => {
    if (e.key === 'Escape' && mol) { closeMolecule(true); return; }
    if (e.key === 'Escape' && S.selected) { const back = returnFocus; select(null); back?.focus(); }
    if (['ArrowRight', 'ArrowLeft', 'PageDown', 'PageUp', ' '].includes(e.key)) begin();
    if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); goto(Math.round(scrollY / pageH) + 1); }
    if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); goto(Math.round(scrollY / pageH) - 1); }
  });

  // a small badge says when motion is stopped (pointing at something, or a breakdown open)
  const paused = document.createElement('div');
  paused.className = 'paused'; paused.setAttribute('aria-hidden', 'true');
  paused.innerHTML = '<span class="bars"></span>paused';
  $('gl').parentElement.appendChild(paused);

  // ---------- frame ----------
  // resolution follows the device: if frames run slow for two seconds running, draw fewer pixels
  // ponytail: only ever steps down (to 1 px per CSS px); stepping back up would need hysteresis
  last0 = performance.now();
  let slow = 0, win = [], dprCap = touch ? 1.5 : 2;
  function adapt(ms) {
    win.push(ms);
    if (win.length < 120) return;
    const hitch = Math.max(...win) > 250, avg = win.reduce((a, b) => a + b) / win.length;
    win = [];
    if (hitch) return;
    slow = avg > 1000 / 45 ? slow + 1 : 0;
    if (slow >= 2 && dprCap > 1) { dprCap = Math.max(1, dprCap - 0.25); E.setDprCap(dprCap); slow = 0; }
  }
  last = performance.now();
  const EMBED_PAGE = Math.min(Math.max(+Q.get('page') || 0, 0), N - 1);
  let tourT = 0, lastDwell = '', lastShade = '';
  function frame(now) {
    raf = 0;
    const dt = RENDER ? 1 / 60 : Math.min(Math.max((now - last) / 1000, 0), 1 / 20); last = now;   // a frame stamp can predate setup
    const s = RENDER ? tourAt(tourT) : EMBED ? EMBED_PAGE : Math.min(Math.max(scrollY / pageH, 0), N - 1);
    const i = Math.min(Math.floor(s), N - 1), f = s - i, j = Math.min(i + 1, N - 1);
    if (S.selected && Math.abs(scrollY - selectScroll) > pageH * 0.25) select(null);
    if (!RENDER) adapt(now - last0);
    last0 = now;

    // text: the leaf turns over the second half of each page's scroll
    const flip = narrow() || i === j ? 0 : smooth(0.5, 1, f);
    showPage(flip > 0.999 ? j : (narrow() ? Math.round(s) : i));
    const leaf = $('leaf');
    if (flip > 0.001 && flip < 0.999) {
      if (leafFor !== j) {
        leafFor = j;
        $('leafsheet').innerHTML = sheetHtml(j);
        // Preserve & namespace SVG-internal IDs (<filter>, <pattern>, <clipPath>, <title>, <desc>) so filtered/clipped SVGs
        // remain visible during the 1.4s leaf turn without colliding with #sheet IDs.
        $('leafsheet').querySelectorAll('svg').forEach(svg => {
          const map = new Map();
          svg.querySelectorAll('[id]').forEach(el => {
            const oldId = el.getAttribute('id');
            const newId = `leaf-${oldId}`;
            map.set(oldId, newId);
            el.setAttribute('id', newId);
          });
          if (map.size) {
            for (const el of [svg, ...svg.querySelectorAll('*')]) {
              for (const attr of ['filter', 'clip-path', 'fill', 'stroke', 'mask']) {
                const v = el.getAttribute(attr);
                if (v && v.includes('url(#')) {
                  el.setAttribute(attr, v.replace(/url\(#([^)]+)\)/g, (m, k) => (map.has(k) ? `url(#${map.get(k)})` : m)));
                }
              }
              for (const hrefAttr of ['href', 'xlink:href']) {
                const hv = el.getAttribute(hrefAttr);
                if (hv && hv.startsWith('#') && map.has(hv.slice(1))) {
                  el.setAttribute(hrefAttr, `#${map.get(hv.slice(1))}`);
                }
              }
              for (const idrefAttr of ['aria-labelledby', 'aria-describedby']) {
                const aria = el.getAttribute(idrefAttr);
                if (aria) {
                  el.setAttribute(idrefAttr, aria.split(/\s+/).map(k => map.get(k) || k).join(' '));
                }
              }
            }
          }
        });
        $('leafsheet').querySelectorAll('[id]:not(svg [id])').forEach(e => e.removeAttribute('id'));
        $('leafsheet').querySelectorAll('[aria-labelledby]:not(svg):not(svg *), [aria-describedby]:not(svg):not(svg *)').forEach(e => { e.removeAttribute('aria-labelledby'); e.removeAttribute('aria-describedby'); });
        $('leafnext').textContent = PAGES[j].fig;
        leafFolio.lastElementChild.textContent = j + 1;
      }
      leaf.style.visibility = 'visible';
      leaf.style.transform = `rotateY(${-180 * flip}deg)`;
      leaf.querySelector('.leaf-front').style.opacity = 0.25 + 0.6 * smooth(0.15, 0.5, flip);
      const shadeStr = Math.sin(flip * Math.PI).toFixed(3);
      if (shadeStr !== lastShade) { lastShade = shadeStr; leaf.style.setProperty('--shade-u', shadeStr); }
    } else leaf.style.visibility = 'hidden';
    $('cue').style.opacity = s < 0.05 ? 1 : 0;
    const dwellStr = clamp01(f / 0.5).toFixed(3);
    if (dwellStr !== lastDwell) { lastDwell = dwellStr; $('folio')?.parentElement?.style?.setProperty('--dwell', dwellStr); }

    // the figure: camera, time, world, labels (stage.js); time pauses while something is pointed at or open
    const state = S.step({ now, dt, s, litPage: shown, running: started && !userPaused, narrow: narrow(), narrowZoom: chapter.narrowZoom ?? 1,
      clockAt: RENDER ? (chapter.clock0 || 0) + tourT : undefined });
    lastState = state;
    paused.classList.toggle('on', !life.reduced && started && !userPaused && !!(S.selected || S.hovered));

    const rawReadout = chapter.readout(state, PAGES[shown], shown) || '';
    const firstSeg = rawReadout.replace(/<[^>]+>/g, '').split('·')[0].trim();
    $('readout').textContent = firstSeg.length > 30 ? firstSeg.slice(0, 29).trimEnd() + '…' : firstSeg;
    prose.sync(state, params);
    if (soundCtl?.on && soundCtl.ctx && chapter.sonify) {
      try { chapter.sonify(soundCtl.ctx, state, shown, params); } catch {}
    }
    if (chapter.onFrame) chapter.onFrame(state, [$('sheet'), $('leafsheet')]);
    if (S.selected && $('facts')) $('facts').innerHTML = PLATES[S.selected].facts(state).map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join('');
    if (!RENDER && !life.hidden && life.visible) raf = requestAnimationFrame(frame);
  }
  S.relight();
  if (Q.has('t') && !RENDER) {
    const qt = Number(Q.get('t'));
    if (Number.isFinite(qt) && qt >= 0) S.clock = qt;
  }
  { const k = fromHash(); if (k !== null) goto(k, true); }
  const shareUrl = () => {
    const u = new URL(location.href);
    u.searchParams.set('t', S.clock.toFixed(2));
    u.hash = shown ? `#${shown}` : '';
    return u.toString();
  };
  if (!EMBED) mountShareButton(playB || document.querySelector('.pager'), shareUrl, 'playbtn sharebtn');
  let overlay = null;
  let presentCtl = null;
  if (!RENDER && !EMBED && (Q.has('inspect') || Q.has('review') || Q.has('reviewData'))) {
    overlay = mountStageOverlay(() => S, $('gl').parentElement, {
      figureId: DIR,
      getPage: () => Math.max(0, shown),
      getTotalPages: () => N,
      getClock: () => S?.clock || 0,
      getModelState: () => lastState,
      initialMode: Q.has('inspect') ? 'inspect' : 'pins',
      initialPins: decodeReviewPins(Q.get('reviewData')),
      reviewUrl: Q.get('review'),
      getParams: () => chapter.params || {},
    });
  }
  if (!EMBED) {
    presentCtl = mountPresentMode({
      kind: 'book',
      title: chapter.subject?.name || DIR,
      count: N,
      getIndex: () => Math.max(0, shown),
      goTo: i => goto(i),
      getSlideMeta: i => ({
        kicker: PAGES[i]?.kicker || `Fig. ${chapter.no}${i ? '.' + i : ''}`,
        title: PAGES[i]?.title || PAGES[i]?.fig || '',
        sub: PAGES[i]?.sub || PAGES[i]?.alt || '',
        notesHtml: PAGES[i]?.body || PAGES[i]?.sub || '',
      }),
      getStage: () => S,
      initialActive: Q.has('present'),
      renderOnly: RENDER,
    });
  }

  // the first frame drawn: the book can open now (cover.js)
  document.fonts.ready.then(() => requestAnimationFrame(t => { frameReady = true; frame(RENDER ? 0 : t); dispatchEvent(new Event('bookready')); }));
  function destroy() {
    cancelAnimationFrame(raf); raf = 0;
    for (const off of offs) off();
    offs.length = 0;
    closeMolecule(false);
    soundCtl?.destroy?.();
    overlay?.destroy?.();
    presentCtl?.destroy?.();
    life.destroy();
    S?.destroy?.();
  }
  window.__atlas = { E, S, select, goto, N, shareUrl, overlay, present: presentCtl, setPresent: f => presentCtl?.setActive(f), togglePresent: () => presentCtl?.toggle(), holdCamera: on => S.holdCamera?.(on), labelReport: S.labelReport, sceneReport: S.sceneReport, lifecycle: life, destroy, get started() { return started; }, get clock() { return S.clock; }, get lastHandoff() { return lastHandoff; } };
  if (RENDER) {
    // every frame is a pure function of t: the page from the tour, the clock from t, the sway from t
    window.DURATION = DURATION;
    const dwells = PAGES.map((_, i) => dwell(i));
    window.__atlas.tour = { dwells, turn: TURN };
    const turnEvents = [];
    let acc = 0;
    for (let i = 0; i < N - 1; i++) {
      const tStart = acc + dwells[i];
      turnEvents.push(tStart, tStart + TURN * 0.25, tStart + TURN * 0.5, tStart + TURN * 0.75, tStart + TURN);
      acc = tStart + TURN;
    }
    window.__atlas.events = [...(chapter.events || []), ...turnEvents];
    window.seek = t => { tourT = Math.min(Math.max(t, 0), DURATION); frame(tourT * 1000); return tourT; };
  }
}
