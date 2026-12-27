/* ============================================================================
   SLAM the Game: tests/name-and-save-ask.js
   PURPOSE     features/hello.js (Nov 29 2026): the optional first name on the first screen goes on the profile,
               and the sheet after the first move asks for the account (email) and About you, once.
   ========================================================================= */
{
  const base = newChar({ age: 30, take: 5000, spend: 3500, inv: 0, debt: 0, months: 1 });
  HL.name = "  Eli  ";
  hlName(base);
  chk("a typed first name goes on the profile, trimmed", base.name === "Eli");
  const b2 = newChar({ age: 30, take: 5000, spend: 3500, inv: 0, debt: 0, months: 1 });
  HL.name = "";
  hlName(b2);
  chk("no name typed: the profile keeps You", b2.name === "You");
  chk(
    "the box is labeled, optional, with a visible border",
    /for="hl-name"/.test(hlBox()) && /optional/.test(hlBox()) && /border:2px/.test(hlBox())
  );
  const demo0 = G.demo,
    asked0 = G.hlAsked;
  G.demo = false;
  G.hlAsked = false;
  hlAfterFirst();
  chk("after the first move the sheet opens once", W && W.kind === "hl" && G.hlAsked === true);
  const h = hlSheet();
  chk("it offers About you", /data-a="hlabout"/.test(h) && /Tell the game about you/.test(h));
  chk("it has a Later that says both stay on Home", /data-a="hllater"/.test(h));
  closeSheet();
  W = null;
  hlAfterFirst();
  chk("never a second time", !W || W.kind !== "hl");
  G.demo = demo0;
  G.hlAsked = asked0;
}
/* The marketing pass (Nov 29 2026): the friend message, the ref of a link, the funnel on the admin page. */
{
  const T = hlFriendText(
    newChar({ age: 30, ret: 60, take: 5000, spend: 3500, inv: 40000, debt: 0, months: 3, high: "no" })
  );
  chk(
    "the friend message says the age, never an amount, and carries the link",
    /optional for me at \d+/.test(T.text) && !/\$/.test(T.text) && T.url === fdLink("")
  );
  chk(
    "the ref of a link is cleaned",
    fnRef("?ref=friends") === "friends" && fnRef("?a=1&ref=Pier57%3Cb%3E") === "Pier57b" && fnRef("") === ""
  );
}
/* Show the math on the result (Nov 29 2026): the arithmetic of derive(), collapsed, with the link to MATH-GAME.md */
{
  const c = newChar({ age: 30, ret: 60, take: 5000, spend: 3500, inv: 40000, debt: 0, months: 3, high: "no" }),
    m = hlMath(c);
  chk(
    "Show the math is collapsed and links every formula",
    /^<details class="math"/.test(m) && !/ open/.test(m.slice(0, 40)) && m.includes(HL_MATH_URL)
  );
  chk(
    "it shows the 25 times line and the one work-optional age of the plan (workOptional, as on every screen)",
    m.includes("$42,000") && m.includes("$1,050,000") && m.includes("about age " + workOptional(c).at)
  );
}
