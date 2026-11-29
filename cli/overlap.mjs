// cli/overlap.mjs — SAT rotated ink-box (-0.72em..+0.15em) + 3px arrow-shaft collision audit over time.
import { serve, launch, open } from './render.mjs';

export function satPolygonsIntersect(polyA, polyB) {
  const polys = [polyA, polyB];
  for (const poly of polys) {
    for (let i = 0; i < poly.length; i++) {
      const p1 = poly[i];
      const p2 = poly[(i + 1) % poly.length];
      const nx = -(p2.y - p1.y);
      const ny = p2.x - p1.x;
      if (nx === 0 && ny === 0) continue;
      let minA = Infinity, maxA = -Infinity;
      for (const p of polyA) {
        const proj = p.x * nx + p.y * ny;
        if (proj < minA) minA = proj;
        if (proj > maxA) maxA = proj;
      }
      let minB = Infinity, maxB = -Infinity;
      for (const p of polyB) {
        const proj = p.x * nx + p.y * ny;
        if (proj < minB) minB = proj;
        if (proj > maxB) maxB = proj;
      }
      if (maxA <= minB || maxB <= minA) return false;
    }
  }
  return true;
}

export async function overlap(list, {
  width = 1440,
  height = 900,
  samplesPerPage = 3,
  pins = null,
  json = false,
} = {}) {
  const { server, base } = serve();
  const browser = await launch();
  let totalIssues = 0;
  const reports = [];

  try {
    for (const c of list) {
      const R = await open(browser, base, c, width, height);
      const figIssues = [];
      try {
        for (let i = 0; i < R.pages; i++) {
          const s0 = R.start(i);
          const e0 = R.end(i);
          const count = Math.max(1, samplesPerPage);
          for (let k = 0; k < count; k++) {
            const frac = count === 1 ? 0.5 : (0.1 + 0.8 * (k / (count - 1)));
            const t = s0 + (e0 - s0) * frac;
            await R.seek(t);
            const hits = await R.page.evaluate(() => {
              function sat(a, b) {
                for (const poly of [a, b]) {
                  for (let idx = 0; idx < poly.length; idx++) {
                    const p1 = poly[idx];
                    const p2 = poly[(idx + 1) % poly.length];
                    const nx = -(p2.y - p1.y);
                    const ny = p2.x - p1.x;
                    if (nx === 0 && ny === 0) continue;
                    let minA = Infinity, maxA = -Infinity;
                    for (const p of a) { const v = p.x * nx + p.y * ny; if (v < minA) minA = v; if (v > maxA) maxA = v; }
                    let minB = Infinity, maxB = -Infinity;
                    for (const p of b) { const v = p.x * nx + p.y * ny; if (v < minB) minB = v; if (v > maxB) maxB = v; }
                    if (maxA <= minB || maxB <= minA) return false;
                  }
                }
                return true;
              }
              function obbFromBox(x, y, w, h, m) {
                const pts = [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
                if (!m) return pts.map(([px, py]) => ({ x: px, y: py }));
                return pts.map(([px, py]) => ({ x: m.a * px + m.c * py + m.e, y: m.b * px + m.d * py + m.f }));
              }
              function shaftObb(x1, y1, x2, y2, halfW = 1.5) {
                const dx = x2 - x1, dy = y2 - y1;
                const len = Math.hypot(dx, dy);
                if (len < 6) return null;
                const nx = (-dy / len) * halfW, ny = (dx / len) * halfW;
                return [
                  { x: x1 + nx, y: y1 + ny },
                  { x: x2 + nx, y: y2 + ny },
                  { x: x2 - nx, y: y2 - ny },
                  { x: x1 - nx, y: y1 - ny },
                ];
              }

              const labels = [];
              // 1. HTML floating labels inside #labels
              document.querySelectorAll('#labels > *').forEach(el => {
                const cs = getComputedStyle(el);
                if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) < 0.05) return;
                const r = el.getBoundingClientRect();
                if (r.width < 2 || r.height < 2) return;
                const fs = parseFloat(cs.fontSize) || 14;
                const inkTop = r.top + Math.max(0, r.height - fs * 0.87) * 0.5;
                const inkH = Math.min(r.height, fs * 0.87);
                labels.push({
                  kind: 'label',
                  text: (el.textContent || '').trim().slice(0, 48),
                  poly: obbFromBox(r.left, inkTop, r.width, inkH, null),
                  cx: r.left + r.width * 0.5,
                  cy: inkTop + inkH * 0.5,
                });
              });
              // 2. SVG <text> ink boxes (-0.72em..+0.15em) and arrow shafts (3px half-width 1.5px)
              const shafts = [];
              document.querySelectorAll('svg').forEach(svg => {
                const sr = svg.getBoundingClientRect();
                if (sr.width < 20 || sr.height < 20) return;
                svg.querySelectorAll('text').forEach(el => {
                  const cs = getComputedStyle(el);
                  if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) < 0.05) return;
                  const txt = (el.textContent || '').trim();
                  if (!txt) return;
                  try {
                    const bb = el.getBBox();
                    if (bb.width < 1 || bb.height < 1) return;
                    const fs = parseFloat(cs.fontSize) || 14;
                    const ctm = el.getScreenCTM();
                    const baseline = bb.y + bb.height * 0.78;
                    const top = baseline - 0.72 * fs;
                    const h = 0.87 * fs;
                    const poly = obbFromBox(bb.x, top, bb.width, h, ctm);
                    const cx = poly.reduce((s, p) => s + p.x, 0) / 4;
                    const cy = poly.reduce((s, p) => s + p.y, 0) / 4;
                    labels.push({ kind: 'svg-text', text: txt.slice(0, 48), poly, cx, cy });
                  } catch {}
                });
                svg.querySelectorAll('line, path').forEach(el => {
                  const cs = getComputedStyle(el);
                  if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) < 0.05) return;
                  const hasMarker = el.getAttribute('marker-end') || el.getAttribute('marker-start') || el.classList.contains('arrow');
                  if (!hasMarker && el.tagName.toLowerCase() !== 'line') return;
                  try {
                    const ctm = el.getScreenCTM();
                    if (!ctm) return;
                    if (el.tagName.toLowerCase() === 'line') {
                      const x1 = Number(el.getAttribute('x1') || 0), y1 = Number(el.getAttribute('y1') || 0);
                      const x2 = Number(el.getAttribute('x2') || 0), y2 = Number(el.getAttribute('y2') || 0);
                      const p1 = { x: ctm.a * x1 + ctm.c * y1 + ctm.e, y: ctm.b * x1 + ctm.d * y1 + ctm.f };
                      const p2 = { x: ctm.a * x2 + ctm.c * y2 + ctm.e, y: ctm.b * x2 + ctm.d * y2 + ctm.f };
                      const poly = shaftObb(p1.x, p1.y, p2.x, p2.y, 1.5);
                      if (poly) shafts.push({ text: el.getAttribute('data-part') || 'arrow', poly });
                    }
                  } catch {}
                });
              });

              const collisions = [];
              for (let a = 0; a < labels.length; a++) {
                for (let b = a + 1; b < labels.length; b++) {
                  if (sat(labels[a].poly, labels[b].poly)) {
                    collisions.push({
                      kind: 'label-label',
                      a: labels[a].text,
                      b: labels[b].text,
                      xPct: +(100 * (labels[a].cx / Math.max(1, window.innerWidth))).toFixed(2),
                      yPct: +(100 * (labels[a].cy / Math.max(1, window.innerHeight))).toFixed(2),
                    });
                  }
                }
                for (const sh of shafts) {
                  if (sat(labels[a].poly, sh.poly)) {
                    collisions.push({
                      kind: 'label-arrow',
                      a: labels[a].text,
                      b: sh.text,
                      xPct: +(100 * (labels[a].cx / Math.max(1, window.innerWidth))).toFixed(2),
                      yPct: +(100 * (labels[a].cy / Math.max(1, window.innerHeight))).toFixed(2),
                    });
                  }
                }
              }
              return collisions;
            });

            for (const h of hits) {
              figIssues.push({ figure: c, page: i, t: +t.toFixed(2), ...h });
              if (Array.isArray(pins)) {
                pins.push({
                  figure: c,
                  page: i,
                  t: +t.toFixed(2),
                  xPct: h.xPct,
                  yPct: h.yPct,
                  source: 'overlap',
                  severity: 'error',
                  text: `${h.kind}: "${h.a}" overlaps "${h.b}"`,
                });
              }
            }
          }
        }
      } finally {
        await R.page.close();
      }
      totalIssues += figIssues.length;
      reports.push({ figure: c, issues: figIssues });
      if (!json) {
        console.log(c.padEnd(28), figIssues.length ? `FAIL ${figIssues.length} overlaps` : 'PASS 0 overlaps');
        for (const it of figIssues.slice(0, 8)) {
          console.log(`  p.${it.page} @ t=${it.t}s  ${it.kind}: "${it.a}" <-> "${it.b}"`);
        }
      }
    }
  } finally {
    await browser.close();
    server.close();
  }
  if (json) console.log(JSON.stringify({ totalIssues, reports }, null, 2));
  return totalIssues;
}
