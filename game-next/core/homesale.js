/* ============================================================================
   SLAM the Game: core/homesale.js
   PURPOSE     Selling a home later: what is still owed on it after some years, what a sale costs, the tax
               on the gain, and what is left once the next home is paid.
   INPUT       Plain numbers. HS_REF: what selling and buying cost, the gain that is free of tax and the
               tax rate, each { v, source, date }.
   OUTPUT      HS_REF, hsLoanRate, hsLoanLeft, hsGainTax, hsSale.
   DEPENDS ON  Nothing.
   RULES       GENERATED FILE. Do not edit it. It is js/math/homesale.js of the main SLAM app without its
               exports. To change a rule, change the source, then run:
               node tools/game_homesale_build.mjs. The tests fail when this copy is stale. Prettier does
               not format this file (.prettierignore).
   ========================================================================= */
/* From js/registry/assumptions.js: rules.homeSelling, rules.homeClosing, rules.homeGainFree, rules.homeGainRate. */
const HS_REF = {"sell":{"v":0.06,"source":"Sellers commonly pay 5% to 6% of the price in agent commissions, more with other closing costs; 6% used. A tap changes it","date":"2026-11-12"},"buy":{"v":0.03,"source":"Commonly given as 2% to 5% of the price (attributed to the CFPB); 3% sits inside it. A tap changes it","date":"2026-11-12"},"free":{"v":250000,"source":"IRS Topic 701, Sale of your home: up to $250,000 of gain, $500,000 on a joint return, after two of the last five years living there","date":"2026-11-12"},"rate":{"v":0.15,"source":"IRS Topic 409: long-term gains are taxed at 0%, 15% or 20%; 15% is the rate most people pay","date":"2026-11-12"}};
// SPDX-License-Identifier: AGPL-3.0-only
// Selling a home later: what is left of its value once the cost to sell, the loan and the next home are paid (What it
// could be, way 5, Dec 27 2026). Today's dollars: the home is worth then what it is worth today, so no growth past
// prices is counted, and the loan is counted in the dollars that are owed. Both lean to the careful side.
// Pure: plain numbers in, plain numbers out. A number nobody knows is null, never zero. The rules (the share a sale
// costs, the gain that is free of tax, the tax rate, the share a purchase costs) come from js/registry/assumptions.js,
// with their sources. The game cannot load a module, so tools/game_homesale_build.mjs writes this file again as a plain
// script (game/core/homesale.js). tools/audit/engine2.py works every number out a second time.

// The rate a month at which a loan of `owed` is paid off by `pay` a month in `years` years, found by halving. When the
// payments add up to no more than what is owed the rate is zero.
function hsLoanRate({ owed, pay, years } = {}) {
  const n = Math.round(years * 12);
  if (!(owed > 0) || !(pay > 0) || !(n > 0)) return null;
  if (pay * n <= owed) return 0;
  const left = r => owed * (1 + r) ** n - (pay * ((1 + r) ** n - 1)) / r;
  let lo = 0, hi = 0.05;
  for (let i = 0; i < 100; i++) { const mid = (lo + hi) / 2; if (left(mid) < 0) lo = mid; else hi = mid; }
  return (lo + hi) / 2;
}
// What is still owed after `after` years of payments. With no payment or no end date known: what is owed today.
// Payments that add up to less than the loan bring it down in a straight line over its years.
function hsLoanLeft({ owed, pay, years } = {}, after = 0) {
  if (!(owed > 0)) return 0;
  const r = hsLoanRate({ owed, pay, years }), n = Math.round(years * 12), m = Math.max(0, Math.round(after * 12));
  if (r == null) return owed;
  if (m >= n) return 0;
  if (r < 1e-9) return owed * (1 - m / n);
  return Math.max(0, owed * (1 + r) ** m - (pay * ((1 + r) ** m - 1)) / r);
}
// The tax on the gain of a home sale: the gain is the price less the cost to sell less what was paid for the home; the
// part over `free` is taxed at `rate`. paid null: zero when even the whole price could not go over the line, else null
// (the tax is not known).
function hsGainTax({ sale, cost = 0, paid, free, rate }) {
  if (paid == null) return sale - cost <= free ? 0 : null;
  return Math.max(0, sale - cost - paid - free) * rate;
}
// THE SALE. value: what the home is worth. sellShare: the cost to sell, as a share of the price. loan: what is still owed
// then. next: the price of the next home (0 when the plan is to rent), buyShare: what buying it costs, as a share.
// Returns { value, cost, loan, tax (null: not known, and not counted), keep (what the sale leaves), next (the next home
// with the cost to buy it), left (what is left to invest, never below zero), short (what is missing for the next home or
// for the loan, zero when nothing is) }.
function hsSale({ value, sellShare, loan = 0, paid = null, free, rate, next = 0, buyShare = 0 }) {
  const cost = value * sellShare, tax = hsGainTax({ sale: value, cost, paid, free, rate });
  const keep = value - cost - loan - (tax || 0), buy = next * (1 + buyShare), over = keep - buy;
  return { value, cost, loan, tax, keep, next: buy, left: Math.max(0, over), short: Math.max(0, -over) };
}
