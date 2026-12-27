// SPDX-License-Identifier: AGPL-3.0-only
// For a coach and a client in a session: the agenda the plan itself suggests, a recap to send after, and the
// whole plan as a sheet (CSV, opens in Google Sheets or Excel). Built from the same math the client sees. Pure.
import { steps, answers, laterLevels, itemName, answered, skipped, holds } from '../flow.js?v=424aa903';
import { labelOf } from './flow.js?v=424aa903';
import { ACCOUNT_KINDS, DEBT_KINDS, GONE } from './rules.js?v=424aa903';
import { takeHome, spending, leftOver, netWorth, savingsRate, rateOf, minimumOf } from './picture.js?v=424aa903';
import { thingsToDo } from './todo.js?v=424aa903';
import { audit, profile, said } from './audit.js?v=424aa903';
import { sourceName, monthly } from './income.js?v=424aa903';
import { learned } from './actual.js?v=424aa903';
import { safety, checkin, outlook, feelCheck } from './outlook.js?v=424aa903';
import { brief } from './levels.js?v=424aa903';
import { money, pct, monthYear, addMonths } from './fmt.js?v=424aa903';
import { timeOff } from './forecast.js?v=424aa903';
import { gather } from './gather.js?v=424aa903';
import { worthOf, rides, keyOf } from './worth.js?v=424aa903';
import { found } from './found.js?v=424aa903';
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
// Every session has the same shape: what changed, the top things by dollars, this checklist, homework, the recap.
// Only the checklist differs, by where the work stands (math/stage.js picks the one that fits). [name, items]; an
// item is [id, title, the screen it opens].
export const SHAPES = {
  setup: ['Money setup day', SESSION1],
  sharpen: [
    'Make the numbers exact',
    [
      ['gather', 'Go through what to gather', 'gather'],
      ['docs', 'Bring in the documents', 'docs'],
      ['guesses', 'Firm up the biggest guesses', 'call'],
      ['plan', 'Look at what moved in the plan', 'path'],
    ],
  ],
  decide: [
    'Decide on the plan',
    [
      ['onepage', 'Read the one-page plan together', 'onepage'],
      ['whatif', 'Try the big what ifs', 'whatif'],
      ['why', 'Rank what matters most', 'q/why?from=plan'],
      ['moves', 'Pick the first things to do', 'plan'],
    ],
  ],
  act: [
    'Get it done',
    [
      ['top', 'Do the top thing together', 'plan'],
      ['setup', 'Set up or fix the accounts', 'plan'],
      ['auto', 'Put it on a day of the month', 'tasks'],
      ['found', 'Add up the money found', 'finish'],
    ],
  ],
  month: [
    'Monthly money date',
    [
      ['checkin', 'Update the balances', 'checkin'],
      ['moved', 'See what moved', 'progress'],
      ['next', 'Pick the next thing to do', 'plan'],
      ['found', 'Add up the money found', 'finish'],
    ],
  ],
  year: [
    'Year review',
    [
      ['moved', 'See how far you have come', 'progress'],
      ['checkin', 'Check that everything is still true', 'checkin'],
      ['tax', 'Look at the tax year', 'taxview'],
      ['wrap', 'Read the wrap-up and pick next year', 'finish'],
    ],
  ],
};
const today = now => now.toISOString().slice(0, 10);
// A new session of one shape, numbered after the ones that ended.
/** @param {Plan} p */
export const startSession = (p, kind, now = new Date()) => ({
  n: (p.sessions ?? []).length + 1,
  kind: SHAPES[kind] ? kind : 'setup',
  at: today(now),
  done: {},
});
// The list of ended sessions with this one added: which, its shape, the day it started and ended, how much got done.
/** @param {Plan} p */
export function endSession(p, data, now = new Date()) {
  if (!p.session) return p.sessions ?? [];
  const c = checklist(p, data, now);
  return [
    ...(p.sessions ?? []),
    { n: p.session.n, kind: c.kind, at: p.session.at, ended: today(now), did: c.n, of: c.items.length },
  ];
}
/** @param {Plan} p */
export function checklist(p, data, now = new Date()) {
  const b = bars(p, data, now),
    kind = SHAPES[p.session?.kind] ? p.session.kind : 'setup',
    since = p.session?.at ?? '',
    g = gather(p),
    auto = {
      why: !!p.a?.why_ranked,
      numbers: b.answered >= 1,
      moves: (p.log ?? []).length > 0,
      setup: (p.todos ?? []).some(t => (t.stage ?? 0) > 0),
      gather: g.of > 0 && g.got >= g.of,
      guesses: b.solid >= 0.8,
      found: (p.found ?? []).some(r => r.at >= since),
      checkin: checkin(p, now).days === 0 && checkin(p, now).count > 1,
    },
    [name, list] = SHAPES[kind],
    items = list.map(([id, title, to]) => ({ id, title, to, done: !!(p.session?.done?.[id] || auto[id]) }));
  return { kind, name, items, n: items.filter(i => i.done).length, bars: b };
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
    off = timeOff(p, now),
    left = leftOver(off?.plan ?? p).v,
    moves = thingsToDo(p, now),
    f = found(p),
    // Each thing to do with its dollars beside it, when it has any.
    withTag = t => {
      const m = moves.find(x => x.title === t),
        w = m && worthOf(p, m);
      return w ? `${t} (${w.line[0].toLowerCase()}${w.line.slice(1)})` : t;
    },
    lines = [
      `Your SLAM plan, ${monthYear(now)}`,
      '',
      b.level,
      `Net worth: ${money(netWorth(p).v ?? 0)}`,
      left == null
        ? null
        : off?.short
          ? `To cover each month until ${off.back}: ${money(off.short)}`
          : `Left over each month: ${money(left)}`,
      look?.fiAge == null ? null : `Work optional at about ${Math.round(look.planAge ?? look.fiAge)}`,
      f.rows.length ? `Money found so far: ${f.line}` : null,
      '',
      'What to do before we meet again:',
      ...(homework.length ? homework : moves.map(m => m.title)).map((t, i) => `${i + 1}. ${withTag(t)}`),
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
  const off = timeOff(p, now),
    month = off?.plan ?? p, // this month as it stands
    rows = [['SLAM plan', monthYear(now)], [], ['Key numbers', 'Value'], ...(off ? [['Time off', off.say]] : [])],
    look = outlook(p, now),
    asked = [1, ...laterLevels(data)].flatMap(l => answers(p, data, l));
  rows.push(
    ['Take-home a month', takeHome(month).v],
    ['Spending a month', spending(p).v],
    ['Left over a month', leftOver(month).v],
    ['Net worth', netWorth(p).v],
    ['Savings rate', savingsRate(p).v == null ? null : pct(savingsRate(p).v)],
    ['FI number', look?.fi],
    ['Work optional at age', look?.fiAge == null ? null : Math.round(look.planAge ?? look.fiAge)],
    ['High-interest debt (8% and up) gone', look?.heavyFree == null ? null : monthYear(addMonths(now, look.heavyFree))],
    ['All debt gone', look?.debtFree == null ? null : monthYear(addMonths(now, look.debtFree))],
    [],
    ['Question', 'Answer', 'How sure']
  );
  for (const s of asked) {
    const v = p.a?.[s.key];
    // A tapped choice goes out in its own words ("Every two weeks"), not as the app's code for it. Numbers stay numbers.
    if (v !== undefined) rows.push([s.ask, typeof v === 'number' ? v : (said(s.q, v) ?? v), p.st?.[s.key] ?? '']);
  }
  // What comes in besides the main paycheck: without these lines the pay above does not add up to the take-home.
  if (p.sources?.length) {
    rows.push([], ['Other money in', 'A month', 'How sure']);
    for (const x of p.sources) rows.push([sourceName(x), monthly(x), x.st?.amt ?? '']);
  }
  const live = list => (p[list] ?? []).filter(x => !GONE.includes(x.status));
  rows.push([], ['Account', 'Kind', 'Balance']);
  for (const x of live('accounts')) rows.push([itemName(x, ACCOUNT_KINDS), ACCOUNT_KINDS[x.kind]?.name, x.bal]);
  rows.push([], ['Debt', 'Kind', 'Balance', 'Rate', 'Payment a month']);
  for (const d of live('debts'))
    rows.push([labelOf(d), DEBT_KINDS[d.kind]?.name, d.bal, pct(rateOf(d), 2), minimumOf(d)]);
  return rows.map(r => r.map(c => cell(typeof c === 'number' ? Math.round(c * 100) / 100 : c)).join(',')).join('\n');
}

// On a call: what to ask next, the most useful first. A question still open on the way in; then a number the audit
// says is a guess or out of date; then an amount that was skipped; then the next sharpening question. Each one:
// { label, why, to }. "to" opens the question and comes back to the call page.
export function askNext(p, data, now = new Date(), n = 5) {
  // The dollars that ride on each (math/worth.js). Guesses to firm up go most dollars first; open questions stay in
  // the order of the conversation.
  const tagged = x => ({ ...x, worth: rides(p, keyOf(x.to)) }),
    ask = (s, why) => tagged({ label: s.q.short ?? s.ask, why, to: `q/${s.key}?from=call` });
  const open = steps(p, data)
    .filter(s => !answered(s, p))
    .map(s => ask(s, 'Not answered yet'));
  const checks = audit(p, data, now)
    .todo.filter(t => t.to?.startsWith('q/'))
    .map(t => tagged({ label: t.label, why: t.note, to: t.to.replace(/from=\w+/, 'from=call') }))
    .sort((a, b) => (b.worth?.v ?? 0) - (a.worth?.v ?? 0));
  const aside = skipped(p, data).map(s => ask(s, 'Skipped for now'));
  const level = laterLevels(data).find(l => steps(p, data, l).some(s => !answered(s, p))),
    sharpen = level ? steps(p, data, level).filter(s => !answered(s, p)) : [],
    more = sharpen.map(s => ask(s, `Level ${level}: makes the plan more exact`));
  // Never a question the plan no longer asks this person (its own condition, flow.js holds).
  const asks = x => holds(data.questions.find(q => `q/${q.id}` === key(x))?.if, p);
  const key = x => x.to.split('?')[0]; // a question waits once, under its first reason
  return [...open, ...checks, ...aside, ...more]
    .filter((x, i, all) => asks(x) && all.findIndex(y => key(y) === key(x)) === i)
    .slice(0, n);
}
