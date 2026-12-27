/* ============================================================================
   SLAM the Game, test: tests/small-wins.js
   PURPOSE     Examine Small wins: one sitting (run SLAM-GAME-ALL-1, order item 4): each fix is one of
               Quick wins and no name is written again; what the game sees, with the reason in the
               player's own answers; the batch (the seen ones first, up to five); the batch of a day is
               kept; a tick here is the tick of Quick wins; the amounts by hand; no tap is "not known
               yet", never zero; a new batch; all ticked; each tool exists; no verdict word; the card for
               Home; the menu row, the spreadsheet rows, What's built.
   INPUT       The game scripts, loaded by harness.cjs in the order of index.html. Sample profiles that
               this file makes. The clock is pinned.
   OUTPUT      One result for each chk() call. The harness prints each failed check.
   DEPENDS ON  tests/harness.cjs. Examines: features/wins.js, features/canon.js (the ticks),
               features/built.js.
   ========================================================================= */
{
  pinClock("2026-12-10T15:00:00Z");
  const n0 = G.chars.length,
    act0 = G.active,
    demo0 = G.demo,
    kai = Object.assign(newChar(), {
      name: "Kai",
      led: true,
      placed: true,
      age: 30,
      ret: 60,
      work: "Full-time job",
      take: 4200,
      spend: 3600,
      payKnown: false,
      spends: [
        { k: "Home", amt: 3200, s: true },
        { k: "Bills and subscriptions", amt: 400, s: true },
      ],
      cashes: [
        { k: "Checking", amt: 2000, s: true },
        { k: "Savings", amt: 3400, s: true },
      ],
      debts: [{ k: "Credit card", amt: 9000, apr: 24, min: 220, high: true, s: true }],
      invs: [],
    });
  kai.prot = { car: "Yes", renters: "No" };
  kai.sharp = { low: true, match: true, tax: true };
  G.demo = false;
  G.chars.push(kai);
  G.active = G.chars.length - 1;
  D = derive(kai);
  const text = h => (h || ov()).replace(/<[^>]+>/g, " ").replace(/\s+/g, " "),
    src = require("fs").readFileSync(GAME_DIR + "features/wins.js", "utf8");

  /* ---- the list is the list of Quick wins ---- */
  let all = swSeen(kai);
  chk(
    "each fix is one of Quick wins, in its order",
    all.length === FW_WINS.length && all.every((x, i) => x.id === FW_WINS[i][0] && x.n === FW_WINS[i][1])
  );
  chk(
    "the feature file writes no name of a fix again, and each fix has what the game looks at",
    !FW_WINS.some(w => src.includes(w[1])) && FW_WINS.every(w => SW_SEE[w[0]])
  );
  chk(
    "each tool of a fix is an action of the game",
    all.every(x => typeof ACT[x.tool[0]] === "function" && x.tool[2])
  );

  /* ---- what the game sees ---- */
  const by = id => swSeen(kai).find(x => x.id === id);
  chk(
    "seen: car insurance, from the answer",
    by("insure").seen && by("insure").why === "You said you have car insurance."
  );
  chk(
    "seen: the line for bills and subscriptions, with its amount",
    by("subs").why === "Your spending has a line for bills and subscriptions: $400 a month." &&
      by("phone").seen &&
      by("net").seen
  );
  chk(
    "seen: a savings account that is not marked high-yield",
    by("hysa").why === "Your savings is not marked as high-yield."
  );
  chk(
    "seen: a balance on a high-interest debt",
    by("apr").why === "You have a balance on credit card, a high-interest debt."
  );
  chk("seen: an employer and a W-4", by("w4").seen);
  chk("not seen: the match is the player's own number already", by("match").seen === false);
  chk("not seen: no payday, no investments", by("auto").seen === false && by("fees").seen === false);
  chk(
    "not seen for anyone: selling a thing, a library card",
    by("sell").seen === false && by("library").seen === false
  );
  kai.cashes[1].hy = "Yes";
  chk("a savings account marked high-yield: the fix is not seen", by("hysa").seen === false);
  delete kai.cashes[1].hy;

  /* ---- the batch ---- */
  chk(
    "the pick: the open fixes the game can see first, in the list's order, up to five",
    SW_SIZE === 5 && swPick(kai).join() === "insure,phone,net,subs,hysa",
    swPick(kai).join()
  );
  chk("before the sheet opens nothing is kept", !kai.x.sw && swOf(kai).kept === false);
  X("smallwins");
  let h = ov();
  chk(
    "the sheet opens clean with five fixes, and the batch of the day is kept",
    W.kind === "smallwins" &&
      clean(h) &&
      (h.match(/data-win="/g) || []).length === 5 &&
      kai.x.sw.at === "2026-12-10" &&
      kai.x.sw.ids.join() === "insure,phone,net,subs,hysa",
    junk(h)
  );
  chk(
    "each fix has a button to tick and a button to its tool",
    (h.match(/data-a="fwwin"/g) || []).length === 5 &&
      /data-a="cover"[^>]*>Open: Insurance needs/.test(h) &&
      /data-a="sharp" data-v="cash"[^>]*>Open: Cash you can reach/.test(h)
  );
  chk(
    "nothing done: 0 of 5, and the amount is not known yet, not $0",
    /0 of 5 done in this batch\./.test(text()) &&
      /Saved a month: not known yet ?\./.test(text()) &&
      !/\$0\b/.test(text())
  );
  chk(
    "the top amount is read from the list of Quick wins",
    swOf(kai).top === Math.max(...FW_WIN_SAVES) &&
      text().includes("stop at " + money(Math.max(...FW_WIN_SAVES)) + " a month")
  );
  chk(
    "it counts what is open on the whole list and what the game can see",
    /12 still open on the whole list\. The game can see a reason of yours for 7 of them\./.test(text()),
    text().slice(-700)
  );
  X("fwwin", "subs");
  chk(
    "a tick here is the tick of Quick wins",
    kai.x.fw.wins.subs && !!kai.x.fw.wins.subs.done && fwWinsOf(kai).done === 1 && swOf(kai).done === 1
  );
  chk(
    "ticked with no amount: still not known yet, and it asks for the tap",
    /1 of 5 done in this batch\./.test(text()) &&
      /Saved a month: not known yet ?\. 1 done with no amount: tap what each saved\./.test(text()) &&
      (ov().match(/data-a="fwsave"/g) || []).length === FW_WIN_SAVES.length
  );
  X("fwsave", 25, "subs");
  X("fwwin", "hysa");
  X("fwsave", 10, "hysa");
  let S = swOf(kai);
  chk(
    "by hand: 25 + 10 = 35 a month, 420 a year",
    S.month === 35 && S.year === 420 && /Saved a month: \$35 , \$420 a year\./.test(text()),
    text().slice(200, 600)
  );
  X("fwwin", "insure");
  X("fwsave", 0, "insure");
  chk(
    "a tap on Nothing is a known amount of nothing",
    swOf(kai).month === 35 && swOf(kai).unpriced === 0 && swOf(kai).done === 3
  );
  chk(
    "the ticked fixes stay in the batch of the day",
    swOf(kai)
      .batch.map(x => x.id)
      .join() === "insure,phone,net,subs,hysa"
  );
  X("fwwin", "sell");
  chk(
    "a tick on a fix outside the batch does not count in the batch",
    swOf(kai).done === 3 && fwWinsOf(kai).done === 4
  );
  X("fwwin", "sell");
  X("swnew");
  S = swOf(kai);
  chk(
    "A new batch: the open ones only, the seen ones first",
    S.batch.map(x => x.id).join() === "phone,net,apr,w4,auto" && S.done === 0 && S.month === null,
    S.batch.map(x => x.id).join()
  );
  chk(
    "a fix the game sees no reason for says so",
    /The game sees no reason of yours for this one\. It is here because it is open on the list\./.test(text())
  );
  pinClock("2026-12-11T15:00:00Z");
  chk(
    "the next day: a new pick, the old batch is not used",
    swOf(kai).kept === false && swOf(kai).today === "2026-12-11"
  );
  chk(
    "no verdict word, no long dash, no broken number",
    !/\bbad\b|\bgood\b|mistake|wrong|failed|\bbehind\b|should|must|wasted|lazy|\u2014|\bNaN\b|undefined/i.test(text()),
    text().match(/\bbad\b|\bgood\b|mistake|wrong|failed|\bbehind\b|should|must|wasted|lazy|\u2014|\bNaN\b|undefined/i)
  );
  chk(
    "Show the math has no line about growth",
    !/Assumes \d/.test(text()) && /Each amount is your own tap/.test(text())
  );
  chk("a tick changes no number of the plan", kai.take === 4200 && kai.spend === 3600);

  /* ---- the card for Home, the spreadsheet, the menu, What's built ---- */
  pinClock("2026-12-10T15:00:00Z");
  kai.x.sw = { at: "2026-12-10", ids: ["insure", "phone", "net", "subs", "hysa"] };
  const card = swHomeCard(kai);
  chk(
    "the card for Home: the count, the next open fix, the amount, the way to the sheet",
    /data-sec="home-wins"/.test(card) &&
      /3 of 5/.test(text(card)) &&
      text(card).includes("Next: " + FW_WINS.find(w => w[0] === "phone")[1]) &&
      /Saved a month: \$35/.test(text(card)) &&
      /data-a="smallwins"/.test(card),
    text(card)
  );
  chk(
    "the card is on the list of Arrange Home",
    arrCards().some(x => x[0] === "wins")
  );
  const B = swBook(kai);
  chk(
    "the spreadsheet has each fix of the batch and the sum as a formula",
    B.rows.length === 6 &&
      B.rows.find(r => r.id === "sw_subs").v === 25 &&
      B.rows.find(r => r.id === "sw_phone").v === "" &&
      B.rows.find(r => r.id === "sw_month").v === 35 &&
      B.rows.find(r => r.id === "sw_month").f === "={sw_insure}+{sw_subs}+{sw_hysa}" &&
      BOOK_PARTS.includes(swBook)
  );
  chk(
    "the menu row is right after Quick wins",
    (i => i >= 0 && MENU[i + 1][1] === "smallwins")(MENU.findIndex(m => m[1] === "fwwins"))
  );
  chk(
    "find words: small, batch, fixes",
    ["small", "batch", "fixes"].every(w => MENU_WORDS.smallwins.includes(w))
  );
  const wb = WB.find(r => r[1] === "Small wins: the under-$100 fixes, batched");
  chk(
    "What's built: the row is built, and its probe finds the parts",
    wb && wb[2] === "b" && wb[3]() === true,
    wb && wb[2]
  );

  /* ---- all ticked ---- */
  FW_WINS.forEach(w => {
    kai.x.fw.wins[w[0]] = kai.x.fw.wins[w[0]] || { done: "2026-12-10", save: null };
  });
  delete kai.x.sw;
  X("smallwins");
  chk(
    "all ticked: no batch, said plainly, and no button for a new batch",
    clean(ov()) &&
      /data-fid="sw:none"/.test(ov()) &&
      /Each fix on the list of Quick wins is ticked/.test(text()) &&
      !/data-a="swnew"/.test(ov()) &&
      swBook(kai).rows.length === 0,
    junk(ov())
  );
  chk("all ticked: the card for Home says so", /all ticked/.test(text(swHomeCard(kai))));
  closeSheet();

  /* ---- a profile with no answers ---- */
  const nobody = newChar();
  nobody.take = 0;
  nobody.spend = 0;
  nobody.work = "Student";
  G.chars.push(nobody);
  G.active = G.chars.length - 1;
  D = derive(nobody);
  X("smallwins");
  chk(
    "no answers: the sheet opens clean with a batch of five, each says the game sees no reason",
    clean(ov()) && swOf(nobody).batch.length === 5 && swOf(nobody).batch.every(x => !x.seen) && !/\$0\b/.test(text()),
    junk(ov())
  );
  closeSheet();

  G.chars.length = n0;
  G.active = act0;
  G.demo = demo0;
  D = derive(C());
}
