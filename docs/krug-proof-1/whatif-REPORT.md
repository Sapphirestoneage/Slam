# What if area: think-aloud test (branch beta)

Area: `#/try` and its pages `#/whatif`, `#/sims`, `#/calc`, `#/cards`, `#/joy`, plus the simulators and card decks they list.
Households: home-buyer, single-parent, student. Nothing in the repository was changed.

How it was run: every task was walked at 390x844 with a screenshot looked at after each step. At 1280x800 I walked the
home-buyer through the hub, Change one thing, What if, Quick sliders, Rent or buy, Card vault and Joy; the single parent
through Can I afford it; the student through Student loan plans. On top of that, a sweep opened every entry of the
Calculators list (47 screens that stay in the app) for single-parent at 1280 and for student at 390, recording console
errors, sideways scroll and broken values. Not covered: 1440 wide, light theme, the home-buyer in the sweep.

Scripts (kept for the re-test): `daemon.cjs` (holds the browser, serves the repo on 8924), `x.sh` (runs one step),
`sweep.js` + `sweep.sh` (the 47-screen sweep). Screenshots in `shots/`, screen text in `txt/`, sweep results in
`sweep-sp1280s.json` and `sweep-st390s.json`.

## 1. Households and tasks

Totals: 15 tasks. Done 3, done with trouble 11, failed 1.

### Home-buyer (27, $4,100 every two weeks, lives rent-free, wants $150,000 for a home in a year, $100,000 from family)

1. "What would buying a $600,000 place cost me a month next to renting?" Done with trouble.
   Hub shows five bare names; "What if" sits inside "What if". Picked Change one thing first (wrong place), then What if,
   Home: 6, Rent or buy. Chips are quick. Result says renting is $302,894 ahead, measured against "Your home spending
   now $400 a month". She lives rent-free and told the app her own place will be $3,600. "Cash to get in $138,000 (you
   have $47,000)" leaves out the $100,000 gift her plan counts. She would not trust the answer.
2. "If I spent $350 less a month, what moves?" Done with trouble.
   Sliders work. The Side by side list runs together ("Real planWhat-if", "Left each month$5,783$6,133"). Nudged Work
   optional by age from 65 to 47: nothing moved. Tapped Keep this to see: landed on Today, road went from step 8 to
   step 6, "retire by 47". Toast only says "What-if kept". Undo put it back.
3. "Could I spend $25,000 once and still be fine?" Done with trouble.
   Can I afford it answers in one line. "Cash above little e" means nothing to her. Top amount is $25,000, no own
   amount. Sim 1 threw her to the top of the list; the sim shows age 46 to age 46 and the FI number going up.
4. "Which card suits my spending?" Done with trouble.
   "Card vault" opens as "Is this card right for me?", a catalogue. Ten cards, all "Could fit", three Southwest cards
   first. Opening one is good: it uses her $2,700 of everyday spending. "Count yours" has nowhere to answer.
5. "Is my $1,200 of fun money worth it?" Done with trouble.
   Tapping 1 to 5 is easy. Result ranks Home (she tapped 2) above Fun (she tapped 5). No next step. "Back to my plan"
   goes to Today.

### Single parent (41, $2,050 every two weeks, two debts, $300 a month to a parent)

1. "If I lost my job, how long would we last?" Done. One screen, numbers add up (1.8 months, $9,826 gap). "Big e" unexplained.
2. "Card or 401(k) first, and which debt first?" Done. Both calculators are clear and their numbers agree with each other.
3. "What would a side job do?" Done with trouble. Headline says the side hour pays more; the row says $26 against $26.
   "At today's pace: age 88 to age 89" gets later with more money. Use this in my plan landed on Today with nothing
   visibly different.
4. "How much a month for my kid's college?" Failed. "The kids' tuition" has no number: four one-line cards, one sends
   her to "the older SLAM", one drops her at the top of Goals and life.
5. "Is there a card that would help?" Done with trouble. Every card says "Not yet"; the reason (clear the 25% card
   first) is one tap inside a card, not at the top.

### Student (20, no job, $1,100 a month from family, $18,000 loan, payments paused)

1. "What will my loan cost me after I graduate?" Done with trouble. Student loan plans says "Answer the pay and tax
   questions first" with no link. Found them by guessing (My money, My paycheck). Then the result assumes she earns $0
   for 20 to 30 years: "IBR costs the least: $0 a month".
2. "What if I earned $500 a month?" Done with trouble. "Net worth today-$16,800-$16,800" cannot be read as two columns.
   Discard and Back both leave What if for Today.
3. "Can I afford a $1,000 laptop?" Done. "Yes, in 10 months", and the sum checks ($200 + 10 x $80).
4. "Should I get a credit card?" Done with trouble. Travel cards with yearly fees, all "Could fit", for someone with no pay.
5. "Does my spending bring me joy?" Done with trouble. "Home: 70.9 hours of work" at $6 an hour, but she has no job. A
   group she tapped 2 ties with one she tapped 5.

## 2. Findings, most serious first

### Blocks the task

1. **Student loan plans is a dead end.** `#/sims/loans`, 390 and 1280. Text says "These plans go by your pay before
   tax. Answer the pay and tax questions first." There is no button or link. The answers live in My money, My paycheck
   (how you file, where you pay state tax). Expected: the two taps right there, or a button to them.
   `shots/st390s-13-sw-Student_loan_plans.png`, `shots/st1280-01-loans.png`, after answering: `shots/st1280-05-loans-after.png`
2. **"The kids' tuition" has nothing to calculate.** `#/deck/tuition`, 390. Listed under Calculators, Big purchases.
   Four cards of one sentence each. "School by school" opens `../tuition.html` ("the older SLAM"). "Add it to your
   goals" lands at the top of Goals and life with no goal form open. Expected: a monthly amount.
   `shots/sp390-11-tuition-open.png`, `shots/sp390-12-tuition-goal.png`

### Slows the person

3. **Side by side on Change one thing has no columns.** `#/whatif`, 390 and 1280. Rows read "Real planWhat-if",
   "Net worth today-$16,800-$16,800". Cause: the rows use class `cmprow`, which has no style in the app (it is only
   styled in `game/index.html`). Expected: three columns.
   `shots/hb390-03-whatif.png`, `shots/st390-02-whatif-earn.png`, `shots/hb1280-02-whatif.png`
4. **Keep this changes the real plan without saying what.** `#/whatif`, 390. The hub says "Nothing here changes your
   numbers" and the page says "not saved to the real plan". Keep this set retire age 65 to 47, moved the road from step
   8 of 9 to step 6 of 9, and added a to-do "Spend $350 less a month". The toast says "What-if kept". Expected: the
   button to say what it will change, before and after. `shots/hb390-06-age.png`, `shots/hb390-07-keep.png`
5. **Work optional by age slider shows no effect.** `#/whatif`, 390. Moved 65 to 47, no row changed (it only acts on
   Keep this). It also reads 65 beside a row that says age 45. `shots/hb390-06-age.png`
6. **One question, several answers.** Home-buyer: work optional at age 45 (Change one thing), age 46 and age 56 (Quick
   sliders and every simulator), "Age 65 (your plan)" (Stop working earlier or later). Student: age 62 and age 63.
   Single parent: FI number $1,218,867 on simulators, "$1,065,000, the everyday part" on The second engine, which
   also tells her "1 of 4 numbers agree". `shots/hb390-03-whatif.png`, `shots/hb390-21-sim1-open.png`,
   `shots/sp390-18-deck-engine2-open.png`, `txt/st390s-st390s-34-sw-Stop_working_earlier_or_later.txt`
7. **Rent or buy compares against the wrong rent.** `#/sims/rentbuy`, 390 and 1280, home-buyer. Uses "Your home
   spending now $400 a month" (she lives rent-free) though the plan holds $3,600 for her own place, a $150,000 goal and
   $100,000 from family. Says renting is $203,145 ahead, price-to-rent 86.5, "you have $47,000". No way to set the
   rent, an own price or a down payment in dollars. `shots/hb390-10-rentbuy.png`, `shots/hb1280-10-sims-rentbuy.png`
8. **The hub does not say what the five things are, and three of them overlap.** `#/try`, both widths. Five bare names
   and Open buttons. "What if" is inside "What if". What if and Calculators show the same 54 entries. Change one thing
   is the same three sliders as Quick sliders on What if, with different result rows. Names do not match the pages:
   Change one thing opens "Try a what-if", Card vault opens "Is this card right for me?", What if has no title at all.
   `shots/hb390-02-try.png`, `shots/hb390-08-sims.png`, `shots/hb390-15-calc.png`, `shots/hb1280-03-sims.png`
9. **Joy per dollar ranks against what the person tapped.** `#/joy`, 390. It divides the tap by the dollars, so the
   cheapest group wins. Home-buyer: Home (tapped 2) 0.5, Fun (tapped 5) 0.4. Student: groups tapped 2 and 5 all show
   "3.3 joy per $100". No next step follows the result. `shots/hb390-26-joy-rated.png`, `shots/st390-06-joy.png`
10. **Money words with no "i" anywhere in the area.** little e, big e ("Gates to big e"), FI number, Coast FI,
    withdrawal rate, price-to-rent ratio, PMI, IBR, RAP, 5/24, "Life premises", "Main and your sims". Today has
    explainers on its words; no What if page has one. `shots/hb390-18-afford.png`, `shots/hb390-17-calc-life.png`,
    `shots/hb1280-09-quick-moved.png`
11. **Side income result argues with itself.** `#/sims/side`, 390. "An hour of this pays more than an hour of your job"
    over "$26 (your pay now is about $26)". Student, who has no job: "your pay now is about $6". Single parent: "at
    today's pace: age 88 to age 89", later with $1,138 more a month. `shots/sp390-06-side.png`,
    `txt/st390s-st390s-04-sw-Side_income.txt`
12. **The Undo / Redo pill follows the person from page to page and sits on content.** 390. After Keep this or Use
    this in my plan it stayed through eight or more screens, over card names and field labels, clipped to "Redo:
    Added to y…". The toast also covers text. `shots/hb390-13-gates.png`, `shots/hb390-24-card-open-view.png`,
    `shots/sp390-09-card-open.png`, `shots/sp390-21-events-kid.png`
13. **Ways back leave What if.** Back, Keep this and Discard on Change one thing, and "Back to my plan" on Joy, all
    land on Today. Sim 1 on a calculator drops the person at the top of the list with every group still open (5,474 px
    on a phone). `shots/st390-03-discard.png`, `shots/hb390-27-joy-back.png`, `shots/hb390-19-afford-sim1.png`
14. **"Use this in my plan" on pages that say nothing changes.** `#/sims/*`, both widths. The largest button on each
    simulator adds to the real plan, then lands on Today where nothing looks different and nothing says where the
    change now lives. `shots/sp390-06-side.png`, `shots/sp390-07-side-use.png`
15. **Card vault says the same thing about every card.** `#/cards`, both widths. Home-buyer and student: all "Could
    fit". Single parent: all "Not yet", with the reason one tap inside. Three Southwest cards lead the list. "Year
    one: about $871" is not explained. "Count yours" and "Your credit score" have nowhere to answer. A student with
    no pay sees fee cards as "Could fit". Dates read "2026-11-15". `shots/hb390-22-cards.png`,
    `shots/sp390-09-card-open.png`, `shots/st390-05-cards.png`
16. **Student loan plans assumes today's pay for the whole loan.** Student: "IBR, 20 years: $0 a month", "RAP, 30
    years: $12 a month". No chip for pay after school. `shots/st1280-05-loans-after.png`
17. **A sim of a one-time $25,000 spend shows nothing moving the right way.** Work optional age 46 to age 46, FI number
    $2,085,152 to $2,086,487 (up). `shots/hb390-21-sim1-open.png`
18. **Take a break, student:** the row "From your cash" holds "$4,920 comes from investments". She has no investments.
    `txt/st390s-st390s-02-sw-Take_a_break.txt`, `shots/st390s-02-sw-Take_a_break.png`
19. **Refinance a debt, student:** opens on 6%, above her 5.5%, and says "the lower payment buys time" while the
    payment goes $198 to $200. `txt/st390s-st390s-14-sw-Refinance_a_debt.txt`

### Polish

20. Show the math shuts each time a chip is tapped, and on most simulators it is one sentence with no numbers.
    `shots/sp1280-05-afford2500.png`
21. Every simulator ends with the same pattern line: "What it depends on: ... What you can do: Get a real quote ...",
    with a capital in the middle of the sentence. `shots/hb390-10-rentbuy.png`
22. The bars under a result repeat the row labels and carry no numbers or scale. `shots/hb390-18-afford.png`,
    `shots/sp390-03-payinvest-med.png`
23. The list: "Paycheck: 11", "FI: 6" (a count of what?). 54 entries, not trimmed to the person: Workplace benefits
    check and Lose my job for a student with no job, The kids' tuition for people with no kids. Four pages hold a
    single closed fold that needs one more tap (The Conscious Spending Plan, Return on Hassle, The second engine, Your
    progress on the road). `shots/hb390-16-calc-all.png`, `shots/sp390-14-deck-csp-open.png`
24. "Roommates: Split a home fairly, in the older SLAM" leaves the app for `../roommates.html`. `shots/hb390-09-sims-home.png`
25. Life events cards: the same helper sentence three times, "Use mine" after the box, no Guess / Close / Exact on the
    typed numbers, and a kid costs $1,500 a month for 60 months here but $3,000 a month for five years in Have a kid.
    `shots/sp390-21-events-kid.png`
26. Gates to buying a home says "0 of 5 done" though her plan already has the down payment goal and no debt.
    `shots/hb390-13-gates.png`
27. What a fee costs with nothing invested: "At this fee you keep all of it", $0, $0, $0.
    `txt/st390s-st390s-27-sw-What_a_fee_costs.txt`
28. Change one thing at 1280 drops the side menu for the phone bars, and Keep this / Discard start under the bottom
    bar. Quick sliders' arrow does not turn when open. `shots/hb1280-02-whatif.png`, `shots/hb1280-08-quick4.png`
29. Numbers that look off: the four buckets add to 103% of take-home for the single parent; Joy counts hours of work at
    $6 an hour for the student; the card check counts the $300 sent to a parent as everyday card spending ($1,950).
    `shots/sp390-14-deck-csp-open.png`, `shots/st390-06-joy.png`, `shots/sp390-09-card-open.png`
30. Joy shows two "Add a file" cards one after the other. `shots/hb390-26-joy-rated.png`

## 3. Rule checklist

| Rule | Result |
| --- | --- |
| Console errors or page errors | Pass: none on any screen |
| Sideways scroll | Pass: none at 390 or 1280 |
| Buttons look like buttons | Pass |
| Inputs have visible borders | Pass (Life events boxes, 2px) |
| Slim or collapsed by default | Pass on the lists; finding 23 (single-fold pages), 13 (list left fully open) |
| Tap over type | Pass: simulators are all chips. Cost: no own amount (findings 7, and $25,000 top in Can I afford it) |
| Typed numbers can be marked Guess / Close / Exact | Finding 25 |
| Every result has Show the math | Simulators and Joy pass; none on Card vault or on Change one thing; finding 20 |
| Money words have an "i" | Finding 10 |
| No red | Pass (checked colours on six screens and by eye) |
| No verdict words about the person | Pass |
| No em dashes | Pass |
| Plain words, from the person's side | Findings 8, 10, 21 |
| No "probability" | Pass in this area. The linked After work stops page says "99% of 2580 tries" |
| No NaN, undefined, null, Infinity, [object, empty number box | Pass |
| Numbers make sense for the household | Findings 6, 7, 11, 16, 17, 18, 19, 29 |
| Machine-made filler | Findings 21, 22, 23, 25, 30 |
| Labels match what the button does | Findings 4, 8, 14 |
| Dead ends | Findings 1, 2 |
| Nothing covers anything | Finding 12 |

## 4. What worked well

- Lose my job, Pay extra or invest, Which debt first and Can I afford it answer in one sentence with sums that check.
- Chips everywhere: no keyboard needed, and before to after arrows on the plan rows are easy to read.
- The card detail uses the person's own spending and debt, and Undo exists after every change to the plan.
