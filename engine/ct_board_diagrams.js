// engine/ct_board_diagrams.js — 6 self-contained pure-leaf Critical Thinking SVG diagram primitives.
// Zero Three.js/WebGL, zero DOM, zero cross-subject imports.
// Reuses only shared Byrne palette/helpers from ./board_diagrams.js.

import { B_COL, HALO, esc, svgWrap, clamp01, lerp } from './board_diagrams.js';

function roleColor(role, fallback = B_COL.given) {
  const key = String(role || '').toLowerCase();
  if (key === 'given' || key === 'blue') return B_COL.given;
  if (key === 'moves' || key === 'red') return B_COL.moves;
  if (key === 'stays' || key === 'amber' || key === 'yellow') return B_COL.staysText;
  if (key === 'proven' || key === 'green') return B_COL.proven;
  return fallback;
}

// 1. Denominator & Rate Comparison (raw counts vs per-capita / denominator-normalized rates)
export function drawDenominatorGrid(cfg = {}, pose = { eased: 1 }) {
  const W = 440, H = 264;
  const u = clamp01(pose?.eased ?? 1);
  const groups = cfg.groups || [
    { label: 'City A', rawText: '400 cases / 100k', rate: 0.40, role: 'given' },
    { label: 'City B', rawText: '120 cases / 10k', rate: 1.20, role: 'moves' },
  ];
  const maxRate = Math.max(0.1, ...groups.map(g => g.rate));
  const barX = 128, barMaxW = 248;
  let body = '';
  groups.forEach((g, idx) => {
    const y = 78 + idx * 72;
    const col = roleColor(g.role, B_COL.given);
    const w = Math.max(12, (g.rate / maxRate) * barMaxW * lerp(0.15, 1, u));
    body += `<text x="24" y="${y + 18}" font-family="ui-monospace, monospace" font-size="11" font-weight="700" fill="${B_COL.ink}">${esc(g.label)}</text>` +
      `<rect x="${barX}" y="${y}" width="${barMaxW}" height="28" rx="6" fill="${B_COL.surf}" stroke="${B_COL.faint}" stroke-width="1"/>` +
      `<rect x="${barX}" y="${y}" width="${w.toFixed(1)}" height="28" rx="6" fill="${col}" fill-opacity="0.86"/>` +
      `<text x="${barX + 8}" y="${y + 44}" font-family="ui-monospace, monospace" font-size="10" fill="${B_COL.muted}">${esc(g.rawText)}</text>` +
      `<text x="${(barX + barMaxW + 8).toFixed(1)}" y="${y + 18}" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="${col}">${esc(g.rateLabel || `${g.rate}%`)}</text>`;
  });
  if (cfg.footerLabel) {
    body += `<text x="220" y="242" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="${B_COL.proven}">${esc(cfg.footerLabel)}</text>`;
  }
  return svgWrap(W, H, cfg.ariaLabel || 'Denominator comparison chart', cfg.banner, cfg.badges, body);
}

// 2. Survivorship & Silent Evidence Grid (visible survivors vs unseen missing records)
export function drawSurvivorshipPlot(cfg = {}, pose = { eased: 1 }) {
  const W = 440, H = 264;
  const u = clamp01(pose?.eased ?? 1);
  const visible = cfg.visibleLabel || 'Returned (seen)';
  const silent = cfg.silentLabel || 'Lost (silent)';
  const showSilent = cfg.showSilent !== false;
  let body = `<rect x="28" y="64" width="182" height="142" rx="10" fill="${B_COL.surf}" stroke="${B_COL.given}" stroke-width="1.6"/>` +
    `<text x="119" y="84" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="${B_COL.given}">${esc(visible)}</text>`;
  const visDots = cfg.visibleDots || [[62, 114], [96, 132], [140, 118], [174, 144], [84, 166], [148, 174]];
  visDots.forEach(([x, y]) => {
    body += `<circle cx="${x}" cy="${y}" r="${lerp(2.5, 5.5, u).toFixed(1)}" fill="${B_COL.given}" fill-opacity="0.85"/>`;
  });
  body += `<rect x="230" y="64" width="182" height="142" rx="10" fill="${B_COL.surf}" stroke="${showSilent ? B_COL.moves : B_COL.faint}" stroke-width="1.6" stroke-dasharray="5 4"/>` +
    `<text x="321" y="84" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="${showSilent ? B_COL.moves : B_COL.muted}">${esc(silent)}</text>`;
  const silDots = cfg.silentDots || [[270, 126], [308, 140], [344, 128], [322, 164], [362, 158]];
  if (showSilent) {
    silDots.forEach(([x, y]) => {
      body += `<circle cx="${x}" cy="${y}" r="${lerp(2.5, 6.2, u).toFixed(1)}" fill="${B_COL.moves}" fill-opacity="${(0.85 * u).toFixed(2)}" stroke="${B_COL.surf}" stroke-width="1.4"/>`;
    });
  } else {
    body += `<text x="321" y="142" text-anchor="middle" font-family="ui-monospace, monospace" font-size="11" fill="${B_COL.muted}">Hidden from sample</text>`;
  }
  if (cfg.footerLabel) {
    body += `<text x="220" y="238" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="${B_COL.proven}">${esc(cfg.footerLabel)}</text>`;
  }
  return svgWrap(W, H, cfg.ariaLabel || 'Survivorship and silent evidence comparison', cfg.banner, cfg.badges, body);
}

// 3. Simpson's Paradox & Subgroup Stratification Bars
export function drawSimpsonBars(cfg = {}, pose = { eased: 1 }) {
  const W = 440, H = 264;
  const u = clamp01(pose?.eased ?? 1);
  const rows = cfg.rows || [
    { label: 'Mild · A vs B', aPct: 93, bPct: 87 },
    { label: 'Severe · A vs B', aPct: 73, bPct: 69 },
    { label: 'Pooled Total', aPct: 78, bPct: 83, highlight: true },
  ];
  let body = '';
  rows.forEach((r, idx) => {
    const y = 66 + idx * 54;
    const wA = (r.aPct / 100) * 140 * lerp(0.2, 1, u);
    const wB = (r.bPct / 100) * 140 * lerp(0.2, 1, u);
    const colA = r.highlight ? B_COL.moves : B_COL.given;
    const colB = r.highlight ? B_COL.staysText : B_COL.proven;
    body += `<text x="20" y="${y + 14}" font-family="ui-monospace, monospace" font-size="10" font-weight="${r.highlight ? '700' : '600'}" fill="${r.highlight ? B_COL.moves : B_COL.ink}">${esc(r.label)}</text>` +
      `<rect x="148" y="${y}" width="${wA.toFixed(1)}" height="12" rx="3" fill="${colA}"/>` +
      `<text x="${(154 + wA).toFixed(1)}" y="${y + 10}" font-family="ui-monospace, monospace" font-size="9.5" fill="${colA}">${esc(r.aPct)}%</text>` +
      `<rect x="148" y="${y + 17}" width="${wB.toFixed(1)}" height="12" rx="3" fill="${colB}"/>` +
      `<text x="${(154 + wB).toFixed(1)}" y="${y + 27}" font-family="ui-monospace, monospace" font-size="9.5" fill="${colB}">${esc(r.bPct)}%</text>`;
  });
  if (cfg.footerLabel) {
    body += `<text x="220" y="242" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="${B_COL.proven}">${esc(cfg.footerLabel)}</text>`;
  }
  return svgWrap(W, H, cfg.ariaLabel || 'Subgroup versus pooled comparison', cfg.banner, cfg.badges, body);
}

// 4. Natural-Frequency Bayesian Update Tree (1,000 cases -> true/false positives)
export function drawBayesTree(cfg = {}, pose = { eased: 1 }) {
  const W = 440, H = 264;
  const u = clamp01(pose?.eased ?? 1);
  const rootLabel = cfg.rootLabel || '1,000 cases';
  const leftBranch = cfg.leftBranch || { label: 'True: 10', leaf: 'Hits: 9', role: 'proven' };
  const rightBranch = cfg.rightBranch || { label: 'False: 990', leaf: 'Alarms: 50', role: 'moves' };
  const cL = roleColor(leftBranch.role, B_COL.proven);
  const cR = roleColor(rightBranch.role, B_COL.moves);
  let body = `<rect x="150" y="54" width="140" height="28" rx="7" fill="${B_COL.surf}" stroke="${B_COL.given}" stroke-width="1.6"/>` +
    `<text x="220" y="72" text-anchor="middle" font-family="ui-monospace, monospace" font-size="11" font-weight="700" fill="${B_COL.given}">${esc(rootLabel)}</text>` +
    `<line x1="190" y1="82" x2="116" y2="118" stroke="${cL}" stroke-width="2"/>` +
    `<line x1="250" y1="82" x2="324" y2="118" stroke="${cR}" stroke-width="2"/>` +
    `<rect x="46" y="118" width="140" height="28" rx="7" fill="${B_COL.surf}" stroke="${cL}" stroke-width="1.6"/>` +
    `<text x="116" y="136" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="${cL}">${esc(leftBranch.label)}</text>` +
    `<rect x="254" y="118" width="140" height="28" rx="7" fill="${B_COL.surf}" stroke="${cR}" stroke-width="1.6"/>` +
    `<text x="324" y="136" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="${cR}">${esc(rightBranch.label)}</text>` +
    `<line x1="116" y1="146" x2="116" y2="${lerp(152, 174, u).toFixed(1)}" stroke="${cL}" stroke-width="2"/>` +
    `<line x1="324" y1="146" x2="324" y2="${lerp(152, 174, u).toFixed(1)}" stroke="${cR}" stroke-width="2"/>` +
    `<rect x="46" y="174" width="140" height="30" rx="7" fill="${cL}" fill-opacity="0.16" stroke="${cL}" stroke-width="1.6"/>` +
    `<text x="116" y="193" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="${cL}">${esc(leftBranch.leaf)}</text>` +
    `<rect x="254" y="174" width="140" height="30" rx="7" fill="${cR}" fill-opacity="0.16" stroke="${cR}" stroke-width="1.6"/>` +
    `<text x="324" y="193" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="${cR}">${esc(rightBranch.leaf)}</text>`;
  if (cfg.footerLabel) {
    body += `<text x="220" y="238" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="${B_COL.proven}">${esc(cfg.footerLabel)}</text>`;
  }
  return svgWrap(W, H, cfg.ariaLabel || 'Natural-frequency Bayesian tree', cfg.banner, cfg.badges, body);
}

// 5. Risk Threshold & Scatter Plot (Challenger O-ring / Goodhart proxy divergence)
export function drawRiskMatrix(cfg = {}, pose = { eased: 1 }) {
  const W = 440, H = 264;
  const u = clamp01(pose?.eased ?? 1);
  const x0 = 56, y0 = 204, x1 = 402, y1 = 68;
  const pts = cfg.points || [
    { x: 0.14, y: 0.82, role: 'moves', label: '31°F' },
    { x: 0.34, y: 0.65, role: 'moves' },
    { x: 0.56, y: 0.24, role: 'stays' },
    { x: 0.74, y: 0.08, role: 'given' },
    { x: 0.88, y: 0.05, role: 'given' },
  ];
  let body = `<line x1="${x0}" y1="${y0}" x2="${x1}" y2="${y0}" stroke="${B_COL.ink}" stroke-width="1.8"/>` +
    `<line x1="${x0}" y1="${y0}" x2="${x0}" y2="${y1}" stroke="${B_COL.ink}" stroke-width="1.8"/>` +
    `<text x="${(x0 + x1) / 2}" y="224" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10" fill="${B_COL.muted}">${esc(cfg.xLabel || 'Temperature / Metric')}</text>` +
    `<text x="${x0}" y="${y1 - 8}" text-anchor="start" font-family="ui-monospace, monospace" font-size="10" font-weight="600" fill="${B_COL.muted}">${esc(cfg.yLabel || 'Risk / Outcome')}</text>`;
  if (cfg.thresholdX != null) {
    const tx = x0 + cfg.thresholdX * (x1 - x0);
    body += `<line x1="${tx.toFixed(1)}" y1="${y1}" x2="${tx.toFixed(1)}" y2="${y0}" stroke="${B_COL.moves}" stroke-width="1.6" stroke-dasharray="5 4"/>`;
  }
  pts.forEach(p => {
    const px = x0 + p.x * (x1 - x0);
    const py = y0 - p.y * (y0 - y1);
    const col = roleColor(p.role, B_COL.given);
    body += `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${lerp(3, 6.5, u).toFixed(1)}" fill="${col}" stroke="${B_COL.surf}" stroke-width="1.4"/>`;
    if (p.label) {
      body += `<text x="${(px + 8).toFixed(1)}" y="${(py - 6).toFixed(1)}" font-family="ui-monospace, monospace" font-size="10" font-weight="700" fill="${col}" style="${HALO}">${esc(p.label)}</text>`;
    }
  });
  if (cfg.footerLabel) {
    body += `<text x="220" y="246" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="${B_COL.proven}">${esc(cfg.footerLabel)}</text>`;
  }
  return svgWrap(W, H, cfg.ariaLabel || 'Risk and threshold scatter plot', cfg.banner, cfg.badges, body);
}

// 6. Evidence Audit & Decision Ledger (Ponzi capacity, Trust audit, Value of Information)
export function drawEvidenceAudit(cfg = {}, pose = { eased: 1 }) {
  const W = 440, H = 264;
  const u = clamp01(pose?.eased ?? 1);
  const cards = cfg.cards || [
    { title: 'Claim', detail: '12%/yr, zero drops', role: 'given' },
    { title: 'Audit Check', detail: 'Volume > market', role: 'moves' },
    { title: 'Verdict', detail: 'Impossible → scam', role: 'proven' },
  ];
  const cardW = 116, gap = 18;
  const startX = (W - (cards.length * cardW + (cards.length - 1) * gap)) / 2;
  let body = '';
  cards.forEach((c, idx) => {
    const x = startX + idx * (cardW + gap);
    const col = roleColor(c.role, B_COL.given);
    const opacity = idx === 0 ? 1 : lerp(0.35, 1, u);
    body += `<g opacity="${opacity.toFixed(2)}">` +
      `<rect x="${x.toFixed(1)}" y="84" width="${cardW}" height="106" rx="10" fill="${B_COL.surf}" stroke="${col}" stroke-width="1.8"/>` +
      `<text x="${(x + cardW / 2).toFixed(1)}" y="106" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="${col}">${esc(c.title)}</text>` +
      `<text x="${(x + cardW / 2).toFixed(1)}" y="136" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9.5" fill="${B_COL.ink}">${esc(c.detail)}</text>` +
      (c.sub ? `<text x="${(x + cardW / 2).toFixed(1)}" y="158" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9" fill="${B_COL.muted}">${esc(c.sub)}</text>` : '') +
      `</g>`;
    if (idx < cards.length - 1) {
      const ax = x + cardW + 3;
      body += `<line x1="${ax.toFixed(1)}" y1="137" x2="${(ax + gap - 6).toFixed(1)}" y2="137" stroke="${B_COL.muted}" stroke-width="2"/>`;
    }
  });
  if (cfg.footerLabel) {
    body += `<text x="220" y="232" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="${B_COL.proven}">${esc(cfg.footerLabel)}</text>`;
  }
  return svgWrap(W, H, cfg.ariaLabel || 'Evidence audit chain', cfg.banner, cfg.badges, body);
}
