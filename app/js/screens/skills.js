// SPDX-License-Identifier: AGPL-3.0-only
// Skills: the game's skill tree, shown for the step you are on. Loads the tree's one data file only when opened.
<<<<<<< HEAD
import { h, btn, tabs, mount, loadGlobal } from '../ui.js?v=2412c027';
import * as store from '../store.js?v=2412c027';
import { level, skillsFor } from '../math/levels.js?v=2412c027';
=======
import { h, btn, tabs, mount, loadGlobal } from '../ui.js?v=990e79a4';
import * as store from '../store.js?v=990e79a4';
import { level, skillsFor } from '../math/levels.js?v=990e79a4';
>>>>>>> f7ff00c14afdfc71f470b5e49598959a5a2ccea0

export const loadTree = () => loadGlobal('../game/data/skills.js', 'SKILLS');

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
    btn(
      'I did this',
      () => {
        store.change(p => {
          (p.skills ??= {})[s.id] = new Date().toISOString().slice(0, 10);
        }, `Skill: ${s.name}`);
        again();
      },
      'primary small'
    )
  );

// Learn: your level, the skills for the step you are on, then the whole tree with every group closed.
export async function skills(root, go) {
  mount(root, tabs('skills', go), h('main', {}, h('p', { class: 'muted' }, 'Loading...')));
  const S = await loadTree().catch(() => null),
    did = store.get().skills ?? {},
    L = level(store.get());
  if (!S)
    return mount(
      root,
      tabs('skills', go),
      h('main', {}, h('p', { class: 'muted' }, 'The skill tree needs a connection.'))
    );
  mount(
    root,
    tabs('skills', go),
    h(
      'main',
      { class: 'menu' },
      h(
        'div',
        { class: 'label' },
        `Level ${L.no} of ${L.of} \u00b7 ${L.skills} ${L.skills === 1 ? 'skill' : 'skills'} done`
      ),
      h('h1', {}, L.name),
      // First, the three skills that move the step you are on. Then the whole tree, each group closed.
      h(
        'section',
        { class: 'card' },
        h('h2', {}, 'Skills that move your step'),
        h(
          'ul',
          { class: 'list' },
          skillsFor(store.get(), S).map(s => row(s, () => go('skills')))
        )
      ),
      h('h2', { class: 'more' }, 'The whole skill tree'),
      Object.entries(S).map(([g, grp]) => {
        const n = grp.skills.filter((_, i) => did[`${g}:${i}`]).length;
        return h(
          'details',
          { class: 'card fold' },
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
                      h('small', { class: 'muted' }, `Done ${did[`${g}:${i}`]}`)
                    )
                  )
                : row({ id: `${g}:${i}`, name, how, proof }, () => go('skills'))
            )
          )
        );
      })
    )
  );
}
