// SPDX-License-Identifier: AGPL-3.0-only
// Teach the plan with real months: pick a file from the bank or card (CSV) and it adds to what the plan knows.
// The screen shows what has been learned so far, offers to bring the plan up to date one tap at a time, and says
// what to add next. The file is read on this device. Monthly totals, the bills that repeat and the paycheck are
// kept with the plan (p.months, p.paySeen). What each place got (p.seen) and the groups picked for places
// (p.places) stay on this device unless the person shares them (forAccount in math/actual.js).
<<<<<<< HEAD
import { h, btn, tabs, mount, math, toast } from '../ui.js?v=2412c027';
import * as store from '../store.js?v=2412c027';
import { lineChart } from '../chart.js?v=2412c027';
import { sortOut, outAsMinus, remember, learned, versus, GROUPS, SKIP } from '../math/actual.js?v=2412c027';
import { money, short, monthYear } from '../math/fmt.js?v=2412c027';

let WORDS = null,
  rows = null; // the rows of the files picked this visit; never saved
const loadWords = async () => (WORDS ??= (await (await fetch('data/places.json?v=2412c027')).json()).words);
=======
import { h, btn, tabs, mount, math, toast } from '../ui.js?v=990e79a4';
import * as store from '../store.js?v=990e79a4';
import { lineChart } from '../chart.js?v=990e79a4';
import { sortOut, outAsMinus, remember, learned, versus, GROUPS, SKIP } from '../math/actual.js?v=990e79a4';
import { money, short, monthYear } from '../math/fmt.js?v=990e79a4';

let WORDS = null,
  rows = null; // the rows of the files picked this visit; never saved
const loadWords = async () => (WORDS ??= (await (await fetch('data/places.json?v=990e79a4')).json()).words);
>>>>>>> f7ff00c14afdfc71f470b5e49598959a5a2ccea0
const SURE = { exact: 'Exact', close: 'Close', guess: 'A first look' };
const EVERY = { week: 'every week', two_weeks: 'every two weeks', twice: 'twice a month', month: 'once a month' };

async function read(files) {
<<<<<<< HEAD
  const csv = await import('../../../js/import/csv.js?v=2412c027'),
=======
  const csv = await import('../../../js/import/csv.js?v=990e79a4'),
>>>>>>> f7ff00c14afdfc71f470b5e49598959a5a2ccea0
    all = [];
  for (const f of files) {
    const table = csv.parseCsv(await f.text());
    if (table.length > 1) all.push(...outAsMinus(csv.toTransactions(table, csv.guessMap(table[0]))));
  }
  return all;
}

export async function actual(root, go) {
  const words = await loadWords(),
    again = () => actual(root, go);
  // Sort this visit's rows (again after a place is moved) and add them to what the plan knows.
  const got = rows ? sortOut(rows, words, store.get().places ?? {}) : null;
  if (got) store.change(pp => void remember(pp, got), null, true, false);
  const p = store.get(),
    know = learned(p),
    v = versus(p);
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
  const use = offers => {
    store.change(pp => {
      for (const o of offers)
        for (const [k, val] of Object.entries(o.set)) {
          pp.a[k] = val;
          pp.st[k] = o.id === 'pay' ? 'exact' : know.sure;
        }
    }, 'Plan updated from your files');
    again();
  };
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
    store.change(pp => void ((pp.places ??= {})[name] = group), null, true, false);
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
          h('option', { value: k, selected: (LEFT.includes(x.group) ? SKIP : x.group) === k ? true : null }, l)
        )
      )
    );
  const label = ym => monthYear(new Date(`${ym}-15T12:00`));
  mount(
    root,
    tabs('', go),
    h(
      'main',
      { class: 'plan' },
      btn('← Back to my plan', () => go('plan'), 'ghost small'),
      h('h1', {}, 'Teach your plan with real months'),
      h(
        'section',
        { class: 'card' },
        h(
          'p',
          {},
          'Pick the file your bank or card lets you download (CSV). Every file you add makes the plan know more.'
        ),
        picker,
        btn(know ? 'Add more files' : 'Pick a file', () => picker.click(), know ? 'ghost' : 'primary wide'),
        h(
          'p',
          { class: 'muted small' },
          'The file is read on this device, and the rows are never kept. Monthly totals and your paycheck are kept ' +
            'with your plan. The names of places stay on this device unless you turn on sharing them, on Profile.'
        )
      ),
      know
        ? h(
            'section',
            { class: 'card' },
            h(
              'div',
              { class: 'label' },
              `${know.months} ${know.months === 1 ? 'month' : 'months'} · ${know.rows} rows · ${SURE[know.sure]}`
            ),
            h('h2', {}, 'What your files have taught your plan'),
            h(
              'ul',
              { class: 'list stmt' },
              h('li', {}, h('span', {}, 'An average month of spending'), h('strong', {}, money(know.total))),
              know.pay
                ? h(
                    'li',
                    {},
                    h('span', {}, know.pay.every ? `Paycheck, ${EVERY[know.pay.every]}` : 'One paycheck seen'),
                    h('strong', {}, money(know.pay.amount))
                  )
                : null,
              know.repeats.length
                ? h(
                    'li',
                    {},
                    h('span', {}, `${know.repeats.length} bills that repeat`),
                    h('strong', {}, `${money(know.repeatTotal)} a month`)
                  )
                : null,
              know.debt > 0
                ? h('li', {}, h('span', {}, 'Card and loan payments'), h('strong', {}, `${money(know.debt)} a month`))
                : null
            ),
            know.next.length ? h('div', { class: 'label' }, 'To teach it more') : null,
            know.next.map(n => h('p', { class: 'muted small' }, n)),
            btn(
              'Forget what the files taught',
              () => {
                store.change(pp => {
                  for (const k of ['months', 'seen', 'paySeen', 'learnedAt', 'actual', 'repeats']) delete pp[k];
                }, 'File history cleared');
                rows = null;
                again();
              },
              'link'
            )
          )
        : null,
      know?.offers.length
        ? h(
            'section',
            { class: 'card big' },
            h('h2', {}, 'Your plan can catch up'),
            h(
              'ul',
              { class: 'list' },
              know.offers.map(o =>
                h(
                  'li',
                  {},
                  h('span', {}, o.line),
                  btn(`Use ${money(o.seen)}`, () => use([o]), 'primary small')
                )
              )
            ),
            know.offers.length > 1 ? btn('Use all of them', () => use(know.offers), 'ghost wide') : null
          )
        : null,
      v
        ? h(
            'section',
            { class: 'card' },
            h('div', { class: 'label' }, `${v.when}, an average month`),
            h(
              'h2',
              {},
              Math.abs(v.diff) < 25
                ? `You spent what you planned: ${money(v.actual)} a month.`
                : `You spent ${money(v.actual)} a month. Your plan says ${money(v.plan)}.`
            ),
            h('ul', { class: 'list' }, v.rows.map(pair)),
            math(v.how)
          )
        : null,
      know && know.trend.length > 1
        ? h(
            'section',
            { class: 'card' },
            h('h2', {}, 'Month by month'),
            lineChart({
              xs: know.trend.map((_, i) => i),
              ys: know.trend.map(t => t.total),
              names: ['Spending'],
              xLabel: i => label(know.trend[Math.round(i)]?.ym ?? know.from),
              yLabel: short,
              tip: i => `${label(know.trend[i].ym)}: ${money(know.trend[i].total)}`,
              title: 'What you spent in each month',
            })
          )
        : null,
      know?.repeats.length
        ? h(
            'details',
            { class: 'card' },
            h('summary', {}, `Bills that repeat: ${money(know.repeatTotal)} a month ▸`),
            h(
              'ul',
              { class: 'list stmt' },
              know.repeats.map(r => h('li', {}, h('span', {}, r.name), h('strong', {}, money(r.amount))))
            )
          )
        : null,
      got
        ? h(
            'section',
            { class: 'card' },
            h('h2', {}, 'The biggest places in these files'),
            h(
              'p',
              { class: 'muted small' },
              'In the wrong group? Pick the right one and the totals follow. It is remembered.'
            ),
            h('ul', { class: 'list' }, got.places.map(place))
          )
        : null
    )
  );
}
const LEFT = ['pay', 'transfer', 'debt', SKIP];
