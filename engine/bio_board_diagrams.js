// engine/bio_board_diagrams.js — 8 self-contained pure-leaf Biology SVG diagram primitives.
// Zero Three.js/WebGL, zero DOM, zero cross-subject imports (NEVER imports phys_board_diagrams or chem_board_diagrams).
// Reuses only shared Byrne palette/helpers from ./board_diagrams.js.

import { B_COL, HALO, esc, svgWrap, clamp01, lerp } from './board_diagrams.js';

function roleColor(role, fallback = B_COL.given) {
  if (role === 'given' || role === 'blue') return B_COL.given;
  if (role === 'moves' || role === 'red') return B_COL.moves;
  if (role === 'stays' || role === 'amber') return B_COL.staysText;
  if (role === 'proven' || role === 'green') return B_COL.proven;
  return fallback;
}

// 1. Logarithmic Biological Scale Ladder (0.1 nm atom -> 1 mm grain + M = I / A ruler)
export function drawScaleLadder(cfg = {}, pose = { eased: 1 }) {
  const W = 440, H = 264;
  const u = clamp01(pose?.eased ?? 1);
  const rungs = cfg.rungs || [
    { label: 'Atom', size: '0.1 nm', frac: 0.08, role: 'given' },
    { label: 'Virus', size: '100 nm', frac: 0.34, role: 'stays' },
    { label: 'Bacterium', size: '2 µm', frac: 0.58, role: 'moves' },
    { label: 'Plant cell', size: '50 µm', frac: 0.80, role: 'proven' },
    { label: 'Sand grain', size: '1 mm', frac: 0.96, role: 'given' },
  ];
  const x0 = 36, x1 = 404, cy = 148;
  let body = `<line x1="${x0}" y1="${cy}" x2="${x1}" y2="${cy}" stroke="${B_COL.ink}" stroke-width="2.4"/>`;
  rungs.forEach((r, idx) => {
    const px = x0 + r.frac * (x1 - x0);
    const col = roleColor(r.role, B_COL.given);
    const above = idx % 2 === 0;
    const rad = lerp(4, 7.5, u);
    body += `<line x1="${px.toFixed(1)}" y1="${cy - 10}" x2="${px.toFixed(1)}" y2="${cy + 10}" stroke="${col}" stroke-width="2"/>` +
      `<circle cx="${px.toFixed(1)}" cy="${cy}" r="${rad.toFixed(1)}" fill="${col}" stroke="${B_COL.surf}" stroke-width="1.6"/>` +
      `<text x="${px.toFixed(1)}" y="${above ? cy - 28 : cy + 32}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="${col}" style="${HALO}">${esc(r.label)}</text>` +
      `<text x="${px.toFixed(1)}" y="${above ? cy - 15 : cy + 46}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9.5" fill="${B_COL.muted}">${esc(r.size)}</text>`;
  });
  if (cfg.footerLabel) {
    body += `<text x="220" y="242" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="${B_COL.proven}">${esc(cfg.footerLabel)}</text>`;
  }
  return svgWrap(W, H, cfg.ariaLabel || 'Logarithmic biological scale ladder', cfg.banner, cfg.badges, body);
}

// 2. Membrane Flux (bilayer diffusion, equilibrium bounces, osmosis turgor vs plasmolysis, ATP active pump)
export function drawMembraneFlux(cfg = {}, pose = { eased: 1 }) {
  const W = 440, H = 264;
  const u = clamp01(pose?.eased ?? 1);
  let body = '';

  if (cfg.mode === 'cells') {
    // Side-by-side turgid vs plasmolysed plant cells
    const drawCell = (cx, label, sub, shrunk, col) => {
      const x = cx - 64, y = 96, w = 128, h = 104;
      const inset = shrunk ? lerp(8, 22, u) : 7;
      body += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="none" stroke="${B_COL.ink}" stroke-width="3"/>` +
        `<rect x="${(x + inset).toFixed(1)}" y="${(y + inset).toFixed(1)}" width="${(w - 2 * inset).toFixed(1)}" height="${(h - 2 * inset).toFixed(1)}" rx="6" fill="${col}" fill-opacity="0.16" stroke="${col}" stroke-width="2"/>` +
        `<ellipse cx="${cx}" cy="${y + h / 2}" rx="${(shrunk ? 24 : 38).toFixed(1)}" ry="${(shrunk ? 16 : 26).toFixed(1)}" fill="${B_COL.given}" fill-opacity="0.24" stroke="${B_COL.given}" stroke-width="1.6"/>` +
        `<text x="${cx}" y="${y + h / 2 + 4}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9.5" font-weight="700" fill="${B_COL.ink}">Vacuole</text>` +
        `<text x="${cx}" y="220" text-anchor="middle" font-family="ui-monospace, monospace" font-size="11" font-weight="700" fill="${col}">${esc(label)}</text>` +
        `<text x="${cx}" y="236" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9.5" fill="${B_COL.muted}">${esc(sub)}</text>`;
    };
    drawCell(116, cfg.leftLabel || 'Pure water: Turgid', cfg.leftSub || 'Water enters -> wall pushes back', false, B_COL.proven);
    drawCell(324, cfg.rightLabel || 'Salty water: Plasmolysed', cfg.rightSub || 'Water exits -> membrane pulls in', true, B_COL.moves);
    body += `<text x="220" y="152" text-anchor="middle" font-family="ui-monospace, monospace" font-size="14" font-weight="700" fill="${B_COL.muted}">vs</text>`;
    return svgWrap(W, H, cfg.ariaLabel || 'Osmosis plant cell turgor diagram', cfg.banner, cfg.badges, body);
  }

  // Bilayer membrane across middle (x = 220)
  const mx = 220;
  body += `<rect x="${mx - 10}" y="86" width="20" height="130" rx="6" fill="${B_COL.stays}" fill-opacity="0.22" stroke="${B_COL.staysText}" stroke-width="1.8" stroke-dasharray="4 3"/>` +
    `<text x="112" y="96" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="${B_COL.given}">${esc(cfg.leftLabel || 'High concentration')}</text>` +
    `<text x="328" y="96" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="${B_COL.moves}">${esc(cfg.rightLabel || 'Low concentration')}</text>`;

  const leftCount = cfg.leftCount ?? 10;
  const rightCount = cfg.rightCount ?? 3;
  for (let i = 0; i < leftCount; i++) {
    const px = 54 + (i % 4) * 34 + ((i % 2) * 8);
    const py = 116 + Math.floor(i / 4) * 28;
    body += `<circle cx="${px}" cy="${py}" r="5.2" fill="${B_COL.given}" fill-opacity="0.32" stroke="${B_COL.given}" stroke-width="1.7"/>`;
  }
  for (let i = 0; i < rightCount; i++) {
    const px = 270 + (i % 4) * 34 + ((i % 2) * 8);
    const py = 116 + Math.floor(i / 4) * 28;
    body += `<circle cx="${px}" cy="${py}" r="5.2" fill="${B_COL.moves}" fill-opacity="0.32" stroke="${B_COL.moves}" stroke-width="1.7"/>`;
  }

  if (cfg.mode === 'equilibrium') {
    const shift = lerp(-10, 10, u);
    body += `<line x1="${(182 + shift).toFixed(1)}" y1="138" x2="${(258 + shift).toFixed(1)}" y2="138" stroke="${B_COL.proven}" stroke-width="2.6"/>` +
      `<line x1="${(258 - shift).toFixed(1)}" y1="162" x2="${(182 - shift).toFixed(1)}" y2="162" stroke="${B_COL.proven}" stroke-width="2.6"/>` +
      `<text x="220" y="238" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="${B_COL.proven}">${esc(cfg.fluxLabel || 'Equal flux left <-> right (still moving, net = 0)')}</text>`;
  } else if (cfg.mode === 'active') {
    const px = lerp(180, 260, u);
    body += `<rect x="${mx - 16}" y="132" width="32" height="36" rx="8" fill="${B_COL.moves}" fill-opacity="0.22" stroke="${B_COL.moves}" stroke-width="2"/>` +
      `<circle cx="${px.toFixed(1)}" cy="150" r="6" fill="${B_COL.moves}"/>` +
      `<text x="220" y="124" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10" font-weight="700" fill="${B_COL.staysText}" style="${HALO}">ATP -> ADP + Pi</text>` +
      `<text x="220" y="238" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="${B_COL.moves}">${esc(cfg.fluxLabel || 'Pump moves ions LOW -> HIGH using ATP')}</text>`;
  } else {
    const px = lerp(168, 272, u);
    body += `<line x1="168" y1="150" x2="272" y2="150" stroke="${B_COL.proven}" stroke-width="2.8"/>` +
      `<circle cx="${px.toFixed(1)}" cy="150" r="5.5" fill="${B_COL.proven}"/>` +
      `<text x="220" y="238" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="${B_COL.proven}">${esc(cfg.fluxLabel || 'Net passive flow down gradient (no ATP)')}</text>`;
  }
  return svgWrap(W, H, cfg.ariaLabel || 'Membrane transport diagram', cfg.banner, cfg.badges, body);
}

// 3. Enzyme Curve & Active Site Shape (collision rise + active-site unfolding)
export function drawEnzymeCurve(cfg = {}, pose = { eased: 1 }) {
  const W = 440, H = 264;
  const u = clamp01(pose?.eased ?? 1);
  const x0 = 48, x1 = 276, y0 = 216, y1 = 84;
  const optX = x0 + (cfg.optFrac ?? 0.62) * (x1 - x0);

  let body = `<line x1="${x0}" y1="${y0}" x2="${x1}" y2="${y0}" stroke="${B_COL.ink}" stroke-width="1.8"/>` +
    `<line x1="${x0}" y1="${y0}" x2="${x0}" y2="${y1}" stroke="${B_COL.ink}" stroke-width="1.8"/>` +
    `<text x="${x1}" y="${y0 + 18}" text-anchor="end" font-family="ui-monospace, monospace" font-size="9.5" fill="${B_COL.muted}">${esc(cfg.xLabel || 'Temperature (°C)')}</text>` +
    `<text x="${x0 - 6}" y="${y1 - 6}" font-family="ui-monospace, monospace" font-size="9.5" fill="${B_COL.muted}">Rate</text>`;

  const pts = [];
  const N = 48;
  const drawN = Math.max(4, Math.round(lerp(8, N, u)));
  for (let i = 0; i <= drawN; i++) {
    const f = i / N;
    const x = x0 + f * (x1 - x0);
    const optF = cfg.optFrac ?? 0.62;
    const rate = f <= optF
      ? Math.pow(f / optF, 1.45)
      : Math.max(0, 1 - Math.pow((f - optF) / Math.max(0.08, 0.92 - optF), 1.9));
    const y = y0 - rate * (y0 - y1 - 14);
    pts.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`);
  }
  body += `<path d="${pts.join(' ')}" fill="none" stroke="${B_COL.given}" stroke-width="2.8"/>` +
    `<line x1="${optX.toFixed(1)}" y1="${y0}" x2="${optX.toFixed(1)}" y2="${y1 + 12}" stroke="${B_COL.proven}" stroke-width="1.4" stroke-dasharray="4 3"/>` +
    `<text x="${optX.toFixed(1)}" y="${y1 + 8}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9.5" font-weight="700" fill="${B_COL.proven}" style="${HALO}">${esc(cfg.optLabel || 'Optimum')}</text>`;

  // Right inset: Folded active site vs unfolded denatured protein
  body += `<rect x="296" y="88" width="128" height="58" rx="8" fill="${B_COL.proven}" fill-opacity="0.10" stroke="${B_COL.proven}" stroke-width="1.6"/>` +
    `<path d="M 314 128 A 18 18 0 1 1 348 112 L 334 118 L 348 128 Z" fill="${B_COL.given}" fill-opacity="0.28" stroke="${B_COL.given}" stroke-width="1.8"/>` +
    `<polygon points="348,113 336,118 348,125" fill="${B_COL.proven}"/>` +
    `<text x="360" y="106" font-family="ui-monospace, monospace" font-size="9.5" font-weight="700" fill="${B_COL.proven}">${esc(cfg.fitLabel || 'Fit: active')}</text>` +
    `<text x="360" y="138" font-family="ui-monospace, monospace" font-size="9" fill="${B_COL.muted}">${esc(cfg.fitSub || 'Reused intact')}</text>`;

  body += `<rect x="296" y="156" width="128" height="58" rx="8" fill="${B_COL.moves}" fill-opacity="0.10" stroke="${B_COL.moves}" stroke-width="1.6"/>` +
    `<path d="M 308 186 Q 320 172 332 188 T 356 184" fill="none" stroke="${B_COL.moves}" stroke-width="2.6" stroke-linecap="round"/>` +
    `<text x="364" y="182" font-family="ui-monospace, monospace" font-size="9.5" font-weight="700" fill="${B_COL.moves}">${esc(cfg.denatLabel || 'Unfolded')}</text>` +
    `<text x="364" y="198" font-family="ui-monospace, monospace" font-size="9" fill="${B_COL.muted}">${esc(cfg.denatSub || 'Not "dead"')}</text>`;

  return svgWrap(W, H, cfg.ariaLabel || 'Enzyme rate and active-site diagram', cfg.banner, cfg.badges, body);
}

// 4. Metabolic Cycle (Chloroplast <-> Mitochondrion coupled matter & ATP coin ledger)
export function drawMetabolicCycle(cfg = {}, pose = { eased: 1 }) {
  const W = 440, H = 264;
  const u = clamp01(pose?.eased ?? 1);
  let body = '';

  // Left organelle (Chloroplast or Input) and Right organelle (Mitochondrion or Output)
  body += `<rect x="34" y="104" width="144" height="82" rx="14" fill="${B_COL.proven}" fill-opacity="0.14" stroke="${B_COL.proven}" stroke-width="2.2"/>` +
    `<text x="106" y="134" text-anchor="middle" font-family="ui-monospace, monospace" font-size="11" font-weight="700" fill="${B_COL.proven}">${esc(cfg.leftTitle || 'Chloroplast')}</text>` +
    `<text x="106" y="154" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9.5" fill="${B_COL.ink}">${esc(cfg.leftSub || 'Light -> glucose + O₂')}</text>` +
    `<text x="106" y="172" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9" fill="${B_COL.muted}">${esc(cfg.leftNote || 'Daylight only')}</text>`;

  body += `<rect x="262" y="104" width="144" height="82" rx="14" fill="${B_COL.moves}" fill-opacity="0.14" stroke="${B_COL.moves}" stroke-width="2.2"/>` +
    `<text x="334" y="134" text-anchor="middle" font-family="ui-monospace, monospace" font-size="11" font-weight="700" fill="${B_COL.moves}">${esc(cfg.rightTitle || 'Mitochondrion')}</text>` +
    `<text x="334" y="154" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9.5" fill="${B_COL.ink}">${esc(cfg.rightSub || 'Glucose + O₂ -> ATP')}</text>` +
    `<text x="334" y="172" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9" fill="${B_COL.muted}">${esc(cfg.rightNote || '24/7 day & night')}</text>`;

  // Top arrow left->right and bottom arrow right->left
  const tx = lerp(186, 254, u);
  const bx = lerp(254, 186, u);
  body += `<path d="M 178 124 L 262 124" fill="none" stroke="${B_COL.given}" stroke-width="2.4"/>` +
    `<circle cx="${tx.toFixed(1)}" cy="124" r="4.5" fill="${B_COL.given}"/>` +
    `<text x="220" y="96" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9.5" font-weight="700" fill="${B_COL.given}" style="${HALO}">${esc(cfg.topFlow || 'Glucose + O₂ ->')}</text>`;

  body += `<path d="M 262 166 L 178 166" fill="none" stroke="${B_COL.staysText}" stroke-width="2.4"/>` +
    `<circle cx="${bx.toFixed(1)}" cy="166" r="4.5" fill="${B_COL.staysText}"/>` +
    `<text x="220" y="210" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9.5" font-weight="700" fill="${B_COL.staysText}" style="${HALO}">${esc(cfg.bottomFlow || '<- CO₂ + H₂O recycled')}</text>`;

  if (cfg.footerLabel) {
    body += `<text x="220" y="240" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="${B_COL.ink}">${esc(cfg.footerLabel)}</text>`;
  }
  return svgWrap(W, H, cfg.ariaLabel || 'Coupled metabolic cycle diagram', cfg.banner, cfg.badges, body);
}

// 5. Circuit Flow (double circulation, villus/alveoli, reflex synapse, AND self-contained mode: 'eye')
export function drawCircuitFlow(cfg = {}, pose = { eased: 1 }) {
  const W = 440, H = 264;
  const u = clamp01(pose?.eased ?? 1);
  let body = '';

  if (cfg.mode === 'eye') {
    // Self-contained Eye Lens Accommodation (zero import from phys_board_diagrams.js)
    const isNear = cfg.near !== false;
    const lensRx = isNear ? lerp(8, 15, u) : lerp(14, 7, u);
    const ox = isNear ? 76 : 44;
    const lx = 210, retX = 368, cy = 152;
    body += `<ellipse cx="290" cy="${cy}" rx="84" ry="62" fill="${B_COL.given}" fill-opacity="0.06" stroke="${B_COL.ink}" stroke-width="2"/>` +
      `<ellipse cx="${lx}" cy="${cy}" rx="${lensRx.toFixed(1)}" ry="34" fill="${B_COL.given}" fill-opacity="0.24" stroke="${B_COL.given}" stroke-width="2.2"/>` +
      `<line x1="${ox}" y1="${cy}" x2="${lx}" y2="${cy - 24}" stroke="${B_COL.moves}" stroke-width="2"/>` +
      `<line x1="${ox}" y1="${cy}" x2="${lx}" y2="${cy + 24}" stroke="${B_COL.moves}" stroke-width="2"/>` +
      `<line x1="${lx}" y1="${cy - 24}" x2="${retX}" y2="${cy}" stroke="${B_COL.proven}" stroke-width="2.2"/>` +
      `<line x1="${lx}" y1="${cy + 24}" x2="${retX}" y2="${cy}" stroke="${B_COL.proven}" stroke-width="2.2"/>` +
      `<circle cx="${retX}" cy="${cy}" r="5" fill="${B_COL.proven}"/>` +
      `<text x="${ox}" y="${cy - 12}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9.5" font-weight="700" fill="${B_COL.moves}">${esc(isNear ? 'Near' : 'Far')}</text>` +
      `<text x="${lx}" y="106" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10" font-weight="700" fill="${B_COL.given}">${esc(isNear ? 'Thick lens (ciliary contract)' : 'Thin lens (ciliary relax)')}</text>` +
      `<text x="${retX}" y="${cy - 14}" text-anchor="end" font-family="ui-monospace, monospace" font-size="9.5" font-weight="700" fill="${B_COL.proven}" style="${HALO}">Retina focus</text>` +
      `<text x="220" y="238" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="${B_COL.ink}">${esc(cfg.footerLabel || 'Lens changes curvature so rays meet sharply on retina')}</text>`;
    return svgWrap(W, H, cfg.ariaLabel || 'Eye lens accommodation diagram', cfg.banner, cfg.badges, body);
  }

  if (cfg.mode === 'synapse') {
    // Reflex / synapse electrical -> chemical -> electrical relay
    const boxes = cfg.nodes || [
      { label: 'Stimulus', sub: 'Receptor', role: 'given' },
      { label: 'Sensory', sub: 'Electrical', role: 'given' },
      { label: 'Synapse', sub: 'Chemical gap', role: 'moves' },
      { label: 'Motor', sub: 'Effector', role: 'proven' },
    ];
    const slot = (W - 44) / boxes.length;
    boxes.forEach((b, i) => {
      const x = 22 + i * slot + 6;
      const w = slot - 16;
      const col = roleColor(b.role, B_COL.given);
      const active = u >= i / boxes.length;
      body += `<rect x="${x.toFixed(1)}" y="114" width="${w.toFixed(1)}" height="68" rx="10" fill="${col}" fill-opacity="${active ? 0.20 : 0.07}" stroke="${col}" stroke-width="2"/>` +
        `<text x="${(x + w / 2).toFixed(1)}" y="144" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="${col}">${esc(b.label)}</text>` +
        `<text x="${(x + w / 2).toFixed(1)}" y="164" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9" fill="${B_COL.muted}">${esc(b.sub)}</text>`;
      if (i < boxes.length - 1) {
        body += `<text x="${(x + w + 8).toFixed(1)}" y="152" text-anchor="middle" font-family="ui-monospace, monospace" font-size="14" font-weight="700" fill="${B_COL.ink}">→</text>`;
      }
    });
    if (cfg.footerLabel) {
      body += `<text x="220" y="226" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="${B_COL.proven}">${esc(cfg.footerLabel)}</text>`;
    }
    return svgWrap(W, H, cfg.ariaLabel || 'Neural reflex and synapse relay', cfg.banner, cfg.badges, body);
  }

  // Default: Double circulatory loop (Lungs <- Heart -> Body)
  body += `<ellipse cx="122" cy="150" rx="76" ry="44" fill="none" stroke="${B_COL.given}" stroke-width="2.6" stroke-dasharray="6 3"/>` +
    `<ellipse cx="318" cy="150" rx="76" ry="44" fill="none" stroke="${B_COL.moves}" stroke-width="3.2"/>` +
    `<rect x="184" y="118" width="72" height="64" rx="12" fill="${B_COL.surf}" stroke="${B_COL.ink}" stroke-width="2.4"/>` +
    `<line x1="220" y1="118" x2="220" y2="182" stroke="${B_COL.ink}" stroke-width="1.6"/>` +
    `<text x="202" y="154" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10" font-weight="700" fill="${B_COL.given}">R</text>` +
    `<text x="238" y="154" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10" font-weight="700" fill="${B_COL.moves}">L</text>` +
    `<text x="96" y="154" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="${B_COL.given}" style="${HALO}">${esc(cfg.leftLoop || 'Lungs (low P)')}</text>` +
    `<text x="344" y="154" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="${B_COL.moves}" style="${HALO}">${esc(cfg.rightLoop || 'Body (high P)')}</text>` +
    `<text x="220" y="234" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="${B_COL.proven}">${esc(cfg.footerLabel || 'Two pumps in one heart: thin R wall, thick L wall')}</text>`;
  return svgWrap(W, H, cfg.ariaLabel || 'Double circulatory flow diagram', cfg.banner, cfg.badges, body);
}

// 6. Negative-Feedback Setpoint Thermostat (glucose, skin arteriole, nephron)
export function drawFeedbackLoop(cfg = {}, pose = { eased: 1 }) {
  const W = 440, H = 264;
  const u = clamp01(pose?.eased ?? 1);
  let body = '';
  const cx = 220, cy = 152;
  body += `<rect x="${cx - 64}" y="${cy - 22}" width="128" height="44" rx="10" fill="${B_COL.proven}" fill-opacity="0.18" stroke="${B_COL.proven}" stroke-width="2.2"/>` +
    `<text x="${cx}" y="${cy + 4}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="11" font-weight="700" fill="${B_COL.proven}">${esc(cfg.setpoint || 'Setpoint: 5 mmol/L')}</text>`;

  // Top correction arc (too high -> hormone/action restores down)
  body += `<path d="M 164 130 C 120 76, 320 76, 276 130" fill="none" stroke="${B_COL.moves}" stroke-width="2.4" opacity="${(0.35 + 0.65 * u).toFixed(2)}"/>` +
    `<text x="220" y="92" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10" font-weight="700" fill="${B_COL.moves}" style="${HALO}">${esc(cfg.highBranch || 'Too high -> Insulin -> liver stores glycogen')}</text>`;

  // Bottom correction arc (too low -> hormone/action restores up)
  body += `<path d="M 276 174 C 320 228, 120 228, 164 174" fill="none" stroke="${B_COL.given}" stroke-width="2.4" opacity="${(0.35 + 0.65 * u).toFixed(2)}"/>` +
    `<text x="220" y="232" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10" font-weight="700" fill="${B_COL.given}" style="${HALO}">${esc(cfg.lowBranch || 'Too low -> Glucagon -> liver releases glucose')}</text>`;

  return svgWrap(W, H, cfg.ariaLabel || 'Negative feedback loop diagram', cfg.banner, cfg.badges, body);
}

// 7. Genetics Ledger (DNA->mRNA->Codon strip, Mitosis/Meiosis count, OR 2x2 Punnett grid)
export function drawGeneticsLedger(cfg = {}, pose = { eased: 1 }) {
  const W = 440, H = 264;
  const u = clamp01(pose?.eased ?? 1);
  let body = '';

  if (cfg.mode === 'punnett') {
    const top = cfg.top || ['A', 'a'];
    const left = cfg.left || ['A', 'a'];
    const cells = cfg.cells || [
      [{ t: 'AA', role: 'given' }, { t: 'Aa', role: 'given' }],
      [{ t: 'Aa', role: 'given' }, { t: 'aa', role: 'moves' }],
    ];
    const gx = 148, gy = 98, cw = 82, ch = 56;
    top.forEach((al, c) => {
      body += `<text x="${gx + c * cw + cw / 2}" y="${gy - 10}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="12" font-weight="700" fill="${B_COL.ink}">${esc(al)}</text>`;
    });
    left.forEach((al, r) => {
      body += `<text x="${gx - 16}" y="${gy + r * ch + ch / 2 + 5}" text-anchor="end" font-family="ui-monospace, monospace" font-size="12" font-weight="700" fill="${B_COL.ink}">${esc(al)}</text>`;
      for (let c = 0; c < 2; c++) {
        const cell = cells[r][c];
        const col = roleColor(cell.role, B_COL.given);
        const show = u >= (r * 2 + c) * 0.2;
        body += `<rect x="${gx + c * cw}" y="${gy + r * ch}" width="${cw}" height="${ch}" fill="${col}" fill-opacity="${show ? 0.16 : 0.04}" stroke="${B_COL.ink}" stroke-width="1.6"/>` +
          `<text x="${gx + c * cw + cw / 2}" y="${gy + r * ch + ch / 2 + 5}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="13" font-weight="700" fill="${col}" opacity="${show ? 1 : 0.25}">${esc(cell.t)}</text>`;
      }
    });
    if (cfg.footerLabel) {
      body += `<text x="220" y="238" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="${B_COL.proven}">${esc(cfg.footerLabel)}</text>`;
    }
    return svgWrap(W, H, cfg.ariaLabel || 'Punnett inheritance grid', cfg.banner, cfg.badges, body);
  }

  // Default: Codon / Mitosis-Meiosis 3-row ledger strips
  const rows = cfg.rows || [
    { label: 'DNA', items: ['T A C', 'G G A', 'C T T'], role: 'given' },
    { label: 'mRNA', items: ['A U G', 'C C U', 'G A A'], role: 'moves' },
    { label: 'Protein', items: ['Met', 'Pro', 'Glu'], role: 'proven' },
  ];
  rows.forEach((row, ri) => {
    const ry = 94 + ri * 48;
    const col = roleColor(row.role, B_COL.given);
    const active = u >= ri * 0.28;
    body += `<text x="30" y="${ry + 22}" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="${col}">${esc(row.label)}</text>`;
    const slotW = (306) / Math.max(1, row.items.length);
    row.items.forEach((tok, ti) => {
      const bx = 104 + ti * slotW;
      body += `<rect x="${bx.toFixed(1)}" y="${ry}" width="${(slotW - 10).toFixed(1)}" height="34" rx="7" fill="${col}" fill-opacity="${active ? 0.16 : 0.05}" stroke="${col}" stroke-width="1.8"/>` +
        `<text x="${(bx + (slotW - 10) / 2).toFixed(1)}" y="${ry + 22}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="11" font-weight="700" fill="${B_COL.ink}">${esc(tok)}</text>`;
    });
  });
  if (cfg.footerLabel) {
    body += `<text x="220" y="246" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10" font-weight="700" fill="${B_COL.proven}">${esc(cfg.footerLabel)}</text>`;
  }
  return svgWrap(W, H, cfg.ariaLabel || 'Genetics ledger diagram', cfg.banner, cfg.badges, body);
}

// 8. Ecology Pyramid & Selection Bars (10% trophic pyramid, energy arrows, or allele shift)
export function drawEcologyPyramid(cfg = {}, pose = { eased: 1 }) {
  const W = 440, H = 264;
  const u = clamp01(pose?.eased ?? 1);
  let body = '';

  if (cfg.mode === 'selection') {
    const gens = cfg.generations || [
      { label: 'Gen 1', pct: 10, role: 'given' },
      { label: 'Gen 2', pct: 45, role: 'stays' },
      { label: 'Gen 3', pct: 88, role: 'moves' },
    ];
    const slot = 116;
    gens.forEach((g, i) => {
      const bx = 56 + i * slot;
      const barH = Math.max(12, (g.pct / 100) * 110 * lerp(0.3, 1, u));
      const col = roleColor(g.role, B_COL.moves);
      body += `<rect x="${bx}" y="${(204 - barH).toFixed(1)}" width="68" height="${barH.toFixed(1)}" rx="5" fill="${col}" fill-opacity="0.25" stroke="${col}" stroke-width="2"/>` +
        `<text x="${bx + 34}" y="${(198 - barH).toFixed(1)}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="11" font-weight="700" fill="${col}">${g.pct}%</text>` +
        `<text x="${bx + 34}" y="222" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="${B_COL.ink}">${esc(g.label)}</text>`;
    });
    body += `<text x="220" y="244" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10" font-weight="700" fill="${B_COL.proven}">${esc(cfg.footerLabel || 'Pre-existing resistant allele survives -> dominates')}</text>`;
    return svgWrap(W, H, cfg.ariaLabel || 'Natural selection allele frequency shift', cfg.banner, cfg.badges, body);
  }

  // Default: 10% trophic energy pyramid
  const tiers = cfg.tiers || [
    { label: 'Producers', energy: '10,000 kJ', width: 320, role: 'proven' },
    { label: 'Primary consumers', energy: '1,000 kJ', width: 228, role: 'given' },
    { label: 'Secondary', energy: '100 kJ', width: 152, role: 'stays' },
    { label: 'Apex', energy: '10 kJ', width: 92, role: 'moves' },
  ];
  const baseY = 196, tierH = 30;
  tiers.forEach((t, i) => {
    const y = baseY - i * (tierH + 6);
    const w = t.width * lerp(0.5, 1, u);
    const col = roleColor(t.role, B_COL.proven);
    body += `<rect x="${(220 - w / 2).toFixed(1)}" y="${y}" width="${w.toFixed(1)}" height="${tierH}" rx="5" fill="${col}" fill-opacity="0.20" stroke="${col}" stroke-width="2"/>` +
      `<text x="220" y="${y + 19}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10" font-weight="700" fill="${B_COL.ink}" style="${HALO}">${esc(`${t.label}: ${t.energy}`)}</text>`;
  });
  body += `<text x="220" y="244" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10" font-weight="700" fill="${B_COL.moves}">${esc(cfg.footerLabel || '~90% lost as respiration heat at each trophic jump')}</text>`;
  return svgWrap(W, H, cfg.ariaLabel || 'Trophic energy pyramid', cfg.banner, cfg.badges, body);
}
