/* ============================================================================
   SLAM the Game: features/gigasks.js
   PURPOSE     The small questions of "Working for yourself", one at a time (oneq.js): which income arrives with no
               taxes taken out, how much to set aside, last year's tax, the word for one thing you sell, its price,
               its cost, its hours, how many fit in a month, the weeks with no work, an offer to weigh, an invoice,
               and the player's own Profit First split. Each question says why the game asks and where to look.
   INPUT       The answers c.x.tax (gxGet, gxShGet), c.x.gig (gxGig, gxAns), c.x.pf (gxPfShares) and the income rows
               c.incs. The open sheet (W.kind "gig"): W.inv, the invoice that is being written.
   OUTPUT      gqOne (the questions about one thing you sell: one home for the tabs "What one pays", "My floor" and
               "Profit"), and the lists of questions (oqAdd): gxtax, gxsh, gxpay, gxfloor, gxoffer, gxinv, gxpf.
   DEPENDS ON  features/oneq.js, features/gig.js (gxAns, gxKeep, gxGet, gxPut, gxPctPut, gxShGet, gxShPut, gxGig,
               GX_NAMES, GX_PCTS, GX_PF_WORDS, GX_PF_PICKS), core/gigcore.js (GIG_SAFE_HARBOR, GIG_TERMS,
               GIG_PF_KEYS), screens/ui.js.
   RULES       A tap on the closest amount is Close, a typed number is Exact, a skipped question stays blank. No number
               here stands in for an answer: the share to set aside starts at "SLAM's own guess" and says so.
   ========================================================================= */
/* People and hours: a whole number as it is, else one decimal. */
const gqN = v => (v === Math.round(v) ? String(v) : v.toFixed(1));
const gqHours = v => (v ? gqN(v) + (v === 1 ? " hour" : " hours") : "None");
/* The questions about one thing you sell, by the name of their answer in c.x.gig. */
function gqOne(c) {
  const g = gxGig(c),
    n = esc(g.n),
    many = esc(gxPlural(g.n, 2)),
    Q = {},
    q = (k, o) =>
      (Q[k] = Object.assign(
        { k, now: gxAns(c, k), put: (v, cf) => gxKeep(c, k, v, cf), drop: () => gxKeep(c, k, null) },
        o
      ));
  q("n", {
    n: "Your word for it",
    q: "What do you call one thing you sell?",
    why: "So each question here uses your own word.",
    find: "Think of the last time someone paid you. What did they buy?",
    opts: GX_NAMES.map(x => [x, x]),
    sure: 3,
    show: v => esc(v),
  });
  q("asks", {
    n: "How many ask",
    q: `In one month, how many times does someone ask you for a ${n}?`,
    what: "New people, and people you already work with. Count each time.",
    why: "If few people ask, more room or longer hours add nothing.",
    find: "Look through last month's texts, calls, email and bookings.",
    opts: [
      [0, "Nobody yet"],
      [2, "1 to 3"],
      [5, "4 to 7"],
      [10, "8 to 15"],
      [20, "16 to 25"],
      [35, "26 to 45"],
    ],
    typed: "number",
    show: v => gqN(v) + " a month",
  });
  q("yes", {
    n: "How many say yes",
    q: "Out of 10 who ask, how many say yes and pay?",
    why: "Two people can get the same number of calls and earn very different amounts.",
    find: "Take the last 10 who asked. Count the ones who paid.",
    opts: [
      [0.1, "1"],
      [0.2, "2"],
      [0.3, "3"],
      [0.5, "5"],
      [0.7, "7"],
      [0.9, "9"],
      [1, "All 10"],
    ],
    show: v => bzTen(v),
  });
  q("per", {
    n: "Your room in a month",
    q: `How many ${many} can you really do in one month?`,
    what: "All of it: the ones you do now, and the open times you would still say yes to.",
    why: "This is your room. When it is full, more people asking adds nothing.",
    find: "Open last month's calendar. Count the ones you did and the open times.",
    opts: [4, 8, 12, 16, 20, 30].map(v => [v, String(v)]),
    typed: "number",
    show: v => gqN(v) + " a month",
  });
  q("charge", {
    n: "Your price",
    q: `What do you charge for one ${n}?`,
    why: "Price is one of the three levers of profit. The other two are how many people buy, and your room.",
    find: "Your last invoice, or the last payment you got for one.",
    opts: [50, 100, 150, 200, 300, 500].map(v => [v, money(v)]),
    typed: "money",
    show: v => money(v),
  });
  q("cost", {
    n: "What one costs you",
    q: `What does one ${n} cost you?`,
    what: "Supplies, a room, travel, the cut an app takes. Not your time.",
    why: `Your price less this is what one ${n} brings in.`,
    find: "Think of the last one. What did you buy, drive or pay for it?",
    opts: [0, 10, 20, 50, 100].map(v => [v, v ? money(v) : "Nothing"]),
    typed: "money",
    show: v => (v ? money(v) : "Nothing"),
  });
  q("fixed", {
    n: "What the business costs each month",
    q: "What does the business cost you in a month with no work at all?",
    what: "A website, insurance, software, a phone line, rent for a space.",
    why: "These come out of your account in a slow month too.",
    find: "Look for the charges that repeat on the card you use for work.",
    opts: [0, 50, 100, 250, 500, 1000].map(v => [v, v ? money(v) : "Nothing"]),
    typed: "money",
    show: v => (v ? money(v) : "Nothing"),
  });
  q("paid", {
    n: "Paid hours in one",
    q: `How many hours of one ${n} does someone pay you for?`,
    why: "This is the hour the price looks like.",
    find: "The length you book it for, or the hours on the invoice.",
    opts: [0.5, 1, 2, 3, 4, 8].map(v => [v, v === 0.5 ? "Half an hour" : gqHours(v)]),
    show: v => gqHours(v),
  });
  q("unpaid", {
    n: "Unpaid hours around it",
    q: `How many unpaid hours go around one ${n}?`,
    what: "Messages, prep, getting there, cleanup.",
    why: "They are part of the job too. With them in, you see what an hour of yours really brings.",
    find: "Think of the last one, from the first message until you were home.",
    opts: [0, 0.5, 1, 2, 4].map(v => [v, v === 0.5 ? "Half an hour" : gqHours(v)]),
    show: v => gqHours(v),
  });
  q("off", {
    n: "Weeks a year with no work",
    q: "How many weeks a year do you not work?",
    what: "Time off, holidays, sick days and slow weeks.",
    why: "A job pays for these. Here the other weeks carry them.",
    find: "Look back over last year's calendar. Count the weeks with no work in them.",
    opts: [0, 2, 4, 6, 8].map(v => [v, v ? v + " weeks" : "None"]),
    typed: "number",
    show: v => (v ? v + (v === 1 ? " week" : " weeks") : "None"),
  });
  q("gpay", {
    n: "What the offer pays an hour",
    q: "What does the app or the gig pay an hour, after its cut?",
    why: "It shows next to your floor, so you can see the offer against what your life costs.",
    find: "The offer itself, or your last week in the app: what it paid, divided by your hours.",
    opts: [15, 20, 25, 35, 50, 75].map(v => [v, money(v)]),
    typed: "money",
    show: v => money(v) + " an hour",
  });
  return Q;
}
const gqPick = (c, keys) => {
  const Q = gqOne(c);
  return keys.map(k => Q[k]);
};
/* ---------- Taxes first ---------- */
function gqTax(c) {
  const rows = gxRows(c),
    src = gxGet(c).src,
    T = gxGet(c),
    said = rows.length > 0 && rows.every(r => src[r.k] !== undefined),
    off = rows.filter(r => gxIsUntaxed(c, r.k));
  if (!rows.length) return [];
  return [
    {
      k: "src",
      n: "Income with no taxes taken out",
      q: "Which of these arrive with no taxes taken out?",
      many: true,
      opts: rows.map(r => [r.k, esc(r.k) + " · " + money(r.amt)]),
      has: k => gxIsUntaxed(c, k),
      now: said ? { v: off.map(r => r.k), cf: 3 } : null,
      show: v => (v.length ? v.map(esc).join(", ") : "None of them"),
      put: k => gxPut(c, { src: Object.assign({}, gxGet(c).src, { [k]: !gxIsUntaxed(c, k) }) }),
      keep: () => gxPut(c, { src: Object.fromEntries(rows.map(r => [r.k, gxIsUntaxed(c, r.k)])) }),
      drop: () => {},
      why: "A paycheck has its taxes taken out before you see it. Money you earn on your own does not, so part of every payment is not yours.",
      find: "A pay stub has a line for the federal tax taken out. An app, a client or cash has none.",
    },
  ].concat(
    off.length
      ? [
          {
            k: "pct",
            n: "The share you set aside",
            q: "How much of each payment do you want to set aside for taxes?",
            opts: GX_PCTS.map(v => [v, v + "%"]),
            sure: 3,
            now: T.pct != null ? { v: T.pct, cf: T.cf } : { v: 25, cf: 1 },
            from: T.pct != null ? null : "SLAM's own guess",
            show: v => v + "%",
            put: (v, cf) => gxPctPut(c, v, cf),
            drop: () => gxPctPut(c, null),
            term: "setaside",
            why: "Nobody takes it out for you, and it comes due four times a year. A share of each payment is there when it does.",
            find: "Last year's tax return: your total tax, divided by your total income. No return yet? Take the guess, and go higher where your state or city has its own tax.",
          },
        ]
      : []
  );
}
/* What the safe harbor works from. */
function gqHarbor(c) {
  const sh = gxShGet(c),
    q = (k, o) =>
      Object.assign(
        {
          k,
          now: sh[k] == null ? null : { v: sh[k], cf: sh.cf[k] || 2 },
          put: (v, cf) => gxShPut(c, k, v, cf),
          drop: () => gxShPut(c, k, null),
        },
        o
      );
  return [
    q("last", {
      n: "Last year's total tax",
      q: "What was your total tax last year?",
      opts: [0, 2500, 5000, 10000, 20000].map(v => [v, money(v)]),
      typed: "money",
      show: v => money(v),
      why: "It is the second of the two tests, and the smaller one counts. So it can only bring the number down.",
      find: "Last year's Form 1040, line 24.",
    }),
    sh.last != null
      ? q("agi", {
          n: "Last year's income over the line",
          q: "Was last year's adjusted gross income over " + money(GIG_SAFE_HARBOR.highAgi) + "?",
          opts: [
            ["no", "No"],
            ["yes", "Yes"],
          ],
          sure: 3,
          plain: true,
          show: v => (v === "yes" ? "Yes" : "No"),
          why: "Over that line the test asks for more of last year's tax. Until you know, the game uses the higher share.",
          find: "Last year's Form 1040, line 11.",
        })
      : null,
    q("job", {
      n: "Tax a job takes out this year",
      q: "How much federal income tax does a job take out of your pay this year?",
      opts: [0, 2500, 5000, 10000, 20000].map(v => [v, v ? money(v) : "None"]),
      typed: "money",
      show: v => (v ? money(v) : "None"),
      why: "What a job takes out counts first, so there is less for you to send.",
      find: "Your newest pay stub: federal income tax, the total for the year so far. Add what is still to come.",
    }),
  ].filter(Boolean);
}
/* ---------- More: an invoice, and your own split ---------- */
function gqInvoice() {
  const d = W && W.inv;
  if (!d) return [];
  const q = (k, o) =>
    Object.assign(
      {
        k,
        plain: true,
        now: d[k] == null || d[k] === "" ? null : { v: d[k], cf: 3 },
        put: v => {
          W.inv[k] = v;
        },
        drop: () => {
          W.inv[k] = null;
        },
      },
      o
    );
  return [
    q("name", {
      n: "Who it is for",
      q: "Who is it for?",
      opts: [],
      typed: "text",
      max: 24,
      ph: "A short name",
      show: v => esc(v),
      idk: "Leave the name out",
      why: "So you know which one it is when it is time to ask.",
      find: "The name at the top of the invoice.",
    }),
    q("amt", {
      n: "The amount",
      q: "How much is it for?",
      opts: [100, 250, 500, 1000, 2500].map(v => [v, money(v)]),
      typed: "money",
      idk: false,
      show: v => money(v),
      why: "It adds up what is still coming to you.",
      find: "The total at the bottom of the invoice.",
    }),
    q("terms", {
      n: "When it is due",
      q: "When is it due?",
      what: "Counted from today, the day you send it.",
      opts: GIG_TERMS.map(v => [v, v ? v + " days" : "On receipt"]),
      idk: false,
      show: v => (v ? "In " + v + " days" : "On receipt"),
      why: "The game shows you the day it is past its date, and one calm next step.",
      find: "The terms on the invoice, or what you agreed.",
    }),
  ];
}
const GQ_PF = {
  profit: [
    "How much of each payment do you keep as profit?",
    "Money you keep before anything else is spent.",
    "Start with a share you would not notice. You can raise it later.",
  ],
  owner: [
    "How much of each payment is your own pay?",
    "It is what you live on, so it has its own place.",
    "What you moved to yourself last month, divided by what came in.",
  ],
  tax: [
    "How much of each payment goes to taxes?",
    "Nobody takes the tax out of this money for you.",
    "The share you set aside on the tab Taxes first.",
  ],
  opex: [
    "How much of each payment runs the work?",
    "The work has to run on this part, so it shows when costs grow.",
    "Last month's costs of the work, divided by what came in.",
  ],
};
function gqSplit(c) {
  const p = (c.x && c.x.pf) || {},
    pct = v => Math.round(v * 100) + "%";
  if (p.mode !== "mine") return [];
  return GIG_PF_KEYS.map(k => ({
    k,
    n: GX_PF_WORDS[k],
    q: GQ_PF[k][0],
    plain: true,
    opts: GX_PF_PICKS[k]
      .map(v => [v, pct(v)])
      .concat(
        k === "tax" && !GX_PF_PICKS.tax.includes(gxPct(c) / 100)
          ? [[gxPct(c) / 100, "My set-aside, " + gxPct(c) + "%"]]
          : []
      ),
    now: { v: p[k] == null ? GIG_PF_SAMPLE[k] : p[k], cf: p[k] == null ? 1 : 3 },
    from: p[k] == null ? "The book's sample" : null,
    show: pct,
    put: v => {
      c.x.pf = Object.assign({}, c.x.pf, { [k]: v });
    },
    drop: () => {
      delete c.x.pf[k];
    },
    idk: false,
    why: GQ_PF[k][1],
    find: GQ_PF[k][2],
  }));
}
oqAdd("gxtax", gqTax);
oqAdd("gxsh", gqHarbor);
oqAdd("gxpay", c => gqPick(c, ["n", "charge", "cost", "paid", "unpaid"]));
oqAdd("gxfloor", c => gqPick(c, ["n", "per", "cost", "off", "charge"]));
oqAdd("gxoffer", c => gqPick(c, ["paid", "gpay"]));
oqAdd("gxinv", gqInvoice, { draft: true, done: "See this invoice", back: ["gxinvno", ""] });
oqAdd("gxpf", gqSplit);
