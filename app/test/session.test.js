// SPDX-License-Identifier: AGPL-3.0-only
// Part 4 of the plan page (tickets 25, 26, 27): the session checklist with its two bars, to-dos someone added with
// their stages and "waiting on something", how much shows at once, and the math line under each chart.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { thingsToDo, laterList, ownTodos, tasksBy, exampleOf, EXAMPLES } from '../js/math/today/todo.js';
import { checklist, bars } from '../js/math/people/coach.js';
import { growth, debtCurve } from '../js/math/plan/outlook.js';
import { moneyFlow } from '../js/math/core/flow.js';

const read = f => JSON.parse(readFileSync(new URL(`../data/${f}`, import.meta.url), 'utf8'));
const data = read('questions.json'),
  setup = read('setup.json'),
  NOW = new Date('2026-12-12T12:00:00Z');
const plan = (more = {}) => ({
  a: {
    age: 30,
    work: 'job',
    works: ['job'],
    pay_every: 'two_weeks',
    pay_amt: 1500,
    spend_home: 1200,
    spend_food: 400,
    spend_move: 150,
    spend_bills: 100,
    spend_fun: 300,
    retire_age: 60,
    accounts_done: true,
    debts_done: true,
    ...more.a,
  },
  st: { spend_home: 'guess', ...more.st },
  debts: [{ id: 'c', kind: 'card', bal: 2000, rate: 0.24, min: 60 }],
  accounts: [
    { id: 'a', kind: 'checking', bal: 1500 },
    { id: 'r', kind: 'roth', bal: 8000 },
  ],
  done: {},
  log: [],
  ...more.top,
});

test('how much shows at once: a little is 2, the usual is 3, a lot is 5, and the rest wait in Later', () => {
  const n = b => thingsToDo(plan({ a: { bandwidth: b } }), NOW).length;
  assert.ok(n('little') <= 2 + 1); // the payday check-in may sit beside one big thing
  assert.ok(n('little') <= n(undefined) && n(undefined) <= n('lot'));
  assert.ok(n(undefined) <= 3 + 1 && n('lot') <= 5 + 1);
  const p = plan({ a: { bandwidth: 'little' } }),
    shown = thingsToDo(p, NOW).map(m => m.title);
  for (const t of laterList(p, NOW)) assert.ok(!shown.includes(t.title), `${t.title} is shown and also later`);
});

test('an account to set up has three stages, each ticked in order; a written to-do has one', () => {
  const p = plan({
    top: {
      todos: [
        { id: 't1', item: 'hysa', text: 'A high-yield savings account', stage: 1, by: 'coach' },
        { id: 't2', item: null, text: 'Call the landlord', stage: 0, by: 'me' },
      ],
    },
  });
  const [a, b] = ownTodos(p, setup, NOW);
  assert.deepEqual(
    a.stages.map(s => [s.name, s.done]),
    [
      ['Opened', true],
      ['Money moved in', false],
      ['Set to happen automatically', false],
    ]
  );
  assert.equal(a.next, 'Money moved in');
  assert.equal(a.by, 'Added by your coach');
  assert.ok(a.look && a.examples.length, 'a ready-made account says what to look for, with examples');
  // An example is a name, or a name with links. A referral link gets a tag that says who gets a bonus, and a plain
  // link beside it. A referral never changes the order (Eli, Dec 12 2026).
  assert.deepEqual(a.examples[0], { name: 'Ally Bank', link: null, referral: null, tag: null });
  const eg = [
    'First Bank',
    { name: 'Second Bank', link: 'https://second.example', referral: 'https://second.example/r/eli', both: true },
    { name: 'Third Bank', link: 'https://third.example', referral: 'https://third.example/r/eli' },
    { name: 'Fourth Bank', link: 'https://fourth.example' },
  ].map(exampleOf);
  assert.deepEqual(
    eg.map(e => [e.name, e.tag]),
    [
      ['First Bank', null],
      ['Second Bank', 'Eli gets a bonus if you sign up with this link, and so do you'],
      ['Third Bank', 'Eli gets a bonus if you sign up with this link'],
      ['Fourth Bank', null],
    ]
  );
  assert.equal(eg[1].link, 'https://second.example');
  assert.equal(EXAMPLES, 'Examples Eli would use himself. Some have a referral link, marked where they do.');
  assert.deepEqual(
    b.stages.map(s => s.name),
    ['Done']
  );
  assert.equal(b.title, 'Call the landlord');
  assert.equal(b.by, null);
  p.todos[1].stage = 1;
  assert.equal(ownTodos(p, setup, NOW)[1].done, true);
});

test('waiting on something: it says what for, and asks on the check-back day and not before', () => {
  const t = back => ({
    id: 't',
    item: 'roth',
    text: 'A Roth IRA',
    stage: 1,
    by: 'me',
    wait: { why: 'transfer', back },
  });
  const on = back => ownTodos(plan({ top: { todos: [t(back)] } }), setup, NOW)[0];
  assert.equal(on('2027-01-01').waiting, 'Waiting on: a transfer to clear');
  assert.equal(on('2027-01-01').ask, null);
  assert.equal(on('2026-12-01').ask, 'Did this come through?');
  assert.equal(on(undefined).ask, null);
});

test('the session checklist: five items, ticked by hand or by what the plan shows', () => {
  const p = plan({ top: { session: { n: 1, at: '2026-12-12', done: { plan: true } } } }),
    c = checklist(p, data, NOW);
  assert.equal(c.items.length, 5);
  assert.deepEqual(
    c.items.filter(i => i.done).map(i => i.id),
    ['plan']
  );
  p.todos = [{ id: 't', item: 'hysa', text: 'x', stage: 1, by: 'me' }];
  p.log = [{ id: 'm', at: '2026-12-12' }];
  const d = checklist(p, data, NOW);
  assert.deepEqual(
    d.items.filter(i => i.done).map(i => i.id),
    ['plan', 'moves', 'setup']
  );
  assert.equal(d.n, 3);
  for (const i of d.items) assert.ok(i.to, `${i.id} opens a screen`);
});

test('Answered and Solid: a guess is answered and not solid; making it close moves Solid and not Answered', () => {
  const rough = bars(plan(), data, NOW),
    sure = bars(plan({ st: { spend_home: 'close' } }), data, NOW);
  assert.ok(rough.answered > 0 && rough.answered <= 1);
  assert.ok(rough.solid < rough.answered);
  assert.equal(sure.answered, rough.answered);
  assert.ok(sure.solid > rough.solid);
  assert.match(rough.line, /^Answered \d+ of \d+\. Solid \d+ of \d+\.$/);
});

test('each chart comes with its math in words', () => {
  const p = plan();
  assert.match(growth(p, NOW).how, /invested.*a month.*dashed line is your retirement number/);
  assert.match(debtCurve(p, NOW).how, /^Starts at \$2,000\./);
  const f = moneyFlow(p);
  assert.match(f.how, /comes in after tax/);
  for (const o of f.outs) assert.ok(f.how.includes(o.label));
});

test('tasks by when: a check-back that is due is today, a written to-do this week, a waiting one stays out', () => {
  const p = plan({
    top: {
      todos: [
        { id: 't1', item: 'hysa', text: 'x', stage: 1, by: 'me', wait: { why: 'transfer', back: '2026-12-01' } },
        { id: 't2', item: null, text: 'Call the landlord', stage: 0, by: 'me' },
        { id: 't3', item: 'roth', text: 'x', stage: 0, by: 'me', wait: { why: 'form', back: '2027-02-01' } },
        { id: 't4', item: 'work', text: 'x', stage: 3, by: 'me' },
      ],
    },
  });
  const by = tasksBy(p, setup, NOW);
  assert.deepEqual(
    by.map(g => g.name),
    ['Today', 'This week', 'This month', 'Later']
  );
  assert.equal(by[0].items[0].title, 'A high-yield savings account: did this come through?');
  assert.ok(by[1].items.some(t => t.title === 'Call the landlord'));
  const all = by.flatMap(g => g.items.map(t => t.title));
  assert.ok(!all.some(t => /Roth IRA|retirement plan at work/.test(t)), 'waiting and done items are not tasks');
  assert.equal(new Set(all).size, all.length, 'nothing is listed twice');
});
