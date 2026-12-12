// SPDX-License-Identifier: AGPL-3.0-only
// From the More tab: every ratio, the quizzes and the card vault. The quizzes run on the one quiz engine and its
// skins (js/math/quizcore.js, js/quiz/skins), and the cards are the game's library (game/data/cards2026.js): one copy
// of each, loaded only when opened.
import { h, btn, chip, math, tabs, mount, loadGlobal, back } from '../ui.js?v=e0fe8307';
import { loadDecks } from './decks.js?v=e0fe8307';
import { moreRatios } from '../math/depth.js?v=e0fe8307';
import * as store from '../store.js?v=e0fe8307';
import { ratios } from '../math/ratios.js?v=e0fe8307';
import { cardFit } from '../math/audit.js?v=e0fe8307';
import { money } from '../math/fmt.js?v=e0fe8307';

// One ratio per line: the number, a bar with the benchmark in the middle, the target and where it comes from.
export const ratioRows = rows =>
  h(
    'ul',
    { class: 'list ratios' },
    rows.map(r =>
      h(
        'li',
        {},
        h(
          'div',
          {},
          h('strong', {}, r.label),
          r.bar == null
            ? null
            : h(
                'div',
                { class: 'meter', role: 'img', 'aria-label': `${r.show}. Benchmark: ${r.target}` },
                h('i', { style: `width:${Math.round(r.bar * 100)}%` })
              ),
          h('small', {}, `${r.target} · ${r.source}`),
          r.fed
            ? h(
                'details',
                { class: 'math' },
                h('summary', {}, 'What moves it'),
                h('p', {}, `Fed by: ${r.fed}.`),
                h('p', {}, `Feeds: ${r.feeds}.`),
                h('p', {}, `Biggest lever: ${r.lever}.`)
              )
            : null,
          math(r.how)
        ),
        h(
          'div',
          { class: 'r' },
          h('strong', {}, r.show),
          r.ok == null
            ? null
            : h('span', { class: `pill ${r.ok ? 'exact' : 'guess'}` }, r.ok ? 'In range' : 'Room to grow')
        )
      )
    )
  );

export async function ratiosScreen(root, go) {
  const p = store.get(),
    names = (await loadDecks()).ratios,
    card = rows => rows.map(r => ({ ...names[r.id], ...r })),
    sets = [
      ['Traditional', card(ratios(p, 'traditional'))],
      ['FIRE', card(ratios(p, 'fire'))],
      ['More', card(moreRatios(p))],
    ];
  mount(
    root,
    tabs('', go),
    h(
      'main',
      { class: 'plan' },
      btn('← Back', back, 'ghost small'),
      h('h1', {}, 'All your ratios'),
      h('p', { class: 'muted' }, 'The line in the middle of each bar is the benchmark.'),
      sets.map(([name, rows]) =>
        h(
          'section',
          { class: 'card' },
          h(
            'div',
            { class: 'label' },
            `${name} · ${rows.filter(r => r.ok).length} of ${rows.filter(r => r.ok != null).length} in range`
          ),
          ratioRows(rows)
        )
      )
    )
  );
}

// Quizzes: pick one, tap through, get a card. Answers are kept so the card is there next time.
let QZ = null;
const loadQuiz = () =>
  (QZ ??= Promise.all([
    import('../../../js/math/quizcore.js?v=e0fe8307'),
    import('../../../js/quiz/skins/index.js?v=e0fe8307'),
  ]).then(([core, skins]) => ({ ...core, SKINS: skins.WEB_SKINS.filter(s => !s.soon) })));

export async function quiz(root, go, id) {
  const top = () => [tabs('', go)];
  mount(root, top(), h('main', {}, h('p', { class: 'muted' }, 'Loading...')));
  const Q = await loadQuiz().catch(() => null),
    p = store.get();
  if (!Q) return mount(root, top(), h('main', {}, h('p', { class: 'muted' }, 'The quizzes need a connection.')));
  const def = Q.SKINS.find(s => s.id === id);
  if (!def)
    return mount(
      root,
      top(),
      h(
        'main',
        { class: 'plan' },
        btn('← Back', back, 'ghost small'),
        h('h1', {}, 'Quizzes'),
        h('p', { class: 'muted' }, 'Game lenses, not tests. Each ends on a card and one next step.'),
        h(
          'div',
          { class: 'simlist' },
          Q.SKINS.map(s =>
            h(
              'button',
              { type: 'button', class: 'chip', onclick: () => go(`quiz/${s.id}`) },
              h('span', {}, s.name),
              h('small', {}, p.quiz?.[s.id]?.title ? `Yours: ${p.quiz[s.id].title}` : s.blurb)
            )
          )
        )
      )
    );
  const answers = { ...(p.quiz?.[id]?.answers ?? {}) },
    F = Q.qzFlow(def, answers);
  const keep = title =>
    store.change(
      pp => {
        (pp.quiz ??= {})[id] = { answers, title };
      },
      null,
      true,
      false
    );
  const set = (k, v) => {
    if (v === undefined) delete answers[k];
    else answers[k] = v;
    const c = Q.qzCard(def, Q.qzResult(def, answers));
    keep(c?.title ?? null);
    go(`quiz/${id}`);
  };
  const head = [btn('← All quizzes', () => go('quiz'), 'ghost small'), h('div', { class: 'label' }, def.name)];
  if (F.next) {
    const q = F.next,
      opts = q.options ? q.options.map(o => [o.id, o.label]) : def.scale,
      last = Q.qzLast(def, answers);
    return mount(
      root,
      top(),
      h(
        'main',
        { class: 'ask' },
        head,
        h('h1', {}, q.ask ?? q.text),
        h(
          'div',
          { class: 'chips' },
          opts.map(([v, l]) => chip(l, null, false, () => set(q.id, v)))
        ),
        h('p', { class: 'muted small' }, `${F.answered + 1} of ${F.of}`),
        last ? btn('← Back one', () => set(last), 'link') : null
      )
    );
  }
  const c = Q.qzCard(def, Q.qzResult(def, answers));
  mount(
    root,
    top(),
    h(
      'main',
      { class: 'plan' },
      head,
      c
        ? h(
            'section',
            { class: 'card came' },
            h('h1', {}, c.title),
            c.lines.map(l => h('p', {}, l)),
            c.light ? h('p', { class: 'muted' }, c.light) : null,
            c.next?.label ? h('p', { class: 'lead' }, `Next: ${c.next.label}`) : null,
            c.confidence ? h('small', { class: 'muted' }, `${c.confidence.word}. ${c.note ?? ''}`) : null
          )
        : h('p', { class: 'muted' }, 'No clear read from these answers. Try it again.'),
      btn(
        'Take it again',
        () => {
          for (const k of Object.keys(answers)) delete answers[k];
          keep(null);
          go(`quiz/${id}`);
        },
        'ghost wide'
      )
    )
  );
}

// The card vault: tap a bank to narrow it; cards that fit you come first, by what year one is worth.
let bank = null,
  shown = 10,
  biz = false;
export async function cards(root, go) {
  mount(root, tabs('', go), h('main', {}, h('p', { class: 'muted' }, 'Loading...')));
  const lib = await loadGlobal('../game/data/cards2026.js', 'CARDS2026').catch(() => null),
    p = store.get();
  if (!lib)
    return mount(root, tabs('', go), h('main', {}, h('p', { class: 'muted' }, 'The card vault needs a connection.')));
  const banks = [...new Set(lib.offers.map(c => c.bank))],
    again = () => cards(root, go);
  const list = lib.offers
    .filter(c => (!bank || c.bank === bank) && !!c.biz === biz)
    .map(c => ({ c, f: cardFit(p, c, lib) }))
    .sort((a, b) => b.f.fits - a.f.fits || b.f.value - a.f.value);
  const mark = ok => (ok == null ? '?' : ok ? '✓' : '○');
  mount(
    root,
    tabs('', go),
    h(
      'main',
      { class: 'plan' },
      btn('← Back', back, 'ghost small'),
      h('h1', {}, 'Is this card right for me?'),
      h('p', { class: 'muted small' }, `${lib.note} Offers as of ${lib.asOf}.`),
      h(
        'div',
        { class: 'seg mini' },
        [
          [false, 'Personal cards'],
          [true, 'Business cards'],
        ].map(([v, l]) =>
          h(
            'button',
            {
              type: 'button',
              class: biz === v ? 'on' : '',
              onclick: () => {
                biz = v;
                shown = 10;
                again();
              },
            },
            l
          )
        )
      ),
      h(
        'div',
        { class: 'chips wrap' },
        chip('All banks', null, !bank, () => {
          bank = null;
          shown = 10;
          again();
        }),
        banks.map(b =>
          chip(b, null, bank === b, () => {
            bank = b;
            shown = 10;
            again();
          })
        )
      ),
      list.slice(0, shown).map(({ c, f }) =>
        h(
          'details',
          { class: 'card' },
          h(
            'summary',
            { class: 'skill' },
            h(
              'div',
              {},
              h('strong', {}, `${c.bank} ${c.n}`),
              h('small', { class: 'muted' }, `Year one: about ${money(f.value)} · ${money(c.fee ?? 0)} a year`)
            ),
            h('span', { class: `pill ${f.fits ? 'exact' : 'guess'}` }, f.fits ? 'Could fit' : 'Not yet')
          ),
          h(
            'ul',
            { class: 'list' },
            f.checks.map(k =>
              h(
                'li',
                {},
                h('div', {}, h('strong', {}, `${mark(k.ok)} ${k.label}`), h('small', { class: 'muted' }, k.note))
              )
            )
          ),
          c.earn?.words ? h('p', { class: 'small' }, `Earns: ${c.earn.words}.`) : null,
          (c.credits ?? []).filter(x => x.value).map(x => h('p', { class: 'small muted' }, `${x.name}: ${x.words}.`)),
          h(
            'p',
            { class: 'small muted' },
            `Checked ${c.checked}. Look at the offer on the bank's own page before you apply.`
          )
        )
      ),
      list.length > shown
        ? btn(
            `Show ${Math.min(10, list.length - shown)} more`,
            () => {
              shown += 10;
              again();
            },
            'ghost wide'
          )
        : null
    )
  );
}
