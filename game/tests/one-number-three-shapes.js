/* ============================================================================
   SLAM the Game, test: tests/one-number-three-shapes.js
   PURPOSE     Examine One number, three shapes (run SLAM-GAME-ALL-1, order item 4): the numbers with a
               mark (the emergency fund, the retirement number, each goal) are the numbers of the other
               screens; the share by hand; each of the three shapes draws and fills to the share; a
               number that is not known draws the empty shape and says "not known yet", never zero; the
               mark reached and passed; the taps are kept; the card for Home; no verdict word and no
               red; the menu row, the spreadsheet rows, What's built.
   INPUT       The game scripts, loaded by harness.cjs in the order of index.html. Sample profiles that
               this file makes.
   OUTPUT      One result for each chk() call. The harness prints each failed check.
   DEPENDS ON  tests/harness.cjs. Examines: features/shapes.js, features/built.js.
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
      spends: [{ k: "Home", amt: 3600, s: true }],
      cashes: [{ k: "Checking", amt: 5400, s: true }],
    });
  kai.goals = [
    { id: 7, k: "Trip", n: "Lisbon", cost: 3000, fund: 750, s: true },
    { id: 8, k: "Car", n: "Car", cost: 12000, fund: 13500, s: true },
    { id: 9, k: "Home", n: "No cost yet", cost: 0, fund: 0 },
  ];
  G.demo = false;
  G.chars.push(kai);
  G.active = G.chars.length - 1;
  D = derive(kai);
  const text = h => (h || ov()).replace(/<[^>]+>/g, " ").replace(/\s+/g, " "),
    src = require("fs").readFileSync(GAME_DIR + "features/shapes.js", "utf8");

  /* ---- the numbers are the numbers of the other screens ---- */
  const L = shpNumbers(kai, D);
  chk(
    "the emergency fund, the retirement number and each goal",
    L.map(x => x.id).join() === "cushion,fi,g7,g8,g9" && L[2].name === "Lisbon"
  );
  let N = shpOf(kai, D, "cushion");
  chk(
    "by hand: the emergency fund: cash 5,400, the mark 6 months of 3,600 = 21,600",
    N.have === 5400 && N.mark === 21600 && N.have === D.cash && N.mark === Math.round(D.target * kai.spend)
  );
  chk(
    "by hand: the share is 0.25, 25%, 16,200 to go",
    N.known && N.share === 0.25 && N.pct === 25 && N.left === 16200 && N.past === 0
  );
  chk(
    "the words say what is there, the mark and what is left",
    shpWords(N) === "You have $5,400 of $21,600. That is 25%. $16,200 to go.",
    shpWords(N)
  );
  N = shpOf(kai, D, "fi");
  chk(
    /* by hand: 20,000 is invested; the 5,400 of cash is the emergency fund and does not count toward it */
    "by hand: the retirement number: what is invested, 20,000, over the FI number of Key numbers",
    N.have === 20000 &&
      N.mark === Math.round(D.fi) &&
      N.pct === Math.floor((20000 / Math.round(D.fi)) * 100) &&
      N.name === "Retirement number"
  );
  N = shpOf(kai, D, "g7");
  chk("by hand: a goal: 750 of 3,000 is 25%", N.have === 750 && N.mark === 3000 && N.pct === 25 && N.left === 2250);
  N = shpOf(kai, D, "g8");
  chk(
    "past the mark: the shape stops at full, and the words say how far past",
    N.share === 1 &&
      N.pct === 112 &&
      N.past === 1500 &&
      /The mark is reached, with \$1,500 past it\./.test(shpWords(N)),
    shpWords(N)
  );
  N = shpOf(kai, D, "g9");
  chk(
    "a goal with no cost: not known, no share, no percent",
    N.known === false && N.share === null && N.pct === null && N.left === null
  );
  chk(
    "the words say not known yet and what is missing",
    shpWords(N) === "Not known yet. This fills in when the game has a cost for this goal."
  );
  chk(
    "the percent is rounded down: 99.6% reads 99",
    (() => {
      kai.goals[0].fund = 2988;
      const p = shpOf(kai, derive(kai), "g7").pct;
      kai.goals[0].fund = 750;
      return p === 99;
    })()
  );
  chk("a number that does not exist falls back to the first", shpOf(kai, D, "nosuch").id === "cushion");

  /* ---- the three shapes ---- */
  N = shpOf(kai, D, "cushion");
  const svgs = SHP_SHAPES.map(s => shpSvg(s[0], N));
  chk(
    "three shapes: a thermometer, a bucket and a bar",
    SHP_SHAPES.map(s => s[1]).join() === "Thermometer,Bucket,Bar" &&
      svgs.every(s => /^<svg class="shp /.test(s) && /<\/svg>$/.test(s))
  );
  chk(
    "each shape says the number aloud",
    svgs.every(s => s.includes('role="img" aria-label="Emergency fund: $5,400 of $21,600, 25%"'))
  );
  chk(
    "each shape shows the percent as text and has a fill",
    svgs.every(s => />25%<\/text>/.test(s) && /fill:var\(--sap\)/.test(s))
  );
  chk(
    "by hand: the bar fills a quarter of its 276 wide inside: 69.0",
    /<rect x="4" y="4" width="69\.0"/.test(svgs[2]),
    svgs[2].slice(0, 400)
  );
  chk(
    "by hand: the thermometer's level is a quarter of the way up the tube (150 less 34 = 116.0)",
    /<rect x="50" y="116\.0"/.test(svgs[0]),
    svgs[0].slice(0, 700)
  );
  chk(
    "by hand: the bucket's water starts a quarter of the way up (170 less 35 = 135.0)",
    /<rect x="0" y="135\.0" width="200" height="35\.0"/.test(svgs[1])
  );
  const blank = SHP_SHAPES.map(s => shpSvg(s[0], shpOf(kai, D, "g9")));
  chk(
    "not known: each shape is the empty outline with a dashed edge, the words not known yet, no fill and no percent",
    blank.every(
      s =>
        /stroke-dasharray/.test(s) &&
        />not known yet<\/text>/.test(s) &&
        !/fill:var\(--sap\)/.test(s) &&
        !/%/.test(s.replace(/width:100%/g, "")) &&
        s.includes("No cost yet: not known yet")
    )
  );
  const full = SHP_SHAPES.map(s => shpSvg(s[0], shpOf(kai, D, "g8")));
  chk(
    "past the mark: the fill stops at the top of the shape",
    /<rect x="50" y="14\.0"/.test(full[0]) &&
      /<rect x="0" y="30\.0" width="200" height="140\.0"/.test(full[1]) &&
      /width="276\.0"/.test(full[2])
  );
  chk(
    "one color for every share, and no red anywhere in the file",
    !/var\(--(bad|red|warn|good)\)|#f00|#ff0000|color:\s*red/i.test(src) &&
      svgs.concat(full).every(s => !/--bad|--warn|--good/.test(s))
  );

  /* ---- the sheet and the taps ---- */
  X("numshape");
  let h = ov();
  chk(
    "the sheet opens on the emergency fund as a thermometer, clean",
    W.kind === "numshape" &&
      clean(h) &&
      /data-fid="shp:pic" data-shape="thermo"/.test(h) &&
      /class="shp shpthermo"/.test(h),
    junk(h)
  );
  chk(
    "the numbers and the shapes are buttons",
    (h.match(/data-a="shpn"/g) || []).length === 5 && (h.match(/data-a="shps"/g) || []).length === 3
  );
  chk(
    "the mark is explained in one line",
    /The mark is 6 months of your spending: your age divided by 5\./.test(text())
  );
  X("shps", "bucket");
  chk(
    "Bucket: the same number as a bucket",
    kai.x.shp.s === "bucket" && /class="shp shpbucket"/.test(ov()) && text().includes("$16,200 to go.")
  );
  X("shps", "bar");
  chk("Bar: the same number as a bar", /class="shp shpbar"/.test(ov()));
  X("shpn", "g7");
  chk(
    "another number keeps the shape",
    kai.x.shp.n === "g7" &&
      kai.x.shp.s === "bar" &&
      /class="shp shpbar"/.test(ov()) &&
      text().includes("You have $750 of $3,000. That is 25%. $2,250 to go.")
  );
  X("shpn", "g9");
  chk(
    "a number that is not known: the empty shape and the words, no $0 and no 0%",
    /not known yet/.test(text()) && !/\$0\b|\b0%/.test(text()),
    text().slice(0, 600)
  );
  X("shpn", "nosuch");
  X("shps", "circle");
  chk("a number or a shape that does not exist changes nothing", kai.x.shp.n === "g9" && kai.x.shp.s === "bar");
  X("shpn", "g8");
  chk(
    "no verdict word, no long dash, no broken number",
    !/\bbad\b|\bgood\b|mistake|wrong|failed|\bbehind\b|\bonly\b|should|on track|\u2014|\bNaN\b|undefined/i.test(text()),
    text().match(/\bbad\b|\bgood\b|mistake|wrong|failed|\bbehind\b|\bonly\b|should|on track|\u2014|\bNaN\b|undefined/i)
  );
  chk(
    "Show the math has no line about growth",
    !/Assumes \d/.test(text()) && /Share = what is there divided by the mark/.test(text())
  );
  chk("a tap changes no number of the plan", kai.take === 4200 && kai.spend === 3600 && kai.goals[0].fund === 750);

  /* ---- the card for Home, the spreadsheet, the menu, What's built ---- */
  X("shpn", "cushion");
  X("shps", "thermo");
  const card = shpHomeCard(kai, derive(kai));
  chk(
    "the card for Home: the picked number in the picked shape, with its percent",
    /data-sec="home-shape"/.test(card) &&
      /class="shp shpthermo"/.test(card) &&
      text(card).includes("Emergency fund") &&
      />25%</.test(card) &&
      /data-a="numshape"/.test(card)
  );
  chk(
    "the card is on the list of Arrange Home",
    arrCards().some(x => x[0] === "shape")
  );
  const B = shpBook(kai);
  chk(
    "the spreadsheet has what is there, the mark and the share as a formula",
    B.rows.find(r => r.id === "shp_have").v === 5400 &&
      B.rows.find(r => r.id === "shp_mark").v === 21600 &&
      B.rows.find(r => r.id === "shp_share").f === "={shp_have}/{shp_mark}" &&
      B.rows.find(r => r.id === "shp_share").v === 0.25 &&
      BOOK_PARTS.includes(shpBook)
  );
  chk(
    "the menu row is in My money",
    MENU.some(m => m[1] === "numshape") && MENU_GROUPS.find(g => g[0] === "money")[3].includes("numshape")
  );
  chk(
    "find words: thermometer, bucket, bar",
    ["thermometer", "bucket", "bar"].every(w => MENU_WORDS.numshape.includes(w))
  );
  const wb = WB.find(r => r[1] === "One number shown as a thermometer, a bucket or a bar");
  chk(
    "What's built: the row is built, and its probe finds the parts",
    wb && wb[2] === "b" && wb[3]() === true,
    wb && wb[2]
  );
  closeSheet();

  /* ---- a profile with no numbers ---- */
  const nobody = newChar();
  nobody.take = 0;
  nobody.spend = 0;
  G.chars.push(nobody);
  G.active = G.chars.length - 1;
  D = derive(nobody);
  X("numshape");
  chk(
    "no spending: the emergency fund and the retirement number are not known, never zero",
    shpOf(nobody, D, "cushion").known === false && shpOf(nobody, D, "fi").known === false
  );
  chk(
    "no spending: the sheet opens clean, with the empty shape and the words",
    clean(ov()) &&
      /stroke-dasharray/.test(ov()) &&
      /Not known yet\. This fills in when the game has your spending for one month\./.test(text()) &&
      !/\$0\b|\b0%/.test(text()),
    junk(ov())
  );
  chk(
    "no spending: the card for Home says not known yet, and the spreadsheet has no row",
    /not known yet/.test(text(shpHomeCard(nobody, D))) && shpBook(nobody).rows.length === 0
  );
  closeSheet();

  G.chars.length = n0;
  G.active = act0;
  G.demo = demo0;
  D = derive(C());
}
