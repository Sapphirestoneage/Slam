# Queue

The builder takes the top line of the day's list ("The week" in `README.md`): Ready on Monday, Better on Wednesday and Friday. One line for each run. Eli can reorder by saying so in any chat.
Each line: what, why (the scorecard line it moves), and where it came from.

## Ready

### New things (Monday)

0. Before anything new: bring the branch `organize-1` into `beta` when `beta` has been quiet for 30 minutes. It is the trim and the folders Eli asked for; no screen changes. Its `tools/organize/README.md` has the steps. This is the whole item for that run. (Lines 11, 12. Eli, Dec 26.)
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

## Better

### Old features (Wednesday, every second week)

1. Walk every made-up client to the one-page plan and fix the worst thing found. Comes back to the top of this list after it is done. (Lines 1, 2. Eli, Dec 25: "every variation of his clients walked through".)
2. What is left of the rows marked Rough in `docs/FEATURES.md` (on `beta`), one in a run: goals and life (own amount, odd dates), tuition rows in a bank file, a second adult on the plan, two states, random markets against the history replay, the tax view for a pension. (Lines 3, 8.)
3. Learn: give the three skills offered something to do or read behind them. The list itself is folded now. (Line 6.)

### The look (Wednesday, the other weeks)

1. Unslop pass, one area for each run, in this order: Today, My money, Plan, What if, Me. Use the list in line 6 of the scorecard. Delete before adding. (Line 6. Eli, Dec 25.)
2. The one-page plan as something Eli is proud to hand over: one hero number, one graph, clear type, prints on one sheet. Try it on a `look-onepage` branch and send before and after. (Lines 2, 6.)
3. One set of parts for the app: the same card, row, button and graph on every place. List where they differ, then fix one kind in a run. (Lines 6, 11.)

### Fast and lean (Friday, every second week)

1. The effort count (line 4 of the scorecard) measures the old web app: `tools/e2e/effort.cjs` opens `/#/home/session`. Make it count taps and typing in `app/` for three clients, so line 4 can be checked. (Line 4. Found while setting up the loop, Dec 25.)
2. Measure the app's first visit again on `beta` (`npm run load`; it was 1.1 seconds to the first tap on Dec 11) and undo what made it slower. (Line 4.)
3. The app grew from 21,617 to 27,960 lines on `beta` (Eli's ceiling is 30,000). Find the same thing written twice and merge it. (Line 11.)
4. Rent or buy, retirement and debt math each live in more than one place (the app, the web tools, the game). List the copies, show where their answers differ for the same person, and move one of them to shared math in each run. (Lines 3, 11.)

### Safe (Friday, the other weeks)

1. What stays behind: after sign-out the plan stays in the browser (`SECURITY.md` section 4). Offer "Clear this device" at sign-out, with the plan safe in the account first. (Eli, Dec 25 night: more secure.)
2. The chart library on two old pages is behind on versions (`SECURITY.md` section 4). Move to the fixed version and look at both pages, or draw those charts with the app's own chart and drop the library.
3. Walk every door as a stranger, as a client and as the wrong client: plans, share links, invites, uploaded files. Add a test for each door that has none.
4. Uploaded photos and statements: where do they go, how long are they kept, and can the client delete them? Say it in one plain line where they upload.

## Blocked

(none)

## Big bets, waiting on Eli

(none yet. The idea scout adds here.)

## Done

- Dec 25: check-in by taps; Learn and the calculators follow the person; the card vault waits for debt; My money amounts line up; bank words, mortgage date and the 0% tax line fixed. On `beta`, commit c26cf7cf.
