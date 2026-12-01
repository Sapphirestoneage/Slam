// SPDX-License-Identifier: AGPL-3.0-only
// The plan: where you stand, your next 3 moves with dates, and the path. Views never calculate: every number here
// comes from math/.
import { h, btn, tile, status, bar, mount, math } from '../ui.js';
import * as store from '../store.js';
import { steps, answered, debtName } from '../flow.js';
import { leftOver, netWorth, cushion, realDebts, rateOf, minimumOf, isHeavy } from '../math/picture.js';
import { retirement } from '../math/retire.js';
import { path, currentStep } from '../math/path.js';
import { nextMoves, debtPlan, numberFor } from '../math/moves.js';
import { money, num, pct, dayMonth, monthYear, addMonths } from '../math/fmt.js';

export function sureness(p, data) {
  const list = steps(p, data).filter(s => ['amount', 'rate'].includes(s.q.type));
  const st = list.map(s => store.statusOf(s.key));
  const guesses = list.filter((s, i) => st[i] === 'guess');
  const word = guesses.length ? 'Rough' : st.every(x => x === 'exact' || x === 'skip') ? 'Exact' : 'Close';
  return { word, guesses };
}

export function plan(root, data, go, menu) {
  const p = store.get(), now = new Date();
  const missing = steps(p, data).filter(s => !answered(s, p));
  if (missing.length) return go(`q/${missing[0].key}`);
  const left = leftOver(p), nw = netWorth(p), cu = cushion(p), ret = retirement(p);
  const steps8 = path(p), cur = currentStep(steps8), moves = nextMoves(p, now), sure = sureness(p, data);
  const at = steps8.indexOf(cur) + 1;

  mount(root,
    bar('Your plan', null, btn('Menu', menu, 'ghost')),
    h('main', { class: 'plan' },
      h('section', { class: 'hero' },
        h('div', { class: 'label' }, `Am I okay? · ${sure.word} plan`),
        h('h1', {}, cur ? `You're on step ${at} of ${steps8.length}: ${cur.act.toLowerCase()}.` : 'Every step is done. Work is a choice.'),
        cur ? h('p', { class: 'muted' }, cur.get) : null),
      h('section', {}, h('h2', {}, 'Your next 3 moves'), h('ol', { class: 'moves' }, moves.map((m, i) => moveCard(m, i)))),
      h('section', { class: 'tiles' },
        tile('Left over each month', money(left.v), left.v > 0 ? 'Free to put to work' : 'Needs attention', left.how, left.v > 0 ? 'good' : 'warn'),
        tile('Cushion', `${num(cu.v)} mo`, 'If income stopped today', cu.how),
        tile('Net worth', money(nw.v), nw.v < 0 ? 'A milestone ahead, not a verdict' : 'What you own minus what you owe', nw.how),
        tile('Work optional', ret.fiAge ? `Age ${Math.round(ret.fiAge)}` : 'Not yet in view', ret.fi ? `Goal: ${money(ret.fi)} invested` : '', ret.how, ret.onTrack ? 'good' : '')),
      debtCard(p, left.v),
      h('section', { class: 'card' }, h('h2', {}, 'The path'),
        h('ol', { class: 'path' }, steps8.map(s => h('li', { class: s.state }, h('span', { class: 'dot' }), h('div', {}, h('strong', {}, s.act), h('small', {}, `${s.name}${s.state === 'skip' ? ' · doesn’t apply' : s.state === 'unknown' ? ' · needs a number' : ''}`)))))),
      sharpen(sure, go),
      answers(p, data, go),
      h('p', { class: 'muted small' }, 'Numbers are in today’s dollars. Returns assume 7% a year after inflation and the 4% rule. Not investment advice.')));

  function moveCard(m, i) {
    const mark = how => { store.change(pp => { pp.done[m.id] = how; pp.log.push({ at: new Date().toISOString(), move: m.id, how }); });
      const k = how === 'done' && numberFor(store.get(), m.id);
      go(k ? `q/${k}?from=plan` : 'plan');
    };
    return h('li', { class: `move${i === 0 ? ' pulse' : ''}` },
      h('div', { class: 'mhead' }, h('strong', {}, m.title), h('span', { class: 'pill date' }, m.date ? `by ${dayMonth(m.date)}` : 'after move 1')),
      h('p', {}, m.why),
      m.id === 'payday' ? null : h('div', { class: 'row' }, btn('I did this', () => mark('done'), 'primary small'), btn('Doesn’t apply to me', () => mark('na'), 'ghost small')));
  }
}

const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

function debtCard(p, left) {
  const ds = realDebts(p);
  if (!ds.length) return null;
  const plan = debtPlan(p);
  const when = id => plan.debts.find(d => d.id === id)?.doneAt;
  const order = [...ds].sort((a, b) => rateOf(b) - rateOf(a));
  return h('section', { class: 'card' }, h('h2', {}, 'Your debts, in payoff order'),
    h('ul', { class: 'list' }, order.map(d => h('li', {},
      h('div', {}, h('strong', {}, cap(debtName(p, d))), h('small', {}, `${pct(rateOf(d), 1)} · ${money(minimumOf(d))} a month${isHeavy(d) ? ' · heavy' : ''}`)),
      h('div', { class: 'r' }, h('strong', {}, money(d.bal)), h('small', {}, when(d.id) ? `gone ${monthYear(addMonths(new Date(), when(d.id)))}` : 'needs a bigger payment'))))),
    math(`Highest rate first. Each debt gets its minimum; once little e is full, ${money(Math.max(0, left ?? 0))} a month extra goes to the heavy debts in order, and each payment that frees up rolls to the next. Total interest: ${money(plan.interest)}.`));
}

function sharpen(sure, go) {
  if (!sure.guesses.length) return null;
  return h('details', { class: 'card' }, h('summary', {}, `Make it sharper: ${sure.guesses.length} numbers are guesses`),
    h('ul', { class: 'list' }, sure.guesses.map(s => h('li', {}, h('span', {}, s.ask), btn('Sharpen', () => go(`q/${s.key}?from=plan`), 'ghost small')))));
}

function answers(p, data, go) {
  const show = s => {
    const v = store.valueOf(s.key);
    if (s.q.type === 'rate') return v == null ? '-' : pct(v, 2);
    if (s.q.type === 'amount') return v == null ? 'Estimated' : s.q.unit === 'years' ? String(v) : money(v);
    const labels = Object.fromEntries((s.q.options || []).map(([k, l]) => [k, l]));
    return Array.isArray(v) ? v.map(x => labels[x]).join(', ') : labels[v] ?? '-';
  };
  return h('details', { class: 'card' }, h('summary', {}, 'Change my answers'),
    data.rounds.map(r => h('div', {}, h('div', { class: 'label' }, r.title),
      h('ul', { class: 'list' }, steps(p, data).filter(s => s.round === r.id).map(s =>
        h('li', {}, h('span', {}, s.ask), h('span', { class: 'r' }, show(s), ' ', status(store.statusOf(s.key)), ' ', btn('Change', () => go(`q/${s.key}?from=plan`), 'ghost small'))))))));
}
