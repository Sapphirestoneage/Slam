// SPDX-License-Identifier: AGPL-3.0-only
// Bring your documents: what the page lists (the writing is docfields.js).
//   checklist  every field of every card: what is in, and what is still needed
//   valuesOf   the values one card has in the plan, for its list
//   show       a value in words
// Pure.
import { FIELDS, DOCS, GROUPS, base, fieldOf } from './doclist.js?v=b047a86d';
import { held, homeOf, live, guess } from './docfields.js?v=b047a86d';
import { cents, pct } from '../core/fmt.js?v=b047a86d';

/** @typedef {import('../../types.js').Plan} Plan */

// Does the plan already hold this field, from the questions or the lists?
function inPlan(p, f) {
  const home = [].concat(f.home ?? [])[0];
  if (!home) return false;
  const [part, group, field] = home.split('.');
  if (part !== 'debts' && part !== 'accounts')
    return (
      held(
        p,
        homeOf(home, null, () => null, null)
      ).v != null
    );
  const real = x => typeof x[field] === 'number' && !(field === 'bal' && x.rough) && !guess(x.st?.[field] ?? 'close');
  return live(p[part]).some(x => GROUPS[group].includes(x.kind) && real(x));
}
// A field of a list is not needed when the person finished that list and has no such line (no card, no loan).
function notMine(p, f) {
  const [part, group] = String([].concat(f.home ?? [])[0] ?? '').split('.');
  if (part !== 'debts' && part !== 'accounts') return false;
  return p.a?.[`${part}_done`] === true && !live(p[part]).some(x => GROUPS[group].includes(x.kind));
}

// One list over every field of every card. got: [{ k, label, from }] (from: the kind of document, or 'answers'
// when the plan already held it). need: [{ k, label, doc }] (doc: the card that gives it).
/** @param {Plan} p */
export function checklist(p) {
  const got = [],
    need = [],
    seen = new Set(),
    values = Object.entries(p.docs?.values ?? {});
  for (const d of DOCS)
    for (const f of d.fields) {
      if (f.quiet || seen.has(f.k)) continue;
      seen.add(f.k);
      const mine = values.find(([k]) => base(k) === f.k);
      if (mine) got.push({ k: f.k, label: f.label, from: mine[1].from });
      else if (inPlan(p, f)) got.push({ k: f.k, label: f.label, from: 'answers' });
      else if (!f.opt && !notMine(p, f)) need.push({ k: f.k, label: f.label, doc: d.id });
    }
  return { got, need };
}

// A value in words: dollars and cents, a percent, or the name of a pick.
export function show(kind, key, v) {
  const f =
    fieldOf(kind, key) ??
    Object.values(FIELDS)
      .flat()
      .find(x => x.k === base(key));
  if (v == null) return '';
  if (f?.kind === 'money') return cents(v);
  if (f?.kind === 'percent') return pct(v, 2).replace(/\.?0+%$/, '%');
  if (f?.kind === 'pick') return f.picks.find(o => o[0] === v)?.[1] ?? String(v);
  return String(v);
}

// The values a card has in the plan, for its list: [{ k, label, kind (of field), from, v, sure, kept, quiet }].
/** @param {Plan} p */
export function valuesOf(p, card) {
  return Object.entries(p.docs?.values ?? {})
    .map(([k, x]) => ({ k, x, f: card.fields.find(y => y.k === base(k)) }))
    .filter(y => y.f && (card.kinds.includes(y.x.from) || y.x.from === 'you'))
    .map(({ k, x, f }) => ({
      k,
      label: f.label,
      kind: f.kind,
      picks: f.picks ?? null,
      from: x.from,
      v: x.v,
      sure: !!x.sure,
      kept: !f.home && !f.quiet,
      quiet: !!f.quiet,
    }));
}
