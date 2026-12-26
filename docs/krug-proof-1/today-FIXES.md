# Today, the bottom bar and the Menu: fixes

Fixer's pass on `REPORT.md`. Screenshots after the fixes: `fix/` in this folder (phone 390, laptop 1280).
FIXED 17 (3 of them in part), LEFT 5 (2 whole, 3 parts), NOT A BUG 0.

| # | Result | Detail |
|---|---|---|
| 1 | FIXED | `rounds()` returns an empty list, not null, when a later level has no rounds. `app/js/screens/ask.js`. Seen: Level 2 question shows no "null" (`fix/z-cards-390-l2.png`). |
| 2 | FIXED | "Pick up where I left off" and the area buttons open the question with `?from=open`: Back goes to Today, Next goes on to the next open question, then Today. `app/js/screens/plan.js` (openBar), `app/js/screens/ask.js`. |
| 3 | FIXED (wording) | A tapped range is still saved as a guess (that is the design). The note under the box now says "saved as a guess you can sharpen later", and Today's line says why the number is listed: "This is a rough plan: a range you tapped, or a typical number, counts as a guess. The real number here would sharpen it most:". `app/js/screens/amount.js`, `app/js/math/rough.js`, `app/test/rough.test.js`. |
| 4 | FIXED | One message for one tap. A named change is said by the Undo bar where it shows, and by a toast only on screens with no Undo bar (`say()` in `app/js/ui.js`, called from `app/js/main.js`). The Undo bar is a strip along the bottom, on top of the five places on a phone and along the foot of the page on the desk, with its words in full; the page has room under its last row. A toast with words only stays 6 seconds and a tap puts it away. No Undo bar on the sign-in screen. `app/shell.css`, `app/js/ui.js`. The bar still follows to the next page: Undo lives at the bottom everywhere by design. |
| 5 | FIXED (in part) | The hero no longer adds "Next: (the step)" over the step row that says it (`more` in `app/js/math/focus.js`, used by `plan.js`). The gentle hero no longer repeats the first thing to do (`app/js/screens/livecall.js`). On the 401(k) step the milestone is the match, not "net worth back to $0" (`app/js/math/live.js`). LEFT: the tile "Time to your next goal" still names the nearest date, which can differ from the step. |
| 6 | FIXED | "I did this" on the match move opens the match question (`numberFor` in `app/js/math/moves.js`), so "Yes, and I get all of it" moves the road to step 4. The note there now reads "Update this answer" (`app/js/main.js`). |
| 7 | FIXED | The first check-in keeps the numbers as they stood before it, so the page says what moved at once (`checkedIn` in `app/js/math/outlook.js`, used in `app/js/screens/recur.js`). The audit counts the level Today asks about, not all later levels added up (`app/js/math/audit.js`). The "N of M to look at" count is the audit of every number, a different thing: left. |
| 8 | FIXED (in part) | The sign-in card opens with what an account is for: "An account keeps this plan: it opens on any device, and you can share it. Your answers come with you." `app/js/screens/account.js`. LEFT: the two lines about "the website" are the owner's asked-for words, pinned by `app/test/signin.test.js` and `tools/e2e/invite6_walk.cjs` (SLAM-INVITE-6). |
| 9 | FIXED | With two debt dates the tile is "Heavy debt gone", with "Debt at 8% and up. All debt gone by ..." under it. `app/js/math/today.js`; `app/test/stuff.test.js` updated. |
| 10 | FIXED | The road's step names open their plain meaning on a tap (`terms()` in `app/js/screens/road.js`; the road's button styles now reach only the step buttons, `app/screens.css`). Glossary: "Quiet Quitting FI" added, "Rule of 5" and "Free money" open Big e and Match, and Big e now says the Rule of 5 as the math has it (age / 5 months; it said "about five months"). `app/data/glossary.json`. The names themselves are SLAM's own words: kept. |
| 11 | FIXED (in part) | Caring, no income: the big cushion is "On hold" with the small one, not "Done"; "Keep doing this" drops the cushion line while cash is the runway; the match step says "Comes with a job"; unemployment is named only after a job ended; the empty goal tile says "No step or goal of yours has a date yet". `app/js/math/path.js`, `todo.js`, `flow.js`, `today.js`. LEFT: the title "Stretch your cash: about 18 months now" with "I did this" (pinned by `app/test/between.test.js`; needs the owner's wording). |
| 12 | FIXED | "See the big numbers" no longer draws the road and the step line again. For someone who came for "a place to start" it is the four tiles only; for the others the one-sentence answer stays above the tiles. `app/js/screens/plan.js`. |
| 13 | LEFT | "Show the math" under Safe to spend already says how it differs ("This is for wants ..."). A new line on the tile is the owner's wording, and the tile's line is pinned by `app/test/stuff.test.js`. |
| 14 | FIXED | Two across, a tile with its math open takes the whole row. `app/base.css`. |
| 15 | FIXED | A full stop after a tapped term stays with it (`terms.js`, `.nb` in `base.css`); one "Keep it in ..." in the cushion move; "credit card ($2,300, 29%)"; "About $2,450 more goes out than comes in a month" and "About $2,450 short"; "Undone: Done: ..." is gone with finding 4. `app/js/math/moves.js`, `rough.js`; `app/test/people.test.js` updated. |
| 16 | FIXED | The area button that opens the same question as "Pick up where I left off" is not drawn. `app/js/screens/plan.js`. |
| 17 | FIXED (in part) | The Road shows the same "when" as Today ("This month"), and under Later a thing says when in Today's words ("paid off by Apr 2027"). `app/js/screens/plan.js` (moveCard), `app/js/math/todo.js`. LEFT: the page name "Tasks" against "Your whole list". |
| 18 | LEFT | The order and names of the Menu and hints on the place pages are the owner's call (`app/js/places.js`). |
| 19 | FIXED (in part) | The check-in has a title and one line under it, and the boxes show commas. `app/js/screens/recur.js`. LEFT: tap-first ranges and Guess / Close / Exact there are a new feature. |
| 20 | LEFT | Outside this area (cash flow calendar). Passed along. |
| 21 | FIXED | "See the big numbers" stays open when Today is drawn again (a width change, a tap). `app/js/screens/livecall.js`. |
| 22 | FIXED | Esc or a tap anywhere else (the Menu button too) closes the word pop-up. `app/js/terms.js`. |

## Tests

New tests in `app/test/today.test.js` (4 tests, on the three households of the report). Tests changed to the new
words: `rough.test.js`, `people.test.js`, `stuff.test.js`.

`npm run format:app` ran. `npm run check:app`: consistent. `npm run test:app`: 456 pass, 4 fail, none in files of
this area:
- the app is under 30,000 lines (30,874 with every fixer's work; this area added about 110)
- README.md names every script (`js/math/doccheck.js`, `js/math/docstatement.js`, `js/screens/docs-ask.js`)
- every deck fills in (`tuition.goal goes to life?goal=tuition`)
- one line over 140 characters in `js/screens/docs.js` (came and went between runs)
Earlier runs also showed `js/math/audit.js` and `js/math/sims-money.js` over 400 lines from another fixer's edits
(my change in audit.js adds no line), and `js/screens/account.js` is over 400 (my change there adds 2 lines).

I ran `node tools/app_plan.mjs` once, which rewrote `app/PLAN.md` with everyone's changes at that moment.

## Questions

1. Finding 9: the tile is now "Heavy debt gone" when there are two debt dates (Eli's Dec 12 rule said the tile leads
   with the first date; the label was "Debt-free date"). Right name?
2. Finding 4: the Undo bar is now a strip above the bottom bar, and the toast for a named change is gone where the
   strip shows. Keep it on every page, or only until the next page?
3. Finding 11: a better title for "Stretch your cash: about 18 months now" (what does "I did this" mean there)?
4. Finding 18: should "On a call: what to ask next" be in My money for people with no coach, and should the item
   "What if" inside What if be renamed?
5. "About how much does your job add a month?" (add to what?) is in `data/questions.json`; the partner's version
   says "to their 401(k)". Not changed.
