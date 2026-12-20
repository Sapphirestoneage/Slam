// SPDX-License-Identifier: AGPL-3.0-only
// The tools page (SLAM-TOOLS-1, Part A): the search box, six cards under Most used, then every public tool by
// category, each card one link with the question, one short line and its category. And the math that picks the six.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { toolCards, quizCards } from '../tools/site_pages.mjs';
import { mostUsed } from '../js/math/mostused.js';
import { RULES } from '../js/registry/assumptions.js';
import { showMostUsed } from '../js/site/tools.js';

const read = f => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'), json = f => JSON.parse(read(f));
const T = json('data/site/tools.json'), FIXED = T.mostUsed.fixed, cards = toolCards(), IDS = cards.map(c => c.id);

test('the page: search on top, Most used, then the seven categories in order, every card a link with a line and a tag', () => {
  const page = read('library.html'), main = /<main[\s\S]*<\/main>/.exec(page)[0];
  assert.ok(main.indexOf('role="search"') < main.indexOf('>Most used<') && main.indexOf('>Most used<') < main.indexOf('data-cats'));
  assert.deepEqual([...main.matchAll(/<h2 id="[^"]+">([^<]+)<\/h2>/g)].map(m => m[1].replace(/&amp;/g, '&')), ['Most used', 'Debt and credit', 'Spending', 'Home', 'Your future', 'Safety net', 'Work and pay', 'Together']);
  const most = /<ul class="si-tools si-most"[^>]*>([\s\S]*?)<\/ul>/.exec(main)[1];
  assert.deepEqual([...most.matchAll(/<b>([^<]+)<\/b>/g)].map(m => m[1]), ['Am I on track to retire?', 'Can I afford this apartment?', 'How fast can I get out of credit card debt?', 'How big should my emergency fund be?', 'Should I pay off debt or invest?', 'Where does my money actually go?'], 'the fixed list, in the order of the prompt');
  const together = /<h2 id="cat-together">[\s\S]*?<ul class="si-tools">([\s\S]*?)<\/ul>/.exec(main)[1];
  assert.deepEqual([...together.matchAll(/href="([^"]+)"/g)].map(m => m[1]), ['combine-money.html', 'split-the-rent.html', 'money-twins.html']);
  const all = [...main.matchAll(/<a class="si-tool" href="([^"]+)"(?: data-card="([^"]+)")?><b>([^<]+)<\/b><span>([^<]+)<\/span><small>([^<]+)<\/small><\/a>/g)];
  const unseen = /<ul hidden data-quizcards>([\s\S]*?)<\/ul>/.exec(main)[1], quizIds = [...unseen.matchAll(/data-card="([^"]+)"/g)].map(m => m[1]);
  assert.deepEqual(quizIds.sort(), quizCards().map(c => c.id).filter(id => !IDS.includes(id)).sort(), 'every public quiz is in the page\'s data, unseen, so it can rank in Most used (SLAM-NAV-1)');
  assert.equal(all.length, cards.length + 6 + quizIds.length, 'every card has a title, one line and a tag, and the whole card is the link');
  assert.equal((main.match(/class="si-tool"/g) || []).length, all.length);
  for (const t of T.tools.filter(x => !['Quick games', 'Checkups'].includes(x.group))) assert.ok(IDS.includes(t.id), `${t.id} has a card`);
  for (const t of T.tools.filter(x => ['Quick games', 'Checkups'].includes(x.group))) assert.ok(!IDS.includes(t.id), `${t.id} stays on the Quizzes page`);
  assert.equal(new Set(IDS).size, IDS.length, 'one card a tool');
  for (const c of cards) { assert.ok(c.line.length <= 80, `${c.id}: a short line`); assert.doesNotMatch(c.line + c.title, /\u2014|\u2013/); }
  assert.match(page, /<script type="module" src="js\/site\/tools\.js">/); assert.doesNotMatch(page, / on[a-z]+="/);
  assert.match(main, new RegExp(`data-fixed="${FIXED.join(',')}" data-days="${RULES.mostUsedDays}"`));
});

test('the home page: six questions, then a button to the tools page with no count in its words', () => {
  const main = /<main[\s\S]*<\/main>/.exec(read('index.html'))[0];
  assert.match(main, /<a class="si-btn wide" id="all" href="library\.html">See all questions<\/a>/);
  assert.doesNotMatch(main, /<details class="si-fold si-all"/, 'the fold is gone');
  assert.doesNotMatch(read('index.html') + read('data/site/home.json'), /\b20 (money )?questions\b/, 'no hard-coded count');
});

test('Most used: the fixed list until there are enough opens, then the most opened', () => {
  const opt = { fixed: FIXED, ids: IDS };
  assert.equal(RULES.mostUsedMinOpens, 20); assert.equal(RULES.mostUsedDays, 30);
  assert.deepEqual(mostUsed(null, opt), { from: 'fixed', total: 0, ids: FIXED });
  assert.deepEqual(mostUsed([{ item: 'fire', opens: 19 }], opt), { from: 'fixed', total: 19, ids: FIXED }, '19 opens: not yet');
  const M = mostUsed([{ item: 'fire', opens: 12 }, { item: 'wage', opens: 8 }], opt);
  assert.equal(M.from, 'counts'); assert.equal(M.total, 20);
  assert.deepEqual(M.ids, ['fire', 'wage', 'retire', 'rent', 'payoff', 'efund'], 'two tools were opened: the other four places come from the fixed list');
  const many = mostUsed([['rent', 5], ['fire', 9], ['roth', 9], ['wage', 7], ['match', 6], ['efund', 5], ['car', 4], ['growth', 1]].map(([item, opens]) => ({ item, opens })), opt);
  assert.deepEqual(many.ids, ['fire', 'roth', 'wage', 'match', 'rent', 'efund'], 'most opened first; a tie keeps the order of the fixed list, then of the page');
  assert.deepEqual(mostUsed([{ item: 'zombie', opens: 500 }, { item: 'made up', opens: 500 }, { item: 'rent', opens: -3 }, { item: 'fire', opens: 'x' }, null], opt), { from: 'fixed', total: 0, ids: FIXED }, 'a code with no card on the page, and a count that is not a count, are left out');
  assert.equal(mostUsed([{ item: 'rent', opens: 40 }], { ...opt, n: 3 }).ids.length, 3);
});

test('the page script shows what the math returns, and leaves the written list when the database does not answer', async () => {
  const el = (tag, data = {}, kids = []) => ({ tag, dataset: data, children: kids, attrs: {}, append(...k) { this.children.push(...k); }, replaceChildren(...k) { this.children = k; }, removeAttribute(a) { delete this.dataset[a.replace('data-', '')]; }, cloneNode() { return el(tag, { ...data }, []); } });
  const links = IDS.map(id => el('a', { card: id })), list = el('ul', { fixed: FIXED.join(','), days: '30' }, ['written']);
  const doc = { querySelector: s => (s === '[data-most]' ? list : null), querySelectorAll: () => links, createElement: t => el(t) };
  assert.equal((await showMostUsed(doc, { load: async () => { throw new Error('offline'); } })).from, 'fixed'); assert.deepEqual(list.children, ['written']);
  assert.equal((await showMostUsed(doc, { load: async () => [{ item: 'fire', opens: 3 }] })).from, 'fixed'); assert.deepEqual(list.children, ['written']);
  const M = await showMostUsed(doc, { load: async () => [{ item: 'fire', opens: 30 }, { item: 'roth', opens: 2 }] });
  assert.deepEqual(M.ids.slice(0, 2), ['fire', 'roth']); assert.equal(list.children.length, 6); assert.equal(list.children[0].children[0].dataset.card, undefined, 'a copy of the card, without its mark');
  assert.equal(await showMostUsed({ querySelector: () => null }), null, 'a page with no Most used list');
  const js = read('js/site/tools.js'); assert.match(js, /rpc\/tool_counts/); assert.doesNotMatch(js, /anonymous_id|user_id/);
});
