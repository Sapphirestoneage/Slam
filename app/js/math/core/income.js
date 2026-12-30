// SPDX-License-Identifier: AGPL-3.0-only
// Income as a list of sources (ticket 18). Each source is complete on its own: what it is, whose it is, how much and
// how often, steady or varies, and how long it keeps coming. The paycheck of the main job stays in its own two
// answers (pay_every, pay_amt); every other source is a line in plan.sources. Unemployment is one kind of source.
import { money } from './fmt.js?v=7736e8d6';
import { PAYS_A_MONTH } from './rules.js?v=7736e8d6';
/** @typedef {import('../../types.js').Plan} Plan */

// The kinds of source, in the order they are offered. ends: this kind runs out, so "how long" is asked.
export const SOURCE_KINDS = {
  job: { name: 'Another job', sub: 'A second paycheck' },
  gig: { name: 'Gig or freelance', sub: 'Driving, tutoring, projects', varies: true },
  biz: { name: 'Side business', sub: 'What is left after its costs', varies: true },
  unemp: { name: 'Unemployment', sub: 'It pays by the week', ends: true, per: 'week' },
  family: { name: 'Family help', sub: 'Money someone sends you' },
  life: { name: 'Social Security or a pension', sub: 'It comes every month, for life' },
  school: { name: 'School money', sub: 'Fellowship, stipend, scholarship, work-study', ends: true },
  other: { name: 'Something else', sub: 'Benefits, child support, rent, a pension' },
};
export const SCHOOL = [
  ['stipend', 'Fellowship or stipend'],
  ['grant', 'Scholarship or grant'],
  ['workstudy', 'Work-study'],
  ['assist', 'Assistantship'],
];
export const PER = [
  ['week', 'A week'],
  ['two_weeks', 'Every 2 weeks'],
  ['month', 'A month'],
  ['year', 'A year'],
];
// School money has its own rhythms (Eli, Dec 12 2026): "How often does this money come in?" A semester is counted
// as two a year. "It varies" is kept as a typical month, marked as varying.
export const SCHOOL_PER = [
  ['month', 'Monthly', 'How much a month, after taxes?'],
  ['semester', 'Each semester', 'How much each semester, after taxes?'],
  ['year', 'Once a year', 'How much a year, after taxes?'],
  ['varies', 'It varies', 'About how much in a typical month, after taxes?'],
];
export const schoolPer = s => (s.varies ? 'varies' : SCHOOL_PER.some(([k]) => k === s.per) ? s.per : 'month');
// How long a source keeps coming, in months. Not sure (or not asked): no end is counted.
export const MONTHS_FOR = { m1: 1, m3: 3, m6: 6, m12: 12 };
const PER_MONTH = { ...PAYS_A_MONTH, year: 1 / 12, semester: 2 / 12 };

// "What do you do?" is pick-all-that-apply. The plan still needs one main state for its rules (who is earning, who is
// between jobs). With one pick that brings in money, that is it. With more than one the person is asked "Which
// brings in the most money?" (work_main) and their answer is the main state (Eli, Dec 12 2026). The order below only
// stands in until that question is answered, as for a plan saved before it existed.
export const MAIN = ['job', 'self', 'gigs', 'between', 'student'];
export const mainWork = (works, main) => {
  const picks = [].concat(works ?? []);
  return MAIN.includes(main) && picks.includes(main) ? main : (MAIN.find(k => picks.includes(k)) ?? 'none');
};

// Retired: "Retired" is one of the picks and nothing else is the main work (the main state is then 'none').
/** @param {Plan} p */
export const isRetired = p =>
  ['none', 'retired'].includes(p.a?.work) && [].concat(p.a?.works ?? [], p.a?.work ?? []).includes('retired');

// Working for yourself with no employer plan (gigs or your own business, and no match on record): there is no match
// to get, and the account from work is a solo 401(k) or a SEP IRA (Eli, Dec 12 2026).
/** @param {Plan} p */
export const soloWork = p => ['gigs', 'self'].includes(p.a?.work) && !p.a?.match;

// Temporary money (part 5): a source with an end (how long, or an end date). Income that ends is never part of the
// baseline, the planner's usual rule: it never raises typical or planned spending (math/core/rough.js) and the plan stops
// counting it the month it ends (forecast.js). Where it goes is only asked: with no answer it covers the month
// while it lasts. A plan saved before the question existed reads the same way.
export const GOES = [
  ['debt', 'To debt'],
  ['efund', 'To my emergency fund'],
  ['goal', 'To a goal'],
  ['invest', 'To investing'],
  ['spend', 'I spend it while it lasts'],
];
export const isExtra = s => !!MONTHS_FOR[s.ends] || !!s.until;
/** @param {Plan} p */
export const withoutExtra = p => ({ ...p, sources: (p.sources ?? []).filter(s => !isExtra(s)) });
// The months a source that ends still comes: from its end date (until, '2027-06') when it has one.
export function tempLeft(s, now = new Date()) {
  const [y, m] = (s.until ?? '').split('-').map(Number);
  return m ? Math.max(0, (y - now.getFullYear()) * 12 + m - 1 - now.getMonth()) : (MONTHS_FOR[s.ends] ?? null);
}

/** One source's amount a month, or null when it has no amount yet. Money that pays tuition directly is not cash. */
export const monthly = s =>
  typeof s.amt !== 'number' ? null : s.direct ? 0 : s.amt * (PER_MONTH[s.per ?? 'month'] ?? 1);

// Every source of the plan. A plan saved before sources kept the money that comes in between jobs in two answers
// (between_in, between_for): it reads as one unemployment source, so nothing a person entered is lost.
/** @param {Plan} p @returns {any[]} */
export function sources(p) {
  const old =
    p.a?.work === 'between' && typeof p.a.between_in === 'number'
      ? [{ id: 'between', kind: 'unemp', amt: p.a.between_in, per: 'month', ends: p.a.between_for, old: true }]
      : [];
  return [...old, ...(p.sources || [])];
}
export const sourceName = s =>
  s.name ||
  (s.kind === 'school' && SCHOOL.find(([k]) => k === s.sub)?.[1]) ||
  (SOURCE_KINDS[s.kind] ?? SOURCE_KINDS.other).name;

// The lines of money coming in with no amount yet: not zero, so nothing that reads the month is settled before they are.
/** @param {Plan} p */
export const blankSources = p => sources(p).filter(s => monthly(s) == null);

// What the sources bring in a month, for you ('me') or a partner. null while a source has no amount yet.
/** @param {Plan} p */
export function sourceIncome(p, who = 'me') {
  // A person added to the plan beyond a partner: their sources count with the household's own ('me').
  const mine = sources(p).filter(s => (s.who === 'partner' ? 'partner' : 'me') === who);
  if (mine.some(s => monthly(s) == null)) return { v: null, how: 'A source needs its amount.', n: mine.length };
  const v = mine.reduce((t, s) => t + monthly(s), 0);
  return { v, n: mine.length, how: mine.map(s => `${sourceName(s)} ${money(monthly(s))}`).join(' + ') };
}

// The sources that stop, as [amount a month, the month it stops], and whether one that should have an end has none
// yet (unemployment with no "how long": the runway then leads with the number that does not depend on it).
/** @param {Plan} p */
export function stops(p) {
  const live = sources(p).filter(s => (monthly(s) ?? 0) > 0);
  return {
    ends: live.filter(isExtra).map(s => [monthly(s), tempLeft(s)]),
    open: live.filter(s => s.kind === 'unemp' && !MONTHS_FOR[s.ends]),
  };
}

// Keeps the plan in step after each change (the store runs this): the main work state from the picks, a plan saved
// with between_in moved to a real source, and a date picked for work optional moved to its one home.
/** @param {Plan} p */
export function settleIncome(p) {
  if (!p.a) return p;
  if (Array.isArray(p.a.works)) {
    // An answer to "Which brings in the most money?" that is no longer one of the picks is asked again.
    if (p.a.work_main && !p.a.works.includes(p.a.work_main)) delete p.a.work_main;
    p.a.work = mainWork(p.a.works, p.a.work_main);
  } else if (typeof p.a.work === 'string') p.a.works = [p.a.work];
  const [old] = sources(p).filter(s => s.old);
  if (old) {
    p.sources = [...(p.sources || []), { id: 'between', kind: 'unemp', amt: old.amt, per: 'month', ends: old.ends }];
    for (const k of ['between_in', 'between_for']) {
      if (p.st?.[k]) (p.sources.at(-1).st ??= {})[k === 'between_in' ? 'amt' : 'ends'] = p.st[k];
      delete p.a[k];
      delete p.st?.[k];
    }
    p.a.sources_done = true;
  }
  // When work is optional is the answer retire_age. Goals and life kept a date of its own for it before Dec 27 2026: an
  // age already said stands, and with none said that date becomes the age.
  const want = p.life?.wants?.fi;
  if (want == null) return p;
  const [, kind, n] = /^(age:|y|)(\d+)/.exec(want) ?? [],
    years = kind === 'y' ? Number(n) : Number(n) - new Date().getFullYear(), // 'y5', or a month like '2031-12'
    age = kind === 'age:' ? Number(n) : n && p.a.age != null ? p.a.age + years : null;
  if (p.a.retire_age == null && age != null) {
    p.a.retire_age = age;
    (p.st ??= {}).retire_age = 'guess';
  }
  delete p.life.wants.fi;
  return p;
}

// Checks on the sources, for "Things to check": unemployment with no end date, school money with no tax taken out.
/** @param {Plan} p */
export function sourceChecks(p) {
  const out = [];
  for (const s of sources(p)) {
    if (s.kind === 'unemp' && (monthly(s) ?? 0) > 0 && !MONTHS_FOR[s.ends])
      out.push({
        first: true,
        old: !!s.old,
        id: s.id,
        label: 'How long will that keep coming in?',
        note: 'Not known yet, so your plan counts it for as long as your cash lasts. A best guess sharpens that.',
      });
    if (s.kind === 'school' && s.taxed === 'no' && !s.direct && (monthly(s) ?? 0) > 0)
      out.push({
        id: s.id,
        label: `No tax is taken out of your ${sourceName(s).toLowerCase()}`,
        note: 'Some of it can be owed at tax time. Setting a little aside each month keeps April calm.',
      });
  }
  return out;
}

// Everyone on the plan: you, a partner when the plan is for two, and each person added (ticket 17). And the taps for
// "Whose is it?" on a line: each person, and one for all of them (shared: false leaves that one out).
/** @param {Plan} p @returns {{id: string, name: string, email?: string}[]} */
export const peopleOn = p => [
  { id: 'me', name: 'Me' },
  ...(p.a?.couple === 'yes' ? [{ id: 'partner', name: 'My partner' }] : []),
  ...(p.people ?? []),
];
export function whoseTaps(p, shared = true) {
  const all = peopleOn(p);
  if (all.length < 2) return [];
  const taps = all.map(x => [x.id, x.id === 'me' ? 'Mine' : `${x.name}\u2019s`]);
  return shared ? [...taps, ['both', all.length > 2 ? 'Shared by all' : 'Both of ours']] : taps;
}
