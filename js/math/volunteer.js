// SPDX-License-Identifier: AGPL-3.0-only
// Volunteer hours next to a giving share (backlog BL.7). Pure, no DOM. Builds on the giving target (js/math/giving.js
// gvTarget): hours x your real hourly wage is what the time is worth to you; whether it counts toward your share is
// the person's own tap. Off until tapped: money and time are different things, and many communities count money only
// toward maaser. A blank is never a zero: no hours, or no wage, gives no value.
const num = v => (v == null || v === '' || !Number.isFinite(Number(v)) ? null : Number(v));
// hours: volunteered a month. wage: the real hourly wage (M58). count: true when the person counts the time toward
// the share. target: gvTarget's result (value: what the share comes to a month; given: money given a month).
export function gvVolunteer({ hours = null, wage = null, count = false, target = null } = {}) {
  const hrs = num(hours), w = num(wage), needs = [...(hrs == null ? ['the hours you volunteer'] : []), ...(w == null || !(w > 0) ? ['your pay'] : [])];
  if (needs.length) return { ready: false, hours: hrs, wage: w, value: null, counted: null, needs };
  const value = hrs * w, counted = count ? value : 0, given = num(target?.given), share = target?.ready ? target.value : null;
  const withHours = given == null ? null : given + counted;
  return { ready: true, hours: hrs, wage: w, value, yearHours: hrs * 12, yearValue: value * 12, count: !!count, counted, given, share, withHours,
    gap: share == null || withHours == null ? null : share - withHours, gapMoney: share == null || given == null ? null : share - given, needs: [] };
}
