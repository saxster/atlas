// cli/mcp.mjs — Zero-dependency local stdio MCP (Model Context Protocol) server for @saxster/atlas.
// Exposes boot packages, single-source voices, example catalog, concept search, model-first checks/gates,
// SVG linting, and headless critics/stills over JSON-RPC 2.0 on stdin/stdout (diagnostics on stderr only).
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { boot } from './boot.mjs';
import { auditFigureDir } from './check.mjs';
import { evaluateGate } from './gate.mjs';
import { lintSvg } from './svg-lint.mjs';
import { lintUiFiles, DEFAULT_UI_LINT_PATHS } from './ui-lint.mjs';
import { create as createFigure } from './new.mjs';
import { serve as serveStatic, launch as launchBrowser, open as openRenderPage } from './render.mjs';
import { listVoices, resolveVoice } from '../engine/voices.js';
import { deriveAccentTokens, auditTheme } from '../engine/theme.js';
import { rankSearch } from '../engine/search.js';
import { autoFrameCamera } from '../engine/framing.js';
import { formatCameraPatch } from '../engine/review.js';

const HERE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FIGURE_MARKERS = new Set(['checks.mjs', 'model.js', 'world.js', 'figure.js', 'chapter.js', 'pages.js']);
const SKIP_DIRS = new Set(['node_modules', 'engine', 'adapters', 'bin', 'cli', 'tools', 'docs', 'concepts', 'equations', 'evals', 'img', 'videos', 'golden', 'shots']);

async function captureLogs(fn) {
  const logs = [];
  const origLog = console.log;
  const origInfo = console.info;
  const origWarn = console.warn;
  const push = (...args) => logs.push(args.map(a => (typeof a === 'string' ? a : JSON.stringify(a))).join(' '));
  console.log = push;
  console.info = push;
  console.warn = push;
  try {
    const value = await fn();
    return { value, logs };
  } finally {
    console.log = origLog;
    console.info = origInfo;
    console.warn = origWarn;
  }
}

function findFigureDirs(dir) {
  if (!fs.existsSync(dir)) return [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const hasMarker = entries.some(e => e.isFile() && FIGURE_MARKERS.has(e.name));
  const subDirs = entries
    .filter(e => e.isDirectory() && !e.name.startsWith('.') && !SKIP_DIRS.has(e.name))
    .flatMap(e => findFigureDirs(path.join(dir, e.name)));
  return hasMarker ? [dir, ...subDirs] : subDirs;
}

const KNOWN_KITS = ['cad_kit', 'iso_kit', 'draft_kit', 'phys_kit', 'solvers', 'kinematics', 'chart', 'diegetic', 'prose', 'sound', 'sfx', 'layout', 'bbmodel', 'story', 'room', 'moments', 'workbench'];

export function detectKitsUsed(absFigDir) {
  if (!absFigDir || !fs.existsSync(absFigDir)) return [];
  const found = new Set();
  const re = new RegExp(`(?:@saxster\\/atlas|engine)\\/(${KNOWN_KITS.join('|')})(?:\\.js)?`, 'g');
  for (const name of fs.readdirSync(absFigDir)) {
    if (!/\.(?:m?js)$/.test(name)) continue;
    try {
      const txt = fs.readFileSync(path.join(absFigDir, name), 'utf8');
      for (const m of txt.matchAll(re)) found.add(m[1]);
    } catch {}
  }
  return [...found].sort();
}

const TOOLS = [
  {
    name: 'atlas_boot',
    description: 'Assemble a verified @saxster/atlas boot package (grammar, domain kit, or Creator Voice) or list available targets.',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Target slug or task phrase (e.g. "machine", "plotter-draft", "circuit solver")' },
        list: { type: 'boolean', description: 'List all grammars, kits, and Creator Voices' },
      },
    },
  },
  {
    name: 'atlas_voices',
    description: 'Inspect the single-source @saxster/atlas Creator Voices manifest, tokens, and WCAG AA contrast audits.',
    inputSchema: {
      type: 'object',
      properties: {
        voice: { type: 'string', description: 'Optional specific voice id or alias' },
      },
    },
  },
  {
    name: 'atlas_list_examples',
    description: 'List published @saxster/atlas subjects, chapters, and figures with grammars and URLs.',
    inputSchema: {
      type: 'object',
      properties: {
        subject: { type: 'string', description: 'Optional subject id filter (e.g. "physics", "maths")' },
        grammar: { type: 'string', description: 'Optional grammar filter ("book", "machine", "explorer", "sandbox", "teardown", "blueprint", "workbench", "story", "figure")' },
      },
    },
  },
  {
    name: 'atlas_search_concepts',
    description: 'Search chapters, figures, concepts, equations, threads, and practice questions using IDF + 1-hop graph spread.',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Search query' },
        limit: { type: 'number', description: 'Maximum results (default 12)' },
      },
      required: ['query'],
    },
  },
  {
    name: 'atlas_check',
    description: 'Audit figure model.js purity (no DOM/Three.js) and execute checks.mjs.',
    inputSchema: {
      type: 'object',
      properties: {
        target: { type: 'string', description: 'Figure or directory path relative to repo root (default: examples)' },
      },
    },
  },
  {
    name: 'atlas_gate',
    description: 'Verify Model-First gate on a target scene or grammar file (world.js, figure.js, chapter.js, pages.js, practice.js).',
    inputSchema: {
      type: 'object',
      properties: {
        file: { type: 'string', description: 'Target file path relative to repo root' },
      },
      required: ['file'],
    },
  },
  {
    name: 'atlas_svg_lint',
    description: 'Lint SVG files for XML validity, ID integrity, upside-down/stroked text, and strict Plotter drafting rules.',
    inputSchema: {
      type: 'object',
      properties: {
        files: { type: 'array', items: { type: 'string' }, description: 'SVG file paths relative to repo root' },
        strictDraft: { type: 'boolean', description: 'Enforce strict plotter-draft rules' },
        compact: { type: 'boolean', description: 'Enforce compact <400px SVG rules' },
      },
      required: ['files'],
    },
  },
  {
    name: 'atlas_critic',
    description: 'Run headless Chrome geometric, label, jump, and SVG clip critics (and optionally emit spatial review pins JSON).',
    inputSchema: {
      type: 'object',
      properties: {
        figures: { type: 'array', items: { type: 'string' }, description: 'Figure paths (e.g. ["examples/physics/newton"])' },
        intersections: { type: 'boolean', description: 'Enable pairwise 3D mesh intersection audit' },
        pinsOut: { type: 'string', description: 'Optional output path for unified spatial review pins JSON' },
      },
      required: ['figures'],
    },
  },
  {
    name: 'atlas_stills',
    description: 'Render desktop (1440x900) and phone (390x844) ?render stills for one or more figures.',
    inputSchema: {
      type: 'object',
      properties: {
        figures: { type: 'array', items: { type: 'string' }, description: 'Figure paths' },
        outDir: { type: 'string', description: 'Output directory for rendered PNG stills' },
      },
      required: ['figures', 'outDir'],
    },
  },
  {
    name: 'atlas_corpus_stats',
    description: 'Compute exact corpus statistics across published Atlas subjects, grammars, domain kits, concepts, and Creator Voices.',
    inputSchema: {
      type: 'object',
      properties: {},
    },
  },
  {
    name: 'atlas_ui_lint',
    description: 'Run the zero-dep static UI craft, motion performance, accessibility, and anti-slop linter over workspace files.',
    inputSchema: {
      type: 'object',
      properties: {
        paths: { type: 'array', items: { type: 'string' }, description: 'Optional relative files or directories (defaults to core engine & showcases)' },
        strict: { type: 'boolean', description: 'Treat warnings as errors' },
      },
    },
  },
  {
    name: 'atlas_new',
    description: 'Scaffold a new @saxster/atlas figure from a minimal working grammar template.',
    inputSchema: {
      type: 'object',
      properties: {
        target: { type: 'string', description: 'Target figure slug as <subject>/<id> (e.g. "physics/pendulum")' },
        grammar: { type: 'string', description: 'Grammar template (book, machine, explorer, sandbox, teardown, blueprint, workbench, story)' },
      },
      required: ['target'],
    },
  },
  {
    name: 'atlas_run_inspect',
    description: 'Launch a figure in headless Chrome, optionally seek/interact, capture console/page errors, and return live scene graph + framing diagnostics.',
    inputSchema: {
      type: 'object',
      properties: {
        figure: { type: 'string', description: 'Figure path relative to repo root (e.g. "examples/physics/newton")' },
        page: { type: 'number', description: '0-based page/step index (default 0)' },
        t: { type: 'number', description: 'Optional explicit ?render seek time in seconds' },
        params: { type: 'object', description: 'Optional URL query parameter overrides' },
        viewport: { type: 'string', description: '"desktop" (1440x900, default) or "phone" (390x844)' },
        voice: { type: 'string', description: 'Optional Creator Voice id override' },
        evalActions: { type: 'array', description: 'Optional interactive actions [{ click: selector }, { setInput: { selector, value } }]' },
      },
      required: ['figure'],
    },
  },
  {
    name: 'atlas_auto_frame',
    description: 'Compute zero-clipping camera framing patches across a figure\'s pages at desktop and phone viewports.',
    inputSchema: {
      type: 'object',
      properties: {
        figure: { type: 'string', description: 'Figure path relative to repo root' },
        pages: { type: 'array', items: { type: 'number' }, description: 'Optional list of 0-based page indices (defaults to all pages)' },
        viewport: { type: 'string', description: '"desktop" (1440x900, default) or "phone" (390x844)' },
        pad: { type: 'number', description: 'Padding multiplier around projected AABB (default 1.15)' },
      },
      required: ['figure'],
    },
  },
];

const RESOURCES = [
  { uri: 'atlas://llms.txt', name: 'llms.txt', mimeType: 'text/plain', rel: 'llms.txt' },
  { uri: 'atlas://llms-full.txt', name: 'llms-full.txt', mimeType: 'text/plain', rel: 'llms-full.txt' },
  { uri: 'atlas://voices.json', name: 'Creator Voices Manifest', mimeType: 'application/json', rel: 'engine/voices.json' },
  { uri: 'atlas://draft-standard.json', name: 'Orthographic Drafting Standard', mimeType: 'application/json', rel: 'engine/draft_standard.json' },
  { uri: 'atlas://docs/API.md', name: 'Atlas API Reference', mimeType: 'text/markdown', rel: 'docs/API.md' },
  { uri: 'atlas://catalog.json', name: 'Examples Catalog JSON', mimeType: 'application/json', rel: 'catalog.json' },
];

export function createMcpServer({ root = HERE } = {}) {
  const safePath = p => {
    const abs = path.resolve(root, String(p || ''));
    if (abs !== root && !abs.startsWith(root + path.sep)) {
      throw new Error(`Path escapes workspace root: ${p}`);
    }
    return abs;
  };

  async function callTool(name, args = {}) {
    if (name === 'atlas_boot') {
      const res = boot(args.query || '', { list: Boolean(args.list) });
      return {
        text: res.markdown || JSON.stringify(res, null, 2),
        structuredContent: res,
        isError: res.exitCode === 3,
      };
    }

    if (name === 'atlas_voices') {
      const list = args.voice ? [resolveVoice(args.voice)] : listVoices();
      const items = list.map(v => {
        const tokens = deriveAccentTokens(v.accent, {
          page: v.paper,
          card: v.card,
          ink: v.ink,
          tintNeutrals: v.tintNeutrals,
          type: v.typography,
          radius: v.radius,
        });
        const audit = auditTheme([
          { role: 'ink/paper', fg: tokens.neutrals.strong, bg: tokens.neutrals.page, kind: 'text' },
          { role: 'ink/card', fg: tokens.neutrals.strong, bg: tokens.neutrals.card, kind: 'text' },
          { role: 'accentInk/card', fg: tokens.accentInk, bg: tokens.neutrals.card, kind: 'text' },
          { role: 'accentOn/accent', fg: tokens.accentOn, bg: tokens.accent, kind: 'text' },
        ]);
        return { ...v, tokens, wcagPass: audit.ok };
      });
      return {
        text: JSON.stringify(items, null, 2),
        structuredContent: { voices: items },
      };
    }

    if (name === 'atlas_list_examples') {
      const { subjects } = await import(pathToFileURL(path.join(root, 'tools', 'chapters.mjs')).href);
      const all = await subjects();
      const subjFilter = args.subject ? String(args.subject).trim().toLowerCase() : null;
      const gramFilter = args.grammar ? String(args.grammar).trim().toLowerCase() : null;
      const items = [];
      for (const s of all) {
        if (s.id === 'minimal') continue;
        if (subjFilter && s.id !== subjFilter) continue;
        for (const id of s.chapters || []) {
          const grammar = 'book';
          if (gramFilter && grammar !== gramFilter) continue;
          const card = s.cards?.[id] || {};
          const absFig = path.join(root, 'examples', s.id, id);
          items.push({
            subject: s.id,
            id,
            grammar,
            path: `examples/${s.id}/${id}`,
            url: `examples/${s.id}/${id}/`,
            presentUrl: `examples/${s.id}/${id}/?present`,
            hasModel: fs.existsSync(path.join(absFig, 'model.js')),
            hasChecks: fs.existsSync(path.join(absFig, 'checks.mjs')),
            kits: detectKitsUsed(absFig),
            title: card.title || id,
            sub: card.sub || '',
          });
        }
        for (const id of s.figures || []) {
          const card = s.cards?.[id] || {};
          const grammar = card.grammar || 'figure';
          if (gramFilter && grammar.toLowerCase() !== gramFilter.toLowerCase()) continue;
          const absFig = path.join(root, 'examples', s.id, id);
          items.push({
            subject: s.id,
            id,
            grammar,
            path: `examples/${s.id}/${id}`,
            url: `examples/${s.id}/${id}/`,
            presentUrl: `examples/${s.id}/${id}/?present`,
            hasModel: fs.existsSync(path.join(absFig, 'model.js')),
            hasChecks: fs.existsSync(path.join(absFig, 'checks.mjs')),
            kits: detectKitsUsed(absFig),
            title: card.title || id,
            sub: card.sub || '',
          });
        }
      }
      return {
        text: JSON.stringify({ count: items.length, examples: items }, null, 2),
        structuredContent: { count: items.length, examples: items },
      };
    }

    if (name === 'atlas_search_concepts') {
      const mod = await import(pathToFileURL(path.join(root, 'examples', 'search-index.js')).href);
      const limit = Math.max(1, Math.min(50, Number(args.limit) || 12));
      const results = rankSearch(mod.SEARCH_INDEX || [], String(args.query || ''), { limit, spread: true });
      return {
        text: JSON.stringify({ count: results.length, results }, null, 2),
        structuredContent: { count: results.length, results },
      };
    }

    if (name === 'atlas_check') {
      const rel = String(args.target || 'examples').replace(/\/$/, '');
      const candidates = [
        safePath(rel),
        safePath(rel.startsWith('examples/') ? rel : path.join('examples', rel)),
      ];
      const targetDir = candidates.find(p => fs.existsSync(p)) || candidates[0];
      const dirs = findFigureDirs(targetDir);
      if (!dirs.length) {
        return { text: `No figure directories found under ${rel}`, isError: true };
      }
      const results = dirs.map(d => ({
        figure: path.relative(root, d),
        ...auditFigureDir(d, { runChecks: true }),
      }));
      const failed = results.filter(r => !r.ok);
      return {
        text: JSON.stringify({ total: results.length, passed: results.length - failed.length, failed: failed.length, results }, null, 2),
        structuredContent: { total: results.length, failed: failed.length, results },
        isError: failed.length > 0,
      };
    }

    if (name === 'atlas_gate') {
      const absFile = safePath(args.file);
      const res = evaluateGate(absFile);
      return {
        text: res.allowed ? `PASS gate: ${args.file} (${res.pass ?? 0} checks pass)` : res.reason,
        structuredContent: res,
        isError: !res.allowed,
      };
    }

    if (name === 'atlas_svg_lint') {
      const files = Array.isArray(args.files) ? args.files : [];
      const results = files.map(f => {
        const abs = safePath(f);
        const raw = fs.readFileSync(abs, 'utf8');
        return lintSvg(raw, { strictDraft: Boolean(args.strictDraft), compact: Boolean(args.compact), source: f });
      });
      const ok = results.every(r => r.ok);
      return {
        text: JSON.stringify({ ok, results }, null, 2),
        structuredContent: { ok, results },
        isError: !ok,
      };
    }

    if (name === 'atlas_critic' || name === 'atlas_stills') {
      const figs = Array.isArray(args.figures) ? args.figures.map(String) : [];
      if (!figs.length) return { text: 'Missing figures array', isError: true };
      const cleanFigs = figs.map(f => {
        const s = f.trim();
        if (!s || s.startsWith('-')) throw new Error(`Invalid figure argument: ${f}`);
        return path.relative(root, safePath(s)) || '.';
      });
      const outDirRel = name === 'atlas_stills' ? (path.relative(root, safePath(String(args.outDir || 'shots'))) || 'shots') : null;
      const pinsOutRel = name === 'atlas_critic' && args.pinsOut ? path.relative(root, safePath(String(args.pinsOut))) : null;
      const binPath = path.join(root, 'bin', 'atlas.mjs');
      const cmdArgs = name === 'atlas_critic'
        ? [binPath, 'critic', ...cleanFigs, ...(args.intersections ? ['--intersections'] : []), ...(pinsOutRel ? ['--pins', pinsOutRel] : [])]
        : [binPath, 'stills', outDirRel, ...cleanFigs];
      const run = spawnSync(process.execPath, cmdArgs, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
      let pins = null;
      if (pinsOutRel) {
        const absPins = safePath(pinsOutRel);
        if (fs.existsSync(absPins)) {
          try { pins = JSON.parse(fs.readFileSync(absPins, 'utf8')); } catch {}
        }
      }
      const payload = { exitCode: run.status ?? 1, stdout: run.stdout || '', stderr: run.stderr || '', ...(pins ? { pins } : {}) };
      return {
        text: JSON.stringify(payload, null, 2),
        structuredContent: payload,
        isError: (run.status ?? 1) !== 0,
      };
    }

    if (name === 'atlas_corpus_stats') {
      const { subjects } = await import(pathToFileURL(path.join(root, 'tools', 'chapters.mjs')).href);
      const all = (await subjects()).filter(s => s.id !== 'minimal');
      const grammars = {};
      const kits = {};
      let chapters = 0;
      let figures = 0;
      let checkedModels = 0;
      for (const s of all) {
        for (const id of s.chapters || []) {
          chapters++;
          grammars.book = (grammars.book || 0) + 1;
          const absFig = path.join(root, 'examples', s.id, id);
          if (fs.existsSync(path.join(absFig, 'model.js')) && fs.existsSync(path.join(absFig, 'checks.mjs'))) checkedModels++;
          for (const k of detectKitsUsed(absFig)) kits[k] = (kits[k] || 0) + 1;
        }
        for (const id of s.figures || []) {
          figures++;
          const g = s.cards?.[id]?.grammar || 'figure';
          grammars[g] = (grammars[g] || 0) + 1;
          const absFig = path.join(root, 'examples', s.id, id);
          if (fs.existsSync(path.join(absFig, 'model.js')) && fs.existsSync(path.join(absFig, 'checks.mjs'))) checkedModels++;
          for (const k of detectKitsUsed(absFig)) kits[k] = (kits[k] || 0) + 1;
        }
      }
      let conceptsCount = 0;
      const conceptsDir = path.join(root, 'examples', 'concepts');
      if (fs.existsSync(conceptsDir)) {
        for (const f of fs.readdirSync(conceptsDir)) {
          if (!f.endsWith('.js') || f === 'threads.js' || f === 'build.mjs') continue;
          try {
            const mod = await import(pathToFileURL(path.join(conceptsDir, f)).href);
            if (Array.isArray(mod.CONCEPTS)) conceptsCount += mod.CONCEPTS.length;
          } catch {}
        }
      }
      const stats = {
        subjects: all.length,
        chapters,
        figures,
        totalExamples: chapters + figures,
        checkedModels,
        voicesCount: listVoices().length,
        conceptsCount,
        grammars,
        kits,
      };
      return {
        text: JSON.stringify(stats, null, 2),
        structuredContent: stats,
      };
    }

    if (name === 'atlas_ui_lint') {
      const reqPaths = Array.isArray(args.paths) && args.paths.length
        ? args.paths.map(p => path.relative(root, safePath(p)) || '.')
        : DEFAULT_UI_LINT_PATHS;
      const report = lintUiFiles(reqPaths, { root });
      const strict = Boolean(args.strict);
      return {
        text: JSON.stringify(report, null, 2),
        structuredContent: report,
        isError: report.errors > 0 || (strict && report.warnings > 0),
      };
    }

    if (name === 'atlas_new') {
      const target = String(args.target || '').trim();
      const grammar = String(args.grammar || 'book').trim();
      if (!/^[a-z][a-z0-9_-]*\/[a-z][a-z0-9_-]*$/.test(target)) {
        return { text: 'Invalid target: must be <subject>/<id> (lowercase letters, digits, _ or -)', isError: true };
      }
      safePath(path.join('examples', target));
      let created;
      try {
        created = await createFigure(target, { grammar, cwd: root });
      } catch (err) {
        if (err?.usage) return { text: err.message, isError: true };
        throw err;
      }
      const payload = { ok: true, target, grammar, path: created?.rel || path.join('examples', target) };
      return { text: JSON.stringify(payload, null, 2), structuredContent: payload };
    }

    if (name === 'atlas_run_inspect' || name === 'atlas_auto_frame') {
      const figRel = String(args.figure || '').replace(/^\/+|\/+$/g, '');
      if (!figRel) return { text: 'Missing figure path', isError: true };
      const absFig = safePath(figRel);
      if (!fs.existsSync(absFig) || !fs.statSync(absFig).isDirectory()) {
        return { text: `Figure directory not found: ${figRel}`, isError: true };
      }
      const vp = args.viewport === 'phone' ? { width: 390, height: 844, tag: 'phone' } : { width: 1440, height: 900, tag: 'desktop' };
      const actions = Array.isArray(args.evalActions) ? args.evalActions : [];
      const qp = new URLSearchParams();
      if (!actions.length || name === 'atlas_auto_frame') qp.set('render', '');
      if (args.voice) qp.set('voice', String(args.voice));
      if (args.params && typeof args.params === 'object') {
        for (const [k, v] of Object.entries(args.params)) qp.set(k, String(v));
      }
      const queryStr = qp.toString().replace(/(^|&)render=(?=&|$)/, '$1render');

      let server = null, browser = null;
      try {
        const srv = serveStatic(root);
        server = srv.server;
        const base = srv.base;
        browser = await launchBrowser();
        if (name === 'atlas_run_inspect') {
          const consoleLogs = [];
          const consoleWarnings = [];
          const consoleErrors = [];
          const pageErrors = [];
          const pushErr = (arr, msg) => { if (msg && !arr.includes(msg)) arr.push(msg); };
          let sceneGraph = null;
          let sceneRep = null;
          let labelRep = null;
          let pageCount = 1;
          let seekT = 0;

          if (!actions.length) {
            try {
              const R = await openRenderPage(browser, base, figRel, vp.width, vp.height, queryStr || 'render', {
                onConsole: m => {
                  const txt = m.text();
                  if (m.type() === 'error' && !m.location().url?.includes('/_vercel/insights/')) pushErr(consoleErrors, txt);
                  else if (m.type() === 'warning') consoleWarnings.push(txt);
                  else consoleLogs.push(txt);
                },
                onPageError: e => pushErr(pageErrors, e.message || String(e)),
              });
              pageCount = R.pages || 1;
              const pIdx = Math.max(0, Math.min(pageCount - 1, Math.floor(Number(args.page) || 0)));
              const hasT = args.t !== undefined && args.t !== null && args.t !== '' && typeof args.t !== 'boolean' && Number.isFinite(Number(args.t));
              seekT = hasT ? Number(args.t) : R.mid(pIdx);
              await R.seek(seekT);
              const snap = await R.page.evaluate(() => ({
                sceneGraph: window.__atlasInspect?.() || null,
                sceneReport: window.__atlas?.sceneReport?.() || null,
                labelReport: window.__atlas?.labelReport?.() || null,
              }));
              sceneGraph = snap.sceneGraph;
              sceneRep = snap.sceneReport;
              labelRep = snap.labelReport;
              for (const err of R.errors || []) pushErr(consoleErrors, err);
              await R.page.close();
            } catch (bootErr) {
              pushErr(pageErrors, bootErr?.message || String(bootErr));
            }
          } else {
            const pg = await browser.newPage();
            pg.on('pageerror', e => pushErr(pageErrors, e.message || String(e)));
            pg.on('console', m => {
              const txt = m.text();
              if (m.type() === 'error' && !m.location().url?.includes('/_vercel/insights/')) pushErr(consoleErrors, txt);
              else if (m.type() === 'warning') consoleWarnings.push(txt);
              else consoleLogs.push(txt);
            });
            try {
              await pg.setViewport({ width: vp.width, height: vp.height, deviceScaleFactor: 1 });
              await pg.goto(`${base}/${figRel}/${queryStr ? `?${queryStr}` : ''}`, { waitUntil: 'networkidle0' });
              await pg.waitForFunction(() => Boolean(window.__atlasInspect || window.__atlasStage), { timeout: 20000 });
              for (const act of actions) {
                if (act?.click) {
                  await pg.click(String(act.click));
                } else if (act?.setInput?.selector) {
                  const found = await pg.evaluate(({ selector, value }) => {
                    const el = document.querySelector(selector);
                    if (!el) return false;
                    if (el.type === 'checkbox') el.checked = Boolean(value);
                    else el.value = String(value);
                    el.dispatchEvent(new Event('input', { bubbles: true }));
                    el.dispatchEvent(new Event('change', { bubbles: true }));
                    return true;
                  }, act.setInput);
                  if (!found) consoleWarnings.push(`evalActions: selector not found "${act.setInput.selector}"`);
                }
                await new Promise(r => setTimeout(r, 80));
              }
              const snap = await pg.evaluate(() => ({
                sceneGraph: window.__atlasInspect?.() || null,
                sceneReport: window.__atlas?.sceneReport?.() || null,
                labelReport: window.__atlas?.labelReport?.() || null,
              }));
              sceneGraph = snap.sceneGraph;
              sceneRep = snap.sceneReport;
              labelRep = snap.labelReport;
            } catch (actionErr) {
              pushErr(pageErrors, actionErr?.message || String(actionErr));
            } finally {
              await pg.close().catch(() => {});
            }
          }

          const payload = {
            ok: consoleErrors.length === 0 && pageErrors.length === 0,
            figure: figRel,
            viewport: vp.tag,
            pageCount,
            t: seekT,
            consoleErrors,
            consoleWarnings,
            pageErrors,
            consoleLogs: consoleLogs.slice(-20),
            sceneGraph,
            sceneReport: sceneRep,
            labelCount: Array.isArray(labelRep) ? labelRep.length : 0,
          };
          return { text: JSON.stringify(payload, null, 2), structuredContent: payload, isError: !payload.ok };
        }

        // atlas_auto_frame
        const R = await openRenderPage(browser, base, figRel, vp.width, vp.height, queryStr || 'render');
        const totalPages = R.pages || 1;
        const pageList = Array.isArray(args.pages) && args.pages.length
          ? args.pages.map(n => Math.max(0, Math.min(totalPages - 1, Math.floor(Number(n) || 0))))
          : Array.from({ length: totalPages }, (_, i) => i);
        const pad = Number(args.pad) || 1.15;
        const recommendations = [];
        for (const pIdx of pageList) {
          await R.seek(R.mid(pIdx));
          const sg = await R.page.evaluate(() => window.__atlasInspect?.() || null);
          const boxes = (sg?.assemblies || []).filter(a => a.visible && a.worldBox).map(a => a.worldBox);
          if (!boxes.length) continue;
          const min = [Infinity, Infinity, Infinity];
          const max = [-Infinity, -Infinity, -Infinity];
          for (const b of boxes) {
            for (let k = 0; k < 3; k++) {
              min[k] = Math.min(min[k], b.min[k]);
              max[k] = Math.max(max[k], b.max[k]);
            }
          }
          const cur = sg.camera || { az: 28, el: 22, fov: 18, aspect: vp.width / vp.height };
          const rec = autoFrameCamera({ min, max }, {
            fov: cur.fov || 18,
            aspect: cur.aspect || vp.width / vp.height,
            az: cur.az ?? 28,
            el: cur.el ?? 22,
            pad,
          });
          recommendations.push({
            page: pIdx,
            currentCam: cur,
            recommendedCam: rec,
            patch: formatCameraPatch(rec, { page: pIdx }),
          });
        }
        await R.page.close();
        const payload = { ok: true, figure: figRel, viewport: vp.tag, recommendations };
        return { text: JSON.stringify(payload, null, 2), structuredContent: payload };
      } finally {
        await browser?.close().catch(() => {});
        server?.closeAllConnections?.();
        server?.close();
      }
    }

    throw new Error(`Unknown tool: ${name}`);
  }

  async function handleMessage(msg) {
    if (!msg || typeof msg !== 'object') {
      return { jsonrpc: '2.0', id: null, error: { code: -32600, message: 'Invalid Request' } };
    }
    const { id, method, params = {} } = msg;
    const hasId = id !== undefined && id !== null;

    if (method === 'notifications/initialized' || !hasId) {
      return null;
    }

    try {
      if (method === 'initialize') {
        return {
          jsonrpc: '2.0',
          id,
          result: {
            protocolVersion: '2024-11-05',
            capabilities: { tools: {}, resources: {} },
            serverInfo: { name: '@saxster/atlas', version: '0.1.0' },
          },
        };
      }
      if (method === 'ping') {
        return { jsonrpc: '2.0', id, result: {} };
      }
      if (method === 'tools/list') {
        return { jsonrpc: '2.0', id, result: { tools: TOOLS } };
      }
      if (method === 'tools/call') {
        const { value } = await captureLogs(() => callTool(params.name, params.arguments || {}));
        return {
          jsonrpc: '2.0',
          id,
          result: {
            content: [{ type: 'text', text: value.text }],
            ...(value.structuredContent ? { structuredContent: value.structuredContent } : {}),
            ...(value.isError ? { isError: true } : {}),
          },
        };
      }
      if (method === 'resources/list') {
        return {
          jsonrpc: '2.0',
          id,
          result: {
            resources: RESOURCES.map(({ uri, name, mimeType }) => ({ uri, name, mimeType })),
          },
        };
      }
      if (method === 'resources/read') {
        const spec = RESOURCES.find(r => r.uri === params.uri);
        if (!spec) {
          return { jsonrpc: '2.0', id, error: { code: -32002, message: `Unknown resource: ${params.uri}` } };
        }
        const abs = safePath(spec.rel);
        const text = fs.existsSync(abs) ? fs.readFileSync(abs, 'utf8') : '';
        return {
          jsonrpc: '2.0',
          id,
          result: { contents: [{ uri: spec.uri, mimeType: spec.mimeType, text }] },
        };
      }
      return { jsonrpc: '2.0', id, error: { code: -32601, message: `Method not found: ${method}` } };
    } catch (err) {
      return { jsonrpc: '2.0', id, error: { code: -32603, message: err?.message || String(err) } };
    }
  }

  return { tools: TOOLS, resources: RESOURCES, handleMessage };
}

export function runStdioServer({ root = HERE } = {}) {
  const srv = createMcpServer({ root });
  let buf = '';
  let useContentLength = false;
  process.stdout.on('error', err => {
    if (err?.code === 'EPIPE') process.exit(0);
    throw err;
  });

  const writeMsg = res => {
    if (!res) return;
    const json = JSON.stringify(res);
    if (useContentLength) {
      const len = Buffer.byteLength(json, 'utf8');
      process.stdout.write(`Content-Length: ${len}\r\n\r\n${json}`);
    } else {
      process.stdout.write(`${json}\n`);
    }
  };

  let chain = Promise.resolve();
  const dispatchRaw = raw => {
    chain = chain.then(async () => {
      let msg;
      try { msg = JSON.parse(raw); } catch {
        writeMsg({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } });
        return;
      }
      const res = await srv.handleMessage(msg);
      writeMsg(res);
    });
  };

  process.stdin.setEncoding('utf8');
  process.stdin.on('data', chunk => {
    buf += chunk;
    while (buf.length > 0) {
      if (/^[A-Za-z-]+:\s*/.test(buf)) {
        const sepMatch = /\r?\n\r?\n/.exec(buf);
        if (!sepMatch) break;
        const clMatch = /(?:^|\n)Content-Length:\s*(\d+)/i.exec(buf.slice(0, sepMatch.index));
        if (clMatch) {
          useContentLength = true;
          const len = Number(clMatch[1]);
          const headLen = sepMatch.index + sepMatch[0].length;
          if (Buffer.byteLength(buf.slice(headLen), 'utf8') < len) break;
          const bodyBytes = Buffer.from(buf.slice(headLen), 'utf8');
          const body = bodyBytes.subarray(0, len).toString('utf8');
          buf = bodyBytes.subarray(len).toString('utf8');
          dispatchRaw(body);
          continue;
        }
      }
      const nl = buf.indexOf('\n');
      if (nl < 0) break;
      const line = buf.slice(0, nl).trim();
      buf = buf.slice(nl + 1);
      if (line) dispatchRaw(line);
    }
  });
  process.stdin.on('end', () => {
    chain.then(() => process.exit(0));
  });
  process.stdin.resume();
  return srv;
}
