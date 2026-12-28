// SPDX-License-Identifier: AGPL-3.0-only
// Learning to spend (math/retire/spendlearn.js and the deck "spend"): who it shows for across all 25 clients, the practice
// spends and the meter by hand for the client near stopping and the two retired ones.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { learnsToSpend, practice, meter } from '../js/math/retire/spendlearn.js';
import { deck, shown } from '../js/math/whatif/decks.js';
import { toolsFor } from '../js/math/today/levels.js';
import { RULES } from '../js/math/core/rules.js';
import { CLIENTS } from './clients.js';

const all = JSON.parse(readFileSync(new URL('../data/decks.json', import.meta.url), 'utf8')),
  data = JSON.parse(readFileSync(new URL('../data/questions.json', import.meta.url), 'utf8')),
  SPEND = all.decks.find(d => d.id === 'spend'),
  now = new Date('2026-12-15T12:00:00Z'),
  plan = id => structuredClone(CLIENTS.find(c => c.id === id).plan),
  spendFun = amt => ({ id: 'f1', from: 'cash', to: 'out', amt, at: '2026-12-10', g: 'spend_fun' });

test('shown or not, all 25 clients: only within five years of the stop age, or retired', () => {
  // near-retired is 61 and stops at 66 (5 years). retired is 78. retired-couple is 68. Nobody else is within 5.
  const yes = CLIENTS.filter(c => learnsToSpend(c.plan)).map(c => c.id);
  assert.deepEqual(yes, ['near-retired', 'retired', 'retired-couple']);
  assert.equal(RULES.spendNear, 5);
  for (const c of CLIENTS) {
    assert.equal(shown(c.plan, SPEND), yes.includes(c.id), c.id);
    assert.equal(toolsFor(c.plan).includes('deck/spend'), yes.includes(c.id), `${c.id}: among the ones that fit`);
    assert.ok(
      all.decks.filter(d => d.id !== 'spend').every(d => shown(c.plan, d)),
      `${c.id}: every other deck`
    );
  }
  // 60 with a stop age of 66 is six years away: not yet. 61 is.
  const p = plan('near-retired');
  p.a.age = 60;
  assert.equal(learnsToSpend(p), false);
});

test('practice spends by hand: shares of the safe amount, none past 10% of a month of spending', () => {
  // Near stopping: $700 a month for wants. 10% = $70, 25% = $175, 50% = $350. The cap (SLAM's own guess) is 10% of the
  // $3,300 a month spent = $330, so the large one is held at $330.
  const near = practice(plan('near-retired'));
  assert.deepEqual([near.state, near.safe, near.sizes], ['ok', '$700', [70, 175, 330]]);
  assert.deepEqual(near.rows[2], [
    'A large one: 50% of the safe amount, held at 10% of a month\u2019s spending',
    '$330',
  ]);
  assert.deepEqual(near.rows[0], ['A small one: 10% of the safe amount', '$70']);
  // Retired, 78: $2,100 comes in, $2,500 goes out, so $400 a month comes from $260,000 invested. At 4% a year
  // savings can pay 260,000 x 0.04 / 12 = $866.67. Safe amount: 400 fun - 400 + 866.67 = $866.67.
  // 10% = $86.67, 25% = $216.67, 50% = $433.33, held at 10% of $2,500 = $250.
  const old = practice(plan('retired'));
  assert.deepEqual([old.safe, old.sizes], ['$867', [87, 217, 250]]);
  assert.match(old.math, /\$260,000 invested x 4\.0% \/ 12\) = \$867\./);
  // A retired couple: $1,100 for fun, nothing from savings yet, 810,000 x 0.04 / 12 = $2,700: $3,800.
  // 25% = $950 and 50% = $1,900 are both past the cap of 10% of $4,500 = $450, so the medium one and the large one were
  // one amount ($380, $450, $450). The large one is $450 and the other two are sized from it, in the same proportions:
  // 25% / 50% = half of $450 = $225, 10% / 50% = a fifth of $450 = $90.
  const pair = practice(plan('retired-couple'));
  assert.deepEqual(pair.sizes, [90, 225, 450]);
  assert.deepEqual(
    pair.rows.map(r => r[0]),
    [
      'A small one: 20% of the large one',
      'A medium one: 50% of the large one',
      'A large one: 50% of the safe amount, held at 10% of a month\u2019s spending',
    ]
  );
  // Three practice spends are three amounts, small to large, for everyone the deck shows for.
  for (const c of CLIENTS) {
    const { sizes } = practice(c.plan);
    if (sizes) assert.ok(sizes[0] < sizes[1] && sizes[1] < sizes[2], `${c.id}: ${sizes}`);
  }
  // No spending groups yet: it says what it needs.
  assert.equal(practice(plan('unsure')).state, 'none');
});

test('the meter by hand: spent on wants this month over the safe amount, and never 0% with nothing logged', () => {
  const p = plan('near-retired');
  assert.deepEqual([meter(p, now).state, meter(p, now).safe, meter(p, now).share], ['log', '$700', undefined]);
  // $140 logged on fun this month: 140 / 700 = 20%, $560 left.
  p.flows = [spendFun(140)];
  const m = meter(p, now);
  assert.deepEqual([m.state, m.share, m.spent, m.left], ['ok', '20%', '$140', '$560']);
  assert.equal(m.v, 0.2);
  // Spending in another group counts as logged, and is not wants: 0 of 700, now a real 0%.
  p.flows = [{ ...spendFun(90), g: 'spend_food' }];
  assert.deepEqual([meter(p, now).state, meter(p, now).share], ['ok', '0%']);
  // Last month's spending is not this month's.
  p.flows = [{ ...spendFun(140), at: '2026-11-20' }];
  assert.equal(meter(p, now).state, 'log');
  // Retired: $260 of $866.67 = 30%.
  const r = plan('retired');
  r.flows = [spendFun(260)];
  assert.deepEqual([meter(r, now).share, meter(r, now).left], ['30%', '$607']);
});

test('the deck fills in for the three it shows for: every blank has a number, and no account is touched', () => {
  for (const id of ['near-retired', 'retired', 'retired-couple']) {
    const p = plan(id),
      before = JSON.stringify(p),
      f = deck(p, SPEND, data, now, all);
    assert.equal(JSON.stringify(p), before, `${id}: the plan is as it was`);
    for (const c of f.cards) assert.ok(c.text && !/[{}?]|undefined/.test(c.text + c.how), `${id}: ${c.id}: ${c.text}`);
    assert.equal(f.cards.find(c => c.id === 'practice').rows.length, 3, id);
    assert.match(f.cards.find(c => c.id === 'meter').text, /needs this month's spending/);
  }
  assert.match(SPEND.cards[0].text, /moves no money and touches no account/);
});

// KRUG 2. Retired, 78: $2,500 a month goes out, $2,100 comes in, so $400 a month comes from savings. $260,000 is
// invested. The one safe amount: $400 for fun, less the $400 gap, plus 260,000 x 4% / 12 = $867. Today and the spend
// deck both say it, and the road does not hold "reach your number" as a step still ahead.
test('retired: Today and the spend deck give one safe amount, and the last step of the road is done', async () => {
  const { fourNumbers, pathView } = await import('../js/math/today/today.js'),
    { freeToSpend } = await import('../js/math/today/safe.js'),
    p = plan('retired'),
    now = new Date(2026, 11, 26);
  assert.equal(Math.round(freeToSpend(p, now).v), 867);
  assert.equal(fourNumbers(p, now)[0].value, '$867');
  assert.equal(fourNumbers(p, now)[0].tone, 'good'); // a planned draw inside the rate is not a short month
  assert.equal(practice(p, now).safe, '$867');
  assert.match(
    deck(p, SPEND, data, now, all).cards.find(c => c.id === 'practice').text,
    /safe amount of \$867 a month/
  );
  const fi = pathView(p, now).find(s => s.id === 'fi');
  assert.equal(fi.state, 'done');
  assert.equal(fi.act, 'Work is optional: your savings cover the gap');
  // Still working: the old rule, untouched (what is left after needs, bills and saving, never under zero).
  const q = plan('cards');
  assert.ok(freeToSpend(q, now).v >= 0);
  assert.doesNotMatch(freeToSpend(q, now).how, /savings can pay/);
});
