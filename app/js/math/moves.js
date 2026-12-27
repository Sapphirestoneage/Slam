// SPDX-License-Identifier: AGPL-3.0-only
// Your next 3 moves, each with a date. Candidates follow the path order; protection gaps slot in where an advisor
// would put them. A move the player marked done or "doesn't apply" (p.done[id]) is left out.
import { RULES, DEBT_KINDS, GONE as GONE_ } from './rules.js?v=0da269b2';
import {
  usableCash,
  cashInterest,
  takeHome,
  leftOver,
  toPay,
  isHeavy,
  bigE,
  minimums,
  minimumOf,
  rateOf,
  afterRate,
  promoLeft,
} from './picture.js?v=0da269b2';
import { goalPlans } from './goalplans.js?v=0da269b2';
import { retirement } from './retire.js?v=0da269b2';
import { hubBuffer, saveFor, labelOf, withJob, ladder, runway, retiredDraw } from './flow.js?v=0da269b2';
import { debtPlan, cashToDebt } from './debt.js?v=0da269b2';
import { money, pct, addMonths, addDays, monthYear } from './fmt.js?v=0da269b2';
import { checkMoves } from './checks.js?v=0da269b2';
import { soloWork } from './income.js?v=0da269b2';
import { slowCheck } from './edges.js?v=0da269b2';
import { REF } from './ref.js?v=0da269b2';
import { forecast, timeOff } from './forecast.js?v=0da269b2';
import {
  taxMove,
  namesMove,
  moveOutMove,
  lifeMove,
  paperMoves,
  spareMove,
  gapWhy,
  goalMove,
  feeMoves,
  accountMoves,
  hsaMove,
  timeOffMove,
} from './gaps.js?v=0da269b2';
import { undated } from './waits.js?v=0da269b2';
export { debtPlan };
/** @typedef {import('../types.js').Plan} Plan */

const up25 = n => Math.ceil(n / 25) * 25;
// What waits while time off brings no pay (goals wait by their own calendar).
const NEEDS_PAY = ['littlee', 'buffer', 'slow', 'match', 'heavy', 'bige', 'spare', 'invest', 'hsa'];
// A debt by its nickname, else its bank, else what it is and what is on it: "0% card ($7,000)".
const debtLabel = d => {
  const kind = (DEBT_KINDS[d.kind] ?? DEBT_KINDS.other).name.toLowerCase();
  const what = d.promo ? '0% ' + (d.kind === 'card' ? 'card' : kind) : kind;
  return d.name || (d.inst ? `${d.inst} ${kind}` : `${what} (${money(d.bal)})`);
};
// What goes out each month: spending plus debt minimums (take-home minus what is left over).
/** @param {Plan} p */
const takeOut = p => {
  const t = takeHome(p).v,
    l = leftOver(p).v;
  return t == null || l == null ? null : t - l;
};

/** @param {Plan} p */
export function candidates(p, now = new Date()) {
  const out = [],
    add = m => out.push(m);
  const off = timeOff(p, now), // no pay this month: nothing to move, so what needs money waits for pay to be back
    left = leftOver(off?.plan ?? p).v,
    cash = usableCash(p) ?? 0,
    debts = toPay(p),
    heavy = debts.filter(isHeavy),
    ld = ladder(p),
    lives = retiredDraw(p)?.ok;
  const spare = left != null && left > 0 ? left : 0,
    goals = goalPlans(p, now),
    // One set of dates: the forecast knows about goals and freed payments, so a move and the timeline never differ.
    fc = spare || off ? forecast(p, now) : null,
    at = m => (m == null ? null : addMonths(now, Math.max(1, m)));

  const earning = ['job', 'gigs', 'self'].includes(p.a?.work),
    outgo = takeOut(p);
  /** @type {any} */
  const run = left != null && left <= 0 && !earning && outgo && !lives ? runway(p, cash, outgo, now) : null,
    // Cash carries a person between jobs to the next one: the gap is planned for, not one more thing to fix.
    bridged = run?.until && run.short === 0 && !run.open;
  if (run) add(run);
  if (off) add(timeOffMove(off, -left, cash, now));
  if (p.a?.work === 'between' && takeHome(p).v === 0)
    add({
      id: 'benefits',
      title: 'Apply for unemployment this week',
      why:
        'If your job ended, your state likely pays part of your old pay for several months. ' +
        'Payments usually count from the week you apply, so sooner is worth more.',
      date: addDays(now, 7),
    });
  else if (left != null && left <= 0 && !lives && !bridged && !off) {
    const x = up25(-left + 50);
    add({
      id: 'freeup',
      title: `Close the ${money(-left)} gap`,
      why: gapWhy(p, x, minimums(p).v), // the debt payments every screen names: a mortgage's is in Home
      date: addDays(now, 30),
    });
  }
  checkMoves(p, now).forEach(add);
  const tax = taxMove(p, now),
    names = namesMove(p, now);
  if (tax) add(tax);
  // Paused student loans have no payment to automate yet.
  const due = debts.reduce((s, d) => s + (p.a?.loans_paused === 'yes' && d.kind === 'student' ? 0 : minimumOf(d)), 0),
    home = debts.filter(d => d.kind === 'mortgage').reduce((s, d) => s + minimumOf(d), 0); // the part Home already has
  if (due > 0 && p.a?.autopay !== 'yes')
    add({
      id: 'autopay',
      title: 'Put every minimum on autopay',
      why: `${money(due)} a month${home ? `, ${money(home)} of it your mortgage` : ''}. A missed payment costs a fee and hurts your credit.`,
      date: addDays(now, 7),
    });
  const buf = hubBuffer(p);
  if (buf.v && buf.short > 0 && !ld.hold && !(left < 0))
    add({
      id: 'buffer',
      title: `Keep ${money(buf.v)} in ${labelOf(buf.hub)}`,
      why:
        `That's a month of the bills that come out of it, so nothing bounces. It has ` +
        `${money(buf.hub.bal ?? 0)} now.`,
      date: addDays(now, 14),
    });
  const hubName = withJob(p, 'accounts', 'hub') ? labelOf(withJob(p, 'accounts', 'hub')) : null;
  const fromTo = bucket => {
    const s = saveFor(p, bucket);
    // Never out of a hub that is short of its own buffer.
    return hubName && s && !(ld.buffer.gap > 0)
      ? ` Move it from ${hubName} to ${labelOf(s)}.`
      : s && !s.rough
        ? ` Keep it in ${labelOf(s)}.`
        : '';
  };
  const leGap = ld.littlee.gap;
  if ((leGap > 0 || leGap == null) && !ld.hold)
    add({
      id: 'littlee',
      // Cash not known yet: the step is named, with no claim about how much of it is already there.
      title:
        leGap == null
          ? 'Add what you have in cash, to see your starter emergency fund'
          : `Save ${money(leGap)} more for a starter emergency fund`,
      why:
        `${money(ld.littlee.need)} in savings comes first, before any extra goes to debt.` +
        (spare ? ` At ${money(spare)} a month.` : '') +
        fromTo('littlee'),
      date: at(fc?.littleAt),
    });
  const slow = slowCheck(p);
  if (slow && !slow.ok && spare)
    add({
      id: 'slow',
      title: `Keep ${money(-slow.v)} ready for a slow month`,
      why:
        `In a slow month about ${money(-slow.v)} more goes out than comes in. Park that much from a good month, ` +
        `so a slow one never goes on a card.`,
      date: addDays(now, 30),
    });
  if (p.a?.match === 'partly')
    add({
      id: 'match',
      title: 'Raise your 401(k) to the full match',
      why: 'Ask HR what percent gets the full match and set your paycheck to it. It is an instant return.',
      date: addDays(now, 14),
    });
  if (p.a?.match === 'unsure')
    add({
      id: 'match',
      title: 'Find out if your job matches your 401(k)',
      why: 'One email to HR or a look at your benefits site. If it does, this jumps to the top.',
      date: addDays(now, 14),
    });
  if (p.a?.health === 'none')
    add({
      id: 'health',
      title: 'Get health coverage',
      why: 'One hospital stay can undo every other move. Check the marketplace, Medicaid, or your job.',
      date: addDays(now, 30),
    });
  // A 0% promo: pay it off before the rate jumps, with only what is spare. Nothing spare: a heads-up instead.
  for (const d of debts.filter(x => x.promo && afterRate(x) >= RULES.heavyApr && promoLeft(x, now) > 0)) {
    const left = promoLeft(d, now),
      min = minimumOf(d),
      need = up25(d.bal / left),
      pay = Math.floor(min + spare),
      name = debtLabel(d),
      jump = pct(afterRate(d), 0),
      ends = `Its 0% ends in ${left} ${left === 1 ? 'month' : 'months'}`;
    const move = { id: `promo-${d.id}`, date: addMonths(now, left), pays: spare > 0 };
    if (need <= min) continue;
    if (pay >= need)
      add({
        ...move,
        title: `Pay ${money(need)} a month on the ${name}`,
        why: `${ends}. At ${money(need)} a month it's gone before the rate jumps to ${jump}.`,
      });
    else if (spare > 0)
      add({
        ...move,
        title: `Pay ${money(pay)} a month on the ${name}`,
        why:
          `That's its minimum plus what is spare. ${ends}. At ${money(pay)} a month, about ` +
          `${money(d.bal - pay * left)} is still owed when the rate jumps to ${jump}.`,
      });
    else
      add({
        ...move,
        title: `Heads-up: the ${name} goes to ${jump} in ${monthYear(move.date)}`,
        why:
          `About ${money(Math.max(0, d.bal - min * left))} will be on it then, at ${jump} after that. ` +
          (earning ? 'As soon as money is left over, this goes first.' : 'When income is back this goes first.'),
      });
  }
  if (debts.some(d => d.rough))
    add({
      id: 'rough-debts',
      title: 'List each debt instead of one rough total',
      why:
        'Each debt has its own rate, and the highest rate gets paid first. One total can only ' +
        'guess which that is. A few minutes, and every date gets sharper.',
      date: addDays(now, 7),
    });
  if (names) add(names);
  // Each goal with a cost and a year becomes a monthly amount, set aside on its own.
  for (const goal of goals) add(goalMove(goal, now));
  if (heavy.length && !heavy.some(d => d.rough)) {
    const plan = debtPlan(p, now);
    const first = [...heavy].sort((a, b) => rateOf(b) - rateOf(a))[0];
    const at = plan.debts.find(d => d.id === first.id)?.doneAt;
    const label = debtLabel(first),
      c2d = off ? null : cashToDebt(p, first.id, `${label} (${pct(rateOf(first), 0)})`);
    if (left != null && left <= 0 && !earning)
      add({
        id: 'heavy',
        title: `Keep the ${label} on its minimum for now`,
        why:
          `Your cash is for the gap until income is back. Once it is, every spare dollar goes here ` +
          `first: at ${pct(rateOf(first), 0)} it's your most expensive debt.`,
        date: null,
      });
    else
      add({
        id: 'heavy',
        pays: spare > 0 || !!off,
        // The one tap that says the left-over money is going to the debt (picture.js savingsRate reads it).
        did: spare > 0 ? 'I am paying extra' : undefined,
        title: (c2d?.title ?? `Pay off the ${label} (${pct(rateOf(first), 0)}) first`).replace(') (', ', '),
        why:
          (c2d?.why ?? '') +
          `Highest rate first. Put every spare dollar${spare ? ` (${money(spare)} a month)` : ''} ` +
          `on it, minimums on the rest.`,
        date: c2d?.clears ? addDays(now, 14) : at && (spare || off) ? addMonths(now, at) : null,
      });
  }
  const life = lifeMove(p, now),
    out1 = moveOutMove(p, now);
  if (life) add(life);
  if (out1) add(out1);
  if (p.a?.benef === 'no')
    add({
      id: 'benef',
      title: 'Name beneficiaries on your accounts',
      why: 'Five minutes on each account site. Without it, money can get stuck in court.',
      date: addDays(now, 14),
    });
  feeMoves(p, now).forEach(add);
  const ci = cashInterest(p),
    hysa = (p.accounts || []).find(x => x.kind === 'hysa' && !GONE_.includes(x.status));
  // Leave a month of what goes out (the hub floor when known) in checking; move the rest.
  const floor = buf.v ?? outgo ?? 0,
    short = buf.hub ? Math.max(0, floor - (buf.hub.bal ?? 0)) : floor,
    move = Math.floor((ci.low - short - (cashToDebt(p)?.v ?? 0)) / 100) * 100; // cash for the debt is not moved
  if (move >= 2000 && !(p.accounts || []).some(a => a.rough) && (!hysa || (hysa.apy ?? 0.035) > 0.01))
    add({
      id: 'hysa',
      title: hysa
        ? `Move ${money(move)} of savings into your high-yield account`
        : `Move ${money(move)} into a high-yield savings account`,
      why:
        `${money(ci.low)} sits in accounts paying under 1%. A high-yield account pays far more ` +
        `for the same safety. Keep ${money(floor)} in checking so nothing bounces.`,
      date: addDays(now, 14),
    });
  accountMoves(p, now).forEach(add);
  const be = bigE(p);
  // While cash is draining with no income, big e waits: the runway move comes first.
  if (be.v != null && ld.bige.gap > 0 && !(left != null && left <= 0 && !earning)) {
    add({
      id: 'bige',
      title: `Build your full emergency fund to ${money(be.v)}`,
      why:
        `Rule of 5: ${Math.round(be.monthsOf * 10) / 10} months of what goes out.` +
        `${/^ Keep/.test(fromTo('bige')) ? '' : ' Keep it in a high-yield savings account.'}${fromTo('bige')}` +
        // Eli's rule (Dec 25 2026): while the cushion fills, investing goes only as far as the match at work.
        (['getting', 'partly'].includes(p.a?.match)
          ? ' While it fills, put in just enough at work to get the full match, and no more.'
          : ''),
      date: at(fc?.bigAt),
      waits: heavy.length > 0,
    });
  }
  const ret = retirement(p, now);
  // The same dollar is never sent to two places: investing waits for the heavy debt and big e, and what goals take in
  // the month it starts comes off first.
  const waits = heavy.length > 0 || ld.bige.gap > 0,
    from = waits ? (fc?.bigAt ?? Infinity) : 0,
    aside = goals.reduce((s, g) => s + (g.runs.find(([a, b]) => from >= a && from < b)?.[2] ?? 0), 0),
    freed = waits ? heavy.reduce((s, d) => s + minimumOf(d), 0) : 0,
    free = !spare ? 0 : Math.max(0, spare + freed - aside),
    more = Math.min(waits ? Infinity : up25(ret.gap ?? 0), Math.floor(free / 25) * 25),
    part = more < up25(ret.gap ?? 0);
  const extra = waits ? null : spareMove(p, ret, free, now);
  if (extra) add(extra);
  if (ret.fi && !ret.onTrack && more > 0 && !['between', 'student', 'none', 'retired'].includes(p.a?.work))
    add({
      id: 'invest',
      title: waits ? `Then invest ${money(more)} a month` : `Invest ${money(more)} more a month`,
      why:
        (waits
          ? `Once ${heavy.length ? 'the high-interest debt is gone and ' : ''}your full emergency fund is saved, that much is ` +
            `free each month${aside ? `, after the ${money(aside)} a month your goals still take` : ''}. ` +
            (ret.planAge ? `It gets you to your FI number around age ${Math.round(ret.planAge)}. ` : '')
          : part
            ? `That is what is left over each month` +
              (ret.planAge ? `, and it gets you to your FI number around age ${Math.round(ret.planAge)}. ` : '. ') +
              `Getting there by ${ret.stop} would take ${money(up25(ret.gap))} more a month. `
            : `That gets you to your FI number (${money(ret.fiStop)}) by ${ret.stop ?? RULES.retireAge}. `) +
        (soloWork(p)
          ? 'Working for yourself, your account from work is a solo 401(k) or a SEP IRA: a solo 401(k) takes up to ' +
            `${money(REF.limits.k401.base)} a year from you, plus more from your business. A Roth IRA works beside either.`
          : p.a?.match === 'getting'
            ? 'A Roth IRA is the usual next account.'
            : 'Start with a Roth IRA.'),
      date: waits ? at(fc?.bigAt) : addDays(now, 30),
      waits,
    });
  [hsaMove(p, waits, now)].filter(Boolean).forEach(add);
  paperMoves(p, now).forEach(add);
  // What waits its turn goes after everything that can start now. A date that reads a blank line waits (waits.js).
  const later = m => ({ ...m, waits: true, date: m.date && m.date < off.when ? off.when : m.date }),
    all = off ? out.map(m => (NEEDS_PAY.includes(m.id) ? later(m) : m)) : out;
  return undated(p, [...all.filter(m => !m.waits), ...all.filter(m => m.waits)]);
}

// After "I did this", the number that should change, so the plan stays true.
/** @param {Plan} p */
export function numberFor(p, id) {
  const heavy = toPay(p)
    .filter(isHeavy)
    .sort((a, b) => rateOf(b) - rateOf(a))[0];
  return (
    {
      'rough-debts': 'debts',
      buffer: 'accounts',
      littlee: 'accounts',
      bige: 'accounts',
      invest: 'retire_monthly',
      match: 'match',
      freeup: 'spend_fun',
      runway: 'spend_fun',
      heavy: heavy && 'debts',
    }[id] ?? null
  );
}

// Set aside: "I did this" and "Not for me" for good, "Not now" for a few weeks from the tap (the log has the day).
/** @param {Plan} p */
export function setAside(p, id, now = new Date()) {
  const how = p.done?.[id];
  if (how !== 'later') return !!how;
  const at = [...(p.log ?? [])].reverse().find(l => l.move === id && l.how === 'later')?.at;
  return !at || now.getTime() - new Date(at).getTime() < RULES.notNowDays * 864e5;
}
// When every move is done: the one that keeps the plan true.
export const payday = now => ({
  id: 'payday',
  title: 'Check in each payday',
  why: 'Each payday, log what you moved and watch the dates come closer.',
  date: addDays(now, 14),
});

/** @param {Plan} p */
export function nextMoves(p, now = new Date(), n = 3) {
  const open = candidates(p, now)
    .filter(m => !setAside(p, m.id, now))
    .slice(0, n);
  return open.length ? open : [payday(now)];
}
