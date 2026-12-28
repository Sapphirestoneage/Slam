// SPDX-License-Identifier: AGPL-3.0-only
// Next year's tax rules (js/math/tax/taxrules.js): the published 2027 figures laid over the 2026 rules, and the tax view
// that says, row by row, which is which. The figures were read off the IRS documents on Dec 26 2026 (Rev. Proc.
// 2026-35, Notice 2026-66, Publication 15-T for 2027); their sources are in data/reference-2026.json.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { REF } from '../js/math/core/ref.js';
import { PAY } from '../js/math/core/payref.js';
import { NEXT } from '../js/math/core/ref2027.js';
import { rulesOf, nextRules, saverMatch } from '../js/math/tax/taxrules.js';
import { taxOn } from '../js/math/tax/tax.js';
import { federalWithholding, rebuild } from '../js/math/tax/paycheck.js';
import { taxView, taxYears, taxInputs } from '../js/math/tax/taxview.js';
import { byBrackets } from '../js/math/shared/taxcore.js';
import { CLIENTS } from './clients.js';

const reference = JSON.parse(readFileSync(new URL('../../data/reference-2026.json', import.meta.url), 'utf8'));
const { build, next } = createRequire(import.meta.url)('../../tools/app_reference.cjs');
const plan = (id, a = {}, more = {}) => {
  const c = structuredClone(CLIENTS.find(x => x.id === id).plan);
  return { ...c, a: { ...c.a, ...a }, ...more };
};
const stub = { gross: 3000, every: 'two_weeks', place: 'none', pretax: { health: 60 } };
const two = { state: 'none', dependents: ['kids'], kids_n: 2 };
const rowOf = (v, line) => v.rows.find(r => r.line === line);
const ruleOf = (v, name) => v.rules.find(r => r.name.startsWith(name));
const STARTS = {
  single: [12800, 52025, 109125, 208325, 264550, 661375],
  joint: [25600, 104050, 218250, 416650, 529100, 793650],
  head: [18250, 69650, 109100, 208300, 264550, 661350],
};
const RATES = [0.12, 0.22, 0.24, 0.32, 0.35, 0.37];
const tableOf = filing => [[0, 0.1], ...STARTS[filing].map((from, i) => [from, RATES[i]])];

test('ref2027.js is exactly what the reference file gives, and this year’s rules are untouched', () => {
  assert.deepEqual(NEXT, JSON.parse(JSON.stringify(next(reference))));
  assert.deepEqual(rulesOf(REF.year), { ...REF, pay: PAY });
  assert.deepEqual(rulesOf(undefined).tax, REF.tax);
  assert.deepEqual(REF, JSON.parse(JSON.stringify(build(reference))));
  assert.equal(rulesOf(2027).year, 2027);
});

test('the 2027 figures are the ones on the IRS pages, each with its source', () => {
  const r = reference.rules2027,
    l = reference.limits2027;
  assert.deepEqual(r.standardDeduction, { single: 16600, joint: 33200, head: 24925 });
  for (const f of ['single', 'joint', 'head'])
    assert.deepEqual(
      r.brackets[f].map(b => b[0]),
      [0, ...STARTS[f]]
    );
  assert.deepEqual(r.ctc, { perChild: 2300, refundableMax: 1800 });
  assert.deepEqual(r.seniorExtra, { single: 2100, married: 1700 });
  assert.deepEqual(r.dependentStandard, { floor: 1400, add: 500 });
  assert.deepEqual(r.capitalGains.zeroTo, { single: 51050, joint: 102100, head: 68350 });
  assert.deepEqual(r.capitalGains.fifteenTo, { single: 563200, joint: 633600, head: 598400 });
  assert.deepEqual(r.loanInterest, { singleFrom: 90000, singleTo: 105000, jointFrom: 180000, jointTo: 210000 });
  assert.deepEqual(r.eitc.rows[0], [0, 8960, 685, 11210, 18730, 20164, 27684]);
  assert.deepEqual(r.eitc.rows[3], [3, 18880, 8496, 24660, 32170, 65002, 72512]);
  assert.deepEqual(r.saversCredit.single, [25000, 27000, 41500]);
  assert.deepEqual(r.saversCredit.head, [37500, 40500, 62250]);
  assert.deepEqual(r.saversCredit.joint, [50000, 54000, 83000]);
  assert.equal(r.saversCredit.retirementContributions, false);
  assert.deepEqual(r.iraDeduction.covered, { single: [83000, 93000], joint: [133000, 153000] });
  assert.deepEqual(r.withholding, { line1gJoint: 12900, line1gOther: 8600 });
  assert.deepEqual([r.socialSecurityWageBase, r.earningsTestExempt], [192300, 25560]);
  assert.match(
    r.taxSource,
    /Rev\. Proc\. 2026-35.*irs\.gov.*IR-2026-133, Nov\. 5 2026.*Read on irs\.gov on Dec 26 2026/
  );
  assert.match(r.saversSource, /Notice 2026-66.*Saver's Match contributions under section 6433.*IR-2026-148/);
  assert.match(r.withholdingSource, /Publication 15-T \(2027\).*Dec 2 2026/);
  assert.match(
    r.socialSecuritySource,
    /Publication 15 \(2027\).*Dec 8 2026.*ssa\.gov would not open from here, not checked/
  );
  assert.deepEqual([l.k401, l.k401CatchUp, l.k401CatchUpHigher, l.ira, l.iraCatchUp], [25500, 8500, 11750, 7500, 1100]);
  const R = rulesOf(2027);
  assert.deepEqual(R.limits.k401, { base: 25500, catchUp50: 8500, catchUp60to63: 11750 });
  assert.deepEqual([R.limits.rothIncome, R.limits.rothIncomeTo], [NEXT.limits.rothIncome, NEXT.limits.rothIncomeTo]);
  assert.deepEqual(NEXT.limits.rothIncomeTo, { single: 173000, joint: 260000 });
  assert.deepEqual(R.limits.hsa, { self: 4500, family: 9000, catchUp55: 1000 });
  assert.equal(R.socialSecurity.earningsTest.exempt, 25560);
  assert.equal(R.socialSecurity.earningsTest.held, REF.socialSecurity.earningsTest.held);
  assert.equal(REF.socialSecurity.earningsTest.exempt, 24480);
});

test('next year for a single and a joint filer: the 2027 deduction, brackets, Child Tax Credit and pay limit', () => {
  for (const filing of ['single', 'joint']) {
    const y = taxYears(plan('cards', { ...two, filing }, { pay: { ...stub, filing } })),
      v = y.then,
      std = { single: 16600, joint: 33200 }[filing];
    assert.equal(v.year, 2027);
    assert.equal(v.rulesYear, 2027);
    assert.equal(rowOf(v, '12').v, -std);
    assert.equal(rowOf(v, '15').v, rowOf(v, '11').v - std);
    // The tax is the 2027 table's, to the cent, and the room left runs to a 2027 bracket start.
    const table = tableOf(filing),
      taxable = rowOf(v, '15').v;
    assert.ok(Math.abs(rowOf(v, '16').v - byBrackets(taxable, table).tax) < 0.005);
    assert.match(rowOf(v, '16').how, /through the 2027 brackets/);
    assert.equal(v.marginal.v, byBrackets(taxable, table).marginal);
    assert.equal(v.room.v, table.find(([from]) => from > taxable)[0] - taxable);
    assert.ok(Math.abs(v.effective.v - Math.max(0, v.t.federal) / rowOf(v, '11').v) < 1e-12);
    // Two children: 2,300 each.
    assert.equal(rowOf(v, '19').v, -4600);
    assert.match(rowOf(v, '19').how, /\$2,300/);
    for (const name of ['Standard deduction', 'Bracket starts', 'Child Tax Credit', 'Social Security pay limit'])
      assert.equal(ruleOf(v, name).mark, '2027', name);
    assert.equal(ruleOf(v, 'Standard deduction').v, `$${std.toLocaleString('en-US')}`);
    assert.match(
      ruleOf(v, 'Bracket starts').v,
      new RegExp(`^12% from \\$${STARTS[filing][0].toLocaleString('en-US')},`)
    );
    assert.equal(ruleOf(v, 'Social Security pay limit').v, '$192,300');
    // This year is still the 2026 rules.
    assert.equal(rowOf(y.now, '12').v, -REF.tax.standardDeduction[filing]);
    assert.equal(rowOf(y.now, '19').v, -4400);
    assert.equal(y.now.rules, null);
    assert.match(rowOf(y.now, '16').how, /through the 2026 brackets/);
    assert.match(y.note, /uses the 2027 numbers that are published.*"2026 rule"/);
  }
});

test('the Social Security pay limit next year is 192,300, for each person', () => {
  const rate = REF.tax.socialSecurityRate;
  assert.equal(taxOn({ gross: 300000 }).parts.socialSecurity, 184500 * rate);
  assert.equal(taxOn({ gross: 300000, rulesYear: 2027 }).parts.socialSecurity, 192300 * rate);
  assert.equal(
    taxOn({ gross: 500000, filing: 'joint', second: 0.5, rulesYear: 2027 }).parts.socialSecurity,
    2 * 192300 * rate
  );
  // In the view: a single and a joint filer whose paycheck is over the limit.
  for (const filing of ['single', 'joint']) {
    const pay = { gross: 20000, every: 'month', filing, place: 'none' },
      y = taxYears(plan('cards', { filing, state: 'none' }, { pay }));
    assert.equal(y.now.t.parts.socialSecurity, 184500 * rate);
    assert.equal(y.then.t.parts.socialSecurity, 192300 * rate);
  }
});

test('next year gives no saver’s credit on 401(k) or IRA money, and names the Saver’s Match with no amount', () => {
  // Taxed pay of 24,000 with 2,000 saved: this year the credit is half of it, held to the income tax there is.
  const a = { gross: 24000, saved: 2000 },
    now = taxOn(a);
  assert.ok(now.credits.saver > 0);
  assert.equal(now.credits.saver, Math.min(1000, now.federalBefore));
  assert.equal(taxOn({ ...a, rulesYear: 2027 }).credits.saver, 0);
  // In the view: the credit row is there this year and gone next year, where the match is named.
  const p = plan('cards', { filing: 'single', state: 'none', retire_monthly: 150 }, { pay: { ...stub, gross: 1100 } }),
    y = taxYears(p),
    named = r => /Saver/.test(r.name);
  assert.ok(y.now.rows.find(named).v < 0);
  assert.equal(y.now.match, null);
  assert.equal(y.then.rows.find(named), undefined);
  assert.deepEqual(y.then.match, saverMatch());
  assert.equal(y.then.match.amt, 'Not worked out yet');
  assert.match(y.then.match.note, /up to 50% of the first \$2,000 .* paid into the account, not taken off your tax/);
  assert.match(y.then.match.note, /does not work the amount out yet/);
  assert.match(y.then.match.how, /Notice 2026-66, footnote 2\. IRS news release IR-2026-148, Dec\. 3, 2026/);
  assert.ok(!/\u2014/.test(y.then.match.note + y.then.match.how));
  assert.equal(ruleOf(y.then, 'Saver’s credit').v, 'none: the Saver’s Match takes its place');
  // Nothing put in retirement accounts: no match row either.
  assert.equal(taxView(plan('cards', { filing: 'single', state: 'none', retire_monthly: 0 }), true).match, null);
});

test('head of household next year: the 2027 standard deduction and the 2027 head of household brackets', () => {
  const v = taxView(plan('cards', { ...two, filing: 'head' }, { pay: { ...stub, filing: 'head' } }), true),
    taxable = rowOf(v, '15').v;
  assert.equal(rowOf(v, '12').v, -24925);
  assert.equal(ruleOf(v, 'Bracket starts').mark, '2027');
  assert.match(ruleOf(v, 'Bracket starts').v, /^12% from \$18,250, 22% from \$69,650,/);
  assert.ok(Math.abs(rowOf(v, '16').v - byBrackets(taxable, tableOf('head')).tax) < 0.005);
  assert.match(rowOf(v, '16').how, /through the 2027 brackets for Head of household\.$/);
  assert.equal(v.room.v, 69650 - taxable);
  assert.equal(rowOf(v, '19').v, -4600);
  // The 2026 table is still this year's.
  assert.deepEqual(REF.tax.brackets.head[1], [17700, 0.12]);
});

test('the other 2027 figures the tax math reads: 65, a dependent, gains, loan interest, the earned income credit', () => {
  const at = (a, rulesYear) => taxOn({ ...a, rulesYear });
  // 65: the extra standard deduction, 2,100 unmarried and 1,700 each spouse.
  assert.equal(at({ gross: 60000, age: 66 }, 2027).deduction.standard, 16600 + 2100);
  assert.equal(at({ gross: 60000, age: 66 }).deduction.standard, 16100 + 2050);
  assert.equal(
    at({ gross: 90000, filing: 'joint', age: 66, partnerAge: 67 }, 2027).deduction.standard,
    33200 + 2 * 1700
  );
  // A dependent with no earnings and other income: 1,400 next year, 1,350 this year.
  const kid = { gross: 5000, unearned: 5000, wages: false, dependent: true };
  assert.equal(at(kid, 2027).deduction.standard, 1400);
  assert.equal(at(kid).deduction.standard, 1350);
  assert.equal(at({ gross: 3000, dependent: true }, 2027).deduction.standard, 3500);
  // Long-term gains with no other income: 0% up to 51,050 of taxable income, then 15%.
  const gains = { gross: 0, wages: false, gains: 16600 + 51050 + 1000 };
  assert.ok(Math.abs(at(gains, 2027).federalBefore - 150) < 1e-9);
  assert.ok(Math.abs(at({ ...gains, gains: 16100 + 49450 + 1000 }).federalBefore - 150) < 1e-9);
  // Student loan interest: all of it under 90,000, half at 97,500, none from 105,000.
  const loan = { loanInterest: 2500 };
  assert.equal(at({ ...loan, gross: 90000 }, 2027).deduction.loanInterest, 2500);
  assert.equal(at({ ...loan, gross: 97500 }, 2027).deduction.loanInterest, 1250);
  assert.equal(at({ ...loan, gross: 105000 }, 2027).deduction.loanInterest, 0);
  assert.ok(Math.abs(at({ ...loan, gross: 90000 }).deduction.loanInterest - 2500 * (2 / 3)) < 1e-9);
  // The earned income credit: the most with three children, and the last dollar of it with none.
  assert.equal(at({ gross: 20000, kids: 3 }, 2027).credits.earnedFederal, 8496);
  assert.equal(at({ gross: 20000, kids: 3 }).credits.earnedFederal, 8231);
  assert.equal(at({ gross: 9000, age: 30 }, 2027).credits.earnedFederal, 685);
  assert.equal(at({ gross: 20164, age: 30 }, 2027).credits.earnedFederal, 0);
  // New York adds its share (a state rule, still 2026) to the 2027 federal credit.
  const ny = at({ gross: 20000, kids: 3, place: 'NY' }, 2027).credits;
  assert.ok(Math.abs(ny.earned - 8496 * (1 + REF.tax.eitc.nyShare)) < 1e-9);
  // Business profit: counted in full up to 208,300 of taxable income (201,775 this year).
  const biz = { gross: 238000, selfEmployed: true };
  assert.ok(at(biz, 2027).deduction.business > 0);
  assert.equal(at(biz).deduction.business, 0);
});

test('a traditional IRA next year comes off by the 2027 range, and the paycheck holds back by the 2027 tables', () => {
  // 88,000 of pay, a plan at work: the 2027 range is 83,000 to 93,000 (half), the 2026 one 81,000 to 91,000.
  const pay = { gross: 88000 / 12, every: 'month', filing: 'single', place: 'none' },
    p = plan('cards', { filing: 'single', state: 'none', retire_monthly: 100 }, { pay, taxx: { ira: 4000 } }),
    y = taxYears(p),
    ira = v => v.rows.find(r => r.name === 'Traditional IRA').v;
  assert.ok(Math.abs(ira(y.now) + 4000 * 0.3) < 0.01);
  assert.ok(Math.abs(ira(y.then) + 4000 * 0.5) < 0.01);
  // Tax taken from pay: twelve paychecks by each year's own standard deduction and brackets.
  const held = rulesYear =>
    federalWithholding({ taxable: 88000 / 12, every: 'month', filing: 'single', rulesYear }).v * 12;
  assert.ok(Math.abs(-rowOf(y.now, '25').v - held()) < 0.01);
  assert.ok(Math.abs(-rowOf(y.then, '25').v - held(2027)) < 0.01);
  assert.ok(held(2027) < held());
  assert.match(federalWithholding({ taxable: 5000, every: 'month', rulesYear: 2027 }).how, /2027 brackets.*15-T, 2027/);
  assert.match(federalWithholding({ taxable: 5000, every: 'month' }).how, /2026 brackets.*15-T, 2026/);
  // The Social Security line of a paycheck stops at the year's own pay limit.
  const big = { gross: 190000, every: 'month', filing: 'single', place: 'none', ytdPayroll: 0 },
    ss = i => -rebuild(i).lines.find(l => l.id === 'ss').v;
  assert.equal(ss(big), 184500 * REF.tax.socialSecurityRate);
  assert.equal(ss({ ...big, rulesYear: 2027 }), 190000 * REF.tax.socialSecurityRate);
});

// IRS Publication 15-T (2027), page 11, "2027 Percentage Method Tables for Automated Payroll Systems", copied row by
// row: [at least (A), tentative amount (C), percentage (D)]. https://www.irs.gov/pub/irs-pdf/p15t.pdf, Dec 2, 2026.
const P15T = {
  standard: {
    joint:
      '0 0 0|20300 0 10|45900 2560 12|124350 11974 22|238550 37098 24|436950 84714 32|549400 120698 35|813950 213290.5 37',
    single:
      '0 0 0|8000 0 10|20800 1280 12|60025 5987 22|117125 18549 24|216325 42357 32|272550 60349 35|669375 199237.75 37',
    head: '0 0 0|16325 0 10|34575 1825 12|85975 7993 22|125425 16672 24|224625 40480 32|280875 58480 35|677675 197360 37',
  },
  step2: {
    joint:
      '0 0 0|16600 0 10|29400 1280 12|68625 5987 22|125725 18549 24|224925 42357 32|281150 60349 35|413425 106645.25 37',
    single:
      '0 0 0|8300 0 10|14700 640 12|34313 2993.5 22|62863 9274.5 24|112463 21178.5 32|140575 30174.5 35|338988 99618.88 37',
    head: '0 0 0|12463 0 10|21588 912.5 12|47288 3996.5 22|67013 8336 24|116613 20240 32|144738 29240 35|343138 98680 37',
  },
};
// The same page of the 2026 edition (https://www.irs.gov/pub/irs-prior/p15t--2026.pdf), the Step 2 tables.
const P15T_2026 = {
  joint:
    '0 0 0|16100 0 10|28500 1240 12|66500 5800 22|121800 17966 24|217875 41024 32|272325 58448 35|400450 103291.75 37',
  single: '0 0 0|8050 0 10|14250 620 12|33250 2900 22|60900 8983 24|108938 20512 32|136163 29224 35|328350 96489.63 37',
  head: '0 0 0|12075 0 10|20925 885 12|45800 3870 22|64925 8077.5 24|112950 19603.5 32|140175 28315.5 35|332375 95585.5 37',
};
// Every printed row, at its first dollar and partway up: the rule's amount for the year against the table's, to the
// cent. The table starts from pay less line 1g (nothing when the Step 2 box is ticked); the rule takes the pay.
function rowsMatch(table, { filing, step2, line1g = 0, rulesYear }) {
  let n = 0;
  for (const row of table.split('|')) {
    const [A, C, D] = row.split(' ').map(Number);
    for (const more of [0, 1234.56]) {
      const want = C + (D / 100) * more,
        taxable = (A + more + line1g) / 12,
        got = federalWithholding({ taxable, every: 'month', filing, w4: { step2 }, rulesYear });
      assert.ok(
        Math.abs(got.yearly - want) < 0.00501,
        `${rulesYear ?? 2026} ${filing} from ${A}: ${got.yearly}, ${want}`
      );
      assert.equal(got.v, Math.round((got.yearly / 12) * 100) / 100);
    }
    n++;
  }
  return n;
}

test('the withholding rule gives every row of the tables of Publication 15-T, 2027 and 2026, to the cent', () => {
  const g = NEXT.pay.withholding;
  let rows = 0;
  for (const filing of ['single', 'joint', 'head']) {
    const line1g = filing === 'joint' ? g.line1gJoint : g.line1gOther;
    rows += rowsMatch(P15T.standard[filing], { filing, step2: false, line1g, rulesYear: 2027 });
    rows += rowsMatch(P15T.step2[filing], { filing, step2: true, rulesYear: 2027 });
  }
  assert.equal(rows, 48);
  // This year's Step 2 rows round a half-dollar edge up the same way ($108,938, $136,163 for single).
  let old = 0;
  for (const filing of ['single', 'joint', 'head']) old += rowsMatch(P15T_2026[filing], { filing, step2: true });
  assert.equal(old, 24);
  // Half a dollar under a printed edge is still the row below: single 2027, $34,312.75 is taxed at 12%.
  const under = federalWithholding({ taxable: 34312.75 / 12, every: 'month', w4: { step2: true }, rulesYear: 2027 });
  assert.ok(Math.abs(under.yearly - (640 + 0.12 * (34312.75 - 14700))) < 0.005);
  // The same rule with this year's set still starts at this year's standard deduction.
  assert.equal(federalWithholding({ taxable: 16100 / 12, every: 'month' }).v, 0);
  assert.ok(federalWithholding({ taxable: 16700 / 12, every: 'month' }).v > 0);
  assert.equal(federalWithholding({ taxable: 16600 / 12, every: 'month', rulesYear: 2027 }).v, 0);
});

test('every row of next year’s rules says 2027 or "2026 rule", and what has no 2027 figure stays a 2026 rule', () => {
  const OLD = [
      'Limit on state',
      'Care credit and education',
      'Other state and city tax',
      'Premium credit',
      'Medicare Part B',
      'Every other',
    ],
    NEW = [
      'New York State rates',
      'Extra deduction at 65',
      'Earned income credit',
      'Tax taken from each paycheck',
      'IRA limit',
      '401(k) limit',
      'HSA limit',
    ];
  for (const filing of ['single', 'joint', 'head']) {
    const rows = nextRules(filing),
      markOf = name => rows.find(r => r.name.startsWith(name)).mark;
    for (const r of rows) {
      assert.ok(r.mark === '2027' || r.mark === '2026 rule', r.name);
      assert.ok(!/\u2014/.test(r.name + r.v));
    }
    for (const name of OLD) assert.equal(markOf(name), '2026 rule', name);
    for (const name of NEW) assert.equal(markOf(name), '2027', name);
    assert.equal(rows.filter(r => r.mark === '2026 rule').length, OLD.length);
  }
  const vOf = (filing, name) => nextRules(filing).find(r => r.name.startsWith(name)).v;
  assert.equal(vOf('joint', 'Roth'), '$250,000 to $260,000');
  // The notice gives one Roth range for singles and heads of household.
  assert.equal(vOf('head', 'Roth'), '$158,000 to $173,000');
  assert.equal(vOf('single', '401'), '$25,500, and $8,500 more from 50 ($11,750 at 60 to 63)');
  assert.equal(vOf('joint', 'Extra deduction'), '$1,700');
  assert.equal(vOf('head', 'Long-term gains'), '0% up to $68,350, 15% up to $598,400');
  assert.equal(vOf('joint', 'Traditional IRA'), '$133,000 to $153,000');
  assert.equal(vOf('single', 'Earnings limit'), '$25,560, not confirmed yet');
  assert.equal(vOf('single', 'Medicare Part B'), '$202.90');
  // No 2027 figure: the care credit and New York City's tax work out the same under both years' rules. New York
  // State's five lower rates are a tenth of a point lower: 0.1% of the 51,000 taxed (60,000 less 8,000 less 1,000).
  const a = { gross: 60000, care: 4000, careKids: 1, kids: 1, place: 'NYC', age: 30 },
    now = taxOn(a),
    then = taxOn({ ...a, rulesYear: 2027 });
  assert.equal(then.credits.care, now.credits.care);
  assert.equal(then.parts.cityTax, now.parts.cityTax);
  assert.ok(Math.abs(now.parts.stateTax - then.parts.stateTax - 51) < 0.005);
  assert.deepEqual(rulesOf(2027).tax.care, REF.tax.care);
  assert.equal(rulesOf(2027).tax.saltCap, REF.tax.saltCap);
  assert.deepEqual(rulesOf(2027).pay.premium, PAY.premium);
  assert.deepEqual(rulesOf(2027).tax.NY, { ...REF.tax.NY, brackets: reference.rules2027.state.NY.brackets });
});

test('this year is worked out by the 2026 rules for every household, and only next year moves', () => {
  for (const c of CLIENTS)
    for (const filing of ['single', 'joint', 'head']) {
      const p = plan(c.id, { filing, state: 'NY' }),
        v = taxView(p);
      if (!v) continue;
      assert.equal(v.rulesYear, REF.year, c.id);
      // The same tax as taxOn gives with no rules year named, to the cent.
      const { rulesYear, ...args } = taxInputs(p).args;
      assert.equal(rulesYear, REF.year);
      assert.deepEqual(taxOn(args), v.t, `${c.id} ${filing}`);
      const then = taxView(p, true);
      for (const r of then.rows) assert.ok(r.q ? r.v === null : Number.isFinite(r.v), `${c.id} ${r.name}`);
      assert.equal(then.rules.length, nextRules(filing).length);
    }
});
