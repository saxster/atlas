// Pure Ink-subset narrative parser, deterministic branching runtime, and static graph auditor.
// Drives Atlas's 8th Grammar (`story`) via stage #tags (# cam:, # set:, # lit:, # sfx:, # voice:, # check:)
// with zero DOM, zero Three.js, and zero Node built-ins.
import { validateParams } from './motion.js';

function evalExpr(expr, vars) {
  const s = String(expr ?? '').trim();
  if (!s) return undefined;
  if (s === 'true') return true;
  if (s === 'false') return false;
  if (/^-?\d+(?:\.\d+)?$/.test(s)) return Number(s);
  if (/^"[^"]*"$|^'[^']*'$/.test(s)) return s.slice(1, -1);

  // Safe tokenized expression evaluator (arithmetic, comparisons, boolean ops, identifiers)
  const tokens = s.match(/<=|>=|==|!=|&&|\|\||[()+\-*/%<>!]|"[^"]*"|'[^']*'|-?\d+(?:\.\d+)?|[A-Za-z_]\w*/g);
  if (!tokens) return s;
  let pos = 0;
  const peek = () => tokens[pos];
  const eat = () => tokens[pos++];

  const parsePrimary = () => {
    const t = eat();
    if (t === undefined) return 0;
    if (t === '(') {
      const v = parseOr();
      if (peek() === ')') eat();
      return v;
    }
    if (t === '!' || t === 'not') return !parsePrimary();
    if (t === '-') return -Number(parsePrimary());
    if (t === 'true') return true;
    if (t === 'false') return false;
    if (/^-?\d+(?:\.\d+)?$/.test(t)) return Number(t);
    if ((t.startsWith('"') && t.endsWith('"')) || (t.startsWith("'") && t.endsWith("'"))) return t.slice(1, -1);
    return Object.prototype.hasOwnProperty.call(vars, t) ? vars[t] : 0;
  };
  const parseMul = () => {
    let v = parsePrimary();
    while (peek() === '*' || peek() === '/' || peek() === '%') {
      const op = eat(), r = parsePrimary();
      if (op === '*') v = Number(v) * Number(r);
      else if (op === '/') v = Number(r) === 0 ? 0 : Number(v) / Number(r);
      else v = Number(v) % Number(r);
    }
    return v;
  };
  const parseAdd = () => {
    let v = parseMul();
    while (peek() === '+' || peek() === '-') {
      const op = eat(), r = parseMul();
      if (op === '+') v = (typeof v === 'string' || typeof r === 'string') ? String(v) + String(r) : Number(v) + Number(r);
      else v = Number(v) - Number(r);
    }
    return v;
  };
  const parseCmp = () => {
    let v = parseAdd();
    while (['<', '<=', '>', '>=', '==', '!='].includes(peek())) {
      const op = eat(), r = parseAdd();
      if (op === '<') v = v < r;
      else if (op === '<=') v = v <= r;
      else if (op === '>') v = v > r;
      else if (op === '>=') v = v >= r;
      else if (op === '==') v = v == r;
      else v = v != r;
    }
    return v;
  };
  const parseAnd = () => {
    let v = parseCmp();
    while (peek() === '&&' || peek() === 'and') { eat(); v = Boolean(v) && Boolean(parseCmp()); }
    return v;
  };
  const parseOr = () => {
    let v = parseAnd();
    while (peek() === '||' || peek() === 'or') { eat(); v = Boolean(v) || Boolean(parseAnd()); }
    return v;
  };
  return parseOr();
}

function interpolateText(text, vars) {
  return String(text || '').replace(/\{([^{}]+)\}/g, (_, inner) => {
    const colonIdx = inner.indexOf(':');
    if (colonIdx >= 0) {
      const cond = inner.slice(0, colonIdx);
      const rest = inner.slice(colonIdx + 1);
      const pipeIdx = rest.indexOf('|');
      const truthy = pipeIdx >= 0 ? rest.slice(0, pipeIdx) : rest;
      const falsy = pipeIdx >= 0 ? rest.slice(pipeIdx + 1) : '';
      return evalExpr(cond, vars) ? truthy.trim() : falsy.trim();
    }
    const val = evalExpr(inner, vars);
    return val === undefined ? '' : String(val);
  });
}

export function parseTag(rawTag) {
  const txt = String(rawTag || '').trim();
  const colon = txt.indexOf(':');
  if (colon < 0) return { raw: txt, key: txt.toLowerCase(), value: true };
  const key = txt.slice(0, colon).trim().toLowerCase();
  const value = txt.slice(colon + 1).trim();
  return { raw: txt, key, value };
}

function splitInlineTags(line) {
  const MARK = '\x00HASH\x00';
  const safe = String(line || '').replace(/\\#/g, MARK);
  const parts = safe.split('#');
  const text = parts[0].replaceAll(MARK, '#').trim();
  const tags = parts.slice(1).map(p => parseTag(p.replaceAll(MARK, '#'))).filter(t => t.raw);
  return { text, tags };
}

export function parseInk(source = '') {
  const lines = String(source || '').replace(/\r\n?/g, '\n').split('\n');
  const vars = {};
  const knots = {};
  const knotOrder = [];
  let currentKnot = '__start__';
  let currentStitch = '';
  const ensureSection = (k, s = '') => {
    const id = s ? `${k}.${s}` : k;
    if (!knots[id]) {
      knots[id] = { id, knot: k, stitch: s, ops: [] };
      knotOrder.push(id);
    }
    return knots[id];
  };
  let cur = ensureSection(currentKnot);

  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i];
    let trimmed = raw.trim();
    if (!trimmed || trimmed.startsWith('//')) continue;
    if (/^-\s+(?!>)/.test(trimmed)) trimmed = trimmed.replace(/^-\s+(?:\([^)]*\)\s*)?/, '').trim();
    if (!trimmed) continue;

    // VAR name = expr (allowed anywhere in header or script)
    const varMatch = /^VAR\s+([A-Za-z_]\w*)\s*=\s*(.+)$/.exec(trimmed);
    if (varMatch) {
      vars[varMatch[1]] = evalExpr(varMatch[2], vars);
      continue;
    }

    // == knot == or === knot ===
    const knotMatch = /^={2,}\s*([A-Za-z_][\w-]*)\s*=*$/.exec(trimmed);
    if (knotMatch) {
      currentKnot = knotMatch[1];
      currentStitch = '';
      cur = ensureSection(currentKnot);
      continue;
    }

    // = stitch
    const stitchMatch = /^=\s*([A-Za-z_][\w-]*)$/.exec(trimmed);
    if (stitchMatch) {
      currentStitch = stitchMatch[1];
      cur = ensureSection(currentKnot, currentStitch);
      continue;
    }

    // ~ mutation
    const mutMatch = /^~\s*([A-Za-z_]\w*)\s*=\s*(.+)$/.exec(trimmed);
    if (mutMatch) {
      cur.ops.push({ type: 'set', name: mutMatch[1], expr: mutMatch[2] });
      continue;
    }

    // Choice: * or + with optional {cond} and [label]
    const chMatch = /^([*+])\s*(?:\{([^}]+)\}\s*)?(?:\[([^\]]+)\]\s*)?(.*)$/.exec(trimmed);
    if (chMatch) {
      const sticky = chMatch[1] === '+';
      const cond = chMatch[2] ? chMatch[2].trim() : null;
      const bracketLabel = chMatch[3] ? chMatch[3].trim() : null;
      let restRaw = chMatch[4] ? chMatch[4].trim() : '';

      // Extract inline -> target divert before splitting tags or choice label
      let inlineDivertTarget = null;
      const divRe = /(?:^|\s)->\s*([A-Za-z_][\w.-]*)(?=\s*$|\s+#)/;
      const divFound = divRe.exec(restRaw);
      if (divFound) {
        inlineDivertTarget = divFound[1];
        restRaw = (restRaw.slice(0, divFound.index) + restRaw.slice(divFound.index + divFound[0].length)).trim();
      }

      const { text: restText, tags } = splitInlineTags(restRaw);
      const label = bracketLabel || restText || 'Continue';
      const inlineText = bracketLabel ? restText : (inlineDivertTarget ? '' : restText);

      const subOps = [];
      if (inlineText) {
        subOps.push({ type: 'line', text: inlineText, tags });
      } else if (tags.length) {
        subOps.push({ type: 'tags', tags });
      }
      if (inlineDivertTarget) {
        subOps.push({ type: 'divert', target: inlineDivertTarget });
      }

      // Consume indented continuation lines belonging to this choice body
      while (i + 1 < lines.length) {
        const nextRaw = lines[i + 1];
        const nextTrim = nextRaw.trim();
        if (!nextTrim) break;
        if (/^(?:={2,}|=|[*+])/.test(nextTrim)) break;
        if (!/^(?:\s{2,}|\t)/.test(nextRaw)) break;
        i++;
        if (nextTrim.startsWith('//')) continue;
        const sm = /^~\s*([A-Za-z_]\w*)\s*=\s*(.+)$/.exec(nextTrim);
        if (sm) { subOps.push({ type: 'set', name: sm[1], expr: sm[2] }); continue; }
        const dm = /^->\s*([A-Za-z_][\w.-]*)$/.exec(nextTrim);
        if (dm) { subOps.push({ type: 'divert', target: dm[1] }); continue; }
        const parsed = splitInlineTags(nextTrim);
        if (parsed.text || parsed.tags.length) subOps.push({ type: 'line', text: parsed.text, tags: parsed.tags });
      }

      cur.ops.push({
        type: 'choice',
        uid: `${cur.id}:${cur.ops.length}`,
        sticky,
        cond,
        label,
        ops: subOps,
      });
      continue;
    }

    // -> target divert
    const divMatch = /^->\s*([A-Za-z_][\w.-]*)$/.exec(trimmed);
    if (divMatch) {
      cur.ops.push({ type: 'divert', target: divMatch[1] });
      continue;
    }

    // Standalone # tag line or prose line
    const parsed = splitInlineTags(trimmed);
    if (parsed.text || parsed.tags.length) {
      cur.ops.push({ type: 'line', text: parsed.text, tags: parsed.tags });
    }
  }

  const entry = knots.__start__?.ops?.length
    ? '__start__'
    : (knotOrder.find(id => id !== '__start__') || '__start__');

  return { entry, vars, knots, knotOrder };
}

function resolveDivertTarget(target, currentKnotId, compiledOrKnots) {
  const knots = compiledOrKnots?.knots || compiledOrKnots;
  const order = compiledOrKnots?.knotOrder || Object.keys(knots || {});
  if (target === 'END' || target === 'DONE') return target;
  let resolved = target;
  if (!knots[resolved]) {
    const baseKnot = currentKnotId.split('.')[0];
    const scoped = `${baseKnot}.${target}`;
    if (knots[scoped]) resolved = scoped;
  }
  const sec = knots[resolved];
  if (sec && sec.ops.length === 0 && !resolved.includes('.')) {
    const firstStitch = order.find(id => id.startsWith(resolved + '.'));
    if (firstStitch) resolved = firstStitch;
  }
  return resolved;
}

export function collectStageOp(tag, stageOps) {
  const k = tag.key;
  const v = tag.value;
  if (k === 'cam') stageOps.cam = String(v);
  else if (k === 'lit') stageOps.lit = String(v);
  else if (k === 'sfx') stageOps.sfx = String(v);
  else if (k === 'voice') stageOps.voice = String(v);
  else if (k === 'set') {
    const eq = String(v).indexOf('=');
    if (eq > 0) {
      const pKey = String(v).slice(0, eq).trim();
      const rawVal = String(v).slice(eq + 1).trim();
      if (rawVal !== '') {
        const num = Number(rawVal);
        stageOps.set[pKey] = rawVal === 'true' ? true : rawVal === 'false' ? false : (Number.isFinite(num) ? num : rawVal);
      }
    }
  } else if (k === 'check') {
    const eq = String(v).indexOf('=');
    if (eq > 0) {
      stageOps.checks.push({ skill: String(v).slice(0, eq).trim(), state: String(v).slice(eq + 1).trim() });
    } else {
      stageOps.checks.push({ skill: String(v).trim(), state: 'own' });
    }
  }
}

export function createStory(compiledOrSource) {
  const compiled = typeof compiledOrSource === 'string' ? parseInk(compiledOrSource) : compiledOrSource;
  if (!compiled || !compiled.knots) throw new TypeError('createStory: compiled story or source required');

  let vars = { ...(compiled.vars || {}) };
  let knot = compiled.entry;
  let ip = 0;
  let ended = false;
  let consumedChoices = new Set();
  let pendingQueue = [];
  let currentChoices = [];

  function runContinue() {
    const lines = [];
    const tags = [];
    const stageOps = { cam: null, lit: null, sfx: null, voice: null, set: {}, checks: [] };
    currentChoices = [];

    let guard = 0;
    while (!ended && guard++ < 512) {
      if (pendingQueue.length) {
        const op = pendingQueue.shift();
        if (op.type === 'set') {
          vars[op.name] = evalExpr(op.expr, vars);
          continue;
        }
        if (op.type === 'tags') {
          for (const t of op.tags) { tags.push(t); collectStageOp(t, stageOps); }
          continue;
        }
        if (op.type === 'line') {
          if (op.text) lines.push(interpolateText(op.text, vars));
          for (const t of op.tags || []) { tags.push(t); collectStageOp(t, stageOps); }
          continue;
        }
        if (op.type === 'divert') {
          const next = resolveDivertTarget(op.target, knot, compiled);
          if (next === 'END' || next === 'DONE' || !compiled.knots[next]) {
            ended = true;
            break;
          }
          knot = next;
          ip = 0;
          continue;
        }
      }

      let sec = compiled.knots[knot];
      if (sec && sec.ops.length === 0 && !knot.includes('.')) {
        const firstStitch = (compiled.knotOrder || []).find(id => id.startsWith(knot + '.'));
        if (firstStitch) { knot = firstStitch; sec = compiled.knots[knot]; ip = 0; }
      }
      if (!sec || ip >= sec.ops.length) {
        ended = true;
        break;
      }

      const op = sec.ops[ip++];
      if (op.type === 'set') {
        vars[op.name] = evalExpr(op.expr, vars);
      } else if (op.type === 'tags') {
        for (const t of op.tags) { tags.push(t); collectStageOp(t, stageOps); }
      } else if (op.type === 'line') {
        if (op.text) lines.push(interpolateText(op.text, vars));
        for (const t of op.tags || []) { tags.push(t); collectStageOp(t, stageOps); }
      } else if (op.type === 'divert') {
        const next = resolveDivertTarget(op.target, knot, compiled);
        if (next === 'END' || next === 'DONE' || !compiled.knots[next]) {
          ended = true;
          break;
        }
        knot = next;
        ip = 0;
      } else if (op.type === 'choice') {
        // Gather contiguous choice block
        const block = [op];
        while (ip < sec.ops.length && sec.ops[ip].type === 'choice') {
          block.push(sec.ops[ip++]);
        }
        currentChoices = block.filter(ch => {
          if (!ch.sticky && consumedChoices.has(ch.uid)) return false;
          if (ch.cond && !evalExpr(ch.cond, vars)) return false;
          return true;
        }).map((ch, idx) => ({
          index: idx,
          uid: ch.uid,
          label: interpolateText(ch.label, vars),
          sticky: ch.sticky,
          ops: ch.ops,
        }));
        if (!currentChoices.length) {
          if (ip >= sec.ops.length) { ended = true; break; }
          continue;
        }
        break;
      }
    }

    return {
      lines,
      tags,
      stageOps,
      choices: currentChoices.map(({ index, label, sticky }) => ({ index, label, sticky })),
      ended: ended && currentChoices.length === 0,
      knot,
      vars: { ...vars },
    };
  }

  return {
    continue: runContinue,
    choose(index) {
      const ch = currentChoices[index];
      if (!ch) throw new RangeError(`story.choose: invalid choice index ${index}`);
      if (!ch.sticky) consumedChoices.add(ch.uid);
      pendingQueue = [...(ch.ops || [])];
      currentChoices = [];
      return runContinue();
    },
    setVar(key, val) { vars[key] = val; },
    getVar(key) { return vars[key]; },
    getState() {
      return { knot, ip, ended, vars: { ...vars }, consumed: [...consumedChoices] };
    },
    saveState() {
      return JSON.stringify({ knot, ip, ended, vars, consumed: [...consumedChoices], currentChoices, pendingQueue });
    },
    loadState(jsonOrObj) {
      const s = typeof jsonOrObj === 'string' ? JSON.parse(jsonOrObj) : jsonOrObj;
      knot = s.knot || compiled.entry;
      ip = Number(s.ip) || 0;
      ended = Boolean(s.ended);
      vars = { ...(compiled.vars || {}), ...(s.vars || {}) };
      consumedChoices = new Set(Array.isArray(s.consumed) ? s.consumed : []);
      pendingQueue = Array.isArray(s.pendingQueue) ? s.pendingQueue : [];
      currentChoices = Array.isArray(s.currentChoices) ? s.currentChoices : [];
    },
    reset() {
      vars = { ...(compiled.vars || {}) };
      knot = compiled.entry;
      ip = 0;
      ended = false;
      consumedChoices = new Set();
      pendingQueue = [];
      currentChoices = [];
    },
  };
}

export function auditStoryGraph(compiledOrSource, { paramSchema = null, pages = null, assemblies = null } = {}) {
  const compiled = typeof compiledOrSource === 'string' ? parseInk(compiledOrSource) : compiledOrSource;
  const allIds = Object.keys(compiled.knots || {});
  const reachable = new Set();
  const danglingDiverts = [];
  const deadEnds = [];
  const paramErrors = [];
  const tagErrors = [];
  const queue = [resolveDivertTarget(compiled.entry, compiled.entry, compiled)];
  const pageSet = Array.isArray(pages) ? new Set(pages) : null;
  const asmSet = Array.isArray(assemblies) ? new Set(assemblies) : null;

  const inspectTags = (tags = [], where) => {
    for (const tag of tags || []) {
      if (paramSchema && tag.key === 'set') {
        const stageOps = { set: {}, checks: [] };
        collectStageOp(tag, stageOps);
        for (const [k, v] of Object.entries(stageOps.set)) {
          if (!(k in paramSchema)) {
            paramErrors.push(`${where}: unknown param "${k}"`);
          } else {
            const res = validateParams({ [k]: paramSchema[k] }, { [k]: v });
            if (!res.ok || res.clamped.length) {
              paramErrors.push(`${where}: param ${k}=${v} out of bounds or invalid`);
            }
          }
        }
      }
      if (pageSet && tag.key === 'cam' && !pageSet.has(String(tag.value))) {
        tagErrors.push(`${where}: unknown cam "${tag.value}"`);
      }
      if (asmSet && tag.key === 'lit' && tag.value !== 'none' && !asmSet.has(String(tag.value))) {
        tagErrors.push(`${where}: unknown lit "${tag.value}"`);
      }
    }
  };

  while (queue.length) {
    const id = queue.shift();
    if (reachable.has(id) || !compiled.knots[id]) continue;
    reachable.add(id);
    const sec = compiled.knots[id];
    let hasExit = false;

    const visitOp = op => {
      if (op.type === 'line' || op.type === 'tags') inspectTags(op.tags, id);
      if (op.type === 'divert') {
        hasExit = true;
        const resolved = resolveDivertTarget(op.target, id, compiled);
        if (resolved !== 'END' && resolved !== 'DONE') {
          if (!compiled.knots[resolved]) danglingDiverts.push({ from: id, target: op.target });
          else if (!reachable.has(resolved)) queue.push(resolved);
        }
      } else if (op.type === 'choice') {
        hasExit = true;
        for (const sub of op.ops || []) visitOp(sub);
      }
    };

    for (const op of sec.ops) visitOp(op);
    if (!hasExit && sec.ops.length > 0) deadEnds.push(id);
  }

  const unreachable = allIds.filter(id => id !== '__start__' && compiled.knots[id].ops.length > 0 && !reachable.has(id));
  const ok = danglingDiverts.length === 0 && unreachable.length === 0 && deadEnds.length === 0 && paramErrors.length === 0 && tagErrors.length === 0;
  return { ok, entry: compiled.entry, knots: allIds, reachable: [...reachable], unreachable, danglingDiverts, deadEnds, paramErrors, tagErrors };
}

/**
 * Extracts a canonical `{ nodes, edges }` directed graph from a compiled or raw Ink story,
 * co-located with parseInk/auditStoryGraph so Ink AST changes stay inside one module.
 */
export function storyToGraph(compiledOrSource) {
  const compiled = typeof compiledOrSource === 'string' ? parseInk(compiledOrSource) : compiledOrSource;
  const audit = auditStoryGraph(compiled);
  const reachableSet = new Set(audit.reachable);
  const deadEndSet = new Set(audit.deadEnds);
  const entryId = resolveDivertTarget(compiled.entry, compiled.entry, compiled);

  const nodes = [];
  const nodeIds = new Set();
  const edges = [];

  for (const id of audit.knots) {
    const sec = compiled.knots[id];
    if (id === '__start__' && (!sec || sec.ops.length === 0)) continue;
    let choiceCount = 0;
    for (const op of sec?.ops || []) if (op.type === 'choice') choiceCount++;
    nodeIds.add(id);
    nodes.push({
      id,
      label: id.replace(/_/g, ' '),
      isEntry: id === entryId,
      isReachable: reachableSet.has(id),
      isDeadEnd: deadEndSet.has(id),
      choiceCount,
      tone: id === entryId ? 'accent' : (!reachableSet.has(id) || deadEndSet.has(id) ? 'danger' : 'sky'),
    });
  }

  let edgeIdx = 0;
  const pushEdge = (from, rawTarget, kind, label = '') => {
    const resolved = resolveDivertTarget(rawTarget, from, compiled);
    if (resolved === 'END' || resolved === 'DONE') return;
    const dangling = !compiled.knots[resolved];
    if (dangling && !nodeIds.has(resolved)) {
      nodeIds.add(resolved);
      nodes.push({
        id: resolved,
        label: `${resolved} (missing)`,
        isEntry: false,
        isReachable: false,
        isDeadEnd: true,
        choiceCount: 0,
        dangling: true,
        tone: 'danger',
      });
    }
    edges.push({
      id: `se_${edgeIdx++}_${from}->${resolved}`,
      from,
      to: resolved,
      label: label || (kind === 'divert' ? '' : kind),
      kind,
      dangling,
      dashed: kind === 'choice' || dangling,
      tone: dangling ? 'danger' : 'ink',
    });
  };

  for (const id of audit.knots) {
    if (!nodeIds.has(id)) continue;
    const sec = compiled.knots[id];
    const visit = (op, choiceLabel = '') => {
      if (op.type === 'divert') {
        pushEdge(id, op.target, choiceLabel ? 'choice' : 'divert', choiceLabel);
      } else if (op.type === 'choice') {
        const lbl = String(op.label || '').trim();
        for (const sub of op.ops || []) visit(sub, lbl);
      }
    };
    for (const op of sec?.ops || []) visit(op);
  }

  return { directed: true, entry: entryId, nodes, edges, audit };
}
