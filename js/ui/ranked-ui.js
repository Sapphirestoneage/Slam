// SPDX-License-Identifier: AGPL-3.0-only
// Plan, Goals, "Fund first, remove first" (spec F234; Dec 27 2026): two lists in your own order, moved with Up and Down.
// Formatting only: js/ranked.js and js/math/ranked.js put the rows in order and add them up, from the tags on the
// Budget's lines, the list of what matters most and the goals with a date. A what-comes-first list, not a plan: it
// changes no number. One move is one undo. No verdict on what anyone spends on.
import { h } from './dom.js';
import * as S from './staples.js';
import { land } from './arrive.js';
import { mattersBlock, mattersPicker, owedNotes } from './tags-ui.js';
import { rankedOf } from '../ranked.js';
import { rkMove, rkKeep, rkCoverWords } from '../math/ranked.js';
import { personLabels } from '../registry/couples.js';
import { money } from '../format.js';
import { monthName } from '../month.js';

const safe = f => { try { return f(); } catch (e) { console.error(e); return null; } };
const SHOWN = 8; // the rest of a longer list sits behind one tap
const UI = { said: '' }; // what the last move did, for a screen reader
const lines = n => `${n} ${n === 1 ? 'line' : 'lines'}`;
const join = list => list.filter(Boolean).join(' · ');
const read = ctx => rankedOf(ctx.store.doc, ctx.metrics(), ctx.visible(() => true), { now: ctx.now() });
const orWords = list => (list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} or ${list.at(-1)}`);

function fundNote(r) {
  if (r.kind === 'needs') return join([r.n ? `${lines(r.n)} tagged Need` : 'No line on your Budget is tagged Need yet', r.blank ? `${r.blank} with no amount yet` : null, r.debts == null ? null : `with ${money(r.debts)} of debt payments`, r.n ? 'always first' : null]);
  if (r.kind === 'matter') return r.n || r.nNeeds ? join([r.n ? `${lines(r.n)} on your Budget` : null, r.blank ? `${r.blank} with no amount yet` : null, r.inNeeds != null ? `${money(r.inNeeds)} ${r.amt != null ? 'more is' : 'is'} in your needs` : null]) : 'No line on your Budget serves it yet';
  const what = r.tag ? `Goal, a ${r.tag.toLowerCase()}` : 'Goal', by = r.date ? `by ${monthName(r.date, 'short')}` : null;
  if (r.target == null || !r.date) return `${join([what, by])} · add ${r.target == null ? (r.date ? 'an amount' : 'an amount and a date') : 'a date'} to see what it needs a month`;
  if (r.past) return `${what} · its date has passed: give it a new one to see what it needs a month`;
  return join([what, by, r.left === 0 ? 'all there' : `${money(r.left)} to go`, r.setAside ? 'already set aside in your month' : r.saved == null ? 'nothing saved for it is on file, so all of it is counted' : null]);
}
function cutNote(ctx, r) {
  const n = ctx.couple ? personLabels(ctx.store.doc) : {};
  const who = { Me: n.Me ?? null, Partner: n.Partner ?? 'your partner', Family: 'the family', Other: 'someone else' }[r.whose] ?? null;
  return join([r.cutting ? 'You marked it Try to cut' : null, r.serves ? `Serves ${r.serves}${r.listed ? '' : ', not on your list now'}` : 'No priority picked', who ? `matters to ${who}` : null]);
}

// One list: a number, the row and what it is, its month, and Up and Down. move is null for a row that stays put.
function listOf(id, title, rows, { note, head, move }) {
  const at = r => rows.indexOf(r), fixed = r => r.kind === 'needs', firstAt = rows.findIndex(r => !fixed(r));
  const btn = (r, step) => { const b = S.iconButton(step < 0 ? 'up' : 'down', `Move ${r.name} ${step < 0 ? 'up' : 'down'}`, () => move(r, step), { disabled: step < 0 ? at(r) === firstAt : at(r) === rows.length - 1 }); b.dataset.focus = `rk:${r.id}:${step < 0 ? 'up' : 'down'}`; return b; };
  const row = r => h('div.rk-row', { 'data-rk': r.id }, h('span.rk-n.muted', {}, String(at(r) + 1)), h('span.rk-name', {}, h('strong', {}, r.name), h('span.muted.small', {}, note(r))),
    h('span.num', {}, r.amt == null ? h('span.muted', {}, '–') : money(r.amt)), h('span.rk-move', {}, fixed(r) ? null : [btn(r, -1), btn(r, 1)]));
  const more = rows.length > SHOWN + 1 ? rows.slice(SHOWN) : []; // never a fold over one row
  return h('div.rk-list', { 'data-rk-list': id }, h('div.rk-head', {}, h('h3', {}, title), h('span.muted.small.num', {}, head)), rows.slice(0, rows.length - more.length).map(row),
    more.length ? S.moreBlock(`goals:ranked:${id}`, () => h('div', {}, more.map(row)), { label: `Show the other ${more.length}` }) : null);
}
function mover(ctx, R, id) {
  return (r, step) => {
    const next = rkMove(R[id].rows, r.id, step);
    if (!next) return;
    const kept = ctx.store.doc.settings?.ranked ?? {}, order = rkKeep(next), was = R.matters.join();
    UI.said = `${r.name} is now number ${next.findIndex(x => x.id === r.id) + (id === 'fund' ? 2 : 1)}.`;
    ctx.store.transaction(`Move ${r.name} ${step < 0 ? 'up' : 'down'}`, () => {
      ctx.store.setDoc('settings', { ranked: id === 'fund' ? { fund: order.fund, remove: kept.remove ?? null } : { fund: kept.fund ?? null, remove: next.map(x => x.id) } });
      if (id === 'fund' && order.matters.join() !== was) ctx.store.setDoc('profile', { whatMatters: order.matters }); // one list of what matters most, one order
    });
    // At either end the button pressed can go no further: the other one of the same row takes the keyboard.
    requestAnimationFrame(() => { const el = document.querySelector(`[data-focus="${CSS.escape(`rk:${r.id}:${step < 0 ? 'up' : 'down'}`)}"]`); if (el?.disabled) document.querySelector(`[data-focus="${CSS.escape(`rk:${r.id}:${step < 0 ? 'down' : 'up'}`)}"]`)?.focus({ preventScroll: true }); });
  };
}

function body(app, ctx) {
  const R = read(ctx), tagLines = () => S.button('Tag your lines', { size: 'small', iconName: 'right', tip: 'Cash flow, Budget: need or want, whose value, what it serves', onClick: () => land(app, '#/cash-flow/budget', { focus: 'sec:budget:tags' }) });
  if (!R.ready) return h('div.stack', { style: { gap: '12px' } }, h('p.muted', { style: { margin: 0 } }, 'Two short lists in your own order: what to fund first and what to remove first. Start with what matters most to you. Then tag your Budget lines, or give a milestone a date and an amount.'), mattersPicker(ctx, { block: 'goals' }), h('div', {}, tagLines()));
  const O = R.remove.out, words = rkCoverWords(R.cover, money), C = R.cover;
  const left = [O.needs ? `${O.needs} ${O.needs === 1 ? 'need' : 'needs'}` : null, O.keep ? `${lines(O.keep)} you marked Keep` : null, O.untagged ? `${lines(O.untagged)} not tagged${O.untaggedAmt != null ? ` (${money(O.untaggedAmt)} a month)` : ''}` : null, O.blank ? `${O.blank} with no amount yet` : null].filter(Boolean);
  return h('div.stack', { style: { gap: '14px' } },
    h('p.muted.small', { style: { margin: 0 } }, 'Made from the tags on your Budget and your goals with a date. Move a row up or down: the order is yours. It changes none of your numbers.'),
    R.matters.length ? mattersBlock(ctx, 'goals') : mattersPicker(ctx, { block: 'goals' }),
    listOf('fund', 'Fund first', R.fund.rows, { note: fundNote, head: 'Needs a month', move: mover(ctx, R, 'fund') }), owedNotes(app, R.owed),
    words ? h('p.rk-cover', { style: { margin: 0, fontWeight: 600 } }, words) : null,
    R.remove.rows.length ? listOf('remove', 'Remove first', R.remove.rows, { note: r => cutNote(ctx, r), head: 'Frees a month', move: mover(ctx, R, 'remove') }) : h('div.rk-list', {}, h('div.rk-head', {}, h('h3', {}, 'Remove first')), h('p.muted', { style: { margin: 0 } }, 'Nothing yet. A line tagged Want, or marked Try to cut, shows up here with what it frees a month.')),
    left.length ? h('p.muted.small', { style: { margin: 0 } }, `Not on this list: ${left.join(', ')}.`) : null,
    R.facts.empty.length && R.lines ? h('p.small', { style: { margin: 0 } }, `Nothing on your Budget serves ${orWords(R.facts.empty)} yet. That can be fine: not everything that matters costs money.`) : null,
    R.facts.wants ? h('p.small', { style: { margin: 0 } }, `${R.facts.wants} ${R.facts.wants === 1 ? 'want has' : 'wants have'} no priority picked${R.facts.wantsAmt != null ? ` (${money(R.facts.wantsAmt)} a month)` : ''}.`) : null,
    h('div.row-line', { style: { gap: '8px', flexWrap: 'wrap' } }, tagLines(), S.button('Where the next dollar goes', { size: 'small', iconName: 'right', tip: 'Plan, FOO: a cushion, heavy debt, the match and saving for later, in order', onClick: () => app.go('#/plan/foo') }),
      R.kept ? S.button("Put back in SLAM's order", { size: 'small', iconName: 'undo', onClick: () => { ctx.store.setDoc('settings', { ranked: null }); S.toast("Both lists are back in SLAM's order.", { undo: () => ctx.store.undo() }); } }) : null),
    h('span.sr', { role: 'status', 'aria-live': 'polite' }, UI.said),
    S.moreBlock('goals:ranked:math', () => h('div.stack.small', { style: { gap: '4px' } },
      h('span', {}, 'What a row needs: a Budget line\'s own month (your share), or what is still to go on a goal ÷ the months to its date. Your needs hold your debt payments too: the home payment and the payment on every other debt. A line that serves a priority and is a need is counted once, in your needs.'),
      C.ready && C.need > 0 ? h('span', {}, `Goals with a date not set aside yet: ${money(C.need)} a month. Left in your month: ${money(C.surplus)}. ${C.gap > 0 ? `Still to find: ${money(C.gap)}.` : 'Nothing more to find.'}`) : null,
      R.remove.rows.length ? h('span', {}, `Remove first, added up from the top: ${R.remove.rows.slice(0, 8).map(r => money(r.running)).join(', ')}${R.remove.rows.length > 8 ? ', and on' : ''}.`) : null,
      h('span', {}, 'The order it starts in: your needs, goals you called a need, what matters most to you in your order, goals you want by date, wishes. Planners rank goals as needs, wants and wishes.'),
      h('span', {}, 'Remove first starts with what you marked Try to cut, then wants with no priority picked, then the priority lowest on your list. The largest comes first: fewer changes for the same money.'),
      h('span', {}, 'What is left in your month can be used once: what goes to a goal does not also pay a debt or get invested. Plan, FOO has that order.')), { label: 'Show the math' }));
}
const summary = ctx => { const el = h('span'), fill = () => { el.textContent = safe(() => { const R = read(ctx), first = R.fund.rows.find(r => r.kind !== 'needs');
  return !R.ready ? 'Two short lists in your own order' : join([first ? `After your needs: ${first.name}` : null, R.remove.rows.length ? `${lines(R.remove.rows.length)} could free ${money(R.remove.total)} a month` : null]) || 'Your needs come first'; }) ?? ''; }; ctx.onRefresh(fill); fill(); return el; };
export const rankedSection = (app, ctx) => S.sec('goals:ranked', { title: 'Fund first, remove first', summary: summary(ctx), tip: 'What comes first when there is more money, and what goes first when there is less' }, () => S.live(ctx, () => safe(() => body(app, ctx)) ?? h('span')));
