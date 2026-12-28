// SPDX-License-Identifier: AGPL-3.0-only
// After work stops: Social Security matches the older math, the stress test replays history the way it says, and
// the plan's own test counts health insurance and Social Security.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import {
  stress,
  stressRandom,
  afterWork,
  claimTable,
  pileMix,
  healthChoices,
  benchmarkAt,
  WAYS,
} from '../js/math/retire/later.js';
import { stopAges } from '../js/math/retire/fi.js';
import { CLIENTS } from './clients.js';
import { benefit, socialSecurity, spouseTopUp, heldBack, SCENES } from '../js/math/retire/social.js';
import { taxes } from '../js/math/tax/tax.js';
import { healthPile, fiSay } from '../js/math/retire/after.js';
import { retirement } from '../js/math/retire/retire.js';
import { forecast } from '../js/math/plan/forecast.js';
import { REF } from '../js/math/core/ref.js';
import { RULES } from '../js/math/core/rules.js';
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
  // Before filing status and state are answered the benefit is still estimated, from pay worked back with the usual
  // filing status, and marked as an estimate. With no pay and no statement number there is nothing to go by.
  const early = socialSecurity(base({ filing: undefined, state: undefined }), { stop: 60 }, NOW);
  assert.ok(early.v > 0 && early.estimated);
  assert.match(early.how, /Pay before tax is itself a guess/);
  assert.equal(socialSecurity(base(), { stop: 60 }, NOW).estimated, false);
  assert.equal(socialSecurity(base({ filing: undefined, pay_amt: undefined }), { stop: 60 }, NOW), null);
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

test('the health part of the FI number, worked by hand: stopping at 45 and at 65 (Eli, answer to 682)', () => {
  const L = REF.health.later,
    H = x => healthPile(base(), { draw: 0.04, grow: 0.07, ...x });
  // From 65, each person, a month: Medicare Part B $202.90, a drug plan $38.99 and $271 out of pocket = $512.89.
  // The $271 is the average over people with and without a supplement, so no supplement is added on top.
  const month = L.partB.v + L.partD.v + L.pocket.v;
  near(month, 512.89);
  // A year is $6,154.68. Taking 4% a year, that needs $153,867 invested, on the day the person turns 65.
  const at65 = (month * 12) / 0.04;
  assert.equal(Math.round(at65), 153867);

  // STOPPING AT 65. The money is needed now, so no markdown, and there are no years of your own cover.
  const late = H({ at: 65 });
  near(late.lasting, 153867);
  assert.equal(late.bridge, 0);
  assert.equal(late.months, 0);
  assert.equal(Math.round(late.v), 153867);
  // Older than 65 is the same: no markdown either.
  near(H({ at: 70 }).v, late.v);
  assert.equal(H({ at: 70 }).bridge, 0);

  // STOPPING AT 45, single, in New York. The $153,867 is needed in 20 years. Growing 7% a year it becomes
  // 1.07^20 = 3.8697 times as much, so $153,867 / 3.8697 = $39,762 is enough on the day work stops.
  const early = H({ at: 45 });
  near(1.07 ** 20, 3.869684462809);
  assert.equal(Math.round(early.lasting), 39762);
  // Your own cover from 45 to 65: 240 months at the New York benchmark plan, $1,041 a month. At full price that is
  // $249,840, or $12,492 a year for 20 years.
  assert.equal(REF.health.NY, 1041);
  assert.equal(early.months, 240);
  assert.equal(Math.round(early.bridgeFull), 249840);
  // Each year of cover is marked down for the years it waits (Eli, answer to 683). The first year is paid right
  // away: $12,492. The second waits a year: $12,492 / 1.07 = $11,675. The third: $12,492 / 1.07^2 = $10,911. The
  // twentieth waits 19 years: $12,492 / 1.07^19 = $3,454. All 20 added up:
  // $12,492 x (1 - 1 / 1.07^20) / (1 - 1 / 1.07) = $12,492 x 11.3356 = $141,604.
  let byYear = 0;
  for (let year = 0; year < 20; year += 1) byYear += 12492 / 1.07 ** year;
  near((1 - 1 / 1.07 ** 20) / (1 - 1 / 1.07), 11.335595242702);
  assert.equal(Math.round(12492 / 1.07), 11675);
  assert.equal(Math.round(12492 / 1.07 ** 19), 3454);
  near(early.bridge, byYear);
  assert.equal(Math.round(early.bridge), 141604);
  // Together $39,762 + $141,604 = $181,366. With the cover at full price it was $289,602, and counted the first
  // way (no markdown at all, a supplement added) it was $460,707.
  assert.equal(Math.round(early.v), 181366);
  assert.match(early.how, /\$153,867, needed at 65\. Growing 7% a year for the 20 years from 45, \$39,762 is enough/);
  assert.match(
    early.how,
    /your own cover for the 20 years from 45: \$249,840 at full price\. Each year of it is marked/
  );
  assert.match(early.how, /so \$141,604 is enough on the day work stops\.$/);
  // A part of a year works the same way: stopping at 64 and a half, the six months are paid right away, in full.
  const half = H({ at: 64.5 });
  assert.equal(half.months, 6);
  near(half.bridge, 6 * 1041);

  // Two people the same age: both parts double here (New York prices each person the same).
  const two = healthPile(base({ couple: 'yes', p_age: 31 }), { draw: 0.04, grow: 0.07, at: 45 });
  near(two.lasting, 2 * early.lasting);
  // A partner three years younger reaches 65 three years later: their part is marked down for 23 years, and
  // your own cover runs until they are 65 too.
  const gap = healthPile(base({ couple: 'yes', p_age: 28 }), { draw: 0.04, grow: 0.07, at: 45 });
  near(gap.lasting, at65 / 1.07 ** 20 + at65 / 1.07 ** 23);
  assert.equal(gap.months, 23 * 12);
  // Someone who already buys their own cover has it in their spending: nothing is added before 65.
  assert.equal(healthPile(base({ health: 'market' }), { draw: 0.04, grow: 0.07, at: 45 }).bridge, 0);
  // Part-time work that pays for cover (the Barista tap): the years before 65 are left out, the rest stays.
  const covered = H({ at: 45, cover: false });
  assert.equal(covered.bridge, 0);
  near(covered.v, early.lasting);
  // A price picked on After work stops replaces the benchmark: $500 a month for the 240 months, marked down the
  // same way ($6,000 a year x 11.3356).
  near(H({ at: 45, own: 500 }).bridgeFull, 500 * 240);
  near(H({ at: 45, own: 500 }).bridge, (6000 * (1 - 1 / 1.07 ** 20)) / (1 - 1 / 1.07));
  // Their own number for a Medicare cost replaces the typical one. A supplement is added only at their own price.
  const q = base();
  q.quotes = { 'after.pocket': L.pocket.v + 100 };
  near(healthPile(q, { draw: 0.04, grow: 0.07, at: 65 }).lasting, at65 + (100 * 12) / 0.04);
  q.quotes = { 'after.supplement': 190 };
  near(healthPile(q, { draw: 0.04, grow: 0.07, at: 65 }).lasting, at65 + (190 * 12) / 0.04);
});

test('one FI number: the health part is for the age the plan really gets there, and the two agree', () => {
  // The age wanted does not change the number: 45, 60 and 65 all give the same total and the same plan age.
  const at = age => retirement(base({ retire_age: age }), NOW),
    r = at(60);
  for (const age of [45, 65]) {
    assert.equal(at(age).fi, r.fi);
    assert.equal(at(age).planAge, r.planAge);
  }
  // retirement() is where every screen reads the FI number: the same total, and its two parts.
  const p = base(),
    fc = forecast(p, NOW);
  near(r.fiEveryday, (2900 * 12) / 0.04);
  assert.equal(r.fiHealth, fc.hp.v);
  assert.equal(r.fi, fc.fi);
  near(r.fi, r.fiEveryday + r.fiHealth);
  assert.equal(r.planAge, fc.fiAge);
  assert.equal(r.fiSay, fiSay(r.fiEveryday, r.fiHealth));
  assert.match(r.fiSay, /^\$870k for everyday life, plus \$\d+k for health$/);
  assert.match(r.how, /plus \$[\d,]+ for health and insurance/);
  // The plan gets this person there before 65, so the health part is the one for that age: the from-65 part
  // marked down from then, and their own cover from then to 65.
  assert.ok(fc.fiAge > 45 && fc.fiAge < 65);
  const there = healthPile(p, { draw: 0.04, grow: 0.07, at: fc.fiAge });
  near(fc.hp.v, there.v);
  assert.equal(there.months, Math.round((65 - fc.fiAge) * 12));
  // The two agree. Year by year (the forecast keeps what is invested at the start of each year): before the plan
  // gets there, what is invested does not cover the number for stopping that year; from then on it does.
  const need = year => r.fiEveryday + healthPile(p, { draw: 0.04, grow: 0.07, at: 31 + year }).v,
    first = Math.ceil(fc.fiAt / 12);
  assert.ok(fc.vals[first] >= need(first));
  assert.ok(fc.vals[first - 1] < need(first - 1));
  // A plan that gets there at 65 or later counts no cover of your own: a thin saver, nothing going in.
  const slow = base({ retire_monthly: 0, match_amt: 0, pay_amt: 3000 });
  const sf = forecast(slow, NOW);
  assert.ok(sf.fiAge == null || sf.fiAge >= 65);
  assert.equal(sf.hp.bridge, 0);
  near(sf.hp.v, ((REF.health.later.partB.v + REF.health.later.partD.v + REF.health.later.pocket.v) * 12) / 0.04);
});

test('stopping at an age uses the number for that age; Coast FI uses the number for 65 (Eli, answer to 683)', () => {
  // Single, 31, New York, $2,900 a month: $870,000 for everyday life at any age.
  const at = age => retirement(base({ retire_age: age }), NOW),
    r45 = at(45),
    r65 = at(65);
  // The main number and "work optional" do not move with the age wanted.
  assert.equal(r45.fi, r65.fi);
  assert.equal(r45.planAge, r65.planAge);
  // Stopping at 45: $870,000 + $39,762 (from 65, marked down 20 years) + $141,604 (20 years of cover, marked down)
  // = $1,051,366. Stopping at 65: $870,000 + $153,867 = $1,023,867.
  assert.equal(Math.round(r45.fiStop), 1051366);
  assert.equal(Math.round(r65.fiStop), 1023867);
  // The monthly amount gets what is invested ($15,000) to that number by that age: 14 years, or 34.
  const G = 1.07 ** (1 / 12),
    monthly = (target, months) => ((target - 15000 * G ** months) * (G - 1)) / (G ** months - 1);
  near(r45.need, monthly(1051366.4124775, 14 * 12));
  near(r65.need, monthly(1023867, 34 * 12));
  assert.match(r45.how, /the number for stopping at 45 is \$1,051,366 \(your own cover is counted from that age\)/);
  // Coast FI is the same whatever age is wanted: the number for 65, grown for the 34 years to 65.
  // $1,023,867 / 1.07^34 = $102,611.
  assert.equal(r45.coast, r65.coast);
  near(r65.coast, 1023867 / 1.07 ** 34);
  assert.equal(Math.round(r65.coast), 102611);
  assert.match(
    r65.how,
    /Saving can stop: the number for stopping at 65 is \$1,023,867\. .* the 34 years to 65 = \$102,611\./
  );
  // Someone already past 65 has no years to grow and no markdown.
  const old = retirement(base({ age: 67, retire_age: 70 }), NOW);
  near(old.coast, old.coastFi);
  near(old.coastFi, old.fiEveryday + 153867);
});

test('the plan test: the pile is spending over the rate, with health, Social Security and tax counted', () => {
  const p = base(),
    r = afterWork(p, history, {}, NOW);
  assert.equal(r.spend, 2900 * 12);
  // Everyday spending over the rate, plus the health part of the FI number.
  assert.equal(r.start, forecast(p, NOW).fi);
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
  // The second line (Eli, Dec 12 2026): from 65 the pile also pays for Medicare premiums and out of pocket,
  // $513 a month each person, and everyday spending eases to 80% from 75 and 70% from 85. Long-term care at the end
  // is a what-if that can only make it harder.
  assert.equal(Math.round(r.medicare), 513);
  assert.match(r.how, /everyday spending \(all of it, 80% from 75, 70% from 85\)/);
  assert.match(r.how, /plus Medicare premiums and out-of-pocket costs from 65 \(\$513 a month each person\)/);
  const cared = afterWork(p, history, { care: 4 }, NOW);
  assert.equal(cared.care, 4);
  assert.match(cared.how, /plus 4 years of long-term care at the end \(\$74,400 a year\)/);
  assert.ok(cared.lasted <= r.lasted);
  assert.ok(Math.min(...cared.worst.pile) <= Math.min(...r.worst.pile));
  // A person's own number moves it. A supplement is added only at their own price ($900 here), and the pile to
  // reach grows with it (and so the plan gets there a little later).
  const dear = afterWork({ ...p, quotes: { 'after.supplement': 900 } }, history, {}, NOW);
  assert.equal(Math.round(dear.medicare), 1413);
  assert.ok(dear.start > r.start && dear.stop >= r.stop);
  const mine = { ...p, quotes: { 'after.supplement': 900 } };
  near(dear.start, forecast(mine, NOW).fi);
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
  assert.equal(claimTable(base({ filing: undefined }), history, {}, NOW).length, 3);
  assert.deepEqual(claimTable(base({ pay_amt: undefined }), history, {}, NOW), []);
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

const client = (id, more = {}) => {
  const p = structuredClone(CLIENTS.find(c => c.id === id).plan);
  p.a = { ...p.a, ...more };
  return p;
};

test('before the tax questions Social Security is still counted, so the count does not swing on two taps', () => {
  // Dana, 61, with $2,700 on her statement and no filing status or state yet.
  const before = afterWork(client('near-retired'), history, {}, NOW),
    after = afterWork(client('near-retired', { filing: 'single', state: 'none' }), history, {}, NOW);
  assert.equal(before.ss.v, 2700);
  assert.equal(before.ss.estimated, false); // her own statement number, not an estimate
  assert.equal(before.start, after.start);
  // Only the tax on what comes out is still missing, and that is said.
  assert.equal(before.taxFirst, null);
  assert.ok(before.lasted >= after.lasted && after.lasted > before.runs * 0.9, `${before.lasted} ${after.lasted}`);
  // No statement number: estimated from pay worked back from take-home, and marked.
  const guess = afterWork(client('near-retired', { ss_pia: undefined }), history, {}, NOW);
  assert.ok(guess.ss.v > 1500 && guess.ss.estimated);
});

test('already retired: the test starts from the money they have and counts what comes in now', () => {
  // Ruth and Sam: $810,000 invested, $5,550 a month comes in, $4,500 goes out.
  for (const tax of [{}, { filing: 'joint', state: 'none' }]) {
    const r = afterWork(client('retired-couple', tax), history, {}, NOW);
    assert.equal(r.retired, true);
    assert.equal(r.start, 810000);
    assert.equal(r.stop, 68);
    assert.equal(r.comes, 5550 * 12);
    assert.equal(r.ss, null); // the benefit is in what comes in now: none is added on top
    assert.equal(r.lasted, r.runs);
    assert.match(r.how, /Start today, at 68, with the \$810,000 you have invested/);
    assert.match(r.how, /less the \$66,600 a year that comes in now/);
  }
  // A stop age tapped earlier means nothing to someone who has stopped.
  assert.equal(afterWork(client('retired-couple'), history, { stop: 75 }, NOW).stop, 68);
  assert.deepEqual(claimTable(client('retired-couple'), history, {}, NOW), []);
  assert.equal(stopAges(client('retired-couple'), NOW), null);
  // With less coming in than going out the money is drawn down, from the real amount.
  const short = client('retired');
  short.sources[0].amt = 900;
  const s = afterWork(short, history, {}, NOW);
  assert.equal(s.start, 260000);
  assert.ok(s.lasted < s.runs);
});

test('the age work stops: the plan age unless another is tapped, and both are named when they differ', () => {
  const p = client('near-retired'),
    ages = stopAges(p, NOW),
    r = afterWork(p, history, {}, NOW);
  assert.equal(ages.said, 66);
  assert.equal(ages.plan, r.stop);
  assert.equal(ages.say, `Your plan gets there at ${ages.plan}. You said 66.`);
  assert.deepEqual(
    ages.list.map(x => x[0]),
    [...new Set([ages.plan, 65, 66, 67, 70])].sort((a, b) => a - b)
  );
  assert.ok(ages.list.every(([a]) => a >= 61));
  // Tapping her own age: the test stops there, with the number for that age.
  const at66 = afterWork(p, history, { stop: 66 }, NOW),
    hp = healthPile(p, { draw: at66.draw, grow: 0.07, at: 66 });
  assert.equal(at66.stop, 66);
  near(at66.start, at66.spend / at66.draw + hp.v);
  // The same age said and reached: one line is enough.
  assert.equal(stopAges(client('near-retired', { retire_age: ages.plan }), NOW).say, null);
});

test('the random order is counted out of 100, never as a percent', () => {
  const t = stressRandom({ start: 1000000, spend: 40000, age: 65 }, history);
  assert.equal(t.of100, Math.round(t.share * 100));
  assert.match(afterWork(base(), history, {}, NOW).how, /in a random order it lasted in \d+ of 100 tries/);
});
