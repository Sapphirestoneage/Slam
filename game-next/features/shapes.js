/* ============================================================================
   SLAM the Game: features/shapes.js
   PURPOSE     One number shown as a thermometer, a bucket or a bar (run SLAM-GAME-ALL-1, order item 4).
               The player picks a number with a mark to reach (the emergency fund, the retirement number,
               or one of the goals) and one of three shapes. The shape fills to the share that is there.
               The words under it say what is there, what the mark is and what is left. No verdict.
   INPUT       The profile: c.x.shp = { n: "<number id>", s: "thermo" | "bucket" | "bar" }. Old saves have
               none of it: they get the emergency fund as a thermometer. The open sheet (W.kind): numshape.
   OUTPUT      Functions: shpNumbers, shpOf, shpPick, shpSvg, shpWords, shpSheet, shpHomeCard, shpBook.
               Actions (ACT): numshape, shpn, shps. Menu: "One number, three shapes". A card for Home
               (ARR_MORE of arrange.js).
   DEPENDS ON  core/engine.js (derive: d.cash, d.target, d.nw, d.fi; isSharp, money), screens/ui.js,
               screens/dash.js (dkSec), features/kit.js, features/book.js.
   RULES       The amounts and the marks are numbers that other files already work out; this file works
               out only the share (what is there divided by the mark). A number that is not known draws
               the empty shape with a dashed edge and the words "not known yet": never zero, never a
               percent. The fill has one color for every share: no color says good or bad, and no red.
   ========================================================================= */
const SHP_SHAPES = [
  ["thermo", "Thermometer"],
  ["bucket", "Bucket"],
  ["bar", "Bar"],
];
/* THE NUMBERS WITH A MARK. have and mark are null when the game does not know them. */
function shpNumbers(c, d) {
  d = d || derive(c);
  const spend = c.spend > 0 ? c.spend : null,
    list = [
      {
        id: "cushion",
        name: "Emergency fund",
        have: spend == null || !balKnown(c, "cash") ? null : d.cash,
        mark: spend == null || !(d.target > 0) ? null : Math.round(d.target * spend),
        markIs:
          spend == null
            ? ""
            : "The mark is " + Math.round(d.target * 10) / 10 + " months of your spending: your age divided by 5.",
        need: spend == null ? "your spending for one month" : "your cash",
        guess: !(isSharp(c, "cash") && isSharp(c, "spend")),
      },
      {
        id: "fi",
        name: "Retirement number",
        /* what is invested, the money that number is about: a net worth below zero is not in a bucket */
        have: spend == null || !(d.fi > 0) || !balKnown(c, "inv") ? null : c.inv || 0,
        mark: spend == null || !(d.fi > 0) ? null : Math.round(d.fi),
        markIs: "The mark is your retirement number, the one on Key numbers. What is there is what you have invested.",
        need: spend == null ? "your spending for one month" : "what you have invested",
        guess: !(isSharp(c, "inv") && isSharp(c, "spend")),
      },
    ];
  (c.goals || []).forEach(g => {
    if (!g || g.id == null) return;
    list.push({
      id: "g" + g.id,
      name: g.n || g.k || "A goal",
      have: g.cost > 0 ? g.fund || 0 : null,
      mark: g.cost > 0 ? g.cost : null,
      markIs: "The mark is the cost you gave for this goal.",
      need: "a cost for this goal",
      guess: !g.s,
    });
  });
  return list;
}
/* ONE NUMBER, READY TO DRAW: share is what is there divided by the mark, from 0 to 1 in the shape. */
function shpOf(c, d, id) {
  const list = shpNumbers(c, d),
    n = list.find(x => x.id === id) || list[0],
    known = n.have != null && n.mark != null && n.mark > 0,
    raw = known ? n.have / n.mark : null;
  return Object.assign({}, n, {
    known,
    share: known ? Math.max(0, Math.min(1, raw)) : null,
    /* rounded down, so the shape never reads full before the mark is reached */
    pct: known ? Math.max(0, Math.floor(raw * 100 + 1e-9)) : null,
    left: known ? Math.max(0, n.mark - n.have) : null,
    past: known ? Math.max(0, n.have - n.mark) : null,
  });
}
/* The player's pick: the number and the shape, each one that exists. */
function shpPick(c, d) {
  const X = (c && c.x && c.x.shp) || {},
    list = shpNumbers(c, d);
  return {
    n: (list.find(x => x.id === X.n) || list[0]).id,
    s: SHP_SHAPES.some(x => x[0] === X.s) ? X.s : "thermo",
  };
}
function shpWords(N) {
  if (!N.known) return "Not known yet. This fills in when the game has " + N.need + ".";
  const top = "You have " + money(N.have) + " of " + money(N.mark) + ". That is " + N.pct + "%.";
  return N.past > 0
    ? top + " The mark is reached, with " + money(N.past) + " past it."
    : N.left > 0
      ? top + " " + money(N.left) + " to go."
      : top + " The mark is reached.";
}
/* THE SHAPE as one SVG picture. small: the size for the card on Home. The fill is one color for every share. */
function shpSvg(shape, N, small) {
  const s = N.known ? N.share : 0,
    edge = `fill:none;stroke:var(--muted);stroke-width:2${N.known ? "" : ";stroke-dasharray:5 4"}`,
    fill = "fill:var(--sap)",
    label = N.name + ": " + (N.known ? money(N.have) + " of " + money(N.mark) + ", " + N.pct + "%" : "not known yet"),
    txt = (x, y, t, size) =>
      `<text x="${x}" y="${y}" text-anchor="middle" style="fill:var(--text);font-size:${size || 13}px;font-weight:700">${esc(t)}</text>`,
    say = N.known ? N.pct + "%" : "not known yet",
    uid = "shp" + shape + (small ? "s" : "b") + N.id.replace(/[^a-z0-9]/gi, "");
  if (shape === "bar") {
    const w = 280,
      h = small ? 22 : 34;
    return `<svg class="shp shpbar" viewBox="0 0 ${w + 4} ${h + 26}" role="img" aria-label="${esc(label)}" style="width:100%;max-width:${small ? 280 : 420}px;height:auto"><rect x="2" y="2" width="${w}" height="${h}" rx="${h / 2}" style="${edge}"/>${N.known && s > 0 ? `<rect x="4" y="4" width="${Math.max(h - 4, (w - 4) * s).toFixed(1)}" height="${h - 4}" rx="${(h - 4) / 2}" style="${fill}"/>` : ""}${txt(w / 2 + 2, h + 20, say)}</svg>`;
  }
  if (shape === "bucket") {
    /* a bucket: wider at the top. The water is the same outline, cut at the level. */
    const top = 30,
      bot = 170,
      lvl = bot - (bot - top) * s,
      path = "M30 30 L170 30 L150 170 L50 170 Z";
    return `<svg class="shp shpbucket" viewBox="0 0 200 ${small ? 200 : 204}" role="img" aria-label="${esc(label)}" style="width:100%;max-width:${small ? 110 : 220}px;height:auto"><defs><clipPath id="${uid}"><rect x="0" y="${lvl.toFixed(1)}" width="200" height="${(bot - lvl).toFixed(1)}"/></clipPath></defs><path d="M30 30 C 30 -6, 170 -6, 170 30" style="fill:none;stroke:var(--muted);stroke-width:2"/>${N.known && s > 0 ? `<path d="${path}" clip-path="url(#${uid})" style="${fill}"/>` : ""}<path d="${path}" style="${edge}"/>${txt(100, 196, say)}</svg>`;
  }
  /* a thermometer: a tube over a bulb. The tube fills from the bottom; the bulb fills with the first dollar. */
  const t0 = 14,
    t1 = 150,
    lvl = t1 - (t1 - t0) * s;
  return `<svg class="shp shpthermo" viewBox="0 0 120 ${small ? 216 : 220}" role="img" aria-label="${esc(label)}" style="width:100%;max-width:${small ? 70 : 130}px;height:auto">${[0.25, 0.5, 0.75].map(q => `<line x1="76" x2="86" y1="${(t1 - (t1 - t0) * q).toFixed(1)}" y2="${(t1 - (t1 - t0) * q).toFixed(1)}" style="stroke:var(--muted);stroke-width:1.5"/>`).join("")}${N.known && s > 0 ? `<rect x="50" y="${lvl.toFixed(1)}" width="20" height="${(t1 - lvl + 12).toFixed(1)}" rx="3" style="${fill}"/><circle cx="60" cy="172" r="20" style="${fill}"/>` : ""}<path d="M46 ${t0 + 14} a14 14 0 0 1 28 0 V152 a24 24 0 1 1 -28 0 Z" style="${edge}"/>${txt(60, 214, say)}</svg>`;
}
function shpSheet() {
  const c = C(),
    d = D || derive(c),
    P = shpPick(c, d),
    list = shpNumbers(c, d),
    N = shpOf(c, d, P.n);
  return (
    head("My money", "One number, three shapes") +
    `<div class="small muted">Pick a number that has a mark to reach, and the shape you like to see it in. The shape fills to what is there.</div>` +
    `<div class="tiny muted">The number</div><div class="chips" data-fid="shp:nums">${list.map(x => `<button class="chip sm ${x.id === P.n ? "on" : ""}" data-a="shpn" data-v="${esc(x.id)}" aria-pressed="${x.id === P.n}">${esc(x.name)}</button>`).join("")}</div>` +
    `<div class="tiny muted">The shape</div><div class="chips" data-fid="shp:shapes">${SHP_SHAPES.map(x => `<button class="chip sm ${x[0] === P.s ? "on" : ""}" data-a="shps" data-v="${x[0]}" aria-pressed="${x[0] === P.s}">${x[1]}</button>`).join("")}</div>` +
    `<div class="card stack" style="gap:8px;align-items:center" data-fid="shp:pic" data-shape="${P.s}"><b>${esc(N.name)}</b>${shpSvg(P.s, N)}<div class="small" style="text-align:center" data-fid="shp:words">${esc(shpWords(N))}${N.known && N.guess ? ` <span class="pill">Guess</span>` : ""}</div>${N.known && N.markIs ? `<div class="tiny muted" style="text-align:center">${esc(N.markIs)}</div>` : ""}</div>` +
    (c.goals && c.goals.length
      ? ""
      : `<div class="tiny muted">A goal you add on My Goals shows here too, with its own mark.</div>`) +
    mathBox([
      "Share = what is there divided by the mark. The shape fills to that share, and stops at the mark.",
      "The percent is rounded down, so the shape does not read full before the mark is reached.",
      "What is there and the mark are the numbers of the other screens: this sheet works out nothing else.",
    ]) +
    `<button class="ghost wide" data-a="close">Close</button>`
  );
}
/* The card for Home (arrange.js): the picked number in the picked shape, small. */
function shpHomeCard(c, d) {
  const P = shpPick(c, d),
    N = shpOf(c, d, P.n);
  return dkSec(
    "home-shape",
    "🌡️",
    N.id === "cushion" ? N.name + ", to the mark" : N.name,
    "One number, in the shape you picked.",
    N.known ? N.pct + "%" : "not known yet",
    `<div class="stack" style="gap:6px;align-items:center">${shpSvg(P.s, N, true)}<div class="small" style="text-align:center">${esc(shpWords(N))}</div></div><button class="ghost slim" data-a="numshape" style="align-self:flex-start;min-height:44px">Change the number or the shape</button>`
  );
}
if (typeof ARR_MORE !== "undefined" && !ARR_MORE.some(x => x.id === "shape"))
  ARR_MORE.push({
    id: "shape",
    title: "One number, in a shape",
    one: "A thermometer, a bucket or a bar.",
    card: (c, d) => shpHomeCard(c, d),
  });
/* The rows of the spreadsheet of the plan: the picked number, its mark and the share. */
function shpBook(c) {
  const d = derive(c),
    N = shpOf(c, d, shpPick(c, d).n);
  if (!N.known) return { title: "One number, three shapes", rows: [] };
  return {
    title: "One number, three shapes",
    rows: [
      { id: "shp_have", label: N.name + ": what is there", v: N.have },
      { id: "shp_mark", label: N.name + ": the mark", v: N.mark, note: N.markIs },
      { id: "shp_share", label: "Share of the mark", v: N.have / N.mark, f: "={shp_have}/{shp_mark}" },
    ],
  };
}
if (typeof BOOK_PARTS !== "undefined" && BOOK_PARTS.indexOf(shpBook) < 0) BOOK_PARTS.push(shpBook);

kitScreen(
  "numshape",
  "One number, three shapes",
  "A number with a mark to reach, as a thermometer, a bucket or a bar.",
  "The shape fills to what is there. The words say what is left."
);
Object.assign(ACT, {
  numshape: () => {
    W = { kind: "numshape", o: {} };
    sheet(shpSheet);
  },
  shpn: t => {
    const c = C();
    if (!shpNumbers(c).some(x => x.id === t.dataset.v)) return;
    c.x = c.x || {};
    c.x.shp = Object.assign({}, c.x.shp, { n: t.dataset.v });
    save();
    if (SH) drawSheet();
  },
  shps: t => {
    const c = C();
    if (!SHP_SHAPES.some(x => x[0] === t.dataset.v)) return;
    c.x = c.x || {};
    c.x.shp = Object.assign({}, c.x.shp, { s: t.dataset.v });
    save();
    if (SH) drawSheet();
  },
});
kitMenu("One number, three shapes", "numshape", "A goal as a thermometer, a bucket or a bar", "summary");
if (typeof MENU_GROUPS !== "undefined") {
  const grp = MENU_GROUPS.find(x => x[0] === "money");
  if (grp && grp[3].indexOf("numshape") < 0)
    /* after Key numbers: the first rows of the group stay the ones a person opens most */
    grp[3].splice(grp[3].indexOf("summary") >= 0 ? grp[3].indexOf("summary") + 1 : grp[3].length, 0, "numshape");
}
/* The sheet uses neither rate of the engine: the last line of Show the math is left out. */
if (typeof AS_NO_RATES !== "undefined") AS_NO_RATES.numshape = true;
if (typeof MENU_WORDS !== "undefined")
  MENU_WORDS.numshape = "thermometer bucket bar progress goal picture shape fill emergency fund retirement number";
