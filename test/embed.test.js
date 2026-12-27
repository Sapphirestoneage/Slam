// A tool page inside another website: which links stay, and that the block for the website names pages that exist.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { linkGoes, isEmbed } from '../js/site/embed.js';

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

test('every tool on the website block is a page with the embed code', () => {
  const pages = [...block.matchAll(/data-p="([a-z0-9-]+)"/g)].map(m => m[1]);
  assert.ok(pages.length >= 12);
  assert.equal(new Set(pages).size, pages.length);
  for (const p of pages) {
    assert.ok(existsSync(`${p}.html`), p);
    assert.match(readFileSync(`${p}.html`, 'utf8'), /js\/site\/chrome\.js/, p);
  }
});
