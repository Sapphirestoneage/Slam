// SPDX-License-Identifier: AGPL-3.0-only
// The life simulator on Plan › Goals (spec F233; an expected inheritance, spec F210, is one of its events).
// Formatting only: js/math/lifesim.js turns each event into the projection's own events and the one engine
// (js/math/projection.js) walks the plan again. Tap over type: a kind, a year, an amount are taps; a box takes
// any other amount. Order is Earlier / Later buttons (a tap, in place of a drag). Kept in settings.lifeSim, apart
// from the plan: nothing here is counted anywhere else. No red, no verdict words.
import { h } from './dom.js';
import * as S from './staples.js';
import { money } from '../format.js';
import { LS_KINDS, LS_YEARS, LS_MAX, LS_DIR_WORDS, lsKind, lsOrdered, lsMove, lsStep, lsRun, lsWords } from '../math/lifesim.js';

export const lifeSimOf = doc => (Array.isArray(doc.settings?.lifeSim?.blocks) ? doc.settings.lifeSim.blocks : []);
const save = (ctx, blocks) => ctx.store.setDoc('settings', { lifeSim: { blocks } });
const big = v => money(Math.round(v));

function blockCard(ctx, b, row, at, n) {
  const K = lsKind(b.kind), all = lifeSimOf(ctx.store.doc);
  const put = patch => save(ctx, all.map(x => (x.id === b.id ? { ...x, ...patch } : x)));
  const amount = (key, [, label, picks]) => h('div.stack.small', { style: { gap: '4px' } }, h('span.label', {}, label),
    h('div.row-line', { style: { gap: '8px', flexWrap: 'wrap' } }, S.tapPick(picks.map(v => [v, big(v)]), b[key] ?? null, v => put({ [key]: v }), { label }),
      S.moneyInput(picks.includes(b[key]) ? null : b[key] ?? null, v => put({ [key]: v }), { hint: 'Another amount', cents: false, key: `ls:${b.id}:${key}`, width: 150 })));
  return h('div.card.ls-block', { 'data-ls': b.id, style: { padding: '12px' } },
    h('div.row-line', { style: { gap: '10px', flexWrap: 'wrap', alignItems: 'baseline' } }, h('strong', {}, `${at + 1}. ${K.label}`), h('span.ls-moved', { style: { fontWeight: 700 } }, row?.text ?? ''),
      h('span.spacer'),
      // Earlier and Later move this event's own year one step (tester's N14: no other event moves)
      S.button('Earlier', { size: 'small', disabled: lsStep(b, -1) == null, tip: lsStep(b, -1) == null ? null : `${K.label} to year ${lsStep(b, -1)}`, onClick: () => save(ctx, lsMove(all, b.id, -1)) }),
      S.button('Later', { size: 'small', disabled: lsStep(b, 1) == null, tip: lsStep(b, 1) == null ? null : `${K.label} to year ${lsStep(b, 1)}`, onClick: () => save(ctx, lsMove(all, b.id, 1)) }),
      S.button('Remove', { size: 'small', onClick: () => save(ctx, all.filter(x => x.id !== b.id)) })),
    K.note ? h('p.muted.small', { style: { margin: '4px 0 0' } }, K.note) : null,
    h('div.stack', { style: { gap: '10px', marginTop: '8px' } },
      h('div.stack.small', { style: { gap: '4px' } }, h('span.label', {}, 'When, in years from now'), S.tapPick(LS_YEARS.map(y => [y, String(y)]), b.year ?? null, v => put({ year: v }), { label: `${K.label}: years from now` })),
      K.once ? amount('once', K.once) : null,
      K.monthly ? amount('monthly', K.monthly) : null,
      K.monthly && K.dirs ? h('div.stack.small', { style: { gap: '4px' } }, h('span.label', {}, 'Which way'), S.tapPick(K.dirs.map(d => [d, LS_DIR_WORDS[d]]), b.dir ?? null, v => put({ dir: v }), { label: `${K.label}: which way` })) : null,
      K.monthly && Array.isArray(K.months) && !K.fixed ? h('div.stack.small', { style: { gap: '4px' } }, h('span.label', {}, 'For how long'),
        S.tapPick(K.months.map(mo => [mo, mo % 12 ? `${mo} months` : `${mo / 12} ${mo === 12 ? 'year' : 'years'}`]), b.months ?? null, v => put({ months: v }), { label: `${K.label}: for how long` })) : null,
      K.fixed ? h('span.muted.small', {}, 'Counted for 18 years.') : null,
      row?.parts?.length ? h('span.muted.small', {}, `${row.parts.join('. ')}.`) : null));
}

// project: the engine's walk, handed in by the caller (js/ui/plan-projection.js: off since Dec 27 2026, so Plan does
// not draw this section). This file imports no engine.
export function lifeSimSection(ctx, project) {
  const blocks = lifeSimOf(ctx.store.doc), n = blocks.length;
  return S.sec('goals:lifesim', { title: 'Life simulator', area: 'goals', summary: n ? `${n} ${n === 1 ? 'event' : 'events'} tried` : 'Pick life events and see the date work is optional move' }, () => {
    let R = null;
    try { R = lsRun(ctx.store.doc, ctx.ref, blocks, { project, now: ctx.now(), m: ctx.metrics() }); } catch { R = null; }
    if (!R) return h('p.muted', { style: { margin: 0 } }, 'This needs your pay, your spending and your age first. Add them on Home.');
    const W = lsWords(R, big), order = lsOrdered(blocks), rowOf = id => W.rows.find(r => r.id === id);
    const add = kind => save(ctx, [...blocks, { id: `ls${Date.now().toString(36)}${blocks.length}`, kind, year: null }]);
    return h('div.stack.lifesim', { style: { gap: '12px' } },
      h('p', { style: { margin: 0, fontWeight: 700 }, 'aria-live': 'polite', id: 'ls-lead' }, W.lead),
      W.sum ? h('p.small.ls-sum', { style: { margin: 0 } }, W.sum) : null,
      h('p.muted.small', { style: { margin: 0 } }, 'A what-if. Nothing here changes your plan or any other screen.'),
      ...order.map((b, i) => blockCard(ctx, b, rowOf(b.id), i, order.length)),
      n >= LS_MAX ? h('p.muted.small', { style: { margin: 0 } }, `${LS_MAX} events at once is the most. Remove one to add another.`)
        : h('div.stack.small', { style: { gap: '6px' } }, h('span.label', {}, 'Add an event'), h('div.row-line.ls-grid', { style: { gap: '8px', flexWrap: 'wrap' } }, LS_KINDS.map(k => S.button(k.label, { size: 'small', iconName: 'plus', onClick: () => add(k.id) })))),
      S.moreBlock('goals:lifesim:math', () => h('div.stack.small', { style: { gap: '4px' } }, W.math.map(t => h('span', {}, t))), { label: 'Show the math' }));
  });
}
