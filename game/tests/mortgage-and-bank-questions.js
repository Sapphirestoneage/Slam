/* ============================================================================
   SLAM the Game, test: tests/mortgage-and-bank-questions.js
   PURPOSE     Examine three questions that the rounds got on 2026-12-13: the mortgage (how much is left,
               and its rate) in the round of the debts, the bank of a card that is paid in full each
               month, and the bank of a checking or savings account.
   INPUT       The game scripts, loaded by harness.cjs in the order of index.html.
   OUTPUT      One result for each chk() call. The harness prints each failed check.
   DEPENDS ON  tests/harness.cjs. Examines: features/amounts.js (amSteps, amApply, amFullCards,
               amAcctSummary).
   ========================================================================= */
{
  const mkW = o => ({
      kind: "setup",
      step: 10,
      o: Object.assign(
        { debtKinds: [], accts: [], incKinds: [], live: [], am: {}, debts: [], cashes: [], invs: [] },
        o
      ),
    }),
    ids = (w, p) => amSteps(w, p).map(s => s.id);

  /* THE MORTGAGE */
  let w = mkW({ mort: false });
  chk("with no mortgage, the round of the debts has no mortgage question", !ids(w, 10).some(i => /^mort\./.test(i)));
  w = mkW({ mort: true });
  chk(
    "with a mortgage, it asks how much is left and the rate",
    ids(w, 10).join() === "mort.amt,mort.rate",
    ids(w, 10).join()
  );
  const st = amSteps(w, 10);
  chk(
    "the amount is ranges, and the rate is the rate question with I know it",
    st[0].t === "rng" && st[0].rk === "mort" && st[1].t === "rate"
  );
  chk(
    "the ranges go from under $100k to $500k and more",
    AM_RNG.mort.length === 5 && AM_RNG.mort[0][0] === "Under $100k" && AM_RNG.mort[4][0] === "$500k+"
  );
  w.o.am["mort.amt"] = { v: 275000, lab: "$200k to $350k", cf: 2, rg: [200000, 350000] };
  w.o.am["mort.rate"] = { v: 6.25, n: 6.25, lab: "6.25%", cf: 3 };
  let P = amApply(clone(w.o));
  chk(
    "the answers go to the home of the game: what is left, its range, the exact rate",
    P.x.home.bal === 275000 &&
      P.x.home.balrg.join() === "200000,350000" &&
      P.x.home.rate === 6.25 &&
      P.x.home.balcf === 2,
    JSON.stringify(P.x.home)
  );
  chk(
    "the mortgage is not a row of the debts, so net worth does not show a loan with no home",
    !(P.debts || []).some(x => /mortgage/i.test(x.k))
  );
  chk("the later question about the mortgage balance counts as answered", P.x.done.homebal === "275000");
  w.o.am["mort.rate"] = { v: "lo", lab: "Less than 8%", cf: 2 };
  P = amApply(clone(w.o));
  chk(
    "a rate by a tap keeps the band, with no made-up number",
    P.x.home.rateBand === "Less than 8%" && P.x.home.rate == null
  );
  w.o.am["mort.rate"] = { v: "dk", lab: "I'm not sure", cf: 0 };
  chk("not sure keeps no rate", amApply(clone(w.o)).x.home.rate == null && amApply(clone(w.o)).x.home.rateBand == null);

  /* A CARD THAT IS PAID IN FULL */
  w = mkW({ debtKinds: [CARD_K] });
  w.o.am["cards.n"] = { v: 3, lab: "3", cf: 2 };
  w.o.am["cards.carry"] = { v: 1, lab: "1", cf: 2 };
  chk(
    "3 cards with 1 balance: 2 cards are paid in full",
    amFullCards(w.o)
      .map(f => f.i)
      .join() === "2,3"
  );
  const idc = ids(w, 10);
  chk(
    "each card paid in full gets one question: its bank",
    idc.includes("full.2.iss") &&
      idc.includes("full.3.iss") &&
      !idc.includes("full.1.iss") &&
      !idc.includes("full.2.amt"),
    idc.join()
  );
  chk(
    "the card with a balance still gets its bank, amount and rate",
    ["card.1.iss", "card.1.amt", "card.1.rate"].every(i => idc.includes(i))
  );
  w.o.am["full.2.iss"] = { v: "Chase", lab: "Chase", cf: 2 };
  w.o.am["full.3.iss"] = { v: "skip", lab: "I'm not sure", cf: 2 };
  P = amApply(clone(w.o));
  const full = P.debts.filter(x => x.card && x.card.full === "Yes");
  chk(
    "the bank is kept on the card, and the card owes $0",
    full.length === 2 && full[0].card.iss === "Chase" && full[0].amt === 0 && full[1].card.iss == null,
    JSON.stringify(full.map(x => x.card))
  );
  w.o.am["cards.carry"] = { v: 3, lab: "All 3", cf: 2 };
  chk("with a balance on each card, no card is asked as paid in full", amFullCards(w.o).length === 0);

  /* THE BANK OF A CASH ACCOUNT */
  w = mkW({ accts: ["Checking", "Savings", "Cash at home", "HSA"] });
  w.step = 11;
  const ida = ids(w, 11);
  chk(
    "checking and savings each ask the bank, after the amount",
    ida.indexOf("a:checking") + 1 === ida.indexOf("b:checking") && ida.includes("b:savings"),
    ida.join()
  );
  chk(
    "cash at home and an investment account do not ask a bank",
    !ida.includes("b:cash-at-home") && !ida.some(i => /^b:hsa/.test(i)),
    ida.join()
  );
  w.o.am["a:checking"] = { v: 1500, lab: "$1k to $2k", cf: 2, rg: [1000, 2000] };
  w.o.am["b:checking"] = { v: "Chase", lab: "Chase", cf: 2 };
  w.o.am["a:savings"] = { v: 4000, lab: "4,000", cf: 3 };
  w.o.am["b:savings"] = { v: "Chase", lab: "Chase", cf: 2 };
  P = amApply(clone(w.o));
  const ck = P.cashes.find(x => x.k === "Checking"),
    sv = P.cashes.find(x => x.k === "Savings");
  chk(
    "the row keeps the bank and is named by it",
    ck.bank === "Chase" && ck.nick === "Chase checking" && sv.nick === "Chase savings" && ck.amt === 1500
  );
  const sum = amAcctSummary(w);
  chk(
    "the summary groups the cash by bank",
    sum.includes("Chase: checking $1,500, savings $4,000") && sum.includes("Cash: $5,500"),
    sum.replace(/<[^>]+>/g, " ").slice(0, 200)
  );
  w.o.am["b:savings"] = { v: "skip", lab: "I'm not sure", cf: 2 };
  P = amApply(clone(w.o));
  chk("not sure keeps no bank", P.cashes.find(x => x.k === "Savings").bank == null);
  chk(
    "the list of banks is names only, with a credit union and another bank",
    AM_BANKS.includes("A credit union") && AM_BANKS.includes("Another bank") && AM_BANKS.length === 10
  );
}
