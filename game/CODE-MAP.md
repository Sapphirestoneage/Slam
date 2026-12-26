# SLAM the Game: code map

This file is generated. Do not edit it. Run `python3 tools/game_codemap.py`.

Date: 2026-12-26. Files: 285. Lines: 135,217. Top-level functions: 3421. Replaced functions: 0, in 0 places. Functions with two declarations: 0. Hidden errors: 0.

## 1. Files in load order

The browser loads the files in this order. A file can use all names from the files above it.

Bundles from outside the game, loaded first and not examined here: `vendor/supabase.js`, `vendor/retire-engine.js`. `KNOWN-WEAK.md` tells how to rebuild them.

| # | File | Lines | Functions | Lines > 300 chars | Hidden errors | Purpose |
|---|------|------:|----------:|------------------:|--------------:|---------|
| 1 | `core/retire.js` | 45 | 2 | 0 | 0 | The address /game/ is retired as a front door (SLAM-LADDER-1, Run 0, 2026-12-19) |
| 2 | `core/report.js` | 25 | 1 | 0 | 0 | One function, report(e, where), records each error that a catch block stops |
| 3 | `core/testbuild.js` | 40 | 2 | 0 | 0 | The strip "TEST BUILD" at the top of each page of the test build |
| 4 | `core/soon.js` | 130 | 10 | 1 | 0 | A part of the game that is not ready must never show as a broken or blank screen |
| 5 | `features/firelink.js` | 35 | 1 | 0 | 0 | The button "Start from a blank FIRE sheet": one small function for each place that shows it (the Export entry of the game, the Export entry of the web... |
| 6 | `account/trust.js` | 386 | 15 | 2 | 0 | Trust. Three things: (1) the one line "Coaching and education, not investment advice." and the link to the privacy page; (2) calm words for each answe... |
| 7 | `account/liveflag.js` | 122 | 11 | 0 | 0 | The ONE switch of Live Session Mode (a coaching call that fills the client's profile while the two talk) |
| 8 | `data/qr.js` | 15 | 0 | 1 | 0 | Data only. One QR code as an SVG picture (window.QR_SVG), and the address that the code contains (window.QR_URL) |
| 9 | `account/duo.js` | 620 | 37 | 0 | 0 | One plan on two phones. Each person signs in to their own account |
| 10 | `account/door.js` | 327 | 24 | 1 | 0 | The front door. A person who arrives from the QR code or a link, with no account on this device, sees one landing screen: one promise (your FI number,... |
| 11 | `account/lock.js` | 254 | 16 | 2 | 0 | App lock and passkeys (run Not built, groups 1 to 5, Part 10b) |
| 12 | `account/supa.js` | 835 | 30 | 7 | 0 | Accounts on the website. Each player signs in with an email address and a password, and gets a private saved game in the Supabase database |
| 13 | `data/skills.js` | 5,163 | 0 | 0 | 0 | Data only. The skills of the skill tree: name, group, effort, reward, and the text of each skill |
| 14 | `data/skillthemes.js` | 2,718 | 0 | 0 | 0 | Data only. Other names and words for the skills, one set for each theme |
| 15 | `data/market.js` | 179 | 0 | 0 | 0 | Data only. US market history by calendar year, for the retirement odds (features/odds.js) |
| 16 | `core/withdraw.js` | 357 | 16 | 7 | 0 | The ways to take money out: the list of families and variants, the rule of each one for a year of spending, how the money is held, when the money come... |
| 17 | `data/limits2026.js` | 19 | 0 | 0 | 0 | Data only. The 2026 limits of the tax-favored accounts, for the two paths (features/paths.js) |
| 18 | `core/engine.js` | 123 | 0 | 0 | 0 | The start of the engine: the rules of the game as numbers (R, RM) and the eras (ERAS) |
| 19 | `core/engine-map.js` | 251 | 0 | 0 | 0 | The data of the map: the nodes (each skill and where it sits), the tiers and the bands, the muscles, the nodes of each era, and the regions |
| 20 | `core/engine-trees.js` | 225 | 0 | 0 | 0 | The data of the map, the second part: the trees (one for each skill group), the chapters, the launch list, the elements, the drives and the identities |
| 21 | `core/engine-kinds.js` | 175 | 1 | 0 | 0 | The kinds as data: the kinds of debt, income, cash and accounts, the typical numbers, the questions that make a number exact, the spending groups, the... |
| 22 | `core/engine-profile.js` | 232 | 18 | 0 | 0 | The profile of one player: the era, what is free to spend, the migration of an old save, the debts in step with the balances, how sharp the numbers ar... |
| 23 | `core/engine-routines.js` | 227 | 11 | 0 | 0 | What repeats and what flows: the time frames and the schedules of the routines, the rivals and the role model, the seasons of the year, a row of cash ... |
| 24 | `core/engine-words.js` | 213 | 2 | 0 | 0 | Words as data: how to do each node (NODE_HOW), the nodes that are the same step, and the glossary with the function that finds its terms in a text |
| 25 | `core/engine-derive.js` | 345 | 22 | 0 | 0 | Dates and growth (todayISO, addDays, periods, grow, yearsTo), a new profile (newChar), and derive(): the function that works out each number of a prof... |
| 26 | `core/engine-conditions.js` | 176 | 1 | 0 | 0 | conditions(): the test of each node of the path for one profile (done, or what is missing) |
| 27 | `core/engine-moves.js` | 305 | 17 | 0 | 0 | The next step: the skills, the candidates for the next move and the best one, the level of an area, the gates of the trees, the score of a region, the... |
| 28 | `core/engine-samples.js` | 165 | 1 | 0 | 0 | The sample characters. All persons are invented |
| 29 | `core/engine-time.js` | 338 | 12 | 0 | 0 | Version 13: time is the currency |
| 30 | `core/engine-timecost.js` | 180 | 14 | 0 | 0 | Version 13, the second part: what an hour and a debt cost |
| 31 | `core/engine-life.js` | 258 | 11 | 0 | 0 | Version 14, the whole life: Social Security, income that does not need work, the FI need, the simulation of the goals (goalSim), survival, the outlook... |
| 32 | `core/engine-whatif.js` | 288 | 9 | 0 | 0 | Version 14, what if: the moves (a change of income or spending and its result), the mentors, drawdown, taxes, and the bridge to the first account with... |
| 33 | `core/engine-lifeqs.js` | 362 | 7 | 0 | 0 | Version 14: the life questions (LIFE) and their answers, the tax share of a profile, and the net worth with a home |
| 34 | `core/engine-shapes.js` | 303 | 2 | 0 | 0 | Version 14: the conditions that come from the life questions, and the shapes (the forms of a household that change the path) |
| 35 | `core/engine2.js` | 420 | 18 | 0 | 0 | The game mechanics that are also the data entry: the layers, the bonfires, the fog (how much of the picture is clear) |
| 36 | `core/homebuy.js` | 210 | 9 | 1 | 0 | Home buying and renting: the bank's payment (principal and interest), the true cost of owning line by line, the true cost of renting, the year owning ... |
| 37 | `core/career.js` | 278 | 19 | 1 | 0 | Career and education: what a course or degree costs and pays back (the payback years, the lifetime value, the move for the FI date), the presets, two ... |
| 38 | `core/invest.js` | 210 | 7 | 4 | 0 | Investing (run Finish everything partly built, Part 13): the household mix across every account (the stock share next to a target, the three-fund chec... |
| 39 | `core/family.js` | 162 | 6 | 1 | 0 | Family money: the sandwich years (money to parents and kids at once), living at home (rent saved next to the time to a moving-out goal), and kids and ... |
| 40 | `core/peers.js` | 160 | 8 | 1 | 0 | Comparing with peers (run Finish everything partly built, Part 9): net worth next to the middle household of your age, your savings rate next to the c... |
| 41 | `core/giving.js` | 168 | 10 | 1 | 0 | Giving (run Finish everything partly built, Part 16): the giving rate on the base the player picks, the target a share comes to (maaser is commonly 10... |
| 42 | `core/quest.js` | 363 | 20 | 1 | 0 | The math of the quest screens (run Not built, groups 1 to 5, Part 10a): the quest mode character sheet, capacity, how this plan fails, hidden costs, w... |
| 43 | `core/trip.js` | 322 | 17 | 2 | 0 | Travel: a trip line by line (flights, lodging, food a day, the card's fee on other currencies, visa fees, travel insurance), points (cash or redeem), ... |
| 44 | `core/quick.js` | 187 | 15 | 1 | 0 | The quick calculators: a HYSA switch, lump sum or a little each month, a warranty, cost per use, Return on Hassle, worth it, personal inflation, start... |
| 45 | `core/play.js` | 235 | 6 | 0 | 0 | The math of the play parts (run Not built, groups 1 to 5, Part 10b): the daily life-sim challenge, the credit score game (myFICO's five factor shares)... |
| 46 | `core/gigcore.js` | 282 | 15 | 2 | 0 | Gig and self-employed math with no tax engine: the price floor from a profit before tax and the billable hours, the set-aside so far, retirement room ... |
| 47 | `core/hardcore.js` | 134 | 6 | 1 | 0 | The math and the words of Hard moments (run Not built, groups 1 to 5, Part 7): the split of the rent, a roommate leaving, untangling after a breakup, ... |
| 48 | `core/safetynet.js` | 183 | 8 | 1 | 0 | Safety nets: medical leave, a move, a breakup and a new baby as money flows over months, the run of the cash month by month, the tripwires, Plan B, th... |
| 49 | `core/estate.js` | 182 | 4 | 1 | 0 | The math and the rules of Estate and marriage (run Finish everything partly built, Part 11): who gets what you leave, the step-up in basis, the 10 yea... |
| 50 | `core/feel.js` | 197 | 4 | 0 | 0 | Game feel (run Finish everything partly built, Part 20): start at the finish line (work back from what you need to what today has to look like), the r... |
| 51 | `core/firesheet.js` | 191 | 6 | 1 | 0 | The FIRE sheet: one row for each year from today to the last year of the plan, in today's dollars, the way a FIRE spreadsheet works it out (no income ... |
| 52 | `core/recalc.js` | 480 | 18 | 0 | 0 | The math of Recalculating: the route (old date, new date), the triage when the bills are more than the income, the emergency fund refill, the safe-to-... |
| 53 | `core/statuses.js` | 134 | 7 | 1 | 0 | The FIRE statuses: Coast, Lean, Barista, FI, Chubby and Fat as markers on the one path |
| 54 | `core/paylayers.js` | 323 | 20 | 4 | 0 | What it is / What it could be: the standard FI number and its age, the same number after the things a player counted, and the year-by-year run of the ... |
| 55 | `core/jobs.js` | 354 | 18 | 0 | 0 | The math of the Job of Existing (run JOE-1): which of the six unpaid jobs a player holds, from answers already given; the hours a month of running the... |
| 56 | `core/hhold.js` | 320 | 8 | 0 | 0 | The math of Households (run Finish everything partly built, Part 12): the same question for everyone and its talk points, the answer code for two phon... |
| 57 | `core/enough.js` | 554 | 11 | 0 | 0 | The math of Lifestyle creep and enough (run Not built, groups 1 to 5, Part 3): spending growth next to income growth per category, year over year, the... |
| 58 | `core/askrank.js` | 83 | 5 | 1 | 0 | Asking fewer questions (run Finish everything partly built, Part 17): the cost of not knowing in dollars (your money a year from now at both ends of a... |
| 59 | `core/benefitsplan.js` | 214 | 14 | 1 | 0 | The math of Benefits and health (run Finish everything partly built, Part 10): the benefits optimizer (HSA, dependent care FSA, ESPP, commuter), the h... |
| 60 | `core/exercises.js` | 286 | 4 | 0 | 0 | The list of the Exercises screen (run Finish everything partly built, Part 7, Money psychology): ten money exercises and three prompts for life after ... |
| 61 | `core/ratios.js` | 725 | 27 | 0 | 0 | The math of Ratios on Key numbers (run Not built, groups 1 to 5, Part 9): one function for each ratio, the groups, the formula and the plain sentence ... |
| 62 | `data/roles.js` | 412 | 0 | 0 | 0 | Data only. The six unpaid jobs of the Job of Existing (run JOE-1): the name, the line of the "i", the regions and trees of each job, and the recurring... |
| 63 | `core/reportcore.js` | 592 | 28 | 2 | 0 | Report a bug or idea: one report with the screen name, the last 3 taps, the device, the width and the app version; the list on the device; the sending... |
| 64 | `core/firstnum.js` | 216 | 10 | 0 | 0 | Time to the first number (run CC-1, item 8, Nov 27 2026) |
| 65 | `core/cjcore.js` | 133 | 8 | 0 | 0 | The Confidence and Joy check (run CC-1, item 18, Nov 28 2026): the math of two tap scales, 1 to 10 |
| 66 | `core/coachfee.js` | 84 | 3 | 0 | 0 | The coaching fee math (run CC-1, items 21 and 22): what a first call found (fees, bonuses, interest saved) next to the one fee of the coach, and one p... |
| 67 | `data/offer.js` | 27 | 0 | 0 | 0 | The coaching offer of the owner, in one place (run CC-1, items 21 and 22, Nov 28 2026) |
| 68 | `core/quizcore.js` | 582 | 21 | 0 | 0 | The one quiz engine: the questions a set of answers leads to, the scoring (with scores from outside as an input), ties, the top two, the confidence le... |
| 69 | `core/sins.js` | 1,075 | 51 | 0 | 0 | The money sins read: the evidence of four sources (the quiz, the ledger, the one-tap check-ins, the reactions to the app) as weighted pieces that fade... |
| 70 | `core/frameworks.js` | 383 | 24 | 3 | 0 | The math of Eli's frameworks and the canon: the SWAN number, the Second Mouse checklist, the Trust Framework, the Advice translator, the Baby Steps, t... |
| 71 | `core/canonmath.js` | 160 | 10 | 1 | 0 | The canon rows finished in Part 21: the F-You money meter, the Money Guy's nine, the hand-off check of the hourly value of your time, the noodle budge... |
| 72 | `data/quizskins.js` | 9,205 | 0 | 0 | 0 | Data only. The quiz skins of the one quiz engine (letters, address, houses, avatars, sheet, pyramid, mountain, stars, sins, scripts, enneagram, fire, ... |
| 73 | `account/gate.js` | 83 | 8 | 0 | 0 | Add-ons, part 1 of 2. Some parts of the game are not in these files |
| 74 | `screens/ui.js` | 94 | 5 | 0 | 0 | The base of the interface: the saved game (G), load() and save(), the active profile C(), and the words for money (money, signed, esc, nice) |
| 75 | `screens/ui-themes.js` | 270 | 8 | 4 | 0 | The themes: a look (colors, type) and a voice (words) for each world, and the functions that read the active theme |
| 76 | `screens/ui-parts.js` | 311 | 20 | 2 | 0 | The small builders that every screen uses (rows, pills, bars, the math box), and the state changes: the functions that change the profile and save |
| 77 | `screens/ui-home.js` | 413 | 18 | 22 | 0 | Three tabs: Home (the next step, the panels), the Map (the steps of the path) and Play |
| 78 | `screens/ui-money.js` | 342 | 11 | 13 | 0 | Two tabs: Money (the ledger, one place for each number) and Me (and More) |
| 79 | `screens/ui-sheet.js` | 183 | 12 | 3 | 0 | The sheet: how a sheet opens, draws and closes, the heading of a sheet, the info sheet, and the sheets of a map node and of a skill |
| 80 | `screens/ui-setup.js` | 391 | 11 | 7 | 0 | The sheets that take the first numbers: getting started (setup), the questions that make a number exact (sharpen), and the credit list |
| 81 | `screens/ui-month.js` | 179 | 6 | 1 | 0 | The month round and the daily check: the sheet of the month, the feeling of the day, and the summary of the moves |
| 82 | `screens/ui-payday.js` | 264 | 9 | 6 | 0 | The payday round: where each dollar of a pay goes (cushion, extra on debt, invest, fun), the math of the plan, the picks, the targets and the sheet |
| 83 | `screens/ui-sheets.js` | 330 | 13 | 10 | 0 | More sheets: crossroads, find a character, the year wrapped, the coach, people, share, backup, the flag, and the editor of one row of the ledger |
| 84 | `screens/ui-render.js` | 162 | 8 | 0 | 0 | render(): the function that draws the page |
| 85 | `screens/ui-actions.js` | 303 | 0 | 0 | 0 | ACT: the table of actions. The click handler calls ACT[name] for the element that the player taps (data-a) |
| 86 | `screens/ui-actions-forms.js` | 377 | 0 | 0 | 0 | The second half of the table of actions (ACT): the actions of the sheets that take answers and save them |
| 87 | `screens/ui-wins.js` | 384 | 3 | 0 | 0 | The catch sheets (one quick follow-up after a step), the win sheet, and the wins of a profile |
| 88 | `screens/ui-livefixes.js` | 393 | 9 | 3 | 0 | Version 7: the fixes from the first live test |
| 89 | `screens/ui-frames.js` | 152 | 2 | 3 | 0 | The words of each step by theme, the flow of the month, and the path card |
| 90 | `screens/ui-routines.js` | 275 | 7 | 1 | 0 | Schedules: the start date of a routine, the sheet of the routines, the schedule card, doing a routine, opening a move, and the actions of these parts |
| 91 | `screens/ui-rates.js` | 130 | 4 | 2 | 0 | Version 9: exact rates, the statement of a month, and calmer buttons |
| 92 | `screens/ui-statements.js` | 390 | 10 | 8 | 0 | Version 10: statements, the role model and the rival, a Home that the player can rearrange, seasonal lists, and themed tracks |
| 93 | `screens/ui-moneytype.js` | 208 | 4 | 2 | 0 | Version 11: the money type test (nine types, 27 statements, original wording) |
| 94 | `screens/ui-time.js` | 185 | 9 | 3 | 0 | Version 13, the start: time is the currency |
| 95 | `screens/ui-someday.js` | 194 | 9 | 10 | 0 | Version 13: the Someday list. Goals with countdowns |
| 96 | `screens/ui-timeledger.js` | 149 | 12 | 15 | 0 | Version 13: the time ledger, and the sheet Is it safe to spend this? |
| 97 | `screens/ui-paygoals.js` | 103 | 5 | 1 | 0 | Version 13: payday with goals. The goals join the split of a paycheck, and the dates move while the player changes the split |
| 98 | `screens/ui-panels.js` | 369 | 7 | 5 | 0 | Version 13: the panel fixes on Home, Money and Me |
| 99 | `screens/ui-life.js` | 203 | 9 | 9 | 0 | Version 14: survival, the questions that make the dates exact, the moves and their shapes |
| 100 | `screens/ui-machine.js` | 242 | 6 | 9 | 0 | Version 14, the second part: the money machine (what pays you against what charges you), growth, drawdown, the tax buckets, the deadlines, and the act... |
| 101 | `screens/ui-start.js` | 36 | 0 | 0 | 0 | The start of the page. It listens for each tap, each key and each typed value, sends a tap to its action through soonTap(), and draws the page the fir... |
| 102 | `screens/dash.js` | 520 | 29 | 7 | 0 | The one kit of view pieces for the dashboard look (DESIGN.md, "Reference: Tally"): a card, stat tiles, a sparkline, grouped bars, an area chart, a don... |
| 103 | `features/games.js` | 678 | 25 | 13 | 0 | The screens of the games that are the data entry (layer 1) |
| 104 | `features/games2.js` | 1,456 | 40 | 18 | 0 | The games of layer 2 (sort), layer 3 (make exact) and layer 4 (come back) |
| 105 | `features/goalrank.js` | 232 | 9 | 5 | 0 | Goals you keep, then rank (UX pass, item 29) |
| 106 | `features/year.js` | 783 | 24 | 13 | 0 | The year: calendars, funds for true expenses, the months ahead, the Yearly Review, rest windows, and the chance test |
| 107 | `features/chart.js` | 1,307 | 13 | 6 | 0 | The Money Chart: ten statements, five elements, and the result for one person or two persons |
| 108 | `screens/profiles.js` | 173 | 7 | 6 | 0 | More than one person in one game: a household (the money is combined) or the persons that a coach helps (the money is apart) |
| 109 | `screens/smart.js` | 959 | 27 | 5 | 0 | The setup questions change with each answer |
| 110 | `screens/planner.js` | 1,465 | 62 | 19 | 0 | The navigation (a tab bar at the bottom, and a menu for all other screens), the plan (a calendar of money tasks, the tab "Next Steps"), the check-in b... |
| 111 | `account/cloud.js` | 572 | 23 | 0 | 0 | The game saves itself to the account of the player |
| 112 | `screens/ux.js` | 950 | 43 | 7 | 0 | The interface rules for a new player: five plain tabs, one clear title on each screen, Guess / Close / Exact, a Back button that works, and Undo in th... |
| 113 | `core/metrics.js` | 1,860 | 27 | 8 | 0 | Key numbers. Each ratio that this game can calculate, in plain words: the value, the rule of thumb and its source, what moves the value, and if the pl... |
| 114 | `features/debts.js` | 449 | 18 | 3 | 0 | The debt picture by taps (rate, monthly payment, card limit, how much the debt troubles the player), then three payoff plans side by side |
| 115 | `features/import.js` | 377 | 10 | 9 | 0 | Fill in the spending from a bank or card statement file |
| 116 | `features/compare.js` | 200 | 11 | 4 | 0 | Side by side. Screen 1: the plan as it is, next to one or two moves, with the same month-by-month simulation (goalSim) as the other screens |
| 117 | `features/quick.js` | 531 | 14 | 1 | 0 | Quick math. Small what-if questions: does this car fit, how much home fits, what one dollar becomes, and (run Not built, Part 2) a HYSA switch, all at... |
| 118 | `features/reveal.js` | 269 | 8 | 1 | 0 | Meet your character. Six cards, one tap each, change the numbers into a person: chapter, era, who the player is with money, the strongest number, and ... |
| 119 | `features/moneylog.js` | 249 | 11 | 4 | 0 | Two tools. (1) The money log: all logged entries by month, read-only, with a copy as plain text |
| 120 | `features/drills.js` | 474 | 13 | 8 | 0 | Three tools for hard days. (1) Money fire drills: a money fear, calculated on the numbers of the player, then one small action |
| 121 | `features/tour.js` | 202 | 8 | 1 | 0 | The guided tour (run CC-1, item 17, Nov 27 2026) |
| 122 | `features/gig.js` | 834 | 38 | 16 | 0 | Work for yourself. For income with no tax taken out |
| 123 | `features/know.js` | 204 | 10 | 4 | 0 | What you already know. Five letters, D.A.I.T.E |
| 124 | `features/fair.js` | 296 | 13 | 5 | 0 | Share costs fairly. For two or more persons: five ways to divide the shared costs, side by side |
| 125 | `features/values.js` | 396 | 16 | 5 | 0 | Is my money going where I want? Three steps, all taps (UX pass, item 28): rank what matters (tap in order, or drag), a "Not important to me" pile and ... |
| 126 | `features/missions.js` | 361 | 12 | 3 | 0 | The mission board. The same next steps, shown as missions: why now, how long, the reward, and what it opens |
| 127 | `features/connect.js` | 397 | 19 | 9 | 0 | How it all connects. (1) Links between the 25 skill tracks: what a track works best after, and what it opens, each with the reason |
| 128 | `features/house.js` | 495 | 15 | 8 | 0 | Our household. For a household that is not one person or one married couple |
| 129 | `features/back.js` | 283 | 14 | 2 | 0 | The welcome-back card. On the first look of a new day, one slim row on Home shows what the player did last time, what moved, and where to continue |
| 130 | `features/lever.js` | 565 | 15 | 6 | 0 | Which lever matters most. Six levers (Earn, Spend, Protect, Grow, Stretch, Keep), each with a price in dollars a year on the numbers of the player |
| 131 | `features/mult.js` | 426 | 13 | 8 | 0 | The multipliers board. Each multiplier (a match at work, card rewards, bank bonuses, buying ahead, a tax-favored account, a health savings account) ha... |
| 132 | `data/askwords.js` | 97 | 0 | 0 | 0 | The words of "one small question at a time": for each money area, the question, what it means, why the game asks, and where to look (ASK); and the pla... |
| 133 | `features/ask.js` | 397 | 9 | 3 | 0 | One small question at a time, for "Make your numbers real" |
| 134 | `features/alloc.js` | 236 | 9 | 2 | 0 | Keep the first guess for each money area, and show how much of the guess is placed in real lines and how much is not placed yet |
| 135 | `features/session.js` | 167 | 3 | 3 | 0 | Make a first coaching session fast |
| 136 | `features/ask2.js` | 389 | 9 | 4 | 0 | The same pattern as ask.js for three more places: the details of one debt, the questions of Key numbers, and the questions about the job match and the... |
| 137 | `features/sign.js` | 250 | 5 | 2 | 0 | Before you sign. The true cost of a new loan, asked one small question at a time, then shown in the terms of the player |
| 138 | `features/owed.js` | 128 | 4 | 2 | 0 | What each debt costs you: the interest in dollars, and the same amount as months of living costs |
| 139 | `features/study.js` | 721 | 19 | 4 | 0 | Student loan plans, side by side |
| 140 | `features/together.js` | 215 | 7 | 3 | 0 | The Money Chart for more than two persons: the player, their person, up to four more persons who answer the same 10 statements on this phone, and othe... |
| 141 | `features/people.js` | 319 | 7 | 3 | 0 | Your people, one layer at a time |
| 142 | `features/fold.js` | 65 | 4 | 1 | 0 | One list on Next Steps. The mission board and the older card "Ready to plan" showed the same steps |
| 143 | `screens/nav.js` | 494 | 13 | 1 | 0 | The same four things on each sheet: Back (one screen back), Forward, Close, and an "i" with two sentences about the screen |
| 144 | `features/home.js` | 140 | 4 | 0 | 0 | Put the game on the home screen of the phone or the laptop (website only) |
| 145 | `screens/tidy.js` | 189 | 10 | 2 | 0 | Repairs from the usability audit, for all screens at one time |
| 146 | `account/addon.js` | 663 | 31 | 5 | 0 | Add-ons, part 2 of 2. At sign-in the game asks the account which add-ons are on |
| 147 | `features/fork.js` | 603 | 20 | 12 | 0 | Fork Theory. A fork is a thing that troubles the player now |
| 148 | `features/csp.js` | 731 | 25 | 12 | 0 | Two views of one month of money |
| 149 | `features/ideas.js` | 1,120 | 21 | 5 | 0 | Famous money ideas, the frame and ideas 1 to 8 |
| 150 | `features/ideas2.js` | 778 | 2 | 2 | 0 | Famous money ideas 9 to 16. The same frame and rules as ideas.js |
| 151 | `features/ideas3.js` | 1,107 | 1 | 1 | 0 | Famous money ideas 17 to 33: retirement, investing, earning |
| 152 | `features/ideas4.js` | 1,011 | 2 | 3 | 0 | Famous money ideas 34 to 45: spending, deals, real estate |
| 153 | `features/ideas5.js` | 1,305 | 2 | 0 | 0 | Famous money ideas 46 to 63: mindset, time, family and giving |
| 154 | `features/roof.js` | 273 | 7 | 1 | 0 | One list of the famous money ideas that are built in this game |
| 155 | `features/ideasz.js` | 338 | 7 | 3 | 0 | The last file of the famous money ideas: the glossary of each idea, which ideas fit the player now, and the block on Next Steps |
| 156 | `features/dep.js` | 256 | 11 | 2 | 0 | What depends on what. Some short chains show how one number feeds the next number |
| 157 | `features/eras.js` | 1,071 | 25 | 6 | 0 | Steps for the later eras, and the account recommendation |
| 158 | `features/testkit.js` | 398 | 13 | 8 | 0 | Test with a friend. A think-aloud usability test: one person tries three tasks, and the coach records how each task went with one tap |
| 159 | `features/thinkaloud.js` | 410 | 21 | 3 | 0 | Think-aloud test mode, the tester drives |
| 160 | `features/kit.js` | 284 | 24 | 7 | 0 | The shared parts of the plan screens (the two paths, the odds, the simulators and the other screens of the Plan batch) |
| 161 | `features/assume.js` | 227 | 8 | 2 | 0 | Assumptions (run CC-1, item 14, Nov 27 2026) |
| 162 | `features/cofill.js` | 276 | 14 | 6 | 0 | Done-for-you setup (run CC-1, item 16, Nov 27 2026) |
| 163 | `features/retire.js` | 574 | 24 | 0 | 0 | The one adapter to the retirement engine of Zack Williams (vendor/retire-engine.js, MIT license) |
| 164 | `features/taxview.js` | 328 | 6 | 2 | 0 | The tax view. From pay before taxes, the filing status, the state and the pre-tax contributions: the top federal bracket, the average rate (federal pl... |
| 165 | `features/odds.js` | 460 | 13 | 4 | 0 | Retirement odds. Two answers in plain words: "X out of 100 random markets work" (the Monte Carlo of the retirement engine of Zack Williams, through fe... |
| 166 | `features/cover.js` | 448 | 7 | 1 | 0 | Insurance needs. In place of the yes / no checks, each kind of cover gets a needs calculation, the gap in dollars, and one next step: disability (abou... |
| 167 | `features/mix.js` | 657 | 10 | 0 | 0 | Investment mix and fees, by taps for each investment account: what is inside, and a fee preset, plus an advisor fee |
| 168 | `features/slept.js` | 117 | 5 | 1 | 0 | While you slept. What the invested money of the player earned per hour, per day, per month and per year, at the return of the plan, next to the real h... |
| 169 | `features/coast.js` | 399 | 12 | 5 | 0 | Two things about freedom. (1) The FI ratio on Key numbers: what the investments can pay each month, next to what the player spends each month |
| 170 | `features/sim.js` | 447 | 20 | 0 | 0 | The simulator engine. One decision with 2 to 4 options |
| 171 | `features/sims/rentbuy.js` | 398 | 5 | 0 | 0 | Simulator 1: rent or buy. The bank's payment first (principal and interest) |
| 172 | `features/sims/mortgage.js` | 143 | 2 | 0 | 0 | Simulator 2: pay off the mortgage early, or invest the same money |
| 173 | `features/sims/debt.js` | 107 | 1 | 0 | 0 | Simulator 3: pay extra on a debt, or invest the extra, by the rate of the debt |
| 174 | `features/sims/car.js` | 166 | 1 | 0 | 0 | Simulator 4: the car. Keep the car you have, buy a used car, buy a new car, or lease |
| 175 | `features/sims/roth.js` | 120 | 1 | 0 | 0 | Simulator 5: pre-tax or Roth for this year's money |
| 176 | `features/sims/job.js` | 128 | 1 | 0 | 0 | Simulator 6: a new job or a raise, or staying |
| 177 | `features/sims/break.js` | 120 | 1 | 0 | 0 | Simulator 7: take a break (a sabbatical or a mini-retirement) |
| 178 | `features/sims/side.js` | 125 | 2 | 0 | 0 | Simulator 8: side income. Hours a week, the rate, and the tax to set aside (the same set-aside idea as "Work for yourself", gig.js) |
| 179 | `features/sims/kid.js` | 117 | 1 | 0 | 0 | Simulator 9: have a kid or add a dependent |
| 180 | `features/sims/city.js` | 128 | 2 | 0 | 0 | Simulator 10: move to a cheaper or a pricier city |
| 181 | `features/sims/spend.js` | 102 | 2 | 0 | 0 | Simulator 11: a big one-time spend (a wedding, a trip, a gift) |
| 182 | `features/sims/stop.js` | 171 | 2 | 0 | 0 | Simulator 12: stop working earlier or later, by year, and when to claim Social Security (62, 67 or 70) |
| 183 | `features/paths.js` | 668 | 14 | 3 | 0 | Two paths. Two full plans from the same profile, side by side, and a third that blends them |
| 184 | `features/plan.js` | 341 | 6 | 4 | 0 | The plan summary. One screen with the 7 steps of the CFP Board's financial planning process as rows (your situation, your goals, where you are headed,... |
| 185 | `features/ask3.js` | 357 | 12 | 3 | 0 | The Ask front door. One row on Home under the top numbers with four big buttons |
| 186 | `features/okay.js` | 199 | 9 | 5 | 0 | The question "Am I okay?" and its first answer |
| 187 | `features/quota.js` | 234 | 11 | 4 | 0 | Extras for people who love spreadsheets |
| 188 | `data/takeout2026.js` | 122 | 0 | 0 | 0 | Data only. The reference numbers for "Taking money out" (features/takeout.js): the rules for reaching retirement money before age 59 and a half, and t... |
| 189 | `features/takeout.js` | 1,006 | 21 | 0 | 0 | Taking money out. Four answers on one sheet, each from the numbers the game already has, and a fifth tab, "Compare the ways" (features/ways.js) |
| 190 | `features/ways.js` | 536 | 21 | 2 | 0 | Compare the ways. The same plan (the money, the spending, the stop age, Social Security) through each way to take money out: the 4% rule and its setti... |
| 191 | `features/ages.js` | 187 | 7 | 0 | 0 | Two ages, for each person. (1) Work optional: the age when the invested money is enough to live on (the freedom date of the plan) |
| 192 | `features/stress.js` | 282 | 6 | 1 | 0 | The stress test. One result from two tests of the same plan: the replay of each real start year of US market history, and the 1,000 random markets of ... |
| 193 | `features/blocks.js` | 319 | 7 | 1 | 0 | Life event blocks that the player stacks: a home, a car, a child, a job change, a sabbatical, a move |
| 194 | `features/windfall.js` | 431 | 7 | 2 | 0 | The windfall. What to do with a bonus, a gift, a tax refund or other extra money |
| 195 | `data/health2026.js` | 25 | 0 | 0 | 0 | Data only. What health cover costs in 2026 with no job, for the quit fund countdown (features/countdown.js) |
| 196 | `features/countdown.js` | 433 | 13 | 1 | 0 | Countdowns. One countdown type for each goal on My Goals: a target amount, what is saved for it, and a monthly amount or a date |
| 197 | `features/offers.js` | 265 | 5 | 1 | 0 | Two job offers side by side. For each offer: the take-home pay from the tax tables, the match, the stock, less the health premiums and the commute |
| 198 | `features/career.js` | 644 | 15 | 2 | 0 | Career and education. Five tabs on one screen: (1) Pays back: what a course or a degree costs with the time it takes, the raise after tax, the payback... |
| 199 | `features/trip.js` | 510 | 10 | 2 | 0 | Trips and the journey. Four tabs on one screen: (1) The trip: flights, lodging a night, the days away, food a day, the card's fee on other currencies,... |
| 200 | `features/family.js` | 516 | 11 | 0 | 0 | Family money (run Not built, groups 1 to 5, Part 8) |
| 201 | `features/nextacct.js` | 280 | 4 | 1 | 0 | Which account next, up to each limit |
| 202 | `features/ledger.js` | 377 | 8 | 1 | 0 | The giant ledger and the three statements |
| 203 | `data/cardtemplate.js` | 307 | 8 | 0 | 0 | The template of one card of the card library |
| 204 | `data/cards2026.js` | 6,547 | 0 | 24 | 0 | Data only. The card library of the card vault (features/vault.js): 93 cards at 12 US banks |
| 205 | `features/vault.js` | 1,479 | 43 | 11 | 0 | The card vault ("Is this card right for me?" of the Slam web app, in the game) |
| 206 | `features/element.js` | 346 | 9 | 5 | 0 | The character reveal after setup, in place of the card "Your character is ready" |
| 207 | `features/xray.js` | 281 | 4 | 2 | 0 | The product X-ray. One money product that the player pays into each month (insurance that also saves, or an investment with fees), next to the common ... |
| 208 | `features/invest.js` | 265 | 8 | 2 | 0 | Investing, two sheets (run Finish everything partly built, Part 13) |
| 209 | `features/transit.js` | 397 | 8 | 6 | 0 | Life Transitions: "Break in case of emergency", on My Goals |
| 210 | `features/nets.js` | 252 | 9 | 3 | 0 | Safety nets (run Finish everything partly built, Part 15) |
| 211 | `data/kidlessons.js` | 345 | 0 | 0 | 0 | Data only. The lessons of Kids mode (features/kids.js): 20 short lessons for a student in a high school personal finance class, and 12 daily lessons f... |
| 212 | `features/kids.js` | 264 | 11 | 6 | 0 | Kids mode: "Help your kid stress less about money" |
| 213 | `data/metros.js` | 327 | 0 | 0 | 0 | Data only. Rough housing numbers for 29 US areas and one typical US metro, for the moves that need an area (features/strat.js) |
| 214 | `data/strategies.js` | 1,139 | 5 | 4 | 0 | The strategies of "Moves to try" (features/strat.js) |
| 215 | `features/strat.js` | 921 | 40 | 11 | 0 | The Strategy Engine: "Moves to try" |
| 216 | `account/roles.js` | 211 | 15 | 2 | 0 | Roles and hats. One login has up to three hats: Player (the game), Coach (coach.html) and Admin (admin.html) |
| 217 | `account/layout.js` | 101 | 6 | 0 | 0 | Read the live layout that the owner published in the admin app (SLAM Admin), and use it |
| 218 | `features/stars.js` | 758 | 35 | 3 | 0 | The Galaxy. A second view of the 25 skill tracks: 25 spiral arms (constellations) from "You" in the middle out to the FI ring, 625 stars, one star for... |
| 219 | `features/exletter.js` | 162 | 5 | 0 | 0 | One exercise: Letter from your calm self |
| 220 | `features/recalc.js` | 398 | 13 | 9 | 0 | Recalculating. When the real numbers move a date of the plan, one calm card shows the old date, the new date and the one next turn |
| 221 | `features/audit.js` | 257 | 5 | 3 | 0 | The Mistake audit. It is optional |
| 222 | `features/quizzes.js` | 438 | 20 | 6 | 0 | Quizzes. One sheet draws each quiz skin from its definition: the first screen, one question for each tap, and one result card (a title, two or three l... |
| 223 | `features/sins.js` | 601 | 30 | 9 | 0 | The money sins read. The quiz (the sins skin of Quizzes) is the first of four sources |
| 224 | `features/rings.js` | 130 | 8 | 1 | 0 | The Rings theme (run "Money sins", Part 3): dark comedy in a cheeky hell with seven rings, one original ruler for each money sin |
| 225 | `features/quest.js` | 788 | 29 | 8 | 0 | Quest mode (run Not built, groups 1 to 5, Part 10a) |
| 226 | `features/peers.js` | 206 | 6 | 1 | 0 | You and people like you (run Finish everything partly built, Part 9) |
| 227 | `data/patchnotes.js` | 722 | 0 | 0 | 0 | The patch notes: what changed, in plain words, for the person who plays |
| 228 | `data/toollib.js` | 94 | 0 | 1 | 0 | Data only. The standalone tool pages of the web app (the pages at the top of the repository), for the menu group "Tool library" (Batch B, phase 5): th... |
| 229 | `features/founding.js` | 450 | 25 | 3 | 0 | Three small things for the soft launch |
| 230 | `features/mycards.js` | 788 | 30 | 5 | 0 | Credit cards as a list of cards, not one balance |
| 231 | `features/tally.js` | 175 | 8 | 1 | 0 | The dashboard of My Money in the Tally look (UX pass, items 24 to 27): the four key tiles at the top, the big three and where the money goes as the tw... |
| 232 | `features/look.js` | 639 | 28 | 2 | 0 | The showcase screens of the dashboard look (DESIGN.md, "Reference: Tally"), built from the kit in screens/dash.js: the stat row of Home; the stat row,... |
| 233 | `features/spiral.js` | 751 | 34 | 8 | 0 | Setup as a spiral of five rounds, in the order of the letters D, A, I, T, E (features/know.js: Debts, Assets, Income, Taxes, Expenses) |
| 234 | `features/amounts.js` | 1,353 | 30 | 5 | 0 | The amounts inside the setup rounds (UX pass, phase 4) |
| 235 | `features/jobs.js` | 557 | 25 | 9 | 0 | The Job of Existing (run JOE-1) |
| 236 | `features/goalwire.js` | 588 | 16 | 3 | 0 | The Job of Existing, feature 4: a goal, its account and its automatic deposit, in one move of three taps |
| 237 | `features/careq.js` | 384 | 14 | 2 | 0 | The Job of Existing, feature 5: the quests of the Health Care Admin and the Insurance Coordinator |
| 238 | `features/rolemap.js` | 385 | 13 | 3 | 0 | The Job of Existing (run JOE-1), feature 6: the household role map, "Who carries what" |
| 239 | `features/canon.js` | 968 | 13 | 4 | 0 | Eli's frameworks and the canon (run "Not built, groups 1 to 5", Part 4) |
| 240 | `features/enough.js` | 351 | 10 | 1 | 0 | Lifestyle creep and enough (run Not built, groups 1 to 5, Part 3) |
| 241 | `features/meters.js` | 692 | 23 | 3 | 0 | The canon rows that were partly built (run Finish everything partly built, Part 21), each on the player's own numbers: the F-You money meter (JL Colli... |
| 242 | `features/exercises.js` | 216 | 6 | 0 | 0 | Money exercises (run Finish everything partly built, Part 7, Money psychology) |
| 243 | `features/joy.js` | 489 | 8 | 2 | 0 | Joy and enough (run Finish everything partly built, Part 8) |
| 244 | `features/giving.js` | 560 | 9 | 3 | 0 | Giving (run Finish everything partly built, Part 16) |
| 245 | `features/benefits.js` | 613 | 11 | 3 | 0 | Benefits and health (run Finish everything partly built, Part 10) |
| 246 | `features/ratios.js` | 297 | 7 | 2 | 0 | Ratios on Key numbers (run Not built, groups 1 to 5, Part 9) |
| 247 | `features/cjcheck.js` | 287 | 11 | 3 | 0 | The Confidence and Joy check (run CC-1, item 18, Nov 28 2026), and what it adds to Your year (item 19) |
| 248 | `features/graduate.js` | 109 | 2 | 1 | 0 | The Graduate page (run CC-1, item 20, Nov 28 2026): the three kinds of professional a player may need after the game: a CPA, an estate attorney, a fee... |
| 249 | `features/paysitself.js` | 207 | 5 | 4 | 0 | "Pays for itself", for a coach only (run CC-1, item 21, Nov 28 2026) |
| 250 | `features/hard.js` | 541 | 15 | 5 | 0 | Hard moments (run Not built, groups 1 to 5, Part 7) |
| 251 | `features/estate.js` | 495 | 8 | 5 | 0 | Estate and marriage (run Finish everything partly built, Part 11) |
| 252 | `features/life.js` | 549 | 25 | 6 | 0 | Five play parts (run Not built, groups 1 to 5, Part 10b) |
| 253 | `features/hunt.js` | 331 | 8 | 4 | 0 | Two games on real rules (run Not built, groups 1 to 5, Part 10b) |
| 254 | `features/feel.js` | 530 | 15 | 4 | 0 | Game feel (run Finish everything partly built, Part 20) |
| 255 | `features/erain.js` | 336 | 18 | 0 | 0 | The 60-second demo "Find your era" (era/index.html, run CC-1, item 7, Nov 27 2026), and the way its answers come into the game |
| 256 | `features/guild.js` | 264 | 12 | 4 | 0 | People, inside the profiles of this game (run Not built, groups 1 to 5, Part 10b) |
| 257 | `features/hhold.js` | 822 | 27 | 7 | 0 | Households together (run Finish everything partly built, Part 12) |
| 258 | `features/lockset.js` | 153 | 1 | 2 | 0 | The settings sheet of App lock and passkeys (run Not built, groups 1 to 5, Part 10b): set a PIN by taps (twice, to be sure), add this device's own loc... |
| 259 | `features/results.js` | 618 | 23 | 6 | 0 | Results first (run Results-first Home, items 1 and 2, from Eli's playtest: "I'm giving a ton of data but getting nothing back") |
| 260 | `features/cbguide.js` | 429 | 15 | 0 | 0 | What it is / What it could be, run 14 (Nov 27 2026): the parts that make each screen of the flow easy to follow |
| 261 | `features/couldbe.js` | 2,216 | 78 | 11 | 0 | What it is / What it could be (run A, Nov 27 2026): the one opening of a new player |
| 262 | `features/wants.js` | 185 | 9 | 1 | 0 | What you want (run SLAM-ONBOARD-1, Nov 27 2026): the first screen of a new player, before the four questions of What it is / What it could be |
| 263 | `features/hello.js` | 188 | 9 | 4 | 0 | Two asks around the first number (Nov 29 2026, the owner: "why isn't it asking for a name and email and other demographic questions") |
| 264 | `features/track.js` | 319 | 20 | 0 | 0 | One track from Start to a Close plan (Dec 1 2026, the owner: "focus on the one thing that needs to be completed") |
| 265 | `features/cbtax.js` | 462 | 10 | 8 | 0 | What it is / What it could be, Batch B phase 2a (Nov 27 2026): the way "Pay less tax on the way out" |
| 266 | `features/cbflex.js` | 326 | 9 | 5 | 0 | What it is / What it could be, Batch B phase 2b (Nov 27 2026): the way "Bend your spending when markets fall" |
| 267 | `features/cblater.js` | 249 | 7 | 4 | 0 | What it is / What it could be, Batch B phase 2c (Nov 27 2026): the way "Money that shows up later" |
| 268 | `features/cbmoves.js` | 275 | 6 | 1 | 0 | What it is / What it could be, Batch B phase 2d (Nov 27 2026): the accumulation stack, the ways to get to the number sooner |
| 269 | `features/cbyesbut.js` | 573 | 14 | 8 | 0 | What it is / What it could be, Batch B phase 3 (Nov 27 2026): the "Yes, but" card |
| 270 | `features/cbstack.js` | 204 | 4 | 7 | 0 | What it is / What it could be, Batch B phases 2e and 2f (Nov 27 2026): the stack |
| 271 | `features/cbreveal.js` | 695 | 21 | 16 | 0 | What it is / What it could be, Batch B, phase 4 (Nov 27 2026): the reveal, the card to share, Home, and the day after |
| 272 | `features/starter.js` | 447 | 14 | 3 | 0 | Starter situations (run CC-1, item 10, Nov 27 2026): ten starting points for a new player, each one tap |
| 273 | `features/waitq.js` | 193 | 9 | 0 | 0 | Questions that can wait (run CC-1, item 9, Nov 27 2026) |
| 274 | `features/firstweek.js` | 327 | 17 | 2 | 0 | A calmer first week (Batch B, phase 5, Nov 27 2026) |
| 275 | `features/receipt.js` | 277 | 13 | 2 | 0 | Action receipts and cliffhangers (run Results-first Home, item 3) |
| 276 | `features/fewer.js` | 335 | 20 | 3 | 0 | Asking fewer questions (run Finish everything partly built, Part 17) |
| 277 | `features/lifemap.js` | 279 | 11 | 7 | 0 | The life tech tree (run Results-first Home, item 4) |
| 278 | `features/lifeline.js` | 848 | 18 | 5 | 0 | Your life timeline (run FIRE statuses and the life timeline, Part 2, Eli, 2026-11-27): "a life simulator timeline with different important milestones" |
| 279 | `features/book.js` | 631 | 20 | 4 | 0 | The spreadsheet of the plan. Each number of the Plan batch, with its formula, in one table that the player can copy into Google Sheets or Excel, or sa... |
| 280 | `features/questlog.js` | 572 | 31 | 8 | 0 | The Quest Log ("Where am I"). One button, on every tab and on every sheet, opens one sheet that shows where the player is: a Continue card (back to wh... |
| 281 | `features/fbreport.js` | 266 | 18 | 1 | 0 | Report a bug or idea, from each screen |
| 282 | `features/gigapps.js` | 320 | 11 | 1 | 0 | Platform P&L: your apps, side by side (run SLAM-GAME-ALL-1, order item 2) |
| 283 | `features/firedash.js` | 281 | 12 | 8 | 0 | Three screens that came from the web app (run SLAM-GAME-ALL-1, order item 2): the FIRE dashboard (one row for each year to the last year of the plan),... |
| 284 | `features/twophones.js` | 381 | 12 | 6 | 0 | The screen of "One plan, two phones": each person signs in to their own account, and both change the same plan |
| 285 | `features/built.js` | 2,320 | 4 | 54 | 0 | What's built. One list of all features of this game: built, partly built, or not built |

"Hidden errors" is the number of `catch` blocks that are empty. An empty block drops the error with no record.

## 2. Replaced functions

A replaced function is a function that a later file puts a new function in the place of. Before 2026-11-22 the game had 61 of these, in 113 places. Now each base function calls its parts by name. The target for this table is: no rows.

No rows: no function is replaced.

### Functions with two declarations

When two top-level functions have the same name, the one that the browser loads last wins, and the other one never runs. This is a defect each time. The target is: no rows.

No rows.

### Actions (ACT) that are set in more than one place

`ACT[name]` runs when the player taps a button with `data-a="name"`. 36 of 1167 actions are set in more than one place. The last place wins. Most later places keep the earlier action, call it, and add to it. To read one action, read all places in its row, in order.

| Action | Set in (load order) | Places |
|--------|---------------------|-------:|
| `fsave` | `screens/ui-livefixes.js`, `screens/ui-routines.js`, `screens/ui-panels.js`, `features/gig.js` | 4 |
| `metric` | `core/metrics.js`, `features/ask2.js`, `features/csp.js`, `features/roof.js` | 4 |
| `set` | `screens/ui-actions.js`, `screens/ui-wins.js`, `screens/ui-livefixes.js`, `screens/smart.js` | 4 |
| `plock` | `screens/ui-actions-forms.js`, `screens/ui-wins.js`, `screens/ui-panels.js` | 3 |
| `pmoved` | `screens/ui-wins.js`, `screens/ui-panels.js`, `screens/ui-machine.js` | 3 |
| `skilldone` | `screens/ui-actions.js`, `screens/ui-wins.js`, `features/connect.js` | 3 |
| `agedec` | `screens/ui-actions.js`, `screens/smart.js` | 2 |
| `backup` | `screens/ui-actions.js`, `account/cloud.js` | 2 |
| `creditsave` | `screens/ui-actions-forms.js`, `screens/ui-livefixes.js` | 2 |
| `dbset` | `features/debts.js`, `features/ask2.js` | 2 |
| `dreveal` | `screens/ui-actions-forms.js`, `screens/ui-wins.js` | 2 |
| `dsave` | `screens/ui-actions-forms.js`, `features/fork.js` | 2 |
| `flow` | `screens/ui-livefixes.js`, `screens/ui-routines.js` | 2 |
| `fog` | `features/games.js`, `features/know.js` | 2 |
| `fset` | `screens/ui-actions-forms.js`, `screens/ui-livefixes.js` | 2 |
| `gplace` | `screens/ui-panels.js`, `screens/ui-machine.js` | 2 |
| `knans` | `core/metrics.js`, `features/ask2.js` | 2 |
| `mcans` | `features/chart.js`, `features/together.js` | 2 |
| `move` | `screens/ui-actions-forms.js`, `screens/ui-routines.js` | 2 |
| `navback` | `screens/planner.js`, `screens/nav.js` | 2 |
| `navfwd` | `screens/planner.js`, `screens/nav.js` | 2 |
| `node` | `screens/ui-actions.js`, `features/eras.js` | 2 |
| `pclear` | `screens/ui-actions-forms.js`, `screens/ui-wins.js` | 2 |
| `people` | `screens/ui-actions.js`, `account/cloud.js` | 2 |
| `prmyes` | `screens/profiles.js`, `account/cloud.js` | 2 |
| `rankup` | `screens/ui-actions.js`, `screens/ui-wins.js` | 2 |
| `rng` | `screens/ui-actions.js`, `features/ask.js` | 2 |
| `rowsave` | `screens/ui-actions-forms.js`, `screens/ui-wins.js` | 2 |
| `setn` | `screens/ui-actions.js`, `screens/smart.js` | 2 |
| `sharpdone` | `screens/ui-actions-forms.js`, `features/ask2.js` | 2 |
| `shopen` | `screens/ui-livefixes.js`, `features/ask.js` | 2 |
| `switch` | `screens/ui-actions.js`, `screens/planner.js` | 2 |
| `tog` | `screens/ui-actions.js`, `screens/smart.js` | 2 |
| `togb` | `screens/ui-actions.js`, `screens/smart.js` | 2 |
| `wback` | `screens/ui-actions-forms.js`, `screens/smart.js` | 2 |
| `wnext` | `screens/ui-actions-forms.js`, `screens/smart.js` | 2 |

## 3. Functions with no caller

These names occur one time in the game source. A function can stay only when a comment above it starts with `NO CALLER IN THIS REPOSITORY` and gives the reason. Functions without that comment go to `game/unused/`. The target is: no function without a reason.

| Function | File | Reason to keep it |
|----------|------|-------------------|
| `allocInflated` | `features/alloc.js` | tests/bugs-and-trust.js examines it, and the owner runs it on saved games. |
| `hbLevel` | `core/homebuy.js` | The game does not call it: home.html of the web app does (js/solo/homecost.js). The game takes the level from the Guess, Close or Exact of each answer (kitState). |
| `igFree` | `features/ideas2.js` | Keep this function until the owner confirms that no add-on calls it. |
| `igYears` | `features/ideas.js` | Keep this function until the owner confirms that no add-on calls it. |
| `offDays` | `features/year.js` | Keep this function: it reads the off days from each calendar, and an add-on can call it. |
| `oxyRows` | `features/ideasz.js` | Keep this function: tests/t_ideas.js examines it, and an add-on can call it. |
| `roListingHTML` | `account/roles.js` | Keep this function: account/coachpage.js calls it on coach.html, which the map does not read. |
| `stgCredit` | `features/strat.js` | Keep this function until the owner confirms that no add-on calls it. |
