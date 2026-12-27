/* ============================================================================
   SLAM the Game, test: tests/advice-that-fits-you-now.js
   PURPOSE     Examine Advice that fits you now, and advice to unlearn (run SLAM-GAME-ALL-1, order item 3):
               every rule of the web app's list is on the sheet, where a rule falls is what fwTranslate
               returns, the rule to unlearn follows the player's step, the lists, the taps "I follow
               this", a profile with no numbers, the menu row, the spreadsheet rows, What's built.
   INPUT       The game scripts, loaded by harness.cjs in the order of index.html. One sample profile that
               this file makes.
   OUTPUT      One result for each chk() call. The harness prints each failed check.
   DEPENDS ON  tests/harness.cjs. Examines: features/unlearn.js, core/frameworks.js, features/canon.js,
               features/built.js.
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
      debts: [{ k: "Credit card", amt: 9000, apr: 24, rate: 24, min: 220, high: true, s: true }],
    });
  G.demo = false;
  G.chars.push(kai);
  G.active = G.chars.length - 1;
  D = derive(kai);
  const text = h => (h || ov()).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");

  /* ---- the list is the web app's, and the sorting is fwTranslate ---- */
  let U = ulOf(kai);
  const S = fwStepOf(kai),
    T = fwTranslate(S.step, FW_UNLEARN, FW_ORDER);
  chk(
    "the game knows the step of the next dollar",
    U.ready && U.step === S.step && U.head === FW_STEP_HEAD[S.step],
    U.step
  );
  chk(
    "high-interest debt with the match in: the step is Pay off high-interest debt",
    U.head === "Pay off high-interest debt",
    U.head
  );
  chk("every rule of the list is a row", U.rows.length === FW_UNLEARN.length && U.n.all === FW_UNLEARN.length);
  chk(
    "where a rule falls is what fwTranslate returns",
    U.n.now === T.now.length &&
      U.n.before === T.before.length &&
      U.n.later === T.later.length &&
      T.now.every(e => U.rows.find(r => r.id === e.id).where === "now") &&
      T.later.every(e => U.rows.find(r => r.id === e.id).where === "later")
  );
  chk("every rule falls on one of the three lists", U.n.now + U.n.before + U.n.later === U.n.all);
  chk(
    "the rule to unlearn is the one fwTranslate gives",
    !!T.unlearn && U.unlearn && U.unlearn.id === T.unlearn.id,
    U.unlearn && U.unlearn.id
  );
  chk(
    "a rule's steps are named in the order of the steps",
    ulSteps(["3", "1"]).join("|") === "Stop going backwards|Pay off high-interest debt" && ulSteps(["zz"]).length === 0
  );
  chk(
    "by hand: the rule of the mortgage fits at Make work optional and stops fitting at Prepay retirement",
    (r => r.fits.join() === "Make work optional" && r.stops.join() === "Prepay retirement" && r.where === "later")(
      U.rows.find(r => r.id === "pay-off-the-mortgage-first")
    )
  );
  chk(
    "by hand: Save $1,000 first fits at step 1, which is passed",
    U.rows.find(r => r.id === "save-a-thousand-first").where === "before"
  );

  /* ---- the sheet ---- */
  X("unlearn");
  let h = ov();
  chk("the sheet opens on the rules that fit now", W.kind === "unlearn" && W.f === "now" && clean(h), junk(h));
  chk(
    "the step and the era are next to each other",
    /data-fid="ul:step">Pay off high-interest debt</.test(h) && text().includes("Your era: " + eraName(D)),
    text().slice(0, 500)
  );
  chk(
    "the rule to unlearn at this step is on top, with its line",
    /data-fid="ul:unlearn"/.test(h) && text().includes(U.unlearn.advice) && text().includes(U.unlearn.line.slice(0, 40))
  );
  chk(
    "the list shows its rules only",
    (h.match(/data-fid="ul:rule"/g) || []).length === U.n.now,
    (h.match(/data-fid="ul:rule"/g) || []).length
  );
  chk(
    "each list says how many it holds",
    text().includes("Fits you now (" + U.n.now + ")") && text().includes("All (" + U.n.all + ")")
  );
  X("ulf", "all");
  h = ov();
  chk(
    "All: every rule, each with where it fits",
    (h.match(/data-fid="ul:rule"/g) || []).length === FW_UNLEARN.length &&
      (h.match(/<b>Fits at:<\/b>/g) || []).length === FW_UNLEARN.length
  );
  chk(
    "a rule with a step where it stops fitting says so",
    (h.match(/<b>To unlearn at:<\/b>/g) || []).length === U.rows.filter(r => r.stops.length).length
  );
  chk(
    "each rule that stops fitting at this step is marked on its own card",
    (h.match(/data-fid="ul:nowline"/g) || []).length === 3 && U.unlearns.length === 3
  );
  chk(
    "the eleven steps in order, with the player's marked",
    /The 11 steps in order/.test(text()) && /Pay off high-interest debt \(you are here\)/.test(text())
  );
  chk(
    "no verdict word, no long dash, no broken number",
    !/\bbad\b|mistake|wrong|failed|behind|should have|\u2014|NaN|undefined/i.test(text()),
    text().match(/\bbad\b|mistake|wrong|failed|behind|should have|\u2014|NaN|undefined/i)
  );
  X("ulf", "nolist");
  chk("a list that does not exist changes nothing", W.f === "all");

  /* ---- the rules the player follows ---- */
  X("ulmine", "pay-off-the-mortgage-first");
  X("ulmine", T.now[0].id);
  U = ulOf(kai);
  chk(
    "two taps: two rules kept, one of them fits now",
    kai.x.ul["pay-off-the-mortgage-first"] === true && U.mine === 2 && U.mineNow === 1 && U.mineOther.length === 1
  );
  chk(
    "the sheet says it in words",
    /You follow 2 of these\. 1 fits your step now\. 1 fits another step/.test(text()),
    text().slice(0, 900)
  );
  chk("a rule whose step is ahead says so, with no verdict", /Its step is still ahead of you\./.test(text()));
  X("ulmine", "pay-off-the-mortgage-first");
  chk("a second tap takes it away", !kai.x.ul["pay-off-the-mortgage-first"] && ulOf(kai).mine === 1);
  X("ulmine", "no-such-rule");
  chk("a rule that is not on the list keeps nothing", Object.keys(kai.x.ul).length === 1);
  chk("a tap changes no number of the plan", kai.take === 4200 && kai.spend === 3600 && kai.ret === 60);

  /* ---- several rules stop fitting at one step (sitting 3, minors 21 and 22) ---- */
  const hand = FW_UNLEARN.filter(e => e.showAt.includes("3")).map(e => e.id);
  U = ulOf(kai);
  h = ov();
  chk(
    "by hand: three rules stop fitting at Pay off high-interest debt, and the top shows each one",
    hand.length === 3 &&
      hand.every(id => U.unlearns.some(r => r.id === id) && h.includes('data-unlearn="' + id + '"')) &&
      /3 rules stop fitting at your step\./.test(text()),
    hand.join()
  );
  X("ulmine", "renting-is-throwing-money-away");
  U = ulOf(kai);
  h = ov();
  chk(
    "following one of them says so on its card, at the top and in the count",
    /You follow it, and it stops fitting at the step you are on\./.test(text(h)) &&
      U.unlearns[0].id === "renting-is-throwing-money-away" &&
      /\(you follow this\)/.test(text(h)) &&
      /1 stops fitting at the step you are on\./.test(text(h)),
    text(h).slice(0, 1200)
  );
  X("ulmine", "renting-is-throwing-money-away");
  chk(
    "the words that are changed are in the list",
    Object.keys(UL_OWN).every(id => FW_UNLEARN.find(e => e.id === id).line.includes(UL_OWN[id][0]))
  );
  chk(
    "the player's own rate, 24%, and no 25%",
    U.rows.find(r => r.id === "die-with-zero").line.includes("With a debt at 24%") &&
      U.rows.find(r => r.id === "save-a-thousand-first").line.includes("the 24% that debt charges") &&
      !/25%/.test(JSON.stringify(U.rows)),
    JSON.stringify(U.rows).match(/.{40}25%/)
  );
  kai.debts[0].rate = null;
  const Un = ulOf(kai);
  chk(
    "no rate given: words, and no number",
    ulRate(kai) === null &&
      !/(?!8%)\b\d+%/.test(
        Un.rows.find(r => r.id === "die-with-zero").line + Un.rows.find(r => r.id === "save-a-thousand-first").line
      )
  );
  kai.debts[0].rate = 24;
  chk(
    "each other % in a line is a rule of the plan, not an example of a person",
    FW_UNLEARN.every(e =>
      (ulLine(kai, e).match(/[\d.]+( to \d+)?%/g) || []).every(x => ["24%", "50 to 100%", "8%"].includes(x))
    ),
    FW_UNLEARN.map(e => ulLine(kai, e).match(/[\d.]+( to \d+)?%/g)).join()
  );

  /* ---- the step moves, the rule to unlearn follows ---- */
  kai.debts = [];
  kai.debt = 0;
  D = derive(kai);
  const U2 = ulOf(kai),
    T2 = fwTranslate(fwStepOf(kai).step, FW_UNLEARN, FW_ORDER);
  chk("with the debt gone the step is the next one", U2.head === "Build your job-loss fund", U2.head);
  chk(
    "and the rule to unlearn is the one of that step",
    U2.unlearn && T2.unlearn && U2.unlearn.id === T2.unlearn.id && U2.unlearn.id !== U.unlearn.id,
    U2.unlearn && U2.unlearn.id
  );
  chk(
    "the rule about debt now fits a step that is passed",
    U2.rows.find(r => r.id === "no-investing-until-debt-free").where === "before"
  );

  /* ---- the spreadsheet, the menu, What's built ---- */
  const B = ulBook(kai);
  chk(
    "the spreadsheet has the step, the counts, the rule to unlearn and the rule the player follows",
    B.rows.some(r => r.id === "ul_step" && r.v === U2.head) &&
      B.rows.some(r => r.id === "ul_unlearn") &&
      B.rows.filter(r => /^ul_m_/.test(r.id)).length === 1 &&
      B.rows.every(r => /^[a-z0-9_]+$/.test(r.id))
  );
  const mrow = MENU.find(m => m[1] === "unlearn");
  chk("the menu row is in Learn", !!mrow && MENU_GROUPS.find(g => g[0] === "learn")[3].includes("unlearn"));
  chk(
    "find words: advice, rules, unlearn",
    ["advice", "rules", "unlearn"].every(w => MENU_WORDS.unlearn.includes(w))
  );
  const row = WB.find(r => r[1] === "Advice that fits you now, and advice to unlearn");
  chk(
    "What's built: the row is built, and its probe finds the parts",
    row && row[2] === "b" && row[3]() === true,
    row && row[2]
  );
  closeSheet();

  /* ---- a profile with no numbers ---- */
  const nobody = newChar();
  G.chars.push(nobody);
  G.active = G.chars.length - 1;
  D = derive(nobody);
  const U0 = ulOf(nobody);
  X("unlearn");
  chk(
    "no numbers: the sheet opens, clean, and says what it needs or shows a step",
    clean(ov()) && (U0.ready ? /data-fid="ul:step"/.test(ov()) : /data-fid="ul:empty"/.test(ov())),
    junk(ov())
  );
  closeSheet();

  G.chars.length = n0;
  G.active = act0;
  G.demo = demo0;
  D = derive(C());
}
