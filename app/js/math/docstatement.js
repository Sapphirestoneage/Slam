// SPDX-License-Identifier: AGPL-3.0-only
// Bring your documents: the readers of the statements (bank, credit card, 401k / IRA / brokerage, loan) and of a
// benefits summary. Like the readers in docpaper.js: the printed lines of the document in, as plain text already
// scrubbed, and what was found out: [{ k, v, line }]. A reader never guesses: what it does not find is left out.
// Pure: no file, no screen.
import { CENTS, PCT, num, seen, after, percentAfter, last4, under, first, listOf, has } from './docpaper.js?v=0479a4fe';

// The balance after the newest row of a bank export: a table whose first line names a Date and ends in Balance,
// each row a date and its numbers, the balance last. The rows may run oldest first or newest first.
function lastBalance(lines) {
  if (!lines.some(l => /\bdate\b/i.test(l) && /\bbalance\W*$/i.test(l))) return null;
  const day = l => /\b(\d{1,2})\/(\d{1,2})\/(\d{4})\b/.exec(l) ?? /\b(\d{4})-(\d{2})-(\d{2})\b/.exec(l),
    when = m =>
      m[1].length === 4 ? `${m[1]}${m[2]}${m[3]}` : `${m[3]}${m[1].padStart(2, '0')}${m[2].padStart(2, '0')}`,
    rows = lines.filter(l => day(l) && /-?\$?\d[\d,]*\.\d{2}\s*$/.test(l)),
    line = rows.length ? (when(day(rows[0])) > when(day(rows.at(-1))) ? rows[0] : rows.at(-1)) : null;
  return line ? { v: num(line.match(CENTS).at(-1)), line } : null;
}

// A bank statement: the totals of the month. The dated rows are read by pdfRows and readBank, not here.
// The kind of account and its last 4 are read from the head of the statement, never from a dated row: "TRANSFER TO
// SAVINGS" or "CARD 4407" in a row says nothing about this account.
const DATED = /\b\d{1,2}\/\d{1,2}(?:\/\d{2,4})?\b.*\d\.\d{2}\s*$|\b\d{4}-\d{2}-\d{2}\b.*\d\.\d{2}\s*$/;
export function readBank(lines) {
  const head = lines.filter(l => !DATED.test(l)),
    kind = has(head, /\bsavings\b/i) && !has(head, /\bchecking\b/i) ? 'savings' : 'checking';
  return listOf({
    bank_acct: last4(head),
    bank_kind: { v: kind, line: has(head, new RegExp(`\\b${kind}\\b`, 'i')) ?? '' },
    bank_end: after(lines, /\b(?:ending|closing|new) balance\b/i) ?? lastBalance(lines),
    bank_begin: after(lines, /\b(?:beginning|opening|previous|starting) balance\b/i),
    bank_in: after(
      lines,
      /\b(?:total )?deposits(?: and (?:other )?(?:credits|additions))?\b|\btotal (?:credits|additions)\b/i
    ),
    bank_out: after(lines, /\b(?:total )?(?:withdrawals|subtractions)(?: and (?:other )?debits)?\b|\btotal debits\b/i),
  });
}

// A credit card statement. The rate is the one for purchases: beside its label, in the row "Purchases" of the
// table of rates, or under its label when the statement is printed as boxes. Never the cash advance rate.
const APR =
    /(?<!(?:cash advance|cash|penalty|balance transfer|transfers?|promotional|promo)s? )\b(?:annual percentage rate|apr)\b/i,
  MIN = /\bmin(?:imum)? (?:payment|amount)(?: due)?\b/i,
  LIMIT = /\b(?:total )?credit (?:limit|line)\b/i;
/** @type {[string | null, RegExp, string][]} */
const CARD_BOXES = [
  ['card_bal', /\b(?:new|statement|current) balance\b/i, '$'],
  ['card_min', MIN, '$'],
  ['card_limit', LIMIT, '$'],
  [null, /\bprevious balance\b/i, '$'],
  [null, /\bavailable credit\b/i, '$'],
  [null, /\bpast due\b/i, '$'],
  ['card_apr', APR, '%'],
  [null, /\b(?:cash advance|cash|penalty|balance transfer|promotional|promo) (?:annual percentage rate|apr)\b/i, '%'],
];
function purchaseRow(lines) {
  const at = lines.findIndex(l => APR.test(l)),
    row =
      at < 0 ? null : lines.slice(at + 1, at + 7).find(l => /^\W*(?:standard )?purchases?\b/i.test(l) && seen(PCT, l));
  return row ? percentAfter([row], /purchases?/i) : null;
}
export function readCard(lines) {
  const box = under(lines, CARD_BOXES);
  return listOf({
    card_acct: last4(lines),
    card_bal: first(lines, [/\bnew balance\b/i, /\bstatement balance\b/i, /\bcurrent balance\b/i]) ?? box.card_bal,
    card_min: after(lines, MIN) ?? box.card_min,
    card_apr: percentAfter(lines, APR) ?? purchaseRow(lines) ?? box.card_apr,
    card_limit: after(lines, LIMIT, { loose: true }) ?? box.card_limit,
  });
}

// A 401(k), IRA or brokerage statement.
/** @type {[string, RegExp][]} */
const TYPES = [
  ['roth', /\broth ira\b/i],
  ['ira', /\b(?:traditional |rollover )?ira\b/i],
  ['k401', /\b(?:401\s?\(?k\)?|403\s?\(?b\)?)/i],
  ['hsa', /\b(?:hsa|health savings)\b/i],
  ['brokerage', /\b(?:brokerage|individual account|taxable account)\b/i],
];
export function readInvest(lines) {
  const type = TYPES.map(([v, re]) => ({ v, line: has(lines, re) })).find(x => x.line) ?? null;
  return listOf({
    inv_acct: last4(lines),
    inv_type: type,
    inv_end: first(lines, [
      /\b(?:ending|closing) (?:balance|value|account value)\b/i,
      /\b(?:total )?(?:account|portfolio|market) value\b/i,
      /\b(?:vested|total) balance\b/i,
      /\b(?:total )?account balance\b/i,
    ]),
    inv_you: after(lines, /\b(?:your|employee|participant) (?:pre-?tax |roth )?(?:contributions?|deferrals?)\b/i),
    inv_job: after(lines, /\b(?:employer|company) (?:matching )?(?:contributions?|match)\b/i),
  });
}

// A loan statement: a mortgage, a student loan, a car loan or a personal loan.
/** @type {[string, RegExp][]} */
const LOAN = [
  ['mortgage', /\b(?:mortgage|escrow|home loan)\b/i],
  ['student', /\b(?:student|education) loan\b/i],
  ['car', /\b(?:auto|vehicle|car) loan\b/i],
];
export function readLoan(lines) {
  const kind = LOAN.map(([v, re]) => ({ v, line: has(lines, re) })).find(x => x.line);
  return listOf({
    loan_acct: last4(lines),
    loan_kind: kind ?? { v: 'personal', line: '' },
    loan_bal: first(lines, [
      /\b(?:unpaid |outstanding |current )?principal balance\b/i,
      /\b(?:loan|current) balance\b/i,
    ]),
    loan_rate: percentAfter(lines, /\binterest rate\b/i),
    loan_pay: first(lines, [
      /\b(?:regular )?monthly payment(?: amount)?\b/i,
      /\bpayment amount\b/i,
      /\b(?:total )?(?:amount|payment) due\b/i,
    ]),
    loan_escrow: after(lines, /\bescrow\b(?!\s+balance)(?:\s*\([^)]*\))?/i),
  });
}

// What health cover costs each paycheck when the plan's name is on one line ("Medical plan Silver") and "Your cost
// per paycheck $112.00" is on a line under it, before the next kind of cover starts.
function costUnder(lines) {
  const at = lines.findIndex(l => /\b(?:medical|health)\b(?!\s*(?:savings|sav\b))/i.test(l) && !seen(CENTS, l)),
    next = at < 0 ? [] : lines.slice(at + 1, at + 4),
    stop = next.findIndex(l => /\b(?:dental|vision|life|disability|retirement|401)\b/i.test(l));
  return after(
    stop < 0 ? next : next.slice(0, stop),
    /\b(?:cost|premium|you pay)\b[^\d$]*\bper (?:paycheck|pay period|check)\b/i
  );
}

// A benefits summary: the match as two percents (50% of what you put in, up to 6% of pay), and costs per paycheck.
export function readBenefits(lines) {
  const found = {};
  for (const line of lines.filter(l => /\bmatch/i.test(l))) {
    const pcts = (line.match(/\d{1,3}(?:\.\d+)?\s?%/g) ?? []).map(x => parseFloat(x) / 100),
      full = /dollar[- ]for[- ]dollar/i.test(line);
    if (pcts.length >= 2 || (full && pcts.length === 1)) {
      found.match_pct ??= { v: full ? 1 : pcts[0], line };
      found.match_cap ??= { v: full ? pcts[0] : pcts[1], line };
    }
  }
  const hsa = lines.filter(l => /\bhsa\b|health savings/i.test(l) && /\b(?:employer|company)\b/i.test(l));
  return listOf({
    ...found,
    hsa_job: after(hsa, /\b(?:employer|company)\b[^\d$]*/i, { loose: true }),
    health: after(lines, /\b(?:medical|health)\b(?!\s*(?:savings|sav\b))[^\d$]*/i) ?? costUnder(lines),
    dental: after(lines, /\bdental\b[^\d$]*/i),
    vision: after(lines, /\bvision\b[^\d$]*/i),
  });
}
