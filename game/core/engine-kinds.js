/* ============================================================================
   SLAM the Game: core/engine-kinds.js
   PURPOSE     The kinds as data: the kinds of debt, income, cash and accounts, the typical
               numbers, the questions that make a number exact, the spending groups, the
               split of a paycheck, the protection questions, the payoff methods, and the
               catch of each node.
   OUTPUT      1 functions. Names: DEBT_KINDS, INC_KINDS, CASH_K, ACCT_KINDS, TYP, NOT_SURE,
               COVER, SHARP_Q, SHARP_FIND, rsum, SPEND_K, DEBT_IN_SPEND, SPEND_ONE, SPLIT, PROT_Q,
               and 6 more.
   DEPENDS ON  core/engine.js and the files before it. This file was a part of
               core/engine.js until 2026-12-11: the browser loads it right after, in the old
               order, so each name is found as before.
   RULES       The same rules as core/engine.js: no DOM, plain data in and out.
   ========================================================================= */
const DEBT_KINDS = [
  ["Credit card balance", 6000, true],
  ["Student loans", 28000, false],
  ["Car loan", 15000, false],
  ["Medical bills", 2000, false],
  ["Personal loan", 8000, true],
  ["Payday loan or cash advance", 1000, true],
  ["Buy now, pay later", 500, true],
  ["Owed to family or friends", 3000, false],
];
const INC_KINDS = [
  "A main job",
  "A second job",
  "Side gigs",
  "My own business",
  "Unemployment or benefits",
  "Help from family",
  "Retirement income",
  "Other income",
];
const CASH_K = ["Checking", "Savings", "Cash at home"],
  CASH_W = { Checking: 0.3, Savings: 0.65, "Cash at home": 0.05, Cash: 1 },
  INC_W = {
    "A main job": 1,
    "My own business": 1,
    "Retirement income": 1,
    "A second job": 0.3,
    "Side gigs": 0.12,
    "Unemployment or benefits": 0.4,
    "Help from family": 0.15,
  },
  INV_K = ["Retirement plan at work", "IRA or Roth IRA", "Other investments", "HSA"],
  INV_W = { "Retirement plan at work": 5, "IRA or Roth IRA": 3, "Other investments": 2, HSA: 1 };
const ACCT_KINDS = CASH_K.concat(INV_K);
/* Typical starting guesses by kind of work: [money in, money out] per month. Placeholders only, shown as rough until the player sharpens them. */
const TYP = {
  Student: [1200, 1400],
  "First job": [3600, 3100],
  "A few jobs or gigs": [1900, 2000],
  Established: [5500, 4400],
  "Between jobs": [1500, 3000],
  "Self-employed": [4200, 3600],
  Retired: [3800, 3800],
};
/* The words of every question of the opening, the demo and setup (run 16, C8 and C9). NOT_SURE: the one choice of a
   player who does not know. It counts as a Guess: the game uses a typical value where it has one, and keeps nothing
   where it has none (the question stays open, or the stock number of the profile stays a Guess). It took the place
   of "No idea, use typical", "I don't know", "Not sure" and "Skip". TAP_ONE: the helper line under the choices. */
const NOT_SURE = "I'm not sure",
  TAP_ONE = "Tap one to keep going.";
const COVER = { "Less than a month": 0.5, "1 to 3 months": 2, "3 to 6 months": 4.5, "Longer than 6 months": 8 };
const SHARP_Q = {
  take: "Money coming in",
  spend: "Money going out",
  cash: "Cash you can reach",
  debt: "What you owe",
  inv: "What you have invested",
  match: "Your job's match",
  tax: "Your tax-friendly accounts",
};
const SHARP_FIND = {
  take: "Your pay stub, or the deposits in your bank app.",
  spend: "Add up last month's withdrawals in your bank app. A rough number is fine.",
  cash: "Your bank app: checking plus savings.",
  debt: "Each lender's app or latest statement shows the balance and the rate (APR).",
  inv: "Each account's app or latest statement.",
  match: 'Your benefits portal, your offer letter, or ask HR: "Do we have a 401(k) match?"',
  tax: "Each account's app shows what you put in this year.",
};
const rsum = a => a.reduce((x, y) => x + y.amt, 0);
const SPEND_K = ["Home", "Food", "Getting around", "Bills and subscriptions", "Fun and everything else"];
/* THE RULE FOR WHAT A PLAYER PAYS ON DEBTS: it is inside the spending. The plan run (runDebts in engine-life.js) and
   the month check (rcgBills in features/recalc.js) stand on it, so each question about spending says it. */
const DEBT_IN_SPEND = "Count what you pay on debts now.";
const SPEND_ONE = {
  Home: "Rent or what you pay at home, plus utilities.",
  Food: "Groceries and eating out.",
  "Getting around": "Car payment, gas, car insurance, transit, rides.",
  "Bills and subscriptions": "Phone, internet, streaming, other insurance, memberships.",
  "Fun and everything else":
    "Going out, shopping, hobbies, gifts, the rest. " + DEBT_IN_SPEND + " A car payment goes under Getting around.",
};
const SPLIT = [0.4, 0.2, 0.15, 0.1, 0.15],
  SPLIT_FAM = [0.15, 0.2, 0.25, 0.15, 0.25];
const PROT_Q = {
  health: ["Health insurance", ["Through my job", "Through a parent", "On my own", "None right now"]],
  car: ["Car insurance", ["Yes", "No", "No car"]],
  renters: ["Renters or home insurance", ["Yes", "No", "Don't need it"]],
  disab: ["Disability insurance", ["Yes", "No", "I'll find out"]],
  life: ["Life insurance", ["Yes", "No", "No one depends on me"]],
};
const APR_BANDS = ["Under 8%", "8% to 15%", "15% to 25%", "Over 25%"];
function depthLevel(c) {
  const l1 = sharpPct(c) >= 100,
    l2 =
      l1 &&
      c.debts.every(x => x.amt === 0 || (x.apr && x.apr !== "?")) &&
      c.cashes.every(x => !/Savings/.test(x.k) || x.hy),
    l3 = l2 && Object.keys(PROT_Q).every(k => c.prot[k]);
  return l3 ? 3 : l2 ? 2 : l1 ? 1 : 0;
}
const PROT_HELP = {
  health: "Covers doctor and hospital bills. Many people under 26 are on a parent's plan.",
  car: "Required if you drive. It pays when there's a crash.",
  renters: "Covers your stuff if it's stolen or there's a fire. Usually about $15 a month.",
  disab:
    "This is insurance, not being on disability. It pays part of your income if you get hurt or sick and can't work. It often comes with a job.",
  life: "Pays the people who depend on you if you die. If no one depends on you, you likely don't need it.",
};
const METHODS = ["Highest rate first", "Smallest balance first", "Least hassle first"];
const SCORE_BANDS = ["Under 580", "580 to 669", "670 to 739", "740 to 799", "800 or more", "I'll find out"];
/* catches: one quick follow-up when a step is done, so the game records what actually happened */
const NODE_CATCH = {
  cd_method: { q: "Which one did you pick?", opts: METHODS, key: "method" },
  cd_apr: {
    q: "What did they say?",
    opts: ["They lowered it", "They said no", "Couldn't get through"],
    key: "aprcall",
  },
  cd_auto: {
    q: "How many of your debts are on autopay now?",
    opts: ["All of them", "Some of them", "Just one"],
    key: "autopay",
  },
  cd_stop: { q: "What are you using instead of the card?", opts: ["Debit card", "Cash", "A mix"], key: "instead" },
  sf_buffer: {
    q: "About how much do you keep in checking as a buffer?",
    opts: ["Under $100", "$100 to $300", "$300 to $500", "Over $500"],
    key: "buffer",
  },
  sf_hysa: {
    q: "Which account did you open or move?",
    opts: ["A new savings account", "One I already had"],
    key: "hysa",
  },
  sf_deduct: {
    q: "What's your biggest deductible?",
    opts: ["Under $500", "$500 to $1,000", "$1,000 to $2,500", "Over $2,500", "I'll find out"],
    key: "deduct",
    h: "A health card often lists several. Use the in-network one. On a family plan, use the family number. Not sure? Pick the biggest one you see.",
  },
  sf_renters: {
    q: "About what does it cost a month?",
    opts: ["Under $15", "$15 to $30", "Over $30"],
    key: "rentersCost",
  },
  sf_disab: { q: "Where does the coverage come from?", opts: ["My job", "I bought it myself"], key: "disabFrom" },
  sf_term: {
    q: "How long does the policy last?",
    opts: ["10 years", "20 years", "30 years", "Not sure"],
    key: "termLen",
  },
  sf_benef: {
    q: "Which accounts did you check?",
    opts: ["All of them", "Retirement accounts only", "Bank accounts only"],
    key: "benef",
  },
  cd_full: {
    q: "Is the card set to pay the full balance on its own?",
    opts: ["Yes, automatic", "No, I do it by hand"],
    key: "fullpay",
  },
  cd_740: { q: "What's your score now?", opts: SCORE_BANDS, key: "score" },
};
