These are the parts of docs/PHOTO-PROOF.md that a person wrote. report.cjs puts each part in its place.
A part starts at a line "@@ name". The numbers named in these notes are from the run of 26 December 2026; if you
run again and the tables change, read these notes again and correct them.

@@ intro
Run of 26 December 2026, on branch `beta`. Written by an agent that did not write the reader and did not open its code. The reader was used only through its front door, `tools/e2e/read_picture.cjs`, the same steps the app runs.

What was tested: six made-up papers (three pay stubs with different layouts, a W-2, a bank statement, a card statement), each as a clean picture and as fifteen rougher ones, plus pictures that are not papers, papers given to the wrong card, a two-page stub and three traps. The numbers on the papers come from the made-up households in `app/test/clients.js` and every paper adds up. The answer key (`tools/photo_proof/truth.json`) is made from the papers, never from what the reader said.

Each value is scored one of four ways:

- **Right**: the value on the paper.
- **Missed**: on the paper, but not given back (or the whole picture was refused). Costs the person some typing. Harms nothing.
- **Wrong, marked**: a different value, with a "Check this one" mark on its row.
- **Wrong, unmarked**: a different value with no mark. This is the one the pass rule forbids.

The short version: the reader is careful more than it is able. It refuses a lot and it misses a lot, and most of what it gets wrong it marks. But the pass rule asks for zero unmarked wrong values, and there are 12.

@@ pass
What the twelve are, in plain words:

1. **Glare, two-column stub** (row 1). The glare sat on Social Security. The reader then gave 10.20 for state tax (the paper says 187.40), sure 94 of 100. It had not found gross or net on this layout, so it had no sum to test the value against.
2. **Pen mark on a digit, two-column stub** (row 2). A pen stroke through the first 0 of 300.00 makes it look like 380.00, and the reader gave 380, sure 90. A person looking closely would see the ink. The same pen trick on stub A (net pay 2,150 read as 2,156) was caught and marked, because there the reader had every line and the sum did not work. So the catch depends on the sum, and the sum needs gross and net.
3. **Two-page stub, page 1** (rows 3 and 4). The reader took the hours (80.00) for gross pay and the gross pay (4,600) for the year so far, both with no mark. This is the most serious one: a clean, sharp picture, and two confident wrong values.
4. **Crumpled bank statement** (row 5). Withdrawals 4,012.40 came back as 12.40: the first digits were lost in a fold. Deposits were missed, so the "start plus in minus out" test could not run.
5. **Wrong card** (rows 6 to 12). A card statement given to the bank card: its new balance (7,400) became the bank ending balance and its previous balance became the beginning balance, unmarked. This would put a debt into the plan as cash. The other five are smaller: the last four digits of a bank account printed on a stub or statement taken as the last 4 of a card or account, and a "kind of account" (checking, savings) given for a W-2 and a stub. On the stub the word "savings" came from the name of the bank.

How to weigh them: rows 1 to 5 are real papers on their own card, and rows 6 and 7 turn a debt into cash. Rows 8 to 12 are low harm (four digits and a kind of account), but by the rule as written they count.

What the twelve have in common: in every case the reader had no sum to test the value against. Where it has all the lines of a paper (stub A, the bank statement), it marked every wrong value in this set. So the mark comes from arithmetic, not from doubt about the picture: eleven of the twelve came with "how sure" at 88 or more.

@@ fields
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

@@ refusals
What this shows:

- **The reader never accepted a picture it should have refused.** All six harsh blurry pictures, all six cut-off pictures and all six harsh dark pictures were refused. Refusing a cut-off picture is the right call: values are missing at the edge.
- **It refuses many pictures a person can read.** Every ordinary blurry picture and every ordinary dark picture was refused, six of six. So two lighter levels were added after the first run to find the edge. Dark: at 60% light the reader reads; at 38% it refuses. Blur: even the lightest level (a blur of 0.8 pixel on a paper 1,275 pixels wide, where every digit is easy to read by eye) was refused, six of six. Making that picture bigger (3,000 pixels wide) did not help. The blur test is strict enough that a slightly soft phone photo will be sent back.
- **"Too dark" is said for pictures that are far away.** All six harsh far pictures (the paper is one fifth of the width of the frame, on a brown desk) were refused as "too dark", with the tip "turn on a light". The refusal is fair; the reason is not. The person would be told the wrong thing to fix. One ordinary far picture (stub C) was refused as "not a paper with numbers", and that tip ("fill the screen with it") does fit.
- **Far away is read badly even when it is accepted.** In the ordinary far pictures the paper is 1,200 pixels wide inside a 3,000 by 4,000 photo, as sharp as the clean picture when you zoom in. The reader got 4 of 53 values right there and gave 5 wrong ones (all marked). It seems to read the whole frame made smaller, not the paper cut out of it.

The blurry, dark and cut-off refusals are fast (about a twentieth of a second), so a person is told at once. "Not a paper" takes 1 to 4 seconds, because the reader first tries to read.

@@ twopage
**Finding: the front door takes one picture for one paper.** `readPictures(files)` reads each file as its own paper and gives one result for each. There is no way to say "these two pictures are pages 1 and 2 of one stub", so the two pages were read one at a time.

Page 1 (earnings only) gave two wrong values with no mark: hours as gross pay and gross pay as the year so far. Page 2 (deductions and net) gave nothing at all, though the same table inside the full stub B gave five right values. A person with a two-page stub gets wrong numbers from the first page and nothing from the second.

@@ traps
- **Printed net pay 40 less than its own lines**: caught. The reader gave the printed 2,110 and marked it, with the words "Gross pay minus what comes out is $2,150.00, and the take-home pay here is $2,110.00". It marked every line in the sum, not only net pay, which is honest (it cannot know which one is off) but is eight marks for one problem.
- **Ending balance that does not add up**: caught, the same way.
- **An 8 that looks like a 3 after glare**: on stub A (Social Security 186.00) the reader gave 136 and marked it for three reasons: the sum, the 6.2% rule and a low "how sure" of 24. On the bank statement the ending balance was not read as 1,300; the reader gave the beginning balance in its place, marked by the sum. On stub B (year so far 105,800) it gave nothing. So no trap put an unmarked wrong value into the plan.

The traps were caught by arithmetic. A wrong digit in a value with no sum around it (see rows 1 and 2 of the pass rule table) is not caught.

@@ masking
The last 4 digits the reader gives are the only part of an account number that comes back. The Social Security number is not given back in any form.

Not tested here: what the app shows on screen or saves after the read. This proof looks only at what the reader returns.

@@ time
These times are on a headless desktop browser on a server, with the reading engine already loaded after the first picture. A phone will be slower. Refusals come back in well under a second because the picture is checked before it is read.

@@ cannot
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

@@ limits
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

@@ rerun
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
