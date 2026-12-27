/* ============================================================================
   SLAM the Game, test: tests/strategy-library.js
   PURPOSE     Examine The pro-tier strategy library (run SLAM-GAME-ALL-1, order item 7): no figure is typed
               in the feature file; every figure of a card is a row of the rules file with a source and the
               day it was checked; the rows read on irs.gov by hand; each card has who it fits, who it does
               not, the steps and what to watch; the groups follow the player's numbers, by hand; a blank is
               "not known yet"; what waits is named with what is missing; the taps; the spreadsheet rows.
   INPUT       The game scripts, loaded by harness.cjs in the order of index.html. The clock is pinned.
   OUTPUT      One result for each chk() call. The harness prints each failed check.
   DEPENDS ON  tests/harness.cjs. Examines: features/prolib.js, data/rules2027.js, features/chains.js.
   ========================================================================= */
{
  pinClock("2026-12-27T15:00:00Z");
  const n0 = G.chars.length,
    act0 = G.active,
    demo0 = G.demo,
    fs = require("fs"),
    text = h =>
      (h || ov())
        .replace(/<[^>]+>/g, " ")
        .replace(/&#39;/g, "'")
        .replace(/\s+/g, " "),
    kai = Object.assign(newChar(), {
      name: "Kai",
      led: true,
      placed: true,
      age: 30,
      ret: 60,
      take: 5600,
      spend: 3600,
      inv: 20000,
      /* 12,000 outside retirement accounts and 8,000 before tax: a loss, a gain or a conversion needs the right account */
      invs: [
        { k: "Other investments", amt: 12000, s: true },
        { k: "Retirement plan at work", amt: 8000, s: true },
      ],
    }),
    set = (gross, pre, filing) => {
      kai.x = kai.x || {};
      kai.x.taxv = { gross: { v: gross, cf: 3 }, pre: { v: pre, cf: 3 }, filing: { v: filing, cf: 3 } };
    },
    at = id => prOf(kai).list.find(s => s.id === id);
  G.demo = false;
  G.chars.push(kai);
  G.active = G.chars.length - 1;
  set(100000, 500, "single");
  D = derive(kai);

  /* ---- the figures ---- */
  const src = fs.readFileSync(GAME_DIR + "features/prolib.js", "utf8"),
    data = src
      .slice(src.indexOf("const PR_LIST"), src.indexOf("/* THE STRATEGIES THAT WAIT"))
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .replace(/Form 8606/g, "the form"),
    typed = (data.match(/\d[\d,.]*%?/g) || []).filter(x => !["401", "0%", "12%", "1"].includes(x));
  chk(
    "no figure is typed in a card: only 401(k), the names of the 0% and 12% bands and the flag of a plain number",
    !typed.length,
    typed.join(" ")
  );
  const K = prOf(kai);
  chk(
    "every row a card names is in the rules file, with a source on irs.gov and a day",
    K.list.every(
      s =>
        s.rows.length > 0 &&
        s.rows
          .concat(s.also || [])
          .every(r => TAX27.rows[r] && /www\.irs\.gov\/.*Checked [A-Z][a-z]{2} \d+ 2026/.test(txcSource(r)))
    )
  );
  chk(
    "no card shows a missing figure",
    K.list.every(s => !/not in the rules file/.test(s.know))
  );
  chk(
    "every figure a card shows in dollars is one of its own rows",
    K.list.every(s => {
      const own = s.rows.map(r => txcFig(r, K.you.filing)).map(v => money(v));
      return (s.know.match(/\$\d+(,\d{3})*/g) || []).every(x => own.includes(x));
    })
  );
  chk(
    "by hand, as read on irs.gov on Dec 27 2026: Notice 2026-66, Rev. Proc. 2026-35, Rev. Proc. 2026-24",
    txcFig("planTotal") === 75000 &&
      txcFig("rothCatchUpWage") === 155000 &&
      txcFig("spouseDeductFrom") === 250000 &&
      txcFig("spouseDeductTo") === 260000 &&
      txcFig("qcdMost") === 114000 &&
      txcFig("fsaMost") === 3500 &&
      txcFig("fsaCarry") === 700 &&
      txcFig("schoolHelp") === 5400 &&
      txcFig("transitMonth") === 350 &&
      txcFig("giftYear") === 20000 &&
      txcFig("hsaSelf") === 4500 &&
      txcFig("hsaFamily") === 9000 &&
      txcFig("hsaDeductSelf") === 1750
  );
  chk(
    "a rule from a page that is not for one tax year says so",
    /standing rule on that page/.test(txcSource("lossMost")) && !/standing rule/.test(txcSource("planTotal"))
  );

  /* ---- the cards ---- */
  chk(
    "at least twelve cards, each with who it fits, who it does not, the steps, what to watch and a tool that opens",
    K.list.length >= 12 &&
      K.list.every(s => s.fits && s.notFits && s.steps.length >= 3 && s.watch && typeof ACT[s.go[0]] === "function") &&
      new Set(K.list.map(s => s.id)).size === K.list.length
  );
  const all = JSON.stringify(K.list) + JSON.stringify(PR_WAIT);
  chk(
    "plain words: no em dash, no verdict, no promise",
    !/\u2014|\b(you should|must|guaranteed|probability|FI number|risk-free|bad with money)\b/i.test(all),
    (all.match(/.{30}(\u2014|you should|must|guaranteed|probability).{10}/i) || [])[0]
  );
  chk(
    "what waits is named, with what is not checked, and none of it is a card",
    PR_WAIT.length >= 8 && PR_WAIT.every(w => w[0] && w[1] && !PR_LIST.some(s => s.name === w[0]))
  );

  /* ---- the player's numbers ---- */
  /* by hand: 100,000 less 500 x 12 = 94,000 of income, less 16,600 = 77,400 taxable; or 500 a year: 99,500 and 82,900 */
  const Y = K.you;
  chk(
    "income 94,000 is under the Roth line of 158,000: the backdoor is for another time",
    at("backdoor").test === false && at("backdoor").line.gap === 158000 - Y.income
  );
  chk(
    "taxable income over 51,050: a loss has something to lower, and gains are not at 0%",
    Y.taxable > 51050 && at("losses").test === true && at("gains").test === false
  );
  set(200000, 0, "single");
  chk(
    "200,000 is over the line: the backdoor meets its first test",
    at("backdoor").test === true && at("backdoor").line.side === "over"
  );
  set(60000, 0, "single");
  /* 60,000 less 16,600 = 43,400: 7,650 under 51,050, and 8,625 under 52,025 */
  chk(
    "60,000: taxable 43,400 is $7,650 under the 0% line and $8,625 under the 12% line",
    at("gains").test === true &&
      at("gains").line.gap === 7650 &&
      at("lowyears").test === true &&
      at("lowyears").line.gap === 8625
  );
  chk(
    "a single person has no line for a spouse's IRA",
    at("spouseira").test === false && at("spouseira").line === null
  );
  set(60000, 0, "joint");
  chk(
    "on a joint return the spouse's IRA meets the test, next to 250,000",
    at("spouseira").test === true && at("spouseira").line.from === 250000
  );
  kai.age = 61;
  chk(
    "age 61: in the big catch-up years",
    at("bigyears").test === true && /in these years now/.test(at("bigyears").you)
  );
  kai.age = 72;
  chk("age 72: gifts from an IRA are open", at("iragift").test === true);
  kai.age = 30;
  chk(
    "age 30: they are not, and the card says when",
    at("iragift").test === false && /opens in about 41 years/.test(at("iragift").you)
  );
  const zed = Object.assign(newChar(), { name: "Zed", led: true, take: 0 });
  const Z = prOf(zed);
  chk(
    "nothing known: no line has a number of the player, and a card says what is not known yet",
    !Z.you.known && Z.list.every(s => !s.line) && Z.list.find(s => s.id === "backdoor").test === null
  );
  chk("nothing known: no spreadsheet rows", prBook(zed).rows.length === 0);

  /* ---- the screen ---- */
  set(200000, 0, "single");
  X("prolib");
  chk(
    "the list: grouped by the player's numbers, every card once, and the ones that wait",
    clean(ov()) &&
      (ov().match(/data-fid="pr:row"/g) || []).length === PR_LIST.length &&
      /Your numbers meet the first test/.test(text()) &&
      ov().includes('data-fid="pr:wait"') &&
      /It moves no money and files nothing/.test(text()),
    junk(ov())
  );
  const bad = [];
  PR_LIST.forEach(s => {
    X("propen", s.id);
    const h = ov();
    if (!clean(h) || !h.includes('data-fid="pr:fit"') || !h.includes('data-fid="pr:src"') || !/Checked /.test(text()))
      bad.push(s.id + " " + junk(h));
  });
  chk("each card draws clean, with its fit and its sources", !bad.length, bad.join(" / "));
  X("propen", "bigbackdoor");
  chk(
    "the space over the 401(k) limit, by hand: 75,000 less 25,500 is 49,500",
    /\$75,000 less \$25,500 is \$49,500/.test(text()),
    text().slice(0, 900)
  );
  X("prstep", "bigbackdoor");
  X("prstep", "bigbackdoor");
  const steps = kai.x.plan.filter(p => p.a === "prolib");
  chk(
    "Add to my Next Steps: one step, once",
    steps.length === 1 && steps[0].v === "bigbackdoor" && /On your Next Steps/.test(text())
  );
  closeSheet();
  X("prolib", "bigbackdoor");
  chk("the step opens its card", W.id === "bigbackdoor");
  X("propen", "no-such");
  chk("a card that is not there changes nothing", W.id === "bigbackdoor");
  closeSheet();
  const rows = prBook(kai).rows;
  chk(
    "the spreadsheet rows",
    BOOK_PARTS.includes(prBook) &&
      rows.find(r => r.id === "pr_plan_space").v === 49500 &&
      rows.find(r => r.id === "pr_twelve").v === 52025
  );
  chk(
    "the menu row and its find words",
    MENU.some(m => m[1] === "prolib") && menuFind("backdoor", MENU).some(m => m[1] === "prolib")
  );
  const wb = WB.find(q => q[1] === "The pro-tier strategy library");
  chk(
    "What's built: built, and its probe finds the parts",
    wb && wb[2] === "b" && wb[3]() === true && wb[4]().includes(PR_LIST.length + " bigger")
  );

  G.chars.length = n0;
  G.active = act0;
  G.demo = demo0;
  D = derive(C());
}
