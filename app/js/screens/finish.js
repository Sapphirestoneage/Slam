// SPDX-License-Identifier: AGPL-3.0-only
// The wrap-up (math/finish.js) and the money found (math/found.js). One page, to read together and to print: then
// and now, how money feels, the money found next to what the coaching cost, what is going right, what comes next.
// A coach also sees the two messages to send after, and "Mark the work finished". foundCard is the same card of
// money found for the session page.
import { h, btn, chip, rail, mount, toast } from '../ui.js?v=fdb502f6';
import * as store from '../store.js?v=fdb502f6';
import { finish, askWords } from '../math/finish.js?v=fdb502f6';
import { found, foundBy, FOUND_KINDS, FOUND_AMOUNTS, FEES } from '../math/found.js?v=fdb502f6';
import { money, typed, localDay } from '../math/fmt.js?v=fdb502f6';
import { placeBlanks } from './openbars.js?v=fdb502f6';

// A number box with amounts to tap beside it: a tap or Enter gives the amount to "take".
const amounts = (list, label, take) => {
  const box = h('input', {
    type: 'text',
    inputmode: 'decimal',
    placeholder: 'Other',
    'aria-label': label,
    class: 'amtbox',
  });
  box.addEventListener('change', () => typed(box.value) > 0 && take(typed(box.value)));
  return h(
    'div',
    { class: 'chips wrap noprint' },
    list.map(v => chip(money(v), null, false, () => take(v))),
    box
  );
};

const HOW_MUCH = { year: 'How much in a whole year?', once: 'How much?' };
// Money found: the list, its total next to the fee, and the taps that add a line or set the fee.
export function foundCard(again) {
  const p = store.get(),
    f = found(p);
  let kind = null;
  const add = h('div', { class: 'foundadd noprint' });
  const drawAdd = () => {
    add.replaceChildren(
      h(
        'div',
        { class: 'label' },
        kind ? HOW_MUCH[FOUND_KINDS.find(k => k[0] === kind)[2]] : 'Add money found: what was it?'
      ),
      kind
        ? amounts(FOUND_AMOUNTS, 'How much was found', v => {
            store.change(pp => (pp.found = [...(pp.found ?? []), foundBy(kind, v)]), 'Added to money found');
            again();
          })
        : h(
            'div',
            { class: 'chips wrap' },
            FOUND_KINDS.map(([id, name]) =>
              chip(name, null, false, () => {
                kind = id;
                drawAdd();
              })
            )
          )
    );
  };
  drawAdd();
  const drop = id => {
    store.change(pp => (pp.found = (pp.found ?? []).filter(r => r.id !== id)), 'Taken off money found');
    again();
  };
  return h(
    'section',
    { class: 'card found' },
    h('h2', {}, 'Money found'),
    f.rows.length ? h('div', { class: 'big' }, f.big) : null,
    h('p', {}, f.line),
    f.times ? h('p', { class: 'muted' }, `That is ${f.times} times what the coaching cost.`) : null,
    f.rows.length
      ? h(
          'ul',
          { class: 'list' },
          f.rows.map(r =>
            h(
              'li',
              { class: 'skill' },
              h('div', {}, h('strong', {}, r.what), h('small', { class: 'muted' }, r.day)),
              h('span', { class: 'amt' }, r.amount),
              btn('Remove', () => drop(r.id), 'ghost small noprint', { 'aria-label': `Remove: ${r.what}` })
            )
          )
        )
      : null,
    add,
    store.peeking()
      ? h(
          'details',
          { class: 'where noprint coachonly' },
          h('summary', {}, f.fee ? `The coaching cost ${money(f.fee)}: change` : 'Set what the coaching cost'),
          amounts(FEES, 'What the coaching cost', v => {
            store.change(pp => (pp.fee = v), 'The coaching cost is saved');
            again();
          })
        )
      : null
  );
}

const send = async (text, done) => {
  if (navigator.share) await navigator.share({ text }).catch(() => {});
  else {
    await navigator.clipboard?.writeText(text);
    toast(done);
  }
};

function finishScreen(root, go, data, now = new Date()) {
  const again = () => finishScreen(root, go, data, now),
    p = store.get(),
    f = finish(p, now),
    words = askWords();
  mount(
    root,
    rail(go),
    h(
      'main',
      { class: 'place finish' },
      h('h1', {}, 'Wrap-up'),
      h('p', { class: 'lead' }, f.lead),
      f.finished ? h('p', { class: 'muted' }, `The work was marked finished on ${f.finished}.`) : null,
      f.rows.length
        ? h(
            'section',
            { class: 'card' },
            h('h2', {}, `Then and now${f.months ? `: ${f.months} ${f.months === 1 ? 'month' : 'months'}` : ''}`),
            h(
              'table',
              { class: 'thennow' },
              h(
                'thead',
                {},
                h('tr', {}, h('th', {}, ''), h('th', {}, f.since), h('th', {}, 'Now'), h('th', {}, 'Change'))
              ),
              h(
                'tbody',
                {},
                f.rows.map(r =>
                  h(
                    'tr',
                    {},
                    h('th', { scope: 'row' }, r.label),
                    h('td', {}, r.then),
                    h('td', {}, r.now),
                    h('td', {}, r.moved)
                  )
                )
              )
            ),
            f.feel
              ? h(
                  'p',
                  {},
                  f.feel.moved
                    ? `How money feels: ${f.feel.from} then, ${f.feel.to} now.`
                    : `How money feels: ${f.feel.to}.`
                )
              : null
          )
        : null,
      foundCard(again),
      f.keep.length
        ? h(
            'section',
            { class: 'card' },
            h('h2', {}, 'Going right'),
            h(
              'ul',
              { class: 'list' },
              f.keep.map(k => h('li', {}, k))
            )
          )
        : null,
      h(
        'section',
        { class: 'card' },
        h('h2', {}, 'What comes next'),
        h(
          'ul',
          { class: 'list' },
          f.next.map(m =>
            h(
              'li',
              { class: 'skill' },
              h(
                'div',
                {},
                h('strong', {}, m.title),
                h('small', { class: 'muted' }, [m.when, m.worth].filter(Boolean).join(' \u00b7 '))
              )
            )
          )
        ),
        btn('Open the list of things to do', () => go('tasks'), 'ghost small noprint')
      ),
      f.missing.length
        ? h(
            'details',
            { class: 'card fold noprint' },
            h('summary', {}, `Still missing for a full wrap-up: ${f.missing.length}`),
            h(
              'ul',
              { class: 'list' },
              f.missing.map(x =>
                h(
                  'li',
                  { class: 'skill' },
                  h('div', {}, h('strong', {}, x.what), h('small', { class: 'muted' }, x.why)),
                  x.to ? btn('Open', () => go(x.to), 'ghost small', { 'aria-label': `Open: ${x.what}` }) : null
                )
              )
            )
          )
        : null,
      btn('Print or save as a PDF', () => window.print(), 'ghost wide noprint'),
      store.peeking()
        ? h(
            'section',
            { class: 'card noprint coachonly' },
            h('h2', {}, 'After the wrap-up, only you see this'),
            btn('Ask for a few words', () => send(words.story, 'Copied. Paste it into a text.'), 'primary wide'),
            btn('Ask for an introduction', () => send(words.refer, 'Copied. Paste it into a text.'), 'ghost wide'),
            f.finished
              ? btn(
                  'Open the work again',
                  () => {
                    store.change(pp => delete pp.finished, 'The work is open again');
                    again();
                  },
                  'ghost wide'
                )
              : btn(
                  'Mark the work finished',
                  () => {
                    store.change(pp => (pp.finished = localDay(now)), 'The work is marked finished');
                    again();
                  },
                  'ghost wide'
                )
          )
        : null
    )
  );
  placeBlanks(root, go, 'finish'); // the bar of blank lines stays over a redraw in place
}
export { finishScreen as finish };
