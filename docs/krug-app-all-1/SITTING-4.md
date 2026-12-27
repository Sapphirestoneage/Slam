# SLAM-APP-ALL-1, usability sitting 4

A think-aloud run by a tester who did not build it. Look and report only: no code was changed.

- Tested: the clean export in the scratch folder `clean6`, the SLAM app (`app/`) and the web app (pages at the root), served on port 8815.
- Browser: Chromium through `tools/e2e/local.cjs`. Every request to a host that is not this machine was stopped, so nothing reached the live database. Scale 1.
- Widths: 390, 1280 and 1440. The parts were not all walked at all three. Each row says where I looked.
- People, SLAM app: made-up clients from `app/test/clients.js`: a couple with children, a retired person (78), a retired couple, one with cards at high interest, one with blanks, one whose month is short, and others where named.
- People, web app: the Demo client and people I made up: a single person of 35, a couple of 42 and 39, a retired person of 69, and people with one or more blanks. No real person's numbers.
- Screenshots: `/tmp/claude-0/s/858274643774/scratchpad/apptest4/` (a name ends in the width).
- Date in the browser: December 27, 2026, moved by hand where a test needed another day.

## Counts

| | Count |
|---|---|
| Part A rows opened | 15 of 15 |
| Part A rows with no blocker or major | 5 (1, 8, 12, 13, 15) |
| Part C items re-tested | 5 |
| Part C items fixed | 5 of 5, with one new problem met beside them (major 18) |
| Blockers | 3 |
| Majors | 18 |
| Minors | 35 |

In the checks I ran: no console error from the pages, no sideways scroll, no red, no em dash, no "undefined", "NaN", "null" or "$?".

Nothing was added to Today's first view. I compared the words on Today with the copy from before these rows (commit `f13c917f`), for five clients at 390 and 1440. All ten are the same, word for word.

## Part A. The 15 new rows

### 1. Need or Want (My money, Money out, "Ways to budget", then "Needs, wants, saved")

I expected to tap a line and see the shares move. That is what happens, and the page does not jump. Looked at 390 and 1280.

By hand, the couple: needs 3,400 + 1,700 + 700 + 700 + 290 = $6,790. Money in 11,917 + 600 + 250 = $12,767. 6,790 / 12,767 = 53%. The page says 53%, wants 7%, saved 40%. I tapped Food to Want: 40% and 20%. Both right. The person whose month is short sees 122% and 27%, which is honest. `nws1-couple-kids-390.png`, `nws1-negative-390.png`

With blanks it says "This needs your pay and your spending", but both are there. Two debts are what is missing (minor 1).

### 2. Several costs, one event (Money out, "Log a spend")

The fold shows only after something is logged. By hand, the couple: 60 + 45 + 120 out, 40 back in = $185. The page says $185, and it holds after a reload. Balances are right too: 9,500 - 60 - 45 + 40 = $9,435. `ev2-couple-kids-390.png`

With blanks it goes wrong. I logged spends from accounts that have no amount. "What you have" then says Checking -$65, Savings -$120, Cash -$185. The plan now says "Save $1,185 more for a starter emergency fund" and drops from step 4 to step 2. "I never said I had nothing." Blocker 1. `blank-have-true-390.png`, `blank-plan-true-390.png`; before: `blank-plan-false-390.png`

### 3. Four questions a month (My money, Monthly check-in)

The couple: $11,917 in, $7,690 out. The chips and next month's reminder are right. `four1-couple-kids-390.png`

The retired person ($400 more out than in) and the person who is $1,518 short are told "Next month you want to keep $200" and where that money goes. For the 78-year-old it "goes to investing". The gap is not mentioned after answering. Major 1. `four1-retired-390.png`, `four1-negative-390.png`

### 4. A careful month (What if, Calculators, Paycheck)

Start, tick, take back and stop all work. Day 3 of 30 is right at 11:50pm in New York. The most it could free is $900 for the couple, equal to their wants. On day 31 it asks which habits to hold on to, but lists none and has nothing to tap (minor 6). The same short-month trouble as row 3 is here. `careful-*`

### 5. The days your money moves (linked from Money out)

By hand, the couple: 11,917 - 7,690 = 4,227 left a month. Paid every two weeks: 4,227 / (26 / 12) = $1,951. It says $1,950. Cards client: 574 / 2.1667 = $265. Right.

- The map sends both halves of what is left ($1,950 twice) to the emergency fund. Today, Tasks and Goals tell the same couple to put $2,000 a month toward tuition from the same $4,227. "Which one do I follow?" Major 2. `days1-couple-kids-390.png`
- The partner's paycheck and the partner's retirement money are not on the map. Major 3.
- For the retired person, the freelancer and the person with changing pay, the card says to set a payday on the calendar. "Open the calendar" goes to Tasks, where there is no payday to set. Major 4. `tasks-retired-390.png`, `tasks-freelancer-390.png`

### 6. Your goals, month by month (My money, Goals and life)

By hand: the couple's tuition 12 x 2,000 = $24,000. The home buyer 100,000 + 30,260 + 11 x 1,650 + 1,590 = $150,000. The cards client's trip 11 x 550 less the last smaller month = $6,000. All right.

- Cards client: the line at the top says "Money for the trip: Can Nov 2027". Month by month on the same page has $0 until January 2028, when the high-interest debt is gone. Major 5. `goals-cards-390.png`
- With blanks and a card at 25%, the calendar starts $500 a month for a car now, while the page says high-interest debt goes first. Major 6. `goals-blanks-390.png`

### 7. The HSA move (Tasks)

It waits for high-interest debt and the full emergency fund, as asked. It is not shown to people 65 or over, or to people who have not answered the HSA question. The amounts are right: $4,400 for one, $8,750 for a family, $1,000 more from 55 (the 61-year-old sees $5,400).

Against the IRS:

| Rule | IRS says | The app |
|---|---|---|
| Medicare | From the first month you are on Medicare, your limit is zero (Publication 969) | Not shown from 65, but the move never says this |
| Taking money out for something else | Taxed, plus 20% extra. No extra after 65, disability or death (Publication 969) | Agrees |
| Costs from before the HSA was opened | Do not count (Publication 969) | Agrees |
| Bronze and catastrophic plans from the Exchange | Count from January 1, 2026, even when not high-deductible. This is on the IRS news page. The edition of Publication 969 I read is for 2025 returns and does not have it | Not said anywhere. The question's help says "Only high-deductible plans do" |

- The help is out of date. A person with a bronze plan would answer No and lose the move. Major 7.
- When the move is under "For later" it is one line with nothing to tap, so what it means and its limits cannot be read. Major 8. `hsa2-high-income-390.png`

### 8. The best card for each kind of spending (What if, Card vault)

Held back for the cards client ("High-interest debt first") and with blanks. It shows for the couple, the retired person and two others, with no price lookup. By hand: a $95 yearly fee, 6% against 3%: 95 / 0.03 / 12 = $264 a month. It says $264. Only small things (minors 11 to 13). `best-*`

### 9. What one choice costs elsewhere (Calculators, Big purchases)

- Cards client, $20,000 once, with $2,700 in cash. It says "Pay off high-interest debt 2 months later" and "Work optional 4 months later". The next row says $17,300 is missing, which is 2 years 7 months of what is left over. The missing money is in none of the dates. Blocker 2. `choice-cards-390.png`
- Cards client, $200 a month: "any job will do" moves 25 years 6 months, but work optional moves 4 years. The couple at $5,000 a month: 38 and 34 years against 22. "These cannot all be true." Major 9.
- People who cannot pay are told it "does not move a date on your plan": the person who is short, and the retired person at $20,000 once and at $200 a month. Major 10. `choice-negative-390.png`, `choice-retired-390.png`

### 10. Time off on the timeline (Goals and life)

By hand, the couple: 6 months x 7,690 = $46,140. Right. The line shows "Dec 2026: Take a break" and "Jun 2027: Back at work". Undo and Remove are there.

It says "Your dates now count it". Not all of them do. The couple still "Can" pay tuition in June 2027 with no pay from December to June. For the cards client the simulator says the high-interest debt moves from January to March 2028, while the line still says January. The $21,804 "still to find" is not counted. Blocker 3. `off1-couple-kids-390.png`, `off1-cards-1280.png`

### 11. Move to another city (Calculators, Home)

By hand, a single person on $95,000 leaving New York City for a state with no income tax: state 4,281.55 + city 2,817.19 = 7,098.74 a year, $592 a month. It says $592. Right. `city1-ts-390.png`

When the state or how you file is not known, it says "Income tax change: Needs how you file and your state". Under that, "With this" still says left over goes from $4,227 to $4,627 and the age from 56 to 55. The unknown tax was counted as zero, and there is no button to answer it. Major 11. `city1-ck-390.png`

### 12. You now and you later (Calculators, FI)

By hand, the couple at half: 2,113 x 12 x 24.83 = about $629,600. It says $629,674. A younger person at all of it: 3,630 x 12 x 26.92 = about $1,172,600. It says $1,172,490. The gaps are from rounding my factor. The slider works at 390 and 1280. Held back with high-interest debt, with nothing left over and with blanks. At the far end it says "-$0 for you later" (minor 21). `selves-couple-kids-390.png`

### 13. A short timed session (Today, "Today's two")

10 minutes gives 5 things and "Ends at 3:10 PM". It counts what I did, keeps running while I answer a question, and says "Time is up. Stop here, or start another." A reload ends it. No major. `ses2-*`

### 14. The milestone picture (Me, Share)

I saved and opened the pictures. Each is `slam-milestone.png`, 1080 by 1080. There is no amount, name or date in the picture, in the file name, in its hidden parts or in its label. Privacy passes.

But the retired person is offered "Reached: My money in covers my money out", while the plan says $400 more goes out than comes in. Major 12. `card-retired-390.png`

### 15. Google Sheets buttons

The switch is off. No new button is drawn on Export in the SLAM app or on the web app's Export panel. The SLAM app's page rules name no Google address, and the three Google addresses I tried by hand were refused. Passes. The web app keeps its older button "Start from a blank FIRE sheet (opens Google Sheets in a new tab)". That is a plain link, not the new row. `exp1-1280.png`

## Part B. The web app: Plan, Goals

### Social Security

Found under "More: inflation, life expectancy, ...", in a long fold.

| Person | As scheduled | Reduced | Left out | Amount needed at one age |
|---|---|---|---|---|
| Single, 35 | stop at 49 | 49 | 50 | $483,000, $501,000, $587,000 |
| Couple, 42 and 39 | 53 | 53 | 55 | $767,000, $819,000, $1,080,000 |
| Retired, 69 | lasts to 90 | lasts to 90 | short at 77 | $123,000, $148,000, $479,000 |
| Demo client, 29 | 46 | 47 | 47 | $547,000, $560,000, $621,000 |
| No balance, no spending or no birth year | asks for what is missing | | | |

The order is right for everyone, in years and in dollars. `ss1-single-390.png`, `ss0-retired-390.png`, `ss0-couple-1440.png`

### Pension

I tried $100 to $9,000 a month, from 55, 65 and 70, rising and not, for eight people with full numbers. A bigger pension never makes it later. With an amount and no age it says it used 65. With blanks it asks for the balance. `pen-single-390.png`, `pen-retired-390.png`

### Life simulator

The event lines add up. Single: 1 + 5 + 2 - 3 = 5 years later. Couple: -2 + 3 + 3 = 4 years later. I also ran 20,047 made-up sets of events through the same math. Every set that had a total added up to it (365 had none, because no age works), and no cost ever helped. An event with no year says "Needs when, an amount". `ls1-single-390.png`, `ls1-couple-1440.png`

### Is it clear why the date at the top differs?

No. The single person sees "FI date Feb 2048, at 56" at the top, and 49 inside the fold. The note says: "This counts income tax, your Social Security answer and any pension. The date at the top counts none of them, so the two can differ."

That is not the reason. With Social Security left out and no pension it still says 50, and counting tax can only make it later. The real reason: the top wants 25 times spending, so the money need never run down. This one may spend the money down by age 90, and it lets spending ease from 75. The note says neither. The bold line also never gives the age, so "5 years later" sounds like 61 when it means 54. Major 13. `ss0-single-390.png`

### The same person on three screens: do they agree?

| Person | Top of Goals | Goals, inside | Lifetime plan (start.html) | FIRE sheet |
|---|---|---|---|---|
| Single, 35 | 56 | 49 | big number 53; "on a perfectly smooth market it would be age 49" | stop at 65 |
| Couple | 60 | 53 | big number 56; smooth 53 | stop at 65 |
| Retired, 69 | locked | today | 69; smooth 69 | 69 |

The smooth-market age is the same on Goals and on the Lifetime plan, so the engine agrees with itself. The person still meets four ages. Goals never says that history gives 53, the safer one. The FIRE sheet puts 65 in a blue box and does not say it is only a starting guess. Major 14. `st1-single-390.png`

Three more things from this check:

- The Lifetime plan tells the retired person "You would need about $300,000 by then". That is what they have, not what they need. Goals says about $123,000 for the same person on the same day. Major 15. `st1-retired-390.png`
- The couple's FIRE sheet counts one benefit, $37,751 a year. Goals counts both, $4,680 a month, about $56,000 a year. Major 16. `fire-couple.xlsx`
- With no investment balance, the Lifetime plan says age 55. With no spending it says age 60, using $50,731 a year. This screen does not say the numbers are guesses. Goals asks for them. Major 17. `st1-blankInv-390.png`, `st1-blankSpend-390.png`

### By hand

The retired person: $42,000 a year of spending, $27,456 from Social Security, 7% growth, spending 85% from 75 and 75% from 85. What must come from savings each year, 69 to 90, brought back to today: $122,447 before tax. The page says about $123,000. Right.

With Social Security left out, year by year from $300,000: my money runs short at 78, the page says 77. The page's tax is $3,250 a year, which is the plain standard deduction. I also took the extra deductions a person over 65 gets. The page's way is careful, but it does not say so (minor 23).

The FIRE sheet's first year: 75,000 x 1.07 + 15,600 x 1.0317 = $96,344. Right.

## Part C. Re-test

| Item | Now | What I saw |
|---|---|---|
| Chips on calculator pages | Fixed | wage, commute and car at 390 and 1440. Typed 5: the box says "5". Tapped "$300", then typed 75: "$300" goes out. Emptied: nothing lit for that box. `c-wage-75-390.png` |
| Life Pyramid equals Budget | Fixed | Demo client with 600, 300, 150, 120 and 200 typed in. Placed 2,670 + 150, not placed 320: $3,140. Add $780 of debt payments (320 + 210 + 250) and it is Budget's $3,920. Bills and Other wait for a tap and say so. `c-pyr-390.png`, `c-pyr-1280.png` |
| pocket.html owed box | Fixed | "What is still owed on it": 240,000 less 150,000 = $90,000 you own. Left blank with a loan payment, it asks for it and makes no claim. `c-pocket1-390.png` |
| ?think=1 bar at 390 | Fixed | 58 high, above the menu. Undo in the message can be tapped, and Export, Parking lot, Report, What's new and Rough numbers can all be reached. `c-think1-390.png`, `c-think3-390.png` |
| Retired person's number, $120,000 | Fixed | By hand (2,500 - 2,100) x 12 x 25 = $120,000. Kinds of FI, on the After work stops page, says $120,000, and so does the road. The one-page plan shows the $400 a month behind it, not the number. Health is said to be "in your spending", once. |

Met while testing the bar: on What you have I typed 6,500 over 6,000 and pressed Enter. Enter also adds an empty account row. The message says "That moved the plan: FI 1 month sooner. Undo". Undo took away the empty row and left 6,500, also after a reload. When I left the box with Tab, no empty row was added, and Ctrl+Z put 6,000 back. Major 18. `c-undo-390.png`

## Findings

### Blockers (a wrong number, lost data, or a task that cannot be finished)

1. **Several costs, one event: a blank balance is counted as zero.** A spend from an account with no amount makes it -$65, asks for $1,185 more for the starter fund, and drops the plan from step 4 to step 2. 390. `blank-plan-true-390.png`, `blank-have-true-390.png`
2. **What one choice costs elsewhere: the money that is missing is left out of the dates.** $20,000 with $2,700 in cash "moves" work optional 4 months. 390. `choice-cards-390.png`
3. **Time off: "Your dates now count it", but debt and goal dates do not.** Tuition stays June 2027 with six months of no pay; the debt date stays January 2028 when the simulator says March. 390 and 1280. `off1-couple-kids-390.png`, `off1-cards-1280.png`

### Majors (works, but would confuse or slow a real session)

1. **Four questions and A careful month: people whose month is short are told to keep money and invest it.** 390. `four1-retired-390.png`, `four1-negative-390.png`
2. **The days your money moves: goes against the plan's own top task.** All of what is left goes to the emergency fund, while Tasks wants $2,000 of it for tuition. 390. `days1-couple-kids-390.png`
3. **The days your money moves: a partner's paycheck is not on the map.** 390. `days1-couple-kids-390.png`
4. **The days your money moves: a dead end for retired people and people with changing pay.** The calendar has no payday to set. 390. `tasks-retired-390.png`, `tasks-freelancer-390.png`
5. **Your goals: the line says the trip can be paid in November 2027, the calendar below has $0 until January 2028.** 390. `goals-cards-390.png`
6. **Your goals with blanks: saving for a car starts before a card at 25% is paid.** 390. `goals-blanks-390.png`
7. **HSA question: "Only high-deductible plans do" is out of date.** Bronze and catastrophic Exchange plans count from 2026. It also never says that putting money in stops with Medicare. Read in the app's text.
8. **HSA move under "For later": one line, nothing to tap.** 390. `hsa2-high-income-390.png`
9. **What one choice costs elsewhere: dates that cannot all be true.** $200 a month moves one date 25 years and another 4. 390. `choice-cards-390.png`
10. **What one choice costs elsewhere: people who cannot pay are told it "does not move a date".** 390. `choice-negative-390.png`, `choice-retired-390.png`
11. **Move to another city: an unknown tax is counted as zero in "With this", and there is no button to answer it.** 390. `city1-ck-390.png`
12. **Milestone picture: a retired person is offered "My money in covers my money out" when it does not.** 390 and 1280. `card-retired-390.png`
13. **Plan, Goals: the reason given for the different date is not the real one, and the bold line never says the age.** 390 and 1440. `ss0-single-390.png`, `ls1-single-390.png`
14. **One person, four ages: 56, 49, 53 and 65.** Goals does not name the history age, and the FIRE sheet does not say 65 is a starting guess. `st1-single-390.png`, `fire-single.xlsx`
15. **Lifetime plan, retired: "You would need about $300,000" is what they have; Goals says $123,000.** 390. `st1-retired-390.png`
16. **FIRE sheet, couple: the partner's Social Security is left out.** `fire-couple.xlsx`
17. **Lifetime plan with blanks: an age from guessed numbers, with no word that they are guesses.** 390. `st1-blankInv-390.png`
18. **What you have: after Enter, Undo takes away an empty row and leaves the changed amount.** 390. `c-undo-390.png`

### Minors

SLAM app:

1. Ways to budget with blanks asks for pay and spending, which are there; two debts are missing.
2. Money out's "Show the math" still calls food a need after I tapped it a want.
3. Ways to budget says "Lean FI" with no meaning beside it.
4. Two day trips in one month become one event, because the ready names carry only the month. Dates show as 2026-12-27.
5. "Log it" with no amount or place does nothing and says nothing (seen in the code).
6. Careful month, day 31: asks which habits to keep, lists none, nothing to tap. It also says food out "would come on top" when all food is already counted.
7. Four questions: offers $4,250 when $4,227 is left; "comes in in a usual month"; with blanks it still says "You can answer the last two now" after both are answered.
8. The days your money moves: the math says "$0 is left over" where Money out says -$1,518.
9. Goals: a goal already covered shows 24 rows of "$0 Nothing to set aside". The cards client's first 13 months are all $0, and the header does not say when it starts.
10. Goals: the home buyer's $100,000 gift is counted as in place from the first month.
11. Best card: "No yearly fee" repeats the card already named.
12. Best card: a streaming card "pays for its fee" from $264 a month of streaming.
13. Best card: that one store card needs a paid membership is said only in the math.
14. One choice: the younger person's $1,000 "does not move a date"; saying "less than a month" would be clearer.
15. Time off: the list view does not show it.
16. Time off: the button is missing for the retired person and with blanks, with no word why.
17. Move: "Higher costs count twice: less left over now" while it shows $183 more left over.
18. Move: when nothing changes in housing it does not say "the same".
19. Move: "more than what is left over each month, so something else would have to give" after costs went down.
20. Timed session: a retired person is offered "Put away monthly".
21. You now and you later: "-$0 for you later".
22. Milestone picture: "Quiet Quitting FI" and "Coast FI" are jargon on a public picture. "Working on it: Money in, money out" reads oddly.

Web app:

23. The engine leaves out the extra standard deduction from 65. Careful, but not said.
24. An account with no balance is left out of the ages; it is said only inside the fold. At 35 with one blank account, 51 in place of 49.
25. Retired: the note points to "the date at the top", but the date at the top is locked.
26. Retired: Lifetime plan says "Work can become optional at age 69" and offers 67, two years ago.
27. Life simulator, retired: "17 years shorter" next to "runs short at 74" and "lasts to 90". It counts the year at 90, but reads as a wrong sum.
28. Life simulator offers "Time off work" to a retired person.
29. Money going out that has no effect on whole years says "No change", even for $100,000 up front with $500 a month less. True, but it needs the dollars beside it.
30. The Social Security and pension rows sit in a long "More" fold; I would not have looked there.
31. "Add invested" and "the big e" are not plain words.
32. A new empty balance box shows a faint range ("2.9K to 7.2K") that is cut off at 390. `c-think1-390.png`
33. pocket.html with more owed than it is worth: "it counts as -$60,000 you own".

Older, seen on the way:

34. The retired person's check-in says "What you do: none", and Social Security is called "Paycheck $2,100".
35. Money out says "via from your cash".

## QA scorecard

The 12 categories of QA.md. "pass" means I found nothing where I looked. B = blocker, M = major, m = minor.

| Screen | Works | Right | One answer | Looks right | Obvious | Findable | Easy | Plain words | Tells you | Fits everywhere | Fast | Coachable |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Ways to budget | pass | pass | minor: m2 | pass | pass | pass | pass | minor: m3 | minor: m1 | pass | pass | pass |
| Money log, events | pass | blocker: B1 | blocker: B1 | pass | pass | pass | pass | minor: m4 | minor: m5 | pass | pass | blocker: B1 |
| Four questions | pass | minor: m7 | pass | pass | pass | pass | pass | minor: m7 | major: M1 | pass | pass | major: M1 |
| A careful month | minor: m6 | pass | pass | pass | pass | pass | pass | minor: m6 | major: M1 | pass | pass | major: M1 |
| The days your money moves | major: M4 | major: M3 | major: M2 | pass | pass | pass | major: M4 | pass | minor: m8 | pass | pass | major: M2 |
| Your goals, month by month | pass | major: M6 | major: M5 | pass | pass | pass | pass | pass | minor: m9 | pass | pass | major: M5 |
| HSA move | pass | major: M7 | pass | pass | major: M8 | pass | major: M8 | pass | major: M7 | pass | pass | major: M8 |
| Best card | pass | pass | minor: m11 | pass | pass | pass | pass | pass | minor: m13 | pass | pass | pass |
| What one choice costs | pass | blocker: B2 | major: M9 | pass | pass | pass | pass | pass | major: M10 | pass | pass | blocker: B2 |
| Time off on the timeline | pass | blocker: B3 | blocker: B3 | pass | pass | pass | pass | pass | minor: m16 | pass | pass | blocker: B3 |
| Move to another city | major: M11 | major: M11 | major: M11 | pass | pass | pass | major: M11 | minor: m19 | minor: m17 | pass | pass | pass |
| You now and you later | pass | minor: m21 | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass |
| Timed session | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass | minor: m20 |
| Milestone picture | pass | major: M12 | major: M12 | pass | pass | pass | pass | minor: m22 | pass | pass | pass | major: M12 |
| Export, Google Sheets off | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass |
| Plan, Goals: Social Security, pension | pass | minor: m23 | major: M13 | pass | major: M13 | minor: m30 | pass | minor: m31 | major: M13 | pass | pass | major: M13 |
| Life simulator | pass | pass | major: M13 | pass | minor: m27 | pass | pass | pass | major: M13 | pass | pass | minor: m28 |
| Lifetime plan | pass | major: M15 | major: M14 | pass | pass | pass | pass | pass | major: M17 | pass at 390 | pass | major: M14 |
| FIRE sheet | pass | major: M16 | major: M14 | not looked at | pass | pass | pass | pass | major: M14 | not looked at | pass | pass |
| Calculator pages, pocket | pass | pass | pass | pass | pass | pass | pass | minor: m33 | pass | pass | pass | pass |
| Life Pyramid | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass |
| What you have, Undo, think-aloud bar | major: M18 | pass | pass | minor: m32 | pass | pass | pass | pass | major: M18 | minor: m32 | pass | pass |

"Fast" is by feel on a busy machine. I did not time it.

## What I could not test

- The live database, signing in, and anything saved to an account. All of it was blocked on purpose.
- The Google Sheets buttons with the switch on, and the real Google side.
- A real phone, the phone's own share sheet for the picture, printing, and a screen reader.
- The FIRE sheet in Excel or Google Sheets. I read the saved file's numbers but did not change a blue one and watch the rows follow.
- Lifetime plan (start.html) only at 390, and the think-aloud bar only at 390.
- I opened the made-up people on start.html by placing their file in the browser, not through "Load a backup".

## Fixes (app)

December 27, 2026. Every blocker and major of the SLAM app (B1 to B3, M1 to M12) is fixed. Each has a test in `app/test/sitting4.test.js`. Majors 13 to 18 are the web app's.

| Finding | Before | After | The rule used |
|---|---|---|---|
| B1 A spend from an account with no amount | Checking -$65, "Save $1,185 more", step 4 to step 2 | Checking stays "not known yet", the step does not move, and the log says no balance changed there | A blank is never zero |
| B2 $20,000 with $2,700 in cash | High-interest debt 2 months later, work optional 4 months later; $17,300 in no date | "To borrow or find: $17,300, 2 years 7 months of what is left over". High-interest debt Mar 2030, was Jan 2028; work optional about age 63, was 62 | Money borrowed or found is paid back before anything else. No interest is counted, and the card says so |
| B3 Six months off | Tuition stays 2027, the debt date stays Jan 2028, $21,804 not counted | Tuition Jan 2028 (wanted Dec 2027). Cards client: high-interest debt Jan 2031, was Jan 2028. The line says about $21,800 has to be found | One walk through the months (`walk` in `forecast.js`) gives the debt, goal, fund and work optional dates |
| M1 A short month | "You want to keep $200 ... goes to investing" | The gap first ($1,518). Retired on savings: "Your savings cover $400 a month, as your plan counts on". Nothing to keep is asked | Close the gap before saving |
| M2 Days money moves | All $4,227 to the emergency fund | $2,000 a month to tuition, $2,227 to the fund, read from the plan | One plan decides, every card reads it |
| M3 A partner's paycheck | Not there | Both paychecks and both transfers, by share of pay (60% and 40%). Tasks asks for both paydays | Pay yourself first, from each paycheck |
| M4 No fixed payday | Sent to a calendar with nothing to set | "When an amount lands, move 11% of it", after its tax is set aside. No calendar button | Pay changing income by share |
| M5 Two dates for the trip | Line Nov 2027, calendar $0 until Jan 2028 | One date: starts Jan 2028, in place Dec 2028, in both | Goals wait for the starter fund and high-interest debt |
| M6 Goals with blanks | $500 a month for a car, before a card at 25% | "It needs 4 amounts first, and high-interest debt is paid before it", no months shown | High-interest debt before wants |
| M7 HSA question | "Only high-deductible plans do" | Bronze and catastrophic marketplace plans count from January 1, 2026. The move says putting money in stops with Medicare | IRS, read December 27, 2026: Publication 969 (www.irs.gov/publications/p969) and the newsroom page "Treasury, IRS provide guidance on new tax benefits for health savings account participants under the One, Big, Beautiful Bill" |
| M8 HSA under "For later" | One line | Each line opens with what it means and its limits | |
| M9 $200 a month | One date 25 years 6 months, another 4 years | Both dates in each row. A step that now comes only with work optional says so | |
| M10 Cannot pay | "Does not move a date" | "Cannot be paid for as things are", how much is short, how long cash lasts, no dates. Retired: from savings $600 a month, was $400; 2.8% a year, was 1.8% | The withdrawal rate the plan already uses (4%) |
| M11 Unknown tax | Counted as zero in "With this" | "Not known yet", a button to answer it, no "with this" and no "Use this" until then | A blank is never zero |
| M12 Milestone picture, retired | "My money in covers my money out" | "What I take from my savings is small enough to last" | |

Minors fixed: 1, 2 (the math no longer calls food a need), 4, 6, 7, 8, 9, 14 to 22, 35. In 10, a gift for a goal still counts from the first month.

Minors left: 3 (Lean FI has no meaning beside it), 5 ("Log it" with nothing filled in says nothing), 10, 11, 12, 13, 34. Minors 23 to 33 are the web app's.

| Screen | Works | Right | One answer | Looks right | Obvious | Findable | Easy | Plain words | Tells you | Fits everywhere | Fast | Coachable |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Money log | pass | pass | pass | pass | pass | pass | pass | pass | minor: m5 | pass | not timed | pass |
| Four questions, careful month | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass | not timed | pass |
| The days your money moves | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass | not timed | pass |
| Goals and life, time off | pass | minor: m10 | pass | pass | pass | pass | pass | pass | pass | pass | not timed | pass |
| What one choice costs | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass | not timed | pass |
| Move to another city | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass | not timed | pass |
| Tasks, HSA move, Share | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass | not timed | pass |

Looked at by the person who fixed them, at 390 and 1280. A second tester has not looked yet.

## Fixes (web app)

Dec 27 2026. The older web app only. The tester's own people, before and after. The FI card at the top of Goals is as it
was (question 803 is still open).

| Item | Before | After |
|---|---|---|
| 13. Why the top date differs | "It counts none of them, so the two can differ"; "a year sooner", no age | "Work can be optional at 49 on a steady market, a year sooner than with no Social Security." Under it: this spends your money down to age 90; the date at the top (age 56) wants 25 times a year of spending, enough to last for good |
| 14. One age, single (35) | top 56, Goals 49, Lifetime plan 53, FIRE sheet 65 | top 56, Goals 49 (steady market), Lifetime plan 53 (market history, 49 beside it), FIRE sheet 53 with a note that gives both |
| 14. One age, couple (42 and 39) | 60, 53, 56, 65 | 60, 53, 56 (53 beside it), 56 (53 in the note) |
| 15. Retired (69), what is needed | "You would need about $300,000"; Goals $123,000 | both screens about $122,000 (by hand $122,447). The Lifetime plan says "You have $300,000 invested" as its own fact |
| 16. FIRE sheet, couple | one benefit, $37,751 a year from 67 | yours $36,928 from 67, and your partner's $23,122 from your age 70, each an input. Rent and a pension come in the same way |
| 17. Blanks on the Lifetime plan | age 55 with no word on the guess | age 55, "This uses a guess, not your own number: what you have invested (about $16,400)", with a button to put it in. Spending the same way (about $4,200 a month) |
| 18. Undo after Enter | the empty new row went, $6,500 stayed | one Undo gives back $22,000 and no empty row, after Enter or Tab, from the message or the keys |
| From 65, no Social Security | runs short at 77 | runs short at 78, as by hand |

**The rules used.** What is needed on the day work stops is the least that lasts to the plan's last year (capital
needs analysis, spending down). The top date is the 4% rule, 25 times, which can last for good. A benefit that is cut is
shown at the cut amount on the one-line sheet, the careful way. From 65 the extra standard deduction ($2,050 single,
$1,650 each on a joint return) counts, and through 2028 the added $6,000 each, less 6% of income over $75,000 ($150,000
joint). It takes both to reach the tester's 78: the first alone falls $162 short at 77. Both are read from
`data/reference-2026.json`, and `tools/audit/engine2.py` has the rule written again on its own.

**What item 18 really was.** The box sent the same amount a second time when the list was redrawn. That made an undo step
with nothing in it, and Undo took that one back. The same amount again is now no change, Enter's amount and new row are
one step, and a row left empty is no step at all.

**Minors fixed:** 23 (the deduction), 24 (an account with no balance is said beside the age on Goals, the Lifetime plan
and the FIRE sheet), 25 (nobody retired is pointed at the date at the top), 26 (retired: "lasts to age 90", no stopping
ages offered), 27 (the year at 90 is said to count), 28 (no "Time off work" for someone retired), 29 ("No change in whole
years" now has the dollars left at 90 beside it), 33 (owing more than a thing is worth is said that way). Seen on the way
and fixed: a retired person was given made-up pay of $45,219; the drill for a market fall spoke of a stopping age to
someone retired; two ages printed on top of each other at the end of the money chart.

**Not fixed:** 30 (the Social Security and pension rows are deep in "More"), 31 ("Add invested", "the big e"), 32 (the
faint range cut off at 390). For a couple the Lifetime plan says "to 90" while its
chart runs to 93: the plan goes on until the younger one is 90, and the screen gives no reason. The state's own rules for people over 65 are not applied, and the Lifetime plan does not say
so on the screen.

**Checks.** `test/oneage.test.js` holds the three screens to one age and one amount. `npm test`: 2,812 tests, 2,786 pass, none fail, 7
skipped, 19 not built yet. `tools/audit/run.mjs`: the two engines agree on all 1,740,159 numbers in 99,527 cases.
`csp.cjs web`: 147 pages, nothing refused. Goals, the Lifetime plan and the export panel were walked at 390, 1280 and 1440.

| Screen | Works | Right | One answer | Looks right | Obvious | Findable | Easy | Plain words | Tells you | Fits everywhere | Fast | Coachable |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Plan, Goals | pass | pass | minor: the top date is by another rule (question 803), said on the screen | pass | pass | minor: m30 | pass | minor: m31 | pass | pass | pass | pass |
| Lifetime plan | pass | pass | pass | pass | pass | pass | pass | pass | minor: state rules from 65 not said | pass | pass | pass |
| FIRE sheet | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass |
| What you have | pass | pass | pass | minor: m32 | pass | pass | pass | minor: m31 | pass | minor: m32 | pass | pass |

## Re-test

December 27, 2026. A second tester who built none of it. Clean checkout `clean9` (commit `afce9b9e`), port 8818, at 390 and 1280, the same made-up clients and the same taps. Everything off this machine was blocked. Pictures: `/tmp/claude-0/s/858274643774/scratchpad/apptest5/`.

### 1. The 3 blockers and 18 majors

| | Fixed | Partly | Not fixed |
|---|---|---|---|
| Blockers (3) | 3 | 0 | 0 |
| Majors (18) | 17 | 1 (M14) | 0 |

| Item | Now | What I saw |
|---|---|---|
| B1 | Fixed | $65 and $120 logged from accounts with no amount. Checking and Savings stay "Not yet", the plan stays on step 4, also after a reload |
| B2 | Fixed | By hand: 20,000 - 2,700 = $17,300; 17,300 / 574 = 31 months. It says "$17,300, 2 years 7 months". High-interest debt Mar 2030 (was Jan 2028), full fund Apr 2032, work optional 63 (was 62) |
| B3 | Fixed, with new problem 1 | Couple: tuition Jan 2028, was Dec 2027; full fund Feb 2029; work optional 57. By hand from June 2027: (58,444 + 24,000) / 4,227 = 19.5 months, Feb 2029. Cards client: high-interest debt Jan 2031 in the simulator and on the line. By hand 21,804 / 574 = 38 months to pay back, then the cards |
| M1 | Fixed | Short: "$1,518 more goes out than comes in", nothing to keep is asked. Retired: "Your savings cover $400 a month" |
| M2, M3 | Fixed | $553 + $616 from one paycheck, $369 + $411 from the partner's. By hand a month: $1,998 to tuition, $2,225 to the fund. Tasks says $2,000 |
| M4 | Fixed | Retired, freelancer (11%) and changing pay (19%): no dead end |
| M5 | Fixed | Trip Dec 2028 on the line, Tasks, one-page plan and calendar. The calendar starts Jan 2028 |
| M6 | Fixed | Car: "Not in view yet", "needs 4 amounts first", no months shown |
| M7, M8 | Fixed | Bronze and catastrophic plans are named. The move says when Medicare stops it, and opens |
| M9 | Fixed | $200 a month: 66, was 62; the two steps before it say "only once work is optional" |
| M10 | Fixed | "Cannot be paid for as things are", with how much is short. Retired: $600, was $400; 2.8%, was 1.8% |
| M11 | Fixed | "Not known yet", a button for how you file, then the state, then back. After both answers the sums show |
| M12 | Fixed | The retired person is not offered the untrue line |
| M13 | Fixed | "Work can be optional at 49 on a steady market". The reason names 25 times spending and age 56 |
| M14 | Partly | Lifetime plan 53 (49 beside it) and FIRE sheet 53 (49 in the note): clear. Goals says market history "can ask for a later age" but not which (53). See 3 |
| M15 | Fixed | "The least that lasts: about $122,000". By hand $122,447 |
| M16 | Fixed | Couple's sheet: $36,928 from 67 and $23,122 from your age 70 |
| M17 | Fixed | Both guesses are named with their amount and a button |
| M18 | Fixed | 26,500 typed over 22,000. One Undo after Enter or Tab, from the message or the keys: 22,000 and no empty row, also after a reload |

The retired web client with no Social Security: by hand, year by year with both extra deductions, short at 78 with about $4,000 left. With only the first deduction, 77. The page says 78.

### 2. Side effects

**Dates.** Cards client with a trip, couple with children, home buyer, single parent, one income, near retired, high spender and retired: the debt, goal, fund and work optional dates agree on Today, the road, Your goals, the one-page plan, Statements, Tasks, After work stops, Kinds of FI and the timeline, wherever a screen shows one. Also with six months off for the cards client and the couple. The person who is short each month is a ninth, and there the screens do not agree (2 and 3 below).

**Short each month.** Four questions, A careful month, One choice and The days your money moves are right. Three other places are not (1, 5 and 6 below).

### 3. Does each web app screen say why its age differs?

| Screen | Single | Couple | Retired |
|---|---|---|---|
| Top card of Goals | No. 56, with no word on the rule; the reason is two folds away | No. 60 | Date locked, "unlocks when income is in" |
| Goals, inside | Yes, but history's age (53) is not given | Yes, not 56 | Yes: lasts to 90, no age needed |
| Lifetime plan | Yes: 53, and 49. The 56 is there only as $1,020,000 | Yes: 56, and 53 | Yes |
| FIRE sheet | Yes: 53, and 49 | Yes: 56, and 53 | Yes: 69, your age today |

The Plan page of start.html is a fifth place. It gives a retired person of 69 "Work becomes optional 2041 to 2059" (4 below).

### 4. Anywhere

No console error, no NaN or "undefined", no em dash, no red, and no blank shown as $0 on the screens I opened. Sideways scroll on one app screen (8 below). "Poor market" on Random markets is about markets, not the person.

### New or left, ranked

Blockers: none.

Majors:

1. **Time off that starts now: the dates count it, this month's advice does not (new, beside B3).** The timeline says no pay until June 2027. For the couple, The days your money moves says to move $1,170 and $780 from January's paychecks, and the one-page plan says $4,227 is left. For the cards client, Tasks says to put $574 a month on the card. `brk-couple-kids-390.png`
2. **After work stops, short each month: "65 (your plan gets there)" is picked, while Kinds of FI lower down says "Past your plan" and the one-page plan "Not in view yet".** Also the person with no income. `short-negative-later-390.png`
3. **Goals and life, short each month: "Pay off high-interest debt: Can Sep 2028" with no word that the $1,518 gap comes first.** Today and Tasks say it, the one-page plan holds the date back. Statements has the same bare date.
4. **start.html, Plan, retired: "Work becomes optional 2041 to 2059", "FI Jul 2047", and See says "You put in $228,237" by 89.** The Lifetime plan says the money lasts to 90. `w8-plan-retired-390.png`, `w8-see-retired-390.png`
5. **start.html, Plan, retired and short: "Stop going backwards" and "move your first $100" into savings.** The person has $30,000 in savings, and the words judge. `w8-plan-retired-390.png`
6. **"Pay extra on a debt, or invest it", no debts: "every spare dollar can go to investing".** Said to the person $2,450 short each month and to the retired person. `payoff-no-income-390.png`
7. **Goals and life: today's amount beside a later date.** Cards client: net worth reaches $100,000 in 2036, but "Invest $7,500, so any job will do" is 2038 and "Invest $99,469" is 2047. The amount needed grows with age; the line does not say so. `b3tl-cards-1280.png`

Numbers 2 and 4 to 7 look older than these fixes; I did not run the old code to check.

Minors:

8. On a call, "About you" open at 390: scrolls sideways, 407 to 563 wide, and Change is off the screen. `call-no-income-390.png`
9. The top card of Goals does not say which rule gives 56 (the rest of M14).
10. Time off, couple: $22,640 of it comes from investments, and all of theirs are retirement accounts. The simulator says "from investments", the timeline says nothing, and neither names tax or the 10% extra.
11. Today, retired: Safe to spend says "The month is short right now", while Four questions says savings cover it.
12. One-page plan, no income: the savings rate reads "not known yet, is possible," and stops.
13. Today, couple: the math of "Debt-free Dec 2031" says $4,227 a month goes on the debt. That would clear $14,500 in 4 months.
14. One choice, retired, $20,000 once: "Share of your savings 1.8%, was 1.8%". The share leaves cash out and does not say so.
15. FIRE sheet, retired: $14,544 a year taken out beside the app's $8,244 from 75. The note does not say the app lets spending ease.
16. Lifetime plan at 1280: the dollar signs on the left of the chart are cut. `w-life-retired-1280.png`

### Not tested

The live database, signing in, a real phone, printing, a screen reader, the Google side, and the FIRE sheet opened in Excel (I read the saved file from 390 only). The web app was not walked with debts on file. The old code was not run beside the new.

## Fixes after the re-test (app)

December 27, 2026. Each fix has a test in `app/test/retest4.test.js`. All 14 tests failed on the code of `afce9b9e` first. Majors 4 and 5 and minors 9, 15 and 16 are in the web app, not here.

| Item | Before | After | Rule |
|---|---|---|---|
| Major 1, time off now | Couple: move $1,170 and $780 from January paychecks, $4,227 left. Cards client: Tasks says $574 a month on the card | No payday and no transfer in a month of time off. "No pay comes in until Jun 2027". Tasks starts with "Cover the months until pay is back in Jun 2027"; the debt, fund, match and investing tasks wait and keep the dates of the timeline. One-page plan: $7,690 (couple) and $4,084 (cards) to cover each month, $0 coming in | Cash carries a planned break; saving and extra payments start with pay. One check, `timeOff` in `forecast.js`, on the same list the dates read |
| Major 2, After work stops | "65 (your plan gets there)", "Past your plan" | "65", with "The age your plan gets there is not in view yet", and "Not in view yet" | The one-page plan's words |
| Major 3, short month | "Can Sep 2028" on Goals and life; the same bare dates on Statements | "Once your monthly gap closes" on Goals and life, Statements, the road, the debt list and the payoff chart | A budget that balances comes before any payoff date. One check, `gapFirst` in `waits.js`. It names no amount, because a share link can show it with amounts off |
| Major 6, no debts | "Every spare dollar can go to investing" for all | $2,450 short: "closing that gap comes first". Retired: "$400 a month comes out of your savings now, so there is no spare dollar to invest" | Only money left over is invested |
| Major 7, amount and date | "Invest $7,500" 2038; "Invest $99,469" 2047 | "Invest $136,621 by then, so any job will do ($7,500 today)" 2038; "$411,856 by then ($99,469 today)" 2047. The road shows both amounts too | The amount that sets the date is the one named |
| Rent of someone about to move out | Family home $558,867, home buyer $1,125,152 | $948,867 and $2,085,152, the retirement number. Floor $5,100 of $6,300 (81%). Guardrails and Lean FI read the same needs | Traced by hand; `needsOf` is written as on branch everything-1 |
| Minor 8, On a call at 390 | 407 to 563 wide, Change off the screen | 390 wide for four clients; Change is on the screen | |
| Minor 10, time off from investments | No word on tax | Simulator and timeline: can be taxed, an extra 10% may apply to retirement accounts before 59½, not counted. From age 60 only the tax | IRC 72(t) |
| Minor 11, Today, retired | "The month is short right now" | "Your savings cover $400 a month" | |
| Minor 12, savings rate, no income | "not known yet, is possible," | "not known yet. It starts once pay and spending are in" | |
| Minor 13, Today, couple | $4,227 a month on the debt | "None is at 8% or more, so the $4,227 left over each month goes to your other steps" | Low-rate debt stays on its payments |
| Minor 14, one choice, retired | "Share of your savings a year" | "Taken from your investments a year (cash not counted)" | |

Left: with time off now, the math under Safe to spend on Today still starts from the usual month's pay. The amount itself (the plan's fun money) is what the dates count. `safe.js` is being changed on branch everything-1, so it was not touched here. Today's sentence and tile for a short month still show the debt date with "That counts on closing the gap first": an older test pins that wording.

QA.md, screens touched (days your money moves, four questions, Tasks, one-page plan, After work stops, Goals and life, Statements, road, call, two simulators, Today), at 390 and 1280: Works, Looks right, Obvious, Easy and Plain words: no finding where I looked. Right and One answer: one minor, the Safe to spend math named above. Not looked at in this round: speed, a screen reader, a real phone, printing.

## Fixes after the re-test (web app)

Dec 27 2026. The older web app only. Each fix has a test in `test/retiredstart.test.js` that failed on the code before it.
The date at the top of Goals is as it was (question 803 is still open).

| Item | Before | After |
|---|---|---|
| Major 4, Plan, retired (69) | "Work becomes optional 2041 to 2059", 28.6% of the way there, "Left over each month", a savings rate below zero | "From today, at 69, on a steady market, your money lasts to age 90. Run through every stretch of market history since 1871, it held in 100% of them": the Lifetime plan's own answer. Social Security $2,288 a month, $1,212 a month from savings, cash for 8.6 months, net worth $330,000. No dates about work among the milestones |
| Major 4, See, retired | "You put in $228,237", a freedom number, "Earn more" | The money year by year to 90 (the Lifetime plan's picture), and what pays for a month: $2,288 and $1,212 make the $3,500 spent |
| Major 4, other pages with the same words | The side card, the one-page summary and "One year at a glance" gave the date, a savings rate and made-up pay | How long it lasts, and a year: $27,456 in, $14,544 from savings, $42,000 spent |
| Major 5, the next step, retired | "Stop going backwards", "move your first $100", $291 to go, with $30,000 saved | "You are past every step that fits you": a match, a job-loss fund and a Roth IRA need pay from work. It says debt has no answer yet, so none is counted. With $200 in cash the cushion comes first; money that runs short gets "Make your money last longer" with the age |
| M14 and minor 9, the top card of Goals | "At 56 · 21.2 years from now", no reason | Under it: "Age 56 follows the 25 times rule, money that lasts for good. Spent down to age 90, it is 49 on a steady market and 53 on market history." Couple: 60, 53 and 56, "down to age 93, when your partner is 90" |
| Minor 15, FIRE sheet, retired | The note beside the app's $8,244 from 75 did not say why it is lower | "It also lets spending ease from age 75, which this sheet does not, so from then on the app takes out less." |
| Minor 16, the dollar signs | "$757k" cut on the left of the chart | Whole at 390, 1280 and 1440, on every chart of the start pages |
| State tax | Nothing said | By state: New York is counted, its rules for people over 65 are not; another state's tax is not counted at all, and neither are those rules; nothing in a state with no income tax |
| Couple, the last year | Words to 90, chart to 93 | Both to 93: "to age 93, when your partner is 90". Goals says the same year |

**The rules used.** Someone who has stopped work and has savings is living on them as planned, so a month that draws on
savings is not a short month (with nothing saved, it still is). An IRA needs pay from work (IRC 219(b)). One rule says who
has stopped work, for every screen (`js/math/retired.js`): no pay from work on file, and either they said so or they are
62 or older. When they did not say so, Plan, See and the side card say "No pay from work is on file, so this counts you as
retired", and Plan and See have a button to put in pay.

**Left.**
- Goals, retired: the top card still gives a date (May 2063 for the person with the benefit on the Income list). It waits on question 803.
- A couple on market history: the years past 90 use the steady return, because the replay is as long as the first
  person's years to 90. A change here moves ages in both engines.
- The FIRE sheet for a couple still ends at 90.
- A retired person is still asked "How much lands in your bank account each month?" ("No pay right now" is there), and the
  strip says "Answer question 4" for the question the page calls 2 of 5.
- Not looked at for a retired person: Practice, What if, Design my life, Sharpen.

**Checks.** `npm test`: 2,836 tests, 2,810 pass, none fail, 7 skipped, 19 not built yet; that was before the line for
people 62 or older was added, after which only the single test files were run. `tools/audit/run.mjs`: the two engines
agree on all 1,740,159 numbers in 99,527 cases. `csp.cjs web`: 147 pages, nothing refused. The layout walk did not finish
(a time limit of 580 seconds stopped it), so it says nothing either way. No file the game copies changed. Looked at:
Goals, Plan, See, the Lifetime plan, the summary, All your numbers and Your numbers, at 390, 1280 and 1440, for a
single, a couple, a retired person and two people with blanks.

| Screen | Works | Right | One answer | Looks right | Obvious | Findable | Easy | Plain words | Tells you | Fits everywhere | Fast | Coachable |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Start, Plan | pass | pass | pass | pass | pass | pass | minor: asks a retired person for pay | pass | pass | pass | pass | pass |
| Start, See | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass |
| Lifetime plan | pass | minor: a couple's last years on market history | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass |
| Plan, Goals | pass | pass | minor: a date at the top for a retired person (question 803) | pass | pass | minor: m30 | pass | minor: m31 | pass | pass | minor: the two ages come a moment after the screen | pass |
| FIRE sheet | pass | pass | minor: a couple ends at 90 | pass | pass | pass | pass | pass | pass | pass | pass | pass |
