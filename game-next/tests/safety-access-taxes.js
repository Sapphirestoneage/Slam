/* ============================================================================
   SLAM the Game, test: tests/safety-access-taxes.js
   PURPOSE     Examine Investments scored 1 to 5 on safety, access and taxes (run SLAM-GAME-ALL-1, group 3):
               the numbers of each kind of account by hand, each with its reason; no total; an account that
               is not answered yet has no number; the age that opens the accounts; no word about the player.
   INPUT       The game scripts, loaded by harness.cjs in the order of index.html.
   OUTPUT      One result for each chk() call. The harness prints each failed check.
   DEPENDS ON  tests/harness.cjs. Examines: features/placescore.js, features/mix.js.
   ========================================================================= */
{
  const n0 = G.chars.length,
    act0 = G.active,
    demo0 = G.demo,
    text = h => (h || ov()).replace(/<[^>]+>/g, " ").replace(/\s+/g, " "),
    kai = Object.assign(newChar(), {
      name: "Kai",
      led: true,
      placed: true,
      age: 30,
      ret: 60,
      take: 4200,
      spend: 3600,
      cashes: [
        { k: "Savings", amt: 5000, s: true },
        { k: "Cash at home", amt: 300, s: true },
      ],
      invs: [
        { k: "Retirement plan at work", amt: 20000, s: true },
        { k: "Roth IRA", amt: 8000, s: true },
        { k: "Regular account", amt: 3000, s: true },
        { k: "Something else", amt: 1000, s: true },
      ],
    });
  G.demo = false;
  G.chars.push(kai);
  G.active = G.chars.length - 1;
  syncAll(kai);
  kai.x = kai.x || {};
  kai.x.mix = { in_0: { v: "td", cf: 3 }, in_1: { v: "sp", cf: 3 }, in_2: { v: "single", cf: 3 } };
  D = derive(kai);
  const L = psOf(kai),
    n = k => {
      const p = L.find(x => x.k === k);
      return p && ["safety", "access", "taxes"].map(q => (p[q] ? p[q][0] : "-")).join(" ");
    };
  chk("savings: safe 5, access 5, taxes 1", n("Savings") === "5 5 1", n("Savings"));
  chk("cash at home: safe 3, access 5", /^3 5 /.test(n("Cash at home")), n("Cash at home"));
  chk(
    "a 401(k) with a target-date fund at 30: 3, 1, 3",
    n("Retirement plan at work") === "3 1 3",
    n("Retirement plan at work")
  );
  chk("a Roth IRA with the whole market: 2, 3, 4", n("Roth IRA") === "2 3 4", n("Roth IRA"));
  chk("a regular account with single stocks: 1, 4, 2", n("Regular account") === "1 4 2", n("Regular account"));
  chk("not answered yet: no number at all", n("Something else") === "- - -", n("Something else"));
  chk(
    "each number has a reason, and each is on its scale",
    L.every(p =>
      ["safety", "access", "taxes"].every(q => !p[q] || (p[q][0] >= 1 && p[q][0] <= 5 && p[q][1].length > 10))
    ) && Object.keys(PS_SCALE).every(k => PS_SCALE[k].length === 5)
  );
  kai.age = 61;
  chk(
    "at 61 the 401(k) and the Roth open: access 4",
    psOf(kai)
      .filter(p => p.tax === "plan" || p.tax === "roth")
      .every(p => p.access[0] === 4)
  );
  kai.age = 30;
  X("places");
  chk(
    "the screen draws clean, one card for each place",
    clean(ov()) && (ov().match(/data-fid="ps:place"/g) || []).length === 6,
    junk(ov())
  );
  chk(
    "no total, no verdict and no word about the player",
    !/\btotal score|overall|best place|worst|bad |\u2014|your score/i.test(text()) &&
      /about the account, not about you/.test(text()),
    text().slice(0, 300)
  );
  chk(
    "what is missing is not known yet, with the way to answer",
    /Not known yet/.test(text()) && ov().includes('data-a="mix"')
  );
  chk("the reason names the age of the rules file", text().includes("59½"));
  closeSheet();
  const zed = Object.assign(newChar(), { name: "Zed", led: true, cashes: [], invs: [], cash: 0, inv: 0 });
  chk("nothing known: no place", psOf(zed).length === 0 && psBook(zed).rows.length === 0);
  chk("the spreadsheet rows", psBook(kai).rows.length === 15 && BOOK_PARTS.includes(psBook), psBook(kai).rows.length);
  chk("the menu row", MENU.some(m => m[1] === "places") && menuFind("liquidity", MENU).some(m => m[1] === "places"));
  const wb = WB.find(q => q[1] === "Investments scored 1 to 5 on safety, access and taxes");
  chk("What's built: built, and its probe finds the parts", wb && wb[2] === "b" && wb[3]() === true);
  G.chars.length = n0;
  G.active = act0;
  G.demo = demo0;
  D = derive(C());
}
