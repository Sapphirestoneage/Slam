/* ============================================================================
   SLAM the Game: features/spiral.js
   PURPOSE     Setup as a spiral of five rounds, in the order of the letters D, A, I, T, E (features/know.js:
               Debts, Assets, Income, Taxes, Expenses). Each round asks a few taps, then shows ONE number for
               its letter (with its Guess tag and "Where's this from?"), links that number to the numbers of
               the rounds before it (a small chain), and moves a slim route strip of the eras with a "you are
               here" marker ("Recalculating route" when something moved). The round ends on a level change:
               what was entered, a short coaching summary, "Next" or "Stop here, I'll come back". After the
               last round: "Your first plan", written as a route. Run SLAM-ONBOARD-1 (Nov 27 2026): About you
               holds the four pages of taps (age, work, home, people) before the first letter; the screen
               between two rounds says why the next round asks when a want of the player is about it
               (spWhy, wants.js); a player who answered "I'd rather not look" gets the gentle words.
   INPUT       The setup sheet (W.kind setup): W.step, W.o, W.sp (the screen between two rounds), W.spLast
               (the route of the round before), W.spBeat (the pick that shows for a beat). The profile, for
               the first plan. The taps of the player (the actions in OUTPUT).
   OUTPUT      Math: spPreview, spNumber, spFifty, spRoute, spDest, spMonthsTo, spDepends, spPlan, spiralBook, spHomeLoan.
               Views: spHead, spChecklist, spSetupSheet, spPlanSheet. Parts of functions in other files:
               spOn, spRoundEnd, spNextLabel, spBeatStart, spBeatOn (screens/smart.js and setupSheet() in
               ui.js), spPlanOpen (finishSetupReveal in element.js). Actions (ACT): spnext, spgo, spstop,
               spline, spplan2.
   DEPENDS ON  core/engine.js (applyTypical, derive, ERAS, yearsTo), core/recalc.js (rcRoute, rcWords),
               core/metrics.js (knSt, knNet), screens/ui.js, screens/smart.js (SM_ORDER, smQs, smAns,
               smTaxApply), features/know.js (KW_AREAS), features/kit.js (whereFromText, kitPill),
               features/look.js (lkRowRange, lkNwRange, lkK), core/engine-life.js (goalSim, debtDates),
               features/element.js (elOf, EL_SIDES, elStore).
   RULES       The numbers of a round come from a copy of the answers with the typical numbers filled in, so
               each one is a Guess until the player makes it real. No verdict words: the coaching summary
               compares with a common guide in plain words and never grades. Change "Change my answers"
               (edit mode) keeps the pages in this order, with no screens between the rounds.
   ========================================================================= */
const SP_ROUNDS = [
  { L: "", n: "About you", one: "Before the five questions. All taps, no numbers.", icon: "👋", pages: [0, 1, 2, 3] },
  { L: "D", icon: "💳", pages: [4, 9, 10] },
  { L: "A", icon: "🏦", pages: [5, 11, 7] },
  { L: "I", icon: "💵", pages: [12] },
  { L: "T", icon: "🧾", pages: [8] },
  { L: "E", icon: "🛒", pages: [13, 6] },
];
SP_ROUNDS.forEach(r => {
  const a = typeof KW_AREAS !== "undefined" ? KW_AREAS.find(x => x[0] === r.L) : null;
  if (a) {
    r.n = a[1];
    r.one = a[2];
  }
});
const SP_BEAT_MS = 650;
/* The answers that the preview fills in while a round has not asked them yet. */
const SP_FILL = { rel: "Single, seeking", deps: "None", share: "No one", steady: "Steady", payFreq: "Every 2 weeks" };
/* A new screen starts at its top, with its title in view. After the draw, so the new screen is there. */
function spUp() {
  try {
    const s = typeof document !== "undefined" && document.querySelector ? document.querySelector("#ov .sheet") : null;
    if (s) s.scrollTop = 0;
  } catch (e) {
    report(e, "spiral.js: spUp");
  }
}
function spUpSoon() {
  if (typeof setTimeout === "function") setTimeout(spUp, 0);
}
const spOn = w => !!(w && w.kind === "setup" && w.mode !== "edit");
/* GENTLE MODE IN SETUP (run SLAM-ONBOARD-1). "I'd rather not look" at the end of About you sets o.gentle at once
   (smart.js). The rounds then use the gentle words that the game already has: the name of the first era
   (GENTLE_ERA in ui.js), "when you're ready" in front of the debt number, and the smallest debt first. */
const spEraName = (c, i) => (c && c.gentle && i === 0 && typeof GENTLE_ERA !== "undefined" ? GENTLE_ERA.n : ERAS[i].n);
/* WHY THIS ROUND (run SLAM-ONBOARD-1). The line that ties round R to a want of the player (wants.js), or null when
   no want is about the round. w.o holds the wants as goals during setup. */
function spWhy(w, R) {
  try {
    const m = R && R.L && typeof wnMatch === "function" ? wnMatch(w.o, [R.L]) : null;
    return m ? "Asking because you picked " + m.l + "." : null;
  } catch (e) {
    report(e, "spiral.js: spWhy");
    return null;
  }
}
/* The last page of round R that this player sees (a page with nothing to ask is passed over, smart.js smSkip). */
function spLastPage(w, R) {
  const live = R.pages.filter(p => !(typeof smSkip === "function" && smSkip(w, p)));
  return live.length ? live[live.length - 1] : R.pages[R.pages.length - 1];
}
function spRoundOf(step) {
  const i = SP_ROUNDS.findIndex(r => r.pages.includes(step));
  return i < 0 ? 0 : i;
}
/* THE MATH. A copy of the answers, with the typical numbers, gives the numbers of a round. */
function spPreview(w) {
  const o = clone(w.o);
  Object.keys(SP_FILL).forEach(k => {
    if (o[k] == null) o[k] = SP_FILL[k];
  });
  o.home = HOMEMAP[o.homeQ] || o.home || "Renting";
  if (o.age == null) o.age = 30;
  if (o.ret == null || o.ret <= o.age) o.ret = Math.max(60, o.age + 5);
  o.placed = false;
  o.confEra = null;
  if (typeof smTaxApply === "function") smTaxApply(o);
  if (typeof amApply === "function") amApply(o); /* amounts.js: the amounts of the rounds become rows */
  applyTypical(o);
  if (typeof amDebtPay === "function") amDebtPay(o); /* amounts.js: the payment on cards and loans */
  return { c: o, d: derive(o) };
}
const spSum = (rows, f) => (rows || []).reduce((t, r) => t + f(r), 0);
/* The ONE number of a letter: { big, short (for the chain), what, st, keys (for "Where's this from?") }. */
/* The home loan is with the home (c.x.home), not in the list of debts: the home is not in net worth, so its loan is not
   in it either. A round that counts only the list says so, and never says that nothing is owed. */
const spHomeLoan = c => (c.x && c.x.home && +c.x.home.bal > 0 ? +c.x.home.bal : 0);
function spNumber(L, c, d) {
  const debts = (c.debts || []).filter(x => x.amt > 0);
  if (L === "D") {
    const t = spSum(debts, x => x.amt),
      home = spHomeLoan(c);
    return debts.length
      ? { big: money(t), short: lkK(t) + " owed", what: "What you owe", st: knSt(debts), keys: ["debt"], v: t }
      : home > 0
        ? {
            big: money(home),
            short: lkK(home) + " home loan",
            what: "Your home loan",
            st: (c.x.home.balcf || 2) >= 3 ? "Exact" : "Close",
            keys: [],
            v: 0,
            home,
          }
        : { big: "$0", short: "$0 owed", what: "What you owe", st: "Close", keys: [], v: 0, none: true };
  }
  if (L === "A") {
    const own = [].concat(
        (c.cashes || []).filter(x => !x.hold).map(x => [x, "cashes"]),
        (c.invs || []).map(x => [x, "invs"])
      ),
      lo = spSum(own, z => lkRowRange(z[0], z[1])[0]),
      hi = spSum(own, z => lkRowRange(z[0], z[1])[1]),
      st = own.length ? knSt(own.map(z => z[0])) : "Guess",
      v = d.cash + (c.inv || 0);
    return {
      big: lo !== hi ? "about " + lkK(lo) + " to " + lkK(hi) : money(v),
      short: lo !== hi ? lkK(lo) + " to " + lkK(hi) + " own" : lkK(v) + " own",
      what: "What you have",
      st,
      keys: ["cash", "inv"],
      v,
      lo,
      hi,
    };
  }
  if (L === "I")
    return {
      big: money(c.take) + " a month",
      short: lkK(c.take) + "/mo in",
      what: "Money coming in",
      st: knSt(c.incs || []),
      keys: ["take"],
      v: c.take,
    };
  if (L === "T") {
    const n = knNet(c),
      off = Math.max(0, Math.round(n.gross - (c.take || 0)));
    return {
      big: money(off) + " a month",
      short: lkK(off) + "/mo off",
      what: "Taxes off the top, before your pay lands",
      st: n.known ? "Close" : "Guess",
      keys: [],
      v: off,
      gross: Math.round(n.gross),
      pct: Math.round((1 - n.f) * 100),
    };
  }
  return {
    big: money(c.spend) + " a month",
    short: lkK(c.spend) + "/mo out",
    what: "Money going out",
    st: knSt(c.spends || []),
    keys: ["spend"],
    v: c.spend,
  };
}
/* 50/30/20 in plain words: needs (home, food, getting around, bills), wants (the rest), what is left. */
const SP_NEEDS = /^(home|food|getting around|bills)/i;
function spFifty(c) {
  const rows = c.spends || [],
    take = Math.max(1, c.take || 0),
    needs = rows.length
      ? spSum(
          rows.filter(r => SP_NEEDS.test(r.k)),
          r => r.amt
        )
      : c.spend || 0,
    wants = rows.length
      ? spSum(
          rows.filter(r => !SP_NEEDS.test(r.k)),
          r => r.amt
        )
      : 0,
    save = take - needs - wants;
  return {
    take,
    needs,
    wants,
    save,
    pn: needs / take,
    pw: wants / take,
    ps: save / take,
    groups: rows.map(r => ({ k: r.k, amt: r.amt, pct: r.amt / take })).sort((a, b) => b.amt - a.amt),
  };
}
/* The route: each era not reached yet, in order, with the months to reach it from today (null: no date on
   today's numbers). The money left each month goes to one stop at a time: the $1,000 cushion, the match, the
   debt at 8% or more, the full emergency fund, a year of filling the tax-friendly accounts. The cushion, the debt and
   the fund are dates of the plan run (goalSim in engine-life.js), so the Map names the same months. The later eras
   (on track, coast) come from the money invested and the money saved a year. Work optional is freeAt(): the one
   date of every screen (engine-life.js). */
function spRoute(c, d) {
  d = d || derive(c);
  const left = Math.round((c.take || 0) - (c.spend || 0)),
    toRet = Math.max(0, c.ret - c.age),
    sim = goalSim(c),
    stops = [];
  let cum = 0;
  const run = mm => {
      if (cum == null || mm == null) cum = null;
      else cum += mm;
      return cum;
    },
    /* the month the plan run gets there, never before the stop in front of it */
    at = i => {
      cum = sim.eraAt[i] == null ? null : Math.max(cum || 0, sim.eraAt[i]);
      return cum;
    };
  for (let i = Math.max(1, d.rawEra + 1); i <= 8; i++) {
    if (d.g[i]) continue;
    let m = null;
    if (i === 1 || i === 3 || i === 4) m = at(i);
    else if (i === 2) m = run(1);
    else if (i === 5) m = run(12);
    else {
      /* coast: the one Coast date (cstDate in coast.js) */
      const y = i === 6 ? spOnTrackYears(c.inv || 0, d.save, toRet, d.fiRet) : null;
      m =
        i === 8
          ? freeAt(c)
          : i === 7
            ? (cstDate(c, d) || {}).months
            : y == null || cum == null
              ? null
              : Math.max(cum, y * 12);
      if (m == null) m = null;
    }
    const s = { i, n: ERAS[i].n, p: ERAS[i].p, gate: ERAS[i].gate, m };
    if (i === 3) s.plan = (debtDates(c) || { high: m }).high;
    stops.push(s);
  }
  return { left, stops, era: d.rawEra };
}
/* On track (era 6): the years of saving until the money invested, with the yearly Roth amount on top until the
   retirement age, reaches what retirement needs. The same test as d.qq in derive(). */
function spOnTrackYears(inv, save, toRet, need) {
  for (let n = 0; n <= 80; n++) {
    if (grow(inv, Math.max(0, toRet - n), ROTH) >= need) return n;
    inv = inv * (1 + R) + save;
  }
  return null;
}
/* The destination: the first stop that money moves (not the match and not the yearly filling). */
function spDest(rt) {
  return rt.stops.find(s => s.i !== 2 && s.i !== 5) || rt.stops[0] || null;
}
/* The months to reach era i on these numbers: 0 when it is reached already, null with no date. */
function spMonthsTo(c, i) {
  const d = derive(c);
  if (d.g[i] && d.rawEra >= i) return 0;
  const s = spRoute(c, d).stops.find(x => x.i === i);
  return s ? s.m : 0;
}
const SP_INPUTS = [
  ["take", "incs", "Money coming in"],
  ["spend", "spends", "Money going out"],
  ["cash", "cashes", "Cash you can reach"],
  ["debt", "debts", "What you owe"],
  ["inv", "invs", "What you have invested"],
];
/* It depends on: the inputs ranked by what their open blanks could move your money a year from now (fewer.js
   fqByKey, the one ranking of core/askrank.js), only the ones that cover 80% of it (the stopping rule). For each one,
   the months it could move the date of the destination: each Guess or Close number nudged down and up by a fifth.
   { k, n, months, dollars } with months Infinity when the nudge decides if there is a date at all. */
function spDepends(c, i) {
  if (i == null) return [];
  const base = spMonthsTo(c, i),
    F = typeof fqByKey === "function" ? fqByKey(c) : null,
    out = [];
  SP_INPUTS.forEach(([k, sec, n]) => {
    const rows = c[sec] || [];
    if (!rows.length || (!F && isSharp(c, k))) return;
    const g = F ? F.ask.find(x => x.k === k) : null;
    if (F && !g) return;
    let most = 0;
    [0.8, 1.2].forEach(f => {
      const p = clone(c);
      p[sec].forEach(x => (x.amt = Math.round(x.amt * f)));
      syncAll(p);
      const m = spMonthsTo(p, i),
        dm = m == null || base == null ? (m === base ? 0 : Infinity) : Math.abs(m - base);
      most = Math.max(most, dm);
    });
    if (most >= 1 || g) out.push({ k, n, months: most, dollars: g ? g.value : null, at: g ? F.ask.indexOf(g) : 0 });
  });
  return (F ? out.sort((a, b) => a.at - b.at) : out.sort((a, b) => b.months - a.months)).slice(0, 3);
}
const spWhen = m =>
  m == null
    ? "no date yet"
    : m <= 0
      ? "now"
      : "about " + rcMonthName(rcAddMonths(rcYm(todayISO()), m)) + " (" + rcSpan(m) + ")";
/* A stop and its date. The stop Debt Free shows the one debt-free date (debtDates in engine-life.js: the debt plan, at
   today's payments). The sooner month, with all the money left going to the debt, stands next to it as a what-if. */
const spStopWhen = s =>
  !s
    ? ""
    : s.i !== 3 || s.plan === undefined || !(s.m > 0 || s.plan > 0)
      ? spWhen(s.m)
      : (s.plan == null ? "no date at today's payments" : spWhen(s.plan) + " at today's payments") +
        (s.m > 0 && (s.plan == null || s.m < s.plan)
          ? ". With all the money left going there: " + spWhen(s.m).replace(/^about /, "")
          : "");
/* The first plan, as a route. */
function spPlan(c) {
  const d = derive(c),
    rt = spRoute(c, d),
    dest = spDest(rt),
    st = knSt(
      c.incs || [],
      c.spends || [],
      c.cashes || [],
      (c.debts || []).filter(x => x.amt > 0)
    ),
    ult = rt.stops.find(s => s.i === 8) || rt.stops[rt.stops.length - 1] || null,
    legs = [rt.stops[0], rt.stops[1], ult].filter((s, k, a) => s && a.indexOf(s) === k),
    deps = spDepends(c, dest ? dest.i : null),
    ns = typeof nextStep === "function" ? nextStep(c, d) : null,
    week = [];
  if (ns && ns.a) week.push({ t: ns.t, s: ns.s, a: ns.a, v: ns.v });
  deps.forEach(x => {
    if (week.length < 3 && !week.some(m => m.a === "sharp" && m.v === x.k))
      week.push({
        t: "Put in your real number: " + x.n.toLowerCase(),
        s: "A few taps. A guess is fine.",
        a: "sharp",
        v: x.k,
      });
  });
  return { d, rt, dest, st, legs, deps, week, el: typeof elOf === "function" ? elOf(c) : null };
}
/* The 50/30/20 split and the destination in the spreadsheet of the plan (book.js). */
function spiralBook(c) {
  const f = spFifty(c);
  return {
    title: "Your first plan: needs, wants and what is left",
    rows: [
      { id: "sp_take", label: "Take-home pay a month", v: f.take },
      { id: "sp_needs", label: "Needs a month", v: f.needs, note: "Home, food, getting around, bills" },
      { id: "sp_wants", label: "Wants a month", v: f.wants, note: "Fun and everything else" },
      { id: "sp_save", label: "Left to save a month", v: f.save, f: "={sp_take}-{sp_needs}-{sp_wants}" },
      { id: "sp_pn", label: "Needs, share of pay", v: f.pn, f: "={sp_needs}/{sp_take}" },
      { id: "sp_pw", label: "Wants, share of pay", v: f.pw, f: "={sp_wants}/{sp_take}" },
      { id: "sp_ps", label: "Left to save, share of pay", v: f.ps, f: "={sp_save}/{sp_take}" },
    ],
  };
}

/* THE VIEWS. */
const spPct = v => Math.round(v * 100) + "%";
function spLetterNo(r) {
  return SP_ROUNDS.slice(1).indexOf(SP_ROUNDS[r]) + 1;
}
/* The meter that fills, the big "Question 1 of 5" and the name of the step with its icon. */
function spTop(w, step, done) {
  const r = spRoundOf(step),
    R = SP_ROUNDS[r],
    L = typeof smLive === "function" ? smLive(w) : SM_ORDER,
    at = L.indexOf(step),
    n = L.length,
    fill = done ? (L.indexOf(spLastPage(w, R)) + 1) / n : at / n;
  return (
    head("Getting started · page " + (at + 1) + " of " + n, "") +
    `<div class="spmeter" role="progressbar" aria-label="Setup" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(fill * 100)}"><i style="width:${Math.max(3, Math.round(fill * 100))}%"></i></div>` +
    (R.L
      ? `<div class="spq">Question ${spLetterNo(r)} of 5</div><div class="spstep"><span aria-hidden="true">${R.icon}</span> <b>${esc(R.n)}</b>: ${esc(R.one)}</div>`
      : `<h2>About you</h2><div class="spstep"><span aria-hidden="true">${R.icon}</span> ${esc(R.one)}</div>`)
  );
}
/* What the round has so far: each answer as a short line you can tap to change, and what is still to come. */
function spChecklist(w, r) {
  const R = SP_ROUNDS[r],
    o = w.o,
    s = typeof smState === "function" ? smState(w) : { open: null },
    out = [];
  R.pages.forEach(p => {
    if (typeof amChecklist === "function" && amChecklist(w, p, out)) return; /* amounts.js: pages 9 to 13 */
    if (p === 4) {
      const ks = (o.debtKinds || []).concat(o.mort ? ["Mortgage"] : []);
      out.push({
        s: "Kinds of debt",
        v: ks.length ? ks.join(", ") : w.step !== 4 && spPassed(w, 4) ? "None" : null,
        p,
      });
    } else if (p === 5)
      out.push({
        s: "Accounts",
        v: (o.accts || []).length ? o.accts.join(", ") : w.step !== 5 && spPassed(w, 5) ? "None" : null,
        p,
      });
    else
      (smQs(w, p) || []).forEach(q => {
        const v = o[q.k];
        out.push({
          s: q.s,
          k: q.k,
          p,
          v: smAns(w, q)
            ? Array.isArray(v)
              ? v.map(x => (q.lab && q.lab[x]) || x).join(", ")
              : v || "Skipped"
            : q.opt && spPassed(w, p)
              ? "Skipped"
              : null,
          now: q.k === s.open,
        });
      });
  });
  return out;
}
const spPassed = (w, p) => SM_ORDER.indexOf(w.step) > SM_ORDER.indexOf(p) || !!w.sp;
function spChecklistHtml(w, r, all) {
  const L = spChecklist(w, r),
    got = L.filter(x => x.v != null),
    miss = L.filter(x => x.v == null);
  if (!L.length || (!got.length && !all)) return "";
  return `<div class="spcheck">${got.map(x => `<button class="spline" data-a="spline" data-v="${x.p}" data-k="${esc(x.k || "")}"><span>✓ <b>${esc(x.s)}:</b> ${esc(String(x.v).length > 40 ? String(x.v).slice(0, 38) + "…" : x.v)}</span><span class="caret"><i class=chev aria-hidden=true></i></span></button>`).join("")}${miss.length ? `<div class="tiny muted">Still to come: ${esc(miss.map(x => x.s).join(", "))}</div>` : ""}</div>`;
}
/* Part of setupSheetBase() in ui.js: the top of a page of setup. Null in edit mode. */
function spHead(w) {
  if (!spOn(w)) return null;
  /* the first round with a letter has no screen before it: its first page says why it asks */
  const r = spRoundOf(w.step),
    R = SP_ROUNDS[r],
    first = R.pages.find(p => !(typeof smSkip === "function" && smSkip(w, p))),
    why = r === 1 && first === w.step ? spWhy(w, R) : null;
  return (
    spTop(w, w.step) +
    (why ? `<div class="tiny muted spwhy" data-fid="sp:why">${esc(why)}</div>` : "") +
    spChecklistHtml(w, r)
  );
}
/* Part of setupSheetBase() in ui.js: the label of Next. */
function spNextLabel(w) {
  if (!spOn(w)) return null;
  const R = SP_ROUNDS[spRoundOf(w.step)];
  return R.L && spLastPage(w, R) === w.step ? "See my " + R.n.toLowerCase() + " number" : "Next";
}
/* Part of smStepOn() in smart.js and ACT.wnext in ui.js. At the end of a letter round, opens the number of the
   round in place of the next page. Returns true when it did. */
function spRoundEnd(w) {
  if (!spOn(w)) return false;
  const r = spRoundOf(w.step),
    R = SP_ROUNDS[r];
  if (!R.L || spLastPage(w, R) !== w.step) return false;
  try {
    const P = spPreview(w),
      ds = spDest(spRoute(P.c, P.d));
    w.sp = { at: "reveal", r, was: w.spLast || null };
    w.spLast = { era: P.d.rawEra, dest: ds ? ds.i : null, m: ds ? ds.m : null };
    spUpSoon();
    return true;
  } catch (e) {
    report(e, "spiral.js: spRoundEnd");
    return false;
  }
}
/* The pick shows lit for a beat ("Home: I rent ✓"), then the next question comes. Only in a browser. */
function spBeatStart(w, k) {
  if (!spOn(w) || typeof requestAnimationFrame !== "function" || typeof setTimeout !== "function") return;
  const b = { k, step: w.step, t: Date.now() };
  w.spBeat = b;
  setTimeout(() => {
    if (W === w && w.spBeat === b) {
      w.spBeat = null;
      drawSheet();
    }
  }, SP_BEAT_MS);
}
const spBeatOn = w => !!(w && w.spBeat && Date.now() - w.spBeat.t < SP_BEAT_MS);
function spBeatSheet(w) {
  const b = w.spBeat,
    q = (smQs(w, b.step) || []).find(x => x.k === b.k);
  if (!q) return null;
  const v = w.o[q.k];
  return (
    spTop(w, b.step) +
    `<div class="field smopen spbeatbox"><div class="small"><b>${q.l}</b></div>${smChips(w, q)}<div class="spbeat pop" role="status">✓ <b>${esc(q.s)}:</b> ${esc(Array.isArray(v) ? v.join(", ") : v || "")}</div></div>`
  );
}
/* The chain: the number of each round so far, linked in order. The newest link comes in last. */
function spChain(r, c, d) {
  const items = SP_ROUNDS.slice(1, r + 1).map((R, k) => {
    const N = spNumber(R.L, c, d);
    return `<span class="spl ${k === r - 1 ? "spnew" : ""}"><b>${R.L}</b> ${esc(N.short)}</span>`;
  });
  return `<div class="spchain" aria-label="How your numbers link">${items.join('<i class="sparr chev" aria-hidden="true"></i>')}</div>`;
}
/* One line that links the number of this round to the numbers before it. */
function spConnect(L, c, d, rt) {
  const N = spNumber(L, c, d),
    debt = spNumber("D", c, d).v,
    dest = spDest(rt),
    home = spHomeLoan(c);
  if (L === "D")
    return N.home
      ? "That is what is left on your home loan. No other debt. SLAM keeps the loan with your home, so neither is in the net worth of the next rounds."
      : N.none
        ? "Nothing owed. Your route starts with a clear road."
        : "This is where your route starts. Next comes what you have." +
          (home > 0 ? " Your home loan of " + money(home) + " is not in it: SLAM keeps it with your home." : "");
  if (L === "A") {
    const R = lkNwText(c, d);
    return (
      "You have " +
      N.big +
      " and you owe about " +
      money(debt) +
      ". Together: a net worth of " +
      R.txt +
      "." +
      (home > 0 ? " Your home and its loan are not in it." : "")
    );
  }
  if (L === "I")
    return debt > 0 && c.take > 0
      ? "What you owe is about " +
          (Math.round((debt / c.take) * 10) / 10).toLocaleString() +
          " months of what comes in."
      : (home > 0 ? "Besides your home loan nothing is owed, so all of the " : "With nothing owed, all of the ") +
          money(c.take) +
          " can work for your plan.";
  if (L === "T")
    return (
      "You earn about " + money(N.gross) + ", about " + N.pct + "% comes off the top, and " + money(c.take) + " lands."
    );
  const left = rt.left;
  if (left <= 0)
    return "Right now about " + money(-left) + " more goes out than comes in. The first stop is finding that room.";
  return (
    "Your " +
    money(left) +
    " left each month builds your cushion." +
    (dest ? " At this pace: " + dest.n + " " + spStopWhen(dest).replace(/ \([^)]*\)/g, "") + "." : "")
  );
}
/* The slim route strip: the eras, the marker "you are here", and the next stop. */
function spRouteStrip(c, d, rt, was) {
  const era = rt.era,
    dest = spDest(rt),
    movedEra = was && was.era !== era,
    route =
      was && dest && was.dest === dest.i && was.m != null
        ? rcRoute({ planAt: todayISO(), planMonths: was.m, nowAt: todayISO(), months: dest.m, open: true })
        : null,
    words = route ? rcWords(route, { what: dest.n }) : null,
    moved = movedEra || !!words || (was && dest && was.dest !== dest.i);
  return `<div class="sproute ${moved ? "moved" : ""}"><div class="tiny muted">${was ? (moved ? "Recalculating route" : "Your route") : "Your route starts here"}</div><div class="spsegs" aria-hidden="true">${ERAS.slice(
    0,
    9
  )
    .map((e, i) => `<i class="${i < era ? "done" : i === era ? "here" : ""}"></i>`)
    .join(
      ""
    )}</div><div class="small">You are here: <b>${esc(spEraName(c, era))}</b>${dest ? `. Next stop: <b>${esc(dest.n)}</b>, ${esc(spStopWhen(dest))}` : ""}.</div>${movedEra ? `<div class="tiny">You moved from ${esc(spEraName(c, was.era))} to ${esc(spEraName(c, era))}.</div>` : ""}${words ? `<div class="tiny">${esc(words.line)}</div>` : ""}</div>`;
}
function spRevealSheet(w) {
  const r = w.sp.r,
    R = SP_ROUNDS[r],
    P = spPreview(w),
    c = P.c,
    d = P.d,
    rt = spRoute(c, d),
    N = spNumber(R.L, c, d),
    why = N.keys.length
      ? whereFromText(c, N.keys)
      : R.L === "T"
        ? "A common share: about " + N.pct + "% of pay goes to taxes and other things taken out before it lands."
        : "",
    later = "After setup, tap any number to put in yours.",
    num = `<div class="spnum pop"><div class="eyebrow">${esc(N.what)}</div><div class="spbig ${N.st === "Guess" ? "guess" : ""}" data-fid="sp:big">${esc(N.big)}</div>${kitPill(N.st)}</div>`,
    soft = c.gentle && R.L === "D" && !N.none;
  return (
    spTop(w, spLastPage(w, R), true) +
    (soft
      ? `<div class="small" data-fid="sp:soft">${esc(GENTLE_ERA.one)}</div><details class="spsoft"><summary>What you owe, when you're ready</summary><div class="inner">${num}${spChain(r, c, d)}</div></details>`
      : num) +
    `<div class="small">${esc(spConnect(R.L, c, d, rt))}</div>` +
    (N.st === "Guess" && why
      ? `<details class="wfrom"><summary class="tiny">Where's this from?</summary><div class="tiny muted" style="margin-top:4px">${esc(why)} ${later}</div></details>`
      : "") +
    (soft ? "" : spChain(r, c, d)) +
    spRouteStrip(c, d, rt, w.sp.was) +
    `<button class="primary wide go" data-a="spnext">Next</button>`
  );
}
/* The short coaching summary at the end of a round. Plain words, no grade. */
function spCoach(L, c, d) {
  const debts = (c.debts || []).filter(x => x.amt > 0);
  if (L === "D") {
    if (!debts.length && spHomeLoan(c) > 0)
      return `<div class="small">Your home loan, ${money(spHomeLoan(c))}, and no other debt. Every dollar left over can go to your cushion and your future.</div>`;
    if (!debts.length)
      return '<div class="small">Nothing owed. Every dollar left over can go to your cushion and your future.</div>';
    const hi = debts.filter(x => x.high).map(x => x.k.toLowerCase());
    if (c.gentle) {
      const small = debts.slice().sort((a, b) => a.amt - b.amt)[0];
      return `<div class="small">${debts.length} ${debts.length === 1 ? "debt" : "debts"}. Smallest first: ${esc(small.k.toLowerCase())}. Quickest first win.</div>`;
    }
    return `<div class="small">${debts.length} ${debts.length === 1 ? "debt" : "debts"}, about ${money(spSum(debts, x => x.amt))} in all. ${hi.length ? "The kinds that often charge 8% or more usually go first: " + esc(hi.join(", ")) + "." : "None of these is usually the costly kind (8% or more)."}</div>`;
  }
  if (L === "A")
    return `<div class="small">Cash about ${money(d.cash)}: about ${(Math.round((d.cash / Math.max(1, c.spend)) * 10) / 10).toLocaleString()} months of spending. Invested about ${money(c.inv || 0)}.</div>`;
  if (L === "I")
    return `<div class="small">About ${money(c.take)} a month comes in, from ${esc((c.incs || []).map(x => x.k.toLowerCase()).join(", ") || "your work")}. ${c.steady === "Steady" ? "About the same each month." : "It moves around, so a cushion does more work for you."}</div>`;
  if (L === "T") {
    const n = knNet(c);
    return `<div class="small">About ${Math.round((1 - n.f) * 100)}% comes off the top${n.known ? "" : ", a common share for now"}. Your match: ${esc(c.match === "yes" ? "you get all of it" : c.match === "no match offered" ? "none offered" : "there may be more to get")}. Tax-friendly saving: ${esc(c.tax === "yes" ? "the most allowed" : c.tax === "some" ? "some" : "not yet")}.</div>`;
  }
  const f = spFifty(c),
    big = f.groups[0];
  return (
    `<div class="tile stack spfifty" style="gap:6px"><b class="small">Where your money goes, next to the 50/30/20 guide</b><div class="tiny muted">Each group, and its share of what comes in.</div>` +
    f.groups
      .map(
        g =>
          `<div class="row between small"><span>${esc(g.k)}</span><span>${money(g.amt)} · ${spPct(g.pct)}</span></div>`
      )
      .join("") +
    `<div class="small">Needs (home, food, getting around, bills): <b>${spPct(f.pn)}</b>. A common guide is about 50%.</div><div class="small">Wants (fun and everything else): <b>${spPct(f.pw)}</b>. A common guide is about 30%.</div><div class="small">Left to save: <b>${spPct(f.ps)}</b>. A common guide is about 20%.</div>` +
    (big
      ? `<div class="small"><b>One takeaway:</b> ${esc(big.k)} is your biggest group, ${money(big.amt)} a month. It is the one where a small change moves the most.</div>`
      : "") +
    mathBox([
      "Each share: the group ÷ take-home pay.",
      "Left to save: take-home pay less needs less wants.",
      "50/30/20 is a common rule of thumb, not a grade.",
    ]) +
    `</div>`
  );
}
function spLevelSheet(w) {
  const r = w.sp.r,
    R = SP_ROUNDS[r],
    nx = SP_ROUNDS[r + 1],
    P = spPreview(w),
    why = nx ? spWhy(w, nx) : null;
  return (
    spTop(w, spLastPage(w, R), true) +
    `<div class="levelup spdone"><div class="spburst" aria-hidden="true">✓</div><h2>${esc(R.n)} ✓, ${nx ? "now " + esc(nx.n) : "your first plan is next"}</h2><div class="small" data-fid="sp:next">${nx ? esc(why ? "Next: your " + nx.n.toLowerCase() + ". " + why : nx.icon + " " + nx.one) : "A route from here to your next stops."}</div></div>` +
    `<div class="tiny muted">What you put in. Tap a line to change it.</div>` +
    spChecklistHtml(w, r, true) +
    spCoach(R.L, P.c, P.d) +
    `<button class="primary wide go" data-a="spgo">${nx ? "Next: " + esc(nx.n) : "Next: your first plan"}</button><button class="ghost wide" data-a="spstop">Stop here, I'll come back</button>` +
    /* The fast finish is back (Eli, 2026-12-13): after the first letter, a player can finish with typical numbers. */
    (nx && r >= 1 && w.mode !== "edit"
      ? `<button class="ghost wide slim" data-a="speedfin">Finish now with typical numbers</button><div class="tiny muted">The rounds you skip use typical numbers, each marked Guess. Their questions go on your Next Steps.</div>`
      : "")
  );
}
/* Part of setupSheet() in ui.js. The screens between the rounds, or null for a page of questions. */
function spSetupSheet(w) {
  if (!spOn(w)) return null;
  try {
    if (spBeatOn(w)) {
      const b = spBeatSheet(w);
      if (b) return b;
    }
    if (w.sp && w.sp.at === "reveal") return spRevealSheet(w);
    if (w.sp && w.sp.at === "level") return spLevelSheet(w);
  } catch (e) {
    report(e, "spiral.js: spSetupSheet");
  }
  return null;
}
/* YOUR FIRST PLAN, after the fifth round, written as a route. */
function spPlanOpen(c) {
  try {
    W = { kind: "firstplan" };
    sheet(spPlanSheet);
    spUpSoon();
    return true;
  } catch (e) {
    report(e, "spiral.js: spPlanOpen");
    return false;
  }
}
function spLeg(label, s) {
  return `<div class="tile spleg"><div class="tiny muted">${label}</div><div class="row between" style="gap:8px"><b>${esc(s.n)}</b><span class="small">${esc(spStopWhen(s))}</span></div><div class="small">${esc(s.gate)}</div></div>`;
}
function spPlanSheet() {
  const c = C(),
    P = spPlan(c),
    dest = P.dest;
  /* Your route, stop by stop: the destination, the stops with their dates, what the date depends on. Inside the
     payoff reveal of results.js, collapsed. */
  const route =
    (dest
      ? `<div class="small"><b>Destination: ${esc(dest.n)}</b>, ${esc(spStopWhen(dest))}. ${esc(dest.gate)}.</div>`
      : `<div class="small"><b>Past every stop</b></div>`) +
    spRouteStrip(c, P.d, P.rt, null).replace("Your route starts here", "Your route") +
    (P.rt.left <= 0
      ? `<div class="banner small">Recalculating route: right now about ${money(-P.rt.left)} more goes out than comes in. The first stop is finding that room.<button class="ghost wide slim" style="margin-top:8px" data-a="csp">See where it goes</button></div>`
      : "") +
    P.legs.map((s, k) => spLeg(k === 0 ? "Next stop" : s.i === 8 || k === 2 ? "Ultimately" : "Then", s)).join("") +
    (P.deps.length
      ? `<b class="small">It depends on</b><div class="stack" style="gap:6px">${P.deps.map(x => `<div class="tile row between" style="gap:8px"><span class="small"><b>${esc(x.n)}</b><div class="tiny muted">${x.months === Infinity ? "Could decide whether there is a date at all" : x.months >= 1 ? "Could move your date by about " + rcSpan(x.months) : "Barely moves your date"}${x.dollars && typeof fqDollars === "function" ? ", and your money a year from now by " + esc(fqDollars(x.dollars)) : ""}</div></span><button class="ghost slim" data-a="sharp" data-v="${x.k}">Sharpen</button></div>`).join("")}</div>`
      : "") +
    (typeof fqDependsRest === "function" ? fqDependsRest(c) : "") /* fewer.js: the inputs that move little */ +
    mathBox([
      "Each date: the money left each month (take-home pay less spending) goes to one stop at a time, in the order of the route.",
      "$1,000 cushion: what is missing ÷ the money left each month.",
      "Costly debt: each debt at its payment, with the money left each month on top, in the order of your debt plan.",
      "Full emergency fund: (your age ÷ 5) months of spending, less the cash you have, from the money left each month and the payments of the debts that are gone.",
      runDebtWords(c),
      "It depends on: each Guess or Close number at the low and the high end of its range, read as your money a year from now (net worth + 12 × money left each month). The ones that move it most come first, until they cover 80% of what could move. For each, the date with the number a fifth smaller and a fifth bigger.",
    ]);
  /* results.js: the payoff reveal (the lead number, the five result cards, "Start my first win") */
  if (typeof rsRevealBody === "function")
    return (
      head("Here's where you stand", "Here's where you stand") +
      rsRevealBody(c, route) +
      (typeof fqTapsNote === "function" ? fqTapsNote(c) : "") /* fewer.js: the taps of setup, a plain fact */
    );
  return (
    head("Your first plan", "Your first plan") +
    route +
    `<button class="primary wide go" data-a="spplan2">Next: two quick taps</button>`
  );
}
kitScreen(
  "firstplan",
  "Here's where you stand",
  "Your results from setup: the lead number, five result cards, and your route one tap away.",
  "Greyed numbers are typical for people like you until you put in yours."
);
Object.assign(ACT, {
  spnext: () => {
    if (!W || !W.sp) return;
    W.sp.at = "level";
    drawSheet();
    spUpSoon();
  },
  spgo: () => {
    const w = W;
    if (!w || !w.sp) return;
    const r = w.sp.r,
      nx = SP_ROUNDS[r + 1];
    w.sp = null;
    if (!nx) {
      finishSetup();
      return;
    }
    w.step = nx.pages[0];
    w.err = false;
    if (w.sm) w.sm.open = null;
    drawSheet();
    spUpSoon();
  },
  spstop: () => {
    if (typeof closeSheet === "function") closeSheet();
  },
  spline: t => {
    const w = W;
    if (!w || w.kind !== "setup") return;
    w.sp = null;
    w.spBeat = null;
    w.step = +t.dataset.v;
    const k = t.dataset.k,
      s = smState(w);
    if (k) {
      s.open = k;
      s.md[k] = false;
    }
    drawSheet();
    spUpSoon();
  },
  spplan2: () => {
    const c = C();
    elStore(c).planSeen = todayISO();
    save();
    W = { kind: "elem", i: 2, plan: true };
    sheet(elSheet);
    spUpSoon();
  },
});
