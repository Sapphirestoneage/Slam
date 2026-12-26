// SPDX-License-Identifier: AGPL-3.0-only
// The lines behind the tabs of the L (js/math/stuff.js): each page shows what the math returns, and the rows add
// up to the totals the plan already uses.
import test from 'node:test';
import assert from 'node:assert/strict';
import { moneyIn, moneyOut, have, allMath } from '../js/math/stuff.js';
import { takeHome, spending, netWorth } from '../js/math/picture.js';
import { SOURCE_KINDS } from '../js/math/income.js';

const plan = () => ({
  a: {
    age: 30,
    work: 'job',
    works: ['job', 'gigs'],
    pay_every: 'two_weeks',
    pay_amt: 1500,
    sources_done: true,
    accounts_done: true,
    debts_done: true,
    spend_home: 1200,
    spend_food: 400,
    spend_move: 150,
    spend_bills: 100,
    spend_fun: 300,
  },
  st: { spend_home: 'guess' },
  sources: [{ id: 's1', kind: 'gig', amt: 400, per: 'month' }],
  debts: [{ id: 'c', kind: 'card', bal: 2000, rate: 0.24, min: 60 }],
  accounts: [
    { id: 'a', kind: 'checking', bal: 1500 },
    { id: 'r', kind: 'roth', bal: 9000 },
  ],
});

test('Money in: the paycheck and each source, a month, adding up to take-home', () => {
  const m = moneyIn(plan());
  assert.deepEqual(
    m.rows.map(x => x.label),
    ['Your paycheck', SOURCE_KINDS.gig.name]
  );
  assert.equal(Math.round(m.rows.reduce((t, x) => t + x.v, 0)), Math.round(takeHome(plan()).v));
  assert.equal(m.rows[0].to, 'q/pay_amt?from=in');
  assert.equal(m.rows[1].to, 'q/sources?from=in&open=s1');
  assert.equal(m.rough, null);
});

test('Money out: the five groups with how sure each is, and the rough total in words when there is one', () => {
  const m = moneyOut(plan());
  assert.equal(m.rows.length, 5);
  assert.equal(m.rows[0].st, 'guess');
  assert.equal(
    m.rows.reduce((t, x) => t + x.v, 0),
    spending(plan()).v
  );
  const p = plan();
  p.a.spend_total = 3000;
  assert.match(moneyOut(p).rough, /\$2,150 identified, \$850 not yet accounted for/);
});

test('What you have: accounts by kind, and net worth under them', () => {
  const m = have(plan());
  assert.deepEqual(
    m.groups.map(g => [g.name, g.sum]),
    [
      ['Cash', '$1,500'],
      ['Retirement', '$9,000'],
    ]
  );
  assert.equal(m.total.v, netWorth(plan()).v);
});

test('Show the math: every main number comes with how it was worked out', () => {
  const rows = allMath(plan());
  assert.ok(rows.length >= 7);
  assert.ok(rows.every(x => x.label && x.value && x.how));
  assert.ok(rows.some(x => x.label === 'Left over each month'));
});

test('the four numbers: safe to spend, net worth, the debt-free date, the time to the next goal', async () => {
  const { fourNumbers } = await import('../js/math/today.js');
  const four = fourNumbers(plan(), new Date('2026-12-12T12:00:00'));
  assert.deepEqual(
    four.map(x => x.label),
    ['Safe to spend this month', 'Net worth', 'Debt-free date', 'Time to your next goal']
  );
  // What came in ($3,650), less needs ($1,750: home, food at the amount given, getting around), less bills ($100),
  // less debt payments ($60), less what the plan sets aside (all $1,440 that is left over) = $300 for wants.
  assert.equal(four[0].value, '$300');
  assert.match(
    four[0].how,
    /\$3,650 came in - \$1,750 needs \(home, food, getting around\) - \$100 bills .* - \$60 debt payments - \$1,440 your plan/
  );
  assert.match(four[0].how, /This is for wants: fun and everything else\. Nothing is logged yet this month, so /);
  // Nothing is logged yet this month, so it shows the full amount, with the days to go (the 12th of 31).
  assert.equal(four[0].sub, 'Nothing logged yet this month. 19 days to go');
  assert.match(four[2].value, /^[A-Z][a-z]{2} 20\d\d$/);
  assert.match(four[3].value, /^\d+ (weeks|years)$/);
  assert.ok(four.every(x => x.sub));
  // A short month sets nothing aside, and what it is short comes off first, never below zero. No fun amount yet:
  // left over stands in.
  const tight = plan();
  tight.a.pay_amt = 700;
  assert.equal(fourNumbers(tight)[0].value, '$7'); // $300 for wants, less the $293 the month is short
  const short = plan();
  short.a.pay_amt = 500;
  assert.equal(fourNumbers(short)[0].value, '$0');
  // Two debt dates (Eli, Dec 12 2026): heavy debt (8% and up) gone, and all debt gone. The tile leads with the first.
  const { debtDates, outlook, keyDates } = await import('../js/math/outlook.js');
  const two = plan();
  two.debts = [
    { id: 'c', kind: 'Credit card', bal: 4000, rate: 0.22, min: 100 },
    { id: 's', kind: 'Student loan', bal: 20000, rate: 0.04, min: 200 },
  ];
  const now = new Date('2026-12-12T12:00:00'),
    dd = debtDates(two, now);
  assert.ok(dd.two && dd.heavy < dd.all);
  assert.equal(outlook(two, now).heavyFree, dd.heavy);
  // The tile is named for the date it shows (think-aloud test, Dec 26 2026): not "Debt-free date" over the first one.
  assert.equal(fourNumbers(two, now)[2].label, 'High-interest debt gone');
  assert.match(fourNumbers(two, now)[2].sub, /^Debt at 8% and up\. All debt gone by [A-Z][a-z]{2} 20\d\d\.$/);
  assert.match(fourNumbers(two, now)[2].how, /pushes for the first date/);
  assert.deepEqual(
    keyDates(two, now)
      .filter(d => /free$/.test(d.id))
      .map(d => [d.id, d.label, d.m]),
    [
      ['heavyfree', 'High-interest debt (8% and up) gone', dd.heavy],
      ['debtfree', 'All debt gone', dd.all],
    ]
  );
  // One kind of debt only: one date, as before.
  two.debts.pop();
  assert.equal(debtDates(two, now).two, false);
  assert.ok(!keyDates(two, now).some(d => d.id === 'heavyfree'));
  const rough = plan();
  delete rough.a.spend_fun;
  assert.equal(fourNumbers(rough)[0].label, 'Left over each month');
  // Net worth below zero names the first milestone.
  const owing = plan();
  owing.debts[0].bal = 40000;
  assert.equal(fourNumbers(owing)[1].sub, 'Zero is your first milestone');
});

test('the real hourly wage: three taps, on paper against real, with the idea credited', async () => {
  const { trueWage, hourly } = await import('../js/math/joy.js');
  const p = plan();
  assert.equal(trueWage(p), null); // not until the three taps are in
  const before = hourly(p);
  Object.assign(p.a, { work_hours: 45, commute: 5, work_costs: 250 });
  const w = trueWage(p);
  // Own take-home: $1,500 x 26 / 12 + $400 = $3,650. Real: ($3,650 - $250) / (50 hours x 52 / 12).
  assert.equal(Math.round(w.real * 100), Math.round((3400 / ((50 * 52) / 12)) * 100));
  assert.ok(w.paper > w.real);
  // On paper is pay before tax over the hours the person says, with no 40-hour cap: more hours, a lower wage.
  assert.match(w.how, /\(45 hours a week x/);
  const long = trueWage({ ...p, a: { ...p.a, work_hours: 60 } });
  assert.equal(Math.round(long.paper * 100), Math.round(((w.paper * 45) / 60) * 100));
  assert.match(w.line, /^Your job pays \$\d+ an hour on paper\. Your real hourly wage is \$16\.$/);
  assert.match(w.how, /Vicki Robin and Joe Dominguez/);
  assert.ok(hourly(p) < before); // joy per hour of work now counts all the time work takes
});

test('things to do: five sizes, a mix of quick and big, a date in words, Not now, and Keep doing this', async () => {
  const { thingsToDo, sized, keepDoing, setAsideList, SIZES } = await import('../js/math/todo.js');
  const { nextMoves } = await import('../js/math/moves.js');
  const NOW = new Date('2026-12-12T12:00:00');
  assert.deepEqual(Object.values(SIZES), ['2 minutes', '1 hour', 'An afternoon', 'A few weeks', 'A big project']);
  const p = plan();
  p.a.autopay = 'no';
  p.done = {};
  p.log = [];
  const list = thingsToDo(p, NOW);
  // Every item has a size and a date in words; at most one is bigger than an afternoon, and it never sits alone.
  assert.ok(list.every(m => m.sizeName && m.when));
  assert.ok(list.filter(m => !m.quick).length <= 1);
  assert.ok(list.some(m => m.quick));
  assert.equal(list.find(m => m.id === 'autopay').sizeName, '2 minutes');
  assert.equal(list.find(m => m.id === 'autopay').when, 'This week');
  // The first thing to do is the first move of the road.
  assert.equal(list[0].id, nextMoves(p, NOW)[0].id);
  // A debt paid off over a long stretch is a big project with the month the math says; a short one, a few weeks.
  const pay = { id: 'heavy', title: 'x', why: '', pays: true };
  assert.equal(sized({ ...pay, date: new Date('2027-06-15') }, NOW).when, 'Paid off by Jun 2027');
  assert.equal(sized({ ...pay, date: new Date('2027-06-15') }, NOW).sizeName, 'A big project');
  assert.equal(sized({ ...pay, date: new Date('2027-02-01') }, NOW).sizeName, 'A few weeks');
  // Not now: it rests for 30 days from the tap, shows under what was set aside, then comes back.
  p.done.autopay = 'later';
  p.log.push({ at: NOW.toISOString(), move: 'autopay', how: 'later' });
  assert.ok(!thingsToDo(p, NOW).some(m => m.id === 'autopay'));
  assert.deepEqual(
    setAsideList(p, NOW).map(x => [x.id, x.how]),
    [['autopay', 'Not now']]
  );
  assert.ok(thingsToDo(p, new Date('2027-01-20T12:00:00')).some(m => m.id === 'autopay'));
  // Keep doing this: up to three things going right, from the person's own numbers.
  const k = plan();
  Object.assign(k.a, { match: 'getting', autopay: 'yes', retire_monthly: 200 });
  k.debts.push({ id: 'v', kind: 'card', bal: 300, pif: true });
  assert.deepEqual(keepDoing(k), [
    'You pay your card in full every month',
    'You get your full employer match',
    'Your minimums are on autopay',
  ]);
});

test('beside the road: SPARKS opens at Coast FI with a yearly Roth check, and giving is a switch', async () => {
  const { beside, path } = await import('../js/math/path.js');
  const NOW = new Date('2026-12-12T12:00:00');
  const p = plan();
  assert.equal(path(p).length, 9); // SPARKS and giving are not numbered steps
  // Heavy debt on the plan (a card at 24%): giving waits, and SPARKS is not open.
  let b = beside(p, NOW);
  assert.equal(b.giving.can, false);
  assert.equal(b.sparks.open, false);
  assert.match(b.sparks.line, /^Opens once saving can stop/);
  // No heavy debt: giving can be turned on. It is off until the person turns it on.
  p.debts = [];
  b = beside(p, NOW);
  assert.equal(b.giving.can, true);
  assert.equal(b.giving.on, false);
  p.a.giving_on = 'yes';
  p.a.giving_year = 1200;
  assert.match(beside(p, NOW).giving.line, /^On\. \$1,200 a year, about \$100 a month/);
  // On, giving is money going out: spending rises by $100 a month, left over falls by it, and the dates move.
  const { spending, leftOver } = await import('../js/math/picture.js');
  const off = { ...p, a: { ...p.a, giving_on: 'no' } };
  assert.equal(spending(p).v - spending(off).v, 100);
  assert.equal(leftOver(off).v - leftOver(p).v, 100);
  assert.match(spending(p).how, /\$100 of giving/);
  const { outlook } = await import('../js/math/outlook.js');
  assert.ok((outlook(p, NOW).fiAge ?? 99) >= (outlook(off, NOW).fiAge ?? 99), 'giving never brings FI closer');
  // Enough invested to coast: SPARKS is open, with this year's Roth top-up as its one check.
  p.accounts[1].bal = 3000000;
  b = beside(p, NOW);
  assert.equal(b.sparks.open, true);
  assert.equal(b.sparks.check, 'Top up your Roth IRA for 2026: $7,500');
  // From 50 the limit is higher (the IRS catch-up): $8,600 in 2026.
  assert.equal(beside({ ...p, a: { ...p.a, age: 61 } }, NOW).sparks.check, 'Top up your Roth IRA for 2026: $8,600');
  assert.equal(b.sparks.topped, false);
  p.done = { 'roth-2026': 'done' };
  assert.equal(beside(p, NOW).sparks.topped, true);
});

test('the life view: Can and Want for each milestone, the gap with one way to close it, and the cost of a new rank', async () => {
  const { milestones, rankCost, rankedGoals, dateWords, wantTaps, CAN_NOTE } = await import('../js/math/life.js');
  assert.equal(CAN_NOTE, 'This assumes your left-over money goes to your goals.');
  const NOW = new Date('2026-12-12T12:00:00');
  const p = plan();
  p.sources = [];
  p.goals = [
    { id: 'g1', kind: 'travel', cost: 3000, when: 'y1' },
    { id: 'g2', kind: 'car', cost: 6000, when: 'y1' },
  ];
  // One guess in the plan: every Can date is a rough window, never a month.
  let list = milestones(p, NOW);
  const by = id => list.find(m => m.id === id);
  // KRUG 2: goalPlans is the one source. Left over 3,250 - 2,150 - 60 = 1,040. The 24% card ($2,000) comes first
  // and is gone in 2 months; its $60 is freed, so 1,100 a month. The trip: 3,000 / 1,100 = 3 months, so month 5, May.
  assert.equal(by('g1').canText, 'Around mid 2027');
  // Soonest first. Net worth is above zero, so "reaches zero" is not a milestone; $100,000 is.
  assert.deepEqual(
    list.map(m => m.can),
    [...list.map(m => m.can)].sort((a, b) => a - b)
  );
  assert.equal(by('nw0'), undefined);
  assert.equal(by('nw100').label, 'Net worth reaches $100,000');
  assert.ok(by('half').can <= by('debtfree').can);
  // A goal's Want starts as its own "when". Goals are funded one after the other, in rank order.
  assert.equal(by('g1').wantText, 'Dec 2027');
  assert.equal(by('g1').gap, null);
  assert.ok(by('g1').can < by('g2').can);
  assert.equal(rankCost(p, ['g2', 'g1'], NOW), 'A car: 3 months sooner. The trip: 6 months later.');
  // No guesses left: months. A new rank and two Wants sooner than the pace: the gap in words, with one fix each.
  p.st = {};
  p.life = { rank: ['g2', 'g1'], wants: { fi: 'age:40', g1: '2027-03' } };
  assert.deepEqual(
    rankedGoals(p, NOW).map(g => g.id),
    ['g2', 'g1']
  );
  list = milestones(p, NOW);
  // The car first: 2 + 6,000 / 1,100 (6 months) = month 8, Aug. Then the trip: 8 + 3 = month 11, 8 past its Mar.
  assert.equal(by('g2').canText, 'Aug 2027');
  assert.equal(by('g1').wantText, 'Mar 2027');
  assert.equal(by('g1').gapLine, 'You want this 8 months sooner than your current pace.');
  assert.match(by('g1').fix, /^Putting \$\d+ more a month toward it gets you (all|\d+) of those 8 months back\.$/);
  assert.equal(by('fi').wantText, 'Dec 2036');
  assert.ok(by('fi').gap > 0);
  // The FI number counts health and insurance too, so work is optional at 55 (it was 52 on everyday spending alone).
  // The plan gets there before 65, so the years of your own cover from then to 65 are in the number, each year
  // marked down for the years it waits (Eli, answers to 682 and 683).
  // The age is to the nearest year, the same as the road and the kinds of FI say it.
  assert.equal(by('fi').age, 56);
  // The taps offer the next round age; no date in view says so.
  assert.deepEqual(wantTaps(p).at(-1), ['age:40', 'By age 40']);
  assert.equal(dateWords(null), 'Not in view yet');
});

test('home amounts to tap run from $100,000 to $2,000,000, starting from the typical price where the person lives', async () => {
  const { homeAmounts, typicalHome } = await import('../js/math/homes.js');
  const { runSim } = await import('../js/math/sims.js');
  const us = homeAmounts(plan());
  assert.deepEqual(us[0], [415000, '$415,000, typical in the United States']);
  assert.equal(us[1][0], 100000);
  assert.equal(us.at(-1)[0], 2000000);
  // Bigger jumps at the top: each step up is at least as big as the one before it.
  const steps = us.slice(1).map(x => x[0]),
    jumps = steps.slice(1).map((v, i) => v - steps[i]);
  assert.ok(jumps.every((j, i) => i === 0 || j >= jumps[i - 1]));
  const nyc = plan();
  nyc.a.state = 'NYC';
  assert.deepEqual(homeAmounts(nyc)[0], [860000, '$860,000, typical in New York City']);
  nyc.a.state = 'NY';
  assert.equal(typicalHome(nyc).v, 475000);
  // What is left on a mortgage has no typical: the plain ladder.
  assert.equal(homeAmounts(nyc, false)[0][0], 100000);
  assert.equal(homeAmounts(nyc, false).length, 13);
  // Rent or buy opens at the typical price near the person.
  const { readFileSync: read } = await import('node:fs');
  const sims = JSON.parse(read(new URL('../data/sims.json', import.meta.url))).sims;
  assert.equal(
    runSim(
      nyc,
      sims.find(s => s.id === 'rentbuy'),
      {}
    ).x.price,
    475000
  );
});

// One name, one answer: every source that states the work-optional age states the age the plan followed gets there.
test('work optional is the same age from every source, for every client', async () => {
  const { CLIENTS } = await import('./clients.js'),
    { outlook, keyDates } = await import('../js/math/outlook.js'),
    { onePage } = await import('../js/math/onepage.js'),
    { partGraph } = await import('../js/math/five.js'),
    { pathView } = await import('../js/math/today.js'),
    { focus } = await import('../js/math/focus.js'),
    { threeStates } = await import('../js/math/states.js'),
    { goalMoves } = await import('../js/math/goalmoves.js'),
    now = new Date(2026, 11, 26),
    num = (s, re) => (s?.match(re) ? Number(s.match(re)[1]) : null);
  const stated = {};
  for (const { id, plan: p } of CLIENTS) {
    const planAge = outlook(p, now).planAge,
      want = planAge == null ? null : Math.round(planAge),
      rows = allMath(p),
      fi = keyDates(p, now).find(d => d.id === 'fi'),
      said = {
        'Show the math': num(rows.find(r => r.label === 'Work optional')?.value, /^Age (\d+)/),
        'one-page plan': num(
          onePage(p, now).retire?.find(r => r[0] === 'Work optional, on this plan')?.[1],
          /age (\d+)/
        ),
        'one-page bottom line': num(
          JSON.stringify(onePage(p, now).line ?? onePage(p, now)),
          /optional around age (\d+)/
        ),
        'five numbers': num(partGraph(p, 'future', now)?.line, /optional around age (\d+)/),
        road: num(pathView(p, now)?.find(s => s.id === 'fi')?.whenText, /about age (\d+)/),
        Today: num(JSON.stringify(focus(p, now)), /optional around age (\d+)/),
        'key dates': fi?.m == null ? null : Math.round(p.a.age + fi.m / 12),
      };
    // The chips under the headline and a goal card's "what it moves" start from the same age (KRUG 1).
    const chips = threeStates(p, 'future', now);
    said['the lit chip'] = num(chips[chips.shown]?.say, /age (\d+)$/);
    if (!chips.wait) assert.equal(chips.shown, 'now', `${id}: nothing saved ahead, so the headline is today's plan`);
    // The same plan with a goal and a saved raise: the headline is the plan as saved, so Planned is the lit chip,
    // and it and the goal's card both state that plan's age.
    const q = structuredClone(p);
    q.goals = [...(q.goals ?? []), { id: 'gx', kind: 'car', cost: 8000, when: 'y3' }];
    q.stretches = [{ id: 'r1', sim: 'job', x: { pay: 300, match: 0 }, start: '2027-06', title: 'A raise' }];
    const later = threeStates(q, 'future', now),
      lit = later.planned?.same ? later.now : later.planned,
      wantQ = outlook(q, now).planAge == null ? null : Math.round(outlook(q, now).planAge);
    if (!later.wait) assert.equal(later.shown, 'planned', id);
    for (const [where, age] of [
      ['the Planned chip', num(lit?.say, /age (\d+)$/)],
      ['a goal card', num(goalMoves(q, 'gx', now)?.say, /^Work optional: age (\d+)/)],
    ]) {
      if (age == null) continue;
      stated[where] = (stated[where] ?? 0) + 1;
      assert.equal(age, wantQ, `${id}: ${where} says ${age}, the plan with a goal and a raise says ${wantQ}`);
    }
    // No age in view on the plan: the card leads with that, never with the age it would be without the goal.
    if (wantQ == null) assert.doesNotMatch(goalMoves(q, 'gx', now)?.say ?? '', /^Work optional: age/, id);
    for (const [where, age] of Object.entries(said)) {
      if (age == null) continue;
      stated[where] = (stated[where] ?? 0) + 1;
      assert.equal(age, want, `${id}: ${where} says ${age}, the plan says ${want}`);
    }
    // No row may carry the old name for today's pace.
    const pace = rows.find(r => r.label === "At today's pace");
    if (pace) assert.notEqual(pace.value, rows.find(r => r.label === 'Work optional').value, id);
  }
  // Each source was really read: it stated an age for most of the clients.
  for (const where of ['the lit chip', 'the Planned chip', 'a goal card'])
    assert.ok(stated[where] >= 12, `${where}: ${JSON.stringify(stated)}`);
  for (const where of ['Show the math', 'one-page plan', 'five numbers', 'road', 'key dates'])
    assert.ok(stated[where] >= 15, `${where} stated an age for only ${stated[where] ?? 0} clients`);
  assert.ok(stated.Today >= 1 && stated['one-page bottom line'] >= 1, JSON.stringify(stated));
});
