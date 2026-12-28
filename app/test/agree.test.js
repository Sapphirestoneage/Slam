// SPDX-License-Identifier: AGPL-3.0-only
// One answer on every screen: the age work is optional and the months the debts, the two funds and each goal are done,
// read from Today, Goals, the one-page plan, After work stops, the map and the life line, for every made-up client: as
// saved, with two goals more, with time off and a payment saved ahead, with no pay this month, and with a month that is
// short. Then those last two people by themselves: someone with no pay this month is told about this month and not a
// usual one, and someone who is short each month has no date anywhere until the gap closes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CLIENTS } from './clients.js';
import { forecast, timeOff } from '../js/math/plan/forecast.js';
import { goalPlans, goalMonths } from '../js/math/plan/goalplans.js';
import { goalMoves } from '../js/math/plan/goalmoves.js';
import { keyDates, debtDates, growth, outlook } from '../js/math/plan/outlook.js';
import { onePage } from '../js/math/plan/onepage.js';
import { pathView, fourNumbers, standing } from '../js/math/today/today.js';
import { milestones } from '../js/math/plan/life.js';
import { map } from '../js/math/plan/map.js';
import { threeStates } from '../js/math/plan/states.js';
import { realLife } from '../js/math/plan/heartbeat.js';
import { focus, CAME_FOR } from '../js/math/today/focus.js';
import { kinds, stopAges } from '../js/math/retire/fi.js';
import { afterWork } from '../js/math/retire/later.js';
import { notCounted, gapFirst } from '../js/math/core/waits.js';
import { isRetired } from '../js/math/core/income.js';
import { moveOut } from '../js/math/core/edges.js';
import { leftOver, takeHome } from '../js/math/core/picture.js';
import { thingsToDo, keepDoing } from '../js/math/today/todo.js';
import { safeToSpend } from '../js/math/today/safe.js';
import { practice } from '../js/math/retire/spendlearn.js';
import { suggest } from '../js/math/plan/suggest.js';
import { five } from '../js/math/today/five.js';
import { moneyIn, moneyOut } from '../js/math/money/stuff.js';
import { nextMilestone } from '../js/math/people/live.js';
import { recap } from '../js/math/people/coach.js';
import { deck } from '../js/math/whatif/decks.js';
import { money, monthYear, addMonths, cap } from '../js/math/core/fmt.js';

const NOW = new Date(2026, 11, 15, 12),
  read = f => JSON.parse(readFileSync(new URL(`../data/${f}.json`, import.meta.url), 'utf8')),
  HISTORY = read('history'),
  DECKS = read('decks'),
  when = m => monthYear(addMonths(NOW, m)),
  GOALS = [
    { id: 'g-near', kind: 'travel', cost: 5000, when: 'y1' },
    { id: 'g-car', kind: 'car', cost: 25000, when: 'y3' },
    { id: 'g-late', kind: 'other', cost: 20000, when: 'age:80' },
  ],
  AHEAD = [
    { id: 'off', sim: 'break', title: 'Time off', x: { months: 6, back: 0, who: 'me' }, start: '2027-09' },
    { id: 'pay', sim: 'afford', title: 'A payment', x: { how: 'monthly', amount: 200 }, start: '2028-01' },
  ],
  OFF = (p, who) => ({
    ...p,
    stretches: [
      ...(p.stretches ?? []),
      { id: 'now', sim: 'break', title: 'Time off', x: { months: 6, back: 0, who }, start: '2026-12' },
    ],
  }),
  WAYS = {
    saved: p => p,
    goals: p => ({ ...p, goals: [...(p.goals ?? []), ...GOALS] }),
    ahead: p => ({ ...p, stretches: [...(p.stretches ?? []), ...AHEAD] }),
    both: p => WAYS.ahead(WAYS.goals(p)),
    // No pay this month and the five after it: all of it, or one pay of a couple's two.
    away: p => WAYS.goals(OFF(p, 'both')),
    'away, one pay': p => WAYS.goals(OFF(p, 'me')),
    // More goes out each month than comes in.
    short: p =>
      WAYS.goals({ ...p, a: { ...p.a, spend_fun: (p.a.spend_fun ?? 0) + Math.max(0, leftOver(p).v ?? 0) + 500 } }),
  };

for (const [name, change] of Object.entries(WAYS))
  test(`every made-up client, ${name}: one age and one month for each thing, on every screen`, () => {
    const apart = [];
    for (const c of CLIENTS) {
      const p = change(structuredClone(c.plan)),
        nc = notCounted(p),
        short = (leftOver(p).v ?? 0) < 0,
        fc = forecast(p, NOW),
        same = (what, a, b) => {
          if ((a ?? null) !== (b ?? null)) apart.push(`${c.id}: ${what}: ${a} and ${b}`);
        };
      if (!fc || nc.n) continue; // a number that waits for a blank waits everywhere (waits.test.js)
      const page = onePage(p, NOW),
        onPage = Object.fromEntries(page.dates),
        steps = Object.fromEntries(pathView(p, NOW).map(s => [s.id, s])),
        onMap = Object.fromEntries(
          map(p, NOW)
            .sections.flatMap(s => s.steps)
            .flatMap(s => [s, ...s.before])
            .map(s => [s.id, s])
        ),
        life = Object.fromEntries(milestones(p, NOW).map(m => [m.id, m])),
        key = Object.fromEntries(keyDates(p, NOW).map(d => [d.id, d.m])),
        dd = debtDates(p, NOW),
        gr = growth(p, NOW),
        state = k => {
          const s = threeStates(p, k, NOW);
          return s.wait ? null : s.shown === 'planned' && s.planned.say !== 'Same' ? s.planned.say : s.now.say;
        };
      // The age work is optional, to the year.
      const age = fc.fiAge == null ? null : Math.round(fc.fiAge);
      if (!isRetired(p)) {
        same('work optional, outlook', age, outlook(p, NOW).planAge && Math.round(outlook(p, NOW).planAge));
        same('work optional, chart', age, gr?.planAge ? Math.round(gr.planAge) : null);
        same('work optional, kinds', age, kinds(p, {}, NOW)?.find(k => k.id === 'fi')?.age);
        same(
          'retirement number, kinds',
          Math.round(fc.fi),
          Math.round(kinds(p, {}, NOW)?.find(k => k.id === 'fi')?.number)
        );
        const later = fc.fiAge == null ? null : afterWork(p, HISTORY, {}, NOW);
        if (later) {
          same('work optional, After work stops', age, later.stop);
          same('retirement number, After work stops', Math.round(fc.fi), Math.round(later.start));
        }
        same('work optional, dates', fc.fiAt, key.fi);
        const said = /optional around age (\d+)/.exec(page.line)?.[1];
        if (!short) same('work optional, one page', age, said ? Number(said) : null);
        const chip = /, age (\d+)$/.exec(state('future') ?? '')?.[1];
        if (chip) same('work optional, three states', age, Number(chip));
        const why = /work becomes optional around age (\d+)/.exec(
          JSON.stringify(focus(p, NOW, 'retire') ?? '') ?? ''
        )?.[1];
        if (why) same('work optional, Today', age, Number(why));
        if (steps.fi.state !== 'done' && steps.fi.age != null) same('work optional, road', fc.fiAge, steps.fi.age);
        if (life.fi && steps.fi.age != null) same('work optional, life line', age, life.fi.age);
      }
      // The debts and the two funds, to the month.
      if (life.debtfree) same('all debt, life line', dd.all, life.debtfree.can);
      if ('debtfree' in key) same('all debt, dates', dd.all, key.debtfree);
      if ('heavyfree' in key) same('high-interest debt, dates', dd.heavy, key.heavyfree);
      if (life.heavy) same('high-interest debt, life line', dd.heavy, life.heavy.can);
      const gone = /^Gone (.*)$/.exec(state('debt') ?? '')?.[1];
      if (gone) same('high-interest debt, three states', when(dd.heavy), gone);
      const tile = fourNumbers(p, NOW).find(x => /[Dd]ebt/.test(x.label)),
        head = dd.two ? dd.heavy : dd.rest;
      if (tile && head != null && / 20\d\d/.test(tile.value)) same('debt, Today', when(head), tile.value);
      for (const [id, at] of [
        ['littlee', 'littleAt'],
        ['bige', 'bigAt'],
      ]) {
        if (steps[id]?.when) same(`${id}, road`, when(fc[at]), monthYear(steps[id].when));
        if (key[id]) same(`${id}, dates`, fc[at], key[id]);
        if (life[id]) same(`${id}, life line`, fc[at], life[id].can);
        if (onMap[id]?.m > 0 && onMap[id].whenText) same(`${id}, map`, fc[at], onMap[id].m);
      }
      // Each goal before work stops.
      const beats = realLife(p, [], NOW).beats, // the next ten years
        due = goalMonths(p, NOW).pages.flat();
      for (const [i, g] of goalPlans(p, NOW).entries()) {
        const t = `goal ${g.id}`,
          words = g.at == null ? null : when(g.at);
        same(`${t}, life line`, g.at, life[g.id].can);
        same(`${t}, map`, g.at, onMap[g.id].m);
        same(`${t}, card`, words, g.at == null ? null : g.by);
        if (g.at < 120) same(`${t}, what it takes at once`, g.at, beats.find(b => b.id === g.id)?.m);
        same(`${t}, one page`, words, page.goals[i].by);
        const label = Object.keys(onPage).find(k => k === `Money for ${g.name}`);
        if (label)
          assert.ok(
            goalPlans(p, NOW).some(o => o.name === g.name && onPage[label] === when(o.at)),
            `${c.id} ${t}`
          );
        if (g.at != null) {
          same(`${t}, three states`, words, /by ([A-Z][a-z]{2} \d{4})/.exec(state(`goal:${g.id}`))?.[1]);
          assert.ok(
            due.some(r => r.month === words && r.what.includes(`${cap(g.name)}: `)),
            `${c.id} ${t}: month by month`
          );
          const mark = gr?.marks.find(m => m.name === g.name && m.cost === g.price);
          if (mark) same(`${t}, chart`, Math.round(p.a.age + g.at / 12), mark.age);
        }
        const m = goalMoves(p, g.id, NOW);
        if (!m.wait) same(`${t}, what it moves`, fc.fiAge, m.age[1]);
      }
    }
    assert.deepEqual(apart, []);
  });

// Every piece of text in a value, with the way to it.
const texts = (x, at) =>
  typeof x === 'string'
    ? [[at, x]]
    : x && typeof x === 'object' && !(x instanceof Date)
      ? Object.entries(x).flatMap(([k, v]) => texts(v, `${at}.${k}`))
      : [];
const says = screens => Object.entries(screens).flatMap(([name, x]) => texts(x, name));
// What the screens about this month and what comes next say.
const nowScreens = p => ({
  Today: [standing(p, NOW), fourNumbers(p, NOW), Object.keys(CAME_FOR).map(w => focus(p, NOW, w)?.line)],
  'Today, to do': thingsToDo(p, NOW, 9).map(m => [m.title, m.why, m.when]),
  Steps: pathView(p, NOW).map(s => [s.act, s.figure, s.whenText]),
  'Learning to spend': [practice(p, NOW), safeToSpend(p, NOW)],
  'the five numbers': five(p, NOW),
  'the call': [nextMilestone(p, NOW), recap(p, {}, NOW)],
});

test('someone short each month: no screen gives a date, an age or a pace until the gap closes', () => {
  const dated = [];
  let people = 0;
  for (const c of CLIENTS)
    for (const change of [WAYS.goals, WAYS.short]) {
      const p = change(structuredClone(c.plan)),
        gap = gapFirst(p, NOW),
        fc = forecast(p, NOW);
      if (!gap || !fc || notCounted(p).n) continue;
      people += 1;
      const none = (what, v) => {
        if (v != null) dated.push(`${c.id}: ${what}: ${v}`);
      };
      const { littleAt, bigAt, fiAt, fiAge, paceAge, solo } = fc,
        look = outlook(p, NOW),
        page = onePage(p, NOW),
        goals = goalPlans(p, NOW),
        steps = map(p, NOW).sections.flatMap(s => s.steps);
      for (const [k, v] of Object.entries({ littleAt, bigAt, fiAt, fiAge, paceAge, solo })) none(`the plan, ${k}`, v);
      for (const k of ['fiAge', 'planAge', 'solo', 'debtFree', 'heavyFree']) none(`outlook, ${k}`, look[k]);
      for (const k of ['heavy', 'all', 'rest']) none(`debts, ${k}`, debtDates(p, NOW)[k]);
      for (const s of pathView(p, NOW)) none(`Steps, ${s.id}`, s.when ?? s.age);
      for (const m of milestones(p, NOW)) none(`the life line, ${m.label}`, m.can);
      for (const d of keyDates(p, NOW)) none(`dates, ${d.label}`, d.m);
      for (const g of goals) none(`goals, ${g.name}`, g.at);
      for (const g of goals) assert.equal(g.undated, gap, `${c.id}: ${g.name}`);
      for (const s of steps.flatMap(x => [x, ...x.before]))
        if (!s.life && s.m > 0) none(`the map, ${s.id}`, s.whenText ?? s.m);
      for (const k of kinds(p, {}, NOW) ?? []) none(`the ways to stop, ${k.name}`, k.age);
      none(
        'the ages to tap',
        stopAges(p, NOW).list.find(x => /gets there/.test(x[1]))
      );
      for (const g of goals) {
        const m = goalMoves(p, g.id, NOW);
        none(`what ${g.name} moves`, m.wait ? null : (m.age[0] ?? m.age[1]));
      }
      for (const b of realLife(p, [], NOW).beats) if (!b.life) none(`what it takes at once, ${b.name ?? b.id}`, b.m);
      assert.deepEqual(page.dates, [], c.id);
      for (const g of page.goals) none(`one page, ${g.name}`, g.by);
      // And in words. The month a goal is wanted by (a suggested one too: M11 in mathcheck.test.js has it named), or they
      // move out, and the ages a rule names, are not the plan's dates.
      const rows = read('suggest').rows,
        asked = suggest(p, rows, NOW).list.map(r =>
          goalPlans({ ...p, goals: [r.goal] }, NOW).find(g => g.name === r.goal.name)
        ),
        wants = [...goals, ...asked].map(g => g?.want),
        theirs = [when(0), when(moveOut(p)?.months ?? 0), ...wants, 'age 80', '59\u00bd'].filter(Boolean),
        states = ['gap', 'debt', 'future', 'worth', ...goals.map(g => `goal:${g.id}`)];
      for (const [at, t] of says({
        ...nowScreens(p),
        'the one-page plan': [page.line, page.top, page.steps, page.then, page.dates],
        'the three states': states.map(k => [threeStates(p, k, NOW)].map(s => [s.now?.say, s.planned?.say])),
        'the map': steps.map(s => [s.figure, s.whenText]),
        'for you': suggest(p, rows, NOW).list?.map(x => x.moves?.say),
      })) {
        const said = theirs.reduce((s, w) => s.replaceAll(w, ''), t);
        if (/[A-Z][a-z]{2} 20\d\d|around age \d|\d (months?|years?) (sooner|later)/.test(said))
          dated.push(`${c.id}: ${at}: ${t}`);
      }
    }
  assert.ok(people > 15, `${people} plans looked at`);
  assert.deepEqual(dated, []);
});

test('no pay this month: every screen about this month says so, and none spends a usual month\u2019s money', () => {
  const usual = [];
  let people = 0;
  for (const c of CLIENTS)
    for (const who of ['both', 'me']) {
      const p = OFF(structuredClone(c.plan), who),
        off = timeOff(p, NOW),
        left = leftOver(p).v;
      if (!off?.short || !(left > 0) || notCounted(p).n || isRetired(p)) continue;
      people += 1;
      const page = onePage(p, NOW),
        jobs = DECKS.decks.find(d => d.id === 'budget'),
        seen = says({
          ...nowScreens(p),
          'the one-page plan': [page.line, page.top, page.steps],
          'the map': map(p, NOW).sections.flatMap(s => s.steps.map(x => [x.figure, x.whenText, x.how])),
          'your numbers': [moneyIn(p, NOW).rows.at(-1).sub, moneyIn(p, NOW).total, moneyOut(p, NOW), keepDoing(p, NOW)],
          'every dollar a job': [deck(p, jobs, { questions: [] }, NOW, DECKS).cards[0]].map(x => [
            x.text,
            x.how,
            x.rows,
          ]),
        });
      for (const [at, t] of seen)
        for (const v of [left, takeHome(p).v])
          if (new RegExp(`\\${money(v)}(?![\\d,])`).test(t) && !/pay is back|with pay|until|usual/.test(t))
            usual.push(`${c.id}, ${who}: ${at}: ${t}`);
      // The same words lead on each of them.
      for (const name of ['Today', 'Learning to spend', 'the five numbers', 'the one-page plan', 'your numbers'])
        if (name !== 'Learning to spend' || safeToSpend(p, NOW))
          // it waits for every spending group
          assert.ok(
            seen.some(([at, t]) => at.startsWith(name) && t.startsWith(off.say)),
            `${c.id}, ${who}: ${name}`
          );
      assert.ok(
        seen.some(([at, t]) => at.startsWith('Steps') && t.includes(`to cover until ${off.back}`)),
        c.id
      );
      assert.ok(!thingsToDo(p, NOW, 9).some(m => ['littlee', 'bige', 'invest', 'heavy'].includes(m.id)), c.id);
      assert.deepEqual(
        seen.filter(([, t]) => /Next: (?!cover the months|pay is back)/.test(t)),
        [],
        c.id
      );
    }
  assert.ok(people > 15, `${people} plans looked at`);
  assert.deepEqual(usual, []);
});
