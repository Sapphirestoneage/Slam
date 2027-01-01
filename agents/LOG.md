# Log

Newest first. Each run adds one entry of at most 14 lines.

## How an entry looks

```
### 2026-12-28 builder
Item: (the queue line)
Result: shipped (commit abc1234) | blocked (why) | already built (proof)
Before and after: (Better runs only, the same measure two times)
Scorecard: 1 Yes, 2 Yes, 3 Yes, 4 same (212 taps), 5 Not yet, 6 Yes on Today, 7 Today 12 of 12, 11 +40 / -95 lines
Lab: (client id, the question, taps to the answer, the worst thing found)
Lesson: (one line, or none)
Next: (the queue line now on top)
```

## Entries

### 2027-01-01 builder
Item: Better, fast and lean, P1a: rent or buy on one engine (first Friday run)
Result: shipped to `beta` (commit c3bdaf38). Not live. Numbers a client sees changed because the old ones were wrong: the cash up front and each month's difference were not left to grow. The screen says so under Show the math
Before and after: homes where the app and the web tool disagree, 5 of 9 to 0 of 9 (`node tools/audit/copies.mjs`, which now also compares the dollars: 9 of 9 were apart). Three of Eli's reference answers of Dec 26 went from "not built" to PASS. `home-buyer`, $750,000, 20% down, 7 years: renting ahead by $93,573 to $187,690, and "after year 15" to "not within 30 years". A second sum written apart gives the same dollars for 4 homes. "True cost, year 1" moved a little ($6,152 to $6,175): upkeep and tax now rise inside the year
Checks: `node --test` 3,165 with 0 failures (16 known "not built yet", were 19), golden 152 pass 0 fail, `clients_walk.cjs` all clients clean, `layout.cjs` 0 in every column, `csp.cjs` refused nothing. `npm run test:game`: 8,800 ok, 5 failed in 3 files, the same 5 on `beta` without this change (now under Broken). One old test changed: it said a longer stay favors buying at $1,500 of rent for a $400,000 home, which Eli's reference answers contradict; it now uses his $3,000 and $2,300 cases
Scorecard: 1 Yes, 2 one sheet Yes (the math taps not walked), 3 better, 4 not checked (`effort.cjs` counts the old web app), 5 Not yet, 6 Yes on Rent or buy, 7 no blocker or major, 8 same, 9 Yes, 11 own code of the simulator is the same length; the shared copy adds about 200 lines (43,130 of 43,600)
QA.md, by a loop: Rent or buy passes 1 to 4 and 6 to 11 at 390, 1280 and 1440, dark (light not looked at). Minor: 13 prices fill the first phone screen, so the answer is below the fold; no graph (Ready 4). 5 and 12 are Eli's
Lab: `part-time`, "I have a little left each month. How much should I invest, and does it matter?" On a phone 1 tap from Today (Your whole list, Open); at 1280 the list page was opened by its address, its taps not counted. No graph beside it. First stop: Today leads with splitting the spending, not with this. It says invest $75 and gives age 76, but 76 needs all $88 that is left. By hand $75 gets there at about 79. In Ready
Lesson: see SCORECARD.md
Last Friday list: fast and lean. Next Friday: safe, line 1 (Clear this device). Next run, Monday: the five game checks under Broken, then Ready, P4a

### 2027-01-01 chat run with Eli (not the builder)
Item: Eli, Dec 31: "Do em all" (the nine projects at the top of `QUEUE.md`), then "Do as much as you can w no answers from me"
Result: shipped to `beta` (commits 5252c89c, 487080d0, cf6768d6, bf6a01a9). Not live. On `main`: the one test-only fix (bb3989e7) and these files
What changed: Broken 1, the rent after moving out is in the forecast one time. Old features 4, the 10% extra tax shows when the bridge before 59 and a half is short (no age or amount changed). A test that read the clock failed from Jan 1 2027 on every branch: fixed. P1 started: `node tools/audit/copies.mjs`, 5 of 9 homes get a different rent-or-buy year in the app and in the web tool
Database: nothing changed. Live Session Mode needs two columns, one right and one rule, and the newer `live_session_set`. Running the first file again, as `ELI-TODO.md` said, would have undone three later fixes (40 links a day, the admin-only path, the pinned search path). A small file adds only what is missing; the confirm box on Eli's screen got no answer, so it waits
Checks: `node --test` 3,159 with 0 failures (19 known "not built yet"), the door tests 40 of 40 with the new database file. NOT run: `layout.cjs`, `clients_walk.cjs`, `csp.cjs`, screenshots (no browser could start in the chat run). No screen's layout changed: one sentence was added to the math line of "Before 59 and a half"
Scorecard: 3 better (the double rent), 10 Yes (the 10% line names what the bridge lacks and what it would cost), 11 app code about +30 / -8 lines with the version stamps left out (tests, the audit tool and the database file come on top), 13 better (a loosening that was about to be run was caught)
Lab: not run
Lesson: see SCORECARD.md, two lines
Next: the builder's Friday list. P1a (rent or buy on one engine) is on top of fast and lean

### 2026-12-30 builder
Item: Better, old features 1, walk every made-up client to the one-page plan and fix the worst thing (with the first half of Ready 13)
Result: shipped to `beta` (commit 5835891a). Not live. The number a client sees changed because the old one was wrong: the plan forgot the $400 a month to family that ends in Oct 2027, before the move
Before and after: the gap before moving out, `family-home`: $750 to $350 (by hand: $550 + $400 - $1,300 = -$350, the forecast's own figure). The button under it: a list with no such move, to the rent question in 1 tap and back to the same page. First screen: 28 files before and after (seconds not measured)
Checks: `node --test` 3,162 with 0 failures (19 known "not built yet"), `layout.cjs` 0 in every column, `clients_walk.cjs` all clients clean, golden 149 pass 0 fail, `csp.cjs` refused nothing (its first run stopped on a browser error with other checks running; alone it passed)
Scorecard: 1 Yes, 2 one sheet Yes (each number's math not tapped), 3 better, not yet (the rent counted twice, see the queue), 4 not checked (`effort.cjs` counts the old web app), 5 Not yet, 6 Yes on Goals and life, 8 same, 9 Yes, 11 +76 / -27 lines with tests, 13 Yes for the page policy and the doors
QA.md, by a loop: One-page plan and Goals and life pass 1 to 4 and 6 to 11 at 390 and 1280, dark; Minor: the one page still says "Invest $550 a month" from Dec 2027 with no word that the move a year later ends it. 5 and 12 are Eli's
Lab: `home-buyer`, "Should I buy next year, or rent first?". 3 taps to Rent or buy, no graph. By hand $91,093, the same as the app. She would stop at the price: it opens at a typical $415,000, not at the home she saves for, and at her own size of home the answer turns around
Lesson: see SCORECARD.md
Last Wednesday list: old features. Next: Better, "Broken, goes first on any day", the rent counted twice

### 2026-12-28 builder
Item: Ready 0, bring `organize-1` into `beta`
Result: shipped to `beta` (commit dc936f19). Not live
Before and after: first screen on a slow phone 2.1 to 1.6 seconds (3 runs each); app code 43,561 to 43,092 lines; about 180 files in 2 flat folders to 17 folders by subject; 222 pictures compared, no change to any screen (Learn, all folds open, differs between two runs of the old code too)
Checks: `node --test` 3,160 with 0 failures (19 known "not built yet"), `layout.cjs` 0 in every column, `clients_walk.cjs` all clients clean, `csp.cjs` refused nothing, `app_walk.cjs` no errors
Scorecard: 1 Yes, 2 one sheet Yes (the math taps were not walked), 3 not yet (the lab's $750 against $350), 4 not checked (`effort.cjs` counts the old web app), 5 Not yet, 6 Yes (nothing looks different), 9 Yes, 11 +5,431 / -5,781 lines over the whole change, 13 Yes for the page policy and the doors
QA.md: no screen was changed, so no screen was scored again
Lab: `family-home`, "Can I afford my own place?". 2 taps on a phone (Today, Your whole list), no graph. By hand: $550 left, less $1,300 more rent, is $750 short today and $350 short once the family is paid back in Oct 2027. The app says $750 for a move at the end of 2028. She would stop at "Try a move in What if": the page it opens has no such move
Lesson: see SCORECARD.md, the merge line
Next: Ready 1, jump ahead

### 2026-12-27 scout
Inside: no builder entry since Dec 26, while about 280 commits and the big launch went to `main` by chat. Line 5 still reads Not yet in the last entry, line 4 cannot be checked (`effort.cjs` counts the old web app), nothing is Blocked. Ready lines 8 and 9 look built already.
Outside, read today: Boldin, ProjectionLab, Monarch and YNAB release notes, eMoney's Dec 2 release, Kitces for December. Rocket Money: nothing new since its September assistant. FIRE forums: no thread could be opened, so nothing from them was used.
Dropped, SLAM has it: a read-only shared plan (Boldin, Dec 10), documents read with each value confirmed (eMoney, Dec 2), 2027 limits (ProjectionLab 5.0.1), card interest as its own line (YNAB, Oct 7).
Added: Ready 11 fund fees by tap (small), Ready 12 Medicare premium tiers (medium); Better, old features 4, money before 59 and a half (small); Better, fast and lean 5, catch this folder up with the launch (small). Big bets: a client's AI assistant reads the plan, read only.
Panel, in short: the Money Guy Show and Mr. Money Mustache both put fees first; Brad and Jonathan and Mindy Jensen care most about money before 59 and a half; Alexis sees none of it unless it is one tap and folded; Tom wants the Medicare tiers and the AI door, Scott Galloway asks what is left for SLAM when every assistant tracks spending.
Next: unchanged, item 0 of Ready. The scout would do "catch up with the launch" before anything new; that is Eli's call.

### 2026-12-26 trim and folders, from a chat with Eli
Result: on the branch `organize-1`, not on `beta` yet: SLAM-NIGHT-1 was working there
Before and after: first screen on a slow phone 1.6 to 1.1-1.4 seconds; 314 written-out copies of the same six layout pieces to one each; 136 files in 2 flat folders to 17 folders by subject; 192 pictures of 192 the same
Checks: full tests, app walk, all 16 clients, a real picture read, a bank file, a spreadsheet written. One failure is not from this work: a word in `tests/golden/reference.js`
Next: item 0 of Ready

### 2026-12-25 first Better run, from a chat with Eli
Item: old features and the look, on the screens of the client `cards` first
Result: shipped to `beta` (commit c26cf7cf). Not live
Before and after, on a phone: Learn 2,665 to 990 pixels tall; card vault with card debt 1,858 to 844; check-in update of a balance from typing to 1 tap; Calculators 844 to 1,213 (four picks added on top)
Scorecard: 1 Yes, 2 Yes, 3 Yes, 6 better (no more side stripe on a picked button), 8 better, 11 the whole app grew by 3 lines (new tests apart)
Lab: `cards`, "what do I do next?", Learn told a person with 29% card debt to buy a first investment. Fixed
Lesson: look at the screens as one made-up client before reading the list of known problems. The worst thing was not on the list
Merged two into one: "Quick sliders" and "Change one thing". App size 31,999 of 32,000 lines, so the next addition needs a cut first
Not checked: `layout.cjs` was stopped before its end (it covers the older web app; `app/` was measured apart, 576 screens, no problem)
Next: Ready line 1 on Monday

### 2026-12-25 set up, part 2
Windfall, opportunity cost, rent or buy, graphs and practice mode joined Ready. The client lab joined every builder run.
The week joined: Monday new, Wednesday old features or the look, Friday fast or safe.
Code goes to `beta` while it is ahead of `main` (55 commits today). Baseline on `main`: all 16 clients open every tab and print one sheet.

### 2026-12-25 set up
The loops were set up from a chat with Eli. Nothing built yet. The first builder run takes Ready line 1.
