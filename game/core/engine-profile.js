/* ============================================================================
   SLAM the Game: core/engine-profile.js
   PURPOSE     The profile of one player: the era, what is free to spend, the migration of
               an old save, the debts in step with the balances, how sharp the numbers are,
               the typical amounts, the spending rows, and what a move changes.
   OUTPUT      19 functions. Names: eraProg, better, freeToSpend, migrate, syncDebt,
               syncAll, isEmployee, hhSize, isSharp, sharpList, sharpPct, sharpNext,
               applyTypical, typSpend, and 4 more.
   DEPENDS ON  core/engine.js and the files before it. This file was a part of
               core/engine.js until 2026-12-11: the browser loads it right after, in the old
               order, so each name is found as before.
   RULES       The same rules as core/engine.js: no DOM, plain data in and out.
   ========================================================================= */
function eraProg(c, d) {
  const e = Math.min(9, d.era + 1),
    s = eraSteps(c, d, e),
    dn = s.filter(x => x.done).length;
  return { e, n: ERAS[e].n, done: dn, total: s.length, pct: s.length ? Math.round((dn / s.length) * 100) : 0 };
}
function better(c, d) {
  const h = c.base || c.hist[0];
  if (!h) return { pct: 0, from: Math.round(d.nw), now: Math.round(d.nw) };
  const base = Math.max(Math.abs(h.nw), c.spend * 3, 1000);
  return { pct: Math.round(((d.nw - h.nw) / base) * 100), from: h.nw, now: Math.round(d.nw) };
}
function freeToSpend(c, d) {
  const p = spendParts(c),
    goal = Math.max(0, c.take - c.spend),
    real = isSharp(c, "take") && isSharp(c, "spend"),
    free = c.take >= c.spend ? p.flex : Math.max(0, c.take - p.fixed);
  return {
    in: c.take,
    bills: p.fixed,
    goal,
    free,
    week: Math.round((free * 12) / 52),
    real,
    short: c.take < c.spend ? c.spend - c.take : 0,
  };
}
function migrate(c) {
  const n = Object.assign(newChar(), c);
  n.sharp = Object.assign({ low: false, match: false, tax: false }, c.sharp || {});
  n.prot = n.prot || {};
  n.wins = n.wins || [];
  n.caught = n.caught || {};
  n.na = n.na || {};
  n.routines = n.routines || [];
  n.season = n.season || {};
  n.goals = n.goals || [];
  n.x = n.x || {};
  if (n.led && !(n.spends && n.spends.length)) {
    const sp = n.home === "With family" ? SPLIT_FAM : SPLIT,
      was = !!(c.sharp && c.sharp.spend);
    let left = n.spend;
    n.spends = SPEND_K.map((k, i) => {
      const a = i === 4 ? Math.max(0, left) : Math.round((n.spend * sp[i]) / 10) * 10;
      left -= a;
      return { k, amt: a, s: was };
    });
  }
  dbKeep(n); /* engine-life.js: a game saved before Dec 27 2026 has the payment of each open debt too */
  return n;
}
function syncDebt(c) {
  if (typeof cardSync === "function") cardSync(c); /* mycards.js: paid-in-full cards, the 0% end, the rough total */
  c.debt = rsum(c.debts);
  c.high = c.debts.some(x => x.high && x.amt > 0) ? "yes" : "no";
  c.debts.forEach(x => {
    x.was = Math.max(x.was || 0, x.amt);
  });
  dbKeep(c); /* engine-life.js: the payment of each open debt, for the day it is gone */
}
function syncAll(c) {
  if (!c.led) return;
  if (c.incs.length) c.take = rsum(c.incs);
  if (c.spends.length) c.spend = Math.max(1, rsum(c.spends));
  c.months = c.spend > 0 ? rsum(c.cashes.filter(x => !x.hold)) / c.spend : 0;
  c.inv = rsum(c.invs);
  syncDebt(c);
}
function isEmployee(c) {
  return !["Student", "Between jobs", "Self-employed", "Retired"].includes(c.work);
}
/* Does the game have an answer for this balance? k: "cash", "inv" or "debt". A line is an answer, also a guessed one
   (it comes from a range the player tapped) and also a line of zero. With no line, the numbers that every new game
   starts from (newChar) are not an answer, and a game with lines but none for cash has no cash answer. A screen that
   shows a balance on its own says "not known yet" when this is false, never zero. */
function balKnown(c, k) {
  const rows = k === "cash" ? c.cashes : k === "inv" ? c.invs : c.debts,
    X = c.x || {},
    s = X.cb;
  if ((rows || []).length) return true;
  /* a tap on "I have none" (ask.js) is an answer */
  if (X.none && X.none[k]) return true;
  /* the four taps of the opening did not ask about debts, and the rest of setup is not done */
  if (k === "debt" && s && s.a && !s.setup && !(s.era || []).includes("debts")) return false;
  if (k === "cash") return !c.led && c.months !== newChar().months;
  return k === "inv" ? c.inv !== newChar().inv : c.debt !== newChar().debt;
}
/* The words and the button of a balance with no answer, the same on every screen. */
const BAL_KEYS = ["cash", "inv", "debt"],
  BAL_OPEN = "Not known yet",
  BAL_NAME = { cash: "cash", inv: "investments", debt: "debts" };
/* An amount in words, or the words above when nobody answered it. */
const balTxt = (c, k, v) => (balKnown(c, k) ? money(v) : BAL_OPEN);
function balAsk(k) {
  return `<button class="ghost wide slim" data-a="sharp" data-v="${k}">Put in your ${BAL_NAME[k]}</button>`;
}
/* The people who live with the player and share the household (UX pass, item 21): the player, a partner, the
   kids (c.kidCount, 4 means 4 or more) and the roommates (c.roommateCount). taxSide: only the people of one tax
   household (no roommates), for the health-plan credit. A count that was skipped counts as 1 when the kind was
   picked. */
function hhSize(c, taxSide) {
  const live = c.live || [],
    has = k => live.includes(k),
    n = (v, on) => (!on ? 0 : v != null && isFinite(+v) ? +v : 1),
    partner = has("A partner") || c.rel === "Married" ? 1 : 0,
    kids = n(c.kidCount, has("Kids") || c.deps === "Kids"),
    mates = taxSide ? 0 : n(c.roommateCount, has("Roommates"));
  return 1 + partner + kids + mates;
}
function isSharp(c, k) {
  return k === "take"
    ? c.incs.length > 0 && c.incs.every(x => x.s)
    : k === "cash"
      ? c.cashes.length > 0 && c.cashes.every(x => x.s)
      : k === "debt"
        ? c.debts.every(x => x.s)
        : k === "spend"
          ? c.spends.length > 0 && c.spends.every(x => x.s)
          : k === "inv"
            ? c.invs.every(x => x.s)
            : !!c.sharp[k];
}
function sharpList(c) {
  const l = ["take", "spend", "cash"].concat(
    c.debts.length ? ["debt"] : [],
    c.invs.length ? ["inv"] : [],
    isEmployee(c) ? ["match"] : [],
    c.invs.length ? ["tax"] : []
  );
  return c.gentle && l.includes("debt") ? l.filter(k => k !== "debt").concat(["debt"]) : l;
}
function sharpPct(c) {
  const l = sharpList(c);
  return Math.round((l.filter(k => isSharp(c, k)).length / l.length) * 100);
}
function sharpNext(c, today) {
  return sharpList(c).find(k => !isSharp(c, k) && c.skip[k] !== today) || null;
}
function applyTypical(c) {
  const s = c.sharp,
    t = TYP[c.work] || TYP["First job"],
    fam = c.home === "With family",
    r50 = x => Math.round(x / 50) * 50;
  c.led = true;
  const ik = c.incKinds.length ? c.incKinds : ["A main job"];
  const iw = ik.reduce((a, k) => a + (INC_W[k] || 0.3), 0);
  c.incs = ik.map(k => c.incs.find(x => x.k === k) || { k, amt: r50((t[0] * (INC_W[k] || 0.3)) / iw), s: false });
  if (!s.low) c.low = Math.round((rsum(c.incs) * 0.6) / 100) * 100;
  const TS = fam ? Math.round((t[1] * 0.5) / 100) * 100 : t[1];
  if (fam && !c.spends.some(x => x.s)) c.moveOut = t[1] - TS;
  c.spends = SPEND_K.map(
    (k, i) => c.spends.find(x => x.k === k && (x.s || x.h)) || { k, amt: typSpend(c, i), s: false }
  );
  c.spend = Math.max(1, rsum(c.spends));
  let T = (c.can1k === "No" ? 0.1 : COVER[c.cover] || 0.5) * c.spend;
  if (c.can1k === "Yes") T = Math.max(T, 1000);
  else T = Math.min(T, 900);
  const ck = CASH_K.filter(k => c.accts.includes(k));
  if (!ck.length) ck.push("Cash");
  const cw = ck.reduce((a, k) => a + (CASH_W[k] || 0.3), 0);
  c.cashes = ck.map(k => c.cashes.find(x => x.k === k) || { k, amt: r50((T * (CASH_W[k] || 0.3)) / cw), s: false });
  if (c.can1k === "Yes" && c.cashes.every(x => !x.s && !x.h) && rsum(c.cashes) < 1000)
    c.cashes[c.cashes.length - 1].amt += 1000 - rsum(c.cashes);
  const vk = INV_K.filter(k => c.accts.includes(k)),
    yr = c.spend * 12,
    a = Math.max(0, c.age - 22),
    V =
      c.invest === "Every month"
        ? yr * Math.min(6, Math.max(0.3, a / 8))
        : c.invest === "Sometimes"
          ? yr * Math.min(2, Math.max(0.1, a / 25))
          : 2000,
    W = vk.reduce((x, k) => x + INV_W[k], 0);
  /* every line of a kind stays: an IRA and a Roth IRA are two lines of the kind "IRA or Roth IRA" (x.nick) */
  c.invs = vk.flatMap(k => {
    const old = c.invs.filter(x => x.k === k);
    return old.length ? old : [{ k, amt: Math.round((V * INV_W[k]) / W / 500) * 500, s: false }];
  });
  /* every line of a kind stays: a player can have several credit cards (mycards.js) */
  c.debts = c.debtKinds.flatMap(k => {
    const old = c.debts.filter(x => x.k === k),
      d = DEBT_KINDS.find(x => x[0] === k);
    return old.length ? old : [{ k, amt: d[1], high: d[2], s: false, was: d[1] }];
  });
  if (!s.match)
    c.match = !isEmployee(c) ? "no match offered" : c.accts.includes("Retirement plan at work") ? "yes" : "no";
  if (!s.tax) c.tax = c.invest === "Every month" && c.accts.includes("IRA or Roth IRA") ? "some" : "no";
  syncAll(c);
}
/* The typical amount of spending group i (SPEND_K) for this profile: the stock number of applyTypical. */
function typSpend(c, i) {
  const t = TYP[c.work] || TYP["First job"],
    fam = c.home === "With family",
    TS = fam ? Math.round((t[1] * 0.5) / 100) * 100 : t[1];
  return Math.round((TS * (fam ? SPLIT_FAM : SPLIT)[i]) / 50) * 50;
}
function rowsFromNumbers(c, inc) {
  c.led = true;
  c.incs = inc || [{ k: "A main job", amt: c.take, s: true }];
  c.incKinds = c.incs.map(x => x.k);
  c.cashes = [{ k: "Checking", amt: Math.round(c.months * c.spend), s: true }];
  c.invs = c.inv > 0 ? [{ k: "Retirement plan at work", amt: c.inv, s: true }] : [];
  c.debts.forEach(x => {
    x.s = true;
    x.was = x.amt;
  });
  c.debtKinds = c.debts.map(x => x.k);
  c.sharp = { low: true, match: true, tax: true };
  const sp = c.home === "With family" ? SPLIT_FAM : SPLIT;
  let left = c.spend;
  c.spends = SPEND_K.map((k, i) => {
    const a = i === 4 ? left : Math.round((c.spend * sp[i]) / 10) * 10;
    left -= a;
    return { k, amt: a, s: true };
  });
  syncAll(c);
}
function spendParts(c) {
  const g = k => {
    const r = c.spends.find(x => x.k === k);
    return r ? r.amt : 0;
  };
  const fixed = g("Home") + g("Getting around") + g("Bills and subscriptions"),
    flex = g("Food") + g("Fun and everything else");
  return { fixed, flex };
}
function rowsOf(c, t) {
  return t === "cash" ? c.cashes : t === "inv" ? c.invs : t === "debt" ? c.debts : c.incs;
}
/* a money move changes the ledger right away. types: paid (debt down), extra (cash up), saved (cash or investments up), cost (cash down, or debt up if it went on a card) */
function applyMove(c, m) {
  const p = m.row.split(":"),
    row = rowsOf(c, p[0])[+p[1]];
  if (!row) return 0;
  const before = derive(c).nw;
  if (m.t === "paid") row.amt = Math.max(0, row.amt - m.amt);
  else if (m.t === "extra" || m.t === "saved") row.amt += m.amt;
  else if (p[0] === "debt") row.amt += m.amt;
  else row.amt = Math.max(0, row.amt - m.amt);
  syncAll(c);
  m.k = row.k;
  m.delta = Math.round(derive(c).nw - before);
  c.moves.push(m);
  return m.delta;
}
