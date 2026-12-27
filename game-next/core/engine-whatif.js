/* ============================================================================
   SLAM the Game: core/engine-whatif.js
   PURPOSE     Version 14, what if: the moves (a change of income or spending and its
               result), the mentors, drawdown, taxes, and the bridge to the first account
               without a penalty.
   OUTPUT      9 functions. Names: mvClone, scaleSpend, scaleAll, addIncome, WORKER, MOVES,
               moveResult, movesFor, MENTORS, drawdown, TX_DEF, txOf, txSplit, bridge.
   DEPENDS ON  core/engine.js and the files before it. This file was a part of
               core/engine.js until 2026-12-11: the browser loads it right after, in the old
               order, so each name is found as before.
   RULES       The same rules as core/engine.js: no DOM, plain data in and out.
   ========================================================================= */
/* moves: the big choices podcast guests talk about, tried on your own numbers */
const mvClone = c => {
  const x = JSON.parse(JSON.stringify(Object.assign({}, c, { hist: [], moves: [], diary: [] })));
  return x;
};
function scaleSpend(c, ks, f) {
  const x = mvClone(c);
  if (x.led && x.spends.length) {
    x.spends.forEach(r => {
      if (ks.includes(r.k)) r.amt = Math.round(r.amt * f);
    });
    syncAll(x);
  } else {
    const sh = ks.reduce((a, k) => a + ({ Home: 0.35, "Getting around": 0.15, Food: 0.14 }[k] || 0), 0);
    x.spend = Math.round(x.spend * (1 - sh * (1 - f)));
  }
  return x;
}
function scaleAll(c, f) {
  const x = mvClone(c),
    fx = Math.min(c.spend, (c.x && c.x.fixed) || 0),
    nw = fx + (c.spend - fx) * f,
    k = nw / Math.max(1, c.spend);
  if (x.led && x.spends.length) {
    x.spends.forEach(r => (r.amt = Math.round(r.amt * k)));
    syncAll(x);
  } else x.spend = Math.round(nw);
  return x;
}
function addIncome(c, amt, pct) {
  const x = mvClone(c),
    own = ownTake(c),
    add = Math.round(own * pct + amt);
  if (x.led && x.incs.length) {
    const r = x.incs.find(i => !i.partner) || x.incs[0];
    r.amt = Math.max(0, r.amt + add);
    syncAll(x);
  } else x.take = Math.max(0, x.take + add);
  return x;
}
const WORKER = c => !["Retired", "Student"].includes(c.work);
const MOVES = [
  {
    id: "househack",
    n: "House hack",
    d: "Rent out rooms or a unit so your housing costs about 40% less.",
    fit: c => c.home !== "With family" && c.work !== "Retired",
    ap: c => scaleSpend(c, ["Home"], 0.6),
  },
  {
    id: "roommate",
    n: "Take a roommate",
    d: "Share the place. Housing drops about 20%.",
    fit: c => c.home === "Renting" && c.deps !== "Kids",
    ap: c => scaleSpend(c, ["Home"], 0.8),
  },
  {
    id: "cheaper",
    n: "Move somewhere cheaper",
    d: "Same life in a lower-cost place. Everything you can cut drops about 30%.",
    fit: c => c.home !== "With family",
    ap: c => scaleAll(c, 0.7),
  },
  {
    id: "carlite",
    n: "Go car-light",
    d: "Bike, walk, share or ride for most trips. Getting around costs half.",
    fit: c => !c.led || c.spends.some(r => r.k === "Getting around" && r.amt > 100),
    ap: c => scaleSpend(c, ["Getting around"], 0.5),
  },
  {
    id: "big3",
    n: "Trim the big three by 10%",
    d: "Home, getting around and food, each 10% lighter.",
    fit: c => true,
    ap: c => scaleSpend(c, ["Home", "Getting around", "Food"], 0.9),
  },
  {
    id: "half",
    n: "Live on half",
    d: "Spend half of what comes in and keep the rest.",
    fit: c => WORKER(c) && c.take >= 3000 && c.spend > c.take * 0.5,
    ap: c => scaleAll(c, Math.max(0.3, (c.take * 0.5) / Math.max(1, c.spend))),
  },
  {
    id: "raise",
    n: "Get a 10% raise",
    d: "Ask, or earn it. 10% more coming in.",
    fit: c => WORKER(c) && c.work !== "Between jobs",
    ap: c => addIncome(c, 0, 0.1),
  },
  {
    id: "switch",
    n: "Switch jobs for 20% more",
    d: "The biggest raises usually come from changing employers.",
    fit: c => WORKER(c) && c.age < 55,
    ap: c => addIncome(c, 0, 0.2),
  },
  {
    id: "side",
    n: "Add $500 a month on the side",
    d: "A side income, however you make it.",
    fit: c => c.work !== "Retired" && !((c.x || {}).limit > 0),
    ap: c => addIncome(c, 500, 0),
  },
  {
    id: "parttime",
    n: "Part-time freedom",
    d: "You don't need the whole number. $1,500 a month from work you like covers part of the bills, so freedom comes sooner.",
    fit: c => WORKER(c),
    ap: c => c,
    opt: { passive: 1500 },
  },
  {
    id: "mini",
    n: "Mini-retirements",
    d: "Set aside 6.5% of pay for a month off every other year. It costs time on the far end and buys it back now.",
    fit: c => WORKER(c) && c.take > c.spend,
    ap: c => addIncome(c, 0, -0.065),
    cost: true,
  },
];
function moveResult(c, mv, base) {
  base = base || goalSim(c);
  const d = derive(c),
    x = mv.ap(c),
    alt = goalSim(x, mv.opt),
    f0 = d.era >= 8 ? 0 : base.eraAt[8],
    dx = derive(x),
    f1 = dx.era >= 8 ? 0 : alt.eraAt[8];
  let nx = null;
  for (let e = d.era + 1; e <= 7; e++) {
    const a = base.eraAt[e],
      b = alt.eraAt[e];
    if (a != null && a > 0 && b != null) {
      nx = { e, by: a - b };
      break;
    }
    if (a == null && b != null) {
      nx = { e, on: b };
      break;
    }
  }
  let gl = null;
  (c.goals || []).some(g => {
    if (g.done || g.era == null) return false;
    const a = base.goalAt[g.id],
      b = alt.goalAt[g.id];
    if (a != null && b != null && Math.abs(a - b) > 0.03) {
      gl = { n: g.n, by: a - b };
      return true;
    }
    if (a == null && b != null) {
      gl = { n: g.n, on: b };
      return true;
    }
    return false;
  });
  const dm = x.take - x.spend - (c.take - c.spend);
  return {
    id: mv.id,
    free: f0 != null && f1 != null ? f0 - f1 : null,
    on: f0 == null && f1 != null ? f1 : null,
    f1,
    nx,
    gl,
    dm,
    score: f0 != null && f1 != null ? f0 - f1 : f0 == null && f1 != null ? 600 - f1 : dm / 100,
  };
}
function movesFor(c) {
  const base = goalSim(c);
  return MOVES.filter(m => m.fit(c))
    .map(m => Object.assign({ mv: m }, moveResult(c, m, base)))
    .sort((a, b) => b.score - a.score);
}
const MENTORS = [
  {
    id: "koski",
    n: "Jackie Cummings Koski",
    line: "Left work at 49 with $1.3 million, as a single mom whose salary never passed $80,000.",
    lesson: "A late start on an ordinary salary can still get there.",
    moves: ["big3", "raise", "parttime"],
  },
  {
    id: "mendonsa",
    n: "Jonathan Mendonsa",
    line: "Finished pharmacy school owing $168,000 and cleared it in about four and a half years.",
    lesson: "A hard few years on debt buys back every year after.",
    moves: ["half", "big3"],
  },
  {
    id: "barrett",
    n: "Brad Barrett",
    line: "An accountant who reached financial independence at 35.",
    lesson: "A normal career plus steady saving is enough.",
    moves: ["half", "big3"],
  },
  {
    id: "johnsrud",
    n: "Jillian Johnsrud",
    line: "Began with $55,000 of debt, got to financial independence at 32, raised six kids and has taken more than a dozen mini-retirements.",
    lesson: "You can take breaks on the way instead of waiting for the end.",
    moves: ["half", "mini"],
  },
  {
    id: "fientist",
    n: "Brandon, the Mad Fientist",
    line: "Left his software job at 34 in 2016. He has since said he wishes he had balanced saving with enjoying life along the way.",
    lesson: "Get there, but not by giving up the years in between.",
    moves: ["half", "parttime"],
  },
  {
    id: "shenleung",
    n: "Kristy Shen and Bryce Leung",
    line: "Put their house fund into investments, and left their engineering jobs in 2015 at 31 and 32 with about $1 million.",
    lesson: "Housing is the biggest choice you make. It's allowed to be a different one.",
    moves: ["cheaper", "roommate"],
  },
  {
    id: "mmm",
    n: "Mr. Money Mustache",
    line: "Stopped working around 30 and has written for years about living well on a small budget in Colorado.",
    lesson: "Spending less is the fastest lever most people have.",
    moves: ["carlite", "half"],
  },
];
/* retirees: a paycheck from savings */
function drawdown(c, d) {
  if (c.work !== "Retired") return null;
  const gap = Math.max(0, c.spend - c.take),
    rate = c.inv > 0 ? (gap * 12) / c.inv : gap > 0 ? 1 : 0;
  let inv = c.inv,
    y = 0;
  if (gap > 0)
    while (inv > 0 && y < 60) {
      inv = inv * 1.04 - gap * 12;
      y++;
    }
  else y = 60;
  return {
    gap,
    rate,
    years: y,
    toAge: y >= 60 ? null : c.age + y,
    light: rate <= 0.04 ? "green" : rate <= 0.055 ? "yellow" : "red",
    safe: Math.round((c.inv * 0.04) / 12),
  };
}
const TX_DEF = { "Retirement plan at work": "pre", "IRA or Roth IRA": "roth", "Other investments": "tax", HSA: "hsa" },
  TX_N = {
    pre: "Taxed when you take it out",
    roth: "Never taxed again (Roth)",
    tax: "Regular account",
    hsa: "Health account",
  };
function txOf(r) {
  /* the player's own pick, then the kind, then the name of a line the player typed */
  return (
    r.tx ||
    TX_DEF[r.k] ||
    (/\broth\b/i.test(r.k)
      ? "roth"
      : /\bhsa\b|health/i.test(r.k)
        ? "hsa"
        : /\b(401|403|457|ira|tsp)|retire|pension/i.test(r.k)
          ? "pre"
          : "tax")
  );
}
function txSplit(c) {
  const o = { pre: 0, roth: 0, tax: 0, hsa: 0 };
  (c.invs || []).forEach(r => {
    o[txOf(r)] += r.amt;
  });
  return o;
}
function bridge(c, d) {
  const stop = Math.max(c.age, c.ret);
  if (stop >= 59.5) return null;
  const yrs = 59.5 - stop,
    need = yrs * c.spend * 12,
    s = txSplit(c),
    reach = s.tax + Math.max(0, d.cash - d.target * c.spend);
  return { stop, yrs, need, reach, short: Math.max(0, need - reach), split: s };
}
