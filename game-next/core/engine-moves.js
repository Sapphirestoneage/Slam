/* ============================================================================
   SLAM the Game: core/engine-moves.js
   PURPOSE     The next step: the skills, the candidates for the next move and the best one,
               the level of an area, the gates of the trees, the score of a region, the
               split that payday suggests, the snapshot and the year wrapped.
   OUTPUT      17 functions. Names: LEVP, REG_ERA, nodeEff, DUPSET, refreshDup, skillDone,
               treeSize, treeDone, nextSkill, candidates, bestMove, areaLevel, treeGate,
               regionTrees, and 6 more.
   DEPENDS ON  core/engine.js and the files before it. This file was a part of
               core/engine.js until 2026-12-11: the browser loads it right after, in the old
               order, so each name is found as before.
   RULES       The same rules as core/engine.js: no DOM, plain data in and out.
   ========================================================================= */
/* efficiency: payoff, times how well it fits where you are, times a safety bonus, divided by effort. 0 to 100. */
const LEVP = { S: 1, A: 0.8, B: 0.6, C: 0.45 },
  EFFD = { m: 1, h: 1.3, d: 1.7, w: 2.2, M: 3, o: 2 },
  EFFT = { m: "Minutes", h: "An hour or two", d: "About a day", w: "A few weeks", M: "Months", o: "An ongoing habit" },
  BAND_EFF = ["h", "d", "w", "w", "M"];
const REG_ERA = {
  debt: [0, 3],
  safety: [0, 5],
  cash: [0, 5],
  invest: [2, 9],
  taxes: [4, 9],
  earn: [0, 9],
  deals: [3, 9],
  home: [3, 9],
  people: [0, 9],
  life: [5, 9],
};
function nodeEff(n) {
  const e = n.e;
  return /min/.test(e)
    ? "m"
    : /hour/.test(e)
      ? "h"
      : /day/.test(e)
        ? "d"
        : /Week/.test(e)
          ? "w"
          : /Month/.test(e)
            ? "M"
            : "o";
}
let DUPSET = new Set();
function refreshDup(c, d) {
  DUPSET = new Set(
    Object.keys(DUP)
      .filter(k => nodeRankRaw(c, d, k) >= nodeMax(k))
      .map(k => DUP[k])
  );
}
function skillDone(c, id) {
  return !!c.skills[id] || DUPSET.has(id);
}
function treeSize(t) {
  return SKILLS[t].skills.length;
}
function treeDone(c, t) {
  let n = 0;
  const z = treeSize(t);
  for (let i = 0; i < z; i++) if (skillDone(c, t + ":" + i)) n++;
  return n;
}
function nextSkill(c, t) {
  const z = treeSize(t);
  for (let i = 0; i < z; i++) if (!skillDone(c, t + ":" + i)) return i;
  return -1;
}
function candidates(c, d, today) {
  const out = [],
    era = d.era,
    nxt = ERA_NODES[era + 1] || [],
    ear = [];
  for (let e = 1; e <= era; e++) (ERA_NODES[e] || []).forEach(x => ear.push(x));
  const parked = id => (c.na && c.na[id]) || (c.park[id] && daysBetween(c.park[id], today) < 7),
    noDebt = c.debt === 0;
  NODES.forEach(n => {
    if (nodeRankRaw(c, d, n.id) >= n.r || parked(n.id)) return;
    if (!applies(c, n)) return;
    if (noDebt && ["cd_list", "cd_auto", "cd_method", "cd_stop", "cd_apr", "cd_first", "cd_gone"].includes(n.id))
      return;
    if (n.id === "cd_first" && c.high !== "yes" && nodeRankRaw(c, d, "cd_method") < 1) return;
    const P = n.gate ? 1 : 0.8,
      F = nxt.includes(n.id) || ear.includes(n.id) ? 1.5 : 0.6,
      S = era < 5 || ear.includes(n.id) ? 1.3 : 1,
      ef = nodeEff(n);
    out.push({
      kind: "node",
      tier: nxt.includes(n.id) || ear.includes(n.id) ? 0 : 1,
      id: n.id,
      title: n.n,
      why: n.why,
      eff: ef,
      score: Math.round(Math.min(100, ((P * F * S) / EFFD[ef] / 1.95) * 100)),
      tag: nxt.includes(n.id)
        ? "Moves you toward " + ERAS[era + 1].n
        : ear.includes(n.id)
          ? "Left over from an earlier era"
          : "Good to have",
    });
  });
  if (typeof SKILLS !== "undefined")
    Object.keys(TREES).forEach(t => {
      if (!SKILLS[t]) return;
      /* a short tree joins the path when the player picks it: in focus, or one step done */
      if (treeShort(t) && !c.garden.includes(t) && !treeDone(c, t)) return;
      const i = nextSkill(c, t);
      if (i < 0) return;
      const id = t + ":" + i;
      if (parked(id) || DUPREV[id]) return;
      const s = SKILLS[t].skills[i],
        z = treeSize(t),
        b = Math.floor(i / (z / 5)),
        ef = s[4] || BAND_EFF[b],
        rg = REG_ERA[TREES[t].r],
        dist = era < rg[0] ? rg[0] - era : era > rg[1] ? era - rg[1] : 0;
      let F = Math.max(0.3, 1 - 0.2 * dist);
      if (era < b * 2) F *= 0.5;
      const planted = c.garden.includes(t);
      if (planted) F *= 1.3;
      const g = treeGate(c, d, t);
      if (g) F *= 0.4;
      const S = (TREES[t].r === "debt" || TREES[t].r === "safety") && era < 5 ? 1.3 : 1;
      out.push({
        kind: "skill",
        tier: planted && !g ? 1 : 2,
        id,
        title: s[0],
        why: s[3] || s[1],
        eff: ef,
        score: Math.round(Math.min(100, (((LEVP[s[5]] || 0.6) * F * S) / EFFD[ef] / 1.95) * 100)),
        tag: g
          ? "Not the best time yet"
          : planted
            ? "From your focus"
            : dist === 0
              ? "Fits where you are"
              : "A bit early for you",
      });
    });
  const cn = constraint(c, d);
  if (cn && cn.k === "income") {
    const ern = out
        .filter(x => x.kind === "skill" && /^(income-career|side-hustles):/.test(x.id))
        .sort((a, b) => b.score - a.score),
      doneToday = Object.keys(c.skills).some(id => /^(income-career|side-hustles):/.test(id) && c.skills[id] === today);
    ern.forEach((x, i) => {
      x.tier = 0;
      x.tag = "Your biggest lever right now";
      if (i === 0 && !doneToday) x.score = 101;
    });
  }
  return out.sort((a, b) => a.tier - b.tier || b.score - a.score);
}
function bestMove(c, d, today) {
  const l = candidates(c, d, today || todayISO());
  return (
    l[0] || {
      kind: "plant",
      id: null,
      title: "Pick an area to work on",
      why: "Everything on your list is done or parked.",
      score: 0,
      eff: "m",
      tag: "",
    }
  );
}
/* A short tree of data/skills2.js. It is an extra: it does not count in the level of an area, so the level of a
   saved game stays as it was. */
function treeShort(t) {
  return typeof SKILLS_SHORT !== "undefined" && !!SKILLS_SHORT[t];
}
function areaLevel(c, d, r) {
  const reg = REGIONS.find(x => x.id === r),
    ts = regionTrees(r).filter(t => !treeShort(t));
  let lv = 0,
    cur = null;
  for (let b = 0; b < 5; b++) {
    let dn = 0,
      tot = 0;
    ts.forEach(t => {
      const z = treeSize(t) / 5;
      for (let k = 0; k < z; k++) {
        tot++;
        if (skillDone(c, t + ":" + (b * z + k))) dn++;
      }
    });
    if (reg.start)
      NODES.filter(n => n.t === reg.start && n.tier === TIERS[b] && applies(c, n)).forEach(n => {
        tot++;
        if (nodeRankRaw(c, d, n.id) >= n.r) dn++;
      });
    if (tot && dn / tot >= 0.8) lv++;
    else {
      cur = { done: dn, total: tot };
      break;
    }
  }
  return { level: Math.min(5, lv + 1), complete: lv >= 5, done: cur ? cur.done : 0, total: cur ? cur.total : 0 };
}
function treeGate(c, d, t) {
  if (t === "alternatives-speculation" && d.era < 5)
    return { why: "Side bets work best after your foundation is built.", route: "Reach the Future You era." };
  if (t === "withdrawal-decumulation" && d.era < 6)
    return {
      why: "Spending plans matter once you're on track to live off your investments.",
      route: "Reach Quiet Quitting FI.",
    };
  if (t === "real-estate" && c.high === "yes")
    return { why: "Lenders count heavy debt against you.", route: "Clear your 8%+ debt first (the Debt Free era)." };
  if (t === "deals-smart-buying" && c.high === "yes")
    return {
      why: "Everyday deals are fine now. Card and bank bonuses wait, because 8%+ interest eats more than a bonus pays.",
      route: "Clear your 8%+ debt, then bonuses open up.",
    };
  if (t === "entrepreneurship" && c.months < 1)
    return {
      why: "Starting a business with no cushion is a gamble.",
      route: "Build your $1,000 cushion, then a month of spending.",
    };
  return null;
}
function regionTrees(r) {
  return Object.keys(TREES).filter(t => TREES[t].r === r);
}
function regionScore(c, d, r) {
  const reg = REGIONS.find(x => x.id === r),
    ts = regionTrees(r).filter(t => !treeShort(t));
  let done = ts.reduce((a, t) => a + treeDone(c, t), 0),
    den = 5 * ts.length;
  if (reg.start) {
    const ns = NODES.filter(n => n.t === reg.start && !(n.deps && c.deps === "None"));
    den += ns.length;
    done += ns.filter(n => nodeRankRaw(c, d, n.id) >= n.r).length;
  }
  return Math.round((done / den) * 100);
}

function paySuggest(c, d, free) {
  if (!d.g[1]) {
    const gap = Math.max(0, 1000 - d.cash);
    if (free && gap > 0 && free > gap && c.high === "yes") {
      const p = Math.max(1, Math.min(99, Math.round((gap / free) * 100)));
      return {
        split: { Cushion: p, "Extra on debt": 100 - p },
        why: "Finish your $1,000 cushion first, then send the rest at the debt charging 8% or more.",
      };
    }
    return { split: { Cushion: 100 }, why: "Your first $1,000 comes before everything else." };
  }
  if (c.high === "yes")
    return { split: { "Extra on debt": 100 }, why: "Debt at 8% or more is the best guaranteed return you have." };
  if (!d.g[4]) return { split: { Cushion: 100 }, why: "Next gate is your full emergency fund." };
  return { split: { Invest: 100 }, why: "Your foundation is set. This is money for future you." };
}
function payScore(pick, sug) {
  let s = 0;
  Object.keys(sug).forEach(k => (s += Math.min(pick[k] || 0, sug[k])));
  return s;
}
function payImpact(c, d) {
  const L = d.left;
  if (L <= 0) return null;
  if (!d.g[1]) return { goal: "your $1,000 cushion", n: Math.max(1, Math.ceil((1000 - d.cash) / L)) };
  if (c.high === "yes") return { goal: "paying off what you owe", n: Math.max(1, Math.ceil(c.debt / L)) };
  if (!d.g[4])
    return { goal: "your full emergency fund", n: Math.max(1, Math.ceil((d.target * c.spend - d.cash) / L)) };
  return null;
}

function snapshot(c, d, today, verified) {
  return {
    d: today,
    nw: Math.round(d.nw),
    debt: c.debt,
    inv: c.inv,
    cash: Math.round(d.cash),
    take: c.take,
    spend: c.spend,
    era: d.era,
    yrs: d.yrs,
    verified: !!verified,
  };
}
function wrapped(c, today) {
  const yr = today.slice(0, 4),
    h = c.hist.filter(x => x.d.slice(0, 4) === yr),
    first = h[0],
    last = h[h.length - 1];
  const feels = {};
  c.diary
    .filter(x => x.d.slice(0, 4) === yr)
    .forEach(x => {
      feels[x.feel] = (feels[x.feel] || 0) + 1;
    });
  const top = Object.keys(feels).sort((a, b) => feels[b] - feels[a])[0] || null;
  return {
    year: yr,
    nwChange: first && last ? last.nw - first.nw : 0,
    debtPaid: first && last ? Math.max(0, first.debt - last.debt) : 0,
    eras: first && last ? last.era - first.era : 0,
    skills: Object.values(c.skills).filter(x => String(x).slice(0, 4) === yr).length,
    days: c.diary.filter(x => x.d.slice(0, 4) === yr).length,
    paydays: c.paydays.filter(x => x.d.slice(0, 4) === yr).length,
    feeling: top,
    badges: c.badges.filter(x => x.d.slice(0, 4) === yr).length,
    sessions: h.length,
  };
}
