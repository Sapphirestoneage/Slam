// SPDX-License-Identifier: AGPL-3.0-only
// The list of what comes in besides the main paycheck (math/core/income.js). Tap a kind to add a line; each line is
// complete on its own. Only the basics are asked up front, as taps: how much, how often, and for the kinds that run
// out, how long it keeps coming. The rest sits under "More" for when someone sharpens a source.
import { fine, inRow } from '../../parts.js?v=7736e8d6';
import { h, btn, chip } from '../../ui.js?v=7736e8d6';
import * as store from '../../store.js?v=7736e8d6';
import { money } from '../../math/core/fmt.js?v=7736e8d6';
import {
  SOURCE_KINDS,
  SCHOOL,
  SCHOOL_PER,
  schoolPer,
  PER,
  monthly,
  sourceName,
} from '../../math/core/income.js?v=7736e8d6';
import { whoseTaps, GOES, MONTHS_FOR, tempLeft } from '../../math/core/income.js?v=7736e8d6';
import { monthYear, addMonths } from '../../math/core/fmt.js?v=7736e8d6';
import { takeHome } from '../../math/core/picture.js?v=7736e8d6';
import { amount } from '../ask/amount.js?v=7736e8d6';

const CHIPS = [500, 1000, 2000, 3000, 4500].map(v => [v, '']),
  WEEK = [300, 500, 700].map(v => [v, '']);
const LASTS = [
  ['m1', 'About 1 month'],
  ['m3', 'About 3 months'],
  ['m6', 'About 6 months'],
  ['m12', 'About a year'],
  ['on', 'No end in sight'],
  ['unsure', 'Not sure'],
];
// Which kinds lead, by what the person does: the likely ones first.
const FIRST = { between: ['unemp', 'gig', 'family'], student: ['school', 'family', 'gig'] };
const open = new Set();
let n = 0;

export function sourceList(step, p, next, at = null) {
  if (at) (open.clear(), open.add(at));
  const wrap = h('div', { class: 'ledger' });
  // The amount box of the open line. A number typed there and not saved yet is kept before any other tap is followed.
  let box = null;
  const kept =
    fn =>
    (...x) => (box?.saveTyped(), fn(...x));
  const edit = (id, fn, label = 'a source of income') =>
    store.change(pp => fn((pp.sources || []).find(x => x.id === id)), `edit to ${label}`, true);
  const pick = (label, options, cur, set) =>
    h(
      'div',
      {},
      h('div', { class: 'label' }, label),
      h(
        'div',
        { class: 'chips' },
        options.map(([k, text]) => chip(text, null, cur === k, () => set(k)))
      )
    );

  function line(s) {
    const kind = SOURCE_KINDS[s.kind] ?? SOURCE_KINDS.other,
      on = open.has(s.id),
      m = monthly(s);
    const set = kept((f, v) => {
      edit(s.id, x => (x[f] = v), sourceName(s));
      draw();
    });
    // "How long": an end also keeps its date, so the months left count down.
    const ends = kept(v => {
      const to = MONTHS_FOR[v] ? addMonths(new Date(), MONTHS_FOR[v]) : null;
      edit(
        s.id,
        x =>
          Object.assign(x, {
            ends: v,
            until: to ? `${to.getFullYear()}-${String(to.getMonth() + 1).padStart(2, '0')}` : undefined,
          }),
        sourceName(s)
      );
      draw();
    });
    const until = MONTHS_FOR[s.ends] ? monthYear(addMonths(new Date(), tempLeft(s))) : null;
    const head = h(
      'button',
      {
        type: 'button',
        class: 'ihead',
        'aria-expanded': String(on),
        onclick: kept(() => {
          on ? open.delete(s.id) : (open.clear(), open.add(s.id));
          draw();
        }),
      },
      h(
        'span',
        {},
        sourceName(s),
        h('small', {}, MONTHS_FOR[s.ends] ? `For about ${MONTHS_FOR[s.ends]} more months` : s.varies ? 'It varies' : '')
      ),
      h(
        'span',
        { class: 'r' },
        m == null ? 'No amount yet' : s.direct ? 'Pays tuition' : `${money(m)} a month`,
        h('span', { class: 'caret' }, on ? 'Hide' : 'Edit')
      )
    );
    if (!on) return h('div', { class: `item${m == null ? ' want' : ''}` }, head);
    // The amount: by the week for unemployment (kept as the month it makes), else in the rhythm picked.
    const school = s.kind === 'school',
      byWeek = !!kind.per,
      entry = amount(
        { key: 'amt', q: { chips: CHIPS, per: byWeek, perStart: 'week', weekChips: WEEK } },
        { a: { amt: s.amt }, st: {} },
        (v, st) => {
          edit(
            s.id,
            x => {
              x.amt = v;
              if (byWeek) x.per = 'month';
              x.st = { ...(x.st || {}), amt: st };
            },
            sourceName(s)
          );
          draw();
        },
        () => {},
        false
      );
    box = entry;
    return h(
      'div',
      { class: 'item on' },
      head,
      h(
        'div',
        { class: 'fields' },
        school ? pick('What kind?', SCHOOL, s.sub, v => set('sub', v)) : null,
        school
          ? pick(
              'How does it reach you?',
              [
                ['cash', 'It lands in my bank'],
                ['direct', 'It pays tuition directly'],
              ],
              s.direct ? 'direct' : 'cash',
              v => set('direct', v === 'direct')
            )
          : null,
        byWeek
          ? null
          : school
            ? pick(
                'How often does this money come in?',
                SCHOOL_PER,
                schoolPer(s),
                v => (
                  edit(
                    s.id,
                    x => Object.assign(x, { per: v === 'varies' ? 'month' : v, varies: v === 'varies' }),
                    sourceName(s)
                  ),
                  draw()
                )
              )
            : pick('How often does it come?', PER, s.per ?? 'month', v => set('per', v)),
        h(
          'div',
          {},
          h(
            'div',
            { class: 'label' },
            school ? SCHOOL_PER.find(([k]) => k === schoolPer(s))[2] : 'How much, after taxes?'
          ),
          entry
        ),
        kind.ends
          ? pick(
              'How long will that keep coming in?',
              LASTS.filter(([k]) => k !== 'on'),
              s.ends,
              ends
            )
          : null,
        until ? pick(`It ends around ${until}. Where does this money go?`, GOES, s.goes, v => set('goes', v)) : null,
        until ? fine('Money that ends never raises the spending your plan is built on.') : null,
        h(
          'details',
          { class: 'fold' },
          h('summary', {}, 'More (all optional)'),
          h(
            'div',
            { class: 'fields' },
            kind.ends ? null : pick('How long will it keep coming in?', LASTS, s.ends ?? 'on', ends),
            pick(
              'Steady, or does it change?',
              [
                ['steady', 'About the same each time'],
                ['varies', 'It varies'],
              ],
              s.varies ? 'varies' : 'steady',
              v => set('varies', v === 'varies')
            ),
            pick(
              'Is tax taken out before it reaches you?',
              [
                ['yes', 'Yes'],
                ['no', 'No'],
                ['unsure', 'Not sure'],
              ],
              s.taxed,
              v => set('taxed', v)
            ),
            whoseTaps(p).length ? pick('Whose is it?', whoseTaps(p, false), s.who ?? 'me', v => set('who', v)) : null
          )
        ),
        inRow(
          btn(
            'Done with this one',
            kept(() => {
              open.delete(s.id);
              draw();
            }),
            'primary small'
          ),
          btn(
            'Remove',
            () => {
              store.change(
                pp => {
                  pp.sources = (pp.sources || []).filter(x => x.id !== s.id);
                },
                `Removed ${sourceName(s)}`
              );
              draw();
            },
            'ghost small'
          )
        )
      )
    );
  }

  function draw() {
    box = null;
    const pp = store.get(),
      items = pp.sources || [],
      lead = FIRST[pp.a.work] ?? [],
      at = k => lead.indexOf(k) + 1 || 99,
      kinds = Object.entries(SOURCE_KINDS).sort(([a], [b]) => at(a) - at(b));
    const pay = takeHome(pp);
    wrap.replaceChildren(
      ...[
        pay.v != null && pay.how ? fine(`So far: ${pay.how}`) : null,
        items.map(line),
        h('div', { class: 'label' }, items.length ? 'Add another' : 'Tap each kind that comes in'),
        h(
          'div',
          { class: 'adds' },
          kinds.map(([k, v]) =>
            btn(
              `+ ${v.name}`,
              kept(() => {
                const id = `s${Date.now().toString(36)}${n++}`;
                store.change(x => {
                  x.sources = [...(x.sources || []), { id, kind: k, ...(v.varies ? { varies: true } : {}) }];
                  x.a.sources_done = false;
                }, `Added ${v.name}`);
                open.clear();
                open.add(id);
                draw();
              }),
              'ghost small add',
              { title: v.sub }
            )
          )
        ),
        btn(
          items.length
            ? 'Done, next'
            : pp.a.work === 'between'
              ? 'Nothing comes in right now'
              : 'Nothing else comes in',
          kept(() => {
            store.change(x => {
              x.a.sources_done = true;
            });
            next();
          }),
          items.length ? 'primary wide' : 'ghost wide'
        ),
      ]
        .flat(2)
        .filter(Boolean)
    );
  }
  draw();
  return wrap;
}
