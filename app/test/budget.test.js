// SPDX-License-Identifier: AGPL-3.0-only
// Keeps the app small, clean and easy to read. The app's own code (scripts, page, styles) stays under 43,600 lines;
// no script passes 400 lines; no line of a script passes 140 characters; README.md names every script; no em dashes;
// no red. Tests and data files (JSON) do not count toward the size, and data files may not hold code.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, extname } from 'node:path';

const ROOT = new URL('..', import.meta.url).pathname;
// Raised from 30,000 on Dec 26 2026 (SLAM-PROOF-1): My paycheck, Tax view, Bring your documents and Random markets
// came in, with the fixes from the screen tests. Raised again to 32,500 the same day (INTAKE-1): the five numbers
// beside the questions and the graph at the end of each part. Both asked of Eli in QUESTIONS.md.
// 32,700 once INTAKE-1 and the picture reader's safety marks (SLAM-PHOTO-1) were in the same tree. Question 783.
// 33,500 on Dec 26 2026 for SLAM-NIGHT-1 (Eli: "raise the limit"): blank balances, 2027 tax numbers, wording.
// 36,000 the same day: Eli raised it and asked for a trim too (branch organize-1).
// 37,500 on Dec 27 2026 for the rest of the app backlog (SLAM-APP-ALL-1). Asked of Eli, who said yes.
// 36,500 the same day on vision-1, for SLAM-VISION-1 merged with SLAM-NIGHT-1 (Eli: yes, raise the limit).
// 40,000 on Dec 27 2026: vision-1 and beta joined so everything can go live (Eli). Neither limit above held both.
// 41,500 the same day, on the joined app: beta's fixes after its re-test (months without pay and a month that is short
// come first on every screen, the map, Steps, the three states and Learning to spend included), and room for the three
// rows still to come (Eli: every row built). 40,200 lines were in it that day.
// 42,600 on Dec 27 2026: the client cycle joined it (dollar tags, money found, stages, sessions, the wrap-up). It added
// about 1,100 lines, so the room kept above for the rows still to come stays what it was.
// 43,100 on Dec 27 2026, the last join before the launch: the last road steps, goal prices, what matters to you and the client
// cycle with beta. The real total, 43,044 lines, rounded up to the next hundred.
// 43,200 the same day: income sorted by how it is taxed (moneyin.js), found by the last tester.
// 43,500 on Dec 27 2026, the three passes (Eli: a mode to turn on and off, a different path through the same questions).
const BUDGET = 43_600,
  PER_FILE = 400,
  PER_LINE = 140;
const walk = dir =>
  readdirSync(dir).flatMap(f => (statSync(join(dir, f)).isDirectory() ? walk(join(dir, f)) : [join(dir, f)]));
const files = walk(ROOT);
const code = files.filter(f => ['.js', '.html', '.css'].includes(extname(f)));
const own = code.filter(f => !f.includes('/test/')); // the app itself, without its tests
const scripts = own.filter(f => extname(f) === '.js');
const lines = f => readFileSync(f, 'utf8').split('\n').length;

test(`the app is under ${BUDGET.toLocaleString()} lines`, () => {
  const total = own.reduce((s, f) => s + lines(f), 0);
  console.log(`app lines: ${total} of ${BUDGET}`);
  assert.ok(total <= BUDGET, `${total} lines. Make something smaller before adding.`);
});

test(`no script is over ${PER_FILE} lines`, () => {
  const big = scripts.filter(f => lines(f) > PER_FILE).map(f => `${f.replace(ROOT, '')}: ${lines(f)}`);
  assert.deepEqual(big, []);
});

// The shared core (js/math/shared) is a copy of files of js/math, made by tools/app_engine.mjs and kept as it is
// there, long lines and all: app/test/engine.test.js checks the copies instead.
test(`no line of a script is over ${PER_LINE} characters (run the formatter: see README.md)`, () => {
  const long = scripts
    .filter(f => !f.includes('/math/shared/'))
    .flatMap(f =>
      readFileSync(f, 'utf8')
        .split('\n')
        .map((l, i) => (l.length > PER_LINE ? `${f.replace(ROOT, '')}:${i + 1} (${l.length})` : null))
        .filter(Boolean)
    );
  assert.deepEqual(long, []);
});

test('README.md names every script, so the map of the app stays true', () => {
  const readme = readFileSync(join(ROOT, 'README.md'), 'utf8');
  const missing = scripts.map(f => f.replace(ROOT, '')).filter(f => !readme.includes('`' + f + '`'));
  assert.deepEqual(missing, []);
});

test('no em dashes and no red anywhere in the app', () => {
  for (const f of files) {
    const s = readFileSync(f, 'utf8');
    if (f.endsWith('budget.test.js')) continue;
    assert.ok(!s.includes(String.fromCharCode(8212)), `em dash in ${f}`);
    assert.ok(!/#f00\b|#ff0000|\bred\b/i.test(s.replace(/reduce|credit|predict|bred/gi, '')), `red in ${f}`);
  }
});

// SPARKS is a name, not an acronym (Eli, Dec 12 2026): no file spells its letters out or says what they stand for.
test('SPARKS is a name: nothing in the app expands its letters', () => {
  for (const f of files) {
    if (f.endsWith('budget.test.js')) continue;
    const s = readFileSync(f, 'utf8');
    assert.ok(
      !/S\.\s?P\.\s?A\.\s?R\.\s?K\.\s?S|SPARKS (stands for|means|is short for)|SPARKS \(/i.test(s),
      `SPARKS spelled out in ${f}`
    );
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
  const links = code
    .filter(f => !f.includes('/test/'))
    .flatMap(f => [
      ...readFileSync(f, 'utf8').matchAll(
        /(?:from\s*['"]|src="|href="|fetch\(['"])(\.{0,2}\/?[\w/.-]+\.(?:json|css|js))(\?v=\w+)?/g
      ),
    ])
    .filter(m => !/vendor|game\/|version\.json/.test(m[1])); // version.json is read fresh on purpose
  const stamps = new Set(links.map(m => m[2] || 'none'));
  assert.equal(stamps.size, 1, `mixed stamps: ${[...stamps].join(', ')}`);
  assert.ok(!stamps.has('none'), 'a link has no version stamp');
});
