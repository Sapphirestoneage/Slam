# Queue

The builder takes the top line of the day's list ("The week" in `README.md`): Ready on Monday, Better on Wednesday and Friday. One line for each run. Eli can reorder by saying so in any chat.
Each line: what, why (the scorecard line it moves), and where it came from.

## The nine projects (Eli, Dec 31 2026: "Do em all", then "Do as much as you can w no answers from me")

Eli asked for all nine. Each is cut into lines a run can finish, and the lines sit in the lists below, where the
builder already looks. The tag at the start of a line says which project it belongs to. The order inside each list
is Eli's order: the numbers first (P1, P4), then the rest.

| # | Project | Where its lines are | State on Jan 1 2027 |
| --- | --- | --- | --- |
| P1 | One math engine (app, web tools and game agree) | Better, fast and lean | Started: rent or buy is on one engine (beta), 0 of 9 homes differ |
| P2 | The game's code: modules, tests for the core, one place for an action | Better, fast and lean | Not started |
| P3 | The look: unslop, one set of parts, the one-page plan | Better, the look | In the list since Dec 25 |
| P4 | Tax depth | Ready, and Better, old features | Started: the 10% extra tax line (beta) |
| P5 | Planner-grade data (accounts, insurance, income not here yet) | Ready | Not started |
| P6 | The Ready list as it stood (14 lines) | Ready | The broken one is fixed (beta) |
| P7 | Life transitions, the atlases, the cliff in more states | Ready | Not started |
| P8 | House Lights | Outside this repository | Not started, and the gap needs a fresh look: the page's own description (read Jan 1 2027) says the ticket guide and the calendar are in, so the note that the Guide tab was missing is old. It is a claude.ai artifact, so it needs a chat run, not the builder |
| P9 | Switched-off parts | `ELI-TODO.md` | One small database file waits for Eli's tap; the rest needs keys only he has |

At one line for each run and three runs a week, the lists below are several months long. More runs a week is
Eli's call.

## Ready

### New things (Monday)

First, the numbers (P4), then the data a planner expects (P5). Then the list as it stood (P6), then P7.

- P4a. Medicare premium tiers by income: line 12 below, moved to the front. (Lines 3, 10.)
- P4b. Capital gains in the tax view: the gains lines, the 0%, 15% and 20% steps that the tax math already has, and the 3.8% tax on investment income at high pay, with its IRS source and date. Gap 8 of `docs/BENCHMARK.md`. One rule still stands in for each account's cost basis; say so on the line. (Lines 3, 10.)
- P4c. What to pay during the year so no penalty is owed: the paycheck page gives the refund or the amount owed only. The web tool `setaside.html` has the safe harbor math (`js/math`, IRS Form 1040-ES rules); reuse it, do not write a second one. Gap 4. (Lines 3, 10.)
- P4d. A 1099 in the document reader (NEC, INT, DIV, and the 1099-R for money out of a retirement account), each value confirmed before it goes in. Gap 2. (Lines 4, 8.)
- P4e. A second state's real brackets: start with the data for New Jersey and Connecticut, each from the state's own page with its date, then the tax math reads brackets where it has them and the one rate where it does not. Gap 5. Medium: the data in one run, the math in the next. (Lines 3, 10.)
- P5a. Two account kinds: a 529 and a 457. What each is for, how it is taxed on the way out, and where it lands in the order of money after work stops. Gap 11. (Lines 3, 10.)
- P5b. The mortgage knows its home: one tap links them, and the home's value and the loan show as one line with what is owned. Gap 11. (Lines 3, 8.)
- P5c. Income that is not here yet: a pension that starts later (F209), an inheritance (F210), pay in company stock with its vesting dates (BL.6). One in a run. Gap 7. (Lines 3, 10.)
- P5d. A list of insurance policies by taps (home or renter's, car, umbrella, life, disability): what is covered and what it costs a year, and the life insurance need from the plan's own numbers in place of the rule of thumb. Gap 12. Medium. (Lines 8, 10.)
- P5e. Who gets each account: the heir by account on My money, read by the estate pages that exist (`heirs.html` has the math). Gap 13. (Lines 3, 10.)
- P7a. The game's Break in case of emergency gets its second and third transitions: medical leave and a move. The web app's `ladder.html` has both as templates on the same ladder (`js/math/safetynet.js`); bring them over, do not write them again. (Line 10.)
- P7b. City data for "Move to a cheaper or pricier city" (`game/KNOWN-WEAK.md` C12): rent and the cost of living for the 25 largest US metro areas, each from a dated source, so the two changes start from data and not from the player's guess. Medium. (Lines 8, 10.)
- P7c. The benefits cliff in a third state: the rules of one more state in `js/math/benefitsplan.js`, each from the state's own page with its date (New York and New Jersey SNAP are in). One state in a run. (Lines 3, 10.)

1. Jump ahead: from any question, one tap opens the plan as it stands, and the plan lists the areas skipped with a tap back to each. (Line 5. Eli, Dec 25.)
2. Windfall in What if: "I got extra money". An amount and whether tax came out, then where each dollar goes, in the plan's own order, and what moves (debt-free date, cushion, work optional). The game has one to learn from (`game/features/windfall.js`); the app has none. Do not make a second order. (Lines 5, 10. Eli, Dec 25 night.)
3. What it costs you instead: under each What if answer that spends or frees money, one folded line with the same dollars invested until work stops, the days it moves the plan, and the hours of work it is. `js/math/ripple.js` on `beta` has this math for the web tools; reuse it. (Line 10. Eli, Dec 25 night: opportunity costs.)
4. Rent or buy, start to finish: rent, property tax, insurance and upkeep each rise at their own rate, the difference is invested, and a graph shows the year buying pulls ahead, or says it does not. Show the math on both sides. The app has the first version. (Lines 3, 10. Eli, Dec 25 night.)
5. One graph for each What if answer that has none: today's plan against the changed plan, one sentence above it that says what it shows. List the simulators without one first, then do three in a run. (Line 10. Eli, Dec 25 night: better graphs.)
6. Practice mode for Eli: from Me, pick a made-up client by one line about them, open the whole app as that person with a "Practice" bar at the top, and one tap brings Eli's own plan back untouched. Never saved to an account. (Line 1. Eli, Dec 25 night: practice with clients.)
7. Photo of a document: take a picture, read the numbers, and confirm each value with the person before it goes in. Blurry or unsure reads ask again and never guess. (Lines 4, 8. Eli, Dec 25.)
8. Values plan after the financial plan: rank spending by most important, most joy, and most flexible to cut. One screen, taps only. (Line 10. Eli, Dec 25.)
9. Each goal carries two tags: how fast its cost rises, and how flexible it is. Estimates are fine and are marked as estimates. (Line 10. Eli, Dec 25.)
10. "What you really need": after the rule-of-thumb number, narrow it to what this person must cover (housing settled means food and transport are left) and show the flexible range. (Line 10. Eli, Dec 25.)
11. Fund fees by tap: on each investing account, one tap for what it costs a year (index fund, target date fund, an advisor on top, do not know), and the plan shows what the fees take by the age work stops. The fee math is already in the simulator "what a fee costs" (`fees` in `app/js/math/sims-money.js`); reuse it, do not write a second one. Estimates are marked as estimates. Why: the client Eli wants most wants to invest and trusts nobody; today the fee is a number typed into one simulator and no account carries it. (Lines 8, 10. Scout, Dec 27: Boldin shipped fund fee insights on Oct 22, https://www.boldin.com/release-notes.)
12. Medicare premium tiers by income: the rule table with its source and date, one folded line in the tax view when income two years before 65 or later crosses a tier, and Roth conversions that know where the next tier starts. Shown only to someone near or past 63. It is gap 3 of "Gaps left" in `docs/BENCHMARK.md`; nothing in `app/js` counts it today. Medium: the table and the tax view first, conversions in a second run. (Lines 3, 10. Scout, Dec 27: Boldin shows the income range of each tier since Dec 1, https://www.boldin.com/release-notes; ProjectionLab 4.6 aims its tax strategies at the same cliffs, https://projectionlab.com/changelog.)
13. Moving out as a graph: one What if with the rent as taps and today's plan against the plan after the move. The wrong gap and the button that led nowhere are fixed (Done, Dec 30). (Line 10. Client lab, Dec 28: `family-home`.)
14. Rent or buy starts from the person's own home goal: `home-buyer` is saving $150,000 for a home, but the page opens at a typical $415,000 with 10% down and says buying is $91,093 ahead after 7 years. At $750,000 with 20% down ($150,000) it says renting is $93,573 ahead. Start from the goal, say which price is a guess, and show whether the monthly cost fits what is left over. Do it with line 4. (Lines 3, 10. Client lab, Dec 30: `home-buyer`, "Should I buy next year, or rent first?")
15. "Invest $75 more a month" gives the age of a different amount: `part-time` has $88 left, the move rounds down to $75, and the age beside it (76) is the one all $88 reaches. By hand $75 gets there at about 79. Work the age out from the amount the line names, or name the whole amount (`invest` in `app/js/math/today/moves.js`). Check every client whose move is rounded down. (Line 3. Client lab, Jan 1: `part-time`, "How much should I invest, and does it matter?")

## Better

### Broken, goes first on any day

1. Five checks of the game fail on `beta` (`npm run test:game`), with or without the Jan 1 rent or buy change: `credit-cards.js` (3, the 0% card that ends; look first for a date read from the clock, since the year just changed), `live-session-invite.js` (1, the words in the database file about running it two times), `taxes-and-self-employed.js` (1, the card that should say Recalculating). Find out for each whether the game or the test is wrong. (Line 3. Builder, Jan 1.)

### Old features (Wednesday, every second week)

1. Walk every made-up client to the one-page plan and fix the worst thing found. Comes back to the top of this list after it is done. (Lines 1, 2. Eli, Dec 25: "every variation of his clients walked through".)
2. What is left of the rows marked Rough in `docs/FEATURES.md` (on `beta`), one in a run: goals and life (own amount, odd dates), tuition rows in a bank file, a second adult on the plan, two states, random markets against the history replay, the tax view for a pension. (Lines 3, 8.)
3. Learn: give the three skills offered something to do or read behind them. The list itself is folded now. (Line 6.)
4. P4f. Mortgage interest over the $750,000 limit is not capped in the tax view, so the deduction can be too large for a big loan (`docs/FEATURES.md`, the Rough row of the tax view: "possible wrong number"). Cap it with the IRS source and date, and say the old number was wrong. In New York, the limit on itemized deductions at very high income is the same kind of gap: second run. (Line 3.)

### The look (Wednesday, the other weeks)

1. Unslop pass, one area for each run, in this order: Today, My money, Plan, What if, Me. Use the list in line 6 of the scorecard. Delete before adding. (Line 6. Eli, Dec 25.)
2. The one-page plan as something Eli is proud to hand over: one hero number, one graph, clear type, prints on one sheet. Try it on a `look-onepage` branch and send before and after. (Lines 2, 6.)
3. One set of parts for the app: the same card, row, button and graph on every place. List where they differ, then fix one kind in a run. (Lines 6, 11.)

### Fast and lean (Friday, every second week)

P1 (one math engine) goes first in this list, then P2 (the game's code), then the lines as they stood.

- P1a, what is left. The shared engine divides the yearly return by 12, so 9% a year grows as 9.38%; the rest of the app grows at exactly 9%. Pick one way in `js/math/homebuy.js` (the home's own growth already uses the exact one), run the copy tools, and say on the three screens that the number changed. About $3,000 to $4,000 on a $400,000 home over 7 years, no reference year moves. (Line 3. Builder, Jan 1.)
- P1b. Debt payoff through each copy: add the app (`app/js/math/core/debt.js`), the web app (`js/math/debt.js`) and the game's debts to `copies.mjs` for three made-up clients with debt, print the debt-free month from each, then move the copy that differs to the shared one. (Lines 3, 11.)
- P1c. The age work can stop, through each copy: the app (`app/js/math/retire/retire.js`), the web app's projection and the game's engine for the same three clients. Print the ages side by side first. Known from `docs/FEATURES.md`: the history replay says 74 of 91 and the random markets say 42 of 100 for the same young saver, because an average year adds 4.8% after inflation in one and 6.8% in the other. Decide nothing: show the two side by side with the reason, and put "which one leads" in `QUESTIONS.md` with a default. (Lines 3, 11.)
- P1d. The game's own copy of the student loan rules (`SL_REF`, older than Nov 25) reads `js/math/studentloan.js` through a built copy with a stale test, as the home and career math do. (Lines 3, 11.)
- P1e. The game's loan simulators count in future dollars with a return before inflation; the rest of the game counts in today's dollars at 7% after inflation (`game/KNOWN-WEAK.md` C9). One way for all, said on each screen. A number the player sees changes: say so. (Line 3.)
- P2a. Before anything in the game moves: a test file for `core/engine.js` (`derive`) and one for `core/metrics.js`, with hand sums (`game/KNOWN-WEAK.md` B7). 19 scripts have none; these two hold the numbers. (Lines 3, 11.)
- P2b. Three browser tests of the game with fixed expected results: sign-in, save, and one full flow from setup to the first plan (B5). (Line 3.)
- P2c. The 36 actions that are set in more than one place become one each, six in a run, `tools/game_walk` proving that the player sees no change (A9). (Line 11.)
- P2d. One feature file in a run becomes one object or one module, smallest files first, `tools/game_walk` proving no change (A2). 1,241 functions share one scope today. Count the `typeof part === "function"` tests before and after (282 on Nov 22). (Line 11.)
- P2e. The famous money ideas use real history (`MARKET_HISTORY` in `data/market.js`) in place of made-up years (C4). (Line 3.)

1. The effort count (line 4 of the scorecard) measures the old web app: `tools/e2e/effort.cjs` opens `/#/home/session`. Make it count taps and typing in `app/` for three clients, so line 4 can be checked. (Line 4. Found while setting up the loop, Dec 25.)
2. Measure the app's first visit again on `beta` (`npm run load`; 1.1 seconds to the first tap on Dec 11, 2.1 on Dec 27, 1.6 on Dec 28 after `organize-1`) and undo what makes it slower. Found: the front door still waits for the tax files, because `core/guess.js` imports `core/picture.js` for one function (`minimumOf`). (Line 4.)
3. The app grew from 21,617 to 27,960 lines on `beta` (Eli's ceiling is 30,000). Find the same thing written twice and merge it. (Line 11.)
4. Rent or buy, retirement and debt math each live in more than one place (the app, the web tools, the game). List the copies, show where their answers differ for the same person, and move one of them to shared math in each run. (Lines 3, 11.)
5. Catch this folder up with the Dec 27 launch. About 280 commits went to `main` in a week with no entry in `LOG.md`, and `beta` now equals `main`. In one run: move the Ready and Better lines that are built to Done with the proof (the values plan and the cost-rise tag look built: commit 6a65cb4e, `app/js/math/rises.js`), bring `docs/FEATURES.md` up to date, and write today's numbers as the new starting point: lines of code, seconds to the first screen, the QA.md score of Today. (Lines 11, 12. Scout, Dec 27, from the log.)

### Safe (Friday, the other weeks)

1. What stays behind: after sign-out the plan stays in the browser (`SECURITY.md` section 4). Offer "Clear this device" at sign-out, with the plan safe in the account first. (Eli, Dec 25 night: more secure.)
2. The chart library on two old pages is behind on versions (`SECURITY.md` section 4). Move to the fixed version and look at both pages, or draw those charts with the app's own chart and drop the library.
3. Walk every door as a stranger, as a client and as the wrong client: plans, share links, invites, uploaded files. Add a test for each door that has none.
4. Uploaded photos and statements: where do they go, how long are they kept, and can the client delete them? Say it in one plain line where they upload.

## Blocked

(none)

## Big bets, waiting on Eli

1. A client's own AI assistant can read their SLAM plan, read only, with their yes each time. Why now: YNAB opened this to ChatGPT, Claude and Gemini on Dec 17 (https://www.ynab.com/release-notes), Monarch on Oct 21 (https://www.monarch.com/whats-new), and Claude has its own bank-linked money dashboard in beta (Kitces, December 2026, https://www.kitces.com/blog/claudes-new-personal-finance-tool-is-an-ai-financial-dashboard-not-a-financial-advisor-for-now-and-more-of-the-latest-in-financial-advisortech-december-2026/). Tracking is turning into something every assistant does; SLAM's part is the plan, the shown math and the coach. Big: a new door into client data, so it needs Eli's yes and a full pass of `SECURITY.md`. A small first step that needs no new door: a "Copy my plan in plain words" button with no account names, to paste anywhere. (Line 10. Scout, Dec 27.)

2. The game with no connection (P2). The service worker asks the network first and no code fills its cache, so the game does not open offline (`game/KNOWN-WEAK.md` C7). Either fill the cache (then a new version has to reach the phone in a safe way) or take the cache code out. Taking a part out is Eli's call. Default until he says: leave it as it is.
3. The 87 older pages at the root (P1). Once a subject's math is shared, the older page and the app's What if show the same answer, and one of them could go. Which pages stay as links Eli sends to people, and which point to the app, is Eli's call. Nothing is removed until he says.
4. House Lights (P8). It lives in a claude.ai artifact, not in this repository, so the builder cannot reach it. Its own description says the ticket guide and the calendar are built. What is left is an end-to-end check of every feature (Eli, Dec 20: "every feature to actually work end to end") and Tonight Mode if it is not there. It needs one chat run.

## Done

- Jan 1 2027: P1a, rent or buy on one engine. The app reads a copy of `js/math/homebuy.js`, as the game does. 5 of 9 homes differed, now 0. On `beta`, commit c3bdaf38. The graph and the price from the goal stay in Ready 4 and 14.
- Jan 1 2027 (a chat run with Eli, not the builder): the rent counted twice is fixed on `beta` (commit bf6a01a9): the move added on What if takes the place of the move from the answers. The test fails on the old code and passes on the new.
- Jan 1 2027 (same run): old features 4, money before 59 and a half. The plan never takes pre-tax money early: it lives on a regular investing account, then a Roth ladder, and says so ("Before 59 and a half"). What was missing: when that account is short, the line now says what the missing part would carry as 10% extra tax (IRS Topic no. 557). No age or amount changed. On `beta`, commit bf6a01a9.

- Dec 30: old features 1, all 25 made-up clients read on the one-page plan, the worst thing fixed: `family-home` was told to raise pay by $750 before moving out, and it is $350. On `beta`, commit 5835891a. The line stays on top of its list, as it says.
- Dec 28: item 0, `organize-1` is in `beta` (commit dc936f19): the app's math and screens in folders by subject, one frame and one card for every screen, one place that fetches the data files.
- Dec 25: check-in by taps; Learn and the calculators follow the person; the card vault waits for debt; My money amounts line up; bank words, mortgage date and the 0% tax line fixed. On `beta`, commit c26cf7cf.
