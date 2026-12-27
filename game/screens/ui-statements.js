/* ============================================================================
   SLAM the Game: screens/ui-statements.js
   PURPOSE     Version 10: statements, the role model and the rival, a Home that the player
               can rearrange, seasonal lists, and themed tracks.
   OUTPUT      10 functions. Names: TRACK_IDS, TRACK_T, trackN, DASH, DASH_HIDE, dashOff,
               dashOrder, ds, dashSheet, todayExtras, stRow, statementSheet, statementsCard,
               rivalCard.
   DEPENDS ON  screens/ui.js and the files before it. This file was a part of screens/ui.js
               until 2026-12-11: the browser loads it right after, in the old order, so each
               name is found as before.
   RULES       The same rules as screens/ui.js.
   ========================================================================= */
/* ---------- v10: statements, role model and rival, rearrangeable Home, seasonal lists, themed tracks ---------- */
const TRACK_IDS = [
  "main-path",
  "portfolio-design",
  "tax-strategy",
  "real-estate",
  "income-career",
  "side-hustles",
  "entrepreneurship",
  "credit-cards",
  "deals-smart-buying",
  "cash-safety-net",
  "debt-leverage",
  "alternatives-speculation",
  "insurance-protection",
  "geo-arbitrage-location",
  "health-longevity",
  "family-generational-wealth",
  "withdrawal-decumulation",
  "knowledge",
  "financial-ops-tooling",
  "money-psychology",
  "time-capital",
  "social-capital",
  "pre-retirement-design",
  "storms-windfalls",
  "the-long-game",
];
const TRACK_T = {
  fae: [
    "The Growing Grove",
    "The Weaver's Loom",
    "Keeping the Tithe Small",
    "Hearth and Holdings",
    "Rising at Court",
    "Moonlight Trades",
    "A Court of Your Own",
    "Favors and Tokens",
    "The Clever Market",
    "The Hidden Spring",
    "Breaking Bargains",
    "Wild Magic",
    "Wards and Charms",
    "Choosing Your Realm",
    "The Body's Keeping",
    "Bloodline and Hearth",
    "Harvest Seasons",
    "The Library",
    "The Steward's Ledger",
    "The Mirror Within",
    "The Hourglass",
    "Allies and Kin",
    "The Next Season",
    "Tempests and Treasure",
    "The Long Road",
  ],
  coven: [
    "The Slow Feed",
    "The Collection",
    "Keeping the Taxman Out",
    "Estates and Manors",
    "Rising in the House",
    "Night Work",
    "A House of Your Own",
    "Marks of Trust",
    "The Shrewd Purchase",
    "The Blood Reserve",
    "Breaking Chains",
    "Dangerous Games",
    "Protections",
    "Choosing Your Haunt",
    "The Undying Body",
    "Bloodline",
    "Living on the Vault",
    "Old Knowledge",
    "The Ledger",
    "The Mind's Hunger",
    "Eternity's Hours",
    "The Coven",
    "After the Long Night",
    "Storms and Fortunes",
    "Forever",
  ],
  tabletop: [
    "Main Quest: Investing",
    "Party Composition",
    "Outwitting the Tax Collector",
    "Strongholds",
    "Class Leveling",
    "Side Quests",
    "Founding a Guild",
    "Reputation and Tokens",
    "The Bazaar",
    "The Potion Stash",
    "Slaying Debt",
    "The Wild Magic Table",
    "Armor and Wards",
    "Choosing Your Map",
    "Constitution",
    "The Family Campaign",
    "Living off the Hoard",
    "The Wizard's Library",
    "Inventory Management",
    "Wisdom Saves",
    "Action Economy",
    "The Party",
    "The Epilogue",
    "Random Encounters",
    "The Long Campaign",
  ],
  north: [
    "The Growing Herd",
    "Balancing the Storehouse",
    "The King's Due",
    "Land and Hall",
    "Rising in the Hold",
    "Winter Crafts",
    "Your Own Longship",
    "Name and Oath",
    "The Trading Post",
    "The Winter Store",
    "Burning Debts",
    "Raids and Gambles",
    "The Shield Wall",
    "Choosing Your Shore",
    "Body of Iron",
    "Kin and Bloodline",
    "Living off the Store",
    "Runes and Lore",
    "The Steward's Tally",
    "The Inner Hearth",
    "Daylight Hours",
    "Shield-Kin",
    "The Next Season",
    "Storms and Spoils",
    "The Long Saga",
  ],
};
function trackN(t) {
  const plain = SKILLS[t]["name"],
    th = TRACK_T[VC()],
    i = TRACK_IDS.indexOf(t);
  return th && i >= 0 ? th[i] + " · " + plain : plain;
}
/* Home sections the player can reorder or hide */
const DASH = [
  ["path", "Your path"],
  ["era", "Your era"],
  ["free", "Free to spend"],
  ["tiles", "Since you started, and this month"],
  ["bars", "Runway and protection"],
  ["watch", "Watch out for"],
  ["going", "Going for you"],
  ["levels", "Levels by area"],
  ["house", "Your household"],
  ["unfinished", "Unfinished business"],
  ["camp", "Your camp (the layer strip)"],
  ["ask", "The four Ask buttons"],
];
/* Parts of Home that start hidden. They live in the Quest Log (questlog.js); Rearrange Home can show them. */
const DASH_HIDE = { path: 1, camp: 1, ask: 1 };
/* Is a part of Home hidden? The choice of the player, else the default. */
function dashOff(id) {
  const o = G.dash && G.dash.off && G.dash.off[id];
  return o != null ? !!o : !!DASH_HIDE[id];
}
function dashOrder() {
  const o = ((G.dash && G.dash.order) || []).filter(k => DASH.some(x => x[0] === k));
  DASH.forEach(x => {
    if (!o.includes(x[0])) o.push(x[0]);
  });
  return o;
}
function ds(id, hide) {
  const i = dashOrder().indexOf(id),
    off = hide || dashOff(id);
  return `data-sec="${id}" style="order:${10 + i}${off ? ";display:none" : ""}"`;
}
function dashSheet() {
  const o = dashOrder(),
    off = {};
  o.forEach(k => (off[k] = dashOff(k)));
  return (
    head("Home", "Arrange Home") +
    `<div class="small muted">Move things up or down, or hide what you don't use. Your next step always stays on top.</div>${typeof dashSheetCards === "function" ? dashSheetCards() /* arrange.js: the cards under Your next win, and the modes */ : ""}<div class="stack">${o.map((k, i) => `<div class="tile row between" style="${off[k] ? "opacity:.5" : ""}"><b class="small">${DASH.find(x => x[0] === k)[1]}</b><span class="row"><button class="ghost slim" data-a="dashmv" data-k="${k}" data-v="-1" ${i === 0 ? "disabled" : ""}>Up</button><button class="ghost slim" data-a="dashmv" data-k="${k}" data-v="1" ${i === o.length - 1 ? "disabled" : ""}>Down</button><button class="ghost slim" data-a="dashtog" data-k="${k}">${off[k] ? "Show" : "Hide"}</button></span></div>`).join("")}</div><button class="ghost wide" data-a="dashreset">Put it back the way it was</button>`
  );
}
/* extra Today items: seasonal lists and the monthly investment check-in */
function todayExtras(c, t) {
  const out = seasonItems(c, t).map(x => ({ id: x.id, t: x.t, d: x.s + " · " + x.d, a: "sdone", l: "Done" }));
  if (invDue(c, t))
    out.push({
      id: "inv",
      t: "Update your investment balances",
      d: "Once a month. The game can't look up prices, so open your accounts and enter what each one is worth today.",
      a: "invupd",
      l: "Update now",
    });
  let o = out;
  if (typeof todayExtrasCare === "function")
    o = todayExtrasCare(c, t, o); /* careq.js: the health and insurance quests */
  if (typeof todayExtrasWire === "function") o = todayExtrasWire(c, t, o); /* goalwire.js: a check-in that is due */
  return o;
}
/* statements */
function stRow(a, b, cls) {
  return `<div class="row between small"><span>${a}</span><b class="${cls || ""}">${b}</b></div>`;
}
function statementSheet(kind, ym) {
  const c = C(),
    d = D,
    t = todayISO(),
    cash = rsum(c.cashes);
  ym = ym || t.slice(0, 7);
  let b = "";
  if (kind === "nw") {
    const base = c.base || c.hist[0];
    b = `<div class="tile stack" style="gap:4px"><div class="eyebrow">What you have</div>${c.cashes.map(x => stRow(esc(x.k), money(x.amt), x.s ? "" : "guess")).join("")}${c.invs.map(x => stRow(esc(x.k), money(x.amt), x.s ? "" : "guess")).join("")}${stRow("<b>Total you have</b>", money(cash + c.inv))}${balKnown(c, "cash") ? "" : `<div class="small muted">Your cash is not known yet, so it is not in this total.</div>`}</div>
  <div class="tile stack" style="gap:4px"><div class="eyebrow">What you owe</div>${c.debts.length ? c.debts.map(x => stRow(esc(x.k) + (x.rate != null && x.rate > 0 ? " · " + x.rate + "%" : ""), money(x.amt), x.s ? "" : "guess")).join("") : `<div class="small muted">${balKnown(c, "debt") ? "Nothing." : BAL_OPEN + "."}</div>`}${stRow("<b>Total you owe</b>", balTxt(c, "debt", c.debt))}</div>
  <div class="tile">${stRow("<b>What you have, minus what you owe</b>", `<span class="big">${money(d.nw)}</span>`)}${base ? `<div class="tiny muted" style="margin-top:4px">On ${nice(base.d)} it was ${money(base.nw)}. That's a change of ${signed(Math.round(d.nw - base.nw))}.</div>` : ""}</div><div class="tiny muted">Faded numbers are guesses that aren't exact yet yet.</div>`;
  } else if (kind === "cf") {
    const ms = c.moves.filter(m => m.d.slice(0, 7) === ym),
      grp = (f, key) => {
        const o = {};
        ms.filter(f).forEach(m => {
          const k = key(m) || "Other";
          o[k] = (o[k] || 0) + m.amt;
        });
        return o;
      },
      inn = grp(
        m => m.t === "in" || m.t === "extra",
        m => m.src
      ),
      out = grp(
        m => m.t === "out" || m.t === "cost",
        m => m.cat
      ),
      pay = grp(
        m => m.t === "pay" || m.t === "paid",
        m => m.k
      ),
      mv = grp(
        m => m.t === "xfer" || m.t === "saved",
        m => m.k
      ),
      sum = o => Object.keys(o).reduce((a, k) => a + o[k], 0),
      blk = (title, o, sign) =>
        `<div class="tile stack" style="gap:4px"><div class="eyebrow">${title}</div>${
          Object.keys(o).length
            ? Object.keys(o)
                .map(k => stRow(esc(k), sign + money(o[k])))
                .join("")
            : `<div class="small muted">Nothing logged.</div>`
        }${stRow("<b>Total</b>", sign + money(sum(o)))}</div>`;
    const pm = (() => {
        const dd = parseISO(ym + "-01");
        dd.setMonth(dd.getMonth() - 1);
        return iso(dd).slice(0, 7);
      })(),
      cur = t.slice(0, 7);
    b =
      `<div class="chips">${[
        cur,
        (() => {
          const dd = parseISO(cur + "-01");
          dd.setMonth(dd.getMonth() - 1);
          return iso(dd).slice(0, 7);
        })(),
      ]
        .map(
          (m, i) =>
            `<button class="chip ${ym === m ? "on" : ""}" data-a="stmt" data-v="cf" data-k="${m}">${i === 0 ? "This month" : "Last month"}</button>`
        )
        .join("")}</div>` +
      blk("Money in", inn, "+") +
      blk("Money out", out, "-") +
      blk("Paid on debt", pay, "-") +
      blk("Moved between your accounts", mv, "") +
      `<div class="tile">${stRow("<b>In, minus out and debt payments</b>", `<span class="big">${signed(sum(inn) - sum(out) - sum(pay))}</span>`)}</div><div class="tiny muted">Built from what you logged with the Log money button. ${ms.length} entries.</div>`;
  } else {
    const tot = c.inv;
    b = c.invs.length
      ? `<div class="tile stack" style="gap:6px"><div class="eyebrow">Your investments</div>${c.invs.map(x => `<div><div class="row between small"><span>${esc(x.k)}</span><b class="${x.s ? "" : "guess"}">${money(x.amt)}</b></div>${bar(tot ? (x.amt / tot) * 100 : 0)}<div class="tiny muted">${tot ? Math.round((x.amt / tot) * 100) : 0}% of your investments</div></div>`).join("")}${stRow("<b>Total</b>", money(tot))}</div><div class="tile small">${c.invUpd ? "Balances last updated " + nice(c.invUpd) + "." : "Balances haven't been updated yet."} The game can't look up live prices, so it asks you to update these once a month.<button class="ghost wide" style="margin-top:8px" data-a="invupd">Update balances now</button></div><div class="tile small">Put in this month: <b>${money(c.moves.filter(m => m.d.slice(0, 7) === t.slice(0, 7) && (m.t === "xfer" || m.t === "in" || m.t === "saved") && c.invs.some(x => x.k === m.k)).reduce((a, m) => a + m.amt, 0))}</b></div>`
      : `<div class="banner small">No investment accounts listed yet. Add one under Money.</div>`;
  }
  return (
    head("Statement", kind === "nw" ? "What you have and what you owe" : kind === "cf" ? "Cash flow" : "Investments") +
    `<div class="tiny muted">${kind === "cf" ? "" : "As of " + nice(t)}</div>` +
    b
  );
}
function statementsCard() {
  return `<div class="card"><h3>Statements</h3><div class="small muted">The same three reports a business keeps, for your own money.</div><div class="stack" style="margin-top:8px">${[
    ["nw", "What you have and what you owe", "Also called a net worth statement"],
    ["cf", "Cash flow", "Money in and money out, by month"],
    ["inv", "Investments", "What you hold and how it's split"],
  ]
    .map(
      x =>
        `<button class="rowbtn" data-a="stmt" data-v="${x[0]}"><span>${x[1]}<div class="tiny muted">${x[2]}</div></span><span class="caret"><i class=chev aria-hidden=true></i></span></button>`
    )
    .join("")}</div></div>`;
}
/* role model and rival */
function rivalCard(c, d) {
  const t = todayISO(),
    rm = roleModel(c),
    key = c.rival || "normal",
    rs = rivalState(c, d, t, key),
    bm = bestMove(c, d, t);
  return `<div class="card"><div class="row between"><h3>Role model and rival</h3></div><div class="tile" style="margin-top:8px"><div class="eyebrow">Role model · someone to aim at</div><div class="small" style="margin-top:4px">Someone your age who did every step on time since 22 would have about <b>${money(rm.nw)}</b> saved and ${rm.cushion} months of cushion. Nobody is this person. It's a direction, not a score.</div>${bm && bm.title ? `<div class="small" style="margin-top:6px">The next thing they'd do that you haven't: <b>${esc(bm.title)}</b></div>` : ""}</div>
 <div class="tile" style="margin-top:8px"><div class="eyebrow">Rival · someone you can catch</div><div class="small" style="margin-top:4px">Someone who started the same day you did, from the same spot: a made-up person or a typical path, never a real one. Pick how hard.</div><div class="chips" style="margin-top:6px">${Object.keys(
   RIVALS
 )
   .map(k => `<button class="chip ${key === k ? "on" : ""}" data-a="rival" data-v="${k}">${RIVALS[k].n}</button>`)
   .join("")}</div><div class="small" style="margin-top:6px"><b>${rs.R.n}.</b> ${rs.R.d}</div>
 ${c.placed || G.demo ? `<div class="grid2" style="margin-top:8px"><div class="tile"><div class="tiny muted">You, in ${rs.days} day${rs.days === 1 ? "" : "s"}</div><div class="big">${signed(rs.you)}</div></div><div class="tile"><div class="tiny muted">${rs.R.n.split(" ")[1]}</div><div class="big">${signed(rs.them)}</div></div></div><div class="small" style="margin-top:6px">${rs.days < 7 ? "It's early. Check back in a week or two." : rs.gap >= 0 ? "You're ahead by " + money(rs.gap) + "." : "Recalculating: " + money(-rs.gap) + " to close. One good month closes most of that."}</div>` : `<div class="tiny muted" style="margin-top:6px">The race starts once your numbers are close.</div>`}</div>${typeof rivalPastPart === "function" && (c.placed || G.demo) ? rivalPastPart(c, d) : "" /* feel.js: past you */}</div>`;
}
Object.assign(ACT, {
  stmt: t => {
    const k = t.dataset.v,
      ym = t.dataset.k;
    W = null;
    sheet(() => statementSheet(k, ym));
  },
  invupd: () => {
    const c = C();
    c.invUpd = todayISO();
    save();
    closeSheet();
    render();
    if (c.invs.length) openSharp("inv");
  },
  sdone: t => {
    const c = C();
    c.season[t.dataset.v] = true;
    save();
    render();
  },
  rival: t => {
    C().rival = t.dataset.v;
    save();
    render();
  },
  dash: () => {
    W = null;
    sheet(dashSheet);
  },
  dashmv: t => {
    const o = dashOrder(),
      k = t.dataset.k,
      i = o.indexOf(k),
      j = i + +t.dataset.v;
    if (j < 0 || j >= o.length) return;
    o.splice(i, 1);
    o.splice(j, 0, k);
    G.dash = Object.assign({ off: {} }, G.dash, { order: o });
    save();
    render();
    drawSheet();
  },
  dashtog: t => {
    G.dash = Object.assign({ order: dashOrder(), off: {} }, G.dash);
    G.dash.off = Object.assign({}, G.dash.off);
    G.dash.off[t.dataset.k] = !dashOff(t.dataset.k);
    save();
    render();
    drawSheet();
  },
  dashreset: () => {
    delete G.dash;
    if (typeof arrReset === "function") arrReset(C());
    save();
    render();
    drawSheet();
  },
});
