// Runs every test file. The last line says how many checks were right.
import { readdirSync } from 'node:fs';
import { results, root } from './lib.mjs';
import { join } from 'node:path';

const files = readdirSync(join(root, 'test')).filter((f) => f.endsWith('.test.mjs')).sort();
for (const f of files) {
  const before = results.right + results.wrong;
  try { await (await import('./' + f)).default(); } catch (e) { results.wrong++; console.log('  WRONG: ' + f + ' stopped: ' + e.stack); }
  console.log(f + ': ' + (results.right + results.wrong - before) + ' checks');
}
console.log(results.right + ' of ' + (results.right + results.wrong) + ' checks right' + (results.wrong ? ', ' + results.wrong + ' WRONG' : ''));
process.exitCode = results.wrong ? 1 : 0;
