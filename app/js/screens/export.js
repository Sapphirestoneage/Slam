// SPDX-License-Identifier: AGPL-3.0-only
// Export and import: the plan as a spreadsheet with live formulas, for Excel or for Google Sheets, and the way back
// (pick a changed file, see each difference, tick the ones to bring in). Also a CSV file, text to paste, paper.
// The .xlsx is written and read by the export engine both apps share (js/sheet), loaded when a button is tapped; it
// needs a connection for the spreadsheet tool. Everything is made and read on this device. The math: math/bookin.js.
import { h, btn, rail, mount, toast, download } from '../ui.js?v=e13e00cd';
import * as store from '../store.js?v=e13e00cd';
import { book, bookText } from '../math/book.js?v=e13e00cd';
import { withIds, forGoogle, sheetDiff, bringIn } from '../math/bookin.js?v=e13e00cd';
import { afterWork } from '../math/later.js?v=e13e00cd';
import { sheet } from '../math/coach.js?v=e13e00cd';
import { googleCard } from './gsheet.js?v=e13e00cd';
import { terms } from '../terms.js?v=e13e00cd';

const XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
// The shared engine and the spreadsheet tool, loaded on the first tap.
const engine = async () => {
  const [lay, file, tool] = await Promise.all([
    import('../../../js/sheet/planbook.js?v=e13e00cd'),
    import('../../../js/sheet/excel.js?v=e13e00cd'),
    import('../../../js/sheet/load.js?v=e13e00cd'),
  ]);
  return { ...lay, ...file, ExcelJS: await tool.loadExcelJS() };
};
const GOOGLE = [
  'In Google Drive, tap New, then File upload, and pick the file you just got.',
  'Open it there, then tap File, then Save as Google Sheets.',
];

let HISTORY = null,
  kept = {}; // { at, choosing, forG, found, off, done }: see exportScreen
const loadHistory = async () => (HISTORY ??= await (await fetch('data/history.json?v=e13e00cd')).json());

export async function exportScreen(root, go, data) {
  const p = store.get(),
    made = () => book(p, { test: (HISTORY && afterWork(p, HISTORY, p.later ?? {})) || null });
  loadHistory().catch(() => null); // the life-after-work rows join the file once the history is in
  const first = made(),
    parts = [
      [
        'FIRE sheet',
        'FIRE is short for financial independence, retire early. One row for each year from today to 95. ' +
          'Change a blue number and every row follows.',
      ],
      ['My plan', 'Every number of your plan. The ones worked out from others are live formulas.'],
      ...first.tabs.map(t => [t.name, t.title]),
    ];
  // What is on the screen is kept outside it, so a redraw (the window crossing to laptop width) loses nothing.
  // A file's differences are held only while the plan is the one they were worked out against.
  if (kept.at !== p.at) kept = { at: p.at };
  const draw = () => exportScreen(root, go, data),
    { choosing, forG, found, done } = kept, // the two programs; the two lines for Google; a file's differences; how many came in
    off = (kept.off ??= new Set()); // the lines unticked
  const bytes = async google => {
    const e = await engine(),
      rows = made(),
      laid = withIds(e.planBookPlan(rows), rows);
    return e.workbookBuffer(e.ExcelJS, google ? forGoogle(laid) : laid);
  };
  // A changed sheet, from a file or from Google: what is different is shown, and nothing changes yet.
  const read = async buffer => {
    const e = await engine();
    Object.assign(kept, { found: sheetDiff(p, await e.readWorkbook(e.ExcelJS, buffer)), off: new Set(), done: null });
  };
  const make = google => async () => {
    try {
      toast('Making the file...');
      const blob = new Blob([await bytes(google)], { type: XLSX }),
        a = h('a', {
          href: URL.createObjectURL(blob),
          download: google ? 'slam-plan-for-google-sheets.xlsx' : 'slam-plan.xlsx',
        });
      a.click();
      URL.revokeObjectURL(a.href);
      kept.forG = google;
      draw();
    } catch (e) {
      toast(`${e.message || 'The file could not be made.'} The CSV file needs no connection.`);
    }
  };
  const picker = h('input', {
    type: 'file',
    accept: `.xlsx,${XLSX}`,
    class: 'hide',
    'aria-label': 'The changed spreadsheet',
    onchange: async ev => {
      const file = ev.target.files?.[0];
      if (!file) return;
      try {
        toast('Reading the file...');
        await read(await file.arrayBuffer());
      } catch {
        kept.found = { ok: false, why: 'That file could not be read as a spreadsheet, so nothing was changed.' };
        kept.done = null;
      }
      draw();
    },
  });
  const picks = () => (found?.rows ?? []).filter(r => !off.has(r.id)),
    bring = () => {
      const n = picks().length;
      store.change(
        pp => void bringIn(pp, picks()),
        `Brought in ${n} ${n === 1 ? 'change' : 'changes'} from a spreadsheet`
      );
      kept = { at: p.at, done: n };
      draw();
    },
    tick = r =>
      h(
        'li',
        {},
        h(
          'label',
          { class: 'check' },
          h('input', {
            type: 'checkbox',
            checked: off.has(r.id) ? null : true,
            onchange: ev => {
              ev.target.checked ? off.delete(r.id) : off.add(r.id);
              draw();
            },
          }),
          r.say
        )
      );
  mount(
    root,
    rail(go),
    h(
      'main',
      { class: 'plan' },
      btn('← Back to my plan', () => go('plan'), 'ghost small'),
      h('h1', {}, 'Export and import'),
      h(
        'section',
        { class: 'card big' },
        h('h2', {}, 'Your plan as a spreadsheet'),
        h('p', {}, 'Your own numbers are plain. The rest are live formulas, so the file keeps working on its own.'),
        choosing
          ? h(
              'div',
              { class: 'row' },
              btn('Excel (.xlsx)', make(false), 'primary'),
              btn('Google Sheets', make(true), 'primary')
            )
          : btn(
              'Export to a spreadsheet',
              () => {
                kept.choosing = true;
                draw();
              },
              'primary wide'
            ),
        choosing && h('p', { class: 'muted small' }, 'Pick the program you will open it in.'),
        forG &&
          h(
            'div',
            { class: 'tip' },
            h('strong', {}, 'To open it in Google Sheets'),
            h(
              'ol',
              {},
              GOOGLE.map(line => h('li', {}, line))
            )
          ),
        h('p', { class: 'muted small' }, 'The file has these tabs:'),
        h(
          'ul',
          { class: 'list' },
          parts.map(([name, what]) => h('li', {}, h('div', {}, h('strong', {}, name), h('small', {}, terms(what)))))
        ),
        h('p', { class: 'muted small' }, 'The file is made on this device. Nothing is sent anywhere.')
      ),
      googleCard(p, { file: () => bytes(true), read }, draw),
      h(
        'section',
        { class: 'card' },
        h('h2', {}, 'Bring a changed sheet back'),
        h(
          'p',
          {},
          'Change the blue numbers on the tab "My plan", save the file, and pick it here. You see each difference ' +
            'first. Nothing changes until you tap Bring these in.'
        ),
        picker,
        btn(found ? 'Pick another file' : 'Pick the changed file', () => picker.click(), 'ghost wide'),
        h(
          'p',
          { class: 'muted small' },
          'From Google Sheets: File, Download, Microsoft Excel (.xlsx), then pick it here.'
        ),
        found && !found.ok && h('p', { class: 'tip', role: 'status' }, found.why),
        found?.ok &&
          !found.rows.length &&
          h(
            'p',
            { class: 'tip', role: 'status' },
            'Nothing in that file differs from your plan, so nothing was changed.'
          ),
        found?.rows?.length > 0 && h('h3', {}, 'What is different'),
        found?.rows?.length > 0 && h('ul', { class: 'list ticks' }, found.rows.map(tick)),
        found?.rows?.length > 0 &&
          btn(
            picks().length ? `Bring these in (${picks().length})` : 'Tick a line to bring it in',
            bring,
            'primary wide',
            picks().length ? {} : { disabled: true }
          ),
        found?.left?.length > 0 && h('h3', {}, 'Left as they are'),
        found?.left?.length > 0 &&
          h(
            'ul',
            { class: 'list' },
            found.left.map(w => h('li', {}, h('small', {}, w)))
          ),
        done != null &&
          h(
            'div',
            { class: 'tip', role: 'status' },
            h('p', {}, `${done} ${done === 1 ? 'change is' : 'changes are'} in your plan now.`),
            btn('Undo: bring my old plan back', () => store.undo(), 'ghost')
          )
      ),
      h(
        'section',
        { class: 'card' },
        h('h2', {}, 'Other ways to take it out'),
        btn('One-page plan, to print or save as a PDF', () => go('onepage'), 'ghost wide'),
        btn('Download as a CSV file', () => download('slam-plan.csv', sheet(p, data)), 'ghost wide'),
        btn(
          'Copy, to paste into a sheet at cell A1',
          async () => {
            // A browser can refuse the clipboard (no permission, or a page not opened by a tap): say so.
            try {
              if (!navigator.clipboard) throw new Error('no clipboard');
              await navigator.clipboard.writeText(bookText(made()));
              toast('Copied. Paste it at cell A1 so the formulas line up.');
            } catch {
              toast('This browser did not allow the copy. The CSV file holds the same numbers.');
            }
          },
          'ghost wide'
        )
      )
    )
  );
}
