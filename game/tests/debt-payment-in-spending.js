/* ============================================================================
   SLAM the Game, test: tests/debt-payment-in-spending.js
   PURPOSE     Examine one rule (Dec 27 2026): what a player pays on debts now is a part of what they spend. The plan
               run gives each debt that payment every month, and when a debt is gone, its payment is money left. Two
               plans worked out by hand (one card; a card and a car loan), a player with only a total, and many
               made-up players: the debt at 8% or more is never gone later than in the debt plan at today's
               payments, a plan with no debt does not move, and a payment can only bring a date closer. The rule is
               said at each question about spending and in Show the math of each date, and the two debt dates
               stand side by side.
   INPUT       The game scripts, loaded by harness.cjs in the order of index.html. Invented players.
   OUTPUT      One result for each chk() call. The harness prints each failed check.
   DEPENDS ON  tests/harness.cjs. Examines: core/engine-life.js (runDebts, dbStep, goalSim, eraDates, runDebtWords),
               core/engine-kinds.js (DEBT_IN_SPEND), core/engine-shapes.js, features/mathcheck.js, lifemap.js,
               spiral.js, trip.js, lifeline.js, paths.js, results.js, coast.js, ages.js, life.js, hello.js, ask.js,
               amounts.js, couldbe.js, session.js, import.js, screens/ui-someday.js.
   ========================================================================= */
{
  const n0 = G.chars.length,
    act0 = G.active,
    demo0 = G.demo,
    tab0 = tab,
    row = (k, amt, o) => Object.assign({ k, amt, s: true }, o),
    plain = h =>
      String(h)
        .replace(/<[^>]+>/g, " ")
        .replace(/&#39;/g, "'")
        .replace(/&amp;/g, "&")
        .replace(/\s+/g, " "),
    make = o => {
      const c = Object.assign(newChar(), { led: true, placed: true }, o);
      syncAll(c);
      return c;
    },
    play = c => {
      if (!G.chars.includes(c)) G.chars.push(c);
      G.active = G.chars.indexOf(c);
      D = derive(c);
      return c;
    },
    /* one month of growth, as the engine has it: 1.07 to the power 1/12 */
    put = (a, months) => (a * (Math.pow(1.07, months / 12) - 1)) / RM;
  G.demo = false;
  ERRLOG.length = 0;

  /* ---- 1. ANA: one card, $7,800 at 26%, and she pays $190 a month. She takes home 3,100 and spends 2,900, and the 190
     is inside the 2,900. By hand:
     the first $1,000: 5 months of $200. The card in those months, at 26 / 12 = 2.1667% a month and 190 paid:
       7,800 x 1.113131 - 190 x 5.22142 = 8,682.4 - 992.1 = 7,690.4
     then 190 + 200 = $390 a month: -ln(1 - 7,690.4 x 0.0216667 / 390) / ln(1.0216667) = 0.557297 / 0.0214353 = 26.0,
       so the card is gone in month 31 (her debt plan at $190 alone: 103)
     the fund: 5.2 months x 2,900 = 15,080, less the 1,000 there is: 14,080 / 390 = 36.1, so month 68
     then 390 a month is invested. Once the card is gone its 190 is not needed (the owner's yes, Dec 27 2026), so her
       number is 2,710 x 12 / 4% = 813,000 less Social Security: 1,489.50 a month from 67. At month 427 that is 359 months:
       390 x (1.07^(359 / 12) - 1) / 0.00565415 = 453,100, and at 61.58 she needs 813,000 - 446,850 / 1.04^5.42 = 451,700.
       A month before: 450,200 of 452,900. Age 26 + 427 / 12 = 61.6. (With the 190 counted for life: month 440.)
     Before the rule the run paid the card from the $200 alone: month 137, the fund in month 208, and no age at all. */
  const ana = play(
      make({
        name: "Ana",
        age: 26,
        ret: 60,
        take: 3100,
        spends: [row("Home", 2900)],
        cashes: [],
        invs: [],
        debts: [row("Credit card", 7800, { rate: 26, high: true, pay: 190 })],
      })
    ),
    A = goalSim(ana);
  chk(
    "Ana: $200 a month is left, and $190 goes to the card inside her spending",
    A.M === 200 && dbMine(ana).paying === 190
  );
  chk("Ana by hand: the first $1,000 in month 5", A.eraAt[1] === 5, A.eraAt[1]);
  chk("Ana by hand: the card is gone in month 31", A.debtAt === 31 && A.eraAt[3] === 31, [A.debtAt, A.eraAt[3]]);
  chk("Ana by hand: her emergency fund is full in month 68", A.eraAt[4] === 68, A.eraAt[4]);
  chk(
    "Ana by hand: work is optional in month 427, age 61.6",
    A.eraAt[8] === 427 && workOptional(ana).at === 62 && Math.abs(workOptional(ana).age - 61.58) < 0.01,
    workOptional(ana)
  );
  chk(
    "Ana by hand: 359 months of $390 are her number at that age, within half a percent",
    Math.abs(put(390, 359) / workOptional(ana).need - 1) < 0.005,
    [Math.round(put(390, 359)), Math.round(workOptional(ana).need)]
  );
  chk("Ana: her debt plan keeps its own date at $190 a month, 103 months", dbMine(ana).months === 103);

  /* ---- 2. THE COUPLE: a card of $2,500 at 21% (they pay 200) and a car loan of $12,000 at 6% (320). They take home
     8,200 and spend 6,400 with both payments in it. By hand:
     month 1: 2,500 x 1.0175 - 200 - 1,800 left = 543.75. Month 2: 553.27 - 200 = 353.27, paid from the 1,800: the card is
       gone in month 2, and 1,446.73 goes to cash
     from month 3 there is 1,800 + 200 = $2,000 a month. The fund: 7 x 6,400 = 44,800, less 22,000 + 1,446.73 = 21,353.27:
       10.7 months more, month 13
     the car loan ends after -ln(1 - 60 / 320) / ln(1.005) = 41.6 months: from month 43 there is $320 a month more
     at month 229: 90,000 x 1.07^19.08 = 327,328; 2,000 a month for 216 months = 841,836; 320 a month for 187 months
       = 105,840: 1,275,004. Neither payment is needed by then (the owner's yes, Dec 27 2026), so their number at 54.08 is
       5,880 x 12 / 4% = 1,764,000 less Social Security (2,700.75 a month from 67), 810,200 / 1.04^12.92 = 488,200: 1,275,800.
       (With both payments counted for life: month 243.)
     Before the rule: the fund in month 15 and work optional at 57.0. */
  const duo = play(
      make({
        name: "Dee and Lee",
        age: 35,
        ret: 62,
        take: 8200,
        rel: "Married",
        spends: [row("Home", 6400)],
        cashes: [row("Savings", 22000)],
        invs: [row("401(k)", 90000)],
        debts: [
          row("Credit card", 2500, { rate: 21, high: true, pay: 200 }),
          row("Car loan", 12000, { rate: 6, pay: 320 }),
        ],
      })
    ),
    B = goalSim(duo),
    sum = 90000 * Math.pow(1.07, 229 / 12) + put(2000, 216) + put(320, 187);
  chk("the couple by hand: the card is gone in month 2", B.debtAt === 2 && B.eraAt[3] === 2, B.debtAt);
  chk("the couple by hand: the emergency fund is full in month 13", B.eraAt[4] === 13, B.eraAt[4]);
  chk(
    "the couple by hand: work is optional in month 229, age 54.1",
    B.eraAt[8] === 229 && workOptional(duo).at === 54,
    [B.eraAt[8], workOptional(duo).age]
  );
  chk(
    "the couple by hand: the three piles make their number, within half a percent",
    Math.abs(sum / workOptional(duo).need - 1) < 0.005,
    [Math.round(sum), Math.round(workOptional(duo).need)]
  );
  chk(
    "the car loan at 6% gets its own payment only, and frees it when it ends: with no such payment the age is later",
    goalSim(make(Object.assign(clone(duo), { debts: [duo.debts[0], row("Car loan", 12000, { rate: 6, pay: 0 })] })))
      .eraAt[8] > 229
  );

  /* ---- 2b. THE NUMBER ITSELF (the owner's yes, Dec 27 2026): a debt payment counts until its debt is gone. With no
     Social Security, 2,000 a month of spending and a car loan of $2,400 at no interest, 200 a month: 12 months. By hand:
     1,800 x 12 / 4% = 540,000, and one year of 2,400 at 4%: 2,400 / 1.04 = 2,307.69. So 542,307.69; it was 600,000. */
  const carl = o =>
      make(
        Object.assign(
          {
            name: "Carl",
            age: 40,
            ret: 60,
            take: 2500,
            spends: [row("Getting around", 200), row("Home", 1800)],
            cashes: [row("Savings", 30000)],
            invs: [],
            debts: [row("Car loan", 2400, { rate: 0, pay: 200 })],
            x: { ss: 0 },
          },
          o
        )
      ),
    numb = o => derive(carl(o)).fi;
  chk("Carl by hand: $542,307.69", Math.abs(numb({}) - 542307.69) < 0.01, numb({}));
  chk(
    "a debt that is paid off with its payment still in the spending: $540,000",
    (() => {
      const c = carl({});
      dbKeep(c);
      c.debts[0].amt = 0;
      syncAll(c);
      return Math.abs(derive(c).fi - 540000) < 0.01;
    })()
  );
  const stays = { debts: [row("Credit card", 20000, { rate: 26, high: true, pay: 190 })] };
  chk(
    "a payment that does not end its debt counts for good, and the words say so",
    Math.abs(numb(stays) - 600000) < 0.01 &&
      /for good, because today's payment does not end/.test(runDebtWords(carl(stays))),
    [numb(stays), runDebtWords(carl(stays))]
  );
  chk(
    "needs only: a card payment sits in the fun, which is out already, so it does not come off twice",
    Math.abs(
      fiNeed(carl({ debts: [row("Credit card", 500, { rate: 20, high: true, pay: 100 })] }), 40, {
        passive: 200,
        lean: true,
      }) - 540000
    ) < 0.01
  );
  {
    /* found by the second engine: a costly debt with no payment of its own takes the payments of the ones that are gone,
       so all of it is gone later. No interest: 1,200 at 100 a month and 600 at 0 a month: the first ends in month 12, the
       100 clears the second in 6 more, and both ways the 100 a month ends when its own debt does, in month 12 */
    const two = carl({
        debts: [
          row("Medical bills", 600, { rate: 0, high: true, pay: 0 }),
          row("Card", 1200, { rate: 0, high: true, pay: 100 }),
        ],
      }),
      E = debtEnds(two);
    chk(
      "a debt with a $0 payment is stepped with the rest",
      E.length === 1 && E[0].amt === 100 && E[0].yrs === 1,
      JSON.stringify(E)
    );
  }
  chk("Show the math says it", /only until each debt is gone/.test(runDebtWords(carl({}))));

  /* ---- 3. ONLY A TOTAL: $9,000 at the guess of 20%. The smallest card payment: 150 of interest + 90 = $240, inside
     "Fun and everything else" (15% of 3,600 = 540). By hand: 600 left + 240 = 840 a month:
     -ln(1 - 9,000 x 0.0166667 / 840) / ln(1.0166667) = 0.196710 / 0.0165293 = 11.9: month 12 (before: 600 a month, 18). */
  const tot = Object.assign(newChar(), { placed: true, take: 4200, spend: 3600, debt: 9000, high: "yes" }),
    pays = o => runDebts(Object.assign(clone(tot), o))[0].pay;
  chk("only a total: the smallest card payment, $240", runDebts(tot).length === 1 && pays({}) === 240, pays({}));
  chk("only a total, by hand: gone in month 12", goalSim(tot).debtAt === 12, goalSim(tot).debtAt);
  chk(
    "never more than the part of spending that can hold it: 15% of 1,000",
    pays({ spend: 1000 }) === 150,
    pays({ spend: 1000 })
  );
  chk("with family that part is 25%", pays({ spend: 900, home: "With family" }) === 225);
  chk("at least $25 on a small balance", pays({ debt: 700 }) === 25, pays({ debt: 700 }));
  chk("no high-interest debt: nothing is owed in the run", !runDebts(Object.assign(clone(tot), { high: "no" })).length);

  /* ---- 4. NO DEBT, NO CHANGE. The months before the rule, from the run of Dec 26 2026. ---- */
  const cora = make({
    name: "Cora",
    age: 61,
    ret: 66,
    take: 6200,
    spends: [row("Home", 4400)],
    cashes: [row("Savings", 40000)],
    invs: [row("401(k)", 640000)],
    debts: [],
  });
  chk(
    "Cora has no debt: the fund in month 8 and work optional in month 16, as before",
    goalSim(cora).eraAt[4] === 8 && workOptional(cora).mo === 16
  );
  const clear = Object.assign(clone(tot), { high: "no", debt: 0 });
  chk("only a total, no debt: month 382, as before", workOptional(clear).mo === 382, workOptional(clear).mo);
  chk("a plan with no debt has no line about debts", runDebtWords(cora) === "" && runDebtWords(clear) === "");

  /* ---- 5. MANY MADE-UP PLAYERS ---- */
  let s = 20261227;
  const rnd = () => {
      s |= 0;
      s = (s + 0x6d2b79f5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
    pick = a => a[Math.floor(rnd() * a.length)],
    usd = (lo, hi) => Math.round(Math.exp(Math.log(lo) + rnd() * (Math.log(hi) - Math.log(lo)))),
    late = [],
    slower = [],
    apart = [];
  let withDebt = 0,
    both = 0;
  for (let i = 0; i < 500; i++) {
    const age = 18 + Math.floor(rnd() * 45),
      take = usd(1500, 15000),
      debts = Array.from({ length: 1 + Math.floor(rnd() * 4) }, () => {
        const rate = pick([0, 3.9, 5, 7.9, 9, 14, 18.9, 24, 30]);
        return row(pick(["Credit card balance", "Car loan", "Student loans", "Personal loan"]), usd(200, 40000), {
          rate,
          high: rate >= 8,
          pay: rnd() < 0.8 ? usd(25, 900) : undefined,
        });
      }),
      c = make({
        age,
        ret: Math.max(age, 50 + Math.floor(rnd() * 20)),
        take,
        spends: [row("Home", Math.round(take * (0.4 + rnd() * 0.6)))],
        cashes: rnd() < 0.7 ? [row("Savings", usd(10, 60000))] : [],
        invs: rnd() < 0.7 ? [row("401(k)", usd(100, 400000))] : [],
        debts,
        x: { dplan: pick([undefined, { order: "snowball", extra: 0 }, { order: "avalanche", extra: 150 }]) },
      }),
      S = goalSim(c),
      P = dbPlan(c, (c.x.dplan && c.x.dplan.order) || "avalanche", 0),
      off = P.debts.filter(x => x.high).map(x => x.off),
      plan = off.includes(null) ? null : Math.max(0, ...off),
      /* the run as it was: no payment goes to a debt out of the spending */
      none = clone(c),
      two = vfyPhases(c),
      mo = workOptional(c).mo;
    none.debts.forEach(x => (x.pay = 0));
    const N = goalSim(none);
    if (plan) withDebt++;
    if (plan != null && (S.debtAt == null || S.debtAt > plan)) late.push([i, S.debtAt, plan]);
    for (const e of [1, 3, 4, 6, 7, 8])
      if (N.eraAt[e] != null && (S.eraAt[e] == null || S.eraAt[e] > N.eraAt[e]))
        slower.push([i, e, S.eraAt[e], N.eraAt[e]]);
    if (mo > 0 && two && two.mo != null) {
      both++;
      /* two: a debt ends on a whole month in the run, and inside a month in the formulas; now it moves the number too */
      if (Math.abs(mo - two.mo) > 2) apart.push([i, mo, two.mo]);
    } else if (mo > 0 !== !!(two && two.mo != null) && two) apart.push([i, mo, two && two.mo]);
  }
  chk(
    "the debt at 8% or more is never gone later than in the debt plan at today's payments (" + withDebt + " plans)",
    withDebt > 200 && !late.length,
    late.slice(0, 5)
  );
  chk("a payment only brings a date closer: no era comes later with it", !slower.length, slower.slice(0, 5));
  chk(
    "the second way, by formulas, gives the same month within two (" + both + " plans)",
    both > 200 && !apart.length,
    apart.slice(0, 5)
  );

  /* ---- 6. MORE GOES OUT THAN COMES IN: the gap is borrowed, and the freed payment closes it ---- */
  const gap = make({
    age: 30,
    ret: 65,
    take: 3000,
    spends: [row("Home", 3100)],
    cashes: [row("Savings", 2000)],
    invs: [],
    debts: [row("Credit card", 1500, { rate: 24, high: true, pay: 300 })],
  });
  /* by hand: the card at 2% a month and 300 paid: -ln(1 - 30 / 300) / ln(1.02) = 5.3: gone in month 6. Cash falls by 100 a
     month and there is 2,000: it lasts until then. From month 7 there is 3,000 - 3,100 + 300 = $200 a month. */
  chk(
    "a short month: the card is gone in month 6, and the cash lasts",
    goalSim(gap).debtAt === 6 && goalSim(gap).runway === null,
    [goalSim(gap).debtAt, goalSim(gap).runway]
  );
  chk("after it money is left, so the plan has an age", workOptional(gap).mo > 0, workOptional(gap).mo);
  /* a one-time cost of exactly the money left of a month does not stop the run (found by the second engine) */
  const once = make({
    age: 40,
    ret: 65,
    take: 3000,
    spends: [row("Home", 1000)],
    cashes: [row("Savings", 1500)],
    invs: [],
    debts: [],
  });
  chk("a one-time cost of one month of saving: the run goes on", goalSim(once, { once: 2000 }).eraAt[8] > 0);

  /* ---- 7. THE OTHER RUNS ---- */
  const tp = pathsAll(ana, { fast: true }).list.money;
  chk(
    "Two paths pays the card with the same payment: gone and the cushion full in month 68",
    tp.oxyAt === 68,
    tp.oxyAt
  );
  const R = spRoute(ana, derive(ana)).stops,
    at = i => (R.find(x => x.i === i) || {}).m;
  chk("the route has the run's months: 5, 31 and 68", at(1) === 5 && at(3) === 31 && at(4) === 68, [
    at(1),
    at(3),
    at(4),
  ]);

  /* ---- 8. THE RULE IN WORDS, at each question about spending ---- */
  const says = t => t.includes("Count what you pay on debts now");
  chk("one sentence, kept in one place", DEBT_IN_SPEND === "Count what you pay on debts now.");
  chk(
    "the last spending line",
    says(SPEND_ONE["Fun and everything else"]) && /car payment/i.test(SPEND_ONE["Fun and everything else"])
  );
  chk("the four quick questions", says(CB_QS.find(x => x.id === "spend").h));
  play(ana);
  ana.spends = [row("Home", 1700), row("Fun and everything else", 1200, { s: false })];
  X("sharp", "spend");
  chk("Sharpen: spending", says(plain(ov())), plain(ov()).slice(0, 300));
  X("close");
  chk(
    "the line by line questions of setup, with a line for the payments",
    says(AM_GROUPS.find(g => g[0] === "Fun and everything else")[2]) &&
      AM_GROUPS.find(g => g[0] === "Fun and everything else")[3].some(l => /loan payments/.test(l[0]))
  );
  chk("the live session's list", /with what is paid on debts now/.test(SS_AREAS.find(x => x[0] === "spend")[1]));
  ana.spends = [row("Home", 2900)];
  syncAll(ana);
  play(ana);

  /* ---- 9. IN THE MATH OF EACH DATE ---- */
  const rule = "What you pay on debts now is part of what you spend",
    has = h => plain(h).includes(rule);
  chk(
    "in words: each debt gets its payment, and when it is gone the payment is money left",
    /each debt gets its payment every month, and when it is gone, its payment is money left/.test(runDebtWords(ana))
  );
  chk(
    "only a total: the amount, the rule and whose guess it is",
    /\$240 a month: the interest plus 1%, at least \$25, and never more than your fun and everything else\. That is SLAM's own guess\./.test(
      runDebtWords(tot)
    ),
    runDebtWords(tot)
  );
  chk(
    "the key number Work is optional",
    knMetrics(ana, D)
      .find(m => m.id === "yearsfi")
      .math.join(" ")
      .includes(rule)
  );
  chk("the goals card: when each era arrives", has(goalsCard(ana, D, "")), plain(goalsCard(ana, D, "")).slice(-500));
  chk("an era on the Map", ltEra(ana, D, 4).math.join(" ").includes(rule));
  chk(
    "the FIRE statuses",
    stGame(ana, D)
      .list.find(x => x.key === "FI")
      .math.join(" ")
      .includes(rule)
  );
  chk(
    "the results: the cushion and FI progress",
    ["cushion", "fi"].every(k => rsCard(ana, D, k).math.join(" ").includes(rule))
  );
  chk(
    "the life timeline",
    llMarks(ana)
      .marks.find(m => m.id === "cushion")
      .math.join(" ")
      .includes(rule)
  );
  chk("Your two ages", (X("ages"), has(ov())), plain(ov()).slice(-400));
  X("close");

  /* ---- 10. TWO DEBT DATES SIDE BY SIDE: the plan's date at today's payments, and the sooner month of the run ---- */
  const E = eraDates(ana, D, goalSim(ana)),
    M = ltMap(ana, D).eras;
  chk("Ana's debt-free date is her plan's, and the sooner month is kept", E.at[3] === 103 && E.soon === 31, [
    E.at[3],
    E.soon,
  ]);
  chk(
    "the Map: the note under Debt Free, so the later eras do not seem to come before it",
    /With all the money left going there, it is gone [A-Z][a-z]+ \d{4}\. The eras after it count on that\./.test(
      M[3].note
    ) && M[3].soonAge === 29,
    M[3].note
  );
  chk("the Map's column says both ages", /About age 35, or 29 with all the money left/.test(plain(ltMapHtml(ana, D))));
  chk(
    "When each era arrives: both, in words",
    /at today's payments\. With all the money left going there: 2 years and 7 months/.test(
      eraWhen(ana, D, goalSim(ana), 3)
    ),
    eraWhen(ana, D, goalSim(ana), 3)
  );
  chk("the journey says it at the stage Debt free", /it is gone [A-Z][a-z]+ \d{4}/.test(tpgJourney(ana).soon));
  chk(
    "the life timeline says it at Debt-free",
    /it is gone/.test(
      llMarks(ana)
        .marks.find(m => m.id === "debt")
        .math.join(" ")
    )
  );
  chk("a plan with no costly debt has no such line", eraDates(cora, derive(cora), goalSim(cora)).soon === null);
  chk("no error went to the log", !ERRLOG.length, ERRLOG[0]);

  closeSheet();
  G.chars.length = n0;
  G.active = act0;
  G.demo = demo0;
  tab = tab0;
  D = derive(C());
}
