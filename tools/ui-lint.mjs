// node tools/ui-lint.mjs [path …] [--json] [--strict]
import { ROOT } from './chapters.mjs';
import { uiLintCli } from '../cli/ui-lint.mjs';

const args = process.argv.slice(2);
const json = args.includes('--json');
const strict = args.includes('--strict');
const paths = args.filter(a => !a.startsWith('--'));
process.exit(uiLintCli(paths, { root: ROOT, json, strict }));
