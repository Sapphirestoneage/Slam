// SPDX-License-Identifier: AGPL-3.0-only
// The old address /coaching/ opens the one page about coaching, work.html (Eli, Dec 18 2026: "Rebuild coaching/ as
// Work with Eli", and no price on the site). Until Dec 27 2026 it was a draft of its own, full of placeholders.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const at = f => new URL(`../${f}`, import.meta.url), read = f => readFileSync(at(f), 'utf8');

test('/coaching/ opens Work with Eli, with a button for a browser that does not follow by itself', () => {
  const page = read('coaching/index.html');
  assert.ok(existsSync(at('work.html')));
  assert.match(page, /<meta http-equiv="refresh" content="0; url=\.\.\/work\.html">/);
  assert.match(page, /<a [^>]*href="\.\.\/work\.html">Open Work with Eli<\/a>/);
  assert.match(page, /<meta name="robots" content="noindex">/, 'search engines keep the one page, not two');
  assert.doesNotMatch(page, /placeholder|draft/i);
});

test('no price is written in the offer file (Eli, Dec 18 2026); test/coaching.test.js holds the same for work.html', () => {
  assert.match(read('game/data/offer.js'), /\bfee: null\b/);
});
