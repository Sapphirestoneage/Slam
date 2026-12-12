// SPDX-License-Identifier: AGPL-3.0-only
// The question editor, for the admin (ticket 12): change a question's wording, help text, short label, typical value
// and when it shows; drag a set into a new order; add a question; and undo any change from the history. Each save is
// one row in the database (auth.js addEdit) and is live at once; math/together.js lays the rows over the questions.
import { h, btn, bar, mount, toast } from '../ui.js?v=f7fd4563';
import * as auth from '../auth.js?v=f7fd4563';
import { NEW_KINDS, notUsedYet, editLine } from '../math/together.js?v=f7fd4563';
import { reorder } from './jobs.js?v=f7fd4563';
import { field, say } from './together.js?v=f7fd4563';

// data: the questions with every change laid over. reload(): read the changes again and draw.
export async function editor(root, go, data, reload) {
  const hist = (await auth.edits()).reverse(),
    waiting = notUsedYet(data);
  const save = async (id, change, ok = 'Saved. It is live now.') => {
    say(await auth.addEdit(id, change), ok);
    reload();
  };
  const one = q => {
    const f = Object.fromEntries(
      [
        ['ask', 'The question'],
        ['i', 'Help text'],
        ['short', 'Short label'],
        ['typical', 'Typical value'],
        ['if', 'Shows when (blank: always)'],
      ].map(([k, label]) => [
        k,
        field(label, { type: 'text', value: k === 'if' ? (q.if ? JSON.stringify(q.if) : '') : (q[k] ?? '') }),
      ])
    );
    const read = () => {
      const c = {};
      for (const [k, el] of Object.entries(f)) {
        const raw = el.querySelector('input').value.trim(),
          v = k === 'typical' ? (raw ? Number(raw) : null) : k === 'if' ? (raw ? JSON.parse(raw) : null) : raw || null;
        if (JSON.stringify(v) !== JSON.stringify(q[k] ?? null)) c[k] = v;
      }
      return c;
    };
    const keep = () => {
      try {
        const c = read();
        return Object.keys(c).length ? save(q.id, c) : toast('Nothing changed.');
      } catch {
        toast('"Shows when" is not written the way the app reads it. Example: ["work","in",["job"]]');
      }
    };
    return h(
      'details',
      { class: 'math' },
      h('summary', {}, `${q.short}${q.added ? ' · not used in the plan yet' : ''}`),
      Object.values(f),
      btn('Save', keep, 'primary small')
    );
  };
  // Dragging within a set: the one question that moved gets a new place (one row of history).
  const moved = (was, now) => {
    const id = now.find(
      (x, i) => was.filter(y => y !== x).join() === now.filter(y => y !== x).join() && was.indexOf(x) !== i
    );
    return id ? save(id, { after: now[now.indexOf(id) - 1] ?? '' }, 'Moved. It is live now.') : null;
  };
  const round = r => {
    const qs = data.questions.filter(q => q.round === r.id);
    let order = qs.map(q => q.id);
    return h(
      'details',
      { class: 'card fold' },
      h('summary', {}, `${r.title}: ${qs.length}`),
      qs.map(one),
      h(
        'details',
        { class: 'math' },
        h('summary', {}, 'Change the order'),
        reorder(
          qs,
          q => q.short,
          ids => (order = ids),
          () =>
            moved(
              qs.map(q => q.id),
              order
            ),
          'Number 1 is asked first.'
        )
      )
    );
  };
  const kind = h(
      'select',
      { 'aria-label': 'Kind of answer' },
      NEW_KINDS.map(([v, t]) => h('option', { value: v }, t))
    ),
    where = h(
      'select',
      { 'aria-label': 'Which set' },
      data.rounds.map(r => h('option', { value: r.id }, r.title))
    ),
    ask = field('The question', { type: 'text' }),
    short = field('Short label (2 to 4 words)', { type: 'text', maxlength: 30 });
  const add = () => {
    const [a, s] = [ask, short].map(el => el.querySelector('input').value.trim()),
      id = `x_${s
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '_')
        .slice(0, 30)}`;
    if (!a || s.length < 2) return toast('Add the question and a short label.');
    save(id, { kind: kind.value, round: where.value, ask: a, short: s, level: 2 }, 'Added. It is asked from now on.');
  };
  mount(
    root,
    bar('The questions', () => go('profile')),
    h(
      'main',
      { class: 'plan' },
      h('p', { class: 'muted' }, 'Every change is live at once and kept in the history below, with Undo next to it.'),
      waiting.length
        ? h(
            'section',
            { class: 'card' },
            h('h2', {}, `Not used in the plan yet: ${waiting.length}`),
            h('p', { class: 'small' }, waiting.join(', ')),
            btn(
              'Copy for Claude',
              () =>
                navigator.clipboard?.writeText(
                  JSON.stringify(
                    data.questions.filter(q => q.added),
                    null,
                    1
                  )
                ),
              'ghost small'
            )
          )
        : null,
      data.rounds.map(round),
      h(
        'section',
        { class: 'card' },
        h('h2', {}, 'Add a question'),
        ask,
        short,
        h('div', { class: 'row' }, where, kind, btn('Add', add, 'primary small'))
      ),
      h(
        'section',
        { class: 'card' },
        h('h2', {}, 'History'),
        hist.length
          ? h(
              'ul',
              { class: 'list' },
              hist.map(e =>
                h(
                  'li',
                  {},
                  h(
                    'div',
                    {},
                    h('span', {}, editLine(e, data)),
                    h('small', { class: 'muted' }, new Date(e.at).toLocaleString())
                  ),
                  btn(
                    e.undone_at ? 'Redo' : 'Undo',
                    async () => (say(await auth.undoEdit(e.id, !e.undone_at), 'Done.'), reload()),
                    'ghost small'
                  )
                )
              )
            )
          : h('p', { class: 'muted small' }, 'No changes yet. The app is asking the questions it ships with.')
      )
    )
  );
}
