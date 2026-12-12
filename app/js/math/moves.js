// SPDX-License-Identifier: AGPL-3.0-only
// Your next 3 moves, each with a date. Candidates follow the path order; protection gaps slot in where an advisor
// would put them. A move the player marked done or "doesn't apply" (p.done[id]) is left out.
import { RULES, DEBT_KINDS, GONE as GONE_ } from './rules.js?v=7b4edf3f';
import {
  goalPlans,
  littleE,
  MONTHS_TO_JOB,
  val,
  usableCash,
  cashInterest,
  takeHome,
  leftOver,
  realDebts,
  isHeavy,
  bigE,
  minimumOf,
  rateOf,
  afterRate,
  promoLeft,
} from './picture.js?v=7b4edf3f';
import { retirement } from './retire.js?v=7b4edf3f';
import { hubBuffer, saveFor, labelOf, withJob } from './flow.js?v=7b4edf3f';
import { payoff } from './debt.js?v=7b4edf3f';
import { money, pct, addMonths, addDays } from './fmt.js?v=7b4edf3f';
import { checkMoves } from './checks.js?v=7b4edf3f';
/** @typedef {import('../types.js').Plan} Plan */

const up25 = n => Math.ceil(n / 25) * 25;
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
  const left = leftOver(p).v,
    cash = usableCash(p) ?? 0,
    debts = realDebts(p),
    heavy = debts.filter(isHeavy);
  const spare = left != null && left > 0 ? left : 0;
  const by = (gap, monthly) => (monthly > 0 ? addMonths(now, Math.max(1, Math.ceil(gap / monthly))) : null);

  const earning = ['job', 'gigs', 'self'].includes(p.a?.work),
    outgo = takeOut(p);
  if (left != null && left <= 0 && !earning && outgo) add(runway(p, cash, outgo, now));
  if (p.a?.work === 'between' && val(p, 'between_in') === 0)
    add({
      id: 'benefits',
      title: 'Apply for unemployment this week',
      why:
        'If your job ended, your state likely pays part of your old pay for several months. ' +
        'Payments usually count from the week you apply, so sooner is worth more.',
      date: addDays(now, 7),
    });
  else if (left != null && left <= 0) {
    const x = up25(-left + 50);
    add({
      id: 'freeup',
      title: `Free up ${money(x)} a month`,
      why:
        `Right now ${money(-left)} more goes out than comes in. Look at Fun and Bills first: ` +
        `they are the easiest to move.`,
      date: addDays(now, 30),
    });
  }
  checkMoves(p, now).forEach(add);
  if (debts.some(d => minimumOf(d) > 0) && p.a?.autopay !== 'yes')
    add({
      id: 'autopay',
      title: 'Put every minimum on autopay',
      why:
        `${money(debts.reduce((s, d) => s + minimumOf(d), 0))} a month. A missed payment costs a ` +
        `fee and hurts your credit.`,
      date: addDays(now, 7),
    });
  const buf = hubBuffer(p);
  if (buf.v && buf.short > 0)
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
    return hubName && s ? ` Move it from ${hubName} to ${labelOf(s)}.` : s ? ` Keep it in ${labelOf(s)}.` : '';
  };
  const le = littleE(p),
    leGap = le - cash;
  if (leGap > 0)
    add({
      id: 'littlee',
      title: `Save ${money(leGap)} more for little e`,
      why:
        `Get to ${money(le)} in savings so a small surprise never goes on a card.` +
        (spare ? ` At ${money(spare)} a month.` : '') +
        fromTo('littlee'),
      date: by(leGap, spare),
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
  for (const d of debts.filter(x => x.promo && afterRate(x) >= RULES.heavyApr && promoLeft(x, now) > 0)) {
    const left = promoLeft(d, now),
      need = up25(d.bal / left);
    if (need <= minimumOf(d)) continue;
    const name =
      d.name || [d.inst, (DEBT_KINDS[d.kind] ?? DEBT_KINDS.other).name.toLowerCase()].filter(Boolean).join(' ');
    add({
      id: `promo-${d.id}`,
      title: `Pay ${money(need)} a month on the ${name}`,
      why:
        `Its 0% ends in ${left} ${left === 1 ? 'month' : 'months'}. At ${money(need)} a month ` +
        `it's gone before the rate jumps to ${pct(afterRate(d), 0)}.`,
      date: addMonths(now, left),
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
  // Each goal with a cost and a year becomes a monthly amount, set aside on its own.
  for (const goal of goalPlans(p, now))
    add({
      id: goal.id,
      title: `Set aside ${money(goal.monthly)} a month for ${goal.name}`,
      why:
        `${money(goal.cost)} by ${goal.by}: that's ${goal.months} months. ` +
        (goal.fits
          ? 'It fits in what is left over. '
          : `With your goals together it's more than the ${money(Math.max(0, left ?? 0))} left over now, ` +
            `so a date or a cost may need to move. `) +
        `Keep it in its own savings account so it doesn't get spent.`,
      date: addDays(now, 14),
    });
  if (heavy.length && !heavy.some(d => d.rough)) {
    const plan = debtPlan(p, now);
    const first = [...heavy].sort((a, b) => rateOf(b) - rateOf(a))[0];
    const at = plan.debts.find(d => d.id === first.id)?.doneAt;
    const label =
      first.name ||
      [first.inst, (DEBT_KINDS[first.kind] ?? DEBT_KINDS.other).name.toLowerCase()].filter(Boolean).join(' ');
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
        title: `Pay off the ${label} (${pct(rateOf(first), 0)}) first`,
        why:
          `Highest rate first. Put every spare dollar${spare ? ` (${money(spare)} a month)` : ''} ` +
          `on it, minimums on the rest.`,
        date: at && spare ? addMonths(now, at) : null,
      });
  }
  if ((p.a?.dependents || []).some(x => x !== 'none' && x !== 'pet') && p.a?.life !== 'yes')
    add({
      id: 'life',
      title: 'Get term life insurance',
      why: 'Someone counts on your income. Term life is usually cheap when you are young and healthy.',
      date: addDays(now, 30),
    });
  if (p.a?.benef === 'no')
    add({
      id: 'benef',
      title: 'Name beneficiaries on your accounts',
      why: 'Five minutes on each account site. Without it, money can get stuck in court.',
      date: addDays(now, 14),
    });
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
  const ci = cashInterest(p),
    hysa = (p.accounts || []).find(x => x.kind === 'hysa' && !GONE_.includes(x.status));
  // Leave a month of what goes out (the hub floor when known) in checking; move the rest.
  const floor = buf.v ?? outgo ?? 0,
    move = Math.floor((ci.low - floor) / 100) * 100;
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
  for (const x of (p.accounts || []).filter(a => !GONE_.includes(a.status))) {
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
  const be = bigE(p);
  // While cash is draining with no income, big e waits: the runway move comes first.
  if (be.v != null && cash < be.v && !(left != null && left <= 0 && !earning)) {
    const after = heavy.length ? null : by(be.v - Math.max(cash, littleE(p)), spare);
    add({
      id: 'bige',
      title: `Build your cushion to ${money(be.v)}`,
      why:
        `Rule of 5: ${Math.round(be.monthsOf * 10) / 10} months of what goes out. Keep it in a ` +
        `high-yield savings account.${fromTo('bige')}`,
      date: after,
    });
  }
  const ret = retirement(p);
  if (ret.fi && !ret.onTrack && ret.gap > 0 && !['between', 'student', 'none'].includes(p.a?.work))
    add({
      id: 'invest',
      title: `Invest ${money(up25(ret.gap))} more a month`,
      why:
        `That gets you to your FI number (${money(ret.fi)}) by ${ret.stop ?? RULES.retireAge}. ` +
        (p.a?.match === 'getting' ? 'A Roth IRA is the usual next account.' : 'Start with a Roth IRA.'),
      date: addDays(now, 30),
    });
  return out;
}

// The one debt plan every screen shows: spare money fills little e first, then goes to heavy debt, highest rate first.
// Not earning: how long cash lasts. Between jobs with an expected start, it measures the gap to that job.
/** @param {Plan} p */
export function runway(p, cash, outgo, now = new Date()) {
  // What drains the cash each month: everything going out minus anything still coming in.
  const drain = Math.max(1, outgo - (takeHome(p).v ?? 0));
  const r1 = x => Math.floor(x * 10) / 10,
    last = cash / drain,
    trimmed = cash / Math.max(1, drain - 200),
    weeks = Math.round((trimmed - last) * 4.3);
  const until = p.a?.work === 'between' ? MONTHS_TO_JOB[p.a?.next_when] : null,
    next = val(p, 'next_pay');
  const afterLine =
    next != null
      ? next - outgo >= 0
        ? ` Once it starts, about ${money(next - outgo)} a month is left over.`
        : ` Even once it starts, ${money(outgo - next)} more goes out than comes in, so the plan trims spending too.`
      : '';
  if (until) {
    const short = up25(Math.max(0, (until - last) * drain));
    const gap = { last: r1(last), until, short };
    return short > 0
      ? {
          ...gap,
          id: 'runway',
          title: `Find ${money(short)} to bridge to the next job`,
          why:
            `Your cash lasts about ${r1(last)} months and you expect the job in about ${until} ` +
            `${until === 1 ? 'month' : 'months'}. Trimming ${money(200)} a month adds about ${weeks} ` +
            `${weeks === 1 ? 'week' : 'weeks'}; unemployment, a short gig, or family help can cover ` +
            `the rest.${afterLine}`,
          date: addDays(now, 7),
        }
      : {
          ...gap,
          id: 'runway',
          title: `Your cash covers the gap: about ${r1(last)} months`,
          why:
            `You expect the next job in about ${until} ${until === 1 ? 'month' : 'months'}, and your ` +
            `cash lasts about ${r1(last)}. Keep spending where it is and the gap is covered.${afterLine}`,
          date: addDays(now, 7),
        };
  }
  return {
    last: r1(last),
    id: 'runway',
    title: `Stretch your cash: about ${r1(last)} months now`,
    why:
      `At today's spending your cash lasts about ${r1(last)} months. Trimming ${money(200)} a ` +
      `month from Fun and Bills adds about ${weeks} ${weeks === 1 ? 'week' : 'weeks'}. If you ` +
      `haven't, check unemployment benefits too.${afterLine}`,
    date: addDays(now, 7),
  };
}

/** @param {Plan} p */
export function debtPlan(p, now = new Date()) {
  const left = leftOver(p).v,
    spare = left != null && left > 0 ? left : 0,
    gap = littleE(p) - (usableCash(p) ?? 0);
  return payoff(
    realDebts(p).map(d => ({ ...d, promoMonths: promoLeft(d, now) })),
    { extra: spare, delay: gap > 0 && spare ? Math.ceil(gap / spare) : 0, heavyOnly: isHeavy }
  );
}

// After "I did this", the number that should change, so the plan stays true.
/** @param {Plan} p */
export function numberFor(p, id) {
  const heavy = realDebts(p)
    .filter(isHeavy)
    .sort((a, b) => rateOf(b) - rateOf(a))[0];
  return (
    {
      'rough-debts': 'debts',
      buffer: 'accounts',
      littlee: 'accounts',
      bige: 'accounts',
      invest: 'retire_monthly',
      freeup: 'spend_fun',
      runway: 'spend_fun',
      heavy: heavy && 'debts',
    }[id] ?? null
  );
}

/** @param {Plan} p */
export function nextMoves(p, now = new Date(), n = 3) {
  const open = candidates(p, now)
    .filter(m => !p.done?.[m.id])
    .slice(0, n);
  return open.length
    ? open
    : [
        {
          id: 'payday',
          title: 'Check in each payday',
          why: 'Every move so far is done. Each payday, log what you moved and watch the dates come closer.',
          date: addDays(now, 14),
        },
      ];
}
