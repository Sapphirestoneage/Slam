These are the parts of docs/PHOTO-PROOF.md that a person wrote. report.cjs puts each part in its place.
A part starts at a line "@@ name". The numbers named in these notes are from the second run, 26 December 2026;
if you run again and the tables change, read these notes again and correct them.

@@ intro
**Second run**, 26 December 2026, on branch `beta`, after the reader was changed in answer to the first run. Written by an agent that did not write the reader and did not open its code. The reader was used only through its front door, `tools/e2e/read_picture.cjs`, the same steps the app runs. The pictures were rebuilt with `make.cjs`, read with `run.cjs` and scored with `report.cjs`; nothing was taken from the results file that was in the tree.

What was tested: the same six made-up papers as the first run (three pay stubs with different layouts, a W-2, a bank statement, a card statement), each as a clean picture and as fifteen rougher ones, plus pictures that are not papers, papers given to the wrong card, a two-page stub and three traps. Every one of those pictures is the same as in the first run, byte for byte, and its answer key is unchanged. **New in this run: 32 pictures the builder of the reader has never seen** (a fourth stub layout with its rough pictures, and 16 new rough pictures of the old papers), and the two pages of the two-page stub given together as one paper.

Each value is scored one of four ways:

- **Right**: the value on the paper.
- **Missed**: on the paper, but not given back (or the whole picture was refused). Costs the person some typing. Harms nothing.
- **Wrong, marked**: a different value, with a "Check this one" mark on its row.
- **Wrong, unmarked**: a different value with no mark. This is the one the pass rule forbids.

The short version: the first run found 12 unmarked wrong values; this run finds 1, and it is in the unseen set. On the pictures of the first run the reader now reads far more (clean 94%, was 66%; rough 67%, was 34%) and no longer refuses pictures a person can read. On the layout it had not seen it reads less (7 of 10 clean) and marks every value it gives.

@@ pass
The one, in plain words: on the two-column stub (stub B), a new pen mark was drawn through the last 0 of the state tax, 187.40, so that it looks like 187.48. The reader gave 187.48, sure 90, with no mark. The error is 8 cents. The sum of the stub is then also 8 cents off, and the reader did not object to that, so its sum test lets a few cents pass. Its pen-mark test did not see this stroke either (it did see the pen on other pictures: "Pen marks are on this line of the picture").

The answer key for this value is 187.40, the printed number. A person looking closely would see ink on the last digit and might hesitate too; but nothing on the row tells them to look, and that is what the rule asks for.

All 12 unmarked wrong values of the first run are gone:

- Glare on stub B: the wrong state tax is now marked.
- Pen on the federal tax of stub B (300 read as 380): still read as 380, now marked twice (the sum, and "Pen marks are on this line").
- Two-page stub, page 1: now right.
- Crumpled bank statement: the withdrawals are now missed, not given wrong.
- Wrong card (7 values): no values are offered at all; the reader names the paper it sees.

So on the 138 readings of the first run the count is 0. The rule as written covers the whole set, and the whole set has 1.

@@ fields
The three worst fields, clean and rough together: the last 4 digits of the card (1 of 13; the clean picture still gives 7634 for a card that ends 0468, marked), the gross pay so far this year (19 of 39), then the bank ending balance and W-2 boxes 3 and 4 (7 of 13 each).

By paper, clean: stub A, stub C, the W-2 and the bank statement read in full. Stub B misses the year so far and how often. The card statement gives a wrong last 4 digits, marked. Stub C went from 1 of 10 to 10 of 10 and the card minimum payment from never read to read: the layouts that failed in the first run now work. Those are the very pictures the builder had in hand, so read section 6 beside this one.

Rough pictures that still lose the most: blurry (15 of 53, with 7 wrong values, all marked), crumpled (22 of 53), glare (31 of 53) and the screenshot (32 of 53).

A note on the answer key: it is the key of the first run, unchanged (the test compares the old entries one by one). The two field names added during the first run (`dental`, `w2_state`) are still there. Entries were added for the new pictures only.

@@ refusals
What this shows:

- **No picture a person can read was refused.** In the first run 19 were. Ordinary blurry and dark pictures are now read. The price shows in the blurry row of section 3: the reader accepts the picture and then gets 15 of 53, with 7 wrong values. All 7 are marked.
- **Seven pictures a person cannot read well were accepted**: the six harsh far pictures and the harsh blurry stub D. None gave an unmarked wrong value. Together they gave 10 right values, 2 wrong and marked, and the rest missed; the harsh blurry stub D gave nothing. Accepting them is not harmful here, but the person gets an almost empty result where "move closer" would be more useful.
- **The reasons now fit.** In the first run far pictures were refused as "too dark". That is gone.
- **A drawn scene is refused as glare.** The picture of a house and a tree was refused with "Light washes out part of this picture", three times of three on the flat drawing (the same scene as a tilted photo was refused as "not a paper"). The refusal is right and nothing is read; the tip would send a person the wrong way.
- **The wrong paper on a card** is refused with a sentence that names the paper ("This looks like a card statement, not a bank statement."), nine of nine. No tip comes with it.

@@ twopage
The front door now takes the pages of one paper as a list, and the two pages were given that way. Result: 10 of 11 right, none wrong, none marked. Only "how often you are paid" is missing (it is missing on the whole stub B too). In the first run page 1 alone gave two unmarked wrong values and page 2 gave nothing; now each page alone also reads right.

The runner was changed for this: an entry of the answer key may hold `files` (a list of pages), and `run.cjs` passes that list through.

@@ traps
- **Printed net pay 40 less than its own lines**: caught, as before. Every line of the sum is marked.
- **Ending balance that does not add up**: caught, as before.
- **An 8 that looks like a 3 after glare**: on stub A, 186 read as 136, marked by the sum and by the 6.2% rule. On the bank statement the ending balance is now read as 1,300 (the trap value itself) and marked by the sum. On stub B the year so far was not given.

No trap put an unmarked wrong value into the plan.

@@ unseen_intro
These 32 pictures did not exist when the reader was changed. They are the fairest measure in this report, because the other pictures were in the builder's hands.

- **Stub D**, a new layout: take-home pay first, in a box at the top; deductions before earnings; other words ("Fed Income Tax", "Social Sec Tax", "Health Plan", "Gross Earnings", "Take Home Pay", "Paid: Biweekly"). Clean, then the same fifteen rough pictures as every other paper.
- **16 new rough pictures of the old papers**: a fainter blur (0.5 pixel), tilts of 4 degrees the other way, 10 and 12 degrees, glare on a different value (four papers), a pen mark on a different digit (four papers), and new folds (three papers).

@@ unseen
What the unseen set says:

- **The one unmarked wrong value of this run is here** (the pen mark on the state tax of stub B, see section 1). The three other new pen marks were read wrong too (3,080 as 3,880; 4,440 as 4,448; 4,012.40 as 4,812.40) and all three were marked. So was the pen mark on stub D (200 as 260).
- **The new layout reads less.** Stub D clean: 7 of 10. Take-home pay (in the box at the top), Social Security ("Social Sec Tax") and how often were not given. On the three stubs of the first run the clean rate is 29 of 31.
- **The new layout is marked from top to bottom.** All 7 right values on the clean stub D carry "Nothing else on the picture confirms this number", and so does every right value on its rough pictures (66 of 66). That is the safe side: without take-home pay the reader has no sum, and it says so. For the person it means a clean, sharp stub where every row asks to be checked.
- **New rough pictures of the old papers hold up**: 109 of 139 right (78%), against 67% for the rough pictures of the first run. New tilts and the fainter blur read in full. New folds are uneven: the bank statement 6 of 6, stub A 3 of 10, the card statement 1 of 5.
- **Values under glare** were given wrong and marked (stub D state tax, stub A net pay, the bank ending balance) or not given (W-2 box 1, card minimum payment). None unmarked.

@@ masking
The last 4 digits the reader gives are the only part of an account number that comes back. The Social Security number is not given back in any form. The new sentences that name the paper ("This looks like ...") were searched too.

Not tested here: what the app shows on screen or saves after the read. This proof looks only at what the reader returns.

@@ time
These times are on a headless desktop browser on a server, with the reading engine already loaded after the first picture. A phone will be slower. A read takes about half a second longer than in the first run (2.0 s, was 1.6 s). Refusals are no longer near-instant on the whole (1.6 s, was 0.06 s), because many of them now come after the reading: the wrong-paper refusals, and the checks that used to stop blurry and dark pictures at the door.

@@ cannot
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

@@ limits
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

@@ rerun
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
