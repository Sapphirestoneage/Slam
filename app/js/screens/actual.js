// SPDX-License-Identifier: AGPL-3.0-only
// Plan versus what happened: pick a file from the bank or card (CSV), see a real month next to the plan, move any
// place that landed in the wrong group, and take the real numbers into the plan with one tap. The file is read on
// this device. Only the totals are kept (p.actual) and the groups picked for places (p.places).
import { h, btn, tabs, mount, math, toast } from '../ui.js?v=1fbe8b77';
import * as store from '../store.js?v=1fbe8b77';
import { sortOut, outAsMinus, versus, GROUPS, SKIP } from '../math/actual.js?v=1fbe8b77';
import { money } from '../math/fmt.js?v=1fbe8b77';

let WORDS = null,
  rows = null; // the rows of the files picked this visit; never saved
const loadWords = async () => (WORDS ??= (await (await fetch('data/places.json?v=1fbe8b77')).json()).words);

async function read(files) {
  const csv = await import('../../../js/import/csv.js?v=1fbe8b77'),
    all = [];
  for (const f of files) {
    const table = csv.parseCsv(await f.text());
    if (table.length > 1) all.push(...outAsMinus(csv.toTransactions(table, csv.guessMap(table[0]))));
  }
  return all;
}

export async function actual(root, go) {
  const words = await loadWords(),
    p = store.get(),
    got = rows ? sortOut(rows, words, p.places ?? {}) : null,
    shown = got ?? p.actual ?? null,
    v = versus(p, shown),
    again = () => actual(root, go);
  if (got)
    store.change(
      pp => {
        // The totals only. The list of places stays on this screen.
        pp.actual = { ...got, places: undefined, at: new Date().toISOString() };
      },
      null,
      true,
      false
    );
  const picker = h('input', {
    type: 'file',
    accept: '.csv,text/csv',
    multiple: true,
    class: 'hide',
    onchange: async e => {
      const found = await read([...e.target.files]);
      if (!found.length) return toast('No rows with a date and an amount in that file. Export a CSV from your bank.');
      rows = found;
      again();
    },
  });
  const top = Math.max(1, ...(v?.rows ?? []).flatMap(r => [r.plan, r.actual]));
  const pair = r =>
    h(
      'li',
      { class: 'vs' },
      h(
        'div',
        { class: 'vtop' },
        h('span', {}, r.label),
        h('strong', {}, `${money(r.actual)} `, h('small', {}, `plan ${money(r.plan)}`))
      ),
      h('div', { class: 'fbar' }, h('i', { style: `width:${Math.round((100 * r.actual) / top)}%` })),
      h('div', { class: 'fbar plan' }, h('i', { style: `width:${Math.round((100 * r.plan) / top)}%` }))
    );
  const move = (name, group) => {
    store.change(
      pp => {
        (pp.places ??= {})[name] = group;
      },
      null,
      true,
      false
    );
    again();
  };
  const place = x =>
    h(
      'li',
      {},
      h(
        'div',
        {},
        h('strong', {}, x.name),
        h('small', {}, `${money(x.total)} in ${x.count} ${x.count === 1 ? 'row' : 'rows'}`)
      ),
      h(
        'select',
        { 'aria-label': `Group for ${x.name}`, onchange: e => move(x.name, e.target.value) },
        [...GROUPS, [SKIP, 'Leave out (transfer or debt payment)']].map(([k, l]) =>
          h('option', { value: k, selected: x.group === k ? true : null }, l)
        )
      )
    );
  mount(
    root,
    tabs('menu', go),
    h(
      'main',
      { class: 'plan' },
      btn('← Back to my plan', () => go('plan'), 'ghost small'),
      h('h1', {}, 'Plan versus what happened'),
      h(
        'section',
        { class: 'card' },
        h('p', {}, 'Pick the file your bank or card lets you download (CSV). One file or a few, one month or many.'),
        picker,
        btn(shown ? 'Pick new files' : 'Pick a file', () => picker.click(), shown ? 'ghost' : 'primary wide'),
        h(
          'p',
          { class: 'muted small' },
          'The file is read on this device. Only the monthly totals are kept with your plan.'
        )
      ),
      v
        ? h(
            'section',
            { class: 'card big' },
            h('div', { class: 'label' }, `${v.when}, a month`),
            h(
              'h2',
              {},
              Math.abs(v.diff) < 25
                ? `You spent what you planned: ${money(v.actual)} a month.`
                : `You spent ${money(v.actual)} a month. Your plan says ${money(v.plan)}.`
            ),
            h('ul', { class: 'list' }, v.rows.map(pair)),
            math(v.how),
            btn(
              'Use what happened as my numbers',
              () => {
                store.change(pp => {
                  for (const r of v.rows) {
                    pp.a[r.k] = Math.round(r.actual / 10) * 10;
                    pp.st[r.k] = 'exact';
                  }
                }, 'Spending set from your statement');
                go('plan');
              },
              'primary wide'
            )
          )
        : null,
      got
        ? h(
            'section',
            { class: 'card' },
            h('h2', {}, 'The biggest places'),
            h(
              'p',
              { class: 'muted small' },
              'In the wrong group? Pick the right one and the totals follow. It is remembered.'
            ),
            h('ul', { class: 'list' }, got.places.map(place))
          )
        : shown
          ? h('p', { class: 'muted' }, 'Pick the files again to move a place to another group.')
          : null
    )
  );
}
