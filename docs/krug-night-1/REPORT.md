# SLAM-NIGHT-1: independent on-page test

Date: 2026-12-26. Tester: an independent agent that did not build the batch. Through the page only, as a first-time user.

## How it was run

- Playwright, the pre-installed Chromium, deviceScaleFactor 1, widths 390, 1280 and 1440. Own server on port 8755. Every call to a host other than this machine was stopped (the only ones tried were to supabase, all stopped).
- Console and page errors were recorded on every page.
- **What was tested: commit b8806a9f on beta**, exported to a scratch folder and served from there. Reason: while the test ran, uncommitted edits were landing in the working tree (app/js/math/ref2027.js, taxrules.js, tax.js, taxview.js, paycheck.js, data/reference-2026.json, tools/app_reference.cjs, between about 09:49 and 09:51 UTC). During those edits the working tree once stuck on "Loading..." with the page error "Cannot read properties of undefined (reading 'single')". That error is not held against the batch. The first pass (390, on the working tree, before the edits) and the second pass (all three widths, on b8806a9f) gave the same text on every screen compared.
- Evidence (screenshots, the text of every screen, the scripts): /tmp/claude-0/s/858274643774/scratchpad/night1test/ (shots/, texts/, flow_*.json). The first pass is in shots_worktree/ and texts_worktree/.
- The client for check 1: 28, a job, just me, paid $2,900 every 2 weeks, $5,004 out a month, rents ($1,900), 2 credit cards, 1 student loan, checking, savings, 401(k); only card 1 has an amount ($5,000 at 25%); "Go on, I will fill the rest in later" on both amount screens; nothing to retirement, no match, work optional by 60. The app shows $6,283 in and $1,279 left before debt, as in the brief.

## Check 1. A blank balance is never zero (the blocker)

Result: **FAIL**. The four named screens are fixed. At least twelve other screens still show the old answer, at all three widths (the text is the same at 390, 1280 and 1440).

### The four named screens: pass at 390, 1280, 1440

| Screen | What it shows | Result |
|---|---|---|
| Reveal | "2 debts and 3 accounts have no amount yet. They are not counted as zero. Tap one to add it." with a chip for each line. "You owe at least $5,000. Your debt-free date needs 2 amounts." Net worth "needs 5 amounts". Work optional "needs 5 amounts". | pass |
| Today | The same line and chips. Steps 2, 4, 5, 6, 7, 8, 9 read "needs N amounts". Under See the big numbers: "You owe at least $5,000", debt-free date "needs 2 amounts", time to next goal "Not yet. The dates need 5 amounts first". | pass, with the troubles below |
| One-page plan | The same line and chips. Net worth "needs 5 amounts", Emergency fund "needs 2 amounts", Debt "at least $5,000. Its date needs 2 amounts", Cash "needs 2 amounts", Retirement accounts "needs 1 amount", Owed "at least $5,000", every row of Dates ahead "needs N amounts". | pass, with the troubles below |
| Ratios | The same line and chips. Every ratio that uses a balance reads "Needs your balances". | pass, with one trouble |

One tap to a blank line works: a chip opens the amount screen with that line open (for the second card: "#/q/debts?from=plan&open=..." with "Credit card #2" open).

### Where a blank still reads as zero, a date or an age (commit b8806a9f, all three widths)

Each is quoted from the screen with 2 debts and 3 accounts blank.

1. **What you have** (#/have): "NET WORTH -$5,000. What you have ($0) minus what you owe." Show the math: "$0 cash + $0 retirement + $0 other investments - $5,000 owed = -$5,000."
2. **Show the math** (#/math): "NET WORTH -$5,000" and "CUSHION 0 months. $0 cash / $5,158 going out each month = 0 months."
3. **Statements** (#/statements): "Owed $5,000", "Net worth -$5,000", and the same "$0 cash + $0 retirement..." line.
4. **Today**, See the big numbers, Net worth, Show the math: the tile says "needs 5 amounts" and the line under it says "$0 cash + $0 retirement + $0 other investments - $5,000 owed = -$5,000."
5. **Change one thing** (#/whatif): "Work optional, following your plan: Oct 2060 (age 62)", "Age 60: $1,242 a month", "Net worth today -$5,000", "Net worth in 5 years $74,261", in 10 years "$183,971", in 20 years "$553,659".
6. **After work stops** (#/later): "62 (your plan gets there)", "Your plan gets there at 62. You said 60."
7. **Random markets** (#/markets): "Your plan gets there at 62", "55 of 100 work", "Money at 62, a middle market $952,205", Show the math: "Start today with $0, add $1,078 a month (the pace of your plan) and stop work at 62."
8. **The road** (#/path) and **Charts** (#/charts), the chart Your money over time: "Age 67: $2,491,840 (today's pace $0)", "Follow your plan and you cross the FI line around age 62", "Starts with $0 invested."
9. **The road**, step 4, and **What you owe** (#/owe): "Credit card ... $5,000 gone Jun 2027", "Total interest: $370". The two blank debts are not in the list at all. This is the old "debt free by" answer one month later, on two screens.
10. **Goals and life** (#/life): "Halfway to debt-free: around early 2027", "Net worth reaches zero: around mid 2027", "All debt gone: around mid 2027", "Net worth reaches $100,000: around mid 2033".
11. **Tasks** (#/tasks), Cash flow calendar: "Checking, the next five weeks. It has $0 today." and "Checking dips $1,273 under $0 around Jan 1."
12. **My money** (#/money): "What you owe $5,000" (not "at least"). **Profile**: "3 accounts, $0 · 3 not answered yet", "3 debts, $5,000 · 2 not answered yet".

Smaller ones, on the named screens themselves:

13. Reveal, Today, one-page plan: "Left over each month $1,125" and "Debt payments -$154" count the payments on the two blank debts as $0. No "at most" or "at least" on either. The savings rate "18%" stands on the same number. (With both filled in it is $958 and 15%.)
14. Today, the road, Tasks, the one-page plan: "Save $1,000 **more** for a starter emergency fund" while Savings is blank. "More" says savings is zero. Reveal: "Next up: save $1,000 for a starter emergency fund."
15. One-page plan, Protection: "Starter emergency fund ○ to do", "Full emergency fund ○ to do" while both cash accounts are blank. Reveal: "Safety net 2 of 5 in place".
16. Ratios: "Interest against take-home 2%" under "MORE · 1 OF 1 IN RANGE": the interest on two blank debts is not in it, and it is counted as in range.
17. Statements, Cash flow: the four spending groups that were skipped read "Food $0, Getting around $0, Bills and subscriptions $0, Fun and everything else $0".

Clean: Tax view and My paycheck (they ask for their own answers first and show no balance), Bring your documents, Calculators, Big decisions (the list), Export (the screen; the file was not opened).

### Filling the blanks: counts go down, but the dates do not all come back

- Filled card 2 ($2,000, 22%) from the Reveal chip: the line became "1 debt and 3 accounts have no amount yet" on all four screens, the chip for it left, "You owe at least $7,000. Your debt-free date needs 1 amount." Pass.
- Filled the student loan ($10,000, 6%) from the Today chip: "3 accounts have no amount yet". Net worth "at least -$17,000" (right: the accounts can only add). The debt dates came back: "Heavy debt (8% and up) gone by Sep 2027. All debt gone by Feb 2037." Pass, with trouble: those dates sit behind the starter emergency fund, which still "needs 2 amounts".
- Typed 0 for Checking: accepted as "$0 Close", an answer, and the count went down. Pass.
- Filled Savings ($500): "1 account has no amount yet". **Fail**: Net worth now reads "**at least ?**" on Reveal and on the one-page plan; Emergency fund reads "**?**"; "Starter emergency fund ? to find out"; the Cash row is gone from What you have and owe.
- Filled the 401(k) ($10,000), then "Back to my plan": no line is blank any more, and the one-page plan still reads Net worth "?", Emergency fund "?", no Cash or Retirement rows, no Work optional block, "Work being optional is not in view yet", "4 of 13 pieces in". Reveal: Net worth "?". Ratios: "100% = ? invested · SLAM road, step 8". What you have: "NET WORTH Not yet. What you have ($11,000) minus what you owe. Needs your accounts." **Fail.**
- Cause seen on the page: "Go on, I will fill the rest in later" leaves the two list questions open ("WHAT YOU HAVE · 1 OF 2 · ABOUT 3 LEFT"). The chips lead back with "Back to my plan", not through "Done, next". Only after opening Where is your money, tapping "Done, next", then What do you owe, "Done, next", and one more question, did the numbers come back: Net worth -$6,000, Emergency fund 0.2 months, "About age 62", "To stop at 60: $1,178 a month", Work optional Nov 2060.
- The debt dates also changed at that moment: "Heavy debt gone by Sep 2027", "Credit card paid off Jul 2027" before, and "Jul 2027", "May 2027" after. So while the accounts question was open, the $1,000 of known cash was left out of the dates.

## Check 2. The two amount screens (#/q/debts_amt, #/q/accounts_amt)

| Claim | 390 | 1280 | 1440 |
|---|---|---|---|
| Count chips only at 4 lines or more | pass: none at 3 lines; at 4, "1 of 4 ready, 0 fully complete, 4 with details left, 2 using it, 2 paying it" | pass: none at 3, back to none after removing the 4th | pass |
| "Select to remove" and "Reorder" in one small menu, both work | pass: "Remove or reorder" opens both. Reorder moved the student loan up ("Undo: New order saved"). Select to remove took card 2 out ("Undo: Removed 1 debt") and Undo brought it back. | pass | pass |
| No "Bank not picked yet 3 · $0" | pass: not on any screen at any width | pass | pass |
| Rate box has no 6.66 | pass: the placeholder is empty | pass | pass |
| Undo never covers a label or a field | trouble | trouble | trouble |

Undo: it is now a strip docked to the bottom of the window, full width, 49px tall, with its own background. At the end of the page nothing is under it. At the top and the middle of the page it sits over whatever is at the bottom of the window. Seen: at 390, top, over the head of a line ("Car loan · No balance yet · Needs: balance"); at 390, middle, over "8% is typical for this kind of debt" and "More"; at 1280 and 1440, top, over "401(k) or 403(b) · No balance yet"; at 1280, middle, over the main button "Go on, I will fill the rest in later". Scrolling clears each one. On a strict reading of the claim this fails at top and middle; nothing is ever out of reach.

Other things seen here:
- "2 using it" and "2 paying it" (count chips for debts): a first-time user cannot tell what they mean. Minor.
- In Reorder the two cards are both "Credit card" (no #1 and #2, no amount), and the hint says "Number 1 is the one you use most", which does not fit debts. Minor.
- The Undo strip shows "Undo: last change" on arriving from a chip, before any change. Minor.

## Check 3. Names

- Not found on any client screen reached (Today, road, reveal, one-page plan, ratios, glossary, questions, tasks, charts, the 37 menu screens): "Little e", "Big e", "Quiet Quitting FI", "Coast FI", "$1,000 buffer". Pass.
- "Starter emergency fund" and "Full emergency fund" are the names on Today, the road, reveal, the one-page plan and the glossary. Pass.
- Trouble: "small surprise" is still in the sentence under the step on Today, the road, Tasks and the one-page plan: "Get to $1,000 in savings so a small surprise never goes on a card."
- Trouble: the full emergency fund has two more names: "CUSHION" on Show the math, and a ratio row "Cushion (Rule of 5: 5.6 months at your age)" next to a second row "Emergency fund (3 to 6 months of spending)". Learn says "Build a starter cushion fast" and "Check your Coast number", "Coast, Lean, Full and Fat".
- Trouble: step 4 is "Heavy debt (8% and up)" on the road and Today, and "high-interest debt" on the one-page plan, the reveal and the step title.
- The two later steps are now step 7 "Any job will do" ("Invest $99,592, so any job will do. From here, just a full Roth IRA each year still gets you there.") and step 8 "Saving can stop" ("Invest $135,399, so saving can stop. You could stop saving for retirement completely and still get there."). Step 6 is "Retire on time", step 9 "Financial independence". "Saving can stop" is clear on first read. "Any job will do" is clear only with its sentence; alone on the road strip a first-time user may read it as advice to take any job. The glossary explains both in plain words.
- Coach view (the old names beside the plain ones) was not reached: see What could not be tested.

## Check 4. Wording on the one-page plan

- Plan that gets there sooner (35, a couple, $13,000 a month in, $4,000 out, asked for 67): "Work optional, on this plan: About age 43", then "You asked for 67. This plan gets there about 24 years sooner." No "To stop at" line. Pass.
- Plan that falls short (the check 1 client, everything filled): "Work optional, on this plan: About age 62", "To stop at 60: $1,178 a month". Pass.
- Savings rate with nothing going to savings: "18% is possible, if what is left over is saved" and, under How it measures up, "15% is possible". Pass.
- Trouble: the couple puts about $1,900 a month into retirement (13% of pay) and the page says "Savings rate 73% ✓ on target". The 73% is still mostly money that is only left over ("if what is left over is saved" is on the tile above). "On target" switches on as soon as any money goes to savings.
- Trouble (one answer): the graph after What do you owe says "The high-interest part is gone around Jul 2027" where the one-page plan at the same moment says "High-interest debt gone Sep 2027" and "Credit card paid off Jul 2027".

## Check 5. Progress

"About N left", question by question (the check 1 client, 390 and 1280): 23, 22, 21, 21, 21, 20, 19, 18, 17, 16, 15, 15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, then the last question with no count. A couple with kids at 1440: 23, 22, 21, 21, 21, 21, 21, 21, 21, 21, 20, 19, 18, 18, 17, 16, 16, 15, 14, 13, 12, 11, 10, 9, 8, 7, 7, 6, 5, 4, 3, 2. It never went up while answering. Pass.

"That added N questions": shown once, on the next question, each time the count held: "That added 2 questions." after A job, "That added 3 questions." after The two of us, "That added 2 questions." after the partner's job, "That added 1 question." on What do you owe, on the match amount, and after Kids. Going Back and forward with the same answer did not show it again. Pass.

Troubles:
- After a reload on "Who is this plan for?" the count went from "ABOUT 21 LEFT" to "ABOUT 22 LEFT". The count can go up across a reload.
- One run of three at 1280 showed no "That added" line on What do you owe and on the retirement question while the count held at 15 (the screenshot confirms it). The other two runs showed it. It ran while the machine was busy; not reproduced.

Progress bar: 8 parts (You, In, Out, Have, Owe, Future, Split, Safety) on the first question and on every question after, at all three widths. None left. Pass.

"Skip for now": a link (underlined, no border) under the answers on pick, amount and rate questions. Same style everywhere it shows. Trouble, because it is not on every question and not always the same words:
- No skip link at all on "All together, about how much goes out in a month?" (an amount question), "Does anything else come in?", "Where is your money?" and "What do you owe?".
- "What's your highest deductible?" has "Not sure" in its place; the match amount has "Not sure, leave it out"; the partner's match has "No match, or not sure".
- On "About how much lands in your bank each payday?" the link sits under the ranges but above one more answer, "I only know the monthly total".

## Check 6. Tax view (#/taxview), next year

| Filer | Standard deduction 2027 | Other 2027 numbers on the page | "2026 rule" rows | Result |
|---|---|---|---|---|
| Single | "-$16,600" (2026: -$16,100) | brackets "12% from $12,800, 22% from $52,025, 24% from $109,125, 32% from $208,325, 35% from $264,550, 37% from $661,375"; Social Security pay limit $192,300; 401(k) $25,500, $8,500 from 50, $11,750 at 60 to 63; IRA $7,500 and $1,100; Roth IRA range $158,000 to $173,000; saver's credit top income $41,500; earnings limit $25,560 | saver's credit 50% and 20% lines, extra deduction at 65, limit on state and local tax, earned income, care and education credits, state and city tax, tax taken from each paycheck, every other line | pass |
| Joint, 1 child under 17 | "-$33,200" (2026: -$32,200) | "Child Tax Credit and credit for other dependents -$2,300" (2026: -$2,200); brackets from $25,600, $104,050, $218,250, $416,650, $529,100, $793,650; Roth range $250,000 to $260,000; saver's credit $83,000 | the same rows | pass |
| Head of household | "-$24,925" (2026: -$24,150) | saver's credit $62,250 | the same rows, plus "Bracket starts ... 2026 rule" | pass |

The tax itself was checked by hand for the single filer (taxable $77,741, tax $11,645), the joint filer ($159,929, $24,267) and head of household on 2026 brackets ($64,395, $7,373). All match.

Troubles:
- A couple who answered "Kids" in the questions gets no Child Tax Credit line until "Kids under 17" is answered in Profile. The tax view does not ask for it and does not say it is missing.
- For the couple, "Social Security and Medicare from your pay" is $14,500 for 2026 and $14,984 for 2027 on the same wages ($193,129). The $484 step is what one person's pay limit moving from $184,500 to $192,300 would give. Each partner earns under the limit, so the two years should match. Not confirmed; a question for the builder.
- No sideways scroll at 390, 1280, 1440. The two columns stack on a phone.

## Check 7. Bring your documents, the picture flow

- (a) One file under /vendor/read/ held open forever, then a clean pay stub picked. Pass for all four: the main script (tesseract.esm.min.js), the worker (worker.min.js), the wasm file (tesseract-core-simd-lstm.wasm.js) and the traineddata file each dropped to the tap fields at 30 to 31 seconds: "We could not read this picture. Try once more, or use the taps. What you confirmed is kept." with "Enter it" on each line. No page error; one console warning ("The reading stood still"). Minor: the words blame the picture when it was the reader that did not load.
- (b) bank__crumpled.jpg: no crop on any of the 4 rows, and each says why: "No picture of this line: a private number is on it or may be beside it. Look at your paper for this one." Card statements (clean, crumpled, screenshot, tilted, glare): 19 crops looked at one by one: "New balance 7,400.00", "Minimum payment due 222.00", "Purchases 26.00%", "Credit limit 9,000.00". No part of a card or account number in any. The row "Last 4 digits of the card" has no crop and gives the same reason. Pass.
  - Seen on the way: the last 4 digits were read as 0466 (clean), 0468 (crumpled and tilted) and 7504 (screenshot) for what looks like the same statement. Each is marked "Check this one".
- (c) "How often you are paid" on stubA__clean.png has its crop: "Pay frequency: Every two weeks". Pass.
- localStorage slam_plan_v1 was the same before and after every read (10 reads), and after choosing "A new account" or "A new card", before any Yes. Pass.

## Check 8. General, at each width

- Sideways scroll: none on 37 menu screens plus the reveal, the questions, the amount screens and the tax view, at 390, 1280 and 1440 (111 screens in the sweep, each also with every fold opened).
- "Something broke on this screen": never. Page errors on b8806a9f: none. "NaN" or "undefined" in text: none.
- No red found on the reveal, Today, one-page plan, ratios, amount screens, a question, the tax view. No em dashes. Inputs have borders. Buttons look like buttons.
- Verdict words: "✓ on target" on the one-page plan (also in check 4).
- Trouble: the one-page plan at 1280 and 1440 shows the phone shell (Menu and Back on top, the five-place bar along the bottom) where every other screen at those widths has the side rail.
- Trouble: resizing the window on the reveal replays its fade-in from blank (seen when the screenshot tool changed the window size).
- Minor: on "How old are you?" the box to type in sits 8px to the right of the button under it, with a "0" placeholder.
- Minor: "1 account has no amount yet. They are not counted as zero. Tap one to add it." ("They" for one line.)
- Minor: both cards are "Credit card" on the chips; the second one cannot be told from the first before tapping.
- Minor: "Your numbers so far: 0 of 5. About $850 left a month" shows on the questions before any number is given.
- Minor: a brand new plan shows "Time for your monthly check-in" on Today.

## Findings, by severity

Blocker
1. A blank balance still reads as zero, a date or an age on twelve screens: What you have, Show the math, Statements, the Show the math line under Net worth on Today, Change one thing, After work stops, Random markets, the road chart and Charts, the road step 4 and What you owe, Goals and life, Tasks (cash flow calendar), My money and Profile. See check 1, items 1 to 12.
2. After every blank is filled from the chips, Net worth reads "?" (and "at least ?" with one left), Emergency fund "?", "100% = ? invested", and the Work optional block is gone, until the person finds "Done, next" on both list questions. The debt dates shown in between leave out known cash (Sep 2027, then Jul 2027).

Major
3. Left over each month, Debt payments and the savings rate count the payments on blank debts as $0 with no "at least" (items 13).
4. "Save $1,000 more" and "Starter emergency fund ○ to do" while savings is blank (items 14, 15).
5. Two dates for the same thing: "high-interest part gone around Jul 2027" on the graph, "Sep 2027" on the one-page plan.
6. No skip link on four questions, and three other wordings for it.
7. "About N left" goes up by one after a reload.
8. The Undo strip sits over the head of a line at the top of both amount screens, and over the main button at 1280, until the page is scrolled.
9. "Savings rate 73% ✓ on target" when most of it is only left over.
10. No Child Tax Credit for a household with kids until a Profile question is answered, and the tax view does not say so.
11. Three names for the full emergency fund (Full emergency fund, Cushion, Emergency fund) and two for step 4 (Heavy debt, high-interest debt).

Minor
12. "small surprise" still under the starter emergency fund step.
13. "2 using it", "2 paying it" on the count chips.
14. "Interest against take-home 2%, 1 of 1 in range" with two debts blank.
15. Skipped spending groups read "$0" on Statements.
16. One-page plan uses the phone shell at 1280 and 1440.
17. "Any job will do" alone on the road strip can be misread.
18. "We could not read this picture" when the reader did not load.
19. The reveal replays on a window resize; "They" for one line; two chips both named "Credit card"; the age box out of line; "About $850 left a month" before any number; a monthly check-in on a new plan; the Undo strip showing before any change.
20. "That added N questions" missing once in three runs at 1280 (not reproduced).

Question for the builder: Social Security and Medicare for a two-earner couple, 2026 against 2027 (check 6).

## QA.md scores

| Screen | Works | Right | One answer | Looks | Obvious | Findable | Easy | Words | Tells | Fits | Fast | Coachable |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Reveal | pass | blocker: "Net worth ?" after all amounts are in; major: left over counts blank debts as $0 | blocker: needs 5 amounts here, -$5,000 on What you have | pass | pass | pass | pass | minor: "They" for one line | pass | pass | minor: replays on resize | major: a client cannot believe "?" |
| Today | pass | major: "$1,000 more" with savings blank | blocker: tile says needs 5 amounts, the math line under it says -$5,000 | pass | pass | pass | pass | minor: "small surprise"; Heavy debt and high-interest debt | pass | pass | pass | major: the same |
| One-page plan | pass | blocker: "?" for net worth and emergency fund with every amount in; major: debt payments not "at least" | major: Sep 2027 against Jul 2027 on the graph | minor: phone shell at 1280 and 1440 | pass | pass | pass | major: "73% ✓ on target" | major: "?" does not say what to do | pass | pass | major: not fit to print in that state |
| Ratios | pass | minor: interest 2% in range with debts blank; blocker: "100% = ? invested" | major: Cushion and Emergency fund as two rows | pass | pass | pass | pass | major: Cushion | pass | pass | pass | pass |
| Debt amounts | pass | pass | pass | major: Undo strip over a line head at the top | minor: "2 using it", "2 paying it" | pass | pass | minor: reorder hint | minor: Undo shows before a change | pass | pass | pass |
| Account amounts | pass | pass (a typed 0 is an answer) | pass | major: Undo strip over a line head, and over the main button at 1280 | major: "Back to my plan" leaves the question open, "Done, next" is the one that counts | pass | pass | pass | major: nothing says the question is still open | pass | pass | pass |
| Question flow | pass | pass | pass | minor: age box out of line | pass | pass | major: no skip on four questions | minor: three wordings for skip | major: count goes up on reload | pass | pass | pass |
| Tax view | pass | pass (three filers checked by hand); question on Social Security for two earners | pass | pass | pass | pass | major: kids under 17 is asked elsewhere | pass | major: does not say the child credit is missing | pass | pass | pass |

Other screens the batch claimed to cover and did not: What you have, Show the math, Statements, Change one thing, After work stops, Random markets, Charts, the road, What you owe, Goals and life, Tasks: each fails Right and One answer at blocker level for a plan with blank lines (check 1).

## What could not be tested

- Coach view (the old step names beside the plain ones): no way to it without an account, and supabase was blocked.
- The exported spreadsheet and CSV, and the print output of the one-page plan (the screen only).
- Light theme, keyboard order, a real phone, a real camera.
- The uncommitted edits in the working tree (tax files) at the time of the test: the test is of commit b8806a9f.
- Pictures other than: stubA clean, bank crumpled, card clean, crumpled, screenshot, tilted and glare.
