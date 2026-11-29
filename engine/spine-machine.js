// Pure-leaf Spine Machine runtime & Byrne-colored 2D SVG renderer.
// Implements James Tanton's persistent "Exploding Dots / Concept Machine" pattern:
// pure state evaluation (Atlas Decision #1) + deterministic rendering (Atlas Decision #2).
import { resolveControlLockMap, applyControlLocksToDOM, applyMysteryBoxMask, applyRegimeShiftBanner } from './guided-controls.js';

const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
let spineSliderSeq = 0;

export function stepSpineModel(preset, params = {}, chapterOrdinal = 1, regimeShift = false) {
  if (!preset || typeof preset.evaluate !== 'function') {
    return { summary: '', metrics: [], bars: [], cells: [], invariantText: '' };
  }
  const merged = { ...(preset.defaultParams || {}), ...(params || {}) };
  return preset.evaluate(merged, Math.max(1, Number(chapterOrdinal) || 1), Boolean(regimeShift));
}

export function renderSpineMachineSVG(preset, state, { mysteryMasked = false } = {}) {
  const w = 520;
  const h = 210;
  const bars = Array.isArray(state?.bars) ? state.bars.slice(0, 6) : [];
  const cells = Array.isArray(state?.cells) ? state.cells.slice(0, 8) : [];

  let bodySvg = '';
  if (cells.length) {
    const padX = 18;
    const gap = 10;
    const cellW = Math.floor((w - padX * 2 - gap * (cells.length - 1)) / cells.length);
    bodySvg = cells.map((cell, idx) => {
      const x = padX + idx * (cellW + gap);
      const y = 38;
      const boxH = 112;
      const tone = cell.role === 'moves' ? 'var(--moves, #B8343A)' : cell.role === 'given' ? 'var(--given, #2B6180)' : 'var(--stays, #C68B2C)';
      const dots = Math.min(Math.max(0, Math.round(Number(cell.dots) || 0)), 12);
      const dotR = 4.5;
      const cols = 3;
      let dotsSvg = '';
      for (let d = 0; d < dots; d++) {
        const cx = x + 14 + (d % cols) * 14;
        const cy = y + 26 + Math.floor(d / cols) * 16;
        dotsSvg += `<circle cx="${cx}" cy="${cy}" r="${dotR}" fill="${tone}" />`;
      }
      const valText = mysteryMasked ? '··' : esc(cell.value ?? String(dots));
      return `
        <g>
          <rect x="${x}" y="${y}" width="${cellW}" height="${boxH}" rx="4" fill="var(--sheet, #FBF8F1)" stroke="${tone}" stroke-width="1.5" />
          <text x="${x + cellW / 2}" y="${y - 8}" text-anchor="middle" font-size="11" font-family="ui-monospace, monospace" fill="var(--ink, #1F1B16)">${esc(cell.label || '')}</text>
          ${dotsSvg}
          <text x="${x + cellW / 2}" y="${y + boxH + 16}" text-anchor="middle" font-size="12" font-weight="600" font-family="ui-monospace, monospace" fill="${tone}">${valText}</text>
        </g>`;
    }).join('');
  } else if (bars.length) {
    const padX = 24;
    const maxBarW = w - 210;
    const rowH = Math.min(28, Math.floor(148 / bars.length));
    bodySvg = bars.map((bar, idx) => {
      const y = 26 + idx * (rowH + 6);
      const ratio = Math.max(0, Math.min(1, Number(bar.fraction) || 0));
      const barW = Math.round(maxBarW * ratio);
      const tone = bar.role === 'moves' ? 'var(--moves, #B8343A)' : bar.role === 'given' ? 'var(--given, #2B6180)' : 'var(--stays, #C68B2C)';
      const valText = mysteryMasked ? '··' : esc(bar.valueText ?? '');
      return `
        <g>
          <text x="${padX}" y="${y + rowH * 0.68}" font-size="12" font-family="var(--sans, system-ui, sans-serif)" fill="var(--ink, #1F1B16)">${esc(bar.label || '')}</text>
          <rect x="150" y="${y + 3}" width="${maxBarW}" height="${rowH - 6}" rx="3" fill="none" stroke="var(--border, rgba(31,27,22,0.18))" stroke-width="1" />
          <rect x="150" y="${y + 3}" width="${barW}" height="${rowH - 6}" rx="3" fill="${tone}" opacity="0.86" />
          <text x="${158 + maxBarW}" y="${y + rowH * 0.68}" font-size="11.5" font-family="ui-monospace, monospace" fill="${tone}">${valText}</text>
        </g>`;
    }).join('');
  }

  const footer = mysteryMasked
    ? 'Law masked — log probes to reveal invariant'
    : esc(state?.invariantText || state?.summary || '');

  return `<svg viewBox="0 0 ${w} ${h}" width="100%" height="${h}" role="img" aria-label="${esc(preset?.title || 'Spine Machine')}">
    <rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" rx="4" fill="var(--sheet, #FBF8F1)" stroke="var(--border, rgba(31,27,22,0.16))" />
    <text x="16" y="20" font-size="11" font-weight="600" font-family="var(--sans, system-ui, sans-serif)" fill="var(--muted, #5d574f)">${esc(preset?.title || '')}</text>
    ${bodySvg}
    <text x="16" y="${h - 12}" font-size="12" font-family="Georgia, serif" fill="var(--ink, #1F1B16)" data-law-reveal="true">${footer}</text>
  </svg>`;
}

export function createSpineMachine(preset, opts = {}) {
  const params = { ...(preset?.defaultParams || {}), ...(opts.params || {}) };
  let chapterOrdinal = Math.max(1, Number(opts.chapterOrdinal) || 1);
  let regimeShift = Boolean(opts.regimeShift);
  let mysteryMasked = Boolean(opts.mysteryMasked);
  let lockConfig = opts.lockConfig || { activeControls: [], lockedControls: [] };
  let containerEl = null;
  let onSettledCb = null;
  let sliderRegistry = [];

  function currentState() {
    return stepSpineModel(preset, params, chapterOrdinal, regimeShift);
  }

  function refresh() {
    if (!containerEl) return;
    const state = currentState();
    const svgWrap = containerEl.querySelector('.kym-spine-svg');
    if (svgWrap) svgWrap.innerHTML = renderSpineMachineSVG(preset, state, { mysteryMasked });
    const summaryEl = containerEl.querySelector('.kym-spine-summary');
    if (summaryEl) {
      summaryEl.textContent = mysteryMasked ? 'Observe values across trials before unmasking the rule.' : (state.summary || '');
    }
    const allKeys = (preset?.controls || []).map(c => c.key);
    const lockMap = resolveControlLockMap(allKeys, lockConfig);
    applyControlLocksToDOM(sliderRegistry, lockMap);
    applyMysteryBoxMask(containerEl, { masked: mysteryMasked });
    applyRegimeShiftBanner(containerEl, {
      active: regimeShift,
      title: 'Condition Shift Active',
      announcement: preset?.regimeShiftNote || 'Constraint changed mid-run — keep the core invariant.',
    });
  }

  function mount(container, { onSettled } = {}) {
    containerEl = container;
    onSettledCb = typeof onSettled === 'function' ? onSettled : null;
    sliderRegistry = [];
    if (!containerEl || typeof document === 'undefined') return;

    containerEl.innerHTML = '';
    const wrap = document.createElement('div');
    wrap.className = 'kym-spine-machine';
    wrap.style.border = '1px solid var(--border, rgba(31,27,22,0.16))';
    wrap.style.borderRadius = '4px';
    wrap.style.padding = '10px';
    wrap.style.background = 'var(--sheet, #FBF8F1)';

    const ruleDelta = (preset?.chapterRules || []).find(r => r.chapterOrdinal === chapterOrdinal)
      || (preset?.chapterRules || [])[0];
    if (ruleDelta) {
      const badge = document.createElement('div');
      badge.className = 'kym-spine-delta';
      badge.style.fontSize = '11.5px';
      badge.style.fontWeight = '600';
      badge.style.marginBottom = '6px';
      badge.style.color = 'var(--ink, #1F1B16)';
      badge.textContent = `Ch ${chapterOrdinal} Rule: ${ruleDelta.title} — ${ruleDelta.ruleSummary}`;
      wrap.appendChild(badge);
    }

    const svgWrap = document.createElement('div');
    svgWrap.className = 'kym-spine-svg';
    wrap.appendChild(svgWrap);

    const summaryEl = document.createElement('div');
    summaryEl.className = 'kym-spine-summary';
    summaryEl.style.fontSize = '12.5px';
    summaryEl.style.margin = '6px 0';
    wrap.appendChild(summaryEl);

    const ctlBox = document.createElement('div');
    ctlBox.className = 'kym-spine-controls';
    for (const c of preset?.controls || []) {
      const uid = `kym-spine-${++spineSliderSeq}-${String(c.key).replace(/[^a-zA-Z0-9_-]/g, '')}`;
      const row = document.createElement('div');
      row.className = 'live-slider';
      const lab = document.createElement('label');
      lab.htmlFor = uid;
      lab.textContent = c.label;
      const inp = document.createElement('input');
      inp.id = uid;
      inp.type = 'range';
      inp.min = String(c.min);
      inp.max = String(c.max);
      inp.step = String(c.step ?? 1);
      inp.value = String(params[c.key] ?? c.min);
      const out = document.createElement('output');
      out.textContent = String(params[c.key] ?? c.min);
      inp.addEventListener('input', () => {
        const val = Number(inp.value);
        params[c.key] = val;
        out.textContent = String(val);
        refresh();
      });
      inp.addEventListener('change', () => {
        onSettledCb?.({ ...params });
      });
      row.append(lab, inp, out);
      ctlBox.appendChild(row);
      sliderRegistry.push({ id: c.key, key: c.key, label: c.label, input: inp, out, row });
    }
    wrap.appendChild(ctlBox);
    containerEl.appendChild(wrap);
    refresh();
  }

  return {
    mount,
    setParams(patch = {}) {
      for (const [k, v] of Object.entries(patch || {})) {
        const num = Number(v);
        if (!Number.isFinite(num)) continue;
        params[k] = num;
        const entry = sliderRegistry.find(s => s.key === k);
        if (entry) {
          entry.input.value = String(num);
          if (entry.out) entry.out.textContent = String(num);
        }
      }
      refresh();
    },
    setControlLocks(nextLock = {}) {
      lockConfig = nextLock || { activeControls: [], lockedControls: [] };
      refresh();
    },
    setRegimeShift(active) {
      regimeShift = Boolean(active);
      refresh();
    },
    setMysteryMasked(masked) {
      mysteryMasked = Boolean(masked);
      refresh();
    },
    getState() {
      return { params: { ...params }, chapterOrdinal, regimeShift, mysteryMasked, ...currentState() };
    },
    destroy() {
      if (containerEl) containerEl.innerHTML = '';
      containerEl = null;
      sliderRegistry = [];
    },
  };
}
