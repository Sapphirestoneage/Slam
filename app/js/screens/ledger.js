// SPDX-License-Identifier: AGPL-3.0-only
// One page for a whole list (debts or accounts): tap a kind to add one, tap a line to open it, give it a name and a
// bank, and the page groups by bank. Chips are a guess; a typed number is close; "I checked" makes it exact.
import { h, btn, chip, status } from '../ui.js?v=ed15f39d';
import * as store from '../store.js?v=ed15f39d';
import { DEBT_KINDS, ACCOUNT_KINDS, INSTITUTIONS } from '../math/rules.js?v=ed15f39d';
import { itemName } from '../flow.js?v=ed15f39d';
import { minimumOf, rateOf } from '../math/picture.js?v=ed15f39d';
import { money } from '../math/fmt.js?v=ed15f39d';

const BAL = { debts: [500, 2000, 5000, 10000, 25000], accounts: [0, 500, 2000, 10000, 50000] };
const RATES = [0, 0.05, 0.1, 0.2, 0.25, 0.3];
const open = new Set();
const TOP = { debts: ['card', 'student', 'car', 'mortgage'], accounts: ['checking', 'savings', 'k401', 'roth'] };
let newId = 0;

export function ledger(step, p, next) {
  const list = step.q.list, isDebt = list === 'debts', KINDS = isDebt ? DEBT_KINDS : ACCOUNT_KINDS;
  const wrap = h('div', { class: 'ledger' });
  let all = false;
  const edit = (id, fn) => { store.change(pp => { const x = pp[list].find(y => y.id === id); if (x) fn(x); pp.a[`${list}_done`] = false; }); draw(); };
  const set = (id, field, v, st) => edit(id, x => { x[field] = v; x.st = { ...(x.st || {}), [field]: st }; });

  function draw() {
    const items = store.get()[list] || [];
    const groups = new Map();
    for (const x of items) { const g = x.inst || ''; if (!groups.has(g)) groups.set(g, []); groups.get(g).push(x); }
    const ready = items.every(x => typeof x.bal === 'number');
    wrap.replaceChildren(...[
      h('div', { class: 'label' }, 'Tap to add'),
      h('div', { class: 'adds' }, Object.entries(KINDS).filter(([k]) => all || TOP[list].includes(k)).map(([k, v]) => btn(`+ ${v.name}`, () => {
        const id = `${k}${Date.now().toString(36)}${newId++}`;
        store.change(pp => { pp[list] = [...(pp[list] || []), { id, kind: k, st: {} }]; pp.a[`${list}_done`] = false; });
        open.add(id); draw();
      }, 'ghost small add')), all ? null : btn('More kinds', () => { all = true; draw(); }, 'link')),
      nudge(store.get(), list, items),
      [...groups.entries()].sort(([a], [b]) => (a ? 0 : 1) - (b ? 0 : 1) || a.localeCompare(b)).map(([inst, xs]) =>
        h('section', { class: 'group' },
          h('div', { class: 'ghead' }, h('strong', {}, inst || 'Bank not picked yet'), h('span', { class: 'muted small' }, `${xs.length} · ${money(xs.reduce((s, x) => s + (x.bal ?? 0), 0))}`)),
          xs.map(x => item(x)))),
      items.length
        ? btn(ready ? 'Done, next' : 'Add a balance to each one first', () => { store.change(pp => { pp.a[`${list}_done`] = true; }); next(); }, 'primary wide', { disabled: ready ? null : true })
        : btn(step.q.none, () => { store.change(pp => { pp[list] = []; pp.a[`${list}_done`] = true; }); next(); }, 'ghost wide')].flat(2).filter(Boolean));
  }

  function item(x) {
    const isOpen = open.has(x.id), kind = KINDS[x.kind] ?? Object.values(KINDS).pop();
    const right = [typeof x.bal === 'number' ? money(x.bal) : 'No balance yet', isDebt && typeof x.bal === 'number' ? ` · ${+(rateOf(x) * 100).toFixed(2)}%` : ''].join('');
    const head = h('button', { class: 'ihead', type: 'button', 'aria-expanded': String(isOpen), onclick: () => { isOpen ? open.delete(x.id) : open.add(x.id); draw(); } },
      h('span', {}, h('strong', {}, itemName(x, KINDS)), h('small', {}, x.name ? kind.name : kind.sub || '')),
      h('span', { class: 'r' }, right, ' ', status(x.st?.bal), h('span', { class: 'caret' }, isOpen ? 'Hide' : 'Edit')));
    if (!isOpen) return h('div', { class: `item${typeof x.bal === 'number' ? '' : ' want'}` }, head);
    return h('div', { class: 'item on' }, head, h('div', { class: 'fields' },
      field('Name it (optional)', h('input', { type: 'text', value: x.name || '', placeholder: isDebt ? 'Like "Sapphire" or "Mom"' : 'Like "Emergency fund"', onchange: e => edit(x.id, y => { y.name = e.target.value.trim(); }) })),
      field('Bank or company', instPicker(x)),
      field(isDebt ? 'How much is left' : 'Balance today', numPicker(x, 'bal', BAL[list].map(v => [v, money(v)]), '$')),
      isDebt ? field('Interest rate', numPicker(x, 'rate', RATES.map(v => [v, `${v * 100}%`]), '%', `Typical: ${+(kind.rate * 100).toFixed(1)}%`)) : null,
      isDebt && !kind.inSpending ? field('Minimum payment', numPicker(x, 'min', [], '$', `Estimated: ${money(minimumOf(x))} a month`)) : null,
      isDebt && kind.inSpending ? h('p', { class: 'muted small' }, 'Its payment is already in your Home spending, so it is not counted twice.') : null,
      h('div', { class: 'row' }, btn('Done with this one', () => { open.delete(x.id); draw(); }, 'primary small'),
        btn('Remove', () => { store.change(pp => { pp[list] = pp[list].filter(y => y.id !== x.id); }); draw(); }, 'ghost small'))));
  }

  function instPicker(x) {
    const names = INSTITUTIONS[list], other = x.inst && !names.includes(x.inst);
    return h('div', {},
      h('div', { class: 'chips wrap' }, names.map(n => chip(n, null, x.inst === n, () => edit(x.id, y => { y.inst = y.inst === n ? '' : n; })))),
      h('input', { type: 'text', value: other ? x.inst : '', placeholder: 'Somewhere else? Type it', onchange: e => edit(x.id, y => { y.inst = e.target.value.trim(); }) }));
  }

  // Quick chips (a guess) plus a typed box (close), plus "I checked this" (exact).
  function numPicker(x, f, chips, unit, hint) {
    const pctUnit = unit === '%', cur = x[f];
    const box = h('input', { type: 'text', inputmode: 'decimal', class: 'num', placeholder: pctUnit ? '6.66' : '0', value: typeof cur === 'number' && x.st?.[f] !== 'guess' ? (pctUnit ? +(cur * 100).toFixed(2) : cur) : '' });
    box.onchange = () => {
      const n = parseFloat(box.value.replace(/[$,%\s]/g, ''));
      if (Number.isFinite(n) && n >= 0) set(x.id, f, pctUnit ? n / 100 : n, 'close');
    };
    return h('div', {},
      chips.length ? h('div', { class: 'chips wrap' }, chips.map(([v, l]) => chip(l, null, cur === v && x.st?.[f] === 'guess', () => set(x.id, f, v, 'guess')))) : null,
      h('div', { class: 'row' }, h('span', { class: 'unit' }, unit), box, typeof cur === 'number' && x.st?.[f] !== 'guess'
        ? h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: x.st?.[f] === 'exact' ? true : null, onchange: e => set(x.id, f, cur, e.target.checked ? 'exact' : 'close') }), ' I checked this')
        : null),
      hint && typeof cur !== 'number' ? h('small', { class: 'muted' }, hint) : null);
  }

  draw();
  return wrap;
}

const field = (label, control) => h('div', { class: 'field' }, h('div', { class: 'label' }, label), control);

function nudge(p, list, items) {
  if (p.a.home !== 'own') return null;
  if (list === 'debts' && !items.some(x => x.kind === 'mortgage')) return h('p', { class: 'tip' }, 'You own your home. Have a mortgage? Add it here. Its payment is already in Home spending, so it only counts toward what you owe.');
  if (list === 'accounts' && !items.some(x => x.kind === 'home')) return h('p', { class: 'tip' }, 'You own your home. Add its value so your net worth is real.');
  return null;
}
