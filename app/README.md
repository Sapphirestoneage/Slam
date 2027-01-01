# The SLAM app: start here

The SLAM app asks a person about their money with taps, then shows a plan: where they stand, the next 3 moves with
dates, and the path to work being optional. It runs in a browser. It has no build step and no framework.

Live site: https://play.stresslessaboutmoney.com/app/

This page is for a developer who is new to the code. Read sections 1 to 4 first. They take ten minutes.

## 1. Run it

From the top folder of the repository:

```
python3 -m http.server 8000
```

Open http://localhost:8000/app/. Your answers stay in that browser. Sign-in needs the internet; the rest does not.

## 2. Test it, format it, stamp it

```
npm install            # one time: gets the formatter
npm run format:app     # short lines, one style, then the version stamp (section 9)
npm run test:app       # the tests (about 175, under a minute)
npm run check:app      # the type check alone: a key of the plan that is misspelled or not in the dictionary
```

Run the last two before you commit. The tests also check the limits of section 9.

## 3. The five ideas the whole app is built on

1. **One plan object.** Everything a person told us is in one object, called `p` in the code. `js/store.js` keeps it,
   saves it, and gives Undo. Section 5 lists what is in it.
2. **Questions are data.** `data/questions.json` is the list of questions. `js/flow.js` reads it and decides which
   question comes next. To add a question you edit the data file, not a screen.
3. **Math is apart from screens.** Files in `js/math/` take the plan and return numbers and words. They never touch
   the page. Files in `js/screens/` show what the math returns. They never calculate.
4. **Every number can show its math.** A math function returns `{ v, how }`: the value, and one sentence that says
   how it was worked out. The screens show `how` under "Show the math".
5. **Screens are built with one helper, `h`, and a few ready pieces.** `h('p', { class: 'muted' }, 'Hello')` makes `<p class="muted">Hello</p>`.
   The first part is the tag, the second its attributes, the rest what goes inside. `js/ui.js` has it, with the
   button, the chip and the other parts every screen uses. `js/parts.js` has the frame of a page and a card with its
   title: start a new screen with `page(root, go, { title, kind }, ...)`.

## 4. What happens when someone taps

1. The address changes, for example to `#/q/age` or `#/plan`.
2. `js/main.js` reads the address, fetches that screen's file if this is its first use, and draws it (`render`).
3. The screen reads the plan with `store.get()`, asks the math for numbers, and draws.
4. A tap that changes an answer calls `store.change(...)` or `store.answer(...)`. The store saves the plan in the
   browser at once, and to the account a second later if the person is signed in.
5. The screen calls `go('...')` to move on, and step 1 starts again.

## 5. The plan object (`p`)

Everything the app knows about one household is one object, the plan. Two files describe it, and a test keeps both
true to the code:

- **`PLAN.md`** is the dictionary to read: every key of the plan, what it holds, which files write it and which read
  it, then every answer (`p.a`) with its question. It is written by `node tools/app_plan.mjs`. Do not edit it by hand.
- **`js/types.js`** is the same dictionary for your editor. Type `p.` in a math file and it lists the keys, each with
  its description. A key that is misspelled, or not in the dictionary, gets a wavy line.

The parts you will meet most:

| Part | What it holds |
|------|---------------|
| `p.a` | The answers, by question id. `p.a.age`, `p.a.pay_amt`, `p.a.why`. |
| `p.st` | How sure each answer is: `rough`, `close`, `exact` or `skip`. |
| `p.debts`, `p.accounts` | The lists. Each line has `id`, `kind`, `bal` (the balance), and more when filled in. |
| `p.done` | Moves the person marked done or "doesn't apply". |
| `p.history` | One snapshot for each monthly check-in. |
| `p.months`, `p.seen` | What the bank files showed: each month's totals, and each place by month. |

**To add a key to the plan:** write it in `js/types.js` (name, type, one line on what it holds), use it, then run
`node tools/app_plan.mjs`. The tests fail when the code writes a key that the dictionary does not have.

## 6. The short names you will see

| Name | Meaning |
|------|---------|
| `p` | The plan (section 5). In a function given to `store.change`, `pp` is the plan being changed. |
| `q` | A changed copy of the plan, for a "what if". The saved plan is never touched. |
| `x` | One line of a list (a debt or an account), or the answers of one simulator. |
| `d` | One debt. |
| `h` | The helper that builds a piece of the page (section 3, idea 5). |
| `go` | Move to another screen: `go('plan')`. |
| `now` | Today's date. Passed in so a test can pick the day. |
| `v`, `how` | A value and the sentence that explains it (section 3, idea 4). |

## 7. Where things are

**Start and shared parts**

| File | What it does |
|------|--------------|
| `index.html` | The one page. It loads the styles and `js/main.js`, and names the files the first screen needs (the stamp tool writes that list). |
| `tokens.css` | The colors, corners and small text sizes, by name. Every other style sheet reads these. |
| `base.css` | The parts every screen is built from: buttons, chips, boxes to type in, pills, cards and tiles, lists, folds, bars, charts, the frame. |
| `screens.css` | Rules that belong to one screen, under the name of its file in `js/screens/`. |
| `shell.css` | What sits around every screen: the L (behind Menu on a phone, always there on the desk), the desk layout from 1100 wide, paper. |
| `js/main.js` | Starts the app and picks the screen for each address. A screen's file is fetched when it is first opened; the rest follow in the background. |
| `join/index.html` | The address a texted file link opens (`app/join?t=TOKEN`). It hands the token to the app's join screen. |
| `js/still.js` | The page holds still under your finger: a screen drawn again after a tap keeps its place, and a tap counts even when the list was drawn again before the finger was up. |
| `js/store.js` | The plan: read it, change it, save it, Undo and Redo. |
| `js/terms.js` | One glossary: turns the money terms in a line of text into taps that open the plain meaning. |
| `js/types.js` | The dictionary of the plan for the editor: every key, its type, what it holds. No code runs from it. |
| `js/flow.js` | Which question comes next, and the progress bar of rounds. Road 1 (from your head) is the way in and ends at the plan; road 2 (from your papers) waits behind it and still counts as open. |
| `js/ui.js` | The parts every screen uses: `h`, button, chip, the Menu button, the rail, the bar of the five places on a phone, toast. |
| `js/parts.js` | The pieces most screens are laid out with: `page` (the frame, the way back, the title), `panel` (a card with a title), `soft` and `fine` (quiet text), `inRow`, `chipRow`. |
| `js/places.js` | The five places (Today, My money, Plan, What if, Me) and which screen is in which. The bar, the menu and the rail are drawn from it. Also Back: to the screen a page was opened from, never into a question that already handed you back. |
| `js/auth.js` | Sign-in and saving to the account (Supabase). |
| `js/live.js` | On a live call: client mode and the bigger text, the save light and the queue of saves waiting for the connection, who else has the plan open (Supabase Realtime), the note after a new build. |
| `js/data.js` | Fetches each data file the first time a screen asks for it, and keeps it. |
| `js/chart.js` | One small line chart. |
| `js/lists.js` | Tap lists: banks, card names, rate chips. |
| `data/questions.json` | Every question, as data. |
| `data/sims.json` | Every simulator's title and inputs, as data. |
| `data/suggest.json` | The travel agent's suggestions: each with its conditions, the life areas it serves, a typical cost (a guess, with its source) and the kind of goal it becomes. |
| `data/advice.json` | Who each famous money rule was written for, by the rule's id in the game's list. SLAM's own reading. |
| `data/heartbeat.json` | Typical bumps by age for the Real life view of the life line: each row a guess, with the public table to check it against. |
| `data/history.json` | Each year's market return after inflation since 1871. Written by `node tools/app_reference.cjs`. |
| `data/places.json` | Words in a bank description and the spending group they point to. Written by the same tool. |

Two folders hold most of the app, and both are split by subject. `js/math/` takes the plan and returns numbers and
words; `js/screens/` shows them. To find something, pick the subject first, then the file.

| Subject | Math | Screens |
|------|------|------|
| **core** | The numbers everything else is built on: the rules, take-home, spending, debt, cash |  |
| **ask** |  | The front door and the questions |
| **today** | What to do next, the path, things to do, safe to spend, the check of old numbers | The first place: Today and the check-in |
| **money** | Bank files, the money log, accounts, joy per dollar | My money: the lists, statements, paycheck and taxes |
| **plan** | The one-page plan, dates, goals, ratios, the life view | Plan: the road, the one page, goals, after work |
| **retire** | The FI number and life after work stops |  |
| **tax** | Federal and state tax, the paycheck, the tax view |  |
| **whatif** | The simulators, the experiments, the decks of cards | What if, the decks, ratios, quizzes and cards |
| **docs** | Reading a paper or a picture of one | Bring your documents |
| **people** | Coach, client, links, the spreadsheet | Sharing, file links, a live call, a session |
| **me** |  | Me: account, profile, export, Learn |
| **shared** | Copies of the shared core: do not edit |  |

**Math, core** (`js/math/core/`): the numbers everything else is built on: the rules, take-home, spending, debt, cash

| File | What it works out |
|------|------|
| `js/math/core/rules.js` | Every assumption in one place, with its source. Change a number here and every screen follows. |
| `js/math/core/small.js` | Four small helpers the math files share: a result with its words, to the cent, the middle one, is it among the answers. |
| `js/math/core/device.js` | What stays on this device (the names of places from bank files) and what is saved to the account. |
| `js/math/core/picture.js` | Where you stand: take-home, spending, left over, net worth, cushion, big e. |
| `js/math/core/debt.js` | Debt payoff month by month, highest rate first, and the cash that can move to high-yield savings (restingCash). |
| `js/math/core/rough.js` | Typical numbers that stand in, greyed, until each answer is in. |
| `js/math/core/waits.js` | What still waits for a balance: a blank line is never counted as zero. `notCounted` names the blank debts and accounts, says a total as "at least", and says "needs N amounts" where a date would be. A month that is short comes first (`gapFirst`): `gapNote` is what After work stops and Random markets say then. |
| `js/math/core/edges.js` | The paths that are not the usual one: a student, living with family, supporting a parent, income that varies. |
| `js/math/core/flow.js` | Where the money goes each month, by account. The cash ladder (hub buffer, little e, big e: each dollar counted once) and how long cash lasts between jobs. |
| `js/math/core/guess.js` | A rough total and its lines: the guess stays the total until the lines fill it; lines over it win. A rough total of what is owed takes the kinds picked (typical balances, the mortgage takes what is left). The spending total split into its groups by typical shares that add up to it. A mortgage payment left out of Home (Home smaller than that payment can be) is asked about once and added there. |
| `js/math/core/income.js` | Income as a list of sources: what each brings in a month, which ones stop and when, the main work state. |
| `js/math/core/homes.js` | Home amounts to tap: $100,000 to $2,000,000, starting from the typical price where the person lives. |
| `js/math/core/ref.js` | This year's tax brackets and limits. Written by `node tools/app_reference.cjs`. Do not edit by hand. |
| `js/math/core/payref.js` | The paycheck and tax-view rules (how a W-4 is read, lines taken before tax, state programs, education credit, premium credit). Written by `node tools/app_payref.cjs` from `data/payroll-2026.json`. Do not edit by hand. |
| `js/math/core/fmt.js` | Words for numbers: `money(1200)` gives `$1,200`. |
| `js/math/core/ref2027.js` | Next year's figures, as far as they are published (standard deduction, brackets, credits, limits, the paycheck rules that change). Written by `node tools/app_reference.cjs`. Do not edit by hand. |

**Math, today** (`js/math/today/`): what to do next, the path, things to do, safe to spend, the check of old numbers

| File | What it works out |
|------|------|
| `js/math/today/five.js` | The five numbers beside the questions (left each month, cushion, high-interest debt, retirement number, net worth), each typical, rough, solid or waiting, and the graph that closes each part of the questions. |
| `js/math/today/path.js` | The SLAM path: the steps in order, and which one you are on. “Any job will do” and “Saving can stop” stand in the order this plan reaches them. |
| `js/math/today/today.js` | What Today and the Path screen show: the one-line answer, and each step's share, date or age. |
| `js/math/today/moves.js` | The next 3 moves, each with a date. |
| `js/math/today/checks.js` | The moves from the three quick checks at the start. "I don't know" becomes one thing to find out. |
| `js/math/today/focus.js` | The line that answers "What brought you here today?". |
| `js/math/today/gaps.js` | Things to do that come from a gap: tax nobody takes out, spending with no name on it, a move out that leaves the month short, life insurance and papers, money with no job. |
| `js/math/today/todo.js` | Things to do: the five sizes, the mix of quick and big, a date in words on each, what was set aside, and "Keep doing this". |
| `js/math/today/sharpen.js` | Which guesses to make exact first. |
| `js/math/today/safe.js` | Safe to spend: what is left in each spending category this month (from the money log and bank files), the one number for the plan page, what going over moves, and covering it from another category. |
| `js/math/today/progress.js` | One row a month from the check-in snapshots and the bank files: net worth, owed, in, out, kept, and how net worth moved. |
| `js/math/today/levels.js` | Your level, and the skills that fit your step. |
| `js/math/today/audit.js` | Is every number still current, and the rows of the Profile page. |
| `js/math/today/passes.js` | The end of each of the three passes: everything there is on one page, the guess at what is left each month, the homework, and where each pass stands. |
| `js/math/today/daily.js` | Today's two and the year in review: the days the person came by (read from the dates the plan already keeps), days in a row with no pressure in the words, the two most useful things to answer next, and the year's change for the deck `wrapped`. |
| `js/math/today/worth.js` | What a thing is worth in dollars: a thing to do (a year, once, what it protects, what a year of it grows to), the dollars that ride on a guess, and on each paper to gather. |

**Math, money** (`js/math/money/`): bank files, the money log, accounts, joy per dollar

| File | What it works out |
|------|------|
| `js/math/money/stuff.js` | The lines behind the "your stuff" tabs: money in, money out, what you have, and every main number with its math. |
| `js/math/money/accounts.js` | Pre-tax or Roth, and which account the next dollar goes to, by tax saved. |
| `js/math/money/actual.js` | Learning from bank files: monthly totals, bills that repeat, the paycheck, offers to update the plan. |
| `js/math/money/bankfile.js` | Reads a bank or card file however the bank wrote it: commas, tabs or semicolons, summary lines above the header, no header, a misleading column name. |
| `js/math/money/pdf.js` | Rows from the text of a PDF statement: a line that starts with a date and ends with an amount. |
| `js/math/money/joy.js` | Joy per dollar: joy per $100 and per hour of work, from the person's own taps. |
| `js/math/money/cardfit.js` | "Is this card right for me": the checks of the card vault, from the plan's spending and debts. |
| `js/math/money/keep.js` | Between sessions: the money log (in, out, moved, from where to where; balances follow), the investments statement, "Here's where you're up to", the cash flow calendar, the budget passes and the "Still true?" premises. |
| `js/math/money/found.js` | Money found: the list of dollars the work brought in or saved, its first-year total, and that total next to what the coaching cost. |

**Math, plan** (`js/math/plan/`): the one-page plan, dates, goals, ratios, the life view

| File | What it works out |
|------|------|
| `js/math/plan/life.js` | The life view: each milestone's Can and Want dates, the gap and the one change that closes it most, the one order every screen lists the goals in, net worth marks. |
| `js/math/plan/goalplans.js` | Goals with a cost and a date, on both sides of work stopping. Before: a monthly amount, after what others cover and cash above the cushion. After: a spend at an age from the retirement money, and what that adds to the retirement number. A goal's price is the one at its date, in today's dollars (`rises.js`). Also a goal's three prices today: full, with the skills you have, with the skills you could learn (the map is `GOAL_SKILLS` in `rules.js`, every row a guess). |
| `js/math/plan/onepage.js` | The one-page plan: its numbers, rows and dates, in the words of someone who never opened the app. |
| `js/math/plan/ratios.js` | Every ratio, with its benchmark and source. |
| `js/math/plan/forecast.js` | Month by month, if every left-over dollar follows the path. Counts saved life changes. Finds the age the plan gets there, with the health part counted for that age. |
| `js/math/plan/outlook.js` | Key dates, the chart curves, What if, the safety net, the monthly check-in. |
| `js/math/plan/depth.js` | The deeper looks a deck card shows: Lean to Fat, two plans, the safety net with family help, bracket room, go-go spending, two ages, the oxygen mask rule, the Conscious Spending Plan, the score, the investment X-ray, Return on Hassle, and the second engine. Also four extra ratios. |
| `js/math/plan/heartbeat.js` | Life as a heartbeat: what the smooth life line leaves out in the next ten years. Saved life changes, one-time spends, incomes that stop, and the typical bumps by age (`data/heartbeat.json`, every row a guess until checked against the table it names). A picture only, until the person asks for the bumps to count as one life change. |
| `js/math/plan/map.js` | The map: the road as layers of data. Four sections over the nine steps (done, here, ahead), each step's numbers, math and the questions that feed it, the stops (goals) and saved life changes between the steps, a life change as a step back with the month cash and investments are back to where they were, three ways to a stop (Lean, Usual, Comfortable: `WAYS` in `rules.js`, each a guess) with price and date, and `moved`: what changed between two maps, in words. |
| `js/math/plan/suggest.js` | The travel agent: three stops to suggest on Goals from `data/suggest.json` (each row has conditions: age, step of the path, kids, partner, renter or owner, retired), ranked by what matters to the person, each with what it would move. Every cost is a guess. |
| `js/math/plan/layers.js` | "Turn it" on the growth chart: the plan as layers (Main, each Sim that holds something, and every goal and life change priced Lean, Usual and Comfortable), each the growth chart's own run on that version, with the goals by age added up for the life face and the joy figure the taps give. A plan with a blank balance has none. |
| `js/math/plan/goalmoves.js` | What a goal moves: the age work is optional and the retirement number, with the goal and without it (the plan run twice). |
| `js/math/plan/rises.js` | How fast a price goes up next to other prices: one row for each kind of goal and each spending group, with its source, its years and how it was read. The pace to pick (Slower, Usual, Faster: `p.life.pace`), what a goal costs at its date in today's dollars, and what a spending group costs in ten years (to read only). |
| `js/math/plan/pieces.js` | The checklist of what a planner would ask for, each piece with the question that adds it. |
| `js/math/plan/states.js` | Three states for every main number: Now (the saved answers), Planned (with the saved life changes) and Could be (with the open Sim), each in words, with one sentence that says how and for which month. A number that waits, waits in all three. |
| `js/math/plan/values.js` | What matters to you: the weights of the six life areas from the pairs, the real floor (spending if what could be trimmed or dropped was), the month beside the weights, and the order of goals nobody ranked by hand. |
| `js/math/plan/valuesplan.js` | The values plan: the spending groups in one list by Most important, Most joy or Easiest to cut, each order from answers already given (or the one that is missing), and the two lines the one-page plan shows. |
| `js/math/plan/valuelist.js` | The six life areas, the ten pairs, where each line of the month counts, the area each kind of goal leans on, and the ideal-life picks. Data only. |

**Math, retire** (`js/math/retire/`): the FI number and life after work stops

| File | What it works out |
|------|------|
| `js/math/retire/retire.js` | The FI number, the age you reach it, Coast FI and Quiet Quitting FI: what each takes today, and what it takes the month the plan gets there. |
| `js/math/retire/retired.js` | Already retired: the share taken from savings, in place of the rows about saving up. |
| `js/math/retire/later.js` | After work stops: the test against market history, tax on what comes out. Someone already retired starts from the money they have and what comes in now. |
| `js/math/retire/fi.js` | The kinds of FI (Lean, Barista, FI, Fat) with the age the plan reaches each, the ages work could stop that the two tests offer, the words for the amount both start from (`startWords`), and what is still missing when there is no plan to test (`testNeeds`). |
| `js/math/retire/retireplan.js` | The one adapter to the retirement engine of Zack Williams (`game/vendor`, MIT): a plan in, SLAM numbers in today's dollars out. Nothing else calls the engine. |
| `js/math/retire/retireways.js` | The eight ways to take money out that the engine knows, with its settings for each, and the plan as the plain facts the adapter starts from. `fromStop` starts it at the age work stops with the amount After work stops starts from. The words for why the two tests can differ are here too. |
| `js/math/retire/after.js` | Spending after work stops as two lines: everyday spending by age, and health and insurance by age (own cover, then Medicare), with long-term care as a what-if. The health part of the FI number for any stopping age. |
| `js/math/retire/social.js` | Social Security: each person's benefit, a spouse's top-up, and three ways the future could go. |
| `js/math/retire/spendlearn.js` | Learning to spend, for a plan within five years of work stopping or past it: who it shows for, three practice spends sized from the safe amount and held inside one guardrail step, and the meter (the share of the month's safe amount already spent, from the money log; with nothing logged it says what it needs). The cards are the deck `spend` in `data/decks.json`. |
| `js/math/retire/stopwork.js` | Once work stops, for the one-page plan: the amount needed with tax on what comes out, Social Security and what stopping early takes off it, a pension, spending by age, the Roth conversion ladder before 59 and a half, health cover until 65 with the premium credit line, and guardrails in dollars. Each a value and its math. |

**Math, tax** (`js/math/tax/`): federal and state tax, the paycheck, the tax view

| File | What it works out |
|------|------|
| `js/math/tax/tax.js` | Taxes for a year, with deductions and credits. Gross pay from take-home. |
| `js/math/tax/paycheck.js` | The paycheck rebuilder: one stub line by line, the compare with the real stub, the W-2 boxes and the refund or amount owed. |
| `js/math/tax/statetax.js` | State and city income tax: New York by its brackets, credits and its own rules; any other state by one rate. |
| `js/math/tax/payyear.js` | Which paycheck stands for which year: no employer (nothing to rebuild), one job of a bigger year, or the whole year. Also one paycheck as the rebuilder takes it. |
| `js/math/tax/taxview.js` | The tax view: a year in Form 1040 order from the plan's own numbers, this year and next, with marginal rate, effective rate and room left in the bracket. Also the premium credit and the required withdrawal. |
| `js/math/tax/taxrules.js` | The rules of a tax year, tax tables and paycheck rules together: this year's as they are, or next year's published figures laid over them. Which rows of next year's tax view are next year's own and which are still a "2026 rule", and the Saver's Match row that takes the saver's credit's place next year. |
| `js/math/tax/moneyin.js` | What comes in over a year, sorted by how it is taxed: pay from work, other income, Social Security, and money that is not income. |
| `js/math/tax/taxcredits.js` | The tax credits, one function each, and the premium credit for a marketplace health plan. |

**Math, whatif** (`js/math/whatif/`): the simulators, the experiments, the decks of cards

| File | What it works out |
|------|------|
| `js/math/whatif/sims.js` | The simulators of the What if place, with the ones of `sims-money.js`. |
| `js/math/whatif/sims-money.js` | More simulators: which debt first, what a fee costs, student loan plans, refinancing. |
| `js/math/whatif/decks.js` | Decks of cards from `data/decks.json` (gates, life events, drills, checks, exercises, credits): which cards show, the words filled with the person's numbers, ticks, and each typical number until a real one replaces it. |
| `js/math/whatif/scen.js` | Experiments: Main and Sim 1, 2, 3 (what each tries on, and promoting one to Main), and the levers for a goal. |
| `js/math/whatif/loans.js` | How a loan is paid back: a level payment, a federal student loan month by month, and what each income-driven plan asks for. |
| `js/math/whatif/advice.js` | The advice translator in the app: each famous money rule of the game's list (`game/core/frameworks.js`, the one copy) read for this plan as fits you now, no longer fits (unlearn now), for later, already passed, written for a different life, or needs one answer (a blank answer it reads, with the question to open), with one line of why. Who each rule was written for is `data/advice.json`. |
| `js/math/whatif/habits.js` | Small habits as deck cards: the four monthly questions, a careful month with one tick a day, the days money moves, and where the next spare dollar goes. |
| `js/math/whatif/budget.js` | Ways to budget, as the cards of one deck: every dollar a job, needs / wants / saved beside 50/30/20 or your own split, the mid-month check (from Safe to spend), each repeating bill as days of work, your money dials from the joy taps, and the spend-more number. |
| `js/math/whatif/timeoff.js` | Time off from work: it stops pay for work (a job, gigs, a side business) and nothing else, whose pay stops, what a month of it costs, and its simulator. What the plan looks like in such a month is `timeOff` in `forecast.js`. |

**Math, docs** (`js/math/docs/`): reading a paper or a picture of one

| File | What it works out |
|------|------|
| `js/math/docs/gather.js` | Road 2, the list of what we need, made from the plan: one line for every account and debt (what is still open on it, Not yet / In, check it / Confirmed, what it is worth to the plan), the pay stub, the match, the health plan, the credit report. Sorted by worth. Also what a line of a list still needs. |
| `js/math/docs/docread.js` | Bring your documents: from the text of a file to its values. Takes every Social Security number out and cuts account numbers to their last 4 (`scrub`), turns PDF pieces into printed lines, says which document it is, and hands the lines to its reader. |
| `js/math/docs/docpaper.js` | The readers of a pay stub, a W-2 and Form 1040, and the parts every reader is built from (the amount after a label, labels over their amounts, the last 4): plain lines of text in, the values found out. |
| `js/math/docs/docstatement.js` | The readers of the statements (bank, card, 401k / IRA / brokerage, loan) and of a benefits summary, built the same way. |
| `js/math/docs/doclist.js` | The seven document cards and every field a document can fill: its name, its kind (money, percent, pick) and where it lives in the plan. Data only. |
| `js/math/docs/docfields.js` | What happens to a value a document gave: where it goes in the plan, document beats guess, two documents that disagree are asked about, Close until confirmed then Exact. A statement and a plan that has cards (loans, accounts): `whichLine` asks which one before a number is written. |
| `js/math/docs/doccheck.js` | What the documents page lists: the one checklist of what is in and what is still needed, the values a card has, and a value in words. |
| `js/math/docs/docsums.js` | The numbers of one paper checked against each other (gross minus what comes out is the take-home pay, a statement's start plus in minus out is its end, the W-2 boxes that follow from each other): a value that breaks a check is marked "Check this one", and `sumsOf` also names the values a sum that closes holds. Also the order of a pay stub from top to bottom. |
| `js/math/docs/photocheck.js` | A picture of a paper, checked as plain numbers before it is read: too small, too dark, washed out, blurry, cut off or not a paper, each with one reason and one tip; how many degrees it leans, so it can be turned straight; where the paper is in a picture taken from far; the shades made ready for the reading (dim paper made light, the rules of a table taken out); and whether the place of a value is unclean (pen marks, print washed out). |
| `js/math/docs/photoread.js` | From the words found on a picture to rows to confirm: words into printed lines (scrubbed: a line that held a private number keeps no words), the same field readers a PDF goes through, what kind of paper it is (`paperOf`: a paper of another card gives no values), the marks (a value is clear only when the reading was sure, its place is clean and a sum on the paper agrees with it to the cent), and `confirmRows`, the only thing that writes a row to the plan. |
| `js/math/docs/doccredit.js` | A credit report read into rows (creditor, kind, balance, limit, payment), each row matched to a debt of the plan or 'new', and written only once the person says Yes. |

**Math, people** (`js/math/people/`): coach, client, links, the spreadsheet

| File | What it works out |
|------|------|
| `js/math/people/together.js` | A plan with other people in it: what a started file fills in, the progress line with no numbers, the copy a share link shows, and the admin's changes laid over the shipped questions. |
| `js/math/people/invite.js` | A file link: the random token and its sha256, the link and the text message Eli sends, and the words on a person's status chip. |
| `js/math/people/qr.js` | A QR code for a short link, made here so no link is sent to another service: bytes only, sizes 1 to 6. |
| `js/math/people/coach.js` | For a coaching session: the agenda the plan suggests, a recap to send, the plan as a sheet. |
| `js/math/people/book.js` | The plan as a spreadsheet: each number as a value or a live formula, for the shared .xlsx writer. |
| `js/math/people/bookin.js` | The spreadsheet, out and back: the row names in the file, the copy for Google Sheets, each difference in a changed file, and bringing the ticked ones in. |
| `js/math/people/live.js` | A live call: what changed during the call, the recap, the what-if next to the real plan and the gentle way in when the big numbers are far off. |
| `js/math/people/stage.js` | Where one client is in the work, from the plan itself: the seven stages, the one thing in the way, how long the plan has been quiet, and the kind of session that fits. |
| `js/math/people/finish.js` | The wrap-up: then and now, how money feels, the money found, what is going right, the next three things, and the two messages a coach sends after. |

**Math, shared** (`js/math/shared/`): copies of the shared core: do not edit

| File | What it works out |
|------|------|
| `js/math/shared/taxcore.js` | Shared core (a copy, do not edit): tax by brackets, the Child Tax Credit, the earned income credit. |
| `js/math/shared/socialsecurity.js` | Shared core (a copy, do not edit): Social Security's own rules. |
| `js/math/shared/enough.js` | Shared core (a copy, do not edit): joy per dollar, the fulfillment curve, the Enough number. |
| `js/math/shared/homebuy.js` | Shared core (a copy, do not edit): rent or buy, month by month. |

**Screens, ask** (`js/screens/ask/`): the front door and the questions

| File | What it shows |
|------|------|
| `js/screens/ask/start.js` | The front door. |
| `js/screens/ask/amount.js` | One amount: ranges to tap beside a box to type the exact number. |
| `js/screens/ask/ask.js` | One question per screen. `askIn` puts the same question inside a box of another screen (the map). |
| `js/screens/ask/total.js` | One rough total over a list or a group of questions, and how much of it the lines account for. |
| `js/screens/ask/five.js` | The five numbers on screen: beside the question on a wide screen, one slim line under it on a phone, and on the call page. |
| `js/screens/ask/part.js` | The end of a part of the questions: its graph, once, then on. |
| `js/screens/ask/reveal.js` | The reveal after the last question. |
| `js/screens/ask/roads.js` | Three screens of road 2: several short questions on one screen (the three quick checks, what is in place), the spending total split into its groups with typical amounts, and the number pad pass over every balance still missing. |
| `js/screens/ask/pass.js` | Three-pass onboarding (`p.way`, `passes` in `data/questions.json`): the switch on On a call, the link `#/three` that turns it on, and the page at the end of each pass. |

**Screens, today** (`js/screens/today/`): the first place: Today and the check-in

| File | What it shows |
|------|------|
| `js/screens/today/place.js` | The page of one place: its screens as rows. On My money each row carries its number. |
| `js/screens/today/progress.js` | How far you have come: the change since the first month, net worth as a line, and each month's in, out, kept and net worth. |
| `js/screens/today/plan.js` | Today (the route is still `plan`): the answer, your next move, four numbers, two-minute jobs. On a wide screen, the desk. |
| `js/screens/today/openbars.js` | The slim lines on Today: questions still open or skipped, numbers that are still guesses, and (also on the reveal, the one-page plan and the ratios) debts and accounts with no amount, one tap each. |
| `js/screens/today/setup.js` | On Today: to-dos the person or their coach added (an account in three stages, waiting on something with a day to check back), the later list, and the session checklist with its Answered and Solid bars. |
| `js/screens/today/recur.js` | The monthly check-in with the audit, and the simulators. |
| `js/screens/today/daily.js` | Today's two: one or two small things a day, each opens its question and comes back; days in a row; a door to the year so far. |
| `js/screens/today/movecard.js` | One thing to do, on Today, Tasks and the Path: by when, how long it takes, what it is worth in dollars, why, and the three answers to it. |

**Screens, money** (`js/screens/money/`): My money: the lists, statements, paycheck and taxes

| File | What it shows |
|------|------|
| `js/screens/money/sections.js` | The pages behind the tabs of the L: Money in, Money out, What you owe, What you have, Goals and life, Calculators, Charts, Show the math, Share, Tasks. |
| `js/screens/money/sources.js` | The list of what comes in besides the main paycheck: one line for each source. |
| `js/screens/money/ledger.js` | The page for a whole list (debts or accounts): add, remove, filter. |
| `js/screens/money/ledger-line.js` | One line of that list, and what it still needs. |
| `js/screens/money/ledger-fields.js` | The pickers a line is made of: a number, a rate, a bank. |
| `js/screens/money/jobs.js` | The job of each account (main hub, backup) and the Reorder view. |
| `js/screens/money/ledger-add.js` | The foot of a list page: add lines by kind, and the way on (never held back by a blank). |
| `js/screens/money/paycheck.js` | My paycheck: one paycheck rebuilt line by line, and the compare with the real stub. |
| `js/screens/money/paycheck-year.js` | My paycheck, the year: the refund or amount to pay (the Tax view's own number), the W-2 boxes, the boxes for a year that is not all this paycheck, and the card for a person with no employer. |
| `js/screens/money/taxview.js` | The Tax view: the year in Form 1040 order, this year and next, with marginal rate, effective rate, room left in the bracket, and what the plan does not know yet. |
| `js/screens/money/tax-fields.js` | The parts those two share: one number of `p.pay` or `p.taxx` with quick taps and Guess / Close / Exact, a fold that stays open, a list of lines with their math, and the taps for filing status and state. |
| `js/screens/money/statements.js` | Net worth, cash flow, investments, the money log, key dates. |
| `js/screens/money/keep.js` | On Statements: the money log and the investments statement. On Today: "Here's where you're up to". On Tasks: what to do by when, and the cash flow calendar. On Money out: the budget passes. At a check-in: "Still true?". |
| `js/screens/money/actual.js` | Add bank or card files, see what the plan has learned, bring it up to date. |
| `js/screens/money/joy.js` | Joy per dollar: one tap for each part of the spending. |
| `js/screens/money/events.js` | Several moves of the money log under one event, with one total: a fold on the money log. |
| `js/screens/money/bestcard.js` | In the card vault, the best card for each kind of spending: yours, with no fee, and with a fee once it pays for itself. |

**Screens, plan** (`js/screens/plan/`): Plan: the road, the one page, goals, after work

| File | What it shows |
|------|------|
| `js/screens/plan/life.js` | The life view in three views (Timeline, List, Steps) and the taps for a Want date. |
| `js/screens/plan/road.js` | The top layer of the map: the four sections over the nine steps in a line, with "you are here". Beside it, SPARKS and the giving switch. |
| `js/screens/plan/path.js` | The Path tab: the lit path, the map, the cards each step holds in its details, and the rest of the plan in folds. |
| `js/screens/plan/plan-cards.js` | The cards the Path and the desk are built from: debts, ratios, taxes, money flow, what to make exact. |
| `js/screens/plan/charts.js` | The Charts page: growth, where your money goes, the milestone timeline and debt payoff, one at a time, each with its math. |
| `js/screens/plan/later.js` | After work stops: the test against history, with its choices. |
| `js/screens/plan/later-top.js` | The top of After work stops and Random markets: what is not counted yet with the taps that fix it in place, and the ages work could stop. The age you said opens its own question here and on Goals and life: one answer, `retire_age`. The cards both pages show when the month is short or an answer is missing are here too. |
| `js/screens/plan/markets.js` | Random markets (`#/markets`): "X of 100 work" in 1,000 made-up markets, from the same start as After work stops. On a tap: the same from today with the years before made up too, other ways to take money out, Roth conversions, required withdrawals, the one change to 90 of 100. |
| `js/screens/plan/goals.js` | Goals on the plan, before and after work stops: each with one price and the way picked, what it moves, three ways there to tap (the map shows the same row), the skills to tick and (a trip) the way to the card fit. A few taps add one. "Not sure what you want?" opens the travel agent's three suggestions (Add, Not for me). |
| `js/screens/plan/onepage.js` | The one-page plan as a sheet of paper, to print or save as a PDF, with what is missing one tap away. Also one row that opens: does this spending match your values. |
| `js/screens/plan/map.js` | The map on the Path tab: one layered flow chart that never leaves the page. Sections open to steps, a step to its numbers, then its details, then the question itself, each inside its box. "Recalculating" and what moved after a change, with a short list of it. |
| `js/screens/plan/stops.js` | The stops on the map: a goal or a saved life change as a box between two steps, a step back with the month you recover, the three ways there (goals.js), and the plus that adds a goal or a life change in place. |
| `js/screens/plan/states.js` | Now, Could be, Planned as three small chips under a number. A tap opens how each was read. |
| `js/screens/plan/turn.js` | "Turn it", under the growth chart: the layers as small charts on one scale, with three faces (money over time, life over time, both) turned by the arrows. |
| `js/screens/plan/goalrank.js` | Rank your goals: the one place their order is changed by hand, on Goals and life under the line that says what sets it. |
| `js/screens/plan/rises.js` | What a goal or a spending group costs later, in one line with the pace to tap: on each goal's card and on the values plan. |
| `js/screens/plan/values.js` | What matters to you (`#/values`): the pairs, each spending group as Fixed, Could trim or Could drop, each goal firm or flexible, the ideal life. Also the two cards it feeds: the month beside what matters (Joy per dollar) and the real floor (Money out), and its row on Today. |
| `js/screens/plan/valuesplan.js` | The values plan (`#/valuesplan`): one list in the order picked, a group's three facts, what its price does and the pace of that, then the month beside what matters or the real floor. |

**Screens, whatif** (`js/screens/whatif/`): What if, the decks, ratios, quizzes and cards

| File | What it shows |
|------|------|
| `js/screens/whatif/outlook.js` | The What if sliders, the life view, Level 2 "Sharpen your plan". |
| `js/screens/whatif/more.js` | All ratios, the quizzes, the card vault. |
| `js/screens/whatif/decks.js` | A deck on screen, the library of every calculator and deck in its eight groups, the card of Main and the sims, and the levers for a goal. |

**Screens, docs** (`js/screens/docs/`): bring your documents

| File | What it shows |
|------|------|
| `js/screens/docs/gather.js` | What to gather: the papers the plan still needs, what each is for, where to find it, and the screen that takes it in. Copies as a message. |
| `js/screens/docs/docs.js` | Bring your documents: seven cards, one file at a time, read on the device. Each value read shows with Yes / Change; what the paper did not show is named, with its taps; the checklist of what is in and what is still needed. |
| `js/screens/docs/docs-ask.js` | What that page asks about a file: which kind of paper it is, which card, loan or account a statement belongs to, and which of two sources is right (one question for a newer copy of the same paper). |
| `js/screens/docs/docs-taps.js` | The fields a document card still misses, each a slim row that opens on a tap (amounts to tap, a number box, Guess / Close / Exact), for a scan or a photo, and the box that changes one value. |
| `js/screens/docs/docs-photo.js` | A picture of a paper: Take a photo, Pick a picture (several pages, iPhone HEIC), read on the device with the copy of the reading code in `vendor/read` (fetched when a picture is chosen). Refuses a picture it cannot read with one reason and one tip; shows every value as a row with a crop of the picture, Yes or Change, "Check this one" first. A test reads a picture through the same steps with `tools/e2e/read_picture.cjs` (`readPictures` in Node, `readInPage` in the page): the values, how clearly each was read and its check marks. |
| `js/screens/docs/docs-call.js` | "Read it to me", for a call: one field at a time in the order of the paper, a large number pad, Next moves down, the number checks run as the values go in. |
| `js/screens/docs/docs-credit.js` | The credit report on that page: a PDF of the report read into one row for each debt (who it is with, balance, limit, payment), each matched to a debt of the plan or offered as a new one, in the plan only after Yes. The same rows as taps when a file gives none. |

**Screens, people** (`js/screens/people/`): sharing, file links, a live call, a session

| File | What it shows |
|------|------|
| `js/screens/people/together.js` | A plan with other people in it: the people on the plan, the share link and its read-only page, the coach's progress list, the admin's question editor. |
| `js/screens/people/invite.js` | File links: the admin's "Add a person" card (copy the link, text it, show its QR code, new link, cancel link) and the join page the link opens. |
| `js/screens/people/editor.js` | The admin's question editor: wording, help, typical value, when a question shows, order by dragging, a new question, and history with Undo. |
| `js/screens/people/call.js` | On a call: where the plan stands, what to ask next (most useful first), and everything they told you by area. Each question comes back here. |
| `js/screens/people/session.js` | A coach's session with one client: agenda, homework, notes, what to send after. |
| `js/screens/people/livecall.js` | On a live call: the what-if sandbox side by side with the real plan, End call and its recap, the gentle way in on Today. |
| `js/screens/people/finish.js` | The wrap-up page (`#/finish`), and the card of money found with the taps that add a line or set what the coaching cost. |
| `js/screens/people/milecard.js` | On Share, a picture of one milestone, drawn on the device: no amount, name or date. |

**Screens, me** (`js/screens/me/`): Me: account, profile, export, Learn

| File | What it shows |
|------|------|
| `js/screens/me/glossary.js` | The glossary page: every money term, A to Z, each closed until tapped. |
| `js/screens/me/skills.js` | The Learn tab: the skill tree, and the fold "Famous money rules, read for your plan" (the advice translator). |
| `js/screens/me/export.js` | Export and import: the .xlsx with live formulas for Excel or Google Sheets, bringing a changed file back, a CSV file, text to paste, print. |
| `js/screens/me/account.js` | The row at the foot of Profile that opens Settings, the Settings screen (who is signed in, the coach switch, Sign out), sign-in, and the coach's list of clients. |
| `js/screens/me/kept.js` | What is kept and how to clear it: the row at the foot of Profile, the card on Settings with Start over, and who can see the plan on Share when nobody is signed in. |
| `js/screens/me/profile.js` | The Profile tab: every answer in its group, each with a Change button, and things to check. |
| `js/screens/me/gsheet.js` | On Export, the plan as a Google Sheet in your own Drive. Drawn only while the switch in `js/sheet/google-config.js` is on (it is off). |

Three things are borrowed from the rest of the repository, so there is one copy of each: the skill tree
(`game/data/skills.js`), the card library (`game/data/cards2026.js`), and the quiz engine with its quizzes
(`js/math/quizcore.js`, `js/quiz/skins/`). The app loads them only when their screen is opened.

## 8. How to add things

**A question.** Add one object to `data/questions.json`:

```
{
  "id": "pets",
  "round": "you",
  "type": "pick",
  "ask": "Do you have pets?",
  "options": [["no", "No", ""], ["yes", "Yes", "They count on you too"]]
}
```

- `type` is `pick` (one tap), `multi` (several taps), `amount` (a number, with `chips` to tap), `rate`, or `ledger`.
- `"if": ["work", "in", ["gigs", "self"]]` shows the question only for those answers to `work`.
- `"level": 2` makes it a sharpening question, asked from the plan.
- A round with `"road": 2` is "from your papers": its questions are not on the way in (that ends at the plan) and
  still count as open. A question stays on road 1 only if a person can answer it from memory with taps or one
  number, and the five numbers need it. `node tools/app_roads.mjs` counts the screens to the plan for every persona.
- `type` can also be `group` (several short questions on one screen: `"of": [ids]`, and each of them says
  `"in": "<the group's id>"` when it is no longer a screen of its own), `split` or `pad` (`js/screens/ask/roads.js`).
- Read the answer in the math with `p.a.pets`, or `val(p, 'pets')` for a number.

**A simulator.** Two steps, and a test checks that both exist:

1. Add its title and inputs to `data/sims.json`.
2. Add a function with the same id to `RUN` in `js/math/whatif/sims.js`. It gets the plan and the tapped answers, and
   returns `{ rows, line, how }`, plus `q` (a changed copy of the plan) when the screen should compare plans.

**A ratio.** Add one `row(...)` to the list in `js/math/plan/ratios.js`: its name, the value, the target, the source.

**A screen.** Write a function in the folder of its subject in `js/screens/` that takes `(root, go)` and calls
`page(root, go, { title, kind }, ...)`. In `js/main.js`,
add its file to the table `S` and its address to `screen`. Add a button somewhere that calls `go('your-address')`.

**A style.** The four style sheets load in the order `tokens.css`, `base.css`, `screens.css`, `shell.css`, and a
later file wins a tie. Look in `base.css` first: the part may exist (a card, a slim card, a tile, a fold, a pill). A
rule for one screen goes in `screens.css` under that screen's heading. A color is never written in a rule: add a
token to `tokens.css` and use `var(--name)`. To see what a change did, take pictures before and after:
`node tools/e2e/app_shots.cjs /tmp/before`, change, `node tools/e2e/app_shots.cjs /tmp/after`, then
`node tools/e2e/app_shots.cjs --compare /tmp/before /tmp/after` lists the screens that moved.

**A test.** Copy one from `test/`. Each makes up a person, runs the math, and checks the answer.

## 9. The rules (the tests enforce them)

- The app's own code stays under 43,200 lines. No script is over 400 lines. No line is over 140 characters.
- This page names every script. Add a row in section 7 when you add a file.
- Math lives in `js/math/` with a test. Screens never calculate.
- A color is written once, in `tokens.css`. Every class in a style sheet is one the code names (a rule for a class
  nothing uses fails the tests).
- Every key of the plan is in `js/types.js`, and `PLAN.md` is current. The math, the store and the flow pass the
  type check (`npm run check:app`). `jsconfig.json` and `stamped.d.ts` are for the editor and the check only.
- The words never judge, and no number is shown in a warning color.
- Every link to a script or style ends in `?v=` and a version. `node tools/app_stamp.cjs` writes it. The stamp is how
  a browser knows to fetch the new files after an update.
- Never commit a real person's numbers. The tests use made-up people.
## 10. Once a year: the new tax numbers

Each fall the IRS and Social Security publish next year's numbers. Until they are in, the audit on the check-in
screen tells people the numbers are for the old year (`js/math/today/audit.js`).

1. Update `data/reference-2026.json` (or its new-year copy): brackets, the standard deduction, the 401(k), IRA and
   HSA limits, the Social Security wage base and bend points, the Child Tax Credit and earned income credit rows,
   the benchmark health plan prices. Each number keeps its source and the date it was read.
2. `node tools/app_reference.cjs` writes `js/math/core/ref.js`, `js/math/core/ref2027.js`, `data/history.json` and
   `data/places.json`. Next year's figures go in `rules2027` and `limits2027` as they are published: the tax view
   uses them for next year and marks every other row "2026 rule" (`js/math/tax/taxrules.js`).
3. `npm run format:app`, then `npm run test:app`. The tests compare the app's tax math with the older math in
   `js/math`, so a number changed in one place and not the other fails.
4. Ask a planner or a CPA to read the tax card and the After work stops screen for one real household.

