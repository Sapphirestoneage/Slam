// SPDX-License-Identifier: AGPL-3.0-only
// Every kind of client gets a one-page plan whose numbers add up and agree with each other. The clients are made up
// (test/clients.js). A new kind of client goes there, and every rule below runs on it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CLIENTS } from './clients.js';
import { settle } from '../js/math/core/guess.js';
import { settleIncome } from '../js/math/core/income.js';
import { onePage, pieces } from '../js/math/plan/onepage.js';
import { candidates } from '../js/math/today/moves.js';
import { goalPlans } from '../js/math/plan/goalplans.js';
import { takeHome, leftOver, netWorth, savingsRate } from '../js/math/core/picture.js';
import { retirement } from '../js/math/retire/retire.js';
import { fourNumbers } from '../js/math/today/today.js';
import { ratios } from '../js/math/plan/ratios.js';
import { setAside, taxOn } from '../js/math/tax/tax.js';

const NOW = new Date(2026, 11, 25),
  data = JSON.parse(readFileSync(new URL('../data/questions.json', import.meta.url), 'utf8')),
  get = (id, a = {}) => {
    const p = structuredClone(CLIENTS.find(c => c.id === id).plan);
    Object.assign(p.a, a);
    return settle(settleIncome(p));
  },
  dollars = s => Number((/\$([\d,]+)/.exec(s)?.[1] ?? '0').replace(/,/g, '')),
  move = (p, id) => candidates(p, NOW).find(m => m.id === id);
const each = fn => CLIENTS.forEach(c => fn(get(c.id), c.id));

test('every client has a page: a bottom line, five numbers, something to do, and no broken words', () => {
  each((p, id) => {
    const o = onePage(p, NOW),
      text = JSON.stringify(o);
    assert.ok(o.line.length > 40, id);
    assert.equal(o.top.length, 5, id);
    assert.ok(o.steps.length >= 1 && o.steps.length <= 5, id);
    assert.ok(
      o.steps.every(s => s.title && s.when && s.why),
      id
    );
    assert.doesNotMatch(text, /NaN|undefined|Infinity|\$\?/, id);
    assert.doesNotMatch(text, /\b(little|big) e\b|Big e/i, `${id}: the page is for people who never opened the app`);
  });
});

test('the month and the net worth add up, to the dollar', () => {
  each((p, id) => {
    if (id === 'blanks') return; // lines with no amount: nothing adds up yet, each row says what it needs (inputs.test.js)
    const o = onePage(p, NOW),
      sum = rows => rows.slice(0, -1).reduce((s, r) => s + r[1], 0);
    assert.ok(Math.abs(sum(o.month) - o.month.at(-1)[1]) <= 1, `${id}: month ${sum(o.month)} ${o.month.at(-1)[1]}`);
    assert.ok(Math.abs(o.month.at(-1)[1] - leftOver(p).v) <= 1, id);
    assert.ok(Math.abs(sum(o.worth) - netWorth(p).v) <= 1, `${id}: worth`);
  });
});

test('no dollar is asked for twice: what starts now never asks for more than is left over', () => {
  each((p, id) => {
    const left = Math.max(0, leftOver(p).v),
      now = candidates(p, NOW).filter(m => !m.waits),
      goals = goalPlans(p, NOW).filter(g => g.fits && !g.starts),
      heavy = now.some(m => m.id === 'heavy' && m.pays),
      asks =
        (heavy ? left : 0) +
        goals.reduce((s, g) => s + g.monthly, 0) +
        now.filter(m => ['invest', 'spare'].includes(m.id)).reduce((s, m) => s + dollars(m.title), 0);
    assert.ok(asks <= left + 1, `${id}: asks for ${asks} of ${left}`);
  });
});

test('one date for one thing: a step and the dates ahead agree', () => {
  each((p, id) => {
    const o = onePage(p, NOW),
      full = o.dates.find(d => d[0] === 'Full emergency fund saved'),
      step = [...o.steps, ...o.then].find(s => /^Build your emergency fund/.test(s.title));
    if (full && step) assert.ok(step.when.endsWith(full[1]), `${id}: ${step.when} and ${full[1]}`);
  });
});

test('every missing piece opens a question that is there for this person, and answering all of them fills the page', () => {
  each((p, id) => {
    for (const x of pieces(p).filter(y => !y.ok && y.to !== 'actual')) {
      const key = /^q\/(\w+)\?from=onepage$/.exec(x.to)?.[1];
      assert.ok(
        data.questions.some(q => q.id === key),
        `${id}: ${x.label} goes to ${x.to}`
      );
    }
  });
  const p = get('cards', {
    yearly: 2400,
    disability: 'yes',
    will: 'no',
    proxy: 'no',
    goal_kind: 'none',
    pension: 'no',
  });
  Object.assign(p.a, { filing: 'single', state: 'NYC' });
  const o = onePage(p, NOW);
  assert.equal(o.have, o.of);
  assert.match(o.tax, /The next dollar is taxed at/);
});

test('pay with no tax taken out: the tax comes off first, and there is a step for it', () => {
  const p = get('freelancer'),
    t = setAside(p);
  // $6,200 a month is $74,400 a year of self-employment pay, taxed on its own.
  const year = taxOn({ gross: 74400, filing: 'single', selfEmployed: true, age: 34 }).total;
  assert.equal(t.month, Math.ceil(year / 12 / 25) * 25);
  assert.equal(takeHome(p).v, 6200 - t.month);
  assert.match(move(p, 'taxpot').title, /^Move \$[\d,]+ a month into its own account for taxes$/);
  const out = get('freelancer', { tax_aside: 'yes' });
  assert.equal(takeHome(out).v, 6200);
  assert.equal(move(out, 'taxpot'), undefined);
});

test('a home with help: the gift and the cash above the cushion come off before the monthly amount', () => {
  const g = goalPlans(get('home-buyer'), NOW)[0];
  assert.equal(g.help, 100000);
  assert.ok(g.mine > 0 && g.fits);
  // The home in a year: 150,000 x 1.01638 = 152,456.86 (math/plan/rises.js), so $152,460.
  assert.ok(Math.abs(g.monthly * 12 - (152460 - g.help - g.mine)) < 130);
  assert.equal(goalPlans(get('home-buyer', { goal_help: 0 }), NOW)[0].fits, false);
});

test('a goal waits for the high-interest debt', () => {
  const g = goalPlans(get('cards', { goal_kind: 'travel', goal_amt: 6000, goal_when: 'y2' }), NOW)[0];
  assert.ok(g.starts > 0 && g.starts < 24);
  // The trip in two years: 6,000 x 0.98927^2 = 5,871.94 (math/plan/rises.js), so $5,870.
  assert.equal(g.monthly, Math.ceil(5870 / (24 - g.starts) / 10) * 10);
});

test('retired: no retirement date and no saving-up measures, but the share taken from savings', () => {
  const p = get('retired'),
    o = onePage(p, NOW);
  assert.equal(o.retire, null);
  assert.ok(!o.dates.some(d => /Work optional/.test(d[0])));
  assert.equal(o.top[3].value, '1.8%'); // $400 x 12 / $260,000
  assert.ok(!ratios(p).some(r => ['save', 'retrate', 'retire'].includes(r.id)));
});

test('a card paid in full is no debt, and a mortgage does not set the debt-free date', () => {
  const date = id => fourNumbers(get(id), NOW)[2].value;
  assert.equal(date('high-spender'), 'No debt');
  assert.equal(date('near-retired'), 'Only the mortgage');
  assert.equal(date('couple-kids'), 'Dec 2031'); // the car
});

test('spending with no name on it is a step, and never counted as a pass on housing or wants', () => {
  assert.equal(move(get('high-spender'), 'whereto').title, 'Find where $1,900 a month goes');
  for (const id of ['housing', 'needs', 'wants', 'back'])
    assert.equal(ratios(get('unsure')).find(r => r.id === id).ok, null);
});

test('a gap too big to trim says so, and a month that is short gets no dates', () => {
  const p = get('negative');
  assert.match(move(p, 'freeup').why, /nfcc\.org/);
  assert.equal(move(p, 'invest'), undefined);
  assert.deepEqual(onePage(p, NOW).dates, []);
});

test('life insurance: an amount, a check on cover through work, and nothing once it is enough', () => {
  assert.match(move(get('one-income'), 'life').title, /about \$700,000/);
  assert.match(move(get('couple-kids'), 'life').title, /at work is enough/);
  assert.equal(move(get('one-income', { life: 'yes', life_amt: 1000000 }), 'life'), undefined);
});

test('on pace with money left over: it still gets a job. Moving out short: the plan says by how much', () => {
  assert.match(move(get('spark'), 'spare').why, /moves work optional from about age/);
  // By hand: $550 left now + $400 to family, over in Oct 2027 - ($1,500 - $200) for the place, two years on = -$350.
  const out = move(get('family-home'), 'moveout');
  assert.equal(out.title, 'Raise your pay by $350 a month before you move out');
  assert.match(out.why, /\$350 short, with the \$400 a month of debt payments done by then/);
});

test('while the cushion fills, investing goes only as far as the match', () => {
  assert.match(move(get('couple-kids'), 'bige').why, /just enough at work to get the full match, and no more/);
  assert.equal(move(get('couple-kids'), 'invest').waits, true);
  assert.doesNotMatch(move(get('part-time'), 'bige')?.why ?? '', /full match/); // no match at this job
  assert.equal(onePage(get('cards'), NOW).steps[0].title, 'Raise your 401(k) to the full match');
});

// SLAM-NIGHT-1: the age asked for, and a savings rate that is only possible so far.
test('the plan gets there sooner than asked: it says so; "To stop at X" shows only when the plan falls short', () => {
  const row = (p, start) => onePage(p, NOW).retire.find(r => r[0].startsWith(start));
  const early = get('blanks');
  for (const x of [...early.debts, ...early.accounts]) x.bal ??= 0;
  early.a.retire_age = 67; // the plan reaches work optional at about 60
  const age = Math.round(retirement(early, NOW).planAge),
    said = `This plan gets there about ${67 - age} years sooner.`;
  assert.deepEqual(row(early, 'You asked'), ['You asked for 67.', said]);
  assert.equal(row(early, 'To stop at'), undefined);
  early.a.retire_age = 40; // sooner than the plan can do
  assert.equal(row(early, 'You asked'), undefined);
  assert.match(row(early, 'To stop at 40')[1], /^\$[\d,]+ a month$/);
});

// $6,283 comes in and $1,279 is left: 1,279 / 6,283 = 20%. With $300 a month to retirement before pay lands:
// (300 + 1,279) / (6,283 + 300) = 24% is possible, and 300 / 6,583 = 5% is going in. Once the person says they put
// the $1,279 away each month, all of it is going in and the rate stands as it is.
test('the savings rate says what is going in and what is only possible', () => {
  const p = get('blanks');
  for (const x of [...p.debts, ...p.accounts]) x.bal ??= 0;
  const row = q => onePage(q, NOW).health.find(r => r.label === 'Savings rate'),
    tile = q => onePage(q, NOW).top.find(t => t.label === 'Savings rate'),
    all = q => ratios(q).find(r => r.id === 'save');
  assert.equal(Math.round(leftOver(p).v), 1279);
  assert.deepEqual([savingsRate(p).say, savingsRate(p).sure], ['20% is possible', false]);
  assert.deepEqual(
    [row(p).show, row(p).ok, all(p).show, all(p).ok],
    ['20% is possible', null, '20% is possible', null]
  );
  assert.deepEqual(
    [tile(p).value, tile(p).sub],
    ['20%', 'is possible, if what is left over goes to your high-interest debt']
  );
  p.a.retire_monthly = 300;
  assert.equal(savingsRate(p).say, '5% going in, 24% is possible');
  assert.deepEqual([row(p).show, row(p).ok], ['5% going in, 24% is possible', null], 'no "on target" for a part');
  // The tile leads with what goes in, as the other screens do.
  assert.deepEqual(
    [tile(p).value, tile(p).sub],
    ['5%', 'is going in now. 24% is possible, if what is left over goes to your high-interest debt']
  );
  p.a.save_now = 1279;
  assert.deepEqual([savingsRate(p).say, row(p).show, row(p).ok], ['24%', '24%', true]);
  assert.equal(tile(p).sub, 'of what you earn is saved');
  assert.equal(savingsRate(p).iff, '', 'once all of it goes in, no screen heads the rate with an "if"');
});
