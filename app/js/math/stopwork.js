// SPDX-License-Identifier: AGPL-3.0-only
// Once work stops, as the one-page plan says it: seven slim lines, each a value and its math in words. Every number
// is read from the math the rest of the app uses (retire.js, later.js, after.js, social.js, tax.js, taxview.js); what
// is new here is only the amount needed after tax, the conversion ladder and the guardrails in dollars. Pure.
import { RULES, SIM } from './rules.js?v=235e82a5';
import { PAY } from './payref.js?v=235e82a5';
import { val, couple } from './picture.js?v=235e82a5';
import { retirement, basics } from './retire.js?v=235e82a5';
import { isRetired } from './income.js?v=235e82a5';
import { taxes, taxOn, taxFacts } from './tax.js?v=235e82a5';
import { pileMix, taxPlace, drawTax } from './later.js?v=235e82a5';
import { healthPile, twoLines, benchmarkAt, pensionAt, lifeIncome } from './after.js?v=235e82a5';
import { socialSecurity } from './social.js?v=235e82a5';
import { premiumCredit } from './taxview.js?v=235e82a5';
import { needsOf } from './fi.js?v=235e82a5';
import { money, pct, num } from './fmt.js?v=235e82a5';
/** @typedef {import('../types.js').Plan} Plan */

// The age retirement accounts open with no extra tax, and the years a converted amount waits (RULES, IRS Pub. 590-B).
export const EARLY = { age: RULES.earlyAge, wait: RULES.convertWait };

// The amount needed with tax on what comes out counted. need: the plan's number. A year of it at the plan's share
// is what life costs; the pile has to hand out that plus the tax (drawTax goes round until it settles). benefits, pens:
// a year of Social Security and of a pension already taken off the number: they are income too, so they are in the tax.
export function trueFi({ need, draw, mix, then, benefits = 0, pens = 0 }) {
  if (!(need > 0) || !then) return null;
  const year = need * draw,
    tax = drawTax(then, mix, year, 0, benefits, pens);
  return { v: (year + tax) / draw, year, tax, more: tax / draw, rate: tax / (year + tax + benefits + pens) };
}

// The ladder for someone who stops before 59 and a half. Each year a year of spending moves from pre-tax money to a
// Roth account and is taxed that year as income; five years on it can be spent. So the first years (five, or fewer
// when 59 and a half comes sooner) are lived from a regular investing account. spend: a year. pre, taxable: the
// pile's two parts in dollars. then: where and how it is taxed (later.js taxPlace). null when work stops later.
export function rothLadder({ stop, spend, pre, taxable, then }) {
  const early = EARLY.age - stop;
  if (!(early > 0) || !(spend > 0)) return null;
  const first = Math.min(EARLY.wait, early),
    rungs = Math.max(0, Math.ceil(early - EARLY.wait)),
    convert = rungs ? Math.min(spend, pre / rungs) : 0,
    gains = spend * RULES.gainShare,
    tax =
      then && rungs
        ? taxOn({ ...then, gross: convert, gains }).total - taxOn({ ...then, gross: 0, gains }).total
        : null;
  return { first, bridge: first * spend, taxable, short: Math.max(0, first * spend - taxable), rungs, convert, tax };
}

// Guardrails in dollars, after Guyton and Klinger (RULES.guardBand, guardStep): the share taken starts at
// month * 12 / pile. When the pile falls so far that the share is a fifth higher, spend a tenth less; when it grows
// so far that the share is a fifth lower, spend a tenth more. Never below the needs (floor, a month).
export function guardrails({ pile, month, floor = 0 }) {
  if (!(pile > 0) || !(month > 0)) return null;
  return {
    low: pile / (1 + RULES.guardBand),
    high: pile / (1 - RULES.guardBand),
    less: Math.max(floor, month * (1 - RULES.guardStep)),
    more: month * (1 + RULES.guardStep),
  };
}

const yrs = n => `${num(n)} ${n === 1 ? 'year' : 'years'}`;

// The lines, in the order a planner goes through them. null until the plan has its number (a line with no amount
// stops it: the Work optional block says what it needs). Someone already retired gets the two lines that still
// apply: spending by age and the guardrails on what they have.
/** @param {Plan} p */
export function afterLines(p, now = new Date()) {
  const b = basics(p),
    ret = b && retirement(p, now);
  if (!b || ret?.fi == null) return null;
  const retired = isRetired(p),
    age = Math.round(b.age),
    stop = retired ? age : Math.max(age, Math.round(ret.planAge ?? ret.stop)),
    pile = retired ? b.invested : ret.fi,
    // Filing status and state are enough to tax what comes out, with or without pay today.
    t = taxes(p) ?? (p.a?.filing && p.a?.state ? { filing: p.a.filing, facts: taxFacts(p) } : null),
    then = taxPlace(p, t, stop, now),
    mix = pileMix(p, stop),
    rows = [];
  const tl = twoLines(p, stop),
    ph = RULES.phases;
  if (!retired) {
    const life = lifeIncome(p),
      sum = name => life.filter(x => x.name === name).reduce((n, x) => n + x.year, 0),
      [benefits, pension] = [sum('Social Security'), sum('your pension')],
      tf = trueFi({ need: ret.fi, draw: b.W, mix, then, benefits, pens: pension });
    rows.push({
      id: 'truefi',
      label: 'Needed, with tax on what comes out',
      value: tf ? money(tf.v) : 'needs filing status and state',
      waits: !tf,
      how: tf
        ? `Before tax the amount needed is ${money(ret.fi)}. ${pct(b.W)} of it a year is ${money(tf.year)}. Taking that ` +
          `out at ${stop} with ${pct(mix.pre)} of the money pre-tax, ${pct(mix.free)} tax-free and ${pct(mix.taxable)} in a ` +
          `regular investing account (half of that counted as growth)` +
          (benefits + pension > 0
            ? `, beside the ${money(benefits + pension)} a year of ${life
                .map(x => x.name)
                .filter((x, i, xs) => xs.indexOf(x) === i)
                .join(' and ')} you typed in,`
            : '') +
          ` costs about ${money(tf.tax)} of tax a year, ${pct(tf.rate, 1)} of that income. ` +
          `(${money(tf.year)} + ${money(tf.tax)}) / ${pct(b.W)} = ${money(tf.v)}, ` +
          `${money(tf.more)} more. ${then.place === 'none' ? 'No state income tax is counted. ' : ''}` +
          `${now.getFullYear()} tax rules, today's dollars.`
        : 'Tax on what comes out depends on filing status and state. Answer those two and this line fills in.',
    });
    const ss = socialSecurity(p, { stop, claim: RULES.ssAge }, now),
      late = stop < RULES.ssAge && ss && socialSecurity(p, { stop: RULES.ssAge, claim: RULES.ssAge }, now),
      off = late ? Math.max(0, late.v - ss.v) : 0;
    rows.push({
      id: 'ss',
      label: `Social Security, from ${RULES.ssAge}`,
      waits: !ss,
      value: ss
        ? `${ss.people.some(x => !x.told) ? 'about ' : ''}${money(ss.v)} a month`
        : 'needs your pay or your statement',
      how: ss
        ? ss.how.replace(' The test above counts both of you living.', '') +
          (off >= 1
            ? ` Stopping at ${stop} and not ${RULES.ssAge} leaves ${yrs(RULES.ssAge - stop)} with no pay on the record: ` +
              `that takes about ${money(off)} a month off (${money(late.v)} if work went on to ${RULES.ssAge}).`
            : stop < RULES.ssAge && ss.people.every(x => x.told)
              ? ` The number on a statement assumes pay goes on until ${RULES.ssAge}; stopping at ${stop} makes it smaller.`
              : '') +
          (ret.fiIncome > 0
            ? ''
            : ' An estimate is not taken off the amount needed: only a number from a statement is.')
        : 'Nothing to go by yet: add your pay, or the benefit from your statement at ssa.gov.',
    });
    const pens = pensionAt(p, RULES.planToAge - 1) > 0,
      from = val(p, 'pension_age') ?? RULES.retireAge;
    if (pens || p.a?.pension === 'yes')
      rows.push({
        id: 'pension',
        label: `Pension, from ${from}`,
        waits: !pens,
        value: pens ? `${money(val(p, 'pension_amt'))} a month` : 'needs its amount',
        how: pens
          ? `${money(val(p, 'pension_amt') * 12)} a year from ${from}, as you typed it, before tax. ` +
            (p.a?.pension_cola === 'yes'
              ? 'It rises with prices, so it is counted in full every year.'
              : `It does not rise with prices (or you are not sure), so each year after ${from} it is counted as buying ` +
                `${pct(SIM.inflation)} less: ${money(pensionAt(p, from + 10))} in today's dollars ten years in.`) +
            ' It is taken off the amount needed, like a benefit from a statement, and it is taxed as income.'
          : 'Add what it will pay a month and the age it starts.',
      });
  }
  if (tl)
    rows.push({
      id: 'phases',
      label: 'Spending by age',
      value: `${money(tl.base)} a month, ${pct(ph[1].part)} from ${ph[1].from}, ${pct(ph[2].part)} from ${ph[2].from}`,
      how:
        `Everyday spending eases with age (a planner's rule of thumb, after Michael Stein: go-go, slow-go, no-go); ` +
        `health has its own line. ${tl.rows.map(r => r.join(': ')).join('. ')}.`,
    });
  if (!retired) {
    const spend = b.s * 12,
      lad = rothLadder({ stop, spend, pre: mix.pre * pile, taxable: mix.taxable * pile, then });
    if (lad)
      rows.push({
        id: 'ladder',
        label: 'Before 59 and a half',
        value: lad.rungs
          ? `Convert ${money(lad.convert)} a year for ${yrs(lad.rungs)}`
          : `${money(lad.bridge)} outside retirement accounts`,
        how:
          `Work stops at ${stop} on this plan, ${yrs(EARLY.age - stop)} before retirement accounts open without the 10% ` +
          `extra tax. The first ${yrs(lad.first)} are lived from a regular investing account: ${money(lad.bridge)} ` +
          `(${num(lad.first)} x ${money(spend)}). On this plan about ${money(lad.taxable)} would be there` +
          (lad.short > 0 ? `, ${money(lad.short)} less than that.` : '.') +
          (lad.rungs
            ? ` From ${stop}, ${money(lad.convert)} a year moves from pre-tax money to a Roth account for ${yrs(lad.rungs)}; ` +
              `each amount can be spent five years later.` +
              (lad.tax == null ? '' : ` Each conversion is taxed that year as income: about ${money(lad.tax)}.`)
            : '') +
          ' What you yourself put into a Roth IRA can come out at any age; that is not counted here.',
      });
    const hp = healthPile(p, { draw: b.W, grow: b.R, at: stop });
    if (hp.months > 0) {
      const size = (couple(p) ? 2 : 1) + (t?.facts.kids ?? 0),
        bench = benchmarkAt(p, stop) * 12,
        line = PAY.premium.poverty.base + PAY.premium.poverty.perPerson * (size - 1),
        income = (lad?.convert ?? 0) + (mix.taxable > 0 ? spend * RULES.gainShare : 0),
        credit = premiumCredit({ income, size, benchmark: bench });
      rows.push({
        id: 'bridge',
        label: `Health cover until ${RULES.medicareAge}`,
        value: `${yrs(Math.round((hp.months / 12) * 10) / 10)} at ${money(hp.first * 12)} a year`,
        how:
          `From ${stop} to Medicare at ${RULES.medicareAge} the cover is yours to buy: ${money(hp.bridgeFull)} in all at ` +
          `full price, and ${money(hp.bridge)} of the amount needed is for it. Help with the price (the premium credit) ` +
          `goes by taxable income, not by savings. It stops above ${money(line * PAY.premium.cliff)} a year for a ` +
          `household of ${size} (${num(PAY.premium.cliff)} times the poverty line): one dollar over and all of it is gone. ` +
          (income > 0
            ? `With about ${money(income)} of taxable income a year (a conversion, growth sold), ` +
              (credit.v >= 1
                ? `the credit would be about ${money(credit.v)} a year. `
                : credit.ratio > PAY.premium.cliff
                  ? 'that is over the line: no credit. '
                  : credit.ratio < 1
                    ? 'that is under the poverty line, where there is no credit: Medicaid is the route there. '
                    : 'the benchmark plan already costs less than your own share: no credit. ')
            : '') +
          'The credit is not counted in your number, so the plan holds without it.',
      });
    }
  }
  const g = guardrails({ pile, month: b.s, floor: needsOf(p) });
  if (g)
    rows.push({
      id: 'guard',
      label: 'Guardrails',
      value: `${money(g.less)} to ${money(g.more)} a month`,
      how:
        `Start with ${money(pile)}, ${retired ? 'what you have invested' : 'the amount this plan needs'}, and ` +
        `${money(b.s)} a month of everyday spending. If the money falls below ${money(g.low)}, the share taken is ` +
        `${pct(RULES.guardBand)} higher than planned: spend ${pct(RULES.guardStep)} less, ${money(g.less)} a month` +
        (g.less > b.s * (1 - RULES.guardStep) + 1 ? ' (never below your needs)' : '') +
        `. If it grows past ${money(g.high)}, spend ${pct(RULES.guardStep)} more, ${money(g.more)}. Checked once a year. ` +
        'After Guyton and Klinger (2006), kept simple. After work stops shows how this did in every stretch of history.',
    });
  return rows;
}
