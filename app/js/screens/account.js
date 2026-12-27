// SPDX-License-Identifier: AGPL-3.0-only
// The account card at the bottom of Profile (save, share, sign out), sign-in, and the coach's list of shared plans.
import { h, btn, bar, back, rail, mount, toast, loading } from '../ui.js?v=50dfaa07';
import { stageOf, byQuiet } from '../math/stage.js?v=50dfaa07';
import * as store from '../store.js?v=50dfaa07';
import * as auth from '../auth.js?v=50dfaa07';
import { withDevice } from '../math/actual.js?v=50dfaa07';
import { brief } from '../math/levels.js?v=50dfaa07';
import { focusAll } from '../math/focus.js?v=50dfaa07';
import { fillBlanks } from '../math/together.js?v=50dfaa07';
import { coachParts, filledNote } from './together.js?v=50dfaa07';
import { steps } from '../flow.js?v=50dfaa07';
import { modeSwitch, buildNote } from '../live.js?v=50dfaa07';
import { keptPart } from './kept.js?v=50dfaa07';

// At the foot of Profile (and on Share). Signed in: one row that opens Settings. Not signed in: one line that offers
// to save the plan.
export function accountCard(go) {
  return auth.A.user
    ? h(
        'section',
        { class: 'card slim', id: 'tosettings' },
        h('div', {}, h('strong', {}, 'Settings'), h('small', { class: 'muted' }, `Signed in as ${auth.A.user.email}`)),
        btn('Open', () => go('settings'), 'ghost small', { 'aria-label': 'Open: Settings' })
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
}

// Settings (#/settings): who is signed in, the coach switch, Sign out. The menu, the foot of Profile and the join
// screen's line "You can change that in Settings." all open it. Less-used switches are folded under "More".
export function settings(root, go) {
  const p = store.get(),
    user = auth.A.user;
  const tick = (label, on, set) =>
    h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: on ? true : null, onchange: set }), label);
  const signedIn = () => [
    h(
      'section',
      { class: 'card form', id: 'settings' },
      h('p', { id: 'whoami' }, 'Signed in as ', h('strong', {}, user.email)),
      tick(' Eli can see this plan, and can fill things in with me (coach on)', p.share !== false, e => {
        store.change(pp => {
          pp.share = e.target.checked;
        });
        auth.saveMine(store.get(), e.target.checked);
      }),
      h('p', { class: 'muted small' }, 'Eli sees your numbers only while this is ticked.'),
      btn(
        'Sign out',
        async () => {
          await auth.signOut();
          go('profile');
        },
        'ghost wide'
      )
    ),
    h(
      'details',
      { class: 'card fold' },
      h('summary', {}, 'More'),
      // The names of places from bank files are personal: off unless the person turns it on.
      tick(' Also save the names of places from my bank files (my coach can then see them)', p.sharePlaces, e => {
        store.change(pp => {
          pp.sharePlaces = e.target.checked;
        });
        auth.saveMine(store.get());
      }),
      h('div', { class: 'row' }, clearOut(go))
    ),
  ];
  // Once the plan is shown, Settings keeps the same frame as the rest of Me (the rail on a wide screen).
  mount(
    root,
    p.revealed ? rail(go) : bar('Settings', back),
    h(
      'main',
      { class: 'menu' },
      p.revealed ? h('h1', {}, 'Settings') : null,
      user
        ? signedIn()
        : h(
            'section',
            { class: 'card form' },
            h('p', {}, 'You have no account on this device yet, so there is nothing to set.'),
            h('p', { class: 'muted' }, 'An account keeps your plan on every device and lets you share it.'),
            btn('Sign in or make an account', () => go('signin'), 'primary wide')
          ),
      keptPart(go, user)
    )
  );
}

// The app was opened from a sign-in link: carry on as after any sign-in, or say the link did not work.
export async function linkArrival(go) {
  if (auth.A.user && !auth.cameByLink().failed) return afterSignIn(true, go);
  toast('That sign-in link did not work. Tap Email me a link for a new one.');
}

// What follows any sign-in, by password or by a link from an email: the plan on the account meets the answers on
// this device. isNew: a new account, private until its owner turns coach on.
export async function afterSignIn(isNew, go) {
  store.setWho(auth.A.user.email.split('@')[0]);
  const mine = await auth.loadMine(),
    started = await auth.claimStarts();
  // A new account is private until its owner turns coach on. A file the coach started is coach-on from the start.
  if (isNew && !mine) store.change(pp => (pp.share = started.length > 0), null);
  if (mine?.data?.a && Object.keys(mine.data.a).length && !Object.keys(store.get().a).length)
    store.replace(withDevice(mine.data, store.get()));
  // What was filled in for them fills only the blanks; their own answers win.
  for (const f of started) store.replace(fillBlanks(store.get(), f));
  await auth.saveMine(store.get(), store.get().share !== false);
  if (started.length) toast('Your coach filled in some answers for you. Profile shows each one: is it right?');
  go(auth.pendingClaim() ? 'join' : 'plan'); // a file link waits: the join page finishes it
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
  // Nothing is sent until there is an email to send. "Failed to fetch" is the browser's word for no connection.
  const ready = needPw => {
    const lacks = !email.value.includes('@')
      ? 'Type your email first.'
      : needPw && !pw.value
        ? 'Type a password, or tap Email me a link.'
        : null;
    msg.textContent = lacks ?? 'One moment...';
    return !lacks;
  };
  const plain = err =>
    /failed to fetch|load failed/i.test(err)
      ? 'That did not reach the server. Check your connection and try again.'
      : err;
  const go1 = async () => {
    if (!ready(true)) return;
    const err = await auth.signIn(email.value.trim(), pw.value, isNew);
    if (err) {
      msg.textContent = plain(err);
      return;
    }
    await afterSignIn(isNew, go);
  };
  const link = async () => {
    if (!ready(false)) return;
    const err = await auth.sendLink(email.value.trim());
    msg.textContent = plain(
      err ?? `Check ${email.value.trim()} for a sign-in link. Open it on this device and you are in.`
    );
  };
  const tabs = h('div', { class: 'seg' });
  const drawTabs = () => {
    // Tells a password manager whether to offer a new strong password or the saved one.
    pw.autocomplete = isNew ? 'new-password' : 'current-password';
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
  };
  drawTabs();
  mount(
    root,
    bar('Your account', back),
    h(
      'main',
      { class: 'menu' },
      h(
        'section',
        { class: 'card form' },
        // What an account is for, before it is asked for: "Save" on Today lands here.
        h(
          'p',
          {},
          'An account keeps this plan: it opens on any device, and you can share it. Your answers come with you.'
        ),
        tabs,
        h('label', { class: 'label' }, 'Email'),
        email,
        h('label', { class: 'label' }, 'Password'),
        pw,
        btn('Continue', go1, 'primary wide'),
        h('p', { class: 'muted', style: 'margin: 12px 0 6px' }, 'No password, or made your account on the website?'),
        Object.assign(btn('Email me a link', link, 'ghost wide'), { id: 'emaillink' }),
        msg,
        // The same account works on the website and here; each keeps its own sign-in on the device (SLAM-INVITE-6).
        h(
          'p',
          { class: 'muted', id: 'appsignin' },
          "Use your password, or get a sign-in link by email. The app keeps its own sign-in, separate from the website's."
        )
      )
    )
  );
}

export async function coach(root, go, data, open) {
  // Opened by its address with nobody signed in: one line, and the way to sign in.
  if (!auth.A.user)
    return mount(
      root,
      bar('My clients', back),
      h(
        'main',
        { class: 'menu' },
        h(
          'section',
          { class: 'card slim', id: 'signfirst' },
          h('p', {}, 'Sign in to see your clients.'),
          btn('Sign in', () => go('signin'), 'primary small')
        )
      )
    );
  mount(
    root,
    bar('My clients', () => go('profile')),
    h('main', {}, loading())
  );
  const names = Object.fromEntries(data.questions.map(q => [q.id, q.short])),
    [shared, stops, extra, built] = await Promise.all([
      auth.shared(),
      auth.funnel(),
      coachParts(open, names, steps(store.get(), data).length),
      buildNote(),
    ]);
  // Each client with their stage (math/stage.js); the ones quiet the longest come first.
  const staged = r => {
    try {
      return stageOf(r.data ?? {}, data, new Date(), { updated: r.updated_at });
    } catch {
      return { n: 1, of: 7, id: 'invited', name: 'Invited', open: null, quiet: null, quietLine: null };
    }
  };
  const rows = byQuiet(shared.map(r => ({ ...r, stage: staged(r) })));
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
    bar('My clients', () => go('profile'), modeSwitch()),
    h(
      'main',
      { class: 'menu' },
      built,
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
                  h('small', {}, `Stage ${r.stage.n} of ${r.stage.of}: ${r.stage.name}`),
                  r.stage.open ? h('small', {}, r.stage.open.line) : null,
                  h('small', {}, line(r.data)),
                  h('small', { class: 'muted' }, r.stage.quietLine ?? ''),
                  filledNote(r.data ?? {})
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
      extra,
      stops.length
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
              stops.map(([s, n]) =>
                h('li', {}, h('span', {}, s.replace('q:', 'Question: ')), h('strong', {}, String(n)))
              )
            )
          )
        : null
    )
  );
}

// Two taps, no pop-up: the first asks, the second clears.
// Sign out and clear this device: for a shared or borrowed phone. Two taps. The plan saved in the account stays.
function clearOut(go) {
  const b = btn(
    'Sign out and clear this device',
    async () => {
      if (!b.dataset.sure) {
        b.dataset.sure = '1';
        b.textContent = 'Tap again: your answers leave this device. Your account keeps its saved plan.';
        return;
      }
      await auth.signOut(true);
      store.clearDevice();
      go('start');
    },
    'ghost small'
  );
  return b;
}

// Client mode hides the list of clients and the editor: this page says so, with the way out.
export function clientModeOn(root, go, off) {
  mount(
    root,
    h(
      'main',
      { class: 'start' },
      h('h1', {}, 'Client mode is on'),
      h('p', { class: 'muted' }, 'Your client list is hidden while it is on.'),
      btn('Turn off client mode', off),
      btn('Back to the plan', () => go('plan'), 'ghost')
    )
  );
}
