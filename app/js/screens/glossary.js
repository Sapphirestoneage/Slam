// SPDX-License-Identifier: AGPL-3.0-only
// The glossary page: every money term of the app in one list, A to Z, each closed until tapped. Reached from the Menu
// and from "All terms" on any term's sheet (which opens the page at that term).
import { h, mount, bar, back } from '../ui.js?v=f5213a1e';
import { glossary } from '../terms.js?v=f5213a1e';

export function glossaryScreen(root, go, at = null) {
  const list = [...glossary()].sort((a, b) => a.term.localeCompare(b.term));
  mount(
    root,
    bar('Glossary', back),
    h(
      'main',
      { class: 'glossary' },
      h('h1', {}, 'Money words, in plain words'),
      h(
        'p',
        { class: 'muted' },
        `${list.length} terms. Tap one to open it. In the app, an underlined word opens its meaning.`
      ),
      list.map(t =>
        h(
          'details',
          { class: 'fold', id: `term-${t.id}`, open: t.id === at ? true : null },
          h('summary', {}, t.term),
          h('p', {}, t.say),
          t.also?.length ? h('p', { class: 'muted small' }, `Also called: ${t.also.join(', ')}`) : null
        )
      )
    )
  );
  if (at) document.getElementById(`term-${at}`)?.scrollIntoView({ block: 'center' });
}
