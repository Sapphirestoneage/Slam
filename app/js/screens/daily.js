// SPDX-License-Identifier: AGPL-3.0-only
// Today's two (math/daily.js): one or two small things a day, and how many days in a row. Each opens its question
// and comes back here. No pressure: a day missed is never named. Under it, closed: a short timed session.
import { h, btn, chip, rail, mount, math, toast } from '../ui.js?v=90ae650d';
import * as store from '../store.js?v=90ae650d';
import { run, two, timed, SESSION } from '../math/daily.js?v=90ae650d';

// The session that is running: its minutes, when it ends, and how many things were done when it began. It lives in this
// tab only, so opening a question and coming back keeps it. Nothing about it is saved.
let on = null;
const clock = d => d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
function stop() {
  clearTimeout(on?.timer);
  on = null;
}
const items = (list, go) =>
  h(
    'ul',
    { class: 'list' },
    list.map(x =>
      h(
        'li',
        {},
        h('strong', {}, x.label),
        h('p', { class: 'muted small' }, x.why),
        btn('Open', () => go(x.to), 'ghost small', { 'aria-label': `Open: ${x.label}` })
      )
    )
  );
function sessionBox(p, data, now, did, go, again) {
  const start = minutes => () => {
    stop();
    const t = timed(p, data, now, minutes);
    on = { minutes, ends: t.ends, did };
    on.timer = setTimeout(() => {
      stop();
      toast('Time is up. Stop here, or start another.');
      if (location.hash.startsWith('#/daily')) again();
    }, minutes * 60000);
    again();
  };
  const t = timed(p, data, now, on?.minutes),
    done = on ? Math.max(0, did - on.did) : 0;
  return h(
    'details',
    { class: 'card fold', open: on ? true : null },
    h('summary', {}, 'A short session with a timer'),
    h('p', {}, 'Pick a length. Do small things until it ends, then stop.'),
    h(
      'div',
      { class: 'row' },
      SESSION.map(m => chip(`${m} minutes`, null, on?.minutes === m, start(m)))
    ),
    on && [
      h('p', { role: 'status' }, h('strong', {}, `Ends at ${clock(on.ends)}. `), `${done} done so far.`),
      t.list.length ? items(t.list, go) : h('p', {}, 'Nothing small is open. Log what you spent, or stop early.'),
      btn('Stop the timer', () => (stop(), again()), 'ghost small'),
      math(t.how),
    ],
    h(
      'p',
      { class: 'muted small' },
      'It is easier beside someone. Call a friend, say what you will do, and each do your own.'
    )
  );
}

export function daily(root, go, data, now = new Date()) {
  const p = store.get(),
    r = run(p, now, data),
    list = two(p, data, now);
  mount(
    root,
    rail(go),
    h(
      'main',
      { class: 'place daily' },
      h('h1', {}, 'Today\u2019s two'),
      h('p', { class: 'lead' }, r.words),
      h('p', { class: 'muted' }, r.note),
      on ? null : items(list, go), // a session has its own list
      sessionBox(p, data, now, r.did, go, () => daily(root, go, data)),
      h(
        'p',
        { class: 'muted small' },
        `${r.total} ${r.total === 1 ? 'day' : 'days'} in all, ${r.month} this month. A day counts when you answer, tick or log anything.`
      ),
      btn('Your year so far', () => go('deck/wrapped'), 'ghost')
    )
  );
}
