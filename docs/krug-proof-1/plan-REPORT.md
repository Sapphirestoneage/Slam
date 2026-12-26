# Usability test: Plan (`#/results` and its pages)

Tester did not build any of it. Branch `beta`, 26 Dec 2026. Widths 390x844 and 1280x800 (a no-sideways-scroll
pass at 1440 too). Nothing in the repository was changed.

Scripts (kept for the re-test), all in `/tmp/claude-0/s/858274643774/scratchpad/krug/plan/`:
- `run.cjs <household> <width> <name> '<json steps>'`: replays taps, saves `shots/<name>-NN.png` (full page),
  `-view.png` (what the person sees) and `.txt` (visible words), and checks sideways scroll, NaN/null/undefined,
  em dashes, "probability", verdict words, red, console errors. `NEW=30` prints the words that are new after each tap.
- `persist.cjs`, `rotate.cjs`, `r2.cjs`, `viaLater.cjs`, `idle.cjs`: do Random markets results stay on the page.

Two notes on the set-up:
- Port 8923 was already held by some other program that answers every request with an empty page, so
  `base(8923)` gave a blank app. I did not stop it. The scripts call `serve()` from `local.cjs` (a free port).
- The only console errors seen were the two requests to the live database that the test itself blocks. No page error.

All screenshot names below are files in `/tmp/claude-0/s/858274643774/scratchpad/krug/plan/shots/`.

---

## 1. Households, tasks, think-aloud

Result: **2 done, 9 done with trouble, 4 failed** (15 tasks).

### A. `near-retired` ("Dana", 61, single, works, told the app she stops at 66, $540k in a 401(k), Social Security $2,700)

| # | Task, in her words | Result |
|---|---|---|
| A1 | "If I stop at 66, is it enough?" | **Failed** |
| A2 | "It says my Social Security is not counted. Count it." | **Failed** |
| A3 | "What tax bracket am I in and how much room is left?" | Done |
| A4 | "Run the bad-luck test and tell me the one thing to change." | **Failed** (before the tax taps); done after |
| A5 | "What will the IRS make me take out later?" | Done with trouble |

Think-aloud:
- Plan (390): ten rows, ten identical "Open" buttons, no line saying what each is. "Nothing here is typed." I read it
  twice. "After work stops" is the obvious one for me. Random markets is not on the list at all.
- After work stops: first thing I see is "The money lasted in 42 of 120 stretches of history" and a line that falls
  to $0. My stomach drops. Then: "Starting with $604,366 at 62". I have $540,000 and I said 66. Where is 66? There
  is no place on the page to say when I stop. Then "it lasted in 31% of 2400 tries": a second answer, in percent.
- A long way down, a small heading: "Social Security and tax. Not counted yet. They need your pay before tax."
  So the scary number left out my Social Security. That should be at the top. Yet the card under it says the FI
  number is "less $568k covered by Social Security". Counted or not?
- I tap "Answer the pay and tax questions". A page headed "Am I okay?" with the word "null" under the bar.
  "1 of 8". I tap Single. I am on Today. No question 2. I go back, tap the button again: question 1 again, Single
  already marked. The 2 to 8 pills do nothing. "Skip for now" also drops me on Today. I give up here.
- Random markets: "11 of 100 work." Worse than the 42 of 120 I just saw. "Find the one change": "No one change
  reaches 90 of 100. Try two together." with "Stop work at 75: not enough", "Invest $15,770 more a month: not
  enough", "Spend $833 a month in place of $3,300: not enough". I cannot live on $833, and there is no way to try
  two together. I would close the app believing I can never retire.
- Tax view (found on my own, later): two taps, clear, and the three big numbers make sense. Tapping "Another
  state" then "5%" changed my federal wages from $96,193 to $102,321. I did not expect my federal tax to move.
- After those two taps, After work stops reads "120 of 120" and Random markets "99 of 100". Nothing told me that
  Tax view was the fix. Same person, same money: 11 of 100 became 99 of 100.

### B. `retired-couple` ("Ruth and Sam", 68 and 66, retired, $5,550 a month comes in, $810k invested, spend $4,500)

| # | Task | Result |
|---|---|---|
| B1 | "Will our money last?" | **Failed** |
| B2 | "What tax do we owe this year, and how much room is there?" | Done with trouble |
| B3 | "How much must come out of the IRA, and when?" | Done with trouble |
| B4 | "Should we move some IRA money to Roth?" | Done with trouble |
| B5 | "One page we can print for our son." | Done |

Think-aloud:
- After work stops: "The money lasted in 0 of 126 stretches of history. Starting with $153,867 at 68 ... the money
  ran out at 69." We have $810,000 and more comes in than goes out. Whose $153,867 is that? The One-page plan
  says "$5,550 a month comes in, and it covers the $4,500 that goes out. Savings can stay where they are." The two
  pages cannot both be true.
- "Not counted yet. They need your pay before tax." We are retired. We have no pay.
- Same question loop as Dana ("1 of 9" this time).
- Tax view: Married, "A state with no income tax". Clear. "Your income sources count as Social Security": our
  pension is in there too, and I have to open "Add what the plan does not know yet" to split it. That drawer starts
  with Traditional IRA paid in, HSA, college costs: none is ours. Ours (Social Security, pension, money taken from
  pre-tax savings) are last. Chips first, then a box, with Guess / Close / Exact: good.
- "Marginal rate 10% on your next dollar" while "Taxable income $0" and the deduction is $47,500 against $650 of
  income. So is the next dollar taxed at 10% or at nothing? "Make it exact with a pay stub": we have none.
- Random markets before the tax taps: "15 of 100". After: "100 of 100". Required withdrawals: $18,808 at 73
  before, $29,834 after. "Stop work at 68", "Stop work at 75 in place of 68": we stopped years ago.
- Roth: "moves $695,759 between 68 and 74, up to the top of the 22% bracket". How much a year? What is the tax
  bill? It only says more is left at 95.
- After the tax taps, After work stops still starts from $153,867 and says 90 of 126, while Random markets, from
  $810,000, says 100 of 100. And "When to start Social Security: at 62: lasted 0 of 126, at 67: 90, at 70: 0".
  We already collect it.

### C. `high-income` ("Priya and Mark", 45 and 44, NYC, two kids, $35,800 a month take-home)

| # | Task | Result |
|---|---|---|
| C1 | "What is our marginal rate, and what goes to the state and city?" | Done with trouble |
| C2 | "When could we stop, and would it last?" | Done with trouble |
| C3 | "What one change gets us to 90 of 100?" | Done with trouble |
| C4 | "Would Roth conversions help us?" | Done with trouble |
| C5 | "Show our money over time." | Done with trouble |

Think-aloud:
- Tax view (1280): two taps, then two columns, 2026 and 2027, with every number the same. I look for the
  difference and there is none. The small "Undo" pill sits on top of the "Itemized deductions" label.
- "Marginal rate 35%". Show the math page says "the next dollar of pay is taxed at 45.7%". Two answers.
- After work stops: "106 of 113", starting with $6.7M at 55. Random markets: "40 of 100", with $5.4M at 55. Which
  one do I believe? The Show the math page says work is optional at 61, Charts says 55 on plan and 61 at today's
  pace.
- One change: "The smallest change: Spend $6,863 a month in place of $21,000." A two-thirds cut is the smallest?
  And "Stop work at 75 in place of 55: not enough on its own" cannot be right when $25,112 more a month for ten
  years is enough.
- Roth: "With 40, without 40, moved to Roth: $0". Only inside Show the math: "There is no pre-tax money to move,
  or no low-tax year to move it in". We have $910,000 in 401(k)s and ten years with no pay.
- Charts, Growth: the line goes flat at the top of the box while the label says $24.8M. "Where it goes" on the
  phone: the label "Food, getting around, fun $9,3" is cut off.

---

## 2. Findings, most serious first

### Blocks the task

**1. After work stops and Random markets give a frightening answer when Social Security is not counted, and say so
only far down the page.** (`#/later`, `#/markets`, both widths.)
Dana: "42 of 120" and "11 of 100 work"; after two taps on a different page (Tax view) the same plan reads
"120 of 120" and "99 of 100". Ruth and Sam: "0 of 126 ... ran out at 69" and "15 of 100", then "100 of 100".
The note is a small section two screens down on `#/later`, and on `#/markets` it is only inside Show the math.
Expected: no headline count until income after work is counted, or the gap stated in the headline with the
button beside it. `nr1-02.png`, `nr13-03.png`, `nrE-01.png`, `nrE-02.png`, `rc1-01.png`, `rc5-01.png`, `rc6-03.png`.

**2. "Answer the pay and tax questions" is a loop.** (`#/q/filing?from=plan`, both widths.)
It opens "1 of 8" (1 of 9 for the couple). Any answer, or "Skip for now", lands on Today, not on question 2 and
not back on After work stops. The button opens question 1 again every time. Pills 2 to 7 do not respond.
Expected: the eight questions in a row, then back where I was. (The address carries `from=plan`, and `#/plan`
is Today.) The real fix the person never learns: the two taps on Tax view. `nr2-03.png`, `nr3-01.png`,
`nr4-05.png`, `nr6-01-view.png`, `rc2-02.png`.

**3. For people already retired, After work stops starts from the wrong pile.** (`#/later`, retired-couple.)
"Starting with $153,867 at 68". That is their FI number (what they need after income), not the $810,000 they
have. Random markets starts from $810,000. After the tax taps the two pages still disagree: 90 of 126 against
100 of 100. The One-page plan says savings can stay where they are. Expected: one starting amount, the real one.
`rc1-01.png`, `rc6-01.png`, `rc6-03.png`, `rc-onepage-top.png`.

**4. The page tests a stop age the person did not choose, with no way to change it.** (`#/later`, `#/markets`.)
Dana answered 66 (The road even says "Save enough each month to retire by 66"); both pages use 62. The couple
"stop work at 68". Priya and Mark see 55 here and 61 on Show the math. There is a chip row for everything except
the age. Expected: my age, and a row of ages to tap. `nr1-02.png`, `nr13-03.png`, `hi2-01.png`.

**5. "Find the one change" gives rows that cannot be right, and a dead end.** (`#/markets`, both widths.)
Without Social Security: "No one change reaches 90 of 100. Try two together." There is no way to try two.
The rows read like limits the search hit, not answers: "Stop work at 75", "Spend $833 a month in place of
$3,300: not enough on its own" (the couple: $833 against $810,000 is "not enough"). High-income: "Stop work at 75
in place of 55: not enough" while a spending cut is. "The smallest change" is a 67% cut in spending. Its math
line says "the plan is at 9 of 100 now" under a headline of 11 (14 against 15 for the couple).
`nr14-10.png`, `nr15-03.png`, `rc5-06.png`, `hi2-05.png`.

### Slows the person

**6. Too many answers to one question.** (`#/later`, `#/markets`.) On one visit Dana sees 42 of 120, "31% of
2400 tries", 11 of 100, 1 of 100 ("The same amount each year", which the card above says is the plan), and 9 of
100. High-income: 106 of 113 (history) against 40 of 100 (random), from two different starting piles ($6.7M and
$5.4M). Expected: one count per page, and a sentence when two pages differ. `nr1-02.png`, `nr14-10.png`, `hi2-03.png`.

**7. Results on After work stops use percent.** "it lasted in 31% of 2400 tries". The rule is "X of 100".
`nr1-02.png`.

**8. "Try the other ways" is eight cards that contradict their own words.** (`#/markets`.) "Keep the count in a
band: between 70 and 95 of 100 working" shows "31 of 100 work". "Ratchet up: start low" shows the same first year
as the rest, $58,560. Six of eight show "Leanest year: $0". "Annuity math" and "The IRS table" have no plain
explanation. Each card's Show the math repeats the card and the same footer. `nr14-10.png`, `nr15-04.png`.

**9. Roth conversions answer with a table of equal numbers.** (`#/markets`.) Dana and the high-income couple:
"With 11, without 11, moved to Roth $0" with the reason hidden in Show the math ("no pre-tax money to move, or no
low-tax year"). Both have large pre-tax balances and years with no pay. The retired couple get "$695,759 moved"
with no amount a year and no tax bill, and before the tax taps "10 with, 15 without". Expected: one sentence
first, then the numbers. `nr14-10.png`, `hi3-02-view.png`, `rc6-08.png`.

**10. Required withdrawals depend on answers the page did not ask for.** Dana: "$4,028 at 75, the largest is about
$4,028" before the tax taps, $17,967 rising to $27,899 after. The couple: $18,808 then $29,834. `nr14-10.png`,
`nrE-07.png`, `rc5-03.png`, `rc6-06.png`.

**11. Tax view: "Marginal rate" leaves out state and city, and is off when taxable income is $0.** High-income
card says 35%; its own Show the math adds 6.85% and 3.876%, and the Show the math page says 45.7%. Retired
couple: "10% on your next dollar" with taxable income $0 and about $46,850 of unused deduction; "Room left
$24,800" ignores that too. Expected: one rate, all in, or two labelled rates. `hi1-04.png`, `rc3-01.png`, `rc4-04a.png`.

**12. Tax view: this year and next year are the same in every row.** All three households. On the phone the
"Next year, 2027" tab still says "ALSO THIS YEAR" and "IRA you paid into THIS YEAR". At 1280 the two columns are
twins. Expected: show only what differs, or say "nothing changes next year". `hi1-04.png`, `nr11-03.png`.

**13. Tax view: choosing a state rate changes the federal lines.** Dana's wages went from $96,193 to $102,321 and
federal tax from $12,332 to $13,681 when she tapped 5%. Before the tap the page showed "State and city income tax
$0" as if it were known. Expected: a line that says gross pay is worked back from take-home, so a higher state tax
means higher pay. `nr9-02.png`, `nr10-01.png`.

**14. Tax view speaks to wage earners only.** The retired couple see "Make it exact with a pay stub", "Social
Security and Medicare from your pay $0", "a full year of your pay as it is now", and a drawer that opens with IRA
paid in, HSA and college costs. Their pension is counted as Social Security until they find the drawer.
`rc3-01.png`, `rc4-04b.png`.

**15. Charts, Growth: the line is cut off at the top.** The axis stops at $967k while the label says $1,826,160
(near-retired); $10.8M against $24.8M (high-income); $246k against $1.2M (retired couple). The line runs flat
along the top edge, which reads as "your money stops growing". `nrT390-08.png`, `hiC-all.png`.

**16. The word "null" is printed under the top bar of the question screen.** `nr2-03.png`.

**17. Key dates look wrong for the mortgage.** Dana owes $62,000 at 3.5%, has $2,983 a month left over: "Mortgage
paid off Dec 2056", "Debt free Dec 2056" (she would be 91). High-income shows the same date. It looks like a new
30-year term is assumed. `nrT390-07.png` (words in `nrT390-07.txt`), `hiC-all.png`.

**18. The Plan list gives no help choosing.** Ten rows, ten "Open" buttons, no line under any name. "Nothing here
is typed" is hard to parse. Random markets is not listed. Charts has no Back button; the others do. "Show the
math" is both a page in this list and the link under every card. `nr1-02.png` (first run), `nrT390-08.png`.

**19. Jargon with no "i".** FI, Barista FI, Lean FI, Fat FI, Coast FI, Quiet Quitting FI, "the pile", Guardrails,
Roth, pre-tax, Big e, SPARKS, "Room left in the bracket", marginal and effective rate. Tax view rows do have an
"i". The same thing has four names across the area: big cushion, Big e, emergency fund, cushion.
`nr1-02.png`, `nrT390-02.txt`, `nrT390-04.txt`.

**20. Possible wrong number: itemized deductions for high-income.** $73,250 looks like $10,000 of state tax plus
5.5% of the whole $1,150,000 mortgage ($63,250). Interest counts on the first $750,000 only. Worth a check by
whoever owns the tax math. `hi1-04.png`.

### Polish

**21. The Undo pill covers what is under it.** At 1280 it sits on the "Itemized deductions" label; on the phone it
touches "Open My paycheck". `hi1-04-view.png`, `nr10-05-view.png`.

**22. The word popup does not close on a tap elsewhere.** Tapping "Adjusted gross income" opens a sheet that stays
over the page while other buttons are used; it covered the state chips after "Change". The same row also has an
"i" that explains in a different way, in place. Two helps on one row. `nr12-03-view.png`, `nr12-04-view.png`.

**23. Chart type is oversized at 1280 on After work stops.** Axis labels and "Age 95: $0 middle, $0 hardest" are
larger than the card's headline. `nrT1280-10.png`.

**24. Clipped label on the phone.** Charts, Where it goes: "Food, getting around, fun $9,3". `hiC-all.png`.

**25. Tax view rows out of form order.** After the drawer is filled: 5b Pensions is above 4b. On the phone the
"i" of "Adjusted gross income" drops to a second line. `rc4-04a.png`, `nr10-05-view.png`.

**26. The state rate box has no Guess / Close / Exact,** and its grey sample "6.66" reads like a value.
`nr9-02.png`.

**27. One-page plan repeats itself and gives a doubtful tip.** "Keep it in a high-yield savings account. Keep it
in Savings." Dana is $260 short of her cushion and is told to "put in just enough at work to get the full match,
and no more". At 61 she is told "Top up your Roth IRA for 2026: $7,500" (her limit is higher). `nrT390-04.txt`,
`nrT390-02.txt`.

**28. Show the math page: Work optional is one long paragraph** of about 200 words with ages like "61.8" and
"55.1". `nrT390-09.txt`.

**29. Random markets loses its results when the window is narrowed past the desktop layout** (1280 to 900 or 700
wide): back to the top, everything asked for is gone. Turning a phone did not do it. `r2.cjs`.

**30. "When to start Social Security" is offered to people already collecting it,** with counts that swing from 0
to 90 to 0 of 126. `rc6-01.png`.

---

## 3. Rule checklist

| Rule | Result |
|---|---|
| Buttons look like buttons | Pass. (Tax view "Change" and question-screen "Skip for now" are links, readable as such.) |
| Inputs have visible borders | Pass |
| Slim or collapsed by default | Pass on Tax view and Random markets; After work stops is 3,000px on a phone before any tap (finding 1 is partly this) |
| Tap over type | Pass |
| Every typed number can be Guess / Close / Exact | Finding 26 (state rate). Pass in the Tax view drawer |
| Every result has Show the math | Pass, but on Random markets it often repeats the card (8) and hides the one fact that matters (1, 9) |
| Money words have an "i" | Finding 19 |
| No red | Pass (checked by colour on every screen) |
| No verdict words about the person | Pass. "A poor market" is about the market. "Room to grow" on My ratios is the nearest thing |
| No em dashes | Pass |
| Copy from the person's side, plain words | Findings 14, 19, 28; "stop work at 68" to retired people |
| No "probability"; results read "X of 100" | Finding 7 (percent on After work stops); also "42 of 120", "90 of 126" are not out of 100 |
| No NaN / undefined / null / Infinity / empty box | Finding 16 ("null") |
| Numbers make sense for the household | Findings 1, 3, 4, 5, 10, 11, 15, 17, 20 |
| No sideways scroll (390, 1280, 1440) | Pass on all 12 routes, 3 households |
| Console errors | None from the app |
| Nothing covers anything | Findings 21, 22 |
| No clipped text | Finding 24 |
| One question, one answer | Findings 6, 11, 19 |
| Machine-made filler | Findings 8, 12 (twin columns), 18 (ten identical rows) |
| Dead ends | Findings 2, 5 |

---

## 4. What worked well

- Tax view's gate: "This view needs two taps", then the answer. Federal numbers checked by hand for all three
  households and matched (brackets, standard deduction, Social Security taxed part, room left).
- Random markets is quick (first answer at once, the slowest sum about 7 seconds) and says plainly it changes nothing.
- No sideways scroll, no red, no em dashes, no app errors on any of the 12 routes at any width; the One-page plan
  reads like a person wrote it.
