/* ============================================================================
   SLAM the Game: features/profit.js
   PURPOSE     The profit engine of a one-person business, the tab "Profit" of "Working for yourself". Seven small
               questions, one at a time: the word for one thing you sell, how many ask in a month, how many of
               them say yes, how many you can really do, the price, what one costs you, and what the business
               costs with no work at all. The result: the month's profit, what holds it back, what a little more
               of each lever adds, how many could say no at a higher price, and how many it takes to cover the
               month.
   INPUT       The answers c.x.gig (gxAns, gxGig in gig.js; the price, the cost of one and the room are the same
               answers as on the tabs "What one pays" and "My floor"), the set-aside share (gxPct), the spending
               that other income does not cover (gxFloor). The open sheet (W.kind "gig", W.tab "profit").
   OUTPUT      bzQs (the questions), bzCalc (the inputs and the results of the engine), bzBody (the tab, called by
               gxSheetBase in gig.js), bzBook (the rows of the plan's spreadsheet). Action (ACT): profit. Menu:
               "Profit of your business".
   DEPENDS ON  core/profitcore.js (profitOf, profitMore, profitSlack, profitUnitsFor), core/gigcore.js
               (gigProfitFlat), features/gig.js, features/oneq.js, features/kit.js, screens/dash.js, screens/ui.js.
   RULES       The math is core/profitcore.js only (a copy of js/math/profit.js). A number nobody gave is "Not
               known yet": the engine never gets a starting guess in its place. The tab does not change the plan:
               what the business pays the player belongs in Money in.
   ========================================================================= */
const BZ_BY = 0.1; /* "10% more" of a lever. */
/* People and units: a whole number as it is, else one decimal. */
function bzN(n) {
  const r = Math.round(n * 10) / 10;
  return r === Math.round(r) ? String(Math.round(r)) : r.toFixed(1);
}
/* Dollars, with a minus when more goes out than comes in. */
function bzM(v) {
  const r = Math.round(v);
  return r < 0 ? signed(r) : money(r);
}
/* A share of ten people, in words. */
function bzTen(v) {
  return bzN(v * 10) + " of 10";
}
/* The seven questions, one at a time (oneq.js). */
function bzQs(c) {
  const g = gxGig(c),
    n = esc(g.n),
    many = esc(gxPlural(g.n, 2)),
    q = (k, o) =>
      Object.assign({ k, now: gxAns(c, k), put: (v, cf) => gxKeep(c, k, v, cf), drop: () => gxKeep(c, k, null) }, o);
  return [
    q("n", {
      n: "Your word for it",
      q: "What do you call one thing you sell?",
      why: "So each question here uses your own word.",
      find: "Think of the last time someone paid you. What did they buy?",
      opts: GX_NAMES.map(x => [x, x]),
      sure: 3,
      show: v => esc(v),
    }),
    q("asks", {
      n: "How many ask",
      q: `In one month, how many times does someone ask you for a ${n}?`,
      what: "New people, and people you already work with. Count each time.",
      why: "If few people ask, more room or longer hours add nothing.",
      find: "Look through last month's texts, calls, email and bookings.",
      opts: [
        [0, "Nobody yet"],
        [2, "1 to 3"],
        [5, "4 to 7"],
        [10, "8 to 15"],
        [20, "16 to 25"],
        [35, "26 to 45"],
      ],
      typed: "number",
      show: v => bzN(v) + " a month",
    }),
    q("yes", {
      n: "How many say yes",
      q: "Out of 10 who ask, how many say yes and pay?",
      why: "Two people can get the same number of calls and earn very different amounts.",
      find: "Take the last 10 who asked. Count the ones who paid.",
      opts: [
        [0.1, "1"],
        [0.2, "2"],
        [0.3, "3"],
        [0.5, "5"],
        [0.7, "7"],
        [0.9, "9"],
        [1, "All 10"],
      ],
      show: bzTen,
    }),
    q("per", {
      n: "Your room in a month",
      q: `How many ${many} can you really do in one month?`,
      what: "All of it: the ones you do now, and the open times you would still say yes to.",
      why: "This is your room. When it is full, more people asking adds nothing.",
      find: "Open last month's calendar. Count the ones you did and the open times.",
      opts: [4, 8, 12, 16, 20, 30].map(v => [v, String(v)]),
      typed: "number",
      show: v => bzN(v) + " a month",
    }),
    q("charge", {
      n: "Your price",
      q: `What do you charge for one ${n}?`,
      why: "Price is one of the three levers of profit. The other two are how many people buy, and your room.",
      find: "Your last invoice, or the last payment you got for one.",
      opts: [50, 100, 150, 200, 300, 500].map(v => [v, money(v)]),
      typed: "money",
      show: v => money(v),
    }),
    q("cost", {
      n: "What one costs you",
      q: `What does one ${n} cost you?`,
      what: "Supplies, a room, travel, the cut an app takes. Not your time.",
      why: `Your price less this is what one ${n} brings in.`,
      find: "Think of the last one. What did you buy, drive or pay for it?",
      opts: [0, 10, 20, 50, 100].map(v => [v, v ? money(v) : "Nothing"]),
      typed: "money",
      show: v => (v ? money(v) : "Nothing"),
    }),
    q("fixed", {
      n: "What the business costs each month",
      q: "What does the business cost you in a month with no work at all?",
      what: "A website, insurance, software, a phone line, rent for a space.",
      why: "These come out of your account in a slow month too.",
      find: "Look for the charges that repeat on the card you use for work.",
      opts: [0, 50, 100, 250, 500, 1000].map(v => [v, v ? money(v) : "Nothing"]),
      typed: "money",
      show: v => (v ? money(v) : "Nothing"),
    }),
  ];
}
oqAdd("biz", bzQs);
/* The engine on the answers. A number nobody gave goes in as null. */
function bzCalc(c) {
  const v = k => (gxAns(c, k) || { v: null }).v,
    g = gxGig(c),
    pct = gxPct(c),
    paid = v("paid"),
    unpaid = v("unpaid"),
    x = {
      asks: v("asks"),
      yes: v("yes"),
      room: v("per"),
      price: v("charge"),
      cost: v("cost"),
      fixed: v("fixed"),
      hours: paid != null && unpaid != null ? paid + unpaid : null,
      off: v("off"),
      share: pct / 100,
    },
    F = gxFloor(c, g, pct),
    month = gigProfitFlat(F.need, pct / 100);
  return {
    x,
    g,
    pct,
    pctKnown: gxGet(c).pct != null,
    need: F.need,
    month,
    P: profitOf(x),
    M: profitMore(x, BZ_BY),
    S: profitSlack(x, BZ_BY),
    U: F.need > 0 ? profitUnitsFor(Object.assign({ month }, x)) : null,
    st: kitState(["asks", "yes", "per", "charge", "cost", "fixed"].map(k => gxAns(c, k)).filter(Boolean)),
  };
}
/* The big number at the top: the profit, or the most that the answers so far can say. */
function bzTop(R) {
  const P = R.P,
    tile = (label, v, sub, st) => kitTile(label, bzM(v), sub, st == null ? R.st : st);
  if (P.ready)
    return (
      tile("Your profit in a month", P.profit, "What people pay you, less what the business costs. Before tax.") +
      dkStatRow([
        dkTile("After tax money", bzM(P.keep), {
          sub: R.pct + "% set aside" + (R.pctKnown ? "" : ", SLAM's own guess"),
          guess: !R.pctKnown || R.st === "Guess",
        }),
        dkTile("With every spot taken", bzM(P.full), {
          sub: bzN(P.room) + " a month, before tax",
          guess: R.st === "Guess",
        }),
        P.year != null
          ? dkTile("In a year like this", bzM(P.year), {
              sub: "your weeks off are in it",
              guess: R.st === "Guess",
            })
          : "",
      ])
    );
  if (P.before != null)
    return tile("Before your monthly costs", P.before, "What the business costs each month is not known yet.");
  if (P.full != null)
    return tile("With every spot taken", P.full, "How many people buy in a month is not known yet. Before tax.");
  return `<div class="tile small">Your profit is not known yet. Answer the questions you skipped, and it shows here.</div>`;
}
/* What holds the profit back, in one or two sentences. */
function bzHolds(R) {
  const P = R.P,
    n = k => bzN(k) + " " + esc(gxPlural(R.g.n, k === 1 ? 1 : 2));
  if (P.each != null && P.each <= 0)
    return `The price. One ${esc(R.g.n)} costs you ${money(R.x.cost)} and pays ${money(R.x.price)}, so each one more takes money from you.`;
  if (P.holds == null) return "";
  if (P.holds === "asks")
    return `How many people ask. ${n(P.want)} a month are wanted and you have room for ${bzN(P.room)}, so ${bzN(P.open)} spots are open.`;
  if (P.holds === "room")
    return `Your room. ${n(P.want)} a month are wanted and you have room for ${bzN(P.room)}, so ${bzN(P.away)} cannot get in.`;
  return `Nothing by itself: as many are wanted as you have room for (${bzN(P.room)}).`;
}
const BZ_LEVER = {
  asks: ["10% more people who want in", "You have no room for them now."],
  room: ["10% more room in your month", "You have open spots now."],
  price: ["A 10% higher price", "Nobody buys yet."],
  costs: ["10% lower costs", "There are no costs to lower."],
};
/* What 10% more of each lever adds to the month, as bars. */
function bzLevers(R) {
  if (!R.M.ready || R.P.each <= 0) return "";
  const top = Math.max(1, ...R.M.rows.map(r => r.add)),
    row = r =>
      `<div><div class="row between small" style="gap:8px"><span>${BZ_LEVER[r.k][0]}</span><b style="text-align:right">${r.add >= 0.5 ? "+" + money(Math.round(r.add)) + " a month" : "Nothing yet"}</b></div>${r.add >= 0.5 ? bar((r.add / top) * 100) : `<div class="tiny muted">${BZ_LEVER[r.k][1]}</div>`}</div>`;
  return dkCard(
    "What a little more would add",
    `<div class="stack" style="gap:10px">${R.M.rows.map(row).join("")}</div>` +
      (R.S && R.S.leave >= 0
        ? `<div class="small">At ${money(Math.round(R.S.at))} instead of ${money(R.x.price)}, about ${Math.floor(R.S.share * 100 + 1e-9)} of every 100 people who say yes now could say no, and your profit would be the same.</div>`
        : ""),
    { cap: "One at a time, with the rest as it is" }
  );
}
/* How many it takes to cover the part of the month that other income does not. */
function bzCover(R) {
  if (R.need <= 0) return `<div class="tile small">Your other income already covers what you spend in a month.</div>`;
  if (!R.U) return "";
  const U = R.U,
    many = esc(gxPlural(R.g.n, 2));
  return `<div class="tile small"><b>To cover your month:</b> about ${Math.ceil(U.units - 1e-9)} ${many}${U.asks != null ? `, from about ${Math.ceil(U.asks - 1e-9)} who ask` : ""}. That pays for the ${money(Math.round(R.need))} your other income does not cover, after ${R.pct}% for tax${U.withFixed ? " and the costs of the business" : ""}.${U.fits === false ? ` It is more than the ${bzN(R.x.room)} you have room for, so the price is the lever to look at. <button class="term" data-a="gxtab" data-v="floor">See your floor</button>` : ""}</div>`;
}
function bzMath(R) {
  const P = R.P,
    x = R.x,
    t = [];
  if (P.want != null) t.push(`${bzN(x.asks)} ask, and ${bzTen(x.yes)} say yes: ${bzN(P.want)} are wanted in a month.`);
  if (P.served != null) t.push(`You have room for ${bzN(x.room)}. You do the smaller of the two: ${bzN(P.served)}.`);
  if (P.each != null) t.push(`One brings in ${money(x.price)} − ${money(x.cost)} = ${bzM(P.each)}.`);
  if (P.before != null)
    t.push(
      `${bzN(P.served)} × ${bzM(P.each)} = ${bzM(P.before)}` +
        (P.profit != null ? `, less ${money(x.fixed)} the business costs each month = ${bzM(P.profit)}.` : ".")
    );
  if (P.keep != null && P.profit > 0)
    t.push(
      `${R.pct}% set aside for taxes${R.pctKnown ? "" : " (SLAM's own guess until you pick yours under Taxes first)"} leaves ${money(Math.round(P.keep))}.`
    );
  if (P.full != null) t.push(`Every spot taken: ${bzN(x.room)} × ${bzM(P.each)} − ${money(x.fixed)} = ${bzM(P.full)}.`);
  if (P.year != null)
    t.push(
      `A year: ${52 - x.off} of 52 weeks bring money in, and the monthly costs go on for all 12 months: ${bzM(P.year)}.`
    );
  if (R.S)
    t.push(
      `At ${money(Math.round(R.S.at))} one brings in ${money(Math.round(R.S.at - x.cost))}, so ${R.S.need.toFixed(1)} give the same profit as ${bzN(P.served)} do now.`
    );
  if (R.U)
    t.push(
      `To cover ${money(Math.round(R.need))}: ${money(Math.round(R.need))} ÷ (100% − ${R.pct}%) = ${money(Math.round(R.month))} before tax${R.U.withFixed ? ", plus " + money(x.fixed) + " a month of costs" : ""}, ÷ ${money(P.each)} = ${R.U.units.toFixed(1)}.`
    );
  t.push("Your own time is not a cost here. The tab What one pays shows it, for each hour.");
  return mathBox(t);
}
/* The tab. Called by gxSheetBase() in gig.js. */
function bzBody(c) {
  oqAuto("biz", c);
  const ask = oqBody("biz", c);
  if (ask) return ask;
  const R = bzCalc(c),
    holds = bzHolds(R);
  return (
    bzTop(R) +
    (holds ? `<div class="tile small"><b>What holds it back:</b> ${holds}</div>` : "") +
    bzLevers(R) +
    bzCover(R) +
    oqAnswers("biz", c) +
    bzMath(R) +
    `<div class="tiny muted">This is a picture of the business. It does not change your plan. What the business pays you goes under Money in.</div>`
  );
}
/* The rows of the plan's spreadsheet. */
function bzBook(c) {
  const R = bzCalc(c),
    x = R.x,
    title = "Profit of the business";
  if (!R.P.ready) return { title, rows: [] };
  const row = (id, label, v, f) => ({ id, label, v, f, note: f ? "" : R.st });
  return {
    title,
    rows: [
      row("bz_asks", "How many ask in a month", x.asks),
      row("bz_yes", "The share who say yes", x.yes),
      row("bz_room", "How many you have room for", x.room),
      row("bz_price", "The price of one", x.price),
      row("bz_cost", "What one costs you", x.cost),
      row("bz_fixed", "What the business costs in a month with no work", x.fixed),
      row("bz_do", "How many you do", R.P.served, "=MIN({bz_asks}*{bz_yes},{bz_room})"),
      row("bz_profit", "Profit in a month, before tax", R.P.profit, "={bz_do}*({bz_price}-{bz_cost})-{bz_fixed}"),
      row("bz_full", "With every spot taken", R.P.full, "={bz_room}*({bz_price}-{bz_cost})-{bz_fixed}"),
    ],
  };
}
Object.assign(ACT, { profit: () => ACT.gig({ dataset: { v: "profit" } }) });
if (typeof MENU !== "undefined" && Array.isArray(MENU) && !MENU.some(m => m[1] === "profit")) {
  const i = MENU.findIndex(m => m[1] === "gig");
  MENU.splice(i >= 0 ? i + 1 : MENU.length, 0, [
    "Profit of your business",
    "profit",
    "act",
    "How many ask, your room and your price: what a month leaves",
  ]);
}
if (typeof MENU_GROUPS !== "undefined") {
  const tools = MENU_GROUPS.find(g => g[0] === "tools");
  if (tools && !tools[3].includes("profit")) tools[3].splice(tools[3].indexOf("gig") + 1, 0, "profit");
}
if (typeof MENU_WORDS !== "undefined")
  MENU_WORDS.profit =
    "leads clients customers capacity slots price pricing raise prices profit revenue margin freelance freelancer business self-employed solo one person company side hustle break even";
