// SPDX-License-Identifier: AGPL-3.0-only
// The pickers one line is built from: a number with chips, a rate, a 0% promo, a name from a list, and the extra
// fields a bank account has. fieldPickers(page) gets the list page's edit and set and returns the pickers.
import { h, chip, btn } from '../ui.js?v=379b2af1';
import * as store from '../store.js?v=379b2af1';
import { PROMO_MONTHS, RATE_CHIPS, RATE_DEFAULT, APY_CHIPS } from '../lists.js?v=379b2af1';
import { itemName } from '../flow.js?v=379b2af1';
import { afterRate } from '../math/picture.js?v=379b2af1';
import { money, typed } from '../math/fmt.js?v=379b2af1';

const EARNS = ['savings', 'hysa', 'checking'];
const MFEES = [0, 5, 12, 15, 25],
  MINBALS = [500, 1500, 5000, 10000],
  BONUSES = [200, 300, 400, 500, 1000];
// only personal
const ym = months => {
  const d = new Date();
  d.setMonth(d.getMonth() + months, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};

export const field = (label, control) => h('div', { class: 'field' }, h('div', { class: 'label' }, label), control);

export function fieldPickers(page) {
  const { KINDS, edit, set } = page;

  function bankFields(x) {
    return [
      field(
        'Interest rate it pays (APY)',
        h(
          'div',
          {},
          numPicker(
            x,
            'apy',
            APY_CHIPS.map(v => [v, `${+(v * 100).toFixed(2)}%`]),
            '%',
            'On the account page or app, often listed as APY.'
          ),
          h(
            'label',
            { class: 'check' },
            h('input', {
              type: 'checkbox',
              checked: x.apyPromo ? true : null,
              onchange: e =>
                edit(x.id, y => {
                  y.apyPromo = e.target.checked;
                }),
            }),
            ' This is an intro rate that drops later'
          ),
          x.apyPromo
            ? h('input', {
                type: 'month',
                value: x.apyEnd || '',
                'aria-label': 'Month the intro rate ends',
                onchange: e =>
                  edit(x.id, y => {
                    y.apyEnd = e.target.value;
                  }),
              })
            : null
        )
      ),
      field(
        'Monthly fee',
        numPicker(
          x,
          'mfee',
          MFEES.map(v => [v, v ? money(v) : 'No fee']),
          '$',
          'Leave it: we count no fee.'
        )
      ),
      (x.mfee ?? 0) > 0
        ? field(
            'Balance that waives the fee',
            numPicker(
              x,
              'minbal',
              MINBALS.map(v => [v, money(v)]),
              '$'
            )
          )
        : null,
      field('Linked for transfers to', linkPicker(x)),
      field(
        'Sign-up bonus you are working on',
        h(
          'div',
          {},
          numPicker(
            x,
            'bonus',
            BONUSES.map(v => [v, money(v)]),
            '$',
            'Leave it if there is none.'
          ),
          (x.bonus ?? 0) > 0
            ? h('input', {
                type: 'month',
                value: x.bonusBy || '',
                'aria-label': 'Month the bonus requirement is due',
                onchange: e =>
                  edit(x.id, y => {
                    y.bonusBy = e.target.value;
                  }),
              })
            : null
        )
      ),
    ];
  }

  // Which other bank account this one moves money with (a savings account linked to the hub, say).
  function linkPicker(x) {
    const others = (store.get().accounts || []).filter(y => y.id !== x.id && EARNS.includes(y.kind));
    return others.length
      ? h(
          'div',
          { class: 'chips wrap' },
          others.map(y =>
            chip(itemName(y, KINDS), null, x.link === y.id, () =>
              edit(x.id, z => {
                z.link = z.link === y.id ? null : y.id;
              })
            )
          )
        )
      : h('small', { class: 'muted' }, 'Add your other bank accounts to link them.');
  }

  // Tap a chip or type your own (a bank, a nickname).
  function pickText(x, f, names, ph) {
    const other = x[f] && !names.includes(x[f]);
    return h(
      'div',
      {},
      names.length
        ? h(
            'div',
            { class: 'chips wrap' },
            names.map(n =>
              chip(n, null, x[f] === n, () =>
                edit(x.id, y => {
                  y[f] = y[f] === n ? '' : n;
                })
              )
            )
          )
        : null,
      h('input', {
        type: 'text',
        value: other ? x[f] : '',
        placeholder: names.length ? `Not here? ${ph}` : ph,
        onchange: e =>
          edit(x.id, y => {
            y[f] = e.target.value.trim();
          }),
      })
    );
  }

  // Interest rate: a 0% promo chip, typical rates, or type it.
  function ratePicker(x, kind) {
    const promoChip = chip('0% promo', 'Ends on a date', !!x.promo, () =>
      edit(x.id, y => {
        y.promo = !y.promo;
        y.pif = false;
        y.rate = 0;
        y.st = { ...(y.st || {}), rate: 'close' };
      })
    );
    const pif =
      x.kind === 'card'
        ? chip('Paid in full each month', 'No interest, like a charge card', !!x.pif, () =>
            edit(x.id, y => {
              y.pif = !y.pif;
              y.promo = false;
            })
          )
        : null;
    const zero = chip('0%, no interest ever', null, !x.promo && x.rate === 0, () =>
      edit(x.id, y => {
        y.promo = false;
        y.rate = 0;
        y.st = { ...(y.st || {}), rate: 'close' };
      })
    );
    return h(
      'div',
      {},
      h('div', { class: 'chips wrap' }, pif, promoChip, x.kind === 'card' ? null : zero),
      x.promo || x.pif
        ? null
        : numPicker(
            x,
            'rate',
            (RATE_CHIPS[x.kind] ?? RATE_DEFAULT).map(v => [v, `${+(v * 100).toFixed(1)}%`]),
            '%',
            { v: kind.rate, say: `${+(kind.rate * 100).toFixed(1)}% is typical for this kind of debt` },
            y => {
              y.promo = false;
            }
          )
    );
  }

  function promoFields(x) {
    const left = x.promoEnd ? Math.round((new Date(`${x.promoEnd}-01`) - new Date()) / 2.63e9) : null;
    return h(
      'div',
      { class: 'sub' },
      field(
        'When does the 0% end?',
        h(
          'div',
          {},
          h(
            'div',
            { class: 'chips wrap' },
            PROMO_MONTHS.map(m =>
              chip(`In ${m} mo`, null, left === m, () =>
                edit(x.id, y => {
                  y.promoEnd = ym(m);
                })
              )
            )
          ),
          h('input', {
            type: 'month',
            value: x.promoEnd || '',
            'aria-label': 'Month it ends',
            onchange: e =>
              edit(x.id, y => {
                y.promoEnd = e.target.value;
              }),
          })
        )
      ),
      field(
        'Rate after it ends',
        numPicker(
          x,
          'after',
          [
            [0.2, '20%'],
            [0.25, '25%'],
            [0.3, '30%'],
          ],
          '%',
          { v: afterRate(x), say: `${+(afterRate(x) * 100).toFixed(1)}% is typical once a promo ends` }
        )
      )
    );
  }

  // Quick chips (a guess) or a typed number (close), then Guess / Close / Exact for whatever is there.
  function numPicker(x, f, chips, unit, hint, also) {
    const isPct = unit === '%',
      cur = x[f],
      has = typeof cur === 'number' && !(f === 'rate' && x.promo);
    const box = h('input', {
      type: 'text',
      inputmode: 'decimal',
      class: 'num',
      placeholder: isPct ? '' : '0',
      // A tapped amount shows in the box too, so the box never reads as an empty 0 beside a lit chip.
      value: has ? (isPct ? +(cur * 100).toFixed(2) : cur) : '',
    });
    box.onchange = () => {
      const n = typed(box.value);
      if (Number.isFinite(n) && n >= 0)
        edit(x.id, y => {
          y[f] = isPct ? n / 100 : n;
          y.st = { ...(y.st || {}), [f]: 'close' };
          also?.(y);
        });
    };
    const sure = ['guess', 'close', 'exact'].map(st =>
      h(
        'button',
        { type: 'button', class: x.st?.[f] === st ? 'on' : '', onclick: () => set(x.id, f, cur, st) },
        st[0].toUpperCase() + st.slice(1)
      )
    );
    return h(
      'div',
      {},
      h(
        'div',
        { class: 'chips wrap' },
        chips.map(([v, l]) =>
          chip(l, null, has && cur === v, () =>
            edit(x.id, y => {
              y[f] = v;
              y.st = { ...(y.st || {}), [f]: 'guess' };
              also?.(y);
            })
          )
        )
      ),
      h(
        'div',
        { class: 'row' },
        h('span', { class: 'unit' }, unit),
        box,
        has ? h('div', { class: 'seg mini', role: 'group', 'aria-label': 'How sure' }, sure) : null
      ),
      // A typical value: grey until tapped. Until then the plan uses it and says "assumed" beside it. A hint in
      // words only (where to find the number) is a line of help, not a button.
      typeof hint === 'string'
        ? has
          ? null
          : h('small', { class: 'muted' }, hint)
        : hint && !has
          ? btn(
              `${hint.say}. Tap to use it.`,
              () =>
                edit(x.id, y => {
                  y[f] = hint.v;
                  y.st = { ...(y.st || {}), [f]: 'guess' };
                  also?.(y);
                }),
              'typical'
            )
          : null
    );
  }

  return { bankFields, linkPicker, pickText, ratePicker, promoFields, numPicker };
}
