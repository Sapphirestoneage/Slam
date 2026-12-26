// SPDX-License-Identifier: AGPL-3.0-only
// Things to do that come from a gap a planner would point at: tax nobody takes out, spending with no name on it, a
// move out that would leave the month short, too little insurance, papers not signed, and money left over with no
// job. moves.js puts them in the list beside the steps of the road. Pure.
import { has } from '../core/small.js?v=b047a86d';
import { val, takeHome, leftOver, spending, couple, SPEND_KEYS, netWorth } from '../core/picture.js?v=b047a86d';
import { RULES, GONE } from '../core/rules.js?v=b047a86d';
import { TOTAL, fill } from '../core/guess.js?v=b047a86d';
import { afterMove } from '../core/edges.js?v=b047a86d';
import { isRetired } from '../core/income.js?v=b047a86d';
import { taxes, setAside } from '../tax/tax.js?v=b047a86d';
import { money, pct, addDays } from '../core/fmt.js?v=b047a86d';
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

// Life insurance: ten times a year of pay (RULES.lifeTimes) when someone counts on it. A year of pay is before tax
// when the tax questions are answered, else take-home.
/** @param {Plan} p */
export function lifeNeed(p) {
  const counts = [].concat(p.a?.dependents ?? []).some(x => !['none', 'pet'].includes(x)),
    year = taxes(p)?.gross ?? (takeHome(p).v ?? 0) * 12;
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
      `A planner's starting point is ${RULES.lifeTimes} times a year of pay: about ${money(need)}` +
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
  const m = afterMove(p),
    soon = ['y1', 'y2'].includes(p.a?.move_out);
  if (m.v == null || m.v >= 0 || !soon) return null;
  return {
    id: 'moveout',
    title: `Raise your pay by ${money(-m.v)} a month before you move out`,
    why:
      `A place of your own at ${money(val(p, 'own_place'))} would leave the month ${money(-m.v)} short. ` +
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

// A goal in words: what it costs, what already covers part of it, and what is left to set aside.
export function goalWhy(g, left) {
  const got = [g.help && `${money(g.help)} from others`, g.mine && `${money(g.mine)} you have above your cushion`]
    .filter(Boolean)
    .join(' and ');
  return (
    `${money(g.cost)} by ${g.by}: that's ${g.months} months.${got ? ` Counted already: ${got}.` : ''} ` +
    (!g.monthly
      ? 'That covers it. '
      : g.starts
        ? 'It starts once the high-interest debt is gone, so no dollar is asked for twice. '
        : g.fits
          ? 'It fits in what is left over. '
          : `With your goals together it's more than the ${money(Math.max(0, left ?? 0))} left over now, ` +
            `so a date or a cost may need to move. `) +
    `Keep it in its own savings account so it doesn't get spent.`
  );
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
