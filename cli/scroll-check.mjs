// cli/scroll-check.mjs — Sweeps window.scrollyRender(P) across all beats and verifies zero errors & clean frames.
import fs from 'node:fs';
import path from 'node:path';
import { serve, launch } from './render.mjs';

export async function scrollCheck(target, {
  outDir = null,
  width = 1280,
  height = 800,
} = {}) {
  const { server, base } = serve();
  const browser = await launch();
  const errors = [];
  try {
    const page = await browser.newPage();
    try {
      page.on('pageerror', e => errors.push(e.message));
      page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
      await page.setViewport({ width, height, deviceScaleFactor: 1 });
      const clean = target.replace(/^\/+|\/+$/g, '');
      const url = clean.endsWith('.html') ? `${base}/${clean}` : `${base}/${clean}/`;
      await page.goto(url, { waitUntil: 'networkidle0' });
      const hasHook = await page.evaluate(() => typeof window.scrollyRender === 'function');
      if (!hasHook) {
        console.error(`FAIL scroll-check: window.scrollyRender not defined on ${target}`);
        return 1;
      }
      const beats = await page.evaluate(() => Math.max(1, window.__scrollyMeta?.beats || document.querySelectorAll('[data-beat], section.beat').length || 3));
      if (outDir) fs.mkdirSync(path.resolve(outDir), { recursive: true });
      for (let b = 0; b < beats; b++) {
        await page.evaluate(p => window.scrollyRender(p), b);
        if (outDir) {
          await page.screenshot({ path: path.join(path.resolve(outDir), `beat-${String(b).padStart(2, '0')}.png`) });
        }
      }
      console.log(`scroll-check ${target}: ${beats} beats swept, ${errors.length} error(s)`);
      if (errors.length) console.error('  errors:', errors.join(' | '));
      return errors.length ? 1 : 0;
    } finally {
      await page.close();
    }
  } finally {
    await browser.close();
    server.close();
  }
}
