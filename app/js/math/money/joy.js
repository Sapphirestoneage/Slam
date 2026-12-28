// SPDX-License-Identifier: AGPL-3.0-only
// Joy per dollar. The person taps how much joy each part of their spending brings, 1 to 5. From that: each part's
// share of the money next to its share of the joy, joy per $100, the hours of work it costs, and joy per hour of
// work. The sums are the shared core's own functions (shared/enough.js). No verdict on what anyone enjoys: a line with no tap is left
// out, never counted as no joy. Also the fulfillment curve and the Enough number (enough, at the end). Pure.
import { SIM, RULES } from '../core/rules.js?v=fdb502f6';
import { val, takeHome, payOf, couple, hasPay } from '../core/picture.js?v=fdb502f6';
import { taxes, taxFacts, grossFor } from '../tax/tax.js?v=fdb502f6';
import { GROUPS, repeatsOf, learned } from './actual.js?v=fdb502f6';
import { enJoy, enCurve, enEnough, EN_CURVE } from '../shared/enough.js?v=fdb502f6';
import { forecast } from '../plan/forecast.js?v=fdb502f6';
import { retirement } from '../retire/retire.js?v=fdb502f6';
import { money, pct, num } from '../core/fmt.js?v=fdb502f6';
/** @typedef {import('../../types.js').Plan} Plan */

export const JOYS = [1, 2, 3, 4, 5]; // 1: none. 5: love it.

// What can be rated: the five spending groups, then the bills that repeat in their bank files (the biggest first).
// A bill sits inside its group's money, so it is rated on its own and never added to the totals twice.
/** @param {Plan} p */
export function joyLines(p) {
  const groups = GROUPS.map(([k, name]) => ({ id: k, name, amt: val(p, k) ?? 0, kind: 'group' })),
    bills = repeatsOf(p.seen)
      .slice(0, RULES.joyBills)
      .map(r => ({ id: `place:${r.name}`, name: r.name, amt: r.amount, kind: 'bill' }));
  return [...groups, ...bills].filter(l => l.amt > 0).map(l => ({ ...l, joy: p.joy?.[l.id] ?? null }));
}

// The real hourly wage (Vicki Robin and Joe Dominguez, Your Money or Your Life): what you keep after what work
// costs, over all the time work takes. On paper: pay before tax over the hours the person says they work, with no
// cap (Eli, Dec 12 2026). null until
// the three taps are in (hours really worked, the commute, what work costs each month). Your own pay only.
/** @param {Plan} p */
export function trueWage(p) {
  const pay = payOf(p, '').v,
    hours = val(p, 'work_hours'),
    commute = val(p, 'commute'),
    costs = val(p, 'work_costs');
  if (!(pay > 0) || !(hours > 0) || commute == null || costs == null) return null;
  // Pay before tax: from the tax picture when it is known, else worked back from take-home with federal tax only.
  const t = taxes(p),
    facts = taxFacts(p),
    // A plan for one: the gross pay of the tax picture. For two, the household's tax share on your own pay.
    gross = t
      ? couple(p)
        ? pay / (1 - t.effective)
        : t.pay / 12
      : grossFor(pay * 12, { ...facts, filing: facts.filing ?? 'single' }) / 12,
    weeks = 52 / 12,
    paper = gross / (hours * weeks),
    real = Math.max(0, pay - costs) / ((hours + commute) * weeks);
  return {
    paper,
    real,
    line: `Your job pays ${money(paper)} an hour on paper. Your real hourly wage is ${money(real)}.`,
    how:
      `On paper: ${money(gross)} a month before tax${t ? '' : ' (estimated from your take-home)'} / ` +
      `(${num(hours)} hours a week x ${num(weeks, 2)} weeks) = ` +
      `${money(paper)}. Real: (${money(pay)} take-home - ${money(costs)} that work costs) / ((${num(hours)} hours ` +
      `worked + ${num(commute)} getting there and back) x ${num(weeks, 2)} weeks) = ${money(real)}. ` +
      'The idea is from Your Money or Your Life, by Vicki Robin and Joe Dominguez.',
  };
}

// Take-home for an hour of work: the real hourly wage when it is known, else take-home over a full-time month.
// null when there is no pay.
/** @param {Plan} p */
export const hourly = p => {
  const pay = takeHome(p).v;
  // Money from family or school is not pay for an hour of work: with no job there are no hours of work to count.
  return trueWage(p)?.real || (pay > 0 && hasPay(p) ? pay / SIM.workHours : null);
};

// The shared core reads the lines (enJoy in shared/enough.js: one function for the web app, the game and this app).
// It sorts its rows; this hands each line its numbers back in the line's own place.
const read = (lines, wage) => {
  const R = enJoy(lines, { wage }),
    by = new Map(R.rows.map(r => [r.name, r]));
  const rows = lines.map(l => {
    const r = by.get(l.name);
    return {
      ...l,
      hours: r.hours,
      per100: r.per100,
      perHour: r.perHour,
      share: r.joy == null ? null : r.amt / R.ratedTotal,
      joyShare: r.joyShare,
    };
  });
  return { R, rows };
};

// Everything the screen shows. ready: at least one group has a tap. groups and bills stay in their own order (so
// a row does not move under a finger); ranked is the rated groups, most joy per $100 first.
/** @param {Plan} p */
export function joy(p) {
  const all = joyLines(p),
    wage = hourly(p),
    { R, rows: groups } = read(
      all.filter(l => l.kind === 'group'),
      wage
    ),
    bills = read(
      all.filter(l => l.kind === 'bill'),
      wage
    ).rows,
    // The rated groups, most joy per $100 first.
    ranked = groups.filter(l => l.joy != null).sort((a, b) => b.per100 - a.per100 || b.amt - a.amt),
    // By the taps alone, whatever each costs: the group tapped highest and the one tapped lowest (more money first).
    loved = [...ranked].sort((a, b) => b.joy - a.joy || b.amt - a.amt)[0],
    flat = [...ranked].sort((a, b) => a.joy - b.joy || b.amt - a.amt)[0];
  if (!R.ready) return { ready: false, groups, bills, wage, of: groups.length, rated: 0 };
  return {
    ready: true,
    groups,
    bills,
    ranked,
    wage,
    of: groups.length,
    rated: ranked.length,
    // The joy of an average dollar, 1 to 5: each group's joy weighted by its money.
    dollarJoy: R.dollarJoy,
    lovedShare: R.lovedShare,
    // The ranking divides the tap by the money, so it can run against the taps. This line is the taps themselves.
    tapLine:
      ranked.length < 2 || loved.joy === flat.joy
        ? null
        : `By your own taps, ${loved.name} brings you the most joy (${loved.joy} of 5) and ${flat.name} the least ` +
          `(${flat.joy} of 5, ${money(flat.amt)} a month). The list below divides each tap by what it costs, so a ` +
          `small cost can rank above something you love.`,
    most: ranked[0],
    least: ranked.length > 1 ? ranked.at(-1) : null,
    v: R.dollarJoy,
    how:
      `Joy per $100 is your joy tap divided by the hundreds of dollars a month. ` +
      (wage
        ? `Hours of work is the money divided by ${money(wage)} an hour (take-home over a full-time month). `
        : 'Hours of work are left out: no pay for work is in your plan. ') +
      `The joy of an average dollar weighs each group's tap by its money. A group with no tap is left out.`,
  };
}

// The fulfillment curve (Your Money or Your Life): each part of the spending sits on a step, and past a point more
// money stops adding to the life you want. The person places each line; nothing is placed for them.
export const STEPS = EN_CURVE;

// What can be placed: each bill that repeats in the bank files, and the rest of each spending group around them
// (so no dollar is on the curve twice).
/** @param {Plan} p */
export function curveLines(p) {
  const bills = repeatsOf(p.seen).slice(0, RULES.joyBills),
    held = k => bills.filter(b => b.group === k).reduce((n, b) => n + b.amount, 0);
  return [
    ...GROUPS.map(([k, name]) => ({
      id: k,
      name: held(k) ? `The rest of ${name}` : name,
      amt: Math.max(0, (val(p, k) ?? 0) - held(k)),
    })),
    ...bills.map(b => ({ id: `place:${b.name}`, name: b.name, amt: b.amount })),
  ]
    .filter(l => l.amt > 0)
    .map(l => ({ ...l, at: STEPS.some(([id]) => id === p.curve?.[l.id]) ? p.curve[l.id] : null }));
}

// The Enough meter and the Enough number. open: there are three months of real spending to place (before that the
// lines would be guesses). ready: at least one line is placed. meter: the share of the placed money that still adds
// to the life you want. number: the FI number for the life without what is past enough, and the age the plan
// reaches it.
/** @param {Plan} p */
export function enough(p, now = new Date()) {
  const know = learned(p);
  if (!know || know.days < RULES.exactDays) return { open: false, ready: false, months: know?.months ?? 0 };
  const lines = curveLines(p),
    // The shared core does the sums (enCurve and enEnough in shared/enough.js).
    C = enCurve(
      lines.map(l => ({ cat: l.id, amt: l.amt })),
      p.curve ?? {}
    );
  if (!C.ready) return { open: true, ready: false, lines, of: lines.length, placed: 0 };
  const fc = forecast(p, now),
    have = retirement(p, now).invested ?? null,
    E = fc ? enEnough({ fi: fc.fi, share: C.share, have }) : null,
    number = E?.value ?? null,
    share = C.share,
    at = number == null ? -1 : fc.vals.findIndex(v => v >= number);
  return {
    open: true,
    ready: true,
    lines,
    of: lines.length,
    placed: C.placed,
    levels: C.levels.map(({ id, label, amt }) => ({ id, label, amt })),
    placedTotal: C.placedTotal,
    past: C.past,
    meter: C.meter,
    share,
    fi: fc?.fi ?? null,
    number,
    have,
    age: at < 0 ? null : fc.ages[at],
    how:
      `Each line sits on the step you tapped. The meter is the placed money that is not past enough, over all the ` +
      `placed money. The Enough number is your retirement number times ${pct(share)}: the share of all your spending that ` +
      `is not past enough. Lines with no tap count as still adding to your life.`,
  };
}
