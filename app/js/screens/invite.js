// SPDX-License-Identifier: AGPL-3.0-only
// File links. The admin's side: "Add a person" (a name is enough), the card with their link (copy it, text it,
// show it as a QR code) and the list of people with where each link stands. The person's side: the join page the
// link opens. The words and the token come from math/invite.js; the database calls are in auth.js.
import { h, btn, mount, toast } from '../ui.js?v=afc8da44';
import * as store from '../store.js?v=afc8da44';
import * as auth from '../auth.js?v=afc8da44';
import { joinLink, inviteText, smsHref, inviteStatus, newestByFile, splitJoined } from '../math/invite.js?v=afc8da44';
import { qr } from '../math/qr.js?v=afc8da44';
import { fillBlanks } from '../math/together.js?v=afc8da44';
import { withDevice } from '../math/actual.js?v=afc8da44';

const SVG = 'http://www.w3.org/2000/svg';
// The link as a QR code: one square of the picture for each square of the grid, with a quiet edge around it.
function qrPicture(link) {
  const grid = qr(link);
  if (!grid) return h('p', { class: 'muted small' }, 'This link is too long for a QR code. Copy it or text it.');
  const svg = document.createElementNS(SVG, 'svg'),
    path = document.createElementNS(SVG, 'path');
  svg.setAttribute('viewBox', `-4 -4 ${grid.length + 8} ${grid.length + 8}`);
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', 'QR code of the link');
  svg.setAttribute('class', 'qr');
  path.setAttribute('d', grid.flatMap((row, y) => row.map((dark, x) => (dark ? `M${x} ${y}h1v1h-1z` : ''))).join(''));
  svg.append(path);
  return svg;
}

// The card that shows once, right after a link is made: the only time the link itself can be seen.
function linkCard(name, token) {
  const link = joinLink(location.href, token),
    text = inviteText(name, link),
    spot = h('div', { class: 'qrspot' });
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      toast('Link copied.');
    } catch {
      toast('Could not copy. Press and hold the link below to copy it.');
    }
  };
  return h(
    'div',
    { class: 'invite', role: 'status' },
    h('strong', {}, `${name}'s link is ready`),
    h(
      'div',
      { class: 'invite3' },
      btn('Copy link', copy, 'primary'),
      h('a', { class: 'btn primary', href: smsHref(text) }, 'Text it'),
      btn('Show QR', () => spot.replaceChildren(spot.firstChild ? '' : qrPicture(link)), 'primary')
    ),
    spot,
    h('p', { class: 'linkout small' }, link),
    h('p', { class: 'muted small' }, 'It works once, for 14 days. It shows only now: make a new link if you lose it.')
  );
}

// The coach page's first card. open(row, to): main.js opens a file to fill in; open(null) draws the page again.
export async function peopleCard(open) {
  const [files, links] = await Promise.all([auth.starts(), auth.invites()]);
  const newest = newestByFile(links),
    split = splitJoined(files),
    made = h('div', {}),
    name = h('input', { type: 'text', maxlength: 80, autocomplete: 'off', id: 'addname' }),
    msg = h('p', { class: 'msg', role: 'status' });
  const fill = f => open({ data: { ...f.data, email: f.name ?? f.email }, start: f.id }, 'plan');
  const none = h('p', { class: 'muted small' }, 'Nobody yet. Add a person and text them their link.');
  const show = (f, token) => (
    none.remove(),
    made.replaceChildren(
      linkCard(f.name, token),
      btn('Open the file and fill it in', () => fill(f), 'ghost small')
    )
  );
  const add = async () => {
    if (!name.value.trim()) return (msg.textContent = 'Type their name first.');
    msg.textContent = 'One moment...';
    const f = await auth.addFile(name.value),
      token = f && (await auth.newInvite(f.id, f.name));
    if (!token) return (msg.textContent = 'That did not save. Try again.');
    form.open = false;
    name.value = msg.textContent = '';
    show(f, token);
  };
  const again = async f => {
    const token = await auth.newInvite(f.id, f.name);
    if (!token) return toast('That did not save. Try again.');
    show(f, token);
    made.scrollIntoView({ block: 'nearest' });
  };
  const cancel = async f => {
    const err = await auth.cancelInvites(f.id);
    toast(err ? `That did not save: ${err}` : 'Link cancelled.');
    open(null);
  };
  const remove = async f => {
    const err = await auth.dropStart(f.id);
    toast(err ? `That did not save: ${err}` : 'Removed.');
    open(null);
  };
  const form = h(
    'details',
    { class: 'addp' },
    h('summary', { class: 'btn primary wide' }, 'Add a person'),
    h(
      'div',
      { class: 'form' },
      h('label', { class: 'label', for: 'addname' }, 'Their name'),
      h('div', { class: 'row' }, name, btn('Save', add, 'primary')),
      h('p', { class: 'muted small' }, 'A first name is enough. You get a link to text them.'),
      msg
    )
  );
  const row = f => {
    // A file made by email, before file links, is claimed when that email signs up.
    const st = f.name ? inviteStatus(newest[f.id]) : null,
      label = st?.label ?? (f.claimed_at ? 'Joined' : 'Waiting for them to sign up');
    return h(
      'li',
      { class: 'person' },
      h('div', {}, h('strong', {}, f.name ?? f.email), ' ', h('span', { class: 'pill' }, label)),
      f.claimed_at
        ? null
        : h(
            'div',
            { class: 'row' },
            btn('Fill in', () => fill(f), 'ghost small'),
            f.name ? btn('New link', () => again(f), 'ghost small') : null,
            st?.live ? btn('Cancel link', () => cancel(f), 'ghost small') : null,
            btn('Remove', () => remove(f), 'ghost small')
          )
    );
  };
  return h(
    'section',
    { class: 'card' },
    h('h2', {}, 'People'),
    auth.A.admin ? form : null,
    made,
    files.length ? h('ul', { class: 'list' }, split.current.map(row)) : none,
    split.joined.length
      ? h(
          'details',
          { class: 'fold joined' },
          h('summary', {}, `Joined: ${split.joined.length}`),
          h('ul', { class: 'list' }, split.joined.map(row))
        )
      : null
  );
}

// ---- The join page: what the link opens. token: from the link, or the one kept from before. ----
export async function join(root, go, fromLink) {
  const page = (...kids) => mount(root, h('main', { class: 'start join' }, ...kids));
  page(h('p', { class: 'muted' }, 'One moment...'));
  await auth.start();
  const token = fromLink || auth.pendingClaim();
  const gone = async () => {
    await auth.clearClaim();
    page(
      h('h1', {}, "This link doesn't work anymore."),
      h('p', {}, 'Text Eli for a new one.'),
      btn(store.get().started ? 'Go to my plan' : 'Start a plan of my own', () =>
        go(store.get().started ? 'plan' : 'start')
      ),
      auth.A.user ? null : btn('I have a login', () => go('signin'), 'ghost')
    );
  };
  if (!token) return gone();
  auth.keepClaim(token);
  const seen = await auth.peekInvite(token);
  if (!seen)
    return page(
      h('h1', {}, 'We could not reach your plan.'),
      h('p', {}, 'Check your connection, then try again.'),
      btn('Try again', () => join(root, go, token))
    );
  // A link that was used may have been used by this very person (a claim cut off half way): the database knows.
  if (seen.status !== 'ok' && !(seen.status === 'used' && auth.A.user)) return gone();
  const name = seen.display_name;

  // Signed in: take the file. What Eli filled in fills only the blanks; the person's own answers win.
  // see: may Eli see the plan (coach on). A file Eli made for a new person is coach-on; someone who already has a
  // plan is asked, and their answer sets it.
  const take = async see => {
    page(h('p', { class: 'muted' }, 'Getting your plan...'));
    const got = await auth.claimFile(token);
    if (got?.status !== 'ok') return gone();
    store.setWho(auth.A.user.email.split('@')[0]);
    const mine = await auth.loadMine();
    if (hasAnswers(mine?.data) && !hasAnswers(store.get())) store.replace(withDevice(mine.data, store.get()));
    store.replace(fillBlanks(store.get(), got.data));
    store.change(p => (p.share = see), null);
    await auth.saveMine(store.get(), see);
    await auth.clearClaim();
    toast('Your plan is here. Each answer Eli filled in asks: is this right?');
    go('profile');
  };
  const hasAnswers = p => Object.keys(p?.a ?? {}).length > 0;
  // Someone new is not asked: the file is coach-on. One line says so and names where the switch is (Settings, the
  // screen #/settings: screens/account.js).
  const eliSees = () =>
    h(
      'p',
      { class: 'muted', id: 'elisees' },
      'Eli can see this plan. You can change that in ',
      h('a', { href: '#/settings' }, 'Settings'),
      '.'
    );
  // The one screen a signed-in person sees. With a plan of their own it asks one thing, Yes picked to begin with.
  const offer = async () => {
    const mine = await auth.loadMine(),
      has = hasAnswers(mine?.data) || hasAnswers(store.get());
    let see = true;
    const pick = h('div', { class: 'seg two', role: 'group', 'aria-label': 'Let Eli see this plan?' });
    const draw = () =>
      pick.replaceChildren(
        ...[
          ['Yes', true],
          ['Not now', false],
        ].map(([label, v]) =>
          h(
            'button',
            {
              type: 'button',
              class: see === v ? 'on' : '',
              'aria-pressed': see === v ? 'true' : 'false',
              onclick: () => ((see = v), draw()),
            },
            label
          )
        )
      );
    draw();
    page(
      h('h1', {}, `Hi ${name}, Eli set up your plan.`),
      h('p', { class: 'muted' }, `You are signed in as ${auth.A.user.email}.`),
      has
        ? h(
            'section',
            { class: 'card form', id: 'letsee' },
            h('strong', {}, 'Let Eli see this plan?'),
            pick,
            h(
              'p',
              { class: 'muted small' },
              'You already have a plan here. Your answers stay; Eli only fills the blanks. You can change this in ',
              h('a', { href: '#/settings' }, 'Settings'),
              ' at any time.'
            )
          )
        : eliSees(),
      btn('Add this plan to my account', () => take(has ? see : true), 'primary wide')
    );
    return has;
  };
  if (auth.A.user) return offer();

  // Signed out: the app's own sign-in, with the token kept on a new account.
  let isNew = true;
  const email = h('input', { type: 'email', autocomplete: 'email', id: 'jmail', placeholder: 'you@email.com' }),
    pw = h('input', { type: 'password', id: 'jpw', placeholder: 'At least 8 characters' }),
    msg = h('p', { class: 'msg', role: 'status' }),
    sees = eliSees(),
    send = btn('', null, 'primary wide'),
    flip = btn('', null, 'ghost small');
  const words = () => {
    pw.autocomplete = isNew ? 'new-password' : 'current-password';
    send.textContent = isNew ? 'Make my login' : 'Sign in';
    flip.textContent = isNew ? 'I already have a login' : 'I am new here';
    sees.hidden = !isNew || hasAnswers(store.get()); // someone with a plan is asked instead, after signing in
  };
  flip.onclick = () => ((isNew = !isNew), words());
  send.onclick = async () => {
    msg.textContent = 'One moment...';
    const err = await auth.signIn(email.value.trim(), pw.value, isNew, isNew ? { claim_token: token } : null);
    // Someone new goes straight in, coach on. Someone with a plan of their own is asked first.
    if (!err) return hasAnswers((await auth.loadMine())?.data) || hasAnswers(store.get()) ? offer() : take(true);
    msg.textContent = /check your email/i.test(err ?? '')
      ? 'Check your email and tap the link in it. Then sign in here, on any device, and your plan will be waiting.'
      : err;
    if (/check your email/i.test(err ?? '')) ((isNew = false), words());
  };
  words();
  page(
    h('h1', {}, `Hi ${name}, Eli set up your plan.`),
    h('p', {}, 'Make a login to see it.'),
    sees,
    h(
      'section',
      { class: 'card form' },
      h('label', { class: 'label', for: 'jmail' }, 'Email'),
      email,
      h('label', { class: 'label', for: 'jpw' }, 'Password'),
      pw,
      send,
      msg,
      flip
    )
  );
}
