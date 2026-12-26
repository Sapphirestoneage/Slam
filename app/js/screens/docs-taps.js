// SPDX-License-Identifier: AGPL-3.0-only
// Bring your documents: the fields of a card as taps and number boxes, for a paper the app cannot read (a scan, a
// photo) or for someone who would sooner tap. The same fields a file fills (math/doclist.js), saved the same way
// (enter in math/docfields.js), each number with Guess / Close / Exact. This file only asks and shows.
import { h, chip } from '../ui.js?v=afc8da44';
import * as store from '../store.js?v=afc8da44';
import { terms } from '../terms.js?v=afc8da44';
import { FIELDS, KIND_NAME } from '../math/docread.js?v=afc8da44';
import { enter } from '../math/docfields.js?v=afc8da44';
import { field, fieldPickers } from './ledger-fields.js?v=afc8da44';

// What was tapped this visit and is not a number of the plan: which kind of statement, the last 4, the kind of
// account. Kept in memory only.
const draft = {},
  kindPicked = {},
  sureness = {};

// The key a field is kept under: with the last 4 after a colon when it belongs to one account.
const keyOf = (kind, f) => {
  const acct = Object.entries(draft[kind] ?? {}).find(([k]) => k.endsWith('_acct'))?.[1];
  return f.per && acct ? `${f.k}:${acct}` : f.k;
};
// Everything entered on this kind of document so far, as the math wants it.
const valuesNow = (kind, more) => [...Object.entries(draft[kind] ?? {}).map(([k, v]) => ({ k, v })), more];

// Save one value with how sure it is, then draw again.
function save(kind, f, v, st, redraw) {
  sureness[keyOf(kind, f)] = st;
  store.change(pp => void enter(pp, kind, valuesNow(kind, { k: f.k, v }), f.k, st), `Changed: ${f.label}`, true);
  redraw();
}

// A number: a box with a border, then Guess / Close / Exact (the picker every list in the app uses).
function numberBox(kind, f, redraw) {
  const key = keyOf(kind, f),
    was = store.get().docs?.values?.[key],
    x = { id: key, n: was?.v, st: { n: was ? (was.sure ? 'exact' : (sureness[key] ?? 'close')) : undefined } };
  const { numPicker } = fieldPickers({
    KINDS: {},
    edit: (id, fn) => {
      const y = { n: x.n, st: { ...x.st } };
      fn(y);
      save(kind, f, y.n, y.st.n, redraw);
    },
    set: (id, name, v, st) => save(kind, f, v, st, redraw),
  });
  return field(terms(f.label), numPicker(x, 'n', [], f.kind === 'percent' ? '%' : '$'));
}

// A choice: one tap. A quiet choice (the kind of account) waits in memory until a number is entered with it.
function pickBox(kind, f, redraw) {
  const cur = f.quiet ? draft[kind]?.[f.k] : store.get().docs?.values?.[keyOf(kind, f)]?.v;
  return field(
    terms(f.label),
    h(
      'div',
      { class: 'chips wrap' },
      f.picks.map(([v, label]) =>
        chip(label, null, cur === v, () => {
          if (!f.quiet) return save(kind, f, v, 'exact', redraw);
          (draft[kind] ??= {})[f.k] = v;
          redraw();
        })
      )
    )
  );
}

// The last 4 digits of an account: a short box. Only 4 digits are ever kept.
function last4Box(kind, f, redraw) {
  const box = h('input', {
    type: 'text',
    inputmode: 'numeric',
    maxlength: '4',
    class: 'num last4',
    placeholder: '1234',
    'aria-label': f.label,
    value: draft[kind]?.[f.k] ?? '',
  });
  box.onchange = () => {
    const digits = box.value.replace(/\D/g, '').slice(-4);
    if (digits.length === 4) (draft[kind] ??= {})[f.k] = digits;
    else delete draft[kind]?.[f.k];
    redraw();
  };
  return field(`${f.label} (if you have more than one)`, box);
}

// The tap fields of one card. A card that takes two kinds of document (a bank or a card statement) asks which first.
export function tapFields(card, redraw) {
  const kind = kindPicked[card.id] ?? card.kinds[0],
    name = k => KIND_NAME[k].replace(/^an? /, ''),
    which =
      card.kinds.length > 1
        ? field(
            'Which one is it?',
            h(
              'div',
              { class: 'chips wrap' },
              card.kinds.map(k =>
                chip(name(k)[0].toUpperCase() + name(k).slice(1), null, k === kind, () => {
                  kindPicked[card.id] = k;
                  redraw();
                })
              )
            )
          )
        : null;
  const box = f =>
    f.kind === 'last4'
      ? last4Box(kind, f, redraw)
      : f.kind === 'pick'
        ? pickBox(kind, f, redraw)
        : numberBox(kind, f, redraw);
  return h(
    'div',
    { class: 'doctaps' },
    which,
    FIELDS[kind].filter(f => !f.opt).map(box),
    h(
      'details',
      { class: 'fold' },
      h('summary', {}, 'More, if your paper shows it'),
      FIELDS[kind].filter(f => f.opt).map(box)
    )
  );
}

// Change one value: a box (or the choices) and Save. done(value) gets the new value, as the plan keeps it.
export function changeBox(row, shown, done) {
  if (row.kind === 'pick')
    return h(
      'div',
      { class: 'chips wrap' },
      row.picks.map(([v, label]) => chip(label, null, row.v === v, () => done(v)))
    );
  const percent = row.kind === 'percent',
    box = h('input', {
      type: 'text',
      inputmode: 'decimal',
      class: 'num',
      'aria-label': `The right number for: ${row.label}`,
      value: percent ? +(row.v * 100).toFixed(3) : row.v,
    }),
    use = () => {
      const n = Number(box.value.replace(/[^\d.]/g, ''));
      if (box.value.trim() && Number.isFinite(n)) done(percent ? n / 100 : n);
    };
  box.addEventListener('keydown', e => e.key === 'Enter' && use());
  return h(
    'div',
    { class: 'row' },
    h('span', { class: 'unit' }, percent ? '%' : '$'),
    box,
    h('button', { class: 'btn primary small', type: 'button', onclick: use }, 'Save'),
    h('small', { class: 'muted' }, `It says ${shown} now.`)
  );
}
