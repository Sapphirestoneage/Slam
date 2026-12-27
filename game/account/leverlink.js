/* ============================================================================
   SLAM the Game: account/leverlink.js
   PURPOSE     The biggest lever as a link of its own, with the result on it. The player sends it; the person who
               opens it sees the result on the landing with no account, and one button to find their own (the free
               page biggest-lever.html: three numbers, no sign-up).
   INPUT       The address of the page: ?lever=spend (one of LKF_NAMES), &guess=1 (it stands on a guess), &yr=3600
               (dollars a year, only when the player ticked it).
   OUTPUT      LKF_NAMES. Functions: lkfRead (a link, made safe), lkfUrl (the link), lkfPeek (part of doorPeek in door.js),
               lkfLine (part of lvSheet in lever.js), lkfSharePart (the share screen of lvSheet), lkfBoot. Actions (ACT,
               added by lkfActs when the page has loaded): lkfamt, lkfcopy, lkfsend.
   DEPENDS ON  core/report.js.
   USES LATER  Names from files that the browser loads later, used only after the page has loaded: screens/ui.js
               (ACT, W, head, money, drawSheet), features/lever.js (lvRank), features/ask.js (askBtn).
   RULES       No money number is in the link unless the player ticks it, and no name is ever in it. Only known
               values are read from an address.
   STATE       LKF.from (what the address of this page says, or null).
   ========================================================================= */
const LKF_NAMES = {
  earn: ["Earn more", "A raise, a better job or side income"],
  spend: ["Spend less", "Trimming a tenth of what goes out"],
  protect: ["Stop paying interest", "Clearing the debt that costs the most"],
  grow: ["Keep more growth", "Fees, idle cash and a match at work"],
  stretch: ["Stretch it", "Card rewards and bank bonuses"],
  keep: ["Keep more after taxes", "A tax-favored account first"],
};
const LKF = { from: null };
const LKF_PAGE = "../biggest-lever.html?from=share";
function lkfRead(search) {
  const q = new URLSearchParams(search || ""),
    k = q.get("lever"),
    yr = q.get("yr") || "";
  if (!k || !Object.prototype.hasOwnProperty.call(LKF_NAMES, k)) return null;
  return { k, guess: q.get("guess") === "1", yr: /^\d{1,7}$/.test(yr) && +yr > 0 ? +yr : null };
}
/* x: a lever of lvLevers. guess: it stands on a guess. amt: true only when the player ticked the amount. */
function lkfUrl(x, guess, amt, href) {
  const base = String(href || (typeof location !== "undefined" ? location.origin + location.pathname : ""))
    .split("?")[0]
    .split("#")[0];
  return base + "?lever=" + x.k + (guess ? "&guess=1" : "") + (amt ? "&yr=" + Math.round(x.yr) : "");
}
const lkfMoney = n => "$" + n.toLocaleString("en-US");
/* The result on the landing, in place of the example. "" for a visitor with no such link. */
function lkfPeek() {
  const r = LKF.from;
  if (!r) return "";
  return `<div class="door-peek" data-fid="door:lever" aria-label="A result someone shared"><span class="pk-l">Shared with you: their biggest lever</span><span class="pk-n">${LKF_NAMES[r.k][0]}</span><span class="pk-s">${LKF_NAMES[r.k][1]}.${r.yr ? " Worth about " + lkfMoney(r.yr) + " a year to them." : ""}${r.guess ? " It stands on a guess so far." : ""} Yours can be a different one.</span></div><a class="door-sheet" href="${LKF_PAGE}">Find my biggest lever: three numbers, no sign-up</a>`;
}
/* The same, for a player who opens a link inside the game. */
function lkfLine() {
  const r = LKF.from;
  return r
    ? `<div class="tile small" data-fid="lk:from"><b>Shared with you:</b> their biggest lever is ${LKF_NAMES[r.k][0].toLowerCase()}${r.yr ? ", about " + lkfMoney(r.yr) + " a year" : ""}.${r.guess ? " It stands on a guess so far." : ""} Yours is below.</div>`
    : "";
}
/* Which lever goes on the link: the biggest one in the player's own hands, or the one that is not promised. */
function lkfPick(R0) {
  return R0.sure ? { x: R0.sure, guess: R0.sureGuess } : R0.swing ? { x: R0.swing, guess: R0.swingGuess } : null;
}
function lkfSharePart(R0) {
  const p = lkfPick(R0),
    back = `<button class="ghost wide slim" data-a="lever">Back to the levers</button>`;
  if (!p)
    return (
      head("Which lever", "Share my biggest lever") +
      `<div class="tile small">No lever is open right now, so there is nothing to share yet.</div>` +
      back
    );
  const amt = !!W.lkfamt;
  return (
    head("Which lever", "Share my biggest lever") +
    `<div class="tile stack" style="gap:4px;text-align:center" data-fid="lk:card"><div class="tiny muted">What they see</div><div class="bignum">${LKF_NAMES[p.x.k][0]}</div><div class="small">${LKF_NAMES[p.x.k][1]}.${amt ? " Worth about " + money(Math.round(p.x.yr)) + " a year." : ""}</div>${p.guess ? `<div class="tiny muted">The link says that it stands on a guess so far.</div>` : ""}</div>` +
    `<button class="rowbtn" data-a="lkfamt" role="checkbox" aria-checked="${amt}"><span><b>${amt ? "✓ " : ""}Show the amount</b><div class="tiny muted">${amt ? "The link holds " + money(Math.round(p.x.yr)) + " a year." : "Off: no money number is in the link."}</div></span></button>` +
    `<div class="field"><label class="small" for="lkurl">The link</label><input id="lkurl" type="text" readonly value="${esc(lkfUrl(p.x, p.guess, amt))}"></div>` +
    askBtn("lkfcopy", W.copied ? "Copied ✓" : "Copy the link", "primary") +
    (typeof navigator !== "undefined" && navigator.share ? askBtn("lkfsend", "Send it", "ghost") : "") +
    `<div class="tiny muted">Your name is not in it. They need no account: they see this and can find their own.</div>` +
    back
  );
}
function lkfNow() {
  const p = lkfPick(lvRank(C(), D || derive(C())));
  return p ? lkfUrl(p.x, p.guess, !!(W && W.lkfamt)) : "";
}
function lkfActs() {
  Object.assign(ACT, {
    lkfamt: () => {
      W.lkfamt = !W.lkfamt;
      W.copied = false;
      drawSheet();
    },
    lkfcopy: () => {
      try {
        const p = navigator.clipboard.writeText(lkfNow());
        if (p && p.catch) p.catch(e => report(e, "leverlink.js: lkfcopy (2)"));
      } catch (e) {
        report(e, "leverlink.js: lkfcopy");
      }
      W.copied = true;
      drawSheet();
    },
    lkfsend: () => {
      try {
        navigator.share({ title: "SLAM the Game", text: "My biggest lever. What's yours?", url: lkfNow() }).then(
          () => {},
          () => {}
        );
      } catch (e) {
        report(e, "leverlink.js: lkfsend");
      }
    },
  });
}
/* A player who opens a link inside their own game goes to their own levers, one time. */
function lkfBoot() {
  if (!LKF.from || typeof document === "undefined" || !document.getElementById || !document.getElementById("app"))
    return;
  let n = 0;
  const t = setInterval(() => {
    n++;
    const there = typeof CLOUD === "undefined" || CLOUD.st !== "connecting",
      own = there && !G.demo && !DOOR.el && C() && C().led;
    if (own && !W) ACT.lever();
    if (own || n > 60) clearInterval(t);
  }, 500);
}
if (typeof location !== "undefined") LKF.from = lkfRead(location.search);
