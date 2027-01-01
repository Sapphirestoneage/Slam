// SPDX-License-Identifier: AGPL-3.0-only
// Once work stops, as the one-page plan says it: seven slim lines, each a value and its math in words. Every number
// is read from the math the rest of the app uses (retire.js, later.js, after.js, social.js, tax.js, taxview.js); what
// is new here is only the amount needed after tax, the conversion ladder and the guardrails in dollars. Pure.
import { RULES, SIM } from '../core/rules.js?v=3ab1b293';
import { PAY } from '../core/payref.js?v=3ab1b293';
import { val, couple, takeHome } from '../core/picture.js?v=3ab1b293';
import { retirement, basics } from './retire.js?v=3ab1b293';
import { forecast } from '../plan/forecast.js?v=3ab1b293';
import { afterGoals, goalYears } from '../plan/goalplans.js?v=3ab1b293';
import { isRetired } from '../core/income.js?v=3ab1b293';
import { taxes, taxOn, taxFacts } from '../tax/tax.js?v=3ab1b293';
import { pileMix, taxPlace, drawTax, healthChoices } from './later.js?v=3ab1b293';
import { healthPile, twoLines, benchmarkAt, pensionAt, lifeIncome, medicareAt } from './after.js?v=3ab1b293';
import { socialSecurity } from './social.js?v=3ab1b293';
import { premiumCredit } from '../tax/taxcredits.js?v=3ab1b293';
import { needsOf } from './fi.js?v=3ab1b293';
import { money, pct, num } from '../core/fmt.js?v=3ab1b293';
import { notCounted } from '../core/waits.js?v=3ab1b293';
/** @typedef {import('../../types.js').Plan} Plan */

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
// short: what the regular account lacks for those first years. extra: the 10% additional tax (RULES.earlyTax) if
// that missing part came out of pre-tax retirement money early instead, before the income tax on it. The plan's
// ages do not count it: the line says so, with what avoids it.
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
  const short = Math.max(0, first * spend - taxable);
  return { first, bridge: first * spend, taxable, short, extra: short * RULES.earlyTax, rungs, convert, tax };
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
    nc = notCounted(p), // a line with no amount: no age is read off the plan, and a row that reads it waits
    age = Math.round(b.age),
    stop = retired ? age : Math.max(age, Math.round((nc.n ? null : ret.planAge) ?? ret.stop)),
    pile = retired ? b.invested : ret.fi,
    // A month of everyday spending with the saved life changes that last, and what goals take in the first year: the
    // same year After work stops counts (later.js).
    month = b.s + ((forecast(p, now)?.more ?? 0) * b.W) / 12,
    goal0 = goalYears(afterGoals(p), stop).reduce((n, [from, , amt]) => n + (from <= stop ? amt : 0), 0),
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
      tf = trueFi({ need: ret.fi, draw: b.W, mix, then, benefits, pens: pension }),
      ss = socialSecurity(p, { stop, claim: RULES.ssAge }, now),
      // The first year after work stops, before that income has all started: the year After work stops shows.
      [ben0, pen0] = [ss ? ss.at(stop) * 12 : 0, pensionAt(p, stop)],
      care0 = (Number(healthChoices(p, stop)[1][0]) + medicareAt(p, stop)) * 12,
      first = then ? drawTax(then, mix, month * 12 + care0 + goal0 - ben0 - pen0, 0, ben0, pen0) : 0,
      full = life.reduce((n, x) => n + x.full, 0),
      fade = x => x.name === 'your pension' && p.a?.pension_cola !== 'yes',
      said = life
        .map(
          x =>
            `${x.name} from ${num(Math.round(x.from))}, ${money(x.full)} a year` +
            (fade(x)
              ? ` (its average year to ${RULES.planToAge} in today's dollars: it does not rise with prices)`
              : '')
        )
        .join('; ');
    rows.push({
      id: 'truefi',
      label: tf ? 'Needed' : 'Needed, with tax on what comes out',
      value: tf
        ? `${money(ret.fi)}, which the age on this plan goes by. With tax on what comes out: ${money(tf.v)} ` +
          `(about ${money(tf.more)} more for tax)`
        : 'needs filing status and state',
      waits: !tf,
      to: tf ? undefined : `q/${p.a?.filing ? 'state' : 'filing'}?from=onepage`,
      how: tf
        ? `${pct(b.W)} of ${money(ret.fi)} is ${money(tf.year)} a year. Tax is worked out for a year when all the income ` +
          `that comes for life has started` +
          (life.length
            ? ` (${said}` +
              (full > benefits + pension + 1
                ? `; counted as ${money(benefits + pension)} in all, never more than a year of spending and Medicare`
                : '') +
              ')'
            : '') +
          `: that year ${money(tf.year)} is needed to spend, with ${pct(mix.pre)} of the money pre-tax, ${pct(mix.free)} tax-free ` +
          `and ${pct(mix.taxable)} in a regular investing account (half of that counted as growth). Taking out enough to ` +
          `have it (${money(tf.year + tf.tax)}) costs about ${money(tf.tax)} of tax, ${pct(tf.rate, 1)} of all that year's income. ` +
          `(${money(tf.year)} + ${money(tf.tax)}) / ${pct(b.W)} = ${money(tf.v)}. ` +
          (Math.abs(first - tf.tax) > 1
            ? `The first year after work stops, at ${stop}, is taxed about ${money(first)}: After work stops shows that year. `
            : '') +
          `The age on this plan, and Today, go by ${money(ret.fi)} until tax is part of the number on every screen. ` +
          `${then.place === 'none' ? 'No state income tax is counted. ' : ''}` +
          `${now.getFullYear()} tax rules, today's dollars.`
        : 'Tax on what comes out depends on filing status and state. Answer those two and this line fills in.',
    });
    const bare = q => {
        const c = structuredClone(p);
        delete c.a.ss_pia;
        delete c.a.p_ss_pia;
        return socialSecurity(c, { stop: q, claim: RULES.ssAge }, now)?.v;
      },
      // A statement's number, scaled by what stopping early does to an estimate from pay.
      cut = stop < RULES.ssAge && ss?.people.every(x => x.told) && bare(RULES.ssAge) > 0,
      less = cut ? (ss.v * bare(stop)) / bare(RULES.ssAge) : null,
      late = stop < RULES.ssAge && ss && socialSecurity(p, { stop: RULES.ssAge, claim: RULES.ssAge }, now),
      off = late ? Math.max(0, late.v - ss.v) : 0;
    rows.push({
      id: 'ss',
      label: `Social Security, from ${RULES.ssAge}`,
      waits: !ss,
      value: ss
        ? `${ss.people.some(x => !x.told) ? 'about ' : ''}${money(ss.v)} a month`
        : (nc.needs('pay') ?? 'needs your pay or your statement'),
      how: ss
        ? ss.how.replace(' The test above counts both of you living.', '') +
          (off >= 1
            ? ` Stopping at ${stop} and not ${RULES.ssAge} leaves ${yrs(RULES.ssAge - stop)} with no pay on the record: ` +
              `that takes about ${money(off)} a month off (${money(late.v)} if work went on to ${RULES.ssAge}).`
            : stop < RULES.ssAge && ss.people.every(x => x.told)
              ? ` The number on a statement assumes pay goes on until ${RULES.ssAge}. Stopping at ${stop} ` +
                (!less
                  ? 'makes it smaller.'
                  : ss.v - less < 1
                    ? 'changes it little: 35 years of pay are already on the record.'
                    : `makes it about ${money(less)} a month, going by your pay. The plan counts the ${money(ss.v)} you typed.`)
              : '') +
          (ret.fiIncome > 0
            ? ''
            : ' An estimate is not taken off the amount needed: only a number from a statement is.')
        : `${nc.why('pay') || 'Nothing to go by yet'}: add ${nc.needs('pay') ? 'it' : 'your pay'}, or the benefit from your ` +
          'statement at ssa.gov.',
    });
    const pens = pensionAt(p, RULES.planToAge - 1) > 0,
      from = val(p, 'pension_age') ?? RULES.retireAge;
    if (pens || p.a?.pension === 'yes')
      rows.push({
        id: 'pension',
        label: `Pension, from ${from}`,
        waits: !pens,
        to: pens ? undefined : `q/${val(p, 'pension_amt') == null ? 'pension_amt' : 'pension_age'}?from=onepage`,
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
      value:
        `${money(tl.lines[0].everyday)} a month${retired ? ' now' : ''}` +
        tl.lines
          .filter((r, i, all) => i && Math.abs(r.everyday - all[i - 1].everyday) > 1)
          .map(r => `, ${money(r.everyday)} from ${r.from}`)
          .join(''),
      how:
        `Everyday spending eases with age (a planner's rule of thumb, after Michael Stein: go-go, slow-go, no-go); ` +
        `${pct(ph[1].part)} from ${ph[1].from}, ${pct(ph[2].part)} from ${ph[2].from}` +
        (retired ? ', counted from what you spend now at your age' : '') +
        (tl.lines.some(r => r.health > 0.5)
          ? '; health has its own line. '
          : '; your Medicare and health costs are in what you spend now, so nothing is added. ') +
        `${tl.rows.map(r => r.join(': ')).join('. ')}.`,
    });
  if (!retired) {
    const spend = month * 12,
      lad = rothLadder({ stop, spend, pre: mix.pre * pile, taxable: mix.taxable * pile, then });
    if (lad)
      rows.push({
        id: 'ladder',
        label: 'Before 59 and a half',
        value:
          `needs ${money(lad.bridge)} outside retirement accounts for the first ${yrs(lad.first)}; the plan has ` +
          `${money(lad.taxable)} there` +
          (lad.rungs ? `. Then ${money(lad.convert)} a year moves to a Roth account for ${yrs(lad.rungs)}` : ''),
        how:
          `Work stops at ${stop} on this plan, ${yrs(EARLY.age - stop)} before retirement accounts open without the 10% ` +
          `extra tax. The first ${yrs(lad.first)} are lived from a regular investing account: ${money(lad.bridge)} ` +
          `(${num(lad.first)} x ${money(spend)}). On this plan about ${money(lad.taxable)} would be there` +
          (lad.short > 0
            ? `, ${money(lad.short)} less than that. Taken early from a pre-tax retirement account instead, that ` +
              `${money(lad.short)} would carry a 10% extra tax of about ${money(lad.extra)}, on top of income tax. ` +
              `The ages on this plan do not count that tax. Saving that much in a regular investing account ` +
              `before work stops avoids it.`
            : '.') +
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
        credit = premiumCredit({ income, size, benchmark: bench }),
        n = Math.round((hp.months / 12) * 10) / 10,
        [year1, last] = [hp.years[0], hp.years.at(-1)], // true years: twelve months of prices added up
        mid =
          hp.years.length > 2
            ? `, ${hp.years
                .slice(1, -1)
                .map(v => money(v))
                .join(', ')} between`
            : '';
      rows.push({
        id: 'bridge',
        label: `Health cover until ${RULES.medicareAge}`,
        value: `${yrs(n)}, ${money(year1)} in the first year`,
        how:
          `From ${stop} until ${n > RULES.medicareAge - stop + 0.5 ? 'the younger of you is' : 'you are'} on Medicare at ` +
          `${RULES.medicareAge}, ${yrs(n)}, the cover is yours to buy. The price moves with age and ` +
          `with who still needs it: ${money(year1)} in the first year${hp.years.length <= 6 ? mid : ''}, ${money(last)} in the last. ` +
          `Added up year by year that is ${money(hp.bridgeFull)} at full price; ${money(hp.bridge)} of the amount ` +
          `needed is for it (each year marked down for the years it waits). ` +
          `Help with the price (the premium credit) goes by taxable income, not by savings. It stops above ` +
          `${money(line * PAY.premium.cliff)} a year for a household of ${size} ` +
          `(${num(PAY.premium.cliff)} times the poverty line): one dollar over and all of it is gone. ` +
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
  // Already retired: the guardrails work on what is taken from savings, spending less what comes in.
  const comes = retired ? (takeHome(p).v ?? 0) : 0,
    out = Math.max(0, month - comes),
    g = guardrails({ pile, month: out, floor: Math.max(0, needsOf(p) - comes) }),
    verb = retired ? 'take' : 'spend';
  if (retired && nc.needs('left'))
    // a line with no amount is not zero, so what comes out of savings waits for it
    rows.push({ id: 'guard', label: 'Guardrails', value: nc.needs('left'), how: `${nc.why('left')}.` });
  else if (retired && !out)
    rows.push({
      id: 'guard',
      label: 'Guardrails',
      value: 'Nothing comes out of savings now',
      how:
        `${money(comes)} a month comes in and ${money(month)} goes out, so the ${money(pile)} you have invested is not ` +
        'drawn on. Guardrails start once spending passes what comes in.',
    });
  else if (g)
    rows.push({
      id: 'guard',
      label: 'Guardrails',
      value: `${money(g.less)} to ${money(g.more)} a month${retired ? ' from savings' : ''}`,
      how:
        `Start with ${money(pile)}, ${retired ? 'what you have invested' : 'the amount this plan needs'}, and ${money(out)} ` +
        `a month ${retired ? `from it (the ${money(month)} you spend less the ${money(comes)} that comes in)` : 'of everyday spending'}` +
        `. If the money falls below ${money(g.low)}, the share taken is ${pct(RULES.guardBand)} higher than planned: ` +
        `${verb} ${pct(RULES.guardStep)} less, ${money(g.less)} a month` +
        (g.less > out * (1 - RULES.guardStep) + 1 ? ' (never below your needs)' : '') +
        `. If it grows past ${money(g.high)} (the start divided by ${num(1 - RULES.guardBand)}, where the share is ` +
        `${pct(RULES.guardBand)} lower), ${verb} ${pct(RULES.guardStep)} more, ${money(g.more)}. Checked once a year. ` +
        'After Guyton and Klinger (2006), kept simple. After work stops shows how this did in every stretch of history.',
    });
  return rows;
}
