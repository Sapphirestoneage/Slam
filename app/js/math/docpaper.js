// SPDX-License-Identifier: AGPL-3.0-only
// Bring your documents: the readers of the papers about pay and tax (a pay stub, a W-2, Form 1040), and the parts
// every reader is built from. The statements are in docstatement.js. A reader takes the printed lines of the
// document as plain text (already scrubbed by docread.js) and gives back what it found: [{ k, v, line }], where k
// is a field of doclist.js, v a number (dollars, or a share for a percent) or a short pick, and line the printed
// line it came from. A reader never guesses: a value it does not find is left out, and the person is asked for it
// by taps. Pure: no file, no screen. Text from a photo can be read by the same readers later.

// An amount with cents (1,234.56), with or without $, a minus or brackets. Loose: cents may be missing (1,234).
export const CENTS = /\(?-?\$?\d[\d,]*\.\d{2}\)?-?/g,
  LOOSE = /(?<![\w.%-])\$?\d[\d,]*(?:\.\d{0,2})?(?![\w%])/g;
export const num = s => Math.abs(Number(String(s).replace(/[^\d.]/g, '')));
/** What a person typed as an amount (350, $1,234.56), to the cent. null when it is not one: letters, a minus, nothing. */
export const typedAmount = s =>
  /^\$?(\d[\d, ]*(\.\d*)?|\.\d+)$/.test(String(s).trim()) ? Math.round(num(s) * 100) / 100 : null;
// Is there one on this line? (These patterns find every one on a line, so test() would remember where it stopped.)
export const seen = (re, line) => line.search(re) >= 0;

// The nth amount printed after the label on its own line. A pay stub prints this period first and the year so far
// second, so nth 0 is this period. A later amount only counts when it stands right beside the one before it: with
// words in between it belongs to another label (two columns side by side). Gives { v, line } or null.
export function after(lines, label, { nth = 0, loose = false, skip = null } = {}) {
  for (const line of lines) {
    const m = label.exec(line);
    if (!m || (skip && skip.test(line))) continue;
    const rest = line.slice(m.index + m[0].length),
      found = [...rest.matchAll(loose ? LOOSE : CENTS)],
      beside = found
        .slice(1, nth + 1)
        .every((x, n) => !/[a-z]/i.test(rest.slice(found[n].index + found[n][0].length, x.index)));
    if (found[nth] != null && beside) return { v: num(found[nth][0]), line };
  }
  return null;
}
// A percent printed after the label (24.99%), as a share (0.2499).
export function percentAfter(lines, label) {
  for (const line of lines) {
    const m = label.exec(line),
      p = m && /(\d{1,2}(?:\.\d{1,3})?)\s?%/.exec(line.slice(m.index + m[0].length));
    if (p) return { v: Math.round(+p[1] * 1000) / 100000, line };
  }
  return null;
}
// The last 4 digits printed after the word account, card or loan. A number in groups (600412-778-0931) gives the
// last 4 of the whole number; 4 digits that start an amount (2500.00) are not an account.
export function last4(lines) {
  for (const line of lines) {
    const m = /\b(?:account|acct|card|loan)\b[^\d\n]{0,30}?((?:\d+[- ])*\d{4})(?!\d|[.,]\d|[- ]\d{4}\b)/i.exec(line);
    if (m) return { v: m[1].slice(-4), line };
  }
  return null;
}
// Labels on one line and their amounts on the line under it, in the same order (a statement printed as boxes).
// cells: [k or null, label, '$' (when left out) or '%']. Only when the line under has as many amounts as the line has
// labels of that kind: a count that does not fit is left alone. row: which of the two lines under is meant (a stub
// prints one for this period and one for the year so far); left out, the line right under. Gives { k: { v, line } }.
export const PCT = /\d{1,2}(?:\.\d{1,3})?\s?%/g,
  BOXED = /\$\d[\d,]*(?:\.\d{2})?|(?<![\w.])\d[\d,]*\.\d{2}(?!\d)/g;
export function under(lines, cells, row = null) {
  const out = {};
  lines.forEach((line, i) => {
    const below = lines.slice(i + 1, i + (row ? 3 : 2)).find(row ?? Boolean) ?? '';
    if (seen(PCT, line) || seen(BOXED, line) || !below) return;
    const names = cells
      .map(([k, re, unit = '$']) => ({ k, unit, at: re.exec(line)?.index ?? -1 }))
      .filter(x => x.at >= 0)
      .sort((a, b) => a.at - b.at);
    for (const unit of ['$', '%']) {
      const mine = names.filter(x => x.unit === unit),
        vals = unit === '%' ? (below.match(PCT) ?? []) : (below.replace(PCT, ' ').match(BOXED) ?? []);
      if (mine.length !== vals.length) continue;
      mine.forEach((x, n) => {
        if (x.k)
          out[x.k] ??= {
            v: unit === '%' ? Math.round(parseFloat(vals[n]) * 1000) / 100000 : num(vals[n]),
            line: below,
          };
      });
    }
  });
  return out;
}
// The first of several ways to print the same thing.
export const first = (lines, labels, opt) => labels.reduce((got, re) => got ?? after(lines, re, opt), null);
// What was found, as the list a reader gives back. found: { k: { v, line } or null }.
export const listOf = found =>
  Object.entries(found)
    .filter(([, x]) => x && x.v != null && !Number.isNaN(x.v))
    .map(([k, x]) => ({ k, v: x.v, line: x.line }));
export const has = (lines, re) => lines.find(l => re.test(l)) ?? null;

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
  // The label on one line (PAY FREQUENCY) and the word on the line under it (Bi-Weekly).
  for (const [i, label] of lines.entries())
    if (/\b(?:frequency|pay (?:cycle|schedule))\b/i.test(label))
      for (const [v, re] of RHYTHM) if (re.test(lines[i + 1] ?? '')) return { v, line: lines[i + 1] };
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

// A stub printed as a strip: the names on one line (GROSS FIT SS MED SIT 401K MED INS NET PAY) and the amounts under
// them in the same order, on a line for this period and often on one for the year so far (see under).
/** @type {[string | null, RegExp][]} */
const STRIP = [
  ['gross', /\b(?:total )?gross(?: pay| earnings)?\b/i],
  ['federal', /\b(?:fitw?|fed(?:eral)?(?: (?:income )?(?:tax|w\/?h|withholding))?)\b/i],
  ['ss', /\b(?:ss|oasdi|soc(?:ial)?\.? sec(?:urity)?)\b/i],
  ['medicare', /\bmed(?:icare)?\b(?! ins)/i],
  ['state', /\b(?:sitw?|state(?: (?:income )?tax)?)\b/i],
  ['k401', /\b401\s?\(?k\)?/i],
  ['health', /\b(?:med(?:ical)? ins\w*|health(?: ins\w*)?)\b/i],
  [null, /\btotal deductions\b/i],
  ['net', /\bnet (?:pay|check)\b/i],
];
const YEAR = /\b(?:ytd|year)\b/i,
  STRIP_YEAR = STRIP.map(([k, re]) => [k === 'gross' ? 'ytd_gross' : null, re]);

// A pay stub. This period's column comes before the year so far. A total line that prints the hours first (80.00
// 4,600.00 105,800.00) has three amounts side by side: this period is the second, the year so far the third.
const CITY = /\b(?:city|local|nyc|municipal|cit)\b[^\d]*?(?:tax|withholding|w\/h|res\w*)/i;
export function readStub(lines) {
  const gross = /\b(?:gross (?:pay|earnings|wages)|total gross|total earnings)\b/i,
    wide = after(lines, gross, { nth: 2 }),
    box = { ...under(lines, STRIP_YEAR, l => YEAR.test(l)), ...under(lines, STRIP, l => !YEAR.test(l)) };
  const read = {
    net: after(lines, /\b(?:net (?:pay|check|amount)|take[- ]home(?: pay)?)\b/i),
    every: rhythm(lines),
    gross: after(lines, gross, { nth: wide ? 1 : 0 }),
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
    ytd_gross: wide ?? after(lines, gross, { nth: 1 }),
  };
  return listOf(Object.fromEntries(Object.keys({ ...read, ...box }).map(k => [k, read[k] ?? box[k]])));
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
  // Box 12 printed as "12a Code D 12b Code W" with the amounts on the line under it, in the same order.
  lines.forEach((line, i) => {
    const codes = [...line.matchAll(/\b12[a-d]?\s+(?:[Cc]ode\s+)?([A-Z]{1,2})\b/g)].map(m => m[1]),
      below = seen(CENTS, line) ? [] : ((lines[i + 1] ?? '').match(CENTS) ?? []);
    if (codes.length && codes.length === below.length)
      codes.forEach((c, n) => {
        if (['D', 'AA', 'W', 'DD'].includes(c))
          found[`w2_12${c.toLowerCase()}`] ??= { v: num(below[n]), line: lines[i + 1] };
      });
  });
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

// Form 1040: the amount is the last number on the line, after the words of the line. A copy from tax software
// prints "Line 11 Adjusted gross income: 59,540." with its own short words.
/** @type {[string, string, RegExp][]} */
const LINES_1040 = [
  ['f_1a', '1a', /total amount from form\(s\) w-2|^\W*(?:line )?1a\b.*\bwages\b/i],
  ['f_11', '11', /this is your adjusted gross income|^\W*(?:line )?11\b.*adjusted gross income/i],
  ['f_12', '12', /standard deduction or itemized deductions|^\W*(?:line )?12\b.*(?:standard|itemized) deductions?/i],
  ['f_15', '15', /this is your taxable income|^\W*(?:line )?15\b.*taxable income/i],
  ['f_24', '24', /this is your total tax\b|^\W*(?:line )?24\b.*total tax\b/i],
  ['f_25d', '25d', /add lines 25a through 25c|^\W*(?:line )?25d\b.*\bwithheld\b/i],
  ['f_34', '34', /amount you overpaid|^\W*(?:line )?34\b.*\b(?:refund|overpaid)\b/i],
  ['f_37', '37', /amount you owe\b|^\W*(?:line )?37\b.*\bowe\b/i],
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
