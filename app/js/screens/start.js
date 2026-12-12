// SPDX-License-Identifier: AGPL-3.0-only
// The front door: one question, one button.
import { h, btn, mount } from '../ui.js?v=9417c95d';
import * as store from '../store.js?v=9417c95d';

export function start(root, go, first) {
  mount(
    root,
    h(
      'main',
      { class: 'start' },
      h('img', { src: '../game/logo-mark.svg', alt: '', width: 72, height: 72 }),
      h('div', { class: 'label' }, 'Stress Less About Money'),
      h('h1', {}, 'Am I okay with money?'),
      h(
        'p',
        { class: 'muted' },
        'Answer by tapping. In about 5 minutes you get where you stand and your next 3 things to do, each with a date.'
      ),
      btn(
        'Find out',
        () => {
          store.change(
            p => {
              p.started = p.started || new Date().toISOString();
            },
            null,
            true,
            false
          );
          go(`q/${first}`);
        },
        'primary wide pulse'
      ),
      h(
        'p',
        { class: 'small muted' },
        'No bank logins. Rough numbers are fine. ',
        btn('I have an account', () => go('signin'), 'link')
      ),
      h(
        'p',
        { class: 'small muted trust' },
        'Your answers stay in this browser until you save a free account. With coach on, your coach can see ' +
          'your plan and fill things in with you.'
      )
    )
  );
}
