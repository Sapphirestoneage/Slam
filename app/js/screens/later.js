// SPDX-License-Identifier: AGPL-3.0-only
// After work stops: the plan replayed through every stretch of market history, with Social Security and health
// insurance counted. Tap a choice and it redraws. The choices are remembered (p.later); nothing else changes.
import { h, btn, chip, rail, mount, math } from '../ui.js?v=fdb502f6';
import * as store from '../store.js?v=fdb502f6';
import { terms } from '../terms.js?v=fdb502f6';
import { lineChart } from '../chart.js?v=fdb502f6';
import {
  afterWork,
  claimTable,
  kinds,
  stopAges,
  healthChoices,
  WAYS,
  MIXES,
  PARTS,
  CARES,
  FATS,
} from '../math/later.js?v=fdb502f6';
import { notCounted, stopChips, gapCard, needsCard, keep, loadQuestions, loadHistory } from './later-top.js?v=fdb502f6';
import { CLAIMS, SCENES } from '../math/social.js?v=fdb502f6';
import { WITHDRAWALS } from '../math/outlook.js?v=fdb502f6';
import { incomeCovers } from '../math/flow.js?v=fdb502f6';
import { RULES } from '../math/rules.js?v=fdb502f6';
import { startWords } from '../math/fi.js?v=fdb502f6';
import { gapNote, comesSay } from '../math/waits.js?v=fdb502f6';
import { isRetired } from '../math/income.js?v=fdb502f6';
import { short, money, pct, cap } from '../math/fmt.js?v=fdb502f6';

// Random markets (screens/markets.js) opens through this module: main.js has one line for both pages.
export { markets } from './markets.js?v=fdb502f6';

export async function later(root, go, now = new Date()) {
  const history = await loadHistory(),
    data = await loadQuestions(),
    p = store.get(),
    x = { ...(p.later ?? {}) },
    ages = stopAges(p, now),
    gap = gapNote(p, now), // short each month: no plan to test yet, on this page and on Random markets
    again = () => later(root, go, now),
    out = h('div', {});
  // A stop age kept from an earlier visit that is no longer one of the choices: back to the plan's own.
  if (!ages?.list.some(([a]) => a === x.stop)) delete x.stop;
  const draw = () => {
    if (gap) return out.replaceChildren(gapCard(gap, go));
    const r = afterWork(p, history, x, now);
    if (!r) return out.replaceChildren(needsCard(p, go, 'later'));
    if (r.covered) return out.replaceChildren(h('section', { class: 'card big' }, h('h2', {}, r.say), math(r.how)));
    const all = r.lasted === r.runs,
      from = startWords(p, r, now),
      lean = r.low < 1 ? ` In the leanest year you spent ${pct(r.low)} of your usual.` : '';
    out.replaceChildren(
      h(
        'section',
        { class: 'card big' },
        h('div', { class: 'label' }, `To age ${RULES.planToAge}`),
        h(
          'h2',
          {},
          `The money lasted in ${r.lasted} of ${r.runs} stretches of history` +
            (from.less ? `, with ${money(r.start)} at ${r.stop}.` : '.')
        ),
        h(
          'p',
          {},
          r.retired
            ? `Starting today with the ${money(r.start)} you have invested, with ${comesSay(p, r.comes)} ` +
                `and ${money(r.spend)} a year going out. `
            : `Starting with ${money(r.start)} at ${r.stop} (${from.name}), spending ` +
                `${money(r.spend)} a year. ${from.say} `,
          all
            ? `Even the hardest start, ${r.worst.year}, made it.`
            : `The hardest start was ${r.worst.year}: the money ran out at ${r.worst.outAge}.`,
          lean
        ),
        !all && r.bridge ? h('p', { class: 'muted small' }, r.bridge) : null,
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
            h('strong', {}, r.medicare > 0 ? `${money(r.medicare)} a month` : 'In your spending')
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
            keep(x);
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
      note ? h('small', { class: 'muted' }, terms(note)) : null
    );
  };
  draw();
  const first = gap ? null : afterWork(p, history, x, now);
  mount(
    root,
    rail(go),
    h(
      'main',
      { class: 'plan after' },
      btn('← Back to my plan', () => go('plan'), 'ghost small'),
      h('h1', {}, 'After work stops'),
      h(
        'p',
        { class: 'muted' },
        'Your plan, replayed through every market since 1871. The choices are for trying: your plan stays as it is.'
      ),
      first
        ? notCounted(p, data, again, {
            ss: first.ss && { ...first.ss, claim: first.claim },
            off: first.scene === 'none',
            retired: first.retired,
            tax: 'Tax on what you take out is not counted yet. Two taps add it.',
          })
        : null,
      first
        ? stopChips(
            ages,
            first.stop,
            a => {
              x.stop = a;
              keep(x);
              again();
            },
            again
          )
        : null,
      out,
      first
        ? h(
            'section',
            { class: 'card' },
            h(
              'p',
              {},
              first.retired
                ? 'History is one test. Random markets is a harder one: the same money and income in 1,000 made-up ' +
                    'markets that grow less in an average year.'
                : `History is one test. Random markets is a harder one: the same amount at ${first.stop}, in 1,000 ` +
                    'made-up markets that grow less in an average year. It can also start from today, with the years ' +
                    'until then made up too.'
            ),
            btn('Try random markets', () => go('markets'), 'ghost')
          )
        : null,
      first && !first.covered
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
            first.retired
              ? null
              : pick(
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
              : null,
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

// The kinds of FI, smallest number first, each with the age the plan reaches it. Fat FI is theirs to set. Retired, with
// a month that comes in covered: the card says what savings are for. Not for anyone else who has stopped work, or while
// an answer is missing: there is no age to reach.
function kindsCard(p, x, now) {
  const cover = incomeCovers(p);
  if (cover) return h('section', { class: 'card' }, h('h2', {}, 'What your savings are for'), h('p', {}, cover.say));
  if (isRetired(p)) return null;
  const box = h('section', { class: 'card' }),
    all = () => kinds(p, { part: x.part || 1000, fat: x.fat, covered: !!x.partCover }, now);
  const draw = () => {
    const list = all();
    box.replaceChildren(
      h('h2', {}, 'The kinds of FI'),
      h(
        'ul',
        { class: 'list' },
        list.map(k =>
          h(
            'li',
            {},
            h(
              'div',
              {},
              h('strong', {}, terms(k.name), `: ${k.show}`),
              h('small', {}, k.undated && !k.to ? `${k.note} ${cap(k.undated)}.` : k.note)
            ),
            k.to
              ? h('a', { class: 'btn ghost small', href: `#/${k.to}?from=later` }, 'Split my spending')
              : k.undated
                ? null
                : h('span', { class: 'r' }, `Age ${k.age}`)
          )
        )
      ),
      h('div', { class: 'label' }, 'Barista FI'),
      h(
        'div',
        { class: 'chips wrap' },
        chip('My part-time work would cover my health insurance', null, !!x.partCover, () => {
          x.partCover = !x.partCover;
          keep(x);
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
            keep(x);
            draw();
          })
        )
      ),
      list.every(k => k.age == null)
        ? '' // no age is listed while a month is short
        : h(
            'p',
            { class: 'muted small' },
            'The age is when your plan gets there if every left-over dollar follows the path.'
          )
    );
  };
  if (!all()) return null;
  draw();
  return box;
}
