// SPDX-License-Identifier: AGPL-3.0-only
// The Dec 11 audit: a plan between jobs, with a 0% promo card, cards at 17%, a card with no rate, a business card and
// three student loans. Each test is one contradiction the audit found, fixed. Made-up numbers, no real person.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { leftOver, netWorth, perMonth, rateAssumed, minimumOf } from '../js/math/picture.js';
import { payoff } from '../js/math/debt.js';
import { candidates, nextMoves, debtPlan } from '../js/math/moves.js';
import { ladder, runway } from '../js/math/flow.js';
import { path } from '../js/math/path.js';
import { safety } from '../js/math/outlook.js';
import { focus } from '../js/math/focus.js';
import { ratios } from '../js/math/ratios.js';
import { rankGuesses } from '../js/math/sharpen.js';
import { audit } from '../js/math/audit.js';
import { steps } from '../js/flow.js';

const NOW = new Date(2026, 11, 12);
const data = JSON.parse(readFileSync(new URL('../data/questions.json', import.meta.url), 'utf8'));
const between = () => ({
  v: 1,
  a: {
    why: ['debt'],
    age: 27,
    couple: 'no',
    work: 'between',
    dependents: ['none'],
    home: 'rent',
    between_in: 3000,
    spend_home: 1016,
    spend_food: 400,
    spend_move: 300,
    spend_bills: 700,
    spend_fun: 300,
    retire_age: 45,
    accounts_done: true,
    debts_done: true,
  },
  st: { retire_age: 'guess' },
  accounts: [
    { id: 'chk', kind: 'checking', bal: 1000, role: 'hub' },
    { id: 'sav', kind: 'savings', bal: 1000 },
    { id: 'roth', kind: 'roth', bal: 65000 },
  ],
  debts: [
    { id: 'c17', kind: 'card', bal: 5000, rate: 0.17 },
    { id: 'promo', kind: 'card', bal: 7000, rate: 0, promo: true, promoEnd: '2027-05' },
    { id: 'norate', kind: 'card', bal: 2000 },
    { id: 'c500', kind: 'card', bal: 500, rate: 0.17 },
    { id: 'biz', kind: 'card', bal: 2000, rate: 0.17, biz: true },
    { id: 's1', kind: 'student', bal: 7000, rate: 0.035 },
    { id: 's2', kind: 'student', bal: 7000, rate: 0.04 },
    { id: 's3', kind: 'student', bal: 6000, rate: 0.025 },
  ],
  done: {},
  log: [],
  started: '2026-12-01',
});

test('1. a promo card with no typed minimum gets a new one when the 0% ends, so its balance comes down', () => {
  const p = between(),
    plan = debtPlan(p, NOW);
  assert.ok(plan.months >= 105 && plan.months <= 112, `debt free in ${plan.months} months (was 153)`);
  assert.ok(plan.interest < 15000, `interest ${Math.round(plan.interest)} (was 30,712)`);
  const promo = plan.debts.find(d => d.id === 'promo');
  assert.ok(promo.interest < 6000 && promo.doneAt < 80, 'the promo card no longer grows after the 0% ends');
  // The worked-out minimum never drops below the interest of the month plus 1%: never a balance that grows.
  const flat = payoff([{ id: 'x', kind: 'card', bal: 7000, rate: 0, promo: true, after: 0.3, promoMonths: 2 }]);
  assert.ok(flat.months != null && flat.owed.every((o, i) => i < 3 || o <= flat.owed[i - 1]));
});

test('2. the promo move asks only for money there is, and names the card', () => {
  const p = between(),
    m = candidates(p, NOW).find(x => x.id === 'promo-promo');
  assert.match(m.title, /^Heads-up: the 0% card \(\$7,000\) goes to 24% in May 2027$/);
  assert.match(m.why, /When income is back this goes first\./);
  assert.ok(!m.pays);
  // Never a bare "the credit card": a nickname, a bank, or what it is with its balance.
  assert.ok(!candidates(p, NOW).some(x => /the credit card(?! \(\$)/.test(x.title)));
  // With a job and some spare: the minimum plus what is spare, and what is still owed when the rate jumps.
  const q = between();
  Object.assign(q.a, { work: 'job', pay_every: 'month', pay_amt: 3400 });
  q.debts.find(d => d.id === 'promo').inst = 'Citi';
  const part = candidates(q, NOW).find(x => x.id === 'promo-promo');
  assert.equal(Math.round(leftOver(q).v), 188);
  assert.match(part.title, /^Pay \$258 a month on the Citi credit card$/); // $70 minimum + $188 spare
  assert.match(part.why, /about \$5,710 is still owed when the rate jumps to 24%/);
  assert.ok(part.pays);
  // Enough spare: the line that clears it before the jump.
  q.a.pay_amt = 6000;
  q.debts.find(d => d.id === 'promo').name = 'Amazon';
  assert.match(candidates(q, NOW).find(x => x.id === 'promo-promo').title, /^Pay \$1,400 a month on the Amazon$/);
});

test('3. one cash ladder: buffer, then little e, then big e; a dollar counts once', () => {
  const p = between(),
    ld = ladder(p);
  assert.equal(Math.round(ld.buffer.need), 2212); // home + bills + debt minimums: a month out of the hub
  assert.equal(ld.buffer.have, 2000);
  assert.equal(ld.littlee.have, 0);
  assert.ok(ld.hold);
  const st = path(p);
  assert.equal(st.find(s => s.id === 'cover').state, 'now');
  assert.equal(st.find(s => s.id === 'littlee').state, 'hold');
  assert.ok(safety(p).items.some(i => /on hold: your cash is your runway/.test(i.label) && i.ok === null));
  const ids = candidates(p, NOW).map(m => m.id);
  assert.ok(!ids.includes('buffer') && !ids.includes('littlee'), ids.join());
  // With a job, the same cash fills the buffer before little e counts as done.
  const q = between();
  Object.assign(q.a, { work: 'job', pay_every: 'month', pay_amt: 5000 });
  const l2 = ladder(q);
  assert.ok(!l2.hold && l2.littlee.done === false);
  assert.equal(path(q).find(s => s.id === 'littlee').state, 'now');
  q.accounts[1].bal = 4000;
  assert.ok(ladder(q).littlee.done);
  assert.equal(ladder(q).bige.have, ladder(q).littlee.have + (5000 - ladder(q).buffer.need - 1000));
});

test('4. how long cash lasts is one sentence with both numbers, and knows when the money stops', () => {
  const p = between(),
    rw = candidates(p, NOW).find(m => m.id === 'runway');
  assert.equal(rw.line, 'With $3,000 still coming in, your cash lasts about 9.4 months. If that stops, about 0.6.');
  assert.ok(!/weeks/.test(rw.why), 'no 686 weeks: trimming the $212 stops the drain');
  p.a.why = ['cushion'];
  assert.match(focus(p, NOW).line, /^With \$3,000 still coming in, your cash lasts about 9\.4 months\. If that stops/);
  p.a.between_for = 'm3';
  const r3 = runway(p, 2000, 3212, NOW);
  assert.equal(r3.last, 3.4); // 3 months at $212, then the $1,364 left at $3,212 a month
  assert.match(r3.line, /^With \$3,000 coming in for 3 months, your cash lasts about 3\.4 months/);
  const keys = steps(p, data).map(s => s.key);
  assert.ok(keys.indexOf('between_for') === keys.indexOf('between_in') + 1);
  p.a.between_in = 0;
  assert.ok(!steps(p, data).some(s => s.key === 'between_for'));
});

test('5. unemployment by the week is kept as a month', () => {
  assert.equal(Math.round(perMonth(450, 'week')), 1950);
  assert.equal(perMonth(3000, 'month'), 3000);
  const q = data.questions.find(x => x.id === 'between_in');
  assert.ok(q.per && q.weekChips.length);
});

test('6. free up: the real gap in the title, the rounded aim in the why', () => {
  const m = candidates(between(), NOW).find(x => x.id === 'freeup');
  assert.equal(m.title, 'Close the $212 gap');
  assert.match(m.why, /^Aim for \$275 so there is a little room\./);
});

test('7. "your 3 moves get you there" only when a move pays debt down', () => {
  const p = between();
  assert.ok(!nextMoves(p, NOW).some(m => m.pays));
  assert.match(focus(p, NOW, 'debt').line, /On minimums for now\. This date moves up as soon as money is left over\.$/);
  Object.assign(p.a, { work: 'job', pay_every: 'month', pay_amt: 6000, autopay: 'yes' });
  p.accounts[1].bal = 4000;
  assert.match(focus(p, NOW, 'debt').line, /Your 3 moves get you there\.$/);
});

test('8. work optional: one age when they agree, growth alone said plainly, retire_age scored by the monthly', () => {
  const p = between(),
    line = focus(p, NOW, 'work').line;
  assert.match(line, /Nothing is going in right now, so this is growth alone\. Stopping at 45 needs \$1,414 a month\./);
  assert.ok(!/today's pace/.test(line));
  const g = rankGuesses(p, NOW).find(x => x.key === 'retire_age');
  assert.ok(g.score > 0 && !/barely moves/.test(g.why), g.why);
});

test('9. benchmarks on a year of pay wait between jobs, or use the next job', () => {
  const p = between(),
    rows = ratios(p);
  for (const id of ['retire', 'nw', 'housing', 'back']) {
    const r = rows.find(x => x.id === id);
    assert.equal(r.show, 'On hold while you are between jobs');
    assert.equal(r.ok, null);
  }
  assert.equal(ratios(p, 'fire').find(x => x.id === 'housing').ok, null);
  p.a.next_pay = 4000;
  const h = ratios(p).find(x => x.id === 'housing');
  assert.ok(Math.abs(h.v - 1016 / 4000) < 1e-9);
});

test('10. small ones: net worth sign, an assumed rate shown and sharpened, three audit flags', () => {
  const p = between();
  assert.match(netWorth(p).how, /\$34,500 owed - \$2,000 your business/);
  const nr = p.debts.find(d => d.id === 'norate');
  assert.ok(rateAssumed(nr) && !rateAssumed(p.debts[0]));
  assert.ok(rankGuesses(p, NOW).some(g => g.key === 'debts:norate:rate' && /^24% assumed\./.test(g.why)));
  assert.equal(minimumOf(nr), 60);
  p.debts.push({ id: 'bk', kind: 'card', bal: 300, rate: 0.2, role: 'backup' }, { id: 'new', kind: 'car' });
  const labels = audit(p, data, NOW).items.map(i => i.label);
  assert.ok(labels.some(l => /a balance on a backup card/.test(l)));
  assert.ok(labels.some(l => /no balance yet/.test(l)));
  assert.ok(labels.some(l => /the rate after the 0% ends/.test(l)));
});
