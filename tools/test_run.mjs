// SPDX-License-Identifier: AGPL-3.0-only
// Runs the tests, several files at a time (one for each processor core).
//   npm test             every test: the same set as a plain "node --test"
//   npm run test:quick   every test except the slow spreadsheet round trips named in test/slow.json. For the work
//                        loop: about a minute. The full run is still the rule before a commit (CLAUDE.md), and
//                        GitHub runs it on every push.
// Extra words go to node as they are: npm test -- --test-name-pattern="Lean FI"
import { readdirSync, readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { availableParallelism } from 'node:os';

const root = new URL('..', import.meta.url);
const quick = process.argv.includes('--quick');
const extra = process.argv.slice(2).filter(a => a !== '--quick');
// The test files: every .js in test/ (a helper there has no tests and costs nothing), and app/test/*.test.js.
const all = [
  ...readdirSync(new URL('test/', root)).filter(f => f.endsWith('.js')).map(f => `test/${f}`),
  ...readdirSync(new URL('app/test/', root)).filter(f => f.endsWith('.test.js')).map(f => `app/test/${f}`),
];
const slow = quick ? Object.keys(JSON.parse(readFileSync(new URL('test/slow.json', root), 'utf8')).files) : [];
const files = all.filter(f => !slow.includes(f));
const jobs = Math.max(1, +process.env.SLAM_TEST_JOBS || availableParallelism());
if (quick) console.log(`Quick run: ${files.length} of ${all.length} test files (test/slow.json names the ${slow.length} left out).`);
const r = spawnSync(process.execPath, ['--test', `--test-concurrency=${jobs}`, ...extra, ...files], { cwd: root, stdio: 'inherit' });
process.exit(r.status ?? 1);
