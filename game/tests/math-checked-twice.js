/* ============================================================================
   SLAM the Game, test: tests/math-checked-twice.js
   PURPOSE     Examine the second engine inside the game (run SLAM-GAME-ALL-1, group 3): it agrees with the game
               over the sample players and made-up ones; it finds a slip when a function of the game is made
               wrong; what it cannot check is said; an unknown is not a zero.
   INPUT       The game scripts, loaded by harness.cjs in the order of index.html. sampleChars().
   OUTPUT      One result for each chk() call. The harness prints each failed check.
   DEPENDS ON  tests/harness.cjs. Examines: features/mathcheck.js, core/engine-life.js, core/engine-derive.js.
   ========================================================================= */
{
  const n0 = G.chars.length,
    act0 = G.active,
    demo0 = G.demo,
    text = h => (h || ov()).replace(/<[^>]+>/g, " ").replace(/\s+/g, " "),
    mk = o =>
      Object.assign(newChar(), { led: true, placed: true, age: 30, ret: 60, take: 5000, spend: 3500, goals: [] }, o),
    A = mk({
      name: "A",
      x: { ss: 0 },
      cashes: [{ k: "Checking", amt: 400, s: true }],
      invs: [{ k: "IRA or Roth IRA", amt: 9000, s: true }],
      debts: [{ k: "Credit card", amt: 8000, rate: 24, high: true, s: true }],
    }),
    B = mk({
      name: "B",
      age: 45,
      take: 9000,
      spend: 5000,
      x: { pen: { amt: 1500, age: 62 } },
      cashes: [{ k: "Savings", amt: 60000, s: true }],
      invs: [{ k: "Retirement plan at work", amt: 300000, s: true }],
      debts: [],
    }),
    E = mk({
      name: "E",
      x: { home: { val: 300000, bal: 200000, pmt: 1200, yrs: 20 } },
      cashes: [{ k: "Checking", amt: 9000, s: true }],
      invs: [],
      debts: [],
    }),
    L = sampleChars("2026-12-27").concat([A, B, E]);
  G.demo = false;
  L.forEach(c => syncAll(c));
  L.forEach(c => {
    const M = vfyOf(c);
    chk(
      "the two ways agree: " + c.name,
      M.apart === 0 && M.list.length >= 2,
      M.list
        .filter(x => !x.ok)
        .map(x => x.id + " " + x.a + " " + x.b)
        .join(" | ") +
        " n" +
        M.list.length
    );
  });
  const ids = c =>
    vfyOf(c)
      .list.map(x => x.id)
      .join();
  chk("a plan with a card and no goals: all five are checked", ids(A) === "nw,fi,coast,debt,opt", ids(A));
  chk(
    "Social Security and a pension: the number is replayed year by year to 67",
    vfyReplay(B, derive(B).fi).years === 22
  );
  chk(
    "a payment that ends: the time is not checked, and it says why",
    !/opt/.test(ids(E)) && vfyOf(E).skip.some(s => /a payment that ends/.test(s.why))
  );
  /* by hand: 1,000 a month for 12 months with no growth is 12,000; 100 at 10% for 2 periods is 121 */
  chk("the growth formula by hand", vfyFv(0, 1000, 0, 12) === 12000 && Math.abs(vfyFv(100, 0, 0.1, 2) - 121) < 1e-9);
  /* it must find a slip: a number 2% too high in the plan */
  const d1 = derive(A).fi;
  chk(
    "a retirement number that is 2% off is found",
    (P => Math.abs(P.left - P.want) > d1 * 0.001)(vfyReplay(B, derive(B).fi * 1.02))
  );
  G.chars.push(A);
  G.active = G.chars.length - 1;
  D = derive(A);
  A.debts.push({ k: "Forgotten", amt: 5000, rate: 5, s: true }); /* the totals are not synced: a slip */
  chk("a total that does not match its lines is found", vfyOf(A).apart === 1 && vfyOf(A).list[0].ok === false);
  X("mathcheck");
  chk(
    "the screen shows the two answers and says they are apart",
    clean(ov()) && /4 of 5 agree/.test(text()) && /Apart/.test(text()),
    junk(ov())
  );
  chk(
    "the slip is in the log",
    ERRLOG.some(e => /mathcheck\.js/.test(e.where))
  );
  ERRLOG.length = 0;
  A.debts.pop();
  syncAll(A);
  X("mathcheck");
  chk(
    "all agree: said once, with what it cannot tell",
    /All 5 agree/.test(text()) && /checks the math, not the future/.test(text()) && !/\u2014|probab/i.test(text())
  );
  closeSheet();
  const zed = Object.assign(newChar(), { name: "Zed", led: false, take: 0, spend: 0, inv: 0, debt: 0 });
  chk(
    "nothing known: nothing is checked and nothing breaks",
    vfyOf(zed).list.length === 0 && vfyOf(zed).skip.length >= 2,
    ids(zed)
  );
  chk("the menu row", MENU.some(m => m[1] === "mathcheck") && menuFind("verify", MENU).some(m => m[1] === "mathcheck"));
  const wb = WB.find(q => q[1] === "A second engine checking the math inside the game");
  chk("What's built: built, and its probe finds the parts", wb && wb[2] === "b" && wb[3]() === true);
  G.chars.length = n0;
  G.active = act0;
  G.demo = demo0;
  D = derive(C());
}
