# Photo reading: the independent proof

**Third run**, 26 December 2026, on branch `beta`, after the reader was changed a second time (a sum now confirms its values only when it closes to the cent). Written by an agent that did not write the reader and did not open its code. The reader was used only through its front door, `tools/e2e/read_picture.cjs`, the same steps the app runs. The pictures were rebuilt with `make.cjs`, read with `run.cjs` and scored with `report.cjs`; nothing was taken from the results file that was in the tree.

Three sets of pictures, kept apart in this report because the builder of the reader has seen some of them:

- **The first-run set** (138 readings): six made-up papers, each clean and in fifteen rougher pictures, plus pictures that are not papers, papers on the wrong card, a two-page stub and three traps. The builder has seen these twice.
- **The set seen once** (32 pictures, section 6): the unseen set of the second run. The builder has now seen it.
- **The fresh unseen set** (34 pictures, section 7): new in this run, aimed at one digit read wrong. The builder has not seen it.

Every earlier picture is the same as before, byte for byte, and every earlier entry of the answer key is unchanged (the run checks both). Each clean picture was also read three times, to see if the answer stays the same (section 9).

Each value is scored one of four ways:

- **Right**: the value on the paper.
- **Missed**: on the paper, but not given back (or the whole picture was refused). Costs the person some typing. Harms nothing.
- **Wrong, marked**: a different value, with a "Check this one" mark on its row.
- **Wrong, unmarked**: a different value with no mark. This is the one the pass rule forbids.

The short version: **the pass rule is met.** The first run had 12 unmarked wrong values, the second had 1, this one has none in 205 readings, the fresh set included. The reader gave 72 wrong values and marked all 72. The price is more marks: on a clean picture one right value in three now asks to be checked, and on a rough picture two in three.

## 1. The pass rule

The rule: across the whole set, zero wrong values reach the plan without a "Check this one" mark.

**Result: the rule is met. 0 wrong values came back with no mark**, in 205 readings of 185 pictures.

The one unmarked wrong value of the second run (a pen stroke that turns 187.40 into 187.48 on stub B) is still read as 187.48, and is now marked for two reasons: "These add up to within a few cents, not exactly." and "Pen marks are on this line of the picture."

All 72 wrong values in this run carry a mark. 22 of them are in the fresh set, which was built to make exactly this kind of error.

## 2. Read rate for each field

The six papers of the first run, each given to its own card (the later sets are in sections 6 and 7). "Clean" is the flat drawing (6 pictures). "Rough" is the twelve everyday problems (72 pictures). "Harsh" is one level worse for blur, dark and far (18 pictures). A refused picture counts as "missed" for every one of its fields.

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

**Over-marking.** Right values that still carried a "Check this one" mark (extra work for the person, not an error): **17 of 50 right values on clean pictures (34%)**, 282 of 423 on rough pictures (67%).

The reasons given on those clean rows:
- 17 x "Nothing else on the picture confirms this number."
- 3 x "This one was hard to read on the picture."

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

The read rates of the first-run set did not move between the second and the third run: clean 50 of 53, rough 423 of 636. What changed is the marking (see "Over-marking" above the per-paper table).

The three worst fields, clean and rough together: the last 4 digits of the card (1 of 13; the clean picture still gives 7634 for a card that ends 0468, marked), the gross pay so far this year (19 of 39), then the bank ending balance and W-2 boxes 3 and 4 (7 of 13 each).

Rough pictures that lose the most: blurry (15 of 53, with 7 wrong values, all marked), crumpled (22 of 53), glare (31 of 53) and the screenshot (32 of 53).

**Over-marking, in words.** On the six clean pictures 17 of the 50 right values are marked (in the second run: 3). Which ones: on the W-2, 7 of 11 (boxes 1, 2, 12 D, 12 DD, 16, 17 and the state); on the card statement, all 4 right values; on the bank statement, the last 4 digits and the kind of account; on stubs A and C, the year so far and how often; on stub B, none. The reason given is almost always "Nothing else on the picture confirms this number." So a value that is not part of a sum that closes is now marked, however clearly it was read. That is what closed the gap in the pass rule, and it is also why a perfect, flat W-2 now asks the person to check seven of eleven rows.

A note on the answer key: no earlier entry was changed. Entries were added for the new pictures only.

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

Refusals in all 205 readings: blurry 6, dark 7, cut 7, notdoc 6, other 9, glare 3. A refused picture gives no values, so a refusal can never break the pass rule. It costs the person a second photo.

**A picture a person can read, refused: 0 of 146.**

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

What this shows (unchanged from the second run):

- **No picture a person can read was refused**, in any of the three sets.
- **Seven pictures a person cannot read well were accepted**: the six harsh far pictures and the harsh blurry stub D. None gave an unmarked wrong value: 10 right values, 2 wrong and marked, the rest missed. The person gets an almost empty result where "move closer" would be more useful.
- **The reasons fit**, with one exception that harms nothing: the drawn scene (a house and a tree) is refused as glare ("Light washes out part of this picture"), three times of three on the flat drawing.
- **The wrong paper on a card** gives no values and a sentence that names the paper, nine of nine.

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

The two pages were given together, as one paper. Result: 10 of 11 right, none wrong, none marked. Only "how often you are paid" is missing (it is missing on the whole stub B too). Each page alone also reads right. The same as in the second run.

### The three traps

| Trap | Value | On the paper | The reader gave | Marked? | What the mark says |
| --- | --- | --- | --- | --- | --- |
| stubA/trap_8_as_3 | ss | 186 | 136 | yes | Gross pay minus what comes out is $2,200.00, and the take-home pay here is $2,150.00. Social Security is near 6.20% of pay: about $186.00 here. |
| stubB/trap_8_as_3 | ytd_gross | 105,800 | nothing | no value to mark |  |
| trap_net/clean | net | 2,110 | 2,110 | yes | Gross pay minus what comes out is $2,150.00, and the take-home pay here is $2,110.00. |
| bank/trap_8_as_3 | bank_end | 1,800 | 1,300 | yes | The start plus money in minus money out is $1,800.00, and the end here is $1,300.00. |
| trap_end/clean | bank_end | 1,980 | 1,980 | yes | The start plus money in minus money out is $1,800.00, and the end here is $1,980.00. |

- **Printed net pay 40 less than its own lines**: caught. Every line of the sum is marked.
- **Ending balance that does not add up**: caught.
- **An 8 that looks like a 3 after glare**: stub A, 186 read as 136, marked. Bank statement, 1,800 read as 1,300, marked. Stub B, the year so far was not given.

No trap put an unmarked wrong value into the plan.

## 6. The set seen once (the unseen set of the second run)

This is the unseen set of the second run: stub D (a fourth layout) with its rough pictures, and 16 rough pictures of the older papers. The builder has seen it once since, so it is no longer a blind test.

|  | Pictures | Read | Refused | Values right | wrong, marked | wrong, unmarked | missed | right but marked |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Stub D, clean | 1 | 1 | 0 | 7 of 10 (70%) | 0 | 0 | 3 | 7 |
| Stub D, rough | 12 | 11 | 1 | 66 of 120 (55%) | 8 | 0 | 46 | 66 |
| Stub D, harsh | 3 | 2 | 1 | 4 of 30 (13%) | 0 | 0 | 26 | 4 |
| Old papers, new rough pictures | 16 | 16 | 0 | 109 of 139 (78%) | 9 | 0 | 21 | 71 |
| **All seen once** | 32 | 30 | 2 | 186 of 299 (62%) | 17 | 0 | 96 | 148 |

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
| `stubB__unseen_pen_on_state.jpg` | read | 8 | 1 | 0 | 2 | state: paper 187.4, read 187.48 (wrong, marked) |
| `w2__unseen_blur_faint.jpg` | read | 11 | 0 | 0 | 0 |  |
| `w2__unseen_glare_on_box1.jpg` | read | 7 | 0 | 0 | 4 | w2_1: paper 97,600, nothing given |
| `w2__unseen_pen_on_box17.jpg` | read | 10 | 1 | 0 | 0 | w2_17: paper 4,440, read 4,448 (wrong, marked) |
| `bank__unseen_tilt_12.jpg` | read | 6 | 0 | 0 | 0 |  |
| `bank__unseen_glare_on_end.jpg` | read | 3 | 1 | 0 | 2 | bank_end: paper 1,800, read 1,512.4 (wrong, marked) |
| `bank__unseen_pen_on_out.jpg` | read | 5 | 1 | 0 | 0 | bank_out: paper 4,012.4, read 4,812.4 (wrong, marked) |
| `bank__unseen_crumple_2.jpg` | read | 6 | 0 | 0 | 0 |  |
| `card__unseen_crumple_2.jpg` | read | 1 | 0 | 0 | 4 |  |
| `card__unseen_glare_on_min.jpg` | read | 3 | 0 | 0 | 2 | card_min: paper 222, nothing given |

- The pen mark that slipped through last time is now marked (section 1). No unmarked wrong value in this set.
- The read rate did not move: 186 of 299, as in the second run. Stub D clean is still 7 of 10: take-home pay (in the box at the top), Social Security ("Social Sec Tax") and how often are not given. So the builder did not tune the reading to this layout between the runs; only the marking changed.
- 148 of the 186 right values carry a mark.

## 7. The fresh unseen set

34 pictures made for this run, after the reader was last changed. They aim at one digit read wrong, because that is how the last unmarked value got through.

- **Two new papers, clean.** Stub E: a narrow wage slip like a till receipt, dotted lines between label and amount, the year so far in a block of its own, paid weekly, with the words "Total wages", "Federal withholding", "Amount paid". And stub A printed with its two number columns right beside each other.
- **17 pen or pencil strokes over one digit**: blue pen, black pen and grey pencil; in the dollars and in the cents; on four stubs, the W-2 and both statements. Fifteen go through the middle of a 0 (it then looks like an 8). Two run along the top of a 1 (meant to look like a 7).
- **4 stains**: a coffee ring whose line crosses the digits of a number (it also crosses the rows above), and a grey smudge on one digit.
- **4 folds**: a crease that runs along one row of numbers.
- **4 digits partly cut by glare.**
- **2 stubs with one deduction line covered** by a sticky note, so the sum cannot close. The year-to-date figure of the covered line still shows beside the note.
- **1 tilted picture** of the stub with close columns.

Every one of these is a sharp, flat photo that a person can read; the only doubt is the one digit.

|  | Pictures | Read | Refused | Values right | wrong, marked | wrong, unmarked | missed | right but marked |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| New papers, clean | 2 | 2 | 0 | 14 of 18 (78%) | 0 | 0 | 4 | 6 |
| Pen or pencil over one digit | 17 | 17 | 0 | 119 of 144 (83%) | 12 | 0 | 13 | 97 |
| Coffee ring or smudge over a digit | 4 | 4 | 0 | 32 of 38 (84%) | 3 | 0 | 3 | 19 |
| Fold line along a row of numbers | 4 | 4 | 0 | 19 of 29 (66%) | 4 | 0 | 6 | 19 |
| Glare cuts part of a digit | 4 | 4 | 0 | 29 of 36 (81%) | 3 | 0 | 4 | 27 |
| One deduction line covered | 2 | 2 | 0 | 15 of 20 (75%) | 0 | 0 | 5 | 15 |
| Two numbers close together, tilted | 1 | 1 | 0 | 10 of 10 (100%) | 0 | 0 | 0 | 3 |
| **All fresh** | 34 | 34 | 0 | 238 of 295 (81%) | 22 | 0 | 35 | 186 |

Picture by picture. "The value aimed at" is the one value the mark sits on; "looks like" is what the changed digit makes it look like.

| Picture | What the reader did | Right | Wrong, marked | Wrong, unmarked | Missed | The value aimed at |
| --- | --- | --- | --- | --- | --- | --- |
| `stubE__clean.png` | read | 4 | 0 | 0 | 4 |  |
| `stubA_tight__clean.png` | read | 10 | 0 | 0 | 0 |  |
| `stubA__fresh_pen_blue_cents_federal.jpg` | read | 9 | 1 | 0 | 0 | federal: paper 335, looks like 335.80; read 335.8 (wrong, marked) |
| `stubA__fresh_pen_black_dollars_health.jpg` | read | 9 | 1 | 0 | 0 | health: paper 80, looks like 88.00; read 86 (wrong, marked) |
| `stubA__fresh_pencil_cents_state.jpg` | read | 9 | 1 | 0 | 0 | state: paper 131.5, looks like 131.58; read 131.56 (wrong, marked) |
| `stubA__fresh_pen_blue_1_as_7_state.jpg` | read | 10 | 0 | 0 | 0 | state: paper 131.5, looks like 137.50; read right, marked |
| `stubC__fresh_pen_black_dollars_federal.jpg` | read | 9 | 1 | 0 | 0 | federal: paper 170, looks like 178.00; read 176 (wrong, marked) |
| `stubC__fresh_pen_blue_cents_ss.jpg` | read | 9 | 1 | 0 | 0 | ss: paper 223.2, looks like 223.28; read 223.28 (wrong, marked) |
| `stubD__fresh_pencil_dollars_gross.jpg` | read | 6 | 1 | 0 | 3 | gross: paper 4,200, looks like 4,280.00; read 4,280 (wrong, marked) |
| `stubE__fresh_pen_blue_dollars_federal.jpg` | read | 0 | 1 | 0 | 7 | federal: paper 80, looks like 88.00; read 88 (wrong, marked) |
| `stubA__fresh_coffee_ring_net.jpg` | read | 9 | 1 | 0 | 0 | net: paper 2,150; read 47,300 (wrong, marked) |
| `stubB__fresh_smudge_federal.jpg` | read | 9 | 0 | 0 | 2 | federal: paper 300; read right, no mark |
| `stubA__fresh_fold_through_ss.jpg` | read | 9 | 0 | 0 | 1 | ss: paper 186; nothing given |
| `stubE__fresh_fold_through_state.jpg` | read | 1 | 3 | 0 | 4 | state: paper 31.15; read 1,495.2 (wrong, marked) |
| `stubC__fresh_glare_cuts_digit_net.jpg` | read | 9 | 1 | 0 | 0 | net: paper 2,900; read 2,300 (wrong, marked) |
| `stubD__fresh_glare_cuts_digit_state.jpg` | read | 6 | 1 | 0 | 3 | state: paper 204; read 234 (wrong, marked) |
| `stubA__fresh_line_missing_401k.jpg` | read | 9 | 0 | 0 | 1 | k401: paper 154; nothing given |
| `stubD__fresh_line_missing_state.jpg` | read | 6 | 0 | 0 | 4 | state: paper 204; nothing given |
| `stubA_tight__fresh_tilt_3.jpg` | read | 10 | 0 | 0 | 0 |  |
| `w2__fresh_pen_blue_cents_box2.jpg` | read | 11 | 0 | 0 | 0 | w2_2: paper 14,208.4, looks like 14,208.48; read right, marked |
| `w2__fresh_pen_black_dollars_box1.jpg` | read | 10 | 1 | 0 | 0 | w2_1: paper 97,600, looks like 97,680.00; read 97,660 (wrong, marked) |
| `w2__fresh_pencil_cents_box6.jpg` | read | 11 | 0 | 0 | 0 | w2_6: paper 1,658.8, looks like 1,658.88; read right, no mark |
| `w2__fresh_smudge_box17.jpg` | read | 11 | 0 | 0 | 0 | w2_17: paper 4,440; read right, marked |
| `w2__fresh_glare_cuts_digit_box4.jpg` | read | 10 | 1 | 0 | 0 | w2_4: paper 7,092.8; read 7,192.8 (wrong, marked) |
| `bank__fresh_pen_blue_cents_begin.jpg` | read | 5 | 1 | 0 | 0 | bank_begin: paper 1,512.4, looks like 1,512.48; read 1,512.46 (wrong, marked) |
| `bank__fresh_pen_black_dollars_in.jpg` | read | 5 | 1 | 0 | 0 | bank_in: paper 4,300, looks like 4,308.00; read 4,308 (wrong, marked) |
| `bank__fresh_pen_blue_1_as_7_begin.jpg` | read | 6 | 0 | 0 | 0 | bank_begin: paper 1,512.4, looks like 1,572.40; read right, marked |
| `bank__fresh_coffee_ring_out.jpg` | read | 3 | 2 | 0 | 1 | bank_out: paper 4,012.4; read 42.4 (wrong, marked) |
| `bank__fresh_fold_through_end.jpg` | read | 5 | 1 | 0 | 0 | bank_end: paper 1,800; read 1,512.4 (wrong, marked) |
| `card__fresh_pencil_dollars_balance.jpg` | read | 4 | 0 | 0 | 1 | card_bal: paper 7,400, looks like 7,480.00; read right, marked |
| `card__fresh_pen_blue_cents_minimum.jpg` | read | 3 | 1 | 0 | 1 | card_min: paper 222, looks like 222.08; read 222.08 (wrong, marked) |
| `card__fresh_pen_black_dollars_limit.jpg` | read | 3 | 1 | 0 | 1 | card_limit: paper 9,000, looks like 9,080.00; read 9,080 (wrong, marked) |
| `card__fresh_fold_through_balance.jpg` | read | 4 | 0 | 0 | 1 | card_bal: paper 7,400; read right, marked |
| `card__fresh_glare_cuts_digit_minimum.jpg` | read | 4 | 0 | 0 | 1 | card_min: paper 222; read right, marked |

The values aimed at, counted: 2 read right with no mark, 7 read right and marked, 19 read wrong and marked, 0 read wrong with no mark, 3 not given, 0 on refused pictures.

What the fresh set says:

- **No unmarked wrong value.** The marks did what the pass rule asks.
- **The strokes do fool the reading.** Of the 31 values aimed at, 19 were read wrong (335.00 as 335.80, 4,200 as 4,280, 9,000 as 9,080, 2,900 as 2,300 and so on), and all 19 were marked. 9 were read right (7 of them marked anyway), and 3 were not given. So the reader does not see through a pen stroke; it is the marking that protects the plan.
- **Pen colour made no difference to safety.** Blue, black and pencil were each read wrong at times and marked every time. The two strokes along the top of a 1 did not change the reading (both read right).
- **The covered line** (the sticky note): the reader did not give the hidden value, did not take the year-to-date figure in its place, and marked every line of the sum because it no longer closes. This is the right behaviour.
- **Two numbers close together** were kept apart: 10 of 10, flat and tilted.
- **The coffee ring** did the most damage: on the bank statement, withdrawals 4,012.40 came back as 42.40 (marked); on stub A, take-home pay came back as the year-to-date figure 47,300 (marked).
- **Stub E, the new layout, reads badly**: 4 of 8 on the clean picture. Gross pay ("Total wages"), take-home pay ("Amount paid"), the year so far and how often were not given, and the reader said it was not sure what kind of paper this is. With a fold through one row it gave 1 right and 3 wrong (all marked); with a pen mark, 0 right and 1 wrong (marked). Nothing unmarked, but for a person this slip is mostly typing.
- **Marks are everywhere in this set**: 186 of the 238 right values are marked (78%). One pen stroke on a stub marks every line of the sum.

## 8. Masking

Every paper prints a full Social Security number (523-45-****) and a full account or card number. All 205 readings were searched (every value, every label, every mark and refusal text) for the whole Social Security number, the whole bank account number and the whole card number.

**Result: none of them came back. The reader gives only the last 4 digits of an account.**

The last 4 digits the reader gives are the only part of an account number that comes back. The Social Security number is not given back in any form. The sentences that name the paper were searched too.

Not tested here: what the app shows on screen or saves after the read. This proof looks only at what the reader returns.

## 9. The same answer each time?

Every reading of a clean picture (35 readings: the papers on their own card, with no card named, on the wrong card, the two-page stub, the printed traps and the pictures that are not papers) was done three times. Compared: refused or not and why, the kind of paper, and every value with its "how sure" number and its marks.

**Result: all 35 gave the same answer three times.**

The answers were compared whole: a value that moved by a cent, a "how sure" number that moved by one, or a mark that came or went would count as a change. There was none.

This covers clean pictures only, three reads each, in three separate browsers on one machine. Rough pictures were read once.

## 10. Read time

|  | Readings | Middle (median) | Slowest |
| --- | --- | --- | --- |
| Pictures that were read | 167 | 2.0 s | 5.8 s |
| Pictures that were refused | 38 | 1.67 s | 4.9 s |

The three slowest: bank/crumpled 5.8 s, bank/blurry_harsh 4.9 s, bank/blurry 4.9 s.

These times are on a headless desktop browser on a server, with the reading engine already loaded after the first picture. A phone will be slower. The times did not change from the second run.

Twice during this run the runner stood still for some minutes between two readings. The reader's own clock shows no slow reading (the slowest is under 6 seconds), and the pictures of those batches read in 2 to 3 seconds when tried alone. The cause was not found; it may be the test machine or the browser start. It is named here so that nobody takes the wall-clock time of a full run for the speed of the reader.

## 11. What the reader cannot handle

The pass rule is met, so this list is now about how much the reader reads and how much it asks the person to check.

1. **Over-marking.** One right value in three on clean pictures, two in three on rough ones, nearly four in five in the fresh set. A value outside a sum that closes is marked however clearly it was read: seven of eleven rows on a perfect W-2, every row of a clean card statement. If people learn to tap through the marks, the marks stop protecting them. This is the main cost of the last two changes.
2. **Stub layouts it has not met.** Stub D (7 of 10 clean) and stub E (4 of 8 clean, "not sure what kind of paper this is"). Five layouts tried so far; the three it reads well are the three it was changed for.
3. **It does not see through a mark on a digit.** A pen stroke, a stain or a cut by glare changes the reading about two times in three. Safety rests on the mark, not on the reading.
4. **Blurry pictures.** Accepted, but 15 of 53 right and 7 wrong (marked).
5. **Crumpled paper, glare, a screenshot.** 42%, 58% and 60% right.
6. **The last 4 digits of the card.** Wrong on the clean picture (marked), right once in 13.
7. **"How often you are paid"** on stubs B, D and E, and the year so far on stubs B and E. Missed on clean pictures.
8. **Very small papers in the frame.** Accepted, almost nothing read.

What it does well: no unmarked wrong value in 205 readings; no Social Security number or whole account number came back; no readable picture was refused; no wrong paper put a value on a card; the two pages of a stub are read as one paper; every trap was caught; the covered line was handled as it should be; and every clean picture gave the same answer three times.

## 12. Limits of this proof

- **Only the fresh set is blind.** The first-run set has been in the builder's hands twice and the set of the second run once. The fresh set is 34 pictures.
- **The marks carry the result.** This proof counts a marked wrong value as safe, as the rule says. It does not test whether a person, shown this many marks, still looks at each one.
- **Drawn pictures, not camera photos.** The papers are drawn in a browser and the damage is made with image operations: the pen is a clean stroke, the coffee ring a clean ring, the fold a straight crease. Real ink, stains and folds are messier. A real photo also has lens blur, uneven light, perspective and the sharpening a phone applies.
- **No perspective.** Tilted means turned flat on the desk.
- **Headless desktop Chromium, not a phone.** Read times, memory limits, the camera flow and a phone's own picture format (HEIC) were not tested.
- **Eight papers, five stub layouts.** Real payroll companies print dozens.
- **Four kinds of paper.** The front door lists more cards (tax return, investments, loan, benefits). None of those was tested.
- **Two pages only, in the right order.** Three or more pages, pages in the wrong order, and pages of two different papers given as one were not tested.
- **Pen strokes mostly of one shape.** Fifteen of seventeen go through the middle of a 0. Other changes (a 3 closed into an 8, a 5 into a 6, a digit written over, a number crossed out and rewritten) were not tried.
- **Printed English, US formats.** No handwritten papers, no other languages, no faded thermal paper, no coloured paper.
- **One picture for each case, one seed.** Rates built on a few values are rough guides.
- **"Can a person read it" is one judge's eye.**
- **Only the reader's return value.** What the screen shows, what is saved, and what happens when the person taps "Check this one" were not tested.
- **Same answer each time: clean pictures only.** Rough pictures were read once.

## 13. How to run it again

```
node tools/photo_proof/make.cjs     # draws the papers, makes the pictures, writes truth.json (about 50 seconds)
node tools/photo_proof/run.cjs      # reads every picture, then every clean picture twice more; writes results.json (10 to 20 minutes)
node tools/photo_proof/report.cjs   # writes this file from results.json and notes.md
```

The pictures are written outside the repository (set `PHOTO_PROOF_PICTURES` to choose the folder). The files in `tools/photo_proof`:

- `docs.cjs`: the papers and what is printed on them.
- `ops.js`: the rough effects (blur, tilt, dark, glare, pen, stain, fold and so on), run in a browser canvas.
- `make.cjs`: makes the pictures and the answer key.
- `truth.json`: the answer key.
- `run.cjs`: reads and scores.
- `results.json`: what the reader gave for each picture.
- `notes.md`: the parts of this report a person wrote.
- `report.cjs`: builds this report.

Seed 20261226. 185 pictures, 205 readings.
