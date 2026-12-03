// cli/ui-lint.mjs — Zero-dep static UI, motion-perf, accessibility, and slop linter across CSS, HTML, and JS files.
import fs from 'node:fs';
import path from 'node:path';

export const DEFAULT_UI_LINT_PATHS = Object.freeze([
  'engine/atlas.css',
  'engine/book.css',
  'engine/figure.css',
  'engine/workbench.css',
  'engine/shelf.css',
  'engine/comic.css',
  'engine/board.css',
  'engine/labels.css',
  'engine/search.js',
  'engine/theme.js',
  'engine/diegetic.js',
  'engine/review.js',
  'examples/concepts/concepts.css',
  'index.html',
  'examples/ink-ui/index.html',
  'examples/physics/index.html',
  'examples/minimal/book/index.html',
  'examples/minimal/machine/index.html',
  'examples/minimal/explorer/index.html',
  'examples/minimal/sandbox/index.html',
  'examples/minimal/teardown/index.html',
  'examples/minimal/blueprint/index.html',
  'examples/minimal/workbench/index.html',
  'examples/minimal/story/index.html',
  'examples/physics/contact-sandbox/index.html',
  'examples/physics/wave-optics/index.html',
  'examples/systems/load-balancing/index.html',
  'examples/systems/consistent-hashing/index.html',
  'examples/systems/dag-scheduler/index.html',
]);

function lineAt(src, index) {
  let line = 1;
  for (let i = 0; i < index && i < src.length; i++) {
    if (src.charCodeAt(i) === 10) line++;
  }
  return line;
}

function hasIgnoreComment(lines, lineNum, ruleId) {
  const prev = lineNum > 1 ? lines[lineNum - 2] : '';
  const cur = lines[lineNum - 1] || '';
  return [prev, cur].some(s => s.includes('ui-lint-ignore') && (!ruleId || s.includes(ruleId) || !/ui-lint-ignore\s+[a-z0-9-]+/.test(s)));
}

function extractCssFromFile(filePath, content) {
  const ext = path.extname(filePath).toLowerCase();
  if (ext === '.css') return [{ offset: 0, text: content }];
  if (ext === '.html') {
    const blocks = [];
    for (const m of content.matchAll(/<style(?:\s[^>]*)?>([\s\S]*?)<\/style>/gi)) {
      blocks.push({ offset: m.index + m[0].indexOf(m[1]), text: m[1] });
    }
    return blocks;
  }
  if (ext === '.js' || ext === '.mjs') {
    const blocks = [];
    for (const m of content.matchAll(/(?:const|let)\s+STYLE\s*=\s*`([\s\S]*?)`/g)) {
      blocks.push({ offset: m.index + m[0].indexOf(m[1]), text: m[1] });
    }
    return blocks;
  }
  return [];
}

function stripCssComments(css) {
  return css.replace(/\/\*[\s\S]*?\*\//g, m => m.replace(/[^\n]/g, ' '));
}

function scanHoverGate(cleanCss) {
  const issues = [];
  let i = 0;
  let depth = 0;
  const mediaStack = [];
  while (i < cleanCss.length) {
    if (cleanCss.startsWith('@media', i)) {
      const braceIdx = cleanCss.indexOf('{', i);
      if (braceIdx === -1) break;
      const cond = cleanCss.slice(i, braceIdx);
      const isHoverGated = /hover\s*:\s*hover/.test(cond);
      mediaStack.push({ depth: depth + 1, isHoverGated });
      depth++;
      i = braceIdx + 1;
      continue;
    }
    const ch = cleanCss[i];
    if (ch === '{') {
      depth++;
      i++;
      continue;
    }
    if (ch === '}') {
      while (mediaStack.length && mediaStack[mediaStack.length - 1].depth === depth) {
        mediaStack.pop();
      }
      depth = Math.max(0, depth - 1);
      i++;
      continue;
    }
    if (cleanCss.startsWith(':hover', i)) {
      const gated = mediaStack.some(m => m.isHoverGated);
      if (!gated) issues.push(i);
      i += 6;
      continue;
    }
    i++;
  }
  return issues;
}

export function lintUiSource(filePath, content) {
  const findings = [];
  const ext = path.extname(filePath).toLowerCase();
  const lines = String(content || '').split('\n');
  const push = (rule, severity, offset, message) => {
    const line = typeof offset === 'number' && offset >= 0 ? lineAt(content, offset) : offset;
    if (hasIgnoreComment(lines, line, rule)) return;
    findings.push({ file: filePath, line, rule, severity, message });
  };

  // Skip generated markers inside engine/atlas.css if clearly delimited, though we still lint non-generated CSS.
  const cssBlocks = extractCssFromFile(filePath, content);
  for (const blk of cssBlocks) {
    const cleanCss = stripCssComments(blk.text);

    // 1. transition-all
    for (const m of cleanCss.matchAll(/transition(?:-property)?\s*:\s*([^;}{]+);/gi)) {
      if (/\ball\b/i.test(m[1])) {
        push('transition-all', 'error', blk.offset + m.index, 'Avoid `transition: all`; animate compositor properties (`transform`, `opacity`, `clip-path`).');
      }
      // 2. layout-transition-prop
      const layoutProp = m[1].match(/(?:^|[\s,])(width|height|top|left|right|bottom|margin(?:-[a-z]+)?|padding(?:-[a-z]+)?|max-width|max-height)(?=\s|$|,)/i);
      if (layoutProp) {
        push('layout-transition-prop', 'warn', blk.offset + m.index, `Avoid transitioning layout property \`${layoutProp[1]}\`; prefer \`transform\` or \`clip-path\`.`);
      }
    }

    // 3. ungated-hover
    for (const relIdx of scanHoverGate(cleanCss)) {
      push('ungated-hover', 'warn', blk.offset + relIdx, 'Wrap `:hover` rule inside `@media (hover: hover) and (pointer: fine)` to prevent sticky touch hover.');
    }

    // 4. outline-none-no-ring
    for (const m of cleanCss.matchAll(/outline\s*:\s*(none|0)\b/gi)) {
      const absIdx = blk.offset + m.index;
      const lineNum = lineAt(content, absIdx);
      const windowText = lines.slice(Math.max(0, lineNum - 6), Math.min(lines.length, lineNum + 5)).join('\n');
      if (!/:focus-visible|:focus-within/.test(windowText)) {
        push('outline-none-no-ring', 'error', absIdx, '`outline: none/0` without a paired `:focus-visible` or `:focus-within` focus indicator.');
      }
    }

    // 5. non-composited-keyframes
    for (const m of cleanCss.matchAll(/@keyframes\s+([A-Za-z0-9_-]+)\s*\{([\s\S]*?\})\s*\}/gi)) {
      if (/\b(?:box-shadow|width|height|top|left|margin|padding)\s*:/i.test(m[2])) {
        push('non-composited-keyframes', 'error', blk.offset + m.index, `@keyframes \`${m[1]}\` animates paint/layout property; use transform/opacity or pseudo-element.`);
      }
    }

    // 6. missing-reduced-motion
    if (ext === '.css' && /(@keyframes|@view-transition)/i.test(cleanCss) && !/prefers-reduced-motion/i.test(cleanCss)) {
      const km = cleanCss.match(/(@keyframes|@view-transition)/i);
      push('missing-reduced-motion', 'warn', blk.offset + (km?.index || 0), 'File defines keyframes/view-transition without `@media (prefers-reduced-motion: reduce)`.');
    }

    // 7. unsafe-100vh
    for (const m of cleanCss.matchAll(/\b100vh\b/gi)) {
      const absIdx = blk.offset + m.index;
      const lineNum = lineAt(content, absIdx);
      const ln = lines[lineNum - 1] || '';
      if (!/\b100(?:d|s|l)vh\b/.test(ln)) {
        push('unsafe-100vh', 'warn', absIdx, 'Use `100dvh` or `100svh` alongside `100vh` so mobile address bars do not crop layouts.');
      }
    }
  }

  // 8. viewport-zoom-or-cover (HTML documents)
  if (ext === '.html') {
    const vpMatch = content.match(/<meta\b[^>]*name\s*=\s*["']viewport["'][^>]*>/i);
    if (vpMatch) {
      if (/user-scalable\s*=\s*no|maximum-scale\s*=\s*1(?:\.0+)?\b/i.test(vpMatch[0])) {
        push('viewport-zoom-or-cover', 'error', vpMatch.index, 'Do not disable pinch-zoom (`user-scalable=no` / `maximum-scale=1`).');
      }
      if (!/viewport-fit\s*=\s*cover/i.test(vpMatch[0])) {
        push('viewport-zoom-or-cover', 'warn', vpMatch.index, 'Add `viewport-fit=cover` so `env(safe-area-inset-*)` works on notched devices.');
      }
    }

    // 9. img-missing-dimensions
    for (const m of content.matchAll(/<img\b([^>]*)>/gi)) {
      const attrs = m[1];
      if (!/\bwidth\s*=/.test(attrs) || !/\bheight\s*=/.test(attrs)) {
        push('img-missing-dimensions', 'warn', m.index, 'Add explicit `width` and `height` attributes on `<img>` to prevent layout shift (CLS).');
      }
    }
  }

  // 10. slop-ai-chrome
  if (ext === '.html' || ext === '.css' || ext === '.js' || ext === '.mjs') {
    for (const m of content.matchAll(/<(?:header|nav|button|a|span)\b[^>]*class\s*=\s*["'][^"']*(?:brand|ink-brand|lib-btn)[^"']*["'][^>]*>([\s\S]{0,160}?)<\/(?:header|nav|button|a|span)>/gi)) {
      const inner = m[1];
      if (/[☕✨🚀🔥💡]/.test(inner)) {
        push('slop-ai-chrome', 'error', m.index, 'Decorative emoji chrome inside brand/button; use clean typography or explicit SVG.');
      }
      if (/class\s*=\s*["'][^"']*lib-btn/.test(m[0]) && /→\s*$/.test(inner.replace(/<[^>]+>/g, '').trim())) {
        push('slop-ai-chrome', 'warn', m.index, 'Avoid trailing `→` ornament inside primary showcase CTA buttons.');
      }
    }
    for (const m of content.matchAll(/\b(?:bg-clip-text|backdrop-blur-md)\b/g)) {
      push('slop-ai-chrome', 'warn', m.index, `Avoid generic cliché utility class \`${m[0]}\`.`);
    }
  }

  return findings;
}

export function lintUiFiles(paths = DEFAULT_UI_LINT_PATHS, { root = process.cwd() } = {}) {
  const list = Array.isArray(paths) && paths.length ? paths : DEFAULT_UI_LINT_PATHS;
  const resolvedFiles = [];
  const visit = p => {
    const abs = path.resolve(root, p);
    if (!fs.existsSync(abs)) return;
    const st = fs.statSync(abs);
    if (st.isDirectory()) {
      for (const entry of fs.readdirSync(abs)) {
        if (entry === 'node_modules' || entry === '.git') continue;
        visit(path.join(abs, entry));
      }
    } else if (/\.(css|html|js|mjs)$/i.test(abs)) {
      resolvedFiles.push(path.relative(root, abs) || abs);
    }
  };
  for (const p of list) visit(p);

  const uniqueFiles = [...new Set(resolvedFiles)];
  const findings = [];
  for (const rel of uniqueFiles) {
    const abs = path.resolve(root, rel);
    const src = fs.readFileSync(abs, 'utf8');
    findings.push(...lintUiSource(rel, src));
  }
  const errors = findings.filter(f => f.severity === 'error').length;
  const warnings = findings.filter(f => f.severity === 'warn').length;
  return {
    filesChecked: uniqueFiles.length,
    errors,
    warnings,
    clean: errors === 0 && warnings === 0,
    findings,
  };
}

export function formatUiLintReport(report) {
  if (!report.findings.length) {
    return `ui-lint: clean (${report.filesChecked} files, 0 errors, 0 warnings)`;
  }
  const lines = report.findings.map(f => `${f.severity.toUpperCase()}  ${f.file}:${f.line}  [${f.rule}] ${f.message}`);
  lines.push(`ui-lint: ${report.errors} error(s), ${report.warnings} warning(s) across ${report.filesChecked} files`);
  return lines.join('\n');
}

export function uiLintCli(paths = [], { json = false, strict = false, root = process.cwd() } = {}) {
  const report = lintUiFiles(paths.length ? paths : DEFAULT_UI_LINT_PATHS, { root });
  if (json) console.log(JSON.stringify(report, null, 2));
  else console.log(formatUiLintReport(report));
  if (report.errors > 0) return 1;
  if (strict && report.warnings > 0) return 1;
  return 0;
}
