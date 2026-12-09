// SPDX-License-Identifier: AGPL-3.0-only
// Social Security for the household, in today's dollars: each person's benefit from their statement or estimated
// from pay, the age each one starts, a spouse's top-up, and three ways the future could go (as promised, the cut
// the trustees project, or nothing). Same formulas as js/math/socialsecurity.js (checked in
// app/test/later.test.js). Also what one of a couple keeps when the other dies, and the limit on pay while a
// benefit has started before full retirement age. Pure.
import { REF } from './ref.js?v=877bc4d2';
import { val, couple, payOf } from './picture.js?v=877bc4d2';
import { taxes } from './tax.js?v=877bc4d2';
import { money, pct } from './fmt.js?v=877bc4d2';

export const CLAIMS = [
  [62, 'At 62'],
  [67, 'At 67'],
  [70, 'At 70'],
];
const fund = REF.socialSecurity.trustFund;
export const SCENES = [
  ['full', 'As promised'],
  ['cut', `${pct(fund.payable)} from ${fund.year} (the law as it stands)`],
  ['none', 'Count none of it'],
];

// Full retirement age in months, from the birth year (Social Security's table).
function fullAge(birthYear) {
  let out = REF.socialSecurity.fra[0][1];
  for (const [from, m] of REF.socialSecurity.fra) if (birthYear >= from) out = m;
  return out;
}

// The benefit at full retirement age, estimated from pay: today's pay every year from 22 to the stop age, the best
// 35 years averaged (short careers count zeros), through Social Security's three-step formula.
export function fullBenefit(gross, stop) {
  const ss = REF.socialSecurity,
    years = Math.max(0, Math.min(ss.computationYears, stop - ss.careerStartAge)),
    aime = (Math.min(gross, REF.tax.socialSecurityWageBase) * years) / ss.computationYears / 12;
  return (
    ss.piaRate1 * Math.min(aime, ss.bendPoint1) +
    ss.piaRate2 * Math.max(0, Math.min(aime, ss.bendPoint2) - ss.bendPoint1) +
    ss.piaRate3 * Math.max(0, aime - ss.bendPoint2)
  );
}

// The share of the full benefit you get for starting at this age: less for early, more for waiting, up to 70.
export function claimShare(claim, birthYear) {
  const ss = REF.socialSecurity,
    early = fullAge(birthYear) - Math.min(Math.max(claim, ss.earliestAge), ss.latestAge) * 12;
  return early <= 0
    ? 1 + (ss.delayedPerYear / 12) * -early
    : 1 - Math.min(early, 36) * ss.earlyFirst36 - Math.max(0, early - 36) * ss.earlyBeyond;
}

// One person's benefit a month. gross: today's pay for a year. stop: the age work stops. claim: the age it starts.
export function benefit({ gross, stop, claim, birthYear }) {
  const full = fullBenefit(gross, stop),
    factor = claimShare(claim, birthYear);
  return { full, factor, v: full * factor };
}

// A spouse's top-up at this start age: half the partner's full benefit, less your own, never below zero. Smaller
// when it starts early; no larger for waiting past full retirement age.
export function spouseTopUp(own, other, startAge, birthYear) {
  const ss = REF.socialSecurity,
    early = Math.max(0, fullAge(birthYear) - startAge * 12),
    share = 1 - Math.min(early, 36) * ss.spousalFirst36 - Math.max(0, early - 36) * ss.spousalBeyond;
  return Math.max(0, ss.spousalShare * other - own) * share;
}

// The household's benefits. stop: your age when work stops. claim: the age each person starts. scene: see SCENES.
// Returns null until the pay and tax questions are answered. at(yourAge): a month of benefits when you are that age.
export function socialSecurity(p, { stop, claim = 67, scene = 'full' }, now = new Date()) {
  const t = taxes(p),
    age = val(p, 'age');
  if (!t || age == null || scene === 'none') return null;
  const two = couple(p),
    mine = payOf(p, '').v ?? 0,
    theirs = two ? (payOf(p, 'p_').v ?? 0) : 0,
    // Each person's part of the household's pay before tax, by the share of take-home each brings in.
    part = who => (mine + theirs > 0 ? (who === 'p_' ? theirs : mine) / (mine + theirs) : two ? 0.5 : 1);
  const people = (two ? ['', 'p_'] : ['']).map(pre => {
    const theirAge = val(p, `${pre}age`) ?? age,
      birthYear = now.getFullYear() - theirAge,
      told = val(p, `${pre}ss_pia`),
      // Both stop at the same time: a partner of another age stops at their own age then.
      // A partner who keeps working after you stop adds those years to their record.
      more = pre ? ({ y5: 5, y10: 10 }[p.a?.p_stop] ?? 0) : 0,
      full = told ?? fullBenefit(t.gross * part(pre), stop + theirAge - age + more);
    return {
      who: pre ? 'Your partner' : 'You',
      told: told != null,
      full,
      own: full * claimShare(claim, birthYear),
      factor: claimShare(claim, birthYear),
      // This person's pay for a year before tax, and your age when they reach full retirement age.
      gross: t.gross * part(pre),
      fullFrom: fullAge(birthYear) / 12 + age - theirAge,
      birthYear,
      // Your age when this person reaches the claim age.
      from: claim + age - theirAge,
    };
  });
  if (two) {
    const both = Math.max(people[0].from, people[1].from);
    people.forEach((me, i) => {
      const other = people[1 - i];
      // A spouse's top-up needs both to have filed. It starts at the later of the two.
      me.topUp = spouseTopUp(me.full, other.full, claim + both - me.from, me.birthYear);
      me.topUpFrom = both;
    });
  }
  const cut = yourAge => (scene === 'cut' && now.getFullYear() + yourAge - age >= fund.year ? fund.payable : 1),
    at = yourAge =>
      people.reduce(
        (sum, x) => sum + (yourAge >= x.from ? x.own : 0) + (x.topUp && yourAge >= x.topUpFrom ? x.topUp : 0),
        0
      ) * cut(yourAge);
  // When one of a couple dies, the other keeps the larger of the two benefits, not both. What the one who died
  // was getting counts, and never less than 82.5% of their full benefit when they started early (SSA's floor).
  const left = dead => Math.max(dead.own, dead.factor < 1 ? REF.socialSecurity.survivorFloor * dead.full : 0),
    survivor = two ? people.map((me, i) => ({ who: me.who, keeps: Math.max(me.own, left(people[1 - i])) })) : null;
  const last = Math.max(...people.map(x => x.from)),
    line = x =>
      `${x.who}: ${money(x.full)} a month at full retirement age (${x.told ? 'from the statement' : 'estimated from pay'}), ` +
      `${money(x.own)} starting at ${claim}${x.topUp > 0 ? `, plus ${money(x.topUp)} as a spouse` : ''}.`;
  return {
    v: at(last),
    from: Math.min(...people.map(x => x.from)),
    people,
    at,
    // What is left a month when one dies, for each of the two who could be left. alone: the smaller of them.
    survivor,
    alone: survivor ? Math.min(...survivor.map(x => x.keeps)) : null,
    how:
      `Social Security. ${people.map(line).join(' ')} ` +
      (scene === 'cut'
        ? `Counted at ${pct(fund.payable)} from ${fund.year}, what the trustees project if nothing changes. `
        : '') +
      `An estimate uses today's pay every year from 22 until work stops, the best 35 years averaged. ` +
      (survivor
        ? `When one of you dies the other keeps the larger benefit, not both: ` +
          `${survivor.map(x => `${x.who === 'You' ? 'you' : 'your partner'} alone ${money(x.keeps)}`).join(', ')} a month. ` +
          `The test above counts both of you living. `
        : '') +
      `Your statement at ssa.gov has your real number.`,
  };
}

// The limit on pay while a benefit has started before full retirement age: $1 of that person's own benefit is
// held back for every $2 they earn over the line. ss: what socialSecurity returns. earned: a year of pay before
// tax for each person, in the order of ss.people. Returns a year of benefits held back when you are yourAge.
// What is held back raises the benefit at full retirement age; that is not counted, so this leans careful.
export function heldBack(ss, yourAge, earned) {
  const rule = REF.socialSecurity.earningsTest;
  return ss.people.reduce((sum, x, i) => {
    const started = yourAge >= x.from && yourAge < x.fullFrom;
    return sum + (started ? Math.min(x.own * 12, Math.max(0, (earned[i] ?? 0) - rule.exempt) * rule.held) : 0);
  }, 0);
}
