/* ============================================================================
   SLAM the Game: screens/ui-month.js
   PURPOSE     The sheets of the rhythm of the game: the monthly session, the daily
               check-in, the moves of a day, and payday (the split of a paycheck).
   OUTPUT      15 functions. Names: openMonth, finishMonth, FEELS, openDaily, dailySheet,
               moveRows, moveSummary, BUCKETS, openPayday, BUCKET_ONE, payMath, payPlan,
               planAmounts, payPicks, and 4 more.
   DEPENDS ON  screens/ui.js and the files before it. This file was a part of screens/ui.js
               until 2026-12-11: the browser loads it right after, in the old order, so each
               name is found as before.
   RULES       The same rules as screens/ui.js.
   ========================================================================= */
/* monthly session: the whole ledger, checked against the real thing */
function openMonth() {
  W = { kind: "month", step: 0, pad: null, o: moneyO(C()) };
  sheet(() => {
    const w = W,
      o = w.o,
      c = C();
    if (w.step === 0)
      return (
        head("Monthly session · 1 of 2", "What changed?") +
        `<div class="small muted">Tap Change on anything that moved. Leave the rest.</div><div class="tier">Money in</div>` +
        o.incs.map((x, i) => numq("n:" + i, esc(x.k), "take", { compact: true })).join("") +
        (c.steady === "Steady" ? "" : numq("low", "In a low month", "low", { compact: true })) +
        `<div class="tier">Money out</div>` +
        o.spends.map((x, i) => numq("s:" + i, esc(x.k), "cat", { compact: true })).join("") +
        `<div class="tier">Cash</div>` +
        o.cashes.map((x, i) => numq("c:" + i, esc(x.k), "cash", { compact: true })).join("") +
        (o.invs.length
          ? `<div class="tier">Investments</div>` +
            o.invs.map((x, i) => numq("v:" + i, esc(x.k), "inv", { compact: true })).join("")
          : "") +
        (o.debts.length
          ? `<div class="tier">What you owe</div>` +
            o.debts.map((x, i) => numq("d:" + i, esc(x.k), "debt", { compact: true })).join("")
          : "") +
        `<button class="primary wide go" data-a="wnext">These are right, go to step 2</button>`
      );
    return (
      head("Monthly session · 2 of 2", "One honest question") +
      q(
        "Did you look at your real balances for these numbers?",
        chipsRow("verified", ["Yes, I checked", "No, these are guesses"], o.verified || ""),
        "Eras only move up on real numbers. Guesses are fine for everything else."
      ) +
      (w.err ? `<div class="err">Pick one to finish.</div>` : "") +
      `<div class="row between"><button class="ghost" data-a="wback">Back one</button><button class="primary go" data-a="wnext">Finish session</button></div>`
    );
  });
}
function finishMonth() {
  const w = W,
    c = C(),
    o = w.o,
    before = derive(c),
    prevRealm = before.realm;
  if (!o.verified) {
    w.err = true;
    drawSheet();
    return;
  }
  const ver = o.verified === "Yes, I checked";
  c.incs = o.incs;
  c.low = o.low;
  c.spends = o.spends;
  c.cashes = o.cashes;
  c.invs = o.invs;
  c.debts = o.debts;
  if (ver) {
    [c.incs, c.spends, c.cashes, c.invs, c.debts].forEach(r => r.forEach(x => (x.s = true)));
    c.sharp.low = true;
  }
  const got = afterMoney(c, prevRealm, ver);
  render();
  const d = D;
  let eta = null;
  if (before.yrs !== null && d.yrs !== null) {
    const df = before.yrs - d.yrs;
    eta =
      df > 0
        ? df + " year" + (df > 1 ? "s" : "") + " sooner than last time"
        : df < 0
          ? -df + " year" + (df < -1 ? "s" : "") + " later than last time"
          : "Same freedom date as last time";
  }
  const moved =
    d.era > before.era ? "New era: " + eraN(d.era) : d.era < before.era ? "Back to " + eraN(d.era) + " for now" : null;
  celebrate(
    "Session done",
    [
      moved,
      "Own minus owe: " + signed(d.nw - before.nw),
      eta,
      d.pending ? "Almost: confirm " + eraN(d.rawEra) + " with real balances" : null,
    ].concat(got.slice(0, 3)),
    d.era < before.era ? "Shit happens. The way back is a Heroic comeback." : null
  );
}

/* daily check: a guess, a feeling, and anything that moved */
const FEELS = ["Calm", "Okay", "Tight", "Stressed", "Proud"];
function openDaily() {
  const c = C();
  W = {
    kind: "daily",
    step: 0,
    pad: "guess",
    fresh: true,
    o: { guess: 0, actual: 0, acc: null, feel: null, mv: [], note: "", spoons: c.spoons },
  };
  sheet(dailySheet);
}
function dailySheet() {
  const w = W,
    o = w.o;
  if (w.step === 0)
    return (
      head("Daily check · 1 of 2", "Know your number") +
      `<div class="small muted">Before you look: what's in your checking account right now? Tap it out.</div>${numq("guess", "Your guess", "")}<button class="primary wide go" data-a="dlock">Lock my guess</button><button class="ghost wide" data-a="dskip">Skip the guess</button>`
    );
  if (w.step === 1)
    return (
      head("Daily check · 1 of 2", "Now check") +
      `<div class="small">Your guess: <b>${money(o.guess)}</b>. Open your bank app, look, and tap in what it really is.</div>${numq("actual", "What it really is", "")}<button class="primary wide go" data-a="dreveal">Reveal</button>`
    );
  return (
    head("Daily check · 2 of 2", "Today") +
    (o.acc !== null
      ? `<div class="banner small">Your guess was <b>${o.acc}% accurate</b>. ${o.acc >= 90 ? "You know your number." : "It gets closer the more you play."}${o.was !== undefined ? " Checking is now <b>" + money(o.actual) + "</b> everywhere in the game." : ""}</div>`
      : "") +
    q("How did money feel today?", chipsRow("feel", FEELS, o.feel || "")) +
    (w.err ? `<div class="err">Pick how it felt to save today.</div>` : "") +
    q(
      "Did any of these happen? Tap all that did",
      `<div class="stack">${Object.keys(MOVE_T)
        .map(
          k =>
            `<button class="rowbtn ${o.mv.includes(k) ? "sel" : ""}" data-a="tog" data-k="mv" data-v="${k}"><span>${MOVE_T[k]}</span><b>${o.mv.includes(k) ? "Yes" : ""}</b></button>`
        )
        .join("")}</div>`,
      "You'll put in the amount next, and your numbers update right away."
    ) +
    q(
      "How well did you do with money today? 1 is rough, 5 is great " + ib("term:spoons"),
      chipsRow("spoons", [1, 2, 3, 4, 5], o.spoons, "setn")
    ) +
    `<div class="field"><label class="small" for="note">Anything to add? (optional)</label><input type="text" id="note" data-k="note" maxlength="140" value="${esc(o.note)}" placeholder="One line is plenty"></div><button class="primary wide go" data-a="dsave">${o.mv.length ? "Save and log the amounts" : "Save today"}</button>`
  );
}

/* money moves: the thing that actually changes your numbers */
function moveRows(c, t) {
  const R = (sec, rows, f) =>
    rows.map((x, i) => ({ key: sec + ":" + i, k: x.k, amt: x.amt })).filter(f || (() => true));
  return t === "paid"
    ? R("debt", c.debts, x => x.amt > 0)
    : t === "extra"
      ? R("cash", c.cashes)
      : t === "saved"
        ? R("cash", c.cashes).concat(R("inv", c.invs))
        : R("cash", c.cashes).concat(R("debt", c.debts).map(x => Object.assign(x, { k: "Put it on: " + x.k })));
}
function moveSummary() {
  const c = C(),
    tot = MSUM.reduce((a, m) => a + m.delta, 0),
    lines = MSUM.map(moveLine);
  const got = MSUM.got || [];
  MSUM = [];
  celebrate(
    lines.length > 1 ? "Moves logged" : "Move logged",
    lines.concat(
      ["Own minus owe: " + signed(tot)],
      D.pending ? ["Looks like " + eraN(D.rawEra) + ". Confirm it in a monthly session."] : [],
      got.slice(0, 3)
    ),
    "Your numbers are updated everywhere."
  );
}

/* payday round */
const BUCKETS = ["Cushion", "Extra on debt", "Invest", "Fun"];
function openPayday(practice) {
  setPayBuckets(C());
  const c = C(),
    d = D,
    amt = [25, 50, 100, 200][Math.floor(Math.random() * 4)],
    yrs = [10, 20, 30][Math.floor(Math.random() * 3)],
    ans = Math.round(futureValueMonthly(amt, yrs) / 100) * 100;
  const opts = [0.4, 0.65, 1, 1.6].map(x => Math.round((ans * x) / 100) * 100).sort(() => Math.random() - 0.5),
    un = MUSCLES.map((m, i) => i).filter(i => !c.muscles[i]),
    base = Math.max(10, Math.round((c.payFreq === "It varies" ? c.take / 4 : d.perPay) / 10) * 10);
  RANGES.pay = [0.5, 0.75, 1, 1.5, 2, 3].map(x => {
    const v = Math.round((base * x) / 10) * 10;
    return [v, x === 1 ? "About " + money(v) + " · my usual" : "About " + money(v)];
  });
  W = {
    kind: "pay",
    step: practice ? 1 : 0,
    practice: !!practice,
    pad: null,
    o: {
      paid: base,
      alloc: {},
      open: null,
      locked: false,
      moved: null,
      done: [],
      score: null,
      amt,
      yrs,
      ans,
      opts,
      choice: null,
      muscle: un.length ? un[Math.floor(Math.random() * un.length)] : null,
      mdone: false,
    },
  };
  sheet(paySheet);
}
const BUCKET_ONE = {
  "Extra on debt": "On top of your minimum payments",
  Cushion: "Savings for surprises",
  Invest: "Money for future you",
  Fun: "Stays in checking, guilt-free",
};
function payMath(o) {
  const c = C(),
    tax = Math.round((o.paid * ((c.x && c.x.taxPct) || 0)) / 100),
    net = o.paid - tax,
    need = Math.round(net * Math.min(1, c.spend / Math.max(1, c.take))),
    free = Math.max(0, net - need),
    placed = BUCKETS.reduce((a, b) => a + (o.alloc[b] || 0), 0);
  return { tax, need, free, placed, rem: Math.max(0, free - placed) };
}
function payPlan(o) {
  const c = C(),
    m = payMath(o);
  if (!o.plan || o.planFor !== o.paid) {
    o.plan = goalPlan(paySuggest(c, D, m.free));
    o.planFor = o.paid;
    o.impact = payImpact(c, D);
    const ks = Object.keys(o.plan.split);
    o.ord = ks.concat(BUCKETS.filter(b => !ks.includes(b) && !(b === "Extra on debt" && c.debt <= 0)));
    o.ord = o.ord.filter(b => b !== "Fun").concat(o.ord.includes("Fun") ? ["Fun"] : []);
    if (!o.locked && !Object.keys(o.alloc).length) o.open = o.ord[0];
  }
  return o.plan;
}
function planAmounts(o) {
  const m = payMath(o),
    sp = payPlan(o).split,
    ks = Object.keys(sp),
    out = {};
  let left = m.free;
  ks.forEach((k, i) => {
    const a = i === ks.length - 1 ? left : Math.round((m.free * sp[k]) / 100);
    out[k] = a;
    left -= a;
  });
  return out;
}
function payPicks(o) {
  const m = payMath(o),
    p = {};
  BUCKETS.forEach(b => {
    if (o.alloc[b]) p[b] = Math.round((o.alloc[b] / Math.max(1, m.free)) * 100);
  });
  return p;
}
function payTargets(c, o) {
  const out = [];
  let a = o.alloc["Extra on debt"] || 0;
  if (a > 0) {
    const ds = c.debts
      .map((x, i) => ({ x, i }))
      .filter(z => z.x.amt > 0)
      .sort((p, q) =>
        c.caught.method === "Smallest balance first"
          ? p.x.amt - q.x.amt
          : (q.x.high ? 1 : 0) - (p.x.high ? 1 : 0) || p.x.amt - q.x.amt
      );
    ds.forEach(z => {
      if (a <= 0) return;
      const u = Math.min(a, z.x.amt);
      out.push({ t: "paid", amt: u, row: "debt:" + z.i, k: z.x.k });
      a -= u;
    });
  }
  const cu = o.alloc["Cushion"] || 0;
  if (cu > 0) {
    let i = c.cashes.findIndex(x => /Savings/.test(x.k));
    if (i < 0) i = 0;
    if (c.cashes[i]) out.push({ t: "saved", amt: cu, row: "cash:" + i, k: c.cashes[i].k });
  }
  const iv = o.alloc["Invest"] || 0;
  if (iv > 0 && c.invs.length) out.push({ t: "saved", amt: iv, row: "inv:0", k: c.invs[0].k });
  return out;
}
/* THE PAYDAY SHEET.
   paySheet() makes the full sheet. paySheetBase() is the part from this file. */
function paySheet() {
  let h = paySheetBase();
  if (typeof paySheetAccount === "function") h = paySheetAccount(h); /* eras.js: the account recommendation */
  return h;
}
function paySheetBase() {
  const w = W,
    o = w.o,
    c = C(),
    d = D,
    sug = payPlan(o),
    pr = w.practice ? " · practice" : "",
    m = payMath(o),
    ord = o.ord,
    spReal = isSharp(c, "spend"),
    pa = planAmounts(o);
  if (w.step === 0)
    return (
      head("Payday round · 1 of 4", "How much did you get paid?") +
      `<div class="small muted">Tap the closest one, or type the exact amount.${c.steady === "Steady" ? "" : " Your pay changes, so this one matters."}</div>` +
      numq("paid", "This paycheck", "pay") +
      `<button class="primary wide go" data-a="wnext">That's it</button>`
    );
  if (w.step === 1) {
    const top = `<div class="tile stack" style="gap:6px"><div class="row between small"><span>This paycheck</span><b>${money(o.paid)}</b></div>${m.tax ? `<div class="row between small"><span>Tax set-aside, off the top (${C().x.taxPct}%)</span><b>${money(m.tax)}</b></div>` : ""}<div class="row between small"><span>Bills and usual spending <span class="tiny muted">(${Math.round(Math.min(1, c.spend / Math.max(1, c.take)) * 100)}% of what comes in)</span> <span class="pill ${spReal ? "okp" : "warn"}">${spReal ? "Real" : "Guess"}</span></span><b class="${spReal ? "" : "guess"}">${money(m.need)}</b></div><div class="row between"><b>Free to move</b><span class="big">${money(m.free)}</span></div>${spReal ? "" : `<div class="tiny muted">That middle number comes from a guess, so this split is practice until your spending is real. You can fix it under Money.</div>`}</div>`;
    if (m.free <= 0)
      return (
        head("Payday round · 2 of 4" + pr, "Where does it go?") +
        top +
        `<div class="banner small">This paycheck is fully spoken for. Today's game is different: find one bill you could shrink or cancel before next payday.</div><button class="primary wide go" data-a="wnext">Next game</button>`
      );
    return (
      head("Payday round · 2 of 4" + pr, "Where does it go?") +
      top +
      routerPanel(o) +
      (o.locked
        ? ""
        : `<button class="primary wide go" data-a="pplan">Use the plan: ${Object.keys(pa)
            .map(k => money(pa[k]) + " to " + k)
            .join(", ")}</button><div class="tiny muted">${sug.why} Or split it your own way below.</div>`) +
      `
  <div class="stack">${ord
    .map(b => {
      const a = o.alloc[b] || 0,
        open = o.open === b && !o.locked,
        cap = m.rem + a;
      return `<div class="${open ? "numopen" : "numrow"}"><button class="rowbtn bare" data-a="popen" data-v="${b}" ${o.locked ? "disabled" : ""}><span><b>${b}</b>${sug.split[b] ? ` <span class="pill info">${b === ord[0] ? "Best first move" : "Then this"}</span>` : ""}<div class="tiny muted">${bucketOne(b)}</div></span><b style="font-size:18px">${money(a)}</b></button>${
        open
          ? `<div class="chips" style="margin-top:8px">${m.placed - a > 0 && cap > 0 ? `<button class="chip" data-a="pset" data-k="${b}" data-v="rest">The rest · ${money(cap)}</button>` : ""}${[
              25, 50, 75, 100,
            ]
              .map(p => {
                const v = Math.min(Math.round((m.free * p) / 100), cap);
                return `<button class="chip ${a > 0 && a === v ? "on" : ""}" data-a="pset" data-k="${b}" data-v="${p}">${p}% · ${money(v)}</button>`;
              })
              .join(
                ""
              )}<button class="chip" data-a="padopen" data-k="b:${b}">Type an amount</button></div>${w.pad === "b:" + b ? keypad("b:" + b) + `<button class="ghost slim" style="margin-top:8px" data-a="padclose">Done typing</button>` : ""}`
          : ""
      }</div>`;
    })
    .join("")}</div>
  ${
    o.locked
      ? `<div class="banner small"><b>You matched the plan ${o.score}%.</b> The plan says: ${Object.keys(sug.split)
          .map(k => sug.split[k] + "% to " + k)
          .join(
            ", "
          )}. ${sug.why}${o.impact ? " At this pace, " + o.impact.goal + " takes about " + o.impact.n + " more paycheck" + (o.impact.n === 1 ? "" : "s") + "." : ""}</div>
   ${w.practice ? "" : o.moved === null ? q("Did you actually move the money?", `<div class="stack"><button class="rowbtn" data-a="pmoved" data-v="1"><span>Yes, I moved it</span><span class="caret"><i class=chev aria-hidden=true></i></span></button><button class="rowbtn" data-a="pmoved" data-v="0"><span>Not yet, I'll do it later</span><span class="caret"><i class=chev aria-hidden=true></i></span></button></div>`, "If yes, your debts and savings update everywhere right now.") : o.moved ? `<div class="tile small"><b>Updated:</b>${o.done.map(x => `<div>${esc(x)}</div>`).join("") || "<div>Nothing needed updating.</div>"}</div>` : `<div class="tiny muted">No problem. When you do, tap + Log at the bottom and your numbers update.</div>`}
   ${w.practice || o.moved !== null ? `<button class="primary wide go" data-a="wnext">Next game</button>` : ""}`
      : `<div class="row between"><span class="small ${m.rem > 0 ? "muted" : ""}">${m.rem > 0 ? money(m.rem) + " left to place" : "All placed"}</span><button class="ghost slim" data-a="pclear">Start over</button></div>${w.err ? `<div class="err">Tap a share first.</div>` : ""}<button class="${m.placed > 0 ? "primary" : "ghost"} wide" data-a="plock">${m.rem > 0 && m.placed > 0 ? "Lock it in · the other " + money(m.rem) + " stays as spending money" : "Lock it in"}</button>`
  }`
    );
  }
  if (w.step === 2)
    return (
      head("Payday round · 3 of 4" + pr, "The money question") +
      `<div class="small">You put <b>${money(o.amt)} a month</b> into a simple index fund for <b>${o.yrs} years</b>. About how much is it worth at the end?</div><div class="stack">${o.opts.map(x => `<button class="rowbtn ${o.choice !== null && x === o.ans ? "sel" : ""}" data-a="pquiz" data-v="${x}" ${o.choice !== null ? "disabled" : ""}><span>${money(x)}</span>${o.choice !== null && x === o.ans ? "<b>Right answer</b>" : o.choice === x ? "<b>Your pick</b>" : ""}</button>`).join("")}</div>${o.choice !== null ? `<div class="banner small">${o.choice === o.ans ? "Got it." : "Close."} You'd put in ${money(o.amt * 12 * o.yrs)}. Growth adds the rest. This uses 7% a year after inflation, a long-run average and not a promise.</div><button class="primary wide go" data-a="wnext">Next game</button>` : `<div class="tiny muted">An index fund is one fund that owns a little of every company, so you don't have to pick.</div>`}`
    );
  return (
    head("Payday round · 4 of 4" + pr, "One small skill") +
    (o.muscle === null
      ? `<div class="small">You know how to do every one of these. Nothing to do here.</div>`
      : `<div class="small">Do you know how you'd do this? You don't need a reason to do it today. Finding where it lives counts.</div><div class="tile"><h3>${MUSCLES[o.muscle]}</h3>${typeof MUS_HINT !== "undefined" && MUS_HINT[o.muscle] ? `<div class="small muted">${MUS_HINT[o.muscle]}</div>` : ""}</div><div class="row wrap" style="gap:6px"><button class="${o.mdone ? "primary" : "ghost"}" data-a="pmus">${o.mdone ? "Got it ✓" : "I know how"}</button><button class="ghost" data-a="pmusnext">Show me a different one</button></div><div class="tiny muted">Or skip it. Finishing the round doesn't depend on this.</div>`) +
    `<button class="primary wide go" data-a="wnext">Finish round</button>`
  );
}
function finishPay() {
  const w = W,
    o = w.o,
    c = C(),
    sc = o.score;
  if (o.mdone && o.muscle !== null) c.muscles[o.muscle] = todayISO();
  if (!w.practice) {
    c.paydays.push({
      d: todayISO(),
      score: sc,
      quiz: o.choice === o.ans,
      paid: o.paid,
      alloc: o.alloc,
      moved: !!o.moved,
    });
    let n = nextPayAfter(c.payNext, c.payFreq);
    while (n <= todayISO()) n = nextPayAfter(n, c.payFreq);
    c.payNext = n;
    if (["It varies", "Daily"].includes(c.payFreq)) {
      c.payKnown = false;
      c.payNext = "9999-12-31";
    }
  }
  const got = settle(c, null);
  save();
  render();
  celebrate(
    w.practice ? "Practice round done" : "Payday cleared",
    [
      sc !== null ? "Split: " + sc + "% match with the plan" : null,
      o.choice === o.ans ? "Money question: right" : "Money question: learned",
      o.mdone ? "Muscle trained" : null,
      w.practice || !c.payKnown ? null : "Next payday: " + nice(c.payNext),
    ].concat(got.slice(0, 2)),
    w.practice
      ? null
      : "Round " +
          c.paydays.length +
          " complete." +
          (o.moved ? "" : " When you move the money, log it with the + Log button.")
  );
}
