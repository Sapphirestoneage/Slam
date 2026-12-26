# Bring your documents, from a picture: first-time-user test

Tested Dec 26 2026 on branch `beta`, commit `42804625`, app version `346a3fe2`.
Tester did not build this and did not read `app/js/math` or `app/js/screens`. Everything below was seen through the page.

## How it was tested

- Playwright with the installed Chromium, `deviceScaleFactor` 1, at 390 x 844 and 1280 x 900.
- The repository served by `tools/e2e/local.cjs` on its own free port. Its `launch()` was used, so calls to the live database were stopped before they left the machine (they are still counted, see task 10).
- Way in, as a new person: Start, "Find out", Menu, My money, "Bring your documents" (`#/docs`).
- Pictures given with `setInputFiles` on the hidden inputs "Picture: ..." (Pick a picture), "Photo: ..." (Take a photo) and "File for: ..." (Choose the file).
- `localStorage.slam_plan_v1` read before and after each step. The `at` time stamp is left out of the differences.
- A sweep of all 196 single pictures in `tools/photo_proof/truth.json`, each on a fresh page load at 1280, compared with the answer key.
- Scripts, raw output and 131 screenshots: `/tmp/claude-0/s/858274643774/scratchpad/phototest/` (scripts `t1.cjs` to `t14.cjs`, `sweep.cjs`; output `out_*.txt`, `sweep2.jsonl`; pictures in `shots/` and `crops/`).

Pass means it did what a first-timer would expect. Trouble means it works but something would confuse or slow a person. Fail means a rule in the task was broken.

## Task by task

### 1. A clean pay stub on the pay stub card

What I did: Pick a picture, `stubA__clean.png`, on the Pay stub card.

What happened (same at both widths): "Reading the picture on this device..." for about 3 to 4 seconds, then a box in the card: "Read from your picture: 10 to check. Nothing here is in your plan until you tap Yes on it." Ten rows, each with a label, the value, a plain reason line ("Read clearly." or "Check this one. ...") and a small crop of the line from the picture. All ten values match the answer key.

Thinking aloud: "OK, it read my stub. Ten things to check. It says nothing is saved yet. Good, I know where I stand. Two rows are orange and say Check this one. The other eight have no buttons. Oh, 'Answer the 2 above first.' Fine."

| | 390 | 1280 |
|---|---|---|
| Clear what happened | pass | pass |
| Every value is a row with label, value and crop | trouble | trouble |
| Yes or Change on each row | trouble | trouble |

- Trouble: the row "How often you are paid" has no crop. It says "This line is not shown: a private number was on it." It is also one of the two "Check this one" rows, so the row that most needs proof has none.
- Trouble: Yes and Change show only on the "Check this one" rows at first. The eight "Read clearly" rows get their buttons (and "Yes, all 8 of these are right") only after the two flagged rows are answered. That is a fair gate and the line "Answer the 2 above first." says so, but a person cannot tap Yes on each row right away.
- Pass: no sideways scroll, no clipped text, crops readable at 390 (304 px wide).

Screenshots: `shots/t1_read_1280.png`, `shots/c_t1_390_a.png`.

### 2. THE RULE: nothing from a picture is in the plan before its Yes

**Pass at both widths. Nothing was saved before a Yes, in any path tried, on any of the 196 pictures.**

Evidence, 1280 (390 was the same apart from the time stamps):

Before the picture:
```
{"v":1,"a":{},"st":{},"debts":[],"accounts":[],"sources":[],"done":{},"log":[],"started":"2026-12-26T06:42:37.101Z","at":"2026-12-26T06:42:37.101Z"}
```
Right after reading, ten rows on screen, no Yes tapped:
```
{"v":1,"a":{},"st":{},"debts":[],"accounts":[],"sources":[],"done":{},"log":[],"started":"2026-12-26T06:42:37.101Z","at":"2026-12-26T06:42:37.101Z"}
```
Byte for byte the same. Other `localStorage` keys: only `slam_steps` (a session id). `sessionStorage`, IndexedDB and caches: empty.

After Yes on "How often you are paid" only, the whole difference is:
```
a.pay_every: undefined -> "two_weeks"
st.pay_every: undefined -> "exact"
docs.values.every: undefined -> {"v":"two_weeks","from":"stub","sure":true}
docs.seen.0: undefined -> "stub"
pay.every: undefined -> "two_weeks"
pay.st.every: undefined -> "exact"
when.pay_every: undefined -> "2026-12-26"
```
Only that one value went in. The other nine rows stayed on screen ("9 to check") and out of the plan.

Trying to get something saved without a Yes:

| What I tried | Difference in the plan | 390 | 1280 |
|---|---|---|---|
| Read, then go to `#/plan` | none | pass | pass |
| Come back to `#/docs` | none. The review is still there to finish | pass | pass |
| Read, then reload the page | none. The review is gone, the picture has to be given again | pass | pass |
| Read the stub, then read a W-2 on the W-2 card without answering | none. Two reviews open side by side | pass | pass |
| Read, then "Enter it by taps instead" | none | pass | pass |
| Read, then Retake | none | pass | pass |
| Read, then a second picture on the same card | none | pass | pass |
| Type a new number in Change but do not press Save | none | pass | pass |
| All 196 answer-key pictures, read and left alone | none, 196 of 196 | n/a | pass |

One thing to know: after a reload the unconfirmed review is lost with no word about it. That is the safe side of the rule, but a person who reloads by accident starts over.

### 3. Rows marked "Check this one"

| | 390 | 1280 |
|---|---|---|
| At the top | pass | pass |
| Cannot be skipped | pass | pass |
| Reason in plain words | trouble | trouble |

- At the top: yes, in every one of the 159 reviews in the sweep. No flagged row ever sat below a clear row.
- Skipping: no way found. "Yes, all N of these are right" does not exist until every flagged row has its own Yes or Change, and it then covers only the "Read clearly" rows. Leaving, reloading, Retake and "Enter it by taps instead" save nothing.
- The sweep: 1,123 rows read. 1,040 right. 79 wrong, and every one of the 79 was marked "Check this one". **No wrong value was shown as "Read clearly".**
- Reasons seen, most common first: "Nothing else on the picture confirms this number." (342 rows), "This one was hard to read on the picture.", "The picture is dark or soft here.", "These add up to within a few cents, not exactly.", "Pen marks are on this line of the picture.", "Gross pay minus what comes out is $2,150.00, and the take-home pay here is $47,300.00.", "We are not sure what kind of paper this is."
- Trouble: "Nothing else on the picture confirms this number." is the reason on 2 rows of a perfect stub and 5 of 5 rows of a perfect card statement. A first-timer reads it as "something is off with my paper". It does not say what to do (look at the paper and compare).
- Trouble: a clean, sharp W-2 gets 7 of 11 rows flagged, three of them "This one was hard to read on the picture" with the crop hidden. Across the sweep 152 of 159 reviews had a flagged row and 106 had every row flagged, about 5 flagged rows per paper. When nearly everything says "Check this one", the mark stops meaning much.
- Trouble: when the sum is off, the same sentence is put on every row of the sum (8 rows on a stub), not on the one or two rows that are likely the cause.
- Trouble: 133 of the 804 flagged rows had no crop ("This line is not shown: a private number was on it.").

### 4. Change

What I did: Change on "Federal income tax", typed a number, Save. Also on a flagged row, and with odd input.

What happened: a box opens under the row with the read value in it, a Save button and "It says $335.00 now." Typing alone saves nothing. Save puts the number in the plan, the row leaves the list, and an Undo bar says "Undo: Confirmed: Federal income tax".

Saved for "Gross pay so far this year" changed to 70000:
```
docs.values.ytd_gross: {"v":70000,"from":"you","sure":true}
```
Saved for federal tax: `pay.stub.federal` with `pay.st.stub.federal: "exact"`.

Sureness: a changed number is saved as **Exact**, with no Guess / Close / Exact choice. (For comparison: Yes on a picture row saves Exact; the same field typed through "Enter it by taps" saves Close and offers the three choices; "Read it to me" saves Close.)

| | 390 | 1280 |
|---|---|---|
| Change opens, Save works, right place in the plan | pass | pass |
| What is typed is what is saved | **fail** | **fail** |
| Sureness shown or chosen | trouble | trouble |

What the box does with odd input (1280, `t4b.cjs`):

| Typed | Saved |
|---|---|
| `abc` | **0**, Exact, row gone, no message |
| Arabic digits `١٢٣` | **0**, Exact, row gone, no message |
| `-50` | **50** (the minus is dropped) |
| blank | nothing, the box stays open, no message |
| `1,234.56` | 1234.56 |
| `$350` | 350 |
| `3 5 0` | 350 |
| `350.999` | 350.999 (three decimals kept) |
| `99999999999` | 99999999999 |
| `0` | 0 |

A slip of the finger that leaves letters in the box puts $0 of federal tax in the plan as Exact, and the row disappears. Undo is there, but nothing tells the person a zero went in.

Screenshots: `shots/t3_change_open_1280.png`, `shots/c_t3_390_a.png`, `shots/t4_changed_1280.png`.

### 5. A bad picture

What I did: gave blurry harsh, dark harsh, cut off, the scene, the page of prose and far harsh pictures, each on a fresh page.

| Picture | What the card said |
|---|---|
| `stubA__blurry_harsh` | "This picture is too blurry to read. Hold still, and tap the paper on the screen first." Retake, Enter it by taps instead |
| `stubA__dark_harsh` | "This picture is too dark to read. Try near a window, or turn on a light." both buttons |
| `stubA__cut_off` | "Part of the paper is cut off at the edge. Move back until all four corners show." both buttons |
| `scene__photo`, `prose__clean`, `prose__photo` | "We do not see a paper with numbers here. Lay the paper flat and fill the screen with it." both buttons |
| `scene__clean` (a drawing of a house) | "Light washes out part of this picture. Tilt the paper a little, or turn off the flash." both buttons |
| `stubA__far_harsh` | read anyway: 3 rows, all "Check this one". Federal tax read as $186.00 (the paper says 335.00), flagged |
| `stubD__blurry_harsh`, `stubC__blurry_light`, `w2__far_harsh` | "We could not find the numbers on this picture. Here are the same things as taps." then the tap fields. **No tip. No Retake.** |

| | 390 | 1280 |
|---|---|---|
| One plain reason, one tip | pass, with one wrong reason | pass, with one wrong reason |
| Retake and "Enter it by taps instead" every time | **fail** | **fail** |
| "Enter it by taps instead" works | pass | pass |
| Nothing saved | pass | pass |

- In the sweep, 37 pictures were not read. 34 gave one reason, one tip and both buttons (27 bad pictures, 7 wrong-card). **3 gave the third message above, with no tip and no Retake button.** The person can still tap Take a photo at the top of the card, but the promise "both, every time" is not kept.
- Trouble: the house drawing is told its light is washed out. A person would tilt the picture and try again for nothing.
- "Enter it by taps instead" opens six tap fields and "More, if your paper shows it (10)". Take-home pay typed as 2150 and Done saved `a.pay_amt: 2150`, `st.pay_amt: "close"`, with Guess / Close / Exact shown. Inputs have a 2 px border.
- Retake opens the camera input ("Photo: ...") even when the picture came from "Pick a picture". On a phone that means the camera opens for someone who was choosing from the gallery.
- Trouble: a refused picture leaves the last picture's review on screen under the new message (see finding 9).

Screenshots: `shots/t5_*_390.png`, `shots/t5_*_1280.png`, `shots/t14_*.png`.

### 6. A W-2 picture on the bank statement card

"This looks like a W-2, not a bank statement or a card statement. Nothing from it was put on this card." Buttons: **Read it as a W-2** (primary), Retake, Enter it by taps instead. Plan unchanged. Tapping "Read it as a W-2" opens the 11-row review on the W-2 card and clears the bank card, still with nothing saved.

The other ways round do the same (stub on the W-2 card, bank or card statement on the stub card), each naming both papers and offering "Read it as a ...".

| | 390 | 1280 |
|---|---|---|
| Says what it is, saves nothing, offers the right card | pass | pass |

The clearest moment in the whole flow. Screenshots: `shots/t11_wrongcard_390.png`, `shots/t6_after_move_1280.png`.

### 7. Two pages of one stub at once

What I did: picked `stubB_page1__clean.png` and `stubB_page2__clean.png` together.

What happened: one review, "10 to check", all ten values right against the answer key. Plan unchanged.

| | 390 | 1280 |
|---|---|---|
| Both pages become one paper, values right, nothing saved | pass | pass |
| Says what it did with two pictures | trouble | trouble |
| Same pictures give the same result | trouble | trouble |

- Trouble: every one of the ten rows says "Check this one. We are not sure what kind of paper this is." I picked the Pay stub card. That reason reads oddly, and it means ten single taps with no "Yes, all".
- Trouble: the same two pictures picked in the other order (page 2 first) give 1 flagged row and 9 "Read clearly". Order should not change how sure it is.
- Trouble: "How often you are paid" is missing from both. The answer key has it (every two weeks).
- Trouble: nothing says "2 pages read". A person cannot tell both were used.
- Page 1 alone, then "Add another page" with page 2: works, same ten rows.
- Trouble: two different people's stubs picked together (`stubA` and `stubB`) are quietly merged into one paper: all of A's numbers plus B's dental line. It is flagged only because the sum is off by $20. Nothing says "these look like two different papers".
- Trouble: a 0-byte file picked together with a good page drops both: "We could not read this picture." The good page is not read.

### 8. "Read it to me"

What I did: "Read it to me" on the Pay stub card, answered each field with the pad, with a take-home pay that does not add up (2510, the stub says 2150).

What happened:

- Order: How often you are paid, Gross pay, Gross pay so far this year, Federal income tax, Social Security, Medicare, State income tax, City or local income tax, 401(k), Roth 401(k), Health, Dental, Vision, HSA, FSA, Take-home pay. That is stub order, top to bottom, 16 steps with a "2 of 16" counter.
- Pad: 12 keys, each 108 x 56 px at 1280 and 96 x 56 px at 390, a large "$" line that shows what was typed. The keyboard works too (digits, Enter for Next).
- Next moves to the next field. A blank Next skips the field and saves nothing.

**Does a typed value go into the plan on Next without a Yes? Yes.** Exactly:

- Step 1 is four taps (Every week, Every 2 weeks, ...). Tapping "Every 2 weeks" saved at once, before any Next, and moved on by itself:
```
a.pay_every: undefined -> "two_weeks"
st.pay_every: undefined -> "close"
docs.values.every: {"v":"two_weeks","from":"stub","sure":false}
pay.every: "two_weeks", pay.st.every: "close", when.pay_every: "2026-12-26"
```
- Step 2, keys 3 0 8 0: nothing saved while typing. On Next:
```
a.gross: undefined -> 80080
st.gross: undefined -> "close"
docs.values.gross: {"v":3080,"from":"stub","sure":false}
pay.gross: 3080, pay.st.gross: "close", when.gross: "2026-12-26"
```
- The same for every field: saved on Next, as **Close**, `sure:false`. There is no Yes anywhere in this mode.

Plan before: `{"v":1,"a":{},"st":{},"debts":[],"accounts":[],"sources":[],"done":{},"log":[],...}`

Plan after the 16 steps:
```
{"v":1,"a":{"pay_every":"two_weeks","gross":80080,"retire_monthly":334,"roth_split":"pretax","pay_amt":2510},"st":{"pay_every":"close","gross":"close","retire_monthly":"close","roth_split":"close","pay_amt":"close"},"debts":[],"accounts":[],"sources":[],"done":{},"log":[],"docs":{"values":{"every":{"v":"two_weeks","from":"stub","sure":false},"gross":{"v":3080,"from":"stub","sure":false},"ytd_gross":{"v":67760,"from":"stub","sure":false},"federal":{"v":335,"from":"stub","sure":false},"ss":{"v":186,"from":"stub","sure":false},"medicare":{"v":43.5,"from":"stub","sure":false},"state":{"v":131.5,"from":"stub","sure":false},"k401":{"v":154,"from":"stub","sure":false},"health":{"v":80,"from":"stub","sure":false},"net":{"v":2510,"from":"stub","sure":false}},"seen":["stub"]},"pay":{"every":"two_weeks","st":{"every":"close","gross":"close","stub.federal":"close","stub.ss":"close","stub.medicare":"close","stub.state":"close","pretax.k401":"close","pretax.health":"close","stub.net":"close"},"gross":3080,"stub":{"federal":335,"ss":186,"medicare":43.5,"state":131.5,"net":2510},"pretax":{"k401":154,"health":80}},"when":{...}}
```
The take-home pay that does not add up (2510) is in the plan as `a.pay_amt`.

The wrong sum is marked. After the last step: "Read it to me: that was the last one." and eight lines, one for each field in the sum, all with the same sentence: "Check this one. Gross pay of one paycheck. Gross pay minus what comes out is $2,150.00, and the take-home pay here is $2,510.00." The card foot says "10 things read here, 10 to check".

| | 390 | 1280 |
|---|---|---|
| Fields in stub order | pass | pass |
| Large number pad | pass | pass |
| Next moves down | pass, but see below | pass, but see below |
| A wrong sum gets marked | trouble | trouble |
| Typed value waits for a Yes | no, by design it seems. Saved on Next as Close | same |

- **Trouble, close to a fail on the phone: Next and Back are hidden.** After the first tap the page scrolls so the pad's Next button sits at 755 to 799 px down. The Undo bar covers 739 to 788 and the bottom menu covers 787 to 844. On a 390 x 844 phone the person sees the pad and no Next. At 1280 x 900 Next sits at 880 to 924, under the Undo bar and partly off the screen. Scrolling finds it. `shots/t8b_after_chip_390.png`.
- Trouble: the end screen has only a Back button. The eight "Check this one" lines cannot be tapped. To fix the take-home pay the person has to press Back to it or know to open the list at the foot of the card.
- Trouble: Back shows an empty "$" for a field that was already saved (3080 was in the plan, the pad showed nothing). Pressing Next on that empty box leaves the old 3080 in the plan. So Back can neither show what was said nor take it out.
- Trouble: hiding and reopening starts at 1 of 16 again with nothing shown as already answered.
- Trouble: the same sentence eight times. One line naming the two numbers that disagree would do.
- Minor: the pad takes `1.2.3.4567` as $1.234567 (six decimals).
- Minor: the foot says "things read here" for numbers the person typed.

Screenshots: `shots/t8_pad_1280.png`, `shots/t8_end_1280_crop.png`, `shots/t11_pad_390.png`.

### 9. Never break

| What I gave | What happened | 390 | 1280 |
|---|---|---|---|
| A text file renamed `.jpg` | "We could not read this picture. Here are the same things as taps. What was read so far is kept." then the tap fields. One console warning | pass | pass |
| A 0-byte `.jpg` (Pick a picture and Take a photo) | the same | pass | pass |
| 5,000 random bytes named `.png`, a PNG cut off after 3,000 bytes | the same | pass | pass |
| A 60 px wide picture | "This picture is too small to read. Move closer, so the paper fills the screen." Retake, taps | pass | pass |
| 9000 x 11647 px (2.8 MB) and 16000 x 20705 px (331 megapixels, 6.6 MB) | read in 4 to 5 seconds, all ten rows right | pass | pass |
| A picture through "Choose the file" | read as a picture, same review | pass | pass |
| Page 1 read, then "Add another page" with a 0-byte file | the message above, and the two rows already read stayed on screen with their Yes buttons | pass | pass |
| A second picture 0.3 s after a first one | the second one wins, one review, no mix | pass | pass |
| All of `vendor/read/` blocked | "We could not read this picture ..." and the tap fields, in 2 seconds | pass | pass |
| Only the reader's worker file blocked | the same | pass | pass |
| Only the `.wasm.js` files blocked | the same on screen. Two uncaught page errors (`NetworkError: Failed to execute 'importScripts' ...`) | trouble | trouble |
| **Only `eng.traineddata.gz` blocked** | **"Reading the picture on this device..." for ever** (watched for 100 seconds). One uncaught page error, `TypeError: Failed to fetch`. No message, no drop to taps | **fail** | **fail** |
| One Yes, reload, reader blocked, same picture | taps shown, the confirmed value still in the plan and listed ("1 thing read here, all checked") | pass | pass |

- No blank screen in any case. The seven cards were always there. No plan change in any failure case.
- In the stuck case the rest of the page still works: "Enter it by taps" opens under the stuck line, and giving the picture again once the file can load reads it. But the person is told nothing and the line never goes away until then.
- The "could not read" message has no Retake button and no tip (the buttons at the top of the card are still there).
- Console: the reader prints "Image too small to scale!! (1x36 vs min width of 3)" and "Line cannot be recognized!!" as errors on some good reads (seen in the run that read `w2__blurry_harsh.jpg` and then `w2__clean.png`; I did not pin down which of the two). Failures print a warning such as "docs-photo.js: addPictures InvalidStateError: The source image could not be decoded." No other console errors.

### 10. Privacy

| | 390 | 1280 |
|---|---|---|
| Nothing about a picture leaves the page | pass | pass |
| Nothing POSTed while a picture is read | pass | pass |
| No request at all leaves the page's own origin | not true of the app as a whole, see below | same |
| No full Social Security number in the DOM or storage | pass | pass |
| No full account number in the DOM | **fail** (card statements) | **fail** |
| No full account number in storage | pass | pass |

Requests while a picture is read: only `GET` to the page's own origin, the reader's own files: `/vendor/read/tesseract.esm.min.js`, `worker.min.js`, `tesseract-core-simd-lstm.wasm.js`, `eng.traineddata.gz`. No POST, no upload, no service worker.

Requests that do leave the origin, none of them caused by a picture (`t10b.cjs`, timed):
- `GET https://twuxggigsfsdczsyvupk.supabase.co/rest/v1/question_edits?...` when the app opens. With the database blocked in my runs it retried with a back-off (header `x-retry-count`), so some retries fell inside the seconds a picture was being read. No body, nothing from the picture.
- `POST .../rest/v1/app_steps` when "Find out" is tapped, body `[{"session":"7496108a-8310-4a74","step":"q:why"}]`. Not sent on `#/docs`, not on reading, not on Yes.

So "the picture is read on this device, never uploaded" held. "No request leaves the origin" is not literally true of the app.

Text and storage, after reading and again after Yes on everything, for stubs A, B, C, the W-2, the bank statement and the card statement: the made-up SSN `XXX-XX-6789`, the EIN, the state ID and both full account numbers (with and without spaces) were searched for in the DOM text, the visible text, `localStorage` and `sessionStorage`. Not found. No run of 8 or more digits in the visible text. Storage keeps "Checking ending 7731".

**The fail: the crop.** On the card statement, the row "Last 4 digits of the card" shows a crop of the top of the statement, and the crop is the line "Account number: XXXX XXXX XXXX 0468" in full, with the name above it. It is a picture in the page (a `data:` image), not text, and it is not saved or sent. But the app's own rule, used on the bank statement and the stubs ("This line is not shown: a private number was on it."), is not applied here. Seen on `card__clean`, `card__screenshot` and `card__far`. Files: `crops/sheet_card.png`, `crops/sheet_last4.png`, `shots/c_t10_card.png`.

The same row also reads the wrong digits: 7634, 7504 or 7554, which are tries at the middle group "7534". The answer key says 0468. It is flagged "Check this one", and a Yes saves the debt as "Credit card ending 7634". Only `card__tilted` got 0468.

Smaller: the bank statement's "Kind of account" crop shows the name line and a sliver of the top of the account number line below it. Not readable in my copy (`crops/sheet_bank.png`).

### 11. Look

Measured on the page in six states (empty, review, Change open, bad picture, wrong card, pad) at both widths (`t11.cjs`):

| | 390 | 1280 |
|---|---|---|
| No sideways scroll | pass | pass |
| Nothing off the right edge, no clipped text | pass | pass |
| Buttons look like buttons (border or fill on every one) | pass | pass |
| Inputs have visible borders (2 px solid, 44 px tall) | pass | pass |
| No red (flag colour is amber, `rgb(255,182,72)`) | pass | pass |
| No verdict words (good, bad, fail, wrong, error, invalid, sorry ...) | pass | pass |
| No em dashes in the copy | pass | pass |
| Tap targets 32 px or more | trouble | trouble |
| One primary button per area | trouble | trouble |
| Fixed bars do not cover controls | **trouble** | trouble |

- Trouble: the Undo bar plus the bottom menu cover the pad's Next and Back at 390 (task 8).
- Trouble: every row has a bright blue Yes, and every card has a bright blue "Choose the file", so a review of ten rows shows eleven or more primary buttons.
- Minor: the dotted-underline word buttons (Pay stub, Gross pay, 401(k)) are 23 to 24 px tall.
- Minor: nothing on the page is a live region, so a screen reader does not hear "Reading the picture..." or the result.
- Keyboard: Tab goes Save, Yes, Change, Yes, Change down the list, each with a 3 px focus ring. Pass.
- Light theme: not tested, the page showed dark only in my browser.

Screenshots looked at: `shots/t1_read_1280.png`, `shots/c_t1_390_a.png`, `shots/c_t3_390_a.png`, `shots/c_t11_390_trio.png`, `shots/t5_stubA__blurry_harsh_1280.png`, `shots/t8_pad_1280.png`, `shots/t8b_after_chip_390.png`.

## Findings, most serious first

Severity as in QA.md (Blocker: a wrong number, lost data, or the task cannot be finished. Major: works but confuses or slows. Minor: reads or looks odd).

1. **Major, and a fail against the privacy rule. The full card number shows in the page.** Card statement, row "Last 4 digits of the card": the crop is the whole "Account number: XXXX XXXX XXXX 0468" line. 3 of the 4 card pictures that produced the row. The bank statement and stubs hide this line, the card statement does not.
2. **Major (a wrong number can be saved). The Change box saves letters as $0, Exact, with no word.** `abc` and non-Latin digits become 0, a minus sign is dropped, three decimals are kept. The row then leaves the list.
3. **Major. The last 4 digits of a card are read wrong on 3 of 4 card pictures** (7634 / 7504 / 7554 for 0468): digits from the middle of the number. Flagged, but a Yes names the debt "Credit card ending 7634".
4. **Major. On a card statement the crop shows a line that is not on the paper.** "Credit card: new balance" shows a crop reading "Previous balance 7,400.00" (the paper says Previous balance 7,512.18; 7,400.00 is New balance in the other column). "Minimum payment" shows "Payments and credits 222.00" (the paper says -400.00). The value is right, the proof is a label from one column glued to a number from another. A person comparing crop to paper will not find that line. `crops/sheet_card.png` next to `card__clean.png`.
5. **Major. The reader can hang for ever.** If `eng.traineddata.gz` does not load, the card says "Reading the picture on this device..." with no end, no message and no drop to taps. One uncaught page error. Every other blocked file drops to taps as it should.
6. **Major. Three bad pictures get no tip and no Retake.** "We could not find the numbers on this picture. Here are the same things as taps." (`stubD__blurry_harsh`, `stubC__blurry_light`, `w2__far_harsh`). 34 of 37 refusals are right, 3 are not.
7. **Major. After Undo the card says something untrue.** Confirm everything, press "Undo: Confirmed: 8 things": the eight values leave the plan, and the card still reads "Everything from your picture is in your plan." with "2 things read here, all checked". The rows do not come back (Redo does bring the values back). Undo after a single Yes is the same: the value leaves the plan and its row does not return.
8. **Major on a phone. "Read it to me": Next and Back sit under the Undo bar and the bottom menu** at 390 x 844, and partly off screen at 1280 x 900.
9. **Major. "Read it to me" Back shows an empty box for a saved number, and an empty Next does not clear it.** The end screen offers only Back, and the wrong-sum line is repeated eight times with nothing to tap.
10. **Major. A refused picture leaves the last picture's review open under the new message.** Read stub A, then give a blurry picture: "This picture is too blurry to read." sits above A's ten rows with their Yes buttons. If the second picture was a different paper, the rows on screen are the old paper's.
11. **Major. Two pages: the order decides how sure it is.** Page 1 first: ten of ten "Check this one. We are not sure what kind of paper this is." Page 2 first: one flagged, nine clear. Same pictures.
12. **Major. Two different stubs picked together are merged without a word** (A's numbers plus B's dental line).
13. **Major. Too many "Check this one".** 152 of 159 readable pictures have one, 106 have every row flagged, a perfect W-2 has 7 of 11. "Nothing else on the picture confirms this number." is on 342 rows and does not tell the person what to do.
14. **Major. 133 flagged rows have no crop** (hidden for a private number), among them "How often you are paid" on a clean stub and Box 16, Box 17 and the state on a clean W-2.
15. **Major. Sureness is not one rule.** Yes on a picture row: Exact. Change: Exact, no choice. The same field by taps: Close, with a choice. Read it to me: Close.
16. Minor. Crops on a W-2 and on the wide stub (stub C) show numbers with no label ("97,600.00   14,208.40", "CURRENT 3,850.00 170.00"), so the crop does not say which number is which.
17. Minor. A 0-byte file picked with a good page drops the good page too.
18. Minor. The house drawing gets "Light washes out part of this picture."
19. Minor. "How often you are paid" and "Gross pay so far this year" are missing from stub B read alone, and "How often" from the two-page read. Across the sweep 272 answer-key fields were simply not offered (most often how often, year to date, take-home). Nothing says a line could not be found.
20. Minor. Retake opens the camera even after "Pick a picture".
21. Minor. After a reload an unfinished review is gone with no word.
22. Minor. The reader prints console errors on good reads ("Image too small to scale!!", "Line cannot be recognized!!").
23. Minor. Eleven or more primary buttons on screen in a review. Word buttons 23 px tall. No live region for the reading status.
24. Minor. "N things read here" for numbers the person typed. The pad keeps six decimals.
25. Note. The app as a whole does call its database (a GET at start, a step counter POST on question screens). Nothing from a picture is in those calls.

What held up well: the main rule (task 2) in every path, wrong-card handling (task 6), flagged rows always first, no wrong value ever shown as "Read clearly" in 1,123 rows, huge and broken files, and the look at 390.

## QA.md scores for the Documents picture flow

Scope: the picture path of "Bring your documents" (Take a photo, Pick a picture, the review, Change, the refusals, wrong card, pages) and "Read it to me". Both widths unless said.

| # | Category | Result | Why (finding, severity) |
|---|---|---|---|
| 1 | Works | does not pass | Reader hangs when its language file fails (5, Major). Three refusals without Retake (6, Major). Undo leaves the card saying everything is in the plan and the rows do not return (7, Major). Read it to me Back cannot show or clear a value (9, Major). |
| 2 | Right | does not pass | Change saves letters as 0 and drops a minus (2, Major, a wrong number in the plan). Card last 4 read wrong (3, Major, flagged). No wrong value shown as "Read clearly" in 1,123 rows: that part passes. Nothing counts before a Yes: passes. |
| 3 | One answer | does not pass | Sureness differs by path for the same field (15, Major). Page order changes the result (11, Major). The card says "Everything ... is in your plan" when it is not (7). |
| 4 | Looks right | passes with minors | No red, nothing clipped or off the edge, rows level at both widths. Many primary buttons (23, Minor). |
| 5 | Obvious | does not pass | The first screen after a read is clear in 5 seconds. But the crop is the proof and it is wrong or missing where it matters (4 and 14, Major; 16, Minor), and "Check this one" is on nearly everything (13, Major). Needs Eli's eye. |
| 6 | Findable | passes | Menu, My money, "Bring your documents". Coming back from another page returns to the open review. Not checked: Find. |
| 7 | Easy | does not pass | Two pages or a perfect card statement mean up to ten single Yes taps because "Yes, all" is held back (11, 13, Major). A clean stub is 2 taps plus "Yes, all 8": fine. |
| 8 | Plain words | passes with minors | No em dashes, no verdict words, refusals are one reason and one tip. "Nothing else on the picture confirms this number", "We are not sure what kind of paper this is" and "things read here" for typed numbers read oddly (13, 24, Minor). Wrong tip on the house drawing (18, Minor). |
| 9 | Tells you | does not pass | Stuck "Reading..." with no end (5, Major). Change to 0 with no word (2, Major). Stale review under a new refusal (10, Major). Nothing says how many pages were read or which lines were not found (19, Minor). Undo bar and "N to check" counts are right and helpful otherwise. |
| 10 | Fits everywhere | does not pass at 390 | Next and Back under the fixed bars in Read it to me (8, Major). No sideways scroll, keyboard order and focus ring fine. Word buttons under 32 px, no live region (23, Minor). 1440 and light theme not tested. |
| 11 | Fast | passes | 3 to 5 seconds a picture on this machine, 7 at worst, a 331 megapixel picture in 5. No lag typing, no page jump. A real phone was not timed. |
| 12 | Coachable | does not pass yet | The rule line and the wrong-card message would be believed by a client. A client who looks at the card statement crops would not believe them (1, 4, Major). Read it to me on a phone hides its Next (8, Major). Needs Eli's sign-off. |

Privacy (not a QA.md category): fails on finding 1 only.

## What could not be tested

- A real phone camera, real photos of real paper, HEIC pictures, and the speed of the reader on a phone.
- The live database: every call to it was stopped at the browser, so the retry behaviour seen in task 10 is from that.
- Light theme and 1440 wide.
- A screen reader.
- Whether another process was using a headless browser at about 07:13 UTC: I ran one broad stop of headless browser processes to clear a stuck sweep of my own. The only ones I saw afterwards were mine. If another run lost its browser at that minute, that was this.
