// Every page carries a content security policy, and it is current (an inline script that changed has its new hash).
// What the policy is and why: tools/csp.mjs. That nothing a page needs is refused: node tools/e2e/csp.cjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { pages, withLine } from '../tools/csp.mjs';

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
    assert.doesNotMatch(scripts, /unsafe-inline|unsafe-eval|\*|data:|blob:|http:/, `${f}: script-src is too wide`);
    assert.match(line, /default-src 'none'/);
    assert.match(line, /base-uri 'none'/);
    assert.match(line, /object-src 'none'/);
  }
});
