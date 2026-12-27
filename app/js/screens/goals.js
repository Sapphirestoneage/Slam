// SPDX-License-Identifier: AGPL-3.0-only
// Goals on the plan: each one with its monthly amount and date, and three taps to add another (what, how much,
// when). The first goal comes from the sharpening questions; the others are kept in p.goals.
import { h, btn, chip, taps, stmt, math, status, loadSuggest } from '../ui.js?v=fdb502f6';
import * as store from '../store.js?v=fdb502f6';
import { goalMonths, goalWhen, paidFrom, whenChoices, skillPrices, GOALS, TAGS } from '../math/goalplans.js?v=fdb502f6';
import { suggest } from '../math/suggest.js?v=fdb502f6';
import { goalMoves } from '../math/goalmoves.js?v=fdb502f6';
import { stopWays } from '../math/map.js?v=fdb502f6';
import { firmSay, orderSay } from '../math/values.js?v=fdb502f6';
import { money, pct, cap, localDay } from '../math/fmt.js?v=fdb502f6';
import { loadTree } from './skills.js?v=fdb502f6';
import { statesOf } from './states.js?v=fdb502f6';
import { riseBlock } from './rises.js?v=fdb502f6';
import { rankGoals } from './goalrank.js?v=fdb502f6';
import { goalsInOrder } from '../math/life.js?v=fdb502f6';

const COSTS = [3000, 8000, 15000, 30000, 60000, 100000].map(v => [v, money(v)]),
  KINDS = Object.entries(GOALS).map(([k, v]) => [k, cap(v)]),
  AFTER = 'After work stops: paid from your retirement money, so it is part of that number.';
const SIDES = Object.entries({ before: 'Before work stops', after: 'After work stops' });
const REPEATS = [1, 5, 10].map(n => [n, n > 1 ? `Each year for ${n} years` : 'Once']);

// "What it moves" (math/goalmoves.js) with its math: on a goal's card and on its stop on the map.
export const movesLine = m => [
  m ? h('p', { class: 'small' }, h('span', { class: 'label' }, 'What it moves '), m.say) : null,
  m?.how ? math(m.how) : null,
];
// The three ways to a goal or a life change (math/map.js stopWays), as taps: on a goal's card and on a stop on the map.
// x: its id and name. A tap keeps the way on the plan (p.life.ways), then done() draws the page again.
export function ways(p, x, done, now = new Date()) {
  const w = stopWays(p, x.id, now);
  if (!w.rows.length) return null;
  const pick = row => () => {
    store.change(pp => (((pp.life ??= {}).ways ??= {})[x.id] = row.id), `${x.name}: the ${row.name} way`);
    done();
  };
  return h(
    'div',
    { class: 'ways' },
    h('div', { class: 'label' }, 'Three ways there ', status('guess')),
    taps(
      `Three ways to ${x.name}`,
      // A goal keeps its own date (the heading), so each way shows what it asks a month.
      w.rows.map(r =>
        chip(r.name, `${money(r.price)} \u00b7 ${r.monthly ? `${money(r.monthly)} a month` : r.by}`, r.picked, pick(r))
      ),
      'three'
    ),
    h('p', { class: 'muted small' }, w.rows.find(r => r.picked)?.say),
    math(w.how)
  );
}
// What the skills do to a goal's price (math/goalplans.js skillPrices; every saving is a guess), folded. The skills are
// ticked here or on Learn: one list (p.skills). Their names come with the skill tree, fetched when the fold is first
// opened. open: the goals whose fold is open, kept over a redraw.
const open = new Set(),
  shown = new Set(); // the goal cards open now, kept over a redraw the same way
const keepOpen = (set, id, on) => set[on ? 'add' : 'delete'](id);
function prices(p, g, go, redraw) {
  const sp = skillPrices(p, g);
  if (!sp.rows.length) return null;
  const list = taps(`Skills that lower the price of ${g.name}`, []),
    how = h('div', {});
  const tick = r => {
    store.change(
      pp => {
        if (r.has) delete pp.skills?.[r.skill];
        else (pp.skills ??= {})[r.skill] = localDay();
      },
      `${r.has ? 'Not done after all' : 'Marked done'}: ${r.name}`
    );
    redraw();
  };
  const fill = async () => {
    const named = skillPrices(p, g, await loadTree().catch(() => null));
    list.replaceChildren(
      ...named.rows.map(r =>
        chip(r.name, `about ${pct(r.mid, 1)} off (${pct(r.low)} to ${pct(r.high)})`, r.has, () => tick(r))
      )
    );
    how.replaceChildren(math(named.how));
  };
  if (open.has(g.id)) fill();
  return h(
    'div',
    { class: 'gprices' },
    h(
      'details',
      {
        class: 'fold',
        open: open.has(g.id) || null,
        ontoggle: e => {
          if (e.target.open && !open.has(g.id)) fill();
          keepOpen(open, g.id, e.target.open);
        },
      },
      h('summary', {}, h('span', {}, 'Skills that lower this price '), status('guess')),
      h('p', { class: 'muted small' }, 'Tap the ones you have done. Learn keeps the same list.'),
      list,
      stmt([
        ['Full price', money(sp.full)],
        ['With skills you have', money(sp.have)],
        ['With skills you could learn', `${money(sp.could)} (${money(sp.couldLow)} to ${money(sp.couldHigh)})`],
      ]),
      how
    ),
    g.kind === 'travel' ? btn('See which card fits this trip', () => go('cards'), 'ghost small') : null
  );
}

// The goal calendar, closed: twelve months at a time, what to set aside for which goal and the month each is paid.
function monthsFold({ pages, note, how }) {
  const box = h('div');
  const show = i =>
    box.replaceChildren(
      pages.length > 1
        ? h(
            'div',
            { class: 'chips wrap' },
            pages.map((pg, k) => chip(pg[0].month, null, k === i, () => show(k)))
          )
        : '',
      h(
        'ul',
        { class: 'list' },
        pages[i].map(r =>
          h(
            'li',
            {},
            h(
              'div',
              {},
              h('strong', {}, `${r.month}: ${money(r.total)}`),
              h('small', {}, r.what || 'Nothing to set aside')
            ),
            h('small', { class: 'muted' }, `${money(r.saved)} in place`)
          )
        )
      ),
      math(how)
    );
  if (pages.length) show(0);
  else box.append(math(how));
  return h(
    'details',
    { class: 'math' },
    h('summary', {}, 'Month by month'),
    note ? h('p', { class: 'muted small' }, note) : null,
    box
  );
}

// One row of taps in a form of taps: a label over its choices [value, words, a second line]. A tap keeps the value
// in draft[key] and draws the form again.
export const pickRow = (label, key, options, draft, paint) =>
  h(
    'div',
    { class: 'pre' },
    h('div', { class: 'label' }, label),
    taps(
      label,
      options.map(([v, l, sub]) => chip(l, sub ?? null, draft[key] === v, () => ((draft[key] = v), paint())))
    )
  );
const addGoal = g =>
  store.change(pp => void (pp.goals ??= []).push({ id: `goal-${Date.now().toString(36)}`, ...g }), 'Goal added');
// The travel agent (math/suggest.js): "Not sure what you want?" opens three stops that fit this plan, each with a
// typical cost and what it would move. Add makes it a goal like any other. Not for me is remembered (p.values.no).
let agentOpen = false;
function agent(p, redraw) {
  const body = h('div', {}, h('p', { class: 'muted small' }, 'One moment.'));
  const act = (label, fn) => btn(label, () => (fn(), redraw()), 'ghost small');
  const no = r => store.change(pp => void ((pp.values ??= {}).no ??= []).push(r.id), `Not for you: ${r.title}`);
  const row = r =>
    h(
      'li',
      { class: 'vs' },
      h('strong', {}, r.title),
      h('small', {}, `About ${money(r.cost)} `, status('guess')),
      movesLine(r.moves),
      h(
        'div',
        { class: 'chips wrap' },
        act('Add', () => addGoal(r.goal)),
        act('Not for me', () => no(r))
      )
    );
  const fill = async () => {
    const s = suggest(p, (await loadSuggest()).rows);
    body.replaceChildren(s.say ? h('p', { class: 'muted' }, s.say) : h('ul', { class: 'list' }, s.list.map(row)));
    if (s.list.length) body.append(math(s.how));
  };
  if (agentOpen) fill();
  return h(
    'details',
    { class: 'fold', open: agentOpen || null, ontoggle: e => (agentOpen = e.target.open) && fill() },
    h('summary', {}, 'Not sure what you want?'),
    body
  );
}
// The taps that add a goal: what, how much, when (and for a goal after work stops, how often). Used on Goals and
// behind the plus on the map. kind: the goal already picked (a link that names one). done(): after it is added.
export function goalForm(p, done, kind = null) {
  const draft = kind ? { kind } : {},
    form = h('div', { class: 'goalform' });
  // The date a draft holds: a span or an age, or with no date the side of work stopping that was tapped.
  const whenOf = () =>
      draft.date === 'open' ? draft.side : draft.date === 'age' ? draft.age && `age:${draft.age}` : draft.date,
    ready = () => !!(draft.kind && draft.cost && whenOf());
  const again = () => form.replaceChildren(...fields()),
    pick = (label, key, options) => pickRow(label, key, options, draft, again);
  const add = btn(
    'Add this goal',
    () => {
      const { kind, cost, repeat } = draft,
        after = goalWhen(p, whenOf())?.side === 'after';
      addGoal({ kind, cost, when: whenOf(), ...(after && repeat > 1 ? { repeat } : {}) });
      done();
    },
    'primary wide'
  );
  // "Another age": typed. The button wakes as the age is typed; the rest of the form follows when the box is left.
  const AGE = { type: 'text', class: 'num', inputmode: 'numeric' },
    typed = e => ((draft.age = parseInt(e.target.value, 10) || null), (add.disabled = !ready())),
    ageBox = () =>
      h(
        'label',
        { class: 'row' },
        h('span', { class: 'label' }, 'At what age'),
        h('input', { ...AGE, value: draft.age ?? '', oninput: typed, onchange: again })
      );
  const fields = () => {
    const after = goalWhen(p, whenOf())?.side === 'after';
    add.disabled = !ready();
    return [
      pick('What is it', 'kind', KINDS),
      pick('About how much', 'cost', COSTS),
      pick('When', 'date', whenChoices(p)),
      draft.date === 'open' ? pick('Before or after work stops', 'side', SIDES) : null,
      draft.date === 'age' ? ageBox() : null,
      after ? pick('How often', 'repeat', REPEATS) : null,
      after ? h('p', { class: 'muted small' }, AFTER) : null,
      add,
    ].filter(Boolean);
  };
  form.append(...fields());
  return form;
}

export function goalsCard(p, go, redraw) {
  const list = goalsInOrder(p),
    dated = list.filter(g => g.side === 'before'),
    months = goalMonths(p),
    st = statesOf(p),
    // A link that names a goal (life?goal=tuition, from a deck card) lands on the open form with that goal picked.
    want = /[?&]goal=(\w+)/.exec(location.hash)?.[1],
    named = GOALS[want] && !list.some(g => g.name === GOALS[want]),
    form = goalForm(p, redraw, named ? want : null),
    // One tap: what the goal does for you. Kept by goal id, shown here and on the map.
    tags = { ...p.life?.tags },
    tagged = () => {
      store.change(pp => void ((pp.life ??= {}).tags = tags), 'What a goal does for you');
      redraw();
    };
  // One goal, closed to a line: its name, price, date and what it moves. A tap opens the rest, built the first time.
  const goalRow = g => {
    const moves = goalMoves(p, g.id),
      rest = () => [
        h(
          'p',
          { class: 'small' },
          g.side === 'after'
            ? `After work stops${g.years > 1 ? `, each year for ${g.years} years` : ''}: ${paidFrom(p)}`
            : [
                g.at != null && g.monthly ? `${g.putSay}, in its own savings account.` : '',
                g.at == null ? `Wanted by ${g.want}.` : '',
                g.say,
              ].join(' '),
          firmSay(p, g.id) && ` \u00b7 ${firmSay(p, g.id)}`
        ),
        riseBlock(g.id, g.name, g.rise, redraw), // what it costs at its date, and the pace to tap
        st(`goal:${g.id}`),
        movesLine(moves),
        ways(p, { id: g.id, name: cap(g.name) }, redraw),
        prices(p, g, go, redraw),
        pickRow('What does it do for you?', g.id, TAGS, tags, tagged),
        g.id === 'goal'
          ? btn('Change', () => go('q/goal_kind?from=plan'), 'ghost small')
          : btn('Remove', () => remove(g.id), 'ghost small'),
      ],
      fill = () => row.children.length > 1 || row.append(...rest().flat().filter(Boolean)),
      row = h(
        'details',
        {
          class: 'fold goalrow',
          open: shown.has(g.id) || null,
          ontoggle: e => (keepOpen(shown, g.id, e.target.open), e.target.open && fill()),
        },
        h(
          'summary',
          {},
          h(
            'span',
            {},
            h('strong', {}, `${cap(g.name)}: ${money(g.price)}${g.at === null ? '' : ` by ${g.by}`}`),
            g.priceSay ? h('small', { class: 'muted' }, g.priceSay) : null,
            moves?.short ? h('small', { class: 'muted' }, cap(moves.short)) : null
          )
        )
      );
    if (shown.has(g.id)) fill();
    return h('li', {}, row);
  };
  if (!named) form.classList.add('hide');
  else setTimeout(() => form.scrollIntoView({ block: 'center' }), 0);
  const remove = id => {
    store.change(pp => void (pp.goals = (pp.goals ?? []).filter(g => g.id !== id)), 'Goal removed');
    redraw();
  };
  return h(
    'section',
    { class: 'card' },
    h('h2', {}, list.length ? 'Your goals' : 'Something big coming up?'),
    orderSay(p, dated) && h('p', { class: 'muted small' }, orderSay(p, dated)),
    rankGoals(p, redraw),
    list.length
      ? h(
          'ul',
          { class: 'list' },
          list.map(g => goalRow(g))
        )
      : null,
    dated.length > 1 && dated.every(g => g.at != null) && months.together
      ? h(
          'p',
          { class: 'muted small' },
          `Together: ${months.together}. `,
          dated.every(g => g.fits)
            ? 'Every date fits.'
            : 'A goal that takes more than what is free gets a later date. Rank your goals, above, says which goes first.'
        )
      : null,
    monthsFold(months),
    btn('Add a goal', () => form.classList.toggle('hide'), 'ghost small'),
    form,
    agent(p, redraw)
  );
}
