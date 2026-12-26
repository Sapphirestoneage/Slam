# Today, the bottom bar and the Menu: re-test

Re-run 2026-12-26 with the kept scripts (`drive.cjs`, `menu.cjs`, now on their own free port from `serve()`, root
checked as /home/user/Slam), same households, same widths. New screenshots are `shots/r*.png`. No console errors, no
page errors, no sideways scroll on any screen. Nothing in the repository was changed.

Of the 19 findings FIXES.md marks fixed or fixed in part: VERIFIED 12, PARTLY 7, STILL THERE 0.
No finding was marked NOT A BUG. Findings 13, 18 and 20 were left and are as before.

## Findings

| # | Severity | FIXES.md said | I saw |
|---|---|---|---|
| 1 | Slows | FIXED | VERIFIED. No "null" on the Level 2 question, three households at 1280 and cards at 390 (`shots/r2-04.png`). |
| 2 | Slows | FIXED | VERIFIED. no-income, 390: "Pick up where I left off", Back, and she is on Today (`shots/r4-03.png`). |
| 3 | Slows | FIXED (wording) | PARTLY. The note says "saved as a guess you can sharpen later" and Today says why it lists the number. Today still asks for the number she answered ten seconds ago, and the first visit still offers no "Close" to end it there (`shots/r3-03.png`, `shots/r3-05.png`). |
| 4 | Slows | FIXED | PARTLY. One message now, in a strip at the foot. Laptop: clear of content, words in full (`shots/r6-05.png`). Phone: the words are still cut ("answer to "Does your job match what y...""), and at the top of Today the strip hides the "Not now / Not for me" row until she scrolls; still there after 10 seconds (`shots/r5-06.png`). |
| 5 | Slows | FIXED in part | PARTLY, as said. One "Next" in the hero ("Next: your full 401(k) match"; couple: none over the step row). The tile "Time to your next goal" still names another thing (heavy debt; tuition) (`shots/r7-05.png`, `shots/r16-02.png`). |
| 6 | Slows | FIXED | VERIFIED. "I did this" opens the match question; "Yes, and I get all of it" puts her on step 4 with the card as the milestone (`shots/r5-03.png`, `shots/r5-06.png`). |
| 7 | Slows | FIXED | VERIFIED. "Since Dec 26: Net worth is up $1,500 ... Cash is up $1,500", and "4 sharpening questions still open" matches Today (`shots/r8-08.png`). "1 of 22 to look at" left, as said. |
| 8 | Slows | FIXED in part | PARTLY, as said. The card opens with what an account is for. The two lines about "the website" are still there (`shots/r9-04.png`). |
| 9 | Slows | FIXED | VERIFIED. Tile reads "Heavy debt gone: Jan 2028. Debt at 8% and up. All debt gone by Oct 2036." (`shots/r7-05.png`). |
| 10 | Slows | FIXED | VERIFIED. Step names on the laptop road are dotted and open a plain note (`shots/r7-07.png`). The names themselves are kept. |
| 11 | Slows | FIXED in part | PARTLY, as said. Big cushion is "On hold", match is "Comes with a job", no unemployment line, "Keep doing this" holds only "You owe nothing", the goal tile says "No step or goal of yours has a date yet". The title "Stretch your cash: about 18 months now" with "I did this" is unchanged. |
| 12 | Slows | FIXED | VERIFIED. No second road. no-income: four tiles only. cards: one sentence, then the tiles (`shots/r7-05.png`, `shots/r13-05.png`). |
| 13 | Polish | LEFT | As before. |
| 14 | Polish | FIXED | VERIFIED. The open math takes the whole row at 390 (`shots/r13-05.png`). |
| 15 | Polish | FIXED | VERIFIED for four of five: "left over." stays together, one "Keep it in", "($2,300, 29%)", no "Undone: Done:". The "About $2,450 short" line is not on the question I reached, so not seen. |
| 16 | Polish | FIXED | VERIFIED. One button in the top box (`shots/r1-01.png`). |
| 17 | Polish | FIXED in part | PARTLY, as said. Road and Today both say "This month"; under Later the card reads "paid off by Apr 2027". The page is still "Tasks". |
| 18 | Polish | LEFT | As before. |
| 19 | Polish | FIXED in part | PARTLY, as said. Title, one line, commas in the boxes (`shots/r8-04.png`). Still type only. |
| 20 | Polish | LEFT | As before ("$1,800 today", "Home -$1,750", "$615"). |
| 21 | Polish | FIXED | VERIFIED. "See the big numbers" stayed open through a change of window size (`shots/r7-05.png`). |
| 22 | Polish | FIXED | VERIFIED. Esc closes the word note; opening the Menu closes it too (`shots/r7-09.png`, `shots/r18-05.png`). |

## Tasks

Before: 5 done, 10 with trouble, 0 failed. After: 14 done, 1 with trouble, 0 failed.

| Task | Before | After | Think-aloud now |
|---|---|---|---|
| C1 What do I do first? | Trouble | Done | One headline, one step line, one next thing. |
| C2 Answer the open question | Trouble | Trouble | Still asked for the same number right after answering; at least it now says why. |
| C3 Tick off the 401(k) | Trouble | Done | One more question ("Does your job match?"), then the road moves to step 4. Feels right. |
| C4 When are my cards gone? | Trouble | Done | "Heavy debt gone: Jan 2028", all debt Oct 2036. No clash. |
| C5 Look around and come back | Done | Done | |
| K1 What should we do next? | Trouble | Done | "You keep $4,227", step 5, then the list. The goal tile still says tuition; a small pause only. |
| K2 Save for my partner | Trouble | Done | The first line says what an account does. "The website" still puzzles. |
| K3 Monthly check-in | Trouble | Done | "Net worth is up $1,500" right after saving. |
| K4 Change partner's pay | Done | Done | |
| K5 Put tuition off | Done | Done | The strip is at the foot and covers nothing at 1280. |
| N1 How long will savings last? | Done | Done | |
| N2 See the open question, then not now | Trouble | Done | Back returns to Today. |
| N3 Big numbers | Trouble | Done | Four tiles, and each line fits her. |
| N4 Paperwork | Done | Done | |
| N5 Level 2 | Trouble | Done | No "null". |

## New findings

| # | Severity | Screen, width | What happened | Screenshot |
|---|---|---|---|---|
| 23 | Polish | Monthly check-in after saving, 390 | In the new chart the top label on the left loses its "$" ("334,500" cut at the edge), the first check-in draws a flat line from "Dec 26" to "Dec 26", and the card says "Level 5 of 9" where Today says "Step 5 of 9". | `shots/r8-08.png` |
| 24 | Polish | Safe to spend, Show the math, 390 (no-income) | One paragraph gives two shortfalls: "= -$2,300" and then "The month is short by $2,450". (Was there before; readable only now that the math has room.) | `shots/r13-05.png` |

Nothing else on the screens visited was broken by the fixes.
