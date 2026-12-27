# The plan, key by key

Made by `node tools/app_plan.mjs` from `js/types.js`, `data/questions.json` and the code. Do not edit by hand:
change `js/types.js` (what a key holds) and run the tool. `test/plan.dict.test.js` fails when this file is old.

The SLAM app keeps one object, the plan (`js/store.js`). Every screen reads it and every change goes through
`store.change`. This file says what is on it.

## The plan

| Key | What it holds | Written by | Read by |
| --- | --- | --- | --- |
| `v` (always there) | The version of this shape. 1. | none | `math/photoread.js` |
| `a` (always there) | The answers, by question id (data/questions.json). PLAN.md lists each one. | `math/bookin.js`, `math/docfields.js`, `math/guess.js`, `math/income.js`, `math/scen.js`, `math/together.js`, `screens/actual.js`, `screens/keep.js`, `screens/ledger-add.js`, `screens/ledger-line.js`, `screens/ledger.js`, `screens/plan.js`, `screens/recur.js`, `screens/roads.js`, `store.js` | `flow.js`, `math/accounts.js`, `math/actual.js`, `math/advice.js`, `math/after.js`, `math/audit.js`, `math/book.js`, `math/cardfit.js`, `math/checks.js`, `math/coach.js`, `math/decks.js`, `math/depth.js`, `math/doccheck.js`, `math/edges.js`, `math/fi.js`, `math/five.js`, `math/flow.js`, `math/focus.js`, `math/forecast.js`, `math/found.js`, `math/gaps.js`, `math/gather.js`, `math/goalplans.js`, `math/habits.js`, `math/homes.js`, `math/keep.js`, `math/later.js`, `math/levels.js`, `math/moves.js`, `math/onepage.js`, `math/outlook.js`, `math/passes.js`, `math/path.js`, `math/payyear.js`, `math/picture.js`, `math/pieces.js`, `math/ratios.js`, `math/retire.js`, `math/retireways.js`, `math/rises.js`, `math/safe.js`, `math/sharpen.js`, `math/sims-money.js`, `math/sims.js`, `math/social.js`, `math/stage.js`, `math/states.js`, `math/stopwork.js`, `math/stuff.js`, `math/suggest.js`, `math/tax.js`, `math/taxrules.js`, `math/taxview.js`, `math/todo.js`, `math/values.js`, `math/waits.js`, `math/worth.js`, `screens/amount.js`, `screens/ask.js`, `screens/later-top.js`, `screens/livecall.js`, `screens/paycheck.js`, `screens/sections.js`, `screens/sources.js`, `screens/statements.js`, `screens/tax-fields.js`, `screens/taxview.js`, `screens/total.js` |
| `st` (always there) | How sure each typed answer is, by question id: 'rough', 'close', 'exact', 'skip'. | `math/bookin.js`, `math/docfields.js`, `math/guess.js`, `math/income.js`, `math/together.js`, `screens/actual.js`, `screens/ask.js`, `screens/ledger-fields.js`, `screens/profile.js`, `screens/roads.js`, `store.js` | `flow.js`, `math/audit.js`, `math/coach.js`, `math/five.js`, `math/gather.js`, `math/keep.js`, `math/sharpen.js`, `math/stuff.js`, `screens/docs-taps.js`, `screens/later-top.js`, `screens/tax-fields.js` |
| `debts` (always there) | What you owe. | `math/doccredit.js`, `screens/ledger-add.js`, `screens/ledger-line.js`, `screens/ledger.js`, `screens/roads.js` | `flow.js`, `math/audit.js`, `math/cardfit.js`, `math/doclist.js`, `math/five.js`, `math/forecast.js`, `math/gaps.js`, `math/gather.js`, `math/guess.js`, `math/keep.js`, `math/live.js`, `math/moves.js`, `math/outlook.js`, `math/passes.js`, `math/picture.js`, `math/tax.js`, `math/todo.js`, `math/together.js`, `math/waits.js`, `math/worth.js`, `screens/plan-cards.js`, `screens/plan.js`, `screens/recur.js`, `screens/statements.js` |
| `accounts` (always there) | What you have. | `screens/ledger-add.js`, `screens/ledger-line.js`, `screens/ledger.js`, `screens/roads.js` | `flow.js`, `math/debt.js`, `math/doclist.js`, `math/flow.js`, `math/gaps.js`, `math/gather.js`, `math/keep.js`, `math/later.js`, `math/moves.js`, `math/passes.js`, `math/picture.js`, `math/pieces.js`, `math/retireways.js`, `math/stuff.js`, `math/together.js`, `math/worth.js`, `screens/plan.js`, `screens/recur.js`, `screens/statements.js` |
| `sources` (always there) | What comes in besides the main paycheck: one line for each source (math/income.js). | `math/income.js`, `screens/sources.js` | `math/audit.js`, `math/coach.js` |
| `done` (always there) | The things to do that were marked, by id: 'done', 'na' (not for me) or 'later' (not now). | `screens/movecard.js`, `screens/plan.js`, `screens/road.js` | `math/keep.js`, `math/moves.js`, `math/path.js`, `math/picture.js`, `math/stage.js`, `math/todo.js` |
| `log` (always there) | Each time a move was marked, in order. | `screens/movecard.js`, `screens/road.js` | `math/coach.js`, `math/daily.js`, `math/moves.js`, `math/stage.js` |
| `started` (always there) | When the first question was answered (a date and time). | `math/together.js`, `screens/start.js` | `main.js`, `math/audit.js`, `math/keep.js`, `screens/ask.js`, `screens/map.js`, `screens/openbars.js`, `screens/pass.js`, `screens/profile.js` |
| `at` | When the plan last changed (a date and time). store.js sets it on every change. | `store.js` | `main.js`, `math/layers.js`, `screens/export.js` |
| `when` | The day each answer last changed, by question id. For the audit. | `screens/keep.js`, `store.js` | `math/audit.js`, `math/daily.js`, `math/keep.js` |
| `days` | Every day an answer or a balance was given or changed (store.js). For the days count. | `store.js` | `math/daily.js` |
| `revealed` | The plan has been shown once: the menu is open from then on. | `screens/reveal.js` | `flow.js`, `main.js`, `screens/account.js`, `screens/ledger-add.js`, `screens/ledger.js`, `screens/openbars.js`, `screens/part.js`, `screens/pass.js`, `screens/profile.js` |
| `way` | How the questions are asked: 'three' for the three passes (data.passes). Left out: the usual way. | `screens/pass.js` | `flow.js` |
| `guessed` | The three passes: what the person guessed is left each month, before they saw it (math/passes.js). | `screens/pass.js` | `math/passes.js` |
| `saw` | The graph at the end of a part of the questions, by part: the day it was shown. | `screens/part.js`, `screens/pass.js` | none |
| `mode` | Which benchmarks the ratios use: 'traditional' or 'fire'. | none | `screens/reveal.js` |
| `feels` | Each answer to "How do you feel about money?", 1 to 5, with its date. | `screens/recur.js`, `store.js` | `math/daily.js`, `math/levels.js`, `math/outlook.js` |
| `history` | A snapshot at each check-in: the date and the main numbers then. | `screens/recur.js`, `screens/reveal.js` | `math/daily.js`, `math/finish.js`, `math/keep.js`, `math/outlook.js`, `math/progress.js`, `math/stage.js` |
| `life` | The life view: when the person wants each milestone (by id: 'asap', 'y1', 'y2', 'y5', 'age:40' or a month like '2028-06'), the goals in rank order, the view last picked, and the way to each stop picked on the map or on its goal card (by the id of a goal or a life change: 'lean', 'usual' or 'comfortable'; usual when left out); real: the life line shows Real life; tags: what each goal does for the person, by goal id ('adds' or 'frees'); pace: how fast a price goes up, by goal id or spending group: 'slow' or 'fast', usual when left out (math/rises.js). | `math/income.js`, `screens/goalrank.js`, `screens/goals.js`, `screens/life.js`, `screens/rises.js`, `screens/stops.js` | `math/goalplans.js`, `math/layers.js`, `math/life.js`, `math/map.js`, `math/rises.js`, `math/values.js` |
| `filled` | What someone else entered (a coach, or a file started for the person), by question id or "debts:<id>": 'ask' until the person says it is right, then 'yes'. | `math/together.js`, `screens/profile.js`, `store.js` | none |
| `people` | The people on the plan beyond the person and a partner. | `screens/together.js` | `math/audit.js`, `math/income.js` |
| `link` | The share link: on or off, and what the read-only copy also shows (amounts, accounts, owed). | `screens/together.js` | `main.js` |
| `last` | Who made the last change, for the other person on the file. | `store.js` | none |
| `stop` | The last question answered (its id): how far the person got. No value. | `store.js` | none |
| `todos` | To-dos the person or their coach added: a ready-made one (item, from data/setup.json) or their own words, the stage it is at, who added it, and what it is waiting on with a day to check back. | `math/scen.js`, `screens/setup.js` | `math/coach.js`, `math/stage.js`, `math/todo.js` |
| `session` | The session checklist both people see: which session, its kind (math/coach.js SHAPES), the day it started, what was ticked by hand. | `screens/session.js`, `screens/setup.js` | `main.js`, `math/coach.js` |
| `sessions` | The sessions that ended: which, its kind, the days it started and ended, and how much of its checklist got done. | `screens/session.js` | `math/coach.js`, `math/stage.js` |
| `found` | Money found (math/found.js): what it was, the dollars, 'once' or a 'year', the day, and whether the figure is an estimate. | `screens/finish.js`, `screens/movecard.js` | `math/coach.js`, `math/found.js`, `math/stage.js` |
| `fee` | What the coaching cost, set by the coach: the money found is shown next to it. | `screens/finish.js` | `math/found.js` |
| `finished` | The day the coach marked the work finished (math/stage.js). | `screens/finish.js` | `math/finish.js`, `math/stage.js` |
| `flows` | The money log: each move, from where to where (an account or debt id, 'in' for money coming in, 'out' for money spent, with the spending group it was for in g, and in open the places that had no amount yet). Newest first. | `math/keep.js` | `math/daily.js`, `math/safe.js` |
| `covers` | This month's covers ('2026-12'): money moved from one spending group's amount to another's, for this month only (math/safe.js). | `math/safe.js` | none |
| `gather` | What to gather: the person's own tick on a line, by item id: 'have' or 'na'. | `screens/gather.js` | `math/gather.js` |
| `ticks` | Deck cards ticked "I did this", by deck and card id, with the day. | `math/decks.js` | none |
| `quotes` | The person's own number in place of a typical one on a deck card. | `math/decks.js` | `math/after.js`, `math/budget.js` |
| `recaps` | The recaps a coach sent after a call (End call), the last 20. | `screens/livecall.js` | none |
| `scen` | Sim 1, 2 and 3: what each tries on top of Main (slider choices and life changes). Main is the plan itself. | `math/scen.js`, `screens/decks.js`, `screens/livecall.js` | `math/layers.js`, `math/states.js` |
| `yearly` | The year of the last yearly review ("Still true?" for every premise, and the new limits). | `screens/keep.js` | `math/keep.js` |
| `stretches` | Changes ahead added from a simulator (a raise, a move, a child): what changes and when. | `math/scen.js`, `screens/decks.js`, `screens/life.js`, `screens/outlook.js`, `screens/recur.js`, `screens/stops.js` | `math/forecast.js`, `math/heartbeat.js`, `math/layers.js`, `math/life.js`, `math/map.js`, `math/states.js`, `screens/five.js`, `screens/plan.js` |
| `assume` | The person's own return and withdrawal rates. | `math/scen.js` | `math/five.js`, `math/flow.js`, `math/outlook.js`, `math/retire.js`, `math/retired.js` |
| `skills` | The skills done, by skill id, with the day. | `screens/goals.js`, `screens/skills.js` | `math/daily.js`, `math/goalplans.js`, `math/levels.js` |
| `sims` | The last choices in each simulator (by its id) and on a deck card (deck and card id). | `math/decks.js`, `screens/recur.js` | none |
| `reflect` | The four monthly questions, by month ('2026-12'): what you would like to keep next month, and the one thing to do differently (math/habits.js). | `math/decks.js` | `math/habits.js` |
| `gsheet` | The id of the Google Sheet this plan was sent to, in your own Drive (screens/gsheet.js). | `screens/gsheet.js` | none |
| `careful` | A careful month: the day it started and the days ticked. | `math/decks.js` | `math/daily.js`, `math/habits.js` |
| `needs` | Spending groups moved by tap: 'need' or 'want', by group. A group not here is what `values.groups` says of it, else the 50/30/20 guide (isNeed in math/rules.js). | `math/decks.js` | `math/budget.js`, `math/rules.js` |
| `quiz` | Each finished quiz, by quiz id. | `screens/more.js` | none |
| `later` | The choices on "After work stops". | `math/gather.js`, `screens/later-top.js` | `math/after.js`, `math/audit.js`, `math/book.js`, `math/retireways.js`, `screens/export.js`, `screens/later.js`, `screens/markets.js` |
| `goals` | Goals beyond the first one (name: its own name, when the travel agent suggested it). when: 'y1', 'y2', 'y3' or 'y5' (years from now), 'age:70' (at that age), or with no date 'before' or 'after' work stops. repeat: for a goal after work stops, how many years in a row it is spent (1 when left out). | `math/forecast.js`, `screens/goals.js`, `screens/stops.js` | `math/audit.js`, `math/goalplans.js`, `math/levels.js`, `math/suggest.js` |
| `months` | What bank files showed, by month ('2026-11'). At most 24. | `math/actual.js` | `math/book.js`, `math/focus.js`, `math/gather.js`, `math/life.js`, `math/outlook.js`, `math/progress.js`, `math/safe.js`, `screens/actual.js` |
| `seen` | DEVICE ONLY unless shared. What each place got each month, by place name. Not saved to the account unless sharePlaces is on. | `math/actual.js` | `math/budget.js`, `math/joy.js`, `screens/actual.js` |
| `places` | DEVICE ONLY unless shared. The group the person picked for a place. | `math/actual.js`, `screens/actual.js` | none |
| `paySeen` | The paycheck the files showed. | `math/actual.js` | `screens/actual.js` |
| `learnedAt` | When a file was last added. | `math/actual.js` | none |
| `joy` | Joy taps, 1 to 5, by spending group or 'place:name' (those stay on the device). | `math/actual.js`, `math/bookin.js`, `screens/joy.js` | `math/joy.js`, `math/valuesplan.js` |
| `values` | What matters to you: the area picked in each pair ('home\|fun': 'home'), each spending group as 'fixed', 'trim' or 'drop', each goal firm or flexible on price and on date, the picks for the ideal life, the person's own trim share, done once they tapped Done, and no: the travel agent's suggestions marked "Not for me" (ids of data/suggest.json). | `screens/goals.js`, `screens/values.js` | `math/rules.js`, `math/suggest.js`, `math/values.js` |
| `curve` | The step each line sits on, by group or 'place:name': 'survival', 'comforts', 'luxuries' or 'past'. | `math/actual.js`, `screens/joy.js` | `math/joy.js` |
| `share` | Share the plan with the coach. On unless turned off. | `screens/account.js`, `screens/invite.js` | `main.js` |
| `sharePlaces` | Also save the names of places to the account. Off unless turned on. | `screens/account.js` | `math/actual.js` |
| `pageName` | The name printed at the top of the one-page plan. | `screens/onepage.js` | none |
| `pay` | One paycheck, as the paycheck page holds it: gross, every, varies (the pay changes, so gross is a usual paycheck), w4 { step2, step3, a, b, c }, pretax and after (each line of one paycheck), stub (the lines of the real stub, to compare), and st (how sure each number is). | none | `math/docfields.js`, `math/payyear.js`, `screens/paycheck.js`, `screens/tax-fields.js` |
| `taxx` | What the tax view knows beyond the answers: ira and hsaDirect (paid in by hand), tuition and tuitionEarly, benefits, pension and withdrawals (a year, once retired), benchmark (the marketplace plan for a year), withheld (box 2 of a W-2), left (paychecks still to come), earlier (this job so far this year) and prior (a job left this year), and st. | none | `math/moneyin.js`, `math/paycheck.js`, `math/taxview.js`, `screens/paycheck-year.js`, `screens/paycheck.js`, `screens/tax-fields.js`, `screens/taxview.js` |
| `docs` | Bring your documents: each value a document gave, by field (v: a number or a short pick, from: the kind of document, sure: the person said it is right, line: the id of the card, loan or account it belongs to), and the kinds of document seen. Never the file, its name or its text. | `math/docfields.js` | `math/doccheck.js`, `math/doclist.js`, `math/photoread.js` |

## One debt (`debts`)

| Key | What it holds |
| --- | --- |
| `id` | Made when the row is added. |
| `kind` | One of DEBT_KINDS in math/rules.js: card, student, car, mortgage, personal, payday, medical, bnpl, family, other. |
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
| `after` | The rate after the promo ends (afterRate in math/picture.js). |
| `at` | The day the balance last changed (store.js sets it). |
| `status` | One of STATUSES in math/rules.js. 'paid' and 'closed' take it out of every number. |
| `biz` | It belongs to the business: shown apart, left out of the personal numbers. |
| `payer` | A business debt only. 'me': the person pays it for now, so its minimum is in their month. |
| `role` | The job a card does, one of JOBS.card in math/rules.js: 'main', 'bills' or 'backup'. |
| `st` | How sure each number is: 'rough', 'close', 'exact' or 'skip', by field. |

## One account (`accounts`)

| Key | What it holds |
| --- | --- |
| `id` | Made when the row is added. |
| `kind` | One of ACCOUNT_KINDS in math/rules.js: checking, savings, hysa, cashhome, k401, ira, roth, hsa, brokerage, crypto, home, otheracct. |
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
| `status` | One of STATUSES in math/rules.js. 'closed' takes it out; 'locked' is cash you cannot reach. |
| `role` | The job the account does, one of JOBS in math/rules.js (where pay lands, the bills, the cushion). |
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
| `why` | 1 | About you | What brought you here today? | multi | `flow.js`, `math/coach.js`, `math/focus.js`, `math/passes.js`, `screens/plan.js` |
| `age` | 1 | About you | How old are you? | amount (years) | `math/accounts.js`, `math/advice.js`, `math/after.js`, `math/audit.js`, `math/book.js`, `math/debt.js`, `math/decks.js`, `math/depth.js`, `math/fi.js`, `math/five.js`, `math/forecast.js`, `math/gaps.js`, `math/goalplans.js`, `math/heartbeat.js`, `math/income.js`, `math/later.js`, `math/life.js`, `math/map.js`, `math/onepage.js`, `math/outlook.js`, `math/path.js`, `math/picture.js`, `math/ratios.js`, `math/retire.js`, `math/rises.js`, `math/rough.js`, `math/safe.js`, `math/scen.js`, `math/sims-money.js`, `math/sims.js`, `math/social.js`, `math/spendlearn.js`, `math/suggest.js`, `math/tax.js`, `math/taxrules.js`, `math/today.js`, `math/todo.js`, `math/worth.js`, `screens/goals.js`, `screens/livecall.js` |
| `work` | 1 | About you | What do you do right now? | multi | `math/accounts.js`, `math/advice.js`, `math/audit.js`, `math/edges.js`, `math/five.js`, `math/flow.js`, `math/focus.js`, `math/forecast.js`, `math/gaps.js`, `math/income.js`, `math/moves.js`, `math/onepage.js`, `math/passes.js`, `math/path.js`, `math/payyear.js`, `math/pieces.js`, `math/ratios.js`, `math/rough.js`, `math/sims-money.js`, `math/stuff.js`, `math/tax.js`, `math/valuelist.js`, `math/waits.js`, `screens/editor.js`, `screens/sections.js`, `screens/sources.js` |
| `work_main` | 1 | About you | Which brings in the most money? | pick | `math/income.js` |
| `school_done` | 1 | About you | When do you expect to finish school? | pick | `math/edges.js` |
| `school_covers` | 1 | About you | Who covers your costs right now? | multi | none |
| `couple` | 1 | About you | Who is this plan for? | pick | `flow.js`, `math/accounts.js`, `math/actual.js`, `math/audit.js`, `math/book.js`, `math/docfields.js`, `math/five.js`, `math/income.js`, `math/passes.js`, `math/picture.js`, `math/retire.js`, `math/rough.js`, `math/suggest.js`, `math/tax.js` |
| `pay_every` | 1 | Money coming in | How often do you get paid? | pick | `flow.js`, `math/actual.js`, `math/docfields.js`, `math/doclist.js`, `math/edges.js`, `math/payyear.js`, `math/rough.js`, `math/stuff.js`, `math/tax.js`, `math/worth.js`, `screens/paycheck.js` |
| `in_total` | 1 | Money coming in | All together, about how much lands in your bank in a month? | amount | `math/gather.js`, `math/guess.js`, `math/picture.js`, `math/rough.js` |
| `pay_amt` | 1 | Money coming in | About how much lands in your bank each payday? | amount | `math/actual.js`, `math/doclist.js`, `math/gather.js`, `math/pieces.js`, `math/rough.js`, `math/tax.js`, `math/worth.js`, `screens/paycheck.js` |
| `tax_aside` | 1 | Money coming in | Is tax already out of that number? | pick | `math/gather.js`, `math/pieces.js`, `math/tax.js` |
| `slow_month` | 1 | Money coming in | In a slow month, what comes in? | amount | `math/picture.js`, `math/stuff.js` |
| `between_in` | 1 | Money coming in | Since you're between jobs: what comes in each month? | amount | `math/income.js` |
| `between_for` | 1 | Money coming in | How long will that keep coming in? | pick | `math/audit.js`, `math/income.js` |
| `next_when` | 1 | Money coming in | When do you think your next job starts? | pick | `math/flow.js`, `math/forecast.js` |
| `next_pay` | 1 | Money coming in | About how much will the next job bring in a month? | amount | `math/flow.js`, `math/forecast.js`, `math/ratios.js` |
| `p_work` | 1 | Money coming in | How does your partner make money? | pick | `math/gaps.js`, `math/rough.js` |
| `p_pay_every` | 1 | Money coming in | How often does your partner get paid? | pick | `flow.js` |
| `p_pay_amt` | 1 | Money coming in | About how much of theirs lands each payday? | amount | `math/gather.js` |
| `p_between_in` | 1 | Money coming in | Since your partner is between jobs: what comes in for them each month? | amount | `math/picture.js` |
| `spend_total` | 1 | Money going out | All together, about how much goes out in a month? | amount | `flow.js`, `math/fi.js`, `math/gather.js`, `math/guess.js`, `math/keep.js`, `math/picture.js`, `math/rough.js`, `math/worth.js` |
| `home` | 1 | Split up your spending | Where do you live? | pick | `math/advice.js`, `math/book.js`, `math/edges.js`, `math/goalplans.js`, `math/levels.js`, `math/onepage.js`, `math/picture.js`, `math/ratios.js`, `math/rises.js`, `math/rules.js`, `math/scen.js`, `math/stuff.js`, `math/suggest.js`, `math/valuelist.js`, `math/waits.js`, `screens/ledger-line.js`, `screens/ledger.js`, `screens/statements.js` |
| `move_out` | 1 | Split up your spending | Do you plan to move out? | pick | `math/edges.js`, `math/gaps.js` |
| `spend_home` | 1 | Split up your spending | Home: rent plus utilities | amount | `math/actual.js`, `math/book.js`, `math/cardfit.js`, `math/decks.js`, `math/edges.js`, `math/fi.js`, `math/flow.js`, `math/guess.js`, `math/habits.js`, `math/keep.js`, `math/picture.js`, `math/ratios.js`, `math/rises.js`, `math/rules.js`, `math/sims-money.js`, `math/sims.js`, `math/valuelist.js`, `math/valuesplan.js`, `screens/statements.js` |
| `own_place` | 1 | Split up your spending | What would a place of your own cost a month? | amount | `math/edges.js`, `math/gaps.js`, `math/sims-money.js` |
| `accounts` | 1 | What you have | Where is your money? | ledger | `flow.js`, `math/audit.js`, `math/book.js`, `math/bookin.js`, `math/coach.js`, `math/depth.js`, `math/doccheck.js`, `math/docfields.js`, `math/fi.js`, `math/five.js`, `math/flow.js`, `math/gather.js`, `math/guess.js`, `math/keep.js`, `math/live.js`, `math/map.js`, `math/moves.js`, `math/passes.js`, `math/picture.js`, `math/pieces.js`, `math/sharpen.js`, `math/together.js`, `math/waits.js`, `screens/jobs.js`, `screens/ledger-add.js`, `screens/ledger.js`, `screens/roads.js`, `store.js` |
| `have_total` | 1 | What you have | All together, about how much cash do you have? | amount | `math/guess.js`, `math/picture.js` |
| `balances` | 1 | Each account and debt | About how much is in each one? | pad | none |
| `accounts_amt` | 1 | Each account and debt | Still blank: about how much is in each? | ledger | none |
| `debts` | 1 | What you owe | What do you owe? | ledger | `flow.js`, `math/advice.js`, `math/audit.js`, `math/book.js`, `math/bookin.js`, `math/budget.js`, `math/coach.js`, `math/depth.js`, `math/doccheck.js`, `math/docfields.js`, `math/flow.js`, `math/gather.js`, `math/guess.js`, `math/live.js`, `math/map.js`, `math/moves.js`, `math/passes.js`, `math/picture.js`, `math/pieces.js`, `math/sharpen.js`, `math/together.js`, `math/waits.js`, `screens/ledger-add.js`, `screens/ledger.js`, `screens/plan-cards.js`, `screens/roads.js`, `screens/total.js`, `store.js` |
| `owe_total` | 1 | What you owe | All together, about how much do you owe? | amount | `math/guess.js`, `math/picture.js` |
| `home_loan_in` | 1 | What you owe | Is your mortgage payment in the spending you gave? | pick | `math/guess.js` |
| `debts_amt` | 1 | Each account and debt | Still blank: what do you owe on each? | ledger | none |
| `rates` | 1 | What you owe | About what rate does each one charge? | rates | `flow.js` |
| `loans_paused` | 1 | What you owe | Are your student loans paused while you are in school? | pick | `math/edges.js`, `math/moves.js`, `math/picture.js` |
| `retire_monthly` | 1 | From your pay stub | Does money go to retirement before your pay lands? | amount | `math/accounts.js`, `math/book.js`, `math/budget.js`, `math/depth.js`, `math/docfields.js`, `math/five.js`, `math/forecast.js`, `math/habits.js`, `math/later.js`, `math/moves.js`, `math/picture.js`, `math/ratios.js`, `math/retire.js`, `math/retireways.js`, `math/sims-money.js`, `math/tax.js`, `math/taxview.js`, `math/todo.js`, `math/values.js`, `math/waits.js` |
| `match` | 1 | Your future | Does your job match what you put in a 401(k)? | pick | `math/accounts.js`, `math/book.js`, `math/docfields.js`, `math/focus.js`, `math/found.js`, `math/gather.js`, `math/income.js`, `math/levels.js`, `math/live.js`, `math/map.js`, `math/moves.js`, `math/path.js`, `math/pieces.js`, `math/taxview.js`, `math/today.js`, `math/todo.js`, `math/worth.js` |
| `match_amt` | 1 | From your pay stub | About how much does your job add a month? | amount | `math/book.js`, `math/docfields.js`, `math/forecast.js`, `math/gather.js`, `math/later.js`, `math/picture.js`, `math/ratios.js`, `math/retire.js`, `math/retireways.js`, `math/sims-money.js`, `math/sims.js`, `math/worth.js` |
| `p_retire_monthly` | 1 | From your pay stub | Does any of their pay go to retirement first? | amount | none |
| `p_match_amt` | 1 | From your pay stub | About how much does their job add to their 401(k) a month? | amount | none |
| `retire_age` | 1 | Your future | When would you like work to be optional? | amount (years) | `math/after.js`, `math/audit.js`, `math/book.js`, `math/budget.js`, `math/decks.js`, `math/depth.js`, `math/fi.js`, `math/goalplans.js`, `math/income.js`, `math/later.js`, `math/life.js`, `math/outlook.js`, `math/pieces.js`, `math/retire.js`, `math/scen.js`, `math/sims-money.js`, `math/sims.js`, `math/spendlearn.js`, `math/worth.js`, `screens/later-top.js`, `screens/livecall.js` |
| `spend_split` | 1 | Split up your spending | About where does it go? | split | none |
| `spend_food` | 1 | Split up your spending | Food: groceries and eating out | amount | `math/actual.js`, `math/decks.js`, `math/flow.js`, `math/habits.js`, `math/picture.js`, `math/rules.js`, `math/safe.js`, `screens/statements.js` |
| `spend_move` | 1 | Split up your spending | Getting around | amount | `math/actual.js`, `math/decks.js`, `math/flow.js`, `math/picture.js`, `math/rules.js`, `math/safe.js`, `screens/statements.js` |
| `spend_bills` | 1 | Split up your spending | Bills and subscriptions | amount | `math/actual.js`, `math/flow.js`, `math/gaps.js`, `math/picture.js`, `math/rules.js`, `screens/statements.js` |
| `spend_fun` | 1 | Split up your spending | Fun and everything else | amount | `math/actual.js`, `math/depth.js`, `math/flow.js`, `math/gaps.js`, `math/moves.js`, `math/picture.js`, `math/rules.js`, `math/safe.js`, `screens/statements.js` |
| `sources` | 1 | Your life and protection | Does anything else come in? | sources | `flow.js`, `math/audit.js`, `math/pieces.js`, `math/together.js`, `math/waits.js`, `screens/ask.js`, `store.js` |
| `dependents` | 1 | Your life and protection | Does anyone count on your money? | multi | `math/accounts.js`, `math/cardfit.js`, `math/edges.js`, `math/gaps.js`, `math/onepage.js`, `math/outlook.js`, `math/picture.js`, `math/pieces.js`, `math/stuff.js`, `math/suggest.js`, `math/tax.js`, `math/taxrules.js`, `math/values.js` |
| `support_amt` | 1 | Your life and protection | How much goes to your parent or relative each month? | amount | `math/cardfit.js`, `math/edges.js`, `math/picture.js`, `math/stuff.js`, `math/values.js` |
| `support_how` | 1 | Your life and protection | Is that steady, or as needed? | pick | `math/edges.js` |
| `support_grow` | 1 | Your life and protection | Do you expect it to grow? | pick | `math/edges.js` |
| `behind` | 1 | Three quick checks | Is any debt past due or in collections? | pick | `math/checks.js`, `math/gather.js` |
| `safety` | 1 | Your life and protection | What do you have in place? | group | `math/valuelist.js` |
| `autopay` | 1 | Your life and protection | Are your minimums on autopay? | pick | `math/gaps.js`, `math/levels.js`, `math/moves.js`, `math/outlook.js`, `math/todo.js` |
| `checks` | 1 | Three quick checks | Three quick checks | group | none |
| `health` | 1 | Three quick checks | Do you have health insurance? | pick | `math/after.js`, `math/checks.js`, `math/doclist.js`, `math/docpaper.js`, `math/gather.js`, `math/moves.js`, `math/outlook.js`, `math/passes.js`, `math/pieces.js`, `math/taxview.js`, `screens/docs-taps.js`, `screens/later.js`, `screens/taxview.js` |
| `cover` | 1 | Three quick checks | If your income stopped today, how long could you cover your bills? | pick | `math/focus.js`, `math/live.js`, `math/path.js`, `math/retireplan.js`, `math/today.js`, `math/together.js` |
| `deductible` | 1 | Your life and protection | What's your highest deductible? | amount | `math/gaps.js`, `math/gather.js`, `math/picture.js` |
| `life` | 1 | Your life and protection | Do you have life insurance? | pick | `main.js`, `math/gaps.js`, `math/life.js`, `math/moneyin.js`, `math/onepage.js`, `math/outlook.js`, `math/path.js`, `math/pieces.js`, `math/values.js`, `math/worth.js`, `places.js`, `screens/life.js`, `screens/recur.js`, `screens/stops.js`, `screens/values.js` |
| `benef` | 1 | Your life and protection | Did you name who gets your accounts? | pick | `math/moves.js`, `math/outlook.js`, `math/pieces.js`, `math/worth.js` |
| `feel` | 1 | Your life and protection | How do you feel about money right now? | pick | `math/coach.js`, `screens/recur.js`, `store.js` |
| `ret_spend` | 2 | Sharpen your plan | Once work is optional, what will you spend compared to now? | pick | `math/after.js`, `math/book.js`, `math/fi.js`, `math/forecast.js`, `math/retire.js`, `math/tax.js` |
| `yearly` | 2 | Sharpen your plan | About how much a year goes to things that don't come every month? | amount (year) | `math/actual.js`, `math/book.js`, `math/gather.js`, `math/picture.js`, `math/pieces.js`, `math/stuff.js` |
| `save_now` | 2 | Sharpen your plan | Outside your retirement plan, how much do you actually put away each month? | amount | `math/picture.js`, `math/values.js` |
| `goal_kind` | 2 | Sharpen your plan | Anything big coming up in the next few years? | pick | `math/goalmoves.js`, `math/goalplans.js`, `math/levels.js`, `math/pieces.js`, `screens/outlook.js` |
| `goal_amt` | 2 | Sharpen your plan | About how much will it cost? | amount | `math/goalplans.js`, `math/pieces.js` |
| `goal_help` | 2 | Sharpen your plan | Will anyone else cover part of that? | amount | `math/goalplans.js` |
| `goal_when` | 2 | Sharpen your plan | When? | pick | `math/goalplans.js`, `math/pieces.js` |
| `filing` | 3 | Pay, taxes and Social Security | How do you file your taxes? | pick | `math/doclist.js`, `math/payyear.js`, `math/pieces.js`, `math/safe.js`, `math/sims-money.js`, `math/sims.js`, `math/social.js`, `math/stopwork.js`, `math/tax.js`, `math/taxview.js`, `screens/later-top.js`, `screens/paycheck.js`, `screens/tax-fields.js`, `screens/taxview.js` |
| `state` | 3 | Pay, taxes and Social Security | Where do you pay state income tax? | pick | `math/after.js`, `math/audit.js`, `math/book.js`, `math/doclist.js`, `math/docpaper.js`, `math/gaps.js`, `math/homes.js`, `math/paycheck.js`, `math/payyear.js`, `math/pieces.js`, `math/retireways.js`, `math/safe.js`, `math/sims-money.js`, `math/sims.js`, `math/social.js`, `math/stopwork.js`, `math/tax.js`, `math/taxview.js`, `screens/later-top.js`, `screens/outlook.js`, `screens/paycheck.js`, `screens/tax-fields.js`, `screens/taxview.js` |
| `state_rate` | 3 | Pay, taxes and Social Security | About what is your state's income tax rate? | rate | `math/payyear.js`, `math/tax.js`, `screens/later-top.js`, `screens/tax-fields.js` |
| `gross` | 3 | Pay, taxes and Social Security | What is your pay for a year, before anything comes out? | amount | `math/book.js`, `math/docfields.js`, `math/doclist.js`, `math/docpaper.js`, `math/docsums.js`, `math/paycheck.js`, `math/tax.js`, `math/worth.js`, `screens/docs-taps.js`, `screens/paycheck.js`, `screens/tax-fields.js` |
| `roth_split` | 3 | Pay, taxes and Social Security | The money that goes to retirement from your pay: how does it go in? | pick | `math/docfields.js`, `math/later.js`, `math/retireways.js`, `math/tax.js` |
| `hsa_ok` | 3 | Pay, taxes and Social Security | Does your health plan come with a health savings account (HSA)? | pick | `math/accounts.js`, `math/docfields.js`, `math/gaps.js`, `math/tax.js`, `math/taxview.js` |
| `hsa_put` | 3 | Pay, taxes and Social Security | About how much goes into your HSA in a year? | amount | `math/accounts.js`, `math/docfields.js`, `math/gaps.js`, `math/tax.js`, `math/taxview.js` |
| `kids_n` | 3 | Pay, taxes and Social Security | How many of your kids are under 17? | amount (count) | `math/tax.js`, `math/taxrules.js` |
| `care_year` | 3 | Pay, taxes and Social Security | About how much do you pay for child care in a year, so you can work? | amount | `math/tax.js`, `math/taxrules.js` |
| `care_kids` | 3 | Pay, taxes and Social Security | How many kids under 13 is that for? | amount (count) | `math/tax.js`, `math/taxrules.js` |
| `prop_tax` | 3 | Pay, taxes and Social Security | About how much is your property tax for a year? | amount | `math/tax.js` |
| `giving_on` | 3 | Pay, taxes and Social Security | Keep giving in view beside your road? | pick | `math/path.js`, `math/picture.js`, `math/tax.js`, `math/values.js`, `screens/road.js` |
| `rent_day` | 3 | Pay, taxes and Social Security | What day of the month does your rent or mortgage leave? | pick | `math/habits.js`, `math/keep.js` |
| `min_day` | 3 | Pay, taxes and Social Security | Around what day do most of your debt payments leave? | pick | `math/habits.js`, `math/keep.js` |
| `family_help` | 3 | Pay, taxes and Social Security | If you were in real trouble, about how much could family help with? | amount | `math/depth.js` |
| `family_sure` | 3 | Pay, taxes and Social Security | How sure is that help? | pick | `math/depth.js` |
| `forks` | 3 | Pay, taxes and Social Security | What is weighing on you right now? | multi | `math/todo.js` |
| `bandwidth` | 3 | Pay, taxes and Social Security | How much can you take on right now? | pick | `math/todo.js` |
| `giving_year` | 3 | Pay, taxes and Social Security | About how much do you give in a year? | amount | `math/depth.js`, `math/path.js`, `math/picture.js`, `math/tax.js`, `math/values.js` |
| `ss_pia` | 3 | Pay, taxes and Social Security | What does Social Security say you will get a month at full retirement age? | amount | `math/stopwork.js`, `screens/later-top.js` |
| `p_age` | 3 | Pay, taxes and Social Security | How old is your partner? | amount (years) | `math/after.js`, `math/book.js`, `math/depth.js`, `math/onepage.js`, `math/path.js`, `math/tax.js` |
| `p_stop` | 3 | Pay, taxes and Social Security | When work is optional for you, does your partner keep working? | pick | `math/forecast.js`, `math/later.js`, `math/social.js` |
| `p_ss_pia` | 3 | Pay, taxes and Social Security | And what does your partner's Social Security statement say, a month? | amount | `math/stopwork.js` |
| `pension` | 3 | Pay, taxes and Social Security | Will a pension pay you once work stops? | pick | `math/after.js`, `math/pieces.js`, `math/retireplan.js`, `math/retireways.js`, `math/stopwork.js`, `screens/taxview.js` |
| `pension_amt` | 3 | Pay, taxes and Social Security | What will the pension pay a month? | amount | `math/after.js`, `math/later.js`, `math/retireways.js`, `math/stopwork.js` |
| `pension_age` | 3 | Pay, taxes and Social Security | At what age does it start? | amount (years) | `math/after.js`, `math/later.js`, `math/retireways.js`, `math/stopwork.js` |
| `pension_cola` | 3 | Pay, taxes and Social Security | Does it rise with prices each year? | pick | `math/after.js`, `math/later.js`, `math/retireways.js`, `math/stopwork.js` |
| `will` | 4 | Protection and papers | Do you have a will? | pick | `math/gaps.js`, `math/outlook.js`, `math/pieces.js`, `math/worth.js` |
| `proxy` | 4 | Protection and papers | Have you named someone to decide for you if you can't? | pick | `math/gaps.js`, `math/outlook.js`, `math/pieces.js` |
| `disability` | 4 | Protection and papers | If you couldn't work for a year, would insurance pay part of your income? | pick | `math/gaps.js`, `math/outlook.js`, `math/pieces.js`, `math/worth.js` |
| `life_amt` | 4 | Protection and papers | About how much life insurance do you have? | amount | `math/gaps.js`, `math/onepage.js`, `math/outlook.js`, `math/pieces.js` |
| `work_hours` | 5 | Your real hourly wage | In a usual week, how many hours do you really work? | amount (count) | `math/joy.js` |
| `commute` | 5 | Your real hourly wage | How many hours a week go to getting to work and back? | amount (count) | `math/joy.js` |
| `work_costs` | 5 | Your real hourly wage | What does working cost you each month? | amount | `math/joy.js` |
