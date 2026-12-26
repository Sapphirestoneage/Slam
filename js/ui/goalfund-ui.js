// SPDX-License-Identifier: AGPL-3.0-only
// BL.4 (Dec 27 2026): Plan, Goals, "Goals your accounts are funding". A purpose tag on an account (Net worth, Assets,
// an account's Details, "What it's for") funds the goal of the same name. Formatting only: js/goalfund.js and
// js/math/goalfund.js work everything out.
import { h } from './dom.js';
import * as S from './staples.js';
import { goalFundingOf, goalFromTag } from '../goalfund.js';
import { money, pct } from '../format.js';
import { monthName } from '../month.js';

const safe = f => { try { return f(); } catch (e) { console.error(e); return null; } };
const when = d => (d ? monthName(d.slice(0, 7), 'short') : null);
const fromLine = g => g.from.map(f => `${f.account ?? 'An account'}${f.dollars == null ? '' : ` ${money(f.dollars)}`}`).join(' + ');

function body(app, ctx) {
  const F = goalFundingOf(ctx.visible(() => true), ctx.now());
  if (!F.ready) return h('div.stack', { style: { gap: '8px' } }, h('p.muted', { style: { margin: 0 } }, 'No account has a purpose tag yet. On an account, open Details, then "What it\'s for", and say what the money is for. A tag with the name of a goal here funds that goal.'),
    h('div', {}, S.button('Open Assets', { size: 'small', onClick: () => app.go('#/net-worth/assets') })));
  const goal = g => h('div.gf-row', { 'data-goal': g.id },
    h('span.gf-name', {}, h('strong', {}, g.name), h('span.muted.small', {}, `From ${fromLine(g)}`)),
    h('span.gf-bar', { role: 'img', 'aria-label': g.funded == null ? 'No share yet' : `${pct(g.funded)} funded` }, h('i', { style: { width: `${g.funded == null ? 0 : Math.min(100, Math.round(g.funded * 100))}%` } })),
    h('span.num', {}, g.saved == null ? h('span.muted', {}, 'Needs an amount on the tag') : g.target == null ? `${money(g.saved)} so far` : `${money(g.saved)} of ${money(g.target)}`),
    h('span.muted.small', {}, g.target == null ? 'Give the goal an amount to see the share' : [g.funded == null ? null : `${pct(g.funded)} funded`, g.monthly == null ? (g.left > 0 ? 'give it a date to see the monthly amount' : null) : g.left > 0 ? `${money(g.monthly)} a month gets it there by ${when(g.date)}` : 'all there'].filter(Boolean).join(' · ')));
  const add = t => { ctx.store.add('milestone', goalFromTag(t), { type: 'Custom' }); S.toast(`${t.name} is on your Goals. Its tag funds it.`); };
  const loose = t => h('div.gf-row.loose', { 'data-tag': t.name },
    h('span.gf-name', {}, h('strong', {}, t.name), h('span.muted.small', {}, `A tag on ${t.account ?? 'an account'}`)),
    h('span'), h('span.num', {}, t.dollars == null ? h('span.muted', {}, 'No amount yet') : t.target == null ? money(t.dollars) : `${money(t.dollars)} of ${money(t.target)}`),
    h('span', {}, S.button('Add to Goals', { size: 'small', iconName: 'plus', onClick: () => add(t) })));
  return h('div.stack', { style: { gap: '12px' } },
    F.goals.length ? h('div.stack', { style: { gap: '8px' } }, F.goals.map(goal)) : h('p.muted', { style: { margin: 0 } }, 'No goal here carries the name of a purpose tag yet.'),
    F.loose.length ? h('div.stack', { style: { gap: '8px' } }, h('div.muted.small', {}, 'Tagged money with no goal of that name yet'), F.loose.map(loose)) : null,
    S.moreBlock('goals:funding:math', () => h('div.stack.small', { style: { gap: '4px' } },
      h('span', {}, 'A purpose tag on an account funds the goal with the same name. Tags of that name on several accounts add up.'),
      ...F.goals.filter(g => g.saved != null).map(g => h('span', {}, `${g.name}: ${g.from.filter(f => f.dollars != null).length > 1 ? `${g.from.filter(f => f.dollars != null).map(f => money(f.dollars)).join(' + ')} = ${money(g.saved)}` : `${money(g.saved)} tagged`}${g.target != null ? `; ${money(g.saved)} ÷ ${money(g.target)} = ${pct(g.funded)}` : ''}${g.monthly != null && g.left > 0 ? `; ${money(g.left)} left ÷ ${Math.max(1, g.months)} ${g.months === 1 ? 'month' : 'months'} = ${money(g.monthly)} a month` : ''}.`)),
      h('span', {}, 'The price and the date are the goal\'s own; when the goal has none, the tag\'s are used. Renaming one of the two ends the match.')), { label: 'Show the math' }));
}
export const goalFundSection = (app, ctx) => S.sec('goals:funding', { title: 'Goals your accounts are funding',
  summary: safe(() => { const F = goalFundingOf(ctx.visible(() => true), ctx.now()); return !F.ready ? 'No purpose tags yet' : `${F.goals.length} funded by a tag${F.loose.length ? `, ${F.loose.length} tagged with no goal yet` : ''}`; }),
  tip: 'Money you tagged on an account for a purpose counts toward the goal of the same name' }, () => S.live(ctx, () => safe(() => body(app, ctx)) ?? h('span')));
