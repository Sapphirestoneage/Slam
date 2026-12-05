// SPDX-License-Identifier: AGPL-3.0-only
// After work stops: the plan replayed through every stretch of market history, with Social Security and health
// insurance counted. Tap a choice and it redraws. The choices are remembered (p.later); nothing else changes.
import { h, btn, chip, tabs, mount, math } from '../ui.js?v=16177591';
import * as store from '../store.js?v=16177591';
import { lineChart } from '../chart.js?v=16177591';
import { afterWork, kinds, healthChoices, CLAIMS, WAYS, MIXES, PARTS } from '../math/later.js?v=16177591';
import { WITHDRAWALS } from '../math/outlook.js?v=16177591';
import { RULES } from '../math/rules.js?v=16177591';
import { short, money, pct } from '../math/fmt.js?v=16177591';

let HISTORY = null;
const loadHistory = async () => (HISTORY ??= await (await fetch('data/history.json?v=16177591')).json());

export async function later(root, go, now = new Date()) {
  const history = await loadHistory(),
    p = store.get(),
    x = { ...(p.later ?? {}) },
    out = h('div', {});
  const draw = () => {
    const r = afterWork(p, history, x, now);
    if (!r)
      return out.replaceChildren(
        h('p', { class: 'muted' }, 'This needs your age, spending and what you have invested.')
      );
    const all = r.lasted === r.runs,
      lean = r.low < 1 ? ` In the leanest year you spent ${pct(r.low)} of your usual.` : '';
    out.replaceChildren(
      h(
        'section',
        { class: 'card big' },
        h('div', { class: 'label' }, `To age ${RULES.planToAge}`),
        h('h2', {}, `The money lasted in ${r.lasted} of ${r.runs} stretches of history.`),
        h(
          'p',
          {},
          `Starting with ${money(r.start)} at ${r.stop}, spending ${money(r.spend)} a year. `,
          all
            ? `Even the hardest start, ${r.worst.year}, made it.`
            : `The hardest start was ${r.worst.year}: the money ran out at ${r.worst.outAge}.`,
          lean
        ),
        lineChart({
          xs: r.ages,
          ys: r.median,
          ys2: r.worst.pile,
          names: ['A middle stretch', `The hardest (${r.worst.year})`],
          cap: r.start * 4,
          xLabel: a => String(a),
          yLabel: short,
          tip: i =>
            `Age ${r.ages[i]}: ${money(r.median[i])} in a middle stretch, ${money(r.worst.pile[i])} in the hardest`,
          title: 'Your money by age, in a middle stretch of history and in the hardest',
        }),
        h(
          'ul',
          { class: 'list stmt' },
          r.ss
            ? h(
                'li',
                {},
                h('span', {}, `Social Security from ${Math.max(r.claim, r.stop)}`),
                h('strong', {}, `${money(r.ss.v)} a month`)
              )
            : null,
          r.healthYears > 0
            ? h(
                'li',
                {},
                h('span', {}, `Health insurance until ${RULES.medicareAge}`),
                h('strong', {}, r.health > 0 ? `${money(r.health)} a month` : 'In your spending')
              )
            : null
        ),
        math(r.ss ? `${r.how} ${r.ss.how}` : r.how)
      )
    );
  };
  const pick = (label, key, list, start, note = null) => {
    const row = h('div', { class: 'chips wrap' });
    const paint = () =>
      row.replaceChildren(
        ...list.map(([v, l]) =>
          chip(l, null, (x[key] ?? start) === v, () => {
            x[key] = v;
            store.change(
              pp => {
                pp.later = { ...x };
              },
              null,
              true,
              false
            );
            paint();
            draw();
          })
        )
      );
    paint();
    return h(
      'div',
      { class: 'pre' },
      h('div', { class: 'label' }, label),
      row,
      note ? h('small', { class: 'muted' }, note) : null
    );
  };
  draw();
  const first = afterWork(p, history, x, now);
  mount(
    root,
    tabs('menu', go),
    h(
      'main',
      { class: 'plan' },
      btn('← Back to my plan', () => go('plan'), 'ghost small'),
      h('h1', {}, 'After work stops'),
      h(
        'p',
        { class: 'muted' },
        'Your plan, replayed through every market since 1871. Nothing here changes your plan.'
      ),
      out,
      first
        ? h(
            'section',
            { class: 'card' },
            pick(
              'How you take the money',
              'way',
              WAYS,
              'steady',
              'Guardrails: spend 10% less when the pile runs low, 10% more when it runs ahead.'
            ),
            pick(
              'How much you start with',
              'draw',
              WITHDRAWALS.map(([v, l]) => [v, `${Math.round(1 / v)} times a year of spending (${l})`]),
              first.draw
            ),
            pick('The mix, with the rest in bonds', 'stocks', MIXES, 0.75),
            pick(`Part-time pay a month, for the first ${RULES.partYears} years`, 'part', PARTS, 0),
            first.ss || x.claim === 0
              ? pick('Social Security starts', 'claim', CLAIMS, 67, 'Waiting pays more each month, for life.')
              : h(
                  'div',
                  { class: 'pre' },
                  h('div', { class: 'label' }, 'Social Security'),
                  h('p', { class: 'muted' }, 'Not counted yet. It needs your pay before tax.'),
                  btn('Answer the pay and tax questions', () => go('q/filing?from=plan'), 'ghost small')
                ),
            first.healthYears > 0
              ? pick(
                  `Health insurance a month, until ${RULES.medicareAge}`,
                  'health',
                  healthChoices(p),
                  first.health,
                  'The benchmark is the price before any help. Lower income in those years can lower it a lot.'
                )
              : null
          )
        : null,
      kindsCard(p, x.part || 1000, now)
    )
  );
}

// The kinds of FI, smallest number first, each with the age the plan reaches it.
function kindsCard(p, part, now) {
  const list = kinds(p, part, now);
  if (!list) return null;
  return h(
    'section',
    { class: 'card' },
    h('h2', {}, 'The kinds of FI'),
    h(
      'ul',
      { class: 'list' },
      list.map(k =>
        h(
          'li',
          {},
          h('div', {}, h('strong', {}, `${k.name}: ${money(k.number)}`), h('small', {}, k.note)),
          h('span', { class: 'r' }, k.age == null ? 'Past your plan' : `Age ${k.age}`)
        )
      )
    ),
    h('p', { class: 'muted small' }, 'The age is when your plan gets there if every left-over dollar follows the path.')
  );
}
