// SPDX-License-Identifier: AGPL-3.0-only
// The lines behind the "your stuff" tabs of the plan (ticket 28): what comes in, what goes out, what you have, and
// the main numbers with their math. Each gives rows a screen shows as they are: a label, an amount, and where a tap
// on Change goes.
import { money, pct, mo } from '../core/fmt.js?v=13ce9e6d';
import { GONE, ACCOUNT_KINDS, PAYS_A_MONTH } from '../core/rules.js?v=13ce9e6d';
import {
  val,
  couple,
  takeHome,
  spending,
  minimums,
  leftOver,
  netWorth,
  cushion,
  bigE,
  savingsRate,
  business,
} from '../core/picture.js?v=13ce9e6d';
import { sources, sourceName, monthly, isRetired } from '../core/income.js?v=13ce9e6d';
import { drawTile } from '../retire/retired.js?v=13ce9e6d';
import { fill, fillSay, TOTAL } from '../core/guess.js?v=13ce9e6d';
import { GROUPS } from './actual.js?v=13ce9e6d';
import { nameIn } from '../core/flow.js?v=13ce9e6d';
import { notCounted } from '../core/waits.js?v=13ce9e6d';
import { retirement } from '../retire/retire.js?v=13ce9e6d';
import { taxes, setAside } from '../tax/tax.js?v=13ce9e6d';
import { timeOff, thisMonth } from '../plan/forecast.js?v=13ce9e6d';
/** @typedef {import('../../types.js').Plan} Plan */

const EVERY = { week: 'a week', two_weeks: 'every two weeks', twice: 'twice a month', month: 'a month' };
// What the lines add up to against a rough total, in words, or null when no rough total was given.
const rough = (p, list, sum) => {
  const f = fill(val(p, TOTAL[list]), sum);
  return f ? fillSay(f) : null;
};

// Money in: each paycheck and each other source, as an amount a month.
/** @param {Plan} p */
export function moneyIn(p, now = new Date()) {
  /** @type {any[]} */
  const rows = [];
  for (const [pre, who] of couple(p)
    ? [
        ['', 'Your'],
        ['p_', 'Your partner’s'],
      ]
    : [['', 'Your']]) {
    const amt = val(p, `${pre}pay_amt`),
      every = p.a?.[`${pre}pay_every`];
    // Work with no tax taken out yet (tax.js setAside): the amount is before tax, and the row says so.
    const untaxed = !pre && !!setAside(p),
      own = !pre && ['self', 'gigs'].includes(p.a?.work),
      tail = untaxed ? 'before the tax you set aside' : 'after tax';
    if (amt != null && every)
      rows.push({
        label: own ? `${who} pay from work` : `${who} paycheck`,
        v: amt * (PAYS_A_MONTH[every] ?? 1),
        sub: EVERY[every] ? `${money(amt)} ${EVERY[every]}, ${tail}` : `A typical month, ${tail}`,
        to: `q/${pre}pay_amt?from=in`,
      });
  }
  for (const s of sources(p))
    rows.push({
      label: sourceName(s),
      v: monthly(s),
      sub: monthly(s) == null ? 'Needs its amount' : s.direct ? 'Paid straight to the school' : '',
      to: s.old ? 'q/between_in?from=in' : `q/sources?from=in&open=${s.id}`,
    });
  const off = timeOff(p, now),
    total = takeHome(off?.plan ?? p),
    said = rows.reduce((t, x) => t + (x.v ?? 0), 0);
  // A pay that stopped this month (forecast.js timeOff) comes off, so the rows still add up to the total.
  if (off) rows.push({ label: 'Time off', sub: off.say, v: -off.lost });
  // Pay that varies: the slow month sits under the typical one, to see and to change. It is not part of the total.
  if (p.a?.pay_every === 'varies')
    rows.splice(1, 0, {
      label: 'A slow month',
      v: val(p, 'slow_month'),
      st: p.st?.slow_month,
      sub: 'What comes in when it is lean. Not added to the total.',
      to: 'q/slow_month?from=in',
    });
  return { rows, total, rough: rough(p, 'in', said) };
}

// Money out: the five groups, what goes to family, once-a-year costs spread over the year, and debt minimums.
/** @param {Plan} p */
export function moneyOut(p, now = new Date()) {
  /** @type {any[]} */
  const rows = GROUPS.map(([k, label]) => ({ label, v: val(p, k), st: p.st?.[k], to: `q/${k}?from=out` }));
  const sup = [].concat(p.a?.dependents ?? []).includes('parent') ? val(p, 'support_amt') : null;
  if (sup) rows.push({ label: 'To a parent or relative', v: sup, st: p.st?.support_amt, to: 'q/support_amt?from=out' });
  if (val(p, 'yearly'))
    rows.push({ label: 'Once-a-year costs, a month', v: Math.round(val(p, 'yearly') / 12), to: 'q/yearly?from=out' });
  const said = rows.reduce((t, x) => t + (x.v ?? 0), 0),
    min = minimums(p);
  return { rows, total: spending(p), min, left: leftOver(thisMonth(p, now)), rough: rough(p, 'out', said) };
}

// What you have, by kind, with net worth under it.
/** @param {Plan} p */
export function have(p) {
  // A line with no amount is on the page too ("No amount yet"), and its group's sum reads "at least".
  const mine = (p.accounts || []).filter(x => !x.biz && !GONE.includes(x.status)),
    nc = notCounted(p);
  const groups = [
    ['cash', 'Cash'],
    ['retire', 'Retirement'],
    ['invest', 'Investments'],
    ['home', 'Home'],
  ]
    .map(([b, name]) => {
      const rows = mine
        .filter(x => (ACCOUNT_KINDS[x.kind] ?? {}).bucket === b)
        .map(x => ({ label: x.rough ? 'Not yet accounted for' : nameIn(p.accounts, x), v: x.bal, st: x.st?.bal }));
      return { name, rows, sum: nc.total(b) };
    })
    .filter(g => g.rows.length);
  // owned: the number the My money page shows beside "What you have", so net worth reads as that minus what is owed.
  return { groups, biz: business(p), total: netWorth(p), owned: nc.total('have') };
}

// "Work optional" is one answer on every screen: the age the plan followed gets there (reveal, one-page plan, five
// numbers, road, key dates). Today's pace is a second row with its own name, shown when it is another age.
// Already retired, the row is what comes out of savings instead (retired.js).
const workOptional = (p, ret, nc) => {
  if (isRetired(p)) return [drawTile(p)];
  if (!ret?.how) return [];
  if (nc.needs('fi')) return [{ label: 'Work optional', value: nc.needs('fi'), how: `${nc.say}.` }];
  const age = x => (x == null ? 'Not yet' : `Age ${Math.round(x)}`),
    plan = age(ret.planAge);
  return [
    {
      label: 'Work optional',
      value: plan,
      how:
        ret.planAge == null
          ? `Following your plan, what is invested does not reach ${money(ret.fi)} in the years the plan looks at.`
          : `Following your plan step by step, what is invested reaches ${money(ret.fi)} at about age ` +
            `${Math.round(ret.planAge)}. ${ret.fiSay}.`,
    },
    age(ret.fiAge) === plan ? null : { label: "At today's pace", value: age(ret.fiAge), how: ret.how },
  ];
};

// Show the math: every main number of the plan, in words, with how it was worked out.
/** @param {Plan} p */
export function allMath(p, now = new Date()) {
  const off = timeOff(p, now),
    month = off?.plan ?? p, // this month as it stands
    ret = retirement(p),
    tax = taxes(p),
    big = bigE(p);
  // With a line blank, a number that waits for it stays on the page and says what it needs.
  // key: the number's name in math/plan/states.js, where it has a Now, a Could be and a Planned.
  const nc = notCounted(p),
    row = (label, x, show = money, key = null) =>
      x?.v != null
        ? { label, value: show(x.v), how: x.how, key }
        : nc.n
          ? { label, value: 'Not yet', how: x.how, key }
          : null;
  return [
    row('Comes in each month', takeHome(month), money, 'income'),
    row('Goes out each month', spending(p), money, 'spending'),
    row('Debt minimums each month', minimums(p)),
    row('Left over each month', leftOver(month), money, 'gap'),
    row('Net worth', netWorth(p), money, 'worth'),
    row('Emergency fund', cushion(p), mo, 'cushion'),
    row('Full emergency fund', big),
    off
      ? { label: 'Savings rate', value: 'On hold', how: `${off.say}. Saving starts again then.` }
      : row('Savings rate', savingsRate(p), () => savingsRate(p).say),
    tax
      ? { label: 'Taxes a year', value: `${money(tax.total)}, ${pct(tax.effective)} of your pay`, how: tax.how }
      : null,
    ...workOptional(p, ret, nc),
  ].filter(Boolean);
}
