// SPDX-License-Identifier: AGPL-3.0-only
// What one thing changes on the lifetime plan (Plan, Goals: the Social Security answer, spec F222; a pension, F209;
// life events, F233 through js/math/lifesim.js; a best case with its own cost a month, F235). Pure: no DOM, no storage. It runs one engine, js/math/lifetime.js,
// once with the thing and once without, on the input js/lifetime/inputs.js builds from the person's file, and says the
// difference in whole years. No second projection.
// Two questions, by where the person is. Still working: the first age from today at which work can stop and the money
// lasts to the plan's last year. Retired (no pay from work): how long the money lasts from today.
import { lifetime, earliestFreedom, worked } from './lifetime.js';

export const LC_UNTIL = 80; // stopping ages are tried up to here, the same as the Lifetime plan
export const lcYears = n => (Math.abs(n) === 1 ? 'a year' : `${Math.abs(n)} years`);
// One plan's answer: { age: the earliest stopping age (null: none up to LC_UNTIL), short: the age the money runs short
// (retired only; null: it lasts), last: the plan's last year }.
export function lcOutcome(x, ref, { retired = false } = {}) {
  const last = lcUntil(x).age;
  if (!retired) return { age: earliestFreedom(x, ref, { until: Math.max(LC_UNTIL, x.age) }).age, short: null, last };
  const run = lifetime({ ...x, retireAge: x.age }, ref);
  return { age: run.ok ? x.age : null, short: run.ranOutAge, last };
}
// What has to be there on the day work stops at `age` for the money to last: the least amount that works, to $100, in
// the mix of accounts the plan would hold that day. mixOf: the plan whose mix is used, so two answers at one age are
// compared like for like. Null when no amount up to 500 times a year of spending works.
export function lcNeeded(x, ref, age, { mixOf = x } = {}) {
  const day = lifetime({ ...mixOf, retireAge: age }, ref).atStop, total = day.taxable + day.pretax + day.roth, share = k => (total > 0 ? day[k] / total : k === 'taxable' || k === 'basis' ? 1 : 0);
  const P = x.partner, tax = x.tax?.year == null ? x.tax : { ...x.tax, year: x.tax.year + age - x.age }, from = { ...x, tax, age, retireAge: age, partner: P ? { ...P, age: P.age + age - x.age } : null };
  const lasts = v => worked(lifetime({ ...from, start: Object.fromEntries(['taxable', 'pretax', 'roth', 'rothFree', 'basis'].map(k => [k, v * share(k)])) }, ref), from);
  if (lasts(0)) return 0;
  const most = 500 * Math.max(1, x.spendingAfter); let lo = 0, hi = Math.max(100000, x.spendingAfter * 10);
  while (!lasts(hi)) { lo = hi; hi *= 2; if (lo > most) return null; }
  while (hi - lo > 100) { const mid = (lo + hi) / 2; if (lasts(mid)) hi = mid; else lo = mid; }
  return hi;
}
// The benefits a month once both are paid, at a stopping age, after any cut. { monthly, from: the ages they start }.
export function lcBenefit(x, stopAge) {
  const at = o => (typeof o?.yearly === 'function' ? o.yearly(stopAge) : o?.yearly ?? 0), mine = at(x.ss), theirs = at(x.partner?.ss);
  return { monthly: (mine + theirs) / 12 * (x.ssCut?.payable ?? 1), from: mine > 0 ? x.ss.claimAge : null, partnerFrom: theirs > 0 ? x.partner.ss.claimAge : null, now: mine > 0 && x.ss.claimAge <= x.age };
}

// SPEC F222. plans: { full, cut, none }, the same file with each answer. picked: 'Full scheduled', 'Reduced %', 'None'.
export const LC_SS = [['Full scheduled', 'full'], ['Reduced %', 'cut'], ['None', 'none']];
export function lcSocialSecurity(plans, ref, { picked = 'Full scheduled', retired = false } = {}) {
  const rows = LC_SS.map(([choice, key]) => { const out = lcOutcome(plans[key], ref, { retired }); return { choice, key, picked: choice === picked, ...out, ...lcBenefit(plans[key], out.age ?? plans[key].age) }; });
  const [full, cut, none] = rows, at = retired ? plans.none.age : none.age ?? cut.age ?? full.age;
  for (const r of rows) r.needed = at == null ? null : lcNeeded(plans[r.key], ref, at, { mixOf: plans.none });
  return { rows, at, retired, today: plans.none.age, counted: full.monthly > 0, eases: lcEases(plans.none), until: lcUntil(plans.none).text };
}
// SPEC F209. without and with: the same file, the pension left out and in.
export function lcPension(without, with_, ref, { retired = false } = {}) {
  const a = lcOutcome(without, ref, { retired }), b = lcOutcome(with_, ref, { retired }), at = retired ? without.age : a.age ?? b.age;
  const needed = p => (at == null ? null : lcNeeded(p, ref, at, { mixOf: without }));
  return { without: { ...a, needed: needed(without) }, with: { ...b, needed: needed(with_) }, at, retired, today: without.age, eases: lcEases(without), until: lcUntil(without).text };
}

// SPEC F235, the best case. One thing changes on the plan as it is: what a month costs once work is optional. cost: that
// whole month, in today's dollars. gap: how much more (or less, under zero) than the month the plan counts now. keep: what
// more to save each month, from today until the stopping age the plan has now, to live it from that same age (0: nothing
// more; null: the plan has no such age, no working year is left before it, or saving alone does not do it).
const LC_KEEP_MOST = 50000;
function lcKeep(x, ref, age) {
  if (age == null || age <= x.age) return null;
  const works = v => { const p = { ...x, retireAge: age, blocks: [...(x.blocks || []), { fromAge: x.age, toAge: age - 1, income: v * 12, when: 'work' }] }; return worked(lifetime(p, ref), p); };
  if (works(0)) return 0;
  let lo = 0, hi = 500;
  while (!works(hi)) { lo = hi; hi *= 2; if (hi > LC_KEEP_MOST) return null; }
  while (hi - lo > 1) { const mid = (lo + hi) / 2; if (works(mid)) hi = mid; else lo = mid; }
  return hi;
}
export function lcDream(x, ref, { cost, retired = false } = {}) {
  const dream = { ...x, spendingAfter: cost * 12 }, a = lcOutcome(x, ref, { retired }), b = lcOutcome(dream, ref, { retired }), at = retired ? x.age : a.age ?? b.age;
  const needed = p => (at == null ? null : lcNeeded(p, ref, at, { mixOf: x })), later = !retired && a.age != null && (b.age == null || b.age > a.age);
  const day = at == null ? null : lifetime({ ...x, retireAge: at }, ref).atStop, have = day ? day.taxable + day.pretax + day.roth : null; // what the plan as it is holds that day (retired: today)
  return { have, plan: { ...a, monthly: x.spendingAfter / 12, needed: needed(x) }, dream: { ...b, monthly: cost, needed: needed(dream) }, at, gap: cost - x.spendingAfter / 12, later, keep: later ? lcKeep(dream, ref, a.age) : 0,
    retired, today: x.age, eases: lcEases(x), until: lcUntil(x).text };
}
// Amounts to tap for that month: a quarter more than the plan counts now, half more, and double, to the nearest $100.
export const lcDreamPicks = monthly => (monthly > 0 ? [...new Set([1.25, 1.5, 2].map(k => Math.round(monthly * k / 100) * 100))].filter(v => v > monthly) : []);

// The age spending starts to ease on this plan, null when it stays the same all the way.
export const lcEases = x => (x.eras && x.eras.slowGoAge != null && (x.eras.slowGo ?? 1) < 1 ? x.eras.slowGoAge : null);

// The plan's last year, in the person's own age. With two people it runs until the younger one reaches the plan's last
// age (js/math/lifetime.js), so the older one is past it. Words end where the picture ends.
export function lcUntil(x) {
  const gap = x.partner ? Math.max(0, x.age - x.partner.age) : 0, age = x.planAge + gap;
  return { age, partnerAge: gap ? x.planAge : null, text: gap ? `age ${age}, when your partner is ${x.planAge}` : `age ${age}` };
}
// The line under the date at the top of Goals: the rule its age follows, and the two ages of the Lifetime plan by name.
// top: { rate, age }. steady, history: those two ages (null: not known, or none works). last: lcUntil's text or an age.
export function lcTopLine({ top, steady = null, history = null, last = null } = {}) {
  if (!(top?.rate > 0) || top.age == null) return null;
  const rule = `Age ${top.age} follows the ${Math.round(10 / top.rate) / 10} times rule, money that lasts for good.`;
  return steady == null ? rule : `${rule} Spent down to ${typeof last === 'string' ? last : `age ${last}`}, it is ${steady} ${LC_MARKET}${history == null ? '' : ` and ${history} on market history`}.`;
}

// ---------- the words ----------
const cap = t => t.charAt(0).toUpperCase() + t.slice(1);
const near = v => Math.round(v / 1000) * 1000;
// The market these ages are worked out on, said beside every age: the Lifetime plan's big number is on market history.
export const LC_MARKET = 'on a steady market';
// What `a` does next to `b`: "work can be optional at 49 on a steady market, 2 years sooner than without it". than: how b reads after "than"
// ("without it"). beside: how b reads after "compared with" ("the plan without it").
function next(a, b, { than, beside }, { retired, today }) {
  const Than = cap(than);
  if (retired) {
    if (a.short == null && b.short == null) return `your money lasts to ${a.last}, the same as ${than}`;
    if (a.short == null) return `your money lasts to ${a.last}. ${Than}, it runs short at ${b.short}`;
    if (b.short == null) return `your money runs short at ${a.short}. ${Than}, it lasts to ${b.last}`;
    const d = a.short - b.short;
    return d ? `your money runs short at ${a.short}, ${lcYears(d)} ${d > 0 ? 'later' : 'sooner'} than ${than}` : `your money runs short at ${a.short}, the same year as ${than}`;
  }
  if (a.age == null && b.age == null) return `no stopping age up to ${LC_UNTIL} makes the money last to ${a.last}, the same as ${than}`;
  if (b.age == null) return `work can be optional at ${a.age} ${LC_MARKET}. ${Than}, no stopping age up to ${LC_UNTIL} makes the money last to ${a.last}`;
  if (a.age == null) return `no stopping age up to ${LC_UNTIL} makes the money last to ${a.last}. ${Than}, work can be optional at ${b.age} ${LC_MARKET}`;
  const d = a.age - b.age;
  if (!d) return a.age === today ? `work can be optional today, the same as ${than}` : `work can be optional at ${a.age} ${LC_MARKET}, no change in whole years compared with ${beside}`;
  return `work can be optional at ${a.age} ${LC_MARKET}, ${lcYears(d)} ${d > 0 ? 'later' : 'sooner'} than ${than}`;
}
// What it does to the amount needed at the same stopping age. Said to the nearest $1,000; under that, nothing.
function amount(a, b, money, retired) {
  if (a.needed == null || b.needed == null) return '';
  const d = near(a.needed - b.needed);
  return d ? `. ${retired ? 'Lasting that long' : 'Stopping at the same age'} takes about ${money(Math.abs(d))} ${d < 0 ? 'less' : 'more'}` : '';
}
// Why this age and the date at the top of Goals differ: two rules. The date at the top (M50, M53) wants a year of
// spending over the withdrawal rate, 25 times at 4%, which can last for good. This one may spend the money down to the
// plan's last year. Said wherever one of these results is shown. eases: the age spending starts to ease (lcEases).
// top: { rate, age }, the FI date's withdrawal rate and the age it lands on, or null when no date is shown there.
export function lcBasis(last, { retired = false, eases = null, top = null, until = null } = {}) {
  const to = until ?? `age ${last}`; // a couple's last year is named by both ages (lcUntil)
  const counts = `income tax, your Social Security answer and any pension${eases == null ? '' : `, and spending that eases from age ${eases}`}`;
  if (retired) return `This asks whether your money lasts to ${to}, so it may be spent down by then. It counts ${counts}.`;
  const times = top?.rate > 0 ? Math.round(10 / top.rate) / 10 : null;
  return `This spends your money down to ${to}.${times ? ` The date at the top${top.age != null ? ` (age ${top.age})` : ''} follows a different rule: ${times} times a year of spending, enough to last for good. That is why the two ages can differ.` : ''} This one also counts ${counts}. Your Lifetime plan tests the same plan on market history, which can ask for a later age.`;
}
const ageLine = (r, name, retired) => (retired ? `${name}: ${r.short == null ? `lasts to ${r.last}` : `runs short at ${r.short}`}.` : `${name}: ${r.age == null ? `no stopping age up to ${LC_UNTIL} works` : `work can stop at ${r.age}`}.`);
// The amounts at one age, side by side. list: [name, row].
const needText = (list, at, retired, money) => `What it takes ${retired ? `today, at ${at}` : `on the day work stops at ${at}`}, the least that lasts: ${list.map(([name, r]) => `${name} ${r.needed == null ? 'out of reach' : near(r.needed) ? `about ${money(near(r.needed))}` : 'nothing more'}`).join('; ')}.`;

const SS_NAMES = { full: 'Benefits as scheduled', cut: 'Benefits reduced', none: 'Benefits left out' };
export function lcSsWords(C, money, { top = null } = {}) {
  const [full, cut, none] = C.rows, o = { retired: C.retired, today: C.today };
  const pay = r => (r.now && r.partnerFrom == null ? `about ${money(Math.round(r.monthly / 10) * 10)} a month` : `about ${money(Math.round(r.monthly / 10) * 10)} a month ${r.from != null && r.partnerFrom != null ? 'for the two of you' : `from ${r.from ?? 'your partner\'s claim age'}`}`);
  const text = r => (!C.counted ? 'No benefit is counted: there is no pay on file and no number from your Social Security statement. Add either one and the three answers can be compared.'
    : r.key === 'none' ? `${SS_NAMES.none}: ${next(none, full, { than: 'with benefits as scheduled', beside: 'benefits as scheduled' }, o)}${amount(none, full, money, C.retired)}.`
      : `${SS_NAMES[r.key]}, ${pay(r)}: ${next(r, none, { than: 'with no Social Security', beside: 'no Social Security' }, o)}${amount(r, none, money, C.retired)}.`);
  const rows = C.rows.map(r => ({ ...r, text: text(r) })), mine = rows.find(r => r.picked) ?? rows[0];
  if (!C.counted) return { lead: mine.text, rows: [], math: [] };
  return { lead: mine.text, rows, basis: lcBasis(full.last, { retired: C.retired, eases: C.eases, top, until: C.until }), math: [
    `The same plan is run three times, one year at a time from today, once for each answer. Whole years, ${LC_MARKET}.`,
    ...C.rows.map(r => ageLine(r, SS_NAMES[r.key], C.retired)),
    C.at == null ? null : needText(C.rows.map(r => [SS_NAMES[r.key].toLowerCase(), r]), C.at, C.retired, money),
    'A benefit covers part of each year once it starts, so less comes out of your money. Stopping sooner lowers an estimated benefit, and up to 85% of a benefit can be taxed. Both are counted. When what comes in already covers a year, more of it changes nothing. In today\'s dollars.',
  ].filter(Boolean) };
}
export function lcPensionWords(E, money, { top = null } = {}) {
  const o = { retired: E.retired, today: E.today };
  return { text: `With it, ${next(E.with, E.without, { than: 'without it', beside: 'the plan without it' }, o)}${amount(E.with, E.without, money, E.retired)}.`, basis: lcBasis(E.with.last, { retired: E.retired, eases: E.eases, top, until: E.until }), math: [
    `The same plan is run twice, one year at a time from today, without the pension and with it, on your Social Security answer. Whole years, ${LC_MARKET}.`,
    ageLine(E.without, 'Without it', E.retired), ageLine(E.with, 'With it', E.retired),
    E.at == null ? null : needText([['without it', E.without], ['with it', E.with]], E.at, E.retired, money),
    'It is taxed as income. If it starts while you still work, what is left after tax is saved. Once work stops, any of it past what the year costs is taken as spent, not saved.',
  ].filter(Boolean) };
}
// Lead: what it does to the age, and to the amount needed at the same age. keep: what would hold the age. gap: the two months side by side.
// month: { left: what is left in the month now (M27, below zero: short; null: not known), counted: the plan already counts
// what is left as going in }. Said beside what more to save, so the same money is never asked for as if it were free.
function lcMonthWords(keep, month, up) {
  const left = month?.left ?? null;
  if (left == null) return '';
  if (left <= -0.5) return ` Your month is ${up(-left)} short now, so that is about ${up(Math.ceil(keep / 10) * 10 - left)} a month to find in all.`;
  if (left < 0.5) return ' Nothing is left in your month now, so all of it is still to find.';
  if (month.counted) return ` Your plan already counts the ${up(left)} left in your month, so this is on top of that: more coming in or less going out.`;
  const rest = Math.ceil(keep / 10) * 10 - left;
  return rest <= 0 ? ` Your month has ${up(left)} left that your plan does not count as saved: that covers it.` : ` Your month has ${up(left)} left that your plan does not count as saved, so about ${up(rest)} is still to find.`;
}
// What it takes next to what there is, so an amount is never read as a debt or as all still to come.
function lcTakes(D, money) {
  const need = D.dream.needed == null ? 0 : near(D.dream.needed), have = near(D.have ?? 0);
  if (!need || D.have == null || need === near(D.plan.needed ?? 0)) return ''; // the same as the plan as it is: nothing to add
  const short = need > have ? `, about ${money(need - have)} short of that` : '';
  return D.retired ? `. Lasting that long takes about ${money(need)}. You have about ${money(have)}${short}` : `. Stopping at ${D.at} takes about ${money(need)}. Your plan has about ${money(have)} by then${short}`;
}
export function lcDreamWords(D, money, { top = null, month: now = null } = {}) {
  const o = { retired: D.retired, today: D.today }, month = `the ${money(D.plan.monthly)} a month your plan counts now`, up = v => money(Math.ceil(v / 10) * 10);
  return { lead: `At ${money(D.dream.monthly)} a month, ${next(D.dream, D.plan, { than: `on ${month}`, beside: month }, o)}${lcTakes(D, money)}.`,
    gap: Math.abs(D.gap) < 1 ? null : `That is ${money(Math.abs(D.gap))} a month ${D.gap > 0 ? 'more' : 'less'} than your plan counts ${D.retired ? 'now' : 'once work stops'}.`,
    keep: !D.later ? null : D.keep != null ? `To live it from ${D.plan.age}, the age your plan has now: save about ${up(D.keep)} a month more from today until then.${lcMonthWords(D.keep, now, v => money(Math.round(v)))}`
      : D.plan.age <= D.today ? 'Work is optional today on what your plan counts now, so no working year is left before it to save more in. The later age is what this one asks.'
        : `Saving more is not enough on its own to live it from ${D.plan.age}. A later age, a smaller cost or some income after that does it.`,
    basis: lcBasis(D.dream.last, { retired: D.retired, eases: D.eases, top, until: D.until }), math: [
      `The same plan is run twice, one year at a time from today: on ${money(D.plan.monthly)} a month ${D.retired ? '' : 'after work '}and on ${money(D.dream.monthly)}. Nothing else changes. Whole years, ${LC_MARKET}.`,
      ageLine(D.plan, 'As your plan is', D.retired), ageLine(D.dream, 'Your best case', D.retired),
      D.at == null ? null : needText([['as your plan is', D.plan], ['your best case', D.dream]], D.at, D.retired, money),
      D.later && D.keep > 0 ? `Saving ${up(D.keep)} a month more: every month from ${D.today} until ${D.plan.age}, already taxed, on top of what your plan saves. The least that makes the money last.` : null,
      'The cost is the whole month: home, food, health care, everything, in today\'s dollars. Tax on what you take out is counted on top.',
    ].filter(Boolean) };
}
