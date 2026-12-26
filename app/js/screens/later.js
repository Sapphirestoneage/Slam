// SPDX-License-Identifier: AGPL-3.0-only
// After work stops: the plan replayed through every stretch of market history, with Social Security and health
// insurance counted. Tap a choice and it redraws. The choices are remembered (p.later); nothing else changes.
import { h, btn, chip, rail, mount, math } from '../ui.js?v=afc8da44';
import * as store from '../store.js?v=afc8da44';
import { lineChart } from '../chart.js?v=afc8da44';
import {
  afterWork,
  claimTable,
  kinds,
  healthChoices,
  WAYS,
  MIXES,
  PARTS,
  CARES,
  FATS,
} from '../math/later.js?v=afc8da44';
import { CLAIMS, SCENES } from '../math/social.js?v=afc8da44';
import { WITHDRAWALS } from '../math/outlook.js?v=afc8da44';
import { RULES } from '../math/rules.js?v=afc8da44';
import { short, money, pct } from '../math/fmt.js?v=afc8da44';

let HISTORY = null;
const loadHistory = async () => (HISTORY ??= await (await fetch('data/history.json?v=afc8da44')).json());

// Random markets (screens/markets.js) opens through this module: main.js has one line for both pages.
export { markets } from './markets.js?v=afc8da44';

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
          lean,
          r.random
            ? ` With the years in a random order it lasted in ${pct(r.random.share)} of ${r.random.runs} tries.`
            : ''
        ),
        lineChart({
          xs: r.ages,
          ys: r.median,
          ys2: r.worst.pile,
          names: ['A middle stretch', `The hardest (${r.worst.year})`],
          cap: r.start * 4,
          xLabel: a => String(a),
          yLabel: short,
          // Short amounts: the full ones ran past the left edge of the chart.
          tip: i => `Age ${r.ages[i]}: ${short(r.median[i])} middle, ${short(r.worst.pile[i])} hardest`,
          title: 'Your money by age, in a middle stretch of history and in the hardest',
        }),
        h(
          'ul',
          { class: 'list stmt' },
          r.ss
            ? h(
                'li',
                {},
                h('span', {}, `Social Security from ${Math.max(r.ss.from, r.stop)}`),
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
            : null,
          h(
            'li',
            {},
            h('span', {}, `Health and insurance from ${RULES.medicareAge}, each person`),
            h('strong', {}, `${money(r.medicare)} a month`)
          ),
          r.care > 0
            ? h(
                'li',
                {},
                h('span', {}, `Long-term care, the last ${r.care} years`),
                h('strong', {}, `${money(r.careYear)} a year`)
              )
            : null,
          r.taxFirst == null
            ? null
            : h('li', {}, h('span', {}, 'Tax on what you take out, first year'), h('strong', {}, money(r.taxFirst)))
        ),
        math(r.ss ? `${r.how} ${r.ss.how}` : r.how)
      ),
      claimCard(claimTable(p, history, x, now), r.claim) ?? ''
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
    rail(go),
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
      h(
        'section',
        { class: 'card slim' },
        h(
          'p',
          {},
          'History is one test. Random markets is another: 1,000 made-up markets, and other ways to take money out.'
        ),
        btn('Try random markets', () => go('markets'), 'ghost')
      ),
      first
        ? h(
            'section',
            { class: 'card' },
            pick(
              'How you take the money',
              'way',
              WAYS,
              'steady',
              'Guardrails: spend 10% less when the pile runs low, 10% more when it runs ahead. Never below your needs.'
            ),
            pick(
              'How much you start with',
              'draw',
              WITHDRAWALS.map(([v, l]) => [v, `${Math.round(1 / v)} times a year of spending (${l})`]),
              first.draw
            ),
            pick('The mix, with the rest in bonds', 'stocks', MIXES, 0.75),
            pick(`Part-time pay a month, for the first ${RULES.partYears} years`, 'part', PARTS, 0),
            first.ss || x.scene === 'none'
              ? [
                  pick('Social Security starts', 'claim', CLAIMS, 67, 'Waiting pays more each month, for life.'),
                  pick('How much of it to count', 'scene', SCENES, 'full'),
                ]
              : h(
                  'div',
                  { class: 'pre' },
                  h('div', { class: 'label' }, 'Social Security and tax'),
                  h('p', { class: 'muted' }, 'Not counted yet. They need your pay before tax.'),
                  btn('Answer the pay and tax questions', () => go('q/filing?from=plan'), 'ghost small')
                ),
            first.healthYears > 0
              ? pick(
                  `Health insurance a month, until ${RULES.medicareAge}`,
                  'health',
                  healthChoices(p, first.stop),
                  first.health,
                  'The benchmark is the price before any help. Lower income in those years can lower it a lot.'
                )
              : null,
            pick(
              'Long-term care late in life: a what-if',
              'care',
              CARES,
              0,
              `Assisted living, about ${money(first.careYear)} a year: a typical number, in grey on the card ` +
                '"Spending after work stops: two lines", where you can put in your own.'
            ),
            btn('See the two lines, and change the health numbers', () => go('deck/retire'), 'ghost small')
          )
        : null,
      kindsCard(p, x, now)
    )
  );
}

// The same test at each age Social Security could start.
function claimCard(rows, on) {
  if (!rows.length) return null;
  return h(
    'section',
    { class: 'card' },
    h('h2', {}, 'When to start Social Security'),
    h(
      'ul',
      { class: 'list' },
      rows.map(r =>
        h(
          'li',
          { class: r.claim === on ? 'on' : '' },
          h(
            'div',
            {},
            h('strong', {}, `At ${r.claim}: ${money(r.monthly)} a month`),
            h(
              'small',
              {},
              `${money(r.total)} in all by ${RULES.planToAge}` +
                (r.alone != null ? ` \u00b7 one of you alone keeps ${money(r.alone)} a month` : '')
            )
          ),
          h('span', { class: 'r' }, `Lasted ${r.lasted} of ${r.runs}`)
        )
      )
    ),
    h('p', { class: 'muted small' }, 'Same plan, same choices above. Only the starting age changes.')
  );
}

// The kinds of FI, smallest number first, each with the age the plan reaches it. Fat FI is theirs to set.
function kindsCard(p, x, now) {
  const box = h('section', { class: 'card' });
  const draw = () => {
    const list = kinds(p, { part: x.part || 1000, fat: x.fat, covered: !!x.partCover }, now);
    if (!list) return box.replaceChildren();
    box.replaceChildren(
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
      h('div', { class: 'label' }, 'Barista FI'),
      h(
        'div',
        { class: 'chips wrap' },
        chip('My part-time work would cover my health insurance', null, !!x.partCover, () => {
          x.partCover = !x.partCover;
          store.change(
            pp => {
              pp.later = { ...x };
            },
            null,
            true,
            false
          );
          draw();
        })
      ),
      h('div', { class: 'label' }, 'Fat FI, as a share of what you spend now'),
      h(
        'div',
        { class: 'chips wrap' },
        FATS.map(([v, l]) =>
          chip(l, null, (x.fat ?? 1.5) === v, () => {
            x.fat = v;
            store.change(
              pp => {
                pp.later = { ...x };
              },
              null,
              true,
              false
            );
            draw();
          })
        )
      ),
      h(
        'p',
        { class: 'muted small' },
        'The age is when your plan gets there if every left-over dollar follows the path.'
      )
    );
  };
  draw();
  return box;
}
