# Queue

The builder takes the top line of the day's list ("The week" in `README.md`): Ready on Monday, Better on Wednesday and Friday. One line for each run. Eli can reorder by saying so in any chat.
Each line: what, why (the scorecard line it moves), and where it came from.

## Ready

### New things (Monday)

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

## Better

### Broken, goes first on any day

1. The rent counted twice: someone who said they will move out, and then taps "Add this to my plan" on What if, "Life events: a move", "Moving out on your own", has the new rent in the forecast two times. Seen with `home-buyer`: $3,200 a month from now, and $3,200 more in a year (`lifeChanges` in `app/js/math/plan/forecast.js`). The added change should take the place of the one from the answers. (Line 3. Builder, Dec 30.)

### Old features (Wednesday, every second week)

1. Walk every made-up client to the one-page plan and fix the worst thing found. Comes back to the top of this list after it is done. (Lines 1, 2. Eli, Dec 25: "every variation of his clients walked through".)
2. What is left of the rows marked Rough in `docs/FEATURES.md` (on `beta`), one in a run: goals and life (own amount, odd dates), tuition rows in a bank file, a second adult on the plan, two states, random markets against the history replay, the tax view for a pension. (Lines 3, 8.)
3. Learn: give the three skills offered something to do or read behind them. The list itself is folded now. (Line 6.)
4. Money taken from a retirement account before 59 and a half: say what the plan does today for someone who stops work at 50. The age is a rule (`earlyAge` in `app/js/math/rules.js`), but the scout found no place where the 10% extra tax is counted. Either the plan never takes that money early (then say so on the screen, with the bridge it uses), or it does and the 10% is missing (then count it and say the old number was wrong, with the IRS source). (Line 3. Scout, Dec 27: Boldin added this to its projections on Oct 15, https://www.boldin.com/release-notes.)

### The look (Wednesday, the other weeks)

1. Unslop pass, one area for each run, in this order: Today, My money, Plan, What if, Me. Use the list in line 6 of the scorecard. Delete before adding. (Line 6. Eli, Dec 25.)
2. The one-page plan as something Eli is proud to hand over: one hero number, one graph, clear type, prints on one sheet. Try it on a `look-onepage` branch and send before and after. (Lines 2, 6.)
3. One set of parts for the app: the same card, row, button and graph on every place. List where they differ, then fix one kind in a run. (Lines 6, 11.)

### Fast and lean (Friday, every second week)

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

## Done

- Dec 30: old features 1, all 25 made-up clients read on the one-page plan, the worst thing fixed: `family-home` was told to raise pay by $750 before moving out, and it is $350. On `beta`, commit 5835891a. The line stays on top of its list, as it says.
- Dec 28: item 0, `organize-1` is in `beta` (commit dc936f19): the app's math and screens in folders by subject, one frame and one card for every screen, one place that fetches the data files.
- Dec 25: check-in by taps; Learn and the calculators follow the person; the card vault waits for debt; My money amounts line up; bank words, mortgage date and the 0% tax line fixed. On `beta`, commit c26cf7cf.
