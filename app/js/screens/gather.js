// SPDX-License-Identifier: AGPL-3.0-only
// What to gather (math/gather.js): the papers the plan still needs, each with what it is for, where to find it, and
// the screen that takes it in. A line ticks itself when the plan holds what the paper gives. "I have it" and "Not for
// me" are the person's own ticks. Copy the list sends it to someone as a message (a coach to a client before a call).
// Road 2 ("from your papers"): every account and debt has its own line, with what is still open on it, how it
// stands, what it is worth to the plan, and its own ways in. Those open Bring your documents with the line already
// picked, so nobody is asked "which card is this?". Nobody is asked for a bank login or a password.
import { h, btn, rail, mount, toast } from '../ui.js?v=a8530acc';
import * as store from '../store.js?v=a8530acc';
import { gatherRanked, gatherText, STATUS } from '../math/gather.js?v=a8530acc';
import { gatherWorth } from '../math/worth.js?v=a8530acc';
import { sizeLine } from './movecard.js?v=a8530acc';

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

// The ways in on a line. Each opens Bring your documents on that line.
const WAYS = [
    ['photo', 'Take a picture'],
    ['file', 'Pick a file (PDF or CSV)'],
    ['call', 'Read it to me'],
    ['taps', 'Tap it in'],
  ],
  PILL = { [STATUS.no]: '', [STATUS.check]: 'close', [STATUS.yes]: 'exact' };
const copyList = async () => {
  await navigator.clipboard?.writeText(gatherText(store.get()));
  toast('Copied. Paste it into a text or an email.');
};

// The same list on a client's file, for the coach: each open line by name, how it stands and what is needed.
export function gatherCard(go) {
  const open = gatherRanked(store.get()).items.filter(i => !i.done && !i.na);
  return h(
    'details',
    { class: 'card fold' },
    h('summary', {}, `What to gather: ${open.length} open`),
    h(
      'ul',
      { class: 'list' },
      open.map(i =>
        h(
          'li',
          {},
          h('span', {}, i.what),
          h(
            'small',
            {},
            [i.status, i.needs?.length ? `needed: ${i.needs.join(', ')}` : ''].filter(Boolean).join(' \u00b7 ')
          )
        )
      )
    ),
    h(
      'div',
      { class: 'row' },
      open.length ? btn('Copy the list', copyList, 'ghost small') : null,
      btn('Open the list', () => go('gather'), 'ghost small')
    )
  );
}

function gatherScreen(root, go) {
  const again = () => gatherScreen(root, go),
    g = gatherRanked(store.get()),
    // Each open paper with the dollars that ride on it (math/worth.js), beside what it can move.
    open = gatherWorth(store.get(), g.items).filter(i => !i.done && !i.na),
    done = g.items.filter(i => i.done),
    na = g.items.filter(i => i.na);
  const quietFrom = open.length - g.barely; // the open items from here down barely move the plan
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
      h(
        'p',
        { class: 'muted small' },
        'The most useful ones are first. The dollars are what changes in your plan if that number is 25% off. ' +
          'We never ask for a bank login or a password: you sign in yourself, then bring back a picture, a file or the number.'
      ),
      btn('Bring your documents: let a file fill the numbers in', () => go('docs'), 'ghost small'),
      open.length ? btn('Copy the list as a message', copyList, 'ghost small') : null,
      open.map((i, n) => [
        n === quietFrom && g.barely ? h('p', { class: 'label barely' }, 'Below here the plan barely moves.') : null,
        h(
          'section',
          { class: 'card need' },
          h('strong', {}, i.what, ' ', i.status ? h('span', { class: `pill ${PILL[i.status]}` }, i.status) : null),
          sizeLine({}, i.tag),
          h('p', {}, i.needs?.length ? `Still needed: ${i.needs.join(', ')}.` : i.why),
          h('p', { class: 'muted small' }, i.worth),
          h('details', { class: 'where' }, h('summary', {}, 'Where to find it'), h('p', { class: 'muted' }, i.find)),
          h(
            'div',
            { class: 'row' },
            i.doc
              ? WAYS.map(([how, label]) =>
                  btn(label, () => go(`docs?line=${i.line}&how=${how}`), 'ghost small', {
                    'aria-label': `${label}: ${i.what}`,
                  })
                )
              : btn(i.to === 'actual' ? 'Add the file' : 'Enter it', () => go(i.to), 'primary small', {
                  'aria-label': `Enter it: ${i.what}`,
                }),
            i.line
              ? null
              : btn('I have it', () => mark(i.id, 'have', again), 'ghost small', {
                  'aria-label': `I have it: ${i.what}`,
                }),
            btn('Not for me', () => mark(i.id, 'na', again), 'ghost small', { 'aria-label': `Not for me: ${i.what}` })
          )
        ),
      ]),
      open.length ? null : h('p', { class: 'muted' }, 'Nothing left to gather.'),
      quiet('In', done, 'Undo'),
      quiet('Not for me', na, 'Bring back')
    )
  );
}
export { gatherScreen as gather };
