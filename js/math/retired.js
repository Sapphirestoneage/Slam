// SPDX-License-Identifier: AGPL-3.0-only
// Is this person done with work? One rule for every screen (the Lifetime plan, Plan, Goals, the FIRE sheet, the start
// pages, the steps): no pay from work on file, and either they said so or they are old enough for Social Security.
// Then the question is how long the money lasts, not when work can stop. Pure: no DOM.

// Pay that stops when its person stops working. Rent goes on, and so does a benefit with no end date.
export const EARNED = new Set(['Job', 'Partner job', 'Side hustle', 'Self-employed', 'Platform']);

// income: the rows metrics reads, each { r: record }. A typical amount filled in for a blank (r.prior) is not theirs.
export const stoppedWork = (income, profile, age, ref) => !(income || []).some(i => !i.r?.prior && EARNED.has(i.r?.type)) && (profile?.workSituation === 'Retired' || (age ?? 0) >= ref.socialSecurity.earliestAge);
