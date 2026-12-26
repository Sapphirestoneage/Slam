// SPDX-License-Identifier: AGPL-3.0-only
// What to gather: the papers that turn the plan's guesses into exact numbers. The list is made from the plan itself
// (each card, loan and account on it gets its own line), so nobody is asked for a paper they do not have.
// Each item: { id, what, why, find, to, done, na, auto }.
//   what  the paper, in the words on it         why   what it is needed for (which numbers it makes exact)
//   find  where to get it                       to    the screen that takes it in
//   auto  true when the plan already holds what the paper gives: the line ticks itself, nobody has to
//   done  auto, or the person tapped "I have it"        na  the person tapped "Not for me"
import { ACCOUNT_KINDS, DEBT_KINDS, GONE } from '../core/rules.js?v=b047a86d';
import { rateAssumed, couple } from '../core/picture.js?v=b047a86d';
import { itemName } from '../../flow.js?v=b047a86d';
import { money } from '../core/fmt.js?v=b047a86d';

/** @typedef {import('../../types.js').Plan} Plan */

const MONTHS_WANTED = 3;
const LOAN_WHY = {
  mortgage: 'Balance, rate and payment, and how much of the payment is property tax and insurance.',
  student: 'Balance, rate and payment, and whether the loan is federal or private (the rules differ).',
  car: 'Balance, rate, payment and the month it ends.',
};
// A line's name. Two cards with no nickname would read the same, so the balance tells them apart.
const called = (x, kinds) =>
  itemName(x, kinds) + (!x.name && !x.inst && typeof x.bal === 'number' ? ` (${money(x.bal)})` : '');
const told = v => v !== undefined && v !== null;
const works = (p, kinds, pre = '') => [].concat(p.a?.[`${pre}work`] ?? []).some(w => kinds.includes(w));

/** @param {Plan} p */
export function gather(p) {
  const a = p.a ?? {},
    live = list => (list ?? []).filter(x => !GONE.includes(x.status) && !x.biz),
    months = Object.keys(p.months ?? {}).length,
    items = [];
  const add = (id, what, why, find, to, auto) => items.push({ id, what, why, find, to, auto: !!auto });

  add(
    'bank',
    `Bank statements, the last ${MONTHS_WANTED} months`,
    'Shows what really comes in and goes out, so your spending stops being a guess.' +
      (months && months < MONTHS_WANTED ? ` ${months} of ${MONTHS_WANTED} months are in.` : ''),
    'Your bank\u2019s site or app: Statements, or Download activity. A CSV file reads best. A PDF works too.',
    'actual',
    months >= MONTHS_WANTED
  );
  for (const d of live(p.debts)) {
    const name = called(d, DEBT_KINDS),
      card = d.kind === 'card',
      full = typeof d.bal === 'number' && !d.rough && (d.pif || (!rateAssumed(d) && typeof d.min === 'number'));
    add(
      `debt:${d.id}`,
      `${card ? 'Card' : d.kind === 'mortgage' ? 'Mortgage' : 'Loan'} statement: ${name}`,
      card
        ? 'Balance, interest rate (APR), minimum payment, and the month any 0% rate ends.'
        : (LOAN_WHY[d.kind] ?? 'Balance, interest rate and monthly payment.'),
      card
        ? 'Page 1 of the statement. The rate is in the interest charges box near the end.'
        : 'The latest statement, or the lender\u2019s site under Loan details.',
      `q/debts?from=gather&open=${d.id}`,
      full
    );
  }
  for (const x of live(p.accounts).filter(x => ['retire', 'invest'].includes(ACCOUNT_KINDS[x.kind]?.bucket)))
    add(
      `acct:${x.id}`,
      `Account statement: ${called(x, ACCOUNT_KINDS)}`,
      'The balance today, and what it is invested in.',
      'The provider\u2019s site (Fidelity, Vanguard, Schwab and the like): the home page shows both.',
      `q/accounts?from=gather&open=${x.id}`,
      // A balance marked Guess is not the statement yet.
      typeof x.bal === 'number' && !x.rough && x.st?.bal !== 'guess'
    );
  const stub = (pre, whose) =>
    add(
      `${pre}stub`,
      `${whose} latest pay stub`,
      'Take-home pay, pay before tax, what goes to the 401(k), and the health premium.',
      'The payroll site (ADP, Gusto, Workday, Paychex), under Pay or Documents.',
      `q/${pre}pay_amt?from=gather`,
      told(a[`${pre}pay_amt`]) && p.st?.[`${pre}pay_amt`] === 'exact'
    );
  if (works(p, ['job'])) stub('', 'Your');
  if (couple(p) && works(p, ['job'], 'p_')) stub('p_', 'Your partner\u2019s');
  if (works(p, ['job']))
    add(
      'match',
      'Your 401(k) match, from your benefits page',
      'Free money from your job. The plan puts it ahead of almost everything else.',
      'Your benefits site or HR handbook: look for "employer match".',
      'q/match?from=gather',
      told(a.match) && a.match !== 'unsure' && (a.match === 'none' || told(a.match_amt))
    );
  if (works(p, ['gigs', 'self']))
    add(
      'selfpay',
      'Your last 3 months of income (invoices or deposits)',
      'Uneven income needs a floor month, and money set aside for taxes.',
      'Your invoices, your payment app (Venmo, PayPal, Stripe), or the deposits on your bank statement.',
      'q/tax_aside?from=gather',
      told(a.tax_aside) && a.tax_aside !== 'unsure'
    );
  if (a.health !== 'none')
    add(
      'health',
      'Your health plan summary',
      'Your deductible sets the size of your first cushion.',
      'Your insurance card, or the plan\u2019s site: look for "deductible".',
      'q/deductible?from=gather',
      told(a.deductible)
    );
  add(
    'tax',
    'Last year\u2019s tax return (Form 1040)',
    'Your real tax rate and how you file, for the tax and retirement account moves.',
    'Your tax software or preparer. Pages 1 and 2 are enough.',
    'in',
    false
  );
  if (live(p.debts).length || a.behind === 'yes' || a.behind === 'idk')
    add(
      'credit',
      'Your credit report',
      'Lists every debt in your name, so none is missed.',
      'annualcreditreport.com. It is free.',
      'q/debts?from=gather',
      false
    );
  const said = p.gather ?? {},
    all = items.map(i => ({ ...i, done: i.auto || said[i.id] === 'have', na: !i.auto && said[i.id] === 'na' })),
    counted = all.filter(i => !i.na);
  return { items: all, of: counted.length, got: counted.filter(i => i.done).length };
}

// The open items as a message to send someone before a call: what to bring, why, and where to find it.
/** @param {Plan} p */
export function gatherText(p) {
  const open = gather(p).items.filter(i => !i.done && !i.na);
  if (!open.length) return 'Nothing to gather: everything the plan needs is in.';
  return [
    'Before our call, please have these ready:',
    ...open.map((i, n) => `${n + 1}. ${i.what}. ${i.why} Where: ${i.find}`),
  ].join('\n');
}
