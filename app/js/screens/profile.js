// SPDX-License-Identifier: AGPL-3.0-only
// Profile: everything the person has told the app, on one page, each line with a Change button. The rows come from
// math/audit.js (profile); this file only draws them. The account (save, share, sign out) and Export are at the bottom.
import { h, btn, bar, rail, mount, status } from '../ui.js?v=58bc2e42';
import * as store from '../store.js?v=58bc2e42';
import { profile } from '../math/audit.js?v=58bc2e42';
import { accountCard, startOver } from './account.js?v=58bc2e42';

// Which groups are open stays while the person goes off to change a line and comes back.
const open = new Set();
const fold = (id, title, sum, kids) =>
  h(
    'details',
    {
      class: 'card fold pgroup',
      open: open.has(id) ? true : null,
      ontoggle: e => (e.target.open ? open.add(id) : open.delete(id)),
    },
    h('summary', {}, h('div', {}, h('strong', {}, title), h('small', { class: 'muted' }, sum))),
    kids
  );

export function profileScreen(root, data, go, now = new Date()) {
  const p = store.get(),
    pr = p.started ? profile(p, data, now) : null;
  // One line: what it is (with any helper text under it), the value, how sure, and Change. The columns line up.
  const row = r =>
    h(
      'li',
      { 'data-key': r.key },
      h(
        'div',
        { class: 'what', title: r.ask ?? null },
        h('span', {}, r.label),
        r.help ? h('small', {}, r.help) : null,
        // Someone else entered this one (a coach, or another person on the plan): it is a guess until a Yes.
        p.filled?.[r.key] === 'ask'
          ? h('small', { class: 'filled' }, 'Filled in for you. Is this right? ', yes(r.key))
          : null
      ),
      h('strong', { class: 'val' }, r.value),
      h('span', { class: 'sure' }, status(r.sure)),
      btn(r.open ? 'Answer' : 'Change', () => go(r.to), 'ghost small')
    );
  const yes = key =>
    btn(
      'Yes',
      () => {
        store.change(pp => {
          pp.filled[key] = 'yes';
          if (pp.st[key] === 'guess') pp.st[key] = 'close';
        }, 'Confirmed');
        profileScreen(root, data, go, now);
      },
      'ghost small'
    );
  const check = t =>
    h(
      'li',
      {},
      h('div', { class: 'what' }, h('span', {}, t.label), t.note ? h('small', {}, t.note) : null),
      btn(t.to === 'checkin' ? 'Check in' : 'Look', () => go(t.to), 'ghost small')
    );
  mount(
    root,
    p.revealed ? rail(go) : bar('Profile', () => go(p.started ? 'plan' : 'start')),
    h(
      'main',
      { class: 'plan profile' },
      p.revealed ? h('h1', {}, 'Profile') : null,
      pr
        ? [
            h('p', { class: 'muted' }, 'Everything you have told the app. Tap Change on any line to fix it.'),
            pr.check.n
              ? fold('check', pr.check.title, 'Guesses, old numbers and stand-ins', [
                  h('ul', { class: 'list checks' }, pr.check.todo.map(check)),
                ])
              : h('p', { class: 'muted small' }, 'Nothing to check right now.'),
            pr.groups.map(g =>
              fold(g.id, g.title, g.sum, [
                h('ul', { class: 'list prows' }, g.rows.map(row)),
                g.more ? btn(g.more[0], () => go(g.more[1]), 'ghost small') : null,
              ])
            ),
          ]
        : h('p', { class: 'muted' }, 'Nothing here yet. Your answers show up on this page as you give them.'),
      h('h2', {}, 'Your account'),
      accountCard(go),
      p.revealed
        ? h(
            'section',
            { class: 'card slim' },
            h(
              'div',
              {},
              h('strong', {}, 'Export'),
              h('small', { class: 'muted' }, 'A spreadsheet with live formulas, a CSV file, or paper')
            ),
            btn('Export', () => go('export'), 'ghost small')
          )
        : null,
      h(
        'p',
        { class: 'smalllinks' },
        h('a', { href: '../game/privacy.html' }, 'What is kept, and how to delete it'),
        p.started ? startOver(go) : null
      )
    )
  );
}
