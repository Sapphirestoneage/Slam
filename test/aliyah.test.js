// Aliyah Math (aliyah.html, js/math/aliyah.js): US vs Israel, worked by hand from data/sources/israel-2026.json and
// data/reference-2026.json. Every expected number below is written out from the two files, not from the code.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { shekelOf } from '../js/math/shekel.js';
import { aliyahEstimates, aliyahGoals, aliyahLookUps, aliyahOf, aliyahGuesses, aliyahStart, aliyahLongRun, aliyahYears, usTaxAbroadOf, ilUsPaidInsuranceOf, olimPointsOf, ilIncomeTaxOf, ilNationalInsuranceOf, ALIYAH_SCENARIOS, ALIYAH_LINES } from '../js/math/aliyah.js';

const ref = JSON.parse(readFileSync(new URL('../data/reference-2026.json', import.meta.url)));
const il = JSON.parse(readFileSync(new URL('../data/sources/israel-2026.json', import.meta.url)));
const near = (a, b, tol = 0.005) => assert.ok(Math.abs(a - b) <= tol, `${a} is not ${b}`);
const same = { food: { us: 850, ilOfUs: 1 }, home: { us: 2305, ilOfUs: 1 }, move: { us: 670, ilOfUs: 1 }, health: { us: 565, ilOfUs: 1 }, rest: { us: 1195, ilOfUs: 1 } };

test('the data file still says what the hand work below assumes', () => {
  assert.deepEqual(il.incomeTax.bracketsMonthly.map(b => [b.upTo, b.rate]), [[7010, 0.10], [10060, 0.14], [19000, 0.20], [25100, 0.31], [46690, 0.35], [null, 0.47]]);
  assert.deepEqual(il.incomeTax.bracketsMonthly.slice(0, 5).map(b => b.upTo * 12), il.incomeTax.bracketsAnnual, 'the monthly bands times 12 are the yearly ones');
  assert.equal(il.creditPoints.valueAnnual, 2904); assert.equal(il.creditPoints.residentBase.man, 2.25); assert.equal(il.creditPoints.residentBase.woman, 2.75);
  assert.equal(il.nationalInsurance.reducedBandUpToMonthly, 7703); assert.equal(il.nationalInsurance.ceilingMonthly, 51910);
  assert.equal(il.nationalInsurance.employee.reduced.total, 0.0427); assert.equal(il.nationalInsurance.employee.full.total, 0.1217);
});

test('new immigrant credit points by year: 1, 3, 2.5, 1.5, 0.5, then none', () => {
  // months 1-12 at 1; 13-30 at 3; 31-42 at 2; 43-54 at 1. Year 3 is months 25-36: six at 3 and six at 2 = 30 / 12.
  assert.deepEqual([1, 2, 3, 4, 5, 6, 9].map(y => olimPointsOf(y, il)), [1, 3, 2.5, 1.5, 0.5, 0, 0]);
});

test('Israeli income tax on 15,000 shekels a month, by hand', () => {
  // 180,000 a year: 84,120 x 10% = 8,412; 36,600 x 14% = 5,124; 59,280 x 20% = 11,856. Total 25,392.
  // A man in his first year: 2.25 + 1 = 3.25 points x 2,904 = 9,438. Tax 15,954 a year, 1,329.50 a month.
  const t = ilIncomeTaxOf({ monthly: 15000, points: 3.25 }, il);
  assert.equal(t.whole, 25392); assert.equal(t.credit, 9438); assert.equal(t.tax, 15954); assert.equal(t.monthly, 1329.5); assert.equal(t.marginal, 0.2);
  // low pay: the credit is larger than the tax, and the tax stops at zero. 6,000 x 12 = 72,000 x 10% = 7,200 < 9,438.
  assert.equal(ilIncomeTaxOf({ monthly: 6000, points: 3.25 }, il).tax, 0);
  assert.ok(t.text.every(line => !line.includes(String.fromCharCode(8212))), 'no em dashes in the math');
});

test('the 0% rate: nothing under the ceiling, the usual bands above it', () => {
  // 15,000 a month is under every ceiling: no tax.
  assert.equal(ilIncomeTaxOf({ monthly: 15000, points: 3.25, zeroCeiling: 1000000 }, il).tax, 0);
  // 20,000 a month = 240,000 against the 2030 ceiling of 150,000: the 90,000 above it sits at 20% to 228,000 and 31%
  // after: 78,000 x 20% + 12,000 x 31% = 15,600 + 3,720 = 19,320. Less 9,438 of credit = 9,882.
  assert.equal(il.olimZeroRate.ceilingAnnual['2030'], 150000);
  near(ilIncomeTaxOf({ monthly: 20000, points: 3.25, zeroCeiling: 150000 }, il).tax, 9882);
});

test('the extra tax on high incomes, at the rate in the data', () => {
  // 70,000 a month = 840,000. Bands: 8,412 + 5,124 + 21,456 (107,280 x 20%) + 22,692 (73,200 x 31%) + 90,678 (259,080 x 35%)
  // + 131,468.40 (279,720 x 47%) = 279,830.40. No points. Extra: (840,000 - 721,560) x 3% = 3,553.20.
  const t = ilIncomeTaxOf({ monthly: 70000, points: 0 }, il);
  near(t.whole, 279830.4); near(t.surtax, 3553.2); near(t.tax, 283383.6);
});

test('National Insurance and health tax, salaried, by hand', () => {
  // 15,000: 7,703 x 4.27% = 328.9181; 7,297 x 12.17% = 888.0449. Total 1,216.963.
  near(ilNationalInsuranceOf({ monthly: 15000 }, il).total, 1216.963, 1e-6);
  // 5,000 is all in the reduced band: 213.50. Health part: 5,000 x 3.23% = 161.50.
  const low = ilNationalInsuranceOf({ monthly: 5000 }, il); near(low.total, 213.5, 1e-6); near(low.health, 161.5, 1e-6);
  // over the ceiling nothing more: 328.9181 + (51,910 - 7,703) x 12.17% = 328.9181 + 5,379.9919 = 5,708.91.
  near(ilNationalInsuranceOf({ monthly: 80000 }, il).total, 5708.91, 1e-6);
});

test('the faded US costs are the plan\'s level 1 and 2 lines, added up by group', () => {
  // Food 500 + 350. Accommodation 2,000 + 200 + 80 + 25. Transportation 200 + 200 + 60 + 130 + 80. Health 450 + 75 + 40.
  // Kids 800 + 200. The rest: 90 + 300 + 50 + 20 + 60 + 100 + 150 + 300 + 125.
  assert.deepEqual(aliyahGuesses(ref), { food: 850, home: 2305, move: 670, health: 565, kids: 1000, rest: 1195 });
  assert.deepEqual(ALIYAH_LINES.slice(0, 3).map(l => l[1]), ['Food', 'Accommodation', 'Transportation'], 'F.A.T. first');
  const s = aliyahStart({ checking: 400, savings: 9600 }, ref, il);
  assert.equal(s.savings, 10000); assert.equal(s.usGross, null, 'no pay on file, no guess'); assert.equal(s.windowFrom, 'Nov 5, 2025'); assert.equal(s.windowTo, 'Feb 10, 2027');
  assert.equal(s.spend.food, null, 'no US total, no US lines'); assert.deepEqual(s.ilSpend.food, { ils: 2300 }); assert.deepEqual(s.ilSpend.rest, { of: 1 });
  // 5,585 is the typical total with no children, so a total of 2,792.50 halves each line
  assert.equal(aliyahStart({ usSpend: 2792.5 }, ref, il).spend.food, 425);
  assert.equal(aliyahStart({}, ref, il).savings, null);
});

test('nothing is answered until the rate, the pay and every Israel cost are in', () => {
  assert.deepEqual(aliyahOf({}, ref, il).needs.slice(0, 2), ['the exchange rate', 'your US pay']);
  const r = aliyahOf({ rate: 3.5, usGross: 100000, scenario: 'salary', spend: { ...same, food: { us: 850 } } }, ref, il);
  assert.equal(r.ready, false); assert.deepEqual(r.needs, ['the Israeli salary', 'Food in Israel']);
  assert.deepEqual(ALIYAH_SCENARIOS.map(s => s[0]), ['remote', 'salary', 'part', 'partSide', 'none']);
});

test('an Israeli salary: $100,000 single in the US against 15,000 shekels a month at 3.5, by hand', () => {
  const r = aliyahOf({ rate: 3.5, usGross: 100000, scenario: 'salary', salary: 15000, spend: same, savings: 30000, moveCost: 2075 }, ref, il);
  // US: taxable 100,000 - 16,100 = 83,900. 12,400 x 10% + 38,000 x 12% + 33,500 x 22% = 1,240 + 4,560 + 7,370 = 13,170.
  // Social Security and Medicare 7.65% = 7,650. Tax 20,820 a year = 1,735 a month. Pay 8,333.33. Costs 5,585.
  near(r.us.tax, 1735); near(r.us.left, 100000 / 12 - 1735 - 5585); // 1,013.33
  // Israel: tax 1,329.50 + 1,216.963 = 2,546.463 shekels = 727.5609 dollars. Pay 15,000 / 3.5 = 4,285.7143.
  near(r.il.taxIls, 2546.463, 1e-6); near(r.il.left, 15000 / 3.5 - 2546.463 / 3.5 - 900 / 3.5 - 5585); // pension saving, 900 shekels, comes off too: -2,283.99
  near(r.diff, (15000 - 2546.463 - 900) / 3.5 - 5585 - (100000 / 12 - 1735 - 5585)); near(r.diffYear, r.diff * 12);
  assert.equal(Math.round(r.diff), -3297);
  // Savings: 30,000 / 5,585 = 5.37 months in the US. 27,925 after the move / 5,585 = 5 months in Israel.
  near(r.cushion.monthsUs, 30000 / 5585); assert.equal(r.cushion.monthsIl, 5); near(r.cushion.lasts, 27925 / 2283.9895, 1e-4); assert.equal(r.cushion.grows, null);
  // Pension: 6% of 15,000 = 900.
  assert.equal(r.pension, 900);
  assert.deepEqual(r.sections.map(s => s.letter).join(''), 'DAITE');
  assert.deepEqual(r.sections.at(-1).rows.map(x => x.key), ['food', 'home', 'arnona', 'move', 'health', 'rest']);
  for (const s of r.sections) for (const row of s.rows) assert.ok(row.math.length > 0, `${row.key} shows its math`);
  // What the data cannot price is said, never guessed.
  assert.deepEqual(r.notPriced.map(x => x.key), ['arnona']);
});

test('kosher changes the food figure on both sides, and only once a share is tapped', () => {
  const base = { rate: 4, usGross: 60000, scenario: 'none', spend: { ...same, food: { us: 1000, il: 3000 } } };
  const off = aliyahOf(base, ref, il), on = aliyahOf({ ...base, kosher: true, kosherUs: 0.2, kosherIl: 0.1 }, ref, il), blank = aliyahOf({ ...base, kosher: true }, ref, il);
  const food = r => r.sections.at(-1).rows[0];
  assert.equal(food(off).us, 1000); assert.equal(food(off).il, 750); // 3,000 shekels at 4
  near(food(on).us, 1200); near(food(on).il, 825); near(food(on).ilIls, 3300);
  assert.equal(food(blank).us, 1000, 'no share tapped: nothing added');
  assert.deepEqual(blank.notPriced.filter(x => x.key.startsWith('kosher')).map(x => x.key), ['kosherUs', 'kosherIl']);
});

test('keeping the US job: Israeli tax on the pay in shekels, or none when it is counted as foreign', () => {
  const x = { rate: 3, usGross: 72000, scenario: 'remote', spend: same };
  // 72,000 x 3 / 12 = 18,000 shekels a month = 216,000 a year: 8,412 + 5,124 + 95,280 x 20% = 32,592. Less 9,438 = 23,154.
  const r = aliyahOf(x, ref, il), tax = k => r.sections[3].rows.find(q => q.key === k);
  near(tax('ilIncome').ilIls, 23154 / 12); // US Social Security is paid on it, so only the health tax: 7,703 x 3.23% + 10,297 x 5.17% = 248.8069 + 532.3549 = 781.1618.
  near(tax('ilNi').ilIls, 781.1618, 1e-6);
  // The US still takes Social Security and Medicare: 72,000 x 7.65% = 5,508 a year. No income tax under the exclusion.
  near(tax('usStill').il, 5508 / 12); assert.deepEqual(r.notPriced.map(q => q.key), ['arnona']);
  // the same pay as self-employment: 72,000 x 92.35% x 15.3% = 10,173.276 a year, in both countries.
  const own = aliyahOf({ ...x, self: true }, ref, il); near(own.sections[3].rows.find(q => q.key === 'usStill').il, 10173.276 / 12); near(own.sections[3].rows.find(q => q.key === 'fica').us, 10173.276 / 12);
  const f = aliyahOf({ ...x, remoteTreat: 'foreign', niOther: 600, usTaxAbroad: 3600 }, ref, il);
  assert.equal(f.sections[3].rows.find(q => q.key === 'ilIncome').il, 0); near(f.il.tax, 600 / 3 + 300);
  // a woman in her second year: 2.75 + 3 = 5.75 points = 16,698. 32,592 - 16,698 = 15,894.
  near(aliyahOf({ ...x, resident: 2.75, year: 2 }, ref, il).sections[3].rows.find(q => q.key === 'ilIncome').ilIls, 15894 / 12);
  // landing in the window, first year: the 2027 ceiling of 1,000,000 covers all of it.
  assert.equal(aliyahOf({ ...x, window: true }, ref, il).sections[3].rows.find(q => q.key === 'ilIncome').il, 0);
});

test('part-time plus a side income, and no income for a landing period', () => {
  // 6,000 + 4,000 = 10,000 a month = 120,000: 8,412 + 35,880 x 14% = 13,435.20. Less 9,438 = 3,997.20 a year.
  // National Insurance on the 6,000 job: 256.20. On the side income only the health tax, 1,703 left of the lower band
  // x 3.23% + 2,297 x 5.17% = 55.0069 + 118.7549 = 173.7618.
  const r = aliyahOf({ rate: 3.5, usGross: 80000, scenario: 'partSide', partPay: 6000, side: 4000, spend: same }, ref, il);
  near(r.il.taxIls, 3997.2 / 12 + 256.2 + 173.7618, 1e-6);
  // US self-employment tax on 4,000 x 12 / 3.5 = 13,714.2857: x 92.35% x 15.3% = 1,937.7669 a year.
  near(r.sections[3].rows.find(q => q.key === 'usStill').il, 1937.7669 / 12);
  // No income: every month the Israel costs come out of savings. 40,000 - 6 x 5,585 = 6,490 after six months.
  const n = aliyahOf({ rate: 3.5, usGross: 80000, scenario: 'none', landing: 6, savings: 40000, spend: same }, ref, il);
  assert.equal(n.il.income, 0); assert.equal(n.il.left, -5585); near(n.cushion.afterLanding, 6490); near(n.cushion.lasts, 40000 / 5585);
});

test('children: the US credit is counted, the Israeli points are named as not priced, and the kids line joins the costs', () => {
  const spend = { ...same, kids: { us: 1000, il: 2000 } };
  const r = aliyahOf({ rate: 4, usGross: 100000, filing: 'Married jointly', kids: 2, scenario: 'salary', salary: 30000, spend }, ref, il);
  // Joint: taxable 67,800: 24,800 x 10% + 43,000 x 12% = 7,640. Credit 2 x 2,200 = 4,400. FICA 7,650. (7,640 - 4,400 + 7,650) / 12.
  near(r.us.tax, (7640 - 4400 + 7650) / 12); assert.ok(r.notPriced.some(q => q.key === 'kidPoints'));
  assert.equal(r.sections.at(-1).rows.find(q => q.key === 'kids').il, 500);
  near(aliyahOf({ rate: 4, usGross: 100000, place: 'other', stateTax: 2400, scenario: 'none', spend: same }, ref, il).us.tax, 1735 + 200);
});

test('the page is linked from the front door and reads its figures from the dated file', () => {
  const read = f => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
  assert.match(read('js/solo/hub.js'), /aliyah\.html/); assert.match(read('aliyah.html'), /js\/solo\/aliyah\.js/);
  const page = read('js/solo/aliyah.js'), math = read('js/math/aliyah.js');
  assert.match(page, /data\/sources\/israel-2026\.json/);
  for (const src of [page, math, read('css/aliyah.css')]) { assert.ok(!src.includes(String.fromCharCode(8212)), 'no em dashes'); assert.doesNotMatch(src, /type="range"|#f00|\bred\b/i, 'no sliders, no red'); }
  assert.doesNotMatch(math, /132900|0\.0427|0\.1217|7703|51910|2904|84120|7010/, 'no Israeli figure is typed into the math');
});

test('US tax from Israel: the exclusion, then the brackets the pay would sit in', () => {
  // 100,000 from an Israeli employer: all of it excluded, and no US Social Security.
  assert.equal(usTaxAbroadOf({ israeli: 100000 }, ref, il).total, 0);
  // 200,000: 132,900 out, 16,100 standard deduction, 51,000 left, taxed from 132,900 to 183,900: all at 24% = 12,240.
  near(usTaxAbroadOf({ israeli: 200000 }, ref, il).total, 12240);
});

test('insurance on US-paid income: health only for five years, both parts after', () => {
  // 10,000: 7,703 x 3.23% + 2,297 x 5.17% = 367.5618; from year 6, 7,703 x 7.7% + 2,297 x 18% = 1,006.591.
  near(ilUsPaidInsuranceOf({ monthly: 10000, year: 5 }, il).total, 367.5618, 1e-6); near(ilUsPaidInsuranceOf({ monthly: 10000, year: 6 }, il).total, 1006.591, 1e-6);
});

test('the long run: month by month at the plan\'s return, the help fading, and a pile that never goes under zero', () => {
  const x = { rate: 3.5, usGross: 100000, scenario: 'salary', salary: 25000, spend: { food: { us: 600, il: 2000 }, home: { us: 1800, il: 5000 }, move: { us: 400, il: 300 }, health: { us: 200, il: 200 }, rest: { us: 600, il: 1500 } }, savings: 12000, moveCost: 5000, grant: 3500, window: true };
  const run = aliyahLongRun(x, ref, il, { age: 60 }), us = aliyahOf(x, ref, il).us.left, r = 1.07 ** (1 / 12) - 1;
  assert.equal(ref.presets.realReturn.default, 0.07); assert.equal(run.to, 70); assert.equal(run.points.length, 11);
  assert.equal(run.points[0].stay, 12000); assert.equal(run.points[0].go, 8000); // less 5,000, plus 3,500 shekels at 3.5
  near(run.points[1].stay, 12000 * 1.07 + us * (1.07 - 1) / r, 0.01); // the closed form of twelve deposits
  const y1 = aliyahOf({ ...x, year: 1 }, ref, il), a1 = y1.il.left + y1.pensionUsd; near(run.points[1].go, 8000 * 1.07 + a1 * 0.07 / r, 0.01);
  // 300,000 shekels a year is under the 2027 to 2029 ceilings, over the 150,000 of 2030, and there is none in 2031
  const T = aliyahYears(x, ref, il).map(y => y.tax); near(T[0], T[1]); near(T[1], T[2]); assert.ok(T[3] > T[2] && T[4] > T[3] && T[5] > T[4]);
  // moving later: the same line as staying until then, and no 0% years
  const late = aliyahLongRun(x, ref, il, { age: 60, moveAge: 65 }); near(late.points[4].go, late.points[4].stay); near(late.points[5].go, late.points[5].stay + 1000 - 5000, 0.01);
  const broke = aliyahLongRun({ ...x, savings: 0, usGross: 30000 }, ref, il, { age: 40 }); assert.equal(broke.stay, 0); assert.equal(broke.stayOut, 40);
  assert.equal(aliyahLongRun({ ...x, scenario: 'none' }, ref, il, { age: 40 }).ready, false);
});

test('the shekel: the newest day, a year and ten years, and nothing odd gets through', () => {
  const rates = {}, day = n => new Date(Date.UTC(2026, 11, 24) - n * 864e5).toISOString().slice(0, 10);
  for (let n = 0; n < 3700; n++) rates[day(n)] = { ILS: n < 365 ? 3 : 4 };
  const fx = shekelOf(rates, '2026-12-25');
  assert.equal(fx.date, '2026-12-24'); assert.equal(fx.rate, 3); assert.equal(fx.year.average, 3); assert.equal(fx.year.days, 365); assert.equal(fx.decade.days, 3652); // 2016-12-25 on: ten years with two leap days
  near(fx.decade.average, (365 * 3 + 3287 * 4) / 3652, 0.001); assert.equal(fx.decade.high, 4);
  assert.throws(() => shekelOf(rates, '2027-01-20'), /days old/); assert.throws(() => shekelOf({ ...rates, [day(0)]: { ILS: 0 } }, '2026-12-25'), /out of range/);
  assert.throws(() => shekelOf(rates, '2026-12-25', { date: day(1), rate: 4 }), /by hand/); assert.throws(() => shekelOf({ [day(0)]: { ILS: 3 } }, '2026-12-25'), /too few/);
  const kept = JSON.parse(readFileSync(new URL('../data/sources/shekel.json', import.meta.url))); assert.ok(kept.rate > 2 && kept.rate < 6 && kept.year.days > 200 && kept.decade.days > 2300);
});

test('what to look up: dollars from moving one number to the end of its range, the biggest first', () => {
  const x = { rate: 4, usGross: 100000, scenario: 'salary', salary: 15000, arnona: 400, grant: 20000, spend: { ...same, home: { us: 2305, il: 6000 } } };
  const L = aliyahLookUps(x, ref, il, { year: { low: 3, high: 5 } }), of = id => L.find(q => q.id === id);
  // rent, one person: 4,000 to 8,000 shekels, so 2,000 either way: 2,000 x 12 / 4 = 6,000 dollars a year
  near(of('home').dollars, 6000); near(of('arnona').dollars, 400 * 12 / 4); // up to double
  assert.deepEqual([of('grant').dollars, of('grant').once], [5000, true]); assert.deepEqual([of('moveCost').dollars, of('moveCost').once], [10000, true]);
  assert.deepEqual(L.map(q => q.dollars), [...L.map(q => q.dollars)].sort((a, b) => b - a)); assert.ok(!of('insurance') && !of('kids') && !of('state'));
  const page = readFileSync(new URL('../js/solo/aliyah.js', import.meta.url), 'utf8');
  for (const id of ['pay', 'spend', 'home', 'salary', 'part', 'side', 'remote', 'window', 'insurance', 'state', 'food', 'car', 'kids', 'health', 'rest', 'arnona', 'rate', 'moveCost', 'grant']) assert.match(page, new RegExp(`\\b${id}: \\[`), `${id} has its words`);
  // a US job kept: the break for Americans is worth the self-employed total less the health part. 100,000 x 4 / 12 = 33,333.33
  // shekels a month: 7,703 x 4.47% + 25,630.33 x 12.83% = 344.3241 + 3,288.3718 = 3,632.6959, x 12 / 4 = 10,898.0876
  near(aliyahLookUps({ ...x, scenario: 'remote' }, ref, il).find(q => q.id === 'insurance').dollars, 10898.0876, 0.01);
  assert.deepEqual(aliyahLookUps({}, ref, il), []);
});

test('goals: months to a first pile, pay that could go, trips home', () => {
  const x = { rate: 4, usGross: 100000, scenario: 'salary', salary: 30000, savings: 55850, spend: same }, g = aliyahGoals(x, ref, il), r = aliyahOf(x, ref, il);
  near(g.us.homeMonths, 50000 / r.us.left); near(g.il.left, r.il.left); assert.equal(g.us.runway, 10); assert.equal(g.us.kids, null); // 55,850 / 5,585
  // give up exactly that share of the pay and nothing is left over
  near(aliyahOf({ ...x, usGross: 100000 * (1 - g.us.slack) }, ref, il).us.left, 0, 0.01);
  assert.equal(g.il.slack, r.il.left > 0 ? g.il.slack : 0); assert.equal(g.il.trips, Math.max(0, Math.floor(r.il.left * 12 / 1100)));
  const lean = { ...x, spend: Object.fromEntries(Object.keys(same).map(k => [k, { us: 500, il: 1000 }])) }, l = aliyahGoals(lean, ref, il);
  near(aliyahOf({ ...lean, salary: 30000 * (1 - l.il.slack) }, ref, il).il.left, 0, 0.01); assert.equal(aliyahGoals({}, ref, il), null);
});

test('I don\'t know: the rough numbers follow the pay, or the paycheck', () => {
  // 100,000 single: 13,170 federal and 7,650 FICA leave 79,180 a year, 6,598.33 a month; 90% is 5,938.50, to the nearest hundred
  const e = aliyahEstimates({ usGross: 100000 }, ref, il); assert.equal(e.usSpend, 5900); assert.equal(e.stateTax, 4000);
  // the average wage: 7,703 is 60% of it, 12,838.33
  assert.equal(e.salary, 12800); assert.equal(e.partPay, 6400); assert.equal(e.usGross, 60000, 'nothing known: the round typical pay');
  assert.equal(aliyahEstimates({ takeHome: 79180 / 12 }, ref, il).usGross, 100000, 'the paycheck worked backwards');
});
