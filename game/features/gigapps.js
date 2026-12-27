/* ============================================================================
   SLAM the Game: features/gigapps.js
   PURPOSE     Platform P&L: your apps, side by side (run SLAM-GAME-ALL-1, order item 2). For each app
               that pays the player: what it showed as earned, what it kept, when it pays out, what
               reached the bank, and how much can still be on its way. A third part of "More" on the sheet
               "Working for yourself". Each question comes by itself (oneq.js), with why we ask and where to look.
   INPUT       The profile: c.x.gapps = { days (7 or 30: the stretch the numbers cover), cash (cash tips
               in that stretch), list: [{ id, name, earned, tips, fee, landed, hold, payout }] }. Old
               saves have none of it. The open sheet (W.kind): gig, with W.more "apps", W.ga (the app that is
               being added: { days, app, name, earned, fee, tips, landed }) and W.gaopen (the row whose
               questions are open).
   OUTPUT      Functions: gaGet, gaPut, gaRead, gaNotInBank, gaBody, gaBook. Lists of questions (oqAdd): gaadd (a new
               app), garow (when one app pays, and what reached the bank), gastretch (the stretch, and cash
               tips). Actions (ACT): gigapps, ganew, gano, gaadd, gadel, gaundo, garow. Menu: "Your apps: fees and
               payouts".
   DEPENDS ON  core/gigcore.js (gigPayoutsOf, GIG_CYCLE_DAYS, GIG_PLATFORMS: the math and the dated help
               pages of the web app; do not write them here), core/engine.js, screens/ui.js,
               screens/dash.js, features/kit.js, features/oneq.js, features/smallasks.js (smallMiss),
               features/gig.js (gxMoreBody calls gaBody),
               features/book.js (BOOK_PARTS).
   RULES       Each number on the screen is a field of gigPayoutsOf, but one: "Not in the bank yet"
               (gaNotInBank) is one field less another, until the engine has a field for it.
               When an app pays comes from the player's own tap first, else from the app's own help page
               (with the day it was read), else it waits for a tap. A typical figure from a guide is
               never used. A fee is always the player's own number. These rows do not change the plan.
   ========================================================================= */
const GA_DAYS = [
  [7, "A week"],
  [30, "A month"],
];
const GA_PAYOUT = { day: "each day", week: "each week", month: "each month" };
const GA_HOLDS = [0, 1, 2, 3, 5, 7, 10, 14];
const GA_CASH = [0, 20, 50, 100, 200];
const GA_OTHER = "Another app";
const GA_MAX = 12;
function gaGet(c) {
  const g = (c.x && c.x.gapps) || {};
  return {
    days: g.days === 30 ? 30 : 7,
    cash: g.cash > 0 ? +g.cash : 0,
    list: Array.isArray(g.list) ? g.list : [],
    /* what the player said: a stretch or cash tips that nobody gave is a blank, not a week and not $0 */
    said: { days: g.days || null, cash: g.cash > 0 || (g.cash === 0 && g.cashSaid) ? +g.cash : null },
  };
}
function gaPut(c, patch) {
  c.x = c.x || {};
  c.x.gapps = Object.assign({}, c.x.gapps, patch);
  saveQuiet();
}
/* What the screen shows: gigPayoutsOf of the web app, on the player's rows. */
function gaRead(c) {
  const g = gaGet(c);
  return gigPayoutsOf({ apps: g.list, cash: g.cash, stretchDays: g.days }, GIG_PLATFORMS);
}
/* What is not in the bank yet: what the apps owe after their cut, less what reached the bank. A row with no bank
   number counts in full. One subtraction of two fields of gigPayoutsOf (expected and landed): the engine of the web
   app has no field for it yet (see the question in the run report). null with no app. */
function gaNotInBank(P) {
  return P && P.ready ? P.expected - (P.landed || 0) : null;
}
/* The spreadsheet of the plan: the totals, each with its formula. */
function gaBook(c) {
  const P = gaRead(c);
  if (!P.ready) return null;
  return {
    title: "Your apps",
    rows: [
      { id: "ga_earned", label: "Earned in the apps", v: P.earned },
      { id: "ga_fee", label: "Kept by the apps", v: P.fee },
      { id: "ga_expected", label: "After the apps' cut", v: P.expected, f: "={ga_earned}-{ga_fee}" },
      { id: "ga_share", label: "Share kept by the apps", v: P.feeShare, f: "={ga_fee}/{ga_earned}" },
    ],
  };
}
if (typeof BOOK_PARTS !== "undefined" && Array.isArray(BOOK_PARTS) && BOOK_PARTS.indexOf(gaBook) < 0)
  BOOK_PARTS.push(gaBook);

/* ---------- views ---------- */
const gaStretch = d => (d === 30 ? "month" : "week");
/* The money questions on one app. o: where the answers live (the draft W.ga, or a row of the list). */
function gaMoneyQs(o, put, days) {
  const q = (k, x) =>
    Object.assign(
      {
        k,
        now: o[k] == null ? null : { v: o[k], cf: 3 },
        plain: true,
        opts: [],
        typed: "money",
        show: v => money(v),
        put: v => put(k, v),
        drop: () => put(k, null),
      },
      x
    );
  return {
    earned: q("earned", {
      n: "What the app shows you earned",
      q: `What does the app show you earned in that ${gaStretch(days)}?`,
      what: "Tips in.",
      idk: false,
      why: "Everything else here is measured against it.",
      find: `The earnings page of the app. Pick the same ${gaStretch(days)} there.`,
    }),
    fee: q("fee", {
      n: "What the app kept",
      q: "How much of that did the app keep?",
      opts: [[0, "Nothing: it already shows my pay after its cut"]],
      idk: false,
      why: "Its fee or its cut is the part of your work you never see in the bank.",
      find: "The payout or the statement in the app: fees, service fee or commission.",
    }),
    tips: q("tips", {
      n: "Tips inside that",
      q: "How much of that was tips?",
      opts: [[0, "None"]],
      opt: true,
      why: "Tips are yours in full, so it helps to see them apart.",
      find: "The earnings page of the app lists them on their own line.",
    }),
    landed: q("landed", {
      n: "What reached your bank",
      q: "How much of it reached your bank?",
      opts: [[0, "Nothing so far"]],
      opt: true,
      why: "It shows what is not in the bank yet, and if payout timing can explain it.",
      find: `Your bank app: add up the deposits with the app's name in that ${gaStretch(days)}.`,
    }),
  };
}
/* A new app, in the open sheet until "Add the app". */
function gaNewQs(c) {
  const o = W && W.ga;
  if (!o) return [];
  const put = (k, v) => {
      W.ga[k] = v;
      W.gaErr = "";
    },
    said = gaGet(c).said.days,
    M = gaMoneyQs(o, put, said || o.days);
  return [
    said
      ? null
      : {
          k: "days",
          n: "The stretch",
          q: "Which stretch will your numbers cover?",
          what: "The same one for each app, and for the bank.",
          plain: true,
          idk: false,
          opts: GA_DAYS,
          now: o.days ? { v: o.days, cf: 3 } : null,
          show: v => (v === 30 ? "A month" : "A week"),
          put: v => put("days", v),
          drop: () => {},
          why: "An app that pays each week looks short in a week and even in a month.",
          find: "The page in the app you can read most easily. Many show one week at a time.",
        },
    {
      k: "app",
      n: "The app",
      q: "Which app?",
      plain: true,
      idk: false,
      opts: Object.keys(GIG_PLATFORMS)
        .concat([GA_OTHER])
        .map(n => [n, esc(n)]),
      now: o.app ? { v: o.app, cf: 3 } : null,
      show: v => esc(v),
      put: v => put("app", v),
      drop: () => {},
      why: "For the apps by name here, the game knows when they pay, from their own help page.",
      find: "One app at a time. You can add the next one after this.",
    },
    o.app === GA_OTHER
      ? {
          k: "name",
          n: "Its name",
          q: "What is it called?",
          plain: true,
          idk: false,
          opts: [],
          typed: "text",
          max: 24,
          ph: "A short name",
          now: o.name ? { v: o.name, cf: 3 } : null,
          show: v => esc(v),
          put: v => put("name", v),
          drop: () => {},
          why: "It is the name on its row.",
          find: "The name on your home screen, or on the deposit in your bank app.",
        }
      : null,
    M.earned,
    M.fee,
    M.tips,
    M.landed,
  ].filter(Boolean);
}
/* One app on the list: when it pays, and what reached the bank. */
function gaRowQs(c) {
  const g = gaGet(c),
    a = W && g.list.find(x => x.id === W.gaopen);
  if (!a) return [];
  const put = (k, v) =>
      gaPut(C(), { list: gaGet(C()).list.map(x => (x.id === a.id ? Object.assign({}, x, { [k]: v }) : x)) }),
    pick = (k, x) =>
      Object.assign(
        {
          k,
          plain: true,
          now: a[k] == null ? null : { v: a[k], cf: 3 },
          put: v => put(k, v),
          drop: () => put(k, null),
        },
        x
      );
  return [
    pick("payout", {
      n: "When it pays out",
      q: "How often does " + esc(a.name) + " pay out?",
      term: "gapayout",
      opts: Object.keys(GA_PAYOUT).map(k => [k, GA_PAYOUT[k].replace(/^e/, "E")]),
      show: v => GA_PAYOUT[v].replace(/^e/, "E"),
      why: "Pay from the last days has not been sent yet. This says how much that can be.",
      find: "The list of payouts in the app.",
    }),
    pick("hold", {
      n: "Days until it lands",
      q: "After a payout, how many days until it is in your bank?",
      opts: GA_HOLDS.map(v => [v, v ? gaDays(v) : "The same day"]),
      show: v => (v ? gaDays(v) : "The same day"),
      why: "A payout on its way looks like money that is missing.",
      find: "Compare one payout in the app with the day of the deposit in your bank app.",
    }),
    Object.assign(gaMoneyQs(a, put, g.days).landed, { opt: false, idk: "I don't know yet" }),
  ];
}
/* The stretch and the cash tips. */
function gaStretchQs(c) {
  const said = gaGet(c).said,
    days = gaGet(c).days;
  return [
    {
      k: "days",
      n: "Your numbers cover",
      q: "Which stretch do your numbers cover?",
      what: "The same one for each app, and for the bank.",
      plain: true,
      idk: false,
      opts: GA_DAYS,
      now: said.days ? { v: said.days, cf: 3 } : null,
      show: v => (v === 30 ? "A month" : "A week"),
      put: v => gaPut(C(), { days: v }),
      drop: () => {},
      why: "Payout timing hides more of a week than of a month.",
      find: "The page in the app the numbers came from.",
    },
    {
      k: "cash",
      n: "Cash tips",
      q: `How much did you get in cash tips in that ${gaStretch(days)}?`,
      opts: GA_CASH.map(v => [v, v ? money(v) : "None"]),
      typed: "money",
      now: said.cash == null ? null : { v: said.cash, cf: 2 },
      show: v => (v ? money(v) : "None"),
      put: v => gaPut(C(), { cash: v, cashSaid: true }),
      drop: () => gaPut(C(), { cash: 0, cashSaid: false }),
      why: "No app counts them, and they are part of what you earned.",
      find: "What you put in your wallet or a jar after work.",
    },
  ];
}
const gaDays = n => n + (n === 1 ? " day" : " days");
/* One line on when an app pays, and where that comes from. */
function gaTiming(r) {
  if (r.window == null)
    return `<div class="tiny muted">When it pays is not set. Tap it below, and the money on its way shows.</div>`;
  const when = "Pays " + (GA_PAYOUT[r.payout] || "") + ", then about " + gaDays(r.holdDays) + " to land.";
  return r.from === "page" && r.own
    ? `<div class="tiny muted">${esc(when)} From ${esc(r.own.url)}, read ${esc(r.own.read)}: ${esc(r.own.says)}.</div>`
    : `<div class="tiny muted">${esc(when)} Your own taps.</div>`;
}
/* What one row says about the bank. No verdict: the gap and what can explain it. */
function gaState(r) {
  if (r.state === "waiting") return "Add what reached the bank, and this row checks it.";
  if (r.state === "matches") return "The bank got " + money(Math.round(r.landed)) + ". It matches.";
  if (r.state === "over")
    return (
      "The bank got " + money(Math.round(r.landed)) + ", " + money(Math.round(-r.gap)) + " more than the app shows."
    );
  if (r.state === "onway")
    return (
      "The bank got " +
      money(Math.round(r.landed)) +
      ". " +
      money(Math.round(r.gap)) +
      " is not there yet. Payout timing can explain a gap of up to " +
      money(Math.round(r.onWayMax)) +
      ", so this one can still be on its way."
    );
  return (
    "The bank got " +
    money(Math.round(r.landed)) +
    ". " +
    money(Math.round(r.gap)) +
    " is not there" +
    (r.onWayMax != null ? ", more than the " + money(Math.round(r.onWayMax)) + " that payout timing can explain" : "") +
    ". The app's list of payouts shows where it is."
  );
}
function gaRow(r, a) {
  return `<div class="tile stack" style="gap:4px" data-fid="ga:row"><div class="row between" style="gap:8px;flex-wrap:wrap"><b>${esc(r.name)} · ${money(Math.round(r.earned))}</b><button class="ghost slim" data-a="gadel" data-v="${esc(a.id)}" aria-label="Remove ${esc(r.name)}">Remove</button></div><div class="small">The app kept ${money(Math.round(r.fee))} (${Math.round(r.feeShare * 100)}%). After its cut: ${money(Math.round(r.expected))}.${r.tips > 0 ? " Tips inside: " + money(Math.round(r.tips)) + "." : ""}</div><div class="small">${esc(gaState(r))}</div>${gaTiming(r)}<button class="ghost slim" data-a="garow" data-v="${esc(a.id)}" style="align-self:flex-start;min-height:44px">${r.landed == null ? "Add what reached the bank" : "Change when it pays, or the bank"}</button></div>`;
}
/* A new app: its questions one at a time, then the app as a short list. */
function gaNew(c) {
  const o = W.ga,
    err = W.gaErr ? `<div class="err" role="status" data-fid="ga:err">${esc(W.gaErr)}</div>` : "";
  return (
    `<div class="tile stack" style="gap:2px;text-align:center"><div class="tiny muted">${esc((o.app === GA_OTHER ? o.name : o.app) || "A new app")}</div><div class="bignum">${o.earned > 0 ? money(o.earned) : "How much?"}</div></div>` +
    err +
    `<div class="stack" style="gap:6px">${oqRows("gaadd", c)}</div>` +
    askBtn("gaadd", "Add the app", "primary" + (err ? "" : " go")) +
    askBtn("gano", "Leave it", "ghost")
  );
}
function gaBody(c) {
  const ask = oqBody("gaadd", c) || oqBody("garow", c) || oqBody("gastretch", c);
  if (ask) return ask;
  if (W.ga) return gaNew(c);
  const g = gaGet(c),
    P = gaRead(c),
    full = g.list.length >= GA_MAX,
    add = full
      ? `<div class="tiny muted">The list holds ${GA_MAX} apps. Remove one to add another.</div>`
      : askBtn("ganew", "Add an app", P.ready ? "ghost" : "primary");
  return (
    dkCaption("Each app: what it kept, when it pays, and what is not in the bank yet") +
    (P.ready
      ? dkStatRow([
          dkTile("Earned", money(Math.round(P.all)), { sub: P.cash > 0 ? "cash tips in" : "in the apps" }),
          dkTile("Kept by the apps", money(Math.round(P.fee)), {
            sub: Math.round(P.feeShare * 100) + "% of app earnings",
          }),
          dkTile("Reached the bank", P.landed == null ? "Not yet" : money(Math.round(P.landed)), {
            sub: P.landed == null ? "add it to a row" : "of the rows you checked",
          }),
          dkTile("Not in the bank yet", money(Math.round(gaNotInBank(P))), {
            sub: P.landed == null ? "no bank number yet" : "after the apps' cut",
          }),
        ]) +
        `<div class="small" data-fid="ga:timing">${
          P.onWayMax == null
            ? "Set when each app pays, and this line says how much of that payout timing can explain."
            : "Payout timing can explain a gap of up to " +
              money(Math.round(P.onWayMax)) +
              ": pay from the last days of the stretch that had no time to land. That is a ceiling, not money that is coming."
        }</div>` +
        add +
        dkCard(
          "Your apps",
          `<div class="stack" style="gap:8px">${P.rows.map(r => gaRow(r, g.list.find(a => a.name === r.name && +a.earned === r.earned) || {})).join("")}</div>`
        )
      : `<div class="tile small" data-fid="ga:empty">No app yet. Add one: what it showed as earned, and what it kept.</div>` +
        add) +
    (W && W.gaUndo
      ? `<button class="ghost wide slim" data-a="gaundo">Undo: put back ${esc(W.gaUndo.name)} (${money(Math.round(W.gaUndo.earned))})</button>`
      : "") +
    (P.ready ? oqAnswers("gastretch", c, "The stretch, and cash tips") : "") +
    mathBox([
      "After the app's cut = what the app shows you earned - what the app kept",
      "Not in the bank yet = after the apps' cut - what reached the bank. An app with no bank number counts in full.",
      "Share kept = what the apps kept / what the apps show you earned" +
        (P.ready ? " = " + money(Math.round(P.fee)) + " / " + money(Math.round(P.earned)) : ""),
      "The most that payout timing can explain = after the app's cut x (days of one payout + days to land) / days of the stretch, never more than all of it",
      "A row that is short of the bank by no more than that reads as money that can still be on its way",
      "When an app pays: your own taps first, else the app's own help page with the day it was read. No typical figure is used.",
    ]) +
    `<div class="tiny muted">The list stays in your game. It does not change your plan.</div>`
  );
}
oqAdd("gaadd", gaNewQs, { draft: true, done: "See this app", back: ["gano", ""] });
oqAdd("garow", gaRowQs);
oqAdd("gastretch", gaStretchQs);
kitTerms({
  gapayout: [
    "Payout",
    "The day an app sends what you earned to your bank. Many apps pay once a week, then the bank takes a few days.",
  ],
});
Object.assign(ACT, {
  gigapps: () => {
    W = { kind: "gig", o: {}, tab: "more", more: "apps" };
    sheet(gxSheet);
  },
  ganew: () => {
    W.ga = {};
    W.gaErr = "";
    W.gaUndo = null;
    ACT.oqopen({ dataset: { v: "gaadd" } });
  },
  gano: () => {
    W.ga = null;
    W.gaErr = "";
    W.oq = null;
    drawSheet();
  },
  gaadd: () => {
    const c = C(),
      g = gaGet(c),
      o = W.ga;
    if (!o || g.list.length >= GA_MAX) return;
    const name = o.app === GA_OTHER ? String(o.name || "").slice(0, 24) : o.app;
    W.gaErr = !name
      ? "Tap which app it is first."
      : !(o.earned > 0)
        ? "Type what the app shows you earned."
        : o.fee == null
          ? "Say what the app kept. Nothing is an answer too."
          : o.fee > o.earned
            ? "What the app kept is more than what it shows you earned. Check the two numbers."
            : "";
    if (W.gaErr) return drawSheet();
    gaPut(c, {
      days: g.said.days || o.days || 7,
      list: g.list.concat([
        {
          id: "a" + Date.now().toString(36) + g.list.length,
          name,
          earned: o.earned,
          fee: o.fee,
          tips: o.tips == null ? null : o.tips,
          landed: o.landed == null ? null : o.landed,
          hold: null,
          payout: null,
        },
      ]),
    });
    W.ga = null;
    W.gaUndo = null;
    drawSheet();
  },
  /* the questions of one row: when it pays, and what reached the bank */
  garow: t => {
    W.gaopen = t.dataset.v;
    ACT.oqopen({ dataset: { v: "garow" } });
  },
  gadel: t => {
    const c = C(),
      g = gaGet(c),
      row = g.list.find(a => a.id === t.dataset.v);
    if (!row) return;
    W.gaUndo = row;
    gaPut(c, { list: g.list.filter(a => a !== row) });
    drawSheet();
  },
  gaundo: () => {
    if (!W.gaUndo) return;
    const c = C();
    gaPut(c, { list: gaGet(c).list.concat([W.gaUndo]) });
    W.gaUndo = null;
    drawSheet();
  },
});
/* The row sits in "My money", near its top: a person who earns from an app looks there first. */
kitMenu(
  "Your apps: fees and payouts",
  "gigapps",
  "What each app kept, when it pays, and what is not in the bank yet",
  "okay"
);
if (typeof MENU_GROUPS !== "undefined") {
  const grp = MENU_GROUPS.find(x => x[0] === "money");
  if (grp && grp[3].indexOf("gigapps") < 0) grp[3].push("gigapps");
}
if (typeof MENU_WORDS !== "undefined")
  MENU_WORDS.gigapps =
    "uber lyft doordash instacart etsy upwork fiverr gig driver delivery rideshare freelance side hustle";
