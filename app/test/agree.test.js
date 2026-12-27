// SPDX-License-Identifier: AGPL-3.0-only
// One answer on every screen: the age work is optional and the months the debts, the two funds and each goal are done,
// read from Today, Goals, the one-page plan, After work stops, the map and the life line, for every made-up client: as
// saved, with two goals more, and with time off and a payment saved ahead.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CLIENTS } from './clients.js';
import { forecast } from '../js/math/forecast.js';
import { goalPlans, goalMonths } from '../js/math/goalplans.js';
import { goalMoves } from '../js/math/goalmoves.js';
import { keyDates, debtDates, growth, outlook } from '../js/math/outlook.js';
import { onePage } from '../js/math/onepage.js';
import { pathView, fourNumbers } from '../js/math/today.js';
import { milestones } from '../js/math/life.js';
import { map } from '../js/math/map.js';
import { threeStates } from '../js/math/states.js';
import { realLife } from '../js/math/heartbeat.js';
import { focus } from '../js/math/focus.js';
import { kinds } from '../js/math/fi.js';
import { afterWork } from '../js/math/later.js';
import { notCounted } from '../js/math/waits.js';
import { isRetired } from '../js/math/income.js';
import { leftOver } from '../js/math/picture.js';
import { monthYear, addMonths, cap } from '../js/math/fmt.js';

const NOW = new Date(2026, 11, 15, 12),
  HISTORY = JSON.parse(readFileSync(new URL('../data/history.json', import.meta.url), 'utf8')),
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
  WAYS = {
    saved: p => p,
    goals: p => ({ ...p, goals: [...(p.goals ?? []), ...GOALS] }),
    ahead: p => ({ ...p, stretches: [...(p.stretches ?? []), ...AHEAD] }),
    both: p => WAYS.ahead(WAYS.goals(p)),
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
      for (const g of goalPlans(p, NOW)) {
        const t = `goal ${g.id}`,
          words = g.at == null ? null : when(g.at);
        same(`${t}, life line`, g.at, life[g.id].can);
        same(`${t}, map`, g.at, onMap[g.id].m);
        same(`${t}, card`, words, g.at == null ? null : g.by);
        if (g.at < 120) same(`${t}, what it takes at once`, g.at, beats.find(b => b.id === g.id)?.m);
        same(`${t}, one page`, g.by, page.goals.find(x => x.by === g.by)?.by);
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
