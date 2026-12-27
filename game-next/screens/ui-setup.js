/* ============================================================================
   SLAM the Game: screens/ui-setup.js
   PURPOSE     The sheets that take the first numbers: getting started (setup), the
               questions that make a number exact (sharpen), and the credit list.
   OUTPUT      11 functions. Names: DECADES, HOMEMAP, ACCT_HELP, SETUP, openSetup,
               setupSheet, setupSheetBase, finishSetup, finishSetupBase, moneyO, openSharp,
               sharpSheet, sharpSheetBase, creditList, and 1 more.
   DEPENDS ON  screens/ui.js and the files before it. This file was a part of screens/ui.js
               until 2026-12-11: the browser loads it right after, in the old order, so each
               name is found as before.
   RULES       The same rules as screens/ui.js.
   ========================================================================= */
/* getting started: who you are and what you have. No numbers. Nothing you could answer "I don't know" to. */
const DECADES = {
  Teens: [16, 19],
  "20s": [20, 29],
  "30s": [30, 39],
  "40s": [40, 49],
  "50s": [50, 59],
  "60s": [60, 69],
  "70s and up": [70, 80],
};
const HOMEMAP = { "I rent": "Renting", "I own": "Owning", "No cost": "With family" };
const ACCT_HELP = {
  "Retirement plan at work": "A 401(k), 403(b) or similar.",
  "IRA or Roth IRA": "A retirement account you opened yourself.",
  "Other investments": "A brokerage app, stocks, funds.",
  HSA: "A health savings account tied to your health plan.",
};
const SETUP = [
  {
    t: "About you",
    req: w => w.o.age !== null,
    b: w =>
      q("How old are you?", chipsRow("ageDec", Object.keys(DECADES), w.o.ageDec || "", "agedec")) +
      (w.o.ageDec
        ? q(
            "Exactly?",
            `<div class="chips">${(() => {
              const r = DECADES[w.o.ageDec],
                o = [];
              for (let a = r[0]; a <= r[1]; a++) o.push(a);
              return o;
            })()
              .map(
                a =>
                  `<button class="chip ${w.o.age === a ? "on" : ""}" data-a="setn" data-k="age" data-v="${a}">${a}</button>`
              )
              .join("")}</div>`
          )
        : "") +
      `<details class="math"${w.o.name && w.o.name !== "You" ? " open" : ""}><summary>Name your character. You can skip this</summary><div class="field" style="padding:8px 10px"><label class="small" for="name">A name for your character</label><input type="text" id="name" data-k="name" maxlength="20" value="${esc(w.o.name === "You" ? "" : w.o.name)}" placeholder="You"></div></details>`,
  },
  {
    t: "Your work",
    req: w => w.o.work && w.o.incKinds.length && w.o.payFreq && w.o.steady,
    b: w =>
      q(
        "What's your work right now?",
        chipsRow(
          "work",
          ["Student", "First job", "Established", "Between jobs", "Self-employed", "Retired"],
          w.o.work || ""
        ),
        '"Established" means you\'ve been working for a few years.'
      ) +
      q("Where does your money come from? Tap all that fit", multiRow("incKinds", INC_KINDS, w.o.incKinds)) +
      q(
        "How often does money come in?",
        chipsRow("payFreq", ["Weekly", "Every 2 weeks", "Twice a month", "Monthly", "It varies"], w.o.payFreq || "")
      ) +
      q("Is it about the same each time?", chipsRow("steady", ["Steady", "Changes month to month"], w.o.steady || "")),
  },
  {
    t: "Your home",
    req: w => w.o.homeQ && w.o.live.length,
    b: w =>
      q("Where do you live?", chipsRow("homeQ", Object.keys(HOMEMAP), w.o.homeQ || "")) +
      q(
        "Who lives there with you? Tap all that fit",
        multiRow("live", ["On my own", "Roommates", "A partner", "Kids", "Parents or family"], w.o.live)
      ),
  },
  {
    t: "Your people",
    req: w => w.o.rel && w.o.deps && w.o.share,
    b: w =>
      q(
        "Relationship",
        chipsRow("rel", ["Single by choice", "Single, seeking", "Dating", "Partnered", "Married"], w.o.rel || "")
      ) +
      q(
        "Does anyone rely on you for money?",
        chipsRow("deps", ["None", "Planning", "Kids", "Supporting a parent"], w.o.deps || ""),
        '"Planning" means kids are on the way or in the plan.'
      ) +
      q(
        "Do you combine money with anyone?",
        chipsRow("share", ["No one", "A partner", "More than one partner", "Family"], w.o.share || ""),
        "Splitting rent or bills with a roommate doesn't count. This is about shared accounts or shared goals."
      ),
  },
  {
    t: "What you owe",
    req: w => true,
    b: w =>
      `<div class="small muted">Tap every kind you have. No amounts. If you have none, just tap Next.</div><div class="stack">${DEBT_KINDS.map(d => `<button class="rowbtn ${w.o.debtKinds.includes(d[0]) ? "sel" : ""}" data-a="tog" data-k="debtKinds" data-v="${d[0]}"><span>${d[0]}</span><b>${w.o.debtKinds.includes(d[0]) ? "Yes" : ""}</b></button>`).join("")}<button class="rowbtn ${w.o.mort ? "sel" : ""}" data-a="togb" data-k="mort"><span>Mortgage</span><b>${w.o.mort ? "Yes" : ""}</b></button></div>`,
  },
  {
    t: "Where your money lives",
    req: w => true,
    b: w =>
      `<div class="small muted">Tap every kind of account you have. If none, just tap Next.</div><div class="stack">${ACCT_KINDS.map(a => `<button class="rowbtn ${w.o.accts.includes(a) ? "sel" : ""}" data-a="tog" data-k="accts" data-v="${a}"><span>${a}${ACCT_HELP[a] ? `<div class="tiny muted">${ACCT_HELP[a]}</div>` : ""}</span><b>${w.o.accts.includes(a) ? "Yes" : ""}</b></button>`).join("")}</div>`,
  },
  {
    t: "Three gut checks",
    req: w => w.o.can1k && w.o.cover && w.o.invest,
    b: w =>
      q(
        "A $1,000 surprise bill lands today. Could you pay it without borrowing?",
        chipsRow("can1k", ["Yes", "No"], w.o.can1k || "")
      ) +
      q(
        "If money stopped coming in, how long could you cover your bills?",
        chipsRow("cover", Object.keys(COVER), w.o.cover || "")
      ) +
      q("Do you put money into investments?", chipsRow("invest", ["No", "Sometimes", "Every month"], w.o.invest || "")),
  },
];
function openSetup(mode) {
  if (typeof openSetupQuest === "function" && openSetupQuest(mode)) return; /* questlog.js: back to the same question */
  const edit = mode === "edit",
    base = edit ? clone(C()) : newChar();
  if (edit) {
    base.ageDec =
      Object.keys(DECADES).find(k => base.age >= DECADES[k][0] && base.age <= DECADES[k][1]) || "70s and up";
    base.homeQ = Object.keys(HOMEMAP).find(k => HOMEMAP[k] === base.home);
  } else
    Object.assign(base, {
      age: null,
      ageDec: null,
      work: null,
      incKinds: [],
      payFreq: null,
      steady: null,
      homeQ: null,
      live: [],
      rel: null,
      deps: null,
      share: null,
      accts: [],
      can1k: null,
      cover: null,
      invest: null,
    });
  if (typeof openSetupCb === "function")
    openSetupCb(base, mode); /* couldbe.js: the rest of setup keeps the four answers */
  W = { kind: "setup", mode, add: mode === "add", step: 0, o: base };
  if (typeof SM_ORDER_V !== "undefined") W.ord = SM_ORDER_V; /* smart.js: the order of the pages this sheet has */
  sheet(setupSheet);
}
/* THE SETUP SHEET.
   setupSheet() makes the full sheet. It calls each part by name. setupSheetBase() is the part from this file. */
function setupSheet() {
  const w = W;
  /* spiral.js: between two rounds, the number of the round and the level change; the pick for a beat */
  const sp = typeof spSetupSheet === "function" ? spSetupSheet(w) : null;
  if (sp) return sp;
  let h = setupSheetBase();
  /* planner.js: questions left, what the game knows, the fast finish */
  if (typeof setupSheetPlan === "function") h = setupSheetPlan(h, w);
  if (typeof setupSheetRead === "function") h = setupSheetRead(h, w); /* ux.js: the line "Your first read" */
  if (typeof setupSheetDoor === "function") h = setupSheetDoor(h, w); /* okay.js: the question "Am I okay?" */
  return h;
}
function setupSheetBase() {
  const w = W,
    st = SETUP[w.step],
    L = typeof smLive === "function" ? smLive(w) : SM_ORDER,
    at = L.indexOf(w.step),
    n = L.length,
    sp = typeof spHead === "function" ? spHead(w) : null /* spiral.js: the meter and the round */,
    ok = st.req(w);
  return (
    (sp ||
      head("Getting started · page " + (at + 1) + " of " + n, st.t) +
        `<div><div class="tiny muted">All taps. No numbers yet.</div>${bar((at / n) * 100)}</div>`) +
    `${st.b(w)}${w.err && !ok ? `<div class="err">One question still needs an answer. It's outlined above.</div>` : ""}<div class="row between">${at > 0 ? `<button class="ghost" data-a="wback">Back one</button>` : "<span></span>"}<button class="${ok ? "primary go" : "ghost"}" data-a="wnext">${(typeof spNextLabel === "function" && spNextLabel(w)) || (smIsLast(w) ? "See where I stand" : "Next: page " + (at + 2) + " of " + n)}</button></div>`
  );
}
/* FINISH THE SETUP: make the profile from the answers, or change it.
   finishSetup() is the full function. It calls each part by name. finishSetupBase() is the part from this file. */
function finishSetup() {
  /* planner.js, step 1 of 2: clear a question that waited, and make the note for the celebration. */
  const pl = typeof finishSetupPlanStart === "function" ? finishSetupPlanStart() : null;
  const door = !!(W && W.door); /* okay.js: the setup came from the front door */
  if (typeof finishSetupTaps === "function") finishSetupTaps(); /* fewer.js: keep the count of setup's taps */
  if (typeof finishSetupPay === "function") finishSetupPay(); /* smart.js: keep how often each income comes */
  if (typeof finishSetupTax === "function") finishSetupTax(); /* smart.js: the answers of the taxes round */
  if (typeof finishSetupAm === "function") finishSetupAm(); /* amounts.js: the amounts of the rounds become rows */
  const r = finishSetupBase();
  if (pl) finishSetupPlanEnd(pl.w, pl.isNew); /* planner.js, step 2 of 2: lay out the first week */
  if (door && typeof finishSetupOkay === "function") finishSetupOkay(); /* okay.js: the answer to "Am I okay?" */
  if (typeof finishSetupFounding === "function")
    finishSetupFounding(); /* founding.js: tell the account that setup is finished */
  return r;
}
function finishSetupBase() {
  const w = W,
    o = w.o,
    edit = w.mode === "edit";
  if (!o.name || !String(o.name).trim()) o.name = "You";
  o.name = String(o.name).trim();
  o.home = HOMEMAP[o.homeQ];
  delete o.homeQ;
  delete o.ageDec;
  if (o.feel0) o.gentle = o.feel0 === "I'd rather not look";
  if (!edit) {
    o.payKnown = false;
    o.payNext = "9999-12-31";
    o.ret = Math.max(60, o.age + 5);
    o.placed = false;
  }
  applyTypical(o);
  if (typeof amDebtPay === "function" && o.led !== false) {
    amDebtPay(o); /* amounts.js: the payment on cards and loans, for a debt that setup just added */
    syncDebt(o);
  }
  o.confEra = null;
  const d = derive(o);
  if (!o.placed) {
    o.confEra = d.rawEra;
    o.peakEra = d.rawEra;
    o.dark = false;
  } else o.confEra = Math.min(d.rawEra, C().confEra);
  o.demo = false;
  if (!edit) o.hist = [snapshot(o, d, todayISO(), false)];
  if (G.demo) {
    G = Object.assign(fresh(), {
      chars: [o],
      active: 0,
      demo: false,
      house: { share: o.share },
      flags: G.flags,
      gamer: G.gamer,
      look: G.look,
      voice: G.voice,
      voice2: G.voice2,
    });
  } else if (w.add) {
    G.chars.push(o);
    G.active = G.chars.length - 1;
  } else {
    G.chars[G.active] = o;
    G.house.share = o.share;
  }
  if (o.ssq) {
    o.x = o.x || {};
    o.x.ss = o.ssq === "No, leave it out" ? 0 : o.ssq === "Yes, in full" ? 1 : 0.75;
    o.x.done = o.x.done || {};
    o.x.done.ss = o.ssq;
  }
  const got = settle(o, null);
  save();
  tab = "home";
  render();
  /* couldbe.js: a profile made by What it is / What it could be goes on in that flow */
  if (!edit && typeof finishSetupCb === "function" && finishSetupCb(w, o)) return;
  /* element.js: a new profile gets the character reveal in place of the card "Your character is ready". */
  if (!edit && typeof finishSetupReveal === "function" && finishSetupReveal(o)) return;
  celebrate(
    edit ? "Answers updated" : "Your character is ready",
    [edit ? null : "A guess for people like you: " + eraName(D)].concat(got.slice(0, 2)),
    edit
      ? null
      : o.gentle
        ? "That took zero numbers. Next is one small win, and you pick it."
        : "That took zero numbers. Next, make your numbers close. A few taps each."
  );
}

/* sharpening: one piece at a time, each one makes the picture clearer */
function moneyO(c) {
  return {
    incs: clone(c.incs),
    low: c.low,
    spends: clone(c.spends),
    moveOut: c.moveOut,
    cashes: clone(c.cashes),
    invs: clone(c.invs),
    debts: clone(c.debts),
    match: null,
    tax: null,
    verified: null,
  };
}
function openSharp(qk) {
  W = { kind: "sharp", q: qk, i: 0, t: {}, pad: null, o: moneyO(C()) };
  sheet(sharpSheet);
}
/* THE SHEET "MAKE YOUR NUMBERS REAL".
   sharpSheet() makes the full sheet. It calls each part by name. sharpSheetBase() is the part from this file. */
function sharpSheet() {
  /* ask2.js: the questions about the job and the accounts have their own form. */
  const own = typeof sharpSheetAsk2 === "function" ? sharpSheetAsk2() : null;
  if (own !== null) return own;
  /* ask.js: one small question at a time. It uses sharpSheetBase() for the questions that it does not have. */
  return typeof askSheet === "function" ? askSheet() : sharpSheetBase();
}
function sharpSheetBase() {
  const w = W,
    c = C(),
    k = w.q,
    o = w.o,
    pct = sharpPct(c);
  let b = "";
  if (k === "take")
    b =
      `<div class="tile"><div class="eyebrow">Per month, after taxes</div><div class="small">${c.work === "Between jobs" ? "What's coming in each month right now: unemployment, gigs, help." : "What actually lands in your account in a typical month."} Tap the closest range.</div></div>` +
      rowsBlock("n", o.incs, "take") +
      shiftPanel() +
      (c.steady === "Steady" ? "" : numq("low", "All together, in a low month", "low", { compact: true }));
  else if (k === "spend") {
    const x = o.spends[w.i];
    b =
      `<div class="tiny muted">Spending · ${w.i + 1} of ${o.spends.length}</div>` +
      numq("s:" + w.i, "<b>" + x.k + "</b> each month", "cat", {
        help:
          SPEND_ONE[x.k] +
          (c.home === "With family" ? " Only count what you pay yourself." : "") +
          " Tap the closest range and it moves on.",
      });
  } else if (k === "cash")
    b =
      `<div class="small muted">Cash you could get to this week. Not investments.</div>` +
      rowsBlock("c", o.cashes, "cash");
  else if (k === "inv")
    b = `<div class="small muted">What each account is worth today.</div>` + rowsBlock("v", o.invs, "inv");
  else if (k === "debt")
    b =
      `<div class="small muted">The faded numbers are guesses. Change the ones that are off, then make them real.</div>` +
      o.debts
        .map(
          (x, i) =>
            `<div class="card stack">${numq("d:" + i, esc(x.k), "debt", { compact: true })}<div class="row between"><span class="small">Does it charge 8% or more a year?</span><div class="seg"><button class="${x.high ? "on" : ""}" data-a="dhigh" data-k="${i}" data-v="1">Yes</button><button class="${x.high ? "" : "on"}" data-a="dhigh" data-k="${i}" data-v="0">No</button></div></div></div>`
        )
        .join("") +
      `<div class="tiny muted">Cards, payday loans and pay-later plans nearly always charge more than 8%.</div>`;
  else if (k === "match")
    b =
      `<div class="tile small">A match is free money. When you put some of your pay into the retirement plan at work, your employer adds some too.</div>` +
      q(
        "Does your job do that?",
        `<div class="stack">${["Yes, and I get all of it", "Yes, but I don't get all of it", "My job has no match", "I'm not sure"].map(x => `<button class="rowbtn ${o.match === x ? "sel" : ""}" data-a="set" data-k="match" data-v="${x}"><span>${x}</span></button>`).join("")}</div>`
      );
  else
    b =
      `<div class="tile small">Tax-friendly accounts are a Roth IRA, an HSA, and the retirement plan at work. Money inside them is taxed less, so it grows faster.</div>` +
      q(
        "How full are yours each year?",
        `<div class="stack">${["All of them are full", "I put in some", "Not yet"].map(x => `<button class="rowbtn ${o.tax === x ? "sel" : ""}" data-a="set" data-k="tax" data-v="${x}"><span>${x}</span></button>`).join("")}</div>`
      );
  return (
    head("Make your numbers real", SHARP_Q[k]) +
    `<div><div class="tiny muted">${sharpList(c).filter(x => isSharp(c, x)).length} of ${sharpList(c).length} real</div>${bar(pct)}</div>${b}${w.err ? `<div class="err">Tap one to keep going.</div>` : ""}<button class="primary wide go" data-a="sharpdone">${k === "match" || k === "tax" ? "Save" : k === "spend" ? "This one's right, next" : "That's about right"}</button>${k === "spend" && w.i > 0 ? `<button class="ghost wide" data-a="sback">Back to ${esc(o.spends[w.i - 1].k)}</button>` : ""}<button class="ghost wide" data-a="sharpskip">I'll find it later</button><div class="tiny muted"><b>Where to find this:</b> ${SHARP_FIND[k]}</div>`
  );
}
function creditList(c) {
  const d = derive(c),
    ls = [];
  for (let e = 1; e <= Math.min(d.era, 5); e++)
    eraSteps(c, d, e).forEach(x => {
      if (!x.done && !AUTO.includes(x.id)) ls.push(x);
    });
  return ls;
}
function creditSheet() {
  W = { kind: "credit", o: { credit: [], cna: [] } };
  sheet(() => {
    const c = C(),
      ls = creditList(c);
    return (
      head("Take credit", eraN(D.era) + " confirmed") +
      `<div class="small">Your numbers are real, so your era is set. These are the usual first steps. The game doesn't know which ones you've handled, so tell it.</div><div class="tile small"><b>Tap once</b> if you've already done it.<br><b>Tap twice</b> if it doesn't apply to you.<br><b>Leave it</b> and it goes on your path.</div><div class="stack">${ls
        .map(x => {
          const dn = W.o.credit.includes(x.id),
            na = W.o.cna.includes(x.id),
            nd = NODES.find(n => n.id === x.id);
          return `<button class="rowbtn ${dn ? "sel" : ""}" style="${na ? "opacity:.55" : ""}" data-a="cred3" data-v="${x.id}"><span>${esc(x.title)}${nd ? `<div class="tiny muted">${esc(nd.why)}</div>` : ""}</span><b>${dn ? "Done" : na ? "Doesn't apply" : "To do"}</b></button>`;
        })
        .join("")}</div><button class="primary wide go" data-a="creditsave">Save what I have already done</button>`
    );
  });
}
