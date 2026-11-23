// Pure 2.5D isometric scene for Big-O growth steps (using engine/iso_kit.js).
import {
  isoSvg, isoGrid, isoHatchDefs, isoBox, isoBadge, isoPt,
} from '../../../engine/iso_kit.js';

export function emblemSvg() {
  const origin = [42, 46];
  const defs = isoHatchDefs('emblem-h', { color: 'var(--accent, #c94930)', bg: 'var(--card, #fbf9f5)' });
  const cubes = [
    isoBox({ x: -24, y: 8, z: 0, dx: 14, dy: 14, dz: 10, tone: 'paper', leftFillOverride: '#26282e', topFillOverride: 'var(--wb-obj-top, #fbf9f5)', rightHatch: 'url(#emblem-h-dense)', origin, outerW: 0.9, innerW: 0.35 }),
    isoBox({ x: -10, y: 0, z: 0, dx: 16, dy: 16, dz: 18, tone: 'paper', leftFillOverride: '#26282e', topFillOverride: 'var(--wb-obj-top, #fbf9f5)', rightHatch: 'url(#emblem-h-dense)', origin, outerW: 0.9, innerW: 0.35 }),
    isoBox({ x: 6, y: -10, z: 0, dx: 18, dy: 18, dz: 28, tone: 'paper', leftFillOverride: '#26282e', topFillOverride: 'var(--wb-obj-top, #fbf9f5)', rightHatch: 'url(#emblem-h-dense)', origin, outerW: 0.9, innerW: 0.35 }),
  ].join('');
  return `<svg viewBox="0 0 84 64" role="img" aria-label="Stepped blocks emblem"><defs>${defs}</defs>${cubes}</svg>`;
}

export function renderBigOScene(state, step, { viewBox = [0, 0, 620, 420] } = {}) {
  const n = state.n;
  const active = state.activeClass || 'all';
  const defs = isoHatchDefs('bigo-h', {
    color: 'var(--accent, #c94930)',
    bg: 'var(--wb-obj-top, #fbf9f5)',
  });
  const origin = [310, 260];

  const classes = [
    { key: 'constant', label: 'O(1)', steps: state.constant, x: -135, y: 108, dz: 18, cols: 1, rows: 1 },
    { key: 'logarithmic', label: 'O(log n)', steps: state.logarithmic, x: -75, y: 38, dz: 24, cols: Math.min(4, state.logarithmic), rows: 1 },
    { key: 'linear', label: 'O(n)', steps: state.linear, x: -10, y: -34, dz: 32, cols: Math.min(8, n), rows: n > 8 ? 2 : 1 },
    { key: 'quadratic', label: 'O(n²)', steps: state.quadratic, x: 64, y: -110, dz: 42, cols: Math.min(8, n), rows: Math.min(8, n) },
  ];

  const badgeLayers = [];
  const blocksSvg = classes.map(cls => {
    const dim = active !== 'all' && active !== cls.key;
    const pitch = 11.5;
    const pad = 7;
    const dx = Math.max(36, cls.cols * pitch + pad * 2);
    const dy = Math.max(32, cls.rows * pitch + pad * 2);
    const px = cls.x - dx * 0.5;
    const py = cls.y - dy * 0.5;

    const plinth = isoBox({
      x: px, y: py, z: 0, dx, dy, dz: cls.dz,
      leftFillOverride: dim ? '#4d5058' : '#222328',
      topFillOverride: 'var(--wb-obj-top, #fbf9f5)',
      rightHatch: dim ? 'url(#bigo-h-wide)' : 'url(#bigo-h-dense)',
      leftLabel: cls.label,
      dashedTop: true,
      origin,
      outerW: 1.25,
      innerW: 0.45,
      dataPart: cls.key,
    });

    // Unit cubes resting on top of the plinth
    const cubes = [];
    const maxCubes = cls.key === 'quadratic' ? Math.min(64, cls.steps) : Math.min(16, cls.steps);
    const cubeDz = cls.key === 'quadratic' && n > 8 ? 14 : 9;
    for (let i = 0; i < maxCubes; i++) {
      const col = i % cls.cols;
      const row = Math.floor(i / cls.cols);
      cubes.push(isoBox({
        x: px + pad + col * pitch,
        y: py + pad + row * pitch,
        z: cls.dz,
        dx: 8.6,
        dy: 8.6,
        dz: cubeDz,
        leftFillOverride: dim ? '#90939b' : '#d6d1c8',
        topFillOverride: 'var(--wb-obj-top, #fbf9f5)',
        rightHatch: dim ? 'url(#bigo-h-wide)' : 'url(#bigo-h-dense)',
        origin,
        outerW: 0.72,
        innerW: 0.28,
      }));
    }

    const [ax, ay] = isoPt(px + dx * 0.62, py + dy, 0, origin);
    badgeLayers.push(`<g data-part="${cls.key}" opacity="${dim ? '0.52' : '1'}">${isoBadge({
      x: ax + 24,
      y: ay + 24,
      anchor: [ax, ay - 2],
      text: `${cls.steps} ${cls.steps === 1 ? 'step' : 'steps'}`,
      tone: dim ? 'paper' : 'dark',
      halo: true,
      part: cls.key,
    })}</g>`);

    return `<g data-part="${cls.key}" opacity="${dim ? '0.42' : '1'}">${plinth}${cubes.join('')}</g>`;
  }).join('') + badgeLayers.join('');

  const [nx, ny] = isoPt(classes[3].x, classes[3].y, classes[3].dz + 16, origin);
  const inputPill = isoBadge({
    x: nx - 36,
    y: Math.max(36, ny - 54),
    anchor: [nx, ny - 4],
    text: `n = ${n}`,
    tone: 'accent',
    halo: true,
  });

  const grid = isoGrid({ vb: viewBox, step: 28, maskId: 'bigo-grid-fade' });

  return isoSvg({
    id: 'bigo-stage',
    vb: viewBox,
    quirk: 'bland',
    cls: 'wb-svg',
    label: `Isometric Big-O step blocks for n=${n}`,
    defs,
    staticBody: `${grid}${blocksSvg}${inputPill}`,
  });
}
