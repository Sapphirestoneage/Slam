// SPDX-License-Identifier: AGPL-3.0-only
// The dollar tags of the client cycle against the rest of the plan: one figure in one place, a blank that is never a
// zero, a month that is short, months without pay, someone retired, and two people. Made-up people only. Every sum is
// worked by hand in the comment above it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CLIENTS } from './clients.js';
import { worthOf, topByDollars, ownPay, rides, gatherWorth } from '../js/math/today/worth.js';
import { foundFrom, found, foundBy } from '../js/math/money/found.js';
import { candidates } from '../js/math/today/moves.js';
import { restingCash } from '../js/math/core/debt.js';
import { gather, gatherRanked } from '../js/math/docs/gather.js';
import { sized } from '../js/math/today/todo.js';
import { five } from '../js/math/today/five.js';
import { CALCS } from '../js/math/plan/depth.js';
import { taxes, setAside } from '../js/math/tax/tax.js';
import { takeHome } from '../js/math/core/picture.js';
import { recap, agenda, askNext } from '../js/math/people/coach.js';
import { finish } from '../js/math/people/finish.js';
import { checkin, snapshot } from '../js/math/plan/outlook.js';

const data = JSON.parse(readFileSync(new URL('../data/questions.json', import.meta.url), 'utf8')),
  NOW = new Date('2026-12-26T12:00:00Z'),
  client = id => structuredClone(CLIENTS.find(c => c.id === id).plan),
  move = (p, id) => candidates(p, NOW).find(m => m.id === id),
  tag = (p, id) => worthOf(p, move(p, id), NOW),
  money = v => `$${Math.round(v).toLocaleString('en-US')}`,
  hassle = p => Object.fromEntries((CALCS.hassle(p, NOW).rows ?? []).map(r => [r[0], r[1]]));

test('one figure, one place: a tag says what the same thing says on its own screen, on every made-up client', () => {
  let cash = 0,
    cards = 0,
    tax = 0;
  for (const c of CLIENTS) {
    const p = c.plan,
      moves = candidates(p, NOW);
    for (const m of moves) {
      const w = worthOf(p, m, NOW);
      if (m.id === 'hysa') {
        // High-yield savings: the thing to do and the chores card (Return on Hassle).
        assert.ok(
          hassle(p)['Move resting cash to a high-yield savings account'].startsWith(`${money(w.v)} a year`),
          c.id
        );
        cash += 1;
      }
      if (m.id === 'heavy' && w) {
        // High-interest debt: twelve of the months the five numbers show, when that debt is the only one.
        const row = five(p, NOW).find(r => r.id === 'debt'),
          one = p.debts.filter(d => d.rate >= 0.08).length === 1 && row.state !== 'wait';
        if (one) assert.equal(row.value, `${money(w.v / 12)}/mo`, c.id);
        cards += one ? 1 : 0;
      }
      if (m.id === 'taxpot') {
        // Money set aside for tax: twelve of the months the tax view and the plan leave out.
        assert.equal(w.v, setAside(p).month * 12, c.id);
        tax += 1;
      }
      // Nothing reads as "about $0", and no rate shows its rounding error.
      if (w) assert.doesNotMatch(`${w.line} ${w.how}`, /\$0\b|\d\.\d{3,}%|NaN|undefined|Infinity/, `${c.id} ${m.id}`);
    }
    // The match page and the match to raise: the same dollars.
    const paper = gatherWorth(p, gatherRanked(p, NOW).items).find(i => i.id === 'match' && !i.done),
      mv = moves.find(m => m.id === 'match');
    if (paper && mv) assert.equal(paper.tag?.v, worthOf(p, mv, NOW)?.v, c.id);
  }
  assert.ok(cash >= 10 && cards >= 3 && tax >= 1, `${cash} savings, ${cards} cards and ${tax} tax pairs were compared`);
});

test('five by hand: the card, the match, the savings, the tax and the gap', () => {
  // cards: $2,300 at 29% is $667 a year. Some of the match, so what is missing: $55,900 x 2.4% = $1,341.60.
  assert.equal(tag(client('cards'), 'heavy').v, 667);
  assert.equal(tag(client('cards'), 'match').line, 'About $1,342 a year');
  // one-income: "not sure" if there is a match. A whole common one: $69,600 x 3% = $2,088, said as "could be".
  assert.equal(tag(client('one-income'), 'match').line, 'Could be about $2,088 a year');
  assert.match(tag(client('one-income'), 'match').how, /3% of pay\. \$69,600 x 3% = \$2,088\. A guess until/);
  // freelancer: $13,200 at under 1%, less a month of what goes out ($4,346) = $8,854, in hundreds $8,800 x 3.5% = $308.
  assert.deepEqual([restingCash(client('freelancer'), NOW).v, tag(client('freelancer'), 'hysa').v], [8800, 308]);
  // Tax nobody takes out: $1,300 a month x 12 = $15,600.
  assert.equal(tag(client('freelancer'), 'taxpot').line, 'Protects $15,600');
  // negative: short $1,518 a month x 12 = $18,216 a year.
  assert.equal(tag(client('negative'), 'freeup').v, 18216);
  // home-buyer: their own high-yield account pays 4%. $9,000 less $3,100 going out = $5,900 x 4% = $236.
  assert.equal(tag(client('home-buyer'), 'hysa').v, 236);
  assert.equal(tag(client('home-buyer'), 'hysa').est, false); // the rate is theirs, not a typical one
});

test('cash that is being spent does not earn a year of interest', () => {
  // no-income: $41,600 can move, and $2,450 more goes out than comes in each month. What is still there at the start of
  // each month: $41,600 x 12 less $2,450 x (0 + 1 + ... + 11 = 66) = $337,500, an average of $28,125. x 3.5% = $984.
  const p = client('no-income');
  assert.deepEqual([restingCash(p, NOW).v, tag(p, 'hysa').v], [41600, 984]);
  assert.match(tag(p, 'hysa').how, /as the months draw it down/);
  // retired: the $400 a month comes out of $260,000 invested (1.8% a year, under 4%), so the savings stay where they are.
  // $51,500 x 3.5% = $1,802.50.
  assert.equal(tag(client('retired'), 'hysa').v, 1803);
  // Time off for 6 months from now, near-retired: $36,700 can move and all of the $3,300 that goes out comes from cash.
  // Months 1 to 6 start with 36,700, 33,400, 30,100, 26,800, 23,500, 20,200 = 170,700; then pay is back with $16,900
  // left for 6 months = 101,400. Average 272,100 / 12 = $22,675 x 3.5% = $794.
  const off = client('near-retired');
  off.stretches = [{ id: 'b', sim: 'break', title: 'Time off', x: { months: 6, back: 0 }, start: '2026-12' }];
  assert.deepEqual([restingCash(off, NOW).v, Math.round(restingCash(off, NOW).year)], [36700, 794]);
});

test('someone short each month, in months without pay or retired is told no growth', () => {
  const grows = p => candidates(p, NOW).filter(m => worthOf(p, m, NOW)?.per === 'later').length;
  for (const id of ['negative', 'no-income', 'between', 'retired', 'retired-couple'])
    assert.equal(grows(client(id)), 0, id);
  const p = client('cards');
  assert.equal(grows(p), 1);
  // It starts after the card and the emergency fund (Dec 2029, three years on): 65 - 28 - 3 = 34 years for the money.
  assert.equal(move(p, 'invest').date.getFullYear(), 2029);
  assert.equal(tag(p, 'invest').v, Math.round(875 * 12 * 1.07 ** 34));
  assert.match(tag(p, 'invest').how, /left for 34 years at 7% a year/);
  // Their own return from What if is the one used: 5% in place of 7%.
  assert.equal(tag({ ...p, assume: { realReturn: 0.05 } }, 'invest').how.includes('at 5% a year'), true);
  // No pay for six months from now: nothing is there to invest until it is back.
  p.stretches = [{ id: 'b', sim: 'break', title: 'Time off', x: { months: 6, back: 0 }, start: '2026-12' }];
  assert.equal(grows(p), 0);
  // The age to stop is behind them (66, still at work, stop age 65): no year of growth to 65.
  assert.equal(worthOf({ a: { age: 66 } }, { id: 'invest', title: 'Invest $100 more a month', date: NOW }, NOW), null);
  // A date that waits for an amount: no years to count, so no figure.
  assert.equal(
    worthOf(client('cards'), { id: 'invest', title: 'Then invest $875 a month', waits: true, date: null }, NOW),
    null
  );
});

test('two people: the match and disability cover are about one pay, never the household', () => {
  // couple-kids: $3,300 every two weeks is $7,150 a month, and the partner's $2,200 is $4,767. One pay: $85,800 a year.
  const p = client('couple-kids');
  assert.equal(Math.round(ownPay(p)), 85800);
  p.a.match = 'unsure';
  assert.equal(tag(p, 'match').v, 2574); // $85,800 x 3%
  // Pay before tax told as $180,000 for both: $7,150 of $11,917 take-home is 60%, so $108,000 of it is theirs.
  p.a.gross = 180000;
  assert.equal(Math.round(ownPay(p)), 108000);
  Object.assign(p.a, { filing: 'joint', state: 'NY' });
  assert.equal(Math.round(ownPay(p)), Math.round((taxes(p).gross * 7150) / takeHome(p).v));
  p.a.disability = 'no';
  assert.equal(tag(p, 'disability').line, 'Protects $108,000');
  // One rough total for a couple says nothing about whose it is: no figure, not a zero and not all of it.
  const rough = { a: { couple: 'yes', work: 'job', in_total: 9000, match: 'unsure' }, accounts: [], debts: [] };
  assert.equal(ownPay(rough), 0);
  assert.equal(worthOf(rough, { id: 'match', title: 'Find out if your job matches your 401(k)' }, NOW), null);
});

test('a 0% card is worth the interest the payment keeps off it, and cash on a debt is worth its own part', () => {
  // $7,000 at 0% until May 2027, 5 months on. The minimum alone ($70) leaves $6,650. $404 a month takes $334 x 5 =
  // $1,670 more off: x 24% after the 0% = $401 a year. $1,400 a month clears it: $6,650 x 24% = $1,596.
  const p = {
      a: { age: 27 },
      accounts: [],
      debts: [{ id: 'c', kind: 'card', bal: 7000, rate: 0, promo: true, promoEnd: '2027-05' }],
    },
    pay = (n, pays = true) =>
      worthOf(p, { id: 'promo-c', title: `Pay $${n} a month on the 0% card ($7,000)`, pays }, NOW);
  assert.equal(pay('404').v, 401);
  assert.equal(pay('1,400').v, 1596);
  assert.equal(pay('0', false).v, 1596); // nothing spare: what it costs a year once the 0% ends
  // $4,000 of cash on an $8,000 card at 25%: a year of interest on the $4,000 is $1,000, not on the $8,000.
  const q = { a: {}, accounts: [], debts: [{ id: 'd', kind: 'card', bal: 8000, rate: 0.25 }] };
  assert.equal(worthOf(q, { id: 'heavy', pays: true, title: 'Put $4,000 of your cash on the card now' }, NOW).v, 1000);
  assert.equal(worthOf(q, { id: 'heavy', pays: true, title: 'Pay off the card ($8,000, 25%) first' }, NOW).v, 2000);
});

test('what a paper protects: retirement accounts go to a name on them, the will has the rest', () => {
  // single-parent: $19,000 in the retirement account. Net worth $19,400, so the will decides $400.
  const p = client('single-parent');
  assert.equal(tag(p, 'benef').line, 'Protects $19,000');
  assert.equal(worthOf(p, { id: 'will', title: 'Write a will' }, NOW).v, 400);
  assert.equal(worthOf(p, { id: 'proxy', title: 'Name someone to decide for you' }, NOW), null); // no money in it
  // A retirement account with no amount yet: nothing is claimed about it.
  p.accounts.find(x => ['k401', 'roth', 'ira'].includes(x.kind)).bal = null;
  assert.equal(worthOf(p, { id: 'benef', title: 'Name beneficiaries on your accounts' }, NOW), null);
});

test('dollars that come once and dollars that come every year are never added up as one', () => {
  const p = client('cards');
  p.st = { spend_food: 'guess' };
  p.debts = [{ id: 'c', kind: 'card', bal: 7400, st: { bal: 'guess' } }]; // no rate typed: 24% stands in
  // The balance: $7,400 x 25% = $1,850 once. The rate: $7,400 x 24% x 25% = $444 a year.
  assert.equal(rides(p, 'debts:c').line, 'Up to $1,850, plus $444 a year, rides on it');
  // One rough total stands in for a group nobody split yet: nothing more rides on the group.
  assert.equal(rides({ a: { in_total: 5000, spend_total: 3000 }, st: {} }, 'spend_food'), null);
  assert.ok(rides({ a: { in_total: 5000 }, st: {} }, 'spend_food').v > 0);
});

test('a paper never says "it barely moves your plan" beside its dollars', () => {
  for (const c of CLIENTS)
    for (const i of gatherWorth(c.plan, gatherRanked(c.plan, NOW).items))
      if (i.score === 0) assert.equal(i.tag, null, `${c.id} ${i.id}`);
  // Pay and spending told as one rough total each: the stub and the bank statement carry the dollars of those guesses.
  const p = { a: { work: 'job', in_total: 5000, spend_total: 3000 }, st: { in_total: 'guess', spend_total: 'guess' } },
    by = Object.fromEntries(gatherWorth(p, gather(p).items).map(i => [i.id, i.tag?.v]));
  // $5,000 x 25% x 12 = $15,000. $3,000 x 25% x 12 = $9,000.
  assert.deepEqual([by.stub, by.bank], [15000, 9000]);
});

test('money found holds only what the tap makes true', () => {
  const p = client('negative'),
    adds = (q, m) => foundFrom(q, m, NOW);
  // "I am paying extra" on a debt, or closing a gap: it comes in over the months ahead, so nothing is added.
  assert.equal(adds(client('cards'), move(client('cards'), 'heavy')), null);
  assert.equal(adds(p, move(p, 'freeup')), null);
  // Finding out if there is a match brings in nothing yet. Raising it to the full match does.
  assert.equal(adds(client('one-income'), move(client('one-income'), 'match')), null);
  assert.equal(adds(client('cards'), move(client('cards'), 'match')).v, 1342);
  // A card paid from cash today stops costing its interest: $1,500 x 22% = $330 a year. The button says "I did this".
  const q = client('spark');
  q.accounts = [{ id: 's', kind: 'savings', bal: 60000 }];
  q.debts = [{ id: 'd', kind: 'card', bal: 1500, rate: 0.22 }];
  const pay = move(q, 'heavy');
  assert.match(pay.title, /now, from cash above your full emergency fund$/);
  assert.equal(pay.did, undefined);
  assert.deepEqual([adds(q, pay).v, adds(q, pay).per], [330, 'year']);
  // A total with an estimate in it says "about", and under the fee it says how much more covers it.
  p.found = [adds(client('cards'), move(client('cards'), 'match')), foundBy('bonus', 300, NOW)];
  p.fee = 2500;
  assert.equal(
    found(p).line,
    'About $1,642 found in the first year, and about $1,342 of it comes back every year. The coaching cost $2,500: $858 more covers it.'
  );
  assert.equal(found(p).times, null);
  p.found.pop(); // only yearly money: the same dollars are not said twice
  assert.match(found(p).line, /^About \$1,342 found in the first year, and all of it comes back every year\./);
});

test('the recap and the agenda: a blank, a month that is short, and someone who lives on savings', () => {
  const blank = client('cards');
  blank.accounts[1].bal = null;
  // $1,800 in checking is known, the savings are not, and $30,700 is owed: at least -$28,900, never a finished number.
  assert.match(recap(blank, {}, NOW), /^Net worth: at least -\$28,900$/m);
  assert.match(recap(client('negative'), {}, NOW), /^Short each month: \$1,518$/m);
  assert.match(recap(client('retired'), {}, NOW), /^Out of savings each month: \$400$/m);
  const says = p => agenda(p, data, NOW).map(a => a.id);
  assert.ok(says(client('negative')).includes('short'));
  assert.ok(!says(client('retired')).includes('short')); // the plan is to spend savings: nothing to find
  assert.ok(!says(client('between')).includes('short')); // cash covers it until the next job
});

test('what changed since a check-in with an amount missing is left out, not counted from zero', () => {
  const p = client('cards'),
    then = { ...snapshot(p, NOW), at: '2026-11-26' };
  p.accounts[1].bal = null;
  p.history = [then, snapshot(p, NOW)];
  const m = checkin(p, NOW).moved;
  assert.deepEqual([m.nw, m.cash, m.owe], [null, null, 0]);
  const said = agenda(p, data, NOW).find(a => a.id === 'moved');
  assert.equal(said.title, 'Since Nov 26, 2026: net worth needs 1 amount');
  // The wrap-up says the same: no change is claimed.
  assert.equal(finish(p, NOW).lead, 'Nov 2026 to Dec 2026: net worth waits for an amount.');
  assert.deepEqual(
    finish(p, NOW).rows.map(r => r.label),
    ['What you owe', 'Invested']
  );
});

test('on a call, what the whole plan waits on is asked before any guess with dollars', () => {
  // Between jobs, and nobody knows how long the unemployment runs: that comes before the guesses, most dollars first.
  const p = client('between');
  p.sources = [{ id: 's1', kind: 'unemp', amt: 504, per: 'week', ends: 'unsure' }];
  p.st = { spend_food: 'guess', spend_home: 'guess' };
  const checks = askNext(p, data, NOW, 50).filter(x => /^Not known yet|^A guess/.test(x.why));
  // Rent $1,300 x 25% x 12 = $3,900 a year. Food $500 x 25% x 12 = $1,500.
  assert.deepEqual(
    checks.map(x => [x.to.split('?')[0], x.worth?.v]),
    [
      ['q/sources', undefined],
      ['q/spend_home', 3900],
      ['q/spend_food', 1500],
    ]
  );
});

test('the top by dollars keeps the same dollars as the cards on Today', () => {
  for (const c of CLIENTS) {
    const moves = candidates(c.plan, NOW).map(m => sized(m, NOW));
    for (const m of topByDollars(c.plan, moves, 3, NOW)) assert.equal(m.worth.v, worthOf(c.plan, m, NOW).v, c.id);
  }
});

test('the recap of a session names what changed in it, and says nothing when nothing did', () => {
  const p = client('cards');
  assert.match(
    recap(p, { changed: [{ line: 'Savings: $900 to $1,400' }] }, NOW),
    /^What we updated today:\n- Savings: \$900 to \$1,400$/m
  );
  assert.doesNotMatch(recap(p, {}, NOW), /What we updated/);
});
