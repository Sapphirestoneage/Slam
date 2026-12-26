# My money: fixes (one line per finding)

Screenshots of the fixed screens: /tmp/claude-0/s/858274643774/scratchpad/krug/money/fix/ (scripts run.cjs, s1.js, s2.js, port 8932).

1. FIXED. One rule, in math (new `app/js/math/payyear.js`: `payScope`, `stubInput`), read by both pages. Self-employed with no employer: My paycheck shows one card ("This page is for a paycheck from an employer", the year is on the Tax view, a button to it, a way to add "A job") and no stub, no refund (`app/js/screens/paycheck-year.js` `ownCard`). The Tax view no longer uses a paycheck typed by such a person, so it has no "Tax taken from your pay" and no "Amount you owe" line (`app/js/math/taxview.js` `taxInputs`). A paycheck plus a bigger year (a partner, own business as main work, retired): stub and W-2 show, the headline says "This page covers this one job" with a button to the Tax view. Paycheck is the whole year: the headline is now the Tax view's own sum (`paycheckYear`, one `projectYear` call for both pages; a test checks they end on the same number for every made-up household, with IRA, unemployment and a mid-year set). Variable pay: new tap "Is every paycheck the same? About the same / It changes" (`p.pay.varies`, default from "It varies" on the plan); the box becomes "Gross pay of a usual paycheck", the year carries a Guess pill and one line saying why. Other work on the sources list is named as not counted. Not done: a separate commission or bonus line (new feature).
2. FIXED. `app/js/screens/paycheck-year.js`: the fold is "Not a whole year of this paycheck?"; "How many more paychecks will you get this year?"; group "This job, so far this year" (gross pay so far, federal income tax so far, more behind a fold: state, city, taxed pay, Social Security pay); group "A job you left this year" (gross pay, federal tax taken, more behind a fold). Every box has an "i" that says which stub line to copy. The job left is new data (`p.taxx.prior`) and counts in the year's tax and in what was held back (`projectYear`, `app/js/math/paycheck.js`).
3. FIXED (math bug, test first). `projectYear`: every W-2 box is a year number. Box 17, 19 and 12 now add the year so far (the number given, or this paycheck's share of the so-far pay, marked "estimate"). The W-2 is this job only; a job left is kept out of it. New boxes for state and city tax so far. Test "a job with pay so far this year: every W-2 box is a number for the year" failed on the old math (box 17: 230.42, expected 2995.46) and passes now (`app/test/paycheck.test.js`).
4. FIXED BY THE TODAY FIXER (check at re-test).
5. FIXED BY THE TODAY FIXER (check at re-test).
6. FIXED. `app/js/math/stuff.js` `moneyIn`: with tax not yet taken out the row reads "A typical month, before the tax you set aside"; for self-employed and gig work the row is "Your pay from work", not "Your paycheck".
7. FIXED. `yearSoFar` (math/paycheck.js): the year uses the so-far set only when it is complete (paychecks to come, plus gross and federal tax for each group started). Until then the card says "Your year shows here once the boxes below are in" and lists what is still needed; no number, no W-2. The Tax view stays on the whole year until then. Tested.
8. FIXED in part. My paycheck now offers "Your plan counts $3,400 a paycheck. Use $3,285" (the real stub's net pay first when typed), which sets the plan's take-home (`homeOffer` in math, `homeCard` in screens/paycheck.js; only when both are paid on the same rhythm). LEFT: the "Taxes" fold on Money in still works its own estimate from take-home and the retirement answers; making it read the paycheck is a change to `taxes()` in tax.js that many screens use, so it needs the lead.
9. FIXED. `app/js/screens/ask.js` (two lines: the list of pages a question goes back to now has in, out, owe, have, paycheck; the foot link says "Back"), `app/js/math/stuff.js` and `app/js/screens/sections.js` (the Change and Add buttons pass their own page). Checked: Change on Money in, Next, lands on Money in.
10. FIXED. The federal, state and city lines typed from the real stub are the ones the year and the W-2 use (`projectYear`, tested); the compare fold says so in one line.
11. FIXED. `compare` (math/paycheck.js): when net pay is off by what the marked lines are off, the reason is "The lines marked above add up to the difference." Tested both ways.
12. FIXED. `moneyIn`: when pay varies, a row "A slow month" (amount, "Not added to the total", Change) sits under the typical month.
13. Four parts. (a) Today and What you owe dates: NOT A BUG. Both read `debtPlan`; at the same state both say Jun 2027 (checked in the browser). The tester's two shots were taken before and after the tax taps changed what is set aside. (b) FIXED: Net worth now says "What you have ($25,200) minus what you owe" (sections.js, `have().owned`). (c) FIXED: the Debt minimums row on Money out says "On top of the total above". (d) LEFT: the milestones on Goals and life (three on "Mar 2073", net worth against invested) are the life math, outside this batch; needs the lead.
14. FIXED in part. What you owe: "heavy" is now "heavy debt" and it, "little e" and the math line are glossary terms with a tap (plan-cards.js `debtCard`; little e also explained in the sentence). Also `.term` inside a small capital label now matches the label (base.css). LEFT: "Coast FI", "Quiet Quitting FI", "gates", "Pre-tax leans ahead", "Gut", "pass by pass" are on screens of other areas or need glossary entries the owner words.
15. LEFT. SEP IRA and solo 401(k) as account kinds are new kinds with their own rules (new feature, owner's call).
16. FIXED in part. "No amounts yet. Those come after a few more taps." no longer shows once a card has an amount (screens/ledger-add.js). LEFT: the four status pills and "Bank not picked yet" are the ledger's design.
17. LEFT. What belongs in the "Taxes" fold on Money in is the owner's decision.
18. FIXED. `app/screens.css`: the "Where to find it" fold shared a class with a small pill button; as a fold it is now a plain block with sentence text.
19. FIXED in part. An account balance marked Guess no longer counts as "in" (`app/js/math/gather.js`). LEFT: the health plan summary rule, and taking back a line the plan ticked itself.
20. FIXED. The 401(k) and Roth 401(k) lines lead with 3%, 5%, 6% and 10% of the gross pay as taps (`shareTaps` in math).
21. FIXED in part. Each added line has "Remove this line". LEFT: "Other, before tax" needs a payroll rule (which taxes it lowers) with a source.
22. LEFT. A two-column compare is a layout redesign.
23. FIXED. A tapped amount now shows in the box (screens/ledger-fields.js, one line, shared). "Same as here" on a stub line saves as Exact (`tapSt` in tax-fields.js). Other chips still save as Guess: that is the rule.
24. FIXED. Every W-2 box has an "i"; Box 12 reads "Box 12, code D: 401(k), before tax".
25. LEFT. A typed goal amount and names on the road are new features.
26. FIXED in part. An even year reads "About even: nothing to pay and nothing back". The Tax view says "the paychecks still to come, plus the year so far" when that is what it uses. Money in, Money out, What you owe, What you have and Goals and life have a Back button. LEFT: the order of the My money list (places.js, another fixer was in it).

## Tests and checks

- `npm run test:app`: 456 pass, 4 fail. Mine to flag: "the app is under 30,000 lines" (30,471 with all fixers; my part is about +400 lines, HEAD was about 29,200). Not mine: README does not name `js/math/docstatement.js`; `depth.test.js` "tuition.goal goes to life?goal=tuition"; the type check fails on `math/goalplans.js(74)`.
- `npm run check:app`: only the goalplans.js error above.
- `app/test/proof.test.js` passes; no expected answer was touched.
- `node tools/e2e/layout.cjs` was not run.
- Changed `app/test/stuff.test.js` (two expected links: from=in).

## Questions

1. The app is over its 30,000 line budget with all fixers' work. Raise the budget or cut where?
2. Money in > Taxes still estimates from take-home when a paycheck is in. Should `taxes()` read the paycheck (it moves many screens)?
3. A plan saved before today with "earlier" numbers reads them as this job so far (they were "everything before"). Fine for beta?
4. Self-employed people get no stub form at all. Is that right, or should they be able to rebuild a paycheck anyway?
