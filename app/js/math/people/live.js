// SPDX-License-Identifier: AGPL-3.0-only
// A live call with a client (SLAM-LIVECALL-1): what changed in the plan during the call, the recap to send, the
// what-if next to the real plan, the gentle way in when the big numbers are far off, and the one-page summary to
// print. Pure: it takes plans and returns numbers and words.
import { netWorth, leftOver, littleE, bigE, toPay, isHeavy } from '../core/picture.js?v=3f1b98be';
import { forecast, worthAt, timeOff } from '../plan/forecast.js?v=3f1b98be';
import { retirement } from '../retire/retire.js?v=3f1b98be';
import { debtPlan } from '../today/moves.js?v=3f1b98be';
import { path, currentStep } from '../today/path.js?v=3f1b98be';
import { thingsToDo } from '../today/todo.js?v=3f1b98be';
import { pickedSay } from '../plan/outlook.js?v=3f1b98be';
import { labelOf } from '../core/flow.js?v=3f1b98be';
import { isRetired } from '../core/income.js?v=3f1b98be';
import { drawTile } from '../retire/retired.js?v=3f1b98be';
import { money, cap, monthYear, addMonths } from '../core/fmt.js?v=3f1b98be';
import { noDate, notCounted } from '../core/waits.js?v=3f1b98be';
/** @typedef {import('../../types.js').Plan} Plan */

// The FI number is far off when the plan gets there in more than this many years (Eli, SLAM-LIVECALL-1).
export const FAR_YEARS = 20;

const same = (x, y) => JSON.stringify(x) === JSON.stringify(y);
const say = v => (typeof v === 'number' ? money(v) : Array.isArray(v) ? v.join(', ') : v == null ? 'not set' : `${v}`);

// What changed between the plan at the start of the call (was) and now (is), in words. names: question id to its
// short name (from data/questions.json). Answers first, then the lines of each list.
/** @param {Plan} was @param {Plan} is */
export function changes(was, is, names = {}) {
  const out = [];
  for (const k of Object.keys(is.a ?? {})) {
    if (k.startsWith('adj_') || k.endsWith('_done') || same(is.a[k], was.a?.[k])) continue;
    out.push({ key: k, line: `${names[k] ?? k}: ${say(was.a?.[k])} to ${say(is.a[k])}` });
  }
  for (const list of ['debts', 'accounts']) {
    const before = was[list] ?? [],
      after = is[list] ?? [];
    for (const x of after) {
      const o = before.find(y => y.id === x.id);
      if (!o)
        out.push({ key: `${list}:${x.id}`, line: `Added ${labelOf(x)}${x.bal != null ? `: ${money(x.bal)}` : ''}` });
      else if (o.bal !== x.bal)
        out.push({ key: `${list}:${x.id}`, line: `${labelOf(x)}: ${say(o.bal)} to ${say(x.bal)}` });
    }
    for (const o of before)
      if (!after.some(y => y.id === o.id)) out.push({ key: `${list}:${o.id}`, line: `Removed ${labelOf(o)}` });
  }
  return out;
}

// Next steps to offer at the end of a call: the plan's own things to do, first ones first.
/** @param {Plan} p */
export const suggestedSteps = (p, now = new Date(), n = 5) => thingsToDo(p, now, n).map(m => m.title);

// The recap to send after the call. steps: the 2 or 3 next steps the coach picked (and maybe edited).
/** @param {Plan} p */
export function recapText(p, { changed = [], steps = [], name = '' } = {}, now = new Date()) {
  const day = now.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
  return [
    `Hi${name ? ` ${name}` : ''},`,
    '',
    `Thanks for our call today (${day}). Here is what we did and what comes next.`,
    '',
    'What we updated in your plan:',
    ...(changed.length
      ? changed.map(c => `- ${c.line}`)
      : ['- Nothing changed this time; we looked it over together.']),
    '',
    'Your next steps:',
    ...steps.filter(s => s.trim()).map((s, i) => `${i + 1}. ${s.trim()}`),
    '',
    'Your plan is saved, and you can open it any time.',
    '',
    'Eli',
  ].join('\n');
}

// The next milestone on the road, in a few words, for the gentle way in ("Next: your full 401(k) match").
/** @param {Plan} p */
export function nextMilestone(p, now = new Date()) {
  const off = timeOff(p, now),
    step = currentStep(path(p, now))?.id,
    heavy = toPay(p).filter(isHeavy),
    plan = debtPlan(p, now),
    first = plan.debts
      .filter(d => heavy.some(x => x.id === d.id) && d.doneAt != null)
      .sort((a, b) => a.doneAt - b.doneAt)[0],
    when = m => monthYear(addMonths(now, m));
  if (off?.short) return `Next: pay is back in ${off.back}`;
  if (step === 'cover') return 'Next: a month that ends with money left';
  if (step === 'littlee') return `Next: a starter emergency fund of ${money(littleE(p))}`;
  if (step === 'match') return 'Next: your full 401(k) match';
  if (step === 'heavy' && first)
    return `Next: ${labelOf(heavy.find(d => d.id === first.id))} paid off by ${when(first.doneAt)}`;
  if (step === 'bige' && bigE(p).v != null) return `Next: a full emergency fund of ${money(bigE(p).v)}`;
  if ((netWorth(p).v ?? 0) < 0) return 'Next: net worth back to $0';
  return 'Next: keep the plan going this month';
}

// The gentle way in: a net worth under zero, or an FI date more than 20 years off. Then Today leads with the first
// next step and the next milestone, and the big numbers wait one tap down. gentle: false shows Today as it is.
/** @param {Plan} p */
export function lead(p, now = new Date()) {
  const nw = netWorth(p).v,
    fc = forecast(p, now),
    far = fc ? fc.fiAt == null || fc.fiAt / 12 > FAR_YEARS : false,
    gentle = (nw != null && nw < 0) || far,
    first = thingsToDo(p, now, 1)[0];
  return {
    gentle,
    why: nw != null && nw < 0 ? 'below' : far ? 'far' : null,
    first: first?.title ?? null,
    milestone: nextMilestone(p, now),
  };
}

// Net worth in so many years, if every spare dollar follows the plan: today's net worth, plus what cash and
// investments grow by (the forecast), plus what the debts come down by (the payoff plan).
/** @param {Plan} p */
export function netWorthPath(p, now = new Date(), years = [0, 5, 10, 20]) {
  const nw = netWorth(p).v,
    fc = forecast(p, now),
    owed = debtPlan(p, now).owed;
  if (nw == null || !fc) return null;
  return years.map(y => ({ years: y, v: y ? Math.round(worthAt(nw, fc, owed, y * 12)) : nw }));
}

// The real plan and a what-if side by side: the FI date, the money left each month, and net worth along the way.
/** @param {Plan} p @param {Plan} q */
export function sideBySide(p, q, now = new Date()) {
  // A line with no amount yet, or a month that is short, has what it waits for in place of a date or a later balance.
  const until = (x, reads = 'fi') => {
      const w = noDate(x, reads, now);
      return w && cap(w);
    },
    fiWords = x => {
      if (isRetired(x)) return drawTile(x)?.value ?? 'Not yet';
      const fc = forecast(x, now),
        wait = until(x);
      if (wait || fc?.fiAt == null) return wait ?? 'Not in view yet';
      return `${monthYear(addMonths(now, fc.fiAt))} (age ${Math.round(fc.fiAge)})`; // rounded, as on every screen
    },
    // The age picked: its own row, apart from the age the plan reaches.
    picked = x => (notCounted(x).needs('invested') ? until(x, 'invested') : pickedSay(retirement(x, now))),
    surplus = x => (leftOver(x).v == null ? null : leftOver(x).v + (x.a?.adj_invest ?? 0)),
    a = netWorthPath(p, now),
    b = netWorthPath(q, now);
  return [
    {
      label: isRetired(p) ? 'Taken from savings each year' : 'Work optional, following your plan',
      ...{ real: fiWords(p), what: fiWords(q) },
    },
    { label: 'To stop at the age you picked', real: picked(p), what: picked(q) },
    { label: `Left each month${timeOff(p, now) ? ' with pay' : ''}`, real: say(surplus(p)), what: say(surplus(q)) },
    ...(a && b
      ? a.map((x, i) => ({
          label: x.years ? `Net worth in ${x.years} years` : 'Net worth today',
          real: (x.years ? until(p) : null) ?? money(x.v),
          what: (x.years ? until(q) : null) ?? money(b[i].v),
        }))
      : []),
  ];
}
