// SPDX-License-Identifier: AGPL-3.0-only
// Today: the short answer to "Am I okay?", the one next move, four numbers, and a few two-minute jobs. On a wide
// screen it becomes the desk: the same parts with the chart, money flow, debts and goals beside them.
// Views never calculate: every number here comes from math/.
<<<<<<< HEAD
import { h, btn, tile, tabs, mount, isWide, toast } from '../ui.js?v=2412c027';
import * as store from '../store.js?v=2412c027';
import { steps, answered } from '../flow.js?v=2412c027';
import { leftOver, netWorth, cushion } from '../math/picture.js?v=2412c027';
import { guesses } from '../math/sharpen.js?v=2412c027';
import { retirement, returnOf, drawOf } from '../math/retire.js?v=2412c027';
import { standing } from '../math/today.js?v=2412c027';
import { nextMoves, candidates, numberFor } from '../math/moves.js?v=2412c027';
import { focusAll } from '../math/focus.js?v=2412c027';
import { level } from '../math/levels.js?v=2412c027';
import { outlook, fiRange } from '../math/outlook.js?v=2412c027';
import { checkinCard } from './recur.js?v=2412c027';
import { audit } from '../math/audit.js?v=2412c027';
import { goalsCard } from './goals.js?v=2412c027';
import { overTime, calLink, sharpenCard } from './outlook.js?v=2412c027';
import * as auth from '../auth.js?v=2412c027';
import { debtCard, flowCard } from './plan-cards.js?v=2412c027';
import { money, num, pct, dayMonth, monthYear } from '../math/fmt.js?v=2412c027';
=======
import { h, btn, tile, tabs, mount, isWide, toast } from '../ui.js?v=990e79a4';
import * as store from '../store.js?v=990e79a4';
import { steps, answered } from '../flow.js?v=990e79a4';
import { leftOver, netWorth, cushion } from '../math/picture.js?v=990e79a4';
import { guesses } from '../math/sharpen.js?v=990e79a4';
import { retirement, returnOf, drawOf } from '../math/retire.js?v=990e79a4';
import { standing } from '../math/today.js?v=990e79a4';
import { nextMoves, candidates, numberFor } from '../math/moves.js?v=990e79a4';
import { focusAll } from '../math/focus.js?v=990e79a4';
import { level } from '../math/levels.js?v=990e79a4';
import { outlook, fiRange } from '../math/outlook.js?v=990e79a4';
import { checkinCard } from './recur.js?v=990e79a4';
import { audit } from '../math/audit.js?v=990e79a4';
import { goalsCard } from './goals.js?v=990e79a4';
import { overTime, calLink, sharpenCard } from './outlook.js?v=990e79a4';
import * as auth from '../auth.js?v=990e79a4';
import { debtCard, flowCard } from './plan-cards.js?v=990e79a4';
import { money, num, pct, dayMonth, monthYear } from '../math/fmt.js?v=990e79a4';
>>>>>>> f7ff00c14afdfc71f470b5e49598959a5a2ccea0

export function sureness(p, data) {
  const typed = steps(p, data)
    .filter(s => ['amount', 'rate'].includes(s.q.type))
    .map(s => store.statusOf(s.key));
  const items = [...(p.debts || []), ...(p.accounts || [])].flatMap(x => Object.values(x.st || {}));
  const all = [...typed, ...items];
  const word = guesses(p).length ? 'Rough' : all.every(x => x === 'exact' || x === 'skip') ? 'Exact' : 'Close';
  // In words on Today: how much of the plan is typed in and checked, and how much is still a guess.
  const says = { Rough: 'A rough estimate', Close: 'A close estimate', Exact: 'Exact numbers' }[word];
  return { word, says };
}

export function plan(root, data, go) {
  const p = store.get(),
    now = new Date(),
    wide = isWide();
  const missing = steps(p, data).filter(s => !answered(s, p));
  if (missing.length) return go(`q/${missing[0].key}`);
  const st = standing(p, now),
    moves = nextMoves(p, now),
    sure = sureness(p, data),
    came = focusAll(p, now);

  const hero = h(
    'section',
    { class: 'hero' },
    h('div', { class: 'label' }, `Am I okay? · ${sure.says}`),
    h('h1', {}, st.line),
    stepBar(st, go)
  );
  // One move on a phone, with the rest a tap away. All of them on the desk.
  const rest = moves.slice(1).map((m, i) => moveCard(m, i + 1, go));
  const move = h(
    'section',
    { class: 'mv' },
    h('h2', {}, wide && moves.length > 1 ? `Your next ${moves.length} moves` : 'Your next move'),
    h('ol', { class: 'moves' }, moveCard(moves[0], 0, go), wide ? rest : null),
    !wide && rest.length
      ? h(
          'details',
          { class: 'then' },
          h('summary', {}, rest.length === 1 ? 'Then 1 more move' : `Then ${rest.length} more moves`),
          h('ol', { class: 'moves from2' }, rest)
        )
      : null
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
    tabs('plan', go),
    wide
      ? h(
          'main',
          { class: 'today desk' },
          hero,
          tiles(p, now),
          h('div', { class: 'deskrow' }, overTime(p, now), move),
          h(
            'div',
            { class: 'deskgrid' },
            h('div', {}, flowCard(p), why),
            h(
              'div',
              {},
              debtCard(p, leftOver(p).v),
              goalsCard(p, go, () => plan(root, data, go))
            ),
            h('div', {}, coachCard(), jobs(p, data, go, now))
          ),
          foot
        )
      : h('main', { class: 'today' }, hero, move, coachCard(), tiles(p, now), why, jobs(p, data, go, now), foot)
  );
}

// Where you are on the path: nine short bars (mint is done, blue is now), and the step in words.
function stepBar(st, go) {
  return h(
    'div',
    { class: 'stepbar' },
    h(
      'div',
      { class: 'segs', role: 'img', 'aria-label': `Step ${st.at} of ${st.of} on your path` },
      st.steps.map(s => h('i', { class: s.state }))
    ),
    h(
      'div',
      { class: 'steprow' },
      h(
        'span',
        {},
        h('strong', {}, st.cur ? `Step ${st.at} of ${st.of}` : 'All 9 steps done'),
        st.cur ? `: ${st.next}` : ''
      ),
      btn('See the path', () => go('path'), 'ghost small')
    )
  );
}

// The four numbers a person checks first. 2 by 2 on a phone, 4 across on the desk.
function tiles(p, now) {
  const left = leftOver(p),
    nw = netWorth(p),
    cu = cushion(p),
    ret = retirement(p),
    look = outlook(p, now),
    range = fiRange(p, now),
    rw = candidates(p, now).find(m => m.id === 'runway');
  return h(
    'section',
    { class: 'tiles four' },
    tile(
      'Left over each month',
      money(left.v),
      left.v > 0 ? 'Free to put to work' : 'Needs attention',
      left.how,
      left.v > 0 ? 'good' : 'warn'
    ),
    rw
      ? tile(rw.tile.label, `${rw.tile.n} mo`, rw.tile.sub, rw.why)
      : tile('Cushion', `${num(cu.v)} mo`, 'If income stopped today', cu.how),
    tile(
      'Work optional',
      look.planAge ? `Age ${Math.round(look.planAge)}` : 'Not yet',
      look.solo
        ? `You: age ${look.solo.age}, if your partner works ${look.solo.years} more years`
        : range
          ? `Likely ${range.low} to ${range.high}`
          : ret.fiAge
            ? `Today’s pace: age ${Math.round(ret.fiAge)}`
            : look.fi
              ? `Goal: ${money(look.fi)} invested`
              : '',
      'Following your plan: every left-over dollar goes where the path says (little e, heavy debt, big e, then ' +
        `investing), toward ${money(look.fi)} invested. Today’s pace counts only what already goes to retirement. ` +
        ret.how +
        (look.solo
          ? ` If your partner keeps working ${look.solo.years} more years, their take-home (${money(look.solo.theirs)} a ` +
            `year) covers part of your spending, so ${money(look.solo.target)} invested is enough for you to stop.`
          : ''),
      look.planAge && look.planAge <= ret.stop ? 'good' : ''
    ),
    tile(
      'Net worth',
      money(nw.v),
      nw.v < 0 ? 'A milestone ahead, not a verdict' : 'What you own minus what you owe',
      nw.how
    )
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
    first ? row(first.label, first.note, 'Answer', first.to, 'primary') : null,
    checkinCard(p, go, now),
    sharpenCard(p, data, go, now, true),
    row('Add a bank or card file', 'Each one teaches your plan what a real month looks like.', 'Add', 'actual'),
    row(`Level ${L.no} of ${L.of}: ${L.name}`, 'Short skills that move the step you are on.', 'Learn', 'skills'),
    auth.A.user ? null : row('Save your plan', 'Right now it lives only in this browser.', 'Save', 'signin', 'primary')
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

export function moveCard(m, i, go) {
  const mark = how => {
    store.change(
      pp => {
        pp.done[m.id] = how;
        pp.log.push({ at: new Date().toISOString(), move: m.id, how });
      },
      `${how === 'done' ? 'Done' : 'Doesn’t apply'}: ${m.title}`
    );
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
      h('span', { class: 'pill date' }, m.date ? `by ${when(m.date)}` : 'after move 1')
    ),
    h('p', {}, m.why),
    m.id === 'payday'
      ? null
      : h(
          'div',
          { class: 'row' },
          btn('I did this', () => mark('done'), 'primary small'),
          calLink(m),
          btn('Not for me', () => mark('na'), 'ghost small')
        )
  );
}

const when = d => (d.getFullYear() === new Date().getFullYear() ? dayMonth(d) : monthYear(d));
