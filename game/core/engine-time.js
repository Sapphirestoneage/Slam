/* ============================================================================
   SLAM the Game: core/engine-time.js
   PURPOSE     Version 13: time is the currency. Goals and their blocks, how a choice moves
               a date, safe to spend, the rate of a debt, the time ledger, the price of
               time, and the one constraint.
   OUTPUT      26 functions. Names: LASTCHECK, GOAL_K, GOAL_ONE, BLOCKS, BLOCK_STEP,
               niceAmt, goalTypical, goalAmts, goalEraHint, hiDebt, fmtDur, goalFit,
               goalBlock, timeShift, and 23 more.
   DEPENDS ON  core/engine.js and the files before it. This file was a part of
               core/engine.js until 2026-12-11: the browser loads it right after, in the old
               order, so each name is found as before.
   RULES       The same rules as core/engine.js: no DOM, plain data in and out.
   ========================================================================= */
/* ===== v13: time is the currency. Every money choice moves a date. ===== */
const LASTCHECK = "November 2026";
const GOAL_K = [
  ["Trip", 3000, 4],
  ["Home", 40000, 5],
  ["Car", 12000, 4],
  ["Wedding", 20000, 4],
  ["Sabbatical", 15000, 6],
  ["Quit my job", 30000, 7],
  ["Help family", 5000, 4],
  ["Something else", 2000, 4],
];
const GOAL_ONE = {
  Trip: "A big trip.",
  Home: "A down payment on a place of your own.",
  Car: "Buying a car with cash, or most of it.",
  Wedding: "Yours, or helping with one.",
  Sabbatical: "Months off work, paid for ahead of time.",
  "Quit my job": "A year of living costs set aside, so you can leave.",
  "Help family": "Money to help someone you love.",
  "Something else": "Anything. You can name it.",
};
const BLOCKS = {
  money: ["Money", "There isn't enough left over each month yet."],
  time: ["Time", "It fits, but it takes longer than you want to wait."],
  energy: ["Energy", "You're stretched thin, and this needs more than you have right now."],
  skill: ["Skill", "You'd need to be able to do something you can't do yet."],
  knowledge: ["Knowledge", "You don't know how it works yet."],
  people: ["People or permission", "Someone else has to say yes first."],
  fear: ["Fear", "Something about it scares you."],
  rules: ["Rules", "Age, credit score or eligibility is in the way."],
};
const BLOCK_STEP = {
  money: "The fix is a bigger gap between what comes in and what goes out. Earning more usually moves it fastest.",
  time: "Place it in an earlier era, shrink the price, or send it a bigger share on payday.",
  energy: "Pick the smallest step on your path this week and nothing else. Energy comes back.",
  skill: "Find the skill under Skills and do its first step.",
  knowledge: "Ask one person who has done it, or look the words up in the Glossary.",
  people: "Have the conversation. Write down the one question you need answered.",
  fear: "Say the fear out loud to someone you trust. Naming it is the first step.",
  rules: "Find the exact rule and the date or number that unlocks it.",
};
function niceAmt(x) {
  const s = [
    500, 1000, 1500, 2000, 2500, 3000, 4000, 5000, 7500, 10000, 12000, 15000, 20000, 25000, 30000, 40000, 50000, 60000,
    75000, 100000, 150000, 200000,
  ];
  return s.reduce((a, b) => (Math.abs(b - x) < Math.abs(a - x) ? b : a));
}
function goalTypical(c, k) {
  /* features/family.js: the Yeshiva tuition goal's amount (its community presets, or the player's own) */
  const fam = typeof famGoalTypical === "function" ? famGoalTypical(c, k) : undefined;
  if (fam !== undefined) return fam;
  const g = GOAL_K.find(x => x[0] === k) || GOAL_K[7];
  return k === "Quit my job" ? niceAmt(c.spend * 12) : k === "Sabbatical" ? niceAmt(c.spend * 6) : g[1];
}
function goalAmts(c, k) {
  const t = goalTypical(c, k),
    o = [];
  if (t == null) return o; /* no usual amount (a goal the player prices): the exact amount is typed */
  [0.25, 0.5, 1, 2, 4].forEach(m => {
    const v = niceAmt(t * m);
    if (!o.includes(v)) o.push(v);
  });
  return o;
}
function goalEraHint(k) {
  return (GOAL_K.find(x => x[0] === k) || GOAL_K[7])[2];
}
function hiDebt(c) {
  return c.led
    ? c.debts.filter(x => x.high && x.amt > 0).reduce((a, x) => a + x.amt, 0)
    : c.high === "yes"
      ? c.debt
      : 0;
}
/* one month at a time: goals take their share, the rest follows the eras (cushion, heavy debt, full cushion, investing) */
function fmtDur(mo) {
  const days = Math.round(mo * 30.44);
  if (days < 1) return "less than a day";
  if (days === 1) return "1 day";
  if (days < 14) return days + " days";
  if (days < 84) return Math.round(days / 7) + " weeks";
  if (mo < 23.5) return Math.round(mo) + " months";
  const y = Math.floor((mo + 0.5) / 12),
    r = Math.round(mo - y * 12);
  return y + (y === 1 ? " year" : " years") + (r > 0 ? " and " + r + (r === 1 ? " month" : " months") : "");
}
function goalFit(c, g, sim) {
  const at = sim.goalAt[g.id];
  return at != null && c.age + at / 12 <= c.death;
}
function goalBlock(c, g, sim) {
  if (g.blk) return g.blk;
  const sc = c.caught && c.caught.score;
  if (g.k === "Home" && (sc === "Under 580" || sc === "580 to 669")) return "rules";
  return sim.M <= 0 ? "money" : "time";
}
/* how far the nearest goal and the next era move when something changes */
function timeShift(c, opt) {
  const a = goalSim(c),
    b = goalSim(c, opt),
    goals = [],
    d = derive(c);
  (c.goals || []).forEach(g => {
    if (g.done || g.era == null) return;
    const x = a.goalAt[g.id],
      y = b.goalAt[g.id];
    if (x == null) return;
    if (y == null) goals.push({ n: g.n, was: x, by: null });
    else if (Math.abs(y - x) > 0.03) goals.push({ n: g.n, was: x, by: y - x });
  });
  goals.sort((p, q) => p.was - q.was);
  let era = null;
  for (let e = d.era + 1; e <= 8; e++) {
    if (a.eraAt[e] != null && a.eraAt[e] > 0) {
      const y = b.eraAt[e];
      era = { e, n: ERAS[e].n, was: a.eraAt[e], by: y == null ? null : y - a.eraAt[e] };
      break;
    }
  }
  return { goals, era, a, b };
}
function shiftLine(ts) {
  const g = ts.goals[0];
  if (g)
    return g.by == null
      ? g.n + " comes off the calendar until there's a gap again"
      : g.n + " moves " + (g.by > 0 ? "back " : "closer by ") + fmtDur(Math.abs(g.by));
  const e = ts.era;
  if (e && (e.by == null || Math.abs(e.by) > 0.03))
    return e.by == null
      ? e.n + " comes off the calendar until there's a gap again"
      : e.n + " moves " + (e.by > 0 ? "back " : "closer by ") + fmtDur(Math.abs(e.by));
  return null;
}
/* what is left of free-to-spend this month */
function flexLeft(c, d, today) {
  const fs = freeToSpend(c, d),
    sp = monthSpent(c, today.slice(0, 7)),
    used = (sp["Food"] || 0) + (sp["Fun and everything else"] || 0),
    dt = parseISO(today),
    dim = new Date(dt.getFullYear(), dt.getMonth() + 1, 0).getDate(),
    daysLeft = dim - dt.getDate() + 1,
    logged = Object.keys(sp).length > 0;
  return {
    free: fs.free,
    used,
    logged,
    daysLeft,
    dim,
    left: Math.max(0, Math.round(logged ? fs.free - used : (fs.free * daysLeft) / dim)),
    real: fs.real,
  };
}
const m$ = n =>
  typeof roughOn === "function" && roughOn()
    ? enRough(n) || "$0" /* Rough numbers: the same range as money() */
    : (n < 0 ? "-" : "") + "$" + Math.round(Math.abs(n)).toLocaleString("en-US");
/* "Is it safe to spend this?" Never a flat no. Always the trade. */
function safeSpend(c, d, amt, monthly, today) {
  const fl = flexLeft(c, d, today),
    M = c.take - c.spend,
    math = [],
    lines = [];
  let light = "green",
    head = "",
    alt = null;
  const hz = c.payKnown && c.payNext < "9000" && c.payNext >= today ? c.payNext : addDays(today, 14),
    up = (c.routines || []).filter(r => r.next <= hz).reduce((a, r) => a + r.amt, 0),
    chk = (c.cashes || []).find(x => x.k === "Checking");
  math.push(
    "Free to spend each month: " + m$(fl.free) + " (money in " + m$(c.take) + ", minus bills, minus your goals)."
  );
  math.push(
    fl.logged
      ? "Logged so far this month on food and fun: " + m$(fl.used) + ". Left: " + m$(fl.left) + "."
      : "Nothing logged this month, so the game counts " +
          fl.daysLeft +
          " of " +
          fl.dim +
          " days: " +
          m$(fl.left) +
          " left."
  );
  if (monthly) {
    const ts = timeShift(c, { monthly: amt }),
      sl = shiftLine(ts),
      M2 = M - amt;
    math.push("Left over each month now: " + m$(M) + ". With this added: " + m$(M2) + ".");
    math.push(
      m$(amt) +
        " a month is " +
        m$(amt * 12) +
        " a year. Covering it for good takes about " +
        m$((amt * 12) / SWR) +
        " invested (" +
        m$(amt * 12) +
        " divided by 4%)."
    );
    if (M2 < 0) {
      light = "red";
      head = "Yes, as a swap.";
      lines.push("On top of what you spend now, " + m$(-M2) + " more would go out than comes in each month.");
      lines.push("It works if " + m$(amt) + " of something else comes out to make room.");
    } else if (sl) {
      light = "yellow";
      head = "Yes, and " + sl + ".";
      lines.push("That's " + m$(amt * 12) + " a year that was headed to your goals.");
      alt = "Yes with nothing moving, if it replaces " + m$(amt) + " of what you already spend on food and fun.";
    } else {
      head = "Yes.";
      lines.push("It fits in the gap between what comes in and what goes out, and no date moves.");
    }
  } else {
    const over = amt - fl.left;
    if (over <= 0) {
      head = "Yes.";
      lines.push("It fits inside your free-to-spend. Nothing else moves.");
      lines.push(m$(fl.left - amt) + " left for food and fun until the month ends.");
    } else {
      const after = d.cash - amt,
        floor = d.g[4] ? d.target * c.spend : Math.min(1000, d.cash),
        ts = timeShift(c, { once: over }),
        sl = shiftLine(ts),
        din = Math.max(1, Math.ceil(over / 40)),
        wait =
          M > 0
            ? "Or wait about " + fmtDur(over / M) + ", and it's a clean yes."
            : fl.left > 0
              ? "Or keep it to " + m$(fl.left) + " and it's a yes today."
              : "Or find " + m$(over) + " to trim somewhere else first, and it's a yes.";
      math.push("Over your free-to-spend by " + m$(over) + ". Cash after spending it: " + m$(after) + ".");
      if (M > 0)
        math.push(
          "Left over each month: " + m$(M) + ". So " + m$(over) + " takes about " + fmtDur(over / M) + " to make back."
        );
      if (after >= floor - 0.5) {
        light = "yellow";
        head = sl ? "Yes, and " + sl + "." : "Yes, and it comes out of money you were saving.";
        lines.push(
          (fl.left > 0 ? m$(fl.left) + " comes from free-to-spend. The other " : "The ") +
            m$(over) +
            " comes from money that was headed to your goals."
        );
        alt =
          over <= 200 && over <= fl.free * 0.6
            ? "Yes with nothing moving, if you skip about " +
              din +
              " dinner" +
              (din === 1 ? "" : "s") +
              " out this month."
            : wait;
      } else if (after >= Math.max(1000, c.spend)) {
        light = "yellow";
        head = "Yes, and your cushion dips to " + m$(after) + ".";
        lines.push(
          "That's about " +
            Math.round((after / Math.max(1, c.spend)) * 10) / 10 +
            " months of bills, under your full emergency fund of " +
            m$(d.target * c.spend) +
            "."
        );
        if (sl) lines.push("And " + sl + ".");
        alt = wait;
      } else if (after >= 0) {
        light = "red";
        head = "You can, and the price is your cushion.";
        const wk = Math.round((after / Math.max(1, c.spend)) * 4.35);
        lines.push(
          "Your cash drops to " +
            m$(after) +
            ", " +
            (wk < 1 ? "less than a week" : "about " + wk + " week" + (wk === 1 ? "" : "s")) +
            " of bills."
        );
        if (sl) lines.push("And " + sl + ".");
        alt = wait;
      } else {
        const short = -after;
        light = "red";
        head = "You can, but it would go on a card or a loan.";
        lines.push(
          "Your cash covers " +
            m$(Math.max(0, d.cash)) +
            " of it. Borrowing the other " +
            m$(short) +
            " at about 22% a year costs about " +
            m$(short * 0.22 * 0.54) +
            " in interest if you take a year to pay it back."
        );
        if (sl) lines.push("And " + sl + ".");
        math.push(
          "Interest: " +
            m$(short) +
            " at 22%, paid down evenly over 12 months, is about " +
            m$(short * 0.22 * 0.54) +
            "."
        );
        alt = wait;
      }
    }
  }
  if (d.dryShort && !monthly) {
    if (light === "green") light = "yellow";
    lines.push(
      "Heads up: slow months are coming and your cushion doesn't cover them yet. You still need about " +
        m$(d.dryNeed - d.cash) +
        " set aside."
    );
  }
  if (up > 0) {
    math.push("Scheduled payments before your next payday: " + m$(up) + ".");
    if (chk && !monthly && chk.amt - up - amt < 0) {
      if (light === "green") light = "yellow";
      lines.push(
        "Heads up: " +
          m$(up) +
          " in scheduled payments comes out of checking before your next payday. Move money over first."
      );
    }
  }
  return { amt, monthly: !!monthly, light, head, lines, alt, math, left: fl.left, real: fl.real };
}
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
