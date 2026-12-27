/* ============================================================================
   SLAM the Game: features/mathcheck.js
   PURPOSE     A second engine checks the math inside the game (run SLAM-GAME-ALL-1, group 3). The big numbers of
               the open plan are worked out again in a different way, with the player's own numbers, and the
               two answers are shown side by side: where they agree, where they are apart, and what the second
               way cannot check.
   INPUT       The profile: c. The open sheet (W.kind): mathcheck.
   OUTPUT      Functions: vfyReplay, vfyFv, vfyPhases, vfyDebtMonths, vfyOf, vfySheet. Action (ACT): mathcheck. Menu: "Check
               the math twice".
   DEPENDS ON  core/engine.js (R, RM, SWR), core/engine-derive.js (derive), core/engine-life.js (fiNeed,
               passives, endsOf, goalSim, debtOutlook, hiDebt, hiRate), core/report.js, features/kit.js.
   RULES       The second way never calls the function that it checks. Where the game steps month by month or
               year by year, the second way uses one closed formula. Where the game uses a formula, the second
               way steps year by year. Both ways have the same inputs and the same rules (4% a year, 7%
               growth), so this finds a slip in the math, not a wrong guess about the future: the screen says
               so. The simple count of years (yrs of derive()) is not here: one screen, one date for work optional.
               Two answers that are apart are shown as they are, and go into the log.
   ========================================================================= */
/* The retirement number the other way: start with it, live on it year by year at 4% growth, and see what is left when
   every payment has started or ended. It must be the amount that then pays the rest for good. */
function vfyReplay(c, need) {
  const p = passives(c),
    ends = endsOf(c),
    base = c.spend + (c.home === "With family" ? c.moveOut || 0 : 0),
    late = Math.max(0, base - ends.reduce((a, e) => a + e.amt, 0)),
    rest = Math.max(0, late - p.now - p.ss - (p.pen ? p.pen.amt : 0)) * 12,
    waits = []
      .concat(p.ss > 0 ? [[67 - c.age, Math.min(p.ss, late)]] : [])
      .concat(p.pen ? [[p.pen.age - c.age, Math.min(p.pen.amt, late)]] : [])
      .concat(ends.map(e => [e.yrs, e.amt]))
      .filter(w => w[0] > 0),
    Y = Math.max(0, ...waits.map(w => Math.ceil(w[0])));
  let left = need;
  for (let y = 1; y <= Y; y++)
    left = left * (1 + SWR) - rest - waits.reduce((a, w) => a + (y <= w[0] ? w[1] * 12 : 0), 0);
  return { years: Y, left, want: rest / SWR, whole: waits.every(w => w[0] === Math.round(w[0])) };
}
/* What money grows to: one formula in place of a loop. rate is for one period. */
function vfyFv(start, add, rate, n) {
  const f = Math.pow(1 + rate, n);
  return start * f + (rate ? (add * (f - 1)) / rate : add * n);
}
/* The months until work is optional: one formula for each part of the plan, then the parts added. It covers a plan
   with money left each month, no open goal and no payment that ends. null: the second way cannot check this plan. */
function vfyPhases(c) {
  const d = derive(c),
    X = c.x || {},
    M = c.take - c.spend;
  if (M <= 0 || c.work === "Retired" || endsOf(c).length || (c.goals || []).some(g => !g.done && g.era != null))
    return null;
  const lim = X.limit > 0 ? X.limit * 0.9 : Infinity,
    first = Math.min(1000, lim),
    target = Math.min(d.target * c.spend, lim),
    hr = hiRate(c) / 1200,
    a = Math.max(0, first - d.cash) / M,
    hi = hiDebt(c) * Math.pow(1 + hr, a);
  if (hi > 0 && hi * hr >= M) return null;
  const b = hi > 0 ? -Math.log(1 - (hi * hr) / M) / Math.log(1 + hr) : 0,
    e = Math.max(0, target - Math.max(d.cash, first)) / M,
    wait = a + b + e,
    has = t => vfyFv(c.inv * Math.pow(1 + RM, Math.min(t, wait)), M, RM, Math.max(0, t - wait));
  let lo = wait,
    top = 600;
  if (has(top) < fiNeed(c, c.age + top / 12)) return { mo: null };
  for (let i = 0; i < 60; i++) {
    const mid = (lo + top) / 2;
    if (has(mid) >= fiNeed(c, c.age + mid / 12)) top = mid;
    else lo = mid;
  }
  return { mo: top, a, b, e };
}
/* The months to pay high-interest debt with all that is left over plus the card's own smallest payment (the interest,
   and 1% or $25). The interest cancels, so the balance falls by 1% and M, then by $25 and M: two formulas. */
function vfyDebtMonths(c) {
  const M = c.take - c.spend,
    b0 = hiDebt(c);
  if (b0 <= 0 || M < 0) return null;
  let n = 0,
    b = b0;
  if (b > 2500) {
    n = Math.ceil(Math.log((b0 * 0.01 + M) / (2500 * 0.01 + M)) / -Math.log(0.99) - 1e-9);
    b = b0 * Math.pow(0.99, n) - (M * (1 - Math.pow(0.99, n))) / 0.01;
  }
  return n + Math.max(0, Math.ceil((b - 50) / (25 + M) - 1e-9));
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
  if (c.led) {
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
    const P = vfyReplay(c, d.fi);
    if (P.whole)
      add(
        "fi",
        "Retirement number",
        P.want,
        P.left,
        "usd",
        usd(d.fi),
        P.years
          ? "What must be left in " +
              P.years +
              " years, when all your other income has started, to pay the rest for good."
          : "One year of spending, less other income, divided by 4%.",
        P.years
          ? "Start with the game's number, " +
              money(d.fi) +
              ", and live on it year by year for " +
              P.years +
              " years. This is left."
          : "The game's number."
      );
    else
      skip.push({
        name: "Retirement number",
        why: "A payment starts or ends inside a year, and the second way counts whole years.",
      });
    add(
      "coast",
      "Coast number",
      d.fiRet,
      grow(d.coastNum, d.toRet, 0),
      "usd",
      usd(d.fiRet),
      "Your retirement number at " + Math.max(c.age, c.ret) + ".",
      "Start with the coast number, " + money(d.coastNum) + ", and grow it year by year with nothing added."
    );
  } else skip.push({ name: "Retirement number", why: "Your spending is not known yet." });
  const D = debtOutlook(c, d);
  if (D && !D.grow && D.mo < 720) {
    const m = vfyDebtMonths(c);
    add(
      "debt",
      "High-interest debt paid",
      D.mo,
      m,
      "mo",
      1,
      "Month by month, until it is gone.",
      "Two formulas: one while the card asks for 1%, one while it asks for $25."
    );
  } else if (D)
    skip.push({
      name: "High-interest debt paid",
      why: "Nothing is left over each month yet, so there is no end date to check.",
    });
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
      "A formula for each part: the first cash, the debt, the emergency fund, then investing. Added up."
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
