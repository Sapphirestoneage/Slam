/* ============================================================================
   SLAM the Game: account/liveflag.js
   PURPOSE     The ONE switch of Live Session Mode (a coaching call that fills the client's profile while
               the two talk). While LIVE_SESSION_READY is false: the coach page shows the two buttons as a
               calm "Coming soon" card, the session page (session.html) shows the card "Coming soon", no
               player sees any part of the feature, and nothing of it runs. This file also keeps the token
               of an invite link on the device, so the token is not lost when the person confirms the
               email (the same way as ?coach=1 and ?ref= in supa.js).
   INPUT       The address of the page (?invite=token). The browser storage: slam_live_invite.
   OUTPUT      The switches LIVE_SESSION_READY and AI_PASS_READY. Functions: liveOn, aiOn, liveTokenClean, liveTokenKeep, liveToken,
               liveTokenDone, liveBack, liveOurs, liveRowMark. Part of ledRow() in ui.js: ledRowHeard.
               Part of suAcctSheet() in supa.js: acctLiveRow.
   DEPENDS ON  core/report.js. index.html, coach.html and session.html load this file.
   RULES       Set the switch to true only when the tests of the last part of the build pass and the
               owner ran supabase/migrations/20261125210000_live_sessions.sql. The tests set it on by
               themselves. A token is letters and digits only, thus a link cannot carry anything else.
   STATE       LIVE_SESSION_READY, AI_PASS_READY. The browser storage: slam_live_invite.
   ========================================================================= */
let LIVE_SESSION_READY = false;
/* The second switch: the AI pass after the call (Part 8: account/liveai.js and the Edge Function
   supabase/functions/live-ai-pass). While it is false the review has no AI button, and everything else of Live
   Session Mode works. Set it to true only when the owner did each step of docs/AI-PASS-SETUP.md. */
let AI_PASS_READY = false;
/* True when the AI pass is switched on (and Live Session Mode too). */
function aiOn() {
  return liveOn() && AI_PASS_READY === true;
}
const LIVE_KEY = "slam_live_invite";
/* True when Live Session Mode is switched on. Each way into the feature asks this first. */
function liveOn() {
  return LIVE_SESSION_READY === true;
}
/* The token of a link, or "" when the text is not a token. */
function liveTokenClean(s) {
  const t = String(s == null ? "" : s).trim();
  return /^[A-Za-z0-9]{32,80}$/.test(t) ? t : "";
}
/* Read ?invite= from the address and keep it on this device. Returns the token of the address, or "". */
function liveTokenKeep(search, store) {
  if (!liveOn()) return "";
  try {
    const t = liveTokenClean(new URLSearchParams(search || "").get("invite"));
    if (t && store) store.setItem(LIVE_KEY, t);
    return t;
  } catch (e) {
    report(e, "liveflag.js: liveTokenKeep");
    return "";
  }
}
/* The token that waits on this device, or "". */
function liveToken(store) {
  if (!liveOn()) return "";
  try {
    return store ? liveTokenClean(store.getItem(LIVE_KEY)) : "";
  } catch (e) {
    report(e, "liveflag.js: liveToken");
    return "";
  }
}
/* The token has done its work: the account used it, or the link cannot be used. */
function liveTokenDone(store) {
  try {
    if (store) store.removeItem(LIVE_KEY);
  } catch (e) {
    report(e, "liveflag.js: liveTokenDone");
  }
}
/* The game (index.html) calls this when the page loads. The link in the confirmation email can lead to the
   game and not to the session page. When an invite waits on this device, go to the session page: it uses
   the invite and opens the room. Returns the address it goes to, or "" when it does nothing. */
function liveBack(loc, store) {
  if (!liveOn() || !loc || !store) return "";
  const t = liveToken(store);
  if (
    !t ||
    /session\.html$/.test(loc.pathname || "") ||
    /coach\.html$|admin\.html$|privacy\.html$/.test(loc.pathname || "")
  )
    return "";
  const to = String(loc.pathname || "").replace(/[^/]*$/, "") + "session.html" + (loc.search || "") + (loc.hash || "");
  if (typeof loc.replace === "function") loc.replace(to);
  return to;
}
/* IS THIS AMOUNT THE ONE THAT A LIVE SESSION WROTE? x: a row of the game. rr: the record of that row
   (c.x.live.rows[section + ":" + name]). True while the row has the mark h and still holds the amount of
   the call. An amount that the person changed by hand after the call gives false. account/liveland.js
   (lfOpen) and the row of the game below use this one rule. */
function liveOurs(x, rr) {
  return !!x && !!x.h && !!rr && rr.sum === x.amt;
}
/* The small tag of one money row of a profile: "heard" (a Guess that a live session set), "confirmed out
   loud" (Close, by "Confirming" and the client's yes), or "" (no call set this amount). */
function liveRowMark(c, sec, x) {
  const L = c && c.x && c.x.live,
    rr = L && L.rows ? L.rows[sec + ":" + (x && x.k)] : null;
  if (!liveOurs(x, rr)) return "";
  if ((x.cf || 0) >= 3) return "";
  return x.s ? (rr.voice ? "confirmed out loud" : "") : "heard";
}
/* Part of ledRow() in ui.js. A row that a live session set says so, next to Guess or Close. The tag shows
   with the switch off too: it says what is true about a number that is already on the profile. */
function ledRowHeard(h, sec, x) {
  const m = liveRowMark(typeof C === "function" ? C() : null, sec, x);
  if (!m) return h;
  return m === "heard"
    ? h.replace("Guess · tap", () => 'Guess · <span class="lf-heard">heard in your session</span> · tap')
    : h.replace(
        '</span><span class="row">',
        () =>
          '<div class="tiny muted"><span class="lf-heard">confirmed out loud in your session</span></div></span><span class="row">'
      );
}
/* Part of suAcctSheet() in supa.js. A person who already has an account joins a live session from the game: this
   row of My account opens the session page, and that page finds the room that their coach opened (lrMine in
   account/liveroom.js). A new client does not need it: the invite link makes the account and opens the room.
   With the switch off the row is not there. */
function acctLiveRow() {
  if (!liveOn()) return "";
  return `<div class="tile small row between"><span><b>Live session with my coach</b><div class="tiny muted">When your coach starts a session, the room is here. Nothing is heard until you both tap OK.</div></span><a class="ghost" href="./session.html">Open the room</a></div>`;
}
if (typeof location !== "undefined" && typeof localStorage !== "undefined") liveBack(location, localStorage);
