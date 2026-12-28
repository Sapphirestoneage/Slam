// SPDX-License-Identifier: AGPL-3.0-only
// The values plan: the person's spending groups in one list, in the order they pick: most important, most joy, or
// easiest to cut. Each order is made from answers they already gave (What matters to you, Joy per dollar) and says which.
// Also the one row the one-page plan shows. Nothing here judges, and nothing here changes a number of the plan. Pure.
import { GROUPS } from '../money/actual.js?v=fdb502f6';
import { val, spending } from '../core/picture.js?v=fdb502f6';
import { AREAS, COUNTS_AS } from './valuelist.js?v=fdb502f6';
import { weights, realFloor, match, topAreas } from './values.js?v=fdb502f6';
import { groupPrice } from './rises.js?v=fdb502f6';
import { money, pct } from '../core/fmt.js?v=fdb502f6';
/** @typedef {import('../../types.js').Plan} Plan */

export const ORDERS = Object.entries({ matters: 'Most important', joy: 'Most joy', cut: 'Easiest to cut' });
const NAME = Object.fromEntries(AREAS.map(([id, name]) => [id, name]));
// How easily a group gives, by its mark on What matters to you. A group with no mark sits before Fixed: not said is not no.
const GIVES = { drop: 0, trim: 1, none: 2, fixed: 3 };

// What each group counts as, in words: "Home 70%, Fun 30%".
const areasOf = id =>
  Object.entries(COUNTS_AS[id])
    .map(([a, part]) => NAME[a] + (part < 1 ? ` ${pct(part)}` : ''))
    .join(', ');
const joySay = r => (r.joy == null ? 'No joy tap yet' : `You tapped ${r.joy} of 5`);
const cutSay = r =>
  r.tag === 'fixed'
    ? 'Fixed'
    : r.tag === 'trim'
      ? `Could trim: about ${money(r.cut)} a month`
      : r.tag === 'drop'
        ? `Could drop: all ${money(r.cut)} a month`
        : 'Not said yet';

// The groups with an amount, each with what the three orders read. matters: the weight of each area it counts as,
// times how much of the group counts there. joy: the tap, 1 to 5. tag and cut: its mark and what that would free.
/** @param {Plan} p @returns {any[]} */
function groupsOf(p) {
  const weight = Object.fromEntries(weights(p).rows.map(r => [r.id, r.w])),
    marks = realFloor(p).parts;
  return GROUPS.map(([id, name]) => {
    const amt = val(p, id) ?? 0,
      { tag, cut } = marks.find(x => x.id === id),
      matters = Object.entries(COUNTS_AS[id]).reduce((t, [a, part]) => t + part * weight[a], 0);
    return { id, name, amt, matters, joy: p.joy?.[id] ?? null, tag, cut };
  }).filter(r => r.amt > 0);
}

// Spending with no amount in any group: nothing to list, and the first group to fill in.
/** @param {Plan} p */
export const noGroups = p => ({
  say: spending(p).v == null ? 'Your spending is not in yet.' : 'Your spending is one total so far.',
  label: 'Split it by group',
  to: `q/${GROUPS.find(([k]) => val(p, k) == null)?.[0] ?? 'spend_home'}`,
});

// One order of the list. need: the one answer it cannot be made without, in words, with the way to it (part: the part
// of What matters to you that asks it). uses: the answers it is made from. Each row: why it stands where it stands, the
// three facts behind the three orders, and what its price does (math/plan/rises.js).
/** @param {Plan} p @param {string} order one of ORDERS */
export function valuesPlan(p, order) {
  const rows = groupsOf(p),
    w = weights(p),
    rated = rows.filter(r => r.joy != null).length,
    marked = rows.filter(r => r.tag).length,
    of = `of ${rows.length} groups`,
    gives = r => GIVES[r.tag ?? 'none'],
    big = (a, b) => b.amt - a.amt; // a tie goes to the bigger amount
  const by = {
    matters: {
      ready: w.answered > 0,
      sort: (a, b) => b.matters - a.matters || big(a, b),
      why: r => `Counts as ${areasOf(r.id)}`,
      uses: `Made from the pairs you answered (${w.answered} of ${w.of}) and where each group counts, which is a guess.`,
      need: {
        say: 'This order needs one answer: what matters more to you.',
        label: 'Answer a pair',
        to: 'values',
        part: 0,
      },
      how:
        rows
          .map(
            r =>
              `${r.name}: ` +
              Object.entries(COUNTS_AS[r.id])
                .map(([a, part]) => `${pct(part)} x ${NAME[a]} ${pct(w.rows.find(x => x.id === a).w, 1)}`)
                .join(' + ') +
              ` = ${pct(r.matters, 1)}`
          )
          .join('. ') +
        '. The percent beside an area is its weight, from the pairs you answered. A tie goes to the bigger amount.',
    },
    joy: {
      ready: rated > 0,
      sort: (a, b) => (b.joy ?? 0) - (a.joy ?? 0) || big(a, b),
      why: joySay,
      uses: `Made from your joy taps (${rated} ${of}).`,
      need: { say: 'This order needs one answer: the joy a group brings you.', label: 'Tap your joy', to: 'joy' },
      how:
        'Your own taps on Joy per dollar, 5 first. A tie goes to the bigger amount, and a group with no tap comes last. ' +
        'Joy per dollar divides each tap by what it costs, so its list can run another way.',
    },
    cut: {
      ready: marked > 0,
      sort: (a, b) => gives(a) - gives(b) || b.cut - a.cut || big(a, b),
      why: cutSay,
      uses: `Made from what you said each group could give (${marked} ${of}).`,
      need: {
        say: 'This order needs one answer: what a group could give.',
        label: 'Say what could give',
        to: 'values',
        part: 1,
      },
      how:
        'Could drop first, then Could trim, then a group you have not marked, then Fixed. Within each, the one that frees ' +
        `the most a month comes first. ${realFloor(p).how}`,
    },
  }[order];
  const need = !rows.length ? noGroups(p) : by.ready ? null : by.need;
  return {
    order,
    need,
    uses: by.uses,
    how: by.how,
    rows: need
      ? []
      : [...rows].sort(by.sort).map(r => ({
          ...r,
          why: by.why(r),
          facts: [
            ['Counts as', areasOf(r.id)],
            ['Joy', joySay(r)],
            ['What it could give', cutSay(r)],
          ],
          price: groupPrice(p, r.id, r.amt),
        })),
  };
}
// The order the list opens on: the first one that can be made.
/** @param {Plan} p */
export const firstOrder = p => ORDERS.map(([id]) => id).find(id => !valuesPlan(p, id).need) ?? ORDERS[0][0];

// "Does this spending match your values?", for the one-page plan: the share of the month in the one or two areas that
// matter most to the person, in two lines. Not a score. start: the one tap that is missing, when it cannot be said yet.
/** @param {Plan} p */
export function valuesLine(p) {
  const top = topAreas(p),
    m = match(p),
    start = (say, label, to) => ({ ready: false, lines: [say], start: { label, to }, how: '' });
  if (!top.length) return start('A few quick taps say what matters most to you.', 'Start', 'values');
  if (!m.ready) {
    const x = noGroups(p);
    return start(x.say, x.label, `${x.to}?from=onepage`);
  }
  const mine = m.rows.filter(r => top.some(t => t.id === r.id)),
    amt = mine.reduce((t, r) => t + r.amt, 0);
  return {
    ready: true,
    lines: [
      `About ${pct(amt / m.total)} of your month goes to ${top.map(t => t.name).join(' and ')}, what you said matters most.`,
      `That is ${money(amt)} of ${money(m.total)}. Where each group counts is SLAM\u2019s own guess.`,
    ],
    start: null,
    how: m.how,
  };
}
