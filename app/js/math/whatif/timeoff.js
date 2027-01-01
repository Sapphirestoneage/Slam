// SPDX-License-Identifier: AGPL-3.0-only
// Time off from work, saved in the plan or tried out: which pay stops, what a month of it costs, what it does to the months
// ahead (sims.js EFFECTS) and its simulator. What the plan looks like in such a month is forecast.js timeOff. Pure.
import { usableCash, bucket, takeHome, spending, minimums, couple, payOf } from '../core/picture.js?v=3f1b98be';
import { sources, monthly } from '../core/income.js?v=3f1b98be';
import { retirement } from '../retire/retire.js?v=3f1b98be';
import { drawTax } from '../core/debt.js?v=3f1b98be';
import { putsIn } from '../plan/forecast.js?v=3f1b98be';
import { once, shift, most } from './sims.js?v=3f1b98be'; // each uses the other only inside a function
import { simWaits } from '../core/waits.js?v=3f1b98be';
import { money } from '../core/fmt.js?v=3f1b98be';
/** @typedef {import('../../types.js').Plan} Plan */

// It stops pay for work: a job, gigs, a side business, work-study, an assistantship, and unemployment, which asks that you
// can start work. The rest goes on: money from family, a scholarship or a stipend, Social Security or a pension, benefits,
// and the pay of anyone else on the plan.
const FOR_WORK = ['job', 'gig', 'biz', 'unemp', 'workstudy', 'assist'];
export const forWork = s =>
  ['me', 'partner', 'both'].includes(s.who ?? 'me') && FOR_WORK.includes(s.kind === 'school' ? s.sub : s.kind);
// Pay for work a month: yours ('me'), your partner's, or all of it ('both').
const workPay = (p, who) => {
  const all = { me: payOf(p, ''), partner: payOf(p, 'p_') }[who] ?? takeHome(p),
    rest = sources(p).filter(s => !forWork(s) && (who === 'both' || (s.who === 'partner') === (who === 'partner')));
  return Math.max(0, (all.v ?? 0) - rest.reduce((t, s) => t + (monthly(s) ?? 0), 0));
};
const twoPays = p => couple(p) && workPay(p, 'me') > 0 && workPay(p, 'partner') > 0;
// Whose pay stops is asked where two are paid for their work (x.who: 'me' or 'partner'; no answer is both).
export const breakWho = p =>
  twoPays(p) ? Object.entries({ me: 'Mine', partner: 'My partner\u2019s', both: 'Both' }) : [];
const whose = (p, x) => (twoPays(p) && ['me', 'partner'].includes(x.who) ? x.who : 'both');

// A month of it: the pay that stops, what still comes in (from: in words), and what it costs, which is what goes out past
// that money.
/** @param {Plan} p */
export function breakMonth(p, x) {
  const who = whose(p, x),
    pay = workPay(p, who),
    stays = (takeHome(p).v ?? 0) - pay,
    theirs = who === 'both' ? 0 : workPay(p, who === 'me' ? 'partner' : 'me');
  return {
    ...{ who, pay, stays, out: Math.max(0, (spending(p).v ?? 0) + (minimums(p).v ?? 0) - stays) },
    from: [theirs > 0 && 'the other pay', stays - theirs > 0.5 && 'other money'].filter(Boolean).join(' and '),
  };
}

// What it changes in the months ahead, as sims.js EFFECTS. With no pay for work it stops nothing.
/** @param {Plan} p */
export function timeOffChange(p, x) {
  const { who, pay } = breakMonth(p, x);
  return pay
    ? [
        { months: x.months, income: -pay, pause: who },
        { after: x.months, months: null, income: x.back * pay },
      ]
    : [];
}

// The simulator. With two pays the other one keeps coming in, so the time off costs only what that does not cover.
/** @param {Plan} p */
export function timeOffSim(p, x) {
  const waits = simWaits(p, 'break'); // an amount on the lists is missing
  if (waits) return waits;
  const { who, pay, stays, out } = breakMonth(p, x);
  if (!pay && takeHome(p).v != null)
    return {
      line: 'No pay from work is coming in, so time off has none to stop.',
      ...{ rows: [], go: 'Add pay from work', to: 'q/sources?from=plan' },
      how: 'Time off stops a job, gigs and a side business. Family help, school money, a pension and benefits go on.',
    };
  const skip = (retirement(p).monthly ?? 0) - putsIn(p, [who]), // the other one's saving goes on
    make = m => shift(once(m * out + m * skip, structuredClone(p)), x.back * pay, 0),
    cost = x.months * out,
    cash = usableCash(p) ?? 0,
    short = cost - cash,
    invested = (bucket(p, 'retire') ?? 0) + (bucket(p, 'invest') ?? 0),
    max = most(p, [1, 2, 3, 6, 9, 12, 18, 24, 36], make);
  return {
    q: make(x.months),
    rows: [
      ['Cost of the time off', money(cost)],
      [
        'Where it comes from',
        short <= 0
          ? 'your cash covers it'
          : short <= invested
            ? `${money(cash)} from cash, ${money(short)} from investments`
            : `${money(cash)} from cash${invested ? `, ${money(invested)} from investments` : ''}, ` +
              `${money(short - invested)} still to find`,
      ],
      max ? ['Most time off that still gets you there', `${max} months`] : null,
    ].filter(Boolean),
    line:
      `${x.months} months off costs ${money(cost)}, plus the saving you skip while away.` +
      (short > 0 && invested > 0 ? drawTax(p) : ''),
    how:
      `${money(out)} a month of spending and minimums` +
      (stays > 0 ? `, after the ${money(stays)} a month that still comes in` : '') +
      `, times ${x.months} months, with ` +
      `${who !== 'both' ? 'that one pay stopped' : stays > 0 ? 'pay from work stopped' : 'no pay'}. ` +
      'Retirement saving pauses for those months.',
  };
}
