// SPDX-License-Identifier: AGPL-3.0-only
// The cards of the plan screen below the moves: debts, ratios, where the money goes, the business, what to make
// exact, and your answers. Each takes the plan (p) and returns one card. The math comes from js/math.
import { h, btn, status, math } from '../ui.js?v=cf705894';
import * as store from '../store.js?v=cf705894';
import { steps, debtName, itemName } from '../flow.js?v=cf705894';
import { DEBT_KINDS, ACCOUNT_KINDS } from '../math/rules.js?v=cf705894';
import {
  business,
  annualFees,
  utilization,
  cashInterest,
  realDebts,
  rateOf,
  rateAssumed,
  minimumOf,
  isHeavy,
} from '../math/picture.js?v=cf705894';
import { ratios } from '../math/ratios.js?v=cf705894';
import { moneyFlow, hubBuffer, labelOf, ladder } from '../math/flow.js?v=cf705894';
import { rankGuesses } from '../math/sharpen.js?v=cf705894';
import { debtPlan } from '../math/moves.js?v=cf705894';
import { taxes } from '../math/tax.js?v=cf705894';
import { rothLean, nextDollar } from '../math/accounts.js?v=cf705894';
import { ratioRows } from './more.js?v=cf705894';
import { money, pct, monthYear, addMonths } from '../math/fmt.js?v=cf705894';

const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

export function debtCard(p, left) {
  const ds = realDebts(p);
  if (!ds.length) return null;
  const plan = debtPlan(p);
  const when = id => plan.debts.find(d => d.id === id)?.doneAt;
  const order = [...ds].sort((a, b) => rateOf(b) - rateOf(a));
  return h(
    'section',
    { class: 'card' },
    h('h2', {}, 'Your debts, in payoff order'),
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
              [
                d.inst,
                pct(rateOf(d), 1) + (rateAssumed(d) ? ' assumed' : ''),
                d.kind === 'mortgage' ? 'in Home spending' : `${money(minimumOf(d))} a month`,
                isHeavy(d) ? 'heavy' : null,
              ]
                .filter(Boolean)
                .join(' · ')
            )
          ),
          h(
            'div',
            { class: 'r' },
            h('strong', {}, money(d.bal)),
            h(
              'small',
              {},
              when(d.id) ? `gone ${monthYear(addMonths(new Date(), when(d.id)))}` : 'needs a bigger payment'
            )
          )
        )
      )
    ),
    utilization(p).v != null
      ? h(
          'p',
          { class: 'muted small' },
          `Credit used: ${pct(utilization(p).v)} of your limits${utilization(p).v > 0.3 ? '. Under 30% helps your score.' : '.'}`
        )
      : null,
    annualFees(p).total
      ? h(
          'p',
          { class: 'muted small' },
          `Card annual fees: ${money(annualFees(p).total)} a year across ` +
            `${annualFees(p).cards.length} ${annualFees(p).cards.length === 1 ? 'card' : 'cards'}.`
        )
      : null,
    math(
      `Highest rate first. Each debt gets its minimum; once little e is full, ` +
        `${money(Math.max(0, left ?? 0))} a month extra goes to the heavy debts in order, and ` +
        `each payment that frees up rolls to the next. Total interest: ${money(plan.interest)}.`
    )
  );
}

// Guesses, ranked by how much each one can move the plan. The top three show; the rest wait behind a tap.
// Ratios with a benchmark next to each, Traditional or FIRE (one switch, remembered).
export function ratioCard(p, go) {
  const mode = p.mode === 'fire' ? 'fire' : 'traditional',
    rows = ratios(p, mode);
  const seg = h(
    'div',
    { class: 'seg mini', role: 'group', 'aria-label': 'Benchmarks' },
    [
      ['traditional', 'Traditional'],
      ['fire', 'FIRE'],
    ].map(([k, l]) =>
      h(
        'button',
        {
          type: 'button',
          class: mode === k ? 'on' : '',
          onclick: () => {
            store.change(pp => {
              pp.mode = k;
            }, `Showing ${l} benchmarks`);
            go('plan');
          },
        },
        l
      )
    )
  );
  return h(
    'section',
    { class: 'card' },
    h('div', { class: 'mhead' }, h('h2', {}, 'Your ratios'), seg),
    ratioRows(rows.slice(0, 4)),
    btn(`See all ${rows.length} ratios`, () => go('ratios'), 'ghost small')
  );
}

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
    h('summary', {}, `Taxes: ${money(t.total)} a year, ${pct(t.effective)} of your pay`),
    h(
      'ul',
      { class: 'list stmt' },
      line(t.estimated ? 'Pay before tax (estimated)' : 'Pay before tax', t.gross),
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
    h('div', { class: 'label' }, 'Pre-tax or Roth'),
    h('p', {}, lean.line),
    btn('Try it with my numbers', () => go('sims/roth'), 'ghost small'),
    h('div', { class: 'label' }, 'Where the next dollar of investing goes, by tax saved'),
    next.started ? null : h('p', { class: 'muted' }, 'This starts once your path reaches investing.'),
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
    )
  );
}

// Where the money goes each month, by account: a simple flow from the paycheck through the main hub.
export function flowCard(p) {
  const f = moneyFlow(p);
  if (!f) return null;
  const buf = hubBuffer(p);
  return h(
    'section',
    { class: 'card' },
    h('h2', {}, 'Where your money goes each month'),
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
          h('small', { class: 'muted' }, `via ${o.via}`)
        )
      )
    ),
    buf.v
      ? h(
          'p',
          { class: 'muted small' },
          ladder(p).hold
            ? `Hub floor (${money(buf.v)} in ${labelOf(buf.hub)}): on hold: your cash is your runway.`
            : `Hub floor: keep ${money(buf.v)} in ${labelOf(buf.hub)} so nothing bounces` +
                (buf.short ? ` (${money(buf.short)} short now).` : ' (covered).')
        )
      : null,
    cashInterest(p).v > 0
      ? h('p', { class: 'muted small' }, `Your cash earns about ${money(cashInterest(p).v)} a year in interest.`)
      : null,
    buf.v
      ? math(buf.how)
      : h(
          'p',
          { class: 'muted small' },
          'Tip: mark your main checking as "Main hub" in What you have to see the flow by account.'
        )
  );
}

export function bizCard(p) {
  const b = business(p);
  if (!b.any) return null;
  const line = (x, kinds, sign) =>
    h('li', {}, h('span', {}, itemName(x, kinds)), h('strong', { class: 'r' }, `${sign}${money(x.bal)}`));
  return h(
    'section',
    { class: 'card' },
    h('h2', {}, `Your business: ${money(b.net)}`),
    h(
      'p',
      { class: 'muted small' },
      'The business pays these, so they stay out of your cushion, minimums and moves. What it ' +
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
      : (steps(p, data).find(s => s.key === g.key)?.ask ?? g.key);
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
  return h(
    'section',
    { class: 'card' },
    h('h2', {}, top.length ? 'Make these exact first' : 'Your guesses'),
    h(
      'p',
      { class: 'muted small' },
      top.length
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

export function answers(p, data, go) {
  const show = s => {
    if (s.q.type === 'ledger') {
      const xs = p[s.q.list] || [];
      return xs.length ? `${xs.length} added` : 'None';
    }
    const v = store.valueOf(s.key);
    if (s.q.type === 'rate') return v == null ? '-' : pct(v, 2);
    if (s.q.type === 'amount') return v == null ? 'Estimated' : s.q.unit === 'years' ? String(v) : money(v);
    const labels = Object.fromEntries((s.q.options || []).map(([k, l]) => [k, l]));
    return Array.isArray(v) ? v.map(x => labels[x]).join(', ') : (labels[v] ?? '-');
  };
  return h(
    'details',
    { class: 'card fold' },
    h('summary', {}, 'Change my answers'),
    data.rounds.map(r =>
      h(
        'div',
        {},
        h('div', { class: 'label' }, r.title),
        h(
          'ul',
          { class: 'list' },
          steps(p, data)
            .filter(s => s.round === r.id)
            .map(s =>
              h(
                'li',
                {},
                h('span', {}, s.ask),
                h(
                  'span',
                  { class: 'r' },
                  show(s),
                  ' ',
                  status(store.statusOf(s.key)),
                  ' ',
                  btn('Change', () => go(`q/${s.key}?from=plan`), 'ghost small')
                )
              )
            )
        )
      )
    )
  );
}
