/* ============================================================================
   SLAM the Game: screens/ui-month.js
   PURPOSE     The month round and the daily check: the sheet of the month, the feeling of
               the day, and the summary of the moves.
   OUTPUT      6 functions. Names: openMonth, finishMonth, FEELS, openDaily, dailySheet,
               moveRows, moveSummary.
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
    d.era < before.era ? "Setbacks happen. The way back is a Heroic comeback." : null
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
