// SPDX-License-Identifier: AGPL-3.0-only
// A plan with other people in it. Four things, all pure (the database calls are in auth.js):
//  1. A file the coach started for you: it fills your blanks, and each filled answer asks "Is this right?".
//  2. What the coach sees of someone who has not turned coach on (the people on a plan are in math/core/income.js).
//  3. The read-only copy a share link shows: only what the person switched on is in it.
//     And a card for one milestone, with no amount and no name on it.
//  4. The changes the admin made to the questions, laid over the questions the app ships with.
import { pathView, fourNumbers } from '../today/today.js?v=3f1b98be';
import { thingsToDo } from '../today/todo.js?v=3f1b98be';
import { milestones } from '../plan/life.js?v=3f1b98be';
import { realDebts } from '../core/picture.js?v=3f1b98be';
import { retiredDraw } from '../core/flow.js?v=3f1b98be';
import { money } from '../core/fmt.js?v=3f1b98be';
/** @typedef {import('../../types.js').Plan} Plan */

const LISTS = ['debts', 'accounts', 'sources', 'goals'];

// 1. What someone else entered fills only the blanks: the person's own answers win. Each filled answer is a guess
//    until they tap Yes (confirm). who: 'ask' here; the coach's side reads the same marks to see what is confirmed.
/** @param {Plan} mine @param {Partial<Plan>} start what the coach entered @returns {Plan} */
export function fillBlanks(mine, start, now = new Date()) {
  const p = structuredClone(mine),
    filled = { ...p.filled };
  for (const [k, v] of Object.entries(start?.a ?? {}))
    if (p.a[k] == null && v != null) {
      p.a[k] = v;
      p.st[k] = 'guess';
      filled[k] = 'ask';
    }
  for (const list of LISTS)
    for (const x of start?.[list] ?? [])
      if (!(p[list] ??= []).some(y => y.id === x.id)) {
        p[list].push(structuredClone(x));
        filled[`${list}:${x.id}`] = 'ask';
      }
  if (Object.keys(filled).length) p.filled = filled;
  if (!p.started && Object.keys(p.a).length) p.started = start?.started ?? now.toISOString();
  return p;
}
// What still waits for a Yes, and how much has one: for the person's Profile and for the coach.
export const toConfirm = p => Object.keys(p.filled ?? {}).filter(k => p.filled[k] === 'ask');
export function filledLine(p) {
  const all = Object.keys(p.filled ?? {}).length,
    open = toConfirm(p).length;
  return all ? `${all - open} of ${all} answers filled in for them are confirmed.` : null;
}

// What the coach sees of someone who has not turned coach on: that they signed up, how far they got, where they
// stopped. row: one row of plan_progress() (the database gives no amounts). names: question id to its short label.
export function progressLine(row, names = {}, total = 0) {
  const day = d => (d ? new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : null),
    far = total ? `${Math.min(row.answered, total)} of ${total} answered` : `${row.answered} answered`;
  return [
    `Signed up ${day(row.signed_up)}`,
    row.revealed ? 'Saw the plan' : far,
    row.stopped_at && !row.revealed ? `Stopped at: ${names[row.stopped_at] ?? row.stopped_at}` : null,
    row.shared ? null : 'Coach is off: no numbers',
  ]
    .filter(Boolean)
    .join(' · ');
}

// 3. The copy a share link shows (ticket 27). Always: the road, the dates and the things to do. Off unless switched
//    on: exact dollar amounts, account names, who the person owes.
export const SHOWS = [
  ['amounts', 'Exact dollar amounts'],
  ['accounts', 'Account names'],
  ['owed', 'Who you owe'],
];
/** @param {Plan} p @param {Record<string, boolean>} show */
export function shareView(p, show = {}, now = new Date()) {
  const named = x => [x.name, x.inst].filter(t => typeof t === 'string' && t.trim().length > 1),
    hide = [
      ...(show.owed ? [] : (p.debts ?? []).flatMap(named).map(t => [t, 'a debt'])),
      ...(show.accounts ? [] : (p.accounts ?? []).flatMap(named).map(t => [t, 'an account'])),
    ].sort((a, b) => b[0].length - a[0].length);
  // Every text goes through here: names that are off become "a debt" or "an account", amounts become "an amount".
  const t = s => {
    let out = String(s ?? '');
    for (const [name, word] of hide) out = out.split(name).join(word);
    return show.amounts ? out : out.replace(/-?\$\s?[\d,]+(\.\d+)?/g, 'an amount');
  };
  const line = x => ({ name: t(x.name || x.inst || x.kind), bal: show.amounts && x.bal != null ? money(x.bal) : null });
  return {
    at: now.toISOString(),
    road: pathView(p, now).map((/** @type {any} */ s) => ({
      name: t(s.name),
      act: t(s.act),
      state: s.state,
      whenText: s.whenText ?? null,
    })),
    dates: milestones(p, now).map(m => ({ label: t(m.label), can: m.canText, want: m.wantText })),
    todo: thingsToDo(p, now).map(m => ({ title: t(m.title), when: m.when, size: m.sizeName })),
    numbers: show.amounts ? fourNumbers(p, now).map(n => ({ label: n.label, value: n.value })) : null,
    have: show.accounts ? (p.accounts ?? []).map(line) : null,
    owe: show.owed ? realDebts(p).map(line) : null,
  };
}

// The milestone cards: one for each step of the road that is reached, and one for the step the person is on. The words are
// fixed here, so no balance, name, age or date can be on a card. The newest step comes first.
const CARD = {
  cover: 'My money in covers my money out', // living on savings after work has its own words (below)
  littlee: 'I have a starter emergency fund',
  match: 'I get the full match at work',
  heavy: 'I have no high-interest debt',
  bige: 'My full emergency fund is in place',
  invest: 'I am saving enough to retire on time',
  quiet: 'From here, any job will do for me',
  coast: 'I could stop saving and still retire on time',
  fi: 'Work is optional for me',
};
const LIVES = 'What I take from my savings is small enough to last';
/** @param {Plan} p */
export function shareCards(p, now = new Date()) {
  const road = /** @type {any[]} */ (pathView(p, now)),
    here = road.find(s => s.state === 'now'),
    // Retired with more going out than coming in: what is true is that savings cover the rest, not that the month does.
    lives = (retiredDraw(p)?.gap ?? 0) > 0,
    now1 = { cover: 'Bringing in more than I spend', match: 'The full match at work' };
  return [
    ...road
      .filter(s => s.state === 'done' && CARD[s.id])
      .reverse()
      .map(s => ({ id: s.id, top: 'Reached', words: lives && s.id === 'cover' ? LIVES : CARD[s.id] })),
    ...(here
      ? [
          {
            id: 'now',
            top: 'Working on it',
            words: now1[here.id] ?? here.sub ?? here.name.replace(/ \(.*\)/, ''),
          },
        ]
      : []),
  ];
}

// 4. The questions with the admin's changes laid over them, oldest first; a change that was undone is left out.
//    A change may set the wording, the help text, the short label, a typical value and when the question shows, and
//    may move the question ("after": the id it now follows, or "" for first in its round). A change to an id the app
//    does not ship with adds a question: it is asked and saved at once, and marked "added" until the math uses it.
const FIELDS = ['ask', 'i', 'short', 'typical', 'if'],
  KINDS = { amount: 'amount', percent: 'rate', count: 'amount', date: 'pick', pick: 'pick', multi: 'multi' };
export const NEW_KINDS = [
  ['amount', 'Dollar amount'],
  ['percent', 'Percentage'],
  ['count', 'How many'],
  ['date', 'A date'],
  ['pick', 'Pick one'],
  ['multi', 'Pick many'],
];
export function applyEdits(data, edits = []) {
  const out = structuredClone(data),
    qs = out.questions;
  for (const e of [...edits].sort((a, b) => a.id - b.id)) {
    if (e.undone_at || !e.change) continue;
    let q = qs.find(x => x.id === e.question);
    if (!q) {
      const c = e.change;
      if (!KINDS[c.kind] || !out.rounds.some(r => r.id === c.round) || !c.ask) continue;
      q = { id: e.question, short: c.short ?? c.ask.slice(0, 24), round: c.round, type: KINDS[c.kind], added: true };
      if (c.kind === 'count') q.unit = 'count';
      if (c.options) q.options = c.options;
      if (c.level > 1) q.level = c.level;
      qs.push(q);
    }
    for (const f of FIELDS) if (f in e.change) e.change[f] == null ? delete q[f] : (q[f] = e.change[f]);
    if (typeof e.change.after === 'string') {
      qs.splice(qs.indexOf(q), 1);
      // Behind a question of another part, it moves to that part: the parts are asked in order (flow.js).
      const lead = e.change.after && qs.find(x => x.id === e.change.after);
      if (lead && (lead.level ?? 1) === (q.level ?? 1)) q.round = lead.round;
      const at = e.change.after
        ? qs.findIndex(x => x.id === e.change.after) + 1
        : qs.findIndex(x => x.round === q.round);
      qs.splice(at < 0 ? qs.length : at, 0, q);
    }
  }
  return out;
}
// The questions the editor added that no math reads yet.
export const notUsedYet = data => data.questions.filter(q => q.added).map(q => q.id);
// One change in words, for the history list.
export function editLine(e, data) {
  const q = data.questions.find(x => x.id === e.question),
    what = Object.keys(e.change ?? {})
      .map(
        k =>
          ({ ask: 'wording', i: 'help text', short: 'short label', typical: 'typical value', if: 'when it shows' })[k]
      )
      .filter(Boolean);
  const did = e.change?.kind
    ? 'added'
    : 'after' in (e.change ?? {}) && !what.length
      ? 'moved'
      : `${what.join(', ')} changed`;
  return `${q?.short ?? e.question}: ${did}${e.undone_at ? ' (undone)' : ''}`;
}
