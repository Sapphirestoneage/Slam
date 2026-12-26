// SPDX-License-Identifier: AGPL-3.0-only
// Four small helpers the math files share. Nothing here knows about money or the plan.

// A result with its math in words: every main number comes back this way.
export const r = (v, how) => ({ v, how });
// To the cent.
export const cents = v => Math.round(v * 100) / 100;
export const middle = xs => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];
// Is x the answer, or one of the answers when several were tapped?
export const has = (v, x) => [].concat(v ?? []).includes(x);
