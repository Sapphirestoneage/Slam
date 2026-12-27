// SPDX-License-Identifier: AGPL-3.0-only
// One thing to do, on Today, Tasks and the Path: what to do, by when, how long it takes and what it is worth in
// dollars (math/worth.js), why, and the three answers to it. "I did this" also adds its dollars to the list of money
// found (math/found.js) when they come in or are saved.
import { h, btn } from '../ui.js?v=0d38b185';
import * as store from '../store.js?v=0d38b185';
import { terms } from '../terms.js?v=0d38b185';
import { sized } from '../math/todo.js?v=0d38b185';
import { numberFor } from '../math/moves.js?v=0d38b185';
import { worthOf } from '../math/worth.js?v=0d38b185';
import { foundFrom } from '../math/found.js?v=0d38b185';
import { calLink } from './outlook.js?v=0d38b185';

const SAID = { done: 'Done', na: 'Not for me', later: 'Not now, back in a month' };
// Under the title of a thing to do (or a paper to gather): how long it takes, and what it is worth in dollars when it has
// a figure. Tap it to see how the dollars were worked out: one that stands on a typical number says it is a guess.
export const sizeLine = (m, w = worthOf(store.get(), m)) => {
  const line = [m.sizeName, w?.line].filter(Boolean).join(' \u00b7 ');
  return w?.how
    ? h('details', { class: 'math size' }, h('summary', {}, `${line} \u25b8`), h('p', {}, w.how))
    : line
      ? h('div', { class: 'label size' }, line)
      : null;
};
export function moveCard(m, i, go) {
  const mark = how => {
    store.change(pp => {
      pp.done[m.id] = how;
      pp.log.push({ at: new Date().toISOString(), move: m.id, how });
      // A finished thing with dollars that come in or are saved goes on the list of money found (math/found.js).
      const got = how === 'done' && foundFrom(pp, m);
      if (got) pp.found = [...(pp.found ?? []).filter(r => r.id !== got.id), got];
    }, `${SAID[how]}: ${m.title}`);
    const k = how === 'done' && numberFor(store.get(), m.id);
    go(k ? `q/${k}?from=done&m=${m.id}` : 'plan');
  };
  return h(
    'li',
    { class: `move${i === 0 ? ' first' : ''}` },
    h(
      'div',
      { class: 'mhead' },
      h('strong', {}, m.title),
      h('small', { class: 'muted when' }, m.when ?? sized(m).when) // the Road hands in a bare move: the same words
    ),
    sizeLine(m),
    h('p', {}, terms(m.why)),
    m.id === 'payday'
      ? h(
          'div',
          { class: 'row' },
          btn('Update balances', () => go('checkin'), 'primary small'),
          btn('Log what I moved', () => go('statements'), 'ghost small')
        )
      : h(
          'div',
          { class: 'row' },
          btn(m.did ?? 'I did this', () => mark('done'), 'primary small'),
          calLink(m),
          btn('Not now', () => mark('later'), 'ghost small'),
          btn('Not for me', () => mark('na'), 'ghost small')
        )
  );
}
