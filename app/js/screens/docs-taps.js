// SPDX-License-Identifier: AGPL-3.0-only
// Bring your documents: the fields of a card by taps, for a paper the app cannot read (a scan, a photo), for what
// a file did not show, or for someone who would sooner tap. Only the fields the plan does not hold from a document
// yet, each one a slim row that opens on a tap: amounts to tap where the app has them, a box with a border, then
// Guess / Close / Exact. The same fields a file fills (math/doclist.js), saved the same way (enter in
// math/docfields.js). A statement asks which card, loan or account it is before a number is entered.
import { h, btn, chip } from '../ui.js?v=599fc49a';
import * as store from '../store.js?v=599fc49a';
import { terms } from '../terms.js?v=599fc49a';
import { FIELDS, KIND_NAME } from '../math/docread.js?v=599fc49a';
import { enter, openFields, whichLine } from '../math/docfields.js?v=599fc49a';
import { typedAmount } from '../math/docpaper.js?v=599fc49a';
import { RATE_CHIPS, RATE_DEFAULT } from '../lists.js?v=599fc49a';
import { money } from '../math/fmt.js?v=599fc49a';
import { field, fieldPickers } from './ledger-fields.js?v=599fc49a';

// What was tapped this visit and is not a number of the plan: which kind of statement, the last 4, the kind of
// account, which line of a list the paper belongs to, and the one row that is open. Kept in memory only.
const draft = {},
  kindPicked = {},
  sureness = {},
  lineOf = {};
let openRow = null;

// Amounts to tap, where the app already has them for the same thing (My paycheck, the lists of debts).
const LINE = [25, 50, 100, 200, 400],
  GROSS = [1500, 2000, 2500, 3000, 4000, 5000],
  PCT = list => list.map(v => [v, `${+(v * 100).toFixed(1)}%`]),
  CASH = list => list.map(v => [v, money(v)]);
function chipsFor(kind, f) {
  if (f.k === 'gross') return CASH(GROSS);
  if (['k401', 'roth401k', 'health', 'dental', 'vision', 'hsa', 'fsa'].includes(f.k)) return CASH(LINE);
  if (f.k === 'card_apr') return PCT(RATE_CHIPS.card);
  if (f.k === 'loan_rate') return PCT(RATE_CHIPS[draft[kind]?.loan_kind] ?? RATE_DEFAULT);
  if (f.k === 'match_pct') return PCT([0.25, 0.5, 1]);
  if (f.k === 'match_cap') return PCT([0.03, 0.04, 0.05, 0.06]);
  return [];
}

const acctOf = kind => Object.entries(draft[kind] ?? {}).find(([k]) => k.endsWith('_acct'))?.[1] ?? null;
// The key a field is kept under: with the last 4 after a colon when it belongs to one account.
const keyOf = (kind, f) => (f.per && acctOf(kind) ? `${f.k}:${acctOf(kind)}` : f.k);
// Everything entered on this kind of document so far, as the math wants it.
const valuesNow = (kind, more = []) => [...Object.entries(draft[kind] ?? {}).map(([k, v]) => ({ k, v })), ...more];

// A file was just read: the taps for what it did not show go to the same account and the same line of the list.
export function aim(kind, acct, line) {
  const k = FIELDS[kind].find(f => f.kind === 'last4')?.k;
  if (k && acct) draft[kind] = { ...(draft[kind] ?? {}), [k]: acct };
  else if (k) delete draft[kind]?.[k];
  lineOf[kind] = line ?? null;
}
// Opened from one line of What to gather (c: { card, kind, line }, or null): the kind of paper and the line are
// settled, so the taps ask for neither.
const fixed = {};
export function aimLine(c) {
  for (const k of Object.keys(fixed)) (delete fixed[k], delete lineOf[k]);
  if (c) ((kindPicked[c.card] = c.kind), (lineOf[c.kind] = c.line), (fixed[c.kind] = true));
}
// Open one field of a card (from "Still need these").
export function openTap(card, k) {
  const kind = card.kinds.find(x => FIELDS[x].some(f => f.k === k)) ?? card.kinds[0];
  kindPicked[card.id] = kind;
  openRow = k;
}

// Save one value with how sure it is, then draw again.
function save(kind, f, v, st, redraw) {
  sureness[keyOf(kind, f)] = st;
  store.change(
    pp => {
      lineOf[kind] = enter(pp, kind, valuesNow(kind, [{ k: f.k, v }]), f.k, st, lineOf[kind] ?? null) ?? lineOf[kind];
    },
    `Changed: ${f.label}`,
    true
  );
  redraw();
}

// A number: amounts to tap, a box with a border, then Guess / Close / Exact (the picker every list in the app uses).
function numberBox(kind, f, redraw) {
  const key = keyOf(kind, f),
    kept = store.get().docs?.values?.[key],
    // A number kept for another card (no last 4 on either) is not this one's.
    was = kept && f.per && lineOf[kind] && kept.line !== lineOf[kind] ? undefined : kept,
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
  return numPicker(x, 'n', chipsFor(kind, f), f.kind === 'percent' ? '%' : '$');
}

// A choice: one tap. A quiet choice (the kind of account) waits in memory until a number is entered with it.
function pickBox(kind, f, redraw) {
  const cur = f.quiet ? draft[kind]?.[f.k] : store.get().docs?.values?.[keyOf(kind, f)]?.v;
  return h(
    'div',
    { class: 'chips wrap' },
    f.picks.map(([v, label]) =>
      chip(label, null, cur === v, () => {
        if (!f.quiet) return save(kind, f, v, 'exact', redraw);
        (draft[kind] ??= {})[f.k] = v;
        redraw();
      })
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
  return box;
}

// One field: a slim row with its name and "Enter it". A tap opens it; one row is open at a time.
function tapRow(kind, f, redraw) {
  const open = openRow === f.k,
    toggle = () => {
      openRow = open ? null : f.k;
      redraw();
    };
  if (!open)
    return h(
      'div',
      { class: 'taprow' },
      h('span', {}, terms(f.label)),
      btn('Enter it', toggle, 'ghost small', { 'aria-label': `Enter it: ${f.label}`, 'aria-expanded': 'false' })
    );
  return h(
    'div',
    { class: 'taprow open' },
    field(terms(f.label), f.kind === 'pick' ? pickBox(kind, f, redraw) : numberBox(kind, f, redraw)),
    btn('Done', toggle, 'ghost small', { 'aria-label': `Done: ${f.label}`, 'aria-expanded': 'true' })
  );
}
// The rows for some fields of one kind of paper (what a file did not show).
export const tapRows = (kind, fields, redraw) => fields.map(f => tapRow(kind, f, redraw));

// A statement and a list that has lines: which card (loan, account) the paper is, before any number.
function whichBox(kind, ask, redraw) {
  const tap = id => () => {
    lineOf[kind] = id;
    redraw();
  };
  return field(
    ask.ask,
    h(
      'div',
      { class: 'chips wrap' },
      ask.lines.map(l => chip(l.name, l.has ? `${l.has} in your plan now` : null, lineOf[kind] === l.id, tap(l.id))),
      chip(ask.fresh, null, lineOf[kind] === 'new', tap('new'))
    )
  );
}

// The tap fields of one card. A card that takes two kinds of document (a bank or a card statement) asks which first.
export function tapFields(card, redraw) {
  const kind = kindPicked[card.id] ?? card.kinds[0],
    p = store.get(),
    name = k => KIND_NAME[k].replace(/^an? /, ''),
    which =
      card.kinds.length > 1 && !fixed[kind]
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
        : null,
    quiet = FIELDS[kind].filter(f => f.quiet),
    ask = whichLine(p, kind, valuesNow(kind)),
    choices = fixed[kind] ? null : (ask ?? (lineOf[kind] ? whichLine(p, kind, []) : null)),
    waits = ask && !lineOf[kind],
    open = openFields(p, kind, acctOf(kind), lineOf[kind]),
    // The row that is open stays until it is closed, so how sure the number is can still be said.
    rows = opt => FIELDS[kind].filter(f => !f.quiet && !f.opt === !opt && (open.all.includes(f) || openRow === f.k)),
    need = rows(false),
    more = rows(true);
  return h(
    'div',
    { class: 'doctaps' },
    which,
    choices ? whichBox(kind, choices, redraw) : null,
    waits
      ? null
      : [
          quiet.map(f =>
            f.kind === 'last4'
              ? field(`${f.label} (if you have more than one)`, last4Box(kind, f, redraw))
              : field(terms(f.label), pickBox(kind, f, redraw))
          ),
          need.length ? null : h('p', { class: 'muted small' }, 'Everything this paper usually shows is in.'),
          tapRows(kind, need, redraw),
          more.length
            ? h(
                'details',
                { class: 'fold', open: more.some(f => f.k === openRow) ? true : null },
                h('summary', {}, `More, if your paper shows it (${more.length})`),
                tapRows(kind, more, redraw)
              )
            : null,
        ]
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
    says = h('small', { class: 'muted', role: 'status' }, `It says ${shown} now.`),
    use = () => {
      const n = typedAmount(box.value);
      if (n == null) says.textContent = 'Type the amount in numbers only, like 350.25. Nothing was changed.';
      else done(percent ? n / 100 : n);
    };
  box.addEventListener('keydown', e => e.key === 'Enter' && use());
  return h(
    'div',
    { class: 'row' },
    h('span', { class: 'unit' }, percent ? '%' : row.kind === 'last4' ? '#' : '$'),
    box,
    h('button', { class: 'btn primary small', type: 'button', onclick: use }, 'Save'),
    says
  );
}
