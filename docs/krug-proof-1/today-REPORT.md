# Today (`#/plan`), the bottom bar and the Menu: think-aloud test

Tested 2026-12-26 on branch `beta`, phone 390x844 and laptop 1280x800, three households from `app/test/clients.js`
with `revealed = true`. No console errors, no page errors and no sideways scroll on any screen visited.
Scripts: `drive.cjs` (replays a list of steps, one screenshot per step) and `menu.cjs`, both in this folder.
Screenshots: `shots/`. Nothing in the repository was changed.

Tasks: 15. Done 5, done with trouble 10, failed 0.

## 1. Households and tasks

### cards (28, good salary, two cards at 26% and 29%, student loan, came "to get out of debt")

| # | Task, in her words | Result | Think-aloud |
|---|---|---|---|
| C1 | "I just opened this. What am I supposed to do first?" | Done with trouble | First thing read is the dashed box "1 question still open", not the plan. Then "Next: net worth back to $0", "First step: Raise your 401(k)", "Step 3 of 9: Get your full 401(k) match", "Your next thing to do: Raise your 401(k)". Same thing said three ways, and "net worth back to $0" is not what she came for (the cards). On the laptop the road reads "Little e", "Big e (Rule of 5)", "Quiet Quitting FI": she skips it. (findings 5, 10) |
| C2 | "It says a question is open. Let me answer it and be done." | Done with trouble | "About how much does your job add a month?" Add to what? Taps "$100 to $200", Next. Back on Today the box now says "This is a rough plan. 1 number would sharpen it most: Match each month". She just answered that. Second trip clears it. (finding 3) |
| C3 | "I called HR and fixed my 401(k). Tick it off." | Done with trouble | "I did this" works and the card pay-off moves up. A message box lands on top of the new task's buttons. The road still says "You are here: 3, Get your full 401(k) match". "Did it not count?" (findings 4, 6) |
| C4 | "When are my cards gone?" | Done with trouble | "Paid off by Apr 2027" is on the next task (found after C3, or as task 2 on the laptop). Opens "See the big numbers": "Debt-free date: Jan 2028", and under it "All debt gone by Oct 2036". Which one is debt-free? (finding 9) |
| C5 | "Let me look around and get back to where I was." | Done | Bottom bar: five tabs, each opens a plain list, Today brings her back, browser Back works. Menu opens and closes. |

### couple-kids (38 and 36, two incomes, mortgage, car loan, $24,000 tuition due in a year)

| # | Task | Result | Think-aloud |
|---|---|---|---|
| K1 | "What should the two of us do next?" | Done with trouble | "You keep $4,227 a month" is a clear first line. Then "Next: build your big cushion to $58,444", but the next thing to do is tuition, and "Time to your next goal: 12 months" is tuition too. Which is next? (finding 5) |
| K2 | "Save this so my partner can open it." | Done with trouble | "Save" opens "Your account" with email and password and no word about saving or sharing. "No password, or made your account on the website?" What website? (I did not make an account, so only the way in was tested.) (finding 8) |
| K3 | "Do the monthly check-in." | Done with trouble | One box per balance, easy. After "Save check-in" the card promised "See what moved" and nothing shows what moved. The screen says "23 sharpening questions still open"; Today said 4. (finding 7) |
| K4 | "My partner got a raise. Where do I change his pay?" | Done | My money, Money in, "Your partner's paycheck: Change". Two taps, no thinking. |
| K5 | "Tuition is not for this month. Put it off." | Done | "Not now" says "Not now, back in a month" with Undo. Clear. The message sits over the next task's title. (finding 4) |

### no-income (52, caring for a parent, $44,100 cash, $88,000 IRA, spends $2,450 a month)

| # | Task | Result | Think-aloud |
|---|---|---|---|
| N1 | "How long will my savings last?" | Done | "about 18 months" is on the first screen, twice. $44,100 / $2,450 = 18. Right. |
| N2 | "One question is open. Let me see it. Actually, not now." | Done with trouble | "Future: 1 open" opens "Did you name who gets your accounts?". "Back" does not go back to Today: it opens the question before it (deductible). Answering "Yes" instead does return to Today and the box goes away. (finding 2) |
| N3 | "Show me my big numbers." | Done with trouble | Opens a second copy of the road and a third wording of the same task, then four tiles. "Time to your next goal: Not yet. It shows once your numbers are in." Her numbers are in. (findings 11, 12, 14) |
| N4 | "What paperwork should I dig out?" | Done | "What to gather" is short (2 left), each with "Where to find it". Sidebar or bottom bar goes back. |
| N5 | "Sharpen my plan (Level 2)." | Done with trouble | The word "null" is printed at the top left of the question. "Back" returns to Today. (finding 1) |

## 2. Findings, most serious first

No finding blocks a task. Slows the person: 12. Polish: 10.

| # | Severity | Screen, width | What happened | Expected | Screenshot |
|---|---|---|---|---|---|
| 1 | Slows | Level 2 question (`#/q/ret_spend?from=l2`), 390 and 1280, all three households | The word "null" is printed at the top left, where the round bar is on other questions. Cause, read afterwards: `rounds()` in `app/js/screens/ask.js` returns null for an empty list and it is shown as text. | Nothing there, or the Level 2 progress. | `shots/c13-04.png` |
| 2 | Slows | Question opened from Today's "Pick up where I left off" or "Future: 1 open", 390 | "Back" opens the previous question, not Today. The only ways home are "Stop here, I'll come back" at the bottom or the Menu. Questions opened from "Match each month" and from Level 2 do go back to Today. | Back returns to where I came from. | `shots/n5-03.png`, `shots/n5-05.png` |
| 3 | Slows | Today after answering the open question, 390 (cards) | Tapped a range, Next. Today at once asks for the same number again ("1 number would sharpen it most: Match each month"). The second visit shows "Close" picked, though the first said "saved as a guess". A second Next clears it. | One answer ends it, or the first screen says a tap is only a guess and offers Close there. | `shots/c4-05.png`, `shots/c4-07.png` |
| 4 | Slows | Today, Road, Tasks, 390 and 1280 | The message after "I did this", "Not now", "Not for me" sits on top of the next task's buttons (phone) or its title and the "Add to your list" choices (laptop). The Undo pill stays over the "Not now" row for more than 9 seconds, and both follow to the next page. | Messages sit clear of content (DESIGN repeat offender 4). | `shots/c6-03.png`, `shots/c8-04.png`, `shots/c8-08.png`, `shots/k7-03.png`, `shots/k7-09.png` |
| 5 | Slows | Today, 390 and 1280, all households | "Next" names different things on one screen. cards: next milestone "net worth back to $0", step "401(k) match", "Time to your next goal: heavy debt gone". couple: "Next: build your big cushion", next thing to do "tuition", next goal "tuition", step 5 "by Feb 2028". | One next thing, said once. | `shots/c1b-04.png`, `shots/k1L-01.png` |
| 6 | Slows | Today, 390 (cards) | After "I did this" on "Raise your 401(k) to the full match", the road still says "You are here: 3" and "Step 3 of 9: Get your full 401(k) match", while the first step is now the credit card. | The step moves on, or a line says what is still needed. | `shots/c6-03.png` |
| 7 | Slows | Monthly check-in after saving, 390 (couple) | The card on Today says "See what moved". After saving: "Checked in today", a message that reads only "Monthly check-in", and nothing about what moved (net worth went up $1,500). Also "23 sharpening questions still open" and "1 of 22 to look at", while Today says "4 quick questions". | The change since last time, and one count of questions. | `shots/k4-05.png` |
| 8 | Slows | Save your plan, then `#/signin`, 390 | "Save" opens "Your account" with no word about saving the plan. "No password, or made your account on the website?" and "separate from the website's" mean nothing to a new person. | "Make an account to keep your plan" and what happens next. | `shots/k2-04.png` |
| 9 | Slows | See the big numbers, 390 and 1280 (cards) | Tile "Debt-free date: Jan 2028", with "All debt gone by Oct 2036" under it. | The label matches the date: "Card debt gone". | `shots/c1b-04.png`, `shots/c9-03.png` |
| 10 | Slows | Road on Today, 1280 | Step names are coach words with no "i": "Little e", "Big e (Rule of 5)", "Free money", "Quiet Quitting FI", "Coast FI". On the phone the steps are bare numbers. Task copy says "Rule of 5: 7.6 months of what goes out". | Plain names (the Road page has them: "Save $1,000 for small surprises"). | `shots/c1L-01.png`, `shots/k7-09.png` |
| 11 | Slows | Today, 390 and 1280 (no-income) | Lines that do not fit her: "Time to your next goal: Not yet. It shows once your numbers are in" (they are in). Step 5 big cushion "Done" and "Keep doing this: Your cushion covers 18 months", while step 2 small cushion is "On hold" and task 1 is to stretch that same cash. "Check unemployment benefits" and "Once you have a job" for someone caring for a parent. Task title "Stretch your cash: about 18 months now" with "I did this": did what? | Lines that follow from "caring, no income". | `shots/n2-08.png`, `shots/n1L-01.png` |
| 12 | Slows | See the big numbers, 390 and 1280 (cards, no-income) | Opening it repeats the whole 9-step road and the "Step N of 9" line right under the same road, and restates the task: "One thing this week: stretch your cash: about 18 months now. That's it for now." (Today says "By Jan 2027, a few weeks" and lists 3 things.) | The four tiles only. | `shots/c1L-02.png`, `shots/n2-03.png` |
| 13 | Polish | Today (cards, couple) | Two amounts read as "what is left": "Safe to spend this month $700" and "$574 is left each month"; "$900" and "You keep $4,227". | One line that says how they differ. | `shots/c1b-04.png`, `shots/k1L-01.png` |
| 14 | Polish | See the big numbers, 390 | "Show the math" opens inside a half-width tile: a column about 140px wide and very tall, and the tile beside it stretches into an empty box. | The math opens full width under the pair. | `shots/n4-05.png` |
| 15 | Polish | Today and links, both widths | Copy slips: "left over ." (a line starts with ". Keep it" at 1280, couple); "Keep it in a high-yield savings account. Keep it in Savings."; "Pay off the credit card ($2,300) (29%) first"; "Undone: Done: Raise your..."; "About -$2,450 left over a month · work optional around age 86". | | `shots/k1L-01.png`, `shots/k7-09.png`, `shots/c8-08.png`, `shots/n5-03.png` |
| 16 | Polish | Today top box | "In: 1 open" / "Future: 1 open" sits beside "Pick up where I left off" and opens the same question. The label is not plain words. | One button. | `shots/c1-01.png` |
| 17 | Polish | "Your whole list: Open", 390 | Lands on a page titled "Tasks" under the Plan tab. Its "What to do, by when" lists the number 1 next thing under "LATER". The same task is "This month" on Today and "by Jan 2027" on the Road. | Same name, same date. | `shots/c7-06.png`, `shots/c8-08.png` |
| 18 | Polish | Menu and tab pages, 390 | "On a call: what to ask next" is the first item under My money and reads as a coach's tool. The group "What if" holds an item "What if". About 40 items; the tab pages are rows of identical "Open" buttons with no hint of what is inside. | | `shots/menu-cards-phone-Help.png`, `shots/tab-02.png`, `shots/tab-04.png` |
| 19 | Polish | Monthly check-in, 390 | Boxes show "9500", "128000" with no commas, are type only (no tap first, no Guess / Close / Exact), and the screen has no title. | | `shots/k3-07.png` |
| 20 | Polish | Tasks, cash flow calendar, 390 (cards). Outside my area, passed along. | "It has $1,800 today", then "Jan 1: Home -$1,750" beside "$615". The sum does not follow from what is shown. Fourteen payday buttons in a block. | | `shots/c7-06.png` |
| 21 | Polish | Today, any width | A change of window size (or turning the phone) closes an opened "See the big numbers". | It stays open. | `shots/c1L-02.png`, `shots/c1L-03.png` |
| 22 | Polish | Word pop-up ("Heavy debt"), 390 | Esc does not close it, and it stays open behind the Menu. | | `shots/c9-08.png`, `shots/c9-11.png` |

Numbers checked by hand and found right: cards left over $574 and net worth -$28,000; couple $4,227, net worth $333,000,
life cover about $1,450,000; no-income 18 months and net worth $132,100.

## 3. Rule checklist

| Rule | Result |
|---|---|
| Buttons look like buttons | Pass |
| Inputs have visible borders | Pass |
| Slim or collapsed by default | Pass on Today; finding 12 once opened; Menu groups collapsed |
| Tap over type; Guess / Close / Exact on typed numbers | Pass on questions; finding 19 (check-in); finding 3 |
| Every result has "Show the math" | Pass on 3 of 4 tiles; "Debt-free: No debt" and "Not yet" tiles have none (fine); finding 14 |
| Money words have an "i" | Dotted words open a plain note (pass); finding 10 for the road's step names |
| No red | Pass (the $0 safe-to-spend is amber) |
| No verdict words | Pass |
| No em dashes | Pass (checked the text of every screen) |
| Copy from the person's side, no "probability" | Findings 8, 10, 11, 16, 18 |
| No NaN, undefined, null, Infinity, [object, empty box | Finding 1 ("null") |
| Numbers make sense for the household | Pass by hand; findings 9, 11, 20 |
| No filler (repeats, empty headings, label mismatch, dead ends) | Findings 5, 12, 16, 17; finding 2 for the way back |
| Nothing covers anything | Finding 4 |
| One question, one answer | Findings 3, 5, 7, 9, 13, 17 |
| No sideways scroll at 390 and 1280 | Pass |
| Console and page errors | None |

## 4. What worked well

- The first line fits each person: "You keep $4,227 a month", "about 18 months", and one next thing with four plain buttons.
- "Not now, back in a month" and Undo on every action; the done check-in card leaves Today.
- The bottom bar and the laptop sidebar always lead back to Today, and My money to "partner's paycheck" took two taps.
