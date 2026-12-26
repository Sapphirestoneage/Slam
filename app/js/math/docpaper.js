// SPDX-License-Identifier: AGPL-3.0-only
// Bring your documents: one reader for each kind of document. A reader takes the printed lines of the document as
// plain text (already scrubbed by docread.js) and gives back what it found: [{ k, v, line }], where k is a field of
// doclist.js, v a number (dollars, or a share for a percent) or a short pick, and line the printed line it came
// from. A reader never guesses: a value it does not find is left out, and the person is asked for it by taps.
// Pure: no file, no screen. Text from a photo can be read by the same readers later.

// An amount with cents (1,234.56), with or without $, a minus or brackets. Loose: cents may be missing (1,234).
const CENTS = /\(?-?\$?\d[\d,]*\.\d{2}\)?-?/g,
  LOOSE = /(?<![\w.%-])\$?\d[\d,]*(?:\.\d{0,2})?(?![\w%])/g;
const num = s => Math.abs(Number(String(s).replace(/[^\d.]/g, '')));

// The nth amount printed after the label on its own line. A pay stub prints this period first and the year so far
// second, so nth 0 is this period. Gives { v, line } or null.
function after(lines, label, { nth = 0, loose = false, skip = null } = {}) {
  for (const line of lines) {
    const m = label.exec(line);
    if (!m || (skip && skip.test(line))) continue;
    const found = line.slice(m.index + m[0].length).match(loose ? LOOSE : CENTS) ?? [];
    if (found[nth] != null) return { v: num(found[nth]), line };
  }
  return null;
}
// A percent printed after the label (24.99%), as a share (0.2499).
function percentAfter(lines, label) {
  for (const line of lines) {
    const m = label.exec(line),
      p = m && /(\d{1,2}(?:\.\d{1,3})?)\s?%/.exec(line.slice(m.index + m[0].length));
    if (p) return { v: Math.round(+p[1] * 1000) / 100000, line };
  }
  return null;
}
// The last 4 digits printed after the word account, card or loan.
function last4(lines) {
  for (const line of lines) {
    const m = /\b(?:account|acct|card|loan)\b[^\d\n]{0,30}?(\d{4})(?!\d)/i.exec(line);
    if (m) return { v: m[1], line };
  }
  return null;
}
// The first of several ways to print the same thing.
const first = (lines, labels, opt) => labels.reduce((got, re) => got ?? after(lines, re, opt), null);
// What was found, as the list a reader gives back. found: { k: { v, line } or null }.
const listOf = found =>
  Object.entries(found)
    .filter(([, x]) => x && x.v != null && !Number.isNaN(x.v))
    .map(([k, x]) => ({ k, v: x.v, line: x.line }));
const has = (lines, re) => lines.find(l => re.test(l)) ?? null;

// How often: the word printed on the stub, or the days between the first and last day of the pay period.
/** @type {[string, RegExp][]} */
const RHYTHM = [
  ['two_weeks', /\b(?:bi-?\s?weekly|every (?:2|two) weeks)\b/i],
  ['twice', /\b(?:semi-?\s?monthly|twice a month)\b/i],
  ['week', /\bweekly\b/i],
  ['month', /\bmonthly\b/i],
];
function rhythm(lines) {
  for (const line of lines.filter(l => /\b(?:pay )?(?:frequency|period|cycle|schedule)\b/i.test(l)))
    for (const [v, re] of RHYTHM) if (re.test(line)) return { v, line };
  for (const line of lines.filter(l => /\bperiod\b/i.test(l))) {
    const days = (line.match(/\d{1,2}\/\d{1,2}\/\d{2,4}/g) ?? []).map(d => {
      const [m, day, y] = d.split('/').map(Number);
      return Date.UTC(y < 100 ? 2000 + y : y, m - 1, day) / 86400000;
    });
    if (days.length < 2) continue;
    const span = Math.abs(days[1] - days[0]) + 1,
      v = span === 7 ? 'week' : span === 14 ? 'two_weeks' : span >= 28 ? 'month' : span >= 13 ? 'twice' : null;
    if (v && span <= 31) return { v, line };
  }
  return null;
}

// A pay stub. This period's column comes before the year so far.
const CITY = /\b(?:city|local|nyc|municipal|cit)\b[^\d]*?(?:tax|withholding|w\/h|res\w*)/i;
export function readStub(lines) {
  const gross = /\b(?:gross (?:pay|earnings|wages)|total gross|total earnings)\b/i;
  return listOf({
    net: after(lines, /\b(?:net (?:pay|check|amount)|take[- ]home(?: pay)?)\b/i),
    every: rhythm(lines),
    gross: after(lines, gross),
    federal: after(
      lines,
      /\b(?:federal (?:income )?(?:tax|withholding)|fed(?:eral)? (?:w\/?h\w*|with\w*|inc\w* tax|tax)|fitw?)\b/i
    ),
    ss: after(lines, /\b(?:social security|soc\.? sec\.?|oasdi|ss tax|fica[ -]+ss)\b(?: tax| employee)?/i),
    medicare: after(lines, /\b(?:medicare|fica[ -]+med\w*|med tax)\b(?: tax| employee)?/i),
    state: after(
      lines,
      /\b(?:(?:[a-z]{2} )?state (?:income )?(?:tax|withholding|w\/h)|[a-z]{2} (?:income tax|withholding)|sitw?)\b/i,
      {
        skip: /^\W*(?:city|local|nyc)\b/i,
      }
    ),
    city: after(lines, CITY),
    k401: after(lines, /(?<!roth\s)\b(?:401\s?\(?k\)?|403\s?\(?b\)?)(?!\s*(?:roth|match|employer|er\b))/i),
    roth401k: after(lines, /\broth\b(?:\s*(?:401\s?\(?k\)?|403\s?\(?b\)?))?/i),
    health: after(
      lines,
      /\b(?:medical|health)\b(?!\s*(?:savings|sav\b|care fsa|fsa))(?:\s+(?:insurance|ins|pre-?\s?tax|plan))*/i
    ),
    dental: after(lines, /\bdental\b/i),
    vision: after(lines, /\bvision\b/i),
    hsa: after(lines, /\b(?:hsa|health savings(?: account)?)\b(?!\s*(?:employer|er\b))/i),
    fsa: after(lines, /\b(?:fsa|flex\w* spending(?: account)?)\b/i),
    ytd_gross: after(lines, gross, { nth: 1 }),
  });
}

// A W-2 is a grid: the name of a box, and its amount beside it or on the line under it.
/** @type {[string, RegExp][]} */
const BOXES = [
  ['w2_1', /wages, tips, other comp\w*\.?/i],
  ['w2_2', /federal income tax withheld/i],
  ['w2_3', /social security wages/i],
  ['w2_4', /social security tax withheld/i],
  ['w2_5', /medicare wages(?: and tips)?/i],
  ['w2_6', /medicare tax withheld/i],
  ['w2_16', /state wages, tips, etc\.?/i],
  ['w2_17', /state income tax/i],
  ['w2_18', /local wages, tips, etc\.?/i],
  ['w2_19', /local income tax/i],
];
const NO_TAX = ['AK', 'FL', 'NV', 'NH', 'SD', 'TN', 'TX', 'WA', 'WY'],
  STATE = /^\W*([A-Z]{2})\b(?=.*\d)/;
// The amounts of the boxes named on one line: beside each name, or in the same order on the next line.
function boxesOn(lines, i) {
  const line = lines[i],
    names = BOXES.map(([k, re]) => ({ k, m: re.exec(line) }))
      .filter(x => x.m)
      .sort((a, b) => a.m.index - b.m.index),
    out = {};
  names.forEach((x, n) => {
    const from = x.m.index + x.m[0].length,
      beside = line.slice(from, names[n + 1]?.m.index ?? line.length).match(CENTS);
    if (beside) out[x.k] = { v: num(beside[0]), line };
  });
  const under = lines[i + 1] ?? '',
    below = BOXES.some(([, re]) => re.test(under)) ? [] : (under.match(CENTS) ?? []);
  if (names.length && !Object.keys(out).length && below.length === names.length)
    names.forEach((x, n) => (out[x.k] = { v: num(below[n]), line: under }));
  return out;
}
export function readW2(lines) {
  const found = {};
  lines.forEach((_, i) => {
    for (const [k, x] of Object.entries(boxesOn(lines, i))) found[k] ??= x;
  });
  // Box 12: a code and its amount (D 3,250.00).
  for (const line of lines)
    for (const m of line.matchAll(/(?<![\w.])(DD|AA|D|W)\s+\$?(\d[\d,]*\.\d{2})(?!\S)/g))
      found[`w2_12${m[1].toLowerCase()}`] ??= { v: num(m[2]), line };
  // Box 15: the two letters of the state, on the label's line or on a line under it that starts with them.
  const at = lines.findIndex(l => /\b15\s+state\b/i.test(l)),
    code =
      at < 0
        ? null
        : (/\b15\s+[Ss]tate\s+([A-Z]{2})\b/.exec(lines[at])?.[1] ??
          lines
            .slice(at + 1, at + 4)
            .map(l => STATE.exec(l)?.[1])
            .find(Boolean));
  if (code) {
    const v = code === 'NY' ? ((found.w2_19?.v ?? 0) > 0 ? 'NYC' : 'NY') : NO_TAX.includes(code) ? 'none' : 'other';
    found.w2_state = { v, line: has(lines, new RegExp(`^\\W*${code}\\b`)) ?? lines[at] };
  }
  return listOf(found);
}

// Form 1040: the amount is the last number on the line, after the words of the line.
/** @type {[string, string, RegExp][]} */
const LINES_1040 = [
  ['f_1a', '1a', /total amount from form\(s\) w-2/i],
  ['f_11', '11', /this is your adjusted gross income|^\W*11\b.*adjusted gross income/i],
  ['f_12', '12', /standard deduction or itemized deductions/i],
  ['f_15', '15', /this is your taxable income|^\W*15\b.*taxable income/i],
  ['f_24', '24', /this is your total tax\b|^\W*24\b.*total tax\b/i],
  ['f_25d', '25d', /add lines 25a through 25c/i],
  ['f_34', '34', /amount you overpaid/i],
  ['f_37', '37', /amount you owe\b/i],
];
/** @type {[string, RegExp][]} */
const STATUS = [
  ['joint', /married filing jointly|qualifying surviving spouse/i],
  ['head', /head of household/i],
  ['single', /single/i],
];
// The filing status: printed after the words "Filing status", or the one box with a mark in front of it.
function filing(lines) {
  for (const line of lines) {
    const said = /filing status\W+(.*)$/i.exec(line)?.[1] ?? '',
      marked = [...line.matchAll(/(?:\[x\]|\(x\)|\bx\b|[\u2612\u2611\u2713\u2714])\s*([a-z][a-z ]+)/gi)].map(m => m[1]),
      picked =
        /^(?:single|married|head|qualifying)/i.test(said) && !/\bmarried.*\bhead\b/i.test(said) ? [said] : marked;
    for (const text of picked) for (const [v, re] of STATUS) if (re.test(text.slice(0, 40))) return { v, line };
  }
  return null;
}
export function readReturn(lines) {
  const found = { filing: filing(lines) };
  for (const [k, no, re] of LINES_1040) {
    for (const line of lines) {
      const m = re.exec(line);
      if (!m) continue;
      const nums = (line.slice(m.index + m[0].length).match(LOOSE) ?? []).filter(x => x.replace(/\D/g, '') !== no);
      if (nums.length) found[k] ??= { v: num(nums.at(-1)), line };
    }
  }
  return listOf(found);
}

// A bank statement: the totals of the month. The dated rows are read by pdfRows and readBank, not here.
export function readBank(lines) {
  const kind = has(lines, /\bsavings\b/i) && !has(lines, /\bchecking\b/i) ? 'savings' : 'checking';
  return listOf({
    bank_acct: last4(lines),
    bank_kind: { v: kind, line: has(lines, new RegExp(`\\b${kind}\\b`, 'i')) ?? '' },
    bank_end: after(lines, /\b(?:ending|closing|new) balance\b/i),
    bank_begin: after(lines, /\b(?:beginning|opening|previous|starting) balance\b/i),
    bank_in: after(
      lines,
      /\b(?:total )?deposits(?: and (?:other )?(?:credits|additions))?\b|\btotal (?:credits|additions)\b/i
    ),
    bank_out: after(lines, /\b(?:total )?(?:withdrawals|subtractions)(?: and (?:other )?debits)?\b|\btotal debits\b/i),
  });
}

// A credit card statement.
export function readCard(lines) {
  return listOf({
    card_acct: last4(lines),
    card_bal: first(lines, [/\bnew balance\b/i, /\bstatement balance\b/i, /\bcurrent balance\b/i]),
    card_min: after(lines, /\bmin(?:imum)? (?:payment|amount)(?: due)?\b/i),
    card_apr: percentAfter(lines, /\b(?:annual percentage rate|apr)\b/i),
    card_limit: after(lines, /\b(?:total )?credit (?:limit|line)\b/i, { loose: true }),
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
    ]),
    inv_you: after(lines, /\b(?:your|employee|participant) (?:pre-?tax |roth )?contributions?\b/i),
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
    health: after(lines, /\b(?:medical|health)\b(?!\s*(?:savings|sav\b))[^\d$]*/i),
    dental: after(lines, /\bdental\b[^\d$]*/i),
    vision: after(lines, /\bvision\b[^\d$]*/i),
  });
}

export const READERS = {
  stub: readStub,
  w2: readW2,
  return: readReturn,
  bank: readBank,
  card: readCard,
  invest: readInvest,
  loan: readLoan,
  benefits: readBenefits,
};
