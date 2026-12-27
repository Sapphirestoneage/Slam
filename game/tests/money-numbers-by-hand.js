/* ============================================================================
   SLAM the Game, test: tests/money-numbers-by-hand.js
   PURPOSE     Seven wrong money numbers that a play test found on Dec 27 2026, each with the hand sum:
               1. a debt that is paid off makes work optional sooner, never later (its payment is money left), with one
                  question when the game cannot know if the payment is still inside the spending;
               2. the payment given for all cards and loans together is the payment of the debts;
               3. the result of a move follows a new payment, rate, pension or loan at once;
               4. the 10% extra tax before 59 and a half is counted, and said on the open screen;
               5. the amount beside a date is the amount that date waits for;
               6. selling the home and renting waits for what the home costs now;
               7. a home loan is not "nothing owed", and a total that was given once is not added again.
   INPUT       The game scripts, loaded by harness.cjs in the order of index.html. Invented players.
   OUTPUT      One result for each chk() call. The harness prints each failed check.
   DEPENDS ON  tests/harness.cjs. Examines: core/engine-life.js, core/engine-profile.js, core/outtax.js,
               core/metrics.js, features/debts.js, owed.js, mycards.js, amounts.js, spiral.js, strat.js, cbtax.js,
               couldbe.js, results.js, coast.js, lifeline.js, trip.js, lifemap.js, cbhome.js.
   STATE       G is put back at the end.
   ========================================================================= */
{
  const G0 = clone(G),
    row = (k, amt, o) => Object.assign({ k, amt, s: true }, o),
    near = (a, b, e) => Math.abs(a - b) <= (e == null ? 1 : e),
    plain = h =>
      String(h)
        .replace(/<[^>]+>/g, " ")
        .replace(/&#39;/g, "'")
        .replace(/&amp;/g, "&")
        .replace(/\s+/g, " "),
    play = o => {
      const c = Object.assign(newChar(), { led: true, placed: true }, o);
      syncAll(c);
      G = { chars: [c], active: 0 };
      D = derive(c);
      save();
      return c;
    },
    ana = o =>
      play(
        Object.assign(
          {
            name: "Ana",
            age: 26,
            ret: 60,
            take: 3100,
            incs: [row("A main job", 3100)],
            spends: [row("Home", 1200), row("Food", 700), row("Fun and everything else", 1000)],
            cashes: [row("Checking", 1000)],
            invs: [],
            debts: [row("Credit card", 7800, { rate: 26, high: true, pay: 190 })],
          },
          o
        )
      ),
    at8 = c => goalSim(c).eraAt[8];
  ERRLOG.length = 0;

  /* ---- 1. THE CARD IS GONE. Ana takes home 3,100 and spends 2,900, and 190 of it goes to the card: 200 a month is left.
     Paid off today, by hand: 200 + 190 = 390 a month. The fund: 5.2 x 2,900 = 15,080, less the 1,000 there is: 14,080 /
     390 = 36.1, so month 37 (the last of it goes to investing). Then n months of 390 at 7% a year: at month 404, n = 367:
     390 x (1.07^(367 / 12) - 1) / 0.00565415 = 477,223, and the 350 that month 37 has left over is 2,772 by then: 479,995.
     The 190 is not needed once the card is gone (Dec 27 2026), so she needs 813,000 (2,710 x 12 / 4%) less her Social
     Security from 67 (1,490 a month): 477,841 at that age. With the card: month 423. So 19 months sooner. Before
     Dec 27 the run dropped the 190 with the card and gave a later month. */
  let c = ana();
  const with0 = at8(c);
  chk("Ana with the card: month 423", with0 === 423, with0);
  chk(
    "What each debt costs you: the card costs 19 months",
    near(owRows(c).rows[0].free, 19, 0),
    owRows(c).rows[0].free
  );
  const steps = [5000, 1000, 1, 0].map(a => {
    c.debts[0].amt = a;
    syncAll(c);
    return at8(c);
  });
  chk(
    "the less she owes the sooner it is, down to the last dollar: never later",
    [with0].concat(steps).every((m, i, L) => !i || m <= L[i - 1]),
    steps
  );
  chk("with the card gone work is optional in month 404", steps[3] === 404, steps);
  /* month 37 fills the fund and leaves 1,000 + 37 x 390 - 15,080 = 350 to invest first */
  const hand = n => (390 * (Math.pow(1.07, n / 12) - 1)) / RM + 350 * Math.pow(1.07, n / 12);
  chk(
    "the hand sum: 367 months of $390 reach what age 59.67 needs, and a month before they do not",
    hand(367) >= fiNeed(c, 26 + 404 / 12) && hand(366) < fiNeed(c, 26 + 403 / 12),
    [Math.round(hand(367)), Math.round(fiNeed(c, 26 + 404 / 12))]
  );
  chk("the fund is full in month 37", goalSim(c).eraAt[4] === 37, goalSim(c).eraAt[4]);
  chk(
    "Check the math twice agrees",
    vfyOf(c).list.every(x => x.ok),
    JSON.stringify(vfyOf(c).list.filter(x => !x.ok))
  );
  X("debtplan");
  chk(
    "the debt plan says the $190 is money left now, with a tap to say it is not so",
    /Credit card is gone, so the \$190 a month you paid on it is money left/.test(plain(ov())) &&
      /That money is not in what I spend/.test(plain(ov()))
  );
  /* the other fault: she types new spending after the card is gone. The game cannot know, so it asks once */
  c.spends[2].amt = 810;
  syncAll(c);
  save();
  render();
  chk(
    "spending changed after the payoff: one question on Home, with the amount and the line",
    /Is the \$190 a month you paid on Credit card still inside the \$810 a month of Fun and everything else\?/.test(
      plain(app())
    ),
    plain(app()).slice(0, 300)
  );
  const M390 = () => runDebts(c).reduce((a, x) => a + x.pay, 0);
  chk("until she answers, the $190 is not counted", M390() === 0);
  X("dbgone", "no", "d0");
  chk(
    "No: it stays out for good, and the question is gone",
    M390() === 0 && !/Is the \$190/.test(plain(app())) && !dbGone(c).length
  );
  c = ana();
  c.debts[0].amt = 0;
  syncAll(c);
  save();
  c.spends[0].amt = 1300;
  syncAll(c);
  save();
  chk("a change of another line asks nothing: the payment is in Fun and everything else", !dbGone(c)[0].ask);
  c.spends[2].amt = 1100;
  syncAll(c);
  save();
  X("dbgone", "yes", "d0");
  chk("Yes: the $190 is money left again", M390() === 190 && !dbGone(c)[0].ask);
  /* a debt taken off the list: it can be a payoff or a mistake, so the same question */
  c = ana();
  dbDrop(c, 0);
  syncAll(c);
  save();
  render();
  chk(
    "a debt that is removed asks the same question",
    /Is the \$190 a month you paid on Credit card/.test(plain(app()))
  );
  X("dbgone", "yes", "g0");
  chk("and Yes counts it", at8(c) === 404, at8(c));
  c = ana({ debts: [] });
  chk("a player who never had a debt has nothing extra", !runDebts(c).length && !/dbgone/.test(app()));
  c = ana({ debts: [row("Credit card", 0, { rate: 26, pay: 0 })] });
  chk("a card with nothing owed and no payment has nothing extra", !runDebts(c).length);

  /* ---- 2. ONE PAYMENT FOR ALL CARDS AND LOANS. $7,800 at 26%, 190 a month:
     -ln(1 - 7,800 x 0.0216667 / 190) / ln(1.0216667) = 2.2021 / 0.0214353 = 102.7, so month 103. At SLAM's guess, 247
     a month, it is 54. */
  const setup = amts => {
    const am = { "cards.n": { v: 1, cf: 3 }, "cards.carry": { v: 1, cf: 3 } };
    am["card.1.amt"] = { v: 7800, cf: 3 };
    am["card.1.rate"] = { v: "typed", n: 26, cf: 3 };
    const g = "s:" + amSlug("Fun and everything else"),
      j = AM_GROUPS.find(x => x[0] === "Fun and everything else")[3].findIndex(l =>
        /Card and loan payments/.test(l[0])
      );
    am[g + ":" + j] = { v: 190, cf: 3 };
    return amApply(Object.assign(newChar(), { led: true, debtKinds: [], accts: ["Checking"], am }, amts));
  };
  let o = setup();
  o.debts[0].rate = 26;
  o.debts[0].high = true;
  chk(
    "setup: the $190 for cards and loans is the payment of her one card",
    o.debts[0].pay === 190 && o.debts[0].paycf === 3
  );
  chk("and the debt plan runs on it: 103 months, not 54", dbMine(o).months === 103, dbMine(o).months);
  c = ana({ debts: [row("Credit card", 7800, { rate: 26, high: true })] });
  chk("with no payment given the plan runs on SLAM's guess: 54 months", dbMine(c).months === 54, dbMine(c).months);
  X("metric", "dti");
  X("knask", "debtPay");
  X("padopen", null, "ask_debtPay");
  W.o.ask_debtPay = 190;
  X("knans", "typed", "debtPay");
  chk("Put in yours on Debt-to-income: the plan follows, 103 months", dbMine(c).months === 103, dbMine(c).months);
  c = ana({
    debts: [
      row("Credit card", 6000, { rate: 24, high: true }),
      row("Credit card", 2000, { rate: 20, high: true }),
      row("Car loan", 9000, { rate: 5, pay: 250, paycf: 3 }),
    ],
  });
  dbSpread(c, 550, 3, true);
  chk(
    "two cards share what is left of the total, $300, and a payment that was given stays",
    near(c.debts[0].pay + c.debts[1].pay, 300, 0.02) && c.debts[2].pay === 250 && c.debts[0].pay > c.debts[1].pay,
    c.debts.map(x => x.pay)
  );
  chk(
    "a share is a guess: the debt plan still asks for it",
    dbStatus(c) === "Guess" && dbMissing(c.debts[0]).includes("payment")
  );
  dbSpread(c, 0, 3, true);
  chk("an answer of nothing leaves the payments as they were", near(c.debts[0].pay + c.debts[1].pay, 300, 0.02));

  /* ---- 3. THE RESULT OF A MOVE. The same move after a new payment, a pension, a rate or a loan: the same words as with
     nothing remembered. */
  const F = { save: 0, take: 700, equity: 0, once: 0 },
    fresh1 = p => {
      SGX.memo = {};
      return JSON.stringify(stgImpact(p, F, "full"));
    };
  c = ana({ invs: [row("Retirement plan at work", 20000)] });
  const was = JSON.stringify(stgImpact(c, F, "full")),
    says = (name, change) => {
      stgImpact(c, F, "full");
      change();
      const now = JSON.stringify(stgImpact(c, F, "full"));
      chk("a move's months follow " + name + " at once", now === fresh1(c), [now, fresh1(c)]);
      return now;
    };
  chk("a new payment does change this move", says("a new payment", () => (c.debts[0].pay = 500)) !== was);
  says("a new rate", () => (c.debts[0].rate = 9));
  says("a pension", () => (c.x.pension = { amt: 1500, age: 65 }));
  says("a home loan with an end", () => (c.x.home = { val: 300000, bal: 100000, pmt: 900, yrs: 10 }));
  says("the age to stop", () => (c.ret = 55));

  /* ---- 4. BEFORE 59 AND A HALF. 10% of the traditional money taken out: 32,200 a year is 3,220. From 54 to 59 and a half
     that is five years and a half: 17,710. */
  const early = a => otEarly(32200, a, OT_REF.early.rate, OT_REF.early.age);
  chk(
    "the extra tax by hand: $3,220 a year, half of it in the year of 59, nothing from 60",
    near(early(54), 3220, 0.001) && near(early(59), 1610, 0.001) && early(60) === 0
  );
  chk(
    "54 to 59 and a half: $17,710",
    near(
      [54, 55, 56, 57, 58, 59, 60].reduce((t, a) => t + early(a), 0),
      17710,
      0.01
    )
  );
  chk(
    "money moved to Roth is not taken out: no extra tax on it",
    cbTaxYear(32200, { age: 54 }, { filing: "joint" }).early === 0
  );
  chk(
    "the tax of that year has it: $3,220 with no income tax",
    near(cbTaxYear(32200, { age: 54, pre: 32200 }, { filing: "joint" }).tax, 3220, 0.01),
    cbTaxYear(32200, { age: 54, pre: 32200 }, { filing: "joint" })
  );
  c = play({
    name: "Ben",
    age: 41,
    ret: 55,
    rel: "Married",
    take: 11000,
    invest: "Every month",
    incs: [row("A main job", 11000)],
    spends: [row("Home", 3000), row("Fun and everything else", 2000)],
    cashes: [row("Savings", 40000)],
    invs: [
      row("Retirement plan at work", 180000),
      row("Other investments", 80000),
      row("IRA or Roth IRA", 50000, { nick: "Roth IRA" }),
    ],
    debts: [],
    x: { taxv: { filing: { v: "joint", cf: 3 }, state: { v: "", cf: 3 } } },
  });
  cbOpen("taxplan");
  const P = cbTaxPlan(c),
    Y = cbTaxYears(c, P.best ? P.best.fill : null),
    firstY = Y.rows[0];
  chk("Ben stops before 59 and a half", Y.stop < 59, Y.stop);
  chk(
    "each year before 59 and a half: the extra tax is 10% of the traditional money taken, and it is in the year's tax",
    Y.rows.every(
      r => near(r.early, r.pre * 0.1 * Math.min(1, Math.max(0, 59.5 - r.age)), 0.01) && r.wtax >= r.early - 0.01
    )
  );
  chk(
    "the parts of the tax still add up to all of it",
    near(Y.parts.trad + Y.parts.early + Y.parts.gains + Y.parts.ss, Y.taxTotal, 0.5),
    Y.parts
  );
  if (P.applies && firstY.pre > 0) {
    const h = plain(cbTaxEarlyLine(Y));
    chk(
      "the plan says it on the open screen, with the amount of the first year",
      /Before 59 and a half, that money has a 10% extra tax/.test(h) &&
        h.includes(cbM(Y.early.first)) &&
        /data-fid="cbtax:early"/.test(ov()),
      h
    );
  }
  chk(
    "the math names the rule and its source",
    /IRS Topic 558/.test(cbEarlyRule()) && /at? ?55 or later/.test(cbEarlyRule())
  );
  chk("nobody is told that this money has no federal tax at all", !/no federal tax on it/.test(plain(ov())));

  /* ---- 5. THE AMOUNT BESIDE A DATE. The money the plan holds that month reaches this amount, and the number for today is
     another one. */
  const W0 = workOptional(c),
    FI = stGame(c).list.find(s => s.key === "FI");
  chk("the amount of the FI date is not the number for today", Math.abs(W0.need - derive(c).fi) > 1000, [
    W0.need,
    derive(c).fi,
  ]);
  chk(
    "the status keeps today's number, and has the amount of its date",
    FI.value === derive(c).fi && near(FI.then, W0.need, 0.01)
  );
  const amt = money(Math.round(W0.need));
  chk("Here's where you stand > FI date: the pair belongs together", rsLead(c).math.join(" ").includes(amt));
  chk(
    "Years to freedom: the math has the amount of the date",
    knMetrics(c, derive(c))
      .find(m => m.id === "yearsfi")
      .math.join(" ")
      .includes(amt)
  );
  chk(
    "the FIRE status: the last line has the amount and the month",
    FI.math[FI.math.length - 1].includes(amt) && FI.math[FI.math.length - 1].includes(FI.when)
  );
  X("lifeline");
  chk("the timeline shows it beside the date", plain(ov() + app()).includes(amt + " invested"), amt);
  const co = stGame(c).list.find(s => s.key === "Coast");
  if (co.months > 0)
    chk(
      "Coast: the Coast number of that month, by hand today's times 1.07 to the years",
      near(co.then, derive(c).coastNum * Math.pow(1.07, co.months / 12), 0.5)
    );

  /* ---- 6. SELL AND RENT, with what the home costs now left open. Worth 650,000: 611,000 is left. Rent 2,500 a month is
     30,000 a year more; what the home costs, 700 a month, stops: 8,400 less. Net 21,600. */
  c = play({
    name: "Dee",
    age: 55,
    home: "Owning",
    take: 6000,
    incs: [row("A main job", 6000)],
    spends: [row("Home", 4000)],
    cashes: [row("Savings", 24000)],
    invs: [row("Retirement plan at work", 500000)],
    x: {
      done: { homebal: "Nothing, it's paid off", homeval: "x" },
      home: { val: 650000, bal: 0, pmt: 0, yrs: 0, valcf: 3 },
    },
  });
  c.x.hl = { what: { v: "rent", cf: 3 }, at: { v: 65, cf: 3 }, rent: { v: 2500, cf: 3 }, paid: { v: 500000, cf: 3 } };
  let H = cbHomeOf(c);
  chk(
    "with that amount open nothing is counted, and it is named as the one thing missing",
    H.param === null && H.missing.length === 1 && /what the home costs you a month now/.test(H.missing[0]),
    H.missing
  );
  cbOpen("later");
  X("cbhome");
  X("oqclose");
  chk(
    "the screen says one amount is missing, with a tap, and shows no drop and no Exact",
    /One amount is missing: what the home costs you a month now/.test(plain(ov())) &&
      /data-a="oqopen" data-v="cbhome" data-k="run"/.test(ov()) &&
      !/The drop for you/.test(plain(ov()))
  );
  X("oqopen", "cbhome", "run");
  chk("the tap opens that question", oqNow() && oqNow().x.k === "run");
  X("oqtype");
  W.o.oq = 700;
  X("oqput");
  H = cbHomeOf(c);
  chk("with $700: rent 30,000 more, 8,400 less a year", H.param.more === 30000 && H.param.less === 8400, H.param);
  hlPut(c, "run", 0, 3);
  chk("an answer of $0 is an answer", cbHomeOf(c).ready === true && cbHomeOf(c).param.less === 0);

  /* ---- 7. SETUP. A home loan of 100,000 and no other debt; and 310,000 given as the total invested. */
  o = Object.assign(newChar(), {
    led: true,
    x: { home: { val: 0, bal: 100000, pmt: 0, yrs: 0, balcf: 3 } },
    debts: [],
  });
  const N = spNumber("D", o, derive(o));
  chk(
    "the round about debts shows the home loan, not $0 and nothing owed",
    N.big === "$100,000" && N.what === "Your home loan" && !N.none && N.v === 0,
    N
  );
  chk(
    "and its line says where the loan is kept",
    /home loan/.test(spConnect("D", o, derive(o), spRoute(o, derive(o)))) &&
      !/Nothing owed/.test(spConnect("D", o, derive(o), spRoute(o, derive(o))) + spCoach("D", o, derive(o)))
  );
  const carry = () => {
      const b = Object.assign(newChar(), {
        led: true,
        accts: ["Checking", "Retirement plan at work", "IRA or Roth IRA", "Other investments"],
        iraPick: ["Roth IRA"],
        invs: [{ k: "Retirement plan at work", amt: 310000, s: true, cf: 2 }],
        x: { cb: { a: { inv: { v: 310000 } } } },
      });
      amCarryInv(b);
      return b;
    },
    sum = p => (p.invs || []).reduce((t, x) => t + x.amt, 0),
    say = (b, nm, v) => {
      amRecordTest(b, "a:" + amSlug(nm), { v, cf: 3, lab: money(v) });
      return amApply(clone(b));
    };
  /* the same as a tap on an answer (amRecord), without the sheet */
  function amRecordTest(b, id, a) {
    b.am[id] = a;
    amCarryRest(b);
  }
  o = carry();
  chk("the quick total by itself: $310,000 in the first account", sum(amApply(clone(o))) === 310000);
  say(o, "Roth IRA", 50000);
  let p = say(o, "Other investments", 80000);
  chk("a Roth IRA of $50,000 and $80,000 elsewhere: the total stays $310,000, not $440,000", sum(p) === 310000, p.invs);
  chk("the first account holds the rest: $180,000", p.invs.find(x => x.k === "Retirement plan at work").amt === 180000);
  chk(
    "and its answer says so",
    /\$180,000, the rest of your \$310,000/.test(o.am["a:" + amSlug("401(k) or work plan")].lab),
    o.am["a:" + amSlug("401(k) or work plan")].lab
  );
  p = say(o, "Other investments", 60000);
  chk(
    "a changed answer counts from the total again: $200,000",
    p.invs.find(x => x.k === "Retirement plan at work").amt === 200000
  );
  p = say(o, "Other investments", 400000);
  chk(
    "when the others are more than the total, the first account is asked again and holds no made-up amount",
    !o.am["a:" + amSlug("401(k) or work plan")] && !p.invs.some(x => x.k === "Retirement plan at work")
  );

  chk("no error was reported", ERRLOG.length === 0, JSON.stringify(ERRLOG.slice(0, 2)));
  G = clone(G0);
  D = derive(C());
  closeSheet();
}
