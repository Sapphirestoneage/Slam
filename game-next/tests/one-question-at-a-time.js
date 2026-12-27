/* ============================================================================
   SLAM the Game, test: tests/one-question-at-a-time.js
   PURPOSE     Examine the small questions, one at a time, in Goals, the money log and the schedules (Dec 27 2026): the
               part that asks them (a guess of the game is not an answer, an extra is never in the way, nothing
               typed is not a zero), Log money for its four kinds, a schedule, Add a goal, the price and the
               date of a goal, the three steps of its account, and that every question of every list says why
               the game asks and where to look.
   INPUT       The game scripts, loaded by harness.cjs in the order of index.html. One profile that this file makes.
   OUTPUT      One result for each chk() call. The harness prints each failed check.
   DEPENDS ON  tests/harness.cjs (oneSay). Examines: features/oneq.js, features/smallasks.js,
               features/gigasks.js, features/goalwire.js, features/countdown.js, screens/ui-livefixes.js (the money
               log), screens/ui-routines.js, screens/ui-someday.js.
   ========================================================================= */
{
  const n0 = G.chars.length,
    act0 = G.active,
    demo0 = G.demo,
    row = (k, amt, o) => Object.assign({ k, amt, s: true, cf: 3 }, o),
    make = o => {
      const c = Object.assign(newChar(), { led: true, placed: true, age: 32, ret: 60, moves: [], x: {} }, o);
      G.chars.push(c);
      G.active = G.chars.length - 1;
      syncAll(c);
      save();
      go("money");
      return C();
    },
    text = h => h.replace(/<[^>]+>/g, " ").replace(/\s+/g, " "),
    times = (h, re) => (h.match(re) || []).length;
  G.demo = false;
  const kit = make({
    name: "Kit",
    take: 4200,
    spend: 3400,
    incs: [row("A main job", 4000), row("Side gigs", 200)],
    spends: [row("Home", 1500), row("Food", 700), row("Fun and everything else", 1200)],
    cashes: [row("Checking", 1800), row("Savings", 5000)],
    invs: [row("IRA or Roth IRA", 9000)],
    debts: [row("Credit card", 900, { rate: 24, pay: 60 }), row("Car loan", 7000, { rate: 6, pay: 250 })],
  });
  /* its side money is marked as taxed, so logging it asks nothing more */
  kit.x.tax = { src: { "Side gigs": false } };

  /* ---------- the money log ---------- */
  X("flow", "");
  let h = ov();
  chk(
    "Log money starts with one question: what happened, with why we ask and where to look",
    /Log money/.test(h) &&
      /What happened\?/.test(h) &&
      times(h, /Why we ask:/g) === 1 &&
      times(h, /Where to look:/g) === 1 &&
      times(h, /data-a="ftype"/g) === 4 &&
      clean(h),
    junk(h)
  );
  X("ftype", "out");
  h = ov();
  chk(
    "money spent: how much comes first, by itself",
    /Question 1 of 3/.test(h) &&
      /How much did you spend\?/.test(h) &&
      !/What was it for\?/.test(h) &&
      !/How did you pay\?/.test(h) &&
      times(h, /<h2/g) === 2 &&
      !/data-a="oqidk"/.test(h) &&
      clean(h),
    junk(h)
  );
  X("oqtype");
  X("oqput");
  chk("nothing typed is not $0: the question stays", W.oq.k === "amt" && !(W.o.amt > 0));
  W.o.oq = 63;
  X("oqput");
  h = ov();
  chk(
    "then what it was for, each kind with the line that says what goes there",
    W.o.amt === 63 &&
      /What was it for\?/.test(h) &&
      SPEND_K.every(k => h.includes(esc(k)) && h.includes(SPEND_ONE[k])) &&
      clean(h),
    junk(h)
  );
  X("oqset", String(SPEND_K.indexOf("Food")));
  h = ov();
  chk(
    "then how you paid: the two accounts and the card, and what a card does",
    /How did you pay\?/.test(h) &&
      />Checking</.test(h) &&
      />Savings</.test(h) &&
      />Credit card</.test(h) &&
      !/>Car loan</.test(h) &&
      /Paying with a card adds to what you owe on it\./.test(h)
  );
  X("oqset", "0");
  h = ov();
  chk(
    "then the entry as a short list, and one button that logs it",
    !W.oq &&
      /\$63/.test(h) &&
      /What it was for/.test(h) &&
      />Food</.test(h) &&
      times(h, /class="primary/g) === 1 &&
      /data-a="fsave"/.test(h) &&
      clean(h),
    junk(h)
  );
  chk("nothing is kept before that button", kit.moves.length === 0 && kit.cashes[0].amt === 1800);
  X("oqopen", "flow", "from");
  chk(
    "a row of the list opens its question again, alone",
    W.oq.one === true && /Keep this answer/.test(ov()) && !/, next/.test(ov())
  );
  X("oqset", "1");
  chk("and the list comes back with the new answer", !W.oq && />Savings</.test(ov()));
  X("oqopen", "flow", "from");
  X("oqset", "0");
  X("fsave");
  chk(
    "logged: $63 of Food out of Checking",
    kit.cashes[0].amt === 1737 && kit.moves.length === 1 && kit.moves[0].amt === 63 && kit.moves[0].cat === "Food"
  );
  X("close");

  /* money that came in */
  X("flow", "in");
  X("oqset", "3");
  chk(
    "money in: $100, then where it came from, which can be skipped",
    W.o.amt === 100 && W.oq.k === "src" && /Skip this one/.test(ov())
  );
  X("oqidk");
  h = ov();
  chk(
    "a skipped answer stays open, and the next question comes",
    W.oq.k === "to" && W.o.src === null && />IRA or Roth IRA</.test(h)
  );
  X("oqset", "1");
  chk(
    "the list says the skipped one has no answer yet",
    /Where it came from<div class="tiny muted">Not answered yet</.test(ov())
  );
  X("fsave");
  chk("$100 into Savings", kit.cashes[1].amt === 5100);
  X("close");

  /* a debt payment, and a move */
  X("flow", "pay");
  X("oqset", "2");
  chk("a debt paid: only debts with a balance are offered", />Credit card</.test(ov()) && />Car loan</.test(ov()));
  X("oqset", "0");
  X("oqset", "0");
  X("fsave");
  chk("$50 less owed on the card, $50 less in Checking", kit.debts[0].amt === 850 && kit.cashes[0].amt === 1687);
  X("close");
  X("flow", "xfer");
  X("oqset", "2");
  X("oqset", "0");
  chk(
    "a move never goes to the account it leaves",
    W.oq.k === "to" && !/>Checking</.test(ov()) && />Savings</.test(ov())
  );
  X("oqset", "0");
  X("fsave");
  chk("$50 from Checking to Savings", kit.cashes[0].amt === 1637 && kit.cashes[1].amt === 5150);
  X("close");

  /* the entry cannot be kept while a needed answer is open */
  X("flow", "out");
  X("oqset", "1");
  X("oqclose");
  chk("See this entry shows the open rows", /Tap to answer/.test(ov()));
  const m0 = kit.moves.length;
  X("fsave");
  chk(
    "Log it with an open answer opens that question, and says so in one line",
    kit.moves.length === m0 && W.oq && W.oq.k === "cat" && /This one still needs an answer\./.test(ov())
  );
  X("close");
  X("safe");
  W.o.amt = 45;
  X("safelog");
  chk(
    "Safe to spend hands its amount over, so the log asks the next thing",
    W.o.amt === 45 && W.o.t === "out" && W.oq.k === "cat" && /Question 2 of 3/.test(ov())
  );
  X("close");

  /* one account, no debt: what has one answer is filled in, and what cannot be logged says so */
  const una = make({
    name: "Una",
    take: 2000,
    spend: 1500,
    incs: [row("A main job", 2000)],
    spends: [row("Home", 1500)],
    cashes: [row("Checking", 300)],
    invs: [],
    debts: [],
  });
  X("flow", "out");
  X("oqset", "0");
  X("oqset", "0");
  chk(
    "one account and no card: how you paid needs no question",
    !W.oq && W.o.from === "cash:0" && />Checking</.test(ov())
  );
  X("close");
  X("flow", "pay");
  chk(
    "no debt on the list: one plain line, no question",
    /You have no debts listed\./.test(ov()) && !W.oq && !/data-a="fsave"/.test(ov()) && clean(ov())
  );
  X("close");
  X("flow", "xfer");
  chk("one account: a move needs two", /A move needs two accounts on your list\./.test(ov()));
  X("close");

  /* ---------- a schedule ---------- */
  G.active = G.chars.indexOf(kit);
  X("rnew");
  chk(
    "a schedule starts with what repeats, with why and where",
    /What repeats\?/.test(ov()) && times(ov(), /Why we ask:/g) === 1 && clean(ov())
  );
  X("oqset", "0");
  chk(
    "the count follows the answer: six questions",
    /Question 2 of 6|Question 2 of 7/.test(ov()) && W.oq.k === "amt",
    text(ov()).slice(0, 120)
  );
  oneSay("rt", "amt", 60);
  ["to", "from", "every", "start"].forEach(k =>
    oneSay("rt", k, { to: "debt:0", from: "cash:0", every: "month", start: "1" }[k])
  );
  X("rsave");
  chk(
    "Set this schedule with one open answer opens it",
    W.oq && W.oq.k === "auto" && (kit.routines || []).length === 0,
    W.oq && W.oq.k
  );
  X("oqset", "1");
  h = ov();
  chk(
    "the schedule as a short list",
    /No, I do it by hand/.test(h) && /Once a month/.test(h) && />Credit card</.test(h) && clean(h),
    junk(h)
  );
  X("rsave");
  const r = kit.routines[0];
  chk(
    "the schedule is kept as before: $60 to the card once a month from tomorrow, by hand",
    r &&
      r.t === "pay" &&
      r.amt === 60 &&
      r.to === "debt:0" &&
      r.from === "cash:0" &&
      r.every === "month" &&
      r.auto === false &&
      r.next === addDays(todayISO(), 1),
    JSON.stringify(r)
  );
  X("close");

  /* ---------- Add a goal ---------- */
  X("gadd");
  h = ov();
  chk(
    "Add a goal: each kind is a row with its line, and why we ask",
    /What's the goal\?/.test(h) &&
      GOAL_K.every(k => h.includes(esc(k[0]))) &&
      /Why we ask:/.test(h) &&
      /Question 1 of/.test(h) &&
      clean(h),
    junk(h)
  );
  oneSay("gadd", "k", "Trip");
  X("oqclose");
  X("oqlast", "gadd");
  h = ov();
  const typical = goalTypical(kit, "Trip");
  chk(
    "the price starts at the game's number, and it says SLAM's own guess",
    /About how much will it cost\?/.test(h) &&
      /SLAM's own guess/.test(h) &&
      h.includes(money(typical)) &&
      /Use this, next/.test(h) &&
      /Question 2 of 3/.test(h),
    text(h).slice(0, 200)
  );
  X("oqkeep");
  chk("taking the guess keeps it a guess", W.o.cost === typical && W.o.s === false && !W.oq);
  h = ov();
  chk(
    "the last question is its place in the plan, with why and where, and the name and the date folded",
    /Question 3 of 3/.test(h) &&
      /When do you want to start saving for it\?/.test(h) &&
      times(h, /Why we ask:/g) === 1 &&
      /Add a name or a date\. You can skip this/.test(h) &&
      /Its name<div class="tiny muted">Not answered yet/.test(h) &&
      clean(h),
    junk(h)
  );
  X("oqopen", "gadd", "n");
  chk(
    "an extra says that it is one",
    /An extra\. You can skip it\./.test(ov()) && /<input type="text" id="oqt"/.test(ov())
  );
  W.o.oqt = "Lisbon in May";
  X("oqsay");
  oneSay("gadd", "by", 12);
  oneSay("gadd", "cost", goalAmts(kit, "Trip")[0]);
  chk("a tap on an amount makes the price the player's", W.o.s === true && !/SLAM's own guess/.test(ov()));
  X("gplace", "");
  const g = kit.goals[kit.goals.length - 1];
  chk(
    "the goal is kept: the name, the price, a date a year from now, no era yet",
    g.n === "Lisbon in May" &&
      g.k === "Trip" &&
      g.s === true &&
      g.cost === goalAmts(kit, "Trip")[0] &&
      g.era === null &&
      g.byDate === addDays(todayISO(), Math.round(12 * 30.44)),
    JSON.stringify(g)
  );

  /* the goal's own sheet: its price and its date */
  chk(
    "the sheet of the goal has no open question of its own",
    W.kind === "goal" && !W.oq && /data-a="oqopen" data-v="goalq" data-k="cost"/.test(ov())
  );
  X("oqopen", "goalq", "cost");
  h = ov();
  chk(
    "a tap on Change shows the price question, by itself",
    times(h, /Why we ask:/g) === 1 && !/Saved for it so far/.test(h) && clean(h),
    junk(h)
  );
  X("oqtype");
  W.o.oq = 2750;
  X("oqput");
  chk("a typed price is kept and the sheet is back", g.cost === 2750 && /Saved for it so far/.test(ov()));
  oneSay("goalq", "by", 0);
  chk("No date takes the date off", g.byDate === null && /No date set/.test(ov()));

  /* its account, in three steps */
  X("wire", g.id);
  const steps = [];
  steps.push(ov());
  X("wacct", "cash:1");
  steps.push(ov());
  X("wamt", "250", "11");
  steps.push(ov());
  chk(
    "the account, the amount and the day: one question each, with why and where",
    steps.every(s => times(s, /Why we ask:/g) === 1 && times(s, /Where to look:/g) === 1 && clean(s)),
    steps.map(s => times(s, /Why we ask:/g)).join()
  );
  X("close");

  /* ---------- every question of every list ---------- */
  kit.incs[1].amt = 900;
  kit.x.tax = {};
  kit.x.gapps = {
    days: 7,
    list: [{ id: "a1", name: "Uber", earned: 500, fee: 90, tips: null, landed: null, hold: null, payout: null }],
  };
  kit.goals.push(
    { id: "gh", n: "A home", k: "Home", cost: 60000, fund: 0, s: false },
    { id: "gq", n: "Quit my job", k: "Quit my job", cost: 9000, fund: 0, s: false }
  );
  const seen = [],
    look = (id, open) => {
      open();
      const L = oqList(id, kit);
      L.forEach(x => seen.push(Object.assign({ list: id }, x)));
      return L.length;
    },
    gig = tab => () => X("gig", tab);
  const lists = {
    flow: ["in", "out", "pay", "xfer"].map(t => () => X("flow", t)),
    rt: ["pay", "xfer"].map(t => () => openRoutine({ t })),
    gadd: GOAL_K.map(k => () => {
      X("gadd");
      W.o.k = k[0];
    }),
    goalq: [() => X("goal", g.id)],
    cdn: [g.id, "gh", "gq"].map(id => () => X("cdn", id)),
    biz: [gig("profit")],
    gxtax: [gig("tax")],
    gxsh: [
      () => {
        gxShPut(kit, "last", 4000, 2);
        X("gig");
      },
    ],
    gxpay: [gig("pay")],
    gxfloor: [gig("floor")],
    gxoffer: [gig("floor")],
    gxinv: [
      () => {
        X("gig", "more");
        X("gxinvnew");
      },
    ],
    gxpf: [
      () => {
        X("gig", "more");
        X("gxpf", "mine");
      },
    ],
    gaadd: [
      () => {
        X("gigapps");
        X("ganew");
        W.ga.app = "Another app";
      },
    ],
    garow: [
      () => {
        X("gigapps");
        X("garow", "a1");
      },
    ],
    gastretch: [() => X("gigapps")],
  };
  const empty = Object.keys(lists).filter(id => !lists[id].map(f => look(id, f)).every(n => n > 0));
  chk("each list has its questions in its own sheet", !empty.length, empty.join());
  const names = Object.keys(OQ).filter(id => !lists[id]);
  chk(
    "no list is left out but the home's (home-value-later.js) and the guild's (guilds-between-phones.js)",
    names.sort().join() === "cbhome,gfjoin,gfnew,gfset",
    names.join()
  );
  const bad = seen.filter(
    x =>
      !x.n ||
      !/\?$/.test(x.q) ||
      !(String(x.why).length > 20) ||
      !/[.!]$/.test(x.why) ||
      !(String(x.find).length > 20) ||
      !/[.?]$/.test(x.find) ||
      /\u2014|undefined|NaN/.test([x.n, x.q, x.what || "", x.why, x.find].join(" "))
  );
  chk(
    "every question is a question, says why we ask and says where to look (" + seen.length + " questions)",
    seen.length > 90 && !bad.length,
    bad.map(x => x.list + "." + x.k).join()
  );
  /* a profile that said nothing about its work: every question is open, and only the share to set aside has a number,
     the game's own */
  const neu = make({
    name: "Neu",
    take: 3000,
    spend: 2500,
    incs: [row("Side gigs", 3000)],
    spends: [row("Home", 2500)],
    cashes: [row("Checking", 100)],
    invs: [],
    debts: [],
  });
  X("gig");
  const given = ["gxtax", "gxsh", "biz", "gxpay", "gxfloor", "gxoffer", "gastretch"]
    .map(id => oqList(id, neu).filter(x => x.now))
    .flat();
  chk(
    "with nothing said, no question starts with an answer; the one number there is SLAM's own guess",
    given.length === 1 && given[0].k === "pct" && given[0].from === "SLAM's own guess" && given[0].now.cf === 1,
    given.map(x => x.k).join()
  );
  chk(
    "a number the game put in says so on its question",
    seen.filter(x => x.from).every(x => x.from === "SLAM's own guess" || x.from === "The book's sample") &&
      seen.some(x => x.from)
  );

  /* ---------- the list of what is built ---------- */
  const wb = btRows().find(x => x.n === "One small question at a time, each with why we ask and where to look");
  chk("What's built: the row is built, and it holds", wb && wb.st === "b" && btCount(btRows()).x === 0, wb && wb.st);
  X("close");
  G.chars.length = n0;
  G.active = act0;
  G.demo = demo0;
  save();
  go("home");
}
