// SPDX-License-Identifier: AGPL-3.0-only
// After work stops: Social Security matches the older math, the stress test replays history the way it says, and
// the plan's own test counts health insurance and Social Security.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { stress, afterWork, claimTable, pileMix, healthChoices, benchmarkAt, WAYS } from '../js/math/later.js';
import { benefit, socialSecurity, spouseTopUp, heldBack, SCENES } from '../js/math/social.js';
import { taxes } from '../js/math/tax.js';
import { healthPile, fiSay } from '../js/math/after.js';
import { retirement } from '../js/math/retire.js';
import { REF } from '../js/math/ref.js';
import { RULES } from '../js/math/rules.js';
import {
  aimeFromPay,
  piaOf,
  claimFactor,
  fullRetirementMonths,
  spousalExcess,
  spousalFactor,
} from '../../js/math/socialsecurity.js';

const read = f => JSON.parse(readFileSync(new URL(f, import.meta.url)));
const near = (a, b) => assert.ok(Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(b)), `${a} vs ${b}`);
const reference = read('../../data/reference-2026.json'),
  history = read('../data/history.json');
const NOW = new Date(2026, 11, 1);
const PAIR = { couple: 'yes', p_work: 'job', p_pay_every: 'month', p_pay_amt: 4000 };
const base = (more = {}) => ({
  a: {
    age: 31,
    couple: 'no',
    work: 'job',
    health: 'job',
    pay_every: 'month',
    pay_amt: 5200,
    retire_monthly: 300,
    match_amt: 100,
    spend_home: 1600,
    spend_food: 500,
    spend_move: 150,
    spend_bills: 250,
    spend_fun: 400,
    retire_age: 60,
    debts_done: true,
    accounts_done: true,
    filing: 'single',
    state: 'NYC',
    ...more,
  },
  accounts: [
    { id: 'c', kind: 'checking', bal: 9000 },
    { id: 'r', kind: 'roth', bal: 15000 },
  ],
  debts: [],
});

test('history.json is exactly the slimmed history file', () => {
  const tool = createRequire(import.meta.url)('../../tools/app_reference.cjs');
  assert.deepEqual(history, tool.history(read('../../data/history-returns.json')));
  assert.equal(history.stocks.length, history.bonds.length);
});

test('Social Security matches the older math at every claim age', () => {
  const ss = reference.socialSecurity;
  for (const gross of [30000, 90000, 400000])
    for (const stop of [40, 55, 67])
      for (const claim of [62, 65, 67, 70])
        for (const birthYear of [1958, 1995]) {
          const old =
            piaOf(aimeFromPay({ grossYear: gross, stopAge: stop }, ss, reference.tax.socialSecurityWageBase).aime, ss) *
            claimFactor(claim * 12, fullRetirementMonths(birthYear, ss), ss);
          const got = benefit({ gross, stop, claim, birthYear }).v;
          assert.ok(Math.abs(got - old) < 0.01, `${gross} ${stop} ${claim} ${birthYear}: ${got} vs ${old}`);
        }
});

test('waiting to claim pays more, and it needs the pay questions', () => {
  const at = claim => socialSecurity(base(), { stop: 60, claim }, NOW).v;
  assert.ok(at(62) < at(67) && at(67) < at(70));
  assert.equal(socialSecurity(base({ filing: undefined }), { stop: 60 }, NOW), null);
  assert.equal(socialSecurity(base(), { stop: 60, scene: 'none' }, NOW), null);
  assert.deepEqual(
    SCENES.map(x => x[0]),
    ['full', 'cut', 'none']
  );
});

test('the statement number is used when they have it', () => {
  const told = socialSecurity(base({ ss_pia: 3000 }), { stop: 60, claim: 67 }, NOW);
  assert.equal(told.people[0].full, 3000);
  assert.equal(told.v, 3000);
  assert.match(told.how, /from the statement/);
  assert.match(socialSecurity(base(), { stop: 60 }, NOW).how, /estimated from pay/);
});

test('the cut scene pays the trustees share from 2034 on', () => {
  const full = socialSecurity(base({ ss_pia: 3000 }), { stop: 60, claim: 67 }, NOW),
    cut = socialSecurity(base({ ss_pia: 3000 }), { stop: 60, claim: 67, scene: 'cut' }, NOW),
    share = reference.socialSecurity.trustFund.payable;
  // Age 31 in 2026: 67 comes in 2062, past the year the cut starts.
  assert.equal(cut.at(67), full.at(67) * share);
  assert.equal(full.at(66), 0);
  // Someone already 62 gets it whole until 2034, then the share.
  const old = socialSecurity(base({ age: 62, ss_pia: 3000 }), { stop: 62, claim: 62, scene: 'cut' }, NOW);
  assert.ok(old.at(63) > old.at(71));
  assert.ok(Math.abs(old.at(71) / old.at(63) - share) < 1e-9);
});

test('a couple: each on their own record and age, with a spouse top-up for the lower one, as in the older math', () => {
  const ss = reference.socialSecurity,
    p = base({ ...PAIR, ss_pia: 3200, p_ss_pia: 900, p_age: 28 }),
    r = socialSecurity(p, { stop: 60, claim: 67 }, NOW),
    [me, them] = r.people;
  assert.equal(me.from, 67);
  // A partner three years younger reaches 67 when you are 70.
  assert.equal(them.from, 70);
  assert.equal(me.topUp, 0);
  const old = spousalExcess(900, 3200, ss) * spousalFactor(67 * 12, fullRetirementMonths(1998, ss), ss);
  assert.ok(Math.abs(them.topUp - old) < 0.01, `${them.topUp} vs ${old}`);
  assert.equal(them.topUp, spouseTopUp(900, 3200, 67, 1998));
  assert.equal(r.at(68), me.own);
  assert.ok(Math.abs(r.at(70) - (me.own + them.own + them.topUp)) < 1e-9);
  assert.equal(r.v, r.at(70));
  // A top-up that starts early is smaller.
  assert.ok(spouseTopUp(900, 3200, 62, 1998) < spouseTopUp(900, 3200, 67, 1998));
  // Without statements, pay before tax is split by what each brings home.
  const est = socialSecurity(base(PAIR), { stop: 60, claim: 67 }, NOW);
  assert.ok(est.people[0].full > est.people[1].full);
});

test('the stress test: the classic 4% over 30 years lasts in most stretches, 8% in few', () => {
  const classic = stress({ start: 1e6, spend: 40000, age: 65, stocks: 0.5 }, history);
  assert.equal(classic.runs, history.stocks.length - 30 + 1);
  assert.ok(classic.share > 0.9 && classic.share < 1, String(classic.share));
  assert.equal(classic.ages[0], 65);
  assert.equal(classic.ages.at(-1), RULES.planToAge);
  assert.equal(classic.median.length, 31);
  assert.equal(classic.low, 1);
  const hot = stress({ start: 1e6, spend: 80000, age: 65, stocks: 0.5 }, history);
  assert.ok(hot.share < 0.4);
  assert.ok(hot.worst.outAge > 65 && hot.worst.outAge < 95);
  assert.equal(hot.worst.pile.at(-1), 0);
});

test('one stretch by hand: the pile pays first, then grows by that year', () => {
  const two = { first: 2000, stocks: [0.1, -0.2, 0.05], bonds: [0, 0, 0] };
  const r = stress({ start: 1000, spend: 100, age: RULES.planToAge - 2, stocks: 1 }, two);
  assert.equal(r.runs, 2);
  // From 2000: (1000 - 100) x 1.1 = 990, then (990 - 100) x 0.8 = 712.
  assert.deepEqual(r.median.length, 3);
  const first = stress({ start: 1000, spend: 100, age: RULES.planToAge - 3, stocks: 1 }, two);
  assert.equal(first.runs, 1);
  assert.deepEqual(
    first.worst.pile.map(v => Math.round(v * 100) / 100),
    [1000, 990, 712, 642.6]
  );
});

test('easing off and guardrails spend less in hard stretches and last at least as often', () => {
  const o = { start: 1e6, spend: 50000, age: 60, stocks: 0.75 };
  const steady = stress(o, history),
    flex = stress({ ...o, way: 'flex' }, history),
    guard = stress({ ...o, way: 'guard' }, history);
  assert.ok(flex.lasted >= steady.lasted && guard.lasted >= steady.lasted);
  assert.equal(flex.low, 1 - RULES.flexCut);
  assert.ok(guard.low < 1);
  // With a floor, easing stops there.
  assert.ok(stress({ ...o, way: 'guard', floor: 0.8 }, history).low >= 0.8 - 1e-9);
  assert.equal(stress({ ...o, spend: 90000, way: 'flex', floor: 0.95 }, history).low, 0.95);
  assert.deepEqual(
    WAYS.map(w => w[0]),
    ['steady', 'guard', 'flex']
  );
});

test('extra years of cost lower the odds, income raises them', () => {
  const o = { start: 870000, spend: 34800, age: 46 };
  const plain = stress(o, history),
    health = stress({ ...o, extra: [[46, 65, 12000]] }, history),
    ss = stress({ ...o, extra: [[67, Infinity, -24000]] }, history);
  assert.ok(health.lasted < plain.lasted);
  assert.ok(ss.lasted > plain.lasted);
});

test('the FI number has two parts: everyday life, and health and insurance (Eli, Dec 12 2026)', () => {
  const L = REF.health.later,
    month = L.partB.v + L.partD.v + L.supplement.v + L.pocket.v;
  // Single, New York, stopping at 60. From 65: a year of Medicare costs over the 4% taken each year.
  // Before 65: five years of your own cover at the New York benchmark, each year counted once.
  const p = base(),
    h = healthPile(p, 0.04);
  near(h.lasting, (month * 12) / 0.04);
  assert.equal(h.years, 5);
  near(h.bridge, 5 * Math.round(REF.health.NY) * 12);
  near(h.v, h.lasting + h.bridge);
  // retirement() is where every screen reads the FI number: the same total, and its two parts.
  const r = retirement(p);
  near(r.fiEveryday, (2900 * 12) / 0.04);
  near(r.fiHealth, h.v);
  near(r.fi, r.fiEveryday + r.fiHealth);
  assert.equal(r.fiSay, fiSay(r.fiEveryday, r.fiHealth));
  assert.match(r.fiSay, /^\$870k for everyday life, plus \$\d+k for health$/);
  assert.match(r.how, /plus \$[\d,]+ for health and insurance/);
  // Stopping at 67 there is nothing to bridge. Two people: the lasting part doubles.
  assert.equal(healthPile(base({ retire_age: 67 }), 0.04).bridge, 0);
  near(healthPile(base({ couple: 'yes', p_age: 31 }), 0.04).lasting, 2 * h.lasting);
  // Someone who already buys their own cover has it in their spending, so no bridge is added.
  assert.equal(healthPile(base({ health: 'market' }), 0.04).bridge, 0);
  // A price picked on After work stops replaces the benchmark: $500 a month for the five years.
  const own = base();
  own.later = { health: 500 };
  near(healthPile(own, 0.04).bridge, 500 * 12 * 5);
  // Their own number for a Medicare cost replaces the typical one.
  const q = base();
  q.quotes = { 'after.pocket': L.pocket.v + 100 };
  near(healthPile(q, 0.04).lasting, h.lasting + (100 * 12) / 0.04);
});

test('the plan test: the pile is spending over the rate, with health, Social Security and tax counted', () => {
  const p = base(),
    r = afterWork(p, history, {}, NOW);
  assert.equal(r.spend, 2900 * 12);
  // Everyday spending over the rate, plus the health part of the FI number.
  assert.equal(r.start, r.spend / 0.04 + healthPile(p, 0.04).v);
  assert.ok(r.stop >= 31 && r.stop < 65);
  assert.equal(r.health, REF.health.NY);
  assert.equal(r.healthYears, 65 - r.stop);
  assert.match(
    r.how,
    new RegExp(
      `health insurance until Medicare at 65 \\(\\$${(REF.health.NY * 12).toLocaleString('en-US')} in the first year\\)`
    )
  );
  assert.ok(r.ss.v > 0);
  assert.match(r.how, /Social Security from 67/);
  // Easing never goes below the needs (home, food, getting around, bills): 2,500 of 2,900.
  assert.ok(Math.abs(r.floor - 2500 / 2900) < 1e-9);
  const none = afterWork(p, history, { scene: 'none', health: 0 }, NOW);
  assert.equal(none.ss, null);
  assert.doesNotMatch(none.how, /health insurance|Social Security/);
  // A smaller pile (a higher rate) lasts in fewer stretches. So does a cut to Social Security.
  assert.ok(afterWork(p, history, { draw: 0.052 }, NOW).lasted <= r.lasted);
  assert.ok(afterWork(p, history, { scene: 'cut' }, NOW).lasted <= r.lasted);
  assert.equal(afterWork({ a: {} }, history, {}, NOW), null);
  // The second line (Eli, Dec 12 2026): from 65 the pile also pays for Medicare, a supplement and out of pocket,
  // $703 a month each person, and everyday spending eases to 80% from 75 and 70% from 85. Long-term care at the end
  // is a what-if that can only make it harder.
  assert.equal(Math.round(r.medicare), 703);
  assert.match(r.how, /everyday spending \(all of it, 80% from 75, 70% from 85\)/);
  assert.match(r.how, /plus Medicare, a supplement and out-of-pocket costs from 65 \(\$703 a month each person\)/);
  const cared = afterWork(p, history, { care: 4 }, NOW);
  assert.equal(cared.care, 4);
  assert.match(cared.how, /plus 4 years of long-term care at the end \(\$74,400 a year\)/);
  assert.ok(cared.lasted <= r.lasted);
  assert.ok(Math.min(...cared.worst.pile) <= Math.min(...r.worst.pile));
  // A person's own number moves it. The pile is the FI number, so a dearer supplement makes the pile to reach
  // bigger: the extra cost for a year over the 4% taken each year.
  const dear = afterWork({ ...p, quotes: { 'after.supplement': 900 } }, history, {}, NOW);
  assert.equal(Math.round(dear.medicare), 1413);
  near(dear.start - r.start, ((900 - REF.health.later.supplement.v) * 12) / 0.04);
});

test('tax on what comes out: a pre-tax pile owes it, a Roth pile does not', () => {
  const pre = base(),
    roth = base({ roth_split: 'roth' });
  pre.accounts = [{ id: 'k', kind: 'k401', bal: 50000 }];
  roth.accounts = [{ id: 'r', kind: 'roth', bal: 50000 }];
  roth.a.match_amt = 0;
  assert.deepEqual(pileMix(roth, 50), { pre: 0, free: 1, taxable: 0 });
  assert.ok(pileMix(pre, 50).pre === 1);
  const a = afterWork(pre, history, { health: 0, scene: 'none' }, NOW),
    b = afterWork(roth, history, { health: 0, scene: 'none' }, NOW);
  assert.ok(a.taxFirst > 500, String(a.taxFirst));
  assert.equal(b.taxFirst, 0);
  assert.ok(a.lasted <= b.lasted);
  assert.match(a.how, /Tax on what comes out is counted/);
  // Before the tax questions, it says so and counts none.
  const early = afterWork(base({ filing: undefined }), history, {}, NOW);
  assert.equal(early.taxFirst, null);
  assert.match(early.how, /not counted until the pay and tax questions/);
});

test('tax on what comes out is lower from 65, with the larger deductions', () => {
  const p = base();
  p.accounts = [{ id: 'k', kind: 'k401', bal: 50000 }];
  // Medicare costs set to nothing, so both take the same amount out and only the deduction differs.
  p.quotes = Object.fromEntries(['partB', 'partD', 'supplement', 'pocket'].map(k => [`after.${k}`, 0]));
  const young = afterWork(p, history, { health: 0, scene: 'none' }, NOW);
  // The same person starting at 66: the first year already has the deduction at 65.
  const older = afterWork({ ...p, a: { ...p.a, age: 66, retire_age: 66 } }, history, { health: 0, scene: 'none' }, NOW);
  assert.ok(older.taxFirst < young.taxFirst, `${older.taxFirst} vs ${young.taxFirst}`);
});

test('the claim table runs the same plan at 62, 67 and 70', () => {
  const rows = claimTable(base(), history, {}, NOW);
  assert.deepEqual(
    rows.map(r => r.claim),
    [62, 67, 70]
  );
  assert.ok(rows[0].monthly < rows[1].monthly && rows[1].monthly < rows[2].monthly);
  assert.ok(rows.every(r => r.runs > 0 && r.total > 0));
  assert.deepEqual(claimTable(base({ filing: undefined }), history, {}, NOW), []);
});

test('health insurance: the benchmark for the state is the start, unless it is already in spending', () => {
  assert.equal(healthChoices(base(), 55)[1][0], REF.health.NY);
  assert.equal(healthChoices(base({ state: 'none' }), 40)[1][0], REF.health.us);
  assert.equal(healthChoices(base(PAIR), 55)[1][0], REF.health.NY * 2);
  assert.equal(healthChoices(base({ health: 'market' }), 55)[1][0], 0);
});

test('outside New York the price rises with age along the federal curve; in New York it does not', () => {
  const ratios = REF.health.curve.ratios,
    at = age => ratios[age - REF.health.curve.from];
  assert.equal(ratios.length, 44);
  assert.deepEqual([at(21), at(40), at(60), at(64)], [1, 1.278, 2.714, 3]);
  const away = base({ state: 'none' });
  assert.equal(benchmarkAt(away, 40), REF.health.us);
  assert.ok(Math.abs(benchmarkAt(away, 60) - (REF.health.us * 2.714) / 1.278) < 1e-9, 'about double by 60');
  assert.equal(benchmarkAt(away, 65), 0, 'Medicare from 65');
  assert.equal(benchmarkAt(base(), 60), REF.health.NY, 'New York does not price by age');
  // A partner four years older leaves the plan four years sooner.
  const pair = base({ ...PAIR, state: 'none', p_age: 35 });
  assert.ok(Math.abs(benchmarkAt(pair, 62) - (REF.health.us * at(62)) / 1.278) < 1e-9, 'only you are under 65');
  // In the test, each year before 65 is priced at that year's age: the last year costs more than the first.
  const r = afterWork(away, history, {}, NOW);
  assert.match(r.how, /the price moves with age/);
  assert.doesNotMatch(afterWork(base(), history, {}, NOW).how, /the price moves with age/);
  assert.ok(r.lasted <= afterWork(base({ state: 'none' }), history, { health: 0 }, NOW).lasted);
});

test('a survivor keeps the larger benefit, and waiting to claim raises what is left', () => {
  const p = base({ ...PAIR, ss_pia: 3000, p_ss_pia: 1200 }),
    at = claim => socialSecurity(p, { stop: 62, claim }, NOW);
  const s67 = at(67),
    [you, partner] = s67.survivor;
  assert.equal(you.keeps, 3000, 'you keep your own, the larger one');
  assert.equal(partner.keeps, 3000, 'your partner steps up to yours');
  assert.equal(s67.alone, 3000);
  assert.ok(s67.alone < s67.v, 'one benefit is less than the two together');
  assert.ok(at(70).alone > s67.alone && s67.alone > at(62).alone, 'waiting raises what the survivor keeps');
  // Claimed early, the one who is left gets at least 82.5% of the full benefit of the one who died.
  assert.ok(Math.abs(at(62).survivor[1].keeps - 0.825 * 3000) < 1e-9);
  assert.match(s67.how, /keeps the larger benefit, not both/);
  assert.equal(socialSecurity(base({ ss_pia: 2000 }), { stop: 62, claim: 67 }, NOW).survivor, null);
  assert.equal(claimTable(p, history, {}, NOW).find(r => r.claim === 67).alone, 3000);
});

test('pay over the limit holds back a benefit started before full retirement age', () => {
  const p = base({ ss_pia: 2000 }),
    ss = socialSecurity(p, { stop: 55, claim: 62 }, NOW),
    line = REF.socialSecurity.earningsTest.exempt;
  assert.equal(line, 24480);
  assert.equal(heldBack(ss, 63, [line]), 0, 'at the line nothing is held');
  assert.equal(heldBack(ss, 63, [line + 10000]), 5000, '$1 for every $2 over it');
  assert.equal(heldBack(ss, 63, [500000]), ss.people[0].own * 12, 'never more than the benefit');
  assert.equal(heldBack(ss, 61, [60000]), 0, 'not before it has started');
  assert.equal(heldBack(ss, 67, [60000]), 0, 'not from full retirement age');
  // In the plan's test: part-time pay of $3,000 a month while claiming at 62 holds some back and says so.
  const rich = base({ age: 60, ss_pia: 2000 });
  rich.accounts[1].bal = 2000000;
  const early = afterWork(rich, history, { claim: 62, part: 3000 }, NOW);
  assert.equal(early.stop, 60);
  // $36,000 a year of pay is $11,520 over the line: $5,760 held in each of the five years from 62 to 66.
  assert.equal(early.held, 5 * 5760);
  assert.match(early.how, /\$28,800 of benefits is held back/);
  assert.equal(afterWork(base(), history, { claim: 67, part: 3000 }, NOW).held, 0);
});
