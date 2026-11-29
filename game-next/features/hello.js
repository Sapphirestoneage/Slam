/* ============================================================================
   SLAM the Game: features/hello.js
   PURPOSE     Two asks around the first number (Nov 29 2026, the owner: "why isn't it asking for a name and email
               and other demographic questions").
               1. On the first screen of a new player (What you want): "What should we call you?" One box, the
                  first name, optional. No extra tap. The name goes on the profile (c.name) when the four
                  questions make it.
               2. Once, right after "Start my first move": one sheet with the two next asks, a free account (the
                  email, through the sign-in screen of account/supa.js) and About you (the rounds of setup that
                  ask work, home and people, screens/ui.js SETUP).
   INPUT       The flow of couldbe.js (W.kind "cb"). doorGuest() of account/door.js. G.hlAsked.
   OUTPUT      Functions: hlBox, hlKeep, hlName, hlAfterFirst, hlSheet. Parts of functions in other files: hlBox
               (wnView in wants.js), hlKeep (wnLeave in wants.js), hlName (cbMake in couldbe.js), hlAfterFirst
               (ACT.cbfirst in couldbe.js). Actions (ACT): hlabout, hlacct, hllater.
   DEPENDS ON  core/report.js, screens/ui.js (W, G, C, head, sheet, closeSheet, save, esc), features/couldbe.js
               (cbSheet, cbNav, cbFoot, CB), account/door.js (doorGuest, doorSignIn).
   STATE       HL.name: the name typed on the first screen, until the profile is made.
   RULES       DECISION (Nov 29 2026): the name is asked first, the email and the About you pages right after the
               first number, never before it. Reason: Duolingo, Rocket Money and Noom ask for a name at once (it
               is one box and it makes the game personal), and ask for the account after the first payoff,
               because an email before any value loses most visitors. The name is a box on the first screen,
               not a screen of its own, so the first number still comes at the sixth tap. To undo: hlBox returns
               "" and hlAfterFirst returns at once.
   COMPAT      One optional key on the game: G.hlAsked (true once the sheet was shown). c.name was there before.
   ========================================================================= */
const HL = { name: "" };

/* Part of wnView() in wants.js. One box at the top of the first screen: the first name, optional. */
function hlBox() {
  return (
    `<label class="small hlname-l" for="hl-name"><b>Your first name</b> <span class="muted">optional, so the game talks to you</span></label>` +
    `<input id="hl-name" class="hlname" type="text" autocomplete="given-name" autocapitalize="words" maxlength="30" placeholder="Your first name" value="${esc(HL.name)}" data-fid="hl:name" style="border:2px solid var(--line);border-radius:10px;padding:12px;font-size:16px;width:100%;box-sizing:border-box;background:var(--panel2);color:inherit">`
  );
}
/* Part of wnLeave() in wants.js. Keep what is in the box, before the screen changes. */
function hlKeep() {
  try {
    const box = typeof document !== "undefined" && document.getElementById ? document.getElementById("hl-name") : null;
    if (box) HL.name = String(box.value || "").trim();
  } catch (e) {
    report(e, "hello.js: hlKeep");
  }
}
/* Part of cbMake() in couldbe.js. The typed name goes on the new profile. base: the profile before finishSetup. */
function hlName(base) {
  try {
    const n = String(HL.name || "").trim();
    if (n) base.name = n.slice(0, 30);
  } catch (e) {
    report(e, "hello.js: hlName");
  }
}
/* Part of ACT.cbfirst in couldbe.js. Once a game, after the first number: the sheet with the next two asks. */
function hlAfterFirst() {
  try {
    if (G.demo || G.hlAsked) return;
    G.hlAsked = true;
    save();
    W = { kind: "hl" };
    sheet(hlSheet);
  } catch (e) {
    report(e, "hello.js: hlAfterFirst");
  }
}
/* THE SHEET after the first number. A guest sees the account first; a player who is signed in sees only About you. */
function hlSheet() {
  const c = C(),
    nm = c && c.name && c.name !== "You" ? ", " + esc(c.name) : "",
    guest = typeof doorGuest === "function" && doorGuest();
  return (
    head("Next", "Nice work" + nm + ". Two more things") +
    (guest
      ? `<button class="rowbtn" data-a="hlacct" data-fid="hl:acct"><span><b>1. Save your plan with your email</b><div class="tiny muted">Free. Right now it is on this phone only. An account keeps it and opens it on any device.</div></span><span class="caret"><i class=chev aria-hidden=true></i></span></button>`
      : "") +
    `<button class="rowbtn" data-a="hlabout" data-fid="hl:about"><span><b>${guest ? "2. " : ""}Tell the game about you</b><div class="tiny muted">Your work, your home, the people in your life. All taps, about 2 minutes. Your numbers get sharper.</div></span><span class="caret"><i class=chev aria-hidden=true></i></span></button>` +
    `<button class="ghost wide" data-a="hllater">Later. Both stay on Home.</button>`
  );
}
Object.assign(ACT, {
  /* the sign-in screen on "Create your account"; About you stays on Home */
  hlacct: () => {
    closeSheet();
    if (typeof doorSignIn === "function") doorSignIn("new");
  },
  /* the rounds of setup, at About you (couldbe.js: cbrest) */
  hlabout: () => {
    closeSheet();
    if (ACT.cbrest) ACT.cbrest();
  },
  hllater: () => closeSheet(),
});
