// node tools/gridlines.mjs [target …] [--pins out.json] [--tol 3] [--strict] [--json]
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, key } from './chapters.mjs';
import { gridlines } from '../cli/gridlines.mjs';

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i < 0 ? d : args.splice(i, 2)[1]; };
const flag = k => { const i = args.indexOf(k); return i >= 0 && args.splice(i, 1).length > 0; };

const pinsOut = opt('--pins', null);
const driftTolerance = Number(opt('--tol', '3')) || 3;
const strict = flag('--strict');
const json = flag('--json');
const targets = args.filter(a => !a.startsWith('--'));
const resolved = targets.length
  ? targets.map(t => (t === '.' || t === 'index.html' || t.includes('ink-ui') || fs.existsSync(path.resolve(ROOT, t)) ? t : key(t)))
  : ['index.html', 'examples/ink-ui'];

const pins = pinsOut ? [] : null;
const errCount = await gridlines(resolved, { root: ROOT, pins, driftTolerance, strict, json });
if (pinsOut && pins) {
  fs.mkdirSync(path.dirname(path.resolve(pinsOut)), { recursive: true });
  fs.writeFileSync(path.resolve(pinsOut), JSON.stringify(pins, null, 2) + '\n');
  console.log(`wrote ${pins.length} gridlines pins -> ${pinsOut}`);
}
process.exit(errCount > 0 ? 1 : 0);
