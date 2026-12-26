// SPDX-License-Identifier: AGPL-3.0-only
// My paycheck, the year: the refund or the amount to pay (the tax view's own number, math/taxview.js paycheckYear),
// the W-2 boxes of this job, and the boxes for a year that is not all this paycheck: the job so far, and a job left
// this year. Also the card a person who works for themselves sees in place of the page. This file only asks and shows.
import { h, btn, math } from '../ui.js?v=124b5fca';
import { terms } from '../terms.js?v=124b5fca';
import { paycheckYear } from '../math/taxview.js?v=124b5fca';
import { PRETAX, AFTER } from '../math/paycheck.js?v=124b5fca';
import { REF } from '../math/ref.js?v=124b5fca';
import { cents } from '../math/fmt.js?v=124b5fca';
import { numField, changePart, fold, lines } from './tax-fields.js?v=124b5fca';

const SO_FAR = [10000, 20000, 40000, 60000],
  TAX_SO_FAR = [1000, 2500, 5000, 10000],
  NONE = [[0, 'None']];
// The W-2 boxes shown, in the order of the form, each with one plain line. Boxes 16 to 19 show only when there is
// state or city tax.
const BOXES = [
  ['box1', '1', 'Wages, tips, other pay', 'The pay income tax counts: gross pay less the lines taken before tax.'],
  ['box2', '2', 'Federal income tax withheld', 'The federal income tax your paychecks held back over the year.'],
  ['box3', '3', 'Social Security wages', 'The pay Social Security tax was taken from. It stops at the yearly limit.'],
  ['box4', '4', 'Social Security tax withheld', '6.2% of box 3.'],
  ['box5', '5', 'Medicare wages', 'The pay Medicare tax was taken from. It has no limit.'],
  ['box6', '6', 'Medicare tax withheld', '1.45% of box 5, and a little more on pay over $200,000.'],
];
const LOCAL = [
  ['box16', '16', 'State wages', 'Your pay for the year that state income tax counts.'],
  ['box17', '17', 'State income tax', 'The state income tax your paychecks held back over the year.'],
  ['box19', '19', 'Local income tax', 'The city income tax your paychecks held back over the year.'],
];
// What is still needed before a year so far counts, in the words of its box.
const NEED = {
  left: 'how many more paychecks',
  some: 'your pay so far at this job, or at a job you left',
  'earlier.gross': 'gross pay so far at this job',
  'earlier.federal': 'federal income tax so far at this job',
  'prior.gross': 'gross pay at the job you left',
  'prior.federal': 'federal income tax taken at the job you left',
};
// A code of box 12 in plain words: the line of the paycheck it comes from.
const codeName = code => Object.values({ ...PRETAX, ...AFTER }).find(l => l.box12 === code)?.name ?? '';

// Work for yourself and no employer: the page says what it is for, and where the year is.
export const ownCard = go =>
  h(
    'section',
    { class: 'card' },
    h('h2', {}, 'This page is for a paycheck from an employer'),
    h(
      'p',
      {},
      'It rebuilds one pay stub, line by line. You work for yourself, so there is no stub and nobody takes tax ' +
        'out of your pay.'
    ),
    h('p', {}, 'Your tax for the year, with self-employment tax, is on the Tax view.'),
    btn('See my year on the Tax view', () => go('taxview'), 'primary'),
    h('p', { class: 'muted small' }, 'Also paid by an employer? Add "A job" to what you do, and this page opens.'),
    btn('Change what I do', () => go('q/work?from=paycheck'), 'ghost small')
  );

// The top of the year: one line, or what it waits for, or why this page has no bottom line.
function headline(y, go) {
  const wait = y.soFar.started && !y.soFar.ready;
  if (wait)
    return [
      h('h2', { class: 'yearline' }, 'Your year shows here once the boxes below are in'),
      h('p', { class: 'muted' }, `Still needed: ${y.soFar.missing.map(id => NEED[id]).join(', ')}.`),
    ];
  if (y.scope === 'job')
    return [
      h('h2', { class: 'yearline' }, 'This page covers this one job'),
      h(
        'p',
        { class: 'muted' },
        'Your year has more in it than this paycheck, so the refund or the amount to pay is on the Tax view.'
      ),
      btn('See my whole year on the Tax view', () => go('taxview'), 'ghost small'),
    ];
  return [
    h('h2', { class: 'yearline' }, y.line, y.varies ? [' ', h('span', { class: 'pill guess' }, 'Guess')] : null),
    math(terms(y.how)),
    y.varies
      ? h(
          'p',
          { class: 'muted small' },
          'Your pay changes, so this counts every paycheck as the usual one. The year-to-date numbers on your latest ' +
            'stub, in the boxes below, bring it closer.'
        )
      : null,
    y.apart
      ? h(
          'p',
          { class: 'muted small' },
          `Not counted here or on the Tax view yet: ${y.apart}. Tax on that work adds to what you pay.`
        )
      : null,
  ];
}

// The year from this paycheck: refund or amount to pay, the W-2 boxes, and a year that is not all this paycheck.
export function yearCard(p, go, draw) {
  const y = paycheckYear(p),
    x = p.taxx ?? {},
    wait = y.soFar.started && !y.soFar.ready,
    guess = y.proj.shared ? 'estimate' : '',
    box = ([id, no, name, tip]) => ({ name: `Box ${no}: ${name}`, amt: cents(y.w2[id]), tip }),
    codes = Object.entries(y.w2.box12).map(([code, v]) => ({
      name: `Box 12, code ${code}: ${codeName(code)}`,
      note: guess,
      amt: cents(v),
      tip: 'What went into this account through your pay over the year.',
    })),
    // A state or city line with no so-far number of its own is this paycheck's share of the year so far.
    given = { box17: x.earlier?.state, box19: x.earlier?.city },
    local =
      y.w2.box17 > 0 || y.w2.box19 > 0
        ? LOCAL.map(b => ({ ...box(b), note: b[0] !== 'box16' && given[b[0]] == null ? guess : '' }))
        : [],
    more = (...kids) => h('details', { class: 'fold' }, h('summary', {}, 'More from that stub'), kids),
    group = (title, sub, ...kids) =>
      h('div', { class: 'group' }, h('h3', {}, title), h('p', { class: 'muted small' }, sub), kids);
  return h(
    'section',
    { class: 'card' },
    h('div', { class: 'label' }, `Your year, ${REF.year}`),
    headline(y, go),
    wait
      ? null
      : [
          h('div', { class: 'label' }, terms('What your W-2 would show')),
          y.soFar.ready && x.prior?.gross > 0
            ? h('p', { class: 'muted small' }, 'For this job only. The job you left sends its own W-2.')
            : null,
          lines([...BOXES.map(box), ...codes, ...local]),
        ],
    fold(
      'midyear',
      h(
        'div',
        {},
        'Not a whole year of this paycheck?',
        h(
          'small',
          { class: 'muted' },
          'A job you started this year, or pay that changes: use the numbers on your stub.'
        )
      ),
      numField('taxx', 'left', 'How many more paychecks will you get this year?', [1, 4, 8, 12, 16, 20], draw, {
        unit: '',
        tip: 'Count the paydays left on the calendar through December, after your latest stub.',
      }),
      group(
        'This job, so far this year',
        'From the year-to-date (YTD) column of your latest stub at this job. No stub from this job yet? Tap None.',
        numField('taxx', 'earlier.gross', 'Gross pay so far', [...NONE, ...SO_FAR], draw, {
          tip:
            'The year-to-date amount on the gross pay line: all your pay at this job since January 1, before ' +
            'anything came out.',
        }),
        numField('taxx', 'earlier.federal', 'Federal income tax so far', [...NONE, ...TAX_SO_FAR], draw, {
          tip: 'The year-to-date amount on the federal income tax line. Some stubs call it Fed Withholding or FIT.',
        }),
        more(
          numField('taxx', 'earlier.state', 'State income tax so far', [], draw, {
            tip: 'The year-to-date amount on the state income tax line. Left empty, it is worked out from this paycheck.',
          }),
          y.w2.box19 > 0 || x.earlier?.city != null
            ? numField('taxx', 'earlier.city', 'City income tax so far', [], draw, {
                tip: 'The year-to-date amount on the city or local income tax line.',
              })
            : null,
          numField('taxx', 'earlier.box1', 'Pay that income tax was taken from so far', [], draw, {
            tip:
              'Gross pay less what went into a 401(k), health insurance and the like. Some stubs call it federal ' +
              'taxable wages. Left empty, it is worked out from this paycheck.',
          }),
          numField('taxx', 'earlier.payroll', 'Pay that Social Security was taken from so far', [], draw, {
            tip: 'Some stubs call it Social Security wages or FICA wages. Left empty, it is worked out from this paycheck.',
          })
        )
      ),
      group(
        'A job you left this year',
        'From the last pay stub of that job, the year-to-date column. No other job this year? Leave these empty.',
        numField('taxx', 'prior.gross', 'Gross pay at that job this year', SO_FAR, draw, {
          tip: 'The year-to-date amount on the gross pay line of the last stub from that job.',
        }),
        numField('taxx', 'prior.federal', 'Federal income tax taken at that job', TAX_SO_FAR, draw, {
          tip: 'The year-to-date amount on the federal income tax line of that last stub.',
        }),
        more(
          numField('taxx', 'prior.box1', 'Pay that income tax was taken from at that job', [], draw, {
            tip: 'Gross pay less what went into a 401(k), health insurance and the like. Left empty, all of the pay counts.',
          }),
          numField('taxx', 'prior.payroll', 'Pay that Social Security was taken from at that job', [], draw, {
            tip: 'Left empty, all of the pay counts.',
          })
        )
      ),
      wait ? h('p', { class: 'muted' }, `Still needed: ${y.soFar.missing.map(id => NEED[id]).join(', ')}.`) : null,
      y.soFar.started
        ? btn(
            'Count a whole year of this paycheck',
            () => {
              changePart('taxx', 'Changed: back to a whole year', o => {
                delete o.left;
                delete o.earlier;
                delete o.prior;
              });
              draw();
            },
            'ghost small'
          )
        : null
    )
  );
}
