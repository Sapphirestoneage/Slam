/* ============================================================================
   SLAM the Game: features/catch.js
   PURPOSE     Catch cards: the risk behind chasing extra return (run SLAM-GAME-ALL-1, order item 3). One
               card for each well-known way to reach for more return. Each card names what the way
               offers, the risk it carries, how that risk shows up, one question to answer first, and the
               one tool of the game that puts the player's own numbers next to it.
   INPUT       The profile: c.x.cc = { "<card id>": "do" | "think" } (the ways the player uses or thinks
               about). Old saves have none of it. The open sheet (W.kind): ccards, with W.f (all, mine).
   OUTPUT      Functions: ccOf, ccSheet, ccBook. Actions (ACT): ccards, ccf, ccmine. Menu: "Catch cards".
   DEPENDS ON  core/engine-time.js (hiDebt), core/engine.js (derive, money), screens/ui.js (head, mathBox),
               screens/planner.js (MENU), features/kit.js, features/book.js.
   RULES       A card carries no figure of its own: no rate, no return, no limit. The only numbers on the
               sheet are the player's own (cash, spending, a debt's rate). A card gives no verdict on the
               way and none on the player: it names the risk and asks one question. No card names a fund,
               a company or a coin.
   ========================================================================= */
/* [id, the way, what it offers, the risk (its plain name), how the risk shows up, the question first,
   the action of the tool, the name of the tool] */
const CC_CARDS = [
  [
    "one-company",
    "A lot of your money in one company",
    "If that company does very well, you do very well. It is often the stock of the place you work.",
    "One thing can sink it",
    "A single company can lose most of its value and never come back, even while the whole market rises. When it is your employer, the paycheck and the savings can fall in the same month.",
    "If this one company dropped by half, what in your plan would move?",
    "mix",
    "Investment mix and fees",
  ],
  [
    "borrow",
    "Borrowing to invest",
    "More money in the market than you own, so a rise pays you on money that is not yours.",
    "A loss on borrowed money",
    "The loan and its interest stay the same when prices fall. A drop that an owner could wait out can force a borrower to sell at the low point.",
    "Could you keep paying the loan through a long drop with no sale?",
    "ivheat",
    "Invest or pay debt",
  ],
  [
    "last-winner",
    "Buying what went up the most last year",
    "The feeling of joining something that is already working.",
    "Buying after the rise",
    "By the time a rise is news, the price already holds it. Buyers who arrive late tend to get the fall and not the climb that came before it.",
    "Would you buy it today if you had never seen last year's number?",
    "stress",
    "Stress test",
  ],
  [
    "timing",
    "Getting out before a drop and back in after",
    "The rise without the fall.",
    "Two calls, both must be right",
    "You have to pick the day to leave and the day to return. Many of the best days come close to the worst ones, so time spent waiting outside can cost more than the drop.",
    "What is your rule for getting back in, written down before you get out?",
    "odds",
    "Retirement odds",
  ],
  [
    "locked-up",
    "Money you cannot get back quickly",
    "A higher return for agreeing to wait: a private deal, a long lock-up, a share of a building.",
    "It is not there when you need it",
    "You may not be able to sell, or only at a deep discount, in the same months you need cash. The price is also hard to know between sales.",
    "If your pay stopped, what would you live on while this money is locked?",
    "transit",
    "Break in case of emergency",
  ],
  [
    "high-yield",
    "Lending to weaker borrowers for a higher rate",
    "More income each month than safer lending pays.",
    "The borrower may not pay you back",
    "The extra rate is the price of that chance. These loans tend to lose value in the same periods when stocks fall, so they do not steady a plan the way safer lending does.",
    "What part of your plan is this money meant to steady?",
    "mix",
    "Investment mix and fees",
  ],
  [
    "no-risk-promise",
    "A product that promises more return with no risk",
    "The upside of the market and a floor under it, in one contract.",
    "The cost is inside the contract",
    "The floor is paid for with caps on the gain, fees taken each year, and charges for leaving early. The seller is often paid to sell it.",
    "What does it cost each year, what is the most it can pay, and what does leaving early cost?",
    "xray",
    "Product X-ray",
  ],
  [
    "no-earnings",
    "Things that earn nothing and are worth what the next buyer pays",
    "Very large gains when more buyers arrive.",
    "The price rests on other buyers",
    "With no earnings, rent or interest under it, the price can fall as far and as fast as it rose. A share of the plan that depends on it can be gone when it is needed.",
    "How much of this could go to zero with no change to your plan?",
    "guesses",
    "Risk guesses",
  ],
  [
    "bets",
    "Bets that pay several times the move of a market",
    "A small amount of money that moves like a large one.",
    "Losses come faster than gains",
    "These are built for a short hold. Held for long, the daily resets and the time limit wear the value down even when the market ends where it began.",
    "How long do you plan to hold it, and what happens to it if you are early?",
    "range",
    "Best case, likely, worst case",
  ],
  [
    "a-tip",
    "A deal from someone you know, or a tip",
    "Getting in early on something most people cannot buy.",
    "You cannot check it",
    "No public record, no one who reviews the numbers, and a person you do not want to doubt. Money and the friendship are both in play.",
    "What could you read or who could you ask, outside the person offering it?",
    "tboard",
    "The trade-off board",
  ],
  [
    "more-stocks",
    "More in stocks than your dates allow",
    "A higher average return over long periods.",
    "The drop comes when you need the money",
    "Stocks can stay down for years. Money with a date on it (a home, school, the first years with no paycheck) may have to be sold while it is down.",
    "Which dollars do you need within five years, and where are they now?",
    "stress",
    "Stress test",
  ],
  [
    "rental-loan",
    "A rental home bought mostly with a loan",
    "Rent that pays the loan, and a gain on the whole price from a small down payment.",
    "One building, one loan, one tenant",
    "An empty month, a large repair or a lower rent all land on you while the loan stays the same. It is also hard to sell part of a house.",
    "How many empty months and what size of repair could your cash carry?",
    "sims",
    "Simulators",
  ],
];
const CC_MINE = [
  ["do", "I do this"],
  ["think", "Thinking about it"],
];
/* EVERY CARD FOR ONE PROFILE, with the player's taps, and the two facts of the plan that come before any
   extra return: the high-interest debt and how long the cash lasts. A fact the game does not have is null. */
function ccOf(c, d) {
  d = d || derive(c);
  const mine = (c.x && c.x.cc) || {},
    cards = CC_CARDS.map(k => ({
      id: k[0],
      way: k[1],
      offer: k[2],
      risk: k[3],
      how: k[4],
      ask: k[5],
      tool: k[6],
      toolName: k[7],
      mine: mine[k[0]] === "do" || mine[k[0]] === "think" ? mine[k[0]] : "",
    })),
    hi = balKnown(c, "debt") ? hiDebt(c) : null,
    /* the highest rate among them, from the one rate of a debt (dbRate): typed, picked from the list, or a guess */
    top = (c.led ? c.debts : [])
      .filter(x => x.high && x.amt > 0)
      .map(x => (typeof x.apr === "number" ? { v: x.apr, cf: 3 } : dbRate(x)))
      .sort((a, b) => b.v - a.v)[0],
    cash = balKnown(c, "cash") ? d.cash : null,
    spend = c.spend > 0 ? c.spend : 0;
  return {
    cards,
    n: cards.length,
    doing: cards.filter(k => k.mine === "do"),
    thinking: cards.filter(k => k.mine === "think"),
    hiDebt: hi,
    hiApr: top && top.v > 0 ? Math.round(top.v * 100) / 100 : null,
    hiAprGuess: !!top && !top.cf,
    cash,
    spend,
    cashMonths: spend > 0 && cash != null ? cash / spend : null,
  };
}
function ccCardView(k) {
  return (
    `<div class="card stack" style="gap:6px" data-fid="cc:card" data-card="${k.id}">` +
    `<b style="min-width:0">${esc(k.way)}</b>` +
    `<div class="small"><b>What it offers:</b> ${esc(k.offer)}</div>` +
    `<div class="tile stack" style="gap:2px" data-fid="cc:risk"><div class="tiny muted">The risk it carries</div><b class="small">${esc(k.risk)}</b><div class="small">${esc(k.how)}</div></div>` +
    `<div class="small"><b>Ask first:</b> ${esc(k.ask)}</div>` +
    `<div class="row wrap" style="gap:8px;align-items:center">` +
    CC_MINE.map(
      m =>
        `<button class="chip sm ${k.mine === m[0] ? "on" : ""}" data-a="ccmine" data-k="${k.id}" data-v="${m[0]}" aria-pressed="${k.mine === m[0]}">${m[1]}${k.mine === m[0] ? " ✓" : ""}</button>`
    ).join("") +
    `</div>` +
    `<button class="ghost slim" data-a="${k.tool}" style="align-self:flex-start;min-height:44px">See it on your numbers: ${esc(k.toolName)}</button>` +
    `</div>`
  );
}
function ccSheet() {
  const c = C(),
    d = D || derive(c),
    K = ccOf(c, d),
    f = W && W.f === "mine" ? "mine" : "all",
    nMine = K.doing.length + K.thinking.length,
    list = K.cards.filter(k => f === "all" || k.mine),
    facts = [];
  if (K.hiDebt > 0)
    facts.push(
      `<div class="small" data-fid="cc:debt"><b>High-interest debt:</b> ${money(K.hiDebt)}${K.hiApr ? " at up to " + K.hiApr + "%" + (K.hiAprGuess ? " (a guess)" : "") : ""}. Paying it down is a return of its own rate with no market in it.</div>`
    );
  if (K.cashMonths != null)
    facts.push(
      `<div class="small" data-fid="cc:cash"><b>Emergency fund:</b> your cash covers ${K.cashMonths < 10 ? Math.round(K.cashMonths * 10) / 10 : Math.round(K.cashMonths)} ${K.cashMonths === 1 ? "month" : "months"} of your spending. Cash is what lets you wait out a drop with no sale.</div>`
    );
  const gaps = [
    K.cashMonths == null
      ? [
          K.spend > 0 ? "your cash" : "your spending",
          K.spend > 0 ? "sharp" : "tab",
          K.spend > 0 ? "cash" : "money",
          "Emergency fund",
        ]
      : null,
    K.hiDebt == null ? ["your debts", "sharp", "debt", "High-interest debt"] : null,
  ].filter(Boolean);
  gaps.forEach(g =>
    facts.push(
      `<div class="small" data-fid="cc:gap"><b>${g[3]}:</b> not known yet. It needs ${g[0]}.</div><button class="ghost slim" data-a="${g[1]}" data-v="${g[2]}" style="align-self:flex-start;min-height:44px">Add ${g[0]}</button>`
    )
  );
  let b =
    head("Plans and what-ifs", "Catch cards") +
    `<div class="small muted">More return always comes with something attached. Each card is one well-known way to reach for more, with the risk it carries and one question to answer first. A card does not tell you to do it or not to.</div>` +
    `<div class="tile stack" style="gap:4px" data-fid="cc:first"><div class="tiny muted">Before any extra return, from your own numbers</div>${
      facts.length
        ? facts.join("")
        : `<div class="small">Your cash and your debts are not known yet. Add them in My Money and they show here.</div>`
    }</div>` +
    (nMine
      ? `<div class="banner stack" style="gap:4px" data-fid="cc:mine"><b class="small">You tapped ${nMine} of ${K.n}.</b>` +
        (K.doing.length
          ? `<div class="small">You do: ${K.doing.map(k => esc(k.way)).join("; ")}. The risks you carry: ${K.doing.map(k => esc(k.risk.charAt(0).toLowerCase() + k.risk.slice(1))).join("; ")}.</div>`
          : "") +
        (K.thinking.length
          ? `<div class="small">You are thinking about: ${K.thinking.map(k => esc(k.way)).join("; ")}. Each card has one question to answer first.</div>`
          : "") +
        `</div>`
      : `<div class="tiny muted">Tap "I do this" or "Thinking about it" on a card, and the sheet lists the risks you carry.</div>`) +
    `<div class="chips" data-fid="cc:lists"><button class="chip sm ${f === "all" ? "on" : ""}" data-a="ccf" data-v="all" aria-pressed="${f === "all"}">All (${K.n})</button><button class="chip sm ${f === "mine" ? "on" : ""}" data-a="ccf" data-v="mine" aria-pressed="${f === "mine"}">Yours (${nMine})</button></div>` +
    (list.length
      ? `<div class="ulgrid">${list.map(ccCardView).join("")}</div>`
      : `<div class="tile small" data-fid="cc:none">You tapped no card yet. All has the ${K.n} cards.</div>`) +
    mathBox([
      "The cards carry no number: no rate, no return, no limit. The only numbers on this sheet are your own.",
      "Emergency fund in months: your cash divided by your spending for one month.",
      "High-interest debt: the debts you marked as high-interest, and the highest rate among them.",
      "Your taps change no number of your plan. They are kept with your game.",
    ]) +
    `<div class="tiny muted">Coaching and education, not investment advice. A card explains a risk. It does not move money and it names no product.</div>` +
    `<button class="ghost wide" data-a="close">Close</button>`;
  return b;
}
/* The rows of the spreadsheet of the plan: the two facts, and the cards the player tapped. */
function ccBook(c) {
  const K = ccOf(c),
    rows = [];
  if (K.cashMonths != null)
    rows.push(
      { id: "cc_cash", label: "Cash", v: K.cash },
      { id: "cc_spend", label: "Spending for one month", v: K.spend },
      {
        id: "cc_cash_months",
        label: "Emergency fund, in months of spending",
        v: K.cashMonths,
        f: "={cc_cash}/{cc_spend}",
        note: "Your cash divided by your spending for one month.",
      }
    );
  if (K.hiDebt > 0)
    rows.push({ id: "cc_hi_debt", label: "High-interest debt", v: K.hiDebt, note: "The debts you marked." });
  K.cards
    .filter(k => k.mine)
    .forEach(k =>
      rows.push({
        id: "cc_m_" + k.id.replace(/-/g, "_"),
        label: (k.mine === "do" ? "You do: " : "Thinking about: ") + k.way,
        v: k.risk,
        note: "Your tap. The risk it carries.",
      })
    );
  return { title: "Catch cards", rows };
}
if (typeof BOOK_PARTS !== "undefined" && BOOK_PARTS.indexOf(ccBook) < 0) BOOK_PARTS.push(ccBook);

kitScreen(
  "ccards",
  "Catch cards",
  "Each well-known way to reach for more return, with the risk it carries.",
  "One question to answer first, and the tool that shows it on your numbers."
);
Object.assign(ACT, {
  ccards: () => {
    W = { kind: "ccards", f: "all", o: {} };
    sheet(ccSheet);
  },
  ccf: t => {
    if (t.dataset.v !== "all" && t.dataset.v !== "mine") return;
    W.f = t.dataset.v;
    drawSheet();
  },
  ccmine: t => {
    const c = C(),
      id = t.dataset.k,
      v = t.dataset.v;
    if (!CC_CARDS.some(k => k[0] === id) || !CC_MINE.some(m => m[0] === v)) return;
    c.x = c.x || {};
    c.x.cc = c.x.cc || {};
    /* a second tap on the same answer takes it away */
    if (c.x.cc[id] === v) delete c.x.cc[id];
    else c.x.cc[id] = v;
    save();
    drawSheet();
  },
});
kitMenu("Catch cards", "ccards", "Each way to reach for more return, and the risk it carries", "guesses");
if (typeof MENU_GROUPS !== "undefined") {
  const grp = MENU_GROUPS.find(x => x[0] === "plans");
  if (grp && grp[3].indexOf("ccards") < 0)
    grp[3].splice(grp[3].indexOf("guesses") >= 0 ? grp[3].indexOf("guesses") + 1 : grp[3].length, 0, "ccards");
}
/* The math of this sheet uses neither rate of the engine: the last line of Show the math is left out. */
if (typeof AS_NO_RATES !== "undefined") AS_NO_RATES.ccards = true;
if (typeof MENU_WORDS !== "undefined")
  MENU_WORDS.ccards = "catch risk return yield leverage margin stock tip crypto bet concentration chase";
