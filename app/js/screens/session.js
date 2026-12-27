// SPDX-License-Identifier: AGPL-3.0-only
// A coaching session with one client. Every session has the same five parts, in this order:
//   1 where they are (the stage, and the one thing in the way)     2 the checklist of this kind of session
//   3 what changed, and the top things to do by dollars            4 homework          5 what to send after
// The kind of session comes from where the work stands (math/stage.js): one tap starts it. Homework and notes are
// taps first; a box to say or type something else is folded under each. Notes are the coach's own rows. Homework
// shows in the client's own app (Today), where they tick it off, and goes in the recap too.
import { h, btn, chip, bar, mount, toast, download } from '../ui.js?v=24316785';
import * as auth from '../auth.js?v=24316785';
import { agenda, recap, sheet, SHAPES, startSession, endSession } from '../math/coach.js?v=24316785';
import { changes } from '../math/live.js?v=24316785';
import { stageOf } from '../math/stage.js?v=24316785';
import { topByDollars, worthOf } from '../math/worth.js?v=24316785';
import { candidates, setAside } from '../math/moves.js?v=24316785';
import { thingsToDo, sized } from '../math/todo.js?v=24316785';
import { calLink } from './outlook.js?v=24316785';
import { appHome } from '../math/invite.js?v=24316785';
import * as store from '../store.js?v=24316785';
import { sessionCard } from './setup.js?v=24316785';
import { gatherCard } from './gather.js?v=24316785';
import { foundCard } from './finish.js?v=24316785';
import { sizeLine } from './movecard.js?v=24316785';
import { placeBlanks } from './openbars.js?v=24316785';

const WHEN = [
  [14, 'In 2 weeks'],
  [30, 'In a month'],
  [90, 'In 3 months'],
];
// Notes a coach writes most often, as taps.
const NOTES = [
  'Felt lighter today',
  'Felt stuck today',
  'A partner needs to weigh in',
  'Waiting on a document',
  'Wants to go slower',
  'Ready for more',
];

// client: the shared plan row { owner, data, updated_at }, and the plan as it was when the coach opened it (before).
// data: the questions (for the audit and the sheet).
export async function session(root, go, data, client, now = new Date()) {
  const who = client.data?.email || 'A client',
    names = Object.fromEntries(data.questions.map(q => [q.id, q.short ?? q.id]));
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
  // Say it with the microphone on the keyboard, or type it: folded, so the taps come first.
  const typed = (label, kind) => {
    const box = h('textarea', { rows: 2, placeholder: label, 'aria-label': label });
    return h(
      'details',
      { class: 'where noprint' },
      h('summary', {}, 'Say or type something else'),
      h(
        'div',
        { class: 'row' },
        box,
        btn('Save', () => save(kind, box.value), 'primary')
      )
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
  const begin = kind => {
    store.change(pp => (pp.session = startSession(pp, kind, now)), `${SHAPES[kind][0]}: started`);
    draw();
  };
  const end = () => {
    store.change(pp => {
      pp.sessions = endSession(pp, data, now);
      delete pp.session;
    }, 'Session ended');
    draw();
  };
  function draw() {
    const p = store.get(),
      st = stageOf(p, data, now, { updated: client.updated_at }),
      homework = rows.filter(r => r.kind === 'quest').map(r => r.body),
      has = body => rows.some(r => r.body === body),
      open = candidates(p, now)
        .filter(m => !setAside(p, m.id, now))
        .map(m => sized(m, now)),
      top = topByDollars(p, open, 3, now),
      // A tap that becomes homework: the thing to do, with its dollars under it.
      hw = m =>
        chip(m.title, worthOf(p, m, now)?.line ?? null, has(m.title), () =>
          has(m.title) ? null : save('quest', m.title)
        ),
      text = () =>
        recap(
          p,
          {
            homework,
            next: next ? day(next).toLocaleDateString() : null,
            link: appHome(location.href),
            changed: client.before ? changes(client.before, p, names) : [],
          },
          now
        );
    mount(
      root,
      bar(`Session: ${who}`, () => go('coach')),
      h(
        'main',
        { class: 'plan' },
        h(
          'section',
          { class: 'card stage' },
          h('div', { class: 'label' }, [`Stage ${st.n} of ${st.of}`, st.quietLine].filter(Boolean).join(' \u00b7 ')),
          h('strong', {}, st.name),
          st.open
            ? h(
                'div',
                { class: 'row' },
                h('span', {}, st.open.line),
                btn('Open', () => go(st.open.to), 'ghost small noprint', { 'aria-label': `Open: ${st.open.line}` })
              )
            : null,
          btn('See their plan', () => go('plan'), 'ghost small noprint')
        ),
        // The checklist both people see. Starting it puts it at the top of their Today too.
        p.session
          ? h('div', {}, sessionCard(p, data, go, draw), btn('End this session', end, 'ghost small noprint'))
          : h(
              'section',
              { class: 'card noprint' },
              h('h2', {}, `Session ${(p.sessions ?? []).length + 1}`),
              btn(`Start: ${SHAPES[st.shape][0]}`, () => begin(st.shape), 'primary wide'),
              h('p', { class: 'muted small' }, 'This kind fits where they are. The checklist shows in their app too.'),
              h(
                'details',
                { class: 'where' },
                h('summary', {}, 'A different kind of session'),
                h(
                  'div',
                  { class: 'chips wrap' },
                  Object.entries(SHAPES)
                    .filter(([k]) => k !== st.shape)
                    .map(([k, [name]]) => chip(name, null, false, () => begin(k)))
                )
              )
            ),
        h(
          'section',
          { class: 'card' },
          h('h2', {}, 'What changed, and what to talk about'),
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
        top.length
          ? h(
              'section',
              { class: 'card' },
              h('h2', {}, 'Top things to do, by dollars'),
              h('p', { class: 'muted small' }, 'The road still sets the order. This shows where the money is.'),
              h(
                'ul',
                { class: 'list' },
                top.map(m =>
                  h(
                    'li',
                    { class: 'skill' },
                    h('div', {}, h('strong', {}, m.title), sizeLine(m, m.worth)),
                    has(m.title)
                      ? h('span', { class: 'r muted' }, 'Homework')
                      : btn('Make homework', () => save('quest', m.title), 'ghost small noprint', {
                          'aria-label': `Make homework: ${m.title}`,
                        })
                  )
                )
              )
            )
          : null,
        h(
          'section',
          { class: 'card' },
          h('h2', {}, 'Homework'),
          h('p', { class: 'muted small noprint' }, 'Tap a next thing from their plan.'),
          h('div', { class: 'chips wrap noprint' }, thingsToDo(p, now).map(hw)),
          listOf('quest'),
          typed('Something else to do before next time', 'quest')
        ),
        foundCard(draw),
        h(
          'section',
          { class: 'card noprint coachonly' },
          h('h2', {}, 'Notes, only you see these'),
          h(
            'div',
            { class: 'chips wrap' },
            NOTES.map(n => chip(n, null, false, () => save('note', n)))
          ),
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
          // One tap: the phone's own share sheet (a text or an email) where there is one, else an email draft.
          btn(
            'Send the recap',
            async () => {
              if (navigator.share) return navigator.share({ title: 'Your SLAM plan', text: text() }).catch(() => {});
              const to = client.data?.email ?? '';
              location.href = `mailto:${to}?subject=${encodeURIComponent('Your SLAM plan')}&body=${encodeURIComponent(text())}`;
            },
            'primary wide'
          ),
          btn(
            'Copy the recap',
            async () => {
              await navigator.clipboard?.writeText(text());
              toast('Recap copied. Paste it into a text or an email.');
            },
            'ghost wide'
          ),
          btn('Print this page', () => window.print(), 'ghost wide'),
          btn('Download their plan as a sheet', () => download('slam-plan.csv', sheet(p, data, now)), 'ghost wide')
        )
      )
    );
    placeBlanks(root, go, 'session'); // the bar of blank lines stays over a redraw in place
  }
  draw();
}
