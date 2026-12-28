// SPDX-License-Identifier: AGPL-3.0-only
// How far you have come: one row for each month the plan knows something about, oldest first.
//   Net worth, what is owed, cash and invested come from the snapshot each monthly check-in keeps (plan.history).
//   Money in and money out come from bank and card files when a month has them (plan.months), and otherwise from
//   what the plan said that month (the snapshot keeps both). "from" says which: 'file' or 'plan'.
// A row: { ym, nw, owe, cash, inv, in, out, kept, from, part, moved }. moved: net worth against the row before it.
// grew: the change from the first month with a net worth to the last. Null until there are two.
/** @typedef {import('../../types.js').Plan} Plan */

const sum = o => Object.values(o ?? {}).reduce((n, v) => n + (v || 0), 0);
// A file that covers less than most of a month would make the month look small: it is marked, not hidden.
const MOST_OF_A_MONTH = 25;

/** @param {Plan} p */
export function progress(p) {
  /** @type {Record<string, any>} */
  const by = {};
  // The last snapshot of a month is the month's.
  for (const s of /** @type {any[]} */ (p.history ?? []))
    by[s.at.slice(0, 7)] = {
      nw: s.nw,
      owe: s.owe,
      cash: s.cash,
      inv: s.inv,
      planIn: s.in ?? null,
      planOut: s.out ?? null,
    };
  for (const [ym, m] of Object.entries(p.months ?? {}))
    by[ym] = {
      ...by[ym],
      // A card file has spending and no pay: money in stays what the plan says.
      fileIn: m.pay > 0 ? m.pay : null,
      fileOut: sum(m.g),
      part: m.days != null && m.days < MOST_OF_A_MONTH,
    };
  let before = null;
  const rows = Object.keys(by)
    .sort()
    .map(ym => {
      const r = by[ym],
        file = r.fileOut != null,
        inn = r.fileIn ?? r.planIn ?? null,
        out = file ? r.fileOut : (r.planOut ?? null),
        moved = r.nw != null && before != null ? r.nw - before : null;
      if (r.nw != null) before = r.nw;
      return {
        ym,
        nw: r.nw ?? null,
        owe: r.owe ?? null,
        cash: r.cash ?? null,
        inv: r.inv ?? null,
        in: inn,
        out,
        kept: inn != null && out != null ? inn - out : null,
        from: file ? 'file' : r.planOut != null || r.planIn != null ? 'plan' : null,
        part: !!r.part,
        moved,
      };
    });
  const known = rows.filter(r => r.nw != null),
    first = known[0],
    last = known[known.length - 1];
  const grew =
    known.length > 1
      ? {
          since: first.ym,
          to: last.ym,
          months: known.length,
          nw: last.nw - first.nw,
          owe: last.owe - first.owe,
          saved: last.cash + last.inv - (first.cash + first.inv),
        }
      : null;
  // How many check-ins in a row, up to the latest, net worth went up.
  let streak = 0;
  for (let i = known.length - 1; i > 0 && known[i].moved > 0; i--) streak++;
  const best = known.filter(r => r.moved > 0).sort((a, b) => b.moved - a.moved)[0] ?? null;
  return { rows, grew, streak, best: best ? { ym: best.ym, moved: best.moved } : null, start: first ?? null };
}
