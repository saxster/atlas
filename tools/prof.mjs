import puppeteer from 'puppeteer-core';
import { CHROME, GL_ARGS } from '../cli/chrome.mjs';
import { key } from './chapters.mjs';
const c = key(process.argv[2]), pg = +(process.argv[3] || 3);
const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: GL_ARGS });
try {
const page = await browser.newPage(); await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 2 });
await page.goto(`http://127.0.0.1:8137/${c}/`, { waitUntil: 'load' }); await page.waitForFunction('window.__atlas');
await page.evaluate(p => scrollTo(0, p * innerHeight), pg); await new Promise(r => setTimeout(r, 1500));
const cdp = await page.createCDPSession(); await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 200 }); await cdp.send('Profiler.start');
await new Promise(r => setTimeout(r, 3000));
const { profile } = await cdp.send('Profiler.stop');
const self = new Map(); const dt = profile.timeDeltas; const byId = new Map(profile.nodes.map(n => [n.id, n]));
profile.samples.forEach((id, i) => { const n = byId.get(id); const k = `${n.callFrame.functionName || '(anon)'} ${n.callFrame.url.split('/').slice(-2).join('/')}:${n.callFrame.lineNumber + 1}`; self.set(k, (self.get(k) || 0) + (dt[i] || 0)); });
[...self].sort((a, b) => b[1] - a[1]).slice(0, 18).forEach(([k, v]) => console.log((v / 1000).toFixed(0).padStart(6), 'ms', k));
} finally {
  await browser.close().catch(() => {});
}
