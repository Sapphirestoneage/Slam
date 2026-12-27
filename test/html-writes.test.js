// Words that a person typed must reach a page as words, never as HTML that the browser would run.
// The SLAM app builds every screen from elements (ui.js h()), so it has no place where text is read as HTML.
// The game builds screens as HTML text, so each value passes through esc(); `npm run taint` walks the game with a
// marker on every saved text and lists any that turn into a real element. These checks are the cheap part that
// runs every time: the patterns that would make such a slip dangerous stay out of the code.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const walk = d => readdirSync(d).flatMap(f => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));
const code = dir => walk(join(ROOT, dir)).filter(f => /\.(js|html)$/.test(f) && !/[\\/](tests|vendor|unused|node_modules|test)[\\/]/.test(f));
const hits = (files, re) => files.flatMap(f => readFileSync(f, 'utf8').split('\n').flatMap((l, i) => (re.test(l) ? [`${relative(ROOT, f)}:${i + 1}`] : [])));

test('the SLAM app never reads text as HTML', () => {
  assert.deepEqual(hits(code('app/js'), /\.innerHTML\b|insertAdjacentHTML|\.outerHTML\s*=|document\.write/), []);
});

test('no page wires a tap or a load to code written inside the HTML', () => {
  // With none of these, the content security policy can forbid inline code outright (SECURITY.md).
  const files = [...code('game'), ...code('app'), ...code('js'), ...readdirSync(ROOT).filter(f => f.endsWith('.html')).map(f => join(ROOT, f))];
  assert.deepEqual(hits(files, /<[a-z][^>]*\son(click|error|load|input|change|submit|keydown|keyup|mouseover|focus|blur)\s*=/i), []);
  assert.deepEqual(hits(files.filter(f => !f.endsWith('report.js')), /(href|src)\s*=\s*["'`]?\s*javascript:/i), []);
});

test('the game never puts a value inside a single-quoted attribute (esc() covers double quotes)', () => {
  assert.deepEqual(hits(code('game'), /=\s*'\$\{/), []);
});

test('the three writes the taint walk found on 2026-12-12 stay escaped', () => {
  const planner = readFileSync(join(ROOT, 'game/screens/planner.js'), 'utf8');
  assert.match(planner, /esc\(c\.payFreq\.toLowerCase\(\)\)/);
  assert.match(planner, /pp\.jobs\.map\(j => esc\(j\.k\.toLowerCase\(\)\)\)/);
  // Money in and out asks one question at a time since Dec 27 2026: the button holds the answer's place in the list, and
  // the name of an account or a debt is escaped where the list is made.
  const asks = readFileSync(join(ROOT, 'game/features/smallasks.js'), 'utf8');
  assert.match(readFileSync(join(ROOT, 'game/features/oneq.js'), 'utf8'), /data-a="oqset" data-v="\$\{j\}"/);
  assert.equal(asks.match(/o2 = L => L\.map\(x => \[x\[0\], esc\(x\[1\]\)\]\)/g).length, 2);
  assert.match(asks, /return r \? esc\(r\.k\) : "";/);
  assert.match(readFileSync(join(ROOT, 'game/screens/ui-sheets.js'), 'utf8'), /data-v="\$\{esc\(x\)\}"><span>\$\{esc\(x\)\}<\/span>/);
});
