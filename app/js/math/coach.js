// SPDX-License-Identifier: AGPL-3.0-only
// For a coach and a client in a session: the agenda the plan itself suggests, a recap to send after, and the
// whole plan as a sheet (CSV, opens in Google Sheets or Excel). Built from the same math the client sees. Pure.
import { steps, laterLevels, itemName } from '../flow.js?v=fd83b2d6';
import { labelOf } from './flow.js?v=fd83b2d6';
import { ACCOUNT_KINDS, DEBT_KINDS, GONE } from './rules.js?v=fd83b2d6';
import { takeHome, spending, leftOver, netWorth, savingsRate, rateOf, minimumOf } from './picture.js?v=fd83b2d6';
import { thingsToDo } from './todo.js?v=fd83b2d6';
import { audit, profile } from './audit.js?v=fd83b2d6';
import { learned } from './actual.js?v=fd83b2d6';
import { safety, checkin, outlook, feelCheck } from './outlook.js?v=fd83b2d6';
import { brief } from './levels.js?v=fd83b2d6';
import { money, pct, monthYear, addMonths } from './fmt.js?v=fd83b2d6';
/** @typedef {import('../types.js').Plan} Plan */

// What to talk about, most pressing first. Each item: { id, title, detail }.
/** @param {Plan} p */
export function agenda(p, data, now = new Date()) {
  const items = [],
    add = (id, title, detail) => items.push({ id, title, detail });
  const feel = feelCheck(p, now),
    seen = checkin(p, now),
    m = seen.moved,
    look = outlook(p, now);
  if (feel.to)
    add(
      'feel',
      `How money feels: ${feel.to}`,
      feel.moved ? `It was ${feel.from} at the start.` : 'Ask what the feeling is about.'
    );
  if (m) {
    const part = (label, v) => `${label} ${v >= 0 ? 'up' : 'down'} ${money(Math.abs(v))}`;
    add(
      'moved',
      `Since ${m.since}: net worth ${m.nw >= 0 ? 'up' : 'down'} ${money(Math.abs(m.nw))}`,
      [part('cash', m.cash), part('invested', m.inv), part('debt', m.owe)].join(', ') + '.'
    );
  } else
    add(
      'checkin',
      seen.count ? 'One check-in so far' : 'No check-in yet',
      'Do the first one together: it takes two minutes.'
    );
  const left = leftOver(p).v;
  if (left != null && left < 0)
    add('short', `Spending is ${money(-left)} a month over what comes in`, 'Find where it goes before anything else.');
  for (const mv of thingsToDo(p, now)) add(`move:${mv.id}`, `Next move: ${mv.title}`, mv.why);
  if (look?.fiAge != null)
    add(
      'fi',
      `Work optional at about ${Math.round(look.planAge ?? look.fiAge)}`,
      'Is that the age they want? What would move it?'
    );
  const offers = learned(p)?.offers ?? [];
  if (offers.length)
    add(
      'files',
      `Their bank files differ from the plan in ${offers.length} ${offers.length === 1 ? 'place' : 'places'}`,
      offers.map(o => o.line).join(' ')
    );
  const gaps = safety(p).items.filter(i => i.ok === false);
  if (gaps.length) add('net', `Safety net: ${gaps.length} to set up`, `Not yet: ${gaps.map(g => g.label).join(', ')}.`);
  const check = audit(p, data, now).todo ?? [];
  if (check.length)
    add(
      'audit',
      `${check.length} ${check.length === 1 ? 'number' : 'numbers'} to firm up`,
      check
        .slice(0, 3)
        .map(i => i.label)
        .join(', ') + '.'
    );
  return items;
}

// Session 1 has a fixed checklist that both people see (ticket 25). An item is done when either one ticks it, or
// when the plan itself shows it happened.
export const SESSION1 = [
  ['why', 'Confirm what brought you here', 'q/why?from=plan'],
  ['numbers', 'Go through the numbers', 'profile'],
  ['plan', 'Look at the plan', 'path'],
  ['moves', 'Pick your first moves', 'plan'],
  ['setup', 'Set up accounts', 'plan'],
];
/** @param {Plan} p */
export function checklist(p, data, now = new Date()) {
  const b = bars(p, data, now),
    auto = {
      why: !!p.a?.why_ranked,
      numbers: b.answered >= 1,
      moves: (p.log ?? []).length > 0,
      setup: (p.todos ?? []).some(t => (t.stage ?? 0) > 0),
    },
    items = SESSION1.map(([id, title, to]) => ({ id, title, to, done: !!(p.session?.done?.[id] || auto[id]) }));
  return { items, n: items.filter(i => i.done).length, bars: b };
}
// Two bars. Answered: how much of the picture is filled in at all. Solid: how much of it is Close or Exact (a tap
// that is not a number counts as solid). Session 1 aims to fill Answered; sessions 2 and 3 aim to fill Solid.
/** @param {Plan} p */
export function bars(p, data, now = new Date()) {
  const rows = profile(p, data, now).groups.flatMap(g => g.rows),
    told = rows.filter(r => !r.open),
    solid = told.filter(r => r.sure !== 'guess' && !r.assumed);
  const n = rows.length || 1;
  return {
    answered: told.length / n,
    solid: solid.length / n,
    line: `Answered ${told.length} of ${rows.length}. Solid ${solid.length} of ${rows.length}.`,
  };
}

// A recap to paste into an email after the session.
/** @param {Plan} p */
// link: the app's own address (math/invite.js appHome), from the screen; with none the last line is left out.
export function recap(p, { homework = [], next = null, link = null } = {}, now = new Date()) {
  const b = brief(p),
    look = outlook(p, now),
    left = leftOver(p).v,
    lines = [
      `Your SLAM plan, ${monthYear(now)}`,
      '',
      b.level,
      `Net worth: ${money(netWorth(p).v ?? 0)}`,
      left == null ? null : `Left over each month: ${money(left)}`,
      look?.fiAge == null ? null : `Work optional at about ${Math.round(look.planAge ?? look.fiAge)}`,
      '',
      'What to do before we meet again:',
      ...(homework.length ? homework : thingsToDo(p, now).map(m => m.title)).map((t, i) => `${i + 1}. ${t}`),
      next ? `\nNext session: ${next}` : null,
      '',
      link ? `Your plan: ${link}` : null,
    ];
  return lines.filter(l => l != null).join('\n');
}

const cell = v => {
  const s = v == null ? '' : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
// The plan as a sheet: key numbers, every answer with how sure it is, accounts and debts.
/** @param {Plan} p */
export function sheet(p, data, now = new Date()) {
  const rows = [['SLAM plan', monthYear(now)], [], ['Key numbers', 'Value']],
    look = outlook(p, now),
    asked = [1, ...laterLevels(data)].flatMap(l => steps(p, data, l));
  rows.push(
    ['Take-home a month', takeHome(p).v],
    ['Spending a month', spending(p).v],
    ['Left over a month', leftOver(p).v],
    ['Net worth', netWorth(p).v],
    ['Savings rate', savingsRate(p).v == null ? null : pct(savingsRate(p).v)],
    ['FI number', look?.fi],
    ['Work optional at age', look?.fiAge == null ? null : Math.round(look.planAge ?? look.fiAge)],
    ['Heavy debt (8% and up) gone', look?.heavyFree == null ? null : monthYear(addMonths(now, look.heavyFree))],
    ['All debt gone', look?.debtFree == null ? null : monthYear(addMonths(now, look.debtFree))],
    [],
    ['Question', 'Answer', 'How sure']
  );
  for (const s of asked) {
    const v = p.a?.[s.key];
    if (v !== undefined) rows.push([s.ask, Array.isArray(v) ? v.join(' + ') : v, p.st?.[s.key] ?? '']);
  }
  const live = list => (p[list] ?? []).filter(x => !GONE.includes(x.status));
  rows.push([], ['Account', 'Kind', 'Balance']);
  for (const x of live('accounts')) rows.push([itemName(x, ACCOUNT_KINDS), ACCOUNT_KINDS[x.kind]?.name, x.bal]);
  rows.push([], ['Debt', 'Kind', 'Balance', 'Rate', 'Payment a month']);
  for (const d of live('debts'))
    rows.push([labelOf(d), DEBT_KINDS[d.kind]?.name, d.bal, pct(rateOf(d), 2), minimumOf(d)]);
  return rows.map(r => r.map(c => cell(typeof c === 'number' ? Math.round(c * 100) / 100 : c)).join(',')).join('\n');
}
