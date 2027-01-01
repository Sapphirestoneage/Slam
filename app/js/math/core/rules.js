// SPDX-License-Identifier: AGPL-3.0-only
// Every assumption the app uses, in one place, with where it comes from. Change a number here and every screen follows.

export const RULES = {
  realReturn: 0.07, // a year, after inflation. Eli's client default (Oct 28 2026); same as data/reference-2026.json.
  withdrawal: 0.04, // the 4% rule (Trinity Study). FI number = yearly spending / 0.04 = 25 times spending.
  retireAge: 65, // the age "on track" is measured against until the player picks their own.
  ssAge: 67, // Social Security pays the full benefit at 67 for anyone born in 1960 or later (ssa.gov).
  // Little e: $1,000 for small emergencies (Eli, Nov 3 2026; RULES.littleE in js/registry/assumptions.js).
  littleE: 1000,
  // Free to spend this month = what came in - needs - bills - debt payments - what the plan saves. The needs are
  // home, food (at the amount the person gave) and getting around (Eli, Dec 12 2026, answer to 681a).
  needGroups: ['spend_home', 'spend_food', 'spend_move'],
  // A dollar tag on a thing to do (math/today/worth.js), until the real match is typed in. Both are guesses.
  // The whole match when nothing is known about it: 50 cents on the dollar up to 6% of pay is 3% of pay, the most
  // common formula in the plans Vanguard runs (How America Saves 2026). It is also the example the question uses.
  // The part still missing for someone who gets some of it: 2.4% of pay on average (Financial Engines, "Missing
  // Out", May 2015, 4.4 million savers). Both seen Dec 27 2026 in search results, not in the reports themselves.
  typicalMatch: 0.03,
  missedMatch: 0.024,
  notNowDays: 30, // "Not now" on a thing to do: it rests this long, then comes back (ticket 22)
  // The rough plan, before the person's own spending is in: 80% of take-home is spent (the 50/30/20 rule: 50 needs,
  // 30 wants, 20 saved). The split by group is a SLAM design call (Dec 12 2026), replaced as each answer comes in.
  roughSpend: { spend_home: 0.32, spend_food: 0.13, spend_move: 0.1, spend_bills: 0.08, spend_fun: 0.17 },
  bigEDivisor: 5, // Rule of 5: age / 5 = months of spending for big e (Eli, Nov 5 2026).
  heavyApr: 0.08, // heavy debt: 8% APR or more (Eli, Nov 3 2026), plus payday-type loans. 0% debts are not heavy.
  cardMinPct: 0.01, // card minimum: 1% of the balance plus a month of interest, at least $25 (common issuer formula).
  cardMinFloor: 25,
  iraLimit: 7500, // 2026 IRA limit (data/reference-2026.json, IRS Notice 2025-67). Quiet Quitting FI's yearly minimum.
  maxMonths: 70 * 12, // projections stop after 70 years.
  // Life after work stops (js/math/retire/later.js).
  planToAge: 95, // the money is tested out to 95: longer than most lives, the usual planning age.
  medicareAge: 65, // Medicare starts at 65 (medicare.gov). Before that, health insurance is yours to buy.
  // Guardrails, after Guyton and Klinger (Journal of Financial Planning, 2006), kept simple: when the share you
  // take drifts 20% above where it started, spend 10% less; 20% below, spend 10% more. Spending never goes below
  // the needs (NEEDS below).
  guardBand: 0.2,
  guardStep: 0.1,
  flexCut: 0.1, // "Ease off": spend 10% less in a year that follows a down year.
  // Learning to spend (js/math/retire/spendlearn.js): shown from five years before work stops (Eli's brief, Dec 26 2026).
  // Practice spends are these shares of the safe amount, none over practiceCap of a month's spending. Guess: SLAM's
  // own, set Dec 26 2026.
  spendNear: 5,
  practiceShares: [0.1, 0.25, 0.5],
  practiceCap: 0.1,
  // What comes out of a regular investing account is part growth (taxed) and part your own money back. Half and
  // half is a middle guess.
  gainShare: 0.5,
  partYears: 10, // part-time pay after work stops is counted for ten years.
  // The kinds of FI. Lean: the needs only (NEEDS below). Fat: at least half again
  // today's spending, and the person can set it higher.
  fatFi: 1.5,
  // Learning from bank files (js/math/money/actual.js). SLAM's own lines.
  yearMonths: 12, // months of files before once-a-year costs are looked for
  yearlyTimes: 2, // a cost is "once a year" when it shows in no more than 2 of every 12 months
  yearlyMin: 100, // and comes to at least $100 a year
  repeatSpread: 0.15, // a bill repeats when its months are within 15% of each other.
  monthsKept: 24, // two years of monthly totals are kept.
  placesKept: 60, // for each upload, what the 60 biggest places got each month is kept, to spot repeats.
  exactDays: 85, // about three months of rows make an average exact; one month makes it close.
  offerGap: 25, // the plan is offered a real number when it is off by more than $25 and
  offerShare: 0.1, // more than 10%.
  // Joy per dollar (js/math/money/joy.js).
  joyBills: 12, // up to 12 repeating bills from the bank files can be rated.
  // What matters to you (js/math/plan/values.js): a spending group marked "Could trim" comes down by a quarter for the
  // real floor. The same share SLAM's gap lever trims a line by (rules.gapTrimLine in js/registry/assumptions.js,
  // Batch 12 item 5, Nov 5 2026). A guess until the person picks their own (p.values.trim).
  valuesTrim: 0.25,
  // Protection (the safety net). Life insurance: 10 times a year of pay, a common planner rule of thumb.
  lifeTimes: 10,
  // Help family could give in an emergency is a promise, not cash in hand, so it counts by how sure it is: in full,
  // at half (until the person says) or at a quarter (Eli, Dec 12 2026).
  familyPart: { sure: 1, probably: 0.5, bad: 0.25 },
  // Spending after work stops, in three stretches (Michael Stein, The Prosperous Retirement): the share of the
  // first years' spending in each. A planner's rule of thumb; SLAM's own shares.
  phases: [
    { name: 'Go-go', from: 0, to: 75, part: 1 },
    { name: 'Slow-go', from: 75, to: 85, part: 0.8 },
    { name: 'No-go', from: 85, to: 95, part: 0.7 },
  ],
  // Return on Hassle (js/math/plan/depth.js): a high-yield account pays about 3.5 points more than a big bank's savings;
  // a call often takes about 3 points off a card's rate; a balance transfer costs about 3%. Typical, SLAM's lines.
  // The 3.5 points, looked at again Dec 27 2026 in search results: the FDIC's national rate for savings was 0.43% on
  // Dec 21 2026, and the top high-yield accounts paid 4.1% to 4.7% (Yahoo Finance, CBS News and Fortune, April to
  // October 2026). Cash that moves to one is valued with it everywhere (js/math/core/debt.js restingCash).
  hassle: { yieldGap: 0.035, rateCut: 0.03, transferFee: 0.03 },
  // Money comes out of a retirement account with no 10% additional tax from 59 and a half, and each conversion to a
  // Roth account waits five tax years before it can (IRS Publication 590-B (2025), read Dec 26 2026).
  earlyAge: 59.5,
  convertWait: 5,
  // Before that age, the part of what comes out that counts as income carries a 10% additional tax, on top of the
  // income tax (IRS Topic no. 557, last reviewed Nov 19 2026, read Jan 1 2027; exceptions exist and are not counted).
  earlyTax: 0.1,
  // Needs, wants and saved as shares of what comes in: the 50/30/20 guide (Elizabeth Warren and Amelia Warren Tyagi,
  // All Your Worth, 2005). The rest is saved. A starting split; the person can set their own on the card.
  split: { needs: 0.5, wants: 0.3 },
  // The lowest 30-year mortgage rate on record: 2.65%, the week of Jan 7 2021 (Freddie Mac, Primary Mortgage Market
  // Survey). The least a mortgage payment can be, to see that one was left out of Home (guess.js leftOut).
  lowestMortgage: 0.0265,
  indexFee: 0.0005, // a broad index fund: about 0.05% a year (the big three fund companies' total-market funds).
};

// Debt kinds. heavy: heavy at any rate (payday-type loans). rate: a typical APR to start from. minPct: a typical
// minimum as a share of the balance when the player does not know it (cards use the formula above). inSpending: the
// payment is already in a spending group (a mortgage is in Home), so it is not added again. The car loan rate is the
// one in data/reference-2026.json (Federal Reserve G.19): a rate nobody typed never makes a car loan high-interest debt.
// typ: a typical balance, to share out one rough total by the kinds a person picked (guess.js). SLAM's own round
// numbers, the game's too (game/core/engine-kinds.js). A mortgage has none: it takes what is left.
// A loan's level payment a month: the amount, the yearly rate, how many months.
export const levelPayment = (amount, rate, n = 360) =>
  rate ? (amount * rate) / 12 / (1 - (1 + rate / 12) ** -n) : amount / n;
export const DEBT_KINDS = {
  card: { name: 'Credit card', rate: 0.24, minPct: null, typ: 6000 },
  student: { name: 'Student loan', rate: 0.065, minPct: 0.011, typ: 28000 },
  car: { name: 'Car loan', rate: 0.0714, minPct: 0.02, typ: 15000 },
  mortgage: { name: 'Mortgage', rate: 0.065, minPct: 0.006, inSpending: true },
  personal: { name: 'Personal loan', rate: 0.14, minPct: 0.03, typ: 8000 },
  payday: { name: 'Payday or cash advance', heavy: true, rate: 3.0, minPct: 0.5, typ: 1000 },
  medical: { name: 'Medical bill', rate: 0, minPct: 0.04, typ: 2000 },
  bnpl: { name: 'Buy now, pay later', rate: 0, minPct: 0.25, typ: 500 },
  family: { name: 'Family or friends', rate: 0, minPct: 0.03, typ: 3000 },
  other: { name: 'Other debt', rate: 0.1, minPct: 0.03, typ: 5000 },
};

// Account kinds and which bucket each one counts in: cash (cushion), retire, invest, or home (net worth only).
export const ACCOUNT_KINDS = {
  checking: { name: 'Checking', bucket: 'cash' },
  savings: { name: 'Savings', bucket: 'cash', sub: 'A regular savings account' },
  hysa: { name: 'High-yield savings', bucket: 'cash', sub: 'Online savings that pays more' },
  cashhome: { name: 'Cash on hand', bucket: 'cash' },
  k401: { name: '401(k) or 403(b)', bucket: 'retire' },
  ira: { name: 'Traditional IRA', bucket: 'retire' },
  roth: { name: 'Roth IRA', bucket: 'retire' },
  hsa: { name: 'HSA', bucket: 'invest', sub: 'Health savings account' },
  brokerage: { name: 'Brokerage', bucket: 'invest', sub: 'Stocks and funds outside retirement' },
  crypto: { name: 'Crypto', bucket: 'invest' },
  home: { name: 'Home value', bucket: 'home', sub: 'What it would sell for' },
  otheracct: { name: 'Something else', bucket: 'invest' },
};

// Statuses a line can have. gone: drops out of the math. noPayment: still owed, no payment due right now.
export const STATUSES = {
  card: [
    ['using', 'Using it'],
    ['paydown', 'Paying it down, not adding'],
    ['frozen', "Can't spend on it (frozen or maxed)"],
    ['idle', 'Open, not using'],
    ['paid', 'Paid off'],
    ['closed', 'Closed'],
  ],
  debt: [
    ['paying', 'Paying it'],
    ['deferred', 'Paused or deferred'],
    ['paid', 'Paid off'],
  ],
  accounts: [
    ['active', 'Active'],
    ['idle', 'Not using'],
    ['locked', "Locked (can't reach it fast)"],
    ['closed', 'Closed'],
  ],
};
export const GONE = ['paid', 'closed'];
export const NO_RATE = ['medical', 'bnpl', 'family']; // kinds of debt that charge no interest

// Jobs a line can have (Eli, Dec 2 2026). One main hub and one main card at most. The list order is the ranking.
export const JOBS = {
  accounts: [
    ['hub', 'Main hub', 'Pay lands here, bills come out'],
    ['spend', 'Everyday spending', 'Day-to-day buying'],
    ['save', 'Savings bucket', 'Your emergency fund or a goal'],
    ['backup', 'Backup', 'Open, kept just in case'],
  ],
  card: [
    ['main', 'Main card', 'Everyday buying'],
    ['bills', 'Bills card', 'Subscriptions and bills'],
    ['backup', 'Backup', 'Kept open, rarely used'],
  ],
};
export const ONE_ONLY = ['hub', 'main'];
export const BUCKETS = [
  ['littlee', 'Starter emergency fund'],
  ['bige', 'Full emergency fund'],
  ['goal', 'A goal'],
];
export const JOB_KINDS = ['checking', 'savings', 'hysa', 'cashhome', 'card'];

// Paychecks a month for each pay rhythm.
export const PAYS_A_MONTH = { week: 52 / 12, two_weeks: 26 / 12, twice: 2, month: 1, varies: 1 };

// The needs: what a hard stretch never cuts into, and all that Lean FI covers. Home, food and getting around
// (Eli, Dec 5 2026), plus bills (Dec 8 2026): the phone, power and internet do not stop in a bad market, and a
// floor without them makes the stress test look safer than it is. Fun and everything else is the part that eases.
export const NEEDS = ['spend_home', 'spend_food', 'spend_move', 'spend_bills'];
// The person's own taps (p.needs, on the card Needs, wants, saved) move a whole group from one side to the other. With no
// tap there, what they said on What matters to you stands (Fixed is a need, Could drop is a want), so nobody is asked
// twice. Every place that splits needs from wants reads these two, so a tap changes them together.
const SAID = { fixed: 'need', drop: 'want' };
const GROUP_KEYS = [...NEEDS, 'spend_fun'];
export const isNeed = (p, k) =>
  (p.needs?.[k] ?? SAID[p.values?.groups?.[k]] ?? (NEEDS.includes(k) ? 'need' : 'want')) === 'need';
// Some group was moved or marked by the person's own tap, for the words beside the number.
export const ownNeeds = p => !!p.needs || Object.values(p.values?.groups ?? {}).some(t => SAID[t]);
export const needKeys = p => GROUP_KEYS.filter(k => isNeed(p, k));
export const wantKeys = p => GROUP_KEYS.filter(k => !isNeed(p, k));

// Level 2: spending once work is optional, compared with today.
export const RETIRE_SPEND = { less30: 0.7, less15: 0.85, same: 1, more15: 1.15 };

// Simulators: the typical costs they assume, each with where it comes from. Shown in "Show the math".
export const SIM = {
  propTax: 0.011, // US median effective property tax, about 1.1% of value a year (Tax Foundation, 2024)
  insure: 0.005, // home insurance, about 0.5% of value a year (NAIC averages)
  maintain: 0.01, // the 1% rule of thumb for upkeep
  pmi: 0.005, // PMI under 20% down, about 0.5% of the loan a year (Urban Institute range 0.2 to 1.5%)
  buyCost: 0.03,
  sellCost: 0.06, // closing costs to buy, agent and closing costs to sell (typical ranges)
  homeUp: 0.03,
  rentUp: 0.03, // home values and rents rising about 3% a year (long-run, with inflation)
  inflation: 0.02, // Eli's planning number, added to the after-inflation return when a loan's rate is in play
  sideTax: 0.25, // set aside from side income for tax (self-employment 15.3% plus income tax, rounded)
  workHours: (40 * 52) / 12, // a full-time month
};

// Three ways to a stop on the map (js/math/plan/map.js): each a share of the stop's usual price (or of a monthly amount).
// EVERY SHARE IS A GUESS, SLAM's own, set Dec 26 2026: no public table splits the price of a goal into three
// levels. A quarter under and over is the step SLAM trims a spending line by (valuesTrim above).
const OWN = 'SLAM\u2019s own guess';
const way = (id, name, share, say) => ({ id, name, share, say, source: OWN, date: '2026-12-26', guess: true });
export const WAYS = [
  way('lean', 'Lean', 0.75, 'The plain version: a quarter under the usual price'),
  way('usual', 'Usual', 1, 'The price you gave'),
  way('comfortable', 'Comfortable', 1.25, 'With room to spare: a quarter over the usual price'),
];

// Skills that lower a goal's price (js/math/plan/goalplans.js): for each kind of goal, skills of the skill tree
// (game/data/skills.js, by id) with the share of the price each could take off, low to high. EVERY ROW IS A GUESS,
// read Dec 26 2026: no public table gives a saving as a share of a goal's price. Where a public source shows the
// saving is real it is named, and the share is still SLAM's reading of it.
const skillRow = (skill, low, high, source = OWN) => ({ skill, low, high, source, date: '2026-12-26', guess: true });
// Every education credit you qualify for.
const credits = skillRow(
  'tax-strategy:4',
  0.03,
  0.1,
  `${OWN}, from IRS Publication 970: the American Opportunity credit is up to $2,500 a year for each student`
);
export const GOAL_SKILLS = {
  travel: [
    skillRow('credit-cards:7', 0.03, 0.1), // a signup bonus
    skillRow('credit-cards:10', 0.15, 0.4), // a big trip on points
    skillRow('deals-smart-buying:5', 0.1, 0.25), // in its cheap season
  ],
  // A score of 740 (lower loan fees), then comparing mortgage offers (lower closing costs): both SLAM's own guess.
  home: [skillRow('credit-cards:2', 0.01, 0.03), skillRow('real-estate:1', 0.02, 0.05)],
  car: [skillRow('deals-smart-buying:8', 0.1, 0.25), skillRow('deals-smart-buying:7', 0.02, 0.08)],
  wedding: [skillRow('deals-smart-buying:17', 0.1, 0.25), skillRow('deals-smart-buying:7', 0.02, 0.08)],
  baby: [skillRow('deals-smart-buying:3', 0.05, 0.15), skillRow('insurance-protection:1', 0.03, 0.1)],
  school: [credits, skillRow('deals-smart-buying:3', 0.01, 0.03)], // used books and gear
  tuition: [skillRow('family-generational-wealth:5', 0.02, 0.08), credits], // a 529 plan and its state tax break
  // 'other' has none: a deductible, a gift or a fund is not a price a skill lowers.
};
