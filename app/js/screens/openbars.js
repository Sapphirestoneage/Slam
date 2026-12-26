// SPDX-License-Identifier: AGPL-3.0-only
// The slim lines about what the plan does not know yet: questions still open or skipped, numbers that are still
// guesses, and lines of the lists with no amount. Each is one sentence and the buttons that fix it.
import { h, btn } from '../ui.js?v=1a021bff';
import { stillOpen } from '../flow.js?v=1a021bff';
import { roughLine } from '../math/rough.js?v=1a021bff';
import { labelOf } from '../math/flow.js?v=1a021bff';
import { notCounted } from '../math/waits.js?v=1a021bff';

// Jumped ahead of the questions, or skipped some: one line that says how many are open, the way back to where the
// person left off, and one button for each area with something open or skipped. Gone once all are answered.
export function openBar(p, data, go) {
  const so = stillOpen(p, data);
  if (!so.areas.length) return null;
  const n = (k, word) => `${k} ${word}${k === 1 ? '' : 's'}`,
    said = [so.open ? `${n(so.open, 'question')} still open` : '', so.skipped ? `${so.skipped} skipped for now` : ''],
    name = k => data.questions.find(q => q.id === k)?.short ?? 'the number',
    tag = r => [r.open ? `${r.open} open` : '', r.skipped ? `${r.skipped} skipped` : ''].filter(Boolean).join(', ');
  return h(
    'section',
    { class: 'roughbar openbar' },
    h('span', {}, `${said.filter(Boolean).join(', ')}. The plan uses typical numbers for them until you answer.`),
    so.next ? btn('Pick up where I left off', () => go(`q/${so.next}?from=open`), 'primary small') : null,
    so.areas
      .filter(r => r.to !== so.next) // that one has its button already
      .map(r =>
        btn(
          so.open ? `${r.title}: ${tag(r)}` : `Add: ${name(r.to)}`,
          () => go(`q/${r.to}?from=${r.open ? 'open' : 'plan'}`),
          'ghost small'
        )
      )
  );
}

// While numbers are still guesses: one line saying so, with the three that would sharpen the plan most, tappable.
export function roughBar(p, data, go, now) {
  const rl = roughLine(p, now);
  if (!rl) return null;
  // Each guess by its short name: a line of a list ("Visa rate"), or the question's own short label.
  const name = g =>
    g.item
      ? `${labelOf(g.item)} ${g.field === 'rate' ? 'rate' : 'balance'}`
      : (data.questions.find(q => q.id === g.key)?.short ?? g.key);
  const to = g => (g.item ? `q/${g.path[0]}?from=plan&open=${g.item.id}` : `q/${g.key}?from=plan`);
  return h(
    'section',
    { class: 'roughbar' },
    h('span', {}, rl.line),
    rl.top.map(g => btn(name(g), () => go(to(g)), 'ghost small', { title: g.why }))
  );
}

// Debts and accounts with no amount yet: one sentence that names what is not counted, and one tap to each line.
export function blanksBar(p, go, from = 'plan') {
  const nc = notCounted(p);
  if (!nc.n) return null;
  return h(
    'section',
    { class: 'roughbar noprint' },
    h(
      'span',
      {},
      `${nc.say}. ${nc.n === 1 ? 'It is' : 'They are'} not counted as zero. Tap ${nc.n === 1 ? 'it' : 'one'} to add it.`
    ),
    nc.lines.map(x => btn(x.label, () => go(`q/${x.list}?from=${from}&open=${x.id}`), 'ghost small'))
  );
}
