/* ============================================================================
   SLAM the Game: core/engine-derive.js
   PURPOSE     Dates and growth (todayISO, addDays, periods, grow, yearsTo), a new profile
               (newChar), and derive(): the function that works out each number of a
               profile. Also the steps of an era and the chapter of a profile.
   OUTPUT      22 functions. Names: iso, todayISO, parseISO, addDays, daysBetween, periods,
               nextPayAfter, grow, yearsTo, yearsToFi, futureValueMonthly, clampStat,
               newChar, nodeRankRaw, and 9 more.
   DEPENDS ON  core/engine.js and the files before it. This file was a part of
               core/engine.js until 2026-12-11: the browser loads it right after, in the old
               order, so each name is found as before.
   RULES       The same rules as core/engine.js: no DOM, plain data in and out.
   ========================================================================= */
function iso(dt) {
  const p = n => String(n).padStart(2, "0");
  return dt.getFullYear() + "-" + p(dt.getMonth() + 1) + "-" + p(dt.getDate());
}
function todayISO() {
  return iso(new Date());
}
function parseISO(s) {
  const a = s.split("-").map(Number);
  return new Date(a[0], a[1] - 1, a[2]);
}
function addDays(s, n) {
  const d = parseISO(s);
  d.setDate(d.getDate() + n);
  return iso(d);
}
function daysBetween(a, b) {
  return Math.round((parseISO(b) - parseISO(a)) / 864e5);
}
function periods(f) {
  return { Weekly: 52, "Every 2 weeks": 26, "Twice a month": 24, Monthly: 12, "It varies": 12, Daily: 260 }[f] || 12;
}
function nextPayAfter(s, f) {
  if (f === "Weekly") return addDays(s, 7);
  if (f === "Every 2 weeks") return addDays(s, 14);
  if (f === "Twice a month") return addDays(s, 15);
  const d = parseISO(s);
  d.setMonth(d.getMonth() + 1);
  return iso(d);
}

/* r: the yearly growth to use. Left out: R. The three lines of features/range.js give their own. */
function grow(inv, yr, save, r) {
  r = r == null ? R : r;
  for (let i = 0; i < yr; i++) inv = inv * (1 + r) + save;
  return inv;
}
function yearsTo(inv, save, goal) {
  if (inv >= goal) return 0;
  for (let n = 1; n <= 80; n++) {
    inv = inv * (1 + R) + save;
    if (inv >= goal) return n;
  }
  return null;
}
/* yearsToFi(c, inv, save, from, opt): the first whole year n (0 to 80) in which money that starts at inv at age `from`,
   grows R a year and gets `save` at each year end, reaches fiNeed(c, from + n). null when it never does. */
function yearsToFi(c, inv, save, from, opt) {
  opt = Object.assign({ ends: payEnds(c) }, opt); /* once: each year asks for the need */
  if (inv >= fiNeed(c, from, opt)) return 0;
  for (let n = 1; n <= 80; n++) {
    inv = inv * (1 + R) + save;
    if (inv >= fiNeed(c, from + n, opt)) return n;
  }
  return null;
}
function futureValueMonthly(m, years) {
  return m * 12 * ((Math.pow(1 + R, years) - 1) / R);
}
const clampStat = x => Math.max(8, Math.min(20, Math.round(x)));

function newChar(over) {
  return Object.assign(
    {
      name: "You",
      demo: false,
      age: 27,
      ret: 60,
      death: 90,
      payFreq: "Every 2 weeks",
      payNext: todayISO(),
      steady: "Steady",
      take: 4200,
      low: 3000,
      spend: 3600,
      moveOut: 1200,
      months: 0.5,
      inv: 2000,
      debt: 9000,
      high: "yes",
      match: "yes",
      tax: "no",
      bonus: "no",
      rel: "Single, seeking",
      intent: "Partnered",
      samePage: "Mostly",
      work: "First job",
      home: "Renting",
      deps: "None",
      element: "Fire",
      drive: "Achieving",
      order: "Planner",
      give: "Balanced",
      want: "saver",
      adv: "None",
      chapter: null,
      launch: "Soft",
      legacy: false,
      nodes: {},
      skills: {},
      muscles: {},
      plate: [],
      garden: [],
      compost: 0,
      boost: {},
      slots: 5,
      spoons: 3,
      streak: 0,
      lastDaily: "",
      calib: [],
      diary: [],
      paydays: [],
      hist: [],
      badges: [],
      peakEra: 0,
      confEra: null,
      dark: false,
      cross6: null,
      cross7: null,
      happy: null,
      saved: [],
      viewed: 0,
      placed: false,
      led: false,
      spends: [],
      prot: {},
      incs: [],
      incKinds: ["A main job"],
      cashes: [],
      invs: [],
      debts: [],
      debtKinds: [],
      mort: false,
      accts: ["Checking"],
      live: ["On my own"],
      share: "No one",
      can1k: "No",
      cover: "Less than a month",
      invest: "No",
      payKnown: false,
      sharp: { low: false, match: false, tax: false },
      wins: [],
      caught: {},
      na: {},
      routines: [],
      season: {},
      skip: {},
      moves: [],
      park: {},
      enn: null,
      x: {},
      goals: [],
      goalShare: null,
      hrs: null,
      tp: null,
      gentle: false,
      gwin: null,
    },
    over || {}
  );
}

function nodeRankRaw(c, d, id) {
  if (typeof esHas === "function" && esHas(id)) return esRank(c, d, id); /* eras.js: a step of that file */
  if (id[0] === "m") return c.muscles[id.slice(1)] ? 1 : 0;
  const nd = NODES.find(x => x.id === id);
  let v = c.nodes[id] || 0;
  if (id === "sf_little" && d.g[1]) v = Math.max(v, 1);
  if (id === "cd_gone" && highFree(c)) v = Math.max(v, 1);
  if (id === "cd_list" && c.led && c.debts.every(x => x.s) && isSharp(c, "cash")) v = Math.max(v, 1);
  if (id === "sf_renters" && c.prot.renters === "Yes") v = Math.max(v, 1);
  if (id === "sf_disab" && c.prot.disab === "Yes") v = Math.max(v, 1);
  if (id === "sf_term" && c.prot.life === "Yes") v = Math.max(v, 1);
  if (id === "sf_hysa" && c.cashes.some(x => x.hy)) v = Math.max(v, 1);
  if (id === "cd_first" && c.debts.some(x => x.amt === 0 && x.was > 0)) v = Math.max(v, 1);
  if (id === "sf_bige") v = Math.max(v, Math.floor(Math.min(1, c.months / d.target) * 4 + 1e-9));
  return Math.min(v, nd.r);
}
function nodeMax(id) {
  if (typeof esHas === "function" && esHas(id)) return esMax(id); /* eras.js: a step of that file */
  return id[0] === "m" ? 1 : NODES.find(x => x.id === id).r;
}
function nodeTitle(id) {
  if (typeof esHas === "function" && esHas(id)) return esTitle(id); /* eras.js: a step of that file */
  return id[0] === "m" ? MUSCLES[+id.slice(1)] : NODES.find(x => x.id === id).n;
}

/* derive(c) returns all computed numbers of one profile. deriveBase(c) is the part from this file. */
function derive(c) {
  const d = deriveBase(c);
  if (typeof deriveEras === "function") deriveEras(c, d); /* eras.js: hold a later era until its key moment is done */
  return d;
}
/* No high-interest debt? With the debts on a list, the list says it; else the one answer (c.high). */
function highFree(c) {
  return c.led && (c.debts || []).length ? !c.debts.some(x => x.high && x.amt > 0) : c.high === "no";
}
function deriveBase(c) {
  const d = {};
  d.cash = c.led ? rsum(c.cashes.filter(x => !x.hold)) : c.months * c.spend;
  d.nw = d.cash + c.inv - c.debt;
  d.realm = d.nw < 0 ? "Underground" : "Surface";
  d.fiSpend = (c.spend + (c.home === "With family" ? c.moveOut || 0 : 0)) * 12;
  d.fiBase = d.fiSpend / SWR;
  d.fi = fiNeed(c, c.age);
  d.save = Math.max(0, (c.take - c.spend) * 12);
  d.rate = c.take > 0 ? Math.max(0, (c.take - c.spend) / c.take) : 0;
  d.pct = d.fi > 0 ? Math.max(0, Math.min(100, (d.nw / d.fi) * 100)) : 0;
  d.level = Math.floor(d.pct);
  /* DECISION (Nov 29 2026): years to FI is the first year the invested money reaches the FI number OF THAT YEAR'S AGE
     (fiNeed at age + n), not the number for stopping today. The number shrinks with age when Social Security, a
     pension or an expense that ends is part of the plan, because fewer bridge years are left to pay for. This is how
     FI planners (ProjectionLab, cFIREsim, a CFP's retirement-income run) date FI. With no Social Security, pension
     or ending expense the two ways give the same year. d.fi stays the number for stopping today; d.fiAt is the
     number on the FI date. To undo: d.yrs = yearsTo(c.inv, d.save, d.fi). */
  d.yrs = yearsToFi(c, c.inv, d.save, c.age);
  d.etaAge = d.yrs === null ? null : c.age + d.yrs;
  d.fiAt = d.yrs === null ? null : fiNeed(c, c.age + d.yrs);
  const toRet = Math.max(0, c.ret - c.age);
  d.toRet = toRet;
  d.target = Math.max(1, c.age / 5);
  d.fiRet = fiNeed(c, Math.max(c.age, c.ret));
  d.coastNum = d.fiRet / Math.pow(1 + R, toRet);
  d.qq = grow(c.inv, toRet, ROTH) >= d.fiRet;
  const X = c.x || {},
    rtd = c.work === "Retired";
  const g = [
    true,
    d.cash >= Math.min(1000, X.limit > 0 ? X.limit * 0.85 : 1000),
    c.match !== "no" || rtd,
    highFree(c),
    c.months >= d.target || (X.limit > 0 && d.cash >= X.limit * 0.85),
    c.tax === "yes" || rtd,
    d.qq,
    c.inv >= d.coastNum,
    c.inv >= d.fi,
  ];
  g[9] = g[8] && (c.legacy || c.deps === "Kids" || c.rel === "Married");
  d.g = g;
  let e = 0;
  for (let i = 1; i < 10; i++) {
    if (g[i]) e = i;
    else break;
  }
  d.rawEra = e;
  d.era = c.confEra === null || c.confEra === undefined ? e : Math.min(e, c.confEra);
  d.pending = e > d.era;
  d.ahead = 0;
  for (const i of [8, 7, 5, 4]) {
    if (i > e + 1 && g[i]) {
      d.ahead = i;
      break;
    }
  }
  d.hp = Math.min(1, c.months / d.target);
  d.prot = NODES.filter(n => n.prot && applies(c, n));
  d.acDone = d.prot.filter(n => nodeRankRaw(c, d, n.id) >= n.r).length;
  d.acMax = d.prot.length;
  d.nodesDone = NODES.filter(n => nodeRankRaw(c, d, n.id) >= n.r).length;
  d.mus = Object.values(c.muscles).filter(Boolean).length;
  d.skillsDone = Object.keys(c.skills).length;
  d.varies = c.steady !== "Steady";
  d.lowGap = d.varies ? Math.max(0, c.spend - c.low) : 0;
  d.lowCover = d.lowGap > 0 ? d.cash / d.lowGap : null;
  d.dryNeed = (X.dry || 0) * d.lowGap;
  d.dryShort = d.dryNeed > d.cash;
  d.per = periods(c.payFreq);
  d.perPay = (c.take * 12) / d.per;
  d.perSpend = (c.spend * 12) / d.per;
  d.left = d.perPay - d.perSpend;
  d.stats = [
    ["Earning", "STR", clampStat(8 + c.take / 800)],
    ["Saving", "CON", clampStat(8 + d.rate * 40)],
    ["Flexibility", "DEX", clampStat(18 - (c.debt / Math.max(1, c.take * 12)) * 20 - (c.high === "yes" ? 2 : 0))],
    ["Know-how", "INT", clampStat(8 + d.mus * 0.5 + d.skillsDone * 0.1)],
    ["Habits", "WIS", clampStat(8 + d.nodesDone * 0.5 + c.streak * 0.3)],
    ["People", "CHA", clampStat(10 + (c.samePage === "Yes" ? 2 : 0) + (c.adv === "A strong network" ? 3 : 0))],
  ];
  /* SPARKS: what starting early is worth, against the same habits started from zero at 35 */
  if (c.age < 35 && d.yrs !== null) {
    const late = yearsToFi(c, 0, d.save, 35);
    d.sparksGain = late === null ? null : 35 + late - d.etaAge;
  } else d.sparksGain = null;
  return d;
}

/* eraSteps(c, d, e) returns the steps of era e. eraStepsBase() is the part from this file (eras 1 to 5). */
function eraSteps(c, d, e) {
  const steps = eraStepsBase(c, d, e);
  return typeof eraStepsMore === "function"
    ? eraStepsMore(steps, c, d, e)
    : steps; /* eras.js: the steps of this file */
}
function eraStepsBase(c, d, e) {
  const ids = (ERA_NODES[e] || []).filter(
    id =>
      (id[0] === "m" ||
        applies(
          c,
          NODES.find(n => n.id === id)
        )) &&
      !(e === 2 && c.match === "no match offered") &&
      !(e === 3 && c.debt === 0 && !["cd_method", "cd_stop", "cd_apr", "cd_first"].some(k => c.nodes[k]))
  );
  return ids.map(id => ({ id, title: nodeTitle(id), done: nodeRankRaw(c, d, id) >= nodeMax(id) }));
}
function unfinished(c, d) {
  const out = [];
  let weak = false;
  /* This file has steps for eras 1 to 5. eras.js has steps for eras 6 to 9. */
  const last = typeof esLastEra === "function" ? esLastEra() : 5;
  for (let e = 1; e <= Math.min(d.era, last); e++) {
    const s = eraSteps(c, d, e);
    if (!s.length) continue;
    const dn = s.filter(x => x.done).length;
    if (dn / s.length < 0.85) weak = true;
    s.filter(x => !x.done).forEach(x => out.push({ era: e, id: x.id, title: x.title }));
  }
  return { list: out, weak };
}

function chapterOf(c) {
  if (c.chapter) return c.chapter;
  if (c.work === "Retired") return "Winding Down";
  if (c.work === "Between jobs") return "Between Chapters";
  if (c.deps === "Kids") return "Raising a Family";
  if (c.rel === "Partnered" || c.rel === "Married") return "Partnering Up";
  if (c.work === "Established" || c.work === "Self-employed")
    return c.age >= 45 ? "Peak Earning Years" : "Getting Established";
  return "Starting Out on Your Own";
}
function identityNow(c, d) {
  let cur = IDENT[0];
  IDENT.forEach(i => {
    if (i.crit.length && i.crit.every(k => k[1](d, c))) cur = i;
  });
  return cur;
}
