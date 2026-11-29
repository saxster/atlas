// engine/explorable-map.js — Pure-leaf TopoJSON shared-arc border morphing + keyboard timeline controller.
// Loud data validation throws on malformed arcs, coordinates, or unsorted stops. Zero Three.js dependencies.

export function validateExplorableMapData(spec) {
  if (!spec || typeof spec !== 'object') {
    throw new TypeError('explorable-map: spec must be an object');
  }
  if (!Array.isArray(spec.stops) || spec.stops.length === 0) {
    throw new RangeError('explorable-map: stops must be a non-empty array');
  }
  for (let i = 1; i < spec.stops.length; i++) {
    if (Number(spec.stops[i].year) < Number(spec.stops[i - 1].year)) {
      throw new RangeError(`explorable-map: stops must be sorted by year (${spec.stops[i - 1].year} > ${spec.stops[i].year})`);
    }
  }
  if (spec.topology) {
    const topo = spec.topology;
    if (!Array.isArray(topo.arcs)) {
      throw new TypeError('explorable-map: topology.arcs must be an array');
    }
    for (let i = 0; i < topo.arcs.length; i++) {
      const arc = topo.arcs[i];
      if (!Array.isArray(arc) || arc.length < 2) {
        throw new RangeError(`explorable-map: topology.arcs[${i}] must contain at least 2 points`);
      }
      for (const pt of arc) {
        if (!Array.isArray(pt) || pt.length < 2 || !Number.isFinite(pt[0]) || !Number.isFinite(pt[1])) {
          throw new TypeError(`explorable-map: topology.arcs[${i}] contains non-finite coordinate`);
        }
      }
    }
  }
  return true;
}

/** Decodes quantized or unquantized TopoJSON arcs into absolute [lon, lat] polylines. */
export function decodeTopoJSONArcs(topology) {
  if (!topology || !Array.isArray(topology.arcs)) {
    throw new TypeError('decodeTopoJSONArcs: topology.arcs must be an array');
  }
  const scale = topology.transform?.scale || [1, 1];
  const translate = topology.transform?.translate || [0, 0];
  const isDelta = Boolean(topology.transform);

  return topology.arcs.map(arc => {
    let x = 0, y = 0;
    return arc.map(([dx, dy]) => {
      if (isDelta) {
        x += dx;
        y += dy;
        return [x * scale[0] + translate[0], y * scale[1] + translate[1]];
      }
      return [dx, dy];
    });
  });
}

/** Resolves a polygon ring from signed TopoJSON arc indices (negative index = ~i reversed). */
export function stitchRingFromArcs(decodedArcs, arcIndices = []) {
  const ring = [];
  for (const rawIdx of arcIndices) {
    const rev = rawIdx < 0;
    const idx = rev ? ~rawIdx : rawIdx;
    const arc = decodedArcs[idx];
    if (!arc) throw new RangeError(`stitchRingFromArcs: missing arc index ${idx}`);
    const pts = rev ? [...arc].reverse() : arc;
    for (let i = 0; i < pts.length; i++) {
      if (ring.length > 0 && i === 0) continue; // avoid duplicate shared vertex
      ring.push(pts[i]);
    }
  }
  return ring;
}

/** Interpolates numeric attributes & visibility weights across ordered temporal stops at a continuous year. */
export function interpolateMapStops(spec, year) {
  validateExplorableMapData(spec);
  const stops = spec.stops;
  const y = Number(year);
  if (y <= stops[0].year) return { stopIndex: 0, fraction: 0, year: stops[0].year, activeStop: stops[0], weights: { [stops[0].id]: 1 } };
  const lastIdx = stops.length - 1;
  if (y >= stops[lastIdx].year) return { stopIndex: lastIdx, fraction: 0, year: stops[lastIdx].year, activeStop: stops[lastIdx], weights: { [stops[lastIdx].id]: 1 } };
  for (let i = 0; i < lastIdx; i++) {
    const a = stops[i], b = stops[i + 1];
    if (y >= a.year && y <= b.year) {
      const span = Math.max(1e-6, b.year - a.year);
      const frac = (y - a.year) / span;
      return {
        stopIndex: frac < 0.5 ? i : i + 1,
        fraction: frac,
        year: y,
        activeStop: frac < 0.5 ? a : b,
        weights: { [a.id]: +(1 - frac).toFixed(4), [b.id]: +frac.toFixed(4) },
      };
    }
  }
  return { stopIndex: lastIdx, fraction: 0, year: stops[lastIdx].year, activeStop: stops[lastIdx], weights: { [stops[lastIdx].id]: 1 } };
}

/** Keyboard-accessible timeline controller for explorable historical/spatial maps. */
export function createExplorableMapController(spec, { onChange = () => {}, keyTarget = null } = {}) {
  validateExplorableMapData(spec);
  let index = 0;

  function setStopIndex(nextIdx) {
    index = Math.max(0, Math.min(spec.stops.length - 1, Number(nextIdx) || 0));
    const state = interpolateMapStops(spec, spec.stops[index].year);
    onChange(state);
    return state;
  }

  const onKeyDown = (e) => {
    if (e.target?.closest?.('input, textarea, select')) return;
    if (e.key === 'ArrowRight') { e.preventDefault?.(); setStopIndex(index + 1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault?.(); setStopIndex(index - 1); }
    else if (e.key === 'Home') { e.preventDefault?.(); setStopIndex(0); }
    else if (e.key === 'End') { e.preventDefault?.(); setStopIndex(spec.stops.length - 1); }
  };

  if (keyTarget && typeof keyTarget.addEventListener === 'function') {
    keyTarget.addEventListener('keydown', onKeyDown);
  }

  return {
    getIndex: () => index,
    getStop: () => spec.stops[index],
    setStopIndex,
    next: () => setStopIndex(index + 1),
    prev: () => setStopIndex(index - 1),
    destroy() {
      if (keyTarget && typeof keyTarget.removeEventListener === 'function') {
        keyTarget.removeEventListener('keydown', onKeyDown);
      }
    },
  };
}
