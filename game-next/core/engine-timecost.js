/* ============================================================================
   SLAM the Game: core/engine-timecost.js
   PURPOSE     Version 13, the second part: what an hour and a debt cost. The one rate of a
               debt, the hours of work, the time ledger, the price of time, the one
               constraint, the big three and the keep rate.
   OUTPUT      14 functions. Names: APR_MID, debtRateGuess, debtRate, hoursOf, WORK_INC,
               workTake, timeLedger, TP_Q, TP_N, tpAsk, tpPrice, tpAll, BUYBACK, constraint,
               and 5 more.
   DEPENDS ON  core/engine-time.js and the files before it. This file was a part of
               core/engine-time.js until 2026-12-13 (and of core/engine.js until
               2026-12-11): the browser loads it right after, in the old order, so each name
               is found as before.
   RULES       The same rules as core/engine.js: no DOM, plain data in and out.
   ========================================================================= */
/* time ledger: what an hour is worth, to your money and to you */
/* THE ONE RATE OF A DEBT, in % a year, for every screen (the debt planner, the heavy-debt card, the time ledger):
   the rate typed in, else the middle of the band tapped, else a guess by kind. Before Nov 26 2026 the debt planner
   (features/debts.js) and this file had two tables: 8% to 15% was 11.5 there and 12 here, a typed rate without a band
   counted only there, and a debt with no answer was 20% or 5% there and 22% or 6% here. The second engine
   (tools/audit) found it. real: the rate is the player's own (typed or a band), not a guess. */
const APR_MID = { "Under 8%": 5, "8% to 15%": 11.5, "15% to 25%": 20, "Over 25%": 28, "No interest": 0 };
function debtRateGuess(x) {
  return /payday|cash advance/i.test(x.k || "") ? 300 : /famil|medical/i.test(x.k || "") ? 0 : x.high ? 20 : 5;
}
function debtRate(x) {
  if (x.rate != null && x.rate !== "" && isFinite(+x.rate) && +x.rate >= 0)
    return { r: +x.rate, real: x.ratecf == null || +x.ratecf > 0, typed: true };
  if (x.apr && APR_MID[x.apr] != null) return { r: APR_MID[x.apr], real: true, typed: false };
  return { r: debtRateGuess(x), real: false, typed: false };
}
function hoursOf(c) {
  const h = c.hrs || {};
  return { w: h.w == null ? 40 : h.w, cm: h.cm == null ? 4 : h.cm, s: !!h.s };
}
/* Income from work only: a job, a second job, side gigs, a business. Benefits, help from family and retirement
   income are not pay for hours, so the real hourly wage leaves them out. */
const WORK_INC = ["A main job", "A second job", "Side gigs", "My own business"];
function workTake(c) {
  if (!c.led || !(c.incs || []).length) return ownTake(c);
  return (c.incs || []).filter(x => !x.partner && WORK_INC.indexOf(x.k) >= 0).reduce((a, x) => a + (x.amt || 0), 0);
}
function timeLedger(c, d) {
  const h = hoursOf(c),
    wk = h.w + h.cm,
    pay = workTake(c),
    works = c.work !== "Retired" && h.w > 0 && pay > 0,
    wage = works && wk > 0 ? (pay * 12) / 52 / wk : 0,
    mw = (c.inv * R) / 8760;
  let dy = 0,
    dreal = true;
  if (c.led)
    c.debts.forEach(x => {
      if (x.amt > 0) {
        const r = debtRate(x);
        dy += (x.amt * r.r) / 100;
        if (!r.real || !x.s) dreal = false;
      }
    });
  else {
    dy = (c.debt * debtRateGuess({ high: c.high === "yes" })) / 100; /* the one guess (debtRate) */
    dreal = false;
  }
  const dc = dy / 8760;
  return {
    h,
    wk,
    pay,
    wage,
    mw,
    dc,
    dy,
    net: mw - dc,
    minsDay: wage > 0 ? ((mw * 24) / wage) * 60 : 0,
    crossInv: wage > 0 ? (wage * 8760) / R : null,
    cross: wage > 0 && mw >= wage,
    covers: c.take > 0 ? (c.inv * R) / 12 / c.take : 0,
    rw: h.s && isSharp(c, "take"),
    rm: c.led && c.invs.every(x => x.s),
    rd: dreal,
  };
}
const TP_Q = [
  { k: "family", h: 4, t: "An extra Saturday afternoon with people you love", a: [60, 150, 400] },
  { k: "rest", h: 3, t: "A free evening with nothing you have to do", a: [30, 75, 200] },
  { k: "chores", h: 3, t: "Three hours of cleaning and errands done for you", a: [30, 75, 180] },
  { k: "commute", h: 4, t: "An hour less travel to work, every week this month", a: [40, 100, 250] },
  { k: "work", h: 4, t: "Keep your evening and skip an extra 4-hour shift", a: [60, 120, 300] },
];
const TP_N = {
  family: "Time with people",
  rest: "Rest",
  chores: "Chores",
  commute: "Getting to work",
  work: "Extra work",
};
function tpAsk(i, ans) {
  const q = TP_Q[i % 5],
    r = Math.floor(i / 5);
  return { q, amt: r === 0 ? q.a[1] : ans[i - 5] === "time" ? q.a[2] : q.a[0] };
}
function tpPrice(q, a0, a1) {
  const lo = q.a[0],
    mid = q.a[1],
    hi = q.a[2],
    v = a0 === "time" ? (a1 === "time" ? hi * 1.25 : (mid + hi) / 2) : a1 === "time" ? (lo + mid) / 2 : lo * 0.6;
  return Math.round(v / q.h);
}
function tpAll(ans) {
  const o = {};
  TP_Q.forEach((q, i) => {
    o[q.k] = tpPrice(q, ans[i], ans[i + 5]);
  });
  return o;
}
const BUYBACK = [
  { k: "chores", n: "A house cleaner", cost: 35, hrs: 6 },
  { k: "chores", n: "Grocery delivery", cost: 12, hrs: 4 },
  { k: "chores", n: "A yard or lawn service", cost: 45, hrs: 4 },
];
/* panel fixes */
function constraint(c, d) {
  if (c.work === "Retired" || c.work === "Student") return null;
  const line = leverLine(c);
  if (c.take <= c.spend && c.take >= line)
    return {
      k: "spend",
      t: "The gap is your biggest lever",
      d: "More goes out than comes in right now. Until that flips, nothing else can move.",
    };
  if (c.take < line)
    return {
      k: "income",
      t: "Earning more is your biggest lever",
      d: "Cutting can only save what you spend. Earning has no ceiling. At this income, a raise or a side income moves you faster than any budget trick.",
    };
  return null;
}
function actionsDone(c) {
  return (
    Object.keys(c.nodes).length +
    Object.keys(c.skills).length +
    c.moves.length +
    c.paydays.length +
    c.diary.length +
    (c.goals || []).length
  );
}
function newbie(c, today) {
  return !c.demo && actionsDone(c) < 3 && !(c.base && daysBetween(c.base.d, today || todayISO()) >= 3);
}
function bigThree(c) {
  const g = k => {
    const r = c.spends.find(x => x.k === k);
    return r ? r.amt : 0;
  };
  const rows = ["Home", "Getting around", "Food"].map(k => ({
    k,
    amt: g(k),
    pct: c.take > 0 ? Math.round((g(k) / c.take) * 100) : 0,
  }));
  const tot = rows.reduce((a, x) => a + x.amt, 0);
  return {
    rows,
    tot,
    pct: c.take > 0 ? Math.round((tot / c.take) * 100) : 0,
    top: rows.slice().sort((a, b) => b.amt - a.amt)[0],
  };
}
function keepRate(c) {
  const r = c.take > 0 ? (c.take - c.spend) / c.take : 0,
    fam = c.home === "With family" && c.moveOut > 0;
  return {
    pct: Math.round(Math.max(-1, r) * 100),
    own: fam ? Math.round(((c.take - c.spend - c.moveOut) / Math.max(1, c.take)) * 100) : null,
  };
}
function futureCost(x, yrs) {
  return Math.round(x * Math.pow(1 + R, yrs));
}
