/* ============================================================================
   SLAM the Game: data/levels.js
   PURPOSE     Data only. The levels of the web app: the number, the name, one line of why, and what
               each level unlocks. Two orders: the usual one, and the one for a person between jobs.
   INPUT       None.
   OUTPUT      Constants: WEB_LEVELS (the usual order), WEB_LEVELS_BETWEEN (between jobs), and
               WEB_LEVEL_FIRST (level 1, the five questions).
   DEPENDS ON  Nothing.
   RULES       GENERATED FILE. Do not edit it. The source is js/sharpen.js of the main SLAM app. To
               change a name or an unlock, change the source, then run: node tools/game_levels_build.mjs.
               The tests fail when this copy is stale. Prettier does not format this file
               (.prettierignore).
   ========================================================================= */
const WEB_LEVEL_FIRST = {"n":1,"id":"first","title":"The five questions","why":"Spending, pay, what you owe, cash and what is invested.","unlocks":["Your first plan"]};
const WEB_LEVELS = [
 {
  "n": 2,
  "id": "where",
  "title": "Where it goes",
  "why": "Three needs: housing, food and getting around.",
  "unlocks": [
   "Housing share of your pay",
   "Lean FI"
  ]
 },
 {
  "n": 3,
  "id": "owe",
  "title": "What your debt costs",
  "why": "Each card and loan on its own: what is owed, the rate and the payment.",
  "unlocks": [
   "Your real debt-free date",
   "Interest you will pay",
   "Which debt to pay first"
  ]
 },
 {
  "n": 4,
  "id": "work",
  "title": "Your plan at work",
  "why": "What you put into a 401(k), and what your job adds.",
  "unlocks": [
   "Your true savings rate",
   "Free money from a match"
  ]
 },
 {
  "n": 5,
  "id": "accounts",
  "title": "Where your investments sit",
  "why": "Split what you have invested by account.",
  "unlocks": [
   "Your tax buckets",
   "Money you can reach before 59 and a half"
  ]
 },
 {
  "n": 6,
  "id": "time",
  "title": "Your time",
  "why": "The hours your job really takes.",
  "unlocks": [
   "Your real hourly wage",
   "Any price in hours of your life"
  ]
 },
 {
  "n": 7,
  "id": "own",
  "title": "What you own",
  "why": "A home and a car, and what is owed on them.",
  "unlocks": [
   "Your full net worth"
  ]
 },
 {
  "n": 8,
  "id": "taxes",
  "title": "Taxes",
  "why": "How you file.",
  "unlocks": [
   "Your tax rate",
   "What your next dollar is taxed at"
  ]
 },
 {
  "n": 9,
  "id": "safety",
  "title": "Your safety net",
  "why": "How steady your pay is, and your health cover.",
  "unlocks": [
   "a full emergency fund sized to how steady your pay is"
  ]
 },
 {
  "n": 10,
  "id": "finish",
  "title": "The finish line",
  "why": "What life after work looks like.",
  "unlocks": [
   "An FI number built on your later spending",
   "Barista FI with your own part-time pay",
   "A Social Security estimate"
  ]
 }
];
const WEB_LEVELS_BETWEEN = [
 {
  "n": 2,
  "id": "safety",
  "title": "Your safety net",
  "why": "How steady your pay is, and your health cover.",
  "unlocks": [
   "a full emergency fund sized to how steady your pay is"
  ]
 },
 {
  "n": 3,
  "id": "ahead",
  "title": "The job ahead",
  "why": "When you expect to start, and about what it pays. A guess is fine: it is a placeholder.",
  "unlocks": [
   "Your plan with the next job counted",
   "Whether your money covers the gap"
  ]
 },
 {
  "n": 4,
  "id": "where",
  "title": "Where it goes",
  "why": "Three needs: housing, food and getting around.",
  "unlocks": [
   "Housing share of your pay",
   "Lean FI"
  ]
 },
 {
  "n": 5,
  "id": "owe",
  "title": "What your debt costs",
  "why": "Each card and loan on its own: what is owed, the rate and the payment.",
  "unlocks": [
   "Your real debt-free date",
   "Interest you will pay",
   "Which debt to pay first"
  ]
 },
 {
  "n": 6,
  "id": "accounts",
  "title": "Where your investments sit",
  "why": "Split what you have invested by account.",
  "unlocks": [
   "Your tax buckets",
   "Money you can reach before 59 and a half"
  ]
 },
 {
  "n": 7,
  "id": "own",
  "title": "What you own",
  "why": "A home and a car, and what is owed on them.",
  "unlocks": [
   "Your full net worth"
  ]
 },
 {
  "n": 8,
  "id": "taxes",
  "title": "Taxes",
  "why": "How you file.",
  "unlocks": [
   "Your tax rate",
   "What your next dollar is taxed at"
  ]
 },
 {
  "n": 9,
  "id": "finish",
  "title": "The finish line",
  "why": "What life after work looks like.",
  "unlocks": [
   "An FI number built on your later spending",
   "Barista FI with your own part-time pay",
   "A Social Security estimate"
  ]
 }
];
