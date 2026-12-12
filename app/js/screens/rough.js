// SPDX-License-Identifier: AGPL-3.0-only
// "Rough total for now": one number instead of every line, so nobody gets stuck on the list page. It becomes one line,
// marked a guess, that the plan asks to split up later.
import { h, btn, chip } from '../ui.js?v=7b4edf3f';
import * as store from '../store.js?v=7b4edf3f';
import { money } from '../math/fmt.js?v=7b4edf3f';

const CHIPS = { debts: [2000, 5000, 10000, 25000, 50000], accounts: [500, 2000, 5000, 15000, 40000] };

export function rough(list, next) {
  const isDebt = list === 'debts',
    wrap = h('div', { class: 'rough' });
  const use = v => {
    store.change(
      p => {
        p[list] = [
          {
            id: `rough${Date.now().toString(36)}`,
            kind: isDebt ? 'other' : 'savings',
            name: 'Rough total',
            rough: true,
            bal: v,
            st: { bal: 'guess' },
          },
        ];
        p.a[`${list}_done`] = true;
      },
      isDebt ? `Rough total owed: ${money(v)}` : `Rough total saved: ${money(v)}`
    );
    next();
  };
  const input = h('input', {
    type: 'text',
    inputmode: 'decimal',
    class: 'num',
    placeholder: '0',
    'aria-label': 'Rough total',
  });
  const typed = () => {
    const n = parseFloat(String(input.value).replace(/[$,\s]/g, ''));
    if (Number.isFinite(n) && n >= 0) use(n);
    else input.focus();
  };
  input.addEventListener('keydown', e => {
    if (e.key === 'Enter') typed();
  });
  const open = () =>
    wrap.replaceChildren(
      h(
        'div',
        { class: 'label' },
        isDebt ? 'About how much do you owe, all together?' : 'About how much do you have, all together?'
      ),
      h(
        'div',
        { class: 'chips grid' },
        CHIPS[list].map(v => chip(money(v), null, false, () => use(v)))
      ),
      h('div', { class: 'row' }, h('span', { class: 'unit' }, '$'), input, btn('Use this', typed, 'primary')),
      h('p', { class: 'muted small' }, 'Your plan will ask to split it up later. That makes the dates sharper.')
    );
  wrap.append(btn('Rough total for now', open, 'ghost wide'));
  return wrap;
}
