// SPDX-License-Identifier: AGPL-3.0-only
// Jobs and ranking for accounts and cards: which one is the main hub, the main card, a savings bucket, a backup; and
// a Reorder view where lines are dragged (or nudged with the arrows) into rank order.
<<<<<<< HEAD
import { h, btn, chip } from '../ui.js?v=2412c027';
import { JOBS, ONE_ONLY, BUCKETS, JOB_KINDS } from '../math/rules.js?v=2412c027';
=======
import { h, btn, chip } from '../ui.js?v=990e79a4';
import { JOBS, ONE_ONLY, BUCKETS, JOB_KINDS } from '../math/rules.js?v=990e79a4';
>>>>>>> f7ff00c14afdfc71f470b5e49598959a5a2ccea0

export const hasJobs = x => JOB_KINDS.includes(x.kind);
export const jobName = x => (JOBS[x.kind === 'card' ? 'card' : 'accounts'].find(([k]) => k === x.role) ?? [])[1];

// Job chips for one line. setJob(id, role) keeps "main hub" and "main card" to one line each.
export function jobPicker(x, setJob, setBucket) {
  const jobs = JOBS[x.kind === 'card' ? 'card' : 'accounts'];
  return h(
    'div',
    {},
    h(
      'div',
      { class: 'chips wrap' },
      jobs.map(([k, l, sub]) => chip(l, sub, x.role === k, () => setJob(x.id, x.role === k ? null : k)))
    ),
    x.role === 'save'
      ? h(
          'div',
          { class: 'chips wrap' },
          BUCKETS.map(([k, l]) => chip(l, null, x.bucket === k, () => setBucket(x.id, x.bucket === k ? null : k)))
        )
      : null
  );
}

export function applyJob(list, id, role) {
  for (const y of list) {
    if (y.id === id) {
      if (role) y.role = role;
      else {
        delete y.role;
        delete y.bucket;
      }
    } else if (role && ONE_ONLY.includes(role) && y.role === role) delete y.role;
  }
}

// The Reorder view: one flat list in rank order. Drag the handle, or tap the arrows. save(ids) stores the new order.
export function reorder(items, label, save, done) {
  const ul = h('ul', { class: 'rank' });
  const ids = () => [...ul.children].map(li => li.dataset.id);
  const row = (x, i) => {
    const li = h(
      'li',
      { 'data-id': x.id },
      h('span', { class: 'handle', 'aria-hidden': 'true' }, '☰'),
      h('span', { class: 'num' }, String(i + 1)),
      h('span', { class: 'who' }, h('strong', {}, label(x)), jobName(x) ? h('small', {}, jobName(x)) : null),
      btn('▲', () => move(li, -1), 'ghost small', { 'aria-label': 'Move up' }),
      btn('▼', () => move(li, 1), 'ghost small', { 'aria-label': 'Move down' })
    );
    li.querySelector('.handle').addEventListener('pointerdown', e => drag(e, li));
    return li;
  };
  const renumber = () =>
    [...ul.children].forEach((li, i) => {
      li.querySelector('.num').textContent = String(i + 1);
    });
  function move(li, d) {
    const to = d < 0 ? li.previousElementSibling : li.nextElementSibling?.nextElementSibling;
    if (d < 0 && !to) return;
    ul.insertBefore(li, to ?? null);
    renumber();
    save(ids());
  }
  function drag(e, li) {
    e.preventDefault();
    li.classList.add('dragging');
    const onMove = ev => {
      const over = [...ul.children].find(
        o => o !== li && ev.clientY < o.getBoundingClientRect().top + o.offsetHeight / 2
      );
      ul.insertBefore(li, over ?? null);
      renumber();
    };
    const onUp = () => {
      li.classList.remove('dragging');
      removeEventListener('pointermove', onMove);
      removeEventListener('pointerup', onUp);
      save(ids());
    };
    addEventListener('pointermove', onMove);
    addEventListener('pointerup', onUp);
  }
  items.forEach((x, i) => ul.append(row(x, i)));
  return h(
    'div',
    { class: 'card' },
    h('p', { class: 'muted small' }, 'Drag the ☰ handle, or use the arrows. Number 1 is the one you use most.'),
    ul,
    btn('Done reordering', done, 'primary wide')
  );
}
