// node tools/gamedevtest.mjs — Headless Chrome E2E verification for the Game-Dev OSS integration slices:
// 1. examples/physics/contact-sandbox/ (1440x900 & 390x844, zero console errors, ?render seek(t) determinism)
// 2. examples/minimal/story/ (8th grammar: branching Ink choices -> 3D stage params/lit + moments.js + ?render)
// 3. ?inspect Scene Tree + Auto-Fit Camera button in engine/review.js
// 4. Two-tab BroadcastChannel ?present&room= slide sync + explorer ?room= class prediction poll
// 5. Live atlas_run_inspect & atlas_auto_frame stdio MCP tool calls via cli/mcp.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { serve, launch } from '../cli/render.mjs';
import { createMcpServer } from '../cli/mcp.mjs';

const rows = [];
const check = (name, ok, info = '') => rows.push([ok ? 'PASS' : 'FAIL', name, info]);
const wait = ms => new Promise(r => setTimeout(r, ms));

const { server, base } = serve();
const browser = await launch();

try {
  // 1. contact-sandbox (desktop + phone + ?render determinism)
  {
    const p = await browser.newPage();
    const errs = [];
    p.on('pageerror', e => errs.push(e.message));
    p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });

    await p.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
    await p.goto(`${base}/examples/physics/contact-sandbox/?render`, { waitUntil: 'networkidle0' });
    await p.waitForFunction('typeof window.seek === "function"');
    await p.evaluate(() => window.seek(0.6));
    const r1 = await p.evaluate(() => ({
      readout: document.getElementById('readout')?.textContent || '',
      ov: document.documentElement.scrollWidth - window.innerWidth,
      sg: window.__atlasInspect?.() || null,
    }));
    await p.evaluate(() => window.seek(1.8));
    await p.evaluate(() => window.seek(0.6));
    const r2 = await p.evaluate(() => document.getElementById('readout')?.textContent || '');

    await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
    await p.evaluate(() => window.seek(0.6));
    const mobOv = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

    check('contact-sandbox: desktop/phone overflow <= 1, zero errors, ?render seek determinism & sceneGraph',
      errs.length === 0 && r1.ov <= 1 && mobOv <= 1 && r1.readout === r2 && r1.sg?.assemblies?.length >= 2,
      `errs=${errs.length} ov=${r1.ov}/${mobOv}`);
    await p.close();
  }

  // 2. minimal/story (interactive branching + moments + ?render + ?inspect Scene Tree + Auto-Fit)
  {
    const p = await browser.newPage();
    const errs = [];
    p.on('pageerror', e => errs.push(e.message));
    p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });

    await p.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
    await p.goto(`${base}/examples/minimal/story/?inspect`, { waitUntil: 'networkidle0' });
    await p.waitForFunction('Boolean(window.__atlasInspect && document.querySelector("[data-story-choice]"))');
    await wait(120);

    await p.click('[data-story-choice="1"]'); // It doubles (8 s) -> # set R=4, # check rc_tau=own
    await wait(120);
    const storyRes = await p.evaluate(() => ({
      ov: document.documentElement.scrollWidth - window.innerWidth,
      beats: document.querySelectorAll('.story-beat').length,
      ownSkill: Boolean(document.querySelector('.story-skill.state-own')),
      chipsText: [...document.querySelectorAll('#chips .chip .v')].map(el => el.textContent).join('|'),
      treeItems: document.querySelectorAll('.atlas-ov-tree-item').length,
    }));

    // Test Scene Tree remains open across click, repeated Auto-Fit stays stable once camera transition settles, keyboard choice & Undo/Restart
    await p.click('.atlas-ov-tree summary');
    await p.click('[data-ov-asm="resistor"]');
    const treeStillOpen = await p.evaluate(() => Boolean(document.querySelector('.atlas-ov-tree')?.open));
    await p.waitForFunction(() => (window.__atlasStage?.getCameraPose()?.az ?? 0) > 36);
    const raf2 = () => p.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
    await p.click('[data-ov-act="auto-frame"]');
    await raf2();
    const fit1 = await p.evaluate(() => window.__atlasStage?.getCameraPose()?.dist || 0);
    await p.click('[data-ov-act="auto-frame"]');
    await raf2();
    const fit2 = await p.evaluate(() => window.__atlasStage?.getCameraPose()?.dist || 0);
    const inspectRes = await p.evaluate(() => ({
      lit: window.__atlasStage?.litOverride || null,
      pre: document.querySelector('.atlas-ov-pre')?.textContent || '',
    }));
    await p.click('#story-back');
    await wait(80);
    const afterUndoBeats = await p.evaluate(() => document.querySelectorAll('.story-beat').length);
    await p.click('#again');
    await wait(60);
    const restartUndoDisabled = await p.evaluate(() => Boolean(document.getElementById('story-back')?.disabled));
    await p.keyboard.press('2');
    await wait(80);
    const keyBeatCount = await p.evaluate(() => document.querySelectorAll('.story-beat').length);

    await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
    await wait(80);
    const mobOv = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    await p.close();

    // Also verify ?render determinism and ?render&present on minimal/story
    const pr = await browser.newPage();
    await pr.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
    await pr.goto(`${base}/examples/minimal/story/?render&present`, { waitUntil: 'networkidle0' });
    await pr.waitForFunction('typeof window.seek === "function"');
    const isPresentClass = await pr.evaluate(() => document.documentElement.classList.contains('present'));
    await pr.evaluate(() => window.seek(2.4));
    const s1 = await pr.evaluate(() => document.getElementById('readout')?.textContent || '');
    await pr.evaluate(() => window.seek(0));
    await pr.evaluate(() => window.seek(2.4));
    const s2 = await pr.evaluate(() => document.getElementById('readout')?.textContent || '');
    await pr.close();

    check('minimal/story: branching, undo/restart, key 1-9, ?inspect Scene Tree/Auto-Fit idempotent & ?render&present',
      errs.length === 0 && storyRes.ov <= 1 && mobOv <= 1
      && storyRes.beats === 2 && storyRes.ownSkill && storyRes.chipsText.includes('8.0 s')
      && storyRes.treeItems >= 3 && treeStillOpen && Math.abs(fit1 - fit2) < 0.05
      && inspectRes.lit === 'resistor' && inspectRes.pre.includes('cam:')
      && afterUndoBeats === 1 && restartUndoDisabled && keyBeatCount === 2 && isPresentClass
      && s1 === s2 && s1.includes('8.0 s'),
      JSON.stringify({ ...storyRes, treeStillOpen, fit1, fit2, afterUndoBeats, restartUndoDisabled, keyBeatCount, isPresentClass, errs: errs.length }));
  }

  // 3. BroadcastChannel ?present&room= late-joiner & slide sync (without Slide-0 hijack) + explorer ?room= poll
  {
    const p1 = await browser.newPage();
    await p1.goto(`${base}/examples/minimal/book/?present&room=e2e-sync`, { waitUntil: 'networkidle0' });
    await p1.waitForFunction('Boolean(document.querySelector("[data-prs=next]"))');
    await p1.bringToFront();
    await p1.click('[data-prs="next"]');
    await p1.waitForFunction('document.querySelector(".prs-count")?.textContent?.startsWith("2")', { timeout: 5000 });

    // Late joiner opens AFTER p1 is on slide 2: must catch up to 2 and NOT reset p1 to slide 1
    const p2 = await browser.newPage();
    await p2.goto(`${base}/examples/minimal/book/?present&room=e2e-sync`, { waitUntil: 'networkidle0' });
    await p2.waitForFunction('Boolean(document.querySelector(".prs-count"))');
    await p2.bringToFront();
    await p2.waitForFunction('document.querySelector(".prs-count")?.textContent?.startsWith("2")', { timeout: 8000 });
    const syncedCount = await p2.evaluate(() => document.querySelector('.prs-count')?.textContent || '');
    const hostStillOn2 = await p1.evaluate(() => document.querySelector('.prs-count')?.textContent || '');
    await p1.close();
    await p2.close();

    const e1 = await browser.newPage();
    const e2 = await browser.newPage();
    await e1.goto(`${base}/examples/minimal/explorer/?room=e2e-poll`, { waitUntil: 'networkidle0' });
    await e2.goto(`${base}/examples/minimal/explorer/?room=e2e-poll`, { waitUntil: 'networkidle0' });
    await e1.waitForFunction('Boolean(document.querySelector("#predict [data-c]"))');
    await e2.waitForFunction('Boolean(document.querySelector("#predict [data-c]"))');
    await e1.bringToFront();
    await e1.click('#predict [data-c="1"]');
    await e2.bringToFront();
    await e2.click('#predict [data-c="2"]');
    await e1.bringToFront();
    await e1.waitForFunction('document.getElementById("room-tally")?.textContent?.includes("Class poll · 2")', { timeout: 8000 });
    const pollTxt = await e1.evaluate(() => document.getElementById('room-tally')?.textContent || '');
    await e1.close();
    await e2.close();

    check('room.js BroadcastChannel: late-joiner sync without Slide-0 hijack & explorer ?room= poll',
      syncedCount.startsWith('2') && hostStillOn2.startsWith('2') && pollTxt.includes('Class poll · 2'),
      `${syncedCount} | host=${hostStillOn2} | ${pollTxt}`);
  }
} finally {
  await browser.close().catch(() => {});
  server.closeAllConnections?.();
  server.close();
}

// 4. Live MCP runtime inspection (evalActions + auto_frame) & cli/score.mjs A/V sync
{
  const mcp = createMcpServer();
  const runRes = await mcp.handleMessage({
    jsonrpc: '2.0',
    id: 10,
    method: 'tools/call',
    params: {
      name: 'atlas_run_inspect',
      arguments: {
        figure: 'examples/minimal/story',
        evalActions: [{ click: '[data-story-choice="1"]' }],
        viewport: 'desktop',
      },
    },
  });
  const runData = runRes?.result?.structuredContent;
  const frameRes = await mcp.handleMessage({
    jsonrpc: '2.0',
    id: 11,
    method: 'tools/call',
    params: { name: 'atlas_auto_frame', arguments: { figure: 'examples/minimal/story', pages: [0], viewport: 'desktop' } },
  });
  const frameData = frameRes?.result?.structuredContent;

  const tmpScoreDir = fs.mkdtempSync(path.join(os.tmpdir(), 'atlas-score-'));
  let scoreOk = false;
  try {
    const tlPath = path.join(tmpScoreDir, 'sample.timeline.json');
    fs.writeFileSync(tlPath, JSON.stringify({
      duration: 3.5,
      voice: 'ncase-playable-toy',
      starts: [0.5, 1.8],
      events: [1.0, 2.4],
      cues: [{ t: 1.0, cue: 'confirm', gain: 0.45 }, { t: 2.4, cue: 'click', gain: 0.4 }],
    }));
    execFileSync(process.execPath, ['cli/score.mjs', tlPath], { cwd: process.cwd(), stdio: 'pipe' });
    scoreOk = fs.existsSync(path.join(tmpScoreDir, 'sample.wav'));
  } finally {
    fs.rmSync(tmpScoreDir, { recursive: true, force: true });
  }

  check('cli/mcp.mjs live evalActions/auto_frame & cli/score.mjs T.cues A/V sync execute cleanly',
    Boolean(runData?.ok) && runData?.sceneGraph?.assemblies?.length >= 2
    && Boolean(frameData?.ok) && frameData?.recommendations?.[0]?.patch?.includes('cam:')
    && scoreOk,
    `runOk=${runData?.ok} recs=${frameData?.recommendations?.length} scoreOk=${scoreOk}`);
}

for (const [status, name, info] of rows) {
  console.log(status.padEnd(5), name, info ? ` ${info}` : '');
}
if (rows.some(([s]) => s === 'FAIL')) process.exit(1);
