// SPDX-License-Identifier: AGPL-3.0-only
// One line of a list (a debt or an account): its header, and when open, its fields. The essentials come first (the
// balance, and the rate for a debt); everything else sits under "More". lineEditor(page) gets the list page's shared
// state and returns item(x), the function that draws one line.
<<<<<<< HEAD
import { h, btn, chip, status } from '../ui.js?v=2412c027';
import * as store from '../store.js?v=2412c027';
import { DEBT_KINDS, STATUSES, GONE } from '../math/rules.js?v=2412c027';
import { INST_BY_KIND, CARD_NAMES } from '../lists.js?v=2412c027';
import { hasJobs, jobName, jobPicker, applyJob } from './jobs.js?v=2412c027';
import { itemName } from '../flow.js?v=2412c027';
import { minimumOf, rateOf, rateAssumed, isFederal } from '../math/picture.js?v=2412c027';
import { money } from '../math/fmt.js?v=2412c027';

import { field, fieldPickers } from './ledger-fields.js?v=2412c027';
=======
import { h, btn, chip, status } from '../ui.js?v=990e79a4';
import * as store from '../store.js?v=990e79a4';
import { DEBT_KINDS, STATUSES, GONE } from '../math/rules.js?v=990e79a4';
import { INST_BY_KIND, CARD_NAMES } from '../lists.js?v=990e79a4';
import { hasJobs, jobName, jobPicker, applyJob } from './jobs.js?v=990e79a4';
import { itemName } from '../flow.js?v=990e79a4';
import { minimumOf, rateOf, rateAssumed, isFederal } from '../math/picture.js?v=990e79a4';
import { money } from '../math/fmt.js?v=990e79a4';

import { field, fieldPickers } from './ledger-fields.js?v=990e79a4';
>>>>>>> f7ff00c14afdfc71f470b5e49598959a5a2ccea0

const BAL = { debts: [500, 2000, 5000, 10000, 25000], accounts: [0, 500, 2000, 10000, 50000] };
const MINS = [25, 50, 100, 200, 400];
const EARNS = ['savings', 'hysa', 'checking'];
const FEES = [0, 95, 250, 325, 550, 695];
const statusesOf = (x, isDebt) => (!isDebt ? STATUSES.accounts : x.kind === 'card' ? STATUSES.card : STATUSES.debt);
const statusName = (x, isDebt) => (statusesOf(x, isDebt).find(([k]) => k === x.status) ?? statusesOf(x, isDebt)[0])[1];
// Only personal
const NO_BIZ = ['student', 'mortgage', 'medical', 'family', 'payday', 'k401', 'ira', 'roth', 'hsa', 'home', 'cashhome'];
const LIMITS = [1000, 5000, 10000, 20000, 35000];
const NO_RATE = ['medical', 'bnpl', 'family']; // kinds of debt that charge no interest
// What a line still needs, ranked. now: only the balance (the plan can't guess it). later: everything with a fair
// stand-in (a blank rate uses the typical one, a blank minimum is estimated) plus bank and fee. Paid off or closed:
// nothing. A $0 balance needs no rate or minimum at all.
export function missing(x, isDebt) {
  const out = { now: [], later: [] };
  if (GONE.includes(x.status)) return out;
  if (typeof x.bal !== 'number') out.now.push('balance');
  const carries = isDebt && !x.pif && !NO_RATE.includes(x.kind) && (x.bal ?? 1) > 0;
  if (carries && (x.promo ? !x.promoEnd : typeof x.rate !== 'number')) out.later.push(x.promo ? 'promo end' : 'rate');
  if (INST_BY_KIND[x.kind]?.length && !x.inst) out.later.push('bank');
  if (isDebt && carries && !x.promo && typeof x.min !== 'number' && !(DEBT_KINDS[x.kind] ?? {}).inSpending)
    out.later.push('minimum');
  if (x.kind === 'hysa' && typeof x.apy !== 'number') out.later.push('interest rate');
  if (x.apyPromo && !x.apyEnd) out.later.push('promo end');
  if (x.bonus && !x.bonusBy) out.later.push('bonus deadline');
  if (x.kind === 'card' && typeof x.fee !== 'number') out.later.push('annual fee (assumed $0)');
  // Charge cards have no preset limit
  if (x.kind === 'card' && !x.pif && typeof x.limit !== 'number') out.later.push('credit limit');
  return out;
}

export function lineEditor(page) {
  const { list, isDebt, KINDS, edit, draw, open, more, picked, empty } = page;
  const { bankFields, pickText, ratePicker, promoFields, numPicker } = fieldPickers(page);

  function item(x) {
    const isOpen = open.has(x.id),
      kind = KINDS[x.kind] ?? Object.values(KINDS).pop(),
      need = missing(x, isDebt);
    const tag = need.now.length
      ? `Needs: ${need.now.join(', ')}`
      : need.later.length
        ? `Ready · to confirm: ${need.later.join(', ')}`
        : '\u2713 Complete';
    const same = (store.get()[list] || []).filter(y => y.kind === x.kind && !y.name && !y.inst);
    const label = itemName(x, KINDS) + (!x.name && !x.inst && same.length > 1 ? ` #${same.indexOf(x) + 1}` : '');
    const rate =
      isDebt && typeof x.bal === 'number'
        ? ` · ${x.pif ? 'paid in full' : x.promo ? '0% promo' : `${+(rateOf(x) * 100).toFixed(2)}%`}` +
          (rateAssumed(x) ? ' assumed' : '')
        : '';
    const head = h(
      'button',
      {
        class: 'ihead',
        type: 'button',
        'aria-expanded': String(isOpen),
        onclick: () => {
          isOpen ? open.delete(x.id) : open.add(x.id);
          draw();
        },
      },
      h(
        'span',
        {},
        h('strong', {}, label),
        h(
          'small',
          {},
          [
            x.name || x.inst ? kind.name : kind.sub || '',
            x.biz ? 'Business' : '',
            x.status && !GONE.includes(x.status) ? statusName(x, isDebt) : '',
            jobName(x) ? `\u2605 ${jobName(x)}` : '',
          ]
            .filter(Boolean)
            .join(' · ')
        )
      ),
      h(
        'span',
        { class: 'r' },
        GONE.includes(x.status)
          ? statusName(x, isDebt)
          : [typeof x.bal === 'number' ? money(x.bal) : 'No balance yet', rate, ' ', status(x.st?.bal)],
        h('span', { class: `tick${need.now.length ? '' : need.later.length ? ' ready' : ' done'}` }, tag),
        h('span', { class: 'caret' }, isOpen ? 'Hide' : 'Edit')
      )
    );
    if (page.picking)
      return h(
        'label',
        { class: `item pick${picked.has(x.id) ? ' on' : ''}` },
        h('input', {
          type: 'checkbox',
          checked: picked.has(x.id) ? true : null,
          onchange: e => {
            e.target.checked ? picked.add(x.id) : picked.delete(x.id);
            draw();
          },
        }),
        h(
          'span',
          {},
          h('strong', {}, label),
          h(
            'small',
            {},
            empty(x)
              ? 'Nothing filled in'
              : [x.inst, typeof x.bal === 'number' ? money(x.bal) : ''].filter(Boolean).join(' · ')
          )
        )
      );
    if (!isOpen)
      return h('div', { class: `item${GONE.includes(x.status) ? ' gone' : need.now.length ? ' want' : ''}` }, head);
    const gone = GONE.includes(x.status),
      couple = store.get().a.couple === 'yes';
    const setStatus = (k, l, i) => {
      store.change(pp => {
        const y = pp[list].find(z => z.id === x.id);
        y.status = k;
        if (i === 0) delete y.status;
        pp.a[`${list}_done`] = false;
      }, `${label}: ${l.toLowerCase()}`);
      draw();
    };
    // Up front: only what changes the plan (the balance, and the rate on a debt). Everything else waits behind More.
    return h(
      'div',
      { class: 'item on' },
      head,
      h(
        'div',
        { class: 'fields' },
        gone
          ? h(
              'p',
              { class: 'muted small' },
              `${statusName(x, isDebt)}: out of your plan now. Change it under More, or tap Remove.`
            )
          : [
              field(
                isDebt ? 'How much is left' : 'Balance today',
                numPicker(
                  x,
                  'bal',
                  BAL[list].map(v => [v, money(v)]),
                  '$'
                )
              ),
              isDebt && (x.bal ?? 1) > 0 && !kind.inSpending ? field('Interest rate', ratePicker(x, kind)) : null,
              isDebt && x.promo ? promoFields(x) : null,
              isDebt && kind.inSpending
                ? h(
                    'p',
                    { class: 'muted small' },
                    'Its payment is already in your Home spending, so it is not counted twice.'
                  )
                : null,
            ],
        h(
          'details',
          {
            class: 'later',
            open: more.has(x.id) ? true : null,
            ontoggle: e => {
              e.target.open ? more.add(x.id) : more.delete(x.id);
            },
          },
          h(
            'summary',
            {},
            `More \u25B8 ${need.later.length ? `(${need.later.length} to confirm, all optional)` : '(optional)'}`
          ),
          couple
            ? field(
                'Whose is it?',
                h(
                  'div',
                  { class: 'chips wrap' },
                  [
                    ['me', 'Mine'],
                    ['partner', 'My partner\u2019s'],
                    ['both', 'Both of ours'],
                  ].map(([k, l]) =>
                    chip(l, null, (x.owner ?? 'me') === k, () =>
                      edit(x.id, y => {
                        y.owner = k;
                      })
                    )
                  )
                )
              )
            : null,
          field(
            'Status',
            h(
              'div',
              { class: 'chips wrap' },
              statusesOf(x, isDebt).map(([k, l], i) =>
                chip(l, null, (x.status ?? statusesOf(x, isDebt)[0][0]) === k, () => setStatus(k, l, i))
              )
            )
          ),
          gone
            ? null
            : [
                INST_BY_KIND[x.kind]?.length
                  ? field('Bank or company', pickText(x, 'inst', INST_BY_KIND[x.kind], 'Somewhere else? Type it'))
                  : null,
                // Income-driven plans and forgiveness are for federal loans only, so the plan asks which this is.
                x.kind === 'student'
                  ? field(
                      'Federal or private?',
                      h(
                        'div',
                        { class: 'chips wrap' },
                        [
                          [true, 'Federal'],
                          [false, 'Private'],
                        ].map(([k, l]) =>
                          chip(l, null, isFederal(x) === k, () =>
                            edit(x.id, y => {
                              y.fed = k;
                            })
                          )
                        )
                      )
                    )
                  : null,
                field(
                  'Nickname',
                  pickText(
                    x,
                    'name',
                    x.kind === 'card' ? CARD_NAMES[x.inst] || [] : [],
                    isDebt ? 'Like "Sapphire" or "Mom"' : 'Like "Emergency fund"'
                  )
                ),
                hasJobs(x)
                  ? field(
                      'Its job',
                      jobPicker(
                        x,
                        (id, role) => {
                          store.change(
                            pp => applyJob(pp[list], id, role),
                            role
                              ? `${label} is now your ${(jobName({ kind: x.kind, role }) || '').toLowerCase()}`
                              : `${label}: job cleared`
                          );
                          draw();
                        },
                        (id, b) =>
                          edit(id, y => {
                            if (b) y.bucket = b;
                            else delete y.bucket;
                          })
                      )
                    )
                  : null,
                isDebt && !kind.inSpending && !x.pif
                  ? field(
                      'Minimum payment',
                      numPicker(
                        x,
                        'min',
                        MINS.map(v => [v, money(v)]),
                        '$',
                        `Not sure? Leave it: we estimate ${money(minimumOf(x))} a month.`
                      )
                    )
                  : null,
                x.kind === 'card'
                  ? field(
                      'Annual fee',
                      numPicker(
                        x,
                        'fee',
                        FEES.map(v => [v, v ? money(v) : 'No fee']),
                        '$',
                        'Leave it: we count no fee until you confirm.'
                      )
                    )
                  : null,
                x.kind === 'card'
                  ? field(
                      'Credit limit',
                      numPicker(
                        x,
                        'limit',
                        LIMITS.map(v => [v, money(v)]),
                        '$',
                        'Shows how much of your limits you use (it affects your credit score).'
                      )
                    )
                  : null,
                EARNS.includes(x.kind) ? bankFields(x) : null,
                NO_BIZ.includes(x.kind)
                  ? null
                  : h(
                      'label',
                      { class: 'check biz' },
                      h('input', {
                        type: 'checkbox',
                        checked: x.biz ? true : null,
                        onchange: e =>
                          edit(x.id, y => {
                            y.biz = e.target.checked;
                          }),
                      }),
                      ' For my business',
                      h('small', { class: 'muted' }, ' (kept out of your personal plan, still counted in net worth)')
                    ),
                isDebt && x.biz
                  ? field(
                      'Who pays it right now?',
                      h(
                        'div',
                        { class: 'chips wrap' },
                        [
                          ['', 'The business', 'It stays out of your month'],
                          ['me', 'Me', 'Its minimum counts in your month'],
                        ].map(([v, label, sub]) =>
                          chip(label, sub, (x.payer ?? '') === v, () =>
                            edit(x.id, y => {
                              y.payer = v || undefined;
                            })
                          )
                        )
                      )
                    )
                  : null,
              ]
        ),
        h(
          'div',
          { class: 'row' },
          btn(
            'Done with this one',
            () => {
              open.delete(x.id);
              draw();
            },
            'primary small'
          ),
          btn(
            'Remove',
            () => {
              store.change(pp => {
                pp[list] = pp[list].filter(y => y.id !== x.id);
              }, `Removed ${label}`);
              draw();
            },
            'ghost small'
          )
        )
      )
    );
  }

  // Bank account details: interest, fees, the linked account, a bonus in progress.

  return item;
}
