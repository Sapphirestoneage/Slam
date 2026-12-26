// SPDX-License-Identifier: AGPL-3.0-only
// The glossary page: every money term of the app in one list, A to Z, each closed until tapped. Reached from the Menu
// and from "All terms" on any term's sheet (which opens the page at that term).
import { h, mount, bar, back, rail } from '../ui.js?v=42c225c0';
import * as store from '../store.js?v=42c225c0';
import { glossary } from '../terms.js?v=42c225c0';
import { coachView } from './road.js?v=42c225c0';

export function glossaryScreen(root, go, at = null) {
  const list = [...glossary()].sort((a, b) => a.term.localeCompare(b.term)),
    // A word that is another name for a term ("emergency fund") has its own line, so it is found under its own letter.
    names = list
      .flatMap(t => [{ ...t, name: t.term }, ...(t.also ?? []).map(w => ({ ...t, name: w, see: t.term }))])
      .sort((a, b) => a.name.localeCompare(b.name)),
    title = w => w[0].toUpperCase() + w.slice(1);
  mount(
    root,
    // Once the plan is shown, the glossary keeps the same frame as the rest of Me (the rail on a wide screen).
    store.get().revealed ? rail(go) : bar('Glossary', back),
    h(
      'main',
      { class: 'glossary' },
      h('h1', {}, 'Money words, in plain words'),
      h(
        'p',
        { class: 'muted' },
        `${list.length} terms. Tap one to open it. In the app, an underlined word opens its meaning.`
      ),
      names.map(t =>
        h(
          'details',
          {
            class: 'fold',
            id: t.see ? null : `term-${t.id}`,
            open: t.id === at && !t.see ? true : null,
          },
          h(
            'summary',
            {},
            t.see ? `${title(t.name)}: see ${t.term}` : t.coach && coachView() ? `${t.term} · ${t.coach}` : t.term
          ),
          h('p', {}, t.say),
          t.also?.length && !t.see ? h('p', { class: 'muted small' }, `Also called: ${t.also.join(', ')}`) : null
        )
      )
    )
  );
  if (at) document.getElementById(`term-${at}`)?.scrollIntoView({ block: 'center' });
}
