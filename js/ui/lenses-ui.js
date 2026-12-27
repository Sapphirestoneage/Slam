// SPDX-License-Identifier: AGPL-3.0-only
// Lenses on the planner's screens (SLAM-APP-ALL-1, sitting 3, Dec 27 2026): other ways to look at numbers the plan
// already has. Budget: "Life Pyramid" (a month of spending by level, as a pyramid of bars).
// Formatting only: js/lenses.js and js/math/lenses.js work everything out. No red, no verdict words; every choice is a
// tap, kept in settings.lenses (undoable like any change).
import { h } from './dom.js';
import * as S from './staples.js';
import { lensChoicesOf, pyramidOf } from '../lenses.js';
import { LN_PYRAMID, LN_PYRAMID_WORDS } from '../math/lenses.js';
import { money, pct } from '../format.js';

const safe = f => { try { return f(); } catch (e) { console.error(e); return null; } };
const setChoice = (ctx, patch) => ctx.store.setDoc('settings', { lenses: { ...lensChoicesOf(ctx.store.doc), ...patch } });

// ---------- Budget: the Life Pyramid ----------
function pyramidBody(ctx) {
  const P = pyramidOf(ctx.store.doc, ctx.metrics()), ch = lensChoicesOf(ctx.store.doc);
  if (!P.of) return h('p.muted', { style: { margin: 0 } }, 'Add amounts to your Budget lines and each category shows up here on its level.');
  const place = (cat, v) => { const c = { ...(ch.pyramid ?? {}) }; if (v == null) delete c[cat]; else c[cat] = v; setChoice(ctx, { pyramid: c }); };
  // The picture: Purpose on top, Basics at the base. Each bar is as wide as its share of the month.
  const bars = [...P.levels].reverse().map(l => h('div.pyr-row', { 'data-level': l.id },
    h('span.pyr-name', {}, l.label, h('span.muted.small', {}, LN_PYRAMID_WORDS[l.id])),
    h('span.pyr-bar', { 'aria-hidden': 'true' }, h('i', { style: { width: `${l.share ? Math.max(2, Math.round(l.share * 100)) : 0}%` } })),
    h('span.num', {}, money(l.amt)), h('span.muted.small.num', {}, l.share == null ? '–' : pct(l.share))));
  const rows = P.cats.map(c => h('div.pyr-cat', { 'data-cat': c.cat }, h('span.curve-name', {}, c.cat, c.at && !c.own ? h('span.tag.guess', { style: { marginLeft: '8px' }, title: 'Where this kind of spending often sits. Tap a level to make it yours' }, 'A start') : null), h('span.num', {}, money(c.amt)),
    S.tapPick(LN_PYRAMID, c.at, v => place(c.cat, v), { label: `${c.cat} on the pyramid`, clearable: c.own })));
  return h('div.stack', { style: { gap: '12px' } },
    h('p.muted.small', { style: { margin: 0 } }, 'A month of your spending by what it is for. The base pays for the basics; each level up is further from getting by. There is no right shape: it shows where your money lives this season.'),
    P.ready ? h('div.stack.pyr-rows', { role: 'img', 'aria-label': `Your month by level: ${P.levels.map(l => `${l.label} ${money(l.amt)}`).join(', ')}`, style: { gap: '6px' } }, bars) : h('p.muted', { style: { margin: 0 } }, `This needs ${P.need}.`),
    P.ready ? h('p', { style: { margin: 0 } }, `${pct(P.base)} of what you placed is the base, and ${money(P.above)} a month goes to your people, growth and purpose.`, P.unplaced > 0 ? ` ${money(P.unplaced)} a month is not on a level yet.` : '') : null,
    S.moreBlock('budget:pyramid:place', () => h('div.stack.pyr-cats', { style: { gap: '8px' } },
      h('p.muted.small', { style: { margin: 0 } }, `${P.own} of ${P.of} placed by you. The rest start where that kind of spending often sits (marked A start), or wait for your tap.`), rows), { label: 'Move a category to another level' }),
    S.moreBlock('budget:pyramid:math', () => h('div.stack.small', { style: { gap: '4px' } },
      h('span', {}, 'Each Budget category\'s month (your share), added up by the level it sits on. A level\'s share is its month ÷ all the spending that is on a level.'),
      P.ready ? h('span', {}, P.levels.map(l => `${l.label} ${money(l.amt)}`).join(' + ') + ` = ${money(P.placedTotal)}.`) : null,
      h('span', {}, 'Payments to a debt and money saved are not spending, so they are not in it.'),
      h('span', {}, 'The five levels are the Money Pyramid\'s, after Abraham Maslow\'s pyramid of needs (1943), used as a loose picture. Where a category starts is SLAM\'s own starting guess; your tap replaces it.')), { label: 'Show the math' }));
}
// The one line beside the title follows every change (the tester's minor 6: it kept "100.0%" until a reload).
const pyramidSum = ctx => { const el = h('span'), fill = () => { el.textContent = safe(() => { const P = pyramidOf(ctx.store.doc, ctx.metrics()); return P.ready ? `${pct(P.base)} on the basics, ${money(P.above)} a month above safety` : ''; }) ?? ''; }; ctx.onRefresh(fill); fill(); return el; };
export const pyramidSection = ctx => S.sec('budget:pyramid', { title: 'Life Pyramid', summary: pyramidSum(ctx), tip: 'Your spending by level: basics, safety, belonging, growth, purpose' }, () => S.live(ctx, () => pyramidBody(ctx)));
