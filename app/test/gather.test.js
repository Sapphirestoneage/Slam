// SPDX-License-Identifier: AGPL-3.0-only
// What to gather: the list is made from the plan, a line ticks itself when its numbers are in, and the person's own
// ticks ("I have it", "Not for me") are kept. Made-up people only.
import test from 'node:test';
import assert from 'node:assert/strict';
import { gather, gatherText, gatherRanked, lineDoc, STATUS } from '../js/math/docs/gather.js';
import { CLIENTS } from './clients.js';
import { settle } from '../js/math/core/guess.js';

const base = () => ({
  a: { work: ['job'], couple: 'no', health: 'job', pay_amt: 4000 },
  st: { pay_amt: 'close' },
  debts: [
    { id: 'c1', kind: 'card', inst: 'Chase' },
    { id: 's1', kind: 'student', bal: 18000, rate: 0.055, min: 190 },
  ],
  accounts: [
    { id: 'k1', kind: 'k401', bal: 20000 },
    { id: 'ch', kind: 'checking', bal: 900 },
  ],
});
const ids = g => g.items.map(i => i.id);

test('the list comes from the plan: one line for every card, loan and account, checking too', () => {
  const g = gather(base());
  assert.deepEqual(ids(g), [
    'bank',
    'debt:c1',
    'debt:s1',
    'acct:k1',
    'acct:ch',
    'stub',
    'match',
    'health',
    'tax',
    'credit',
  ]);
  assert.match(g.items[1].what, /^Card statement: Chase/);
  assert.equal(g.items[2].what, 'Loan statement: Student loan ($18,000)'); // no nickname: the balance tells two apart
  // Every line says what it is for, where to find it, and where it goes in.
  assert.ok(g.items.every(i => i.why.length > 15 && i.find.length > 20 && i.to));
  assert.match(g.items[1].to, /^q\/debts\?from=gather&open=c1$/);
  // A line names only what is still open on it, and how it stands.
  const by = id => g.items.find(i => i.id === id);
  assert.deepEqual(by('debt:c1').needs, ['balance', 'rate', 'minimum', 'credit limit']);
  assert.deepEqual(
    [by('debt:c1').status, by('debt:s1').status, by('acct:ch').status],
    [STATUS.no, STATUS.check, STATUS.check]
  );
  assert.deepEqual([by('debt:c1').doc, by('acct:k1').doc, by('acct:ch').doc], ['card', 'invest', 'bank']);
  // The stand-in line of a rough total is not a paper anyone has.
  const rough = base();
  rough.accounts.push({ id: 'rest-accounts', kind: 'savings', rough: true, bal: 5000 });
  assert.ok(!ids(gather(rough)).includes('acct:rest-accounts'));
});

test('a line ticks itself when the plan holds what the paper gives and the balance is confirmed', () => {
  const p = base(),
    done = () =>
      gather(p)
        .items.filter(i => i.done)
        .map(i => i.id);
  assert.deepEqual(done(), []); // the loan has its numbers, but nobody has checked them against a paper
  p.debts[1].st = { bal: 'exact' };
  assert.deepEqual(done(), ['debt:s1']);
  Object.assign(p.debts[0], { bal: 2400, rate: 0.27, min: 75, limit: 5000, st: { bal: 'exact' } });
  p.accounts[0].st = p.accounts[1].st = { bal: 'exact' };
  p.st.pay_amt = 'exact';
  p.a.match = 'none';
  p.a.deductible = 1500;
  p.months = { '2026-09': {}, '2026-10': {}, '2026-11': {} };
  assert.deepEqual(done(), ['bank', 'debt:c1', 'debt:s1', 'acct:k1', 'acct:ch', 'stub', 'match', 'health']);
  assert.equal(gather(p).items[1].status, STATUS.yes);
  // A card paid in full needs only its balance.
  p.debts[0] = { id: 'c1', kind: 'card', pif: true, bal: 300, st: { bal: 'exact' } };
  assert.ok(done().includes('debt:c1'));
  p.debts[0].st.bal = 'guess';
  assert.ok(!done().includes('debt:c1'));
});

test('what a line is worth: the most plan-moving first, and a count of those that barely move it', () => {
  const now = new Date('2026-12-26T12:00:00'),
    r = gatherRanked(base(), now);
  // A line with no balance and no rough total standing in is not counted at all, so it comes first.
  assert.equal(r.items[0].id, 'debt:c1');
  assert.match(r.items[0].worth, /^Not counted yet/);
  // With a rough total standing in for it, the dates can be worked out, and the loan's guess is what moves them.
  // Spending is told too here, or the bank statements would come first: what is left each month waits for them.
  const rough = base();
  rough.a.owe_total = 21000;
  rough.a.spend_total = 3000;
  settle(rough);
  const top = gatherRanked(rough, now).items[0];
  assert.equal(top.id, 'debt:s1');
  assert.match(top.worth, /debt-free date/);
  // No spending told at all: the bank statements come right after the line with no balance, never "a guess is fine".
  assert.equal(r.items[1].id, 'bank');
  assert.match(r.items[1].worth, /^Not counted yet: what is left each month waits for it\.$/);
  // The match page is never "it barely moves your plan" beside its dollars: it can come first on the road.
  assert.equal(r.items.find(i => i.id === 'match').worth, 'It says how much to put in at work to get all of it.');
  for (let i = 1; i < r.items.length; i++) assert.ok(r.items[i - 1].score >= r.items[i].score);
  assert.equal(r.barely, r.items.filter(i => i.score === 0 && !i.done && !i.na).length);
  assert.ok(r.barely > 0 && r.barely < r.items.length);
  // The ranking leaves the plan as it was.
  const p = base(),
    before = JSON.stringify(p);
  gatherRanked(p, now);
  assert.equal(JSON.stringify(p), before);
});

test('a line opens its own statement: the documents page gets the card, the kind and the line', () => {
  const p = base();
  assert.deepEqual(lineDoc(p, 'c1'), { card: 'bank', kind: 'card', line: 'c1', name: 'Chase Credit card' });
  assert.equal(lineDoc(p, 'k1').kind, 'invest');
  assert.equal(lineDoc(p, 'ch').kind, 'bank');
  assert.equal(lineDoc(p, 'nobody'), null);
});

test('two months of bank files: the line stays open and says how far it is', () => {
  const p = base();
  p.months = { '2026-10': {}, '2026-11': {} };
  const bank = gather(p).items[0];
  assert.equal(bank.done, false);
  assert.match(bank.why, /2 of 3 months are in/);
});

test('the person\u2019s own ticks: "I have it" counts as in, "Not for me" leaves the count', () => {
  const p = base();
  p.gather = { tax: 'have', credit: 'na', 'debt:s1': 'na' };
  const g = gather(p),
    by = id => g.items.find(i => i.id === id);
  assert.equal(by('tax').done, true);
  assert.equal(by('credit').na, true);
  assert.equal(by('debt:s1').na, true);
  p.debts[1].st = { bal: 'exact' };
  assert.equal(
    gather(p).items.find(i => i.id === 'debt:s1').na,
    false,
    'a line that ticked itself is never "not for me"'
  );
  assert.deepEqual([g.got, g.of], [1, 8]);
});

test('who is asked for what: no pay stub without a job, a partner\u2019s stub in a couple, self-employed income', () => {
  const none = { a: { work: ['between'], health: 'none' }, st: {}, debts: [], accounts: [] };
  assert.deepEqual(ids(gather(none)), ['bank', 'tax']);
  const two = base();
  Object.assign(two.a, { couple: 'yes', p_work: ['job'] });
  assert.ok(ids(gather(two)).includes('p_stub'));
  const self = { a: { work: ['self'], health: 'market' }, st: {}, debts: [], accounts: [] };
  assert.deepEqual(ids(gather(self)), ['bank', 'selfpay', 'health', 'tax']);
  // A debt that is paid off or closed, and a business debt, are not asked for.
  const gone = base();
  gone.debts[0].status = 'paid';
  gone.debts[1].biz = true;
  assert.ok(!ids(gather(gone)).some(id => id.startsWith('debt:')));
  // An empty plan still works.
  assert.deepEqual(ids(gather({})), ['bank', 'health', 'tax']);
});

test('the message to send lists only what is open, numbered, with why and where', () => {
  const p = base();
  p.gather = { tax: 'have', credit: 'na' };
  const text = gatherText(p).split('\n');
  assert.match(text[0], /^Before our call, please have these ready\. You sign in yourself: nobody needs your login/);
  assert.equal(text.length, 1 + 8);
  // Each account by its name, with only what is still open on it. The most plan-moving comes first.
  assert.equal(
    text[1].split(' Where: ')[0],
    '1. Card statement: Chase Credit card. Needed: balance, rate, minimum, credit limit.'
  );
  assert.ok(text.some(t => /Account statement: Checking \(\$900\)/.test(t)));
  assert.ok(!text.join(' ').includes('tax return'));
  const all = {
    a: { work: ['between'], health: 'none' },
    st: {},
    debts: [],
    accounts: [],
    gather: { bank: 'have', tax: 'have' },
  };
  assert.equal(gatherText(all), 'Nothing to gather: everything the plan needs is in.');
});

test('every test client gets a list, with no line asked twice', () => {
  for (const c of CLIENTS) {
    const g = gather(c.plan),
      all = ids(g);
    assert.ok(all.length >= 2 && new Set(all).size === all.length, c.id);
    assert.ok(g.got <= g.of && g.of <= all.length, c.id);
  }
});
