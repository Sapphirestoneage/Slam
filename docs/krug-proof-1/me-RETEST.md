# Re-test: the place called Me

26 Dec 2026, branch `beta`, own server (`serve()` from tools/e2e/local.cjs, serving /home/user/Slam), 390x844 and
1280x800, not signed in, network off. Same script (`drive.cjs`), same households. New screenshots start with `r-` in
/tmp/claude-0/s/858274643774/scratchpad/krug/me/shots/. No repository file changed. No sign-in form was submitted, so
finding 17 could not be re-run.

Counts over the 26 findings: VERIFIED 15, PARTLY 7, STILL THERE 2 (both marked LEFT), not re-tested 1, NOT A BUG 1
(agreed). Nothing marked FIXED is still there.

## 1. Findings

| # | Severity | FIXES.md said | I saw |
|---|---|---|---|
| 1 | Blocks | FIXED in part | PARTLY. Profile, About you, now has a line "Brother: On this plan" at both widths, and Share names him. His name still cannot be changed without an account, and the line's "Change" button opens Share, where nothing can be changed (new finding N1). `r-ta-a-03-click_About_you.png`, `r-ta-e-03-scroll_700.png` |
| 2 | Blocks | FIXED in part | PARTLY. "Another state" goes straight to the rate question and its chip says so. The state screen now says "SLAM counts one state for now... pick the one you live in", and the rate screen says why it asks. Left: no state by name, no second state, and the person still has to guess a rate. `r-ts-a-04-click_Answer.png`, `r-ts-a-05-click_Another_state.png` |
| 3 | Slows | LEFT (other fixer) | VERIFIED. "null" is gone from the state and rate questions at 390 and 1280. `r-ts-a-05-click_Another_state.png` |
| 4 | Slows | FIXED | VERIFIED. Share says nobody but you can see the plan, what an account adds, and offers the One-page plan as its own row. `r-ta-b-03-click_Change.png` |
| 5 | Slows | FIXED | VERIFIED. The Profile row opens Settings, "What is kept" answers in four lines, and the full privacy page opens in a new tab while the plan stays put. `r-ts-b-full-settings.png` |
| 6 | Slows | FIXED | VERIFIED. Settings with no account has the sign-in button, What is kept, and Start over as a real button; Profile's two text links are one row with Open. `r-ts-e-01-goto_settings.png` |
| 7 | Slows | FIXED | VERIFIED. Scroll 1382 before and after the tick at 390, the group stays open, the row shows the tick, "Done Dec 26" and a "Not done" button. No toast. `r-fh-a-05-wait.png` |
| 8 | Slows | FIXED in part | PARTLY. Title "Learn", one line on what it is, "Big e" opens its meaning, quiet buttons, and the lead three fit (no "first $1,000", no renters insurance for the person living with family). Left: still nothing to read behind a skill, and 25 groups of 25 for everyone. `r-fh-a-06-scroll_0.png`, `r-fh-b-02-click_Big_e.png` |
| 9 | Slows | FIXED | VERIFIED. "Next: Open the Money systems skills" with a button "Open it in Learn" that lands on that group, open and in view. The small print "The letters only change which skills lead" is still untrue in the app. `r-ta-c-16-click_Open_it_in_Learn.png` |
| 10 | Slows | FIXED | VERIFIED. Owner: "Home and utilities". Living with family: "Utilities and what you chip in". |
| 11 | Slows | FIXED | VERIFIED. Answers are in words ("The two of us", "Every 2 weeks", "Getting by") and "Other money in: Family help, 700" is listed. `downloads/slam-plan.csv` |
| 12 | Slows | FIXED (Glossary, Settings) | VERIFIED for those two at 1280. Sign-in and the one-page plan keep their own frame, as the log says. `r-ts-d-03-click_Emergency_fund.png` |
| 13 | Slows | FIXED | VERIFIED in the emulated phone: no lit option on question 4 of Snack Plate or on the quiz list. Still worth one look on a real phone. `r-fh-c-06-sel_main_button.png` |
| 14 | Polish | LEFT (other fixer) | PARTLY. The Undo bar now shows its whole text and sits just above the tab bar. Toasts still lie over controls: the copy message covers the Copy button it came from. `r-fh-c-13-click_Use_this.png`, `r-ta-d-04-click_Copy_to_paste_into_a_she.png` |
| 15 | Polish | FIXED | PARTLY. The words are plain now. The numbers still disagree: the fold says "1 thing to check", inside it "4 are open" (the log says 16), and the sections below show 16 lines "not answered" for the same household. `r-fh-c-13-click_Use_this.png` |
| 16 | Polish | FIXED | VERIFIED. "Other money in: 1 listed" says Change, and Money in no longer says "1 not answered yet". |
| 17 | Polish | FIXED, not run | NOT RE-TESTED (I was told not to submit a sign-in form). |
| 18 | Polish | FIXED | VERIFIED. "This browser did not allow the copy. The CSV file holds the same numbers." No page error. `r-ta-d-04-click_Copy_to_paste_into_a_she.png` |
| 19 | Polish | FIXED | VERIFIED. Each Me row has one line on what it holds. |
| 20 | Polish | FIXED in part | VERIFIED. "The file has these tabs:", FIRE spelled out with a tap on the term, One-page plan first under "Other ways to take it out". "Back to my plan" going to Today: I accept the reason, though from Share it still reads as "back to where I was". |
| 21 | Polish | FIXED in part | PARTLY. Quizzes line and "Done Dec 26" are fixed. "Close read", "Early read", "Seven picture taps", "We guess", "The money sins" remain. |
| 22 | Polish | FIXED in part | PARTLY. "Emergency fund: see Big e" is under E and opens the meaning; the count (73 terms) is right. No search; SPARKS wording and the two meanings of "cushion" remain. |
| 23 | Polish | LEFT | STILL THERE, less so: "Big e" on Learn and "financial independence" on Export now open their meaning. Profile has no tappable words and no "Show the math" on its totals. |
| 24 | Polish | FIXED | VERIFIED. Start over asks first and offers Keep my answers, Export a copy first, Clear every answer; the clearing button is not under the first tap. All three do what they say. `r-ts-b-full-startover.png` |
| 25 | Polish | NOT A BUG | I agree. In one sitting the sections stayed open after a Change (seen at 390). My first script closed them by reloading. |
| 26 | Polish | LEFT | STILL THERE as a question, but now explained: the Glossary says the Rule of 5 is "your age divided by 5, in months", which is why 44 gets 8.8 months and 23 gets 4.6. The person who reads Big e will follow it; whether varied income should count is the owner's call. |

## 2. Tasks

Before: done 6, with trouble 6, failed 2, stopped at the sign-in 1. After: done 11, with trouble 3, failed 0, stopped
at the sign-in 1.

| Task | Before | After | Think-aloud |
|---|---|---|---|
| A1 fix my age | Done | Done | Same path. The Undo bar reads in full, and About you is still open when I come back. |
| A2 show my mum | With trouble | Done | Share tells me nobody can see it and puts "One-page plan: to show someone today" right there. Two taps. |
| A3 what is big e | Done | Done | Also findable under "Emergency fund" now. |
| A4 learn the basics | With trouble | With trouble | The page says what it is and the three things fit me. Still a list of things to do, not something to learn from. |
| A5 a quiz | Done | Done | Nothing looks chosen in advance. |
| B1 my brother | Failed | With trouble | I can see "Brother: On this plan". Change takes me to Share, which says "Sign in to change who is on it". His real name still needs an account. |
| B2 partner sees the plan | Stopped at sign-in | Stopped at sign-in | Now the page says plainly that this is what the account is for. |
| B3 a spreadsheet | Done | Done | |
| B4 tick off skills | With trouble | Done | Place kept, tick in the row, "Not done" to take it back. |
| B5 quiz, then its next step | With trouble | Done | "Open it in Learn" lands on Money systems, open. |
| C1 two states | Failed | With trouble | The app tells me it counts one state and to pick where I live, then asks the rate at once and says why. I still guess the rate. |
| C2 bring a sheet back | Done | Done | |
| C3 what is kept, wipe it | With trouble | Done | Settings answers both. "Export a copy first" is a kind touch. |
| C4 file for the accountant | With trouble | Done | The CSV reads in words and adds up. |
| C5 look up two words | Done | Done | Left menu stays at 1280. |

## 3. New findings

No sideways scroll, no red, no em dashes, no NaN or null, and no console error other than the blocked database
request, on any Me screen for the three households at both widths after the fixes.

- N1. Polish. Profile, About you, both widths, `three-adults`. The "Brother" line has a button "Change" that opens
  Share, where nothing can be changed without an account. Expected: a button that says what it does ("See on
  Share"), or a name box. `r-ta-b-03-click_Change.png`
- N2. Polish (seen now; may be older than the fixes). Profile, Spending, `family-home`. "Your own place $1,500", the
  guess for after moving out, is listed among this month's lines. The lines add to $2,850 under a heading that says
  "$1,350 a month". Expected: that line under Goals or marked "after you move out".
