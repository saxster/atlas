// Pure Blockbench (.bbmodel) JSON parser & deterministic stateless keyframe evaluator.
// Converts Blockbench low-poly voxel/box assemblies, bone pivots, and animations into clean
// Atlas structures for cad_kit.js (`buildBbmodelGroup`) and adapters/specimen.js (`showSpecimen`).
// Zero DOM, zero Three.js, zero Node built-ins.

const DEG = Math.PI / 180;

function parseNumArr(arr, fallback = [0, 0, 0]) {
  if (!Array.isArray(arr)) return [...fallback];
  return [
    Number.isFinite(Number(arr[0])) ? Number(arr[0]) : fallback[0],
    Number.isFinite(Number(arr[1])) ? Number(arr[1]) : fallback[1],
    Number.isFinite(Number(arr[2])) ? Number(arr[2]) : fallback[2],
  ];
}

function normalizeOutlinerNode(node, elementMap, groupMap, bones, scale) {
  if (typeof node === 'string') {
    if (groupMap.has(node)) node = groupMap.get(node);
    else return { kind: 'element', id: node, element: elementMap.get(node) || null };
  }
  if (!node || typeof node !== 'object') return null;
  const id = String(node.uuid || node.name || `bone-${bones.size}`);
  const origin = parseNumArr(node.origin, [0, 0, 0]).map(v => v * scale);
  const rotation = parseNumArr(node.rotation, [0, 0, 0]).map(d => d * DEG);
  const children = [];
  for (const ch of node.children || []) {
    const norm = normalizeOutlinerNode(ch, elementMap, groupMap, bones, scale);
    if (norm) children.push(norm);
  }
  const bone = {
    kind: 'bone',
    id,
    name: String(node.name || id),
    origin,
    rotation,
    visibility: node.visibility !== false,
    children,
  };
  bones.set(id, bone);
  bones.set(bone.name, bone);
  return bone;
}

export function parseBbmodel(jsonOrString, { scale = 1 / 16 } = {}) {
  const raw = typeof jsonOrString === 'string' ? JSON.parse(jsonOrString) : jsonOrString;
  if (!raw || typeof raw !== 'object') throw new TypeError('parseBbmodel: JSON object required');
  const s = Number.isFinite(Number(scale)) && Number(scale) > 0 ? Number(scale) : 1 / 16;

  const elements = [];
  const elementMap = new Map();
  let minX = Infinity, minY = Infinity, minZ = Infinity;
  let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;

  for (const el of raw.elements || []) {
    if (!el || el.type === 'locator') continue;
    const fromRaw = parseNumArr(el.from, [0, 0, 0]);
    const toRaw = parseNumArr(el.to, [1, 1, 1]);
    const inflate = (Number(el.inflate) || 0) * s;
    const from = [
      Math.min(fromRaw[0], toRaw[0]) * s - inflate,
      Math.min(fromRaw[1], toRaw[1]) * s - inflate,
      Math.min(fromRaw[2], toRaw[2]) * s - inflate,
    ];
    const to = [
      Math.max(fromRaw[0], toRaw[0]) * s + inflate,
      Math.max(fromRaw[1], toRaw[1]) * s + inflate,
      Math.max(fromRaw[2], toRaw[2]) * s + inflate,
    ];
    minX = Math.min(minX, from[0]); minY = Math.min(minY, from[1]); minZ = Math.min(minZ, from[2]);
    maxX = Math.max(maxX, to[0]); maxY = Math.max(maxY, to[1]); maxZ = Math.max(maxZ, to[2]);

    const item = {
      id: String(el.uuid || el.name || `el-${elements.length}`),
      name: String(el.name || `box_${elements.length}`),
      from,
      to,
      size: [Math.max(1e-4, to[0] - from[0]), Math.max(1e-4, to[1] - from[1]), Math.max(1e-4, to[2] - from[2])],
      center: [(from[0] + to[0]) * 0.5, (from[1] + to[1]) * 0.5, (from[2] + to[2]) * 0.5],
      origin: parseNumArr(el.origin, [0, 0, 0]).map(v => v * s),
      rotation: parseNumArr(el.rotation, [0, 0, 0]).map(d => d * DEG),
      colorIndex: Number.isInteger(el.color) ? el.color : 0,
      visibility: el.visibility !== false,
    };
    elements.push(item);
    elementMap.set(item.id, item);
  }

  if (!Number.isFinite(minX)) {
    minX = -0.5; minY = 0; minZ = -0.5;
    maxX = 0.5; maxY = 1; maxZ = 0.5;
  }

  const groupMap = new Map();
  for (const grp of raw.groups || []) {
    if (grp && typeof grp === 'object' && grp.uuid) groupMap.set(String(grp.uuid), grp);
  }
  const bones = new Map();
  const rootNodes = [];
  if (Array.isArray(raw.outliner) && raw.outliner.length) {
    for (const node of raw.outliner) {
      const norm = normalizeOutlinerNode(node, elementMap, groupMap, bones, s);
      if (norm) rootNodes.push(norm);
    }
  } else {
    for (const el of elements) {
      rootNodes.push({ kind: 'element', id: el.id, element: el });
    }
  }

  const parseScaleComp = v => (v === '' || v === null || v === undefined || typeof v === 'boolean' ? 1 : (Number.isFinite(Number(v)) ? Number(v) : 1));
  const animations = {};
  for (const anim of raw.animations || []) {
    if (!anim || !anim.name) continue;
    const length = Math.max(0.05, Number(anim.length) || 1);
    const loop = anim.loop || 'once';
    const animators = {};
    for (const [boneId, track] of Object.entries(anim.animators || {})) {
      const channels = { position: [], rotation: [], scale: [] };
      for (const kf of track?.keyframes || []) {
        const ch = kf.channel === 'position' || kf.channel === 'rotation' || kf.channel === 'scale' ? kf.channel : null;
        if (!ch) continue;
        const dp = Array.isArray(kf.data_points) && kf.data_points[0] ? kf.data_points[0] : {};
        const vec = [Number(dp.x) || 0, Number(dp.y) || 0, Number(dp.z) || 0];
        const val = ch === 'position'
          ? vec.map(v => v * s)
          : (ch === 'rotation' ? vec.map(d => d * DEG) : [parseScaleComp(dp.x), parseScaleComp(dp.y), parseScaleComp(dp.z)]);
        channels[ch].push({ time: Number(kf.time) || 0, val, interpolation: kf.interpolation || 'linear' });
      }
      for (const ch of Object.keys(channels)) channels[ch].sort((a, b) => a.time - b.time);
      animators[boneId] = { name: track?.name || boneId, channels };
    }
    animations[anim.name] = { name: anim.name, length, loop, animators };
  }

  return {
    name: String(raw.name || raw.model_identifier || 'bbmodel'),
    scale: s,
    elements,
    rootNodes,
    bones: [...new Set(bones.values())],
    animations,
    bounds: { min: [minX, minY, minZ], max: [maxX, maxY, maxZ] },
  };
}

function evalChannel(keyframes, t, fallback) {
  if (!keyframes || !keyframes.length) return [...fallback];
  if (t <= keyframes[0].time || keyframes.length === 1) return [...keyframes[0].val];
  const last = keyframes[keyframes.length - 1];
  if (t >= last.time) return [...last.val];
  for (let i = 0; i < keyframes.length - 1; i++) {
    const a = keyframes[i];
    const b = keyframes[i + 1];
    if (t >= a.time && t <= b.time) {
      if (a.interpolation === 'step') return [...a.val];
      const span = Math.max(1e-6, b.time - a.time);
      const rawU = (t - a.time) / span;
      if (a.interpolation === 'catmullrom') {
        const p0 = keyframes[Math.max(0, i - 1)].val;
        const p1 = a.val;
        const p2 = b.val;
        const p3 = keyframes[Math.min(keyframes.length - 1, i + 2)].val;
        const u = rawU, u2 = u * u, u3 = u2 * u;
        return [0, 1, 2].map(k => 0.5 * (
          (2 * p1[k]) +
          (-p0[k] + p2[k]) * u +
          (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * u2 +
          (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * u3
        ));
      }
      const u = a.interpolation === 'bezier' ? rawU * rawU * (3 - 2 * rawU) : rawU;
      return [
        a.val[0] + (b.val[0] - a.val[0]) * u,
        a.val[1] + (b.val[1] - a.val[1]) * u,
        a.val[2] + (b.val[2] - a.val[2]) * u,
      ];
    }
  }
  return [...fallback];
}

export function sampleBbmodelPose(parsed, animName, t = 0) {
  const anim = parsed?.animations?.[animName];
  if (!anim) return {};
  const len = Math.max(1e-4, anim.length || 1);
  let evalT = Number(t) || 0;
  if (anim.loop === 'loop') evalT = ((evalT % len) + len) % len;
  else evalT = Math.max(0, Math.min(len, evalT));

  const pose = {};
  for (const [boneId, track] of Object.entries(anim.animators || {})) {
    const p = {
      pos: evalChannel(track.channels.position, evalT, [0, 0, 0]),
      rot: evalChannel(track.channels.rotation, evalT, [0, 0, 0]),
      scale: evalChannel(track.channels.scale, evalT, [1, 1, 1]),
    };
    pose[boneId] = p;
    if (track.name && track.name !== boneId) pose[track.name] = p;
  }
  return pose;
}
