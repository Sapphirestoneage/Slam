/* ============================================================================
   SLAM the Game: features/tradeoff.js
   PURPOSE     The trade-off board (run SLAM-GAME-ALL-1, order item 3). One move of What if, shown across
               thirteen measures in four groups: money, time, stress and people. The three money measures
               come from the game (the same run as What if). The ten others are the player's own taps,
               because only the player knows them. The board gives no score and no verdict.
   INPUT       The profile: c.x.trd = { mv: the move on the board, t: { "<move id>": { "<measure id>":
               0, 1 or 2 } } }. Old saves have none of it. The open sheet (W.kind): tboard.
   OUTPUT      Functions: trdMoney, trdBoard, trdSheet, trdBook. A part of a function in another file:
               movesSheetTrade (movesSheet in ui-life.js). Actions (ACT): tboard, trdmove, trdtap, trdclear.
               Menu: "The trade-off board".
   DEPENDS ON  core/engine.js (MOVES, movesFor, moveResult, fmtDur), screens/ui.js (head, mathBox, durS,
               eraN), screens/planner.js (MENU), features/kit.js, features/drills.js (DOORS),
               features/book.js (BOOK_PARTS).
   RULES       No formula here: the money measures are moveResult of What if. A tapped measure has three
               plain answers and no color: the game does not say which answer is the better one. The board
               never adds the measures up.
   ========================================================================= */
/* The measures the player taps: [id, the measure, the three answers]. */
const TRD_GROUPS = [
  [
    "time",
    "Time",
    [
      ["t_work", "Hours of paid work a week", ["Fewer", "The same", "More"]],
      ["t_own", "Time that is yours", ["Less", "The same", "More"]],
      ["t_setup", "Time to set it up", ["Days", "Weeks", "Months"]],
    ],
  ],
  [
    "stress",
    "Stress",
    [
      ["s_worry", "Money worry, day to day", ["Less", "The same", "More"]],
      ["s_energy", "The energy it takes", ["A little", "Some", "A lot"]],
      ["s_undo", "How hard it is to undo", ["Easy", "Some work", "Hard"]],
      ["s_new", "How much of it is new to you", ["Nothing", "Some", "Most of it"]],
    ],
  ],
  [
    "people",
    "People",
    [
      ["p_time", "Time with the people you love", ["Less", "The same", "More"]],
      ["p_agree", "Who has to agree", ["Only me", "One other person", "Several people"]],
      ["p_near", "How near you live to them", ["Nearer", "The same", "Farther"]],
    ],
  ],
];
const TRD_TAPS = TRD_GROUPS.reduce((a, g) => a + g[2].length, 0);
function trdStore(c) {
  c.x = c.x || {};
  c.x.trd = c.x.trd || { mv: null, t: {} };
  c.x.trd.t = c.x.trd.t || {};
  return c.x.trd;
}
/* The three money measures of one result of What if (moveResult), as [id, the measure, the words]. */
function trdMoney(r) {
  const left = Math.abs(r.dm) >= 1 ? (r.dm > 0 ? money(r.dm) + " more" : money(-r.dm) + " less") : "No change",
    free =
      r.on != null
        ? "On the calendar, about " + fmtDur(r.on) + " away"
        : r.free != null && Math.abs(r.free) > 0.5
          ? durS(Math.abs(r.free)) + (r.free > 0 ? " sooner" : " later")
          : "No change",
    next =
      r.nx && r.nx.by != null && Math.abs(r.nx.by) > 0.05
        ? eraN(r.nx.e) + ": " + durS(Math.abs(r.nx.by)) + (r.nx.by > 0 ? " sooner" : " later")
        : r.nx && r.nx.on != null
          ? eraN(r.nx.e) + ": on the calendar"
          : r.gl && r.gl.by != null
            ? r.gl.n + ": " + durS(Math.abs(r.gl.by)) + (r.gl.by > 0 ? " sooner" : " later")
            : r.gl && r.gl.on != null
              ? r.gl.n + ": on the calendar"
              : "No change";
  return [
    ["m_left", "Left over each month", left],
    ["m_free", "Work is optional", free],
    ["m_next", "Your next era or goal", next],
  ];
}
/* The board of one move: the money measures from the game, the others from the taps. null when the move
   does not fit the profile. */
function trdBoard(c, id) {
  const mv = MOVES.find(m => m.id === id);
  if (!mv || !mv.fit(c)) return null;
  const taps = ((c.x && c.x.trd && c.x.trd.t) || {})[id] || {},
    groups = [
      { k: "money", n: "Money", rows: trdMoney(moveResult(c, mv)).map(m => ({ id: m[0], n: m[1], v: m[2] })) },
    ].concat(
      TRD_GROUPS.map(g => ({
        k: g[0],
        n: g[1],
        rows: g[2].map(m => {
          const cur = [0, 1, 2].includes(taps[m[0]]) ? taps[m[0]] : null;
          return { id: m[0], n: m[1], opts: m[2], cur, v: cur == null ? null : m[2][cur] };
        }),
      }))
    ),
    done = groups.reduce((a, g) => a + g.rows.filter(r => r.opts && r.cur != null).length, 0);
  return {
    id,
    n: mv.n,
    d: mv.d,
    groups,
    done,
    total: TRD_TAPS,
    door: (typeof DOORS !== "undefined" && DOORS[id]) || null,
    guess: !c.led,
  };
}
/* The move on the board: the one the player picked, else the pinned move, else the first that fits. */
function trdPick(c) {
  const ms = movesFor(c),
    want = (c.x && c.x.trd && c.x.trd.mv) || ((c.x && c.x.pins) || [])[0];
  return { ms, id: ms.some(r => r.id === want) ? want : ms.length ? ms[0].id : null };
}

/* ---------- views ---------- */
function trdGroupView(B, g) {
  return `<div class="tile stack trdgroup${g.k === "money" ? " trdmoney" : ""}" style="gap:8px" data-fid="trd:${g.k}"><div class="row between" style="gap:6px"><b>${esc(g.n)}</b><span class="tiny muted">${g.k === "money" ? "From your numbers" + (B.guess ? " (a Guess)" : "") : "Your taps"}</span></div><div class="trdrows">${g.rows
    .map(r =>
      r.opts
        ? `<div class="stack" style="gap:4px"><div class="small">${esc(r.n)}</div><div class="chips trdchips" role="group" aria-label="${esc(r.n)}">${r.opts.map((o, i) => `<button class="chip ${r.cur === i ? "on" : ""}" data-a="trdtap" data-k="${r.id}" data-v="${i}" aria-pressed="${r.cur === i}">${esc(o)}</button>`).join("")}</div></div>`
        : `<div class="row between small" style="gap:8px;align-items:flex-start"><span style="min-width:0">${esc(r.n)}</span><b style="text-align:right">${esc(r.v)}</b></div>`
    )
    .join("")}</div></div>`;
}
function trdSheet() {
  const c = C(),
    P = trdPick(c),
    B = P.id ? trdBoard(c, P.id) : null,
    pins = (c.x && c.x.pins) || [];
  if (!B)
    return (
      head("What if", "The trade-off board") +
      `<div class="small muted">No move of What if fits your situation yet, so there is nothing to put on the board.</div><button class="ghost wide" data-a="close">Close</button>`
    );
  return (
    head("What if", "The trade-off board") +
    `<div class="small muted">One move, seen from four sides. The money side comes from your numbers. The other sides are yours to tap: only you know them. The board gives no score.</div>` +
    `<details class="math" data-fid="trd:pick"><summary>Change the move on the board (${P.ms.length})</summary><div class="chips" style="padding:8px 10px">${P.ms.map(r => `<button class="chip ${r.id === B.id ? "on" : ""}" data-a="trdmove" data-v="${r.id}" aria-pressed="${r.id === B.id}">${esc(r.mv.n)}</button>`).join("")}</div></details>` +
    `<div class="card stack" style="gap:8px" data-fid="trd:board"><div class="row between" style="gap:8px;align-items:flex-start"><span style="min-width:0"><h3 style="margin:0">${esc(B.n)}</h3><div class="small">${esc(B.d)}</div></span><span class="pill" style="flex:none">${B.done} of ${B.total} tapped</span></div>${
      B.door ? `<div class="tiny muted"><b>One-way door.</b> ${esc(B.door)}</div>` : ""
    }<div class="trdgrid">${B.groups.map(g => trdGroupView(B, g)).join("")}</div></div>` +
    `<div class="small">What you gain on one side you may pay for on another. The game does not weigh the sides for you.</div>` +
    `<div class="row wrap" style="gap:8px"><button class="${pins.includes(B.id) ? "ghost" : "primary"} slim" data-a="mvpin" data-v="${B.id}">${pins.includes(B.id) ? "Unpin this move" : "Pin this as my move"}</button><button class="ghost slim" data-a="moves">Open What if</button>${typeof rgSheet === "function" ? `<button class="ghost slim" data-a="range">See its three lines</button>` : ""}${B.done ? `<button class="ghost slim" data-a="trdclear">Clear my taps for this move</button>` : ""}</div>` +
    mathBox([
      "Money: the game copies your numbers, makes this one change, and runs the same month-by-month plan again. These are the numbers of What if.",
      "Time, stress and people: your own taps, kept for each move. A second tap on an answer takes it away.",
      "Nothing is added up. Thirteen measures, no total.",
    ]) +
    `<button class="ghost wide" data-a="close">Close</button>`
  );
}
/* Part of movesSheet() in ui-life.js. The open move gets a button to its board, above the pin button. */
function movesSheetTrade(h) {
  const id = W && W.tab === "moves" && W.open;
  if (!id || !MOVES.some(m => m.id === id)) return h;
  const re = new RegExp('(<button class="(?:ghost|primary) wide slim" data-a="mvpin" data-v="' + id + '">)');
  return h.replace(
    re,
    m =>
      `<button class="ghost wide slim" data-a="tboard" data-v="${id}">Money, time, stress and people: the trade-off board</button>` +
      m
  );
}
/* The rows of the spreadsheet of the plan: the move on the board, with the taps in words. */
function trdBook(c) {
  const P = trdPick(c),
    B = P.id && c.x && c.x.trd && c.x.trd.t && c.x.trd.t[P.id] ? trdBoard(c, P.id) : null;
  if (!B || !B.done) return { title: "The trade-off board", rows: [] };
  const rows = [{ id: "tb_move", label: "The move on the board", v: B.n, note: "Your pick." }];
  B.groups.forEach(g =>
    g.rows.forEach(r => {
      if (r.v != null)
        rows.push({
          id: "tb_" + r.id,
          label: g.n + ": " + r.n,
          v: r.v,
          note: g.k === "money" ? "From What if, on your numbers." : "Your tap.",
        });
    })
  );
  return { title: "The trade-off board", rows };
}
if (typeof BOOK_PARTS !== "undefined" && BOOK_PARTS.indexOf(trdBook) < 0) BOOK_PARTS.push(trdBook);

kitScreen(
  "tboard",
  "The trade-off board",
  "One move of What if across money, time, stress and people.",
  "The money side comes from your numbers. You tap the rest. The board gives no score."
);
Object.assign(ACT, {
  tboard: t => {
    const c = C(),
      id = t && t.dataset && t.dataset.v;
    if (id && MOVES.some(m => m.id === id && m.fit(c))) trdStore(c).mv = id;
    W = { kind: "tboard", o: {} };
    sheet(trdSheet);
  },
  trdmove: t => {
    const c = C();
    if (!MOVES.some(m => m.id === t.dataset.v && m.fit(c))) return;
    trdStore(c).mv = t.dataset.v;
    save();
    drawSheet();
  },
  trdtap: t => {
    const c = C(),
      P = trdPick(c),
      k = t.dataset.k,
      v = +t.dataset.v;
    if (!P.id || ![0, 1, 2].includes(v) || !TRD_GROUPS.some(g => g[2].some(m => m[0] === k))) return;
    const S = trdStore(c);
    S.mv = P.id;
    S.t[P.id] = S.t[P.id] || {};
    if (S.t[P.id][k] === v) delete S.t[P.id][k];
    else S.t[P.id][k] = v;
    save();
    drawSheet();
  },
  trdclear: () => {
    const c = C(),
      P = trdPick(c);
    if (!P.id) return;
    delete trdStore(c).t[P.id];
    save();
    drawSheet();
  },
});
kitMenu("The trade-off board", "tboard", "One move across money, time, stress and people", "range");
if (typeof MENU_GROUPS !== "undefined") {
  const grp = MENU_GROUPS.find(x => x[0] === "plans");
  if (grp && grp[3].indexOf("tboard") < 0)
    grp[3].splice(grp[3].indexOf(grp[3].indexOf("range") >= 0 ? "range" : "moves") + 1, 0, "tboard");
}
if (typeof MENU_WORDS !== "undefined") MENU_WORDS.tboard = "tradeoff trade off tradeoffs compare sides";
