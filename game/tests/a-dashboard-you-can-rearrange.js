/* ============================================================================
   SLAM the Game, test: tests/a-dashboard-you-can-rearrange.js
   PURPOSE     Examine the dashboard you can rearrange (run SLAM-GAME-ALL-1, order item 4): Home shows the
               player's cards in the player's order; a card moves up and down, hides and shows by taps; a
               mode sets the cards for a kind of person; a moved card makes the order the player's own;
               the order is kept with the person; a card of a mode that is not loaded is left out; an
               old save gets the usual cards; the two cards of this file show numbers of other files.
   INPUT       The game scripts, loaded by harness.cjs in the order of index.html. Two sample profiles that
               this file makes.
   OUTPUT      One result for each chk() call. The harness prints each failed check.
   DEPENDS ON  tests/harness.cjs. Examines: features/arrange.js, features/results.js (homeResultsMore),
               screens/ui-statements.js (dashSheet), features/built.js.
   ========================================================================= */
{
  const n0 = G.chars.length,
    act0 = G.active,
    demo0 = G.demo,
    mk = name =>
      Object.assign(newChar(), {
        name,
        led: true,
        placed: true,
        age: 30,
        ret: 60,
        take: 4200,
        spend: 3600,
        inv: 20000,
        spends: [{ k: "Home", amt: 3600, s: true }],
        cashes: [{ k: "Checking", amt: 5400, s: true }],
      }),
    kai = mk("Kai"),
    sam = mk("Sam");
  G.demo = false;
  G.chars.push(kai, sam);
  G.active = G.chars.length - 2;
  D = derive(kai);
  const text = h => h.replace(/<[^>]+>/g, " ").replace(/\s+/g, " "),
    secs = () => (homeResultsMore(kai, derive(kai)).match(/data-sec="home-[a-z]+"/g) || []).map(x => x.slice(15, -1));

  /* ---- an old save: the usual cards ---- */
  let A = arrOf(kai);
  chk(
    "an old save has the usual three cards, in the usual order",
    A.mode === "usual" && A.show.join() === "month,route,nums" && !kai.x.dash
  );
  chk("Home draws them in that order", secs().join() === "month,route,nums", secs().join());
  chk(
    "the cards that are not on Home are listed as hidden",
    A.hidden.map(x => x.id).includes("level") && A.hidden.map(x => x.id).includes("cushion")
  );
  chk(
    "under the cards Home has the button Arrange Home, which opens Rearrange Home",
    /class="ghost slim arrbtn" data-a="dash"[^>]*>Arrange Home</.test(homeResultsMore(kai, derive(kai)))
  );
  chk(
    "every card has its own id, a name and one line",
    new Set(arrCards().map(x => x[0])).size === arrCards().length && arrCards().every(x => x[1] && x[2])
  );

  /* ---- the sheet ---- */
  X("dash");
  let h = ov();
  chk("Rearrange Home has the cards under Your next win, clean", /data-fid="arr:cards"/.test(h) && clean(h), junk(h));
  chk(
    "three cards are shown with Up, Down and Hide, the others with Show",
    (h.match(/data-fid="arr:on"/g) || []).length === 3 &&
      (h.match(/data-fid="arr:off"/g) || []).length === A.hidden.length
  );
  chk(
    "the first card cannot go up, the last cannot go down",
    /data-a="arrmv" data-k="month" data-v="-1" disabled/.test(h) &&
      /data-a="arrmv" data-k="nums" data-v="1" disabled/.test(h)
  );
  chk(
    "five modes, as buttons, with the usual one on",
    (h.match(/data-a="arrmode"/g) || []).length === 5 &&
      /chip sm on" data-a="arrmode" data-v="usual" aria-pressed="true"/.test(h)
  );
  chk(
    "the older list of Home is still below",
    /The rest of Home/.test(text(h)) && /data-a="dashmv"/.test(h) && /data-a="dashreset"/.test(h)
  );

  /* ---- move, hide, show ---- */
  X("arrmv", 1, "month");
  chk(
    "Down: the card goes one place down, and the order is the player's own",
    arrOf(kai).show.join() === "route,month,nums" && kai.x.dash.mode === "own"
  );
  chk("Home follows", secs().join() === "route,month,nums", secs().join());
  X("arrmv", -1, "nums");
  chk("Up: the card goes one place up", arrOf(kai).show.join() === "route,nums,month");
  X("arrmv", -1, "route");
  X("arrmv", 1, "month");
  chk("a move past the end changes nothing", arrOf(kai).show.join() === "route,nums,month");
  X("arrtog", 0, "nums");
  chk("Hide: the card leaves Home", arrOf(kai).show.join() === "route,month" && secs().join() === "route,month");
  X("arrtog", 1, "level");
  X("arrtog", 1, "cushion");
  chk(
    "Show: a card comes to the end of the list",
    arrOf(kai).show.join() === "route,month,level,cushion" && secs().join() === "route,month,level,cushion",
    secs().join()
  );
  h = ov();
  chk(
    "the sheet says the order is the player's own",
    /data-fid="arr:own"/.test(h) && /You moved the cards\./.test(text(h))
  );
  X("arrtog", 1, "nosuchcard");
  X("arrmv", 1, "nosuchcard");
  chk("a card that does not exist changes nothing", arrOf(kai).show.join() === "route,month,level,cushion");

  /* ---- the two cards of this file show numbers of other files ---- */
  const home = homeResultsMore(kai, derive(kai)),
    L = wlOf(kai);
  chk(
    "Your level shows the count of the levels sheet",
    text(home).includes("Your level Where you stand on the levels. " + L.done + " of " + L.total),
    text(home).slice(0, 400)
  );
  chk(
    "Emergency fund: cash 5,400 over spending 3,600 is 1.5 months, the number of Catch cards",
    text(home).includes("1.5 months") && ccOf(kai).cashMonths === 1.5
  );
  const before = kai.spend;
  kai.spend = 0;
  chk(
    "no spending: the card says not known yet, never zero",
    /not known yet/.test(text(arrCushionCard(kai, derive(kai)))) &&
      !/\b0 months/.test(text(arrCushionCard(kai, derive(kai))))
  );
  kai.spend = before;

  /* ---- kept with the person ---- */
  const kept = JSON.parse(JSON.stringify(kai.x.dash));
  chk(
    "the order is in the saved game of this person",
    kept.mode === "own" && kept.show.join() === "route,month,level,cushion"
  );
  chk(
    "another person of the same game keeps the usual cards",
    arrOf(sam).mode === "usual" && arrOf(sam).show.join() === "month,route,nums"
  );
  kai.x.dash = { mode: "own", show: ["nums", "gone", "nums", "month"] };
  chk("a saved card that no longer exists, or is there twice, is left out", arrOf(kai).show.join() === "nums,month");
  kai.x.dash = kept;

  /* ---- the modes ---- */
  X("arrmode", "short");
  chk("New here: one card", kai.x.dash.mode === "short" && !kai.x.dash.show && secs().join() === "month");
  X("arrmode", "numbers");
  chk(
    "I like numbers: the numbers first, and only cards that are loaded",
    arrOf(kai).show[0] === "nums" &&
      arrOf(kai).show.includes("level") &&
      arrOf(kai).show.every(id => arrCards().some(x => x[0] === id))
  );
  X("arrmode", "nomode");
  chk("a mode that does not exist changes nothing", kai.x.dash.mode === "numbers");
  chk(
    "each mode names at least one card that is loaded",
    ARR_MODES.every(m => m[3].some(id => arrCards().some(x => x[0] === id)))
  );
  X("arrtog", 0, "level");
  chk(
    "a card hidden inside a mode: the order becomes the player's own, with the rest of the mode",
    kai.x.dash.mode === "own" && !arrOf(kai).show.includes("level") && arrOf(kai).show[0] === "nums"
  );
  X("arrmode", "usual");
  chk("The usual puts it back", arrOf(kai).mode === "usual" && secs().join() === "month,route,nums");
  X("arrtog", 0, "month");
  X("arrtog", 0, "route");
  X("arrtog", 0, "nums");
  chk(
    "with every card hidden, Home has no card and the sheet says the next win stays",
    secs().length === 0 && /data-fid="arr:none"/.test(ov()) && /Your next win is still on top of Home/.test(text(ov()))
  );
  chk("a tap changes no number of the plan", kai.take === 4200 && kai.spend === 3600 && kai.inv === 20000);
  chk(
    "no verdict word, no long dash, no broken number",
    !/\bbad\b|mistake|wrong|failed|\u2014|\bNaN\b|undefined/i.test(text(ov()))
  );
  X("arrmode", "usual");

  /* ---- a card that another file adds ---- */
  ARR_MORE.push({
    id: "testcard",
    title: "A test card",
    one: "One line.",
    card: () => dkSec("home-testcard", "T", "A test card", "One line.", "", "<div>body</div>"),
  });
  X("arrtog", 1, "testcard");
  chk("a card that a later file adds can be shown", secs().join() === "month,route,nums,testcard");
  ARR_MORE.find(x => x.id === "testcard").card = () => {
    throw new Error("a card that cannot draw");
  };
  const errs = ERRLOG.length;
  chk(
    "a card that fails to draw is left out, and the error is recorded",
    secs().join() === "month,route,nums" && ERRLOG.length === errs + 1
  );
  ERRLOG.length = errs;
  ARR_MORE.splice(
    ARR_MORE.findIndex(x => x.id === "testcard"),
    1
  );
  X("arrmode", "usual");

  /* ---- the menu, What's built ---- */
  chk(
    "the menu row Rearrange Home opens this sheet, and can be found by arrange and mode",
    MENU.some(m => m[1] === "dash") && ["arrange", "mode", "cards"].every(w => MENU_WORDS.dash.includes(w))
  );
  const wb = WB.find(r => r[1] === "A dashboard you can rearrange, with modes for who you are");
  chk(
    "What's built: the row is built, and its probe finds the parts",
    wb && wb[2] === "b" && wb[3]() === true,
    wb && wb[2]
  );
  closeSheet();
  G.demo = true;
  chk("the sample game has no cards to arrange", dashSheetCards() === "");
  G.demo = false;

  G.chars.length = n0;
  G.active = act0;
  G.demo = demo0;
  D = derive(C());
}
