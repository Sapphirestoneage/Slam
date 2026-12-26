# Re-test of the picture flow on "Bring your documents"

Tested at commit `240fe938`, app version `099d9346`, on 2026-12-26, by the same independent tester who wrote `REPORT.md`. Through the page only, with Playwright and Chromium, served on my own port. Widths 390 and 1280, plus 1440 for the main path. No app code was read in `js/math` or `js/screens`, none was changed, and no git command that changes anything was run.

Made-up private numbers are masked here: SSN XXX-XX-6789, bank account XXXX XXXX 7731, card XXXX XXXX XXXX 0468.

## The short answer

1. Was anything saved before a Yes? **No.** 197 picture reads (every entry in `tools/photo_proof/truth.json` that names a card, including the two-page one), each on a fresh page: the saved plan was the same before and after every read. Leaving, reloading, another card, Retake, a new picture, a refused picture, a failed reader: plan unchanged in each.
2. Was any private number visible? **No full number anywhere.** One small leak: on one crumpled bank picture the crop for "Kind of account" shows the words "Account number:" and the first two digits of the account.
3. Was every wrong value marked? **Yes.** 1,128 rows read, 1,048 right, 76 wrong, and all 76 wrong ones carry "Check this one". None was shown as "Read clearly".
4. Did any request carry picture data? **No.** While reading, the page only fetched its own four reader files. Nothing was POSTed.

Two things are still open: a reading that stalls takes 61 seconds to give up, not 30, and one kind of stall never gives up at all (builder claim 3). And the last 4 digits of a card are still read from the wrong group on two pictures (claim 1).

## The builder's 13 claims

| # | Claim | Result | Evidence |
|---|---|---|---|
| 1 | No crop for any line with an account or card number; last 4 reads the last group | **Partly** | Crops: fixed. All 29 "last 4" rows (23 bank, 6 card) say "This line is not shown: a private number was on it." and I looked at all 984 crop images: none shows a card, account or Social Security number in full. Last 4 of the bank account: 7731 on all 23. Last 4 of the card: right on 2 of 5 card pictures (tilted, crumpled). `card/clean` reads 0466 (one digit off). `card/screenshot` and `card/far` give four digits that are a misread of the second and third group, not the last group. All five are marked "Check this one", so none goes in without a Yes, but with the crop hidden the person has nothing on screen to check it against. The row was not offered at all on 16 of 27 card pictures. |
| 2 | Change refuses letters, minus and blank, keeps the row, rounds to cents | **Fixed** | 18 inputs at both widths. `abc`, blank, `-50`, `12abc`, `1e3`, `--5`, spaces, Arabic digits: nothing saved, the row stays, and it says "Type the amount in numbers only, like 350.25. Nothing was changed." `350.999` saves 351, `350.994` saves 350.99, `1,234.56` saves 1234.56, `$350` saves 350. One new small thing: `.5` is refused, though it is an amount. `99999999999` is still taken. |
| 3 | A failed or stalled reading drops to taps within 30 seconds, no page error | **Partly** | Failed (file refused): fixed. Within 3 seconds: "We could not read this picture. Try once more, or use the taps. What you confirmed is kept." with Retake, "Enter it by taps instead" and the tap fields open. No page error. Stalled (the file never answers): for the words file, the worker file and the wasm file the same message came at **61 seconds**, both widths. For the first reader file (`tesseract.esm.min.js`) the card still said "Reading the picture on this device..." after **240 seconds**, with no message. The page itself stays usable (the card's own "Enter it by taps" still works), the plan is unchanged, and there is no page error. |
| 4 | Every refusal and empty read gives one reason, one tip, Retake and "Enter it by taps instead" | **Fixed** | All 41 refusals in the sweep have both buttons and a reason line plus a tip line. The three pictures that had no tip before (`stubD__blurry_harsh`, `stubC__blurry_light`, `w2__far_harsh`) now say "We could not find the numbers on this picture. Move closer and hold still, so the print is sharp." with both buttons, at both widths. Files that are not pictures: "One file could not be opened as a picture. Pick it again, or take a new photo of that page." with both buttons. |
| 5 | Card statement crops show the value's own line | **Fixed** | All 78 card crops looked at. "New balance 7,400.00", "Minimum payment due 222.00", "Purchases 26.00%", "Credit limit 9,000.00". No spliced lines such as "Previous balance 7,400.00". |
| 6 | After Undo the rows come back and the message follows the plan | **Fixed** | After "Undo: Confirmed: 8 things" the card says "Read from your picture: 8 to check" with the 8 rows and "Yes, all 8 of these are right". Undo of one Yes brings that row back. Redo is offered. Still no live region announces it (minor). |
| 7 | "Read it to me" Back and Next reachable at 390 and 1280 | **Fixed** | Back and Next now sit above the keys. At 390: Next at 400 to 444 px, keys end at 700, the Undo bar starts at 739. At 1280: Next at 456 to 500, keys end at 756. |
| 8 | Back shows the saved number; the end says the reason once with a button per line | **Fixed** | Back shows `$3080`. With take-home typed as 2510: "Check these. Gross pay minus what comes out is $2,150.00, and the take-home pay here is $2,510.00." once, then one button per line. Tapping the take-home line opens it with 2510; typing 2150 saves it and the list clears. Leftovers: emptying a saved box and tapping Next keeps the old value; the pad takes `1.234567`; opening the pad again starts at 1 of 16. |
| 9 | A new picture replaces the old review | **Fixed** | Stub A review open, then a blurry, dark or not-a-paper picture: only the refusal shows. Then stub B: only B's 9 rows. Plan unchanged each time. Both widths. |
| 10 | Pages that disagree mark every row; page order does not matter | **Fixed** | Two pages of stub B, either order: the same 10 rows, 1 marked. Page 1 alone, then "Add another page": same. Two different stubs together: all 11 rows marked, with "These pages do not look like one paper." "How often you are paid" is still not read from the two-page stub. |
| 11 | Retake reopens the chooser used; a 0-byte file does not drop the good page | **Partly** | By clicking the real buttons: after "Pick a picture", Retake opens the picture chooser; after "Take a photo", the camera. After "Choose the file", Retake opens the **camera**, not the file chooser (both widths, from the refusal and from the review). 0-byte file with a good page: fixed. The message names the one file that could not be opened and the good page's rows are still there. Same with "Add another page". |
| 12 | Console errors on a W-2 read: unproven | **Not seen** | 28 W-2 pictures in the sweep and the W-2 reads in the task runs: no console error and no page error on any. I could not make the earlier two messages come back. |
| 13 | The house drawing is told it is not a paper | **Fixed** | "We do not see a paper with numbers here. Lay the paper flat and fill the screen with it." with both buttons, on all 7 scene and prose pictures. |

## The main checks, in full

### Nothing in the plan before a Yes

Sweep: 197 reads at 1280, one fresh page each. `localStorage.slam_plan_v1` compared before the picture and after the read settled. Changed: 0 of 197.

Paths, at 390 and 1280:

| Path | Plan change |
|---|---|
| Read a clean stub, no Yes | none |
| Leave to the plan screen and come back (the review is still there) | none |
| Reload (the review is gone) | none |
| Read a W-2 on its card while the stub is unconfirmed | none |
| Retake, new picture, refused picture, blurry picture after a good one | none |
| Not a picture, 0 bytes, random bytes, cut-short file, tiny, 9000 px, 16000 px | none |
| Reader files refused or stalled | none |
| W-2 on the bank card, then "Read it as a W-2" | none until a Yes |
| Tap Change, type, do not Save | none |

One Yes puts in only that value. Yes on "How often you are paid" added `a.pay_every: "two_weeks"`, its `exact` mark, the document record and the date, and nothing else. Yes on "Gross pay so far this year" added only `docs.values.ytd_gross`. Change on a row saves the typed number as Exact, marked `from: "you"`.

### Rows marked "Check this one"

- They come first on every one of the 156 reviews.
- New since the first test: the clearly read rows have no Yes or Change until the marked rows are answered ("Answer the 2 above first."). "Yes, all N of these are right" appears only after that. So a marked row cannot be passed by "Yes to all". It can only be left alone, which saves nothing.
- Reasons are in plain words: "Nothing else on the picture confirms this number.", "The picture is dark or soft here.", "Pen marks are on this line of the picture.", "Gross pay minus what comes out is $2,150.00, and the take-home pay here is $47,300.00."
- Trouble: the mark is used a lot. 797 of 1,128 rows are marked, while 76 are wrong. 102 of 156 reviews have every row marked. A clean W-2 has 7 of 11 marked, a clean card statement 5 of 5, clean stubs D and E all of theirs. When nearly everything says "Check this one", it stops pointing at the rows that need it.

### Private numbers

- DOM text and `localStorage` scanned after each of the 197 reads for the SSN, bank account, card number, employer number and state number, whole and by group: 0 hits. Again after a Yes on every row of a stub, a W-2 and a bank statement, both widths: 0 hits. No session storage, IndexedDB or cache entries.
- Crops: all 984 crop images saved and looked at, every one (78 card, 107 bank, 147 W-2, 652 stub). No full number in any.
- The one leak: `bank/crumpled`, row "Kind of account". The crop is taller than the others (56 px) and takes in part of the next line: "Account number: 44". Two digits, not four groups, but that line was meant to be hidden.
- 150 rows hide their crop. 43 of them are "How often you are paid": the pay period line is hidden as a private line on most stubs, so the person cannot check "Every 2 weeks" against the picture.
- The bank "Kind of account" crop shows the holder's name next to "Everyday Checking". A name is not a number, and it is the person's own paper, so I only note it.

### Requests

- While a picture is read: only GETs of `/vendor/read/` files on the page's own origin. No POST, no request body.
- The page also tries, on its own timer, `GET .../rest/v1/question_edits` to the database host, and once on "Find out" a `POST .../rest/v1/app_steps` with a session id and the step name `q:why`. Both happen with or without a picture and carry nothing from one. My harness blocks every off-machine request, so I saw them only as attempts.
- After a Yes: no request in the 6 seconds watched.

### Bad pictures, wrong card, never break

- Blurry, dark, cut off, not a paper: one reason, one tip, Retake and "Enter it by taps instead", every time. The tap fields open and a typed value saves on Done as Close.
- W-2 on the bank card: "This looks like a W-2, not a bank statement or a card statement. Nothing from it was put on this card." with "Read it as a W-2", Retake and taps. The other wrong-card pairs say the same kind of thing.
- No blank screen, no page error, no lost confirmed value in any run. One Yes, reload, reader refused, same picture again: the confirmed value is kept.

### "Read it to me"

Unchanged by design and still worth knowing: a tapped chip or a typed number goes into the plan on Next with no Yes, as Close. Typing alone saves nothing. Example at 390: typed 3080 for gross pay, plan unchanged; after Next, `a.gross: 80080`, `st.gross: "close"`, `docs.values.gross.v: 3080`.

### Look

At 390 and 1280, on the empty page, the open review, Change open, a refusal, the wrong-card message and the number pad: no sideways scroll, nothing off the right edge, nothing clipped, no red, no em dash, no verdict word, every button has a border or fill, the Change input has a 2 px border, no target under 44 px except the small term links. 1440: main path read, confirmed and shown with no sideways scroll.

## Findings now, by severity

1. **High.** A stalled first reader file leaves "Reading the picture on this device..." for good (240 seconds seen), with no message and no buttons in the review area. Other stalls give up at 61 seconds, twice the 30 claimed.
2. **Medium.** Card last 4 is read from the wrong group on 2 of 5 card pictures and one digit off on the clean one. It is always marked, but its crop is hidden, so there is nothing to check it against on screen.
3. **Medium.** "Check this one" is on 71 percent of rows and on every row of 65 percent of reviews.
4. **Low.** `bank/crumpled`: the "Kind of account" crop shows "Account number:" and two digits.
5. **Low.** Retake after "Choose the file" opens the camera.
6. **Low.** "How often you are paid" has its crop hidden on 43 stubs and is not read from the two-page stub.
7. **Low.** Change refuses `.5`; takes `99999999999`.
8. **Low.** "Read it to me": an emptied box keeps the old value; the pad takes six decimals; no Yes step (by design).
9. **Low.** Undo and Redo are not announced to a screen reader.

## QA.md, what moved since REPORT.md

Only the categories that changed: error handling and recovery is better (every refusal now has a reason, a tip and both ways out) but keeps one High for the stall. Privacy moves from a High (card number in a crop) to one Low. Forms and input moves from a High (letters saved as 0) to Low. Navigation and reachability (number pad buttons) is clear. Feedback after Undo is clear. Copy, layout at three widths, and colour hold as before.

## Not tested

A real phone camera, HEIC pictures, the live database (blocked on purpose), the light theme, a real screen reader, and a slow real network (the stall was made by holding a request open).

Scripts, the sweep data, screenshots and every crop image are in `/tmp/claude-0/s/858274643774/scratchpad/phototest/retest/`.
