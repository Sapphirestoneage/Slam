/* ============================================================================
   SLAM the Game: core/retire.js
   PURPOSE     The address /game/ is retired as a front door (SLAM-LADDER-1, Run 0, 2026-12-19). A visitor
               who opens it goes to the home page of the site. The game is now the "Game mode" of an
               account: the account opens it with ?play=1, and this browser remembers that.
   INPUT       The address of the page, the note of this browser (slam_game_mode), and whether a test
               tool drives the browser.
   OUTPUT      2 functions: rtStay, rtGo.
   DEPENDS ON  Nothing. index.html loads this file first, before each other script.
   RULES       Nothing is deleted: the saved game of this browser and the game of an account stay as they
               are. The pages coach.html, admin.html and session.html do not load this file. A browser
               that a test tool drives stays in the game, so the walks of tools/ still open /game/.
   STATE       The note slam_game_mode ("1") in the storage of the browser.
   ========================================================================= */
/* Does this visit stay in the game? Yes with ?play=1, with the note of an earlier ?play=1, or for a test tool. */
function rtStay(search, note, robot) {
  return /[?&]play=1(&|$)/.test(String(search || "")) || note === "1" || robot === true;
}
/* Sends a visitor of /game/ to the home page of the site, or keeps the note and stays. */
function rtGo(win) {
  try {
    if (!win || !win.location || !win.location.replace) return false;
    let note = null;
    try {
      note = win.localStorage.getItem("slam_game_mode");
    } catch (e) {
      note = null; /* a browser that blocks its storage: the address alone decides */
    }
    if (rtStay(win.location.search, note, !!(win.navigator && win.navigator.webdriver))) {
      try {
        if (note !== "1" && /[?&]play=1(&|$)/.test(win.location.search))
          win.localStorage.setItem("slam_game_mode", "1");
      } catch (e) {
        note = null;
      }
      return false;
    }
    win.location.replace("../");
    return true;
  } catch (e) {
    return false; /* report.js is not loaded yet. A failure here must never block the game. */
  }
}
if (typeof window !== "undefined" && typeof location !== "undefined") rtGo(window);
