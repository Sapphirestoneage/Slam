/* ============================================================================
   SLAM the Game: screens/ui-moneytype.js
   PURPOSE     Version 11: the money type test (nine types, 27 statements, original
               wording).
   OUTPUT      4 functions. Names: MTYPES, MQ_S, MQ_ORDER, MQ_SCALE, mtypeScore, openMtype,
               mtypeSheet, mtypeCard.
   DEPENDS ON  screens/ui.js and the files before it. This file was a part of screens/ui.js
               until 2026-12-11: the browser loads it right after, in the old order, so each
               name is found as before.
   RULES       The same rules as screens/ui.js.
   ========================================================================= */
/* ---------- v11: the money type test (nine types, 27 statements, original wording) ---------- */
const MTYPES = [
  {
    n: "The Careful One",
    s: "You do things properly and on time.",
    w: "Waiting for the perfect plan can keep you from starting.",
    m: "Pick good enough, automate it, and let it run.",
  },
  {
    n: "The Giver",
    s: "People can count on you.",
    w: "You can give away your own safety.",
    m: "Pay yourself first. Then give on purpose from what's left.",
  },
  {
    n: "The Achiever",
    s: "Goals pull you forward.",
    w: "Spending to look successful can undo real progress.",
    m: "Track percent toward your own goal and mute other people's numbers.",
  },
  {
    n: "The Original",
    s: "You know what matters to you.",
    w: "Your mood can do your spending for you.",
    m: "Build your plan around what you love, with one rule for bad days.",
  },
  {
    n: "The Researcher",
    s: "You understand before you act.",
    w: "Research can quietly replace action.",
    m: "Give every money decision a deadline.",
  },
  {
    n: "The Guardian",
    s: "You're ready when things go wrong.",
    w: "Too much cash, and too much worry.",
    m: "Write down your number for safe enough, then invest past it.",
  },
  {
    n: "The Adventurer",
    s: "You know how to enjoy money.",
    w: "Later never gets funded.",
    m: "Automate saving first, then spend the rest freely.",
  },
  {
    n: "The Boss",
    s: "You take charge and act.",
    w: "Big bets, and going it alone.",
    m: "Cap your bold bets in writing and let one person check your plan.",
  },
  {
    n: "The Peacekeeper",
    s: "You keep things calm and fair.",
    w: "Avoiding it means it doesn't get done.",
    m: "Set a short monthly money date and automate the rest.",
  },
];
const MQ_S = [
  [
    "I feel uneasy until my money is handled the right way.",
    "A money choice that goes wrong bothers me for days.",
    "I'd rather follow the rules than cut a corner to save.",
  ],
  [
    "I spend on other people more easily than on myself.",
    "I find it hard to say no when someone needs money.",
    "Being generous is a big part of who I am.",
  ],
  [
    "I want my money to show that I'm doing well.",
    "I compare where I am with people my age.",
    "Hitting a number feels better than what the number buys.",
  ],
  [
    "What I buy says something about who I am.",
    "A standard budget feels like it wasn't made for me.",
    "My mood changes how I spend.",
  ],
  [
    "I research for a long time before I buy or invest.",
    "I'd rather need less than earn more.",
    "I keep my money details to myself.",
  ],
  [
    "I think about what could go wrong before what could go right.",
    "I feel safer with more cash than the experts say I need.",
    "I double-check advice, even from people I trust.",
  ],
  [
    "I'd rather pay for an experience now than save for later.",
    "Limits on my spending make me restless.",
    "I get excited about a new money idea, then move on fast.",
  ],
  [
    "I want to be the one making the money decisions.",
    "I'm comfortable making big bets.",
    "I'd rather owe no one anything.",
  ],
  [
    "I avoid money talks that might cause tension.",
    "I go along with what others want to spend on.",
    "I put off money tasks until I have to do them.",
  ],
];
/* 27 statements, mixed so no two from the same type sit together */
const MQ_ORDER = (() => {
  const o = [];
  for (let r = 0; r < 3; r++) for (let i = 0; i < 9; i++) o.push([(i * 4 + r * 2) % 9, r]);
  return o;
})();
const MQ_SCALE = [
  ["0", "Not me"],
  ["1", "A little"],
  ["2", "Mostly"],
  ["3", "Very me"],
];
function mtypeScore(ans) {
  const sc = Array(9).fill(0);
  MQ_ORDER.forEach((q, i) => {
    sc[q[0]] += +(ans[i] || 0);
  });
  const idx = sc.map((v, i) => [v, i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]);
  return { sc, top: idx[0][1], second: idx[1][1] };
}
function openMtype() {
  W = { kind: "mt", page: 0, o: { ans: {} } };
  sheet(mtypeSheet);
}
function mtypeSheet() {
  const w = W,
    p = w.page,
    qs = [0, 1, 2].map(k => p * 3 + k);
  return (
    head("Money type · " + (p + 1) + " of 9", "How true is this of you?") +
    `<div>${bar((p / 9) * 100)}</div><div class="tiny muted">Go with your first reaction. There are no right answers.</div>` +
    qs
      .map(i => {
        const m = MQ_ORDER[i];
        return q(
          `<b>${MQ_S[m[0]][m[1]]}</b>`,
          `<div class="chips">${MQ_SCALE.map(s => `<button class="chip ${w.o.ans[i] === s[0] ? "on" : ""}" data-a="mtans" data-k="${i}" data-v="${s[0]}">${s[1]}</button>`).join("")}</div>`
        );
      })
      .join("") +
    (w.err ? `<div class="err">Tap an answer for each one. The one still open needs yours.</div>` : "") +
    `<div class="row between">${p > 0 ? `<button class="ghost" data-a="mtback">Back one</button>` : "<span></span>"}<button class="${qs.every(i => w.o.ans[i] !== undefined) ? "primary go" : "ghost"}" data-a="mtnext">${p === 8 ? "See my type" : "Next: page " + (p + 2) + " of 9"}</button></div>`
  );
}
function mtypeCard(c) {
  const r = c.mtype;
  if (!r)
    return `<div class="card"><h3>Your money type</h3><div class="small muted">27 quick statements, about 4 minutes, all taps. You get your type, what it's good at, what to watch for, and your best first move.</div><button class="primary wide" style="margin-top:8px" data-a="mtype">Take the test</button></div>`;
  const T1 = MTYPES[r.top],
    T2 = MTYPES[r.second];
  return `<div class="card"><div class="row between"><h3>Your money type</h3><button class="ghost slim" data-a="mtype">Retake</button></div><h2 style="margin-top:6px">${T1.n}</h2><div class="small muted">with a side of ${T2.n}</div><div class="tile small" style="margin-top:8px"><b>What you're good at:</b> ${T1.s}</div><div class="tile small" style="margin-top:6px"><b>Watch for:</b> ${T1.w}</div><div class="tile small" style="margin-top:6px"><b>Your best move:</b> ${T1.m}</div><div class="tile small" style="margin-top:6px"><b>From your second type:</b> ${T2.w} ${T2.m}</div><div class="tiny muted" style="margin-top:6px">This is a mirror, not a diagnosis. Nine types, written for this game.</div></div>`;
}
Object.assign(ACT, {
  mtype: () => openMtype(),
  mtans: t => {
    W.o.ans[+t.dataset.k] = t.dataset.v;
    W.err = false;
    drawSheet();
  },
  mtback: () => {
    if (W.page > 0) {
      W.page--;
      W.err = false;
      drawSheet();
    }
  },
  mtnext: () => {
    const w = W,
      qs = [0, 1, 2].map(k => w.page * 3 + k);
    if (!qs.every(i => w.o.ans[i] !== undefined)) {
      w.err = true;
      drawSheet();
      return;
    }
    w.err = false;
    if (w.page < 8) {
      w.page++;
      drawSheet();
      return;
    }
    const c = C(),
      r = mtypeScore(w.o.ans);
    c.mtype = { top: r.top, second: r.second, d: todayISO() };
    save();
    render();
    celebrate(
      MTYPES[r.top].n,
      ["Good at: " + MTYPES[r.top].s, "Watch for: " + MTYPES[r.top].w, "Best move: " + MTYPES[r.top].m],
      "With a side of " + MTYPES[r.second].n + ". It's saved on your Me screen."
    );
  },
});
