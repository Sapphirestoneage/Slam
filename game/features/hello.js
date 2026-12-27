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
   OUTPUT      Functions: hlOnb, hlMath, hlBox, hlFriendText, hlFriendSend, hlKeep, hlName, hlAfterFirst, hlSheet. Parts of functions in other files: hlBox
               (wnView in wants.js), hlOnb (cbSheet in couldbe.js), hlMath (cbEndView in couldbe.js), hlKeep (wnLeave in wants.js), hlName (cbMake in couldbe.js), hlAfterFirst
               (ACT.cbfirst in couldbe.js). Actions (ACT): hlabout, hlacct, hllater, hlfriend.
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
/* Part of cbSheet() in couldbe.js. DECISION (Nov 29 2026, the marketing pass): before a new player has a number,
   the screen shows one question and its Back, Forward and close, nothing else. A hidden marker does it: the style
   lines "body:has(.hlonb)" in index.html hide the tab bar and the menu, Home, Where am I and "i" buttons. To undo:
   return "". */
function hlOnb() {
  try {
    return W && W.kind === "cb" && ["wants", "entry", "starter", "stok"].includes(W.step) && !cbHas(C())
      ? `<i class="hlonb" hidden></i>`
      : "";
  } catch (e) {
    report(e, "hello.js: hlOnb");
    return "";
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
      ? `<button class="rowbtn" data-a="hlacct" data-fid="hl:acct"><span><b>1. Unlock your full plan</b><div class="tiny muted">Free, with your email. Your plan, your progress and every move you make stay with you, on any device. Right now it is on this phone only.</div></span><span class="caret"><i class=chev aria-hidden=true></i></span></button>`
      : "") +
    `<button class="rowbtn" data-a="hlabout" data-fid="hl:about"><span><b>${guest ? "2. " : ""}Tell the game about you</b><div class="tiny muted">Your work, your home, the people in your life. All taps, about 2 minutes. Your numbers get sharper.</div></span><span class="caret"><i class=chev aria-hidden=true></i></span></button>` +
    `<button class="rowbtn" data-a="hlfriend" data-fid="hl:friend"><span><b>${guest ? "3. " : ""}Send it to a friend</b><div class="tiny muted">${esc(hlFriendText(c).short)}</div></span><span class="caret"><i class=chev aria-hidden=true></i></span></button>` +
    (W && W.msg ? `<div class="small" role="status" data-fid="hl:msg">${esc(W.msg)}</div>` : "") +
    `<button class="ghost wide" data-a="hllater">Later. Everything stays on Home.</button>`
  );
}
/* Part of cbEndView() in couldbe.js (Nov 29 2026, the panel: "Tom will trust it because of the math page"). Show the
   math of the result, collapsed: the numbers derive() already has, as arithmetic a player can redo, and the link to the
   page with every formula and source. No new math. */
const HL_MATH_URL = "https://github.com/Sapphirestoneage/Slam/blob/main/game/MATH-GAME.md";
function hlMath(c) {
  try {
    const d = derive(c),
      O = workOptional(c),
      $ = v => money(Math.round(v)),
      L = [
        `Spending a year: ${$(c.spend * 12)}. Divided by the 4% withdrawal rate (25 times) = ${$(d.fiBase)}.`,
        d.fi !== d.fiBase
          ? `What Social Security or a pension pays for you is taken off, plus the years before it starts: FI number to stop today ${$(d.fi)}.`
          : "",
        O.mo != null
          ? O.mo <= 0
            ? `Invested ${$(c.inv)}: that already covers it.`
            : `Your plan, month by month: ${$(d.save)} a year is kept. It fills the emergency fund, then clears high-interest debt and pays for your goals, then it is invested. With the ${$(c.inv)} invested today, growing 7% a year after inflation, it reaches the FI number of that age in ${durS(O.mo)}: about age ${O.at}${Math.round(O.need) !== Math.round(d.fi) ? ", when the number is " + $(O.need) : ""}.`
          : `At ${$(d.save)} a year saved, the invested money does not reach the FI number yet. Each move on your list changes that.`,
        runDebtWords(c),
        "Numbers you tapped as a range use the middle of the range, and stay a Guess until you change them.",
      ].filter(Boolean);
    return `<details class="math" data-fid="hl:math"><summary>Show the math</summary><div class="inner tiny stack" style="gap:4px">${L.map(x => `<div>${esc(x)}</div>`).join("")}<a class="door-link" href="${HL_MATH_URL}" target="_blank" rel="noopener">Every formula, with its source</a></div></details>`;
  } catch (e) {
    report(e, "hello.js: hlMath");
    return "";
  }
}
/* The words a player sends a friend (Nov 29 2026, the marketing pass: every result is a post). Only the age, never an
   amount. { short: the line on the button, text: the message, url }. */
/* The link in a share: the address the game is open at (fdLink, features/founding.js). */
const hlUrl = () => (typeof fdLink === "function" ? fdLink("") : "");
function hlFriendText(c) {
  let age = null;
  try {
    const at = workOptional(c).at;
    /* the age is the hook only when it is something to share: before 67, the usual retirement age (Nov 29 2026) */
    age = at != null && at < 67 ? at : null;
  } catch (e) {
    report(e, "hello.js: hlFriendText");
  }
  return age
    ? {
        short: `"Work could be optional for me at ${age}. Bet you can't beat it."`,
        text: `SLAM says work could be optional for me at ${age}. Bet you can't beat it. 2 minutes, all taps, free:`,
        url: hlUrl(),
      }
    : {
        short: `"Find out when work could be optional for you. 2 minutes."`,
        text: "I just tried SLAM: it shows when work could be optional for you. 2 minutes, all taps, free:",
        url: hlUrl(),
      };
}
/* Send: the phone's share sheet when there is one, else the words and the link go to the clipboard. */
function hlFriendSend() {
  const T = hlFriendText(C()),
    done = m => {
      if (W && W.kind === "hl") {
        W.msg = m;
        drawSheet();
      } else if (typeof toast === "function") toast(m);
    };
  try {
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      const p = navigator.share({ title: "SLAM the Game", text: T.text, url: T.url });
      if (p && p.catch) p.catch(e => report(e, "hello.js: hlFriendSend share"));
      return;
    }
    if (typeof navigator !== "undefined" && navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard
        .writeText(T.text + " " + T.url)
        .then(() => done("Copied. Paste it in a text to a friend."))
        .catch(e => {
          report(e, "hello.js: hlFriendSend copy");
          done(T.text + " " + T.url);
        });
      return;
    }
    done(T.text + " " + T.url);
  } catch (e) {
    report(e, "hello.js: hlFriendSend");
  }
}
Object.assign(ACT, {
  hlfriend: () => hlFriendSend(),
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
