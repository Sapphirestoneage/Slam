// SPDX-License-Identifier: AGPL-3.0-only
// Once work stops, on the one-page plan (js/math/stopwork.js): the amount needed with tax on what comes out, the
// Roth conversion ladder, guardrails in dollars, a pension, and the lines every client gets. The numbers in the
// first tests are worked by hand from the 2026 tables (single: standard deduction $16,100; 10% to $12,400, then 12%).
import test from 'node:test';
import assert from 'node:assert/strict';
import { CLIENTS } from './clients.js';
import { trueFi, rothLadder, guardrails, afterLines, EARLY } from '../js/math/stopwork.js';
import { pensionAt, lifeIncome } from '../js/math/after.js';
import { retirement } from '../js/math/retire.js';
import { onePage } from '../js/math/onepage.js';
import { factsOf } from '../js/math/retireways.js';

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
        const [after, before] = [tf.value, retirement(p, NOW).fi].map(v => Number(String(v).replace(/[$,]/g, '')));
        assert.ok(after >= Math.round(before) - 1, `${c.id}: ${after} ${before}`);
      }
    }
  }
});

test('a line with no amount: the block waits with the rest of the page', () => {
  assert.equal(afterLines(get('blanks'), NOW), null);
});
