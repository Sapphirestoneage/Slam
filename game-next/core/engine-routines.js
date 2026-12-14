/* ============================================================================
   SLAM the Game: core/engine-routines.js
   PURPOSE     What repeats and what flows: the time frames and the schedules of the
               routines, the rivals and the role model, the seasons of the year, a row of
               cash flow and what it changes, and the month so far.
   OUTPUT      11 functions. Names: HZ, EFF_HZ, EVERY, nextDue, routineDue, routineLabel,
               RIVALS, rivalState, roleModel, SEASONS, seasonItems, invDue, flowRow,
               applyFlow, and 2 more.
   DEPENDS ON  core/engine-profile.js and the files before it. This file was a part of
               core/engine-profile.js until 2026-12-13 (and of core/engine.js until
               2026-12-11): the browser loads it right after, in the old order, so each name
               is found as before.
   RULES       The same rules as core/engine.js: no DOM, plain data in and out.
   ========================================================================= */
/* cash flow: money in, money spent, a debt payment, or a move between accounts. Every one updates the balances it touches. */
/* time frames for the path, and schedules for things that repeat */
const HZ = [
  ["today", "Today", "Things you can finish in minutes."],
  ["week", "This week", "An hour or two each."],
  ["month", "This month", "Takes a few weeks, or it's a habit to build."],
  ["year", "This year", "The long ones. Chip away at them."],
];
const EFF_HZ = { m: "today", h: "week", d: "week", w: "month", o: "month", M: "year" };
const EVERY = { week: "Every week", "2weeks": "Every 2 weeks", "1and15": "On the 1st and 15th", month: "Once a month" };
function nextDue(s, every) {
  if (every === "week") return addDays(s, 7);
  if (every === "2weeks") return addDays(s, 14);
  const d = parseISO(s);
  if (every === "1and15") {
    if (d.getDate() < 15) d.setDate(15);
    else {
      d.setDate(1);
      d.setMonth(d.getMonth() + 1);
    }
    return iso(d);
  }
  const day = d.getDate();
  d.setDate(1);
  d.setMonth(d.getMonth() + 1);
  d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()));
  return iso(d);
}
function routineDue(c, today) {
  return (c.routines || []).filter(r => r.next <= today);
}
function routineLabel(c, r) {
  const to = flowRow(c, r.to),
    nm = to ? to.k : "an account";
  return r.t === "pay"
    ? (r.auto ? "Confirm the " : "Pay ") +
        "$" +
        Math.round(r.amt).toLocaleString("en-US") +
        (r.auto ? " payment to " : " to ") +
        nm
    : (r.auto ? "Confirm the " : "Move ") +
        "$" +
        Math.round(r.amt).toLocaleString("en-US") +
        (r.auto ? " transfer into " : " into ") +
        nm;
}
/* role model (someone to aim at) and rival (someone close enough to catch) */
const RIVALS = {
  easy: { n: "Coasting Casey", r: 0.03, d: "Saves a little when it's easy." },
  normal: { n: "Everyday Riley", r: 0.08, d: "Saves 8% of take-home, every month." },
  hard: { n: "Steady Jordan", r: 0.15, d: "Saves 15% and never misses a month." },
  expert: { n: "Relentless Morgan", r: 0.3, d: "Saves 30% and optimizes everything." },
  nepo: {
    n: "Trust-fund Taylor",
    r: 0.05,
    head: 100000,
    d: "Started with $100,000 from family. You win this one by not caring.",
  },
};
function rivalState(c, d, today, key) {
  const R = RIVALS[key] || RIVALS.normal,
    b = c.base || c.hist[0] || { d: today, nw: d.nw },
    days = Math.max(0, daysBetween(b.d, today)),
    you = Math.round(d.nw - b.nw),
    them = Math.round((c.take * R.r * days) / 30.4) + (R.head || 0);
  return { R, days, you, them, gap: you - them };
}
function roleModel(c) {
  const yrs = Math.max(0, c.age - 22),
    nw = Math.round(futureValueMonthly(900, yrs) / 1000) * 1000;
  return { yrs, nw, cushion: Math.max(3, Math.round(c.age / 5)) };
}
/* things that only matter at certain times of year */
const SEASONS = [
  {
    k: "tax",
    from: "01-15",
    to: "04-15",
    t: "Tax season",
    items: [
      [
        "forms",
        "Gather your tax forms",
        "W-2s come from jobs. 1099s come from gigs and banks. Most arrive by mid-February.",
      ],
      ["file", "File your tax return", "Free filing exists if your income is modest. The deadline is April 15."],
      ["refund", "Decide where your refund goes", "Pick before it lands: cushion, debt or investing."],
      [
        "hsa",
        "Save your HSA receipts",
        "Keep each health receipt with your tax papers. Your HSA can pay you back for it later.",
        "health",
      ],
    ],
  },
  {
    k: "oe",
    from: "11-01",
    to: "11-30",
    t: "Open enrollment month",
    items: [
      [
        "enroll",
        "Open enrollment check",
        "Many health plans let you pick next year's plan in the fall. Your window is on your benefits page.",
        "health",
      ],
      [
        "cover",
        "Is my coverage still right?",
        "Once a year, check that your cover still fits your life, your home and your people.",
        "insurance",
      ],
    ],
  },
  {
    k: "ye",
    from: "12-01",
    to: "12-31",
    t: "Before the year ends",
    items: [
      ["fsa", "Use up your health spending account", "Some accounts lose leftover money on December 31. Check yours."],
      [
        "retire",
        "Check this year's retirement savings",
        "See how close you are to what you planned, and top up if you can.",
      ],
      [
        "give",
        "Do your giving before December 31",
        "If you plan to give this year, do it now so it counts for this year.",
      ],
    ],
  },
];
function seasonItems(c, today) {
  const md = today.slice(5),
    y = today.slice(0, 4),
    out = [];
  SEASONS.forEach(S => {
    if (md >= S.from && md <= S.to)
      S.items.forEach(it => {
        const id = y + ":" + S.k + ":" + it[0];
        if (!(c.season && c.season[id])) out.push({ id, t: it[1], d: it[2], s: S.t });
      });
  });
  return out;
}
function invDue(c, today) {
  return c.invs.length > 0 && c.placed && (!c.invUpd || daysBetween(c.invUpd, today) >= 30);
}
function flowRow(c, key) {
  if (!key) return null;
  const p = key.split(":");
  return rowsOf(c, p[0])[+p[1]] || null;
}
function applyFlow(c, f) {
  const before = derive(c).nw,
    from = flowRow(c, f.from),
    to = flowRow(c, f.to);
  let amt = Math.max(0, Math.round(f.amt));
  if (f.t === "in") {
    if (to) to.amt += amt;
  } else if (f.t === "out") {
    if (from) {
      if (f.from.startsWith("debt")) from.amt += amt;
      else from.amt = Math.max(0, from.amt - amt);
    }
  } else if (f.t === "pay") {
    if (to) {
      amt = Math.min(amt, to.amt);
      to.amt -= amt;
    }
    if (from) from.amt = Math.max(0, from.amt - amt);
  } else if (f.t === "xfer") {
    if (from) from.amt = Math.max(0, from.amt - amt);
    if (to) to.amt += amt;
  }
  syncAll(c);
  const m = {
    d: f.d,
    t: f.t,
    amt,
    cat: f.cat || null,
    src: f.src || null,
    fk: from ? from.k : null,
    k: to ? to.k : from ? from.k : "",
    delta: Math.round(derive(c).nw - before),
  };
  c.moves.push(m);
  return m;
}
function monthSpent(c, ym) {
  const o = {};
  c.moves
    .filter(m => m.t === "out" && m.d.slice(0, 7) === ym && m.cat)
    .forEach(m => {
      o[m.cat] = (o[m.cat] || 0) + m.amt;
    });
  return o;
}
function monthMoves(c, ym) {
  const o = { paid: 0, extra: 0, saved: 0, cost: 0, in: 0, out: 0, pay: 0, xfer: 0, delta: 0, n: 0 };
  c.moves
    .filter(m => m.d.slice(0, 7) === ym)
    .forEach(m => {
      o[m.t] += m.amt;
      o.delta += m.delta;
      o.n++;
    });
  return o;
}
