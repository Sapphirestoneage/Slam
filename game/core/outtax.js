/* ============================================================================
   SLAM the Game: core/outtax.js
   PURPOSE     The income tax of one year after work: on traditional money, on the gains in what is sold
               from a taxable account, and on the part of Social Security that is taxed.
   INPUT       Numbers of one year (ordinary, ss, gains, other, older) and the tax tables of the caller
               ({ key, std, fed, state }). OT_REF: the extra standard deduction from 65, with its source.
               It reads no profile.
   OUTPUT      OT_REF, otSsLines (SS_THRESHOLDS: the two lines of the Social Security rule by filing
               status), otTaxedSs (taxableSocialSecurity: the taxed part of a year of Social Security),
               otOut (outTax: the tax of a year and its parts), otEarly (earlyCharge: the 10% on
               traditional money taken before 59 and a half) and otRoom (roomUnderLine: how much
               traditional money fits under a fill line in a year with Social Security).
   DEPENDS ON  Nothing.
   RULES       GENERATED FILE. Do not edit it. The parts are cut, word for word, from
               js/math/lifetime.js of the main SLAM app. To change a rule, change the source, then run:
               node tools/game_outtax_build.mjs. The tests fail when this copy is stale. Prettier does
               not format this file (.prettierignore).
   ========================================================================= */
/* From data/reference-2026.json (tax.seniorExtra): what the standard deduction is larger by from this age, a person.
   early, from RULES in js/registry/assumptions.js: the extra tax on traditional money taken out before this age. */
const OT_REF = {"older":{"single":2050,"joint":1650,"head":2050,"age":65,"source":"The extra standard deduction at 65 for tax year 2026: $2,050 for a single filer or head of household, $1,650 for each spouse on a joint return (IRS Rev. Proc. 2025-32). Read through a web search on Dec 5 2026 (irs.gov does not open from the build machine): Kiplinger, 'IRS Updates 2026 Tax Deduction for People Age 65 and Older', and the same figures at NerdWallet and ThinkAdvisor. The extra amount for blindness is not counted."},"early":{"rate":0.1,"age":59.5,"source":"IRS Topic 558, additional tax on early distributions"}};
/* One global scope in the game: the short names of the source stay inside one function. */
const {
  SS_THRESHOLDS: otSsLines,
  taxableSocialSecurity: otTaxedSs,
  outTax: otOut,
  earlyCharge: otEarly,
  roomUnderLine: otRoom,
} = (() => {
// Social Security counted as income: the provisional-income rule (26 U.S.C. 86). The thresholds are set in the law and
// are not indexed. [first, second] by filing status.
const SS_THRESHOLDS = { single: [25000, 34000], joint: [32000, 44000] };
function taxableSocialSecurity(ss, other, filingStatus = 'Single') {
  if (!(ss > 0)) return 0;
  const [t1, t2] = SS_THRESHOLDS[filingStatus === 'Married jointly' ? 'joint' : 'single'];
  const prov = other + ss / 2;
  if (prov <= t1) return 0;
  if (prov <= t2) return Math.min(ss / 2, (prov - t1) / 2);
  return Math.min(ss * 0.85, (prov - t2) * 0.85 + Math.min(ss / 2, (t2 - t1) / 2));
}
// Long-term gains: the top of the 0% and 15% bands by taxable income (IRS Rev. Proc. 2025-32, tax year 2026).
const GAIN_BANDS = { single: [49450, 545500], joint: [98900, 613700], head: [66200, 579600] };
function gainsTax(gains, ordinaryTaxable, key = 'single') {
  if (!(gains > 0)) return 0;
  const [t0, t1] = GAIN_BANDS[key] ?? GAIN_BANDS.single, lo = Math.max(0, ordinaryTaxable), hi = lo + gains;
  const at15 = Math.max(0, Math.min(hi, t1) - Math.max(lo, t0)), at20 = Math.max(0, hi - Math.max(lo, t1));
  return at15 * 0.15 + at20 * 0.20;
}
// ONE YEAR'S INCOME TAX OUT OF ITS PARTS, on the caller's own tax tables: the web app's (yearTax below) or the game's one
// tax engine (tools/game_outtax_build.mjs copies this function, so the rule is written once). The parts: ordinary (income
// taxed as pay is: traditional withdrawals, conversions, a pension), ss (the Social Security of the year), gains (what was
// earned on money sold from a taxable account) and older (a function of the year's income: what comes off taxable income
// from 65 on top of the standard deduction; blank: nothing). T: { key ('single', 'joint', 'head'), std (the standard
// deduction), fed (ordinary income and what comes off it, to its federal tax), state (income to its state and city tax;
// blank: none) }. The taxed part of Social Security joins the ordinary income. Gains stack on top: any standard deduction
// ordinary income did not use shelters them first, then the 0%, 15% and 20% bands. States tax ordinary income and gains
// as income, and no Social Security. Returns { tax, fed, onGains, state, ssTaxed, ordinary (with the taxed Social Security) }.
function yearTaxOn({ ordinary = 0, ss = 0, gains = 0, older = null }, T) {
  const ssTaxed = taxableSocialSecurity(ss, ordinary + gains, T.key === 'joint' ? 'Married jointly' : 'Single'), gross = ordinary + ssTaxed;
  if (gross + gains <= 0) return { tax: 0, fed: 0, onGains: 0, state: 0, ssTaxed, ordinary: gross };
  const off = older ? older(gross + gains) : 0, std = T.std + off, fed = gross > 0 ? T.fed(gross, off) : 0;
  const onGains = gainsTax(Math.max(0, gains - Math.max(0, std - gross)), Math.max(0, gross - std), T.key);
  const state = T.state ? T.state(ordinary + gains) : 0;
  return { tax: fed + onGains + state, fed, onGains, state, ssTaxed, ordinary: gross };
}
// THE TAX ON THE WAY OUT in one year: what is owed because money leaves the accounts and Social Security is paid. other:
// steady income that is counted after its own tax (a pension, rent). It takes its place in the year's income, so more of
// the Social Security can be taxed and the withdrawals sit in higher brackets, and the tax it would owe alone is taken
// off again: nothing is counted twice. The same result as yearTaxOn, with tax lower by `own`.
function outTax({ ordinary = 0, ss = 0, gains = 0, other = 0, older = null }, T) {
  const all = yearTaxOn({ ordinary: ordinary + other, ss, gains, older }, T), own = other > 0 ? yearTaxOn({ ordinary: other, older }, T).tax : 0;
  return { ...all, own, tax: Math.max(0, all.tax - own) };
}
// THE EXTRA TAX FOR TAKING IT EARLY: a share (rate) of the traditional money that is taken out and spent before the age
// `until` (59 and a half). A year that starts at 59 is early for half of it. Money moved to a Roth account is not taken
// out, so the caller leaves it out. The exceptions of the rule are not in it: they need an answer from the player.
function earlyCharge(taken, age, rate, until) {
  return Math.max(0, taken || 0) * rate * Math.min(1, Math.max(0, until - age));
}
// How much can come out of a traditional account under a fill line (dollars of ordinary income a year) when Social
// Security and other income are in the same year: a dollar taken out can make up to 85 cents more of the Social Security
// taxed, and that uses the line too. Found by cutting the range in half. With neither, it is the line itself.
function roomUnderLine(line, { ss = 0, other = 0, gains = 0 } = {}, key = 'single') {
  const room = Math.max(0, line - other), used = v => v + taxableSocialSecurity(ss, other + v + gains, key === 'joint' ? 'Married jointly' : 'Single');
  if (!(ss > 0) || !(room > 0) || used(room) <= room) return room;
  if (used(0) >= room) return 0;
  let lo = 0, hi = room;
  for (let i = 0; i < 60; i++) { const mid = (lo + hi) / 2; if (used(mid) <= room) lo = mid; else hi = mid; }
  return lo;
}
return { SS_THRESHOLDS, taxableSocialSecurity, outTax, earlyCharge, roomUnderLine };
})();
