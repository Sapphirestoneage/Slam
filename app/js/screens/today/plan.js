// SPDX-License-Identifier: AGPL-3.0-only
// Today, the middle of the plan page (ticket 21): the one sentence that answers what the person came for, where
// they are on the road, the next things to do, and four numbers. Then a few two-minute jobs. Everything else is one
// tap away in the tabs of the L. On a wide screen the same parts sit side by side.
// Views never calculate: every number here comes from math/.
import { fine, soft } from '../../parts.js?v=de841513';
import { gather } from '../../math/docs/gather.js?v=de841513';
import { h, btn, tile, rail, mount, isWide, toast } from '../../ui.js?v=de841513';
import { openBar, roughBar, blanksBar } from './openbars.js?v=de841513';
import * as store from '../../store.js?v=de841513';
import { terms } from '../../terms.js?v=de841513';
import { answers, stillOpen } from '../../flow.js?v=de841513';
import { guesses } from '../../math/today/sharpen.js?v=de841513';
import { returnOf, drawOf } from '../../math/retire/retire.js?v=de841513';
import { standing, fourNumbers, pathView } from '../../math/today/today.js?v=de841513';
import { thingsToDo, keepDoing, setAsideList } from '../../math/today/todo.js?v=de841513';
import { focusAll } from '../../math/today/focus.js?v=de841513';
import { checkinCard } from './recur.js?v=de841513';
import { audit } from '../../math/today/audit.js?v=de841513';
import { road } from '../plan/road.js?v=de841513';
import { todoBox, sessionCard } from './setup.js?v=de841513';
import { upToCard, logSpend } from '../money/keep.js?v=de841513';
import { sharpenCard } from '../whatif/outlook.js?v=de841513';
import { moveCard } from './movecard.js?v=de841513';
import * as auth from '../../auth.js?v=de841513';
import { pct, dayMonth } from '../../math/core/fmt.js?v=de841513';
import { lead } from '../../math/people/live.js?v=de841513';
import { checkin } from '../../math/plan/outlook.js?v=de841513';
import { pieces } from '../../math/plan/onepage.js?v=de841513';
import { run } from '../../math/today/daily.js?v=de841513';
import { gentleHero, bigNumbers } from '../people/livecall.js?v=de841513';
import { valuesProgress } from '../../math/plan/values.js?v=de841513';
import { learnsToSpend } from '../../math/retire/spendlearn.js?v=de841513';
import { openSim } from '../../math/whatif/scen.js?v=de841513';
import { statesOf } from '../plan/states.js?v=de841513';

export function sureness(p, data) {
  const typed = answers(p, data)
    .filter(s => ['amount', 'rate'].includes(s.q.type))
    .map(s => store.statusOf(s.key));
  const items = [...(p.debts || []), ...(p.accounts || [])].flatMap(x => Object.values(x.st || {}));
  const all = [...typed, ...items];
  // A question still open, or an amount skipped for now, is a gap: the plan is rough until it is filled.
  const gaps = stillOpen(p, data),
    rough = guesses(p).length || gaps.open || gaps.skipped;
  const word = rough ? 'Rough' : all.every(x => x === 'exact' || x === 'skip') ? 'Exact' : 'Close';
  // In words on Today: how much of the plan is typed in and checked, and how much is still a guess.
  const says = { Rough: 'A rough estimate', Close: 'A close estimate', Exact: 'Exact numbers' }[word];
  return { word, says };
}

export function plan(root, data, go) {
  const p = store.get(),
    now = new Date(),
    wide = isWide();
  const st = standing(p, now),
    moves = thingsToDo(p, now),
    sure = sureness(p, data),
    came = focusAll(p, now);

  // Net worth under zero, or FI more than 20 years off: the next milestone leads, and the big numbers wait one tap
  // down (SLAM-LIVECALL-1). There the road is not drawn again, and the answer is left out when it is the task itself.
  const ld = lead(p, now);
  // The one sentence that answers what they came for (ticket 21), or where they stand when they named nothing.
  const hero = h(
    'section',
    { class: 'hero' },
    h('div', { class: 'label' }, `${came[0] ? came[0].came : 'Am I okay?'} · ${sure.says}`),
    h('h1', {}, came[0] ? terms(came[0].head) : st.line),
    came[0]?.more ? soft(terms(came[0].more)) : null,
    ld.gentle ? null : stepBar(p, st, go, now)
  );
  const top = ld.gentle ? gentleHero(ld, [stepBar(p, st, go, now)]) : hero,
    big = x => (ld.gentle ? bigNumbers(came[0]?.why === 'stress' ? null : hero, x) : x);
  // On a phone Today holds one thing to do; the whole list is one tap away, on Tasks. The desk has room for it all.
  const list = wholeList(p, go, now, () => go('plan'), wide),
    more = moves.length - 1 + keepDoing(p).length;
  const one = h(
    'section',
    { class: 'mv' },
    h('h2', {}, 'Your next thing to do'),
    h('ol', { class: 'moves' }, moveCard(moves[0], 0, go)),
    h(
      'section',
      { class: 'card slim' },
      h(
        'div',
        {},
        h('strong', {}, 'Your whole list'),
        more ? h('small', { class: 'muted' }, `${more} more on it`) : null
      ),
      btn('Open', () => go('tasks'), 'ghost small')
    )
  );
  const foot = fine(
    `Numbers are in today’s dollars. Returns assume ${pct(returnOf(p))} a year after ` +
      `inflation and a ${pct(drawOf(p), 1)} withdrawal rate. Not investment advice.`
  );

  // Questions still open come first; a number the person chose to skip waits under the next step.
  const gaps = stillOpen(p, data),
    bar = openBar(p, data, go);
  mount(
    root,
    rail(go),
    wide
      ? h(
          'main',
          { class: 'today desk' },
          sessionCard(p, data, go, () => go('plan')),
          gaps.open ? bar : null,
          roughBar(p, data, go, now),
          blanksBar(p, go),
          top,
          gaps.open ? null : bar,
          upToCard(p, go, now),
          big(tiles(p, now, go)),
          h('div', { class: 'deskrow' }, list.move, h('div', {}, coachCard(), jobs(p, data, go, now))),
          list.why,
          foot
        )
      : h(
          'main',
          { class: 'today' },
          sessionCard(p, data, go, () => go('plan')),
          gaps.open ? bar : null,
          roughBar(p, data, go, now),
          blanksBar(p, go),
          top,
          one,
          gaps.open ? null : bar,
          coachCard(),
          big(tiles(p, now, go)),
          jobs(p, data, go, now),
          foot
        )
  );
}

// The whole list: every thing to do, what is going right, what was set aside (to bring back), your own to-dos, and
// what you came for in your order. Tasks shows it on a phone; the desk shows it on Today. "again" redraws the page.
export function wholeList(p, go, now, again, desk = false) {
  const moves = thingsToDo(p, now),
    came = focusAll(p, now);
  const rest = moves.slice(1).map((m, i) => moveCard(m, i + 1, go));
  const keep = keepDoing(p),
    aside = setAsideList(p, now);
  const back = id => () => {
    store.change(pp => delete pp.done[id], 'Back on your list');
    again();
  };
  const move = h(
    'section',
    { class: 'mv' },
    h('h2', {}, moves.length > 1 ? `Your next ${moves.length} things to do` : 'Your next thing to do'),
    h('ol', { class: 'moves' }, moveCard(moves[0], 0, go), rest),
    keep.length
      ? h(
          'div',
          { class: 'keep' },
          h('div', { class: 'label' }, 'Keep doing this'),
          h(
            'ul',
            {},
            keep.map(k => h('li', {}, k))
          )
        )
      : null,
    aside.length
      ? h(
          'details',
          { class: 'then' },
          h('summary', {}, `Set aside: ${aside.length}`),
          h(
            'ul',
            { class: 'list' },
            aside.map(x =>
              h(
                'li',
                { class: 'skill' },
                h('div', {}, h('strong', {}, x.title), h('small', { class: 'muted' }, x.how)),
                btn('Bring back', back(x.id), 'ghost small', { 'aria-label': `Bring back: ${x.title}` })
              )
            )
          )
        )
      : null,
    todoBox(p, go, again, now)
  );
  const why = came.length
    ? h(
        'details',
        { class: 'card came' },
        h('summary', {}, `You came for: ${came.map(x => x.came.toLowerCase()).join(', ')}`),
        came.length > 1
          ? fine(
              p.a.why_ranked
                ? 'In your order. Tap Move up to change it.'
                : 'In the order your numbers say matters most. Tap Move up to put them in yours.'
            )
          : null,
        came.map((x, i) =>
          h(
            'div',
            { class: 'cameline' },
            h('div', { class: 'label' }, x.came),
            h('p', {}, x.line),
            i ? btn('Move up', () => rank(came, i, again), 'ghost small', { 'aria-label': `Move up: ${x.came}` }) : null
          )
        )
      )
    : null;
  return desk ? { move, why } : [upToCard(p, go, now), move, why];
}

// Where you are on the road: the nine steps in a line with "you are here", and the step in words.
function stepBar(p, st, go, now) {
  return h(
    'div',
    { class: 'stepbar' },
    road(pathView(p, now), () => go('path')),
    h(
      'div',
      { class: 'steprow' },
      h(
        'span',
        {},
        h('strong', {}, st.cur ? `Step ${st.at} of ${st.of}` : 'All 9 steps done'),
        st.cur ? `: ${st.next}` : ''
      ),
      btn('See the road', () => go('path'), 'ghost small')
    )
  );
}

// The four numbers of the plan page (ticket 21). 2 by 2 on a phone, 4 across on the desk.
const tiles = (p, now, go) => [
  h(
    'section',
    { class: 'tiles four' },
    // Safe to spend has the one button: it opens the money log, already on "What was it for?".
    fourNumbers(p, now).map(n =>
      tile(
        n.label,
        n.value,
        n.sub,
        n.how,
        n.tone,
        n.log ? btn('Log a spend', () => logSpend(p, go), 'ghost small') : null
      )
    )
  ),
  // Now, Planned, Could be for what is left each month: one row, once a life change or a Sim is there to compare.
  (p.stretches ?? []).length || openSim(p)
    ? h('section', { class: 'card' }, h('strong', {}, 'Left over each month'), statesOf(p, now)('gap'))
    : null,
];

// What your coach asked you to do before next time. It loads after the screen is up, and stays empty (and takes
// no room) when there is none, when signed out, or while a coach is looking at a client's plan.
function coachCard() {
  const box = h('div', { class: 'jobs coach' });
  const fill = async () => {
    const open = (await auth.myHomework()).filter(r => !r.done_at);
    box.replaceChildren(
      ...(open.length ? [h('h2', {}, 'From your coach')] : []),
      ...open.map(r =>
        h(
          'section',
          { class: 'card slim' },
          h('div', {}, h('strong', {}, r.body), h('small', { class: 'muted' }, `Given ${dayMonth(new Date(r.at))}`)),
          btn(
            'I did this',
            async () => {
              const err = await auth.tickHomework(r.id);
              toast(err ? `That did not save: ${err}` : 'Done. Your coach can see it.');
              fill();
            },
            'primary small'
          )
        )
      )
    );
  };
  if (auth.A.user && !store.peeking()) fill();
  return box;
}

const FEW = 3; // the rows that show before More
let moreOpen = false; // kept over a redraw
// Small jobs that keep the plan true. Each is one slim row with one button.
function jobs(p, data, go, now) {
  const need = gather(p),
    vp = valuesProgress(p),
    first = audit(p, data, now).todo.find(i => i.first); // the one check the headline number rests on
  const row = (title, sub, label, to, kind = 'ghost') =>
    h(
      'section',
      { class: 'card slim' },
      h('div', {}, h('strong', {}, title), sub ? h('small', { class: 'muted' }, sub) : null),
      btn(label, () => go(to), `${kind} small`)
    );
  // Most pressing first: what is due, what the headline number rests on, a plan that could be lost.
  const rows = [
    checkin(p, now).due ? checkinCard(p, go, now) : null,
    first ? row(first.label, first.note, 'Answer', first.to, 'primary') : null,
    auth.A.user ? null : row('Save your plan', 'Right now it lives only in this browser.', 'Save', 'signin', 'primary'),
    row('Today\u2019s two', run(p, now).words, 'Open', 'daily'),
    learnsToSpend(p) ? row('Learning to spend', 'Practice spends from your safe amount', 'Open', 'deck/spend') : null,
    pageRow(p, row),
    sharpenCard(p, data, go, now, true),
    need.got < need.of ? row('What to gather', `${need.got} of ${need.of} in`, 'Open', 'gather') : null,
    // What matters to you: offered here until Done, never in the way of anything.
    vp.done
      ? null
      : row('What matters to you', vp.started ? `${vp.line} so far` : 'About two minutes of taps', 'Open', 'values'),
  ].filter(Boolean);
  const rest = rows.slice(FEW);
  return h(
    'div',
    { class: 'jobs' },
    h('h2', {}, 'When you have two minutes'),
    rows.slice(0, FEW),
    rest.length
      ? h(
          'details',
          { class: 'card fold morejobs', open: moreOpen || null, ontoggle: e => (moreOpen = e.target.open) },
          h('summary', {}, h('strong', {}, `More: ${rest.length}`)),
          rest
        )
      : null
  );
}

// The one-page plan, with how much of it is in.
function pageRow(p, row) {
  const all = pieces(p),
    got = all.filter(x => x.ok).length;
  return row(
    'Your one-page plan',
    `${got} of ${all.length} pieces in. Print it, or save it as a PDF.`,
    'Open',
    'onepage'
  );
}

// Ranking the wants happens here, after the first plan, when each one shows what it would take.
function rank(came, i, again) {
  const order = came.map(x => x.why);
  order.splice(i - 1, 0, ...order.splice(i, 1));
  store.change(pp => {
    pp.a.why = order;
    pp.a.why_ranked = true;
  }, 'Your order is saved');
  again();
}
