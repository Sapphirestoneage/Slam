// SPDX-License-Identifier: AGPL-3.0-only
// Experiments and depth: splitting shared costs, Main and three sims, gates, levers, life events, the decks of
// cards, and the deeper checks. Every test plan here is made up.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runSim, EFFECTS } from '../js/math/whatif/sims.js';
import { deck, eventOf, tick, quote } from '../js/math/whatif/decks.js';
import { tryIn, scens, simPlan, promote, levers } from '../js/math/whatif/scen.js';
import { CALCS, moreRatios } from '../js/math/plan/depth.js';
import { stressRandom } from '../js/math/retire/later.js';
import { ratios } from '../js/math/plan/ratios.js';
import { taxes } from '../js/math/tax/tax.js';
import { forecast } from '../js/math/plan/forecast.js';
import { thingsToDo } from '../js/math/today/todo.js';
import { nextMoves, candidates } from '../js/math/today/moves.js';
import { takeHome } from '../js/math/core/picture.js';
import { path } from '../js/math/today/path.js';
import { steps } from '../js/flow.js';

const read = f => JSON.parse(readFileSync(new URL(f, import.meta.url)));
const { sims } = read('../data/sims.json');
const NOW = new Date(2026, 11, 1);
const sim = id => sims.find(s => s.id === id);
const plan = (more = {}, debts = []) => ({
  started: '2026-11-01',
  revealed: true,
  a: {
    age: 31,
    couple: 'no',
    work: 'job',
    health: 'job',
    dependents: ['none'],
    pay_every: 'month',
    pay_amt: 5200,
    filing: 'single',
    state: 'NYC',
    spend_home: 1500,
    spend_food: 500,
    spend_move: 300,
    spend_bills: 300,
    spend_fun: 300,
    retire_monthly: 200,
    retire_age: 60,
    accounts_done: true,
    debts_done: true,
    ...more,
  },
  st: {},
  accounts: [
    { id: 'c', kind: 'checking', bal: 3000, role: 'hub' },
    { id: 's', kind: 'savings', bal: 4000 },
    { id: 'k', kind: 'k401', bal: 30000 },
  ],
  debts,
});
const CARD = { id: 'v', kind: 'card', bal: 6000, rate: 0.22, min: 150 };
const LOAN = { id: 'l', kind: 'student', bal: 12000, rate: 0.05, min: 130 };

test('shared costs split three ways: equal, by income, and with work at home counted', () => {
  const r = runSim(plan(), sim('split'), { shared: 3000, mine: 2000, theirs: 6000, hours: 10, rate: 20 }, NOW);
  // By income: 2,000 of 8,000 is a quarter. Work at home: 10 x 52 / 12 x 20 = 866.67 a month.
  assert.deepEqual(
    r.rows.map(x => x[1]),
    ['You $1,500, them $1,500', 'You $750, them $2,250', 'You $100, them $2,900']
  );
  // With no number picked, what you bring home comes from the plan (5,200 a month).
  assert.match(runSim(plan(), sim('split'), { theirs: 5200 }, NOW).how, /your take-home \$5,200 out of \$10,400/);
});

// ---- Part 6: experiments ----
const data = read('../data/questions.json'),
  all = read('../data/decks.json'),
  history = read('../data/history.json');
const deckOf = (p, id) =>
  deck(
    p,
    all.decks.find(d => d.id === id),
    data,
    NOW,
    all
  );
const cardOf = (p, id, c) => deckOf(p, id).cards.find(x => x.id === c);

test('Main and three sims: a sim never touches Main, and promoting it makes its decisions real', () => {
  const p = plan({}, [CARD, LOAN]);
  const before = JSON.stringify({ a: p.a, stretches: p.stretches, assume: p.assume });
  tryIn(p, 0, { w: { spend: 300, earn: 200, stop: 58 } });
  const first = scens(p, NOW);
  assert.equal(first[1].o.left, first[0].o.left + 500);
  assert.ok(first[1].o.fi < first[0].o.fi, 'spending less, the sim needs a smaller number');
  tryIn(p, 0, {
    stretch: { id: 's1', sim: 'event', title: 'A bigger place', x: { once: 1800, monthly: 500 }, start: '2026-12' },
  });
  tryIn(p, 2, { w: { realReturn: 0.05 } });
  assert.equal(JSON.stringify({ a: p.a, stretches: p.stretches, assume: p.assume }), before, 'Main is as it was');
  const rows = scens(p, NOW);
  assert.deepEqual(
    rows.map(r => r.name),
    ['Main', 'Sim 1', 'Sim 3']
  );
  assert.deepEqual(rows[1].what, [
    'Spend $300 less a month',
    'Earn $200 more a month',
    'Work optional at 58',
    'A bigger place',
  ]);
  assert.equal(simPlan(p, p.scen[0]).a.retire_age, 58);
  // Promote Sim 1: the age and the life change go into the plan; spending less and earning more go on the list.
  const todo = promote(p, 0);
  assert.equal(p.a.retire_age, 58);
  assert.equal(p.stretches.at(-1).title, 'A bigger place');
  assert.deepEqual(todo, ['Spend $300 less a month', 'Earn $200 more a month']);
  assert.deepEqual(
    p.todos.map(t => t.text),
    todo
  );
  assert.equal(p.scen[0], null);
  assert.equal(p.a.adj_out, undefined, 'a what-if adjustment is never saved into Main');
  // Sim 3 only holds assumptions: promoting it puts nothing on the list.
  assert.deepEqual(promote(p, 2), []);
  assert.equal(p.assume.realReturn, 0.05);
});

test('a life event is a change the forecast counts', () => {
  const fx = EFFECTS.event(plan(), { once: 1800, monthly: 500, months: 0 });
  assert.deepEqual(fx, [{ once: 1800 }, { months: null, spend: 500, income: 0 }]);
  const c = cardOf(plan(), 'events-move', 'bigger'),
    s = eventOf(c, '2026-12');
  assert.deepEqual(s.x, { once: 1800, monthly: 500 });
  const p = plan();
  const base = forecast(p, NOW).fiAge;
  p.stretches = [s];
  assert.ok(forecast(p, NOW).fiAge > base, 'a bigger place moves work-optional later');
});

test('gates: three layers, ticks, a dated baseline the profile moves and a real quote replaces', () => {
  const p = plan({ work: 'self' }, [CARD]);
  let d = deckOf(p, 'gates-home');
  assert.deepEqual(
    [...new Set(d.cards.map(c => c.layer))],
    ['What you control', 'What the world controls', 'Life premises']
  );
  assert.equal(d.of, 5);
  assert.equal(d.done, 0);
  tick(p, 'gates-home.score', NOW);
  assert.equal(deckOf(p, 'gates-home').done, 1);
  tick(p, 'gates-home.score', NOW);
  assert.equal(deckOf(p, 'gates-home').done, 0, 'a second tap takes the tick off');
  // The mortgage rate: 7.21% as of December 3, 2026, a quarter point higher for self-employed pay.
  const rate = () => cardOf(p, 'gates-home', 'market').nums.find(n => n.k === 'rate');
  assert.equal(rate().show, '7.46%');
  assert.equal(rate().assumed, true);
  assert.match(rate().note, /^Typical, as of December 3, 2026\. Freddie Mac weekly survey\. A little higher here/);
  quote(p, 'gates-home.market.rate', 0.0675);
  assert.equal(rate().show, '6.75%');
  assert.equal(rate().assumed, false);
  assert.equal(rate().note, 'Your own number.');
  quote(p, 'gates-home.market.rate', null);
  assert.equal(rate().assumed, true);
  // A premise is the person's own answer, with the way to change it.
  const prem = d.cards.find(c => c.q === 'work');
  assert.equal(prem.title, 'What you do');
  assert.match(prem.text, /^You said: /);
  assert.equal(prem.to, 'q/work?from=plan');
});

test('every deck fills in for a thin plan and a full one: no card is left with a blank to fill', () => {
  const full = plan({ couple: 'yes', p_age: 28, giving_year: 1200, family_help: 4000 }, [CARD, LOAN]);
  for (const p of [{ a: {}, accounts: [], debts: [] }, plan(), full])
    for (const d of all.decks) {
      const f = deck(p, d, data, NOW, all);
      for (const c of f.cards) {
        const words = [c.title, c.text, c.how, ...c.rows.flat()].join(' ');
        assert.ok(!/[{}]/.test(words), `${d.id}.${c.id}: ${words}`);
        assert.ok(c.title, `${d.id}.${c.id} has a title`);
        assert.ok(
          !c.to || /^(\.\.\/\w+\.html|[a-z]+(\/[\w-]+)?(\?from=plan|\?goal=\w+)?)$/.test(c.to),
          `${d.id}.${c.id} goes to ${c.to}`
        );
        if (c.to?.startsWith('deck/'))
          assert.ok(
            all.decks.some(x => `deck/${x.id}` === c.to),
            c.to
          );
        if (c.to?.startsWith('sims/')) assert.ok(sim(c.to.slice(5)), c.to);
      }
    }
  // Every deck, every calculator and every link sits in one of the eight groups.
  assert.equal(all.groups.length, 8);
  for (const x of [...all.decks, ...sims]) assert.ok(all.groups.includes(x.group), `${x.id}: ${x.group}`);
  for (const l of all.links) assert.ok(all.groups.includes(l[0]), l[2]);
  for (const s of sims) assert.ok(s.needs && s.do, `${s.id} says what it depends on and what you can do`);
});

test('levers: the time each buys for a goal, the biggest first, small spending always last', () => {
  const p = plan({}, [CARD, LOAN]);
  const l = levers(p, all.levers, 'debtfree', NOW);
  assert.equal(l.rows.at(-1).type, 'Small spending');
  assert.ok(l.rows[0].gain >= l.rows[1].gain && l.rows[0].gain > 0);
  assert.match(l.rows[0].time, /sooner$/);
  assert.match(l.line, /^Your biggest lever here: /);
  // The same lever types serve every goal; a goal that is not on the road yet says so.
  assert.deepEqual(
    all.goals.map(g => g[0]),
    ['debtfree', 'bige', 'home', 'coast', 'job']
  );
  for (const [g] of all.goals) assert.ok(all.levers.filter(l => l.goals.includes(g)).length >= 5, g);
  // A low-rate loan stays on its minimums: money each month does not move its date, money sent straight to it does.
  const low = levers(plan({}, [LOAN]), all.levers, 'debtfree', NOW);
  assert.equal(low.rows[0].type, 'One-time money');
  assert.ok(low.rows[0].gain > 12);
  assert.equal(low.rows.find(r => r.type === 'Earn more').time, 'No sooner by itself');
  for (const [g] of all.goals)
    assert.ok(
      all.decks.some(d => d.id === `gates-${g}`),
      `gates for ${g}`
    );
});

test('what a monthly amount becomes, and the permission meter that never says a flat no', () => {
  const b = runSim(plan(), sim('becomes'), { monthly: 100, years: 16 }, NOW);
  // 192 months at 7% a year after inflation: $34,526.
  assert.equal(b.rows[0][1], '$34,526');
  assert.equal(b.rows[1][1], '$19,200');
  assert.match(b.line, /^\$100 a month becomes \$34,526 in 16 years\./);
  const p = plan(); // $7,000 cash, $1,000 little e, $2,300 left over
  assert.match(runSim(p, sim('afford'), { amount: 5000, how: 'once' }, NOW).line, /^Yes, from cash\. The trade: /);
  assert.match(runSim(p, sim('afford'), { amount: 25000, how: 'once' }, NOW).line, /^Yes, in 9 months: /);
  const monthly = runSim(p, sim('afford'), { amount: 500, how: 'monthly' }, NOW);
  assert.match(monthly.line, /^Yes\. The trade: \$500 a month less goes to your road/);
  assert.equal(monthly.q.a.adj_out, 500);
  const tight = plan({ spend_fun: 3000 });
  assert.match(runSim(tight, sim('afford'), { amount: 25000, how: 'once' }, NOW).line, /^Yes, once something gives\./);
  for (const how of ['once', 'monthly'])
    for (const amount of [100, 5000, 25000])
      for (const q of [p, tight]) assert.match(runSim(q, sim('afford'), { amount, how }, NOW).line, /^Yes/);
});

test('two plans, Lean to Fat, and family help counted by how sure it is', () => {
  const p = plan({}, [CARD, LOAN]);
  const two = cardOf(p, 'plans', 'two');
  assert.match(two.text, /^Money first: highest rate first/);
  assert.equal(two.rows[0][0], 'Highest rate first: debt free');
  const fat = cardOf(p, 'plans', 'sizes');
  assert.deepEqual(
    fat.rows.map(r => r[0]),
    ['Barista FI', 'Lean FI', 'FI', 'Fat FI']
  );
  // $7,000 of cash against $3,180 going out (spending and minimums): 2.2 months. $4,000 of family help counts as
  // $2,000: 2.8 months.
  assert.match(cardOf(p, 'plans', 'net').text, /^If family could help in an emergency, tell the plan/);
  p.a.family_help = 4000;
  const net = cardOf(p, 'plans', 'net');
  assert.deepEqual(net.rows, [
    ['Your own cash', '$7,000: 2.2 months'],
    ['Family help, counted at half', '$2,000'],
    ['Together', '$9,000: 2.8 months'],
  ]);
  assert.equal(net.text, 'With family help counted at half, your net covers 2.8 months. Your own cash covers 2.2.');
  // Three taps (Eli, Dec 12 2026): "I can count on it" counts in full, "Only if things got bad" at a quarter.
  p.a.family_sure = 'sure';
  assert.deepEqual(cardOf(p, 'plans', 'net').rows[1], ['Family help, counted in full', '$4,000']);
  p.a.family_sure = 'bad';
  assert.deepEqual(cardOf(p, 'plans', 'net').rows[1], ['Family help, counted at a quarter', '$1,000']);
  assert.match(cardOf(p, 'plans', 'net').text, /^With family help counted at a quarter, your net covers 2\.5 months/);
  // The question about how sure comes right after the amount, and only when there is an amount.
  assert.ok(steps(p, data, 3).some(s => s.key === 'family_sure'));
  p.a.family_help = 0;
  assert.ok(!steps(p, data, 3).some(s => s.key === 'family_sure'));
});

// ---- Part 7: depth ----
test('23 ratios, each a card: your number, the range, what feeds it, what it feeds, its biggest lever', () => {
  const p = plan({ giving_year: 1200 }, [{ ...CARD, limit: 10000 }, LOAN]);
  const rows = [...ratios(p, 'traditional'), ...ratios(p, 'fire'), ...moreRatios(p)];
  for (const r of rows) {
    const c = { ...all.ratios[r.id], ...r };
    for (const k of ['label', 'target', 'source', 'fed', 'feeds', 'lever', 'show']) assert.ok(c[k], `${r.id}: ${k}`);
  }
  assert.equal(Object.keys(all.ratios).length, 23);
  // Interest: 6,000 x 22% / 12 + 12,000 x 5% / 12 = $160 a month, 3.1% of $5,200.
  const more = Object.fromEntries(moreRatios(p).map(r => [r.id, r]));
  assert.equal(more.interest.show, '3%');
  assert.equal(more.interest.ok, true);
  assert.equal(more.giving.show, '2%');
  assert.equal(more.giving.ok, null, 'giving has no range to be in or out of');
  assert.equal(more.realwage.show, 'Needs numbers');
});

test('the tax bracket: the room left in it', () => {
  // $5,200 a month take-home in New York City, single, $200 a month to a pre-tax 401(k).
  const c = cardOf(plan(), 'tax', 'bracket');
  const t = taxes(plan()),
    taxable = t.gross - t.pretax - t.deduction.amount;
  assert.ok(taxable > 50400 && taxable < 105700, 'the 22% bracket');
  assert.equal(c.rows[1][1], '22%');
  assert.equal(c.rows[2][0], 'Room before the 24% bracket');
  assert.equal(c.rows[2][1], `$${Math.round(105700 - taxable).toLocaleString('en-US')}`);
  assert.match(c.text, /is still taxed at 22%.*Past that, each dollar is taxed at 24%\.$/);
  assert.match(cardOf({ a: {}, accounts: [], debts: [] }, 'tax', 'bracket').text, /^This needs your filing status/);
});

test('go-go, slow-go, no-go; two ages; the oxygen mask; the spending plan', () => {
  const p = plan({ couple: 'yes', p_age: 28 }, [CARD]);
  // Stop at 60, plan to 95: 15 years at 100%, 10 at 80%, 10 at 70% = 86% on average. $2,900 a month today.
  // Two lines added together (Eli, Dec 12 2026): everyday spending, and health and insurance by age. Before 65 the
  // benchmark plan for two in New York ($1,041 each, any age); from 65 Medicare and out of pocket, $513 a month each
  // ($202.90 + $38.99 + $271: the out-of-pocket average already counts people with a supplement, so none is added). Your partner reaches 65 when you are 68.
  const g = cardOf(p, 'retire', 'gogo');
  assert.deepEqual(g.rows, [
    ['Go-go: age 60 to 65', '$2,900 + $2,082 health = $4,982 a month'],
    ['Go-go: age 65 to 68', '$2,900 + $1,554 health = $4,454 a month'],
    ['Go-go: age 68 to 75', '$2,900 + $1,026 health = $3,926 a month'],
    ['Slow-go: age 75 to 85', '$2,320 + $1,026 health = $3,346 a month'],
    ['No-go: age 85 to 95', '$2,030 + $1,026 health = $3,056 a month'],
  ]);
  assert.match(g.text, /averages 86% of a flat \$2,900 a month.*about \$513 a month each on Medicare/);
  // Each health number is typical, with its year, until the person's own replaces it.
  assert.deepEqual(
    g.nums.map(n => [n.k, n.show, n.assumed]),
    [
      ['partB', '$203', true],
      ['partD', '$39', true],
      ['supplement', '$0', true],
      ['pocket', '$271', true],
      ['care', '$74,400', true],
    ]
  );
  assert.equal(
    g.nums[3].note,
    'Typical, as of 2023. MedPAC: $3,250 a year for care, the average with and without a supplement. Premiums not counted.'
  );
  quote(p, 'after.supplement', 250);
  const mine = cardOf(p, 'retire', 'gogo');
  assert.equal(mine.nums[2].assumed, false);
  assert.equal(mine.rows[4][1], '$2,030 + $1,526 health = $3,556 a month');
  quote(p, 'after.supplement', null);
  const d = cardOf(p, 'retire', 'dual');
  // The row holds the age picked (60). Its old name, "Work becomes optional (your plan)", is the age every other screen
  // works out from the whole plan, which can be another one (named apart on Dec 27 2026).
  assert.deepEqual(d.rows[0], ['The age you picked to stop work', 'You 60, your partner 57']);
  assert.deepEqual(d.rows[2], ['Your partner can first claim', 'You 65, your partner 62']);
  assert.match(d.text, /^You are 3 years apart/);
  assert.match(cardOf(plan(), 'retire', 'dual').text, /^This is for two people/);
  // A $6,000 card at 22%: your own mask first. With no heavy debt and little e in place: the mask is on.
  assert.match(cardOf(p, 'giving', 'mask').text, /^Your own mask goes on first/);
  assert.match(cardOf(plan(), 'giving', 'mask').text, /^Your own mask is on.*\$52 a month\.$/);
  // Fixed costs: 1,500 + 500 + 300 + 300 + the $150 minimum = $2,750 of $5,200 = 53%. Fun: $300 = 6%.
  const c = cardOf(plan({}, [CARD]), 'csp', 'csp');
  assert.equal(c.rows[0][1], '$2,750, 53%. The guide: 50 to 60%');
  assert.equal(c.rows[3][1], '$300, 6%. The guide: 20 to 35%');
});

test('the score, the X-ray, Return on Hassle and the second engine', () => {
  const p = plan({}, [{ ...CARD, limit: 10000 }, LOAN]);
  // The score follows the road (Eli, Dec 12 2026): the step, how far along, and what holds the person there. A
  // $6,000 card at 22%: step 4 of 9, with the amount to go, and no mark out of 10 anywhere.
  const s = CALCS.score(p, NOW, all);
  assert.deepEqual([s.state, s.at, s.of], ['plain', 4, 9]);
  assert.ok(s.rows.every(r => r[0] && !/undefined/.test(r[1])));
  const sc = cardOf(p, 'score', 'score');
  assert.match(sc.text, /^Step 4 of 9\. This step: Pay off high-interest debt \(\$6,000 to go\)\./);
  assert.doesNotMatch([sc.title, sc.text, sc.how].join(' '), /\d out of 10/);
  // No debt, $7,000 of cash against a big cushion: the step that is filling says how far along it is.
  const filling = cardOf(plan({ match: 'none' }), 'score', 'score');
  assert.match(
    filling.text,
    /^Step 5 of 9, \d+% of the way to step 6\. This step: Build your full emergency fund to \$[\d,]+\./
  );
  // Pay under what goes out: step 1, and the measures tied to that step are what holds it.
  const tight = cardOf(plan({ pay_amt: 2500, retire_monthly: 0 }), 'score', 'score');
  assert.match(
    tight.text,
    /^Step 1 of 9\. This step: Spend less than you bring in \(\$400 short each month\)\. The rows are the measures holding you/
  );
  assert.ok(tight.rows.some(r => r[0] === 'Needs'));
  assert.ok(Object.values(all.ratios).filter(r => r.step).length >= 20);
  const x = cardOf(p, 'xray', 'xray');
  assert.match(x.text, /^100% of what you have invested sits in .*Each 1% of yearly fees costs \$300 a year/);
  // $4,000 resting in savings x 3.5% = $140 for an hour; a call on $6,000 x 3% = $180 for half an hour: $360 an hour.
  const h = CALCS.hassle(p);
  assert.equal(h.rows[0][0], 'Move a card balance to a 0% offer');
  assert.equal(h.rows[1][1], '$180 a year for about 0.5 hours: $360 an hour');
  assert.equal(CALCS.hassle({ a: {}, accounts: [], debts: [] }).state, 'none');
  // The plain sums agree with the plan on a simple plan, and say where they differ when a business is in it.
  const e = CALCS.engine2(p);
  assert.equal(e.state, 'all');
  assert.equal(e.of, 4);
  p.a.spend_food = 500;
  p.a.support_amt = 250;
  p.a.dependents = ['parent'];
  const e2 = CALCS.engine2(p);
  assert.equal(e2.state, 'some');
  assert.match(e2.rows[0][1], /in the plan, \$2,900 the plain way$/);
});

test('the stress test with the years in a random order repeats for the same seed', () => {
  const args = { start: 900000, spend: 40000, age: 60 };
  const a = stressRandom(args, history),
    b = stressRandom(args, history);
  assert.deepEqual(a, b);
  assert.ok(a.runs > 1000 && a.share > 0.5 && a.share <= 1);
  assert.notDeepEqual(stressRandom(args, history, 99), a);
});

test('the fork check: more on your plate, fewer things to do at once', () => {
  const p = plan({}, [CARD, LOAN]);
  const n = q => thingsToDo(q, NOW).length;
  const open = n(p);
  assert.ok(open >= 2);
  p.a.forks = ['job', 'fam'];
  assert.equal(n(p), Math.min(open, 2));
  p.a.forks = ['job', 'fam', 'car', 'health'];
  assert.equal(n(p), 1);
  p.a.forks = ['none'];
  assert.equal(n(p), open);
});

// ---- What the four think-aloud walks turned up ----
test('a sim that changes nothing holds nothing, and a sim shows what its life change does to a month', () => {
  const p = plan({}, [CARD]);
  // The sliders as they open (the plan's own age, nothing moved): there is nothing to try yet.
  assert.equal(tryIn(p, 0, { w: { spend: 0, earn: 0, stop: 60 } }), false);
  assert.deepEqual(
    scens(p, NOW).map(r => r.name),
    ['Main']
  );
  assert.equal(tryIn(p, 0, { stretch: eventOf(cardOf(p, 'events-move', 'bigger'), '2026-12') }), true);
  const [main, sim1] = scens(p, NOW);
  assert.equal(sim1.o.left, main.o.left - 500, 'a bigger place: $500 more goes out each month');
  // A change that starts later leaves this month as it is.
  p.scen[0].stretches[0].start = '2027-06';
  assert.equal(scens(p, NOW)[1].o.left, main.o.left);
});

test('moving out: the plan uses what the person already said a place of their own would cost', () => {
  const monthly = p => cardOf(p, 'events-move', 'out').nums.find(n => n.k === 'monthly');
  assert.equal(monthly(plan()).show, '$1,932');
  assert.equal(monthly(plan()).assumed, true);
  const told = monthly(plan({ home: 'free', spend_home: 300, own_place: 1400 }));
  assert.equal(told.show, '$1,100');
  assert.equal(told.assumed, false);
  assert.equal(told.note, 'From your answers: a place of your own, less what you pay for home now.');
});

test('paused student loans are not in the autopay move; pay that varies is a month, not a paycheck', () => {
  const p = plan({ works: ['student'], work: 'student', loans_paused: 'yes', autopay: 'no' }, [LOAN]);
  assert.ok(!nextMoves(p, NOW, 9).some(m => m.id === 'autopay'));
  p.debts.push(CARD);
  assert.match(nextMoves(p, NOW, 9).find(m => m.id === 'autopay').why, /^\$150 a month\./);
  assert.equal(takeHome(plan({ pay_every: 'varies', pay_amt: 2600 })).how, '$2,600 a month.');
  // Gigs alone have no employer: the match is not asked, and its step waits.
  const gigs = plan({ works: ['gigs'], work: 'gigs', pay_every: 'varies' });
  assert.ok(!steps(gigs, data).some(s => s.key === 'match'));
  assert.equal(path(gigs).find(s => s.id === 'match').state, 'later');
  // Working for yourself: the match step says so, and the retirement step and move point to a solo 401(k) or SEP IRA.
  const solo = plan({ works: ['gigs'], work: 'gigs', pay_every: 'varies', retire_monthly: 0 });
  assert.match(path(solo).find(s => s.id === 'match').get, /solo 401\(k\) or a SEP IRA/);
  assert.equal(path(solo).find(s => s.id === 'match').word, 'Not with this work');
  assert.match(path(solo).find(s => s.id === 'invest').get, /solo 401\(k\) or a SEP IRA/);
  const inv = candidates(solo, NOW).find(m => m.id === 'invest');
  if (inv) assert.match(inv.why, /solo 401\(k\) or a SEP IRA.*\$24,500 a year/);
  assert.doesNotMatch(path(plan()).find(s => s.id === 'invest').get, /solo/);
  assert.equal(
    steps(gigs, data).find(s => s.key === 'pay_amt').ask,
    'About how much lands in your bank in a typical month?'
  );
});
