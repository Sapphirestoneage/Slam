# My money: think-aloud test report

Tester area: `#/money`, `#/in`, `#/paycheck`, `#/out`, `#/owe`, `#/have`, `#/life`, `#/gather` (not `#/docs`).
Widths: 390x844 and 1280x800. Branch beta. No repository file was changed.
Screenshots: `/tmp/claude-0/s/858274643774/scratchpad/krug/money/shots/`.
Scripts (kept for the re-test): `driver.cjs` (a browser that stays open, port 8922 for the app, 8923 for commands),
`helpers.js` (load once after start), `run.sh` (send a step), `steps.log` (every step I ran, in order), `sweep.js`
(all 8 routes x 3 households, automatic checks).

Tasks: 14. Done 2. Done with trouble 9. Failed 3.
Findings: 26. Blocks the task 4. Slows the person 13. Polish 9.
Console errors and page errors: none on any page. Sideways scroll: none on any page at either width.

## 1. Households and tasks

### Freelancer ("Mara", 34, self-employed, uneven pay, buys her own health cover). Mostly at 390.

F1. "My income jumps around. Does it have my income right, and can I fix it?" Done with trouble.
- Money in opens with "$4,900 after tax" on top and "Your paycheck, a typical month, after tax, $6,200" right under
  it. Two after-tax numbers that disagree. Show the math explains it ($6,200 less $1,300 for taxes), so the $6,200
  is before tax and the label is wrong (finding 6). "Paycheck" is not her word.
- Change opens a good question (tap the closest, or type, Guess / Close / Exact). After Next she is on Today, not
  back on Money in, and has to find her way back to see the new number (finding 9).
- Her slow month ($3,100) is nowhere on Money in (finding 12).

F2. "I do not get a paycheck. What does My paycheck do for me, and how much tax should I put aside?" Failed.
- The page only speaks W-2: how often you are paid (no "it varies"), W-4, Social Security at 6.2%, "what your W-2
  would show". There is no "I work for myself" way in or out (finding 1).
- She plays along (once a month, $5,800, single, another state). Result: "About $2,066 back as a refund".
- She taps "See the year as a tax form": the same year now says "Amount you owe $7,768". Today says to move $1,200
  to $1,400 a month aside for taxes. Three answers. She gives up (finding 1).

F3. "My card is down to $2,900. Update it and tell me when it is gone." Done with trouble.
- What you owe is clear at first glance. "heavy" and "once little e is full" in Show the math mean nothing to her
  (finding 14). Today said "paid off by Nov 2027", this page said "gone May 2029" (finding 13).
- "Add or change a debt" leaves My money for a question screen with four status pills and the line "No amounts yet"
  under a card that shows $3,200 (finding 16). Edit is a 37x21 word in the corner.
- After Done she is dropped on Today again (finding 9). The lower balance moved the payoff later (Jan 2029), with
  no reason given on the screen.

F4. "I opened a SEP IRA with $2,000. Add it." Done with trouble.
- No SEP IRA or solo 401(k) in the kinds. She takes "Something else", which is then filed under Investments, not
  Retirement (finding 15). Two notes ("Added 1 account", "Undo: Added 1 ac...") sit on top of the Done button
  (finding 5).

F5. "What papers do I need?" Done with trouble.
- The list is short and clear. Opening "Where to find it" on the phone squeezes the label into four lines beside
  all-capitals body text (finding 18). The Roth IRA statement and the "Something else ($2,000, Guess)" statement
  are already counted as "in" though she gave nothing (finding 19).

### Job change ("Dan", 33, changed jobs in July with a raise, New York City). Mostly at 1280.

J1. "Rebuild my new paycheck and check it against my real stub." Done with trouble.
- Pay frequency was already set from his plan. Typing $4,800, Single, New York City gives a full stub at once. This
  is the best moment in the area.
- 401(k) takes dollars only; he knows his as 6% (finding 20). A line cannot be removed once added (finding 21).
- Compare is one tall column of eight boxes in the left third of a wide screen, with the rebuilt stub scrolled out
  of view (finding 22). "Same as here" marks the line as Guess and leaves the box showing 0 (finding 23).
- His stub's net is $21 lower because federal and state are $13 and $8 higher. The advice under Net pay says a line
  may be missing and to add "Other, after tax", which is wrong here (finding 11).
- The real stub he typed does not change the year: it still says "About $0 to pay" (finding 10).

J2. "I changed jobs in July. Will I get money back or owe?" Failed.
- "This job started during the year" opens five boxes with labels he cannot parse: "Paychecks still to come this
  year", "Pay before tax so far this year, from before those", "Of that, the pay income tax was taken from". No
  help, no "i". Nothing asks about the job he left (finding 2).
- While he fills them in the headline goes: $994 back, then $4,565 to pay, then $3,623 back (finding 7).
- The W-2 list then shows $57,096 of state wages with $221.98 of state tax, and Box 12 code D of $288: one
  paycheck's worth against a year's pay (finding 3).
- The final answer ($3,623 back) leaves out half his year. A person who changed jobs usually owes.

J3. "Show me what my W-2 will say." Done with trouble.
- The boxes are there and add up (Box 1 = pay less 401(k) and health, Box 3 = pay less health). "Box 12, code D"
  has no plain words and no box has an "i" (finding 24).

J4. "Is Money in using my new pay?" Done with trouble.
- Money in still says $3,400 a paycheck after tax; My paycheck says $3,021 and his stub says $3,000. Under Taxes,
  Money in says "Pay before tax (estimated) $134,995" and federal tax $19,866; My paycheck says $124,800 and
  $16,292. It offers "Add my real pay before tax", which he already typed, marked Exact (finding 8). That button
  opens a question page with the word "null" printed at the top left (finding 4).

J5. "Add a goal: a home, about $60,000, in 3 years." Done.
- Three taps and Add. The timeline shows Can Oct 2028 and Want Dec 2029 side by side. Clear. The undo note covered
  the "Add this goal" button until he scrolled (finding 5). No way to type his own amount (finding 25).

### Variable pay ("Priya", 29, base plus commission). At 390, plus the 1280 sweep.

V1. "Rebuild a paycheck with my base and my commission." Failed.
- One gross number, the same every period. No commission, bonus or overtime line, no "it changes". Her plan says
  her pay varies and the page does not know (finding 1). She enters the base only and knows the year is wrong.

V2. "Is enough tax coming out?" Done with trouble.
- "About $0 back as a refund" reads oddly (finding 26). The only place to give year-to-date numbers from her stub
  is titled "This job started during the year", so she never opens it (finding 2).

V3. "Set my typical month and my slow month." Done with trouble.
- Typical month: fine. Slow month: not on Money in. On Goals and life, at the very bottom, a card "Income that
  varies" does the sum (finding 12).
- Money in > Taxes says pay before tax $74,865; she just entered $60,000 a year in My paycheck (finding 8).

V4. "Which debt first, and when is each gone?" Done.
- Card May 2027, car Jan 2028, in order. Good. "heavy" on an 8.9% car loan and "little e" slow her (finding 14).

## 2. Findings, most serious first

1. Blocks the task. My paycheck, 390 and 1280, freelancer and variable.
   The page has one model: a W-2 job with the same gross every period. A self-employed person gets a W-2 stub with
   6.2% Social Security and "About $2,066 back as a refund"; one tap away, Tax view says "Amount you owe $7,768"
   for the same year (it counts self-employment tax but still subtracts $6,482 "taken from your pay" that nobody
   takes); Today says "Nobody takes tax out of this pay for you", set $1,200 aside. For variable pay there is no
   commission or bonus line and no "it varies". Expected: the page to know what the plan knows (self-employed,
   pay varies) and either show the self-employed version or say plainly this page is for a job with a pay stub.
   Shots: `f390-08-paycheck.png`, `f390-12-pc-math.png`, `f390-13-taxform.png`, `v390-01-pc-vp.png`.

2. Blocks the task. My paycheck, "This job started during the year", both widths, job change and variable.
   Labels cannot be read the first time: "Paychecks still to come this year", "Pay before tax so far this year,
   from before those", "Of that, the pay income tax was taken from", "Of that, the pay Social Security was taken
   from". No help line, no "i", no example from a stub. Nothing asks about pay and tax from the job he left, so
   the year (and the refund) leaves it out. The same section is the only home for year-to-date numbers, which a
   variable earner needs, under a title that does not apply to her. Expected: "When did you start?" or "Copy the
   year-to-date line from your stub", and a second job.
   Shots: `j1280-11-pc-midyear-vp.png`, `v390-06-midyear.png`.

3. Blocks the task. My paycheck, "What your W-2 would show" after the mid-year boxes, 1280.
   Wages are for the year so far but several boxes are for one paycheck: Box 16 state wages $57,096 with Box 17
   state tax $221.98, Box 19 local tax $142.02, Box 12 code D $288.00. There is no box to enter state tax or
   401(k) so far. Expected: a W-2 a person could hold next to the real one.
   Shot: `j1280-14-midyear-vp.png`.

4. Blocks the task (a visible defect). Question "What is your pay for a year, before anything comes out?"
   (`#/q/gross`), reached from Money in > Taxes > "Add my real pay before tax", 390 and 1280.
   The word "null" is printed at the top left of the page, where other questions show the progress steps.
   Shot: `j1280-24-gross-null.png`.

5. Slows the person. Every page, both widths.
   The "Undo: ..." note never goes away (still there after 50 seconds, and it follows the person to other pages:
   "Undo: Changed: State for taxes" was still showing on Goals and life). It sits on top of content and buttons:
   "Add this goal", "Done with this one", "Add 1 account", "Back to my plan", stub lines. At 390 its text is cut
   to "Undo: Changed: ..." so it does not say what it would undo. A second note ("Added 1 account", "Goal added")
   stacks above it. Expected: gone after a few seconds, never over a button, full text.
   Shots: `j1280-21-life-addgoal-vp.png`, `f390-28-have-added.png`, `f390-17-owe.png`, `v390-01-pc-vp.png`.

6. Slows the person. Money in, 390 and 1280, freelancer.
   The row says "Your paycheck, a typical month, after tax, $6,200" under a total of "$4,900 after tax". The
   $6,200 is before tax (Show the math: "$6,200 a month, less $1,300 to set aside for taxes").
   Shot: `f390-03-in-math.png`.

7. Slows the person. My paycheck, year card, both widths.
   The headline is worked out from half-filled boxes: with only "1 paycheck to come" typed it says "$994 back",
   after the next box "$4,565 to pay with your return", after the last "$3,623 back". Expected: wait until the
   set is in, or say what is still missing. Shots: `j1280-12-midyear-1.png`, `j1280-13-midyear-2.png`.

8. Slows the person. Money in > Taxes against My paycheck, both widths, job change and variable.
   Two pages of My money show different pay and tax for the same person. Job change: $134,995 and $19,866 federal
   on Money in; $124,800 and $16,292 on My paycheck (typed, marked Exact). Variable: $74,865 against $60,000.
   Money in still uses the old take-home ($3,400) after the paycheck was rebuilt at $3,021. Nothing offers to use
   the rebuilt numbers. Shots: `j1280-18-in-taxes.png`, `j1280-10-pc-compare-done.png`, `v390-07-in.png`.

9. Slows the person. Change on Money in, Money out, "Add or change a debt", "Add or change an account", 390.
   After Next or "Done, next" the person lands on Today, not on the My money page they came from. The link at the
   bottom says "Back to my plan". Shots: `f390-06-in-after-next.png`, `f390-22-owe-after-next.png`.

10. Slows the person. My paycheck, Compare with your real stub, 1280.
    The real stub numbers change nothing above or below: the year and Box 2 still use the rebuilt $626.62 after he
    typed $640.10 from his stub. Expected: "your stub" to win, or a line saying it is only a check.
    Shot: `j1280-10-pc-compare-done.png`.

11. Slows the person. Same screen. Net pay "Look at this": "It may have a line that is not here yet: add it under
    Other, after tax", when the $21 gap is exactly the two tax lines already flagged above it.
    Shot: `j1280-10-pc-compare-done.png`.

12. Slows the person. Money in, variable and freelancer. The slow month is not shown and cannot be changed there.
    The only place that uses it is a card at the bottom of Goals and life ("Short about $1,246 in a slow month").
    Shots: `v390-07-in.png`, `sweep-freelancer-1280-life.png`.

13. Slows the person. Numbers that disagree between screens, freelancer.
    Today "Credit card paid off by Nov 2027" against What you owe "gone May 2029" at the same moment
    (`f390-06-in-after-next.png`, `f390-17-owe.png`). My money row "What you have $25,200" against the page's
    headline "Net worth $22,300" (`f390-01-money.png`, `f390-24-have.png`). Money out headline "$4,250" above
    rows that add up to $4,337, because Debt minimums is in the list and not in the total (`f390-33-out.png`).
    Goals and life: "Net worth reaches $100,000" in 2038 but "$81,438 invested" not until 2073, and three
    milestones all on "Mar 2073, age 80" (`sweep-freelancer-1280-life.png`).

14. Slows the person. Words nobody was taught, across the area: "heavy" (on a debt row), "once little e is full",
    "Big e", "Coast FI", "Quiet Quitting FI", "FI", "See the gates for this goal", "Pre-tax leans ahead", "Gut" and
    "pass by pass". None has an "i". Shots: `f390-18-owe-math.png`, `sweep-freelancer-1280-life.png`,
    `f390-33-out.png`, `v390-07-in.png`.

15. Slows the person. What you have > add an account, 390, freelancer. No SEP IRA or solo 401(k). "Something else"
    is filed under Investments. The name box is hidden under "More". Shots: `f390-26-have-more.png`,
    `f390-31-have-final.png`.

16. Slows the person. "What do you owe?" and "Where is your money?" question screens, 390. Four status pills
    ("1 of 1 ready", "0 fully complete", "1 with details left", "1 using it"), a heading "Bank not picked yet",
    and "No amounts yet. Those come after a few more taps." under cards that show amounts.
    Shot: `f390-19-owe-change.png`.

17. Slows the person. Money in, both widths. A fold named "Taxes" holds a tax table, a pre-tax or Roth verdict and
    a four-step "where the next dollar of investing goes" list. None of it is money coming in.
    Shot: `v390-07-in.png`.

18. Polish. What to gather, 390. Opening "Where to find it" breaks the label into "WHERE / TO / FIND / IT" beside
    body text set in all capitals inside a pill. Shot: `f390-37-gather-in.png`.

19. Polish. What to gather, both widths. Items are counted as "in" that the person never gave: an account
    statement for a balance marked Guess, "Your health plan summary". The "In" list has no way to take one back.
    Shot: `f390-37-gather-in.png`.

20. Polish. My paycheck, 401(k) line. Dollars only; most people know it as a percent. The chips stop at $400.
    Shot: `j1280-06-pc-401k-vp.png`.

21. Polish. My paycheck, lines taken out. No way to remove a line once added, and no "Other, before tax".
    Shot: `j1280-07-pc-lines-vp.png`.

22. Polish. My paycheck, Compare, 1280. Eight label, chip and box groups stacked in the left third of the screen;
    the rebuilt number is not beside the box. Shot: `j1280-08-pc-compare-vp.png`.

23. Polish. Every chip-or-type box (gross pay, compare lines, balances). Tapping a chip leaves the box showing "0"
    and marks the number "Guess", even for "Same as here" on a stub line. Shots: `j1280-10-pc-compare-done.png`,
    `v390-01-pc-vp.png`, `f390-30a-after-chip.png`.

24. Polish. My paycheck, W-2 list. "Box 12, code D" has no plain words. No W-2 box and no stub line has an "i"
    (Tax view has one on every line). Shot: `j1280-14-midyear-vp.png`.

25. Polish. Goals and life, Add a goal. Amount and date are chips only: no box for an own amount, no Guess / Close
    / Exact. Road view shows nine numbered circles with no names. Shots: `j1280-21-life-addgoal-vp.png`,
    `j390-life-road.png`.

26. Polish. Copy. "About $0 back as a refund" and "About $0 to pay with your return" for an even year. Tax view
    says "From your pay stub: a year of this paycheck" when the year is one paycheck plus the year so far. My
    money lists "On a call: what to ask next", which is the adviser's page, first. What you owe, What you have,
    Money in and Money out have no Back button; My paycheck has one. Shots: `v390-01-pc-vp.png`,
    `j1280-16-taxview.png`, `f390-01-money.png`.

## 3. Rule checklist

- Buttons look like buttons: pass, except "Edit" on debt and account cards (a 37x21 word; the whole card is the
  button).
- Inputs have visible borders: pass (0 without a border on any page).
- Slim or collapsed by default: pass. My paycheck with everything open is 5,877 px tall at 390, but it opens slim.
- Tap over type: pass on every number. Finding 25 (goal amount has taps only), finding 20.
- Every typed number can be marked Guess / Close / Exact: pass after typing. Findings 23, 25.
- Every result has Show the math: pass (every stub line, the year, totals, debts, net worth).
- Money words have an "i": findings 14, 24.
- No red: pass (automatic color check on all 8 routes, 3 households, 2 widths, and by eye).
- No verdict words about the person: pass. "heavy" is about a debt, see finding 14.
- No em dashes: pass.
- Copy from the person's side, plain words, no "probability": findings 2, 14, 26.
- No NaN, undefined, null, Infinity, [object, empty box: finding 4 ("null").
- Numbers make sense for the household: findings 1, 3, 7, 8, 13.
- Machine-made filler: findings 16, 17, and the three "Mar 2073" milestones in finding 13.
- Console errors, page errors: none. Sideways scroll: none.
- Works at 390 and 1280: pass for layout. Findings 18 (390) and 22 (1280).

## 4. What worked well

- My paycheck for a plain W-2 job: three taps and one number give a full stub, each line with its own math and the
  source (IRS Publication 15-T), and the federal and New York numbers checked out by hand.
- Tap-first entry everywhere, with Guess / Close / Exact, and the state and filing taps asked once and reused.
- Goals and life "Can" and "Want" dates side by side; adding a goal is three taps.
