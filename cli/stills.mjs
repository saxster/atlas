// stills(out, figures): one still from the middle of every page's dwell (or step), at desktop (1440×900) and phone
// (390×844) sizes, drawn by seek(t) so they are the same every run. figures: folders relative to the current one.
// Prints a line per figure and size; returns how many had console errors.
import fs from 'node:fs';
import path from 'node:path';
import { serve, launch, open } from './render.mjs';

export async function stills(outArg, list, { cuts = false } = {}) {
  const out = path.resolve(outArg || 'shots/stills');
  const { server, base } = serve(), browser = await launch();
  let bad = 0;
  try {
    for (const c of list) for (const [w, h, tag] of [[1440, 900, 'desk'], [390, 844, 'phone']]) {
      const R = await open(browser, base, c, w, h);
      try {
        const dir = path.join(out, c.replace(/^examples\//, '').replaceAll('/', '-')); fs.mkdirSync(dir, { recursive: true });
        let count = 0;
        for (let i = 0; i < R.pages; i++) {
          const pTag = `p${String(i).padStart(2, '0')}`;
          if (cuts) {
            const s0 = R.start(i);
            const e0 = R.end(i);
            const eps = Math.min(0.05, Math.max(0.005, (e0 - s0) * 0.1));
            await R.shot(path.join(dir, `${tag}-${pTag}-start.png`), s0 + eps);
            await R.shot(path.join(dir, `${tag}-${pTag}-mid.png`), R.mid(i));
            await R.shot(path.join(dir, `${tag}-${pTag}-end.png`), Math.max(s0, e0 - eps));
            count += 3;
          } else {
            await R.shot(path.join(dir, `${tag}-${pTag}.png`), R.mid(i));
            count += 1;
          }
        }
        if (R.errors.length) bad++;
        console.log(c.padEnd(24), tag.padEnd(6), count, 'stills', R.errors.length ? 'ERRORS ' + [...new Set(R.errors)].join(' | ') : 'no errors');
      } finally {
        await R.page.close().catch(() => {});
      }
    }
  } finally {
    await browser.close().catch(() => {});
    server.close();
  }
  return bad;
}
