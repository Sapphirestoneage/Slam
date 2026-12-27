# SLAM-APP-ALL-1, usability sitting 3

A think-aloud run by a tester who did not build it. Look and report only: no code was changed.

- Tested: the clean export of the current work in the scratch folder `walk` (app files stamped `731f788f`), served on port 8813.
- Browser: Chromium through `tools/e2e/local.cjs` for the two apps, and opened the way `tools/game_shot.cjs` does for the game. Every request to a host that is not this machine was stopped, so nothing reached the live database. Scale 1.
- Widths: 390, 1280 and 1440.
- People: made-up clients from `app/test/clients.js`, the web app's own Demo client, and three made-up game players (Kai, 30; Mara, 41; Noor, 45). No real person's numbers.
- Screenshots: `/tmp/claude-0/s/858274643774/scratchpad/apptest3/shots/` (names are given with each finding; a name ends in the width).
- Date in the browser: December 27, 2026, moved by hand where a test needed another day.

## Counts

| | Count |
|---|---|
| Sitting 2 findings re-tested (N1 to N15) | 15 |
| Fixed | 14 |
| Partly fixed | 1 (N11, as the builder said) |
| Not fixed | 0 |
| New problems met while re-testing | 0 major; 5 small leftovers (minors 1 to 5 below) |
| Game fixes spot-checked (1, 2, 3, 9, 18) | 5 of 5 hold |
| New findings in all, this sitting | 0 blockers, 6 majors, 27 minors |

On every screen I opened, at every width: no console error, no "Something broke", no sideways scroll, no red, no em dash, no "undefined", "NaN", "null" or "$?".

## Part A. Re-test of sitting 2 (N1 to N15)

### The table

| # | What it was | Now | What I did and saw |
|---|---|---|---|
| N1 | After work stops showed nothing when Social Security plus a pension cover the spending | Fixed | Near-retired client, Social Security $2,700, a rising pension of $1,500 from 62. Tapped 67, then 70, at 390, 1280 and 1440. The page says "When work stops at 67 [70], your spending is covered by Social Security and your pension. Nothing has to come out of savings, so there is nothing to replay through history." The age chips stay (61, 65, 66, 67, 70) and the choice holds after a reload. `A-N1-nrp-later-67-390.png`, `A-N1-nrp-later-70-open-390.png` |
| N2 | Web app pension row: the needed amount rose with the pension | Fixed | Demo client, pension from 65. Rising: $1,000 gives $804,382, $2,000 gives $787,200, $3,000 gives $774,000, $4,000 gives $763,200, $9,000 gives $763,200. Flat: $821,448, $787,671, $774,706, $763,200, $763,200. It never rises and is never above the no-income number ($1,080,000). Same at 390 and 1440. `A-N2-pension-4000-rising-390.png`, `A-N2-pension-4000-flat-390.png` |
| N3 | Health cover: first year, last year and total did not add up | Fixed | "$19,221 in the first year, $19,640 between, $19,798 in the last", total $58,659. They add up (hand sum below). One line is left over, see minor 3. |
| N4 | Retired client: the share taken from savings differed between screens | Fixed | The plan says "$400 comes from savings: 1.8%". After work stops says "$25,200 a year coming in and $30,000 a year going out". The replay uses the same share and says 136 of 136. One thing left on the same page, see minor 2. `A-retired-onepage-open-390.png`, `A-retired-later-open-390.png` |
| N5 | Today's two near midnight landed on the wrong day | Fixed | New York at 8:30pm and 11:50pm on Dec 26, Auckland at 00:20 on Dec 27 and 11:40pm on Dec 26. Each answer is kept under the local day and the page says "You came by today". On the next local day with nothing done it says "1 day in a row so far" and is not done. `A-N5-NY1150pm-after-390.png`, `A-N5-Auckland0020am-after-390.png` |
| N6 | Changing an answer the next day did not count as a day | Fixed | Answered on Dec 26, changed the same answers on Dec 27: both days are kept, "2 days in a row". Dec 28: 3. `A-N6-daily-390.png` |
| N7 | Today's two gave the same thing twice | Fixed | 0 of 25 made-up clients get the same thing twice. Leftover: minor 1. `A-N7-between-daily-390.png` |
| N8 | Your year so far: bars for money below zero | Fixed | Bars start from a zero line. October (down $26,900) is 50% wide, December (down $24,200) is 45% wide, and the labels say "(below zero)". `A-N8N10-wrapped-dec-390.png` |
| N9 | Today's two was hard to find | Fixed | On Today, under "When you have two minutes", the first row is "Today's two / Two small things, a minute each. / Open" at 390, 1280 and 1440. `A-N9-today-390.png` |
| N10 | Your year so far in January | Fixed | On Jan 3, 2027: "What you did in the last twelve months, Jan 2026 to Jan 2027". The cards keep the October to December numbers. `A-N8N10-wrapped-jan3-390.png` |
| N11 | Web app Social Security row: the date on top ignored the choice | Partly, as the builder said | "Full scheduled" is lit with "Full scheduled is used until you pick". The row says "The date at the top does not count these benefits yet." The card on top stays $1,080,000 and Jun 2051 for all three choices. `A-N11-ss-Reduced-1280.png` |
| N12 | The Social Security line changed when a pension was typed | Fixed | The line stays "$2,595 a month". The pension has its own line: "What your pension changes (with Social Security as scheduled): needed goes from $872,436 to $804,382, and work is optional 10 months sooner". A flat pension says "counted at what it will buy in the last year of the plan: $622 a month". |
| N13 | Itemized deductions moved one rate and not the other | Fixed | $30,000 itemized: effective 14.1%, next dollar 19.7%, and the Report says "About 14% of your pay goes to tax". Blank, $10,000 and $16,100 all give 16.9% and 29.7%. Same at all three widths. Leftover: minor 4. `A-N13-itemized-30000-390.png` |
| N14 | Life simulator: Earlier and Later moved the wrong event | Fixed | Earlier on the inheritance: year 10, 5, 3. The car stays at year 3 and the child at year 2. Later on the car: 3, 5, 10, 15, 20, then the button is off. Earlier on the child: 2, 1, then off. The list sorts itself by year and holds after a reload. `A-N14-life-earlier-390.png` |
| N15 | Life simulator: the lines did not add to the headline | Fixed | 6 years 1 month plus 1 year 2 months is 7 years 3 months later, which is the headline. With the inheritance (7 years 4 months sooner) the headline is 1 month sooner. The page says "Each event's line is what it adds on top of the ones before it, so the lines add up to this." `A-N15-life-three-390.png` |

### Hand sums

- **N1.** "Spending of $39,600 a year would need $990,000 invested. Money that comes for life takes $1,143,867 off, and health adds $153,867: $0 is left to hold." 39,600 x 25 = 990,000. 990,000 + 153,867 = 1,143,867. 1,143,867 less 1,143,867 = 0. Right.
- **N2.** With $4,000 a month the pension covers the spending from 65, so only the months before 65 are left: $3,600 x 212 months = $763,200. Right. A flat pension is counted at 62.2% of its face ($622, $1,243, $1,865, $2,487 for $1,000 to $4,000), which is why flat needs a little more than rising until both reach $763,200.
- **N3.** 19,221 + 19,640 + 19,798 = 58,659. Right.
- **N4.** $30,000 out less $25,200 in = $4,800 a year, $400 a month. 4,800 / 260,000 = 1.8%. Right, and the same on all three screens.
- **N13.** $30,000 itemized: (4,471 + 5,303) / 69,325 = 14.1%. Next dollar 12% + 7.65% = 19.7%. Right.
- **N15.** 73 months + 14 months = 87 months = 7 years 3 months. 87 less 88 = 1 month sooner. Right.

## Part B. New pages and rows in the web app

Each page was done as one made-up person at 390, 1280 and 1440. "Guess marked" means the page says which number is its own guess.

### Budget, the "Life Pyramid" section (Demo client)

It opens with "Basics $1,770 100.0%". The math fold says "Payments to a debt and money saved are not spending". The starting places are marked "A start" (guess marked). I moved "Electric, gas, water" to Safety: Basics $1,650, Safety $120, 93.2%. Hand sum: 1,650 / 1,770 = 93.2%. Right, and it holds after a reload.

Then I typed amounts in the categories that have no lines (Food 600, Transportation 300, Health 150, Bills 120, Other 200). The Budget total went from $2,550 to $3,920. The pyramid stayed at $1,770 with "0 of 2 placed". "So my food is not part of my life?" Major 2. The section header kept "100.0% on the basics" after the move until I reloaded. Minor 6. `B-pyramid-start-390.png`, `B-pyramid-moved-390.png`, `B-pyramid-moved-1280.png`

### commute.html

15 miles, 30 minutes, 5 days, $30 an hour. Answer: 414 hours a year (240 driving and 174 working to pay for it), 7,200 miles at 72.5 cents = $5,220, 51.8 work days, each mile closer saves $348 and 16 hours. Hand sum: 5 x 2 x 48 = 480 trips; 480 x 0.5 = 240 hours; 480 x 15 x 0.725 = $5,220; 5,220 / 30 = 174 hours; 480 x 0.725 = $348. Right. Guess marked ("48 weeks ... is SLAM's own guess", the mileage rate is named). It says "There is no right answer here." When I tapped a chip for pay it still said "the hourly pay you typed". Minor 14. `B-commute-390.png`

### pocket.html

Brings in $1,800, loan payment $1,100, costs $450, worth $240,000. Answer: $250 a month into my pocket, $3,000 a year, 1.3%. Hand sum: 1,800 less 1,100 less 450 = 250; 250 x 12 = 3,000; 3,000 / 240,000 = 1.25%. Right as far as it goes.

But the page then says "What you own of it: $240,000 less $0 owed = $240,000" and "On a net worth statement it counts as $240,000 you own". I had just typed a loan payment of $1,100. There is no box for what is owed. Major 3. `B-pocket-390.png`

### quadrant.html

Job $3,500, self-employed $800, business $0, investing $300, spending $3,500. Answer: 6.5% comes without my hours ($300 of $4,600), which covers 8.6% of spending; the mix is 76.1 / 17.4 / 0 / 6.5. Hand sum: 300 / 4,600 = 6.5%; 300 / 3,500 = 8.6%; 3,500 / 4,600 = 76.1%. Right. The four letters are explained in the fold. It says "No mix is the right one." `B-quadrant-390.png`

### stage.html

Adding $500 a month, taking $0, $150,000 invested, 80% in stocks. Answer: "building it", the book's mix is 100%, "To match it, into stocks $30,000". Hand sum: 20 points of 150,000 = 30,000. Right. The page says "one author's view, not a rule". Two things: "To match it" reads close to advice (minor 10), and a line on the page says the rule "is SLAM's own reading of the book, to be checked against it", which reads as a note the builder left for the builder (minor 9). `B-stage-390.png`

### dreamline.html

Three dreams ($15,000, $5,000, $2,000), plus $300 a month, 12 months, spending $3,500, take-home $5,000. Answer: $6,683 a month, $222.78 a day, dreams $2,133, life $4,550, $1,683 more than I bring home. Hand sum: 22,000 / 12 + 300 = 2,133; 3,500 x 1.3 = 4,550; sum 6,683; 6,683 / 30 = 222.78; 6,683 less 5,000 = 1,683. Right. Same builder note: "Both are as SLAM recalls the worksheet, to be checked against the book" (minor 9). `B-dreamline-390.png`

### offer.html

Taps 4, 2, 3, 4. Answer: "8 over 12", 0.67, on a scale from 0.04 to 25. Surer (2 to 3) or sooner (3 to 2) each give 1.00, 50% more. Hand sum: (4 x 2) / (3 x 4) = 0.67; (4 x 3) / 12 = 1; 8 / (2 x 4) = 1. Right. The two best changes tie and the page names one without saying it is a tie. The title "How strong is my offer?" and "the one change that would lift it most" lean toward a verdict and advice. Minor 11. `B-offer-390.png`

### popup.html

$300 in, $100 spent, 10 hours, usual wage $30. Answer: $20.00 an hour, 67% kept, it would need $400 to match my wage. Hand sum: 200 / 10 = 20; 200 / 300 = 67%; 30 x 10 + 100 = 400. Right. It says the number is before tax. `B-popup-390.png`

### algebra.html

Taps 4, 2, 3, 4. Answer: 4 + (2 x 3 x 4) = 28, on a scale from 2 to 130. One more point of each: +12, +8, +6, +1. Hand sum: 28; (3 x 3 x 4) less 24 = 12; (2 x 4 x 4) less 24 = 8; (2 x 3 x 5) less 24 = 6. Right. Guess marked ("the 1 to 5 taps are SLAM's way"). `B-algebra-390.png`

### regret.html

A lot / Some / Partly / $10,000. Answer: "bigger if you never try". The price I typed is only said back to me; no sum to redo. "It is a way to hear your own answer, not an answer." That is fair. `B-regret-390.png`

### couplestage.html

$90,000 and $60,000 a year, bills $3,500, health $400. Married, split by share of pay: $3,900 a month, me $2,340, partner $1,560. Tax together $15,340, which is $650 less than two singles ($15,990). Hand sum: 90 / 150 = 60%, 60% of 3,900 = 2,340; single tax on 90,000 is 10,970 and on 60,000 is 5,020, sum 15,990; joint on 117,800 taxable is 15,340. Right. Engaged (a $24,000 wedding in 12 months, half each): $5,900, $2,950 each. A house (rent $1,800, payment $2,600, one phone plan saves $300): $4,600. All add up. `B-couplestage-390.png`, `B-couplestage-engaged-390.png`, `B-couplestage-house-1280.png`

### worthit.html, without a plan and with one

Without a plan (price $400, 20 uses, $30 an hour, resale $100): 10.0 hours of work, $15.00 and 30 minutes a use. Hand sum: 300 / 30 = 10; 300 / 20 = 15. Right. It says "With a plan on file ... this also shows the days". Looking back ($400, 5 uses, resale $0): 13.3 hours, $80.00 and "160 minutes of work a use".

With a plan (I filled in My numbers on the account page: take-home $5,000, spending $3,500, invested $150,000, age 35): price $2,500 less $100 resale is 80.0 hours, $120 a use, "240 minutes of work a use", and "Your FI date, if you buy it today: 33 days later". My own sum (7% growth after inflation, 25 times spending) gives 31 to 32 days. One or two days apart, which I count as rounding, not a finding. Looking back at the $400 thing: "4 days sooner" had I not bought it.

Three small things: minutes over 60 are not turned into hours (minor 12); the web app's Demo client is not "a plan on file" for this page, the plan comes from the account page only (minor 13); the account page's My numbers says "In the healthy range. 20% or more is a strong pace." (minor 15). `B-worthit-noplan-390.png`, `B-worthit-plan-before-390.png`, `B-account-mynumbers-390.png`

### A 401(k) with "Fully vested in"

Demo client, an investment set to 401(k), balance $22,000, of which $6,000 is not vested. Vested shows $16,000. Graded, fully vested in Dec 2028: "$3,000 becomes yours in Dec 2027, and the same each year until Dec 2028. Leaving today, $6,000 stays with the job." Dec 2031: five steps of $1,200. Jan 2027: all $6,000 at once. A month that has passed: "has passed, so it should all be yours. Check..." Cliff: all on the month. Immediate with money not vested: it asks me to check. No month: "this needs the month it is all yours". Hand sum: 6,000 / 2 = 3,000; 6,000 / 5 = 1,200. Right, at 390 and 1440. Both "Fully vested after N years" and "Fully vested in" show, and a note says the years box is not used (minor 16). `B-vest-Graded-390.png`, `B-vest-Cliff-390.png`

### Plan, Goals: purpose tags funding goals

On a savings account, "What it's for", "Add a goal for this money": Japan trip, $5,000, June 2027, $2,000 of this account. The row says 40.0%, $500 a month, and "$4,000 not set aside for a goal". On Plan, Goals, "Goals your accounts are funding" first says "Tagged money with no goal of that name yet ... Add to Goals". After the tap: "$2,000 of $5,000, 40.0% funded · $500 a month gets it there by Jun 2027". I tagged $1,000 in a second account: $3,000, 60.0%, $333 a month. Hand sum: 3,000 / 6 months = 500; 2,000 / 6 = 333. Right, and kept after a reload. Two small things: Milestones says "1 milestone · 1 of 1 done" for a goal that is 40% funded (minor 7), and at 390 the tag row is six boxes stacked with no labels (minor 8). `B-tags-account-390.png`, `B-tags-funded-390.png`

### A link with ?think=1 (the think-aloud bar)

The bar is "Think aloud | Bug | Idea | Confusing | [note] | Send note | Stop". At 390 it is about 200 px tall, a quarter of the screen, and sits above the web app's tab row. The page gets room at the bottom, so the last content can be reached.

What it covers at 390: the toasts, among them "That moved the plan: FI 1 month sooner (May 2051). Undo". I could not tap Undo. The lower part of the More menu (Export, Parking lot, Report a bug or idea, What's new, Rough numbers) is under the bar too. On Home at 1280 a toast is behind it as well. Major 4.

Send note says "Kept on this device; it sends itself when it can. 1 note so far." Stop works: the bar goes, and stays gone on other pages. Turned on again it follows me to other web pages that have no ?think in the link. It is not in the SLAM app or the game. `B-think-planner-390.png`, `B-think-planner-toast-390.png`, `B-think-planner-more-390.png`, `B-think-commute-390.png`

### car.html and wage.html (the answer chart is drawn as bars)

car.html: pay $5,000, price $25,000, insurance $160, gas $150. Answer: $618 a month (20% down, 3 years, 7%), 12.4% of pay; the 8% line is $400, which is a car of $16,193 or pay of $7,719; interest $2,232; the first year costs $11,131 and later years $3,720. Hand sum: a $20,000 loan over 36 months at 7% is $617.54; 618 / 5,000 = 12.4%; 5,000 x 8% = 400. Right. The answer is one bar with a tick at the 8% line. The 7% loan rate is lit from the start with no word on where it comes from, while the insurance growth is marked typical with its source (minor 17). `B-car-390.png`

wage.html: $4,000 take-home, 40 hours, 5 more hours, $150 of costs. Answer: $19.74 real against $23.08 on paper, 195 hours a month, 86%, $100 costs 5.1 hours. Hand sum: 3,850 / 195 = 19.74; 4,000 / 173.3 = 23.08; 100 / 19.74 = 5.1. Right. Two bars. This page has no "Show the math" fold while the others do (minor 18). `B-wage-390.png`

### One thing on every one of these pages

The lit chip does not follow the box. Boxes that can stay empty start at "0" with the chip "0" or "$0" lit. I typed 5 and the box read "05", with "0" still lit. I tapped "$300", then typed 75: "$300" stayed lit while the answer used 75. "Which one is it using?" Major 1. `B-wage-chip-lit-390.png`

### Is each guess marked? Does any page read as advice or a verdict?

Guesses are marked on commute, algebra, stage, dreamline, the pyramid ("A start") and car (insurance growth). Not marked: the 7% loan rate on car. No page gives a verdict on me. The nearest to advice: "To match it, into stocks $30,000" on stage, and "the one change that would lift it most" on offer. The account page's "In the healthy range ... a strong pace" is verdict wording.

## Part C. The game

Every row was found from the Menu first. Menu, "Find a tool" finds all four by their own words ("best case", "worst case", "trade-off", "advice", "rules", "guess", "risk", "luck"). "tradeoff" as one word finds nothing (minor 26). `C-menu-390.png`

### "Best case, likely, worst case" (Menu, Plans and what-ifs)

As Kai. The sheet says: "Your plan, run three times. One thing changes between the lines: how fast investments grow. Nobody knows which line the coming years will follow, so this is a spread you pick. It is not a forecast." Three cards: "Lower growth, About age 64, in 34.4 years, Investments grow 5% a year after inflation: 2 points lower than your plan, every year." "Your plan, About age 59, in 29 years, Investments grow 7% ..." "Higher growth, About age 56, in 25.8 years, ... 9% ...". So yes: named as a spread, each with its one assumption.

I tapped 1, 2, 3 and 4 points. Lower growth: age 61, 64, 69, 74. Higher: 57, 56, 54, 53. The plan stays 59. For all ten What ifs at all four spreads, and for Noor, the lower line is never sooner than the plan and the plan never sooner than the higher line. At 3 and 4 points "Mini-retirements" on the lower line says "Not in 50 years", which is plain. The spread I picked holds after a reload.

Hand check against What if: "Mini-retirements 7.3 years later" there; here 36.3 years less 29 = 7.3. "Live on half 17.3 years sooner" there; here age 42, and 59 less 17.3 = 41.7. They agree.

What does not agree: the FIRE dashboard and the Plan report say "FI AGE About 58" and "FI date: Dec 2054" for the same player on the same day. Dec 2054 is 28 years away; this sheet says "Your plan ... in 29 years, About age 59" and also says "This is the growth the game uses on every screen". Major 5.

Small: the title promises "best, likely, worst" and the cards are called "Lower growth", "Your plan", "Higher growth", in the other order (minor 24). `C-range-390.png`, `C-range-spread4-390.png`, `C-range-move-390.png`, `C-range-1280.png`, `C-range-1440.png`

### "The trade-off board" (Menu, Plans and what-ifs)

As Kai. "One move, seen from four sides. The money side comes from your numbers. The other sides are yours to tap: only you know them. The board gives no score." Money for "Live on half": $1,501 more left over each month, 17.3 years sooner, Fortress 23 months sooner. These are What if's own numbers. Then ten measures in Time, Stress and People, each with three plain answers.

I tapped six. The count said "6 of 10 tapped". Every lit answer is the same blue with white words whether it is "Fewer", "More", "Months" or "Nothing"; no green, no red, no score, no total. A second tap on a lit answer takes it away ("5 of 10"). I changed the move to "Get a 10% raise": it opened with nothing tapped, I tapped three. After a reload the board opens on the raise with its three answers, and "Live on half" still has its six. So yes, kept per move. Same at 390, 1280 and 1440. Under the board: "What you gain on one side you may pay for on another. The game does not weigh the sides for you." `C-tboard-first-390.png`, `C-tboard-half-390.png`, `C-tboard-reload-390.png`, `C-tboard-view2-1280.png`

### "Advice that fits you now" (Menu, Learn)

Three players. Kai with a card at 24%: "Your step, of 11: Pay off high-interest debt", the same as Home ("Your goal now: Pay off high-interest debt"). Kai with the card paid: "Build your job-loss fund", same as Home. Noor: "Make work optional", same as Home. So the step on top is the player's step.

The rule on top for Kai with the card: "To unlearn at your step: 'You can't take it with you: spend it and die with zero'" with "With a card at 25%, every dollar spent now costs a quarter more next year." It fits the step. Hand count of the list from each rule's own "Fits at" line: 4 fit now, 3 fit before, 7 for later, 14 in all. The chips say 4, 3, 7, 14. Right.

I tapped "I follow this" on three rules. The button turns to "I follow this ✓", the sheet says "You follow 3 of these. 1 fits your step now. 2 fit another step: each one says which.", and it holds after a reload at all three widths.

Three small things. Three rules list my step under "To unlearn at", and the top shows one of them. When I follow one of the other two, its card says "Its step is one you have passed" or "Its step is still ahead of you", and nothing says "this one stops fitting at the step you are on" (minor 21). The words say "a card at 25%" and my card is 24% (minor 22). For Noor, who is 4.6 years from the number, the top rule says "With the number banked, more cutting buys nothing" (minor 22). `C-unlearn-kai-card-high-390.png`, `C-unlearn-followed-390.png`, `C-unlearn-follow-unlearn-390.png`, `C-unlearn-noor-390.png`

### "Risk guesses" (Menu, Plans and what-ifs)

As Kai, with the browser's clock fixed at Dec 27, 2026. "Write it down" with nothing typed says "Type the guess first." With words and no tap on how sure: "Tap how sure you are." I wrote three: "My raise comes through" (8 times of 10, in 1 month), "The car needs no repair" (8 of 10, 1 month), "Side work brings in $500 a month" (6 of 10, 3 months). The sheet said "Written down. The game asks on Mar 28 2027." and listed "Waiting for their day (3)" with "Check on Jan 26 2027" twice. Hand sum: Dec 27 plus 30 days is Jan 26; plus 91 days is Mar 28. Right.

I moved the clock. Jan 25: no row on Home. Jan 26: Home has "2 guesses you wrote down have reached their day / 'My raise comes through' / What happened?". But I only saw it after I tapped "See all of Home"; it is at about 1,800 px down the long Home at 390 and is not on the short Home at any width. Major 6.

The row opens the sheet with "Its day has come" for each: "You wrote this on Dec 27 2026 and said it would happen 8 times of 10. What happened?" with "It happened", "It did not happen", "Not known yet: ask me in a month". I said one happened and one did not. The record: "You said 8 times of 10: 1 of 2 happened", then "Under 10 checked guesses at a level say little yet. One guess says nothing about luck or skill: a sound call can miss and a loose one can land." I tapped "Mostly luck" on one: "Your own read of 1: 0 mostly my reasoning, 1 mostly luck, 0 some of both." The counts are right. No score, no verdict. The Home row went away. On Mar 28 the third came up; "Not known yet" took the row off Home. All of it holds after a reload. Same at 1280 and 1440.

Small: "Show the math" on this sheet (and on the advice sheet and the board) ends with "Assumes 7% growth a year and 4% taken out a year", which has nothing to do with a guess (minor 23). `C-guesses-first-390.png`, `C-guesses-added-390.png`, `C-guesses-home-due-390.png`, `C-guesses-due-390.png`, `C-guesses-record-390.png`, `C-guesses-record-1440.png`

### Five fixes from the game's sitting 2, spot-checked

| Fix | Holds? | What I did and saw |
|---|---|---|
| 1. Ticks kept per worry | Yes | "I want out of my advisor": ticked steps 1 and 2. "I was sold whole life insurance": none ticked; ticked step 3. Back to the first: 1 and 2 ticked, "2 of 5 ticked". After a reload both are as I left them. 390. `C-fix1-worryA-390.png` |
| 2. City yes / no on the raise tab changes the tax | Yes | New York, 1 adult and 2 children, $30,000, a $10,000 raise. City no: after tax $7,495, "$2,505 goes to tax", and the math says "No city income tax is counted." City yes: $7,115, "$2,885 goes to tax", "New York City's income tax is counted ... $380 of the tax on this raise." Hand sum: 7,495 less 7,115 = 380; 7,115 + 2,885 = 10,000. 390. `C-fix2-raise-cityno-390.png`, `C-fix2-raise-cityyes-390-full.png` |
| 3. A level answer stays lit; the age tap asks first | Yes | As Mara (plan stops work at 62). Level 10 shows the age chips with "Age 62" lit and "Your plan stops work at 62 today. Tap 62 to keep it. Another age asks you first". Tap 65: "This changes when your plan stops work, from 62 to 65. Every date in your plan follows." with "Change my plan to 65" and "Keep 62". Keep: nothing changed. Change: 65 lit, plan at 65, "Put 62 back" one tap, which put 62 back. It also now says "work is optional at about 65.8: 9 months after the age you tapped", the thing sitting 2 missed. 390 and 1280. `C-fix3-ask-390.png`, `C-fix3-changed-390.png` |
| 9. Read my papers asks the pay rhythm first | Yes | A made-up pay stub: "A pay stub: 8 numbers read from the file." then "First: how often are you paid?" with four choices, none lit, no result and no Keep. 390. `C-fix9-papers-ask-390.png` |
| 18. The printed report | Yes, through the report's own button | "Print or save as a PDF" calls print once. On paper: white, 2 pages on Letter and on A4 from 390, 1280 and 1440, with background graphics on and off. The years table runs over the page break and its header row is on both pages. If I print from the browser's own menu without that button, I get 3 pages and page 1 is the Home screen (minor 25). `C-fix18-print-390-Letter-bgon.pdf` |

## Findings, ranked

### Blocker

None.

### Major

1. **The lit chip does not follow the box.** All the single web pages (seen on wage, commute, car, pocket, worthit), 390, 1280, 1440. A box that can stay empty starts at "0" with its "0" chip lit; typing 5 shows "05" and leaves "0" lit; after a chip tap and then a typed number, the chip stays lit while the answer uses the typed number. The page shows two answers to "what did I enter". `B-wage-chip-lit-390.png`
2. **Life Pyramid leaves out typed category amounts.** Web app, Budget, 390, 1280, 1440. Amounts typed straight into a category (no lines under it) raise the Budget total ($2,550 to $3,920) and never reach the pyramid ($1,770, "0 of 2 placed"). The share "on the basics" is then a share of part of my spending and the page does not say so. `B-pyramid-moved-390.png`
3. **pocket.html asks for the loan payment and then says nothing is owed.** 390, 1280, 1440. "What you own of it: $240,000 less $0 owed = $240,000" and "it counts as $240,000 you own" for a thing with a $1,100 loan payment. There is no box for what is owed. `B-pocket-390.png`
4. **The think-aloud bar covers things I need at 390.** Web app with ?think=1. The toast with Undo ("That moved the plan ... Undo") is behind the bar and cannot be tapped, and the lower rows of the More menu are under it. A toast is also behind it on Home at 1280. `B-think-planner-toast-390.png`, `B-think-planner-more-390.png`
5. **The game gives two ages for the same plan.** "Best case, likely, worst case" says "Your plan: About age 59, in 29 years". The FIRE dashboard and the Plan report say "FI age About 58" and "FI date: Dec 2054" (28 years). Same player, same day, 390, 1280, 1440. What if agrees with the 29 years. `C-range-390.png`, `C-fix18-report-screen-390.png`
6. **A guess that has reached its day is not on the Home I see first.** Game, Risk guesses, 390, 1280, 1440. The row "2 guesses you wrote down have reached their day" shows only after "See all of Home", far down the long page. A player who stays on the short Home is never asked, and the record never starts. `C-guesses-home-due-390.png`

### Minor

SLAM app (leftovers from the re-test)

1. Today's two: a retired client and a retired couple still get "Spending after work" with "Once work is optional, what will you spend compared to now?" (sitting 2's minor 14, listed as fixed). 390. `A-m14-retired-retspend-390.png`
2. After work stops, retired client: "Kinds of FI" on the same page still adds "$154k for health" ("FI: $273,867 ... Age 79") for a retired person holding $260,000. The builder has this as an open question. `A-retired-later-open-390.png`
3. One-page plan, "Spending by age" math: "Go-go: age 62 to 65: $3,300 + $1,580 health". $1,580 x 12 = $18,960, the first month's price, while the line above says $19,221 for the first year. `A-near-retired-onepage-open-390.png`
4. Web app, Taxes, itemized: typing $16,100 says "the $16,100 standard deduction is more than your $16,100"; a typed 0 says nothing. `A-N13-itemized-10000-390.png`
5. Today's two: after one answer the page says "You came by today. Today is done. These are here if you want more." with one still open, and "1 day in a row so far." is on the page twice. Also "✓ on target" on the one-page plan is close to a verdict. `A-N6-daily-390.png`

Web app

6. Life Pyramid: after moving a line, the section header keeps "100.0% on the basics" until a reload. `B-pyramid-moved-390.png`
7. Plan, Goals: Milestones says "1 milestone · 1 of 1 done" for a goal that is 40% funded. `B-tags-funded-390.png`
8. Account, purpose tag row at 390: six boxes stacked (name, price, month, amount, share, a month) with no labels. `B-tags-account-390.png`
9. stage.html and dreamline.html: "SLAM's own reading of the book, to be checked against it" and "as SLAM recalls the worksheet, to be checked against the book". Honest, but it reads as the builder's note to the builder. Who checks, me?
10. stage.html: "To match it, into stocks $30,000" is one step from advice, though the page says it is one author's view.
11. offer.html: the title asks "How strong", the page names "the one change that would lift it most", and when two changes tie it names one and does not say so.
12. worthit.html: "160 minutes of work a use", "240 minutes of work a use". Over 60 minutes, say hours.
13. worthit.html: the plan "on file" is the account page's My numbers only. A person with a full plan in the web app is told there is no plan. Two places hold "my plan".
14. commute.html: "the hourly pay you typed" after I tapped a chip.
15. account.html, My numbers: "In the healthy range. 20% or more is a strong pace." Verdict words. `B-account-mynumbers-390.png`
16. 401(k) details: "Fully vested after N years" and "Fully vested in" both show; a note says the first is not used. One box would do.
17. car.html: the 7% loan rate is lit from the start with no "typical" and no source, on a page where the insurance guess has both.
18. wage.html has no "Show the math" fold; its sister pages do.
19. Seen in passing, web app at 1280: the top bar cuts the client's name to three letters (sitting 1's minor 19, still there).
20. The single pages' rows with a ring in front ("○ 20% down $5,000") look like something to tap. I did not find out if they are.

The game

21. Advice that fits you now: three rules stop fitting at my step, the top shows one; a rule I follow that stops fitting at my step is described as "passed" or "still ahead", never as "stops fitting where you are". `C-unlearn-follow-unlearn-390.png`
22. Advice: the words carry numbers that are not mine ("a card at 25%" for a 24% card) and a state that is not mine ("With the number banked" 4.6 years before it). `C-unlearn-noor-390.png`
23. "Show the math" on Risk guesses, the advice sheet and the trade-off board ends with "Assumes 7% growth a year and 4% taken out a year", which those sheets do not use.
24. Best case, likely, worst case: the cards are "Lower growth", "Your plan", "Higher growth", so the three words of the title never come back, and the order is turned round. A line under the list does say "In the order lower, your plan, higher."
25. Plan report: printed from the browser's own menu, not the button, it is 3 pages and page 1 is the Home screen.
26. Menu, Find a tool: "tradeoff" as one word finds nothing; "trade-off" does.
27. Trade-off board: after each tap the whole board flashes and for a moment is wider than its sheet at 1280 and 1440. It settles within a second.

## QA scorecard

The 12 categories of QA.md. "pass" means I found nothing at 390, 1280 and 1440. Numbers point at the findings above (M = major, m = minor).

| Screen | Works | Right | One answer | Looks | Obvious | Findable | Easy | Words | Tells | Fits | Fast | Coachable |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| App: After work stops (N1, N4) | pass | pass | minor: m2 | pass | pass | pass | pass | pass | pass | pass | pass | pass |
| App: one-page plan (N3, N4) | pass | minor: m3 | pass | pass | pass | pass | pass | minor: m5 | pass | pass | pass | pass |
| App: Today's two (N5, N6, N7, N9) | pass | pass | pass | pass | pass | pass | pass | minor: m1, m5 | pass | pass | pass | pass |
| App: Your year so far (N8, N10) | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass |
| Web app: Plan, Goals (N2, N11, N12, N14, N15, tags) | pass | pass | minor: N11 partly, m7 | pass | pass | pass | pass | pass | pass | minor: m19 | pass | pass |
| Web app: Taxes, itemized (N13) | pass | pass | pass | pass | pass | pass | pass | minor: m4 | minor: m4 | pass | pass | pass |
| Web app: Budget, Life Pyramid | pass | major: M2 | major: M2 | pass | pass | pass | pass | pass | minor: m6 | pass | pass | major: M2 |
| Web app: 401(k) vesting | pass | pass | pass | pass | minor: m16 | pass | pass | pass | pass | pass | pass | pass |
| Web app: account purpose tags | pass | pass | pass | minor: m8 | minor: m8 | pass | pass | pass | pass | minor: m8 at 390 | pass | pass |
| Web app with ?think=1 | major: M4 | pass | pass | major: M4 | pass | pass | major: M4 | pass | pass | major: M4 at 390 | pass | pass |
| commute.html | pass | pass | major: M1 | pass | pass | pass | pass | minor: m14 | pass | pass | pass | pass |
| pocket.html | pass | major: M3 | major: M1, M3 | pass | pass | pass | pass | pass | pass | pass | pass | major: M3 |
| quadrant.html | pass | pass | major: M1 | pass | pass | pass | pass | pass | pass | pass | pass | pass |
| stage.html | pass | pass | major: M1 | pass | pass | pass | pass | minor: m9, m10 | pass | pass | pass | minor: m9 |
| dreamline.html | pass | pass | major: M1 | pass | pass | pass | pass | minor: m9 | pass | pass | pass | minor: m9 |
| offer.html | pass | pass | pass | pass | pass | pass | pass | minor: m11 | minor: m11 | pass | pass | pass |
| popup.html | pass | pass | major: M1 | pass | pass | pass | pass | pass | pass | pass | pass | pass |
| algebra.html | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass |
| regret.html | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass |
| couplestage.html | pass | pass | major: M1 | pass | pass | pass | pass | pass | pass | pass | pass | pass |
| worthit.html | pass | pass | major: M1; minor: m13 | pass | pass | pass | pass | minor: m12 | pass | pass | pass | minor: m13 |
| account.html, My numbers | pass | pass | minor: m13 | pass | pass | pass | pass | minor: m15 | pass | pass | pass | pass |
| car.html | pass | pass | major: M1 | pass | minor: m20 | pass | pass | minor: m17 | pass | pass | pass | minor: m17 |
| wage.html | pass | pass | major: M1 | pass | pass | pass | pass | pass | minor: m18 | pass | pass | minor: m18 |
| Game: Best case, likely, worst case | pass | pass | major: M5 | pass | minor: m24 | pass | pass | minor: m24 | pass | pass | pass | major: M5 |
| Game: The trade-off board | pass | pass | pass | minor: m27 | pass | minor: m26 | pass | minor: m23 | pass | pass | pass | pass |
| Game: Advice that fits you now | pass | minor: m22 | pass | pass | minor: m21 | pass | pass | minor: m22, m23 | minor: m21 | pass | pass | pass |
| Game: Risk guesses | pass | pass | pass | pass | pass | major: M6 | pass | minor: m23 | major: M6 | pass | pass | pass |
| Game: Home (the guess row) | pass | pass | pass | pass | pass | major: M6 | pass | pass | major: M6 | pass | pass | pass |
| Game: Start from one worry (fix 1) | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass |
| Game: A raise and your benefits (fix 2) | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass |
| Game: Your level, level 10 (fix 3) | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass |
| Game: Read my papers (fix 9) | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass |
| Game: Plan report on paper (fix 18) | pass | pass | major: M5 | pass | pass | pass | pass | pass | pass | minor: m25 | pass | pass |

## What I could not test or finish

- Anything that needs the live database or a real sign-in: saving to an account, sharing with a coach, and whether a think-aloud note arrives. Send note tried to post to the live database; my test stopped it before it left, so I only saw "Kept on this device".
- A real phone and a real finger. Everything was Chromium at the three widths with a mouse.
- Real paper and the browser's real print dialog. I made the PDF files and looked at the pages.
- Read my papers: I saw that the rhythm is asked first with nothing lit. My record of the result after tapping a rhythm was lost to a mistake in my own script, so I do not report on it.
- Fixes 1, 2 and 9 of the game were checked at 390 only; fix 3 at 390 and 1280; fix 18 at all three.
- The first made-up game player was loaded with a card that the game did not count as high-interest (my set-up left out a mark the game's own entry screen adds). I redid the advice sheet with that mark set. I did not redo the other three new rows with it.
- worthit.html's "33 days later": my hand sum lands on 31 to 32 days. I could not tell from the page which month-by-month rule it uses, so I left it as rounding.
- Whether the ring in front of the rows on the single pages can be tapped.
- Screen readers and keyboard-only use.
- For the Part B single pages I read every answer and ran the checks at all three widths, and looked at the pictures mostly at 390.

## Fixes (app)

Dec 27 2026, by the builder, in `app/` only. Tests named are in `app/test`. Seen again in the browser at 390 and 1280 on the retired client, the retired couple and the near-retired client.

- **Minor 1, fixed.** Today's two and the coach's list drop any question whose own condition no longer holds for that person (`askNext` in `js/math/coach.js`), and "Spending after work" is asked only of someone who has not stopped work, however the plan stores it (`working` in `js/flow.js`). Test: both retired clients, stored both ways, with the question skipped or left as a guess (`fix2.test.js`).
- **Minor 2, fixed.** One rule, one function (`onTop` in `js/math/after.js`): a retired person already on Medicare has those costs in the spending they gave. The FI number, Kinds of FI, the plan line, the replay, the savings each year (`retireways.js`) and the workbook's formula now all use it. The retired client's FI: $750,000 for everyday life, nothing on top, less $630,000 that comes in for life, so $120,000 needed (it was $273,867). A partner who is not on Medicare yet is still added, from 65. Tests: `fix2.test.js`, `export.test.js`; the hand sum for the retired person in `people.test.js` is redone and says why.
- **Minor 3, fixed.** When the price of cover goes up with age, the line says so: "$3,300 + $1,580 health = $4,880 a month at first (health cover costs more with age)".
- **Minor 5, the wrong part, fixed.** One question with several lines ("What is in place") counted as several things, so one answer said "Today is done". It is one thing now: "One done today. One more if you like." Test: `daily.test.js`.
- **Not changed.** "✓ on target" on the one-page plan (wording, the owner's call). "1 day in a row so far." twice on the page: not seen again. Seen in passing: After work stops still offers "My part-time work would cover my health insurance" to a retired person past 65, where it changes nothing.

QA, the 12 categories: Today's two, the one-page plan and After work stops pass all, but for Words on the one-page plan (minor: "on target").

## Fixes (web app)

Dec 27 2026. Each one was looked at in the browser at 390 and 1280, with nothing reaching the live database.

Major

- Major 1, the lit chip: fixed in the one number box every calculator page draws (`js/solo/shell.js`, `js/solo/box.js`). A chip is lit only when the box holds exactly its value, the chips follow each key, and "05" reads "5". Checked on every number box of wage, commute, car, pocket, worthit, couplestage and popup. `test/box.test.js`
- Major 2, the Life Pyramid: fixed. It reads the same category amounts as the Budget total (`js/lenses.js`), so an amount typed straight on a category is a row to place. The demo with the tester's five amounts: $3,140 in the pyramid and $780 of debt payments make the Budget's $3,920. `test/lenses.test.js`
- Major 3, pocket.html: fixed. "What is still owed on it" is always on the page. With a loan payment and nothing typed there, the page says to add it and shows no owned amount; $0 is an answer. `test/lenses.test.js`
- Major 4, the think-aloud bar: fixed. One slim row (58 px, was about 200): Add a note, Stop. The kinds and the line open on a tap. It sits under the menus and the toast, and the toast stands on top of it, also when it opens. `test/think.test.js`

Minor

- Minor 6, the pyramid's header: fixed, it follows every change without a reload.
- Minor 7, Milestones: fixed, the count says "1 of 1 named", which is what it counts. `test/box.test.js`
- Minor 9, stage.html and dreamline.html: fixed, the line says it is SLAM's own guess, not a quote from the book.
- Minor 10, stage.html: fixed, the row is "The gap between the two, in dollars", not "To match it".
- Minor 12, worthit.html: fixed, 90 minutes a use and up reads in hours.
- Minor 14, commute.html: fixed, "the hourly pay you gave".
- Minor 15, account.html, My numbers: fixed, "Inside the usual range. 20% or more is the saving part of the 50/30/20 budget." The tone check now catches this kind of label in the web app (`verdictIn` in `tools/tone/scan.mjs`, `test/tone.test.js`); it also found "Nice work" on aliyah.html, now gone.
- The "33 days later" on worthit.html: the number is right. The plan first fills the emergency fund (nothing is invested for those months), and a hand sum that invests $1,500 from the first month gives 31. Show the math now says the return, the amount a month and the months before it starts. `test/lenses.test.js` works both by hand.

Left as they are

- Minor 4 (itemized: the line for $16,100 and for $0), 8 (the purpose tag's six boxes with no labels at 390), 11 (offer.html names one change when two tie), 13 (the plan "on file" is the account page's only), 16 (two vesting boxes), 17 (car.html: the 7% loan rate has no source), 18 (wage.html has no Show the math), 19 (the client's name cut short at 1280).

## Fixes (game)

Dec 27 2026, the game's sitting 4. The numbers are those of "Findings, ranked".

- **Major 5, two ages for one plan. Fixed.** The game had two ways to count: the month-by-month plan (the emergency fund, high-interest debt and goals first, then invest) and a simple yearly count that leaves those out and so lands sooner. Now one function, `workOptional()` in `game/core/engine-life.js`, gives the months, the age and the rounding (the nearest year), and every screen that names the date reads it: Best case, likely, worst case, the FIRE dashboard, the session summary, the plan report, Home, Key numbers, Your two ages, the life map, Recalculating, the coach view, roots and branches, the money ideas, the words for a friend. The month-by-month plan is the one kept, because a planner pays the starter fund and high-interest debt before investing. For this player it is the later of the two. `game/tests/one-work-optional-age.js` reads it from each screen for each sample player and fails when a screen reads the simple count again. One place still has its own number, and names it: What it is / What it could be, which asks a different question (what the rest of your life costs, with the money spent down).
- **Major 6, the guess that reached its day. Fixed.** The row sits right under the four top numbers on the short Home, above Your next win, until you answer (`homeGuessNote` in `game/features/guesses.js`).
- **Minor 21, several rules stop fitting at one step. Fixed.** The top names each one (three at Pay off high-interest debt), a rule you follow comes first, and its card and the count say that it stops fitting at the step you are on.
- **Minor 22, numbers that are not yours. Fixed.** "A card at 25%" is your own highest rate when you gave one (24%), and words with no number when you did not. "With the number banked" no longer says it is so before it is.
- **Minor 23, "Assumes 7% growth". Fixed** on Risk guesses and on Advice that fits you now. It stays on the trade-off board: its money side does use both rates.
- **Minor 24, the words of the title. Fixed.** The cards read "Lower growth: the worst case", "Your plan: the likely case", "Higher growth: the best case".
- **Minor 25, printing from the browser's menu. Fixed.** 2 pages, with no Home, from 390, 1280 and 1440 (`node tools/game_shot.cjs <folder> firedash "" fxtab:report menupdf`). The same holds for My plan on one page. A print of Home after a printed report was empty before; it is whole now.
- **Minor 26, "tradeoff" as one word. Fixed.**
- **Minor 27, the board is wider than its sheet for a moment after a tap at 1280. Not fixed:** it is the way a sheet opens, it settles in under a second, and no number is hidden.
