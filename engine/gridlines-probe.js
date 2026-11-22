// engine/gridlines-probe.js — Pure-Node + DOM optical ink-edge alignment probe (Pritamux Gridlines pattern).
// Separates optical ink bounds (text/border/padding compensated) from raw CSS layout boxes and checks
// axis alignment, vertical centerline rhythm, and spacing consistency across grid/flex containers.

const DEFAULT_TOL = 3;

function finite(n, fallback = 0) {
  const v = Number(n);
  return Number.isFinite(v) ? v : fallback;
}

export function computeOpticalBox(item = {}) {
  const r = item.rect || item;
  const left = finite(r.left ?? r.x);
  const top = finite(r.top ?? r.y);
  const width = Math.max(0, finite(r.width));
  const height = Math.max(0, finite(r.height));
  const right = finite(r.right, left + width);
  const bottom = finite(r.bottom, top + height);

  const padL = finite(item.padding?.left);
  const padT = finite(item.padding?.top);
  const padR = finite(item.padding?.right);
  const padB = finite(item.padding?.bottom);
  const bdrL = finite(item.border?.left);
  const bdrT = finite(item.border?.top);
  const fontSize = finite(item.fontSize);
  const lineHeight = finite(item.lineHeight, fontSize * 1.25);
  const halfLeading = fontSize > 0 && lineHeight > fontSize ? (lineHeight - fontSize) * 0.5 : 0;

  // Optical ink edge: framed controls with visible fill/border anchor at outer chrome;
  // unframed inline text/links anchor at inner glyph ink (compensated for padding & half-leading).
  const hasFrame = Boolean(item.hasFrame ?? (bdrL > 0 || finite(item.border?.top) > 0 || item.hasBg));
  const inkLeft = hasFrame ? left : left + padL;
  const inkTop = hasFrame ? top : top + padT + halfLeading;
  const inkRight = hasFrame ? right : right - padR;
  const inkBottom = hasFrame ? bottom : bottom - padB - halfLeading;

  return {
    left,
    top,
    right,
    bottom,
    width,
    height,
    inkLeft: +inkLeft.toFixed(2),
    inkTop: +inkTop.toFixed(2),
    inkRight: +inkRight.toFixed(2),
    inkBottom: +inkBottom.toFixed(2),
    centerX: +((left + right) * 0.5).toFixed(2),
    centerY: +((top + bottom) * 0.5).toFixed(2),
    hasFrame,
  };
}

function medianNum(nums) {
  if (!nums.length) return 0;
  const sorted = [...nums].sort((a, b) => a - b);
  const mid = sorted.length >> 1;
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) * 0.5;
}

function clusterBy(entries, getKey, threshold = 24) {
  const sorted = [...entries].sort((a, b) => getKey(a) - getKey(b));
  const groups = [];
  for (const entry of sorted) {
    const k = getKey(entry);
    const last = groups[groups.length - 1];
    if (!last || Math.abs(k - last.anchor) > threshold) {
      groups.push({ anchor: k, items: [entry] });
    } else {
      last.items.push(entry);
      last.anchor = medianNum(last.items.map(getKey));
    }
  }
  return groups;
}

export function analyzeGridContainer(containerRect, items = [], opts = {}) {
  const driftTolerance = Math.max(0.5, finite(opts.driftTolerance, DEFAULT_TOL));
  const rhythmTolerance = Math.max(1, finite(opts.rhythmTolerance, driftTolerance + 1.5));
  const cRect = {
    left: finite(containerRect?.left),
    top: finite(containerRect?.top),
    width: Math.max(1, finite(containerRect?.width, 1)),
    height: Math.max(1, finite(containerRect?.height, 1)),
  };
  const vpW = Math.max(1, finite(opts.viewportWidth, cRect.width));
  const vpH = Math.max(1, finite(opts.viewportHeight, cRect.height));

  const boxes = items
    .map((it, idx) => ({
      idx,
      selector: it.selector || opts.containerSelector || `item-${idx}`,
      label: it.label || it.text || it.selector || `Item ${idx + 1}`,
      box: computeOpticalBox(it),
    }))
    .filter(e => e.box.width > 1 && e.box.height > 1);

  if (boxes.length < 2) {
    return { aligned: true, issues: [], itemCount: boxes.length, columns: [], rows: [] };
  }

  const issues = [];
  const pushIssue = (entry, kind, axis, expectedPx, actualPx, severity = 'warn') => {
    const deltaPx = +(actualPx - expectedPx).toFixed(2);
    if (Math.abs(deltaPx) <= driftTolerance) return;
    issues.push({
      kind,
      axis,
      expectedPx: +expectedPx.toFixed(2),
      actualPx: +actualPx.toFixed(2),
      deltaPx,
      severity,
      selector: entry.selector,
      containerSelector: opts.containerSelector || null,
      label: entry.label,
      rect: {
        left: entry.box.left,
        top: entry.box.top,
        width: entry.box.width,
        height: entry.box.height,
      },
      xPct: +Math.max(0, Math.min(100, ((entry.box.centerX) / vpW) * 100)).toFixed(2),
      yPct: +Math.max(0, Math.min(100, ((entry.box.centerY) / vpH) * 100)).toFixed(2),
    });
  };

  // 1. Vertical column clusters: compare optical left edges within each column.
  const cols = clusterBy(boxes, e => e.box.inkLeft, Math.max(18, driftTolerance * 5));
  for (const col of cols) {
    if (col.items.length < 2) continue;
    const targetLeft = medianNum(col.items.map(e => e.box.inkLeft));
    for (const entry of col.items) {
      pushIssue(
        entry,
        'optical-left-drift',
        'x',
        targetLeft,
        entry.box.inkLeft,
        Math.abs(entry.box.inkLeft - targetLeft) > driftTolerance * 2.5 ? 'error' : 'warn'
      );
    }
    const sortedY = [...col.items].sort((a, b) => a.box.top - b.box.top);
    const vGaps = [];
    for (let i = 1; i < sortedY.length; i++) {
      const g = sortedY[i].box.top - sortedY[i - 1].box.bottom;
      if (g >= 0) vGaps.push({ entry: sortedY[i], gap: g });
    }
    if (vGaps.length >= 2) {
      const medGap = medianNum(vGaps.map(x => x.gap));
      for (const vg of vGaps) {
        if (Math.abs(vg.gap - medGap) > rhythmTolerance) {
          issues.push({
            kind: 'vertical-rhythm-drift',
            axis: 'y-gap',
            expectedPx: +medGap.toFixed(2),
            actualPx: +vg.gap.toFixed(2),
            deltaPx: +(vg.gap - medGap).toFixed(2),
            severity: 'info',
            selector: vg.entry.selector,
            containerSelector: opts.containerSelector || null,
            label: vg.entry.label,
            rect: { left: vg.entry.box.left, top: vg.entry.box.top, width: vg.entry.box.width, height: vg.entry.box.height },
            xPct: +Math.max(0, Math.min(100, (vg.entry.box.centerX / vpW) * 100)).toFixed(2),
            yPct: +Math.max(0, Math.min(100, (vg.entry.box.top / vpH) * 100)).toFixed(2),
          });
        }
      }
    }
  }

  // 2. Horizontal row clusters: compare optical vertical centers / tops within each row.
  const rows = clusterBy(boxes, e => e.box.centerY, Math.max(14, driftTolerance * 4));
  for (const row of rows) {
    if (row.items.length < 2) continue;
    const sameHeightSpread = Math.max(...row.items.map(e => e.box.height)) - Math.min(...row.items.map(e => e.box.height));
    const useCenter = sameHeightSpread <= 12;
    const targetY = medianNum(row.items.map(e => (useCenter ? e.box.centerY : e.box.inkTop)));
    for (const entry of row.items) {
      const actualY = useCenter ? entry.box.centerY : entry.box.inkTop;
      pushIssue(
        entry,
        useCenter ? 'row-center-drift' : 'baseline-drift',
        'y',
        targetY,
        actualY,
        Math.abs(actualY - targetY) > driftTolerance * 2 ? 'error' : 'warn'
      );
    }
  }

  return {
    aligned: issues.length === 0,
    issues,
    itemCount: boxes.length,
    columns: cols.map(c => ({ anchorX: +c.anchor.toFixed(2), count: c.items.length })),
    rows: rows.map(r => ({ anchorY: +r.anchor.toFixed(2), count: r.items.length })),
  };
}

export const DEFAULT_GRIDLINE_CONTAINERS = Object.freeze([
  '.shelf',
  '.topbar',
  '.controls',
  '.chips',
  '.parts',
  '.bento-grid',
  '.voice-hero-grid',
  '.takes-grid',
  '.stress-list',
  '.side',
]);

function cssSelectorFor(el, fallback) {
  if (!el) return fallback;
  if (el.id) return `#${el.id}`;
  const cls = typeof el.className === 'string'
    ? el.className.trim().split(/\s+/).filter(Boolean).slice(0, 2).join('.')
    : '';
  return cls ? `${el.tagName.toLowerCase()}.${cls}` : (fallback || el.tagName.toLowerCase());
}

function isOpaqueColor(c) {
  return Boolean(c && c !== 'transparent' && c !== 'rgba(0, 0, 0, 0)');
}

export function clearGridlines() {
  if (typeof document === 'undefined') return;
  document.querySelectorAll('.atlas-gridlines-overlay, #atlas-gridlines-layer').forEach(el => el.remove());
}

export function measureGridlines({
  root = typeof document !== 'undefined' ? document : null,
  selectors = DEFAULT_GRIDLINE_CONTAINERS,
  driftTolerance = DEFAULT_TOL,
  showOverlay = false,
} = {}) {
  if (!root || typeof window === 'undefined' || typeof getComputedStyle !== 'function') {
    return { containersChecked: 0, issueCount: 0, issues: [], clean: true };
  }
  clearGridlines();
  const seenContainers = new Set();
  const allIssues = [];
  const vpW = window.innerWidth || 1280;
  const vpH = window.innerHeight || 800;

  for (const sel of selectors) {
    root.querySelectorAll(sel).forEach((container, cIdx) => {
      if (seenContainers.has(container)) return;
      seenContainers.add(container);
      const cs = getComputedStyle(container);
      if (cs.display === 'none' || cs.visibility === 'hidden') return;
      const cRect = container.getBoundingClientRect();
      if (cRect.width < 12 || cRect.height < 12) return;

      const items = [];
      for (let i = 0; i < container.children.length; i++) {
        const ch = container.children[i];
        const chStyle = getComputedStyle(ch);
        if (chStyle.display === 'none' || chStyle.visibility === 'hidden') continue;
        const r = ch.getBoundingClientRect();
        if (r.width < 4 || r.height < 4) continue;
        const padL = parseFloat(chStyle.paddingLeft) || 0;
        const padT = parseFloat(chStyle.paddingTop) || 0;
        const padR = parseFloat(chStyle.paddingRight) || 0;
        const padB = parseFloat(chStyle.paddingBottom) || 0;
        const bdrL = parseFloat(chStyle.borderLeftWidth) || 0;
        const bdrT = parseFloat(chStyle.borderTopWidth) || 0;
        items.push({
          selector: `${sel}:nth-of-type(${cIdx + 1}) > :nth-child(${i + 1}) (${cssSelectorFor(ch, 'child')})`,
          label: (ch.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 40) || cssSelectorFor(ch),
          rect: { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height },
          padding: { left: padL, top: padT, right: padR, bottom: padB },
          border: { left: bdrL, top: bdrT },
          fontSize: parseFloat(chStyle.fontSize) || 0,
          lineHeight: parseFloat(chStyle.lineHeight) || 0,
          hasFrame: bdrL > 0 || bdrT > 0 || isOpaqueColor(chStyle.backgroundColor) || chStyle.boxShadow !== 'none',
        });
      }
      if (items.length < 2) return;

      const report = analyzeGridContainer(cRect, items, {
        driftTolerance,
        containerSelector: sel,
        viewportWidth: vpW,
        viewportHeight: vpH,
      });
      allIssues.push(...report.issues);
    });
  }

  if (showOverlay && typeof document !== 'undefined') {
    const layer = document.createElement('div');
    layer.id = 'atlas-gridlines-layer';
    layer.className = 'atlas-gridlines-overlay';
    layer.setAttribute('aria-hidden', 'true');
    for (const iss of allIssues.slice(0, 48)) {
      if (!iss.rect) continue;
      const box = document.createElement('div');
      box.className = 'atlas-gl-guide is-drift';
      box.style.left = `${iss.rect.left}px`;
      box.style.top = `${iss.rect.top}px`;
      box.style.width = `${iss.rect.width}px`;
      box.style.height = `${iss.rect.height}px`;
      layer.appendChild(box);

      const tick = document.createElement('span');
      tick.className = 'atlas-gl-tick';
      tick.style.left = `${Math.max(4, iss.rect.left)}px`;
      tick.style.top = `${Math.max(4, iss.rect.top - 16)}px`;
      tick.textContent = `${iss.axis} ${iss.deltaPx >= 0 ? '+' : ''}${iss.deltaPx}px`;
      layer.appendChild(tick);
    }
    document.body.appendChild(layer);
  }

  return {
    containersChecked: seenContainers.size,
    issueCount: allIssues.length,
    issues: allIssues,
    clean: allIssues.length === 0,
  };
}
