// SPDX-License-Identifier: AGPL-3.0-only
// What to gather: the list is made from the plan, a line ticks itself when its numbers are in, and the person's own
// ticks ("I have it", "Not for me") are kept. Made-up people only.
import test from 'node:test';
import assert from 'node:assert/strict';
import { gather, gatherText } from '../js/math/docs/gather.js';
import { CLIENTS } from './clients.js';

const base = () => ({
  a: { work: ['job'], couple: 'no', health: 'job', pay_amt: 4000 },
  st: { pay_amt: 'close' },
  debts: [
    { id: 'c1', kind: 'card', inst: 'Chase' },
    { id: 's1', kind: 'student', bal: 18000, rate: 0.055, min: 190 },
  ],
  accounts: [
    { id: 'k1', kind: 'k401', rough: true, bal: 20000 },
    { id: 'ch', kind: 'checking', bal: 900 },
  ],
});
const ids = g => g.items.map(i => i.id);

test('the list comes from the plan: a line for each card, loan and investing account, and none for checking', () => {
  const g = gather(base());
  assert.deepEqual(ids(g), ['bank', 'debt:c1', 'debt:s1', 'acct:k1', 'stub', 'match', 'health', 'tax', 'credit']);
  assert.match(g.items[1].what, /^Card statement: Chase/);
  assert.equal(g.items[2].what, 'Loan statement: Student loan ($18,000)'); // no nickname: the balance tells two apart
  // Every line says what it is for, where to find it, and where it goes in.
  assert.ok(g.items.every(i => i.why.length > 20 && i.find.length > 20 && i.to));
  assert.match(g.items[1].to, /^q\/debts\?from=gather&open=c1$/);
});

test('a line ticks itself when the plan holds what the paper gives', () => {
  const p = base(),
    done = () =>
      gather(p)
        .items.filter(i => i.done)
        .map(i => i.id);
  assert.deepEqual(done(), ['debt:s1']); // the loan has its balance, rate and payment
  Object.assign(p.debts[0], { bal: 2400, rate: 0.27, min: 75 });
  p.accounts[0].rough = false;
  p.st.pay_amt = 'exact';
  p.a.match = 'none';
  p.a.deductible = 1500;
  p.months = { '2026-09': {}, '2026-10': {}, '2026-11': {} };
  assert.deepEqual(done(), ['bank', 'debt:c1', 'debt:s1', 'acct:k1', 'stub', 'match', 'health']);
  // A card paid in full needs only its balance. A guess does not count.
  p.debts[0] = { id: 'c1', kind: 'card', pif: true, bal: 300 };
  assert.ok(done().includes('debt:c1'));
  p.debts[0].rough = true;
  assert.ok(!done().includes('debt:c1'));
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
  assert.equal(by('debt:s1').na, false, 'a line that ticked itself is never "not for me"');
  assert.deepEqual([g.got, g.of], [2, 8]);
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
  assert.equal(text[0], 'Before our call, please have these ready:');
  assert.equal(text.length, 1 + 6);
  assert.match(text[1], /^1\. Bank statements, the last 3 months\. .+ Where: /);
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
