// SPDX-License-Identifier: AGPL-3.0-only
// Bring your documents: the seven cards and every field a document can fill. Data only, no code that reads a file.
// A field: { k, label, kind, picks, home, opt, quiet, per }.
//   k      its short name (the key in p.docs.values)
//   kind   'money', 'percent' (kept as a share: 0.06 is 6%), 'pick' (one of picks) or 'last4' (4 digits)
//   home   where it lives in the plan: 'a.<answer>', 'pay.<path>', 'taxx.<path>', or '<list>.<group>.<field>' for a
//          line of p.debts or p.accounts. Two homes: a list. No home: it stays in p.docs.values for the tax view.
//   opt    not every document prints it: it is never on the "still need" list
//   quiet  it only says which line the numbers belong to (the last 4 of the account, the kind of account)
//   per    it belongs to one account: its key carries the last 4 when the document prints them
// Pure.
const f = (k, label, kind, home = null, more = {}) => ({ k, label, kind, home, ...more });
const OPT = { opt: true },
  PER = { per: true },
  LAST4 = { quiet: true, per: true };

const EVERY = [
  ['week', 'Every week'],
  ['two_weeks', 'Every 2 weeks'],
  ['twice', 'Twice a month'],
  ['month', 'Once a month'],
];
const STATES = [
  ['NYC', 'New York City'],
  ['NY', 'New York State'],
  ['none', 'A state with no income tax'],
  ['other', 'Another state'],
];
const FILING = [
  ['single', 'Single'],
  ['joint', 'Married, filing together'],
  ['head', 'Head of household'],
];
const BANKS = [
  ['checking', 'Checking'],
  ['savings', 'Savings'],
  ['hysa', 'High-yield savings'],
];
const INVESTS = [
  ['k401', '401(k) or 403(b)'],
  ['ira', 'Traditional IRA'],
  ['roth', 'Roth IRA'],
  ['brokerage', 'Brokerage'],
  ['hsa', 'HSA'],
];
const LOANS = [
  ['mortgage', 'Mortgage'],
  ['student', 'Student loan'],
  ['car', 'Car loan'],
  ['personal', 'Personal loan'],
];
// The lines of a list each group of fields may land on (kinds of math/core/rules.js).
export const GROUPS = {
  card: ['card'],
  loan: LOANS.map(x => x[0]),
  bank: BANKS.map(x => x[0]),
  invest: INVESTS.map(x => x[0]),
};

const HEALTH = [
  f('health', 'Health insurance, each paycheck', 'money', 'pay.pretax.health', OPT),
  f('dental', 'Dental, each paycheck', 'money', 'pay.pretax.dental', OPT),
  f('vision', 'Vision, each paycheck', 'money', 'pay.pretax.vision', OPT),
];
// The fields of each kind of document, in the order the screen shows them.
export const FIELDS = {
  stub: [
    f('net', 'Take-home pay of one paycheck', 'money', ['a.pay_amt', 'pay.stub.net']),
    f('every', 'How often you are paid', 'pick', ['a.pay_every', 'pay.every'], { picks: EVERY }),
    f('gross', 'Gross pay of one paycheck', 'money', 'pay.gross'),
    f('federal', 'Federal income tax', 'money', 'pay.stub.federal'),
    f('ss', 'Social Security', 'money', 'pay.stub.ss'),
    f('medicare', 'Medicare', 'money', 'pay.stub.medicare'),
    f('state', 'State income tax', 'money', 'pay.stub.state', OPT),
    f('city', 'City or local income tax', 'money', 'pay.stub.city', OPT),
    f('k401', '401(k), before tax', 'money', 'pay.pretax.k401', OPT),
    f('roth401k', 'Roth 401(k)', 'money', 'pay.after.roth401k', OPT),
    ...HEALTH,
    f('hsa', 'HSA, each paycheck', 'money', 'pay.pretax.hsa', OPT),
    f('fsa', 'FSA, each paycheck', 'money', 'pay.pretax.fsa', OPT),
    f('ytd_gross', 'Gross pay so far this year', 'money', null, OPT),
  ],
  w2: [
    f('w2_1', 'Box 1: wages, tips, other pay', 'money'),
    f('w2_2', 'Box 2: federal income tax withheld', 'money', 'taxx.withheld'),
    f('w2_3', 'Box 3: Social Security wages', 'money'),
    f('w2_4', 'Box 4: Social Security tax withheld', 'money'),
    f('w2_5', 'Box 5: Medicare wages', 'money'),
    f('w2_6', 'Box 6: Medicare tax withheld', 'money'),
    f('w2_12d', 'Box 12, code D: 401(k), before tax', 'money', null, OPT),
    f('w2_12aa', 'Box 12, code AA: Roth 401(k)', 'money', null, OPT),
    f('w2_12w', 'Box 12, code W: HSA', 'money', null, OPT),
    f('w2_12dd', 'Box 12, code DD: cost of health cover', 'money', null, OPT),
    f('w2_16', 'Box 16: state wages', 'money', null, OPT),
    f('w2_17', 'Box 17: state income tax', 'money', null, OPT),
    f('w2_18', 'Box 18: local wages', 'money', null, OPT),
    f('w2_19', 'Box 19: local income tax', 'money', null, OPT),
    f('w2_state', 'Where you pay state income tax', 'pick', 'a.state', { picks: STATES }),
  ],
  return: [
    f('filing', 'How you file', 'pick', 'a.filing', { picks: FILING }),
    f('f_1a', 'Line 1a: wages', 'money'),
    f('f_11', 'Line 11: adjusted gross income', 'money'),
    f('f_12', 'Line 12: standard deduction or itemized deductions', 'money'),
    f('f_15', 'Line 15: taxable income', 'money'),
    f('f_24', 'Line 24: total tax', 'money'),
    f('f_25d', 'Line 25d: federal income tax withheld', 'money'),
    f('f_34', 'Line 34: refund', 'money', null, OPT),
    f('f_37', 'Line 37: amount you owe', 'money', null, OPT),
  ],
  bank: [
    f('bank_acct', 'Last 4 digits of the account', 'last4', null, LAST4),
    f('bank_kind', 'Kind of account', 'pick', null, { picks: BANKS, ...LAST4 }),
    f('bank_end', 'Bank account: ending balance', 'money', 'accounts.bank.bal', PER),
    f('bank_begin', 'Bank account: beginning balance', 'money', null, { ...OPT, ...PER }),
    f('bank_in', 'Bank account: deposits in the month', 'money', null, { ...OPT, ...PER }),
    f('bank_out', 'Bank account: withdrawals in the month', 'money', null, { ...OPT, ...PER }),
  ],
  card: [
    f('card_acct', 'Last 4 digits of the card', 'last4', null, LAST4),
    f('card_bal', 'Credit card: new balance', 'money', 'debts.card.bal', PER),
    f('card_min', 'Credit card: minimum payment', 'money', 'debts.card.min', PER),
    f('card_apr', 'Credit card: interest rate (APR)', 'percent', 'debts.card.rate', PER),
    f('card_limit', 'Credit card: credit limit', 'money', 'debts.card.limit', { ...OPT, ...PER }),
  ],
  invest: [
    f('inv_acct', 'Last 4 digits of the account', 'last4', null, LAST4),
    f('inv_type', 'Kind of account', 'pick', null, { picks: INVESTS, ...LAST4 }),
    f('inv_end', 'Investment account: ending value', 'money', 'accounts.invest.bal', PER),
    f('inv_you', 'What you put in', 'money', null, { ...OPT, ...PER }),
    f('inv_job', 'What your job put in', 'money', null, { ...OPT, ...PER }),
  ],
  loan: [
    f('loan_acct', 'Last 4 digits of the loan number', 'last4', null, LAST4),
    f('loan_kind', 'Kind of loan', 'pick', null, { picks: LOANS, ...LAST4 }),
    f('loan_bal', 'Loan: principal balance', 'money', 'debts.loan.bal', PER),
    f('loan_rate', 'Loan: interest rate', 'percent', 'debts.loan.rate', PER),
    f('loan_pay', 'Loan: monthly payment', 'money', 'debts.loan.min', PER),
    f('loan_escrow', 'Loan: the escrow part of the payment', 'money', null, { ...OPT, ...PER }),
  ],
  benefits: [
    f('match_pct', 'Match: what your job adds for each dollar you put in', 'percent'),
    f('match_cap', 'Match: up to this share of your pay', 'percent'),
    f('hsa_job', 'What your job puts in your HSA in a year', 'money', null, OPT),
    ...HEALTH,
  ],
};

// The seven cards. kinds: the kinds of document a card takes. fills: what it fills in, in plain words.
const card = (id, name, kinds, fills) => ({ id, name, kinds, fills, fields: kinds.flatMap(k => FIELDS[k]) });
export const DOCS = [
  card('stub', 'Pay stub', ['stub'], 'take-home pay, how often you are paid, gross pay, taxes, 401(k), health'),
  card('w2', 'W-2', ['w2'], 'wages for the year, tax withheld, 401(k) and HSA for the year, your state'),
  card('return', 'Last tax return', ['return'], 'how you file, adjusted gross income, taxable income, total tax'),
  card('bank', 'Bank and card statements', ['bank', 'card'], 'balances, minimum payment, APR, months of spending'),
  card('invest', '401k / IRA / brokerage statement', ['invest'], 'the balance, what you and your job put in'),
  card('loan', 'Loan statement', ['loan'], 'principal balance, interest rate, monthly payment, escrow'),
  card(
    'benefits',
    'Benefits summary',
    ['benefits'],
    'employer match, employer HSA money, what health insurance costs each paycheck'
  ),
];

// What each kind of document is called in a sentence ("Read from your pay stub").
export const SOURCE = {
  stub: 'your pay stub',
  w2: 'your W-2',
  return: 'your tax return',
  bank: 'your bank statement',
  card: 'your card statement',
  invest: 'your account statement',
  loan: 'your loan statement',
  benefits: 'your benefits summary',
  you: 'your own number',
  answers: 'your answers',
};
// The name of a kind of document on its own ("This looks like a W-2").
export const KIND_NAME = {
  stub: 'a pay stub',
  w2: 'a W-2',
  return: 'a tax return',
  bank: 'a bank statement',
  card: 'a card statement',
  invest: 'a 401k, IRA or brokerage statement',
  loan: 'a loan statement',
  benefits: 'a benefits summary',
};

// One field by its key (with or without the last 4 after a colon), and the kind of document it belongs to.
export const base = key => String(key).split(':')[0];
export const fieldOf = (kind, key) => (FIELDS[kind] ?? []).find(x => x.k === base(key)) ?? null;
export const cardOf = kind => DOCS.find(d => d.kinds.includes(kind)) ?? null;
