// The one adapter to the retirement engine of Zack Williams (game/vendor/retire-engine.js, MIT license, credit
// and license text in game/vendor/RETIRE-ENGINE-LICENSE.txt). It turns a SLAM plan into his scenario, runs his
// random markets and his solver, and turns his results back into SLAM numbers in today's dollars.
// Nothing else in the app calls the engine. The engine is handed in (E), so this file has no global.
//
// His engine counts in future dollars. The adapter sets his fixed-inflation mode, so every number can be turned
// back into today's dollars exactly. The seed is fixed, so the same plan gives the same answer.
import { RULES, ACCOUNT_KINDS, SIM } from './rules.js?v=afc8da44';
import { couple, both } from './picture.js?v=afc8da44';
import { basics, monthlyFor } from './retire.js?v=afc8da44';
import { forecast } from './forecast.js?v=afc8da44';
import { taxes } from './tax.js?v=afc8da44';
import { socialSecurity } from './social.js?v=afc8da44';
import { healthChoices } from './later.js?v=afc8da44';
import { medicareMonth } from './after.js?v=afc8da44';
import { WAYS, strategy, mixOf } from './retireways.js?v=afc8da44';
import { money } from './fmt.js?v=afc8da44';

export const CREDIT = 'Random markets by the retirement engine of Zack Williams (MIT license).';
export const SEED = 20261123;
export const RUNS = 1000;
export const TARGET = 0.9;
export { WAYS };

/** @typedef {any} Facts */
// THE PLAN AS PLAIN FACTS, all in today's dollars. x can set stop, spend (a year), monthly, claim, stocks.
// Returns null until the plan has an age, spending and investments.
export function factsOf(p, x = {}, now = new Date()) {
  const b = basics(p);
  if (!b) return null;
  const fc = forecast(p, now),
    t = taxes(p),
    age = Math.round(b.age),
    stop = Math.round(x.stop ?? Math.max(age, fc?.fiAge ?? b.stop)),
    claim = x.claim ?? 67,
    ss = socialSecurity(p, { stop, claim }, now),
    rothShare = { roth: 1, both: 0.5 }[p.a?.roth_split] ?? 0,
    put = (x.monthly ?? both(p, 'retire_monthly')) * 12,
    kindOf = k => ({ k401: 'pre', ira: 'pre', roth: 'free', hsa: 'free' })[k] ?? 'taxable',
    have = { pre: 0, free: 0, taxable: 0 };
  for (const a of p.accounts ?? []) {
    if (['retire', 'invest'].includes(ACCOUNT_KINDS[a.kind]?.bucket)) have[kindOf(a.kind)] += a.bal ?? 0;
  }
  // Money with no account behind it (a typed total) counts as pre-tax, the most common kind.
  const listed = have.pre + have.free + have.taxable;
  if (b.invested > listed) have.pre += b.invested - listed;
  const people = couple(p) ? 2 : 1,
    // The plan's own forecast invests what is left over once debts and cash goals are done. The same pace goes in
    // here, so both answers are about one plan: the money the forecast has at the stop age, as an even amount a
    // month. What is over the retirement money from pay goes to a regular investing account.
    onPace = x.monthly == null && fc ? fc.vals[stop - age] : null,
    pace = onPace > b.invested && stop > age ? (monthlyFor(b.invested, onPace, (stop - age) * 12, b.R) ?? 0) : 0,
    extra = Math.max(0, pace * 12 - put - both(p, 'match_amt') * 12 - (p.a?.adj_invest ?? 0) * 12);
  return {
    name: 'Your plan',
    age,
    stop,
    end: RULES.planToAge,
    filing: t?.filing ?? (couple(p) ? 'joint' : 'single'),
    state: /^[A-Z]{2}$/.test(p.a?.state ?? '') ? p.a.state : '',
    gross: t?.gross ?? 0,
    have,
    // What goes in each year until work stops: [pre-tax, tax-free, regular account]. The match is pre-tax.
    add: { pre: put * (1 - rothShare), free: put * rothShare, taxable: (p.a?.adj_invest ?? 0) * 12 + extra },
    match: both(p, 'match_amt') * 12,
    spend: x.spend ?? b.s * 12,
    // Health: your own cover until Medicare, then Medicare premiums and out-of-pocket costs for each person.
    cover: Number(healthChoices(p, stop)?.[1]?.[0] ?? 0) * 12,
    medicare: medicareMonth(p) * 12 * people,
    benefit: ss ? ss.people.reduce((sum, who) => sum + who.full + (who.topUp ?? 0), 0) : 0,
    claim,
    stocks: x.stocks ?? 0.75,
    inflation: SIM.inflation,
    fixed: x.fixed ?? null,
  };
}

// THE SCENARIO in his type. o: way, rate, conversions (true or false), runs, seed, plan (true: spending is the
// plan's own list of costs. false: the way to take money out sets the spending).
export function scenarioOf(E, f, o = {}) {
  const D = E.defaults,
    alloc = mixOf(f.stocks),
    // A fixed return is given after inflation in SLAM. His engine wants it before inflation.
    fixed = f.fixed == null ? null : (1 + f.fixed) * (1 + f.inflation) - 1,
    account = (id, type, balance, yearly, match) => ({
      id,
      owner: 'self',
      label: id,
      type,
      balance,
      // His engine taxes tax-free (Roth) money once more has come out than went in. From 59 and a half, with the
      // account five years old, the IRS taxes none of it. So for a stop age of 60 or later the amount that went in
      // is set far above anything that can come out. A plan that stops sooner keeps his rule (the careful side).
      costBasis: type === 'roth_ira' && f.stop >= 60 ? QUALIFIED : balance,
      annualContribution: yearly,
      employerMatch: match,
      contributionEndAge: f.stop,
      allocation: alloc,
      useGlidePath: false,
      glidePath: [],
      fixedAnnualReturn: fixed,
    }),
    cost = (id, label, yearly, from, to) => ({
      id,
      label,
      category: 'essential',
      annualAmount: yearly,
      startAge: from,
      endAge: to,
      inflationRate: null,
    }),
    // Everyday spending eases with age, in the same steps as the rest of SLAM.
    phases = RULES.phases.map((ph, i) =>
      cost(
        `spend-${i}`,
        'Everyday spending',
        f.spend * ph.part,
        Math.max(f.stop, ph.from),
        ph.to >= f.end ? null : ph.to - 1
      )
    ),
    costs = [
      ...phases.filter(c => c.endAge == null || c.endAge >= f.stop),
      f.cover > 0 &&
        f.stop < RULES.medicareAge &&
        cost('cover', 'Health cover', f.cover, f.stop, RULES.medicareAge - 1),
      f.medicare > 0 && cost('medicare', 'Medicare', f.medicare, Math.max(f.stop, RULES.medicareAge), null),
    ].filter(Boolean),
    // His engine reads the calendar itself, so the birth year is counted from the real year.
    birth = new Date().getFullYear() - f.age,
    // SLAM tests the money to the start of the last age. His last year is the one before it.
    last = Math.max(f.stop + 1, f.end - 1);
  return {
    ...D.createDefaultScenario(),
    id: 'slam-plan',
    name: f.name,
    isBaseline: true,
    profile: {
      id: 'slam-profile',
      name: f.name,
      birthYear: birth,
      birthMonth: 1,
      sex: 'female',
      retirementAge: f.stop,
      filingStatus: { joint: 'married_filing_jointly', head: 'head_of_household' }[f.filing] ?? 'single',
      stateOfResidence: f.state,
      spouse: null,
      planningHorizonAge: last,
    },
    accounts: [
      account('pre-tax', 'traditional_401k', f.have.pre, f.add.pre, f.match),
      account('tax-free', 'roth_ira', f.have.free, f.add.free, 0),
      account('regular', 'taxable', f.have.taxable, f.add.taxable, 0),
    ].filter(a => a.balance > 0 || a.annualContribution > 0 || a.employerMatch > 0),
    incomeSources:
      f.gross > 0 && f.age < f.stop
        ? [
            {
              id: 'pay',
              owner: 'self',
              label: 'Pay',
              type: 'salary',
              annualAmount: f.gross,
              startAge: f.age,
              endAge: f.stop,
              inflationAdjusted: true,
              growthRate: 0,
              taxable: true,
              endsAtRetirement: true,
            },
          ]
        : [],
    expenses: o.plan === false ? [] : costs,
    lifeEvents: [],
    socialSecurity: {
      ...D.DEFAULT_SS_CONFIG,
      colaRate: f.inflation,
      self: {
        enabled: f.benefit > 0,
        fraMonthlyBenefit: Math.round(f.benefit),
        claimingAge: f.claim,
        fra: D.fraForBirthYear(birth),
      },
      spouse: null,
    },
    withdrawalStrategy: strategy(o.way, o.rate),
    withdrawalOrder: { ...D.DEFAULT_WITHDRAWAL_ORDER, rothConversionEnabled: !!o.conversions },
    simulationConfig: {
      ...D.DEFAULT_SIMULATION_CONFIG,
      iterations: o.runs ?? RUNS,
      seed: o.seed ?? SEED,
      inflationMode: 'fixed',
      fixedInflationRate: f.inflation,
      longevityModel: 'fixed_age',
      fixedEndAge: last,
    },
  };
}

// HIS RESULT AS SLAM NUMBERS, in today's dollars.
// His rows for an age hold the money at the END of that year, in the dollars of the end of that year. SLAM shows
// money at the START of an age, so a row moves to the next age and comes back one more year of prices.
export function summaryOf(res, scn) {
  const now = res.wealthByYear?.[0]?.age ?? scn.profile.retirementAge,
    rate = scn.simulationConfig.fixedInflationRate,
    today = (v, age) => Math.round((v ?? 0) / (1 + rate) ** Math.max(0, age - now)),
    stop = scn.profile.retirementAge,
    rows = list =>
      (list ?? []).map(r => ({
        age: r.age,
        low: today(r.p10, r.age),
        mid: today(r.p50, r.age),
        high: today(r.p90, r.age),
      })),
    sum = list => list.reduce((s, r) => s + r.mid, 0),
    spending = rows(res.spendingByYear).filter(r => r.age >= stop),
    required = rows(res.rmdByYear).filter(r => r.mid > 0),
    conversions = rows(res.rothConversionByYear).filter(r => r.mid > 0),
    of100 = Math.round(res.successRate * 100),
    have = scn.accounts.reduce((s, a) => s + a.balance, 0),
    bands = [
      { age: now, p10: have, p25: have, p50: have, p75: have, p90: have },
      ...(res.wealthByYear ?? []).map(r => ({
        age: r.age + 1,
        p10: today(r.p10, r.age + 1),
        p25: today(r.p25, r.age + 1),
        p50: today(r.p50, r.age + 1),
        p75: today(r.p75, r.age + 1),
        p90: today(r.p90, r.age + 1),
      })),
    ];
  return {
    // "X of 100 work": the count of the random markets in which the money lasted to the last age.
    of100,
    say: `${of100} of 100 work`,
    share: res.successRate,
    atStop: bands.find(r => r.age === stop)?.p50 ?? have,
    atEnd: bands.at(-1).p50,
    bands,
    spending,
    first: spending[0]?.mid ?? 0,
    lean: spending.length ? Math.min(...spending.map(r => r.low)) : 0,
    tax: sum(rows(res.taxByYear).filter(r => r.age >= stop)),
    required,
    requiredFrom: required[0]?.age ?? null,
    conversions,
    converted: sum(conversions),
    warnings: res.warnings ?? [],
  };
}

const QUALIFIED = 1e12;
const NO_BENEFIT = '. Social Security is not counted until the pay and tax questions are answered';
const sayRuns = scn =>
  `${scn.simulationConfig.iterations.toLocaleString('en-US')} random markets, the same ones each time ` +
  `(a fixed seed), to age ${scn.profile.planningHorizonAge + 1}. Prices rise ` +
  `${(scn.simulationConfig.fixedInflationRate * 100).toFixed(0)}% ` +
  `a year and every number here is in today's dollars. The market numbers are the engine's own. ${CREDIT}`;

// RANDOM MARKETS for the plan as it is: { of100, say, bands, ..., v, how }.
export function runPlan(E, f, o = {}) {
  const scn = scenarioOf(E, f, { plan: true, ...o }),
    s = summaryOf(E.runSimulation(scn), scn);
  return {
    ...s,
    v: s.of100,
    how:
      `Start today with ${money(f.have.pre + f.have.free + f.have.taxable)}` +
      (f.age < f.stop
        ? `, add ${money((f.add.pre + f.add.free + f.add.taxable + f.match) / 12)} a month (the pace of your plan)`
        : '') +
      ` and stop work at ${f.stop}. ` +
      `From then the money pays for ${money(f.spend)} a year of everyday spending (less as you age), health costs ` +
      `and tax${f.benefit > 0 ? `, less Social Security from ${f.claim}` : NO_BENEFIT}. ` +
      `In ${s.of100} of 100 markets the money lasted. ${sayRuns(scn)}`,
  };
}

// The share taken in the first year: what the plan needs in the first year over the money at the stop age.
const firstRate = base => (base.atStop > 0 ? base.first / base.atStop : RULES.withdrawal);

// "TRY ANOTHER WAY TO TAKE MONEY OUT": each of his methods on the same plan and the same markets.
// The method sets the spending here, so each row says what a year pays as well as how often the money lasts.
export function tryWays(E, f, o = {}) {
  const base = runPlan(E, f, o);
  return WAYS.map(w => tryWay(E, f, w[0], base, o));
}
// One of the ways, next to the plan run it starts from (base: what runPlan gave).
export function tryWay(E, f, id, base, o = {}) {
  const [, name, line] = WAYS.find(w => w[0] === id),
    scn = scenarioOf(E, f, { ...o, plan: false, way: id, rate: firstRate(base) }),
    s = summaryOf(E.runSimulation(scn), scn);
  return {
    id,
    name,
    line,
    of100: s.of100,
    say: s.say,
    first: s.first,
    lean: s.lean,
    atEnd: s.atEnd,
    v: s.of100,
    how:
      `${line} First year: ${money(s.first)}. The leanest year in a poor market (the 10th of 100): ${money(s.lean)}. ` +
      `Money left at ${f.end} in the middle market: ${money(s.atEnd)}. ${s.of100} of 100 work. ${sayRuns(scn)}`,
  };
}

// ROTH CONVERSIONS: the same plan with and without moving pre-tax money to Roth in the low-tax years.
export function tryConversions(E, f, o = {}) {
  const off = runPlan(E, f, { ...o, conversions: false }),
    on = runPlan(E, f, { ...o, conversions: true }),
    more = on.atEnd - off.atEnd;
  return {
    off,
    on,
    moved: on.converted,
    years: on.conversions.map(r => r.age),
    v: more,
    how:
      on.converted > 0
        ? `With conversions the plan moves ${money(on.converted)} from pre-tax to Roth between ${on.conversions[0].age} ` +
          `and ${on.conversions.at(-1).age}, up to the top of the 22% bracket each year, and pays the tax then. ` +
          `Money left at ${f.end} in the middle market: ${money(on.atEnd)} with, ${money(off.atEnd)} without. ` +
          `${on.of100} of 100 work with, ${off.of100} of 100 without.`
        : 'There is no pre-tax money to move, or no low-tax year to move it in, so conversions change nothing here.',
  };
}

// REQUIRED WITHDRAWALS: what the IRS makes you take from pre-tax money each year, in the middle market.
export function requiredOut(E, f, o = {}) {
  const s = runPlan(E, f, o);
  return {
    rows: s.required,
    from: s.requiredFrom,
    v: s.required[0]?.mid ?? 0,
    how: s.required.length
      ? `From ${s.requiredFrom} the IRS makes you take a share of pre-tax money each year, by its table. ` +
        `The first year is about ${money(s.required[0].mid)} and the largest is about ` +
        `${money(Math.max(...s.required.map(r => r.mid)))} (the middle market).`
      : 'There is no pre-tax money in this plan, so nothing has to come out.',
  };
}

// A solver trial: the same scenario with the runs and the seed the solver asks for.
const trial = E => (scn, t) =>
  Promise.resolve(
    E.runSimulation({ ...scn, simulationConfig: { ...scn.simulationConfig, iterations: t.iterations, seed: t.seed } })
  );

// "WHAT ONE CHANGE GETS THIS TO 90 OF 100": his solver, asked three ways. Each row is one change on its own.
// Returns a promise of { now, done, rows[{ id, say, size, ok }], best }.
export async function oneChange(E, f, o = {}) {
  const scn = scenarioOf(E, f, { plan: true, runs: 500, ...o }),
    base = summaryOf(E.runSimulation(scn), scn),
    targets = { retirementAge: f.stop, annualSpend: f.spend, successRate: o.target ?? TARGET },
    opts = { searchIterations: 200, validationIterations: 300 },
    ask = question => E.solve(scn, { question, targets }, trial(E), opts),
    want = Math.round((o.target ?? TARGET) * 100),
    yearly = f.add.pre + f.add.free + f.add.taxable;
  if (base.of100 >= want) return { now: base.of100, done: true, rows: [], best: null, want };
  const [later, save, spend] = [
    await ask('earliest_retirement_age'),
    await ask('required_savings'),
    await ask('sustainable_spend'),
  ];
  const rows = [
    {
      id: 'later',
      say: `Stop work at ${Math.round(later.solvedValue)} in place of ${f.stop}`,
      size: Math.max(0, later.solvedValue - f.stop) / Math.max(1, f.stop - f.age),
      ok: !!later.converged && later.solvedValue > f.stop,
    },
    {
      id: 'save',
      say: `Invest ${money(Math.max(0, (save.solvedValue - yearly) / 12))} more a month until then`,
      size: Math.max(0, save.solvedValue - yearly) / Math.max(1, f.gross || f.spend),
      ok: !!save.converged && save.solvedValue > yearly && f.age < f.stop,
    },
    {
      id: 'spend',
      say: `Spend ${money(spend.solvedValue / 12)} a month in place of ${money(f.spend / 12)}`,
      size: Math.max(0, f.spend - spend.solvedValue) / Math.max(1, f.spend),
      ok: !!spend.converged && spend.solvedValue < f.spend,
    },
  ];
  // The one change: the smallest step next to its own lever (years left at work, pay, spending).
  const best = rows.filter(r => r.ok).sort((a, b) => a.size - b.size)[0] ?? null;
  return { now: base.of100, done: false, rows, best, want };
}
