// node tools/graphtest.mjs — Headless Chrome E2E verification for pure graph layouts, 3D/2D bridges & Concept Map:
// 1. examples/systems/dag-scheduler/ (1440x900 & 390x844, zero console errors, ?render seek(t) determinism,
//    in-place cycle injection update, 2D graphChart + 3D graph3D 1-hop neighborhood focus)
// 2. examples/concepts/index.html (1440x900 & 390x844, Concept Map view toggle, zero overlapping node boxes,
//    1-hop neighborhood click highlight, live search/status filter sync via 'atlas:concept-filter', Jump in list)
import { serve, launch } from '../cli/render.mjs';

const rows = [];
const check = (name, ok, info = '') => rows.push([ok ? 'PASS' : 'FAIL', name, info]);
const wait = ms => new Promise(r => setTimeout(r, ms));

const { server, base } = serve();
const browser = await launch();

try {
  // 1. examples/systems/dag-scheduler/ (?render determinism + desktop/phone overflow)
  {
    const p = await browser.newPage();
    const errs = [];
    p.on('pageerror', e => errs.push(e.message));
    p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });

    await p.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
    await p.goto(`${base}/examples/systems/dag-scheduler/?render`, { waitUntil: 'networkidle0' });
    await p.waitForFunction('typeof window.seek === "function"');
    await p.evaluate(() => window.seek(1.5));
    const r1 = await p.evaluate(() => ({
      readout: document.getElementById('readout')?.textContent || '',
      ov: document.documentElement.scrollWidth - window.innerWidth,
      chartNodes: document.querySelectorAll('#chart [data-node]').length,
      chartEdges: document.querySelectorAll('#chart [data-edge]').length,
    }));
    await p.evaluate(() => window.seek(4.5));
    await p.evaluate(() => window.seek(1.5));
    const r2 = await p.evaluate(() => document.getElementById('readout')?.textContent || '');

    await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
    await p.evaluate(() => window.seek(1.5));
    const mobOv = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    await p.close();

    check('dag-scheduler ?render: zero errors, overflow <= 1, deterministic seek(t) & 7-node/8-edge chart',
      errs.length === 0 && r1.ov <= 1 && mobOv <= 1 && r1.readout === r2 && r1.chartNodes === 7 && r1.chartEdges === 8,
      `errs=${errs.length} ov=${r1.ov}/${mobOv} nodes=${r1.chartNodes} edges=${r1.chartEdges}`);
  }

  // 2. examples/systems/dag-scheduler/ interactive controls (cycle injection + 1-hop node focus)
  {
    const p = await browser.newPage();
    const errs = [];
    p.on('pageerror', e => errs.push(e.message));
    p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });

    await p.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
    await p.goto(`${base}/examples/systems/dag-scheduler/`, { waitUntil: 'networkidle0' });
    await p.waitForSelector('#chart [data-node="compile"]');
    await wait(120);

    // Click task node in 2D graphChart -> 1-hop focus dims non-neighbors
    await p.click('#chart [data-node="compile"]');
    await wait(80);
    const focusState = await p.evaluate(() => ({
      focused: document.querySelector('#chart [data-node="compile"]')?.classList.contains('gr-node-focus'),
      dimmed: document.querySelectorAll('#chart .gr-node.gr-dim').length,
    }));

    // Toggle injectCycle to 1 -> readout switches to DEADLOCK / Cycle detected & 9 edges in chart
    await p.evaluate(() => {
      const inp = document.querySelector('#controls input[data-key="injectCycle"]');
      if (inp) {
        inp.value = '1';
        inp.dispatchEvent(new Event('input', { bubbles: true }));
      }
    });
    await wait(120);
    const cycleState = await p.evaluate(() => ({
      readout: document.getElementById('readout')?.textContent || '',
      edges: document.querySelectorAll('#chart [data-edge]').length,
      dangerNodes: document.querySelectorAll('#chart .gr-node-danger').length,
    }));
    await p.close();

    check('dag-scheduler interactive: 1-hop focus dims non-neighbors & injectCycle flags 7-node SCC cycle',
      errs.length === 0 && focusState.focused && focusState.dimmed >= 3
      && cycleState.readout.includes('Cycle detected') && cycleState.edges === 9 && cycleState.dangerNodes === 7,
      `errs=${errs.length} dimmed=${focusState.dimmed} edges=${cycleState.edges} danger=${cycleState.dangerNodes}`);
  }

  // 3. examples/concepts/index.html Concept & Thread Map (desktop & phone)
  {
    const p = await browser.newPage();
    const errs = [];
    p.on('pageerror', e => errs.push(e.message));
    p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });

    await p.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
    await p.goto(`${base}/examples/concepts/index.html`, { waitUntil: 'networkidle0' });
    await p.waitForSelector('[data-concept-view="map"]');
    await p.click('[data-concept-view="map"]');
    await wait(100);

    const mapStats = await p.evaluate(() => {
      const panel = document.getElementById('concept-map');
      const main = document.getElementById('main');
      const rects = [...document.querySelectorAll('#concept-map .cm-node rect')].map(r => ({
        x: parseFloat(r.getAttribute('x')),
        y: parseFloat(r.getAttribute('y')),
        w: parseFloat(r.getAttribute('width')),
        h: parseFloat(r.getAttribute('height')),
      }));
      let overlaps = 0;
      for (let i = 0; i < rects.length; i++) {
        for (let j = i + 1; j < rects.length; j++) {
          const a = rects[i], b = rects[j];
          if (a.x < b.x + b.w - 0.5 && a.x + a.w > b.x + 0.5 && a.y < b.y + b.h - 0.5 && a.y + a.h > b.y + 0.5) {
            overlaps++;
          }
        }
      }
      return {
        panelVisible: Boolean(panel && !panel.hidden),
        mainHidden: Boolean(main && main.hidden),
        nodeCount: rects.length,
        edgeCount: document.querySelectorAll('#concept-map .cm-edge').length,
        overlaps,
        ov: document.documentElement.scrollWidth - window.innerWidth,
      };
    });

    // Click a thread hub node -> highlights 1-hop neighbors and updates #concept-map-detail
    await p.click('#concept-map .cm-node[data-node="thread:exponential"]');
    await wait(80);
    const clickRes = await p.evaluate(() => ({
      active: document.querySelector('#concept-map .cm-node.is-active')?.dataset.node || '',
      neighbors: document.querySelectorAll('#concept-map .cm-node.is-neighbor').length,
      detailTitle: document.querySelector('#concept-map-detail h4')?.textContent || '',
    }));

    // Filter to Gaps via search.js -> concept map syncs via 'atlas:concept-filter'
    await p.click('[data-concept-status="gaps"]');
    await wait(80);
    const gapHiddenCount = await p.evaluate(() => document.querySelectorAll('#concept-map .cm-node.is-hidden').length);
    await p.click('[data-concept-status="all"]');
    await wait(60);

    // Jump in list restores List view
    await p.click('[data-cm-jump]');
    await wait(80);
    const afterJumpListVisible = await p.evaluate(() => !document.getElementById('main')?.hidden && Boolean(document.getElementById('concept-map')?.hidden));

    // Check phone overflow in Map mode
    await p.click('[data-concept-view="map"]');
    await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
    await wait(80);
    const mobOv = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    await p.close();

    check('concepts Concept Map: zero overlaps, 1-hop click focus, live filter sync, Jump in list & phone overflow <= 1',
      errs.length === 0 && mapStats.panelVisible && mapStats.mainHidden && mapStats.nodeCount >= 30
      && mapStats.edgeCount >= 15 && mapStats.overlaps === 0 && mapStats.ov <= 1 && mobOv <= 1
      && clickRes.active === 'thread:exponential' && clickRes.neighbors >= 4 && clickRes.detailTitle.length > 5
      && gapHiddenCount > 0 && afterJumpListVisible,
      `errs=${errs.length} nodes=${mapStats.nodeCount} edges=${mapStats.edgeCount} overlaps=${mapStats.overlaps} ov=${mapStats.ov}/${mobOv} nbrs=${clickRes.neighbors}`);
  }
} finally {
  await browser.close();
  server.closeAllConnections?.();
  server.close();
}

for (const r of rows) console.log(r.filter(Boolean).join('  '));
process.exit(rows.every(r => r[0] === 'PASS') ? 0 : 1);
