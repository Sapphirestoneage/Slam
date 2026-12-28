// SPDX-License-Identifier: AGPL-3.0-only
// The end of each of the three passes (data.passes): what it gave the person. Pass 1: everything there is, on one
// page, with anything that cannot wait. Pass 2: a guess at what is left each month, then the number. Pass 3: the first
// things to do, what was parked, and how many papers are the homework. Pure.
import { ACCOUNT_KINDS, DEBT_KINDS, GONE } from '../core/rules.js?v=fdb502f6';
import { steps, answered, skipped, shortOf } from '../../flow.js?v=fdb502f6';
import { checkMoves } from './checks.js?v=fdb502f6';
import { candidates } from './moves.js?v=fdb502f6';
import { gather } from '../docs/gather.js?v=fdb502f6';
import { gap } from './five.js?v=fdb502f6';
import { money } from '../core/fmt.js?v=fdb502f6';
/** @typedef {import('../../types.js').Plan} Plan */

const live = xs => (xs ?? []).filter(x => !x.rough && !GONE.includes(x.status));
// "2 credit cards, 1 car loan": how many of each kind on a list.
const kindsOf = (xs, kinds) => {
  const n = {};
  for (const x of live(xs)) n[x.kind] = (n[x.kind] ?? 0) + 1;
  return Object.entries(n).map(([k, c]) => (c > 1 ? `${c} x ` : '') + (kinds[k] ?? kinds.other ?? { name: k }).name);
};

// Pass 1 on one page: [what, what they said], and what cannot wait for the next pass.
/** @param {Plan} p */
export function passMap(p, data, now = new Date()) {
  const said = id => {
    const q = data.questions.find(x => x.id === id);
    return []
      .concat(p.a?.[id] ?? [])
      .map(v => q?.options?.find(o => o[0] === v)?.[1])
      .filter(Boolean)
      .join(', ');
  };
  const list = (key, xs, kinds, none) => kindsOf(xs, kinds).join(', ') || (p.a?.[`${key}_done`] ? none : '');
  const rows = [
    ['Came for', said('why')],
    ['Work', said('work')],
    ['This plan is for', said('couple')],
    ['Has', list('accounts', p.accounts, ACCOUNT_KINDS, 'No accounts yet')],
    ['Owes', list('debts', p.debts, DEBT_KINDS, 'Nothing')],
    ['Health insurance', said('health')],
  ].map(([label, v]) => ({ label, value: v || 'Parked' }));
  const first = [...checkMoves(p, now), ...candidates(p, now).filter(m => m.id === 'health')];
  if (live(p.debts).some(d => d.kind === 'payday'))
    first.push({
      id: 'payday',
      title: 'Talk about the payday loan',
      why: 'It costs the most of any debt, by the week.',
    });
  return { rows, first: first.filter((m, i) => first.findIndex(x => x.id === m.id) === i) };
}

// Pass 2: the guess comes first, in bands wide enough to hit. null while there is no number of their own to show.
export const GUESSES = [
  { id: 'short', label: 'It comes up short', hit: v => v < 0 },
  { id: 'even', label: 'Under $250', hit: v => v >= 0 && v < 250 },
  { id: 'some', label: '$250 to $1,000', hit: v => v >= 250 && v <= 1000 },
  { id: 'lots', label: 'Over $1,000', hit: v => v > 1000 },
];
/** @param {Plan} p */
export function guessOf(p) {
  const g = gap(p);
  if (g.v == null || g.state === 'typical') return null;
  const amount = g.v < 0 ? `${money(-g.v)} short` : `${money(g.v)} left`,
    said = GUESSES.find(x => x.id === p.guessed);
  return {
    amount,
    line: !said
      ? null
      : said.hit(g.v)
        ? 'You called it.'
        : `Your guess: ${said.label.toLowerCase()}. Now you have the number.`,
    rough: g.state === 'rough' ? 'Rough, before debt payments.' : '',
  };
}

// Pass 3: what was parked, by name, and how many papers are still to bring.
/** @param {Plan} p */
export function homework(p, data) {
  return {
    parked: skipped(p, data).map(s => shortOf(s.q, p)),
    papers: gather(p).items.filter(x => !x.done && !x.na).length,
  };
}

// Where the three passes stand: each with how many are answered, and the question to go on with.
/** @param {Plan} p */
export function passState(p, data) {
  const list = steps({ ...p, way: 'three' }, data);
  const passes = data.passes.map(x => {
    const mine = list.filter(s => s.round === x.id),
      open = mine.filter(s => !answered(s, p));
    return { id: x.id, title: x.title, of: mine.length, got: mine.length - open.length, next: open[0]?.key ?? null };
  });
  return { passes, next: passes.find(x => x.next) ?? null };
}
