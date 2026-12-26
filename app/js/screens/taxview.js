// SPDX-License-Identifier: AGPL-3.0-only
// The Tax view: the year in the order of Form 1040, this year and next (math/taxview.js). On a phone one year shows
// at a time, with two buttons to switch; on a wide screen the two sit side by side. What the plan cannot know yet
// (an IRA paid in by hand, college costs, retirement income) is added in a fold and kept in p.taxx.
import { h, btn, chip, rail, mount, tile, info, back } from '../ui.js?v=ccdc7e4e';
import * as store from '../store.js?v=ccdc7e4e';
import { terms } from '../terms.js?v=ccdc7e4e';
import { taxYears, LIMITS } from '../math/taxview.js?v=ccdc7e4e';
import { isRetired } from '../math/income.js?v=ccdc7e4e';
import { money, pct } from '../math/fmt.js?v=ccdc7e4e';
import { numField, changePart, fold, lines, facts } from './tax-fields.js?v=ccdc7e4e';

// Amounts to tap. A tapped one is saved as a guess; the box beside it takes the exact number.
const IRA = [1000, 3000, 5000, 7500],
  HSA = [500, 1000, 2000, 4000],
  TUITION = [2000, 4000, 10000, 20000],
  YEAR = [12000, 24000, 36000, 48000, 60000],
  PLAN_YEAR = [4000, 6000, 8000, 12000, 18000];
// The year a phone shows: 'now' or 'then'.
let on = 'now';

export function taxview(root, go, data) {
  const out = h('div', {});
  const draw = () => out.replaceChildren(...body(store.get(), go, data, draw).flat().filter(Boolean));
  draw();
  mount(
    root,
    rail(go),
    h(
      'main',
      { class: 'plan taxview' },
      btn('\u2190 Back', back, 'ghost small'),
      h('h1', {}, 'Tax view'),
      h('p', { class: 'muted' }, 'Your year in the order of the tax form, this year and next.'),
      out
    )
  );
}

function body(p, go, data, draw) {
  const years = taxYears(p),
    a = p.a ?? {};
  if (!years)
    return [
      // Filing status and state come first. With those in, what is missing is the pay itself.
      a.filing && a.state
        ? h(
            'section',
            { class: 'card' },
            h('h2', {}, 'This view needs your pay'),
            h('p', { class: 'muted' }, 'One paycheck is enough: the year is worked out from it.'),
            btn('Add my paycheck', () => go('paycheck'), 'primary')
          )
        : h('p', {}, 'This view needs two taps: how you file, and where you pay state income tax.'),
      facts(p, data, draw),
    ];
  const pick = (k, view) =>
    h(
      'button',
      {
        type: 'button',
        class: on === k ? 'on' : '',
        'aria-pressed': String(on === k),
        onclick: () => {
          on = k;
          draw();
        },
      },
      `${k === 'now' ? 'This year' : 'Next year'}, ${view.year}`
    );
  // Two cards with every number the same say nothing twice: one card then, and a line that says so.
  const shown = v => JSON.stringify([v.rows.map(r => [r.line, r.v]), v.marginal.v, v.room.v, v.state, v.payroll]),
    twins = shown(years.now) === shown(years.then),
    retired = isRetired(p);
  return [
    facts(p, data, draw),
    twins
      ? [
          yearCard(years.now, 'now', go, retired, years.then.year),
          h(
            'p',
            { class: 'muted small' },
            `Nothing the plan knows changes in ${years.then.year}, so next year reads the same as this one.`
          ),
        ]
      : [
          h(
            'div',
            { class: 'seg yearpick', role: 'group', 'aria-label': 'Which year' },
            pick('now', years.now),
            pick('then', years.then)
          ),
          h(
            'div',
            { class: on === 'now' ? 'taxcols show-now' : 'taxcols show-then' },
            yearCard(years.now, 'now', go, retired),
            yearCard(years.then, 'then', go, retired)
          ),
          h('p', { class: 'muted small' }, years.note),
          // Which of next year's numbers are its own, and which still stand in from this year.
          fold(
            'rules',
            `The numbers ${years.then.year} runs on`,
            lines(years.then.rules.map(r => ({ name: r.name, note: r.v, amt: r.mark })))
          ),
        ],
    moreFold(p, draw),
    fold(
      'limits',
      'What this view does not count',
      h(
        'ul',
        { class: 'bullets' },
        LIMITS.map(l => h('li', {}, l))
      )
    ),
    btn('Open My paycheck', () => go('paycheck'), 'ghost wide'),
  ];
}

// One year: three numbers to know, the form line by line, then what sits beside the form.
// also: the next year, when it reads the same and one card stands for both. retired: no pay, so no pay stub.
function yearCard(v, k, go, retired, also = null) {
  const room = v.room.v == null ? 'Top bracket' : money(v.room.v),
    after = v.room.nextRate == null ? null : `at ${pct(v.room.rate)}, then ${pct(v.room.nextRate)}`;
  return h(
    'section',
    { class: `card taxyear ${k}` },
    h('div', { class: 'label' }, also ? 'This year and next' : k === 'now' ? 'This year' : 'Next year'),
    h('h2', {}, also ? `${v.year} and ${also}` : String(v.year)),
    h('p', { class: 'muted small' }, v.why),
    v.estimated && !retired
      ? [
          h(
            'p',
            { class: 'muted small' },
            'A higher state tax means more pay before tax for the same take-home, so the federal lines move with it.'
          ),
          btn('Make it exact with a pay stub', () => go('paycheck'), 'ghost small'),
        ]
      : null,
    h(
      'div',
      { class: 'tiles' },
      tile('Federal marginal rate', pct(v.marginal.v), 'on your next dollar, before state and city', v.marginal.how),
      tile('Effective rate', pct(v.effective.v, 1), 'of your income', v.effective.how),
      tile('Room left in the bracket', room, after, v.room.how)
    ),
    h(
      'ul',
      { class: 'list stmt formrows' },
      v.rows.map(r =>
        h(
          'li',
          { class: r.kind },
          h('span', { class: 'no' }, r.line),
          h(
            'div',
            {},
            h('span', {}, terms(r.name)),
            r.q ? h('span', { class: 'muted small' }, ` ${r.needs}`) : info(r.how)
          ),
          r.q
            ? btn('Answer', () => go(`q/${r.q}?from=taxview&name=${encodeURIComponent('the tax view')}`), 'ghost small')
            : h('strong', {}, money(r.v))
        )
      )
    ),
    v.premium
      ? [
          h('div', { class: 'label' }, 'Help with marketplace insurance'),
          lines([{ name: 'Premium credit, for the year', amt: money(v.premium.v), how: v.premium.how }]),
        ]
      : null,
    h('div', { class: 'label' }, `Also in ${also ? `${v.year} and ${also}` : v.year}`),
    lines(
      [
        { name: 'State and city income tax', amt: money(v.state) },
        retired && !v.payroll ? null : { name: 'Social Security and Medicare from your pay', amt: money(v.payroll) },
        // Next year the saver's credit gives way to the Saver's Match: named, with no amount yet.
        v.match,
      ].filter(Boolean)
    )
  );
}

// What the plan cannot know from the answers: each is one number, kept in p.taxx with how sure it is.
function moreFold(p, draw) {
  const x = p.taxx ?? {},
    early = x.tuitionEarly !== false,
    first4 = yes => () => {
      changePart('taxx', 'Changed: which year of college', o => {
        o.tuitionEarly = yes;
      });
      draw();
    };
  return fold(
    'more',
    'Add what the plan does not know yet',
    // Someone retired sees their own three lines first: the benefit, the pension, what came out of savings.
    isRetired(p)
      ? [
          numField('taxx', 'benefits', 'Social Security for the year', YEAR, draw),
          numField('taxx', 'pension', 'Pension for the year', YEAR, draw),
          numField('taxx', 'withdrawals', 'Money taken from pre-tax savings this year', YEAR, draw),
        ]
      : null,
    numField('taxx', 'ira', 'Traditional IRA you paid into this year', IRA, draw),
    numField('taxx', 'hsaDirect', 'HSA money you paid in yourself, not through pay', HSA, draw),
    numField('taxx', 'tuition', 'College costs you paid this year', TUITION, draw),
    x.tuition > 0
      ? h(
          'div',
          { class: 'field' },
          h('div', { class: 'label' }, 'Is it one of the first four years of college?'),
          h(
            'div',
            { class: 'chips wrap' },
            chip('Yes', null, early, first4(true)),
            chip('No', null, !early, first4(false))
          )
        )
      : null,
    p.a?.health === 'market'
      ? numField('taxx', 'benchmark', 'Price of the benchmark marketplace plan, for a year', PLAN_YEAR, draw)
      : null,
    h('p', { class: 'muted small' }, 'Each number changes the rows above as soon as it is in.')
  );
}
