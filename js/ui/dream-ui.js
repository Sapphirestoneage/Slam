// SPDX-License-Identifier: AGPL-3.0-only
// Plan, Goals, "Best case" (spec F235; Dec 27 2026): the life you would live if money were settled, in your own words,
// with a rough cost a month, and what that cost asks of the plan you have. Formatting only: js/lifetime/goals.js puts it
// on the lifetime engine and js/math/lifechange.js says the difference. Kept in the plan (profile.dreamLife); a what-if:
// no other screen counts it. The cost is a tap (from what the plan counts now) or a box. No red, no verdict words.
import { h } from './dom.js';
import * as S from './staples.js';
import { money } from '../format.js';
import { dreamLifeChange } from '../lifetime/goals.js';
import { lcDreamWords } from '../math/lifechange.js';

const of = doc => doc.profile?.dreamLife ?? {};
const big = v => money(Math.round(v));
const line = (t, cls = 'p.small') => (t ? h(cls, { style: { margin: 0 } }, t) : null);

// The engine runs only while the section is open. top: the FI date at the top of Goals ({ rate, age }), or null.
export function dreamSection(ctx, { top = null } = {}) {
  const now = of(ctx.store.doc), save = patch => ctx.store.setDoc('profile', { dreamLife: { ...of(ctx.store.doc), ...patch } });
  return S.sec('goals:dream', { title: 'Best case', area: 'goals', tip: 'The life you would live if money were settled, and what it asks of this plan',
    summary: now.cost > 0 ? `${big(now.cost)} a month` : now.text ? 'In your words, no cost yet' : 'The life you would live, and what it asks of your plan' }, () => {
    let R = null;
    try { R = dreamLifeChange(ctx.store.doc, ctx.ref, ctx.metrics(), { now: ctx.now() }); } catch (e) { console.error(e); R = null; }
    const text = h('textarea.notes-box', { rows: 3, placeholder: 'Your own words', 'aria-label': 'Your best case, in your own words', 'data-focus': 'dream:text', onchange: e => save({ text: e.target.value.trim() || null }) }, now.text ?? '');
    const picks = R?.picks ?? [], W = R?.ready ? lcDreamWords(R, big, { top, month: R.month }) : null;
    return h('div.stack.dream', { style: { gap: '12px', maxWidth: '900px' } },
      S.labelled('If money were settled, how would you live?', text, { note: 'Where you live, who is there, what a normal week looks like.' }),
      S.labelled('What a month of that life costs, roughly', h('div.row-line', { style: { gap: '8px', flexWrap: 'wrap' } },
        picks.length ? S.tapPick(picks.map(v => [v, big(v)]), now.cost ?? null, v => save({ cost: v }), { label: 'What a month of that life costs', key: 'dream:picks' }) : null,
        S.moneyInput(picks.includes(now.cost) ? null : now.cost ?? null, v => save({ cost: v }), { hint: picks.length ? 'Another amount' : 'Rough cost', cents: false, key: 'dream:cost', width: 172 })),
      { note: `The whole month, in today's dollars.${R?.monthly ? ` Your plan counts ${big(R.monthly)} a month ${R.retired ? 'now' : 'once work stops'}: the taps are a quarter more, half more and double.` : ''}` }),
      h('div.small', {}, h('a', { href: 'dreamline.html' }, 'Not sure? Add it up, one piece at a time')),
      !R ? line('This could not be worked out from what is on file.', 'p.muted')
        : R.needs.length ? h('p', { style: { margin: 0 } }, 'To see what it asks of your plan: ', S.needLinks(ctx, R.needs))
          : !W ? line('Add a rough cost to see what it asks of your plan. A guess is fine.', 'p.muted')
            : [h('p', { id: 'dream-lead', style: { margin: 0, fontWeight: 700 }, 'aria-live': 'polite' }, W.lead), line(W.gap), line(W.keep), line(R.left), line(`A what-if. It is kept here and changes nothing else in your plan. ${W.basis}`, 'p.muted.small'),
              S.moreBlock('goals:dream:math', () => h('div.stack.small', { style: { gap: '4px' } }, [...W.math, ...R.notes].map(t => h('span', {}, t))), { label: 'Show the math' })]);
  });
}
