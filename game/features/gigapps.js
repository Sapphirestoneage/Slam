/* ============================================================================
   SLAM the Game: features/gigapps.js
   PURPOSE     Platform P&L: your apps, side by side (run SLAM-GAME-ALL-1, order item 2). For each app
               that pays the player: what it showed as earned, what it kept, when it pays out, what
               reached the bank, and how much can still be on its way. A third part of "More" on the sheet
               "Working for yourself".
   INPUT       The profile: c.x.gapps = { days (7 or 30: the stretch the numbers cover), cash (cash tips
               in that stretch), list: [{ id, name, earned, tips, fee, landed, hold, payout }] }. Old
               saves have none of it. The open sheet (W.kind): gig, with W.more "apps", the fields that
               the player types (W.o.gaearned, gafee, gatips, galanded, ganame) and W.ga (the app picked
               for a new row).
   OUTPUT      Functions: gaGet, gaPut, gaRead, gaNotInBank, gaAddCard, gaBody, gaBook. Actions (ACT): gigapps, gaset, gapick,
               gaadd, gadel, gaundo, gatime, galand. Menu: "Your apps: fees and payouts".
   DEPENDS ON  core/gigcore.js (gigPayoutsOf, GIG_CYCLE_DAYS, GIG_PLATFORMS: the math and the dated help
               pages of the web app; do not write them here), core/engine.js, screens/ui.js,
               screens/dash.js, features/kit.js, features/gig.js (gxMoreBody calls gaBody),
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
const GA_MAX = 12;
function gaGet(c) {
  const g = (c.x && c.x.gapps) || {};
  return {
    days: g.days === 30 ? 30 : 7,
    cash: g.cash > 0 ? +g.cash : 0,
    list: Array.isArray(g.list) ? g.list : [],
  };
}
function gaPut(c, patch) {
  c.x = c.x || {};
  c.x.gapps = Object.assign(gaGet(c), patch);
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
/* A typed amount: "1,250.50" is 1250.5. Empty, or not a number, is null. */
function gaNum(v) {
  const s = String(v == null ? "" : v).replace(/[$,\s]/g, "");
  return s !== "" && isFinite(+s) && +s >= 0 ? +s : null;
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
/* One small question: a label, its taps, a line of help. */
function gaQ(label, inner, help) {
  return `<div class="stack" style="gap:4px"><b class="small">${label}</b>${inner}${help ? `<div class="tiny muted">${help}</div>` : ""}</div>`;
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
  const open = W && W.gaopen === a.id;
  return `<div class="tile stack" style="gap:4px" data-fid="ga:row"><div class="row between" style="gap:8px;flex-wrap:wrap"><b>${esc(r.name)} · ${money(Math.round(r.earned))}</b><button class="ghost slim" data-a="gadel" data-v="${esc(a.id)}" aria-label="Remove ${esc(r.name)}">Remove</button></div><div class="small">The app kept ${money(Math.round(r.fee))} (${Math.round(r.feeShare * 100)}%). After its cut: ${money(Math.round(r.expected))}.${r.tips > 0 ? " Tips inside: " + money(Math.round(r.tips)) + "." : ""}</div><div class="small">${esc(gaState(r))}</div>${gaTiming(r)}<details class="math"${open ? " open" : ""}><summary>When it pays, and what reached the bank</summary><div class="inner stack" style="gap:6px">${gaQ(
    "It pays out",
    `<div class="chips">${Object.keys(GA_PAYOUT)
      .map(
        k =>
          `<button class="chip sm ${a.payout === k ? "on" : ""}" data-a="gatime" data-k="payout" data-f="${esc(a.id)}" data-v="${k}" aria-pressed="${a.payout === k}">${GA_PAYOUT[k].replace(/^e/, "E")}</button>`
      )
      .join("")}</div>`
  )}${gaQ(
    "Then days until it lands",
    `<div class="chips">${GA_HOLDS.map(v => `<button class="chip sm ${a.hold === v ? "on" : ""}" data-a="gatime" data-k="hold" data-f="${esc(a.id)}" data-v="${v}" aria-pressed="${a.hold === v}">${v}</button>`).join("")}</div>`,
    "Your payout list in the app shows both."
  )}${gaField("galand_" + a.id, "What reached your bank", "", r.landed == null ? "$" : String(r.landed))}<button class="ghost slim" data-a="galand" data-v="${esc(a.id)}" style="align-self:flex-start;min-height:44px">Save what reached the bank</button></div></details></div>`;
}
function gaField(id, label, help, ph) {
  return `<div class="field" style="margin-bottom:10px"><label class="small" for="${id}">${label}</label><input type="text" inputmode="decimal" id="${id}" data-k="${id}" maxlength="12" placeholder="${ph || "$"}" value="${esc((W.o && W.o[id]) || "")}">${help ? `<div class="tiny muted">${help}</div>` : ""}</div>`;
}
/* The form "Add an app". With no app yet it is a card at the end of the page. With apps on the list it is a folded
   row right under the totals, so it is one tap from the top (top true), and the end of the page has none. */
function gaAddCard(g, top) {
  const names = Object.keys(GIG_PLATFORMS),
    pick = (W && W.ga) || null,
    full = g.list.length >= GA_MAX,
    has = g.list.length > 0;
  if (top !== has) return "";
  const body = full
    ? `<div class="small">The list holds ${GA_MAX} apps. Remove one to add another.</div>`
    : gaQ(
        "Which app",
        `<div class="chips">${names
          .concat(["Another app"])
          .map(
            n =>
              `<button class="chip sm ${pick === n ? "on" : ""}" data-a="gapick" data-v="${esc(n)}" aria-pressed="${pick === n}">${esc(n)}</button>`
          )
          .join("")}</div>`
      ) +
      (pick === "Another app"
        ? `<div class="field"><label class="small" for="ganame">Its name</label><input type="text" id="ganame" data-k="ganame" maxlength="24" placeholder="A short name" value="${esc((W.o && W.o.ganame) || "")}"></div>`
        : "") +
      gaField("gaearned", "What the app shows you earned", "For the stretch above, tips in.") +
      gaField(
        "gafee",
        "What the app kept",
        "Its fee or its cut. 0 when the earnings it shows are already after its cut.",
        "$0"
      ) +
      gaField("gatips", "Tips inside that, when you know", "", "$0") +
      gaField("galanded", "What reached your bank, when you know", "You can add it later on the row.") +
      `<button class="primary wide" data-a="gaadd">Add the app</button>` +
      (W && W.gaErr ? `<div class="small" role="status" data-fid="ga:err">${esc(W.gaErr)}</div>` : "");
  return has
    ? `<details class="math" data-fid="ga:add"${pick || (W && (W.gaErr || W.gaAddOpen)) ? " open" : ""}><summary>Add an app</summary><div class="inner stack" style="gap:6px">${body}</div></details>`
    : dkCard("Add an app", body);
}
function gaBody(c) {
  const g = gaGet(c),
    P = gaRead(c);
  return (
    dkCaption("Each app: what it kept, when it pays, and what is not in the bank yet") +
    gaQ(
      "These numbers cover",
      `<div class="chips">${GA_DAYS.map(d => `<button class="chip sm ${g.days === d[0] ? "on" : ""}" data-a="gaset" data-k="days" data-v="${d[0]}" aria-pressed="${g.days === d[0]}">${d[1]}</button>`).join("")}</div>`,
      "The same stretch for each app, and for the bank."
    ) +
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
        gaAddCard(g, true) +
        dkCard(
          "Your apps",
          `<div class="stack" style="gap:8px">${P.rows.map(r => gaRow(r, g.list.find(a => a.name === r.name && +a.earned === r.earned) || {})).join("")}</div>`
        )
      : `<div class="tile small" data-fid="ga:empty">No app yet. Add one below: what it showed as earned, and what it kept.</div>`) +
    (W && W.gaUndo
      ? `<button class="ghost wide slim" data-a="gaundo">Undo: put back ${esc(W.gaUndo.name)} (${money(Math.round(W.gaUndo.earned))})</button>`
      : "") +
    gaAddCard(g, false) +
    gaQ(
      "Cash tips in that stretch",
      `<div class="chips">${GA_CASH.map(v => `<button class="chip sm ${g.cash === v ? "on" : ""}" data-a="gaset" data-k="cash" data-v="${v}" aria-pressed="${g.cash === v}">${v ? money(v) : "None"}</button>`).join("")}</div>`
    ) +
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
  gaset: t => {
    gaPut(C(), { [t.dataset.k]: +t.dataset.v });
    drawSheet();
  },
  gapick: t => {
    W.ga = t.dataset.v;
    W.gaErr = "";
    drawSheet();
  },
  gaadd: () => {
    const c = C(),
      g = gaGet(c),
      o = W.o || {},
      name =
        W.ga === "Another app"
          ? String(o.ganame || "")
              .trim()
              .slice(0, 24)
          : W.ga,
      earned = gaNum(o.gaearned),
      fee = gaNum(o.gafee) || 0;
    W.gaErr = !name
      ? "Tap which app it is first."
      : !(earned > 0)
        ? "Type what the app shows you earned."
        : fee > earned
          ? "What the app kept is more than what it shows you earned. Check the two numbers."
          : g.list.length >= GA_MAX
            ? "The list is full."
            : "";
    if (W.gaErr) return drawSheet();
    gaPut(c, {
      list: g.list.concat([
        {
          id: "a" + Date.now().toString(36) + g.list.length,
          name,
          earned,
          fee,
          tips: gaNum(o.gatips) || 0,
          landed: gaNum(o.galanded),
          hold: null,
          payout: null,
        },
      ]),
    });
    ["gaearned", "gafee", "gatips", "galanded", "ganame"].forEach(k => (W.o[k] = ""));
    W.ga = null;
    W.gaUndo = null;
    drawSheet();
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
  galand: t => {
    const c = C(),
      v = gaNum((W.o || {})["galand_" + t.dataset.v]);
    if (v == null) return drawSheet();
    gaPut(c, { list: gaGet(c).list.map(a => (a.id === t.dataset.v ? Object.assign({}, a, { landed: v }) : a)) });
    W.o["galand_" + t.dataset.v] = "";
    W.gaopen = t.dataset.v;
    drawSheet();
  },
  gatime: t => {
    const c = C(),
      g = gaGet(c),
      k = t.dataset.k;
    gaPut(c, {
      list: g.list.map(a =>
        a.id === t.dataset.f ? Object.assign({}, a, { [k]: k === "hold" ? +t.dataset.v : t.dataset.v }) : a
      ),
    });
    W.gaopen = t.dataset.f;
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
