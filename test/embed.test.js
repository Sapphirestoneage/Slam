// A tool page inside another website: which links stay, and that the block for the website names pages that exist.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { linkGoes, isEmbed } from '../js/site/embed.js';
import { TOOLS } from '../js/viz/tools.js';

const block = readFileSync('tools/ghl/tools-page.html', 'utf8');

test('only ?embed=1 turns it on', () => {
  assert.equal(isEmbed('?embed=1'), true);
  assert.equal(isEmbed('?from=share&embed=1'), true);
  assert.equal(isEmbed(''), false);
  assert.equal(isEmbed('?embed=0'), false);
});

test('Next stays in the frame, every other link opens a tab', () => {
  assert.equal(linkGoes({ id: 'nexttool' }), 'here');
  assert.equal(linkGoes({ id: 'savethis' }), 'tab');
  assert.equal(linkGoes({ id: '' }), 'tab');
});

test('the website block shows every chart tool, once, by its own name', () => {
  const tiles = [...block.matchAll(/data-p="([a-z0-9-]+)"[\s\S]*?<b>(.*?)<\/b>/g)].map(m => [m[1], m[2]]);
  assert.deepEqual(tiles.sort(), TOOLS.map(t => [t.id, t.name]).sort());
  for (const [p] of tiles) assert.ok(existsSync(`charts/${p}.html`), p);
});
