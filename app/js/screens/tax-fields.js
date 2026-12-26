// SPDX-License-Identifier: AGPL-3.0-only
// The parts My paycheck and the Tax view share: one number kept in p.pay or p.taxx (quick taps beside a box, then
// Guess / Close / Exact: the picker of ledger-fields.js), a fold that stays open when the screen redraws, a list of
// lines with "Show the math", and the taps for filing status and state when the plan does not have them yet.
import { h, btn, chip, math, info } from '../ui.js?v=93cb3678';
import * as store from '../store.js?v=93cb3678';
import { terms } from '../terms.js?v=93cb3678';
import { fieldPickers, field } from './ledger-fields.js?v=93cb3678';
import { amount } from './amount.js?v=93cb3678';
import { money } from '../math/fmt.js?v=93cb3678';

// Read and write one value by its path inside a part of the plan: at(p.pay, 'pretax.k401').
export const at = (o, path) => path.split('.').reduce((x, k) => x?.[k], o);
function put(o, path, v) {
  const keys = path.split('.'),
    last = keys.pop();
  let x = o;
  for (const k of keys) x = x[k] ??= {};
  x[last] = v;
}

// Change a part of the plan (p.pay or p.taxx) and remember it under a name for Undo.
export const changePart = (part, label, fn) =>
  store.change(
    pp => {
      fn((pp[part] ??= {}));
    },
    label,
    true
  );

// One number. part: 'pay' or 'taxx'. path: where it is kept ('gross', 'pretax.k401'). chips: amounts to tap, as
// numbers or [amount, words]. How sure it is goes in <part>.st[path]. also(o, v): more to set in the same change.
// tip: one plain line behind an "i". tapSt: how sure a tapped amount is, when a tap is not a guess (a line copied
// from the other side of a compare).
export function numField(part, path, label, chips, redraw, { unit = '$', also = null, tip = '', tapSt = null } = {}) {
  const cur = store.get()[part] ?? {},
    x = { id: path, n: at(cur, path), st: { n: cur.st?.[path] } };
  const save = (v, st) => {
    changePart(part, `Changed: ${label}`, o => {
      put(o, path, v);
      o.st = { ...(o.st || {}), [path]: st };
      also?.(o, v);
    });
    redraw();
  };
  // The ledger's picker edits a line of a list. Here the line is a small stand-in that holds this one number.
  const { numPicker } = fieldPickers({
    KINDS: {},
    edit: (id, fn) => {
      const y = { n: x.n, st: { ...x.st } };
      fn(y);
      save(y.n, tapSt && y.st.n === 'guess' ? tapSt : y.st.n);
    },
    set: (id, f, v, st) => save(v, st),
  });
  const taps = chips.map(c => (Array.isArray(c) ? c : [c, unit === '$' ? money(c) : String(c)]));
  return field([terms(label), info(tip)], numPicker(x, 'n', taps, unit));
}

// A fold that remembers it was opened, so a redraw after a tap does not close it.
const OPEN = new Set();
export const fold = (id, title, ...kids) =>
  h(
    'details',
    {
      class: 'card fold',
      open: OPEN.has(id) || null,
      ontoggle: e => (e.target.open ? OPEN.add(id) : OPEN.delete(id)),
    },
    h('summary', {}, title),
    kids
  );

// A list of lines: a name, what the math says under "Show the math", and the amount on the right.
// rows: [{ name, note (quiet words after the name), tip (one plain line behind an "i"), amt (as words), how, cls }]
export const lines = rows =>
  h(
    'ul',
    { class: 'list stmt lines' },
    rows.map(r =>
      h(
        'li',
        { class: r.cls ?? '' },
        h(
          'div',
          {},
          h('span', {}, terms(r.name)),
          r.note ? h('span', { class: 'muted small' }, ` ${r.note}`) : null,
          info(r.tip),
          math(r.how ? terms(r.how) : null)
        ),
        h('strong', {}, r.amt)
      )
    )
  );

// Filing status and state. When the plan does not have them they are asked right here, with the same choices as the
// questions, and saved as answers so the questions do not ask again. Once it has them: one line, and Change.
let changing = false;
export function facts(p, data, redraw) {
  const a = p.a ?? {},
    q = id => data.questions.find(x => x.id === id),
    word = id => q(id).options.find(o => o[0] === a[id])?.[1] ?? a[id],
    taps = id =>
      field(
        terms(q(id).ask),
        h(
          'div',
          { class: 'chips wrap' },
          q(id).options.map(([v, label, sub]) =>
            chip(label, sub || null, a[id] === v, () => {
              store.answer(id, v, null, `Changed: ${q(id).short}`);
              redraw();
            })
          )
        )
      );
  // Another state: one rate stands in for its brackets. The amount screen's own picker asks for it.
  const rateOpen = a.state === 'other' && a.state_rate == null && p.st?.state_rate !== 'skip',
    missing = !a.filing || !a.state || rateOpen;
  if (!missing && !changing)
    return h(
      'p',
      { class: 'muted small' },
      `${word('filing')} \u00b7 ${word('state')} `,
      btn(
        'Change',
        () => {
          changing = true;
          redraw();
        },
        'link'
      )
    );
  return h(
    'section',
    { class: 'card' },
    h('h2', {}, 'Two things the tax goes by'),
    a.filing && !changing ? null : taps('filing'),
    a.state && !changing ? null : taps('state'),
    rateOpen || (changing && a.state === 'other')
      ? field(
          q('state_rate').ask,
          amount({ q: q('state_rate'), key: 'state_rate' }, p, (v, st) => {
            store.answer('state_rate', v, st, 'Changed: State tax rate');
            redraw();
          })
        )
      : null,
    changing && !missing
      ? btn(
          'Done',
          () => {
            changing = false;
            redraw();
          },
          'ghost small'
        )
      : null
  );
}
