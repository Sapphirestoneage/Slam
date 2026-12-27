// SPDX-License-Identifier: AGPL-3.0-only
// Skills: the game's skill tree, shown for the step you are on. Loads the tree's one data file only when opened.
import { localDay } from '../math/fmt.js?v=fdb502f6';
import { h, btn, rail, back, mount, math, loadGlobal, loading } from '../ui.js?v=fdb502f6';
import * as store from '../store.js?v=fdb502f6';
import { level, skillsFor } from '../math/levels.js?v=fdb502f6';
import { terms } from '../terms.js?v=fdb502f6';
import { readings } from '../math/advice.js?v=fdb502f6';

export const loadTree = () => loadGlobal('../game/data/skills.js', 'SKILLS');
// The advice translator: the famous rules of the game's list, each read for this plan (math/advice.js). The game's
// file is a classic script, so its names are globals once it is in. Fetched when the fold is first opened.
/* global FW_UNLEARN, FW_ORDER, FW_STEP_HEAD, fwTranslate */
let adviceOpen = false; // kept, so the way back from the one answer a rule needs lands on the open list
function adviceFold(p, go) {
  const body = h('div', {});
  const fill = async () => {
    const get = f => fetch(f).then(r => r.json()),
      [who, hist] = await Promise.all([
        get('data/advice.json'),
        get('data/history.json'),
        loadGlobal('../game/core/frameworks.js', 'FW_ORDER'),
      ]),
      fw = { order: FW_ORDER, heads: FW_STEP_HEAD, translate: fwTranslate },
      t = readings(p, FW_UNLEARN, who.rules, fw, new Date(), hist);
    const rule = r =>
      h(
        'li',
        { class: 'vs' },
        h('strong', {}, `\u201c${r.advice}\u201d`),
        h('small', {}, r.from ? `Often heard from ${r.from}. ` : '', r.who),
        h('p', { class: 'small' }, r.why),
        r.to ? btn(`Answer: ${r.ask}`, () => go(r.to), 'ghost small') : null
      );
    const group = ([kind, name]) => {
      const mine = t.rows.filter(r => r.kind === kind);
      return mine.length
        ? [h('div', { class: 'label' }, `${name} (${mine.length})`), h('ul', { class: 'list' }, mine.map(rule))]
        : [];
    };
    body.replaceChildren(
      h('p', {}, t.wait ?? `Where this plan is: ${t.head}.`),
      ...Object.entries(who.readings).flatMap(group),
      math(t.how)
    );
  };
  const toggled = e => {
    if (e.target !== e.currentTarget) return;
    adviceOpen = e.target.open;
    if (adviceOpen && !body.firstChild) fill();
  };
  return h(
    'details',
    { class: 'card fold', open: adviceOpen || null, ontoggle: toggled },
    h('summary', {}, 'Famous money rules, read for your plan'),
    h('p', { class: 'muted small' }, 'Most money advice fits one stage of life and not another.'),
    body
  );
}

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
      adviceFold(store.get(), go),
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
