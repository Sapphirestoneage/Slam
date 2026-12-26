// SPDX-License-Identifier: AGPL-3.0-only
// Bring your documents: the credit report (math/doccredit.js). A PDF of the report is read on this device into one
// row for each debt: who it is with, the balance, the limit, the payment. Each row is matched to a debt of the plan
// or offered as a new one, and nothing is in the plan before its row gets a Yes. A report that gives no rows, or
// one the person would sooner not load, has the same rows as taps.
import { h, btn, chip } from '../ui.js?v=235e82a5';
import * as store from '../store.js?v=235e82a5';
import { linesOf } from '../math/docread.js?v=235e82a5';
import { readCredit, matchCredit, takeCredit } from '../math/doccredit.js?v=235e82a5';
import { DEBT_KINDS, GONE } from '../math/rules.js?v=235e82a5';
import { itemName } from '../flow.js?v=235e82a5';
import { money, typed } from '../math/fmt.js?v=235e82a5';

const KINDS = ['card', 'student', 'car', 'mortgage', 'personal', 'other'],
  NONE = 'We could not make rows from this file. Add each debt on it by taps here.';
// The rows of this visit, and the row being added by taps. Memory only: the file is not kept.
const s = { rows: [], note: null, form: null };

async function pickedFile(file, draw) {
  Object.assign(s, { note: 'Reading it on this device...', rows: [] });
  draw();
  try {
    const { pdfPages } = await import('../../../js/import/pdf-text.js?v=235e82a5'),
      rows = readCredit(linesOf(await pdfPages(await file.arrayBuffer(), { max: 60 })));
    s.rows = matchCredit(store.get(), rows);
    s.note = rows.length ? `${rows.length} debts read. Nothing is in your plan until you tap Yes on it.` : NONE;
    if (!rows.length) s.form = { kind: 'card' };
  } catch (e) {
    console.warn('docs-credit.js: pickedFile', e);
    Object.assign(s, { note: NONE, form: { kind: 'card' } });
  }
  draw();
}

// One row: what the report says, which debt of the plan it is (a tap changes it), then Yes or Not mine.
function creditRow(row, draw) {
  const lines = (store.get().debts ?? []).filter(x => !GONE.includes(x.status) && !x.rough),
    said = [
      `Balance ${money(row.bal)}`,
      typeof row.limit === 'number' ? `limit ${money(row.limit)}` : '',
      row.pay > 0 ? `payment ${money(row.pay)} a month` : '',
    ],
    drop = () => ((s.rows = s.rows.filter(r => r !== row)), draw()),
    yes = () => {
      store.change(pp => void takeCredit(pp, row, row.to), `From your credit report: ${row.creditor}`);
      drop();
    };
  return h(
    'div',
    { class: 'docask' },
    h('strong', {}, `${row.creditor} \u00b7 ${(DEBT_KINDS[row.kind] ?? DEBT_KINDS.other).name}`),
    h('p', { class: 'muted small' }, `${said.filter(Boolean).join(', ')}. Which debt of your plan is this?`),
    h(
      'div',
      { class: 'chips wrap' },
      lines.map(x => chip(itemName(x, DEBT_KINDS), null, row.to === x.id, () => ((row.to = x.id), draw()))),
      chip('A new one', null, row.to === 'new', () => ((row.to = 'new'), draw()))
    ),
    h(
      'div',
      { class: 'row' },
      btn(row.to === 'new' ? 'Yes, add it' : 'Yes, use these numbers', yes, 'primary small', {
        'aria-label': `Yes: ${row.creditor}`,
      }),
      btn('Not mine', drop, 'ghost small', { 'aria-label': `Not mine: ${row.creditor}` })
    )
  );
}

// One debt of the report by taps: its kind, who it is with, and the three numbers. It becomes a row like the others.
function tapForm(draw) {
  const f = s.form,
    box = (key, label, more = {}) =>
      h(
        'label',
        { class: 'field' },
        h('span', { class: 'label' }, label),
        h('input', {
          type: 'text',
          class: more.text ? '' : 'num',
          inputmode: more.text ? 'text' : 'decimal',
          value: f[key] ?? '',
          oninput: e => (f[key] = e.target.value),
        })
      ),
    n = v => (Number.isFinite(typed(v)) ? typed(v) : undefined),
    add = () => {
      if (n(f.bal) == null) return ((s.note = 'Type the balance in numbers, like 1200.'), draw());
      const row = { creditor: (f.creditor ?? '').trim() || 'A debt', kind: f.kind, bal: n(f.bal), limit: n(f.limit) };
      s.rows = [...s.rows, ...matchCredit(store.get(), [{ ...row, pay: n(f.pay) }])];
      Object.assign(s, { form: null, note: null });
      draw();
    };
  return h(
    'div',
    { class: 'doctaps' },
    h(
      'div',
      { class: 'chips wrap' },
      KINDS.map(k => chip(DEBT_KINDS[k].name, null, f.kind === k, () => ((f.kind = k), draw())))
    ),
    box('creditor', 'Who it is with', { text: true }),
    box('bal', 'Balance'),
    f.kind === 'card' ? box('limit', 'Credit limit') : null,
    box('pay', 'Monthly payment'),
    btn('Add this row', add, 'primary small')
  );
}

export function creditCard(draw) {
  const picker = h('input', {
    type: 'file',
    accept: '.pdf,application/pdf',
    class: 'hide',
    'aria-label': 'File for: Credit report',
    onchange: e => e.target.files[0] && pickedFile(e.target.files[0], draw),
  });
  return h(
    'section',
    { class: 'card doc', id: 'doc-credit' },
    h('h2', {}, 'Credit report'),
    h(
      'p',
      { class: 'muted' },
      'Fills in: every debt in your name, with its balance, limit and payment. Free at annualcreditreport.com: ' +
        'you sign in there yourself and save the report as a PDF.'
    ),
    picker,
    h(
      'div',
      { class: 'row' },
      btn('Choose the file', () => picker.click(), 'primary small', { 'aria-label': 'Choose the file: Credit report' }),
      btn(
        s.form ? 'Hide the taps' : 'Enter it by taps',
        () => ((s.form = s.form ? null : { kind: 'card' }), draw()),
        'ghost small',
        { 'aria-label': 'Enter it by taps: Credit report', 'aria-expanded': String(!!s.form) }
      )
    ),
    s.note ? h('p', { class: 'docnote', role: 'status' }, s.note) : null,
    s.rows.map(row => creditRow(row, draw)),
    s.form ? tapForm(draw) : null
  );
}
