// SPDX-License-Identifier: AGPL-3.0-only
// The two pure parts of Start here (js/site/era.js), apart so a test can ask them: the words of a range answer, and
// what a tap does on a question with many answers. No DOM, no storage.

// The words of a range answer, in whole dollars, so two answers never share an edge: "$2,000 to $2,999".
export function rangeLabel(q, i, r, zero, money) {
  if (r.zero) return zero || 'Nothing';
  if (q === 'age') return i === 0 ? `Under ${r.hi + 1}` : `${r.lo} to ${r.hi}`;
  if (r.open) return `${money(r.lo)} or more`;
  if (q === 'spend' && i === 0) return `Under ${money(r.hi)}`;
  return `${money(r.lo === 0 ? 1 : r.lo)} to ${money(r.hi - 1)}`;
}
// One tap on a question with many answers. "None of these" clears the others; any other answer clears it.
// state: { picked: [ids], none: true or false }. Returns the next state.
export function tapMany(state, id) {
  if (id === null) return { picked: [], none: true };
  const picked = state.picked.includes(id) ? state.picked.filter(x => x !== id) : [...state.picked, id];
  return { picked, none: false };
}
