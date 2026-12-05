// SPDX-License-Identifier: AGPL-3.0-only
// Skills: the game's skill tree, shown for the step you are on. Loads the tree's one data file only when opened.
import { h, btn, tabs, mount, loadGlobal } from '../ui.js?v=432b4369';
import * as store from '../store.js?v=432b4369';
import { level, skillsFor } from '../math/levels.js?v=432b4369';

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

// On the plan: your level and the next three skills.
export function levelCard(p, go) {
  const L = level(p),
    list = h('ul', { class: 'list' }, h('li', { class: 'muted' }, 'Loading skills...'));
  const draw = S => list.replaceChildren(...skillsFor(store.get(), S).map(s => row(s, () => go('plan'))));
  loadTree().then(draw, () =>
    list.replaceChildren(h('li', { class: 'muted' }, 'Skills need a connection. Try again in a bit.'))
  );
  return h(
    'section',
    { class: 'card lvl' },
    h('div', { class: 'label' }, `Level ${L.no} of ${L.of} · ${L.skills} ${L.skills === 1 ? 'skill' : 'skills'} done`),
    h('h2', {}, L.name),
    h('p', { class: 'muted small' }, 'Skills that move this step:'),
    list,
    btn('See the whole skill tree', () => go('skills'), 'ghost small')
  );
}

// The whole tree: every group, collapsed, with what is done.
export async function skills(root, go) {
  mount(root, tabs('skills', go), h('main', {}, h('p', { class: 'muted' }, 'Loading...')));
  const S = await loadTree().catch(() => null),
    did = store.get().skills ?? {};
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
      Object.entries(S).map(([g, grp]) => {
        const n = grp.skills.filter((_, i) => did[`${g}:${i}`]).length;
        return h(
          'details',
          { class: 'card' },
          h(
            'summary',
            {},
            h('strong', {}, grp.name),
            h('span', { class: 'muted small' }, ` ${n} of ${grp.skills.length} ▸`)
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
