// SPDX-License-Identifier: AGPL-3.0-only
// Three screens of road 2 ("from your papers"), each one question of data/questions.json drawn by screens/ask.js:
//   group  several short questions on one screen, one row of taps each (the three quick checks, what is in place)
//   split  the rough total for spending as its groups, typical amounts in grey that add up to it (math/guess.js)
//   pad    one balance at a time over every account and debt that has none, on the "Read it to me" number pad
import { h, btn, chip } from '../ui.js?v=2290ca62';
import * as store from '../store.js?v=2290ca62';
import { terms } from '../terms.js?v=2290ca62';
import { shortOf } from '../flow.js?v=2290ca62';
import { money, typed } from '../math/fmt.js?v=2290ca62';
import { splitOf } from '../math/guess.js?v=2290ca62';
import { labelOf } from '../math/flow.js?v=2290ca62';
import { GONE } from '../math/rules.js?v=2290ca62';
import { tapKey, keyPad } from './docs-call.js?v=2290ca62';

const UNSURE = ['idk', 'unsure'];
const has = (p, k) => p.a[k] != null || p.st?.[k] === 'skip';

// Several short questions, one row each. A tap saves at once. Each row has a "not sure" of its own, or gets one.
export function group(step, p, done, next) {
  const wrap = h('div', { class: 'qrows' });
  const draw = () => {
    const now = store.get(),
      wait = step.of.filter(m => !has(now, m.id)),
      set = (m, v, st) => {
        store.answer(m.id, v, st, `answer to "${m.short}"`);
        draw();
      };
    wrap.replaceChildren(
      ...step.of.map(m =>
        h(
          'section',
          { class: 'qrow' },
          h('h2', {}, terms(m.ask)),
          h(
            'div',
            { class: 'chips wrap' },
            m.options.map(([v, label]) => chip(label, null, now.a[m.id] === v, () => set(m, v))),
            m.options.some(o => UNSURE.includes(o[0]) || /not sure/i.test(o[1]))
              ? null
              : chip('Not sure', null, now.a[m.id] == null && now.st?.[m.id] === 'skip', () => set(m, null, 'skip'))
          )
        )
      ),
      btn('Next', next, 'primary wide', { disabled: wait.length ? true : null }),
      wait.length
        ? h('p', { class: 'muted small' }, `Next opens after a tap on: ${wait.map(m => m.short).join(', ')}.`)
        : ''
    );
  };
  draw();
  return wrap;
}

// The rough total, split. Grey rows are typical amounts, not saved yet. "About right" saves them all as guesses.
export function split(step, p, done, next, sharpening, data) {
  const wrap = h('div', { class: 'qrows' }),
    name = k =>
      shortOf(
        data.questions.find(x => x.id === k),
        store.get()
      );
  let open = null;
  const draw = () => {
    const s = splitOf(store.get()),
      grey = s.rows.filter(r => r.typical),
      save = () => {
        store.change(pp => grey.forEach(r => ((pp.a[r.k] = r.v), (pp.st[r.k] = 'guess'))), 'Your spending, split up');
        next();
      };
    const row = r => {
      if (open !== r.k)
        return h(
          'div',
          { class: 'taprow' },
          h('span', {}, name(r.k)),
          h('strong', { class: r.typical ? 'muted' : '' }, `${r.typical ? 'About ' : ''}${money(r.v)}`),
          btn('Change', () => ((open = r.k), draw()), 'ghost small', { 'aria-label': `Change: ${name(r.k)}` })
        );
      const box = h('input', {
          type: 'text',
          inputmode: 'decimal',
          class: 'num',
          value: String(r.v),
          'aria-label': `${name(r.k)}, a month`,
        }),
        keep = () => {
          const n = typed(box.value);
          if (Number.isFinite(n) && n >= 0) store.answer(r.k, n, 'close', `Changed: ${name(r.k)}`);
          open = null;
          draw();
        };
      box.addEventListener('keydown', e => e.key === 'Enter' && keep());
      return h(
        'div',
        { class: 'taprow open' },
        h('label', { class: 'field' }, h('span', { class: 'label' }, `${name(r.k)}, a month`), box),
        btn('Done', keep, 'primary small', { 'aria-label': `Done: ${name(r.k)}` })
      );
    };
    const sum = money(s.total + s.over);
    wrap.replaceChildren(
      ...s.rows.map(row),
      h(
        'p',
        { class: 'muted small', role: 'status' },
        s.over
          ? `Your rows come to ${sum}, ${money(s.over)} over your total of ${money(s.total)}. The rows win.`
          : `Adds up to ${sum}, your total.`
      ),
      btn(grey.length ? 'About right' : 'Next', save, 'primary wide')
    );
    if (open) wrap.querySelector('input')?.focus();
  };
  draw();
  return wrap;
}

// One balance at a time. Next keeps the number as Close and moves on. An empty box leaves the line for later.
export function pad(step, p, done, next) {
  const blank = list => (p[list] || []).filter(x => !x.rough && !GONE.includes(x.status) && typeof x.bal !== 'number'),
    lines = [...blank('accounts').map(x => ['accounts', x.id]), ...blank('debts').map(x => ['debts', x.id])],
    c = { at: 0, typed: '', old: false },
    wrap = h('div', {});
  const finish = () => {
    store.change(pp => void (pp.a.balances_done = true), null, true, false);
    next();
  };
  if (!lines.length) return h('div', {}, btn('Every balance is in. Next', finish, 'primary wide'));
  const draw = () => {
    const [list, id] = lines[c.at],
      x = store.get()[list].find(y => y.id === id),
      move = to => {
        if (to >= lines.length) return finish();
        const was = store.get()[lines[to][0]].find(y => y.id === lines[to][1])?.bal;
        Object.assign(c, { at: to, typed: typeof was === 'number' ? String(was) : '', old: true });
        draw();
      },
      onward = () => {
        if (c.typed && Number.isFinite(+c.typed))
          store.change(
            pp => {
              const y = pp[list].find(z => z.id === id);
              y.bal = +c.typed;
              y.st = { ...(y.st || {}), bal: 'close' };
            },
            `Balance of ${labelOf(x)}`
          );
        move(c.at + 1);
      },
      press = key => (key === 'Enter' ? onward() : tapKey(c, key) && draw());
    const box = h(
      'div',
      { class: 'docask callpad', tabindex: '0', onkeydown: e => press(e.key) },
      h('small', { class: 'muted' }, `${c.at + 1} of ${lines.length}`),
      h('p', {}, h('strong', {}, labelOf(x))),
      h('small', { class: 'muted' }, list === 'debts' ? 'About how much is left to pay?' : 'About how much is in it?'),
      h('div', { class: 'big', role: 'status' }, `$${c.typed}`),
      h('small', { class: 'muted' }, 'Leave it empty to come back to this one later.'),
      h(
        'div',
        { class: 'row' },
        c.at > 0 ? btn('Back', () => move(c.at - 1), 'ghost') : null,
        btn('Next', onward, 'primary', { 'aria-label': `Next: after ${labelOf(x)}` })
      ),
      keyPad(press)
    );
    wrap.replaceChildren(box);
    // The pad takes the keyboard, so digits and Enter work without a tap on it first.
    if (wrap.isConnected) box.focus({ preventScroll: true });
  };
  draw();
  return wrap;
}
