// SPDX-License-Identifier: AGPL-3.0-only
// The three statements (net worth, monthly cash flow, key dates) and "which date do you want to be more sure about?",
// which ranks the guesses that move that date. Numbers come from math/; this file only lays them out.
import { h, btn, chip, bar, mount, math } from '../ui.js?v=8d16545a';
import * as store from '../store.js?v=8d16545a';
import { DEBT_KINDS, ACCOUNT_KINDS, GONE } from '../math/rules.js?v=8d16545a';
import { takeHome, leftOver, netWorth, minimums, realDebts, business, couple } from '../math/picture.js?v=8d16545a';
import { retirement } from '../math/retire.js?v=8d16545a';
import { debtPlan, nextMoves } from '../math/moves.js?v=8d16545a';
import { rankFor } from '../math/sharpen.js?v=8d16545a';
import { steps } from '../flow.js?v=8d16545a';
import { labelOf } from '../math/flow.js?v=8d16545a';
import { money, monthYear, addMonths } from '../math/fmt.js?v=8d16545a';

const line = (label, amt, cls = '') => h('li', { class: cls }, h('span', {}, label), h('strong', {}, money(amt)));
let picked = null;

export function statements(root, go, data) {
  const p = store.get(), now = new Date();
  const accts = (p.accounts || []).filter(x => !x.biz && !GONE.includes(x.status) && typeof x.bal === 'number');
  const debts = realDebts(p), biz = business(p), nw = netWorth(p);
  const groups = [['cash', 'Cash'], ['retire', 'Retirement'], ['invest', 'Investments'], ['home', 'Home']];
  const plan = debtPlan(p, now), ret = retirement(p);
  const when = m => (m == null ? 'not in view' : monthYear(addMonths(now, m)));
  const debtMonths = id => (q, n) => debtPlan(q, n).debts.find(d => d.id === id)?.doneAt ?? null;
  const dates = [
    ...debts.filter(d => !d.pif).map(d => ({ id: d.id, label: `${labelOf(d)} paid off`, m: plan.debts.find(x => x.id === d.id)?.doneAt, metric: debtMonths(d.id) })),
    debts.length ? { id: 'debtfree', label: 'Debt free', m: plan.months, metric: (q, n) => debtPlan(q, n).months } : null,
    ...nextMoves(p, now, 9).filter(m => ['littlee', 'bige'].includes(m.id) && m.date).map(m => ({ id: m.id, label: m.id === 'littlee' ? 'Little e full' : 'Big e full', m: Math.round((m.date - now) / 2.63e9), metric: (q, n) => { const x = nextMoves(q, n, 9).find(y => y.id === m.id)?.date; return x ? Math.round((x - n) / 2.63e9) : null; } })),
    ret.fiAge != null ? { id: 'fi', label: 'Work optional (FI)', m: Math.round((ret.fiAge - p.a.age) * 12), metric: q => { const r = retirement(q); return r.fiAge == null ? null : Math.round((r.fiAge - q.a.age) * 12); } } : null,
  ].filter(Boolean);
  const chosen = dates.find(d => d.id === picked);
  const ranked = chosen ? rankFor(p, chosen.metric, now) : [];

  mount(root, bar('Your statements', () => go('plan')), h('main', { class: 'plan' },
    h('section', { class: 'card' }, h('h2', {}, 'Net worth'),
      h('ul', { class: 'list stmt' },
        h('li', { class: 'head' }, h('span', {}, 'What you have')),
        groups.map(([b, name]) => { const xs = accts.filter(x => (ACCOUNT_KINDS[x.kind] ?? {}).bucket === b); return xs.length ? [h('li', { class: 'sub' }, h('span', {}, name)), xs.map(x => line(labelOf(x), x.bal))] : null; }),
        biz.any ? line('Your business (what it has minus what it owes)', biz.net) : null,
        h('li', { class: 'head' }, h('span', {}, 'What you owe')),
        debts.map(d => line(labelOf(d), -d.bal)),
        line('Net worth', nw.v, 'total')), math(nw.how)),
    h('section', { class: 'card' }, h('h2', {}, 'Cash flow, a month'),
      h('ul', { class: 'list stmt' },
        line(couple(p) ? 'Take-home pay (both of you)' : 'Take-home pay', takeHome(p).v),
        [['spend_home', 'Home'], ['spend_food', 'Food'], ['spend_move', 'Getting around'], ['spend_bills', 'Bills and subscriptions'], ['spend_fun', 'Fun and everything else']].map(([k, l]) => line(l, -(p.a[k] ?? 0))),
        line('Debt minimums', -(minimums(p).v ?? 0)),
        line('Left over', leftOver(p).v, 'total')), math(leftOver(p).how)),
    h('section', { class: 'card' }, h('h2', {}, 'Key dates'),
      h('ul', { class: 'list stmt' }, dates.map(d => h('li', {}, h('span', {}, d.label), h('strong', {}, when(d.m))))),
      h('h2', {}, 'Which date do you want to be more sure about?'),
      h('div', { class: 'chips wrap' }, dates.map(d => chip(d.label, null, picked === d.id, () => { picked = picked === d.id ? null : d.id; statements(root, go, data); }))),
      chosen ? (ranked.length
        ? h('ul', { class: 'list' }, ranked.slice(0, 5).map(g => h('li', {},
            h('div', {}, h('strong', {}, g.item ? `${g.field === 'rate' ? 'Rate on' : 'Balance of'} ${labelOf(g.item)}` : steps(p, data).find(s => s.key === g.key)?.ask ?? g.key), h('small', {}, `Can move "${chosen.label}" by up to ${Math.round(g.swing)} ${Math.round(g.swing) === 1 ? 'month' : 'months'}`)),
            btn('Make it exact', () => go(g.item ? `q/${g.path[0]}?from=plan` : `q/${g.key}?from=plan`), 'ghost small'))))
        : h('p', { class: 'muted' }, 'None of your guesses moves this date. It is as sure as your numbers.')) : null),
    btn('Back to my plan', () => go('plan'), 'ghost wide')));
}
