/* ============================================================================
   SLAM the Game: features/cbhome.js
   PURPOSE     What it is / What it could be, the way "Money that shows up later" (Dec 27 2026): the value of
               the home itself. The player says what happens to it one day (keep it, sell it and rent, move to
               one that costs less) and at what age. What is left after the cost to sell, the loan and the
               next home goes into the investments that year; a rent goes on top of the year from then on.
   INPUT       One small question at a time (oneq.js). The home's value and its loan have one home, c.x.home
               (val, bal, pmt, yrs) with c.x.done, shared with the questions of core/engine-lifeqs.js. The
               answers of this part: c.x.hl = { what, at, next, rent, run, paid }, each { v, cf }.
   OUTPUT      Math: cbHomeOf (the sale, what is missing, and `param`, what the plan reads as p.home in
               couldbe.js), cbHomeParts (lines for the way), cbHomeBookRows (part of cbLaterBookRows).
               View: cbHomeTile (the slim tile on the way), cbHomeScreen (its own screen inside the way).
               Actions (ACT): cbhome.
   DEPENDS ON  core/report.js, core/homesale.js (HS_REF, hsLoanLeft, hsSale), core/engine-lifeqs.js (LIFE),
               core/paylayers.js (LY_END), features/oneq.js (oqAdd, oqBody, oqAnswers, oqKnown),
               features/couldbe.js (cbFiling, cbM, cbStore, cbTop, cbFoot, cbWayNo, cbReceiptWords),
               features/cblater.js (cbLaterDo, cbLaterPlan), features/kit.js (kitPill, kitState),
               screens/ui.js (head, mathBox, esc, money).
   RULES       Today's dollars: the home is worth then what it is worth today. A blank is never zero: until the
               value, what is owed and the age are known, nothing is counted, and the screen says what is
               missing. Every rule of the sale has its source (HS_REF). It moves What it could be only.
   COMPAT      An old saved game has no c.x.hl: nothing is counted.
   STATE       None. The screen is the side step "home" of the flow (W.step), next to "later".
   ========================================================================= */
const HL_AGES = [55, 60, 65, 70, 75, 80];
const HL_WHAT = {
  keep: "Keep it",
  rent: "Sell it and rent",
  small: "Move to one that costs less",
  none: "I don't own one",
};
const hlAns = (c, k) => (c.x && c.x.hl && c.x.hl[k]) || null;
/* A renter who said so has no home to sell. A player who was never asked where they live can say it here. */
const hlShows = c => c.home === "Owning" || !!(c.x && c.x.home && c.x.home.val > 0) || !c.placed;
function hlPut(c, k, v, cf) {
  c.x = c.x || {};
  c.x.hl = c.x.hl || {};
  if (v == null) delete c.x.hl[k];
  else c.x.hl[k] = { v, cf };
  hlFollow();
}
/* A way that is counted follows the new answer, like the other questions of this way. */
function hlFollow() {
  const s = cbStore(C());
  if (s.count.later) cbLaterDo((s.how || {}).later || "count");
}
/* The home's own numbers, in their one place. k: val, bal, pmt or yrs; the id of its question in LIFE. v null: not
   known, so the answer goes away too. */
function hlHome(c, k, v, cf) {
  const id = { val: "homeval", bal: "homebal", pmt: "homepmt", yrs: "homeyrs" }[k],
    Q = LIFE.find(x => x.id === id);
  c.x = c.x || {};
  c.x.done = c.x.done || {};
  c.x.home = Object.assign({ val: 0, bal: 0, pmt: 0, yrs: 0 }, c.x.home);
  if (v == null) {
    c.x.home[k] = 0;
    delete c.x.home[k + "cf"];
    delete c.x.done[id];
  } else {
    Q.set(c, v);
    c.x.home[k + "cf"] = cf;
    const o = Q.o.find(x => x[1] === v);
    c.x.done[id] = o ? o[0] : k === "yrs" ? String(v) : money(v);
  }
  if (c.led) syncAll(c);
  hlFollow();
}
/* One of them as an answer: { v, cf }, or null when nobody said it. A loan of zero is an answer only when it was given. */
function hlHomeAns(c, k) {
  const X = c.x || {},
    H = X.home || {},
    id = { val: "homeval", bal: "homebal", pmt: "homepmt", yrs: "homeyrs" }[k],
    said = !!(X.done && X.done[id] != null);
  return H[k] > 0 || (k === "bal" && said) ? { v: H[k] || 0, cf: H[k + "cf"] || 2 } : null;
}
/* THE HOME, LATER: { shows, what, sells, val, owed, at, sale (hsSale) and loan (what is owed then), rentYear, runYear,
   free (the gain that is free of tax), gainOpen (a gain could go over it and what was paid is not known), missing (names
   of the answers it waits for), ready, param (what the plan reads; null: nothing to count), st }. */
function cbHomeOf(c) {
  const what = hlAns(c, "what"),
    w = what ? what.v : null,
    sells = w === "rent" || w === "small",
    val = hlHomeAns(c, "val"),
    owed = hlHomeAns(c, "bal"),
    pay = hlHomeAns(c, "pmt"),
    yrs = hlHomeAns(c, "yrs"),
    at = hlAns(c, "at"),
    next = w === "small" ? hlAns(c, "next") : null,
    rent = w === "rent" ? hlAns(c, "rent") : null,
    run = w === "rent" ? hlAns(c, "run") : null,
    paid = hlAns(c, "paid"),
    joint = cbFiling(c).filing === "joint",
    free = HS_REF.free.v * (joint ? 2 : 1),
    need = [
      ["the age", at],
      ["what your home is worth", val],
      ["what is left on the loan", owed],
      w === "small" ? ["what the next home costs", next] : ["the rent", rent],
    ].concat(w === "rent" ? [["what the home costs you a month now, besides the loan", run]] : []),
    missing = sells ? need.filter(x => !x[1]).map(x => x[0]) : [],
    ready = sells && !missing.length,
    /* the loan goes down with its payments when both are known; else it is counted at what is owed today */
    loan = ready
      ? hsLoanLeft({ owed: owed.v, pay: pay ? pay.v : 0, years: yrs ? yrs.v : 0 }, Math.max(0, at.v - c.age))
      : null,
    sale = ready
      ? hsSale({
          value: val.v,
          sellShare: HS_REF.sell.v,
          loan,
          paid: paid ? paid.v : null,
          free,
          rate: HS_REF.rate.v,
          next: next ? next.v : 0,
          buyShare: HS_REF.buy.v,
        })
      : null,
    rentYear = rent ? rent.v * 12 : 0,
    runYear = run ? run.v * 12 : 0,
    used = [at, val, owed, next, rent, run].filter(Boolean);
  return {
    shows: hlShows(c),
    what: w,
    sells,
    val: val ? val.v : null,
    owed: owed ? owed.v : null,
    at: at ? at.v : null,
    /* the payment or the years of the loan are not known: today's loan is counted in full */
    loanFull: !!(ready && owed.v > 0 && !(pay && yrs)),
    loan,
    sale,
    /* the loan payment ends at the sale when it would have gone on past it: dollars a year, else 0 */
    payEnds: ready && owed.v > 0 && pay && yrs && c.age + yrs.v > at.v ? pay.v * 12 : 0,
    rentYear,
    runYear,
    runKnown: !!run,
    joint,
    free,
    gainOpen: !!(sale && sale.tax == null),
    missing,
    ready,
    param:
      ready && (sale.left > 0 || rentYear > 0) ? { at: at.v, sum: sale.left, more: rentYear, less: runYear } : null,
    st: used.length ? kitState(used) : "Guess",
  };
}
/* THE QUESTIONS, one at a time. */
oqAdd("cbhome", c => {
  if (!hlShows(c)) return [];
  const H = cbHomeOf(c),
    A = k => hlAns(c, k),
    m = v => money(v),
    opts = L => L.map(v => [v, money(v)]),
    life = id => LIFE.find(x => x.id === id).o.map(o => [o[1], o[0]]),
    half = H.val ? [0.5, 2 / 3, 0.75].map(k => Math.round((H.val * k) / 5000) * 5000) : null,
    own = c.home === "Owning" || H.val > 0,
    list = [
      {
        k: "what",
        n: "Your plan for the home",
        q: "What do you plan to do with your home one day?",
        what: "A home pays for years after work only when you sell it or move to one that costs less.",
        why: "It is often the largest thing a person owns, and the 25 times rule leaves it out. If you keep it, it does not pay for food, and SLAM counts nothing.",
        find: "There is nothing to look up. Ask the people who live there with you.",
        opts: Object.keys(HL_WHAT)
          .filter(k => k !== "none" || !own)
          .map(k => [k, HL_WHAT[k]]),
        sure: 3,
        now: A("what"),
        show: v => HL_WHAT[v] || "",
        put: (v, cf) => {
          /* this player was never asked where they live: an answer about their own home says it */
          if (v !== "none" && c.home !== "Owning" && !c.placed) c.home = "Owning";
          hlPut(c, "what", v, cf);
        },
        drop: () => hlPut(c, "what", null),
      },
    ];
  if (!H.sells) return list;
  return list.concat([
    {
      k: "at",
      n: "The age you do it",
      q: "At about what age would you do it?",
      why: "Until that age your money must last without it. The later it comes, the less it is worth to your plan today.",
      find: "Pick the age that fits your plan now. You can change it any day.",
      opts: HL_AGES.filter(a => a > c.age).map(a => [a, String(a)]),
      typed: "number",
      now: A("at"),
      show: v => "At " + v,
      put: (v, cf) => hlPut(c, "at", Math.min(LY_END - 1, Math.max(c.age, Math.round(v))), cf),
      drop: () => hlPut(c, "at", null),
    },
    {
      k: "val",
      n: "What it is worth today",
      q: "About what is your home worth today?",
      why: "What it sells for is what you have to work with. SLAM counts today's worth, with no growth past prices.",
      find: "A home price website, or what homes like yours sold for on your street. The value on a tax bill can be lower.",
      opts: life("homeval"),
      typed: "money",
      now: hlHomeAns(c, "val"),
      show: m,
      put: (v, cf) => hlHome(c, "val", v > 0 ? v : null, cf),
      drop: () => hlHome(c, "val", null),
    },
    {
      k: "bal",
      n: "Left on the home loan",
      q: "About how much is left on the home loan?",
      why: "The loan is paid back from the sale first. What is left of it by then is less when you keep paying.",
      find: "Your last loan statement, the line that says principal balance.",
      opts: life("homebal"),
      typed: "money",
      now: hlHomeAns(c, "bal"),
      show: v => (v > 0 ? money(v) : "Nothing, it is paid off"),
      put: (v, cf) => hlHome(c, "bal", v, cf),
      drop: () => hlHome(c, "bal", null),
    },
    H.owed > 0
      ? {
          k: "pmt",
          n: "The loan payment, a month",
          q: "What is the loan payment each month?",
          why: "With the payment and the years, SLAM works out how much of the loan is left when you sell. Without them it counts all of today's loan.",
          find: "Your loan statement: principal and interest. Leave out property tax and insurance.",
          opts: life("homepmt"),
          typed: "money",
          now: hlHomeAns(c, "pmt"),
          show: m,
          put: (v, cf) => hlHome(c, "pmt", v > 0 ? v : null, cf),
          drop: () => hlHome(c, "pmt", null),
        }
      : null,
    H.owed > 0
      ? {
          k: "yrs",
          n: "Years until it is paid off",
          q: "How many years until the loan is paid off?",
          why: "A loan that ends before you sell takes nothing from the sale.",
          find: "Your loan statement: the maturity date.",
          opts: life("homeyrs"),
          typed: "number",
          now: hlHomeAns(c, "yrs"),
          show: v => v + (v === 1 ? " year" : " years"),
          put: (v, cf) => hlHome(c, "yrs", v > 0 ? v : null, cf),
          drop: () => hlHome(c, "yrs", null),
        }
      : null,
    H.what === "small"
      ? {
          k: "next",
          n: "The next home",
          q: "About what would the next home cost?",
          why: "What the next home costs comes out of the sale. The rest is money your plan can use.",
          find: "Look at homes for sale where you would like to live, at today's prices.",
          opts: half
            ? half.map((v, i) => [v, money(v) + [", half of yours", ", two thirds", ", three quarters"][i]])
            : opts([150000, 250000, 400000]),
          typed: "money",
          now: A("next"),
          show: m,
          put: (v, cf) => hlPut(c, "next", v > 0 ? v : null, cf),
          drop: () => hlPut(c, "next", null),
        }
      : {
          k: "rent",
          n: "Rent after the sale, a month",
          q: "What would rent cost you a month?",
          why: "Once the home is sold you pay rent, every year. It goes on top of what you spend now.",
          find: "Look at rentals of the kind you would live in, at today's prices.",
          opts: opts([1000, 1500, 2000, 2500, 3000, 4000]),
          typed: "money",
          now: A("rent"),
          show: m,
          put: (v, cf) => hlPut(c, "rent", v > 0 ? v : null, cf),
          drop: () => hlPut(c, "rent", null),
        },
    H.what === "rent"
      ? {
          k: "run",
          n: "What the home costs a month, besides the loan",
          q: "What does the home cost you a month now, besides the loan?",
          what: "Property tax, home insurance, repairs and fees.",
          why: "That stops when you sell, so it comes off your spending from then on. SLAM waits for this amount: without it the rent would be counted and the costs that stop would not.",
          find: "Add up the property tax bill, the insurance bill and a year of repairs. Divide by 12.",
          opts: opts([300, 500, 800, 1200, 1800]),
          typed: "money",
          now: A("run"),
          show: m,
          put: (v, cf) => hlPut(c, "run", v, cf),
          drop: () => hlPut(c, "run", null),
        }
      : null,
    H.val && H.val * (1 - HS_REF.sell.v) > H.free
      ? {
          k: "paid",
          n: "What you paid for it",
          q: "About what did you pay for the home?",
          what: "Count big improvements too, like a new roof or a new kitchen.",
          why: `A gain of up to ${money(H.free)} is free of federal tax when you lived there two of the last five years. Yours could be more, and the part over it is taxed.`,
          find: "The closing papers from the day you bought it.",
          opts: opts([150000, 250000, 400000, 600000, 900000].filter(v => v < H.val)),
          typed: "money",
          now: A("paid"),
          show: m,
          put: (v, cf) => hlPut(c, "paid", v, cf),
          drop: () => hlPut(c, "paid", null),
        }
      : null,
  ]);
});
/* What the way lists (cbLaterPlan): [{ id, kind: once or more, name, year or sum, from }]. */
function cbHomeParts(c) {
  const H = cbHomeOf(c);
  if (!H.param) return [];
  const more = H.rentYear - H.runYear;
  return [
    H.sale.left > 0
      ? {
          id: "home",
          kind: "once",
          name: H.what === "rent" ? "Your home is sold" : "You move to the next home",
          sum: H.sale.left,
          from: H.at,
        }
      : null,
    more > 0
      ? {
          id: "homerent",
          kind: "more",
          name: H.runKnown ? "Rent, less what the home costs you now" : "Rent",
          year: more,
          from: H.at,
        }
      : null,
    more < 0
      ? {
          id: "homerent",
          kind: "ends",
          name: "The home costs you nothing any more, past the rent",
          year: -more,
          from: H.at,
        }
      : null,
  ].filter(Boolean);
}
/* The rows for the spreadsheet of the plan. A tax that is not known has no row. */
function cbHomeBookRows(c) {
  const H = cbHomeOf(c),
    S = H.sale;
  if (!H.param) return [];
  const rows = [
    { id: "cb_homeval", label: "What the home is worth today", v: S.value },
    {
      id: "cb_homesell",
      label: "The cost to sell, as a share of the price",
      v: HS_REF.sell.v,
      note: HS_REF.sell.source,
    },
    { id: "cb_homeowed", label: "What is left on the home loan at " + H.at, v: S.loan },
  ];
  if (S.tax != null) rows.push({ id: "cb_hometax", label: "Tax on the gain", v: S.tax, note: HS_REF.free.source });
  if (H.what === "small")
    rows.push({
      id: "cb_homenext",
      label: "The next home, with the cost to buy it",
      v: S.next,
      note: HS_REF.buy.source,
    });
  rows.push({
    id: "cb_homeleft",
    label: "Left to invest from the home, once, at " + H.at,
    v: S.left,
    f: `=MAX(0,{cb_homeval}*(1-{cb_homesell})-{cb_homeowed}${S.tax != null ? "-{cb_hometax}" : ""}${H.what === "small" ? "-{cb_homenext}" : ""})`,
  });
  if (H.what === "rent") rows.push({ id: "cb_homerent", label: "Rent after the sale, a year", v: H.rentYear });
  if (H.runKnown)
    rows.push({ id: "cb_homerun", label: "What the home costs now besides the loan, a year: it stops", v: H.runYear });
  return rows;
}
/* What it covers and what it does not, in one line. */
function hlCovers(H) {
  const pct = v => Math.round(v * 100) + "%";
  return (
    `Counted: ${pct(HS_REF.sell.v)} to sell, what is left on the loan then${H.what === "small" ? `, and the next home with ${pct(HS_REF.buy.v)} to buy it` : ", and the rent from then on"}. ` +
    `Not counted: moving, a price that grows past other prices${H.what === "small" ? ", and what the next home costs to run" : ""}${H.gainOpen ? ", and tax on a gain over " + money(H.free) : ""}.`
  );
}
/* When one amount is missing: its own button. The keys are those of the questions above. */
function hlMissTap(c, H) {
  if (!H.sells || H.missing.length !== 1) return "";
  const k = [
    ["at", H.at],
    ["val", H.val],
    ["bal", H.owed],
    [H.what === "small" ? "next" : "rent", H.what === "small" ? hlAns(c, "next") : H.rentYear || null],
    ["run", H.runKnown || null],
  ].find(x => x[1] == null)[0];
  return `<div class="tile stack" style="gap:6px" data-fid="cbhome:one"><div class="small"><b>One amount is missing:</b> ${esc(H.missing[0])}. The number waits for it.</div><button class="primary go wide cbnext" data-a="oqopen" data-v="cbhome" data-k="${k}">Put in this amount</button></div>`;
}
const hlRound = v => cbM(Math.round(v / 1000) * 1000);
/* The answer in one sentence. */
function hlWords(H) {
  const what = H.what === "rent" ? "you sell your home and rent" : "you move to a home that costs less";
  if (H.what === "keep") return "You keep your home. It does not pay for a year after work, so nothing is counted.";
  if (H.what === "none") return "You don't own a home. Nothing is counted.";
  if (!H.what)
    return "Sell it one day, or move to one that costs less? It can pay for years after work. Nothing is counted yet.";
  if (!H.ready)
    return `At ${H.at == null ? "an age you pick" : H.at} ${what}. Not known yet: ${H.missing.join(", ")}. Nothing is counted until then.`;
  if (H.sale.left > 0) return `At ${H.at} ${what}. About ${hlRound(H.sale.left)} is left to invest, once.`;
  return `At ${H.at} ${what}. The sale does not cover ${H.what === "small" ? "the loan and the next home" : "the loan and the cost to sell"}: ${cbM(H.sale.short)} is missing${H.param ? ", so only the rent is counted" : ", so nothing is counted"}.`;
}
/* THE SLIM TILE on the way. */
function cbHomeTile(c) {
  const H = cbHomeOf(c);
  if (!H.shows) return "";
  return `<button class="rowbtn" data-a="cbhome" data-fid="cbhome:tile"><span style="min-width:0"><b>Your home, one day</b><div class="small muted">${esc(hlWords(H))}</div></span><span class="row">${H.ready ? kitPill(H.st) : ""}<span class="caret"><i class=chev aria-hidden=true></i></span></span></button>`;
}
/* ITS OWN SCREEN inside the way: the open question, or what the answers give. */
function cbHomeScreen() {
  const c = C(),
    H = cbHomeOf(c),
    title = "Your home, one day",
    ask = oqBody("cbhome", c),
    back = `<button class="ghost wide" data-a="cbgo" data-v="later" data-b="1">Back to Money that shows up later</button>`;
  if (ask) return head(cbWayNo("later"), title) + ask + back + cbFoot();
  const P = cbLaterPlan(c),
    on = cbWayState(c, "later").counted,
    S = H.sale,
    without = H.param ? cbHomeReceipt(c) : null,
    line = (l, v) => `<div class="row between small" style="gap:8px"><span>${l}</span><b>${v}</b></div>`;
  return (
    head(cbWayNo("later"), title) +
    cbTop(c) +
    `<div class="tile stack" style="gap:6px" data-fid="cbhome:result"><div class="row between" style="gap:8px"><b>${H.ready ? "At " + H.at : "What it gives"}</b>${H.ready ? kitPill(H.st) : ""}</div><div>${esc(hlWords(H))}</div>${
      S
        ? line("Worth today", cbM(S.value)) +
          line("The cost to sell", "-" + cbM(S.cost)) +
          (H.owed > 0
            ? line(H.loanFull ? "The loan, all of today's" : "Left on the loan at " + H.at, "-" + cbM(S.loan))
            : "") +
          (S.tax > 0 ? line("Tax on the gain", "-" + cbM(S.tax)) : "") +
          (H.what === "small" ? line("The next home, with the cost to buy it", "-" + cbM(S.next)) : "") +
          line("Left to invest, once", cbM(S.left)) +
          (H.payEnds ? line("The loan payment ends then, a year", "-" + cbM(H.payEnds)) : "") +
          (H.rentYear ? line("Rent from then on, a year", cbM(H.rentYear)) : "") +
          (H.runKnown ? line("What the home costs now stops, a year", "-" + cbM(H.runYear)) : "")
        : ""
    }</div>` +
    hlMissTap(c, H) +
    (H.ready ? `<div class="small" data-fid="cbhome:covers">${esc(hlCovers(H))}</div>` : "") +
    (without
      ? `<div class="tile cbdrop" data-fid="cb:drop"><div class="row between"><span class="dklabel">The drop for you ${cbI("drop")}</span>${kitPill(P.st)}</div><b class="cbdropn">${esc(cbReceiptWords(without))}</b><div class="tiny muted">The home by itself, ${on ? "against leaving it out" : "if you count it"}. It moves What it could be. Your retirement number and your dates do not count your home.</div></div>` +
        (on
          ? `<div class="banner small" data-fid="cb:receipt"><b>Counted.</b> To take it out, change your plan for the home to Keep it.</div>`
          : `<button class="primary go wide cbnext" data-a="cblaterdo" data-v="count">Count this</button>${hlWith(P)}`)
      : "") +
    (oqKnown("cbhome", c).k < oqKnown("cbhome", c).n && !hlMissTap(c, H)
      ? `<button class="${H.ready || H.what === "keep" || H.what === "none" ? "ghost" : "primary go cbnext"} wide" data-a="oqopen" data-v="cbhome">${H.what ? "Answer the next question" : "Start: one question at a time"}</button>`
      : "") +
    oqAnswers("cbhome", c, "Your answers") +
    (S
      ? mathBox([
          "Worth today " +
            money(S.value) +
            ", less " +
            Math.round(HS_REF.sell.v * 100) +
            "% to sell (" +
            money(S.cost) +
            ")" +
            (S.loan > 0 ? ", less the loan that is left at " + H.at + " (" + money(S.loan) + ")" : "") +
            (S.tax > 0 ? ", less tax on the gain (" + money(S.tax) + ")" : "") +
            (H.what === "small"
              ? ", less the next home with " + Math.round(HS_REF.buy.v * 100) + "% to buy it (" + money(S.next) + ")"
              : "") +
            ": " +
            money(S.left) +
            " is left.",
          H.owed > 0
            ? H.loanFull
              ? "The loan is counted at all that is owed today, because the payment or the years left are not known yet."
              : "The loan goes down with your payment each month, at the rate that pays it off in the years you gave."
            : "",
          "It goes into your taxable account at the end of the year you turn " +
            H.at +
            ". What it could be: until then the money must last without it, so your number never falls below what those years need.",
          H.what === "rent"
            ? "From " +
              H.at +
              " a year costs the rent more, and what the home costs you now stops" +
              (H.runKnown ? "." : " only after you say how much that is.") +
              " The loan payment ends at the sale."
            : "The loan payment ends when you move. What the next home costs to run stays as your home costs now.",
          "Today's dollars: the home is worth then what it is worth today.",
          S.tax == null
            ? "Tax: a gain up to " +
              money(H.free) +
              " is free when you lived there two of the last five years. What you paid is not known yet, so tax on a larger gain is not counted."
            : "Tax: a gain up to " +
              money(H.free) +
              " is free when you lived there two of the last five years; the part over it is counted at " +
              Math.round(HS_REF.rate.v * 100) +
              "%.",
          "Sources: the cost to sell: " +
            HS_REF.sell.source +
            ". The cost to buy: " +
            HS_REF.buy.source +
            ". The free gain: " +
            HS_REF.free.source +
            ". The tax rate: " +
            HS_REF.rate.source +
            " (read " +
            HS_REF.free.date +
            ").",
        ])
      : "") +
    back +
    cbFoot()
  );
}
/* The other parts of the way are counted by the same button: which ones, in words. */
function hlWith(P) {
  const has = f => P.parts.some(f),
    L = [
      has(x => x.id === "pen") ? "your pension" : "",
      has(x => x.id === "now") ? "the income you already get" : "",
      has(x => /^end/.test(x.id)) ? "the payments that end" : "",
    ].filter(Boolean);
  return L.length ? `<div class="tiny muted">Counted with it: ${L.join(", ")}.</div>` : "";
}
/* What the home does by itself: the numbers with this way counted, against the same without the home. */
function cbHomeReceipt(c) {
  const p = cbParams(c),
    all = Object.assign({}, cbCounted(c));
  if (p.other.length) all.other = {};
  if (p.ends.length) all.ends = {};
  const none = Object.assign({}, all);
  delete none.home;
  return lyReceipt(cbLy(p, none).could, cbLy(p, Object.assign({}, all, { home: {} })).could);
}
Object.assign(ACT, {
  /* opens the screen of the home: its first question when nothing was said yet, else what the answers give */
  cbhome: () => {
    if (!W || W.kind !== "cb") return;
    ACT.cbgo({ dataset: { v: "home" } });
    if (!cbHomeOf(C()).what) {
      W.oq = { id: "cbhome", k: "what" };
      drawSheet();
    }
    spUpSoon();
  },
});
