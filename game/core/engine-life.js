/* ============================================================================
   SLAM the Game: core/engine-life.js
   PURPOSE     Version 14, the whole life: Social Security, income that does not need work,
               the FI need, the debts and the debt plan, the plan run month by month (goalSim),
               the dates of the eras, survival, the outlook of the debts, and what a goal needs.
   OUTPUT      37 functions. Names: SS_YEAR, ownTake, ssEst, passives, endsOf, debtEnds, payEnds, payEndsRun, fiYears, fiNeed, fiNeedRun,
               dbRate, dbEst, dbPay, dbLive, dbSpread, dbHold, dbKeep, dbWatch, dbDrop, dbGone, dbRows, dbStep, dbPlan, dbMine, runDebts,
               debtNumberWords, runDebtWords, hiRate, goalSim, debtDates, eraDates, workOptional, workOptionalIn,
               survival, debtOutlook, monthsUntil, goalNeed.
   DEPENDS ON  core/engine.js and the files before it. This file was a part of
               core/engine.js until 2026-12-11: the browser loads it right after, in the old
               order, so each name is found as before.
   RULES       The same rules as core/engine.js: no DOM, plain data in and out.
   ========================================================================= */
/* ===== v14: the whole life. Household, Social Security, home, taxes, slow months, survival, moves, mentors, drawdown ===== */
const SS_YEAR = 2026,
  SS_B1 = 1286,
  SS_B2 = 7749,
  SS_MAX = 15375,
  SSI_LIMIT = 2000;
function ownTake(c) {
  const p = (c.incs || []).filter(x => x.partner).reduce((a, x) => a + x.amt, 0);
  return Math.max(0, c.take - p);
}
function ssEst(take, stopAge) {
  if (!(take > 0)) return 0;
  const yrs = Math.max(0, Math.min(35, (stopAge || 67) - 22)),
    aime = (Math.min(SS_MAX, take / 0.8) * yrs) / 35;
  return Math.round(
    0.9 * Math.min(aime, SS_B1) + 0.32 * Math.max(0, Math.min(aime, SS_B2) - SS_B1) + 0.15 * Math.max(0, aime - SS_B2)
  );
}
function passives(c) {
  const X = c.x || {},
    sh = X.ss == null ? 0.75 : X.ss,
    ret = c.work === "Retired",
    incs = c.incs || [];
  const now = ret ? c.take : incs.filter(x => x.k === "Retirement income").reduce((a, x) => a + x.amt, 0),
    pt = incs.filter(x => x.partner).reduce((a, x) => a + x.amt, 0);
  const full = ret || c.age >= 67 ? 0 : ssEst(Math.max(0, ownTake(c) - now), Math.max(c.ret, c.age)) + ssEst(pt, 67);
  return {
    now,
    full,
    ss: sh * full,
    sh,
    pen: X.pen && X.pen.amt > 0 && !ret ? { amt: X.pen.amt, age: X.pen.age || 65 } : null,
  };
}
function endsOf(c) {
  const X = c.x || {},
    o = (X.ends || []).filter(e => e.amt > 0 && e.yrs > 0).slice();
  if (X.home && X.home.pmt > 0 && X.home.yrs > 0) o.push({ k: "Mortgage", amt: X.home.pmt, yrs: X.home.yrs });
  return o;
}
/* THE PAYMENT OF A DEBT ENDS TOO (the owner's yes, Dec 27 2026). What a player pays on debts is a part of what they spend
   (runDebts), so a payment counts toward the retirement number until its debt is gone, the same as a mortgage. Until then
   it counted for life. When each one ends: every debt at the payment it has today, with no extra, in the plan run's own
   step (dbStep). yrs Infinity: today's payment does not end it, so it counts for good. A debt that is gone: yrs 0.
   All payments together are never more than the spending they are a part of. */
function debtEnds(c) {
  /* a debt with no payment of its own stays in the list: the payments of the others go to it while it is a costly one */
  const L = runDebts(c),
    all = L.reduce((a, x) => a + x.pay, 0);
  if (!(all > 0)) return [];
  const room = Math.max(0, (c.spend || 0) - endsOf(c).reduce((a, e) => a + e.amt, 0)),
    part = Math.min(1, room / all);
  for (let m = 1; m <= 1200 && L.some(x => x.off === null); m++) {
    dbStep(L, 0, true);
    for (const x of L) if (x.off === null && x.left <= 0.005) x.off = m;
  }
  return L.map(x => ({
    k: x.name,
    amt: x.pay * part,
    yrs: x.off === null ? Infinity : x.off / 12,
    debt: true,
    high: x.high,
    need: /^car/i.test(x.k || "") /* it sits in Getting around, which is a need; each other debt is in Fun (dbHold) */,
  })).filter(e => e.amt > 0);
}
/* Every payment that ends: the ones of endsOf, and the debts. The plan run keeps endsOf apart: it pays the debts itself. */
function payEnds(c) {
  return endsOf(c).concat(debtEnds(c));
}
/* The same list for a month of the plan run in which the debts at 8% or more are paid: the run puts the money left there,
   so they are gone sooner than at today's payments alone. */
function payEndsRun(c) {
  return payEnds(c).map(e => (e.high ? Object.assign({}, e, { yrs: 0 }) : e));
}
/* THE YEARS OF LIFE AFTER WORK, from `age` on, cut where a payment starts or ends: [{ n0, n1 (years after `age`; n1 is
   Infinity for the last one), spend, pays (what comes in with no work), gap }], a month, in today's dollars. gap is
   spending less what is paid IN THOSE YEARS, never below zero: a dollar is counted one time, however many payments
   there are. opt: monthly (more spending), passive (more income that comes in with no work), ends (the payments that end;
   left out: payEnds), lean (passive takes the fun out of the spending, so a debt payment inside the fun is out already). */
function fiYears(c, age, opt) {
  /* plain loops: goalSim asks this for every month of the plan, and many screens run goalSim */
  opt = opt || {};
  const p = passives(c),
    y = Math.max(0, age - c.age),
    ends = (opt.ends || payEnds(c)).filter(e => !opt.lean || !e.debt || e.need),
    cuts = [0],
    cut = n => {
      if (n > 0 && n < Infinity && !cuts.includes(n)) cuts.push(n);
    },
    ssAt = 67 - age,
    penAt = p.pen ? p.pen.age - age : 0;
  let late = c.spend + (opt.monthly || 0) + (c.home === "With family" ? c.moveOut || 0 : 0);
  for (const e of ends) {
    late -= e.amt;
    cut(e.yrs - y);
  }
  late = Math.max(0, late);
  if (p.ss > 0) cut(ssAt);
  if (p.pen) cut(penAt);
  if (cuts.length > 1) cuts.sort((a, b) => a - b);
  const out = [];
  for (let i = 0; i < cuts.length; i++) {
    const n0 = cuts[i];
    let spend = late,
      pays = p.now + (opt.passive || 0);
    for (const e of ends) if (n0 < e.yrs - y) spend += e.amt;
    if (p.ss > 0 && n0 >= ssAt) pays += p.ss;
    if (p.pen && n0 >= penAt) pays += p.pen.amt;
    out.push({ n0, n1: i + 1 < cuts.length ? cuts[i + 1] : Infinity, spend, pays, gap: Math.max(0, spend - pays) });
  }
  return out;
}
/* How much invested makes work optional at a given age: the gap of each year (fiYears), brought back to that age at the
   rate of the plan (SWR), and the last gap paid for good. With one payment that starts later, or none, this is spending
   less that payment, times 25, plus the years to fill before it starts. More income, or an earlier start, can only lower
   it. Until Dec 27 2026 the years before Social Security and before a pension were each filled on their own, so a larger
   pension could raise the number (docs/krug-game-all-1/SITTING-4.md, blocker 1). */
function fiNeed(c, age, opt) {
  let need = 0,
    from = 0;
  for (const s of fiYears(c, age, opt)) {
    /* what a dollar a year is worth, from `age` to the end of these years, less what it was worth to their start */
    const to = (s.n1 === Infinity ? 1 : 1 - Math.pow(1 + SWR, -s.n1)) / SWR;
    need += s.gap * 12 * (to - from);
    from = to;
  }
  return need;
}
/* The number at a month of the plan run, when work is optional then: the debts at 8% or more are paid by that month. */
function fiNeedRun(c, mo, opt) {
  return fiNeed(c, c.age + mo / 12, mo > 0 ? Object.assign({}, opt, { ends: payEndsRun(c) }) : opt);
}
/* ---------- THE DEBTS: what each one charges, what is paid on it, and when it is gone ----------
   These functions were in features/debts.js until Dec 27 2026. They are here because the plan run below pays the same
   debts, and a page that loads the core alone (session.html, the era pages) has to give the same dates. */
function dbRate(x) {
  /* the one rate of a debt: debtRate() in core/engine.js. Here it gets its level.
     x.ratecf: only a live session sets it (account/liveland.js). 0: a rate that was heard, a Guess. 2: confirmed out loud, Close. */
  const r = debtRate(x);
  if (r.typed) return { v: r.r, cf: x.ratecf != null ? +x.ratecf : 3 };
  if (r.real) return { v: r.r, cf: x.apr === "No interest" ? 3 : 2 };
  return { v: r.r, cf: 0 };
}
function dbEst(x) {
  const r = dbRate(x).v / 100 / 12,
    b = x.amt || 0;
  if (b <= 0) return 0;
  if (/card/i.test(x.k)) return Math.round(Math.min(b, Math.max(25, b * 0.01 + b * r)));
  const n = /student/i.test(x.k)
    ? 120
    : /car/i.test(x.k)
      ? 60
      : /famil|friend/i.test(x.k)
        ? 24
        : /later/i.test(x.k)
          ? 4
          : 36;
  return Math.max(1, Math.round(r > 0 ? (b * r) / (1 - Math.pow(1 + r, -n)) : b / n));
}
function dbPay(x) {
  return x.pay != null ? { v: +x.pay, cf: x.paycf || 2 } : { v: dbEst(x), cf: 0 };
}
function dbLive(c) {
  return (c.debts || []).map((x, i) => ({ x, i })).filter(o => o.x.amt > 0);
}
/* ONE PAYMENT GIVEN FOR ALL DEBTS TOGETHER ("Card and loan payments" in setup, "All your debt payments" in Key numbers).
   It goes to the debts that have no payment of their own yet. One such debt: the whole amount, as sure as the answer.
   More than one: shared the way the smallest payments are (dbEst), and each share is SLAM's own guess (x.payfrom "all",
   paycf 1), so the plan pays the player's total and still asks for each one. car: the answer includes the car loan. */
function dbSpread(c, total, cf, car) {
  if (!(total > 0)) return;
  const L = dbLive(c)
      .map(o => o.x)
      .filter(x => car || !/^car/i.test(x.k || "")),
    own = x => x.pay != null && x.payfrom !== "all",
    open = L.filter(x => !own(x)),
    rest = total - L.filter(own).reduce((a, x) => a + +x.pay, 0),
    all = open.reduce((a, x) => a + dbEst(x), 0);
  if (!(rest > 0) || !open.length) return;
  open.forEach(x => {
    x.pay = Math.round((rest * dbEst(x) * 100) / all) / 100;
    x.payfrom = "all";
    x.paycf = open.length === 1 ? cf || 2 : 1;
  });
}
/* THE PAYMENT OF A DEBT THAT IS GONE (Dec 27 2026). What a player pays on debts is a part of what they spend, so the day
   a debt is paid off its payment is still inside the spending they gave: from then on it is money left. While a debt is
   open the row keeps x.last: p the payment and cf how sure it is, k the line of spending that holds it ("" is the total),
   f what that line was, s whether the balance is the player's own.
   dbKeep(c): writes it down for each open debt. dbHold(c, x): the line that holds the payment, and its amount now.
   dbWatch(c): on each save of a player's own game. When that line was changed after the debt was gone, the payment can be
   inside it or not, and the game cannot know: x.last.ask, one question with two taps (features/debts.js).
   dbDrop(c, i): a debt taken off the list. Its payment stays in c.x.gone with the same question.
   dbGone(c): [{ x, id, name, p, cf, line, f, ask }] for each debt that is gone, without the ones the player said no to. */
function dbHold(c, x) {
  const k = /^car/i.test(x.k || "") ? "Getting around" : "Fun and everything else",
    r = (c.spends || []).find(z => z.k === k);
  return r ? { k, f: +r.amt || 0 } : { k: "", f: +c.spend || 0 };
}
function dbKeep(c) {
  if (!c.led) return;
  (c.debts || []).forEach(x => {
    if (!(x.amt > 0)) return;
    const p = dbPay(x),
      h = dbHold(c, x);
    x.last = { p: p.v, cf: p.cf, k: h.k, f: h.f, s: !!x.s };
  });
}
function dbWatch(c) {
  if (!c || !c.led) return;
  dbKeep(c);
  dbGone(c).forEach(o => {
    if (o.x.last && !o.ask && Math.abs(dbHold(c, o.x).f - o.x.last.f) > 0.5) o.x.last.ask = true;
  });
}
function dbDrop(c, i) {
  const x = c.debts[i];
  c.debts.splice(i, 1);
  if (!x || !x.last || x.last.no || !(x.last.p > 0)) return;
  c.x = c.x || {};
  if (x.amt > 0) x.last.ask = true;
  (c.x.gone = c.x.gone || []).push({ k: x.k, nick: x.nick, card: x.card, amt: 0, was: x.was, last: x.last });
}
function dbGone(c) {
  if (!c.led) return [];
  const one = (x, id) => {
    /* a debt that was paid off before the game wrote the payment down: only a payment the player gave is asked about */
    const l = x.last || (x.was > 0 && x.pay > 0 ? { p: +x.pay, cf: x.paycf || 2, ask: true } : null);
    if (x.amt > 0 || !l || l.no || !(l.p > 0)) return null;
    const h = dbHold(c, x);
    return {
      x,
      id,
      name: typeof debtName === "function" ? debtName(x, c) : x.k,
      p: l.p,
      cf: l.cf || 0,
      line: h.k,
      f: h.f,
      ask: !!l.ask || (l.s === false && !l.yes),
    };
  };
  return (c.debts || [])
    .map((x, i) => one(x, "d" + i))
    .concat(((c.x && c.x.gone) || []).map((x, i) => one(x, "g" + i)))
    .filter(Boolean);
}
/* The debts still owed, each with its rate and its payment, in an order of the debt plan (avalanche: the highest rate
   first; snowball: the smallest first; hassle: the most annoying first). high: it charges 8% or more. */
function dbRows(c, order) {
  const list = dbLive(c).map(o => {
    const x = o.x;
    return {
      i: o.i,
      k: x.k,
      name: typeof debtName === "function" ? debtName(x, c) : x.k /* mycards.js: each card by its name */,
      end: typeof cardEndOf === "function" ? cardEndOf(x) : 999999 /* mycards.js: when a 0% ends */,
      bal: x.amt,
      apr: dbRate(x).v / 100,
      pay: dbPay(x).v,
      hassle: x.hassle,
      high: !!x.high,
      left: x.amt,
      interest: 0,
      off: null,
    };
  });
  const hp = d => (d.hassle != null && d.bal > 0 ? d.hassle / d.bal : -1),
    ORD = {
      avalanche: (a, b) => b.apr - a.apr || a.end - b.end || a.bal - b.bal,
      snowball: (a, b) => a.bal - b.bal || b.apr - a.apr,
      hassle: (a, b) => hp(b) - hp(a) || b.apr - a.apr,
    };
  return list.sort(ORD[order] || ORD.avalanche);
}
/* ONE MONTH OF DEBTS, the same step for the debt plan and for the plan run. Each debt gets its interest and its own
   payment. The payments of the debts that are gone, with `extra` on top, go to the first debt in the order.
   costly true (the plan run): only while a debt at 8% or more is open; after that they are money left.
   Returns what no debt took. */
function dbStep(rows, extra, costly) {
  let pool = extra || 0;
  for (const d of rows) if (d.left <= 0.005) pool += d.pay;
  for (const d of rows) {
    if (d.left <= 0.005) continue;
    const i = (d.left * d.apr) / 12;
    d.interest += i;
    d.left += i;
    const p = Math.min(d.left, d.pay);
    d.left -= p;
    pool += d.pay - p;
  }
  for (const d of rows) {
    if (d.left <= 0.005 || pool <= 0) continue;
    if (costly && !rows.some(x => x.high && x.left > 0.005)) break;
    const p = Math.min(d.left, pool);
    d.left -= p;
    pool -= p;
  }
  return pool;
}
function dbPlan(c, order, extra) {
  const list = dbRows(c, order);
  let month = 0;
  const owed = () => list.reduce((t, d) => t + d.left, 0),
    series = [owed()];
  while (list.some(d => d.left > 0.005) && month < 1200) {
    month++;
    dbStep(list, extra);
    for (const d of list) if (d.left <= 0.005 && d.off === null) d.off = month;
    series.push(Math.max(0, owed()));
  }
  const done = list.every(d => d.left <= 0.005);
  return {
    order,
    extra: extra || 0,
    months: done ? month : null,
    interest: list.reduce((t, d) => t + d.interest, 0),
    debts: list,
    first: list[0] || null,
    paying: list.reduce((t, d) => t + d.pay, 0) + (extra || 0),
    series /* the total still owed at the start and after each month (for the balance chart) */,
  };
}
/* THE ONE DEBT-FREE DATE. Each screen that names it reads this run: every debt at the payment it has today, the order
   and the extra a month that the player kept in the debt plan (c.x.dplan; none kept: the highest rate first, no extra).
   more: a what-if on top. Before Dec 27 2026 Home left the kept extra out, and Check the math twice sent every dollar
   left over to the debt, so one plan had three dates (docs/krug-game-all-1/SITTING-4.md, major 2). */
function dbMine(c, more) {
  const P = (c.x && c.x.dplan) || {};
  return dbPlan(c, P.order || "avalanche", (P.extra || 0) + (more || 0));
}
/* THE DEBTS INSIDE THE PLAN RUN. The rule of the game (rcgBills in features/recalc.js, and the line DEBT_IN_SPEND under
   each spending question): what a player pays on debts now is a part of what they spend. So the run gives each debt its
   payment from the first month on, the same payments and the same order as the debt plan; and when a debt is gone, its
   payment is money left.
   A player who gave only a total has no list. One debt stands for it: the game's guess of a rate, and the smallest card
   payment (the interest plus 1%, at least $25), never more than the part of spending that can hold it, which is
   "Fun and everything else" in the game's own split of a total. */
function runDebts(c) {
  if (c.led)
    return dbRows(c, (c.x && c.x.dplan && c.x.dplan.order) || "avalanche").concat(
      /* a debt that is gone: its payment is money left from the first month on */
      dbGone(c)
        .filter(o => !o.ask)
        .map(o => ({
          i: null,
          name: o.name,
          end: 999999,
          bal: 0,
          apr: 0,
          pay: o.p,
          high: false,
          left: 0,
          interest: 0,
          off: 0,
        }))
    );
  const x = { k: "Credit card", amt: hiDebt(c), high: true },
    sp = c.home === "With family" ? SPLIT_FAM : SPLIT;
  x.pay = Math.min(dbEst(x), Math.max(0, c.spend || 0) * sp[sp.length - 1]);
  return dbRows({ debts: [x] }, "avalanche");
}
/* What the retirement number does with the payments, in words. "" with no payment on a debt. */
function debtNumberWords(c) {
  const L = debtEnds(c).filter(e => e.yrs > 0),
    sum = l => l.reduce((a, e) => a + e.amt, 0),
    ends = L.filter(e => e.yrs < Infinity),
    stay = L.filter(e => e.yrs === Infinity);
  return []
    .concat(
      ends.length
        ? [
            "Your retirement number counts the " +
              m$(sum(ends)) +
              " a month you pay on debts only until each debt is gone.",
          ]
        : []
    )
    .concat(
      stay.length
        ? ["It counts " + m$(sum(stay)) + " a month for good, because today's payment does not end that debt."]
        : []
    )
    .join(" ");
}
/* That rule in words, for Show the math of a date that comes from the plan run. "" when nothing is owed. */
function runDebtWords(c) {
  const L = runDebts(c),
    gone = L.filter(x => x.off === 0).reduce((a, x) => a + x.pay, 0);
  if (!L.length) return "";
  if (L.every(x => x.off === 0))
    return (
      "The " +
      m$(gone) +
      " a month you paid on debts that are gone is still inside what you spend, so your plan counts it as money left each month."
    );
  return (
    "What you pay on debts now is part of what you spend. So each debt gets its payment every month, and when it is gone, its payment is money left." +
    (gone > 0 ? " That is so now for the " + m$(gone) + " a month of the debts that are gone." : "") +
    (c.led
      ? ""
      : " You gave one total for what you owe, so the game counts the smallest card payment on it, " +
        m$(L[0].pay) +
        " a month: the interest plus 1%, at least $25, and never more than your fun and everything else. That is SLAM's own guess.") +
    " " +
    debtNumberWords(c)
  );
}
function hiRate(c) {
  if (!c.led) return debtRateGuess({ high: true }); /* the one guess for heavy debt (debtRate) */
  const hs = c.debts.filter(x => x.high && x.amt > 0),
    t = hs.reduce((a, x) => a + x.amt, 0);
  if (!t) return debtRateGuess({ high: true });
  return Math.max(8, Math.min(400, hs.reduce((a, x) => a + x.amt * debtRate(x).r, 0) / t));
}
/* THE PLAN RUN, one month at a time for up to 50 years. What a player pays on debts now is a part of what they spend
   (runDebts), so each debt gets its payment every month, and the money left goes: a share to the goals placed on the
   path, the first $1,000, the debts at 8% or more, the full emergency fund, then investing. When a debt is gone, its
   payment is money left too: to the next debt while one at 8% or more is open, then to the steps after it.
   Until Dec 27 2026 the run left those payments out: the debt grew by its interest and got only the money left, so
   the run paid a card later than the player's own debt plan did.
   opt: monthly (more spending), once (a one-time cost), share, fund, all, keep, passive, flows, r.
   Returns { M (the money left a month today), eraAt, goalAt, share, runway, coastAt, debtAt (the month no debt at 8%
   or more is left, with no gate in front; 0 when there is none now, null when it does not end) }. */
function goalSim(c, opt) {
  opt = opt || {};
  const d = derive(c),
    X = c.x || {},
    ends = endsOf(c),
    keep = opt.keep == null ? 1 : opt.keep,
    spend0 = c.spend + (opt.monthly || 0),
    M = (c.take - spend0) * keep,
    share = opt.share != null ? opt.share : c.goalShare == null ? 0.5 : c.goalShare;
  /* the debts, and in front of them `gap`: what is borrowed when more goes out than comes in and no cash is left. It is
     at the rate of the costly debt, and has no payment of its own. */
  const gap = { left: 0, apr: hiRate(c) / 100, pay: 0, interest: 0, high: true },
    owed = [gap].concat(runDebts(c)),
    costly = () => owed.reduce((a, x) => a + (x.high ? x.left : 0), 0);
  let cash = d.cash,
    inv = c.inv,
    hi = costly(),
    debtAt = hi <= 0.5 ? 0 : null,
    owe = opt.once || 0,
    era = d.era,
    runway = null;
  const fund = opt.fund || {},
    lim = X.limit > 0 ? X.limit * 0.9 : Infinity,
    /* opt.r: another yearly growth for this run (features/range.js: the lower and the higher line). Left out: R. */
    r = opt.r == null ? R : opt.r,
    rm = opt.r == null ? RM : Math.pow(1 + r, 1 / 12) - 1;
  const gs = (c.goals || [])
    .filter(g => !g.done && (g.era != null || opt.all))
    .map((g, i) => ({
      id: g.id,
      era: g.era == null ? d.era : g.era,
      need: Math.max(0, g.cost - (g.fund || 0) - (fund[g.id] || 0)),
      i,
    }))
    .sort((a, b) => a.era - b.era || a.i - b.i);
  const eraAt = {},
    goalAt = {},
    target = Math.min(d.target * spend0, lim),
    first = Math.min(1000, lim),
    toRet = d.toRet,
    /* the payments that end, worked out once: many months ask for the need. While a debt at 8% or more is open they end
       at today's payments; when it is paid, it does not count toward the number any more */
    asIs = Object.assign({ ends: payEnds(c) }, opt),
    paid = Object.assign({ ends: payEndsRun(c) }, opt),
    stopAt = Math.max(c.age, c.ret),
    needOpen = fiNeed(c, stopAt, asIs),
    needPaid = fiNeed(c, stopAt, paid),
    retd = c.work === "Retired";
  gs.forEach(g => {
    if (g.need <= 0) goalAt[g.id] = 0;
  });
  const chain = m => {
    /* the gates in order, each asked only when the one before it is open: the need of an age is the slow question, and
       most months stop at the cash or the debt */
    if (!(cash >= first)) return 0;
    if (!(hi <= 0.5)) return 2;
    if (!(cash >= target - 0.5)) return 3;
    const left = Math.max(0, toRet - m / 12),
      /* past the age the player picked to stop, the need is the one of the age they are by then: the years since that
         age do not have to be paid for any more */
      now = left > 0 ? null : fiNeed(c, c.age + m / 12, paid),
      ret = now == null ? needPaid : Math.min(needPaid, now);
    if (!(grow(inv, Math.round(left), ROTH, r) >= ret)) return 5;
    if (!(inv >= ret / Math.pow(1 + r, left))) return 6;
    return inv >= (now == null ? fiNeed(c, c.age + m / 12, paid) : now) ? 8 : 7;
  };
  /* THE ONE COAST DATE: the first month the money invested reaches the Coast number of that month. No gate stands in
     front of it. After the age the player picked to stop there is no Coast date. */
  let coastAt = null;
  const coasts = m => {
    const left = toRet - m / 12;
    if (coastAt == null && left > 0 && inv > 0 && inv >= (hi > 0.5 ? needOpen : needPaid) / Math.pow(1 + r, left))
      coastAt = m;
  };
  coasts(0);
  const e0 = chain(0);
  for (let k = era + 1; k <= e0; k++) eraAt[k] = 0;
  era = Math.max(era, e0);
  /* opt.flows: a move of core/career.js, [{ at, monthly }]: from month at (0 is this month) on, more (+) or less (-)
     money is left each month. It does not change spending, so the freedom number stays. */
  const flows = opt.flows || [],
    flowAt = k => flows.reduce((a, f) => a + (f.at <= k ? f.monthly : 0), 0),
    /* the last month in which a payment ends or a flow starts: the run does not stop before it */
    lastEnd = Math.max(0, ...ends.map(e => e.yrs * 12), ...flows.map(f => f.at + 1));
  for (let m = 1; m <= 600; m++) {
    const was = owed.map(x => x.left),
      /* what the payments of the debts that are gone leave: never more than what is spent, for it comes out of that */
      freed = Math.min(dbStep(owed, 0, true), Math.max(0, spend0)),
      /* a debt went down this month: one day its payment comes free, so the run goes on */
      moving = () => owed.some((x, i) => was[i] > 0.005 && x.left < was[i]);
    let s = M + (ends.reduce((a, e) => a + (m > e.yrs * 12 ? e.amt : 0), 0) + freed) * keep + flowAt(m - 1);
    hi = costly();
    if (s < 0) {
      if (retd) {
        inv += s;
        if (inv < 0) {
          cash += inv;
          inv = 0;
        }
      } else cash += s;
      if (cash < 0) {
        gap.left -= cash;
        hi -= cash;
        cash = 0;
      }
      if (runway === null && cash <= 0) runway = m;
      if (debtAt === null && hi <= 0.5) debtAt = m;
      inv *= 1 + rm;
      /* nothing gets better any more: no payment ends, no debt goes down */
      if (m > lastEnd && (runway !== null || m > 240) && !moving()) break;
      continue;
    }
    const had = s;
    if (owe > 0) {
      const u = Math.min(owe, s);
      owe -= u;
      s -= u;
    }
    const act = gs.filter(g => g.need > 0 && g.era <= era);
    let pot = act.length ? s * share : 0,
      rest = s - pot,
      used = 0;
    const potT = pot;
    act.forEach(g => {
      if (pot <= 0) return;
      const u = Math.min(g.need, pot);
      if (u >= g.need - 1e-9) goalAt[g.id] = m - 1 + (used + u) / potT;
      g.need -= u;
      pot -= u;
      used += u;
    });
    rest += pot;
    let u = Math.min(Math.max(0, first - cash), rest);
    cash += u;
    rest -= u;
    for (const x of owed) {
      if (!x.high) continue;
      u = Math.min(x.left, rest);
      x.left -= u;
      rest -= u;
    }
    hi = costly();
    if (debtAt === null && hi <= 0.5) debtAt = m;
    u = Math.min(Math.max(0, target - cash), rest);
    cash += u;
    rest -= u;
    inv = inv * (1 + rm) + rest;
    coasts(m);
    const e = chain(m);
    if (e > era) {
      for (let k = era + 1; k <= e; k++) eraAt[k] = m;
      era = e;
    }
    if (era >= 8 && gs.every(g => g.need <= 0)) break;
    /* no money is left before a once cost (opt.once) is paid, nothing is invested, and nothing moves any more */
    if (had === 0 && inv <= 0 && m > lastEnd && !moving()) break;
  }
  return { M, eraAt, goalAt, share, runway, coastAt, debtAt };
}
/* THE DATE EACH ERA SHOWS. One plan has one debt-free date and one Coast date, thus the two eras with those names read
   them (docs/krug-game-all-1/SITTING-4.md, Re-test, major 1):
   era 3: the month the last debt at 8% or more is paid in the player's own debt plan (dbMine), at today's
          payments and with the extra a month of that plan. The run above puts all the money left toward it, so the run
          can end sooner: that is a what-if, not the date.
   era 7: coastAt. When the Coast number is reached already but the cushion is not full, `reached` is true and the
          month is the one the era opens.
   Each other era: the run. Thus an era after it can have a date before it. soon says why: the month of era 3 in the run,
   with all the money left going there, when that is sooner than the date of the debt plan (else null). Each screen that
   lists the eras shows it with the date.
   Returns { at: [months or null, by era], reached, soon, more: months to the end of every debt when that is later than
   era 3, else null }. */
function debtDates(c) {
  if (!c.led || !(hiDebt(c) > 0) || typeof dbMine !== "function") return null;
  const P = dbMine(c),
    off = P.debts.filter(x => (c.debts[x.i] || {}).high).map(x => x.off);
  return { high: !off.length || off.some(x => x == null) ? null : Math.max(...off), all: P.months };
}
function eraDates(c, d, sim) {
  const at = ERAS.map((e, i) => (i <= d.era ? 0 : sim.eraAt[i] == null ? null : sim.eraAt[i])),
    out = { at, reached: false, more: null, soon: null };
  const D = d.era < 3 ? debtDates(c) : null;
  if (D) {
    if (at[3] != null && (D.high == null || at[3] < D.high)) out.soon = at[3];
    at[3] = D.high;
    if (D.all != null && D.high != null && D.all > D.high) out.more = D.all;
  }
  if (d.era < 7 && sim.coastAt === 0) out.reached = true;
  else if (d.era < 7 && at[7] != null && sim.coastAt != null) at[7] = sim.coastAt;
  return out;
}
/* THE ONE DATE WORK IS OPTIONAL. Each screen that names this age, date or number of years reads it here (or from
   freeAt(), which is this function's mo). It is the plan run month by month: the emergency fund, the high-interest
   debt and the goals come first, then the money is invested. The simple count d.yrs of derive() leaves those out, so
   it lands sooner: no screen shows it as the date (docs/krug-app-all-1/SITTING-3.md, major 5).
   { mo: months from today (0: now; null: not on the calendar), yrs, age (exact), at: the age as every screen writes
   it (rounded to the nearest year), need: the money that covers life at that age }. opt: as for goalSim. */
function workOptional(c, opt) {
  const mo = derive(c).era >= 8 ? 0 : goalSim(c, opt).eraAt[8];
  if (mo == null) return { mo: null, yrs: null, age: null, at: null, need: null };
  const age = c.age + mo / 12;
  return { mo, yrs: mo / 12, age, at: Math.round(age), need: fiNeedRun(c, mo, opt) };
}
/* The time until work is optional, in words: "Now", "34.4 years", "7 months", or "Not on the calendar yet". */
function workOptionalIn(mo) {
  return mo == null ? "Not on the calendar yet" : mo <= 0 ? "Now" : durS(mo);
}
/* when nothing is left over */
function survival(c, d) {
  const M = c.take - c.spend;
  if (M >= 0 || c.work === "Retired") return null;
  const short = -M,
    X = c.x || {},
    rows = (c.spends || []).slice().sort((a, b) => b.amt - a.amt),
    tl = timeLedger(c, d);
  return {
    short,
    runway: d.cash / short,
    big: rows[0] || null,
    fixed: X.fixed || 0,
    hoursWk: tl.wage > 0 ? short / tl.wage / 4.33 : null,
  };
}
/* The high-interest debt: what is owed, the interest of a month (int), and mo, the months until it is gone. With the
   debts on the profile, mo is read off the one debt plan (dbMine), so it is the date of every
   other screen; null: at today's payments it does not end. five: how much more a month clears it in five years.
   With only a total (no list of debts): the one debt of runDebts, with what is left over each month on top. */
function debtOutlook(c, d) {
  const bal = hiDebt(c);
  if (bal <= 0) return null;
  const r = hiRate(c) / 1200,
    M = c.take - c.spend,
    int = Math.round(bal * r),
    five = Math.round((bal * r) / (1 - Math.pow(1 + r, -60)) - (bal * r + bal * 0.01));
  if (M < 0) return { bal, rate: r * 1200, grow: true, perMo: Math.round(-M), int, five: Math.max(0, five) };
  const hot = i => !!(c.debts || [])[i] && !!c.debts[i].high,
    plan = c.led && typeof dbMine === "function" ? dbMine(c) : null,
    list = plan ? plan.debts.filter(x => hot(x.i)) : [];
  if (list.length) {
    const mo = list.some(x => x.off == null) ? null : Math.max(...list.map(x => x.off)),
      paid = list.reduce((a, x) => a + x.pay, 0) + plan.extra,
      in5 = Math.round((bal * r) / (1 - Math.pow(1 + r, -60)) - paid);
    return { bal, rate: r * 1200, mo, int, slow: mo == null || mo > 84, extra: plan.extra, five: Math.max(0, in5) };
  }
  const one = runDebts(c);
  let m = 0;
  while (one.some(x => x.left > 0.005) && m < 720) {
    dbStep(one, M);
    m++;
  }
  const mo = one.some(x => x.left > 0.005) ? null : m;
  return { bal, rate: r * 1200, mo, int, slow: mo == null || mo > 84, extra: M, five: Math.max(0, five - M) };
}
function monthsUntil(iso, today) {
  const a = parseISO(today || todayISO()),
    b = parseISO(iso);
  return Math.max(
    0,
    (b.getFullYear() - a.getFullYear()) * 12 + b.getMonth() - a.getMonth() + (b.getDate() - a.getDate()) / 30
  );
}
function goalNeed(c, g, sim, today) {
  if (!g.byDate) return null;
  const by = monthsUntil(g.byDate, today),
    left = Math.max(0, g.cost - (g.fund || 0)),
    need = by > 0 ? left / by : left,
    M = Math.max(0, sim.M),
    at = sim.goalAt[g.id];
  return {
    by,
    need,
    have: M * sim.share,
    ok: at != null && at <= by + 0.05,
    late: at == null ? null : at - by,
    shareNeed: M > 0 ? need / M : null,
  };
}
