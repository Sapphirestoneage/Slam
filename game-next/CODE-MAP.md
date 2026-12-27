# SLAM the Game: code map

This file is generated. Do not edit it. Run `python3 tools/game_codemap.py`.

Date: 2026-12-27. Files: 326. Lines: 150,223. Top-level functions: 3847. Replaced functions: 0, in 0 places. Functions with two declarations: 0. Hidden errors: 0.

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
| 6 | `account/trust.js` | 393 | 15 | 2 | 0 | Trust. Three things: (1) the one line "Coaching and education, not investment advice." and the link to the privacy page; (2) calm words for each answe... |
| 7 | `account/liveflag.js` | 122 | 11 | 0 | 0 | The ONE switch of Live Session Mode (a coaching call that fills the client's profile while the two talk) |
| 8 | `data/qr.js` | 15 | 0 | 1 | 0 | Data only. One QR code as an SVG picture (window.QR_SVG), and the address that the code contains (window.QR_URL) |
| 9 | `account/duo.js` | 711 | 40 | 0 | 0 | One plan on two phones. Each person signs in to their own account |
| 10 | `account/guildnet.js` | 289 | 16 | 0 | 0 | A guild between accounts: people on their own phones, each signed in |
| 11 | `account/leverlink.js` | 128 | 9 | 2 | 0 | The biggest lever as a link of its own, with the result on it |
| 12 | `account/door.js` | 327 | 24 | 1 | 0 | The front door. A person who arrives from the QR code or a link, with no account on this device, sees one landing screen: one promise (your FI number,... |
| 13 | `account/lock.js` | 254 | 16 | 2 | 0 | App lock and passkeys (run Not built, groups 1 to 5, Part 10b) |
| 14 | `account/supa.js` | 835 | 30 | 7 | 0 | Accounts on the website. Each player signs in with an email address and a password, and gets a private saved game in the Supabase database |
| 15 | `data/skills.js` | 5,163 | 0 | 0 | 0 | Data only. The skills of the skill tree: name, group, effort, reward, and the text of each skill |
| 16 | `data/skills2.js` | 1,267 | 0 | 0 | 0 | Data only. The second 25 skill trees (run SLAM-GAME-ALL-1, order item 6), added to the first 25 of data/skills.js |
| 17 | `data/skillthemes.js` | 2,718 | 0 | 0 | 0 | Data only. Other names and words for the skills, one set for each theme |
| 18 | `data/market.js` | 179 | 0 | 0 | 0 | Data only. US market history by calendar year, for the retirement odds (features/odds.js) |
| 19 | `core/withdraw.js` | 357 | 16 | 7 | 0 | The ways to take money out: the list of families and variants, the rule of each one for a year of spending, how the money is held, when the money come... |
| 20 | `data/worries.js` | 304 | 0 | 0 | 0 | Data only. The worries of "Start from one worry": the groups, and for each worry its words, its first steps, and for some the reasons (why) |
| 21 | `data/levels.js` | 189 | 0 | 0 | 0 | Data only. The levels of the web app: the number, the name, one line of why, and what each level unlocks |
| 22 | `data/rules2027.js` | 550 | 0 | 0 | 0 | Data only. The 2027 federal figures that the tax-path chains (features/chains.js) and the strategy library (features/prolib.js) show, each with its so... |
| 23 | `data/limits2026.js` | 19 | 0 | 0 | 0 | Data only. The 2026 limits of the tax-favored accounts, for the two paths (features/paths.js) |
| 24 | `core/engine.js` | 123 | 0 | 0 | 0 | The start of the engine: the rules of the game as numbers (R, RM) and the eras (ERAS) |
| 25 | `core/engine-map.js` | 251 | 0 | 0 | 0 | The data of the map: the nodes (each skill and where it sits), the tiers and the bands, the muscles, the nodes of each era, and the regions |
| 26 | `core/engine-trees.js` | 304 | 0 | 0 | 0 | The data of the map, the second part: the trees (one for each skill group), the chapters, the launch list, the elements, the drives and the identities |
| 27 | `core/engine-kinds.js` | 179 | 1 | 0 | 0 | The kinds as data: the kinds of debt, income, cash and accounts, the typical numbers, the questions that make a number exact, the spending groups, the... |
| 28 | `core/engine-profile.js` | 259 | 20 | 0 | 0 | The profile of one player: the era, what is free to spend, the migration of an old save, the debts in step with the balances, how sharp the numbers ar... |
| 29 | `core/engine-routines.js` | 227 | 11 | 0 | 0 | What repeats and what flows: the time frames and the schedules of the routines, the rivals and the role model, the seasons of the year, a row of cash ... |
| 30 | `core/engine-words.js` | 213 | 2 | 0 | 0 | Words as data: how to do each node (NODE_HOW), the nodes that are the same step, and the glossary with the function that finds its terms in a text |
| 31 | `core/engine-derive.js` | 352 | 23 | 0 | 0 | Dates and growth (todayISO, addDays, periods, grow, yearsTo), a new profile (newChar), and derive(): the function that works out each number of a prof... |
| 32 | `core/engine-conditions.js` | 176 | 1 | 0 | 0 | conditions(): the test of each node of the path for one profile (done, or what is missing) |
| 33 | `core/engine-moves.js` | 312 | 18 | 0 | 0 | The next step: the skills, the candidates for the next move and the best one, the level of an area, the gates of the trees, the score of a region, the... |
| 34 | `core/engine-samples.js` | 165 | 1 | 0 | 0 | The sample characters. All persons are invented |
| 35 | `core/engine-time.js` | 338 | 12 | 0 | 0 | Version 13: time is the currency |
| 36 | `core/engine-timecost.js` | 180 | 14 | 0 | 0 | Version 13, the second part: what an hour and a debt cost |
| 37 | `core/engine-life.js` | 714 | 37 | 0 | 0 | Version 14, the whole life: Social Security, income that does not need work, the FI need, the debts and the debt plan, the plan run month by month (go... |
| 38 | `core/engine-whatif.js` | 299 | 9 | 0 | 0 | Version 14, what if: the moves (a change of income or spending and its result), the mentors, drawdown, taxes, and the bridge to the first account with... |
| 39 | `core/engine-lifeqs.js` | 362 | 7 | 0 | 0 | Version 14: the life questions (LIFE) and their answers, the tax share of a profile, and the net worth with a home |
| 40 | `core/engine-shapes.js` | 298 | 2 | 0 | 0 | Version 14: the conditions that come from the life questions, and the shapes (the forms of a household that change the path) |
| 41 | `core/engine2.js` | 420 | 18 | 0 | 0 | The game mechanics that are also the data entry: the layers, the bonfires, the fog (how much of the picture is clear) |
| 42 | `core/homebuy.js` | 210 | 9 | 1 | 0 | Home buying and renting: the bank's payment (principal and interest), the true cost of owning line by line, the true cost of renting, the year owning ... |
| 43 | `core/career.js` | 278 | 19 | 1 | 0 | Career and education: what a course or degree costs and pays back (the payback years, the lifetime value, the move for the FI date), the presets, two ... |
| 44 | `core/invest.js` | 210 | 7 | 4 | 0 | Investing (run Finish everything partly built, Part 13): the household mix across every account (the stock share next to a target, the three-fund chec... |
| 45 | `core/family.js` | 162 | 6 | 1 | 0 | Family money: the sandwich years (money to parents and kids at once), living at home (rent saved next to the time to a moving-out goal), and kids and ... |
| 46 | `core/peers.js` | 199 | 9 | 2 | 0 | Comparing with peers (run Finish everything partly built, Part 9): net worth next to the middle household of your age, your savings rate next to the c... |
| 47 | `core/giving.js` | 168 | 10 | 1 | 0 | Giving (run Finish everything partly built, Part 16): the giving rate on the base the player picks, the target a share comes to (maaser is commonly 10... |
| 48 | `core/quest.js` | 363 | 20 | 1 | 0 | The math of the quest screens (run Not built, groups 1 to 5, Part 10a): the quest mode character sheet, capacity, how this plan fails, hidden costs, w... |
| 49 | `core/trip.js` | 322 | 17 | 2 | 0 | Travel: a trip line by line (flights, lodging, food a day, the card's fee on other currencies, visa fees, travel insurance), points (cash or redeem), ... |
| 50 | `core/quick.js` | 187 | 15 | 1 | 0 | The quick calculators: a HYSA switch, lump sum or a little each month, a warranty, cost per use, Return on Hassle, worth it, personal inflation, start... |
| 51 | `core/play.js` | 235 | 6 | 0 | 0 | The math of the play parts (run Not built, groups 1 to 5, Part 10b): the daily life-sim challenge, the credit score game (myFICO's five factor shares)... |
| 52 | `core/papers.js` | 234 | 0 | 3 | 0 | Read my papers: the lines of a Form 1040, a W-2 and a pay stub from the text of a PDF file (pieces of text with their place on the page), each paper i... |
| 53 | `core/gigcore.js` | 282 | 15 | 2 | 0 | Gig and self-employed math with no tax engine: the price floor from a profit before tax and the billable hours, the set-aside so far, retirement room ... |
| 54 | `core/profitcore.js` | 102 | 4 | 0 | 0 | The profit engine of a one-person business: the people who ask, the room in a month and the price give the profit; what holds it back; what a little m... |
| 55 | `core/hardcore.js` | 134 | 6 | 1 | 0 | The math and the words of Hard moments (run Not built, groups 1 to 5, Part 7): the split of the rent, a roommate leaving, untangling after a breakup, ... |
| 56 | `core/safetynet.js` | 183 | 8 | 1 | 0 | Safety nets: medical leave, a move, a breakup and a new baby as money flows over months, the run of the cash month by month, the tripwires, Plan B, th... |
| 57 | `core/estate.js` | 182 | 4 | 1 | 0 | The math and the rules of Estate and marriage (run Finish everything partly built, Part 11): who gets what you leave, the step-up in basis, the 10 yea... |
| 58 | `core/feel.js` | 197 | 4 | 0 | 0 | Game feel (run Finish everything partly built, Part 20): start at the finish line (work back from what you need to what today has to look like), the r... |
| 59 | `core/firesheet.js` | 192 | 6 | 1 | 0 | The FIRE sheet: one row for each year from today to the last year of the plan, in today's dollars, the way a FIRE spreadsheet works it out (no income ... |
| 60 | `core/recalc.js` | 480 | 18 | 0 | 0 | The math of Recalculating: the route (old date, new date), the triage when the bills are more than the income, the emergency fund refill, the safe-to-... |
| 61 | `core/statuses.js` | 134 | 7 | 1 | 0 | The FIRE statuses: Coast, Lean, Barista, FI, Chubby and Fat as markers on the one path |
| 62 | `core/paylayers.js` | 399 | 25 | 4 | 0 | What it is / What it could be: the standard FI number and its age, the same number after the things a player counted, and the year-by-year run of the ... |
| 63 | `core/jobs.js` | 354 | 18 | 0 | 0 | The math of the Job of Existing (run JOE-1): which of the six unpaid jobs a player holds, from answers already given; the hours a month of running the... |
| 64 | `core/hhold.js` | 320 | 8 | 0 | 0 | The math of Households (run Finish everything partly built, Part 12): the same question for everyone and its talk points, the answer code for two phon... |
| 65 | `core/enough.js` | 554 | 11 | 0 | 0 | The math of Lifestyle creep and enough (run Not built, groups 1 to 5, Part 3): spending growth next to income growth per category, year over year, the... |
| 66 | `core/askrank.js` | 83 | 5 | 1 | 0 | Asking fewer questions (run Finish everything partly built, Part 17): the cost of not knowing in dollars (your money a year from now at both ends of a... |
| 67 | `core/benefitsplan.js` | 214 | 14 | 1 | 0 | The math of Benefits and health (run Finish everything partly built, Part 10): the benefits optimizer (HSA, dependent care FSA, ESPP, commuter), the h... |
| 68 | `core/cliffcore.js` | 184 | 10 | 1 | 0 | The math of the benefits cliff map: food help (SNAP), the earned income credit (EITC), child care help (New York's CCAP), the children's coverage in N... |
| 69 | `core/citytax.js` | 61 | 2 | 1 | 0 | City income tax for the tax view: New York City's tax on New York taxable income, from the city's own brackets in the reference data |
| 70 | `core/outtax.js` | 93 | 6 | 1 | 0 | The income tax of one year after work: on traditional money, on the gains in what is sold from a taxable account, and on the part of Social Security t... |
| 71 | `core/homesale.js` | 63 | 4 | 1 | 0 | Selling a home later: what is still owed on it after some years, what a sale costs, the tax on the gain, and what is left once the next home is paid |
| 72 | `core/weathercore.js` | 54 | 1 | 0 | 0 | The Money Weather of the web app: six statements about the last two weeks, three answers for each, and the score that gives one of four levels (Clear,... |
| 73 | `core/lenscore.js` | 106 | 1 | 0 | 0 | The Life Pyramid lens of the web app: five levels of needs, the level where a spending category starts, and the month's spending on each level as a sh... |
| 74 | `core/exercises.js` | 286 | 4 | 0 | 0 | The list of the Exercises screen (run Finish everything partly built, Part 7, Money psychology): ten money exercises and three prompts for life after ... |
| 75 | `core/ratios.js` | 725 | 27 | 0 | 0 | The math of Ratios on Key numbers (run Not built, groups 1 to 5, Part 9): one function for each ratio, the groups, the formula and the plain sentence ... |
| 76 | `data/roles.js` | 412 | 0 | 0 | 0 | Data only. The six unpaid jobs of the Job of Existing (run JOE-1): the name, the line of the "i", the regions and trees of each job, and the recurring... |
| 77 | `core/reportcore.js` | 592 | 28 | 2 | 0 | Report a bug or idea: one report with the screen name, the last 3 taps, the device, the width and the app version; the list on the device; the sending... |
| 78 | `core/firstnum.js` | 216 | 10 | 0 | 0 | Time to the first number (run CC-1, item 8, Nov 27 2026) |
| 79 | `core/cjcore.js` | 133 | 8 | 0 | 0 | The Confidence and Joy check (run CC-1, item 18, Nov 28 2026): the math of two tap scales, 1 to 10 |
| 80 | `core/coachfee.js` | 84 | 3 | 0 | 0 | The coaching fee math (run CC-1, items 21 and 22): what a first call found (fees, bonuses, interest saved) next to the one fee of the coach, and one p... |
| 81 | `core/quizcore.js` | 582 | 21 | 0 | 0 | The one quiz engine: the questions a set of answers leads to, the scoring (with scores from outside as an input), ties, the top two, the confidence le... |
| 82 | `core/sins.js` | 1,075 | 51 | 0 | 0 | The money sins read: the evidence of four sources (the quiz, the ledger, the one-tap check-ins, the reactions to the app) as weighted pieces that fade... |
| 83 | `core/frameworks.js` | 383 | 24 | 3 | 0 | The math of Eli's frameworks and the canon: the SWAN number, the Second Mouse checklist, the Trust Framework, the Advice translator, the Baby Steps, t... |
| 84 | `core/canonmath.js` | 160 | 10 | 1 | 0 | The canon rows finished in Part 21: the F-You money meter, the Money Guy's nine, the hand-off check of the hourly value of your time, the noodle budge... |
| 85 | `data/quizskins.js` | 9,205 | 0 | 0 | 0 | Data only. The quiz skins of the one quiz engine (letters, address, houses, avatars, sheet, pyramid, mountain, stars, sins, scripts, enneagram, fire, ... |
| 86 | `account/gate.js` | 83 | 8 | 0 | 0 | Add-ons, part 1 of 2. Some parts of the game are not in these files |
| 87 | `screens/ui.js` | 95 | 5 | 0 | 0 | The base of the interface: the saved game (G), load() and save(), the active profile C(), and the words for money (money, signed, esc, nice) |
| 88 | `screens/ui-themes.js` | 270 | 8 | 4 | 0 | The themes: a look (colors, type) and a voice (words) for each world, and the functions that read the active theme |
| 89 | `screens/ui-parts.js` | 312 | 20 | 2 | 0 | The small builders that every screen uses (rows, pills, bars, the math box), and the state changes: the functions that change the profile and save |
| 90 | `screens/ui-home.js` | 414 | 18 | 23 | 0 | Three tabs: Home (the next step, the panels), the Map (the steps of the path) and Play |
| 91 | `screens/ui-money.js` | 352 | 11 | 13 | 0 | Two tabs: Money (the ledger, one place for each number) and Me (and More) |
| 92 | `screens/ui-sheet.js` | 187 | 12 | 3 | 0 | The sheet: how a sheet opens, draws and closes, the heading of a sheet, the info sheet, and the sheets of a map node and of a skill |
| 93 | `screens/ui-setup.js` | 395 | 11 | 7 | 0 | The sheets that take the first numbers: getting started (setup), the questions that make a number exact (sharpen), and the credit list |
| 94 | `screens/ui-month.js` | 179 | 6 | 1 | 0 | The month round and the daily check: the sheet of the month, the feeling of the day, and the summary of the moves |
| 95 | `screens/ui-payday.js` | 264 | 9 | 6 | 0 | The payday round: where each dollar of a pay goes (cushion, extra on debt, invest, fun), the math of the plan, the picks, the targets and the sheet |
| 96 | `screens/ui-sheets.js` | 332 | 13 | 10 | 0 | More sheets: crossroads, find a character, the year wrapped, the coach, people, share, backup, the flag, and the editor of one row of the ledger |
| 97 | `screens/ui-render.js` | 162 | 8 | 0 | 0 | render(): the function that draws the page |
| 98 | `screens/ui-actions.js` | 303 | 0 | 0 | 0 | ACT: the table of actions. The click handler calls ACT[name] for the element that the player taps (data-a) |
| 99 | `screens/ui-actions-forms.js` | 378 | 0 | 0 | 0 | The second half of the table of actions (ACT): the actions of the sheets that take answers and save them |
| 100 | `screens/ui-wins.js` | 384 | 3 | 0 | 0 | The catch sheets (one quick follow-up after a step), the win sheet, and the wins of a profile |
| 101 | `screens/ui-livefixes.js` | 316 | 9 | 3 | 0 | Version 7: the fixes from the first live test |
| 102 | `screens/ui-frames.js` | 152 | 2 | 3 | 0 | The words of each step by theme, the flow of the month, and the path card |
| 103 | `screens/ui-routines.js` | 227 | 7 | 1 | 0 | Schedules: the start date of a routine, the sheet of the routines, the schedule card, doing a routine, opening a move, and the actions of these parts |
| 104 | `screens/ui-rates.js` | 130 | 4 | 2 | 0 | Version 9: exact rates, the statement of a month, and calmer buttons |
| 105 | `screens/ui-statements.js` | 391 | 10 | 8 | 0 | Version 10: statements, the role model and the rival, a Home that the player can rearrange, seasonal lists, and themed tracks |
| 106 | `screens/ui-moneytype.js` | 208 | 4 | 2 | 0 | Version 11: the money type test (nine types, 27 statements, original wording) |
| 107 | `screens/ui-time.js` | 185 | 9 | 3 | 0 | Version 13, the start: time is the currency |
| 108 | `screens/ui-someday.js` | 165 | 9 | 8 | 0 | Version 13: the Someday list. Goals with countdowns |
| 109 | `screens/ui-timeledger.js` | 149 | 12 | 15 | 0 | Version 13: the time ledger, and the sheet Is it safe to spend this? |
| 110 | `screens/ui-paygoals.js` | 108 | 5 | 1 | 0 | Version 13: payday with goals. The goals join the split of a paycheck, and the dates move while the player changes the split |
| 111 | `screens/ui-panels.js` | 330 | 7 | 5 | 0 | Version 13: the panel fixes on Home, Money and Me |
| 112 | `screens/ui-life.js` | 207 | 9 | 9 | 0 | Version 14: survival, the questions that make the dates exact, the moves and their shapes |
| 113 | `screens/ui-machine.js` | 220 | 6 | 9 | 0 | Version 14, the second part: the money machine (what pays you against what charges you), growth, drawdown, the tax buckets, the deadlines, and the act... |
| 114 | `screens/ui-start.js` | 36 | 0 | 0 | 0 | The start of the page. It listens for each tap, each key and each typed value, sends a tap to its action through soonTap(), and draws the page the fir... |
| 115 | `screens/dash.js` | 520 | 29 | 7 | 0 | The one kit of view pieces for the dashboard look (DESIGN.md, "Reference: Tally"): a card, stat tiles, a sparkline, grouped bars, an area chart, a don... |
| 116 | `features/games.js` | 678 | 25 | 13 | 0 | The screens of the games that are the data entry (layer 1) |
| 117 | `features/games2.js` | 1,456 | 40 | 18 | 0 | The games of layer 2 (sort), layer 3 (make exact) and layer 4 (come back) |
| 118 | `features/goalrank.js` | 232 | 9 | 5 | 0 | Goals you keep, then rank (UX pass, item 29) |
| 119 | `features/year.js` | 783 | 24 | 13 | 0 | The year: calendars, funds for true expenses, the months ahead, the Yearly Review, rest windows, and the chance test |
| 120 | `features/chart.js` | 1,307 | 13 | 6 | 0 | The Money Chart: ten statements, five elements, and the result for one person or two persons |
| 121 | `screens/profiles.js` | 173 | 7 | 6 | 0 | More than one person in one game: a household (the money is combined) or the persons that a coach helps (the money is apart) |
| 122 | `screens/smart.js` | 959 | 27 | 5 | 0 | The setup questions change with each answer |
| 123 | `screens/planner.js` | 1,469 | 62 | 19 | 0 | The navigation (a tab bar at the bottom, and a menu for all other screens), the plan (a calendar of money tasks, the tab "Next Steps"), the check-in b... |
| 124 | `account/cloud.js` | 572 | 23 | 0 | 0 | The game saves itself to the account of the player |
| 125 | `screens/ux.js` | 947 | 43 | 7 | 0 | The interface rules for a new player: five plain tabs, one clear title on each screen, Guess / Close / Exact, a Back button that works, and Undo in th... |
| 126 | `core/metrics.js` | 1,910 | 27 | 8 | 0 | Key numbers. Each ratio that this game can calculate, in plain words: the value, the rule of thumb and its source, what moves the value, and if the pl... |
| 127 | `features/debts.js` | 403 | 17 | 5 | 0 | The debt picture by taps (rate, monthly payment, card limit, how much the debt troubles the player), then three payoff plans side by side |
| 128 | `features/import.js` | 377 | 10 | 9 | 0 | Fill in the spending from a bank or card statement file |
| 129 | `features/compare.js` | 200 | 11 | 5 | 0 | Side by side. Screen 1: the plan as it is, next to one or two moves, with the same month-by-month simulation (goalSim) as the other screens |
| 130 | `features/quick.js` | 531 | 14 | 1 | 0 | Quick math. Small what-if questions: does this car fit, how much home fits, what one dollar becomes, and (run Not built, Part 2) a HYSA switch, all at... |
| 131 | `features/reveal.js` | 269 | 8 | 1 | 0 | Meet your character. Six cards, one tap each, change the numbers into a person: chapter, era, who the player is with money, the strongest number, and ... |
| 132 | `features/moneylog.js` | 249 | 11 | 4 | 0 | Two tools. (1) The money log: all logged entries by month, read-only, with a copy as plain text |
| 133 | `features/drills.js` | 485 | 13 | 8 | 0 | Three tools for hard days. (1) Money fire drills: a money fear, calculated on the numbers of the player, then one small action |
| 134 | `features/tour.js` | 202 | 8 | 1 | 0 | The guided tour (run CC-1, item 17, Nov 27 2026) |
| 135 | `features/gig.js` | 907 | 43 | 9 | 0 | Work for yourself. For income with no tax taken out |
| 136 | `features/know.js` | 204 | 10 | 4 | 0 | What you already know. Five letters, D.A.I.T.E |
| 137 | `features/fair.js` | 296 | 13 | 5 | 0 | Share costs fairly. For two or more persons: five ways to divide the shared costs, side by side |
| 138 | `features/values.js` | 396 | 16 | 5 | 0 | Is my money going where I want? Three steps, all taps (UX pass, item 28): rank what matters (tap in order, or drag), a "Not important to me" pile and ... |
| 139 | `features/missions.js` | 361 | 12 | 3 | 0 | The mission board. The same next steps, shown as missions: why now, how long, the reward, and what it opens |
| 140 | `features/connect.js` | 427 | 19 | 9 | 0 | How it all connects. (1) Links between the 50 skill tracks: what a track works best after, and what it opens, each with the reason |
| 141 | `features/house.js` | 521 | 15 | 8 | 0 | Our household. For a household that is not one person or one married couple |
| 142 | `features/back.js` | 283 | 14 | 2 | 0 | The welcome-back card. On the first look of a new day, one slim row on Home shows what the player did last time, what moved, and where to continue |
| 143 | `features/lever.js` | 570 | 15 | 6 | 0 | Which lever matters most. Six levers (Earn, Spend, Protect, Grow, Stretch, Keep), each with a price in dollars a year on the numbers of the player |
| 144 | `features/mult.js` | 426 | 13 | 8 | 0 | The multipliers board. Each multiplier (a match at work, card rewards, bank bonuses, buying ahead, a tax-favored account, a health savings account) ha... |
| 145 | `data/askwords.js` | 97 | 0 | 0 | 0 | The words of "one small question at a time": for each money area, the question, what it means, why the game asks, and where to look (ASK); and the pla... |
| 146 | `features/ask.js` | 397 | 10 | 3 | 0 | One small question at a time, for "Make your numbers real" |
| 147 | `features/alloc.js` | 236 | 9 | 2 | 0 | Keep the first guess for each money area, and show how much of the guess is placed in real lines and how much is not placed yet |
| 148 | `features/session.js` | 167 | 3 | 3 | 0 | Make a first coaching session fast |
| 149 | `features/ask2.js` | 389 | 9 | 4 | 0 | The same pattern as ask.js for three more places: the details of one debt, the questions of Key numbers, and the questions about the job match and the... |
| 150 | `features/sign.js` | 250 | 5 | 2 | 0 | Before you sign. The true cost of a new loan, asked one small question at a time, then shown in the terms of the player |
| 151 | `features/owed.js` | 130 | 4 | 2 | 0 | What each debt costs you: the interest in dollars, and the same amount as months of living costs |
| 152 | `features/study.js` | 721 | 19 | 4 | 0 | Student loan plans, side by side |
| 153 | `features/together.js` | 215 | 7 | 3 | 0 | The Money Chart for more than two persons: the player, their person, up to four more persons who answer the same 10 statements on this phone, and othe... |
| 154 | `features/people.js` | 319 | 7 | 3 | 0 | Your people, one layer at a time |
| 155 | `features/fold.js` | 65 | 4 | 1 | 0 | One list on Next Steps. The mission board and the older card "Ready to plan" showed the same steps |
| 156 | `screens/nav.js` | 494 | 13 | 1 | 0 | The same four things on each sheet: Back (one screen back), Forward, Close, and an "i" with two sentences about the screen |
| 157 | `features/home.js` | 140 | 4 | 0 | 0 | Put the game on the home screen of the phone or the laptop (website only) |
| 158 | `screens/tidy.js` | 190 | 10 | 2 | 0 | Repairs from the usability audit, for all screens at one time |
| 159 | `account/addon.js` | 663 | 31 | 5 | 0 | Add-ons, part 2 of 2. At sign-in the game asks the account which add-ons are on |
| 160 | `features/fork.js` | 603 | 20 | 12 | 0 | Fork Theory. A fork is a thing that troubles the player now |
| 161 | `features/csp.js` | 731 | 25 | 12 | 0 | Two views of one month of money |
| 162 | `features/ideas.js` | 1,120 | 21 | 5 | 0 | Famous money ideas, the frame and ideas 1 to 8 |
| 163 | `features/ideas2.js` | 777 | 2 | 2 | 0 | Famous money ideas 9 to 16. The same frame and rules as ideas.js |
| 164 | `features/ideas3.js` | 1,109 | 1 | 1 | 0 | Famous money ideas 17 to 33: retirement, investing, earning |
| 165 | `features/ideas4.js` | 1,011 | 2 | 3 | 0 | Famous money ideas 34 to 45: spending, deals, real estate |
| 166 | `features/ideas5.js` | 1,309 | 2 | 0 | 0 | Famous money ideas 46 to 63: mindset, time, family and giving |
| 167 | `features/roof.js` | 273 | 7 | 1 | 0 | One list of the famous money ideas that are built in this game |
| 168 | `features/ideasz.js` | 338 | 7 | 3 | 0 | The last file of the famous money ideas: the glossary of each idea, which ideas fit the player now, and the block on Next Steps |
| 169 | `features/dep.js` | 257 | 11 | 2 | 0 | What depends on what. Some short chains show how one number feeds the next number |
| 170 | `features/eras.js` | 1,071 | 25 | 6 | 0 | Steps for the later eras, and the account recommendation |
| 171 | `features/testkit.js` | 398 | 13 | 8 | 0 | Test with a friend. A think-aloud usability test: one person tries three tasks, and the coach records how each task went with one tap |
| 172 | `features/thinkaloud.js` | 410 | 21 | 3 | 0 | Think-aloud test mode, the tester drives |
| 173 | `features/kit.js` | 284 | 24 | 7 | 0 | The shared parts of the plan screens (the two paths, the odds, the simulators and the other screens of the Plan batch) |
| 174 | `features/oneq.js` | 313 | 13 | 2 | 0 | One small question at a time, for each screen that needs a few answers |
| 175 | `features/profit.js` | 236 | 12 | 2 | 0 | The profit engine of a one-person business, the tab "Profit" of "Working for yourself" |
| 176 | `features/gigasks.js` | 362 | 5 | 0 | 0 | The small questions of "Working for yourself", one at a time (oneq.js): which income arrives with no taxes taken out, how much to set aside, last year... |
| 177 | `features/smallasks.js` | 503 | 19 | 0 | 0 | The small questions of three entries, one at a time: Log money (what came in, what went out, a debt payment, a move), a schedule (something that repea... |
| 178 | `features/assume.js` | 240 | 8 | 2 | 0 | Assumptions (run CC-1, item 14, Nov 27 2026) |
| 179 | `features/cofill.js` | 276 | 14 | 6 | 0 | Done-for-you setup (run CC-1, item 16, Nov 27 2026) |
| 180 | `features/retire.js` | 574 | 24 | 0 | 0 | The one adapter to the retirement engine of Zack Williams (vendor/retire-engine.js, MIT license) |
| 181 | `features/taxview.js` | 380 | 7 | 3 | 0 | The tax view. From pay before taxes, the filing status, the state and the pre-tax contributions: the top federal bracket, the average rate (federal pl... |
| 182 | `features/citytax.js` | 153 | 7 | 0 | 0 | City income tax in the tax view (batch SLAM-GAME-ALL-1, group 3) |
| 183 | `features/odds.js` | 460 | 13 | 4 | 0 | Retirement odds. Two answers in plain words: "X out of 100 random markets work" (the Monte Carlo of the retirement engine of Zack Williams, through fe... |
| 184 | `features/cover.js` | 455 | 7 | 1 | 0 | Insurance needs. In place of the yes / no checks, each kind of cover gets a needs calculation, the gap in dollars, and one next step: disability (abou... |
| 185 | `features/mix.js` | 657 | 10 | 0 | 0 | Investment mix and fees, by taps for each investment account: what is inside, and a fee preset, plus an advisor fee |
| 186 | `features/slept.js` | 117 | 5 | 1 | 0 | While you slept. What the invested money of the player earned per hour, per day, per month and per year, at the return of the plan, next to the real h... |
| 187 | `features/coast.js` | 428 | 13 | 5 | 0 | Two things about freedom. (1) The FI ratio on Key numbers: what the investments can pay each month, next to what the player spends each month |
| 188 | `features/sim.js` | 447 | 20 | 0 | 0 | The simulator engine. One decision with 2 to 4 options |
| 189 | `features/sims/rentbuy.js` | 398 | 5 | 0 | 0 | Simulator 1: rent or buy. The bank's payment first (principal and interest) |
| 190 | `features/sims/mortgage.js` | 143 | 2 | 0 | 0 | Simulator 2: pay off the mortgage early, or invest the same money |
| 191 | `features/sims/debt.js` | 107 | 1 | 0 | 0 | Simulator 3: pay extra on a debt, or invest the extra, by the rate of the debt |
| 192 | `features/sims/car.js` | 166 | 1 | 0 | 0 | Simulator 4: the car. Keep the car you have, buy a used car, buy a new car, or lease |
| 193 | `features/sims/roth.js` | 120 | 1 | 0 | 0 | Simulator 5: pre-tax or Roth for this year's money |
| 194 | `features/sims/job.js` | 128 | 1 | 0 | 0 | Simulator 6: a new job or a raise, or staying |
| 195 | `features/sims/break.js` | 120 | 1 | 0 | 0 | Simulator 7: take a break (a sabbatical or a mini-retirement) |
| 196 | `features/sims/side.js` | 125 | 2 | 0 | 0 | Simulator 8: side income. Hours a week, the rate, and the tax to set aside (the same set-aside idea as "Work for yourself", gig.js) |
| 197 | `features/sims/kid.js` | 117 | 1 | 0 | 0 | Simulator 9: have a kid or add a dependent |
| 198 | `features/sims/city.js` | 128 | 2 | 0 | 0 | Simulator 10: move to a cheaper or a pricier city |
| 199 | `features/sims/spend.js` | 102 | 2 | 0 | 0 | Simulator 11: a big one-time spend (a wedding, a trip, a gift) |
| 200 | `features/sims/stop.js` | 171 | 2 | 0 | 0 | Simulator 12: stop working earlier or later, by year, and when to claim Social Security (62, 67 or 70) |
| 201 | `features/paths.js` | 671 | 14 | 3 | 0 | Two paths. Two full plans from the same profile, side by side, and a third that blends them |
| 202 | `features/plan.js` | 349 | 6 | 4 | 0 | The plan summary. One screen with the 7 steps of the CFP Board's financial planning process as rows (your situation, your goals, where you are headed,... |
| 203 | `features/ask3.js` | 357 | 12 | 3 | 0 | The Ask front door. One row on Home under the top numbers with four big buttons |
| 204 | `features/okay.js` | 214 | 9 | 5 | 0 | The question "Am I okay?" and its first answer |
| 205 | `features/quota.js` | 234 | 11 | 4 | 0 | Extras for people who love spreadsheets |
| 206 | `data/takeout2026.js` | 122 | 0 | 0 | 0 | Data only. The reference numbers for "Taking money out" (features/takeout.js): the rules for reaching retirement money before age 59 and a half, and t... |
| 207 | `features/takeout.js` | 1,026 | 22 | 0 | 0 | Taking money out. Four answers on one sheet, each from the numbers the game already has, and a fifth tab, "Compare the ways" (features/ways.js) |
| 208 | `features/ways.js` | 536 | 21 | 2 | 0 | Compare the ways. The same plan (the money, the spending, the stop age, Social Security) through each way to take money out: the 4% rule and its setti... |
| 209 | `features/ages.js` | 185 | 7 | 0 | 0 | Two ages, for each person. (1) Work optional: the age when the invested money is enough to live on (the freedom date of the plan) |
| 210 | `features/stress.js` | 282 | 6 | 1 | 0 | The stress test. One result from two tests of the same plan: the replay of each real start year of US market history, and the 1,000 random markets of ... |
| 211 | `features/blocks.js` | 319 | 7 | 1 | 0 | Life event blocks that the player stacks: a home, a car, a child, a job change, a sabbatical, a move |
| 212 | `features/windfall.js` | 439 | 7 | 2 | 0 | The windfall. What to do with a bonus, a gift, a tax refund or other extra money |
| 213 | `data/health2026.js` | 25 | 0 | 0 | 0 | Data only. What health cover costs in 2026 with no job, for the quit fund countdown (features/countdown.js) |
| 214 | `features/countdown.js` | 508 | 14 | 1 | 0 | Countdowns. One countdown type for each goal on My Goals: a target amount, what is saved for it, and a monthly amount or a date |
| 215 | `features/offers.js` | 265 | 5 | 1 | 0 | Two job offers side by side. For each offer: the take-home pay from the tax tables, the match, the stock, less the health premiums and the commute |
| 216 | `features/career.js` | 695 | 16 | 2 | 0 | Career and education. Five tabs on one screen: (1) Pays back: what a course or a degree costs with the time it takes, the raise after tax, the payback... |
| 217 | `features/trip.js` | 520 | 10 | 2 | 0 | Trips and the journey. Four tabs on one screen: (1) The trip: flights, lodging a night, the days away, food a day, the card's fee on other currencies,... |
| 218 | `features/family.js` | 516 | 11 | 0 | 0 | Family money (run Not built, groups 1 to 5, Part 8) |
| 219 | `features/nextacct.js` | 302 | 5 | 1 | 0 | Which account next, up to each limit |
| 220 | `features/ledger.js` | 392 | 9 | 1 | 0 | The giant ledger and the three statements |
| 221 | `data/cardtemplate.js` | 307 | 8 | 0 | 0 | The template of one card of the card library |
| 222 | `data/cards2026.js` | 6,547 | 0 | 24 | 0 | Data only. The card library of the card vault (features/vault.js): 93 cards at 12 US banks |
| 223 | `features/vault.js` | 1,479 | 43 | 11 | 0 | The card vault ("Is this card right for me?" of the Slam web app, in the game) |
| 224 | `features/element.js` | 350 | 9 | 5 | 0 | The character reveal after setup, in place of the card "Your character is ready" |
| 225 | `features/xray.js` | 281 | 4 | 2 | 0 | The product X-ray. One money product that the player pays into each month (insurance that also saves, or an investment with fees), next to the common ... |
| 226 | `features/invest.js` | 265 | 8 | 2 | 0 | Investing, two sheets (run Finish everything partly built, Part 13) |
| 227 | `features/transit.js` | 503 | 11 | 9 | 0 | Life Transitions: "Break in case of emergency", on My Goals |
| 228 | `features/nets.js` | 259 | 9 | 3 | 0 | Safety nets (run Finish everything partly built, Part 15) |
| 229 | `data/kidlessons.js` | 345 | 0 | 0 | 0 | Data only. The lessons of Kids mode (features/kids.js): 20 short lessons for a student in a high school personal finance class, and 12 daily lessons f... |
| 230 | `features/kids.js` | 264 | 11 | 6 | 0 | Kids mode: "Help your kid stress less about money" |
| 231 | `data/metros.js` | 327 | 0 | 0 | 0 | Data only. Rough housing numbers for 29 US areas and one typical US metro, for the moves that need an area (features/strat.js) |
| 232 | `data/strategies.js` | 1,139 | 5 | 4 | 0 | The strategies of "Moves to try" (features/strat.js) |
| 233 | `features/strat.js` | 916 | 41 | 11 | 0 | The Strategy Engine: "Moves to try" |
| 234 | `account/roles.js` | 224 | 16 | 2 | 0 | Roles and hats. One login has up to three hats: Player (the game), Coach (coach.html) and Admin (admin.html) |
| 235 | `account/layout.js` | 101 | 6 | 0 | 0 | Read the live layout that the owner published in the admin app (SLAM Admin), and use it |
| 236 | `features/stars.js` | 767 | 36 | 3 | 0 | The Galaxy. A second view of the 50 skill tracks: 50 spiral arms (constellations) from "You" in the middle out to the FI ring, 750 stars, one star for... |
| 237 | `features/exletter.js` | 162 | 5 | 0 | 0 | One exercise: Letter from your calm self |
| 238 | `features/recalc.js` | 403 | 13 | 9 | 0 | Recalculating. When the real numbers move a date of the plan, one calm card shows the old date, the new date and the one next turn |
| 239 | `features/audit.js` | 258 | 5 | 3 | 0 | The Mistake audit. It is optional |
| 240 | `features/quizzes.js` | 438 | 20 | 6 | 0 | Quizzes. One sheet draws each quiz skin from its definition: the first screen, one question for each tap, and one result card (a title, two or three l... |
| 241 | `features/sins.js` | 601 | 30 | 9 | 0 | The money sins read. The quiz (the sins skin of Quizzes) is the first of four sources |
| 242 | `features/rings.js` | 130 | 8 | 1 | 0 | The Rings theme (run "Money sins", Part 3): dark comedy in a cheeky hell with seven rings, one original ruler for each money sin |
| 243 | `features/quest.js` | 798 | 29 | 8 | 0 | Quest mode (run Not built, groups 1 to 5, Part 10a) |
| 244 | `features/peers.js` | 231 | 8 | 1 | 0 | You and people like you (run Finish everything partly built, Part 9) |
| 245 | `data/patchnotes.js` | 733 | 0 | 0 | 0 | The patch notes: what changed, in plain words, for the person who plays |
| 246 | `data/toollib.js` | 104 | 0 | 2 | 0 | Data only. The standalone tool pages of the web app (the pages at the top of the repository), for the menu group "Tool library" (Batch B, phase 5): th... |
| 247 | `features/founding.js` | 450 | 25 | 3 | 0 | Three small things for the soft launch |
| 248 | `features/mycards.js` | 790 | 30 | 5 | 0 | Credit cards as a list of cards, not one balance |
| 249 | `features/tally.js` | 175 | 8 | 3 | 0 | The dashboard of My Money in the Tally look (UX pass, items 24 to 27): the four key tiles at the top, the big three and where the money goes as the tw... |
| 250 | `features/look.js` | 640 | 27 | 2 | 0 | The showcase screens of the dashboard look (DESIGN.md, "Reference: Tally"), built from the kit in screens/dash.js: the stat row of Home; the stat row,... |
| 251 | `features/spiral.js` | 800 | 34 | 8 | 0 | Setup as a spiral of five rounds, in the order of the letters D, A, I, T, E (features/know.js: Debts, Assets, Income, Taxes, Expenses) |
| 252 | `features/amounts.js` | 1,407 | 32 | 5 | 0 | The amounts inside the setup rounds (UX pass, phase 4) |
| 253 | `features/jobs.js` | 557 | 25 | 9 | 0 | The Job of Existing (run JOE-1) |
| 254 | `features/goalwire.js` | 600 | 16 | 3 | 0 | The Job of Existing, feature 4: a goal, its account and its automatic deposit, in one move of three taps |
| 255 | `features/careq.js` | 384 | 14 | 2 | 0 | The Job of Existing, feature 5: the quests of the Health Care Admin and the Insurance Coordinator |
| 256 | `features/rolemap.js` | 385 | 13 | 3 | 0 | The Job of Existing (run JOE-1), feature 6: the household role map, "Who carries what" |
| 257 | `features/canon.js` | 973 | 13 | 4 | 0 | Eli's frameworks and the canon (run "Not built, groups 1 to 5", Part 4) |
| 258 | `features/enough.js` | 355 | 10 | 1 | 0 | Lifestyle creep and enough (run Not built, groups 1 to 5, Part 3) |
| 259 | `features/meters.js` | 692 | 23 | 3 | 0 | The canon rows that were partly built (run Finish everything partly built, Part 21), each on the player's own numbers: the F-You money meter (JL Colli... |
| 260 | `features/exercises.js` | 216 | 6 | 0 | 0 | Money exercises (run Finish everything partly built, Part 7, Money psychology) |
| 261 | `features/joy.js` | 489 | 8 | 2 | 0 | Joy and enough (run Finish everything partly built, Part 8) |
| 262 | `features/giving.js` | 560 | 9 | 3 | 0 | Giving (run Finish everything partly built, Part 16) |
| 263 | `features/benefits.js` | 620 | 11 | 3 | 0 | Benefits and health (run Finish everything partly built, Part 10) |
| 264 | `features/cliffmap.js` | 423 | 10 | 1 | 0 | The benefits cliff map (batch SLAM-GAME-ALL-1, group 2) |
| 265 | `features/ratios.js` | 297 | 7 | 2 | 0 | Ratios on Key numbers (run Not built, groups 1 to 5, Part 9) |
| 266 | `features/cjcheck.js` | 287 | 11 | 3 | 0 | The Confidence and Joy check (run CC-1, item 18, Nov 28 2026), and what it adds to Your year (item 19) |
| 267 | `features/graduate.js` | 109 | 2 | 2 | 0 | The Graduate page (run CC-1, item 20, Nov 28 2026): the three kinds of professional a player may need after the game: a CPA, an estate attorney, a fee... |
| 268 | `features/paysitself.js` | 293 | 11 | 5 | 0 | "Pays for itself", for a coach only (run CC-1, item 21, Nov 28 2026) |
| 269 | `features/hard.js` | 541 | 15 | 5 | 0 | Hard moments (run Not built, groups 1 to 5, Part 7) |
| 270 | `features/estate.js` | 495 | 8 | 5 | 0 | Estate and marriage (run Finish everything partly built, Part 11) |
| 271 | `features/life.js` | 563 | 25 | 6 | 0 | Five play parts (run Not built, groups 1 to 5, Part 10b) |
| 272 | `features/hunt.js` | 331 | 8 | 4 | 0 | Two games on real rules (run Not built, groups 1 to 5, Part 10b) |
| 273 | `features/feel.js` | 532 | 15 | 4 | 0 | Game feel (run Finish everything partly built, Part 20) |
| 274 | `features/erain.js` | 336 | 18 | 0 | 0 | The 60-second demo "Find your era" (era/index.html, run CC-1, item 7, Nov 27 2026), and the way its answers come into the game |
| 275 | `features/guild.js` | 276 | 12 | 4 | 0 | People, inside the profiles of this game (run Not built, groups 1 to 5, Part 10b) |
| 276 | `features/guildfar.js` | 356 | 10 | 6 | 0 | The screens of a guild whose people are on their own phones: make one, join with a code, pick what the others may see (the four switches), the monthly... |
| 277 | `features/hhold.js` | 826 | 27 | 7 | 0 | Households together (run Finish everything partly built, Part 12) |
| 278 | `features/lockset.js` | 153 | 1 | 2 | 0 | The settings sheet of App lock and passkeys (run Not built, groups 1 to 5, Part 10b): set a PIN by taps (twice, to be sure), add this device's own loc... |
| 279 | `features/results.js` | 644 | 23 | 6 | 0 | Results first (run Results-first Home, items 1 and 2, from Eli's playtest: "I'm giving a ton of data but getting nothing back") |
| 280 | `features/cbguide.js` | 429 | 15 | 0 | 0 | What it is / What it could be, run 14 (Nov 27 2026): the parts that make each screen of the flow easy to follow |
| 281 | `features/couldbe.js` | 2,307 | 82 | 11 | 0 | What it is / What it could be (run A, Nov 27 2026): the one opening of a new player |
| 282 | `features/wants.js` | 185 | 9 | 1 | 0 | What you want (run SLAM-ONBOARD-1, Nov 27 2026): the first screen of a new player, before the four questions of What it is / What it could be |
| 283 | `features/hello.js` | 192 | 9 | 5 | 0 | Two asks around the first number (Nov 29 2026, the owner: "why isn't it asking for a name and email and other demographic questions") |
| 284 | `features/track.js` | 319 | 20 | 0 | 0 | One track from Start to a Close plan (Dec 1 2026, the owner: "focus on the one thing that needs to be completed") |
| 285 | `features/cbtax.js` | 534 | 12 | 12 | 0 | What it is / What it could be, Batch B phase 2a (Nov 27 2026): the way "Pay less tax on the way out" |
| 286 | `features/cbflex.js` | 326 | 9 | 5 | 0 | What it is / What it could be, Batch B phase 2b (Nov 27 2026): the way "Bend your spending when markets fall" |
| 287 | `features/cblater.js` | 308 | 8 | 3 | 0 | What it is / What it could be, Batch B phase 2c (Nov 27 2026): the way "Money that shows up later" |
| 288 | `features/cbhome.js` | 555 | 14 | 2 | 0 | What it is / What it could be, the way "Money that shows up later" (Dec 27 2026): the value of the home itself |
| 289 | `features/cbmoves.js` | 275 | 6 | 1 | 0 | What it is / What it could be, Batch B phase 2d (Nov 27 2026): the accumulation stack, the ways to get to the number sooner |
| 290 | `features/cbyesbut.js` | 573 | 14 | 8 | 0 | What it is / What it could be, Batch B phase 3 (Nov 27 2026): the "Yes, but" card |
| 291 | `features/cbstack.js` | 204 | 4 | 7 | 0 | What it is / What it could be, Batch B phases 2e and 2f (Nov 27 2026): the stack |
| 292 | `features/cbreveal.js` | 695 | 21 | 16 | 0 | What it is / What it could be, Batch B, phase 4 (Nov 27 2026): the reveal, the card to share, Home, and the day after |
| 293 | `features/starter.js` | 447 | 14 | 3 | 0 | Starter situations (run CC-1, item 10, Nov 27 2026): ten starting points for a new player, each one tap |
| 294 | `features/waitq.js` | 193 | 9 | 0 | 0 | Questions that can wait (run CC-1, item 9, Nov 27 2026) |
| 295 | `features/firstweek.js` | 327 | 17 | 2 | 0 | A calmer first week (Batch B, phase 5, Nov 27 2026) |
| 296 | `features/receipt.js` | 280 | 13 | 2 | 0 | Action receipts and cliffhangers (run Results-first Home, item 3) |
| 297 | `features/fewer.js` | 335 | 20 | 3 | 0 | Asking fewer questions (run Finish everything partly built, Part 17) |
| 298 | `features/lifemap.js` | 319 | 12 | 7 | 0 | The life tech tree (run Results-first Home, item 4) |
| 299 | `features/lifeline.js` | 852 | 18 | 5 | 0 | Your life timeline (run FIRE statuses and the life timeline, Part 2, Eli, 2026-11-27): "a life simulator timeline with different important milestones" |
| 300 | `features/book.js` | 632 | 20 | 4 | 0 | The spreadsheet of the plan. Each number of the Plan batch, with its formula, in one table that the player can copy into Google Sheets or Excel, or sa... |
| 301 | `features/questlog.js` | 572 | 31 | 8 | 0 | The Quest Log ("Where am I"). One button, on every tab and on every sheet, opens one sheet that shows where the player is: a Continue card (back to wh... |
| 302 | `features/fbreport.js` | 266 | 18 | 1 | 0 | Report a bug or idea, from each screen |
| 303 | `features/gigapps.js` | 480 | 14 | 1 | 0 | Platform P&L: your apps, side by side (run SLAM-GAME-ALL-1, order item 2) |
| 304 | `features/firedash.js` | 453 | 22 | 11 | 0 | Three screens that came from the web app (run SLAM-GAME-ALL-1, order item 2): the FIRE dashboard (one row for each year to the last year of the plan),... |
| 305 | `features/levels.js` | 396 | 15 | 6 | 0 | The levels of the web app, in the game (run SLAM-GAME-ALL-1, order item 2) |
| 306 | `features/papers.js` | 569 | 23 | 4 | 0 | Read my papers: a pay stub, a W-2, a tax return (run SLAM-GAME-ALL-1, order item 2) |
| 307 | `features/worry.js` | 164 | 6 | 1 | 0 | Start from one worry (run SLAM-GAME-ALL-1, order item 2) |
| 308 | `features/twophones.js` | 439 | 13 | 8 | 0 | The screen of "One plan, two phones": each person signs in to their own account, and both change the same plan |
| 309 | `features/range.js` | 263 | 15 | 2 | 0 | Best case, likely, worst case on any plan (run SLAM-GAME-ALL-1, order item 3) |
| 310 | `features/tradeoff.js` | 240 | 8 | 5 | 0 | The trade-off board (run SLAM-GAME-ALL-1, order item 3) |
| 311 | `features/unlearn.js` | 230 | 7 | 5 | 0 | Advice that fits you now, and advice to unlearn (run SLAM-GAME-ALL-1, order item 3) |
| 312 | `features/guesses.js` | 288 | 11 | 8 | 0 | Risk guesses you write down, checked later: luck or skill (run SLAM-GAME-ALL-1, order item 3) |
| 313 | `features/catch.js` | 335 | 4 | 1 | 0 | Catch cards: the risk behind chasing extra return (run SLAM-GAME-ALL-1, order item 3) |
| 314 | `features/chains.js` | 542 | 13 | 6 | 0 | Tax-path chains: one move that opens the next (run SLAM-GAME-ALL-1, order item 3) |
| 315 | `features/prolib.js` | 707 | 12 | 13 | 0 | The strategy library (run SLAM-GAME-ALL-1, order item 7): the bigger tax and account strategies that a planner knows, one card each: what it is, who i... |
| 316 | `features/ownowe.js` | 167 | 6 | 1 | 0 | What you own next to what you owe, as one picture (run SLAM-GAME-ALL-1, group 4) |
| 317 | `features/placescore.js` | 226 | 10 | 2 | 0 | Each place your money sits, 1 to 5 on safety, access and taxes (run SLAM-GAME-ALL-1, group 3) |
| 318 | `features/mathcheck.js` | 317 | 7 | 3 | 0 | A second engine checks the math inside the game (run SLAM-GAME-ALL-1, group 3) |
| 319 | `features/arrange.js` | 205 | 10 | 3 | 0 | A dashboard you can rearrange, with modes for who you are (run SLAM-GAME-ALL-1, order item 4) |
| 320 | `features/weather.js` | 243 | 9 | 4 | 0 | Money weather: how it feels, Clear to Storm (run SLAM-GAME-ALL-1, order item 4) |
| 321 | `features/shapes.js` | 226 | 8 | 4 | 0 | One number shown as a thermometer, a bucket or a bar (run SLAM-GAME-ALL-1, order item 4) |
| 322 | `features/pyramid.js` | 186 | 7 | 2 | 0 | Needs first: the life pyramid lens (run SLAM-GAME-ALL-1, order item 4) |
| 323 | `features/wins.js` | 268 | 7 | 2 | 0 | Small wins: the under-$100 fixes, batched (run SLAM-GAME-ALL-1, order item 4) |
| 324 | `features/agenda.js` | 298 | 7 | 2 | 0 | A coach's session agenda and checklist (run SLAM-GAME-ALL-1, order item 5) |
| 325 | `features/wipboard.js` | 218 | 10 | 3 | 0 | The card board (run SLAM-GAME-ALL-1, order item 5): the player's Next Steps as cards in four columns (To do, In play, Waiting on someone, Done), with ... |
| 326 | `features/built.js` | 2,498 | 4 | 75 | 0 | What's built. One list of all features of this game: built, partly built, or not built |

"Hidden errors" is the number of `catch` blocks that are empty. An empty block drops the error with no record.

## 2. Replaced functions

A replaced function is a function that a later file puts a new function in the place of. Before 2026-11-22 the game had 61 of these, in 113 places. Now each base function calls its parts by name. The target for this table is: no rows.

No rows: no function is replaced.

### Functions with two declarations

When two top-level functions have the same name, the one that the browser loads last wins, and the other one never runs. This is a defect each time. The target is: no rows.

No rows.

### Actions (ACT) that are set in more than one place

`ACT[name]` runs when the player taps a button with `data-a="name"`. 35 of 1277 actions are set in more than one place. The last place wins. Most later places keep the earlier action, call it, and add to it. To read one action, read all places in its row, in order.

| Action | Set in (load order) | Places |
|--------|---------------------|-------:|
| `metric` | `core/metrics.js`, `features/ask2.js`, `features/csp.js`, `features/roof.js` | 4 |
| `set` | `screens/ui-actions.js`, `screens/ui-wins.js`, `screens/ui-livefixes.js`, `screens/smart.js` | 4 |
| `fsave` | `screens/ui-routines.js`, `screens/ui-panels.js`, `features/gig.js` | 3 |
| `plock` | `screens/ui-actions-forms.js`, `screens/ui-wins.js`, `screens/ui-panels.js` | 3 |
| `pmoved` | `screens/ui-wins.js`, `screens/ui-panels.js`, `screens/ui-machine.js` | 3 |
| `skilldone` | `screens/ui-actions.js`, `screens/ui-wins.js`, `features/connect.js` | 3 |
| `agedec` | `screens/ui-actions.js`, `screens/smart.js` | 2 |
| `backup` | `screens/ui-actions.js`, `account/cloud.js` | 2 |
| `creditsave` | `screens/ui-actions-forms.js`, `screens/ui-livefixes.js` | 2 |
| `dbset` | `features/debts.js`, `features/ask2.js` | 2 |
| `dreveal` | `screens/ui-actions-forms.js`, `screens/ui-wins.js` | 2 |
| `dsave` | `screens/ui-actions-forms.js`, `features/fork.js` | 2 |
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
