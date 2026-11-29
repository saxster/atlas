// cli/playlog.mjs — Hooks HTMLMediaElement.play, AudioBufferSourceNode.start, and caption MutationObserver -> .txt + 4-up .jpg.
import fs from 'node:fs';
import path from 'node:path';
import { serve, launch } from './render.mjs';

export async function playlog(figure, {
  outDir = 'shots/playlog',
  width = 1280,
  height = 800,
} = {}) {
  const dir = path.resolve(outDir);
  fs.mkdirSync(dir, { recursive: true });
  const slug = figure.replace(/^examples\//, '').replaceAll('/', '-');
  const txtPath = path.join(dir, `${slug}.txt`);
  const jpgPath = path.join(dir, `${slug}-4up.jpg`);

  const { server, base } = serve();
  const browser = await launch();

  try {
    const page = await browser.newPage();
    try {
      await page.setViewport({ width, height, deviceScaleFactor: 1 });
      await page.evaluateOnNewDocument(() => {
        const t0 = performance.now();
        window.__playlogEvents = [];
        const log = (kind, detail) => {
          window.__playlogEvents.push({
            ms: Math.round(performance.now() - t0),
            kind,
            detail: String(detail || '').slice(0, 140),
          });
        };
        const origPlay = HTMLMediaElement.prototype.play;
        HTMLMediaElement.prototype.play = function (...a) {
          log('media.play', this.currentSrc || this.src || 'media');
          return origPlay.apply(this, a);
        };
        if (typeof AudioBufferSourceNode !== 'undefined') {
          const origStart = AudioBufferSourceNode.prototype.start;
          AudioBufferSourceNode.prototype.start = function (...a) {
            log('webaudio.start', `when=${a[0] ?? 0}`);
            return origStart.apply(this, a);
          };
        }
        window.addEventListener('DOMContentLoaded', () => {
          const target = document.getElementById('sheet') || document.getElementById('readout') || document.body;
          if (!target || typeof MutationObserver === 'undefined') return;
          let last = '';
          const obs = new MutationObserver(() => {
            const readout = document.getElementById('readout')?.textContent?.trim()
              || document.querySelector('#sheet h1, #sheet h2, .caption, [aria-live]')?.textContent?.trim()
              || '';
            if (readout && readout !== last) {
              last = readout;
              log('caption.change', readout);
            }
          });
          obs.observe(target, { childList: true, subtree: true, characterData: true });
        });
      });

      await page.goto(`${base}/${figure}/?render`, { waitUntil: 'networkidle0' });
      await page.waitForFunction('window.seek', { timeout: 30000 });
      const duration = await page.evaluate(() => window.DURATION || 4);
      const fracs = [0.05, 0.35, 0.65, 0.92];
      const shots = [];
      for (const f of fracs) {
        const t = +(duration * f).toFixed(3);
        await page.evaluate(tt => window.seek(tt), t);
        const buf = await page.screenshot({ type: 'jpeg', quality: 84 });
        shots.push({ t, b64: Buffer.from(buf).toString('base64') });
      }
      const events = await page.evaluate(() => window.__playlogEvents || []);
      const lines = [
        `# playlog: ${figure} (duration=${duration.toFixed(2)}s, events=${events.length})`,
        ...events.map(e => `${String(e.ms).padStart(6, ' ')}ms\t${e.kind}\t${e.detail}`),
      ];
      fs.writeFileSync(txtPath, lines.join('\n') + '\n');

      const comp = await browser.newPage();
      try {
        const jpgB64 = await comp.evaluate(async ({ shots, w, h }) => {
          const imgs = await Promise.all(shots.map(s => new Promise((res, rej) => {
            const img = new Image();
            img.onload = () => res({ t: s.t, img });
            img.onerror = rej;
            img.src = `data:image/jpeg;base64,${s.b64}`;
          })));
          const tw = Math.round(w / 2), th = Math.round(h / 2);
          const canvas = document.createElement('canvas');
          canvas.width = tw * 2;
          canvas.height = th * 2;
          const ctx = canvas.getContext('2d');
          imgs.forEach(({ t, img }, idx) => {
            const gx = (idx % 2) * tw;
            const gy = Math.floor(idx / 2) * th;
            ctx.drawImage(img, gx, gy, tw, th);
            ctx.fillStyle = 'rgba(24,22,18,0.8)';
            ctx.fillRect(gx + 8, gy + 8, 86, 22);
            ctx.fillStyle = '#F7F4EC';
            ctx.font = '12px ui-monospace, monospace';
            ctx.fillText(`t=${t.toFixed(2)}s`, gx + 14, gy + 23);
          });
          return canvas.toDataURL('image/jpeg', 0.85).split(',')[1];
        }, { shots, w: width, h: height });
        fs.writeFileSync(jpgPath, Buffer.from(jpgB64, 'base64'));
      } finally {
        await comp.close();
      }
      console.log(`playlog ${figure}: ${events.length} events -> ${txtPath} + ${jpgPath}`);
      return 0;
    } finally {
      await page.close();
    }
  } finally {
    await browser.close();
    server.close();
  }
}
