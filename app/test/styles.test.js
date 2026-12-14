// The style sheets stay one system: colors live in tokens.css, every rule has something to style, and the four
// files load in the order that lets a later one adjust an earlier one.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const APP = fileURLToPath(new URL('..', import.meta.url));
const SHEETS = ['tokens.css', 'base.css', 'screens.css', 'shell.css'];
const read = f => readFileSync(join(APP, f), 'utf8');
const walk = d => readdirSync(d).flatMap(f => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));
const bare = css => css.replace(/\/\*[\s\S]*?\*\//g, '');

test('the page loads the four style sheets, in order', () => {
  const linked = [...read('index.html').matchAll(/<link rel="stylesheet" href="(\w+\.css)/g)].map(m => m[1]);
  assert.deepEqual(linked, SHEETS);
  assert.deepEqual(
    readdirSync(APP)
      .filter(f => f.endsWith('.css'))
      .sort(),
    [...SHEETS].sort(),
    'a style sheet the page does not load'
  );
});

test('a color is written once, in tokens.css (paper keeps its own plain colors)', () => {
  for (const f of SHEETS.slice(1)) {
    const screen = bare(read(f)).split('@media print')[0];
    const found = screen.match(/#[0-9a-fA-F]{3,8}\b/g) ?? [];
    assert.deepEqual(found, [], `${f}: use a token from tokens.css, not ${found.join(', ')}`);
  }
});

test('every token is used, and every token used exists', () => {
  const made = new Set([...read('tokens.css').matchAll(/^\s*(--[\w-]+):/gm)].map(m => m[1]));
  const rest = SHEETS.slice(1).map(read).join('\n');
  const used = new Set([...rest.matchAll(/var\((--[\w-]+)/g)].map(m => m[1]));
  // Set from code, not from tokens.css: the width of a bar or a share (style="--w: 40%").
  const fromCode = new Set([...rest.matchAll(/var\((--[\w-]+),/g)].map(m => m[1]));
  assert.deepEqual(
    [...used].filter(t => !made.has(t) && !fromCode.has(t)),
    [],
    'a token that tokens.css does not have'
  );
  assert.deepEqual(
    [...made].filter(t => !used.has(t)),
    [],
    'a token nothing uses'
  );
});

test('every class in the style sheets is one the code can put on an element', () => {
  // Each file is read on its own, so a string the simple pattern misreads (a template inside a template) in one file
  // cannot throw off the files after it.
  const code = [
    ...walk(join(APP, 'js'))
      .filter(f => f.endsWith('.js'))
      .map(f => readFileSync(f, 'utf8')),
    read('index.html'),
  ];
  const words = new Set(
    code.flatMap(c =>
      (c.match(/'(?:[^'\\\n]|\\.)*'|`(?:[^`\\]|\\.)*`|"(?:[^"\\\n]|\\.)*"/g) ?? []).flatMap(
        s => s.match(/[A-Za-z_][\w-]*/g) ?? []
      )
    )
  );
  const dead = new Set();
  for (const f of SHEETS.slice(1))
    for (const m of bare(read(f)).matchAll(/([^{}]+)\{/g))
      if (!m[1].trim().startsWith('@'))
        for (const c of m[1].matchAll(/\.([A-Za-z_][\w-]*)/g)) if (!words.has(c[1])) dead.add(`${f}: .${c[1]}`);
  assert.deepEqual([...dead], [], 'a rule for a class that no code names: delete the rule');
});
