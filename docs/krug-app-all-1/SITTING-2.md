# SLAM-APP-ALL-1, usability sitting 2

A think-aloud run by a tester who did not build it. Look and report only: no code was changed.

- Tested: the clean export of the current work in the scratch folder `walk` (app files stamped `bfe4805a`), served on port 8812.
- Browser: Chromium through `tools/e2e/local.cjs`, so nothing left this machine. Every request to a host that is not this machine was stopped. Scale 1.
- Widths: 390 and 1280 on every screen, 1440 as well for the one-page plan.
- Clients: made-up ones from `app/test/clients.js`, and the web app's own Demo client. No real person's numbers.
- Screenshots: `/tmp/claude-0/s/858274643774/scratchpad/apptest2/shots/` (names are given with each finding).
- Date in the browser: December 26, 2026, moved by hand where a test needed another day.

## Counts

| | Count |
|---|---|
| Sitting 1 majors re-tested (M1 to M17) | 17 |
| Fixed | 13 (two of them in words: M15, M17) |
| Partly fixed | 4 (M1, M4, M7, M14) |
| Not fixed | 0 |
| New problems met while re-testing | 5 (1 blocker: N1; 2 major: N3, N4; 2 minor) |
| New findings in all, this sitting | 2 blockers, 13 majors, 22 minors |

On every SLAM app screen I opened (145 screen visits by script, 5 clients, 390 and 1280): no console error, no "Something broke", no sideways scroll, no red, no em dash, no "undefined", "NaN", "null" or "$?". The same holds for the web app screens and the two root pages I touched.

---

## Part A. Re-test of sitting 1

### The table

| Finding | Verdict | What I saw |
|---|---|---|
| M1 two "needed" numbers | Partly (in words) | The line now reads "Needed: $604,366, which the age on this plan goes by. With tax on what comes out: $665,779 (about $61,413 more for tax)", on screen and on paper. The math says the age and Today go by the first number "until tax is part of the number on every screen". A client still holds two numbers, and the age still rides on the smaller. `A-nrp-onepage-closed-390.png`, `A-nrp-print-816.png` |
| M2 income named in the tax math | Fixed | "Social Security from 67, $32,400 a year; your pension from 62, $18,000 a year; counted as $45,755 in all, never more than a year of spending and Medicare". 39,600 + 6,156 = 45,756. I could now rebuild the $3,514 of tax (below). Nothing is called "typed in" that was not typed. `A-nr-pension-rising-onepage-open-390.png` |
| M3 two tax numbers | Fixed | The plan now says "The first year after work stops, at 62, is taxed about $5,508: After work stops shows that year". After work stops shows $5,508. With the pension both say $5,453. |
| M4 health cover does not add up | Partly | The line gives years, the first year, the last year and the total, and the couple's words say "until the younger of you is on Medicare". But "the first year" is the first month's price times 12, not a year of cover, so the three numbers still do not rebuild the total by hand (below). `A-near-retired-onepage-open-390.png` |
| M5 retired client misread | Fixed, with a new problem | "$2,500 a month now, $2,188 from 85" and "Guardrails: $360 to $440 a month from savings". Both now start from what she spends and takes. New: the math adds $513 of health on top of her $2,500 (new major N4). `A-retired-onepage-open-390.png` |
| M6 pension questions | Fixed | "A pension" is on the plan's missing list. The four questions run one after the other and land back on the plan. In Profile they are under After work stops and land back on Profile. A waiting line is a button. Counts below. |
| M7 pension makes history worse | Partly | Same counts as before: 120 of 120 with no pension, 112 of 119 with a rising pension, 116 of 119 with a flat one. A paragraph under the result now says why. New: tapping age 67 or 70 with the rising pension empties the page (new blocker N1). `A-nr-pension-rising-later-390.png` |
| M8 pension not named in Random markets | Fixed | "...less Social Security from 67 and your pension from 62." |
| M9 lower returns get there sooner | Fixed | Near-retired: 62 and 62. With pension: 61 and 61. Young saver: 33 and 35. Couple: 56 and 59. Never sooner. |
| M10 before 59 and a half hides the gap | Fixed | The headline itself: "needs $133,200 outside retirement accounts for the first 5 years; the plan has $0 there. Then $26,640 a year moves to a Roth account for 22 years". Still no "i" on Roth account. |
| M11 Ways to budget hard to find | Fixed | Today, My money (its Money out line says "and your budget: six ways to look at it"), Money out, button "Ways to budget: six looks at this month". 3 taps, no wrong turn. `B-mymoney-390.png` |
| M12 room to spend more | Fixed | No Open button. "But $2,000 of that is money your plan sets aside each month for the kids' tuition: spend it and that date or cost has to move." |
| M13 asks for what is there | Fixed | "No room: more goes out than comes in each month. Closing that gap comes first." |
| M14 bills in days of work | Partly | Now months: "about 52 months", "about 3 months", "about 1 month", "less than a month". Title says months. Names have capitals but are still cut ("Rent Payment Oak Property Ma"). The math fold still says "The days are the gap". `B-ck-card4-files-390.png` |
| M15 "what comes in" means two things | Fixed in words | "Needs, bills and debt payments take 53% of $12,767 (take-home plus what goes to retirement from pay)". |
| M16 mid-month check opens Statements | Fixed | Open goes to Money out. |
| M17 Social Security gets smaller, no smaller number | Fixed in words | Young saver with a statement number of $2,400: "Stopping at 33 makes it about $1,157 a month, going by your pay. The plan counts the $2,400 you typed." Near-retired: "changes it little: 35 years of pay are already on the record". |

Sitting 1's blocker B1 (web app, Social Security row) is re-tested in Part C: partly fixed.

Minors the builder said were fixed, checked: 6 (upper guardrail explained), 7 ("of all that year's income"), 13 (filing goes on to state), 15 ("today and the 5 days to go"), 16 for card 1. All hold. 17 not re-run.

### What I did and said

1. Near-retired, One-page plan. "Needed, with tax on what comes out: Add: needs filing status and state". It looks like a button now. I tapped it, tapped Single, tapped a state with no income tax, and landed back on the plan with the line filled. 3 taps.
2. Pension from the plan: open "Add what is missing" (1), "A pension" (2), Yes (3), typed 1500, Next (4), 62 (5), Yes (6). Landed on the one-page plan. 6 taps and one typed number. With a range chip in place of typing it is 7 (the chip does not move on by itself, Next is needed).
3. Pension from Profile: open After work stops (1), Answer (2), Yes, a range chip, Next, 65, Not sure (7). Landed on Profile. It returns to the page it was opened from both times.
4. Half way (only Yes answered) the plan shows "Pension, from 65: Add: needs its amount", and that is a button to the amount question.
5. After I tapped the age chip "65" Profile shows "Pension starts at: 65, Guess", and Today says "This is a rough plan ... The real number here would sharpen it most: Pension starts at". "I told you 65. Why is that a guess?" (new minor).
6. After work stops, with the rising pension. I tapped 65: fine. 66: fine. 67: the page went blank of every choice and said "This needs your age, spending and what you have invested." I reloaded: the same. The only way back I found was Random markets, tapping an age there (new blocker N1).

### Hand sums

Near-retired, single, no state income tax.

| Line | What the page shows | My sum | Result |
|---|---|---|---|
| Needed, after tax, no pension | "($24,175 + $2,457) / 4% = $665,779", "about $61,413 more" | 604,366 x 0.04 = 24,175. 26,632 / 0.04 = 665,800 (665,779 before rounding). 665,779 - 604,366 = 61,413 | adds up |
| The $2,457 | "that year $24,175 comes out ... and costs about $2,457 of tax" | Tax when 24,175 comes out: taxable benefit 4,500 + 85% of 6,375 = 9,919; income 34,094 less 16,100 = 17,994; tax 1,240 + 12% of 5,594 = 1,911. Tax when 26,632 comes out (the 24,175 and its own tax): 2,457 | the number is right for 26,632 coming out; the sentence says 24,175 (new minor) |
| First year tax, no pension | $5,508 on the plan and on After work stops | 39,600 + 18,960 = 58,560. W = 58,560 + tax, tax = 1,240 + 12% of (W - 28,500). W = 64,068, tax = 5,508 | adds up, and the two screens agree |
| Needed, after tax, rising pension | "($12,226 + $3,514) / 4% = $393,510", "$87,854 more" | 305,656 x 0.04 = 12,226. 15,740 / 0.04 = 393,500. 393,510 - 305,656 = 87,854 | adds up |
| The $3,514 | income "counted as $45,755 in all" | Both incomes scaled by 45,755 / 50,400: benefit 29,414, pension 16,341. Taxable benefit 4,500 + 85% of 12,788 = 15,370. Income 15,740 + 16,341 + 15,370 = 47,451, less 16,100 = 31,351. Tax 1,240 + 12% of 18,951 = 3,514 | adds up (the page does not say how the cap is shared between the two) |
| First year tax, pension | $5,453, both screens | 39,600 + 18,552 = 58,152 (Random markets shows the same $58,152). W = 63,605, tax = 5,453 | adds up |
| Flat pension | "$13,346 a year (its average year to 95 in today's dollars)", tax $3,086, needed $403,031 | 18,000 x average of 1/1.02^k over 33 years = 13,347. Taxable benefit 4,500 + 85% of 11,667 = 14,417. Income 43,884 less 16,100 = 27,784. Tax 1,240 + 12% of 15,384 = 3,086. 16,121 / 0.04 = 403,025 | adds up |
| Health cover, stop at 62 | "3 years, $18,960 in the first", "$19,798 in the last", "$58,659 at full price" | 18,960 + 19,798 = 38,758, so the middle year would be 19,901, more than the last year. Year by year from the price table I get 19,225 + 19,644 + 19,803 = 58,672 | does not rebuild: "the first year" is month one times 12 (1,580 x 12), a real first year is about $19,225 |
| Health cover, stop at 61 | "4 years, $18,552 in the first", "$19,806 in the last", "$77,443" | Mine, year by year: 18,757 + 19,225 + 19,644 + 19,803 = 77,429 | $14 apart; same remark |
| Health cover, young saver | "32 years, $7,908 in the first", "$19,803 in the last", "$398,014" | Mine: 398,010 | adds up to $4 |
| Health cover, couple | "11 years, $29,496 in the first", "$19,805 in the last", "$354,315", "until the younger of you is on Medicare" | 9 years for two, then 2 years for one. Mine: 354,279 | adds up to $36; the words now explain the 11 |
| Roth ladder, young saver | "needs $133,200 ... for the first 5 years; the plan has $0 there. Then $26,640 a year ... for 22 years" | 2,220 x 12 = 26,640. x 5 = 133,200. 59.5 - 33 = 26.5, less 5 = 21.5, so 22 | adds up |
| Roth ladder with tax answered | "Each conversion is taxed that year as income: about $1,054" | 26,640 - 16,100 = 10,540, at 10% = 1,054 | adds up |
| Young saver, first year tax with a pension | $1,756 | 26,640 + 7,908 = 34,548, 90% of what comes out pre-tax: I get 1,739 | $17 apart, could not close it |
| Statement number cut for stopping early | "about $1,157 a month" | 2,400 x 1,633 / 3,386 = 1,157 | adds up |
| Retired, spending by age | "$2,500 a month now, $2,188 from 85" | 2,500 x 70 / 80 = 2,187.50 | adds up |
| Retired, the math lines | "Slow-go: age 78 to 85: $2,500 + $513 health = $3,013", "No-go: $2,188 + $513 health = $2,700" | 2,188 + 513 = 2,701 | $1 off; and see N4 |
| Retired, guardrails | "$360 to $440 a month from savings", below $216,667, past $325,000 | 2,500 - 2,100 = 400. x 0.9 = 360, x 1.1 = 440. 260,000 / 1.2 = 216,667. / 0.8 = 325,000 | adds up |
| Retired couple, guardrails | "Nothing comes out of savings now" | 5,550 in, 4,500 out | right |
| Bills total | "6 repeating bills come to $1,847 a month" | 1,600 + 90 + 85 + 45 + 15 + 12 = 1,847 | adds up |

### History replay, with and without a pension

Near-retired, the plan's own stop age:

| Pension | Stops at | Starts with | Lasted |
|---|---|---|---|
| None | 62 | $604,366 | 120 of 120 |
| $1,500 from 62, not rising | 61 | $325,876 | 116 of 119 (hardest start 1916, ran out at 66) |
| $1,500 from 62, rising | 61 | $305,656 | 112 of 119 (hardest start 1917, ran out at 65) |

The page now says under the result: "Money that comes for life ... takes $871,788 off the amount needed ... That smaller amount has to carry the 6 years until all of that income has started ... a plan with more income can show fewer starting years that work, though it needs less." That is an honest sentence. The picture is still the same: the stronger pension scores lowest.

Other stop ages (tapped on the page):

| Stop age | None | Flat pension | Rising pension |
|---|---|---|---|
| 65 | 123 of 123, from $436,382 | 123 of 123, from $102,723 | 123 of 123, from $93,066 |
| 66 | 124 of 124, from $386,858 | 124 of 124, from $53,199 | 124 of 124, from $48,107 |
| 67 | 125 of 125, from $333,867 | 125 of 125, "Starting with $208" | page breaks (N1) |
| 70 | 128 of 128 | 128 of 128, "Starting with $208" | page breaks (N1) |

Random markets with the pension: 100 of 100 for both, money left at 95 $889,126 (rising) and $776,696 (flat), 99 of 100 and $727,268 with none. Its math names the pension.

---

## Part B. New in the SLAM app

### Today's two

**Finding it.** "It is called Today's two, so I expect it on Today." It is not on Today. I opened Menu: only the five tabs. I tried Plan: it is the third of twelve lines, "Today's two: One or two small things a day, and your days in a row." 2 taps, after one wrong look (major N9).

**A new client.** With nothing saved, typing the address of Today's two or of Your year so far shows the welcome page. Fine. I then ran the first questions (a scripted first run, 23 steps, skipping accounts and debts) and opened Today's two: "You came by today. Today is done. These are here if you want more." The two were "Where you live" and "Spending, split up". Today's own "Pick up where I left off" opens the same first question, so the two lists agree. Your year so far: "You came by on 1 days, gave or changed 13 answers".

**A mid-way client ("cards").** "Two small things a day keep the plan true. Two small things. A minute each." The two: "What is in place, Not answered yet" and "Match each month, Skipped for now". "What is in place? In place of what?" I opened the first: four rows of chips (insurance, will, someone to decide, autopay), 5 taps, and it came back to Today's two. Now: "You came by today. Today is done." after one of the two. The count line: "1 day in all, 1 this month. A day counts when you answer, tick or log anything."

**A client with nothing left to answer.** I answered everything Today's two offered for the near-retired client: 19 rounds in one sitting. Then the page has one line, "One skill for the step you are on, From the skill tree", under the title Today's two. It opens Learn; "I did this" there counts as a day.

**Is anything worded as pressure or a verdict?** No verdict word. A missed day is never named: after missing the 28th the page said "2 days this month." and nothing else. Two soft spots: "Two small things a day keep the plan true" reads as a small push, and "Level 2: makes the plan more exact", "Level 5: ..." use a word (Level) the page never explains.

**Does the day count come from real dates?** Yes. I moved the device date and edited the saved dates.

| What I did | What the page said | Result |
|---|---|---|
| Dec 26, nothing yet | "Two small things a day keep the plan true." "0 days in all, 0 this month." | right |
| Dec 26, one answer | "You came by today." "1 day in all, 1 this month." | right |
| Device date to Dec 27, nothing yet | "1 day in a row so far." | right |
| Dec 27, one answer | "2 days in a row." "2 days in all, 2 this month." | right |
| Device date to Dec 29 (the 28th missed) | "2 days this month." | right, the miss is not named |
| Device date to Jan 2 | "Two small things a day keep the plan true." "2 days in all, 0 this month." | right |
| Saved dates edited to Dec 30, 31, Jan 1, Jan 2 | "4 days in a row." "4 days in all, 2 this month." | right |
| A saved date in the future (Jan 5) | counted: "2 days in all" | minor |
| Three monthly check-ins | "3 days in all, 1 this month." | right |
| Dec 26 answer three things, Dec 27 change the same three | "You came by today." "1 day in all, 1 this month." | wrong: I came by on two days (major N6) |
| New York, 8:30 in the evening of Dec 26, answer one | "1 day this month." "Two small things. A minute each." Not "You came by today". Saved date: 2026-12-27 | wrong (major N5) |
| New York, 9 the next morning, nothing done | "You came by today. Today is done." | wrong (major N5) |

**The same thing twice.** For the laid-off client Today's two is "What is in place, Not answered yet" and "What is in place, Skipped for now". Both open the same question. The first two things to ask are the same thing twice for 9 of the 25 made-up clients (major N7). `B2-between-daily-390.png`

**The retired client (78).** Her second thing is "Spending after work": "Once work is optional, what will you spend compared to now? (The mortgage may be paid off by then.)" She stopped work years ago (minor).

### Your year so far

Reached from the button at the foot of Today's two, and from What if, Calculators, Life.

**No check-ins.** "You came by on 0 days, gave or changed 0 answers, marked 0 moves done and 0 skills." The four money cards each say "This card fills in after two monthly check-ins in 2026." Clear, no zero dressed as a result. With one check-in the same.

**Two check-ins** ("cards": Oct 26 and Nov 26, new balances typed on Monthly check-in).

| Card | What it shows | My sum | Result |
|---|---|---|---|
| Net worth | "From Oct 2026 to Nov 2026, over 2 check-ins: up $1,500", -$26,900 and -$25,400 | Oct: 2,000 + 1,200 - 7,000 - 2,300 - 20,800 = -26,900. Nov: 2,100 + 1,600 - 6,500 - 2,000 - 20,600 = -25,400 | adds up |
| What you owe | "down $1,000" | 30,100 to 29,100 | adds up |
| Cash and investments | "up $500" | 3,200 to 3,700 | adds up |
| Moved most | "Nov 2026, up $1,500." | | adds up |

**Three, then twelve check-ins.** Three: up $2,700, down $2,000, up $700, "Nov 2026, up $1,500". Twelve (January to December, with March and August as down months): "over 12 check-ins: up $7,500", owe "down $5,300", cash "up $2,200", "Dec 2026, up $2,200". My sums: -28,000 to -20,500 = 7,500; 30,700 to 25,400 = 5,300; 2,700 to 4,900 = 2,200; December +2,200 is the largest rise. All add up.

**Does any number contradict the plan?** No. Net worth on Your year so far (-$24,200 after three, -$20,500 after twelve) is the same on the one-page plan, Statements and How far you've come. "What you owe" and "Cash and invested" agree with How far you've come to the dollar.

What I stumbled on:

- The bars under Net worth. For -$26,900 then -$24,200 the first bar is full and the second is shorter. "It says up $2,700 and draws it shrinking." (major N8). `B3-cards-wrapped-three-390.png`
- "The month net worth moved most: Dec 2026, up $2,200." The biggest move of my year was August, down $3,700. The card means the biggest rise (minor).
- On January 3 the page is "What you did in 2027: 0 days, 0 answers" and four cards waiting for two check-ins in 2027. The year I just finished is gone on New Year's Day, the week people read a year in review (major N10). `B3-cards-wrapped-newyear-390.png`
- "1 days", "1 answers" (minor). "gave or changed 1 answers" after three check-ins and a feeling picked each time: the same answer changed again is counted once.
- "Next: One or two small things a day keep these cards true." Same soft push as above.

---

## Part C. The older web app

Opened `planner.html`, tapped "Try with example numbers": the Demo client, with a note that it is made up.

### 1. Plan, Goals, the Social Security row

Plan, Goals, then "More: inflation, life expectancy, worth doing, Social Security, pension, mortgage rate". Three chips and now a boxed sentence under them that changes with the chip.

| Chip | The sentence | FI card above |
|---|---|---|
| (none tapped) | "Benefits as scheduled: $2,595 a month once claimed. Needed goes from $1,080,000 to $872,436, and work is optional 2 years and 4 months sooner than with them left out." No chip is lit. | Jun 2051, $1,080,000 |
| None | "Benefits left out: needed stays $1,080,000." | Jun 2051, $1,080,000 |
| Reduced % | "Benefits reduced: $2,153 a month once claimed. Needed goes from $1,080,000 to $899,108, and work is optional 2 years sooner than with them left out." | Jun 2051, $1,080,000 |
| Full scheduled | as the first row | Jun 2051, $1,080,000 |

"So each choice now says what it changes. Good. But I expect the big date above to change when I tap." It does not. The FI card reads Jun 2051 and $1,080,000 for all three, at 1280 and 390, and so do FIRE, Timeline, Scorecard, Home and Report. The "from" number agrees with the card ($1,080,000) and the math says "That is the FI number on this screen". The "to" number and the sooner date live only in the sentence. The sentence gives "2 years and 4 months sooner" and never the date itself.

Hand sums: 2,595 x 12 = 31,140, / 4% = 778,500 off. 1,080,000 - 872,436 = 207,564, so 570,936 is added back for the years before benefits start: 18.33 years of benefit. Reduced: 2,153 / 2,595 = 83%. 25,836 / 4% = 645,900; 1,080,000 - 899,108 = 180,892; 465,008 added back = 18.0 years. The two differ by 4 months of benefit, and the two "sooner" figures differ by 4 months. That holds together. I could not rebuild the 18 years from the page: it does not say the age benefits are claimed at.

Verdict on sitting 1's B1: partly fixed. The choice now says what it changes; it still moves no number outside its own sentence (major N11). `C-ss-None-1280.png`, `C-ss-Reduced-1280.png`, `C-ss-Fullscheduled-1280.png`, `C-ss-math-1280.png`, same at 390.

### 2. Plan, Goals, More: pension

A month, "from age" (65 shown faded), "Rises with prices? Yes / No". I typed 1000. A box appeared: "Your pension: $1,000 a month from 65, $12,000 a year. It is counted as income for life from that age." Show the math: "$1,000 a month x 12 = $12,000 a year ... It does not rise with prices, so each year it buys less: at 2% a year, by 90 it buys what $7,314 a year buys today." 12,000 / 1.02^25 = 7,314. Adds up.

"What did the pension do to my date?" The pension box does not say. The Social Security sentence above it changed:

| Pension | The Social Security sentence now says |
|---|---|
| none | "$2,595 a month once claimed. Needed goes ... to $872,436 ... 2 years and 4 months sooner" |
| $1,000, flat | "Benefits as scheduled: $3,216 a month once claimed ... to $821,448 ... 2 years and 1 month sooner" |
| $1,000, rising | "$3,595 a month ... to $804,382 ... 1 year and 11 months sooner" |
| $2,000, rising | "$4,595 a month ... to $926,044, and the date work is optional does not move" |
| $3,000, rising | "$5,595 a month ... to $1,035,720 ... does not move" |
| $4,000, rising | "$6,595 a month ... to $1,130,586 ... does not move" |
| $9,000, rising | "$8,190 a month ... to $1,228,506 ... does not move" |
| $4,000, rising, Social Security None | "Benefits left out. With your pension, needed goes from $1,080,000 to $816,000." |

Three things went wrong for me.

- "The more pension I add, the more I need?" From $2,000 a month up, needed climbs, and from $4,000 it is above the $1,080,000 needed with no income at all. Spending is $3,600 a month (1,080,000 x 4% / 12). Income for life above spending cannot make the amount needed larger (blocker N2). `C-pension-9000-1280.png`
- "Benefits as scheduled: $3,595 a month" is Social Security plus my pension, under the Social Security label. My statement would say $2,595. A flat $1,000 pension is counted as $621 and nothing says so (major N12).
- Adding a pension made "sooner" smaller (2 years 4 months, then 1 year 11 months), because "than with them left out" now compares with a plan that already has the pension. Read cold, the pension looks like it hurt.

Odd inputs: minus 500 and 0 are taken as blank without a word. "From age 120" is accepted and the pension then changes nothing, without a word. Values are kept after a reload. The FI card never moves. `C-pension-rises-1280.png`, `C-pension-rises-390.png`, `C-pension-math-1280.png`

### 3. Cash flow, Taxes: itemized deductions a year

Demo client: gross $69,325, single. "Effective rate 16.9%", "Tax on your next dollar 29.7%".

| Typed | The line | My sum | Result |
|---|---|---|---|
| blank | no line | | right |
| 10,000 | "the $16,100 standard deduction is more than your $10,000, so the standard deduction is used" | 16,100 is larger | right |
| 16,100 | "the $16,100 standard deduction is more than your $16,100" | equal, not more | words (minor) |
| 16,101 | "itemizing is used. About $0 less" | 22 cents | right |
| 30,000 | "$30,000 is more than the $16,100 standard deduction, so itemizing is used. About $1,951 less federal income tax a year, when you file." Math: "Federal income tax on $53,225 less federal income tax on $39,325 = $1,951" | 69,325 - 16,100 = 53,225: 1,240 + 12% of 38,000 + 22% of 2,825 = 6,421.50. 69,325 - 30,000 = 39,325: 1,240 + 12% of 26,925 = 4,471. Difference 1,950.50 | adds up |
| 900,000 | "About $6,422 less" | all of 6,421.50 | adds up |
| 0, minus 5, letters | no line, no word | a typed 0 is an answer by the rule in QA.md | minor |

The larger of the two is used, and the math is right. One thing is not: with $30,000 the screen says "itemizing is used", and two lines above it "Effective rate 16.9%" and "Tax on your next dollar 29.7%" do not move. By hand, with $30,000 itemized, the next dollar is in the 12% band (12 + 7.65 = 19.7%) and the rate is (4,471 + 5,303) / 69,325 = 14.1%. Report still says "About 17% of your pay goes to tax". The line says "Take-home here is before it", which covers take-home, not the two rates (major N13). `C-itemized-30000-1280.png`, `C-itemized-30000-390.png`, `C-itemized-10000-390.png`

### 4. Life simulator on Plan, Goals

"Pick an event below and give it a year and an amount. The date work becomes optional moves as you go. A what-if. Nothing here changes your plan or any other screen." Nine event buttons. All taps, no typing needed. Pleasant.

I added a car (in 3 years, $15,000 up front, $400 a month, 5 years), a child (in 2 years, $10,000 the first year, $1,000 a month, "Counted for 18 years") and an inheritance (in 10 years, $250,000; "A what-if only. It is never counted in your plan, because it is not certain.").

| Events | Headline | Each event's own line | Lines added up | Gap |
|---|---|---|---|---|
| Car | 10 months later | car 10 months later | 10 months later | none |
| Car, child | 7 years 3 months later | child 6 y 5 m later, car 1 y 2 m later | 7 y 7 m later | 4 months |
| Car, child, inheritance | 1 month sooner | child 4 y 3 m later, car 8 m later, inheritance 7 y 4 m sooner | 2 y 5 m sooner | 2 years 4 months |
| After Earlier on the inheritance | 3 y 7 m sooner | child 3 y 4 m later, inheritance 10 y 5 m sooner, car 5 m later | 6 y 8 m sooner | 3 years 1 month |
| After Earlier again | 4 y 7 m sooner | inheritance 10 y 10 m sooner, child 2 y 9 m later, car 4 m later | 7 y 9 m sooner | 3 years 2 months |
| After Later on the second event | 6 y 3 m sooner | inheritance 10 y 3 m sooner, car 7 m later, child 10 m later | 8 y 10 m sooner | 2 years 7 months |

So each event's share adds to the total only when there is one event. Show the math says why: "An event's own line is the date with every event in, less the date with that one left out. Two events can add up to more or less than each one alone." That is true and it is one tap down; on the card a client adds three lines and gets a date years away from the headline (major N15).

Earlier and Later. "I expect Earlier to move this event up the list." It does more: it swaps the year with the neighbour. I tapped Earlier on the inheritance (year 10). The inheritance went to year 3 and the car, which I had not touched, went from year 3 to year 10, with its payments now "from year 10" to "year 15". Tapping Later on the car moved the inheritance from year 10 to year 3 the same way. Nothing says a second event moved (major N14). `C-life-three-1280.png`, `C-life-reordered-1280.png`, same at 390.

Nothing else changed: I compared the full text of Home, Net worth, Cash flow (Income, Budget, Taxes), Plan (the Goals card above the simulator, FIRE, Scorecard, Timeline) and Report before and after. All the same. The FI card stays Jun 2051. The events are kept after a reload.

Small things: with one event and one unfinished the headline still says "With this event"; at 390 the Earlier button of the second event sits beside its title while Later and Remove drop to the next row.

### 5. giving.html "Hours you volunteer" and habit.html hours of work

giving.html. Take-home $5,000, giving $250, aim 10%, 8 hours a month.

| What it shows | My sum | Result |
|---|---|---|
| "Your hours are worth $231: 8 h a month at $28.90 an hour" | 5,000 / 173 hours (40 a week) = 28.90. x 8 = 231.21 | adds up |
| "A year of them: $2,775, 96 hours" | 231.21 x 12 = 2,774.57. 8 x 12 = 96 | adds up |
| Hours not counted: "To reach your share: $250 more a month, money only" | 10% of 5,000 = 500. 500 - 250 = 250 | adds up |
| Hours counted: "$19 more a month, with the hours counted". Math: "Money given $250 + hours $231 = $481. $19 to go." | 500 - 481 = 19 | adds up |

"No tax is counted here: the IRS gives no deduction for the value of your time (Publication 526), only for costs you pay to volunteer." Good to say. The question "Count the hours toward your share?" is asked with no lean either way. Well done.

Stumbles, all minor: the math says "take-home over 40 hours a week until your hours are in", and there is no box on this page to put my hours in. With the hours counted, the card at the top of the page still says "To reach it: $250 more" while this card says "$19 more". Switching the share to Gross pay makes this card say "To reach your share: Tap what you give" when what I give is filled in and gross pay is what is missing. 800 hours a month is accepted ("9600 hours", no comma). Minus 3 becomes 3 without a word. `C-giving-hours-1280.png`, `C-giving-hours-390.png`

habit.html. $100 a month, $30 an hour.

| What it shows | My sum | Result |
|---|---|---|
| "$100 a month is $1,200 a year: $12,000 out of your pocket over 10 years, and $5,105 of growth it never got to earn." "$17,105" | 100 a month at 7% a year for 120 months = 17,105. 17,105 - 12,000 = 5,105 | adds up |
| "To pay for it forever: $30,000" | 1,200 / 4% | adds up |
| "3 hours 20 minutes of work each month, at $30 an hour. A year of it is about 5 work days of 8 hours, 40 hours a year" | 100 / 30 = 3.33 hours. x 12 = 40. / 8 = 5 | adds up |
| $25 a week: "$1,300 a year", "$18,571", "$32,500", "50 minutes of work each week", "43 hours 20 minutes a year", "about 5.4 work days" | 25 x 52 = 1,300. Weekly at 7% for 10 years = 18,571. 1,300 / 4% = 32,500. 25 / 30 hour = 50 minutes. x 52 = 43.33 hours. / 8 = 5.4 | adds up |
| Wage typed 7.25: "3 hours 27 minutes of work each week, at $7 an hour" | 25 / 7.25 = 3.45 hours = 3 h 27 m. At $7 it would be 3 h 34 m | the sum uses 7.25, the words say $7 (minor) |

`C-habit-1280.png`, `C-habit-390.png`

### 6. Export

Top bar, More, Export. The sheet has three things: "Download for Excel or Google Sheets (.xlsx)", "Bring a spreadsheet back", and a link "Start from a blank FIRE sheet".

- There is no Google button: nothing to sign in, connect or link.
- No request went to Google's sign-in or Sheets hosts at any point in the web app (Home, Net worth, Cash flow, Plan, Report, Export, 1280 and 390). The page's own policy names no such host.
- Two honest footnotes. Every page of the web app, and giving.html and habit.html, asks `fonts.googleapis.com` for its typefaces on load (stopped here by the test). And "Start from a blank FIRE sheet" is a plain link to a sheet on docs.google.com that opens in a new tab when tapped. Neither is the live link behind the switch.
- I could not test the download itself: it fetches its spreadsheet library from another host (cdn.jsdelivr.net), which this test stops. Nothing was downloaded and no message said why.

`C-export-1280.png`, `C-export-390.png`

---

## Findings, ranked

### Blocker

**N1. App, After work stops, a client whose income for life covers the spending (390 and 1280): tapping a later stop age empties the page.**
Near-retired with $2,700 of Social Security and a $1,500 pension that rises with prices. Tap 67 or 70 under "The age work stops". The page says "This needs your age, spending and what you have invested", all three of which are there, and every choice is gone, the age chips too. A reload shows the same. The way back is Random markets, tapping an age there. With the flat pension the same tap gives "Starting with $208 at 67". `A-nrp-later-67-390.png`, `A-nrp-later-67-1280.png`

**N2. Web app, Plan, Goals, More, Pension (1280 and 390): a bigger pension makes the amount needed bigger.**
Rising pension of $1,000: needed $804,382. $2,000: $926,044. $3,000: $1,035,720. $4,000: $1,130,586, more than the $1,080,000 needed with no income for life at all. $9,000: $1,228,506. Spending is $3,600 a month. A wrong number, on a row a public employee would fill in first. `C-pension-9000-1280.png`, `C-pension-9000-390.png`

### Major

**N3. One-page plan, Health cover line (found re-testing M4): "the first year" of health cover is not a year.**
"3 years, $18,960 in the first ... $19,798 in the last ... $58,659". 18,960 is month one times 12; a real first year is about $19,225. A coach who adds first, last and a middle year gets a middle year above the last. Listed with M4 as partly fixed. `A-near-retired-onepage-open-390.png`

**N4. One-page plan and After work stops, retired client: health is added on top of what she says she spends.**
Top of the sheet: "$2,100 a month comes in and $2,500 goes out. The other $400 comes from savings: 1.8% of what is invested a year." The block at the foot: "Slow-go: age 78 to 85: $2,500 + $513 health = $3,013 a month." After work stops says "$25,200 a year coming in and $30,000 a year going out" and then replays 30,000 plus 6,156 of health: 10,956 a year from $260,000 is 4.2%, not 1.8%. Guardrails use the $400. "So do I spend $2,500 or $3,013?" `A-retired-onepage-open-390.png`, `A-retired-later-open-390.png`

**N5. Today's two (390 and 1280): the day is counted by the clock in London, not the client's.**
In New York at 8:30 in the evening I answered a question; the page did not say I came by today. Next morning, having done nothing, it said "You came by today. Today is done." Every client in the Americas gets this for an evening answer. `B2-daily-evening-390.png`

**N6. Today's two: changing an answer on a later day erases the earlier day.**
Dec 26 I answered three things. Dec 27 I changed the same three. "1 day in all." Each answer keeps only its last date, so days already earned drop out. The page promises a count of days; this one goes down.

**N7. Today's two: the two things are the same thing twice for 9 of the 25 made-up clients.**
"What is in place, Not answered yet" and "What is in place, Skipped for now", both opening the same question. `B2-between-daily-390.png`

**N8. Your year so far, Net worth card, a client who owes more than they have: the bars shrink when net worth rises.**
-$26,900 to -$24,200 is "up $2,700" in words and a shorter second bar in the picture. `B3-cards-wrapped-three-390.png`, `B3-cards-wrapped-many-1280.png`

**N9. Today's two is not on Today.**
It is the third of twelve lines on the Plan tab. Nothing on Today, in "When you have two minutes" or in Menu points to it. A thing to do every day sits where a client goes to read results. `B2-plan-tab-390.png`

**N10. Your year so far: the year disappears on January 1.**
On Jan 3 2027 every card is empty and the first card says "What you did in 2027: 0 days". There is no way to see the year that just ended. `B3-cards-wrapped-newyear-390.png`

**N11. Web app, Social Security row (sitting 1's B1, partly fixed): the choice moves only its own sentence.**
FI date and FI number on the card above, and on FIRE, Timeline, Scorecard, Home and Report, are the same for all three choices. The sentence gives the new amount and "2 years and 4 months sooner", never the date. No chip is lit until one is tapped, though the sentence already speaks for "as scheduled". `C-ss-None-1280.png`, `C-ss-Fullscheduled-390.png`

**N12. Web app, Pension row: the pension is folded into the Social Security sentence and has no line of its own for what it changes.**
"Benefits as scheduled: $3,595 a month once claimed" is $2,595 of benefit plus $1,000 of pension. A flat pension is counted as $621 with no word. "Sooner" shrinks when a pension is added because the comparison moves. `C-pension-rises-1280.png`

**N13. Web app, Cash flow, Taxes: "itemizing is used", and the two rates beside it do not use it.**
With $30,000 itemized: "Effective rate 16.9%" and "Tax on your next dollar 29.7%" stay. By hand 14.1% and 19.7%. Report keeps "About 17%". `C-itemized-30000-1280.png`

**N14. Web app, Life simulator: Earlier and Later change the year of an event I did not touch.**
They swap years with the neighbour: Earlier on the inheritance moved my car from year 3 to year 10. No word that a second event moved. `C-life-reordered-1280.png`, `C-life-reordered-390.png`

**N15. Web app, Life simulator: the events' own lines do not add to the headline.**
Off by 4 months with two events and by 2 to 3 years with three. The reason is inside Show the math. `C-life-three-1280.png`, `C-life-three-390.png`

N3 is what is left of M4, and N11 is what is left of sitting 1's B1.

### Minor

1. One-page plan, after-tax math: "that year $24,175 comes out ... and costs about $2,457 of tax". The $2,457 is the tax when $26,632 comes out.
2. Pension age: a tapped age chip (62, 65) is tagged "Guess" on Profile, and Today then calls the plan rough because of "Pension starts at".
3. Pension amount: a range chip does not move on; Next is a second tap.
4. One-page plan: "Health cover until 65: 4 years, $18,552 in the first" ends on "the first". First what?
5. One-page plan at 1280 and 1440: "Show the math" sits under the first row and to the right of the others. Still 24px tall (sitting 1 minor 1).
6. Retired math: "$2,188 + $513 health = $2,700" (2,701).
7. Bills card math: "The days are the gap between the two dates" under a card that now speaks in months. Names still cut at 28 letters.
8. After work stops, flat pension, age 67: "Starting with $208".
9. Today's two: "Today is done" after one of the two.
10. Today's two: labels that do not stand alone ("What is in place", "Help with it", "When it comes"), and "Level 2: makes the plan more exact" with no word on what a level is.
11. Today's two: "Two small things a day keep the plan true" (and "keep these cards true") is a soft push in a feature that otherwise has none.
12. Today's two, nothing left: the page called Today's two shows one thing.
13. Today's two: a question answered with a range chip comes straight back as the next thing ("A guess. Make it exact when you can."), under a different name than it had a minute before.
14. Today's two: the retired client is asked what she will spend "once work is optional".
15. Today's two: a saved date in the future counts as a day.
16. Your year so far: "1 days", "1 answers".
17. Your year so far: "The month net worth moved most" names only the biggest rise. The bars repeat the two labels printed just above them.
18. Web app, itemized: equal amounts read "the $16,100 standard deduction is more than your $16,100". A typed 0 shows nothing.
19. Web app, pension: minus numbers, 0 and "from age 120" are taken without a word.
20. Web app, Life simulator: at 390 the second event's Earlier button sits beside its title and the other two below.
21. giving.html: no box for my hours of work though the math waits for them; two "to reach your share" numbers when hours are counted; "Tap what you give" when gross pay is what is missing; "9600 hours"; minus 3 becomes 3.
22. habit.html: a wage of 7.25 is shown as "$7 an hour"; "433333.3 work days" for a very large number.

Still there from sitting 1 and not claimed as fixed: its minors 1 to 5, 8 to 12, 14, 18 to 20 (I saw 1, 3, 5, 8, 10, 12, 19 and 20 again). Seen in passing, web app Scorecard: "Eleven areas: Strong, OK or Hole", which are verdict words.

---

## QA scorecard

Cells are pass, or the finding with its rank. "n/t" is not tested.

| Screen | Works | Right | One answer | Looks | Obvious | Findable | Easy | Words | Tells | Fits | Fast | Coachable |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| One-page plan, Once work stops (working client) | pass | major: N3 (M4 partly) | major: M1 partly | minor: 5 | pass | pass | pass | minor: 1, 4 | pass | pass at 390, 1280, 1440, one sheet on paper | pass | major: M1 partly |
| One-page plan (retired client) | pass | major: N4 | major: N4 | pass | pass | pass | pass | minor: 6 | pass | pass | pass | major: N4 |
| Pension questions (4) | pass | pass | pass | pass | pass | pass | pass (6 taps from the plan, back to the plan) | minor: 2 | minor: 2 | pass | pass | pass |
| After work stops | blocker: N1 | pass | major: M7 partly, N4 | pass | pass | pass | pass | pass | blocker: N1 (asks for what is there) | pass | pass | major: M7 partly |
| Random markets | pass | pass | pass | pass | pass | pass | pass | minor: sitting 1's 8, 10 | pass | pass | pass | pass |
| Ways to budget, the deck | pass | pass | pass | pass | pass | pass (3 taps) | pass | minor: 7 | pass | pass | pass | major: M14 partly |
| Today's two | major: N7 | major: N5, N6 | pass | pass | minor: 9, 12 | major: N9 | pass | minor: 10, 11, 14 | major: N5 (says done on the wrong day) | pass at 390, 1280 | pass | major: N5, N6 |
| Your year so far | pass | pass (all sums) | pass (agrees with the plan) | major: N8 | pass | minor: reached only from Today's two and Calculators | pass | minor: 16, 17 | major: N10 | pass at 390, 1280 | pass | major: N8 |
| Monthly check-in (used to make the year) | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass at 390, 1280 | pass | pass |
| Web app, Social Security row | pass | pass (sums hold together) | major: N11 | minor: sitting 1's 19 | minor: no chip lit | minor: inside "More" | pass | pass | major: N11 | pass at 1280, 390 | pass | major: N11 |
| Web app, Pension row | pass | blocker: N2 | major: N12 | pass | major: N12 | minor: inside "More" | pass | pass | minor: 19 | pass at 1280, 390 | pass | blocker: N2 |
| Web app, Taxes, itemized | pass | pass (math), major: N13 | major: N13 | pass | pass | pass | pass | minor: 18 | minor: 18 | pass at 1280, 390 | pass | major: N13 |
| Web app, Life simulator | major: N14 | n/t (dates cannot be redone by hand) | major: N15 | minor: 20 | major: N14 | pass | pass (all taps) | pass | major: N14 | pass at 1280, 390 | pass | major: N15 |
| giving.html, Hours you volunteer | pass | pass | minor: 21 | pass | pass | n/t | pass | minor: 21 | minor: 21 | pass at 1280, 390 | pass | pass |
| habit.html, hours of work | pass | pass | pass | pass | pass | n/t | pass | minor: 22 | pass | pass at 1280, 390 | pass | pass |
| Web app, Export | n/t (download needs a host this test stops) | n/t | pass | pass | pass | pass (More, Export) | pass | pass | n/t | pass at 1280, 390 | pass | pass |

DESIGN.md rules on the touched screens: no red, one accent, slim and folded by default, numbers bold: all hold. Rule 5 (no ask without a box) now passes on the one-page plan; it fails on After work stops in N1. Rule 7 (one question, one answer) fails in M1, N4, N11, N12, N13, N15. Rule 8 (clickable looks clickable) passes; "Show the math" is still a 24px link-like fold.

---

## What I could not test or finish

- The spreadsheet download and "Bring a spreadsheet back" on Export (the library comes from another host, stopped here).
- The age benefits are claimed at in the web app's Social Security sentence: I could only show that its numbers hold together.
- The young saver's first-year tax with a pension ($1,756; I get $1,739), and the health totals to the dollar ($4 to $36 apart).
- The Life simulator's dates by hand (each is the whole plan walked again). I checked the sums of its own lines and that no other screen moved.
- Today's two in time zones other than London and New York, and across a clock change.
- A new client typed in by hand from the first screen (I used a scripted first run of 23 steps, then looked).
- Light and dark side by side, keyboard and tab order, a screen reader, contrast.
- The real print dialog and a real printer (one sheet counted in a PDF made by the browser).
- 1440 on anything but the one-page plan.
- Signing in, saving to an account, and anything that needs the live database.
- The web app with any client other than the Demo client.

## Fixes (web app)

Dec 27 2026, SLAM-APP-ALL-1 sitting 3. One line a finding; each was seen again in the browser at 390, 1280 and 1440 on the Demo client.

- **N2 (blocker), fixed.** Cause: the months before the income starts were added back at the whole income, even the part past the spending, so income above the spending raised the amount needed. The test now leans on as much of the income as helps, never more than the spending, and uses the amount that needs the least (`fiNetNeeded` in `js/math/projection.js`). $1,000 rising: $804,382 as before; $2,000: $787,200; $4,000 and $9,000: $763,200 (212 months of $3,600 before 65, nothing after). Never above $1,080,000. One thing stays true and is said in the test: the amount is read on the day work becomes optional, and when more pension moves that day a month earlier, there is one more month to cover before the income starts. Tests: `test/pension.test.js` (a grid of 3 answers x rising or flat x 3 start ages x 11 amounts; the rule by hand; the one rule with the SLAM app's pension still holds).
- **N12, fixed.** The Social Security lines count Social Security only ("Benefits as scheduled: $2,595 a month"), with or without a pension. The pension row has its own line: "What your pension changes (with Social Security as scheduled): needed goes from $872,436 to $821,448, and work is optional 7 months sooner", and for one that does not rise, "it is counted at what it will buy in the last year of the plan: $622 a month" (`pensionChange`, `pensionChangeWords`).
- **N11, fixed as far as asked.** The chip of the stored answer is lit; with no answer yet, "Full scheduled" is lit with the words "Full scheduled is used until you pick". Under the sentence, and under the pension's: "The date at the top does not count these benefits yet." The FI card is not changed (the owner's open question 803).
- **N13, fixed.** With itemizing used, Effective rate and Tax on your next dollar use the taxable income it leaves (`householdRates` in `js/math/income.js`). The tester's case: 16.9% and 29.7% become 14.1% and 19.7%. Report's "About N% of your pay goes to tax" reads the same number. Take-home stays before it, and the line now says "the effective rate and the next-dollar rate count it". Test: `test/tax1040.test.js` (by hand on $100,000).
- **N14, fixed.** Earlier and Later move only the tapped event, one step along the years offered (1, 2, 3, 5, 10, 15, 20). No other event's year changes (`lsStep`, `lsMove` in `js/math/lifesim.js`). The inheritance in year 10, Earlier: year 5; the car stays in year 3. Test: `test/lifesim.test.js`.
- **N15, fixed.** Each event's line is what it adds on top of the events before it, in the order they happen, so the lines add up to the headline; the card says so in one line under the headline when there is more than one event. The Demo client with three: 6 years later, 1 year later, 3 years and 4 months sooner: 3 years and 8 months later. Test: the lines add to the headline for 1, 2, 3 and 4 events.
- **Export, the blank FIRE sheet link.** The button now reads "Start from a blank FIRE sheet (opens Google Sheets in a new tab)". The link itself is unchanged.

## Fixes (app)

Dec 26 2026, by the builder, in `app/` only. Tests named are in `app/test`.

- **N1, fixed.** A stop age where Social Security and a pension pay for the spending is now a result: "When work stops at 67, your spending is covered by Social Security and your pension. Nothing has to come out of savings, so there is nothing to replay through history", with Show the math and the age chips still there (`coveredSay` in `js/math/after.js`, `afterWork` in `js/math/later.js`). Test: all 25 clients, with no pension, a rising one and a flat one, at every stop-age chip (`fix2.test.js`). This also ends minor 8 ("Starting with $208").
- **N3, fixed.** Health cover before 65 is shown as true years, each twelve months of prices added up: $19,221 in the first year, $19,640 between, $19,798 in the last, $58,659 in all. They add up (to the dollar of rounding). The tester's hand sum is $13 higher because it rounds each month's price first. Tests: `stopwork.test.js` M4, and every client by hand in `fix2.test.js`. Minor 4 ("in the first") reads "in the first year".
- **N4, fixed.** A retired person who is 65 or older: Medicare and health costs are part of the spending they gave, and nothing is added on top anywhere. The plan's line says "your Medicare and health costs are in what you spend now, so nothing is added", After work stops says "In your spending", and the replay takes the same $400 a month the plan shows: 1.8% (`medicareAt` in `js/math/after.js`). Test: `stopwork.test.js` M5. Minor 6 is gone with it (a sum now adds the rounded parts). Question 815a.
- **N5, fixed for the days, partly elsewhere.** `localDay` in `js/math/fmt.js` is the device's own day. It is used where a day is saved (answers, balances, skills, ticks, the money log, check-ins, sessions) and where today is compared (the days count, the cash calendar, this month's spending, the task list). Full time stamps already saved are read in local time. Test with one moment in New York and Auckland (`daily.test.js`). Not changed: the time stamps of moves and of the whole plan, which stay exact moments.
- **N6, fixed from now on.** The plan keeps every day an answer or a balance was given or changed (`days`, in `js/store.js`, registered in `js/types.js`). Changing an answer on a later day adds a day and never removes one. Days already overwritten before this cannot be brought back. Test: `daily.test.js`.
- **N7, fixed.** A question waits once in the coach's list, under its first reason, and the two never share a name (`askNext` in `js/math/coach.js`, `two` in `js/math/daily.js`). Test over all 25 clients.
- **N8, fixed.** When an amount is below zero the bars start at a zero line in the middle and run left, each label says "(below zero)", so -$24,200 draws a shorter bar than -$26,900 (`graph` in `js/screens/decks.js`). Seen in the browser; no node test (it is drawing).
- **N9, fixed.** Today's two is one slim row at the top of "When you have two minutes" on Today, and is off the Plan list. The layout pin in `between.test.js` is updated.
- **N10, fixed.** Until the new year has two check-ins of its own, Your year so far shows the last twelve months and names them ("in the last twelve months, Jan 2026 to Jan 2027"). Test for January 3.
- **M14, the rest, fixed.** The bills card's math says months.
- **Minors fixed.** 1 (the tax sentence names the amount that comes out), 2 (a tapped pension age is exact, not a guess), 4, 6, 8, 9 ("One done today. One more if you like."), 11 (the two soft-push lines are gone), 14 (a retired person is not asked about spending once work is optional), 15 (a date after today is not a day), 16 ("1 day", "1 answer"), 17 (the month that moved most, up or down).
- **Not fixed.** Minors 3, 5, 10, 12, 13, the second half of 17 (the bars repeat the two labels), bill names cut at 28 letters, and sitting 1's leftovers. The number a retired person "needs" still counts Medicare as its own part (question 815a).

Later on Dec 27: the lines for N2, N11, N12, N14 and N15 above describe parts of Plan, Goals that are now off on the screen (the switch `js/ui/plan-projection.js`): they were drawn from the projection M9P, which no screen may read until it agrees with the lifetime engine (`test/audit.test.js`). The math fixes and their tests stay. N13 (itemizing) and the Export link are not affected.
