// SPDX-License-Identifier: AGPL-3.0-only
// Start here (SLAM-HOME-2): the 60-second era check of the public site, find-your-era.html. It opens on question 1
// in the website's look; a stranger never sees the game's look or the word "game". The era rule itself is examined
// in game/tests (find-your-era-demo.js, not-sure-and-profile-sheet.js); a walk in a browser is tools/e2e/start_walk.cjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { allPages, renderEra, eraFile } from '../tools/site_pages.mjs';
import { rangeLabel, tapMany } from '../js/site/eradef.js';

const read = f => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'), json = f => JSON.parse(read(f));
const E = eraFile(), T = json('data/site/tools.json'), H = json('data/site/home.json'), Z = json('data/site/quizzes.json');
const noScripts = html => html.split('<script').map((part, i) => (i === 0 ? part : part.slice(part.indexOf('</script>') + 9))).join('');
const text = html => noScripts(html).replace(/<[^>]+>/g, ' ');
const money = v => `$${Number(v).toLocaleString('en-US')}`;

test('Start here opens the era check on the site, and no written page links into the game', () => {
  assert.equal(H.start.href, E.page); assert.equal(Z.quizzes.find(q => q.id === 'era').page, E.page);
  for (const [file, html] of allPages().filter(([f]) => f.endsWith('.html'))) assert.ok(!html.includes('href="game/') && !html.includes('href="/game/'), `${file}: a link into the game`);
  assert.equal(read(E.page), renderEra(), 'the file on disk is what the generator writes (node tools/site_pages.mjs)');
  assert.ok(read('sitemap.xml').includes(`/${E.page}</loc>`));
});

test('the page: the top bar of the site, the look of the website, no word "game" and no game stylesheet', () => {
  const page = read(E.page), top = page.slice(page.indexOf('<header class="si-top">'), page.indexOf('</header>'));
  assert.ok(top.includes('<b>Stress Less About Money</b><small>'));
  for (const label of ['Tools', 'Quizzes', 'Resources', 'Sign in']) assert.ok(page.includes(`>${label}</a>`), label);
  assert.ok(page.includes('<link rel="stylesheet" href="css/site.css">')); assert.ok(!page.includes('gamelook') && !page.includes('<body data-color'));
  assert.doesNotMatch(text(page), /\bgames?\b/i, 'no word "game" on the page');
  assert.doesNotMatch(JSON.stringify({ ...E, note: '' }), /\bgames?\b|\u2014|\u2013/i, 'none in the words file either');
  assert.ok(page.indexOf('src="game/features/erain.js"') > 0 && page.indexOf('src="game/features/erain.js"') < page.indexOf('src="js/site/era.js"'), 'the one era rule is loaded before the script that draws');
  assert.doesNotMatch(page, / on[a-z]+="/, 'no inline handler');
  const draw = read('js/site/era.js').split('\n').filter(l => !l.trim().startsWith('//')).join('\n');
  assert.doesNotMatch(draw, /Start my full game|New game|the game/i, 'the result does not send a visitor into the game');
  assert.ok(draw.includes('account.html?from=era')); assert.ok(draw.includes("href: 'work.html'")); assert.ok(!draw.includes('play=1'));
});

test('the result words and the tool each first move opens', () => {
  for (const k of ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'last']) assert.ok(T.tools.some(t => t.id === E.tools[k]), `era ${k}: ${E.tools[k]} is a public tool`);
  for (const k of ['eyebrow', 'step', 'read', 'move', 'open', 'save', 'work', 'back', 'again']) assert.ok(E.result[k], k);
  assert.equal(E.result.save, 'Save this'); assert.equal(E.result.work, 'Work with Eli');
  assert.deepEqual(Object.keys(E.questions.cush.answers), ['no1k', 'Less than a month', '1 to 3 months', '3 to 6 months', 'Longer than 6 months'], 'one website word for each cushion answer of the engine');
  assert.equal(E.questions.age.notSure, false, 'a person knows their age'); assert.equal(E.questions.debts.notSure, false, 'None of these is the honest answer there');
  assert.equal(E.none, 'None of these'); assert.equal(E.notSure, "I'm not sure");
});

test('range answers never share an edge and cover every amount', () => {
  // gamecopy.js says one sentence that engine-kinds.js keeps (what you spend counts what you pay on debts). The page
  // loads that file first; here its one line is enough.
  const page = read(E.page), kinds = read('game/core/engine-kinds.js').match(/^const DEBT_IN_SPEND = .*;$/m)[0];
  assert.ok(page.indexOf('src="game/core/engine-kinds.js"') > 0 && page.indexOf('src="game/core/engine-kinds.js"') < page.indexOf('src="game/era/gamecopy.js"'), 'the page loads engine-kinds.js before gamecopy.js');
  const ctx = vm.createContext({}); vm.runInContext(`${kinds}\n${read('game/era/gamecopy.js')}\nglobalThis.OUT = { CB_RNG, cbRng, CB_QS };`, ctx);
  const { CB_RNG, cbRng, CB_QS } = ctx.OUT;
  for (const q of ['spend', 'inv', 'save']) {
    const labels = [...CB_RNG[q]].map((_, i) => rangeLabel(q, i, cbRng(q, i), CB_QS.find(x => x.id === q).zero, money)), seen = new Set();
    for (const l of labels.filter(x => !x.startsWith('Under '))) for (const n of l.match(/\$[\d,]+/g) || []) { assert.ok(!seen.has(n), `${q}: ${n} is in two answers (${labels.join(' | ')})`); seen.add(n); }
    assert.ok(labels.at(-1).endsWith('or more'), `${q}: the last answer has no upper end`); assert.doesNotMatch(labels.join(' '), /\dk\b/, 'whole dollars, not $2k');
  }
  assert.deepEqual([...CB_RNG.spend.map((_, i) => rangeLabel('spend', i, cbRng('spend', i), '', money))].slice(0, 3), ['Under $2,000', '$2,000 to $2,999', '$3,000 to $3,999']);
  assert.deepEqual([...CB_RNG.inv.map((_, i) => rangeLabel('inv', i, cbRng('inv', i), 'Nothing yet', money))].slice(0, 3), ['Nothing yet', '$1 to $9,999', '$10,000 to $49,999']);
  assert.equal(rangeLabel('age', 0, cbRng('age', 0), '', money), 'Under 25'); assert.equal(rangeLabel('age', 1, cbRng('age', 1), '', money), '25 to 29');
  assert.equal(E.questions.age.last, '65 or older', 'the last age answer covers everyone older');
  assert.deepEqual(Object.values(E.questions.cush.answers), ['Less than 1 week', '1 to 3 weeks', '1 to 2 months', '3 to 5 months', '6 months or more']);
});

test('None of these clears the others, and any other answer clears it', () => {
  let s = { picked: [], none: false };
  s = tapMany(s, 'Car loan'); s = tapMany(s, 'Student loans'); assert.deepEqual(s, { picked: ['Car loan', 'Student loans'], none: false });
  s = tapMany(s, null); assert.deepEqual(s, { picked: [], none: true }, 'None of these clears every kind');
  s = tapMany(s, 'Medical bills'); assert.deepEqual(s, { picked: ['Medical bills'], none: false }, 'a kind clears None of these');
  s = tapMany(s, 'Medical bills'); assert.deepEqual(s, { picked: [], none: false }, 'tapping a kind again takes it off, and nothing is answered yet');
});
