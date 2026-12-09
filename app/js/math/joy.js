// SPDX-License-Identifier: AGPL-3.0-only
// Joy per dollar. The person taps how much joy each part of their spending brings, 1 to 5. From that: each part's
// share of the money next to its share of the joy, joy per $100, the hours of work it costs, and joy per hour of
// work. Same formulas as enJoy in game/core/enough.js. No verdict on what anyone enjoys: a line with no tap is left
// out, never counted as no joy. Also the fulfillment curve and the Enough number (enough, at the end). Pure.
import { SIM, RULES } from './rules.js?v=877bc4d2';
import { val, takeHome } from './picture.js?v=877bc4d2';
import { GROUPS, repeatsOf, learned } from './actual.js?v=877bc4d2';
import { forecast } from './forecast.js?v=877bc4d2';
import { retirement } from './retire.js?v=877bc4d2';
import { money, pct } from './fmt.js?v=877bc4d2';

export const JOYS = [1, 2, 3, 4, 5]; // 1: none. 5: love it.

// What can be rated: the five spending groups, then the bills that repeat in their bank files (the biggest first).
// A bill sits inside its group's money, so it is rated on its own and never added to the totals twice.
export function joyLines(p) {
  const groups = GROUPS.map(([k, name]) => ({ id: k, name, amt: val(p, k) ?? 0, kind: 'group' })),
    bills = repeatsOf(p.seen)
      .slice(0, RULES.joyBills)
      .map(r => ({ id: `place:${r.name}`, name: r.name, amt: r.amount, kind: 'bill' }));
  return [...groups, ...bills].filter(l => l.amt > 0).map(l => ({ ...l, joy: p.joy?.[l.id] ?? null }));
}

// Take-home for an hour of work, counting a full-time month. null when there is no pay.
export const hourly = p => {
  const pay = takeHome(p).v;
  return pay > 0 ? pay / SIM.workHours : null;
};

const read = (lines, wage) => {
  const rated = lines.filter(l => l.joy != null),
    money0 = rated.reduce((n, l) => n + l.amt, 0),
    points = rated.reduce((n, l) => n + l.joy, 0);
  return lines.map(l => {
    const hours = wage ? l.amt / wage : null;
    if (l.joy == null) return { ...l, hours, per100: null, perHour: null, share: null, joyShare: null };
    return {
      ...l,
      hours,
      per100: l.joy / (l.amt / 100),
      perHour: hours ? l.joy / hours : null,
      share: l.amt / money0,
      joyShare: l.joy / points,
    };
  });
};
// The rated lines, most joy per $100 first.
const rank = lines => lines.filter(l => l.joy != null).sort((a, b) => b.per100 - a.per100 || b.amt - a.amt);

// Everything the screen shows. ready: at least one group has a tap. groups and bills stay in their own order (so
// a row does not move under a finger); ranked is the rated groups, most joy per $100 first.
export function joy(p) {
  const all = joyLines(p),
    wage = hourly(p),
    groups = read(
      all.filter(l => l.kind === 'group'),
      wage
    ),
    bills = read(
      all.filter(l => l.kind === 'bill'),
      wage
    ),
    rated = rank(groups),
    spent = rated.reduce((n, l) => n + l.amt, 0),
    loved = rated.filter(l => l.joy >= RULES.joyLoved).reduce((n, l) => n + l.amt, 0);
  if (!rated.length) return { ready: false, groups, bills, wage, of: groups.length, rated: 0 };
  const most = rated[0],
    least = rated.length > 1 ? rated.at(-1) : null,
    // The joy of an average dollar, 1 to 5: each group's joy weighted by its money.
    dollarJoy = rated.reduce((n, l) => n + l.joy * l.amt, 0) / spent;
  return {
    ready: true,
    groups,
    bills,
    ranked: rated,
    wage,
    of: groups.length,
    rated: rated.length,
    dollarJoy,
    lovedShare: loved / spent,
    most,
    least,
    v: dollarJoy,
    how:
      `Joy per $100 is your joy tap divided by the hundreds of dollars a month. Hours of work is the money ` +
      `divided by ${wage ? money(wage) : 'your take-home'} an hour (take-home over a full-time month). ` +
      `The joy of an average dollar weighs each group's tap by its money. A group with no tap is left out.`,
  };
}

// The fulfillment curve (Your Money or Your Life): each part of the spending sits on a step, and past a point more
// money stops adding to the life you want. The person places each line; nothing is placed for them.
export const STEPS = [
  ['survival', 'Survival'],
  ['comforts', 'Comforts'],
  ['luxuries', 'Luxuries'],
  ['past', 'Past enough'],
];

// What can be placed: each bill that repeats in the bank files, and the rest of each spending group around them
// (so no dollar is on the curve twice).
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
// reaches it. Same formulas as enCurve and enEnough in js/math/enough.js (checked in app/test/joy.test.js).
export function enough(p, now = new Date()) {
  const know = learned(p);
  if (!know || know.days < RULES.exactDays) return { open: false, ready: false, months: know?.months ?? 0 };
  const lines = curveLines(p),
    placed = lines.filter(l => l.at),
    sum = xs => Math.round(xs.reduce((n, l) => n + l.amt, 0) * 100) / 100,
    total = sum(lines);
  if (!placed.length) return { open: true, ready: false, lines, of: lines.length, placed: 0 };
  const placedTotal = sum(placed),
    past = sum(placed.filter(l => l.at === 'past')),
    share = Math.round((1 - past / total) * 100) / 100,
    fc = forecast(p, now),
    number = fc ? Math.round(fc.fi * share * 100) / 100 : null,
    at = number == null ? -1 : fc.vals.findIndex(v => v >= number);
  return {
    open: true,
    ready: true,
    lines,
    of: lines.length,
    placed: placed.length,
    levels: STEPS.map(([id, label]) => ({ id, label, amt: sum(placed.filter(l => l.at === id)) })),
    placedTotal,
    past,
    meter: (placedTotal - past) / placedTotal,
    share,
    fi: fc?.fi ?? null,
    number,
    have: retirement(p).invested ?? null,
    age: at < 0 ? null : fc.ages[at],
    how:
      `Each line sits on the step you tapped. The meter is the placed money that is not past enough, over all the ` +
      `placed money. The Enough number is your FI number times ${pct(share)}: the share of all your spending that ` +
      `is not past enough. Lines with no tap count as still adding to your life.`,
  };
}
