# Re-test: Plan (`#/results` and its pages)

Same households, widths and scripts as REPORT.md (`run.cjs`, own server from `serve()` on a free port, serving
/home/user/Slam, branch beta). Nothing in the repository was changed. New screenshots are `shots/rt-*.png` in
`/tmp/claude-0/s/858274643774/scratchpad/krug/plan/`. No console error, no sideways scroll, no red, no em dash,
no NaN/null on any screen visited.

Of the 21 findings FIXES.md calls fixed (in whole or part): **14 VERIFIED, 7 PARTLY, 0 STILL THERE.**

## Findings

| # | Severity | FIXES.md said | What I saw |
|---|---|---|---|
| 1 | Blocks | FIXED | **VERIFIED.** Dana before any tax tap: 120 of 120 and (at 66) 100 of 100. A "Not counted yet" card sits above the count on both pages with "Answer with two taps", which opens in place. `rt-nr1-02`, `rt-nr2-02-view`, `rt-nr3-01` |
| 2 | Blocks | FIXED in the calling screens; loop itself LEFT | **PARTLY.** After work stops no longer sends anyone to the loop; the two taps work on the page (`rt-nr2-03` to `-05`). The loop in the question screen is left as said; nothing in this area opens it now, so it no longer blocks a Plan task |
| 3 | Blocks | FIXED | **VERIFIED.** Couple: "Starting today with the $810,000 you have invested, with $66,600 a year coming in": 126 of 126, and Random markets 100 of 100. The three pages agree. `rt-rc1-01-top`, `rt-rc1-03` |
| 4 | Blocks | FIXED | **VERIFIED.** Chips 62 / 65 / 66 (you said) / 67 / 70 on both pages; the tap carries from one page to the other. `rt-nr2-01`, `rt-nr3-01`, `rt-nr6-01-view` |
| 5 | Blocks | FIXED | **VERIFIED** for what can be reached: high-income now reads "One change is enough. The lightest: Stop work at 60 in place of 55", with $18,364 more a month or $14,479 spending as the others. `rt-hi2-03`. The "no one change gets there" wording could not be reached with my three households any more |
| 6 | Slows | FIXED in part | **PARTLY.** One count per headline, and each page says what it starts from. Left: for someone still working, After work stops starts from the FI number, which for Dana at 66 is $386,858, less than the $540,000 she has today. The sentence explains it; it still reads oddly. See also new finding N1 |
| 7 | Slows | FIXED | **VERIFIED.** "lasted in 100 of 100 tries" (now inside Show the math). `rt-nr2-06` |
| 8 | Slows | FIXED in part | **PARTLY.** Wording fixed ("Aim for a band ... does not always get there", "$0: nothing left to take", plain lines for the two jargon cards). Still eight cards. `rt-nr3-06` |
| 9 | Slows | FIXED | **VERIFIED.** A sentence first: amount a year, years, total, tax with and without, and whether it helps. All three households get real numbers. `rt-nr3-04`, `rt-rc1-05`, `rt-hi2-05` |
| 10 | Slows | FIXED by 1 | **VERIFIED** as far as checked: the couple before the tax taps now see $32,954 at 73 rising to $55,670 (was $18,808 falling). I did not re-run the after-taps pair |
| 11 | Slows | FIXED in part | **PARTLY.** Tile now reads "Federal marginal rate ... before state and city". Left: the couple still see 10% and "room $24,800" with taxable income $0. `rt-rc2-01` |
| 12 | Slows | FIXED | **VERIFIED.** One card "2026 and 2027", "Nothing the plan knows changes in 2027", "Also in 2026 and 2027". `rt-rc2-01`, `rt-hi1-01` |
| 13 | Slows | FIXED | **VERIFIED.** The line about state tax and pay before tax is there. `rt-hi1-01` |
| 14 | Slows | FIXED in part | **PARTLY.** No pay stub button or "$0 from your pay" for the couple; their three lines are first in the drawer. Left: pension still counted as Social Security until split. `rt-rc2-01`, `rt-rc2-02` |
| 15 | Slows | FIXED | **VERIFIED.** Axis reaches $1.8M and the line is whole. `rt-charts` |
| 16 | Slows | LEFT (another fixer) | Gone: no "null" on the question screen now. `rt-nr5-05` |
| 17 | Slows | NOT A BUG, with a question | **I do not agree, from the person's side.** A 61-year-old reads "Mortgage paid off Dec 2056" as a fact about her loan. Say the payment is assumed, or ask for it |
| 18 | Slows | FIXED (name clash LEFT) | **VERIFIED.** A line under every row, Random markets in the list, Back on Charts. `rt-nr1-01` |
| 19 | Slows | FIXED in part | **PARTLY.** "Lean FI" and the others open a plain explanation. Left: four names for the cushion. `rt-nr5-03` |
| 20 | Slows | LEFT | Not re-tested |
| 21 | Polish | LEFT | Not re-tested |
| 22 | Polish | NOT A BUG now | **Agree.** The sheet closed when I tapped a chip elsewhere. `rt-nr5-04` |
| 23 | Polish | FIXED | **VERIFIED.** Chart at 1280 is a sensible size. `rt-nr6-01-view` |
| 24 | Polish | FIXED | **VERIFIED.** "Food, getting around, fun $9,300" shows in full. `rt-charts` |
| 25, 26, 28, 29 | Polish | LEFT | Not re-tested (29 still happens: my full-page screenshot at 1280 reset Random markets again) |
| 27 | Polish | FIXED in part | **PARTLY.** "Top up your Roth IRA for 2026: $8,600." The match tip is left |
| 30 | Polish | FIXED by 3 | **VERIFIED.** "When to start Social Security" is not shown to the couple. `rt-rc1-01` |

On the part of 7 called NOT A BUG ("42 of 120" stays): fair, those are real stretches, counted.

## Tasks, before and after

Before: 2 done, 9 with trouble, 4 failed. **After: 13 done, 2 with trouble, 0 failed.**

| Task | Before | After | Think-aloud now |
|---|---|---|---|
| A1 Dana: enough if I stop at 66? | Failed | Done | I see "66 (you said)", tap it: 124 of 124. That is my answer |
| A2 Count my Social Security | Failed | Done | It is counted from the start; the card at the top says only tax is missing, two taps, done in place |
| A3 Bracket and room | Done | Done | |
| A4 Bad-luck test and the one change | Failed | Done | 100 of 100; "No change is needed" |
| A5 What must come out later | Trouble | Done | $43,638 at 75, rising |
| B1 Couple: will it last? | Failed | Done | Starts from our $810,000 and what comes in. 126 of 126 |
| B2 Tax this year and room | Trouble | Trouble | Better copy, but "10% on your next dollar" with $0 taxable, and our pension is still called Social Security |
| B3 Required withdrawals | Trouble | Done | |
| B4 Roth conversions | Trouble | Done | "$98,753 a year for 8 years ... leaves more at 95", with the tax both ways |
| B5 One page | Done | Done | |
| C1 Marginal rate, state and city | Trouble | Done | The tile says federal, before state and city |
| C2 When can we stop, will it last? | Trouble | Trouble | 54 of 100 in random markets against the history page, from two starting amounts. The sentence explains it; I still have two answers |
| C3 One change | Trouble | Done | "Stop work at 60 in place of 55." Believable |
| C4 Conversions | Trouble | Done | A plain "does not help this plan", with numbers |
| C5 Charts | Trouble | Done | |

## New findings

**N1. Slows. Choices on After work stops do not carry to Random markets (except the stop age).** (`#/later` to
`#/markets`, 390, near-retired.) Tap "Count none of it" under Social Security: After work stops drops to
"42 of 120". Tap "Try random markets": "99 of 100 work", Social Security still counted, and no chip there to
change it. The link says "the same question". Expected: the same choices, or a line saying which ones Random
markets ignores. `rt-nr4-01`, `rt-nr4-02`.

**N2. Polish. Couple's replay chart: label and axis disagree.** "Age 95: $3.9M middle" while the top line of the
chart is $3.2M and the line ends on it. `rt-rc1-01-top.png`.

Nothing else broke on the screens visited.
