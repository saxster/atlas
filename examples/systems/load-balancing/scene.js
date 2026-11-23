// Pure 2.5D isometric scene for Load Balancing (using engine/iso_kit.js).
import {
  isoSvg, isoGrid, isoGradientDefs, isoNode, isoNodeMeter, isoWire, isoPacketFlow, isoBadge, isoPt,
} from '../../../engine/iso_kit.js';

export function emblemSvg() {
  const defs = isoGradientDefs('lb-em');
  const origin = [42, 34];
  return `<svg viewBox="0 0 84 64" role="img" aria-label="Load balancer emblem"><defs>${defs}</defs>` +
    isoNode({ x: -16, y: 10, z: 0, rx: 14, ry: 8, h: 7, tone: 'peach', origin, outerW: 0.9, innerW: 0.3 }) +
    isoNode({ x: 14, y: -14, z: 0, rx: 12, ry: 7, h: 7, tone: 'sky', origin, outerW: 0.9, innerW: 0.3 }) +
    isoNode({ x: 20, y: 12, z: 0, rx: 12, ry: 7, h: 7, tone: 'sky', origin, outerW: 0.9, innerW: 0.3 }) +
  `</svg>`;
}

export function renderLoadBalancingScene(state, step, { t = 0, reduced = false, viewBox = [0, 0, 640, 430] } = {}) {
  const origin = [320, 220];
  const defs = isoGradientDefs('lb-g');
  const grid = isoGrid({ vb: viewBox, step: 28, maskId: 'lb-grid-fade' });

  const clientPos = [-69, 179];
  const lbPos = [-28, 52];
  const srvCoords = [
    { key: 'srvA', id: 'A', xy: [-52, -140] },
    { key: 'srvB', id: 'B', xy: [132, -62] },
    { key: 'srvC', id: 'C', xy: [212, 82] },
  ];

  const [cx, cy] = isoPt(clientPos[0], clientPos[1], 0, origin);
  const [lx, ly] = isoPt(lbPos[0], lbPos[1], 0, origin);

  const clientNode = isoNode({
    x: clientPos[0], y: clientPos[1], z: 0,
    shape: 'slab', rx: 42, ry: 22, h: 10,
    tone: 'slab', icon: 'laptop', title: 'Clients',
    sub: `${(state.users / 1000).toFixed(0)}k users`,
    part: 'client', origin,
  });

  const lbNode = state.hasLB
    ? isoNode({
        x: lbPos[0], y: lbPos[1], z: 0,
        shape: 'hex', rx: 38, ry: 21, h: 15,
        tone: 'peach', icon: 'lb', title: 'LB',
        sub: state.strategy,
        part: 'lb', origin,
      })
    : '';

  const wires = [];
  const packets = [];
  const nodes = [];
  const meters = [];
  const alerts = [];

  if (state.hasLB) {
    const cToLb = [[cx + 26, cy - 10], [lx - 26, ly + 8]];
    wires.push(isoWire({ pts: cToLb, part: 'lb' }));
    const mx = (cToLb[0][0] + cToLb[1][0]) * 0.5;
    const my = (cToLb[0][1] + cToLb[1][1]) * 0.5;
    alerts.push(isoBadge({
      x: mx - 8,
      y: my - 26,
      anchor: [mx, my],
      text: `${Math.round(state.reqPerSec)} /s`,
      tone: 'paper',
      halo: true,
      part: 'lb',
    }));
    packets.push(isoPacketFlow({ pts: cToLb, t, count: 3, period: 1.8, tone: 'request', reduced }));
  }

  state.servers.forEach((srv, idx) => {
    const meta = srvCoords[idx];
    const [sx, sy] = isoPt(meta.xy[0], meta.xy[1], 0, origin);
    const active = state.hasLB ? srv.up : idx === 0;
    const tone = !srv.up && state.hasLB ? 'slate' : (srv.rho >= 0.88 ? 'coral' : (state.heavySkew && idx === 1 ? 'gold' : 'sky'));
    const subTxt = active ? `${Math.round(srv.activeConns)} active` : '';

    if (state.hasLB || idx === 0) {
      nodes.push(isoNode({
        x: meta.xy[0], y: meta.xy[1], z: 0,
        shape: 'hex', rx: 34, ry: 19, h: 14,
        tone, icon: 'server', title: `Server ${srv.id}`,
        sub: subTxt,
        status: !srv.up && state.hasLB ? 'down' : '',
        part: meta.key, origin,
      }));
    }

    if (active) {
      meters.push(isoNodeMeter({
        x: sx,
        y: sy - 46,
        pct: srv.cpuPct,
        label: `${srv.cpuPct}%`,
        warnAt: 75,
        dangerAt: 90,
      }));
      const fromPt = state.hasLB ? [lx + 24, ly - 4] : [cx + 28, cy - 12];
      const toPt = [sx - 28, sy + 6];
      const share = state.reqPerSec > 0 ? srv.lambda / state.reqPerSec : 0;
      const pktTone = state.heavySkew && idx === 1 ? 'heavy' : (srv.dropped > 0 ? 'error' : 'request');
      wires.push(isoWire({ pts: [fromPt, toPt], tone: srv.dropped > 0 ? 'danger' : 'ink', part: meta.key }));
      if (share > 0.02) {
        const cnt = Math.max(1, Math.round(share * 5));
        const speed = Math.max(1.2, 2.8 - share * 1.4);
        packets.push(isoPacketFlow({ pts: [fromPt, toPt], t, count: cnt, period: speed, tone: pktTone, reduced }));
      }
      packets.push(isoPacketFlow({ pts: [toPt, fromPt], t: t + idx * 0.35, count: 1, period: 2.6, r: 3.3, tone: 'response', reduced }));
    } else if (state.hasLB && !srv.up) {
      wires.push(isoWire({ pts: [[lx + 24, ly + 8], [sx - 28, sy - 6]], dashed: true, arrow: false, tone: 'muted', part: meta.key }));
      alerts.push(isoBadge({ x: sx, y: sy - 46, text: 'DOWN · drained', tone: 'danger', dot: false, part: meta.key }));
    }
  });

  return isoSvg({
    id: 'lb-stage',
    vb: viewBox,
    quirk: 'bland',
    cls: 'wb-svg',
    label: `Load balancing diagram (${state.strategy}, ${state.healthyCount} healthy servers)`,
    defs,
    staticBody: `${grid}${wires.join('')}${clientNode}${lbNode}${nodes.join('')}${meters.join('')}${alerts.join('')}`,
    dynamicBody: packets.join(''),
  });
}
