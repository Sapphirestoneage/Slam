// SPDX-License-Identifier: AGPL-3.0-only
// Skills: the game's skill tree, shown for the step you are on. Loads the tree's one data file only when opened.
import { localDay } from '../math/fmt.js?v=129fdc0f';
import { h, btn, rail, back, mount, loadGlobal, loading } from '../ui.js?v=129fdc0f';
import * as store from '../store.js?v=129fdc0f';
import { level, skillsFor } from '../math/levels.js?v=129fdc0f';
import { terms } from '../terms.js?v=129fdc0f';

export const loadTree = () => loadGlobal('../game/data/skills.js', 'SKILLS');

// What stays over a redraw: which groups are open, where the page was, and the skill just ticked (to take it back).
const open = new Set(),
  ALL = 'all'; // the fold around the whole tree
let keepY = null,
  last = null;
const mark = (s, on, again) => {
  store.change(
    p => {
      if (on) (p.skills ??= {})[s.id] = localDay();
      else delete p.skills?.[s.id];
    },
    `${on ? 'Marked done' : 'Not done after all'}: ${s.name}`,
    true // no toast: the line itself shows what happened, in place
  );
  last = on ? s : null;
  keepY = window.scrollY;
  again();
};
const day = iso => new Date(`${iso}T12:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

const row = (s, again) =>
  h(
    'li',
    { class: 'skill' },
    h(
      'div',
      {},
      h('strong', {}, s.name),
      h('p', { class: 'muted small' }, s.how),
      h('small', { class: 'muted' }, `Done when: ${s.proof}`)
    ),
    btn('I did this', () => mark(s, true, again), 'ghost small', { 'aria-label': `I did this: ${s.name}` })
  );

// Learn: your level, the skills for the step you are on, then the whole tree with every group closed.
export async function skills(root, go) {
  const again = () => skills(root, go);
  if (keepY == null) {
    last = null; // a fresh visit: nothing was just ticked
    mount(root, rail(go), h('main', {}, loading()));
  }
  const S = await loadTree().catch(() => null),
    did = store.get().skills ?? {},
    L = level(store.get());
  if (!S) return mount(root, rail(go), h('main', {}, h('p', { class: 'muted' }, 'The skill tree needs a connection.')));
  // Opened from a quiz's next step (#/skills?at=a group, or a skill of it): that group is open and in view.
  const at = new URLSearchParams(location.hash.split('?')[1] ?? '').get('at'),
    here = at && keepY == null ? Object.keys(S).find(g => at === g || at.startsWith(`${g}-`)) : null;
  if (here) open.add(ALL).add(here);
  mount(
    root,
    rail(go),
    h(
      'main',
      { class: 'menu' },
      btn('\u2190 Back', back, 'ghost small'),
      h('h1', {}, 'Learn'),
      h('p', { class: 'muted' }, 'Small things to do, each one a money skill. Tap "I did this" when one is done.'),
      h(
        'p',
        { class: 'muted small' },
        terms(`You are on step ${L.no} of ${L.of}: ${L.name}. ${L.skills} ${L.skills === 1 ? 'skill' : 'skills'} done.`)
      ),
      // First, the three skills that move the step you are on. Then the whole tree, each group closed.
      h(
        'section',
        { class: 'card' },
        h('h2', {}, 'Three that fit the step you are on'),
        last && did[last.id]
          ? h(
              'p',
              { class: 'tip', role: 'status' },
              `Marked done: ${last.name}. `,
              btn('Not done after all', () => mark(last, false, again), 'ghost small')
            )
          : null,
        h(
          'ul',
          { class: 'list' },
          skillsFor(store.get(), S).map(s => row(s, again))
        )
      ),
      // The whole tree waits behind one tap, so the page is the three that matter now.
      h(
        'details',
        {
          class: 'card fold',
          open: open.has(ALL) ? true : null,
          ontoggle: e => e.target === e.currentTarget && (e.target.open ? open.add(ALL) : open.delete(ALL)),
        },
        h('summary', {}, `All ${Object.values(S).reduce((n, g) => n + g.skills.length, 0)} skills, by topic`),
        Object.entries(S).map(([g, grp]) => {
          const n = grp.skills.filter((_, i) => did[`${g}:${i}`]).length;
          return h(
            'details',
            {
              class: 'card fold',
              id: `skills-${g}`,
              open: open.has(g) ? true : null,
              ontoggle: e => (e.target.open ? open.add(g) : open.delete(g)),
            },
            h(
              'summary',
              {},
              h('strong', {}, grp.name),
              h('span', { class: 'muted small' }, ` ${n} of ${grp.skills.length}`)
            ),
            h(
              'ul',
              { class: 'list' },
              grp.skills.map(([name, how, proof], i) =>
                did[`${g}:${i}`]
                  ? h(
                      'li',
                      { class: 'skill' },
                      h(
                        'div',
                        {},
                        h('strong', {}, `✓ ${name}`),
                        h('small', { class: 'muted' }, `Done ${day(did[`${g}:${i}`])}`)
                      ),
                      btn('Not done', () => mark({ id: `${g}:${i}`, name }, false, again), 'ghost small', {
                        'aria-label': `Not done: ${name}`,
                      })
                    )
                  : row({ id: `${g}:${i}`, name, how, proof }, again)
              )
            )
          );
        })
      )
    )
  );
  // After a tick the page stays where it was.
  if (keepY != null) window.scrollTo(0, keepY);
  else if (here) document.getElementById(`skills-${here}`)?.scrollIntoView({ block: 'start' });
  keepY = null;
}
