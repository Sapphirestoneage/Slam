// SPDX-License-Identifier: AGPL-3.0-only
// My stack (stack.html, NEXTQ-1 step 5): the answers a person set side by side with "Stack it", on one timeline.
// Built on the tool shell (js/solo/shell.js boot: the same plan, the same save). This file only shows: the run, the
// totals, what to look at and what pairs well all come from js/math/stack.js, and the pieces are kept by js/profile.js.
import { boot, h, btn, chip, money, foot } from '../solo/shell.js';
import { STACK_SLOTS, stackTotals, stackConflicts, pairsWell, stackMove, stackWhen, stackBar } from '../math/stack.js';
import { stackOf, stackTake, stackOrder } from '../profile.js';
import { whoOf } from '../math/account.js';
import { packValues } from './share.js';
import { TRUST_LINE } from '../trust.js';

const $ = id => document.getElementById(id), big = v => money(Math.round(v)), MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const span = m => (m < 24 ? `${m} ${m === 1 ? 'month' : 'months'}` : `${+(m / 12).toFixed(1)} years`);
const when = m => { const w = stackWhen(m); return m === 0 ? 'now' : `${MONTHS[w.month]} ${w.year}`; };
const ui = { slot: new URLSearchParams(location.search).get('slot') || 'main', note: '' };
if (!STACK_SLOTS.some(s => s[0] === ui.slot)) ui.slot = 'main';
const site = await fetch('data/site/tools.json').then(r => r.json());
const openUrl = p => `${p.page}?v=${packValues(p.values || {})}&from=stack`;

function draw(api) {
  foot(); const doc = api.store.doc, list = stackOf(doc, ui.slot), who = whoOf(doc, api.ref), slotName = STACK_SLOTS.find(s => s[0] === ui.slot)[1];
  const base = { takeHome: who.takeHome, spending: who.spending, cash: who.cash, invested: who.invested, debt: who.debt };
  const T = stackTotals(list, base, api.ref), R = T.run, checks = stackConflicts(R, base);
  const say = t => { ui.note = t; api.render(); };
  const reorder = (from, to) => { const next = stackMove(list, from, to); if (next !== list) { stackOrder(api.store, ui.slot, next); say(`${list[from].name} moved to place ${to + 1} of ${list.length}. The order changes who gets your cash first.`); } };

  const slots = h('div.st-card', {}, h('div.st-flabel', { id: 'slotlabel' }, 'Which stack'), h('div.st-chips', { role: 'group', 'aria-labelledby': 'slotlabel' }, STACK_SLOTS.map(([id, name]) => chip(`${name} (${stackOf(doc, id).length})`, ui.slot === id, () => { ui.slot = id; ui.note = ''; api.render(); }))),
    h('div.st-small.st-soft', { style: { marginTop: '6px' } }, 'Main is the one you mean to live. Sim 1, 2 and 3 are for trying things out.'));

  const stackable = site.tools.filter(t => t.stack);
  if (!list.length) {
    $('main').replaceChildren(h('div.st-card.hero', {}, h('h1', {}, 'My stack'), h('p', { style: { marginBottom: 0 } }, 'Set your answers side by side and see what they add up to.')), slots,
      h('div.st-card', { id: 'empty' }, h('h2', { style: { marginTop: 0 } }, `Nothing in ${slotName} yet`), h('p', {}, 'Open a tool, get your answer, and tap Stack it. It lands here.'),
        h('ul.sk-links', {}, stackable.map(t => h('li', {}, h('a.st-btn.slim', { href: t.page }, t.q))))));
    return;
  }

  // The totals: with these pieces, and the same person with nothing stacked.
  const fi = m => (m == null ? (who.spending == null ? 'Add your spending' : 'More than 70 years') : m === 0 ? 'Now' : `${when(m)}`);
  const change = (d, words) => (d == null ? '' : Math.abs(d) < 0.5 ? 'the same as without these pieces' : words(d));
  const total = (label, value, small) => h('div.sk-total', {}, h('div.st-small.st-soft', {}, label), h('div.sk-num', {}, value), h('div.st-small.st-soft', {}, small));
  const totals = h('div.st-card.hero', { id: 'totals', 'aria-live': 'polite' }, h('div.st-eyebrow', {}, `${slotName}: what it adds up to`),
    h('div.sk-totals', {},
      total('Left over each month', `${big(T.with.flowNow)}`, change(T.change.flowNow, d => `${big(Math.abs(d))} ${d < 0 ? 'less' : 'more'} than without these pieces`)),
      ...Object.entries(T.with.at).map(([y, v]) => total(`Net worth in ${y} years`, big(v), change(T.change.at[y], d => `${big(Math.abs(d))} ${d < 0 ? 'less' : 'more'}`))),
      total('Work is optional from', fi(T.with.fiMonth), change(T.change.fiMonth, d => `${span(Math.abs(d))} ${d > 0 ? 'later' : 'sooner'}`))),
    R.missing.length ? h('p.st-small', { id: 'missing', style: { margin: '10px 0 0' } }, `These totals start from your own numbers, and ${R.missing.length === 4 ? 'none are' : 'some are not'} on file yet, so what is missing counts as $0. `, h('a', { href: 'account.html#numbers' }, 'Add your numbers')) : null,
    h('details.st-fold', { id: 'math' }, h('summary', {}, 'Show the math'), h('ol.st-math', {}, [
      `Start: ${who.takeHome == null ? 'no take-home on file' : `${big(who.takeHome)} take-home`}, ${who.spending == null ? 'no spending on file' : `${big(who.spending)} spending`}, ${who.cash == null ? 'no cash on file' : `${big(who.cash)} cash`}, ${who.invested == null ? 'nothing invested on file' : `${big(who.invested)} invested`}.`,
      'The pieces go in the order listed. A piece that needs cash on its first day waits until the cash is saved, and a piece that sets cash aside waits its turn after it.',
      `Money left at the end of a month fills cash first: up to ${big(R.floor)}, then what the pieces set aside, then what the next waiting piece needs. The rest is invested.`,
      'A month that comes up short is paid from cash. Investments are never sold.',
      `Investments grow ${+(who.pace.r * 100).toFixed(1)}% a year after inflation of ${+(who.pace.inflation * 100).toFixed(1)}%. Every amount here is in today's dollars.`,
      `Work is optional when your investments cover your spending at ${+(who.pace.wr * 100).toFixed(1)}% a year taken out.`,
      'A debt inside a piece stands in for the same amount of debt on file, so it is counted once.'].map(m => h('li.st-small', {}, m)))),
    h('p.st-small.st-soft', { style: { margin: '10px 0 0' } }, TRUST_LINE));

  // What to look at: plain findings, no verdicts.
  const checkLine = c => (c.kind === 'sameCash' ? h('li', {}, h('b', {}, 'The same cash is counted more than once. '), `${c.pieces.map(p => `${p.name} uses ${big(p.needs)}`).join(', and ')}. That is ${big(c.need)} and you have ${big(c.have)}. They are paid in the order listed: ${c.pieces.map(p => `${p.name} ${p.start == null ? 'is still waiting after 70 years' : p.start === 0 ? 'starts now' : `starts ${when(p.start)}`}`).join(', ')}.`)
    : c.kind === 'lowCash' ? h('li', {}, h('b', {}, `Cash falls under ${big(c.floor)}. `), `In ${c.month === 0 ? 'the first month' : when(c.month)} it is ${big(c.cash)}.${c.short.length ? ` ${c.short.join(' and ')} cannot be saved for at today's pace, so it starts without the cash.` : ''}`)
      : h('li', {}, h('b', {}, 'Your cash is not on file. '), `${c.pieces.join(' and ')} ${c.pieces.length === 1 ? 'needs' : 'need'} cash, and there is nothing to check that against. `, h('a', { href: 'account.html#numbers' }, 'Add your cash')));
  const check = h('div.st-card', { id: 'checks' }, h('h2', { style: { marginTop: 0 } }, 'What to look at'), checks.length ? h('ul.sk-checks', {}, checks.map(checkLine)) : h('p', { style: { marginBottom: 0 } }, `No cash is counted twice, and cash stays above ${big(R.floor)} in every month.`));

  // One timeline of all the pieces, in order. Drag the handle, or use Up and Down.
  const row = (p, i) => { const r = R.pieces[i], bar = stackBar(r, R.span);
    const el = h('li.sk-piece', { 'data-i': i },
      h('div.sk-head', {}, h('button.sk-grip', { type: 'button', 'aria-label': `Drag to move ${p.name}`, title: 'Drag to reorder' }, '⠿'), h('span.sk-name', {}, h('b', {}, `${i + 1}. ${p.name}`), h('small', {}, r.waiting ? 'Still waiting for its cash after 70 years' : `${r.start === 0 ? 'Starts now' : `Starts ${when(r.start)}, in ${span(r.start)}`}${r.end == null ? ', and keeps going' : r.end > r.start ? `, done ${when(r.end)}` : ''}`))),
      h('div.sk-track', { 'aria-hidden': 'true' }, bar ? h('span.sk-bar', { style: { left: `${bar.left * 100}%`, width: `max(6px, ${bar.width * 100}%)` } }) : null),
      h('div.st-small', {}, [r.upFront > 0 ? `${big(r.upFront)} up front` : null, r.setAside > 0 ? `${big(r.setAside)} kept in cash` : null, r.monthly ? `${big(Math.abs(r.monthly))} a month ${r.monthly < 0 ? 'out' : 'in'}` : null].filter(Boolean).join(' · ') || 'No cash moves at the start'),
      h('div.st-row.sk-acts', {}, h('a.st-btn.slim', { href: openUrl(p) }, 'Open with these numbers'), i > 0 ? btn('Up', () => reorder(i, i - 1), 'slim') : null, i < list.length - 1 ? btn('Down', () => reorder(i, i + 1), 'slim') : null,
        btn('Remove', () => { stackTake(api.store, ui.slot, p.tool); say(`${p.name} is out of ${slotName}.`); }, 'slim')));
    const grip = el.querySelector('.sk-grip'); let to = null;
    const over = y => { const rows = [...el.parentNode.children]; let at = rows.findIndex(x => { const b = x.getBoundingClientRect(); return y < b.top + b.height / 2; }); if (at < 0) at = rows.length; return Math.max(0, Math.min(rows.length - 1, at > i ? at - 1 : at)); };
    grip.addEventListener('pointerdown', e => { grip.setPointerCapture(e.pointerId); el.classList.add('sk-drag'); to = i; e.preventDefault(); });
    grip.addEventListener('pointermove', e => { if (to == null) return; to = over(e.clientY); [...el.parentNode.children].forEach((x, k) => x.classList.toggle('sk-drop', k === to && k !== i)); });
    const drop = () => { if (to == null) return; const t = to; to = null; el.classList.remove('sk-drag'); [...el.parentNode.children].forEach(x => x.classList.remove('sk-drop')); reorder(i, t); };
    grip.addEventListener('pointerup', drop); grip.addEventListener('pointercancel', () => { to = null; el.classList.remove('sk-drag'); });
    return el; };
  const timeline = h('div.st-card', { id: 'timeline' }, h('h2', { style: { marginTop: 0 } }, 'The timeline'), h('p.st-small.st-soft', { style: { marginTop: 0 } }, list.length > 1 ? 'Top to bottom is the order. Drag a piece by its handle, or tap Up and Down. The order changes who gets your cash first.' : 'One piece so far. Add another and the order starts to matter.'),
    h('div.sk-scale.st-small.st-soft', { 'aria-hidden': 'true' }, R.marks.map(y => h('span', {}, y === 0 ? 'Now' : `${y} years`))),
    h('ol.sk-pieces', {}, list.map(row)), h('p.st-small', { id: 'stacknote', role: 'status', style: { margin: '8px 0 0' } }, ui.note));

  const pairs = pairsWell(list.map(p => p.tool), site.tools);
  const pairCard = pairs.length ? h('div.st-card', { id: 'pairs' }, h('h2', { style: { marginTop: 0 } }, 'Pairs well with'),
    h('ul.sk-links', {}, pairs.map(x => h('li', {}, h('a.st-btn.slim', { href: x.tool.page }, x.tool.q), h('div.st-small.st-soft', { style: { marginTop: '4px' } }, `Also about ${x.shared.map(w => site.ioWords[w] ?? w).join(' and ')}.${x.tool.stack ? '' : ' It gives an answer to read beside your stack.'}`)))),
    h('p.st-small', { style: { margin: '10px 0 0' } }, h('a', { href: 'library.html' }, 'Browse all tools'))) : null;

  $('main').replaceChildren(h('div.st-card.hero', {}, h('h1', {}, 'My stack'), h('p', { style: { marginBottom: 0 } }, 'Your answers on one timeline, and what they add up to.')), slots, totals, check, timeline, ...[pairCard].filter(Boolean));
}
boot('stack', draw);
