/* ============================================================================
   SLAM the Game: screens/ui-routines.js
   PURPOSE     Schedules: the start date of a routine, the sheet of the routines, the
               schedule card, doing a routine, opening a move, and the actions of these
               parts.
   OUTPUT      7 functions. Names: START_OPTS, startDate, openRoutine, rtDefaults,
               routineSheet, schedCard, doRoutine, openMove.
   DEPENDS ON  screens/ui-frames.js and the files before it. This file was a part of
               screens/ui-frames.js until 2026-12-13 (and of screens/ui.js until
               2026-12-11): the browser loads it right after, in the old order, so each name
               is found as before.
   RULES       The same rules as screens/ui.js.
   ========================================================================= */
/* schedules */
const START_OPTS = [
  ["0", "Today"],
  ["1", "Tomorrow"],
  ["d1", "The 1st"],
  ["d15", "The 15th"],
  ["7", "In a week"],
];
function startDate(k) {
  const t = todayISO();
  if (k[0] !== "d") return addDays(t, +k);
  const day = +k.slice(1),
    d = parseISO(t);
  if (d.getDate() > day) d.setMonth(d.getMonth() + 1, day);
  else d.setDate(day);
  return iso(d);
}
function openRoutine(pre) {
  const c = C();
  W = {
    kind: "rt",
    pad: null,
    o: Object.assign({ t: null, from: null, to: null, amt: 0, every: null, start: null, auto: null }, pre || {}),
  };
  rtDefaults();
  sheet(routineSheet);
}
function rtDefaults() {
  const c = C(),
    o = W.o,
    cash = flowOpts(c, ["cash"]),
    debts = flowOpts(c, ["debt"]).filter(x => flowRow(c, x[0]).amt > 0);
  if (!o.from && cash.length === 1) o.from = cash[0][0];
  if (o.t === "pay" && !o.to && debts.length === 1) o.to = debts[0][0];
}
function routineSheet() {
  const w = W,
    o = w.o,
    c = C(),
    pk = (k, opts) =>
      `<div class="chips">${opts.map(x => `<button class="chip ${o[k] === x[0] ? "on" : ""}" data-a="rset" data-k="${k}" data-v="${x[0]}">${esc(x[1])}</button>`).join("")}</div>`;
  const cash = flowOpts(c, ["cash"]),
    all = flowOpts(c, ["cash", "inv"]),
    debts = flowOpts(c, ["debt"]).filter(x => flowRow(c, x[0]).amt > 0);
  let b = q(
    "What repeats?",
    pk("t", [
      ["pay", "A debt payment"],
      ["xfer", "Money into savings or investing"],
    ])
  );
  if (o.t === "pay")
    b +=
      (debts.length
        ? q("Which debt?", pk("to", debts))
        : `<div class="banner small">You have no debts listed. Add one under Money first.</div>`) +
      q("Paid from", pk("from", cash));
  if (o.t === "xfer")
    b +=
      q("From", pk("from", cash)) +
      q(
        "Into",
        pk(
          "to",
          all.filter(x => x[0] !== o.from)
        ),
        all.length < 2 ? "You only have one account listed. Add a savings account under Money first." : ""
      );
  if (o.t)
    b +=
      numq("amt", "How much each time?", "flow") +
      q(
        "How often?",
        pk(
          "every",
          Object.keys(EVERY).map(k => [k, EVERY[k]])
        )
      ) +
      q("When is the next one?", pk("start", START_OPTS)) +
      q(
        "Does your bank do it on its own?",
        pk("auto", [
          ["1", "Yes, it's automatic"],
          ["0", "No, I do it by hand"],
        ]),
        "Automatic is better. Most bank apps let you set a repeating payment or transfer. Set it up once there, and the game just asks you to confirm it went through."
      );
  return (
    head("Schedule", "Something that repeats") +
    b +
    (w.err ? `<div class="err">${w.err}</div>` : "") +
    (o.t ? `<button class="primary wide go" data-a="rsave">Set this schedule</button>` : "") +
    `<div class="tiny muted">On the day, it shows up under Today with one button that updates your accounts. The game can only remind you when you open it.</div>`
  );
}
function schedCard(c) {
  const rs = c.routines || [];
  return `<div class="card"><div class="row between"><h3>Schedules</h3><span class="tiny muted">${rs.length ? rs.length + " set" : "none yet"}</span></div><div class="small muted">Payments and transfers that repeat. On the day, they land in Today on your path.</div><div class="stack" style="margin-top:8px">${rs.map(r => `<div class="row between"><span class="small"><b>${esc(routineLabel(c, r))}</b><div class="tiny muted">${EVERY[r.every]} · next ${nice(r.next)}${r.auto ? " · automatic" : ""}</div></span><button class="ghost slim" data-a="rdel" data-v="${r.id}">Remove</button></div>`).join("")}<button class="ghost slim" data-a="rnew">Add a schedule</button></div></div>`;
}
function doRoutine(id, skip) {
  const c = C(),
    r = c.routines.find(x => x.id === id),
    pr = D.realm;
  if (!r) return;
  const t = todayISO();
  let lines = [],
    got = [];
  if (!skip) {
    const m = applyFlow(c, { d: t, t: r.t, amt: r.amt, from: r.from, to: r.to });
    got = afterMoney(c, pr, false);
    const fr = flowRow(c, r.from),
      to = flowRow(c, r.to);
    lines = [moveLine(m)];
    if (fr) lines.push(fr.k + " is now " + money(fr.amt));
    if (to) lines.push(to.k + " is now " + money(to.amt));
  }
  let n = nextDue(r.next, r.every);
  while (n <= t) n = nextDue(n, r.every);
  r.next = n;
  save();
  render();
  if (!skip)
    celebrate(
      "Logged",
      lines.concat(["Next one: " + nice(r.next)]).concat(got),
      r.t === "pay" ? "You owe " + money(r.amt) + " less." : "Right on schedule."
    );
}
function openMove(t) {
  const c = C(),
    two = flowOpts(c, ["cash", "inv"]).length > 1;
  openFlow({ paid: "pay", extra: "in", saved: two ? "xfer" : "in", cost: "out" }[t] || null);
}
Object.assign(ACT, {
  hz: t => {
    PH = t.dataset.v;
    PMORE = null;
    render();
  },
  pmore: t => {
    PMORE = t.dataset.v;
    render();
  },
  rnew: () => openRoutine(),
  rset: t => {
    const k = t.dataset.k,
      v = t.dataset.v;
    W.o[k] = k === "auto" ? v === "1" : v;
    W.err = null;
    if (k === "t") {
      W.o.to = null;
      rtDefaults();
    }
    drawSheet();
  },
  rsave: () => {
    const o = W.o,
      c = C();
    if (!o.t || !o.from || !o.to || !o.every || !o.start || o.auto === null) {
      W.err = "Tap an answer in each row first.";
      drawSheet();
      return;
    }
    if (!(o.amt > 0)) {
      W.err = "Tap or type how much.";
      drawSheet();
      return;
    }
    const r = {
      id: "r" + Date.now() + Math.floor(Math.random() * 1000),
      t: o.t,
      from: o.from,
      to: o.to,
      amt: o.amt,
      every: o.every,
      next: startDate(o.start),
      auto: o.auto,
    };
    c.routines.push(r);
    save();
    closeSheet();
    render();
    celebrate(
      "Schedule set",
      [routineLabel(c, r), EVERY[r.every], "Next one: " + nice(r.next)],
      "It lands in Today on your path when it's due."
    );
  },
  rdo: t => doRoutine(t.dataset.v, false),
  rskip: t => doRoutine(t.dataset.v, true),
  rdel: t => {
    const c = C();
    c.routines = c.routines.filter(x => x.id !== t.dataset.v);
    save();
    render();
  },
  fire: t => {
    G.fire = t.dataset.v === "1";
    save();
    render();
  },
  flow: t => {
    MQ = [];
    MSUM = [];
    openFlow(t.dataset.v || null);
  },
  move: t => {
    const v = t.dataset.v;
    closeSheet();
    MQ = [];
    MSUM = [];
    openMove(v && MOVE_T[v] ? v : null);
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
    if (MQ.length || MSUM.length) {
      MSUM.push(m);
      MSUM.got = (MSUM.got || []).concat(got);
      if (MQ.length) openMove(MQ.shift());
      else moveSummary();
      return;
    }
    const fr = flowRow(c, o.from),
      to = flowRow(c, o.to),
      lines = [moveLine(m)];
    if (fr) lines.push(fr.k + " is now " + money(fr.amt));
    if (to) lines.push(to.k + " is now " + money(to.amt));
    const done = () =>
      celebrate(
        "Logged",
        lines.concat(got),
        o.t === "pay"
          ? "You owe " + money(m.amt) + " less, and your cash is " + money(m.amt) + " lower."
          : o.t === "xfer"
            ? "Money moved. Your total stayed the same."
            : o.t === "in"
              ? "Money in."
              : "Money out."
      );
    /* sins.js: one tap "what was this?" on a buy over the line or when a pattern trips */
    if (typeof snAfterLog === "function" && snAfterLog(c, m, done)) return;
    done();
  },
});
