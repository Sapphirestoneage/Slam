// SPDX-License-Identifier: AGPL-3.0-only
// The payoff after the last question: three numbers come in one at a time, then the answer to "Am I okay?".
import { fine } from '../../parts.js?v=de841513';
import { h, btn, mount } from '../../ui.js?v=de841513';
import * as store from '../../store.js?v=de841513';
import { leftOver, netWorth, savingsRate } from '../../math/core/picture.js?v=de841513';
import { retirement } from '../../math/retire/retire.js?v=de841513';
import { candidates } from '../../math/today/moves.js?v=de841513';
import { path, currentStep } from '../../math/today/path.js?v=de841513';
import { safety, firstSnapshot, outlook } from '../../math/plan/outlook.js?v=de841513';
import { notCounted } from '../../math/core/waits.js?v=de841513';
import { drawTile } from '../../math/retire/retired.js?v=de841513';
import { blanksBar } from '../today/openbars.js?v=de841513';
import { focusAll } from '../../math/today/focus.js?v=de841513';
import * as auth from '../../auth.js?v=de841513';
import { money } from '../../math/core/fmt.js?v=de841513';
import { timeOff } from '../../math/plan/forecast.js?v=de841513';

export function reveal(root, go) {
  const p = store.get(),
    off = timeOff(p),
    left = leftOver(off?.plan ?? p).v,
    nw = netWorth(p).v,
    sr = savingsRate(p),
    ret = retirement(p),
    nc = notCounted(p);
  const planAge = outlook(p).planAge,
    draw = drawTile(p); // already retired: what comes out of savings, not an age to get to
  const f = focusAll(p),
    signedIn = !!auth.A.user,
    rw = candidates(p).find(m => m.id === 'runway');
  const steps = path(p),
    cur = currentStep(steps),
    next = cur ? (cur.said ?? cur.act) : null,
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
      h('div', { class: 'label' }, "Here's where you stand: your rough plan"),
      fine(
        'This is from your head, so it is rough. Your papers make it exact, the most useful one first: ' +
          'What to gather, on Today, has the list.'
      ),
      blanksBar(p, go, 'reveal', 'where you stand'),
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
        nc.total('left', left),
        nc.needs('left')
          ? nc.why('left')
          : off
            ? off.say
            : left > 0
              ? 'Yours to put to work'
              : rw
                ? 'Paid from your cash until income is back'
                : 'The first thing to fix, and it is fixable',
        0
      ),
      rw
        ? stat(
            rw.tile.label,
            `About ${rw.tile.n} months`,
            rw.until ? `The next job is about ${rw.until} ${rw.until === 1 ? 'month' : 'months'} away` : rw.tile.sub,
            1
          )
        : stat(
            sr.iff ? `Savings rate, ${sr.iff}` : 'Savings rate',
            nc.needs('left') ?? sr.say,
            p.mode === 'fire'
              ? 'FIRE aims for 50% and up: about 17 years to work optional.'
              : 'The usual guideline is 20% or more. The US average is about 5%.',
            1
          ),
      stat(
        'Net worth',
        nc.total('nw', nw),
        nc.why('nw') || (nw < 0 ? 'Zero is your first milestone' : 'What you own minus what you owe'),
        2
      ),
      draw
        ? stat(draw.label, draw.value, draw.sub, 3)
        : stat(
            'Work optional, if you follow your plan',
            nc.needs('fi') ?? (planAge ? `Age ${Math.round(planAge)}` : 'Not in view yet'),
            nc.n
              ? nc.say
              : planAge
                ? `Goal: ${money(ret.fi)} invested. ${ret.fiSay}.`
                : 'Your moves bring it into view',
            3
          ),
      (net =>
        net.of
          ? stat(
              'Safety net',
              net.wait ? net.say : `${net.say} in place`,
              net.items
                .filter(i => !i.ok && !i.needs)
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
        h(
          'h1',
          {},
          !cur
            ? 'Every step of the road that applies to you is done.'
            : done
              ? `You've already done ${done} of ${steps.length} steps.`
              : 'Every plan starts at step 1.'
        ),
        cur ? h('p', {}, `Next up: ${next[0].toLowerCase()}${next.slice(1)}.`) : null,
        btn(
          'See what to do first',
          () => {
            store.change(pp => {
              pp.revealed = true;
              pp.history ??= firstSnapshot(pp);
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
                    pp.history ??= firstSnapshot(pp);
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
