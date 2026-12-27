/* ============================================================================
   SLAM the Game: tests/harness.cjs (the test harness)
   PURPOSE     Load all game scripts in one Node.js process, then run test files in the same scope.
   USAGE       node game/tests/harness.cjs game/tests/fork-theory.js [more files]
   INPUT       ../index.html gives the script list and the load order.
   OUTPUT      One line for each failed check, then "<n> ok, <m> failed".
   DEPENDS ON  All game scripts. No package from npm.
   HOW         The game uses classic browser scripts with one global scope.
               The harness makes a small stand-in for the browser (document, localStorage).
               It runs each script in the load order, one at a time, in the global scope.
               The browser does the same. Thus a function from a later file does not exist
               while an earlier file runs. Then the harness runs the test files in the same scope.
   HELPERS     X(action, v, k, extra)  Send a tap to ACT[action].
               app()                   The HTML of the main screen.
               ov()                    The HTML of the open sheet.
               chk(name, ok, info)     Record one check.
               clean(html)             False if the HTML shows undefined, NaN or null.
               junk(html)              The text near the first such defect.
               oneSay(list, k, v)      Answer one small question (features/oneq.js) as a player does: open it, then tap
                                       the option with this value, or type it. No v: "I don't know yet".
               skip(why)               Say that this file cannot run here. The runner shows the reason.
               GAME_DIR                The path of the folder game/.
   PRIVATE     The add-on content is not in this repository. To test it, set the environment
               variable SLAM_PACKS_BOOT to a private file that exports a function. The function
               returns the add-on start-up code. A test that needs add-ons examines
               "typeof PKSET" and does nothing when it is absent.
   ========================================================================= */
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const GAME_DIR = process.env.GD || path.join(__dirname, "..") + path.sep;

// A minimal browser stand-in. Each selector gets one element with innerHTML.
const els = {};
const makeEl = () => ({ innerHTML: "", querySelector: () => null });
global.els = els;
global.document = {
  querySelector: s => (els[s] = els[s] || makeEl()),
  addEventListener: () => {},
  getElementById: () => null,
};
global.window = global;
// The tests never reach the network. Node has a real fetch, and the game's public key is in its files, so a game
// script that sends something (a report, a counter) would write a row into the live database from every test run.
// Here it gets "no network in tests", as on a device that is offline. A test that needs an answer puts its own
// stand-in in global.fetch. global.netAsks counts the asks, so a test can say that nothing tried to leave.
global.netAsks = [];
global.fetch = async u => {
  global.netAsks.push(String(u).slice(0, 120));
  throw new Error("no network in tests: " + String(u).slice(0, 80));
};
global.scrollTo = () => {};
global.localStorage = { getItem: () => null, setItem: () => {} };
global.navigator = { clipboard: { writeText: () => Promise.resolve() } };
global.require = require; // A private test can read files.

// A test that depends on the day pins the clock: pinClock("2026-11-20T15:00:00Z"). From that line on, new Date()
// and Date.now() give that moment, for the test and for the game scripts. Each test file runs in its own process,
// so the real clock does not need to be put back.
global.pinClock = at => {
  const Real = Date,
    t = new Real(at).getTime();
  global.Date = class extends Real {
    constructor(...a) {
      if (a.length) super(...a);
      else super(t);
    }
    static now() {
      return t;
    }
  };
};

// The script list comes from index.html, so the tests always use the real load order.
const order = fs
  .readFileSync(GAME_DIR + "index.html", "utf8")
  .match(/<script src="([a-z0-9\/-]+\.js)(\?v=[0-9a-f]*)?"/g)
  .map(s => s.match(/"([^"?]+)/)[1])
  /* The Supabase library (vendor/supabase.js) is left out: the tests run with no database, as they did when the page
     loaded it from a CDN, which this list never matched. */
  .filter(f => f !== "vendor/supabase.js");

// The engine is core/engine.js and its parts (core/engine-map.js and the others), in the load order. A test that
// runs the engine alone, with no screen, reads this list.
global.ENGINE_FILES = order.filter(f => /^core\/engine(-[a-z]+)?\.js$/.test(f));

// Run one text as a classic script. Its top-level names stay in the global scope for the next script.
const run = (code, name) => vm.runInThisContext(code, { filename: name });

for (const f of order) run(fs.readFileSync(GAME_DIR + f, "utf8"), GAME_DIR + f);
if (process.env.SLAM_PACKS_BOOT) run(require(process.env.SLAM_PACKS_BOOT)(fs), "add-on start-up code");

// The helpers for the test files. They are text, because they must run in the global scope, after the game scripts.
global.GAME_DIR = GAME_DIR;
run(
  `
/* X(action, v, k, extra): send one tap to ACT[action]. v and k are the data-v and data-k values of the button. */
const X = (a, v, k, x) => ACT[a]({ dataset: Object.assign({ a, v, k }, x || {}) });

/* app(): the HTML of the main screen. ov(): the HTML of the open sheet. */
const app = () => els['#app'].innerHTML,
  ov = () => els['#ov'].innerHTML;

/* chk(name, cond, info): record one check. A failed check prints its name and the info. */
let fails = 0,
  oks = 0;
const chk = (name, cond, info) => {
  if (!cond) {
    console.log('FAIL', name, info === undefined ? '' : info);
    fails++;
  } else oks++;
};

/* oneSay(list, k, v): answer the small question k of a list, in the open sheet. true when the question was there. */
const oneSay = (list, k, v) => {
  X('oqopen', list, k);
  const Q = oqNow();
  if (!Q || Q.x.k !== k) return false;
  const i = v === undefined ? -1 : Q.x.opts.findIndex(o => o[0] === v);
  if (v === undefined) X('oqidk');
  else if (i >= 0) X('oqset', String(i));
  else if (Q.x.typed === 'text') {
    W.o.oqt = v;
    X('oqsay');
  } else {
    if (!oqTyping(Q.x)) X('oqtype');
    W.o.oq = v;
    X('oqput');
  }
  return true;
};

/* skip(why): say that this file cannot run here. The runner shows the reason. */
const skip = why => console.log('SKIP ' + why);

/* clean(html): false if the HTML shows undefined, NaN, null or [object. The values of data-v are ignored. */
const clean = h => !/undefined|NaN|\\bnull\\b|\\[object/.test(h.replace(/data-v="[^"]*"/g, ''));

/* junk(html): the 40 characters before and after the first such defect. */
const junk = h => (h.replace(/data-v="[^"]*"/g, '').match(/.{40}(undefined|NaN|\\bnull\\b|\\[object).{40}/) || [''])[0];

/* Switches in screens/ux.js. HOME_MORE and ME_MORE: show all parts of the Home tab and the Me tab.
   UX_NOSAMPLE = false: the sample game shows with no welcome screen in front of it.
   BIG: no game script in this repository reads it. */
/* The switch in core/soon.js. "now": an error that the game would cover with the card "Coming soon" is thrown
   at once, so a test fails on a real defect. coming-soon.js sets it to "none" for its own checks. */
SOON_AFTER = "now";
BIG = true;
HOME_MORE = true;
ME_MORE = true;
UX_NOSAMPLE = false;

/* crawl(): an older helper for private test files. It does nothing. */
const crawl = () => 0;
`,
  "test helpers"
);
for (const f of process.argv.slice(2)) run(fs.readFileSync(f, "utf8"), f);
/* The totals print when nothing is left to run, so a check inside a promise (the solver of the retirement engine) counts too. */
run(`process.once('beforeExit', () => console.log(oks+' ok, '+fails+' failed'));`, "totals");
