// SPDX-License-Identifier: AGPL-3.0-only
// The deeper looks. Each is a small calculation a deck card shows (data/decks.json names it with "calc"; the words
// of the card are there too). Every one takes the plan and returns the card's numbers by name, ready to show, with
// a state that picks the card's sentence, and rows of [name, value] when the list depends on the plan.
// Also here: two extra ratios, the random stress test, and the second engine that checks the main numbers.
import { RULES } from '../core/rules.js?v=7736e8d6';
import { REF } from '../core/ref.js?v=7736e8d6';
import {
  val,
  spending,
  takeHome,
  usableCash,
  netWorth,
  leftOver,
  realDebts,
  minimums,
} from '../core/picture.js?v=7736e8d6';
import {
  rateOf,
  isHeavy,
  littleE,
  annualFees,
  both,
  couple,
  SPEND_KEYS,
  blankDebts,
} from '../core/picture.js?v=7736e8d6';
import { drawOf } from '../retire/retire.js?v=7736e8d6';
import { restingCash } from '../core/debt.js?v=7736e8d6';
import { practice, meter } from '../retire/spendlearn.js?v=7736e8d6';
import { taxes } from '../tax/tax.js?v=7736e8d6';
import { kinds } from '../retire/later.js?v=7736e8d6';
import { joy, trueWage } from '../money/joy.js?v=7736e8d6';
import { ratios } from './ratios.js?v=7736e8d6';
import { investments } from '../money/keep.js?v=7736e8d6';
import { MONEY } from '../whatif/sims-money.js?v=7736e8d6';
import { money, pct, num } from '../core/fmt.js?v=7736e8d6';
import { pathView } from '../today/today.js?v=7736e8d6';
import { currentStep } from '../today/path.js?v=7736e8d6';
import { BUDGET } from '../whatif/budget.js?v=7736e8d6';
import { CHOICES } from '../whatif/scen.js?v=7736e8d6';
import { HABITS } from '../whatif/habits.js?v=7736e8d6';
import { wrapped } from '../today/daily.js?v=7736e8d6';
import { twoLines, HEALTH_NUMS } from '../retire/after.js?v=7736e8d6';
import { thisMonth } from './forecast.js?v=7736e8d6';
import { incomeCovers } from '../core/flow.js?v=7736e8d6';
import { retireBlank } from '../core/waits.js?v=7736e8d6';
import { isRetired } from '../core/income.js?v=7736e8d6';
import { notCounted } from '../core/waits.js?v=7736e8d6';
/** @typedef {import('../../types.js').Plan} Plan */

// Several numbers shown the same way: each(money, { cash, owed }) gives { cash: '$900', owed: '$4,000' }.
const each = (show, o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v == null ? null : show(v)]));
const pct1 = v => pct(v, 1);

// Four ratios beside the ones in ratios.js: interest and giving as shares of take-home, the real hourly wage against
// the wage on paper (Your Money or Your Life), and the share of rated spending that goes to what you love. Their
// names, ranges and sources are in data/decks.json with every other ratio's card.
/** @param {Plan} p */
export function moreRatios(p) {
  const t = takeHome(p).v,
    debts = realDebts(p),
    interest = debts.reduce((s, d) => s + (d.bal * rateOf(d)) / 12, 0),
    w = trueWage(p),
    j = joy(p),
    give = val(p, 'giving_year'),
    row = (id, v, ok, how) => ({ id, v, show: v == null ? 'Needs numbers' : pct(v), ok: v == null ? null : ok, how });
  const i = debts.length && t > 0 && !blankDebts(p).length ? interest / t : null,
    kept = w ? w.real / w.paper : null,
    loved = j.ready ? j.lovedShare : null,
    g = give != null && t > 0 ? give / 12 / t : null;
  return [
    row(
      'interest',
      i,
      i <= 0.05,
      i == null ? 'Needs each debt balance.' : `${money(interest)} of interest a month / ${money(t)} take-home.`
    ),
    row('realwage', kept, kept >= 0.6, w?.how ?? 'Needs your hours, your commute and what work costs.'),
    row('loved', loved, loved >= 0.5, j.how ?? 'Needs your joy taps (Joy per dollar).'),
    { ...row('giving', g, null, `${money((give ?? 0) / 12)} a month given / ${money(t)} take-home.`), ok: null },
  ];
}

// Help family could give, counted by how sure it is (RULES.familyPart): in full, at half until the person says, or
// at a quarter.
/** @param {Plan} p */
export function familyHelp(p) {
  const help = val(p, 'family_help'),
    part = RULES.familyPart[p.a?.family_sure] ?? RULES.familyPart.probably;
  const as = { 1: 'in full', 0.5: 'at half', 0.25: 'at a quarter' }[part];
  return { help, part, as, counted: help == null ? null : help * part };
}

export const CALCS = {
  ...BUDGET,
  ...CHOICES, // what a choice costs elsewhere, and now and later on one slider (scen.js)
  ...HABITS, // the four monthly questions, a careful month, the days money moves (habits.js)
  wrapped, // the year in review (daily.js)
  practice, // Learning to spend: three practice spends, and the meter (spendlearn.js).
  meter,
  // Lean to Fat: the sizes of life work could become optional at (later.js works them out).
  fats(p, now) {
    const k = /** @type {any[]} */ (kinds(p, {}, now)),
      cover = incomeCovers(p),
      draw = pct1(drawOf(p));
    if (cover) return { state: 'covered', say: cover.say, draw };
    if (!k) return { state: 'none' };
    const rows = k.map(x => [x.name, x.show + (x.to ? '' : `, ${x.undated ?? `about age ${x.age}`}`)]);
    return {
      state: 'ok',
      rows,
      low: k.find(x => !x.to).show.replace(/^nothing, (.*)$/, 'nothing ($1)'),
      high: k.at(-1).show,
      draw,
    };
  },
  // Two plans from the same numbers: the one that costs the least, and the one that keeps what brings joy.
  twoPlans(p, now) {
    const o = MONEY.order(p, { extra: Math.max(0, leftOver(thisMonth(p, now)).v ?? 0) }, now),
      j = joy(p),
      keep = j.ready ? [['Joy first keeps', `${j.most.label}, ${money(j.most.amt)} a month`]] : [],
      trim = j.ready && j.least ? [['Joy first trims first', `${j.least.label}, ${money(j.least.amt)} a month`]] : [];
    const wait = notCounted(p).needs('paid'); // a line with no amount: what goes to the debts is not known, so no date is
    const rows = wait ? [['Debt free', wait]] : o.rows.slice(0, 4),
      order = wait ? `The dates wait: ${notCounted(p).say}.` : o.line;
    return { state: j.ready ? 'joy' : 'plain', rows: [...rows, ...keep, ...trim], order };
  },
  // The safety net, with help family could give counted by how sure it is.
  safety(p) {
    const cash = usableCash(p),
      out = (spending(p).v ?? 0) + (minimums(p).v ?? 0),
      { help, counted, as } = familyHelp(p);
    if (cash == null || !out) return { state: 'none' };
    const all = cash + (counted ?? 0);
    return {
      state: help == null ? 'ask' : 'ok',
      as,
      ...each(money, { cash, out, help, counted, all: counted == null ? null : all }),
      ...each(num, { own: cash / out, months: all / out }),
    };
  },
  // Bracket filling: how much more income fits in this year's bracket.
  bracket(p) {
    const t = taxes(p);
    if (!t) return { state: 'none' };
    const d = t.deduction,
      taxable = t.parts.ordinary,
      b = REF.tax.brackets[t.filing] ?? REF.tax.brackets.single,
      i = b.findLastIndex(x => taxable >= x[0]),
      room = b[i + 1] ? b[i + 1][0] - taxable : null;
    return {
      state: room == null ? 'top' : 'ok',
      year: REF.year,
      ...each(money, { taxable, room, gross: t.gross, pretax: t.pretax, deduction: d.amount }),
      ...each(pct, { rate: b[i][1], next: b[i + 1]?.[1] }),
    };
  },
  // Spending after work stops, two lines added together (after.js): everyday spending in three stretches (the
  // idea is Michael Stein's) and health and insurance by age. The health numbers are typical until the person's own.
  gogo(p) {
    const two = twoLines(p);
    return two ? { state: 'ok', rows: two.rows, ...two.words, nums: HEALTH_NUMS } : { state: 'none' };
  },
  // Two people, two ages: each key year for both.
  dual(p) {
    const a = val(p, 'age'),
      b = val(p, 'p_age'),
      stop = val(p, 'retire_age') ?? RULES.retireAge;
    if (!couple(p) || a == null || b == null) return { state: 'none' };
    const mine = (label, age) => [label, `You ${age}, your partner ${age + b - a}`],
      theirs = (label, age) => [label, `You ${age + a - b}, your partner ${age}`];
    return {
      state: a === b ? 'same' : 'apart',
      gap: Math.abs(a - b),
      rows: [
        // The age picked, which is not the age the plan gets there. Already stopped: no such row.
        ...(isRetired(p) ? [] : [mine('The age you picked to stop work', stop)]),
        mine('You can first claim Social Security', 62),
        theirs('Your partner can first claim', 62),
        mine('Your Medicare starts', 65),
        theirs('Your partner’s Medicare starts', 65),
      ],
    };
  },
  // Giving, with the oxygen mask rule: your own mask first, then help.
  oxygen(p) {
    const heavy = realDebts(p)
        .filter(isHeavy)
        .reduce((s, d) => s + d.bal, 0),
      cash = usableCash(p) ?? 0,
      need = littleE(p);
    return {
      state: cash >= need && !heavy ? 'on' : 'first',
      little: cash >= need ? 'Yes' : `${money(cash)} of ${money(need)}`,
      heavy: heavy ? money(heavy) : 'None',
      ...each(money, { give: (val(p, 'giving_year') ?? 0) / 12, one: (takeHome(p).v ?? 0) * 0.01 }),
    };
  },
  // The Conscious Spending Plan (Ramit Sethi, I Will Teach You To Be Rich): four buckets as shares of take-home.
  csp(p) {
    const t = takeHome(p).v;
    if (!t) return { state: 'none' };
    // A part of the spending with no name yet is not zero, and neither is a retirement amount nobody gave.
    if (SPEND_KEYS.some(k => val(p, k) == null))
      return { state: 'unsplit', bare: true, to: 'q/spend_split?from=plan', go: 'Split it' };
    const fun = val(p, 'spend_fun'),
      fixed = (spending(p).v ?? 0) - fun + (minimums(p).v ?? 0),
      invest = both(p, 'retire_monthly'),
      save = Math.max(0, leftOver(p).v ?? 0);
    return {
      state: 'ok',
      ...(retireBlank(p) ? { to: 'q/retire_monthly?from=plan', go: 'Add what goes to retirement' } : {}),
      invest: retireBlank(p) ? 'Not counted yet' : `${money(invest)}, ${pct(invest / t)}`,
      ...each(money, { take: t, fixedAmt: fixed, saveAmt: save, funAmt: fun }),
      ...each(pct, { fixed: fixed / t, save: save / t, fun: fun / t }),
    };
  },
  // The score follows the road (Eli, Dec 12 2026): the step you are on, how far along it you are, and under it the
  // measures tied to that step that sit outside their range: what is holding you there. No mark out of 10.
  score(p, now, all) {
    /** @type {any[]} */
    const steps = pathView(p, now),
      cur = currentStep(steps),
      at = cur ? steps.indexOf(cur) + 1 : steps.length;
    if (steps.every(s => s.state === 'unknown')) return { state: 'none' };
    const named = [...ratios(p, 'traditional'), ...ratios(p, 'fire'), ...moreRatios(p)].map(r => ({
        ...all?.ratios?.[r.id],
        ...r,
      })),
      // A measure in both sets of ratios is read by the everyday one (the first).
      rows = [...new Map(named.reverse().map(r => [r.id, r])).values()].reverse().filter(r => r.ok === false),
      hold = rows.filter(r => cur && [].concat(r.step ?? []).includes(cur.id));
    const state = !cur ? 'done' : cur.share == null ? 'plain' : at === steps.length ? 'last' : 'share';
    return {
      state,
      rows: hold.map(r => [r.label, `${r.show}. The range: ${r.target}`]),
      at,
      of: steps.length,
      next: at + 1,
      share: cur?.share == null ? null : pct(cur.share),
      act: (cur?.said ?? cur?.act ?? '') + (cur?.share == null && cur?.figure ? ` (${cur.figure})` : ''),
      hold: hold.length
        ? 'The rows are the measures holding you at this step.'
        : 'Every measure tied to this step is in its range, so from here it is time and keeping at it.',
    };
  },
  // Investment X-ray: where the invested money sits, and what it costs to hold.
  xray(p) {
    const inv = investments(p);
    if (!inv) return { state: 'none' };
    const top = [...inv.rows].sort((a, b) => b.bal - a.bal)[0],
      rows = inv.rows.map(r => [`${r.name} (${r.kind})`, `${money(r.bal)}, ${pct(r.share)}`]);
    return { state: 'ok', rows, top: top.name, share: pct(top.share), fee: money(inv.total * 0.01), sum: inv.how };
  },
  // Return on Hassle: what each chore saves a year, for each hour it takes. The best hour comes first.
  hassle(p, now) {
    const rest = restingCash(p, now); // the same figure as the thing to do and its dollar tag
    // Cards charging 8% or more today: a balance still on a 0% offer has nothing to call about or move yet.
    const cards = realDebts(p).filter(d => d.kind === 'card' && isHeavy(d) && rateOf(d) >= RULES.heavyApr),
      owed = cards.reduce((s, d) => s + d.bal, 0),
      H = RULES.hassle,
      // Moving each balance to 0% saves its own rate, less the transfer fee.
      moved = cards.reduce((s, d) => s + d.bal * Math.max(0, rateOf(d) - H.transferFee), 0),
      job = (name, v, hrs) => ({ name, v, hrs, hour: v / hrs }),
      jobs = [
        job('Move resting cash to a high-yield savings account', rest.year, 1),
        job('Call and ask for a lower card rate', owed * H.rateCut, 0.5),
        job('Move a card balance to a 0% offer', moved, 2),
        job('Downgrade or close a card with a yearly fee', annualFees(p).total, 0.5),
      ]
        .filter(j => j.v > 0)
        .sort((x, y) => y.hour - x.hour),
      time = j => (j.hrs === 1 ? '1 hour' : `${j.hrs} hours`),
      rows = jobs.map(j => [j.name, `${money(j.v)} a year for about ${time(j)}: ${money(j.hour)} an hour`]);
    if (!jobs.length) return { state: 'none' };
    const rules = each(pct1, { gap: rest.rate, cut: H.rateCut, fee: H.transferFee });
    return { state: 'ok', rows, best: jobs[0].name.toLowerCase(), hour: money(jobs[0].hour), ...rules };
  },
  // A second engine: the main numbers worked out again in the plainest way, next to the plan's own.
  engine2(plan, now) {
    const p = thisMonth(plan, now),
      a = p.a ?? {},
      live = list => (p[list] ?? []).filter(x => !x.biz && !['closed', 'paid'].includes(x.status)),
      sum = (list, k = 'bal') => list.reduce((s, x) => s + (typeof x[k] === 'number' ? x[k] : 0), 0),
      out = sum(SPEND_KEYS.map(k => ({ bal: a[k] }))),
      main = spending(p).v,
      check = [
        ['Spending a month', main, out],
        ['Net worth', netWorth(p).v, sum(live('accounts')) - sum(live('debts'))],
        ['Left over a month', leftOver(p).v, (takeHome(p).v ?? 0) - out - (minimums(p).v ?? 0)],
        [
          'FI number, the everyday part only (health comes on top)',
          main == null ? null : (main * 12) / drawOf(p),
          (out * 12) / drawOf(p),
        ],
      ].filter(c => c[1] != null),
      differs = c => Math.abs(c[1] - c[2]) > Math.max(1, Math.abs(c[1]) * 0.005),
      same = check.filter(c => !differs(c)).length;
    return {
      state: same === check.length ? 'all' : 'some',
      rows: check.map(c => [
        c[0],
        differs(c) ? `${money(c[1])} in the plan, ${money(c[2])} the plain way` : `${money(c[1])}: both agree`,
      ]),
      same,
      of: check.length,
    };
  },
};
