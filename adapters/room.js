// Optional on-demand remote multiplayer adapter (Colyseus or raw WebSocket) implementing the
// exact same `{ sendPatch, submitPrediction, close }` interface as engine/room.js `createLocalRoom`.
// Zero static external imports; passes auditImportClosure.
import { createRoomState, applyRoomPatch } from '../engine/room.js';

let remotePeerSeq = 0;

export async function connectRemoteRoom({
  url,
  roomName = 'atlas',
  roomId = 'default',
  role = 'peer',
  clientImporter = null,
  onPatch = null,
  onState = null,
} = {}) {
  if (!url) throw new Error('connectRemoteRoom: url required');
  let state = createRoomState({ roomId, role });
  const peerId = `${role}-${++remotePeerSeq}`;

  // Optional Colyseus SDK mode if clientImporter provided or colyseus.js URL requested
  if (typeof clientImporter === 'function') {
    const colyseus = await clientImporter();
    const ClientCtor = colyseus?.Client || colyseus?.default?.Client;
    if (typeof ClientCtor === 'function') {
      const client = new ClientCtor(url);
      const room = await client.joinOrCreate(roomName, { roomId, role, peerId });
      room.onMessage?.('patch', msg => {
        if (msg?.sender === peerId) return;
        if (msg?.patch) {
          state = applyRoomPatch(state, msg.patch);
          onPatch?.(msg.patch, state, msg.sender);
          onState?.(state);
        }
      });
      room.onMessage?.('predict', msg => {
        if (!msg?.peerId || msg.peerId === peerId) return;
        const patch = { predictions: { [msg.peerId]: msg.choice } };
        state = applyRoomPatch(state, patch);
        onPatch?.(patch, state, msg.sender || msg.peerId);
        onState?.(state);
      });
      return {
        get state() { return state; },
        peerId,
        roomId,
        role,
        sendPatch(patch) {
          state = applyRoomPatch(state, patch);
          room.send('patch', { sender: peerId, patch });
          onState?.(state);
          return state;
        },
        submitPrediction(choiceIndex) {
          const patch = { predictions: { [peerId]: choiceIndex } };
          state = applyRoomPatch(state, patch);
          room.send('predict', { sender: peerId, peerId, choice: choiceIndex });
          onState?.(state);
          return state;
        },
        close() { room.leave?.(); },
      };
    }
  }

  // Lightweight WebSocket fallback
  const ws = new WebSocket(url);
  const outQueue = [];
  const onWsMsg = ev => {
    try {
      const msg = JSON.parse(String(ev.data || '{}'));
      if (msg.sender === peerId) return;
      if (msg.type === 'predict' && msg.peerId) {
        const patch = { predictions: { [msg.peerId]: msg.choice } };
        state = applyRoomPatch(state, patch);
        onPatch?.(patch, state, msg.sender || msg.peerId);
        onState?.(state);
      } else if (msg.patch) {
        state = applyRoomPatch(state, msg.patch);
        onPatch?.(msg.patch, state, msg.sender);
        onState?.(state);
      }
    } catch {}
  };
  const onWsOpen = () => {
    while (outQueue.length && ws.readyState === 1) {
      ws.send(outQueue.shift());
    }
  };
  ws.addEventListener('message', onWsMsg);
  ws.addEventListener('open', onWsOpen);
  const sendJson = obj => {
    const raw = JSON.stringify(obj);
    if (ws.readyState === 1) ws.send(raw);
    else if (ws.readyState === 0) {
      if (outQueue.length >= 256) outQueue.shift();
      outQueue.push(raw);
    }
  };

  return {
    get state() { return state; },
    peerId,
    roomId,
    role,
    sendPatch(patch) {
      state = applyRoomPatch(state, patch);
      sendJson({ type: 'patch', roomId, sender: peerId, patch });
      onState?.(state);
      return state;
    },
    submitPrediction(choiceIndex) {
      const patch = { predictions: { [peerId]: choiceIndex } };
      state = applyRoomPatch(state, patch);
      sendJson({ type: 'predict', roomId, sender: peerId, peerId, choice: choiceIndex });
      onState?.(state);
      return state;
    },
    close() {
      outQueue.length = 0;
      ws.removeEventListener('message', onWsMsg);
      ws.removeEventListener('open', onWsOpen);
      ws.close();
    },
  };
}
