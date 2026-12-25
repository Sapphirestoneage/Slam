// SPDX-License-Identifier: AGPL-3.0-only
// The paycheck rebuilder. It builds one pay stub line by line from what the person tells us (gross pay, how often,
// state, filing status, the W-4, and each line taken before and after tax), compares it with the real stub, and
// projects the year: the W-2 boxes, and a refund or an amount owed.
// No tax rule is written here. The brackets, the standard deduction, Social Security, Medicare and state tax all
// come from tax.js and ref.js. The rules that are only about paychecks (how a W-4 is read, which lines lower which
// tax, the state programs) are data: app/data/payroll-2026.json, with a source and a date for each. Pure.
import { REF } from './ref.js?v=59740305';
import { PAY } from './payref.js?v=59740305';
import { byBrackets } from './shared/taxcore.js?v=59740305';
import { taxOn } from './tax.js?v=59740305';
import { money, pct } from './fmt.js?v=59740305';

export const PERIODS = PAY.periods;
export const PRETAX = PAY.pretax.lines;
export const AFTER = PAY.pretax.afterTax;
// A stub line counts as off when it differs by more than this many dollars.
export const OFF_BY = 5;

const sum = list => list.reduce((n, x) => n + (x || 0), 0);
const cents = n => Math.round(n * 100) / 100;

// The pre-tax lines of one paycheck, added up two ways: what lowers income tax, and what lowers payroll tax.
function pretaxOf(pretax = {}) {
  const ids = Object.keys(PRETAX);
  return {
    income: sum(ids.filter(id => PRETAX[id].income).map(id => pretax[id])),
    payroll: sum(ids.filter(id => PRETAX[id].payroll).map(id => pretax[id])),
  };
}

// Federal income tax for one paycheck, the way IRS Publication 15-T says (Worksheet 1A). taxable: the pay of one
// paycheck that income tax is taken from. w4: { step2, step3, a, b, c } from a Form W-4 of 2020 or later.
/** @param {{taxable: number, every: string, filing?: string, w4?: any}} i */
export function federalWithholding({ taxable, every, filing = 'single', w4 = {} }) {
  const n = PERIODS[every] ?? 26,
    year = taxable * n + (w4.a ?? 0) - (w4.b ?? 0),
    t = REF.tax;
  // A ticked Step 2 box: a couple is taxed by the single table, and everyone else by half of their own table.
  const joint2 = w4.step2 && filing === 'joint',
    half = w4.step2 && !joint2,
    table = joint2 ? 'single' : filing,
    standard = t.standardDeduction[table] / (half ? PAY.withholding.step2Halves : 1),
    over = Math.max(0, year - standard),
    tax = half ? byBrackets(over * 2, t.brackets[table]).tax / 2 : byBrackets(over, t.brackets[table]).tax,
    each = Math.max(0, tax - (w4.step3 ?? 0)) / n + (w4.c ?? 0);
  return {
    v: cents(each),
    how:
      `${money(taxable)} of this paycheck is taxed. Times ${n} paychecks is ${money(year)} a year. ` +
      `Less the standard deduction the W-4 counts (${money(standard)}) leaves ${money(over)}, ` +
      `and the ${REF.year} brackets take ${money(tax)} of that` +
      `${w4.step3 ? `, less ${money(w4.step3)} from Step 3 of the W-4` : ''}. ` +
      `Spread over ${n} paychecks${w4.c ? `, plus the extra ${money(w4.c)} from Step 4(c)` : ''}: ${money(each)}. ` +
      `(IRS Publication 15-T, ${REF.year}.)`,
  };
}

// One paycheck, line by line. i:
//   gross, every ('week', 'two_weeks', 'twice', 'month'), filing, place ('NYC', 'NY', 'none', 'other'), stateRate,
//   works (the state the job is in, for its programs: 'NY', 'CA' or null), w4, pretax { k401, hsa, ... },
//   after { roth401k, garnishment, other }, and so far this year at this job: ytdPayroll (pay that Social Security
//   was already taken from) and ytdProgram (what each state program already took, by id).
// Gives back lines [{ id, name, v, how, group }], the net pay, and the two kinds of taxed pay.
/** @param {any} i */
export function rebuild(i) {
  const n = PERIODS[i.every] ?? 26,
    t = REF.tax,
    gross = i.gross ?? 0,
    off = pretaxOf(i.pretax),
    taxable = Math.max(0, gross - off.income),
    payrollPay = Math.max(0, gross - off.payroll),
    done = i.ytdPayroll ?? 0;
  const lines = [
    { id: 'gross', name: 'Gross pay', v: gross, group: 'pay', how: 'Your pay before anything comes out.' },
  ];
  for (const id of Object.keys(PRETAX))
    if (i.pretax?.[id] > 0)
      lines.push({
        id,
        name: PRETAX[id].name,
        v: -i.pretax[id],
        group: 'pretax',
        how: PRETAX[id].payroll
          ? 'Taken before tax. It lowers the pay that income tax, Social Security and Medicare are taken from.'
          : 'Taken before income tax. Social Security and Medicare are still taken from it.',
      });
  const fed = federalWithholding({ taxable, every: i.every, filing: i.filing, w4: i.w4 });
  lines.push({ id: 'federal', name: 'Federal income tax', v: -fed.v, group: 'tax', how: fed.how });
  // Social Security stops for the year at the wage limit. Medicare never stops, and adds 0.9% on high pay.
  const ssPay = Math.max(0, Math.min(payrollPay, t.socialSecurityWageBase - done)),
    ss = cents(ssPay * t.socialSecurityRate),
    extraPay = Math.max(0, done + payrollPay - Math.max(done, PAY.withholding.extraMedicareOver)),
    med = cents(payrollPay * t.medicareRate + extraPay * t.additionalMedicareRate);
  lines.push({
    id: 'ss',
    name: 'Social Security',
    v: -ss,
    group: 'tax',
    how:
      `${pct(t.socialSecurityRate, 1)} of ${money(ssPay)}. ` +
      (ssPay < payrollPay
        ? `It stops once your pay for the year passes ${money(t.socialSecurityWageBase)}.`
        : off.payroll > 0
          ? `That is your gross pay less the lines that are free of this tax (${money(off.payroll)}).`
          : 'That is your gross pay.'),
  });
  lines.push({
    id: 'medicare',
    name: 'Medicare',
    v: -med,
    group: 'tax',
    how:
      `${pct(t.medicareRate, 2)} of ${money(payrollPay)}` +
      (extraPay > 0
        ? `, plus ${pct(t.additionalMedicareRate, 1)} of the ${money(extraPay)} that is over ` +
          `${money(PAY.withholding.extraMedicareOver)} for the year.`
        : '.'),
  });
  // State and city income tax: a year of this pay through the state's own brackets (tax.js), spread over the
  // paychecks. A state's withholding tables can differ a little from its tax, so this line is an estimate.
  if (i.place && i.place !== 'none') {
    const year = taxOn({
        gross: gross * n,
        pretax: off.income * n,
        filing: i.filing ?? 'single',
        place: i.place,
        stateRate: i.stateRate ?? 0,
      }),
      state = cents(year.parts.stateTax / n),
      city = cents(year.parts.cityTax / n),
      note = 'A year of this pay through the brackets, spread over the paychecks. Payroll tables differ a little.';
    if (state > 0)
      lines.push({ id: 'state', name: 'State income tax', v: -state, group: 'tax', how: `${note}`, estimate: true });
    if (city > 0)
      lines.push({ id: 'city', name: 'City income tax', v: -city, group: 'tax', how: `${note}`, estimate: true });
  }
  // State programs (for example New York disability and Paid Family Leave), each with its own limit.
  const works = i.works === undefined ? (['NY', 'NYC'].includes(i.place) ? 'NY' : null) : i.works;
  for (const prog of PAY.statePrograms[works] ?? []) {
    const perCheck = prog.maxWeek != null ? (prog.maxWeek * 52) / n : Infinity,
      left = prog.maxYear != null ? Math.max(0, prog.maxYear - (i.ytdProgram?.[prog.id] ?? 0)) : Infinity,
      v = cents(Math.min(gross * prog.rate, perCheck, left));
    lines.push({
      id: prog.id,
      name: prog.name,
      v: -v,
      group: 'program',
      how:
        `${pct(prog.rate, 3)} of gross pay` +
        (prog.maxWeek != null ? `, at most ${`$${prog.maxWeek.toFixed(2)}`} a week.` : '') +
        (prog.maxYear != null ? `, at most ${`$${prog.maxYear.toFixed(2)}`} for the year.` : '') +
        (prog.maxWeek == null && prog.maxYear == null ? '.' : ''),
    });
  }
  for (const id of Object.keys(AFTER))
    if (i.after?.[id] > 0)
      lines.push({ id, name: AFTER[id].name, v: -i.after[id], group: 'after', how: 'Taken after tax.' });
  const net = cents(sum(lines.map(l => l.v)));
  return { lines, net, taxable, payrollPay, periods: n };
}

// Why a line of the real stub may differ from ours. One plain sentence for each line, by which way it is off.
const WHY = {
  federal: [
    'Your stub takes more. Your W-4 may ask for an extra amount, or the Step 2 box may be ticked.',
    'Your stub takes less. A line taken before tax may be missing here, or your W-4 counts children or deductions.',
  ],
  ss: [
    'Your stub takes more. One of the lines above may not be free of Social Security tax after all.',
    'Your stub takes less. A line taken before tax may be missing here, or your pay passed the limit for the year.',
  ],
  medicare: [
    'Your stub takes more. One of the lines above may not be free of Medicare tax, or your pay is over $200,000.',
    'Your stub takes less. A line taken before tax may be missing here.',
  ],
  state: [
    'Your stub takes more. Payroll tables for a state differ from its tax, or your state form asks for extra.',
    'Your stub takes less. Payroll tables for a state differ from its tax, or your state form counts allowances.',
  ],
  city: [
    'Your stub takes more. City payroll tables differ a little from the tax itself.',
    'Your stub takes less. City payroll tables differ a little from the tax itself, or the stub has no city line.',
  ],
  net: [
    'Your stub pays out more. A line here may not be on your stub, or one of the lines above is smaller there.',
    'Your stub pays out less. It may have a line that is not here yet: add it under "Other, after tax".',
  ],
};
const OTHER_WHY = [
  'Your stub shows more for this line. Check the amount you entered.',
  'Your stub shows less for this line. Check the amount you entered, or it reached its limit for the year.',
];

// Our stub next to the real one. stub: { federal, ss, medicare, state, city, sdi, pfl, net } as positive dollars,
// only the lines the person entered. A line off by more than $5 is flagged, with the likely reason.
/** @param {any} built @param {any} [stub] */
export function compare(built, stub = {}) {
  const rows = [];
  for (const id of Object.keys(stub)) {
    if (stub[id] == null) continue;
    const line = built.lines.find(l => l.id === id),
      ours = id === 'net' ? built.net : Math.abs(line?.v ?? 0),
      diff = cents(stub[id] - ours),
      flag = Math.abs(diff) > OFF_BY;
    rows.push({
      id,
      name: id === 'net' ? 'Net pay' : (line?.name ?? id),
      ours,
      theirs: stub[id],
      diff,
      flag,
      why: flag ? (WHY[id] ?? OTHER_WHY)[diff > 0 ? 0 : 1] : null,
    });
  }
  return { rows, flagged: rows.filter(r => r.flag).length, checked: rows.length };
}

// The year, from this paycheck. left: how many more paychecks like it this year (not set: a whole year of them).
// earlier: what this year already holds from before (an earlier job, or this job's year-to-date numbers):
//   { gross, box1, federal, payroll (pay Social Security was taken from), ss, medicare }.
// facts: what the plan knows for the tax of the year (tax.js taxFacts), so credits and deductions are counted.
// Gives back the W-2 boxes, the tax for the year, and the refund or the amount owed.
/** @param {any} i @param {any} [o] */
export function projectYear(i, o = {}) {
  const { left, earlier = {}, facts = {} } = o;
  const one = rebuild(i),
    n = left ?? one.periods,
    t = REF.tax,
    line = id => Math.abs(one.lines.find(l => l.id === id)?.v ?? 0),
    off = pretaxOf(i.pretax),
    gross = (i.gross ?? 0) * n + (earlier.gross ?? 0),
    payrollPay = one.payrollPay * n + (earlier.payroll ?? 0),
    ssPay = Math.min(payrollPay, t.socialSecurityWageBase),
    box1 = one.taxable * n + (earlier.box1 ?? 0),
    withheld = line('federal') * n + (earlier.federal ?? 0),
    // The extra Medicare an employer takes is on pay over $200,000 at that job; the tax itself goes by filing status.
    extraTaken = Math.max(0, payrollPay - PAY.withholding.extraMedicareOver) * t.additionalMedicareRate;
  const w2 = {
    box1: cents(box1),
    box2: cents(withheld),
    box3: cents(ssPay),
    box4: cents(ssPay * t.socialSecurityRate),
    box5: cents(payrollPay),
    box6: cents(payrollPay * t.medicareRate + extraTaken),
    box12: Object.fromEntries(
      [
        ...Object.keys(PRETAX).map(id => [PRETAX[id].box12, (i.pretax?.[id] ?? 0) * n]),
        ...Object.keys(AFTER).map(id => [AFTER[id].box12, (i.after?.[id] ?? 0) * n]),
      ].filter(([code, v]) => code && v > 0)
    ),
    box16: cents(box1),
    box17: cents(line('state') * n),
    box19: cents(line('city') * n),
  };
  const year = taxOn({
      ...facts,
      gross: gross + (facts.otherIncome ?? 0),
      unearned: facts.otherIncome ?? 0,
      pretax: gross - box1,
      ficaFree: gross - payrollPay,
      filing: i.filing ?? facts.filing ?? 'single',
      place: i.place ?? facts.place ?? 'none',
      stateRate: i.stateRate ?? facts.stateRate ?? 0,
    }),
    // Income tax after credits, plus any extra Medicare tax the employer did not take (or took too much of).
    due = year.federal + year.parts.extraMedicare - extraTaken,
    owed = cents(due - withheld);
  return {
    w2,
    paychecks: n,
    tax: cents(due),
    withheld: cents(withheld),
    owed,
    year,
    v: owed,
    how:
      `Tax for ${REF.year} on ${money(box1)} of taxed pay, after credits: ${money(due)}. ` +
      `Your paychecks hold back ${money(withheld)} over the year ` +
      `(${money(line('federal'))} each, ${n} of them${earlier.federal ? `, plus ${money(earlier.federal)} so far` : ''}). ` +
      (owed > 0
        ? `That leaves ${money(owed)} to pay with your return.`
        : `That is ${money(-owed)} more than the tax, so it comes back as a refund.`),
  };
}

// A year of pre-tax lines and gross pay as the tax view needs them, from one paycheck.
/** @param {any} i */
export function yearOf(i) {
  const n = PERIODS[i.every] ?? 26,
    off = pretaxOf(i.pretax);
  return {
    gross: (i.gross ?? 0) * n,
    pretax: off.income * n,
    ficaFree: off.payroll * n,
    roth: (i.after?.roth401k ?? 0) * n,
  };
}
