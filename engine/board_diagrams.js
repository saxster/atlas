// engine/board_diagrams.js — 18 pure-leaf Byrne paper-and-ink 2D SVG diagram renderers for animated boards.
// Zero DOM, zero Three.js, zero Node built-ins: pure functions of (state, pose) for deterministic ?render & live scrubbing.

import { lerp, clamp, clamp01 } from './motion.js';
export { lerp, clamp, clamp01 };

export const B_COL = Object.freeze({
  ink: 'var(--ab-ink, #1d2422)',
  muted: 'var(--ab-muted, #5d6c66)',
  faint: 'var(--ab-faint, rgba(29,36,34,0.18))',
  given: 'var(--ab-given, #1d5b8c)',
  moves: 'var(--ab-moves, #c83e37)',
  stays: 'var(--ab-stays-fill, #e5ad16)',
  staysText: 'var(--ab-stays, #8a6200)',
  proven: 'var(--ab-proven, #1e7a50)',
  surf: 'var(--ab-surface, #fbfaf5)',
  paper: 'var(--ab-paper, #f6f4ec)',
});

const ROLE_STROKE = {
  given: B_COL.given,
  blue: B_COL.given,
  moves: B_COL.moves,
  red: B_COL.moves,
  stays: B_COL.stays,
  amber: B_COL.stays,
  yellow: B_COL.stays,
  proven: B_COL.proven,
  green: B_COL.proven,
  ink: B_COL.ink,
  muted: B_COL.muted,
};

export const roleColor = (role, fallback = B_COL.given) => ROLE_STROKE[String(role || '').toLowerCase()] || fallback;
export const fmtNum = n => {
  if (typeof n !== 'number' || !Number.isFinite(n)) return String(n ?? '');
  const r = Math.abs(n - Math.round(n)) < 1e-9 ? Math.round(n) : Number(n.toFixed(2));
  return r < 0 ? `−${Math.abs(r)}` : String(r);
};

export const esc = s => String(s ?? '')
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;');

export const HALO = `paint-order:stroke;stroke:${B_COL.surf};stroke-width:5px;stroke-linejoin:round`;

export function svgWrap(W, H, ariaLabel, banner, badges = [], body = '') {
  const bText = banner
    ? `<text x="18" y="22" font-family="ui-monospace, monospace" font-size="10.5" font-weight="600" letter-spacing="0.8" fill="${B_COL.muted}">${esc(banner)}</text>`
    : '';
  let bx = 18;
  const badgeSvg = (badges || []).map(b => {
    const col = roleColor(b.role, B_COL.ink);
    const w = Math.max(82, Math.min(W - bx - 16, String(b.text || '').length * 7.2 + 24));
    const el = `<rect x="${bx}" y="31" width="${w.toFixed(0)}" height="23" rx="11.5" fill="none" stroke="${col}" stroke-width="1.5"/>` +
      `<text x="${(bx + w / 2).toFixed(1)}" y="46.5" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" font-weight="600" fill="${b.role === 'stays' ? B_COL.ink : col}">${esc(b.text)}</text>`;
    bx += w + 8;
    return el;
  }).join('');
  return `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${esc(ariaLabel)}">${bText}${badgeSvg}${body}</svg>`;
}

// 1. Number Line (directed turns, hops, inequalities, surds, standard-form zoom)
export function drawNumberLine(cfg = {}, pose = { eased: 1 }) {
  const W = 440, H = 260, cy = 158;
  const u = clamp01(pose?.eased ?? 1);
  const min = cfg.min ?? -10, max = cfg.max ?? 10;
  const xOf = v => 34 + ((v - min) / Math.max(1e-6, max - min)) * (W - 68);
  const ticks = cfg.ticks || [min, Math.round((min + max) / 2), max];
  const emphSet = new Set(cfg.highlightTicks || [0]);

  const tickSvg = ticks.map(v => {
    const x = xOf(v);
    const e = emphSet.has(v);
    const fill = v === cfg.provenTick ? B_COL.proven : (v === cfg.movesTick ? B_COL.moves : (e ? B_COL.ink : B_COL.muted));
    return `<line x1="${x.toFixed(1)}" y1="${cy - (e ? 8 : 5)}" x2="${x.toFixed(1)}" y2="${cy + (e ? 8 : 5)}" stroke="${e ? B_COL.ink : B_COL.muted}" stroke-width="${e ? 2 : 1.2}"/>` +
      `<text x="${x.toFixed(1)}" y="${cy + 24}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="11" font-weight="${e ? 700 : 500}" fill="${fill}" style="${HALO}">${v > 0 && cfg.plusSign ? `+${fmtNum(v)}` : fmtNum(v)}</text>`;
  }).join('');

  // Optional ray (inequality)
  let raySvg = '';
  if (cfg.ray) {
    const rx0 = xOf(cfg.ray.from);
    const rx1 = lerp(rx0, cfg.ray.dir > 0 ? W - 24 : 24, u);
    const col = roleColor(cfg.ray.role, B_COL.moves);
    raySvg = `<line x1="${rx0.toFixed(1)}" y1="${cy - 22}" x2="${rx1.toFixed(1)}" y2="${cy - 22}" stroke="${col}" stroke-width="3.5" stroke-linecap="round"/>` +
      `<circle cx="${rx0.toFixed(1)}" cy="${cy - 22}" r="6" fill="${cfg.ray.closed ? col : B_COL.surf}" stroke="${col}" stroke-width="2.2"/>`;
  }

  // Optional hops (addition/subtraction walk)
  const hopsSvg = (cfg.hops || []).map((h, i, arr) => {
    const p = clamp01(u * arr.length - i);
    if (p <= 0.01) return '';
    const ax = xOf(h.from), bx = xOf(h.to), mx = (ax + bx) / 2;
    const col = roleColor(h.role, B_COL.moves);
    return `<path d="M ${ax.toFixed(1)} ${cy - 8} Q ${mx.toFixed(1)} ${cy - 38} ${bx.toFixed(1)} ${cy - 8}" fill="none" stroke="${col}" stroke-width="2.2" opacity="${(0.3 + 0.7 * p).toFixed(2)}"/>` +
      (h.label ? `<text x="${mx.toFixed(1)}" y="${cy - 30}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="${col}" opacity="${p.toFixed(2)}">${esc(h.label)}</text>` : '');
  }).join('');

  // Optional rotating / scaling arrow from 0
  let arrowSvg = '';
  if (cfg.arrow) {
    const ox = xOf(cfg.arrow.origin ?? 0);
    const lenUnits = lerp(cfg.arrow.fromLen ?? cfg.arrow.len ?? 0, cfg.arrow.len ?? 0, u);
    const deg = lerp(cfg.arrow.fromDeg ?? cfg.arrow.deg ?? 0, cfg.arrow.deg ?? 0, u);
    const rad = (deg * Math.PI) / 180;
    const rPx = Math.abs(lenUnits) * ((W - 68) / Math.max(1e-6, max - min));
    const tx = ox + Math.cos(rad) * rPx;
    const ty = cy - Math.sin(rad) * rPx;
    const col = roleColor(cfg.arrow.role, B_COL.given);
    const hl = 10;
    const hx1 = tx - hl * Math.cos(rad - 0.42), hy1 = ty + hl * Math.sin(rad - 0.42);
    const hx2 = tx - hl * Math.cos(rad + 0.42), hy2 = ty + hl * Math.sin(rad + 0.42);
    const arcR = rPx;
    let arcs = '';
    if (cfg.arrow.showArcs && arcR > 12) {
      const a1 = clamp01(deg / 180);
      const a2 = clamp01((deg - 180) / 180);
      if (a1 > 0.02) arcs += `<path d="M ${(ox + arcR).toFixed(1)} ${cy} A ${arcR.toFixed(1)} ${arcR.toFixed(1)} 0 0 0 ${(ox + arcR * Math.cos(Math.PI * a1)).toFixed(1)} ${(cy - arcR * Math.sin(Math.PI * a1)).toFixed(1)}" fill="none" stroke="${B_COL.moves}" stroke-width="2" stroke-dasharray="5 3"/>`;
      if (a2 > 0.02) arcs += `<path d="M ${(ox - arcR).toFixed(1)} ${cy} A ${arcR.toFixed(1)} ${arcR.toFixed(1)} 0 0 0 ${(ox + arcR * Math.cos(Math.PI + Math.PI * a2)).toFixed(1)} ${(cy - arcR * Math.sin(Math.PI + Math.PI * a2)).toFixed(1)}" fill="none" stroke="${B_COL.moves}" stroke-width="2" stroke-dasharray="5 3"/>`;
    }
    arrowSvg = `${arcs}<line x1="${ox.toFixed(1)}" y1="${cy}" x2="${tx.toFixed(1)}" y2="${ty.toFixed(1)}" stroke="${col}" stroke-width="4" stroke-linecap="round"/>` +
      `<polygon points="${tx.toFixed(1)},${ty.toFixed(1)} ${hx1.toFixed(1)},${hy1.toFixed(1)} ${hx2.toFixed(1)},${hy2.toFixed(1)}" fill="${col}"/>` +
      `<circle cx="${ox.toFixed(1)}" cy="${cy}" r="4.5" fill="${B_COL.ink}"/>`;
  }

  // Optional points / markers
  const ptsSvg = (cfg.points || []).map(pt => {
    const px = xOf(lerp(pt.from ?? pt.at, pt.at, u));
    const col = roleColor(pt.role, B_COL.given);
    const labelY = cy - (cfg.hops?.length ? 34 : (cfg.ray ? 34 : 16));
    return `<circle cx="${px.toFixed(1)}" cy="${cy}" r="6.5" fill="${col}" stroke="${B_COL.surf}" stroke-width="1.8"/>` +
      (pt.label ? `<text x="${px.toFixed(1)}" y="${labelY}" text-anchor="middle" font-family="Georgia, serif" font-size="12.5" font-weight="700" fill="${col}" style="${HALO}">${esc(pt.label)}</text>` : '');
  }).join('');

  const noteSvg = cfg.note
    ? `<rect x="18" y="64" width="404" height="32" rx="8" fill="none" stroke="${roleColor(cfg.noteRole, B_COL.stays)}" stroke-width="1.5" stroke-dasharray="5 3"/><text x="220" y="84" text-anchor="middle" font-family="Georgia, serif" font-size="13.5" fill="${B_COL.ink}">${esc(cfg.note)}</text>`
    : '';

  const body = `${noteSvg}<line x1="24" y1="${cy}" x2="${W - 24}" y2="${cy}" stroke="${B_COL.ink}" stroke-width="2"/>${tickSvg}${raySvg}${hopsSvg}${arrowSvg}${ptsSvg}`;
  return svgWrap(W, H, cfg.ariaLabel || 'Number line diagram', cfg.banner, cfg.badges, body);
}

// 2. Factor Tree & Power Tree
export function drawFactorTree(cfg = {}, pose = { eased: 1 }) {
  const W = 440, H = 276;
  const u = clamp01(pose?.eased ?? 1);
  const nodes = cfg.nodes || [];
  const edges = cfg.edges || [];
  const byId = new Map(nodes.map(n => [n.id, n]));

  const edgeSvg = edges.map(e => {
    const a = byId.get(e.from), b = byId.get(e.to);
    if (!a || !b) return '';
    const p = e.animate ? u : (e.visible === false ? 0 : 1);
    if (p <= 0.01) return '';
    return `<line x1="${a.x}" y1="${a.y}" x2="${lerp(a.x, b.x, p).toFixed(1)}" y2="${lerp(a.y, b.y, p).toFixed(1)}" stroke="${B_COL.ink}" stroke-width="2"/>`;
  }).join('');

  const nodeSvg = nodes.map(n => {
    const vis = n.animate ? u : (n.visible === false ? 0 : 1);
    if (vis <= 0.01) return '';
    const r = n.prime ? 19 : 21;
    const stroke = n.prime ? B_COL.proven : roleColor(n.role, B_COL.given);
    const ring = n.prime
      ? `<circle cx="${n.x}" cy="${n.y}" r="${r + 4}" fill="none" stroke="${B_COL.proven}" stroke-width="1.4" stroke-dasharray="3 2" opacity="${vis.toFixed(2)}"/>`
      : '';
    return `<g opacity="${vis.toFixed(2)}">${ring}<circle cx="${n.x}" cy="${n.y}" r="${r}" fill="${B_COL.surf}" stroke="${stroke}" stroke-width="${n.active ? 2.8 : 2.1}"/><text x="${n.x}" y="${n.y + 5}" text-anchor="middle" font-family="Georgia, serif" font-size="15.5" font-weight="700" fill="${n.prime ? B_COL.proven : B_COL.ink}">${esc(n.label)}</text></g>`;
  }).join('');

  const callout = cfg.callout
    ? `<g opacity="${u.toFixed(2)}"><rect x="18" y="180" width="154" height="76" rx="8" fill="${B_COL.surf}" stroke="${roleColor(cfg.callout.role, B_COL.proven)}" stroke-width="1.8"/><text x="95" y="201" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10" font-weight="700" fill="${roleColor(cfg.callout.role, B_COL.proven)}">${esc(cfg.callout.kicker || 'CHECK')}</text><text x="95" y="223" text-anchor="middle" font-family="Georgia, serif" font-size="14.5" font-weight="700" fill="${B_COL.ink}">${esc(cfg.callout.main)}</text><text x="95" y="242" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" fill="${B_COL.muted}">${esc(cfg.callout.sub || '')}</text></g>`
    : '';

  return svgWrap(W, H, cfg.ariaLabel || 'Factor tree diagram', cfg.banner, cfg.badges, `${edgeSvg}${nodeSvg}${callout}`);
}

// 3. Venn Diagram (2-set inclusion-exclusion, HCF/LCM primes, conditional probability)
function hashClipKey(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36);
}

export function drawVenn(cfg = {}, pose = { eased: 1 }) {
  const W = 440, H = 264;
  const u = clamp01(pose?.eased ?? 1);
  const cx1 = 166, cx2 = 250, cy = 148, r = 68;
  const clipId = `ab-v-clip-${hashClipKey(`${cfg.clipId || ''}|${cfg.labelA || ''}|${cfg.labelB || ''}|${cfg.onlyA ?? ''}|${cfg.both ?? ''}|${cfg.onlyB ?? ''}`)}`;
  const shadeBoth = cfg.highlight === 'both' || cfg.highlight === 'union';
  const shadeLeft = cfg.highlight === 'left' || cfg.highlight === 'union';
  const shadeRight = cfg.highlight === 'right' || cfg.highlight === 'union';

  const fills = [
    shadeLeft ? `<circle cx="${cx1}" cy="${cy}" r="${r}" fill="${B_COL.given}" opacity="${(0.14 * u).toFixed(2)}"/>` : '',
    shadeRight ? `<circle cx="${cx2}" cy="${cy}" r="${r}" fill="${B_COL.moves}" opacity="${(0.14 * u).toFixed(2)}"/>` : '',
    shadeBoth ? `<clipPath id="${clipId}"><circle cx="${cx1}" cy="${cy}" r="${r}"/></clipPath><circle cx="${cx2}" cy="${cy}" r="${r}" clip-path="url(#${clipId})" fill="${roleColor(cfg.bothRole, B_COL.proven)}" opacity="${(0.24 * u).toFixed(2)}"/>` : '',
  ].join('');

  const bothStr = String(cfg.both ?? '');
  const bothSize = bothStr.length > 4 ? 12.5 : (bothStr.length > 2 ? 15 : 18);

  const body = `
    <rect x="28" y="60" width="384" height="178" rx="10" fill="none" stroke="${B_COL.faint}" stroke-width="1.5"/>
    ${cfg.universalLabel ? `<text x="398" y="224" text-anchor="end" font-family="ui-monospace, monospace" font-size="10.5" font-weight="600" fill="${B_COL.muted}">${esc(cfg.universalLabel)}</text>` : ''}
    ${fills}
    <circle cx="${cx1}" cy="${cy}" r="${r}" fill="none" stroke="${B_COL.given}" stroke-width="2.4"/>
    <circle cx="${cx2}" cy="${cy}" r="${r}" fill="none" stroke="${B_COL.moves}" stroke-width="2.4"/>
    <text x="${cx1 - 44}" y="${cy - 74}" text-anchor="middle" font-family="Georgia, serif" font-size="13.5" font-weight="700" fill="${B_COL.given}">${esc(cfg.labelA || 'Set A')}</text>
    <text x="${cx2 + 44}" y="${cy - 74}" text-anchor="middle" font-family="Georgia, serif" font-size="13.5" font-weight="700" fill="${B_COL.moves}">${esc(cfg.labelB || 'Set B')}</text>
    <text x="${cx1 - 32}" y="${cy + 5}" text-anchor="middle" font-family="Georgia, serif" font-size="19" font-weight="700" fill="${B_COL.given}">${esc(cfg.onlyA ?? '')}</text>
    <text x="${(cx1 + cx2) / 2}" y="${cy + 2}" text-anchor="middle" font-family="Georgia, serif" font-size="${bothSize}" font-weight="700" fill="${roleColor(cfg.bothRole, B_COL.proven)}" style="${HALO}">${esc(bothStr)}</text>
    ${cfg.bothSub ? `<text x="${(cx1 + cx2) / 2}" y="${cy + 22}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10" font-weight="700" fill="${roleColor(cfg.bothRole, B_COL.proven)}">${esc(cfg.bothSub)}</text>` : ''}
    <text x="${cx2 + 32}" y="${cy + 5}" text-anchor="middle" font-family="Georgia, serif" font-size="19" font-weight="700" fill="${B_COL.moves}">${esc(cfg.onlyB ?? '')}</text>
    ${cfg.outside != null ? `<text x="44" y="224" font-family="ui-monospace, monospace" font-size="11.5" font-weight="600" fill="${B_COL.muted}">Outside: ${esc(cfg.outside)}</text>` : ''}
  `;
  return svgWrap(W, H, cfg.ariaLabel || 'Venn diagram', cfg.banner, cfg.badges, body);
}

// 4. Singapore Bar Model (fractions, ratios, percentages, equations)
export function drawBarModel(cfg = {}, pose = { eased: 1 }) {
  const W = 440, H = 264;
  const u = clamp01(pose?.eased ?? 1);
  const bars = cfg.bars || [];
  const startY = cfg.badges?.length ? 74 : 52;
  const rowGap = bars.length > 2 ? 56 : 74;
  const leftX = 112, maxW = 304;

  const barsSvg = bars.map((bar, bi) => {
    const y = startY + bi * rowGap;
    const h = 34;
    const segs = bar.segments || [];
    const total = segs.reduce((acc, s) => acc + Math.max(0.01, s.weight ?? 1), 0);
    const barW = (bar.scale ?? 1) * maxW;
    let cx = leftX;

    const segSvg = segs.map((seg, si) => {
      const targetW = ((seg.weight ?? 1) / total) * barW;
      const w = seg.animate ? lerp(0, targetW, u) : targetW;
      const col = roleColor(seg.role, B_COL.given);
      const fillOpacity = seg.muted ? 0.08 : (seg.active ? 0.28 : 0.16);
      const segFont = w < 46 ? 10 : (w < 68 ? 11.5 : 13);
      const el = `<rect x="${cx.toFixed(1)}" y="${y}" width="${Math.max(1, w).toFixed(1)}" height="${h}" rx="3" fill="${col}" fill-opacity="${fillOpacity}" stroke="${col}" stroke-width="${seg.active ? 2.4 : 1.7}"/>` +
        (w > 22 && seg.label ? `<text x="${(cx + w / 2).toFixed(1)}" y="${y + 21}" text-anchor="middle" font-family="Georgia, serif" font-size="${segFont}" font-weight="700" fill="${B_COL.ink}" style="${HALO}">${esc(seg.label)}</text>` : '');
      // Optional internal subdivisions (e.g. converting 1/2 -> 3/6)
      let subLines = '';
      if (seg.subdivide > 1) {
        for (let k = 1; k < seg.subdivide; k++) {
          const sx = cx + (w * k) / seg.subdivide;
          subLines += `<line x1="${sx.toFixed(1)}" y1="${y}" x2="${sx.toFixed(1)}" y2="${y + h}" stroke="${B_COL.moves}" stroke-width="1.4" stroke-dasharray="3 2" opacity="${u.toFixed(2)}"/>`;
        }
      }
      cx += targetW;
      return el + subLines;
    }).join('');

    const totalTag = bar.totalLabel
      ? `<text x="${(leftX + barW / 2).toFixed(1)}" y="${y + h + 16}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="11" font-weight="600" fill="${roleColor(bar.totalRole, B_COL.muted)}">${esc(bar.totalLabel)}</text>`
      : '';

    return `<text x="${leftX - 10}" y="${y + 21}" text-anchor="end" font-family="Georgia, serif" font-size="12" font-weight="700" fill="${B_COL.ink}">${esc(bar.label || '')}</text>${segSvg}${totalTag}`;
  }).join('');

  return svgWrap(W, H, cfg.ariaLabel || 'Singapore bar model', cfg.banner, cfg.badges, barsSvg);
}

// 5. Area Box / Grid (Al-Khwarizmi brackets, fraction grid, difference of squares, Bayes 100-square)
export function drawAreaBox(cfg = {}, pose = { eased: 1 }) {
  const W = 440, H = 264;
  const u = clamp01(pose?.eased ?? 1);
  const cols = cfg.cols || [{ label: 'x', weight: 1.5 }, { label: '+3', weight: 1 }];
  const rows = cfg.rows || [{ label: 'x', weight: 1.5 }, { label: '+5', weight: 1 }];
  const cells = cfg.cells || [];
  const ox = 92, oy = 76, totalW = 290, totalH = 154;
  const sumW = cols.reduce((a, c) => a + (c.weight ?? 1), 0);
  const sumH = rows.reduce((a, r) => a + (r.weight ?? 1), 0);

  let cx = ox;
  const colRects = cols.map(c => {
    const w = ((c.weight ?? 1) / sumW) * totalW;
    const out = { ...c, x: cx, w };
    cx += w;
    return out;
  });
  let cy = oy;
  const rowRects = rows.map(r => {
    const h = ((r.weight ?? 1) / sumH) * totalH;
    const out = { ...r, y: cy, h };
    cy += h;
    return out;
  });

  const colHeads = colRects.map(c =>
    `<text x="${(c.x + c.w / 2).toFixed(1)}" y="${oy - 10}" text-anchor="middle" font-family="Georgia, serif" font-size="14" font-weight="700" fill="${roleColor(c.role, B_COL.given)}">${esc(c.label)}</text>`
  ).join('');
  const rowHeads = rowRects.map(r =>
    `<text x="${ox - 12}" y="${(r.y + r.h / 2 + 5).toFixed(1)}" text-anchor="end" font-family="Georgia, serif" font-size="14" font-weight="700" fill="${roleColor(r.role, B_COL.moves)}">${esc(r.label)}</text>`
  ).join('');

  const cellSvg = [];
  for (let ri = 0; ri < rowRects.length; ri++) {
    for (let ci = 0; ci < colRects.length; ci++) {
      const rr = rowRects[ri], cr = colRects[ci];
      const cell = cells[ri * colRects.length + ci] || {};
      const col = roleColor(cell.role, B_COL.given);
      const vis = cell.animate ? u : (cell.hidden ? 0.12 : 1);
      const fillOp = cell.crossed ? 0.06 : (cell.active ? 0.26 * vis : 0.14 * vis);
      const dx = cell.shiftX ? cell.shiftX * u : 0;
      const dy = cell.shiftY ? cell.shiftY * u : 0;
      cellSvg.push(
        `<g transform="translate(${dx.toFixed(1)},${dy.toFixed(1)})">` +
        `<rect x="${cr.x.toFixed(1)}" y="${rr.y.toFixed(1)}" width="${cr.w.toFixed(1)}" height="${rr.h.toFixed(1)}" fill="${col}" fill-opacity="${fillOp.toFixed(2)}" stroke="${cell.active ? col : B_COL.ink}" stroke-width="${cell.active ? 2.4 : 1.5}" ${cell.dashed ? 'stroke-dasharray="5 3"' : ''}/>` +
        (cell.crossed ? `<line x1="${cr.x.toFixed(1)}" y1="${rr.y.toFixed(1)}" x2="${(cr.x + cr.w).toFixed(1)}" y2="${(rr.y + rr.h).toFixed(1)}" stroke="${B_COL.moves}" stroke-width="2" opacity="${u.toFixed(2)}"/>` : '') +
        (cell.label ? `<text x="${(cr.x + cr.w / 2).toFixed(1)}" y="${(rr.y + rr.h / 2 + 5).toFixed(1)}" text-anchor="middle" font-family="Georgia, serif" font-size="15" font-weight="700" fill="${cell.active ? col : B_COL.ink}" opacity="${vis.toFixed(2)}">${esc(cell.label)}</text>` : '') +
        `</g>`
      );
    }
  }

  return svgWrap(W, H, cfg.ariaLabel || 'Area box model', cfg.banner, cfg.badges, `${colHeads}${rowHeads}${cellSvg.join('')}`);
}

// 6. Two-Pan Balance Scale (equations & formula transposition)
export function drawBalanceScale(cfg = {}, pose = { eased: 1 }) {
  const W = 440, H = 264;
  const u = clamp01(pose?.eased ?? 1);
  const tiltDeg = lerp(cfg.fromTilt ?? 0, cfg.tilt ?? 0, u);
  const cx = 220, pivotY = 174, halfBeam = 122;
  const rad = (tiltDeg * Math.PI) / 180;
  const lx = cx - Math.cos(rad) * halfBeam, ly = pivotY - Math.sin(rad) * halfBeam;
  const rx = cx + Math.cos(rad) * halfBeam, ry = pivotY + Math.sin(rad) * halfBeam;

  const panItems = (items = [], px, py) => {
    const startX = px - ((items.length - 1) * 34) / 2;
    return items.map((it, i) => {
      const ix = startX + i * 34;
      const lift = it.removing ? -28 * u : 0;
      const op = it.removing ? 1 - 0.85 * u : 1;
      const col = roleColor(it.role, B_COL.given);
      return `<g opacity="${op.toFixed(2)}" transform="translate(0,${lift.toFixed(1)})"><rect x="${(ix - 14).toFixed(1)}" y="${(py - 34).toFixed(1)}" width="28" height="28" rx="5" fill="${col}" fill-opacity="0.2" stroke="${col}" stroke-width="2"/><text x="${ix.toFixed(1)}" y="${(py - 15).toFixed(1)}" text-anchor="middle" font-family="Georgia, serif" font-size="13" font-weight="700" fill="${B_COL.ink}">${esc(it.label)}</text></g>`;
    }).join('');
  };

  const body = `
    <polygon points="${cx - 24},232 ${cx + 24},232 ${cx},${pivotY}" fill="${B_COL.paper}" stroke="${B_COL.ink}" stroke-width="2"/>
    <line x1="${lx.toFixed(1)}" y1="${ly.toFixed(1)}" x2="${rx.toFixed(1)}" y2="${ry.toFixed(1)}" stroke="${B_COL.ink}" stroke-width="3.5" stroke-linecap="round"/>
    <circle cx="${cx}" cy="${pivotY}" r="5.5" fill="${B_COL.ink}"/>
    <rect x="${(lx - 58).toFixed(1)}" y="${(ly - 6).toFixed(1)}" width="116" height="8" rx="4" fill="${B_COL.ink}"/>
    <rect x="${(rx - 58).toFixed(1)}" y="${(ry - 6).toFixed(1)}" width="116" height="8" rx="4" fill="${B_COL.ink}"/>
    ${panItems(cfg.leftItems, lx, ly)}
    ${panItems(cfg.rightItems, rx, ry)}
    <text x="${lx.toFixed(1)}" y="${(ly + 24).toFixed(1)}" text-anchor="middle" font-family="Georgia, serif" font-size="14" font-weight="700" fill="${B_COL.given}">${esc(cfg.leftLabel || '')}</text>
    <text x="${rx.toFixed(1)}" y="${(ry + 24).toFixed(1)}" text-anchor="middle" font-family="Georgia, serif" font-size="14" font-weight="700" fill="${B_COL.proven}">${esc(cfg.rightLabel || '')}</text>
    <text x="${cx}" y="${pivotY - 26}" text-anchor="middle" font-family="Georgia, serif" font-size="22" font-weight="700" fill="${Math.abs(tiltDeg) < 1 ? B_COL.proven : B_COL.moves}">${Math.abs(tiltDeg) < 1 ? '=' : '≠'}</text>
  `;
  return svgWrap(W, H, cfg.ariaLabel || 'Balance scale equation model', cfg.banner, cfg.badges, body);
}

// 7. Staircase / Histogram Bars (Gauss sum, sequences, unequal-width frequency density)
export function drawStaircase(cfg = {}, pose = { eased: 1 }) {
  const W = 440, H = 264;
  const u = clamp01(pose?.eased ?? 1);
  const bars = cfg.bars || [];
  const baseY = 224, leftX = 48, chartW = 350, maxH = 132;
  const totalW = bars.reduce((a, b) => a + (b.width ?? 1), 0) || 1;
  const maxVal = cfg.maxVal ?? Math.max(1, ...bars.map(b => b.value ?? 0));

  let cx = leftX;
  const barSvg = bars.map((b, i) => {
    const bw = ((b.width ?? 1) / totalW) * chartW;
    const bh = ((b.value ?? 0) / maxVal) * maxH * (b.animate ? u : 1);
    const col = roleColor(b.role, B_COL.given);
    const gap = cfg.touching ? 0 : 4;
    const drawW = Math.max(4, bw - gap);
    const el = `<rect x="${cx.toFixed(1)}" y="${(baseY - bh).toFixed(1)}" width="${drawW.toFixed(1)}" height="${bh.toFixed(1)}" fill="${col}" fill-opacity="${b.active ? 0.28 : 0.16}" stroke="${col}" stroke-width="${b.active ? 2.2 : 1.6}"/>` +
      (b.topLabel ? `<text x="${(cx + drawW / 2).toFixed(1)}" y="${(baseY - bh - 7).toFixed(1)}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="${col}">${esc(b.topLabel)}</text>` : '') +
      (b.insideLabel && bh > 22 ? `<text x="${(cx + drawW / 2).toFixed(1)}" y="${(baseY - bh / 2 + 4).toFixed(1)}" text-anchor="middle" font-family="Georgia, serif" font-size="12.5" font-weight="700" fill="${B_COL.ink}">${esc(b.insideLabel)}</text>` : '') +
      (b.bottomLabel ? `<text x="${(cx + drawW / 2).toFixed(1)}" y="${baseY + 16}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" fill="${B_COL.muted}">${esc(b.bottomLabel)}</text>` : '');
    // Optional paired mirror bar on top (Gauss staircase pairing)
    let mirror = '';
    if (b.mirrorVal) {
      const mh = (b.mirrorVal / maxVal) * maxH;
      const my = lerp(baseY - bh - mh - 24, baseY - bh - mh, u);
      mirror = `<rect x="${cx.toFixed(1)}" y="${my.toFixed(1)}" width="${drawW.toFixed(1)}" height="${mh.toFixed(1)}" fill="${B_COL.moves}" fill-opacity="${(0.2 * u).toFixed(2)}" stroke="${B_COL.moves}" stroke-width="1.6" stroke-dasharray="4 2" opacity="${u.toFixed(2)}"/>`;
    }
    cx += bw;
    return el + mirror;
  }).join('');

  const body = `<line x1="${leftX - 8}" y1="${baseY}" x2="${leftX + chartW + 10}" y2="${baseY}" stroke="${B_COL.ink}" stroke-width="2"/>` +
    `<line x1="${leftX}" y1="${baseY}" x2="${leftX}" y2="${baseY - maxH - 14}" stroke="${B_COL.ink}" stroke-width="1.6"/>` +
    (cfg.yLabel ? `<text x="${leftX - 6}" y="${baseY - maxH - 20}" text-anchor="start" font-family="ui-monospace, monospace" font-size="10" font-weight="600" fill="${B_COL.muted}">${esc(cfg.yLabel)}</text>` : '') +
    barSvg;
  return svgWrap(W, H, cfg.ariaLabel || 'Staircase and bar chart diagram', cfg.banner, cfg.badges, body);
}

// 8. Coordinate Graph (lines, travel graphs, parabolas, secant->tangent, Riemann rectangles)
export function drawCoordGraph(cfg = {}, pose = { eased: 1 }) {
  const W = 440, H = 264;
  const u = clamp01(pose?.eased ?? 1);
  const xMin = cfg.xMin ?? -1, xMax = cfg.xMax ?? 6;
  const yMin = cfg.yMin ?? -1, yMax = cfg.yMax ?? 10;
  const padL = 48, padR = 24, padT = 62, padB = 34;
  const xOf = x => padL + ((x - xMin) / Math.max(1e-6, xMax - xMin)) * (W - padL - padR);
  const yOf = y => (H - padB) - ((y - yMin) / Math.max(1e-6, yMax - yMin)) * (H - padT - padB);

  const gx0 = xOf(clamp(0, xMin, xMax)), gy0 = yOf(clamp(0, yMin, yMax));

  // Faint grid
  const xTicks = cfg.xTicks || [];
  const yTicks = cfg.yTicks || [];
  const gridSvg = [
    ...xTicks.map(v => `<line x1="${xOf(v).toFixed(1)}" y1="${padT}" x2="${xOf(v).toFixed(1)}" y2="${H - padB}" stroke="${B_COL.faint}" stroke-width="1"/><text x="${xOf(v).toFixed(1)}" y="${H - padB + 15}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10" fill="${B_COL.muted}">${fmtNum(v)}</text>`),
    ...yTicks.map(v => `<line x1="${padL}" y1="${yOf(v).toFixed(1)}" x2="${W - padR}" y2="${yOf(v).toFixed(1)}" stroke="${B_COL.faint}" stroke-width="1"/><text x="${padL - 8}" y="${(yOf(v) + 3.5).toFixed(1)}" text-anchor="end" font-family="ui-monospace, monospace" font-size="10" fill="${B_COL.muted}">${fmtNum(v)}</text>`),
  ].join('');

  // Optional Riemann rectangles
  const rectSvg = (cfg.rects || []).map(r => {
    const rx0 = xOf(r.x0), rx1 = xOf(r.x1);
    const ry0 = yOf(0), ry1 = yOf(r.y * (r.animate ? u : 1));
    const top = Math.min(ry0, ry1), h = Math.abs(ry1 - ry0);
    const col = roleColor(r.role, B_COL.given);
    return `<rect x="${rx0.toFixed(1)}" y="${top.toFixed(1)}" width="${Math.max(1, rx1 - rx0).toFixed(1)}" height="${h.toFixed(1)}" fill="${col}" fill-opacity="0.2" stroke="${col}" stroke-width="1.3"/>`;
  }).join('');

  // Optional polylines / curves
  const curveSvg = (cfg.curves || []).map(c => {
    const pts = c.points || [];
    if (pts.length < 2) return '';
    const count = c.animate ? Math.max(2, Math.round(lerp(2, pts.length, u))) : pts.length;
    const d = pts.slice(0, count).map(([x, y], i) => `${i === 0 ? 'M' : 'L'} ${xOf(x).toFixed(1)} ${yOf(y).toFixed(1)}`).join(' ');
    const col = roleColor(c.role, B_COL.given);
    return `<path d="${d}" fill="none" stroke="${col}" stroke-width="${c.width || 2.6}" ${c.dashed ? 'stroke-dasharray="5 3"' : ''} stroke-linecap="round" stroke-linejoin="round"/>`;
  }).join('');

  // Optional rise/run gradient triangle
  let triSvg = '';
  if (cfg.slopeTri) {
    const t = cfg.slopeTri;
    const x1 = xOf(t.x1), y1 = yOf(t.y1);
    const x2 = xOf(lerp(t.fromX2 ?? t.x2, t.x2, u)), y2 = yOf(lerp(t.fromY2 ?? t.y2, t.y2, u));
    const riseLeft = x2 > 372;
    const riseX = riseLeft ? x2 - 8 : x2 + 8;
    const riseAnchor = riseLeft ? 'end' : 'start';
    triSvg = `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y1.toFixed(1)}" stroke="${B_COL.staysText}" stroke-width="2" stroke-dasharray="4 2"/>` +
      `<line x1="${x2.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${B_COL.moves}" stroke-width="2.2" stroke-dasharray="4 2"/>` +
      (t.runLabel ? `<text x="${((x1 + x2) / 2).toFixed(1)}" y="${(y1 + 14).toFixed(1)}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="${B_COL.staysText}" style="${HALO}">${esc(t.runLabel)}</text>` : '') +
      (t.riseLabel ? `<text x="${riseX.toFixed(1)}" y="${((y1 + y2) / 2 + 4).toFixed(1)}" text-anchor="${riseAnchor}" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="${B_COL.moves}" style="${HALO}">${esc(t.riseLabel)}</text>` : '');
  }

  // Optional points
  const ptSvg = (cfg.points || []).map(p => {
    const px = xOf(lerp(p.fromX ?? p.x, p.x, u));
    const py = yOf(lerp(p.fromY ?? p.y, p.y, u));
    const col = roleColor(p.role, B_COL.moves);
    return `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="5.5" fill="${col}" stroke="${B_COL.surf}" stroke-width="1.6"/>` +
      (p.label ? `<text x="${(px + (p.dx ?? 8)).toFixed(1)}" y="${(py + (p.dy ?? -8)).toFixed(1)}" font-family="Georgia, serif" font-size="12.5" font-weight="700" fill="${col}" style="${HALO}">${esc(p.label)}</text>` : '');
  }).join('');

  const axes = `<line x1="${padL}" y1="${gy0.toFixed(1)}" x2="${W - padR}" y2="${gy0.toFixed(1)}" stroke="${B_COL.ink}" stroke-width="1.8"/>` +
    `<line x1="${gx0.toFixed(1)}" y1="${padT}" x2="${gx0.toFixed(1)}" y2="${H - padB}" stroke="${B_COL.ink}" stroke-width="1.8"/>`;

  return svgWrap(W, H, cfg.ariaLabel || 'Coordinate graph', cfg.banner, cfg.badges, `${gridSvg}${rectSvg}${axes}${curveSvg}${triSvg}${ptSvg}`);
}

// 9. Angles, Parallel Lines, Bearings & Loci
export function drawAngleDiagram(cfg = {}, pose = { eased: 1 }) {
  const W = 440, H = 264;
  const u = clamp01(pose?.eased ?? 1);

  const linesSvg = (cfg.lines || []).map(l => {
    const x2 = l.animate ? lerp(l.x1, l.x2, u) : l.x2;
    const y2 = l.animate ? lerp(l.y1, l.y2, u) : l.y2;
    const col = roleColor(l.role, B_COL.ink);
    return `<line x1="${l.x1}" y1="${l.y1}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${col}" stroke-width="${l.width || 2.2}" ${l.dashed ? 'stroke-dasharray="5 3"' : ''} stroke-linecap="round"/>`;
  }).join('');

  const arcsSvg = (cfg.arcs || []).map(a => {
    const startDeg = a.startDeg ?? 0;
    const endDeg = a.animate ? lerp(startDeg, a.endDeg ?? 90, u) : (a.endDeg ?? 90);
    const r = a.r ?? 30;
    const r1 = (startDeg * Math.PI) / 180, r2 = (endDeg * Math.PI) / 180;
    const sx = a.cx + Math.cos(r1) * r, sy = a.cy + Math.sin(r1) * r;
    const ex = a.cx + Math.cos(r2) * r, ey = a.cy + Math.sin(r2) * r;
    const large = Math.abs(endDeg - startDeg) > 180 ? 1 : 0;
    const sweep = endDeg >= startDeg ? 1 : 0;
    const col = roleColor(a.role, B_COL.moves);
    const midR = ((startDeg + endDeg) / 2) * (Math.PI / 180);
    const lx = a.cx + Math.cos(midR) * (r + 17), ly = a.cy + Math.sin(midR) * (r + 17);
    return `<path d="M ${sx.toFixed(1)} ${sy.toFixed(1)} A ${r} ${r} 0 ${large} ${sweep} ${ex.toFixed(1)} ${ey.toFixed(1)}" fill="none" stroke="${col}" stroke-width="2.6"/>` +
      (a.label ? `<text x="${lx.toFixed(1)}" y="${(ly + 4).toFixed(1)}" text-anchor="middle" font-family="Georgia, serif" font-size="13" font-weight="700" fill="${col}" style="${HALO}">${esc(a.label)}</text>` : '');
  }).join('');

  const circlesSvg = (cfg.circles || []).map(c => {
    const col = roleColor(c.role, B_COL.given);
    return `<circle cx="${c.cx}" cy="${c.cy}" r="${(c.animate ? lerp(4, c.r, u) : c.r).toFixed(1)}" fill="none" stroke="${col}" stroke-width="1.8" ${c.dashed ? 'stroke-dasharray="5 3"' : ''}/>`;
  }).join('');

  const labelsSvg = (cfg.labels || []).map(lb =>
    `<text x="${lb.x}" y="${lb.y}" text-anchor="${lb.anchor || 'middle'}" font-family="${lb.mono ? 'ui-monospace, monospace' : 'Georgia, serif'}" font-size="${lb.size || 13}" font-weight="700" fill="${roleColor(lb.role, B_COL.ink)}" style="${HALO}">${esc(lb.text)}</text>`
  ).join('');

  return svgWrap(W, H, cfg.ariaLabel || 'Angle and bearing diagram', cfg.banner, cfg.badges, `${circlesSvg}${linesSvg}${arcsSvg}${labelsSvg}`);
}

// 10. Shape Geometry (Circle sectors, prisms, enlargements, Pythagoras squares, unit circle)
export function drawShapeGeometry(cfg = {}, pose = { eased: 1 }) {
  const W = 440, H = 264;
  const u = clamp01(pose?.eased ?? 1);

  const polysSvg = (cfg.polygons || []).map(p => {
    const pts = p.points.map(([x, y], i) => {
      if (p.fromPoints && p.fromPoints[i]) {
        return `${lerp(p.fromPoints[i][0], x, u).toFixed(1)},${lerp(p.fromPoints[i][1], y, u).toFixed(1)}`;
      }
      return `${x},${y}`;
    }).join(' ');
    const col = roleColor(p.role, B_COL.given);
    return `<polygon points="${pts}" fill="${col}" fill-opacity="${p.fillOpacity ?? 0.16}" stroke="${col}" stroke-width="${p.width || 2.2}" ${p.dashed ? 'stroke-dasharray="5 3"' : ''}/>`;
  }).join('');

  const circlesSvg = (cfg.circles || []).map(c => {
    const col = roleColor(c.role, B_COL.given);
    return `<circle cx="${c.cx}" cy="${c.cy}" r="${c.r}" fill="${c.fill ? col : 'none'}" fill-opacity="${c.fillOpacity ?? 0.12}" stroke="${col}" stroke-width="${c.width || 2}" ${c.dashed ? 'stroke-dasharray="4 3"' : ''}/>`;
  }).join('');

  const linesSvg = (cfg.lines || []).map(l => {
    const x2 = l.animate ? lerp(l.x1, l.x2, u) : l.x2;
    const y2 = l.animate ? lerp(l.y1, l.y2, u) : l.y2;
    const col = roleColor(l.role, B_COL.ink);
    return `<line x1="${l.x1}" y1="${l.y1}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${col}" stroke-width="${l.width || 2}" ${l.dashed ? 'stroke-dasharray="4 3"' : ''}/>`;
  }).join('');

  const labelsSvg = (cfg.labels || []).map(lb =>
    `<text x="${lb.x}" y="${lb.y}" text-anchor="${lb.anchor || 'middle'}" font-family="${lb.mono ? 'ui-monospace, monospace' : 'Georgia, serif'}" font-size="${lb.size || 13.5}" font-weight="700" fill="${roleColor(lb.role, B_COL.ink)}" style="${HALO}">${esc(lb.text)}</text>`
  ).join('');

  return svgWrap(W, H, cfg.ariaLabel || 'Geometric shape diagram', cfg.banner, cfg.badges, `${circlesSvg}${polysSvg}${linesSvg}${labelsSvg}`);
}

// 11. Probability & Sampling Tree
export function drawProbTree(cfg = {}, pose = { eased: 1 }) {
  const W = 440, H = 264;
  const u = clamp01(pose?.eased ?? 1);
  const nodes = cfg.nodes || [];
  const edges = cfg.edges || [];
  const byId = new Map(nodes.map(n => [n.id, n]));

  const edgeSvg = edges.map(e => {
    const a = byId.get(e.from), b = byId.get(e.to);
    if (!a || !b) return '';
    const p = e.animate ? u : 1;
    const col = roleColor(e.role, e.highlight ? B_COL.moves : B_COL.muted);
    const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    return `<line x1="${a.x}" y1="${a.y}" x2="${lerp(a.x, b.x, p).toFixed(1)}" y2="${lerp(a.y, b.y, p).toFixed(1)}" stroke="${col}" stroke-width="${e.highlight ? 2.8 : 1.7}"/>` +
      (e.label ? `<text x="${mx.toFixed(1)}" y="${(my + (e.dy ?? -6)).toFixed(1)}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="${col}" style="${HALO}">${esc(e.label)}</text>` : '');
  }).join('');

  const nodeSvg = nodes.map(n => {
    const col = roleColor(n.role, B_COL.given);
    const w = n.w || 74, h = 28;
    return `<rect x="${(n.x - w / 2).toFixed(1)}" y="${(n.y - h / 2).toFixed(1)}" width="${w}" height="${h}" rx="7" fill="${B_COL.surf}" stroke="${col}" stroke-width="${n.highlight ? 2.4 : 1.6}"/>` +
      `<text x="${n.x}" y="${n.y + 4.5}" text-anchor="middle" font-family="Georgia, serif" font-size="12" font-weight="700" fill="${B_COL.ink}">${esc(n.label)}</text>`;
  }).join('');

  return svgWrap(W, H, cfg.ariaLabel || 'Probability and sampling tree', cfg.banner, cfg.badges, `${edgeSvg}${nodeSvg}`);
}

// 12. Vector & 2x2 Matrix Grid
export function drawVectorMatrix(cfg = {}, pose = { eased: 1 }) {
  const W = 440, H = 264;
  const u = clamp01(pose?.eased ?? 1);
  const ox = cfg.ox ?? 190, oy = cfg.oy ?? 186, scale = cfg.scale ?? 34;
  const pt = (x, y) => [ox + x * scale, oy - y * scale];

  // Faint unit grid
  const grid = [];
  for (let gx = -4; gx <= 6; gx++) {
    const [x] = pt(gx, 0);
    if (x >= 28 && x <= W - 24) grid.push(`<line x1="${x}" y1="62" x2="${x}" y2="244" stroke="${B_COL.faint}" stroke-width="1"/>`);
  }
  for (let gy = -2; gy <= 4; gy++) {
    const [, y] = pt(0, gy);
    if (y >= 62 && y <= 244) grid.push(`<line x1="28" y1="${y}" x2="${W - 24}" y2="${y}" stroke="${B_COL.faint}" stroke-width="1"/>`);
  }

  // Optional transformed parallelogram (determinant area)
  let polySvg = '';
  if (cfg.parallelogram) {
    const [ix, iy] = cfg.parallelogram.i;
    const [jx, jy] = cfg.parallelogram.j;
    const ai = [lerp(1, ix, u), lerp(0, iy, u)];
    const aj = [lerp(0, jx, u), lerp(1, jy, u)];
    const p0 = pt(0, 0), p1 = pt(ai[0], ai[1]), p2 = pt(ai[0] + aj[0], ai[1] + aj[1]), p3 = pt(aj[0], aj[1]);
    polySvg = `<polygon points="${p0[0]},${p0[1]} ${p1[0]},${p1[1]} ${p2[0]},${p2[1]} ${p3[0]},${p3[1]}" fill="${B_COL.stays}" fill-opacity="0.22" stroke="${B_COL.staysText}" stroke-width="1.8" stroke-dasharray="4 2"/>`;
  }

  // Vectors
  const vecSvg = (cfg.vectors || []).map(v => {
    const fx = v.from?.[0] ?? 0, fy = v.from?.[1] ?? 0;
    const tx = lerp(v.fromTo?.[0] ?? v.to[0], v.to[0], u);
    const ty = lerp(v.fromTo?.[1] ?? v.to[1], v.to[1], u);
    const [x1, y1] = pt(fx, fy), [x2, y2] = pt(tx, ty);
    const ang = Math.atan2(y1 - y2, x2 - x1);
    const hl = 10;
    const hx1 = x2 - hl * Math.cos(ang - 0.42), hy1 = y2 + hl * Math.sin(ang - 0.42);
    const hx2 = x2 - hl * Math.cos(ang + 0.42), hy2 = y2 + hl * Math.sin(ang + 0.42);
    const col = roleColor(v.role, B_COL.given);
    return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${col}" stroke-width="3" ${v.dashed ? 'stroke-dasharray="5 3"' : ''} stroke-linecap="round"/>` +
      `<polygon points="${x2.toFixed(1)},${y2.toFixed(1)} ${hx1.toFixed(1)},${hy1.toFixed(1)} ${hx2.toFixed(1)},${hy2.toFixed(1)}" fill="${col}"/>` +
      (v.label ? `<text x="${((x1 + x2) / 2 + (v.dx ?? 10)).toFixed(1)}" y="${((y1 + y2) / 2 + (v.dy ?? -8)).toFixed(1)}" font-family="Georgia, serif" font-size="13.5" font-weight="700" fill="${col}" style="${HALO}">${esc(v.label)}</text>` : '');
  }).join('');

  // Optional eigen axes (dashed invariant lines through origin)
  const eigenSvg = (cfg.eigenAxes || []).map(ax => {
    const [dx, dy] = ax.dir || [1, 0];
    const len = Math.hypot(dx, dy) || 1;
    const ux = (dx / len) * 5.2, uy = (dy / len) * 5.2;
    const [x1, y1] = pt(-ux, -uy), [x2, y2] = pt(ux, uy);
    const col = roleColor(ax.role, B_COL.proven);
    return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${col}" stroke-width="1.6" stroke-dasharray="5 3" opacity="0.72"/>` +
      (ax.label ? `<text x="${pt(ux * 0.65, uy * 0.65)[0].toFixed(1)}" y="${(pt(ux * 0.65, uy * 0.65)[1] - 6).toFixed(1)}" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="${col}" style="${HALO}">${esc(ax.label)}</text>` : '');
  }).join('');

  // Optional right-angle or angle-between-vectors marker
  let dotSvg = '';
  if (cfg.dotAngle) {
    const [ax, ay] = cfg.dotAngle.a || [1, 0];
    const [bx, by] = cfg.dotAngle.b || [0, 1];
    const la = Math.hypot(ax, ay) || 1, lb = Math.hypot(bx, by) || 1;
    const s = 0.45;
    const p1 = pt((ax / la) * s, (ay / la) * s);
    const p2 = pt((ax / la + bx / lb) * s, (ay / la + by / lb) * s);
    const p3 = pt((bx / lb) * s, (by / lb) * s);
    const col = roleColor(cfg.dotAngle.role, B_COL.proven);
    dotSvg = `<polyline points="${p1[0].toFixed(1)},${p1[1].toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)} ${p3[0].toFixed(1)},${p3[1].toFixed(1)}" fill="none" stroke="${col}" stroke-width="2"/>` +
      (cfg.dotAngle.label ? `<text x="${(p2[0] + 10).toFixed(1)}" y="${(p2[1] - 4).toFixed(1)}" font-family="ui-monospace, monospace" font-size="11" font-weight="700" fill="${col}" style="${HALO}">${esc(cfg.dotAngle.label)}</text>` : '');
  }

  const axes = `<line x1="28" y1="${oy}" x2="${W - 24}" y2="${oy}" stroke="${B_COL.ink}" stroke-width="1.6"/>` +
    `<line x1="${ox}" y1="62" x2="${ox}" y2="244" stroke="${B_COL.ink}" stroke-width="1.6"/>` +
    `<circle cx="${ox}" cy="${oy}" r="4" fill="${B_COL.ink}"/>`;

  return svgWrap(W, H, cfg.ariaLabel || 'Vector and matrix grid diagram', cfg.banner, cfg.badges, `${grid.join('')}${eigenSvg}${polySvg}${axes}${dotSvg}${vecSvg}`);
}

// 13. Logic Truth Table (Ch 0 implication, contrapositive, De Morgan)
export function drawTruthTable(cfg = {}, pose = { eased: 1 }) {
  const W = 440, H = 264;
  const u = clamp01(pose?.eased ?? 1);
  const cols = cfg.cols || ['P', 'Q', 'P → Q'];
  const rows = cfg.rows || [];
  const x0 = 26, y0 = 66, tw = W - 52;
  const colW = tw / Math.max(1, cols.length);
  const rowH = Math.min(36, Math.floor(172 / Math.max(1, rows.length + 1)));

  const headSvg = cols.map((c, ci) => {
    const x = x0 + ci * colW;
    const isLast = ci === cols.length - 1;
    const fill = isLast ? B_COL.stays : B_COL.paper;
    return `<rect x="${x.toFixed(1)}" y="${y0}" width="${colW.toFixed(1)}" height="${rowH}" fill="${fill}" fill-opacity="${isLast ? '0.24' : '1'}" stroke="${B_COL.faint}" stroke-width="1.2"/>` +
      `<text x="${(x + colW / 2).toFixed(1)}" y="${(y0 + rowH / 2 + 4.5).toFixed(1)}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="12" font-weight="700" fill="${B_COL.ink}">${esc(c)}</text>`;
  }).join('');

  const bodySvg = rows.map((r, ri) => {
    const cells = Array.isArray(r) ? r : (r.cells || []);
    const highlight = !Array.isArray(r) && Boolean(r.highlight);
    const role = !Array.isArray(r) ? r.role : null;
    const ry = y0 + (ri + 1) * rowH;
    const opacity = ri === rows.length - 1 ? (0.35 + 0.65 * u).toFixed(2) : '1';
    const rowFill = highlight ? roleColor(role, B_COL.proven) : B_COL.surf;
    return `<g opacity="${opacity}">` + cells.map((val, ci) => {
      const x = x0 + ci * colW;
      const isFalse = String(val).toUpperCase() === 'F';
      const txtCol = highlight && ci === cells.length - 1 ? roleColor(role, B_COL.proven) : (isFalse ? B_COL.moves : B_COL.ink);
      return `<rect x="${x.toFixed(1)}" y="${ry}" width="${colW.toFixed(1)}" height="${rowH}" fill="${rowFill}" fill-opacity="${highlight ? '0.14' : '1'}" stroke="${highlight ? rowFill : B_COL.faint}" stroke-width="${highlight ? '1.8' : '1.1'}"/>` +
        `<text x="${(x + colW / 2).toFixed(1)}" y="${(ry + rowH / 2 + 4.5).toFixed(1)}" text-anchor="middle" font-family="Georgia, serif" font-size="13.5" font-weight="${highlight ? '700' : '600'}" fill="${txtCol}">${esc(val)}</text>`;
    }).join('') + `</g>`;
  }).join('');

  const noteSvg = cfg.note
    ? `<text x="${W / 2}" y="${H - 14}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="11" font-weight="700" fill="${B_COL.given}">${esc(cfg.note)}</text>`
    : '';

  return svgWrap(W, H, cfg.ariaLabel || 'Truth table diagram', cfg.banner, cfg.badges, `${headSvg}${bodySvg}${noteSvg}`);
}

// 14. Right-Triangle & General Trigonometry (Ch 12 SOHCAHTOA, sine/cosine rules)
export function drawRightTriangleTrig(cfg = {}, pose = { eased: 1 }) {
  const W = 440, H = 264;
  const u = clamp01(pose?.eased ?? 1);
  const A = cfg.A || [76, 214];
  const B = cfg.B || [330, 214];
  const C = cfg.C || [330, 92];
  const rightAt = cfg.rightAt ?? 'B';

  const fillSvg = `<polygon points="${A[0]},${A[1]} ${B[0]},${B[1]} ${C[0]},${C[1]}" fill="${B_COL.given}" fill-opacity="0.08"/>`;
  const sideSpec = [
    { from: A, to: B, label: cfg.adjLabel, role: cfg.adjRole || 'given', dx: 0, dy: 20 },
    { from: B, to: C, label: cfg.oppLabel, role: cfg.oppRole || 'moves', dx: 14, dy: 4, anchor: 'start' },
    { from: A, to: C, label: cfg.hypLabel, role: cfg.hypRole || 'stays', dx: -14, dy: -10, anchor: 'end' },
  ];
  const sidesSvg = sideSpec.map((s, idx) => {
    const col = roleColor(s.role, B_COL.ink);
    const p = idx === 2 ? (0.4 + 0.6 * u) : 1;
    const tx = lerp(s.from[0], s.to[0], p), ty = lerp(s.from[1], s.to[1], p);
    const mx = (s.from[0] + s.to[0]) / 2 + s.dx, my = (s.from[1] + s.to[1]) / 2 + s.dy;
    return `<line x1="${s.from[0]}" y1="${s.from[1]}" x2="${tx.toFixed(1)}" y2="${ty.toFixed(1)}" stroke="${col}" stroke-width="3" stroke-linecap="round"/>` +
      (s.label ? `<text x="${mx.toFixed(1)}" y="${my.toFixed(1)}" text-anchor="${s.anchor || 'middle'}" font-family="Georgia, serif" font-size="13.5" font-weight="700" fill="${s.role === 'stays' ? B_COL.staysText : col}" style="${HALO}">${esc(s.label)}</text>` : '');
  }).join('');

  let sqSvg = '';
  if (rightAt === 'B') {
    sqSvg = `<polyline points="${B[0] - 16},${B[1]} ${B[0] - 16},${B[1] - 16} ${B[0]},${B[1] - 16}" fill="none" stroke="${B_COL.ink}" stroke-width="1.8"/>`;
  }
  const angRad = Math.atan2(A[1] - C[1], C[0] - A[0]);
  const r = 34;
  const ax = A[0] + r, ay = A[1];
  const bx = A[0] + r * Math.cos(angRad), by = A[1] - r * Math.sin(angRad);
  const arcSvg = cfg.angleLabel
    ? `<path d="M ${ax.toFixed(1)} ${ay.toFixed(1)} A ${r} ${r} 0 0 0 ${bx.toFixed(1)} ${by.toFixed(1)}" fill="none" stroke="${B_COL.moves}" stroke-width="2.2"/>` +
      `<text x="${(A[0] + r + 14).toFixed(1)}" y="${(A[1] - 10).toFixed(1)}" font-family="ui-monospace, monospace" font-size="12" font-weight="700" fill="${B_COL.moves}" style="${HALO}">${esc(cfg.angleLabel)}</text>`
    : '';
  const ratioSvg = cfg.ratioText
    ? `<rect x="26" y="64" width="164" height="30" rx="8" fill="${B_COL.surf}" stroke="${B_COL.proven}" stroke-width="1.6"/>` +
      `<text x="108" y="83" text-anchor="middle" font-family="ui-monospace, monospace" font-size="11.5" font-weight="700" fill="${B_COL.proven}">${esc(cfg.ratioText)}</text>`
    : '';

  return svgWrap(W, H, cfg.ariaLabel || 'Trigonometry triangle diagram', cfg.banner, cfg.badges, `${fillSvg}${sqSvg}${arcSvg}${sidesSvg}${ratioSvg}`);
}

// 15. Galton Pegboard & Bell Curve / Sample Wobble (Ch 15.4 & Ch 13.4)
export function drawPegboardBell(cfg = {}, pose = { eased: 1 }) {
  const W = 440, H = 264;
  const u = clamp01(pose?.eased ?? 1);
  const counts = cfg.counts || [1, 6, 15, 20, 15, 6, 1];
  const labels = cfg.labels || counts.map((_, i) => String(i));
  const maxC = Math.max(1, ...counts);
  const rows = Math.min(6, Math.max(0, Number(cfg.pegRows ?? 4)));
  const x0 = 42, x1 = W - 42, barBaseY = 232, barMaxH = rows > 0 ? 86 : 136;

  // Pegs
  let pegSvg = '';
  if (rows > 0) {
    for (let r = 0; r < rows; r++) {
      const py = 74 + r * 17;
      for (let c = 0; c <= r; c++) {
        const px = W / 2 + (c - r / 2) * 26;
        pegSvg += `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="3.2" fill="${B_COL.given}" opacity="0.72"/>`;
      }
    }
  }

  // Bars + bell curve overlay
  const stepW = (x1 - x0) / Math.max(1, counts.length);
  const barW = Math.max(14, stepW - 8);
  const curvePts = [];
  const barsSvg = counts.map((val, idx) => {
    const cx = x0 + (idx + 0.5) * stepW;
    const h = (val / maxC) * barMaxH * (0.2 + 0.8 * u);
    const y = barBaseY - h;
    curvePts.push([cx, y]);
    const isHi = cfg.highlightIndex === idx;
    const col = isHi ? B_COL.moves : B_COL.given;
    return `<rect x="${(cx - barW / 2).toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${h.toFixed(1)}" rx="3" fill="${col}" fill-opacity="${isHi ? '0.28' : '0.16'}" stroke="${col}" stroke-width="${isHi ? '2.2' : '1.4'}"/>` +
      `<text x="${cx.toFixed(1)}" y="${(y - 5).toFixed(1)}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="${col}">${esc(val)}</text>` +
      `<text x="${cx.toFixed(1)}" y="${barBaseY + 15}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" fill="${B_COL.muted}">${esc(labels[idx] ?? idx)}</text>`;
  }).join('');

  const curveSvg = cfg.showCurve !== false && curvePts.length >= 3
    ? `<polyline points="${curvePts.map(p => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ')}" fill="none" stroke="${B_COL.proven}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`
    : '';
  const baseLine = `<line x1="${x0 - 8}" y1="${barBaseY}" x2="${x1 + 8}" y2="${barBaseY}" stroke="${B_COL.ink}" stroke-width="1.5"/>`;

  return svgWrap(W, H, cfg.ariaLabel || 'Pegboard and bell distribution diagram', cfg.banner, cfg.badges, `${pegSvg}${baseLine}${barsSvg}${curveSvg}`);
}

// 16. Compass Construction, Loci & Solids Net (Ch 9)
export function drawCompassLocus(cfg = {}, pose = { eased: 1 }) {
  const W = 440, H = 264;
  const u = clamp01(pose?.eased ?? 1);
  const arcsSvg = (cfg.arcs || []).map(a => {
    const col = roleColor(a.role, B_COL.given);
    const r = a.r ?? 60;
    const dash = a.dashed !== false ? 'stroke-dasharray="5 3"' : '';
    return `<circle cx="${a.cx}" cy="${a.cy}" r="${(r * (a.animate ? u : 1)).toFixed(1)}" fill="${a.fill ? col : 'none'}" fill-opacity="0.08" stroke="${col}" stroke-width="1.8" ${dash}/>`;
  }).join('');

  const segsSvg = (cfg.segments || []).map(s => {
    const col = roleColor(s.role, B_COL.ink);
    const p = s.animate ? u : 1;
    const tx = lerp(s.x1, s.x2, p), ty = lerp(s.y1, s.y2, p);
    return `<line x1="${s.x1}" y1="${s.y1}" x2="${tx.toFixed(1)}" y2="${ty.toFixed(1)}" stroke="${col}" stroke-width="${s.width ?? 2.4}" ${s.dashed ? 'stroke-dasharray="5 3"' : ''} stroke-linecap="round"/>` +
      (s.label ? `<text x="${((s.x1 + s.x2) / 2 + (s.dx ?? 0)).toFixed(1)}" y="${((s.y1 + s.y2) / 2 + (s.dy ?? -8)).toFixed(1)}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="11" font-weight="700" fill="${col}" style="${HALO}">${esc(s.label)}</text>` : '');
  }).join('');

  const ptsSvg = (cfg.points || []).map(p => {
    const col = roleColor(p.role, B_COL.ink);
    return `<circle cx="${p.x}" cy="${p.y}" r="${p.r ?? 4.5}" fill="${col}"/>` +
      (p.label ? `<text x="${(p.x + (p.dx ?? 9)).toFixed(1)}" y="${(p.y + (p.dy ?? -7)).toFixed(1)}" font-family="Georgia, serif" font-size="13" font-weight="700" fill="${col}" style="${HALO}">${esc(p.label)}</text>` : '');
  }).join('');

  return svgWrap(W, H, cfg.ariaLabel || 'Compass and locus diagram', cfg.banner, cfg.badges, `${arcsSvg}${segsSvg}${ptsSvg}`);
}

// 17. Coordinate Transformation Grid (Ch 11 translation, reflection, rotation, enlargement)
export function drawTransformGrid(cfg = {}, pose = { eased: 1 }) {
  const W = 440, H = 264;
  const u = clamp01(pose?.eased ?? 1);
  const ox = cfg.ox ?? 220, oy = cfg.oy ?? 156, scale = cfg.scale ?? 22;
  const pt = (x, y) => [ox + x * scale, oy - y * scale];

  const grid = [];
  for (let gx = -8; gx <= 8; gx++) {
    const [x] = pt(gx, 0);
    if (x >= 26 && x <= W - 26) grid.push(`<line x1="${x}" y1="62" x2="${x}" y2="246" stroke="${B_COL.faint}" stroke-width="1"/>`);
  }
  for (let gy = -4; gy <= 4; gy++) {
    const [, y] = pt(0, gy);
    if (y >= 62 && y <= 246) grid.push(`<line x1="26" y1="${y}" x2="${W - 26}" y2="${y}" stroke="${B_COL.faint}" stroke-width="1"/>`);
  }
  const axes = `<line x1="26" y1="${oy}" x2="${W - 26}" y2="${oy}" stroke="${B_COL.ink}" stroke-width="1.5"/>` +
    `<line x1="${ox}" y1="62" x2="${ox}" y2="246" stroke="${B_COL.ink}" stroke-width="1.5"/>`;

  let mirrorSvg = '';
  if (cfg.mirrorLine) {
    const [a, b] = cfg.mirrorLine;
    const [x1, y1] = pt(a[0], a[1]), [x2, y2] = pt(b[0], b[1]);
    mirrorSvg = `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${B_COL.staysText}" stroke-width="2.2" stroke-dasharray="6 3"/>` +
      (cfg.mirrorLabel ? `<text x="${(x2 - 8).toFixed(1)}" y="${(y2 - 6).toFixed(1)}" text-anchor="end" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="${B_COL.staysText}" style="${HALO}">${esc(cfg.mirrorLabel)}</text>` : '');
  }

  const drawPoly = (coords, role, label, dashed = false) => {
    if (!coords?.length) return '';
    const pts = coords.map(([x, y]) => pt(x, y));
    const col = roleColor(role, B_COL.given);
    const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length;
    const cy = pts.reduce((s, p) => s + p[1], 0) / pts.length;
    return `<polygon points="${pts.map(p => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ')}" fill="${col}" fill-opacity="0.16" stroke="${col}" stroke-width="2.2" ${dashed ? 'stroke-dasharray="4 3"' : ''}/>` +
      (label ? `<text x="${cx.toFixed(1)}" y="${(cy + 4).toFixed(1)}" text-anchor="middle" font-family="Georgia, serif" font-size="12.5" font-weight="700" fill="${col}" style="${HALO}">${esc(label)}</text>` : '');
  };

  const objSvg = drawPoly(cfg.object, 'given', cfg.objectLabel || 'A');
  const animImage = (cfg.object && cfg.image && cfg.object.length === cfg.image.length)
    ? cfg.object.map((p, i) => [lerp(p[0], cfg.image[i][0], u), lerp(p[1], cfg.image[i][1], u)])
    : cfg.image;
  const imgSvg = drawPoly(animImage, cfg.imageRole || 'moves', cfg.imageLabel || "A'");

  let centreSvg = '';
  if (cfg.centre) {
    const [cx, cy] = pt(cfg.centre[0], cfg.centre[1]);
    centreSvg = `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="4.5" fill="${B_COL.proven}"/>` +
      `<text x="${(cx + 8).toFixed(1)}" y="${(cy - 6).toFixed(1)}" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="${B_COL.proven}" style="${HALO}">${esc(cfg.centreLabel || 'Centre')}</text>`;
  }

  return svgWrap(W, H, cfg.ariaLabel || 'Geometric transformation grid', cfg.banner, cfg.badges, `${grid.join('')}${axes}${mirrorSvg}${objSvg}${imgSvg}${centreSvg}`);
}

// 18. Box Plot, Stem-and-Leaf & Moving Average Strip (Ch 14)
export function drawBoxStemPlot(cfg = {}, pose = { eased: 1 }) {
  const W = 440, H = 264;
  const u = clamp01(pose?.eased ?? 1);
  if (cfg.mode === 'stem') {
    const rows = cfg.rows || [];
    const xLine = 112;
    let body = `<line x1="${xLine}" y1="68" x2="${xLine}" y2="236" stroke="${B_COL.ink}" stroke-width="2"/>` +
      `<text x="${xLine - 16}" y="80" text-anchor="end" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="${B_COL.muted}">STEM</text>` +
      `<text x="${xLine + 16}" y="80" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="${B_COL.muted}">LEAVES</text>`;
    rows.forEach((r, idx) => {
      const y = 108 + idx * 30;
      const leaves = Array.isArray(r.leaves) ? r.leaves.join('   ') : String(r.leaves || '');
      const col = r.highlight ? B_COL.moves : B_COL.ink;
      body += `<text x="${xLine - 16}" y="${y}" text-anchor="end" font-family="ui-monospace, monospace" font-size="14" font-weight="700" fill="${B_COL.given}">${esc(r.stem)}</text>` +
        `<text x="${xLine + 16}" y="${y}" font-family="ui-monospace, monospace" font-size="14" font-weight="700" fill="${col}" opacity="${(0.35 + 0.65 * u).toFixed(2)}">${esc(leaves)}</text>`;
    });
    if (cfg.keyLabel) {
      body += `<text x="26" y="248" font-family="ui-monospace, monospace" font-size="11" font-weight="600" fill="${B_COL.proven}">${esc(cfg.keyLabel)}</text>`;
    }
    return svgWrap(W, H, cfg.ariaLabel || 'Stem and leaf diagram', cfg.banner, cfg.badges, body);
  }

  // Box-and-whisker IQR plot
  const minV = cfg.min ?? 0, maxV = cfg.max ?? 100;
  const xOf = v => 38 + ((v - minV) / Math.max(1e-6, maxV - minV)) * (W - 76);
  const cy = 148, bh = 54;
  const lo = xOf(cfg.low ?? 10), q1 = xOf(cfg.q1 ?? 30), med = xOf(cfg.median ?? 50), q3 = xOf(cfg.q3 ?? 70), hi = xOf(cfg.high ?? 90);
  const axis = `<line x1="34" y1="212" x2="${W - 34}" y2="212" stroke="${B_COL.ink}" stroke-width="1.5"/>` +
    [cfg.low, cfg.q1, cfg.median, cfg.q3, cfg.high].filter(v => v !== undefined).map(v =>
      `<line x1="${xOf(v).toFixed(1)}" y1="207" x2="${xOf(v).toFixed(1)}" y2="217" stroke="${B_COL.ink}" stroke-width="1.4"/>` +
      `<text x="${xOf(v).toFixed(1)}" y="232" text-anchor="middle" font-family="ui-monospace, monospace" font-size="11" fill="${B_COL.muted}">${esc(fmtNum(v))}</text>`
    ).join('');
  const boxW = Math.max(6, (q3 - q1) * (0.25 + 0.75 * u));
  const whiskers = `<line x1="${lo.toFixed(1)}" y1="${cy}" x2="${q1.toFixed(1)}" y2="${cy}" stroke="${B_COL.given}" stroke-width="2.2"/>` +
    `<line x1="${q3.toFixed(1)}" y1="${cy}" x2="${hi.toFixed(1)}" y2="${cy}" stroke="${B_COL.given}" stroke-width="2.2"/>` +
    `<line x1="${lo.toFixed(1)}" y1="${cy - 14}" x2="${lo.toFixed(1)}" y2="${cy + 14}" stroke="${B_COL.given}" stroke-width="2.2"/>` +
    `<line x1="${hi.toFixed(1)}" y1="${cy - 14}" x2="${hi.toFixed(1)}" y2="${cy + 14}" stroke="${B_COL.given}" stroke-width="2.2"/>`;
  const box = `<rect x="${q1.toFixed(1)}" y="${cy - bh / 2}" width="${boxW.toFixed(1)}" height="${bh}" rx="5" fill="${B_COL.proven}" fill-opacity="0.18" stroke="${B_COL.proven}" stroke-width="2.4"/>` +
    `<line x1="${med.toFixed(1)}" y1="${cy - bh / 2}" x2="${med.toFixed(1)}" y2="${cy + bh / 2}" stroke="${B_COL.moves}" stroke-width="2.8"/>`;
  const iqrLbl = cfg.iqrLabel
    ? `<text x="${((q1 + q3) / 2).toFixed(1)}" y="${cy - bh / 2 - 12}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="11.5" font-weight="700" fill="${B_COL.proven}" style="${HALO}">${esc(cfg.iqrLabel)}</text>`
    : '';
  return svgWrap(W, H, cfg.ariaLabel || 'Box plot diagram', cfg.banner, cfg.badges, `${axis}${whiskers}${box}${iqrLbl}`);
}

export const BOARD_DIAGRAM_PRIMITIVES = Object.freeze({
  numberLine: drawNumberLine,
  factorTree: drawFactorTree,
  venn: drawVenn,
  barModel: drawBarModel,
  areaBox: drawAreaBox,
  balanceScale: drawBalanceScale,
  staircase: drawStaircase,
  coordGraph: drawCoordGraph,
  angleDiagram: drawAngleDiagram,
  shapeGeometry: drawShapeGeometry,
  probTree: drawProbTree,
  vectorMatrix: drawVectorMatrix,
  truthTable: drawTruthTable,
  rightTriangleTrig: drawRightTriangleTrig,
  pegboardBell: drawPegboardBell,
  compassLocus: drawCompassLocus,
  transformGrid: drawTransformGrid,
  boxStemPlot: drawBoxStemPlot,
});
