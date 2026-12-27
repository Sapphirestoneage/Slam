/* ============================================================================
   SLAM the Game, test: tests/card-board.js
   PURPOSE     Examine A board of cards with a limit on how many are in play (run SLAM-GAME-ALL-1, order
               item 5): the cards are the steps of Next Steps; the columns; the limit and what happens at
               it; a card that waits is not in play; a step started on another screen can go over the
               limit and is only counted; the taps; the row on Next Steps; no verdict word.
   INPUT       The game scripts, loaded by harness.cjs in the order of index.html. The clock is pinned.
   OUTPUT      One result for each chk() call. The harness prints each failed check.
   DEPENDS ON  tests/harness.cjs. Examines: features/wipboard.js, screens/planner.js (planTab).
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
      take: 4200,
      spend: 3600,
      spends: [{ k: "Home", amt: 3600, s: true }],
      cashes: [{ k: "Checking", amt: 5400, s: true }],
    }),
    step = (id, st, more) =>
      Object.assign({ id, t: "Step " + id, a: "none", v: "", mins: 10, when: "2026-12-12", slot: "Any", st }, more),
    text = h => (h || ov()).replace(/<[^>]+>/g, " ").replace(/\s+/g, " "),
    st = id => kai.x.plan.find(p => p.id === id).st;
  G.demo = false;
  G.chars.push(kai);
  G.active = G.chars.length - 1;
  D = derive(kai);
  kai.x.plan = [
    step("a", "todo"),
    step("b", "todo"),
    step("c", "todo"),
    step("d", "todo"),
    step("w", "wait", { who: "The bank" }),
    step("x", "done", { doneOn: "2026-12-08" }),
    step("y", "done", { doneOn: "2026-12-09" }),
    step("z", "na", { doneOn: "2026-12-09" }),
  ];
  let B = wipOf(kai);
  chk("no limit set: 3", B.limit === 3 && B.room === 3 && B.over === 0);
  chk(
    "the columns by hand: 4 to do, none in play, 1 waits, 2 done, the last one finished first",
    B.todo.map(p => p.id).join() === "a,b,c,d" &&
      B.play.length === 0 &&
      B.wait.length === 1 &&
      B.done.map(p => p.id).join() === "y,x"
  );
  chk(
    "a step that does not apply is on no column",
    !JSON.stringify([B.todo, B.play, B.wait, B.done]).includes("Step z")
  );

  X("wipboard");
  let h = ov();
  chk("the board opens clean", W.kind === "wipboard" && clean(h), junk(h));
  chk(
    "four columns, each named",
    ["play", "todo", "wait", "done"].every(k => h.includes('data-col="' + k + '"')) && /0 of 3/.test(text())
  );
  X("wipgo", "a");
  X("wipgo", "b");
  X("wipgo", "w");
  chk(
    "three cards moved in, one of them back from waiting",
    st("a") === "doing" && st("b") === "doing" && st("w") === "doing"
  );
  X("wipgo", "c");
  chk(
    "at the limit: the fourth stays, and the board says what to do",
    st("c") === "todo" &&
      /3 cards are in play, and your limit is 3\. Finish one, or put one back, and this one can move in\./.test(text()),
    text().slice(0, 500)
  );
  X("wipback", "b");
  chk("put back: it is to do again, and there is room", st("b") === "todo" && wipOf(kai).room === 1 && !W.msg);
  X("wipgo", "c");
  chk("now it moves in", st("c") === "doing");
  X("wipdone", "a");
  chk(
    "done: finished today, first in Done",
    st("a") === "done" && kai.x.plan.find(p => p.id === "a").doneOn === todayISO() && wipOf(kai).done[0].id === "a"
  );
  chk("Next Steps shows the same step as done: the cards are not a copy", !plOpen(plFind(kai, "a")));

  X("wiplimit", "1");
  B = wipOf(kai);
  chk("a lower limit moves no card: 2 in play, 1 over", B.limit === 1 && B.play.length === 2 && B.over === 1);
  chk(
    "it is said as a count, with no verdict",
    /1 more than your limit\. Put one back, or raise the limit\./.test(text()) &&
      !/too many|behind|should have|mistake|failed|\u2014/i.test(text()),
    text().slice(0, 700)
  );
  X("wiplimit", "9");
  chk("a limit that is not offered changes nothing", wipLimit(kai) === 1);
  X("wipgo", "no-such-card");
  chk("a card that is not there changes nothing", !W.msg && wipOf(kai).play.length === 2);

  const r = wipOf(kai).ready;
  chk("steps from the path are offered, three at most", r.length > 0 && r.length <= 3, r.length);
  X("wipadd", r[0].id);
  chk(
    "Add puts it on To do, and it is not offered again",
    wipOf(kai).todo.some(p => p.t === r[0].t) && !wipOf(kai).ready.some(p => p.id === r[0].id)
  );
  closeSheet();

  chk(
    "Next Steps has the way to the board, with the count",
    /data-fid="wip:row"/.test(planTab()) && /2 of 1 in play/.test(text(planTab()))
  );
  chk(
    "an old save opens: no plan, no limit",
    (() => {
      const c = newChar();
      delete c.x;
      const O = wipOf(c);
      return O.limit === 3 && O.todo.length === 0 && O.play.length === 0 && wipBook(newChar()).rows.length === 0;
    })()
  );
  chk("the spreadsheet rows", wipBook(kai).rows.find(q => q.id === "wip_play").v === 2 && BOOK_PARTS.includes(wipBook));
  chk(
    "the menu row and its find words",
    MENU.some(m => m[1] === "wipboard") &&
      MENU_GROUPS.filter(g => g[3].includes("wipboard")).length === 1 &&
      menuFind("kanban", MENU).some(m => m[1] === "wipboard")
  );
  const wb = WB.find(q => q[1] === "A board of cards with a limit on how many are in play");
  chk("What's built: built, and its probe finds the parts", wb && wb[2] === "b" && wb[3]() === true);

  G.chars.length = n0;
  G.active = act0;
  G.demo = demo0;
  D = derive(C());
}
