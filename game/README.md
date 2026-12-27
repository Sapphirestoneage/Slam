# SLAM the Game: start here

SLAM the Game is a money game for one household. It runs in a browser. It has no build step.

Live site: https://play.stresslessaboutmoney.com/game/

Retirement engine by Zack, MIT license (section 11).

This page tells a new developer how the game is made, how to run it, and where its weak points are.

This folder is the only copy of the game. An older copy inside Claude is retired.

| Document | Contents |
|----------|----------|
| `README.md` | This page. |
| `CODE-MAP.md` | A generated map: each file with its purpose and size, and the counts of the weak patterns. |
| `KNOWN-WEAK.md` | Each known weak point, with the recommended repair. |
| `MATH-GAME.md` | Each headline number: its formula, its code, the source of each constant, a worked example to redo on a calculator, and how to check it. |
| `../DECISIONS.md` | Each judgment call of the builds, with the reason and how to undo it. Search the code for `DECISION (` to find them in place. |
| `tests/README.md` | How the tests work, and the list of test files. |
| `unused/README.md` | The code that nothing calls. |

## 1. The six facts you must know first

1. **The game uses classic scripts.** `index.html` loads 235 script files in a fixed order (233 of the game and two bundles from outside, in `vendor/`: the retirement engine and the Supabase sign-in library, pinned at 2.119.2). All functions and constants are in one global scope. There are no modules.
2. **Each file starts with a header.** The header gives PURPOSE, INPUT, OUTPUT and DEPENDS ON. Read the header before you read the code.
3. **The screens are HTML text.** Each screen function returns one HTML string. `render()` puts the string in the page. One click handler reads the `data-a` attribute and calls `ACT[name]`.
4. **A screen function calls its parts by name.** A feature file can add a row to a screen of a different file, for example to Home. It does this with a named function (a part), and the screen function calls that part. No file replaces a function of a different file. Section 6 shows the pattern.
5. **All data is one object, `G`.** `G.chars` is the list of player profiles. `save()` writes `G` to the browser storage. On the website, `account/supa.js` and `account/cloud.js` also write `G` to the Supabase database for the account.
6. **`derive(c)` does the math.** It takes one profile and returns all computed numbers (net worth, savings rate, era, and more). The screens show these numbers. They do not calculate.

## 2. Run it

```
python3 -m http.server 8000
```

Open http://localhost:8000/game/. Without an internet connection the game runs in demo mode, and the data stays in the browser.

## 3. Test it

```
npm run test:game
```

The command runs 175 test files (7,184 checks) in Node.js. It needs no browser. Each test file has the name of its feature. `tests/README.md` has the list and tells how a test file works.

All checks pass, and the command ends with exit code 0. One file (`addon-sealed-files.js`) has a part that needs the private add-on source. In this repository that part prints `SKIP`.

The last line of the output shows if the version stamps are correct (section 10).

GitHub runs `node --test` and `npm run test:game` on each push (`.github/workflows/test.yml`). A failure shows as a red X next to the commit.

`node --test` runs the tests of the main SLAM app (about 1,800 checks). It does not run the game tests.

## 4. Where things are

The scripts are in five folders. The folder shows the role of a file. It does not change the load order: `index.html` is the only place that sets the load order.

| Folder | Role | Files |
|--------|------|-------|
| `core/` | The math, the data model, the error record and the card "Coming soon". Each screen depends on these files. | `report.js`, `soon.js`, `engine.js` and its 16 parts (`engine-map.js` to `engine-shapes.js`: one engine, cut by subject on 2026-12-11, loaded one after the other),  `engine2.js`, `homebuy.js` (home buying and renting, a copy of `js/math/homebuy.js`), `career.js` (career and education, a copy of `js/math/career.js`, made by `tools/game_career_build.mjs`; do not edit it), `trip.js` (travel and the FIRE journey, a copy of `js/math/household.js` and `js/math/trip.js`, made by `tools/game_trip_build.mjs`; do not edit it), `statuses.js` (the FIRE statuses: a copy of `js/math/statuses.js` of the main app with the draft option words, made by `tools/game_statuses_build.mjs`; do not edit it), `recalc.js` (the math of Recalculating: a copy of `js/math/recalc.js` of the main app, made by `tools/game_recalc_build.mjs`; do not edit it), `reportcore.js` (Report a bug or idea: a copy of `js/report/core.js` of the main app, made by `tools/game_report_build.mjs`; do not edit it), `quizcore.js` (the one quiz engine: a copy of `js/math/quizcore.js` of the main app, made by `tools/game_quiz_build.mjs`; do not edit it), `metrics.js`, `jobs.js` (the math of the six unpaid jobs: a copy of `js/math/jobs.js` of the main app, made by `tools/game_jobs_build.mjs`; do not edit it), `enough.js` (the math of Lifestyle creep and enough, and the ranges of Rough numbers: a copy of `js/math/enough.js` of the main app with the CPI row as `EN_CPI`, made by `tools/game_enough_build.mjs`; do not edit it), `withdraw.js` (the ways to take money out: a generated copy of `js/math/withdraw.js` of the main app; do not edit it, run `node tools/game_withdraw_build.mjs`), `askrank.js` (asking fewer questions: the cost of not knowing, the one ranking of the open questions and the stopping rule, a copy of `js/math/askrank.js` of the main app made by `tools/game_askrank_build.mjs`; do not edit it) |
| `data/` | Data only. No functions. | `skills.js`, `skills2.js` (the 25 short trees), `skillthemes.js` (the skill tree), `quizskins.js` (the quiz skins and the skills they route to; `tools/game_quiz_build.mjs` makes it from `js/quiz/skins/` of the main app; do not edit it), `qr.js` (one QR code picture), `market.js` (US market history by year, from Shiller), `limits2026.js` (the 2026 account limits, from the IRS), `takeout2026.js` (the early-access rules and the health-plan credit table), `cardtemplate.js` (the template of one card: fields, switches, categories; the admin page loads it too), `cards2026.js` (93 cards as full template records; `tools/game_cards_build.mjs` makes it), `health2026.js` (average 2026 health premiums, from KFF), `roles.js` (the six unpaid jobs and their recurring tasks), `patchnotes.js` (the patch notes of "What's new"; each run adds one entry at the end; the web app reads it too), `retire-*.json` (the tax tables of the retirement engine, changed from YAML) |
| `account/` | Sign-in, the database, the save to the cloud, the roles, and the add-on system. | `door.js` (the front door: the landing screen of a new visitor, before `supa.js`), `supa.js`, `trust.js` (the line "Coaching and education, not investment advice.", calm words for the sign-in emails, Delete my account; `privacy.html` loads it too), `cloud.js`, `gate.js`, `addon.js`, `coachplus.js` (the demo with made-up clients, results, the pipeline; only `coach.html` loads it), `liveflag.js` (the one switch of Live Session Mode, off; the game loads this file only), `live.js`, `liveio.js`, `livesim.js`, `liveroom.js`, `livecoach.js`, `livefill.js`, `liveland.js` (Live Session Mode: the rules, the adapters, the stand-ins, the session page, the coach's card, what a line of the call means, and how it lands on the profile; only `session.html` and `coach.html` load them), `roles.js` (the hats Player, Coach and Admin, and the audit lines; all three pages load it), `layout.js` (the live layout that the owner published in the admin app: a module that is off hides its Menu rows; the built-in layout is the fallback), `cardadmin.js`, `adminmore.js` and `foundadmin.js` (only `admin.html` loads them), `coachpage.js` (only `coach.html` loads it) |
| `screens/` | The main screens, the click actions, the navigation and the setup questions. | `ui.js` and its 27 parts (`ui-themes.js` to `ui-start.js`: the main screens, cut by subject on 2026-12-11, loaded one after the other; `ui-home.js` has `home()`, `ui-actions.js` has `ACT`, `ui-start.js` has the click handler), `ux.js`, `planner.js`, `nav.js`, `tidy.js`, `smart.js`, `profiles.js`, `dash.js` (the kit of the dashboard look: stat tiles, charts, the Time-Money dial; DESIGN.md "Reference: Tally") |
| `features/` | One file for each feature. Each file adds its sheets and its actions. | 143 files, and 12 simulators in `features/sims/`. `CODE-MAP.md` gives the purpose of each one. |
| `vendor/` | Code from outside the game. Do not edit it. The game loads `retire-engine.js` before `core/engine.js`. | `retire-engine.js` (the retirement engine, one bundle), `retire-worker.js` (its Web Worker), `RETIRE-ENGINE-LICENSE.txt` |
| `unused/` | Code that nothing calls. The game does not load it. | `no-caller.js` |
| `tests/` | The tests. | `run.cjs`, `harness.cjs`, one file for each feature |

These files stay in `game/` because the browser or the tools look for them there: `index.html`, `admin.html` (the administrator page), `coach.html` (the coach page), `session.html` (the session page of Live Session Mode; it shows "Coming soon" while the switch is off), `privacy.html` (the privacy page, with Delete my account), `sw.js` (the service worker), `manifest.json`, the two icons, and `x1.json` and `x2.json` (the add-ons, see section 7).

| Subject | Files |
|---------|-------|
| Famous money ideas | `features/roof.js`, `features/ideas.js` to `features/ideas5.js`, `features/ideasz.js` |
| Later eras and the account recommendation | `features/eras.js`, `features/dep.js` |
| Fork Theory, spending plan, audit score | `features/fork.js`, `features/csp.js` |
| The Plan batch: shared parts (chips, Guess / Close / Exact, columns, the flip chart) | `features/kit.js` |
| The two paths, retirement odds, the tax view | `features/paths.js`, `features/odds.js`, `features/taxview.js` |
| Insurance needs, investment mix and fees, while you slept | `features/cover.js`, `features/mix.js`, `features/slept.js` |
| The FI ratio on Key numbers, and the card "You can stop sprinting" on Home | `features/coast.js` |
| The simulators: the engine, and one file for each | `features/sim.js`, `features/sims/*.js` |
| The front door (the landing screen, Start with no account) and the answer to "Am I okay?" | `account/door.js`, `features/okay.js`, `docs/LAUNCH-LINK.md`, `tools/qr_slam.py`, `tools/e2e/door_walk.cjs` |
| My plan on one page, the Ask front door, quotas and the savings rate by month | `features/plan.js`, `features/ask3.js`, `features/quota.js` |
| The spreadsheet of the plan (each number with its formula), and Export: the .xlsx file, written by `js/sheet/` of the web app | `features/book.js`, `features/firelink.js` |
| Where am I (the Quest Log): Continue, the trail, Journey, Areas, Questions, Time | `features/questlog.js` |
| The Galaxy: the 750 skills as stars on one canvas, with lanes and gateway stars | `features/stars.js` |
| Port batch 1, taking money out and the two ages | `features/takeout.js`, `features/ages.js` |
| Your apps: what each app kept, when it pays and what is still on its way (Platform P&L) | `features/gigapps.js`, with the web app's math and the dated help pages in `core/gigcore.js` (made by `tools/game_gig_build.mjs`) |
| The home that is sold one day, in What it could be: `features/cbhome.js` (`cbHomeOf`: the sale and what is missing), on the web app's rule in `core/homesale.js` (made by `tools/game_homesale_build.mjs`; do not edit the copy) | `features/cblater.js` (the way), `core/paylayers.js` (one-time money and a cost that starts); the home's value and its loan are `c.x.home`, one home |
| The tax on the way out (traditional money, gains, the taxed part of Social Security): one year is `cbTaxYear` in `features/couldbe.js`, on the web app's rule in `core/outtax.js` (made by `tools/game_outtax_build.mjs`; do not edit the copy) and the tables of `features/retire.js` | `features/cbtax.js` (the way), `core/paylayers.js` (the years), `features/takeout.js` (`tkoGain`: how much of a taxable account is growth, asked once) |
| The profit of a one-person business: how many ask, the room in a month and the price (a tab of Working for yourself) | `features/profit.js` (`bzBody`, called by `gxSheetBase` in `features/gig.js`), with the web app's math in `core/profitcore.js` (made by `tools/game_profit_build.mjs`; do not edit the copy) |
| One small question at a time: the shared part for any list of questions (why we ask, where to look, a tap is Close, a typed number is Exact, "I don't know yet" stays blank) | `features/oneq.js`: a feature adds its list with `oqAdd(id, fn)` and shows `oqBody(id, c)`, then `oqAnswers(id, c)`. The lists of the money log, the schedules and the goals: `features/smallasks.js`; of Working for yourself: `features/gigasks.js` and `features/gigapps.js` |
| The benefits cliff map: where you stand on food help, the EITC, child care help and the children's coverage, and what a raise keeps | `features/cliffmap.js` (the tab "A raise" of Benefits and health), with the web app's math in `core/cliffcore.js` (made by `tools/game_cliff_build.mjs`) |
| City income tax in the tax view: New York City from the reference data, any other city on the player's own rate | `features/citytax.js` (parts of `taxvCalc`, `taxvSheet` and `taxvBook` in `features/taxview.js`), with the web app's math in `core/citytax.js` (made by `tools/game_citytax_build.mjs`) |
| The FIRE dashboard (each year to the end of the plan), the session summary and the plan report | `features/firedash.js`, with the web app's math in `core/firesheet.js` (made by `tools/game_firesheet_build.mjs`; do not edit the copy) |
| Compare the ways: the same plan through each way to take money out | `features/ways.js`, `core/withdraw.js` (the rules), `features/odds.js` (the run) |
| Port batch 1, the stress test, the life event blocks, the windfall | `features/stress.js`, `features/blocks.js`, `features/windfall.js` |
| Port batch 1, countdowns on My Goals, two job offers, which account next | `features/countdown.js`, `features/offers.js`, `features/nextacct.js` |
| Port batch 1, the ledger with three statements, the card vault | `features/ledger.js`, `features/vault.js` |
| Recalculating (the new date and the next turn, the short month, the cushion refill, the safe-to-fail line), the letter exercise, the optional Mistake audit | `features/recalc.js`, `features/exletter.js`, `features/audit.js`, `core/recalc.js` |
| Quizzes: one engine, one sheet, a skin for each quiz (to add one: `docs/QUIZ-ENGINE.md`); the Money Chart is scored by the same engine | `features/quizzes.js`, `core/quizcore.js`, `data/quizskins.js`, `features/chart.js` |
| The money sins read (Menu > "Your money read") and the Rings theme (a theme in THEMES; the ruler of the main pull in the boss fights) | `features/sins.js`, `features/rings.js`, `core/sins.js` (a copy of `js/math/sins.js` of the main app, made by `tools/game_sins_build.mjs`; do not edit it), the words in `js/quiz/skins/sins.js` (copied to `data/quizskins.js`) |
| Report a bug or idea: the button on each screen, the list on the device, the note "It's fixed"; the admin Reports inbox | `features/fbreport.js`, `core/reportcore.js`, `account/adminmore.js` |
| Founding Testers (the first 50 accounts that finish setup), Share SLAM (the personal link `?ref=code`), What's new (the patch notes) | `features/founding.js`, `data/patchnotes.js`, `account/foundadmin.js`, `supabase/migrations/20261125190000_founding_and_referrals.sql` (not applied) |
| The live layout from the admin app SLAM Admin (the latest change is always live; save points and undo): the game asks for the live layout, keeps a copy on the device, and hides the Menu rows of a module that is off | `account/layout.js`, `screens/planner.js` (`menuItems`), `supabase/admin/003_publish.sql` (not applied), `tests/layout-from-admin.js` |
| Live Session Mode (behind the switch `LIVE_SESSION_READY` in `account/liveflag.js`): the invite link that is the sign-up, the session room, the live fill with the spoken confirmation and the what-ifs (rules, not joined to a saved game yet) | `account/liveflag.js`, `account/live.js` (rules, values only), `account/livefill.js` (what one line means), `account/liveland.js` (how it lands on the profile; `docs/LIVE-SESSION-BUILD.md`), `account/liveio.js` (adapters and the room controller), `account/livesim.js` (stand-ins), `account/liveroom.js` and `session.html` (the session page), `account/livecoach.js` (the coach's card), `supabase/migrations/20261125210000_live_sessions.sql` (not applied) |
| Career and education: a course or degree, side by side, the credential stack, the match that stays with the job, the launch window | `features/career.js`, `core/career.js` (the one engine with `career.html` of the web app) |
| A goal wired to an account and its automatic deposit, in three taps; the health and insurance quests (run JOE-1, features 4 and 5) | `features/goalwire.js`, `features/careq.js`, `data/roles.js` (`WIRE_OPTIONS`, `CARE_QUESTS`) |
| Trips and the journey: a trip line by line, points or cash, a group split by share or by item, the FIRE journey map | `features/trip.js`, `core/trip.js` (the one engine with `trip.html` of the web app) |
| Eli's frameworks and the canon: eight famous money ideas (SWAN, Second Mouse, Trust, the Advice translator, the Baby Steps, the wealth stages, Die With Zero, the net worth peak), Your Money or Your Life as nine steps, the quick wins, the next dollar on Home | `features/canon.js`, `core/frameworks.js` (a copy of `js/math/frameworks.js` of the main app, made by `tools/game_frameworks_build.mjs`; do not edit it) |
| Your unpaid jobs (the six jobs of running your money), admin hours (Running it and Living it), the four ways out of each task (run JOE-1) | `features/jobs.js`, `data/roles.js`, `core/jobs.js` (a copy of `js/math/jobs.js` of the main app, made by `tools/game_jobs_build.mjs`; do not edit it), `docs/JOB-OF-EXISTING.md` |
| Lifestyle creep (each category year over year next to income, the lines faster than prices, the quiet card), the few lines (Pareto), Enough and room for error, Rough numbers (run Not built, groups 1 to 5, Part 3) | `features/enough.js`, `core/enough.js` (the one engine with the Budget and Goals of the web app) |
| Joy and enough (run Finish everything partly built, Part 8): joy per dollar (a joy tap on each spending line, share of joy, joy per $100, joy per hour of work), the fulfillment curve and the Enough meter, the rich-life list (memory dividends, the regret view), every subscription as days on the free date; `joyHomeLine(c)` waits for Home | `features/joy.js`, `core/enough.js` (the same engine as Lifestyle creep and enough) |
| Households together (run Finish everything partly built, Part 12): Same question on one phone or two (an answer code), the talk points (also on the guild's money date), FI together with the gap, a shared home's equity for any number of people, the tax gap when only two can marry, Share by email (a draft the person sends) | `features/hhold.js`, `core/hhold.js` (a copy of `js/math/hhold.js` of the main app, made by `tools/game_hhold_build.mjs`; do not edit it) |
| Giving (run Finish everything partly built, Part 16): the giving rate on the base the player picks and the share it comes to (maaser), one gift in hours and days, bunching on the 2026 federal rules, envelopes inside one account, the maaser credit for giving ahead | `features/giving.js`, `core/giving.js` (a copy of `js/math/giving.js` of the main app with the 2026 federal rows, made by `tools/game_giving_build.mjs`; do not edit it) |
| Hard moments (untangling, a roommate leaving, a death, a partner who died, medical bills, saying no, a fire, a flood or an eviction, a private money plan; Leave this page; nothing kept unless the player turns it on; run Not built, groups 1 to 5, Part 7) | `features/hard.js`, `core/hardcore.js` (a copy of `js/math/hard.js` and `data/sources/hard-2026.json`, made by `tools/game_hard_build.mjs`; do not edit it) |
| Setup as a spiral: five rounds in the order D, A, I, T, E, one number for each round with its chain and route strip, the level change, and "Your first plan" written as a route (UX pass, phase 3) | `features/spiral.js`, `screens/smart.js` (the order of the pages, the taxes round) |
| My Money as a dashboard (the four tiles, the big three, where it goes, the closed sections, the money machine net first), "Is my money going where I want?" (values ranked, then linked one place at a time), goals kept and ranked with the top 3 "Working on now" (UX pass, phase 5) | `features/tally.js`, `screens/dash.js` (dkSlices, dkSec), `features/values.js`, `features/goalrank.js`, `tools/e2e/ux_pass_walk.cjs` (the walk of three fresh profiles) |
| The questions inside the rounds: count first, then one at a time (cards, other debts, accounts with a breadcrumb, each source of money, spending group by group), "I know it" in the same spot, how many roommates and kids (UX pass, phase 4) | `features/amounts.js`, `screens/smart.js` (the order of the pages), `core/engine.js` (`hhSize`, `typSpend`) |
| Quest mode (run Not built, groups 1 to 5, Part 10a): the character sheet with health, armor and six stats, capacity, how this plan fails, hidden costs, where you rank, opponents, the judge, ask the game, path packs, graduating and your story | `features/quest.js`, `core/quest.js` (a copy of `js/math/quest.js` with the SCF rows, made by `tools/game_quest_build.mjs`; do not edit it) |
| You and people like you (run Finish everything partly built, Part 9): net worth, savings rate and pay next to published numbers for people your age, the next milestone, people like you lines, each with its source; private | `features/peers.js`, `core/peers.js` (a copy of `js/math/peers.js` with the rows of `data/priors-2026.json`, made by `tools/game_peers_build.mjs`; do not edit it; `core/quest.js` reads its `peNetWorth`) |
| Investing (run Finish everything partly built, Part 13): the household mix of every account (the stock share next to a target or the age guide, the three-fund check, employer stock and one company), every fund and fee (funds one by one, sales charges, account and advisor fees), invest or pay debt as one grid, Roth or traditional by account | `features/mix.js`, `features/invest.js`, `core/invest.js` (a copy of `js/math/invest.js`, made by `tools/game_invest_build.mjs`; do not edit it; it uses `crRothTrad` of `core/career.js`) |
| Results first (run Results-first Home, items 1 and 2): the payoff reveal "Here's where you stand" at the end of setup (the lead number, five result cards, Start my first win), Home as four cards in a priority grid (Your next win, By the end of this month, You are here, the metric tiles), the Home button on every screen | `features/results.js`, `features/spiral.js` (`spPlanSheet`), `screens/ux.js` (`homeQuadTop`), `core/frameworks.js` (`fwLead`, `fwDtiMonths`, `fwMonthEnd`) |
| Receipts and the life map (run Results-first Home, items 3 and 4): one receipt after each finished move and logged transaction (what moved, the next unlock, the next action with its tap count; "Recalculating route" for a later date), and the life map of the ten eras from age 15 on the big picture (launch in at your age, starting bonuses, the head start, a sheet for each era) | `features/receipt.js`, `features/lifemap.js`, `screens/ui.js` (`celebrateBase`, `mapTab`, the click handler) |
| The 60-second demo Find your era (run CC-1, item 7): one small page outside the game, taps only, that shows an era, one next move and Start my full game; its answers come into the game; a printable page with a QR code | `era/index.html`, `era/era.js`, `era/print.html`, `era/gamecopy.js` (a copy of the range chips and the money words of the game, made by `tools/game_era_build.mjs`; do not edit it), `features/erain.js` (the questions, the math, and `erIn`, a part of `cbStart` in `couldbe.js`), `tools/qr_era.py`, `era/README.md` |
| Game feel (run Finish everything partly built, Part 20): Start at the finish line (the web page end.html's walk, on the same engine), What's in the way (the bottleneck finder: eight kinds, Is this really it?, the judge keeps each answer), past you and a typical path in the rival race, made-up composite stories, the strip of what an answer moved, the before and after bars of a receipt | `features/feel.js`, `core/feel.js` (a copy of `js/math/feel.js`, made by `tools/game_feel_build.mjs`; do not edit it), `features/receipt.js` (`rcpBar`, `rcpBarHtml`) |
| The FIRE statuses (run FIRE statuses and the life timeline, Part 1): Coast, Lean and FI as markers on the life map, the journey and the card You are here; the one-time card of a status that was just reached with Options this opens ("You can stop sprinting" is the Coast case); the quiet line under a status | `features/coast.js` (`stGame`, `homeCoastCard`, `rsRouteStatus`, `stSheet`), `core/statuses.js` (a copy of `js/math/statuses.js` with the draft words of `data/library/status-options.json`, made by `tools/game_statuses_build.mjs`; do not edit it), `features/lifemap.js`, `features/trip.js` |
| Your life timeline (run FIRE statuses and the life timeline, Part 2): one line of the person's life by age and year, with the dates the other screens already work out; own milestones by taps; a moved milestone is a what-if until Keep it | `features/lifeline.js` (`llMarks`, `llCalc`, `llOwnEffect`, `llSheet`; no formula of its own), `features/coast.js` (`stGame` takes the what-if of the plan run), `features/lifemap.js` (the link) |
| A calmer first week (Batch B, phase 5): four places in the bar for 7 days or until the reveal, whichever is later; everything else in the menu in groups inside groups; the Tool library (the standalone pages of the web app); the line "New for you" | `features/firstweek.js`, `data/toollib.js` (made by `tools/game_toollib_build.mjs`; do not edit it), `screens/planner.js` (`menuGroupHtml`), `tools/e2e/firstweek_walk.cjs` |
| The new order of the opening (run SLAM-ONBOARD-1): What you want as the first screen (the picks are goals), the chip "No idea, use typical" with sourced values for the age, the slim strip of the two numbers, the first move on the last screen | `features/wants.js`, `features/couldbe.js` (`cbTypical`, `cbSlim`, `cbTop`), `features/cbreveal.js` (`cbFirstMove`), `core/paylayers.js` (`LY_TYP_REF`, made by `tools/game_paylayers_build.mjs`), `tests/what-you-want.js` |
| One result, then Home (run 16, audit fixes batch 1, A and B): the last screen of the opening and of the demo is one result (the era, why, the first move, Start my first move, a small Back); the button lands on Home with the first move as the top card; Home is one row of the four top numbers, then ONE next-step card, the rest below; a number that changed moves for a moment; answers of the opening are not asked again | `features/couldbe.js` (`cbEndView`, `cbNumsMove`, `openSetupCb`), `features/cbreveal.js` (`cbResult`, `cbFirstPick`, `homeFirstCard`), `features/erain.js` (`erIn`, `erSigned`), `features/look.js` (`homeStatRow`, `homeNumsMove`), `features/results.js` (`homeResults`, `homeResultsMore`), `screens/ux.js` (`homeQuadTop`), `features/amounts.js` (`amCarryInv`, `amGroupGuess`), `account/door.js` (`doorFromDemo`), `era/gamelook.css` (made by `tools/game_era_build.mjs`), `tests/onboarding-handoff-and-home.js` |
| The usability pass on the opening (run 14, items 1 to 7): one pulse on each screen (the class `cbnext`), folds, the row Back and Forward, a screen that keeps its place, the most likely answer first, the "i" with two lines; items 8 to 13: no count that reads "0 of", the reveal as four blocks side by side, a tap outside an open "i" closes it, the countdown, one line of why for each question, the way to undo on each receipt, one line before a button that leaves the flow | `features/cbguide.js` (`cbOne`, `cbFold`, `cbNav`, `cbI`, `CB_GUIDE`, `cbLeft`, `cbLeaves`, `cbOutTap`), `features/couldbe.js` (`cbChips`, `cbLikely`, `cbOptWords`, `cbWhyAsk`, `CB_UNDO`), `features/cbstack.js` (`cbStackLine`), `features/cbreveal.js` (`cbRevealView`), `tests/flow-no-zeros-outside-tap.js`, `tools/e2e/flow_walk.cjs` (the layout walk) |
| Easier (run CC-1, part C, items 12 to 17): the results card (the era, the FI number, the top 3 moves) on the one painter of an image; the progressive menu (a short menu to start, one rule for each row, Show everything); Assumptions inside Show the math; four doors "Start here" on the landing; done-for-you setup (a coach reads a CSV file, the client confirms each line); the guided tour of nine stops with the one pulse | `features/cbreveal.js` (`cbPlanCard`, `cbCardPeek`), `features/cbyesbut.js` (`cbYbPaint`), `features/firstweek.js` (`fwRowRule`, `fwMenuState`, `fwUsed`), `features/assume.js`, `account/door.js` (`DOOR_SITS`), `features/cofill.js`, `features/import.js` (`imPut`), `features/tour.js` |
| Better and Cheaper (run CC-1, parts D and E, items 18 to 23): the Confidence and Joy check (two tap scales, one line on Home at the start and each month, the before and after, the averages of the admin page) and the three lines it adds to Your year; the Graduate page (placeholder names); Pays for itself, for a coach only (the coach types the fee on the sheet; it is kept in that browser only, and no price is in the code); the bank and card bonus moves early in the stack | `core/cjcore.js`, `features/cjcheck.js`, `features/graduate.js`, `features/paysitself.js`, `core/coachfee.js` (generated from `js/math/coachfee.js`), `CBM_BONUS` and `cbMovesFirst` in `features/cbmoves.js` |
| The biggest lever as a link with the result on it (`?lever=spend`): no account to open it, no name, an amount only when ticked | `account/leverlink.js` (parts of `doorHtml` and `lvSheet`), `features/lever.js`, `../biggest-lever.html`, `tests/lever-link.js` |
| A guild between phones: each member signed in, a code that works one time, four switches, the monthly date; what comes from another person is made safe before it is shown | `account/guildnet.js` (the rules and the calls, no screen), `features/guildfar.js` (the screen, a part of the sheet of `features/guild.js`), `supabase/migrations/20261126120000_guilds.sql` (live; doors in `test/doors-guilds.test.js`), `tests/guilds-between-phones.js` |
| One plan, two phones (run SLAM-GAME-ALL-1, order item 1): each person signs in to their own account; one person of a game is a shared plan, kept one part at a time in the database; for one part the later write stays, the other phone says who changed it, and the earlier value is one tap away; no connection: the changes wait; an invite link `?join=code` that works one time | `account/duo.js` (the rules and the sync, no screen; `duoQueue` is a part of `saveQuiet`), `features/twophones.js` (the screen, the Home row, the row in the list of people), `supabase/migrations/20261227100000_together_plans.sql` (live since Dec 27 2026; doors in `test/doors-together.test.js`), `tests/one-plan-two-phones.js`, `tools/game_duo_walk.cjs` (two browser windows as two phones, with a stand-in database) |
| The levels of the web app, next to the era (run SLAM-GAME-ALL-1, order item 2): the same names, order and unlocks as the web app (10 levels today); where each level stands comes from the game's own facts; a level with no fact in the game asks one tap; one line on the card You are here | `features/levels.js` (`wlFacts`, `wlOf`, `rsRouteLevel`), `data/levels.js` (a copy of the list of `js/sharpen.js`, made by `tools/game_levels_build.mjs`; do not edit it), `features/results.js` (`rsRouteCard`), `tests/the-levels.js` |
| Read my papers (run SLAM-GAME-ALL-1, order item 2): a pay stub, a W-2 or a Form 1040 from a PDF file (read on the device) or typed; each paper in plain numbers; where a paper and the plan do not match, with both numbers; two taps that change the plan (take-home pay, the share that comes off the pay), each with what it changes; numbers kept only after Keep. A photo is not read | `features/papers.js`, `core/papers.js` (the web app's reader and math inside one block named `PAPERS`, made by `tools/game_papers_build.mjs` from `js/import/tax1040.js`, `js/import/papers.js`, `js/math/taxreturn.js`, `js/import/pdf-text.js`; do not edit it), `../vendor/pdfjs` (the PDF library of the web app, loaded only when a file is picked), `tests/read-my-papers.js` |
| Start from one worry (run SLAM-GAME-ALL-1, order item 2): the 26 worries of the web app in three groups, one tap leads to the one screen of the game that answers it (`WR_GO`), the first steps to tick off | `features/worry.js`, `data/worries.js` (a copy of the words of `js/worries.js`, made by `tools/game_worries_build.mjs`; do not edit it), `tests/start-from-one-worry.js` |
| Best case, likely, worst case (run SLAM-GAME-ALL-1, order item 3): the plan and each What if on three lines, the same month-by-month plan with the game's growth, with growth some points lower and with growth the same points higher (the player picks 1 to 4 points); each line names its one assumption; a spread, not a forecast | `features/range.js` (`rgPlan`, `rgMove`; `movesSheetRange` is a part of `movesSheet`, `summaryRange` a part of `summarySheet`), `core/engine-life.js` (`goalSim` takes `opt.r`), `core/engine-derive.js` (`grow` takes `r`), `tests/best-likely-worst.js` |
| The trade-off board (run SLAM-GAME-ALL-1, order item 3): one move of What if across thirteen measures: three of money from the same run as What if, ten of time, stress and people by taps, kept for each move; no score, no total, no color on an answer | `features/tradeoff.js` (`trdBoard`, `trdMoney`; `movesSheetTrade` is a part of `movesSheet`), `tests/the-trade-off-board.js` |
| Advice that fits you now, and advice to unlearn (run SLAM-GAME-ALL-1, order item 3): the 14 well-known rules of the web app's list, each with the steps where it fits and the step where it is to unlearn, next to the player's step and era; the rules the player follows are taps; where a rule falls is what `fwTranslate` returns, no rule is written in the game | `features/unlearn.js` (`ulOf`, `ulSteps`), `core/frameworks.js` (`fwTranslate`, `FW_UNLEARN`), `tests/advice-that-fits-you-now.js` |
| Risk guesses (run SLAM-GAME-ALL-1, order item 3): a guess in the player's own words, how sure (5 to 9 times of 10) and a day to check; on the day Home has one row and the sheet asks what happened; the record counts, for each level, the guesses that happened of the guesses checked; luck or skill on one guess is the player's tap; no score | `features/guesses.js` (`guRecord`, `guDue`; `homeGuessNote` is a part of `homeQuadTop`), `tests/risk-guesses.js` |
| Catch cards (run SLAM-GAME-ALL-1, order item 3): twelve well-known ways to reach for more return, each with what it offers, the risk it carries, one question first and the one tool of the game that shows it on the player's numbers; the high-interest debt and the months of cash on top; taps "I do this" and "Thinking about it"; no figure on a card, no verdict | `features/catch.js` (`CC_CARDS`, `ccOf`), `tests/catch-cards.js` |
| Tax chains (run SLAM-GAME-ALL-1, order item 3): five short paths of federal tax rules for 2027 where one move opens the next; each link has the rule to know, how to follow it, the paper to keep, what it opens and the source of each figure with the day it was checked; the player's income from Your tax view next to each line; no figure is typed in the game | `features/chains.js` (`TXC_CHAINS`, `txcOf`, `txcLine`, `txcSource`), `data/rules2027.js` (`TAX27`: the 2027 rows of `data/reference-2026.json` with their sources, made by `tools/game_rules27_build.mjs`; do not edit it), `tests/tax-path-chains.js` |
| A dashboard you can rearrange, with modes for who you are (run SLAM-GAME-ALL-1, order item 4): the cards of Home under Your next win are a list; a card moves up or down, hides or shows by taps; five modes set the list in one tap; the order is kept with the person (`c.x.dash`); a later file adds its card with `ARR_MORE.push` | `features/arrange.js` (`arrOf`; `homeArrange` and `homeArrangeBtn` are parts of `homeResultsMore` in `results.js`; `dashSheetCards` is a part of `dashSheet` in `screens/ui-statements.js`), `tests/a-dashboard-you-can-rearrange.js` |
| Money weather (run SLAM-GAME-ALL-1, order item 4): six lines about the last two weeks, three answers each, by taps; after four answers one of four words, Clear skies to Rough weather today; what the clouds are made of in the player's own answers; three numbers of the game next to the feeling ("not known yet" for a blank); one entry a day, kept; a card for Home; it describes and gives no grade | `features/weather.js` (`wxOf`, `wxHomeCard`), `core/weathercore.js` (the web app's statements, levels and `weatherScore`, made by `tools/game_weather_build.mjs` from `js/registry/identity.js` and `js/math/identity.js`; do not edit it), `tests/money-weather.js` |
| One number, three shapes (run SLAM-GAME-ALL-1, order item 4): a number with a mark to reach (the emergency fund, the retirement number, each goal) as a thermometer, a bucket or a bar; the shape fills to the share that is there, in one color; a number that is not known draws the empty shape and says "not known yet"; a card for Home | `features/shapes.js` (`shpNumbers`, `shpOf`, `shpSvg`, `shpHomeCard`; the action is `numshape`, because `shapes` is the tab of What if), `tests/one-number-three-shapes.js` |
| Needs first, the life pyramid lens (run SLAM-GAME-ALL-1, order item 4): a month of spending on five levels, Basics at the base; the player moves a kind of spending to another level; the lowest level with nothing on it is named; a kind with no start is "not on a level yet"; a card for Home; no right shape | `features/pyramid.js` (`pyrCats`, `pyrOf`, `pyrHomeCard`), `core/lenscore.js` (the web app's levels, starts and `lnPyramid`, made by `tools/game_lenses_build.mjs` from `js/math/lenses.js`; do not edit it), `tests/needs-first.js` |
| Small wins: one sitting (run SLAM-GAME-ALL-1, order item 4): a batch of up to five fixes of Quick wins, picked by what the game can see about the player, each with the reason in the player's own answers and the tool that helps; the ticks and the amounts are those of Quick wins (`c.x.fw.wins`), the batch of a day is kept (`c.x.sw`); no tap is "not known yet"; a card for Home | `features/wins.js` (`swSeen`, `swPick`, `swOf`, `swHomeCard`), `tests/small-wins.js`; the list, the amounts and the sum stay in `core/frameworks.js` (`FW_WINS`, `fwWins`) |
| A coach's session agenda and checklist (run SLAM-GAME-ALL-1, order item 5): for each person in the game an agenda of five parts filled from that person's game (check in, look back, make one number real, one focus, one next step), a checklist of six lines to tick, the one agreed step, the date of the next session by taps; each closed session is kept (`c.x.ag`); how money felt shows only with Show diary to coach; a block in the coach view | `features/agenda.js` (`agOf`, `agSheet`, `coachSheetAgenda`, a part of `coachSheet()` in `screens/ui-sheets.js`), `tests/session-agenda.js` |
| The card board (run SLAM-GAME-ALL-1, order item 5): the steps of Next Steps as cards in columns (In play, To do, Waiting on someone, Done), with a limit of 1 to 4 cards in play that the player sets. At the limit a card moves in only after one is finished or put back. The cards are `c.x.plan`, not a copy | `features/wipboard.js` | `planTabWip` in `planTab()` (screens/planner.js) |
| The strategy library (run SLAM-GAME-ALL-1, order item 7): the bigger tax and account strategies, one card each (who it fits, who it does not, the 2027 rule, the steps, what to watch, the source of each figure with its day), grouped by what the first test reads from the player's numbers; the strategies that wait, by name (`PR_WAIT`). No figure is typed in the file: each one is a row of `data/rules2027.js` | `features/prolib.js`, `data/rules2027.js` (made by `tools/game_rules27_build.mjs`) | none: Menu, Strategy library |
| Own next to owe (group 4): what the player owns and owes as two stacks on one scale, the home and its loan included and said so, every number in words too | `features/ownowe.js` | `ledgSheetOwnOwe` in `ledgSheet()` (features/ledger.js) |
| Safety, access and taxes (group 3): each place money sits, 1 to 5 on three things with the reason for each. The numbers are about the kind of account, never the player; there is no total; what is not answered has no number | `features/placescore.js` | none: Menu, Safety, access and taxes |
| Check the math twice (group 3): the big numbers of the open plan worked out a second way, side by side. The second way never calls the function it checks; what it cannot check is named; two answers that are apart are shown and logged | `features/mathcheck.js` | none: Menu, Check the math twice |
| List of built features, shown in the game | `features/built.js` |
| Generated map of all files | `CODE-MAP.md` |
| Known weak code | `KNOWN-WEAK.md` |

## 5. How one screen is drawn

1. The player taps a button that has `data-a="roof"`.
2. The click handler calls `ACT.roof(button)`.
3. `ACT.roof` sets `W` (the state of the open sheet) and calls `sheet(rfSheet)`.
4. `rfSheet()` returns the HTML for the sheet.
5. A tap inside the sheet calls a second action. That action changes `W` or the profile, calls `save()`, and draws the sheet again.

## 6. How a feature adds to a screen of a different file

Example: Fork Theory adds one row to Home.

`features/fork.js` has the part. The comment above it names the function that calls it:

```js
/* Part of home() in ui-home.js. Adds the row for the fork check. */
function homeForkRow(h) {
  ...
  return h; // the HTML of Home, with the new row
}
```

The file of the screen (for Home: `screens/ui-home.js`) has the screen function. It calls each part by name, in the load order of the files:

```js
function home() {
  let h = homeTop();
  ...
  if (typeof homeForkRow === "function") h = homeForkRow(h); /* fork.js: the row for the fork check */
  ...
  return h;
}
```

The rules of this pattern:

- The screen function is the only place that decides the order of the parts.
- The call has the test `typeof part === "function"`, because the page draws the first time before all files are loaded. Do not remove the test (`KNOWN-WEAK.md`, A10).
- Do not write `const old = home; home = function () { ... old() ... };`. Before 2026-11-22 the game had 61 functions with such layers, in 113 places. `CODE-MAP.md`, section 2, counts them. The count must stay 0.
- The actions (`ACT`) still have layers in 36 places (`KNOWN-WEAK.md`, A9). Do not add more.

## 7. Add-ons (locked content)

An add-on contains content for specific players. Only the administrator can turn one on, for each player. The source code is not in this repository, and since 2026-12-19 no sealed file is on the website: the content is in the database in encrypted form (`content_packs`, `payload.d`), in the same row as its key. The keys are in the database, and the database rules release a key only to a player with permission. `docs/game-addons.sql` contains the database tables and rules.

The code of an add-on runs in the same global scope as the game, and it can call each function of the game. Thus:

- Do not change the name or the arguments of a function until you know that no add-on uses it.
- This repository cannot run the add-ons. After a change of the structure, run the private add-on tests (`tests/README.md`, "Private tests").
- Put no add-on words in this repository.

## 8. Errors

A `catch` block must not drop its error. It calls `report(e, "file.js: function")` (`core/report.js`). `report()` shows nothing to the player. It keeps the last 100 records.

A part that is not ready must not show as a broken screen. Each tap goes through `soonTap(name, button)` (`core/soon.js`), each sheet through `soonDraw`, and each full draw through `soonRun`. A tap with no action, an action that throws, and a screen that throws while it draws all show one card, "Coming soon". The error is recorded with `report()` first, and it is thrown again after the card is on the screen, so the console still shows it. In the tests the card is off (`SOON_AFTER = "now"` in `tests/harness.cjs`): the error is thrown at once, so a test fails on a real defect. `docs/RELEASE.md` tells how the public site is promoted.

- To read the records, type `ERRLOG` in the browser console.
- To print each record when it occurs, type `SLAM_DEBUG = true` in the browser console.

## 9. Rules for the code

For the player:

- No red in the interface. Amber means "needs attention".
- A number that comes from a guess gets no verdict. Each number has one of three states: Guess, Close, Exact.
- The player taps. The player does not type sentences.
- Each technical term on a screen has an "i" button with an explanation.
- No em dashes in text.
- The words never blame the player. When real numbers move the plan, the game says "Recalculating" and shows the new date and the next turn. It does not say mistake, failed, behind or off track. The one exception is the optional Mistake audit (`features/audit.js`). `test/tone.test.js` of the main app examines the game too.

For the code:

- The math is in the math functions of a feature, or in `derive()`. A screen function only shows what they return (`KNOWN-WEAK.md`, A7).
- Each new number and each new formula also goes into the spreadsheet of the plan: a `...Book(c)` function in the feature file, listed in `BOOK_PARTS` in `features/book.js`. `tests/plan-spreadsheet.js` works out each formula and compares it with the game.
- No file replaces a function of a different file (section 6).
- Two functions must not have the same name. `CODE-MAP.md`, section 2, shows each name with two declarations.
- A new file goes in the folder for its role (section 4), gets a script tag in `index.html`, and starts with the header.
- A function with no caller needs a comment with the reason, or it goes to `unused/` (`CODE-MAP.md`, section 3).
- Write new comments and documents in Simplified Technical English: short sentences, active voice, one meaning for each word.
- Never commit real client data.

## 10. After each change of a script

```
npx prettier --write "game/**/*.{js,cjs}"
node tools/game_stamp.cjs
python3 tools/game_codemap.py
npm run test:game
```

1. Prettier formats the scripts and the tests. The settings are in `.prettierrc.json`.
2. `game_stamp.cjs` writes the version stamps. Each script address in `index.html` and `admin.html` ends with a stamp, for example `core/engine.js?v=1a2b3c4d`. The stamp comes from the content of the file. When a script changes, its address changes, and the browser gets the new file. `npm run test:game` fails when a stamp is old.
3. `game_codemap.py` writes `CODE-MAP.md` again. Make sure that these counts did not go up: replaced functions (0), functions with two declarations (0), hidden errors (0), functions with no caller and no reason (0).
4. `npm run test:game` runs the tests.

For a change of the structure that must not change what the player sees, also compare the old and the new code in a browser: `tools/game_walk/README.md`.

## 11. The retirement engine

Retirement engine by Zack, MIT license. The random markets of the retirement odds, the solver ("When can I stop at 90 out of 100?"), the spending smile, the Social Security claiming ages, the withdrawal methods, the glide path and the 2026 tax tables come from Zack Williams' RetirementPlanner (https://github.com/boatbomber/RetirementPlanner). Only its `src/engine/` folder is in the bundle. Its license and copyright line are at the top of `vendor/retire-engine.js` and in `vendor/RETIRE-ENGINE-LICENSE.txt`.

- `features/retire.js` is the one adapter. It turns a profile into his Scenario type and his results into SLAM numbers in today's dollars. No other file calls `RetireEngine`. `tests/retirement-engine.js` checks this.
- On the website the engine runs in a Web Worker (`vendor/retire-worker.js`), so the screen does not stop. With no Worker (Node.js, or a page opened from a file) it runs on the page.
- To get a new version of his engine: `node tools/retire_engine_build.mjs` (or give it the path of a clone). Then run the steps of section 10.
