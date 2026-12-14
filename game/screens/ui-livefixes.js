/* ============================================================================
   SLAM the Game: screens/ui-livefixes.js
   PURPOSE     Version 7: the fixes from the first live test.
   OUTPUT      9 functions. Names: OPT_DESC, missing, qs, qm, shiftPanel, FLOW_T, flowOpts,
               openFlow, flowDefaults, flowSheet, flowSheetBase, unna, tagLink.
   DEPENDS ON  screens/ui.js and the files before it. This file was a part of screens/ui.js
               until 2026-12-11: the browser loads it right after, in the old order, so each
               name is found as before.
   RULES       The same rules as screens/ui.js.
   ========================================================================= */
/* ---------- v7: fixes from the first live test ---------- */
const OPT_DESC = {
  Student: "School is your main thing right now.",
  "First job": "Your first real job, a year or two in.",
  "A few jobs or gigs": "You work, but it's a mix of jobs, shifts or gigs. Past a first job, not settled yet.",
  Established: "A few years into steady work.",
  "Between jobs": "Not working right now, or looking.",
  "Self-employed": "You run your own thing and pay yourself.",
  Retired: "Done working, at any age.",
  "I rent": "You pay rent, even if it's to family.",
  "I own": "You own it, with or without a mortgage.",
  "No cost": "Someone else covers your housing, like family or a partner.",
  "Single by choice": "Not looking, and happy that way.",
  "Single, seeking": "Open to meeting someone.",
  Dating: "Seeing someone. Money is still separate.",
  Partnered: "Committed, not married.",
  Married: "Legally married.",
  None: "No one counts on your money but you.",
  Planning: "Kids are on the way or in the plan.",
  Kids: "You're raising kids now.",
  "Supporting a parent": "You help pay for a parent or another relative.",
  Pets: "Animals that count on you. They cost real money.",
  Daily: "You get paid the same day you work.",
  "It varies": "No set schedule.",
};
const missing = (w, k) => w.err && (!w.o[k] || (Array.isArray(w.o[k]) && !w.o[k].length));
/* a setup question: tap selects right away, the meaning shows under it, and a skipped one lights up */
function qs(w, k, label, opts, help) {
  const cur = w.o[k] || "";
  return `<div class="field ${missing(w, k) ? "miss" : ""}"><div class="small">${label}${missing(w, k) ? ` <b style="color:var(--bad)">· still needs an answer</b>` : ""}</div>${chipsRow(k, opts, cur)}${OPT_DESC[cur] ? `<div class="tile small"><b>${cur}:</b> ${OPT_DESC[cur]}</div>` : help ? `<div class="tiny muted">${help}</div>` : ""}</div>`;
}
function qm(w, k, label, opts) {
  return `<div class="field ${missing(w, k) ? "miss" : ""}"><div class="small">${label}${missing(w, k) ? ` <b style="color:var(--bad)">· still needs an answer</b>` : ""}</div>${multiRow(k, opts, w.o[k])}</div>`;
}
SETUP[1].b = w =>
  qs(
    w,
    "work",
    "What's your work right now?",
    ["Student", "First job", "A few jobs or gigs", "Established", "Between jobs", "Self-employed", "Retired"],
    "Tap the closest one. You'll see what it means."
  ) +
  qm(w, "incKinds", "Where does your money come from? Tap all that fit", INC_KINDS) +
  qs(w, "payFreq", "How often does money come in?", [
    "Daily",
    "Weekly",
    "Every 2 weeks",
    "Twice a month",
    "Monthly",
    "It varies",
  ]) +
  qs(w, "steady", "Is it about the same each time?", ["Steady", "Changes month to month"]);
SETUP[2].b = w =>
  qs(w, "homeQ", "Where do you live?", Object.keys(HOMEMAP), "Rent, own, or no cost to you.") +
  qm(w, "live", "Who lives there with you? Tap all that fit", [
    "On my own",
    "Roommates",
    "A partner",
    "Kids",
    "Parents or family",
  ]);
SETUP[3].b = w =>
  qs(w, "rel", "Relationship", ["Single by choice", "Single, seeking", "Dating", "Partnered", "Married"]) +
  qs(w, "deps", "Does anyone rely on you for money?", ["None", "Planning", "Kids", "Supporting a parent", "Pets"]) +
  qs(
    w,
    "share",
    "Do you combine money with anyone?",
    ["No one", "A partner", "More than one partner", "Family"],
    "Splitting rent or bills with a roommate doesn't count. This is about shared accounts or shared goals."
  );
SETUP[6].b = w =>
  qs(w, "can1k", "A $1,000 surprise bill lands today. Could you pay it without borrowing?", ["Yes", "No"]) +
  qs(w, "cover", "If money stopped coming in, how long could you cover your bills?", Object.keys(COVER)) +
  qs(w, "invest", "Do you put money into investments?", ["No", "Sometimes", "Every month"]);
ACCT_HELP["Cash at home"] = "Bills and coins you keep on hand.";
/* paid by the shift: the game does the multiplying */
function shiftPanel() {
  const w = W,
    sh = w.shift,
    o = w.o;
  if (!sh)
    return `<button class="ghost wide" data-a="shopen">Paid by the shift or the gig? Let the game do the math</button>`;
  const ok = sh.n && sh.per,
    tot = ok ? sh.n * sh.per : 0;
  return `<div class="numopen stack"><div class="row between"><b>Shift math</b><button class="ghost slim" data-a="shclose">Close this</button></div>${o.incs.length > 1 ? q("Which one?", `<div class="chips">${o.incs.map((x, i) => `<button class="chip ${sh.row === i ? "on" : ""}" data-a="shset" data-k="row" data-v="${i}">${esc(x.k)}</button>`).join("")}</div>`) : ""}
 ${q("How many shifts or gigs in a typical month?", `<div class="chips">${[1, 2, 4, 6, 8, 10, 12, 15, 20, 25].map(n => `<button class="chip ${sh.n === n ? "on" : ""}" data-a="shset" data-k="n" data-v="${n}">${n}</button>`).join("")}</div>`)}
 ${q("About how much do you take home for each one?", `<div class="chips">${[25, 50, 75, 100, 125, 150, 175, 200, 250, 300].map(n => `<button class="chip ${sh.per === n ? "on" : ""}" data-a="shset" data-k="per" data-v="${n}">$${n}</button>`).join("")}</div>`)}
 ${ok ? `<button class="primary wide go" data-a="shuse">${sh.n} x ${money(sh.per)} = ${money(tot)} a month. Use it</button>` : `<div class="tiny muted">Tap one in each row and the game multiplies.</div>`}</div>`;
}
/* cash flow: log money in, money spent, a debt payment, or a move between accounts */
const FLOW_T = { in: "Money came in", out: "I spent money", pay: "I paid a debt", xfer: "I moved money" };
RANGES.flow = [
  [10, "$10"],
  [20, "$20"],
  [50, "$50"],
  [100, "$100"],
  [200, "$200"],
  [500, "$500"],
  [1000, "$1,000"],
];
function flowOpts(c, kinds) {
  const o = [];
  kinds.forEach(kd =>
    rowsOf(c, kd).forEach((x, i) => {
      if (kd !== "debt" || x.amt > 0 || kinds.length === 1) o.push([kd + ":" + i, x.k]);
    })
  );
  return o;
}
function openFlow(t) {
  const c = C(),
    o = { t: t || null, amt: 0, from: null, to: null, cat: null, src: null };
  W = { kind: "flow", pad: null, o };
  flowDefaults();
  sheet(flowSheet);
}
function flowDefaults() {
  const c = C(),
    o = W.o,
    one = a => (a.length === 1 ? a[0][0] : null),
    cash = flowOpts(c, ["cash"]);
  if (o.t === "in") {
    o.to = o.to || one(cash);
  }
  if (o.t === "pay") {
    o.from = o.from || one(cash);
    o.to = o.to || one(flowOpts(c, ["debt"]).filter(x => flowRow(c, x[0]).amt > 0));
  }
}
/* THE SHEET "LOG MONEY".
   flowSheet() makes the full sheet. flowSheetBase() is the part from this file. */
function flowSheet() {
  let h = flowSheetBase();
  /* ux.js: a plain title, the mark on a question with no answer, "I got paid" */
  if (typeof flowSheetLog === "function") h = flowSheetLog(h);
  return h;
}
function flowSheetBase() {
  const w = W,
    o = w.o,
    c = C(),
    /* The first chip of the first row with no answer pulses. "Log it" pulses when each row has an answer. */
    pk = (k, opts) => {
      const hot = !o[k] && !pkHot;
      if (hot) pkHot = true;
      return `<div class="chips">${opts.map((x, i) => `<button class="chip ${o[k] === x[0] ? "on" : hot && i === 0 ? "likely" : ""}" data-a="fset" data-k="${esc(k)}" data-v="${esc(x[0])}">${esc(x[1])}</button>`).join("")}</div>`;
    };
  let pkHot = false;
  if (!o.t)
    return (
      head("Cash flow", "What happened?") +
      `<div class="stack">${Object.keys(FLOW_T)
        .map(
          k =>
            `<button class="rowbtn" data-a="ftype" data-v="${k}"><span>${FLOW_T[k]}</span><span class="caret"><i class=chev aria-hidden=true></i></span></button>`
        )
        .join(
          ""
        )}</div><div class="tiny muted">Every one you log updates the accounts it touches, everywhere in the game.</div>`
    );
  const cash = flowOpts(c, ["cash"]),
    all = flowOpts(c, ["cash", "inv"]),
    debts = flowOpts(c, ["debt"]).filter(x => flowRow(c, x[0]).amt > 0),
    cards = flowOpts(c, ["debt"]).filter(x => /card/i.test(x[1]));
  let b = "";
  if (o.t === "in")
    b =
      q("Where did it come from?", pk("src", c.incs.map(x => [x.k, x.k]).concat([["Other", "Something else"]]))) +
      q("Where did it land?", pk("to", all));
  else if (o.t === "out")
    b =
      q(
        "What was it for?",
        pk(
          "cat",
          SPEND_K.map(k => [k, k])
        )
      ) +
      q(
        "How did you pay?",
        pk("from", cash.concat(cards)),
        cards.length ? "Paying with a card adds to what you owe on it." : ""
      );
  else if (o.t === "pay")
    b =
      (debts.length
        ? q("Which debt?", pk("to", debts))
        : `<div class="banner small">You have no debts listed. Add one under Money first.</div>`) +
      q("Paid from", pk("from", cash));
  else
    b =
      q("From", pk("from", all)) +
      q(
        "To",
        pk(
          "to",
          all.filter(x => x[0] !== o.from)
        )
      );
  return (
    head("Cash flow", FLOW_T[o.t]) +
    b +
    numq("amt", "How much?", "flow") +
    (w.err ? `<div class="err">${w.err}</div>` : "") +
    `<button class="primary wide${pkHot ? "" : " go"}" data-a="fsave">Log it</button><button class="ghost wide" data-a="ftype" data-v="">Back one</button>`
  );
}
function unna() {
  const c = C(),
    ids = Object.keys(c.na || {}).filter(id => c.na[id]);
  return ids.length
    ? `<details><summary>Doesn't apply to me (${ids.length})</summary><div class="inner stack">${ids.map(id => `<button class="rowbtn" data-a="unna" data-v="${id}"><span>${esc(id.includes(":") ? skillOf(id)[0] : nodeTitle(id))}</span><span class="tiny muted">Tap to bring back</span></button>`).join("")}</div></details>`
    : "";
}
const tagLink = tag =>
  esc(tag).replace(/toward (.+)$/, (m, n) => {
    const i = ERAS.findIndex(e => e["n"] === n);
    return i < 0
      ? m
      : `toward <button class="linkish" data-a="info" data-k="era:${i}">${eraT(i)} (what's that?)</button>`;
  });
Object.assign(ACT, {
  set: t => {
    if (!W) return;
    const k = t.dataset.k,
      v = t.dataset.v;
    if (W.kind === "sharp" && W.q === "match" && v === "I'm not sure") {
      ACT.sharpskip();
      return;
    }
    W.o[k] = v;
    W.err = false;
    if (W.kind === "sharp" && (W.q === "match" || W.q === "tax")) {
      ACT.sharpdone();
      return;
    }
    drawSheet();
  },
  sback: () => {
    const w = W;
    if (w.i > 0) {
      w.i--;
      w.pad = null;
      drawSheet();
    }
  },
  dback: () => {
    const w = W;
    if (w.i > 0) {
      w.i--;
      drawSheet();
    }
  },
  shopen: () => {
    W.shift = { row: 0, n: null, per: null };
    drawSheet();
  },
  shclose: () => {
    W.shift = null;
    drawSheet();
  },
  shset: t => {
    W.shift[t.dataset.k] = +t.dataset.v;
    drawSheet();
  },
  shuse: () => {
    if (!W || !W.shift) return; /* KNOWN-WEAK A12 */
    const w = W,
      sh = w.shift,
      k = "n:" + sh.row;
    padSet(k, sh.n * sh.per);
    w.t = w.t || {};
    w.t[k] = true;
    w.shift = null;
    drawSheet();
  },
  already: t => {
    const c = C(),
      id = t.dataset.v,
      pr = D.realm;
    if (id.includes(":")) {
      c.skills[id] = todayISO();
      c.saved = c.saved.filter(x => x !== id);
    } else {
      c.nodes[id] = nodeMax(id);
      c.plate = c.plate.filter(x => x !== id);
    }
    settle(c, pr);
    save();
    closeSheet();
    render();
  },
  na: t => {
    const c = C(),
      id = t.dataset.v;
    c.na[id] = true;
    c.plate = c.plate.filter(x => x !== id);
    c.saved = c.saved.filter(x => x !== id);
    settle(c, D.realm);
    save();
    closeSheet();
    render();
  },
  unna: t => {
    const c = C();
    delete c.na[t.dataset.v];
    save();
    render();
  },
  cred3: t => {
    const o = W.o,
      id = t.dataset.v;
    if (o.credit.includes(id)) {
      o.credit = o.credit.filter(x => x !== id);
      o.cna.push(id);
    } else if (o.cna.includes(id)) o.cna = o.cna.filter(x => x !== id);
    else o.credit.push(id);
    drawSheet();
  },
  creditsave: () => {
    const c = C();
    W.o.credit.forEach(id => {
      if (id[0] === "m") c.muscles[id.slice(1)] = todayISO();
      else c.nodes[id] = nodeMax(id);
    });
    (W.o.cna || []).forEach(id => {
      c.na[id] = true;
    });
    const got = settle(c, null);
    save();
    render();
    celebrate(
      "Your numbers are real",
      ["Era confirmed: " + eraName(D)].concat(got.slice(0, 3)),
      "From here, eras move up on real numbers in your monthly session."
    );
  },
  flow: t => openFlow(t.dataset.v || null),
  ftype: t => {
    W.o.t = t.dataset.v || null;
    W.err = null;
    W.pad = null;
    flowDefaults();
    drawSheet();
  },
  fset: t => {
    W.o[t.dataset.k] = t.dataset.v;
    W.err = null;
    drawSheet();
  },
  fsave: () => {
    const w = W,
      o = w.o,
      c = C(),
      pr = D.realm,
      need = o.t === "in" ? ["to"] : o.t === "out" ? ["cat", "from"] : ["from", "to"];
    if (need.some(k => !o[k])) {
      w.err = "Tap an answer in each row first.";
      drawSheet();
      return;
    }
    if (!(o.amt > 0)) {
      w.err = "Tap or type how much.";
      drawSheet();
      return;
    }
    const m = applyFlow(c, { d: todayISO(), t: o.t, amt: o.amt, from: o.from, to: o.to, cat: o.cat, src: o.src }),
      got = afterMoney(c, pr, false);
    render();
    const fr = flowRow(c, o.from),
      to = flowRow(c, o.to),
      lines = [moveLine(m)];
    if (fr) lines.push(fr.k + " is now " + money(fr.amt));
    if (to) lines.push(to.k + " is now " + money(to.amt));
    celebrate(
      "Logged",
      lines.concat(got),
      m.delta ? "Own minus owe moved " + signed(m.delta) + "." : "Money moved, and your total stayed the same."
    );
  },
});
