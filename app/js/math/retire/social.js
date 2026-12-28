// SPDX-License-Identifier: AGPL-3.0-only
// Social Security for the household, in today's dollars: each person's benefit from their statement or estimated
// from pay, the age each one starts, a spouse's top-up, and three ways the future could go (as promised, the cut
// the trustees project, or nothing). The rules are the shared core's own functions (shared/socialsecurity.js).
// Also what one of a couple keeps when the other dies, and the limit on pay while a benefit has started before
// full retirement age. Pure.
import { REF } from '../core/ref.js?v=fdb502f6';
import {
  fullRetirementMonths,
  piaOf,
  claimFactor,
  spousalExcess,
  spousalFactor,
  aimeFromPay,
} from '../shared/socialsecurity.js?v=fdb502f6';
import { val, couple, payOf } from '../core/picture.js?v=fdb502f6';
import { isRetired } from '../core/income.js?v=fdb502f6';
import { taxes } from '../tax/tax.js?v=fdb502f6';
import { money, pct } from '../core/fmt.js?v=fdb502f6';
/** @typedef {import('../../types.js').Plan} Plan */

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

// The rules themselves come from the shared core (shared/socialsecurity.js): one function each for the web app, the
// game and this app. The lines below hand them this app's numbers.
const SS = REF.socialSecurity;
// Full retirement age in months, from the birth year (Social Security's table).
const fullAge = birthYear => fullRetirementMonths(birthYear, SS);

// The benefit at full retirement age, estimated from pay: today's pay every year from 22 to the stop age, the best
// 35 years averaged (short careers count zeros), through Social Security's three-step formula.
export const fullBenefit = (gross, stop) =>
  piaOf(aimeFromPay({ grossYear: gross, stopAge: stop }, SS, REF.tax.socialSecurityWageBase).aime, SS);

// The share of the full benefit you get for starting at this age: less for early, more for waiting, up to 70.
export const claimShare = (claim, birthYear) =>
  claimFactor(Math.min(Math.max(claim, SS.earliestAge), SS.latestAge) * 12, fullAge(birthYear), SS);

// One person's benefit a month. gross: today's pay for a year. stop: the age work stops. claim: the age it starts.
export function benefit({ gross, stop, claim, birthYear }) {
  const full = fullBenefit(gross, stop),
    factor = claimShare(claim, birthYear);
  return { full, factor, v: full * factor };
}

// A spouse's top-up at this start age: half the partner's full benefit, less your own, never below zero. Smaller
// when it starts early; no larger for waiting past full retirement age.
export const spouseTopUp = (own, other, startAge, birthYear) =>
  spousalExcess(own, other, SS) * spousalFactor(startAge * 12, fullAge(birthYear), SS);

// Pay before tax needs filing status and state. Until both are answered it is worked back from take-home with the
// usual filing status (joint for a couple, single for one person) and no state income tax, and marked as a guess,
// so a benefit can be estimated before the tax questions. t is null when there is no take-home to start from.
/** @param {Plan} p */
export function payFacts(p) {
  const t = taxes(p),
    a = p.a ?? {};
  if (t) return { t, guessed: false };
  const filing = a.filing ?? (couple(p) ? 'joint' : 'single');
  return { t: taxes({ ...p, a: { ...a, filing, state: a.state ?? 'none' } }), guessed: true };
}

// The household's benefits. stop: your age when work stops. claim: the age each person starts. scene: see SCENES.
// Each benefit is the number from the statement (ss_pia) when the person gave one, else an estimate from pay. With
// no statement number and no pay there is nothing to go by: null. Already retired: null too, because what comes
// in now already holds the benefit (math/retire/after.js lifeIncome). estimated: pay was a guess (payFacts).
// at(yourAge): a month of benefits when you are that age.
/** @param {Plan} p */
export function socialSecurity(p, { stop, claim = 67, scene = 'full' }, now = new Date()) {
  const { t: known, guessed } = payFacts(p),
    age = val(p, 'age'),
    told = ['', 'p_'].some(pre => val(p, `${pre}ss_pia`) != null),
    // With no pay from work today, what comes in stands in for it.
    yearPay = known ? known.pay || known.month * 12 : 0;
  if ((!known && !told) || age == null || scene === 'none' || isRetired(p)) return null;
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
      full = told ?? fullBenefit(yearPay * part(pre), stop + theirAge - age + more);
    return {
      who: pre ? 'Your partner' : 'You',
      told: told != null,
      full,
      own: full * claimShare(claim, birthYear),
      factor: claimShare(claim, birthYear),
      // This person's pay for a year before tax, and your age when they reach full retirement age.
      gross: yearPay * part(pre),
      fullFrom: fullAge(birthYear) / 12 + age - theirAge,
      birthYear,
      // Your age when this person reaches the claim age.
      from: claim + age - theirAge,
      // A spouse's top-up a month and your age when it starts (set below, for a couple).
      topUp: 0,
      topUpFrom: null,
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
    estimated: guessed && people.some(x => !x.told),
    how:
      `Social Security. ${people.map(line).join(' ')} ` +
      (scene === 'cut'
        ? `Counted at ${pct(fund.payable)} from ${fund.year}, what the trustees project if nothing changes. `
        : '') +
      `An estimate uses today's pay every year from 22 until work stops, the best 35 years averaged. ` +
      (guessed && people.some(x => !x.told)
        ? `Pay before tax is itself a guess here, worked back from take-home with the usual filing status ` +
          `and no state income tax where those two are not answered yet. `
        : '') +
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
