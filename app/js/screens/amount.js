// SPDX-License-Identifier: AGPL-3.0-only
// One amount: ranges to tap on one side, a box to type the exact number on the other, with equal weight. A range is
// only how you answer: a tap becomes one number at once (its middle, "About $2,500"), saved as a Guess, that you can
// nudge or type over. A typed number is Close. Exact is for sharpening, when the statement is open. Rates, ages and
// counts keep their plain chips.
import { h, btn, chip } from '../ui.js?v=da54ad8b';
import { chipsOf, weekChipsOf, bandsOf, perOf } from '../flow.js?v=da54ad8b';
import { money, typed } from '../math/fmt.js?v=da54ad8b';
import { perMonth } from '../math/picture.js?v=da54ad8b';

const seg = (label, options, get, set) => {
  const box = h('div', { class: 'seg mini', role: 'group', 'aria-label': label });
  const draw = () =>
    box.replaceChildren(
      ...options.map(([k, text]) =>
        h(
          'button',
          {
            type: 'button',
            class: get() === k ? 'on' : '',
            'aria-pressed': String(get() === k),
            onclick: () => {
              set(k);
              draw();
            },
          },
          text
        )
      )
    );
  draw();
  return box;
};

export function amount(step, p, done, next, sharpening) {
  const isRate = step.q.type === 'rate',
    cur = p.a[step.key];
  // A plain number, with no $ in front: an age, or how many.
  const plain = ['years', 'count'].includes(step.q.unit);
  const show = v => (isRate ? `${+(v * 100).toFixed(2)}%` : plain ? String(v) : money(v));
  const input = h('input', {
    type: 'text',
    inputmode: 'decimal',
    class: 'num',
    placeholder: '',
    'aria-label': 'Type the number',
  });
  if (typeof cur === 'number' && !(step.q.chips || []).some(([v]) => v === cur))
    input.value = isRate ? +(cur * 100).toFixed(2) : cur;
  let sure = 'close',
    per = perOf(step), // paid by the week (unemployment): one tap says so, and the plan keeps the month (week x 52 / 12)
    about = null, // the middle of the range just tapped, while the box still holds it
    unsaved = false; // a number typed in the box and not saved yet
  const note = h('p', { class: 'muted small about', 'aria-live': 'polite' });
  const said = () => {
    const n = typed(input.value);
    return Number.isFinite(n) && n >= 0 ? n : null;
  };
  const tell = () =>
    note.replaceChildren(
      about == null
        ? 'A typed number counts as close.'
        : `About ${money(about)}, saved as a guess you can sharpen later. Nudge it, type over it, or go on.`
    );
  const use = () => {
    const n = said();
    if (n == null) {
      input.focus();
      input.classList.add('want');
      return;
    }
    done(isRate ? n / 100 : perMonth(n, per), about === n ? 'guess' : sure);
  };
  const setAbout = v => {
    about = Math.max(0, v);
    input.value = String(about);
    tell();
  };
  input.addEventListener('keydown', e => e.key === 'Enter' && use());
  input.addEventListener('input', () => {
    about = null;
    unsaved = true;
    tell();
  });
  const banded = !isRate && !plain && !step.q.exactChips;
  const grid = h('div', { class: `chips grid${banded ? ' ranges' : ''}` });
  // A range chip for an age (25 to 29) opens its exact numbers: one more tap makes it exact, or keep the middle.
  const exact = ([lo, hi], mid) =>
    grid.replaceChildren(
      ...Array.from({ length: hi - lo + 1 }, (_, i) => lo + i).map(n =>
        chip(String(n), null, cur === n, () => done(n, 'exact'))
      ),
      chip('Somewhere in there', null, false, () => done(mid, 'guess')),
      chip('← Other ages', null, false, ranges)
    );
  const ranges = () => {
    // By the week the chips are amounts, not ranges: a tap saves as close.
    if (per === 'week')
      return grid.replaceChildren(
        ...weekChipsOf(step).map(([v, label]) =>
          chip(show(v), label || null, false, () => done(perMonth(v, per), 'close'))
        )
      );
    const chips = chipsOf(step, p);
    if (!banded)
      return grid.replaceChildren(
        ...chips.map(([v, label, range]) =>
          chip(
            label || show(v),
            label && step.q.unit !== 'years' ? show(v) : null,
            cur === v || (range && cur >= range[0] && cur <= range[1]),
            () => (range ? exact(range, v) : done(v, step.q.exactChips ? 'exact' : 'guess'))
          )
        )
      );
    const { named, bands } = bandsOf(chips);
    grid.replaceChildren(
      ...named.map(({ v, label }) => chip(label, show(v), cur === v, () => done(v, 'guess'))),
      ...bands.map(b =>
        chip(b.label, null, typeof cur === 'number' && cur > b.lo && cur <= (b.hi ?? Infinity), () =>
          b.mid == null ? input.focus() : setAbout(b.mid)
        )
      )
    );
  };
  ranges();
  tell();
  const nudge = by =>
    btn(by > 0 ? '+' : '−', () => setAbout((said() ?? 0) + by * (said() >= 2000 ? 100 : 25)), 'ghost small', {
      'aria-label': by > 0 ? 'A little more' : 'A little less',
    });
  const box = h(
    'div',
    { class: 'typed' },
    banded ? h('div', { class: 'label' }, 'Or type the number') : null,
    h(
      'div',
      { class: 'row' },
      h('span', { class: 'unit' }, isRate ? '%' : plain ? '' : '$'),
      input,
      banded ? [nudge(-1), nudge(1)] : null
    ),
    banded ? note : null,
    // A typical value is a suggestion in grey. It is the person's own only once they tap it (then it is a guess).
    banded && step.typical != null && cur == null
      ? btn(
          `Typical for your pay: about ${money(step.typical)}. Tap to use it.`,
          () => setAbout(step.typical),
          'typical'
        )
      : null,
    // Exact is for sharpening, from the plan, when the statement is open.
    plain || !sharpening
      ? null
      : h(
          'div',
          { class: 'row' },
          h('span', { class: 'muted small' }, 'How sure?'),
          seg(
            'How sure',
            ['guess', 'close', 'exact'].map(k => [k, k[0].toUpperCase() + k.slice(1)]),
            () => sure,
            k => (sure = k)
          )
        ),
    btn(banded ? 'Next' : 'Use this', use, 'primary')
  );
  const whole = h(
    'div',
    {},
    step.q.per
      ? h(
          'div',
          { class: 'row' },
          h('span', { class: 'muted small' }, 'It comes in'),
          seg(
            'How often',
            [
              ['week', 'A week'],
              ['month', 'A month'],
            ],
            () => per,
            k => {
              per = k;
              ranges();
            }
          )
        )
      : null,
    h(
      'div',
      { class: banded ? 'amt2' : '' },
      banded ? h('div', {}, h('div', { class: 'label' }, 'Tap the closest'), grid) : grid,
      box
    ),
    // A way on in the question's own words ("No match", "Estimate it from my pay") is one of the answers. "Skip for
    // now" is the same link under every question (ask.js).
    step.q.alt
      ? btn(step.q.alt, () => (step.q.altIs == null ? done(null, 'skip') : done(step.q.altIs, 'exact')), 'ghost')
      : null
  );
  // In a list line (sources.js) the line can be closed, or another of its taps used, before "Next": the number is kept.
  whole.saveTyped = () => {
    if (unsaved && said() != null) use();
  };
  return whole;
}
