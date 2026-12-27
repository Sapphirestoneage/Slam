// SPDX-License-Identifier: AGPL-3.0-only
// Tags on Budget lines (spec F100, F102, F103; Dec 27 2026): is it a need or a want, whose value is it, what does it serve.
//   lineTags        the three taps for one line, in its Details. The row itself stays as it was.
//   tagsSection     Budget, "Tag your lines": every line in one place, one question at a time, and the month by tag.
//   mattersPicker   what matters most to you: the short list the third question picks from, kept once in the plan.
// Formatting only: js/tags.js and js/math/tags.js work everything out. Every tag is optional, nothing is guessed, and
// an untagged line says so. No verdict on what anyone spends on. Every tap is undoable like any change.
import { h } from './dom.js';
import * as S from './staples.js';
import { land } from './arrive.js';
import { mattersOf, lineTagsOf } from '../tags.js';
import { TG_NEED, TG_WHOSE, TG_MATTERS, TG_MATTERS_TOP, TG_QUESTIONS, TG_WORD_MAX, tgOf, tgSame, tgTap, tgLeft, tgWord } from '../math/tags.js';
import { CATEGORIES, categoryName } from '../math/spending.js';
import { personLabels } from '../registry/couples.js';
import { money } from '../format.js';

const safe = f => { try { return f(); } catch (e) { console.error(e); return null; } };
const lines = n => `${n} ${n === 1 ? 'line' : 'lines'}`;
const TIPS = {
  need: 'A need is what you would still have to pay if money got tight. A want is what could stop and life still runs. Your call, line by line',
  whose: 'Who this spending matters to most. It is not who pays for it',
  serves: 'The one on your list of what matters most that this line is for',
};
// In a couple the first two are the two of you by name.
const whoseOptions = ctx => { const n = ctx.couple ? personLabels(ctx.store.doc) : {}; return TG_WHOSE.map(v => [v, n[v] ?? v]); };
// The list, plus the line's own word when it is no longer on it (it can then be taken off, never silently lost).
const servesOptions = (ctx, own = null) => { const list = mattersOf(ctx.store.doc); return own && !list.some(m => tgSame(m, own)) ? [...list, own] : list; };
const optionsFor = (ctx, q, own) => (q === 'need' ? TG_NEED : q === 'whose' ? whoseOptions(ctx) : servesOptions(ctx, own));
const nameOf = (ctx, q, id) => (q === 'whose' ? whoseOptions(ctx).find(o => o[0] === id)?.[1] ?? id : id);
// One line's answer to one question. A short list is taps; a longer one (a list typed in the spreadsheet) is a picker.
function tagControl(ctx, q, value, onChange, { label, key }) {
  const own = tgOf({ [q]: value }, q), options = optionsFor(ctx, q, own);
  const at = q === 'serves' && own ? options.find(o => tgSame(o, own)) ?? own : own;
  return options.length <= TG_MATTERS_TOP + 1 ? S.tapPick(options, at, onChange, { label, key }) : S.select(options, at, onChange, { label, hint: 'Not tagged', width: 200, key });
}

// ---------- what matters most to you ----------
// block: the caret this picker moves into once the list has a word (mattersBlock's id). It opens with it, so the first tap
// leaves the words where they are.
export function mattersPicker(ctx, { block = null } = {}) {
  const list = mattersOf(ctx.store.doc), full = list.length >= TG_MATTERS_TOP;
  const save = next => { if (block && !list.length) S.openBlock(`matters:${block}`); ctx.store.setDoc('profile', { whatMatters: next }); };
  const words = [...TG_MATTERS, ...list.filter(w => !TG_MATTERS.some(m => tgSame(m, w)))];
  const chip = w => { const i = list.findIndex(m => tgSame(m, w)), on = i >= 0;
    return h('button.pick', { type: 'button', 'aria-pressed': String(on), 'aria-label': on ? `${w}, number ${i + 1}` : w, 'data-focus': `matters:${w}`,
      onclick: () => (full && !on ? S.toast(`${TG_MATTERS_TOP} is the most: the few that matter most say more than a long list. Tap one to take it off first.`) : save(tgTap(list, w))) }, on ? `${i + 1}. ${w}` : w); };
  const add = v => { const w = tgWord(v); if (!w || list.some(m => tgSame(m, w))) return; if (full) { S.toast(`${TG_MATTERS_TOP} is the most. Tap one to take it off first.`); return; } save(tgTap(list, w)); };
  return h('div.stack.matters', { style: { gap: '8px' } },
    h('span', {}, h('strong', {}, 'What matters most to you?'), h('span.muted.small', {}, ` Tap up to ${TG_MATTERS_TOP}, most first. Not what should matter. What does.`)),
    h('div.picks', { role: 'group', 'aria-label': 'What matters most to you' }, words.map(chip)),
    h('div.row-line', { style: { gap: '8px' } }, S.textInput(null, add, { hint: 'Or your own word', width: 200, key: 'matters:own', tip: `Up to ${TG_WORD_MAX} letters` }),
      list.length ? h('span.muted.small', { role: 'status' }, `${list.length} picked. Tap one again to take it off.`) : null));
}
// The same list behind one small caret, wherever a line asks what it serves.
export const mattersBlock = (ctx, id) => S.moreBlock(`matters:${id}`, () => mattersPicker(ctx), { label: mattersOf(ctx.store.doc).length ? 'Change what matters most' : 'Pick what matters most' });

// ---------- one line's tags, in its Details ----------
export function lineTags(ctx, r, up) {
  const v = r.values, tap = (q, label) => tagControl(ctx, q, v[q] ?? null, x => up({ [q]: x }), { label: `${label}: ${r.name || 'this line'}`, key: `${r.id}:${q}` });
  return TG_QUESTIONS.map(([q, label]) => S.labelled(label, q !== 'serves' ? tap(q, label)
    : h('div.stack', { style: { gap: '4px' } }, servesOptions(ctx, tgOf(v, 'serves')).length ? tap(q, label) : null, mattersBlock(ctx, r.id)), { tip: TIPS[q] }));
}
export const lineTagsPanel = (ctx, r, up) => h('section.panel-sec.line-tags', {}, h('h3.has-tip', { title: 'Three tags, all optional. They change none of your numbers' }, 'What it is for'), h('div.stack', { style: { gap: '10px' } }, lineTags(ctx, r, up)));

// ---------- Budget: Tag your lines ----------
const UI = { q: 'need' }; // the question on screen: looking, not the plan
function tagAll(ctx, left, q, v, name) {
  ctx.store.transaction(`Tag ${lines(left.length)}`, () => { for (const l of left) ctx.store.update(l.id, { [q]: v }); });
  S.toast(`${lines(left.length)} tagged ${name}.`, { undo: () => ctx.store.undo() });
}
// The rest of a group in one go. It reaches only the lines with no tag yet, so it never writes over one you chose.
function restButton(ctx, group, mine, q) {
  const left = tgLeft(mine, q);
  if (left.length < 2) return null;
  const ask = e => S.popover(e.currentTarget, h('div.stack', { style: { gap: '8px' } }, h('strong', {}, `${group}: ${left.length === mine.length ? `all ${lines(left.length)}` : `the ${left.length} not tagged yet`}`),
    tagControl(ctx, q, null, v => { S.closePop(); if (v) tagAll(ctx, left, q, v, nameOf(ctx, q, v)); }, { label: `${group}, all of them`, key: `tagrest:${group}` })), { width: 320 });
  return S.button(left.length === mine.length ? `Tag all ${left.length}` : `Tag the other ${left.length}`, { size: 'small', onClick: ask });
}
const share = v => (v == null ? '–' : v > 0 && v < .005 ? '<1%' : `${Math.round(v * 100)}%`);
const barRow = (label, r, note = null) => h('div.tag-sum', { 'data-tag-total': r.id ?? 'none' }, h('span.tag-name', {}, label, note ? h('span.muted.small', {}, ` ${note}`) : null),
  h('span.pareto-bar', { 'aria-hidden': 'true' }, h('i', { style: { width: `${r.share ? Math.max(1, Math.round(r.share * 100)) : 0}%`, opacity: r.id == null ? .45 : 1 } })),
  h('span.num', {}, r.amt == null ? (r.n ? h('span.muted.small', {}, 'No amount yet') : '–') : money(r.amt)), h('span.muted.small.num', {}, share(r.share)));
function totalsOf(ctx, T, q) {
  const A = T[q];
  if (!A.tagged) return h('p', { style: { margin: 0 } }, h('strong', {}, `${lines(T.of)}, ${money(T.total - (T.debts ?? 0))} a month.`), ' None tagged yet.', T.debts == null ? null : ` Your debt payments, ${money(T.debts)} a month, count as needs with no tag.`);
  return h('div.tag-totals', {}, A.rows.map(r => barRow(nameOf(ctx, q, r.id), r, q === 'need' && r.id === 'Need' && T.debts != null ? `with ${money(T.debts)} of debt payments` : r.n === 0 ? 'no line yet' : r.listed === false ? 'not on your list now' : null)),
    A.none.n ? barRow('Not tagged', A.none, lines(A.none.n)) : null,
    q !== 'need' && T.debts != null ? barRow('Debt payments', { id: null, n: 1, amt: T.debts, share: T.debtShare }, 'nothing to tag') : null,
    T.loose > 0 ? barRow('On a group, with no line', { id: null, n: 1, amt: T.loose, share: T.looseShare }, T.looseGroups.map(g => g.name).join(', ')) : null);
}
// The payments to debts, said where they count: the ones with no payment on file, and why the Budget's total is another number.
export function owedNotes(app, owed) {
  const out = owed.unknown.map(d => h('p.small', { style: { margin: 0 } }, `Not counted: ${d.name} has no payment on file yet. `,
    d.type ? S.button('Add its payment', { size: 'small', onClick: () => land(app, d.type === 'Credit card' ? '#/net-worth/credit-cards' : '#/net-worth/debt', { id: d.id, field: 'payment', focus: `${d.id}:payment` }) }) : null));
  return [...out, ...owed.same.map(o => h('p.small', { style: { margin: 0 } }, `Your ${o.name} line looks like the payment on ${o.debt}, so ${money(o.amt)} is counted once here.`))];
}
const apartLine = T => (!T.apart ? null : h('p.small', { style: { margin: 0 } }, `Your Budget's total is ${money(T.budget)}, ${money(Math.abs(T.apart))} ${T.apart > 0 ? 'more' : 'less'} than here${T.owed.twice > 0 ? ': it counts that payment two times. Keep one of the two and they match' : ''}.`));
const payLine = (T, so = T.need.none.n > 0 || T.loose > 0 || T.owed.unknown.length > 0) => (!T.pay.ready ? null : h('p.small', { style: { margin: 0 } }, `${so ? 'So far, ' : ''}${[T.pay.need == null ? null : `${so ? 'needs' : 'Needs'} take ${share(T.pay.need)}`, T.pay.want == null ? null : `${so || T.pay.need != null ? 'wants' : 'Wants'} ${T.pay.need == null ? 'take ' : ''}${share(T.pay.want)}`].filter(Boolean).join(' and ')} of your take-home pay. The 50/30/20 budget draws its lines at ${share(T.pay.lines.need)} for needs and ${share(T.pay.lines.want)} for wants. Where rent is high, needs run past half for almost everyone.`));

function tagsBody(app, ctx) {
  const T = lineTagsOf(ctx.store.doc, ctx.metrics()), q = UI.q;
  if (!T.ready) return h('p.muted', { style: { margin: 0 } }, 'Add amounts to your Budget lines and they show up here to tag.');
  const groups = CATEGORIES.map(key => ({ key, name: categoryName(key), mine: T.lines.filter(l => l.key === key) })).filter(g => g.mine.length);
  const canTag = q !== 'serves' || T.matters.length > 0 || T.serves.tagged > 0;
  const lineRow = l => h('div.tag-line', { 'data-tag-line': l.id }, h('span.tag-name', {}, l.name), h('span.num', {}, l.amt == null ? h('span.muted.small', {}, 'No amount yet') : money(l.amt)),
    tagControl(ctx, q, l[q], v => ctx.store.update(l.id, { [q]: v }), { label: `${TG_QUESTIONS.find(x => x[0] === q)[1]}: ${l.name}`, key: `tag:${q}:${l.id}` }));
  const group = g => h('div.tag-group', { 'data-tag-group': g.key }, h('div.tag-head', {}, h('strong', {}, g.name), restButton(ctx, g.name, g.mine, q)), g.mine.map(lineRow));
  return h('div.stack', { style: { gap: '12px' } },
    h('p.muted.small', { style: { margin: 0 } }, 'Tap what fits and skip the rest. A tag changes none of your numbers: it shows where your money goes, sorted your way.'),
    h('div.row-line', { style: { gap: '8px' } }, S.toggle(TG_QUESTIONS.map(([k, , short]) => [k, short]), q, v => { UI.q = v ?? 'need'; ctx.refresh(); }, { label: 'Which tag' })),
    h('p.small', { style: { margin: 0 } }, `${TIPS[q]}.`),
    q === 'serves' ? (T.matters.length ? mattersBlock(ctx, 'budget') : mattersPicker(ctx, { block: 'budget' })) : null,
    canTag ? totalsOf(ctx, T, q) : null, q === 'need' ? payLine(T) : null, canTag ? [...owedNotes(app, T.owed), apartLine(T)] : null,
    canTag ? h('div.tag-lines', { 'data-q': q }, groups.map(group)) : null,
    h('div.row-line', { style: { gap: '8px' } }, S.button('Rank what to fund and what to remove', { size: 'small', iconName: 'right', tip: 'Plan, Goals: two lists made from these tags', onClick: () => land(app, '#/plan/goals', { focus: 'sec:goals:ranked' }) })),
    S.moreBlock('budget:tags:math', () => h('div.stack.small', { style: { gap: '4px' } },
      h('span', {}, `Each line's month (your share), added up by its tag${T.debts == null ? '' : `, and your debt payments`}: ${money(T.total)} in all. A line not tagged stays in the total and says so.`),
      T.blank ? h('span', {}, `${lines(T.blank)} with no amount yet: counted apart, never as $0.`) : null,
      T.loose > 0 ? h('span', {}, `${money(T.loose)} is typed on a group itself (${T.looseGroups.map(g => g.name).join(', ')}). Add lines under it to tag them.`) : null,
      T.debts == null ? null : h('span', {}, `Needs: ${T.need.rows[0].lines == null ? '' : `${money(T.need.rows[0].lines)} of lines tagged Need + `}${money(T.debts)} of debt payments = ${money(T.need.rows[0].amt)}. Debt payments: ${T.owed.rows.map(r => `${r.name} ${money(r.amt)}`).join(', ')}${T.owed.twice > 0 ? `, less ${money(T.owed.twice)} that is a Budget line too` : ''}. Each is the payment you have on Debt, not the minimum: a card you pay more on counts for what you pay. With no payment typed, a card counts at its minimum. A card you pay in full is not here: what you put on it is on your Budget already.`),
      h('span', {}, 'It is the Budget\'s own month. Money saved is not in it: that is not spending.'),
      h('span', {}, 'Needs and wants are the ones of the 50/30/20 budget: Elizabeth Warren and Amelia Warren Tyagi, All Your Worth. It works on take-home pay, and it counts the home payment and minimum debt payments as needs.')), { label: 'Show the math' }));
}
const tagsSum = ctx => { const el = h('span'), fill = () => { el.textContent = safe(() => { const T = lineTagsOf(ctx.store.doc, ctx.metrics()), [n, w] = T.need.rows;
  return !T.tagged ? 'Need or want, whose value, what it serves' : T.need.tagged ? `${[n.amt == null ? null : `${money(n.amt)} needs`, w.amt == null ? null : `${money(w.amt)} wants`].filter(Boolean).join(', ') || `${lines(T.need.tagged)} tagged`}${T.need.none.n ? `, ${lines(T.need.none.n)} not tagged` : ''}` : `${T.tagged} of ${lines(T.of)} tagged`; }) ?? ''; }; ctx.onRefresh(fill); fill(); return el; };
export const tagsSection = (app, ctx) => S.sec('budget:tags', { title: 'Tag your lines', summary: tagsSum(ctx), tip: 'Need or want, whose value it is, and what it serves: every line in one place' }, () => S.live(ctx, () => safe(() => tagsBody(app, ctx)) ?? h('span')));
