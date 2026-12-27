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
  /* plain loops: goalSim asks this for every month of the plan, and many screens run goalSim */
  opt = opt || {};
  const p = passives(c),
    y = Math.max(0, age - c.age),
    ends = endsOf(c),
    cuts = [0],
    cut = n => {
      if (n > 0 && !cuts.includes(n)) cuts.push(n);
    },
    ssAt = 67 - age,
    penAt = p.pen ? p.pen.age - age : 0;
  let late = c.spend + (opt.monthly || 0) + (c.home === "With family" ? c.moveOut || 0 : 0);
  for (const e of ends) {
    late -= e.amt;
    cut(e.yrs - y);
  }
  late = Math.max(0, late);
  if (p.ss > 0) cut(ssAt);
  if (p.pen) cut(penAt);
  if (cuts.length > 1) cuts.sort((a, b) => a - b);
  const out = [];
  for (let i = 0; i < cuts.length; i++) {
    const n0 = cuts[i];
    let spend = late,
      pays = p.now + (opt.passive || 0);
    for (const e of ends) if (n0 < e.yrs - y) spend += e.amt;
    if (p.ss > 0 && n0 >= ssAt) pays += p.ss;
    if (p.pen && n0 >= penAt) pays += p.pen.amt;
    out.push({ n0, n1: i + 1 < cuts.length ? cuts[i + 1] : Infinity, spend, pays, gap: Math.max(0, spend - pays) });
  }
  return out;
}
/* How much invested makes work optional at a given age: the gap of each year (fiYears), brought back to that age at the
   rate of the plan (SWR), and the last gap paid for good. With one payment that starts later, or none, this is spending
   less that payment, times 25, plus the years to fill before it starts. More income, or an earlier start, can only lower
   it. Until Dec 27 2026 the years before Social Security and before a pension were each filled on their own, so a larger
   pension could raise the number (docs/krug-game-all-1/SITTING-4.md, blocker 1). */
function fiNeed(c, age, opt) {
  let need = 0,
    from = 0;
  for (const s of fiYears(c, age, opt)) {
    /* what a dollar a year is worth, from `age` to the end of these years, less what it was worth to their start */
    const to = (s.n1 === Infinity ? 1 : 1 - Math.pow(1 + SWR, -s.n1)) / SWR;
    need += s.gap * 12 * (to - from);
    from = to;
  }
  return need;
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
    lim = X.limit > 0 ? X.limit * 0.9 : Infinity,
    /* opt.r: another yearly growth for this run (features/range.js: the lower and the higher line). Left out: R. */
    r = opt.r == null ? R : opt.r,
    rm = opt.r == null ? RM : Math.pow(1 + r, 1 / 12) - 1;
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
    /* the gates in order, each asked only when the one before it is open: the need of an age is the slow question, and
       most months stop at the cash or the debt */
    if (!(cash >= first)) return 0;
    if (!(hi <= 0.5)) return 2;
    if (!(cash >= target - 0.5)) return 3;
    const left = Math.max(0, toRet - m / 12),
      /* past the age the player picked to stop, the need is the one of the age they are by then: the years since that
         age do not have to be paid for any more */
      now = left > 0 ? null : fiNeed(c, c.age + m / 12, opt),
      ret = now == null ? needRet : Math.min(needRet, now);
    if (!(grow(inv, Math.round(left), ROTH, r) >= ret)) return 5;
    if (!(inv >= ret / Math.pow(1 + r, left))) return 6;
    return inv >= (now == null ? fiNeed(c, c.age + m / 12, opt) : now) ? 8 : 7;
  };
  /* THE ONE COAST DATE: the first month the money invested reaches the Coast number of that month. No gate stands in
     front of it. After the age the player picked to stop there is no Coast date. */
  let coastAt = null;
  const coasts = m => {
    const left = toRet - m / 12;
    if (coastAt == null && left > 0 && inv > 0 && inv >= needRet / Math.pow(1 + r, left)) coastAt = m;
  };
  coasts(0);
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
      inv *= 1 + rm;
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
    inv = inv * (1 + rm) + rest;
    coasts(m);
    const e = chain(m);
    if (e > era) {
      for (let k = era + 1; k <= e; k++) eraAt[k] = m;
      era = e;
    }
    if (era >= 8 && gs.every(g => g.need <= 0)) break;
    /* a once cost still being paid (opt.once) keeps the run going: the month after it is paid, money is left again */
    if (s === 0 && inv <= 0 && owe <= 0 && m > lastEnd) break;
  }
  return { M, eraAt, goalAt, share, runway, coastAt };
}
/* THE DATE EACH ERA SHOWS. One plan has one debt-free date and one Coast date, thus the two eras with those names read
   them (docs/krug-game-all-1/SITTING-4.md, Re-test, major 1):
   era 3: the month the last debt at 8% or more is paid in the player's own debt plan (dbMine in debts.js), at today's
          payments and with the extra a month of that plan. The run above puts all the money left toward it, so the run
          can end sooner: that is a what-if, not the date.
   era 7: coastAt. When the Coast number is reached already but the cushion is not full, `reached` is true and the
          month is the one the era opens.
   Each other era: the run. Returns { at: [months or null, by era], reached, more: months to the end of every debt when
   that is later than era 3, else null }. */
function debtDates(c) {
  if (!c.led || !(hiDebt(c) > 0) || typeof dbMine !== "function") return null;
  const P = dbMine(c),
    off = P.debts.filter(x => (c.debts[x.i] || {}).high).map(x => x.off);
  return { high: !off.length || off.some(x => x == null) ? null : Math.max(...off), all: P.months };
}
function eraDates(c, d, sim) {
  const at = ERAS.map((e, i) => (i <= d.era ? 0 : sim.eraAt[i] == null ? null : sim.eraAt[i])),
    out = { at, reached: false, more: null };
  const D = d.era < 3 ? debtDates(c) : null;
  if (D) {
    at[3] = D.high;
    if (D.all != null && D.high != null && D.all > D.high) out.more = D.all;
  }
  if (d.era < 7 && sim.coastAt === 0) out.reached = true;
  else if (d.era < 7 && at[7] != null && sim.coastAt != null) at[7] = sim.coastAt;
  return out;
}
/* THE ONE DATE WORK IS OPTIONAL. Each screen that names this age, date or number of years reads it here (or from
   freeAt(), which is this function's mo). It is the plan run month by month: the emergency fund, the high-interest
   debt and the goals come first, then the money is invested. The simple count d.yrs of derive() leaves those out, so
   it lands sooner: no screen shows it as the date (docs/krug-app-all-1/SITTING-3.md, major 5).
   { mo: months from today (0: now; null: not on the calendar), yrs, age (exact), at: the age as every screen writes
   it (rounded to the nearest year), need: the money that covers life at that age }. opt: as for goalSim. */
function workOptional(c, opt) {
  const mo = derive(c).era >= 8 ? 0 : goalSim(c, opt).eraAt[8];
  if (mo == null) return { mo: null, yrs: null, age: null, at: null, need: null };
  const age = c.age + mo / 12;
  return { mo, yrs: mo / 12, age, at: Math.round(age), need: fiNeed(c, age, opt) };
}
/* The time until work is optional, in words: "Now", "34.4 years", "7 months", or "Not on the calendar yet". */
function workOptionalIn(mo) {
  return mo == null ? "Not on the calendar yet" : mo <= 0 ? "Now" : durS(mo);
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
/* The high-interest debt: what is owed, the interest of a month (int), and mo, the months until it is gone. With the
   debts on the profile, mo is read off the one debt plan (dbMine in features/debts.js), so it is the date of every
   other screen; null: at today's payments it does not end. five: how much more a month clears it in five years.
   With only a total (no list of debts), the smallest card payment plus what is left over each month. */
function debtOutlook(c, d) {
  const bal = hiDebt(c);
  if (bal <= 0) return null;
  const r = hiRate(c) / 1200,
    M = c.take - c.spend,
    int = Math.round(bal * r),
    five = Math.round((bal * r) / (1 - Math.pow(1 + r, -60)) - (bal * r + bal * 0.01));
  if (M < 0) return { bal, rate: r * 1200, grow: true, perMo: Math.round(-M), int, five: Math.max(0, five) };
  const hot = i => !!(c.debts || [])[i] && !!c.debts[i].high,
    plan = c.led && typeof dbMine === "function" ? dbMine(c) : null,
    list = plan ? plan.debts.filter(x => hot(x.i)) : [];
  if (list.length) {
    const mo = list.some(x => x.off == null) ? null : Math.max(...list.map(x => x.off)),
      paid = list.reduce((a, x) => a + x.pay, 0) + plan.extra,
      in5 = Math.round((bal * r) / (1 - Math.pow(1 + r, -60)) - paid);
    return { bal, rate: r * 1200, mo, int, slow: mo == null || mo > 84, extra: plan.extra, five: Math.max(0, in5) };
  }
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
