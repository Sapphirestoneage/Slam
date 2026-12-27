/* ============================================================================
   SLAM the Game: features/smallasks.js
   PURPOSE     The small questions of three entries, one at a time: Log money (what came in, what went out, a debt
               payment, a move), a schedule (something that repeats), and Add a goal. Each question says why the
               game asks and where to look. When each one has an answer, the sheet shows the entry as a short list
               and one button that keeps it.
   INPUT       The open sheet: W.kind "flow" (openFlow in ui-livefixes.js), "rt" (openRoutine in ui-routines.js) or
               "gadd" (openGoalAdd in ui-someday.js), with the answers so far in W.o. The accounts, the debts and the
               incomes of the profile (flowOpts, flowRow).
   OUTPUT      Parts of functions in other files: flowAsk, flowDone (flowSheetBase), flowTypeWhy (flowSheetBase),
               rtAsk, rtDone (routineSheet), gaddAsk (goalAddSheet), goalAsk (goalView), smallMiss (fsave and rsave:
               opens the question that has no answer). Lists of questions (oqAdd): flow, rt, gadd, goalq (the
               price and the date of one goal, on its own sheet).
   DEPENDS ON  features/oneq.js, features/ask.js (askWhy, askBtn), screens/ui.js, screens/ui-livefixes.js
               (FLOW_T, flowOpts, flowRow, RANGES.flow), screens/ui-routines.js (EVERY, START_OPTS),
               core/engine-time.js (GOAL_K, GOAL_ONE, goalTypical, goalAmts).
   RULES       Nothing is kept before the button of the entry: the answers live in the open sheet (draft lists). An
               amount nobody gave is "Not known yet", never $0. A price that the game put in is "SLAM's own guess".
   ========================================================================= */
/* The name of an account or a debt, for the list of answers. */
function laName(c, k) {
  const r = flowRow(c, k);
  return r ? esc(r.k) : "";
}
/* One question of an entry: a choice that the entry keeps in W.o[k]. */
function laPick(k, x) {
  const o = W.o;
  return Object.assign(
    {
      k,
      plain: true,
      sure: 3,
      idk: false,
      now: o[k] ? { v: o[k], cf: 3 } : null,
      put: v => {
        W.o[k] = v;
        W.err = null;
      },
      drop: () => {
        W.o[k] = null;
      },
    },
    x
  );
}
/* How much: a tap on the closest amount, or the exact number typed. */
function laAmt(q, find, why) {
  const o = W.o;
  return {
    k: "amt",
    n: "How much",
    q,
    plain: true,
    idk: false,
    opts: RANGES.flow.map(r => [r[0], r[1]]),
    typed: "money",
    now: o.amt > 0 ? { v: o.amt, cf: 3 } : null,
    show: v => money(v),
    put: v => {
      W.o.amt = v;
      W.err = null;
    },
    drop: () => {
      W.o.amt = 0;
    },
    why,
    find,
  };
}
const LA_ACCTS = "The names here are the accounts on your list, under My Money.";
/* ---------- Log money ---------- */
function flowQs(c) {
  const o = (W && W.o) || {};
  if (!W || W.kind !== "flow" || !o.t) return [];
  const cash = flowOpts(c, ["cash"]),
    all = flowOpts(c, ["cash", "inv"]),
    debts = flowOpts(c, ["debt"]).filter(x => flowRow(c, x[0]).amt > 0),
    cards = flowOpts(c, ["debt"]).filter(x => /card/i.test(x[1])),
    o2 = L => L.map(x => [x[0], esc(x[1])]),
    name = v => laName(c, v);
  if (o.t === "in")
    return [
      laAmt(
        "How much came in?",
        "The newest deposit in your bank app.",
        "It is added to the account it landed in, so that balance stays true."
      ),
      laPick("src", {
        n: "Where it came from",
        q: "Where did it come from?",
        opts: c.incs.map(x => [x.k, esc(x.k)]).concat([["Other", "Something else"]]),
        show: v => (v === "Other" ? "Something else" : esc(v)),
        idk: "Skip this one",
        why: "Some money arrives with no taxes taken out. For that money the game asks one more question, so the tax part is not spent by accident.",
        find: "The name next to the deposit.",
      }),
      laPick("to", {
        n: "Where it landed",
        q: "Where did it land?",
        opts: o2(all),
        show: name,
        why: "So the right balance goes up.",
        find: "The account that shows the deposit. " + LA_ACCTS,
      }),
    ];
  if (o.t === "out")
    return [
      laAmt(
        "How much did you spend?",
        "The receipt, or the newest line in your bank or card app.",
        "It comes out of the account you paid with, so that balance stays true."
      ),
      laPick("cat", {
        n: "What it was for",
        q: "What was it for?",
        opts: SPEND_K.map(k => [k, esc(k), SPEND_ONE[k]]),
        show: v => esc(v),
        why: "So your spending by kind comes from real days, not from a guess.",
        find: "Think of the shop. The line under each one says what goes there.",
      }),
      laPick("from", {
        n: "How you paid",
        q: "How did you pay?",
        what: cards.length ? "Paying with a card adds to what you owe on it." : "",
        opts: o2(cash.concat(cards)),
        show: name,
        why: "So the right balance changes.",
        find: "The receipt shows the last four digits of the card. " + LA_ACCTS,
      }),
    ];
  if (o.t === "pay")
    return [
      laAmt(
        "How much did you pay?",
        "The payment line in your bank app.",
        "It lowers what you owe, and the account it came from."
      ),
      laPick("to", {
        n: "The debt you paid",
        q: "Which debt did you pay?",
        opts: o2(debts),
        show: name,
        why: "So the right debt goes down, and its payoff date moves.",
        find: "The name on the payment. A debt that is not here can be added under My Money.",
      }),
      laPick("from", {
        n: "The account it came from",
        q: "Which account did it come from?",
        opts: o2(cash),
        show: name,
        why: "So the right balance goes down.",
        find: "The account that shows the payment. " + LA_ACCTS,
      }),
    ];
  return [
    laAmt(
      "How much did you move?",
      "The transfer line in your bank app.",
      "One account goes down and the other goes up by the same amount. Your total stays the same."
    ),
    laPick("from", {
      n: "Where it left",
      q: "Which account did it leave?",
      opts: o2(all),
      show: name,
      put: v => {
        W.o.from = v;
        if (W.o.to === v) W.o.to = null;
        W.err = null;
      },
      why: "So the right balance goes down.",
      find: "The account you moved it from. " + LA_ACCTS,
    }),
    laPick("to", {
      n: "Where it went",
      q: "Which account did it go to?",
      opts: o2(all.filter(x => x[0] !== o.from)),
      show: name,
      why: "So the right balance goes up.",
      find: "The account you moved it to. " + LA_ACCTS,
    }),
  ];
}
/* Under "What happened?", the first question of the sheet. */
function flowTypeWhy() {
  return askWhy(
    "Every one you log updates the accounts it touches, everywhere in the game.",
    "The newest line in your bank app, or the receipt in your hand."
  );
}
/* What an entry cannot go without, when the list of accounts or debts has nothing to tap. "" when it can go on. */
function flowBlock(c, t) {
  const cash = flowOpts(c, ["cash"]),
    all = flowOpts(c, ["cash", "inv"]),
    debts = flowOpts(c, ["debt"]),
    say = t2 => `<div class="banner small">${t2} Add one under My Money first.</div>`;
  if (t === "pay" && !debts.some(x => flowRow(c, x[0]).amt > 0)) return say("You have no debts listed.");
  if (t === "in" && !all.length) return say("You have no account listed.");
  if (t === "pay" && !cash.length) return say("You have no checking or savings account listed.");
  if (t === "out" && !cash.length && !debts.some(x => /card/i.test(x[1])))
    return say("You have no account or card listed.");
  if (t === "xfer" && all.length < 2) return say("A move needs two accounts on your list.");
  return "";
}
/* The open question of the entry, or "" when each one has an answer. */
function flowAsk(c) {
  const stop = flowBlock(c, W.o.t);
  if (stop) return stop + askBtn("ftype", "Back one", "ghost", "");
  oqAuto("flow", c);
  return oqBody("flow", c);
}
/* The entry as a short list, with its one button. */
function flowDone(c) {
  const o = W.o,
    L = oqList("flow", c),
    open = L.some(x => !x.now && x.idk === false);
  return (
    `<div class="tile stack" style="gap:2px;text-align:center"><div class="tiny muted">${FLOW_T[o.t]}</div><div class="bignum">${o.amt > 0 ? money(o.amt) : "How much?"}</div></div>` +
    `<div class="stack" style="gap:6px">${oqRows("flow", c)}</div>` +
    askBtn("fsave", "Log it", "primary" + (open ? "" : " go")) +
    askBtn("oqlast", "Back one", "ghost", "flow")
  );
}
/* ---------- a schedule ---------- */
function rtQs(c) {
  const o = (W && W.o) || {};
  if (!W || W.kind !== "rt") return [];
  const cash = flowOpts(c, ["cash"]),
    all = flowOpts(c, ["cash", "inv"]),
    debts = flowOpts(c, ["debt"]).filter(x => flowRow(c, x[0]).amt > 0),
    o2 = L => L.map(x => [x[0], esc(x[1])]),
    name = v => laName(c, v),
    pay = o.t === "pay";
  return [
    laPick("t", {
      n: "What repeats",
      q: "What repeats?",
      opts: [
        ["pay", "A debt payment", "The same payment on the same day, until it is gone."],
        ["xfer", "Money into savings or investing", "A move from one account of yours to another."],
      ],
      show: v => (v === "pay" ? "A debt payment" : "Money into savings or investing"),
      put: v => {
        W.o.t = v;
        W.o.to = null;
        W.err = null;
        rtDefaults();
      },
      why: "On its day it shows up under Today, with one button that updates your accounts.",
      find: "Your bank app: look for the payments and transfers that come back each month.",
    }),
  ].concat(
    o.t
      ? [
          laAmt(
            "How much each time?",
            "The last one in your bank app.",
            "The game puts this amount on each day it repeats."
          ),
          pay
            ? laPick("to", {
                n: "The debt",
                q: "Which debt?",
                opts: o2(debts),
                show: name,
                why: "So the right debt goes down each time.",
                find: "The name on the payment. A debt that is not here can be added under My Money.",
              })
            : null,
          laPick("from", {
            n: "The account it leaves",
            q: pay ? "Which account does it come from?" : "Which account does it leave?",
            opts: o2(cash),
            show: name,
            why: "So the right balance goes down each time.",
            find: "The account that shows it in your bank app. " + LA_ACCTS,
          }),
          pay
            ? null
            : laPick("to", {
                n: "The account it goes into",
                q: "Which account does it go into?",
                opts: o2(all.filter(x => x[0] !== o.from)),
                show: name,
                why: "So the right balance goes up each time.",
                find: "The account you are building up. " + LA_ACCTS,
              }),
          laPick("every", {
            n: "How often",
            q: "How often?",
            opts: Object.keys(EVERY).map(k => [k, esc(EVERY[k])]),
            show: v => esc(EVERY[v] || ""),
            why: "It sets the days it shows up.",
            find: "The repeat setting in your bank app, or the due date on the bill.",
          }),
          laPick("start", {
            n: "The next one",
            q: "When is the next one?",
            opts: START_OPTS.map(x => [x[0], x[1]]),
            show: v => (START_OPTS.find(x => x[0] === v) || ["", ""])[1],
            why: "The game counts the days from there.",
            find: "The due date on the bill, or the next date in your bank app.",
          }),
          Object.assign(
            laPick("auto", {
              n: "Does your bank do it on its own",
              q: "Does your bank do it on its own?",
              opts: [
                [true, "Yes, it's automatic"],
                [false, "No, I do it by hand"],
              ],
              show: v => (v ? "Yes, it's automatic" : "No, I do it by hand"),
              why: "When your bank does it, the game only asks you to confirm that it went through.",
              find: "Most bank apps let you set a payment or a transfer that repeats. Set it up once there.",
            }),
            { now: o.auto === null || o.auto === undefined ? null : { v: o.auto, cf: 3 } }
          ),
        ].filter(Boolean)
      : []
  );
}
function rtAsk(c) {
  const t = W.o.t,
    stop = t === "pay" ? flowBlock(c, "pay") : t === "xfer" ? flowBlock(c, "xfer") : "";
  if (stop) return stop + `<button class="ghost wide" data-a="rset" data-k="t" data-v="">Back one</button>`;
  oqAuto("rt", c);
  return oqBody("rt", c);
}
function rtDone(c) {
  return (
    `<div class="stack" style="gap:6px">${oqRows("rt", c)}</div>` +
    askBtn("rsave", "Set this schedule", "primary go") +
    askBtn("oqlast", "Back one", "ghost", "rt") +
    `<div class="tiny muted">On the day, it shows up under Today with one button that updates your accounts. The game can only remind you when you open it.</div>`
  );
}
/* Opens the first question that the entry cannot go without. id: the list. */
function smallMiss(id) {
  const x = oqList(id, C()).find(q => !q.now && q.idk === false);
  if (x) W.oq = { id, k: x.k, one: true };
}
/* ---------- Add a goal ---------- */
const GADD_FIND = {
  Trip: "Add up one trip: getting there, the nights, and the food for each day.",
  Home: "Look up one home you would buy, and the part of its price a lender asks for up front.",
  Car: "Look up the car and the year you want on a used-car site.",
  Wedding: "Ask one place for its price, and one friend what the whole day came to.",
  Sabbatical: "What you spend in a month. The guess here is 6 months of it.",
  "Quit my job": "What you spend in a month. The guess here is 12 months of it.",
  "Help family": "Ask them what it costs, or pick an amount you can live with.",
};
/* A tap on the kind of goal: the kind, and the game's own guess of its price. */
function goalKind(k) {
  const o = W.o;
  o.k = k;
  o.cost = goalTypical(C(), k);
  o.s = false;
  o.took = false;
  W.t = {};
}
const GADD_BY = [
  [0, "No date"],
  [6, "6 months"],
  [12, "1 year"],
  [18, "18 months"],
  [24, "2 years"],
  [36, "3 years"],
  [60, "5 years"],
];
function gaddQs(c) {
  if (!W || W.kind !== "gadd") return [];
  const o = W.o,
    kind = laPick("k", {
      n: "The goal",
      q: "What's the goal?",
      opts: GOAL_K.map(k => [k[0], esc(k[0]), esc(GOAL_ONE[k[0]] || "")]),
      show: v => esc(v),
      put: goalKind,
      why: "Each kind starts with a rough price and a place in your plan. You can change both.",
      find: "Think of the one you would tell a friend about first.",
    });
  if (!o.k) return [kind];
  return [
    kind,
    gaddCost(c, o.k, {
      now: o.cost > 0 ? { v: o.cost, cf: o.s ? 2 : 1 } : null,
      plain: !!o.s,
      from: o.cost > 0 && !o.s && !o.took ? "SLAM's own guess" : null,
      put: (v, cf) => {
        W.o.cost = v;
        W.o.s = cf > 1;
        W.o.took = cf <= 1;
      },
      drop: () => {
        W.o.cost = goalTypical(C(), W.o.k);
        W.o.s = false;
        W.o.took = true;
      },
    }),
    {
      k: "n",
      n: "Its name",
      q: "What do you call it?",
      opt: true,
      plain: true,
      opts: [],
      typed: "text",
      max: 18,
      ph: esc(o.k),
      now: o.n ? { v: o.n, cf: 3 } : null,
      show: v => esc(v),
      put: v => {
        W.o.n = v;
      },
      drop: () => {
        W.o.n = "";
      },
      idk: "Keep it as " + esc(o.k),
      why: "Your own name for it shows on its card and in your plan.",
      find: "What do you call it when you talk about it?",
    },
    Object.assign(
      gaddBy(o.by, v => {
        W.o.by = v;
      }),
      { opt: true }
    ),
  ];
}
/* The date of a goal, in months from now. 0 is "No date". */
function gaddBy(cur, put) {
  return {
    k: "by",
    n: "The date you need it",
    q: "Do you need it by a certain time?",
    plain: true,
    opts: GADD_BY.map(x => [x[0], x[1]]),
    now: cur == null ? null : { v: cur, cf: 3 },
    show: v => (GADD_BY.find(x => x[0] === v) || ["", v + " months"])[1],
    put,
    drop: () => put(null),
    why: "A date turns the price into an amount a month.",
    find: "An invitation, a lease that ends, a school calendar.",
  };
}
/* The two questions of one goal on its own sheet: its price and its date. A tap on either row opens it. */
function goalQs(c) {
  const g = W && W.kind === "goal" && (c.goals || []).find(x => x.id === W.id);
  if (!g) return [];
  return [
    gaddCost(c, g.k, {
      now: g.cost > 0 ? { v: g.cost, cf: g.s ? 2 : 1 } : null,
      plain: !!g.s,
      from: g.s ? null : "SLAM's own guess",
      put: (v, cf) => {
        const t = curGoal();
        t.cost = Math.max(1, v);
        t.s = cf > 1;
      },
      drop: () => {},
    }),
    gaddBy(
      g.byDate ? Math.max(1, Math.round((parseISO(g.byDate) - parseISO(todayISO())) / 864e5 / 30.44)) : null,
      v => {
        curGoal().byDate = v ? addDays(todayISO(), Math.round(v * 30.44)) : null;
      }
    ),
  ];
}
/* Part of goalView() in ui-someday.js: the open question of this goal, by itself. "" when none is open. */
function goalAsk() {
  const c = C(),
    g = (c.goals || []).find(x => x.id === W.id),
    ask = g ? oqBody("goalq", c) : "";
  return ask ? head("Someday list", esc(g.n)) + ask : "";
}
/* What a goal costs. k: the kind of goal. x: where the answer lives. */
function gaddCost(c, k, x) {
  return Object.assign(
    {
      k: "cost",
      n: "The price",
      q: "About how much will it cost?",
      what: esc(k) + ". " + esc(GOAL_ONE[k] || ""),
      opts: goalAmts(c, k).map(v => [v, money(v)]),
      typed: "money",
      show: v => money(v),
      why: "The price sets how far away the goal is.",
      find: GADD_FIND[k] || "Ask one place for its price today.",
    },
    x
  );
}
/* The open question, or "" when the last step (the place in the plan) is next. */
function gaddAsk(c) {
  oqAuto("gadd", c);
  return oqBody("gadd", c);
}
oqAdd("flow", flowQs, { draft: true, done: "See this entry", back: ["ftype", ""] });
oqAdd("rt", rtQs, { draft: true, done: "See this schedule" });
oqAdd("gadd", gaddQs, { draft: true, done: "Go to its place in the plan", more: () => (W.o.k ? 1 : 2) });
oqAdd("goalq", goalQs);
