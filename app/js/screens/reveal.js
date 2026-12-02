// SPDX-License-Identifier: AGPL-3.0-only
// The payoff after the last question: three numbers come in one at a time, then the answer to "Am I okay?".
import { h, btn, mount } from '../ui.js?v=a1089fcb';
import * as store from '../store.js?v=a1089fcb';
import { leftOver, netWorth, savingsRate } from '../math/picture.js?v=a1089fcb';
import { retirement } from '../math/retire.js?v=a1089fcb';
import { path, currentStep } from '../math/path.js?v=a1089fcb';
import { money, pct } from '../math/fmt.js?v=a1089fcb';

export function reveal(root, go) {
  const p = store.get(), left = leftOver(p).v, nw = netWorth(p).v, sr = savingsRate(p).v, ret = retirement(p);
  const steps = path(p), cur = currentStep(steps), done = steps.filter(s => s.state === 'done').length;
  const stat = (label, value, sub, i) => h('div', { class: 'rstat', style: `animation-delay:${0.3 + i * 0.6}s` }, h('div', { class: 'label' }, label), h('div', { class: 'big' }, value), h('small', { class: 'muted' }, sub));
  mount(root, h('main', { class: 'reveal' },
    h('div', { class: 'label' }, "Here's where you stand"),
    stat('Left over each month', money(left), left > 0 ? 'Yours to put to work' : 'The first thing to fix, and it is fixable', 0),
    stat('Savings rate', pct(sr), 'The US average is about 5%. FIRE folks aim for 25% and up.', 1),
    stat('Net worth', money(nw), nw < 0 ? 'Zero is your first milestone' : 'What you own minus what you owe', 2),
    stat('Work optional', ret.fiAge ? `Age ${Math.round(ret.fiAge)}` : 'Not in view yet', ret.fiAge ? `Goal: ${money(ret.fi)} invested` : 'Your moves bring it into view', 3),
    h('div', { class: 'rstat', style: 'animation-delay:2.9s' },
      h('h1', {}, done ? `You've already done ${done} of ${steps.length} steps.` : 'Every plan starts at step 1.'),
      cur ? h('p', {}, `Next up: ${cur.act.toLowerCase()}.`) : null,
      btn('See my 3 moves', () => { store.change(pp => { pp.revealed = true; }); go('plan'); }, 'primary wide pulse'))));
}
