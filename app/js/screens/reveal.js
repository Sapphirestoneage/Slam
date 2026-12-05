// SPDX-License-Identifier: AGPL-3.0-only
// The payoff after the last question: three numbers come in one at a time, then the answer to "Am I okay?".
import { h, btn, mount } from '../ui.js?v=62a6307b';
import * as store from '../store.js?v=62a6307b';
import { leftOver, netWorth, savingsRate } from '../math/picture.js?v=62a6307b';
import { retirement } from '../math/retire.js?v=62a6307b';
import { candidates } from '../math/moves.js?v=62a6307b';
import { path, currentStep } from '../math/path.js?v=62a6307b';
import { safety, snapshot, outlook } from '../math/outlook.js?v=62a6307b';
import { focusAll } from '../math/focus.js?v=62a6307b';
import * as auth from '../auth.js?v=62a6307b';
import { money, pct } from '../math/fmt.js?v=62a6307b';

export function reveal(root, go) {
  const p = store.get(),
    left = leftOver(p).v,
    nw = netWorth(p).v,
    sr = savingsRate(p).v,
    ret = retirement(p);
  const planAge = outlook(p).planAge;
  const f = focusAll(p),
    signedIn = !!auth.A.user,
    rw = candidates(p).find(m => m.id === 'runway');
  const steps = path(p),
    cur = currentStep(steps),
    done = steps.filter(s => s.state === 'done').length;
  const stat = (label, value, sub, i) =>
    h(
      'div',
      { class: 'rstat', style: `animation-delay:${0.3 + i * 0.6}s` },
      h('div', { class: 'label' }, label),
      h('div', { class: 'big' }, value),
      h('small', { class: 'muted' }, sub)
    );
  mount(
    root,
    h(
      'main',
      { class: 'reveal' },
      h('div', { class: 'label' }, "Here's where you stand"),
      f.map(x =>
        h(
          'div',
          { class: 'rstat came', style: 'animation-delay:0s' },
          h('div', { class: 'label' }, `You came for: ${x.came}`),
          h('p', { class: 'lead' }, x.line)
        )
      ),
      stat(
        'Left over each month',
        money(left),
        left > 0
          ? 'Yours to put to work'
          : rw
            ? 'Paid from your cash until income is back'
            : 'The first thing to fix, and it is fixable',
        0
      ),
      rw
        ? stat(
            'Your cash lasts',
            `About ${rw.last} months`,
            rw.until
              ? `The next job is about ${rw.until} ${rw.until === 1 ? 'month' : 'months'} away`
              : 'At today\u2019s spending',
            1
          )
        : stat(
            'Savings rate, if you save what\u2019s left',
            pct(sr),
            p.mode === 'fire'
              ? 'FIRE aims for 50% and up: about 17 years to work optional.'
              : 'The usual guideline is 20% or more. The US average is about 5%.',
            1
          ),
      stat('Net worth', money(nw), nw < 0 ? 'Zero is your first milestone' : 'What you own minus what you owe', 2),
      stat(
        'Work optional, if you follow your plan',
        planAge ? `Age ${Math.round(planAge)}` : 'Not in view yet',
        planAge ? `Goal: ${money(ret.fi)} invested` : 'Your moves bring it into view',
        3
      ),
      (net =>
        net.of
          ? stat(
              'Safety net',
              `${net.have} of ${net.of} in place`,
              net.items
                .filter(i => !i.ok)
                .map(i => i.label)
                .slice(0, 2)
                .join(', ')
                .replace(/^(.)/, 'Still open: $1') || 'All of it',
              4
            )
          : null)(safety(p)),
      h(
        'div',
        { class: 'rstat', style: 'animation-delay:2.9s' },
        h('h1', {}, done ? `You've already done ${done} of ${steps.length} steps.` : 'Every plan starts at step 1.'),
        cur ? h('p', {}, `Next up: ${cur.act.toLowerCase()}.`) : null,
        btn(
          'See my 3 moves',
          () => {
            store.change(pp => {
              pp.revealed = true;
              pp.history ??= [snapshot(pp)];
            });
            go('plan');
          },
          'primary wide pulse'
        ),
        signedIn
          ? null
          : h(
              'div',
              { class: 'save' },
              btn(
                'Save my plan',
                () => {
                  store.change(pp => {
                    pp.revealed = true;
                    pp.history ??= [snapshot(pp)];
                  });
                  go('signin');
                },
                'ghost wide'
              ),
              h(
                'small',
                { class: 'muted' },
                'Right now it lives only in this browser. A free account keeps it on every device.'
              )
            )
      )
    )
  );
}
