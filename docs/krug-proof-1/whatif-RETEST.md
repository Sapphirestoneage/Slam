# What if area: re-test of the fixes (branch beta, commit f6cc7896)

Same households, same widths, same scripts (`daemon.cjs`, `x.sh`, `sweep.js`; the sweep's group-name pattern was updated
for the new "11 to try" labels). New screenshots are in `shots/` with names starting `r` (`rhb390-`, `rhb1280-`,
`rsp390-`, `rst390-`, `rsp1280s-`, `rst390s-`). Nothing in the repository was changed.

Sweep after the fixes: 49 screens for single-parent at 1280 and 47 for student at 390. No console error, no page error,
no sideways scroll, no NaN / undefined / null, no em dash, no verdict word. No red seen.
Not covered, as before: 1440 wide, the light theme. Links that open a new tab were checked by their `target`, not clicked.

Counts for the 27 findings FIXES.md calls fixed or fixed in part: **16 VERIFIED, 11 PARTLY, 0 STILL THERE.**
The 3 it calls LEFT (12, 22, 25) are still there.

## 1. Finding by finding

| # | Severity | FIXES.md said | What I saw |
| --- | --- | --- | --- |
| 1 | Blocks | FIXED | **VERIFIED.** Student, 390: "Still missing: how you file, and where you pay state tax" with a button "Answer in My paycheck". Two taps there, Back returns to the loans page with the answer showing. `rst390-01-loans.png`, `rst390-04-loans-after.png` |
| 2 | Blocks | LEFT, made honest | **PARTLY.** The page now says "A checklist, not a calculator". "Add it as a goal" opens the goal form with The kids' tuition picked. Left: no monthly amount until the goal is added to the real plan ($60,000 in 5 years gave "$1,060 a month" only after Add this goal), and When stops at "About 5 years". `rsp390-06-tuition-open.png`, `rsp390-07-tuition-goal.png`, `rsp390-09-tuition-goal-added.png` |
| 3 | Slows | FIXED | **VERIFIED.** Three columns at 390 and 1280; the student's negative amounts read cleanly. `rhb390-03-whatif-moved.png`, `rst390-05-whatif-earn.png`, `rhb1280-06-whatif-bottom.png` |
| 4 | Slows | FIXED | **VERIFIED.** The line above Keep this says what it will change; with nothing moved it says "Nothing to keep yet". After Keep: toast repeats it, Undo put 65 back and removed the to-do. Hub line reworded. `rhb390-03-whatif-moved.png`, `rhb390-04-keep.png`, `rhb390-05-undo.png` |
| 5 | Slows | FIXED | **VERIFIED.** Moving the age to 47 changes a row at once ("Age 47: $3,476 a month"); the slider and the row have different names. |
| 6 | Slows | FIXED (one bug, the rest labels) | **PARTLY.** Verified: 46 on both screens for the home-buyer, 63 on both for the student, "Age 65 (the age you picked)", "FI number, the everyday part only". Left: The second engine still tells the single parent "1 of 4 numbers agree". `rsp390-13-deck-engine2.png` |
| 7 | Slows | FIXED | **VERIFIED.** Row is "A place of your own, from your plan $3,600"; cash line counts the $100,000 from others; $600,000 at 20% gives 13.9. Left as said: no own price, rent or down payment in dollars. `rhb390-07-rentbuy600.png`, `rhb1280-03-rentbuy.png` |
| 8 | Slows | FIXED | **PARTLY.** Verified: a sentence under each hub line, "Big decisions", page titles match. Left: Big decisions and Calculators still open the same 54 entries. `rhb390-01-try.png`, `rhb390-06-big.png` |
| 9 | Slows | FIXED in words, ranking LEFT | **PARTLY.** The result now opens with the person's own taps and has two next steps (the first opens Change one thing). Left: the list still puts Home (tapped 2) above Fun (tapped 5). `rhb390-13-joy.png` |
| 10 | Slows | FIXED in part | **PARTLY.** Verified by tapping: little e opens a plain explanation; FI, IBR, RAP, Price-to-rent ratio, take-home are tappable. Left: PMI inside Show the math, Withdrawal rate on Quick sliders, 5/24, "Life premises", "Gates to big e" in the list. `rsp390-15-term-little-e.png` |
| 11 | Slows | FIXED; "age 88 to 89" NOT A BUG | **VERIFIED** for the words ("about the same"; student: "No pay from work is in your plan today, so this would be the first"). On NOT A BUG: I do not agree from the person's side. More money beside a later age still reads backwards, and the new FI-number line does not say why the age moved. `rsp390-01-side.png`, `rst390-06-sim-side.png` |
| 12 | Slows | LEFT | **Still there.** The pill stayed over Card vault, Joy and Change one thing ("Undo: Tried in Sim 1", "Undo: Changed: State for taxes"). Verified from this area: no pill on Big decisions, and Keep this has its own toast with Undo. `rhb390-12-cards.png`, `rst390-05-whatif-earn.png` |
| 13 | Slows | FIXED | **VERIFIED.** Keep and Discard land on the What if hub; Joy's back is "What if"; Sim 1 stays on the calculator; a simulator's Back returns to the list it came from. `rhb390-10-afford-sim1.png` |
| 14 | Slows | FIXED | **PARTLY.** Verified: stays on the page, toast with Undo, "In your real plan now, under Life ahead", and Remove works there. Left: the Calculators page is still headed "Nothing here changes your plan." `rsp390-02-side-use.png`, `rsp390-03-goals-after.png`, `rsp390-04-calc.png` |
| 15 | Slows | FIXED in part | **PARTLY**, as said. Verified: one reason at the top when every card is "Not yet", a line on what "Could fit" means, "offer less fee", dates as "Nov 15, 2026". Left: fee cards "Could fit" for the student, nowhere to answer "Count yours", three Southwest cards first. `rsp390-10-cards.png`, `rhb390-12-cards.png` |
| 16 | Slows | FIXED | **VERIFIED.** Pay chips; at $45,000 the three plans show $195, $176 and $150 a month. `rst390-04-loans-after.png` |
| 17 | Slows | FIXED | **VERIFIED.** "age 46, 5 months later" and a line on why the FI number moved. `rhb390-11-sim1.png` |
| 18 | Slows | FIXED | **VERIFIED.** "Where it comes from: $1,200 from cash, $4,920 still to find". `rst390-07-sim-break.png` |
| 19 | Slows | FIXED | **VERIFIED.** Opens on 5.0% for her 5.5%: "$198 to $191", "$428 less in interest". `rst390-08-sim-refi.png` |
| 20 | Polish | FIXED | **VERIFIED.** Show the math stayed open after a chip tap. |
| 21 | Polish | FIXED | **VERIFIED.** Two lines. |
| 22 | Polish | LEFT | Still there. |
| 23 | Polish | FIXED in part | **PARTLY**, as said. "11 to try" and single-card pages open themselves. Left: the list is not trimmed to the person. `rsp390-11-deck-csp.png` |
| 24 | Polish | FIXED in part | **PARTLY**, as said. Both older-SLAM links carry `target="_blank"`. |
| 25 | Polish | LEFT | Still there. `rhb1280-04-events-kid.png` |
| 26 | Polish | FIXED in part | **PARTLY**, as said. "1 of 5 done", the down payment card ticks itself. The no-debt card does not. `rhb390-09-gates.png` |
| 27 | Polish | FIXED | **VERIFIED.** New sentence shows; the three $0 rows still sit under it. `rst390-09-sim-fees.png` |
| 28 | Polish | FIXED | **VERIFIED.** Side menu at 1280, buttons in the page, the fold arrow turns. `rhb1280-01-whatif.png`, `rhb1280-07-quick-top.png` |
| 29 | Polish | FIXED in part | **PARTLY**, as said. No hours of work for the student. Left: buckets at 103%, card check at $1,950. `rst390-11-joy.png` |
| 30 | Polish | FIXED | **VERIFIED.** One "Add a file". |

## 2. Tasks, before and after

Before: 3 done, 11 with trouble, 1 failed. **After: 11 done, 4 with trouble, 0 failed.**

| Household | Task | Before | After | Think-aloud now |
| --- | --- | --- | --- | --- |
| Home-buyer | Buying a $600,000 place next to renting | Trouble | Done | The hub tells her Big decisions has rent or buy. The result uses her $3,600 and the family's $100,000. |
| Home-buyer | Spend $350 less a month | Trouble | Done | Columns read at a glance; the line above Keep this tells her what it does. |
| Home-buyer | Spend $25,000 once | Trouble | Done | Tapped little e to learn it. Sim 1 kept her on the page. |
| Home-buyer | Which card suits my spending | Trouble | Trouble | Title matches now and "Could fit" is explained. Still three Southwest cards first, and "Count yours" has nowhere to go. |
| Home-buyer | Is my fun money worth it | Trouble | Done | The first sentence says Fun brings the most joy. The list under it still ranks it fourth, but says why. |
| Single parent | Lose my job | Done | Done | |
| Single parent | Card or 401(k), which debt first | Done | Done | |
| Single parent | A side job | Trouble | Trouble | Words agree with the numbers and Use this in my plan says where it went. "Age 88 to age 89" still stops her. |
| Single parent | Monthly amount for the kid's college | Failed | Trouble | Honest page, goal form opens ready. She gets $1,060 a month only after adding the goal to her real plan, and cannot pick more than 5 years. |
| Single parent | Is there a card that helps | Trouble | Done | The reason is the first thing on the page. |
| Student | Loan cost after school | Trouble | Done | Button to the two missing answers, pay chips for after school. |
| Student | Earn $500 more a month | Trouble | Done | |
| Student | A $1,000 laptop | Done | Done | |
| Student | Should I get a card | Trouble | Trouble | Fee travel cards still "Could fit" with no pay. |
| Student | Does my spending bring joy | Trouble | Done | No made-up hours of work. |

## 3. New findings (all Polish; none blocks or slows)

- N1. Stop working earlier or later, home-buyer, 1280: all five rows read "today's pace gets you there", so there is
  nothing to compare. (`#/sims/stop`, text checked, no screenshot kept.)
- N2. Card vault at 390: three paragraphs now sit above the bank chips, so the first card starts about 600px down.
  `rhb390-12-cards.png`
- N3. Change one thing and Quick sliders remember the sliders after a reload ($350 and age 50 came back), so a person
  returning meets a half-set what-if. `rhb1280-06-whatif-bottom.png`, `rhb1280-07-quick-top.png`
