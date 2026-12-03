// engine/chem_board_diagrams.js — 8 pure-leaf Byrne paper-and-ink 2D SVG diagram renderers for Chemistry boards.
// Zero DOM, zero Three.js, zero Node built-ins: pure functions of (cfg, pose) for deterministic ?render & live scrubbing.

import { B_COL, roleColor, fmtNum, esc, HALO, svgWrap, clamp, clamp01, lerp } from './board_diagrams.js';

// 1. Bohr Atom & Ion Accounting (nucleus Z p+, N n0, concentric shells, valence highlight & charge ledger)
export function drawBohrAtom(cfg = {}, pose = { eased: 1 }) {
  const W = 440, H = 264;
  const u = clamp01(pose?.eased ?? 1);
  const cx = 148, cy = 156;
  const shells = cfg.shells || [2, 8, 1];
  const maxR = 76;
  let body = '';

  // Concentric electron shells
  shells.forEach((count, sIdx) => {
    const r = 32 + sIdx * ((maxR - 32) / Math.max(1, shells.length - 1));
    const isValence = sIdx === shells.length - 1;
    const strokeCol = isValence && cfg.highlightValence ? B_COL.moves : B_COL.faint;
    body += `<circle cx="${cx}" cy="${cy}" r="${r.toFixed(1)}" fill="none" stroke="${strokeCol}" stroke-width="${isValence ? 1.8 : 1.3}" stroke-dasharray="${isValence ? '4 3' : 'none'}"/>`;
    const visible = Math.round(lerp(Math.max(1, count - 1), count, u));
    for (let k = 0; k < visible; k++) {
      const ang = -Math.PI / 2 + (k / Math.max(1, count)) * Math.PI * 2;
      const ex = cx + Math.cos(ang) * r;
      const ey = cy + Math.sin(ang) * r;
      const eCol = isValence && cfg.highlightValence ? B_COL.moves : B_COL.given;
      body += `<circle cx="${ex.toFixed(1)}" cy="${ey.toFixed(1)}" r="4.5" fill="${eCol}" stroke="${B_COL.surf}" stroke-width="1.2"/>`;
    }
  });

  // Central nucleus
  body += `<circle cx="${cx}" cy="${cy}" r="18" fill="${B_COL.paper}" stroke="${B_COL.stays}" stroke-width="2.4"/>` +
    `<text x="${cx}" y="${cy + 4}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="11.5" font-weight="700" fill="${B_COL.ink}">${esc(cfg.symbol || 'Al³⁺')}</text>`;

  // Right-side accounting ledger
  const rows = cfg.ledger || [
    { label: 'Protons (Z)', value: `${cfg.protons ?? 13} p⁺`, role: 'stays' },
    { label: 'Neutrons (N)', value: `${cfg.neutrons ?? 14} n⁰`, role: 'given' },
    { label: 'Electrons', value: `${cfg.electrons ?? 10} e⁻`, role: 'moves' },
    { label: 'Net charge', value: cfg.chargeText || '+3', role: 'proven' },
  ];
  rows.forEach((row, i) => {
    const ry = 88 + i * 38;
    const col = roleColor(row.role, B_COL.ink);
    body += `<rect x="252" y="${ry}" width="166" height="30" rx="6" fill="${B_COL.paper}" stroke="${col}" stroke-width="1.5"/>` +
      `<text x="262" y="${ry + 19}" font-family="ui-monospace, monospace" font-size="10" font-weight="600" fill="${B_COL.muted}">${esc(row.label)}</text>` +
      `<text x="408" y="${ry + 19}" text-anchor="end" font-family="ui-monospace, monospace" font-size="11" font-weight="700" fill="${col}">${esc(row.value)}</text>`;
  });

  return svgWrap(W, H, cfg.ariaLabel || 'Bohr atom and ion accounting diagram', cfg.banner, cfg.badges, body);
}

// 2. Reaction Balance & Atom Inventory (left/right molecule clusters + per-element count bars)
export function drawReactionBalance(cfg = {}, pose = { eased: 1 }) {
  const W = 440, H = 264;
  const u = clamp01(pose?.eased ?? 1);
  let body = '';

  const renderSide = (groups, startX, endX, yMid) => {
    const span = endX - startX;
    const slotW = span / Math.max(1, groups.length);
    groups.forEach((g, gi) => {
      const gx = startX + slotW * (gi + 0.5);
      const count = g.count ?? 1;
      const col = roleColor(g.role, B_COL.given);
      for (let c = 0; c < count; c++) {
        const cy = yMid - ((count - 1) * 24) / 2 + c * 24;
        const atoms = g.atoms || [{ r: 8, role: g.role || 'given', dx: 0, dy: 0 }];
        atoms.forEach(a => {
          const ac = roleColor(a.role, col);
          body += `<circle cx="${(gx + (a.dx || 0)).toFixed(1)}" cy="${(cy + (a.dy || 0)).toFixed(1)}" r="${a.r || 7}" fill="${ac}" fill-opacity="0.28" stroke="${ac}" stroke-width="2"/>`;
        });
      }
      if (g.label) {
        body += `<text x="${gx.toFixed(1)}" y="${yMid + 46}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="11" font-weight="700" fill="${col}" style="${HALO}">${esc(g.label)}</text>`;
      }
    });
  };

  renderSide(cfg.left || [], 26, 190, 124);
  body += `<text x="220" y="130" text-anchor="middle" font-family="ui-monospace, monospace" font-size="22" font-weight="700" fill="${B_COL.ink}">${esc(cfg.arrow || '→')}</text>`;
  renderSide(cfg.right || [], 250, 414, 124);

  // Atom inventory ledger strip at bottom
  const inv = cfg.inventory || [];
  if (inv.length) {
    const slot = (W - 44) / inv.length;
    inv.forEach((item, idx) => {
      const bx = 22 + idx * slot + 4;
      const bw = slot - 8;
      const ok = item.left === item.right;
      const col = ok ? B_COL.proven : B_COL.moves;
      body += `<rect x="${bx.toFixed(1)}" y="198" width="${bw.toFixed(1)}" height="42" rx="8" fill="${B_COL.paper}" stroke="${col}" stroke-width="1.6" opacity="${(0.3 + 0.7 * u).toFixed(2)}"/>` +
        `<text x="${(bx + bw / 2).toFixed(1)}" y="216" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="${B_COL.ink}">${esc(item.element)}</text>` +
        `<text x="${(bx + bw / 2).toFixed(1)}" y="232" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="${col}">${esc(`${item.left} L · ${item.right} R`)}</text>`;
    });
  }

  return svgWrap(W, H, cfg.ariaLabel || 'Chemical reaction balance diagram', cfg.banner, cfg.badges, body);
}

// 3. Enthalpy Profile (reactants -> activation peak -> products, +E_break vs -E_make, optional catalyst path)
export function drawEnthalpyProfile(cfg = {}, pose = { eased: 1 }) {
  const W = 440, H = 264;
  const u = clamp01(pose?.eased ?? 1);
  const x0 = 56, x1 = 408, y0 = 222, y1 = 76;
  const rY = cfg.reactantY ?? 150;
  const pY = cfg.productY ?? (cfg.exo === false ? 114 : 190);
  const peakY = cfg.peakY ?? 94;
  const catY = cfg.catalystPeakY ?? 124;

  let body = `<line x1="${x0}" y1="${y0}" x2="${x1}" y2="${y0}" stroke="${B_COL.ink}" stroke-width="1.8"/>` +
    `<line x1="${x0}" y1="${y0}" x2="${x0}" y2="${y1}" stroke="${B_COL.ink}" stroke-width="1.8"/>` +
    `<text x="${x1}" y="${y0 + 20}" text-anchor="end" font-family="ui-monospace, monospace" font-size="10" fill="${B_COL.muted}">Reaction progress</text>` +
    `<text x="${x0 - 6}" y="${y1 - 6}" font-family="ui-monospace, monospace" font-size="10" fill="${B_COL.muted}">Energy</text>`;

  // Reactant & product shelves
  body += `<line x1="72" y1="${rY}" x2="148" y2="${rY}" stroke="${B_COL.given}" stroke-width="3"/>` +
    `<text x="110" y="${rY - 9}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="${B_COL.given}" style="${HALO}">${esc(cfg.reactantLabel || 'Reactants')}</text>` +
    `<line x1="316" y1="${pY}" x2="394" y2="${pY}" stroke="${B_COL.proven}" stroke-width="3"/>` +
    `<text x="396" y="${pY > rY ? pY + 15 : pY - 9}" text-anchor="end" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="${B_COL.proven}" style="${HALO}">${esc(cfg.productLabel || 'Products')}</text>`;

  // Uncatalysed activation hill
  const curPeakY = lerp(rY, peakY, u);
  body += `<path d="M 148 ${rY} C 194 ${rY}, 198 ${curPeakY.toFixed(1)}, 232 ${curPeakY.toFixed(1)} C 266 ${curPeakY.toFixed(1)}, 274 ${pY}, 316 ${pY}" fill="none" stroke="${B_COL.moves}" stroke-width="2.6"/>`;

  // Optional dashed catalyst lower hill
  if (cfg.showCatalyst) {
    const curCatY = lerp(rY, catY, u);
    body += `<path d="M 148 ${rY} C 194 ${rY}, 202 ${curCatY.toFixed(1)}, 232 ${curCatY.toFixed(1)} C 262 ${curCatY.toFixed(1)}, 274 ${pY}, 316 ${pY}" fill="none" stroke="${B_COL.proven}" stroke-width="2.4" stroke-dasharray="6 4"/>` +
      `<text x="232" y="${(curCatY + 15).toFixed(1)}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10" font-weight="700" fill="${B_COL.proven}" style="${HALO}">${esc(cfg.catalystLabel || 'With catalyst (lower Ea)')}</text>`;
  }

  // Ea & ΔH vertical callout brackets
  body += `<line x1="232" y1="${rY}" x2="232" y2="${curPeakY.toFixed(1)}" stroke="${B_COL.moves}" stroke-width="1.6" stroke-dasharray="4 3"/>` +
    `<text x="232" y="${(curPeakY - 8).toFixed(1)}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="${B_COL.moves}" style="${HALO}">${esc(cfg.eaLabel || '+E_break (absorbs)')}</text>`;

  const dhCol = pY > rY ? B_COL.proven : B_COL.moves;
  body += `<line x1="148" y1="${rY}" x2="316" y2="${rY}" stroke="${B_COL.faint}" stroke-width="1.2" stroke-dasharray="4 4"/>` +
    `<line x1="306" y1="${rY}" x2="306" y2="${pY}" stroke="${dhCol}" stroke-width="2.4"/>` +
    `<text x="298" y="${((rY + pY) / 2 + 4).toFixed(1)}" text-anchor="end" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="${dhCol}" style="${HALO}">${esc(cfg.dhLabel || 'ΔH')}</text>`;

  return svgWrap(W, H, cfg.ariaLabel || 'Reaction enthalpy profile', cfg.banner, cfg.badges, body);
}

// 4. Particle Box (side-by-side chambers for compression P*V=const, dissolving, or strong vs weak acid)
export function drawParticleBox(cfg = {}, pose = { eased: 1 }) {
  const W = 440, H = 264;
  const u = clamp01(pose?.eased ?? 1);
  const boxes = cfg.boxes || [
    { label: 'Before', count: 8, role: 'given', pistonFrac: 0.1 },
    { label: 'After', count: 8, role: 'moves', pistonFrac: 0.5 },
  ];
  let body = '';

  const bw = 166, bh = 128, topY = 82;
  boxes.slice(0, 2).forEach((b, idx) => {
    const bx = idx === 0 ? 34 : 240;
    const col = roleColor(b.role, B_COL.given);
    const pistonFrac = clamp(lerp(b.fromPistonFrac ?? b.pistonFrac ?? 0, b.pistonFrac ?? 0, u), 0, 0.58);
    const py = topY + pistonFrac * bh;

    body += `<rect x="${bx}" y="${topY}" width="${bw}" height="${bh}" rx="6" fill="${B_COL.paper}" stroke="${B_COL.ink}" stroke-width="2"/>`;
    if (pistonFrac > 0.01) {
      body += `<rect x="${bx + 2}" y="${topY + 2}" width="${bw - 4}" height="${(py - topY).toFixed(1)}" fill="${B_COL.faint}"/>` +
        `<line x1="${bx}" y1="${py.toFixed(1)}" x2="${bx + bw}" y2="${py.toFixed(1)}" stroke="${B_COL.ink}" stroke-width="3.2"/>`;
    }

    const availH = Math.max(24, topY + bh - py - 16);
    const n = Math.max(1, b.count ?? 8);
    const cols = Math.min(4, Math.ceil(Math.sqrt(n)));
    const rows = Math.ceil(n / cols);
    for (let k = 0; k < n; k++) {
      const c = k % cols;
      const r = Math.floor(k / cols);
      const px = bx + 20 + ((c + 0.5) / cols) * (bw - 40);
      const pty = py + 10 + ((r + 0.5) / rows) * (availH - 8);
      const isSplit = b.splitCount && k < b.splitCount;
      const pCol = isSplit ? B_COL.moves : col;
      body += `<circle cx="${px.toFixed(1)}" cy="${pty.toFixed(1)}" r="5.2" fill="${pCol}" fill-opacity="0.3" stroke="${pCol}" stroke-width="1.8"/>`;
      if (b.bonded && !isSplit) {
        body += `<circle cx="${(px + 8).toFixed(1)}" cy="${pty.toFixed(1)}" r="4.2" fill="${B_COL.stays}" fill-opacity="0.3" stroke="${B_COL.stays}" stroke-width="1.6"/>`;
      }
    }
    body += `<text x="${(bx + bw / 2).toFixed(1)}" y="${topY + bh + 18}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="11" font-weight="700" fill="${col}">${esc(b.label)}</text>`;
    if (b.sub) {
      body += `<text x="${(bx + bw / 2).toFixed(1)}" y="${topY + bh + 34}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10" fill="${B_COL.muted}">${esc(b.sub)}</text>`;
    }
  });

  if (boxes.length >= 2) {
    body += `<text x="220" y="150" text-anchor="middle" font-family="ui-monospace, monospace" font-size="18" font-weight="700" fill="${B_COL.ink}">${esc(cfg.midSymbol || '→')}</text>`;
  }

  return svgWrap(W, H, cfg.ariaLabel || 'Particle chamber diagram', cfg.banner, cfg.badges, body);
}

// 5. Logarithmic pH Ladder & Titration Curve (10x steps or S-curve with equivalence point)
export function drawPhTitration(cfg = {}, pose = { eased: 1 }) {
  const W = 440, H = 264;
  const u = clamp01(pose?.eased ?? 1);
  let body = '';

  if (cfg.mode === 'ladder') {
    const x0 = 42, x1 = 398, cy = 148;
    const minPh = cfg.minPh ?? 1, maxPh = cfg.maxPh ?? 13;
    const px = v => x0 + ((v - minPh) / Math.max(1e-6, maxPh - minPh)) * (x1 - x0);
    body += `<line x1="${x0}" y1="${cy}" x2="${x1}" y2="${cy}" stroke="${B_COL.ink}" stroke-width="2.2"/>`;
    for (const t of (cfg.ticks || [1, 3, 5, 7, 8.2, 11, 13])) {
      const tx = px(t);
      const isNeutral = Math.abs(t - 7) < 0.05;
      body += `<line x1="${tx.toFixed(1)}" y1="${cy - 8}" x2="${tx.toFixed(1)}" y2="${cy + 8}" stroke="${isNeutral ? B_COL.proven : B_COL.ink}" stroke-width="${isNeutral ? 2.4 : 1.4}"/>` +
        `<text x="${tx.toFixed(1)}" y="${cy + 24}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" font-weight="${isNeutral ? 700 : 500}" fill="${isNeutral ? B_COL.proven : B_COL.ink}">${esc(fmtNum(t))}</text>`;
    }
    if (cfg.fromPh != null && cfg.toPh != null) {
      const ax = px(cfg.fromPh), bx = px(cfg.toPh), mx = (ax + bx) / 2;
      body += `<path d="M ${ax.toFixed(1)} ${cy - 12} Q ${mx.toFixed(1)} ${cy - 54} ${bx.toFixed(1)} ${cy - 12}" fill="none" stroke="${B_COL.moves}" stroke-width="2.6" opacity="${(0.3 + 0.7 * u).toFixed(2)}"/>` +
        `<text x="${mx.toFixed(1)}" y="${cy - 44}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="11" font-weight="700" fill="${B_COL.moves}" style="${HALO}">${esc(cfg.jumpLabel || '10× per pH unit')}</text>`;
    }
    body += `<text x="${x0}" y="${cy + 46}" font-family="ui-monospace, monospace" font-size="10.5" fill="${B_COL.moves}">Acidic (more H⁺)</text>` +
      `<text x="${px(7).toFixed(1)}" y="${cy + 46}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="${B_COL.proven}">Neutral 7</text>` +
      `<text x="${x1}" y="${cy + 46}" text-anchor="end" font-family="ui-monospace, monospace" font-size="10.5" fill="${B_COL.given}">Alkaline (more OH⁻)</text>`;
  } else {
    // S-shaped titration curve
    const x0 = 56, x1 = 404, y0 = 218, y1 = 78;
    const eqV = cfg.eqVol ?? 25, maxV = cfg.maxVol ?? 50;
    const px = v => x0 + (v / maxV) * (x1 - x0);
    const py = ph => y0 - (ph / 14) * (y0 - y1);
    body += `<line x1="${x0}" y1="${y0}" x2="${x1}" y2="${y0}" stroke="${B_COL.ink}" stroke-width="1.8"/>` +
      `<line x1="${x0}" y1="${y0}" x2="${x0}" y2="${y1}" stroke="${B_COL.ink}" stroke-width="1.8"/>` +
      `<line x1="${x0}" y1="${py(7).toFixed(1)}" x2="${x1}" y2="${py(7).toFixed(1)}" stroke="${B_COL.faint}" stroke-width="1.3" stroke-dasharray="4 4"/>` +
      `<text x="${x1}" y="${y0 + 20}" text-anchor="end" font-family="ui-monospace, monospace" font-size="10" fill="${B_COL.muted}">Base added (cm³)</text>` +
      `<text x="${x0 - 8}" y="${y1 - 4}" font-family="ui-monospace, monospace" font-size="10" fill="${B_COL.muted}">pH</text>`;
    const pts = [];
    const steps = 60;
    const drawSteps = Math.max(4, Math.round(lerp(8, steps, u)));
    for (let i = 0; i <= drawSteps; i++) {
      const v = (i / steps) * maxV;
      const ph = 7 + 5.6 * Math.tanh((v - eqV) / 3.2);
      pts.push(`${i === 0 ? 'M' : 'L'} ${px(v).toFixed(1)} ${py(ph).toFixed(1)}`);
    }
    body += `<path d="${pts.join(' ')}" fill="none" stroke="${B_COL.given}" stroke-width="2.8"/>` +
      `<circle cx="${px(eqV).toFixed(1)}" cy="${py(7).toFixed(1)}" r="5.5" fill="${B_COL.proven}" stroke="${B_COL.surf}" stroke-width="1.6"/>` +
      `<text x="${(px(eqV) + 10).toFixed(1)}" y="${(py(7) + 4).toFixed(1)}" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="${B_COL.proven}" style="${HALO}">${esc(cfg.eqLabel || `Equivalence (${eqV} cm³, pH 7)`)}</text>`;
  }
  return svgWrap(W, H, cfg.ariaLabel || 'pH and titration diagram', cfg.banner, cfg.badges, body);
}

// 6. Electrochemical Cell (two beakers, external wire with e⁻, salt bridge with ions)
export function drawElectroCell(cfg = {}, pose = { eased: 1 }) {
  const W = 440, H = 264;
  const u = clamp01(pose?.eased ?? 1);
  let body = '';

  // Two beakers
  body += `<rect x="44" y="138" width="126" height="86" rx="6" fill="${B_COL.given}" fill-opacity="0.10" stroke="${B_COL.ink}" stroke-width="2"/>` +
    `<rect x="270" y="138" width="126" height="86" rx="6" fill="${B_COL.proven}" fill-opacity="0.10" stroke="${B_COL.ink}" stroke-width="2"/>`;
  // Electrodes
  body += `<rect x="76" y="114" width="22" height="90" rx="3" fill="${B_COL.moves}" fill-opacity="0.25" stroke="${B_COL.moves}" stroke-width="2"/>` +
    `<rect x="342" y="114" width="22" height="90" rx="3" fill="${B_COL.given}" fill-opacity="0.25" stroke="${B_COL.given}" stroke-width="2"/>` +
    `<text x="87" y="238" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="${B_COL.moves}">${esc(cfg.anodeLabel || 'Zn anode (loses e⁻)')}</text>` +
    `<text x="353" y="238" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="${B_COL.given}">${esc(cfg.cathodeLabel || 'Cu cathode (gains e⁻)')}</text>`;

  // External wire with moving electrons
  body += `<path d="M 87 114 L 87 82 L 353 82 L 353 114" fill="none" stroke="${B_COL.ink}" stroke-width="2.2"/>`;
  const ex = lerp(114, 326, u);
  body += `<circle cx="${ex.toFixed(1)}" cy="82" r="5" fill="${B_COL.moves}" stroke="${B_COL.surf}" stroke-width="1.4"/>` +
    `<text x="220" y="74" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="${B_COL.moves}" style="${HALO}">${esc(cfg.wireLabel || 'e⁻ travel ONLY through wire →')}</text>`;

  // Salt bridge with migrating ions
  body += `<path d="M 142 162 L 142 126 L 298 126 L 298 162" fill="none" stroke="${B_COL.stays}" stroke-width="11" stroke-linecap="round" opacity="0.35"/>` +
    `<path d="M 142 162 L 142 126 L 298 126 L 298 162" fill="none" stroke="${B_COL.staysText}" stroke-width="1.8"/>` +
    `<text x="220" y="121" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10" font-weight="700" fill="${B_COL.ink}" style="${HALO}">${esc(cfg.bridgeLabel || 'Salt bridge: IONS move (NO e⁻)')}</text>`;

  return svgWrap(W, H, cfg.ariaLabel || 'Electrochemical cell diagram', cfg.banner, cfg.badges, body);
}

// 7. Periodic Trend & Ionization Energy Cliff (atomic radius shrinking across period OR successive IE jump)
export function drawPeriodicTrend(cfg = {}, pose = { eased: 1 }) {
  const W = 440, H = 264;
  const u = clamp01(pose?.eased ?? 1);
  let body = '';

  if (cfg.mode === 'radii') {
    const atoms = cfg.atoms || [
      { sym: 'Li', r: 38, z: '3 p⁺', role: 'given' },
      { sym: 'Be', r: 30, z: '4 p⁺', role: 'given' },
      { sym: 'B', r: 24, z: '5 p⁺', role: 'moves' },
      { sym: 'C', r: 20, z: '6 p⁺', role: 'moves' },
      { sym: 'F', r: 15, z: '9 p⁺', role: 'proven' },
    ];
    const slot = (W - 60) / atoms.length;
    atoms.forEach((a, i) => {
      const cx = 30 + slot * (i + 0.5);
      const cy = 152;
      const rad = lerp(atoms[0].r, a.r, u);
      const col = roleColor(a.role, B_COL.given);
      body += `<circle cx="${cx.toFixed(1)}" cy="${cy}" r="${rad.toFixed(1)}" fill="${col}" fill-opacity="0.20" stroke="${col}" stroke-width="2.2"/>` +
        `<text x="${cx.toFixed(1)}" y="${cy + 4}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="11.5" font-weight="700" fill="${B_COL.ink}">${esc(a.sym)}</text>` +
        `<text x="${cx.toFixed(1)}" y="218" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10" font-weight="600" fill="${col}">${esc(a.z)}</text>`;
    });
    body += `<text x="220" y="244" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="${B_COL.proven}">${esc(cfg.footerLabel || 'Same shell · stronger nuclear pull shrinks radius →')}</text>`;
  } else {
    // Successive IE cliff bars
    const bars = cfg.bars || [
      { label: '1st e⁻', value: 496, role: 'given', note: 'valence' },
      { label: '2nd e⁻', value: 4562, role: 'moves', note: 'core cliff' },
      { label: '3rd e⁻', value: 6910, role: 'moves', note: 'core' },
    ];
    const maxV = Math.max(1, ...bars.map(b => b.value));
    const baseY = 216, maxH = 124;
    const slot = (W - 88) / Math.max(1, bars.length);
    body += `<line x1="40" y1="${baseY}" x2="${W - 40}" y2="${baseY}" stroke="${B_COL.ink}" stroke-width="1.6"/>`;
    bars.forEach((b, i) => {
      const h = clamp01(b.value / maxV) * maxH * (0.2 + 0.8 * u);
      const bx = 56 + i * slot;
      const bw = Math.max(36, slot - 28);
      const col = roleColor(b.role, B_COL.given);
      body += `<rect x="${bx.toFixed(1)}" y="${(baseY - h).toFixed(1)}" width="${bw.toFixed(1)}" height="${h.toFixed(1)}" rx="5" fill="${col}" fill-opacity="0.24" stroke="${col}" stroke-width="2.2"/>` +
        `<text x="${(bx + bw / 2).toFixed(1)}" y="${(baseY - h - 8).toFixed(1)}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="${col}" style="${HALO}">${esc(`${b.value} kJ`)}</text>` +
        `<text x="${(bx + bw / 2).toFixed(1)}" y="${baseY + 18}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" font-weight="600" fill="${B_COL.ink}">${esc(b.label)}</text>`;
    });
  }
  return svgWrap(W, H, cfg.ariaLabel || 'Periodic trend diagram', cfg.banner, cfg.badges, body);
}

// 8. Carbon Skeleton & Functional Groups (structural isomers OR condensation H2O removal)
export function drawCarbonSkeleton(cfg = {}, pose = { eased: 1 }) {
  const W = 440, H = 264;
  const u = clamp01(pose?.eased ?? 1);
  let body = '';

  if (cfg.mode === 'condensation') {
    // Carboxylic acid + alcohol -> ester + H2O
    body += `<rect x="28" y="106" width="126" height="58" rx="8" fill="${B_COL.given}" fill-opacity="0.14" stroke="${B_COL.given}" stroke-width="2"/>` +
      `<text x="91" y="139" text-anchor="middle" font-family="ui-monospace, monospace" font-size="11.5" font-weight="700" fill="${B_COL.given}">CH₃CO–OH</text>` +
      `<text x="172" y="139" text-anchor="middle" font-family="ui-monospace, monospace" font-size="16" font-weight="700" fill="${B_COL.ink}">+</text>` +
      `<rect x="190" y="106" width="120" height="58" rx="8" fill="${B_COL.moves}" fill-opacity="0.14" stroke="${B_COL.moves}" stroke-width="2"/>` +
      `<text x="250" y="139" text-anchor="middle" font-family="ui-monospace, monospace" font-size="11.5" font-weight="700" fill="${B_COL.moves}">H–OC₂H₅</text>`;
    // Removed H2O pill
    const hy = lerp(136, 208, u);
    body += `<rect x="326" y="${(hy - 18).toFixed(1)}" width="86" height="36" rx="18" fill="${B_COL.proven}" fill-opacity="0.22" stroke="${B_COL.proven}" stroke-width="2"/>` +
      `<text x="369" y="${(hy + 4).toFixed(1)}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="11.5" font-weight="700" fill="${B_COL.proven}">+ H₂O</text>` +
      `<text x="220" y="246" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="${B_COL.ink}">${esc(cfg.footerLabel || '60 g + 46 g = 88 g ester + 18 g H₂O (106 g = 106 g)')}</text>`;
  } else {
    // Straight n-butane vs branched isobutane (same C4H10 formula, different shape & boiling point)
    // Left box: n-butane (4 C chain)
    body += `<rect x="24" y="80" width="186" height="148" rx="8" fill="${B_COL.paper}" stroke="${B_COL.given}" stroke-width="1.8"/>`;
    const nPts = [[54, 150], [94, 128], [134, 150], [174, 128]];
    for (let i = 0; i < nPts.length - 1; i++) {
      body += `<line x1="${nPts[i][0]}" y1="${nPts[i][1]}" x2="${nPts[i + 1][0]}" y2="${nPts[i + 1][1]}" stroke="${B_COL.given}" stroke-width="3"/>`;
    }
    nPts.forEach(([x, y]) => {
      body += `<circle cx="${x}" cy="${y}" r="11" fill="${B_COL.surf}" stroke="${B_COL.given}" stroke-width="2.2"/>` +
        `<text x="${x}" y="${y + 4}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="${B_COL.given}">C</text>`;
    });
    body += `<text x="117" y="196" text-anchor="middle" font-family="ui-monospace, monospace" font-size="11" font-weight="700" fill="${B_COL.given}">n-butane (chain)</text>` +
      `<text x="117" y="214" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10" fill="${B_COL.muted}">bp −0.5 °C · more contact</text>`;

    // Right box: isobutane (branched Y)
    body += `<rect x="230" y="80" width="186" height="148" rx="8" fill="${B_COL.paper}" stroke="${B_COL.moves}" stroke-width="1.8"/>`;
    const cx = 323, cy = 144;
    const bPts = [[cx - 44, cy + 16], [cx + 44, cy + 16], [cx, cy - 34]];
    bPts.forEach(([x, y]) => {
      body += `<line x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" stroke="${B_COL.moves}" stroke-width="3"/>`;
    });
    [[cx, cy], ...bPts].forEach(([x, y]) => {
      body += `<circle cx="${x}" cy="${y}" r="11" fill="${B_COL.surf}" stroke="${B_COL.moves}" stroke-width="2.2"/>` +
        `<text x="${x}" y="${y + 4}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="${B_COL.moves}">C</text>`;
    });
    body += `<text x="323" y="196" text-anchor="middle" font-family="ui-monospace, monospace" font-size="11" font-weight="700" fill="${B_COL.moves}">isobutane (branched)</text>` +
      `<text x="323" y="214" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10" fill="${B_COL.muted}">bp −11.7 °C · less contact</text>`;
  }

  return svgWrap(W, H, cfg.ariaLabel || 'Organic carbon skeleton diagram', cfg.banner, cfg.badges, body);
}

export const CHEM_BOARD_DIAGRAM_PRIMITIVES = Object.freeze({
  bohrAtom: drawBohrAtom,
  reactionBalance: drawReactionBalance,
  enthalpyProfile: drawEnthalpyProfile,
  particleBox: drawParticleBox,
  phTitration: drawPhTitration,
  electroCell: drawElectroCell,
  periodicTrend: drawPeriodicTrend,
  carbonSkeleton: drawCarbonSkeleton,
});
