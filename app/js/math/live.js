// SPDX-License-Identifier: AGPL-3.0-only
// A live call with a client (SLAM-LIVECALL-1): what changed in the plan during the call, the recap to send, the
// what-if next to the real plan, the gentle way in when the big numbers are far off, and the one-page summary to
// print. Pure: it takes plans and returns numbers and words.
import { netWorth, leftOver, littleE, bigE, toPay, isHeavy, goalPlans } from './picture.js?v=44679c39';
import { forecast } from './forecast.js?v=44679c39';
import { debtPlan } from './moves.js?v=44679c39';
import { path, currentStep } from './path.js?v=44679c39';
import { thingsToDo } from './todo.js?v=44679c39';
import { fourNumbers } from './today.js?v=44679c39';
import { keyDates } from './outlook.js?v=44679c39';
import { labelOf } from './flow.js?v=44679c39';
import { money, monthYear, addMonths } from './fmt.js?v=44679c39';
/** @typedef {import('../types.js').Plan} Plan */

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

// The next milestone on the road, in a few words, for the gentle way in ("Next: $1,000 buffer").
/** @param {Plan} p */
export function nextMilestone(p, now = new Date()) {
  const step = currentStep(path(p))?.id,
    heavy = toPay(p).filter(isHeavy),
    plan = debtPlan(p, now),
    first = plan.debts
      .filter(d => heavy.some(x => x.id === d.id) && d.doneAt != null)
      .sort((a, b) => a.doneAt - b.doneAt)[0],
    when = m => monthYear(addMonths(now, m));
  if (step === 'cover') return 'Next: a month that ends with money left';
  if (step === 'littlee') return `Next: ${money(littleE(p))} buffer`;
  if (step === 'heavy' && first)
    return `Next: ${labelOf(heavy.find(d => d.id === first.id))} paid off by ${when(first.doneAt)}`;
  if (step === 'bige' && bigE(p).v != null) return `Next: big e, ${money(bigE(p).v)} saved`;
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
  return years.map(y => {
    const m = y * 12,
      liquid = fc.liquid[Math.min(m, fc.liquid.length - 1)] - fc.liquid[0],
      paid = owed[0] - owed[Math.min(m, owed.length - 1)];
    return { years: y, v: Math.round(nw + liquid + paid) };
  });
}

// The real plan and a what-if side by side: the FI date, the money left each month, and net worth along the way.
/** @param {Plan} p @param {Plan} q */
export function sideBySide(p, q, now = new Date()) {
  const fiWords = x => {
      const fc = forecast(x, now);
      return fc?.fiAt == null
        ? 'Not in view yet'
        : `${monthYear(addMonths(now, fc.fiAt))} (age ${Math.floor(fc.fiAge)})`;
    },
    surplus = x => (leftOver(x).v == null ? null : leftOver(x).v + (x.a?.adj_invest ?? 0)),
    a = netWorthPath(p, now),
    b = netWorthPath(q, now);
  return [
    { label: 'Work optional (FI)', real: fiWords(p), what: fiWords(q) },
    { label: 'Left each month', real: say(surplus(p)), what: say(surplus(q)) },
    ...(a && b
      ? a.map((x, i) => ({
          label: x.years ? `Net worth in ${x.years} years` : 'Net worth today',
          real: money(x.v),
          what: money(b[i].v),
        }))
      : []),
  ];
}

// The one- to two-page summary a coach prints or saves as a PDF: the snapshot numbers, goals, the timeline to FI,
// and next steps.
/** @param {Plan} p */
export function summary(p, now = new Date()) {
  return {
    day: now.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }),
    numbers: fourNumbers(p, now).map(n => [n.label, n.value]),
    goals: goalPlans(p, now).map(g => [`Money for ${g.name}`, `${money(g.cost)} by ${g.by}`]),
    timeline: keyDates(p, now)
      .filter(d => d.m != null)
      .sort((x, y) => x.m - y.m)
      .map(d => [d.label, d.m <= 0 ? 'Done' : monthYear(addMonths(now, d.m))]),
    steps: thingsToDo(p, now, 3).map(m => m.title),
  };
}
