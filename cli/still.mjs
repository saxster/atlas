// cli/still.mjs — Single-frame capture with --hold-cam, --check-blank variance gate, and --tsv output.
import fs from 'node:fs';
import path from 'node:path';
import { serve, launch, open } from './render.mjs';

export async function still(figure, {
  out = 'shots/still.png',
  page: pageIdx = null,
  t = null,
  width = 1440,
  height = 900,
  holdCam = false,
  checkBlank = false,
  tsv = false,
} = {}) {
  const outPath = path.resolve(out);
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  const { server, base } = serve();
  const browser = await launch();
  try {
    const R = await open(browser, base, figure, width, height);
    try {
      if (holdCam) {
        await R.page.evaluate(() => {
          window.__atlas?.holdCamera?.(true);
          window.__atlasStage?.holdCamera?.(true);
        });
      }
      const pIdx = pageIdx !== null && pageIdx !== undefined ? Math.max(0, Math.min(R.pages - 1, Number(pageIdx))) : 0;
      const targetT = t !== null && t !== undefined ? Number(t) : R.mid(pIdx);
      await R.seek(targetT);
      await R.page.screenshot({ path: outPath });

      let variance = -1;
      let blankFail = false;
      if (checkBlank) {
        variance = await R.page.evaluate(() => {
          const c = document.getElementById('gl') || document.querySelector('canvas');
          if (!c) return -1;
          try {
            const tmp = document.createElement('canvas');
            tmp.width = 64;
            tmp.height = 64;
            const ctx = tmp.getContext('2d');
            ctx.drawImage(c, 0, 0, 64, 64);
            const data = ctx.getImageData(0, 0, 64, 64).data;
            let sum = 0, sumSq = 0, n = 0;
            for (let i = 0; i < data.length; i += 4) {
              const l = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
              sum += l;
              sumSq += l * l;
              n++;
            }
            const mean = sum / Math.max(1, n);
            return +(sumSq / Math.max(1, n) - mean * mean).toFixed(2);
          } catch {
            return -1;
          }
        });
        blankFail = variance >= 0 && variance < 4;
      }

      if (tsv) {
        console.log([figure, pIdx, targetT.toFixed(3), width, height, variance, outPath].join('\t'));
      } else {
        console.log(`still ${figure} p.${pIdx} @ t=${targetT.toFixed(2)}s -> ${outPath}${checkBlank ? ` (lumaVar=${variance})` : ''}`);
      }
      if (blankFail) {
        console.error(`FAIL blank frame detected (lumaVar=${variance} < 4) for ${figure} @ t=${targetT.toFixed(2)}s`);
        return 1;
      }
      return R.errors.length ? 1 : 0;
    } finally {
      await R.page.close();
    }
  } finally {
    await browser.close();
    server.close();
  }
}
