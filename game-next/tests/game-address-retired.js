/* ============================================================================
   SLAM the Game, test: tests/game-address-retired.js
   PURPOSE     Examine the retired front door: a visitor of /game/ goes to the home page of the site,
               an account that opens the game with ?play=1 stays, and that browser stays on later visits.
   INPUT       The game scripts, loaded by harness.cjs in the order of index.html.
   OUTPUT      One result for each chk() call. The harness prints each failed check.
   DEPENDS ON  tests/harness.cjs. Examines: core/retire.js, index.html.
   RULES       The test uses a stand-in for the window. It changes no profile.
   ========================================================================= */
{
  const fs = require("fs"),
    win = (search, note, robot) => {
      const w = {
        went: null,
        kept: {},
        location: { search, replace: u => (w.went = u) },
        localStorage: { getItem: () => note, setItem: (k, v) => (w.kept[k] = v) },
        navigator: { webdriver: !!robot },
      };
      return w;
    };
  let w = win("", null);
  chk("a visitor of /game/ goes to the home page of the site", rtGo(w) === true && w.went === "../");
  w = win("?ref=abc", null);
  chk("a visitor with an old share link goes there too", rtGo(w) === true && w.went === "../");
  w = win("?play=1", null);
  chk("the account opens the game with ?play=1: it stays", rtGo(w) === false && w.went === null);
  chk("and this browser keeps a note", w.kept.slam_game_mode === "1");
  w = win("", "1");
  chk("a later visit of that browser stays, with no ?play=1", rtGo(w) === false && w.went === null);
  w = win("?x=1&play=1&y=2", null);
  chk("?play=1 counts in any place of the address", rtGo(w) === false);
  w = win("?play=10", null);
  chk("?play=10 is not ?play=1", rtGo(w) === true);
  w = win("", null, true);
  chk("a browser that a test tool drives stays in the game", rtGo(w) === false && w.went === null);
  const blocked = {
    went: null,
    location: { search: "", replace: u => (blocked.went = u) },
    localStorage: {
      getItem: () => {
        throw new Error("storage is blocked");
      },
    },
  };
  chk("a browser with blocked storage still goes to the home page", rtGo(blocked) === true && blocked.went === "../");
  chk("with no window, nothing occurs", rtGo(null) === false);
  const idx = fs.readFileSync(GAME_DIR + "index.html", "utf8"),
    first = (idx.match(/<script src="([a-z0-9\/-]+\.js)/) || [])[1];
  chk("index.html loads core/retire.js before each other script", first === "core/retire.js", first);
  chk(
    "the coach page, the admin page and the session page do not load it",
    ["coach.html", "admin.html", "session.html"].every(
      f => !/core\/retire\.js/.test(fs.readFileSync(GAME_DIR + f, "utf8"))
    )
  );
}
