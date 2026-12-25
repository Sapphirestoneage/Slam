// SPDX-License-Identifier: AGPL-3.0-only
// Today, the middle of the plan page (ticket 21): the one sentence that answers what the person came for, where
// they are on the road, the next things to do, and four numbers. Then a few two-minute jobs. Everything else is one
// tap away in the tabs of the L. On a wide screen the same parts sit side by side.
// Views never calculate: every number here comes from math/.
import { h, btn, tile, rail, mount, isWide, toast } from '../ui.js?v=58bc2e42';
import * as store from '../store.js?v=58bc2e42';
import { terms } from '../terms.js?v=58bc2e42';
import { steps, stillOpen } from '../flow.js?v=58bc2e42';
import { roughLine } from '../math/rough.js?v=58bc2e42';
import { guesses } from '../math/sharpen.js?v=58bc2e42';
import { returnOf, drawOf } from '../math/retire.js?v=58bc2e42';
import { standing, fourNumbers, pathView } from '../math/today.js?v=58bc2e42';
import { labelOf } from '../math/flow.js?v=58bc2e42';
import { numberFor } from '../math/moves.js?v=58bc2e42';
import { thingsToDo, keepDoing, setAsideList } from '../math/todo.js?v=58bc2e42';
import { focusAll } from '../math/focus.js?v=58bc2e42';
import { level } from '../math/levels.js?v=58bc2e42';
import { checkinCard } from './recur.js?v=58bc2e42';
import { audit } from '../math/audit.js?v=58bc2e42';
import { road } from './road.js?v=58bc2e42';
import { todoBox, sessionCard } from './setup.js?v=58bc2e42';
import { upToCard, logSpend } from './keep.js?v=58bc2e42';
import { calLink, sharpenCard } from './outlook.js?v=58bc2e42';
import * as auth from '../auth.js?v=58bc2e42';
import { pct, dayMonth, monthYear } from '../math/fmt.js?v=58bc2e42';
import { lead } from '../math/live.js?v=58bc2e42';
import { pieces } from '../math/onepage.js?v=58bc2e42';
import { gentleHero, bigNumbers } from './livecall.js?v=58bc2e42';

export function sureness(p, data) {
  const typed = steps(p, data)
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

  // The one sentence that answers what they came for (ticket 21), or where they stand when they named nothing.
  const hero = h(
    'section',
    { class: 'hero' },
    h('div', { class: 'label' }, `${came[0] ? came[0].came : 'Am I okay?'} · ${sure.says}`),
    h('h1', {}, came[0] ? terms(came[0].head) : st.line),
    came[0]?.rest ? h('p', { class: 'muted' }, terms(came[0].rest)) : null,
    stepBar(p, st, go, now),
    btn('Try a what-if', () => go('whatif'), 'ghost small')
  );
  // Net worth under zero, or FI more than 20 years off: the next milestone and the first step lead, and the big
  // numbers wait one tap down (SLAM-LIVECALL-1).
  const ld = lead(p, now),
    top = ld.gentle
      ? gentleHero(ld, [stepBar(p, st, go, now), btn('Try a what-if', () => go('whatif'), 'ghost small')])
      : hero,
    big = x => (ld.gentle ? bigNumbers(hero, x) : x);
  // One thing to do on a phone, with the rest a tap away. All of them on the desk. Then what is going right, and
  // what was set aside (to bring back).
  const rest = moves.slice(1).map((m, i) => moveCard(m, i + 1, go));
  const keep = keepDoing(p),
    aside = setAsideList(p, now);
  const back = id => () => {
    store.change(pp => delete pp.done[id], 'Back on your list');
    go('plan');
  };
  const move = h(
    'section',
    { class: 'mv' },
    h('h2', {}, wide && moves.length > 1 ? `Your next ${moves.length} things to do` : 'Your next thing to do'),
    h('ol', { class: 'moves' }, moveCard(moves[0], 0, go), wide ? rest : null),
    !wide && rest.length
      ? h(
          'details',
          { class: 'then' },
          h('summary', {}, rest.length === 1 ? 'Then 1 more' : `Then ${rest.length} more`),
          h('ol', { class: 'moves from2' }, rest)
        )
      : null,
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
    todoBox(p, go, () => go('plan'), now)
  );
  const why = came.length
    ? h(
        'details',
        { class: 'card came' },
        h('summary', {}, `You came for: ${came.map(x => x.came.toLowerCase()).join(', ')}`),
        came.length > 1
          ? h(
              'p',
              { class: 'muted small' },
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
            i ? btn('Move up', () => rank(came, i, go), 'ghost small', { 'aria-label': `Move up: ${x.came}` }) : null
          )
        )
      )
    : null;
  const foot = h(
    'p',
    { class: 'muted small' },
    `Numbers are in today’s dollars. Returns assume ${pct(returnOf(p))} a year after ` +
      `inflation and a ${pct(drawOf(p), 1)} withdrawal rate. Not investment advice.`
  );

  mount(
    root,
    rail(go),
    wide
      ? h(
          'main',
          { class: 'today desk' },
          sessionCard(p, data, go, () => go('plan')),
          openBar(p, data, go),
          roughBar(p, data, go, now),
          top,
          upToCard(p, go, now),
          big(tiles(p, now, go)),
          h('div', { class: 'deskrow' }, move, h('div', {}, coachCard(), jobs(p, data, go, now))),
          why,
          foot
        )
      : h(
          'main',
          { class: 'today' },
          sessionCard(p, data, go, () => go('plan')),
          openBar(p, data, go),
          roughBar(p, data, go, now),
          top,
          upToCard(p, go, now),
          move,
          coachCard(),
          big(tiles(p, now, go)),
          why,
          jobs(p, data, go, now),
          foot
        )
  );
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
const tiles = (p, now, go) =>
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
  );

// Jumped ahead of the questions, or skipped some: one line that says how many are open, the way back to where the
// person left off, and one button for each area with something open or skipped. Gone once all are answered.
function openBar(p, data, go) {
  const so = stillOpen(p, data);
  if (!so.areas.length) return null;
  const n = (k, word) => `${k} ${word}${k === 1 ? '' : 's'}`,
    said = [so.open ? `${n(so.open, 'question')} still open` : '', so.skipped ? `${so.skipped} skipped for now` : ''],
    tag = r => [r.open ? `${r.open} open` : '', r.skipped ? `${r.skipped} skipped` : ''].filter(Boolean).join(', ');
  return h(
    'section',
    { class: 'roughbar openbar' },
    h('span', {}, `${said.filter(Boolean).join(', ')}. The plan uses typical numbers for them until you answer.`),
    so.next ? btn('Pick up where I left off', () => go(`q/${so.next}`), 'primary small') : null,
    so.areas.map(r => btn(`${r.title}: ${tag(r)}`, () => go(`q/${r.to}${r.open ? '' : '?from=plan'}`), 'ghost small'))
  );
}

// While numbers are still guesses: one line saying so, with the three that would sharpen the plan most, tappable.
function roughBar(p, data, go, now) {
  const rl = roughLine(p, now);
  if (!rl) return null;
  // Each guess by its short name: a line of a list ("Visa rate"), or the question's own short label.
  const name = g =>
    g.item
      ? `${labelOf(g.item)} ${g.field === 'rate' ? 'rate' : 'balance'}`
      : (data.questions.find(q => q.id === g.key)?.short ?? g.key);
  const to = g => (g.item ? `q/${g.path[0]}?from=plan&open=${g.item.id}` : `q/${g.key}?from=plan`);
  return h(
    'section',
    { class: 'roughbar' },
    h('span', {}, rl.line),
    rl.top.map(g => btn(name(g), () => go(to(g)), 'ghost small', { title: g.why }))
  );
}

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

// Small jobs that keep the plan true. Each is one slim row with one button.
function jobs(p, data, go, now) {
  const L = level(p),
    first = audit(p, data, now).todo.find(i => i.first); // the one check the headline number rests on
  const row = (title, sub, label, to, kind = 'ghost') =>
    h(
      'section',
      { class: 'card slim' },
      h('div', {}, h('strong', {}, title), h('small', { class: 'muted' }, sub)),
      btn(label, () => go(to), `${kind} small`)
    );
  return h(
    'div',
    { class: 'jobs' },
    h('h2', {}, 'When you have two minutes'),
    pageRow(p, row),
    first ? row(first.label, first.note, 'Answer', first.to, 'primary') : null,
    checkinCard(p, go, now),
    sharpenCard(p, data, go, now, true),
    row('Add a bank or card file', 'Each one teaches your plan what a real month looks like.', 'Add', 'actual'),
    row(`Level ${L.no} of ${L.of}: ${L.name}`, 'Short skills that move the step you are on.', 'Learn', 'skills'),
    auth.A.user ? null : row('Save your plan', 'Right now it lives only in this browser.', 'Save', 'signin', 'primary')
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

// One move: what to do, by when, why, and the three answers to it.
// Ranking the wants happens here, after the first plan, when each one shows what it would take.
function rank(came, i, go) {
  const order = came.map(x => x.why);
  order.splice(i - 1, 0, ...order.splice(i, 1));
  store.change(pp => {
    pp.a.why = order;
    pp.a.why_ranked = true;
  }, 'Your order is saved');
  go('plan');
}

const SAID = { done: 'Done', na: 'Not for me', later: 'Not now, back in a month' };
export function moveCard(m, i, go) {
  const mark = how => {
    store.change(pp => {
      pp.done[m.id] = how;
      pp.log.push({ at: new Date().toISOString(), move: m.id, how });
    }, `${SAID[how]}: ${m.title}`);
    const k = how === 'done' && numberFor(store.get(), m.id);
    go(k ? `q/${k}?from=done&m=${m.id}` : 'plan');
  };
  return h(
    'li',
    { class: `move${i === 0 ? ' first' : ''}` },
    h(
      'div',
      { class: 'mhead' },
      h('strong', {}, m.title),
      h('span', { class: 'pill date' }, m.when ?? (m.date ? `by ${when(m.date)}` : 'after move 1'))
    ),
    m.sizeName ? h('div', { class: 'label size' }, m.sizeName) : null,
    h('p', {}, terms(m.why)),
    m.id === 'payday'
      ? h(
          'div',
          { class: 'row' },
          btn('Update balances', () => go('checkin'), 'primary small'),
          btn('Log what I moved', () => go('statements'), 'ghost small')
        )
      : h(
          'div',
          { class: 'row' },
          btn('I did this', () => mark('done'), 'primary small'),
          calLink(m),
          btn('Not now', () => mark('later'), 'ghost small'),
          btn('Not for me', () => mark('na'), 'ghost small')
        )
  );
}

const when = d => (d.getFullYear() === new Date().getFullYear() ? dayMonth(d) : monthYear(d));
