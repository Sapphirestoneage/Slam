/* ============================================================================
   SLAM the Game: core/engine-life.js
   PURPOSE     Version 14, the whole life: Social Security, income that does not need work,
               the FI need, the simulation of the goals (goalSim), survival, the outlook of
               the debts, and what a goal needs.
   OUTPUT      12 functions. Names: SS_YEAR, ownTake, ssEst, passives, endsOf, fiYears, fiNeed,
               hiRate, goalSim, survival, debtOutlook, monthsUntil, goalNeed.
   DEPENDS ON  core/engine.js and the files before it. This file was a part of
               core/engine.js until 2026-12-11: the browser loads it right after, in the old
               order, so each name is found as before.
   RULES       The same rules as core/engine.js: no DOM, plain data in and out.
   ========================================================================= */
/* ===== v14: the whole life. Household, Social Security, home, taxes, slow months, survival, moves, mentors, drawdown ===== */
const SS_YEAR = 2026,
  SS_B1 = 1286,
  SS_B2 = 7749,
  SS_MAX = 15375,
  SSI_LIMIT = 2000;
function ownTake(c) {
  const p = (c.incs || []).filter(x => x.partner).reduce((a, x) => a + x.amt, 0);
  return Math.max(0, c.take - p);
}
function ssEst(take, stopAge) {
  if (!(take > 0)) return 0;
  const yrs = Math.max(0, Math.min(35, (stopAge || 67) - 22)),
    aime = (Math.min(SS_MAX, take / 0.8) * yrs) / 35;
  return Math.round(
    0.9 * Math.min(aime, SS_B1) + 0.32 * Math.max(0, Math.min(aime, SS_B2) - SS_B1) + 0.15 * Math.max(0, aime - SS_B2)
  );
}
function passives(c) {
  const X = c.x || {},
    sh = X.ss == null ? 0.75 : X.ss,
    ret = c.work === "Retired",
    incs = c.incs || [];
  const now = ret ? c.take : incs.filter(x => x.k === "Retirement income").reduce((a, x) => a + x.amt, 0),
    pt = incs.filter(x => x.partner).reduce((a, x) => a + x.amt, 0);
  const full = ret || c.age >= 67 ? 0 : ssEst(Math.max(0, ownTake(c) - now), Math.max(c.ret, c.age)) + ssEst(pt, 67);
  return {
    now,
    full,
    ss: sh * full,
    sh,
    pen: X.pen && X.pen.amt > 0 && !ret ? { amt: X.pen.amt, age: X.pen.age || 65 } : null,
  };
}
function endsOf(c) {
  const X = c.x || {},
    o = (X.ends || []).filter(e => e.amt > 0 && e.yrs > 0).slice();
  if (X.home && X.home.pmt > 0 && X.home.yrs > 0) o.push({ k: "Mortgage", amt: X.home.pmt, yrs: X.home.yrs });
  return o;
}
/* THE YEARS OF LIFE AFTER WORK, from `age` on, cut where a payment starts or ends: [{ n0, n1 (years after `age`; n1 is
   Infinity for the last one), spend, pays (what comes in with no work), gap }], a month, in today's dollars. gap is
   spending less what is paid IN THOSE YEARS, never below zero: a dollar is counted one time, however many payments
   there are. opt: monthly (more spending), passive (more income that comes in with no work). */
function fiYears(c, age, opt) {
  opt = opt || {};
  const p = passives(c),
    y = Math.max(0, age - c.age),
    base = c.spend + (opt.monthly || 0) + (c.home === "With family" ? c.moveOut || 0 : 0),
    all = endsOf(c),
    late = Math.max(0, base - all.reduce((a, e) => a + e.amt, 0)),
    ends = all.map(e => ({ n: e.yrs - y, amt: e.amt })).filter(e => e.n > 0),
    starts = []
      .concat(p.ss > 0 ? [{ n: 67 - age, amt: p.ss }] : [])
      .concat(p.pen ? [{ n: p.pen.age - age, amt: p.pen.amt }] : []),
    cuts = [0]
      .concat(
        ends.map(e => e.n),
        starts.map(s => s.n)
      )
      .filter((n, i, L) => n >= 0 && L.indexOf(n) === i)
      .sort((a, b) => a - b);
  return cuts.map((n0, i) => {
    const spend = late + ends.reduce((a, e) => a + (n0 < e.n ? e.amt : 0), 0),
      pays = p.now + (opt.passive || 0) + starts.reduce((a, s) => a + (n0 >= s.n ? s.amt : 0), 0);
    return { n0, n1: i + 1 < cuts.length ? cuts[i + 1] : Infinity, spend, pays, gap: Math.max(0, spend - pays) };
  });
}
/* How much invested makes work optional at a given age: the gap of each year (fiYears), brought back to that age at the
   rate of the plan (SWR), and the last gap paid for good. With one payment that starts later, or none, this is spending
   less that payment, times 25, plus the years to fill before it starts. More income, or an earlier start, can only lower
   it. Until Dec 27 2026 the years before Social Security and before a pension were each filled on their own, so a larger
   pension could raise the number. */
function fiNeed(c, age, opt) {
  const worth = n => (n === Infinity ? 1 : 1 - Math.pow(1 + SWR, -n)) / SWR;
  return fiYears(c, age, opt).reduce((a, s) => a + s.gap * 12 * (worth(s.n1) - worth(s.n0)), 0);
}
function hiRate(c) {
  if (!c.led) return debtRateGuess({ high: true }); /* the one guess for heavy debt (debtRate) */
  const hs = c.debts.filter(x => x.high && x.amt > 0),
    t = hs.reduce((a, x) => a + x.amt, 0);
  if (!t) return debtRateGuess({ high: true });
  return Math.max(8, Math.min(400, hs.reduce((a, x) => a + x.amt * debtRate(x).r, 0) / t));
}
function goalSim(c, opt) {
  opt = opt || {};
  const d = derive(c),
    X = c.x || {},
    ends = endsOf(c),
    keep = opt.keep == null ? 1 : opt.keep,
    spend0 = c.spend + (opt.monthly || 0),
    M = (c.take - spend0) * keep,
    share = opt.share != null ? opt.share : c.goalShare == null ? 0.5 : c.goalShare;
  let cash = d.cash,
    inv = c.inv,
    hi = hiDebt(c),
    owe = opt.once || 0,
    era = d.era,
    runway = null;
  const fund = opt.fund || {},
    hr = hiRate(c) / 1200,
    lim = X.limit > 0 ? X.limit * 0.9 : Infinity;
  const gs = (c.goals || [])
    .filter(g => !g.done && (g.era != null || opt.all))
    .map((g, i) => ({
      id: g.id,
      era: g.era == null ? d.era : g.era,
      need: Math.max(0, g.cost - (g.fund || 0) - (fund[g.id] || 0)),
      i,
    }))
    .sort((a, b) => a.era - b.era || a.i - b.i);
  const eraAt = {},
    goalAt = {},
    target = Math.min(d.target * spend0, lim),
    first = Math.min(1000, lim),
    toRet = d.toRet,
    needRet = fiNeed(c, Math.max(c.age, c.ret), opt),
    retd = c.work === "Retired";
  gs.forEach(g => {
    if (g.need <= 0) goalAt[g.id] = 0;
  });
  const chain = m => {
    const left = Math.max(0, toRet - m / 12),
      g = [
        true,
        cash >= first,
        true,
        hi <= 0.5,
        cash >= target - 0.5,
        true,
        grow(inv, Math.round(left), ROTH) >= needRet,
        inv >= needRet / Math.pow(1 + R, left),
        inv >= fiNeed(c, c.age + m / 12, opt),
      ];
    let e = 0;
    for (let i = 1; i < 9; i++) {
      if (g[i]) e = i;
      else break;
    }
    return e;
  };
  const e0 = chain(0);
  for (let k = era + 1; k <= e0; k++) eraAt[k] = 0;
  era = Math.max(era, e0);
  const lastEnd = ends.reduce((a, e) => Math.max(a, e.yrs * 12), 0);
  /* opt.flows: a move of core/career.js, [{ at, monthly }]: from month at (0 is this month) on, more (+) or less (-)
     money is left each month. It does not change spending, so the freedom number stays. */
  const flowAt = k => (opt.flows || []).reduce((a, f) => a + (f.at <= k ? f.monthly : 0), 0);
  for (let m = 1; m <= 600; m++) {
    let s = M + ends.reduce((a, e) => a + (m > e.yrs * 12 ? e.amt : 0), 0) * keep + flowAt(m - 1);
    if (hi > 0) hi *= 1 + hr;
    if (s < 0) {
      if (retd) {
        inv += s;
        if (inv < 0) {
          cash += inv;
          inv = 0;
        }
      } else cash += s;
      if (cash < 0) {
        hi -= cash;
        cash = 0;
      }
      if (runway === null && cash <= 0) runway = m;
      inv *= 1 + RM;
      if (m > lastEnd && (runway !== null || m > 240)) break;
      continue;
    }
    if (owe > 0) {
      const u = Math.min(owe, s);
      owe -= u;
      s -= u;
    }
    const act = gs.filter(g => g.need > 0 && g.era <= era);
    let pot = act.length ? s * share : 0,
      rest = s - pot,
      used = 0;
    const potT = pot;
    act.forEach(g => {
      if (pot <= 0) return;
      const u = Math.min(g.need, pot);
      if (u >= g.need - 1e-9) goalAt[g.id] = m - 1 + (used + u) / potT;
      g.need -= u;
      pot -= u;
      used += u;
    });
    rest += pot;
    let u = Math.min(Math.max(0, first - cash), rest);
    cash += u;
    rest -= u;
    u = Math.min(hi, rest);
    hi -= u;
    rest -= u;
    u = Math.min(Math.max(0, target - cash), rest);
    cash += u;
    rest -= u;
    inv = inv * (1 + RM) + rest;
    const e = chain(m);
    if (e > era) {
      for (let k = era + 1; k <= e; k++) eraAt[k] = m;
      era = e;
    }
    if (era >= 8 && gs.every(g => g.need <= 0)) break;
    /* a once cost still being paid (opt.once) keeps the run going: the month after it is paid, money is left again */
    if (s === 0 && inv <= 0 && owe <= 0 && m > lastEnd) break;
  }
  return { M, eraAt, goalAt, share, runway };
}
/* when nothing is left over */
function survival(c, d) {
  const M = c.take - c.spend;
  if (M >= 0 || c.work === "Retired") return null;
  const short = -M,
    X = c.x || {},
    rows = (c.spends || []).slice().sort((a, b) => b.amt - a.amt),
    tl = timeLedger(c, d);
  return {
    short,
    runway: d.cash / short,
    big: rows[0] || null,
    fixed: X.fixed || 0,
    hoursWk: tl.wage > 0 ? short / tl.wage / 4.33 : null,
  };
}
function debtOutlook(c, d) {
  const bal = hiDebt(c);
  if (bal <= 0) return null;
  const r = hiRate(c) / 1200,
    M = c.take - c.spend,
    int = Math.round(bal * r),
    five = Math.round((bal * r) / (1 - Math.pow(1 + r, -60)) - (bal * r + bal * 0.01));
  if (M < 0) return { bal, rate: r * 1200, grow: true, perMo: Math.round(-M), int, five: Math.max(0, five) };
  let b = bal,
    m = 0;
  while (b > 50 && m < 720) {
    b = b * (1 + r) - (b * r + Math.max(25, b * 0.01) + M);
    m++;
  }
  return { bal, rate: r * 1200, mo: m, int, slow: m > 84, extra: M, five: Math.max(0, five - M) };
}
function monthsUntil(iso, today) {
  const a = parseISO(today || todayISO()),
    b = parseISO(iso);
  return Math.max(
    0,
    (b.getFullYear() - a.getFullYear()) * 12 + b.getMonth() - a.getMonth() + (b.getDate() - a.getDate()) / 30
  );
}
function goalNeed(c, g, sim, today) {
  if (!g.byDate) return null;
  const by = monthsUntil(g.byDate, today),
    left = Math.max(0, g.cost - (g.fund || 0)),
    need = by > 0 ? left / by : left,
    M = Math.max(0, sim.M),
    at = sim.goalAt[g.id];
  return {
    by,
    need,
    have: M * sim.share,
    ok: at != null && at <= by + 0.05,
    late: at == null ? null : at - by,
    shareNeed: M > 0 ? need / M : null,
  };
}
