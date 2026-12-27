/* ============================================================================
   SLAM the Game: screens/ui-parts.js
   PURPOSE     The small builders that every screen uses (rows, pills, bars, the math box),
               and the state changes: the functions that change the profile and save.
   OUTPUT      20 functions. Names: chipsRow, multiRow, q, qBase, bar, pips, rank, mo,
               RG_IN, RANGES, PFX, isGhost, padGet, padSet, and 11 more.
   DEPENDS ON  screens/ui.js and the files before it. This file was a part of screens/ui.js
               until 2026-12-11: the browser loads it right after, in the old order, so each
               name is found as before.
   RULES       The same rules as screens/ui.js.
   ========================================================================= */
/* ---------- small builders ---------- */
function chipsRow(k, opts, val, a) {
  a = a || "set";
  return `<div class="chips">${opts.map(o => `<button class="chip ${String(val) === String(o) ? "on" : ""}" data-a="${a}" data-k="${k}" data-v="${esc(o)}">${esc(o)}</button>`).join("")}</div>`;
}
function multiRow(k, opts, arr) {
  return `<div class="chips">${opts.map(o => `<button class="chip ${arr.includes(o) ? "on" : ""}" data-a="tog" data-k="${k}" data-v="${esc(o)}">${esc(o)}</button>`).join("")}</div>`;
}
/* ONE QUESTION IN A SHEET: a label, the answer buttons (inner), and a help line.
   q() is the full function. It calls each part by name. qBase() is the part from this file. */
function q(label, inner, help) {
  /* fork.js: the daily question "How well did you do with money today" becomes the fork check. */
  const fk = typeof qFork === "function" ? qFork(label) : null;
  if (fk !== null) return fk;
  /* tidy.js: records the question. In a sheet with two or more questions, it returns a folded question. */
  const td = typeof qTidy === "function" ? qTidy(label, inner, help) : null;
  return td !== null ? td : qBase(label, inner, help);
}
function qBase(label, inner, help) {
  return `<div class="field"><div class="small">${label}</div>${inner}${help ? `<div class="tiny muted">${help}</div>` : ""}</div>`;
}
function bar(p, cls) {
  return `<div class="bar ${cls || ""}"><i style="width:${Math.max(0, Math.min(100, p))}%"></i></div>`;
}
function pips(n, on) {
  return `<div class="pips">${Array.from({ length: n }, (_, i) => `<i class="${i < on ? "on" : ""}"></i>`).join("")}</div>`;
}
const rank = id => nodeRankRaw(C(), D, id);
const mo = x => (Math.round(x * 10) / 10).toFixed(1);

/* number entry: tap a range, or tap out the exact number. No sliders. */
const RG_IN = [
  [0, "Nothing right now"],
  [50, "Under $100"],
  [175, "$100 to $250"],
  [375, "$250 to $500"],
  [750, "$500 to $1,000"],
  [1250, "$1,000 to $1,500"],
  [2000, "$1,500 to $2,500"],
  [3000, "$2,500 to $3,500"],
  [4250, "$3,500 to $5,000"],
  [6000, "$5,000 to $7,000"],
  [8500, "$7,000 to $10,000"],
  [12000, "Over $10,000"],
];
const RANGES = {
  take: RG_IN,
  low: RG_IN,
  spend: RG_IN.slice(4),
  cash: [
    [0, "Almost nothing"],
    [500, "A few hundred"],
    [1500, "$1,000 to $2,000"],
    [3500, "$2,000 to $5,000"],
    [7500, "$5,000 to $10,000"],
    [17500, "$10,000 to $25,000"],
    [40000, "Over $25,000"],
  ],
  inv: [
    [0, "Nothing yet"],
    [2500, "Under $5,000"],
    [12500, "$5,000 to $20,000"],
    [35000, "$20,000 to $50,000"],
    [100000, "$50,000 to $150,000"],
    [300000, "$150,000 to $500,000"],
    [750000, "$500,000 to $1 million"],
    [1500000, "Over $1 million"],
  ],
  debt: [
    [500, "Under $1,000"],
    [3000, "$1,000 to $5,000"],
    [10000, "$5,000 to $15,000"],
    [27500, "$15,000 to $40,000"],
    [70000, "$40,000 to $100,000"],
    [150000, "Over $100,000"],
  ],
};
const PFX = { n: "incs", c: "cashes", v: "invs", d: "debts", s: "spends" };
RANGES.cat = [
  [0, "Nothing"],
  [100, "Under $200"],
  [300, "$200 to $400"],
  [550, "$400 to $700"],
  [850, "$700 to $1,000"],
  [1250, "$1,000 to $1,500"],
  [2000, "$1,500 to $2,500"],
  [3000, "Over $2,500"],
];
function isGhost(k) {
  if (k === "low") return !!W && !C().sharp.low && !(W.t && W.t.low);
  return !!W && k[1] === ":" && !!PFX[k[0]] && !W.o[PFX[k[0]]][+k.slice(2)].s && !(W.t && W.t[k]);
}
function padGet(k) {
  return k[0] === "b" && k[1] === ":"
    ? W.o.alloc[k.slice(2)] || 0
    : k[1] === ":"
      ? W.o[PFX[k[0]]][+k.slice(2)].amt
      : W.o[k];
}
function padSet(k, v) {
  if (k[0] === "b" && k[1] === ":") {
    const b = k.slice(2),
      m = payMath(W.o);
    W.o.alloc[b] = Math.min(v, m.rem + (W.o.alloc[b] || 0));
  } else if (k[1] === ":") W.o[PFX[k[0]]][+k.slice(2)].amt = v;
  else W.o[k] = v;
}
/* How sure a row is: cf 2 for a range chip (Close), cf 3 for a typed number (Exact). knSt() reads it. */
function padSure(k, cf) {
  if (!W || !W.o || k[1] !== ":" || !PFX[k[0]]) return;
  const r = (W.o[PFX[k[0]]] || [])[+k.slice(2)];
  if (r) r.cf = cf;
}
/* note: the line under the keys when the number is not dollars. */
function keypad(k, note) {
  return `<div class="pad">${["1", "2", "3", "4", "5", "6", "7", "8", "9", "clr", "0", "del"].map(x => `<button class="key" data-a="key" data-k="${k}" data-v="${x}">${x === "del" ? "Delete" : x === "clr" ? "Clear" : x}</button>`).join("")}</div><div class="tiny muted" style="text-align:center;margin-top:4px">${note || "Whole dollars. Skip the cents."}</div>`;
}
function numq(k, label, rk, opt) {
  opt = opt || {};
  const v = padGet(k) || 0,
    open = W.pad === k,
    rs = RANGES[rk] || [];
  const gh = isGhost(k);
  if (opt.compact && !open)
    return `<div class="row between numrow"><span class="small">${label}${gh ? `<div class="tiny muted">Guess</div>` : ""}</span><span class="row"><b class="${gh ? "guess" : ""}">${money(v)}</b><button class="ghost slim" data-a="padopen" data-k="${k}">Change</button></span></div>`;
  return `<div class="field ${opt.compact ? "numopen" : ""}"><div class="small">${label}</div><div class="val ${gh ? "guess" : ""}">${money(v)}${gh ? ` <span class="tiny muted">guess</span>` : ""}</div><div class="chips">${rs.map(r => `<button class="chip ${v === r[0] ? "on" : ""}" data-a="rng" data-k="${k}" data-v="${r[0]}">${r[1]}</button>`).join("")}<button class="chip know ${open ? "on" : ""}" data-a="padopen" data-k="${k}">I know it</button></div>${open ? keypad(k) + (opt.compact ? `<button class="ghost slim" data-a="padclose">Done with this one</button>` : "") : ""}${opt.help ? `<div class="tiny muted">${opt.help}</div>` : ""}</div>`;
}
function rowsBlock(pf, rows, rk) {
  return rows.length === 1
    ? numq(pf + ":0", esc(rows[0].k), rk)
    : rows.map((x, i) => numq(pf + ":" + i, esc(x.k), rk, { compact: true })).join("");
}

/* ---------- state changes ---------- */
function addBadge(c, id, label) {
  if (c.badges.some(b => b.id === id)) return null;
  c.badges.push({ id, label, d: todayISO() });
  return label;
}
function settle(c, prevRealm) {
  const d = derive(c),
    got = [];
  timeBadges(c, d, got);
  if (d.era < c.peakEra) c.dark = true;
  if (c.dark && d.era >= c.peakEra) {
    c.dark = false;
    const b = addBadge(c, "heroic" + d.era, "Heroic comeback");
    if (b) got.push(b);
  }
  if (d.era > c.peakEra) c.peakEra = d.era;
  if (prevRealm === "Underground" && d.realm === "Surface") {
    const b = addBadge(c, "surfaced", "Surfaced: you own more than you owe");
    if (b) got.push(b);
  }
  const t = [
    [d.nodesDone >= 1, "firstnode", "First step done"],
    [d.mus >= 5, "muscle5", "Five muscles trained"],
    [c.streak >= 3, "streak3", "Three days in a row"],
    [c.streak >= 7, "streak7", "Seven days in a row"],
    [c.paydays.length >= 1, "pay1", "First payday round"],
    [c.paydays.length >= 3, "pay3", "Three payday rounds"],
    [d.skillsDone >= 10, "skills10", "Ten skills learned"],
    [c.moves.length >= 1, "move1", "First money move logged"],
    [c.debts.some(x => x.amt === 0 && x.was > 0), "debt0", "A debt paid off"],
  ];
  if (c.placed) for (let e = 1; e <= d.era; e++) t.push([true, "era" + e, "Reached " + eraN(e)]);
  t.forEach(x => {
    if (x[0]) {
      const b = addBadge(c, x[1], x[2]);
      if (b) got.push(b);
    }
  });
  return got;
}
function replaceSnap(c, ver) {
  const d = derive(c),
    s = snapshot(c, d, todayISO(), ver),
    l = c.hist[c.hist.length - 1];
  if (l && l.d === s.d) c.hist[c.hist.length - 1] = s;
  else c.hist.push(s);
}
/* every change to the ledger goes through here, so the era, badges and history stay in step */
function afterMoney(c, prevRealm, verified) {
  /* alloc.js: the guessed lines fill the gap to the first guess, then the totals are summed */
  if (typeof allocFillAll === "function") allocFillAll(c);
  else syncAll(c);
  const raw = derive(Object.assign({}, c, { confEra: null })).rawEra;
  if (!c.placed) {
    c.confEra = raw;
    c.peakEra = raw;
    c.dark = false;
  } else if (verified || raw < c.confEra) c.confEra = raw;
  replaceSnap(c, !!verified);
  const got = settle(c, prevRealm);
  save();
  return got;
}
function markDay(c) {
  const t = todayISO();
  if (c.lastDaily === t) return;
  c.streak = c.lastDaily === addDays(t, -1) ? c.streak + 1 : 1;
  c.lastDaily = t;
}
/* THE NEXT STEP: the one thing that the game tells the player to do now.
   nextStep(c, d) is the full function. It calls each part by name.
   nextStepBase(c, d) is the part from this file. */
function nextStep(c, d) {
  let r = typeof nextStepFork === "function" ? nextStepFork(c) : null; /* fork.js: at the fork limit, only one thing */
  if (r === null && typeof nextStepPayday === "function") r = nextStepPayday(c); /* ux.js: on payday, payday is first */
  if (r === null) r = nextStepBase(c, d);
  if (typeof nextStepStar === "function") r = nextStepStar(c, d, r); /* eras.js: a key moment that the player reached */
  return r;
}
function nextStepBase(c, d) {
  const t = todayISO(),
    bm = bestMove(c, d, t);
  if (c.gentle && !c.gwin && !G.demo)
    return {
      t: "One small win first",
      s: "Before any numbers. It takes about a minute, and you pick it.",
      a: "gwin",
      l: "Pick my first win",
    };
  if (d.era >= 7 && !c.cross7)
    return {
      t: "You've reached a crossroads",
      s: "You already have enough saved to retire on time. What now?",
      a: "cross",
      v: 7,
      l: "Choose my path",
    };
  if (d.era >= 6 && !c.cross6)
    return {
      t: "You've reached a crossroads",
      s: "Even the bare minimum gets you there now. Keep pushing, or change something?",
      a: "cross",
      v: 6,
      l: "Choose my path",
    };
  if (d.pending)
    return {
      t: "You may have reached " + eraN(d.rawEra),
      s: "Confirm it with your real balances in a monthly session.",
      a: "month",
      l: "Start my monthly session",
    };
  if (!G.demo && !c.placed && typeof l1Where === "function" && !(c.bon && c.bon[1]) && sharpNext(c, t))
    return {
      t: "Play the 2-minute picture",
      s: "Three quick tap games fill in your numbers. No typing. A guess is fine.",
      a: "l1",
      l: c.l1 && c.l1.intro ? "Keep playing" : "Play",
    };
  const sq = sharpNext(c, t);
  if (sq) {
    const sl = sharpList(c),
      dn = sl.filter(k => isSharp(c, k)).length;
    return {
      t: "Make your numbers real",
      s: "Next: " + SHARP_Q[sq].toLowerCase() + ". A few taps. " + dn + " of " + sl.length + " done.",
      a: "sharp",
      v: sq,
      l: dn ? "Keep going" : "Start",
    };
  }
  const due = routineDue(c, t)[0];
  if (due)
    return {
      t: "Due today: " + routineLabel(c, due),
      s: due.auto
        ? "Check that it went through, then confirm it here."
        : "Do it, then tap the button and your accounts update.",
      a: "rdo",
      v: due.id,
      l: due.auto ? "Yes, it happened" : "Did it",
    };
  if (c.payKnown && t >= c.payNext)
    return {
      t: "It's payday",
      s: "Tell the game what you got paid and where it goes. About 2 minutes.",
      a: "payday",
      l: "Play payday round",
    };
  const last = c.hist[c.hist.length - 1];
  if (c.placed && last && daysBetween(last.d, t) >= 30)
    return {
      t: "Time for your monthly session",
      s: "Update your numbers and see how far you moved.",
      a: "month",
      l: "Start my monthly session",
    };
  if (c.lastDaily !== t)
    return {
      t: "Today's one-minute check",
      s: "Guess your balance, say how money felt, and log anything that moved.",
      a: "daily",
      l: "Do today's check",
    };
  return { t: bm.title, s: bm.why, a: "best", l: "Do this step", best: true, id: bm.id };
}
