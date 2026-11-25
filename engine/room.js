// Pure Colyseus-inspired schema-delta state codec + zero-server BroadcastChannel local room.
// Powers dual-tab ?present sync and live ?room=<id> Explorer classroom prediction tallies
// with zero external dependencies (Node & ?render safe).

export function createRoomState({ roomId = 'atlas', role = 'peer', initial = {} } = {}) {
  return {
    roomId: String(roomId || 'atlas'),
    role: role === 'host' ? 'host' : 'peer',
    seq: 0,
    slide: 0,
    focus: false,
    notes: false,
    params: {},
    predictions: {},
    ...initial,
  };
}

const UNSAFE_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function sanitizeVal(v) {
  if (!v || typeof v !== 'object') return v;
  if (Array.isArray(v)) return v.map(sanitizeVal);
  const clean = {};
  for (const [k, sub] of Object.entries(v)) {
    if (UNSAFE_KEYS.has(k)) continue;
    clean[k] = sanitizeVal(sub);
  }
  return clean;
}

export function diffRoomPatch(prev = {}, next = {}) {
  const patch = {};
  const keys = new Set([...Object.keys(prev || {}), ...Object.keys(next || {})]);
  for (const k of keys) {
    if (k === 'seq' || UNSAFE_KEYS.has(k)) continue;
    const a = prev?.[k];
    const b = next?.[k];
    if (a === b) continue;
    if (a && b && typeof a === 'object' && typeof b === 'object' && !Array.isArray(a) && !Array.isArray(b)) {
      const sub = diffRoomPatch(a, b);
      if (Object.keys(sub).length) patch[k] = sub;
    } else if (JSON.stringify(a) !== JSON.stringify(b)) {
      patch[k] = b === undefined ? null : b;
    }
  }
  return patch;
}

export function applyRoomPatch(state = {}, patch = {}, isRoot = true) {
  if (!patch || typeof patch !== 'object') return state;
  const out = { ...state };
  for (const [k, v] of Object.entries(patch)) {
    if (UNSAFE_KEYS.has(k)) continue;
    if (v === null) {
      delete out[k];
    } else if (v && typeof v === 'object' && !Array.isArray(v) && Object.hasOwn(out, k) && out[k] && typeof out[k] === 'object' && !Array.isArray(out[k])) {
      out[k] = applyRoomPatch(out[k], v, false);
    } else {
      out[k] = sanitizeVal(v);
    }
  }
  if (isRoot) out.seq = (Number(state.seq) || 0) + 1;
  return out;
}

export function tallyPredictions(predictions = {}, choiceCount = 4) {
  const n = Math.max(1, Math.floor(Number(choiceCount) || 4));
  const counts = new Array(n).fill(0);
  let total = 0;
  for (const val of Object.values(predictions || {})) {
    const idx = Number(val);
    if (Number.isInteger(idx) && idx >= 0 && idx < n) {
      counts[idx] += 1;
      total += 1;
    }
  }
  const shares = counts.map(c => (total > 0 ? +(c / total).toFixed(4) : 0));
  return { counts, shares, total };
}

export function createLocalRoom(roomId, {
  role = 'peer',
  peerId = null,
  initial = {},
  onPatch = null,
  onState = null,
} = {}) {
  let state = createRoomState({ roomId, role, initial });
  const id = peerId || `${role}-${Math.random().toString(36).slice(2, 7)}`;
  const isRender = typeof location !== 'undefined' && /[?&]render\b/.test(location.search);
  const bc = (!isRender && typeof BroadcastChannel !== 'undefined')
    ? new BroadcastChannel(`atlas-room:${state.roomId}`)
    : null;

  const handleMsg = msg => {
    if (!msg || typeof msg !== 'object' || msg.sender === id) return;
    if (msg.type === 'patch' && msg.patch) {
      state = applyRoomPatch(state, msg.patch);
      onPatch?.(msg.patch, state, msg.sender);
      onState?.(state);
    } else if (msg.type === 'predict' && msg.peerId && !UNSAFE_KEYS.has(String(msg.peerId))) {
      const patch = { predictions: { [String(msg.peerId)]: msg.choice } };
      state = applyRoomPatch(state, patch);
      onPatch?.(patch, state, msg.sender);
      onState?.(state);
    } else if (msg.type === 'hello' && bc) {
      if (state.role === 'host' || state.seq > 0) {
        bc.postMessage({ type: 'snapshot', sender: id, to: msg.sender, state: sanitizeVal(state) });
      }
    } else if (msg.type === 'snapshot' && (!msg.to || msg.to === id) && msg.state && typeof msg.state === 'object') {
      const snap = sanitizeVal(msg.state);
      const patch = {};
      if (snap.role === 'host' || Number(snap.seq) > Number(state.seq)) {
        if (typeof snap.slide === 'number') patch.slide = snap.slide;
        if (typeof snap.notes === 'boolean') patch.notes = snap.notes;
        if (typeof snap.focus === 'boolean') patch.focus = snap.focus;
      }
      if (snap.predictions && typeof snap.predictions === 'object') {
        patch.predictions = { ...snap.predictions };
      }
      if (Object.keys(patch).length) {
        state = applyRoomPatch(state, patch);
        onPatch?.(patch, state, msg.sender);
        onState?.(state);
      }
    }
  };

  if (bc) {
    bc.onmessage = e => handleMsg(e?.data);
    bc.postMessage({ type: 'hello', sender: id, role: state.role });
  }

  function sendPatch(patch) {
    if (!patch || !Object.keys(patch).length) return state;
    state = applyRoomPatch(state, patch);
    bc?.postMessage({ type: 'patch', sender: id, patch });
    onState?.(state);
    return state;
  }

  function submitPrediction(choiceIndex) {
    const patch = { predictions: { [id]: choiceIndex } };
    state = applyRoomPatch(state, patch);
    bc?.postMessage({ type: 'predict', sender: id, peerId: id, choice: choiceIndex });
    onState?.(state);
    return state;
  }

  return {
    get state() { return state; },
    peerId: id,
    roomId: state.roomId,
    role: state.role,
    sendPatch,
    submitPrediction,
    close() {
      if (bc) { bc.onmessage = null; bc.close(); }
    },
  };
}
