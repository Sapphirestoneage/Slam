# SLAM-APP-ALL-1, usability sitting 1

A think-aloud run by a tester who did not build it. Look and report only: no code was changed.

- Tested: commit `437949bc` on branch `beta`, exported to a scratch folder and served on port 8811.
- Browser: Chromium through `tools/e2e/local.cjs` (nothing left this machine). Scale 1.
- Widths: 390 and 1280 on every screen, 1440 as well for the one-page plan.
- Clients: made-up ones from `app/test/clients.js`. No real person's numbers.
- Screenshots: `/tmp/claude-0/s/858274643774/scratchpad/apptest/shots/` (names are given with each finding).
- Date in the browser: December 26, 2026.

## Counts

| Rank | Count |
|---|---|
| Blocker | 1 |
| Major | 17 |
| Minor | 20 |

On every screen I opened: no console error, no "Something broke", no sideways scroll, no red, no em dash, no "undefined", "NaN", "null" or "$?". Those checks were run by script on each screen at 390 and 1280.

---

## A. One-page plan, the block "Once work stops"

### Who I was

- "near-retired": 61, one job, owns a home, $540,000 in retirement accounts, a Social Security statement of $2,700 a month. Says 66 is the age to stop.
- "spark": 25, saves a lot, the plan says work is optional at 33. This is the one who gets the "Before 59 and a half" line.
- "couple-kids": two incomes, two kids, plan stops at 56.
- "retired" (78) and "retired-couple" (68 and 66).
- "blanks": six lines added, one balance typed.
- Then I gave "near-retired" and "spark" a pension by answering the four questions.

### What I did and said

1. Today, then Plan, then One-page plan. "I expect a sheet I could hand to someone." I got that. The new block is the last one on the sheet. For near-retired it has five lines, not seven: no pension (I have not said I have one) and no Roth line (I stop after 59 and a half). That is sensible, and I did not miss them.
2. First line: "Needed, with tax on what comes out: needs filing status and state". "I expect a button here." There is none on the line. I had to go up to "Add what is missing: 6", open it, and tap "How you file, and your state". One tap answered filing and sent me back to the plan. The line still said "needs filing status and state". I opened the list again, tapped the same chip, and this time it asked my state. Then the line filled in: $665,779.
3. "Wait. Further up this same sheet it says Needed to stop working: $604,366. Which one do I need?" I opened Show the math. It explains the difference ($61,413 of tax). But the age (62) and the Today headline still ride on $604,366. I did not know which number to hold in my head.
4. I opened every Show the math and redid the sums (below).
5. Pension. "I expect the plan to ask me about a pension." It does not. It is not in "Add what is missing". I went Me, Profile, "After work stops" (wrong turn: only three rows, no pension), then "Pay and taxes", and found "A pension: Not answered yet". I tapped Answer, tapped Yes, and landed back on Profile. "I expected the next three questions." They were now three new rows in the list. Each one: Answer, answer it, back to Profile. About 14 taps for four questions.
6. Half way through (only "Yes" answered) the plan showed "Pension, from 65: needs its amount" and "Add what it will pay a month and the age it starts", with nothing to tap.
7. With $1,500 a month from 62, rising with prices: the headline went from "age 62, $604,366" to "age 61, $305,656". After work stops went from "lasted in 120 of 120" to "lasted in 112 of 119, the hardest start was 1917: the money ran out at 65". "So the pension made my plan look better on Today and worse in history. Which do I believe?"
8. Same pension, not rising with prices: needed $325,876 (more, as I expected), and history says 116 of 119. "The weaker pension does better in history than the stronger one?" It is because the starting pile is bigger, but nothing on the page says so.
9. Random markets with the pension: money left at 95 in a middle market went $727,268 (none), $889,126 (rising), $777,268 (not rising). So it does count the pension. Its Show the math never says the word pension.
10. Print view: one sheet for every client I tried, with all math closed and with all math open.

### Hand sums

Near-retired, no pension, single, a state with no income tax.

| Line | What the page shows | My sum | Result |
|---|---|---|---|
| Each month | $6,283 in, left over $2,983 | 1,100 + 700 + 350 + 450 + 700 = 3,300. 6,283 - 3,300 = 2,983 | adds up |
| Needed, after tax | "4% of $604,366 is $24,175 ... about $2,457 of tax ... ($24,175 + $2,457) / 4% = $665,779, $61,413 more" | 604,366 x 0.04 = 24,174.6. 26,632 / 0.04 = 665,800 (665,779 before rounding). 665,779 - 604,366 = 61,413 | adds up |
| The $2,457 of tax | "beside the $32,400 a year of Social Security" | Half of 32,400 plus 26,632 taken out = 42,832. Taxable benefit 4,500 + 85% of 8,832 = 12,007. Income 38,639 less 16,100 = 22,539. Tax 1,240 + 12% of 10,139 = 2,457 | adds up, but only if Social Security is being paid at 62. The page says it starts at 67 |
| Spending by age | $3,300, 80% from 75, 70% from 85 | 3,300 x 0.8 = 2,640. 3,300 x 0.7 = 2,310. 3,300 + 1,580 = 4,880. 3,300 + 513 = 3,813. 2,640 + 513 = 3,153. 2,310 + 513 = 2,823 | adds up |
| Health cover until 65 | "3 years at $18,960 a year", then "$58,659 in all" | 1,580 x 12 = 18,960. 3 x 18,960 = 56,880 | does not add up: 56,880 is not 58,659 |
| Guardrails | below $503,639 spend $2,970, past $755,458 spend $3,630 | 604,366 / 1.2 = 503,638. 604,366 x 1.25 = 755,458. 3,300 x 0.9 = 2,970. 3,300 x 1.1 = 3,630 | adds up (the page does not say where 755,458 comes from) |
| The number itself | "$990k for everyday life, plus $182k for health, less $568k covered by Social Security" | 39,600 / 0.04 = 990,000. 990 + 182 - 568 = 604 | adds up. I could not rebuild the $182k or the $568k |
| After work stops, tax in the first year | $5,508 | Spending 39,600 + 18,960 = 58,560. Take out W = 58,560 + tax. Tax = 1,240 + 12% of (W - 28,500), so W = 64,068 and tax = 5,508 | adds up |
| Random markets, first year | $58,560 | 39,600 + 18,960 | adds up |

Near-retired with a pension of $1,500 a month from 62.

| Line | What the page shows | My sum | Result |
|---|---|---|---|
| Pension, not rising | "$18,000 a year ... $14,766 in today's dollars ten years in" | 1,500 x 12 = 18,000. 18,000 / 1.02^10 = 14,766 | adds up |
| Needed, after tax (rising) | "($12,226 + $3,514) / 4% = $393,510, $87,854 more" | 305,656 x 0.04 = 12,226. 15,740 / 0.04 = 393,500. 393,510 - 305,656 = 87,854 | adds up |
| The income beside it | "the $45,755 a year of Social Security and your pension you typed in" | I typed 2,700 x 12 = 32,400 and 1,500 x 12 = 18,000. That is 50,400 | does not add up |
| The $3,514 of tax | | With 18,000 of pension and 27,755 of benefit I get about 3,800 | could not rebuild it |
| The number itself | "$990k ... plus $187k for health, less $872k" | 990 + 187 - 872 = 305 | adds up |
| Guardrails | below $254,713, past $382,070 | 305,656 / 1.2 = 254,713. x 1.25 = 382,070 | adds up |

Spark (25, stops at 33) and couple-kids.

| Line | What the page shows | My sum | Result |
|---|---|---|---|
| Before 59 and a half | "Convert $26,640 a year for 22 years", first 5 years $133,200 | 2,220 x 12 = 26,640. 5 x 26,640 = 133,200. 59.5 - 33 = 26.5. 26.5 - 5 = 21.5, so 22 | adds up |
| Social Security | "about $1,633", "$1,753 a month off ($3,386 if work went on to 67)" | 3,386 - 1,753 = 1,633 | adds up |
| Health cover | "32 years at $7,908 a year", then "$398,014 in all" | 659 x 12 = 7,908. 32 x 7,908 = 253,056 | does not add up |
| Guardrails | $686,618 and $1,029,926 | 823,941 / 1.2 = 686,618. x 1.25 = 1,029,926 | adds up |
| Spark with a pension | "beside the $12,556 a year of your pension you typed in" | I typed 1,500 x 12 = 18,000 | does not add up |
| Couple, health cover | "11 years at $29,496 a year", "From 56 to Medicare at 65", "$354,315 in all" | 65 - 56 = 9 years. 9 x 29,496 = 265,464. 11 x 29,496 = 324,456 | does not add up either way |
| Couple, before 59 and a half | "$310,800 outside retirement accounts (3.5 x $88,800)" | 7,400 x 12 = 88,800. x 3.5 = 310,800 | adds up |
| Couple, Social Security | "about $6,037", you $3,444, partner $2,594 | 3,444 + 2,594 = 6,038 | one dollar off |
| Retired, guardrails | $216,667 and $325,000, $2,250 to $2,750 | 260,000 / 1.2 = 216,667. x 1.25 = 325,000. 2,500 x 0.9 = 2,250 | adds up |
| Retired, taken from savings | 1.8% | 400 x 12 = 4,800. 4,800 / 260,000 = 1.85% | adds up |

### Does it contradict a number elsewhere?

- Today, the reveal, the one-page "Work optional" block and After work stops all agree on the age and on the before-tax number, with and without the pension. Good.
- The after-tax number stands alone. Nothing else uses it (see major 1).
- Tax: the plan says "about $2,457 of tax a year". After work stops says "Tax on what you take out, first year: $5,508". Both are right for what each assumes. No line joins them (major 3).
- Random markets says "add $4,242 a month (the pace of your plan)". The one-page plan says "Going in each month now: $1,500" and left over $2,983 (together $4,483). I could not find $4,242 anywhere else (minor).

### The retired client

Two lines only: Spending by age and Guardrails. No Social Security line, no health line, no after-tax number. The block is still called "Once work stops", for someone whose work stopped years ago. See major 5 for the two lines themselves.

### The blank-balances client

The block is not there at all. Every other number on the sheet reads "needs 2 amounts", "needs 5 amounts", "at least $5,000". Nothing reads a blank as zero. Good. The only gap: the sheet does not say that a seventh block exists and what it waits for (minor).

---

## B. The deck "Ways to budget"

### Who I was

- "couple-kids": $11,917 a month in, $7,400 out, a $2,000 a month tuition goal, no bank files.
- "negative": $3,120 in, $4,638 out.
- "spark" and "near-retired" for the last card.

### Finding it

"I want to budget. I expect it under My money." My money has "Money out". I opened it. It has a section "Your budget, pass by pass" and no link to the deck. Wrong turn 1. I tried Plan: eleven rows, none says budget. Wrong turn 2. What if has "Calculators: the whole list of calculators and checklists". I opened it: eight folded groups (Paycheck, Debt, Home, Big purchases, Growth, FI, Retirement, Life). "Budget is not a paycheck thing, but it is the closest." It was in Paycheck, ninth of twelve.

Taps on the shortest path: What if, Calculators, Paycheck, Ways to budget = 4. Wrong turns before that: 2. The word "budget" is on none of the five tabs' first screens.

### Card by card

1. **Give every dollar a job.** Clear at once. Seven rows and seven bars.
2. **Needs, wants, saved.** I understood the idea. I stumbled on "53% of what comes in": 6,790 of 11,917 is 57%. Show the math says the shares are of $12,767 (take-home plus retirement from pay). Card 1 right above says "$11,917 comes in".
3. **The mid-month check.** Clear. "day 26 of 31, 84% gone", "$900, $150 a day for 6 days". Today says "5 days to go".
4. **What each bill costs in days of work.** With no bank files it says: "This needs a few months of bank or card files, so the bills that repeat can be found, and a plan that reaches work optional." Good: it says what it needs, shows no zero, and has an Open button that goes to the file screen.
5. **Your money dials.** "Rate what your spending brings you on Joy per dollar, and your dials show here." Clear, and Open goes there.
6. **Room to spend more.** "You could spend about $2,640 more a month and work would still be optional by 65. Your plan gets there around age 56 as it is." Clear and a pleasant surprise.

### Hand sums

| Card | What it shows | My sum | Result |
|---|---|---|---|
| 1, couple | "$4,227 of your $11,917 has no job yet" | 3,400 + 1,700 + 700 + 700 + 900 + 290 = 7,690. 11,917 - 7,690 = 4,227 | adds up |
| 1, negative | "$1,518 more goes out than the $3,120" | 1,500 + 550 + 420 + 310 + 280 + 1,578 = 4,638. 4,638 - 3,120 = 1,518 | adds up |
| 2, couple | Needs $6,790, 53%. Wants $900, 7%. Saved $5,077, 40%. Split 50 / 30 / 20: $6,383, $3,830, $2,553 | 3,400 + 1,700 + 700 + 700 + 290 = 6,790. 6,790 + 900 + 5,077 = 12,767. 6,790 / 12,767 = 53%. 900 / 12,767 = 7%. 5,077 / 12,767 = 40%. Half of 12,767 = 6,383 | adds up on $12,767, not on the $11,917 the card above calls what comes in |
| 2, negative | Needs $4,358, 140% | 4,638 - 280 = 4,358. 4,358 / 3,120 = 140% | adds up |
| 3, couple | "$11,917 - $5,800 - $700 - $290 - $4,227 = $900" | 3,400 + 1,700 + 700 = 5,800. The line = 900. 900 / 6 = 150. 26 / 31 = 84% | adds up |
| 3, negative | "... = -$1,238, so nothing is free" | 3,120 - 2,470 - 310 - 1,578 - 0 = -1,238 | adds up |
| 4, with a made-up four-month file | "6 repeating bills come to $1,847 a month" | 1,600 + 90 + 85 + 45 + 15 + 12 = 1,847 | adds up. The days I could not redo by hand |

### My own split

I typed 60 for needs and tapped Use mine: "Your split: 60%, $7,660", and saved became 10%. I typed 25 for wants: saved became 15%, $1,915. I reloaded the page: both were kept. 12,767 x 0.6 = 7,660 and x 0.15 = 1,915, so the sums hold.

Then I pushed it. Needs 90 with wants 25: "Saved. Your split: -15%, -$1,915". No word about it. I typed letters: needs went back to the typical 50% without a word. There is no button to go back to the typical split.

### The client who spends more than comes in

No verdict word anywhere. "Short: $1,518", "Closing that gap is the first job", "nothing is saved yet", "nothing is free this month". That is well done. Three rough spots:

- Card 1, Show the math still says "What is left after them has no job yet". Nothing is left.
- Card 3 ends "= -$1,238, so nothing is free this month ... The month is short by $1,518, and that comes off first". Two different shortfalls in one breath.
- Card 6 says "This needs your pay, your spending and an amount on every account and debt." This client has given all of those (major 13).

### Does "room to spend more" agree with the age elsewhere?

Yes. I raised the couple's spending by the amount the card named and read the age on the one-page plan.

| Spending raised by | Needed to stop working | Work optional | What card 6 then says |
|---|---|---|---|
| $0 | $2,638,436 | about age 56 | "about $2,640 more ... still optional by 65" |
| $2,640 | $3,338,416 | about age 65 | "about $10 more" |
| $2,700 | $3,354,161 | about age 65 | "around age 65, later than 65 ... no room" |
| $3,000 | $3,430,903 | about age 67 | "around age 67, later than 65 ... no room" |

The age holds at exactly the amount named. Two things spoil it. The Open button goes to "Change one thing", whose slider is "Spend less each month" (0 to $2,000), so I could not try it there. And at $2,640 more, Today says the $2,000 a month for tuition no longer fits ("more than the $1,587 left over now, so a date or a cost may need to move"). The card does not say the room is the tuition money.

---

## C. The older web app, Plan, the Social Security row

### What I did

1. `index.html` is the public site. It has no link to the planner. I opened `planner.html` directly.
2. "Start with a new client: New client / Try with example numbers." One tap on the second gave me "Demo client" and a toast that says it is made up. Easy.
3. Plan, Goals. "I expect a Social Security row." Not in view. It is inside "More: inflation, life expectancy, worth doing, Social Security, mortgage rate". Two taps from Plan.
4. The row: three chips, Full scheduled, Reduced %, None. Under them: "Full scheduled: benefits as the law sets them. Reduced: 83% of them from 2034, the Trustees' 2026 estimate if nothing changes. None: left out of your plan." So yes, the row says what each choice does, in one sentence each. No chip is lit before I tap one, so I cannot tell which one my plan is using now.
5. I tapped None. "I expect the FI date above (Jun 2051) or the FI number ($1,080,000) to move." Nothing moved. Reduced %: nothing. Full scheduled: nothing.
6. I then compared the text of 22 screens with Full scheduled against None and against Reduced %: Home, Profile, Net worth, Cash flow (income and budget), every Plan tab (Goals, FOO, FIRE, Scorecard, Timeline, Debt payoff, Next 12 months, Current vs Proposed, Transitions, Raise and benefits) and Report, with every section opened. Not one number differs.

So I could not see the projection change, because I could not find a place where the web app draws that projection. That is the blocker below.

---

## Findings

### Blocker

**B1. Web app, Plan, Goals, Social Security row (1280 and 390): the three choices change no number on any screen.**
The chip lights up and the answer is kept, but FI date, FI number, Timeline, FIRE, Scorecard, Report and the rest read the same for Full scheduled, Reduced % and None (22 screens compared for the Demo client). A coach who taps None in front of a client sees nothing happen. Either the projection that reads the answer is not shown anywhere in this app, or it is shown somewhere I could not reach from the menus. Screenshots: `C-ss-None-1280.png`, `C-ss-Reduced-1280.png`, `C-ss-Fullscheduled-1280.png`, `C-ss-None-390.png`, `C-plan-more-1280.png`.

### Major

**M1. One-page plan (all widths, and on paper): two "needed" numbers, and the age rides on the smaller one.**
"Needed to stop working: $604,366" in Work optional, "Needed, with tax on what comes out: $665,779" in Once work stops. Today, the reveal and the age (62) all use $604,366. Random markets says a middle market gives $612,680 at 62, which is under $665,779. A client asks "so is it 62 or not?" and the sheet cannot answer. On paper the math is not printed, so the two numbers sit there with no explanation. `A-nr-onepage-tax-390.png`, `P-sparkp-print-1.png`.

**M2. One-page plan, after-tax line, Show the math: the income it names is not what the client typed.**
(a) No pension: "Taking that out at 62 ... beside the $32,400 a year of Social Security you typed in", while the next line says Social Security starts at 67. (b) With a pension: "the $45,755 a year of Social Security and your pension you typed in"; what was typed adds to $50,400. (c) Spark with a pension from 55: "the $12,556 a year of your pension you typed in"; typed was $18,000, and at 33 no pension is paid. The tax and the after-tax number are built on these. `A-nr-pension-cola-yes-onepage-390.png`, `A-spark+p-onepage-open-390.png`.

**M3. One-page plan against After work stops: two tax numbers for the same plan.**
"about $2,457 of tax a year" on the plan, "Tax on what you take out, first year: $5,508" on After work stops. Each is right for its own year. Neither says the other exists. `A-nr-pension-cola-yes-later-390.png` (same layout), `A-nr-onepage-tax-390.png`.

**M4. One-page plan, Health cover until 65: the headline times the years is not the total in the math.**
"3 years at $18,960 a year" (56,880) against "$58,659 in all". "32 years at $7,908" (253,056) against "$398,014 in all". For the couple, "11 years" with "From 56 to Medicare at 65", which is 9. The price rising with age and a younger partner probably explain it; the line does not say so. `A-nr-onepage-math-390.png`, `A-spark-onepage-open-390.png`, `A-couple-kids-onepage-open-390.png`.

**M5. One-page plan, retired client (78): both lines misread her.**
Spending by age: headline "$2,500 a month, 80% from 75". She is 78, so the math line reads "Slow-go: age 78 to 85: $2,000". Her own number, further up the sheet, is $2,500 going out now. Guardrails: "Start with $260,000 ... and $2,500 a month of everyday spending", but only $400 a month comes from savings (1.8% a year, as the top of the sheet says). The same holds for the retired couple, who take nothing from savings. `A-retired-onepage-open-390.png`.

**M6. Pension questions: hard to find, and asked one trip at a time.**
Not on the one-page plan's missing list. In Profile it is under "Pay and taxes", not "After work stops", where I looked first. Answering Yes returns to Profile; the other three questions appear as new rows and each one is its own trip (about 14 taps in all). Between the first and the second, the plan shows "Pension, from 65: needs its amount. Add what it will pay a month and the age it starts" with nothing to tap (DESIGN rule 5: never ask with no box to fill). `A-nr-profile-pension-rows-390.png`, `A-nr-after-pension-q-390.png`.

**M7. A pension makes Today better and the history replay worse, with no word why.**
No pension: age 62, $604,366, "lasted in 120 of 120". Pension rising with prices: age 61, $305,656, "lasted in 112 of 119 ... the money ran out at 65". Pension not rising: $325,876, "116 of 119". The stronger pension scores lower. The headline on Today says work is optional now. `A-nr-pension-cola-yes-later-390.png`, `A-nr-pension-cola-no-later-390.png`.

**M8. Random markets, Show the math: the pension is counted but never named.**
"...health costs and tax, less Social Security from 67." Money left at 95 does move with the pension ($727,268, $889,126, $777,268), so it is in the sum. A client checking the math would think it was left out. `A-nr-pension-cola-yes-markets-390.png`.

**M9. One-page plan, Work optional block: lower returns get there sooner.**
Near-retired: "Work optional, on this plan: About age 62", then "If returns run 2 points lower: About age 61". An older block than the new one, but on the same sheet and on paper. `A-nr-onepage-390.png`, `A-nr-onepage-1280.png`.

**M10. One-page plan, "Before 59 and a half": the headline hides the gap.**
Spark: "Convert $26,640 a year for 22 years". Inside the math: "The first 5 years are lived from a regular investing account: $133,200. On this plan about $0 would be there." Couple: "$310,800 outside retirement accounts", and about $0 there. The plan still says work is optional at 33 and at 56. The one fact a coach needs is one tap down and not on paper. Also "Convert" has no "i": a first-timer does not know what is converted to what. `A-spark-onepage-open-390.png`, `A-couple-kids-onepage-open-390.png`.

**M11. Ways to budget is hard to find.**
The word "budget" is on none of the five tabs. Path: What if, Calculators, Paycheck (a folded group of 12), Ways to budget. My money, Money out has "Your budget, pass by pass" and no link to it. 4 taps, 2 wrong turns. `B-calculators-390.png`, `B-calculators-group-390.png`.

**M12. Room to spend more: the next step is not there, and the room is someone else's money.**
Open goes to "Change one thing", which can only spend less (0 to $2,000). And for the couple, spending the $2,640 leaves $1,587, less than the $2,000 a month their plan sets aside for tuition; Today then says a date or a cost may need to move. The card says none of that. `B-couple-kids-card6-390.png`, `B-whatif-390.png`.

**M13. Room to spend more, the client who spends more than comes in: asks for what is already there.**
"This needs your pay, your spending and an amount on every account and debt." All of those are answered. The true reason seems to be that the plan does not reach work optional. `B-negative-card6-390.png`.

**M14. Bills as days of work: the days read wrong.**
With a made-up four-month bank file: "$90 a month: about 91 days", "$85 a month: about 91 days", "$45 a month: about 30 days", "$15 a month: about 0 days", "$12 a month: about 0 days", rent "about 1,583 days". The days move in whole months, so two different bills tie and small ones read as free. The title says days of work; the text says how much sooner work is optional. Names come out cut and in lower case ("rent payment oak property ma"). `B-ck-card4-files-390.png`, `B-ck-card4-files-1280.png`.

**M15. Needs, wants, saved: "what comes in" and "needs" each mean two things.**
"Needs take 53% of what comes in" is a share of $12,767; card 1 says "$11,917 comes in". In card 2 needs are home, food, getting around, bills and debt payments ($6,790); in card 3 "needs (home, food, getting around)" are $5,800. `B-couple-kids-card2-390.png`, `B-couple-kids-card3-390.png`.

**M16. The mid-month check: Open goes to Statements.**
It lands on net worth, cash and what you owe. I expected the month: what I spent, or Log a spend. The card itself says "Add a bank file or log what you spent". `B-couple-kids-card3-390.png`.

**M17. One-page plan, Social Security line with a statement number: says it gets smaller, shows no smaller number.**
"$2,700 a month ... The number on a statement assumes pay goes on until 67; stopping at 62 makes it smaller." The line, the number needed and After work stops all still count $2,700. With an estimate (spark) the line does give the amount taken off. `A-nr-onepage-math-390.png`.

### Minor

1. One-page plan, all widths: "Show the math" is 24px tall (the rule is 32) and looks like a link. At 1280 and 1440 it sits at the right of the row and jumps to the left when opened. `A-nrp-onepage-twoopen-1440.png`.
2. Spending by age: "go-go, slow-go, no-go" is jargon in the math. "Go-go" is listed twice in a row (to 65, then 65 to 75), and for spark it reads "Go-go: age 33 to 65".
3. Print: the seven lines become one run-on paragraph, and the heading's underline runs under the first words of the second line. `P-sparkp-print-zoom-1.png`.
4. Spark: "Give the $3,625 left over each month a job" beside "Left over $3,630".
5. Couple: Social Security headline $6,037, parts add to $6,038.
6. Guardrails math does not say where the upper line comes from (it is the amount times 1.25).
7. After-tax math: "4.2% of that income" does not say which income.
8. Random markets at stop age now: "Money at 61, a poor market to a strong one: $540k to $540k".
9. Random markets: "add $4,242 a month (the pace of your plan)" matches no number on the plan.
10. Words: "poor market", "strong one" (Random markets), "Good ones for you right now" (Calculators). None is about the client, but they are on the list.
11. After answering filing status, "Housing" on the plan went from 18% to 12% and "Retirement saved" from 6x to 4.9x yearly pay, with no note that pay before tax is now counted another way.
12. Blank balances: the block is simply absent. One line ("Once work stops needs 5 amounts") would match the rest of the sheet.
13. Filing and state are one chip. After the first answer the chip and the "needs" line look unchanged, so it reads as if the tap did not take.
14. Budget split: totals over 100% give "Saved: -15%, -$1,915" with no word. Letters put it back to typical without a word. No button returns to the typical split.
15. Mid-month check says "6 days"; Today says "5 days to go".
16. Negative client: card 1 math says "What is left after them has no job yet"; card 3 says "-$1,238" and then "short by $1,518, and that comes off first".
17. Card 6 past the limit: "reaches work optional around age 65, later than 65".
18. Every card's button says only "Open". It could say where it goes.
19. Web app, 1280: the client name in the top bar is cut to "Der". `C-ss-None-1280.png`.
20. Web app, Social Security row: no chip is lit until one is tapped, so the choice in use is not shown. "Reduced %" has no number in its name (the sentence below has it).

Seen in passing, not looked into: on "Teach your plan with real months", adding a second file (a card file after a bank file) showed "1 month, 6 rows" and "Home: your files say $0", as if the second file took the place of the first. `B-actual-after-card.csv-390.png`.

---

## QA scorecard

Cells are pass, or the finding with its rank. "n/t" is not tested.

| Screen | Works | Right | One answer | Looks | Obvious | Findable | Easy | Words | Tells | Fits | Fast | Coachable |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| One-page plan, Once work stops (working client) | major: pension line asks with no box (M6) | major: M2, M4 | major: M1, M3, M9 | minor: 1, 3 | major: M10 | pass | pass | minor: 2, 7 | minor: 13 | pass at 390, 1280, 1440, one sheet on paper | pass | major: M1, M10 |
| One-page plan (retired client) | pass | major: M5 | major: M5 | pass | minor: block name | pass | pass | pass | pass | pass | pass | major: M5 |
| One-page plan (blank balances) | pass | pass | pass | pass | pass | pass | pass | pass | minor: 12 | pass | pass | pass |
| Pension questions (4) | pass | pass | pass | pass | pass | major: M6 | major: M6 (about 14 taps) | pass | pass | pass | pass | major: M6 |
| After work stops | pass | pass | major: M3, M7 | pass | pass | pass | pass | pass | major: M7 | pass | pass | major: M7 |
| Random markets | pass | pass | minor: 9 | pass | pass | pass | pass | major: M8; minor: 8, 10 | pass | pass | pass | pass |
| Today and the reveal | pass | pass | major: M1 (does not show the after-tax number) | pass | pass | pass | pass | pass | pass | pass | pass | pass |
| Ways to budget, the deck | major: M12, M16 (Open) | pass | major: M15 | pass | pass | major: M11 | major: M11 (4 taps, 2 wrong turns) | minor: 18 | pass | pass | pass | pass |
| Card 1, every dollar a job | pass | pass | pass | pass | pass | - | pass | minor: 16 | pass | pass | pass | pass |
| Card 2, needs, wants, saved | pass, split kept after reload | pass | major: M15 | pass | pass | - | pass | pass | minor: 14 | pass | pass | pass |
| Card 3, mid-month check | major: M16 | pass | minor: 15 | pass | pass | - | pass | minor: 16 | pass | pass | pass | pass |
| Card 4, bills in days of work | pass | major: M14 | pass | minor: cut names | major: M14 | - | pass | major: M14 | pass (says what it needs with no files) | pass | pass | major: M14 |
| Card 5, money dials | pass | n/t (not rated) | n/t | pass | pass | - | pass | pass | pass | pass | pass | pass |
| Card 6, room to spend more | major: M12 | pass (age holds) | major: M12 (tuition) | pass | pass | - | major: M12 | minor: 17 | major: M13 | pass | pass | major: M12 |
| Web app, Plan, Social Security row | blocker: B1 | n/t (nothing to check) | n/t | minor: 19 | minor: 20 | minor: inside "More" | pass | pass | blocker: B1 | pass at 1280 and 390 | pass | blocker: B1 |

DESIGN.md "not vibecoded" rules on the touched screens: no red, no gradients, one accent, numbers bold and tabular, slim and folded by default: all hold. Rule 5 (no ask without a box) fails once (M6). Rule 7 (one question, one answer) fails in M1, M3, M15. Rule 8 (clickable looks clickable): "Show the math" reads as a link, which is the usual look for a fold, so minor.

---

## What I could not finish

- C: I could not watch the projection change, because no screen I could reach draws it (B1).
- A: I could not rebuild by hand the health part of the number ($182k, $187k), the Social Security part ($568k falling to about $422k when the stop age moves from 62 to 61 with a pension), or the tax with a pension ($3,514).
- B: the bills card's days cannot be redone by hand (each is a full run of the forecast). I checked only the total.

## What I did not test

- Light and dark themes side by side, keyboard and tab order, a screen reader, contrast.
- The real print dialog and a real printer (I counted sheets in a PDF made by the browser).
- A couple with a pension each, a state with income tax, New York City tax, "Not sure" on the pension questions.
- The money dials card after rating Joy per dollar.
- Undo after each answer (I saw the Undo line on Today, I did not tap it).
- The spreadsheet export, signing in, and anything that needs the live database.
- The web app with any client other than the Demo client, and at 1440.

---

## Fixes

Fix round of Dec 27 2026, in `app/` only. One line per finding. Tests named are in `app/test/stopwork.test.js` ("M1 to M3", "M4", "M5", "M7", "M9 and M10") and `app/test/budget.ways.test.js` ("fix round").

- B1: not fixed here. It is the web app (`js/`), another agent's.
- M1: fixed in words, not in the number. The line is now "Needed: $X, which the age on this plan goes by. With tax on what comes out: $Y (about $Z more for tax)", on screen and on paper, and its math says the age and Today go by the first until tax is part of the number on every screen. Making the after-tax figure the one number is still a later feature. Test "M1 to M3".
- M2: fixed. The math names each income with the age it starts and the year it is counted at ("Social Security from 67, $32,400 a year; your pension from 62, $18,000 a year"), says when a pension that does not rise is counted as its average year, and says when the two together are capped at a year of spending and Medicare. Nothing derived is called "typed in". Test "M1 to M3".
- M3: fixed. The plan's tax is named as the year when all that income has started, and the same math gives the first year's tax as After work stops shows it; the two dollars are tested equal. Test "M1 to M3".
- M4: fixed. The price moves with age (and with who still needs cover): the line now gives the years, the first year's price and the last year's, and the total as those years added up. The couple's 11 years was right (the partner is 2 years younger); the words now say "until the younger of you is on Medicare". Test "M4".
- M5: fixed. For someone already retired, what she spends now is the phase she is in, and later phases ease from it ($2,500 now, $2,188 from 85), in the plan and in the After work stops replay. Guardrails work on what savings pay ($400 a month: $360 to $440); when nothing is drawn the line says so. Test "M5".
- M6: fixed. "A pension" is on the plan's missing list; the four questions run one after the other and land back on the page they were opened from (5 taps); in Profile they sit under After work stops; a line that waits ("needs its amount", "needs filing status and state") is a button to its question. Filing status now goes on to the state in the same run. Test "M1 to M3", and walked in the browser at 390, 1280, 1440.
- M7: partly fixed. Cause: the replay starts from the amount needed, and a pension makes that amount smaller (and the stop age sooner); the smaller amount has to carry the years until the income starts, so a bad first few years weigh more. It is not the income being missed: with the stop age and the starting money held, no pension, a flat one and a rising one never go down in that order (test "M7"). The page now says this in words under the result and in the math. Not fixed: starting from the amount needed, a pension can still show fewer starts that work (114 of 120 against 120 of 120 at 62), and a rising one fewer than a flat one, because both make the amount smaller. Closing that means changing how the amount needed counts income that starts later, which is the owner's rule (questions 681 to 683): asked below.
- M8: fixed. Random markets' math says "less Social Security from 67 and your pension from 62".
- M9: fixed. A lower return also marks down less the money that comes later, which made the number needed smaller for someone with a large Social Security benefit. The cautious line is about slower growth, so it now never reads sooner than the plan's own age. Tested over all 25 clients ("M9 and M10").
- M10: fixed. The line itself reads "needs $133,200 outside retirement accounts for the first 5 years; the plan has $0 there. Then $26,640 a year moves to a Roth account for 22 years". Test "M9 and M10". Not done: an "i" on the word conversion.
- M11: fixed. Money out has a button "Ways to budget: six looks at this month" under the budget passes, and My money says under Money out "What goes out each month, and your budget: six ways to look at it". 2 taps. Not done: a line in Today's own list (a line of its own in My money broke the rule that every line marks its place in the bottom bar).
- M12: fixed. The Open button is gone (no screen tries spending more); the math says how to try it. When the room is more than what is left after goals, the card says how much of it is money the plan sets aside for which goal. Test "fix round".
- M13: fixed. "No room: more goes out than comes in each month." A plan that never reaches work optional says that. Test "fix round".
- M14: partly fixed. The gap is said at the grain the forecast has: "about 3 months", "less than a month"; the title says months. Names are shown with capitals. Not fixed: names cut at 28 characters, because only the shortened name is kept from a bank file (`placeOf` in `actual.js`). Test "fix round".
- M15: fixed in words. Card 2 says "Needs, bills and debt payments take 53% of $12,767 (take-home plus what goes to retirement from pay)", its rows carry that name, and its math says the mid-month check lists bills and debt payments apart.
- M16: fixed. Open goes to Money out, where "Left this month" and Log a spend are.
- M17: fixed. With a statement number the line shows the smaller amount, scaled by what stopping early does to an estimate from pay, or says "changes it little: 35 years of pay are already on the record" (near-retired). The plan still counts the typed number: asked below.
- Minor 6: fixed (the math says where the upper line comes from). Minor 7: fixed ("of all that year's income"). Minor 13: fixed (filing goes on to state). Minor 15: fixed ("today and the 5 days to go"). Minor 16: fixed for card 1 (its math no longer says money is left). Minor 17: fixed (never "age 65, later than 65").
- Minors not fixed: 1 (Show the math 24px tall), 2 (go-go named twice, jargon), 3 (print run-on), 4 ($5 apart), 5 ($1 apart), 8, 9, 10 (Random markets words and its $4,242), 11 (no note when filing changes the ratios), 12 (blank plan: the block is absent, not named), 14 (split over 100%, letters, no reset), 16 for card 3 (two shortfalls in one sentence, from Safe to spend), 18 (buttons say only Open), 19 and 20 (web app).
- "A second bank file seemed to replace the first": true, old, and by design: a month in a new upload takes the place of the same month kept before, so a month's files are picked together (`remember` in `actual.js`). Not changed; asked below whether to add to the month.

Questions from this round: (1) Should the amount needed hold the years before Social Security or a pension starts in full, so that the history replay can never get worse when income is added (M7)? (2) Should the plan count the smaller Social Security amount when work stops before 67 and the number came from a statement (M17)? (3) A second file for the same month: replace, as now, or add?
