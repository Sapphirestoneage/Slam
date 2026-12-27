# SLAM-VISION-1: independent math check

Checked Dec 26 2026 on branch `vision-1` (commits `6aff9f3a..68dbd7d6`), by a checker who built none of it.
Charts (Part 10) were left alone. No app file was changed. The working tree was being edited by the Part 10 work while I ran (chart files and version stamps), so the math files are as they stood on disk that day. The app's own tests were not read for expected answers.

How it was done: every function was called from scripts outside the repository (folder
`/tmp/claude-0/s/858274643774/scratchpad/vcheck/`), with "now" fixed at Dec 26 2026, on all 25 clients of
`app/test/clients.js` and on 40 hostile plans (empty plan, age 18 and 95, zero income, negative left-over, goals of
$0, $50,000,000, a negative cost, a goal at age 20 and at age 120, 30 goals, a life change that ends before it starts,
a life change dated 2020, every group "Could drop", all pairs skipped, a trim share of 5 and of -1, a temporary income
that is the only income, a Sim that removes all income, strings and NaN where numbers belong, a return and a
withdrawal rate of 0). Hand cases were worked from the rule as written in the brief, then compared.

## Counts

| Rank | Count |
|------|-------|
| Blocker | 0 |
| Major | 11 |
| Minor | 18 |

No call threw on any of the 25 clients. No NaN, Infinity or "undefined" came back for any of the 25 clients.
Weights summed to 1 on every plan. No suggestion broke its own conditions in 325 runs. Lean never cost more than
Usual, and Usual never more than Comfortable. No skill raised a price. No cheaper goal delayed the age work is
optional (11 costs x 7 dates x 25 clients). The retirement number and its age were the same in `forecast`,
`retirement`, `threeStates`, `five`, `goalMoves` and the map for all 25 clients, with and without goals.

## The defects, ranked

### Major

**M1. Part 1. A break from work reads "Same" for income, left over, spending and cushion.**
Plan: client `two-states` with `stretches: [{ id: 'b1', sim: 'break', title: 'A break', x: { months: 12, back: 0 }, start: '2027-01' }]`.
Call: `threeStates(p, 'income', now)`, and the same for `gap`, `spending`, `cushion`.
Came back: Planned = "Same" for all four. The sentence says "read for Jan 2028, the month the last change has
begun (+$0 in and +$0 out a month)".
What is right: a year with no pay is $0 a month in and $4,330 short a month. The break has two effects (pay stops;
pay comes back 12 months later). `side()` in `states.js` reads the month the LAST effect begins, which is the month
the break is over. So the one life change that removes all income never shows in the three states. (The map does
show it: "A step back of $49,079".)

**M2. Part 1. Net worth "Planned" and "Could be" never show the last life change, and differ from Now when nothing differs.**
Plan: `two-states` with one life change `{ sim: 'event', x: { once: 40000, monthly: 2000 }, start: '2027-06' }`.
Call: `threeStates(p, 'worth', now)`.
Came back: Now "$51,300", Planned "$70,586 by Jun 2027", and in the sentence "With nothing changed it would be
$70,586 by Jun 2027". The same $70,586 came back for `{ once: 10000 }`, for `{ monthly: 1500 }` and for a change of
`{ once: 0, monthly: 0 }` that does nothing at all.
What is right: the row should show what the change does to net worth. It reads `liquid[at]`, the start of the month
the change begins, before the one-time cost or the first month of it is taken. So with one saved change, Planned is
always exactly the "nothing changed" figure, and the only reason it differs from Now is the later date. A change that
begins this month reads "Same" even with $10,000 spent.

**M3. Part 5. Temporary income raises planned spending and the retirement number unless the optional "Where does this money go?" is answered.**
Plan: `cards` with the five spending answers blank and
`sources: [{ id: 't', kind: 'gig', amt: 1000, per: 'month', ends: 'm6' }]` (no `goes`).
Call: `typicalFill(p)`, then `forecast` on the filled copy.
Came back: typical spending 1800/725/575/450/950 = $4,500 a month and a retirement number of $1,514,334. Without
the gig: 1500/600/475/375/800 = $3,750 and $1,278,867. With `goes: 'efund'`: $3,750, as it should be.
Also: on `two-states` with its real spending, the same six-month gig with no `goes` is counted for ever by
`forecast` (no line in `timeline`), and work becomes optional at 51.75 in place of 54.5.
What is right: the rule is "temporary income never raises planned spending". `isExtra()` in `income.js` needs both
an end and a `goes` answer. The question is a tap that can be left alone (`screens/sources.js` line 190), and every
plan saved before this batch has no `goes` (the `between` client's unemployment ends in 3 months and still sets
typical spending of $1,750). A source with an end date (`until`) and no `ends` is also not treated as temporary.

**M4. Parts 3 and 6. For a retired plan, a goal never leaves the cash and investments line, so "how long the money lasts" ignores it.**
Plan: `retired` with `stretches: [{ id: 'r1', sim: 'event', x: { once: 0, monthly: 3000 }, start: '2027-01' }]`
and `goals: [{ id: 'big', kind: 'car', cost: 150000, when: 'y1' }]`.
Call: `lifeEvents(p, now)[0].say`, and `forecast(p, now).liquid[24]` with and without the goal.
Came back: "Your money lasts to about Nov 2037" with the $150,000 goal and without it. `liquid[24]` is 272,493
both ways.
What is right: $150,000 out of $314,000 at age 79 shortens how long the money lasts by years. For a retired person
every goal is "after work stops", and `forecast` only adds those to the retirement number; nothing is taken from
`liquid`. The stress test (`afterWork`) does count the spend in its year. The same gap holds for a working plan (a
$200,000 goal at 70 on `near-retired` leaves `liquid` at 70 and 72 unchanged), where it matters less.

**M5. Part 4. Skills lower the "price" of goals that are not a purchase.**
Plan: `two-states` with `skills: { 'deals-smart-buying:5': true, 'deals-smart-buying:7': true }` and the travel
agent's goal "your health deductible set aside" (`kind: 'other'`, cost 2000, `y1`).
Call: `everyGoal(p, now)[0]`.
Came back: price $1,568, $140 a month (without the skills $170 a month).
What is right: a deductible is $2,000 whatever season it is bought in. Every goal of kind `other` gets "Buy things
in their cheap season" (17.5%) and "Ask for a better price" (5%): 0.825 x 0.95 = 0.78375. Same result on "a gift to
a cause" ($1,000 becomes $784), "a cushion to change jobs" ($8,000 becomes $6,270), "a fund to help a parent" ($5,000
becomes $3,919), "a gift to family" ($10,000 becomes $7,837). The person saves too little for a fixed amount.

**M6. Part 8. A retired plan is always read at "Make work optional", whatever money is there.**
Plan: `retired` with `accounts: []` and `sources: []` (retired, nothing saved, nothing coming in).
Call: `readings(p, rules, who, fw, now)`.
Came back: "You can't take it with you: spend it and die with zero" reads **Fits you now** ("work optional, with
more saved than you will spend"), and "Squeeze every dollar: frugal is freedom" reads **unlearn now** ("With the
number banked, more cutting buys nothing").
What is right: neither. `advice.js` sets the step to 9 for anyone retired. The standard `retired` client ($400 a
month short) gets the same two readings.

**M7. Part 8. The reason line states things about the plan that are not true.**
Plan: `no-income` (owes nothing). Call: `readings(...)`.
Came back: "Wait until you are rich to give": **Fits you now**, "while you carry debt at 8% or more". And
"$1,000 is all the emergency fund you need": **Fits you now**, "while the high-interest debt is still there".
Plan: `blanks` ($1,279 left over a month). Came back: "Cut every treat until you are out of debt": **Fits you
now**, "a month that runs short".
What is right: `advice.json` says who each rule was written for ("a month that runs short", "someone paying down
high-interest debt", "more saved than they will spend") but six of these rows have `if: {}`, and the facts checked
(age, step, kids, partner, home, retired, work, debts) hold nothing about a short month, high-interest debt or
cash. One reading per rule does hold (14 rules, 65 plans, exactly one each).

**M8. Part 2. The real floor does nothing for a plan with one spending total, and still shows a floor.**
Plan: `part-time` (spending given as one total, $1,000) with all five groups marked `drop`.
Call: `realFloor(p)`.
Came back: `v: 1000, cut: 0, said: true`, "$1,000 a month now = $1,000."
What is right: the groups have no amounts, so the floor is not known. It should wait, not say the floor is all of
spending. The `unsure` client is the same. On `high-spender` (total $9,000, groups add to $7,100) the $1,900 that is
in no group can never be trimmed or dropped, and the sentence does not say so.

**M9. Part 3 (older line in a file this batch changed). The stress test leaves out the rent of someone about to move out, so two screens state two retirement numbers.**
Plan: `home-buyer` as it is. Calls: `retirement(p, now).fi`, `afterWork(p, history, {}, now)`, `factsOf(p, {}, now).spend`.
Came back: retirement number $2,085,152. `afterWork` says "Start with $1,125,152 at 46 ($930k for everyday life...)"
and spends $37,200 a year. The engine's facts spend $75,600 a year.
What is right: one number. `basics()` adds the place of their own ($3,200 a month more); `afterWork` uses
`spending(p).v` without it. So on this client the engine and the replay are not about the same plan (a year of
spending differs by a factor of 2). `family-home` is the same: $948,867 against $558,867.

**M10. Part 9 deck. "From 73, a traditional account has an amount that must come out each year" is not right for most people the deck is shown to.**
The IRS pages give 73 as today's age (see Sources). IRS Notice 2023-54 says the age "is either age 73 or age 75,
depending on the individual's date of birth". The law behind it (SECURE 2.0, section 107) makes it 75 for people who
reach 74 after 2032, that is people born in 1960 or later. I know the birth years from the law itself; the IRS pages
I opened do not spell them out. The deck shows from five years before work stops, so a 61-year-old in 2026 (born
1965, the `near-retired` client) is told 73 when theirs is 75.

**M11. Part 7. The travel agent suggests $1,000 to $5,000 stops to a plan that is going backwards, and says each "moves nothing".**
Plan: `negative` as it is ($1,518 short a month, a payday loan). Call: `suggest(p, rows, now)`.
Came back: "a course or certificate" ($3,000), "a will" ($1,000), "a fund to help a parent" ($5,000), each with
"Moves nothing you can see: the age work is optional and the retirement number stay where they are."
What is right: the file's own note says a big cost waits for step 5. `parent` ($5,000) has no step condition while
`bigtrip` ($5,000) and `nicer` ($4,000) do. And "moves nothing" is true only because work is never optional in
either run; `goalPlans` says the same goal does not fit (`fits: false`). The card should say it does not fit.
`no-income` gets the same three with the same line.

### Minor

1. Part 1. `threeStates({}, 'gap')` throws (`states.js` line 31, `flow.a` is undefined). `{ a: {} }` is fine. The store always has `a`.
2. Part 1. A Sim that removes all income (`scen: [{ w: { earn: -6391.67 }, stretches: [] }]` on `two-states`): income reads "-$0 a month" and the sentence says "Earn -$6,392 more a month".
3. Part 1. The three states drop the mark "Rough, before debt payments". On `blanks`, `threeStates(p, 'gap')` says Now "$1,433" while `leftOver(p).v` is $1,279 (two debts have no balance yet). The number is shown as known.
4. Part 6. `eventCost` on a change that ends before it starts (`x: { once: 3000, monthly: 400, months: -6 }`) is $600: the months count as minus six. Right: $3,000.
5. Part 3. A goal with `repeat: 'x'` gives `years: NaN` in `afterGoals` and NaN in the goals of `afterWork`. `repeat: 1000` is taken as 1,000 years.
6. Part 6. A life change whose `start` is not a month ("soon") sits on the map with `m: NaN`.
7. All parts. NaN typed as an answer is a number to `val()`, so NaN flows into the floor, the goals, the retirement number and the map ("Age NaN / 5 = NaN months"). Strings are read as blank, which is right. `assume.withdrawal: 0` gives a retirement number of NaN.
8. Part 3. A goal dated in the past (`when: 'age:20'` at 36) is quietly set to "within a year" (by Dec 2027). A goal at age 120 adds $60 to the number and is never spent in the replay, which stops at 95.
9. Part 2. The trim share has no bounds: `values.trim: 5` says "trimmed 500%" (floor $0), `-1` gives a floor of $4,630 above spending of $3,980. The screen offers five taps, so this needs a hand-edited plan.
10. Part 5. When the only income is temporary and has a place to go, typical spending is $0 in all five groups. On a gig worker with pay 0 and a $2,300 gig that ends (`goes: 'debt'`), `five()` says left over "About $2,300". For someone between jobs the row waits, which is right.
11. Part 5. `realLife` on `home-buyer` says "A home: $150,000 leaves at once". Family covers $100,000 of it; the plan takes $50,000.
12. Part 5. "Count these bumps in my plan" saves the ten-year average as a change for good. On `cards` $110 a month moves work optional from 61.5 to 63.4 and stays in the retirement number for life, though the bumps were added up for ten years only. Car repairs may already be in "Getting around". A design call to look at, not an arithmetic slip.
13. Part 8. Three rules can never read "unlearn now": their unlearn step is 0b, 5b or 7, and `STEP` in `advice.js` never gives those ("Cut every treat", "Wait until you are rich to give", "Never leave a steady job"). The game's step 7 is never reached.
14. Part 9. A negative log line (`amt: -250`, a refund) gives a meter of "-36%" and "-$250" spent. A NaN amount gives "NaN%".
15. Part 9. The meter's month is read in UTC (`safe.js`, older code). At 8pm Pacific on the last day of the month a spend logged that day is not counted: the meter says it needs this month's spending.
16. Part 7. `firsthome` says "a median of 9%, here on a home of about $400,000". 9% of $400,000 is $36,000. The row says $40,000.
17. Part 3. A goal "after work stops" dated before the age the plan really gets there (age 70 on `freelancer`, who gets there at 73) is held in the number in full and never paid in the month-by-month run (read from the code, and seen on `near-retired` with a goal at 70).
18. Part 9 deck. The 10% extra tax is sourced to Topic 558 alone. That page is titled "...from retirement plans other than IRAs". IRAs are Topic 557.

Noticed outside the nine parts (older code, not counted): the map tells the retired 78-year-old "You are on step 9
of 9: Reach FI... about age 80" (`today.js`); `stopWays` gives no rows for a break (it "costs nothing").

## Part by part: hand cases

### Part 1. Three states

Case A, `two-states` (single, 36), one saved change of $500 a month for good from Jun 2027, Sim 1 "earn $300 more".
- Income: $2,950 x 26 / 12 = $6,391.67. Spending: 2000 + 650 + 480 + 350 + 500 = $3,980. Car loan minimum: 2% of $17,500 = $350.
- Now, left over: 6391.67 - 3980 - 350 = $2,061.67. App: "$2,062". Agrees.
- Planned: 2061.67 - 500 = $1,561.67. App: "$1,562". Agrees. Spending 3980 + 500 = $4,480. Agrees.
- Could be: 1561.67 + 300 = $1,861.67. App: "$1,862". Income 6391.67 + 300 = $6,692. Agrees.
- Cushion: cash $16,800 / (3980 + 350) = 3.88 months now; / (4480 + 350) = 3.48 planned. App: 3.9 and 3.5. Agrees.
- Retirement number planned: 500 x 12 / 0.04 = $150,000 more for everyday life. App: $1,403,742 to $1,548,054 (+$144,312; the rest is the health part, which is smaller when work stops at 57.5 than at 54.5). Direction and size agree; I did not work the health-before-65 part by hand.

Case B, `retired` (78), one change of $10,000 once and $300 a month from Mar 2027, Sim 1 "spend $200 less".
- Now: 2100 - 2500 = $400 short. Planned: $700 short. Could be: $500 short. App agrees on all three.
- Share taken from savings: 400 x 12 / 260,000 = 1.85%; 700 x 12 / 260,000 = 3.23%; 500 x 12 / 260,000 = 2.31%. App: 1.8%, 3.2%, 2.3%. Agrees.
- Cushion: 54,000 / 2,500 = 21.6; 54,000 / 2,800 = 19.3. Agrees.
- Retirement number of this client from first principles: 2500 x 12 / 0.04 = 750,000, plus Medicare 6,155 / 0.04 = 153,867, less what comes in 2100 x 12 / 0.04 = 630,000, = $273,867. App: $273,867. Agrees.

Case C, `couple-kids`, a child from Sep 2027 (care $1,500, cost $800): 4,226.67 - 2,300 = $1,926.67. App: "$1,927". Agrees. Tuition goal: 24,000 / 12 = $2,000 a month; it "fits" now and not in the planned month. Agrees.

Case D, `no-income`, a job of $3,000 from Mar 2027: -2450 + 3000 = $550. App: "$550". Agrees. The retirement number waits in all three states.

Case E, `blanks`: cushion, debt and net worth wait in all three states. Agrees with "a blank is never zero" (but see minor 3).

Breaking it: a Sim with sliders at zero, a Sim with `stop: 65` on a plan already at 65, and a life change that does nothing all read "Same" on six of seven numbers. Net worth is the exception (M2). A break is M1.

### Part 2. What matters

Case A, ten pairs answered (fun, freedom, fun, freedom, home, freedom, safety, fun, home, work, in file order).
- Home picked 2 of 3: (2+1)/(3+2) = 0.6. Fun 3 of 3: 4/5 = 0.8. People 0 of 4: 1/6 = 0.1667. Freedom 3 of 4: 4/6 = 0.6667. Work 1 of 3: 0.4. Safety 1 of 3: 0.4. Sum 3.0333.
- Weights: 0.1978, 0.2637, 0.0549, 0.2198, 0.1319, 0.1319. App: the same to five places. Sum 1.

Case B, all skipped: every score 1/2, every weight 1/6. App agrees. A pick that is not one of the pair ("freedom" for home|fun) is not counted. Agrees.
Case C, one pair (home over fun): home 2/3, fun 1/3, four at 1/2, sum 3: 0.2222, 0.1111, 0.1667 x 4. Agrees.

Floor, `two-states` ($3,980), home marked drop (not allowed, so trim), food trim, bills trim, fun drop, 25%:
500 + 163 (162.50 rounded) + 88 (87.50 rounded) + 500 = 1,251; 3,980 - 1,251 = $2,729. App: $2,729. Agrees.
Every group "Could drop": home trimmed 500, the rest gone 1,980; floor $1,500. App: $1,500. Home is never dropped. Agrees.
`retired`, trim 50%, home and food trim, fun drop: 2500 - 450 - 300 - 400 = $1,350. Agrees.

Where the month goes, `two-states`: home 2000 + 0.7 x 650 = 2,455; fun 195 + 175 + 350 = 720; work 240; freedom 240 + 400 = 640; safety 175; people 150; total 4,380. App agrees on every line; shares sum to 1 on all 65 plans.
`single-parent`: people 0.3 x 250 + 300 to a parent = 375. Agrees.

### Part 3. Goals on both sides

Case A, `two-states`, a trip of $20,000 a year for 3 years at 80. With it the plan gets there at 54.5833.
Present value at 7%: 20,000 / 1.07^25.4167 = 3,582.55; / 1.07 = 3,348.18; / 1.07 = 3,129.14; sum $10,059.87.
App (`forecast.goals`, `retirement.fiGoals`, the sentence of `goalMoves`): $10,059.87, "$10,060". Agrees.
Spending by age in `afterWork`: [[80, 83, 20000]]. Engine scenario: a cost from 80 to 82. Agrees.

Case B, same client, a car of $9,000 in two years: 9,000 / 24 = 375, to the next $10 = $380 a month by Dec 2028. App agrees. Cash above the cushion: none ($16,800 against a cushion of $31,176). Agrees.

Case C, `couple-kids`, a home of $50,000 "after work stops", $20,000 from family, Lean: 50,000 x 0.75 = 37,500 - 20,000 = 17,500 at 65. Marked down from 55.667: 17,500 / 1.07^9.333 = $9,306.57. App: $9,306.57. Agrees.

Case D, `retired`, a car of $30,000 at 85: paid at 85 in the replay, [[85, 86, 30000]]. `goalMoves`: "Comes out of your savings at age 85: $30,000." Agrees (but see M4 for the month-by-month line).

Case E, `no-income`: a trip in two years is $250 a month and does not fit. A trip at 70 adds 6,000 / 1.07^5 = $4,278 (marked down from 65, the age picked, since work is never optional in view). App: $4,278. Agrees.
Case F, `blanks`: `goalMoves` waits: "What it moves needs 5 amounts first." Agrees.

Engine against replay on a fixed 5% return (my own year-by-year arithmetic as the third opinion): retired at 65 with $1,000,000 tax-free, $40,000 a year (80% from 75, 70% from 85), a trip of $30,000 at 70 and 71.
Age 70: hand 1,044,205, engine 1,044,205, replay 1,044,205. Age 80: 1,123,637 all three. Age 95: 1,663,748 all three.
A worker of 40 adding $12,000 a year to $100,000: engine at 65 is 939,997 = 100,000 x 1.05^25 + 12,000 x 1.05 x (1.05^25 - 1) / 0.05 (money goes in at the start of each year). At 95, with a trip of $15,000 at 70, 71, 72: engine 1,457,517, hand 1,457,518, replay 1,457,518.
Within 1%: confirmed on these plain plans. On the 25 full clients the two cannot be compared like for like (each has its own tax model). The goal itself is the same in both: on `cards` a $20,000 trip at 80, 81, 82 lowers the money at 95 by $154,949 in the engine and $154,948 in the replay (20,000 x (1.07^15 + 1.07^14 + 1.07^13) = $154,960).

Direction: over 11 costs from $0 to $50,000,000 and 7 dates on each of 25 clients, the age work is optional never got sooner as the cost went up, and a $0 goal changed nothing. The retirement number does go DOWN a little as a goal before work stops gets dearer (two-states: $1,403,742 with no goal, $1,402,061 with a $50,000 goal in a year). That is the health part: a later stop needs fewer years of own cover. `goalMoves` says so. It is right, and it will read oddly ("Retirement number: $1,700 less" for a dearer goal).

### Part 4. Skills

Trip of $5,000, all three skills, middles 6.5%, 27.5%, 17.5%: 5,000 x 0.935 x 0.725 x 0.825 = $2,796. High ends: 5,000 x 0.9 x 0.6 x 0.75 = $2,025. Low ends: 5,000 x 0.97 x 0.85 x 0.9 = $3,710. App: 2,796, 2,025, 3,710. Agrees.
Home of $150,000, score of 740 done: 150,000 x 0.98 = $147,000. Both: x 0.965 = $141,855. Agrees.
Trip of $5,000 with "a big trip on points" done, in a year: 5,000 x 0.725 = 3,625; / 12 = 302.08, to the next $10 = $310. Lean: 3,625 x 0.75 = 2,718.75 = $2,719, $230 a month. Agrees.
All 16 rows: low <= high < 1, so stacking can never go below zero or above the full price. Every subset of skills on every kind at four costs: have <= full, all <= have. All 16 skill ids exist in `game/data/skills.js`.
Defect: M5.

### Part 5. Heartbeat and temporary income

`cards` (28), ages 28 to 37. Car repair (even ages): 28, 30, 32, 34, 36 = 5 x 1,200 = 6,000. Medical (ages that divide by 3, to 49): 30, 33, 36 = 3,000. A move (every 4, to 34): 28, 32 = 4,000. Total $13,000, 10 bumps; 13,000 / 120 = 108.33, to the next $5 = $110. App: 13,000, 10, $110. Agrees.
`retired` (78), ages 78 to 87. Car (to 84): 78, 80, 82, 84 = 4,800. Medical from 50 (even ages): 78, 80, 82, 84, 86 = 7,500. A move (every 10): 80 = 2,000. Total $14,300; / 120 = 119.17, so $120. App agrees.
`couple-kids`: the tuition shows as a one-time spend at month 12. `blanks`: bumps show (they need only the age).

Temporary income, `cards` with spending blank, take-home $4,658.33: home 4,658.33 x 0.32 = 1,490.67, to the nearest $25 = $1,500. With a $1,000 gig that ends in 6 months and goes to the emergency fund: still $1,500 (total $3,750). With "I spend it while it lasts": $3,750. Agrees with the rule. With no answer to where it goes: $4,500. That is M3.
In the forecast, `two-states` with the gig going to the emergency fund: work optional 54.42 (54.5 without it), never later. Marked "spend": exactly the plan without it. Agrees.

### Part 6. The map

Goal, `two-states`, car $9,000 in 24 months, usual pace $380.
Lean $6,750: 6,750 / 380 = 17.8, so 18 months (Jun 2028); to keep Dec 2028, 6,750 / 24 = 281.25, so $290.
Usual $9,000: 24 months, $380. Comfortable $11,250: 29.6, so 30 months (Jun 2029); 468.75, so $470.
App: exactly these. Agrees.

Life change, `two-states`, $10,000 once in Jun 2027. My own month-by-month run (cash 16,800 + 2,061.67 a month, investments 52,000 growing 1.07^(1/12) a month + 600): Jun 2027 stands at $86,610; lowest $79,597 in Jul 2027; step back $7,014; back above $86,610 in month 10, Oct 2027. App: "A step back of $7,014. You are back to where you were by Oct 2027, 4 months after it starts." Agrees. Lean back by Sep 2027, Comfortable by Nov 2027.

Retired, `retired` with $3,000 a month more from Jan 2027. My own run (cash 54,000, investments 260,000, $400 then $3,400 a month out): nothing left in month 131, Nov 2037. App: "Your money lasts to about Nov 2037 (without it: past the years in view)." Agrees. Lean: past the years in view. Comfortable: Mar 2035. "In view" stops at age 90.
`couple-kids`, a child: first year 12 x (1,500 + 800) = $27,600; Lean $20,700, Comfortable $34,500; work optional 1 year 9 months, 2 years 5 months, 3 years 1 month later. Order is right.
`blanks`: "The date you recover needs 5 amounts first." Agrees. `no-income`: "go down in these months with or without this change". Agrees.
Sweep: 65 plans x 5 dates x 4 costs for goals and 3 changes each: no price, date or monthly amount out of order, no date in the past, the way picked always matches `goalPlans`.
Defects: M4, minor 4, minor 6.

### Part 7. Travel agent

`two-states` (36, renting, no kids, no partner, step 5) with the weights of Part 2 case A. Fun 0.2637 is top: of the fun rows that fit (weekend, bigtrip, hobby) the one with the most conditions is `bigtrip`. Next area home 0.1978: `firsthome` (4 conditions). Next: freedom and work together (0.2198 + 0.1319) / 2 = 0.1758: `switch`. App: bigtrip, firsthome, switch. Agrees.
`couple-kids` with People on top (people 5/6, work 3/5, safety 3/5, home 2/5, freedom 2/6, fun 1/5; sum 2.9667; people 0.2809): `teencar` (people, 3 conditions; `tuition` is already held), `guardian` ((0.2022 + 0.2809) / 2 = 0.2416), `degree` (work 0.2022, 3 conditions). App agrees.
Sweep: 65 plans x 5 sets of values = 325 runs. Each condition was checked by my own reading of the file's note: no row broke its own, no row about kids reached a plan without kids, no "Not for me" row came back, never more than 3, the first row always had the top weight. With no age: no rows.
Defects: M11, minor 16.

### Part 8. Advice translator

`retired`: step 9. By my reading of the file: four rules need "not retired" or a job (set apart), "pay off every debt" needs debts (set apart), "renting" needs a renter (set apart). App: those six read "Written for a different life". Agrees.
`cards` (step 3, the match; the game's step 2): "six months first" and "pay off every debt before you invest" list step 2 as the step to unlearn. App: both "unlearn now". Agrees. `couple-kids` (step 5, the game's 4): "six months" fits now, "$1,000 is enough" is unlearn now. Agrees.
All 65 plans: 14 rows each, exactly one of the five readings, a reason on each.
Defects: M6, M7, minor 13.

### Part 9. Learning to spend

`near-retired` (61, stop 66: 5 years, so it shows; at 59 with stop 65 it does not). Safe amount: 6,283.33 - 2,150 needs - 450 bills - 0 debt - 2,983.33 set aside = $700. Practice: 70, 175, 350. Cap: 10% of $3,300 = $330, so 70, 175, 330. App: [70, 175, 330], the large one "held at one guardrail step". Agrees.
`retired`: savings can pay 260,000 x 0.04 / 12 = $866.67. Safe: 400 fun - 400 short + 866.67 = $866.67. Practice 87, 217, 433 capped at 10% of 2,500 = 250. App: $867 and [87, 217, 250]. Agrees.
`retired-couple`: 810,000 x 0.04 / 12 = 2,700; 1,100 + 2,700 = $3,800; 380, then 950 and 1,900 capped at $450. App agrees.
Meter, `near-retired`: $300 logged on fun: 300 / 700 = 43%. $900: 129%, "$0 is still there". Nothing logged this month: no percentage, it asks for a log. Agrees. A log in another group only, or a bank file with no fun in it, reads 0%; that is a real log, so it is within the rule.
`no-income` and a retired plan with nothing: "zero". `part-time` (one total): "none". Agrees.
Not proven: the card says "Your plan already counts this money as spent, so no date moves." For a retired plan the safe amount includes a 4% draw the plan's own forecast does not spend ($867 against $400 of fun; $3,800 against $1,100). On the two retired clients and on one I built at the edge the stress test lasted in every stretch either way, so I found no date that moved. The money left at the end does fall (retired-couple: $4.30M to $2.88M after 12 years in the forecast).
Defects: M10, minor 14, 15, 18.

## Sources checked (Part 9 deck)

| Claim in the deck | Page opened | What it says | Result |
|---|---|---|---|
| From a traditional IRA, 10% is held back unless you pick another amount | "Form W-4R, Withholding Certificate for Nonperiodic Payments and Eligible Rollover Distributions" (2027 form, irs.gov/pub/irs-pdf/fw4r.pdf) | "For nonperiodic payments, the default withholding rate is 10%. You can choose to have a different rate by entering a rate between 0% and 100% on line 2." "Distributions from an IRA that are payable on demand are treated as nonperiodic payments." | Confirmed |
| From a 401(k), a payment that could have been rolled over has 20% held back | "Topic no. 413, Rollovers from retirement plans" (reviewed 08-Oct-2026) | "Any taxable eligible rollover distribution paid to you from an employer-sponsored retirement plan is subject to mandatory income tax withholding (generally at a rate of 20%), even if you intend to roll it over later." Form W-4R adds: "You may not choose a rate less than 20%." | Confirmed |
| Before 59 and a half, money out usually carries a 10% extra tax (deck cites Topic 558) | "Topic no. 558, Additional tax on early distributions from retirement plans other than IRAs" (09-Nov-2026) and "Topic no. 557, Additional tax on early distributions from traditional and Roth IRAs" (19-Nov-2026) | 558: "early distributions are those you receive from a qualified retirement plan or deferred annuity contract before reaching age 59 1/2", "The additional tax is equal to 10% of the portion of the distribution that's includible in gross income." 557: "you'll be assessed a 10% additional tax on early distributions from traditional and Roth IRAs, unless an exception applies." | Confirmed. The deck should name 557 as well (minor 18) |
| From 73, a traditional account has an amount that must come out each year | "Retirement plan and IRA required minimum distributions FAQs" (29-Jan-2026); "Retirement topics - Required minimum distributions (RMDs)" (08-Dec-2026); Notice 2023-54 | FAQ: "You generally must start taking withdrawals from your traditional IRA, SEP IRA, SIMPLE IRA, and retirement plan accounts when you reach age 73." Notice 2023-54: "the applicable age (which is either age 73 or age 75, depending on the individual's date of birth)". | Confirmed for today. Differs for later birth years (M10) |
| Most sales settle the next business day (SEC, T+1, since May 28 2024) | sec.gov is not reachable | | Not checked |
| American Opportunity credit, up to $2,500 a year for each student (Part 4, `credits` row) | "Publication 970, Tax Benefits for Education" (2025) | "you may be able to claim a credit of up to $2,500 for adjusted qualified education expenses paid for each student who qualifies". Also: the limit is $90,000 of income ($180,000 joint). | Confirmed. The skill takes 3% to 10% off for every plan, the `high-income` couple included, who are over the limit |

## Every number marked as a guess (Parts 4 to 8), and whether its source is where it comes from

Part 4, `GOAL_SKILLS` in `rules.js`, 16 rows, each `guess: true`, dated 2026-12-26:
- travel: signup bonus 3% to 10%; a big trip on points 15% to 40%; cheap season 10% to 25%. SLAM's own guess.
- home: score of 740, 1% to 3% (SLAM's own guess); read a mortgage offer 2% to 5%, "from Freddie Mac (2018): one more rate quote saves about $1,500 over the loan, five quotes about $3,000". **Flag: the share does not come from that source.** The source gives dollars of interest over the life of a loan. The app takes 3.5% off the goal's price, which is a down payment or a purchase price: $5,250 off a $150,000 goal, against the source's $1,500 to $3,000, and off money the saving never touches. I could not open the Freddie Mac page; the two dollar figures match what I know of that report.
- car: buy a car the smart way 10% to 25%; ask for a better price 2% to 8%. SLAM's own guess.
- wedding: time your biggest purchases 10% to 25%; ask for a better price 2% to 8%. SLAM's own guess.
- baby: check used first 5% to 15%; understand your health plan 3% to 10%. SLAM's own guess.
- school: education credits 3% to 10% ("from IRS Publication 970"; the $2,500 is confirmed, the share is SLAM's, and the income limit is not checked by the code); used books 1% to 3%.
- tuition: a college savings plan 2% to 8% (SLAM's own guess); education credits 3% to 10% (as above).
- other: cheap season 10% to 25%; ask for a better price 2% to 8%. SLAM's own guess (see M5).

Part 5, `data/heartbeat.json`, 5 rows, each `guess: true`: car repair $1,200 every 2 years (18 to 84); medical bill $1,000 every 3 years (18 to 49); medical bill $1,500 every 2 years (50 to 95); a move $2,000 every 4 years (18 to 34); a move $2,000 every 10 years (35 to 95). Each says "SLAM's own guess, to be checked against" a BLS or Census table, and the file says no number was read from those tables. Honest as written. Not checked against the tables (bls.gov and census.gov are not reachable).

Part 6, `WAYS` in `rules.js`: Lean 75%, Usual 100%, Comfortable 125%. SLAM's own guess, said so in the sentence. Nothing claimed.

Part 7, `data/suggest.json`, 34 rows, each `guess: true`. Thirty are "SLAM's own guess": weekend 800, visit 2,000, repairs 1,500, course 3,000, nicer 4,000, switch 8,000, bigtrip 5,000, papers 1,000, guardian 1,200, deductible 2,000, hobby 1,500, furnish 3,000, familytrip 6,000, twotrip 4,000, camps 3,000, teencar 12,000, parent 5,000, give 1,000, host 3,000, degree 30,000, own 10,000, reno 25,000, roof 12,000, stay 10,000, sabbatical 15,000, less 20,000, putoff 10,000, yearly 6,000, seeit 10,000, together 5,000. Four name a source:
- firsthome $40,000, "National Association of Realtors (2024): first-time buyers put down a median of 9%, here on a home of about $400,000". **Flag: 9% of $400,000 is $36,000, not $40,000.** Source not reachable.
- tuition $46,000, "College Board (2024): in-state tuition and fees average $11,610 a year, here for four years". 4 x 11,610 = 46,440. The arithmetic fits. Source not reachable.
- car $25,000, "near the average used-car listing price Cox Automotive reported through 2024 (about $25,000)". Source not reachable.
- fixes $5,000, "near the common rule of setting aside 1% of a home's value a year". 1% a year gives $5,000 only for a $500,000 home, and the goal is dated two years out. It is the same number for every owner (the `retired` client's home is $380,000). Loose, and said to be a guess.

Part 8, `data/advice.json`: no numbers. Every row is "SLAM's own reading of who the rule speaks to". See M7 for rows whose words promise a check the data does not make.

Also marked as guesses in this batch: the trim share 25% (Part 2), the practice shares 10%, 25%, 50% and the five years (Part 9). The practice card says "Guardrails, after Guyton and Klinger (2006): spending moves 10% at a time". Their 10% moves a year of withdrawals. Capping a single spend at 10% of one month's spending is SLAM's own use of the number. I could not open the paper.

## What I did not check

- Any screen, any chart (Part 10), the browser walks, the spreadsheet, the game.
- The app's own test suite: not run, and not read for answers.
- The T+1 settlement claim (sec.gov not reachable).
- Every non-IRS source: Freddie Mac, NAR, College Board, Cox Automotive, BLS, Census, Guyton and Klinger.
- The health-before-65 part of the retirement number by hand (I checked the everyday part, the Medicare part and the income part by hand, and that every function gives the same total).
- The engine's random markets, tax, Social Security and required withdrawals. Engine against replay was checked on plain plans with tax-free money only.
- Whether the Part 9 claim "no date moves" holds on every retired plan (it held on the three I tried).
- Couples in the hostile set beyond the two couple clients; plans with more than three Sims; plans edited by two people at once.

## Fixes

Added after the check, by another hand than the checker's. The tests named are in `app/test/mathcheck.test.js` unless another file is named; each failed on the code as checked and passes now. App lines: 36,388 before, 36,384 after. The independent proof (`app/test/proof/compare.mjs`): 626 of 630 agree, before and after, the same four rows.

### Major

1. Fixed. `side()` in `states.js` reads the month the last change has begun, with every change still in force then; a change already over by that month is named ", over by then" and not counted; the sentence says the month. Test "M1: a break from work is read while it is in force".
2. Fixed. Net worth Planned and Could be are read 12 months after the last change begins (or the month it ends, when sooner) and compared with the same month with nothing changed; equal reads "Same"; the sentence gives both figures. Test "M2: net worth is the same future month".
3. Fixed. Rule used: income with an end date is never part of the baseline (planner standard). `isExtra` is now "has an end" (`ends` or `until`), whatever the answer to where it goes: it never lifts typical spending or the retirement number, and the forecast stops it at its end. With no answer it is kept in the month while it lasts. When it is the only income, typical spending stands on the typical take-home pay for the age (BLS, the table the app already had), not on the benefit and not $0. Plans saved before get the same. Tests "M3: income that ends..." and "M3 and minor 10".
4. Fixed. A goal after work stops leaves savings at its own age in the forecast (`forecast.js`), so `liquid`, the map's "how long the money lasts" and the retired plan all show it. Test "M4 and minor 17".
5. Fixed. `other` maps to no skill in `GOAL_SKILLS`. Not built: a way to tick a skill onto an "other" goal on purpose (see questions). Test "M5".
6. Fixed. `readings` takes the plan's own After work stops result: a retired plan reads at "Make work optional" only when the money lasted in every stretch of history; otherwise at the step its numbers give. Test "M6".
7. Fixed. Every row of `data/advice.json` has `at`, the stage the rule was written for, and the reason lines speak of that stage ("Your plan is at the stage this rule was written for: ..."), never of a fact the plan may not hold. Test "M7", run over every client.
8. Fixed. `realFloor` returns no number and "Needs your spending by group first." when something is marked and no group has an amount; money in no group is named in the sentence. Test "M8 and minor 9".
9. Fixed. `afterWork` uses the same spending as the retirement number (`basics`), so the move-out rent is in it: home-buyer $75,600 a year and $2,085,152 on every screen; family-home $31,800 and $948,867. Tests "M9", and in `retireplan.test.js` "home-buyer and family-home: one year of spending for the engine and the replay, and they agree within 1%".
10. Fixed. The card says the age by birth year (72 before 1951, 73 for 1951 to 1959, 75 for 1960 or later), shows the person's own, and cites Topic 557 beside 558, Notice 2023-54 and SECURE 2.0. What moved: the engine already started them by birth year; `requiredWithdrawal` in `taxview.js` and `rmd` in `data/payroll-2026.json` held a single 73 and are now by birth year (`rmdAge` in `taxrules.js`). No proof row moved. Test "M10 and minor 18".
11. Fixed. A plan that is short each month, or on steps 1 and 2, is offered the lowest costs first, and a suggestion that does not fit says "This would not fit yet: it needs $X a month until ..., more than is left over." The $5,000 fund to help a parent waits for step 5. Test "M11", run over every client.

### Minor

1. Fixed (an empty plan waits). 2. Fixed ("$0 a month", "Earn $6,392 less a month"). 3. Fixed (the rough mark stays in every state). All three: test "minors 1 to 3".
4. Fixed (months never below 0). 5. Fixed (a repeat that is no number is once; capped at the age the plan runs to). 6. Fixed (a start that is no month counts as now). 7. Fixed (NaN is a blank to `val`; a withdrawal rate of 0 falls back to the plan's). 8. Fixed for the past date: the goal's date line says "the age you picked has passed". Not fixed: a goal at age 120 still adds its small present value with no note (it is past the age the plan runs to; a note needs a place on the goal row). Test "minors 4 to 8".
9. Fixed (0 to 100%), test "M8 and minor 9". 10. Fixed, test "M3 and minor 10".
11. Fixed ("$50,000 leaves at once"). 14. Fixed (0%, never negative or NaN). 16. Fixed ($36,000). Test "minors 11, 14 and 16".
12. Not fixed. "Count these bumps" stays a change with no end: bumps do go on for life, and the ten-year average is the honest monthly figure; ending it after ten years would drop them from the retirement number. A product call.
13. Not fixed. The three rules whose unlearn step is 0b, 5b or 7 cannot read "unlearn now": the app's path has no step that maps to those, and the game's list is not edited here.
15. Fixed. The month of the money log and the meter is local time (`localDay` in `fmt.js`). Test in `app/test/localday.test.js`.
17. Fixed with M4: the goal is paid at its own age even when work has not stopped yet, and the retirement number no longer holds it once it is behind.
18. Fixed with M10.

### Sources

- The "read a mortgage offer" skill no longer cites Freddie Mac for a share of the price: marked SLAM's own guess, no source.
- The practice-spend cap says "SLAM's own guess"; Guyton and Klinger are cited only where the app talks about yearly withdrawals.
- Not checked: the income limit of the education credits skill.
