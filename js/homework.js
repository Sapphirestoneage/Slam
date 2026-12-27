// SPDX-License-Identifier: AGPL-3.0-only
// "Will get it" (Brandon B1.2, B1.3; renamed in batch 8, B5): any field can be parked on the Homework list as
// "Find: …", each with a hint on where to look. Record fields use the 'Will email' status (shown as "Getting it");
// Profile answers live in doc.profile.later. Pure: no DOM.
import { BENEFITS } from './benefits.js';
import { lifeAdminItems } from './lifeadmin.js';
import { rowLabel } from './institutions.js';

export const LATER = 'Will email';

// Where to find it, in the user's words. Keyed by field; a row type can override.
const WHERE = {
  // Profile
  birthYear: 'Driver\'s license or ID', state: 'Where you live and file taxes', dependents: 'Your last tax return',
  healthCoverage: 'Insurance card or benefits portal', email: 'Your inbox', phone: 'Your phone settings',
  roommates: 'Your lease', incomeStability: 'Last year\'s bank statements', partnerBirthYear: 'Partner\'s ID',
  filingStatus: 'Your last tax return, page 1',
  // Income
  amount: 'Pay stub: net pay (take-home) or gross pay', gross: 'Pay stub: gross pay, or your offer letter',
  payFrequency: 'Pay stub: pay period dates', paydays: 'Pay stub dates, or bank deposits', nextPayday: 'Pay stub dates, or bank deposits',
  incomeType: 'W-2 or 1099 from last year', contributionPct: 'Pay stub, or the 401(k) site', k401Paycheck: 'Pay stub: the 401(k) line', hasMatch: 'Benefits portal or employee handbook',
  matchPct: 'Benefits portal or employee handbook', matchCapPct: 'Benefits portal or employee handbook',
  bonus: 'Offer letter or last year\'s pay stubs', premium: 'Pay stub deductions', hsaFsa: 'Pay stub deductions',
  vesting: 'Benefits portal: vesting schedule', equity: 'Equity site (e.g. the ESPP or RSU portal)',
  raisePct: 'Last review or offer letter', otherPretax: 'Pay stub deductions',
  // Accounts
  balance: 'The account\'s app or latest statement', institution: 'The account\'s app or statement',
  last4: 'The account\'s app or statement', apy: 'The bank\'s app: rate or APY', yield7: 'The fund page: 7-day yield',
  contribution: 'Pay stub, or the account\'s contributions page', taxType: 'The account\'s app: Roth or traditional',
  unvested: '401(k) site: vested balance', costBasis: 'Brokerage: cost basis or gains page', rothBasis: 'IRA site: contributions to date, or Form 5498s',
  contributionsToDate: 'The account\'s contributions page', dividends: 'Brokerage: income or dividends page',
  realized: 'Brokerage: realized gains page, or last 1099-B', fees: 'Fund page: expense ratio', accountFee: 'Statement: fees',
  beneficiary: 'The account\'s settings: beneficiaries', holdings: 'The account\'s holdings or positions page',
  allocation: 'The account\'s holdings page', hsaInvested: 'HSA site: invested vs cash', hsaCash: 'HSA site: invested vs cash',
  hsaManagedFee: 'HSA site: fee schedule', hsaSelfFee: 'HSA site: fee schedule', matchTiers: 'Benefits portal or plan summary',
  vestingSchedule: 'Benefits portal: vesting schedule',
  vestDate: 'Benefits portal or the plan summary: the date you are fully vested',
  statementDay: 'Card app or statement: closing date', autopay: 'Card app: payments or autopay settings', rewards: 'Card app or the back of the card',
  lastYearAmount: 'Last year\'s tax return: refund or amount owed', w4Status: 'Your W-4, or the payroll site', w4Extra: 'Your W-4 step 4(c), or the payroll site',
  deductible: 'Insurance card or benefits summary (SBC)', oopMax: 'Benefits summary (SBC)', copays: 'Insurance card', term: 'Benefits portal: disability',
  benefitPct: 'Benefits portal: disability', duration: 'Benefits portal: disability', waiting: 'Benefits portal: disability', coverage: 'Policy or benefits portal', plannedChange: 'Your plans',
  // BL.1 (SLAM-APP-ALL-1, sitting 3): the Debt and Spending boxes that are read off a statement or an app
  limit: 'Card app or statement: credit limit', dueDay: 'The bill or statement: payment due date', promoApr: 'Card statement, or the offer letter: the promo rate and the month it ends',
  promoEnd: 'Card statement, or the offer letter: the month the promo ends', annualFee: 'Card statement, or the card\'s terms', servicer: 'studentaid.gov for a federal loan, or the loan statement',
  plan: 'studentaid.gov, or your servicer\'s site: repayment plan', monthsLeft: 'Loan statement: payments or months left', yearsLeft: 'Mortgage statement: the maturity date',
  rateType: 'Mortgage statement, or the closing papers', paymentsLeft: 'The app you bought it through: payments left', reimbursed: 'Your employer\'s expense policy, or the HSA or FSA site',
  creditScore: 'Credit Karma, or your bank or card app (free)', value: 'A recent estimate (Kelley Blue Book, Zillow)',
};
const LABEL = {
  whyNow: 'What prompted this call', worry: 'Biggest worry', goalWords: 'Goal in their words', firstName: 'First name', lastName: 'Last name',
  birthYear: 'Birth month and year', state: 'State', household: 'Solo or couple', partnerName: 'Partner first name', partnerBirthYear: 'Partner birth year',
  dependents: 'Dependents', healthCoverage: 'Health coverage', email: 'Email', phone: 'Phone', workSituation: 'Work situation', housing: 'Housing',
  roommates: 'Roommates', worstCase: 'Worst case: all on me', incomeStability: 'Income stability', moneyStyle: 'How they run money', splitMine: 'Split: my share',
  amount: 'amount', gross: 'gross pay', payFrequency: 'pay frequency', paydays: 'paydays', nextPayday: 'next payday', incomeType: 'income type',
  contributionPct: '401(k) %', k401Paycheck: '401(k) a paycheck', hasMatch: 'employer match', matchPct: 'employer match', matchCapPct: 'match limit', bonus: 'bonus', premium: 'health premium', hsaFsa: 'HSA or FSA amount',
  vesting: 'match vesting', equity: 'equity pay', raisePct: 'raise %', otherPretax: 'other before-tax', balance: 'balance', institution: 'institution',
  last4: 'last 4 digits', apr: 'APR', apy: 'APY', yield7: '7-day yield', contribution: 'putting in', taxType: 'Roth or traditional', unvested: 'unvested amount',
  costBasis: 'cost basis', rothBasis: 'Roth IRA contributions so far', contributionsToDate: 'contributions to date', dividends: 'dividends', realized: 'realized gains',
  fees: 'expense ratio', accountFee: 'account fee', beneficiary: 'beneficiary', holdings: 'holdings', allocation: 'allocation', hsaInvested: 'invested amount',
  hsaCash: 'cash amount', hsaManagedFee: 'managed fee', hsaSelfFee: 'self-directed fee', matchTiers: 'match tiers', vestingSchedule: 'vesting schedule', vestDate: 'fully vested month', value: 'value',
  limit: 'credit limit', dueDay: 'due day', promoApr: '0% promo rate and end', promoEnd: '0% promo end', annualFee: 'annual fee', servicer: 'loan servicer', plan: 'repayment plan', monthsLeft: 'months left', yearsLeft: 'years left', rateType: 'fixed or adjustable', paymentsLeft: 'payments left', reimbursed: 'amount paid back to you',
  statementDay: 'statement closing day', autopay: 'autopay', rewards: 'rewards type', creditScore: 'Credit score', deductible: 'deductible', oopMax: 'out-of-pocket max', copays: 'copays', term: 'short-term or long-term', benefitPct: 'replaces this % of your pay', duration: 'benefit period', waiting: 'waiting period', coverage: 'coverage amount', plannedChange: 'planned change', lastYearAmount: 'Last year\'s refund or amount owed', w4Status: 'W-4 filing status', w4Extra: 'Extra withholding a paycheck',
};
// Who does the homework (batch 7, item 9): the client finds the number, or the coach makes a field and enters it.
// Items made before this have no owner and are the client's, which is what every one of them meant.
export const OWNERS = ['client', 'coach'];
export const ownerOf = x => (x.program?.owner === 'coach' ? 'coach' : 'client');
const benefitOf = f => BENEFITS.find(b => f === `benefit.${b.key}`);
export const whereToFind = (field, type = null) => (type === 'HSA' && field === 'contribution' ? 'Pay stub: HSA deduction'
  : benefitOf(field)?.where ?? (field === 'benefit.esppDiscount' ? 'Equity or ESPP site' : null) ?? WHERE[field] ?? null);
export const fieldLabel = field => LABEL[field] ?? benefitOf(field)?.label ?? (field === 'benefit.esppDiscount' ? 'ESPP discount' : field);

// Every parked item: Profile answers first, then rows (whole row or one field).
// records should already be the visible ones (gated-out rows count nowhere).
export function homeworkList(doc, records) {
  const out = [];
  const later = doc.profile?.later || {};
  for (const key of Object.keys(later)) if (later[key]) out.push({ key: `profile:${key}`, r: null, profileKey: key, label: `Find: ${fieldLabel(key)}`, where: whereToFind(key), due: doc.profile?.laterDue?.[key] ?? null });
  for (const x of lifeAdminItems(doc, records)) if (x.status === 'Not yet') out.push({ key: `life:${x.key}`, r: null, lifeKey: x.key, label: x.label, where: x.where, due: doc.profile?.laterDue?.[x.key] ?? null }); // M8.2
  for (const r of records) {
    const name = rowLabel(doc, r) || r.name || r.values?.category || r.type || 'Item'; // "Tikva · 401(k)" and "Tikva · HSA", not Tikva twice (item 8)
    if (r.status === LATER) out.push({ key: `rec:${r.id}`, r, label: `Find: ${name} ${r.kind === 'account' || r.kind === 'debt' ? 'balance' : r.kind === 'asset' ? 'value' : 'amount'}`, where: whereToFind(r.kind === 'account' || r.kind === 'debt' ? 'balance' : r.kind === 'asset' ? 'value' : 'amount', r.type), due: r.values?.homeworkDue ?? null });
    for (const [f, st] of Object.entries(r.fieldStatus || {})) if (st === LATER && r.status !== LATER) out.push({ key: `rec:${r.id}:${f}`, r, field: f, label: `Find: ${name} ${fieldLabel(f)}`, where: whereToFind(f, r.type), due: r.values?.homeworkDue ?? null });
  }
  // Homework the coach made from an agenda item or a parking-lot note (doc.program.homework), with its status (To do, Client says done, Confirmed).
  for (const hw of doc.program?.homework || []) if (hw.status !== 'Confirmed') out.push({ key: `hw:${hw.id}`, r: null, program: hw, label: hw.label, where: null, due: hw.due ?? null, from: hw.from, person: hw.person ?? null });
  const statuses = doc.program?.homeworkStatus || {};
  for (const x of out) { const st = x.program ? { status: x.program.status, by: x.program.statusBy } : statuses[x.key]; x.status = st?.status ?? 'To do'; x.statusBy = st?.by ?? null; x.owner = ownerOf(x); }
  return out;
}

// The copy that goes to the client: only the client's own items, never the coach's.
export function homeworkText(name, items) {
  return [`Homework for ${name || 'you'}:`, ...items.filter(x => ownerOf(x) === 'client').map(x => `- ${x.label}${x.where ? ` (look on: ${x.where})` : ''}${x.due ? ` by ${x.due}` : ''}`)].join('\n');
}
