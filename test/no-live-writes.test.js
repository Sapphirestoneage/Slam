// No test and no walk writes to the live database.
// The pages hold the public key of the database (it is meant to be public), so anything that runs a page or a game
// script where the network is open can add rows as a visitor. Until 12 December 2026 one game test did: 219 of the
// 221 rows in the table of reports were the same line, written by each test run. These checks keep that closed.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const read = f => readFileSync(join(ROOT, f), 'utf8');

test('every browser walk opens its browser through the guard, or stops other hosts itself', () => {
  const tools = ['tools/e2e', 'tools/game_walk', 'tools'].flatMap(d => readdirSync(join(ROOT, d)).filter(f => /\.(cjs|mjs)$/.test(f)).map(f => `${d}/${f}`));
  const open = [];
  for (const f of tools) {
    const text = read(f);
    if (!/chromium\.launch\(|\.launch\(chromium/.test(text)) continue;
    const guarded = /local\.cjs['"]\)\.launch\(chromium|local\.launch\(chromium/.test(text);
    const own = /\.route\(\s*["']\*\*\/\*["']/.test(text) && /\.abort\(\)/.test(text);
    if (!guarded && !own && f !== 'tools/e2e/local.cjs') open.push(f);
  }
  assert.deepEqual(open, [], 'open the browser with require("./local.cjs").launch(chromium)');
});

test('the game tests have no network, and a report is sent only on the website', () => {
  const harness = read('game/tests/harness.cjs');
  assert.match(harness, /global\.fetch = async u => \{[\s\S]*?throw new Error\("no network in tests/);
  // The two senders of the game ask the same question first: is this the website, with the account code running?
  assert.match(read('game/features/fbreport.js'), /fetch: typeof fetch === "function" && typeof SUPA !== "undefined" && SUPA\.on \?/);
  assert.match(read('game/core/firstnum.js'), /typeof SUPA === "undefined" \|\| !SUPA\.on\) return "wait"/);
});
