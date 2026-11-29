// The story runner (8th Grammar): branching Socratic diagnosis & case-study narratives driven by Ink scripts.
// Stage #tags (# cam:, # set:, # lit:, # sfx:, # voice:, # check:) couple prose choices directly to the 3D scene,
// moments.js mastery tracking, sound.js procedural cues, and deterministic ?render window.seek(t) replays.
import { createStage, bindPlaybackLifecycle, mountShareButton } from './stage.js';
import { createStory } from './story.js';
import { stampEvidence, computeOutcome } from './moments.js';
import { mountSoundToggle, createSoundEngine } from './sound.js';
import { mountStageOverlay, decodeReviewPins } from './review.js';
import { mountPresentMode } from './present.js';
import { createUndoStack } from './diegetic.js';
import { validateParams } from './motion.js';

const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

function instantiateStory(spec) {
  if (spec && typeof spec === 'object' && typeof spec.continue === 'function') return spec;
  if (typeof spec === 'function') return spec();
  return createStory(spec);
}

export function startStory(figure) {
  const touch = matchMedia('(pointer: coarse)').matches;
  const narrowQ = matchMedia('(max-width: 900px)');
  const Q = new URLSearchParams(location.search), RENDER = Q.has('render'), EMBED = Q.has('embed');
  if (RENDER) document.documentElement.classList.add('render');
  if (EMBED) document.documentElement.classList.add('embed');

  let S = null, raf = 0, frameReady = false, last = performance.now();
  const life = RENDER ? { reduced: false, hidden: false, visible: true, active: true, destroy() {} } : bindPlaybackLifecycle({
    targetEl: EMBED ? $('gl') : null,
    onChange(st) {
      S?.setReduced?.(st.reduced);
      if (!frameReady) return;
      const shouldDraw = !st.hidden && st.visible;
      if (!shouldDraw && raf) { cancelAnimationFrame(raf); raf = 0; }
      else if (shouldDraw && !raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
    },
  });

  const baseParams = { ...(figure.params || {}) };
  const params = { ...baseParams };
  const restoreParams = src => {
    for (const k of Object.keys(params)) delete params[k];
    Object.assign(params, src || {});
  };
  const story = instantiateStory(figure.story);
  const pageNames = new Map((figure.PAGES || []).map((p, i) => [p.id || p.key || p.tab || String(i), i]));
  let activePage = 0;
  let sPos = 0;
  const learning = [];
  const historyBeats = [];
  const undoStack = createUndoStack({ limit: 40 });
  const soundEngine = createSoundEngine({ voice: figure.voice || null, lifecycle: life, renderOnly: RENDER });

  document.title = `${figure.title} · Atlas`;
  if ($('figtitle')) $('figtitle').textContent = figure.title;
  if ($('figno')) $('figno').textContent = `Fig. ${figure.no}`;
  if ($('question')) $('question').textContent = figure.question;
  if ($('bigidea')) $('bigidea').innerHTML = `<b>The big idea:</b> ${figure.bigIdea}`;
  if ($('chips')) {
    $('chips').innerHTML = (figure.chips || []).map((c, i) =>
      `<div class="chip on${c.tone === 'ink' ? ' chip-ink' : ''}" data-i="${i}"><span class="v">–</span><span class="l">${esc(c.label)}</span></div>`
    ).join('');
  }
  const chipEls = [...document.querySelectorAll('#chips .chip .v')];

  const shareUrl = () => {
    const u = new URL(location.href);
    u.search = '';
    for (const keep of ['room', 'role', 'voice']) {
      if (Q.has(keep)) u.searchParams.set(keep, Q.get(keep));
    }
    for (const [k, v] of Object.entries(params)) {
      if (v !== baseParams[k]) u.searchParams.set(k, String(v));
    }
    return u.toString();
  };

  function applyBeatOps(beat, playAudio = true) {
    if (!beat) return;
    const ops = beat.stageOps || {};
    if (ops.set && Object.keys(ops.set).length) {
      const nextRaw = { ...params, ...ops.set };
      const checked = figure.paramSchema ? validateParams(figure.paramSchema, nextRaw).values : nextRaw;
      Object.assign(params, checked);
      S?.emit?.('param:change', { params: { ...params }, source: 'story' });
    }
    if (ops.cam && pageNames.has(ops.cam)) {
      activePage = pageNames.get(ops.cam);
    }
    if (S) {
      if (ops.lit && S.E?.ASM?.[ops.lit]) S.litOverride = ops.lit;
      else if (ops.lit === 'none') S.litOverride = null;
      if (ops.voice) {
        S.setVoice(ops.voice, { setSurfaces: true });
        soundEngine.setVoice(ops.voice);
      }
    }
    if (Array.isArray(ops.checks) && ops.checks.length && figure.moments?.skills) {
      for (const ck of ops.checks) {
        const reading = stampEvidence(
          { interpretation: ck.state === 'own' ? 'understood' : ck.state === 'help' ? 'needs_help' : 'acknowledged', focus: ck.skill },
          { origin: 'observation', latestWork: { name: 'story_choice', assisted: ck.state !== 'own', sceneId: beat.knot }, activeSceneId: beat.knot },
        );
        learning.push({ ...reading, focus: ck.skill });
      }
    }
    if (playAudio && !RENDER && ops.sfx) {
      soundEngine.play(ops.sfx);
    }
  }

  function renderStoryUi() {
    const logEl = $('story-log');
    const choicesEl = $('story-choices');
    const masteryEl = $('story-mastery');
    const latest = historyBeats[historyBeats.length - 1] || null;
    if (logEl) {
      logEl.innerHTML = historyBeats.map((b, idx) => {
        const cls = idx === historyBeats.length - 1 ? 'story-beat is-current' : 'story-beat';
        const picked = b.pickedLabel ? `<div class="story-picked">→ ${esc(b.pickedLabel)}</div>` : '';
        const text = (b.lines || []).map(l => `<p>${esc(l)}</p>`).join('');
        return `<div class="${cls}">${picked}${text}</div>`;
      }).join('');
      logEl.scrollTop = logEl.scrollHeight;
    }
    if (choicesEl) {
      const ch = latest?.choices || [];
      if (ch.length) {
        choicesEl.innerHTML = ch.map((c, idx) =>
          `<button type="button" class="story-choice" data-story-choice="${c.index}"><span class="n">${idx + 1}</span><span>${esc(c.label)}</span></button>`
        ).join('');
      } else {
        choicesEl.innerHTML = `<div class="story-end">End of branch. Use Reset to explore another path.</div>`;
      }
    }
    if (masteryEl && figure.moments?.skills) {
      const outcome = computeOutcome({ ...figure.moments, learning });
      masteryEl.innerHTML = outcome.skills.map(r =>
        `<span class="story-skill state-${r.state}" title="${esc(r.proof)}">${esc(r.title)}: ${r.state}</span>`
      ).join('');
    }
    if ($('story-back')) $('story-back').disabled = !undoStack.canUndo;
    presentCtl?.sync();
  }

  const takeSnapshot = () => ({
    storyState: story.saveState(),
    params: { ...params },
    activePage,
    beatCount: historyBeats.length,
    learningCount: learning.length,
    litOverride: S?.litOverride ?? null,
    voice: S?.voice ?? (figure.voice || null),
  });

  function chooseBeat(choiceIdx, { playAudio = true } = {}) {
    const latest = historyBeats[historyBeats.length - 1];
    const ch = latest?.choices?.find(c => c.index === choiceIdx);
    if (!ch) return;
    undoStack.push(takeSnapshot(), ch.label);
    const nextBeat = story.choose(choiceIdx);
    nextBeat.pickedLabel = ch.label;
    historyBeats.push(nextBeat);
    applyBeatOps(nextBeat, playAudio);
    renderStoryUi();
  }

  function restartStory() {
    undoStack.clear();
    story.reset();
    restoreParams(baseParams);
    activePage = 0;
    sPos = 0;
    historyBeats.length = 0;
    learning.length = 0;
    if (S) {
      S.litOverride = null;
      if (figure.voice) S.setVoice(figure.voice, { setSurfaces: true });
    }
    soundEngine.setVoice(figure.voice || null);
    const first = story.continue();
    historyBeats.push(first);
    applyBeatOps(first, false);
    S?.emit?.('param:change', { params: { ...params }, source: 'restart' });
    renderStoryUi();
  }

  const onChoicesClick = e => {
    const btn = e.target.closest('[data-story-choice]');
    if (!btn) return;
    chooseBeat(Number(btn.dataset.storyChoice), { playAudio: true });
  };
  const onBackClick = () => {
    const entry = undoStack.undo(takeSnapshot());
    if (!entry) return;
    const snap = entry.snapshot;
    story.loadState(snap.storyState);
    restoreParams(snap.params);
    activePage = snap.activePage;
    sPos = activePage;
    historyBeats.length = snap.beatCount;
    learning.length = snap.learningCount ?? learning.length;
    if (S) {
      S.litOverride = snap.litOverride ?? null;
      if (snap.voice) S.setVoice(snap.voice, { setSurfaces: true });
    }
    soundEngine.setVoice(snap.voice || null);
    S?.emit?.('param:change', { params: { ...params }, source: 'undo' });
    renderStoryUi();
  };
  const onKeyDown = e => {
    if (RENDER || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.target?.closest?.('input, textarea, select, [contenteditable]')) return;
    if (!/^[1-9]$/.test(e.key)) return;
    const latest = historyBeats[historyBeats.length - 1];
    const ch = latest?.choices?.[Number(e.key) - 1];
    if (ch) {
      e.preventDefault();
      chooseBeat(ch.index, { playAudio: true });
    }
  };
  $('story-choices')?.addEventListener('click', onChoicesClick);
  $('again')?.addEventListener('click', restartStory);
  $('story-back')?.addEventListener('click', onBackClick);
  if (!RENDER && typeof window !== 'undefined') window.addEventListener('keydown', onKeyDown);

  const shareBtn = $('again') ? mountShareButton($('again'), shareUrl) : null;
  const soundMount = $('again') ? mountSoundToggle($('again'), { engine: soundEngine }) : null;

  const PAGES = figure.PAGES || [{ cam: { target: [0, 0, 0], az: 24, el: 18, dist: 10 }, lit: null, fig: figure.title }];
  const chapter = {
    PAGES,
    lookKeys: figure.lookKeys || [],
    voice: figure.voice || null,
    medium: figure.medium || null,
    quirk: figure.quirk || null,
    buildWorld: E => figure.buildWorld(E, params),
    state: (clock, reduced) => figure.state(clock, reduced, params),
  };

  S = createStage($('gl'), $('labels'), chapter, {
    reduced: life.reduced,
    touch,
    voice: figure.voice || null,
  });

  let overlay = null;
  let presentCtl = null;
  const tourChoices = Array.isArray(figure.tourChoices) ? figure.tourChoices : [];

  function draw(dt = 0, clockAt = undefined, forcedS = undefined) {
    sPos = forcedS !== undefined ? forcedS : sPos + (activePage - sPos) * (clockAt !== undefined ? 1 : Math.min(1, dt * 7));
    const state = S.step({ now: performance.now(), dt, s: sPos, litPage: activePage, running: true, narrow: narrowQ.matches, narrowZoom: figure.narrowZoom || 1, clockAt, blend: 'linear' });
    if ($('readout') && figure.readout) $('readout').textContent = figure.readout(state, params);
    if (figure.chips) {
      figure.chips.forEach((c, i) => {
        if (chipEls[i]) chipEls[i].textContent = c.value(state, params);
      });
    }
    const p = PAGES[activePage];
    if ($('plate') && !RENDER) {
      const pk = S.selected || p?.lit;
      const info = pk && figure.PLATES?.[pk];
      $('plate').hidden = !info;
      if (info) {
        const meta = S.E.ASM[pk]?.userData || {};
        $('plate').innerHTML = `<h2>${esc(meta.title || pk)}</h2><p class="sub">${esc(meta.sub || '')}</p><p>${info.text}</p>`;
      }
    }
    return state;
  }

  function frame(now) {
    if (RENDER) return;
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    draw(dt);
    if (!life.hidden && life.visible) raf = requestAnimationFrame(frame);
    else raf = 0;
  }

  restartStory();

  if (!EMBED) {
    presentCtl = mountPresentMode({
      kind: 'story',
      title: figure.title,
      count: Math.max(1, PAGES.length),
      getIndex: () => activePage,
      goTo: i => { activePage = Math.max(0, Math.min(PAGES.length - 1, i)); },
      getSlideMeta: i => ({
        kicker: `Fig. ${figure.no} · Story`,
        title: PAGES[i]?.tab || figure.title,
        sub: PAGES[i]?.fig || '',
        notesHtml: `<p><b>The big idea:</b> ${figure.bigIdea}</p>`,
      }),
      getStage: () => S,
      initialActive: Q.has('present'),
      renderOnly: RENDER,
    });
  }
  if (!RENDER && !EMBED && (Q.has('inspect') || Q.has('review') || Q.has('reviewData'))) {
    overlay = mountStageOverlay(() => S, $('gl')?.parentElement || document.querySelector('.figure'), {
      figureId: figure.title,
      getPage: () => activePage,
      getTotalPages: () => PAGES.length,
      getClock: () => S.clock,
      getModelState: () => ({ ...params, knot: story.getState?.()?.knot || '' }),
      initialMode: Q.has('reviewData') || Q.has('review') ? 'pins' : 'inspect',
      initialPins: decodeReviewPins(Q.get('reviewData') || ''),
      paramSchema: figure.paramSchema || null,
      getParams: () => ({ ...params }),
      onParamChange: (k, v) => { params[k] = v; draw(0); },
    });
  }

  const stepDur = 1.6;
  const turnDur = 0.6;
  const tourSnapshots = (() => {
    const sim = instantiateStory(figure.story);
    const simParams = { ...baseParams };
    const snap = [];
    const applySimOps = beat => {
      const ops = beat?.stageOps || {};
      if (ops.set && Object.keys(ops.set).length) {
        const nextRaw = { ...simParams, ...ops.set };
        Object.assign(simParams, figure.paramSchema ? validateParams(figure.paramSchema, nextRaw).values : nextRaw);
      }
      const prev = snap[snap.length - 1];
      const pIdx = ops.cam && pageNames.has(ops.cam) ? pageNames.get(ops.cam) : (prev?.page ?? 0);
      const lit = ops.lit === 'none' ? null : (ops.lit && S.E?.ASM?.[ops.lit] ? ops.lit : (prev?.lit ?? null));
      snap.push({ page: pIdx, params: { ...simParams }, lit });
    };
    let beat = sim.continue();
    applySimOps(beat);
    for (const chIdx of tourChoices) {
      const ch = beat?.choices?.[chIdx];
      beat = ch ? sim.choose(ch.index) : null;
      applySimOps(beat);
    }
    return snap;
  })();
  const totalBeats = tourSnapshots.length;
  const tourEvents = [];
  for (let i = 1; i < totalBeats; i++) {
    tourEvents.push(i * stepDur, i * stepDur + turnDur * 0.5);
  }
  window.DURATION = Math.max(stepDur, totalBeats * stepDur);
  window.__atlas = {
    E: S.E,
    S,
    N: PAGES.length,
    kind: 'story',
    overlay,
    present: presentCtl,
    params,
    lifecycle: life,
    restart: restartStory,
    shareUrl,
    labelReport: () => S.labelReport(),
    sceneReport: o => S.sceneReport(o),
    events: tourEvents,
    tour: {
      dwells: Array.from({ length: totalBeats }, () => stepDur),
      starts: Array.from({ length: totalBeats }, (_, i) => i * stepDur),
      turn: turnDur,
    },
  };
  window.seek = t => {
    const clamped = Math.max(0, Math.min(window.DURATION, Number(t) || 0));
    const beatIdx = Math.max(0, Math.min(totalBeats - 1, Math.floor(clamped / stepDur)));
    const localT = clamped - beatIdx * stepDur;
    restartStory();
    for (let i = 0; i < beatIdx; i++) {
      const latest = historyBeats[historyBeats.length - 1];
      const ch = latest?.choices?.[tourChoices[i]];
      if (ch) chooseBeat(ch.index, { playAudio: false });
    }
    let forcedS;
    if (beatIdx > 0 && localT < turnDur) {
      const prev = tourSnapshots[beatIdx - 1];
      const cur = tourSnapshots[beatIdx];
      const u = Math.max(0, Math.min(1, localT / turnDur));
      const w = u * u * (3 - 2 * u);
      forcedS = prev.page + (cur.page - prev.page) * w;
      for (const k of Object.keys(cur.params)) {
        const a = prev.params[k], b = cur.params[k];
        if (typeof a === 'number' && typeof b === 'number') params[k] = a + (b - a) * w;
      }
      if (S) S.litOverride = localT >= turnDur * 0.5 ? cur.lit : prev.lit;
    }
    if (forcedS !== undefined) sPos = forcedS;
    draw(0, clamped, forcedS);
    return clamped;
  };

  if (RENDER) {
    window.seek(0);
  } else {
    frameReady = true;
    S.E.warm?.().finally(() => {
      if (!life.hidden && life.visible && !raf) raf = requestAnimationFrame(frame);
    });
  }

  return {
    get stage() { return S; },
    get story() { return story; },
    choose: idx => chooseBeat(idx, { playAudio: true }),
    restart: restartStory,
    destroy() {
      cancelAnimationFrame(raf);
      $('story-choices')?.removeEventListener('click', onChoicesClick);
      $('again')?.removeEventListener('click', restartStory);
      $('story-back')?.removeEventListener('click', onBackClick);
      if (!RENDER && typeof window !== 'undefined') window.removeEventListener('keydown', onKeyDown);
      shareBtn?.remove?.();
      soundMount?.destroy?.();
      overlay?.destroy?.();
      presentCtl?.destroy?.();
      soundEngine.destroy();
      life.destroy();
      S.destroy();
    },
  };
}
