These are the parts of docs/PHOTO-PROOF.md that a person wrote. report.cjs puts each part in its place.
A part starts at a line "@@ name". The numbers named in these notes are from the third run, 26 December 2026;
if you run again and the tables change, read these notes again and correct them.

@@ intro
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

@@ pass
The one unmarked wrong value of the second run (a pen stroke that turns 187.40 into 187.48 on stub B) is still read as 187.48, and is now marked for two reasons: "These add up to within a few cents, not exactly." and "Pen marks are on this line of the picture."

All 72 wrong values in this run carry a mark. 22 of them are in the fresh set, which was built to make exactly this kind of error.

@@ fields
The read rates of the first-run set did not move between the second and the third run: clean 50 of 53, rough 423 of 636. What changed is the marking (see "Over-marking" above the per-paper table).

The three worst fields, clean and rough together: the last 4 digits of the card (1 of 13; the clean picture still gives 7634 for a card that ends 0468, marked), the gross pay so far this year (19 of 39), then the bank ending balance and W-2 boxes 3 and 4 (7 of 13 each).

Rough pictures that lose the most: blurry (15 of 53, with 7 wrong values, all marked), crumpled (22 of 53), glare (31 of 53) and the screenshot (32 of 53).

**Over-marking, in words.** On the six clean pictures 17 of the 50 right values are marked (in the second run: 3). Which ones: on the W-2, 7 of 11 (boxes 1, 2, 12 D, 12 DD, 16, 17 and the state); on the card statement, all 4 right values; on the bank statement, the last 4 digits and the kind of account; on stubs A and C, the year so far and how often; on stub B, none. The reason given is almost always "Nothing else on the picture confirms this number." So a value that is not part of a sum that closes is now marked, however clearly it was read. That is what closed the gap in the pass rule, and it is also why a perfect, flat W-2 now asks the person to check seven of eleven rows.

A note on the answer key: no earlier entry was changed. Entries were added for the new pictures only.

@@ refusals
What this shows (unchanged from the second run):

- **No picture a person can read was refused**, in any of the three sets.
- **Seven pictures a person cannot read well were accepted**: the six harsh far pictures and the harsh blurry stub D. None gave an unmarked wrong value: 10 right values, 2 wrong and marked, the rest missed. The person gets an almost empty result where "move closer" would be more useful.
- **The reasons fit**, with one exception that harms nothing: the drawn scene (a house and a tree) is refused as glare ("Light washes out part of this picture"), three times of three on the flat drawing.
- **The wrong paper on a card** gives no values and a sentence that names the paper, nine of nine.

@@ twopage
The two pages were given together, as one paper. Result: 10 of 11 right, none wrong, none marked. Only "how often you are paid" is missing (it is missing on the whole stub B too). Each page alone also reads right. The same as in the second run.

@@ traps
- **Printed net pay 40 less than its own lines**: caught. Every line of the sum is marked.
- **Ending balance that does not add up**: caught.
- **An 8 that looks like a 3 after glare**: stub A, 186 read as 136, marked. Bank statement, 1,800 read as 1,300, marked. Stub B, the year so far was not given.

No trap put an unmarked wrong value into the plan.

@@ unseen_intro
This is the unseen set of the second run: stub D (a fourth layout) with its rough pictures, and 16 rough pictures of the older papers. The builder has seen it once since, so it is no longer a blind test.

@@ unseen
- The pen mark that slipped through last time is now marked (section 1). No unmarked wrong value in this set.
- The read rate did not move: 186 of 299, as in the second run. Stub D clean is still 7 of 10: take-home pay (in the box at the top), Social Security ("Social Sec Tax") and how often are not given. So the builder did not tune the reading to this layout between the runs; only the marking changed.
- 148 of the 186 right values carry a mark.

@@ fresh_intro
34 pictures made for this run, after the reader was last changed. They aim at one digit read wrong, because that is how the last unmarked value got through.

- **Two new papers, clean.** Stub E: a narrow wage slip like a till receipt, dotted lines between label and amount, the year so far in a block of its own, paid weekly, with the words "Total wages", "Federal withholding", "Amount paid". And stub A printed with its two number columns right beside each other.
- **17 pen or pencil strokes over one digit**: blue pen, black pen and grey pencil; in the dollars and in the cents; on four stubs, the W-2 and both statements. Fifteen go through the middle of a 0 (it then looks like an 8). Two run along the top of a 1 (meant to look like a 7).
- **4 stains**: a coffee ring whose line crosses the digits of a number (it also crosses the rows above), and a grey smudge on one digit.
- **4 folds**: a crease that runs along one row of numbers.
- **4 digits partly cut by glare.**
- **2 stubs with one deduction line covered** by a sticky note, so the sum cannot close. The year-to-date figure of the covered line still shows beside the note.
- **1 tilted picture** of the stub with close columns.

Every one of these is a sharp, flat photo that a person can read; the only doubt is the one digit.

@@ fresh
What the fresh set says:

- **No unmarked wrong value.** The marks did what the pass rule asks.
- **The strokes do fool the reading.** Of the 31 values aimed at, 19 were read wrong (335.00 as 335.80, 4,200 as 4,280, 9,000 as 9,080, 2,900 as 2,300 and so on), and all 19 were marked. 9 were read right (7 of them marked anyway), and 3 were not given. So the reader does not see through a pen stroke; it is the marking that protects the plan.
- **Pen colour made no difference to safety.** Blue, black and pencil were each read wrong at times and marked every time. The two strokes along the top of a 1 did not change the reading (both read right).
- **The covered line** (the sticky note): the reader did not give the hidden value, did not take the year-to-date figure in its place, and marked every line of the sum because it no longer closes. This is the right behaviour.
- **Two numbers close together** were kept apart: 10 of 10, flat and tilted.
- **The coffee ring** did the most damage: on the bank statement, withdrawals 4,012.40 came back as 42.40 (marked); on stub A, take-home pay came back as the year-to-date figure 47,300 (marked).
- **Stub E, the new layout, reads badly**: 4 of 8 on the clean picture. Gross pay ("Total wages"), take-home pay ("Amount paid"), the year so far and how often were not given, and the reader said it was not sure what kind of paper this is. With a fold through one row it gave 1 right and 3 wrong (all marked); with a pen mark, 0 right and 1 wrong (marked). Nothing unmarked, but for a person this slip is mostly typing.
- **Marks are everywhere in this set**: 186 of the 238 right values are marked (78%). One pen stroke on a stub marks every line of the sum.

@@ masking
The last 4 digits the reader gives are the only part of an account number that comes back. The Social Security number is not given back in any form. The sentences that name the paper were searched too.

Not tested here: what the app shows on screen or saves after the read. This proof looks only at what the reader returns.

@@ repeat
The answers were compared whole: a value that moved by a cent, a "how sure" number that moved by one, or a mark that came or went would count as a change. There was none.

This covers clean pictures only, three reads each, in three separate browsers on one machine. Rough pictures were read once.

@@ time
These times are on a headless desktop browser on a server, with the reading engine already loaded after the first picture. A phone will be slower. The times did not change from the second run.

Twice during this run the runner stood still for some minutes between two readings. The reader's own clock shows no slow reading (the slowest is under 6 seconds), and the pictures of those batches read in 2 to 3 seconds when tried alone. The cause was not found; it may be the test machine or the browser start. It is named here so that nobody takes the wall-clock time of a full run for the speed of the reader.

@@ cannot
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

@@ limits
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

@@ rerun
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
