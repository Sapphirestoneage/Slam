/* ============================================================================
   SLAM the Game: core/firesheet.js
   PURPOSE     The FIRE sheet: one row for each year from today to the last year of the plan, in today's
               dollars, the way a FIRE spreadsheet works it out (no income tax, one balance, one return a
               year). And the session summary: the top takeaways of one sitting and the next steps,
               drafted from the numbers then and now. features/firedash.js uses both.
   INPUT       Numbers and short texts only. No profile, no screen.
   OUTPUT      Constants: FIRE_KINDS, FIRE_GUARD, FIRE_FLOOR. Functions: fireKindOf, fireThrough,
               fireSheetRows, recapChanges, recapNumbers, sessionRecap, recapText.
   DEPENDS ON  screens/ui.js (money), only when a summary is written.
   RULES       GENERATED FILE. Do not edit it. The sources are js/math/firesheet.js and js/math/recap.js of
               the main SLAM app, with three month helpers of js/month.js. To change a rule, change the
               source, then run: node tools/game_firesheet_build.mjs. The tests fail when this copy is
               stale. Prettier does not format this file (.prettierignore).
   ========================================================================= */
const { FIRE_KINDS, FIRE_GUARD, FIRE_FLOOR, fireKindOf, fireThrough, fireSheetRows, recapChanges, recapNumbers, sessionRecap, recapText } = (() => {
// From js/month.js.
const ymOf = (d = new Date()) => `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
function addMonths(ym, n) {
  const [y, m] = ym.split('-').map(Number);
  const d = new Date(Date.UTC(y, m - 1 + n, 1));
  return ymOf(d);
}
const monthName = (ym, style = 'long') => { const [y, m] = ym.split('-').map(Number); return new Date(Date.UTC(y, m - 1, 15)).toLocaleString('en-US', { month: style, year: 'numeric', timeZone: 'UTC' }); };
// In place of js/format.js: the game's own way to write money, and a percent with one decimal at most.
const fmt = { money: v => money(v), pct: v => `${Math.round(v * 1000) / 10}%` };
// ---- js/math/firesheet.js ----
// The FIRE sheet's own math: one row for each year from today to the plan's last year, in today's dollars, the way a
// FIRE spreadsheet works it out. It is a simple model on purpose, so that every cell of the tab can be a live formula:
// no income tax, one invested balance, one return a year. The app's own plan (js/math/lifetime.js, or the game's
// engine) is carried beside it as values. js/sheet/fire.js writes the same steps as spreadsheet formulas, and
// test/firesheet.test.js lets LibreOffice work the formulas out and compares each cell with this file.
// tools/audit/engine2.py works every row out a second time (docs/AUDIT.md). Pure: no DOM, no storage.
//
// A working year (age under the stop age): the balance grows for the year, and what goes in grows for the part of the
// year it was there (a twelfth each month, the same as js/math/lifetime.js).
// A free year: the withdrawal comes out at the start of the year, then the rest grows.

// How each way to take money out is written in the sheet. An id that is not here cannot be a formula: the sheet then
// uses 'steady' for its live columns and says so, and the app's values for that way sit beside them.
const FIRE_KINDS = { fixed: 'steady', fixed_real: 'steady', percent: 'share', floor: 'floor', guardrails: 'guardrails', guyton_klinger: 'guardrails' };
const fireKindOf = id => FIRE_KINDS[id] ?? null;
// Guardrails, the same rule as js/math/lifetime.js: cut 10% when the rate taken drifts 20% above the first year's,
// raise 10% when it drifts 20% below (while under 130%), never under 70% of what life costs.
const FIRE_GUARD = { band: 0.2, step: 0.1, low: 0.7, high: 1.3 };
const FIRE_FLOOR = { low: 0.85, high: 1.2 };

// What a dollar added a twelfth each month is worth at the year's end, at a yearly return r.
const fireThrough = r => (r === 0 ? 1 : r / (12 * ((1 + r) ** (1 / 12) - 1)));

// x: { year, age, stopAge, lastAge, income, spending, spendingAfter, invested, contributions: [a year, ...],
//      realReturn, safeRate, other (income a year after work stops), otherAge, kind, rate,
//      more (other incomes after work stops, each from its own age: a partner's benefit, rent; [{ amount, age }]) }
// Out: one row a year: { year, age, stage, income, spending, savings, savingsRate (null with no income),
//      contributions, withdrawal, balance (year end), fiNumber, pctToFi (null with no FI number), dial, firstRate }.
function fireSheetRows(x) {
  const r = x.realReturn ?? 0, through = fireThrough(r), kind = x.kind ?? 'steady', need = x.spendingAfter ?? 0;
  const fiNumber = x.safeRate > 0 ? need / x.safeRate : null;
  const rows = [];
  let bal = x.invested ?? 0, dial = 1, firstRate = 0, wasFree = false;
  for (let k = 0, age = x.age; age <= x.lastAge; k++, age++) {
    const free = age >= x.stopAge;
    const income = free ? (age >= (x.otherAge ?? Infinity) ? x.other ?? 0 : 0) + (x.more || []).reduce((t, m) => t + (age >= m.age ? m.amount : 0), 0) : x.income ?? 0;
    const contributions = (x.contributions || []).map(c => (free ? 0 : c ?? 0)), savings = contributions.reduce((a, b) => a + b, 0);
    let withdrawal = 0, spending = x.spending ?? 0;
    if (free) {
      const start = bal;
      firstRate = wasFree ? firstRate : start > 0 ? need / start : 0;
      if (kind === 'guardrails' && firstRate !== 0) {
        if (need * dial > firstRate * (1 + FIRE_GUARD.band) * start) dial *= 1 - FIRE_GUARD.step;
        else if (need * dial < firstRate * (1 - FIRE_GUARD.band) * start && dial < FIRE_GUARD.high) dial *= 1 + FIRE_GUARD.step;
        dial = Math.max(FIRE_GUARD.low, dial);
      }
      const target = kind === 'share' ? start * (x.rate ?? 0) : kind === 'floor' ? Math.min(need * FIRE_FLOOR.high, Math.max(need * FIRE_FLOOR.low, start * (x.rate ?? 0))) : kind === 'guardrails' ? need * dial : need;
      withdrawal = Math.min(start, Math.max(0, target - income));
      spending = withdrawal + income;
      bal = (start - withdrawal) * (1 + r);
      wasFree = true;
    } else bal = bal * (1 + r) + savings * through;
    rows.push({ year: x.year + k, age, stage: age === x.stopAge ? 'Stop work' : free ? 'Living on the plan' : 'Working', income, spending, savings,
      savingsRate: !free && income > 0 ? savings / income : null, contributions, withdrawal, balance: bal, fiNumber, pctToFi: fiNumber > 0 ? bal / fiNumber : null, dial: free ? dial : 1, firstRate: free ? firstRate : 0 });
  }
  return rows;
}

// ---- js/math/recap.js ----
// M8R, the auto session summary (run Finish everything partly built, Part 18): the top takeaways of one session and
// the client's next steps, drafted from what the session changed. Pure: no DOM, no new money math. Each number comes
// from keyNumbers (js/math/metrics.js) now and in the snapshot saved before the session; each date from the one debt
// plan (M34) and the FI date (M53) those snapshots carry; the steps are the next moves (M82) and the client's homework.
// The coach edits the draft on Report, One-pager before it is sent.

const RECAP_MAX = { takeaways: 10, steps: 5 };
// The kinds of rows, in words (one and many).
const KIND_WORDS = {
  income: ['income row', 'income rows'], debt: ['debt', 'debts'], asset: ['asset', 'assets'], bill: ['Budget line', 'Budget lines'],
  milestone: ['goal', 'goals'], protection: ['cover', 'covers'], entry: ['calendar entry', 'calendar entries'], person: ['person', 'people'],
  account: ['account', 'accounts'], spending: ['spending total', 'spending totals'], coverage: ['cover', 'covers'], event: ['life event', 'life events'], date: ['date', 'dates'], rung: ['step', 'steps'], gap: ['income gap', 'income gaps'], backup: ['backup', 'backups'], homework: ['to-do', 'to-dos'],
};
// The parts of the file that are not rows, in words.
const PART_WORDS = { profile: 'About you', assumptions: 'the plan\'s assumptions', taxes: 'Taxes', spending: 'the Budget settings', program: 'the plan', session: 'the session notes', scorecard: 'the Scorecard' };
const kindWords = (kind, n) => { const w = KIND_WORDS[kind] ?? [kind || 'row', `${kind || 'row'}s`]; return n === 1 ? w[0] : w[1]; };
const OPS = { add: 'Added', set: 'Updated', status: 'Updated', remove: 'Removed' };
const list = names => (names.length <= 2 ? names.join(' and ') : `${names.slice(0, 2).join(', ')} and ${names.length - 2} more`);

// The changes of the session, grouped: one group for each kind of row (or part of the file) and what was done to it.
// changes: [{ op: 'add' | 'set' | 'status' | 'remove', kind, part, rowId, name }], name null for a row kept private
// (it counts, its name never shows). A row added in the session counts once, as added, however often it was edited.
function recapChanges(changes) {
  const added = new Set((changes || []).filter(c => c.op === 'add' && c.rowId).map(c => c.rowId));
  const groups = new Map();
  for (const c of changes || []) {
    const op = OPS[c.op] ? (c.op === 'status' ? 'set' : c.op) : null;
    if (!op || (op === 'set' && c.rowId && added.has(c.rowId))) continue;
    const key = `${op}:${c.rowId ? `k:${c.kind}` : `p:${c.part}`}`;
    const g = groups.get(key) ?? { op, kind: c.rowId ? c.kind : null, part: c.rowId ? null : c.part, rows: new Map(), fields: 0 };
    if (c.rowId) { if (!g.rows.has(c.rowId)) g.rows.set(c.rowId, c.name ?? null); } else g.fields += 1;
    groups.set(key, g);
  }
  return [...groups.values()].map(g => {
    const n = g.rows.size, named = [...g.rows.values()].filter(Boolean), unnamed = n - named.length;
    const text = g.kind != null || n
      ? `${OPS[g.op]} ${n} ${kindWords(g.kind, n)}${named.length ? `: ${list(named)}${unnamed ? ` and ${unnamed} kept private` : ''}` : unnamed ? ' (kept private)' : ''}.`
      : `${OPS[g.op]} ${PART_WORDS[g.part] ?? g.part} (${g.fields} ${g.fields === 1 ? 'answer' : 'answers'}).`;
    return { key: `change:${g.op}:${g.kind ?? g.part}`, kind: 'change', count: g.kind != null || n ? n : g.fields, text };
  }).sort((a, b) => b.count - a.count);
}

// The key numbers, then and now, as takeaways. before null: the first session, so each number is said as it is today.
// at and beforeAt: the month of today and of the snapshot (YYYY-MM). fiOk false: the FI date is not unlocked yet, so it stays out (the same rule as the one-pager).
function recapNumbers(before, now, { at = null, beforeAt = null, fiOk = true } = {}) {
  if (!now) return [];
  const out = [];
  const signed = (d, f) => (d > 0 ? `up ${f(d)}` : `down ${f(-d)}`);
  const money = v => fmt.money(v), pct = v => fmt.pct(v);
  const same = (k, eps = 0.5) => before && before[k] != null && now[k] != null && Math.abs(now[k] - before[k]) < eps;
  const num = (k, label, f, eps) => {
    if (now[k] == null || same(k, eps)) return;
    const was = before?.[k];
    out.push({ key: `num:${k}`, kind: 'number', text: was == null ? `${label} today: ${f(now[k])}.` : `${label} is ${f(now[k])}, ${signed(now[k] - was, f)} since the last session.` });
  };
  num('netWorth', 'Net worth', money);
  num('debtTotal', 'Debt on file', money);
  num('surplus', 'Monthly surplus', money);
  num('savingsRate', 'Savings rate', pct, 0.0005);
  // A date is compared as a calendar month: the snapshot's months count from its own day, today's from today.
  const idx = (ym, n) => { const [y, mo] = String(ym).split('-').map(Number); return y * 12 + (mo - 1) + n; };
  const when = months => (at ? monthName(addMonths(at, months), 'short') : `${months} months from now`);
  const date = (k, label) => {
    if (now[k] == null) return;
    const was = before?.[k];
    const gap = was == null ? null : at && beforeAt ? idx(beforeAt, was) - idx(at, now[k]) : was - now[k];
    if (gap === 0) return;
    // A later date is never a verdict: the plan recalculates and says the new date (the run's tone rule).
    out.push({ key: `date:${k}`, kind: 'date', text: gap == null ? `${label}: ${when(now[k])}.` : gap > 0 ? `${label}: ${when(now[k])}, ${gap} ${gap === 1 ? 'month' : 'months'} sooner.` : `Recalculating: ${label === 'FI date' ? 'the FI date' : label.toLowerCase()} is now ${when(now[k])}.` });
  };
  date('debtFreeMonths', 'Debt free');
  if (fiOk) date('monthsToFi', 'FI date');
  return out;
}

// The whole draft: the top takeaways (numbers first, then what was done, the biggest first) and the next steps (the
// next moves, then the client's own to-dos, each once).
function sessionRecap({ before = null, now = null, changes = [], moves = [], todo = [] }, { at = null, beforeAt = null, fiOk = true, max = RECAP_MAX } = {}) {
  const takeaways = [...recapNumbers(before, now, { at, beforeAt, fiOk }), ...recapChanges(changes)].slice(0, max.takeaways);
  const seen = new Set(), steps = [];
  for (const s of [...moves, ...todo]) { const k = String(s || '').trim(); if (k && !seen.has(k.toLowerCase())) { seen.add(k.toLowerCase()); steps.push(k); } }
  return { takeaways, steps: steps.slice(0, max.steps), firstSession: before == null };
}

// The draft as the text that is sent (and that the coach edits): a title, the takeaways, the steps, the next session.
function recapText(recap, { title, next = null, notes = [] } = {}) {
  const n = recap.steps.length;
  return [
    title, '',
    recap.takeaways.length ? `Top ${recap.takeaways.length === 1 ? 'takeaway' : `${recap.takeaways.length} takeaways`}:` : null,
    ...recap.takeaways.map((t, i) => `${i + 1}. ${t.text}`),
    recap.takeaways.length ? '' : null,
    n ? `Your next ${n === 1 ? 'step' : `${n} steps`}:` : null,
    ...recap.steps.map((t, i) => `${i + 1}. ${t}`),
    n ? '' : null,
    ...notes.map(([k, v]) => `${k}: ${v}`),
    notes.length ? '' : null,
    next ? `Next session: ${next}` : null,
    next ? '' : null,
    'Coach, not a licensed financial advisor.',
  ].filter(x => x !== null).join('\n');
}

return { FIRE_KINDS, FIRE_GUARD, FIRE_FLOOR, fireKindOf, fireThrough, fireSheetRows, recapChanges, recapNumbers, sessionRecap, recapText };
})();
