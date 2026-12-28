// SPDX-License-Identifier: AGPL-3.0-only
// Onboarding: why they came, how money feels, between jobs, the deductible behind little e. Made-up people only.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { takeHome, leftOver, littleE } from '../js/math/core/picture.js';
import { path } from '../js/math/today/path.js';
import { nextMoves, candidates } from '../js/math/today/moves.js';
import { focus, focusAll, wants, CAME_FOR } from '../js/math/today/focus.js';
import { steps, wayIn, roadOf, roundMap, subMap, because, progress, answered, bandsOf, stillOpen } from '../js/flow.js';
import { checkMoves } from '../js/math/today/checks.js';
import { safety } from '../js/math/plan/outlook.js';

const data = JSON.parse(readFileSync(new URL('../data/questions.json', import.meta.url)));
const NOW = new Date(2026, 11, 1);
const base = () => ({
  a: {
    why: 'okay',
    feel: '3',
    age: 30,
    couple: 'no',
    work: 'job',
    dependents: ['none'],
    home: 'rent',
    pay_every: 'month',
    pay_amt: 4000,
    retire_monthly: 0,
    match: 'none',
    spend_home: 1500,
    spend_food: 500,
    spend_move: 100,
    spend_bills: 200,
    spend_fun: 300,
    autopay: 'yes',
    health: 'job',
    behind: 'no',
    cover: 'm1',
    deductible: 1000,
    retire_age: 60,
    accounts_done: true,
    debts_done: true,
    sources_done: true,
  },
  accounts: [{ id: 'k', kind: 'checking', bal: 300 }],
  debts: [],
  done: {},
});
const keys = p => steps(p, data).map(s => s.key);
// A stand-in answer of the right shape for a step: a shared screen takes one for each of its questions.
const standIn = (p, s) => {
  if (s.of) for (const m of s.of) p.a[m.id] = 'x';
  else if (s.q.parts) for (const k of s.q.parts) p.a[k] = 1;
  else if (s.q.type === 'pad') p.a.balances_done = true;
  else if (s.q.type === 'ledger') p.a[`${s.q.fill ? s.key : s.q.list}_done`] = true;
  else if (s.q.type === 'sources') p.a.sources_done = true;
  else p.a[s.key] = s.q.type === 'amount' || s.q.type === 'rate' ? 1 : s.q.type === 'multi' ? ['x'] : 'x';
};

test('the way in is answered from your head: taps and one number each, and it ends at the plan', () => {
  // Four taps about you, then pay, spending, what you have and owe (Eli, Dec 25 2026). SLAM-ROADS-1: everything a
  // paper answers waits on road 2, behind the plan. Nothing is deleted: it is all still a step.
  const p = base();
  for (const k of ['spend_food', 'spend_move', 'spend_bills', 'spend_fun']) delete p.a[k];
  p.debts = [{ id: 'c', kind: 'card' }];
  p.a.spend_total = 2600;
  assert.deepEqual(
    wayIn(p, data).map(s => s.key),
    ['why', 'age', 'work', 'couple', 'pay_every', 'pay_amt', 'spend_total', 'accounts', 'have_total', 'debts'].concat([
      'owe_total',
      'match',
      'retire_age',
      'checks',
    ])
  );
  // No typed amount a paper answers is on the way in, and no balance is asked line by line.
  const papers = ['accounts_amt', 'debts_amt', 'balances', 'spend_split', 'retire_monthly'];
  const all = keys(p);
  for (const k of [...papers, 'safety', 'deductible'])
    assert.equal(roadOf(data, steps(p, data).find(s => s.key === k)?.round), 2, `${k} waits until after the plan`);
  assert.ok(papers.every(k => all.indexOf(k) > all.indexOf('checks')));
  // The rough total is its own screen, asked only when there is a line to total.
  assert.ok(!wayIn({ ...p, debts: [] }, data).some(s => s.key === 'owe_total'));
  assert.equal(Object.keys(CAME_FOR).length, data.questions.find(q => q.id === 'why').options.length);
});

test('screens to the plan: 14 or fewer for one person, 20 or fewer for a couple with a job each', () => {
  const one = {
    a: { couple: 'no', work: ['job'] },
    st: {},
    debts: [{ id: 'c', kind: 'card' }],
    accounts: [{ id: 'k', kind: 'checking' }],
  };
  assert.ok(wayIn(one, data).length <= 14, `${wayIn(one, data).length}`);
  const two = structuredClone(one);
  Object.assign(two.a, { couple: 'yes', p_work: ['job'], money_split: 'some' });
  assert.ok(wayIn(two, data).length <= 20, `${wayIn(two, data).length}`);
});

test('between jobs: no payday questions; asks what comes in, when the job starts, and what it pays', () => {
  const p = base();
  p.a.work = 'between';
  const k = keys(p);
  assert.ok(!k.includes('pay_every') && !k.includes('pay_amt'));
  // What comes in is the list of sources now. The old question shows only for a plan saved with its answer.
  assert.ok(['sources', 'next_when', 'next_pay'].every(x => k.includes(x)));
  assert.ok(!k.includes('between_in'));
  assert.equal(takeHome(p).v, 0, 'the list was visited and is empty: nothing comes in');
  p.sources = [{ id: 'u', kind: 'unemp', amt: 1200, per: 'month' }];
  assert.equal(takeHome(p).v, 1200);
  p.sources = [];
  p.a.between_in = 1200;
  assert.ok(keys(p).includes('between_in'));
  assert.equal(takeHome(p).v, 1200, 'a plan saved before sources reads the same');
});

test('a partner between jobs gets the same, and their pay counts in take-home', () => {
  const p = base();
  p.a.couple = 'yes';
  p.a.p_work = 'between';
  const k = keys(p);
  assert.ok(k.includes('p_between_in') && !k.includes('p_pay_amt'));
  p.a.p_between_in = 900;
  assert.equal(takeHome(p).v, 4900);
});

test('runway measures the gap to the next job, counting money still coming in', () => {
  const p = base();
  Object.assign(p.a, { work: 'between', between_in: 600, next_when: 'm6', next_pay: 3500 });
  p.accounts[0].bal = 7800; // drain is 2600 - 600 = 2000 a month: 3.9 months of cash
  const m = nextMoves(p, NOW)[0];
  assert.equal(m.id, 'runway');
  assert.match(m.title, /Find \$4,200 to bridge/); // (6 - 3.9) x 2000 = 4,200
  assert.match(m.why, /Once it starts, about \$900 a month is left over/);
  p.debts = [{ id: 'c', kind: 'card', bal: 2000, rate: 0.26, inst: 'Citi' }];
  assert.match(candidates(p, NOW).find(x => x.id === 'heavy').title, /on its minimum for now/);
  p.debts = [];
  p.a.between_in = 0;
  assert.ok(candidates(p, NOW).some(x => x.id === 'benefits'));
  p.a.between_in = 600;
  p.a.why = 'job';
  assert.equal(
    focus(p, NOW).line,
    'Your cash lasts about 3.9 months, and the next job is about 6 months away. Move 1 finds the $4,200 in between.'
  );
  p.a.next_when = 'm3';
  assert.match(nextMoves(p, NOW)[0].title, /covers the gap/);
});

test('little e is $1,000, or the highest deductible if smaller', () => {
  const p = base();
  assert.equal(littleE(p), 1000);
  p.a.deductible = 500;
  assert.equal(littleE(p), 500);
  assert.match(path(p).find(s => s.id === 'littlee').act, /\$500/);
  assert.match(candidates(p, NOW).find(m => m.id === 'littlee').title, /\$200 more/);
  p.a.deductible = 5000;
  assert.equal(littleE(p), 1000);
  p.a.deductible = 0;
  assert.equal(littleE(p), 1000);
  delete p.a.deductible;
  assert.equal(littleE(p), 1000);
});

test('the plan opens with the answer to why you came', () => {
  const p = base();
  for (const why of Object.keys(CAME_FOR)) {
    p.a.why = why;
    const f = focus(p, NOW);
    assert.ok(f.line.length > 10, why);
    assert.equal(f.came, CAME_FOR[why]);
  }
  p.a.why = 'debt';
  p.debts = [{ id: 'c', kind: 'card', bal: 3000, rate: 0.24 }];
  assert.match(focus(p, NOW).line, /^Debt free by \w+ \d{4}/);
  p.debts.push({ id: 's', kind: 'student', bal: 20000, rate: 0.05 });
  assert.match(focus(p, NOW).line, /^High-interest debt \(8% and up\) gone by \w+ \d{4}\. All debt gone by \w+ \d{4}/);
  p.debts.pop();
  p.a.why = 'together';
  assert.match(focus(p, NOW).line, /The two of us/);
  p.a.why = 'goal';
  assert.match(focus(p, NOW).line, new RegExp(`\\$${leftOver(p).v.toLocaleString('en-US')}`));
  p.a.why = 'stress';
  assert.match(focus(p, NOW).line, /^One thing this week: /);
  delete p.a.why;
  assert.equal(focus(p, NOW), null);
});

test('a rough total of debt asks to be listed out, and never picks a "first" debt it cannot know', () => {
  const p = base();
  p.debts = [{ id: 'r', kind: 'other', name: 'Rough total', rough: true, bal: 8000, st: { bal: 'guess' } }];
  const ids = candidates(p, NOW).map(m => m.id);
  assert.ok(ids.includes('rough-debts'));
  assert.ok(!ids.includes('heavy'));
});

test('picking "Getting on the same page" suggests "The two of us"', () => {
  assert.deepEqual(data.questions.find(q => q.id === 'couple').suggest, { why: { together: 'yes' } });
});

test('round bubbles: one per round, filled by what is answered, each opening its first question', () => {
  const p = base();
  delete p.a.spend_fun;
  delete p.a.spend_bills;
  p.a.debts_done = false;
  // The bar shows the road the question is on: the papers have their own four parts.
  const r = roundMap(p, data, 'spend_bills');
  assert.deepEqual(
    r.map(x => x.short),
    ['Balances', 'Split', 'Pay stub', 'Safety']
  );
  const sp = r.find(x => x.id === 'split');
  assert.equal(sp.fill, 4 / 6);
  assert.ok(sp.here);
  assert.equal(sp.first, 'home');
  const head = roundMap(p, data, 'age');
  assert.deepEqual(
    head.map(x => x.short),
    ['You', 'In', 'Out', 'Have', 'Owe', 'Future', 'Checks']
  );
  assert.equal(head.find(x => x.id === 'you').fill, 1);
  assert.equal(head.find(x => x.id === 'debt').fill, 0);
});

test('the lists are taps on the way in; balances come on road 2, and a blank never holds anyone back', () => {
  const p = base();
  const k = keys(p);
  assert.ok(k.indexOf('pay_amt') < k.indexOf('accounts') && k.indexOf('accounts') < k.indexOf('debts'));
  assert.ok(['accounts', 'debts'].every(id => data.questions.find(q => q.id === id).taps));
  assert.ok(!k.includes('debts_amt'), 'nothing owed: no amounts visit');
  // Two kinds tapped, no balances: the list itself is done, and the amounts visit is waiting.
  p.debts = [
    { id: 'c', kind: 'card' },
    { id: 's', kind: 'student' },
  ];
  const step = id => steps(p, data).find(s => s.key === id);
  assert.ok(answered(step('debts'), p));
  assert.ok(step('debts_amt') && !answered(step('debts_amt'), p));
  // Going on with a blank is allowed; so is filling them all in.
  p.a.debts_amt_done = true;
  assert.ok(answered(step('debts_amt'), p));
  delete p.a.debts_amt_done;
  // The number pad pass and the rough total both wait while a line has no balance. The lines answer them all.
  assert.ok(!answered(step('balances'), p) && !answered(step('owe_total'), p));
  p.debts.forEach(d => (d.bal = 500));
  assert.ok(answered(step('debts_amt'), p) && answered(step('balances'), p) && answered(step('owe_total'), p));
});

test('pick more than one reason: each gets its own line, and the order of the taps means nothing', () => {
  const p = base();
  // $300 in cash and no cushion yet: the cushion is what the numbers say comes first, whichever was tapped first.
  p.a.why = ['work', 'cushion'];
  assert.deepEqual(wants(p), ['cushion', 'work']);
  const all = focusAll(p, NOW);
  assert.deepEqual(
    all.map(x => x.why),
    ['cushion', 'work']
  );
  assert.ok(all.every(x => x.line.length > 10));
  assert.equal(focus(p, NOW).why, 'cushion');
  // Once the person has ranked them (after the first plan), their order stands.
  p.a.why_ranked = true;
  assert.deepEqual(wants(p), ['work', 'cushion']);
  assert.equal(data.questions.find(q => q.id === 'why').type, 'multi');
  p.a.why = 'debt';
  assert.equal(focusAll(p, NOW).length, 1);
});

test('a question opened by an earlier answer says so', () => {
  const p = base();
  p.a.work = 'between';
  const st = steps(p, data).find(s => s.key === 'next_when');
  assert.equal(because(st, p, data), 'Because you picked: Between jobs');
  assert.equal(
    because(
      steps(p, data).find(s => s.key === 'age'),
      p,
      data
    ),
    null
  );
});

test('sub-tabs: every question in the current round, answered ones marked, the current one here', () => {
  const p = base();
  delete p.a.spend_bills;
  const subs = subMap(p, data, 'spend_bills');
  assert.deepEqual(
    subs.map(s => s.key),
    ['home', 'spend_home', 'spend_food', 'spend_move', 'spend_bills', 'spend_fun']
  );
  assert.deepEqual(
    subs.map(s => s.done),
    [true, true, true, true, false, true]
  );
  assert.ok(subs[4].here);
});

test("the quick checks come once the money is in, and each takes I don't know", () => {
  // One screen holds the three, after the money and before the plan.
  const k = keys(base()),
    checks = steps(base(), data).find(s => s.key === 'checks');
  assert.ok(k.indexOf('checks') > k.indexOf('retire_age') && k.indexOf('feel') > k.indexOf('checks'));
  assert.equal(roadOf(data, checks.round), 1);
  assert.deepEqual(
    checks.of.map(m => m.id),
    ['health', 'behind', 'cover']
  );
  assert.ok(!k.includes('health'), 'a question on a shared screen is not a screen of its own');
  const p = base();
  delete p.a.cover;
  assert.ok(
    !answered(
      steps(p, data).find(s => s.key === 'checks'),
      p
    )
  );
  p.st = { cover: 'skip' };
  assert.ok(
    answered(
      steps(p, data).find(s => s.key === 'checks'),
      p
    )
  );
  for (const id of ['health', 'behind', 'cover'])
    assert.ok(
      data.questions.find(q => q.id === id).options.some(o => o[0] === 'idk'),
      id
    );
});

test("I don't know becomes one small thing to find out, and a debt that is past due comes first", () => {
  const p = base();
  p.a.health = 'idk';
  p.a.behind = 'idk';
  const titles = checkMoves(p, new Date(2026, 11, 11)).map(m => m.title);
  assert.deepEqual(titles, ['Check your credit report for anything past due', 'Find out if you have health coverage']);
  p.a.behind = 'yes';
  assert.equal(checkMoves(p)[0].title, 'Call about the debt that is past due');
  p.a.behind = 'no';
  p.a.health = 'job';
  assert.equal(checkMoves(p).length, 0);
});

test('every first-level question has help text', () => {
  const none = data.questions.filter(q => (q.level ?? 1) === 1 && !q.i).map(q => q.id);
  assert.deepEqual(none, []);
});

test('progress counts the questions still open', () => {
  const p = base();
  delete p.a.cover;
  delete p.a.spend_fun;
  // The way in counts its own road; the papers count theirs.
  assert.equal(progress(p, data, 'age').left, 1);
  assert.equal(progress(p, data, 'spend_food').left, 2);
});

test("health coverage marked I don't know is unknown in the safety net, not in place", () => {
  const p = base();
  p.a.health = 'idk';
  const row = safety(p).items.find(x => x.label === 'Health coverage');
  assert.equal(row.ok, null);
  assert.equal(safety(p).have, safety(base()).have - 1);
});

test('an amount screen offers ranges, and a range is one number: its middle', () => {
  const { named, bands } = bandsOf([
    [0, 'Nothing'],
    [130, 'Transit pass'],
    [300, ''],
    [600, ''],
    [900, ''],
  ]);
  assert.deepEqual(
    named.map(n => n.label),
    ['Nothing', 'Transit pass']
  );
  assert.deepEqual(
    bands.map(b => [b.label, b.mid]),
    [
      ['Under $300', 150],
      ['$300 to $600', 450],
      ['$600 to $900', 750],
      ['Over $900', null],
    ]
  );
  // Too few amounts to make ranges of: they stay single amounts.
  assert.equal(
    bandsOf([
      [1, ''],
      [2, '2 or more'],
    ]).bands.length,
    0
  );
});

// Jumping ahead of the questions: Today lists what is still open and what was skipped, by area.
test('stillOpen: open questions and skipped amounts by area, and the question to pick up at', () => {
  const p = { a: { why: ['okay'], work: 'job' }, st: { age: 'skip' }, debts: [], accounts: [] },
    so = stillOpen(p, data),
    you = so.areas.find(r => r.id === 'you');
  assert.equal(so.skipped, 1);
  assert.equal(you.skipped, 1);
  assert.ok(you.open > 0 && so.open > you.open, 'other areas are open too');
  assert.equal(so.next, steps(p, data).find(s => !answered(s, p)).key);
  assert.ok(
    so.areas.every(r => r.to),
    'each area names the question a tap opens'
  );
});
test('stillOpen: a rough total answers its parts, so they are not counted as skipped', () => {
  const p = { a: { spend_total: 3000 }, st: {}, debts: [], accounts: [] };
  for (const k of data.questions.find(q => q.id === 'spend_total').skips) p.st[k] = 'skip';
  assert.equal(stillOpen(p, data).skipped, 0);
  delete p.a.spend_total;
  assert.equal(stillOpen(p, data).skipped, 5);
});
test('stillOpen: nothing to show once every question has an answer', () => {
  const p = base(),
    left = () => steps(p, data).filter(s => !answered(s, p));
  // Answer whatever is open with a stand-in of the right shape, as many times as new questions open.
  for (let i = 0; i < 6 && left().length; i++) for (const s of left()) standIn(p, s);
  const so = stillOpen(p, data);
  assert.deepEqual([so.open, so.skipped, so.areas.length, so.next], [0, 0, 0, null]);
});

// On a call: what to ask next.
test('askNext: open questions first, then guesses to check, then skipped amounts, then the next level', async () => {
  const { askNext } = await import('../js/math/people/coach.js');
  const fresh = { a: { why: ['okay'] }, st: { age: 'skip' }, debts: [], accounts: [] },
    first = askNext(fresh, data, NOW);
  assert.equal(first.length, 5);
  assert.ok(first.every(x => x.why === 'Not answered yet' && /^q\/.+from=call$/.test(x.to)));
  // Nothing open on the way in: the list moves on to what sharpens the plan, and every line comes back to the call.
  const done = base(),
    left = () => steps(done, data).filter(s => !answered(s, done));
  for (let i = 0; i < 6 && left().length; i++) for (const s of left()) standIn(done, s);
  const later = askNext(done, data, NOW);
  assert.ok(later.length > 0 && later.every(x => x.why !== 'Not answered yet' && /from=call/.test(x.to)));
  assert.ok(later.some(x => /^Level \d/.test(x.why)));
});

// SLAM-NIGHT-1: progress never jumps. Every made-up client answers the questions one by one, as the screen would.
test('walking every client answer by answer: "about N left" never goes up, and the bar always has all its parts', async () => {
  const { CLIENTS } = await import('./clients.js');
  const { leftShown, nextOpen } = await import('../js/flow.js');
  const PARTS = road => data.rounds.filter(r => !r.level && (r.road ?? 1) === road).map(r => r.id);
  let grew = 0;
  for (const c of CLIENTS) {
    const p = { a: {}, st: {}, debts: [], accounts: [], sources: [], done: {}, log: [] };
    let shown = null;
    for (let n = 0; n < 200; n += 1) {
      let s = nextOpen(p, data);
      // The way in ends at the plan. Once it is shown, the papers are next, with a count of their own.
      if (!s && !p.revealed) {
        assert.ok(n <= 22, `${c.id}: ${n} screens to the plan`);
        p.revealed = true;
        shown = null;
        s = nextOpen(p, data);
      }
      if (!s) break;
      const pr = progress(p, data, s.key),
        seen = leftShown(shown, pr),
        bar = roundMap(p, data, s.key);
      assert.ok(!shown || seen.left <= shown.left, `${c.id} at ${s.key}: ${shown?.left} then ${seen.left}`);
      assert.equal(
        seen.added,
        shown ? Math.max(0, pr.total - shown.total) : 0,
        'the questions an answer added, said once'
      );
      assert.deepEqual(
        bar.map(r => r.id),
        PARTS(roadOf(data, s.round)),
        `${c.id} at ${s.key}: every part of the bar`
      );
      assert.ok(bar.every(r => r.fill >= 0 && r.fill <= 1));
      grew += seen.added > 0 ? 1 : 0;
      shown = seen;
      // The client's own answer, or "Skip for now" where they have none. A list page takes the whole list.
      if (s.q.type === 'ledger') {
        p[s.q.list] = structuredClone(c.plan[s.q.list]);
        p.a[`${s.q.list}_done`] = true;
        p.a[`${s.key}_done`] = true;
      } else if (s.q.type === 'sources') {
        p.sources = structuredClone(c.plan.sources);
        p.a.sources_done = true;
      } else if (s.q.type === 'pad') {
        p.a.balances_done = true;
      } else {
        const mine = s.of?.map(m => m.id) ?? s.q.parts ?? [s.key, s.q.into ?? s.key];
        for (const k of mine) if (c.plan.a[k] != null) p.a[k] = c.plan.a[k];
        for (const k of s.of ? mine : [s.key]) if (!answered(s, p) && p.a[k] == null) p.st[k] = 'skip';
      }
    }
    assert.equal(nextOpen(p, data), null, `${c.id}: the walk reaches the end`);
  }
  assert.ok(grew > 0, 'some answers do add questions: the count held and the screen said so');
  // The count itself: 12 left, an answer adds 2, and it reads 12 (not 13) with "That added 2 questions".
  const held = leftShown({ left: 12, total: 30, key: 'work' }, { left: 13, total: 32 }, 'debts');
  assert.deepEqual(held, { total: 32, left: 12, added: 2, key: 'debts' });
  assert.deepEqual(leftShown(null, { left: 20, total: 30 }, 'why'), { total: 30, left: 20, added: 0, key: 'why' });
  // The same question drawn again (a reload, a window resized) shows what it showed: the count held, and "That added
  // 2 questions" still there. On the next question the line is gone and the count goes on down.
  assert.deepEqual(leftShown(held, { left: 13, total: 32 }, 'debts'), held, 'drawn twice: the same line');
  assert.deepEqual(leftShown(held, { left: 11, total: 32 }, 'match'), { total: 32, left: 11, added: 0, key: 'match' });
  // What a reload gives back is what was kept: the count never starts again from a higher number.
  const kept = JSON.parse(JSON.stringify(held));
  assert.equal(leftShown(kept, { left: 13, total: 32 }, 'debts').left, 12);
});
