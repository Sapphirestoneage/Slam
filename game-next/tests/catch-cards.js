/* ============================================================================
   SLAM the Game, test: tests/catch-cards.js
   PURPOSE     Examine Catch cards (run SLAM-GAME-ALL-1, order item 3): one card for each way to reach for
               more return, each with the risk it carries, one question and one tool of the game that
               exists; no figure on a card; the two facts from the player's own numbers, by hand; the taps
               "I do this" and "Thinking about it"; a profile with no numbers; the menu row, the
               spreadsheet rows, What's built.
   INPUT       The game scripts, loaded by harness.cjs in the order of index.html. One sample profile that
               this file makes.
   OUTPUT      One result for each chk() call. The harness prints each failed check.
   DEPENDS ON  tests/harness.cjs. Examines: features/catch.js, features/built.js.
   ========================================================================= */
{
  const n0 = G.chars.length,
    act0 = G.active,
    demo0 = G.demo,
    kai = Object.assign(newChar(), {
      name: "Kai",
      led: true,
      placed: true,
      age: 30,
      ret: 60,
      take: 4200,
      spend: 3600,
      inv: 20000,
      debt: 9000,
      match: "yes",
      spends: [{ k: "Home", amt: 3600, s: true }],
      cashes: [{ k: "Checking", amt: 5400, s: true }],
      debts: [{ k: "Credit card", amt: 9000, apr: 24, min: 220, high: true, s: true }],
    });
  G.demo = false;
  G.chars.push(kai);
  G.active = G.chars.length - 1;
  D = derive(kai);
  const text = h => (h || ov()).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");

  /* ---- the cards ---- */
  let K = ccOf(kai, D);
  chk("there are twelve cards, each with its own id", K.n === 12 && new Set(K.cards.map(k => k.id)).size === 12, K.n);
  chk(
    "each card has the way, what it offers, the risk, how it shows up and one question",
    K.cards.every(k => k.way && k.offer.length > 20 && k.risk && k.how.length > 40 && /\?$/.test(k.ask)),
    K.cards.filter(k => !/\?$/.test(k.ask)).map(k => k.id)
  );
  chk(
    "each card leads to a tool of the game that exists, by its menu name",
    K.cards.every(k => typeof ACT[k.tool] === "function" && MENU.some(m => m[1] === k.tool && m[0] === k.toolName)),
    K.cards.filter(k => !MENU.some(m => m[1] === k.tool && m[0] === k.toolName)).map(k => k.id + ":" + k.tool)
  );
  chk(
    "no card carries a figure: no digit, no percent, no dollar sign",
    CC_CARDS.every(k => !/[0-9%$]/.test(k.slice(1, 6).join(" "))),
    CC_CARDS.filter(k => /[0-9%$]/.test(k.slice(1, 6).join(" "))).map(k => k[0])
  );
  chk(
    "no card tells the player what to do: no you should, you must, avoid, stay away",
    CC_CARDS.every(
      k => !/\byou should\b|\byou must\b|\bavoid\b|\bstay away\b|\bdon't\b/i.test(k.slice(1, 6).join(" "))
    ),
    CC_CARDS.filter(k =>
      /\byou should\b|\byou must\b|\bavoid\b|\bstay away\b|\bdon't\b/i.test(k.slice(1, 6).join(" "))
    ).map(k => k[0])
  );

  /* ---- the two facts, by hand ---- */
  chk("by hand: cash 5,400 over spending 3,600 is 1.5 months", K.cashMonths === 1.5, K.cashMonths);
  chk("by hand: the high-interest debt is 9,000, its highest rate 24", K.hiDebt === 9000 && K.hiApr === 24);
  X("ccards");
  let h = ov();
  chk("the sheet opens on all the cards, clean", W.kind === "ccards" && W.f === "all" && clean(h), junk(h));
  chk("twelve cards on the sheet", (h.match(/data-fid="cc:card"/g) || []).length === 12);
  chk(
    "the two facts are on top, in the house words",
    /High-interest debt: \$9,000 at up to 24%/.test(text()) &&
      /Emergency fund: your cash covers 1\.5 months of your spending/.test(text()),
    text().slice(0, 700)
  );
  chk(
    "each card names its risk in its own box",
    (h.match(/data-fid="cc:risk"/g) || []).length === 12 && text().includes("One thing can sink it")
  );
  chk(
    "each card has a button to its tool",
    K.cards.every(k => h.includes(`data-a="${k.tool}"`) && text().includes("See it on your numbers: " + k.toolName))
  );
  chk(
    "the sheet says it explains and moves no money",
    /Coaching and education, not investment advice\./.test(text()) && /It does not move money/.test(text())
  );
  chk(
    "no verdict word, no long dash, no broken number",
    !/\bbad\b|mistake|wrong|failed|\bbehind\b|should have|reckless|foolish|gambl|\u2014|\bnan\b|undefined/i.test(
      text()
    ),
    text().match(/\bbad\b|mistake|wrong|failed|\bbehind\b|should have|reckless|foolish|gambl|\u2014|\bnan\b|undefined/i)
  );
  chk("Show the math has no line about growth: this sheet uses none", !/Assumes \d/.test(text()));
  chk("no red on the sheet", !/color:\s*(red|#f00|#ff0000|#e53|#d32|var\(--red\))/i.test(h));

  /* ---- the taps ---- */
  X("ccmine", "do", "one-company");
  X("ccmine", "think", "borrow");
  K = ccOf(kai);
  chk(
    "two taps: one way the player uses, one the player thinks about",
    kai.x.cc["one-company"] === "do" && kai.x.cc.borrow === "think" && K.doing.length === 1 && K.thinking.length === 1
  );
  chk(
    "the sheet lists the risk the player carries, and no verdict",
    /You tapped 2 of 12\./.test(text()) &&
      /You do: A lot of your money in one company\. The risks you carry: one thing can sink it\./.test(text()) &&
      /You are thinking about: Borrowing to invest\./.test(text()),
    text().slice(0, 900)
  );
  X("ccf", "mine");
  chk("Yours: the two cards only", W.f === "mine" && (ov().match(/data-fid="cc:card"/g) || []).length === 2);
  X("ccmine", "think", "one-company");
  chk("the other answer on the same card replaces the first", kai.x.cc["one-company"] === "think");
  X("ccmine", "think", "one-company");
  chk("a second tap on the same answer takes it away", !("one-company" in kai.x.cc) && ccOf(kai).thinking.length === 1);
  X("ccmine", "do", "no-such-card");
  X("ccmine", "love", "borrow");
  chk(
    "a card or an answer that does not exist keeps nothing",
    Object.keys(kai.x.cc).length === 1 && kai.x.cc.borrow === "think"
  );
  X("ccmine", "think", "borrow");
  chk("with no card tapped, Yours says so", /data-fid="cc:none"/.test(ov()), text().slice(0, 600));
  X("ccf", "nolist");
  chk("a list that does not exist changes nothing", W.f === "mine");
  chk(
    "a tap changes no number of the plan",
    kai.take === 4200 && kai.spend === 3600 && kai.ret === 60 && kai.inv === 20000
  );

  /* ---- the spreadsheet, the menu, What's built ---- */
  X("ccmine", "do", "rental-loan");
  const B = ccBook(kai),
    row = id => B.rows.find(r => r.id === id);
  chk(
    "the spreadsheet has the cash, the spending, the months as a formula, the debt and the tapped card",
    row("cc_cash").v === 5400 &&
      row("cc_spend").v === 3600 &&
      row("cc_cash_months").f === "={cc_cash}/{cc_spend}" &&
      row("cc_cash_months").v === 1.5 &&
      row("cc_hi_debt").v === 9000 &&
      row("cc_m_rental_loan").v === "One building, one loan, one tenant" &&
      B.rows.every(r => /^[a-z0-9_]+$/.test(r.id))
  );
  chk("the spreadsheet part is listed", BOOK_PARTS.includes(ccBook));
  const mrow = MENU.find(m => m[1] === "ccards");
  chk("the menu row is in Plans and what-ifs", !!mrow && MENU_GROUPS.find(g => g[0] === "plans")[3].includes("ccards"));
  chk(
    "find words: risk, return, leverage",
    ["risk", "return", "leverage"].every(w => MENU_WORDS.ccards.includes(w))
  );
  const wb = WB.find(r => r[1] === "Catch cards: the risk behind chasing extra return");
  chk(
    "What's built: the row is built, and its probe finds the parts",
    wb && wb[2] === "b" && wb[3]() === true,
    wb && wb[2]
  );
  closeSheet();

  /* ---- a profile with no numbers ---- */
  const nobody = newChar();
  nobody.spend = 0;
  G.chars.push(nobody);
  G.active = G.chars.length - 1;
  D = derive(nobody);
  const K0 = ccOf(nobody, D);
  X("ccards");
  chk("no spending: the months are not known, never zero", K0.cashMonths === null && K0.hiApr === null);
  chk(
    "no numbers: the sheet opens clean with the twelve cards",
    clean(ov()) && (ov().match(/data-fid="cc:card"/g) || []).length === 12 && !/data-fid="cc:cash"/.test(ov()),
    junk(ov())
  );
  chk("no numbers: no spreadsheet row for the months", !ccBook(nobody).rows.some(r => r.id === "cc_cash_months"));
  closeSheet();

  G.chars.length = n0;
  G.active = act0;
  G.demo = demo0;
  D = derive(C());
}
