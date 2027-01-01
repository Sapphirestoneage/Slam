# Feature map of the SLAM app

Written Dec 26 2026, on branch `beta`. This page lists what the app does, where each thing is, and how far it can be trusted today. It ends with a practice script: five run-throughs Eli can do himself.

## How to read it

There are two lists.

- **Main**: used in every first session.
- **Edge**: used for some people.

Each feature has one status.

| Status | What it means |
|---|---|
| **Proven** | Two things are true. (1) The numbers are checked by the independent proof (`app/test/proof.test.js`) or by the golden numbers (`tests/golden`). (2) The screen passed a usability test in this batch with no open "Blocks" finding. |
| **Works** | The feature has its own passing tests and opens in the walks. But its numbers have no independent check, or a "Slows" finding is still open. |
| **Rough** | A person will meet a known problem. That is one of: an open "Blocks" finding, a finding marked LEFT that gives a wrong or missing answer, or a known limit that gives a wrong or missing answer for some people. Each Rough row says what is rough. |

When in doubt, the lower status is used.

**The re-test.** The six re-test files (`docs/krug-proof-1/*-RETEST.md`) arrived while this page was written, and the statuses use them. A fix counts only where the re-test says VERIFIED. A finding the re-test marks PARTLY or STILL THERE counts as open. One finding was not re-tested (no sign-in form was sent), so it stays "fixed, not re-tested". After the re-test no Blocks finding is open in full. Three are open in part: a third adult on the plan, two states, and the kids' tuition. The re-test added 15 findings (3 Slows, 12 Polish) and no Blocks.

How the rules were read:

- A LEFT or PARTLY part that gives a wrong or missing answer makes the row Rough. A part about wording, order or speed keeps the row at Works.
- The Undo strip shows on every page. Its open finding counts against "Saving on the device" and Today, not against every row.
- A row about one number (for example Net worth) is judged by the findings about that number, not by every finding on the screens that show it.
- My paycheck and the Tax view agree with the independent proof. They stay at Works for one reason: no person has checked the 2026 figures behind them against the sources. That is the doubt.

## Where the facts come from

- **The independent proof**: `app/test/proof.test.js`. It has 24 made-up households. A checker worked out each answer by hand from public rules, without reading the app's math. Today 626 of 630 numbers agree. The other 4 are known limits. It covers tax, one paycheck line by line, the W-2 boxes, the refund or the amount owed, net worth, Social Security at 62, 67 and 70, and the required withdrawal. It does not confirm the 2026 figures at their sources (see `docs/REVIEW-PACK.md`, section 6).
- **The golden numbers**: `node tests/golden/run.js`. Today 150 pass, 0 fail, 10 wait for a choice by Eli. It covers take-home, spending, left over, savings rate, net worth, the two cushions, safe to spend, the debt plan, the FI number, the years to FI and the step of the road.
- **The app's own tests**: `npm run test:app`. Today 468 pass, 0 fail.
- **The walk of 24 households**: `tools/e2e/clients_walk.cjs`. It opens these pages for each household on a phone: Today, One-page plan, the road, Money in, Money out, What you owe, What you have, Goals and life, My ratios, Tasks, Charts, Show the math, Statements, After work stops, Random markets, Change one thing, Profile, the four place pages, the call page, What to gather, Bring your documents, How far you've come. A page that is not in this walk says so in its Note.
- **The usability tests of this batch**: `docs/krug-proof-1/`. Six tests: Today, My money, Bring your documents, Plan, What if, Me. Each has a REPORT file (the findings) and a FIXES file (FIXED, LEFT or NOT A BUG for each finding).
- **Known limits**: `docs/REVIEW-PACK.md`, section 7. **Gaps next to other products**: `docs/BENCHMARK.md`.

Routes are written as the app's address after `/app/`, for example `#/plan`.

## Counts

| List | Proven | Works | Rough |
|---|---|---|---|
| Main | 5 | 15 | 0 |
| Edge | 0 | 37 | 9 |

Proven today: Money out, Left over each month, Net worth, The road, One-page plan. Next to move up: My paycheck and the Tax view for a wage earner, once a person has checked the 2026 figures against the sources.

## Main list: used in every first session

| Feature | Where (place, page name, route) | Status | The test that proves it | Note |
|---|---|---|---|---|
| The first questions | Outside the five places. Start, then one question on each screen. `#/start`, `#/q/<id>` | Works | `app/test/onboarding.test.js` (23 tests). `tools/e2e/app_walk.cjs` taps from Start to a finished plan. | Not a task in this batch's usability tests: the testers started from filled-in households. Verified: the word "null" is gone from the question screens. Open (Slows): after a range is tapped, Today asks for the same number again. Left in `ask.js`: a link that passes `from=plan` shows one question and lands on Today ("Add my real pay before tax" on Money in still does this). |
| The reveal | Outside the five places. "Here's where you stand". `#/reveal` | Works | `app/test/onboarding.test.js`, "the plan opens with the answer to why you came". `app/test/rough.test.js`. Its numbers: golden. | Not a task in this batch's usability tests. |
| Today and the one next thing | Today. `#/plan` | Works | `app/test/today.test.js` (12 tests). `app/test/plan.test.js`. Walk of 24. | Usability test: no Blocks. Re-test: 12 fixes verified, 7 in part; tasks went from 5 of 15 done to 14 of 15. Still open (Slows): the tile "Time to your next goal" can name another thing than the step; on a phone the Undo strip hides the "Not now / Not for me" row at the top until the person scrolls; for a person with no income the title "Stretch your cash" has an "I did this" button with no clear meaning. |
| Safe to spend this month | Today, first tile, with "Log a spend". `#/plan` | Works | `app/test/safe.test.js`. Golden, "Safe to spend overall". | Open (Polish): Today shows two amounts that both read as "what is left". For a person with no income its math gives two shortfalls in one paragraph ("-$2,300", then "short by $2,450"). That is the doubt that keeps it at Works. |
| The five places: bottom bar, Menu, place pages | Every screen. `#/money`, `#/results`, `#/try`, `#/me` | Works | `app/test/between.test.js` (the lists of the places). Walk of 24. | Verified: a line under each row. Open (Slows): Big decisions and Calculators open the same 54 entries. Left for Eli: the order and names of the Menu. |
| Money in | My money, Money in. `#/in` | Works | `app/test/stuff.test.js`, "Money in: the paycheck and each source, a month, adding up to take-home". `app/test/income.test.js`. Golden, "Take-home a month". | Open (Slows): the "Taxes" fold works its own estimate from take-home. The re-test saw pay before tax of $117,299 there and $124,800 on My paycheck for one person. |
| Money out | My money, Money out. `#/out` | Proven | `app/test/stuff.test.js`, "Money out: the five groups with how sure each is". `app/test/guess.test.js`. Golden, "Spending a month". | Verified in the re-test: Change comes back to Money out, and the "Debt minimums" row says "On top of the total above". No finding is open on this page. |
| What you owe | My money, What you owe. `#/owe`, `#/q/debts` | Works | `app/test/plan.test.js` (the debt tests). `app/test/outlook.test.js`, "the payoff curve starts at what is owed and ends at zero". Golden, "Debt plan: months to debt free". | Verified: "heavy debt" and "little e" open their meaning. Open (Slows): four status pills and "Bank not picked yet" on the list screens. Rates and minimums are typical values until the person types their own. |
| What you have | My money, What you have. `#/have`, `#/q/accounts` | Works | `app/test/stuff.test.js`, "What you have: accounts by kind, and net worth under them". | Open (Slows): no SEP IRA or solo 401(k) kind. A self-employed person must pick "Something else". |
| Left over each month | The reveal, Today, Money in, One-page plan | Proven | Golden, "Left over a month". `app/test/plan.test.js`, "Sam: the numbers". | No finding is open on this number. The re-test read it on Today for the couple ("You keep $4,227 a month"). |
| Net worth | Today tile, What you have, Statements | Proven | `app/test/proof.test.js` (net worth for all 24). Golden, "Net worth". | Verified in the re-test: the line reads "What you have ($25,200) minus what you owe". |
| FI number | Today's first line, the reveal, the road, Show the math | Works | Golden, "FI number (Regular)". `app/test/later.test.js`, "one FI number: the health part is for the age the plan really gets there". | Uses 7% a year after inflation and a 4% rate. The self-review in `MATH.md` rates 7% as high for a mixed portfolio. No hand answer from public rules exists for it. |
| The age work is optional | Today's first line, the reveal, One-page plan | Works | Golden, "Years to FI (whole plan)". `app/test/forecast.test.js`. | It assumes every left-over dollar is invested from today. Verified: Change one thing and the simulators now show the same age. Open (Slows): the second age, "at today's pace", can read later when more money comes in ("age 88 to age 89"). |
| Debt-free date | Today tile, What you owe, One-page plan | Works | Golden, "Debt plan: months to debt free". `app/test/today.test.js`, "two debt dates: the tile is named for the date it shows". | Verified: the tile is "Heavy debt gone" when there are two dates. It stays at Works because one golden household waits for Eli's choice on a 0% offer (J1). The mortgage is not in this date. For the mortgage date see Statements and key dates in the Edge list. |
| The road | Plan, The road. `#/path`. Also on Today. | Proven | `app/test/today.test.js`, "each step of the path says where it stands". Golden, "FOO step". | Verified in the re-test: step names open their meaning, and "I did this" on the match move puts the person on step 4. No finding is open on the road. |
| One-page plan | Plan, One-page plan. `#/onepage` | Proven | `app/test/onepage.test.js` (15 tests, on all 24 households). `tools/e2e/clients_walk.cjs` prints it on exactly one sheet. Its main numbers: golden and the proof. | Two testers used it (Me and Plan). Both found that its numbers add up. One Polish finding: the match tip is LEFT. It keeps its own frame on a laptop, by design. |
| Guess / Close / Exact | Every amount question. Also My paycheck and Bring your documents. | Works | `app/test/guess.test.js`. `app/test/session.test.js`, "Answered and Solid". `app/test/forecast.test.js`, "guesses make a range; exact numbers close it". | A tapped range is saved as a guess. A typed number counts as close. Open (Slows): after a tapped range Today asks for the same number again, and the first visit offers no "Close" to end it there. Also open: a number corrected by hand on Bring your documents goes to Exact with no choice; the monthly check-in has no marks. |
| Show the math | Under each main number. Also Plan, Show the math. `#/math` | Works | `app/test/stuff.test.js`, "Show the math: every main number comes with how it was worked out". `app/test/session.test.js`, "each chart comes with its math in words". | Usability test of Today: pass on 3 of 4 tiles (the fourth has no number). Verified: the math stays open and takes the whole row on a phone. Open: one name for a page and for a link; some simulators give one sentence with no numbers. |
| The "i" glossary | A dotted word on any screen. Also Me, Glossary. `#/glossary` | Works | `app/test/glossary.test.js`. | Verified: Esc or a tap outside closes a meaning. Open (Slows) in three re-tests: some words still have no tap ("Gates to big e", "5/24", "Life premises", PMI), and one thing has four names (big cushion, Big e, emergency fund, cushion). |
| Saving on the device | Every screen. Undo strip at the foot. Me, Settings: "What is kept" and "Start over". `#/settings` | Works | `app/test/plan.test.js`, "undo and redo walk back and forward through changes". `app/test/together.test.js`, "sign out and clear this device". | Answers stay in the browser until the person makes an account. Verified: Settings says what is kept; Start over asks first and offers an export. Open (Slows): the Undo strip never goes away and follows to other pages, and on a phone its words are cut. Settings is not in the walk of 24. |

## Edge list: used for some people

| Feature | Where (place, page name, route) | Status | The test that proves it | Note |
|---|---|---|---|---|
| My paycheck | My money, My paycheck. `#/paycheck` | Works | `app/test/proof.test.js` (each line of a paycheck, W-2 boxes 1, 3 and 5, the refund or the amount owed). `app/test/paycheck.test.js` (17 tests). | The numbers agree with the proof, and the re-test verified the three Blocks fixes. It stays at Works because the figures in `app/data/payroll-2026.json` wait for a person's check against the sources. State tax on a paycheck is an estimate. New (Polish): the "i" of a W-2 box drops to its own line on a phone. Not in the walk of 24. |
| Tax view, for a wage earner in one state | Plan, Tax view. `#/taxview` | Works | `app/test/proof.test.js` (AGI, taxable income, tax, each credit, state and city tax, marginal rate). `app/test/taxview.test.js` (15 tests). | The numbers agree with the proof. It stays at Works because the 2026 figures wait for a person's check against the sources. Verified: one card when both years are the same; the line about state tax and pay before tax. The page lists what it does not count (interest and gains, the alternative minimum tax, a partner's withholding). Not in the walk of 24. |
| Tax view, for retired people, very high income, and next year | Plan, Tax view. `#/taxview` | Rough | `app/test/taxview.test.js`, "already retired: Social Security is taxed in part"; "this year and next year". | Rough: a retired person's income sources are all counted as Social Security until the person splits out a pension (still there in the re-test). Fixed Dec 25 2026: with taxable income at $0 the page says 0% and how much more fits before any federal income tax. Mortgage interest over the $750,000 limit is not capped (possible wrong number). Next year uses the 2026 rules. In New York the limit on itemized deductions at very high income is not applied (state tax lower by about $4,300 for the test household). |
| Bring your documents | My money, Bring your documents. `#/docs` | Works | `app/test/docread.test.js` (27 tests, made-up papers). Walk of 24. | The reader has no independent check. Re-test: the three Blocks fixes are verified, all 15 tasks are done, and 108 of 108 values on 18 made-up files were read right. No file was uploaded and no full account number was kept. It reads a PDF with text or a CSV. A photo or a scan is read on the device too (added Dec 26 2026, `docs/PHOTO-PROOF.md`): in 205 readings no wrong value came back without a "Check this one" mark, but about a third of the values on a rough picture are missed and go in by taps. Open (Slows): take-home pay opens as a typing box with no amounts to tap. New (Slows): when "Which card is this?" waits and a second file is chosen, the first statement is dropped without a word. Left: Undo of a pick does not bring the question back; a W-2 from Ohio shows "Another state". |
| What to gather | My money, What to gather. `#/gather` | Works | `app/test/gather.test.js` (7 tests). Walk of 24. | LEFT: the rule for the health plan summary, and taking back a line the plan ticked itself. |
| Bank and card files | My money, Bank and card files. `#/actual` | Rough | `app/test/actual.test.js` (13 tests). `app/test/inputs.test.js`. | Rough: tuition still goes under Fun. Fixed Dec 25 2026: common mortgage companies, student loan servicers and transit passes go where they belong. The totals on this page are then in the wrong group, and "Use $..." would carry them into the plan. Not in the walk of 24. |
| After work stops | Plan, After work stops. `#/later` | Works | `app/test/later.test.js` (25 tests). Walk of 24. | No independent check of the replay. Re-test: the Blocks fixes are verified (Social Security is counted before the tax taps; a retired person starts from the money they have; a row of ages to tap), and tasks went from 2 of 15 done to 13 of 15. Open (Slows): for a person still working it starts from the FI number, and the page says what the plan has by then when that differs. A choice made here carries to Random markets (the size of the start, the age for Social Security, the mix, the price of health insurance) or is named there as not counted (part-time pay, "Count none of it", long-term care, how the money is taken). Fees are not counted. The market history ends in 2022. |
| Random markets | Plan, Random markets. `#/markets` | Rough | `app/test/retireplan.test.js` (17 tests). Walk of 24. | Rough: the count can differ a lot from the history replay. Since Dec 27 2026 both pages start from the same amount at the same age, and this page says why they can still differ: an average year adds 4.8% after inflation here and 6.8% in real history. For the young saver of run-through 1 the pages say 74 of 91 stretches and 42 of 100 markets. A tap starts from today, with the years before work stops made up too: 37 of 100. Which count leads is an open question. The engine also taxes Roth withdrawals for a stop age under 60. |
| Other ways to take money out | Inside Random markets, "Try the other ways" | Works | `app/test/retireplan.test.js`, "every one of his eight ways to take money out runs on the same plan". | Verified: the words on the cards. Open (Slows): still eight cards. |
| Roth conversions | Inside Random markets, "Try it with conversions" | Works | `app/test/retireplan.test.js`, "Roth conversions move pre-tax money in the years before required withdrawals". | Verified: a sentence first, with the amount a year, the years and the tax both ways. No independent check. One rule: up to the top of the 22% bracket. For some plans conversions leave less at 95, and the card says so. Medicare premium tiers are not counted. |
| Required withdrawals | Inside Random markets, "Show what has to come out" | Works | `app/test/proof.test.js` (the required withdrawal). `app/test/retireplan.test.js`, "required withdrawals start at the IRS age". | The IRS table is proven. The amounts in a middle market come from the engine and have no independent check. Verified as far as checked: the amounts no longer change with the tax taps. |
| The one change to 90 of 100 | Inside Random markets, "Find the one change" | Works | `app/test/retireplan.test.js`, "the solver names one change that reaches 90 of 100, and the change works". | The Blocks fix is verified ("One change is enough. The lightest: Stop work at 60 in place of 55"). No independent check. The limits of the search (stop by 75, invest up to half of pay, spend no less than half) are the fixer's own and wait for Eli. |
| Social Security choices | After work stops, "When to start Social Security" and "How much of it to count" | Works | `app/test/proof.test.js` (the benefit at 62, 67 and 70). `app/test/later.test.js`, "the claim table runs the same plan at 62, 67 and 70". | An estimate from take-home pay until the person adds the number from their statement. For a retired person who has not claimed yet, the benefit is not counted. |
| Health insurance before 65 | After work stops, "Health insurance until 65". Also inside the FI number. | Works | `app/test/later.test.js`, "the health part of the FI number, worked by hand"; "health insurance: the benchmark for the state is the start". | The price is a state or US average for a benchmark plan. Six states and DC have their own age curves, which the app does not hold. |
| Couples | The question "Who is this plan for?", Money in, the partner's questions | Works | `app/test/plan.test.js`, "couples: both incomes, both retirement amounts". `app/test/later.test.js`, "a couple: each on their own record and age". The proof has four couples. | Today was tested with a couple: no Blocks. My paycheck covers one job, so a couple reads the year on the Tax view. Tax taken from a partner's pay is not counted unless added. The plan does not ask who owns a pension or an IRA. |
| Self-employed and gigs | The question "What do you do right now?", Money in, Tax view | Works | `app/test/taxview.test.js`, "self-employed: self-employment tax is its own line"; "work for yourself with no employer". The proof has a freelancer. | The Blocks fix is verified: My paycheck shows one card and no stub for a person with no employer. New (Slows): the Tax view's button "Make it exact with a pay stub" sends that person to My paycheck, which sends them back. Open: no SEP IRA or solo 401(k). The business income deduction is not counted over the income line. |
| Variable pay | My paycheck, "Is every paycheck the same?". Money in, "A slow month". | Works | `app/test/edges.test.js`, "income that varies: the plan runs on the typical month and checks the slow one". | The year counts every paycheck as the usual one and carries a Guess mark. A commission or bonus line is not built, so the re-test task "a paycheck with commission" was done with trouble. |
| A second adult, or a parent supported | Me, Share (the people on the plan). Money in. The question "Does anyone count on your money?" | Rough | `app/test/together.test.js`, "three or more people". `app/test/edges.test.js`, "supporting a parent or relative: it counts as spending". | Rough: a Blocks finding is open in part. Profile now names the person, but its "Change" button opens Share, where nothing can be changed without an account. "Who it covers" has two choices. Money sent to a parent is counted as card spending in the card vault, and the second engine does not count it. |
| Two states | The question "Where do you pay state income tax?" | Rough | `app/test/proof.test.js`, the known limit "two-states, state tax". | Rough: a Blocks finding is open in part. The app now says it counts one state and asks the rate at once, but the person still guesses the rate. The plan holds one state. There is no second state and no credit for tax paid to it. A state other than New York is one rate the person picks, not its brackets. |
| A mid-year job change | My paycheck, "Not a whole year of this paycheck?" | Works | `app/test/paycheck.test.js`, "a job change mid-year"; "a job left this year counts in the tax of the year". | The two Blocks fixes are verified (the words of the boxes; W-2 boxes for the year). The task "changed jobs: refund or owe" went from failed to done. The year-so-far sum has no independent check. |
| Other paths: student, living with family, between jobs, no income | The first questions, Today | Works | `app/test/edges.test.js`. `app/test/onboarding.test.js` (between jobs). `app/test/today.test.js`, "caring for someone with no income". | Today was tested with a person with no income: fixed in part, as the re-test saw. The proof left a student's Social Security tax exception unclear. |
| Already retired | Today, After work stops, One-page plan | Works | `app/test/onepage.test.js`, "retired: no retirement date and no saving-up measures". `app/test/later.test.js`, "already retired: the test starts from the money they have". | The Blocks fix is verified: the couple start from the $810,000 they have, and the three pages agree. For the Tax view of a retired person see the Rough row above. |
| Change one thing | What if, Change one thing. `#/whatif` | Works | `app/test/live.test.js`, "Keep this says what it will change before the tap". `app/test/outlook.test.js`, "What if never touches the saved plan". Walk of 24. | Verified: columns, the age slider, the line above Keep, Undo after Keep. No independent check. New (Polish): the sliders come back after a reload. |
| Big decisions (the simulators) | What if, Big decisions. `#/sims`, `#/sims/<id>` | Works | `app/test/recur.test.js`, "every simulator in the list has math, runs on its defaults, and leaves the saved plan alone". Golden covers "which debt first" and "Rent or buy". | The Blocks fix is verified (Student loan plans has a button to the two missing answers). Open (Slows): "age 88 to age 89" with more money still reads backwards; the second engine says "1 of 4 numbers agree" for one household. Left: rent or buy has no box for an own price. Not in the walk of 24.  Dec 25 2026: the second set of sliders is gone; one button opens Change one thing, which now holds the withdrawal rate and "try it in Sim 1, 2, 3" too. |
| Main and Sim 1, 2, 3 | What if, Big decisions | Works | `app/test/depth.test.js`, "Main and three sims: a sim never touches Main". | The words "Main and your sims" wait for Eli's wording. |
| Calculators and checklists | What if, Calculators. `#/calc`, `#/deck/<id>` | Works | `app/test/depth.test.js`, "every deck fills in for a thin plan and a full one". | LEFT: up to four that fit the person now come first (Dec 25 2026); the other entries stay in their groups. For one household the four buckets add up to 103% of take-home (not looked into). Not in the walk of 24. |
| The kids' tuition | What if, Calculators, Big purchases. `#/deck/tuition` | Rough | `app/test/depth.test.js` (the deck fills in). | Rough: a Blocks finding is open in part. There is no tuition calculator. The page is a checklist and now says so. A monthly amount shows only after the goal is added to the real plan, and a goal cannot be more than 5 years away. |
| Card vault | What if, Card vault. `#/cards` | Rough | `app/test/cardfit.test.js` (4 tests). | Fixed Dec 25 2026: a card with a yearly fee waits for a person with no pay; money sent to a parent is not card spending; when one thing holds every card back the page says so and folds the cards. There is no place to answer "Count yours" or the credit score. Not in the walk of 24. |
| Joy per dollar | What if, Joy per dollar. `#/joy` | Works | `app/test/joy.test.js` (5 tests). `app/test/export.test.js`, "joy per dollar: joy per $100". | Open (Slows): the ranking is by joy per $100, so Home (tapped 2) still sits above Fun (tapped 5). The words now lead with the taps. Not in the walk of 24. |
| Goals and life | My money, Goals and life. `#/life` | Rough | `app/test/more.test.js`, "several goals: each has its own monthly amount". `app/test/stuff.test.js`, "the life view". Walk of 24. | Rough: a goal amount is six amounts to tap, with no box for an own amount. For one household three milestones showed the same far date, "Mar 2073" (left, the life math; not re-tested). |
| Monthly check-in | My money, Monthly check-in. `#/checkin` | Works | `app/test/recur.test.js`, "check-in: a snapshot each time". `app/test/today.test.js`, "the first check-in says what moved". | Verified: the first check-in says what moved. Fixed Dec 25 2026: each balance has a little less, a little more, and what the plan expects after a minimum payment; a tap is kept as a guess, a typed number as close. Not in the walk of 24. |
| Level 2: Sharpen your plan | Today card. `#/q/<id>?from=l2` | Works | `app/test/level2.test.js` (6 tests). | Verified: the word "null" is gone from these screens. |
| Tasks (your whole list) | Plan, Tasks. `#/tasks` | Works | `app/test/stuff.test.js`, "things to do: five sizes". `app/test/session.test.js`, "tasks by when". `app/test/keep.test.js`, "the cash flow calendar". | Open (Polish): the page is named "Tasks" and the link says "Your whole list". The sum on the cash flow calendar does not follow from what is shown. |
| Statements and key dates | Plan, Statements. `#/statements` | Rough | `app/test/keep.test.js`. `app/test/outlook.test.js`, "key dates come from the same math the plan uses". Walk of 24. | Rough: a mortgage with no payment typed gets a payoff date on an assumed 30-year schedule ("Mortgage paid off Dec 2056" for a person aged 61). Fixed Dec 25 2026: the line says the 30 years are assumed and how to get the real date. The fixer called it not a bug; the re-tester did not agree. |
| Charts | Plan, Charts. `#/charts` | Works | `app/test/outlook.test.js`, "growth starts at what is invested today and crosses the FI line at the FI age". | Verified: the growth line is whole and the axis reaches its top. |
| My ratios | Plan, My ratios. `#/ratios` | Works | `app/test/plan.test.js`, "ratios: traditional and FIRE sets, each with a target and a source". `app/test/depth.test.js`, "23 ratios, each a card". | Not a task in this batch's usability tests. |
| How far you've come | Plan, How far you've come. `#/progress` | Works | `app/test/progress.test.js` (5 tests). Walk of 24. | Needs a check-in or a bank file before it has anything to show. |
| Profile | Me, Profile. `#/profile` | Works | `app/test/me.test.js` (7 tests). Walk of 24. | Verified: other people on the plan are named; a homeowner's line. Open (Polish): the fold says "1 thing to check" and holds more; for one household the spending lines add up to $2,850 under "$1,350 a month". Left: which words get a tap, and Show the math on the totals. |
| Learn | Me, Learn. `#/skills` | Works | `app/test/levels.test.js`. `app/test/me.test.js`, "a skill the plan shows is already done is not offered". | Verified: "I did this" keeps the place and can be taken back. Fixed Dec 25 2026: the three offered follow the debts (investing and card offers wait for high-interest debt), and the 25 groups wait behind one tap. Open (Slows): nothing to read behind each skill. Not in the walk of 24. |
| Quizzes | Me, Quizzes. `#/quiz` | Works | `test/quizcore.test.js` (the shared quiz engine). | Verified: the result has "Open it in Learn". Open: the small print says the letters change which skills lead. In the app a quiz changes nothing in Learn. Not in the walk of 24. |
| Export | Me, Export. `#/export` | Works | `app/test/export.test.js`, "the sheet: every live formula gives the number the app shows". `app/test/me.test.js`, "the CSV says each choice in words". | Verified: the CSV reads in words and adds up; a refused copy says so. Not in the walk of 24. |
| Share and sign-in | Me, Share. `#/share`, `#/signin`, `#/s/<id>` | Works | `app/test/signin.test.js`. `app/test/together.test.js`, "the copy a share link shows holds the road, dates and things to do". | Needs the internet. No sign-in form was sent in the test or the re-test, so the sign-in fix is "fixed, not re-tested". Verified: Share says nobody but you can see the plan and what an account adds. Not in the walk of 24. |
| The call page | My money, "On a call: what to ask next". `#/call` | Works | `app/test/onboarding.test.js`, "askNext: open questions first, then guesses to check". Walk of 24. | It is the first row of My money and reads as a coach's tool. Whether people with no coach should see it is an open question. |
| Coach's tools: the list of clients, a session, a live call, End call, client mode | `#/coach`, `#/session`, `#/endcall`. Needs a coach's sign-in. | Works | `app/test/more.test.js`, "the coach agenda comes from the plan". `app/test/live.test.js`. `app/test/together.test.js`, "a coach changing a client's plan". | Not in this batch's usability tests. Not in the walk of 24. |
| File links and the join page | The admin's "Add a person" card. `#/join` | Works | `app/test/invite.test.js` (8 tests). `tools/e2e/invite_walk.cjs`. | Not in this batch's usability tests. |
| The question editor | Admin only. `#/editor` | Works | `app/test/together.test.js`, "the admin's changes are laid over the shipped questions". | Not in this batch's usability tests. |

## Added Dec 27 2026: the big launch

Works: its own tests pass and it opens in the walks. No row here has an independent check of its numbers yet. One tester who built none of it tried the list once (`docs/vision-1/JOINED-TRY.md`).

| Feature | Where | Status | What proves it |
|---|---|---|---|
| Now, Could be, Planned | The chips under a number on Today and Plan | Works | `app/test/states.test.js` |
| What matters to you, and the Values plan | `#/values`, `#/valuesplan` | Works | `app/test/values.test.js`, `app/test/valuesplan.test.js` |
| Goals after work stops, and a goal's three prices | `#/life` | Works | `app/test/goalmoves.test.js`, `app/test/later.test.js` |
| How fast a goal costs more | `#/life`, on each goal | Rough | `app/test/rises.test.js`. The figures were read in search results, not on the source pages. |
| The map | `#/path` | Works | `app/test/map.test.js` |
| Real life on the life line | `#/life` | Works | `app/test/heartbeat.test.js`. Typical amounts are guesses. |
| Not sure what you want? | `#/life` | Works | `app/test/suggest.test.js` |
| Famous advice, sorted for you | `#/skills` | Works | `app/test/advice.test.js` |
| Learning to spend | `#/later` | Works | `app/test/spendlearn.test.js` |
| Turn it | `#/charts` | Works | `app/test/layers.test.js` |
| A coaching session from agenda to wrap-up, and money found | `#/session`, `#/finish` | Works | `app/test/cycle.test.js` |
| Tax by kind of income | Every page that shows tax | Works | `app/test/moneyin.test.js` |

## The Rough rows, in one place

1. **Tax view for retired people, very high income, and next year.** A pension is counted as Social Security until it is split out. Next year uses the 2026 rules. Two New York limits are not applied.
2. **Bank and card files.** A bank file can put tuition under Fun.
3. **Random markets.** Its count can differ a lot from the history replay, from the same start. The page says why.
4. **A second adult, or a parent supported.** A third adult is named on Profile but can be changed only after sign-in. Money sent to a parent is counted as card spending in the card vault.
5. **Two states.** One state only, and no credit for tax paid to the other.
6. **The kids' tuition.** A checklist with no number.
7. **Card vault.** No place to answer "Count yours" or the credit score.
8. **Goals and life.** No box for an own goal amount. Some milestone dates look off.
9. **Statements and key dates.** The sum on the cash flow calendar does not follow from what is shown.

## Practice script: five run-throughs, 15 minutes each

### Before you start

- Use a private window, and do not sign in. Then the practice household never touches your own plan. Close the window to clear it.
- Open the app's address for the beta. From the repository: run `python3 -m http.server 8000`, then open `http://localhost:8000/app/`.
- Use a phone, or a narrow window (390 wide), for runs 1 to 3. Use a laptop for runs 4 and 5.
- Every household here is made up. They are in `app/test/clients.js`.
- **Type each number in the box** ("Or type the number"). A tapped range is saved as its middle, and the numbers below will not match.
- The questions come in about the order given. When another question shows, pick the closest answer or tap "Skip for now", and write it down.
- The numbers were worked out by the app's own math on Dec 26 2026. A date such as "Apr 2027" moves one month later for each month after that.
- For some people Today folds the four tiles behind "See the big numbers". Tap it to see them.
- These scripts were not walked by hand in a browser, tap by tap. The numbers come from the math. If a button has other words than the script says, use the closest one and write it down.

### Run 1: a single worker with one job (id `spark`). The first session, end to end.

Main features: the first questions, the reveal, Today, the plan's numbers, Show the math, the "i", My money, the road, One-page plan, saving on the device.

1. Open the app. Tap "Find out". Start a timer.
2. Give these answers.

| Question | Answer |
|---|---|
| What brought you here today? | Making work optional |
| How old are you? | 25 |
| What do you do right now? | A job |
| How often do you get paid? | Every 2 weeks |
| Who is this plan for? | Just me |
| Does anyone count on your money? | Just me |
| Where do you live? | I rent |
| How do you feel about money right now? | Getting by |
| Do you have health insurance? | Through my job |
| Is any debt past due or in collections? | No, I'm up to date |
| If your income stopped today, how long could you cover your bills? | 1 to 3 months |
| What do you owe? | Nothing. Go on. |
| Where is your money? | Checking, High-yield savings, 401(k) or 403(b), Roth IRA |
| How much lands in your bank each payday? | 2700 |
| Does anything else come in? | No |
| Does money go to retirement before your pay lands? | 1400 |
| Does your job match what you put in a 401(k)? | Yes, and I get all of it |
| About how much does your job add a month? | 350 |
| Home, Food, Getting around, Bills, Fun | 1200, 400, 120, 150, 350 |
| The amounts in each account | Checking 4000, High-yield savings 16000, 401(k) 38000, Roth IRA 22000 |
| When would you like work to be optional? | By 45 |
| What's your highest deductible? | 1000 |
| Did you name who gets your accounts? | Yes |

3. The reveal shows. Stop the timer. Check: "Left over each month $3,630". "Savings rate 71%". "Net worth $80,000". "Work optional, if you follow your plan: Age 33". "Goal: $823,941 invested."
4. Tap "See what to do first". Today opens. Check the first line: "Follow your plan and work becomes optional around age 33, at $823,941 invested. At today's pace: age 42."
5. Check the step line: "Step 7 of 9: Reach Quiet Quitting FI: $98,177 invested".
6. Check "Your next thing to do": "Give the $3,625 left over each month a job".
7. Check the four tiles: "Safe to spend this month $350". "Net worth $80,000". "Debt-free date: No debt". "Time to your next goal: 4 months, Net worth of $100,000, Apr 2027".
8. Under Net worth, tap "Show the math". You should see the four accounts add up to $80,000.
9. Tap a dotted word, for example "Quiet Quitting FI" on the road. A plain meaning opens. Tap outside it. It closes.
10. Open My money. Open Money in: a month comes to $5,850. Open Money out: $2,220. Open What you have: $80,000.
11. On Money out, tap Change on Food. Type 400 again. Under "How sure?" pick Exact. Go on. You should land on Money out again, and the total stays $2,220.
12. Open Plan, then The road. "You are here" is on step 7.
13. Open Plan, then One-page plan. Check the first line: "$5,850 a month comes in and $3,630 of it is left over. On this plan, work is optional around age 33." Check the tiles: "Emergency fund 9 months". "Savings rate 71%".
14. Reload the page. Today opens with the same numbers. Nothing was lost.

**What to write down**

1. The minutes from "Find out" to the reveal.
2. Each question where you stopped to think, and why.
3. Each number that differs from this sheet, with the name of the screen.

### Run 2: a couple with kids (id `couple-kids`)

Main features first: the first questions with a partner, Today, the plan's numbers, My money. Then: couples, Goals and life, the Tax view by two taps.

1. Open a new private window. Tap "Find out".
2. Give these answers.

| Question | Answer |
|---|---|
| What brought you here today? | Am I okay? and Getting on the same page |
| How old are you? | 38 |
| What do you do right now? | A job |
| How often do you get paid? | Every 2 weeks |
| Who is this plan for? | The two of us |
| Does anyone count on your money? | A partner, Kids |
| Where do you live? | I own |
| How do you feel about money right now? | Getting by |
| Health insurance, debt past due, how long you could cover bills | Through my job. No, I'm up to date. 1 to 3 months. |
| What do you owe? | Mortgage, Car loan |
| Where is your money? | Checking, Savings, 401(k) or 403(b), Roth IRA, Home value |
| How much lands in your bank each payday? | 3300 |
| Does anything else come in? | No |
| Does money go to retirement before your pay lands? | 600 |
| Does your job match? How much does it add a month? | Yes, and I get all of it. 300 |
| How does your partner make money? How often are they paid? | A job. Every 2 weeks. |
| How much of theirs lands each payday? | 2200 |
| Does any of their pay go to retirement first? | 250 |
| How much does their job add to their 401(k) a month? | 100 |
| Home, Food, Getting around, Bills, Fun | 3400, 1700, 700, 700, 900 |
| The amounts you owe | Mortgage 355000 at 5.75%. Car loan 14500 at 6.9%. |
| Are your minimums on autopay? | Yes, all of them |
| The amounts in each account | Checking 9500, Savings 14000, 401(k) 128000, Roth IRA 31000, Home value 520000 |
| When would you like work to be optional? | By 65 |
| What's your highest deductible? | 1000 |
| Do you have life insurance? | Only through work |
| Did you name who gets your accounts? | Yes |

3. The reveal. Check: "Left over each month $4,227". "Savings rate 42%". "Net worth $333,000". "Age 55". "Goal: $2,637,443 invested."
4. Today. Check the step line: "Step 5 of 9: Build your big cushion to $58,444".
5. Check "Your next thing to do": "Check if your life insurance at work is enough".
6. Check the tiles: "Safe to spend this month $900". "Net worth $333,000". "Debt-free date Dec 2031", with "Following your plan, not counting the mortgage" under it. "Time to your next goal: 9 months, Big e full, Sep 2027".
7. My money, Money in. You should see two paychecks: yours at $7,150 a month and your partner's at $4,767 a month. Together $11,917.
8. My money, Money out: $7,400.
9. My money, Goals and life. Tap "Add a goal". Pick "The kids' tuition", "$30,000", "Within a year". Tap "Add this goal".
10. Go to Today. "Your next thing to do" now reads: "Set aside $2,500 a month for the kids' tuition". The last tile reads "12 months, Money for the kids' tuition, Dec 2027".
11. Plan, Tax view. It asks for two taps. Tap "Married, filing together" and "New York State". Check: "Wages" about $192,106. "Standard deduction" $32,200. "Taxable income" about $159,906. "Tax" about $24,603. Federal marginal rate 22%. Under the numbers you should read that gross pay is worked back from your take-home.
12. Plan, One-page plan. The month and the net worth on the sheet should match steps 3 and 8. "Work optional, on this plan" reads "About age 56". It was 55 before the goal.

**What to write down**

1. Was it clear at each partner question whose pay or whose account was meant?
2. The goal amount was $30,000 because there is no box for $24,000. Did that get in your way?
3. Each number that differs from this sheet, with the name of the screen.

### Run 3: heavy card debt (id `cards`)

Main features first: the first questions with debts, Today, the debt-free date, What you owe, "I did this", Undo. Then: Change one thing.

1. Open a new private window. Tap "Find out".
2. Give these answers.

| Question | Answer |
|---|---|
| What brought you here today? | Getting out of debt and Am I okay? |
| How old are you? | 28 |
| What do you do right now? How often are you paid? | A job. Every 2 weeks. |
| Who is this plan for? Does anyone count on your money? | Just me. Just me. |
| Where do you live? | I rent |
| How do you feel about money right now? | Getting by |
| Health insurance, debt past due, how long you could cover bills | Through my job. No, I'm up to date. 1 to 3 months. |
| What do you owe? | Credit card (2 of them), Student loan |
| Where is your money? | Checking, Savings |
| How much lands in your bank each payday? | 2150 |
| Does anything else come in? | No |
| Does money go to retirement before your pay lands? | Nothing yet |
| Does your job match what you put in a 401(k)? | Yes, but I don't get all of it |
| About how much does your job add a month? | Skip for now |
| Home, Food, Getting around, Bills, Fun | 1750, 650, 160, 280, 700 |
| The amounts you owe | Credit card 7400 at 26%. Credit card 2300 at 29%. Student loan 21000 at 5.5%. |
| Are your minimums on autopay? | Yes, all of them |
| The amounts in each account | Checking 1800, Savings 900 |
| When would you like work to be optional? | By 65 |
| What's your highest deductible? | 1000 |

3. The reveal. Check: "Left over each month $574". "Savings rate 12%". "Net worth -$28,000", with "Zero is your first milestone". "Age 62".
4. Today. The top reads "Next: your full 401(k) match". Check the step line: "Step 3 of 9: Get your full 401(k) match".
5. Check "Your next thing to do": "Raise your 401(k) to the full match".
6. Tap "See the big numbers". Check: "Safe to spend this month $700". "Net worth -$28,000". "Heavy debt gone Jan 2028", with "Debt at 8% and up. All debt gone by Oct 2036." under it.
7. My money, What you owe. Check the three rows, in this order: Credit card $2,300, 29.0%, gone Apr 2027. Credit card $7,400, 26.0%, gone Jan 2028. Student loan $21,000, 5.5%, gone Oct 2036. The first two say "heavy debt". Tap those words: a plain meaning opens.
8. Go to Today. On the match move, tap "I did this". The match question opens. Tap "Yes, and I get all of it".
9. Today again. The road is now on step 4. "Your next thing to do" reads: "Pay off the credit card ($2,300, 29%) first". An Undo strip shows at the foot.
10. Tap Undo. The road goes back to step 3.
11. Open What if. Read the line at the top: "Try a change and see what moves. Your plan stays as it is until you tap Keep this or Use this in my plan."
12. Open Change one thing. Move the slider "Spend less each month". A row beside your plan shows the change. Write down what the heavy debt date becomes. Do not tap "Keep this". Tap Discard.
13. Go to Today. The numbers are the same as in step 6.
14. Plan, One-page plan. Check the first line: "$4,658 a month comes in and $574 of it is left over. It goes to your high-interest debt first, which is gone by Jan 2028. On this plan, work is optional around age 62."

**What to write down**

1. Did Today tell you one thing to do first, and did you believe it?
2. After "I did this", was it clear what changed and how to take it back?
3. Each number or date that differs from this sheet, with the name of the screen.

### Run 4: near retirement (id `near-retired`), with After work stops and Random markets

Main features first: the first questions, the reveal, Today. Then: After work stops, Social Security choices, Random markets, required withdrawals, the one change, key dates.

1. Open a new private window on a laptop. Tap "Find out".
2. Give these answers.

| Question | Answer |
|---|---|
| What brought you here today? | Making work optional and Am I okay? |
| How old are you? | 61 |
| What do you do right now? How often are you paid? | A job. Every 2 weeks. |
| Who is this plan for? Does anyone count on your money? | Just me. Just me. |
| Where do you live? | I own |
| How do you feel about money right now? | Getting by |
| Health insurance, debt past due, how long you could cover bills | Through my job. No, I'm up to date. 1 to 3 months. |
| What do you owe? | Mortgage |
| Where is your money? | Checking, Savings, 401(k) or 403(b), Home value |
| How much lands in your bank each payday? | 2900 |
| Does anything else come in? | No |
| Does money go to retirement before your pay lands? | 1200 |
| Does your job match? How much does it add a month? | Yes, and I get all of it. 300 |
| Home, Food, Getting around, Bills, Fun | 1100, 700, 350, 450, 700 |
| The amount you owe | Mortgage 62000 at 3.5% |
| Are your minimums on autopay? | Yes, all of them |
| The amounts in each account | Checking 12000, Savings 28000, 401(k) 540000, Home value 430000 |
| When would you like work to be optional? | 66 (type it) |
| What's your highest deductible? | 1000 |
| Did you name who gets your accounts? | Yes |

3. The reveal. Check: "Left over each month $2,983". "Savings rate 58%". "Net worth $948,000". "Age 67". "Goal: $1,143,867 invested."
4. Today. Check: "Step 5 of 9: Build your big cushion to $40,260". "Your next thing to do": "Move $36,700 into a high-yield savings account". The tile "Debt-free date" reads "Only the mortgage".
5. Plan, After work stops. Near the top is a card "Counted, from an estimate". It says Social Security is an estimate from your take-home pay.
6. Tap "Add the number from my statement". Type 2700.
7. Check the row "The age work stops". It reads: "Your plan gets there at 62. You said 66."
8. With 62 picked, check: "The money lasted in 120 of 120 stretches of history." "Starting with $604,366 at 62".
9. Tap "66 (you said)". Check: "The money lasted in 124 of 124 stretches of history." "Starting with $386,858 at 66".
10. Look at "When to start Social Security". Check: "At 62: $1,890 a month", "Lasted 110 of 124". "At 67: $2,700 a month", "Lasted 124 of 124". "At 70: $3,348 a month", "Lasted 124 of 124".
11. In the card "Not counted yet", tap "Answer with two taps". Tap "Single" and "A state with no income tax". A row "Tax on what you take out, first year" now shows, about $3,482.
12. Go to Today. The first line now says work becomes optional around age 62, at $604,366 invested. The Social Security number did that.
13. Plan, Random markets. Wait for the 1,000 markets. With 66 picked, check: "In all 100 of 100 markets the money lasted to 95."
14. Tap "62 (your plan gets there)". Check: "100 of 100 work." "It starts as After work stops does: $592,951 at 62". "Spending in the first year, with health costs $58,560". Then tap "Start from today". Check: "99 of 100 work." "Money at 62, a middle market $612,680".
15. Tap "Show what has to come out". Check the row "At 75": about $16,383 in a middle market. The math under it says the largest year is about $25,771.
16. Tap "Find the one change". Check: "The plan is at 99 of 100 already. No change is needed to reach 90."
17. Tap "Try it with conversions". Read the first sentence. Write down the two counts, with and without.
18. Plan, Statements. Scroll to "Key dates". You should see "Mortgage paid off Dec 2056". This is a known Rough spot: no payment was typed, so a 30-year schedule stands in.

**What to write down**

1. After work stops and Random markets start from the same amount at the same age. Was it clear to you why their counts can still differ?
2. Did you find where to change the age work stops, and the Social Security number, with no help?
3. Each count or amount that differs from this sheet, with the name of the screen.

### Run 5: documents and tax (id `head-hsa`). A pay stub into Bring your documents, My paycheck, Tax view.

Main features first: a short first session. Then: Bring your documents, My paycheck, Tax view.

1. Open a new private window on a laptop. Tap "Find out".
2. Give these answers. Go fast: this part should take 3 minutes.

| Question | Answer |
|---|---|
| What brought you here today? | Am I okay? |
| How old are you? | 34 |
| What do you do right now? How often are you paid? | A job. Every 2 weeks. |
| Who is this plan for? | Just me |
| Does anyone count on your money? | Kids |
| Where do you live? | I rent |
| How do you feel about money right now? | Getting by |
| Health insurance, debt past due, how long you could cover bills | Through my job. No, I'm up to date. 1 to 3 months. |
| What do you owe? | Credit card |
| Where is your money? | Checking, Savings, 401(k) or 403(b), HSA |
| How much lands in your bank each payday? | 1750 |
| Does anything else come in? | No |
| Does money go to retirement before your pay lands? | 180 |
| Does your job match? How much does it add a month? | Yes, and I get all of it. 90 |
| Home, Food, Getting around, Bills, Fun | 1500, 650, 300, 280, 250 |
| The amount you owe | Credit card 1900 at 24% |
| Are your minimums on autopay? | Yes, all of them |
| The amounts in each account | Checking 1500, Savings 2800, 401(k) 9000, HSA 2100 |
| When would you like work to be optional? | By 65 |
| What's your highest deductible? | 1000 |
| Do you have life insurance? | No |

3. The reveal. Check: "Left over each month $755". "Net worth $13,500". "Age 62".
4. Today. Check: "Step 4 of 9: Pay off high-interest debt". "Your next thing to do": "Pay off the credit card ($1,900, 24%) first". The tile "Debt-free date" reads "Mar 2027".
5. My money, Bring your documents. Read the top: it takes a PDF with text, a CSV, a photo or a picture from your phone, and each value waits for your Yes or Change.
6. On the card "Pay stub", tap "Enter it by taps". This is the path for a paper stub. Enter these lines of the made-up stub.

| Line of the stub | Amount |
|---|---|
| Take-home pay of one paycheck | 1824.55 |
| How often you are paid | Every 2 weeks |
| Gross pay of one paycheck | 2230.77 |
| Federal income tax | 32.43 |
| Social Security | 130.25 |
| Medicare | 30.46 |
| 401(k), before tax | 83.08 |
| Health insurance, each paycheck | 80 |
| HSA, each paycheck | 50 |

7. Check the page's list: the pay stub's lines are now under "Got these".
8. Go to Today, then My money, Money in. The paycheck is now $1,824.55 each payday, about $3,953 a month. The document changed the plan's take-home. Left over is now about $916.
9. My money, My paycheck. The gross pay and the three lines taken before tax are already there. Tap "Head of household" and "A state with no income tax".
10. Look at "Your stub, rebuilt". Federal income tax reads $117.05. Open "Compare with your real stub". Federal income tax and Net pay are marked "Look at this": the real stub takes $32.43.
11. Open "Your W-4". In "Step 3: the amount for children and other dependents" type 2200.
12. Check "Your stub, rebuilt" again: Federal income tax $32.43. Social Security $130.25. Medicare $30.46. Net pay $1,824.55. In the compare, all four lines read "Matches". These four numbers are the independent proof's answer for this household.
13. Look at the year on the same page. Check "What your W-2 would show": Box 1 about $52,460. Box 2 $843.18. Box 3 and Box 5 about $54,620. The year ends on about $2,000 to pay. That is because the plan does not know the child yet.
14. Open Me, Profile, "Pay and taxes". Answer "How many of your kids are under 17?": 1. Answer the child care question: type 7800. Answer "How many kids under 13 is that for?": 1.
15. Plan, Tax view. Check the rows: "Adjusted gross income" about $52,460. "Standard deduction" $24,150. "Taxable income" about $28,310. "Tax" about $3,043. "Child Tax Credit and credit for other dependents" $2,200. "Child and dependent care credit" $1,050. "Saver's credit" $200. "Total tax, after credits" about -$407. "Tax taken from your pay" $843.18. "Refund" about $1,250.
16. Check the tiles: Federal marginal rate 12%. Room left in the bracket about $39,140.
17. Open "Add what the plan does not know yet". In "College costs you paid this year" type 3000. Leave the first four years as yes. Check: "Education credit" $2,250, and "Refund" $3,443.18. This is the independent proof's refund for this household.
18. Go back to My paycheck. The year there ends on the same refund as the Tax view.

**What to write down**

1. Entering a stub by taps: how many minutes, and which line was hard to find?
2. When the rebuilt stub did not match the real one, did the page lead you to the W-4?
3. Each number that differs from this sheet, with the name of the screen. Also note if the Tax view and My paycheck ever show two different refunds.
