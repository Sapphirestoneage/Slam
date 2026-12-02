// SPDX-License-Identifier: AGPL-3.0-only
// The menu, sign-in, and the coach's list of shared plans.
import { h, btn, bar, mount } from '../ui.js?v=6998e568';
import * as store from '../store.js?v=6998e568';
import * as auth from '../auth.js?v=6998e568';

export function menu(root, go) {
  const signedIn = !!auth.A.user, p = store.get();
  mount(root, bar('Menu', () => go('plan')),
    h('main', { class: 'menu' },
      signedIn
        ? h('section', { class: 'card' }, h('div', { class: 'label' }, 'Signed in'), h('p', {}, auth.A.user.email),
            h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: p.share !== false ? true : null, onchange: e => { store.change(pp => { pp.share = e.target.checked; }); auth.saveMine(store.get(), e.target.checked); } }), ' Share my plan with my coach'),
            h('div', { class: 'row' }, btn('Sign out', async () => { await auth.signOut(); go('menu'); }, 'ghost')))
        : h('section', { class: 'card' }, h('h2', {}, 'Save your plan'), h('p', { class: 'muted' }, 'Right now it lives in this browser. An account keeps it on every device and lets your coach see it.'), btn('Make a free account or sign in', () => go('signin'), 'primary wide')),
      auth.A.coach ? btn('My clients', () => go('coach'), 'primary wide') : null,
      startOver(go)));
}

export function signin(root, go) {
  let isNew = true;
  const email = h('input', { type: 'email', autocomplete: 'email', placeholder: 'you@email.com', 'aria-label': 'Email' });
  const pw = h('input', { type: 'password', autocomplete: 'current-password', placeholder: 'At least 8 characters', 'aria-label': 'Password' });
  const msg = h('p', { class: 'msg', role: 'status' });
  const go1 = async () => {
    msg.textContent = 'One moment...';
    const err = await auth.signIn(email.value.trim(), pw.value, isNew);
    if (err) { msg.textContent = err; return; }
    const mine = await auth.loadMine();
    if (mine?.data?.a && Object.keys(mine.data.a).length && !Object.keys(store.get().a).length) store.replace(mine.data);
    else await auth.saveMine(store.get(), store.get().share !== false);
    go('plan');
  };
  const tabs = h('div', { class: 'seg' });
  const drawTabs = () => tabs.replaceChildren(
    h('button', { type: 'button', class: isNew ? 'on' : '', onclick: () => { isNew = true; drawTabs(); } }, 'New here'),
    h('button', { type: 'button', class: isNew ? '' : 'on', onclick: () => { isNew = false; drawTabs(); } }, 'I have an account'));
  drawTabs();
  mount(root, bar('Your account', () => go('menu')),
    h('main', { class: 'menu' }, h('section', { class: 'card form' }, tabs,
      h('label', { class: 'label' }, 'Email'), email, h('label', { class: 'label' }, 'Password'), pw,
      btn('Continue', go1, 'primary wide'), msg)));
}

export async function coach(root, go, open) {
  mount(root, bar('My clients', () => go('menu')), h('main', {}, h('p', { class: 'muted' }, 'Loading...')));
  const rows = await auth.shared();
  mount(root, bar('My clients', () => go('menu')),
    h('main', { class: 'menu' }, rows.length ? h('ul', { class: 'list card' }, rows.map(r => h('li', {},
      h('div', {}, h('strong', {}, r.data?.email || 'A player'), h('small', {}, `Updated ${new Date(r.updated_at).toLocaleDateString()}`)),
      btn('Open', () => open(r), 'ghost small')))) : h('p', { class: 'muted' }, 'No one has shared a plan with you yet.')));
}

// Two taps, no pop-up: the first asks, the second clears.
function startOver(go) {
  const b = btn('Start over', () => {
    if (b.dataset.sure) { store.reset(); go('start'); return; }
    b.dataset.sure = '1'; b.textContent = 'Tap again to clear every answer on this device';
  }, 'ghost wide');
  return b;
}
