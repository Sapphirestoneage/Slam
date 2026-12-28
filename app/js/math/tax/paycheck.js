// SPDX-License-Identifier: AGPL-3.0-only
// The paycheck rebuilder. It builds one pay stub line by line from what the person tells us (gross pay, how often,
// state, filing status, the W-4, and each line taken before and after tax), compares it with the real stub, and
// projects the year: the W-2 boxes, and a refund or an amount owed.
// No tax rule is written here. The brackets, the standard deduction, Social Security, Medicare and state tax all
// come from tax.js and ref.js. The rules that are only about paychecks (how a W-4 is read, which lines lower which
// tax, the state programs) are data: app/data/payroll-2026.json, with a source and a date for each. Pure.
import { cents } from '../core/small.js?v=de841513';
import { REF } from '../core/ref.js?v=de841513';
import { rulesOf } from './taxrules.js?v=de841513';
import { PAY } from '../core/payref.js?v=de841513';
import { byBrackets } from '../shared/taxcore.js?v=de841513';
import { taxOn } from './tax.js?v=de841513';
import { money, pct } from '../core/fmt.js?v=de841513';

export const PERIODS = PAY.periods;
export const PRETAX = PAY.pretax.lines;
export const AFTER = PAY.pretax.afterTax;
// A stub line counts as off when it differs by more than this many dollars.
export const OFF_BY = 5;

const sum = list => list.reduce((n, x) => n + (x || 0), 0);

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
// rulesYear: the year whose standard deduction and brackets are used (taxrules.js): this year's unless asked.
/** @param {{taxable: number, every: string, filing?: string, w4?: any, rulesYear?: number}} i */
export function federalWithholding({ taxable, every, filing = 'single', w4 = {}, rulesYear }) {
  const n = PERIODS[every] ?? 26,
    year = taxable * n + (w4.a ?? 0) - (w4.b ?? 0),
    R = rulesOf(rulesYear),
    t = R.tax;
  // A ticked Step 2 box (two jobs in the household): half the standard deduction and half of every bracket. Where
  // half an edge ends in 50 cents, Publication 15-T prints the next whole dollar and payroll runs on the printed
  // table, so the edge is rounded up here: the tax at the edge, then the row's rate on the pay over the printed edge.
  const half = !!w4.step2,
    parts = half ? PAY.withholding.step2Halves : 1,
    standard = t.standardDeduction[filing] / parts,
    over = Math.max(0, year - standard),
    edge = b => Math.ceil(standard + b[0] / parts),
    row = half && t.brackets[filing].findLast(b => year >= edge(b)),
    tax = !half
      ? byBrackets(over, t.brackets[filing]).tax
      : row
        ? byBrackets(row[0], t.brackets[filing]).tax / parts + row[1] * (year - edge(row))
        : 0,
    each = Math.max(0, tax - (w4.step3 ?? 0)) / n + (w4.c ?? 0);
  return {
    v: cents(each),
    // The year's amount before Step 3, as the tables of Publication 15-T give it (the tests read it to the cent).
    yearly: tax,
    how:
      `${money(taxable)} of this paycheck is taxed. Times ${n} paychecks is ${money(year)} a year. ` +
      `Less the standard deduction the W-4 counts (${money(standard)}) leaves ${money(over)}, ` +
      `and the ${R.year} brackets take ${money(tax)} of that` +
      `${w4.step3 ? `, less ${money(w4.step3)} from Step 3 of the W-4` : ''}. ` +
      `Spread over ${n} paychecks${w4.c ? `, plus the extra ${money(w4.c)} from Step 4(c)` : ''}: ${money(each)}. ` +
      `(IRS Publication 15-T, ${R.year}.)`,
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
    t = rulesOf(i.rulesYear).tax,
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
  const fed = federalWithholding({ taxable, every: i.every, filing: i.filing, w4: i.w4, rulesYear: i.rulesYear });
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
  // A net pay that is off by what the lines marked above are off needs no hunt for a missing line.
  const net = rows.find(r => r.id === 'net'),
    marked = rows.filter(r => r.id !== 'net' && r.flag);
  if (net?.flag && marked.length && Math.abs(net.diff + sum(marked.map(r => r.diff))) <= OFF_BY)
    net.why = `Your stub pays out ${net.diff > 0 ? 'more' : 'less'}. The lines marked above add up to the difference.`;
  return { rows, flagged: rows.filter(r => r.flag).length, checked: rows.length };
}

// What "not a whole year of this paycheck" holds (p.taxx): left (paychecks still to come), earlier (this job so far
// this year, from the year-to-date column of a stub) and prior (a job left this year). The year uses them only once
// the set is complete, so a half-typed set never moves the answer. missing: what is still needed, by id.
/** @param {any} [x] */
export function yearSoFar(x = {}) {
  const has = g => !!g && ['gross', 'federal', 'box1', 'payroll', 'state'].some(k => g[k] != null),
    need = (g, name) => (has(g) ? ['gross', 'federal'].filter(k => g[k] == null).map(k => `${name}.${k}`) : []),
    started = x.left != null || has(x.earlier) || has(x.prior),
    missing = !started
      ? []
      : [
          ...(x.left == null ? ['left'] : []),
          ...(has(x.earlier) || has(x.prior) ? [] : ['some']),
          ...need(x.earlier, 'earlier'),
          ...need(x.prior, 'prior'),
        ],
    ready = started && !missing.length;
  return {
    started,
    ready,
    missing,
    use: ready ? { left: x.left, earlier: x.earlier ?? {}, prior: x.prior ?? {} } : {},
  };
}

// The pay of the year from one paycheck: n more like it, what this job already paid (earlier) and a job left this
// year (prior). A so-far number that was not given is this paycheck's own share of the so-far pay.
/** @param {any} i @param {any} [o] */
function yearPay(i, o = {}) {
  const { left, earlier = {}, prior = {} } = o;
  const one = rebuild(i),
    n = left ?? one.periods,
    // How many paychecks like this one the so-far pay comes to.
    k = i.gross > 0 ? (earlier.gross ?? 0) / i.gross : 0,
    jobPay = (i.gross ?? 0) * n + (earlier.gross ?? 0),
    jobBox1 = one.taxable * n + (earlier.box1 ?? one.taxable * k),
    jobPayroll = one.payrollPay * n + (earlier.payroll ?? one.payrollPay * k),
    gross = jobPay + (prior.gross ?? 0),
    box1 = jobBox1 + (prior.box1 ?? prior.gross ?? 0),
    payrollPay = jobPayroll + (prior.payroll ?? prior.gross ?? 0);
  return { one, n, k, jobBox1, jobPayroll, gross, box1, payrollPay };
}
/** The pay of a year as the tax of the year needs it. @param {any} i @param {any} [o] */
export function payOfYear(i, o) {
  const y = yearPay(i, o);
  return { gross: y.gross, pretax: y.gross - y.box1, ficaFree: y.gross - y.payrollPay };
}

// The year, from this paycheck. left: how many more paychecks like it this year (not set: a whole year of them).
// earlier: what this job already paid this year (the year-to-date column of a stub):
//   { gross, box1, federal, payroll (pay Social Security was taken from), state, city }.
// prior: a job left this year, from its last stub: { gross, box1, federal, payroll }.
// facts: what the plan knows for the tax of the year (tax.js taxFacts, and otherIncome), so credits and deductions
// are counted. A line of the real stub the person typed (i.stub: federal, state, city) is used in place of ours.
// Gives back the W-2 boxes of this job (every box a number for the year), the tax, and the refund or amount owed.
/** @param {any} i @param {any} [o] */
export function projectYear(i, o = {}) {
  const { earlier = {}, prior = {}, facts = {} } = o;
  const { one, n, k, jobBox1, jobPayroll, gross, box1, payrollPay } = yearPay(i, o),
    // The Social Security pay limit of the year asked for (i.rulesYear: next year in the tax view).
    t = rulesOf(i.rulesYear).tax,
    line = id => i.stub?.[id] ?? Math.abs(one.lines.find(l => l.id === id)?.v ?? 0),
    // A year of one line: the paychecks to come, plus what the year already holds (given, or this line's share).
    year = id => line(id) * n + (earlier[id] ?? line(id) * k),
    over = pay => Math.max(0, pay - PAY.withholding.extraMedicareOver) * t.additionalMedicareRate,
    ssPay = Math.min(jobPayroll, t.socialSecurityWageBase),
    held = line('federal') * n + (earlier.federal ?? 0),
    withheld = held + (prior.federal ?? 0),
    // The extra Medicare an employer takes is on pay over $200,000 at that job; the tax itself goes by filing status.
    extraTaken = over(jobPayroll) + over(prior.payroll ?? prior.gross ?? 0),
    other = facts.otherIncome ?? 0;
  const w2 = {
    box1: cents(jobBox1),
    box2: cents(held),
    box3: cents(ssPay),
    box4: cents(ssPay * t.socialSecurityRate),
    box5: cents(jobPayroll),
    box6: cents(jobPayroll * t.medicareRate + over(jobPayroll)),
    box12: Object.fromEntries(
      [
        ...Object.keys(PRETAX).map(id => [PRETAX[id].box12, (i.pretax?.[id] ?? 0) * (n + k)]),
        ...Object.keys(AFTER).map(id => [AFTER[id].box12, (i.after?.[id] ?? 0) * (n + k)]),
      ]
        .filter(([code, v]) => code && v > 0)
        .map(([code, v]) => [code, cents(v)])
    ),
    box16: cents(jobBox1),
    box17: cents(year('state')),
    box19: cents(year('city')),
  };
  const args = {
      ...facts,
      gross: gross + other,
      unearned: other,
      pretax: gross - box1,
      ficaFree: gross - payrollPay,
      filing: i.filing ?? facts.filing ?? 'single',
      place: i.place ?? facts.place ?? 'none',
      stateRate: i.stateRate ?? facts.stateRate ?? 0,
    },
    tax = taxOn(args),
    // Income tax after credits, plus any extra Medicare tax the employer did not take (or took too much of).
    due = tax.federal + tax.parts.extraMedicare - extraTaken,
    owed = cents(due - withheld),
    soFar = (earlier.federal ?? 0) + (prior.federal ?? 0);
  return {
    w2,
    paychecks: n,
    tax: cents(due),
    withheld: cents(withheld),
    extraTaken,
    owed,
    args,
    year: tax,
    // So-far lines nobody gave are this paycheck's share of the so-far pay: the screen marks them as estimates.
    shared: k > 0,
    v: owed,
    how:
      `Tax for ${REF.year} on ${money(box1)} of taxed pay` +
      `${other > 0 ? ` and ${money(other)} of other income` : ''}, after credits: ${money(due)}. ` +
      `Your paychecks hold back ${money(withheld)} over the year ` +
      `(${money(line('federal'))} each, ${n} of them${soFar ? `, plus ${money(soFar)} so far` : ''}). ` +
      (owed > 0
        ? `That leaves ${money(owed)} to pay with your return.`
        : `That is ${money(-owed)} more than the tax, so it comes back as a refund.`),
  };
}

// The take-home pay the plan runs on, next to this paycheck: the real stub's net pay when it was typed, or the
// rebuilt one. null when they are paid on a different rhythm or are within a few dollars.
/** @param {{planEvery?: string, planAmt?: number|null, every?: string, net: number, stubNet?: number|null}} i */
export function homeOffer({ planEvery, planAmt, every, net, stubNet }) {
  const v = Math.round(stubNet ?? net);
  if (!every || planEvery !== every || planAmt == null || Math.abs(planAmt - v) <= OFF_BY) return null;
  return { v, was: planAmt, real: stubNet != null };
}

// Amounts to tap for a line most people know as a share of pay: [dollars, words] for each percent.
export const shareTaps = (gross, pcts) =>
  gross > 0 ? pcts.map(pc => [Math.round((gross * pc) / 100), `${pc}%: ${money((gross * pc) / 100)}`]) : [];
