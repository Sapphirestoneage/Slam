// SPDX-License-Identifier: AGPL-3.0-only
// One question per screen, drawn from data/questions.json. Tap a chip and it moves on; type a number if you know it.
import { h, btn, chip, info, bar, mount } from '../ui.js';
import * as store from '../store.js';
import { steps, chipsOf, nextOpen, progress, syncDebts } from '../flow.js';
import { money } from '../math/fmt.js';

export function ask(root, data, key, go, from) {
  const p = store.get(), list = steps(p, data), step = list.find(s => s.key === key);
  if (!step) return go('plan');
  const i = list.indexOf(step), pr = progress(p, data, key);
  const back = () => (from === 'plan' ? go('plan') : i > 0 ? go(`q/${list[i - 1].key}`) : go('start'));
  const next = () => {
    if (from === 'plan') return go('plan');
    const n = nextOpen(store.get(), data, key);
    go(n ? `q/${n.key}` : 'plan');
  };
  const done = (v, st) => { store.answer(step.key, v, st); next(); };

  const body = { pick, multi, debts, amount, rate: amount }[step.q.type](step, p, done, next);
  mount(root,
    bar(`Step ${pr.roundNo} of ${pr.rounds}`, back, h('span', { class: 'muted small' }, `${pr.left} left`)),
    h('div', { class: 'meter', role: 'progressbar', 'aria-valuenow': pr.roundNo, 'aria-valuemax': pr.rounds }, h('i', { style: `width:${(100 * (pr.roundNo - 1 + pr.at / pr.of)) / pr.rounds}%` })),
    h('main', { class: 'ask' },
      h('div', { class: 'label' }, `${pr.round.title} · ${pr.at} of ${pr.of}`),
      h('div', { class: 'qrow' }, h('h1', {}, step.ask), info(step.q.i)),
      body,
      h('p', { class: 'foot' }, btn(from === 'plan' ? 'Back to my plan' : "Stop here, I'll come back", () => go(store.get().started ? 'plan' : 'start'), 'link'))));
}

function pick(step, p, done) {
  const cur = p.a[step.key];
  return h('div', { class: 'chips col' }, step.q.options.map(([v, label, sub]) => chip(label, sub, cur === v, () => done(v))));
}

function multi(step, p, done) {
  let picked = [...(p.a[step.key] || [])];
  const wrap = h('div');
  const draw = () => wrap.replaceChildren(
    h('div', { class: 'chips col' }, step.q.options.map(([v, label, sub]) => chip(label, sub, picked.includes(v), () => {
      picked = v === 'none' ? ['none'] : picked.includes(v) ? picked.filter(x => x !== v) : [...picked.filter(x => x !== 'none'), v];
      draw();
    }))),
    btn('Next', () => done(picked), 'primary wide', { disabled: picked.length ? null : true }));
  draw();
  return wrap;
}

// Debts: pick the kinds, and add a second one of a kind when you have two.
function debts(step, p, _done, next) {
  let picked = [...(p.a.debt_kinds || [])];
  const counts = {};
  for (const d of p.debts) counts[d.kind] = (counts[d.kind] || 0) + 1;
  const wrap = h('div');
  const draw = () => wrap.replaceChildren(
    h('div', { class: 'chips col' }, step.q.options.map(([v, label, sub]) => {
      const on = picked.includes(v);
      const c = chip(on && counts[v] > 1 ? `${label} x${counts[v]}` : label, sub, on, () => {
        picked = v === 'none' ? ['none'] : on ? picked.filter(x => x !== v) : [...picked.filter(x => x !== 'none'), v];
        draw();
      });
      return v !== 'none' && on ? h('div', { class: 'chipplus' }, c, btn('+ Another', () => { counts[v] = (counts[v] || 1) + 1; draw(); }, 'ghost small')) : c;
    })),
    btn('Next', () => { store.change(pp => syncDebts(pp, picked, counts)); next(); }, 'primary wide', { disabled: picked.length ? null : true }));
  draw();
  return wrap;
}

// Amounts and rates: chips are a guess, a typed number is close, typed and checked is exact.
function amount(step, p, done) {
  const isRate = step.q.type === 'rate', cur = step.debt ? step.debt[step.q.id] : p.a[step.key];
  const show = v => (isRate ? `${+(v * 100).toFixed(2)}%` : step.q.unit === 'years' ? String(v) : money(v));
  const input = h('input', { type: 'text', inputmode: 'decimal', class: 'num', placeholder: isRate ? '6.66' : '0', 'aria-label': 'Type the number' });
  if (typeof cur === 'number' && !(step.q.chips || []).some(([v]) => v === cur)) input.value = isRate ? +(cur * 100).toFixed(2) : cur;
  const exact = h('input', { type: 'checkbox', id: 'exact' });
  const use = () => {
    const n = parseFloat(String(input.value).replace(/[$,%\s]/g, ''));
    if (!Number.isFinite(n) || n < 0) { input.focus(); input.classList.add('want'); return; }
    done(isRate ? n / 100 : n, exact.checked ? 'exact' : 'close');
  };
  input.addEventListener('keydown', e => { if (e.key === 'Enter') use(); });
  return h('div', {},
    h('div', { class: 'chips grid' }, chipsOf(step, p).map(([v, label]) => chip(label || show(v), label && step.q.unit !== 'years' ? show(v) : null, cur === v, () => done(v, 'guess')))),
    step.q.skip ? btn(step.q.skip, () => done(null, 'skip'), 'ghost wide') : null,
    h('div', { class: 'typed' },
      h('label', { class: 'label' }, 'Know the number? Type it'),
      h('div', { class: 'row' }, h('span', { class: 'unit' }, isRate ? '%' : step.q.unit === 'years' ? '' : '$'), input, btn('Use this', use, 'primary')),
      step.q.unit === 'years' ? null : h('label', { class: 'check' }, exact, ' I checked this on a statement')));
}
