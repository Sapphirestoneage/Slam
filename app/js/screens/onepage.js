// SPDX-License-Identifier: AGPL-3.0-only
// The one-page plan on screen and on paper: a sheet a planner would hand over. Above it, what is still missing, each
// one tap away and straight back. The numbers and words come from math/onepage.js.
import { h, btn, bar, mount, math } from '../ui.js?v=c7097efe';
import * as store from '../store.js?v=c7097efe';
import { blanksBar } from './openbars.js?v=c7097efe';
import { onePage } from '../math/onepage.js?v=c7097efe';
import { money } from '../math/fmt.js?v=c7097efe';

const block = (title, ...kids) => h('section', { class: 'sblock' }, h('h2', {}, title), ...kids);
// A mark and its word, so the state never rests on color or shape alone.
const mark = (ok, words) =>
  h(
    'span',
    { class: `smark ${ok ? 'yes' : ''}` },
    ok ? '✓ ' : ok === false ? '○ ' : '? ',
    words[ok == null ? 2 : ok ? 0 : 1]
  );
const rows = list =>
  h(
    'ul',
    { class: 'srows' },
    list.map(r => h('li', {}, h('span', {}, r[0]), h('strong', {}, r[1])))
  );

// "Does this spending match your values?" (math/valuesplan.js valuesLine): on screen a row that opens, or one button
// while there is no answer yet; on paper one line.
const MATCH = 'Does this spending match your values?';
const valuesRow = (v, go) =>
  v.ready
    ? h(
        'details',
        { class: 'fold valrow noprint' },
        h('summary', {}, h('strong', {}, MATCH)),
        v.lines.map(line => h('p', {}, line)),
        go && btn('Open your values plan', () => go('valuesplan'), 'ghost small'),
        math(v.how)
      )
    : go &&
      h(
        'div',
        { class: 'valrow noprint' },
        h('span', {}, h('strong', {}, MATCH), h('small', {}, v.lines[0])),
        btn(v.start.label, () => go(v.start.to), 'ghost small')
      );

export function sheet(o, name, go = null) {
  const last = o.month.length - 1;
  return h(
    'article',
    { class: 'sheet', 'aria-label': 'Your one-page plan' },
    h(
      'header',
      { class: 'shead' },
      h('div', {}, h('h1', {}, name ? `${name}: financial plan` : 'Your financial plan'), h('p', {}, o.who)),
      h('div', { class: 'sday' }, h('strong', {}, 'Stress Less About Money'), h('span', {}, o.day))
    ),
    h('p', { class: 'sline' }, o.line),
    h(
      'div',
      { class: 'stop' },
      o.top.map(t => h('div', {}, h('span', {}, t.label), h('strong', {}, t.value), h('small', {}, t.sub)))
    ),
    block(
      'What to do now',
      h(
        'ol',
        { class: 'ssteps' },
        o.steps.map(s => h('li', {}, h('div', {}, h('strong', {}, s.title), h('span', {}, s.when)), h('p', {}, s.why)))
      ),
      o.then.length
        ? h(
            'p',
            { class: 'sthen' },
            h('strong', {}, 'After that: '),
            o.then
              .map(
                t =>
                  `${t.title} (${t.when.toLowerCase().replace(/ [a-z]{3} (?=\d)/, m => m.replace(/[a-z]/, c => c.toUpperCase()))})`
              )
              .join('. '),
            '.'
          )
        : null
    ),
    h(
      'div',
      { class: 'scols' },
      h(
        'div',
        {},
        o.month.length
          ? block('Each month', rows(o.month.map(([l, v, say], i) => [l, say ?? money(i === last ? Math.abs(v) : v)])))
          : null,
        block('What you have and owe', rows(o.worth.map(([l, v, say]) => [l, say ?? money(v)]))),
        o.goals.length
          ? block(
              'Goals',
              rows(
                o.goals.map(g => [
                  `${g.name}: ${g.cost}${g.by ? ` by ${g.by}` : ''}`,
                  g.fits ? g.month : `${g.month}, more than is free now`,
                ])
              )
            )
          : null
      ),
      h(
        'div',
        {},
        o.health.length
          ? block(
              'How it measures up',
              h(
                'ul',
                { class: 'srows' },
                o.health.map(r =>
                  h(
                    'li',
                    {},
                    h('span', {}, r.label, h('small', {}, `Target: ${r.target}`)),
                    h(
                      'strong',
                      {},
                      r.show,
                      // A rate that is only possible so far says so in its own words (math/picture.js savingsRate).
                      r.ok == null && /possible/.test(r.show)
                        ? null
                        : mark(r.ok, ['on target', 'room to grow', 'not known'])
                    )
                  )
                )
              )
            )
          : null,
        block(
          'Protection',
          h(
            'ul',
            { class: 'srows' },
            o.protect.map(i =>
              h(
                'li',
                {},
                h('span', {}, i.label),
                i.needs ? h('span', { class: 'smark' }, i.needs) : mark(i.ok, ['in place', 'to do', 'to find out'])
              )
            )
          )
        )
      ),
      h(
        'div',
        {},
        o.retire ? block('Work optional', rows(o.retire)) : null,
        o.dates.length ? block('Dates ahead', rows(o.dates)) : null,
        o.tax ? block('Taxes', h('p', {}, o.tax)) : null
      )
    ),
    valuesRow(o.values, go),
    o.after?.length
      ? block(
          'Once work stops',
          h(
            'ul',
            { class: 'srows smath' },
            o.after.map(r =>
              h(
                'li',
                { class: r.waits ? 'noprint' : '' },
                h('span', {}, r.label),
                r.to && go ? btn(`Add: ${r.value}`, () => go(r.to), 'ghost small') : h('strong', {}, r.value),
                math(r.how)
              )
            )
          )
        )
      : null,
    o.values.ready ? h('p', { class: 'sfine onpaper' }, h('strong', {}, `${MATCH} `), o.values.lines[0]) : null,
    o.have < o.of
      ? h(
          'p',
          { class: 'sfine' },
          h('strong', {}, 'Still to add: '),
          `${o.pieces
            .filter(x => !x.ok)
            .map(x => x.label.toLowerCase())
            .join(', ')}.`
        )
      : null,
    h('p', { class: 'sfine' }, o.fine)
  );
}

export function onePageScreen(root, go, who = null, now = new Date()) {
  const p = store.get(),
    o = onePage(p, now),
    open = o.pieces.filter(x => !x.ok),
    name = p.pageName ?? who ?? '',
    page = h('div', {}, sheet(o, name, go));
  const box = h('input', {
    type: 'text',
    value: name,
    maxlength: 40,
    placeholder: 'First name is plenty',
    'aria-label': 'Name on the page',
    oninput: e => page.replaceChildren(sheet(o, e.target.value.trim(), go)),
    onchange: e =>
      store.change(pp => {
        pp.pageName = e.target.value.trim();
      }, 'Name on the page'),
  });
  mount(
    root,
    bar('One-page plan', () => go('plan')),
    h(
      'main',
      { class: 'plan onepage' },
      blanksBar(p, go, 'onepage', 'your one-page plan'),
      h(
        'section',
        { class: 'card noprint' },
        h(
          'div',
          { class: 'sready' },
          h('strong', {}, `${o.have} of ${o.of} pieces in`),
          h('progress', { max: o.of, value: o.have, 'aria-label': 'Pieces of the plan that are in' })
        ),
        open.length
          ? h(
              'details',
              { class: 'then' },
              h('summary', {}, `Add what is missing: ${open.length}`),
              h('p', { class: 'muted small' }, 'Tap one, answer it, and you land back here.'),
              h(
                'div',
                { class: 'chips wrap' },
                open.map(x => btn(x.label, () => go(x.to), 'ghost small'))
              )
            )
          : h('p', { class: 'muted small' }, 'Everything a planner would ask for is here.'),
        h('label', { class: 'sname' }, h('span', { class: 'label' }, 'Name on the page'), box),
        btn('Print or save as PDF', () => window.print(), 'primary wide')
      ),
      page
    )
  );
}
