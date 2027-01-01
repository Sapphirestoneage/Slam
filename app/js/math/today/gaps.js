// SPDX-License-Identifier: AGPL-3.0-only
// Things to do that come from a gap a planner would point at: tax nobody takes out, spending with no name on it, a
// move out that would leave the month short, too little insurance, papers not signed, and money left over with no
// job. moves.js puts them in the list beside the steps of the road. Pure.
import { has } from '../core/small.js?v=3f1b98be';
import {
  val,
  takeHome,
  leftOver,
  spending,
  couple,
  SPEND_KEYS,
  netWorth,
  blankDebts,
  usableCash,
} from '../core/picture.js?v=3f1b98be';
import { RULES, GONE } from '../core/rules.js?v=3f1b98be';
import { hsaLimit } from '../money/accounts.js?v=3f1b98be';
import { REF } from '../core/ref.js?v=3f1b98be';
import { TOTAL, fill } from '../core/guess.js?v=3f1b98be';
import { afterMove } from '../core/edges.js?v=3f1b98be';
import { isRetired } from '../core/income.js?v=3f1b98be';
import { taxes, setAside } from '../tax/tax.js?v=3f1b98be';
import { money, pct, addDays, addMonths, mo } from '../core/fmt.js?v=3f1b98be';
/** @typedef {import('../../types.js').Plan} Plan */

// Spending the person told as one total, less what the groups add up to: money with no name on it yet.
/** @param {Plan} p */
export function unnamed(p) {
  const total = val(p, TOTAL.out);
  if (total == null) return 0;
  return fill(
    total,
    SPEND_KEYS.reduce((s, k) => s + (val(p, k) ?? 0), 0)
  ).rest;
}

// A year of pay, as planners measure life insurance: before tax when the tax questions are answered, else take-home, and
// the words say so.
/** @param {Plan} p */
export const lifePay = p => {
  const gross = taxes(p)?.pay || undefined;
  return { year: gross ?? (takeHome(p).v ?? 0) * 12, name: gross ? 'pay' : 'take-home pay' };
};
// Life insurance: ten times a year of pay (RULES.lifeTimes) when someone counts on it.
/** @param {Plan} p */
export function lifeNeed(p) {
  const counts = [].concat(p.a?.dependents ?? []).some(x => !['none', 'pet'].includes(x)),
    { year } = lifePay(p);
  return counts && year > 0 && !isRetired(p) ? Math.round((year * RULES.lifeTimes) / 50000) * 50000 : 0;
}

/** @param {Plan} p */
export function lifeMove(p, now = new Date()) {
  const need = lifeNeed(p),
    have = val(p, 'life_amt'),
    kind = p.a?.life;
  if (!need || (kind === 'yes' && have == null) || (have != null && have >= need)) return null;
  const two = couple(p) && !['none', 'student', 'between'].includes(p.a?.p_work),
    size =
      `A planner's starting point is ${RULES.lifeTimes} times a year of ${lifePay(p).name}: about ${money(need)}` +
      `${two ? ', split between the two of you by who earns what' : ''}.`,
    date = addDays(now, 30);
  if (have != null)
    return {
      id: 'life',
      title: `Raise your life insurance to about ${money(need)}`,
      why: `You have ${money(have)}. ${size}`,
      date,
    };
  return kind === 'work'
    ? {
        id: 'life',
        title: 'Check if your life insurance at work is enough',
        why: `Cover from a job is often one or two years of pay, and it can end when the job does. ${size}`,
        date,
      }
    : {
        id: 'life',
        title: `Get term life insurance, about ${money(need)}`,
        why: `Someone counts on your income. ${size} Term life usually costs the least while you are young and healthy.`,
        date,
      };
}

// Work with no tax taken out: the first job of each payment is the tax on it.
/** @param {Plan} p */
export function taxMove(p, now = new Date()) {
  const t = setAside(p);
  if (!t) return null;
  return {
    id: 'taxpot',
    title: `Move ${money(t.month)} a month into its own account for taxes`,
    why:
      `Nobody takes tax out of this pay for you. About ${pct(t.share)} of each payment covers it` +
      `${p.a?.state ? '' : ' (federal and self-employment tax; your state may add to it)'}. ` +
      'It is due four times a year: April, June, September and January. Your plan already leaves this money out of ' +
      'what you can spend.',
    date: addDays(now, 7),
  };
}

/** @param {Plan} p */
export function namesMove(p, now = new Date()) {
  const rest = unnamed(p),
    out = spending(p).v ?? 0;
  if (rest < 100 || rest < out * 0.05) return null;
  const all = SPEND_KEYS.every(k => !(val(p, k) > 0));
  return {
    id: 'whereto',
    title: all ? `Split your ${money(rest)} a month into five groups` : `Find where ${money(rest)} a month goes`,
    why:
      (all
        ? 'Home, food, getting around, bills, and fun. Rough amounts are fine. '
        : `You said about ${money(out)} goes out, and your groups add up to ${money(out - rest)}. `) +
      'Adding one month of bank and card files fills this in for you.',
    date: addDays(now, 14),
  };
}

// Living with family now: a place of your own that costs more than what is left over needs more pay first.
/** @param {Plan} p */
export function moveOutMove(p, now = new Date()) {
  const m = afterMove(p, now),
    soon = ['y1', 'y2'].includes(p.a?.move_out);
  if (m.v == null || m.v >= 0 || !soon) return null;
  return {
    id: 'moveout',
    title: `Raise your pay by ${money(-m.v)} a month before you move out`,
    why:
      `A place of your own at ${money(val(p, 'own_place'))} would leave the month ${money(-m.v)} short` +
      `${m.ended ? `, with the ${money(m.ended)} a month of debt payments done by then` : ''}. ` +
      'More pay, a roommate, or a lower rent each close it.',
    date: addDays(now, p.a.move_out === 'y1' ? 365 : 730),
  };
}

/** @param {Plan} p */
export function paperMoves(p, now = new Date()) {
  const a = p.a ?? {},
    out = [],
    earning = ['job', 'gigs', 'self'].includes(a.work);
  if (earning && ['no', 'short'].includes(a.disability))
    out.push({
      id: 'disability',
      title: 'Price long-term disability insurance',
      why:
        'Your pay is what funds the rest of this plan. ' +
        (a.work === 'job'
          ? 'Ask HR first: cover through work is usually the cheapest.'
          : 'A broker can quote your trade.'),
      date: addDays(now, 60),
    });
  const matters = couple(p) || has(a.dependents, 'kids') || (netWorth(p).v ?? 0) >= 100000;
  if (['no', 'old'].includes(a.will) && matters)
    out.push({
      id: 'will',
      title: a.will === 'old' ? 'Update your will' : 'Write a will',
      why: 'It names who gets what, and who looks after your kids if you have them.',
      date: addDays(now, 90),
    });
  if (['no', 'some'].includes(a.proxy))
    out.push({
      id: 'proxy',
      title: 'Name someone to decide for you if you can’t',
      why: 'A health care proxy and a power of attorney. Many states have a free form.',
      date: addDays(now, 90),
    });
  return out;
}

// On pace already, with money left over each month and nothing before investing on the road: it still needs a job.
/** @param {Plan} p */
export function spareMove(p, ret, spare, now = new Date()) {
  if (!ret.onTrack || spare < 50 || !['job', 'gigs', 'self'].includes(p.a?.work)) return null;
  const x = Math.floor(spare / 25) * 25,
    sooner = ret.fiAge != null && ret.planAge != null && ret.fiAge - ret.planAge >= 1;
  return {
    id: 'spare',
    title: `Give the ${money(x)} left over each month a job`,
    why:
      `You are already on pace to stop by ${ret.stop}. ` +
      (sooner
        ? `Investing this too moves work optional from about age ${Math.round(ret.fiAge)} to ${Math.round(ret.planAge)}. `
        : 'You can invest it, put it toward a goal, or enjoy it. ') +
      'Set it to move by itself on payday.',
    date: addDays(now, 14),
  };
}

// Every minimum on autopay, when the account the bills come out of holds a month of them (the hub, else the checking
// accounts, else all the cash). With less in there autopay can bounce, and the coach's answer is a reminder for each due
// date until it does not. home: the part of it that is the mortgage.
/** @param {Plan} p */
export function autopayMove(p, due, home, now = new Date()) {
  const mine = (p.accounts ?? []).filter(x => !x.biz && !x.rough && !GONE.includes(x.status)),
    hub = mine.filter(x => x.role === 'hub'),
    from = hub.length ? hub : mine.filter(x => x.kind === 'checking'),
    holds = from.length ? from.reduce((s, x) => (s == null || x.bal == null ? null : s + x.bal), 0) : usableCash(p),
    ends = 'A missed payment costs a fee and hurts your credit.';
  if (holds == null || holds >= due)
    return {
      id: 'autopay',
      title: 'Put every minimum on autopay',
      why: `${money(due)} a month${home ? `, ${money(home)} of it your mortgage` : ''}. ${ends}`,
      date: addDays(now, 7),
    };
  return {
    id: 'autopay-wait',
    title: 'Set a reminder for each minimum’s due date',
    why:
      `They come to ${money(due)} a month and ${from.length ? 'checking' : 'your cash'} holds ${money(holds)}, so autopay ` +
      `could bounce and cost a fee. Pay each one when money lands. Autopay is next, once a month of them stays in there.`,
    date: addDays(now, 7),
  };
}

// How to close a month that is short. Fun and bills first when they are big enough; when they are not, saying "trim"
// is not a plan, so it names what is.
/** @param {Plan} p */
export function gapWhy(p, aim, debtPay) {
  const gap = -(leftOver(p).v ?? 0),
    easy = (val(p, 'spend_fun') ?? 0) + (val(p, 'spend_bills') ?? 0),
    first = `Aim for ${money(aim)} so there is a little room. `;
  if (easy === 0 || easy * 0.5 >= gap) return `${first}Look at Fun and Bills first: they are the easiest to move.`;
  return (
    first +
    `Trimming Fun and Bills alone won't cover it (${money(easy)} between them). ` +
    (debtPay >= gap * 0.5
      ? `Your debt payments are ${money(debtPay)} a month. A nonprofit credit counselor (nfcc.org) can ask your ` +
        'lenders for lower ones, and the first call is usually free.'
      : 'Housing, getting around, or more pay is where a gap this size closes.')
  );
}

// A goal as a thing to do: what it costs, what already covers part of it, what is left to set aside, and from when.
/** @param {any} g one line of goalPlans (goalplans.js) */
export function goalMove(g, now = new Date()) {
  const got = [
    g.help && `${money(g.help)} from others`,
    g.mine && `${money(g.mine)} you have above your emergency fund`,
  ]
    .filter(Boolean)
    .join(' and ');
  return {
    id: g.id,
    title:
      g.at == null
        ? `Then set aside money for ${g.name}`
        : g.monthly
          ? `Set aside ${money(g.put)} a month for ${g.name}`
          : `Keep ${money(g.mine)} aside for ${g.name}`,
    why:
      `${money(g.price)} by ${g.want}` +
      // Priced at its date (math/plan/rises.js), so the price today stands beside it.
      (g.price !== g.rise.today ? ` (${money(g.rise.today)} today)` : '') +
      `: that's ${g.months} ${g.months === 1 ? 'month' : 'months'}.` +
      `${got ? ` Counted already: ${got}.` : ''} ${g.say} Keep it in its own savings account so it doesn't get spent.`,
    date: g.at == null ? null : g.starts ? addMonths(now, g.starts) : addDays(now, 14),
    waits: g.starts !== 0,
  };
}

// A card nobody uses that still charges a yearly fee.
/** @param {Plan} p */
export function feeMoves(p, now = new Date()) {
  const out = [],
    add = m => out.push(m);
  for (const d of (p.debts || []).filter(x => x.kind === 'card' && x.status === 'idle' && (x.fee ?? 0) > 0)) {
    const name = d.name || [d.inst, 'card'].filter(Boolean).join(' ');
    add({
      id: `fee-${d.id}`,
      title: `Downgrade or cancel the ${name} before its fee`,
      why:
        `It costs ${money(d.fee)} a year and you're not using it. Ask ${d.inst || 'the bank'} to ` +
        `switch it to a no-fee card so your credit history stays.`,
      date: addDays(now, 30),
    });
  }
  return out;
}

// Accounts with a sign-up bonus still to finish, or a monthly fee to stop.
/** @param {Plan} p */
export function accountMoves(p, now = new Date()) {
  const out = [],
    add = m => out.push(m);
  for (const x of (p.accounts || []).filter(a => !GONE.includes(a.status))) {
    const name = x.name || [x.inst, x.kind === 'hysa' ? 'high-yield savings' : x.kind].filter(Boolean).join(' ');
    if ((x.bonus ?? 0) > 0 && x.bonusBy) {
      const [y, m] = x.bonusBy.split('-').map(Number),
        due = new Date(y, m - 1, 1);
      if (due > now)
        add({
          id: `bonus-${x.id}`,
          title: `Finish the ${money(x.bonus)} bonus at ${name}`,
          why:
            `Meet the deposit or activity requirement before ` +
            `${due.toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}, then note when it pays out.`,
          date: due,
        });
    }
    if ((x.mfee ?? 0) > 0 && (!x.minbal || (x.bal ?? 0) < x.minbal))
      add({
        id: `mfee-${x.id}`,
        title: `Stop the ${money(x.mfee)} monthly fee at ${name}`,
        why:
          `That's ${money(x.mfee * 12)} a year.` +
          (x.minbal
            ? ` Keeping ${money(x.minbal)} in it waives the fee.`
            : ' Ask how to waive it, or move to a no-fee account.'),
        date: addDays(now, 14),
      });
  }
  return out;
}

// An HSA used as a retirement account: no tax going in, none on the growth, none coming out for health costs. It waits for
// high-interest debt and the full emergency fund (the path's own order), and is not named while a debt has no amount. The
// rules are the IRS's own, read Dec 27 2026: Publication 969 (www.irs.gov/publications/p969: the limit is zero from the
// first month on Medicare, so it is not named from 65 on), and the newsroom page "Treasury, IRS provide guidance on new
// tax benefits for health savings account participants under the One, Big, Beautiful Bill" (bronze and catastrophic
// Exchange plans count from Jan 1 2026).
/** @param {Plan} p */
export function hsaMove(p, waits, now = new Date()) {
  const a = p.a ?? {},
    age = val(p, 'age');
  if (a.hsa_ok !== 'yes' || age == null || age >= 65 || isRetired(p) || blankDebts(p).length) return null;
  const { family, most } = hsaLimit(p),
    put = val(p, 'hsa_put'),
    ded = val(p, 'deductible');
  return {
    id: 'hsa',
    title: `${waits ? 'Then use' : 'Use'} your HSA as a retirement account`,
    why:
      `Up to ${money(most)} can go in for ${REF.year}${family ? ' when the plan covers a family' : ''}, what your job adds ` +
      `included${put == null ? '' : `; you put in ${money(put)} a year now`}. Keep ` +
      `${ded == null ? 'one year\u2019s deductible' : `your deductible (${money(ded)})`} in cash inside it and invest the rest. ` +
      'Pay small health costs from everyday money and keep the receipts: taking money out for them later is tax free when ' +
      'nothing else paid them and the HSA was open first. From 65, money for anything else is taxed like income, with no ' +
      'extra 20%. Putting money in stops with the first month you are on Medicare, and Medicare can start months back, ' +
      'so stop before you sign up (IRS Publication 969).',
    date: waits ? null : addDays(now, 30),
    waits,
  };
}

// Time off with no pay, saved in the plan (forecast.js timeOff): what carries the months until pay is back.
export const cashCovers = (off, cash) =>
  `Your cash covers about ${mo(cash / off.short)} of ${off.short < off.out ? 'what is missing' : 'it'}.`;
export const timeOffMove = (off, cash, now) => ({
  id: 'timeoff',
  title: `Cover the months until pay is back in ${off.back}`,
  why:
    `${off.say}, and ${money(off.out)} a month goes out. ${cashCovers(off, cash)} ` +
    (cash < off.short * off.months ? 'The rest comes from investments, or has to be borrowed or found. ' : '') +
    'Saving and extra debt payments start again once pay is back.',
  date: addDays(now, 7),
});
