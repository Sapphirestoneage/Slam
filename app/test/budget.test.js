// SPDX-License-Identifier: AGPL-3.0-only
// Keeps the app small and clean. The whole app (code, page, styles, tests) stays under 10,000 lines; no file passes
// 300; no em dashes; no red. Data files (JSON) do not count, and they may not hold code.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, extname } from 'node:path';

const ROOT = new URL('..', import.meta.url).pathname;
const BUDGET = 10_000, PER_FILE = 300;
const walk = dir => readdirSync(dir).flatMap(f => (statSync(join(dir, f)).isDirectory() ? walk(join(dir, f)) : [join(dir, f)]));
const files = walk(ROOT);
const code = files.filter(f => ['.js', '.html', '.css'].includes(extname(f)));
const lines = f => readFileSync(f, 'utf8').split('\n').length;

test(`the app is under ${BUDGET.toLocaleString()} lines`, () => {
  const total = code.reduce((s, f) => s + lines(f), 0);
  console.log(`app lines: ${total} of ${BUDGET}`);
  assert.ok(total <= BUDGET, `${total} lines. Make something smaller before adding.`);
});

test(`no file is over ${PER_FILE} lines`, () => {
  const big = code.filter(f => lines(f) > PER_FILE).map(f => `${f.replace(ROOT, '')}: ${lines(f)}`);
  assert.deepEqual(big, []);
});

test('no em dashes and no red anywhere in the app', () => {
  for (const f of files) {
    const s = readFileSync(f, 'utf8');
    if (f.endsWith('budget.test.js')) continue;
    assert.ok(!s.includes(String.fromCharCode(8212)), `em dash in ${f}`);
    assert.ok(!/#f00\b|#ff0000|\bred\b/i.test(s.replace(/reduce|credit|predict|bred/gi, '')), `red in ${f}`);
  }
});

test('data files hold data, not code', () => {
  for (const f of files.filter(x => extname(x) === '.json')) {
    const s = readFileSync(f, 'utf8');
    JSON.parse(s);
    assert.ok(!/=>|function\s*\(/.test(s), `code in ${f}`);
  }
});

test('every app link carries the same version stamp (run node tools/app_stamp.cjs)', () => {
  const links = code.filter(f => !f.includes('/test/')).flatMap(f => [...readFileSync(f, 'utf8').matchAll(/(?:from\s*['"]|src="|href="|fetch\(['"])(\.{0,2}\/?[\w/.-]+\.(?:json|css|js))(\?v=\w+)?/g)])
    .filter(m => !/vendor|game\/|version\.json/.test(m[1])); // version.json is read fresh on purpose
  const stamps = new Set(links.map(m => m[2] || 'none'));
  assert.equal(stamps.size, 1, `mixed stamps: ${[...stamps].join(', ')}`);
  assert.ok(!stamps.has('none'), 'a link has no version stamp');
});
