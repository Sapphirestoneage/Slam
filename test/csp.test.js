// Every page carries a content security policy, and it is current (an inline script that changed has its new hash).
// What the policy is and why: tools/csp.mjs. That nothing a page needs is refused: node tools/e2e/csp.cjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { pages, withLine, sheetLibrary } from '../tools/csp.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));

test('every page has its content security policy, up to date', () => {
  const stale = pages().filter(([f, kind]) => { const html = readFileSync(join(ROOT, f), 'utf8'); return withLine(html, kind) !== html; }).map(p => p[0]);
  assert.deepEqual(stale, [], 'run: node tools/csp.mjs');
  assert.ok(pages().length >= 97);
});

test('no policy allows inline code or code built from text', () => {
  for (const [f] of pages()) {
    const line = readFileSync(join(ROOT, f), 'utf8').match(/<meta http-equiv="Content-Security-Policy" content="([^"]*)"/)[1];
    const scripts = line.match(/script-src ([^;]*)/)[1];
    const name = f.split('\\').join('/');
    // 'wasm-unsafe-eval' is for the one page that reads a picture of a paper (app/js/screens/docs/docs-photo.js): it lets a
    // compiled file from this site run (the reader in vendor/read), and no code built from text. No other page has it.
    assert.equal(scripts.includes("'wasm-unsafe-eval'"), name === 'app/index.html', `${f}: 'wasm-unsafe-eval' in script-src`);
    assert.doesNotMatch(scripts.replace("'wasm-unsafe-eval'", ''), /unsafe-inline|unsafe-eval|\*|data:|http:/, `${f}: script-src is too wide`);
    // blob: is for the one page that opens the game's sealed add-ons (game/account/addon.js: adRun), and no other.
    assert.equal(/blob:/.test(scripts), f.split('\\').join('/') === 'game/index.html', `${f}: blob: in script-src`);
    assert.match(line, /default-src 'none'/);
    assert.match(line, /base-uri 'none'/);
    assert.match(line, /object-src 'none'/);
  }
});

test('code from another site is named by its exact file, and every such file a page can load is named', () => {
  // The script addresses written anywhere in the older app's own code (a loader adds the spreadsheet library on a tap).
  const walk = dir => readdirSync(join(ROOT, dir), { withFileTypes: true }).flatMap(e => (e.isDirectory() ? walk(join(dir, e.name)) : e.name.endsWith('.js') ? [join(dir, e.name)] : []));
  const loaded = new Set(walk('js').flatMap(f => readFileSync(join(ROOT, f), 'utf8').match(/https:\/\/[^'"`\s]+\.js\b/g) ?? []));
  assert.deepEqual([...loaded], [sheetLibrary()], 'a new outside script: name it in tools/csp.mjs, then run node tools/e2e/csp.cjs');
  for (const [f, kind] of pages()) {
    const html = readFileSync(join(ROOT, f), 'utf8');
    const scripts = html.match(/<meta http-equiv="Content-Security-Policy" content="([^"]*)"/)[1].match(/script-src ([^;]*)/)[1].split(' ');
    const outside = scripts.filter(s => s.startsWith('https:'));
    for (const s of outside) assert.match(s, /^https:\/\/[^/]+\/.+\.js$/, `${f}: ${s} names a whole host, not one file`);
    const tags = [...html.matchAll(/<script[^>]*\bsrc="(https:\/\/[^"]+)"/g)].map(m => m[1]);
    // The SLAM app's Export makes and reads a spreadsheet with the same library, so its page names that one file too.
    // So does the one game page that loads the game's Export (game/features/book.js).
    const sheets = kind === 'app' || (kind === 'game' && /<script[^>]*\bsrc="features\/book\.js/.test(html));
    assert.deepEqual(outside.sort(), (kind === 'web' ? [...new Set([...tags, sheetLibrary()])] : sheets ? [sheetLibrary()] : []).sort(), f);
  }
});
