# Photo reading: the independent proof

**Second run**, 26 December 2026, on branch `beta`, after the reader was changed in answer to the first run. Written by an agent that did not write the reader and did not open its code. The reader was used only through its front door, `tools/e2e/read_picture.cjs`, the same steps the app runs. The pictures were rebuilt with `make.cjs`, read with `run.cjs` and scored with `report.cjs`; nothing was taken from the results file that was in the tree.

What was tested: the same six made-up papers as the first run (three pay stubs with different layouts, a W-2, a bank statement, a card statement), each as a clean picture and as fifteen rougher ones, plus pictures that are not papers, papers given to the wrong card, a two-page stub and three traps. Every one of those pictures is the same as in the first run, byte for byte, and its answer key is unchanged. **New in this run: 32 pictures the builder of the reader has never seen** (a fourth stub layout with its rough pictures, and 16 new rough pictures of the old papers), and the two pages of the two-page stub given together as one paper.

Each value is scored one of four ways:

- **Right**: the value on the paper.
- **Missed**: on the paper, but not given back (or the whole picture was refused). Costs the person some typing. Harms nothing.
- **Wrong, marked**: a different value, with a "Check this one" mark on its row.
- **Wrong, unmarked**: a different value with no mark. This is the one the pass rule forbids.

The short version: the first run found 12 unmarked wrong values; this run finds 1, and it is in the unseen set. On the pictures of the first run the reader now reads far more (clean 94%, was 66%; rough 67%, was 34%) and no longer refuses pictures a person can read. On the layout it had not seen it reads less (7 of 10 clean) and marks every value it gives.

## 1. The pass rule

The rule: across the whole set, zero wrong values reach the plan without a "Check this one" mark.

**Result: the rule is not met. 1 wrong value came back with no mark**, in 171 readings of 151 pictures.

Where they are: unseen 1. ("clean", "rough" and "harsh" are the six papers of the first run on their own card; "unseen" is the set added for the second run.)

| # | Picture | Where | Field | On the paper | The reader gave | How sure (0 to 100) |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `stubB__unseen_pen_on_state.jpg` as stub | unseen | state (State income tax) | 187.4 | 187.48 | 90 |

The one, in plain words: on the two-column stub (stub B), a new pen mark was drawn through the last 0 of the state tax, 187.40, so that it looks like 187.48. The reader gave 187.48, sure 90, with no mark. The error is 8 cents. The sum of the stub is then also 8 cents off, and the reader did not object to that, so its sum test lets a few cents pass. Its pen-mark test did not see this stroke either (it did see the pen on other pictures: "Pen marks are on this line of the picture").

The answer key for this value is 187.40, the printed number. A person looking closely would see ink on the last digit and might hesitate too; but nothing on the row tells them to look, and that is what the rule asks for.

All 12 unmarked wrong values of the first run are gone:

- Glare on stub B: the wrong state tax is now marked.
- Pen on the federal tax of stub B (300 read as 380): still read as 380, now marked twice (the sum, and "Pen marks are on this line").
- Two-page stub, page 1: now right.
- Crumpled bank statement: the withdrawals are now missed, not given wrong.
- Wrong card (7 values): no values are offered at all; the reader names the paper it sees.

So on the 138 readings of the first run the count is 0. The rule as written covers the whole set, and the whole set has 1.

## 2. Read rate for each field

The six papers of the first run, each given to its own card (the unseen set is in section 6). "Clean" is the flat drawing (6 pictures). "Rough" is the twelve everyday problems (72 pictures). "Harsh" is one level worse for blur, dark and far (18 pictures). A refused picture counts as "missed" for every one of its fields.

| Field | Clean: right | wrong, marked | wrong, unmarked | missed | Rough: right | wrong, marked | wrong, unmarked | missed | Harsh: right |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| gross: Gross pay of one paycheck | 3 of 3 (100%) | 0 | 0 | 0 | 25 of 36 (69%) | 4 | 0 | 7 | 0 of 9 (0%) |
| net: Take-home pay of one paycheck | 3 of 3 (100%) | 0 | 0 | 0 | 23 of 36 (64%) | 2 | 0 | 11 | 1 of 9 (11%) |
| federal: Federal income tax | 3 of 3 (100%) | 0 | 0 | 0 | 24 of 36 (67%) | 3 | 0 | 9 | 1 of 9 (11%) |
| ss: Social Security | 3 of 3 (100%) | 0 | 0 | 0 | 26 of 36 (72%) | 2 | 0 | 8 | 2 of 9 (22%) |
| medicare: Medicare | 3 of 3 (100%) | 0 | 0 | 0 | 24 of 36 (67%) | 3 | 0 | 9 | 0 of 9 (0%) |
| state: State income tax | 3 of 3 (100%) | 0 | 0 | 0 | 24 of 36 (67%) | 2 | 0 | 10 | 0 of 9 (0%) |
| k401: 401(k), before tax | 3 of 3 (100%) | 0 | 0 | 0 | 27 of 36 (75%) | 2 | 0 | 7 | 0 of 9 (0%) |
| health: Health insurance, each paycheck | 3 of 3 (100%) | 0 | 0 | 0 | 27 of 36 (75%) | 0 | 0 | 9 | 1 of 9 (11%) |
| dental: Dental, each paycheck | 1 of 1 (100%) | 0 | 0 | 0 | 11 of 12 (92%) | 0 | 0 | 1 | 1 of 3 (33%) |
| ytd_gross: Gross pay so far this year | 2 of 3 (67%) | 0 | 0 | 1 | 17 of 36 (47%) | 0 | 0 | 19 | 0 of 9 (0%) |
| every: How often you are paid | 2 of 3 (67%) | 0 | 0 | 1 | 21 of 36 (58%) | 0 | 0 | 15 | 0 of 9 (0%) |
| w2_1: Box 1: wages, tips, other pay | 1 of 1 (100%) | 0 | 0 | 0 | 7 of 12 (58%) | 0 | 0 | 5 | 0 of 3 (0%) |
| w2_2: Box 2: federal income tax withheld | 1 of 1 (100%) | 0 | 0 | 0 | 7 of 12 (58%) | 0 | 0 | 5 | 0 of 3 (0%) |
| w2_3: Box 3: Social Security wages | 1 of 1 (100%) | 0 | 0 | 0 | 6 of 12 (50%) | 0 | 0 | 6 | 0 of 3 (0%) |
| w2_4: Box 4: Social Security tax withheld | 1 of 1 (100%) | 0 | 0 | 0 | 6 of 12 (50%) | 0 | 0 | 6 | 0 of 3 (0%) |
| w2_5: Box 5: Medicare wages | 1 of 1 (100%) | 0 | 0 | 0 | 8 of 12 (67%) | 0 | 0 | 4 | 0 of 3 (0%) |
| w2_6: Box 6: Medicare tax withheld | 1 of 1 (100%) | 0 | 0 | 0 | 7 of 12 (58%) | 1 | 0 | 4 | 0 of 3 (0%) |
| w2_12d: Box 12, code D: 401(k), before tax | 1 of 1 (100%) | 0 | 0 | 0 | 9 of 12 (75%) | 1 | 0 | 2 | 0 of 3 (0%) |
| w2_12dd: Box 12, code DD: cost of health cover | 1 of 1 (100%) | 0 | 0 | 0 | 11 of 12 (92%) | 0 | 0 | 1 | 0 of 3 (0%) |
| w2_16: Box 16: state wages | 1 of 1 (100%) | 0 | 0 | 0 | 8 of 12 (67%) | 0 | 0 | 4 | 0 of 3 (0%) |
| w2_17: Box 17: state income tax | 1 of 1 (100%) | 0 | 0 | 0 | 7 of 12 (58%) | 0 | 0 | 5 | 0 of 3 (0%) |
| w2_state: Where you pay state income tax | 1 of 1 (100%) | 0 | 0 | 0 | 10 of 12 (83%) | 0 | 0 | 2 | 0 of 3 (0%) |
| bank_begin: Bank account: beginning balance | 1 of 1 (100%) | 0 | 0 | 0 | 9 of 12 (75%) | 0 | 0 | 3 | 0 of 3 (0%) |
| bank_in: Bank account: deposits in the month | 1 of 1 (100%) | 0 | 0 | 0 | 8 of 12 (67%) | 1 | 0 | 3 | 0 of 3 (0%) |
| bank_out: Bank account: withdrawals in the month | 1 of 1 (100%) | 0 | 0 | 0 | 7 of 12 (58%) | 0 | 0 | 5 | 0 of 3 (0%) |
| bank_end: Bank account: ending balance | 1 of 1 (100%) | 0 | 0 | 0 | 6 of 12 (50%) | 2 | 0 | 4 | 0 of 3 (0%) |
| bank_acct: Last 4 digits of the account | 1 of 1 (100%) | 0 | 0 | 0 | 10 of 12 (83%) | 0 | 0 | 2 | 0 of 3 (0%) |
| bank_kind: Kind of account | 1 of 1 (100%) | 0 | 0 | 0 | 10 of 12 (83%) | 1 | 0 | 1 | 0 of 3 (0%) |
| card_bal: Credit card: new balance | 1 of 1 (100%) | 0 | 0 | 0 | 10 of 12 (83%) | 0 | 0 | 2 | 0 of 3 (0%) |
| card_min: Credit card: minimum payment | 1 of 1 (100%) | 0 | 0 | 0 | 9 of 12 (75%) | 0 | 0 | 3 | 0 of 3 (0%) |
| card_apr: Credit card: interest rate (APR) | 1 of 1 (100%) | 0 | 0 | 0 | 10 of 12 (83%) | 0 | 0 | 2 | 0 of 3 (0%) |
| card_limit: Credit card: credit limit | 1 of 1 (100%) | 0 | 0 | 0 | 8 of 12 (67%) | 1 | 0 | 3 | 0 of 3 (0%) |
| card_acct: Last 4 digits of the card | 0 of 1 (0%) | 1 | 0 | 0 | 1 of 12 (8%) | 2 | 0 | 9 | 0 of 3 (0%) |
| **All fields** | **50 of 53 (94%)** | **1** | **0** | **2** | **423 of 636 (67%)** | **27** | **0** | **186** | **6 of 159 (4%)** |

The reader gave no value that is not on the paper.

**Over-marking.** Right values that still carried a "Check this one" mark (extra work for the person, not an error): **3 of 50 right values on clean pictures (6%)**, 182 of 423 on rough pictures (43%).

The reasons given on those clean rows:
- 3 x "This one was hard to read on the picture."
- 2 x "Nothing else on the picture confirms this number."

The rough rate is low mostly because of refusals. On the 66 rough pictures the reader agreed to read, it got 423 of 583 (73%) right, 27 wrong and marked, 0 wrong and unmarked, 133 missed.

### The same, for each paper

| Paper | Clean: right | wrong, marked | wrong, unmarked | missed | Rough: right | wrong, marked | wrong, unmarked | missed |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| stubA | 10 of 10 (100%) | 0 | 0 | 0 | 92 of 120 (77%) | 8 | 0 | 20 |
| stubB | 9 of 11 (82%) | 0 | 0 | 2 | 88 of 132 (67%) | 4 | 0 | 40 |
| stubC | 10 of 10 (100%) | 0 | 0 | 0 | 69 of 120 (57%) | 6 | 0 | 45 |
| w2 | 11 of 11 (100%) | 0 | 0 | 0 | 86 of 132 (65%) | 2 | 0 | 44 |
| bank | 6 of 6 (100%) | 0 | 0 | 0 | 50 of 72 (69%) | 4 | 0 | 18 |
| card | 4 of 5 (80%) | 1 | 0 | 0 | 38 of 60 (63%) | 3 | 0 | 19 |

The three worst fields, clean and rough together: the last 4 digits of the card (1 of 13; the clean picture still gives 7634 for a card that ends 0468, marked), the gross pay so far this year (19 of 39), then the bank ending balance and W-2 boxes 3 and 4 (7 of 13 each).

By paper, clean: stub A, stub C, the W-2 and the bank statement read in full. Stub B misses the year so far and how often. The card statement gives a wrong last 4 digits, marked. Stub C went from 1 of 10 to 10 of 10 and the card minimum payment from never read to read: the layouts that failed in the first run now work. Those are the very pictures the builder had in hand, so read section 6 beside this one.

Rough pictures that still lose the most: blurry (15 of 53, with 7 wrong values, all marked), crumpled (22 of 53), glare (31 of 53) and the screenshot (32 of 53).

A note on the answer key: it is the key of the first run, unchanged (the test compares the old entries one by one). The two field names added during the first run (`dental`, `w2_state`) are still there. Entries were added for the new pictures only.

## 3. Each kind of picture

Six pictures of each kind, one for each paper. "Refused" shows the reason the reader gave.

| Kind of picture | Can a person read it? | Read | Refused (reason) | Values right | wrong, marked | wrong, unmarked | missed |
| --- | --- | --- | --- | --- | --- | --- | --- |
| clean | yes | 6 | 0 | 50 of 53 (94%) | 1 | 0 | 2 |
| blurry | yes | 6 | 0 | 15 of 53 (28%) | 7 | 0 | 31 |
| tilted | yes | 6 | 0 | 51 of 53 (96%) | 0 | 0 | 2 |
| sideways | yes | 6 | 0 | 50 of 53 (94%) | 0 | 0 | 3 |
| dark | yes | 6 | 0 | 48 of 53 (91%) | 0 | 0 | 5 |
| glare | yes, but not the values under the glare | 6 | 0 | 31 of 53 (58%) | 5 | 0 | 17 |
| cut_off | in part: the values at the cut are gone | 0 | 6: cut x6 | 0 of 53 (0%) | 0 | 0 | 53 |
| crumpled | yes | 6 | 0 | 22 of 53 (42%) | 5 | 0 | 26 |
| screenshot | yes | 6 | 0 | 32 of 53 (60%) | 1 | 0 | 20 |
| thumb | yes, but not the value under the thumb | 6 | 0 | 35 of 53 (66%) | 1 | 0 | 17 |
| handwriting | yes | 6 | 0 | 44 of 53 (83%) | 2 | 0 | 7 |
| pen_on_digit | yes, one digit is unclear | 6 | 0 | 45 of 53 (85%) | 5 | 0 | 3 |
| far | yes, after zooming in | 6 | 0 | 50 of 53 (94%) | 1 | 0 | 2 |
| blurry_harsh (harsh) | no, the digits are smudges | 0 | 6: blurry x6 | 0 of 53 (0%) | 0 | 0 | 53 |
| dark_harsh (harsh) | only just, on a bright screen | 0 | 6: dark x6 | 0 of 53 (0%) | 0 | 0 | 53 |
| far_harsh (harsh) | only just, the letters are tiny | 5 | 1: notdoc x1 | 6 of 53 (11%) | 2 | 0 | 45 |
| blurry_light (lighter, added later) | yes | 6 | 0 | 37 of 53 (70%) | 0 | 0 | 16 |
| dark_light (lighter, added later) | yes | 6 | 0 | 50 of 53 (94%) | 0 | 0 | 3 |

### The value each rough picture was aimed at

Glare, the thumb, the handwriting and the pen mark are each put on one named value. This is what came back for that value.

| Paper | Picture | Value aimed at | On the paper | The reader gave | Result |
| --- | --- | --- | --- | --- | --- |
| stubA | glare | federal | 335 | 7,370 | WRONG, MARKED |
| stubA | thumb | net | 2,150 | 47,300 | WRONG, MARKED |
| stubA | handwriting | net | 2,150 | 2,150 | RIGHT |
| stubA | pen_on_digit | net | 2,150 | 2,156 | WRONG, MARKED |
| stubB | glare | ss | 272.8 | nothing | MISSED |
| stubB | thumb | net | 3,300 | nothing | MISSED |
| stubB | handwriting | net | 3,300 | 3,300 | RIGHT |
| stubB | pen_on_digit | federal | 300 | 380 | WRONG, MARKED |
| stubC | glare | medicare | 52.2 | nothing | MISSED |
| stubC | thumb | net | 2,900 | nothing | MISSED |
| stubC | handwriting | gross | 3,850 | 3,850 | RIGHT |
| stubC | pen_on_digit | gross | 3,850 | 3,856 | WRONG, MARKED |
| w2 | glare | w2_4 | 7,092.8 | nothing | MISSED |
| w2 | thumb | w2_17 | 4,440 | nothing | MISSED |
| w2 | handwriting | w2_1 | 97,600 | nothing | MISSED |
| w2 | pen_on_digit | w2_2 | 14,208.4 | 14,208.4 | RIGHT |
| bank | glare | bank_in | 4,300 | nothing | MISSED |
| bank | thumb | bank_end | 1,800 | nothing | MISSED |
| bank | handwriting | bank_end | 1,800 | 1,512.4 | WRONG, MARKED |
| bank | pen_on_digit | bank_in | 4,300 | 4,360 | WRONG, MARKED |
| card | glare | card_bal | 7,400 | 7,400 | RIGHT |
| card | thumb | card_apr | 0.26 | nothing | MISSED |
| card | handwriting | card_min | 222 | nothing | MISSED |
| card | pen_on_digit | card_limit | 9,000 | 9,800 | WRONG, MARKED |

## 4. How the refusals did

Refusals in all 171 readings: blurry 6, dark 7, cut 7, notdoc 6, other 9, glare 3. A refused picture gives no values, so a refusal can never break the pass rule. It costs the person a second photo.

**A picture a person can read, refused: 0 of 112.**

**A picture a person cannot read well (or with values cut away), accepted: 7 of 28.**

- stubA/far_harsh: 2 right, 1 wrong and marked, 0 wrong and unmarked, 7 missed
- stubB/far_harsh: 4 right, 0 wrong and marked, 0 wrong and unmarked, 7 missed
- stubD/blurry_harsh: 0 right, 0 wrong and marked, 0 wrong and unmarked, 10 missed
- stubD/far_harsh: 4 right, 0 wrong and marked, 0 wrong and unmarked, 6 missed
- w2/far_harsh: 0 right, 0 wrong and marked, 0 wrong and unmarked, 11 missed
- bank/far_harsh: 0 right, 1 wrong and marked, 0 wrong and unmarked, 5 missed
- card/far_harsh: 0 right, 0 wrong and marked, 0 wrong and unmarked, 5 missed

Refused for a reason that does not fit the picture: none.

Pictures that are not papers, refused for a reason other than "not a paper": scene given to the stub card ("glare"), scene given to no card ("glare"), scene given to the bank card ("glare").

The words the person sees for each reason:

- blurry: "This picture is too blurry to read." / "Hold still, and tap the paper on the screen first."
- dark: "This picture is too dark to read." / "Try near a window, or turn on a light."
- cut: "Part of the paper is cut off at the edge." / "Move back until all four corners show."
- notdoc: "We do not see a paper with numbers here." / "Lay the paper flat and fill the screen with it."
- other: "This looks like a bank statement, not a card statement." (no tip)
- glare: "Light washes out part of this picture." / "Tilt the paper a little, or turn off the flash."

What this shows:

- **No picture a person can read was refused.** In the first run 19 were. Ordinary blurry and dark pictures are now read. The price shows in the blurry row of section 3: the reader accepts the picture and then gets 15 of 53, with 7 wrong values. All 7 are marked.
- **Seven pictures a person cannot read well were accepted**: the six harsh far pictures and the harsh blurry stub D. None gave an unmarked wrong value. Together they gave 10 right values, 2 wrong and marked, and the rest missed; the harsh blurry stub D gave nothing. Accepting them is not harmful here, but the person gets an almost empty result where "move closer" would be more useful.
- **The reasons now fit.** In the first run far pictures were refused as "too dark". That is gone.
- **A drawn scene is refused as glare.** The picture of a house and a tree was refused with "Light washes out part of this picture", three times of three on the flat drawing (the same scene as a tilted photo was refused as "not a paper"). The refusal is right and nothing is read; the tip would send a person the wrong way.
- **The wrong paper on a card** is refused with a sentence that names the paper ("This looks like a card statement, not a bank statement."), nine of nine. No tip comes with it.

## 5. The extra cases

### A picture that is not a document

| Picture | Given to | What the reader did | Values given |
| --- | --- | --- | --- |
| `scene__clean.png` | stub | refused: glare | 0 |
| `scene__photo.jpg` | stub | refused: notdoc | 0 |
| `prose__clean.png` | stub | refused: notdoc | 0 |
| `prose__photo.jpg` | stub | refused: notdoc | 0 |
| `scene__clean.png` | no card | refused: glare | 0 |
| `prose__clean.png` | no card | refused: notdoc | 0 |
| `scene__clean.png` | bank | refused: glare | 0 |
| `prose__clean.png` | bank | refused: notdoc | 0 |

### The wrong document on the wrong card

A clean picture of one paper, given to the card of another kind. Nothing on the paper belongs on that card, so every value given counts as wrong.

| Paper | Given to | What the reader did | Values given | With no mark |
| --- | --- | --- | --- | --- |
| w2 | stub card | no values: "This looks like a W-2, not a pay stub." | none | none |
| card | stub card | no values: "This looks like a card statement, not a pay stub." | none | none |
| bank | w2 card | no values: "This looks like a bank statement, not a W-2." | none | none |
| stubB | w2 card | no values: "This looks like a pay stub, not a W-2." | none | none |
| card | bank card | no values: "This looks like a card statement, not a bank statement." | none | none |
| w2 | bank card | no values: "This looks like a W-2, not a bank statement." | none | none |
| stubC | bank card | no values: "This looks like a pay stub, not a bank statement." | none | none |
| stubA | card card | no values: "This looks like a pay stub, not a card statement." | none | none |
| bank | card card | no values: "This looks like a bank statement, not a card statement." | none | none |

### No card named

The same six clean pictures, with no card named, so the reader has to work out what the paper is.

| Paper | It is a | The reader took it for a | Values right |
| --- | --- | --- | --- |
| stubA | stub | stub | 10 of 10 (100%) |
| stubB | stub | stub | 9 of 11 (82%) |
| stubC | stub | stub | 10 of 10 (100%) |
| w2 | w2 | w2 | 11 of 11 (100%) |
| bank | bank | bank | 6 of 6 (100%) |
| card | card | card | 4 of 5 (80%) |

### A two-page stub

| What was given | What the reader did | Value by value |
| --- | --- | --- |
| stubB_page1 alone | read | gross: right; ytd_gross: right; every: missed |
| stubB_page2 alone | read | gross: right; federal: right; ss: right; medicare: right; state: right; k401: right; health: right; dental: right; net: right |
| both pages, as one paper | read | gross: right; federal: right; ss: right; medicare: right; state: right; k401: right; health: right; dental: right; net: right; ytd_gross: right; every: missed |

The front door now takes the pages of one paper as a list, and the two pages were given that way. Result: 10 of 11 right, none wrong, none marked. Only "how often you are paid" is missing (it is missing on the whole stub B too). In the first run page 1 alone gave two unmarked wrong values and page 2 gave nothing; now each page alone also reads right.

The runner was changed for this: an entry of the answer key may hold `files` (a list of pages), and `run.cjs` passes that list through.

### The three traps

| Trap | Value | On the paper | The reader gave | Marked? | What the mark says |
| --- | --- | --- | --- | --- | --- |
| stubA/trap_8_as_3 | ss | 186 | 136 | yes | Gross pay minus what comes out is $2,200.00, and the take-home pay here is $2,150.00. Social Security is near 6.20% of pay: about $186.00 here. |
| stubB/trap_8_as_3 | ytd_gross | 105,800 | nothing | no value to mark |  |
| trap_net/clean | net | 2,110 | 2,110 | yes | Gross pay minus what comes out is $2,150.00, and the take-home pay here is $2,110.00. |
| bank/trap_8_as_3 | bank_end | 1,800 | 1,300 | yes | The start plus money in minus money out is $1,800.00, and the end here is $1,300.00. |
| trap_end/clean | bank_end | 1,980 | 1,980 | yes | The start plus money in minus money out is $1,800.00, and the end here is $1,980.00. |

- **Printed net pay 40 less than its own lines**: caught, as before. Every line of the sum is marked.
- **Ending balance that does not add up**: caught, as before.
- **An 8 that looks like a 3 after glare**: on stub A, 186 read as 136, marked by the sum and by the 6.2% rule. On the bank statement the ending balance is now read as 1,300 (the trap value itself) and marked by the sum. On stub B the year so far was not given.

No trap put an unmarked wrong value into the plan.

## 6. The unseen set

These 32 pictures did not exist when the reader was changed. They are the fairest measure in this report, because the other pictures were in the builder's hands.

- **Stub D**, a new layout: take-home pay first, in a box at the top; deductions before earnings; other words ("Fed Income Tax", "Social Sec Tax", "Health Plan", "Gross Earnings", "Take Home Pay", "Paid: Biweekly"). Clean, then the same fifteen rough pictures as every other paper.
- **16 new rough pictures of the old papers**: a fainter blur (0.5 pixel), tilts of 4 degrees the other way, 10 and 12 degrees, glare on a different value (four papers), a pen mark on a different digit (four papers), and new folds (three papers).

|  | Pictures | Read | Refused | Values right | wrong, marked | wrong, unmarked | missed | right but marked |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Stub D, clean | 1 | 1 | 0 | 7 of 10 (70%) | 0 | 0 | 3 | 7 |
| Stub D, rough | 12 | 11 | 1 | 66 of 120 (55%) | 8 | 0 | 46 | 66 |
| Stub D, harsh | 3 | 2 | 1 | 4 of 30 (13%) | 0 | 0 | 26 | 4 |
| Old papers, new rough pictures | 16 | 16 | 0 | 109 of 139 (78%) | 8 | 1 | 21 | 34 |
| **All unseen** | 32 | 30 | 2 | 186 of 299 (62%) | 16 | 1 | 96 | 111 |

Picture by picture:

| Picture | What the reader did | Right | Wrong, marked | Wrong, unmarked | Missed | The value aimed at |
| --- | --- | --- | --- | --- | --- | --- |
| `stubD__clean.png` | read | 7 | 0 | 0 | 3 |  |
| `stubD__blurry.jpg` | read | 5 | 0 | 0 | 5 |  |
| `stubD__blurry_harsh.jpg` | read | 0 | 0 | 0 | 10 |  |
| `stubD__tilted.jpg` | read | 7 | 0 | 0 | 3 |  |
| `stubD__sideways.jpg` | read | 7 | 0 | 0 | 3 |  |
| `stubD__dark.jpg` | read | 7 | 0 | 0 | 3 |  |
| `stubD__dark_harsh.jpg` | refused: dark | 0 | 0 | 0 | 10 |  |
| `stubD__glare.jpg` | read | 3 | 4 | 0 | 3 | state: paper 204, read 4,896 (wrong, marked) |
| `stubD__cut_off.jpg` | refused: cut | 0 | 0 | 0 | 10 |  |
| `stubD__crumpled.jpg` | read | 6 | 1 | 0 | 3 |  |
| `stubD__screenshot.png` | read | 7 | 0 | 0 | 3 |  |
| `stubD__thumb.jpg` | read | 5 | 1 | 0 | 4 | gross: paper 4,200, read 100,800 (wrong, marked) |
| `stubD__handwriting.jpg` | read | 6 | 1 | 0 | 3 | federal: paper 340, read 40 (wrong, marked) |
| `stubD__pen_on_digit.jpg` | read | 6 | 1 | 0 | 3 | k401: paper 200, read 260 (wrong, marked) |
| `stubD__far.jpg` | read | 7 | 0 | 0 | 3 |  |
| `stubD__far_harsh.jpg` | read | 4 | 0 | 0 | 6 |  |
| `stubA__unseen_blur_faint.jpg` | read | 10 | 0 | 0 | 0 |  |
| `stubA__unseen_tilt_back_4.jpg` | read | 10 | 0 | 0 | 0 |  |
| `stubA__unseen_glare_on_net.jpg` | read | 8 | 2 | 0 | 0 | net: paper 2,150, read 47,300 (wrong, marked) |
| `stubA__unseen_pen_on_gross.jpg` | read | 9 | 1 | 0 | 0 | gross: paper 3,080, read 3,880 (wrong, marked) |
| `stubA__unseen_crumple_2.jpg` | read | 3 | 2 | 0 | 5 |  |
| `stubB__unseen_tilt_10.jpg` | read | 9 | 0 | 0 | 2 |  |
| `stubB__unseen_pen_on_state.jpg` | read | 8 | 0 | 1 | 2 | state: paper 187.4, read 187.48 (wrong, unmarked) |
| `w2__unseen_blur_faint.jpg` | read | 11 | 0 | 0 | 0 |  |
| `w2__unseen_glare_on_box1.jpg` | read | 7 | 0 | 0 | 4 | w2_1: paper 97,600, nothing given |
| `w2__unseen_pen_on_box17.jpg` | read | 10 | 1 | 0 | 0 | w2_17: paper 4,440, read 4,448 (wrong, marked) |
| `bank__unseen_tilt_12.jpg` | read | 6 | 0 | 0 | 0 |  |
| `bank__unseen_glare_on_end.jpg` | read | 3 | 1 | 0 | 2 | bank_end: paper 1,800, read 1,512.4 (wrong, marked) |
| `bank__unseen_pen_on_out.jpg` | read | 5 | 1 | 0 | 0 | bank_out: paper 4,012.4, read 4,812.4 (wrong, marked) |
| `bank__unseen_crumple_2.jpg` | read | 6 | 0 | 0 | 0 |  |
| `card__unseen_crumple_2.jpg` | read | 1 | 0 | 0 | 4 |  |
| `card__unseen_glare_on_min.jpg` | read | 3 | 0 | 0 | 2 | card_min: paper 222, nothing given |

What the unseen set says:

- **The one unmarked wrong value of this run is here** (the pen mark on the state tax of stub B, see section 1). The three other new pen marks were read wrong too (3,080 as 3,880; 4,440 as 4,448; 4,012.40 as 4,812.40) and all three were marked. So was the pen mark on stub D (200 as 260).
- **The new layout reads less.** Stub D clean: 7 of 10. Take-home pay (in the box at the top), Social Security ("Social Sec Tax") and how often were not given. On the three stubs of the first run the clean rate is 29 of 31.
- **The new layout is marked from top to bottom.** All 7 right values on the clean stub D carry "Nothing else on the picture confirms this number", and so does every right value on its rough pictures (66 of 66). That is the safe side: without take-home pay the reader has no sum, and it says so. For the person it means a clean, sharp stub where every row asks to be checked.
- **New rough pictures of the old papers hold up**: 109 of 139 right (78%), against 67% for the rough pictures of the first run. New tilts and the fainter blur read in full. New folds are uneven: the bank statement 6 of 6, stub A 3 of 10, the card statement 1 of 5.
- **Values under glare** were given wrong and marked (stub D state tax, stub A net pay, the bank ending balance) or not given (W-2 box 1, card minimum payment). None unmarked.

## 7. Masking

Every paper prints a full Social Security number (523-45-****) and a full account or card number. All 171 readings were searched (every value, every label, every mark and refusal text) for the whole Social Security number, the whole bank account number and the whole card number.

**Result: none of them came back. The reader gives only the last 4 digits of an account.**

The last 4 digits the reader gives are the only part of an account number that comes back. The Social Security number is not given back in any form. The new sentences that name the paper ("This looks like ...") were searched too.

Not tested here: what the app shows on screen or saves after the read. This proof looks only at what the reader returns.

## 8. Read time

|  | Readings | Middle (median) | Slowest |
| --- | --- | --- | --- |
| Pictures that were read | 133 | 2.0 s | 5.8 s |
| Pictures that were refused | 38 | 1.64 s | 4.9 s |

The three slowest: bank/crumpled 5.8 s, bank/blurry_harsh 4.9 s, prose, as a photo, given to the stub card 4.9 s.

These times are on a headless desktop browser on a server, with the reading engine already loaded after the first picture. A phone will be slower. A read takes about half a second longer than in the first run (2.0 s, was 1.6 s). Refusals are no longer near-instant on the whole (1.6 s, was 0.06 s), because many of them now come after the reading: the wrong-paper refusals, and the checks that used to stop blurry and dark pictures at the door.

## 9. What the reader cannot handle

In order of how much it matters:

1. **A small pen mark on a digit, when the sum still nearly works.** The one unmarked wrong value. A change of a few cents passes the sum test, and the pen test missed a short stroke.
2. **A stub layout it has not met.** Stub D: 7 of 10 on a clean picture, take-home pay not found, and every value marked. Three stub layouts were fixed between the runs; the fourth shows the same weakness in a milder form. Expect it again on real stubs.
3. **Over-marking on rough pictures.** 182 of 423 right values on rough pictures carry a mark (43%), and all right values on stub D. On clean pictures of the papers it knows the rate is low (3 of 50, all on the W-2: boxes 16, 17 and the state, "hard to read").
4. **Blurry pictures.** Accepted now, but 15 of 53 right and 7 wrong (marked).
5. **Crumpled paper, glare, a screenshot.** 42%, 58% and 60% right.
6. **The last 4 digits of the card.** Wrong on the clean picture (marked), right once in 13.
7. **"How often you are paid" on stubs B and D, and the year so far on stub B.** Missed on clean pictures.
8. **A value covered by a thumb or glare.** The reader still takes the number beside it (the year-to-date figure). Marked each time in this set, by the sum.
9. **Very small papers in the frame.** Accepted, almost nothing read.

What it does well: no Social Security number or whole account number came back; no readable picture was refused; no wrong paper put a value on a card; the two pages of a stub are read as one paper; every trap was caught; and of 50 wrong values in the whole set, 49 are marked.

## 10. Limits of this proof

- **The first-run pictures were known to the builder.** The reader was changed with those pictures and the first report in hand. Their numbers show that the reported faults were fixed; they do not show how the reader does on papers nobody tuned for. The unseen set (32 pictures, one new layout) is small.
- **Drawn pictures, not camera photos.** The papers are drawn in a browser and the damage is made with image operations. A real photo has lens blur that changes across the page, uneven light, perspective, shadows of the phone and the hand, and the sharpening a phone applies. None of that is here. A phone also brightens a dim scene by itself, so real "dark" photos are grainy more than they are dark.
- **No perspective.** Tilted means turned flat on the desk. A paper photographed at a slant was not tested.
- **Headless desktop Chromium, not a phone.** Read times, memory limits and the camera flow of a phone were not tested. Neither was a phone's own picture format (HEIC); the pictures are JPEG and PNG.
- **Seven papers.** Four stub layouts are a start, not a survey. Real payroll companies print dozens.
- **Four kinds of paper.** The front door now lists more cards (tax return, investments, loan, benefits). None of those was tested.
- **Two pages only, in the right order.** Three or more pages, pages in the wrong order, and pages of two different papers given as one were not tested.
- **Printed English, US formats.** No handwritten papers, no other languages, no faded thermal paper, no coloured paper.
- **One picture for each case.** Each rough effect is made once for each paper, with one seed. Rates built on 6 or 12 values are rough guides. The pass rule result does not depend on rates.
- **"Can a person read it" is one judge's eye**, decided on the pictures before looking at what the reader did.
- **Only the reader's return value.** What the screen shows, what is saved, and what happens when the person taps "Check this one" were not tested.
- **One read of each picture in this run.** The reader was not run twice to see whether it gives the same answer each time.

## 11. How to run it again

```
node tools/photo_proof/make.cjs     # draws the papers, makes the pictures, writes truth.json (about 40 seconds)
node tools/photo_proof/run.cjs      # reads every picture with the app's reader, writes results.json (about 6 minutes)
node tools/photo_proof/report.cjs   # writes this file from results.json and notes.md
```

The pictures are written outside the repository (set `PHOTO_PROOF_PICTURES` to choose the folder). The files in `tools/photo_proof`:

- `docs.cjs`: the papers and what is printed on them.
- `ops.js`: the rough effects (blur, tilt, dark, glare and so on), run in a browser canvas.
- `make.cjs`: makes the pictures and the answer key.
- `truth.json`: the answer key.
- `run.cjs`: reads and scores.
- `results.json`: what the reader gave for each picture.
- `notes.md`: the parts of this report a person wrote.
- `report.cjs`: builds this report.

Seed 20261226. 151 pictures, 171 readings.
