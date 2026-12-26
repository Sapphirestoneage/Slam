// SPDX-License-Identifier: AGPL-3.0-only
// Bring your documents: one page, seven cards (a pay stub, a W-2, the last tax return, bank and card statements, a
// 401k / IRA / brokerage statement, a loan statement, a benefits summary). One file at a time. The file is read on
// this device (a PDF with text, a CSV, or a picture), never uploaded and never stored: only the numbers are kept, and
// each one is Close until the person says it is right. A picture is stricter (docs-photo.js): nothing of it is in
// the plan before its row gets a Yes. "Read it to me" is docs-call.js. A scan with no text gets the fields as taps.
// A statement never picks its own card, loan or account when the plan has some: the person is asked first.
// The reading is math/docread.js; what a value replaces is math/docfields.js; the questions are docs-ask.js; the
// taps are docs-taps.js. This file only asks and shows.
import { h, btn, rail, mount, status } from '../ui.js?v=599fc49a';
import * as store from '../store.js?v=599fc49a';
import { terms } from '../terms.js?v=599fc49a';
import { DOCS, SOURCE, scrub, linesOf, linesOfText, kindOf, readDoc, unreadable } from '../math/docread.js?v=599fc49a';
import { take, keep, confirm, whichLine, openFields } from '../math/docfields.js?v=599fc49a';
import { checklist, valuesOf, show } from '../math/doccheck.js?v=599fc49a';
import { monthYear } from '../math/fmt.js?v=599fc49a';
import { cardOf } from '../math/doclist.js?v=599fc49a';
import { pdfRows } from '../math/pdf.js?v=599fc49a';
import { readBank } from '../math/bankfile.js?v=599fc49a';
import { sortOut, outAsMinus, remember } from '../math/actual.js?v=599fc49a';
import { tapFields, tapRows, changeBox, aim, openTap, aimLine } from './docs-taps.js?v=599fc49a';
import { otherKind, lostKind, whichAsk, clashes } from './docs-ask.js?v=599fc49a';
import { photo, addPictures, lineFor } from './docs-photo.js?v=599fc49a';
import { callPad, callButton, startCall } from './docs-call.js?v=599fc49a';
import { creditCard } from './docs-credit.js?v=599fc49a';
import { lineDoc } from '../math/gather.js?v=599fc49a';

const SCAN = 'We can\u2019t read this one. It looks like a scan. Take a photo of the paper, or use the taps here.',
  NO_NUMBERS = 'We could not find the numbers on this one. Here are the same things as taps.',
  BROKE = 'We could not read this file. Here are the same things as taps.',
  IMAGE = /\.(?:jpe?g|png|heic|heif|gif|webp|tiff?|bmp)$/i;
// What this visit knows about each card: a note, a document of another kind waiting for a yes, a statement waiting
// for "which card is this?", values that disagree, the values just read. Memory only: nothing here is saved, and no
// text of a file is kept past this visit.
const seen = {},
  taps = new Set();
let changing = null,
  WORDS = null,
  chosen = null; // opened from one line of What to gather: { card, kind, line, name }. Its papers go to that line.
const loadWords = async () => (WORDS ??= (await (await fetch('data/places.json?v=599fc49a')).json()).words);

// The text of the file, read on this device: its printed lines (scrubbed), and the file's own pieces for the rows.
async function textOf(file) {
  if (/\.pdf$/i.test(file.name)) {
    const { pdfPages } = await import('../../../js/import/pdf-text.js?v=599fc49a'),
      pages = await pdfPages(await file.arrayBuffer(), { max: 12 });
    return { pages, lines: linesOf(pages), blank: unreadable(pages) };
  }
  const text = scrub(await file.text());
  return { text, lines: linesOfText(text), blank: unreadable(text) };
}

// The dated rows of a bank or card file, through the readers the "Bank and card files" page already uses.
async function rowsOf(got) {
  if (got.pages) return outAsMinus(pdfRows(got.pages.map(items => items.map(i => ({ ...i, str: scrub(i.str) })))));
  return readBank(got.text, await import('../../../js/import/csv.js?v=599fc49a'));
}

// Which kind to read a file as when its words do not say: the kind of this card that finds the most.
const bestKind = (card, lines) => card.kinds.map(k => [k, readDoc(lines, k).length]).sort((a, b) => b[1] - a[1])[0][0];

// Open the tap fields of a card with one plain line on why.
function toTaps(card, note) {
  seen[card.id] = { note, clash: [], fresh: [] };
  taps.add(card.id);
}

// The dated rows in words: how many, and the months they cover.
function rowsNote(rows) {
  const days = rows
      .map(r => r.date)
      .filter(Boolean)
      .sort(),
    month = d => monthYear(new Date(`${d.slice(0, 7)}-15T12:00:00`)),
    span = !days.length
      ? ''
      : month(days[0]) === month(days.at(-1))
        ? ` (${month(days[0])})`
        : ` (${month(days[0])} to ${month(days.at(-1))})`;
  return `${rows.length} dated rows${span} were added to what your plan knows about your months.`;
}

// Read what one kind of document says. No number: the taps, and a way to say it is another kind of paper. A
// statement, and the plan has cards (loans, accounts) that do not carry its last 4: ask which one, write nothing yet.
async function read(card, kind, got) {
  // The last 4 and the kind of account say where numbers go. With no number beside them they are not kept.
  const all = readDoc(got.lines, kind),
    values = all.some(x => !/_(acct|kind|type)$/.test(x.k)) ? all : [],
    rows = ['bank', 'card'].includes(kind) ? await rowsOf(got) : [],
    sorted = rows.length ? sortOut(rows, await loadWords(), store.get().places ?? {}) : null;
  if (!values.length && !sorted) {
    toTaps(card, NO_NUMBERS);
    seen[card.id].lost = { kind, got };
    return;
  }
  const doc = { kind, values, sorted, note: sorted ? rowsNote(rows) : null },
    to = chosen?.kind === kind ? chosen.line : null,
    ask = to ? null : whichLine(store.get(), kind, values);
  if (ask) seen[card.id] = { which: { ...doc, ask }, clash: [], fresh: [] };
  else finish(card, doc, to);
}

// Sort the values (use it, or ask) and write what can be used: Close until confirmed. to: the line the person picked.
function finish(card, doc, to) {
  const { kind, values, sorted, note } = doc,
    t = take(store.get(), kind, values, to);
  store.change(pp => {
    keep(pp, kind, t.put, to);
    if (sorted) remember(pp, sorted);
  }, `Read ${SOURCE[kind]}`);
  const acct = values.find(x => /_acct$/.test(x.k))?.v ?? null,
    line = t.put.map(x => store.get().docs?.values?.[x.k]?.line).find(Boolean) ?? null;
  // A good read closes the taps a scan had opened. What this paper did not show is asked for right under it.
  taps.delete(card.id);
  aim(kind, acct, line);
  seen[card.id] = {
    note,
    clash: t.clash,
    fresh: t.put.map(x => x.k),
    read: values.length ? { kind, acct, line } : null,
  };
}

// One file was picked on a card. Any trouble ends in the tap fields, never in an empty page.
async function picked(card, file, draw) {
  if (/^image\//.test(file.type) || IMAGE.test(file.name)) return addPictures(card, [file], draw, toTaps, 'file');
  seen[card.id] = { note: 'Reading it on this device...', clash: [], fresh: [] };
  draw();
  try {
    const got = await textOf(file),
      kind = got.blank ? null : kindOf(got.lines);
    if (got.blank) toTaps(card, SCAN);
    else if (kind && !card.kinds.includes(kind)) seen[card.id] = { other: { kind, got }, clash: [], fresh: [] };
    else await read(card, kind ?? chosen?.kind ?? bestKind(card, got.lines), got);
  } catch (e) {
    console.warn('docs.js: picked', e);
    toTaps(card, BROKE);
  }
  draw();
}

// The person said which kind of paper the file is: read it as that, on the card that takes that kind.
const readAs = (card, got, draw) => async kind => {
  const target = cardOf(kind);
  delete seen[card.id];
  taps.delete(card.id);
  await read(target, kind, got).catch(() => toTaps(target, BROKE));
  draw();
  document.getElementById(`doc-${target.id}`)?.scrollIntoView({ block: 'start' });
};

// One value a document gave: its name, the value, where it was read from, and Yes / Change. A row of a picture
// (docs-photo.js) brings its own note and its own yes, and has no buttons while it waits its turn (open: false).
function valueRow(row, draw) {
  const shown = show(row.from, row.k, row.v),
    from = SOURCE[row.from],
    key = row.key ?? row.k,
    said = v => `${v == null ? 'Confirmed' : 'Changed'}: ${row.label}`,
    change = v => {
      changing = null;
      if (row.yes) row.yes(v);
      else store.change(pp => void confirm(pp, row.k, v ?? true), said(v), true);
      draw();
    },
    edit = () => ((changing = changing === key ? null : key), draw()),
    on = row.open !== false,
    yes = btn('Yes', () => change(), 'primary small', { 'aria-label': `Yes: ${row.label} is ${shown}` });
  return h(
    'li',
    { class: 'docrow' },
    h(
      'div',
      { class: 'what' },
      h('span', {}, terms(row.label)),
      row.note ??
        h(
          'small',
          {},
          row.from === 'you' ? 'Your own number.' : row.sure ? `From ${from}.` : `Read from ${from}. Is this right?`,
          row.kept ? ' Kept for the tax view.' : ''
        )
    ),
    h('strong', {}, shown),
    // Exact once the person said so. Until then the row asks, with no pill: "Close" read as a button here.
    row.sure ? status('exact') : h('span', {}),
    row.sure || !on ? h('span', {}) : yes,
    on ? btn('Change', edit, 'ghost small', { 'aria-label': `Change: ${row.label}` }) : null,
    changing === key ? h('div', { class: 'edit' }, changeBox(row, shown, change)) : null
  );
}

// What the paper just read did not show, with the same fields as taps right there.
function notFound(card, mine, p, draw) {
  const lack = mine.read ? openFields(p, mine.read.kind, mine.read.acct, mine.read.line).need : [];
  if (!lack.length) return null;
  return h(
    'div',
    { class: 'docask' },
    h('p', {}, `Not found on this paper: ${lack.map(f => f.label).join(', ')}.`),
    taps.has(card.id) ? null : tapRows(mine.read.kind, lack, draw)
  );
}

// The values a card has: a fold that is open while something waits for a Yes. Under the list, after every value
// has been in view, one button says Yes to all of them. A value two sources disagree on is never part of that.
function valueList(mine, list, quiet, draw) {
  const asked = mine.clash.map(c => c.k),
    wait = list.filter(r => !r.sure && !asked.includes(r.k)),
    yesAll = () => {
      store.change(pp => wait.forEach(r => void confirm(pp, r.k, true)), `Confirmed: ${wait.length} things`, true);
      draw();
    },
    things = `${list.length} ${list.length === 1 ? 'thing' : 'things'} read here`;
  return h(
    'details',
    { class: 'fold', open: (mine.fresh.length && wait.length) || list.some(r => r.k === changing) ? true : null },
    h('summary', {}, wait.length ? `${things}, ${wait.length} to check` : `${things}, all checked`),
    quiet.length
      ? h('p', { class: 'muted small' }, quiet.map(r => `${r.label}: ${show(r.from, r.k, r.v)}`).join(' \u00b7 '))
      : null,
    h(
      'ul',
      { class: 'list' },
      list.map(r => valueRow(r, draw))
    ),
    wait.length > 1 ? btn(`Yes, all ${wait.length} of these are right`, yesAll, 'primary small') : null
  );
}

// One card: its name, what it fills in, the two ways in, and what it has given so far.
function docCard(card, p, draw) {
  const mine = seen[card.id] ?? { clash: [], fresh: [] },
    rows = valuesOf(p, card),
    list = rows.filter(r => !r.quiet),
    picker = h('input', {
      type: 'file',
      accept: '.pdf,application/pdf,.csv,text/csv,image/*',
      class: 'hide',
      'aria-label': `File for: ${card.name}`,
      onchange: e => e.target.files[0] && picked(card, e.target.files[0], draw),
    }),
    as = got => readAs(card, got, draw),
    mineTo = chosen?.card === card.id ? chosen : null,
    shot = photo(card, draw, toTaps, valueRow);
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
      shot.buttons,
      btn(
        taps.has(card.id) ? 'Hide the taps' : 'Enter it by taps',
        () => {
          if (taps.has(card.id)) taps.delete(card.id);
          else taps.add(card.id);
          draw();
        },
        'ghost small',
        { 'aria-label': `Enter it by taps: ${card.name}`, 'aria-expanded': String(taps.has(card.id)) }
      ),
      callButton(card, draw, mineTo)
    ),
    callPad(card, draw, mineTo),
    mine.note ? h('p', { class: 'docnote', role: 'status' }, mine.note) : null,
    shot.part,
    mine.other
      ? otherKind(
          mine,
          as(mine.other.got),
          () => {
            toTaps(card, null);
            draw();
          },
          draw
        )
      : null,
    mine.lost ? lostKind(mine, as(mine.lost.got)) : null,
    mine.which
      ? whichAsk(mine, to => {
          finish(card, mine.which, to);
          draw();
        })
      : null,
    clashes(mine, draw),
    list.length
      ? valueList(
          mine,
          list,
          rows.filter(r => r.quiet),
          draw
        )
      : null,
    notFound(card, mine, p, draw),
    taps.has(card.id) ? tapFields(card, draw) : null
  );
}

// "Got these N things" and "Still need these M": one checklist in two folds. A needed thing opens its own tap.
function summary(p, draw) {
  const c = checklist(p),
    open = n => () => {
      taps.add(n.doc);
      openTap(
        DOCS.find(d => d.id === n.doc),
        n.k
      );
      draw();
      document.getElementById(`doc-${n.doc}`)?.scrollIntoView({ block: 'start' });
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
            btn('Enter it', open(n), 'ghost small', { 'aria-label': `Enter it: ${n.label}` })
          )
        )
      )
    )
  );
}

export function docs(root, go) {
  const out = h('div', {}),
    qs = new URLSearchParams(location.hash.split('?')[1] ?? ''),
    how = qs.get('how');
  // One line of What to gather: only its card shows, and nothing asks which card, loan or account it is.
  chosen = lineDoc(store.get(), qs.get('line'));
  DOCS.forEach(c => delete lineFor[c.id]);
  aimLine(chosen);
  if (chosen) lineFor[chosen.card] = chosen.line;
  if (chosen && how === 'taps') taps.add(chosen.card);
  if (chosen && how === 'call') startCall(chosen.card);
  const draw = () => {
    const p = store.get(),
      cards = DOCS.filter(c => !chosen || c.id === chosen.card).map(card => docCard(card, p, draw));
    out.replaceChildren(...(chosen ? cards : [summary(p, draw), ...cards, creditCard(draw)]));
  };
  draw();
  if (how === 'credit') setTimeout(() => document.getElementById('doc-credit')?.scrollIntoView({ block: 'start' }));
  mount(
    root,
    rail(go),
    h(
      'main',
      { class: 'place docs' },
      h('h1', {}, chosen ? chosen.name : 'Bring your documents'),
      h(
        'p',
        { class: 'lead' },
        chosen
          ? 'Bring its statement in any way below. The numbers go to this one: nothing asks which it is.'
          : 'One document at a time. Each one fills in numbers so you do not have to type them.'
      ),
      h(
        'p',
        { class: 'muted small' },
        'What works: a photo or a screenshot of the paper, a PDF with text in it (one you downloaded from your bank, ' +
          'payroll or tax site) or a CSV file. On a call, "Read it to me" takes the numbers one by one.'
      ),
      h(
        'p',
        { class: 'muted small' },
        'Your file or picture is read on this device. It is never uploaded and never stored. Only the numbers are ' +
          'kept, and from a bank file the names of the places you paid.'
      ),
      btn(chosen ? 'Back to the list' : 'What to gather: where to find each paper', () => go('gather'), 'ghost small'),
      out
    )
  );
}
