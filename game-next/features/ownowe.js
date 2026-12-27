/* ============================================================================
   SLAM the Game: features/ownowe.js
   PURPOSE     What you own next to what you owe, as one picture (run SLAM-GAME-ALL-1, group 4). Two stacks
               on one scale: on the left each account and the home, on the right each debt and the home
               loan. The part of the taller stack that stands above the other one is the difference.
   INPUT       The profile through ledgWorth() (features/ledger.js: cash, investments, debts) and
               netWorthHome() (core/engine-lifeqs.js: the home and its loan, when the player gave them).
               The open sheet (W.kind): ownowe.
   OUTPUT      Functions: ooOf, ooPicture, ooSheet, ooBook. Action (ACT): ownowe. A part of a function in
               another file: ledgSheetOwnOwe (ledgSheet in features/ledger.js). Menu: "Own next to owe".
   DEPENDS ON  features/ledger.js, core/engine-lifeqs.js, screens/ui.js, features/kit.js, features/book.js.
   RULES       The two stacks have one scale, so their heights can be compared. The words under the picture
               have every number, so the picture is never the only way to read it. The home counts here and
               not in the game's net worth: the screen says so. A blank is "not known yet", never zero.
               No red, and no verdict on what is owed.
   ========================================================================= */
/* THE TWO STACKS: { own: [{ k, amt, g (cash, inv, home) }], owe: [{ k, amt, g (debt, loan) }], ownSum, oweSum,
   diff, game (the net worth on the other screens), home: true when the home is in, known }. */
function ooOf(c) {
  const N = ledgWorth(c),
    H = (c.x || {}).home,
    home = !!(H && H.val > 0),
    rows = (L, g) => L.filter(r => r.amt > 0).map(r => ({ k: r.k, amt: r.amt, g, guess: !r.s })),
    /* the numbers a new game starts from are not the player's answers: they are not in the picture */
    k = { cash: balKnown(c, "cash"), inv: balKnown(c, "inv"), debt: balKnown(c, "debt") },
    own = (k.cash ? rows(N.reach, "cash").concat(rows(N.held, "held")) : []).concat(k.inv ? rows(N.invs, "inv") : []),
    owe = k.debt ? rows(N.debts, "debt") : [];
  if (home) {
    own.push({ k: "Your home", amt: H.val, g: "home", guess: true });
    if (H.bal > 0) owe.push({ k: "Home loan", amt: H.bal, g: "loan", guess: true });
  }
  const sum = L => L.reduce((a, r) => a + r.amt, 0),
    ownSum = sum(own),
    oweSum = sum(owe);
  return {
    own,
    owe,
    ownSum,
    oweSum,
    /* what is not answered yet, in words, and what each side can say: null is "not known yet" */
    gaps: [k.cash ? "" : "your cash", k.inv ? "" : "your investments", k.debt ? "" : "your debts"].filter(Boolean),
    ownKnown: own.length > 0 || (k.cash && k.inv),
    oweKnown: owe.length > 0 || k.debt,
    diff: ownSum - oweSum,
    game: N.nw,
    held: N.heldSum,
    home,
    homeAsk: c.home === "Owning" && !home,
    known: own.length + owe.length > 0,
  };
}
const OO_TINT = { cash: 1, held: 0.45, inv: 0.75, home: 0.55, debt: 0.9, loan: 0.6 };
/* The picture: two stacks on one scale. A part with less than 7% of the height has no words inside it. */
function ooPicture(O) {
  if (!O.known) return "";
  const top = Math.max(O.ownSum, O.oweSum),
    HT = 220,
    X0 = [10, 175],
    BW = 155,
    y0 = 250,
    stack = (L, x, col) => {
      let y = y0;
      return L.map(r => {
        const h = (r.amt / top) * HT;
        y -= h;
        return (
          `<rect x="${x}" y="${y.toFixed(1)}" width="${BW}" height="${Math.max(0.8, h - 1.5).toFixed(1)}" rx="3" fill="var(--${col})" fill-opacity="${OO_TINT[r.g]}" stroke="var(--a3)" stroke-opacity=".5"></rect>` +
          (h >= HT * 0.07
            ? `<text x="${x + BW / 2}" y="${(y + h / 2 + 4).toFixed(1)}" text-anchor="middle" class="oot">${esc(r.k.length > 22 ? r.k.slice(0, 21) + "\u2026" : r.k)}</text>`
            : "")
        );
      }).join("");
    },
    lab = (x, t, v) =>
      `<text x="${x + BW / 2}" y="270" text-anchor="middle" class="ooh">${t}</text><text x="${x + BW / 2}" y="288" text-anchor="middle" class="oov">${v}</text>`,
    low = Math.min(O.ownSum, O.oweSum),
    ly = (y0 - (low / top) * HT).toFixed(1);
  return (
    `<svg class="oosvg" viewBox="0 0 340 296" role="img" aria-label="${esc(`What you own, ${O.ownKnown ? money(O.ownSum) : "not known yet"}, next to what you owe, ${O.oweKnown ? money(O.oweSum) : "not known yet"}, on one scale`)}">` +
    stack(O.own, X0[0], "a1") +
    stack(O.owe, X0[1], "n1") +
    `<line x1="4" x2="336" y1="${ly}" y2="${ly}" stroke="var(--muted)" stroke-dasharray="4 4" stroke-opacity=".55"></line>` +
    `<line x1="4" x2="336" y1="${y0}" y2="${y0}" stroke="var(--line)"></line>` +
    lab(X0[0], "You own", O.ownKnown ? money(O.ownSum) : "Not known yet") +
    lab(X0[1], "You owe", !O.oweKnown ? "Not known yet" : O.oweSum > 0 ? money(O.oweSum) : "Nothing here") +
    `</svg>`
  );
}
function ooWords(O) {
  if (O.gaps.length)
    return `The difference is not known yet: the game does not have ${O.gaps.length > 1 ? O.gaps.slice(0, -1).join(", ") + " and " + O.gaps[O.gaps.length - 1] : O.gaps[0]}.`;
  return O.diff >= 0
    ? `You own <b>${money(O.diff)}</b> more than you owe.`
    : `You owe <b>${money(-O.diff)}</b> more than you own. Each payment and each dollar saved moves the two closer.`;
}
function ooSheet() {
  const c = C(),
    O = ooOf(c),
    list = (t, L, sum, known, gap) =>
      `<div class="card stack" style="gap:6px"><div class="row between"><h3 style="margin:0">${t}</h3><b>${known ? money(sum) : "Not known yet"}</b></div>${L.length ? igRows(L.map(r => [esc(r.k) + (r.guess ? ` <span class="tiny muted">· guess</span>` : ""), money(r.amt)])) : `<div class="small muted">${known ? "Nothing here." : "Not known yet."}</div>`}${L.length && gap ? `<div class="small muted">Not known yet: ${gap}.</div>` : ""}</div>`,
    gap = L => O.gaps.filter(g => L.includes(g)).join(" and ");
  return (
    head("Money", "What you own next to what you owe") +
    (O.known
      ? `<div class="card stack" style="gap:8px" data-fid="oo:pic">${ooPicture(O)}<div class="small" style="text-align:center">${ooWords(O)}</div></div>` +
        `<div class="oogrid">${list("You own", O.own, O.ownSum, O.ownKnown, gap(["your cash", "your investments"]))}${list("You owe", O.owe, O.oweSum, O.oweKnown, "")}</div>` +
        (O.home || O.held
          ? `<div class="tile small" data-fid="oo:diff">This picture counts ${[O.home ? "your home and its loan" : "", O.held ? "cash you set aside" : ""].filter(Boolean).join(" and ")}. Net worth on the other screens leaves that out: there it is ${money(O.game)}.</div>`
          : "") +
        (O.homeAsk
          ? `<div class="tile small">You own your home. Its value is not known yet, so it is not in the picture.</div>`
          : "")
      : `<div class="tile small">What you own and what you owe are not known yet. Add your accounts and your debts, and the picture draws itself.</div>`) +
    `<button class="primary wide" data-a="ledger" data-v="worth">Open every line</button>` +
    mathBox([
      "Each stack is a sum of its lines. Both stacks have the same scale, so their heights can be compared.",
      O.gaps.length
        ? "The difference waits for the numbers that are not known yet."
        : "The difference: " +
          money(O.ownSum) +
          " - " +
          money(O.oweSum) +
          " = " +
          (O.diff < 0 ? "-" : "") +
          money(Math.abs(O.diff)) +
          ".",
      "A car and other things are not in the picture.",
    ]) +
    `<button class="ghost wide" data-a="close">Close</button>`
  );
}
/* Part of ledgSheet() in ledger.js, the tab Own and owe: the way to the picture. */
function ledgSheetOwnOwe() {
  return `<button class="ghost wide slim" data-a="ownowe" style="min-height:44px">See own next to owe as a picture</button>`;
}
function ooBook(c) {
  const O = ooOf(c);
  if (!O.home) return { title: "Own next to owe", rows: [] }; /* with no home, the sums are the rows of the ledger */
  return {
    title: "Own next to owe",
    rows: [
      { id: "oo_own", label: "What you own, with your home", v: O.ownSum },
      { id: "oo_owe", label: "What you owe, with the home loan", v: O.oweSum },
      { id: "oo_diff", label: "The difference", v: O.diff, f: "={oo_own}-{oo_owe}" },
    ],
  };
}
if (typeof BOOK_PARTS !== "undefined" && BOOK_PARTS.indexOf(ooBook) < 0) BOOK_PARTS.push(ooBook);
kitScreen(
  "ownowe",
  "Own next to owe",
  "What you own and what you owe as two stacks on one scale.",
  "The dashed line is the top of the shorter one. What stands above it is the difference."
);
ACT.ownowe = () => {
  W = { kind: "ownowe" };
  sheet(ooSheet);
};
kitMenu("Own next to owe", "ownowe", "What you own next to what you owe, as one picture", "ledger");
if (typeof MENU_GROUPS !== "undefined") {
  const grp = MENU_GROUPS.find(x => x[3].indexOf("ledger") >= 0);
  if (grp && grp[3].indexOf("ownowe") < 0) grp[3].splice(grp[3].indexOf("ledger") + 1, 0, "ownowe");
}
if (typeof AS_NO_RATES !== "undefined") AS_NO_RATES.ownowe = true;
if (typeof MENU_WORDS !== "undefined")
  MENU_WORDS.ownowe = "net worth own owe picture assets debts balance home loan stack";
