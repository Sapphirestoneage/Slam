/* ============================================================================
   SLAM the Game, test: tests/one-track.js
   PURPOSE     Examine the one track from Start to a Close plan (features/track.js): the bar "Step X of 6" on
               each sheet, no Home detour after the result, no second opening "Am I okay?", one button from
               the reveal to "Make your numbers real", the finish line with move 1 and the one account ask,
               and the row "Continue your plan" on Home after a stop.
   INPUT       The game scripts, loaded by harness.cjs. A stand-in for the page and for the browser storage,
               made here and removed at the end (the same as tests/front-door.js).
   OUTPUT      One result for each chk() call.
   DEPENDS ON  tests/harness.cjs. Examines: features/track.js, and its calls in screens/ui.js, screens/tidy.js,
               features/couldbe.js, features/okay.js, features/results.js.
   ========================================================================= */
{
  const fs = require("fs"),
    G0 = G,
    tab0 = tab,
    doc0 = { ce: document.createElement, body: document.body },
    ls0 = global.localStorage,
    loc0 = global.location,
    store = {},
    all = [],
    kids = {
      get length() {
        return all.filter(e => e.id === "door").length;
      },
      get 0() {
        return all.filter(e => e.id === "door")[0];
      },
    };
  global.localStorage = {
    getItem: k => (k in store ? store[k] : null),
    setItem: (k, v) => (store[k] = String(v)),
    removeItem: k => delete store[k],
    key: i => Object.keys(store)[i],
    get length() {
      return Object.keys(store).length;
    },
  };
  global.location = { search: "?ref=abc123&as=someone", hash: "", href: "https://x/Slam/game/?ref=abc123&as=someone" };
  document.createElement = () => {
    const el = {
      innerHTML: "",
      id: "",
      remove: () => all.splice(all.indexOf(el), 1),
      querySelector: () => null,
      querySelectorAll: () => [],
      style: {},
      classList: { add: () => {}, remove: () => {}, toggle: () => {} },
      setAttribute: () => {},
      appendChild: () => {},
    };
    return el;
  };
  document.body = {
    appendChild: el => all.push(el),
    removeChild: el => all.splice(all.indexOf(el), 1),
    classList: { toggle: () => {} },
    dataset: {},
  };
  const reset = () => {
    all.length = 0;
    Object.keys(store).forEach(k => delete store[k]);
    Object.assign(DOOR, { done: null, want: "", el: null, guest: false, shown: false });
  };
  let gate = null;
  const suGate0 = suGate;
  suGate = (done, mode) => (gate = { done, mode });

  const bar = n => new RegExp("Step " + n + " of 6 · ").test(ov());
  const btns = () => {
    const h = ov(),
      out = [],
      re = /<button([^>]*)>/g;
    let m;
    while ((m = re.exec(h))) {
      const a = m[1],
        g = k => {
          const r = new RegExp(k + '="([^"]*)"').exec(a);
          return r ? r[1] : "";
        };
      out.push({ cls: g("class"), a: g("data-a"), v: g("data-v"), k: g("data-k") });
    }
    return out;
  };
  const SKIP = [
    "close",
    "info",
    "wback",
    "askback",
    "sharpskip",
    "gohome",
    "navclose",
    "navback",
    "navfwd",
    "askno",
    "asknone",
    "menu",
    "navhome",
    "where",
    "nvback",
    "nvfwd",
    "fbrep",
    "sheetrep",
    "tdnav",
    "fwmenu",
    "rpt",
    "fbopen",
    "gloss",
  ];
  const walkSetup = () => {
    const T = (a, v, k) => {
        if (W && W.sm) W.sm.adv = 0;
        X(a, v, k);
      },
      P = n => {
        if (W && W.kind === "setup" && W.step === n) T("wnext");
      },
      R = () => {
        if (W && W.sp && W.sp.at === "reveal") T("spnext");
        if (W && W.sp && W.sp.at === "level") T("spgo");
      };
    T("set", "Established", "work");
    T("tog", "A main job", "incKinds");
    P(1);
    T("set", "Steady", "steady");
    P(1);
    T("set", Object.keys(HOMEMAP)[0], "homeQ");
    T("tog", "On my own", "live");
    P(2);
    T("set", "Single by choice", "rel");
    T("set", "None", "deps");
    T("set", "No one", "share");
    P(3);
    T("tog", "Credit card balance", "debtKinds");
    P(4);
    P(9);
    P(10);
    R();
    P(5);
    P(11);
    T("set", "No", "can1k");
    T("set", "Less than a month", "cover");
    T("set", "No", "invest");
    R();
    P(12);
    R();
    T("set", "I don't know", "taxQ");
    T("set", "I don't know", "matchQ");
    P(8);
    R();
    P(13);
    P(6);
    R();
  };

  /* 1 and 2: the four taps and the result, with the bar */
  reset();
  G = fresh();
  doorGate(() => {});
  doorStart();
  chk("step 1: the bar on What you want", W.kind === "cb" && bar(1));
  X("wnskip");
  X("cbset", "", "", { q: "age", i: 2 });
  X("cbset", "", "", { q: "spend", i: 2 });
  X("cbset", "", "", { q: "inv", i: 2 });
  X("cbset", "", "", { q: "save", i: 3 });
  chk("a new profile starts on the track", !G.demo && C().x.tr && C().x.tr.on === true);
  chk("step 1: the bar on What it is", W.step === "is" && bar(1));
  X("cbgo", "reveal");
  chk("step 2: the bar on the reveal", bar(2));
  X("cbgo", "end");
  chk("the result's one button goes on to About you", /data-a="cbfirst">Next: about you \(step 3 of 6\)</.test(ov()));

  /* 3: no Home detour, no sheet of asks, no second opening */
  X("cbfirst");
  chk("step 3 opens at once: About you, not Home or the sheet of asks", W && W.kind === "setup" && bar(3), W && W.kind);
  chk("no second opening Am I okay?", !/Am I okay\?/.test(ov()));
  chk("the old meter Step X of 4 does not show", !/of 4:/.test(ov()));

  /* 3 and 4: the rounds, then the reveal with one button to step 5 */
  walkSetup();
  chk("step 4: Here's where you stand, with the bar", W && W.kind === "firstplan" && bar(4), W && W.kind);
  chk(
    "the reveal ends on one button to step 5, and no account ask yet",
    /data-a="trsharp">Next: make it real \(step 5 of 6\)</.test(ov()) && !/data-a="doorsave"/.test(ov())
  );

  /* a stop: Home says where to continue, and the row brings the player back */
  closeSheet();
  render();
  chk("Home has the row Continue your plan: step 4 of 6", /Continue your plan: step 4 of 6/.test(app()));
  chk("Home has no account row during the track", !/Unlock your full plan/.test(app()));
  X("trgo", "resume");
  chk("the row opens the reveal again", W && W.kind === "firstplan", W && W.kind);

  /* 5: Make your numbers real, one question after the other, to the finish line */
  X("trsharp");
  chk("step 5: the bar with how many are real", W && W.kind === "sharp" && bar(5) && /0 of \d+ real/.test(ov()));
  let guard = 0,
    last = "";
  while (W && W.kind !== "trfin" && guard++ < 80) {
    const B = btns().filter(b => b.a && !SKIP.includes(b.a)),
      p = B.find(b => /pulse/.test(b.cls)) || B.find(b => /primary/.test(b.cls)) || B[0];
    if (!p) break;
    last = p.a;
    X(p.a, p.v, p.k);
  }
  chk("the track ends on the finish line", W && W.kind === "trfin", [W && W.kind, last]);
  chk("step 6: the full bar", bar(6));
  const h = ov();
  chk(
    "the finish line: plan Close, the era, move 1",
    /Your plan is Close|Your plan is ready/.test(h) && /Move 1/.test(h) && /data-a="trgo">Start move 1</.test(h)
  );
  chk("the account is asked here, once", (h.match(/data-a="doorsave"/g) || []).length === 1);
  chk("the plan is placed and the track is done", C().placed === true && !!C().x.tr.done);
  chk("no undefined, NaN or null on the finish line", clean(h), junk(h));
  X("trgo");
  chk("Start move 1 leaves the track, with no Continue row", !/Continue your plan/.test(app()));

  suGate = suGate0;
  document.createElement = doc0.ce;
  document.body = doc0.body;
  global.localStorage = ls0;
  if (loc0 === undefined) delete global.location;
  else global.location = loc0;
  Object.assign(DOOR, { done: null, want: "", el: null, guest: false, shown: false });
  G = G0;
  tab = tab0;
  W = null;
  SH = null;
}
