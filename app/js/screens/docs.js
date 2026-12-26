// SPDX-License-Identifier: AGPL-3.0-only
// Bring your documents: one page, seven cards (a pay stub, a W-2, the last tax return, bank and card statements, a
// 401k / IRA / brokerage statement, a loan statement, a benefits summary). One file at a time. The file is read on
// this device (a PDF with text, or a CSV), never uploaded and never stored: only the numbers are kept, and each one
// is Close until the person says it is right. A file with no text (a scan, a photo) gets the same fields as taps.
// The reading is math/docread.js; what a value replaces is math/docfields.js. This file only asks and shows.
import { h, btn, rail, mount, status } from '../ui.js?v=afc8da44';
import * as store from '../store.js?v=afc8da44';
import { terms } from '../terms.js?v=afc8da44';
import {
  DOCS,
  SOURCE,
  KIND_NAME,
  scrub,
  linesOf,
  linesOfText,
  kindOf,
  readDoc,
  unreadable,
} from '../math/docread.js?v=afc8da44';
import { take, keep, confirm, checklist, valuesOf, show } from '../math/docfields.js?v=afc8da44';
import { cardOf } from '../math/doclist.js?v=afc8da44';
import { pdfRows } from '../math/pdf.js?v=afc8da44';
import { readBank } from '../math/bankfile.js?v=afc8da44';
import { sortOut, outAsMinus, remember } from '../math/actual.js?v=afc8da44';
import { tapFields, changeBox } from './docs-taps.js?v=afc8da44';

const SCAN = 'We can\u2019t read this one. It looks like a scan or a photo. Here are the same things as taps.',
  NO_NUMBERS = 'We could not find the numbers on this one. Here are the same things as taps.',
  BROKE = 'We could not read this file. Here are the same things as taps.';
// What this visit knows about each card: a note, a document of another kind waiting for a yes, values that
// disagree, the values just read. Memory only: nothing here is saved, and no text of a file is kept past its read.
const seen = {},
  taps = new Set();
let changing = null,
  WORDS = null;
const loadWords = async () => (WORDS ??= (await (await fetch('data/places.json?v=afc8da44')).json()).words);

// The text of the file, read on this device: its printed lines (scrubbed), and the file's own pieces for the rows.
async function textOf(file) {
  if (/\.pdf$/i.test(file.name)) {
    const { pdfPages } = await import('../../../js/import/pdf-text.js?v=afc8da44'),
      pages = await pdfPages(await file.arrayBuffer(), { max: 12 });
    return { pages, lines: linesOf(pages), blank: unreadable(pages) };
  }
  const text = scrub(await file.text());
  return { text, lines: linesOfText(text), blank: unreadable(text) };
}

// The dated rows of a bank or card file, through the readers the "Bank and card files" page already uses.
async function rowsOf(got) {
  if (got.pages) return outAsMinus(pdfRows(got.pages.map(items => items.map(i => ({ ...i, str: scrub(i.str) })))));
  return readBank(got.text, await import('../../../js/import/csv.js?v=afc8da44'));
}

// Which kind to read a file as when its words do not say: the kind of this card that finds the most.
const bestKind = (card, lines) => card.kinds.map(k => [k, readDoc(lines, k).length]).sort((a, b) => b[1] - a[1])[0][0];

// Open the tap fields of a card with one plain line on why.
function toTaps(card, note) {
  seen[card.id] = { note, clash: [], fresh: [] };
  taps.add(card.id);
}

// Read what one kind of document says, sort it (use it, or ask), and write what can be used. Close until confirmed.
async function use(card, kind, got) {
  // The last 4 and the kind of account say where numbers go. With no number beside them they are not kept.
  const all = readDoc(got.lines, kind),
    values = all.some(x => !/_(acct|kind|type)$/.test(x.k)) ? all : [],
    rows = ['bank', 'card'].includes(kind) ? await rowsOf(got) : [],
    sorted = rows.length ? sortOut(rows, await loadWords(), store.get().places ?? {}) : null;
  if (!values.length && !sorted) return toTaps(card, NO_NUMBERS);
  const t = take(store.get(), kind, values);
  store.change(pp => {
    keep(pp, kind, t.put);
    if (sorted) remember(pp, sorted);
  }, `Read ${SOURCE[kind]}`);
  const note = sorted ? `${rows.length} dated rows were added to what your plan knows about your months.` : null;
  seen[card.id] = { note, clash: t.clash, fresh: t.put.map(x => x.k) };
}

// One file was picked on a card. Any trouble ends in the tap fields, never in an empty page.
async function picked(card, file, draw) {
  seen[card.id] = { note: 'Reading it on this device...', clash: [], fresh: [] };
  draw();
  try {
    const got = await textOf(file),
      kind = got.blank ? null : kindOf(got.lines);
    if (got.blank) toTaps(card, SCAN);
    else if (kind && !card.kinds.includes(kind)) seen[card.id] = { other: { kind, got }, clash: [], fresh: [] };
    else await use(card, kind ?? bestKind(card, got.lines), got);
  } catch (e) {
    console.warn('docs.js: picked', e);
    toTaps(card, BROKE);
  }
  draw();
}

// The file looks like another kind of document: say which, and offer to use it as that.
function otherKind(card, draw) {
  const { kind, got } = seen[card.id].other,
    target = cardOf(kind);
  return h(
    'div',
    { class: 'docask' },
    h('p', {}, `This looks like ${KIND_NAME[kind]}.`),
    h(
      'div',
      { class: 'row' },
      btn(
        `Use it as ${KIND_NAME[kind]}`,
        async () => {
          delete seen[card.id];
          await use(target, kind, got).catch(() => toTaps(target, BROKE));
          draw();
          document.getElementById(`doc-${target.id}`)?.scrollIntoView({ block: 'start' });
        },
        'primary small'
      ),
      btn(
        'Enter it by taps',
        () => {
          toTaps(card, null);
          draw();
        },
        'ghost small'
      )
    )
  );
}

// Two sources disagree: both values, each with where it is from, and one tap to say which is right.
function clashRow(card, c, draw) {
  const settle = x => () => {
    store.change(pp => void confirm(pp, c.k, x.v, x.from), `Picked: ${c.label}`, true);
    seen[card.id].clash = seen[card.id].clash.filter(y => y !== c);
    draw();
  };
  const word = (x, other) => (x.from === other.from ? `${SOURCE[x.from]} from before` : SOURCE[x.from]),
    one = (x, from) => btn(`${show(x.from, c.k, x.v)} from ${from}`, settle(x), 'ghost small');
  return h(
    'div',
    { class: 'docask' },
    h('strong', {}, terms(c.label)),
    h('p', { class: 'muted small' }, 'Two sources say different things. Which one is right?'),
    h(
      'div',
      { class: 'row' },
      one(c.a, word(c.a, c.b)),
      one(c.b, c.a.from === c.b.from ? 'this file' : SOURCE[c.b.from])
    )
  );
}

// One value a document gave: its name, the value, where it was read from, and Yes / Change.
function valueRow(row, draw) {
  const shown = show(row.from, row.k, row.v),
    from = SOURCE[row.from],
    yes = () => {
      store.change(pp => void confirm(pp, row.k, true), `Confirmed: ${row.label}`, true);
      draw();
    },
    change = v => {
      changing = null;
      store.change(pp => void confirm(pp, row.k, v), `Changed: ${row.label}`, true);
      draw();
    };
  return h(
    'li',
    { class: 'docrow' },
    h(
      'div',
      { class: 'what' },
      h('span', {}, terms(row.label)),
      h(
        'small',
        {},
        row.sure ? `From ${from}.` : `Read from ${from}. Is this right?`,
        row.kept ? ' Kept for the tax view.' : ''
      )
    ),
    h('strong', {}, shown),
    status(row.sure ? 'exact' : 'close'),
    row.sure ? h('span', {}) : btn('Yes', yes, 'primary small', { 'aria-label': `Yes: ${row.label} is ${shown}` }),
    btn(
      'Change',
      () => {
        changing = changing === row.k ? null : row.k;
        draw();
      },
      'ghost small',
      { 'aria-label': `Change: ${row.label}` }
    ),
    changing === row.k ? h('div', { class: 'edit' }, changeBox(row, shown, change)) : null
  );
}

// One card: its name, what it fills in, the two ways in, and what it has given so far.
function docCard(card, p, draw) {
  const mine = seen[card.id] ?? { clash: [], fresh: [] },
    rows = valuesOf(p, card),
    quiet = rows.filter(r => r.quiet),
    list = rows.filter(r => !r.quiet),
    picker = h('input', {
      type: 'file',
      accept: '.pdf,application/pdf,.csv,text/csv',
      class: 'hide',
      'aria-label': `File for: ${card.name}`,
      onchange: e => e.target.files[0] && picked(card, e.target.files[0], draw),
    });
  return h(
    'section',
    { class: 'card doc', id: `doc-${card.id}` },
    h('h2', {}, terms(card.name)),
    h('p', { class: 'muted' }, terms(`Fills in: ${card.fills}.`)),
    picker,
    h(
      'div',
      { class: 'row' },
      btn('Choose the file', () => picker.click(), 'primary small', { 'aria-label': `Choose the file: ${card.name}` }),
      btn(
        taps.has(card.id) ? 'Close the taps' : 'Enter it by taps',
        () => {
          if (taps.has(card.id)) taps.delete(card.id);
          else taps.add(card.id);
          draw();
        },
        'ghost small',
        { 'aria-label': `Enter it by taps: ${card.name}`, 'aria-expanded': String(taps.has(card.id)) }
      )
    ),
    mine.note ? h('p', { class: 'docnote', role: 'status' }, mine.note) : null,
    mine.other ? otherKind(card, draw) : null,
    mine.clash.map(c => clashRow(card, c, draw)),
    list.length
      ? h(
          'details',
          { class: 'fold', open: mine.fresh.length || list.some(r => r.k === changing) ? true : null },
          h('summary', {}, `${list.length} ${list.length === 1 ? 'thing' : 'things'} from this document`),
          quiet.length
            ? h('p', { class: 'muted small' }, quiet.map(r => `${r.label}: ${show(r.from, r.k, r.v)}`).join(' \u00b7 '))
            : null,
          h(
            'ul',
            { class: 'list' },
            list.map(r => valueRow(r, draw))
          )
        )
      : null,
    taps.has(card.id) ? tapFields(card, draw) : null
  );
}

// "Got these N things" and "Still need these M": one checklist in two folds. A needed thing opens its card's taps.
function summary(p, draw) {
  const c = checklist(p),
    open = doc => () => {
      taps.add(doc);
      draw();
      document.getElementById(`doc-${doc}`)?.scrollIntoView({ block: 'start' });
    };
  return h(
    'div',
    { class: 'docsum' },
    h(
      'details',
      { class: 'card fold' },
      h('summary', {}, `Got these ${c.got.length} things`),
      h(
        'ul',
        { class: 'list' },
        c.got.map(g => h('li', {}, h('span', {}, g.label), h('small', {}, `from ${SOURCE[g.from]}`)))
      )
    ),
    h(
      'details',
      { class: 'card fold' },
      h('summary', {}, `Still need these ${c.need.length}`),
      h(
        'ul',
        { class: 'list' },
        c.need.map(n =>
          h(
            'li',
            { class: 'skill' },
            h('div', {}, h('span', {}, n.label), h('small', {}, DOCS.find(d => d.id === n.doc).name)),
            btn('Enter it', open(n.doc), 'ghost small', { 'aria-label': `Enter it: ${n.label}` })
          )
        )
      )
    )
  );
}

export function docs(root, go) {
  const out = h('div', {});
  const draw = () => {
    const p = store.get();
    out.replaceChildren(summary(p, draw), ...DOCS.map(card => docCard(card, p, draw)));
  };
  draw();
  mount(
    root,
    rail(go),
    h(
      'main',
      { class: 'place docs' },
      h('h1', {}, 'Bring your documents'),
      h('p', { class: 'lead' }, 'One document at a time. Each one fills in numbers so you do not have to type them.'),
      h(
        'p',
        { class: 'muted small' },
        'Your file is read on this device. It is never uploaded and never stored. Only the numbers are kept.'
      ),
      btn('What to gather: where to find each paper', () => go('gather'), 'ghost small'),
      out
    )
  );
}
