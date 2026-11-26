// Pure-leaf guided stage choreography helpers: control locking, Mystery-Box law masking,
// and Regime-Shift shock banners. Zero Three.js or DOM-global requirements for model math.

export function resolveControlLockMap(allKeys = [], { activeControls = [], lockedControls = [] } = {}) {
  const keys = Array.isArray(allKeys) ? allKeys.map(String) : [];
  const activeSet = new Set((Array.isArray(activeControls) ? activeControls : []).map(String).filter(Boolean));
  const lockedSet = new Set((Array.isArray(lockedControls) ? lockedControls : []).map(String).filter(Boolean));
  // Only enforce allow-list locking when at least one activeControl belongs to this control set;
  // prevents Spine-Machine keys from locking unrelated Atlas figure controls.
  const activeAppliesHere = activeSet.size > 0 && keys.some((k) => activeSet.has(k));
  const out = new Map();

  for (const k of keys) {
    if (lockedSet.has(k)) {
      out.set(k, { locked: true, reason: 'Locked for this step' });
    } else if (activeAppliesHere && !activeSet.has(k)) {
      out.set(k, { locked: true, reason: 'Unlocks next step' });
    } else {
      out.set(k, { locked: false, reason: '' });
    }
  }
  return out;
}

export function applyControlLocksToDOM(sliderRegistry = [], lockMap = new Map()) {
  if (!Array.isArray(sliderRegistry)) return;
  for (const entry of sliderRegistry) {
    if (!entry) continue;
    const key = String(entry.id || entry.key || '');
    if (!key) continue;
    const lockInfo = lockMap instanceof Map ? lockMap.get(key) : lockMap?.[key];
    const isLocked = Boolean(lockInfo?.locked);
    const reason = String(lockInfo?.reason || 'Locked for this step');

    if (entry.input) {
      entry.input.disabled = isLocked;
      if (isLocked) entry.input.setAttribute('aria-disabled', 'true');
      else entry.input.removeAttribute('aria-disabled');
    }

    const row = entry.row || entry.input?.closest?.('.live-slider, [data-ctl]');
    if (!row) continue;

    if (isLocked) {
      row.dataset.kymLocked = 'true';
      row.setAttribute('aria-disabled', 'true');
      row.style.opacity = '0.52';
      let tag = row.querySelector('.kym-lock-tag');
      if (!tag && typeof document !== 'undefined') {
        tag = document.createElement('span');
        tag.className = 'kym-lock-tag';
        tag.style.fontFamily = 'var(--sans, system-ui, sans-serif)';
        tag.style.fontSize = '11px';
        tag.style.letterSpacing = '0.03em';
        tag.style.marginLeft = '6px';
        tag.style.padding = '2px 6px';
        tag.style.borderRadius = '4px';
        tag.style.border = '1px solid var(--border, rgba(31,27,22,0.22))';
        tag.style.color = 'var(--muted, #5d574f)';
        row.appendChild(tag);
      }
      if (tag) tag.textContent = reason;
    } else {
      delete row.dataset.kymLocked;
      row.removeAttribute('aria-disabled');
      row.style.opacity = '';
      const tag = row.querySelector('.kym-lock-tag');
      if (tag) tag.remove();
    }
  }
}

export function applyMysteryBoxMask(rootEl, { masked = false, maskedLabel = 'Hidden Rule · Probe Inputs First' } = {}) {
  if (!rootEl) return;
  const isMasked = Boolean(masked);
  if (isMasked) {
    rootEl.dataset.mysteryMasked = 'true';
  } else {
    delete rootEl.dataset.mysteryMasked;
  }

  const concealTargets = rootEl.querySelectorAll?.('[data-law-reveal], .atlas-title, .kym-predict-box .why') || [];
  for (const el of concealTargets) {
    if (isMasked) {
      if (el.dataset.kymPrevDisplay === undefined) {
        el.dataset.kymPrevDisplay = el.style.display || '';
      }
      el.style.display = 'none';
    } else if (el.dataset.kymPrevDisplay !== undefined) {
      el.style.display = el.dataset.kymPrevDisplay;
      delete el.dataset.kymPrevDisplay;
    }
  }

  let pill = rootEl.querySelector?.('.kym-mystery-mask-pill') || null;
  if (isMasked) {
    if (!pill && typeof document !== 'undefined') {
      pill = document.createElement('div');
      pill.className = 'kym-mystery-mask-pill';
      pill.style.fontFamily = 'var(--sans, system-ui, sans-serif)';
      pill.style.fontSize = '12px';
      pill.style.fontWeight = '600';
      pill.style.padding = '6px 10px';
      pill.style.marginBottom = '8px';
      pill.style.borderRadius = '4px';
      pill.style.border = '1px solid var(--ink, #1F1B16)';
      pill.style.background = 'var(--stays-wash, #F8EACB)';
      pill.style.color = 'var(--ink, #1F1B16)';
      rootEl.prepend(pill);
    }
    if (pill) pill.textContent = maskedLabel || 'Hidden Rule · Probe Inputs First';
  } else if (pill) {
    pill.remove();
  }
}

export function applyRegimeShiftBanner(rootEl, { active = false, title = 'Condition Shift', announcement = '' } = {}) {
  if (!rootEl) return;
  const isActive = Boolean(active);
  if (isActive) {
    rootEl.dataset.regimeShift = 'active';
  } else {
    delete rootEl.dataset.regimeShift;
  }

  let banner = rootEl.querySelector?.('.kym-regime-shift-banner') || null;
  if (isActive) {
    if (!banner && typeof document !== 'undefined') {
      banner = document.createElement('div');
      banner.className = 'kym-regime-shift-banner';
      banner.style.fontFamily = 'var(--sans, system-ui, sans-serif)';
      banner.style.fontSize = '12.5px';
      banner.style.lineHeight = '1.4';
      banner.style.padding = '8px 10px';
      banner.style.marginBottom = '8px';
      banner.style.borderRadius = '4px';
      banner.style.border = '1px solid var(--moves, #B8343A)';
      banner.style.background = 'color-mix(in srgb, var(--moves, #B8343A) 9%, var(--sheet, #FBF8F1))';
      banner.style.color = 'var(--ink, #1F1B16)';
      rootEl.prepend(banner);
    }
    if (banner) {
      const msg = announcement ? `${title}: ${announcement}` : title;
      banner.textContent = msg;
    }
  } else if (banner) {
    banner.remove();
  }
}
