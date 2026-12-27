/* ============================================================================
   SLAM the Game: screens/ui-paygoals.js
   PURPOSE     Version 13: payday with goals. The goals join the split of a paycheck, and
               the dates move while the player changes the split.
   OUTPUT      5 functions. Names: GB, setPayBuckets, bucketOne, allocClone, routerPanel,
               goalPlan.
   DEPENDS ON  screens/ui.js and the files before it. This file was a part of screens/ui.js
               until 2026-12-11: the browser loads it right after, in the old order, so each
               name is found as before.
   RULES       The same rules as screens/ui.js.
   ========================================================================= */
/* ---- payday: goals join the split, and dates move live ---- */
let GB = {};
function setPayBuckets(c) {
  BUCKETS.length = 4;
  GB = {};
  (c.goals || [])
    .filter(g => !g.done && g.era != null && (g.fund || 0) < g.cost)
    .forEach(g => {
      let b = "Goal: " + g.n,
        n = 2;
      while (GB[b]) b = "Goal: " + g.n + " " + n++;
      GB[b] = g.id;
      BUCKETS.push(b);
    });
}
function bucketOne(b) {
  if (BUCKET_ONE[b]) return BUCKET_ONE[b];
  const g = C().goals.find(x => x.id === GB[b]);
  return g
    ? money(g.fund || 0) +
        " of " +
        money(g.cost) +
        " saved · " +
        (g.era > D.era ? "planned for " + EP(g.era) : "on your Someday list")
    : "";
}
function allocClone(c, al) {
  const x = clone(Object.assign({}, c, { hist: [], moves: [], diary: [] }));
  let a = al["Extra on debt"] || 0;
  x.debts
    .slice()
    .sort((p, q) => (q.high ? 1 : 0) - (p.high ? 1 : 0))
    .forEach(r => {
      const u = Math.min(a, r.amt);
      r.amt -= u;
      a -= u;
    });
  const cu = al.Cushion || 0;
  if (cu && x.cashes.length) {
    let i = x.cashes.findIndex(r => /Savings/.test(r.k));
    if (i < 0) i = 0;
    x.cashes[i].amt += cu;
  }
  const iv = al.Invest || 0;
  if (iv && x.invs.length) x.invs[0].amt += iv;
  Object.keys(GB).forEach(b => {
    const g = x.goals.find(z => z.id === GB[b]);
    if (g && al[b]) g.fund = (g.fund || 0) + al[b];
  });
  syncAll(x);
  return x;
}
function routerPanel(o) {
  const c = C(),
    d = D,
    gs = Object.keys(GB),
    m = payMath(o);
  if (!gs.length || m.free <= 0) return "";
  const base = goalSim(allocClone(c, planAmounts(o))),
    any = m.placed > 0,
    now = any ? goalSim(allocClone(c, o.alloc)) : base;
  const row = (lab, a, b, fid) => {
    const dl = a != null && b != null ? b - a : null,
      ch = any && dl !== null && Math.abs(dl) > 0.03;
    return `<div class="row between small"><span>${esc(lab)}</span><span style="text-align:right"><b data-fid="${fid}">${b == null ? "Not on the calendar" : b <= 0 ? "Ready now" : fmtDur(b) + " away"}</b>${ch ? `<div class="tiny ${dl < 0 ? "good" : "bad"}">${fmtDur(Math.abs(dl))} ${dl < 0 ? "sooner" : "later"} than the plan</div>` : any && a != null && b == null ? `<div class="tiny bad">off the calendar with this split</div>` : ""}</span></div>`;
  };
  let rows = gs.map(b => row(b.replace(/^Goal: /, ""), base.goalAt[GB[b]], now.goalAt[GB[b]], "rt:" + GB[b])).join("");
  for (let e = d.era + 1; e <= 8; e++)
    if (base.eraAt[e] != null && base.eraAt[e] > 0) {
      rows += row(
        EP(e) + " era" + (e === 3 ? " (all the money left to the debt)" : ""),
        base.eraAt[e],
        now.eraAt[e],
        "rt:e"
      );
      break;
    }
  return `<div class="tile stack" style="gap:6px"><div class="tiny muted">Your dates, live. They move as you split this paycheck.</div>${rows}</div>`;
}
function goalPlan(plan) {
  const c = C(),
    ks = Object.keys(plan.split),
    b = Object.keys(GB).find(k => {
      const g = c.goals.find(x => x.id === GB[k]);
      return g && g.era <= D.era;
    });
  if (b && ks.length === 1 && ks[0] === "Invest") {
    const sh = Math.round((c.goalShare == null ? 0.5 : c.goalShare) * 100);
    if (sh > 0) {
      plan.split = sh >= 100 ? { [b]: 100 } : { [b]: sh, Invest: 100 - sh };
      plan.why =
        "Your foundation is set. " + sh + "% goes to " + b.replace(/^Goal: /, "") + ", the rest to future you.";
    }
  }
  return plan;
}
