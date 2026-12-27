// SPDX-License-Identifier: AGPL-3.0-only
// On Today, under the things to do (ticket 26): to-dos the person or their coach added, where an account to set up
// has three stages; "Waiting on something" with a day to check back; the later list; and how much shows at once.
// And the session checklist both people see, with its two bars (ticket 25). The lists come from math/todo.js and
// math/coach.js; the ready-made to-dos are data/setup.json.
import { h, btn, chip } from '../ui.js?v=50dfaa07';
import * as store from '../store.js?v=50dfaa07';
import { ownTodos, laterList, EXAMPLES } from '../math/todo.js?v=50dfaa07';
import { explain } from './keep.js?v=50dfaa07';
import { checklist } from '../math/coach.js?v=50dfaa07';

let SETUP = null;
// A link that leaves the app, in a new tab.
const out = (href, words, rel = '') =>
  h('a', { href, target: '_blank', rel: `noopener noreferrer ${rel}`.trim() }, words);
export const setup = async () => (SETUP ??= await (await fetch('data/setup.json?v=50dfaa07')).json());

export function todoBox(p, go, again, now = new Date()) {
  const box = h('div', { class: 'todos' });
  const edit = (id, fn, label) => {
    store.change(
      pp =>
        fn(
          pp.todos.find(t => t.id === id),
          pp
        ),
      label
    );
    again();
  };
  const add = (item, text) => {
    const t = { id: `t${Date.now().toString(36)}`, item, text, stage: 0, by: store.peeking() ? 'coach' : 'me' };
    store.change(pp => (pp.todos = [...(pp.todos ?? []), t]), `Added to your list: ${text}`);
    again();
  };
  // Waiting on something: why (a tap), and an optional day to check back. A waiting item never shows as late.
  const waitBox = (t, su) => {
    const day = h('input', { type: 'month', class: 'num', 'aria-label': 'Check back in this month' });
    if (t.wait?.back) day.value = t.wait.back.slice(0, 7);
    day.onchange = () =>
      edit(t.id, x => (x.wait = { ...(x.wait ?? { why: 'other' }), back: `${day.value}-01` }), 'Check-back saved');
    return h(
      'details',
      { class: 'math' },
      h('summary', {}, t.waiting ?? 'Waiting on something?'),
      h(
        'div',
        { class: 'chips wrap' },
        su.wait.map(([k, l]) =>
          chip(l, null, t.wait?.why === k, () => edit(t.id, x => (x.wait = { ...x.wait, why: k }), `Waiting on: ${l}`))
        )
      ),
      h('label', { class: 'small muted' }, 'Check back in ', day),
      t.wait
        ? btn('Not waiting any more', () => edit(t.id, x => delete x.wait, 'Back on your list'), 'ghost small')
        : null
    );
  };
  const card = su => t => {
    const at = t.stages.findIndex(s => !s.done);
    return h(
      'li',
      { class: 'move' },
      h(
        'div',
        { class: 'mhead' },
        h('strong', {}, t.title),
        t.waiting ? h('span', { class: 'pill date' }, t.waiting) : null
      ),
      t.by ? h('div', { class: 'label size' }, t.by) : null,
      t.look ? h('p', {}, t.look) : null,
      t.examples.length
        ? [
            h('p', { class: 'muted small' }, EXAMPLES),
            h(
              'ul',
              { class: 'list eg' },
              t.examples.map(e =>
                h(
                  'li',
                  {},
                  h('strong', {}, e.name),
                  e.tag ? h('span', { class: 'pill date' }, e.tag) : null,
                  e.referral ? out(e.referral, 'Referral link', 'sponsored') : null,
                  e.link ? out(e.link, e.referral ? 'Plain link, no referral' : 'Their site') : null
                )
              )
            ),
          ]
        : null,
      t.ask ? h('p', {}, h('strong', {}, t.ask)) : null,
      h(
        'div',
        { class: 'row' },
        t.stages.map((s, i) =>
          s.done
            ? h('span', { class: 'pill exact' }, `✓ ${s.name}`)
            : i === at
              ? btn(
                  s.name,
                  () =>
                    edit(t.id, x => ((x.stage = i + 1), delete x.wait), `Done: ${t.title}, ${s.name.toLowerCase()}`),
                  'primary small'
                )
              : h('span', { class: 'pill' }, s.name)
        ),
        btn(
          'Remove',
          () => edit(t.id, (x, pp) => (pp.todos = pp.todos.filter(y => y !== x)), 'Removed from your list'),
          'ghost small'
        )
      ),
      waitBox(t, su)
    );
  };
  setup().then(su => {
    const mine = ownTodos(p, su, now),
      open = mine.filter(t => !t.done),
      later = laterList(p, now),
      text = h('input', {
        type: 'text',
        maxlength: 80,
        'aria-label': 'Something else to do',
        placeholder: 'Something else to do',
      });
    box.replaceChildren(
      ...[
        open.length ? h('h2', {}, 'On your list') : null,
        open.length ? h('ol', { class: 'moves' }, open.map(card(su))) : null,
        h(
          'details',
          { class: 'card fold' },
          h(
            'summary',
            {},
            `Add to your list${mine.length - open.length ? ` (done: ${mine.length - open.length})` : ''}`
          ),
          h(
            'div',
            { class: 'chips wrap' },
            su.items
              .filter(i => !mine.some(t => t.item === i.id))
              .map(i => chip(i.name, null, false, () => add(i.id, i.name)))
          ),
          h(
            'div',
            { class: 'row' },
            text,
            btn('Add', () => text.value.trim() && add(null, text.value.trim()), 'primary small')
          ),
          btn('Change how much shows at once', () => go('q/bandwidth?from=plan'), 'ghost small')
        ),
        later.length
          ? h(
              'details',
              { class: 'card fold' },
              h('summary', {}, `For later: ${later.length} more`),
              h(
                'ul',
                { class: 'list' },
                later.map(t => h('li', {}, explain(t)))
              )
            )
          : null,
      ].filter(Boolean)
    );
  });
  return box;
}

// The session checklist, for both people: five items for session 1, each a tap to its screen and a tick, and the
// Answered and Solid bars. Shows once a session has been started on the plan (p.session).
export function sessionCard(p, data, go, again) {
  if (!p.session) return null;
  const c = checklist(p, data),
    pct = v => `${Math.round(v * 100)}%`;
  const tick = id => e => {
    store.change(pp => ((pp.session.done ??= {})[id] = e.target.checked), null, true, false);
    again();
  };
  const bar = (name, v) =>
    h(
      'div',
      { class: 'sbar' },
      h('span', {}, name),
      h('span', { class: 'track' }, h('i', { style: `width:${pct(v)}` })),
      h('small', {}, pct(v))
    );
  return h(
    'details',
    { class: 'card fold', open: true },
    h('summary', {}, `Session ${p.session.n ?? 1}, ${c.name.toLowerCase()}: ${c.n} of ${c.items.length}`),
    h(
      'ul',
      { class: 'list' },
      c.items.map(i =>
        h(
          'li',
          {},
          h(
            'label',
            { class: 'check' },
            h('input', { type: 'checkbox', checked: i.done ? true : null, onchange: tick(i.id) }),
            ` ${i.title}`
          ),
          btn('Open', () => go(i.to), 'ghost small')
        )
      )
    ),
    bar('Answered', c.bars.answered),
    bar('Solid', c.bars.solid),
    h(
      'p',
      { class: 'muted small' },
      'Answered: how much of your picture is filled in. Solid: how much of it is close or exact.'
    )
  );
}
