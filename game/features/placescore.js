/* ============================================================================
   SLAM the Game: features/placescore.js
   PURPOSE     Each place your money sits, 1 to 5 on safety, access and taxes (run SLAM-GAME-ALL-1, group 3).
               Three numbers and the reason for each: how much the value can fall (safety), how soon you can
               use it (access), and what tax takes later (taxes). Then one line on the goal it suits.
   INPUT       The profile: c.cashes, and the investment accounts with their answers from Investment mix
               (mixAccounts in features/mix.js: what is inside, the tax kind). c.age. The open sheet
               (W.kind): places.
   OUTPUT      Functions: psInside, psAccess, psTax, psOf, psSheet, psBook. Action (ACT): places. Menu: "Safety,
               access and taxes".
   DEPENDS ON  features/mix.js (mixAccounts, MIX_INSIDE), features/ledger.js (ledgRows), data/rules2027.js
               (TAX27: the age when early money stops costing extra), features/prolib.js (prFig), kit.js,
               features/book.js.
   RULES       A number describes a kind of account, never the player. There is no total and no order from
               best to worst: money for next month wants access, money for old age wants low tax. What is
               not answered yet is "not known yet" with no number. The scale of each number is on the
               screen. These are plain ranks, made by hand from the rules of each account, not a rating of
               any product.
   ========================================================================= */
/* THE SCALES: what each number from 1 to 5 says. */
const PS_SCALE = {
  safety: [
    "Can go to nothing: one company or one coin",
    "Can fall by half in a year or two: all stocks",
    "Can fall by about a third: a mix of stocks and bonds",
    "Falls a little: bonds",
    "Does not fall in dollars: insured cash",
  ],
  access: [
    "Locked while you work there",
    "Yours any time, with tax and usually extra on top if you are young",
    "Part of it any time, the rest later",
    "Any day, after a sale and maybe tax on the gain",
    "Today, at no cost",
  ],
  taxes: [
    "Taxed every year as income",
    "Taxed as it grows, at a lower rate when you sell",
    "Not taxed now, taxed when it comes out",
    "Taxed before it goes in, and growth is not taxed after",
    "Not taxed going in, growing or coming out, for health costs",
  ],
};
const PS_NAME = { safety: "Safety", access: "Access", taxes: "Taxes" };
/* SAFETY by what is inside. null: not answered yet. */
function psInside(kind) {
  return (
    {
      cash: [5, "Cash in an insured account keeps its dollars. Prices going up is what wears it down."],
      bond: [4, "Bonds move less than stocks. They can still have a down year."],
      td: [3, "A target-date fund holds stocks and bonds, and holds more bonds as the date gets close."],
      sp: [2, "The whole stock market has fallen by about half before, and it took years to come back."],
      intl: [2, "Stocks of other countries fall about as far as stocks at home."],
      single: [1, "One company can go to nothing, even a famous one."],
      crypto: [1, "A coin can lose most of its value in months. Nothing stands behind it."],
    }[kind] || null
  );
}
/* ACCESS by the kind of account. */
function psAccess(tax, c) {
  const Y = { filing: "single", who: "" },
    free = typeof prFig === "function" ? prFig(Y, "freeAge", null, 1) : "",
    old = c.age > 0 && txcFig("freeAge") != null && c.age >= txcFig("freeAge");
  if (tax === "plan")
    return old
      ? [4, "You are past the age when taking it costs extra. Tax is due on pre-tax money."]
      : [
          1,
          "Money in the plan of the job you have mostly stays there until you leave or reach " +
            free +
            ". Some plans lend it to you.",
        ];
  if (tax === "ira")
    return old
      ? [4, "You are past the age when taking it costs extra. Tax is due on it."]
      : [2, "You can take it any time. Before " + free + " it usually costs extra on top of the tax."];
  if (tax === "roth")
    return old
      ? [4, "You are past the age for the growth too, once a Roth has been open long enough."]
      : [3, "What you put in comes out any time at no cost. The growth waits until " + free + "."];
  if (tax === "hsa") return [3, "Any day for health costs. For anything else, tax and extra while you are young."];
  if (tax === "taxable") return [4, "You can sell on any market day and have the money within days."];
  return null;
}
/* TAXES by the kind of account. */
function psTax(tax) {
  return (
    {
      hsa: [5, "For health costs it is never taxed by the federal rules."],
      roth: [4, "You paid the tax before it went in. Growth comes out with none."],
      plan: [3, "Pre-tax money: no tax now, income tax when it comes out. If yours is a Roth 401(k), read 4 here."],
      ira: [3, "Not taxed now if you deducted it. Taxed as income when it comes out."],
      taxable: [
        2,
        "Dividends are taxed each year, and the gain when you sell. A gain held over a year has a lower rate.",
      ],
    }[tax] || null
  );
}
/* What the three numbers suit, in one line. */
function psSuits(p) {
  if (!p.access) return "";
  if (p.safety && p.safety[0] >= 4 && p.access[0] >= 4)
    return "Suits money you may need soon: bills, the emergency fund, a goal with a date.";
  if (p.access[0] <= 2) return "Suits money for the years after work.";
  if (p.tax === "hsa") return "Suits health costs, now or many years from now.";
  if (p.tax === "roth") return "Suits the years after work, with a part you can reach.";
  if (p.safety && p.safety[0] <= 2) return "Suits a goal that is many years away.";
  return "Suits a goal some years away.";
}
/* EVERY PLACE of one profile: { k, amt, tax, inside (words), safety, access, taxes: [number, reason] or null, suits }. */
function psOf(c) {
  const cash = ledgRows(c, "cashes")
      .filter(r => r.amt > 0)
      .map(r => {
        const home = /home|wallet|hand/i.test(r.k);
        return {
          k: r.k,
          amt: r.amt,
          tax: "cash",
          inside: "Cash",
          safety: home
            ? [3, "It keeps its dollars, and nobody pays you back if it is lost, stolen or burned."]
            : psInside("cash"),
          access: [5, "You can use it today."],
          taxes: home
            ? [5, "It earns nothing, so there is nothing to tax."]
            : [1, "The interest is taxed each year as income."],
        };
      }),
    inv = (c.inv > 0 ? mixAccounts(c) : [])
      .filter(a => a.amt > 0)
      .map(a => {
        const tax = (a.tax && a.tax.v) || "unk",
          x = MIX_INSIDE.find(m => m[0] === a.kind);
        return {
          k: a.k,
          amt: a.amt,
          tax,
          inside: a.funds.length ? "More than one fund" : a.kind === "unk" || !x ? "" : x[1],
          /* funds one by one: the lowest of the funds and the rest, because a mix is as safe as its riskiest big part */
          safety: a.funds.length ? psFunds(a) : psInside(a.kind),
          access: psAccess(tax, c),
          taxes: psTax(tax),
        };
      });
  return cash.concat(inv).map(p => Object.assign(p, { suits: psSuits(p) }));
}
/* An account with funds one by one: the number of the biggest part, when every part is answered. */
function psFunds(a) {
  const L = a.funds.map(f => [f.kind, f.w]).concat(a.rest > 0 ? [[a.kind, a.rest]] : []);
  if (L.some(p => !psInside(p[0]))) return null;
  const by = L.slice().sort((x, y) => y[1] - x[1])[0],
    s = psInside(by[0]);
  return [s[0], "By its biggest part. " + s[1]];
}
function psDots(n) {
  return `<span class="psdots" aria-hidden="true">${[1, 2, 3, 4, 5].map(i => `<i class="${i <= n ? "on" : ""}"></i>`).join("")}</span>`;
}
function psLine(k, v, ask) {
  return `<div class="psrow" data-fid="ps:${k}"><div class="row between" style="gap:8px"><b class="small">${PS_NAME[k]}</b>${v ? `<span class="row" style="gap:8px">${psDots(v[0])}<b class="small">${v[0]} of 5</b></span>` : `<span class="small muted">Not known yet</span>`}</div><div class="tiny muted">${esc(v ? v[1] : ask)}</div></div>`;
}
function psSheet() {
  const c = C(),
    L = psOf(c);
  return (
    head("Plan", "Safety, access and taxes") +
    `<div class="small muted">Each place your money sits, 1 to 5 on three things. No place is a 5 on all three. The numbers are about the account, not about you, so match them to the goal.</div>` +
    (L.length
      ? `<div class="psgrid">${L.map(
          p =>
            `<div class="card stack" style="gap:8px" data-fid="ps:place"><div class="row between" style="gap:8px"><b style="min-width:0">${esc(p.k)}</b><span>${money(p.amt)}</span></div>${p.inside ? `<div class="tiny muted">${esc(p.inside)}</div>` : ""}${psLine("safety", p.safety, "What is inside this account is not answered yet.")}${psLine("access", p.access, "Tell the game what kind of account this is.")}${psLine("taxes", p.taxes, "Tell the game what kind of account this is.")}${p.suits ? `<div class="tile small">${esc(p.suits)}</div>` : ""}</div>`
        ).join("")}</div>`
      : `<div class="tile small">Your accounts are not known yet. Add your cash and your investments, and each one shows here.</div>`) +
    (L.some(p => !p.safety || !p.access)
      ? `<button class="primary wide" data-a="mix">Answer what is inside</button>`
      : "") +
    `<details class="math" data-fid="ps:scale"><summary>What each number says</summary><div class="inner stack small" style="gap:8px">${Object.keys(
      PS_SCALE
    )
      .map(
        k =>
          `<div><b>${PS_NAME[k]}</b>${PS_SCALE[k].map((t, i) => `<div class="tiny">${i + 1}: ${esc(t)}.</div>`).join("")}</div>`
      )
      .join(
        ""
      )}<div class="tiny muted">These are plain ranks made from the rules of each kind of account. They are not a rating of a bank, a fund or a product, and they are not added up.</div></div></details>` +
    `<div class="tiny muted">Coaching and education, not investment advice. Plans differ: ask yours what it allows.</div><button class="ghost wide" data-a="close">Close</button>`
  );
}
/* The rows of the spreadsheet of the plan: the three numbers of each place that has them. */
function psBook(c) {
  const rows = [];
  psOf(c).forEach((p, i) =>
    ["safety", "access", "taxes"].forEach(k => {
      if (p[k])
        rows.push({
          id: "ps_" + i + "_" + k,
          label: p.k + ": " + PS_NAME[k].toLowerCase() + ", 1 to 5",
          v: p[k][0],
          note: p[k][1],
        });
    })
  );
  return { title: "Safety, access and taxes", rows };
}
if (typeof BOOK_PARTS !== "undefined" && BOOK_PARTS.indexOf(psBook) < 0) BOOK_PARTS.push(psBook);
kitScreen(
  "places",
  "Safety, access and taxes",
  "Each place your money sits, 1 to 5 on three things, with the reason.",
  "There is no total. Money for next month wants access. Money for later wants low tax."
);
ACT.places = () => {
  W = { kind: "places" };
  sheet(psSheet);
};
kitMenu("Safety, access and taxes", "places", "Each place your money sits, 1 to 5 on three things", "mix");
if (typeof MENU_GROUPS !== "undefined") {
  const grp = MENU_GROUPS.find(x => x[3].indexOf("mix") >= 0);
  if (grp && grp[3].indexOf("places") < 0) grp[3].splice(grp[3].indexOf("mix") + 1, 0, "places");
}
if (typeof AS_NO_RATES !== "undefined") AS_NO_RATES.places = true;
if (typeof MENU_WORDS !== "undefined")
  MENU_WORDS.places = "safety access liquidity tax score rank compare accounts investments where to keep money risk";
