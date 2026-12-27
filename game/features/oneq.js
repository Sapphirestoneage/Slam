/* ============================================================================
   SLAM the Game: features/oneq.js
   PURPOSE     One small question at a time, for each screen that needs a few answers. The same look on each of
               them (the look of "Make your numbers real", ask.js): which question of how many, what it is
               about, the question, the closest amount by one tap, the exact number typed, "I don't know yet",
               why we ask, and where to look. After the last question the screen shows its result, and the
               answers fold into one slim list with Change.
   INPUT       The lists of questions of the features (oqAdd). The open sheet: W.oq = { id, k, st, one } (the
               open question; st "type" while a number is typed; one: true for one answer that changes), W.o.oq
               (the number that is typed) and W.o.oqt (the words that are typed).
   OUTPUT      Functions: oqAdd, oqList, oqHas, oqWalk, oqAuto, oqAgain, oqBody, oqRows, oqAnswers,
               oqExtras, oqKnown, oqKit. Actions (ACT):
               oqopen, oqset, oqkeep, oqtype, oqput, oqsay, oqidk, oqback, oqlast, oqclose, oqfold.
   DEPENDS ON  core/report.js, screens/ui.js (keypad, money, esc, save, render, drawSheet), features/ask.js
               (askParts, askBtn), features/spiral.js (spUpSoon).
   RULES       A question is { k (its name in the code), n (its short name), q (the question), what (one line,
               or nothing), why, find, opts: [[value, words, a small line or nothing]], typed ("money",
               "number", "text", or nothing), sure (how sure a tap is: 2 Close when not given, 3 Exact for a
               choice that is not an amount), now: { v, cf } or null when nobody answered, show: v => words,
               put: (v, cf) => {}, drop: () => {} }. A tap on an amount is Close, a typed number is Exact.
               "I don't know yet" leaves the answer blank: the screens write "Not known yet", never a zero.
               More of a question: plain (true: a choice for this one entry, so no Guess, Close or Exact beside
               it), idk (its own words for "I don't know yet", or false for a question that the entry cannot
               go without), from (the words above a number that did not come from the player: the question
               still counts as open until the player takes the number or gives another), max and ph (the
               length and the example of a text), many (true: tap each one that fits. put(v) turns one on or
               off, has(v) says if it is on, keep() keeps the answer), term (a word of the glossary for the "i"), opt (true: an extra. The walk leaves it
               out; its row opens it).
               More of a list (the third argument of oqAdd): draft (true: the answers are in the open sheet
               until its own button keeps them, so nothing is saved here), done (the words of the button to the
               result), back ([action, value] of "Back one" on the first question), more (how many questions
               the screen asks after the list, for the count).
               The words of a question are written here by the feature, with its own esc() where they hold a
               word of the player.
   ========================================================================= */
const OQ = {},
  OQ_MORE = {};
/* A feature adds its list: fn(c) gives the questions that fit this profile now, in their order. */
function oqAdd(id, fn, more) {
  OQ[id] = fn;
  OQ_MORE[id] = more || {};
}
function oqList(id, c) {
  return OQ[id] ? OQ[id](c).filter(Boolean) : [];
}
/* The place of the open question in the list, or -1. */
function oqAt(id, L) {
  const q = W && W.oq;
  return q && q.id === id ? L.findIndex(x => x.k === q.k) : -1;
}
/* The questions of the walk: all but the extras. */
const oqWalk = L => L.filter(x => !x.opt);
/* Opens the first question nobody answered, one time for each open sheet. So a screen with no answers starts with its
   first question, and a screen with all of them starts with its result. */
function oqAuto(id, c) {
  W.o = W.o || {};
  W.oqSeen = W.oqSeen || {};
  if (W.oqSeen[id]) return;
  W.oqSeen[id] = true;
  const x = oqWalk(oqList(id, c)).find(q => !oqHas(q));
  if (x) W.oq = { id, k: x.k };
}
/* The list asks its first open question again, for an entry that starts over in the same sheet. */
function oqAgain(id) {
  W.oq = null;
  W.oqSeen = Object.assign({}, W.oqSeen, { [id]: false });
}
/* A number that the game put in (from) is not an answer of the player. */
const oqHas = x => !!x.now && !x.from;
const oqState = x =>
  !x.now
    ? x.plain
      ? "Not answered yet"
      : "Not known yet"
    : x.from
      ? x.from
      : x.plain
        ? ""
        : (x.now.cf || 1) >= 3
          ? "Exact"
          : x.now.cf === 2
            ? "Close"
            : "Guess";
/* How many of the questions have an answer. */
function oqKnown(id, c) {
  const L = oqList(id, c);
  return { n: L.length, k: L.filter(oqHas).length };
}
/* The keypad is open: after "Type the exact number", or at once when there is nothing to tap and no answer yet. */
const oqTyping = x =>
  (x.typed === "money" || x.typed === "number") && (W.oq.st === "type" || (!x.opts.length && !x.now));
/* The open question of one list, or "" when none is open (the screen then shows its result). */
function oqBody(id, c) {
  const L = oqList(id, c),
    i = oqAt(id, L);
  if (i < 0) return "";
  const x = L[i],
    M = OQ_MORE[id],
    walk = oqWalk(L),
    total = walk.length + (typeof M.more === "function" ? M.more() : M.more || 0),
    text = x.typed === "text",
    typing = oqTyping(x),
    on = o => (x.many ? x.has(o[0]) : !!(x.now && x.now.v === o[0])),
    /* an option with a small line is a row, all others are chips */
    chips = !x.opts.length
      ? ""
      : x.opts.some(o => o[2])
        ? `<div class="stack" style="gap:6px">${x.opts
            .map(
              (o, j) =>
                `<button class="rowbtn ${on(o) ? "sel" : ""}" data-a="oqset" data-v="${j}" aria-pressed="${on(o)}"><span style="min-width:0"><b>${o[1]}</b>${o[2] ? `<div class="tiny muted">${o[2]}</div>` : ""}</span><span class="caret"><i class=chev aria-hidden=true></i></span></button>`
            )
            .join("")}</div>`
        : `<div class="small muted" style="margin-top:4px">${x.many ? "Tap each one that fits" : (x.now ? "Or tap" : "Tap") + (x.plain ? " one" : " the closest one")}</div><div class="chips">${x.opts
            .map(
              (o, j) =>
                `<button class="chip ${on(o) ? "on" : ""}" data-a="oqset" data-v="${j}" aria-pressed="${on(o)}">${o[1]}</button>`
            )
            .join("")}</div>`,
    pad = typing
      ? `<div class="val" style="text-align:center">${x.typed === "money" ? money(W.o.oq || 0) : String(W.o.oq || 0)}</div>${keypad("oq", x.typed === "money" ? "" : "Whole numbers.")}` +
        askBtn("oqput", "Use this number", "primary go")
      : "",
    box = text
      ? `<div class="field"><label class="small" for="oqt">${x.n}</label><input type="text" id="oqt" data-k="oqt" maxlength="${x.max || 24}" placeholder="${x.ph || ""}" value="${esc(W.o.oqt != null ? W.o.oqt : x.now ? x.now.v : "")}" autocomplete="off"></div>` +
        askBtn("oqsay", W.oq.one ? "Use this" : "Use this, next", "primary go")
      : "",
    st = oqState(x),
    /* a guess of the game is not "your answer" */
    from = x.from || "Your answer" + (st ? " · " + st : ""),
    keep = x.many ? "That's all of them" : x.from ? "Use this" : "Keep this answer",
    back =
      W.oq.st === "type" || i > 0 || W.oq.one
        ? askBtn("oqback", "Back one", "ghost slim")
        : M.back
          ? askBtn(M.back[0], "Back one", "ghost slim", M.back[1])
          : "";
  return (
    `<div class="tiny muted">${x.opt ? "An extra. You can skip it." : total > 1 ? "Question " + (walk.indexOf(x) + 1) + " of " + total : "One small question"}</div><div class="tile"><div class="row between" style="gap:6px"><div class="eyebrow">${x.n}</div>${x.term ? kitInfo(x.term) : ""}</div><h2 style="margin:4px 0 0">${x.q}</h2></div>` +
    askParts({
      what: x.what,
      body:
        (x.now && !typing && !text && !x.many
          ? `<div class="tile stack" style="gap:2px;text-align:center"><div class="tiny muted">${from}</div><div class="bignum ${!x.plain && (x.now.cf || 1) <= 1 ? "guess" : ""}">${x.show(x.now.v)}</div></div>` +
            askBtn("oqkeep", W.oq.one ? keep : keep + ", next", "primary go")
          : "") +
        (typing
          ? pad
          : box + chips + (x.typed && !text ? askBtn("oqtype", "Type the exact number", "ghost slim") : "")) +
        (x.many ? askBtn("oqkeep", W.oq.one ? keep : keep + ", next", "primary go") : "") +
        (x.idk === false ? "" : askBtn("oqidk", x.idk || "I don't know yet", "ghost")) +
        back,
      why: x.why,
      find: x.find,
    }) +
    (oqKnown(id, c).k && !W.oq.one ? askBtn("oqclose", M.done || "See what these answers say", "ghost slim") : "")
  );
}
/* The answers of one list as rows. Each one opens its question again. L: only these questions, or nothing for all. */
function oqRows(id, c, L) {
  return (L || oqList(id, c))
    .map(x => {
      const st = oqState(x);
      return `<button class="rowbtn" data-a="oqopen" data-v="${id}" data-k="${x.k}"><span style="min-width:0">${x.n}${st ? `<div class="tiny muted">${st}</div>` : ""}</span><span class="row"><b class="${x.now && !x.plain && (x.now.cf || 1) <= 1 ? "guess" : ""}">${x.now ? x.show(x.now.v) : "Tap to answer"}</b><span class="caret"><i class=chev aria-hidden=true></i></span></span></button>`;
    })
    .join("");
}
/* The same rows, folded into one line. */
function oqAnswers(id, c, title) {
  const K = oqKnown(id, c);
  if (!K.n) return "";
  return `<details class="tile"${W.oqAll === id ? " open" : ""}><summary data-a="oqfold" data-v="${id}">${title || "Your answers"}${K.k ? ` (${K.k} of ${K.n} known)` : ""}</summary><div class="stack" style="gap:6px;margin-top:8px">${oqRows(id, c)}</div></details>`;
}
/* The extras of one list, folded into one line. */
function oqExtras(id, c, title) {
  const L = oqList(id, c).filter(x => x.opt);
  return L.length
    ? `<details class="math"${W.oqAll === id ? " open" : ""}><summary data-a="oqfold" data-v="${id}">${title}</summary><div class="stack" style="gap:6px;margin-top:8px">${oqRows(id, c, L)}</div></details>`
    : "";
}
/* A question whose answer lives in a kit area (kitStore in kit.js). fb: the game's own number until the player gives
   one, or null when a blank must stay a blank. x: the rest of the question. */
function oqKit(c, area, key, fb, x) {
  const v = kitValue(c, area, key, fb);
  return Object.assign(
    {
      k: key,
      now: v.v == null ? null : { v: v.v, cf: v.cf },
      from: v.given || v.v == null ? null : "SLAM's own guess",
      put: (a, cf) => {
        kitStore(C(), area)[key] = { v: a, cf };
      },
      drop: () => {
        delete kitStore(C(), area)[key];
      },
    },
    x
  );
}
/* The next question with no answer, or the result after the last one (or after the one answer that changed). */
function oqNext(L, i) {
  const q = W.oq,
    /* the answer can open or close other questions, so the list is asked again */
    now = oqList(q.id, C()),
    at = now.findIndex(x => x.k === L[i].k),
    nx = q.one ? null : now.slice(at < 0 ? i : at + 1).find(x => !oqHas(x) && !x.opt);
  W.o.oq = null;
  W.o.oqt = null;
  W.oq = nx ? { id: q.id, k: nx.k } : null;
  if (!OQ_MORE[q.id].draft) {
    save();
    render();
  }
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
    W.oq = { id, k: t.dataset.k || (oqWalk(L).find(x => !oqHas(x)) || L[0]).k, one: !!t.dataset.k };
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
    if (Q.x.many) return drawSheet();
    oqNext(Q.L, Q.i);
  },
  oqkeep: () => {
    const Q = oqNow();
    if (!Q) return;
    if (Q.x.many) Q.x.keep();
    else if (Q.x.from) Q.x.put(Q.x.now.v, 1); /* the player takes the game's number: it stays a Guess */
    oqNext(Q.L, Q.i);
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
    if (!Q || !oqTyping(Q.x)) return;
    if (W.o.oq == null) return drawSheet(); /* nothing typed yet: a blank is not a zero */
    Q.x.put(+W.o.oq, 3);
    oqNext(Q.L, Q.i);
  },
  /* the words of a text question. Nothing typed is the same as skipping it. */
  oqsay: () => {
    const Q = oqNow();
    if (!Q || Q.x.typed !== "text") return;
    const v = String(W.o.oqt != null ? W.o.oqt : Q.x.now ? Q.x.now.v : "")
      .trim()
      .slice(0, Q.x.max || 24);
    if (v) Q.x.put(v, 3);
    else if (Q.x.idk === false) return drawSheet();
    else Q.x.drop();
    oqNext(Q.L, Q.i);
  },
  oqidk: () => {
    const Q = oqNow();
    if (!Q || Q.x.idk === false) return;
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
    W.o.oqt = null;
    drawSheet();
    spUpSoon();
  },
  /* Back from the finished entry: its last question */
  oqlast: t => {
    const L = W ? oqWalk(oqList(t.dataset.v, C())) : [];
    if (!L.length) return;
    W.oq = { id: t.dataset.v, k: L[L.length - 1].k };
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
