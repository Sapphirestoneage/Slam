// SPDX-License-Identifier: AGPL-3.0-only
// Export: the plan as a spreadsheet with live formulas, for Excel or for Google Sheets. Also a CSV file, text to
// paste, paper. The .xlsx is written by the export engine both apps share (js/sheet), loaded when a button is tapped; it
// needs a connection for the spreadsheet tool. Everything is made on this device. The Google copy: math/bookin.js.
import { h, btn, rail, mount, toast, download } from '../ui.js?v=613af74e';
import * as store from '../store.js?v=613af74e';
import { book, bookText } from '../math/book.js?v=613af74e';
import { forGoogle } from '../math/bookin.js?v=613af74e';
import { afterWork } from '../math/later.js?v=613af74e';
import { sheet } from '../math/coach.js?v=613af74e';

const XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
// The shared engine and the spreadsheet tool, loaded on the first tap.
const engine = async () => {
  const [lay, file, tool] = await Promise.all([
    import('../../../js/sheet/planbook.js?v=613af74e'),
    import('../../../js/sheet/excel.js?v=613af74e'),
    import('../../../js/sheet/load.js?v=613af74e'),
  ]);
  return { ...lay, ...file, ExcelJS: await tool.loadExcelJS() };
};
const GOOGLE = [
  'In Google Drive, tap New, then File upload, and pick the file you just got.',
  'Open it there, then tap File, then Save as Google Sheets.',
];

let HISTORY = null;
const loadHistory = async () => (HISTORY ??= await (await fetch('data/history.json?v=613af74e')).json());

export async function exportScreen(root, go, data, state = {}) {
  const p = store.get(),
    made = () => book(p, { test: HISTORY ? afterWork(p, HISTORY, p.later ?? {}) : null });
  loadHistory().catch(() => null); // the life-after-work rows join the file once the history is in
  const first = made(),
    parts = [
      ['FIRE sheet', 'One row for each year from today to 95. Change a blue number and every row follows.'],
      ['My plan', 'Every number of your plan. The ones worked out from others are live formulas.'],
      ...first.tabs.map(t => [t.name, t.title]),
    ];
  let choosing = false, // the two programs show once Export is tapped
    forG = false; // the two lines for Google show once that file is made
  const draw = () => exportScreen(root, go, data, { choosing, forG });
  ({ choosing, forG } = { choosing, forG, ...state });
  const make = google => async () => {
    try {
      toast('Making the file...');
      const e = await engine(),
        rows = made(),
        laid = e.planBookPlan(rows),
        blob = new Blob([await e.workbookBuffer(e.ExcelJS, google ? forGoogle(laid) : laid)], { type: XLSX }),
        a = h('a', {
          href: URL.createObjectURL(blob),
          download: google ? 'slam-plan-for-google-sheets.xlsx' : 'slam-plan.xlsx',
        });
      a.click();
      URL.revokeObjectURL(a.href);
      forG = google;
      draw();
    } catch (e) {
      toast(`${e.message || 'The file could not be made.'} The CSV file needs no connection.`);
    }
  };
  mount(
    root,
    rail(go),
    h(
      'main',
      { class: 'plan' },
      btn('← Back to my plan', () => go('plan'), 'ghost small'),
      h('h1', {}, 'Export'),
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
                choosing = true;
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
        h(
          'ul',
          { class: 'list' },
          parts.map(([name, what]) => h('li', {}, h('div', {}, h('strong', {}, name), h('small', {}, what))))
        ),
        h('p', { class: 'muted small' }, 'The file is made on this device. Nothing is sent anywhere.')
      ),
      h(
        'section',
        { class: 'card' },
        h('h2', {}, 'Other ways out'),
        btn('Download as a CSV file', () => download('slam-plan.csv', sheet(p, data)), 'ghost wide'),
        btn(
          'Copy, to paste into a sheet at cell A1',
          async () => {
            await navigator.clipboard?.writeText(bookText(made()));
            toast('Copied. Paste it at cell A1 so the formulas line up.');
          },
          'ghost wide'
        ),
        btn(
          'Print my plan',
          () => {
            go('plan');
            setTimeout(() => window.print(), 400);
          },
          'ghost wide'
        )
      )
    )
  );
}
