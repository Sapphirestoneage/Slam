// SPDX-License-Identifier: AGPL-3.0-only
// The audit: is every number in the plan still true? Each number has an age (the day it last changed) and a sureness
// (Guess, Close, Exact). Balances go stale after about a month, pay and spending after six, the rest after a year.
// The Profile page reads from here too: every answer in its group, with how sure it is. Also the card math: is this
// card right for me. Pure.
<<<<<<< HEAD
import { steps, answered, laterLevels } from '../flow.js?v=2412c027';
import { labelOf, MONTHS_FOR } from './flow.js?v=2412c027';
import { sourceChecks, sourceName, monthly } from './income.js?v=2412c027';
import { GONE, DEBT_KINDS } from './rules.js?v=2412c027';
import { REF } from './ref.js?v=2412c027';
=======
import { steps, answered, laterLevels } from '../flow.js?v=990e79a4';
import { labelOf, MONTHS_FOR } from './flow.js?v=990e79a4';
import { GONE, DEBT_KINDS } from './rules.js?v=990e79a4';
import { REF } from './ref.js?v=990e79a4';
>>>>>>> f7ff00c14afdfc71f470b5e49598959a5a2ccea0
import {
  val,
  realDebts,
  isHeavy,
  spending,
  afterRate,
  rateOf,
  rateAssumed,
  minimumOf,
  promoLeft,
<<<<<<< HEAD
} from './picture.js?v=2412c027';
import { takeHome, business, GOALS } from './picture.js?v=2412c027';
import { money, pct, num } from './fmt.js?v=2412c027';
=======
} from './picture.js?v=990e79a4';
import { takeHome, business, GOALS } from './picture.js?v=990e79a4';
import { money, pct, num } from './fmt.js?v=990e79a4';
>>>>>>> f7ff00c14afdfc71f470b5e49598959a5a2ccea0
/** @typedef {import('../types.js').Plan} Plan */

export const STALE = { balance: 35, flow: 180, other: 365 };
export const HOW =
  `Balances: every month (the check-in does it). Pay and spending: twice a year, or when ` +
  `they change. Everything else: once a year.`;
const days = (iso, now) =>
  iso ? Math.max(0, Math.floor((now - new Date(`${String(iso).slice(0, 10)}T12:00:00`).getTime()) / 864e5)) : null;

/** @param {Plan} p */
export function audit(p, data, now = new Date()) {
  const since = p.started,
    items = [];
  const add = (label, to, age, limit, sure, note = null) => {
    const state = sure === 'guess' ? 'guess' : age != null && age > limit ? 'stale' : note ? 'assumed' : 'ok';
    items.push({
      label,
      to,
      age,
      state,
      note:
        state === 'guess'
          ? 'A guess. Make it exact when you can.'
          : state === 'stale'
            ? `Last updated ${age} days ago.`
            : note,
    });
  };
  for (const s of steps(p, data, 1).filter(
    x => ['amount', 'rate'].includes(x.q.type) && typeof p.a?.[x.key] === 'number'
  ))
    add(
      s.ask,
      `q/${s.key}?from=plan`,
      days(p.when?.[s.key] ?? since, now),
      /^(p_)?(pay_amt|spend_|between_in)/.test(s.key) ? STALE.flow : STALE.other,
      p.st?.[s.key]
    );
  for (const [list, isDebt] of /** @type {[string, boolean][]} */ ([
    ['accounts', false],
    ['debts', true],
  ]))
    for (const x of (p[list] ?? []).filter(y => !GONE.includes(y.status))) {
      const kind = DEBT_KINDS[x.kind] ?? {},
        noRate = isDebt && (x.bal ?? 0) > 0 && !kind.inSpending && !x.pif && typeof x.rate !== 'number';
      add(
        `${labelOf(x)}: balance`,
        `q/${list}?from=plan&open=${x.id}`,
        days(x.at ?? since, now),
        STALE.balance,
        x.st?.bal,
        noRate ? 'The rate is a typical one for this kind of debt. Add yours.' : null
      );
    }
  // Lines on the Owe list that look unfinished or out of step with their job.
  for (const d of (p.debts ?? []).filter(y => !GONE.includes(y.status))) {
    const check = (label, note) =>
      items.push({ label, to: `q/debts?from=plan&open=${d.id}`, age: null, state: 'assumed', note });
    if (typeof d.bal !== 'number')
      check(`${labelOf(d)}: no balance yet`, 'Added to the list, with nothing on it. Add what you owe, or remove it.');
    else if (d.kind === 'card' && d.role === 'backup' && d.bal > 0 && !d.pif)
      check(
        `${labelOf(d)}: a balance on a backup card`,
        `${money(d.bal)} on a card kept just in case. If you use it now, give it the job it does.`
      );
    if (d.promo && (d.bal ?? 0) > 0 && typeof d.after !== 'number')
      check(
        `${labelOf(d)}: the rate after the 0% ends`,
        `Not typed, so ${pct(afterRate(d), 0)} stands in. Your statement shows the real one.`
      );
  }
  const open = laterLevels(data)
    .flatMap(l => steps(p, data, l))
    .filter(s => !answered(s, p)).length;
  if (open)
    items.push({
      label: `${open} sharpening ${open === 1 ? 'question' : 'questions'} still open`,
      to: 'plan',
      age: null,
      state: 'assumed',
      note: 'The plan uses a stand-in until you answer.',
    });
  // The tax tables and limits are for one year. Past it, say so until they are updated (README: once a year).
  if (now.getFullYear() > REF.year)
    items.push({
      label: `Tax brackets and limits are for ${REF.year}`,
      to: 'plan',
      age: null,
      state: 'assumed',
      note: `The ${now.getFullYear()} numbers are not in yet. Rates and limits move a little each year.`,
    });
  // Old balances are one job, not many: the check-in refreshes them all at once.
  const old = items.filter(i => i.state === 'stale' && i.label.endsWith(': balance'));
  const order = { stale: 0, guess: 1, assumed: 2, ok: 3 };
  items.sort((a, b) => order[a.state] - order[b.state] || (b.age ?? 0) - (a.age ?? 0));
  const todo = items.filter(i => i.state !== 'ok' && !old.includes(i));
  if (old.length)
    todo.unshift({
      label: `${old.length} ${old.length === 1 ? 'balance is' : 'balances are'} over a month old`,
      to: null,
      age: null,
      state: 'stale',
      note: 'The check-in refreshes them all at once.',
    });
  // Between jobs with money coming in, and how long it keeps coming is not known: the first thing to check, since
  // how long the cash lasts rests on it.
  for (const c of sourceChecks(p).filter(x => !x.old))
    todo[c.first ? 'unshift' : 'push']({
      .../** @type {any} */ ({ first: !!c.first }),
      label: c.label,
      to: `q/sources?from=plan&open=${c.id}`,
      age: null,
      state: 'assumed',
      note: c.note,
    });
  if (steps(p, data, 1).some(x => x.key === 'between_for') && !MONTHS_FOR[p.a?.between_for])
    todo.unshift({
      .../** @type {any} */ ({ first: true }),
      label: 'How long will that keep coming in?',
      to: 'q/between_for?from=plan',
      age: null,
      state: 'assumed',
      note: 'Not known yet, so your plan counts it for as long as your cash lasts. A best guess sharpens that.',
    });
  return { items, ok: items.filter(i => i.state === 'ok').length, of: items.length, todo };
}

// ---- The Profile page: everything the person has told the app, in the groups they think in. ----
export const GROUPS = [
  ['you', 'About you'],
  ['in', 'Money in'],
  ['spend', 'Spending'],
  ['owe', 'What you owe'],
  ['have', 'What you have'],
  ['biz', 'Your business'],
  ['goals', 'Goals'],
  ['later', 'After work stops'],
  ['safe', 'Protection and papers'],
  ['tax', 'Pay and taxes'],
];
const BY_ROUND = { income: 'in', debt: 'owe', checks: 'safe', protect: 'safe', sharpen: 'goals', papers: 'safe' };
// A question that sits somewhere other than where its round would put it.
const PLACE = {
  yearly: 'spend',
  slow_month: 'in',
  p_age: 'you',
  ret_spend: 'later',
  retire_age: 'later',
  behind: 'owe',
};
// What goes to retirement from pay, and the job's match, are part of the pay (item 678 c).
const PAY = /^(p_)?(retire_monthly|match|match_amt)$/,
  LATER = /^(p_)?(ss_pia|stop)$/;
const SURE = ['guess', 'close', 'exact'];
const sureOf = st => (SURE.includes(st) ? st : null);
const plural = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`;
// An answer in words: the name of the choice tapped, or the number the way the question asked for it.
const said = (q, v) => {
  if (v == null || (Array.isArray(v) && !v.length)) return null;
  if (q.type === 'rate') return `${num(v * 100, 2)}%`;
  if (q.type === 'amount') return ['years', 'count'].includes(q.unit) ? String(v) : money(v);
  const names = Object.fromEntries((q.options ?? []).map(([k, l]) => [k, l]));
  return []
    .concat(v)
    .map(x => names[x] ?? x)
    .join(', ');
};

/** @param {Plan} p */
export function profile(p, data, now = new Date()) {
  const rows = Object.fromEntries(GROUPS.map(([id]) => [id, []])),
    a = p.a ?? {};
  const fromQ = s => {
    const text = said(s.q, a[s.q.into] ?? a[s.key]),
      skip = p.st?.[s.key] === 'skip';
    return {
      label: s.q.short ?? s.ask, // two to four plain words; the question itself shows on Change
      ask: s.ask,
      value: text ?? (skip ? (s.q.skip ?? 'Skipped') : 'Not answered yet'),
      sure: text ? sureOf(p.st?.[s.key]) : null,
      help: null,
      assumed: false,
      open: !text && !skip,
      to: `q/${s.key}?from=profile`,
    };
  };
  // One line of the Owe or Have list. A rate or a minimum nobody typed says "assumed" next to the number.
  const fromLine = (x, list) => {
    const isDebt = list === 'debts',
      kind = DEBT_KINDS[x.kind] ?? {},
      [y, m] = (x.promoEnd ?? '').split('-').map(Number),
      ends = y ? new Date(y, m - 1, 1).toLocaleDateString('en-US', { month: 'short', year: 'numeric' }) : 'it ends',
      rate = n => `${num(n * 100, 2)}%`;
    const parts =
      !isDebt || !(x.bal > 0)
        ? []
        : [
            x.pif
              ? 'Paid in full each month'
              : x.promo && promoLeft(x, now) > 0
                ? `0% until ${ends}, then ${rate(afterRate(x))}${typeof x.after === 'number' ? '' : ' assumed'}`
                : `${rate(rateOf(x))}${rateAssumed(x) ? ' assumed' : ''}`,
            kind.inSpending || x.pif
              ? null
              : `minimum ${money(minimumOf(x))} a month${typeof x.min === 'number' ? '' : ' assumed'}`,
            x.biz ? (x.payer === 'me' ? 'You pay it for now' : 'The business pays it') : null,
          ].filter(Boolean);
    // Two lines of one kind with no name: number them, the way the list itself does. Business lines count on their
    // own ("Business card #1"), so a personal card never shares a number with one.
    const same = (p[list] ?? []).filter(y => y.kind === x.kind && !y.name && !y.inst && !y.biz === !x.biz),
      bare = !x.name && !x.inst,
      name =
        bare && x.biz
          ? `Business ${labelOf(x)
              .replace(/^Credit /, '')
              .toLowerCase()}`
          : labelOf(x);
    return {
      label: name + (bare && (same.length > 1 || x.biz) ? ` #${same.indexOf(x) + 1}` : ''),
      value: typeof x.bal === 'number' ? money(x.bal) : 'No balance yet',
      sure: sureOf(x.st?.bal),
      help: parts.join(' · ') || null,
      assumed: parts.some(t => t.endsWith('assumed')),
      open: typeof x.bal !== 'number',
      to: `q/${list}?from=profile&open=${x.id}`,
    };
  };
  for (const s of [1, ...laterLevels(data)].flatMap(l => steps(p, data, l))) {
    if (s.q.type === 'sources') {
      // Each source of income is its own line, and one more line to add or remove them.
      for (const x of p.sources ?? [])
        rows.in.push({
          label: sourceName(x),
          value: monthly(x) == null ? 'No amount yet' : `${money(monthly(x))} a month`,
          sure: sureOf(x.st?.amt),
          help: MONTHS_FOR[x.ends] ? `Keeps coming for about ${MONTHS_FOR[x.ends]} more months` : null,
          assumed: false,
          open: monthly(x) == null,
          to: `q/sources?from=profile&open=${x.id}`,
        });
      rows.in.push({
        ...fromQ(s),
        value: p.a?.sources_done ? `${(p.sources ?? []).length} listed` : 'Not answered yet',
      });
      continue;
    }
    if (s.q.type !== 'ledger') {
      const g =
        PLACE[s.key] ??
        (PAY.test(s.key) ? 'tax' : LATER.test(s.key) ? 'later' : /^goal_|^save_now$/.test(s.key) ? 'goals' : null);
      // A round added later with no place of its own lands in Protection and papers, so nothing told is left off.
      (rows[g ?? BY_ROUND[s.round] ?? s.round] ?? rows.safe).push(fromQ(s));
      continue;
    }
    if (s.q.fill) continue; // the amounts visit of the same list: its lines are already on the page
    for (const x of (p[s.q.list] ?? []).filter(y => !GONE.includes(y.status)))
      rows[x.biz ? 'biz' : s.q.list === 'debts' ? 'owe' : 'have'].push(fromLine(x, s.q.list));
  }
  // What you owe: the debts themselves first, then the questions about them.
  rows.owe.sort((x, y) => Number(/open=/.test(y.to)) - Number(/open=/.test(x.to)));
  for (const g of p.goals ?? [])
    rows.goals.push({
      label: `Saving for ${GOALS[g.kind] ?? GOALS.other}`,
      value: money(g.cost),
      sure: null,
      help: null,
      to: 'path',
    });
  const set = Object.keys(p.later ?? {}).length;
  if (set)
    rows.later.push({
      label: 'Your choices on the After work stops screen',
      value: `${set} set`,
      sure: null,
      help: null,
      to: 'later',
    });
  const live = list => (p[list] ?? []).filter(x => !x.biz && !GONE.includes(x.status)),
    total = list => money(live(list).reduce((n, x) => n + (x.bal ?? 0), 0)),
    name = k => rows.you.find(r => r.to === `q/${k}?from=profile` && !r.open)?.value,
    biz = business(p);
  const sums = {
    you: [name('age'), name('couple'), name('work')].filter(Boolean).join(' · '),
    in: takeHome(p).v == null ? '' : `${money(takeHome(p).v)} a month`,
    spend: spending(p).v == null ? '' : `${money(spending(p).v)} a month`,
    owe: live('debts').length ? `${plural(live('debts').length, 'debt')}, ${total('debts')}` : 'Nothing added',
    have: live('accounts').length
      ? `${plural(live('accounts').length, 'account')}, ${total('accounts')}`
      : 'Nothing added',
    biz: `${money(biz.cash)} in its accounts, ${money(biz.owed)} it owes`,
    later: typeof a.retire_age === 'number' ? `Work optional at ${a.retire_age}` : '',
  };
  const more = {
    owe: ['Add or remove a debt', 'q/debts?from=profile'],
    have: ['Add or remove an account', 'q/accounts?from=profile'],
  };
  const todo = audit(p, data, now).todo.map(i => ({
    ...i,
    to: (i.to ?? 'checkin').replace('from=plan', 'from=profile'),
  }));
  return {
    check: {
      n: todo.length,
      title: todo.length ? `${plural(todo.length, 'thing')} to check` : 'Nothing to check',
      todo,
    },
    groups: GROUPS.map(([id, title]) => {
      const list = rows[id],
        open = list.filter(r => r.open).length,
        told = `${list.length - open} of ${list.length} answered`;
      return {
        id,
        title,
        rows: list,
        more: more[id] ?? null,
        sum: [sums[id] || told, open && sums[id] ? `${open} not answered yet` : null].filter(Boolean).join(' · '),
      };
    }).filter(g => g.rows.length || g.more),
  };
}

// Is this card right for me? Each check is plain: true, false, or null (something to look up yourself).
/** @param {Plan} p */
export function cardFit(p, card, lib) {
  const unit = lib.units[card.unit] ?? { v: 0.01, n: 'points' },
    bonus = Math.round((card.amt ?? 0) * unit.v),
    fee = card.fee ?? 0;
  const everyday = (spending(p).v ?? 0) - (val(p, 'spend_home') ?? 0),
    need = card.spend && card.months ? card.spend / card.months : 0,
    heavy = realDebts(p).some(isHeavy);
  const checks = [
    [
      'No high-interest debt first',
      !heavy,
      heavy ? 'Rewards are worth 1 to 5%. Card interest is 20% and up. Clear it first.' : 'Nothing at 8% or more.',
    ],
    need
      ? [
          'You reach the spending without spending more',
          everyday >= need,
          `It needs ${money(need)} a month for ${card.months} months. Your everyday spending is ` +
            `about ${money(everyday)}.`,
        ]
      : null,
    [
      'Worth more than its fee in year one',
      bonus - fee > 0 || (!fee && !bonus),
      `${money(bonus)} welcome offer${unit.cash ? '' : ` (in ${unit.n}, at a low-end value)`} ` +
        `minus the ${money(fee)} yearly fee.`,
    ],
    card.bank === lib.rule?.issuer
      ? [`${lib.rule.issuer}'s ${lib.rule.slots}/${lib.rule.months} rule`, null, `${lib.rule.words}. Count yours.`]
      : null,
    card.min && card.min !== 'none'
      ? [
          'Your credit score',
          null,
          `Usually needs ${card.min} credit ` +
            `(${card.min === 'excellent' ? lib.scoreBands.excellent : lib.scoreBands.good} and up).`,
        ]
      : null,
  ]
    .filter(Boolean)
    .map(([label, ok, note]) => ({ label, ok, note }));
  return { value: bonus - fee, bonus, fits: checks.every(c => c.ok !== false), checks };
}
