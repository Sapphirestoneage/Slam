// SPDX-License-Identifier: AGPL-3.0-only
// BL.6 (SLAM-APP-ALL-1, sitting 3, Dec 27 2026): the vesting schedule gives the unvested amount by date. Pure, no DOM.
// The person's own numbers only: the match that is not theirs yet (typed off the benefits portal), the kind of
// schedule (Cliff or Graded), and the month it is all theirs (or, when no month is typed, the years from today).
// One rule, the same as js/math/career.js (crVested, the IRS schedules in CR_VEST):
//   Cliff: all of it becomes yours in the fully vested month, none before.
//   Graded: it becomes yours in equal steps a year apart, the last one in the fully vested month. On the IRS 6-year
//   graded schedule each step is 20% of the match, so the money not yet yours is the steps still to come, each the
//   same size: the unvested amount divided by the steps left.
// What it does not know: match money the job adds later, and how the money grows. The view says so.
// A month is 'YYYY-MM'. Empty is not zero: no amount or no month, no dates.
const vsNum = v => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const vsIndex = ym => { const m = /^(\d{4})-(\d{2})/.exec(ym || ''); return m ? Number(m[1]) * 12 + Number(m[2]) - 1 : null; };
const vsYm = i => `${Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, '0')}`;
const vsRound = v => Math.round(v * 100) / 100;

// x: { unvested, schedule ('Immediate' | 'Cliff' | 'Graded'), vestDate ('YYYY-MM' or null), vestYears (years from
// today until it is all yours, used when no month is typed), nowYm }.
// Returns { ready, needs, schedule, fullYm, from ('date' | 'years'), today (unvested now), steps: [{ ym, months
// (from today), amount (becomes yours that month), left (still not yours after it) }] }.
export function vsPlan({ unvested = null, schedule = null, vestDate = null, vestYears = null, nowYm = null } = {}) {
  const u = vsNum(unvested), now = vsIndex(nowYm), years = vsNum(vestYears);
  const needs = [u === null || !(u > 0) ? 'the unvested amount' : null, !schedule ? 'the kind of schedule' : null,
    schedule && schedule !== 'Immediate' && vsIndex(vestDate) === null && !(years > 0) ? 'the month it is all yours' : null, now === null ? 'today' : null].filter(Boolean);
  if (needs.length) return { ready: false, needs, schedule, steps: [] };
  if (schedule === 'Immediate') return { ready: true, needs: [], schedule, fullYm: nowYm.slice(0, 7), from: null, today: u, steps: [], immediate: true };
  const typed = vsIndex(vestDate), full = typed ?? now + Math.round(years * 12), from = typed !== null ? 'date' : 'years';
  if (full <= now) return { ready: true, needs: [], schedule, fullYm: vsYm(full), from, today: u, steps: [], passed: true };
  const n = schedule === 'Graded' ? Math.ceil((full - now) / 12) : 1, each = u / n, steps = [];
  for (let k = n - 1; k >= 0; k--) { const at = full - 12 * k; steps.push({ ym: vsYm(at), months: at - now, amount: vsRound(each), left: vsRound(each * k) }); }
  return { ready: true, needs: [], schedule, fullYm: vsYm(full), from, today: u, steps };
}
// The unvested amount in a month: what stays with the job if you leave then (before that month's step lands, the
// month counts as not yet reached: a step lands in its month).
export function vsAt(plan, ym) {
  const at = vsIndex(ym);
  if (!plan?.ready || at === null) return null;
  return vsRound(plan.steps.filter(s => vsIndex(s.ym) > at).reduce((t, s) => t + s.amount, 0));
}
