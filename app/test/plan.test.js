// SPDX-License-Identifier: AGPL-3.0-only
// Made-up people (no real client data) walked through the math: the numbers, the path step, and the 3 moves.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { takeHome, leftOver, netWorth, cushion, minimums, isHeavy, savingsRate } from '../js/math/core/picture.js';
import { rankGuesses } from '../js/math/today/sharpen.js';
import { retirement } from '../js/math/retire/retire.js';
import { path, currentStep } from '../js/math/today/path.js';
import { nextMoves } from '../js/math/today/moves.js';
import { steps, answered, nextOpen, holds } from '../js/flow.js';

const data = JSON.parse(readFileSync(new URL('../data/questions.json', import.meta.url)));
const NOW = new Date(2026, 11, 1);
const spend = (home, food, move, bills, fun) => ({
  spend_home: home,
  spend_food: food,
  spend_move: move,
  spend_bills: bills,
  spend_fun: fun,
});
const accts = (cash, retire, invest) => [
  { id: 'k', kind: 'checking', bal: cash },
  { id: 'r', kind: 'k401', bal: retire },
  { id: 'i', kind: 'brokerage', bal: invest },
];

// Card debt, no cushion, renting alone.
const sam = {
  a: {
    why: 'okay',
    feel: '3',
    deductible: 1000,
    age: 26,
    couple: 'no',
    work: 'job',
    dependents: ['none'],
    home: 'rent',
    pay_every: 'two_weeks',
    pay_amt: 1800,
    retire_monthly: 0,
    match: 'unsure',
    ...spend(1400, 500, 130, 200, 400),
    autopay: 'no',
    health: 'job',
    behind: 'no',
    cover: 'm1',
    accounts_done: true,
    debts_done: true,
    sources_done: true,
  },
  accounts: accts(400, 0, 0),
  debts: [{ id: 'c1', kind: 'card', bal: 6000, rate: 0.27 }],
  done: {},
};
// No debt, saving well, on track.
const kim = {
  a: {
    age: 31,
    work: 'job',
    dependents: ['none'],
    home: 'rent',
    pay_every: 'twice',
    pay_amt: 4000,
    retire_monthly: 1500,
    match: 'getting',
    ...spend(2000, 700, 200, 250, 600),
    health: 'job',
    benef: 'yes',
    accounts_done: true,
    debts_done: true,
    sources_done: true,
  },
  accounts: accts(30000, 120000, 40000),
  debts: [],
  done: {},
};
// Spending more than comes in, a kid, no life insurance.
const lee = {
  a: {
    age: 38,
    work: 'gigs',
    dependents: ['kids'],
    home: 'rent',
    pay_every: 'month',
    pay_amt: 3200,
    retire_monthly: 0,
    match: 'none',
    ...spend(1600, 900, 400, 300, 300),
    autopay: 'yes',
    health: 'gov',
    life: 'no',
    benef: 'no',
    accounts_done: true,
    debts_done: true,
    sources_done: true,
  },
  accounts: accts(1500, 3000, 0),
  debts: [{ id: 's1', kind: 'student', bal: 18000, rate: 0.055 }],
  done: {},
};

test('Sam: the numbers', () => {
  assert.equal(Math.round(takeHome(sam).v), 3900);
  assert.equal(Math.round(minimums(sam).v), 195); // $60 (1%) + $135 interest
  assert.equal(Math.round(leftOver(sam).v), 3900 - 2630 - 195);
  assert.equal(netWorth(sam).v, 400 - 6000);
  assert.ok(cushion(sam).v < 1);
});

test('Sam: little e is the step, autopay and little e come first', () => {
  assert.equal(currentStep(path(sam)).id, 'littlee');
  assert.deepEqual(
    nextMoves(sam, NOW).map(m => m.id),
    ['autopay', 'littlee', 'match']
  );
  assert.ok(nextMoves(sam, NOW).every(m => m.date instanceof Date));
});

test('Sam: a move marked done drops off and the next one moves up', () => {
  const p = { ...sam, done: { autopay: 'done' } };
  assert.deepEqual(
    nextMoves(p, NOW).map(m => m.id),
    ['littlee', 'match', 'heavy']
  );
});

test('Kim: on track, no debt moves', () => {
  const r = retirement(kim);
  assert.ok(r.onTrack, r.how);
  assert.ok(!nextMoves(kim, NOW).some(m => ['heavy', 'autopay', 'littlee'].includes(m.id)));
  assert.equal(path(kim).find(s => s.id === 'heavy').state, 'done');
  assert.equal(path(kim).find(s => s.id === 'match').state, 'done');
});

test('Lee: spending more than comes in gets the first move, protection gaps show', () => {
  assert.ok(leftOver(lee).v < 0);
  assert.equal(currentStep(path(lee)).id, 'cover');
  const ids = nextMoves(lee, NOW, 9).map(m => m.id);
  assert.equal(ids[0], 'freeup');
  assert.ok(ids.includes('life') && ids.includes('benef'));
  assert.equal(path(lee).find(s => s.id === 'match').state, 'skip');
});

test('Every move has a title and a reason, never an empty one', () => {
  for (const p of [sam, kim, lee])
    for (const m of nextMoves(p, NOW, 9)) {
      assert.ok(m.title.length > 5);
      assert.ok(m.why.length > 10);
    }
});

test('flow: conditions hide what does not apply', () => {
  const p = { a: { work: 'none' }, debts: [], accounts: [] };
  const keys = steps(p, data).map(s => s.key);
  assert.ok(
    !keys.includes('pay_amt') && !keys.includes('match') && !keys.includes('autopay') && !keys.includes('benef')
  );
  assert.ok(holds(['dependents', 'someone'], { a: { dependents: ['kids'] } }));
  assert.ok(!holds(['dependents', 'someone'], { a: { dependents: ['none'] } }));
  assert.ok(holds(['accounts', 'has', 'retire'], { a: {}, accounts: [{ kind: 'roth', bal: 10 }] }));
  assert.ok(!holds(['accounts', 'has', 'retire'], { a: {}, accounts: [{ kind: 'roth', bal: 0 }] }));
});

test('flow: a list page is answered once the player says it is done, even when empty', () => {
  const p = structuredClone(sam);
  p.a.retire_age = 60;
  assert.equal(
    nextOpen(p, data),
    null,
    steps(p, data)
      .filter(s => !answered(s, p))
      .map(s => s.key)
      .join(',')
  );
  p.a.debts_done = false;
  assert.equal(nextOpen(p, data).key, 'debts');
});

test('a mortgage counts in what you owe but its payment is not counted twice', () => {
  const p = structuredClone(kim);
  p.a.home = 'own';
  p.debts = [{ id: 'm', kind: 'mortgage', bal: 300000, rate: 0.065 }];
  p.accounts.push({ id: 'h', kind: 'home', bal: 400000 });
  assert.equal(minimums(p).v, 0);
  assert.equal(netWorth(p).v, 30000 + 120000 + 40000 + 400000 - 300000);
  assert.ok(!isHeavy(p.debts[0]));
});

test('0% debts are not heavy; 8% and up and payday loans are', () => {
  assert.ok(!isHeavy({ kind: 'medical', bal: 900 }));
  assert.ok(!isHeavy({ kind: 'bnpl', bal: 400 }));
  assert.ok(isHeavy({ kind: 'card', bal: 900 }));
  assert.ok(isHeavy({ kind: 'payday', bal: 300 }));
  assert.ok(isHeavy({ kind: 'student', bal: 9000, rate: 0.09 }));
});

test('savings rate counts what goes in before pay lands, the match, and what is left', () => {
  const p = structuredClone(kim);
  p.a.match_amt = 300;
  const r = savingsRate(p).v;
  const t = 8000,
    left = t - 3750;
  assert.ok(Math.abs(r - (1500 + 300 + left) / (t + 1500 + 300)) < 1e-9, savingsRate(p).how);
});

test('guesses that can change the plan rank first; ones that barely move it rank last', () => {
  const p = structuredClone(sam);
  p.debts[0].st = { bal: 'guess' };
  p.st = { spend_bills: 'guess', pay_amt: 'guess' };
  p.accounts[0].st = { bal: 'guess' };
  const r = rankGuesses(p, NOW);
  assert.equal(r.length, 4);
  assert.ok(r[0].score >= r[r.length - 1].score);
  assert.ok(
    ['a:pay_amt', 'pay_amt', 'debts:c1:bal'].includes(r[0].key),
    r.map(g => `${g.key} ${g.score.toFixed(1)}`).join(' | ')
  );
  assert.ok(r.every(g => g.why.length > 10));
});

test('people not earning are not told to invest more', () => {
  const p = structuredClone(lee);
  p.a.work = 'between';
  assert.ok(!nextMoves(p, NOW, 9).some(m => m.id === 'invest'));
});

test('a 0% promo card: heavy because of the rate after, a move to clear it before it ends, payoff charges 0% first', async () => {
  const { debtPlan } = await import('../js/math/today/moves.js');
  const p = structuredClone(sam);
  p.debts = [
    {
      id: 'z',
      kind: 'card',
      inst: 'Chase',
      name: 'Freedom',
      bal: 3000,
      rate: 0,
      promo: true,
      promoEnd: '2027-06',
      after: 0.26,
    },
  ];
  assert.ok(isHeavy(p.debts[0]));
  const m = nextMoves(p, NOW, 9).find(x => x.id === 'promo-z');
  assert.ok(
    m,
    nextMoves(p, NOW, 9)
      .map(x => x.id)
      .join(',')
  );
  assert.match(m.title, /Freedom/);
  assert.equal(m.date.getMonth(), 5); // June 2027: when the 0% ends
  const noPromo = structuredClone(p);
  noPromo.debts[0].promo = false;
  noPromo.debts[0].rate = 0.26;
  assert.ok(debtPlan(p, NOW).interest < debtPlan(noPromo, NOW).interest);
});

test('between jobs: the match waits for the next job, the first step is runway, the first move stretches cash', () => {
  const p = structuredClone(sam);
  p.a.work = 'between';
  p.a.between_in = 0;
  delete p.a.match;
  const steps = path(p);
  assert.equal(steps.find(s => s.id === 'match').state, 'later');
  assert.equal(steps[0].id, 'cover');
  assert.match(steps[0].act, /last until income is back/);
  assert.equal(nextMoves(p, NOW)[0].id, 'runway');
});

test('the path goes on track, then Quiet Quitting FI, then Coast FI, then FI, each with its number', () => {
  const ids = path(kim).map(s => s.id);
  assert.deepEqual(ids.slice(-4), ['invest', 'quiet', 'coast', 'fi']);
  const r = retirement(kim);
  assert.ok(r.quiet < r.coast && r.coast < r.fi);
  assert.match(path(kim).find(s => s.id === 'coast').act, /\$/);
});

test('business lines stay out of the personal plan but count in net worth', () => {
  const p = structuredClone(sam);
  const before = {
    mins: minimums(p).v,
    moves: nextMoves(p, NOW, 9)
      .map(m => m.id)
      .join(),
    cushion: cushion(p).v,
  };
  p.debts.push({ id: 'ink', kind: 'card', inst: 'Chase', name: 'Ink', bal: 4000, rate: 0.24, biz: true });
  p.accounts.push({ id: 'bc', kind: 'checking', inst: 'Chase', bal: 9000, biz: true });
  assert.equal(minimums(p).v, before.mins);
  assert.equal(cushion(p).v, before.cushion);
  assert.equal(
    nextMoves(p, NOW, 9)
      .map(m => m.id)
      .join(),
    before.moves
  );
  assert.equal(netWorth(p).v, 400 - 6000 + 9000 - 4000);
});

test('statuses: closed and paid-off lines drop out, deferred loans owe no payment yet, idle cards with a fee get a move', async () => {
  const { annualFees } = await import('../js/math/core/picture.js');
  const { missing } = await import('../js/screens/money/ledger-line.js').catch(() => ({}));
  const p = structuredClone(sam);
  p.debts.push(
    { id: 'old', kind: 'card', bal: 900, status: 'closed' },
    { id: 'stu', kind: 'student', bal: 12000, rate: 0.05, status: 'deferred' },
    { id: 'gold', kind: 'card', inst: 'Amex', name: 'Gold', bal: 0, fee: 325, status: 'idle' }
  );
  assert.equal(Math.round(minimums(p).v), Math.round(minimums(sam).v));
  assert.equal(netWorth(p).v, netWorth(sam).v - 12000);
  assert.ok(nextMoves(p, NOW, 12).some(m => m.id === 'fee-gold' && /Gold/.test(m.title)));
  assert.equal(annualFees(p).total, 325);
  if (missing) {
    assert.deepEqual(
      missing({ kind: 'card', inst: 'Chase', bal: 100, rate: 0.2, min: 25, fee: 0, limit: 5000 }, true),
      { now: [], later: [] }
    );
    assert.deepEqual(missing({ kind: 'card', bal: 100 }, true), {
      now: [],
      later: ['rate', 'bank', 'minimum', 'annual fee (assumed $0)', 'credit limit'],
    });
    assert.deepEqual(missing({ kind: 'card', inst: 'Amex', bal: 0, fee: 325, limit: 10000, status: 'idle' }, true), {
      now: [],
      later: [],
    });
    assert.deepEqual(missing({ kind: 'card', status: 'closed' }, true), { now: [], later: [] });
    assert.deepEqual(missing({ kind: 'card', inst: 'Amex', bal: 0, fee: 895 }, true), {
      now: [],
      later: ['credit limit'],
    }); // $0: no rate asked
    assert.deepEqual(missing({ kind: 'card' }, true).now, ['balance']);
  }
});

test('a card paid in full each month needs no rate, is not heavy, adds no minimum', async () => {
  const { missing } = await import('../js/screens/money/ledger-line.js');
  const plat = { id: 'plat', kind: 'card', inst: 'Amex', name: 'Platinum', bal: 1200, fee: 895, pif: true };
  assert.deepEqual(missing(plat, true), { now: [], later: [] });
  const p = structuredClone(kim);
  p.debts = [plat];
  assert.ok(!isHeavy(plat));
  assert.equal(minimums(p).v, 0);
  assert.ok(!nextMoves(p, NOW, 9).some(m => ['heavy', 'autopay'].includes(m.id)));
});

test('a locked account counts in net worth but not in the cushion', () => {
  const p = structuredClone(kim);
  const before = { nw: netWorth(p).v, cu: cushion(p).v };
  p.accounts.push({ id: 'cd', kind: 'savings', bal: 10000, status: 'locked' });
  assert.equal(netWorth(p).v, before.nw + 10000);
  assert.equal(cushion(p).v, before.cu);
});

test('credit utilization: balance over limits on open cards', async () => {
  const { utilization } = await import('../js/math/core/picture.js');
  const p = {
    debts: [
      { kind: 'card', bal: 2000, limit: 10000 },
      { kind: 'card', bal: 500, limit: 5000 },
      { kind: 'card', bal: 900, limit: 3000, status: 'closed' },
    ],
  };
  assert.ok(Math.abs(utilization(p).v - 2500 / 15000) < 1e-9);
  assert.equal(utilization({ debts: [] }).v, null);
});

test('jobs: the hub buffer, the money flow, and moves that name the accounts', async () => {
  const { moneyFlow, hubBuffer } = await import('../js/math/core/flow.js');
  const p = structuredClone(sam);
  p.accounts = [
    { id: 'chk', kind: 'checking', inst: 'Chase', bal: 300, role: 'hub' },
    { id: 'sv', kind: 'savings', inst: 'Ally', bal: 100, role: 'save', bucket: 'littlee' },
  ];
  p.debts[0].role = 'main';
  p.debts[0].inst = 'Chase';
  p.debts[0].name = 'Sapphire';
  const b = hubBuffer(p);
  assert.equal(Math.round(b.v), Math.round(1400 + 200 + minimums(p).v));
  const ids = nextMoves(p, NOW, 9);
  assert.ok(
    ids.some(m => m.id === 'buffer' && /Chase Checking/.test(m.title)),
    ids.map(m => m.title).join(' | ')
  );
  // The hub is short of its buffer, so no move takes money out of it.
  assert.match(ids.find(m => m.id === 'littlee').why, /Keep it in Ally Savings\.$/);
  p.accounts[0].bal = Math.ceil(b.v);
  assert.match(nextMoves(p, NOW, 9).find(m => m.id === 'littlee').why, /from Chase Checking to Ally Savings/);
  const f = moneyFlow(p);
  assert.equal(f.hub, 'Chase Checking');
  assert.equal(f.outs.find(o => /Food/.test(o.label)).via, 'Sapphire');
});

test('only one main hub and one main card', async () => {
  const { applyJob } = await import('../js/screens/money/jobs.js');
  const xs = [{ id: 'a', role: 'hub' }, { id: 'b' }, { id: 'c', role: 'save' }];
  applyJob(xs, 'b', 'hub');
  assert.deepEqual(
    xs.map(x => x.role ?? null),
    [null, 'hub', 'save']
  );
});

test('high-yield savings: interest a year, and a move when savings sits at under 1%', async () => {
  const { cashInterest } = await import('../js/math/core/picture.js');
  const p = structuredClone(kim);
  p.accounts = [
    { id: 'chk', kind: 'checking', bal: 3000, role: 'hub' },
    { id: 'sv', kind: 'savings', bal: 20000, apy: 0.0001 },
    { id: 'hy', kind: 'hysa', bal: 10000, apy: 0.04 },
    ...p.accounts.slice(1),
  ];
  const ci = cashInterest(p);
  assert.ok(Math.abs(ci.v - (2 + 400)) < 1e-6);
  assert.equal(ci.low, 20000);
  assert.ok(nextMoves(p, NOW, 12).some(m => m.id === 'hysa' && /high-yield account/.test(m.title)));
});

test('undo and redo walk back and forward through changes, and a new change clears redo', async () => {
  const store = await import('../js/store.js');
  let said = null;
  store.onSaid(l => {
    said = l;
  });
  store.change(p => {
    p.a.age = 30;
  }, 'Age set');
  store.change(p => {
    p.a.age = 31;
  });
  assert.equal(said, 'Age set');
  store.undo();
  assert.equal(store.get().a.age, 30);
  store.undo();
  assert.equal(store.get().a.age, undefined);
  store.redo();
  assert.equal(store.get().a.age, 30);
  store.change(p => {
    p.a.age = 40;
  });
  assert.equal(store.canRedo(), false);
  store.undo();
  assert.equal(store.get().a.age, 30);
});

test('bank accounts: a monthly fee and a bonus in progress each get a move', () => {
  const p = structuredClone(kim);
  p.accounts.push(
    { id: 'b1', kind: 'checking', inst: 'Wells Fargo', bal: 400, mfee: 10, minbal: 500 },
    { id: 'b2', kind: 'hysa', inst: 'SoFi', bal: 100, bonus: 300, bonusBy: '2027-02' }
  );
  const ms = nextMoves(p, NOW, 12).map(m => m.id);
  assert.ok(ms.includes('mfee-b1') && ms.includes('bonus-b2'), ms.join(','));
});

test('couples: both incomes, both retirement amounts, partner questions only for couples', async () => {
  const { takeHome, savingsRate } = await import('../js/math/core/picture.js');
  const p = structuredClone(sam);
  p.a.couple = 'yes';
  p.a.p_work = 'job';
  p.a.p_pay_every = 'month';
  p.a.p_pay_amt = 4000;
  p.a.p_retire_monthly = 300;
  assert.equal(Math.round(takeHome(p).v), 3900 + 4000);
  assert.ok(steps(p, data).some(s => s.key === 'p_pay_amt'));
  assert.ok(!steps(sam, data).some(s => s.key.startsWith('p_')));
  assert.match(savingsRate(p).how, /\$300/);
});

test('ratios: traditional and FIRE sets, each with a target and a source', async () => {
  const { ratios, timesByAge } = await import('../js/math/plan/ratios.js');
  const t = ratios(kim, 'traditional'),
    f = ratios(kim, 'fire');
  assert.ok(t.find(r => r.id === 'housing') && t.find(r => r.id === 'debt') && t.find(r => r.id === 'retire'));
  assert.ok(f.find(r => r.id === 'fi') && f.find(r => r.id === 'years'));
  for (const r of [...t, ...f]) {
    assert.ok(r.target && r.source, r.id);
  }
  assert.equal(timesByAge(30), 1);
  assert.equal(timesByAge(35), 2);
  assert.equal(timesByAge(67), 10);
  assert.equal(t.find(r => r.id === 'housing').ok, 2000 / 8000 <= 0.3);
});

test('date certainty: the card balance moves the debt-free date; a fun guess does not', async () => {
  const { rankFor } = await import('../js/math/today/sharpen.js');
  const { debtPlan } = await import('../js/math/today/moves.js');
  const p = structuredClone(sam);
  p.debts[0].st = { bal: 'guess' };
  p.st = { spend_bills: 'guess' };
  const r = rankFor(p, (q, n) => debtPlan(q, n).months, NOW);
  assert.equal(r[0].key, 'debts:c1:bal');
});
