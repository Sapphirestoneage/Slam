/* ============================================================================
   SLAM the Game: screens/ui-money.js
   PURPOSE     Two tabs: Money (the ledger, one place for each number) and Me (and More).
   OUTPUT      11 functions. Names: rowTag, ledRow, ledRowBase, LVN, detailItem, detailKeys,
               openDetail, detailSheet, moneyTab, moneyTabBase, SOON, meTab, meTabBase.
   DEPENDS ON  screens/ui.js and the files before it. This file was a part of screens/ui.js
               until 2026-12-11: the browser loads it right after, in the old order, so each
               name is found as before.
   RULES       The same rules as screens/ui.js.
   ========================================================================= */
/* ---------- MONEY: the ledger. One place for every number. ---------- */
function rowTag(x, sec) {
  const a = [];
  if (sec === "debts") {
    if (x.rate != null && bandOf(x.rate) === x.apr && x.rate > 0) a.push(x.rate + "% a year");
    else if (x.apr && x.apr !== "?") a.push(x.apr === "No interest" ? x.apr : x.apr + " a year");
    else if (x.high) a.push("8% or more a year");
  }
  if (sec === "cashes" && x.apy != null && x.apy > 0) a.push("Pays " + x.apy + "% a year");
  else if (sec === "cashes" && x.hy === "Yes") a.push("High-yield");
  return a.length ? `<div class="tiny muted">${a.join(" · ")}</div>` : "";
}
/* ledRow(sec, i, x) makes one row of the money lists. ledRowBase() is the part from this file. */
function ledRow(sec, i, x) {
  let h = ledRowBase(sec, i, x);
  if (typeof ledRowFreq === "function") h = ledRowFreq(h, sec, x); /* smart.js: how often an income comes */
  if (typeof ledRowHeard === "function") h = ledRowHeard(h, sec, x); /* liveflag.js: a live session set this amount */
  return h;
}
function ledRowBase(sec, i, x) {
  const nm =
    typeof rowName === "function"
      ? rowName(x, sec)
      : x.k; /* mycards.js: the player's own name, or the name of a card */
  return `<button class="rowbtn" data-a="rowedit" data-k="${sec}" data-v="${i}"><span>${esc(nm)}${x.s ? rowTag(x, sec) : `<div class="tiny muted">Guess · tap to make it exact</div>`}</span><span class="row"><b class="${x.s ? "" : "guess"}" data-fid="v:${sec}${i}">${money(x.amt)}</b><span class="caret"><i class=chev aria-hidden=true></i></span></span></button>`;
}
const LVN = [
  ["Amounts", "How much is in each one"],
  ["Details", "Rates, and which accounts pay you interest"],
  ["Protection", "The insurance that keeps a bad day from becoming a bad year"],
  ["Taxes", "Coming later"],
  ["Big plans", "Coming later"],
];
function detailItem(c, key) {
  const p = key.split(":"),
    i = +p[1];
  if (p[0] === "apr") {
    const x = c.debts[i];
    return {
      k: key,
      lv: 2,
      t: x.k,
      q: "What rate does it charge a year?",
      opts: APR_BANDS.concat(["No interest", "I'll find out"]),
      help: "It's called the APR. It's on your statement or in the lender's app.",
      cur: x.apr,
    };
  }
  if (p[0] === "hy") {
    const x = c.cashes[i];
    return {
      k: key,
      lv: 2,
      t: x.k,
      q: "Is it a high-yield account, one that pays clearly more than a big bank's regular savings?",
      opts: ["Yes", "No", "I'll find out"],
      help: "Accounts that do are called high-yield savings. Savings at a big bank usually pays close to nothing.",
      cur: x.hy,
    };
  }
  return {
    k: key,
    lv: 3,
    t: PROT_Q[p[1]][0],
    q:
      p[1] === "health"
        ? "How are you covered?"
        : p[1] === "disab"
          ? "If you got hurt and couldn't work, would insurance pay part of your income?"
          : "Do you have it?",
    opts: PROT_Q[p[1]][1],
    help: PROT_HELP[p[1]],
    cur: c.prot[p[1]],
  };
}
function detailKeys(c) {
  const t = todayISO(),
    ks = [];
  c.debts.forEach((x, i) => {
    if (x.amt > 0 && (!x.apr || x.apr === "?") && c.skip["apr:" + i] !== t) ks.push("apr:" + i);
  });
  c.cashes.forEach((x, i) => {
    if (/Savings/.test(x.k) && !x.hy) ks.push("hy:" + i);
  });
  Object.keys(PROT_Q).forEach(k => {
    if (!c.prot[k]) ks.push("prot:" + k);
  });
  return ks;
}
function openDetail(key) {
  const c = C(),
    all = detailKeys(c),
    nl = depthLevel(c) + 1,
    f = all.filter(k => detailItem(c, k).lv <= nl),
    ks = key ? [key] : f.length ? f : all;
  if (!ks.length) return;
  W = { kind: "detail", ks, i: 0, lv0: depthLevel(c) };
  sheet(detailSheet);
}
function detailSheet() {
  const w = W,
    c = C(),
    it = detailItem(c, w.ks[w.i]);
  return (
    head(
      "Level " + it.lv + " · " + LVN[it.lv - 1][0] + (w.ks.length > 1 ? " · " + (w.i + 1) + " of " + w.ks.length : ""),
      esc(it.t)
    ) +
    q(
      it.q,
      `<div class="stack">${it.opts.map(o => `<button class="rowbtn ${it.cur === o ? "sel" : ""}" data-a="dans" data-v="${o}"><span>${o}</span><span class="caret"><i class=chev aria-hidden=true></i></span></button>`).join("")}</div>`,
      it.help
    ) +
    (it.lv === 2 ? ratePad() : "") +
    (w.i > 0 ? `<button class="ghost wide" data-a="dback">Back one</button>` : "") +
    `<div class="tiny muted">One tap and it moves on.</div>`
  );
}
/* MONEY TAB.
   moneyTab() makes the full tab. It calls each part by name, in the load order of the files.
   moneyTabBase() is the part from this file. */
function moneyTab() {
  let h = moneyTabBase();
  if (typeof moneyTabHead === "function") h = moneyTabHead(h); /* ux.js: the tab title replaces the old title */
  if (typeof moneyTabKeyCard === "function") h = moneyTabKeyCard(h); /* metrics.js: the card "Key numbers" */
  if (typeof moneyTabDebtPlan === "function") h = moneyTabDebtPlan(h); /* debts.js: the button for the debt plan */
  if (typeof moneyTabImport === "function") h = moneyTabImport(h); /* import.js: the button to read a statement file */
  if (typeof moneyTabLogLink === "function") h = moneyTabLogLink(h); /* moneylog.js: the button for the money log */
  if (typeof moneyTabTaxRow === "function") h = moneyTabTaxRow(h); /* gig.js: the row "Tax money" */
  if (typeof moneyTabPlanRows === "function") h = moneyTabPlanRows(h); /* csp.js: the spending plan, the audit */
  if (typeof moneyTabRcRow === "function")
    h = moneyTabRcRow(h); /* recalc.js: the row "Recalculating", when a date moved */
  if (typeof moneyTabLook === "function")
    h = moneyTabLook(h); /* look.js: the stat row and the charts, under the title */
  return h;
}
function moneyTabBase() {
  const c = C(),
    d = D,
    cash = rsum(c.cashes),
    allReal = sharpPct(c) >= 100,
    lv = depthLevel(c),
    nl = lv < 3 ? lv + 1 : null,
    dk = detailKeys(c);
  /* a list with nothing in it and no answer is not a zero */
  const known = { cashes: "cash", invs: "inv", debts: "debt" },
    tot = (v, rows, key) =>
      `<b class="${rows.every(x => x.s) ? "" : "guess"}">${known[key] ? balTxt(c, known[key], v) : money(v)}</b>`;
  const sec = (title, key, rows, total, addLabel) =>
    `<div class="card"><div class="row between"><h3>${title}</h3>${tot(total, rows, key)}</div>${typeof allocBar === "function" ? allocBar(c, ALLOC_BY_ROWS[key], null, { slim: true, end: true }) : ""}${typeof ledSortChips === "function" ? ledSortChips(c, key, rows) : ""}<div class="stack" style="margin-top:8px">${(typeof ledOrder === "function" ? ledOrder(c, key, rows) : rows.map((x, i) => ({ x, i }))).map(o => ledRow(key, o.i, o.x)).join("") || (typeof UX_ON !== "undefined" && UX_ON ? emptyState(key) : `<div class="small muted">Nothing here.</div>`)}${addLabel ? `<button class="ghost slim" data-a="rowadd" data-v="${key}">${addLabel}</button>` : ""}</div></div>`;
  const prow = (label, val, key) =>
    `<button class="rowbtn" data-a="detail" data-v="${key}"><span>${label}</span><span class="row"><b class="${val ? "" : "guess"}">${val || "Tap to answer"}</b><span class="caret"><i class=chev aria-hidden=true></i></span></span></button>`;
  const S =
    typeof dkSec === "function" ? dkSec : (id, i, t, one, v, body) => body; /* dash.js: a section that starts closed */
  return `<div class="stack"><h1>Money</h1><div class="small muted">Every number the game uses lives here. Tap any line to change it. It updates everywhere at once. Faded numbers are guesses that don't count yet.</div>
 <!--tl:rest-->
 ${S(
   "have",
   "💰",
   "What you have and owe",
   "Each account and each debt. Tap a line to change it.",
   typeof lkNwText === "function" ? lkNwText(c, d).txt : money(d.nw),
   `<div class="card next"><div class="row between"><span class="tiny muted">What you have, minus what you owe ${ib("term:ownowe")}</span>${allReal ? "" : `<span class="pill warn">Has guesses in it</span>`}</div><div class="big ${allReal ? "" : "guess"}" data-fid="v:nw">${typeof lkNwText === "function" ? lkNwText(c, d).txt : money(d.nw)}</div><div class="tiny muted">${money(cash + c.inv)} you have, ${balKnown(c, "debt") ? "minus " + money(c.debt) + " you owe" : "what you owe is not known yet"}${balKnown(c, "cash") ? "" : ". Your cash is not known yet, so it is not in it"}</div><button class="ghost slim" style="margin-top:6px" data-a="lkbrk" data-v="nw">See each account <i class=chev aria-hidden=true></i></button></div>
 ${sec("Cash", "cashes", c.cashes, cash, "Add an account")}
 ${sec("Investments", "invs", c.invs, c.inv, "Add an account")}
 ${sec("What you owe", "debts", c.debts, c.debt, "Add a debt")}
 ${c.debt > 0 ? `<button class="ghost wide" data-a="flow" data-v="pay">Log a debt payment</button>` : ""}`,
   [
     "Net worth: " + money(cash + c.inv) + " you have − " + money(c.debt) + " you owe = " + money(d.nw) + ".",
     BAL_KEYS.every(k => balKnown(c, k))
       ? ""
       : "Not in it, because it is not known yet: your " +
         BAL_KEYS.filter(k => !balKnown(c, k))
           .map(k => BAL_NAME[k])
           .join(" and ") +
         ".",
     "A range means some of it is still a guess or a range you tapped.",
   ]
 )}
 ${S(
   "flow",
   "🔁",
   "Money in and out",
   "What comes in and what goes out each month.",
   money(c.take - c.spend) + " left",
   `${sec("Money coming in each month", "incs", c.incs, c.take, "Add another source")}
 ${c.steady !== "Steady" ? `<button class="rowbtn" data-a="rowedit" data-k="low" data-v="0"><span>In a low month${c.sharp.low ? "" : `<div class="tiny muted">Guess · tap to make it exact</div>`}</span><span class="row"><b class="${c.sharp.low ? "" : "guess"}">${money(c.low)}</b><span class="caret"><i class=chev aria-hidden=true></i></span></span></button>` : ""}
 <div class="card"><div class="row between"><h3>Money going out each month</h3>${tot(c.spend, c.spends)}</div>${typeof allocBar === "function" ? allocBar(c, "spend", null, { slim: true, end: true }) : ""}<div class="stack" style="margin-top:8px">${(() => {
   const ms = monthSpent(c, todayISO().slice(0, 7));
   return c.spends
     .map(
       (x, i) =>
         ledRow("spends", i, x) +
         (ms[x.k]
           ? `<div class="tiny muted" style="margin:-4px 0 2px 4px">Logged so far this month: ${money(ms[x.k])} of ${money(x.amt)}</div>${bar(Math.min(100, (ms[x.k] / Math.max(1, x.amt)) * 100))}`
           : "")
     )
     .join("");
 })()}${c.home === "With family" ? `<button class="rowbtn" data-a="rowedit" data-k="moveOut" data-v="0"><span>Extra it would cost to move out<div class="tiny muted">Keeps your freedom number honest</div></span><span class="row"><b>${money(c.moveOut)}</b><span class="caret"><i class=chev aria-hidden=true></i></span></span></button>` : ""}</div><div class="tiny muted" style="margin-top:6px">Left over each month: ${money(c.take - c.spend)}${runDebts(c).length ? ". What you pay on debts now is part of what goes out." : ""}</div></div>`,
   ["Left each month: " + money(c.take) + " in − " + money(c.spend) + " out = " + money(c.take - c.spend) + "."]
 )}
 ${S("machine", "⚙️", "Your money machine", "What your money earns you, against what your debts cost you.", "", machineCard(c, d) + (typeof bossCard === "function" ? bossCard(c) : ""))}
 ${S("free", "🟢", "Free to spend", "What is left for food, fun and the rest after bills and goals.", "", freeCard(c, d))}
 ${S(
   "records",
   "📒",
   "Records and history",
   "Statements, taxes, the year ahead and what you logged.",
   "",
   `${ledgerCard(c, d)}${taxCard(c, d)}${typeof yearCards === "function" ? yearCards(c, d) : ""}
 ${monthStatement(c)}
 ${statementsCard()}
 ${schedCard(c)}
 <details><summary>Cash flow history (${c.moves.length})</summary><div class="inner stack">${
   c.moves.length
     ? c.moves
         .slice(-15)
         .reverse()
         .map(
           m =>
             `<div class="row between small"><span>${nice(m.d)} · ${esc(moveLine(m))}</span><b style="color:${flowSign(m) > 0 ? "var(--good)" : flowSign(m) < 0 ? "var(--bad)" : "var(--text)"}">${flowSign(m) ? signed(flowSign(m)) : money(m.amt)}</b></div>`
         )
         .join("")
     : `<div class="small muted">Nothing logged yet.</div>`
 }</div></details>`
 )}
 ${S(
   "picture",
   "🛡️",
   "Your picture and protection",
   "How complete your numbers are, and the cover that protects them.",
   lv === 0 ? "Level 1" : "Level " + lv + " of 5",
   `<div class="card"><div class="row between"><h3>How complete is your picture</h3><b>${lv === 0 ? "Working on Level 1" : "Level " + lv + " of 5"}</b></div><div class="lvls">${LVN.map((x, i) => `<div class="lvl ${i < lv ? "on" : i === lv ? "cur" : ""}"><b>${i < lv ? "✓" : i + 1}</b><span>${x[0]}</span></div>`).join("")}</div>${nl ? `<div class="small" style="margin-top:8px"><b>Level ${nl}: ${LVN[nl - 1][0]}.</b> ${LVN[nl - 1][1]}.</div><button class="primary go wide" style="margin-top:8px" data-a="${lv === 0 ? "sharp" : "detail"}" data-v="${lv === 0 ? sharpList(c).find(k => !isSharp(c, k)) || "take" : ""}">${lv === 0 ? "Make my numbers real" : dk.length ? "Fill in Level " + nl + " · all taps" : "Level " + nl + " is waiting on answers you said you'd find"}</button>` : `<div class="small muted" style="margin-top:8px">Levels 1 to 3 are done. Levels 4 and 5 are coming later.</div>`}</div>
 <div class="card"><div class="row between"><h3>Work benefits and protection</h3><span class="tiny muted">Levels 2 and 3</span></div><div class="stack" style="margin-top:8px">${isEmployee(c) ? `<button class="rowbtn" data-a="sharp" data-v="match"><span>Retirement match at work</span><span class="row"><b class="${c.sharp.match ? "" : "guess"}">${c.sharp.match ? (c.match === "yes" ? "Yes, getting all of it" : c.match === "no" ? "Yes, not getting all of it" : "No match offered") : "Tap to answer"}</b><span class="caret"><i class=chev aria-hidden=true></i></span></span></button>` : ""}${
   /* cover.js: the insurance needs, with the gap in dollars, in place of the yes / no rows */
   typeof coverRows === "function"
     ? coverRows(c, prow)
     : Object.keys(PROT_Q)
         .map(k => prow(PROT_Q[k][0], c.prot[k], "prot:" + k))
         .join("")
 }</div></div>`
 )}
 ${flagBtn()}</div>`;
}

/* ---------- ME (and more) ---------- */
/* What is not in the game yet. A part that is built leaves this list (Dec 25 2026: the mentors are in What if, the
   judge is in Quest mode, Guilds is a row of the Menu, and Money fire drills is the practice for a hard day). */
const SOON = [
  [
    "The Enneagram-style test",
    "A real set of questions about what drives you with money, with a result written in money terms.",
  ],
  ["Strategy collection", "Every strategy you learn is seen. Every one you use is caught. Some are legendary."],
  ["Routes", "Different lifts up the mountain: index funds, real estate, a business. Speed, seats and risk."],
];
/* ME TAB.
   meTab() makes the full tab. It calls each part by name, in the load order of the files.
   meTabBase() is the part from this file. */
function meTab() {
  let h = meTabBase();
  if (typeof meTabHead === "function") h = meTabHead(h); /* ux.js: the tab title, Beginner or Expert, the color */
  if (typeof meTabReveal === "function") h = meTabReveal(h); /* reveal.js: the row for the character sheet */
  if (typeof meTabHousehold === "function") h = meTabHousehold(h); /* amounts.js: how many roommates and kids */
  if (typeof meTabJobs === "function") h = meTabJobs(h); /* jobs.js: the block "Your unpaid jobs" */
  if (typeof meTabQuiz === "function") h = meTabQuiz(h); /* quizzes.js: the row "Quizzes" */
  if (typeof meTabValues === "function") h = meTabValues(h); /* values.js: the row "Is my money going where I want?" */
  if (typeof meTabFounding === "function") h = meTabFounding(h); /* founding.js: the mark "Founding Tester" */
  if (typeof meTabPeople === "function") h = meTabPeople(h); /* profiles.js: the card "Your people" */
  return h;
}
function meTabBase() {
  const c = C(),
    d = D,
    now = identityNow(c, d),
    want = IDENT.find(i => i.id === c.want) || IDENT[1],
    ch = chapterOf(c);
  return `<div class="stack"><h1>${esc(c.name)}</h1>
 ${themeCard()}
 ${toneCard(c)}
 ${typeof chartCard === "function" ? chartCard(c) : ""}
 ${mtypeCard(c)}
 ${typeof calsCard === "function" ? calsCard(c) : ""}
 ${rivalCard(c, d)}
 <div class="card"><div class="row between"><div class="tiny muted">Your chapter of life</div>${ib("chap:" + ch)}</div><h2>${ch}</h2><div class="small muted">${CHAPTERS.find(x => x.n === ch).one}</div>
  ${ch === "Starting Out on Your Own" ? `<div class="small" style="margin-top:8px">What kind of start did you get?</div>${chipsRow("launch", Object.keys(LAUNCH), c.launch, "cset")}<div class="tiny muted">${LAUNCH[c.launch]}</div>` : ""}</div>
 <div class="card stack"><div><div class="tiny muted">Right now you play like</div><h2>${now.n}</h2><div class="small muted">${now.one}</div></div>
  <div><div class="small">Who do you want to be?</div><div class="chips">${IDENT.slice(1)
    .map(
      i =>
        `<button class="chip ${c.want === i.id ? "on" : ""}" data-a="cset" data-k="want" data-v="${i.id}">${i.n}</button>`
    )
    .join("")}</div></div>
  <div class="tile"><div class="small"><b>What it takes to become ${want.n}</b></div>${want.crit
    .map(k => {
      const ok = k[1](d, c);
      return `<div class="row between small"><span>${k[0]}</span><span class="pill ${ok ? "buff" : "warn"}">${ok ? "Done" : "Not yet"}</span></div>`;
    })
    .join(
      ""
    )}${want.crit.every(k => k[1](d, c)) ? `<div class="small" style="color:var(--good)">You're there.</div>` : ""}</div></div>
 ${c.cross6 || c.cross7 ? `<div class="card"><div class="tiny muted">Your crossroads choices</div>${c.cross6 ? `<div class="small">At Quiet Quitting FI: <b>${esc(c.cross6)}</b></div>` : ""}${c.cross7 ? `<div class="small">At Coast: <b>${esc(c.cross7)}</b></div>` : ""}${c.happy ? `<div class="small">Happy with life right now: <b>${esc(c.happy)}</b></div>` : ""}<button class="ghost slim" data-a="cross" data-v="${c.cross7 ? 7 : 6}">Choose again</button></div>` : ""}
 <details><summary>What you're like (optional)</summary><div class="inner stack">${q(
   "Which sounds most like you with money?",
   `<div class="stack">${Object.keys(ELEMENTS)
     .map(
       e =>
         `<button class="rowbtn ${c.element === e ? "sel" : ""}" data-a="cset" data-k="element" data-v="${e}"><span><b>${e}</b><div class="tiny muted">${ELEMENTS[e]}</div></span></button>`
     )
     .join("")}</div>`
 )}${q("Plans or going with the flow?", chipsRow("order", ["Planner", "A bit of both", "Free spirit"], c.order, "cset"))}${q("Who do you spend on first?", chipsRow("give", ["Others first", "Balanced", "Me first"], c.give, "cset"))}${q("Got an unfair advantage?", chipsRow("adv", ["None", "Deal hunter", "High-paying skill", "Low cost of living", "A strong network", "Family business"], c.adv, "cset"))}${q("Do you chase card or bank bonuses?", chipsRow("bonus", ["yes", "no"], c.bonus, "cset"))}</div></details>
 <details><summary>Your timeline</summary><div class="inner small stack">${q(
   "When would you like work to be optional?",
   chipsRow(
     "ret",
     [45, 50, 55, 60, 65, 70].filter(x => x > c.age),
     c.ret,
     "csetn"
   )
 )}${q("Plan your money to last until", chipsRow("death", [85, 90, 95, 100], c.death, "csetn"), "A long life is the expensive kind. 90 or more is the safe side.")}<div>Now ${c.age}. ${Math.max(0, c.ret - c.age)} working years left, then ${c.death - c.ret} years after work.</div><div class="muted">${c.death - c.ret > c.ret - c.age ? "You'd be retired longer than you'll work from here. Plan to take money out more slowly and keep more safety." : "You'll work longer than you'll be retired from here."}</div></div></details>
 <details><summary>${T("Your strengths in numbers", "Stats")}</summary><div class="inner stack">${d.stats.map(s => `<div class="stat"><span>${T(s[0], s[1])}</span>${bar(((s[2] - 8) / 12) * 100, "ac")}<b>${s[2]}</b></div>`).join("")}<div class="tiny muted">Scored 8 to 20. Early estimates that get sharper as you play.</div></div></details>
 <details><summary>Badges (${c.badges.length})</summary><div class="inner chips">${c.badges.length ? c.badges.map(b => `<span class="pill buff">${esc(b.label)}</span>`).join("") : `<span class="small muted">Your first badge is one step away.</span>`}</div></details>
 ${G.demo ? "" : `<button class="ghost wide" data-a="edit">Change my starting answers</button>`}
 <h2 style="margin-top:8px">More</h2>
 <button class="node" data-a="coach"><b>Coach view</b><div class="tiny muted">Everything a coach needs on one screen, with a session agenda.</div></button>
 <button class="node" data-a="people"><b>Profiles</b><div class="tiny muted">${G.demo ? "Sample characters" : G.chars.length + " " + (G.chars.length === 1 ? "person" : "people") + ". Add the people you coach or live with, and flip between them"}</div></button>
 <button class="node" data-a="find"><b>Find your era in 60 seconds</b><div class="tiny muted">Five taps. Good for showing a friend.</div></button>
 <button class="node" data-a="share"><b>Share the game</b><div class="tiny muted">A code to scan.</div></button>
 <button class="node" data-a="backup"><b>Save or move my game</b><div class="tiny muted">Copy your game as text, or paste one in.</div></button>
 ${typeof roughRow === "function" ? roughRow() : "" /* enough.js: the Rough numbers switch */}
 <div class="card"><div class="row between"><div><b>Game words</b><div class="tiny muted">Show the game term next to the plain word, like Runway (HP).</div></div><div class="seg"><button class="${G.gamer ? "" : "on"}" data-a="gamer" data-v="0">Off</button><button class="${G.gamer ? "on" : ""}" data-a="gamer" data-v="1">On</button></div></div></div>
 ${typeof meReports === "function" ? meReports() /* fbreport.js: the reports, and the screens flagged before */ : `<details><summary>Screens you flagged (${G.flags.length})</summary><div class="inner stack">${G.flags.length ? G.flags.map(f => `<div class="small">${nice(f.d)} · ${esc(f.where)} · <b>${esc(f.kind)}</b></div>`).join("") + `<div class="tiny muted">These are included when you copy your game.</div>` : `<div class="small muted">Tap "Flag this screen" at the bottom of any screen.</div>`}</div></details>`}
 <details><summary>Coming soon (${SOON.filter(s => s[0] !== "Rivals" && s[0] !== "The Enneagram-style test").length})</summary><div class="inner stack">${SOON.filter(
   s => s[0] !== "Rivals" && s[0] !== "The Enneagram-style test"
 )
   .map(s => `<div><b>${s[0]}</b><div class="small muted">${s[1]}</div></div>`)
   .join("")}</div></details>
 <div class="tiny muted">SLAM the Game is practice, like a fitness app for money. ${EDU}</div>
 <button class="ghost" data-a="reset">Reset to the sample characters</button>
 ${flagBtn()}</div>`;
}
