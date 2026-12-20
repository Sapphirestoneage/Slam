// SPDX-License-Identifier: AGPL-3.0-only
// The public site's tools (SLAM-LADDER-1, Runs 3 and 4): the questions file, the one config of every tool, the pages the
// generator writes, the chart sizes, the share link and the funnel rows.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { barsOf, lineOf } from '../js/site/chart.js';
import { packValues, readValues, maskMoney, shareUrl } from '../js/site/share.js';
import { STEPS, cleanRef, refOf, anonId, rowOf, track, flush } from '../js/site/track.js';
import { allPages } from '../tools/site_pages.mjs';
import { KEYS } from '../js/profile.js';

const read = f => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'), json = f => JSON.parse(read(f));
const Q = json('data/site/questions.json').questions, T = json('data/site/tools.json');
const mem = () => { const m = new Map(); return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) }; };

test('the 20 questions: each has its words, a page name of its own and a tool that exists', () => {
  assert.equal(Q.length, 20);
  assert.deepEqual(Q.map(q => q.n), Array.from({ length: 20 }, (_, i) => i + 1));
  assert.equal(new Set(Q.map(q => q.slug)).size, 20);
  for (const q of Q) {
    assert.ok(T.tools.some(t => t.id === q.tool), `question ${q.n}: ${q.tool}`);
    assert.match(q.slug, /^[a-z0-9-]+$/);
    assert.ok(q.title.length <= 70 && q.description.length >= 60 && q.description.length <= 170, `question ${q.n}: a title up to 70 and a description of 60 to 170 characters`);
    assert.doesNotMatch(q.q + q.title + q.description, /\u2014/);
  }
});
test('the one config of every tool: fills, goal, unlocks and next are all there and all real', () => {
  const ids = T.tools.map(t => t.id), GOALS = [null, 'starter', 'match', 'debt', 'fund', 'invest'];
  assert.equal(new Set(ids).size, ids.length);
  for (const t of T.tools) {
    for (const k of ['id', 'tool', 'module', 'page', 'q', 'group', 'fills', 'unlocks', 'next']) assert.ok(k in t, `${t.id}: ${k}`);
    assert.ok('goal' in t && GOALS.includes(t.goal), `${t.id}: goal`);
    assert.ok(ids.includes(t.next) && t.next !== t.id, `${t.id}: next is another tool`);
    assert.ok(T.groups.includes(t.group), `${t.id}: group`);
    for (const f of t.fills) assert.ok(KEYS.includes(f), `${t.id}: fills ${f}`);
    assert.ok(existsSync(new URL(`../js/solo/${t.module}.js`, import.meta.url)), `${t.id}: module`);
  }
});
test('every page of the public site on disk is what the generator writes', () => {
  for (const [file, html] of allPages()) assert.equal(read(file), html, `${file}: run node tools/site_pages.mjs`);
});
test('a question page: its own title and description, the tool it runs, the frame, and a policy', () => {
  for (const q of Q) {
    const t = T.tools.find(x => x.id === q.tool), html = read(t.page);
    assert.ok(html.includes(`data-tool="${t.tool}" data-site="${t.id}" data-question="${q.n}"`), t.page);
    assert.ok(html.includes('data-theme="sapphire"') && html.includes('Content-Security-Policy') && html.includes('data-menu-btn') && html.includes('og:image'), t.page);
    assert.ok(html.includes(`<script type="module" src="js/solo/${t.module}.js"></script>`), t.page);
    assert.ok(html.includes('<link rel="canonical"'), t.page);
  }
  const home = read('index.html');
  assert.ok(home.includes('What\'s your money question?'));
  for (const m of home.matchAll(/href="([a-z0-9-]+\.html)"/g)) assert.ok(existsSync(new URL(`../${m[1]}`, import.meta.url)), `the home page links to ${m[1]}`);
  for (const m of read('library.html').matchAll(/href="([a-z0-9-]+\.html)"/g)) assert.ok(existsSync(new URL(`../${m[1]}`, import.meta.url)), `the Library links to ${m[1]}`);
});
test('every question tool answers made-up numbers with a sentence, a chart, the math and a credit', async () => {
  globalThis.document = { documentElement: { dataset: {} }, getElementById: () => null, title: '' };
  globalThis.localStorage = mem(); globalThis.location = { search: '', hash: '', pathname: '/' };
  const realFetch = globalThis.fetch; globalThis.fetch = () => Promise.reject(new Error('no network in a test'));
  const { ALL } = await import('../js/solo/canon.js'); globalThis.fetch = realFetch;
  const ref = json('data/reference-2026.json');
  const V = { takeHome: 5000, rent: 1600, apr: 0.22, match: false, extra: 200, balance: 5000, payment: 200, age: 30, spending: 3500, cash: 6000, invested: 40000, monthly: 500, retireAge: 65, bills: 3000, saving: 600,
    grossYear: 80000, mine: 0.03, plan: '0.5x0.06', filing: 'single', later: 0.12, years: 30, goals: 'yes', debt: 'yes', own: 'some', theirs: 4000, shared: 3000, fee: 0.01, low: 2500, typical: 5000, weekly: 0, cut: 0,
    kind: 'bonus', amount: 5000, step: 'debt', price: 400000, stay: 7, downPct: 20, netWorth: 60000, hoursWeek: 40, commuteWeek: 5, costs: 150, needs: 3000, wants: 1000, grossMonthly: 6500, otherDebt: 300, housing: 1800, heavyDebt: 3000, investing: 400, people: 2, how: 'size', billsHow: 'equal', size1: 130, size2: 100 };
  for (const t of T.tools.filter(x => x.module === 'canon')) {
    const spec = ALL[t.tool]; assert.ok(spec, t.tool);
    const R = spec.run({ ...V, ...(t.tool === 'combine' ? { mine: 6000 } : {}), ...(t.tool === 'windfall' ? {} : {}) }, ref, null);
    assert.equal(R.ready, true, `${t.id}: ready`);
    const A = spec.answer(R, V), words = [A.lead, A.big ?? A.pair?.flat().join(' '), A.line, ...(A.math || []), ...(A.rows || []).flat()].join(' ');
    assert.doesNotMatch(words, /NaN|undefined|Infinity|\u2014/, `${t.id}: ${words.slice(0, 200)}`);
    assert.ok(A.lead && A.line && (A.big || A.pair), `${t.id}: a sentence`);
    assert.ok(spec.chart?.(R, V), `${t.id}: a chart`);
    assert.ok(A.math?.length || A.rows?.length, `${t.id}: the math`);
    assert.ok(spec.credit || t.credit, `${t.id}: a credit`);
  }
  // SLAM-TOOLS-1: the rent split takes 2 to 12 people, and a filing answer of "I'm not sure" says what it used
  const many = n => ({ ...V, how: 'equal', people: n });
  assert.equal(ALL.roommates.run(many(12), ref, null).rows.length, 12); assert.equal(ALL.roommates.run(many(13), ref, null).ready, false); assert.match(ALL.roommates.waiting(many(13)), /2 and 12/);
  assert.ok(ALL.roommates.fields.some(f => f.key === 'size12') && !ALL.roommates.fields.some(f => f.key === 'size13'));
  const RU = ALL.roth.run({ ...V, filing: 'unsure' }, ref, null);
  assert.match(ALL.roth.answer(RU, V).small, /not sure how you file/); assert.equal(ALL.roth.answer(ALL.roth.run(V, ref, null), V).small, null);
  assert.ok(ALL.roth.fields.find(f => f.key === 'filing').options.some(([label, v]) => label === 'I\'m not sure' && v === 'unsure'));
});
test('chart sizes: bars share one scale with the line, lines share one scale', () => {
  const B = barsOf([{ label: 'a', value: 50 }, { label: 'b', value: 100 }], { value: 200, label: 'x' });
  assert.deepEqual(B.bars.map(b => b.share), [0.25, 0.5]); assert.equal(B.mark.share, 1);
  const L = lineOf([{ name: 'a', points: [0, 50, 100] }, { name: 'b', points: [100, 100, 100] }], 100, 100, 0);
  assert.equal(L.lines[0].d, '0.0,100.0 50.0,50.0 100.0,0.0'); assert.equal(L.lines[1].end.y, 0);
});
test('share: amounts are off unless asked, a link round-trips its boxes, and odd input is dropped', () => {
  assert.equal(maskMoney('Yes, with $340 a month to spare, 35% of $5,000.50'), 'Yes, with $••• a month to spare, 35% of $•••');
  const plain = shareUrl({ origin: 'https://x.test', path: '/rent.html', values: { takeHome: 5000 }, ref: 'moishehouse' });
  assert.equal(plain, 'https://x.test/rent.html?from=share&ref=moishehouse');
  const full = shareUrl({ origin: 'https://x.test', path: '/rent.html', values: { takeHome: 5000, rent: 1410, note: null, deep: { a: 1 } }, withNumbers: true });
  assert.deepEqual(readValues(new URL(full).search), { takeHome: 5000, rent: 1410 });
  assert.equal(readValues('?v=not-json'), null); assert.equal(readValues(''), null);
  assert.deepEqual(readValues(`?v=${packValues({ 'bad key!': 1, ok: 'yes' })}`), { ok: 'yes' });
});
test('funnel rows: the 18 steps, a random id, a clean partner word, and nothing personal', async () => {
  assert.equal(STEPS.length, 18);
  assert.equal(cleanRef('MoisheHouse'), 'moishehouse'); assert.equal(cleanRef('a b<script>'), null);
  const ls = mem();
  assert.equal(refOf('?ref=moishehouse', ls), 'moishehouse'); assert.equal(refOf('', ls), 'moishehouse');
  const id = anonId(ls, () => '123e4567-e89b-12d3-a456-426614174000'); assert.equal(anonId(ls), id);
  assert.equal(rowOf('made_up_step', 'x', { anon: id }), null);
  const row = track('tool_opened', 'Rent $5,000!', { ls, search: '' });
  assert.deepEqual(Object.keys(row).sort(), ['anonymous_id', 'created_at', 'item', 'ref', 'step', 'user_id']);
  assert.equal(row.item, 'rent5000'); assert.equal(row.ref, 'moishehouse');
  assert.equal(track('tool_opened', 'Rent $5,000!', { ls, search: '' }), null); // once a page
  let sent = null; assert.equal(await flush(ls, rows => { sent = rows; return true; }), 1);
  assert.equal(sent[0].step, 'tool_opened'); assert.equal(await flush(ls, () => true), 0);
});
