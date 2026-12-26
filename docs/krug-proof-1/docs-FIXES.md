# Bring your documents: fixes

Counts: 16 FIXED, 1 fixed by another fixer, 6 LEFT (two of them partly fixed). Tests: app/test/docread.test.js 27 of 27
(10 new, each fails on the code before the fix; fixtures in app/test/docs.fixtures.js, invented names, plain lines).

1. FIXED. A statement never picks its own card, loan or account when the plan has some and none carries its last 4.
   The page asks "Which card is this?" (the plan's cards with their balance, nearest balance first, and "A new
   card") and writes nothing until the tap. Same for loans and accounts ("Which loan / account is this?"), and in the
   tap fields. The choice is kept with the value (`p.docs.values[k].line`), so Yes, Change and a later statement go to
   the same line. The APR on the statement is read (finding 4/7) and replaces the assumed rate. Checked in the
   browser: cards household stays at 3 debts, card shows 26.24%. `math/docfields.js` (whichLine, take/keep/enter
   with the line), `screens/docs.js`, `screens/docs-ask.js`, `screens/docs-taps.js`, `js/types.js`, PLAN.md.
2. FIXED. The pay stub layout is told as a pay stub ("Statement of earnings", "Take home pay", W/H, OASDI count; a
   401(k) line alone no longer wins). And the way out is never a dead end: "This looks like X" now has "It is
   something else" with every kind as a tap, and "We could not find the numbers" offers the same taps.
   `math/docread.js`, `screens/docs-ask.js`.
3. FIXED. A statement printed as boxes (labels on one line, amounts under them) is read: balance, minimum, limit
   and the purchase APR, never the cash advance APR; a count that does not fit is left alone. `math/docstatement.js`,
   `math/docpaper.js` (under).
4. FIXED. After a read the card says "Not found on this paper: ..." with those fields as "Enter it" rows right
   there. `math/docfields.js` (openFields), `screens/docs.js`. Fields not every paper prints are not listed.
5. FIXED. The year so far is only read when it stands right beside this period's amount; the Social Security
   amount of the next column is no longer taken. Regression test with the layout. `math/docpaper.js` (after).
6. FIXED. The same kind of paper with other numbers gives one question, with before and this file for each line:
   "Yes, use this file for all N" / "No, keep the one from before" / "Pick one by one". The stubs' dates are still
   not shown (no date is kept from a file), so the question asks "Is this file the newer pay stub?".
   `screens/docs-ask.js`. Also "Bi-Weekly" under PAY FREQUENCY is read now.
7. FIXED on this page: an unconfirmed row has no "Close" pill (it asks "Is this right?" with Yes), Exact shows once
   confirmed; "Close the taps" is "Hide the taps". The Close button of the term sheet is terms.js, not this area.
8. FIXED. "Enter it by taps" shows only the fields still missing, each a slim "Enter it" row (0 typing boxes until
   one is opened; one open at a time), the rest under "More, if your paper shows it (N)". Opened, a field has the
   app's number picker: amounts to tap first where the app has them (gross pay, the deduction lines, card and loan
   rates, the match), then the box and Guess / Close / Exact. Taxes, balances and W-2 boxes have no amounts to tap
   (the app has none for them). `screens/docs-taps.js`, `screens.css`.
9. LEFT: with the today fixer (the toast and the Undo pill are ui.js).
10. FIXED. Under the list, after the last value: "Yes, all N of these are right". It never covers a value two
    sources disagree on. The list folds shut once nothing waits ("N things read here, all checked"). It is a
    button under the list, not a check that the person scrolled: say if that is not strict enough and it comes out.
11. FIXED. xxxxxx-xxx-0931 gives 0931. `scrub` was made stricter, not weaker: groups joined by dashes are cut whole
    (before, "****0412-778-0931" stayed in the line), a CSV line is scrubbed again after its commas go (an account
    number between two commas stayed in the line in memory). Tests added. `math/docread.js`, `math/docpaper.js`.
12. PARTLY FIXED. The CSV's ending balance is read (balance after the newest row) and shown with Yes / Change, after
    "Which account is this?"; the note names the months; the fold says "N things read here". The kind of account
    and its last 4 are no longer taken from a row ("TRANSFER TO SAVINGS" made it a savings account). LEFT: the rows
    filed under fun (math/actual.js and data/places.json, the bank files area).
13. FIXED. The page says what works (a PDF with text, or a CSV) and that a photo or scan cannot be read yet. The
    picker takes images too, and a picked photo gets "We can't read a photo yet..." and the taps.
14. FIXED. A good read closes the taps a scan had opened.
15. FIXED on this page: a term inside a field label keeps the label's capitals. `screens.css`.
16. LEFT. The plan's state answer has four choices (New York City, New York State, no income tax, another state);
    showing "OH" needs a new answer. Owner's call.
17. Fixed by another fixer (terms.js in the working tree closes on Escape and a tap outside). Not touched by me.
18. FIXED in part. A number typed over a read one is "Your own number" from then on, and a later file asks "your
    own number" against "this file". LEFT: Guess / Close / Exact for Change (a typed correction stays Exact).
19. LEFT, partly covered: the "Which account is this?" taps show the balance the plan holds now, before anything is
    replaced. No "replaced $8,000" line after the fact.
20. FIXED. The copy says: "Only the numbers are kept, and from a bank file the names of the places you paid."
21. LEFT. Undo puts the number back; the question lives in the page's memory only. Needs the store to tell the page.
22. FIXED. "Your cost per paycheck" under the plan's name is read; the card says "what health insurance costs each
    paycheck". Deductible and out-of-pocket maximum have no field (a new feature).
23. LEFT. Which W-2 boxes count as "still needed", and the words "Kept for the tax view": owner's call.

Also read now (finding 7 of the lead): W-2 box 12 as "12a Code D" over its amount; Form 1040 as "Line 11 ...:
59,540."; 401(k) "Total account balance" and "Employee deferrals".

New files: js/math/docstatement.js (readers of the statements, split from docpaper.js for the 400 line limit),
js/math/doccheck.js (checklist, valuesOf, show, split from docfields.js), js/screens/docs-ask.js. All in README.md.

Questions
- The app is over its 30,000 line budget (31,089; HEAD was about 29,300; this area added about 580 lines).
- Is "Yes, all N" under the list strict enough for "after the person has scrolled the values"?
- Two cards with the same name show as "Credit card $7,400.00 in your plan now" / "Credit card $2,300.00": enough?
