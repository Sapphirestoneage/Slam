// SPDX-License-Identifier: AGPL-3.0-only
// What to gather: the papers that turn the plan's guesses into exact numbers. The list is made from the plan itself
// (each card, loan and account on it gets its own line), so nobody is asked for a paper they do not have.
// Road 2 ("from your papers"): there is one line for EVERY account and debt, checking and savings too, named by bank
// and kind. A line says what is still open on it (needs), how it stands (status), which kind of statement fills it
// (doc, for the import buttons of the screen), and what it is worth: how far the plan can move while it is a guess
// (ranked: the same ranking as "which guesses to make exact first", math/sharpen.js).
// Each item: { id, what, why, find, to, done, na, auto } and, on a line, { line, list, doc, needs, status }.
//   what  the paper, in the words on it         why   what it is needed for (which numbers it makes exact)
//   find  where to get it                       to    the screen that takes it in
//   auto  true when the plan already holds what the paper gives: the line ticks itself, nobody has to
//   done  auto, or the person tapped "I have it"        na  the person tapped "Not for me"
import { ACCOUNT_KINDS, DEBT_KINDS, GONE } from './rules.js?v=24316785';
import { couple, SPEND_KEYS } from './picture.js?v=24316785';
import { itemName } from '../flow.js?v=24316785';
import { money } from './fmt.js?v=24316785';
import { INST_BY_KIND } from '../lists.js?v=24316785';
import { GROUPS, cardOf } from './doclist.js?v=24316785';
import { rankGuesses } from './sharpen.js?v=24316785';
import { TOTAL } from './guess.js?v=24316785';

/** @typedef {import('../types.js').Plan} Plan */

const NO_RATE = ['medical', 'bnpl', 'family']; // kinds of debt that charge no interest
// What a line still needs, ranked. now: only the balance (the plan can't guess it). later: everything with a fair
// stand-in (a blank rate uses the typical one, a blank minimum is estimated) plus bank and fee. Paid off or closed:
// nothing. A $0 balance needs no rate or minimum at all.
export function missing(x, isDebt) {
  const out = { now: [], later: [] };
  if (GONE.includes(x.status)) return out;
  if (typeof x.bal !== 'number') out.now.push('balance');
  const carries = isDebt && !x.pif && !NO_RATE.includes(x.kind) && (x.bal ?? 1) > 0;
  if (carries && (x.promo ? !x.promoEnd : typeof x.rate !== 'number')) out.later.push(x.promo ? 'promo end' : 'rate');
  if (INST_BY_KIND[x.kind]?.length && !x.inst) out.later.push('bank');
  if (isDebt && carries && !x.promo && typeof x.min !== 'number' && !(DEBT_KINDS[x.kind] ?? {}).inSpending)
    out.later.push('minimum');
  if (x.kind === 'hysa' && typeof x.apy !== 'number') out.later.push('interest rate');
  if (x.apyPromo && !x.apyEnd) out.later.push('promo end');
  if (x.bonus && !x.bonusBy) out.later.push('bonus deadline');
  if (x.kind === 'card' && typeof x.fee !== 'number') out.later.push('annual fee (assumed $0)');
  // Charge cards have no preset limit
  if (x.kind === 'card' && !x.pif && typeof x.limit !== 'number') out.later.push('credit limit');
  return out;
}

const MONTHS_WANTED = 3;
// The three words a line can say about itself.
export const STATUS = { no: 'Not yet', check: 'In, check it', yes: 'Confirmed' };
// Which kind of statement fills a line (math/doclist.js), so its import buttons open with the line already picked.
const docOf = x => Object.keys(GROUPS).find(g => GROUPS[g].includes(x.kind)) ?? null;
// What is still open on a line, in the words of a statement. The bank is a tap, and no statement prints the fee.
const needsOf = (x, isDebt) =>
  [...missing(x, isDebt).now, ...missing(x, isDebt).later].filter(n => !/^(bank|annual fee|bonus)/.test(n));
const statusOf = (x, isDebt) =>
  typeof x.bal !== 'number'
    ? STATUS.no
    : !needsOf(x, isDebt).length && x.st?.bal === 'exact'
      ? STATUS.yes
      : STATUS.check;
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
  // One line of a list. It ticks itself once every number a statement gives is in and the balance is confirmed.
  const line = (list, x, what, why, find) => {
    const isDebt = list === 'debts',
      status = statusOf(x, isDebt);
    add(
      `${isDebt ? 'debt' : 'acct'}:${x.id}`,
      what,
      why,
      find,
      `q/${list}?from=gather&open=${x.id}`,
      status === STATUS.yes
    );
    Object.assign(items.at(-1), { line: x.id, list, doc: docOf(x), needs: needsOf(x, isDebt), status });
  };

  add(
    'bank',
    `Bank statements, the last ${MONTHS_WANTED} months`,
    'Shows what really comes in and goes out, so your spending stops being a guess.' +
      (months && months < MONTHS_WANTED ? ` ${months} of ${MONTHS_WANTED} months are in.` : ''),
    'Your bank\u2019s site or app: Statements, or Download activity. A CSV file reads best. A PDF works too.',
    'actual',
    months >= MONTHS_WANTED
  );
  for (const d of live(p.debts).filter(x => !x.rough)) {
    const card = d.kind === 'card';
    line(
      'debts',
      d,
      `${card ? 'Card' : d.kind === 'mortgage' ? 'Mortgage' : 'Loan'} statement: ${called(d, DEBT_KINDS)}`,
      card
        ? 'Balance, interest rate (APR), minimum payment, and the month any 0% rate ends.'
        : (LOAN_WHY[d.kind] ?? 'Balance, interest rate and monthly payment.'),
      card
        ? 'Page 1 of the statement. The rate is in the interest charges box near the end.'
        : 'The latest statement, or the lender\u2019s site under Loan details.'
    );
  }
  for (const x of live(p.accounts).filter(x => !x.rough)) {
    const grows = ['retire', 'invest'].includes(ACCOUNT_KINDS[x.kind]?.bucket);
    line(
      'accounts',
      x,
      `Account statement: ${called(x, ACCOUNT_KINDS)}`,
      grows ? 'The balance today, and what it is invested in.' : 'The balance today.',
      grows
        ? 'The provider\u2019s site (Fidelity, Vanguard, Schwab and the like): the home page shows both.'
        : 'Your bank\u2019s site or app: the balance is on the first screen after you sign in.'
    );
  }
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
      'Your deductible sets the size of your starter emergency fund.',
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
      'docs?how=credit',
      false
    );
  const said = p.gather ?? {},
    all = items.map(i => ({ ...i, done: i.auto || said[i.id] === 'have', na: !i.auto && said[i.id] === 'na' })),
    counted = all.filter(i => !i.na);
  return { items: all, of: counted.length, got: counted.filter(i => i.done).length };
}

// One line of the lists as Bring your documents takes it: the card that reads its statement, the kind of statement,
// the line's id and its name. null for an id that is on no list, or a kind no statement card reads.
/** @param {Plan} p */
export function lineDoc(p, id) {
  for (const [list, kinds] of /** @type {const} */ ([
    ['debts', DEBT_KINDS],
    ['accounts', ACCOUNT_KINDS],
  ])) {
    const x = (p[list] ?? []).find(y => y.id === id),
      kind = x && docOf(x);
    if (kind) return { card: cardOf(kind).id, kind, line: x.id, name: itemName(x, kinds) };
  }
  return null;
}

// The list with each item's worth, most first. worth: one sentence on how far the plan can move while this is a
// guess. score: the number behind it. A line with no balance that no rough total stands in for is not counted at
// all, so it comes first; then pay or spending when none of it was told. barely: how many open items sit below the
// line "Below here the plan barely moves".
const BLOCKS = 1000;
// The answers a paper makes exact, for the papers that are not one line of a list.
export const READS = {
  stub: ['pay_amt', 'in_total'],
  p_stub: ['p_pay_amt', 'in_total'],
  selfpay: ['pay_amt', 'in_total'],
  bank: ['spend_total', ...SPEND_KEYS, 'yearly'],
};
// A balance that is in but not confirmed counts as the guess it still is, for the sentence and for the dollar tag.
/** @param {Plan} p */
export function unconfirmed(p) {
  const q = structuredClone(p);
  for (const x of [...(q.debts ?? []), ...(q.accounts ?? [])])
    if (typeof x.bal === 'number' && x.st?.bal !== 'exact') x.st = { ...x.st, bal: 'guess' };
  return q;
}
/** @param {Plan} p */
export function gatherRanked(p, now = new Date()) {
  const g = gather(p),
    ranks = rankGuesses(unconfirmed(p), now),
    top = pick => ranks.filter(pick).sort((a, b) => b.score - a.score)[0],
    quiet = { score: 0, worth: 'It barely moves your plan. A guess is fine here.' },
    said = r => (r && r.why !== quiet.worth ? { score: r.score, worth: r.why } : quiet); // too small to say: quiet
  const worthOf = i => {
    // Getting the whole match can be the first thing on the road (path.js), so its page is never "barely moves".
    if (i.id === 'match') return { score: 50, worth: 'It says how much to put in at work to get all of it.' };
    if (!i.line) {
      const keys = READS[i.id];
      return keys && !keys.some(k => told(p.a?.[k]))
        ? { score: BLOCKS - 1, worth: 'Not counted yet: what is left each month waits for it.' }
        : said(top(r => keys?.includes(r.key)));
    }
    // The rough total of what you have is cash alone: it stands in for no retirement or investing account.
    const x = p[i.list].find(y => y.id === i.line),
      under = i.list === 'debts' || ACCOUNT_KINDS[x.kind]?.bucket === 'cash',
      rest = under ? top(r => r.item?.rough && r.path[0] === i.list) : null;
    if (typeof x.bal === 'number') return said(top(r => r.item?.id === x.id));
    // No balance yet: the rough total stands in for it, so the line is worth what the total's guess is worth.
    if (under && typeof p.a?.[TOTAL[i.list]] === 'number' && !rest)
      return { ...quiet, worth: `Part of your rough total. ${quiet.worth}` };
    return rest
      ? { score: rest.score, worth: `Part of your rough total. ${rest.why}` }
      : { score: BLOCKS, worth: 'Not counted yet: the dates that depend on it wait for its balance.' };
  };
  const items = g.items.map(i => ({ ...i, ...worthOf(i) })).sort((a, b) => b.score - a.score),
    open = items.filter(i => !i.done && !i.na);
  return { ...g, items, barely: open.filter(i => !i.score).length };
}

// The open items as a message to send someone before a call: each account by its name, what is needed from it, and
// where to find it. Nobody is asked for a login or a password.
/** @param {Plan} p */
export function gatherText(p, now = new Date()) {
  const open = gatherRanked(p, now).items.filter(i => !i.done && !i.na);
  if (!open.length) return 'Nothing to gather: everything the plan needs is in.';
  return [
    'Before our call, please have these ready. You sign in yourself: nobody needs your login or password.',
    ...open.map(
      (i, n) => `${n + 1}. ${i.what}. ${i.needs?.length ? `Needed: ${i.needs.join(', ')}.` : i.why} Where: ${i.find}`
    ),
  ].join('\n');
}
