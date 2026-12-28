// SPDX-License-Identifier: AGPL-3.0-only
// High-interest debt is the default (SLAM-NIGHT-1, round 2). The standard order a planner gives: the starter emergency
// fund and the match at work first, then every dollar left over goes to the high-interest debt with the highest rate,
// then the next one, then the full emergency fund, then investing. Every made-up client is held to it: where there is
// high-interest debt and money left over, the plan sends all of it there, the dates use that payment, and the words
// say so.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CLIENTS } from './clients.js';
import { leftOver, toPay, isHeavy, rateOf, minimumOf, savingsRate } from '../js/math/core/picture.js';
import { debtPlan, payoff } from '../js/math/core/debt.js';
import { ladder } from '../js/math/core/flow.js';
import { candidates } from '../js/math/today/moves.js';
import { keepDoing } from '../js/math/today/todo.js';
import { debtDates } from '../js/math/plan/outlook.js';
import { forecast } from '../js/math/plan/forecast.js';
import { onePage } from '../js/math/plan/onepage.js';
import { notCounted } from '../js/math/core/waits.js';
import { money } from '../js/math/core/fmt.js';

const NOW = new Date(2026, 11, 26);
// Months to pay a balance with one fixed payment, worked out the long way: interest first, then the payment.
function months(bal, rate, pay) {
  let n = 0;
  while (bal > 0.005 && n < 1200) {
    bal += (bal * rate) / 12;
    bal -= Math.min(bal, pay);
    n += 1;
  }
  return n;
}

test('money left over goes to the highest-rate high-interest debt first, on every client that has one', () => {
  const held = [];
  for (const c of CLIENTS) {
    const p = structuredClone(c.plan),
      left = leftOver(p).v,
      heavy = toPay(p).filter(d => isHeavy(d) && d.bal > 0 && !d.pif);
    if (!heavy.length || !(left > 0) || notCounted(p).n) continue;
    held.push(c.id);
    const plan = debtPlan(p, NOW),
      at = d => plan.debts.find(x => x.id === d.id).doneAt,
      top = [...heavy].sort((a, b) => rateOf(b) - rateOf(a))[0],
      ld = ladder(p),
      gap = ld.buffer.gap + ld.littlee.gap,
      wait = gap > 0 ? Math.ceil(gap / left) : 0;

    // All of it: the debt with the highest rate is gone when its minimum plus ALL the left-over money pays it, after
    // the months the starter emergency fund takes. (A minimum worked out from the balance can only be more, so the
    // plan's month is that month or a little sooner.) On its minimum alone it would take longer.
    const alone = payoff(toPay(p), { extra: 0, heavyOnly: isHeavy }).debts.find(x => x.id === top.id).doneAt;
    const withAll = wait + months(top.bal * (1 + rateOf(top) / 12) ** wait, rateOf(top), minimumOf(top) + left);
    assert.ok(at(top) <= withAll && at(top) >= withAll - 3 - wait, `${c.id}: ${at(top)} months, by hand ${withAll}`);
    assert.ok(alone == null || at(top) < alone || alone <= 2, `${c.id}: the date uses the left-over money`);
    // Highest rate first: no other high-interest debt is being paid extra ahead of it. One that ends sooner ends on
    // its own minimum.
    for (const d of heavy.filter(x => x !== top && at(x) < at(top)))
      assert.ok(at(d) >= months(d.bal, rateOf(d), minimumOf(d)) - 1, `${c.id}: ${d.id} got extra before the top one`);
    // The date every screen shows is that plan's date.
    assert.equal(debtDates(p, NOW).heavy, Math.max(...heavy.map(at)), `${c.id}: the high-interest date`);
    // The full emergency fund and investing come after: the forecast fills the fund no sooner than the debt is gone,
    // unless it is full today.
    const fc = forecast(p, NOW);
    if (fc && fc.bigAt > 0) assert.ok(fc.bigAt >= debtDates(p, NOW).heavy, `${c.id}: the full fund waits for the debt`);

    // The words. The task names the debt with the highest rate and all the left-over money; nothing that saves or
    // invests comes before it; the one-page plan says where the money goes.
    const list = candidates(p, NOW),
      task = list.find(m => m.id === 'heavy'),
      rough = heavy.some(d => d.rough);
    if (!rough) {
      assert.match(task.title, new RegExp(`^Pay off the .*${Math.round(rateOf(top) * 100)}%\\) first$`), c.id);
      assert.equal(
        task.why,
        `Highest rate first. Put every spare dollar (${money(left)} a month) on it, minimums on the rest.`
      );
      assert.equal(task.did, 'I am paying extra');
      const before = list.slice(0, list.indexOf(task)).filter(m => !m.waits);
      assert.deepEqual(
        before.filter(m => ['bige', 'invest', 'hysa'].includes(m.id) || /^goal/.test(m.id)).map(m => m.id),
        [],
        `${c.id}: saving or investing before the debt`
      );
    }
    for (const m of list.filter(x => ['bige', 'invest'].includes(x.id))) assert.ok(m.waits, `${c.id}: ${m.id} waits`);
    assert.match(
      onePage(p, NOW).line,
      /It goes to your high-interest debt first, which is gone by \w{3} \d{4}\./,
      c.id
    );

    // The savings rate: the left-over money is planned for the debt, so the rate is what is possible until the person
    // says it is going there, with one tap on the debt task.
    const before = savingsRate(p);
    assert.equal(before.iff, 'if what is left over goes to your high-interest debt');
    if (!p.a.save_now) assert.match(before.say, /is possible$/, c.id);
    p.done = { ...p.done, heavy: 'done' };
    assert.deepEqual(
      [savingsRate(p).sure, savingsRate(p).say],
      [true, before.say.match(/(\d+%) is possible$/)[1]],
      c.id
    );
    assert.ok(keepDoing(p).includes('Every spare dollar goes to your high-interest debt') || keepDoing(p).length === 3);
  }
  assert.deepEqual(held, ['cards', 'freelancer', 'one-income', 'single-parent', 'unsure', 'variable', 'head-hsa']);
  assert.equal(CLIENTS.length, 25);
});

// Cash above the full emergency fund goes to high-interest debt before a savings account (the order a planner gives:
// emergency fund, high-interest debt, then the rest). As the couple of the re-test: cash well above the fund, a $10,000 card at 22%.
test('cash above the full emergency fund pays the card before it moves to a savings account', async () => {
  const { cashToDebt } = await import('../js/math/core/debt.js'),
    { bigE } = await import('../js/math/core/picture.js'),
    base = structuredClone(CLIENTS.find(c => c.id === 'couple-kids').plan),
    plan = (cash, card) => ({
      ...base,
      accounts: [{ id: 'a-chk', kind: 'checking', bal: cash }],
      debts: [{ id: 'd-card', kind: 'card', bal: card, rate: 0.22 }],
    }),
    full = bigE(plan(0, 10000)).v,
    cash = Math.ceil(full) + 32000, // about what that couple had above their fund
    p = plan(cash, 10000),
    ld = ladder(p);
  // By hand: what is left of the cash after the hub's month of bills and the full emergency fund.
  assert.equal(ld.over, cash - ld.buffer.have - full);
  assert.ok(ld.over > 10000, 'the cash above the fund covers the card');
  const c = cashToDebt(p, 'd-card', 'credit card (22%)');
  assert.deepEqual(c.pays, [{ id: 'd-card', pay: 10000, clears: true }]);
  assert.equal(c.v, 10000);
  const moves = candidates(p, NOW),
    heavy = moves.find(m => m.id === 'heavy'),
    hysa = moves.find(m => m.id === 'hysa');
  assert.match(heavy.title, /^Pay off the .*22%.* now, from cash above your full emergency fund$/);
  assert.match(heavy.why, /above your full emergency fund.*before moving cash to a savings account/);
  // The task for the card comes first, and the savings move no longer counts the $10,000 that pays it.
  assert.ok(moves.indexOf(heavy) < moves.indexOf(hysa), 'the card comes before the savings account');
  const before = candidates({ ...p, debts: [] }, NOW).find(m => m.id === 'hysa');
  const amount = m => Number(m.title.match(/\$([\d,]+)/)[1].replace(/,/g, ''));
  // Without the card its minimum also leaves the month of bills kept in checking, so the two differ by a little more.
  const gap = amount(before) - amount(hysa);
  assert.ok(gap >= 10000 && gap <= 10000 + minimumOf(p.debts[0]) + 100, `the savings move fell by ${gap}`);
  // Part of a bigger card: the cash above the fund, and not a dollar of the fund itself.
  const part = cashToDebt(plan(cash, 90000), 'd-card', 'credit card (22%)');
  assert.equal(part.v, Math.floor(ladder(plan(cash, 90000)).over)); // a bigger minimum makes the fund bigger too
  assert.match(part.title, /^Put \$[\d,]+ of your cash on the credit card \(22%\) now$/);
  // Cash at or under the full fund, cash not known, or a debt at a low rate: nothing is said.
  assert.equal(cashToDebt(plan(Math.floor(full), 10000)), null);
  assert.equal(cashToDebt({ ...p, accounts: [{ id: 'a-chk', kind: 'checking' }] }), null);
  assert.equal(cashToDebt({ ...p, debts: [{ id: 'd-car', kind: 'car', bal: 10000, rate: 0.04 }] }), null);
});
