// Re-export the docket from Lean. With --check, fail if the committed view is
// not exactly what the current Lean record projects.

import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const formal = join(root, 'formal');
const target = join(root, 'generated/docket.json');
const env = { ...process.env, PATH: `${join(homedir(), '.elan/bin')}:${process.env.PATH ?? ''}` };

execFileSync('lake', ['build', 'docket'], { cwd: formal, env, stdio: 'inherit' });
const output = execFileSync('lake', ['exe', 'docket'], { cwd: formal, env, encoding: 'utf8' });

if (process.argv.includes('--check')) {
  let current;
  try { current = readFileSync(target, 'utf8'); } catch { current = null; }
  if (current !== output) {
    console.error('generated/docket.json differs from the Lean projection. Run npm run export:docket.');
    process.exit(1);
  }
  console.log('generated docket agrees with the Lean projection');
} else {
  mkdirSync(join(root, 'generated'), { recursive: true });
  writeFileSync(target, output);
  console.log('wrote generated/docket.json');
}
