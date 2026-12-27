/* ============================================================================
   SLAM the Game: features/look.js
   PURPOSE     The showcase screens of the dashboard look (DESIGN.md, "Reference: Tally"), built from the
               kit in screens/dash.js: the stat row of Home; the stat row, the order and the Time-Money
               dial of the Debt plan; the dashboard of My Money (net worth over time, the mix, where it
               goes, in and out by month) and the sort of its lists; the goal cards of My Goals and the
               dial of one goal; the pay period of Next Steps (a day strip, the bills left, the money
               coming in).
   INPUT       The profile c and the derived numbers d. The calendar (calOf, games2.js). The open sheet.
   OUTPUT      Math: lkHome, lkMoney, lkPeriod, lkGoal, lkOrder, lkNwRange, lkNwText (net worth as a range).
               The breakdown sheet of each top tile: lkBreakSheet (action lkbrk). Parts of functions in other files:
               homeStatRow (Home, ux.js), dbSheetLook (dbSheet, debts.js), moneyTabLook (moneyTab, ui.js),
               ledOrder and ledSortChips (moneyTabBase, ui.js), goalCardLook (goalsCard, ui.js),
               goalViewLook (goalView, ui.js), planTabPeriod (planTab, planner.js).
               Actions (ACT): lkbrk, ledsort. A listener for the end of a drag on a dial (change).
   DEPENDS ON  screens/dash.js, screens/ui.js, core/engine.js (freeToSpend, derive), features/debts.js,
               features/games2.js (calOf).
   RULES       The math functions (lk...) return numbers; the parts only show them. No red.
   ========================================================================= */

/* ---------- math ---------- */
/* The four numbers of the Home stat row. */
function lkHome(c, d) {
  const f = freeToSpend(c, d),
    /* run 16: a player with debts on the profile has a payoff run before the ledger is on, as the Results cards do */
    plan = typeof dbPlan === "function" && (c.led || dbLive(c).length) ? dbMine(c) : null,
    hi = plan ? plan.debts.filter(x => x.apr >= 0.08 && x.bal > 0) : [],
    gs = (c.goals || []).filter(g => !g.done);
  let goal = null;
  if (gs.length && typeof goalSim === "function") {
    const sim = goalSim(c),
      all = goalSim(c, { all: true });
    gs.forEach(g => {
      const gi = goalInfo(c, d, g, sim, all);
      if (gi.fit && (goal === null || gi.at < goal.at)) goal = { n: g.n, at: gi.at, real: gi.real };
    });
  }
  return {
    free: { v: Math.max(0, f.free), real: !!f.real },
    nw: (() => {
      const N = lkNwText(c, d);
      return { v: d.nw, real: !N.range && N.st !== "Guess", txt: N.txt, st: N.st, gap: N.gap };
    })(),
    goal,
    hi: !plan
      ? { none: c.high !== "yes", months: null, guess: true, open: !balKnown(c, "debt") }
      : !hi.length
        ? /* a player of the opening who was not asked about debts yet: "nothing owed" is a Guess until setup asks */
          { none: true, guess: !balKnown(c, "debt"), open: !balKnown(c, "debt") }
        : {
            none: false,
            months: hi.some(x => x.off == null) ? null : Math.max(...hi.map(x => x.off)),
            guess: dbStatus(c) === "Guess",
          },
  };
}
/* NET WORTH, NEVER MISLEADING (UX pass, item 4). Each row gives a low and a high:
   a typed number (cf 3) is itself; a range chip is its range; a Guess is its range, or half to one and a half.
   Own (cash and investments) minus owe (debts). One number only when low and high meet. */
const LK_NW_RK = { cashes: "cash", invs: "inv", debts: "debt" };
function lkRangeOfLabel(lab, v) {
  const n = s => {
    const m = String(s).match(/\$([\d,.]+)\s*(k|million)?/i);
    if (!m) return null;
    const x = parseFloat(m[1].replace(/,/g, ""));
    return m[2] ? x * (/million/i.test(m[2]) ? 1e6 : 1e3) : x;
  };
  if (/^nothing|^almost nothing/i.test(lab)) return [0, v > 0 ? v * 2 : 0];
  if (/few hundred/i.test(lab)) return [100, 1000];
  if (/^under/i.test(lab)) return [0, n(lab)];
  if (/^over/i.test(lab)) return [n(lab), n(lab) * 2];
  const p = lab.split(/\s+to\s+/i);
  return p.length === 2 && n(p[0]) != null && n(p[1]) != null ? [n(p[0]), n(p[1])] : null;
}
function lkRowRange(x, sec) {
  const v = +x.amt || 0;
  if (x.s && (x.cf || 0) >= 3) return [v, v];
  /* a range chip of setup keeps its own range [low, high, the amount it was for] (features/amounts.js).
     A later change of the amount makes the range old, so it counts only for the same amount. */
  if (x.s && Array.isArray(x.rg) && x.rg.length === 3 && +x.rg[2] === v) return [+x.rg[0], +x.rg[1]];
  const rs = (typeof RANGES !== "undefined" && RANGES[LK_NW_RK[sec]]) || [],
    hit = rs.find(r => r[0] === v),
    r = hit ? lkRangeOfLabel(hit[1], v) : null;
  if (r) return r;
  if (x.s) return [v, v]; /* entered by the player, not a range midpoint */
  return [Math.round(v * 0.5), Math.round(v * 1.5)];
}
function lkNwRange(c, d) {
  d = d || derive(c);
  if (!c.led) {
    const nw = d.nw;
    return {
      lo: Math.round(nw - Math.abs(nw) * 0.5 - 1000),
      hi: Math.round(nw + Math.abs(nw) * 0.5 + 1000),
      mid: nw,
      st: "Guess",
    };
  }
  const own = [].concat(
      (c.cashes || []).filter(x => !x.hold).map(x => [x, "cashes"]),
      (c.invs || []).map(x => [x, "invs"])
    ),
    owe = (c.debts || []).filter(x => x.amt > 0).map(x => [x, "debts"]);
  let lo = 0,
    hi = 0;
  own.forEach(([x, k]) => {
    const r = lkRowRange(x, k);
    lo += r[0];
    hi += r[1];
  });
  owe.forEach(([x, k]) => {
    const r = lkRowRange(x, k);
    lo -= r[1];
    hi -= r[0];
  });
  const rows = own.concat(owe).map(z => z[0]);
  return { lo, hi, mid: d.nw, st: rows.length ? knSt(rows) : "Guess" };
}
/* Short money: $10k, $1.2M. */
function lkK(v) {
  if (typeof roughOn === "function" && roughOn()) return money(v); /* Rough numbers: the range of money() */
  const a = Math.abs(v),
    sg = v < 0 ? "-" : "";
  if (a >= 1e6) return sg + "$" + Math.round(a / 1e5) / 10 + "M";
  if (a >= 1e4) return sg + "$" + Math.round(a / 1e3) + "k";
  if (a >= 1e3) return sg + "$" + Math.round(a / 100) / 10 + "k";
  return money(v);
}
/* The words: "about $10k to $110k" while it is a range, else the one number. */
function lkNwText(c, d) {
  const R = lkNwRange(c, d);
  /* nothing owned and nothing owed is answered: net worth is not known, it is not the guesses of a new game */
  if (c.led && ["cash", "inv", "debt"].every(k => !balKnown(c, k)))
    return Object.assign(R, { range: false, st: "Guess", txt: BAL_OPEN, gap: "" });
  /* a part that nobody answered makes the whole a Guess, and the tile names the part */
  const miss = c.led ? BAL_KEYS.filter(k => !balKnown(c, k)).map(k => BAL_NAME[k]) : [];
  if (miss.length) R.st = "Guess";
  return Object.assign(R, {
    gap: miss.length ? "without your " + miss.join(" and ") : "",
    range: R.lo !== R.hi,
    txt: R.lo !== R.hi ? "about " + lkK(R.lo) + " to " + lkK(R.hi) : money(R.mid),
  });
}

/* EVERY TILE OPENS (UX pass, item 7). One breakdown sheet for Net worth, Cash, Invested and You owe: each
   account or debt, its amount and its state. A tap on a line changes it (rowedit). */
const LK_RETIRE = /retirement|ira|401|403|457|tsp|pension/i;
const LK_BRK = {
  nw: ["Net worth", "What you own, minus what you owe."],
  cash: ["Cash", "Money you can reach this week."],
  inv: ["Invested", "Each investment account."],
  debt: ["You owe", "Each debt, with what is left to pay."],
};
function lkBreakRows(c, sec) {
  return (c[sec] || [])
    .map((x, i) => ({ x, i }))
    .filter(o => (sec === "cashes" ? !o.x.hold : true) && (sec !== "debts" || o.x.amt > 0));
}
function lkBreakList(c, sec, sign) {
  const L = lkBreakRows(c, sec);
  if (!L.length) return `<div class="small muted">None yet.</div>`;
  const anyRet = sec === "invs" && L.some(o => LK_RETIRE.test(o.x.k));
  return (
    L.map(o => {
      const st = c.led ? knSt([o.x]) : "Guess";
      return `<button class="rowbtn" data-a="rowedit" data-k="${sec}" data-v="${o.i}"><span>${esc(lkName(o.x, sec))}${LK_RETIRE.test(o.x.k) && sec === "invs" ? `<div class="tiny muted">Before taxes</div>` : ""}</span><span class="row" style="gap:8px"><b class="${st === "Guess" ? "guess" : ""}">${sign}${money(o.x.amt)}</b>${kitPill(st)}<span class="caret"><i class=chev aria-hidden=true></i></span></span></button>`;
    }).join("") +
    (anyRet ? `<div class="tiny muted">Before taxes. Some of this goes to taxes when you take it out.</div>` : "")
  );
}
/* "💵 Cash: $X" with a small status tag, over the lines of the group (UX pass, item 23). */
function lkGroupHead(c, sec, icon, n) {
  const L = lkBreakRows(c, sec);
  if (!L.length) return "";
  const st = c.led ? knSt(L.map(o => o.x)) : "Guess";
  return `<div class="row between small" style="margin-top:4px"><span><span aria-hidden="true">${icon}</span> <b>${n}: ${money(rsum(L.map(o => o.x)))}</b></span>${kitPill(st)}</div>`;
}
/* An account that was rolled over into another one: a greyed line, not a number (c.x.rolled, amounts.js). */
function lkRolled(c) {
  const r = (c.x && c.x.rolled) || {};
  return Object.keys(r)
    .map(
      f =>
        `<div class="small muted" style="opacity:.6">${esc(/401/.test(f) ? "401(k)" : f)} (rolled over to ${esc(r[f])})</div>`
    )
    .join("");
}
function lkBreakSheet() {
  const c = C(),
    d = D || derive(c),
    k = (W && W.v) || "nw",
    B = LK_BRK[k] || LK_BRK.nw,
    N = lkNwText(c, d),
    sum = rows => rsum(rows.map(o => o.x)),
    guessAreas = { nw: ["cash", "inv", "debt"], cash: ["cash"], inv: ["inv"], debt: ["debt"] }[k] || ["cash"];
  let big, body;
  if (k === "nw") {
    big = N.txt;
    body =
      `<div class="eyebrow" style="margin-top:6px">What you own</div>` +
      lkGroupHead(c, "cashes", "💵", "Cash") +
      lkBreakList(c, "cashes", "") +
      lkGroupHead(c, "invs", "📈", "Investments") +
      lkBreakList(c, "invs", "") +
      lkRolled(c) +
      `<div class="eyebrow" style="margin-top:6px">What you owe</div>` +
      lkBreakList(c, "debts", "-") +
      `<div class="tiny muted">${money(sum(lkBreakRows(c, "cashes")) + sum(lkBreakRows(c, "invs")))} you own, minus ${money(sum(lkBreakRows(c, "debts")))} you owe.${N.range ? " Each guess is a range, so the total is a range." : ""}</div>`;
  } else {
    const sec = { cash: "cashes", inv: "invs", debt: "debts" }[k];
    big = money(sum(lkBreakRows(c, sec)));
    body = lkBreakList(c, sec, k === "debt" ? "-" : "") + (k === "inv" ? lkRolled(c) : "");
  }
  const st =
    k === "nw"
      ? N.st
      : c.led
        ? knSt(lkBreakRows(c, { cash: "cashes", inv: "invs", debt: "debts" }[k]).map(o => o.x))
        : "Guess";
  return (
    head(B[1], B[0]) +
    `<div class="row between"><div class="big ${st === "Guess" ? "guess" : ""}" data-fid="v:brk">${big}</div>${kitPill(st)}</div>` +
    (st === "Guess" && typeof whereFrom === "function" ? whereFrom(c, guessAreas) : "") +
    `<div class="stack" style="gap:6px">${body}</div>` +
    (k === "debt" && (c.debt || 0) > 0
      ? `<button class="ghost wide" data-a="debtplan">Open the debt plan</button>`
      : "") +
    `<button class="ghost wide" data-a="close">Close</button>`
  );
}

/* The dashboard of My Money. */
function lkMoney(c, d, today) {
  today = today || todayISO();
  const hist = (c.hist || []).filter(h => h && typeof h.nw === "number").slice(-12),
    mix = (c.cashes || [])
      .filter(x => !x.hold && x.amt > 0)
      .map(x => ({ l: lkName(x, "cashes"), v: x.amt }))
      .concat((c.invs || []).filter(x => x.amt > 0).map(x => ({ l: lkName(x, "invs"), v: x.amt })))
      .sort((a, b) => b.v - a.v),
    where = (c.spends || [])
      .filter(x => x.amt > 0)
      .map(x => ({ l: lkName(x, "spends"), v: x.amt }))
      .sort((a, b) => b.v - a.v),
    months = [];
  const t = parseISO(today);
  for (let i = 5; i >= 0; i--) {
    const dt = new Date(t.getFullYear(), t.getMonth() - i, 1),
      ym = iso(dt).slice(0, 7),
      f = typeof monthFlow === "function" ? monthFlow(c, ym) : { inn: 0, out: 0, n: 0 };
    months.push({ l: DK_MON[dt.getMonth()], ym, inn: f.inn, out: f.out + (f.debt || 0), n: f.n });
  }
  return {
    nw: d.nw,
    nwTxt: lkNwText(c, d).txt,
    cash: rsum((c.cashes || []).filter(x => !x.hold)),
    inv: c.inv || 0,
    debt: c.debt || 0,
    real: sharpPct(c) >= 100,
    hist: hist.map(h => h.nw).concat(hist.length ? [d.nw] : []),
    histFrom: hist.length ? hist[0].d : null,
    mix: lkTop(mix, 5),
    where: lkTop(where, 5),
    logged: months.some(m => m.n > 0) ? months : null,
    take: c.take || 0,
    spend: c.spend || 0,
  };
}
/* The biggest parts, and the rest as "Everything else". */
function lkTop(parts, n) {
  if (parts.length <= n) return parts;
  const rest = parts.slice(n - 1).reduce((t, p) => t + p.v, 0);
  return parts.slice(0, n - 1).concat([{ l: "Everything else", v: rest }]);
}
function lkName(x, sec) {
  return typeof rowName === "function" ? rowName(x, sec) : x.k;
}
/* The pay period: the next 14 days, the bills before the next payday, the money coming in. */
function lkPeriod(c, d, today) {
  today = today || todayISO();
  const k = typeof calOf === "function" ? calOf(c) : { pay: [], rent: [], bills: [], debt: [], s: false, src: [] },
    t = parseISO(today),
    row = n => ((c.spends || []).find(r => r.k === n) || { amt: 0 }).amt,
    mins = (c.debts || []).reduce((a, x) => a + (x.amt > 0 ? (typeof dbPay === "function" ? dbPay(x).v : 0) : 0), 0),
    days = [],
    bills = [],
    income = [];
  let next = null;
  for (let i = 0; i < 31; i++) {
    const dt = new Date(t.getFullYear(), t.getMonth(), t.getDate() + i),
      dm = dt.getDate(),
      lab = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][dt.getDay()] + " " + dm,
      when = DK_MON[dt.getMonth()] + " " + dm,
      pay = k.pay.includes(dm) || (c.payNext && iso(dt) === c.payNext);
    if (pay && i > 0 && next === null) next = i;
    const due = [];
    if (k.rent.includes(dm)) due.push({ n: "Rent", amt: row("Home") / Math.max(1, k.rent.length) });
    if (k.bills.includes(dm))
      due.push({ n: "Bills", amt: row("Bills and subscriptions") / Math.max(1, k.bills.length) });
    if (k.debt.includes(dm)) due.push({ n: "Debt payments", amt: mins / Math.max(1, k.debt.length) });
    if (i < 14) days.push({ d: lab, on: i === 0, mark: pay ? "Payday" : due.length ? "Bill" : "" });
    if (next === null) due.forEach(b => bills.push(Object.assign({ when, in: i }, b)));
    if (pay && i > 0 && income.length < 3) {
      const src = (k.src || []).filter(s => !s.vary && s.days && s.days.includes(dm));
      src.forEach(s => income.push({ n: s.k || s.n || "Pay", when, amt: s.amt / Math.max(1, s.days.length) }));
      /* the next payday the player told the game, when the calendar has no amount for that day */
      if (!src.length) income.push({ n: "Payday", when, amt: null });
    }
  }
  return { days, bills, income, next, known: !!(k.s || k.pay.length || k.rent.length || k.bills.length) };
}
/* One goal for its card and its dial: what is left, the pace a month now, the months, the percent. */
function lkGoal(c, d, g, sim, all) {
  const gi = goalInfo(c, d, g, sim, all),
    need = Math.max(0, (g.cost || 0) - (g.fund || 0)),
    at = gi.fit ? gi.at : null;
  return {
    gi,
    need,
    at,
    pace: at > 0 ? need / at : 0,
    pct: Math.min(100, ((g.fund || 0) / Math.max(1, g.cost || 1)) * 100),
  };
}
/* The order of a money list on the screen. The rows keep their places in the profile. */
function lkOrder(rows, sk, sec) {
  const L = rows.map((x, i) => ({ x, i }));
  if (sk === "big") L.sort((a, b) => (b.x.amt || 0) - (a.x.amt || 0));
  else if (sk === "small") L.sort((a, b) => (a.x.amt || 0) - (b.x.amt || 0));
  else if (sk === "name") L.sort((a, b) => lkName(a.x, sec).localeCompare(lkName(b.x, sec)));
  else if (sk === "rate" && sec === "debts")
    L.sort((a, b) => (typeof dbRate === "function" ? dbRate(b.x).v - dbRate(a.x).v : 0));
  return L;
}

/* ---------- Home ---------- */
/* Part of homeQuadTop() in ux.js: the four top numbers of Home, one row (run 16, B6): free to spend this month,
   the time to the next goal, net worth, and the date with no costly debt. Each tile has its "i"; one "Show the
   math" under the row says where each number comes from. A number that stands on a guess is greyed and says Guess.
   Every value is from lkHome(): this function calculates nothing. */
function homeStatRow(c, d) {
  const s = lkHome(c, d),
    goalV = s.goal ? (s.goal.at <= 0 ? "Ready" : esc(fmtDur(s.goal.at))) : "None yet",
    /* DECISION (Nov 29 2026): before setup asks about debts the tile says "Not asked yet", never "Now". A player who
       picked "Get out of debt" read "Now" as "you have no costly debt", a contradiction on the first Home. */
    hiV = s.hi.open ? "Not asked yet" : s.hi.none ? "Now" : s.hi.months == null ? "No end yet" : dkMonth(s.hi.months);
  return (
    dkStatRow([
      dkTile("Free to spend", money(s.free.v), {
        sub: "this month · " + (s.free.real ? "Close" : "Guess"),
        guess: !s.free.real,
        act: "safe",
        info: "free",
        move: { k: "hqfree", to: Math.round(s.free.v) },
      }),
      dkTile("Next goal", goalV, {
        sub: s.goal ? s.goal.n + (s.goal.real ? "" : " · Guess") : "add one on My Goals",
        guess: !!s.goal && !s.goal.real,
        act: "tab",
        v: "goals",
        info: "hqgoal",
        move: { k: "hqgoal", to: null },
      }),
      dkTile("Net worth", s.nw.txt, {
        sub: "own minus owe · " + s.nw.st + (s.nw.gap ? ", " + s.nw.gap : ""),
        guess: s.nw.st === "Guess",
        act: "lkbrk",
        v: "nw",
        info: "hqnw",
        move: { k: "hqnw", to: s.nw.real ? Math.round(s.nw.v) : null },
      }),
      dkTile("Free of costly debt", hiV, {
        sub: s.hi.open
          ? "setup asks about debts next"
          : (s.hi.none ? "none at 8% or more" : "at 8% or more") + (s.hi.guess ? " · Guess" : ""),
        guess: !!s.hi.guess,
        act: "debtplan",
        info: "hqdebt",
        move: { k: "hqdebt", to: null },
      }),
    ]) +
    mathBox([
      "Free to spend this month: the part of your monthly spending that is not a bill, like food and fun. When less comes in than goes out: money in less your bills.",
      "Next goal: the goal that is funded first at today's pace, and how long that takes.",
      "Net worth: what you own less what you owe. A range while any piece is a Guess.",
      "Free of costly debt: your debts at 8% or more, each at its payment, in the order of your debt plan. The month the last one ends.",
      "Tap a tile for its own numbers and its full math.",
    ])
  );
}
/* Part of renderUxEnd() in ux.js (run 16, B7): a top number of Home that changed since the last draw moves for a
   moment, so the player sees what an answer moved. The one animation of the game's numbers (cbNumsMove in
   couldbe.js). A different player, or the sample game, starts with no animation. */
const LK_HOME = { who: null, last: {} };
function homeNumsMove() {
  try {
    if (typeof document === "undefined" || !document.querySelectorAll || typeof cbNumsMove !== "function") return;
    const els = document.querySelectorAll("#app .dkstats [data-cbn]");
    if (!els || !els.length) return;
    const who = G.demo ? null : G.active + "|" + C().name;
    if (LK_HOME.who !== who) LK_HOME.last = {};
    LK_HOME.who = who;
    LK_HOME.last = cbNumsMove(els, LK_HOME.last, v => money(Math.round(v)));
  } catch (e) {
    report(e, "look.js: homeNumsMove");
  }
}
kitTerms({
  hqgoal: [
    "Next goal",
    "The goal on My Goals that your money reaches first at today's pace, and how long that takes. It is a Guess while the amounts it stands on are guesses.",
  ],
  hqnw: ["Net worth", "What you own, minus what you owe. It shows as a range while any piece is a Guess."],
  hqdebt: [
    "Free of costly debt",
    "Costly debt is any debt that charges 8% or more a year. This is the month the last of it ends at today's payments, with the extra a month of your debt plan if you kept one. More a month brings the date closer.",
  ],
});

/* ---------- Debt plan ---------- */
/* Part of dbSheet() in debts.js: the stat row, the order, and the Time-Money dial in place of the extra chips. */
function dbSheetLook(h) {
  const c = C(),
    w = W,
    L = dbLive(c);
  if (!L.length) return h;
  const P = (c.x && c.x.dplan) || {},
    order = w.order || P.order || "avalanche",
    extra = w.extra != null ? w.extra : P.extra || 0,
    ft = freeToSpend(c, D),
    cur = dbPlan(c, order, extra),
    spec = tmdDebtSpec(c, order, Math.max(0, ft.free));
  spec.start = w.tmdWant ? { t: w.tmdWant } : { m: extra };
  const top =
    dkStatRow([
      dkTile("Total debt", money(L.reduce((t, o) => t + o.x.amt, 0))),
      dkTile("Debt-free", cur.months != null ? dkMonth(cur.months) : "No end yet", { guess: dbStatus(c) === "Guess" }),
      dkTile("Total interest", money(cur.interest), { guess: dbStatus(c) === "Guess" }),
      dkTile("Extra a month", "+" + money(extra)),
    ]) +
    dkCard(
      "Try it",
      `<div class="chips">${DB_ORD.map(o => `<button class="chip ${order === o[0] ? "on" : ""}" data-a="dborder" data-v="${o[0]}">${esc(o[1])}</button>`).join("")}</div>` +
        timeMoneyDial(spec),
      { cap: "Drag either line, or tap a mark. The other one follows." }
    );
  /* the old chips "Extra you can add each month" give way to the dial */
  return h
    .replace(/<div class="small muted">Fill in each debt[^<]*<\/div>/, m => m + top)
    .replace(
      /<div class="field"><div class="small">Extra you can add each month<\/div><div class="chips">[\s\S]*?<\/div>(<div class="tiny muted">[^<]*<\/div>)?<\/div>/,
      ""
    );
}

/* ---------- My Money ---------- */
/* Part of moneyTab() in ui.js: the stat row and the charts above the lists. */
function moneyTabLook(h) {
  const c = C(),
    m = lkMoney(c, D),
    g = !m.real,
    S = typeof dkSec === "function" ? dkSec : (id, i, t, one, v, body) => body;
  const charts =
    (m.hist.length > 2
      ? dkCard(
          "Net worth over time",
          dkArea(m.hist, { labels: [nice(m.histFrom), "Today"], label: "Net worth over time" })
        )
      : dkCard("In and out each month", dkBars([{ l: "Planned", v: [m.take, m.spend] }], ["Comes in", "Goes out"]), {
          cap: "From your monthly numbers. Log money moves to see real months.",
        })) +
    (m.mix.length ? dkCard("What you have", dkDonut(m.mix, { label: "Cash and investments", amt: true })) : "") +
    (m.logged
      ? dkCard(
          "In and out by month",
          dkBars(
            m.logged.map(x => ({ l: x.l, v: [x.inn, x.out] })),
            ["Came in", "Went out"]
          ),
          { cap: "From what you logged" }
        )
      : "");
  /* UX pass, item 24: the four key tiles first, then the big three and where it goes, open. The rest is closed. */
  const look =
    dkStatRow([
      dkTile("Net worth", m.nwTxt, { guess: g, spark: m.hist.length > 2 ? m.hist : null, act: "lkbrk", v: "nw" }),
      dkTile("Cash", balTxt(c, "cash", m.cash), { guess: g, act: "lkbrk", v: "cash" }),
      dkTile("Invested", balTxt(c, "inv", m.inv), { guess: g, act: "lkbrk", v: "inv" }),
      dkTile("You owe", balTxt(c, "debt", m.debt), { guess: g, act: "lkbrk", v: "debt" }),
    ]) +
    `<div class="dkgrid">` +
    (typeof tlBig3Card === "function" ? tlBig3Card(c) : "") +
    (typeof tlWhereCard === "function" ? tlWhereCard(c) : "") +
    `</div>` +
    S(
      "charts",
      "📈",
      "Charts",
      "Net worth over time, what you have, in and out by month.",
      "",
      `<div class="dkgrid">${charts}</div>`
    ) +
    "<!--tl:mid-->";
  const i = h.indexOf('<div class="tabdesc">'),
    j = i >= 0 ? h.indexOf("</div>", h.indexOf("</div>", i) + 6) : -1;
  h =
    j > 0
      ? h.slice(0, j + 6) + look + h.slice(j + 6)
      : h.replace('<div class="card next">', look + '<div class="card next">');
  /* the Key numbers card, the spending plan rows and the other rows between the top and the sections fold too */
  const p = h.indexOf("<!--tl:mid-->"),
    q = h.indexOf("<!--tl:rest-->");
  if (p >= 0 && q > p) {
    const mid = h.slice(p + 13, q);
    if (mid.replace(/\s/g, ""))
      h =
        h.slice(0, p) +
        S("keys", "📊", "Key numbers and plans", "Your ratios, your spending plan and famous money ideas.", "", mid) +
        h.slice(q);
  }
  return h;
}
/* Part of moneyTabBase() in ui.js: the order of one list. */
function ledOrder(c, key, rows) {
  const sk = ((c.x || {}).ledSort || {})[key] || "mine";
  return lkOrder(rows, sk, key);
}
/* Part of moneyTabBase() in ui.js: the sort chips of one list, when it has two lines or more. */
function ledSortChips(c, key, rows) {
  if (!rows || rows.length < 2) return "";
  const sk = ((c.x || {}).ledSort || {})[key] || "mine",
    O = [
      ["mine", "My order"],
      ["big", "Biggest"],
      ["small", "Smallest"],
      ["name", "Name"],
    ].concat(key === "debts" ? [["rate", "Highest rate"]] : []);
  return `<div class="chips ledsort" role="group" aria-label="Sort this list">${O.map(o => `<button class="chip slim ${sk === o[0] ? "on" : ""}" data-a="ledsort" data-k="${key}" data-v="${o[0]}">${o[1]}</button>`).join("")}</div>`;
}

/* ---------- My Goals ---------- */
/* Part of goalsCard() in ui.js: one goal as a card (My Goals). */
function goalCardLook(c, d, g, sim, all) {
  const L = lkGoal(c, d, g, sim, all),
    gi = L.gi;
  const date = gi.fit ? (gi.at <= 0 ? "Ready now" : dkMonth(gi.at)) : "Roadblock: " + BLOCKS[gi.blk][0];
  return `<button class="card dkcard dkgoal" data-a="goal" data-v="${g.id}"><div class="row between"><span class="dkgicon" aria-hidden="true">${esc((g.n || "?").trim().charAt(0).toUpperCase())}</span><span class="dklabel">${gi.fit && gi.at > 0 ? "Target" : ""}</span></div><b class="dkgname">${esc(g.n)}</b><div class="small ${gi.real ? "" : "guess"}">${esc(date)}</div>${dkProgress(L.pct, { text: money(g.fund || 0) + " of " + money(g.cost) })}${L.pace > 0 && !(g.wire && g.wire.v === 1) ? `<div class="tiny muted">Strategy: ${money(Math.ceil(L.pace))} a month</div>` : ""}${typeof goalCardWire === "function" ? goalCardWire(c, g) : ""}</button>`; /* goalwire.js: the wire line */
}
/* Part of goalView() in ui.js: the Time-Money dial of one goal. */
function goalViewLook(h) {
  const c = C(),
    g = (c.goals || []).find(x => W && x.id === W.id);
  if (!g) return h;
  const L = lkGoal(c, D, g, goalSim(c), goalSim(c, { all: true }));
  if (!L.need || !L.gi.fit) return h;
  const ft = freeToSpend(c, D),
    dial = dkCard("Time and money", timeMoneyDial(tmdGoalSpec(g.id, L.need, L.pace, Math.max(0, ft.free), null)), {
      cap: "Drag either line, or tap a mark. The other one follows.",
    });
  const end = lkBlockEnd(h, h.indexOf('<div class="levelup"'));
  return end > 0 ? h.slice(0, end) + dial + h.slice(end) : h + dial;
}

/* The place just after the div that starts at `start` (its own closing tag), or -1. */
function lkBlockEnd(h, start) {
  if (start < 0) return -1;
  const re = /<div\b|<\/div>/g;
  re.lastIndex = start;
  let depth = 0,
    m;
  while ((m = re.exec(h))) {
    depth += m[0] === "</div>" ? -1 : 1;
    if (depth === 0) return m.index + 6;
  }
  return -1;
}
/* ---------- Next Steps ---------- */
/* Part of planTab() in planner.js: the pay period above the plan. */
function planTabPeriod(h) {
  const c = C();
  if (!c.placed && !G.demo) return h;
  const p = lkPeriod(c, D);
  const bills = p.bills.length
    ? p.bills
        .map(
          b =>
            `<div class="row between small"><span>${esc(b.n)} ${dkPill(b.in === 0 ? "Today" : "Due " + b.when)}</span><b>${money(b.amt)}</b></div>`
        )
        .join("")
    : `<div class="small muted">${p.known ? "No bills before your next payday." : "Tap your bill days to see them here."}</div>`;
  const inc = p.income.length
    ? p.income
        .map(
          x =>
            `<div class="row between small"><span>${esc(x.n)} ${dkPill(x.when)}</span><b>${x.amt == null ? "Your paycheck" : money(x.amt)}</b></div>`
        )
        .join("")
    : `<div class="small muted">${p.known ? "No fixed paydays in the next month." : "Tap your paydays to see them here."}</div>`;
  const card = dkCard(
    "This pay period",
    dkDayStrip(p.days) +
      `<div class="dkgrid" style="margin-top:8px"><div class="stack" style="gap:6px"><span class="dklabel">Bills left this period</span>${bills}</div><div class="stack" style="gap:6px"><span class="dklabel">Money coming in</span>${inc}</div></div>` +
      (p.known ? "" : `<button class="ghost wide" data-a="cal">Set my paydays and bill days</button>`),
    { cls: "dkperiod" }
  );
  const i = h.indexOf('<div class="tabdesc">');
  const j = i >= 0 ? h.indexOf("</div>", h.indexOf("</div>", i) + 6) : -1;
  return j > 0 ? h.slice(0, j + 6) + card + h.slice(j + 6) : card + h;
}

Object.assign(ACT, {
  lkbrk: t => {
    W = { kind: "lkbrk", v: (t && t.dataset && t.dataset.v) || "nw" };
    sheet(lkBreakSheet);
  },
  ledsort: t => {
    const c = C();
    c.x = c.x || {};
    c.x.ledSort = Object.assign({}, c.x.ledSort, { [t.dataset.k]: t.dataset.v });
    save();
    render();
  },
});
/* The end of a drag on the debt dial: the plan takes the new extra, and the whole sheet draws again. */
if (typeof document !== "undefined" && document.addEventListener)
  document.addEventListener("change", e => {
    const el = e.target;
    if (!el || !el.classList || !el.classList.contains("tmdr") || el.dataset.d !== "debt" || !W) return;
    try {
      const st = TMD.debt && TMD.debt.st;
      if (st && st.reach) {
        W.extra = st.extra;
        W.tmdWant = null;
      } else if (st) W.tmdWant = st.want;
      drawSheet();
    } catch (x) {
      report(x, "look.js: dial change");
    }
  });
