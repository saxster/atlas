// engine/phys_board_diagrams.js — 8 pure-leaf Byrne paper-and-ink 2D SVG diagram renderers for Physics boards.
// Zero DOM, zero Three.js, zero Node built-ins: pure functions of (cfg, pose) for deterministic ?render & live scrubbing.

import { B_COL, roleColor, fmtNum, esc, HALO, svgWrap, clamp, clamp01, lerp } from './board_diagrams.js';

function arrowHead(x1, y1, x2, y2, col, head = 9) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len < 2) return '';
  const ang = Math.atan2(dy, dx);
  const hx1 = x2 - head * Math.cos(ang - 0.42);
  const hy1 = y2 - head * Math.sin(ang - 0.42);
  const hx2 = x2 - head * Math.cos(ang + 0.42);
  const hy2 = y2 - head * Math.sin(ang + 0.42);
  return `<polygon points="${x2.toFixed(1)},${y2.toFixed(1)} ${hx1.toFixed(1)},${hy1.toFixed(1)} ${hx2.toFixed(1)},${hy2.toFixed(1)}" fill="${col}"/>`;
}

// 1. Free-Body Diagram (object block/hull/ramp with Byrne-colored force vectors & resultant indicator)
export function drawFreeBody(cfg = {}, pose = { eased: 1 }) {
  const W = 440, H = 264;
  const u = clamp01(pose?.eased ?? 1);
  const cx = cfg.cx ?? 220;
  const cy = cfg.cy ?? 150;
  const bw = cfg.boxW ?? 68;
  const bh = cfg.boxH ?? 44;

  let body = '';
  if (cfg.surface !== false) {
    const sy = cy + bh / 2 + 2;
    body += `<line x1="48" y1="${sy}" x2="${W - 48}" y2="${sy}" stroke="${B_COL.faint}" stroke-width="2" stroke-dasharray="6 4"/>`;
    if (cfg.surfaceLabel) {
      body += `<text x="${W - 52}" y="${sy + 15}" text-anchor="end" font-family="ui-monospace, monospace" font-size="10" fill="${B_COL.muted}">${esc(cfg.surfaceLabel)}</text>`;
    }
  }

  // Central body (block, circle, or hull)
  if (cfg.shape === 'circle') {
    body += `<circle cx="${cx}" cy="${cy}" r="${(bh / 2).toFixed(1)}" fill="${B_COL.paper}" stroke="${B_COL.ink}" stroke-width="2.2"/>`;
  } else if (cfg.shape === 'hull') {
    body += `<path d="M ${cx - 46} ${cy - 10} L ${cx + 46} ${cy - 10} L ${cx + 32} ${cy + 20} L ${cx - 32} ${cy + 20} Z" fill="${B_COL.paper}" stroke="${B_COL.ink}" stroke-width="2.2"/>`;
  } else {
    body += `<rect x="${(cx - bw / 2).toFixed(1)}" y="${(cy - bh / 2).toFixed(1)}" width="${bw}" height="${bh}" rx="6" fill="${B_COL.paper}" stroke="${B_COL.ink}" stroke-width="2.2"/>`;
  }
  if (cfg.bodyLabel) {
    body += `<text x="${cx}" y="${cy + 4}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="11.5" font-weight="700" fill="${B_COL.ink}">${esc(cfg.bodyLabel)}</text>`;
  }

  // Force arrows: { dir: 'right'|'left'|'up'|'down'|angleDeg, len, fromLen, label, role, offset }
  const dirToRad = d => {
    if (typeof d === 'number') return (d * Math.PI) / 180;
    switch (String(d || 'right').toLowerCase()) {
      case 'left': return Math.PI;
      case 'up': return -Math.PI / 2;
      case 'down': return Math.PI / 2;
      default: return 0;
    }
  };
  for (const f of (cfg.forces || [])) {
    const rad = dirToRad(f.dir);
    const curLen = lerp(f.fromLen ?? (f.len ?? 60) * 0.2, f.len ?? 60, u);
    if (curLen < 3) continue;
    const offX = f.offsetX ?? 0;
    const offY = f.offsetY ?? 0;
    const startR = (Math.abs(Math.cos(rad)) * bw + Math.abs(Math.sin(rad)) * bh) * 0.52;
    const x1 = cx + offX + Math.cos(rad) * startR;
    const y1 = cy + offY + Math.sin(rad) * startR;
    const x2 = x1 + Math.cos(rad) * curLen;
    const y2 = y1 + Math.sin(rad) * curLen;
    const col = roleColor(f.role, B_COL.given);
    const dash = f.dashed ? ' stroke-dasharray="5 3"' : '';
    body += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${col}" stroke-width="${f.bold ? 3.4 : 2.6}" stroke-linecap="round"${dash}/>`;
    body += arrowHead(x1, y1, x2, y2, col, f.bold ? 10 : 8.5);
    if (f.label) {
      const isHoriz = Math.abs(Math.cos(rad)) > 0.5;
      const lx = isHoriz
        ? clamp((x1 + x2) / 2 + (f.dx ?? 0), 74, W - 74)
        : clamp(x2 + Math.cos(rad) * 10 + (f.dx ?? 0), 64, W - 64);
      const ly = isHoriz
        ? clamp(y1 - 12 + (f.dy ?? 0), 70, H - 22)
        : clamp(y2 + Math.sin(rad) * 14 + (f.dy ?? 0), 70, H - 22);
      const anchor = isHoriz ? 'middle' : (Math.cos(rad) > 0.35 ? 'start' : (Math.cos(rad) < -0.35 ? 'end' : 'middle'));
      body += `<text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="${anchor}" font-family="ui-monospace, monospace" font-size="11" font-weight="700" fill="${col}" style="${HALO}">${esc(f.label)}</text>`;
    }
  }

  if (cfg.resultantLabel) {
    const rCol = roleColor(cfg.resultantRole, B_COL.proven);
    body += `<rect x="112" y="226" width="216" height="24" rx="12" fill="${B_COL.paper}" stroke="${rCol}" stroke-width="1.5"/>` +
      `<text x="220" y="242" text-anchor="middle" font-family="ui-monospace, monospace" font-size="11" font-weight="700" fill="${rCol}">${esc(cfg.resultantLabel)}</text>`;
  }

  return svgWrap(W, H, cfg.ariaLabel || 'Free-body force diagram', cfg.banner, cfg.badges, body);
}

// 2. Energy Stores & Sankey Conservation Diagram
export function drawEnergySankey(cfg = {}, pose = { eased: 1 }) {
  const W = 440, H = 264;
  const u = clamp01(pose?.eased ?? 1);
  let body = '';

  if (cfg.mode === 'sankey') {
    const inVal = Math.max(1, Number(cfg.inputValue) || 100);
    const inH = 88;
    const x0 = 42, xMid = 178, x1 = 326, yTop = 104;
    body += `<rect x="${x0}" y="${yTop}" width="26" height="${inH}" rx="4" fill="${B_COL.given}" fill-opacity="0.22" stroke="${B_COL.given}" stroke-width="2"/>` +
      `<text x="${x0 + 13}" y="${yTop - 10}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="${B_COL.given}">${esc(cfg.inputLabel || `${fmtNum(inVal)} J`)}</text>`;
    let yCur = yTop;
    const branches = cfg.branches || [];
    branches.forEach((b, idx) => {
      const frac = clamp01((Number(b.value) || 0) / inVal);
      const bh = Math.max(10, frac * inH);
      const targetY = idx === 0 ? yTop - 12 : (yTop + inH - bh + 22);
      const col = roleColor(b.role, idx === 0 ? B_COL.proven : B_COL.moves);
      const xEnd = lerp(x0 + 26, x1, u);
      body += `<path d="M ${x0 + 26} ${yCur.toFixed(1)} C ${xMid} ${yCur.toFixed(1)}, ${xMid} ${targetY.toFixed(1)}, ${xEnd.toFixed(1)} ${targetY.toFixed(1)} ` +
        `L ${xEnd.toFixed(1)} ${(targetY + bh).toFixed(1)} C ${xMid} ${(targetY + bh).toFixed(1)}, ${xMid} ${(yCur + bh).toFixed(1)}, ${x0 + 26} ${(yCur + bh).toFixed(1)} Z" ` +
        `fill="${col}" fill-opacity="0.24" stroke="${col}" stroke-width="1.8"/>`;
      body += `<text x="${x1 + 8}" y="${(targetY + bh / 2 + 4).toFixed(1)}" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="${col}" style="${HALO}">${esc(b.label)}</text>`;
      yCur += bh;
    });
  } else {
    // Store columns (before -> after bars showing conserved total)
    const stores = cfg.stores || [];
    const maxV = Math.max(1, cfg.maxVal || Math.max(...stores.map(s => Math.max(s.from ?? 0, s.to ?? 0, 1))));
    const baseY = 216, maxH = 112;
    const slotW = Math.min(92, (W - 64) / Math.max(1, stores.length));
    const startX = (W - slotW * stores.length) / 2;
    body += `<line x1="34" y1="${baseY}" x2="${W - 34}" y2="${baseY}" stroke="${B_COL.ink}" stroke-width="1.6"/>`;
    stores.forEach((s, i) => {
      const val = lerp(s.from ?? s.to ?? 0, s.to ?? s.from ?? 0, u);
      const h = clamp01(val / maxV) * maxH;
      const col = roleColor(s.role, B_COL.given);
      const bx = startX + i * slotW + 14;
      const bw = Math.max(28, slotW - 28);
      body += `<rect x="${bx.toFixed(1)}" y="${(baseY - h).toFixed(1)}" width="${bw.toFixed(1)}" height="${h.toFixed(1)}" rx="5" fill="${col}" fill-opacity="0.24" stroke="${col}" stroke-width="2.2"/>` +
        `<text x="${(bx + bw / 2).toFixed(1)}" y="${(baseY - h - 8).toFixed(1)}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="11" font-weight="700" fill="${col}" style="${HALO}">${esc(s.valueLabel || `${fmtNum(val)} ${cfg.unit || 'J'}`)}</text>` +
        `<text x="${(bx + bw / 2).toFixed(1)}" y="${baseY + 18}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" font-weight="600" fill="${B_COL.ink}">${esc(s.label)}</text>`;
    });
  }

  if (cfg.totalLabel) {
    body += `<text x="220" y="250" text-anchor="middle" font-family="ui-monospace, monospace" font-size="11" font-weight="700" fill="${B_COL.proven}">${esc(cfg.totalLabel)}</text>`;
  }
  return svgWrap(W, H, cfg.ariaLabel || 'Energy stores and transfers diagram', cfg.banner, cfg.badges, body);
}

// 3. Motion Graph (s–t / v–t / Heating Curve with slope rise-run triangle & shaded area under curve)
export function drawMotionGraph(cfg = {}, pose = { eased: 1 }) {
  const W = 440, H = 264;
  const u = clamp01(pose?.eased ?? 1);
  const x0 = 58, x1 = 404, y0 = 216, y1 = 76;
  const xMin = cfg.xMin ?? 0, xMax = cfg.xMax ?? 10;
  const yMin = cfg.yMin ?? 0, yMax = cfg.yMax ?? 20;
  const px = v => x0 + ((v - xMin) / Math.max(1e-6, xMax - xMin)) * (x1 - x0);
  const py = v => y0 - ((v - yMin) / Math.max(1e-6, yMax - yMin)) * (y0 - y1);

  let body = `<line x1="${x0}" y1="${y0}" x2="${x1}" y2="${y0}" stroke="${B_COL.ink}" stroke-width="1.8"/>` +
    `<line x1="${x0}" y1="${y0}" x2="${x0}" y2="${y1}" stroke="${B_COL.ink}" stroke-width="1.8"/>` +
    `<text x="${x1}" y="${y0 + 24}" text-anchor="end" font-family="ui-monospace, monospace" font-size="10.5" font-weight="600" fill="${B_COL.muted}">${esc(cfg.xLabel || 't (s)')}</text>` +
    `<text x="${x0 - 8}" y="${y1 - 8}" text-anchor="start" font-family="ui-monospace, monospace" font-size="10.5" font-weight="600" fill="${B_COL.muted}">${esc(cfg.yLabel || 'v (m/s)')}</text>`;

  for (const xt of (cfg.xTicks || [])) {
    const gx = px(xt);
    body += `<line x1="${gx.toFixed(1)}" y1="${y0 - 4}" x2="${gx.toFixed(1)}" y2="${y0 + 4}" stroke="${B_COL.ink}" stroke-width="1.2"/>` +
      `<text x="${gx.toFixed(1)}" y="${y0 + 16}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10" fill="${B_COL.muted}">${esc(fmtNum(xt))}</text>`;
  }
  for (const yt of (cfg.yTicks || [])) {
    const gy = py(yt);
    body += `<line x1="${x0 - 4}" y1="${gy.toFixed(1)}" x2="${x0 + 4}" y2="${gy.toFixed(1)}" stroke="${B_COL.ink}" stroke-width="1.2"/>` +
      `<text x="${x0 - 8}" y="${(gy + 3.5).toFixed(1)}" text-anchor="end" font-family="ui-monospace, monospace" font-size="10" fill="${B_COL.muted}">${esc(fmtNum(yt))}</text>`;
  }

  // Optional shaded area under curve
  if (cfg.shadeArea && Array.isArray(cfg.shadeArea.points) && cfg.shadeArea.points.length >= 2) {
    const pts = cfg.shadeArea.points;
    const col = roleColor(cfg.shadeArea.role, B_COL.given);
    const polyPts = [
      `${px(pts[0][0]).toFixed(1)},${y0}`,
      ...pts.map(([x, y]) => `${px(x).toFixed(1)},${py(y).toFixed(1)}`),
      `${px(pts[pts.length - 1][0]).toFixed(1)},${y0}`,
    ].join(' ');
    body += `<polygon points="${polyPts}" fill="${col}" fill-opacity="${(0.06 + 0.18 * u).toFixed(2)}"/>`;
    if (cfg.shadeArea.label) {
      const mx = px((pts[0][0] + pts[pts.length - 1][0]) * 0.5);
      const my = y0 - 24;
      body += `<text x="${mx.toFixed(1)}" y="${my.toFixed(1)}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="11" font-weight="700" fill="${col}" style="${HALO}">${esc(cfg.shadeArea.label)}</text>`;
    }
  }

  // Curves
  for (const c of (cfg.curves || [])) {
    const pts = c.points || [];
    if (pts.length < 2) continue;
    const col = roleColor(c.role, B_COL.given);
    const drawCount = Math.max(2, Math.ceil(lerp(2, pts.length, u)));
    const d = pts.slice(0, drawCount).map(([x, y], idx) => `${idx === 0 ? 'M' : 'L'} ${px(x).toFixed(1)} ${py(y).toFixed(1)}`).join(' ');
    const dash = c.dashed ? ' stroke-dasharray="5 3"' : '';
    body += `<path d="${d}" fill="none" stroke="${col}" stroke-width="${c.bold ? 3 : 2.4}" stroke-linecap="round" stroke-linejoin="round"${dash}/>`;
    if (c.label) {
      const last = pts[pts.length - 1];
      body += `<text x="${clamp(px(last[0]) - 6, x0 + 40, x1 - 4).toFixed(1)}" y="${clamp(py(last[1]) - 8, y1 + 10, y0 - 12).toFixed(1)}" text-anchor="end" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="${col}" style="${HALO}">${esc(c.label)}</text>`;
    }
  }

  // Optional slope rise/run triangle
  if (cfg.slope) {
    const { xA, yA, xB, yB, runLabel, riseLabel, role } = cfg.slope;
    const col = roleColor(role, B_COL.moves);
    const ax = px(xA), ay = py(yA), bx = px(xB), by = py(yB);
    body += `<line x1="${ax.toFixed(1)}" y1="${ay.toFixed(1)}" x2="${bx.toFixed(1)}" y2="${ay.toFixed(1)}" stroke="${col}" stroke-width="1.8" stroke-dasharray="4 3"/>` +
      `<line x1="${bx.toFixed(1)}" y1="${ay.toFixed(1)}" x2="${bx.toFixed(1)}" y2="${by.toFixed(1)}" stroke="${col}" stroke-width="1.8" stroke-dasharray="4 3"/>`;
    if (runLabel) body += `<text x="${((ax + bx) / 2).toFixed(1)}" y="${(ay + 14).toFixed(1)}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="${col}" style="${HALO}">${esc(runLabel)}</text>`;
    if (riseLabel) body += `<text x="${(bx + 6).toFixed(1)}" y="${((ay + by) / 2 + 4).toFixed(1)}" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="${col}" style="${HALO}">${esc(riseLabel)}</text>`;
  }

  // Highlight dots
  for (const pt of (cfg.dots || [])) {
    const col = roleColor(pt.role, B_COL.moves);
    const dx = px(pt.x), dy = py(pt.y);
    body += `<circle cx="${dx.toFixed(1)}" cy="${dy.toFixed(1)}" r="5" fill="${col}" stroke="${B_COL.surf}" stroke-width="1.8"/>`;
    if (pt.label) {
      body += `<text x="${clamp(dx + (pt.dx ?? 0), 72, W - 72).toFixed(1)}" y="${clamp(dy + (pt.dy ?? -12), 78, y0 - 10).toFixed(1)}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="${col}" style="${HALO}">${esc(pt.label)}</text>`;
    }
  }

  return svgWrap(W, H, cfg.ariaLabel || 'Motion graph diagram', cfg.banner, cfg.badges, body);
}

// 4. Ray Bench (mirror, interface refraction, prism dispersion, or eye ray path)
export function drawRayBench(cfg = {}, pose = { eased: 1 }) {
  const W = 440, H = 264;
  const u = clamp01(pose?.eased ?? 1);
  let body = '';

  const element = cfg.element || 'mirror';
  const mx = cfg.mirrorX ?? 220;
  const my = cfg.interfaceY ?? 154;

  if (element === 'mirror') {
    body += `<line x1="${mx}" y1="74" x2="${mx}" y2="232" stroke="${B_COL.ink}" stroke-width="3.2"/>`;
    for (let hy = 80; hy <= 226; hy += 12) {
      body += `<line x1="${mx}" y1="${hy}" x2="${mx + 8}" y2="${hy + 6}" stroke="${B_COL.muted}" stroke-width="1.2"/>`;
    }
    body += `<line x1="60" y1="154" x2="380" y2="154" stroke="${B_COL.faint}" stroke-width="1.4" stroke-dasharray="5 4"/>`;
  } else if (element === 'interface') {
    body += `<rect x="28" y="${my}" width="${W - 56}" height="${H - my - 20}" rx="4" fill="${B_COL.given}" fill-opacity="0.10"/>` +
      `<line x1="28" y1="${my}" x2="${W - 28}" y2="${my}" stroke="${B_COL.ink}" stroke-width="2"/>` +
      `<line x1="${mx}" y1="74" x2="${mx}" y2="240" stroke="${B_COL.muted}" stroke-width="1.4" stroke-dasharray="5 4"/>`;
    if (cfg.topMedium) body += `<text x="38" y="${my - 8}" font-family="ui-monospace, monospace" font-size="10.5" fill="${B_COL.muted}">${esc(cfg.topMedium)}</text>`;
    if (cfg.bottomMedium) body += `<text x="38" y="${my + 16}" font-family="ui-monospace, monospace" font-size="10.5" fill="${B_COL.given}">${esc(cfg.bottomMedium)}</text>`;
  } else if (element === 'prism') {
    body += `<polygon points="188,214 252,214 220,104" fill="${B_COL.given}" fill-opacity="0.12" stroke="${B_COL.ink}" stroke-width="2.2"/>`;
  } else if (element === 'eye') {
    body += `<circle cx="348" cy="154" r="32" fill="${B_COL.paper}" stroke="${B_COL.ink}" stroke-width="2"/>` +
      `<ellipse cx="320" cy="154" rx="7" ry="18" fill="${B_COL.given}" fill-opacity="0.24" stroke="${B_COL.given}" stroke-width="1.8"/>` +
      `<text x="348" y="200" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" font-weight="600" fill="${B_COL.ink}">Eye</text>`;
  }

  for (const r of (cfg.rays || [])) {
    const col = roleColor(r.role, B_COL.given);
    const tx = lerp(r.x1, r.x2, r.static ? 1 : u);
    const ty = lerp(r.y1, r.y2, r.static ? 1 : u);
    const dash = r.dashed ? ' stroke-dasharray="5 4"' : '';
    body += `<line x1="${r.x1}" y1="${r.y1}" x2="${tx.toFixed(1)}" y2="${ty.toFixed(1)}" stroke="${col}" stroke-width="${r.width || 2.4}" stroke-linecap="round"${dash}/>`;
    if (!r.noArrow && u > 0.25) {
      const midX = lerp(r.x1, tx, 0.65);
      const midY = lerp(r.y1, ty, 0.65);
      body += arrowHead(r.x1, r.y1, midX, midY, col, 8);
    }
    if (r.label) {
      const lx = clamp(r.lx ?? (r.x1 + r.x2) / 2, 60, W - 60);
      const ly = clamp(r.ly ?? (r.y1 + r.y2) / 2 - 10, 74, H - 16);
      body += `<text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="${col}" style="${HALO}">${esc(r.label)}</text>`;
    }
  }

  for (const m of (cfg.markers || [])) {
    const col = roleColor(m.role, B_COL.ink);
    body += `<circle cx="${m.x}" cy="${m.y}" r="${m.r || 6}" fill="${m.hollow ? B_COL.surf : col}" stroke="${col}" stroke-width="2"/>`;
    if (m.label) {
      body += `<text x="${m.x}" y="${m.y + (m.dy ?? 18)}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="${col}" style="${HALO}">${esc(m.label)}</text>`;
    }
  }

  return svgWrap(W, H, cfg.ariaLabel || 'Optical ray bench diagram', cfg.banner, cfg.badges, body);
}

// 5. Electric Circuit Loop (battery, series/parallel resistors, animated conserved current dots & meter pills)
export function drawCircuitLoop(cfg = {}, pose = { eased: 1 }) {
  const W = 440, H = 264;
  const u = clamp01(pose?.eased ?? 1);
  const parallel = cfg.topology === 'parallel';
  let body = '';

  const xL = 78, xR = 362, yT = 92, yB = 216, yM = 154;

  // Main wire rectangle
  body += `<rect x="${xL}" y="${yT}" width="${xR - xL}" height="${yB - yT}" rx="8" fill="none" stroke="${B_COL.ink}" stroke-width="2.2"/>`;
  if (parallel) {
    body += `<line x1="${xL + 74}" y1="${yM}" x2="${xR - 58}" y2="${yM}" stroke="${B_COL.ink}" stroke-width="2.2"/>` +
      `<line x1="${xL + 74}" y1="${yT}" x2="${xL + 74}" y2="${yB}" stroke="${B_COL.ink}" stroke-width="2.2"/>` +
      `<line x1="${xR - 58}" y1="${yT}" x2="${xR - 58}" y2="${yB}" stroke="${B_COL.ink}" stroke-width="2.2"/>`;
  }

  // Battery on left wire
  body += `<rect x="${xL - 12}" y="${yM - 16}" width="24" height="32" fill="${B_COL.surf}"/>` +
    `<line x1="${xL - 12}" y1="${yM - 6}" x2="${xL + 12}" y2="${yM - 6}" stroke="${B_COL.given}" stroke-width="3.2"/>` +
    `<line x1="${xL - 7}" y1="${yM + 6}" x2="${xL + 7}" y2="${yM + 6}" stroke="${B_COL.ink}" stroke-width="2"/>` +
    `<text x="${xL - 18}" y="${yM + 4}" text-anchor="end" font-family="ui-monospace, monospace" font-size="11" font-weight="700" fill="${B_COL.given}">${esc(cfg.batteryLabel || '12 V')}</text>`;

  // Resistors / bulbs
  const comps = cfg.components || [{ x: 220, y: yT, label: 'R = 4 Ω', role: 'moves' }];
  for (const c of comps) {
    const col = roleColor(c.role, B_COL.moves);
    body += `<rect x="${c.x - 28}" y="${c.y - 11}" width="56" height="22" rx="4" fill="${B_COL.surf}" stroke="${col}" stroke-width="2.2"/>` +
      `<text x="${c.x}" y="${c.y + 4}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="${col}">${esc(c.label)}</text>`;
  }

  // Ammeter / readout circles
  for (const m of (cfg.meters || [])) {
    const col = roleColor(m.role, B_COL.proven);
    body += `<circle cx="${m.x}" cy="${m.y}" r="14" fill="${B_COL.surf}" stroke="${col}" stroke-width="2"/>` +
      `<text x="${m.x}" y="${m.y + 4}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10" font-weight="700" fill="${col}">${esc(m.label)}</text>`;
  }

  // Animated conserved current beads marching around the outer loop
  const dotCount = cfg.currentDots ?? 8;
  const perimeter = 2 * ((xR - xL) + (yB - yT));
  const dotCol = roleColor(cfg.currentRole, B_COL.stays);
  for (let i = 0; i < dotCount; i++) {
    const s = ((i / dotCount + u * 0.45) % 1) * perimeter;
    let dx = xL, dy = yT;
    const topL = xR - xL, sideL = yB - yT;
    if (s < topL) { dx = xL + s; dy = yT; }
    else if (s < topL + sideL) { dx = xR; dy = yT + (s - topL); }
    else if (s < 2 * topL + sideL) { dx = xR - (s - topL - sideL); dy = yB; }
    else { dx = xL; dy = yB - (s - 2 * topL - sideL); }
    body += `<circle cx="${dx.toFixed(1)}" cy="${dy.toFixed(1)}" r="4" fill="${dotCol}" stroke="${B_COL.ink}" stroke-width="1"/>`;
  }

  if (cfg.footerLabel) {
    body += `<text x="220" y="248" text-anchor="middle" font-family="ui-monospace, monospace" font-size="11" font-weight="700" fill="${B_COL.proven}">${esc(cfg.footerLabel)}</text>`;
  }
  return svgWrap(W, H, cfg.ariaLabel || 'Electric circuit diagram', cfg.banner, cfg.badges, body);
}

// 6. Wave & Doppler Diagram (transverse sine with λ/A markers, bobbing cork, or Doppler wavefront rings)
export function drawWaveDiagram(cfg = {}, pose = { eased: 1 }) {
  const W = 440, H = 264;
  const u = clamp01(pose?.eased ?? 1);
  let body = '';

  if (cfg.mode === 'doppler') {
    const srcX = lerp(195, 250, u);
    const cy = 158;
    const rings = [24, 50, 76, 102];
    rings.forEach((r, idx) => {
      const cx = srcX - (idx + 1) * 18;
      body += `<circle cx="${cx.toFixed(1)}" cy="${cy}" r="${r}" fill="none" stroke="${B_COL.given}" stroke-width="1.8" opacity="${(0.95 - idx * 0.16).toFixed(2)}"/>`;
    });
    body += `<circle cx="${srcX.toFixed(1)}" cy="${cy}" r="8" fill="${B_COL.moves}" stroke="${B_COL.ink}" stroke-width="1.6"/>` +
      `<text x="${(srcX + 64).toFixed(1)}" y="${cy - 54}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="${B_COL.moves}" style="${HALO}">${esc(cfg.frontLabel || 'Shorter λ · Higher pitch')}</text>` +
      `<text x="${(srcX - 110).toFixed(1)}" y="${cy - 54}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="${B_COL.given}" style="${HALO}">${esc(cfg.backLabel || 'Longer λ · Lower pitch')}</text>`;
  } else {
    const xL = 36, xR = 404, cy = 158;
    const amp = cfg.amplitude ?? 42;
    const cycles = cfg.cycles ?? 2.5;
    const phase = (cfg.traveling ? -u * Math.PI * 1.2 : 0);
    body += `<line x1="${xL}" y1="${cy}" x2="${xR}" y2="${cy}" stroke="${B_COL.faint}" stroke-width="1.5" stroke-dasharray="5 4"/>`;
    const pts = [];
    for (let i = 0; i <= 80; i++) {
      const frac = i / 80;
      const x = xL + frac * (xR - xL);
      const y = cy - Math.sin(frac * cycles * Math.PI * 2 + phase) * amp;
      pts.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`);
    }
    body += `<path d="${pts.join(' ')}" fill="none" stroke="${B_COL.given}" stroke-width="2.8" stroke-linecap="round"/>`;

    // Wavelength bracket
    const lamPx = (xR - xL) / cycles;
    const bx0 = xL + lamPx * 0.25;
    const bx1 = bx0 + lamPx;
    if (cfg.lambdaLabel) {
      body += `<line x1="${bx0.toFixed(1)}" y1="${cy - amp - 14}" x2="${bx1.toFixed(1)}" y2="${cy - amp - 14}" stroke="${B_COL.moves}" stroke-width="2"/>` +
        `<line x1="${bx0.toFixed(1)}" y1="${cy - amp - 20}" x2="${bx0.toFixed(1)}" y2="${cy - amp - 8}" stroke="${B_COL.moves}" stroke-width="2"/>` +
        `<line x1="${bx1.toFixed(1)}" y1="${cy - amp - 20}" x2="${bx1.toFixed(1)}" y2="${cy - amp - 8}" stroke="${B_COL.moves}" stroke-width="2"/>` +
        `<text x="${((bx0 + bx1) / 2).toFixed(1)}" y="${cy - amp - 20}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="11" font-weight="700" fill="${B_COL.moves}" style="${HALO}">${esc(cfg.lambdaLabel)}</text>`;
    }

    // Optional cork particle moving strictly vertically (waves carry energy, not water)
    if (cfg.corkX != null) {
      const cx = xL + clamp01(cfg.corkX) * (xR - xL);
      const corkY = cy - Math.sin(cfg.corkX * cycles * Math.PI * 2 + phase) * amp;
      body += `<line x1="${cx.toFixed(1)}" y1="${cy - amp - 6}" x2="${cx.toFixed(1)}" y2="${cy + amp + 6}" stroke="${B_COL.stays}" stroke-width="1.6" stroke-dasharray="4 3"/>` +
        `<circle cx="${cx.toFixed(1)}" cy="${corkY.toFixed(1)}" r="7" fill="${B_COL.stays}" stroke="${B_COL.ink}" stroke-width="1.8"/>` +
        `<text x="${cx.toFixed(1)}" y="${cy + amp + 22}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="${B_COL.ink}" style="${HALO}">${esc(cfg.corkLabel || 'Water bobs up & down only')}</text>`;
    }
  }
  return svgWrap(W, H, cfg.ariaLabel || 'Wave diagram', cfg.banner, cfg.badges, body);
}

// 7. Field Lines & Orbital / Axial-Tilt Geometry (orbits, Lenz coil induction, Earth tilt & tides)
export function drawFieldLines(cfg = {}, pose = { eased: 1 }) {
  const W = 440, H = 264;
  const u = clamp01(pose?.eased ?? 1);
  let body = '';

  if (cfg.mode === 'orbit') {
    const cx = 220, cy = 160, R = 64;
    body += `<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="${B_COL.faint}" stroke-width="1.8" stroke-dasharray="5 4"/>` +
      `<circle cx="${cx}" cy="${cy}" r="22" fill="${B_COL.given}" fill-opacity="0.22" stroke="${B_COL.given}" stroke-width="2.2"/>` +
      `<text x="${cx}" y="${cy + 4}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="${B_COL.ink}">${esc(cfg.centerLabel || 'Earth')}</text>`;
    const ang = lerp(-Math.PI * 0.5, -Math.PI * 0.05, u);
    const ox = cx + Math.cos(ang) * R;
    const oy = cy + Math.sin(ang) * R;
    body += `<circle cx="${ox.toFixed(1)}" cy="${oy.toFixed(1)}" r="7" fill="${B_COL.moves}" stroke="${B_COL.ink}" stroke-width="1.6"/>`;
    // Inward gravity arrow
    const gx = ox + (cx - ox) * 0.45;
    const gy = oy + (cy - oy) * 0.45;
    body += `<line x1="${ox.toFixed(1)}" y1="${oy.toFixed(1)}" x2="${gx.toFixed(1)}" y2="${gy.toFixed(1)}" stroke="${B_COL.moves}" stroke-width="2.6"/>` +
      arrowHead(ox, oy, gx, gy, B_COL.moves, 8);
    // Tangent velocity arrow
    const tx = ox - Math.sin(ang) * 44;
    const ty = oy + Math.cos(ang) * 44;
    body += `<line x1="${ox.toFixed(1)}" y1="${oy.toFixed(1)}" x2="${tx.toFixed(1)}" y2="${ty.toFixed(1)}" stroke="${B_COL.given}" stroke-width="2.4"/>` +
      arrowHead(ox, oy, tx, ty, B_COL.given, 8);
    if (cfg.inwardLabel) body += `<text x="${(W - 14).toFixed(1)}" y="${(cy + 8).toFixed(1)}" text-anchor="end" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="${B_COL.moves}" style="${HALO}">${esc(cfg.inwardLabel)}</text>`;
    if (cfg.tangentLabel) body += `<text x="${clamp(tx + 8, 74, W - 74).toFixed(1)}" y="${clamp(ty - 8, 76, H - 20).toFixed(1)}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="${B_COL.given}" style="${HALO}">${esc(cfg.tangentLabel)}</text>`;
  } else if (cfg.mode === 'induction') {
    const magX = lerp(cfg.magnetStartX ?? 72, cfg.magnetEndX ?? 162, u);
    const cy = 158;
    // Bar magnet
    body += `<rect x="${magX.toFixed(1)}" y="${cy - 18}" width="44" height="36" rx="4" fill="${B_COL.moves}" fill-opacity="0.22" stroke="${B_COL.moves}" stroke-width="2"/>` +
      `<rect x="${(magX + 44).toFixed(1)}" y="${cy - 18}" width="44" height="36" rx="4" fill="${B_COL.given}" fill-opacity="0.22" stroke="${B_COL.given}" stroke-width="2"/>` +
      `<text x="${(magX + 22).toFixed(1)}" y="${cy + 4}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="12" font-weight="700" fill="${B_COL.moves}">S</text>` +
      `<text x="${(magX + 66).toFixed(1)}" y="${cy + 4}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="12" font-weight="700" fill="${B_COL.given}">N</text>`;
    // Solenoid coil
    for (let i = 0; i < 5; i++) {
      const cx = 278 + i * 16;
      body += `<ellipse cx="${cx}" cy="${cy}" rx="9" ry="34" fill="none" stroke="${B_COL.ink}" stroke-width="2.2"/>`;
    }
    const induced = Math.abs((cfg.magnetEndX ?? 162) - (cfg.magnetStartX ?? 72)) > 4;
    const meterCol = induced ? B_COL.proven : B_COL.muted;
    body += `<rect x="272" y="214" width="116" height="26" rx="13" fill="${B_COL.paper}" stroke="${meterCol}" stroke-width="1.8"/>` +
      `<text x="330" y="231" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="${meterCol}">${esc(cfg.meterLabel || (induced ? 'Current flows!' : '0 A (still)'))}</text>`;
  } else {
    // Earth axial tilt / Sun rays / tidal bulges
    const ex = 278, ey = 158, er = 44;
    // Incoming sun rays from left
    for (let ry = 112; ry <= 204; ry += 23) {
      const rx2 = lerp(70, ex - er - 14, u);
      body += `<line x1="46" y1="${ry}" x2="${rx2.toFixed(1)}" y2="${ry}" stroke="${B_COL.stays}" stroke-width="2.2"/>` +
        arrowHead(46, ry, rx2, ry, B_COL.stays, 7);
    }
    if (cfg.showTideBulges) {
      body += `<ellipse cx="${ex}" cy="${ey}" rx="${er + 18}" ry="${er - 3}" fill="${B_COL.given}" fill-opacity="0.20" stroke="${B_COL.given}" stroke-width="1.8"/>`;
    }
    body += `<circle cx="${ex}" cy="${ey}" r="${er}" fill="${B_COL.paper}" stroke="${B_COL.ink}" stroke-width="2.2"/>`;
    // Tilted 23.5 deg axis
    const tiltRad = ((cfg.tiltDeg ?? 23.5) * Math.PI) / 180;
    const ax = Math.sin(tiltRad) * (er + 18);
    const ay = Math.cos(tiltRad) * (er + 18);
    body += `<line x1="${(ex - ax).toFixed(1)}" y1="${(ey + ay).toFixed(1)}" x2="${(ex + ax).toFixed(1)}" y2="${(ey - ay).toFixed(1)}" stroke="${B_COL.moves}" stroke-width="2.2" stroke-dasharray="5 3"/>` +
      `<text x="48" y="96" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="${B_COL.staysText}">${esc(cfg.rayLabel || 'Parallel sunlight')}</text>` +
      `<text x="${ex}" y="${ey + er + 32}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="${B_COL.ink}">${esc(cfg.earthLabel || '23.5° axial tilt')}</text>`;
  }

  return svgWrap(W, H, cfg.ariaLabel || 'Field and orbital geometry diagram', cfg.banner, cfg.badges, body);
}

// 8. Nuclear & Quantum Spectrum (photoelectric threshold bar OR half-life decay bars)
export function drawNuclearSpectrum(cfg = {}, pose = { eased: 1 }) {
  const W = 440, H = 264;
  const u = clamp01(pose?.eased ?? 1);
  let body = '';

  if (cfg.mode === 'photoelectric') {
    const threshY = 144;
    body += `<line x1="48" y1="${threshY}" x2="${W - 48}" y2="${threshY}" stroke="${B_COL.stays}" stroke-width="2.2" stroke-dasharray="6 4"/>` +
      `<text x="${W - 50}" y="${threshY - 7}" text-anchor="end" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="${B_COL.staysText}">${esc(cfg.thresholdLabel || 'Threshold hf₀ (work function)')}</text>`;
    const photons = cfg.photons || [
      { label: 'Bright Red', energy: 0.68, role: 'moves', result: '0 e⁻' },
      { label: 'Dim Violet', energy: 1.32, role: 'proven', result: 'e⁻ ejected!' },
    ];
    photons.forEach((p, idx) => {
      const cx = 136 + idx * 168;
      const barH = clamp01((p.energy || 0.5) / 1.6) * 116 * (0.25 + 0.75 * u);
      const baseY = 220;
      const col = roleColor(p.role, B_COL.given);
      body += `<rect x="${cx - 34}" y="${(baseY - barH).toFixed(1)}" width="68" height="${barH.toFixed(1)}" rx="6" fill="${col}" fill-opacity="0.22" stroke="${col}" stroke-width="2.2"/>` +
        `<text x="${cx}" y="${(baseY - barH - 8).toFixed(1)}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="${col}" style="${HALO}">${esc(p.result)}</text>` +
        `<text x="${cx}" y="${baseY + 18}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" font-weight="600" fill="${B_COL.ink}">${esc(p.label)}</text>`;
    });
  } else {
    // Radioactive half-life bars (exact halving at each t½)
    const bars = cfg.bars || [
      { label: '0 t½', value: 100, role: 'given' },
      { label: '1 t½', value: 50, role: 'moves' },
      { label: '2 t½', value: 25, role: 'moves' },
      { label: '3 t½', value: 12.5, role: 'proven' },
    ];
    const maxV = Math.max(1, bars[0]?.value || 100);
    const baseY = 218, maxH = 122;
    const slotW = (W - 76) / Math.max(1, bars.length);
    body += `<line x1="38" y1="${baseY}" x2="${W - 38}" y2="${baseY}" stroke="${B_COL.ink}" stroke-width="1.6"/>`;
    bars.forEach((b, i) => {
      const p = clamp01(u * bars.length - i * 0.65);
      const h = (b.value / maxV) * maxH * (0.2 + 0.8 * p);
      const bx = 46 + i * slotW;
      const bw = Math.max(28, slotW - 18);
      const col = roleColor(b.role, B_COL.given);
      body += `<rect x="${bx.toFixed(1)}" y="${(baseY - h).toFixed(1)}" width="${bw.toFixed(1)}" height="${h.toFixed(1)}" rx="5" fill="${col}" fill-opacity="0.24" stroke="${col}" stroke-width="2"/>` +
        `<text x="${(bx + bw / 2).toFixed(1)}" y="${(baseY - h - 7).toFixed(1)}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="${col}" style="${HALO}">${esc(b.valueLabel || fmtNum(b.value))}</text>` +
        `<text x="${(bx + bw / 2).toFixed(1)}" y="${baseY + 18}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" font-weight="600" fill="${B_COL.ink}">${esc(b.label)}</text>`;
    });
  }
  return svgWrap(W, H, cfg.ariaLabel || 'Quantum and nuclear diagram', cfg.banner, cfg.badges, body);
}

export const PHYS_BOARD_DIAGRAM_PRIMITIVES = Object.freeze({
  freeBody: drawFreeBody,
  energySankey: drawEnergySankey,
  motionGraph: drawMotionGraph,
  rayBench: drawRayBench,
  circuitLoop: drawCircuitLoop,
  waveDiagram: drawWaveDiagram,
  fieldLines: drawFieldLines,
  nuclearSpectrum: drawNuclearSpectrum,
});
