/* ============================================================================
   SLAM the Game: features/wins.js
   PURPOSE     Small wins: the under-$100 fixes, batched (run SLAM-GAME-ALL-1, order item 4). The list of
               Quick wins is the same for each person. This sheet picks the fixes of that list that the
               game can see fit this person, says why in the person's own answers, and puts a few of them
               in one batch for one sitting. Each fix has the tool of the game that helps with it.
   INPUT       The profile: the answers the fixes are seen from (cover, accounts, debts, work, spending),
               c.x.fw.wins (the ticks and the amounts of Quick wins: the same ones, not a copy),
               c.x.sw = { at: "YYYY-MM-DD", ids: [...] } (the batch of that day). Old saves have none of
               it. The open sheet (W.kind): smallwins.
   OUTPUT      Functions: swSeen, swPick, swOf, swSheet, swHomeCard, swBook. Actions (ACT): smallwins,
               swnew. The ticks and the amounts use the actions of Quick wins (fwwin, fwsave). Menu:
               "Small wins: one sitting". A card for Home (ARR_MORE of arrange.js).
   DEPENDS ON  core/frameworks.js (FW_WINS, FW_WIN_SAVES, fwWins: the list, the amounts to tap and the
               sum), features/canon.js (fwX, the actions fwwin and fwsave), core/engine.js (isEmployee,
               money, todayISO), screens/ui.js, screens/dash.js (dkSec), features/kit.js,
               features/book.js.
   RULES       The names of the fixes, the amounts and the sum are those of Quick wins: this file writes
               none of them again. An amount is the player's own tap; with no tap the sheet says "not
               known yet", never zero. A fix that the game cannot see a reason for is still offered, last,
               and says so. No fix is a must, and nothing says the player was late.
   ========================================================================= */
/* How many fixes go in one batch. */
const SW_SIZE = 5;
/* WHAT THE GAME CAN SEE, for each fix of FW_WINS: (c) -> the reason in the player's own answers, or "" when
   the game sees none; and the tool of the game for it: [action, value, the words on the button]. */
const SW_SEE = {
  insure: [
    c =>
      c.prot && (c.prot.car === "Yes" || c.prot.renters === "Yes")
        ? "You said you have " +
          [c.prot.car === "Yes" ? "car insurance" : "", c.prot.renters === "Yes" ? "renters or home insurance" : ""]
            .filter(Boolean)
            .join(" and ") +
          "."
        : "",
    ["cover", "", "Insurance needs"],
  ],
  phone: [c => swLine(c, /bill|subscription|phone/i), ["sharp", "spend", "Money going out"]],
  net: [c => swLine(c, /bill|subscription|internet/i), ["sharp", "spend", "Money going out"]],
  subs: [c => swLine(c, /bill|subscription/i), ["sharp", "spend", "Money going out"]],
  hysa: [
    c => {
      const x = (c.cashes || []).find(y => /Savings/.test(y.k) && y.hy !== "Yes");
      return x ? "Your " + x.k.toLowerCase() + " is not marked as high-yield." : "";
    },
    ["sharp", "cash", "Cash you can reach"],
  ],
  apr: [
    c => {
      const x = (c.debts || []).find(y => y.amt > 0 && y.high);
      return x ? "You have a balance on " + x.k.toLowerCase() + ", a high-interest debt." : "";
    },
    ["owed", "", "What each debt costs you"],
  ],
  auto: [
    c => (c.payKnown ? "The game knows your payday, so a transfer can be set for that day." : ""),
    ["months", "", "Money calendar"],
  ],
  match: [
    c =>
      isEmployee(c) && !(c.sharp && c.sharp.match)
        ? "You work for an employer, and the match is still a guess here."
        : "",
    ["sharp", "match", "Your job's match"],
  ],
  w4: [
    c => (isEmployee(c) ? "You work for an employer, so a W-4 sets what comes out of each paycheck." : ""),
    ["taxv", "", "Your tax view"],
  ],
  fees: [
    c => ((c.invs || []).length ? "You have investments, and each fund has a yearly fee." : ""),
    ["mix", "", "Investment mix and fees"],
  ],
  sell: [() => "", ["fwwins", "", "Quick wins"]],
  library: [() => "", ["fwwins", "", "Quick wins"]],
};
/* The reason from a spending line: the first line whose name fits and that has an amount. */
function swLine(c, re) {
  const x = (c.spends || []).find(y => y && re.test(y.k || "") && y.amt > 0);
  return x ? "Your spending has a line for " + x.k.toLowerCase() + ": " + money(x.amt) + " a month." : "";
}
/* EACH FIX of Quick wins with what the game sees: { id, n, why, seen, tool, done, save }. */
function swSeen(c) {
  const w = (c.x && c.x.fw && c.x.fw.wins) || {};
  return FW_WINS.map(([id, n]) => {
    const S = SW_SEE[id] || [() => "", ["fwwins", "", "Quick wins"]];
    let why = "";
    try {
      why = S[0](c) || "";
    } catch (e) {
      report(e, "wins.js: swSeen");
    }
    return {
      id,
      n,
      why,
      seen: !!why,
      tool: typeof ACT[S[1][0]] === "function" ? S[1] : ["fwwins", "", "Quick wins"],
      done: !!(w[id] && w[id].done),
      save: w[id] && w[id].save != null ? w[id].save : null,
    };
  });
}
/* A NEW BATCH: the open fixes the game can see first, then the other open ones, up to SW_SIZE. */
function swPick(c) {
  const open = swSeen(c).filter(x => !x.done);
  return open
    .filter(x => x.seen)
    .concat(open.filter(x => !x.seen))
    .slice(0, SW_SIZE)
    .map(x => x.id);
}
/* THE BATCH OF TODAY: the kept one when it is of today, else a new pick (not kept until the sheet opens).
   T is fwWins on the fixes of the batch only, so the sum is the one of Quick wins. */
function swOf(c, today) {
  today = today || todayISO();
  const all = swSeen(c),
    K = c.x && c.x.sw,
    kept = !!(K && K.at === today && Array.isArray(K.ids)),
    ids = (kept ? K.ids : swPick(c)).filter(id => all.some(x => x.id === id)),
    batch = ids.map(id => all.find(x => x.id === id)),
    w = (c.x && c.x.fw && c.x.fw.wins) || {},
    mine = {};
  ids.forEach(id => {
    if (w[id]) mine[id] = w[id];
  });
  const T = fwWins(mine, null);
  return {
    today,
    kept,
    batch,
    all,
    done: T.done,
    of: batch.length,
    unpriced: T.unpriced,
    /* the amounts are known only for the ticked fixes that have a tap */
    month: T.done - T.unpriced > 0 ? T.month : null,
    year: T.done - T.unpriced > 0 ? T.year : null,
    openAll: all.filter(x => !x.done).length,
    seenOpen: all.filter(x => !x.done && x.seen).length,
    top: Math.max.apply(null, FW_WIN_SAVES),
  };
}
function swSheet() {
  const c = C(),
    S = swOf(c);
  return (
    head("Quick wins", "Small wins: one sitting") +
    `<div class="small muted">A short batch of small fixes, picked from Quick wins by what the game can see about you. Each is small: the amounts to tap stop at ${money(S.top)} a month. Do what you like in one sitting, and tick it.</div>` +
    (S.of
      ? `<div class="card stack" style="gap:4px" data-fid="sw:sum"><div class="small"><b>${S.done} of ${S.of} done in this batch.</b></div><div class="small">Saved a month: ${S.month != null ? `<b>${money(S.month)}</b>, ${money(S.year)} a year` : `<b>not known yet</b>`}${S.unpriced ? `. ${S.unpriced} done with no amount: tap what each saved.` : "."}</div></div>` +
        `<div class="stack" style="gap:8px" data-fid="sw:list">${S.batch
          .map(
            x =>
              `<div class="card stack" style="gap:6px" data-win="${x.id}"><b class="small">${esc(x.n)}</b><div class="tiny muted">${x.seen ? esc(x.why) : "The game sees no reason of yours for this one. It is here because it is open on the list."}</div><div class="row" style="gap:8px;flex-wrap:wrap"><button class="${x.done ? "ghost" : "btn"} slim" data-a="fwwin" data-v="${x.id}" aria-pressed="${x.done}" style="min-height:44px">${x.done ? "Done ✓ (tap to undo)" : "Mark done"}</button><button class="ghost slim" data-a="${x.tool[0]}"${x.tool[1] ? ` data-v="${x.tool[1]}"` : ""} style="min-height:44px">Open: ${esc(x.tool[2])}</button></div>${
                x.done
                  ? `<div class="chips" style="flex-wrap:wrap">${FW_WIN_SAVES.map(v => `<button class="chip sm ${x.save === v ? "on" : ""}" data-a="fwsave" data-k="${x.id}" data-v="${v}" aria-pressed="${x.save === v}">${v ? money(v) + " a month" : "Nothing"}</button>`).join("")}</div>`
                  : ""
              }</div>`
          )
          .join("")}</div>`
      : `<div class="card small" data-fid="sw:none">Each fix on the list of Quick wins is ticked. There is no batch to do.</div>`) +
    `<div class="row" style="gap:8px;flex-wrap:wrap">${S.openAll > 0 ? `<button class="ghost slim" data-a="swnew" style="min-height:44px">A new batch</button>` : ""}<button class="ghost slim" data-a="fwwins" style="min-height:44px">The whole list of Quick wins</button></div>` +
    `<div class="tiny muted">${S.openAll} still open on the whole list. The game can see a reason of yours for ${S.seenOpen} of them.</div>` +
    mathBox([
      "Each amount is your own tap. Saved a month is the sum of the taps on the fixes of this batch.",
      "A year is that sum x 12.",
      "The batch: the open fixes the game can see a reason for, then the other open ones, up to " + SW_SIZE + ".",
      "The ticks are the ones of Quick wins: a tick here shows there too.",
    ]) +
    `<button class="ghost wide" data-a="close">Close</button>`
  );
}
/* The card for Home (arrange.js): the batch in one line, and the next open fix. */
function swHomeCard(c) {
  const S = swOf(c),
    next = S.batch.find(x => !x.done);
  return dkSec(
    "home-wins",
    "✅",
    "Small wins",
    "A short batch of small fixes for one sitting.",
    S.of ? S.done + " of " + S.of : "all ticked",
    (S.of
      ? `<div class="small">${next ? "Next: <b>" + esc(next.n) + "</b>" : "This batch is done."}</div><div class="small muted">Saved a month: ${S.month != null ? money(S.month) : "not known yet"}</div>`
      : `<div class="small muted">Each fix on the list of Quick wins is ticked.</div>`) +
      `<button class="ghost slim" data-a="smallwins" style="align-self:flex-start;min-height:44px">Open the batch</button>`
  );
}
if (typeof ARR_MORE !== "undefined" && !ARR_MORE.some(x => x.id === "wins"))
  ARR_MORE.push({
    id: "wins",
    title: "Small wins",
    one: "A short batch of small fixes.",
    card: c => swHomeCard(c),
  });
/* The rows of the spreadsheet of the plan: the batch of today. */
function swBook(c) {
  const S = swOf(c);
  if (!S.of) return { title: "Small wins: one sitting", rows: [] };
  return {
    title: "Small wins: one sitting",
    rows: S.batch
      .map(x => ({
        id: "sw_" + x.id,
        label: x.n + (x.done ? " (done)" : " (open)"),
        v: x.done && x.save != null ? x.save : "",
        note: x.done ? (x.save != null ? "Your tap, a month" : "No amount yet") : x.why,
      }))
      .concat(
        S.month != null
          ? [
              {
                id: "sw_month",
                label: "Saved a month, this batch",
                v: S.month,
                f:
                  "=" +
                  S.batch
                    .filter(x => x.done && x.save != null)
                    .map(x => "{sw_" + x.id + "}")
                    .join("+"),
              },
            ]
          : []
      ),
  };
}
if (typeof BOOK_PARTS !== "undefined" && BOOK_PARTS.indexOf(swBook) < 0) BOOK_PARTS.push(swBook);

kitScreen(
  "smallwins",
  "Small wins: one sitting",
  "A short batch of small fixes, picked by what the game can see about you.",
  "Tick each one you do, and tap what it saved."
);
Object.assign(ACT, {
  smallwins: () => {
    const c = C(),
      S = swOf(c);
    /* the batch of today is kept from the first look, so a ticked fix stays in it */
    if (!S.kept) {
      c.x = c.x || {};
      c.x.sw = { at: S.today, ids: S.batch.map(x => x.id) };
      save();
    }
    W = { kind: "smallwins", o: {} };
    sheet(swSheet);
  },
  swnew: () => {
    const c = C();
    c.x = c.x || {};
    c.x.sw = { at: todayISO(), ids: swPick(c) };
    save();
    if (SH) drawSheet();
  },
});
kitMenu("Small wins: one sitting", "smallwins", "A short batch of small fixes the game can see", "fwwins");
if (typeof MENU_GROUPS !== "undefined") {
  const grp = MENU_GROUPS.find(x => x[3].indexOf("fwwins") >= 0);
  if (grp && grp[3].indexOf("smallwins") < 0) grp[3].splice(grp[3].indexOf("fwwins") + 1, 0, "smallwins");
}
/* The sheet uses neither rate of the engine: the last line of Show the math is left out. */
if (typeof AS_NO_RATES !== "undefined") AS_NO_RATES.smallwins = true;
if (typeof MENU_WORDS !== "undefined")
  MENU_WORDS.smallwins = "small wins quick fixes batch one sitting under 100 easy list tick";
