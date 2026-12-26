// SPDX-License-Identifier: AGPL-3.0-only
// My paycheck: one paycheck rebuilt line by line from what the person taps in (math/paycheck.js), set beside the
// real stub, and carried through the year: the W-2 boxes, and a refund or an amount to pay. Everything entered is
// kept in p.pay (a year that is not all this paycheck in p.taxx; that part is screens/paycheck-year.js). This file
// only asks and shows.
import { h, btn, chip, rail, mount, back } from '../ui.js?v=8b8a0832';
import * as store from '../store.js?v=8b8a0832';
import { terms } from '../terms.js?v=8b8a0832';
import { rebuild, compare, homeOffer, shareTaps, PERIODS, PRETAX, AFTER, OFF_BY } from '../math/paycheck.js?v=8b8a0832';
import { payScope, stubInput } from '../math/payyear.js?v=8b8a0832';
import { val } from '../math/picture.js?v=8b8a0832';
import { REF } from '../math/ref.js?v=8b8a0832';
import { money, cents } from '../math/fmt.js?v=8b8a0832';
import { field } from './ledger-fields.js?v=8b8a0832';
import { numField, changePart, fold, lines, facts } from './tax-fields.js?v=8b8a0832';
import { yearCard, ownCard } from './paycheck-year.js?v=8b8a0832';

// Amounts to tap. A tapped one is saved as a guess; the box beside it takes the exact number.
const GROSS = {
    week: [500, 750, 1000, 1500, 2000, 3000],
    two_weeks: [1500, 2000, 2500, 3000, 4000, 5000],
    twice: [1500, 2000, 2500, 3000, 4000, 5000],
    month: [3000, 4000, 5000, 6500, 8000, 10000],
  },
  LINE = [25, 50, 100, 200, 400],
  // A 401(k) is known as a share of pay: these percents of the gross pay lead its taps.
  SHARE = [3, 5, 6, 10],
  KIDS = [1, 2, 3];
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
  // Work for yourself and no employer: there is no stub to rebuild. The page says so and points to the year.
  if (payScope(p) === 'none') return [ownCard(go)];
  const pay = p.pay ?? {},
    a = p.a ?? {},
    // How often: what this page holds, or the answer already on the plan when it is one of the four.
    every = pay.every ?? (PERIODS[a.pay_every] ? a.pay_every : null),
    input = stubInput(p),
    built = input && every && a.filing && a.state ? rebuild(input) : null;
  return [
    payCard(p, data, every, draw),
    facts(p, data, draw),
    w4Fold(pay, draw),
    linesCard(pay, draw),
    built
      ? [stubCard(built), homeCard(p, every, built, draw), compareFold(pay, built, draw), yearCard(p, go, draw)]
      : h('p', { class: 'muted' }, 'Your stub shows here once the pay, how often, and the two tax taps are in.'),
    btn('See the year as a tax form', () => go('taxview'), 'ghost wide'),
  ];
}

// How often, whether every paycheck is the same, then the gross pay of one (its quick taps go by how often).
function payCard(p, data, every, draw) {
  const often = data.questions.find(q => q.id === 'pay_every').options.filter(([v]) => PERIODS[v]),
    varies = p.pay?.varies ?? p.a?.pay_every === 'varies',
    same = on => () => {
      changePart('pay', 'Changed: whether your paychecks are the same', o => {
        o.varies = on;
      });
      draw();
    };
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
    field(
      'Is every paycheck the same?',
      h(
        'div',
        { class: 'chips wrap' },
        chip('About the same', null, !varies, same(false)),
        chip('It changes', 'Commission, tips, overtime, hours', varies, same(true))
      )
    ),
    every
      ? numField(
          'pay',
          'gross',
          varies ? 'Gross pay of a usual paycheck' : 'Gross pay of one paycheck',
          GROSS[every],
          draw,
          {
            tip: varies
              ? 'Your pay before anything comes out, on a paycheck that is neither your best nor your leanest.'
              : 'Your pay before anything comes out. On a stub it is the first line, often called Gross or Total earnings.',
            also: o => {
              o.every ??= every;
            },
          }
        )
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
  const drop = (key, id) => {
    adding.delete(`${key}.${id}`);
    changePart('pay', 'Removed a line of your paycheck', o => {
      delete o[key]?.[id];
      delete o.st?.[`${key}.${id}`];
    });
    draw();
  };
  const group = (key, names, word) => {
    const has = id => pay[key]?.[id] > 0 || adding.has(`${key}.${id}`),
      rest = Object.keys(names).filter(id => !has(id));
    return [
      Object.keys(names)
        .filter(has)
        .map(id => [
          numField(
            'pay',
            `${key}.${id}`,
            names[id].name,
            [...(/401/.test(id) ? shareTaps(pay.gross, SHARE) : []), ...LINE],
            draw
          ),
          btn('Remove this line', () => drop(key, id), 'ghost small', { 'aria-label': `Remove: ${names[id].name}` }),
        ]),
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

// The plan runs on a take-home pay the person gave early on. When this paycheck says another amount, one tap uses it.
function homeCard(p, every, built, draw) {
  const offer = homeOffer({
    planEvery: p.a?.pay_every,
    planAmt: val(p, 'pay_amt'),
    every,
    net: built.net,
    stubNet: p.pay?.stub?.net,
  });
  return offer
    ? h(
        'section',
        { class: 'card slim' },
        h(
          'div',
          {},
          h('strong', {}, `Your plan counts ${money(offer.was)} a paycheck`),
          h(
            'small',
            { class: 'muted' },
            offer.real ? 'Your real stub says another amount.' : 'This stub says another amount.'
          )
        ),
        btn(
          `Use ${money(offer.v)}`,
          () => {
            store.answer('pay_amt', offer.v, offer.real ? 'exact' : 'close', 'Changed: your take-home pay');
            draw();
          },
          'ghost small'
        )
      )
    : null;
}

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
    h('p', { class: 'muted small' }, 'The tax lines you enter from your real stub are the ones your year uses.'),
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
    ours.map(r =>
      numField('pay', `stub.${r.id}`, r.name, [[r.ours, `Same as here: ${cents(r.ours)}`]], draw, { tapSt: 'exact' })
    )
  );
}
