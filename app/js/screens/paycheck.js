// SPDX-License-Identifier: AGPL-3.0-only
// My paycheck: one paycheck rebuilt line by line from what the person taps in (math/paycheck.js), set beside the
// real stub, and carried through the year: the W-2 boxes, and a refund or an amount to pay. Everything entered is
// kept in p.pay (the job that started mid-year in p.taxx). This file only asks and shows.
import { h, btn, chip, rail, mount, math, back } from '../ui.js?v=afc8da44';
import * as store from '../store.js?v=afc8da44';
import { terms } from '../terms.js?v=afc8da44';
import { rebuild, compare, projectYear, PERIODS, PRETAX, AFTER, OFF_BY } from '../math/paycheck.js?v=afc8da44';
import { taxFacts } from '../math/tax.js?v=afc8da44';
import { REF } from '../math/ref.js?v=afc8da44';
import { money, cents } from '../math/fmt.js?v=afc8da44';
import { field } from './ledger-fields.js?v=afc8da44';
import { numField, changePart, fold, lines, facts } from './tax-fields.js?v=afc8da44';

// Amounts to tap. A tapped one is saved as a guess; the box beside it takes the exact number.
const GROSS = {
    week: [500, 750, 1000, 1500, 2000, 3000],
    two_weeks: [1500, 2000, 2500, 3000, 4000, 5000],
    twice: [1500, 2000, 2500, 3000, 4000, 5000],
    month: [3000, 4000, 5000, 6500, 8000, 10000],
  },
  LINE = [25, 50, 100, 200, 400],
  SO_FAR = [10000, 20000, 40000, 60000],
  KIDS = [1, 2, 3];
// The W-2 boxes shown, in the order of the form. Boxes 16 to 19 show only when there is state or city tax.
const BOXES = [
  ['box1', '1', 'Wages, tips, other pay'],
  ['box2', '2', 'Federal income tax withheld'],
  ['box3', '3', 'Social Security wages'],
  ['box4', '4', 'Social Security tax withheld'],
  ['box5', '5', 'Medicare wages'],
  ['box6', '6', 'Medicare tax withheld'],
];
const LOCAL = [
  ['box16', '16', 'State wages'],
  ['box17', '17', 'State income tax'],
  ['box19', '19', 'Local income tax'],
];
// Lines the person tapped to add that have no amount yet.
const adding = new Set();

export function paycheck(root, go, data) {
  const out = h('div', {});
  const draw = () => out.replaceChildren(...body(store.get(), go, data, draw).flat().filter(Boolean));
  draw();
  mount(
    root,
    rail(go),
    h(
      'main',
      { class: 'plan paycheck' },
      btn('\u2190 Back', back, 'ghost small'),
      h('h1', {}, 'My paycheck'),
      h('p', { class: 'muted' }, 'One paycheck, line by line, and what it adds up to for the year.'),
      out
    )
  );
}

function body(p, go, data, draw) {
  const pay = p.pay ?? {},
    a = p.a ?? {},
    // How often: what this page holds, or the answer already on the plan when it is one of the four.
    every = pay.every ?? (PERIODS[a.pay_every] ? a.pay_every : null),
    ready = pay.gross > 0 && every && a.filing && a.state,
    input = { ...pay, every, filing: a.filing, place: a.state, stateRate: a.state_rate ?? 0 },
    built = ready ? rebuild(input) : null;
  return [
    payCard(p, data, every, draw),
    facts(p, data, draw),
    w4Fold(pay, draw),
    linesCard(pay, draw),
    built
      ? [stubCard(built), compareFold(pay, built, draw), yearCard(p, input, draw)]
      : h('p', { class: 'muted' }, 'Your stub shows here once the pay, how often, and the two tax taps are in.'),
    btn('See the year as a tax form', () => go('taxview'), 'ghost wide'),
  ];
}

// How often, then the gross pay of one paycheck (its quick taps go by how often).
function payCard(p, data, every, draw) {
  const often = data.questions.find(q => q.id === 'pay_every').options.filter(([v]) => PERIODS[v]);
  return h(
    'section',
    { class: 'card' },
    field(
      'How often you are paid',
      h(
        'div',
        { class: 'chips wrap' },
        often.map(([v, label, sub]) =>
          chip(label, sub || null, every === v, () => {
            changePart('pay', 'Changed: How often you are paid', o => {
              o.every = v;
            });
            draw();
          })
        )
      )
    ),
    every
      ? numField('pay', 'gross', 'Gross pay of one paycheck', GROSS[every], draw, {
          also: o => {
            o.every ??= every;
          },
        })
      : null
  );
}

// The W-4: closed until asked for, because most are blank past Step 1.
function w4Fold(pay, draw) {
  const w4 = pay.w4 ?? {},
    per = REF.tax.ctc.perChild,
    set = on => () => {
      changePart('pay', 'Changed: W-4 Step 2', o => {
        o.w4 = { ...(o.w4 || {}), step2: on };
      });
      draw();
    };
  return fold(
    'w4',
    h('div', {}, terms('Your W-4'), h('small', { class: 'muted' }, 'Leave it closed if yours is blank after Step 1.')),
    field(
      'Step 2: is the box for two jobs ticked?',
      h(
        'div',
        { class: 'chips wrap' },
        chip('No', null, !w4.step2, set(false)),
        chip('Yes', null, !!w4.step2, set(true))
      )
    ),
    numField(
      'pay',
      'w4.step3',
      'Step 3: the amount for children and other dependents',
      KIDS.map(n => [per * n, `${n} ${n === 1 ? 'child' : 'children'}: ${money(per * n)}`]),
      draw
    ),
    h(
      'details',
      { class: 'fold' },
      h('summary', {}, 'More from your W-4'),
      numField('pay', 'w4.a', 'Step 4(a): other income for the year', [1000, 2500, 5000, 10000], draw),
      numField('pay', 'w4.b', 'Step 4(b): deductions for the year', [5000, 10000, 20000], draw),
      numField('pay', 'w4.c', 'Step 4(c): extra tax from each paycheck', LINE, draw)
    )
  );
}

// The lines taken before and after tax. Only the ones with an amount show; the rest wait behind "Add a line".
function linesCard(pay, draw) {
  const group = (key, names, word) => {
    const has = id => pay[key]?.[id] > 0 || adding.has(`${key}.${id}`),
      rest = Object.keys(names).filter(id => !has(id));
    return [
      Object.keys(names)
        .filter(has)
        .map(id => numField('pay', `${key}.${id}`, names[id].name, LINE, draw)),
      rest.length
        ? h(
            'details',
            { class: 'fold' },
            h('summary', {}, `Add a line taken ${word} tax`),
            h(
              'div',
              { class: 'chips wrap' },
              rest.map(id =>
                chip(names[id].name, null, false, () => {
                  adding.add(`${key}.${id}`);
                  draw();
                })
              )
            )
          )
        : null,
    ];
  };
  return h(
    'section',
    { class: 'card paylines' },
    h('h2', {}, 'Taken out of each paycheck'),
    h('p', { class: 'muted small' }, 'Taxes are worked out for you. Add the other lines your stub shows.'),
    group('pretax', PRETAX, 'before'),
    group('after', AFTER, 'after')
  );
}

// The stub, rebuilt: every line in stub order, each with its math.
const stubCard = built =>
  h(
    'section',
    { class: 'card' },
    h('h2', {}, 'Your stub, rebuilt'),
    lines([
      ...built.lines.map(l => ({ name: l.name, note: l.estimate ? 'estimate' : '', amt: cents(l.v), how: l.how })),
      { name: 'Net pay', amt: cents(built.net), how: 'Gross pay less every line above.', cls: 'total' },
    ])
  );

// Our stub next to the real one: a box for each line the real stub shows, then what differs and the likely reason.
function compareFold(pay, built, draw) {
  const ids = [...built.lines.filter(l => ['tax', 'program'].includes(l.group)).map(l => l.id), 'net'],
    theirs = Object.fromEntries(ids.filter(id => pay.stub?.[id] != null).map(id => [id, pay.stub[id]])),
    // Every line as the math names it, with our amount: asked for with nothing entered, only to label the boxes.
    ours = compare(built, Object.fromEntries(ids.map(id => [id, 0]))).rows,
    c = compare(built, theirs);
  return fold(
    'compare',
    h(
      'div',
      {},
      'Compare with your real stub',
      h(
        'small',
        { class: 'muted' },
        c.checked
          ? `${c.checked - c.flagged} of ${c.checked} lines match within ${money(OFF_BY)}`
          : 'Enter what your stub shows, line by line.'
      )
    ),
    c.checked
      ? h(
          'ul',
          { class: 'list' },
          c.rows.map(r =>
            h(
              'li',
              { class: 'vs' },
              h('strong', {}, r.name, ' '),
              r.flag
                ? h('span', { class: 'pill guess' }, 'Look at this')
                : h('span', { class: 'pill exact' }, 'Matches'),
              h('small', {}, `Here ${cents(r.ours)} \u00b7 Your stub ${cents(r.theirs)}`),
              r.why ? h('small', {}, r.why) : null
            )
          )
        )
      : null,
    ours.map(r => numField('pay', `stub.${r.id}`, r.name, [[r.ours, `Same as here: ${cents(r.ours)}`]], draw))
  );
}

// The year from this paycheck: refund or amount to pay, the W-2 boxes, and a job that started during the year.
function yearCard(p, input, draw) {
  const x = p.taxx ?? {},
    y = projectYear(input, { left: x.left ?? undefined, earlier: x.earlier ?? {}, facts: taxFacts(p) }),
    box = ([id, no, name]) => ({ name: `Box ${no}: ${name}`, amt: cents(y.w2[id]) }),
    codes = Object.entries(y.w2.box12).map(([code, v]) => ({ name: `Box 12, code ${code}`, amt: cents(v) })),
    same = x.earlier?.gross > 0 ? [[x.earlier.gross, `All of it: ${money(x.earlier.gross)}`]] : [];
  return h(
    'section',
    { class: 'card' },
    h('div', { class: 'label' }, `Your year, ${REF.year}`),
    h(
      'h2',
      { class: 'yearline' },
      y.owed > 0 ? `About ${money(y.owed)} to pay with your return` : `About ${money(-y.owed)} back as a refund`
    ),
    math(terms(y.how)),
    h('div', { class: 'label' }, terms('What your W-2 would show')),
    lines([...BOXES.map(box), ...codes, ...(y.w2.box17 > 0 || y.w2.box19 > 0 ? LOCAL.map(box) : [])]),
    fold(
      'midyear',
      'This job started during the year',
      numField('taxx', 'left', 'Paychecks still to come this year', [4, 8, 12, 16, 20], draw, { unit: '' }),
      numField('taxx', 'earlier.gross', 'Pay before tax so far this year, from before those', SO_FAR, draw, {
        // Until the person says otherwise, all of the earlier pay was taxed pay.
        also: (o, v) => {
          o.earlier.box1 ??= v;
          o.earlier.payroll ??= v;
        },
      }),
      numField('taxx', 'earlier.box1', 'Of that, the pay income tax was taken from', same, draw),
      numField('taxx', 'earlier.payroll', 'Of that, the pay Social Security was taken from', same, draw),
      numField(
        'taxx',
        'earlier.federal',
        'Federal income tax already taken this year',
        [1000, 2500, 5000, 10000],
        draw
      ),
      x.left != null || x.earlier
        ? btn(
            'Count a whole year of this paycheck',
            () => {
              changePart('taxx', 'Changed: back to a whole year', o => {
                delete o.left;
                delete o.earlier;
              });
              draw();
            },
            'ghost small'
          )
        : null
    )
  );
}
