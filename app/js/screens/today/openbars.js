// SPDX-License-Identifier: AGPL-3.0-only
// The slim lines about what the plan does not know yet: questions still open or skipped, numbers that are still
// guesses, and lines of the lists with no amount. Each is one sentence and the buttons that fix it.
import { h, btn } from '../../ui.js?v=de841513';
import { stillOpen, shortOf } from '../../flow.js?v=de841513';
import { roughLine } from '../../math/core/rough.js?v=de841513';
import { labelOf } from '../../math/core/flow.js?v=de841513';
import { notCounted } from '../../math/core/waits.js?v=de841513';
import * as store from '../../store.js?v=de841513';

// Jumped ahead of the questions, or skipped some: one line that says how many are open, the way back to where the
// person left off, and one button for each area with something open or skipped. Gone once all are answered.
export function openBar(p, data, go) {
  const so = stillOpen(p, data);
  if (!so.areas.length) return null;
  const n = (k, word) => `${k} ${word}${k === 1 ? '' : 's'}`,
    said = [so.open ? `${n(so.open, 'question')} still open` : '', so.skipped ? `${so.skipped} skipped for now` : ''],
    name = k => shortOf(data.questions.find(q => q.id === k) ?? {}, p) ?? 'the number',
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
      : (shortOf(data.questions.find(q => q.id === g.key) ?? {}, p) ?? g.key);
  const to = g => (g.item ? `q/${g.path[0]}?from=plan&open=${g.item.id}` : `q/${g.key}?from=plan`);
  return h(
    'section',
    { class: 'roughbar' },
    h('span', {}, rl.line),
    rl.top.map(g => btn(name(g), () => go(to(g)), 'ghost small', { title: g.why }))
  );
}

// Debts and accounts with no amount yet: one sentence that names what is not counted, and one tap to each line.
// `from` is the page the chip is on and `name` its title: the line opens with "Back to <that page>" and returns there.
export function blanksBar(p, go, from = 'plan', name = '') {
  const nc = notCounted(p);
  if (!nc.n) return null;
  return h(
    'section',
    { class: 'roughbar blanksbar noprint' },
    h(
      'span',
      {},
      `${nc.say}. ${nc.n === 1 ? 'It is not counted as zero. Tap it to add it.' : 'They are not counted as zero. Tap one to add it.'}`
    ),
    nc.lines.map(x =>
      btn(
        x.label,
        () => go(`q/${x.list}?from=${from}&open=${x.id}${name ? `&name=${encodeURIComponent(name)}` : ''}`),
        'ghost small'
      )
    )
  );
}

// A plan with a line left blank says so on every page of the plan, with one tap to each line: no page shows a number
// that waits for an amount without the way to add it. A page that places the bar itself keeps its own.
export function placeBlanks(root, go, route) {
  const p = store.get(),
    main = root.querySelector('main');
  if (!main || !(p.started || p.revealed) || root.querySelector('.blanksbar')) return;
  if (/^(q\/|pass\/|start|signin|settings|coach|editor|join|s\/|glossary)/.test(route)) return;
  // The page's name: its title, or the one in the top bar when the page has no title of its own.
  const h1 = main.querySelector('h1'),
    name = h1?.firstChild?.textContent || root.querySelector('header.bar strong')?.textContent || '',
    bar = blanksBar(p, go, route, route === 'plan' ? '' : name.trim());
  if (bar) (h1 ?? main.firstElementChild)?.after(bar);
}
