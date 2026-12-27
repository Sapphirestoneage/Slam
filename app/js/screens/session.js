// SPDX-License-Identifier: AGPL-3.0-only
// A coaching session with one client: the agenda their plan suggests, homework, notes, and what to send after.
// Notes are the coach's own rows. Homework shows in the client's own app (Today), where they tick it off, and
// goes in the recap too.
import { localDay } from '../math/fmt.js?v=90ae650d';
import { h, btn, chip, bar, mount, toast, download } from '../ui.js?v=90ae650d';
import * as auth from '../auth.js?v=90ae650d';
import { agenda, recap, sheet } from '../math/coach.js?v=90ae650d';
import { thingsToDo } from '../math/todo.js?v=90ae650d';
import { calLink } from './outlook.js?v=90ae650d';
import { appHome } from '../math/invite.js?v=90ae650d';
import * as store from '../store.js?v=90ae650d';
import { sessionCard } from './setup.js?v=90ae650d';
import { gatherCard } from './gather.js?v=90ae650d';

const WHEN = [
  [14, 'In 2 weeks'],
  [30, 'In a month'],
  [90, 'In 3 months'],
];

// client: the shared plan row { owner, data }. data: the questions (for the audit and the sheet).
export async function session(root, go, data, client, now = new Date()) {
  const p = client.data,
    who = p.email || 'A client';
  let rows = await auth.notes(client.owner),
    next = null;
  const save = async (kind, body) => {
    if (!body.trim()) return;
    const err = await auth.addNote(kind, client.owner, body.trim());
    if (err) return toast(`That did not save: ${err}`);
    rows = await auth.notes(client.owner);
    draw();
  };
  const drop = async (id, hw) => {
    await auth.dropNote(id, hw);
    rows = await auth.notes(client.owner);
    draw();
  };
  const typed = (label, kind) => {
    const box = h('textarea', { rows: 2, placeholder: label, 'aria-label': label });
    return h(
      'div',
      { class: 'row' },
      box,
      btn('Save', () => save(kind, box.value), 'primary')
    );
  };
  const listOf = kind =>
    h(
      'ul',
      { class: 'list' },
      rows
        .filter(r => r.kind === kind)
        .map(r =>
          h(
            'li',
            {},
            h(
              'div',
              {},
              h('span', {}, r.body),
              h(
                'small',
                { class: r.done_at ? 'good' : 'muted' },
                r.done_at
                  ? `Done ${new Date(r.done_at).toLocaleDateString()}`
                  : new Date(r.at).toLocaleDateString() + (r.hw ? ' \u00b7 showing in their app' : '')
              )
            ),
            btn('Remove', () => drop(r.id, r.hw), 'ghost small')
          )
        )
    );
  const day = n => new Date(now.getTime() + n * 864e5);
  function draw() {
    const homework = rows.filter(r => r.kind === 'quest').map(r => r.body),
      has = body => rows.some(r => r.body === body);
    mount(
      root,
      bar(`Session: ${who}`, () => go('coach')),
      h(
        'main',
        { class: 'plan' },
        btn('See their plan', () => go('plan'), 'ghost small noprint'),
        // The checklist both people see. Starting it puts it at the top of their Today too.
        sessionCard(store.get(), data, go, draw) ??
          btn(
            'Start the session 1 checklist',
            () => {
              const s1 = { n: 1, at: localDay(now), done: {} };
              store.change(pp => (pp.session = s1), 'Session 1 checklist started');
              draw();
            },
            'primary small noprint'
          ),
        h(
          'section',
          { class: 'card' },
          h('h2', {}, 'Agenda, from their plan'),
          h(
            'ul',
            { class: 'list' },
            agenda(p, data, now).map(a =>
              h(
                'li',
                {},
                h('div', {}, h('strong', {}, a.title), h('small', {}, a.detail)),
                has(`Talked about: ${a.title}`)
                  ? h('span', { class: 'r muted' }, 'Noted')
                  : btn('Covered', () => save('note', `Talked about: ${a.title}`), 'ghost small noprint')
              )
            )
          )
        ),
        h('div', { class: 'noprint' }, gatherCard(go)),
        h(
          'section',
          { class: 'card' },
          h('h2', {}, 'Homework'),
          h('p', { class: 'muted small noprint' }, 'Tap a next move from their plan, or type your own.'),
          h(
            'div',
            { class: 'chips wrap noprint' },
            thingsToDo(p, now).map(m =>
              chip(m.title, null, has(m.title), () => (has(m.title) ? null : save('quest', m.title)))
            )
          ),
          listOf('quest'),
          h('div', { class: 'noprint' }, typed('Something else to do before next time', 'quest'))
        ),
        h(
          'section',
          { class: 'card noprint coachonly' },
          h('h2', {}, 'Notes, only you see these'),
          typed('A note from this session', 'note'),
          listOf('note')
        ),
        h(
          'section',
          { class: 'card noprint' },
          h('h2', {}, 'After the session'),
          h('div', { class: 'label' }, 'Next session'),
          h(
            'div',
            { class: 'chips wrap' },
            WHEN.map(([n, l]) =>
              chip(l, null, next === n, () => {
                next = n;
                draw();
              })
            )
          ),
          next
            ? calLink({
                title: `SLAM session with ${who}`,
                why: homework.join('\n') || 'Check in on the plan.',
                date: day(next),
              })
            : null,
          btn(
            'Copy the recap for an email',
            async () => {
              const text = recap(
                p,
                { homework, next: next ? day(next).toLocaleDateString() : null, link: appHome(location.href) },
                now
              );
              await navigator.clipboard?.writeText(text);
              toast('Recap copied. Paste it into an email.');
            },
            'primary wide'
          ),
          btn('Print this page', () => window.print(), 'ghost wide'),
          btn('Download their plan as a sheet', () => download('slam-plan.csv', sheet(p, data, now)), 'ghost wide')
        )
      )
    );
  }
  draw();
}
