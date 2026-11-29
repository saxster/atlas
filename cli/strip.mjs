// cli/strip.mjs — Contact sheet & onion-skin (@o) / camera-stabilized onion-skin (@c) strip compositor.
import fs from 'node:fs';
import path from 'node:path';
import { serve, launch, open } from './render.mjs';

export async function strip(figure, {
  out = 'shots/strip.png',
  times = null,
  count = 4,
  mode = 'row', // 'row' | 'onion' (@o) | 'cam-onion' (@c)
  width = 960,
  height = 600,
} = {}) {
  const outPath = path.resolve(out);
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  const { server, base } = serve();
  const browser = await launch();

  try {
    const R = await open(browser, base, figure, width, height);
    try {
      const holdCam = mode === 'cam-onion';
      if (holdCam) {
        await R.page.evaluate(() => {
          window.__atlas?.holdCamera?.(true);
          window.__atlasStage?.holdCamera?.(true);
        });
      }
      const sampleTimes = Array.isArray(times) && times.length
        ? times.map(Number).filter(Number.isFinite)
        : Array.from({ length: Math.max(2, count) }, (_, idx) => {
          const frac = idx / Math.max(1, count - 1);
          return +(R.duration * (0.08 + 0.84 * frac)).toFixed(3);
        });

      const framesB64 = [];
      for (const t of sampleTimes) {
        await R.seek(t);
        const buf = await R.page.screenshot({ type: 'png' });
        framesB64.push({ t, b64: Buffer.from(buf).toString('base64') });
      }

      const compPage = await browser.newPage();
      try {
        const outB64 = await compPage.evaluate(async ({ frames, mode, w, h }) => {
          const imgs = await Promise.all(frames.map(f => new Promise((res, rej) => {
            const img = new Image();
            img.onload = () => res({ t: f.t, img });
            img.onerror = rej;
            img.src = `data:image/png;base64,${f.b64}`;
          })));
          const canvas = document.createElement('canvas');
          if (mode === 'onion' || mode === 'cam-onion') {
            canvas.width = w;
            canvas.height = h;
            const ctx = canvas.getContext('2d');
            ctx.fillStyle = '#F7F4EC';
            ctx.fillRect(0, 0, w, h);
            imgs.forEach(({ img }, idx) => {
              ctx.globalAlpha = idx === 0 ? 1.0 : Math.max(0.22, 1 / (idx + 1.2));
              ctx.drawImage(img, 0, 0, w, h);
            });
            ctx.globalAlpha = 1;
            ctx.fillStyle = 'rgba(24,22,18,0.78)';
            ctx.fillRect(10, 10, 320, 26);
            ctx.fillStyle = '#F7F4EC';
            ctx.font = '12px ui-monospace, monospace';
            ctx.fillText(`${mode} (${imgs.map(x => x.t.toFixed(2) + 's').join(', ')})`, 18, 27);
          } else {
            const tileW = Math.round(w / 2);
            const tileH = Math.round(h / 2);
            canvas.width = tileW * imgs.length;
            canvas.height = tileH;
            const ctx = canvas.getContext('2d');
            imgs.forEach(({ t, img }, idx) => {
              ctx.drawImage(img, idx * tileW, 0, tileW, tileH);
              ctx.fillStyle = 'rgba(24,22,18,0.78)';
              ctx.fillRect(idx * tileW + 8, 8, 72, 22);
              ctx.fillStyle = '#F7F4EC';
              ctx.font = '12px ui-monospace, monospace';
              ctx.fillText(`t=${t.toFixed(2)}s`, idx * tileW + 14, 23);
            });
          }
          return canvas.toDataURL('image/png').split(',')[1];
        }, { frames: framesB64, mode, w: width, h: height });

        fs.writeFileSync(outPath, Buffer.from(outB64, 'base64'));
      } finally {
        await compPage.close();
      }
      console.log(`strip (${mode}) ${figure} [${sampleTimes.length} frames] -> ${outPath}`);
      return R.errors.length ? 1 : 0;
    } finally {
      await R.page.close();
    }
  } finally {
    await browser.close();
    server.close();
  }
}
