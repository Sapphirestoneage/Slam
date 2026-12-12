/* ============================================================================
   SLAM the Game: core/engine-trees.js
   PURPOSE     The data of the map, the second part: the trees (one for each skill group),
               the chapters, the launch list, the elements, the drives and the identities.
   OUTPUT      0 functions. Names: TREES, TREE_ONE, CHAPTERS, LAUNCH, ELEMENTS, DRIVES,
               IDENT.
   DEPENDS ON  core/engine-map.js and the files before it. This file was a part of
               core/engine-map.js until 2026-12-13 (and of core/engine.js until 2026-12-11):
               the browser loads it right after, in the old order, so each name is found as
               before.
   RULES       The same rules as core/engine.js: no DOM, plain data in and out.
   ========================================================================= */
const TREES = {
  "debt-leverage": { r: "debt", s: ["Debt", "payoff"], best: "Best right now if anything you owe charges 8% or more." },
  "credit-cards": {
    r: "debt",
    s: ["Credit", "and cards"],
    best: "Best once your 8%+ debt is gone. Strong credit opens bonuses, points and travel.",
  },
  "cash-safety-net": {
    r: "safety",
    s: ["Cash", "cushion"],
    best: "Best from day one. Everything else stands on this.",
  },
  "insurance-protection": {
    r: "safety",
    s: ["Insurance"],
    best: "Best as soon as you have income or people to protect.",
  },
  "storms-windfalls": {
    r: "safety",
    s: ["Storms and", "windfalls"],
    best: "Best before the storm. Write the plan while the weather is calm.",
  },
  "financial-ops-tooling": {
    r: "cash",
    s: ["Money", "systems"],
    best: "Best early. Good systems make every later step cheaper.",
  },
  "money-psychology": {
    r: "cash",
    s: ["Money", "mindset"],
    best: "Best any time money feels heavier than the numbers say it should.",
  },
  "main-path": {
    r: "invest",
    s: ["Main", "path"],
    best: "Best once your $1,000 cushion is in place. Start with the match.",
  },
  "portfolio-design": { r: "invest", s: ["Portfolio"], best: "Best once you invest every month and want it tidy." },
  "alternatives-speculation": {
    r: "invest",
    s: ["Side", "bets"],
    best: "Best after your foundation is done, with money you can lose.",
  },
  "withdrawal-decumulation": {
    r: "invest",
    s: ["Spending", "it down"],
    best: "Best as you get close to living off your investments.",
  },
  "tax-strategy": {
    r: "taxes",
    s: ["Tax", "moves"],
    best: "Best once you are investing. The savings grow with your balance.",
  },
  "income-career": { r: "earn", s: ["Career"], best: "Best any time. A raise speeds up every other region." },
  "side-hustles": {
    r: "earn",
    s: ["Side", "income"],
    best: "Best when you have spare hours and a clear target for the money.",
  },
  entrepreneurship: { r: "earn", s: ["Your own", "business"], best: "Best with a cushion behind you." },
  "deals-smart-buying": {
    r: "deals",
    s: ["Smart", "buying"],
    best: "Best while you save your emergency fund. The cash is sitting there anyway, so this is the time for bank bonuses and good deals.",
  },
  "geo-arbitrage-location": {
    r: "deals",
    s: ["Where", "you live"],
    best: "Best before a move, a lease renewal or a job change.",
  },
  "real-estate": { r: "home", s: ["Real", "estate"], best: "Best once heavy debt is gone and your cushion is full." },
  "social-capital": { r: "people", s: ["Your", "network"], best: "Best any time. People open doors money can't." },
  "family-generational-wealth": {
    r: "people",
    s: ["Family", "money"],
    best: "Best when you partner up, have kids, or help parents.",
  },
  "health-longevity": { r: "life", s: ["Health"], best: "Best always. Health is the asset everything else rides on." },
  "time-capital": { r: "life", s: ["Your", "time"], best: "Best when you feel busy but not moving." },
  knowledge: { r: "life", s: ["Learning"], best: "Best in small daily bites." },
  "pre-retirement-design": {
    r: "life",
    s: ["Designing", "what's next"],
    best: "Best at the Quiet Quitting FI and Coast crossroads.",
  },
  "the-long-game": { r: "life", s: ["The long", "game"], best: "Best once the basics run themselves." },
};
const TREE_ONE = {
  "debt-leverage": "Paying debt off in the smartest order.",
  "credit-cards": "Building strong credit and using cards well.",
  "cash-safety-net": "Cash you can reach when life happens.",
  "insurance-protection": "Coverage for the big, rare disasters.",
  "storms-windfalls": "Plans for bad surprises and good ones.",
  "financial-ops-tooling": "Accounts, autopay and the tools that run your money.",
  "money-psychology": "How you think and feel about money.",
  "main-path": "The core investing path, one step at a time.",
  "portfolio-design": "What you invest in and how it fits together.",
  "alternatives-speculation": "Riskier bets, kept small.",
  "withdrawal-decumulation": "Turning savings into a paycheck.",
  "tax-strategy": "Legal ways to pay less tax.",
  "income-career": "Earning more from your job.",
  "side-hustles": "Extra income on the side.",
  entrepreneurship: "Building something of your own.",
  "deals-smart-buying": "Getting more for every dollar.",
  "geo-arbitrage-location": "Using where you live to your advantage.",
  "real-estate": "Buying, renting out and owning property.",
  "social-capital": "Relationships that help you and others.",
  "family-generational-wealth": "Money across partners, kids and parents.",
  "health-longevity": "Staying well, and what it saves you.",
  "time-capital": "Spending hours on what matters.",
  knowledge: "The books and ideas worth knowing.",
  "pre-retirement-design": "Planning the life after full-time work.",
  "the-long-game": "Decades-long thinking.",
};

const CHAPTERS = [
  {
    n: "Starting Out on Your Own",
    one: "You just started paying your own way.",
    is: ["First real job, or still in school", "First place, or still at home", "Still figuring out bills"],
  },
  {
    n: "Getting Established",
    one: "You have steady work and your own routine.",
    is: ["Same line of work for a year or more", "Your own place", "Bills mostly on autopilot"],
  },
  {
    n: "Partnering Up",
    one: "You're building a life with someone.",
    is: ["Moving in together", "Engaged or married", "Starting to mix money"],
  },
  {
    n: "Raising a Family",
    one: "Little people depend on you.",
    is: ["Kids at home", "Or planning for them soon", "Their costs shape your budget"],
  },
  {
    n: "Peak Earning Years",
    one: "You're earning the most you likely ever will.",
    is: ["A senior role", "Income steady and high", "The big expenses are known"],
  },
  {
    n: "Between Chapters",
    one: "Something big is changing right now.",
    is: ["Changing jobs, cities or relationships", "Or recently laid off", "The next step isn't settled yet"],
  },
  {
    n: "Winding Down",
    one: "Work is taking up less of your life.",
    is: ["Late career", "Caring for a parent", "Retiring, or close to it"],
  },
];
const LAUNCH = {
  Mega: "A big salary or big family help.",
  Soft: "Some help still coming in.",
  Stabilizing: "A rough start, steadying now.",
};

const ELEMENTS = {
  Earth: "Steady. Likes a plan and sticks to it.",
  Water: "Flexible. Goes with what life brings.",
  Fire: "Driven. Wants progress fast.",
  Air: "Curious. Loves ideas and options.",
  Spirit: "Purpose first. Money is a means, not the point.",
};
const DRIVES = [
  "Doing it right",
  "Helping others",
  "Achieving",
  "Being myself",
  "Understanding",
  "Feeling secure",
  "Freedom and fun",
  "Being in control",
  "Keeping the peace",
];
const IDENT = [
  { id: "surv", n: "The Survivor", one: "Getting through each month.", crit: [] },
  {
    id: "saver",
    n: "The Steady Saver",
    one: "Keeps a gap between money in and money out.",
    crit: [
      ["Save 10% or more of what you take home", d => d.rate >= 0.1],
      ["$1,000 cushion in place", d => d.g[1]],
    ],
  },
  {
    id: "prot",
    n: "The Protector",
    one: "Nothing knocks them over.",
    crit: [
      ["Full emergency fund", d => d.g[4]],
      ["3 or more protections in place", d => d.acDone >= 3],
    ],
  },
  {
    id: "inv",
    n: "The Investor",
    one: "Money works while they sleep.",
    crit: [
      ["A year of spending invested", (d, c) => c.inv >= c.spend * 12],
      ["Using tax-friendly accounts", (d, c) => c.tax !== "no"],
    ],
  },
  {
    id: "free",
    n: "The Free Agent",
    one: "Works because they want to.",
    crit: [["Enough invested to retire on time already", d => d.g[7]]],
  },
];
