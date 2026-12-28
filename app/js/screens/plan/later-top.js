// SPDX-License-Identifier: AGPL-3.0-only
// What After work stops and Random markets share at the top of the page: what is not counted yet, with the taps
// that fix it right there (nobody is sent away and left on another page), and the ages work could stop. Goals and life
// takes the age the person said from here too: one question, one answer.
import { chipRow, panel } from '../../parts.js?v=fdb502f6';
import { h, btn, chip } from '../../ui.js?v=fdb502f6';
import * as store from '../../store.js?v=fdb502f6';
import { facts } from '../money/tax-fields.js?v=fdb502f6';
import { field } from '../money/ledger-fields.js?v=fdb502f6';
import { amount } from '../ask/amount.js?v=fdb502f6';
import { askIn } from '../ask/ask.js?v=fdb502f6';
import { testNeeds } from '../../math/retire/fi.js?v=fdb502f6';
import { money } from '../../math/core/fmt.js?v=fdb502f6';
import { notCounted as waitsFor } from '../../math/core/waits.js?v=fdb502f6';

let DATA = null,
  HISTORY = null,
  tapsOpen = false;
export const loadQuestions = async () => (DATA ??= await (await fetch('data/questions.json?v=fdb502f6')).json());
export const loadHistory = async () => (HISTORY ??= await (await fetch('data/history.json?v=fdb502f6')).json());

// Someone short each month has no plan to test yet: the gap comes first, with one tap to it (math/core/waits.js gapNote).
export const gapCard = (note, go) =>
  h(
    'section',
    { class: 'card big' },
    h('h2', {}, note.title),
    h('p', {}, note.line),
    btn('See where the month goes', () => go('out'), 'primary')
  );

// Nothing to test yet: only what is missing, each with the tap that answers it (math/retire/fi.js testNeeds).
export const needsCard = (p, go, page) => {
  const n = testNeeds(p);
  return h(
    'section',
    { class: 'card' },
    h('p', {}, n.say),
    n.asks.map(([label, id]) => btn(label, () => go(`q/${id}?from=${page}`), 'ghost small'))
  );
};

// The choices of After work stops are kept in p.later; Random markets reads the stop age from there too.
export const keep = x =>
  store.change(
    pp => {
      pp.later = { ...x };
    },
    null,
    true,
    false
  );

// One box for the benefit on the statement, opened by a tap, saved as the answer to that question.
function benefitBox(p, data, redraw, label) {
  const q = data.questions.find(x => x.id === 'ss_pia'),
    box = h('div', {}),
    open = btn(
      label,
      () => {
        open.remove();
        box.replaceChildren(
          field(
            q.ask,
            amount({ q, key: 'ss_pia' }, p, (v, st) => {
              store.answer('ss_pia', v, st, 'Changed: Social Security monthly');
              redraw();
            })
          )
        );
      },
      'ghost small'
    );
  return h('div', {}, open, box);
}

// What the count above does not hold yet, said before the count and fixed in place. ss: what the math counted as
// Social Security ({ v, estimated, claim } or null). off: the person chose to count none. tax: which tax the two
// taps add, in words. retired: nothing is missing for someone whose income is what comes in now.
export function notCounted(p, data, redraw, { ss, off, retired, tax }) {
  const a = p.a ?? {},
    open = waitsFor(p).why('pay'),
    parts = [],
    guess = [],
    card = (title, list) => (list.length ? panel(title, list) : null);
  if (!retired && !ss && !off)
    parts.push(
      h(
        'div',
        {},
        h('p', {}, `Social Security is not counted yet: ${open || 'the plan has no pay and no benefit to go by'}.`),
        benefitBox(p, data, redraw, 'Add my benefit')
      )
    );
  else if (ss?.estimated)
    guess.push(
      h(
        'div',
        {},
        h(
          'p',
          {},
          `Social Security is an estimate from your take-home pay: about ${money(ss.v)} a month from ${ss.claim}. ` +
            'Your statement at ssa.gov has your real number.'
        ),
        benefitBox(p, data, redraw, 'Add the number from my statement')
      )
    );
  // The two taps open in place. Once open they stay open until both are answered (the page redraws on each tap).
  if (!a.filing || !a.state || (a.state === 'other' && a.state_rate == null && p.st?.state_rate !== 'skip')) {
    const box = h('div', {}),
      show = () => box.replaceChildren(facts(p, data, redraw)),
      open = btn(
        'Answer with two taps',
        () => {
          tapsOpen = true;
          open.remove();
          show();
        },
        'ghost small'
      );
    if (tapsOpen) show();
    parts.push(h('div', {}, h('p', {}, tax), tapsOpen ? null : open, box));
  }
  // Social Security worked out from pay is in the plan: it stands apart from what is missing.
  return [card('Not counted yet', parts), card('Counted, from an estimate', guess)];
}

// The question "When would you like work to be optional?", opened in a box of the page. Its one answer (retire_age) is
// what Goals and life, these two pages, the road and the one-page plan all read.
export const askAge = async (box, redraw) =>
  box.replaceChildren(askIn(await loadQuestions(), 'retire_age', redraw) ?? '');

// The ages work could stop, as chips: a tap tries one. ages: what math/retire/fi.js stopAges returns. on: the age the page
// uses. redraw: the age the person said was changed, which moves the whole plan.
export function stopChips(ages, on, pick, redraw) {
  if (!ages) return null;
  const box = h('div', {}),
    open = btn(
      ages.said == null ? 'Pick the age I want' : 'Change the age I said',
      () => (open.remove(), askAge(box, redraw)),
      'ghost small'
    );
  return h(
    'div',
    { class: 'pre' },
    h('div', { class: 'label' }, 'The age work stops'),
    chipRow(ages.list.map(([a, label]) => chip(label, null, a === on, () => pick(a)))
    ),
    ages.say ? h('small', { class: 'muted' }, ages.say) : null,
    h('div', {}, open, box)
  );
}
