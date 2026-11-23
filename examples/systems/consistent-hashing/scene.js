// Pure 2.5D isometric hash-ring scene for Consistent Hashing (using engine/iso_kit.js).
import {
  isoSvg, isoGrid, isoHatchDefs, isoBox, isoBadge, isoPt, isoPacketFlow,
} from '../../../engine/iso_kit.js';

export function emblemSvg() {
  const defs = isoHatchDefs('ch-em', { color: 'var(--accent, #c94930)', bg: 'var(--card, #fbf9f5)' });
  return `<svg viewBox="0 0 84 64" role="img" aria-label="Hash ring emblem"><defs>${defs}</defs>` +
    `<ellipse cx="42" cy="34" rx="28" ry="16" fill="none" stroke="var(--strong, #222328)" stroke-width="1.6"/>` +
    isoBox({ x: -6, y: -16, z: 0, dx: 12, dy: 12, dz: 10, leftFillOverride: '#222328', topFillOverride: 'var(--wb-obj-top, #fbf9f5)', rightHatch: 'url(#ch-em-dense)', origin: [42, 34], outerW: 0.85, innerW: 0.3 }) +
  `</svg>`;
}

export function renderConsistentHashingScene(state, step, { t = 0, reduced = false, viewBox = [0, 0, 640, 430] } = {}) {
  const origin = [320, 224];
  const R = 148;
  const defs = isoHatchDefs('ch-h', { color: 'var(--accent, #c94930)', bg: 'var(--wb-obj-top, #fbf9f5)' });
  const grid = isoGrid({ vb: viewBox, step: 28, maskId: 'ch-grid-fade' });

  // Draw isometric hash ring (72-segment projected polygon on z=0)
  const ringPts = [];
  for (let i = 0; i <= 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    ringPts.push(isoPt(R * Math.cos(a), R * Math.sin(a), 0, origin));
  }
  const ringD = ringPts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p[0]},${p[1]}`).join(' ');
  const ringSvg = `<path d="${ringD}" fill="none" stroke="var(--mid, #8a867e)" stroke-width="2.4" stroke-dasharray="${state.mode === 'modulo' ? '5 5' : 'none'}" opacity="0.72" data-part="ring"/>`;

  // Keys around the ring (show sampled 24 dots cleanly so there's zero clutter)
  let keysSvg = '';
  if (state.showKeys) {
    const shownKeys = state.keys.filter((_, i) => i % 5 === 0);
    keysSvg = shownKeys.map(k => {
      const th = k.frac * Math.PI * 2;
      const [kx, ky] = isoPt(R * Math.cos(th), R * Math.sin(th), 0, origin);
      const fill = k.moved ? 'var(--accent, #c94930)' : 'var(--card, #fbf9f5)';
      const stroke = k.moved ? 'var(--accent, #c94930)' : 'var(--strong, #222328)';
      return `<circle cx="${kx}" cy="${ky}" r="${k.moved ? 4.4 : 3.4}" fill="${fill}" stroke="${stroke}" stroke-width="1.4"/>`;
    }).join('');
  }

  // Migrated arc flow beads when keys move
  let flowSvg = '';
  if (state.movedCount > 0 && state.mode === 'ring') {
    const arcPts = [];
    for (let i = 0; i <= 14; i++) {
      const th = (0.35 + (i / 14) * 0.25) * Math.PI * 2;
      arcPts.push(isoPt(R * Math.cos(th), R * Math.sin(th), 2, origin));
    }
    flowSvg = isoPacketFlow({ pts: arcPts, t, count: 3, period: 2.0, r: 4.2, tone: 'heavy', reduced });
  }

  // Spread physical server positions around the ring with guaranteed angular spacing so badges never overlap
  const rawAngles = state.listedServers.map((srv, idx) => {
    const tok = state.tokens.find(tk => tk.srv === srv);
    const a = state.mode === 'modulo'
      ? (idx / state.listedServers.length) * Math.PI * 2 - 0.5
      : (tok ? tok.frac * Math.PI * 2 : (idx / state.listedServers.length) * Math.PI * 2);
    return { srv, idx, a };
  }).sort((x, y) => x.a - y.a);
  const minGap = (Math.PI * 2) / Math.max(5.2, state.listedServers.length + 1.2);
  for (let pass = 0; pass < 3; pass++) {
    for (let i = 0; i < rawAngles.length; i++) {
      const next = rawAngles[(i + 1) % rawAngles.length];
      let d = next.a - rawAngles[i].a;
      if (i === rawAngles.length - 1) d += Math.PI * 2;
      if (d < minGap) {
        const push = (minGap - d) * 0.5;
        rawAngles[i].a -= push;
        next.a += push;
      }
    }
  }
  const angleBySrv = Object.fromEntries(rawAngles.map(r => [r.srv, r.a]));

  const serverBlocks = [];
  const serverBadges = [];
  for (const srv of state.listedServers) {
    const isDown = state.downServer === srv;
    const th = angleBySrv[srv];
    const px = R * Math.cos(th), py = R * Math.sin(th);
    const isFocal = srv === 'D' && state.servers >= 4 && state.downServer === 'none';

    const block = isoBox({
      x: px - 16, y: py - 16, z: 0, dx: 32, dy: 32, dz: 19,
      leftFillOverride: isDown ? '#55575f' : '#222328',
      topFillOverride: 'var(--wb-obj-top, #fbf9f5)',
      rightHatch: isDown ? 'url(#ch-h-wide)' : (isFocal ? 'url(#ch-h-dense)' : 'url(#ch-h-wide)'),
      topLabel: srv,
      origin,
      outerW: 1.2,
      innerW: 0.45,
      dataPart: `srv${srv}`,
    });

    const [sx, sy] = isoPt(px, py, 24, origin);
    const dxOut = sx - origin[0];
    const dyOut = sy - origin[1];
    const dist = Math.hypot(dxOut, dyOut) || 1;
    const bx = sx + (dxOut / dist) * 26;
    const by = Math.max(26, Math.min(402, sy - 20 + (dyOut / dist) * 14));
    const sharePct = Math.round(((state.counts[srv] || 0) / 120) * 100);
    const pill = isoBadge({
      x: bx,
      y: by,
      anchor: [sx, sy + 2],
      text: isDown ? `${srv} · DOWN` : `${srv} · ${sharePct}%`,
      tone: isDown ? 'danger' : (isFocal ? 'accent' : 'dark'),
      dot: false,
      halo: true,
      part: `srv${srv}`,
    });

    serverBlocks.push(`<g data-part="srv${srv}" opacity="${isDown ? '0.58' : '1'}">${block}</g>`);
    serverBadges.push(`<g data-part="srv${srv}" opacity="${isDown ? '0.82' : '1'}">${pill}</g>`);
  }
  const serversLayer = serverBlocks.join('') + serverBadges.join('');

  // Virtual-node ticks around the ring when vnodes > 1
  let vnodeTicks = '';
  if (state.vnodes > 1 && state.mode === 'ring') {
    vnodeTicks = state.tokens.filter((_, i) => i % Math.max(1, Math.floor(state.tokens.length / 36)) === 0).map(tk => {
      const th = tk.frac * Math.PI * 2;
      const [x0, y0] = isoPt((R - 7) * Math.cos(th), (R - 7) * Math.sin(th), 0, origin);
      const [x1, y1] = isoPt((R + 7) * Math.cos(th), (R + 7) * Math.sin(th), 0, origin);
      return `<line x1="${x0}" y1="${y0}" x2="${x1}" y2="${y1}" stroke="var(--accent, #c94930)" stroke-width="1.3" opacity="0.7"/>`;
    }).join('');
  }

  const centerTag = isoBadge({
    x: origin[0],
    y: origin[1] + 2,
    text: state.mode === 'modulo' ? 'hash(key) % N' : `hash ring · ${state.vnodes} vnode${state.vnodes === 1 ? '' : 's'}`,
    tone: 'paper',
    dot: false,
    halo: true,
    part: 'ring',
  });

  return isoSvg({
    id: 'ch-stage',
    vb: viewBox,
    quirk: 'bland',
    cls: 'wb-svg',
    label: `Consistent hashing ring with ${state.healthyCount} servers and ${state.vnodes} vnodes`,
    defs,
    staticBody: `${grid}${ringSvg}${vnodeTicks}${keysSvg}${serversLayer}${centerTag}`,
    dynamicBody: flowSvg,
  });
}
