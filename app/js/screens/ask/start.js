// SPDX-License-Identifier: AGPL-3.0-only
// The front door: one question, one button.
import { soft } from '../../parts.js?v=b047a86d';
import { h, btn, mount } from '../../ui.js?v=b047a86d';
import * as store from '../../store.js?v=b047a86d';

// begin: open the first question. go: any other screen.
export function start(root, begin, go) {
  mount(
    root,
    h(
      'main',
      { class: 'start' },
      h('img', { src: '../game/logo-mark.svg', alt: '', width: 72, height: 72 }),
      h('div', { class: 'label' }, 'Stress Less About Money'),
      h('h1', {}, 'Am I okay with money?'),
      soft(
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
          begin();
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
        'Your answers stay in this browser until you save a free account. Then only you can see your plan, ' +
          'plus a coach if you turn coach on.'
      )
    )
  );
}
