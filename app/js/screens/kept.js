// SPDX-License-Identifier: AGPL-3.0-only
// What is kept and how to clear it, for a person with or without an account: the row at the foot of Profile, the
// card on Settings (with Start over), and the card on Share that says who can see the plan when nobody is signed in.
import { h, btn } from '../ui.js?v=7af22985';
import * as store from '../store.js?v=7af22985';
import * as auth from '../auth.js?v=7af22985';

const NAME = 'What is kept, and how to clear it';
// With no account, Settings is still where "what is kept" and Start over are: one row at the foot of Profile says so.
export const keptCard = go =>
  auth.A.user
    ? null
    : h(
        'section',
        { class: 'card slim' },
        h('div', {}, h('strong', {}, NAME), h('small', { class: 'muted' }, 'Your answers are in this browser only.')),
        btn('Open', () => go('settings'), 'ghost small', { 'aria-label': `Open: ${NAME}` })
      );

// On Share with no account: who can see the plan today (nobody), and what an account adds. People already on the
// plan are named, since they are added and removed here once signed in.
export function shareNote(go) {
  if (auth.A.user) return null;
  const names = (store.get().people ?? []).map(x => x.name).filter(Boolean),
    who = names.length ? ` On this plan now: ${names.join(', ')}. Sign in to change who is on it.` : '';
  return h(
    'section',
    { class: 'card' },
    h('p', {}, h('strong', {}, 'Nobody but you can see this plan.'), ' It lives in this browser, on this device.'),
    h(
      'p',
      { class: 'muted' },
      `Sharing needs a free account: add a partner or someone in your home, make a link, or let a coach see it.${who}`
    ),
    btn('Sign in or make an account', () => go('signin'), 'primary')
  );
}

// What the app keeps, said in the app, so nobody has to leave it to find out. The full page opens beside the plan.
export const keptPart = (go, user) =>
  h(
    'section',
    { class: 'card', id: 'kept' },
    h('h2', {}, 'What is kept'),
    h(
      'p',
      {},
      user
        ? 'Your plan is kept with your account, and a copy stays in this browser so it opens fast.'
        : 'Your answers are kept in this browser, on this device. With no account your numbers go nowhere.'
    ),
    h(
      'p',
      { class: 'muted' },
      'One thing is counted: each step reached, with a random id. No name, no answer, no number.'
    ),
    h(
      'p',
      {},
      h('a', { href: '../game/privacy.html', target: '_blank', rel: 'noopener' }, 'The full privacy page'),
      h('span', { class: 'muted small' }, ' opens in a new tab. Your plan stays open here.')
    ),
    user
      ? h('p', { class: 'muted' }, 'To delete your account and its saved plan, use Delete my account on that page.')
      : store.get().started
        ? [h('h2', {}, 'How to clear it'), startOver(go)]
        : null
  );

// Start over is rare. The first tap asks; the button that clears is not where the first one was (a double tap
// lands on "Keep my answers"), and a copy to keep is one tap away.
function startOver(go) {
  const box = h('div', { class: 'row' }),
    clear = () => (store.reset(), go('start')),
    ask = () => box.replaceChildren(btn('Start over', sure, 'ghost')),
    sure = () =>
      box.replaceChildren(
        h('span', { role: 'status' }, 'This clears every answer on this device.'),
        btn('Keep my answers', ask, 'primary small'),
        btn('Export a copy first', () => go('export'), 'ghost small'),
        btn('Clear every answer', clear, 'ghost small')
      );
  ask();
  return box;
}
