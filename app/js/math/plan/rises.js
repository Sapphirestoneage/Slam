// SPDX-License-Identifier: AGPL-3.0-only
// How fast a price goes up next to prices in general: one row for each kind of goal and each spending group, with its
// source and date. Every amount in the app is in today's dollars, so only the difference from other prices counts: a
// price at its date is the price today x (1 + the difference) for each year. What a price did is a record. That it goes
// on is a guess, so every line that uses a row is marked Guess. Pure.
import { goalWhen, wantMonths } from './goalplans.js?v=3ab1b293';
import { val } from '../core/picture.js?v=3ab1b293';
import { money, pct, num, monthYear, addMonths } from '../core/fmt.js?v=3ab1b293';
/** @typedef {import('../../types.js').Plan} Plan */

const OWN = 'SLAM\u2019s own guess',
  // HOW THE FIGURES WERE SEEN: all of them on Dec 27 2026, in search results only. No page could be opened from where
  // this was written (bls.gov, fred.stlouisfed.org and research.collegeboard.org were refused), so open the page in
  // `url` before you quote one. Each index is the national one, and 2026 is a part of a year.
  READ = '2026-12-27',
  SEEN = 'in a search result only, the page was not opened',
  BLS = 'US Bureau of Labor Statistics, Consumer Price Index, as printed by in2013dollars.com',
  page = name => `https://www.in2013dollars.com/${name}/price-inflation`;
// what: how the sentence starts. index: what the price index covers. rate: its rise a year. all: the rise a year of all
// prices over the same years (from the same page where it gives one, else from the pages beside it).
const row = (what, index, rate, all, from, url, source = BLS) => ({
  ...{ what, index, rate, all, from, to: 2026, url, source },
  ...{ date: READ, seen: SEEN, guess: false },
});
// No price index covers it, so it goes up with other prices.
const own = why => ({ why, rate: 0, all: 0, source: OWN, date: READ, guess: true });
const COLLEGE = row(
  'College costs have',
  'college tuition and fees',
  0.0329,
  0.0252,
  2006,
  page('College-tuition-and-fees') + '/2006'
);
export const RISES = {
  // Up 338.31% from the start of 1991 to the third quarter of 2026: 4.3831 to the power of 1 / 35.5 years is 1.0425. All
  // prices over those years: 2.57% a year, from the same site's page on shelter (Shelter/price-inflation/1991).
  home: row(
    'Home prices have',
    'the price of the same homes sold again',
    0.0425,
    0.0257,
    1991,
    'https://www.fhfa.gov/data/hpi/datasets',
    'Federal Housing Finance Agency, House Price Index (all prices: Bureau of Labor Statistics)'
  ),
  tuition: COLLEGE,
  school: COLLEGE,
  baby: row('Child care has', 'day care and preschool', 0.0328, 0.025, 2007, page('Day-care-and-preschool') + '/2007'),
  // Used cars and trucks. New cars come out the same: $21,500 in 2006 is $27,553.54 in 2026, 1.25% a year.
  car: row('Car prices have', 'the same kind of car', 0.0125, 0.0251, 2006, page('Used-cars-and-trucks') + '/2006'),
  // Half airline fares (1.02% a year), half hotels (Lodging away from home, 1.82%). The halves are SLAM's own guess.
  travel: row(
    'Flights and hotels have',
    'airline fares and hotels, half of each',
    0.0142,
    0.0252,
    2006,
    page('Airline-fares') + '/2006'
  ),
  wedding: own('No public price record covers weddings'),
  other: own('No public price record covers this'),
  // The five spending groups. Housing: rent or what owning costs, utilities and what runs a home.
  spend_home: row('Housing has', 'housing with utilities', 0.0283, 0.0251, 2006, page('Housing') + '/2006'),
  spend_food: row('Food has', 'food at home and out', 0.0289, 0.0254, 2006, page('Food-and-beverages') + '/2006'),
  spend_move: row(
    'Getting around has',
    'cars, gas, insurance and repairs',
    0.0237,
    0.0251,
    2006,
    page('Private-transportation') + '/2006'
  ),
  spend_bills: own('No one price record covers this mix'),
  spend_fun: row('Fun has', 'recreation', 0.0133, 0.0252, 2006, page('Recreation') + '/2006'),
};

// The three paces to tap, and what each adds to the yearly rise. One point a year either way is SLAM's own guess (Dec 27
// 2026): about as far as the rows above sit from other prices.
export const PACES = [
  { id: 'slow', name: 'Slower', step: -0.01, sub: '1 point less' },
  { id: 'usual', name: 'Usual', step: 0, sub: 'Like before' },
  { id: 'fast', name: 'Faster', step: 0.01, sub: '1 point more' },
];
const LONGEST = 20; // years a rise is carried: most of the records above are 20 years long

const four = x => x.toFixed(4);
const speed = x =>
  Math.abs(x) < 0.002
    ? 'about as fast as'
    : `${Math.abs(x) < 0.005 ? 'a little ' : ''}${x > 0 ? 'faster' : 'more slowly'} than`;

// The rise of one goal or spending group over other prices, at the pace picked (p.life.pace, by goal id or group).
// base: from its record. over: with the pace. why: the reason in one sentence.
/** @param {Plan} p @param {string} id @param {string} [kind] */
export function rise(p, id, kind = id) {
  const r = /** @type {any} */ (RISES[kind] ?? RISES.other),
    pace = PACES.find(x => x.id === p.life?.pace?.[id]) ?? PACES[1],
    base = (1 + r.rate) / (1 + r.all) - 1,
    usual = r.guess
      ? `${r.why.replace(/\.$/, '')}, so it goes up as fast as other prices.`
      : `${r.what} gone up ${speed(base)} other prices since ${r.from}.`,
    why = pace.step
      ? `You picked ${pace.name}: ${pace.sub} a year than ${r.guess ? 'other prices' : `its record since ${r.from}`}.`
      : usual;
  return { ...r, pace: pace.id, name: pace.name, step: pace.step, base, over: base + pace.step, why };
}

// The price after some years, and the math behind it. today: the price now.
function after(r, today, span) {
  const years = Math.min(LONGEST, Math.max(0, span)),
    each = 1 + r.over,
    raw = today * each ** years,
    v = r.over && years ? Math.round(raw / 10) * 10 : today,
    day = new Date(`${r.date}T12:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  return {
    v,
    how:
      (r.guess
        ? `${r.why}, so it goes up with other prices: ${OWN}. `
        : `The index for ${r.index} went up ${pct(r.rate, 2)} a year from ${r.from} to ${r.to}, and all prices ` +
          `${pct(r.all, 2)}. ${four(1 + r.rate)} / ${four(1 + r.all)} = ${four(1 + r.base)}: ` +
          `${pct(Math.abs(r.base), 2)} a year ${r.base < 0 ? 'less' : 'more'} than other prices. `) +
      (r.step ? `${r.name} makes that 1 point a year ${r.step < 0 ? 'less' : 'more'} (${OWN}). ` : '') +
      (v === today
        ? `So it stays ${money(today)} in today\u2019s dollars. `
        : `${money(today)} x ${four(each)} for ${years > 1 ? `each of ${num(years)} years` : years < 1 ? 'a part of a year' : '1 year'} ` +
          `= ${money(raw)}${Math.round(raw) === v ? '' : `, ${money(v)} to the nearest $10`}, in today\u2019s dollars. `) +
      (span > LONGEST
        ? `Only ${LONGEST} years are counted: nobody knows how a price moves further out than that. `
        : '') +
      (r.guess ? '' : `Source: ${r.source}, read ${day} ${r.seen}. `) +
      'What a price did is a record. That it goes on is a guess.',
  };
}

// What a goal costs at its date, in today's dollars. today: its price now, with the skills the person has and the way
// picked. The date is the one they asked for: a Want on the life view, else the goal's own. "As soon as I can" counts at
// today's price. say: the line for its card. short: the same for the map, which does not show the price typed.
/** @param {Plan} p @param {any} g @param {number} today */
export function goalPrice(p, g, today, now = new Date()) {
  const r = rise(p, g.id, g.kind),
    w = goalWhen(p, g.when),
    later = w.side === 'after',
    pick = p.life?.wants?.[g.id],
    asap = !later && pick === 'asap',
    months = later ? w.years * 12 : asap ? 0 : Math.max(1, wantMonths(p, pick, now) ?? Math.round(w.years * 12)),
    x = after(r, today, months / 12),
    date = later ? `At age ${Math.round((val(p, 'age') ?? 0) + w.years)}` : `By ${monthYear(addMonths(now, months))}`,
    // The price typed is in the heading of the card. Skills done and the way picked change it, so then it is said.
    first = today === g.cost ? '' : `With your skills and the way you picked it costs ${money(today)} today. `;
  return {
    ...{ v: x.v, today, how: x.how, pace: r.pace, over: r.over, why: r.why },
    short: `${money(today)} at today\u2019s price. ${r.why}`,
    say: asap
      ? `It counts at today\u2019s price, ${money(today)}, because you want it as soon as you can.`
      : `${first}${date} it costs about ${x.v === today ? 'the same, ' : ''}${money(x.v)} in today\u2019s dollars. ${r.why}`,
  };
}

// The same for a spending group: what the month costs in ten years, to read beside it. It changes no date: the plan
// counts all spending as going up with other prices.
const AHEAD = 10;
/** @param {Plan} p @param {string} k @param {number} amt */
export function groupPrice(p, k, amt) {
  const r = rise(p, k),
    x = after(r, amt, AHEAD),
    // The payment of a mortgage with a fixed rate never goes up: only the tax, insurance and utilities beside it do.
    owner = k === 'spend_home' && p.a?.home === 'own' && r.pace === 'usual';
  return {
    ...{ v: x.v, today: amt, pace: r.pace, over: r.over, why: r.why },
    how: `${x.how} Your plan counts all your spending as going up with other prices, so this line moves no date.`,
    say:
      `${r.why} In ${AHEAD} years this ${money(amt)} a month is about ` +
      `${x.v === amt ? 'the same' : money(x.v)} in today\u2019s dollars.` +
      (owner ? ' A mortgage payment with a fixed rate does not go up: tap Slower if yours is one.' : ''),
  };
}
