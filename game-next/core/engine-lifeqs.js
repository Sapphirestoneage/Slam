/* ============================================================================
   SLAM the Game: core/engine-lifeqs.js
   PURPOSE     Version 14: the life questions (LIFE) and their answers, the tax share of a
               profile, and the net worth with a home.
   OUTPUT      7 functions. Names: LIFE, setTaxPct, setTaxHeld, lifeQs, lifeAnswered,
               lifeSet, leverLine, netWorthHome.
   DEPENDS ON  core/engine.js and the files before it. This file was a part of
               core/engine.js until 2026-12-11: the browser loads it right after, in the old
               order, so each name is found as before.
   RULES       The same rules as core/engine.js: no DOM, plain data in and out.
   ========================================================================= */
/* questions that only show up when your earlier answers call for them. One tap each. */
const LIFE = [
  {
    id: "limit",
    when: c => (c.incKinds || []).includes("Unemployment or benefits"),
    q: "Do your benefits stop if you save too much?",
    h: "Some programs, like SSI and some Medicaid, have a savings limit.",
    o: [
      ["Yes, the limit is about $2,000", 2000],
      ["Yes, about $3,000 (a couple)", 3000],
      ["No limit", 0],
      ["Not sure", -1],
    ],
    set: (c, v) => {
      c.x.limit = v < 0 ? 2000 : v;
      c.x.limitSure = v >= 0;
    },
  },
  {
    id: "forgive",
    when: c => (c.debts || []).some(x => /student/i.test(x.k)),
    q: "Are your student loans on a forgiveness track?",
    h: "Like public service forgiveness, or an income-based plan that forgives what's left.",
    o: [
      ["Yes", "yes"],
      ["No", "no"],
      ["Not sure", "?"],
    ],
    set: (c, v) => {
      c.x.forgive = v;
    },
  },
  {
    id: "taxwhen",
    when: c => c.work === "Self-employed" || (c.incKinds || []).some(k => /business|gigs/i.test(k)),
    q: "The income you entered: is that before or after tax money is set aside?",
    h: "If nobody takes taxes out of what you earn, it's before.",
    o: [
      ["After taxes", 0],
      ["Before. I should hold back about 15%", 15],
      ["Before. About 20%", 20],
      ["Before. About 25%", 25],
      ["Before. About 30%", 30],
    ],
    set: (c, v) => {
      setTaxPct(c, v);
    },
  },
  {
    id: "taxheld",
    when: c => (c.x.taxPct || 0) > 0 && c.led,
    q: "Is some of the cash you entered really tax money you'll owe?",
    o: [
      ["No", 0],
      ["About $1,000", 1000],
      ["About $2,500", 2500],
      ["About $5,000", 5000],
      ["About $10,000", 10000],
    ],
    set: (c, v) => {
      setTaxHeld(c, v);
    },
  },
  {
    id: "dry",
    when: c => c.steady !== "Steady",
    q: "How many slow months do you get in a year?",
    h: "Months when a lot less comes in.",
    o: [
      ["None", 0],
      ["1", 1],
      ["2", 2],
      ["3", 3],
      ["4", 4],
      ["6 or more", 6],
    ],
    set: (c, v) => {
      c.x.dry = v;
    },
  },
  {
    id: "partner",
    when: c => /Married|Partnered/.test(c.rel || "") || /partner/i.test(c.share || ""),
    q: "Does a partner's income help pay for the spending you entered?",
    h: "If you only entered your own half of things, pick No.",
    o: [
      ["No, it's only my money", 0],
      ["Yes, about $1,500 a month", 1500],
      ["Yes, about $2,500", 2500],
      ["Yes, about $4,000", 4000],
      ["Yes, about $6,000", 6000],
      ["Yes, about $8,000", 8000],
    ],
    set: (c, v) => {
      c.incs = (c.incs || []).filter(x => !x.partner);
      if (v > 0) {
        if (c.led) c.incs.push({ k: "Partner's income", amt: v, s: true, partner: true });
        else c.take += v - (c.x.partner || 0);
      } else if (!c.led) c.take -= c.x.partner || 0;
      c.x.partner = v;
    },
  },
  {
    id: "kids",
    when: c => c.deps === "Kids",
    q: "How many kids?",
    o: [
      ["1", 1],
      ["2", 2],
      ["3", 3],
      ["4", 4],
      ["5 or more", 5],
    ],
    set: (c, v) => {
      c.x.kids = v;
    },
  },
  {
    id: "care",
    when: c => c.deps === "Kids",
    q: "Childcare or tuition you pay now, each month?",
    h: "This is already inside your spending. The game needs to know it ends one day.",
    o: [
      ["None", 0],
      ["About $500", 500],
      ["About $1,000", 1000],
      ["About $2,000", 2000],
      ["About $3,000", 3000],
      ["About $4,500", 4500],
    ],
    set: (c, v) => {
      c.x.ends = (c.x.ends || []).filter(e => e.k !== "Childcare or tuition");
      if (v > 0)
        c.x.ends.push({
          k: "Childcare or tuition",
          amt: Math.min(v, Math.round(c.spend * 0.6)),
          yrs: c.x.careYrs || 5,
        });
    },
  },
  {
    id: "careyrs",
    when: c => (c.x.ends || []).some(e => e.k === "Childcare or tuition"),
    q: "For about how many more years?",
    o: [
      ["2", 2],
      ["5", 5],
      ["10", 10],
      ["15", 15],
    ],
    set: (c, v) => {
      c.x.careYrs = v;
      (c.x.ends || []).forEach(e => {
        if (e.k === "Childcare or tuition") e.yrs = v;
      });
    },
  },
  {
    id: "homeval",
    when: c => c.home === "Owning",
    q: "About what is your home worth?",
    o: [
      ["$150,000", 150000],
      ["$250,000", 250000],
      ["$400,000", 400000],
      ["$600,000", 600000],
      ["$900,000", 900000],
      ["$1.5 million", 1500000],
    ],
    set: (c, v) => {
      c.x.home = Object.assign({ val: 0, bal: 0, pmt: 0, yrs: 0 }, c.x.home, { val: v });
    },
  },
  {
    id: "homebal",
    when: c => c.home === "Owning" && c.x.home && c.x.home.val > 0,
    q: "About how much is left on the mortgage?",
    o: [
      ["Nothing, it's paid off", 0],
      ["$100,000", 100000],
      ["$200,000", 200000],
      ["$300,000", 300000],
      ["$500,000", 500000],
      ["$800,000", 800000],
    ],
    set: (c, v) => {
      c.x.home.bal = v;
      if (!v) {
        c.x.home.pmt = 0;
        c.x.home.yrs = 0;
      }
    },
  },
  {
    id: "homepmt",
    when: c => c.home === "Owning" && c.x.home && c.x.home.bal > 0,
    q: "The mortgage payment each month?",
    h: "Just the loan part if you know it. It's already in your spending.",
    o: [
      ["About $1,000", 1000],
      ["About $1,500", 1500],
      ["About $2,000", 2000],
      ["About $3,000", 3000],
      ["About $4,000", 4000],
    ],
    set: (c, v) => {
      c.x.home.pmt = Math.min(v, Math.round(c.spend * 0.7));
    },
  },
  {
    id: "homeyrs",
    when: c => c.home === "Owning" && c.x.home && c.x.home.bal > 0 && c.x.home.pmt > 0,
    q: "How many years until it's paid off?",
    o: [
      ["5", 5],
      ["10", 10],
      ["15", 15],
      ["20", 20],
      ["25", 25],
      ["30", 30],
    ],
    set: (c, v) => {
      c.x.home.yrs = v;
    },
  },
  {
    id: "fixed",
    when: c => c.take - c.spend <= 0 || c.deps === "Supporting a parent" || /Family/.test(c.share || ""),
    q: "Money you send or give every month that isn't up for debate?",
    h: "Family support, giving, a parent's care. The game won't ask you to cut it.",
    o: [
      ["None", 0],
      ["About $100", 100],
      ["About $300", 300],
      ["About $500", 500],
      ["About $1,000", 1000],
      ["About $2,000", 2000],
    ],
    set: (c, v) => {
      c.x.fixed = Math.min(v, c.spend);
    },
  },
  {
    id: "pension",
    when: c => c.age >= 30 && isEmployee(c),
    q: "Will you get a pension from work one day?",
    h: "A monthly check for life, on top of anything you save yourself.",
    o: [
      ["No", 0],
      ["Yes, about $1,000 a month", 1000],
      ["Yes, about $2,000", 2000],
      ["Yes, about $3,000", 3000],
      ["Yes, about $4,000", 4000],
      ["Not sure", 0],
    ],
    set: (c, v) => {
      c.x.pen = v > 0 ? { amt: v, age: (c.x.pen && c.x.pen.age) || 65 } : null;
    },
  },
  {
    id: "col",
    when: c => true,
    q: "Where you live, things cost:",
    o: [
      ["Less than most places", "low"],
      ["About average", "mid"],
      ["More than most. A big, expensive city", "high"],
    ],
    set: (c, v) => {
      c.x.col = v;
    },
  },
  {
    id: "ss",
    when: c => c.work !== "Retired" && c.age < 67,
    q: "Count Social Security in your plan?",
    h: "The game estimates it from what you earn. Many early-retirement planners leave it out to be safe.",
    o: [
      ["Yes, at three quarters, to be careful", 0.75],
      ["Yes, in full", 1],
      ["No, leave it out", 0],
    ],
    set: (c, v) => {
      c.x.ss = v;
    },
  },
];
function setTaxPct(c, v) {
  const X = c.x,
    rows = (c.incs || []).filter(
      r => /business|gigs/i.test(r.k) || (c.work === "Self-employed" && !r.partner && r.k !== "Retirement income")
    );
  rows.forEach(r => {
    if (r.gross == null) r.gross = r.amt;
    r.amt = Math.round(r.gross * (1 - v / 100));
  });
  if (!c.led || !rows.length) {
    if (X.grossTake == null) X.grossTake = c.take;
    c.take = Math.round(X.grossTake * (1 - v / 100));
  }
  X.taxPct = v;
  if (c.led) syncAll(c);
}
function setTaxHeld(c, v) {
  c.cashes = (c.cashes || []).filter(r => {
    if (r.hold) {
      const big = c.cashes.filter(x => !x.hold).sort((a, b) => b.amt - a.amt)[0];
      if (big) big.amt += r.amt;
      return false;
    }
    return true;
  });
  if (v > 0) {
    const big = c.cashes.slice().sort((a, b) => b.amt - a.amt)[0],
      take = big ? Math.min(v, big.amt) : 0;
    if (big && take > 0) {
      big.amt -= take;
      c.cashes.push({ k: "Tax money set aside", amt: take, s: true, hold: true });
    }
  }
  if (c.led) syncAll(c);
}
function lifeQs(c) {
  const X = (c.x = c.x || {});
  X.done = X.done || {};
  X.skip = X.skip || {};
  return LIFE.filter(q => q.when(c) && !X.done[q.id] && !X.skip[q.id]);
}
function lifeAnswered(c) {
  const X = c.x || {};
  return LIFE.filter(q => X.done && X.done[q.id] != null && q.when(c));
}
function lifeSet(c, id, i) {
  const q = LIFE.find(x => x.id === id);
  if (!q) return;
  c.x = c.x || {};
  c.x.done = c.x.done || {};
  q.set(c, q.o[i][1]);
  c.x.done[id] = q.o[i][0];
  if (c.led) syncAll(c);
}
function leverLine(c) {
  const X = c.x || {},
    f = { low: 0.8, mid: 1, high: 1.5 }[X.col || "mid"];
  return Math.round((2600 + 1000 * (X.kids || 0)) * f);
}
function netWorthHome(c, d) {
  const h = (c.x || {}).home;
  return h && h.val > 0 ? { eq: h.val - (h.bal || 0), nw: d.nw + h.val - (h.bal || 0) } : null;
}
