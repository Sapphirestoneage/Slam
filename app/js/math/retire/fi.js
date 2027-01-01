// SPDX-License-Identifier: AGPL-3.0-only
// The kinds of FI (Lean, Barista, FI, Fat), each with the age the plan's forecast reaches it, and the ages work
// could stop that the two tests offer (After work stops, Random markets). Pure.
import { RULES, needKeys, ownNeeds, RETIRE_SPEND } from '../core/rules.js?v=3ab1b293';
import { val, spending, invested, blankAccounts } from '../core/picture.js?v=3ab1b293';
import { drawOf, returnOf, basics } from './retire.js?v=3ab1b293';
import { moveOut } from '../core/edges.js?v=3ab1b293';
import { isRetired } from '../core/income.js?v=3ab1b293';
import { forecast } from '../plan/forecast.js?v=3ab1b293';
import { noDate, notCounted } from '../core/waits.js?v=3ab1b293';
import { money, pct } from '../core/fmt.js?v=3ab1b293';
import { healthPile, healthPlan, fiSay } from './after.js?v=3ab1b293';
/** @typedef {import('../../types.js').Plan} Plan */

// The needs once work stops: spending never eases below these, and Lean FI is these alone. For someone about to move
// out, home is the place of their own, as in the retirement number (basics), not what they chip in now.
/** @param {Plan} p */
export const needsOf = p =>
  needKeys(p).reduce((n, k) => n + (val(p, k) ?? 0) + (k === 'spend_home' ? (moveOut(p)?.more ?? 0) : 0), 0);

// The ages work could stop, to tap: the age the plan gets there, the age the person said, and 65, 67, 70. None is
// below today's age. plan: the age the forecast reaches the FI number (what both tests start from unless another
// is tapped). said: the answer to "when do you want to stop". null for someone who has already stopped.
/** @param {Plan} p */
export function stopAges(p, now = new Date()) {
  const age = val(p, 'age'),
    fc = forecast(p, now);
  if (age == null || !fc || isRetired(p)) return null;
  const said = val(p, 'retire_age'),
    plan = Math.max(Math.round(age), Math.round(fc.fiAge ?? said ?? RULES.retireAge)),
    // A plan that never gets there has no age to name: the same words as the one-page plan.
    far = fc.fiAge == null,
    note = a => (a === plan && !far ? ' (your plan gets there)' : a === said ? ' (you said)' : ''),
    ages = [...new Set([plan, said, 65, 67, 70])].filter(a => a != null && a >= age).sort((a, b) => a - b);
  return {
    plan,
    said: said ?? null,
    list: ages.map(a => [a, `${a}${note(a)}`]),
    // Shown when the two differ, so nobody wonders where their own age went.
    say: far
      ? 'The age your plan gets there is not in view yet.'
      : said != null && said !== plan
        ? `Your plan gets there at ${plan}. You said ${said}.`
        : null,
  };
}

// What both tests need before there is a plan to run, and only that. asks: the questions still open, as [button,
// question]. A line with no amount has its own button in the bar at the top of the page (math/core/waits.js notCounted).
/** @param {Plan} p */
export function testNeeds(p) {
  const { n } = notCounted(p),
    noList = invested(p) == null && !blankAccounts(p, ['retire', 'invest']).length,
    open = [
      val(p, 'age') == null && ['your age', 'Add my age', 'age'],
      spending(p).v == null && ['what goes out each month', 'Add what goes out', 'spend_total'],
      noList && ['what you have invested', 'Add what I have', 'accounts'],
    ].filter(Boolean),
    words = open.map(x => x[0]);
  if (n) words.push(n === 1 ? 'the amount still blank' : `the ${n} amounts still blank`);
  const last = words.pop();
  return last
    ? {
        say: `This page needs ${words.length ? `${words.join(', ')} and ` : ''}${last}.`,
        asks: open.map(x => x.slice(1)),
      }
    : { say: 'Nothing is invested yet, so there is no money to test.', asks: [['Add what I have', 'accounts']] };
}

// THE START OF BOTH TESTS (After work stops and Random markets) in words, for the replay r (math/retire/later.js afterWork).
// name: what the amount is, the retirement number or the size picked to try. say: what the plan has at that age, when it
// is not the age the plan gets there, so a test of the number is not read as a test of the plan. less: the plan has less,
// so the count names the amount it starts with. To the nearest $1,000: it can be decades away.
/** @param {Plan} p */
export function startWords(p, r, now = new Date()) {
  const fc = forecast(p, now),
    ages = stopAges(p, now),
    own = r.draw === drawOf(p),
    name = own
      ? 'your retirement number for stopping then'
      : `${Math.round(1 / r.draw)} times a year of spending, plus health costs`;
  if (!fc || !ages || (own && fc.fiAge != null && r.stop === ages.plan)) return { name, say: '', less: false };
  const age = Math.round(val(p, 'age') ?? 0),
    has = Math.round((fc.vals[r.stop - age] ?? 0) / 1000) * 1000,
    [who, when] = r.stop > age ? ['Your plan has', 'by then'] : ['You have', 'now'],
    less = has < r.start;
  return {
    name,
    less,
    say: less
      ? `${who} ${has ? `about ${money(has)}` : 'nothing invested'} ${when}, so this tests that amount and not yet your plan.`
      : `${who} more ${when}: about ${money(has)}.`,
  };
}

export const FATS = [1.5, 1.75, 2, 2.5, 3].map(v => [v, pct(v)]);

// The health part for one kind of FI, at the age that kind gets there (Eli, answer to 683). Lean FI is reached
// sooner than FI, so more years of your own cover are in it; Fat FI later, so fewer. Year by year: the first year
// what is invested covers the kind's everyday part plus the health part for stopping that year. A kind the plan
// does not reach is counted as stopping at 65 or later. cover: false leaves out your own cover before 65. health is
// the part to add, less what money for life takes off; FI's own age (to the year) is one the other kinds never cross.
/** @param {Plan} p */
export function ownHealth(p, fc, everyday, cover = true) {
  const age = val(p, 'age'),
    x = { draw: drawOf(p), grow: returnOf(p), cover },
    at = healthPlan(p, { ...x, from: age }),
    i = fc.vals.findIndex((v, k) => v >= everyday + at(k * 12).v);
  const h = i < 0 ? healthPile(p, { ...x, at: Math.max(age, RULES.medicareAge) }) : at(i * 12);
  return {
    health: h.v,
    gross: h.health,
    income: h.income,
    name: h.incomeName,
    age: i < 0 ? null : Math.round(fc.ages[i]),
  };
}

// The kinds of FI, smallest first, each with the age the plan's forecast reaches it. part: part-time pay a month
// for Barista FI (the pile only has to cover the rest). fat: Fat FI as a share of today's spending, 150% or more.
// covered: "My part-time work would cover my health insurance", so Barista FI leaves out your own cover before 65.
/** @param {Plan} p */
export function kinds(p, { part = 1000, fat = RULES.fatFi, covered = false } = {}, now = new Date()) {
  const run = forecast(p, now),
    gap = noDate(p, 'fi', now),
    // A month that is short, or a line with no amount: no kind has an age until that is settled.
    fc = gap && run ? { ...run, vals: [], fiAge: null } : run,
    monthly = spending(p).v;
  if (!fc || monthly == null) return null;
  const draw = drawOf(p),
    // With a move out counted, and what lasting life changes add (the forecast's own count).
    year = (basics(p)?.s ?? monthly * (RETIRE_SPEND[p.a?.ret_spend] ?? 1)) * 12 + fc.more * draw,
    after = fc.goals, // goals after work stops: in every kind, as they are in the plan's one number
    big = Math.max(RULES.fatFi, fat);
  // FI is the plan's one total: its health part is for the age the plan really gets there (math/retire/after.js). Lean,
  // Barista and Fat each carry the health part for the age that kind gets there.
  const lean = (needsOf(p) * 12) / draw + fc.more,
    some = Math.max(0, year - part * 12) / draw,
    barista = ownHealth(p, fc, some + after, !covered),
    pays = covered && ownHealth(p, fc, some + after).health > barista.health,
    hp = fc.hp,
    fiAge = fc.fiAge == null ? null : Math.round(fc.fiAge),
    fi = { health: hp.v, gross: hp.health, income: hp.income, name: hp.incomeName, age: fiAge },
    side = (h, f) => ({ ...h, age: h.age == null || fiAge == null ? h.age : f(h.age, fiAge) });
  const row = (id, name, everyday, note, h) => ({
    id,
    name,
    number: Math.max(0, everyday + h.health + after),
    show:
      everyday + h.health + after > 0
        ? money(everyday + h.health + after)
        : `nothing, ${h.name ?? 'what comes in'} covers it`,
    everyday,
    health: h.gross,
    note: `${note} ${fiSay(everyday, h.gross, h.income, h.name, after)}.`,
    age: h.age,
    undated: h.age == null ? (gap ?? 'not in view yet') : null,
  });
  // Lean FI is the needs alone. A group with no number yet is not zero, so it waits for the split.
  const blank = needKeys(p).some(k => val(p, k) == null);
  return [
    blank
      ? {
          ...{ id: 'lean', name: 'Lean FI', number: 0, show: 'not counted yet', age: null, to: 'q/spend_split' },
          note: 'Your needs only. It needs your spending split into its groups.',
        }
      : row(
          'lean',
          'Lean FI',
          lean,
          ownNeeds(p)
            ? 'Your needs only: the groups you tapped as a need.'
            : 'Your needs only: home, food, getting around, bills.',
          side(ownHealth(p, fc, lean + after), Math.min)
        ),
    row(
      'barista',
      'Barista FI',
      some,
      `With ${money(part)} a month from part-time work${pays ? ' that covers your health insurance' : ''}.`,
      side(barista, Math.min)
    ),
    row('fi', 'FI', year / draw, 'Everything you spend now.', fi),
    row(
      'fat',
      'Fat FI',
      (year * big) / draw,
      `${pct(big)} of what you spend now.`,
      side(ownHealth(p, fc, (year * big) / draw + after), Math.max)
    ),
  ].sort((a, b) => a.number - b.number);
}
