/* ============================================================================
   SLAM the Game: features/oneq.js
   PURPOSE     One small question at a time, for each screen that needs a few answers. The same look on each of
               them (the look of "Make your numbers real", ask.js): which question of how many, what it is
               about, the question, the closest amount by one tap, the exact number typed, "I don't know yet",
               why we ask, and where to look. After the last question the screen shows its result, and the
               answers fold into one slim list with Change.
   INPUT       The lists of questions of the features (oqAdd). The open sheet: W.oq = { id, k, st, one } (the
               open question; st "type" while a number is typed; one: true for one answer that changes), and
               W.o.oq (the number that is typed).
   OUTPUT      Functions: oqAdd, oqList, oqAuto, oqBody, oqAnswers, oqKnown. Actions (ACT): oqopen, oqset,
               oqkeep, oqtype, oqput, oqidk, oqback, oqclose.
   DEPENDS ON  core/report.js, screens/ui.js (keypad, money, esc, save, render, drawSheet), features/ask.js
               (askParts, askBtn), features/spiral.js (spUpSoon).
   RULES       A question is { k (its name in the code), n (its short name), q (the question), what (one line,
               or nothing), why, find, opts: [[value, words]], typed ("money", "number", or nothing), sure (how
               sure a tap is: 2 Close when not given, 3 Exact for a choice that is not an amount), now:
               { v, cf } or null when nobody answered, show: v => words, put: (v, cf) => {}, drop: () => {} }.
               A tap on an amount is Close, a typed number is Exact. "I don't know yet" leaves the answer
               blank: the screens write "Not known yet", never a zero.
               The words of a question are written here by the feature, with its own esc() where they hold a
               word of the player.
   ========================================================================= */
const OQ = {};
/* A feature adds its list: fn(c) gives the questions that fit this profile now, in their order. */
function oqAdd(id, fn) {
  OQ[id] = fn;
}
function oqList(id, c) {
  return OQ[id] ? OQ[id](c).filter(Boolean) : [];
}
/* The place of the open question in the list, or -1. */
function oqAt(id, L) {
  const q = W && W.oq;
  return q && q.id === id ? L.findIndex(x => x.k === q.k) : -1;
}
/* Opens the first question nobody answered, one time for each open sheet. So a screen with no answers starts with its
   first question, and a screen with all of them starts with its result. */
function oqAuto(id, c) {
  W.o = W.o || {};
  W.oqSeen = W.oqSeen || {};
  if (W.oqSeen[id]) return;
  W.oqSeen[id] = true;
  const x = oqList(id, c).find(q => !q.now);
  if (x) W.oq = { id, k: x.k };
}
const oqState = x => (!x.now ? "Not known yet" : (x.now.cf || 1) >= 3 ? "Exact" : x.now.cf === 2 ? "Close" : "Guess");
/* How many of the questions have an answer. */
function oqKnown(id, c) {
  const L = oqList(id, c);
  return { n: L.length, k: L.filter(x => x.now).length };
}
/* The open question of one list, or "" when none is open (the screen then shows its result). */
function oqBody(id, c) {
  const L = oqList(id, c),
    i = oqAt(id, L);
  if (i < 0) return "";
  const x = L[i],
    typing = W.oq.st === "type",
    chips = x.opts.length
      ? `<div class="small muted" style="margin-top:4px">${x.now ? "Or tap" : "Tap"} the closest one</div><div class="chips">${x.opts
          .map(
            (o, j) =>
              `<button class="chip ${x.now && x.now.v === o[0] ? "on" : ""}" data-a="oqset" data-v="${j}" aria-pressed="${!!(x.now && x.now.v === o[0])}">${o[1]}</button>`
          )
          .join("")}</div>`
      : "",
    pad = typing
      ? `<div class="val" style="text-align:center">${x.typed === "money" ? money(W.o.oq || 0) : String(W.o.oq || 0)}</div>${keypad("oq", x.typed === "money" ? "" : "Whole numbers.")}` +
        askBtn("oqput", "Use this number", "primary go")
      : "";
  return (
    `<div class="tiny muted">Question ${i + 1} of ${L.length}</div><div class="tile"><div class="eyebrow">${x.n}</div><h2 style="margin:4px 0 0">${x.q}</h2></div>` +
    askParts({
      what: x.what,
      body:
        (x.now && !typing
          ? `<div class="tile stack" style="gap:2px;text-align:center"><div class="tiny muted">Your answer · ${oqState(x)}</div><div class="bignum ${(x.now.cf || 1) <= 1 ? "guess" : ""}">${x.show(x.now.v)}</div></div>` +
            askBtn("oqkeep", W.oq.one ? "Keep this answer" : "Keep this answer, next", "primary go")
          : "") +
        (typing ? pad : chips + (x.typed ? askBtn("oqtype", "Type the exact number", "ghost slim") : "")) +
        askBtn("oqidk", "I don't know yet", "ghost") +
        (typing || i > 0 || W.oq.one ? askBtn("oqback", "Back one", "ghost slim") : ""),
      why: x.why,
      find: x.find,
    }) +
    (oqKnown(id, c).k ? askBtn("oqclose", "See what these answers say", "ghost slim") : "")
  );
}
/* The answers of one list, folded into one line. Each one opens its question again. */
function oqAnswers(id, c, title) {
  const L = oqList(id, c),
    known = L.filter(x => x.now).length;
  if (!L.length) return "";
  return `<details class="tile"${W.oqAll === id ? " open" : ""}><summary data-a="oqfold" data-v="${id}">${title || "Your answers"}${known ? ` (${known} of ${L.length} known)` : ""}</summary><div class="stack" style="gap:6px;margin-top:8px">${L.map(
    x =>
      `<button class="rowbtn" data-a="oqopen" data-v="${id}" data-k="${x.k}"><span style="min-width:0">${x.n}<div class="tiny muted">${oqState(x)}</div></span><span class="row"><b class="${x.now && (x.now.cf || 1) <= 1 ? "guess" : ""}">${x.now ? x.show(x.now.v) : "Tap to answer"}</b><span class="caret"><i class=chev aria-hidden=true></i></span></span></button>`
  ).join("")}</div></details>`;
}
/* The next question, or the result after the last one (or after the one answer that changed). */
function oqNext(L, i) {
  const q = W.oq,
    /* the answer can open or close other questions, so the list is asked again */
    now = oqList(q.id, C()),
    at = now.findIndex(x => x.k === L[i].k),
    nx = q.one ? null : now[at < 0 ? i : at + 1];
  W.o.oq = null;
  W.oq = nx ? { id: q.id, k: nx.k } : null;
  save();
  render();
  drawSheet();
  spUpSoon();
}
/* The open question and its list, for an action. null when no question is open. */
function oqNow() {
  if (!W || !W.oq) return null;
  const L = oqList(W.oq.id, C()),
    i = oqAt(W.oq.id, L);
  return i < 0 ? null : { L, i, x: L[i] };
}
Object.assign(ACT, {
  oqopen: t => {
    if (!W) return;
    W.o = W.o || {};
    const id = t.dataset.v,
      L = oqList(id, C());
    if (!L.length) return;
    W.oq = { id, k: t.dataset.k || (L.find(x => !x.now) || L[0]).k, one: !!t.dataset.k };
    drawSheet();
    spUpSoon();
  },
  /* the fold of the answers keeps its place when the sheet is drawn again */
  oqfold: t => {
    if (W) W.oqAll = W.oqAll === t.dataset.v ? null : t.dataset.v;
    drawSheet();
  },
  oqset: t => {
    const Q = oqNow();
    if (!Q || !Q.x.opts[+t.dataset.v]) return;
    Q.x.put(Q.x.opts[+t.dataset.v][0], Q.x.sure || 2);
    oqNext(Q.L, Q.i);
  },
  oqkeep: () => {
    const Q = oqNow();
    if (Q) oqNext(Q.L, Q.i);
  },
  oqtype: () => {
    const Q = oqNow();
    if (!Q || !Q.x.typed) return;
    W.oq.st = "type";
    W.o.oq = null;
    W.fresh = true;
    drawSheet();
  },
  oqput: () => {
    const Q = oqNow();
    if (!Q || W.oq.st !== "type") return;
    if (W.o.oq == null) return drawSheet(); /* nothing typed yet: a blank is not a zero */
    Q.x.put(+W.o.oq, 3);
    oqNext(Q.L, Q.i);
  },
  oqidk: () => {
    const Q = oqNow();
    if (!Q) return;
    Q.x.drop();
    oqNext(Q.L, Q.i);
  },
  oqback: () => {
    const Q = oqNow();
    if (!Q) return;
    if (W.oq.st === "type") W.oq.st = null;
    else if (W.oq.one) W.oq = null;
    else if (Q.i > 0) W.oq = { id: W.oq.id, k: Q.L[Q.i - 1].k };
    W.o.oq = null;
    drawSheet();
    spUpSoon();
  },
  oqclose: () => {
    if (!W) return;
    W.oq = null;
    drawSheet();
    spUpSoon();
  },
});
