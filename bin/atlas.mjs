#!/usr/bin/env node
// atlas: start a figure, check its model, and look at it, from any repo that has @saxster/atlas installed.
// Figures are folders relative to the current one (biology/heart). The browser commands need Chrome (CHROME=… if it
// isn't at the usual place); record also needs ffmpeg.
import fs from 'node:fs';
import path from 'node:path';
const USAGE = `atlas new <subject>/<id> [--grammar book|machine|explorer|sandbox|teardown|blueprint|workbench|story]   start a figure from a working example
atlas boot [<grammar|kit|voice|task>] [--intent polish|distill|audit] [--deal] [--register 1..5] [--history <json>] [--list] [--json]   assemble a boot package or deal a fresh voice
atlas check [dir]                                          audit model.js purity and run every checks.mjs under dir (default: here)
atlas gate [<file|dir>] [--transcript <jsonl>] [--finish] [--hook] [--done] [--round <n>] [--max-rounds <3>] [--waivers <json>] [--evidence <json>]   verify Model-First, Read-Before-Write & finish gates
atlas stills <out-dir> <figure…> [--cuts]                  a still of every page or step (or --cuts start/mid/end), desktop and phone
atlas still <figure> [--out <png>] [--page <n>] [--t <sec>] [--hold-cam] [--check-blank] [--tsv]   single-frame capture & blank check
atlas strip <figure> [--out <png>] [--times <t1,t2,…>] [--count <n>] [@o|@c]   contact strip or onion-skin (@o) / camera-held (@c) composite
atlas overlap <figure…> [--pins <out.json>] [--json]       SAT rotated ink-box + 3px arrow-shaft collision audit
atlas playlog <figure> [--out <dir>]                       capture media/WebAudio/caption timeline (.txt) + 4-up .jpg
atlas critic <figure…> [--intersections] [--gridlines] [--overlap] [--tap] [--narrow] [--pins <out.json>]   frames that jump, labels that overlap, framing/occlusion/mesh/clip & gridlines audits
atlas gridlines [<target…>] [--tol <px>] [--strict] [--pins <out.json>] [--json]   optical ink-edge alignment check across desktop & phone
atlas ui-lint [<path…>] [--strict] [--json]                static CSS/HTML/JS UI craft, perf & accessibility lint
atlas perf [<target…>] [--budgets <json>] [--ref <fig:page[@t]>] [--window <sec>] [--runs <3>] [--json]   budgeted median-of-N layout/CLS/FPS/paint gate
atlas visual-learner <figure> [--out <dir>] [--steps <n>] [--policy scripted|ollama] [--model <name>] [--width <px>] [--height <px>] [--deterministic]   blind screenshot-only QA walk & HTML report
atlas record <figure> [--size 1920x1080] [--portrait] [--fps 60] [--jobs 1] [--srt <srt>] [--audio <wav|m4a>] [--max-seconds <n>] [--samples 1] [--shutter 0.5] [--loop] [--silent] [--out videos]   an MP4 with a soundtrack
atlas scroll-check <target> [--out <dir>]                  sweep window.scrollyRender(P) across scroll-story beats
atlas slides <figure> [--out slides] [--pdf <out.pdf>] [--width 1600] [--height 900]   capture 16:9 presentation slides & optional PDF
atlas takes <figure> [--voices a,b,c] [--compare f1,f2,f3] [--title <text>] [--out takes.html]   build 3-Take synchronized exploration board
atlas mcp                                                 start local stdio MCP server for coding agents
atlas svg-lint <file…> [--strict-draft] [--compact] [--json]   lint SVG files for XML/ref hygiene and Plotter drafting rules
atlas export-svg <in.svg> [--out <out.svg>] [--theme light|dark|atelier] [--id-prefix <p>] [--bg <hex|theme>] [--embed-font <woff2>]   resolve tokens & sanitize static SVG
atlas svg-render <in.svg> --out <out.png> [--theme light|dark|both] [--width <px>] [--scale <n>] [--background theme|none|<hex>] [--renderer auto|browser|rsvg-convert|resvg|inkscape|magick|qlmanage]   render SVG to PNG
atlas gpu-check [wind|print|optics|surface…] [--json]        run headless WebGL2 RGBA8 shader assertions & negative controls`;

const [cmd, ...args] = process.argv.slice(2);
const opt = (k, d) => {
  const eq = args.findIndex(a => a.startsWith(`${k}=`));
  if (eq >= 0) return args.splice(eq, 1)[0].slice(k.length + 1);
  const i = args.indexOf(k);
  if (i < 0) return d;
  if (i + 1 >= args.length || args[i + 1].startsWith('--')) {
    console.error(`Missing value for ${k}`);
    process.exit(2);
  }
  return args.splice(i, 2)[1];
};
const numOpt = (k, d, { min = -Infinity, max = Infinity } = {}) => {
  const raw = opt(k, null);
  if (raw === null) return d;
  const n = Number(raw);
  if (!Number.isFinite(n) || n < min || n > max) {
    console.error(`Invalid numeric value for ${k}: ${raw}`);
    process.exit(2);
  }
  return n;
};
const flag = k => { const i = args.indexOf(k); return i >= 0 && args.splice(i, 1).length > 0; };
const figures = () => args.map(a => a.replace(/\/$/, ''));

const COMMANDS = {
  async new() { const grammar = opt('--grammar', 'book'); await (await import('../cli/new.mjs')).create(args[0], { grammar }); return 0; },
  async boot() {
    const list = flag('--list');
    const json = flag('--json');
    const deal = flag('--deal');
    const intent = opt('--intent', null);
    const register = opt('--register', null);
    const historyPath = opt('--history', null);
    const bootMod = await import('../cli/boot.mjs');
    if (deal) {
      const res = bootMod.dealVoice({ register, historyPath });
      console.log(json ? JSON.stringify(res, null, 2) : res.markdown);
      return { exitCode: res.exitCode ?? 0 };
    }
    const query = args.join(' ');
    const res = bootMod.boot(query, { list, json, intent });
    console.log(json ? JSON.stringify(res, null, 2) : res.markdown);
    return { exitCode: res.exitCode ?? 0 };
  },
  async check() { return (await import('../cli/check.mjs')).check(args[0] || '.'); },
  async gate() {
    const transcriptPath = opt('--transcript', null);
    const finish = flag('--finish');
    const hook = flag('--hook');
    const done = flag('--done');
    const round = numOpt('--round', 1, { min: 1 });
    const maxRounds = numOpt('--max-rounds', 3, { min: 1 });
    const waiversPath = opt('--waivers', '.atlas/waivers.json');
    const evidencePath = opt('--evidence', null);
    const res = await (await import('../cli/gate.mjs')).gateCli(args[0] || '', {
      transcriptPath, finish, hook, done, round, maxRounds, waiversPath, evidencePath,
    });
    return { exitCode: res.exitCode ?? 0 };
  },
  async stills() {
    const cuts = flag('--cuts');
    const [out, ...rest] = figures();
    if (!rest.length) throw usage();
    return (await import('../cli/stills.mjs')).stills(out, rest, { cuts });
  },
  async still() {
    const out = opt('--out', 'shots/still.png');
    const pageRaw = opt('--page', null);
    const tRaw = opt('--t', null);
    const size = opt('--size', '1440x900');
    const [width, height] = size.split('x').map(Number);
    const holdCam = flag('--hold-cam');
    const checkBlank = flag('--check-blank');
    const tsv = flag('--tsv');
    const list = figures();
    if (!list.length) throw usage();
    return (await import('../cli/still.mjs')).still(list[0], {
      out,
      page: pageRaw !== null ? Number(pageRaw) : null,
      t: tRaw !== null ? Number(tRaw) : null,
      width: width || 1440,
      height: height || 900,
      holdCam,
      checkBlank,
      tsv,
    });
  },
  async strip() {
    const out = opt('--out', 'shots/strip.png');
    const timesRaw = opt('--times', null);
    const count = Number(opt('--count', '4')) || 4;
    const size = opt('--size', '960x600');
    const [width, height] = size.split('x').map(Number);
    const onion = flag('@o') || flag('--onion');
    const camOnion = flag('@c') || flag('--cam-onion');
    const mode = camOnion ? 'cam-onion' : (onion ? 'onion' : 'row');
    const list = figures();
    if (!list.length) throw usage();
    const times = timesRaw ? timesRaw.split(',').map(Number).filter(Number.isFinite) : null;
    return (await import('../cli/strip.mjs')).strip(list[0], { out, times, count, mode, width: width || 960, height: height || 600 });
  },
  async overlap() {
    const json = flag('--json');
    const pinsOut = opt('--pins', null);
    const samplesPerPage = Number(opt('--samples', '3')) || 3;
    const list = figures();
    if (!list.length) throw usage();
    const pins = pinsOut ? [] : null;
    const issues = await (await import('../cli/overlap.mjs')).overlap(list, { samplesPerPage, pins, json });
    if (pinsOut && pins) {
      fs.mkdirSync(path.dirname(path.resolve(pinsOut)), { recursive: true });
      fs.writeFileSync(path.resolve(pinsOut), JSON.stringify(pins, null, 2) + '\n');
    }
    return issues;
  },
  async playlog() {
    const outDir = opt('--out', 'shots/playlog');
    const list = figures();
    if (!list.length) throw usage();
    return (await import('../cli/playlog.mjs')).playlog(list[0], { outDir });
  },
  async critic() {
    const intersections = flag('--intersections');
    const runGridlines = flag('--gridlines');
    const runOverlap = flag('--overlap');
    const checkTap = flag('--tap');
    const check320 = flag('--narrow');
    const pinsOut = opt('--pins', null);
    if (!args.length) throw usage();
    const list = figures();
    const pins = pinsOut ? [] : null;
    const j = await (await import('../cli/jumps.mjs')).jumps(list);
    const l = await (await import('../cli/labels.mjs')).labels(list, { pins });
    const s = await (await import('../cli/scene.mjs')).scene(list, { intersections, pins });
    const c = await (await import('../cli/clip.mjs')).clip(list, { pins, checkTap, check320 });
    const g = runGridlines ? await (await import('../cli/gridlines.mjs')).gridlines(list, { pins }) : 0;
    const o = runOverlap ? await (await import('../cli/overlap.mjs')).overlap(list, { pins }) : 0;
    if (pinsOut && pins) {
      fs.mkdirSync(path.dirname(path.resolve(pinsOut)), { recursive: true });
      fs.writeFileSync(path.resolve(pinsOut), JSON.stringify(pins, null, 2) + '\n');
      console.log(`wrote ${pins.length} review pins -> ${pinsOut}`);
    }
    return j + l + s + c + g + o;
  },
  async gridlines() {
    const strict = flag('--strict');
    const json = flag('--json');
    const driftTolerance = numOpt('--tol', 3, { min: 0 });
    const pinsOut = opt('--pins', null);
    const list = figures();
    const pins = pinsOut ? [] : null;
    const g = await (await import('../cli/gridlines.mjs')).gridlines(list.length ? list : ['.'], { pins, driftTolerance, strict, json });
    if (pinsOut && pins) {
      fs.mkdirSync(path.dirname(path.resolve(pinsOut)), { recursive: true });
      fs.writeFileSync(path.resolve(pinsOut), JSON.stringify(pins, null, 2) + '\n');
    }
    return g;
  },
  async 'visual-learner'() {
    const outDir = opt('--out', 'artifacts/visual-learner');
    const steps = numOpt('--steps', 4, { min: 1 });
    const policy = opt('--policy', 'scripted');
    const model = opt('--model', 'qwen3-vl:4b-instruct');
    const width = numOpt('--width', 960, { min: 100 });
    const height = numOpt('--height', 640, { min: 100 });
    const deterministic = flag('--deterministic');
    if (!args[0]) throw usage();
    const target = fs.existsSync(path.resolve(args[0])) ? args[0] : (args[0].startsWith('examples/') ? args[0] : `examples/${args[0]}`);
    await (await import('../cli/visual-learner.mjs')).visualLearner(target, { outDir, steps, policy, model, width, height, deterministic });
    return 0;
  },
  async record() {
    const portrait = flag('--portrait');
    const maxSecRaw = opt('--max-seconds', null);
    const o = {
      size: opt('--size', null),
      portrait,
      fps: numOpt('--fps', 60, { min: 1 }),
      samples: numOpt('--samples', 1, { min: 1 }),
      shutter: numOpt('--shutter', 0.5, { min: 0 }),
      loop: flag('--loop'),
      out: opt('--out', 'videos'),
      silent: flag('--silent'),
      jobs: numOpt('--jobs', 1, { min: 1 }),
      srt: opt('--srt', null),
      audio: opt('--audio', null),
      maxSeconds: maxSecRaw !== null ? Number(maxSecRaw) : null,
    };
    if (!args[0]) throw usage();
    return (await (await import('../cli/record.mjs')).record(figures()[0], o)) ? 0 : 1;
  },
  async 'scroll-check'() {
    const outDir = opt('--out', null);
    if (!args[0]) throw usage();
    return (await import('../cli/scroll-check.mjs')).scrollCheck(figures()[0], { outDir });
  },
  async slides() {
    const outDir = opt('--out', 'slides');
    const pdf = opt('--pdf', null);
    const width = numOpt('--width', 1600, { min: 100 });
    const height = numOpt('--height', 900, { min: 100 });
    if (!args[0]) throw usage();
    await (await import('../cli/slides.mjs')).slides(figures()[0], { outDir, pdf, width, height });
    return 0;
  },
  async takes() {
    const voicesRaw = opt('--voices', null);
    const compareRaw = opt('--compare', null);
    const out = opt('--out', 'takes.html');
    const title = opt('--title', null);
    const voices = voicesRaw ? voicesRaw.split(',').map(s => s.trim()).filter(Boolean) : ['textbook-pure', 'bugged-sketchbook', 'whacky-lab'];
    const compare = compareRaw ? compareRaw.split(',').map(s => s.trim()).filter(Boolean) : null;
    if (!args[0] && !compare) throw usage();
    (await import('../cli/takes.mjs')).writeTakesBoard(figures()[0] || compare[0], { voices, compare, out, title });
    return 0;
  },
  async 'ui-lint'() {
    const json = flag('--json');
    const strict = flag('--strict');
    const paths = args.filter(a => !a.startsWith('--'));
    const exitCode = (await import('../cli/ui-lint.mjs')).uiLintCli(paths, { json, strict });
    return { exitCode };
  },
  async perf() {
    const budgetsPath = opt('--budgets', null);
    const runs = numOpt('--runs', 3, { min: 1 });
    const ref = opt('--ref', null);
    const windowSec = Number(opt('--window', '0.5')) || 0.5;
    const json = flag('--json');
    const targets = figures();
    const exitCode = await (await import('../cli/perf.mjs')).perfCli(targets.length ? targets : ['.'], { budgetsPath, runs, ref, windowSec, json });
    return { exitCode };
  },
  async mcp() {
    (await import('../cli/mcp.mjs')).runStdioServer();
    return new Promise(() => {});
  },
  async 'svg-lint'() {
    const strictDraft = flag('--strict-draft');
    const compact = flag('--compact');
    const json = flag('--json');
    if (!args.length) throw usage();
    const exitCode = (await import('../cli/svg-lint.mjs')).svgLintCli(args, { strictDraft, compact, json });
    return { exitCode };
  },
  async 'export-svg'() {
    const out = opt('--out', null);
    const theme = opt('--theme', 'light');
    const idPrefix = opt('--id-prefix', '');
    const bg = opt('--bg', null);
    const embedFont = opt('--embed-font', null);
    if (!args[0]) throw usage();
    const exitCode = (await import('../cli/export-svg.mjs')).exportSvgCli(args[0], { out, theme, idPrefix, bg, embedFont });
    return { exitCode };
  },
  async 'svg-render'() {
    const out = opt('--out', null);
    const theme = opt('--theme', 'light');
    const width = opt('--width', null);
    const scale = opt('--scale', '2');
    const background = opt('--background', 'theme');
    const renderer = opt('--renderer', 'auto');
    if (!args[0] || !out) throw usage();
    const exitCode = await (await import('../cli/svg-render.mjs')).svgRenderCli(args[0], { out, theme, width, scale, background, renderer });
    return { exitCode };
  },
  async 'gpu-check'() {
    const json = flag('--json');
    const suites = args.filter(a => !a.startsWith('--'));
    const exitCode = await (await import('../cli/gpu-checks.mjs')).gpuCheckCli(suites, { json });
    return { exitCode };
  },
};
const usage = () => Object.assign(new Error(USAGE), { usage: true });

if (!COMMANDS[cmd]) { console.log(USAGE); process.exit(cmd && cmd !== 'help' && cmd !== '--help' ? 1 : 0); }
try {
  const out = await COMMANDS[cmd]();
  const code = (out && typeof out === 'object' && typeof out.exitCode === 'number') ? out.exitCode : (out ? 1 : 0);
  process.exit(code);
}
catch (e) {
  if (e.usage) { console.error(e.message); process.exit(2); }
  if (e.code === 'ERR_MODULE_NOT_FOUND' && /puppeteer/.test(e.message)) { console.error('The browser commands need puppeteer-core: npm install -D puppeteer-core'); process.exit(1); }
  throw e;
}
