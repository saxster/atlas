// cli/gate.mjs — Model-First & Read-Before-Write verification gate for @saxster/atlas.
// Can be called directly (`npx atlas gate <file-path> [--transcript <jsonl>]`) or wired as a
// Claude Code PreToolUse hook reading JSON from stdin. Fails open on unrelated files or hook parse errors.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { auditFigureDir } from './check.mjs';
import { lintUiFiles, DEFAULT_UI_LINT_PATHS } from './ui-lint.mjs';

const GATED_SCENE_FILES = new Set(['world.js', 'figure.js', 'chapter.js', 'pages.js', 'practice.js']);
const GATED_WRITE_TOOLS = new Set(['Write', 'Edit', 'MultiEdit', 'NotebookEdit', 'apply_patch', 'write_file', 'edit_file']);

export function transcriptSatisfied(transcriptPath) {
  if (!transcriptPath || !fs.existsSync(transcriptPath)) return true;
  try {
    const raw = fs.readFileSync(transcriptPath, 'utf8');
    return (
      raw.includes('SKILL.md') ||
      raw.includes('API.md') ||
      raw.includes('CLAUDE.md') ||
      raw.includes('examples/minimal/') ||
      raw.includes('atlas boot') ||
      raw.includes('atlas.mjs boot') ||
      raw.includes('atlas new') ||
      raw.includes('atlas.mjs new')
    );
  } catch {
    return true;
  }
}

export function evaluateGate(targetFile, { transcriptPath = null } = {}) {
  if (process.env.ATLAS_GATE_DISABLE) {
    return { allowed: true, gate: null, reason: null };
  }
  if (!targetFile || typeof targetFile !== 'string') {
    return { allowed: true, gate: null, reason: null };
  }
  const absTarget = path.resolve(targetFile);
  const base = path.basename(absTarget);
  if (!GATED_SCENE_FILES.has(base)) {
    return { allowed: true, gate: null, reason: null };
  }

  const figDir = path.dirname(absTarget);
  const relDir = path.relative(process.cwd(), figDir) || '.';
  const audit = auditFigureDir(figDir, { runChecks: true });
  if (!audit.ok) {
    const reason = [
      `MODEL-FIRST GATE: Cannot write ${base} in ${relDir}/ until ${relDir}/model.js (pure, no DOM/Three.js) and ${relDir}/checks.mjs exist and pass 'npx atlas check ${relDir}'.`,
      ...audit.errors.map(e => `  - ${e}`),
    ].join('\n');
    return {
      allowed: false,
      gate: 'model-first',
      reason,
      errors: audit.errors,
    };
  }

  if (base === 'world.js' && !fs.existsSync(absTarget) && transcriptPath && !transcriptSatisfied(transcriptPath)) {
    const reason = [
      `READ-BEFORE-WRITE GATE: Creating a new ${relDir}/world.js without reading the Atlas protocol in this session.`,
      `Run 'npx atlas boot <grammar>' (or read SKILL.md / docs/API.md / examples/minimal/<grammar>/) first, then retry the write.`,
    ].join('\n');
    return {
      allowed: false,
      gate: 'read-before-write',
      reason,
      errors: [reason],
    };
  }

  return {
    allowed: true,
    gate: null,
    reason: null,
    pass: audit.pass,
  };
}

export function validateWaivers(waiversInput, { now = new Date() } = {}) {
  let list = [];
  if (typeof waiversInput === 'string') {
    if (!fs.existsSync(waiversInput)) {
      return { active: [], expired: [], invalid: [], valid: true };
    }
    try {
      const parsed = JSON.parse(fs.readFileSync(waiversInput, 'utf8'));
      list = Array.isArray(parsed) ? parsed : (Array.isArray(parsed?.waivers) ? parsed.waivers : []);
    } catch (err) {
      return {
        active: [],
        expired: [],
        invalid: [{ reason: `Invalid waivers JSON: ${err.message}` }],
        valid: false,
      };
    }
  } else if (Array.isArray(waiversInput)) {
    list = waiversInput;
  } else if (Array.isArray(waiversInput?.waivers)) {
    list = waiversInput.waivers;
  }

  const nowMs = now.getTime();
  const active = [];
  const expired = [];
  const invalid = [];

  for (const w of list) {
    const rule = typeof w?.rule === 'string' ? w.rule.trim() : '';
    const reason = typeof w?.reason === 'string' ? w.reason.trim() : '';
    const expiresAt = typeof w?.expiresAt === 'string' ? w.expiresAt.trim() : '';
    const expMs = expiresAt ? Date.parse(expiresAt) : NaN;

    if (!rule || reason.length < 8 || !Number.isFinite(expMs)) {
      invalid.push({ ...(w || {}), error: 'Waiver requires non-empty `rule`, `reason` (>=8 chars), and valid ISO `expiresAt`.' });
      continue;
    }
    if (expMs <= nowMs) {
      expired.push({ ...w, error: `Waiver for \`${rule}\` expired at ${expiresAt}` });
      continue;
    }
    active.push({ ...w, rule, reason, expiresAt });
  }

  return {
    active,
    expired,
    invalid,
    valid: expired.length === 0 && invalid.length === 0,
  };
}

export function checkAntiGaming(diffText = '') {
  const text = String(diffText || '');
  const violations = [];
  const lines = text.split('\n');
  const isDiff = lines.some(l => l.startsWith('+++ ') || l.startsWith('@@ '));

  lines.forEach((raw, idx) => {
    if (isDiff && !raw.startsWith('+')) return;
    if (raw.startsWith('+++')) return;
    const line = isDiff ? raw.slice(1) : raw;
    if (/^\s*\/\//.test(line)) return;
    if (/^\s*(?:(?:await\s+)?(?:describe|it|test)\.(?:skip|only)|x(?:it|test|describe))\s*\(/.test(line)) {
      violations.push({ kind: 'test-skip-or-only', line: idx + 1, text: line.trim().slice(0, 120) });
    }
    if (/Tolerance\s*[:=]\s*99|near\([^)]*,\s*10{2,}/.test(line)) {
      violations.push({ kind: 'lowered-tolerance', line: idx + 1, text: line.trim().slice(0, 120) });
    }
  });

  return {
    clean: violations.length === 0,
    violations,
  };
}

export function formatHookDecision({ allow = true, reason = '', hookEventName = 'Stop' } = {}) {
  const decision = allow ? 'approve' : 'block';
  return {
    decision,
    reason,
    hookSpecificOutput: {
      hookEventName,
      decision,
      reason,
    },
  };
}

export function buildEvidenceReport({
  target = '.',
  round = 1,
  maxRounds = 3,
  checks = {},
  waivers = null,
  antiGaming = null,
  pass = false,
} = {}) {
  const clampedRound = Math.max(1, Math.round(Number(round) || 1));
  const clampedMax = Math.max(1, Math.min(3, Math.round(Number(maxRounds) || 3)));
  return {
    schema: 'atlas.evidence.v1',
    target,
    timestamp: new Date().toISOString(),
    round: clampedRound,
    maxRounds: clampedMax,
    checks,
    waivers,
    antiGaming,
    pass: Boolean(pass),
    escalate: !pass && clampedRound >= clampedMax,
  };
}

export function evaluateFinishGate({
  root = process.cwd(),
  target = '.',
  waiversPath = '.atlas/waivers.json',
  evidencePath = null,
  round = 1,
  maxRounds = 3,
  diffText = null,
  lintPaths = null,
  now = new Date(),
} = {}) {
  const clampedMax = Math.max(1, Math.min(3, Math.round(Number(maxRounds) || 3)));
  const clampedRound = Math.max(1, Math.round(Number(round) || 1));

  const absWaivers = waiversPath ? path.resolve(root, waiversPath) : null;
  const waivers = validateWaivers(absWaivers, { now });

  const absTarget = path.resolve(root, target || '.');
  const isFigure = fs.existsSync(path.join(absTarget, 'model.js')) || fs.existsSync(path.join(absTarget, 'chapter.js'));
  const figureAudit = isFigure ? auditFigureDir(absTarget, { runChecks: true }) : null;

  const uiReport = lintUiFiles(lintPaths || DEFAULT_UI_LINT_PATHS, { root });
  const activeWaivedRules = new Set(waivers.active.map(w => w.rule));
  const unwaivedUiErrors = uiReport.findings.filter(f => f.severity === 'error' && !activeWaivedRules.has(f.rule));

  let resolvedDiff = diffText;
  if (resolvedDiff === null) {
    try {
      resolvedDiff = execFileSync('git', ['diff', '--unified=0'], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
    } catch {
      resolvedDiff = '';
    }
  }
  const antiGaming = checkAntiGaming(resolvedDiff);

  const reasons = [];
  if (!waivers.valid) {
    reasons.push(...waivers.expired.map(e => e.error), ...waivers.invalid.map(e => e.error));
  }
  if (figureAudit && !figureAudit.ok) {
    reasons.push(...figureAudit.errors);
  }
  if (unwaivedUiErrors.length) {
    reasons.push(...unwaivedUiErrors.map(f => `ui-lint ${f.file}:${f.line} [${f.rule}] ${f.message}`));
  }
  if (!antiGaming.clean) {
    reasons.push(...antiGaming.violations.map(v => `anti-gaming [${v.kind}] line ${v.line}: ${v.text}`));
  }

  const pass = reasons.length === 0;
  const roundExhausted = !pass && clampedRound >= clampedMax;
  const checks = {
    modelAudit: figureAudit ? { ok: figureAudit.ok, passCount: figureAudit.pass, errors: figureAudit.errors } : { skipped: true },
    uiLint: { filesChecked: uiReport.filesChecked, errors: unwaivedUiErrors.length, warnings: uiReport.warnings },
  };
  const evidence = buildEvidenceReport({
    target,
    round: clampedRound,
    maxRounds: clampedMax,
    checks,
    waivers,
    antiGaming,
    pass,
  });

  if (evidencePath) {
    const absEv = path.resolve(root, evidencePath);
    fs.mkdirSync(path.dirname(absEv), { recursive: true });
    fs.writeFileSync(absEv, JSON.stringify(evidence, null, 2) + '\n');
  }

  return {
    allowed: pass,
    pass,
    round: clampedRound,
    maxRounds: clampedMax,
    escalate: roundExhausted,
    reasons,
    evidence,
  };
}

export async function gateCli(targetArg, {
  transcriptPath = null,
  finish = false,
  hook = false,
  done = false,
  round = 1,
  maxRounds = 3,
  waiversPath = '.atlas/waivers.json',
  evidencePath = null,
  root = process.cwd(),
} = {}) {
  if (finish) {
    const res = evaluateFinishGate({
      root,
      target: targetArg || '.',
      waiversPath,
      evidencePath,
      round,
      maxRounds,
    });
    if (hook) {
      // Stop hook: block up to maxRounds when checks fail; approve cleanly on pass or circuit-breaker exhaustion if --done.
      const allow = res.pass || (done && res.escalate);
      const reason = res.pass
        ? `Atlas finish gate passed (${res.evidence.checks.uiLint.filesChecked} UI files clean).`
        : (allow ? `ESCALATE after ${res.round}/${res.maxRounds} rounds: ${res.reasons.slice(0, 3).join(' | ')}` : res.reasons.slice(0, 4).join('\n'));
      console.log(JSON.stringify(formatHookDecision({ allow, reason, hookEventName: 'Stop' })));
      return { exitCode: 0, ...res, allow };
    }
    if (res.pass) {
      console.log(`PASS finish gate (round ${res.round}/${res.maxRounds}): clean`);
      return { exitCode: 0, ...res };
    }
    for (const r of res.reasons) console.error('FAIL finish gate:', r);
    return { exitCode: res.escalate ? 2 : 1, ...res };
  }

  if (targetArg) {
    const res = evaluateGate(targetArg, { transcriptPath });
    if (res.allowed) {
      console.log(`PASS gate: ${targetArg} (${res.pass ?? 0} model checks pass)`);
      return { exitCode: 0, ...res };
    }
    console.error(res.reason);
    return { exitCode: 1, ...res };
  }

  if (process.stdin.isTTY) {
    return { exitCode: 0, allowed: true };
  }

  let raw = '';
  try {
    raw = fs.readFileSync(0, 'utf8');
  } catch {
    return { exitCode: 0, allowed: true };
  }
  if (!raw.trim()) return { exitCode: 0, allowed: true };

  try {
    const data = JSON.parse(raw);
    if (data.hook_event_name === 'Stop') {
      const res = evaluateFinishGate({
        root,
        target: targetArg || '.',
        waiversPath,
        evidencePath,
        round: Number(data.round || round) || 1,
        maxRounds,
      });
      const allow = res.pass || res.escalate;
      const reason = res.pass ? 'Finish gate clean.' : res.reasons.slice(0, 4).join('\n');
      console.log(JSON.stringify(formatHookDecision({ allow, reason, hookEventName: 'Stop' })));
      return { exitCode: 0, ...res };
    }
    if (data.hook_event_name && data.hook_event_name !== 'PreToolUse') {
      return { exitCode: 0, allowed: true };
    }
    if (data.tool_name && !GATED_WRITE_TOOLS.has(data.tool_name)) {
      return { exitCode: 0, allowed: true };
    }
    const inp = data.tool_input || {};
    const fp = inp.file_path || inp.notebook_path || inp.path || inp.Path || '';
    if (!fp) return { exitCode: 0, allowed: true };

    const res = evaluateGate(fp, { transcriptPath: data.transcript_path || transcriptPath });
    if (!res.allowed) {
      console.log(JSON.stringify({
        hookSpecificOutput: {
          hookEventName: 'PreToolUse',
          permissionDecision: 'deny',
          permissionDecisionReason: res.reason,
        },
      }));
    }
    return { exitCode: 0, ...res };
  } catch {
    return { exitCode: 0, allowed: true };
  }
}
