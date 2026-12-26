# My money: re-test

Same households, same widths, same steps as the first run (freelancer at 390, job change at 1280, variable at 390,
then the automatic sweep of all 8 routes x 3 households). Screenshots: `shots2/`. Scripts: `driver2.cjs` (own
server from `serve()`, free ports), `helpers2.js`, `run2.sh`, `steps2.log`, `sweep2.js`. Both of my driver
processes are stopped. No repository file was changed.

Of the 22 findings marked FIXED or fixed in part: VERIFIED 14, PARTLY 8, STILL THERE 0.
Console errors, page errors, sideways scroll, red, em dashes, NaN / null / undefined: none on any page.

## Findings

| # | Severity | FIXES.md said | I saw |
|---|---|---|---|
| 1 | Blocks | FIXED (no commission line) | VERIFIED. Freelancer: one card, "This page is for a paycheck from an employer", no stub, no refund (`f-04-paycheck.png`). Tax view has no "taken from your pay" and no owed line; total tax $14,212 sits with Today's "set aside 24%" (`f-06-taxview-set.png`). Variable: "Is every paycheck the same?" opens on "It changes", box reads "Gross pay of a usual paycheck", the year carries a Guess pill and one line why (`v-03-pc-stub.png`). No commission line, as said. See new finding 27. |
| 2 | Blocks | FIXED | VERIFIED. "Not a whole year of this paycheck?", "How many more paychecks will you get this year?", "This job, so far this year", "A job you left this year", an "i" on every box, a line saying which stub column to copy (`j-05-midyear-all.png`). With the job left typed in, the year goes from $3,636 back to $431 to pay. |
| 3 | Blocks | FIXED | VERIFIED. Box 12 $3,744, Box 17 $2,990, Box 19 $1,846 against $57,096 of wages, marked "estimate"; "For this job only. The job you left sends its own W-2." (`j-07-year-full.png`). |
| 4 | Blocks | FIXED by the Today fixer | VERIFIED at 1280 and 390: no "null" (`j-10-gross-q.png`). |
| 5 | Slows | FIXED by the Today fixer | PARTLY. On pages with the menu the note now sits in its own strip above the menu bar with its full text and covers no button (`j-11-life-goal.png`, `v-03-pc-stub.png`). Left: it still never goes away (there after 40 s) and still follows to other pages ("Undo: Changed: State tax rate" on What you owe, `f-07-owe.png`). On the question screens at 390 it still floats, cut to "Undo: Added 1 ac...", over the "+ Crypto" and "+ Something else" chips (`f-12-have-added.png`). |
| 6 | Slows | FIXED | VERIFIED. "Your pay from work. A typical month, before the tax you set aside" (`f-03-in-after-next.png`). |
| 7 | Slows | FIXED | VERIFIED. "Your year shows here once the boxes below are in. Still needed: ..." until the set is complete; no number, no W-2 (`j-06-year-partial.png`). |
| 8 | Slows | FIXED in part | PARTLY, as said. "Your plan counts $3,400 a paycheck. Use $3,000" works and Money in then says $3,000 (`j-03-pc-compare.png`, `j-09-in.png`). Left: Money in > Taxes still says pay before tax $117,299 against $124,800 on My paycheck. |
| 9 | Slows | FIXED | PARTLY. Change on Money in, the slow month, "Add or change a debt" and "Add or change an account" all land back on their own page. Left: "Add my real pay before tax" (Money in > Taxes) still opens with from=plan and lands on Today. |
| 10 | Slows | FIXED | VERIFIED. Box 2 is $16,642.60 (26 x the stub's $640.10), the year says $350 back, and the fold says so. |
| 11 | Slows | FIXED | VERIFIED. "The lines marked above add up to the difference." |
| 12 | Slows | FIXED | VERIFIED. "A slow month ... Not added to the total", with Change, for freelancer and variable (`v-05-in.png`). |
| 13 | Slows | (a) NOT A BUG, (b) FIXED, (c) FIXED, (d) LEFT | (a) Agree: at the same state Today and What you owe both said May 2029. (b) VERIFIED: "What you have ($25,200) minus what you owe". (c) VERIFIED: "Debt minimums. On top of the total above". (d) Left, not re-tested. |
| 14 | Slows | FIXED in part | PARTLY, as said. What you owe: "heavy debt", "little e (your first $1,000 or so of savings)", each a tappable term (`f-07-owe.png`). The other words are left. |
| 15 | Slows | LEFT | Still there (no SEP IRA; "Something else" is filed under Investments). |
| 16 | Slows | FIXED in part | PARTLY, as said. "No amounts yet" is gone when a card has an amount. The four pills and "Bank not picked yet" remain. |
| 17 | Slows | LEFT | Still there. |
| 18 | Polish | FIXED | VERIFIED. A plain block with sentence text (`f-14-gather.png`). |
| 19 | Polish | FIXED in part | PARTLY, as said. The Guess account is now on the to-do side. "Your health plan summary" is still counted in. |
| 20 | Polish | FIXED | VERIFIED. "3%: $144, 5%: $240, 6%: $288, 10%: $480" lead the row (`j-02-401k.png`). |
| 21 | Polish | FIXED in part | PARTLY, as said. "Remove this line" is there. No "Other, before tax". |
| 22 | Polish | LEFT | Still there. |
| 23 | Polish | FIXED | VERIFIED. The tapped amount shows in the box; "Same as here" saves as Exact. |
| 24 | Polish | FIXED | VERIFIED. An "i" on every box; "Box 12, code D: 401(k), before tax". See new finding 28. |
| 25 | Polish | LEFT | Still there. |
| 26 | Polish | FIXED in part | PARTLY, as said. "About even: nothing to pay and nothing back"; the Tax view names "the paychecks still to come, plus the year so far"; Back buttons on all five pages. The My money list still opens with "On a call: what to ask next". |

## Tasks

| Task | Before | Now | Think-aloud |
|---|---|---|---|
| F1 income right, fix it | with trouble | done | The label now says before tax, the slow month is there, Next brings her back to Money in. |
| F2 what does My paycheck do for me, how much tax | failed | with trouble | The card tells her plainly this page is not hers and sends her to the Tax view; the numbers agree with Today. Then the Tax view sends her back (finding 27). |
| F3 update the card balance | with trouble | done | Back on What you owe with the new balance; "heavy debt" and "little e" can be tapped. |
| F4 add a SEP IRA | with trouble | with trouble | Still no such kind; the note still covers chips on this screen. |
| F5 what papers | with trouble | done | The fold reads as a sentence; a guessed balance is no longer "in". |
| J1 rebuild and compare | with trouble | done | 6% is one tap, the real stub drives the year, the net pay reason is right, one tap moves the plan to $3,000. |
| J2 changed jobs: refund or owe | failed | done | He can read every box, the job he left has its own group, and the answer ($431 to pay) only shows once the set is in. |
| J3 W-2 boxes | with trouble | done | Every box explained; state and city boxes are year numbers. |
| J4 Money in uses the new pay | with trouble | with trouble | Take-home matches after "Use $3,000"; the Taxes fold still shows another pay before tax. |
| J5 add a home goal | done | done | The button is clear of the note now. |
| V1 paycheck with commission | failed | with trouble | She can say it changes and enter a usual paycheck; the year is honestly marked Guess. Still one number, no commission line. |
| V2 enough tax coming out | with trouble | done | "About even", and the line under it points her to the year-to-date boxes. |
| V3 typical and slow month | with trouble | done | Both rows on Money in, each with Change, each returns to Money in. |
| V4 which debt first | done | done | |

Before: done 2, with trouble 9, failed 3. Now: done 10, with trouble 4, failed 0.

## New findings

27. Slows the person. Tax view, freelancer, 390. The card says "Gross pay is worked back from your take-home. Add a
    pay stub to make it exact" with a button "Make it exact with a pay stub", and the page ends with "Open My
    paycheck". Both open the card that says My paycheck is not for her and sends her back to the Tax view: a loop.
    Her number was also entered as before tax, not take-home. Shots: `f-06-taxview-set.png`, `f-15-taxview-loop.png`.

28. Polish. My paycheck, W-2 list. At 390 the new "i" drops alone onto a second line under "Box 1: Wages, tips,
    other pay" and "Box 3"; at 1280 the rows are about twice as tall as before and the amount sits above the
    label's line. Shots: `v-03-pc-stub.png`, `j-07-year-full.png`.
