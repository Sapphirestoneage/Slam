// SPDX-License-Identifier: AGPL-3.0-only
// Stacking (NEXTQ-1, step 5): several tools' answers set on one timeline. A piece is one tool's answer as a list of
// effects (js/math/effects.js). The stack runs every piece month by month on the person's own numbers and gives one
// monthly cash flow, the net worth after 5, 10 and 20 years, and the month investments cover spending (the FI date).
// The rules of the run, all of them:
//   1. Pieces go in the order listed. A piece that needs cash on its first day (a down payment) waits until the cash
//      is there, and a piece that sets cash aside (an emergency fund) waits its turn after it, so the order decides
//      who gets today's cash first. A piece that uses no cash starts today.
//   2. Money left at the end of a month fills cash first, up to little e, then up to what the pieces ask to keep set
//      aside (an emergency fund), then up to what the next waiting piece needs. The rest is invested.
//   3. A month that comes up short is paid from cash. Investments are never sold.
//   4. Investments grow at the plan's return. Prices rise with inflation, and so do pay, spending and little e.
//      A piece that waits costs more dollars by then, the same in today's money. Every result is in today's dollars.
//   5. A debt inside a piece stands in for the same amount of debt on file, so it is not counted twice. Other debt on
//      file stays as it is (its payments are already in the spending).
// Pure: no DOM, no storage.
import { effectsOf, effectAt, upFrontOf, setAsideOf } from './effects.js';
import { ripplePace } from './ripple.js';
import { RULES } from '../registry/assumptions.js';

export const STACK_SLOTS = [['main', 'Main'], ['sim1', 'Sim 1'], ['sim2', 'Sim 2'], ['sim3', 'Sim 3']];
export const STACK_YEARS = [5, 10, 20];
const fin = v => typeof v === 'number' && Number.isFinite(v), n0 = v => (fin(v) ? v : 0);

// pieces: [{ tool, name, effects }]. base: { takeHome, spending, cash, invested, debt }, null where nothing is on file.
// Returns { pieces: [{ tool, name, start, end, upFront, setAside, monthly, short }], cash, invested, netWorth (a list a
// month, today's dollars), flowNow, at: { 5, 10, 20 }, fiMonth, low: { month, cash } or null, span (the months the
// timeline shows) with its three marks in years, floor (little e), missing }.
export function stackRun(pieces = [], base = {}, ref, { months = RULES.maxMonths } = {}) {
  const { r, inflation, wr } = ripplePace(ref), rm = ((1 + r) * (1 + inflation)) ** (1 / 12) - 1, im = (1 + inflation) ** (1 / 12) - 1;
  const P = pieces.map(p => { const effects = effectsOf(p.effects), upFront = upFrontOf(effects); return { tool: p.tool ?? null, name: p.name ?? '', effects, upFront, setAside: setAsideOf(effects), start: upFront > 0 || setAsideOf(effects) > 0 ? null : 0, scale: 1, short: false }; });
  const queue = P.filter(p => p.start == null), on = () => P.filter(p => p.start != null);
  const sumAt = (m, pick, real = false) => on().reduce((t, p) => t + p.effects.filter(pick).reduce((s, e) => s + effectAt(e, m - p.start), 0) * (real ? p.scale / (1 + im) ** m : p.scale), 0);
  const isCash = e => e.kind === 'monthly' || e.kind === 'oneTime';
  const fileDebt = Math.max(0, n0(base.debt) - P.reduce((t, p) => t + p.effects.filter(e => e.kind === 'debt').reduce((s, e) => s + e.amount, 0), 0));
  let cash = n0(base.cash), inv = n0(base.invested), fiMonth = null, low = null;
  const out = { cash: [], invested: [], netWorth: [] };
  for (let m = 0; m < months; m++) {
    const defl = (1 + im) ** m, spare = (n0(base.takeHome) - n0(base.spending)) * defl, floor = RULES.littleE * defl;
    const held = () => Math.max(floor, on().reduce((t, p) => t + p.setAside, 0) * defl);
    while (queue.length) { // rule 1: the next waiting piece starts when its cash is there, or when waiting cannot help
      const p = queue[0], enough = cash - p.upFront * defl >= held() - 0.005, canWait = m < RULES.stackMaxWaitMonths && spare + sumAt(m, isCash) > 0;
      if (!enough && canWait) break;
      p.start = m; p.scale = defl; p.short = !enough; queue.shift();
    }
    const flow = spare + sumAt(m, isCash);
    cash += flow;
    const target = queue.length ? (held() + queue[0].upFront * defl) * (1 + im) : held(), put = Math.min(Math.max(flow, 0), Math.max(0, cash - target)); // rule 2
    cash -= put; inv = inv * (1 + rm) + put;
    const worth = (cash + inv + sumAt(m, e => e.kind === 'asset' && e.as !== 'cash') - sumAt(m, e => e.kind === 'debt')) / defl - fileDebt;
    out.cash.push(cash / defl); out.invested.push(inv / defl); out.netWorth.push(worth);
    const need = n0(base.spending) - sumAt(m, e => e.kind === 'monthly' && e.as !== 'income', true);
    if (fiMonth == null && base.spending > 0 && inv / defl >= need * 12 / wr) fiMonth = m;
    if (!low && fin(base.cash) && cash < floor - 0.5 && cash < base.cash - 0.5) low = { month: m, cash: cash / defl };
  }
  const endOf = p => { const ends = p.effects.filter(e => e.kind !== 'oneTime').map(e => e.end); return !ends.length ? p.start : ends.includes(null) ? null : p.start + Math.max(...ends); };
  const rows = P.map(p => ({ tool: p.tool, name: p.name, start: p.start, end: p.start == null ? null : endOf(p), upFront: p.upFront, setAside: p.setAside, monthly: p.effects.filter(e => e.kind === 'monthly' && e.start === 0).reduce((t, e) => t + e.amount, 0), short: p.short, waiting: p.start == null }));
  const ends = rows.map(p => p.end ?? 0), span = Math.min(months, Math.max(120, ...rows.map(p => (p.start ?? 0) + 12), ...ends));
  return { pieces: rows, ...out, flowNow: n0(base.takeHome) - n0(base.spending) + rows.reduce((t, p) => t + p.monthly, 0),
    at: Object.fromEntries(STACK_YEARS.map(y => [y, out.netWorth[y * 12] ?? null])), fiMonth, low, span,
    missing: ['takeHome', 'spending', 'cash', 'invested'].filter(k => !fin(base[k])), floor: RULES.littleE, marks: [0, Math.round(span / 24), Math.round(span / 12)] };
}

// The stack next to the same person with nothing stacked: { with, without, change } of flowNow, at and fiMonth.
export function stackTotals(pieces, base, ref) {
  const pick = R => ({ flowNow: R.flowNow, at: R.at, fiMonth: R.fiMonth });
  const run = stackRun(pieces, base, ref), a = pick(run), b = pick(stackRun([], base, ref)), less = (x, y) => (x == null || y == null ? null : x - y);
  return { run, with: a, without: b, change: { flowNow: a.flowNow - b.flowNow, at: Object.fromEntries(STACK_YEARS.map(y => [y, less(a.at[y], b.at[y])])), fiMonth: less(a.fiMonth, b.fiMonth) } };
}

// What to look at before leaning on the totals. No verdicts: each one says what the run found.
//   sameCash: two or more pieces count on today's cash and it does not cover them all (they are paid in order).
//   lowCash: a month where cash falls under little e.   noCash: nothing on file to check the cash against.
export function stackConflicts(run, base = {}) {
  const users = run.pieces.filter(p => p.upFront > 0 || p.setAside > 0), need = users.reduce((t, p) => t + p.upFront + p.setAside, 0), out = [];
  if (users.length && !fin(base.cash)) out.push({ kind: 'noCash', pieces: users.map(p => p.name) });
  else if (users.length > 1 && need > base.cash) out.push({ kind: 'sameCash', pieces: users.map(p => ({ name: p.name, needs: p.upFront + p.setAside, start: p.start })), need, have: base.cash });
  if (run.low) out.push({ kind: 'lowCash', month: run.low.month, cash: run.low.cash, floor: RULES.littleE, short: run.pieces.filter(p => p.short).map(p => p.name) });
  return out;
}

// "Pairs well with": the tools not stacked yet that share an input or an output with what is stacked.
// tools: the rows of data/site/tools.json (each with io: the things it reads or gives; stack: true when it can be stacked).
// Returns up to `limit` of { tool, shared: [io words] }, stackable tools first, then by how much is shared.
export function pairsWell(stacked = [], tools = [], limit = 3) {
  const mine = new Set(tools.filter(t => stacked.includes(t.id)).flatMap(t => t.io || []));
  return tools.filter(t => !stacked.includes(t.id)).map(t => ({ tool: t, shared: (t.io || []).filter(w => mine.has(w)) })).filter(x => x.shared.length)
    .sort((a, b) => (b.tool.stack === true) - (a.tool.stack === true) || b.shared.length - a.shared.length).slice(0, limit);
}

// Where a piece sits on the timeline: { left, width } as shares of the span, 0 to 1.
export function stackBar(piece, span) {
  if (piece.start == null || !(span > 0)) return null;
  const end = piece.end == null ? span : Math.min(span, piece.end), left = Math.min(1, piece.start / span);
  return { left, width: Math.max(0, end / span - left) };
}
// A list with one piece moved from one place to another (drag to reorder).
export function stackMove(list, from, to) {
  if (!(from >= 0 && from < list.length) || !(to >= 0 && to < list.length) || from === to) return list;
  const next = [...list], [it] = next.splice(from, 1); next.splice(to, 0, it);
  return next;
}
// A month of the run as a calendar month: { year, month (0 to 11), years (from now, one decimal) }.
export function stackWhen(m, now = new Date()) {
  if (m == null) return null;
  const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + m, 1));
  return { year: d.getUTCFullYear(), month: d.getUTCMonth(), years: Math.round(m / 1.2) / 10 };
}
