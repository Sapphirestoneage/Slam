// SPDX-License-Identifier: AGPL-3.0-only
// The five numbers beside the questions (Eli, Dec 25 2026): what is left each month, how long cash lasts, what
// high-interest debt costs, the retirement number and net worth. Each says how sure it is: typical (stand-in numbers,
// grey), rough (one piece still missing, and it says which), solid, or wait. A balance not given yet is never a zero.
// Also here: the graph that closes each part of the questions. Pure.
import {
  val,
  takeHome,
  spending,
  minimums,
  leftOver,
  usableCash,
  netWorth,
  realDebts,
  mineToPay,
  isHeavy,
  rateOf,
  promoLeft,
  listed,
} from '../core/picture.js?v=de841513';
import { RULES } from '../core/rules.js?v=de841513';
import { typicalFill } from '../core/rough.js?v=de841513';
import { retirement } from '../retire/retire.js?v=de841513';
import { debtDates, debtCurve, growth } from '../plan/outlook.js?v=de841513';
import { moneyFlow, retiredDraw, incomeCovers } from '../core/flow.js?v=de841513';
import { waiting, notCounted, gapFirst } from '../core/waits.js?v=de841513';
import { isRetired } from '../core/income.js?v=de841513';
import { money, short, num, pct, monthYear, addMonths, mo } from '../core/fmt.js?v=de841513';
import { timeOff, thisMonth } from '../plan/forecast.js?v=de841513';
/** @typedef {import('../../types.js').Plan} Plan */

const about = v => `About ${money(v)}`;
const gapSay = v => (v < 0 ? `${money(-v)} short` : money(v));
const EARNS = ['job', 'gigs', 'self'];

// What is left each month. Before the debts are in it stands without their payments, and says so. off: a pay that stopped
// this month (forecast.js timeOff), so the month is read without it.
/** @param {Plan} p */
export function gap(p, off = null) {
  p = off?.plan ?? p;
  const t = takeHome(p).v,
    s = spending(p).v,
    owes = waiting(p).includes('debt');
  if (t != null && s != null)
    return owes
      ? { v: t - s, state: 'rough', sub: 'Rough, before debt payments', how: `${money(t)} in - ${money(s)} out.` }
      : {
          v: leftOver(p).v,
          state: 'solid',
          sub: off?.say ?? (leftOver(p).v < 0 ? 'More goes out than comes in' : 'After spending and debt minimums'),
          how: leftOver(p).how,
        };
  // Pay or spending still to come: a typical month for someone earning at this age, in grey. For anyone else (between
  // jobs, retired, a student) there is no typical pay, so nothing is made up.
  if (val(p, 'age') == null || !EARNS.includes(p.a?.work) || p.a?.couple === 'yes') return { v: null };
  const { q } = typicalFill(p),
    v = (takeHome(q).v ?? 0) - (spending(q).v ?? 0);
  return { v, state: 'typical', sub: 'Typical for now', how: '' };
}

/** @param {Plan} p */
export function five(p, now = new Date()) {
  const wait = waiting(p),
    off = timeOff(p, now),
    g = gap(p, off),
    s = spending(p).v,
    retired = isRetired(p),
    owes = wait.includes('debt');
  // A line with no amount: nothing that reads it is shown as rough. How long cash lasts does not read what comes in.
  const nd = notCounted(p).needs('left'),
    owing = notCounted(p).needs('cushion');
  const out = [
    g.v == null || nd
      ? { id: 'gap', state: 'wait', value: '', sub: nd ?? 'After pay and spending' }
      : { id: 'gap', state: g.state, value: g.state === 'typical' ? about(g.v) : gapSay(g.v), sub: g.sub, how: g.how },
  ];

  const cash = wait.includes('cash') ? null : usableCash(p),
    outgo = s == null ? null : s + (owes ? 0 : (minimums(p).v ?? 0)),
    aim = val(p, 'age') == null ? null : val(p, 'age') / RULES.bigEDivisor;
  out.push(
    cash == null || !outgo || owing
      ? {
          id: 'cushion',
          state: 'wait',
          value: '',
          sub: owing ?? (cash == null ? 'After your balances' : 'After your spending'),
        }
      : {
          id: 'cushion',
          state: owes ? 'rough' : 'solid',
          value: mo(cash / outgo),
          sub: owes
            ? 'Rough, before debt payments'
            : retired || aim == null
              ? 'If money stopped coming in'
              : `Rule of 5: ${num(aim)} at your age`,
          how: `${money(cash)} cash / ${money(outgo)} going out each month.`,
        }
  );

  // High-interest debt: a month of its interest. A 0% promo costs nothing while it runs.
  const heavy = [...realDebts(p), ...mineToPay(p)].filter(isHeavy),
    cost = heavy.reduce((t, d) => t + (promoLeft(d, now) ? 0 : (d.bal * rateOf(d)) / 12), 0),
    paid = notCounted(p).needs('paid'),
    noEnd = gapFirst(p, now) ? 'until the month balances' : 'at these numbers yet',
    // While the month comes up short there is no honest end date: a payoff date assumes every minimum gets paid (waits.js).
    gone = heavy.length && !owes && s != null ? debtDates(p, now).heavy : null;
  out.push(
    owes
      ? {
          id: 'debt',
          state: 'wait',
          value: '',
          sub: (p.debts ?? []).length ? 'Needs each balance' : 'After what you owe',
        }
      : !heavy.length
        ? { id: 'debt', state: 'solid', value: 'None', sub: `Nothing at ${pct(RULES.heavyApr)} or more` }
        : {
            id: 'debt',
            state: 'solid',
            value: `${money(cost)}/mo`,
            sub:
              gone == null
                ? `In interest. ${paid ? `Its end date ${paid}` : `No end date ${noEnd}`}`
                : `In interest. Gone around ${monthYear(addMonths(now, gone))}`,
            how: heavy.map(d => `${money(d.bal)} at ${pct(rateOf(d), 1)}`).join(' + '),
          }
  );

  // The usual month, not a month of time off, says whether the retirement number rests.
  out.push(future(p, now, { wait, g: off ? gap(p) : g, s, retired }));

  const nw = wait.length ? null : netWorth(p);
  out.push(
    nw?.v == null
      ? { id: 'worth', state: 'wait', value: '', sub: 'After what you have and owe' }
      : { id: 'worth', state: 'solid', value: money(nw.v), sub: 'What you own minus what you owe', how: nw.how }
  );
  const NAMES = {
    gap: 'Left each month',
    cushion: 'Emergency fund',
    debt: 'High-interest debt',
    future: retired ? 'Taken from savings' : 'Retirement number',
    worth: 'Net worth',
  };
  return out.map(x => ({ label: NAMES[x.id], ...x }));
}

// The five in one line, under a question on a phone: how many are in (shown, and really theirs: a typical number does not
// count), and how many wait for an amount. A debt with no amount takes back "left each month", so the line says why.
/** @param {Plan} p */
export function soFar(p, now = new Date()) {
  const xs = five(p, now),
    needs = notCounted(p).needs('nw'),
    held = needs ? xs.filter(x => x.state === 'wait' && /^needs/i.test(x.sub)).length : 0;
  return (
    `Your numbers so far: ${xs.filter(x => ['solid', 'rough'].includes(x.state)).length} of ${xs.length}` +
    (held ? `. ${held} more ${held === 1 ? needs : needs.replace('needs', 'need')}` : '')
  );
}

// The retirement number: what it takes (once age and spending are in), then how far along (once the balances are),
// then the age the plan gets there (once what goes in each month is). It rests behind a tap while a month comes up
// short: the month comes first (Eli, Dec 25 2026).
function future(p, now, { wait, g, s, retired }) {
  if (retired) {
    if (incomeCovers(p)) return { id: 'future', state: 'solid', value: 'Nothing', sub: 'What comes in covers it' };
    const d = wait.includes('invested') || wait.includes('debt') ? null : retiredDraw(p),
      most = p.assume?.withdrawal ?? RULES.withdrawal;
    return !d || !Number.isFinite(d.share)
      ? { id: 'future', state: 'wait', value: '', sub: 'After your balances' }
      : {
          id: 'future',
          state: 'solid',
          value: `${pct(d.share, 1)} a year`,
          sub: `Your plan is built on ${pct(most, 1)} or less`,
        };
  }
  if (val(p, 'age') == null || s == null)
    return { id: 'future', state: 'wait', value: '', sub: 'After age and spending' };
  // With no balances yet the number stands on spending alone: what is saved so far does not change what it takes.
  // The same while a line has no amount: the number is worked out without the lists, and says it is rough.
  const known = !notCounted(p).n && listed(p, 'accounts'),
    q = known ? p : { ...p, accounts: [], debts: realDebts(p), a: { ...p.a, accounts_done: true } },
    ret = retirement(q, now);
  if (ret.fi == null) return { id: 'future', state: 'wait', value: '', sub: 'After age and spending' };
  const paid = known && !wait.includes('debt') && (!EARNS.includes(p.a?.work) || told(p, 'retire_monthly')),
    age = ret.planAge == null ? null : Math.round(ret.planAge);
  return {
    id: 'future',
    state: paid ? 'solid' : 'rough',
    value: short(ret.fi),
    sub: !known
      ? 'What it takes for work to be optional'
      : `${pct(ret.fi ? Math.min(1, ret.invested / ret.fi) : 1)} there` +
        (paid ? (age ? `, all of it around age ${age}` : ', no date in view yet') : ''),
    how: known ? ret.how : '',
    rest: g.v != null && g.state !== 'typical' && g.v < 0,
  };
}
const told = (p, k) => p.a?.[k] != null || p.st?.[k] === 'skip';

// If pay stopped today: cash, month by month, down to zero.
/** @param {Plan} p */
export function cushionCurve(p) {
  const w = waiting(p),
    cash = w.includes('cash') ? null : usableCash(p),
    s = spending(p).v,
    age = val(p, 'age');
  if (!cash || !s) return null;
  const out = s + (w.includes('debt') ? 0 : (minimums(p).v ?? 0)),
    lasts = cash / out,
    end = Math.min(60, Math.max(3, Math.ceil(lasts), Math.ceil((age ?? 0) / RULES.bigEDivisor))),
    months = Array.from({ length: end * 4 + 1 }, (_, i) => i / 4);
  return { months, vals: months.map(m => Math.max(0, Math.round(cash - out * m))), lasts, out, cash };
}

// The graph that closes a part of the questions, or null when there is nothing to draw yet. rest: the retirement
// graph waits behind a tap while a month comes up short.
export const PARTS = ['spend', 'have', 'debt', 'future'];
/** @param {Plan} p */
export function partGraph(p, part, now = new Date()) {
  const month = thisMonth(p, now),
    g = gap(part === 'spend' ? month : p),
    known = g.v != null && g.state !== 'typical';
  if (part === 'spend') {
    const flow = known ? moneyFlow(month) : null;
    return flow && flow.inflow > 0
      ? {
          part,
          // Debts not in yet: what is left still has their payments to make.
          flow: {
            ...flow,
            outs: flow.outs.map((o, i) =>
              g.state === 'rough' && g.v >= 0 && i === flow.outs.length - 1 ? { ...o, label: 'Left, before debt' } : o
            ),
          },
          title: 'Where the money goes',
          line:
            g.v < 0
              ? `About ${money(-g.v)} more goes out than comes in each month.`
              : `About ${money(g.v)} is left each month${g.state === 'rough' ? ', before debt payments' : ''}.`,
        }
      : null;
  }
  if (part === 'have') {
    const c = isRetired(p) ? null : cushionCurve(p),
      aim = val(p, 'age') == null ? null : val(p, 'age') / RULES.bigEDivisor;
    return c
      ? {
          part,
          cushion: c,
          title: 'If pay stopped today',
          line:
            `${money(c.cash)} in cash covers about ${num(c.lasts)} months.` +
            (aim ? ` The Rule of 5 aims for ${num(aim)}.` : ''),
        }
      : null;
  }
  if (part === 'debt') {
    const d = waiting(p).includes('debt') || leftOver(p).v == null ? null : debtCurve(p, now),
      heavy = d ? debtDates(p, now).heavy : null;
    return d
      ? {
          part,
          debt: d,
          title: 'What is owed, month by month',
          line:
            known && g.v < 0
              ? `This is the path if every minimum gets paid. Right now the month is ${money(-g.v)} short of that.`
              : d.done != null
                ? (heavy != null && heavy < d.done
                    ? `The high-interest part is gone around ${monthYear(addMonths(now, heavy))}, and all of it `
                    : 'All of it is gone ') + `around ${monthYear(addMonths(now, d.done))}.`
                : 'At these numbers it does not reach $0 yet. That is the first thing to change.',
        }
      : null;
  }
  const gr = isRetired(p) || waiting(p).includes('invested') ? null : growth(p, now);
  return gr
    ? {
        part,
        growth: gr,
        rest: known && g.v < 0,
        title: 'Growing over time',
        line:
          gr.say ??
          (gr.planAge
            ? `Following the plan, work is optional around age ${Math.round(gr.planAge)}.`
            : gapFirst(p, now)
              ? `The age work becomes optional shows ${gapFirst(p, now)}.`
              : 'The line stays under the retirement number for now.'),
      }
    : null;
}
