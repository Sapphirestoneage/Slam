/* ============================================================================
   SLAM the Game: tests/home-value-later.js
   PURPOSE     The value of the home in What it could be, way 5 (features/cbhome.js): sell and rent, or move to a
               home that costs less, at an age the player taps. By hand: what is left after the cost to sell, the
               loan and the next home; the number with it and without it. A blank is never zero: nothing is
               counted until the needed answers are there. The retirement number never moves by it.
   INPUT       Invented players. The parts file.
   OUTPUT      Lines "ok" or "FAIL", through chk() of the harness.
   DEPENDS ON  tests/harness.cjs, features/cbhome.js, features/cblater.js, features/couldbe.js, features/oneq.js,
               core/homesale.js, core/paylayers.js.
   RULES       The hand sums are written above each check.
   STATE       G is put back at the end.
   ========================================================================= */
{
  const G0 = clone(G),
    text = h =>
      h
        .replace(/<[^>]+>/g, " ")
        .replace(/&#39;/g, "'")
        .replace(/\s+/g, " "),
    near = (a, b, e) => Math.abs(a - b) <= (e == null ? 1 : e),
    player = o => {
      const c = Object.assign(
        newChar(),
        { name: "Mara", age: 60, home: "Owning", led: true, placed: true, live: ["Alone"], x: { done: {} } },
        o || {}
      );
      c.incs = [{ n: "Pay", amt: 6000 }];
      c.spends = [{ n: "Everything", amt: 4000, k: "Home" }];
      c.cashes = [{ n: "Savings", amt: 24000 }];
      c.invs = [{ n: "401(k)", amt: 1200000, t: "401(k)" }];
      c.debts = [];
      G = { chars: [c], active: 0 };
      syncAll(c);
      return c;
    },
    /* answers the open question: the option whose words match, or a typed number */
    tap = re => {
      const Q = oqNow(),
        i = Q.x.opts.findIndex(o => re.test(o[1]));
      X("oqset", String(i));
    },
    type = n => {
      X("oqtype");
      W.o.oq = n;
      X("oqput");
    };

  chk(
    "the copy of the math of a home sale is current (tools/game_homesale_build.mjs)",
    require("child_process").spawnSync(process.execPath, [GAME_DIR + "../tools/game_homesale_build.mjs", "--check"])
      .status === 0
  );
  chk(
    "every rule of a sale has its source and the day it was read",
    ["sell", "buy", "free", "rate"].every(
      k => HS_REF[k].source.length > 40 && /^\d{4}-\d\d-\d\d$/.test(HS_REF[k].date)
    ) &&
      HS_REF.sell.v === 0.06 &&
      HS_REF.free.v === 250000
  );

  /* ---- 1. nothing said: nothing counted, one slim tile ---- */
  let c = player();
  const is0 = cbNumbers(c).is,
    fi0 = derive(c).fi;
  cbOpen("later");
  let h = ov();
  chk(
    "the way shows one slim tile for the home, and no question of it",
    /data-fid="cbhome:tile"/.test(h) && !/What do you plan to do with your home/.test(h)
  );
  chk(
    "with nothing said nothing is counted, and the tile says so",
    cbHomeOf(c).param === null && /Nothing is counted yet/.test(text(h))
  );
  X("cbhome");
  h = ov();
  chk(
    "a tap opens the first question, with why we ask and where to look",
    /What do you plan to do with your home one day\?/.test(text(h)) && /Why we ask/.test(h) && /Where to look/.test(h)
  );
  chk("a home owner is not asked if they own one", !/I don't own one/.test(h.replace(/&#39;/g, "'")));

  /* ---- 2. move to one that costs less, by hand ----
     Worth $400,000; 6% to sell is $24,000; $100,000 owed, $1,000 a month for 10 more years. At 65, 5 years on:
     120 payments of 1,000 pay off 100,000 at 0.31142% a month (3.737% a year); after 60 payments 54,660 is left.
     The next home $200,000 and 3% to buy it: $206,000. Left: 400,000 - 24,000 - 54,660 - 206,000 = $115,340. */
  tap(/Move to one that costs less/);
  chk(
    "the next question comes by itself: the age",
    /At about what age/.test(text(ov())) && /Question 2 of/.test(text(ov()))
  );
  tap(/^65$/);
  chk(
    "until the needed answers are there nothing is counted, and what is missing is named",
    cbHomeOf(c).param === null &&
      /what your home is worth, what is left on the loan, what the next home costs/.test(cbHomeOf(c).missing.join(", "))
  );
  type(400000);
  type(100000);
  tap(/1,000/);
  tap(/^10$/);
  chk(
    "the chips for the next home are parts of what yours is worth",
    oqNow().x.k === "next" && oqNow().x.opts[0][0] === 200000 && /half of yours/.test(oqNow().x.opts[0][1])
  );
  tap(/half of yours/);
  let H = cbHomeOf(c);
  chk("the loan goes down with its payments until the sale", near(H.loan, 54660, 25), H.loan);
  chk(
    "what is left to invest is the hand sum",
    near(H.sale.left, 400000 - 24000 - H.loan - 206000, 0.01) && near(H.sale.left, 115340, 25),
    H.sale.left
  );
  chk("the value over $250,000 opens the question of what was paid", oqNow() && oqNow().x.k === "paid");
  tap(/250,000/);
  chk("a gain of $126,000 is under the free line: no tax", cbHomeOf(c).sale.tax === 0);
  h = ov();
  chk(
    "the result has each line of the sale, and what it covers and does not in one line",
    /data-fid="cbhome:result"/.test(h) &&
      /Left to invest, once/.test(text(h)) &&
      /Counted: 6% to sell[^<]*Not counted: moving, a price that grows/.test(h)
  );
  chk(
    "the screen is clean: no undefined, no long dash, no verdict word",
    clean(h) && !/\u2014|\bbad\b|on track|behind/i.test(text(h))
  );

  /* The number, by hand. Spending 48,000 a year, 4%, today at 60 with 1,200,000 invested, so work can stop today.
     Without the home, with the loan's end counted: 1,200,000 less 12,000 a year from 70 on:
     300,000 / 1.04^10 = 202,669. With the home: the sale at 65 is 115,340 / 1.04^6 = 91,155, and the payment ends at 65
     and not at 70: 300,000 / 1.04^5 = 246,578. The difference: 91,155 + 246,578 - 202,669 = 135,064. */
  const R = cbHomeReceipt(c);
  chk(
    "the drop of the home by itself is the hand sum",
    near(R.off, H.sale.left / Math.pow(1.04, 6) + 300000 / Math.pow(1.04, 5) - 300000 / Math.pow(1.04, 10), 1) &&
      near(R.off, 135064, 40),
    R.off
  );
  X("cblaterdo", "count");
  let N = cbNumbers(c);
  chk(
    "Count this puts it in What it could be, and What it is stays",
    !!c.x.cb.count.home && near(N.could.target, 1200000 - 91155 - 246578, 40) && N.is.target === is0.target
  );
  chk("the retirement number does not count the home", near(derive(c).fi, player2fi(c), 1));
  chk(
    "the screen says it is counted and how to take it out",
    /Counted\./.test(text(ov())) && /change your plan for the home to Keep it/.test(text(ov()))
  );
  const K = cbChart(c),
    row = a => K.rows.find(r => r.age === a);
  chk(
    "on the chart the money comes in once, at 65, and the year costs less from then",
    near(row(65).once, H.sale.left, 0.01) && row(64).once === 0 && near(row(64).needs - row(65).needs, 12000, 0.01)
  );
  chk(
    "in every year the layers and the gap equal the line",
    K.rows.every(r => near(r.work + r.inv + r.ss + r.other + r.gap, r.line, 0.02))
  );
  const B = cbBook(c).rows.find(r => r.id === "cb_homeleft");
  chk(
    "the spreadsheet has the sale line by line, with its formula",
    near(B.v, H.sale.left, 0.01) && /\{cb_homeval\}\*\(1-\{cb_homesell\}\)/.test(B.f)
  );

  /* ---- 3. a change follows by itself, and Keep it takes it out ---- */
  W.oq = { id: "cbhome", k: "what", one: true };
  tap(/Keep it/);
  chk(
    "Keep it takes the home out of what is counted, and the rest of the way stays",
    !c.x.cb.count.home && !!c.x.cb.count.ends && cbHomeOf(c).param === null && /You keep your home/.test(text(ov()))
  );

  /* ---- 4. sell it and rent, by hand ----
     Worth $400,000, nothing owed: 376,000 is left. Rent 1,500 a month is 18,000 a year more; what the home costs now,
     500 a month, stops: 6,000 less. So 12,000 a year more from 65 on. The number: 1,200,000 - 376,000 / 1.04^6 +
     300,000 / 1.04^5 = 1,200,000 - 297,158 + 246,578 = 1,149,420. */
  c = player();
  cbOpen("later");
  X("cbhome");
  tap(/Sell it and rent/);
  tap(/^65$/);
  type(400000);
  tap(/paid off/);
  chk("nothing owed is an answer: the loan is not asked further", oqNow().x.k === "rent" && cbHomeOf(c).owed === 0);
  tap(/1,500/);
  chk(
    "nothing is counted until the player says what the home costs now, and that is the one thing named",
    cbHomeOf(c).param === null && cbHomeOf(c).missing.length === 1 && !cbHomeOf(c).runKnown
  );
  tap(/^\$500$/);
  X("oqclose");
  X("cblaterdo", "count");
  N = cbNumbers(c);
  chk("the number with the sale and the rent is the hand sum", near(N.could.target, 1149420, 2), N.could.target);
  chk(
    "tax on a gain that could be over the line is not counted while what was paid is not known, and the screen says so",
    cbHomeOf(c).sale.tax === null && /tax on a gain over \$250,000/.test(text(ov()))
  );

  /* ---- 5. the money cannot pay for the years before it ---- */
  c = player();
  c.x.hl = { what: { v: "rent", cf: 3 }, at: { v: 80, cf: 2 }, rent: { v: 1000, cf: 2 }, run: { v: 1000, cf: 2 } };
  c.x.home = { val: 5000000, bal: 0, pmt: 0, yrs: 0 };
  c.x.done.homebal = "Nothing, it's paid off";
  c.x.cb = { count: { later: {}, home: {} }, how: {}, off: {} };
  /* 48,000 a year from 60 to 79: 48,000 x (1 - 1.04^-20) / 0.04 = 652,336 is needed however much the home brings at 80 */
  N = cbNumbers(c);
  chk(
    "a home worth more than the whole plan does not take the number under what the years before the sale need",
    near(N.could.target, 48000 * ((1 - Math.pow(1.04, -20)) / 0.04), 1),
    N.could.target
  );

  /* ---- 6. who sees it ---- */
  c = player({ home: "Renting" });
  cbOpen("later");
  chk("a renter who said so has no tile", !/data-fid="cbhome:tile"/.test(ov()));
  c = player({ home: "Renting", placed: false });
  cbOpen("later");
  X("cbhome");
  chk("a player who was never asked can say they own none", /I don't own one/.test(ov().replace(/&#39;/g, "'")));
  tap(/I don't own one/);
  chk(
    "and then nothing is counted",
    cbHomeOf(c).param === null && c.home === "Renting" && /You don't own a home/.test(text(ov()))
  );
  X("cbgo", "later");
  chk("the way itself is back with one tap", /Money that shows up later/.test(ov()) && W.step === "later");
  G = clone(G0);

  /* the retirement number of the same player with no word about the home */
  function player2fi(p) {
    const q = clone(p);
    delete q.x.hl;
    if (q.x.cb) delete q.x.cb.count.home;
    return derive(q).fi;
  }
  chk("the first player's retirement number was a number", fi0 > 0);
}
