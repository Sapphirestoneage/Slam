# The plan, key by key

Made by `node tools/app_plan.mjs` from `js/types.js`, `data/questions.json` and the code. Do not edit by hand:
change `js/types.js` (what a key holds) and run the tool. `test/plan.dict.test.js` fails when this file is old.

The SLAM app keeps one object, the plan (`js/store.js`). Every screen reads it and every change goes through
`store.change`. This file says what is on it.

## The plan

| Key | What it holds | Written by | Read by |
| --- | --- | --- | --- |
| `v` (always there) | The version of this shape. 1. | none | `math/docs/photoread.js` |
| `a` (always there) | The answers, by question id (data/questions.json). PLAN.md lists each one. | `math/core/guess.js`, `math/core/income.js`, `math/docs/docfields.js`, `math/people/bookin.js`, `math/people/together.js`, `math/whatif/scen.js`, `screens/ask/roads.js`, `screens/money/actual.js`, `screens/money/keep.js`, `screens/money/ledger-add.js`, `screens/money/ledger-line.js`, `screens/money/ledger.js`, `screens/today/plan.js`, `screens/today/recur.js`, `store.js` | `flow.js`, `math/core/edges.js`, `math/core/flow.js`, `math/core/homes.js`, `math/core/picture.js`, `math/core/waits.js`, `math/docs/doccheck.js`, `math/docs/gather.js`, `math/money/accounts.js`, `math/money/actual.js`, `math/money/cardfit.js`, `math/money/found.js`, `math/money/keep.js`, `math/money/stuff.js`, `math/people/book.js`, `math/people/coach.js`, `math/people/stage.js`, `math/plan/depth.js`, `math/plan/forecast.js`, `math/plan/goalplans.js`, `math/plan/onepage.js`, `math/plan/outlook.js`, `math/plan/pieces.js`, `math/plan/ratios.js`, `math/plan/rises.js`, `math/plan/states.js`, `math/plan/suggest.js`, `math/plan/values.js`, `math/retire/after.js`, `math/retire/fi.js`, `math/retire/later.js`, `math/retire/retire.js`, `math/retire/retireways.js`, `math/retire/social.js`, `math/retire/stopwork.js`, `math/tax/payyear.js`, `math/tax/tax.js`, `math/tax/taxrules.js`, `math/tax/taxview.js`, `math/today/audit.js`, `math/today/checks.js`, `math/today/five.js`, `math/today/focus.js`, `math/today/gaps.js`, `math/today/levels.js`, `math/today/moves.js`, `math/today/passes.js`, `math/today/path.js`, `math/today/safe.js`, `math/today/sharpen.js`, `math/today/todo.js`, `math/today/worth.js`, `math/whatif/advice.js`, `math/whatif/decks.js`, `math/whatif/habits.js`, `math/whatif/sims-money.js`, `math/whatif/sims.js`, `screens/ask/amount.js`, `screens/ask/ask.js`, `screens/ask/total.js`, `screens/money/paycheck.js`, `screens/money/sections.js`, `screens/money/sources.js`, `screens/money/statements.js`, `screens/money/tax-fields.js`, `screens/money/taxview.js`, `screens/people/livecall.js`, `screens/plan/later-top.js` |
| `st` (always there) | How sure each typed answer is, by question id: 'rough', 'close', 'exact', 'skip'. | `math/core/guess.js`, `math/core/income.js`, `math/docs/docfields.js`, `math/people/bookin.js`, `math/people/together.js`, `screens/ask/ask.js`, `screens/ask/roads.js`, `screens/me/profile.js`, `screens/money/actual.js`, `screens/money/ledger-fields.js`, `store.js` | `flow.js`, `math/docs/gather.js`, `math/money/keep.js`, `math/money/stuff.js`, `math/people/coach.js`, `math/today/audit.js`, `math/today/five.js`, `math/today/sharpen.js`, `screens/docs/docs-taps.js`, `screens/money/tax-fields.js`, `screens/plan/later-top.js` |
| `debts` (always there) | What you owe. | `math/docs/doccredit.js`, `screens/ask/roads.js`, `screens/money/ledger-add.js`, `screens/money/ledger-line.js`, `screens/money/ledger.js` | `flow.js`, `math/core/guess.js`, `math/core/picture.js`, `math/core/waits.js`, `math/docs/doclist.js`, `math/docs/gather.js`, `math/money/cardfit.js`, `math/money/keep.js`, `math/people/live.js`, `math/people/together.js`, `math/plan/forecast.js`, `math/plan/outlook.js`, `math/tax/tax.js`, `math/today/audit.js`, `math/today/five.js`, `math/today/gaps.js`, `math/today/moves.js`, `math/today/passes.js`, `math/today/todo.js`, `math/today/worth.js`, `screens/money/statements.js`, `screens/plan/plan-cards.js`, `screens/today/plan.js`, `screens/today/recur.js` |
| `accounts` (always there) | What you have. | `screens/ask/roads.js`, `screens/money/ledger-add.js`, `screens/money/ledger-line.js`, `screens/money/ledger.js` | `flow.js`, `math/core/debt.js`, `math/core/flow.js`, `math/core/picture.js`, `math/docs/doclist.js`, `math/docs/gather.js`, `math/money/keep.js`, `math/money/stuff.js`, `math/people/together.js`, `math/plan/pieces.js`, `math/retire/later.js`, `math/retire/retireways.js`, `math/today/gaps.js`, `math/today/moves.js`, `math/today/passes.js`, `math/today/worth.js`, `screens/money/statements.js`, `screens/today/plan.js`, `screens/today/recur.js` |
| `sources` (always there) | What comes in besides the main paycheck: one line for each source (math/core/income.js). | `math/core/income.js`, `screens/money/sources.js` | `math/people/coach.js`, `math/today/audit.js` |
| `done` (always there) | The things to do that were marked, by id: 'done', 'na' (not for me) or 'later' (not now). | `screens/plan/road.js`, `screens/today/movecard.js`, `screens/today/plan.js` | `math/core/picture.js`, `math/money/keep.js`, `math/people/stage.js`, `math/today/moves.js`, `math/today/path.js`, `math/today/todo.js` |
| `log` (always there) | Each time a move was marked, in order. | `screens/plan/road.js`, `screens/today/movecard.js` | `math/people/coach.js`, `math/people/stage.js`, `math/today/daily.js`, `math/today/moves.js` |
| `started` (always there) | When the first question was answered (a date and time). | `math/people/together.js`, `screens/ask/start.js` | `main.js`, `math/money/keep.js`, `math/today/audit.js`, `screens/ask/ask.js`, `screens/ask/pass.js`, `screens/me/profile.js`, `screens/plan/map.js`, `screens/today/openbars.js` |
| `at` | When the plan last changed (a date and time). store.js sets it on every change. | `store.js` | `main.js`, `math/plan/layers.js`, `screens/me/export.js` |
| `when` | The day each answer last changed, by question id. For the audit. | `screens/money/keep.js`, `store.js` | `math/money/keep.js`, `math/today/audit.js`, `math/today/daily.js` |
| `days` | Every day an answer or a balance was given or changed (store.js). For the days count. | `store.js` | `math/today/daily.js` |
| `revealed` | The plan has been shown once: the menu is open from then on. | `screens/ask/reveal.js` | `flow.js`, `main.js`, `screens/ask/part.js`, `screens/ask/pass.js`, `screens/me/account.js`, `screens/me/profile.js`, `screens/money/ledger-add.js`, `screens/money/ledger.js`, `screens/today/openbars.js` |
| `way` | How the questions are asked: 'three' for the three passes (data.passes). Left out: the usual way. | `screens/ask/pass.js` | `flow.js` |
| `guessed` | The three passes: what the person guessed is left each month, before they saw it (math/today/passes.js). | `screens/ask/pass.js` | `math/today/passes.js` |
| `saw` | The graph at the end of a part of the questions, by part: the day it was shown. | `screens/ask/part.js`, `screens/ask/pass.js` | none |
| `mode` | Which benchmarks the ratios use: 'traditional' or 'fire'. | none | `screens/ask/reveal.js` |
| `feels` | Each answer to "How do you feel about money?", 1 to 5, with its date. | `screens/today/recur.js`, `store.js` | `math/plan/outlook.js`, `math/today/daily.js`, `math/today/levels.js` |
| `history` | A snapshot at each check-in: the date and the main numbers then. | `screens/ask/reveal.js`, `screens/today/recur.js` | `math/money/keep.js`, `math/people/finish.js`, `math/people/stage.js`, `math/plan/outlook.js`, `math/today/daily.js`, `math/today/progress.js` |
| `life` | The life view: when the person wants each milestone (by id: 'asap', 'y1', 'y2', 'y5', 'age:40' or a month like '2028-06'), the goals in rank order, the view last picked, and the way to each stop picked on the map or on its goal card (by the id of a goal or a life change: 'lean', 'usual' or 'comfortable'; usual when left out); real: the life line shows Real life; tags: what each goal does for the person, by goal id ('adds' or 'frees'); pace: how fast a price goes up, by goal id or spending group: 'slow' or 'fast', usual when left out (math/plan/rises.js). | `math/core/income.js`, `screens/plan/goalrank.js`, `screens/plan/goals.js`, `screens/plan/life.js`, `screens/plan/rises.js`, `screens/plan/stops.js` | `math/plan/goalplans.js`, `math/plan/layers.js`, `math/plan/life.js`, `math/plan/map.js`, `math/plan/rises.js`, `math/plan/values.js` |
| `filled` | What someone else entered (a coach, or a file started for the person), by question id or "debts:<id>": 'ask' until the person says it is right, then 'yes'. | `math/people/together.js`, `screens/me/profile.js`, `store.js` | none |
| `people` | The people on the plan beyond the person and a partner. | `screens/people/together.js` | `math/core/income.js`, `math/today/audit.js` |
| `link` | The share link: on or off, and what the read-only copy also shows (amounts, accounts, owed). | `screens/people/together.js` | `main.js` |
| `last` | Who made the last change, for the other person on the file. | `store.js` | none |
| `stop` | The last question answered (its id): how far the person got. No value. | `store.js` | none |
| `todos` | To-dos the person or their coach added: a ready-made one (item, from data/setup.json) or their own words, the stage it is at, who added it, and what it is waiting on with a day to check back. | `math/whatif/scen.js`, `screens/today/setup.js` | `math/people/coach.js`, `math/people/stage.js`, `math/today/todo.js` |
| `session` | The session checklist both people see: which session, its kind (math/people/coach.js SHAPES), the day it started, what was ticked by hand. | `screens/people/session.js`, `screens/today/setup.js` | `main.js`, `math/people/coach.js` |
| `sessions` | The sessions that ended: which, its kind, the days it started and ended, and how much of its checklist got done. | `screens/people/session.js` | `math/people/coach.js`, `math/people/stage.js` |
| `found` | Money found (math/money/found.js): what it was, the dollars, 'once' or a 'year', the day, and whether the figure is an estimate. | `screens/people/finish.js`, `screens/today/movecard.js` | `math/money/found.js`, `math/people/coach.js`, `math/people/stage.js` |
| `fee` | What the coaching cost, set by the coach: the money found is shown next to it. | `screens/people/finish.js` | `math/money/found.js` |
| `finished` | The day the coach marked the work finished (math/people/stage.js). | `screens/people/finish.js` | `math/people/finish.js`, `math/people/stage.js` |
| `flows` | The money log: each move, from where to where (an account or debt id, 'in' for money coming in, 'out' for money spent, with the spending group it was for in g, and in open the places that had no amount yet). Newest first. | `math/money/keep.js` | `math/today/daily.js`, `math/today/safe.js` |
| `covers` | This month's covers ('2026-12'): money moved from one spending group's amount to another's, for this month only (math/today/safe.js). | `math/today/safe.js` | none |
| `gather` | What to gather: the person's own tick on a line, by item id: 'have' or 'na'. | `screens/docs/gather.js` | `math/docs/gather.js` |
| `ticks` | Deck cards ticked "I did this", by deck and card id, with the day. | `math/whatif/decks.js` | none |
| `quotes` | The person's own number in place of a typical one on a deck card. | `math/whatif/decks.js` | `math/retire/after.js`, `math/whatif/budget.js` |
| `recaps` | The recaps a coach sent after a call (End call), the last 20. | `screens/people/livecall.js` | none |
| `scen` | Sim 1, 2 and 3: what each tries on top of Main (slider choices and life changes). Main is the plan itself. | `math/whatif/scen.js`, `screens/people/livecall.js`, `screens/whatif/decks.js` | `math/plan/layers.js`, `math/plan/states.js` |
| `yearly` | The year of the last yearly review ("Still true?" for every premise, and the new limits). | `screens/money/keep.js` | `math/money/keep.js` |
| `stretches` | Changes ahead added from a simulator (a raise, a move, a child): what changes and when. | `math/whatif/scen.js`, `screens/plan/life.js`, `screens/plan/stops.js`, `screens/today/recur.js`, `screens/whatif/decks.js`, `screens/whatif/outlook.js` | `math/plan/forecast.js`, `math/plan/heartbeat.js`, `math/plan/layers.js`, `math/plan/life.js`, `math/plan/map.js`, `math/plan/states.js`, `screens/ask/five.js`, `screens/today/plan.js` |
| `assume` | The person's own return and withdrawal rates. | `math/whatif/scen.js` | `math/core/flow.js`, `math/plan/outlook.js`, `math/retire/retire.js`, `math/retire/retired.js`, `math/today/five.js` |
| `skills` | The skills done, by skill id, with the day. | `screens/me/skills.js`, `screens/plan/goals.js` | `math/plan/goalplans.js`, `math/today/daily.js`, `math/today/levels.js` |
| `sims` | The last choices in each simulator (by its id) and on a deck card (deck and card id). | `math/whatif/decks.js`, `screens/today/recur.js` | none |
| `reflect` | The four monthly questions, by month ('2026-12'): what you would like to keep next month, and the one thing to do differently (math/whatif/habits.js). | `math/whatif/decks.js` | `math/whatif/habits.js` |
| `gsheet` | The id of the Google Sheet this plan was sent to, in your own Drive (screens/me/gsheet.js). | `screens/me/gsheet.js` | none |
| `careful` | A careful month: the day it started and the days ticked. | `math/whatif/decks.js` | `math/today/daily.js`, `math/whatif/habits.js` |
| `needs` | Spending groups moved by tap: 'need' or 'want', by group. A group not here is what `values.groups` says of it, else the 50/30/20 guide (isNeed in math/core/rules.js). | `math/whatif/decks.js` | `math/core/rules.js`, `math/whatif/budget.js` |
| `quiz` | Each finished quiz, by quiz id. | `screens/whatif/more.js` | none |
| `later` | The choices on "After work stops". | `math/docs/gather.js`, `screens/plan/later-top.js` | `math/people/book.js`, `math/retire/after.js`, `math/retire/retireways.js`, `math/today/audit.js`, `screens/me/export.js`, `screens/plan/later.js`, `screens/plan/markets.js` |
| `goals` | Goals beyond the first one (name: its own name, when the travel agent suggested it). when: 'y1', 'y2', 'y3' or 'y5' (years from now), 'age:70' (at that age), or with no date 'before' or 'after' work stops. repeat: for a goal after work stops, how many years in a row it is spent (1 when left out). | `math/plan/forecast.js`, `screens/plan/goals.js`, `screens/plan/stops.js` | `math/plan/goalplans.js`, `math/plan/suggest.js`, `math/today/audit.js`, `math/today/levels.js` |
| `months` | What bank files showed, by month ('2026-11'). At most 24. | `math/money/actual.js` | `math/docs/gather.js`, `math/people/book.js`, `math/plan/life.js`, `math/plan/outlook.js`, `math/today/focus.js`, `math/today/progress.js`, `math/today/safe.js`, `screens/money/actual.js` |
| `seen` | DEVICE ONLY unless shared. What each place got each month, by place name. Not saved to the account unless sharePlaces is on. | `math/core/device.js`, `math/money/actual.js` | `math/money/joy.js`, `math/whatif/budget.js`, `screens/money/actual.js` |
| `places` | DEVICE ONLY unless shared. The group the person picked for a place. | `math/core/device.js`, `screens/money/actual.js` | none |
| `paySeen` | The paycheck the files showed. | `math/money/actual.js` | `screens/money/actual.js` |
| `learnedAt` | When a file was last added. | `math/money/actual.js` | none |
| `joy` | Joy taps, 1 to 5, by spending group or 'place:name' (those stay on the device). | `math/core/device.js`, `math/people/bookin.js`, `screens/money/joy.js` | `math/money/joy.js`, `math/plan/valuesplan.js` |
| `values` | What matters to you: the area picked in each pair ('home\|fun': 'home'), each spending group as 'fixed', 'trim' or 'drop', each goal firm or flexible on price and on date, the picks for the ideal life, the person's own trim share, done once they tapped Done, and no: the travel agent's suggestions marked "Not for me" (ids of data/suggest.json). | `screens/plan/goals.js`, `screens/plan/values.js` | `math/core/rules.js`, `math/plan/suggest.js`, `math/plan/values.js` |
| `curve` | The step each line sits on, by group or 'place:name': 'survival', 'comforts', 'luxuries' or 'past'. | `math/core/device.js`, `screens/money/joy.js` | `math/money/joy.js` |
| `share` | Share the plan with the coach. On unless turned off. | `screens/me/account.js`, `screens/people/invite.js` | `main.js` |
| `sharePlaces` | Also save the names of places to the account. Off unless turned on. | `screens/me/account.js` | `math/core/device.js` |
| `pageName` | The name printed at the top of the one-page plan. | `screens/plan/onepage.js` | none |
| `pay` | One paycheck, as the paycheck page holds it: gross, every, varies (the pay changes, so gross is a usual paycheck), w4 { step2, step3, a, b, c }, pretax and after (each line of one paycheck), stub (the lines of the real stub, to compare), and st (how sure each number is). | none | `math/docs/docfields.js`, `math/tax/payyear.js`, `screens/money/paycheck.js`, `screens/money/tax-fields.js` |
| `taxx` | What the tax view knows beyond the answers: ira and hsaDirect (paid in by hand), tuition and tuitionEarly, benefits, pension and withdrawals (a year, once retired), benchmark (the marketplace plan for a year), withheld (box 2 of a W-2), left (paychecks still to come), earlier (this job so far this year) and prior (a job left this year), and st. | none | `math/tax/moneyin.js`, `math/tax/paycheck.js`, `math/tax/taxview.js`, `screens/money/paycheck-year.js`, `screens/money/paycheck.js`, `screens/money/tax-fields.js`, `screens/money/taxview.js` |
| `docs` | Bring your documents: each value a document gave, by field (v: a number or a short pick, from: the kind of document, sure: the person said it is right, line: the id of the card, loan or account it belongs to), and the kinds of document seen. Never the file, its name or its text. | `math/docs/docfields.js` | `math/docs/doccheck.js`, `math/docs/doclist.js`, `math/docs/photoread.js` |

## One debt (`debts`)

| Key | What it holds |
| --- | --- |
| `id` | Made when the row is added. |
| `kind` | A DEBT_KINDS of core/rules.js: card, student, car, mortgage, personal, payday, medical, bnpl, family, other. |
| `bal` | What is owed today. |
| `rate` | The interest rate, as a share (0.24 is 24%). |
| `min` | The payment each month. |
| `inst` | The bank or company. |
| `name` | A nickname ("Sapphire"). |
| `pif` | A card paid in full each month: it is not a debt to pay off. |
| `fee` | A card's yearly fee. |
| `fed` | A student loan: true federal, false private. Not set: federal unless the lender is private. |
| `own` | In a couple: 'me', 'partner' or 'both'. |
| `limit` | A card's credit limit. |
| `rough` | The balance is a guess. |
| `promo` | A 0% promo rate is on. |
| `promoEnd` | The month the promo ends ('2027-03'). |
| `after` | The rate after the promo ends (afterRate in math/core/picture.js). |
| `at` | The day the balance last changed (store.js sets it). |
| `status` | One of STATUSES in math/core/rules.js. 'paid' and 'closed' take it out of every number. |
| `biz` | It belongs to the business: shown apart, left out of the personal numbers. |
| `payer` | A business debt only. 'me': the person pays it for now, so its minimum is in their month. |
| `role` | The job a card does, one of JOBS.card in math/core/rules.js: 'main', 'bills' or 'backup'. |
| `st` | How sure each number is: 'rough', 'close', 'exact' or 'skip', by field. |

## One account (`accounts`)

| Key | What it holds |
| --- | --- |
| `id` | Made when the row is added. |
| `kind` | One of ACCOUNT_KINDS in math/core/rules.js: checking, savings, hysa, cashhome, k401, ira, roth, hsa, brokerage, crypto, home, otheracct. |
| `bal` | What is in it today. |
| `inst` | The bank or company. |
| `name` | A nickname. |
| `apy` | What savings earn a year, as a share (0.04). |
| `apyPromo` | A higher starting rate, and |
| `apyEnd` | the month it ends. |
| `bonus` | A sign-up bonus still to earn, and |
| `bonusBy` | the day to earn it by. |
| `mfee` | A monthly fee, and |
| `minbal` | the balance that waives it. |
| `rough` | The balance is a guess. |
| `at` | The day the balance last changed (store.js sets it). |
| `own` | In a couple: 'me', 'partner' or 'both'. |
| `status` | One of STATUSES in math/core/rules.js. 'closed' takes it out; 'locked' is cash you cannot reach. |
| `role` | The job the account does, one of JOBS in math/core/rules.js (where pay lands, the bills, the cushion). |
| `biz` | It belongs to the business: shown apart, left out of the personal numbers. |
| `st` | How sure each number is, by field. |

## After work stops (`later`)

| Key | What it holds |
| --- | --- |
| `way` | How the money is taken: 'steady', 'guard' (guardrails) or 'flex' (ease after a down year). |
| `draw` | The share of the pile taken in the first year (0.04). |
| `stocks` | The share in stocks (0.75). |
| `claim` | The age Social Security starts: 62, 67 or 70. |
| `stop` | The age work stops, when one was tapped in place of the age the plan gets there. |
| `scene` | Social Security's future: 'full', 'cut' or 'none'. |
| `health` | Health insurance a month before 65. |
| `part` | Part-time pay a month after work stops. |
| `fat` | Fat FI, as a multiple of today's spending (1.5 and up). |
| `partCover` | "My part-time work would cover my health insurance": Barista FI leaves out your own cover before 65. |

## One month from bank files (`months`)

| Key | What it holds |
| --- | --- |
| `g` | Spending by group (spend_home, spend_food, spend_move, spend_bills, spend_fun). |
| `pay` | Paychecks in the month. |
| `debt` | Card and loan payments (left out of spending). |
| `left` | Transfers and the rest left out of spending. |
| `rows` | How many rows the files had for the month. |
| `days` | How many days of the month the files cover. |
| `to` | The last day of the month the files reach ('2026-12-09'). |

## The answers (`a`)

One key for each question. The level is when the app asks it: 1 is the first run, 2 to 4 come later.

| Key | Level | Round | The question | Kind | Read by |
| --- | --- | --- | --- | --- | --- |
| `why` | 1 | About you | What brought you here today? | multi | `flow.js`, `math/people/coach.js`, `math/today/focus.js`, `math/today/passes.js`, `screens/today/plan.js` |
| `age` | 1 | About you | How old are you? | amount (years) | `math/core/debt.js`, `math/core/income.js`, `math/core/picture.js`, `math/core/rough.js`, `math/money/accounts.js`, `math/people/book.js`, `math/plan/depth.js`, `math/plan/forecast.js`, `math/plan/goalplans.js`, `math/plan/heartbeat.js`, `math/plan/life.js`, `math/plan/map.js`, `math/plan/onepage.js`, `math/plan/outlook.js`, `math/plan/ratios.js`, `math/plan/rises.js`, `math/plan/suggest.js`, `math/retire/after.js`, `math/retire/fi.js`, `math/retire/later.js`, `math/retire/retire.js`, `math/retire/social.js`, `math/retire/spendlearn.js`, `math/tax/tax.js`, `math/tax/taxrules.js`, `math/today/audit.js`, `math/today/five.js`, `math/today/gaps.js`, `math/today/path.js`, `math/today/safe.js`, `math/today/today.js`, `math/today/todo.js`, `math/today/worth.js`, `math/whatif/advice.js`, `math/whatif/decks.js`, `math/whatif/scen.js`, `math/whatif/sims-money.js`, `math/whatif/sims.js`, `screens/people/livecall.js`, `screens/plan/goals.js` |
| `work` | 1 | About you | What do you do right now? | multi | `math/core/edges.js`, `math/core/flow.js`, `math/core/income.js`, `math/core/rough.js`, `math/core/waits.js`, `math/money/accounts.js`, `math/money/stuff.js`, `math/plan/forecast.js`, `math/plan/onepage.js`, `math/plan/pieces.js`, `math/plan/ratios.js`, `math/plan/valuelist.js`, `math/tax/payyear.js`, `math/tax/tax.js`, `math/today/audit.js`, `math/today/five.js`, `math/today/focus.js`, `math/today/gaps.js`, `math/today/moves.js`, `math/today/passes.js`, `math/today/path.js`, `math/whatif/advice.js`, `math/whatif/sims-money.js`, `screens/money/sections.js`, `screens/money/sources.js`, `screens/people/editor.js` |
| `work_main` | 1 | About you | Which brings in the most money? | pick | `math/core/income.js` |
| `school_done` | 1 | About you | When do you expect to finish school? | pick | `math/core/edges.js` |
| `school_covers` | 1 | About you | Who covers your costs right now? | multi | none |
| `couple` | 1 | About you | Who is this plan for? | pick | `flow.js`, `math/core/income.js`, `math/core/picture.js`, `math/core/rough.js`, `math/docs/docfields.js`, `math/money/accounts.js`, `math/money/actual.js`, `math/people/book.js`, `math/plan/suggest.js`, `math/retire/retire.js`, `math/tax/tax.js`, `math/today/audit.js`, `math/today/five.js`, `math/today/passes.js` |
| `pay_every` | 1 | Money coming in | How often do you get paid? | pick | `flow.js`, `math/core/edges.js`, `math/core/rough.js`, `math/docs/docfields.js`, `math/docs/doclist.js`, `math/money/actual.js`, `math/money/stuff.js`, `math/tax/payyear.js`, `math/tax/tax.js`, `math/today/worth.js`, `screens/money/paycheck.js` |
| `in_total` | 1 | Money coming in | All together, about how much lands in your bank in a month? | amount | `math/core/guess.js`, `math/core/picture.js`, `math/core/rough.js`, `math/docs/gather.js` |
| `pay_amt` | 1 | Money coming in | About how much lands in your bank each payday? | amount | `math/core/rough.js`, `math/docs/doclist.js`, `math/docs/gather.js`, `math/money/actual.js`, `math/plan/pieces.js`, `math/tax/tax.js`, `math/today/worth.js`, `screens/money/paycheck.js` |
| `tax_aside` | 1 | Money coming in | Is tax already out of that number? | pick | `math/docs/gather.js`, `math/plan/pieces.js`, `math/tax/tax.js` |
| `slow_month` | 1 | Money coming in | In a slow month, what comes in? | amount | `math/core/picture.js`, `math/money/stuff.js` |
| `between_in` | 1 | Money coming in | Since you're between jobs: what comes in each month? | amount | `math/core/income.js` |
| `between_for` | 1 | Money coming in | How long will that keep coming in? | pick | `math/core/income.js`, `math/today/audit.js` |
| `next_when` | 1 | Money coming in | When do you think your next job starts? | pick | `math/core/flow.js`, `math/plan/forecast.js` |
| `next_pay` | 1 | Money coming in | About how much will the next job bring in a month? | amount | `math/core/flow.js`, `math/plan/forecast.js`, `math/plan/ratios.js` |
| `p_work` | 1 | Money coming in | How does your partner make money? | pick | `math/core/rough.js`, `math/today/gaps.js` |
| `p_pay_every` | 1 | Money coming in | How often does your partner get paid? | pick | `flow.js` |
| `p_pay_amt` | 1 | Money coming in | About how much of theirs lands each payday? | amount | `math/docs/gather.js` |
| `p_between_in` | 1 | Money coming in | Since your partner is between jobs: what comes in for them each month? | amount | `math/core/picture.js` |
| `spend_total` | 1 | Money going out | All together, about how much goes out in a month? | amount | `flow.js`, `math/core/guess.js`, `math/core/picture.js`, `math/core/rough.js`, `math/docs/gather.js`, `math/money/keep.js`, `math/retire/fi.js`, `math/today/worth.js` |
| `home` | 1 | Split up your spending | Where do you live? | pick | `math/core/edges.js`, `math/core/picture.js`, `math/core/rules.js`, `math/core/waits.js`, `math/money/stuff.js`, `math/people/book.js`, `math/plan/goalplans.js`, `math/plan/onepage.js`, `math/plan/ratios.js`, `math/plan/rises.js`, `math/plan/suggest.js`, `math/plan/valuelist.js`, `math/today/levels.js`, `math/whatif/advice.js`, `math/whatif/scen.js`, `screens/money/ledger-line.js`, `screens/money/ledger.js`, `screens/money/statements.js` |
| `move_out` | 1 | Split up your spending | Do you plan to move out? | pick | `math/core/edges.js`, `math/plan/forecast.js`, `math/today/gaps.js`, `math/whatif/decks.js` |
| `spend_home` | 1 | Split up your spending | Home: rent plus utilities | amount | `math/core/edges.js`, `math/core/flow.js`, `math/core/guess.js`, `math/core/picture.js`, `math/core/rules.js`, `math/money/actual.js`, `math/money/cardfit.js`, `math/money/keep.js`, `math/people/book.js`, `math/plan/ratios.js`, `math/plan/rises.js`, `math/plan/valuelist.js`, `math/plan/valuesplan.js`, `math/retire/fi.js`, `math/whatif/decks.js`, `math/whatif/habits.js`, `math/whatif/sims-money.js`, `math/whatif/sims.js`, `screens/money/statements.js` |
| `own_place` | 1 | Split up your spending | What would a place of your own cost a month? | amount | `math/core/edges.js`, `math/today/gaps.js`, `math/whatif/sims-money.js` |
| `accounts` | 1 | What you have | Where is your money? | ledger | `flow.js`, `math/core/flow.js`, `math/core/guess.js`, `math/core/picture.js`, `math/core/waits.js`, `math/docs/doccheck.js`, `math/docs/docfields.js`, `math/docs/gather.js`, `math/money/keep.js`, `math/people/book.js`, `math/people/bookin.js`, `math/people/coach.js`, `math/people/live.js`, `math/people/together.js`, `math/plan/depth.js`, `math/plan/map.js`, `math/plan/pieces.js`, `math/retire/fi.js`, `math/today/audit.js`, `math/today/five.js`, `math/today/moves.js`, `math/today/passes.js`, `math/today/sharpen.js`, `screens/ask/roads.js`, `screens/money/jobs.js`, `screens/money/ledger-add.js`, `screens/money/ledger.js`, `store.js` |
| `have_total` | 1 | What you have | All together, about how much cash do you have? | amount | `math/core/guess.js`, `math/core/picture.js` |
| `balances` | 1 | Each account and debt | About how much is in each one? | pad | none |
| `accounts_amt` | 1 | Each account and debt | Still blank: about how much is in each? | ledger | none |
| `debts` | 1 | What you owe | What do you owe? | ledger | `flow.js`, `math/core/flow.js`, `math/core/guess.js`, `math/core/picture.js`, `math/core/waits.js`, `math/docs/doccheck.js`, `math/docs/docfields.js`, `math/docs/gather.js`, `math/people/book.js`, `math/people/bookin.js`, `math/people/coach.js`, `math/people/live.js`, `math/people/together.js`, `math/plan/depth.js`, `math/plan/map.js`, `math/plan/pieces.js`, `math/today/audit.js`, `math/today/moves.js`, `math/today/passes.js`, `math/today/sharpen.js`, `math/whatif/advice.js`, `math/whatif/budget.js`, `screens/ask/roads.js`, `screens/ask/total.js`, `screens/money/ledger-add.js`, `screens/money/ledger.js`, `screens/plan/plan-cards.js`, `store.js` |
| `owe_total` | 1 | What you owe | All together, about how much do you owe? | amount | `math/core/guess.js`, `math/core/picture.js` |
| `home_loan_in` | 1 | What you owe | Is your mortgage payment in the spending you gave? | pick | `math/core/guess.js` |
| `debts_amt` | 1 | Each account and debt | Still blank: what do you owe on each? | ledger | none |
| `rates` | 1 | What you owe | About what rate does each one charge? | rates | `flow.js` |
| `loans_paused` | 1 | What you owe | Are your student loans paused while you are in school? | pick | `math/core/edges.js`, `math/core/picture.js`, `math/today/moves.js` |
| `retire_monthly` | 1 | From your pay stub | Does money go to retirement before your pay lands? | amount | `math/core/picture.js`, `math/core/waits.js`, `math/docs/docfields.js`, `math/money/accounts.js`, `math/people/book.js`, `math/plan/depth.js`, `math/plan/forecast.js`, `math/plan/ratios.js`, `math/plan/values.js`, `math/retire/later.js`, `math/retire/retire.js`, `math/retire/retireways.js`, `math/tax/tax.js`, `math/tax/taxview.js`, `math/today/five.js`, `math/today/moves.js`, `math/today/todo.js`, `math/whatif/budget.js`, `math/whatif/habits.js`, `math/whatif/sims-money.js` |
| `match` | 1 | Your future | Does your job match what you put in a 401(k)? | pick | `math/core/income.js`, `math/docs/docfields.js`, `math/docs/gather.js`, `math/money/accounts.js`, `math/money/found.js`, `math/people/book.js`, `math/people/live.js`, `math/plan/map.js`, `math/plan/pieces.js`, `math/tax/taxview.js`, `math/today/focus.js`, `math/today/levels.js`, `math/today/moves.js`, `math/today/path.js`, `math/today/today.js`, `math/today/todo.js`, `math/today/worth.js` |
| `match_amt` | 1 | From your pay stub | About how much does your job add a month? | amount | `math/core/picture.js`, `math/docs/docfields.js`, `math/docs/gather.js`, `math/people/book.js`, `math/plan/forecast.js`, `math/plan/ratios.js`, `math/retire/later.js`, `math/retire/retire.js`, `math/retire/retireways.js`, `math/today/worth.js`, `math/whatif/sims-money.js`, `math/whatif/sims.js` |
| `p_retire_monthly` | 1 | From your pay stub | Does any of their pay go to retirement first? | amount | none |
| `p_match_amt` | 1 | From your pay stub | About how much does their job add to their 401(k) a month? | amount | none |
| `retire_age` | 1 | Your future | When would you like work to be optional? | amount (years) | `math/core/income.js`, `math/people/book.js`, `math/plan/depth.js`, `math/plan/goalplans.js`, `math/plan/life.js`, `math/plan/outlook.js`, `math/plan/pieces.js`, `math/retire/after.js`, `math/retire/fi.js`, `math/retire/later.js`, `math/retire/retire.js`, `math/retire/spendlearn.js`, `math/today/audit.js`, `math/today/worth.js`, `math/whatif/budget.js`, `math/whatif/decks.js`, `math/whatif/scen.js`, `math/whatif/sims-money.js`, `math/whatif/sims.js`, `screens/people/livecall.js`, `screens/plan/later-top.js` |
| `spend_split` | 1 | Split up your spending | About where does it go? | split | none |
| `spend_food` | 1 | Split up your spending | Food: groceries and eating out | amount | `math/core/flow.js`, `math/core/picture.js`, `math/core/rules.js`, `math/money/actual.js`, `math/today/safe.js`, `math/whatif/decks.js`, `math/whatif/habits.js`, `screens/money/statements.js` |
| `spend_move` | 1 | Split up your spending | Getting around | amount | `math/core/flow.js`, `math/core/picture.js`, `math/core/rules.js`, `math/money/actual.js`, `math/today/safe.js`, `math/whatif/decks.js`, `screens/money/statements.js` |
| `spend_bills` | 1 | Split up your spending | Bills and subscriptions | amount | `math/core/flow.js`, `math/core/picture.js`, `math/core/rules.js`, `math/money/actual.js`, `math/today/gaps.js`, `screens/money/statements.js` |
| `spend_fun` | 1 | Split up your spending | Fun and everything else | amount | `math/core/flow.js`, `math/core/picture.js`, `math/core/rules.js`, `math/money/actual.js`, `math/plan/depth.js`, `math/today/gaps.js`, `math/today/moves.js`, `math/today/safe.js`, `screens/money/statements.js` |
| `sources` | 1 | Your life and protection | Does anything else come in? | sources | `flow.js`, `math/core/waits.js`, `math/people/together.js`, `math/plan/pieces.js`, `math/today/audit.js`, `screens/ask/ask.js`, `store.js` |
| `dependents` | 1 | Your life and protection | Does anyone count on your money? | multi | `math/core/edges.js`, `math/core/picture.js`, `math/money/accounts.js`, `math/money/cardfit.js`, `math/money/stuff.js`, `math/plan/onepage.js`, `math/plan/outlook.js`, `math/plan/pieces.js`, `math/plan/suggest.js`, `math/plan/values.js`, `math/tax/tax.js`, `math/tax/taxrules.js`, `math/today/gaps.js` |
| `support_amt` | 1 | Your life and protection | How much goes to your parent or relative each month? | amount | `math/core/edges.js`, `math/core/picture.js`, `math/money/cardfit.js`, `math/money/stuff.js`, `math/plan/values.js` |
| `support_how` | 1 | Your life and protection | Is that steady, or as needed? | pick | `math/core/edges.js` |
| `support_grow` | 1 | Your life and protection | Do you expect it to grow? | pick | `math/core/edges.js` |
| `behind` | 1 | Three quick checks | Is any debt past due or in collections? | pick | `math/docs/gather.js`, `math/today/checks.js` |
| `safety` | 1 | Your life and protection | What do you have in place? | group | `math/plan/valuelist.js` |
| `autopay` | 1 | Your life and protection | Are your minimums on autopay? | pick | `math/plan/outlook.js`, `math/today/gaps.js`, `math/today/levels.js`, `math/today/moves.js`, `math/today/todo.js` |
| `checks` | 1 | Three quick checks | Three quick checks | group | none |
| `health` | 1 | Three quick checks | Do you have health insurance? | pick | `math/docs/doclist.js`, `math/docs/docpaper.js`, `math/docs/gather.js`, `math/plan/outlook.js`, `math/plan/pieces.js`, `math/retire/after.js`, `math/tax/taxview.js`, `math/today/checks.js`, `math/today/moves.js`, `math/today/passes.js`, `screens/docs/docs-taps.js`, `screens/money/taxview.js`, `screens/plan/later.js` |
| `cover` | 1 | Three quick checks | If your income stopped today, how long could you cover your bills? | pick | `math/people/live.js`, `math/people/together.js`, `math/retire/retireplan.js`, `math/today/focus.js`, `math/today/path.js`, `math/today/today.js` |
| `deductible` | 1 | Your life and protection | What's your highest deductible? | amount | `math/core/picture.js`, `math/docs/gather.js`, `math/today/gaps.js` |
| `life` | 1 | Your life and protection | Do you have life insurance? | pick | `main.js`, `math/plan/life.js`, `math/plan/onepage.js`, `math/plan/outlook.js`, `math/plan/pieces.js`, `math/plan/values.js`, `math/tax/moneyin.js`, `math/today/gaps.js`, `math/today/path.js`, `math/today/worth.js`, `places.js`, `screens/plan/life.js`, `screens/plan/stops.js`, `screens/plan/values.js`, `screens/today/recur.js` |
| `benef` | 1 | Your life and protection | Did you name who gets your accounts? | pick | `math/plan/outlook.js`, `math/plan/pieces.js`, `math/today/moves.js`, `math/today/worth.js` |
| `feel` | 1 | Your life and protection | How do you feel about money right now? | pick | `math/people/coach.js`, `screens/today/recur.js`, `store.js` |
| `ret_spend` | 2 | Sharpen your plan | Once work is optional, what will you spend compared to now? | pick | `math/people/book.js`, `math/plan/forecast.js`, `math/retire/after.js`, `math/retire/fi.js`, `math/retire/retire.js`, `math/tax/tax.js` |
| `yearly` | 2 | Sharpen your plan | About how much a year goes to things that don't come every month? | amount (year) | `math/core/picture.js`, `math/docs/gather.js`, `math/money/actual.js`, `math/money/stuff.js`, `math/people/book.js`, `math/plan/pieces.js` |
| `save_now` | 2 | Sharpen your plan | Outside your retirement plan, how much do you actually put away each month? | amount | `math/core/picture.js`, `math/plan/values.js` |
| `goal_kind` | 2 | Sharpen your plan | Anything big coming up in the next few years? | pick | `math/plan/goalmoves.js`, `math/plan/goalplans.js`, `math/plan/pieces.js`, `math/today/levels.js`, `screens/whatif/outlook.js` |
| `goal_amt` | 2 | Sharpen your plan | About how much will it cost? | amount | `math/plan/goalplans.js`, `math/plan/pieces.js` |
| `goal_help` | 2 | Sharpen your plan | Will anyone else cover part of that? | amount | `math/plan/goalplans.js` |
| `goal_when` | 2 | Sharpen your plan | When? | pick | `math/plan/goalplans.js`, `math/plan/pieces.js` |
| `filing` | 3 | Pay, taxes and Social Security | How do you file your taxes? | pick | `math/docs/doclist.js`, `math/plan/pieces.js`, `math/retire/social.js`, `math/retire/stopwork.js`, `math/tax/payyear.js`, `math/tax/tax.js`, `math/tax/taxview.js`, `math/today/safe.js`, `math/whatif/sims-money.js`, `math/whatif/sims.js`, `screens/money/paycheck.js`, `screens/money/tax-fields.js`, `screens/money/taxview.js`, `screens/plan/later-top.js` |
| `state` | 3 | Pay, taxes and Social Security | Where do you pay state income tax? | pick | `math/core/homes.js`, `math/docs/doclist.js`, `math/docs/docpaper.js`, `math/people/book.js`, `math/plan/pieces.js`, `math/retire/after.js`, `math/retire/retireways.js`, `math/retire/social.js`, `math/retire/stopwork.js`, `math/tax/paycheck.js`, `math/tax/payyear.js`, `math/tax/tax.js`, `math/tax/taxview.js`, `math/today/audit.js`, `math/today/gaps.js`, `math/today/safe.js`, `math/whatif/sims-money.js`, `math/whatif/sims.js`, `screens/money/paycheck.js`, `screens/money/tax-fields.js`, `screens/money/taxview.js`, `screens/plan/later-top.js`, `screens/whatif/outlook.js` |
| `state_rate` | 3 | Pay, taxes and Social Security | About what is your state's income tax rate? | rate | `math/tax/payyear.js`, `math/tax/tax.js`, `screens/money/tax-fields.js`, `screens/plan/later-top.js` |
| `gross` | 3 | Pay, taxes and Social Security | What is your pay for a year, before anything comes out? | amount | `math/docs/docfields.js`, `math/docs/doclist.js`, `math/docs/docpaper.js`, `math/docs/docsums.js`, `math/people/book.js`, `math/tax/paycheck.js`, `math/tax/tax.js`, `math/today/worth.js`, `screens/docs/docs-taps.js`, `screens/money/paycheck.js`, `screens/money/tax-fields.js` |
| `roth_split` | 3 | Pay, taxes and Social Security | The money that goes to retirement from your pay: how does it go in? | pick | `math/docs/docfields.js`, `math/retire/later.js`, `math/retire/retireways.js`, `math/tax/tax.js` |
| `hsa_ok` | 3 | Pay, taxes and Social Security | Does your health plan come with a health savings account (HSA)? | pick | `math/docs/docfields.js`, `math/money/accounts.js`, `math/tax/tax.js`, `math/tax/taxview.js`, `math/today/gaps.js` |
| `hsa_put` | 3 | Pay, taxes and Social Security | About how much goes into your HSA in a year? | amount | `math/docs/docfields.js`, `math/money/accounts.js`, `math/tax/tax.js`, `math/tax/taxview.js`, `math/today/gaps.js` |
| `kids_n` | 3 | Pay, taxes and Social Security | How many of your kids are under 17? | amount (count) | `math/tax/tax.js`, `math/tax/taxrules.js` |
| `care_year` | 3 | Pay, taxes and Social Security | About how much do you pay for child care in a year, so you can work? | amount | `math/tax/tax.js`, `math/tax/taxrules.js` |
| `care_kids` | 3 | Pay, taxes and Social Security | How many kids under 13 is that for? | amount (count) | `math/tax/tax.js`, `math/tax/taxrules.js` |
| `prop_tax` | 3 | Pay, taxes and Social Security | About how much is your property tax for a year? | amount | `math/tax/tax.js` |
| `giving_on` | 3 | Pay, taxes and Social Security | Keep giving in view beside your road? | pick | `math/core/picture.js`, `math/plan/values.js`, `math/tax/tax.js`, `math/today/path.js`, `screens/plan/road.js` |
| `rent_day` | 3 | Pay, taxes and Social Security | What day of the month does your rent or mortgage leave? | pick | `math/money/keep.js`, `math/whatif/habits.js` |
| `min_day` | 3 | Pay, taxes and Social Security | Around what day do most of your debt payments leave? | pick | `math/money/keep.js`, `math/whatif/habits.js` |
| `family_help` | 3 | Pay, taxes and Social Security | If you were in real trouble, about how much could family help with? | amount | `math/plan/depth.js` |
| `family_sure` | 3 | Pay, taxes and Social Security | How sure is that help? | pick | `math/plan/depth.js` |
| `forks` | 3 | Pay, taxes and Social Security | What is weighing on you right now? | multi | `math/today/todo.js` |
| `bandwidth` | 3 | Pay, taxes and Social Security | How much can you take on right now? | pick | `math/today/todo.js` |
| `giving_year` | 3 | Pay, taxes and Social Security | About how much do you give in a year? | amount | `math/core/picture.js`, `math/plan/depth.js`, `math/plan/values.js`, `math/tax/tax.js`, `math/today/path.js` |
| `ss_pia` | 3 | Pay, taxes and Social Security | What does Social Security say you will get a month at full retirement age? | amount | `math/retire/stopwork.js`, `screens/plan/later-top.js` |
| `p_age` | 3 | Pay, taxes and Social Security | How old is your partner? | amount (years) | `math/people/book.js`, `math/plan/depth.js`, `math/plan/onepage.js`, `math/retire/after.js`, `math/tax/tax.js`, `math/today/path.js` |
| `p_stop` | 3 | Pay, taxes and Social Security | When work is optional for you, does your partner keep working? | pick | `math/plan/forecast.js`, `math/retire/later.js`, `math/retire/social.js` |
| `p_ss_pia` | 3 | Pay, taxes and Social Security | And what does your partner's Social Security statement say, a month? | amount | `math/retire/stopwork.js` |
| `pension` | 3 | Pay, taxes and Social Security | Will a pension pay you once work stops? | pick | `math/plan/pieces.js`, `math/retire/after.js`, `math/retire/retireplan.js`, `math/retire/retireways.js`, `math/retire/stopwork.js`, `screens/money/taxview.js` |
| `pension_amt` | 3 | Pay, taxes and Social Security | What will the pension pay a month? | amount | `math/retire/after.js`, `math/retire/later.js`, `math/retire/retireways.js`, `math/retire/stopwork.js` |
| `pension_age` | 3 | Pay, taxes and Social Security | At what age does it start? | amount (years) | `math/retire/after.js`, `math/retire/later.js`, `math/retire/retireways.js`, `math/retire/stopwork.js` |
| `pension_cola` | 3 | Pay, taxes and Social Security | Does it rise with prices each year? | pick | `math/retire/after.js`, `math/retire/later.js`, `math/retire/retireways.js`, `math/retire/stopwork.js` |
| `will` | 4 | Protection and papers | Do you have a will? | pick | `math/plan/outlook.js`, `math/plan/pieces.js`, `math/today/gaps.js`, `math/today/worth.js` |
| `proxy` | 4 | Protection and papers | Have you named someone to decide for you if you can't? | pick | `math/plan/outlook.js`, `math/plan/pieces.js`, `math/today/gaps.js` |
| `disability` | 4 | Protection and papers | If you couldn't work for a year, would insurance pay part of your income? | pick | `math/plan/outlook.js`, `math/plan/pieces.js`, `math/today/gaps.js`, `math/today/worth.js` |
| `life_amt` | 4 | Protection and papers | About how much life insurance do you have? | amount | `math/plan/onepage.js`, `math/plan/outlook.js`, `math/plan/pieces.js`, `math/today/gaps.js` |
| `work_hours` | 5 | Your real hourly wage | In a usual week, how many hours do you really work? | amount (count) | `math/money/joy.js` |
| `commute` | 5 | Your real hourly wage | How many hours a week go to getting to work and back? | amount (count) | `math/money/joy.js` |
| `work_costs` | 5 | Your real hourly wage | What does working cost you each month? | amount | `math/money/joy.js` |
