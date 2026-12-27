# SLAM-NIGHT-1 re-test

Tested: branch beta at commit 1a303c94, exported to a scratch folder and served on port 8755. Chromium through Playwright, widths 390, 1280 and 1440, every call to the database blocked. Tester did not build the fixes and did not read the app code. Date on the machine: December 26, 2026.

Households used (all made up):

- A, the blocker client: 28, paid $2,900 every two weeks, 2 credit cards, 1 student loan, checking, savings, 401(k). Only card 1 has an amount ($5,000 at 25%).
- A filled: the same, filled through the chips (card 2 $2,000 at 22%, loan $10,000 at 6%, checking 0, savings $500, 401(k) $10,000). Then savings raised to $1,500.
- B: couple, 35, kids, $13,000 a month take-home, $1,500 a month to retirement with a match, $62,000 cash, $100,000 retirement, one card $10,000 at 22%.
- C: single parent, 35, $1,300 every two weeks, no debt, $2,500 cash, nothing to retirement.

## Counts

21 earlier findings: 17 fixed, 2 partly, 1 not fixed, 1 changed on purpose by the owner. No fail on check 1. 2 new major findings, 9 new minor ones, 2 questions.

## 1. Every earlier finding

| # | Earlier finding | Now | What I saw |
|---|---|---|---|
| B1 | A blank read as zero, a date or an age (15 places plus 5 smaller ones) | Fixed | See the table below. 120 screens swept at the three widths with household A, every "Show the math" opened: no "$0", "0 months", date or age that comes from a blank line. |
| B2 | After filling every blank through the chips, "?" stayed until "Done, next" | Fixed | Filled one by one at 390 with "Back to my plan" or "Back" only. Counts went 2 debts and 3 accounts, 1 and 3, 3 accounts, 2 accounts, 1 account, then no bar. Every number came back: "Net worth -$6,500", "Emergency fund 0.1 months", "Age 62", "Debt free... Feb 2037". No "?" as a number anywhere. (The one-page plan still shows "Beneficiaries named ? to find out": that is a status for a skipped question, not a number.) But see new finding N1 for the way back. |
| M3 | Left over, debt payments and savings rate counted blank debts as $0 | Fixed | "LEFT OVER EACH MONTH needs 2 amounts", "Debt payments needs 2 amounts", "Savings rate needs 2 amounts, waits for what is left each month". After card 2 was filled: "needs 1 amount". After the loan: "$958". |
| M4 | "Save $1,000 more" and "Starter emergency fund: to do" with savings blank | Fixed | Task reads "Add what you have in cash, to see your starter emergency fund, needs 2 amounts". Protection rows read "needs 2 amounts". |
| M5 | Two debt dates (graph Jul 2027, one-page plan Sep 2027) | Fixed | Graph: "The high-interest part is gone around Aug 2027, and all of it around Feb 2037." One-page plan: "Credit card paid off Jun 2027, High-interest debt gone Aug 2027, All debt gone Feb 2037". Today and reveal say the same. |
| M6 | No skip link on four questions, three other wordings | Fixed | 38 question screens checked: each has exactly one "Skip for now", an underlined link under the answers. "No match, or not sure" is now "No match". Five questions still offer "Not sure" or "I don't know" as an answer of their own (job match, past due, health insurance, months of cover, "No, or not sure" on who gets your accounts). They lead to a "find out" task, so I count them as answers, not skips. |
| M7 | "About N left" rose 21 to 22 after a reload | Fixed | Three full runs (390, 1280, 1440): 23 down to 2, never up. Reload, resize to 390 and 1440 and back, Back then reload: "ABOUT 8 LEFT" each time. |
| M8 | Undo strip covered a line head and the main button | Fixed | Undo is a row of the top bar ("↶ Undo: edit to Credit card"). At the top of both amount screens and Today, at the three widths, the page starts below it and nothing is covered. It is not shown before a change. |
| M9 | "73% ✓ on target" for a rate that was only possible | Fixed | Household B: "13% going in, 71% is possible" with no mark. Household C: "11% is possible". |
| M10 | No Child Tax Credit until Profile was answered, and no hint | Fixed | Household B: row 19 "Child Tax Credit needs the number of kids under 17" with an "Answer" button, row 20 "Child and dependent care credit needs what child care costs a year" with "Answer". Household C as head of household also: "Earned income credit needs the number of kids under 17" with "Answer". After answering 2 kids: "-$4,400" this year, "-$4,600" next year. |
| M11 | Three names for the full emergency fund, two for step 4 | Fixed | No "Cushion", "heavy debt", "small surprise", "$1,000 buffer", "Little e" or "Big e" on any screen, in the glossary, in all 625 Learn skills, or in the 14 quizzes walked to their result card. Step 4 is "High-interest debt (8% and up)" everywhere. One left-over word: see N4. |
| m12 | "small surprise" | Fixed | Not found. |
| m13 | Count chips "2 using it", "2 paying it" | Partly | Chips still show only at 4 lines or more. They now read "2 of 4 ready, 0 fully complete, 4 with details left, 2 debts: using it, 2 debts: paying it" with the line "Tap a count to see only those." A first-time user still cannot tell what "using it" and "paying it" mean. |
| m14 | Interest ratio "in range" with blank debts | Fixed | "Needs each debt balance. Needs numbers." Group heads read "0 of 2 in range", "0 of 0 in range". |
| m15 | Statements: skipped spending groups as "$0" | Fixed | "Food not known yet" and so on. |
| m16 | One-page plan in the phone shell at 1280 and 1440 | Fixed | Full sheet with three columns at 1280 and 1440. |
| m17 | "Any job will do" easy to misread | Owner's call | Steps 7 and 8 are labelled "Quiet Quitting FI" and "Coast FI" with "Any job will do" and "Saving can stop" under them, on Today, the road and the ratios. The glossary explains all four. |
| m18 | "We could not read this picture" when the reader itself did not load | Not fixed | Held the worker file: after 30 seconds the taps open (good), and the text is still "We could not read this picture. Try once more, or use the taps." The plan was not changed. |
| m19 | Small things on first screens | Partly | Fixed: "It is not counted as zero. Tap it to add it." for one line; the bar chips say "Credit card #2"; no "About $850 left a month" before a number (the side panel says "After pay and spending"); no Undo before a change. Not fixed: the age type box still sits 8px to the right of the buttons and has no label; a brand-new plan still shows "Time for your monthly check-in"; What you owe, Statements and the Undo row still list both cards as "Credit card". Not re-tested: the reveal playing again on a resize. |
| m20 | "That added N questions" missing once at 1280 | Fixed | Shown once after each answer that adds questions in all three runs (390, 1280, 1440). |
| Q | Social Security and Medicare $484 apart between the years for a couple | Fixed | Household B: "$16,570" this year and "$16,570" next year on the same wages. |

### The 15 places of check 1, with household A

| Place | Before | Now (same at 390, 1280, 1440) |
|---|---|---|
| What you have | "-$5,000", "$0" | "NET WORTH Not yet. What you have (needs 3 amounts) minus what you owe", "CASH · NEEDS 2 AMOUNTS" |
| Show the math | "-$5,000", "0 months" | "Not yet. Needs 5 amounts. A line with no amount is not counted as zero." |
| Statements | "Owed $5,000, Net worth -$5,000" | "Owed at least $5,000", "Net worth not known yet", each blank line "not known yet", key dates "needs 4 amounts" |
| Today, big numbers | "$0 cash + ... = -$5,000" | "NET WORTH needs 5 amounts", "DEBT-FREE DATE needs 4 amounts", "TIME TO YOUR NEXT GOAL Not yet. The dates need 5 amounts first" |
| Change one thing | "Oct 2060 (age 62)", "-$5,000" | "Not in view yet", "Left each month: not set" |
| After work stops | "gets there at 62" | "This needs your age, spending and what you have invested." |
| Random markets | "Start today with $0 ... 62" | Same sentence, no run |
| Road chart and Charts | "around age 62", "Starts with $0 invested" | Road: every step "Needs a number", step 4 "needs 4 amounts". Charts: no chart drawn. |
| Road step 4 and What you owe | "gone Jun 2027", "Total interest: $370" | "$5,000, its date needs 4 amounts"; the blank debts are listed: "No amount yet, not counted" |
| Goals and life | "around mid 2027" | "Your milestones show here once your numbers are in." |
| Tasks calendar | "It has $0 today", "dips under $0" | No calendar while checking is blank. (With checking typed as 0 it says "It has $0 today", which is right.) |
| My money, Profile | "What you owe $5,000", "3 accounts, $0" | "at least $5,000", "needs 3 amounts", "3 debts, at least $5,000 · 2 not answered yet" |
| Left over, debt payments, savings rate | $1,125, -$154, 18% | "needs 2 amounts" on reveal, Today, one-page plan, Money out |
| Starter fund task and row | "Save $1,000 more", "to do" | "Add what you have in cash...", "needs 2 amounts" |
| Ratios | "2% · 1 of 1 in range" | "Waits for what you owe. 2 debts and 3 accounts have no amount yet." on each ratio that depends on a blank |

The bar "2 debts and 3 accounts have no amount yet. They are not counted as zero. Tap one to add it." with one chip per blank line is on every plan page I opened (40 addresses), including the tax view, My paycheck, Learn and Quizzes. The debt-free date waits for cash too ("needs 4 amounts": 2 debts and 2 cash accounts), as designed.

## 2. Other checks of this round

- Savings rate, one wording. Nothing going in, no high-interest debt (C): "11% is possible" with "if what is left over is saved" on reveal, ratios, one-page plan, Show the math. Part going in (B): "13% going in, 71% is possible". With high-interest debt (A filled, B): "if what is left over goes to your high-interest debt". Debt task button: "I am paying extra". Tapping it opens the debt list with "Nice. You paid down debt. Update what is left so the dates move."; after that the rate is a plain "15%" on reveal, one-page plan and Show the math, and Tasks lists "Every spare dollar goes to your high-interest debt" under "Keep doing this". Pass, with N5.
- One-page plan. B: "You asked for 67. This plan gets there about 24 years sooner." and no "To stop at" row. A filled and C: "To stop at 60: $1,178 a month" and "$1,205 a month". Pass.
- High-interest debt default. A filled: "Pay off the credit card ($5,000, 25%) first. Highest rate first. Put every spare dollar ($958 a month) on it, minimums on the rest." Dates fit the full left-over (starter fund Jan 2027, card 1 Jun 2027, card 2 Aug 2027); the 6% loan stays on minimums to Feb 2037 and the screen says so. B: "$13,000 a month comes in and $8,717 of it is left over. It goes to your high-interest debt first, which is gone by Feb 2027." Today, Tasks, one-page plan and road agree. No date looks like minimums only. Two things do point at saving first: see N3.
- Tax view. Single: next year "Standard deduction -$16,600", tax $11,601 on $77,541 (checked by hand). Joint: "-$33,200", tax $25,472 on $165,403 (checked). Head of household: "-$24,925", brackets "12% from $18,250, 22% from $69,650, 24% from $109,100..." marked 2027, tax $7,340 on $64,206 (checked). "Extra deduction at 65 $2,100" (single, head) and "$1,700" (joint) marked 2027. "Child Tax Credit $2,300 a child, up to $1,800 paid back". Next year has the row "Saver's Match... The plan does not work the amount out yet." and "Saver's credit... none: the Saver's Match takes its place". Rows marked "2026 rule": limit on state and local tax $40,400, care and education credits, state and city income tax, premium credit poverty lines. Pass, with questions Q2.
- General. 255 screens opened in sweeps (A at 40 addresses and B at 45, each at three widths) plus the flows: no sideways scroll, no "Something broke", no page error, no red, no em dash, no "NaN" or "undefined".

## 3. New findings

Major

- N1. From some pages a chip takes you to the blank line but there is no way back to where you were. Coming from Today, reveal, one-page plan, ratios, Tasks, What you have and What you owe the list has "Back to my plan" or "Back". Coming from the road, Statements, Goals and life, After work stops and Show the math (address ends "from=path", "from=statements", "from=life", "from=later", "from=math") the list has only "Done, next", "Skip for now" and "Stop here, I'll come back", and the top bar "Back" lands on a question ("#/q/accounts_amt" or "#/q/spend_home"), not on the page left. Seen at 1280 and 1440. The amount is saved.
- N2. Show the math gives a different "Work optional" from every other screen. A filled: reveal "Age 62", one-page plan "About age 62", but Show the math "WORK OPTIONAL Not yet ... adding $0 a month ... it does not get there within 70 years". B: reveal and one-page plan "age 43", Show the math "Age 57". C: "age 81" against "Not yet". The card shows today's pace under the name the other screens use for the plan.

Minor

- N3. Household B has $62,000 in cash, a full emergency fund goal of $29,983 and a $10,000 card at 22%. The plan pays the card from two months of left-over and never says the cash above the fund could clear it today. The same list has "Move $57,700 into a high-yield savings account, this month", and the road's money picture says "Left to save $8,717 via Savings" while the plan sends that money to the card.
- N4. Today, Show the math under the debt date: "what is left over each month ($958) on the heaviest one first". Elsewhere it is "highest rate first".
- N5. "I am paying extra" answers with "Nice. You paid down debt." before anything is paid. After it, reveal still heads the plain rate "SAVINGS RATE, IF WHAT IS LEFT OVER GOES TO YOUR HIGH-INTEREST DEBT".
- N6. "Answer" on the tax view: after the answer the next question opens (child care cost), not the tax view.
- N7. One-page plan: "Emergency fund 1 months".
- N8. Wide road at 1440 and 1280: labels break inside words ("Starter emer-gency fund", "Financial indepen-dence") while there is free room on both sides.
- N9. One-page plan top line leads with "71%" and puts "13% is going in now" in small print; the other screens lead with "13% going in".
- N10. Tax view: the row numbered 27 (earned income credit) is listed before row 24.
- N11. The balance box on the amount screens has a grey "0" as its hint (the rate box is empty, as asked).

Questions

- Q1. Road ages. A filled: step 7 "about age 62", step 8 "about age 49", step 9 "about age 62". C: steps 7, 8 and 9 all "about age 81". B: step 7 done, step 8 "about age 36". The later step still has the earlier age (the owner's Task 6 question).
- Q2. Tax view rows marked 2027 that were not in the brief's list, so I could not check them: earned income credit up to $8,496, long-term gains 0% up to $102,100, HSA limit $4,500 and $9,000, traditional IRA deduction fade $133,000 to $153,000, student loan interest fade $180,000 to $210,000, business income deduction $416,600, standard deduction for a dependent $1,400. And "Earnings limit before full Social Security age $25,560, not confirmed yet", though the brief gives that figure with a source.

## 4. QA.md scores

Order: Works, Right, One answer, Looks right, Obvious, Findable, Easy, Plain words, Tells you, Fits everywhere, Fast, Coachable. "pass" unless a finding is named.

| Screen | Works | Right | One answer | Looks right | Obvious | Findable | Easy | Plain words | Tells you | Fits everywhere | Fast | Coachable |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Reveal | pass | pass | pass | pass | pass | pass | pass | pass | minor: N5 heading | pass | pass | pass |
| Today | pass | pass | pass | pass | pass | pass | pass | minor: N4 | minor: check-in on a new plan | pass | pass | pass |
| One-page plan | pass | pass | minor: N9 | pass | pass | pass | pass | minor: N7 | pass | pass | pass | pass |
| Ratios | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass |
| Debt amounts | pass | pass | pass | minor: N11 | minor: m13 chips | major: N1 | pass | minor: "using it" | pass | pass | pass | pass |
| Account amounts | pass | pass | pass | minor: N11 | pass | major: N1 | pass | pass | pass | pass | pass | pass |
| Question flow | pass | pass | pass | minor: age box | pass | pass | pass | pass | pass | pass | pass | pass |
| Road | pass | pass | minor: N3 "via Savings" | minor: N8 | minor: Q1 ages | major: N1 | pass | pass | pass | minor: N8 | pass | pass |
| Tax view | pass | pass (three filers checked by hand) | pass | minor: N10 | pass | minor: N6 | pass | pass | pass | pass | pass | pass |
| Show the math (not asked, touched by N2) | pass | major: N2 | major: N2 | pass | pass | major: N1 | pass | pass | pass | pass | pass | pass |

## 5. Not tested

- The reveal playing again on a resize.
- A household aged 65 or more (the extra deduction is shown as a row, not worked through).
- One earner alone over the Social Security pay limit.
- The picture flow beyond one held file: crops and number masking were not looked at again.
- The fill through the chips was done step by step at 390; at 1280 and 1440 five chips each, from other pages.
- Print output of the one-page plan, and anything that needs an account or the database.
