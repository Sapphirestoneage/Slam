// SPDX-License-Identifier: AGPL-3.0-only
// The road (ticket 23), now the top layer of the map (screens/plan/map.js): the four sections over the nine steps in a
// line, done ones filled in, a "you are here" marker and the expected date under each. Tapping a step opens it.
// Beside the road: SPARKS, which opens at Coast FI, and the giving switch.
import { h, btn } from '../../ui.js?v=3ab1b293';
import * as store from '../../store.js?v=3ab1b293';
import { beside } from '../../math/today/path.js?v=3ab1b293';
import { topLayer } from '../../math/plan/map.js?v=3ab1b293';
import { terms } from '../../terms.js?v=3ab1b293';
import { clientMode } from '../../live.js?v=3ab1b293';

// Coach view: a coach inside a client's plan with client mode off. Only there the coach's word for a step (Little e,
// Big e) shows beside its plain name. Everyone else sees one name for each step. Steps 7 and 8 carry their FI name for
// everyone, with the plain phrase under it (s.sub).
export const coachView = () => store.peeking() && !clientMode();
export const stepName = s => (s.coach && coachView() ? `${s.name} · ${s.coach}` : s.name);

/** The top layer of the map: the four sections over the lit path, with "You are here". steps: what math/today/today.js
 *  pathView returns (or the copy a share link shows). open(step, i): what a tap on a step does. */
export function road(steps, open) {
  const cur = steps.find(s => s.state === 'now') ?? steps.find(s => s.state === 'unknown');
  return h(
    'div',
    { class: 'roadmap' },
    h(
      'div',
      { class: 'rsecs', 'aria-hidden': 'true' },
      topLayer(steps).map(sec => h('span', { class: sec.state, style: `grid-column: span ${sec.span}` }, sec.name))
    ),
    h(
      'ol',
      { class: 'road' },
      steps.map((s, i) =>
        h(
          'li',
          { class: `${s.state}${i < 2 ? ' first' : i > 6 ? ' last' : ''}` },
          s === cur ? h('span', { class: 'here' }, 'You are here') : null,
          h(
            'button',
            {
              type: 'button',
              'aria-label': `Step ${i + 1}: ${s.act}. ${s.whenText ?? ''}`,
              'aria-current': s === cur ? 'step' : null,
              onclick: () => open(s, i),
            },
            s.state === 'done' ? '\u2713' : String(i + 1)
          ),
          h('small', { class: 'rname' }, terms(stepName(s))),
          s.sub ? h('small', { class: 'rwhen' }, s.sub) : null,
          s.whenText ? h('small', { class: 'rwhen' }, s.whenText) : null
        )
      )
    )
  );
}

// SPARKS and giving, as two slim cards beside the road. again(): draw the screen again after a tap.
export function besideRoad(p, go, again) {
  const b = beside(p),
    card = (name, line, action) =>
      h(
        'section',
        { class: 'card slim' },
        h('div', {}, h('strong', {}, name), h('small', { class: 'muted' }, line)),
        action
      );
  const set = (key, v, label) => () => {
    store.answer(key, v, 'exact', label);
    again();
  };
  const top = () => {
    store.change(pp => {
      pp.done[b.sparks.id] = 'done';
      pp.log.push({ at: new Date().toISOString(), move: b.sparks.id, how: 'done' });
    }, 'Done: Roth IRA topped up');
    again();
  };
  return h(
    'div',
    { class: 'beside' },
    card(
      `SPARKS: go all in on your thing${b.sparks.open ? '' : ' (not open yet)'}`,
      b.sparks.open && b.sparks.check ? `${b.sparks.line} ${b.sparks.check}.` : b.sparks.line,
      !b.sparks.open || !b.sparks.check
        ? null
        : b.sparks.topped
          ? h('span', { class: 'pill exact' }, 'Topped up')
          : btn('I topped it up', top, 'ghost small')
    ),
    card(
      'Giving',
      b.giving.line,
      !b.giving.can
        ? null
        : h(
            'span',
            { class: 'row' },
            b.giving.on ? btn('Set the amount', () => go('q/giving_year?from=plan'), 'ghost small') : null,
            btn(
              b.giving.on ? 'Turn off' : 'Turn on',
              set('giving_on', b.giving.on ? 'no' : 'yes', 'giving switch'),
              'ghost small',
              {
                'aria-pressed': String(b.giving.on),
              }
            )
          )
    )
  );
}
