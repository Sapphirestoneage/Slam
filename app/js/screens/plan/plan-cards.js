// SPDX-License-Identifier: AGPL-3.0-only
// The cards of the plan screen below the moves: debts, where the money goes, the business, and what to make
// exact. Each takes the plan (p) and returns one card. The math comes from js/math.
import { fine, panel, soft } from '../../parts.js?v=fdb502f6';
import { h, btn, math } from '../../ui.js?v=fdb502f6';
import { edgeLines } from '../../math/core/edges.js?v=fdb502f6';
import { terms } from '../../terms.js?v=fdb502f6';
import * as store from '../../store.js?v=fdb502f6';
import { answers, debtName, itemName } from '../../flow.js?v=fdb502f6';
import { DEBT_KINDS, ACCOUNT_KINDS } from '../../math/core/rules.js?v=fdb502f6';
import {
  business,
  annualFees,
  utilization,
  cashInterest,
  realDebts,
  bareDebts,
  rateOf,
  rateAssumed,
  minimumOf,
  isHeavy,
} from '../../math/core/picture.js?v=fdb502f6';
import { moneyFlow, hubBuffer, labelOf, ladder } from '../../math/core/flow.js?v=fdb502f6';
import { rankGuesses } from '../../math/today/sharpen.js?v=fdb502f6';
import { shareSay } from '../../math/core/guess.js?v=fdb502f6';
import { notCounted, gapFirst } from '../../math/core/waits.js?v=fdb502f6';
import { debtPlan } from '../../math/today/moves.js?v=fdb502f6';
import { taxes } from '../../math/tax/tax.js?v=fdb502f6';
import { rothLean, nextDollar } from '../../math/money/accounts.js?v=fdb502f6';
import { money, pct, monthYear, addMonths } from '../../math/core/fmt.js?v=fdb502f6';
import { timeOff } from '../../math/plan/forecast.js?v=fdb502f6';

const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

export function debtCard(p, left) {
  // A debt with no amount yet is on the list too: it is not counted, and the order and the dates wait for it. One that a
  // part of the rough total stands in for (guess.js) is there once, as that guess.
  const real = realDebts(p),
    ds = [...real, ...bareDebts(p).filter(d => !real.some(x => x.rough && x.kind === d.kind))];
  if (!ds.length) return null;
  const plan = debtPlan(p),
    nc = notCounted(p),
    off = timeOff(p),
    gap = gapFirst(p);
  const when = id => plan.debts.find(d => d.id === id)?.doneAt;
  const order = plan.waits ? ds : [...ds].sort((a, b) => rateOf(b) - rateOf(a));
  return panel(plan.waits ? 'Your debts' : 'Your debts, in payoff order',
    h(
      'ul',
      { class: 'list' },
      order.map(d =>
        h(
          'li',
          {},
          h(
            'div',
            {},
            h('strong', {}, cap(debtName(p, d))),
            h(
              'small',
              {},
              terms(
                [
                  d.inst,
                  pct(rateOf(d), 1) + (rateAssumed(d) ? ' assumed' : ''),
                  d.bal == null ? null : d.kind === 'mortgage' ? 'in Home spending' : `${money(minimumOf(d))} a month`,
                  isHeavy(d) ? 'high-interest debt' : null,
                ]
                  .filter(Boolean)
                  .join(' · ')
              )
            )
          ),
          h(
            'div',
            { class: 'r' },
            h('strong', {}, d.bal == null ? 'No amount yet' : money(d.bal)),
            h(
              'small',
              {},
              d.bal == null
                ? 'not counted'
                : plan.waits
                  ? `its date ${nc.needs('paid')}`
                  : (gap ??
                    (when(d.id) ? `gone ${monthYear(addMonths(new Date(), when(d.id)))}` : 'needs a bigger payment'))
            )
          )
        )
      )
    ),
    utilization(p).v != null
      ? fine(`Credit used: ${pct(utilization(p).v)} of your limits${utilization(p).v > 0.3 ? '. Under 30% helps your score.' : '.'}`
        )
      : null,
    annualFees(p).total
      ? fine(`Card annual fees: ${money(annualFees(p).total)} a year across ` +
            `${annualFees(p).cards.length} ${annualFees(p).cards.length === 1 ? 'card' : 'cards'}.`
        )
      : null,
    math(
      terms(
        `Highest rate first. Each debt gets its minimum; once your starter emergency fund (your first $1,000 or so of savings) is ` +
          (plan.waits
            ? `full, everything left over each month goes to the high-interest debt in order. ${nc.say}, so the order, the ` +
              'dates and the interest are not worked out yet.'
            : gap
              ? `full, what is left over ${gap} goes to each high-interest debt in order, and each payment that frees ` +
                'up rolls to the next. The dates and the interest wait for that.'
              : `full, ${money(Math.max(0, left ?? 0))} a month extra goes to each high-interest debt in order` +
                `${off ? `, once pay is back in ${off.back}` : ''}, and each payment that frees up rolls to the next. ` +
                `Total interest: ${money(plan.interest)}. ${shareSay(p)}`)
      )
    )
  );
}

// Guesses, ranked by how much each one can move the plan. The top three show; the rest wait behind a tap.
// Taxes, once the Level 3 questions are answered: the year in four rows, pre-tax or Roth, and which account is next.
export function taxCard(p, go) {
  const t = taxes(p);
  if (!t) return null;
  const lean = rothLean(p),
    next = nextDollar(p),
    line = (label, v, cls = '') => h('li', { class: cls }, h('span', {}, label), h('strong', {}, money(v)));
  return h(
    'details',
    { class: 'card fold' },
    h('summary', {}, `Taxes: ${money(t.total)} a year, ${pct(t.effective)} of your ${t.word}`),
    h(
      'ul',
      { class: 'list stmt' },
      t.pay > 0 ? line(t.estimated ? 'Pay before tax (estimated)' : 'Pay before tax', t.pay) : null,
      t.gross > t.pay ? line(t.pay > 0 ? 'Other income' : 'Income before tax', t.gross - t.pay) : null,
      line('Federal income tax', -t.federalBefore),
      t.credits.child > 0 ? line('Child Tax Credit', t.credits.child) : null,
      t.credits.earned > 0 ? line('Earned income credit', t.credits.earned) : null,
      t.credits.care > 0 ? line('Child care credit', t.credits.care) : null,
      t.credits.saver > 0 ? line("Saver's credit", t.credits.saver) : null,
      line('Social Security and Medicare', -t.payroll),
      line('State and city', -t.stateBefore),
      line('Kept after tax', t.gross - t.total, 'total')
    ),
    math(t.how),
    t.estimated ? btn('Add my real pay before tax', () => go('q/gross?from=plan'), 'ghost small') : null,
    // With no pay from work there is no contribution to place.
    ...(t.pay > 0
      ? [
          h('div', { class: 'label' }, 'Pre-tax or Roth'),
          h('p', {}, lean.line),
          btn('Try it with my numbers', () => go('sims/roth'), 'ghost small'),
          h('div', { class: 'label' }, 'Where the next dollar of investing goes, by tax saved'),
          next.started ? null : soft('This starts once your path reaches investing.'),
          h(
            'ul',
            { class: 'list' },
            next.steps.map((s, i) =>
              h(
                'li',
                {},
                h(
                  'div',
                  {},
                  h('strong', {}, `${i + 1}. ${s.label}`),
                  h(
                    'small',
                    {},
                    [s.room == null ? null : `${money(s.room)} of room this year`, s.note].filter(Boolean).join(' · ')
                  )
                )
              )
            )
          ),
        ]
      : [])
  );
}

// Where the money goes each month, by account: a simple flow from the paycheck through the main hub.
export function flowCard(p) {
  const off = timeOff(p),
    f = moneyFlow(off?.plan ?? p); // this month as it stands
  if (!f) return null;
  const buf = hubBuffer(p);
  return panel('Where your money goes each month',
    off ? fine(`${off.say}.`) : null,
    h(
      'div',
      { class: 'flowin' },
      h('strong', {}, `Paycheck ${money(f.inflow)}`),
      h('span', { class: 'arrow' }, '\u2192'),
      h('strong', {}, f.hub)
    ),
    h(
      'ul',
      { class: 'flow' },
      f.outs.map(o =>
        h(
          'li',
          {},
          h('div', { class: 'frow' }, h('span', {}, o.label), h('strong', {}, money(o.amt))),
          h('div', { class: 'fbar' }, h('i', { style: `width:${Math.min(100, (100 * o.amt) / f.inflow)}%` })),
          h('small', { class: 'muted' }, o.via.startsWith('from ') ? o.via : `via ${o.via}`)
        )
      )
    ),
    buf.v
      ? fine(ladder(p).hold
            ? `Hub floor (${money(buf.v)} in ${labelOf(buf.hub)}): on hold: your cash is your runway.`
            : `Hub floor: keep ${money(buf.v)} in ${labelOf(buf.hub)} so nothing bounces` +
                (buf.short ? ` (${money(buf.short)} short now).` : ' (covered).')
        )
      : null,
    cashInterest(p).v > 0
      ? fine(`Your cash earns about ${money(cashInterest(p).v)} a year in interest.`)
      : null,
    h('a', { class: 'btn ghost small', href: '#/deck/movedays' }, 'The days your money moves'),
    buf.v
      ? math(buf.how)
      : fine('Tip: mark your main checking as "Main hub" in What you have to see the flow by account.'
        )
  );
}

export function bizCard(p) {
  const b = business(p);
  if (!b.any) return null;
  const line = (x, kinds, sign) =>
    h('li', {}, h('span', {}, itemName(x, kinds)), h('strong', { class: 'r' }, `${sign}${money(x.bal)}`));
  return panel(`Your business: ${money(b.net)}`,
    fine('The business pays these, so they stay out of your emergency fund, minimums and moves. What it ' +
        'is worth is in your net worth.'
    ),
    h(
      'ul',
      { class: 'list' },
      b.accounts.map(x => line(x, ACCOUNT_KINDS, '')),
      b.debts.map(x => line(x, DEBT_KINDS, '-'))
    )
  );
}

export function sharpen(p, data, go) {
  const ranked = rankGuesses(p);
  if (!ranked.length) return null;
  const label = g =>
    g.item
      ? `${g.field === 'rate' ? 'Rate on' : 'Balance of'} ${itemName(g.item, g.path[0] === 'debts' ? DEBT_KINDS : ACCOUNT_KINDS)}`
      : (answers(p, data).find(s => s.key === g.key)?.ask ?? g.key);
  const to = g => (g.item ? `q/${g.path[0]}?from=plan` : `q/${g.key}?from=plan`);
  const row = g =>
    h(
      'li',
      {},
      h('div', {}, h('strong', {}, label(g)), h('small', {}, g.why)),
      btn('Make it exact', () => go(to(g)), 'ghost small')
    );
  const top = ranked.filter(g => g.score > 0).slice(0, 3),
    rest = ranked.filter(g => !top.includes(g));
  return panel(top.length ? 'Make these exact first' : 'Your guesses',
    fine(top.length
        ? 'Guesses are fine. These are the ones that can change your plan, so they are worth looking up.'
        : 'None of your guesses changes the plan much. They can stay guesses.'
    ),
    h('ul', { class: 'list' }, top.map(row)),
    rest.length
      ? h(
          'details',
          {},
          h('summary', {}, `${rest.length} more guesses that barely move it`),
          h('ul', { class: 'list' }, rest.map(row))
        )
      : null
  );
}

// The paths that are not the usual one (math/core/edges.js): one slim line each, with its math and where a tap goes.
export function edgeCard(p, go) {
  const lines = edgeLines(p);
  if (!lines.length) return null;
  return h(
    'section',
    { class: 'card slim edges' },
    lines.map(x =>
      h(
        'div',
        { class: 'edge' },
        h('div', { class: 'label' }, x.label),
        h('p', {}, terms(x.line)),
        x.how ? fine(x.how) : null,
        x.to ? btn(x.toLabel, () => go(x.to), 'ghost small') : null
      )
    )
  );
}
