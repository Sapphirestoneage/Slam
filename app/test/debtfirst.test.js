// SPDX-License-Identifier: AGPL-3.0-only
// High-interest debt is the default (SLAM-NIGHT-1, round 2). The standard order a planner gives: the starter emergency
// fund and the match at work first, then every dollar left over goes to the high-interest debt with the highest rate,
// then the next one, then the full emergency fund, then investing. Every made-up client is held to it: where there is
// high-interest debt and money left over, the plan sends all of it there, the dates use that payment, and the words
// say so.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CLIENTS } from './clients.js';
import { leftOver, toPay, isHeavy, rateOf, minimumOf, savingsRate } from '../js/math/picture.js';
import { debtPlan, payoff } from '../js/math/debt.js';
import { ladder } from '../js/math/flow.js';
import { candidates } from '../js/math/moves.js';
import { keepDoing } from '../js/math/todo.js';
import { debtDates } from '../js/math/outlook.js';
import { forecast } from '../js/math/forecast.js';
import { onePage } from '../js/math/onepage.js';
import { notCounted } from '../js/math/waits.js';
import { money } from '../js/math/fmt.js';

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
