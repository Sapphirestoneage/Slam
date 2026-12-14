/* ============================================================================
   SLAM the Game: core/engine.js
   PURPOSE     The start of the engine: the rules of the game as numbers (R, RM) and the
               eras (ERAS). The engine is the data model of one profile and all the math;
               derive(c) returns all computed numbers of one profile. Its other parts are in
               the files that the browser loads right after this one, in this order:
               engine-map.js, engine-trees.js, engine-kinds.js, engine-profile.js,
               engine-routines.js, engine-words.js, engine-derive.js, engine-conditions.js,
               engine-moves.js, engine-samples.js, engine-time.js, engine-timecost.js,
               engine-life.js, engine-whatif.js, engine-lifeqs.js, engine-shapes.js.
   OUTPUT      The names R, RM, ERAS.
   DEPENDS ON  Nothing.
   RULES       A screen does not calculate. A screen shows the numbers from derive() and
               from the math functions. No part of the engine has screen code. Until
               2026-12-11 this file held the whole engine (3,960 lines). The code did not
               change when it was cut: each part is a run of whole lines of the old file, in
               the old order. Each page that loads this file loads all the parts after it:
               index.html, coach.html, session.html, era/index.html.
   ========================================================================= */
const R = 0.07,
  SWR = 0.04,
  ROTH = 7500;
/* A month of growth: 1.07 to the power 1/12, so twelve months make the same 7% as one year (M53 of the main app).
   R / 12 a month compounds to 7.23% a year. The second engine (tools/audit) found it in goalSim on Nov 26 2026. */
const RM = Math.pow(1 + R, 1 / 12) - 1;

const ERAS = [
  {
    n: "Digging Out",
    p: "In debt",
    gate: "Where everyone below zero starts",
    one: "You owe more than you own. First stop the hole getting deeper, then climb.",
    is: ["Your debts are bigger than your savings", "Payments feel heavy most months", "No real cushion yet"],
  },
  {
    n: "Buffer",
    p: "A small cushion",
    gate: "Set aside $1,000",
    one: "A surprise bill no longer has to go on a card.",
    is: [
      "You have $1,000 or more set aside",
      "A flat tire would be annoying, not a crisis",
      "You know where that money is",
    ],
  },
  {
    n: "Free Money",
    p: "The full match",
    gate: "Get the full match from your job (or have no match to get)",
    one: "You take every dollar your job offers to match.",
    is: [
      "Your job matches retirement savings",
      "You put in enough to get all of it",
      "Or your job offers no match at all",
    ],
  },
  {
    n: "Debt Free",
    p: "Heavy debt gone",
    gate: "No debt charging 8% or more",
    one: "Nothing you owe charges 8% or more.",
    is: ["No card balances carried", "No payday or high-rate loans", "Any debt left is low-rate"],
  },
  {
    n: "Fortress",
    p: "A full emergency fund",
    gate: "Save your age divided by 5, in months of spending",
    one: "Losing a job would be a plan, not a panic.",
    is: [
      "Several months of spending in cash",
      "It sits apart from daily money",
      "You would not need a card in a bad month",
    ],
  },
  {
    n: "Future You",
    p: "Tax-friendly accounts filled",
    gate: "Fill your Roth IRA, HSA and workplace plan",
    one: "Future you gets paid first, with the tax breaks.",
    is: ["You fill your Roth IRA each year", "You use an HSA if you can", "Your workplace plan is at your target"],
  },
  {
    n: "Quiet Quitting FI",
    p: "On track with the bare minimum",
    gate: "Only a Roth IRA each year would still get you there",
    one: "Even doing the bare minimum from here, you would still make it.",
    is: [
      "Your investments are doing most of the work",
      "You could ease off and still retire on time",
      "You have real choices now",
    ],
  },
  {
    n: "Coast",
    p: "Enough already saved",
    gate: "Invested enough to retire on time with nothing more added",
    one: "You have already saved enough to retire on time.",
    is: [
      "You could stop saving for retirement today",
      "Your paycheck only has to cover your life",
      "Time does the rest",
    ],
  },
  {
    n: "Freedom",
    p: "Work is optional",
    gate: "Investments cover your spending",
    one: "Your investments can pay for your life.",
    is: [
      "Investments are 25 times your yearly spending",
      "You work because you want to",
      "A bad boss has no hold on you",
    ],
  },
  {
    n: "Legacy",
    p: "Beyond you",
    gate: "Freedom reached, and people or causes to build for",
    one: "You are building for people and causes beyond yourself.",
    is: ["Your own life is covered", "You are planning what you pass on", "Giving is part of the plan"],
  },
];
