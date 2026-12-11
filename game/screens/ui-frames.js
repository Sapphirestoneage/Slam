/* ============================================================================
   SLAM the Game: screens/ui-frames.js
   PURPOSE     Version 8: time frames, schedules, one cash flow system, and themed step
               names.
   OUTPUT      9 functions. Names: STEP_T, BTN_T, stepThemed, stepHTML, BT, PH, flowSign,
               monthFlow, pathCard, START_OPTS, startDate, openRoutine, rtDefaults,
               routineSheet, and 3 more.
   DEPENDS ON  screens/ui.js and the files before it. This file was a part of screens/ui.js
               until 2026-12-11: the browser loads it right after, in the old order, so each
               name is found as before.
   RULES       The same rules as screens/ui.js.
   ========================================================================= */
/* ---------- v8: time frames, schedules, one cash flow system, themed step names ---------- */
const STEP_T = {
  fae: {
    cd_list: "Name every bargain you're bound by",
    cd_auto: "Enchant the tithes to pay themselves",
    cd_method: "Choose which bargain to break first",
    cd_stop: "Cage your cards",
    cd_apr: "Renegotiate the bargain",
    cd_first: "Break your first bargain",
    cd_gone: "Every cruel bargain broken",
    cd_full: "Leave no debt past moonrise",
    cd_740: "Earn the courts' trust",
    sf_buffer: "Keep a little glamour in reserve",
    sf_little: "Hide away your first thousand",
    sf_hysa: "Plant your gold where it grows",
    sf_deduct: "Know the price of every ward",
    sf_bige: "Raise the Stone Keep",
    sf_renters: "Ward your home",
    sf_disab: "Ward your own two hands",
    sf_term: "A promise for those you'd leave behind",
    sf_benef: "Name your heirs",
  },
  coven: {
    cd_list: "Name everyone you owe blood to",
    cd_auto: "Let the dues pay themselves at dusk",
    cd_method: "Choose which debt to drain first",
    cd_stop: "Seal the cards in the crypt",
    cd_apr: "Ask the lender to loosen its bite",
    cd_first: "Drive a stake through your first debt",
    cd_gone: "Every bloodsucking debt gone",
    cd_full: "Leave nothing unpaid by dawn",
    cd_740: "A name the old houses trust",
    sf_buffer: "Keep a few drops in reserve",
    sf_little: "Bury your first thousand",
    sf_hysa: "A vault that feeds itself",
    sf_deduct: "Know what each misfortune costs",
    sf_bige: "Raise the Manor Walls",
    sf_renters: "Guard the manor",
    sf_disab: "Guard your strength",
    sf_term: "Provide for your mortals",
    sf_benef: "Name who inherits the estate",
  },
  tabletop: {
    cd_list: "Map every monster and its damage",
    cd_auto: "Hire a henchman to pay the minimums",
    cd_method: "Pick your battle order",
    cd_stop: "Sheathe the cards",
    cd_apr: "Roll persuasion on the lender",
    cd_first: "Slay your first debt",
    cd_gone: "Clear the dungeon of 8%+ debt",
    cd_full: "Pay the tavern tab in full",
    cd_740: "Reputation: Honored (740+)",
    sf_buffer: "Keep a healing potion in checking",
    sf_little: "Stash 1,000 gold",
    sf_hysa: "Open a vault that pays interest",
    sf_deduct: "Know every trap's damage",
    sf_bige: "Fill the Keep's treasury",
    sf_renters: "Insure your base",
    sf_disab: "Armor for your income",
    sf_term: "A resurrection fund for the party",
    sf_benef: "Name who gets your loot",
  },
  north: {
    cd_list: "Count every debt and its bite",
    cd_auto: "Set the dues to pay themselves",
    cd_method: "Choose which debt falls first",
    cd_stop: "Sheathe the cards for winter",
    cd_apr: "Bargain with the moneylender",
    cd_first: "Burn your first debt",
    cd_gone: "Every hungry debt burned",
    cd_full: "Settle up at every moon",
    cd_740: "A name known in every hall",
    sf_buffer: "Keep dry wood by the door",
    sf_little: "Lay in your first thousand",
    sf_hysa: "A storehouse that fills itself",
    sf_deduct: "Know what each storm costs",
    sf_bige: "Fill the Stone Hall for winter",
    sf_renters: "Shield the longhouse",
    sf_disab: "Shield your working hands",
    sf_term: "Provide for your kin",
    sf_benef: "Name who holds the hall after you",
  },
};
const BTN_T = {
  fae: { doit: "Accept", notyet: "Another season" },
  coven: { doit: "Tonight", notyet: "Another night" },
  tabletop: { doit: "Accept quest", notyet: "Later" },
  north: { doit: "Take it up", notyet: "Not yet" },
};
const stepThemed = id => {
  if (id && id.includes(":")) {
    const p = id.split(":"),
      T =
        typeof SKILL_T !== "undefined" &&
        (typeof tbPick === "function" ? tbPick(SKILL_T) : SKILL_T[VC()]); /* life.js: a blend */
    return T && T[p[0]] ? T[p[0]][+p[1]] || null : null;
  }
  return ((typeof tbPick === "function" ? tbPick(STEP_T) : STEP_T[VC()]) || {})[id] || null; /* life.js: a blend */
};
const stepHTML = (id, plain) => {
  const t = stepThemed(id);
  return t ? `${esc(t)}<div class="tiny muted" style="font-weight:400">${esc(plain)}</div>` : esc(plain);
};
const BT = (k, plain) => ((typeof tbPick === "function" ? tbPick(BTN_T) : BTN_T[VC()]) || {})[k] || plain;
let PH = null,
  PMORE = null;
const flowSign = m =>
  ["pay", "out", "paid", "cost"].includes(m.t) ? -m.amt : ["in", "extra"].includes(m.t) ? m.amt : 0;
function monthFlow(c, ym) {
  const o = { inn: 0, out: 0, debt: 0, n: 0 };
  c.moves
    .filter(m => m.d.slice(0, 7) === ym)
    .forEach(m => {
      o.n++;
      if (m.t === "in" || m.t === "extra") o.inn += m.amt;
      else if (m.t === "out" || m.t === "cost") o.out += m.amt;
      else if (m.t === "pay" || m.t === "paid") o.debt += m.amt;
    });
  return o;
}
/* path, split by how long things take */
function pathCard(c, d, t, ns, real, sec) {
  const all = candidates(c, d, t),
    hz = p => EFF_HZ[p.eff] || "month",
    due = routineDue(c, t),
    cnt = {};
  HZ.forEach(h => {
    cnt[h[0]] = all.filter(p => hz(p) === h[0]).length;
  });
  const ex = todayExtras(c, t);
  cnt.today += due.length + ex.length;
  const ph = PH && cnt[PH] !== undefined && (cnt[PH] || PH === "today") ? PH : (HZ.find(h => cnt[h[0]]) || HZ[0])[0],
    H = HZ.find(h => h[0] === ph),
    full = all.filter(p => hz(p) === ph),
    list = full.slice(0, PMORE === ph ? 8 : 3);
  return `<div class="card" ${sec || ""}><div class="row between"><h3>${VT("path", "Your path")}</h3>${ib("term:eff")}</div><div class="tiny muted">${real ? "" : "Built on guesses for now. "}Split by how long things take.</div>
 <div class="chips" style="margin-top:8px">${HZ.map(h => `<button class="chip ${ph === h[0] ? "on" : ""}" data-a="hz" data-v="${h[0]}">${h[1]}</button>`).join("")}</div><div class="tiny muted" style="margin-top:6px">${H[2]} In order. Start at 1.</div>
 <div class="stack" style="margin-top:8px">${ph === "today" ? due.map(r => `<div class="pathrow" data-fid="p:${r.id}" data-fmove="1"><div class="num">!</div><div class="grow"><b>${esc(routineLabel(c, r))}</b><div class="tiny muted">On your schedule · ${EVERY[r.every].toLowerCase()} · due ${nice(r.next)}</div><div class="row wrap" style="margin-top:6px"><button class="primary slim" data-a="rdo" data-v="${r.id}">${r.auto ? "Yes, it happened" : "Did it"}</button><button class="ghost slim" data-a="rskip" data-v="${r.id}">Skip this time</button></div></div></div>`).join("") + ex.map(x => `<div class="pathrow" data-fid="p:${x.id}" data-fmove="1"><div class="num">!</div><div class="grow"><b>${esc(x.t)}</b><div class="tiny muted">${esc(x.d)}</div><div class="row wrap" style="margin-top:6px"><button class="ghost slim" data-a="${x.a}" data-v="${x.id}">${x.l}</button></div></div></div>`).join("") : ""}
 ${list.length ? list.map((p, i) => `<div class="pathrow" data-fid="p:${p.id}" data-fmove="1"><div class="num">${i + 1}</div><div class="grow"><b>${stepHTML(p.id, p.title)}</b><div class="tiny muted">${EFFT[p.eff]} · ${tagLink(p.tag)}</div><div class="row wrap" style="margin-top:6px"><button class="${ns.best && ns.id === p.id ? "primary" : "ghost"} slim" data-a="${p.kind === "node" ? "node" : "skill"}" data-v="${p.id}">${BT("doit", "Do it")}</button>${p.kind === "node" && AUTO.includes(p.id) ? "" : `<button class="ghost slim" data-a="already" data-v="${p.id}">${BT("already", "Already done")}</button>`}<button class="ghost slim" data-a="park" data-v="${p.id}">${BT("notyet", "Not yet")}</button></div></div></div>`).join("") : ph === "today" && (due.length || ex.length) ? "" : `<div class="small muted">Nothing in this time frame right now. Try the next one.</div>`}</div>
 ${full.length > list.length ? `<button class="ghost slim" style="margin-top:8px" data-a="pmore" data-v="${ph}">Show ${Math.min(5, full.length - list.length)} more</button>` : ""}${ph === "today" ? `<button class="ghost slim" style="margin-top:8px" data-a="rnew">Add something that repeats, like a debt payment</button>` : ""}</div>`;
}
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
