// SPDX-License-Identifier: AGPL-3.0-only
// What one thing changes on the lifetime plan (Plan, Goals: the Social Security answer, spec F222; a pension, F209;
// life events, F233 through js/math/lifesim.js). Pure: no DOM, no storage. It runs one engine, js/math/lifetime.js,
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
  if (!retired) return { age: earliestFreedom(x, ref, { until: Math.max(LC_UNTIL, x.age) }).age, short: null, last: x.planAge };
  const run = lifetime({ ...x, retireAge: x.age }, ref);
  return { age: run.ok ? x.age : null, short: run.ranOutAge, last: x.planAge };
}
// What has to be there on the day work stops at `age` for the money to last: the least amount that works, to $100, in
// the mix of accounts the plan would hold that day. mixOf: the plan whose mix is used, so two answers at one age are
// compared like for like. Null when no amount up to 500 times a year of spending works.
export function lcNeeded(x, ref, age, { mixOf = x } = {}) {
  const day = lifetime({ ...mixOf, retireAge: age }, ref).atStop, total = day.taxable + day.pretax + day.roth, share = k => (total > 0 ? day[k] / total : k === 'taxable' || k === 'basis' ? 1 : 0);
  const P = x.partner, from = { ...x, age, retireAge: age, partner: P ? { ...P, age: P.age + age - x.age } : null };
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
  return { rows, at, retired, today: plans.none.age, counted: full.monthly > 0 };
}
// SPEC F209. without and with: the same file, the pension left out and in.
export function lcPension(without, with_, ref, { retired = false } = {}) {
  const a = lcOutcome(without, ref, { retired }), b = lcOutcome(with_, ref, { retired }), at = retired ? without.age : a.age ?? b.age;
  const needed = p => (at == null ? null : lcNeeded(p, ref, at, { mixOf: without }));
  return { without: { ...a, needed: needed(without) }, with: { ...b, needed: needed(with_) }, at, retired, today: without.age };
}

// ---------- the words ----------
const cap = t => t.charAt(0).toUpperCase() + t.slice(1);
const near = v => Math.round(v / 1000) * 1000;
// What `a` does next to `b`: "work can be optional 2 years sooner than without it". than: how b reads after "than"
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
  if (b.age == null) return `work can become optional. ${Than}, no stopping age up to ${LC_UNTIL} makes the money last to ${a.last}`;
  if (a.age == null) return `no stopping age up to ${LC_UNTIL} makes the money last to ${a.last}. ${Than}, work can become optional`;
  const d = a.age - b.age;
  if (!d) return a.age === today ? `work can be optional today, the same as ${than}` : `no change in whole years in when work can be optional, compared with ${beside}`;
  return `work can be optional ${lcYears(d)} ${d > 0 ? 'later' : 'sooner'} than ${than}`;
}
// What it does to the amount needed at the same stopping age. Said to the nearest $1,000; under that, nothing.
function amount(a, b, money, retired) {
  if (a.needed == null || b.needed == null) return '';
  const d = near(a.needed - b.needed);
  return d ? `. ${retired ? 'Lasting that long' : 'Stopping at the same age'} takes about ${money(Math.abs(d))} ${d < 0 ? 'less' : 'more'}` : '';
}
// What this result counts that the date at the top does not: said wherever one of these results is shown.
export const lcBasis = last => `Whole years, on a steady market, to age ${last}. This counts income tax, your Social Security answer and any pension. The date at the top counts none of them, so the two can differ.`;
const ageLine = (r, name, retired) => (retired ? `${name}: ${r.short == null ? `lasts to ${r.last}` : `runs short at ${r.short}`}.` : `${name}: ${r.age == null ? `no stopping age up to ${LC_UNTIL} works` : `work can stop at ${r.age}`}.`);
// The amounts at one age, side by side. list: [name, row].
const needText = (list, at, retired, money) => `What it takes ${retired ? `today, at ${at}` : `on the day work stops at ${at}`}, the least that lasts: ${list.map(([name, r]) => `${name} ${r.needed == null ? 'out of reach' : near(r.needed) ? `about ${money(near(r.needed))}` : 'nothing more'}`).join('; ')}.`;

const SS_NAMES = { full: 'Benefits as scheduled', cut: 'Benefits reduced', none: 'Benefits left out' };
export function lcSsWords(C, money) {
  const [full, cut, none] = C.rows, o = { retired: C.retired, today: C.today };
  const pay = r => (r.now && r.partnerFrom == null ? `about ${money(Math.round(r.monthly / 10) * 10)} a month` : `about ${money(Math.round(r.monthly / 10) * 10)} a month ${r.from != null && r.partnerFrom != null ? 'for the two of you' : `from ${r.from ?? 'your partner\'s claim age'}`}`);
  const text = r => (!C.counted ? 'No benefit is counted: there is no pay on file and no number from your Social Security statement. Add either one and the three answers can be compared.'
    : r.key === 'none' ? `${SS_NAMES.none}: ${next(none, full, { than: 'with benefits as scheduled', beside: 'benefits as scheduled' }, o)}${amount(none, full, money, C.retired)}.`
      : `${SS_NAMES[r.key]}, ${pay(r)}: ${next(r, none, { than: 'with no Social Security', beside: 'no Social Security' }, o)}${amount(r, none, money, C.retired)}.`);
  const rows = C.rows.map(r => ({ ...r, text: text(r) })), mine = rows.find(r => r.picked) ?? rows[0];
  if (!C.counted) return { lead: mine.text, rows: [], math: [] };
  return { lead: mine.text, rows, basis: lcBasis(full.last), math: [
    'The same plan is run three times, one year at a time from today, once for each answer.',
    ...C.rows.map(r => ageLine(r, SS_NAMES[r.key], C.retired)),
    C.at == null ? null : needText(C.rows.map(r => [SS_NAMES[r.key].toLowerCase(), r]), C.at, C.retired, money),
    'A benefit covers part of each year once it starts, so less comes out of your money. Stopping sooner lowers an estimated benefit, and up to 85% of a benefit can be taxed. Both are counted. When what comes in already covers a year, more of it changes nothing. In today\'s dollars.',
  ].filter(Boolean) };
}
export function lcPensionWords(E, money) {
  const o = { retired: E.retired, today: E.today };
  return { text: `With it, ${next(E.with, E.without, { than: 'without it', beside: 'the plan without it' }, o)}${amount(E.with, E.without, money, E.retired)}.`, basis: lcBasis(E.with.last), math: [
    'The same plan is run twice, one year at a time from today, without the pension and with it, on your Social Security answer.',
    ageLine(E.without, 'Without it', E.retired), ageLine(E.with, 'With it', E.retired),
    E.at == null ? null : needText([['without it', E.without], ['with it', E.with]], E.at, E.retired, money),
    'It is taxed as income. If it starts while you still work, what is left after tax is saved. Once work stops, any of it past what the year costs is taken as spent, not saved.',
  ].filter(Boolean) };
}
