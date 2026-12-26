# Bring your documents (`#/docs`): re-test

Same households (`cards`, `couple-kids`, `head-hsa`), same 18 files, 390 and 1280. Own server on a free port, serving
/home/user/Slam (branch beta, HEAD f6cc7896). No repository file changed. Old screenshots are in `shots/`, the new
ones in `shots2/`. Scripts: `batch2.cjs` (all files, answers "Which card / loan / account is this?", privacy check
after each), `r1.cjs` to `r5.cjs`, `h1.cjs`, `h2.cjs`, `q1.cjs`.

Counts: 16 VERIFIED, 4 PARTLY, 3 STILL THERE (all three were marked LEFT). No item was marked NOT A BUG.
No console error, no page error, no sideways scroll in any run.

## 1. Findings

| # | Severity | FIXES.md said | I saw |
|---|---|---|---|
| 1 | Blocks | FIXED | VERIFIED. "Which card is this?" with both cards and "A new card"; nothing written before the tap (3 debts, no `docs`). After the tap and "Yes, all 4": still 3 debts, What you owe unchanged, the card reads "Credit card ending 4407 · 26.2%". "A new card" makes the fourth on purpose. `shots2/cards-1280-01-which-card.png`, `shots2/cards-1280-03-owe.png` |
| 2 | Blocks | FIXED | VERIFIED. Layout C is read as a pay stub, 10 of 10. The wrong-kind message now has "It is something else" with every kind as a tap. `shots2/couple-kids-390-01-couple-paystub-C.png`, `shots2/head-hsa-390-09-something-else.png` |
| 3 | Blocks | FIXED | VERIFIED. Box-layout card statement: balance $1,900, minimum $57, purchase APR 23.99% (not the 29.99% cash rate), limit $4,000. On the W-2 card, "Use it as a card statement" now leads to "Which card is this?" and the four values. `shots2/head-hsa-390-10-use-as-card.png` |
| 4 | Slows | FIXED | VERIFIED. "Not found on this paper: Line 25d: federal income tax withheld." with an Enter it row. `shots2/head-hsa-xxx-xx-1040-notfound.png` |
| 5 | Slows | FIXED | VERIFIED. The raise stub alone gives 9 things, no year-to-date line; "Bi-Weekly" is read. `shots2/cards-390-01-stubB-alone.png` |
| 6 | Slows | FIXED | VERIFIED. One question, each line "Before / This file", "Yes, use this file for all 5", "No, keep the one from before", "Pick one by one". `shots2/cards-390-04-disagree-view.png` |
| 7 | Slows | FIXED | VERIFIED. No "Close" pill on an unconfirmed row; "Exact" after Yes; "Hide the taps". |
| 8 | Slows | FIXED | PARTLY. Taps open as slim "Enter it" rows, 0 typing boxes until one is opened, gross pay opens with amounts to tap. Take-home pay, the first row and the one most people have, still opens as a typing box with no amounts. `shots2/head-hsa-390-02-taps-field-open.png`, `shots2/head-hsa-390-04-taps-typed.png` |
| 9 | Slows | LEFT (other fixer) | VERIFIED. The note is gone; Undo sits in its own bar above the places, full label, covers nothing. `shots2/cards-390-01-stub-just-after.png` |
| 10 | Slows | FIXED | VERIFIED. "Yes, all N of these are right" under the list; the list folds to "4 things read here, all checked". With the list folded by hand the button is hidden, so it cannot be tapped without the values on screen. head-hsa page after the same documents: 3,612 px (was 5,289). `shots2/cards-1280-02-card-all-yes.png`, `shots2/couple-kids-1280-03-folded.png` |
| 11 | Slows | FIXED | VERIFIED. xxxxxx-xxx-0931 gives 0931; the account is named "401(k) or 403(b) ending 0931". |
| 12 | Slows | PARTLY FIXED | PARTLY, as said. The CSV asks "Which account is this?", shows the ending balance $2,000.00 with Yes / Change, and names the months. Left: the loan payment, transit pass, mortgage and tuition rows are still filed under fun. They do not move a plan number until the person taps "Use $..." on Bank and card files, where the totals are shown. |
| 13 | Slows | FIXED | VERIFIED. The page says what works; a JPG can be picked and gets "We can't read a photo yet. A PDF with text in it or a CSV works." `shots2/head-hsa-390-07-photo.png` |
| 14 | Polish | FIXED | VERIFIED. `shots2/head-hsa-390-06-good-after-scan.png` |
| 15 | Polish | FIXED | VERIFIED ("TAKE-HOME PAY OF ONE PAYCHECK"). |
| 16 | Polish | LEFT | STILL THERE ("Another state" for OH and AZ). |
| 17 | Polish | Fixed by another fixer | VERIFIED. Escape and a tap outside both close the sheet. |
| 18 | Polish | FIXED in part | PARTLY, as said. "Your own number." and "$2,900.00 from your own number". Left: a typed correction goes straight to Exact. |
| 19 | Polish | LEFT, partly covered | PARTLY. "Checking $8,000.00 in your plan now" is shown before the tap, so I see what is about to be replaced. Nothing after the fact. |
| 20 | Polish | FIXED | VERIFIED. |
| 21 | Polish | LEFT | STILL THERE. |
| 22 | Polish | FIXED | VERIFIED. Alone, the benefits summary gives 4 things, with "Health insurance, each paycheck $112.00"; after a pay stub the same value is already on the stub's list. `shots2/head-hsa-390-01-benefits-alone.png` |
| 23 | Polish | LEFT | STILL THERE (now also "Kept for the tax view" on a bank account's beginning balance). |

## 2. Promises, checked again

| Promise | Result |
|---|---|
| Never uploaded | PASS. 19 uploads x 2 widths plus the single runs: no POST or PUT. The one outside request is still the GET to supabase `question_edits` at app load, with nothing from a file. |
| No full SSN or account number | PASS. After every document: `localStorage`, `sessionStorage`, page text, HTML and every request searched for the 7 SSNs and every full account, card and loan number, with and without dashes or spaces. None. No digit run of 8 or more in storage. IndexedDB and caches empty. The CSV with numbers inside description text: none. |
| Last 4 right for every account | PASS. 4407 (card), 6530 (student loan), 4455 (checking), 0931 (401k), 7315 (mortgage), 8890 (card), 4478 (401k). The CSV keeps no last 4. |
| Close until confirmed | PASS. |
| A document replaces a guess; the questions skip what was filled | PASS (5 open, 2 after the stub, 1 after the benefits summary). |
| Two documents that disagree ask | PASS, one question now. |
| A wrong value reaching the plan unseen | None found. Every value the 18 files put in the plan was right and was on screen with Yes / Change. A statement writes nothing until "Which ... is this?" is answered. |

### Read rate, second run

| Kind | Files | Right | Wrong | Missed | First run (right / wrong / missed) |
|---|---|---|---|---|---|
| Pay stub | 4 | 40 | 0 | 0 | 29 / 1 / 10 |
| W-2 | 2 | 21 | 0 | 0 | 19 / 0 / 2 |
| Form 1040 | 2 | 15 | 0 | 0 | 9 / 0 / 6 |
| Bank statement PDF | 1 | 4 + 9 rows | 0 | 0 | 4 / 0 / 0 |
| Bank CSV | 1 | 25 rows + ending balance | 0 | 0 | rows / 0 / 1 |
| Card statement | 2 | 8 | 0 | 0 | 3 / 0 / 5 |
| 401(k) statement | 2 | 8 (6 amounts, both last 4) | 0 | 0 | 5 / 1 / 2 |
| Loan statement | 2 | 7 | 0 | 0 | 7 / 0 / 0 |
| Benefits summary | 1 | 4 | 0 | 0 (deductible and out-of-pocket maximum have no field, and the card no longer promises them) | 3 / 0 / 3 |
| Scan, and now a photo | 2 | refused with the right message | | | |
| Total | 18 | 108 + rows | 0 | 0 | 79 / 2 / 29 |

Layout C's year-to-date gross is counted this time (10 values, not 9), which is why right plus missed is one higher than before.

## 3. Tasks, before and after

Before: 7 done, 5 with trouble, 3 failed. After: 15 done.

| Task | Before | After | Think-aloud |
|---|---|---|---|
| cards 2: card statement | failed | done | "Which card is this?" I know: the $7,400 one. Four values, one Yes. Owe is the same, rate is mine. |
| cards 4: bank CSV | with trouble | done | It asks which account, shows $2,000.00 to confirm, says "Oct 2026 to Dec 2026". I still have to go to Bank and card files to see what the months said. |
| cards 5: newer stub | with trouble | done | One question. "Is this file the newer pay stub?" Yes. Done in one tap. |
| couple 1: pay stub | failed | done | Read as a pay stub, 10 of 10. |
| couple 5: 401(k) | with trouble | done | "ending 0931": that is my account. |
| head 3: W-2 and return | with trouble | done | Box 12 D and W are there; the return gives 7 and tells me the one line it did not find. |
| head 4: card statement | failed | done | Read on its own card, and from the W-2 card by "Use it as a card statement". |
| head 5: benefits and 401(k) | with trouble | done | Balance $9,000 and my $540 are read. |

## 4. New findings

- N1. Slows. cards, 1280 and 390. While "Which card is this?" waits, choosing a second file on the same card (the bank CSV) replaces the question with "Which account is this?". The card statement is dropped without a word and nothing of it is in the plan. Expected: both questions, or "answer this one first". `shots2/cards-1280-02-second-file-while-waiting.png`
- N2. Polish. cards, both widths. A card statement and a bank file on the same card share one list: "Last 4 digits of the card: 4407 · Kind of account: Checking" over four card rows and one bank row. `shots2/cards-390-07-cards-bank-csv.png`
- N3. Polish. head-hsa, 390. A number I typed in the taps is counted as "1 thing read here, 1 to check". `shots2/head-hsa-390-04-taps-typed.png`
- N4. Polish. cards, 390. After "Yes, use this file for all 5" the older stub's "Gross pay so far this year $72,115.50" stays on the list as a value to check beside the newer stub's numbers, and in the one leftover question the new file is called "your pay stub" where the block above calls it "This file". `shots2/cards-390-06-disagree-all.png`

No new Blocks finding.
