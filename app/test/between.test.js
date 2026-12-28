// SPDX-License-Identifier: AGPL-3.0-only
// The Dec 11 audit: a plan between jobs, with a 0% promo card, a card with no rate, three business cards at 17% and
// three student loans. Each test is one contradiction the audit found, fixed; the last two are the Profile page and
// the menu. Made-up numbers, no real person.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { leftOver, netWorth, perMonth, rateAssumed, minimumOf, minimums, mineToPay } from '../js/math/core/picture.js';
import { payoff } from '../js/math/core/debt.js';
import { candidates, nextMoves, debtPlan } from '../js/math/today/moves.js';
import { ladder, runway } from '../js/math/core/flow.js';
import { path } from '../js/math/today/path.js';
import { safety } from '../js/math/plan/outlook.js';
import { focus } from '../js/math/today/focus.js';
import { ratios } from '../js/math/plan/ratios.js';
import { paceLine } from '../js/math/retire/retire.js';
import { rankGuesses } from '../js/math/today/sharpen.js';
import { audit, profile } from '../js/math/today/audit.js';
import { MENU } from '../js/ui.js';
import { PLACES, placeOf, arrived, back } from '../js/places.js';
import { steps, answers, laterLevels, weekChipsOf, perOf } from '../js/flow.js';

const NOW = new Date(2026, 11, 12);
const data = JSON.parse(readFileSync(new URL('../data/questions.json', import.meta.url), 'utf8'));
const reference = JSON.parse(readFileSync(new URL('../../data/reference-2026.json', import.meta.url), 'utf8'));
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
    { id: 'promo', kind: 'card', bal: 7000, rate: 0, promo: true, promoEnd: '2027-05' },
    { id: 'norate', kind: 'card', bal: 2000 },
    { id: 'b5000', kind: 'card', bal: 5000, rate: 0.17, biz: true },
    { id: 'b2000', kind: 'card', bal: 2000, rate: 0.17, biz: true },
    { id: 'b500', kind: 'card', bal: 500, rate: 0.17, biz: true },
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
  assert.ok(plan.months >= 105 && plan.months <= 112, `debt free in ${plan.months} months (was never)`);
  assert.ok(plan.interest < 15000, `interest ${Math.round(plan.interest)} (was without end)`);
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
  assert.equal(Math.round(leftOver(q).v), 334);
  assert.match(part.title, /^Pay \$404 a month on the Citi credit card$/); // $70 minimum + $334 spare
  assert.match(part.why, /about \$4,980 is still owed when the rate jumps to 24%/);
  assert.ok(part.pays);
  // Enough spare: the line that clears it before the jump.
  q.a.pay_amt = 6000;
  q.debts.find(d => d.id === 'promo').name = 'Amazon';
  assert.match(candidates(q, NOW).find(x => x.id === 'promo-promo').title, /^Pay \$1,400 a month on the Amazon$/);
});

test('3. one cash ladder, by account: the hub fills its buffer, the rest fills little e, then big e', () => {
  const p = between(),
    ld = ladder(p);
  assert.equal(Math.round(ld.buffer.need), 2066); // home + bills + debt minimums: a month out of the hub
  assert.equal(ld.buffer.have, 1000); // only what sits in the hub
  assert.equal(ld.littlee.have, 1000); // the savings account
  assert.ok(ld.hold);
  const st = path(p);
  assert.equal(st.find(s => s.id === 'cover').state, 'now');
  assert.equal(st.find(s => s.id === 'littlee').state, 'hold');
  assert.ok(safety(p).items.some(i => /on hold: your cash is your runway/.test(i.label) && i.ok === null));
  const ids = candidates(p, NOW).map(m => m.id);
  assert.ok(!ids.includes('buffer') && !ids.includes('littlee'), ids.join());
  // Earning, $1,000 in the hub and $1,000 in savings: little e is done, the buffer is short, and no move takes
  // money out of the hub.
  const q = between();
  Object.assign(q.a, { work: 'job', pay_every: 'month', pay_amt: 5000 });
  const l2 = ladder(q);
  assert.ok(!l2.hold && l2.littlee.done === true && l2.buffer.done === false);
  assert.equal(l2.buffer.gap, 1066);
  assert.equal(path(q).find(s => s.id === 'littlee').state, 'done');
  assert.ok(safety(q).items.some(i => i.label === 'Starter emergency fund' && i.ok === true));
  const moves = candidates(q, NOW);
  assert.match(moves.find(m => m.id === 'buffer').title, /^Keep \$2,066 in Checking$/);
  assert.ok(!moves.some(m => m.id === 'littlee'));
  assert.ok(!moves.some(m => /Move it from Checking/.test(m.why)), 'a short hub is never the source of a move');
  // A dollar counts once: what the hub holds above its buffer goes on to little e and big e.
  q.accounts[0].bal = 3000;
  const l3 = ladder(q);
  assert.equal(l3.buffer.have, 2066);
  assert.equal(l3.bige.have, 1000 + (3000 - 2066));
  assert.equal(l3.buffer.have + l3.bige.have, 4000);
  assert.match(
    candidates(q, NOW).find(m => m.id === 'bige').why,
    /Move it from Checking to Savings|Keep it in Savings/
  );
  // No hub set: no buffer and no buffer move; all cash goes to little e, then big e.
  delete q.accounts[0].role;
  const l4 = ladder(q);
  assert.deepEqual([l4.buffer.need, l4.buffer.gap, l4.bige.have], [0, 0, 4000]);
  assert.ok(!candidates(q, NOW).some(m => m.id === 'buffer'));
});

test('4. how long cash lasts is one sentence with both numbers, and knows when the money stops', () => {
  const p = between(),
    rw = candidates(p, NOW).find(m => m.id === 'runway');
  // "How long will that keep coming in" is not answered: the number that does not depend on it leads, and a
  // runway is never told as more than 24 months (the sum says 30.3).
  const both = 'Without the $3,000 coming in, your cash covers about 0.7 months. While it keeps coming, more than 24.';
  assert.equal(rw.line, both);
  assert.equal(rw.title, 'Without that money, your cash covers about 0.7 months');
  assert.match(rw.why, /^With \$3,000 still coming in, it lasts more than 24 months\./);
  assert.deepEqual([rw.tile.label, rw.tile.n], ['Without that money', '0.7']);
  assert.ok(!/weeks/.test(rw.why), 'no count of weeks: trimming the $66 stops the drain');
  p.a.why = ['cushion'];
  assert.ok(focus(p, NOW).line.startsWith(both));
  p.a.between_for = 'unsure';
  assert.equal(candidates(p, NOW).find(m => m.id === 'runway').title, rw.title);
  // Unanswered or "not sure": the first thing to check, on Today and on Profile.
  assert.equal(audit(p, data, NOW).todo[0].to, 'q/between_for?from=plan');
  delete p.a.between_for;
  assert.equal(audit(p, data, NOW).todo[0].label, 'How long will that keep coming in?');
  p.a.between_for = 'm3';
  const r3 = runway(p, 2000, 3066, NOW);
  assert.equal(r3.last, 3.6); // 3 months at $66, then the $1,802 left at $3,066 a month
  assert.match(r3.line, /^With \$3,000 coming in for 3 months, your cash lasts about 3\.6 months/);
  assert.equal(r3.title, 'Stretch your cash: about 3.6 months now');
  assert.notEqual(audit(p, data, NOW).todo[0]?.to, 'q/between_for?from=plan');
  const keys = steps(p, data).map(s => s.key);
  assert.ok(keys.indexOf('between_for') === keys.indexOf('between_in') + 1);
  p.a.between_in = 0;
  assert.ok(!steps(p, data).some(s => s.key === 'between_for'));
});

test('5. unemployment by the week is kept as a month', () => {
  assert.equal(Math.round(perMonth(450, 'week')), 1950);
  assert.equal(perMonth(3000, 'month'), 3000);
  const q = data.questions.find(x => x.id === 'between_in');
  assert.ok(q.per);
  // The week chips: $300, $500, $700 and the most New York pays, read from the reference file.
  const chips = weekChipsOf({ q });
  assert.deepEqual(
    chips.map(c => c[0]),
    [0, 300, 500, 700, 869]
  );
  assert.equal(chips.at(-1)[0], reference.limits.unemployment.NY.maxWeekly);
  assert.match(reference.limits.unemployment.NY.note, /Department of Labor.*2026/);
});

// KRUG 1 (older than SLAM-VISION-1): a gig source handed the amount box a week to start from with no switch on
// screen, so $500 tapped with "A month" lit was kept as 500 x 52 / 12 = $2,167, beside unemployment quick picks.
test('5b. an amount starts by the week only where the week / month switch shows', () => {
  const gig = { q: { per: false, perStart: 'week' } }, // what Money in hands over for a gig source
    unemp = { q: { per: true, perStart: 'week' } };
  assert.equal(perOf(gig), 'month');
  assert.equal(perMonth(500, perOf(gig)), 500); // by hand: a month is a month
  assert.equal(perOf(unemp), 'week');
  assert.equal(Math.round(perMonth(500, perOf(unemp))), 2167); // by hand: 500 x 52 / 12 = 2,166.67
  assert.equal(perOf({ q: {} }), 'month');
});

test('6. free up: the real gap in the title, the rounded aim in the why', () => {
  const m = candidates(between(), NOW).find(x => x.id === 'freeup');
  assert.equal(m.title, 'Close the $66 gap');
  assert.match(m.why, /^Aim for \$125 so there is a little room\./);
});

test('7. "your 3 things to do get you there" only when one of them pays debt down', () => {
  const p = between();
  assert.ok(!nextMoves(p, NOW).some(m => m.pays));
  assert.match(
    focus(p, NOW, 'debt').line,
    /On minimums for now\. These dates move up as soon as money is left over\.$/
  );
  Object.assign(p.a, { work: 'job', pay_every: 'month', pay_amt: 6000, autopay: 'yes' });
  p.accounts[1].bal = 4000;
  assert.match(focus(p, NOW, 'debt').line, /Your 3 things to do get you there\.$/);
});

test('8. work optional: one age when they agree, growth alone said plainly, retire_age scored by the monthly', () => {
  const p = between(),
    line = focus(p, NOW, 'work').line;
  // The plan (age 64) and growth alone (age 67) are three years apart, so the line says which one is growth alone.
  // (68 and 72 before the health part was counted for the age the plan really gets there: Eli, answer to 682.)
  assert.match(line, /work becomes optional around age 64,/);
  assert.match(
    line,
    /Nothing is going in right now, so today's pace is growth alone: age 67\. Stopping at 45 needs \$1,874/
  );
  assert.ok(!/At today's pace/.test(line));
  const ret = { monthly: 0, need: 900, stop: 50, fiAge: 60.2 };
  assert.equal(
    paceLine(ret, 60),
    ' Nothing is going in right now, so this is growth alone. Stopping at 50 needs $900 a month.'
  );
  assert.equal(paceLine({ ...ret, monthly: 300 }, 60), '');
  assert.equal(paceLine({ ...ret, monthly: 300 }, 57), " At today's pace: age 60.");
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
  assert.match(netWorth(p).how, /\$29,000 owed - \$7,500 your business/);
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

test('10b. a business debt you pay yourself: its minimum is in your month, its balance stays with the business', () => {
  const p = between(),
    before = {
      min: minimums(p).v,
      left: leftOver(p).v,
      nw: netWorth(p).v,
      rw: candidates(p, NOW).find(m => m.id === 'runway'),
    };
  assert.ok(!mineToPay(p).length, 'the business pays its own debts unless told');
  p.debts.find(d => d.id === 'b5000').payer = 'me';
  const due = minimumOf(p.debts.find(d => d.id === 'b5000'));
  assert.ok(due > 0);
  assert.equal(minimums(p).v, before.min + due);
  assert.match(minimums(p).how, /the business owes it, you pay it/);
  assert.ok(Math.abs(leftOver(p).v - (before.left - due)) < 0.01);
  assert.equal(netWorth(p).v, before.nw);
  assert.ok(candidates(p, NOW).find(m => m.id === 'runway').stops < before.rw.stops + 0.01);
  // You pay it, so it has its place in the payoff order and a date like any debt you pay (Dec 13 2026). The debt
  // payments ratio counts its minimum.
  assert.ok(debtPlan(p, NOW).debts.some(d => d.id === 'b5000'));
  const only = between();
  only.debts = only.debts.filter(d => d.biz);
  Object.assign(only.a, { work: 'job', pay_every: 'm', pay_amt: 4000 });
  const dti = q => ratios(q, NOW).find(r => r.id === 'debt');
  assert.equal(dti(only).v, 0);
  only.debts[0].payer = 'me';
  assert.ok(dti(only).v > 0);
  assert.match(profile(p, data, NOW).groups.find(x => x.id === 'biz').rows[0].help, /You pay it for now$/);
});

test('11. Profile: every answer in its group, the business apart, assumed numbers said, things to check on top', () => {
  const p = between(),
    pr = profile(p, data, NOW),
    g = id => pr.groups.find(x => x.id === id);
  assert.deepEqual(pr.groups.map(x => x.title).slice(0, 8), [
    'About you',
    'Money in',
    'Spending',
    'What you owe',
    'What you have',
    'Your business',
    'Goals',
    'After work stops',
  ]);
  assert.equal(g('you').sum, '27 \u00b7 Just me \u00b7 Between jobs \u00b7 1 not answered yet');
  assert.match(g('in').sum, /^\$3,000 a month/);
  assert.match(g('spend').sum, /^\$2,716 a month/);
  assert.match(g('owe').sum, /^5 debts, \$29,000/);
  assert.equal(g('have').sum, '3 accounts, $67,000');
  assert.equal(g('biz').sum, '$0 in its accounts, $7,500 it owes');
  assert.equal(g('later').sum, 'Work optional at 45 \u00b7 3 not answered yet');
  // Every question the plan asks, at every level, is a line somewhere on the page.
  const asked = [1, ...laterLevels(data)]
      .flatMap(l => answers(p, data, l))
      .filter(x => x.q.type !== 'ledger' && !x.q.covers),
    shown = pr.groups.flatMap(x => x.rows.map(r => r.to));
  for (const q of asked) assert.ok(shown.includes(`q/${q.key}?from=profile`), `${q.key} is not on Profile`);
  // The business cards are in their own group and nowhere else.
  assert.deepEqual(
    g('biz').rows.map(r => r.value),
    ['$5,000', '$2,000', '$500']
  );
  assert.ok(!g('owe').rows.some(r => /open=b/.test(r.to)));
  // Business cards are numbered on their own, and each says who pays it.
  assert.deepEqual(
    g('biz').rows.map(r => r.label),
    ['Business card #1', 'Business card #2', 'Business card #3']
  );
  assert.match(g('biz').rows[0].help, /The business pays it$/);
  // Every line has a short label of two to four plain words; the question itself is kept for Change.
  for (const q of data.questions) {
    const n = (q.short ?? '').split(' ').length;
    assert.ok(n >= 2 && n <= 4, `${q.id}: a short label of 2 to 4 words`);
  }
  const ageRow = g('you').rows.find(r => r.to === 'q/age?from=profile');
  assert.deepEqual([ageRow.label, ageRow.ask], ['Your age', 'How old are you?']);
  // What goes to retirement from pay, and the match, sit with the pay.
  const working = between();
  Object.assign(working.a, { work: 'job', pay_every: 'm', pay_amt: 4000, retire_monthly: 200, match: 'yes' });
  const tax = profile(working, data, NOW)
    .groups.find(x => x.id === 'tax')
    .rows.map(r => r.to);
  for (const k of ['retire_monthly', 'match']) assert.ok(tax.includes(`q/${k}?from=profile`), k);
  // A rate or a minimum nobody typed says so, next to the number.
  const [promo, norate] = g('owe').rows;
  assert.equal(promo.label, 'Credit card #1');
  assert.equal(promo.help, '0% until May 2027, then 24% assumed \u00b7 minimum $70 a month assumed');
  assert.equal(norate.help, '24% assumed \u00b7 minimum $60 a month assumed');
  assert.ok(promo.assumed && norate.assumed);
  assert.equal(g('owe').rows[2].help, '3.5% \u00b7 minimum $77 a month assumed');
  p.debts[1].rate = 0.199;
  p.debts[1].min = 55;
  const typed = profile(p, data, NOW).groups.find(x => x.id === 'owe').rows[1];
  assert.equal(typed.help, '19.9% \u00b7 minimum $55 a month');
  assert.ok(!typed.assumed);
  // How sure, and where Change goes: the question itself, or the one line of the list.
  const age = g('later').rows[0];
  assert.deepEqual([age.value, age.sure, age.to], ['45', 'guess', 'q/retire_age?from=profile']);
  assert.equal(promo.to, 'q/debts?from=profile&open=promo');
  assert.ok(g('you').rows.some(r => r.open && r.value === 'Not answered yet'));
  assert.deepEqual(g('owe').more, ['Add or remove a debt', 'q/debts?from=profile']);
  // Things to check come from the audit, each with the place to fix it.
  assert.equal(pr.check.n, audit(between(), data, NOW).todo.length);
  assert.match(pr.check.title, /^\d+ things to check$/);
  const after = pr.check.todo.find(t => /the rate after the 0% ends/.test(t.label));
  assert.equal(after.to, 'q/debts?from=profile&open=promo');
  assert.ok(pr.check.todo.every(t => t.to && !/from=plan/.test(t.to)));
});

test('12. the five places are the whole layout: every screen is in exactly one of them', () => {
  assert.deepEqual(
    PLACES.map(x => x.name),
    ['Today', 'My money', 'Plan', 'What if', 'Me']
  );
  const of = id => PLACES.find(x => x.id === id).lines.map(l => l[0]);
  // My money is the one place facts are changed; Plan is what they add up to; What if changes nothing.
  assert.deepEqual(of('money'), [
    'call',
    'gather',
    'docs',
    'in',
    'paycheck',
    'out',
    'owe',
    'have',
    'life',
    'actual',
    'checkin',
  ]);
  assert.deepEqual(of('results'), [
    'path',
    'progress',
    'finish',
    'onepage',
    'valuesplan',
    'tasks',
    'ratios',
    'statements',
    'taxview',
    'later',
    'markets',
    'charts',
    'math',
  ]);
  assert.deepEqual(of('try'), ['whatif', 'sims', 'calc', 'cards', 'joy']);
  assert.deepEqual(of('me'), ['profile', 'values', 'share', 'skills', 'quiz', 'export', 'settings', 'glossary']);
  // No screen is in two places, and each one finds its place.
  const all = PLACES.flatMap(x => x.lines.map(l => l[0]));
  assert.equal(new Set(all).size, all.length);
  for (const x of PLACES) for (const [to] of x.lines) assert.equal(placeOf(to), x.id);
  assert.equal(placeOf('plan'), 'plan');
  assert.equal(placeOf('q'), null);
  // Help stays in the menu, outside the five.
  const help = MENU.open.map(l => l[0]);
  assert.ok(help.some(to => to.startsWith('mailto:')) && help.includes('../game/privacy.html'));
  // Every simulator has a group, so each one lands under Calculators.
  const sims = JSON.parse(readFileSync(new URL('../data/sims.json', import.meta.url), 'utf8')).sims;
  assert.ok(sims.length && sims.every(s => s.group && s.title && s.id));
});

// The browser in small: the pages opened, one after another, and the one on screen.
test('Back goes to the screen a page was opened from, never into a question that already handed you back', () => {
  const pages = [];
  let at = -1;
  const open = (...routes) =>
    routes.forEach(r => {
      pages.length = at + 1;
      pages.push(r);
      at += 1;
      arrived(r);
    });
  globalThis.history = {
    get length() {
      return pages.length;
    },
    back: () => arrived(pages[(at -= 1)]),
  };
  globalThis.location = {
    set hash(to) {
      open(to.replace('#/', ''));
    },
  };
  const backTo = () => (back(), pages[at]);
  try {
    // The one-page plan from the map; then the same with a question answered there on the way.
    open('plan', 'path', 'onepage');
    assert.equal(backTo(), 'path');
    open('onepage', 'q/filing', 'onepage');
    assert.equal(backTo(), 'path');
    // Statements from Goals and life, itself opened from Today: two taps on Back walk the same way out.
    open('plan', 'life', 'statements', 'q/home', 'statements');
    assert.equal(backTo(), 'life');
    assert.equal(backTo(), 'plan');
  } finally {
    delete globalThis.history;
    delete globalThis.location;
  }
});
