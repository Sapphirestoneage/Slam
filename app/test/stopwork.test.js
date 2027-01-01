// SPDX-License-Identifier: AGPL-3.0-only
// Once work stops, on the one-page plan (js/math/retire/stopwork.js): the amount needed with tax on what comes out, the
// Roth conversion ladder, guardrails in dollars, a pension, and the lines every client gets. The numbers in the
// first tests are worked by hand from the 2026 tables (single: standard deduction $16,100; 10% to $12,400, then 12%).
import { drawTile } from '../js/math/retire/retired.js';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { afterWork } from '../js/math/retire/later.js';
import assert from 'node:assert/strict';
import { CLIENTS } from './clients.js';
import { money } from '../js/math/core/fmt.js';
import { trueFi, rothLadder, guardrails, afterLines, EARLY } from '../js/math/retire/stopwork.js';
import { pensionAt, lifeIncome } from '../js/math/retire/after.js';
import { retirement } from '../js/math/retire/retire.js';
import { onePage } from '../js/math/plan/onepage.js';
import { factsOf } from '../js/math/retire/retireways.js';

const NOW = new Date(2026, 11, 26),
  near = (a, b, by = 1) => assert.ok(Math.abs(a - b) <= by, `${a} is not ${b}`),
  SINGLE = { filing: 'single', place: 'none', stateRate: 0, wages: false, age: 50, partnerAge: null, year: 2026 },
  ALL_PRE = { pre: 1, free: 0, taxable: 0 },
  get = (id, a = {}) => {
    const p = structuredClone(CLIENTS.find(c => c.id === id).plan);
    Object.assign(p.a, a);
    return p;
  },
  line = (p, id) => afterLines(p, NOW)?.find(r => r.id === id);

test('the amount needed after tax: $40,000 a year from pre-tax money takes $42,977 out, so $1,000,000 becomes $1,074,432', () => {
  // G - tax(G) = 40,000. Tax = 1,240 + 12% x (G - 16,100 - 12,400). So 0.88 G = 37,820 and G = 42,977.27.
  const t = trueFi({ need: 1_000_000, draw: 0.04, mix: ALL_PRE, then: SINGLE });
  near(t.tax, 2977.27);
  near(t.v, 1_074_431.8, 2);
  near(t.more, 74_431.8, 2);
  // All of it in a Roth account: nothing is taxed, and the number does not move.
  assert.equal(
    trueFi({ need: 1_000_000, draw: 0.04, mix: { pre: 0, free: 1, taxable: 0 }, then: SINGLE }).v,
    1_000_000
  );
  // Until filing status and state are answered there is no honest number.
  assert.equal(trueFi({ need: 1_000_000, draw: 0.04, mix: ALL_PRE, then: null }), null);
});

test('a pension beside it is income too: the tax on both is in the number', () => {
  // $12,000 of pension uses up the first $12,000 of the deduction. 12,000 + G - tax = 12,000 + 40,000, with
  // tax = 1,240 + 12% x (12,000 + G - 28,500): 0.88 G = 40,000 + 1,240 - 1,980, so G = 44,613.64 and tax 4,613.64.
  const t = trueFi({ need: 1_000_000, draw: 0.04, mix: ALL_PRE, then: SINGLE, pens: 12_000 });
  near(t.tax, 4613.64);
});

test('the ladder: stop at 45, five years from a regular account, then ten yearly conversions', () => {
  const l = rothLadder({ stop: 45, spend: 40_000, pre: 800_000, taxable: 300_000, then: SINGLE });
  assert.equal(l.first, EARLY.wait);
  assert.equal(l.bridge, 200_000);
  assert.equal(l.short, 0);
  assert.equal(l.rungs, 10); // the years 50 to 59 and a half, each paid for by a conversion five years before
  assert.equal(l.convert, 40_000);
  // $40,000 converted: 23,900 taxable, 1,240 + 12% x 11,500 = 2,620. The $20,000 of growth sold beside it stays
  // under the line where long-term gains are taxed at 0%.
  near(l.tax, 2620);
  // Less pre-tax money than the rungs ask for: each conversion is what there is, spread evenly.
  assert.equal(rothLadder({ stop: 45, spend: 40_000, pre: 200_000, taxable: 0, then: SINGLE }).convert, 20_000);
  assert.equal(rothLadder({ stop: 45, spend: 40_000, pre: 200_000, taxable: 50_000, then: SINGLE }).short, 150_000);
});

test('the ladder: money missing outside retirement accounts shows the 10% extra tax it would carry, and $0 when none is missing', () => {
  // $150,000 short of the first five years: 10% of it is $15,000 (IRS Topic no. 557), before income tax.
  assert.equal(rothLadder({ stop: 45, spend: 40_000, pre: 200_000, taxable: 50_000, then: SINGLE }).extra, 15_000);
  assert.equal(rothLadder({ stop: 45, spend: 40_000, pre: 800_000, taxable: 300_000, then: SINGLE }).extra, 0);
  // Stop at 56 with $100,000 outside: 3.5 years x $60,000 = $210,000 needed, $110,000 short, $11,000 extra tax.
  assert.equal(rothLadder({ stop: 56, spend: 60_000, pre: 900_000, taxable: 100_000, then: SINGLE }).extra, 11_000);
  // The line says it in words for a client with nothing outside, and says the plan's ages leave it out.
  const how = rowOf(get('spark', { filing: 'single', state: 'TX' }), 'ladder').how;
  assert.match(
    how,
    /\$133,200 less than that\. Taken early from a pre-tax retirement account instead, that \$133,200 would carry a 10% extra tax of about \$13,320, on top of income tax\./
  );
  assert.match(how, /The ages on this plan do not count that tax/);
});

test('the ladder: stopping at 56 needs three and a half years outside, no conversions; at 60 there is no ladder', () => {
  const l = rothLadder({ stop: 56, spend: 60_000, pre: 900_000, taxable: 100_000, then: SINGLE });
  assert.equal(l.first, 3.5);
  assert.equal(l.bridge, 210_000);
  assert.equal(l.rungs, 0);
  assert.equal(l.short, 110_000);
  assert.equal(rothLadder({ stop: 60, spend: 60_000, pre: 900_000, taxable: 0, then: SINGLE }), null);
});

test('guardrails in dollars: a fifth off the share taken moves spending a tenth, never below the needs', () => {
  const g = guardrails({ pile: 1_000_000, month: 3000 });
  near(g.low, 833_333.33);
  assert.equal(g.high, 1_250_000);
  assert.equal(g.less, 2700);
  near(g.more, 3300, 0.01);
  assert.equal(guardrails({ pile: 1_000_000, month: 3000, floor: 2850 }).less, 2850);
  assert.equal(guardrails({ pile: 0, month: 3000 }), null);
});

test('a pension: nothing before its age, all of it when it rises with prices, 2% less each year when it does not', () => {
  const p = get('cards', { pension: 'yes', pension_amt: 1000, pension_age: 65 });
  assert.equal(pensionAt(p, 64), 0);
  assert.equal(pensionAt(p, 65), 12_000);
  near(pensionAt(p, 75), 12_000 / 1.02 ** 10, 0.01); // 9,844.18
  assert.equal(pensionAt({ ...p, a: { ...p.a, pension_cola: 'yes' } }, 75), 12_000);
  assert.equal(pensionAt(get('cards', { pension: 'no', pension_amt: 1000 }), 70), 0);
  // Its place in the number: the average year from 65 to 95, 12,000 x 22.8444 / 30 = 9,137.76.
  const row = lifeIncome(p).find(x => x.name === 'your pension');
  near(row.year, 9137.76, 0.5);
  assert.equal(row.from, 65);
});

test('a pension makes the amount needed smaller, reaches the engine, and shows on the page with its math', () => {
  const plain = get('cards'),
    p = get('cards', { pension: 'yes', pension_amt: 1000, pension_age: 65, pension_cola: 'yes' }),
    [a, b] = [retirement(plain, NOW), retirement(p, NOW)];
  assert.ok(b.fi < a.fi && b.planAge <= a.planAge, `${b.fi} ${a.fi}`);
  // 12,000 / 4% = 300,000, marked down at 7% for the years from the age the plan gets there to 65.
  near(b.fiIncome, 300_000 / 1.07 ** Math.max(0, 65 - b.planAge), 300_000 * 0.07);
  assert.match(b.how, /Your pension \(the amounts you typed in\) keeps coming for life/);
  const f = factsOf(p, {}, NOW).pension;
  assert.deepEqual([f.annualAmount, f.startAge, f.inflationAdjusted, f.taxable], [12_000, 65, true, true]);
  assert.equal(factsOf(plain, {}, NOW).pension, null);
  assert.equal(line(p, 'pension').value, '$1,000 a month');
  assert.equal(line(plain, 'pension'), undefined);
  assert.equal(line(get('cards', { pension: 'yes' }), 'pension').value, 'needs its amount');
});

test('Social Security: stopping before 67 leaves years with no pay, and the line says what that takes off', () => {
  const ss = line(get('couple-kids'), 'ss');
  assert.match(ss.value, /^about \$[\d,]+ a month$/);
  assert.match(
    ss.how,
    /Stopping at \d+ and not 67 leaves \d+ years with no pay on the record: that takes about \$[\d,]+ a month off/
  );
  assert.match(ss.how, /An estimate is not taken off the amount needed/);
  // A number from the statement is shown as it is, with the plain fact that it assumes work to 67.
  const told = line(get('near-retired'), 'ss');
  assert.equal(told.value, '$2,700 a month');
  assert.match(told.how, /The number on a statement assumes pay goes on until 67/);
});

test('every client: the lines are whole sentences with no broken numbers, and the page carries them', () => {
  for (const c of CLIENTS) {
    for (const a of [{}, { filing: c.plan.a.couple === 'yes' ? 'joint' : 'single', state: 'NY' }]) {
      const p = get(c.id, a),
        rows = afterLines(p, NOW),
        o = onePage(p, NOW);
      assert.deepEqual(o.after, rows, c.id);
      if (!rows) continue;
      for (const r of rows) {
        assert.ok(r.label && r.value && r.how.length > 40, `${c.id} ${r.id}`);
        assert.doesNotMatch(JSON.stringify(r), /NaN|undefined|Infinity|null|\$-|-\$/, `${c.id} ${r.id}`);
      }
      const ids = rows.map(r => r.id);
      assert.ok(ids.includes('phases') && ids.includes('guard'), c.id);
      // Someone already retired gets only the lines that still apply.
      if (p.a.work === 'retired') assert.deepEqual(ids, ['phases', 'guard'], c.id);
      // The amount after tax is never below the amount before it, and waits for the two tax answers.
      const tf = rows.find(r => r.id === 'truefi');
      if (tf && !a.filing) assert.equal(tf.value, 'needs filing status and state', c.id);
      if (tf && a.filing) {
        const [after, before] = [/comes out: (\$[\d,]+)/.exec(tf.value)[1], retirement(p, NOW).fi].map(v =>
          Number(String(v).replace(/[$,]/g, ''))
        );
        assert.ok(tf.value.startsWith(`${money(before)}, which the age on this plan goes by.`), c.id);
        assert.ok(after >= Math.round(before) - 1, `${c.id}: ${after} ${before}`);
      }
    }
  }
});

test('a line with no amount: the block waits with the rest of the page', () => {
  assert.equal(afterLines(get('blanks'), NOW), null);
});

// The fix round after the first usability sitting (docs/krug-app-all-1/SITTING-1.md).
const history = JSON.parse(readFileSync(new URL('../data/history.json', import.meta.url))),
  NR = (a = {}) => get('near-retired', { filing: 'single', state: 'TX', ...a }),
  PEN = cola => NR({ pension: 'yes', pension_amt: 1500, pension_age: 62, pension_cola: cola }),
  rowOf = (p, id) => afterLines(p, NOW).find(r => r.id === id);

test('M1 to M3: the two amounts are joined on the line, income is named as it is counted, and the two taxes are named', () => {
  const tf = rowOf(NR(), 'truefi'),
    fi = retirement(NR(), NOW).fi;
  assert.equal(tf.label, 'Needed');
  assert.match(
    tf.value,
    /^\$[\d,]+, which the age on this plan goes by\. With tax on what comes out: \$[\d,]+ \(about \$[\d,]+ more/
  );
  assert.ok(tf.value.startsWith(money(fi)));
  // Social Security: $2,700 a month typed is $32,400 a year, named with the age it starts. Nothing is "typed in".
  assert.match(tf.how, /Social Security from 67, \$32,400 a year/);
  assert.doesNotMatch(tf.how, /you typed in/);
  // The first year after work stops is the year After work stops taxes: the same dollars.
  const first = afterWork(NR(), history, {}, NOW).taxFirst;
  assert.ok(tf.how.includes(`is taxed about ${money(first)}: After work stops shows that year`));
  // With a pension that rises: 32,400 + 18,000 = 50,400 typed, more than a year of spending and Medicare, so the
  // cap is said. One that does not rise is named as its average year.
  const both = rowOf(PEN('yes'), 'truefi').how;
  assert.match(
    both,
    /your pension from 62, \$18,000 a year; counted as \$[\d,]+ in all, never more than a year of spending/
  );
  assert.match(rowOf(PEN('no'), 'truefi').how, /your pension from 62, \$[\d,]+ a year \(its average year to 95/);
  // No answer to filing: the line is a tap to the question.
  assert.equal(rowOf(get('near-retired'), 'truefi').to, 'q/filing?from=onepage');
  assert.equal(rowOf(get('near-retired', { pension: 'yes' }), 'pension').to, 'q/pension_amt?from=onepage');
});

test('M4: health cover says the years, the first and last price, and a total that is the years added up', () => {
  // Near-retired stops at 62: three years to 65. The price moves with age, so the total is between three times
  // the first year and three times the last.
  const p = NR(),
    h = rowOf(p, 'bridge'),
    [n, first, last, all] = [
      /^(\d+) years/,
      /^\d+ years, (\$[\d,]+)/,
      /(\$[\d,]+) in the last/,
      /that is (\$[\d,]+) at full/,
    ]
      .map((re, i) => re.exec(i < 2 ? h.value : h.how)[1])
      .map(v => Number(v.replace(/[$,]/g, '')));
  assert.equal(n, 3);
  // A true year is twelve months of prices added up (fix round 2, N3). The first month is $1,580 and the price
  // rises with age, so the first year is more than 12 x 1,580 = 18,960: $19,221. The three years add to the total.
  const mid = Number(/year, (\$[\d,]+) between/.exec(h.how)[1].replace(/[$,]/g, ''));
  assert.deepEqual([first, mid, last, all], [19221, 19640, 19798, 58659]);
  assert.ok(Math.abs(first + mid + last - all) <= 2, 'first, between and last add to the total');
  assert.match(h.value, /in the first year$/);
  // A couple with a younger partner: the years run until the younger one is 65, and the line says so.
  const c = rowOf(get('couple-kids', { filing: 'joint', state: 'TX' }), 'bridge');
  assert.match(c.how, /until the younger of you is on Medicare at 65, 11 years/);
});

test('M5: already retired, spending by age starts from what is spent now, and guardrails are on what savings pay', () => {
  // 78 years old, $2,500 a month going out, $2,100 coming in, $260,000 invested. She is in the 80% phase now, so
  // $2,500 is that phase; the 70% phase from 85 is 2,500 x 0.7 / 0.8 = $2,188. From savings: 2,500 - 2,100 = $400.
  const p = get('retired'),
    rows = afterLines(p, NOW);
  assert.equal(rows[0].value, '$2,500 a month now, $2,188 from 85');
  // N4: at 78 she is on Medicare, so its costs are in the $2,500 she says she spends. Nothing is added on top:
  // the plan's line says so, and the replay takes the same 2,500 - 2,100 = $400 a month, 4,800 / 260,000 = 1.8%.
  assert.match(rows[0].how, /your Medicare and health costs are in what you spend now, so nothing is added/);
  assert.match(rows[0].how, /age 78 to 85: \$2,500 a month, health costs in it\. No-go: age 85 to 95: \$2,188 a month/);
  assert.equal(rows[1].value, '$360 to $440 a month from savings');
  assert.match(rows[1].how, /\$400 a month from it \(the \$2,500 you spend less the \$2,100 that comes in\)/);
  assert.equal(afterLines(get('retired-couple'), NOW)[1].value, 'Nothing comes out of savings now');
  const r = afterWork(p, history, {}, NOW);
  assert.match(r.how, /Start today, at 78/);
  assert.deepEqual([r.spend, r.comes, r.medicare], [30000, 25200, 0]);
  assert.match(
    r.how,
    /everyday spending \(all of it[^)]*\) \(your Medicare and health costs are in it\), less the \$25,200/
  );
  assert.equal(drawTile(p).value, '1.8%');
  assert.equal(
    Math.round((1000 * (r.spend - r.comes)) / r.start) / 10,
    1.8,
    'the replay takes the share the plan says'
  );
});

test('M7: with the stop age and the starting money held, a pension never lowers the count, and rising beats flat', () => {
  const at = (p, x = {}) => afterWork(p, history, { stop: 62, ...x }, NOW),
    start = at(PEN('no')).start;
  // The same money at 62, with no pension, a flat one and one that rises with prices.
  const [none, flat, cola] = [NR(), PEN('no'), PEN('yes')].map(p => at(p, { start }).lasted);
  assert.ok(flat >= none && cola >= flat, `${none} ${flat} ${cola}`);
  // The test as the screen runs it starts from the amount needed, which a pension makes smaller: the page says so.
  const own = at(PEN('yes'));
  assert.ok(own.start < at(NR()).start);
  assert.match(own.bridge, /takes \$[\d,]+ off the amount needed, so work can stop sooner and with less saved/);
  assert.match(own.how, /Random|random/);
  assert.equal(afterWork(get('retired'), history, {}, NOW).bridge, '');
});

test('M9 and M10: slower growth never reads sooner than the plan, and the ladder says what it needs on the line', () => {
  for (const c of CLIENTS) {
    const r = onePage(get(c.id), NOW).retire,
      age = k => Number(/About age (\d+)/.exec(r?.find(x => x[0].startsWith(k))?.[1] ?? '')?.[1]);
    if (age('Work optional') && age('If returns run')) assert.ok(age('If returns run') >= age('Work optional'), c.id);
  }
  assert.equal(
    rowOf(get('spark', { filing: 'single', state: 'TX' }), 'ladder').value,
    'needs $133,200 outside retirement accounts for the first 5 years; the plan has $0 there. ' +
      'Then $26,640 a year moves to a Roth account for 22 years'
  );
});
