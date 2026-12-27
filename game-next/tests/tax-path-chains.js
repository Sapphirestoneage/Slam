/* ============================================================================
   SLAM the Game, test: tests/tax-path-chains.js
   PURPOSE     Examine Tax chains (run SLAM-GAME-ALL-1, order item 3): the copy of the 2027 rules is
               current; no figure is typed in the feature file; each figure on the sheet is a row of the
               rules file; each link has the rule, how to follow it, the paper to keep and its source with
               the day it was checked; the player's income next to a line, by hand, for three filing
               statuses; the ages; pay that is not known; the taps; the menu row, the spreadsheet rows,
               What's built.
   INPUT       The game scripts, loaded by harness.cjs in the order of index.html. One sample profile that
               this file makes.
   OUTPUT      One result for each chk() call. The harness prints each failed check.
   DEPENDS ON  tests/harness.cjs. Examines: features/chains.js, data/rules2027.js, features/built.js.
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
      take: 5600,
      spend: 3600,
      inv: 20000,
    });
  kai.x = kai.x || {};
  kai.x.taxv = { gross: { v: 100000, cf: 3 }, pre: { v: 500, cf: 3 }, filing: { v: "single", cf: 3 } };
  G.demo = false;
  G.chars.push(kai);
  G.active = G.chars.length - 1;
  D = derive(kai);
  const text = h => (h || ov()).replace(/<[^>]+>/g, " ").replace(/\s+/g, " "),
    fs = require("fs");

  /* ---- the copy of the rules, and nothing typed ---- */
  const cp = require("child_process").spawnSync(
    process.execPath,
    [GAME_DIR + "../tools/game_rules27_build.mjs", "--check"],
    { encoding: "utf8" }
  );
  chk("the copy of the 2027 rules of data/reference-2026.json is current", cp.status === 0, cp.stdout + cp.stderr);
  const ref = JSON.parse(fs.readFileSync(GAME_DIR + "../data/reference-2026.json", "utf8"));
  chk(
    "by hand: four figures of the copy are the figures of the reference file",
    txcFig("k401") === ref.limits2027.k401 &&
      txcFig("standardDeduction", "head") === ref.rules2027.standardDeduction.head &&
      txcFig("gainsZeroTo", "joint") === ref.rules2027.capitalGains.zeroTo.joint &&
      txcFig("eitcMost", "two") === ref.rules2027.eitc.rows[2][2]
  );
  chk("a row that is not in the file gives nothing", txcFig("nosuchrow") === null && txcSource("nosuchrow") === "");
  const src = fs.readFileSync(GAME_DIR + "features/chains.js", "utf8"),
    /* the form name W-2 is a name, not a figure */
    data = src
      .slice(src.indexOf("const TXC_CHAINS"), src.indexOf("/* THE PLAYER'S OWN INCOME"))
      .replace(/W-2/g, "W-two"),
    typed = (data.match(/\d[\d,.]*%?/g) || []).filter(x => !["401", "0%", "15%", "1"].includes(x));
  chk(
    "no figure is typed in the chains: only 401(k), the 0% and 15% bands and the flag of a plain number",
    typed.length === 0,
    typed
  );
  chk(
    "every row that a link names is in the rules file",
    TXC_CHAINS.every(ch => ch.links.every(l => l.rows.length && l.rows.every(r => TAX27.rows[r])))
  );

  /* ---- the chains ---- */
  let K = txcOf(kai);
  chk(
    "five chains for 2027, each with three links or more",
    K.year === 2027 && K.chains.length === 5 && K.chains.every(ch => ch.links.length >= 3)
  );
  chk(
    "each chain says who it fits and who it does not",
    K.chains.every(ch => ch.fits.length > 20 && ch.notFits.length > 20)
  );
  chk(
    "each link has the move, the rule, what it opens, how to follow it and the paper to keep",
    K.chains.every(ch => ch.links.every(l => l.move && l.know.length > 30 && l.opens && l.follow && l.keep))
  );
  chk(
    "each link names its source on irs.gov with the day it was checked",
    K.chains.every(ch =>
      ch.links.every(
        l =>
          l.sources.length &&
          l.sources.every(s => /^IRS /.test(s) && /www\.irs\.gov\//.test(s) && /Checked Dec \d+ 2026/.test(s))
      )
    )
  );
  chk(
    "no rule is missing from the file",
    !K.chains.some(ch => ch.links.some(l => /not in the rules file/.test(l.know)))
  );
  const figs = new Set();
  Object.values(TAX27.rows).forEach(r =>
    (typeof r.v === "number" ? [r.v] : Object.values(r.v)).forEach(v => figs.add(money(v)))
  );
  const shown = K.chains.flatMap(ch => ch.links.flatMap(l => l.know.match(/\$[\d,]*\d/g) || []));
  chk(
    "every dollar figure of every rule is a row of the rules file",
    shown.length > 30 && shown.every(x => figs.has(x)),
    shown.filter(x => !figs.has(x))
  );
  chk(
    "the source of a row of the revenue procedure names its section",
    /^IRS Rev\. Proc\. 2026-35, Sec\. 3\.03 \(www\.irs\.gov\/pub\/irs-drop\/rp-26-35\.pdf\)\. Checked Dec 26 2026\.$/.test(
      txcSource("gainsZeroTo")
    ),
    txcSource("gainsZeroTo")
  );
  chk(
    "the source of a limit says the day of the reference and the day the notice was read again",
    /Notice 2026-66/.test(txcSource("k401")) &&
      /Checked Dec 19 2026, and read again on irs\.gov on Dec 27 2026\.$/.test(txcSource("k401")),
    txcSource("k401")
  );

  /* ---- the player's income next to a line, by hand ---- */
  const Y = K.you;
  chk(
    "by hand: pay 100,000 less 6,000 before tax is income 94,000; less 16,600 is taxable 77,400",
    Y.known && Y.given && Y.income === 94000 && Y.std === 16600 && Y.taxable === 77400 && Y.filing === "single",
    JSON.stringify(Y)
  );
  const link = (ch, i) => K.chains.find(x => x.id === ch).links[i];
  chk(
    "by hand: the IRA deduction (83,000 to 93,000): over the second line by 1,000",
    link("pretax", 1).line.side === "over" && link("pretax", 1).line.gap === 1000
  );
  chk(
    "by hand: the Roth IRA (158,000 to 173,000): under the first line by 64,000",
    link("pretax", 2).line.side === "under" && link("pretax", 2).line.gap === 64000
  );
  chk(
    "by hand: student loan interest (90,000 to 105,000): between the lines, 4,000 over the first",
    link("pretax", 3).line.side === "inside" && link("pretax", 3).line.gap === 4000
  );
  chk(
    "by hand: gains at 0% (taxable 51,050): over the line by 26,350",
    link("lowyear", 1).line.side === "over" && link("lowyear", 1).line.gap === 26350
  );
  chk("a link with no income line has none", link("pretax", 0).line === null && link("child", 1).line === null);
  kai.x.taxv.filing = { v: "joint", cf: 3 };
  K = txcOf(kai);
  chk(
    "married, filing together: the joint lines (deduction 33,200, IRA 133,000, gains 102,100)",
    K.you.std === 33200 &&
      K.you.taxable === 60800 &&
      link("pretax", 1).line.from === 133000 &&
      link("lowyear", 1).line.at === 102100 &&
      link("lowyear", 1).line.side === "under" &&
      link("lowyear", 1).line.gap === 41300
  );
  kai.x.taxv.filing = { v: "head", cf: 3 };
  K = txcOf(kai);
  chk(
    "head of household: its own deduction and gains line, and the single lines where the source gives no other",
    K.you.std === 24925 &&
      link("lowyear", 1).line.at === 68350 &&
      link("pretax", 2).line.from === 158000 &&
      link("pretax", 3).line.to === 105000
  );
  kai.x.taxv.filing = { v: "single", cf: 3 };

  /* ---- the ages ---- */
  K = txcOf(kai);
  chk(
    "age 30: the first age opens in 20 years, the higher years in 30",
    link("ages", 0).age.when === "before" && link("ages", 0).age.years === 20 && link("ages", 1).age.years === 30
  );
  kai.age = 61;
  K = txcOf(kai);
  chk(
    "age 61: both are open now, and the years after are 3 years away",
    link("ages", 0).age.when === "now" &&
      link("ages", 1).age.when === "now" &&
      link("ages", 2).age.when === "before" &&
      link("ages", 2).age.years === 3
  );
  kai.age = 66;
  K = txcOf(kai);
  chk(
    "age 66: the higher years are past, the amount after them applies",
    link("ages", 1).age.when === "past" && link("ages", 2).age.when === "now"
  );
  kai.age = 30;

  /* ---- the sheet ---- */
  X("chains");
  let h = ov();
  chk(
    "the sheet opens on the five chains, clean",
    W.kind === "chains" && !W.id && clean(h) && (h.match(/data-fid="txc:chain"/g) || []).length === 5,
    junk(h)
  );
  chk(
    "the top says the income the lines are put next to, from Your tax view",
    /You file as a single person\. Pay before taxes \$100,000 a year, less \$6,000 that goes in before tax: income of about \$94,000 , taxable income of about \$77,400 after the 2027 standard deduction\./.test(
      text()
    ),
    text().slice(0, 700)
  );
  X("txcopen", "pretax");
  h = ov();
  chk(
    "a chain opens with its five links, clean",
    W.id === "pretax" && clean(h) && (h.match(/data-fid="txc:link"/g) || []).length === 5,
    junk(h)
  );
  chk("who it fits and who it does not are on top", /Who it fits:/.test(text()) && /Who it does not fit:/.test(text()));
  chk(
    "each link shows Know, Follow, Keep and where the figures are from",
    ["<b>Know:</b>", "<b>Follow:</b>", "<b>Keep:</b>", 'data-fid="txc:src"'].every(k => h.split(k).length - 1 === 5)
  );
  chk(
    "between two links the sheet says what the first one opens",
    (h.match(/data-fid="txc:opens"/g) || []).length === 4
  );
  chk(
    "the player's income is next to the line, in words",
    text().includes("Your income for this line is about $94,000: $1,000 over the second line ($93,000).") &&
      text().includes(
        "Your income for this line is about $94,000: between the two lines, $4,000 over the first ($90,000)."
      ) &&
      text().includes("Your taxable income for this line is about $77,400: $26,350 over the line of $51,050.")
  );
  chk(
    "the sheet says it explains, moves no money and is not tax advice",
    /Coaching and education, not tax advice\./.test(text()) &&
      /It moves no money and files nothing\./.test(text()) &&
      /A tax preparer can confirm/.test(text())
  );
  chk(
    "Show the math says each rule counts income its own way, and has no line about growth",
    /Each rule has its own exact way to count income/.test(text()) && !/Assumes \d/.test(text())
  );
  chk(
    "no verdict word, no order to the player, no long dash, no broken number",
    !/\bbad\b|mistake|wrong|failed|\bbehind\b|should|you must|loophole|trick|\u2014|\bNaN\b|undefined/i.test(text()),
    text().match(/\bbad\b|mistake|wrong|failed|\bbehind\b|should|you must|loophole|trick|\u2014|\bNaN\b|undefined/i)
  );
  X("txcopen", "ages");
  chk("the ages chain says where the player is", text().includes("You are 30. This opens in 20 years."));
  X("txcopen", "nochain");
  chk("a chain that does not exist changes nothing", W.id === "ages");

  /* ---- the papers ---- */
  X("txcpaper", "ages:0");
  X("txcpaper", "pretax:1");
  chk(
    "two taps: two papers kept",
    kai.x.txc["ages:0"] === true &&
      kai.x.txc["pretax:1"] === true &&
      txcOf(kai).chains.find(x => x.id === "ages").papers === 1
  );
  X("txcpaper", "ages:0");
  chk("a second tap takes it away", !("ages:0" in kai.x.txc));
  X("txcpaper", "ages:9");
  X("txcpaper", "nochain:0");
  chk("a link that does not exist keeps nothing", Object.keys(kai.x.txc).length === 1);
  X("txcopen", "");
  chk(
    "back on the list, the chain says how many papers the player has",
    !W.id && /You have 1 of the papers\./.test(text())
  );
  chk("a tap changes no number of the plan", kai.take === 5600 && kai.spend === 3600 && kai.x.taxv.gross.v === 100000);

  /* ---- the spreadsheet, the menu, What's built ---- */
  const B = txcBook(kai),
    row = id => B.rows.find(r => r.id === id);
  chk(
    "the spreadsheet has the income, the taxable income and the room under the 0% line as formulas",
    row("txc_income").v === 94000 &&
      row("txc_income").f === "={txc_gross}-{txc_pre}" &&
      row("txc_taxable").v === 77400 &&
      row("txc_taxable").f === "=MAX(0,{txc_income}-{txc_std})" &&
      row("txc_zero").v === 51050 &&
      row("txc_zero_room").v === 0 &&
      /Rev\. Proc\. 2026-35/.test(row("txc_std").note) &&
      B.rows.every(r => /^[a-z0-9_]+$/.test(r.id))
  );
  chk("the spreadsheet part is listed", BOOK_PARTS.includes(txcBook));
  const mrow = MENU.find(m => m[1] === "chains"),
    grp = MENU_GROUPS.find(g => g[3].includes("chains"));
  chk(
    "the menu row sits right after Your tax view",
    !!mrow && !!grp && grp[3].indexOf("chains") === grp[3].indexOf("taxv") + 1,
    grp && grp[0]
  );
  chk(
    "find words: tax, ira, gains",
    ["tax", "ira", "gains"].every(w => MENU_WORDS.chains.includes(w))
  );
  const wb = WB.find(r => r[1] === "Tax-path chains: one move that opens the next");
  chk(
    "What's built: the row is built, and its probe finds the parts",
    wb && wb[2] === "b" && wb[3]() === true,
    wb && wb[2]
  );
  closeSheet();

  /* ---- pay that is the game's guess, and pay that is not known ---- */
  delete kai.x.taxv;
  X("chains");
  X("txcopen", "pretax");
  chk(
    "pay from the take-home pay only: the sheet says it is the game's guess",
    txcOf(kai).you.given === false && /Your pay before taxes is the game's guess from your take-home pay\./.test(text())
  );
  closeSheet();
  const nobody = newChar();
  nobody.take = 0;
  G.chars.push(nobody);
  G.active = G.chars.length - 1;
  D = derive(nobody);
  const Y0 = txcYou(nobody);
  X("chains");
  X("txcopen", "lowyear");
  chk("no pay: the income is not known, never zero", Y0.known === false && Y0.income === null && Y0.taxable === null);
  chk(
    "no pay: the chain shows its lines with no number of the player next to them, clean",
    clean(ov()) &&
      !/data-fid="txc:you"/.test(ov()) &&
      /Your pay is not known yet/.test(text()) &&
      (ov().match(/data-fid="txc:link"/g) || []).length === 3,
    junk(ov())
  );
  chk("no pay: no spreadsheet rows", txcBook(nobody).rows.length === 0);
  closeSheet();

  G.chars.length = n0;
  G.active = act0;
  G.demo = demo0;
  D = derive(C());
}
