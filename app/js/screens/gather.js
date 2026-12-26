// SPDX-License-Identifier: AGPL-3.0-only
// What to gather (math/gather.js): the papers the plan still needs, each with what it is for, where to find it, and
// the screen that takes it in. A line ticks itself when the plan holds what the paper gives. "I have it" and "Not for
// me" are the person's own ticks. Copy the list sends it to someone as a message (a coach to a client before a call).
import { h, btn, rail, mount, toast } from '../ui.js?v=25d1b278';
import * as store from '../store.js?v=25d1b278';
import { gather, gatherText } from '../math/gather.js?v=25d1b278';
import { gatherWorth } from '../math/worth.js?v=25d1b278';

// Tick a line by hand, or take the tick back (how: 'have', 'na' or null).
const mark = (id, how, again) => {
  store.change(
    p => {
      p.gather ??= {};
      if (how) p.gather[id] = how;
      else delete p.gather[id];
    },
    how === 'have' ? 'I have it' : how === 'na' ? 'Not for me' : 'Back on the list'
  );
  again();
};

function gatherScreen(root, go) {
  const again = () => gatherScreen(root, go),
    g = gather(store.get()),
    // Open papers, the one the most dollars ride on first (math/worth.js).
    open = gatherWorth(store.get(), g.items).filter(i => !i.done && !i.na),
    done = g.items.filter(i => i.done),
    na = g.items.filter(i => i.na);
  const copy = async () => {
    await navigator.clipboard?.writeText(gatherText(store.get()));
    toast('Copied. Paste it into a text or an email.');
  };
  const quiet = (title, list, word) =>
    list.length
      ? h(
          'details',
          { class: 'card fold' },
          h('summary', {}, `${title}: ${list.length}`),
          h(
            'ul',
            { class: 'list' },
            list.map(i =>
              h(
                'li',
                { class: 'skill' },
                h('div', {}, h('strong', {}, i.what)),
                i.auto
                  ? null
                  : btn(word, () => mark(i.id, null, again), 'ghost small', { 'aria-label': `${word}: ${i.what}` })
              )
            )
          )
        )
      : null;
  mount(
    root,
    rail(go),
    h(
      'main',
      { class: 'place gather' },
      h('h1', {}, 'What to gather'),
      h('p', { class: 'lead' }, `${g.got} of ${g.of} in. Each one turns a guess into an exact number.`),
      btn('Bring your documents: let a file fill the numbers in', () => go('docs'), 'ghost small'),
      open.length ? btn('Copy the list as a message', copy, 'ghost small') : null,
      open.map(i =>
        h(
          'section',
          { class: 'card need' },
          h('strong', {}, i.what),
          i.worth ? h('div', { class: 'label worth' }, i.worth.line) : null,
          h('p', {}, i.why),
          h('details', { class: 'where' }, h('summary', {}, 'Where to find it'), h('p', { class: 'muted' }, i.find)),
          h(
            'div',
            { class: 'row' },
            btn(i.to === 'actual' ? 'Add the file' : 'Enter it', () => go(i.to), 'primary small'),
            btn('I have it', () => mark(i.id, 'have', again), 'ghost small', { 'aria-label': `I have it: ${i.what}` }),
            btn('Not for me', () => mark(i.id, 'na', again), 'ghost small', { 'aria-label': `Not for me: ${i.what}` })
          )
        )
      ),
      open.length ? null : h('p', { class: 'muted' }, 'Nothing left to gather.'),
      quiet('In', done, 'Undo'),
      quiet('Not for me', na, 'Bring back')
    )
  );
}
export { gatherScreen as gather };
