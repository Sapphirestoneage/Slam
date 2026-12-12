// SPDX-License-Identifier: AGPL-3.0-only
// Export: the plan as a spreadsheet with live formulas (.xlsx), as a CSV file, as text to paste, or on paper.
// The .xlsx is written by the export engine both apps share (js/sheet/planbook.js), loaded when the button is
// tapped; it needs a connection for the spreadsheet tool. Everything is made on this device.
<<<<<<< HEAD
import { h, btn, tabs, mount, toast, download } from '../ui.js?v=2412c027';
import * as store from '../store.js?v=2412c027';
import { book, bookText } from '../math/book.js?v=2412c027';
import { afterWork } from '../math/later.js?v=2412c027';
import { sheet } from '../math/coach.js?v=2412c027';

let HISTORY = null;
const loadHistory = async () => (HISTORY ??= await (await fetch('data/history.json?v=2412c027')).json());
=======
import { h, btn, tabs, mount, toast, download } from '../ui.js?v=990e79a4';
import * as store from '../store.js?v=990e79a4';
import { book, bookText } from '../math/book.js?v=990e79a4';
import { afterWork } from '../math/later.js?v=990e79a4';
import { sheet } from '../math/coach.js?v=990e79a4';

let HISTORY = null;
const loadHistory = async () => (HISTORY ??= await (await fetch('data/history.json?v=990e79a4')).json());
>>>>>>> f7ff00c14afdfc71f470b5e49598959a5a2ccea0

export async function exportScreen(root, go, data) {
  const p = store.get(),
    made = () => book(p, { test: HISTORY ? afterWork(p, HISTORY, p.later ?? {}) : null });
  loadHistory().catch(() => null); // the life-after-work rows join the file once the history is in
  const first = made(),
    parts = [
      ['FIRE sheet', 'One row for each year from today to 95. Change a blue number and every row follows.'],
      ['My plan', 'Every number of your plan. The ones worked out from others are live formulas.'],
      ...first.tabs.map(t => [t.name, t.title]),
    ];
  const xlsx = async () => {
    try {
      toast('Making the file...');
<<<<<<< HEAD
      const { planBookFile } = await import('../../../js/sheet/planbook.js?v=2412c027'),
=======
      const { planBookFile } = await import('../../../js/sheet/planbook.js?v=990e79a4'),
>>>>>>> f7ff00c14afdfc71f470b5e49598959a5a2ccea0
        blob = await planBookFile(made()),
        a = h('a', { href: URL.createObjectURL(blob), download: 'slam-plan.xlsx' });
      a.click();
      URL.revokeObjectURL(a.href);
    } catch (e) {
      toast(`${e.message || 'The file could not be made.'} The CSV file needs no connection.`);
    }
  };
  mount(
    root,
    tabs('', go),
    h(
      'main',
      { class: 'plan' },
      btn('← Back to my plan', () => go('plan'), 'ghost small'),
      h('h1', {}, 'Export'),
      h(
        'section',
        { class: 'card big' },
        h('h2', {}, 'Your plan as a spreadsheet'),
        h(
          'p',
          {},
          'Open it in Excel or Google Sheets. Your own numbers are plain. The rest are live formulas, so it keeps working.'
        ),
        btn('Download for Excel or Google Sheets (.xlsx)', xlsx, 'primary wide'),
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
