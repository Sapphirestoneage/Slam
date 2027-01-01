// The one adapter to the retirement engine of Zack Williams (game/vendor/retire-engine.js, MIT license, credit
// and license text in game/vendor/RETIRE-ENGINE-LICENSE.txt). It turns a SLAM plan into his scenario, runs his
// random markets, and turns his results back into SLAM numbers in today's dollars.
// Nothing else in the app calls the engine. The engine is handed in (E), so this file has no global.
//
// His engine counts in future dollars. The adapter sets his fixed-inflation mode, so every number can be turned
// back into today's dollars exactly. The seed is fixed, so the same plan gives the same answer.
import { RULES } from '../core/rules.js?v=3ab1b293';
import { WAYS, strategy, mixOf, factsOf, startSay, incomeSay } from './retireways.js?v=3ab1b293';
import { rmdAge } from '../tax/taxrules.js?v=3ab1b293';
import { money } from '../core/fmt.js?v=3ab1b293';

export const CREDIT = 'Random markets by the retirement engine of Zack Williams (MIT license).';
export const SEED = 20261123;
export const RUNS = 1000;
export const TARGET = 0.9;
export { WAYS, factsOf };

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
      // Money placed at the stop age has grown until then: half of it is growth, as the replay counts it.
      costBasis: type === 'roth_ira' && f.stop >= 60 ? QUALIFIED : balance * (f.placed ? 1 - RULES.gainShare : 1),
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
      // Goals after work stops: a cost in each of their years (his end age is the last year it is paid).
      ...(f.goals ?? []).map(([from, to, yearly, name], i) => cost(`goal-${i}`, name, yearly, from, to - 1)),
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
      // A conversion needs a Roth account to land in, so an empty one is kept when conversions are asked for.
    ].filter(
      a => a.balance > 0 || a.annualContribution > 0 || a.employerMatch > 0 || (o.conversions && a.id === 'tax-free')
    ),
    incomeSources: [
      ...(f.gross > 0 && f.age < f.stop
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
        : f.comes > 0
          ? [
              {
                // Already retired: what comes in now, as it lands (after tax), every year from today.
                id: 'comes',
                owner: 'self',
                label: 'What comes in now',
                type: 'pension',
                annualAmount: f.comes,
                startAge: f.age,
                endAge: last,
                inflationAdjusted: true,
                growthRate: 0,
                taxable: false,
                endsAtRetirement: false,
              },
            ]
          : []),
      // A pension the person typed in (retireways.js factsOf), to the end of the plan.
      ...(f.pension ? [{ ...f.pension, endAge: last }] : []),
    ],
    expenses: o.plan === false ? [] : costs,
    lifeEvents: [],
    socialSecurity: {
      ...D.DEFAULT_SS_CONFIG,
      colaRate: f.inflation,
      self: {
        enabled: f.benefit > 0,
        fraMonthlyBenefit: Math.round(f.benefit),
        claimingAge: f.claim,
        fra: D.fraForBirthYear(f.born ?? birth),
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
    of100,
    rest: 100 - of100,
    have,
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
    market: scn.simulationConfig.capitalMarketAssumptions,
    v: s.of100,
    how:
      startSay(f) +
      `From then the money pays for ${money(f.spend)} a year of everyday spending (less as you age), health costs` +
      `${f.goals?.length ? ', your goals after work stops' : ''} and tax${incomeSay(f)}. ` +
      `In ${s.of100} of 100 markets the money lasted. ${sayRuns(scn)}`,
  };
}

// The share taken in the first year: what the plan needs in the first year over the money at the stop age.
const firstRate = base => (base.atStop > 0 ? base.first / base.atStop : RULES.withdrawal);

// "TRY ANOTHER WAY TO TAKE MONEY OUT": each of his methods on the same plan and the same markets.
// The method sets the spending here, so each row says what a year pays as well as how often the money lasts.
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
    leanSay: s.lean > 0 ? money(s.lean) : '$0: nothing left to take',
    how:
      `Here the rule sets the spending, starting from the share the plan takes in its first year ` +
      `(${(firstRate(base) * 100).toFixed(1)}% of the money at ${f.stop}), with no easing as you age. That is why the ` +
      `count differs from the plan's own. The leanest year is the 10th lowest of 100 markets. ` +
      `Money left at ${f.end} in the middle market: ${money(s.atEnd)}. ${sayRuns(scn)}`,
  };
}

// ROTH CONVERSIONS: the same plan with and without moving pre-tax money to Roth in the low-tax years.
export function tryConversions(E, f, o = {}) {
  const off = runPlan(E, f, { ...o, conversions: false }),
    on = runPlan(E, f, { ...o, conversions: true }),
    more = on.atEnd - off.atEnd;
  const n = on.conversions.length,
    moved = on.converted,
    pre = f.have.pre + f.add.pre + f.match,
    say =
      moved > 0
        ? `Conversions move about ${money(moved / n)} a year for ${n} ${n === 1 ? 'year' : 'years'} ` +
          `(${on.conversions[0].age} to ${on.conversions.at(-1).age}), ${money(moved)} in all. ` +
          `Tax over the whole plan: ${money(on.tax)} with, ${money(off.tax)} without. ` +
          `That leaves ${more >= 0 ? 'more' : 'less'} at ${f.end} in the middle market` +
          (more >= 0 ? '.' : ', so it does not help this plan.')
        : pre > 0
          ? 'The engine moved nothing here. It converts only in years with room under the top of the 22% bracket ' +
            'while pre-tax money is still there, and this plan has no such year.'
          : 'There is no pre-tax money in this plan, so there is nothing to move.';
  return {
    off,
    on,
    moved,
    say,
    years: on.conversions.map(r => r.age),
    v: more,
    how:
      moved > 0
        ? `With conversions the plan moves ${money(moved)} from pre-tax to Roth between ${on.conversions[0].age} ` +
          `and ${on.conversions.at(-1).age}, up to the top of the 22% bracket each year, and pays the tax then. ` +
          `Money left at ${f.end} in the middle market: ${money(on.atEnd)} with, ${money(off.atEnd)} without. ` +
          `${on.of100} of 100 work with, ${off.of100} of 100 without. ${sayRuns(scenarioOf(E, f, o))}`
        : `${say} ${on.of100} of 100 work either way. ${sayRuns(scenarioOf(E, f, o))}`,
  };
}

// REQUIRED WITHDRAWALS: what the IRS makes you take from pre-tax money each year, in the middle market.
export function requiredOut(E, f, o = {}) {
  // By their own year of birth. A run that starts at 67 or later would read an older one from the age.
  const from = f.born == null ? 0 : rmdAge(f.born),
    rows = runPlan(E, f, o).required.filter(r => r.age >= from);
  return {
    rows,
    from: rows[0]?.age ?? null,
    v: rows[0]?.mid ?? 0,
    how: rows.length
      ? `From ${rows[0].age} the IRS makes you take a share of pre-tax money each year, by its table. ` +
        `The first year is about ${money(rows[0].mid)} and the largest is about ` +
        `${money(Math.max(...rows.map(r => r.mid)))} (the middle market).`
      : 'There is no pre-tax money in this plan, so nothing has to come out.',
  };
}

// "WHAT ONE CHANGE GETS THIS TO 90 OF 100": three changes, each tried on its own on the engine's random markets.
// His own solver is not used: it moves his retirement age and scales his costs, but this scenario carries the stop
// age in its costs, accounts and pay. Each try rebuilds the scenario from changed facts instead.
// The most a change may be: stop at LATEST, invest half of pay more, spend half of today's spending.
export const LATEST = 75;
export const HALF = 0.5;
const TRIAL = 400;

// The smallest step from `from` toward `limit` that reaches the count, by halving: { v (or null), top: at the limit }.
function reach(count, want, from, limit, whole) {
  const top = count(limit);
  if (top < want) return { v: null, top };
  let no = from,
    yes = limit;
  for (let i = 0; i < 12 && Math.abs(yes - no) > (whole ? 1 : 300); i += 1) {
    const mid = whole ? Math.round((no + yes) / 2) : (no + yes) / 2;
    if (count(mid) >= want) yes = mid;
    else no = mid;
  }
  return { v: yes, top };
}

// Returns a promise of { now, want, done, rows[{ id, name, ok, say, top, gain }], best, lever }. say: only when the
// change gets there. top: the count with the change at its most. lever: when none gets there, the row that moves
// the count most (null when none moves it).
export async function oneChange(E, f, o = {}) {
  const want = Math.round((o.target ?? TARGET) * 100),
    count = (g, runs = TRIAL) => {
      const scn = scenarioOf(E, g, { plan: true, ...o, runs });
      return summaryOf(E.runSimulation(scn), scn).of100;
    },
    now = count(f, o.runs ?? RUNS);
  if (now >= want) return { now, want, done: true, rows: [], best: null, lever: null, latest: LATEST };
  const working = f.age < f.stop,
    yearly = f.add.pre + f.add.free + f.add.taxable,
    more = v => ({ ...f, add: { ...f.add, taxable: f.add.taxable + v } }),
    /** @type {any[]} */
    rows = [];
  if (!f.retired && f.stop < LATEST) {
    const r = reach(a => count({ ...f, stop: a }), want, f.stop, LATEST, true);
    rows.push({
      id: 'later',
      name: 'Stop work later',
      ...r,
      say: `Stop work at ${r.v} in place of ${f.stop}`,
      size: (r.v - f.stop) / Math.max(1, LATEST - f.stop),
    });
  }
  if (working) {
    const r = reach(v => count(more(v)), want, 0, Math.max(f.gross, f.spend) * HALF, false);
    rows.push({
      id: 'save',
      name: 'Invest more each month',
      ...r,
      say: `Invest ${money(r.v / 12)} more a month until then`,
      size: r.v / Math.max(1, yearly + Math.max(f.gross, f.spend) * HALF),
    });
  }
  const r = reach(v => count({ ...f, spend: v }), want, f.spend, f.spend * (1 - HALF), false);
  rows.push({
    id: 'spend',
    name: 'Spend less each month',
    ...r,
    say: `Spend ${money(r.v / 12)} a month in place of ${money(f.spend / 12)}`,
    size: (f.spend - r.v) / (f.spend * HALF),
  });
  for (const x of rows) {
    x.ok = x.v != null;
    x.gain = x.top - now;
    if (!x.ok) x.say = null;
  }
  // The one change: the smallest step next to the most that change is allowed.
  const best = rows.filter(x => x.ok).sort((a, b) => a.size - b.size)[0] ?? null,
    most = [...rows].sort((a, b) => b.gain - a.gain)[0];
  return { now, want, done: false, rows, best, lever: best || most.gain <= 0 ? null : most, latest: LATEST };
}
