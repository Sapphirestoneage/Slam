// SPDX-License-Identifier: AGPL-3.0-only
// The menu, sign-in, and the coach's list of shared plans.
import { h, btn, bar, tabs, mount, download } from '../ui.js?v=432b4369';
import { sheet } from '../math/coach.js?v=432b4369';
import * as store from '../store.js?v=432b4369';
import * as auth from '../auth.js?v=432b4369';
import { brief } from '../math/levels.js?v=432b4369';
import { focusAll } from '../math/focus.js?v=432b4369';

export function menu(root, go, data) {
  const signedIn = !!auth.A.user,
    p = store.get();
  mount(
    root,
    p.revealed ? tabs('menu', go) : bar('Menu', () => go('plan')),
    h(
      'main',
      { class: 'menu' },
      signedIn
        ? h(
            'section',
            { class: 'card' },
            h('div', { class: 'label' }, 'Signed in'),
            h('p', {}, auth.A.user.email),
            h(
              'label',
              { class: 'check' },
              h('input', {
                type: 'checkbox',
                checked: p.share !== false ? true : null,
                onchange: e => {
                  store.change(pp => {
                    pp.share = e.target.checked;
                  });
                  auth.saveMine(store.get(), e.target.checked);
                },
              }),
              ' Share my plan with my coach'
            ),
            h(
              'div',
              { class: 'row' },
              btn(
                'Sign out',
                async () => {
                  await auth.signOut();
                  go('menu');
                },
                'ghost'
              )
            )
          )
        : h(
            'section',
            { class: 'card' },
            h('h2', {}, 'Save your plan'),
            h(
              'p',
              { class: 'muted' },
              'Right now it lives in this browser. An account keeps it on every device and lets your coach see it.'
            ),
            btn('Make a free account or sign in', () => go('signin'), 'primary wide')
          ),
      auth.A.coach
        ? btn(
            auth.A.admin ? 'Everyone\u2019s plans, and where people stop' : 'My clients',
            () => go('coach'),
            'primary wide'
          )
        : null,
      p.revealed
        ? h(
            'div',
            { class: 'simlist' },
            [
              ['statements', 'Statements', 'Net worth, cash flow, key dates'],
              ['ratios', 'All your ratios', 'Traditional and FIRE benchmarks'],
              ['later', 'After work stops', 'Social Security, health insurance, and a test against history'],
              ['actual', 'Teach your plan with real months', 'Each bank or card file you add makes it know more'],
              ['quiz', 'Quizzes', 'Money Letters and 13 more lenses'],
              ['cards', 'Card vault', 'Is this card right for me?'],
            ].map(([to, t, sub]) =>
              h(
                'button',
                { type: 'button', class: 'chip', onclick: () => go(to) },
                h('span', {}, t),
                h('small', {}, sub)
              )
            )
          )
        : null,
      auth.A.admin
        ? h('a', { class: 'btn ghost wide', href: '../game/admin.html' }, 'Admin page: coaches, card library, reports')
        : null,
      p.revealed
        ? btn('Download my plan as a sheet', () => download('slam-plan.csv', sheet(p, data)), 'ghost wide')
        : null,
      h('a', { class: 'btn ghost wide', href: '../game/' }, 'The original SLAM the Game'),
      h('a', { class: 'btn link', href: '../game/privacy.html' }, 'What is kept, and how to delete it'),
      startOver(go)
    )
  );
}

export function signin(root, go) {
  let isNew = true;
  const email = h('input', {
    type: 'email',
    autocomplete: 'email',
    placeholder: 'you@email.com',
    'aria-label': 'Email',
  });
  const pw = h('input', {
    type: 'password',
    autocomplete: 'current-password',
    placeholder: 'At least 8 characters',
    'aria-label': 'Password',
  });
  const msg = h('p', { class: 'msg', role: 'status' });
  const go1 = async () => {
    msg.textContent = 'One moment...';
    const err = await auth.signIn(email.value.trim(), pw.value, isNew);
    if (err) {
      msg.textContent = err;
      return;
    }
    const mine = await auth.loadMine();
    if (mine?.data?.a && Object.keys(mine.data.a).length && !Object.keys(store.get().a).length)
      store.replace(mine.data);
    else await auth.saveMine(store.get(), store.get().share !== false);
    go('plan');
  };
  const tabs = h('div', { class: 'seg' });
  const drawTabs = () =>
    tabs.replaceChildren(
      h(
        'button',
        {
          type: 'button',
          class: isNew ? 'on' : '',
          onclick: () => {
            isNew = true;
            drawTabs();
          },
        },
        'New here'
      ),
      h(
        'button',
        {
          type: 'button',
          class: isNew ? '' : 'on',
          onclick: () => {
            isNew = false;
            drawTabs();
          },
        },
        'I have an account'
      )
    );
  drawTabs();
  mount(
    root,
    bar('Your account', () => go('menu')),
    h(
      'main',
      { class: 'menu' },
      h(
        'section',
        { class: 'card form' },
        tabs,
        h('label', { class: 'label' }, 'Email'),
        email,
        h('label', { class: 'label' }, 'Password'),
        pw,
        btn('Continue', go1, 'primary wide'),
        msg
      )
    )
  );
}

export async function coach(root, go, open) {
  mount(
    root,
    bar('My clients', () => go('menu')),
    h('main', {}, h('p', { class: 'muted' }, 'Loading...'))
  );
  const [rows, steps] = await Promise.all([auth.shared(), auth.funnel()]);
  const line = d => {
    try {
      const b = brief(d),
        f = focusAll(d)[0];
      return [b.level, b.feel && `Feels: ${b.feel}`, f && `Came for: ${f.came}`].filter(Boolean).join(' \u00b7 ');
    } catch {
      return '';
    }
  };
  mount(
    root,
    bar('My clients', () => go('menu')),
    h(
      'main',
      { class: 'menu' },
      rows.length
        ? h(
            'ul',
            { class: 'list card' },
            rows.map(r =>
              h(
                'li',
                {},
                h(
                  'div',
                  {},
                  h('strong', {}, r.data?.email || 'A player'),
                  h('small', {}, line(r.data)),
                  h('small', { class: 'muted' }, `Updated ${new Date(r.updated_at).toLocaleDateString()}`)
                ),
                h(
                  'div',
                  { class: 'row' },
                  btn('Session', () => open(r, 'session'), 'primary small'),
                  btn('Plan', () => open(r), 'ghost small')
                )
              )
            )
          )
        : h('p', { class: 'muted' }, 'No one has shared a plan with you yet.'),
      steps.length
        ? h(
            'details',
            { class: 'card' },
            h(
              'summary',
              {},
              h('strong', {}, 'Where people stop \u25b8'),
              h('span', { class: 'muted small' }, ' Browsers that reached each step')
            ),
            h(
              'ul',
              { class: 'list stmt' },
              steps.map(([s, n]) =>
                h('li', {}, h('span', {}, s.replace('q:', 'Question: ')), h('strong', {}, String(n)))
              )
            )
          )
        : null
    )
  );
}

// Two taps, no pop-up: the first asks, the second clears.
function startOver(go) {
  const b = btn(
    'Start over',
    () => {
      if (b.dataset.sure) {
        store.reset();
        go('start');
        return;
      }
      b.dataset.sure = '1';
      b.textContent = 'Tap again to clear every answer on this device';
    },
    'ghost wide'
  );
  return b;
}
