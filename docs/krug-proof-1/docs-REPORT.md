# Bring your documents (`#/docs`): usability test

Tester area: docs. Branch beta. Widths 390x844 and 1280x800. Nothing in the repository was changed.
Folder: /tmp/claude-0/s/858274643774/scratchpad/krug/docs/ (scripts `*.cjs`, test files in `files/`, screenshots in `shots/`).
Re-run: `node makedocs.cjs` (makes the documents), `node batch.cjs <household> <width>` (every document, with the
privacy check after each), then `w2 a1 q1 b1 c1 d1 e1 f1 g1 h1` for the single behaviours.

## 1. Households, tasks, results

15 tasks: 7 done, 5 done with trouble, 3 failed.

### cards (Maya Ortiz, 28, two cards and a student loan)
1. "Put my pay stub in so my pay stops being a guess." DONE. Read in under a second, 10 of 10 right. First thought:
   "that was fast, did it work?" because at 390 the note "Read your pay stub" and the Undo pill sit on top of the first
   value and its Yes button for about 10 seconds. Then: "ten Yes taps?" Then: "what is the Close button for?" (it is a
   label, not a button).
2. "Add my card statement so the plan has my real minimum and rate." FAILED. Balance, minimum and limit were read
   right, I tapped Yes three times, and the plan now holds a fourth debt: What you owe went from $30,700 to $38,100.
   The rate on the statement (26.24%) was not read and the new card shows "24.0% assumed". Nothing on the page asked
   which of my two cards this was.
3. "Add my student loan statement." DONE. 3 of 3 right, matched to the loan I already had, last 4 right.
4. "Give it my bank export." DONE WITH TROUBLE. One line: "25 dated rows were added to what your plan knows about
   your months." Nothing to check, nothing to say yes to, no balance. Under it sits "3 things from this document",
   which belongs to the card statement from before. I cannot tell what changed in my plan.
5. "I got a raise. Here is the newer stub." DONE WITH TROUBLE. Seven separate "Two sources say different things"
   questions, one per line of the stub. One of them offers "$190.77 from this file" for gross pay so far this year: the
   stub prints no such line, the number is my Social Security tax. I expected one question: "use the newer stub?"

### couple-kids (Dana and Chris Whitfield, two kids, mortgage)
1. "Put my pay stub in." FAILED with the file. The page says "This looks like a 401k, IRA or brokerage statement"
   and offers "Use it as a 401k..." or taps. It is a pay stub (gross, taxes, a 401(k) line, "Take home pay"). Tapping
   "Use it as" jumps to the 401k card, which then says "We could not find the numbers on this one". No way to say
   "no, it is a pay stub". Left: type nine numbers.
2. "Put in my W-2." DONE. 11 of 11 right. Hesitated at "Where you pay state income tax: Another state" (the form says OH).
3. "Put in last year's return." DONE. 8 of 8 right.
4. "Bank statement and mortgage statement" (my plan had $8,000 checking, a $349,000 mortgage at 6%). DONE. All
   read right, and the plan took the statement's numbers. It did not say it had replaced mine.
5. "Add the 401(k) statement." DONE WITH TROUBLE. Balance and both contributions right, but "Last 4 digits of the
   account: 0412". My statement says xxxxxx-xxx-0931. The account is now named "401(k) or 403(b) ending 0412".

### head-hsa (Renee Castillo, one child, HSA at work)
1. "I only have a scan of my stub." DONE. "We can't read this one. It looks like a scan or a photo. Here are the same
   things as taps." Clear. The "taps" are typing boxes.
2. "Now the real PDF stub, then finish my questions." DONE. 11 of 11 right. Open questions went from 5 to 2 (pay
   amount, how often and retirement saving were not asked again); with the benefits summary too, down to 1.
3. "W-2 and tax return." DONE WITH TROUBLE. W-2: 8 right, box 12 code D and code W missed. Return: "1 thing from this
   document" (how I file). AGI, taxable income and total tax, the three things the card promises, were not read and the
   page does not say they are missing.
4. "Add my card statement." FAILED. "We could not find the numbers on this one." On the W-2 card (the wrong card, on
   purpose) the same file gets "This looks like a card statement / Use it as a card statement", and tapping that lands
   on "We could not find the numbers" with "Bank statement" already picked.
5. "Benefits summary and 401(k) statement." DONE WITH TROUBLE. Match (50% up to 6%) and employer HSA ($500) right.
   Health cost per paycheck not read. 401(k): only "What your job put in $270"; the $9,000 balance and my own $540 missed.

## 2. Promises checked

| Promise | Result |
|---|---|
| Never uploaded | PASS. Every request recorded during 19 uploads x 2 widths. No POST or PUT at all. Local GETs only (pdf.js, modules), plus one GET to `twuxggigsfsdczsyvupk.supabase.co/rest/v1/question_edits` at app load (no body, nothing from a file). No SSN, account number or amount in any URL or body. |
| SSN removed, last 4 only | PASS. After each document `localStorage`, `sessionStorage`, page text and HTML were searched for xxx-xx-5678, xxx-xx-6789, xxx-xx-7890, xxx-xx-8901, xxx-xx-9012, xxx-xx-0123, xxx-xx-1234 and every full account, card and loan number (with and without dashes or spaces): none found. IndexedDB and caches empty. A CSV with account numbers and an SSN inside the description text also left nothing. (One last 4 is wrong: finding 11.) |
| Close until confirmed | PASS. Read values are stored `sure:false` / "close"; Yes makes them Exact. |
| Scan gets a clear message and the same fields | PASS for an image-only PDF. A JPG cannot be picked (finding 13). |
| A document value replaces a guess | PASS. Take-home guess $1,600 became $1,750, Money in $3,467 to $3,792. |
| Two documents that disagree show both and ask | PASS, with trouble (findings 5, 6). |
| Question flow skips what a document filled | PASS. 5 open to 2 after a stub, to 1 after the benefits summary. |

### Read rate (values printed on my documents that the card says it fills)

| Kind | Files | Right | Wrong | Missed |
|---|---|---|---|---|
| Pay stub | 4 (3 layouts + the raise) | 29 | 1 (a year-to-date figure that is not on the stub) | 10 (layout C: all 9, file refused as a 401k statement; "Bi-Weekly" on the raise stub) |
| W-2 | 2 | 19 | 0 | 2 (box 12 code D and W when printed as "12a Code D" over the amount) |
| Form 1040 | 2 | 9 | 0 | 6 (the "Line 11 Adjusted gross income: 59,540." layout: only filing status read) |
| Bank statement PDF | 1 | 4 + 9 rows | 0 | 0 |
| Bank CSV | 1 | 25 of 25 rows | 0 | 1 (ending balance) |
| Card statement | 2 | 3 | 0 | 5 (APR in a table; all 4 values of the box layout) |
| 401(k) statement | 2 | 5 | 1 (last 4 digits) | 2 (balance, own contributions) |
| Loan statement | 2 | 7 | 0 | 0 |
| Benefits summary | 1 | 3 | 0 | 3 (cost per paycheck, deductible, out-of-pocket maximum) |
| Scan (image-only PDF) | 1 | refused with the right message | | |
| Total | 18 | 79 + rows | 2 | 29 |

## 3. Findings, most serious first

**Blocks the task**

1. A card statement makes a new debt instead of filling the one already there. cards, 390 and 1280, docs then What
   you owe. Statement: card ending 4407, $7,400 (the household already has a $7,400 card). After three Yes taps the
   plan has a fourth debt "Credit card ending 4407 · 24.0% assumed", What you owe $30,700 to $38,100, credit used 82%.
   Expected: "Which card is this?" with my two cards, or a match on the balance. `shots/cards-1280-03-owe.png`,
   `shots/cards-1280-02-cards-card-statement.png`.
2. A pay stub is refused as "a 401k, IRA or brokerage statement", and the way out is a dead end. couple-kids, both
   widths. "Use it as a 401k..." leads to "We could not find the numbers on this one" on another card. No "It is a pay
   stub, read it anyway". `shots/couple-kids-390-01-couple-paystub-C.png`, `shots/couple-kids-390-01-stub-used-as-401k.png`.
3. A card statement with label-over-value boxes cannot be read, and the page contradicts itself. head-hsa, both
   widths. Own card: "could not find the numbers". W-2 card: "This looks like a card statement / Use it as a card
   statement", then "could not find the numbers" with Bank statement preselected.
   `shots/head-hsa-390-06-head-card-statement.png`, `shots/head-hsa-1280-04-wrong-doc.png`, `shots/head-hsa-1280-05-use-as-card-view.png`.

**Slows the person**

4. A partly read document does not say what it missed. Return: "1 thing from this document" with AGI, taxable
   income and total tax silently absent; the same for W-2 box 12, the 401(k) balance, the card APR. Expected: "Not
   found on this file: ..." with an Enter it. `shots/head-hsa-390-04-head-1040.png`, `shots/head-hsa-390-07-head-401k.png`.
5. A number that is not on the paper is offered as read. Raise stub: "Gross pay so far this year $190.77" (the Social
   Security amount), also offered as "from this file" against the true $72,115.50. `shots/cards-390-01-stubB-alone.png`,
   `shots/cards-390-05-cards-paystub-B-disagree.png`.
6. A newer pay stub is seven "Two sources say different things" questions. No "use the newer one for all", and the
   stubs' dates are not shown, so I cannot tell which is "from before". `shots/cards-390-03-disagree-view.png`.
7. "Close" is three things on this page: the status chip beside Yes (looks like a button, is not), the button that
   shuts a term sheet, and "Close the taps". First read of the chip is "close this row".
   `shots/cards-390-02-stub-read.png`, `shots/head-hsa-390-01-i-takehome.png`.
8. "Enter it by taps" opens typing boxes: 57 inputs across the seven cards, no amount chips, no percent chips for the
   match. Only how often, kind and state are taps. My paycheck has chips for the same fields.
   `shots/couple-kids-390-02-stub-taps.png`, `shots/head-hsa-390-03-all-taps-open.png`.
9. At 390 the "Read your pay stub" note and the Undo pill cover the first value and its Yes / Change for about 10
   seconds, and the pill is cut to "Undo: Read your ...". The note also follows to the next page.
   `shots/cards-390-01-stub-just-after.png`, `shots/cards-1280-03-owe.png`.
10. Ten or eleven Yes taps per document, no "Yes, all of these", and nothing folds away after it is confirmed: after
    seven documents the page is 5,289 px tall at 390. `shots/head-hsa-390-08-head-card-statement.png`.
11. Wrong last 4 digits: xxxxxx-xxx-0931 is shown and saved as "ending 0412". `shots/couple-kids-390-05-couple-401k.png`.
12. The bank CSV gives nothing to check: one sentence, no months, no totals, no balance, and a stale "3 things from
    this document" under it from the earlier card statement. `shots/cards-390-04-cards-bank-csv.png`. (Seen in storage
    only, not on screen: the student loan payment, transit pass, mortgage and tuition rows were all filed under fun.)
13. The page never says which files work. The picker takes only PDF and CSV, so a phone photo is greyed out with no
    reason given; a JPG forced in gets "We could not find the numbers", not the scan message.
    `shots/head-hsa-1280-03-photo-jpg-on-w2.png`.

**Polish**

14. After a scan fails and a good file is then read, the tap form stays open under the read values: every pay stub
    field twice. `shots/head-hsa-390-02-head-paystub-D.png`.
15. Labels in mixed case where a term is inside: "Take-home pay OF ONE PAYCHECK", "Match: WHAT YOUR JOB ADDS...",
    "LINE 12: standard deduction OR itemized deductions". `shots/head-hsa-390-03-all-taps-open.png`.
16. "Where you pay state income tax: Another state" for a W-2 that says OH or AZ. `shots/couple-kids-390-02-couple-w2.png`.
17. A term sheet ("i") does not close on Escape or a tap outside, only on its Close button.
18. A number I changed by hand still reads "From your pay stub", goes straight to Exact with no Guess / Close / Exact
    choice, and later appears as "$2,900.00 from your pay stub from before". `shots/cards-390-02-change-saved.png`.
19. When a statement replaces a number I had given ($8,000 to $9,500 checking; mortgage $349,000 at 6% to $355,000 at
    5.75%; single to married) the page does not say what it replaced. `shots/couple-kids-1280-04-couple-bank-statement.pdf.png`.
20. "Only the numbers are kept": merchant names from the CSV are kept too (`seen` in `slam_plan_v1`).
21. Undo of a picked side ("Picked: Take-home pay") puts the old number back but the question does not come back.
22. Benefits summary promises "health costs"; only the premium has a field, and it was not read.
23. "Still need these 21" counts W-2 boxes 3 and 5 and the stub's tax lines as needed, while My paycheck says
    "Taxes are worked out for you". "Kept for the tax view" on most rows is not explained.

## 4. Rule checklist

| Rule | Result |
|---|---|
| Buttons look like buttons | Finding 7 (the Close chip looks like one) |
| Inputs have visible borders | Pass (2px) |
| Slim or collapsed by default | Pass when empty; finding 10 after documents; finding 14 |
| Tap over type | Finding 8 |
| Every typed number can be marked Guess / Close / Exact | Pass in the tap forms; finding 18 for Change |
| Show the math on results | Not applicable on this page (present on What you owe) |
| Money words have an "i" | Pass (dotted terms open a sheet); finding 17 |
| No red | Pass (computed colours scanned on every state; amber left bar only) |
| No verdict words, no em dashes, no "probability" | Pass on docs and gather |
| Copy from the person's side | Pass mostly; findings 16, 23 |
| No NaN, undefined, null, empty number boxes | Pass |
| Numbers make sense | Findings 1, 5, 11 |
| Filler, mismatched labels, dead ends | Findings 2, 3, 8, 12 |
| Console errors, page errors | None in any run |
| Sideways scroll at 390 and 1280 | None |

## 5. What worked well

- Privacy holds: nothing leaves the device and no SSN or full account number survives, even from CSV free text.
- Table-style stubs, W-2s, the 1040, bank and loan statements read fast and right, and the questions really do skip what was filled.
- The scan message is plain and the fallback is right there; Undo works on every step.
