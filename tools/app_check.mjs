#!/usr/bin/env node
// SPDX-License-Identifier: AGPL-3.0-only
// The type check of the SLAM app's math, across files: npm run check:app.
// The app's imports end in a version stamp (./ref.js?v=1a2b3c4d), which the checker cannot follow to a file. This
// tool copies app/js to a temporary folder with the stamps taken off, and runs the TypeScript checker on the copy
// (it only reads: the app has no build step and ships the files as they are). It checks what app/jsconfig.json
// names: the math, the store and the flow. A key of the plan that is not in app/js/types.js is an error.
import { cpSync, mkdtempSync, readFileSync, writeFileSync, readdirSync, statSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const dir = mkdtempSync(join(tmpdir(), 'slam-check-'));
const walk = d => readdirSync(d).flatMap(f => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));
let code = 1;
try {
  cpSync(join(root, 'app', 'js'), join(dir, 'js'), { recursive: true });
  for (const f of walk(join(dir, 'js')).filter(x => x.endsWith('.js')))
    writeFileSync(f, readFileSync(f, 'utf8').replace(/(\.js)\?v=\w+(['"])/g, '$1$2'));
  const config = JSON.parse(readFileSync(join(root, 'app', 'jsconfig.json'), 'utf8'));
  // The copy has no stamps, so the stand-in for stamped imports is left out and every import is followed.
  config.include = config.include.filter(x => !x.endsWith('stamped.d.ts'));
  writeFileSync(join(dir, 'jsconfig.json'), JSON.stringify(config));
  const tsc = join(root, 'node_modules', 'typescript', 'bin', 'tsc');
  const r = spawnSync(process.execPath, [tsc, '-p', 'jsconfig.json'], { cwd: dir, encoding: 'utf8' });
  const out = (r.stdout + r.stderr).replace(/^js\//gm, 'app/js/').trim();
  console.log(out || 'The SLAM app: types are consistent (math, store, flow).');
  code = r.status ?? 1;
} finally {
  rmSync(dir, { recursive: true, force: true });
}
process.exit(code);
