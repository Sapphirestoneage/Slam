/* ============================================================================
   SLAM the Game: features/mathcheck.js
   PURPOSE     A second engine checks the math inside the game (run SLAM-GAME-ALL-1, group 3). The big numbers of
               the open plan are worked out again in a different way, with the player's own numbers, and the
               two answers are shown side by side: where they agree, where they are apart, and what the second
               way cannot check.
   INPUT       The profile: c. The open sheet (W.kind): mathcheck.
   OUTPUT      Functions: vfyReplay, vfyFv, vfyEnds, vfyPhases, vfyDebtMonths, vfyOf, vfySheet. Action (ACT):
               mathcheck. Menu: "Check the math twice".
   DEPENDS ON  core/engine.js (R, RM, SWR), core/engine-derive.js (derive), core/engine-life.js (fiNeed,
               passives, endsOf, payEnds, fiNeedRun, runDebts, dbLive, dbRate, dbPay, dbMine), features/debts.js (dbPace),
               core/report.js, features/kit.js.
   RULES       The second way never calls the function that it checks. Where the game steps month by month or
               year by year, the second way uses one closed formula. Where the game uses a formula, the second
               way steps year by year. Both ways have the same inputs and the same rules (4% a year, 7%
               growth), so this finds a slip in the math, not a wrong guess about the future: the screen says
               so. Each number is the one that the other screens show, never a step on the way to it.
               The simple count of years (yrs of derive()) is not here: one screen, one date for work optional.
               Two answers that are apart are shown as they are, and go into the log.
   ========================================================================= */
/* The retirement number the other way: one year at a time, or one month at a time when a
   payment ends inside a year (a debt). Each one is asked on its own: what is spent, what
   comes in by then, and what is missing (never below zero, so a dollar is counted one time). age: the age work stops
   (left out: today). Returns { years (until every payment has started or ended), each ("year" or "month"), needs (the number this way finds: the
   last year paid for good, then each year before it brought back at 4%), left (what is left when a person starts with
   `need` and lives on it for those years), want (what must be left to pay the rest for good), whole (every payment
   starts or ends on a whole month; else this way cannot check it) }. */
function vfyReplay(c, need, age) {
  const p = passives(c),
    at = age == null ? c.age : age,
    list = payEnds(c).map(e => [e.yrs - (at - c.age), e.amt]),
    home = c.home === "With family" ? c.moveOut || 0 : 0,
    rest = Math.max(0, c.spend + home - list.reduce((a, e) => a + e[1], 0)),
    even = (x, k) => Math.abs(x[0] * k - Math.round(x[0] * k)) < 1e-6,
    comes = [[67 - at, p.ss]].concat(p.pen ? [[p.pen.age - at, p.pen.amt]] : []),
    dates = list.concat(comes.filter(x => x[1] > 0)).filter(x => x[0] > 0 && x[0] < Infinity),
    /* k steps a year, and the rate of a step that makes 4% in a year */
    k = dates.every(x => even(x, 1)) ? 1 : 12,
    step = Math.pow(1 + SWR, 1 / k) - 1,
    Y = Math.max(0, ...dates.map(x => Math.round(x[0] * k))),
    /* what is missing in step y: 1 is the first one without work */
    miss = y => {
      let out = rest,
        inn = p.now;
      for (const [n, amt] of list) if (y <= n * k + 1e-6) out += amt;
      for (const [n, amt] of comes) if (y > n * k + 1e-6) inn += amt;
      return out > inn ? ((out - inn) * 12 * step) / SWR : 0;
    },
    want = miss(Y + 1) / step;
  let needs = want,
    left = need;
  for (let y = Y; y >= 1; y--) needs = (needs + miss(y)) / (1 + step);
  for (let y = 1; y <= Y; y++) left = left * (1 + step) - miss(y);
  return {
    years: Math.ceil(Y / k),
    each: k === 1 ? "year" : "month",
    needs,
    left,
    want,
    whole: dates.every(x => even(x, k)),
  };
}
/* What money grows to: one formula in place of a loop. rate is for one period. */
function vfyFv(start, add, rate, n) {
  const f = Math.pow(1 + rate, n);
  return start * f + (rate ? (add * (f - 1)) / rate : add * n);
}
/* The months until a debt is gone at one payment, in one formula: -ln(1 - rate x owed / payment) / ln(1 + rate). r is
   the rate of a month. null: the payment does not end it. */
function vfyEnds(left, r, pay) {
  if (!(pay > left * r)) return null;
  return r > 0 ? -Math.log(1 - (left * r) / pay) / Math.log(1 + r) : left / pay;
}
/* The months until work is optional: one formula for each stretch until something changes (the first cash is there, a
   debt is gone, the emergency fund is full), then the stretches added. What is owed and what is paid on it now are read
   where the plan run reads them (runDebts in engine-life.js); nothing of the run itself is. It covers a plan with money
   left each month, no open goal and no payment that ends. null: the second way cannot check this plan. */
function vfyPhases(c) {
  const d = derive(c),
    X = c.x || {},
    M = c.take - c.spend;
  if (M <= 0 || c.work === "Retired" || endsOf(c).length || (c.goals || []).some(g => !g.done && g.era != null))
    return null;
  const lim = X.limit > 0 ? X.limit * 0.9 : Infinity,
    first = Math.min(1000, lim),
    target = Math.min(d.target * c.spend, lim),
    need = m => fiNeedRun(c, m);
  let rows = runDebts(c).map(x => ({ left: x.left, r: x.apr / 12, p: x.pay, high: x.high })),
    free = 0 /* the payments of the debts that are gone */,
    cash = d.cash,
    inv = c.inv,
    t = 0;
  while (t < 600) {
    const costly = rows.some(x => x.high),
      left = M + (costly ? 0 : Math.min(free, c.spend)),
      /* where the money left goes: cash up to a mark, the debt, or investing */
      mark = cash < first ? first : !costly && cash < target ? target : null,
      fill = mark == null ? null : (mark - cash) / left,
      invest = mark == null && !costly,
      ends = [600 - t],
      from = t;
    rows.forEach(x => (x.pay = x.p));
    if (costly) rows[0].pay += free;
    if (costly && mark == null) rows.find(x => x.high).pay += left;
    rows.forEach(x => {
      x.n = vfyEnds(x.left, x.r, x.pay);
      if (x.n != null) ends.push(x.n);
    });
    if (fill != null) ends.push(fill);
    const n = Math.min(...ends),
      has = m => vfyFv(inv, invest ? left : 0, RM, m);
    if (invest && has(n) >= need(from + n)) {
      let lo = 0,
        top = n;
      for (let i = 0; i < 60; i++) {
        const mid = (lo + top) / 2;
        if (has(mid) >= need(from + mid)) top = mid;
        else lo = mid;
      }
      return { mo: from + top };
    }
    inv = has(n);
    if (fill != null) cash = n < fill ? cash + left * n : mark;
    rows.forEach(x => (x.left = Math.max(0, vfyFv(x.left, -x.pay, x.r, n))));
    free += rows.filter(x => x.n != null && x.n <= n).reduce((a, x) => a + x.p, 0);
    rows = rows.filter(x => !(x.n != null && x.n <= n));
    t += n;
  }
  return { mo: null };
}
/* The months until every debt is gone, by the debt plan the player kept: not month by month, but one formula for each
   stretch until the next debt ends (vfyEnds). The payment of a debt that ended goes to the first debt in the order.
   null: it does not end. */
function vfyDebtMonths(c) {
  const P = (c.x && c.x.dplan) || {},
    rows = dbLive(c).map(o => ({ left: o.x.amt, r: dbRate(o.x).v / 1200, p: dbPay(o.x).v, id: o.i })),
    /* the order only; nothing else of the game's run is read */
    order = dbMine(c).debts.map(x => x.i);
  rows.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
  let pool = P.extra || 0,
    n = 0;
  while (rows.length) {
    let first = null;
    rows.forEach((x, i) => {
      const pay = x.p + (i === 0 ? pool : 0),
        t = vfyEnds(x.left, x.r, pay);
      x.pay = pay;
      if (t != null && (first == null || t < first.t)) first = { t, i };
    });
    if (!first) return null;
    rows.forEach(x => (x.left = Math.max(0, vfyFv(x.left, -x.pay, x.r, first.t))));
    n += first.t;
    pool += rows[first.i].p;
    rows.splice(first.i, 1);
  }
  return Math.ceil(n - 1e-9);
}
/* EVERY CHECK of one plan: [{ id, name, a, b (the two answers), as (how to write them), tol, ok, way1, way2 }] and the
   ones the second way cannot do: skip [{ name, why }]. */
function vfyOf(c) {
  const d = derive(c),
    list = [],
    skip = [],
    add = (id, name, a, b, as, tol, way1, way2) =>
      list.push({ id, name, a, b, as, tol, ok: Math.abs(a - b) <= tol, way1, way2 }),
    usd = v => Math.max(1, Math.abs(v) * 0.001);
  /* a number that every new game starts from is not an answer: there is nothing to add up line by line */
  const open = [
    ["cash", "cash"],
    ["inv", "investments"],
    ["debt", "debts"],
  ].filter(k => !balKnown(c, k[0]));
  if (c.led && open.length)
    skip.push({ name: "Net worth", why: "Not known yet: your " + open.map(k => k[1]).join(" and your ") + "." });
  else if (c.led) {
    const own = (c.cashes || []).filter(x => !x.hold).reduce((a, x) => a + (+x.amt || 0), 0),
      inv = (c.invs || []).reduce((a, x) => a + (+x.amt || 0), 0),
      owe = (c.debts || []).reduce((a, x) => a + (+x.amt || 0), 0);
    add(
      "nw",
      "Net worth",
      d.nw,
      own + inv - owe,
      "usd",
      1,
      "From the totals.",
      "Each account and each debt, added one by one."
    );
  } else skip.push({ name: "Net worth", why: "Your accounts are not listed one by one yet." });
  if (c.spend > 0) {
    const at = Math.max(c.age, c.ret),
      P = vfyReplay(c, d.fi),
      Q = vfyReplay(c, d.fiRet, at),
      why = "A payment starts or ends inside a month, and the second way counts whole months.";
    let coast = Q.needs;
    for (let y = 0; y < d.toRet; y++) coast = coast / (1 + R);
    if (P.whole)
      add(
        "fi",
        "Retirement number, to stop work today",
        d.fi,
        P.needs,
        "usd",
        usd(d.fi),
        "What you spend less what comes in, for each stretch of years between two changes, in one formula each.",
        P.years
          ? "One " +
              P.each +
              " at a time, from the last one back to today: " +
              P.years +
              " years until all your other income has started and every payment with an end has ended."
          : "One year of spending, less other income, times " + Math.round(1 / SWR) + "."
      );
    else skip.push({ name: "Retirement number", why });
    if (Q.whole)
      add(
        "coast",
        "Coast number",
        d.coastNum,
        coast,
        "usd",
        usd(d.coastNum),
        "Your retirement number at " + at + ", " + money(d.fiRet) + ", brought back to today in one formula.",
        "The number at " + at + " worked out one " + Q.each + " at a time, then taken back one year at a time."
      );
    else skip.push({ name: "Coast number", why });
  } else skip.push({ name: "Retirement number", why: "Your spending is not known yet." });
  const left = typeof dbLive === "function" ? dbLive(c) : [],
    D = left.length ? dbMine(c).months : null;
  if (D != null) {
    const m = vfyDebtMonths(c);
    add(
      "debt",
      "Every debt paid",
      D,
      m,
      "mo",
      /* a payment that ends inside a month: the run counts whole months, the formulas do not */
      Math.max(1, left.length - 1),
      "Your debt plan, month by month, " + dbPace(c) + ".",
      "One formula for each stretch until the next debt ends."
    );
  } else if (left.length)
    skip.push({ name: "Every debt paid", why: "At today's payments it does not end, so there is no date to check." });
  const O = workOptional(c),
    P2 = O.mo > 0 ? vfyPhases(c) : null;
  if (P2 && P2.mo != null)
    add(
      "opt",
      "Time until work is optional",
      O.mo,
      P2.mo,
      "mo",
      3,
      "Your plan, month by month.",
      "A formula for each part: the first cash, each debt until it is gone, the emergency fund, then investing. Added up."
    );
  else if (O.mo !== 0)
    skip.push({
      name: "Time until work is optional",
      why:
        O.mo == null
          ? "It is not on the calendar yet, so there is no date to check."
          : "Your plan has goals, a payment that ends or money that comes and goes, and the second way has no formula for that.",
    });
  const apart = list.filter(x => !x.ok);
  return { list, skip, apart: apart.length };
}
const vfyVal = (v, as) =>
  v == null
    ? "No answer"
    : as === "usd"
      ? money(v)
      : v < 24
        ? Math.round(v) + " months"
        : (v / 12).toFixed(1) + " years";
function vfySheet() {
  const M = vfyOf(C()),
    n = M.list.length;
  return (
    head("Plan", "Check the math twice") +
    `<div class="small muted">Your big numbers, worked out again in a different way, with your own numbers.</div>` +
    (n
      ? `<div class="tile" data-fid="mc:lead"><b>${M.apart ? n - M.apart + " of " + n + " agree" : n === 1 ? "The one number checked agrees" : "All " + n + " agree"}</b><div class="small">${M.apart ? "Where the two ways are apart, use the number as a rough guide and send it with Report a bug." : "Both ways of doing the math give the same answer."}</div></div><div class="mcgrid">${M.list
          .map(
            x =>
              `<div class="card stack" style="gap:6px" data-fid="mc:row"><div class="row between"><b>${x.name}</b><span class="small">${x.ok ? "Agree ✓" : "Apart"}</span></div><div class="two"><div><div class="tiny muted">The game</div><b>${vfyVal(x.a, x.as)}</b></div><div><div class="tiny muted">The second way</div><b>${vfyVal(x.b, x.as)}</b></div></div><details class="math"><summary>How each one works</summary><div class="inner small stack" style="gap:4px"><div><b>The game.</b> ${esc(x.way1)}</div><div><b>The second way.</b> ${esc(x.way2)}</div></div></details></div>`
          )
          .join("")}</div>`
      : `<div class="tile small">There is nothing to check yet. Your numbers are not known yet.</div>`) +
    (M.skip.length
      ? `<div class="tile small" data-fid="mc:skip"><b>Not checked</b>${M.skip.map(s => `<div>${esc(s.name)}: ${esc(s.why)}</div>`).join("")}</div>`
      : "") +
    `<div class="tiny muted">This checks the math, not the future. Both ways use the same rules: ${Math.round(R * 100)}% growth a year after rising prices, and ${Math.round(SWR * 100)}% a year to live on. If a number you gave is off, both answers are off together.</div><button class="ghost wide" data-a="close">Close</button>`
  );
}
kitScreen(
  "mathcheck",
  "Check the math twice",
  "Your big numbers worked out a second way, side by side.",
  "It finds a slip in the math. It cannot tell you if a guess about the future is right."
);
ACT.mathcheck = () => {
  W = { kind: "mathcheck" };
  vfyOf(C())
    .list.filter(x => !x.ok)
    .forEach(x => report(new Error(x.id + ": " + x.a + " and " + x.b), "mathcheck.js: ACT.mathcheck"));
  sheet(vfySheet);
};
kitMenu("Check the math twice", "mathcheck", "Your big numbers, worked out a second way", "places");
if (typeof MENU_GROUPS !== "undefined") {
  const grp = MENU_GROUPS.find(x => x[3].indexOf("places") >= 0);
  if (grp && grp[3].indexOf("mathcheck") < 0) grp[3].splice(grp[3].indexOf("places") + 1, 0, "mathcheck");
}
if (typeof AS_NO_RATES !== "undefined") AS_NO_RATES.mathcheck = true;
if (typeof MENU_WORDS !== "undefined") MENU_WORDS.mathcheck = "verify correct second engine trust audit formula right";
