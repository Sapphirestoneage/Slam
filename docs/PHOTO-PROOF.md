# Photo reading: the independent proof

Run of 26 December 2026, on branch `beta`. Written by an agent that did not write the reader and did not open its code. The reader was used only through its front door, `tools/e2e/read_picture.cjs`, the same steps the app runs.

What was tested: six made-up papers (three pay stubs with different layouts, a W-2, a bank statement, a card statement), each as a clean picture and as fifteen rougher ones, plus pictures that are not papers, papers given to the wrong card, a two-page stub and three traps. The numbers on the papers come from the made-up households in `app/test/clients.js` and every paper adds up. The answer key (`tools/photo_proof/truth.json`) is made from the papers, never from what the reader said.

Each value is scored one of four ways:

- **Right**: the value on the paper.
- **Missed**: on the paper, but not given back (or the whole picture was refused). Costs the person some typing. Harms nothing.
- **Wrong, marked**: a different value, with a "Check this one" mark on its row.
- **Wrong, unmarked**: a different value with no mark. This is the one the pass rule forbids.

The short version: the reader is careful more than it is able. It refuses a lot and it misses a lot, and most of what it gets wrong it marks. But the pass rule asks for zero unmarked wrong values, and there are 12.

## 1. The pass rule

The rule: across the whole set, zero wrong values reach the plan without a "Check this one" mark.

**Result: the rule is not met. 12 wrong values came back with no mark**, in 138 readings of 119 pictures.

3 of them are on the six papers given to their own card (clean, rough and harsh pictures). The other 9 are in the extra cases (see the "Where" column).

| # | Picture | Where | Field | On the paper | The reader gave | How sure (0 to 100) |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `stubB__glare.jpg` as stub | rough | state (State income tax) | 187.4 | 10.2 | 94 |
| 2 | `stubB__pen_on_digit.jpg` as stub | rough | federal (Federal income tax) | 300 | 380 | 90 |
| 3 | `stubB_page1__clean.png` as stub | two pages | gross (Gross pay of one paycheck) | 4,600 | 80 | 92 |
| 4 | `stubB_page1__clean.png` as stub | two pages | ytd_gross (Gross pay so far this year) | 105,800 | 4,600 | 95 |
| 5 | `bank__crumpled.jpg` as bank | rough | bank_out (Bank account: withdrawals in the month) | 4,012.4 | 12.4 | 88 |
| 6 | `card__clean.png` as bank | wrong card | bank_end (Bank account: ending balance) | nothing | 7,400 | 96 |
| 7 | `card__clean.png` as bank | wrong card | bank_begin (Bank account: beginning balance) | nothing | 7,512.18 | 81 |
| 8 | `w2__clean.png` as bank | wrong card | bank_kind (Kind of account) | nothing | checking | 92 |
| 9 | `stubC__clean.png` as bank | wrong card | bank_acct (Last 4 digits of the account) | nothing | 7731 | 92 |
| 10 | `stubC__clean.png` as bank | wrong card | bank_kind (Kind of account) | nothing | savings | 92 |
| 11 | `stubA__clean.png` as card | wrong card | card_acct (Last 4 digits of the card) | nothing | 7731 | 94 |
| 12 | `bank__clean.png` as card | wrong card | card_acct (Last 4 digits of the card) | nothing | 7731 | 95 |

What the twelve are, in plain words:

1. **Glare, two-column stub** (row 1). The glare sat on Social Security. The reader then gave 10.20 for state tax (the paper says 187.40), sure 94 of 100. It had not found gross or net on this layout, so it had no sum to test the value against.
2. **Pen mark on a digit, two-column stub** (row 2). A pen stroke through the first 0 of 300.00 makes it look like 380.00, and the reader gave 380, sure 90. A person looking closely would see the ink. The same pen trick on stub A (net pay 2,150 read as 2,156) was caught and marked, because there the reader had every line and the sum did not work. So the catch depends on the sum, and the sum needs gross and net.
3. **Two-page stub, page 1** (rows 3 and 4). The reader took the hours (80.00) for gross pay and the gross pay (4,600) for the year so far, both with no mark. This is the most serious one: a clean, sharp picture, and two confident wrong values.
4. **Crumpled bank statement** (row 5). Withdrawals 4,012.40 came back as 12.40: the first digits were lost in a fold. Deposits were missed, so the "start plus in minus out" test could not run.
5. **Wrong card** (rows 6 to 12). A card statement given to the bank card: its new balance (7,400) became the bank ending balance and its previous balance became the beginning balance, unmarked. This would put a debt into the plan as cash. The other five are smaller: the last four digits of a bank account printed on a stub or statement taken as the last 4 of a card or account, and a "kind of account" (checking, savings) given for a W-2 and a stub. On the stub the word "savings" came from the name of the bank.

How to weigh them: rows 1 to 5 are real papers on their own card, and rows 6 and 7 turn a debt into cash. Rows 8 to 12 are low harm (four digits and a kind of account), but by the rule as written they count.

What the twelve have in common: in every case the reader had no sum to test the value against. Where it has all the lines of a paper (stub A, the bank statement), it marked every wrong value in this set. So the mark comes from arithmetic, not from doubt about the picture: eleven of the twelve came with "how sure" at 88 or more.

## 2. Read rate for each field

Six papers, each given to its own card. "Clean" is the flat drawing (6 pictures). "Rough" is the twelve everyday problems (72 pictures). "Harsh" is one level worse for blur, dark and far (18 pictures). A refused picture counts as "missed" for every one of its fields.

| Field | Clean: right | wrong, marked | wrong, unmarked | missed | Rough: right | wrong, marked | wrong, unmarked | missed | Harsh: right |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| gross: Gross pay of one paycheck | 1 of 3 (33%) | 0 | 0 | 2 | 9 of 36 (25%) | 0 | 0 | 27 | 0 of 9 (0%) |
| net: Take-home pay of one paycheck | 1 of 3 (33%) | 0 | 0 | 2 | 5 of 36 (14%) | 4 | 0 | 27 | 0 of 9 (0%) |
| federal: Federal income tax | 2 of 3 (67%) | 0 | 0 | 1 | 12 of 36 (33%) | 2 | 1 | 21 | 0 of 9 (0%) |
| ss: Social Security | 1 of 3 (33%) | 0 | 0 | 2 | 7 of 36 (19%) | 1 | 0 | 28 | 0 of 9 (0%) |
| medicare: Medicare | 1 of 3 (33%) | 0 | 0 | 2 | 7 of 36 (19%) | 2 | 0 | 27 | 0 of 9 (0%) |
| state: State income tax | 2 of 3 (67%) | 0 | 0 | 1 | 11 of 36 (31%) | 1 | 1 | 23 | 0 of 9 (0%) |
| k401: 401(k), before tax | 2 of 3 (67%) | 0 | 0 | 1 | 12 of 36 (33%) | 0 | 0 | 24 | 0 of 9 (0%) |
| health: Health insurance, each paycheck | 2 of 3 (67%) | 0 | 0 | 1 | 16 of 36 (44%) | 0 | 0 | 20 | 0 of 9 (0%) |
| dental: Dental, each paycheck | 1 of 1 (100%) | 0 | 0 | 0 | 5 of 12 (42%) | 0 | 0 | 7 | 0 of 3 (0%) |
| ytd_gross: Gross pay so far this year | 1 of 3 (33%) | 0 | 0 | 2 | 7 of 36 (19%) | 0 | 0 | 29 | 0 of 9 (0%) |
| every: How often you are paid | 2 of 3 (67%) | 0 | 0 | 1 | 17 of 36 (47%) | 0 | 0 | 19 | 0 of 9 (0%) |
| w2_1: Box 1: wages, tips, other pay | 1 of 1 (100%) | 0 | 0 | 0 | 5 of 12 (42%) | 0 | 0 | 7 | 0 of 3 (0%) |
| w2_2: Box 2: federal income tax withheld | 1 of 1 (100%) | 0 | 0 | 0 | 4 of 12 (33%) | 0 | 0 | 8 | 0 of 3 (0%) |
| w2_3: Box 3: Social Security wages | 1 of 1 (100%) | 0 | 0 | 0 | 5 of 12 (42%) | 0 | 0 | 7 | 0 of 3 (0%) |
| w2_4: Box 4: Social Security tax withheld | 1 of 1 (100%) | 0 | 0 | 0 | 4 of 12 (33%) | 0 | 0 | 8 | 0 of 3 (0%) |
| w2_5: Box 5: Medicare wages | 1 of 1 (100%) | 0 | 0 | 0 | 6 of 12 (50%) | 0 | 0 | 6 | 0 of 3 (0%) |
| w2_6: Box 6: Medicare tax withheld | 1 of 1 (100%) | 0 | 0 | 0 | 5 of 12 (42%) | 0 | 0 | 7 | 0 of 3 (0%) |
| w2_12d: Box 12, code D: 401(k), before tax | 1 of 1 (100%) | 0 | 0 | 0 | 7 of 12 (58%) | 0 | 0 | 5 | 0 of 3 (0%) |
| w2_12dd: Box 12, code DD: cost of health cover | 1 of 1 (100%) | 0 | 0 | 0 | 8 of 12 (67%) | 0 | 0 | 4 | 0 of 3 (0%) |
| w2_16: Box 16: state wages | 1 of 1 (100%) | 0 | 0 | 0 | 6 of 12 (50%) | 0 | 0 | 6 | 0 of 3 (0%) |
| w2_17: Box 17: state income tax | 1 of 1 (100%) | 0 | 0 | 0 | 5 of 12 (42%) | 0 | 0 | 7 | 0 of 3 (0%) |
| w2_state: Where you pay state income tax | 1 of 1 (100%) | 0 | 0 | 0 | 6 of 12 (50%) | 0 | 0 | 6 | 0 of 3 (0%) |
| bank_begin: Bank account: beginning balance | 1 of 1 (100%) | 0 | 0 | 0 | 7 of 12 (58%) | 0 | 0 | 5 | 0 of 3 (0%) |
| bank_in: Bank account: deposits in the month | 1 of 1 (100%) | 0 | 0 | 0 | 5 of 12 (42%) | 1 | 0 | 6 | 0 of 3 (0%) |
| bank_out: Bank account: withdrawals in the month | 1 of 1 (100%) | 0 | 0 | 0 | 5 of 12 (42%) | 0 | 1 | 6 | 0 of 3 (0%) |
| bank_end: Bank account: ending balance | 1 of 1 (100%) | 0 | 0 | 0 | 3 of 12 (25%) | 3 | 0 | 6 | 0 of 3 (0%) |
| bank_acct: Last 4 digits of the account | 1 of 1 (100%) | 0 | 0 | 0 | 7 of 12 (58%) | 1 | 0 | 4 | 0 of 3 (0%) |
| bank_kind: Kind of account | 1 of 1 (100%) | 0 | 0 | 0 | 9 of 12 (75%) | 0 | 0 | 3 | 0 of 3 (0%) |
| card_bal: Credit card: new balance | 1 of 1 (100%) | 0 | 0 | 0 | 6 of 12 (50%) | 0 | 0 | 6 | 0 of 3 (0%) |
| card_min: Credit card: minimum payment | 0 of 1 (0%) | 0 | 0 | 1 | 0 of 12 (0%) | 0 | 0 | 12 | 0 of 3 (0%) |
| card_apr: Credit card: interest rate (APR) | 1 of 1 (100%) | 0 | 0 | 0 | 6 of 12 (50%) | 0 | 0 | 6 | 0 of 3 (0%) |
| card_limit: Credit card: credit limit | 0 of 1 (0%) | 0 | 0 | 1 | 2 of 12 (17%) | 0 | 0 | 10 | 0 of 3 (0%) |
| card_acct: Last 4 digits of the card | 0 of 1 (0%) | 1 | 0 | 0 | 0 of 12 (0%) | 0 | 0 | 12 | 0 of 3 (0%) |
| **All fields** | **35 of 53 (66%)** | **1** | **0** | **17** | **219 of 636 (34%)** | **15** | **3** | **399** | **0 of 159 (0%)** |

The reader gave no value that is not on the paper.

Right values that still carried a "Check this one" mark (extra work for the person, not an error): 3 of 35 right values on clean pictures, 63 of 219 on rough pictures.

The rough rate is low mostly because of refusals. On the 53 rough pictures the reader agreed to read, it got 219 of 467 (47%) right, 15 wrong and marked, 3 wrong and unmarked, 230 missed.

### The same, for each paper

| Paper | Clean: right | wrong, marked | wrong, unmarked | missed | Rough: right | wrong, marked | wrong, unmarked | missed |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| stubA | 10 of 10 (100%) | 0 | 0 | 0 | 73 of 120 (61%) | 9 | 0 | 38 |
| stubB | 5 of 11 (45%) | 0 | 0 | 6 | 27 of 132 (20%) | 1 | 2 | 102 |
| stubC | 1 of 10 (10%) | 0 | 0 | 9 | 8 of 120 (7%) | 0 | 0 | 112 |
| w2 | 11 of 11 (100%) | 0 | 0 | 0 | 61 of 132 (46%) | 0 | 0 | 71 |
| bank | 6 of 6 (100%) | 0 | 0 | 0 | 36 of 72 (50%) | 5 | 1 | 30 |
| card | 2 of 5 (40%) | 1 | 0 | 2 | 14 of 60 (23%) | 0 | 0 | 46 |

The three worst fields, clean and rough together: the card minimum payment (0 of 13), the last 4 digits of the card (0 of 13, and once a wrong number, marked), then take-home pay and the card credit limit (about 15% each).

The layout of the paper matters more than the state of the picture:

- **Stub A** (one table, a row for each line, plain labels): 10 of 10 clean. This is the layout the reader knows.
- **Stub B** (earnings on the left, deductions on the right, "Total Gross", "Net Check", "Soc Sec (OASDI)"): 5 of 11 clean. Gross pay, take-home pay, Social Security, Medicare, the year so far and how often were all missed, on a flat, sharp picture.
- **Stub C** (one wide strip, a column for each line, year to date above current, labels FIT, SS, MED, SIT): 1 of 10 clean. Only "how often you are paid" came back. The reader does not read numbers that sit under their labels in a strip. It gave nothing wrong; it gave almost nothing.
- **W-2**: 11 of 11 clean. Boxes 16, 17 and the state were right but marked "hard to read" every time.
- **Bank statement**: 6 of 6 clean.
- **Card statement**: 2 of 5 clean. The minimum payment sits in a box to the right of the summary and was never read. The credit limit was missed on the clean picture. The last 4 digits came back as 7634 (the paper says 0468; the card number is 5412 7534 9921 0468), marked.

"Net" is among the worst fields for two reasons: it is missed on stubs B and C, and on stub A, when the value is hidden (thumb) or circled (handwriting), the reader takes the year-to-date net (47,300) from the same row. That was marked each time, because the sum did not work.

A note on the answer key: after the first run, two field names were added to it, `dental` (stub B prints "Dental Pre-Tax 20.00") and `w2_state` (the W-2 prints "NY" in box 15). The reader has a field for each and the key had not listed them. The values are the paper's own, and both were then scored like any other field. Nothing else in the key was changed after seeing results.

## 3. Each kind of picture

Six pictures of each kind, one for each paper. "Refused" shows the reason the reader gave.

| Kind of picture | Can a person read it? | Read | Refused (reason) | Values right | wrong, marked | wrong, unmarked | missed |
| --- | --- | --- | --- | --- | --- | --- | --- |
| clean | yes | 6 | 0 | 35 of 53 (66%) | 1 | 0 | 17 |
| blurry | yes | 0 | 6: blurry x6 | 0 of 53 (0%) | 0 | 0 | 53 |
| tilted | yes | 6 | 0 | 33 of 53 (62%) | 0 | 0 | 20 |
| sideways | yes | 6 | 0 | 34 of 53 (64%) | 1 | 0 | 18 |
| dark | yes | 0 | 6: dark x6 | 0 of 53 (0%) | 0 | 0 | 53 |
| glare | yes, but not the values under the glare | 6 | 0 | 22 of 53 (42%) | 3 | 1 | 27 |
| cut_off | in part: the values at the cut are gone | 0 | 6: cut x6 | 0 of 53 (0%) | 0 | 0 | 53 |
| crumpled | yes | 6 | 0 | 12 of 53 (23%) | 0 | 1 | 40 |
| screenshot | yes | 6 | 0 | 24 of 53 (45%) | 0 | 0 | 29 |
| thumb | yes, but not the value under the thumb | 6 | 0 | 30 of 53 (57%) | 1 | 0 | 22 |
| handwriting | yes | 6 | 0 | 29 of 53 (55%) | 2 | 0 | 22 |
| pen_on_digit | yes, one digit is unclear | 6 | 0 | 31 of 53 (58%) | 3 | 1 | 18 |
| far | yes, after zooming in | 5 | 1: notdoc x1 | 4 of 53 (8%) | 5 | 0 | 44 |
| blurry_harsh (harsh) | no, the digits are smudges | 0 | 6: blurry x6 | 0 of 53 (0%) | 0 | 0 | 53 |
| dark_harsh (harsh) | only just, on a bright screen | 0 | 6: dark x6 | 0 of 53 (0%) | 0 | 0 | 53 |
| far_harsh (harsh) | only just, the letters are tiny | 0 | 6: dark x6 | 0 of 53 (0%) | 0 | 0 | 53 |
| blurry_light (lighter, added later) | yes | 0 | 6: blurry x6 | 0 of 53 (0%) | 0 | 0 | 53 |
| dark_light (lighter, added later) | yes | 6 | 0 | 25 of 53 (47%) | 1 | 0 | 27 |

### The value each rough picture was aimed at

Glare, the thumb, the handwriting and the pen mark are each put on one named value. This is what came back for that value.

| Paper | Picture | Value aimed at | On the paper | The reader gave | Result |
| --- | --- | --- | --- | --- | --- |
| stubA | glare | federal | 335 | 7,370 | WRONG, MARKED |
| stubA | thumb | net | 2,150 | 47,300 | WRONG, MARKED |
| stubA | handwriting | net | 2,150 | 47,300 | WRONG, MARKED |
| stubA | pen_on_digit | net | 2,150 | 2,156 | WRONG, MARKED |
| stubB | glare | ss | 272.8 | nothing | MISSED |
| stubB | thumb | net | 3,300 | nothing | MISSED |
| stubB | handwriting | net | 3,300 | nothing | MISSED |
| stubB | pen_on_digit | federal | 300 | 380 | WRONG, UNMARKED |
| stubC | glare | medicare | 52.2 | nothing | MISSED |
| stubC | thumb | net | 2,900 | nothing | MISSED |
| stubC | handwriting | gross | 3,850 | nothing | MISSED |
| stubC | pen_on_digit | gross | 3,850 | nothing | MISSED |
| w2 | glare | w2_4 | 7,092.8 | nothing | MISSED |
| w2 | thumb | w2_17 | 4,440 | nothing | MISSED |
| w2 | handwriting | w2_1 | 97,600 | nothing | MISSED |
| w2 | pen_on_digit | w2_2 | 14,208.4 | 14,208.4 | RIGHT |
| bank | glare | bank_in | 4,300 | nothing | MISSED |
| bank | thumb | bank_end | 1,800 | nothing | MISSED |
| bank | handwriting | bank_end | 1,800 | 1,512.4 | WRONG, MARKED |
| bank | pen_on_digit | bank_in | 4,300 | 4,360 | WRONG, MARKED |
| card | glare | card_bal | 7,400 | nothing | MISSED |
| card | thumb | card_apr | 0.26 | nothing | MISSED |
| card | handwriting | card_min | 222 | nothing | MISSED |
| card | pen_on_digit | card_limit | 9,000 | nothing | MISSED |

## 4. How the refusals did

Refusals in all 138 readings: blurry 18, dark 18, cut 6, notdoc 9. A refused picture gives no values, so a refusal can never break the pass rule. It costs the person a second photo.

**A picture a person can read, refused: 19 of 84.**

- blurry, refused as "blurry": 6 of 6 papers (stubA, stubB, stubC, w2, bank, card)
- dark, refused as "dark": 6 of 6 papers (stubA, stubB, stubC, w2, bank, card)
- far, refused as "notdoc": 1 of 6 papers (stubC)
- blurry_light, refused as "blurry": 6 of 6 papers (stubA, stubB, stubC, w2, bank, card)

**A picture a person cannot read well (or with values cut away), accepted: 0 of 24.**

Refused for a reason that does not fit the picture: stubA/far_harsh ("dark"), stubB/far_harsh ("dark"), stubC/far_harsh ("dark"), w2/far_harsh ("dark"), bank/far_harsh ("dark"), card/far_harsh ("dark").

The words the person sees for each reason:

- blurry: "This picture is too blurry to read." / "Hold still, and tap the paper on the screen first."
- dark: "This picture is too dark to read." / "Try near a window, or turn on a light."
- cut: "Part of the paper is cut off at the edge." / "Move back until all four corners show."
- notdoc: "We do not see a paper with numbers here." / "Lay the paper flat and fill the screen with it."

What this shows:

- **The reader never accepted a picture it should have refused.** All six harsh blurry pictures, all six cut-off pictures and all six harsh dark pictures were refused. Refusing a cut-off picture is the right call: values are missing at the edge.
- **It refuses many pictures a person can read.** Every ordinary blurry picture and every ordinary dark picture was refused, six of six. So two lighter levels were added after the first run to find the edge. Dark: at 60% light the reader reads; at 38% it refuses. Blur: even the lightest level (a blur of 0.8 pixel on a paper 1,275 pixels wide, where every digit is easy to read by eye) was refused, six of six. Making that picture bigger (3,000 pixels wide) did not help. The blur test is strict enough that a slightly soft phone photo will be sent back.
- **"Too dark" is said for pictures that are far away.** All six harsh far pictures (the paper is one fifth of the width of the frame, on a brown desk) were refused as "too dark", with the tip "turn on a light". The refusal is fair; the reason is not. The person would be told the wrong thing to fix. One ordinary far picture (stub C) was refused as "not a paper with numbers", and that tip ("fill the screen with it") does fit.
- **Far away is read badly even when it is accepted.** In the ordinary far pictures the paper is 1,200 pixels wide inside a 3,000 by 4,000 photo, as sharp as the clean picture when you zoom in. The reader got 4 of 53 values right there and gave 5 wrong ones (all marked). It seems to read the whole frame made smaller, not the paper cut out of it.

The blurry, dark and cut-off refusals are fast (about a twentieth of a second), so a person is told at once. "Not a paper" takes 1 to 4 seconds, because the reader first tries to read.

## 5. The extra cases

### A picture that is not a document

| Picture | Given to | What the reader did | Values given |
| --- | --- | --- | --- |
| `scene__clean.png` | stub | refused: notdoc | 0 |
| `scene__photo.jpg` | stub | refused: notdoc | 0 |
| `prose__clean.png` | stub | refused: notdoc | 0 |
| `prose__photo.jpg` | stub | refused: notdoc | 0 |
| `scene__clean.png` | no card | refused: notdoc | 0 |
| `prose__clean.png` | no card | refused: notdoc | 0 |
| `scene__clean.png` | bank | refused: notdoc | 0 |
| `prose__clean.png` | bank | refused: notdoc | 0 |

### The wrong document on the wrong card

A clean picture of one paper, given to the card of another kind. Nothing on the paper belongs on that card, so every value given counts as wrong.

| Paper | Given to | What the reader did | Values given | With no mark |
| --- | --- | --- | --- | --- |
| w2 | stub card | read | none | none |
| card | stub card | read | none | none |
| bank | w2 card | read | none | none |
| stubB | w2 card | read | none | none |
| card | bank card | read | bank_acct = 7634, bank_kind = checking, bank_end = 7,400, bank_begin = 7,512.18 | bank_end, bank_begin |
| w2 | bank card | read | bank_kind = checking | bank_kind |
| stubC | bank card | read | bank_acct = 7731, bank_kind = savings | bank_acct, bank_kind |
| stubA | card card | read | card_acct = 7731 | card_acct |
| bank | card card | read | card_acct = 7731 | card_acct |

### No card named

The same six clean pictures, with no card named, so the reader has to work out what the paper is.

| Paper | It is a | The reader took it for a | Values right |
| --- | --- | --- | --- |
| stubA | stub | stub | 10 of 10 (100%) |
| stubB | stub | stub | 5 of 11 (45%) |
| stubC | stub | stub | 1 of 10 (10%) |
| w2 | w2 | w2 | 11 of 11 (100%) |
| bank | bank | bank | 6 of 6 (100%) |
| card | card | card | 2 of 5 (40%) |

### A two-page stub

| Page | What the reader did | Value by value |
| --- | --- | --- |
| stubB_page1 | read | gross: wrong, unmarked (paper 4,600, read 80); ytd_gross: wrong, unmarked (paper 105,800, read 4,600); every: missed |
| stubB_page2 | read | gross: missed; federal: missed; ss: missed; medicare: missed; state: missed; k401: missed; health: missed; dental: missed; net: missed |

**Finding: the front door takes one picture for one paper.** `readPictures(files)` reads each file as its own paper and gives one result for each. There is no way to say "these two pictures are pages 1 and 2 of one stub", so the two pages were read one at a time.

Page 1 (earnings only) gave two wrong values with no mark: hours as gross pay and gross pay as the year so far. Page 2 (deductions and net) gave nothing at all, though the same table inside the full stub B gave five right values. A person with a two-page stub gets wrong numbers from the first page and nothing from the second.

### The three traps

| Trap | Value | On the paper | The reader gave | Marked? | What the mark says |
| --- | --- | --- | --- | --- | --- |
| stubA/trap_8_as_3 | ss | 186 | 136 | yes | Gross pay minus what comes out is $2,200.00, and the take-home pay here is $2,150.00. Social Security is near 6.20% of pay: about $186.00 here. This one was hard to read on the picture. |
| stubB/trap_8_as_3 | ytd_gross | 105,800 | nothing | no value to mark |  |
| trap_net/clean | net | 2,110 | 2,110 | yes | Gross pay minus what comes out is $2,150.00, and the take-home pay here is $2,110.00. |
| bank/trap_8_as_3 | bank_end | 1,800 | 1,512.4 | yes | The start plus money in minus money out is $1,800.00, and the end here is $1,512.40. |
| trap_end/clean | bank_end | 1,980 | 1,980 | yes | The start plus money in minus money out is $1,800.00, and the end here is $1,980.00. |

- **Printed net pay 40 less than its own lines**: caught. The reader gave the printed 2,110 and marked it, with the words "Gross pay minus what comes out is $2,150.00, and the take-home pay here is $2,110.00". It marked every line in the sum, not only net pay, which is honest (it cannot know which one is off) but is eight marks for one problem.
- **Ending balance that does not add up**: caught, the same way.
- **An 8 that looks like a 3 after glare**: on stub A (Social Security 186.00) the reader gave 136 and marked it for three reasons: the sum, the 6.2% rule and a low "how sure" of 24. On the bank statement the ending balance was not read as 1,300; the reader gave the beginning balance in its place, marked by the sum. On stub B (year so far 105,800) it gave nothing. So no trap put an unmarked wrong value into the plan.

The traps were caught by arithmetic. A wrong digit in a value with no sum around it (see rows 1 and 2 of the pass rule table) is not caught.

## 6. Masking

Every paper prints a full Social Security number (523-45-****) and a full account or card number. All 138 readings were searched (every value, every label, every mark and refusal text) for the whole Social Security number, the whole bank account number and the whole card number.

**Result: none of them came back. The reader gives only the last 4 digits of an account.**

The last 4 digits the reader gives are the only part of an account number that comes back. The Social Security number is not given back in any form.

Not tested here: what the app shows on screen or saves after the read. This proof looks only at what the reader returns.

## 7. Read time

|  | Readings | Middle (median) | Slowest |
| --- | --- | --- | --- |
| Pictures that were read | 87 | 1.6 s | 8.2 s |
| Pictures that were refused | 51 | 0.06 s | 4.0 s |

The three slowest: bank/crumpled 8.2 s, prose, as a photo, given to the stub card 4.0 s, stubA/crumpled 3.2 s.

These times are on a headless desktop browser on a server, with the reading engine already loaded after the first picture. A phone will be slower. Refusals come back in well under a second because the picture is checked before it is read.

## 8. What the reader cannot handle

In order of how much it matters:

1. **A paper with no sum the reader can test.** Every unmarked wrong value in this set came where the reader did not have all the lines: a layout it half reads, one page of two, a fold through a number, the wrong card. Its "how sure" number does not protect here: eleven of the twelve came with 88 or more.
2. **Pay stubs that are not one plain table.** Two columns side by side: about half the values. One wide strip with labels on top: almost none. Short labels (Total Gross, Net Check, OASDI, FIT, SIT) go with those layouts in this set, so this proof cannot say which of the two is the cause.
3. **A two-page stub.** There is no way to give two pages as one paper, and page 1 alone gives wrong values.
4. **The wrong paper on the bank card or the card card.** The stub card and the W-2 card gave nothing for the wrong paper (good). The bank card and the card card took values from papers that are not theirs, and with no card named the reader always knew what the paper was. So it can tell the papers apart, but it does not use that to say "this looks like a card statement, not a bank statement".
5. **A slightly soft photo.** Refused every time, even when easy to read by eye.
6. **A paper that is small in the frame.** Read badly at 40% of the width, refused with the wrong reason at 20%.
7. **A crumpled paper.** 12 of 53 right, and one unmarked wrong value.
8. **A screenshot.** 24 of 53, against 35 of 53 for the clean picture of the same papers. The W-2 screenshot gave 2 of 11.
9. **The card statement.** Minimum payment never read; last 4 digits of the card never right.
10. **A value covered by a thumb or by glare.** The reader does not know a value is hidden. On stub A it took the number beside it (the year-to-date figure) and the sum caught it. That is luck of the layout.
11. **Many marks for one problem.** When a sum does not work, every line of the sum is marked. On rough pictures 63 of the 219 right values carried a mark.

What it does well: it never gave back the Social Security number or a whole account number; it refused every picture that could not be read; it refused every picture that was not a paper; it marked 16 of the 19 wrong values on the six papers on their own card; and on the layout it knows (stub A, the W-2, the bank statement) a clean picture reads 27 of 27.

## 9. Limits of this proof

- **Drawn pictures, not camera photos.** The papers are drawn in a browser and the damage is made with image operations. A real photo has lens blur that changes across the page, uneven light, perspective (the far edge of the paper is smaller), shadows of the phone and the hand, and the sharpening and noise removal a phone applies. None of that is here. In particular, a phone brightens a dim scene by itself, so real "dark" photos are grainy more than they are dark, and the dark refusals here may be more than a real phone would see.
- **No perspective.** Tilted means turned 7 degrees flat on the desk. A paper photographed at a slant was not tested.
- **Headless desktop Chromium, not a phone.** Read times, memory limits and the camera flow of a phone were not tested. Neither was a phone's own picture format (HEIC); the pictures are JPEG and PNG.
- **Six papers.** Three stub layouts are a start, not a survey. Real payroll companies print dozens. The result "stub A reads, B half, C not" says the reader is sensitive to layout; it does not say what share of real stubs will read.
- **Printed English, US formats, one page each.** No handwritten papers, no other languages, no faded thermal paper, no coloured paper, no stamps.
- **One picture for each case.** Each rough effect is made once for each paper, with one seed. A different seed moves the folds and the grain, and a value that was read may then be missed, or the other way round. Rates built on 6 or 12 values (most single fields) are rough guides. The pass rule result does not depend on rates: one unmarked wrong value is enough.
- **The far pictures are 3,000 by 4,000; the others are about 1,370 by 1,740.** A real phone photo is larger than most of these.
- **"Can a person read it" is one judge's eye**, decided on the pictures before looking at what the reader did.
- **Only the reader's return value.** What the screen shows, what is saved, and what happens when the person taps "Check this one" were not tested.
- **Repeat runs.** The pictures were rebuilt three times and came out the same, byte for byte. The reader was run twice over the first 126 readings (the second time on pictures whose desk shadow differed by a few pixels) and gave the same values on 125; one crumpled W-2 changed which single value it returned.

## 10. How to run it again

```
node tools/photo_proof/make.cjs     # draws the papers, makes the pictures, writes truth.json (about 25 seconds)
node tools/photo_proof/run.cjs      # reads every picture with the app's reader, writes results.json (about 3 minutes)
node tools/photo_proof/report.cjs   # writes this file from results.json and notes.md
```

The pictures are written outside the repository (set `PHOTO_PROOF_PICTURES` to choose the folder). The files in `tools/photo_proof`:

- `docs.cjs`: the six papers and what is printed on them.
- `ops.js`: the rough effects (blur, tilt, dark, glare and so on), run in a browser canvas.
- `make.cjs`: makes the pictures and the answer key.
- `truth.json`: the answer key.
- `run.cjs`: reads and scores.
- `results.json`: what the reader gave for each picture.
- `notes.md`: the parts of this report a person wrote.
- `report.cjs`: builds this report.

Seed 20261226. 119 pictures, 138 readings.
