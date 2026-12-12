// SPDX-License-Identifier: AGPL-3.0-only
// The menu, sign-in, and the coach's list of shared plans.
import { h, btn, bar, tabs, mount } from '../ui.js?v=cf705894';
import * as store from '../store.js?v=cf705894';
import * as auth from '../auth.js?v=cf705894';
import { withDevice } from '../math/actual.js?v=cf705894';
import { brief } from '../math/levels.js?v=cf705894';
import { focusAll } from '../math/focus.js?v=cf705894';

// Tools: everything that is not a daily screen, in three piles, with the account on top and the small print last.
const PILES = [
  [
    'Look closer',
    [
      ['statements', 'Statements', 'Net worth, cash flow, key dates'],
      ['ratios', 'All your ratios', 'Traditional and FIRE benchmarks'],
      ['joy', 'Joy per dollar', 'Where the money and the joy line up'],
    ],
  ],
  [
    'Test an idea',
    [
      ['later', 'After work stops', 'Social Security, health insurance, a test against history'],
      ['cards', 'Card vault', 'Is this card right for me?'],
      ['quiz', 'Quizzes', 'Money Letters and 13 more lenses'],
    ],
  ],
  [
    'Feed the plan, take it out',
    [
      ['actual', 'Bank and card files', 'Each one you add makes the plan know more'],
      ['checkin', 'Monthly check-in', 'New balances, one minute'],
      ['export', 'Export', 'A spreadsheet with live formulas, a CSV file, or paper'],
    ],
  ],
];
const COACH_MAIL = `mailto:stresslessaboutmoney@gmail.com?subject=${encodeURIComponent('Can we look at my SLAM plan together?')}`;

export function menu(root, go) {
  const signedIn = !!auth.A.user,
    p = store.get();
  const account = signedIn
    ? h(
        'details',
        { class: 'card fold' },
        h('summary', {}, `Signed in: ${auth.A.user.email}`),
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
        // The names of places from bank files are personal: off unless the person turns it on.
        h(
          'label',
          { class: 'check' },
          h('input', {
            type: 'checkbox',
            checked: p.sharePlaces ? true : null,
            onchange: e => {
              store.change(pp => {
                pp.sharePlaces = e.target.checked;
              });
              auth.saveMine(store.get());
            },
          }),
          ' Also save the names of places from my bank files (my coach can then see them)'
        ),
        btn(
          'Sign out',
          async () => {
            await auth.signOut();
            go('menu');
          },
          'ghost small'
        )
      )
    : h(
        'section',
        { class: 'card slim' },
        h(
          'div',
          {},
          h('strong', {}, 'Save your plan'),
          h('small', { class: 'muted' }, 'It lives in this browser. An account keeps it on every device.')
        ),
        btn('Save', () => go('signin'), 'primary small')
      );
  const pile = ([title, list]) =>
    h(
      'section',
      { class: 'pile' },
      h('div', { class: 'label' }, title),
      h(
        'div',
        { class: 'simlist' },
        list.map(([to, t, sub]) =>
          h('button', { type: 'button', class: 'chip', onclick: () => go(to) }, h('span', {}, t), h('small', {}, sub))
        )
      )
    );
  mount(
    root,
    p.revealed ? tabs('menu', go) : bar('Menu', () => go('plan')),
    h(
      'main',
      { class: 'menu' },
      p.revealed ? h('h1', {}, 'Tools') : null,
      account,
      auth.A.coach
        ? btn(
            auth.A.admin ? 'Everyone\u2019s plans, and where people stop' : 'My clients',
            () => go('coach'),
            'primary wide'
          )
        : null,
      p.revealed ? PILES.map(pile) : null,
      h(
        'section',
        { class: 'pile' },
        h('div', { class: 'label' }, 'With a person, or on paper'),
        h(
          'div',
          { class: 'row' },
          h('a', { class: 'btn ghost small', href: COACH_MAIL }, 'Talk it through with a coach'),
          p.revealed ? btn('Print or save as PDF', () => printPlan(go), 'ghost small noprint') : null
        )
      ),
      h(
        'p',
        { class: 'smalllinks' },
        h('a', { href: '../game/privacy.html' }, 'What is kept, and how to delete it'),
        h('a', { href: '../game/' }, 'The original SLAM the Game'),
        auth.A.admin ? h('a', { href: '../game/admin.html' }, 'Admin page') : null,
        startOver(go)
      )
    )
  );
}

// Paper wants the plan itself: open Today with its folds open, then the print window.
function printPlan(go) {
  go('plan');
  setTimeout(() => {
    document.querySelectorAll('main.today details:not(.math)').forEach(d => (d.open = true));
    window.print();
  }, 300);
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
      store.replace(withDevice(mine.data, store.get()));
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
// Start over is rare and cannot be taken back, so it is a small link that asks twice.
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
    'link'
  );
  return b;
}
