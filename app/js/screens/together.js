// SPDX-License-Identifier: AGPL-3.0-only
// A plan with other people in it: the people on the plan and the share link (both on the Share page), the read-only
// page a link opens, and the coach's files and progress list. The words and the copies come from math/together.js;
// the database calls are in auth.js. A part whose table is not in the database yet shows empty, and the app carries on.
import { h, btn, mount, toast } from '../ui.js?v=f5213a1e';
import * as store from '../store.js?v=f5213a1e';
import * as auth from '../auth.js?v=f5213a1e';
import { SHOWS, shareView, progressLine, filledLine } from '../math/together.js?v=f5213a1e';
import { road } from './road.js?v=f5213a1e';

export const field = (label, attrs) =>
  h('label', { class: 'tfield' }, h('span', { class: 'small muted' }, label), h('input', attrs));
export const say = (err, ok) => toast(err ? `That did not save: ${err}` : ok);
const linkOf = token => `${location.origin}${location.pathname}#/s/${token}`;

// The Share page, part 1: who is on this plan with you. Each person signs in with their own email.
export async function peopleCard(again) {
  if (!auth.A.user) return null;
  const p = store.get(),
    mine = auth.A.plan === auth.A.user.id,
    list = mine ? await auth.people() : [],
    name = h('input', { type: 'text', maxlength: 60, 'aria-label': 'Their name', placeholder: 'Their name' }),
    email = h('input', { type: 'email', 'aria-label': 'Their email', placeholder: 'their@email.com' });
  const add = async () => {
    if (!email.value.includes('@') || !name.value.trim()) return toast('Add a name and an email.');
    const err = await auth.addPerson(email.value, name.value.trim());
    if (!err)
      store.change(
        pp =>
          (pp.people = [
            ...(pp.people ?? []),
            { id: `p${Date.now().toString(36)}`, name: name.value.trim(), email: email.value },
          ]),
        `${name.value.trim()} is on your plan`
      );
    say(err, 'Added. They sign in with that email and say yes.');
    again();
  };
  const drop = x => async () => {
    say(await auth.dropPerson(x.email), 'Removed from your plan.');
    store.change(pp => (pp.people = (pp.people ?? []).filter(y => y.email !== x.email)), null);
    again();
  };
  return h(
    'details',
    { class: 'card fold' },
    h('summary', {}, `People on this plan: ${list.length + 1}`),
    h(
      'p',
      { class: 'muted small' },
      'Someone you share money with. A roommate who only splits the rent is not on your plan.'
    ),
    auth.A.asked.map(a =>
      h(
        'div',
        { class: 'row' },
        h('span', {}, `${a.by} added you to their plan. Your own plan stays yours.`),
        btn(
          'Join their plan',
          async () => ((await auth.joinPlan(a.plan)) ? location.reload() : toast('That did not work.')),
          'small'
        )
      )
    ),
    mine
      ? [
          h(
            'ul',
            { class: 'list' },
            list.map(x =>
              h(
                'li',
                {},
                h(
                  'div',
                  {},
                  h('strong', {}, x.name || x.email),
                  h('small', { class: 'muted' }, x.joined_at ? x.email : `${x.email} · asked`)
                ),
                btn('Remove', drop(x), 'ghost small')
              )
            )
          ),
          h('div', { class: 'row' }, name, email, btn('Add a person', add, 'primary small')),
        ]
      : h('p', { class: 'small' }, `You are on a shared plan${p.email ? `, started by ${p.email}` : ''}.`)
  );
}

// The Share page, part 2: a link to a read-only copy. The person picks what is on it before the link is made.
export function linkCard(again) {
  if (!auth.A.user) return null;
  const p = store.get(),
    l = p.link ?? { show: {} };
  const set = fn => {
    store.change(pp => fn((pp.link ??= { show: {} })), null, true, false);
    const now = store.get().link;
    if (now.token) auth.saveLink(now.token, shareView(store.get(), now.show), !now.on).then(e => e && say(e));
    again();
  };
  // The link exists only once the database has its copy: a link that leads nowhere is never shown.
  const make = async () => {
    const token = [...crypto.getRandomValues(new Uint8Array(24))].map(b => (b % 36).toString(36)).join('');
    if (await auth.saveLink(token, shareView(p, l.show ?? {})))
      return toast('The link could not be made just now. Nothing is shared.');
    set(k => Object.assign(k, { token, on: true }));
  };
  return h(
    'section',
    { class: 'card' },
    h('h2', {}, 'A link to your plan'),
    h(
      'p',
      { class: 'muted small' },
      'Whoever has the link sees a read-only copy: your road, your dates and your things to do.'
    ),
    h('div', { class: 'label' }, 'Also show'),
    SHOWS.map(([id, label]) =>
      h(
        'label',
        { class: 'check' },
        h('input', {
          type: 'checkbox',
          checked: l.show?.[id] ? true : null,
          onchange: e => set(k => (k.show[id] = e.target.checked)),
        }),
        ` ${label}`
      )
    ),
    l.on
      ? [
          h('p', { class: 'small linkout' }, linkOf(l.token)),
          h(
            'div',
            { class: 'row' },
            btn(
              'Copy the link',
              async () => (await navigator.clipboard?.writeText(linkOf(l.token)), toast('Copied.')),
              'small'
            ),
            btn('Turn the link off', () => set(k => (k.on = false)), 'ghost small')
          ),
          h(
            'p',
            { class: 'muted small' },
            'It shows your plan as it is each day. Turn it off and it stops working at once.'
          ),
        ]
      : btn(l.token ? 'Make a new link' : 'Make the link', make, 'primary small')
  );
}

// What someone with the link sees. No sign-in, nothing to tap but the road.
export async function sharedScreen(root, token) {
  mount(root, h('main', { class: 'plan' }, h('p', { class: 'muted' }, 'Loading...')));
  await auth.start();
  const got = await auth.readLink(token),
    v = got?.view;
  const list = (title, rows, line) =>
    rows?.length
      ? h('section', { class: 'card' }, h('h2', {}, title), h('ul', { class: 'list' }, rows.map(line)))
      : null;
  const two = (a, b) => h('li', {}, h('span', {}, a), b ? h('strong', {}, b) : null);
  mount(
    root,
    h(
      'main',
      { class: 'plan' },
      h('h1', {}, 'A shared plan'),
      v
        ? [
            h('p', { class: 'muted' }, `Read only. Last updated ${new Date(got.updated_at).toLocaleDateString()}.`),
            road(v.road, () => {}),
            list('Numbers', v.numbers, n => two(n.label, n.value)),
            list('Things to do', v.todo, m => two(m.title, m.when)),
            list('Dates', v.dates, m => two(m.label, m.can)),
            list('What they have', v.have, x => two(x.name, x.bal)),
            list('What they owe', v.owe, x => two(x.name, x.bal)),
          ]
        : h('p', {}, 'This link is not on. Ask the person who sent it for a new one.'),
      h('p', { class: 'muted small' }, 'Made with SLAM. ', h('a', { href: '#/start' }, 'Make your own plan'))
    )
  );
}

// The coach's page, added parts: start a file for someone by email, the files waiting, and how far each person got
// (no numbers until they turn coach on). open(row, to): main.js opens a plan or a file to look at or fill in.
export async function coachParts(open, names, total) {
  const [files, rows, totals] = await Promise.all([auth.starts(), auth.progress(), auth.wantsTotals()]);
  const email = h('input', { type: 'email', 'aria-label': 'Their email', placeholder: 'their@email.com' });
  const start = async () => {
    const f = email.value.includes('@') ? await auth.startFile(email.value) : null;
    if (!f) return toast('That did not save. Check the email.');
    open({ data: { email: f.email }, start: f.id }, 'plan');
  };
  const count = o =>
    Object.entries(o ?? {})
      .map(([k, n]) => `${k}: ${n}`)
      .join(' · ');
  return [
    h(
      'section',
      { class: 'card' },
      h('h2', {}, 'Start a file for someone'),
      h(
        'p',
        { class: 'muted small' },
        'Fill in what you know. When they sign up with this email, it is theirs, and each answer asks them "Is this right?".'
      ),
      h('div', { class: 'row' }, email, btn('Start', start, 'primary small')),
      h(
        'ul',
        { class: 'list' },
        files.map(f =>
          h(
            'li',
            {},
            h(
              'div',
              {},
              h('strong', {}, f.email),
              h('small', { class: 'muted' }, f.claimed_at ? 'Claimed' : 'Waiting for them to sign up')
            ),
            f.claimed_at
              ? null
              : h(
                  'div',
                  { class: 'row' },
                  btn(
                    'Fill in',
                    () => open({ data: { ...f.data, email: f.email }, start: f.id }, 'plan'),
                    'primary small'
                  ),
                  btn('Remove', async () => (say(await auth.dropStart(f.id), 'Removed.'), open(null)), 'ghost small')
                )
          )
        )
      )
    ),
    rows.length
      ? h(
          'details',
          { class: 'card fold' },
          h('summary', {}, `How far each person got: ${rows.length}`),
          h(
            'ul',
            { class: 'list' },
            rows.map(r =>
              h(
                'li',
                {},
                h('div', {}, h('strong', {}, r.email), h('small', { class: 'muted' }, progressLine(r, names, total)))
              )
            )
          ),
          totals
            ? h(
                'p',
                { class: 'muted small' },
                `Across all ${totals.people}: came for ${count(totals.why)}. Feels ${count(totals.feel)}.`
              )
            : null
        )
      : null,
  ];
}
// On a client's plan: how much of what was filled in for them they have confirmed.
export const filledNote = p => (filledLine(p) ? h('small', { class: 'muted' }, filledLine(p)) : null);
