# SLAM the Game: usability sitting 2 (re-test of sitting 1, and six new rows)

A think-aloud sitting in the style of Steve Krug. The tester did not build the game and changed no code.

- What was tested: the game at commit `e53d2fe6`, exported to a scratch folder and served on this machine, port 8822. The working folder of the repository was not touched.
- Browser: Chromium through Playwright, at 390 by 844, 1280 by 800 and 1440 by 900, deviceScaleFactor 1.
- The database: for one phone, the stand-in of `tools/game_shot.cjs` (one signed-in person, an empty database). For two phones, the stand-in of `tools/game_duo_walk.cjs`, copied into the test with two switches added (the whole part off, and only "cancel a link" off). Every request to a host that is not this machine was stopped. Two hosts were asked for and stopped: the font host and the live database host. Nothing reached the live database.
- The players, all made up. Part A: Kai (30, take-home $4,200, spending $3,600, $20,000 invested, a $9,000 card, $5,400 in checking), and Alex and Sam for two phones. Part B: Mara (41, take-home $5,200 a month from one job, spending $4,300 in five places, $4,000 in checking, $8,000 in savings, $30,000 in a plan at work, a $6,000 card). Mara was placed in the game in the same shape the game's own sample player has (lines for money in, spending, cash, investments and debts). Every answer after that was a tap or a typed number on the game's own screens.
- Screenshots: `/tmp/claude-0/s/858274643774/scratchpad/gametest2/shots/` (183 files). The names below are files in that folder.
- A tap inside 450 ms of a screen change is dropped by the game on purpose. The script waited about one second before each tap.

## Counts

| | Count |
|---|---|
| Part A: fixed | 20 of 22 (the blocker and 19 majors) |
| Part A: partly | 2 (the PDF, finding 2; one plan for up to 6 people, finding 10, as the builder said) |
| Part A: not fixed | 0 |
| New findings: blocker | 2 |
| New findings: major | 15 |
| New findings: minor | 24 |

On every screen that was opened, at each width it was opened at: no console error from the game, no sideways scroll, no red, no em dash, no "undefined", "NaN" or "null", and none of the words good, bad, wrong, behind, should, fail.

## Part A. Re-test of sitting 1

The original steps were done again for the blocker and each major.

| # | What sitting 1 found | Now | What I saw |
|---|---|---|---|
| 1 | Plan report: two FI numbers read as one wrong number | Fixed | Tiles: "FI age About 58, the game's own plan" and "FI number $952,109, the game's own, to stop work today". The table is under "The years ahead: the plain spreadsheet way (no raises, no life changes)", with "These rows use one FI number for every age: $1,080,000 ... reached at age 71", the last column is headed "Of $1,080,000", and the box "Why the two differ" is under it ($696,493 needed at 58 because Social Security is counted from 67, about $1,820 a month; the rows hold $791,111 at 58). Same at 390, 1280, 1440 and on paper. `a-fire-report-390-full.png`, `a-fire-report-1280.png` |
| 2 | PDF: 3 pages, page 1 was the Home screen | Partly | 2 pages on Letter and on A4, from 390, 1280 and 1440. Only the report is on paper: no Home screen, no tabs, no buttons. The print button calls print one time. Two things are left: with "background graphics" on, each page has a black band all around the white page (the margin of the paper prints dark); and the years table is cut after its third row, with the other ten rows on page 2. `a-pdf1280-bgon-1.png`, `a-pdf1280-bgon-2.png`, `a-pdf390-bgoff-1.png` |
| 3 | Report for a person with no numbers showed FI number $0 | Fixed | With no pay and no spending, each of the three tabs says "The report (the summary, the dashboard) needs your take-home pay and your spending. Add them in My Money, and it fills in." with a button "Open My Money". It opens My Money. `a-fire-empty-report-390.png` |
| 4 | The two FI ages (71 and 58) with half a reason | Fixed | The dashboard starts with the game's own age and number, then the plain rows under their own heading, then "Why the two differ" with the whole reason. `a-fire-dash-390-full.png` |
| 5 | Summary did not say by how much a number moved | Fixed | Before a change: "No number moved since you opened the game today." After spending went from $3,600 to $3,300: "Monthly surplus is $900, up $300 since you opened the game today. Savings rate is 21.4%, up 7.1% ... FI date: Dec 2050, 48 months sooner." `a-fire-summary-moved-390.png` |
| 6 | The person who shared was not told the other joined | Fixed | With no tap on Alex's phone, 11 seconds after Sam joined, Home says "Sam joined your plan, just now" with "See". The sheet lists "Alex (you)" and "Sam", says "Both phones have the same plan", has the note "Sam joined this plan. You both see and change it now.", and the used link is gone. `a-duo-16-alex-home-joined-390.png`, `a-duo-05-alex-after-join-390.png` |
| 7 | The person who stays was not told the other left | Fixed | 15 seconds after Sam left, with no tap: Home says "Sam left your plan". The sheet says "You are the only person on this plan now", lists only Alex, and has the note "Sam left this plan and kept a copy. A change here no longer reaches their phone." `a-duo-14-alex-after-left-390.png` |
| 8 | The Home note was below the first screen | Fixed | The row sits under the four top numbers: 448 px down at 390 (the screen is 844 high), 285 px down at 1280 and at 1440. `a-duo-06-alex-home-note-390.png`, `a-duo-06-alex-home-note-1280.png`, `a-duo-06-alex-home-note-1440.png` |
| 9 | The strip "What this answer moved" on top of the shared-plan sheet | Fixed | Not there after Join, and not there after a change from the other phone. `a-duo-04-sam-joined-390.png` |
| 10 | "One more person", no way to cancel a link or take a person off | Partly, as the builder said | Before sharing: "A plan holds up to 6 people, and each person on it can invite one more." The joiner's main button is gone: "Invite another person" is a small button under that same line. "Cancel this link" works: "That link no longer works.", the link is gone from the stand-in, and a person who opens it later gets the reason. With cancelling not in the database, the tap says "Cancelling a link is not switched on yet. The link stops working by itself 7 days after it was made." Still no way to take another person off a plan. `a-duo-04-sam-joined-390.png`, `a-duo-13-alex-cancelled-390.png`, `a-duo-nouninvite-390.png` |
| 11 | Old notes kept a live "Put back" button | Fixed | After pay moved twice more, Sam's two older notes read "Take-home pay changed again after this." with no button. Alex's newest note keeps "Put $4,500 back", which is still true. `a-duo-08-sam-old-notes-390.png` |
| 12 | A used link in the sample game gave no reason | Fixed | The third person sees the invite, taps "Join the plan", and gets "This invite link was used already, or it is more than 7 days old. Ask for a new link." with "Close this". The reason comes one tap late: the invite still says "You were invited" before the tap. `a-duo-09-usedlink-sample-390.png` |
| 13 | A used link with a game of your own: the reason sat next to an offer to share | Fixed | The reason is the whole sheet, with "Close this". No name box, no Share button. `a-duo-10-usedlink-own-390.png` |
| 14 | Career, opened from the Menu: no tab lit, wrong content | Fixed | "Pays back" is lit and is the content. The new Menu row "Three paths side by side" opens with "Side by side" lit. `a-career-open-390.png`, `a-side-first-390.png` |
| 15 | "What differs the most" was cut off | Fixed | Three whole lines and one note at 390, 1280 and 1440. Nothing is cut inside the box. `a-side-diff-390.png`, `a-side-diff-1280.png` |
| 16 | Never three across | Fixed | Three columns of 330 px at 1280 and at 1440, one under the other at 390. `a-side-cols-1280.png`, `a-side-cols-1440.png` |
| 17 | "Your pay now" was not shown | Fixed | Under the chips: "The math uses $63,000 a year, worked back from your take-home pay. Tap or type yours if it differs. The raise is measured from this number." Each column shows "Your pay now $63,000 a year" and "Your pay after". `a-career-cert-answered-390.png`, `a-side-cols-390.png` |
| 18 | "no date yet" with no reason | Fixed | Under each column: "No date yet: with this path's price and its months of lower pay, the plan does not reach a freedom date in the years the game looks at." A small thing: the certificate has no months of lower pay (its pay after is lower), and gets the same sentence. `a-side-cols-390-full.png` |
| 19 | Your apps: "Can be on its way" read as money coming | Fixed | The fourth tile is "Not in the bank yet $610, after the apps' cut". Under the tiles: "Payout timing can explain a gap of up to $1,410 ... That is a ceiling, not money that is coming." The Uber row: "$100 is not there yet. Payout timing can explain a gap of up to $900, so this one can still be on its way." By hand: ($900 + $510) - $800 = $610. `a-apps-two-390-full.png`, `a-apps-two-1280.png` |
| 20 | Your apps was hard to find | Fixed | Row 7 of "My money". "uber", "doordash" and "etsy" find it. |
| 21 | Find a tool did not know partner, spouse, couple, invite | Fixed | partner, spouse, couple, invite and share find One plan, two phones. pdf finds FIRE dashboard and reports. college, compare and side by side find the career rows. |
| 22 | Your apps: the add form was two screens down | Fixed | With an app on the list, "Add an app" is one folded row right under the totals. `a-apps-two-390-full.png` |

Also asked for:

- "Not switched on yet" before the tap: fixed. With the database part missing, the sheet opens with the three steps and "This part is not switched on yet. Your game works as before, on this phone and in your account." There is no name box and no Share button, at 390, 1280 and 1440. `a-duo-off-open-390.png`, `a-duo-off-open-1280.png`
- The joiner's main button: there is none now. "Invite another person" is small. Good.
- Seen on the way, new and small: the person who leaves lands on the "share this plan" screen with no line that says leaving worked (`a-duo-17-sam-left-390.png`); the Home note is plain words with a "See" button under them and no box around it, so it looks loose between two cards (`a-duo-06-alex-home-note-1280.png`); "People and home" still shows the count 9 over 10 rows; the small word in the sheet header is still cut or gone at 390.

## Part B. Six new rows

### Finding each row from the menus

| Row | Path | Taps | Wrong turns and hesitations |
|---|---|---|---|
| 1. Your level | Menu, My money, "Your level" (row 6 of 26) | 3 | None. |
| 2. Read my papers | Menu, My money, "Read my papers" | 3 | It is row 26 of 26, about 2,570 px down at 390: three screens of scrolling. |
| 3. Start from one worry | Menu, My money, row 5 | 3 | None. |
| 4. A raise | Menu, Tools and calculators, "A raise and your benefits" (row 9 of 34) | 3 | The tab "A raise" is lit. One wrong turn inside: the state, the people in the home and the pay are asked on a different tab (Coverage). |
| 5. If the pay stopped | Menu, Plans and what-ifs, Fire drills (row 19 of 19), then the seventh row "If the pay stopped: what would I use first?" | 4 | One wrong turn: the Menu row that carries the words "If the pay stopped" is "Break in case of emergency", a different sheet with no link to the card. |
| 6. Your tax view, city tax | Menu, Tools and calculators, "Your tax view" (row 18 of 34) | 3 | The city question is the fifth question, under 51 state chips. |

Find a tool:

| Row | Found with | Not found with |
|---|---|---|
| Your level | level, levels | |
| Read my papers | w-2, pay stub, papers, tax | w2, paystub, upload |
| Start from one worry | worry | worried |
| A raise and your benefits | raise, snap, medicaid, tax | |
| If the pay stopped | pay stopped, emergency (both give "Break in case of emergency", not the card) | laid off, lost my job, unemployment, job loss |
| Your tax view | city tax, nyc, new york, tax | |

### Row 1. The levels

**What I did, said and saw (Mara, 390, then 1280 and 1440).**

"I expect ten levels, with the ones I have done marked." The sheet says "Levels done 2 of 10. Next: level 3, What your debt costs. Your era: Free Money." Then one line on era and level, and ten rows. Rows 1 and 2 say "Done ✓", the others "Open". The next level is already open. One level is open at a time. A done level, when tapped, shows "Unlocked: Housing share of your pay · Lean FI" and the fact it rests on. `b1-levels-open-390.png`, `b1-level-where-390.png`

What each level asks, and how:

| Level | Unlocks (as written) | What it asks | How |
|---|---|---|---|
| 1 The five questions | Your first plan | done | |
| 2 Where it goes | Housing share of your pay, Lean FI | done | |
| 3 What your debt costs | Your real debt-free date, Interest you will pay, Which debt to pay first | the rate on each debt; what you pay on each a month | "Answer it" opens the Debt plan |
| 4 Your plan at work | Your true savings rate, Free money from a match | whether your job adds to your savings | "Answer it" opens one question |
| 5 Where your investments sit | Your tax buckets, Money you can reach before 59 and a half | which accounts are tax-friendly (the split by account was already ✓) | "Answer it" opens one question |
| 6 Your time | Your real hourly wage, Any price in hours of your life | hours in a week, travel in | "Answer it" opens two taps |
| 7 What you own | Your full net worth | "Do you have a car?" Yes or No (rent or own was already ✓) | one tap on the level |
| 8 Taxes | Your tax rate, What your next dollar is taxed at | how you file | "Answer it" opens Your tax view |
| 9 Your safety net | A full emergency fund sized to how steady your pay is | your lowest normal month of pay; your health cover (five chips) | "Answer it", and one tap on the level |
| 10 The finish line | An FI number built on your later spending, Barista FI with your own part-time pay, A Social Security estimate | "The latest you want work to be optional": Age 45, 50, 55, 60, 65, 70 | one tap on the level |

**Does a level's state agree with the facts?** Mostly yes. Level 3 was open while the card had no rate and no payment. I answered both through "Answer it" (15% to 25%, $250 a month) and the level turned to "Done ✓", the count went to 3 of 10, and "Next" moved to level 4. Level 5 showed the account split as known (Mara has one account line) and the tax question as open. Two places where the state and the facts part ways:

- Level 7, "A home and a car, and what is owed on them". One tap, "Do you have a car? Yes", and the level is "Done ✓" with "Unlocked: Your full net worth". Nobody asked what the car is worth or what is owed on it. Net worth on Home was $36,000 before and after.
- Level 10. Before the tap the level says "Your plan uses age 62 today. A tap here changes the age in your plan." That is fair warning. I tapped Age 65. The strip on top said "What this answer moved: 396 days closer to FI. Before Oct 2052. Now Sep 2051." Mara is 41, so Sep 2051 is age 66, after the "latest" age she just tapped. The level says "Done ✓" and nothing says the date is past the age. "Your two ages" then shows "Work optional at 65.8" and "The stop age in the plan 65, Guess".

**Does a tap change anything else I can see?** The age tap does, as the builder says: the stop age in the plan went from 62 to 65, the FI date moved 396 days, and "Your two ages" shows 65. The car tap and the health tap changed nothing else I could see. After a tap, the chips are gone: the level shows "✓ The latest age you want work to be optional" with no age, no way to change it and no undo. Age 62, the one I started with, is not among the chips, so it cannot be put back from here.

**Level 9, "Your lowest normal month of pay", Answer it.** It opened "Money coming in. Per month, after taxes. What actually lands in your account in a typical month. Tap the closest range." There is no range to tap and no number on the screen. The buttons are "Paid by the shift or the gig? Let the game do the math", "That's about right" and "I'll find it later". "I do not know what I would be agreeing to, and this asks about a typical month, not my lowest." `b1-answer-safety-390.png`

**Getting back.** From the summary after the debt questions, the way back to the levels is Back, six times: through question 4, 3, 2, 1, the Debt plan, then the levels. For the other levels one Back was enough. "Answer it" for level 8 opens the tax view scrolled part way down, so "How do you file?" is off the top of the screen. `b1-answer-taxes-390.png`

**The route card on Home ("You are here").** It says "Level 2 of 10. Next: What your debt costs" under the bar of eras, then "See the full map" with no space before it. The level line is plain text: a tap on it does nothing. After the age tap (levels 1, 2 and 10 done) it says "Level 3 of 10. Next: What your debt costs", which reads as "you are on level 3", while level 3 is the one not done. `b1-route-card-390.png`, `b1-route-card-1280.png`

### Row 2. Read my papers

**What I did, said and saw (Mara, 390, 1280, 1440).**

"I expect to be asked which paper, then to type a few lines." Yes: "A pay stub, A W-2, A tax return", then "From a PDF file" and "Or type the lines". The top line says "The file is read on this phone and never sent anywhere. Nothing is kept until you tap Keep." `b2-papers-open-390.png`

**A made-up pay stub, typed.** Gross pay $3,600, net pay $2,450, federal tax $400, Social Security $223.20, Medicare $52.20, state tax $180, plan at work $180, health $114.60. (3,600 - 400 - 223.20 - 52.20 - 180 - 180 - 114.60 = 2,450.)

The result came up with "Every 2 weeks" lit (the game's own guess of how often I am paid) and said "Lands, a month $5,308" and "Nothing here is far from your plan." My made-up stub is paid twice a month. I tapped "Twice a month" and the answer changed: "Your pay stub comes to about $4,900 a month. Your plan uses $5,200. That is $300 a month less than the plan uses. The rest of the plan stands on this number." `b2-stub-result-390-full.png`, `b2-stub-result-1280.png`

Hand sums, twice a month (24 pays):

| On screen | By hand | Agrees |
|---|---|---|
| Before taxes, a month $7,200 | 3,600 x 24 / 12 = 7,200 | yes |
| Lands, a month $4,900, 68% of the pay | 2,450 x 24 / 12 = 4,900; 2,450 / 3,600 = 68.1% | yes |
| A full year at this pay $86,400 | 3,600 x 24 = 86,400 | yes |
| Share that goes to taxes 24% | (400 + 223.20 + 52.20 + 180) / 3,600 = 855.40 / 3,600 = 23.8% | yes |
| Share into the plan at work 5% | 180 / 3,600 = 5% | yes |
| The gap, $300 a month less | 5,200 - 4,900 = 300, which is 5.8% (a gap shows over 5%) | yes |
| Every 2 weeks (26 pays): $5,308 a month | 2,450 x 26 / 12 = 5,308; 108 off the plan is 2%, so no gap | yes |

**Nothing kept until Keep.** True. After "Show what it says" the game's saved data had no stub number in it. I reloaded the page before Keep: the sheet was back at "Which paper" and nothing was kept.

**After Keep, where did the numbers go?** The button turns to "Kept ✓". The eight numbers, the pays in a year and the day are in the saved game. The plan does not change. When the sheet is opened again it shows "Kept in your game: A pay stub · 8 numbers, kept 2026-12-27", a "Remove" button, and "Numbers only. They are in your saved game, so a coach you share with can see them." It was still there after a reload. I could not open the kept paper to read its numbers again. And nothing else used them: "Your tax view" still asks "Pay before taxes, a year ... The top line of a pay stub, times the paychecks in a year", with nothing filled in, though the game has that stub. `b2-papers-reopened-390.png`

Two buttons do change the plan, and each is its own tap: "Use $4,900 a month as my take-home pay (now $5,200)" (take-home pay and the one line of money in went to $4,900; the sheet said "Recalculating. Your take-home pay went from $5,200 to $4,900 a month. My Money has the line, to change it back.") and "Use 32% as what comes off my pay before it lands". There is no undo button on either. `b2-stub-usetake-390.png`

**A made-up W-2, typed.** Box 1 $70,000, box 2 $7,000, box 5 $73,500, box 17 $3,000, box 12 code D $3,500. The screen: "Wages for the year $70,000. Held for federal tax 10% (7,000 / 70,000, yes). Into the plan at work $3,500, 5% of your pay (yes). State and local tax held $3,000." And: "Your tax papers show $70,000 in wages for the year. Your plan works from about $78,000 a year before taxes. They are $8,000 apart. A pay stub is the quick way to see which one is today's. The plan's number before taxes is a Guess until you answer the tax question." By hand: 5,200 x 12 / 0.8 = 78,000, and 78,000 - 70,000 = 8,000. Agrees. `b2-w2-result-390.png`

**Something shaped like an SSN.** The boxes are money boxes. I typed 000-00-0000 into "Box 1: wages" and tapped Show. The sheet said "Type box 1: wages first." It did not keep it or show it anywhere else. It also did not say that what I typed is not a number.

**A PDF.** The export has `/vendor/pdfjs`, so this copy can read one. I made two text PDFs with made-up numbers, each with a line "SSN: 000-00-0000".

- The pay stub PDF, with a column for this pay and a column for the year so far: "A pay stub: 8 numbers read from the file. Check them against the paper: a reader can miss a line." All eight were right, and all from the column for this pay. 000-00-0000 was not on the page, not in the lines that were read, and not in the saved game after Keep. `b2-stub-pdf-390.png`
- The W-2 PDF: "A W-2, 2026: 8 numbers read from the file", and the list under it shows five lines (boxes 1, 2, 5, 17 and 12 D), all right. The count says 8. `b2-w2-pdf-390.png`
- A file that is not a real PDF: "This file could not be opened here. You can type the lines below." Calm, with a next step. `b2-badpdf-390.png`
- With `/vendor/pdfjs` taken away from the host (answered "not found" for the test): the same line, "This file could not be opened here. You can type the lines below." No error. It does not say that the reader is missing, so a person would try the same file again. `b2-nopdfjs-390.png`
- The only requests while reading were the two reader files from this machine. The file went nowhere.

### Row 3. Start from one worry

**What I did, said and saw.** Three groups (Work 5, People 8, Money 13), Money open. "I expect a worry to open a few steps, and each step to open a tool." Not quite: a worry opens one screen with one main button ("Open: Your debt plan"), then "First steps, 0 of 4 ticked", and the steps are ticks only. A step does not open anything. Under them: "The steps are education, the same as in the SLAM web app. A tick changes no number of your plan." That is true: pay, spending and debts were the same after ticking. `b3-worry-debt-390.png`

The three I picked:

| Worry | The button | Where it lands | Fits |
|---|---|---|---|
| My debt feels out of control | Open: Your debt plan | The Debt plan, with the card on it | Yes |
| I lost my job | Open: If the pay stopped: what to use first | The card of row 5 | Yes |
| We fight about money | Open: Households together | "Money questions, FI dates and a shared home", with Mara and "Person 2" | Fair |

I opened the other 23 too. Back returned to the worry each time. The ones that did not fit, or opened on the wrong part:

- "I might lose my job" opens the Stress test: "104 of 104 market histories: your money lasts to age 90." That is about markets after work stops. The steps under the worry are about months of cash, which is the card "If the pay stopped".
- "A baby is on the way" opens Life event blocks, with "Buy a home" on top. The kid block is further down.
- "Someone close to me has debt" opens "A new loan, question 1 of 4: What would this loan pay for?"
- "Someone close to me died" and "A breakup or divorce" both open Hard moments with the first tab ("Untangle") lit. The tab "A death" is there and is not the one lit.
- "I am getting married" opens Estate and marriage on "Estate basics". The tab "Married or partners?" is there and is not lit.
- "My pay is uneven" opens the Money calendar. Step 1 says "Use your lowest usual month as your pay here"; the calendar has no place for that.

**Are ticks kept after a reload?** For one worry, yes. I ticked one step on "I lost my job", waited, and reloaded: the sheet opened on that worry with "1 of 4 ticked". But the game keeps the ticks of one worry only. I ticked two steps on the debt worry, tapped "Something else is on my mind", looked at "I want to buy a home" without ticking anything, and went back to the debt worry: "0 of 4 ticked". Picking the same worry again keeps them; picking any other one erases them, with no word. `b3-ticks-390.png`, `b3-after-reload-390.png`

### Row 4. Benefits and health, tab "A raise"

**What I did, said and saw.** The Menu row opens the sheet with "A raise" lit. For Mara it said "Where you stand at $78,000 a year" and "At this pay you are over each line on this tab, so a raise changes no benefit here." "I want to try a New York family of three. Where do I say that?" The tab asks for children at home, rent and utilities. The state, the people in the tax household, the adults and the pay are on the Coverage tab. The raise tab has one line that names that tab for health coverage; it does not say that the state and the pay are set there. `b4-raise-open-390.png`, `b4-coverage-390-full.png`

**A New York family of three (one adult, two children), $30,000 a year, rent $1,200, utilities $100, a $10,000 raise.**

Where you stand: food help about $503 a month ("New York: 150% of the line for a household with earnings: $3,415 a month before tax. You are at $2,500."); the EITC about $7,838 a year ("New York adds 30% of the federal amount"); child care help, "your share: about $0.50 a week"; children's coverage "Medicaid, free"; the adult on Medicaid. Then "What you get now: tap each one you get today. A raise counts only what you tapped." With nothing tapped it says so: "Nothing is tapped under What you get now, so no benefit is counted yet." I tapped food help, the health coverage, children's coverage and the EITC. `b4-raise-ny-tapped-390.png`, `b4-raise-ny-1280.png`

| On screen | By hand, from the numbers shown | Agrees |
|---|---|---|
| After tax $7,495, "$2,505 goes to tax" | 10,000 - 2,505 = 7,495 | yes |
| Benefits change -$5,138, "3 lines move" | SNAP 2,400 + EITC 2,738 + Medicaid to the Essential Plan (free) 0 = 5,138 | yes |
| You keep $2,357 | 7,495 - 5,138 = 2,357 | yes |
| The tax, $2,505 | federal 12% of 10,000 = 1,200; Social Security and Medicare 7.65% = 765; that leaves 540 for New York, 5.4% | adds up, as a single filer (see below) |
| The EITC drops by $2,738 | 10,000 x 21.06% (the federal rate for two children) = 2,106; x 1.30 for New York = 2,738 | yes |
| SNAP drops by $2,400 a year | 10,000 / 12 = 833 a month more pay; 80% of it counts = 667; the benefit falls 30% of that = 200 a month; x 12 = 2,400 | yes |
| The lines: $3,415 a month; Medicaid to $37,702; Essential Plan to $54,640; credit to $109,280 | poverty line for 3 is 27,320: x 1.5 / 12 = 3,415; x 1.38 = 37,702; x 2 = 54,640; x 4 = 109,280 | yes |
| A $5,000 raise: after tax $3,748, tax $1,253, keep $1,179 | 1,200 + 1,369 = 2,569; 3,748 - 2,569 = 1,179. But 3,748 + 1,253 = 5,001 | yes, a dollar of rounding |

Two things about the tax:

- The tab asks "Do you live in New York City?" I tapped Yes, then No. The tax on the raise was $2,505 both times. The tax view (row 6) counts New York City tax. By the city's rates, on New York taxable income going from $22,000 to $32,000: 3,000 x 3.762% + 7,000 x 3.819% = 113 + 267 = about $380 a year. So for a New York City family "After tax" is about $380 too high and "You keep" would be about $1,977, not $2,357. Show the math names federal tax, Social Security and Medicare and "your state where the game has its table". It does not say the city is left out.
- The sums match a single filer (12% on the raise). One adult with two children would file as head of household, where this raise sits in the 10% bracket: $200 less tax. The tab does not ask how I file and does not say which way it counts.

**A single person in Texas, $20,000 a year, rent $900, utilities $100, a $10,000 raise.** Food help about $103 a month ("The federal 130% line (many states lift it; the state's own page has its line): $1,729 a month before tax. You are at $1,667."); no EITC; a marketplace plan with the premium credit. I tapped food help and the health coverage. `b4-raise-tx-390.png`

| On screen | By hand | Agrees |
|---|---|---|
| After tax $8,205, "$1,795 goes to tax" | taxable pay goes from 3,900 to 13,900 (standard deduction 16,100): 8,500 at 10% = 850, 1,500 at 12% = 180; Social Security and Medicare 765; Texas has no income tax. 850 + 180 + 765 = 1,795 | yes |
| SNAP ends: $1,236 a year | 103 x 12 = 1,236; $30,000 is $2,500 a month, over the $1,729 line | yes |
| Health coverage costs $1,425 more a year | Coverage tab: the plan costs about $430 at $20,000; 430 + 1,425 = 1,855, the same $1,855 the tab gives for "another state" at $30,000 | yes |
| You keep $5,544 | 8,205 - 1,236 - 1,425 = 5,544 | yes |

A Texas family of three at $30,000: the tax was $1,965 (12% + 7.65%), SNAP ends ($273 x 12 = $3,276), the EITC drops $2,106, keep $2,653 (8,035 - 3,276 - 2,106 = 2,653, yes). `b4-raise-tx-family-390.png`

**Are the limits said?**

- New York only parts: yes, in plain view. In Texas: "Child care help: not on file for your state. Each state has its own line. New York's is the one on file." The same for children's coverage. Food help in another state says it uses the federal line and that many states lift it.
- The tax engine: said, inside Show the math ("The tax is the game's own: federal income tax, Social Security and Medicare, and your state where the game has its table").
- No Child Tax Credit: said, inside Show the math ("The Child Tax Credit is not counted: it fades slowly and never ends at once").
- Not said: no city tax (while the tab asks about New York City), and which filing status the tax uses.

### Row 5. If the pay stopped: what to use first

**What I did, said and saw.** The card: "Your own money, in the order people reach for it, and how long each part lasts." Two chips, "Spending as now" and "Just the basics". Then "Before anything that costs extra: 2.8 months. You would need $4,300 a month." Then the order: "1. Checking · $4,000, under a month, gone by month 1" and "2. Savings and cash set aside · $8,000, 1.9 months, gone by month 3". Then "the ones that cost extra": a credit card, and "Retirement money · $30,000" with the 10% penalty in one line. Then "With unemployment pay and help from family: Nothing is counted yet. Tap your own numbers below. The amount of unemployment pay is different in each state, so the game does not guess it." Good: it does not guess. `b5-ladder-open-390-full.png`

I tapped unemployment pay $1,500 and help from family $500. The card: "Your cash lasts 4.7 months. The gap is $2,550 a month, paid from $12,000 of cash. Money in each month: unemployment pay $1,500 + help from family $250 (50% of $500 is counted) = $1,750." So my $500 is counted as $250, and the card says so. `b5-ladder-help-390-full.png`, `b5-ladder-help-1280.png`

Hand sums:

| On screen | By hand | Agrees |
|---|---|---|
| 2.8 months before help | 12,000 / 4,300 = 2.79 | yes |
| Checking: under a month | 4,000 / 4,300 = 0.93 | yes |
| Savings: 1.9 months, gone by month 3 | 8,000 / 4,300 = 1.86; 0.93 + 1.86 = 2.79 | yes |
| The gap $2,550 | 4,300 - (1,500 + 250) = 2,550 | yes |
| Cash lasts 4.7 months | 12,000 / 2,550 = 4.71 | yes |
| Just the basics: 3.3 months; with help 6.5 months, gap $1,850 | 12,000 / 3,600 = 3.33; 3,600 - 1,750 = 1,850; 12,000 / 1,850 = 6.49 | yes |
| Tripwire "3 months of cash left: $10,800, about month 1" | (12,000 - 10,800) / 2,550 = 0.47 | yes |
| Tripwire "2 months of cash left: $7,200, about month 2" | (12,000 - 7,200) / 2,550 = 1.88 | yes |
| Tripwire "1 month of cash left: $3,600, about month 4" | (12,000 - 3,600) / 2,550 = 3.29, in the fourth month | yes |

**The three tripwires.** They are on the card, each with "No plan B picked yet." and one button, "Pick what you would do at each one", which opens Break in case of emergency on its Tripwires tab (three choices at each level). The levels are months of basic costs ($3,600 a month), while the card above them is on "Spending as now" ($4,300 a month). So the card says $12,000 is "2.8 months", and right under it "3 months of cash left: $10,800". Less money, more months. The reason is one line inside Show the math.

**Does it agree with "Break in case of emergency"?** Yes, with the same taps: "Your cash lasts 4.7 months at a gap of $2,550 a month", "Short after 6 months $3,300, the dip costs $15,300" (2,550 x 6 = 15,300; 15,300 - 12,000 = 3,300), and the same three tripwire months. The unemployment and family taps are the same answers on both sheets. The fire drill "Your pay stops tomorrow" shows "3.3 months" on its row (the basics number) and explains both inside: "Spending as you do now, your cash lasts 2.8 months. Cut to the basics ... 3.3 months."

### Row 6. Your tax view: city income tax

**What I did, said and saw.** Single, $80,000 before taxes, New York, no pre-tax money. Before the city: "Average rate 15.6%, federal plus state, of all your pay" and "Take-home from these numbers: $5,116 a month. State tax in it: $3,723 a year." The city question: "Does your city tax your pay? No city tax / New York City / Another city. Most cities do not. New York City does, and so do some cities in Ohio, Pennsylvania, Michigan and a few other states." `b6-tax-ny-nocity-390-full.png`

**New York City.** "Average rate 18.9%, federal, state and city, of all your pay" and "Take-home from these numbers: $4,893 a month. State tax in it: $3,723 a year. City tax in it: $2,666 a year." Show the math: "City tax (New York City): each slice of New York taxable income, $72,000, times the rate of the city's bracket = $2,666. Source of the city's brackets: NYC resident income tax, on NY taxable income. Rates and the single and joint cutoffs match several tax sites (checked Nov 4 2026); not yet checked against NYC Finance or the law itself." `b6-tax-nyc-390-full.png`, `b6-tax-nyc-1280.png`

The math names the rule and gives no rate and no cutoff, so it cannot be redone from the screen alone. With the city's published rates for a single person:

| Slice of $72,000 | Rate | Tax |
|---|---|---|
| the first 12,000 | 3.078% | 369.36 |
| 12,000 to 25,000 (13,000) | 3.762% | 489.06 |
| 25,000 to 50,000 (25,000) | 3.819% | 954.75 |
| 50,000 to 72,000 (22,000) | 3.876% | 852.72 |
| Sum | | **2,665.89**, the screen says $2,666 |

The rest, by hand: taxable income 80,000 - 16,100 = 63,900 (screen the same). Federal: 12,400 x 10% + 38,000 x 12% + 13,500 x 22% = 1,240 + 4,560 + 2,970 = 8,770 (screen $8,770). Room left in the bracket: 105,700 - 63,900 = 41,800 (screen the same). New York at its 2026 rates on 72,000: 8,500 x 3.9% + 3,200 x 4.4% + 2,200 x 5.15% + 58,100 x 5.4% = 331.50 + 140.80 + 113.30 + 3,137.40 = 3,723 (screen $3,723). Social Security and Medicare: 80,000 x 7.65% = 6,120. Take-home with the city: (80,000 - 8,770 - 3,723 - 2,666 - 6,120) / 12 = 58,721 / 12 = 4,893 (screen $4,893). Average rate: (8,770 + 3,723 + 2,666) / 80,000 = 18.95%, shown as 18.9%.

With $500 a month pre-tax: New York taxable income 66,000, city tax 369.36 + 489.06 + 954.75 + 16,000 x 3.876% = 2,433 (screen $2,433); take-home $4,550 (by hand 54,598 / 12 = 4,550).

**Another city, with my own rate.** Ohio, "Another city". Seven chips: 0.5%, 1%, 1.5%, 2%, 2.5%, 3%, 3.75%. Until I tap one: "The game has no rate on file for your city, so it guesses none" and "City tax: tap your city's rate above, and it is counted." I tapped 2.5%. Show the math: "City tax: your own rate, 2.5%, x pay before taxes, $80,000 = $2,000. The simple way: most city wage taxes are on pay, with no deduction. Your city's own form is the last word." There is no box to type a rate that is not one of the seven. `b6-tax-owncity-390-full.png`

**Do take-home pay and the average rate move by the same amount?** Yes, both times.

| | Take-home a month | Average rate | City tax a year |
|---|---|---|---|
| New York, no city | $5,116 | 15.6% | |
| New York City | $4,893 | 18.9% | $2,666 |
| The move | $223 a month, $2,666 a year | 3.3 points; 2,666 / 80,000 = 3.33% | the same $2,666 |
| Ohio, no city | $5,308 | 12.7% | |
| Ohio, my rate 2.5% | $5,141 | 15.2% | $2,000 |
| The move | $167 a month, $2,000 a year | 2.5 points; 2,000 / 80,000 = 2.5% | the same $2,000 |

Seen on the way: with Ohio and "New York City" both tapped, the line reads "City tax: not counted yet." with no reason. After the tax view had $80,000 as pay before taxes, the tab "A raise" opened with "Where you stand at $82,000 a year" (it said $78,000 before the tax view was used). And the tax view shows "Take-home from these numbers: $4,550 a month" next to a plan that uses $5,200, with no word about the $650.

## Findings

Screen, width, what I saw, screenshot. The numbers run on from one rank to the next.

### Blocker

1. **Start from one worry, all widths.** The game keeps the ticks of one worry only. I ticked two of four steps on "My debt feels out of control", looked at another worry without ticking anything, and came back: "0 of 4 ticked". Nothing warns before the ticks go. By QA.md this is lost data. What is lost is tick marks, not a money number. `b3-ticks-390.png`, `b3-after-reload-390.png`
2. **Benefits and health, tab "A raise", all widths.** The tab asks "Do you live in New York City?" and the tax on the raise is the same with Yes and with No ($2,505 on a $10,000 raise at $30,000). The tax view counts New York City tax; by the city's rates it is about $380 a year on that raise. So "After tax $7,495" and "You keep $2,357" are about $380 too high for a New York City family, and Show the math does not say the city is left out. `b4-raise-ny-tapped-390.png`, `b6-tax-nyc-390-full.png`

### Major

3. **Your level, 390 and 1280.** After a one-tap answer the chips are gone. The level shows "✓ The latest age you want work to be optional" with no age, no way to change it and no undo. The tap changed the plan (62 to 65), and 62 is not one of the chips. The same for the car tap and the health tap. `b1-finish-after-390.png`, `b1-levels-after-age-1280.png`
4. **Your level, level 7, 390.** "A home and a car, and what is owed on them" is "Done ✓" with "Unlocked: Your full net worth" after one tap, "Do you have a car? Yes". No value and no loan were asked, and net worth did not move. `b1-levels-after-taps-390-full.png`
5. **Your level, level 9, "Your lowest normal month of pay", Answer it, 390.** It opens a question about a typical month, says "Tap the closest range" with no range to tap and no number in view, and offers "That's about right". `b1-answer-safety-390.png`
6. **Your level, level 10, 390.** I tapped "latest age 65". The strip says "Now Sep 2051", which is age 66 for a person of 41. The level says "Done ✓" and nothing says the date is after the age. Moving the age later made the date "396 days closer", with no reason. `b1-finish-after-390.png`
7. **Your level, the way back from "Answer it" for the debt level, 390.** Six Back taps, back through each question already answered. No "Back to Your level". (The Career tab has such a button since sitting 1.) `b1-levels-after-owe-390.png`
8. **Read my papers, after Keep, 390.** The kept numbers are used nowhere I could find. The tax view still asks for "the top line of a pay stub, times the paychecks in a year". The kept paper cannot be opened again to read. The sheet does not say what Keep is for. `b2-papers-reopened-390.png`
9. **Read my papers, a pay stub, all widths.** The first answer is worked out at the game's guess of how often I am paid ("Every 2 weeks"), before I say. For a stub paid twice a month it showed "Lands, a month $5,308" and "Nothing here is far from your plan", where the truth was $4,900 and a $300 gap. The PDF said the pay period was the 1st to the 15th. `b2-stub-pdf-390.png`, `b2-stub-result-390-full.png`
10. **Start from one worry: the tool does not fit, 390.** "I might lose my job" opens the Stress test of market histories. "A baby is on the way" opens on "Buy a home". "Someone close to me has debt" opens "A new loan, question 1 of 4". "Someone close to me died" and "A breakup or divorce" open Hard moments on the first tab, not on their own. "I am getting married" opens "Estate basics", not "Married or partners?". `b3-tool-loss-390.png`, `b3-tool-baby-390.png`, `b3-tool-split-390.png`, `b3-tool-marrying-390.png`
11. **Tab "A raise": where the state, the people and the pay are, all widths.** They are asked on the Coverage tab. The raise tab does not show them and has no line that says where to change them. For Texas the word Texas is nowhere on the raise tab. `b4-raise-open-390-full.png`, `b4-raise-tx-390-full.png`
12. **Tab "A raise": how the tax counts a parent, all widths.** One adult with two children is taxed as a single filer (12% on the raise). As head of household it would be 10%, $200 less on $10,000. The tab does not ask and does not say. `b4-raise-ny-tapped-390.png`, `b4-raise-tx-family-390.png`
13. **If the pay stopped: two sizes of a month on one card, all widths.** On "Spending as now" the card says $12,000 is "2.8 months" ($4,300 a month), and the tripwire under it says "3 months of cash left: $10,800" ($3,600 a month). The reason is inside Show the math only. `b5-ladder-help-390-full.png`
14. **If the pay stopped: finding it.** The Menu row with those words opens "Break in case of emergency", which has no link to the card. The card is the seventh row inside Fire drills, the last row of its group. "laid off", "lost my job", "unemployment" and "job loss" find nothing in Find a tool. `b5-drills-open-390.png`, `b5-transit-open-390.png`
15. **Pay before taxes has two values, 390.** After I tapped $80,000 in the tax view, the tab "A raise" said "Where you stand at $82,000 a year" (it was $78,000 before). The tax view shows "Take-home from these numbers: $4,550 a month" next to a plan that uses $5,200 and says nothing about it, while Read my papers flags a gap over 5%. `b6-tax-nyc-390-full.png`
16. **Plan report and Home, 390 (Kai).** The report says "The cushion is not full (Cushion, $16,200 to go)". Home says "Your next dollar: the full cushion, $15,600 to go." Two amounts for one gap. `a-fire-report-390-full.png`, `recon-home-390.png`
17. **Your tax view, New York City, Show the math, all widths.** The math says "each slice ... times the rate of the city's bracket = $2,666" and shows no rate and no cutoff, so the number cannot be checked from the screen. (With the city's published rates it comes to $2,665.89.) The same is true of the federal and the state line. `b6-tax-nyc-390-full.png`

### Minor

18. **PDF of the plan report.** With background graphics on, a black band prints around each white page. The years table is cut after three rows. `a-pdf1280-bgon-1.png`
19. **One plan, two phones, the person who leaves, 390.** No line says that leaving worked; the sheet goes straight to "Share Our home with one more person". `a-duo-17-sam-left-390.png`
20. **Home, the note from the other phone, 390 and 1280.** Plain words and a "See" button with no box, between two cards. `a-duo-06-alex-home-note-1280.png`
21. **A used link in the sample game, 390.** The invite still says "You were invited to a shared plan" with "Join the plan"; the reason comes after the tap. `a-duo-09-usedlink-sample-390.png`
22. **Side by side, "no date yet", 390.** The certificate gets the sentence about "months of lower pay", which it does not have. `a-side-cols-390-full.png`
23. **Your level, the word "Open".** It is the state of a level (not done), in a pill that looks like a button named Open. `b1-levels-open-390.png`
24. **Your level, the unlocks.** They are names in plain text ("Lean FI", "Barista FI with your own part-time pay", "Your tax buckets"). Nothing opens them and the two FI words have no plain meaning here. `b1-level-where-390.png`
25. **Your level, the strip "What this answer moved".** It stays on top of the sheet through later taps, so after the car tap it still reads "396 days closer to FI". `b1-levels-after-taps-390-full.png`
26. **Your level, "Answer it" for Taxes and for debts, 390.** The sheet opens scrolled part way down; the question asked for is off the top. `b1-answer-taxes-390.png`
27. **The route card on Home, 390 and 1280.** The level line is not a tap. It runs into "See the full map" with no space. "Level 3 of 10. Next: What your debt costs" when the done ones are 1, 2 and 10. `b1-route-card-390.png`
28. **Your two ages.** The age I tapped on the level shows as "65, Guess".
29. **Read my papers, a W-2 from a PDF, 390.** "8 numbers read from the file" over a list of five lines. `b2-w2-pdf-390.png`
30. **Read my papers, a file that will not open.** The same line for a broken file and for a host with no PDF reader. The second one will never work, and the line does not say so. `b2-nopdfjs-390.png`
31. **Read my papers, a typed thing that is not a number.** 000-00-0000 in the wages box gives "Type box 1: wages first." It is not shown or kept anywhere. It does not say that it is not a number. `b2-w2-ssn-typed-390.png`
32. **Read my papers, the two "Use" buttons.** No undo button; the way back is a sentence ("My Money has the line, to change it back"). The two buttons run together in the page text. "kept 2026-12-27" where the report writes "Dec 26 2026". `b2-stub-usetake-390.png`
33. **Read my papers, finding it.** Last of 26 rows in My money. "w2", "paystub" and "upload" find nothing.
34. **Start from one worry, the steps.** A step that names a tool does not open it ("Try the history stress test at that age", "Add a child to your lifetime plan"). "This app works for them too" says app. "worried" finds nothing. `b3-worry-debt-390.png`
35. **Tab "A raise", looks, 390.** The third tile ("You keep") sits alone on a second row. A short dash stands in for "no value" in two top tiles. `b4-raise-ny-tapped-390.png`
36. **Tab "A raise", a $5,000 raise.** "After tax $3,748" and "$1,253 goes to tax" add to $5,001.
37. **Every Show the math on these rows.** Ends with "Assumes 7% growth a year and 4% taken out a year." on screens that use neither (the levels, the papers, a raise, the pay stopped card, the tax view, Your apps). `b4-raise-ny-1280.png`
38. **If the pay stopped, the foot of the card.** Two folded rows, both named "Show the math". `b5-ladder-help-390.png`
39. **If the pay stopped, words.** "Your cash lasts · Guess" after I tapped my own numbers. In the drill: "Your rep", and "You are going to be okay", which is a promise. In Break in case of emergency: "DRAFTT needs", "FAT: food, accommodation, transportation", "The Rule of 5", and "Cash: $12,000 (with severance)" when severance is None. `b5-transit-open-390-full.png`
40. **Your tax view, another city.** Seven rates to tap and no box to type one (a city at 2.4% or 1.25% cannot be entered). With Ohio and New York City both tapped: "City tax: not counted yet." with no reason. `b6-tax-owncity-390-full.png`
41. **Your tax view, builder's notes in plain view.** "Retirement engine by [a first name], MIT license." under the answer; three web addresses and "not yet checked against NYC Finance or the law itself" in the math. The last one is honest, and a player cannot do anything with it. `b6-tax-nyc-390-full.png`

## QA table (the 12 categories of QA.md)

A cell is "pass" or the finding number with its rank. B = blocker, M = major, m = minor. Fast was judged by eye: no screen made me wait. Coachable is for the owner to sign off; the cell says what I saw.

| Screen | Works | Right | One answer | Looks | Obvious | Findable | Easy | Words | Tells | Fits | Fast | Coachable |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Menu and Find a tool | pass | pass | pass | pass | pass | M 14, m 33, m 34 | pass | pass | pass | pass | pass | pass |
| FIRE dashboard, summary, report | pass | pass (hand sums of sitting 1 still agree) | M 16 | pass | pass | pass | pass | pass | pass | pass | pass | pass |
| Plan report on paper | pass | pass | pass | m 18 | pass | pass | pass | pass | pass | m 18 | pass | pass |
| One plan, two phones | pass | pass | pass | pass | pass | pass | pass | pass | m 19, m 21 | pass | pass | pass |
| Home: the note from the other phone | pass | pass | pass | m 20 | pass | pass | pass | pass | pass | pass | pass | pass |
| Career: Side by side | pass | pass | pass | pass | pass | pass | pass | m 22 | pass | pass | pass | pass |
| Your apps | pass | pass | pass | pass | pass | pass | pass | m 37 | pass | pass | pass | pass |
| Your level | M 3 (no undo) | M 4 | M 6 | pass | m 23 | pass | M 7 | m 24 | M 3, M 5, m 25 | m 26 | pass | M 4, M 6 |
| Home: the route card | m 27 | pass | m 27 | m 27 | m 27 | pass | pass | m 27 | pass | pass | pass | pass |
| Read my papers | M 8 | M 9 (hand sums agree once the pay period is right) | m 29 | pass | M 8 | m 33 | pass | m 32 | m 30, m 31, m 32 | pass | pass | M 8, M 9 |
| Start from one worry | B 1 | pass | pass | pass | M 10 | pass | pass | m 34 | B 1 | pass | pass | M 10 |
| Benefits and health: A raise | pass | B 2, M 12, m 36 | M 15 | m 35 | M 11 | pass | M 11 | m 37 | pass | pass | pass | B 2 |
| If the pay stopped | pass | pass (hand sums agree) | M 13 | m 38 | pass | M 14 | pass | m 39 | pass | pass | pass | M 13 |
| Break in case of emergency, the drill | pass | pass | pass | pass | pass | pass | pass | m 39 | pass | pass | pass | pass |
| Your tax view: city tax | m 40 | pass (hand sums agree) | M 15 | pass | pass | pass | m 40 | m 41 | m 40 | pass | pass | M 17 |

## What I could not test

- Real sign-up, sign-in and email, and the real database and its doors: stand-ins only. The live site stays in the "not switched on" state for two phones until its migrations run.
- A player made by the game's own 14 pages of first questions. The made-up players were placed in the game in the shape of the game's sample player. Two things in this report could come from that shape and are worth one look by the builder: "Whether you rent or own your home ✓" on level 7 for a person who never said, and the "Money coming in" question with no ranges (finding 5).
- Freedom date "no date yet" on all three paths of Side by side: the reason is shown now, and I could not check by hand that the plan truly reaches no date.
- The New York state tax on the raise tab (5.4% on the raise) and the food help amounts ($503, $103, $273 a month): taken as shown. The changes were redone by hand, the starting amounts were not.
- A tax return in Read my papers (only a pay stub and a W-2 were tried), a scan or a photo, and a real payroll PDF. The two PDFs were made for the test, with plain text.
- The real print dialog, the real clipboard and the phone's share sheet.
- The light look, the keyboard and tab order, a screen reader, and contrast by measure.
- The game's own 20-second check between two phones was seen to work (11 and 15 seconds); a phone asleep or in the background was not tried.
- Home's "Free to spend $1,500" did not move when take-home pay went from $5,200 to $4,900 through Read my papers. I could not tell from the screen what the number is made of, so it is a question, not a finding.

## Fixes

Made in sitting 3 of the build, Dec 27 2026. One line per finding. "Listed" means it is not changed yet.

1. Fixed. Ticks are kept per worry (`c.x.worry.by`); an older save keeps its ticks. Tested: tick two on one worry, open another, come back, two are ticked.
2. Fixed. The tax on the raise counts New York City's tax when the answer is yes, through the tax view's own function (`ctStateTax`). Show the math names the city tax, or says none is counted. Tested: city yes keeps less than city no by the city tax on the raise.
3. Fixed. The chips stay in view with the answer lit, and a tap changes it (a second tap on the answer takes it away). The plan's own age is one of the chips and is the one lit. Another age asks first: "This changes when your plan stops work, from 62 to 65", with "Change my plan to 65" and "Keep 62". After a change, "Put 62 back" is one tap.
4. Fixed. With "Yes" for a car the level stays open and asks what the car is worth and what is owed on it (ranges). Done shows "Your full net worth" with its parts: the game's net worth, the home less its loan, the car less its loan. The game's own net worth on the other screens does not change, and the level says so.
5. Fixed. "Answer it" opens "Money in, in a low month" with its ranges.
6. Fixed. When the money gets there after the age tapped, the level says the age the money gets there, how long after, and that the two are different things (when the plan stops work, and when the money is there), with a button to Your two ages. It also says a new stop age moves the date, because the amount needed depends on it.
7. Fixed. A screen opened from a level has "Back to Your level": one tap, over every question passed.
8. Fixed. Before Keep, a line says what Keep does. After Keep, a note says where the numbers went, with "Open Your tax view". The tax view starts from the kept stub's top line times its pays in a year and says so. A kept paper has "Open" to read it again.
9. Fixed. A pay stub asks "First: how often are you paid?" and shows no result, no gap and no Keep before the tap. No rhythm is assumed.
10. Fixed. Each worry opens its own place: job loss opens If the pay stopped; getting married opens "Married or partners?"; a breakup, a debt of someone close and a death open their own part of Hard moments; a baby opens the child question of the life plan.
11. Fixed. The raise tab has a card "This tab counts": state, people in the home, pay before taxes, taxed as, with buttons to change them where they are asked.
12. Fixed. The tab says how the household is taxed. It follows the filing answer of the tax view (head of household when the game knows it), else it says "a single filer" and where to set it.
13. Fixed. A tripwire is named for what it counts ("Cash for 3 months of the basics"). When the card counts spending as now, a line on the card gives both sizes of a month and the same cash in each.
14. Fixed. The card has its own Menu row next to Break in case of emergency, which has a button to the card. "laid off", "lost my job", "unemployment" and "job loss" find both.
15. Fixed. Pay before taxes is one fact: the raise tab reads the tax view's number. The tax view shows a tile when its take-home pay and the plan's are more than 5% apart, with both numbers.
16. Fixed. One function gives the gap to the full emergency fund (`nxaCushionGap`). Home's line gave the gap after this month's money; it gives the gap today now, the same as the report.
17. Fixed. Show the math lists each slice with its rate and its cutoffs, for the city and for the federal line, and the New York standard deduction. The state line is listed: its slices are not on the screen yet.
18. Fixed. The paper is white with background graphics on (the screen's dark scheme was painting the margin). The years table runs over the page break with its header on both pages.
19. Listed. No line says that leaving worked.
20. Listed. The Home note is plain words with a button.
21. Listed. A used link gives its reason after the tap.
22. Fixed. The sentence no longer names months of lower pay.
23. Listed. "Open" as the state of a level.
24. Listed. The unlocks are names, not taps.
25. Listed. The strip "What this answer moved" stays through later taps.
26. Listed. Two sheets open scrolled part way down.
27. Partly. The line reads "3 of 10 levels done. Next: ..." and has a space before "See the full map". The whole card is still the tap.
28. Listed. Your two ages shows the stop age as a Guess.
29. Fixed. The count is of the lines the list shows.
30. Listed. One line for a broken file and for a host with no PDF reader.
31. Fixed. Text that is not an amount gets its own line: it is not an amount, and it is not kept.
32. Partly. The kept day reads "Dec 27 2026". Listed: an undo button for the two Use taps.
33. Partly. "w2", "paystub" and "upload" find it. Listed: its place in the menu.
34. Partly. "worried" finds it. Listed: a step that names a tool does not open it; "This app" is the web app's wording, kept as it is there.
35. Listed. The third tile alone on a second row at 390.
36. Fixed. The two amounts on the tile add to the raise.
37. Fixed. The line about growth is left out on the levels, the papers, the raise and coverage tabs, the pay stopped card, the worries, the tax view and Your apps.
38. Fixed. The lower one is "Show the math of the order".
39. Partly. "(with severance)" shows only with severance. A Guess that comes from My Money says so. "You are going to be okay" is gone. Listed: "Your rep", "DRAFTT", "FAT", "The Rule of 5".
40. Partly. Ohio with New York City says why: the city's tax is for people whose state is New York. Listed: a box to type another city's rate.
41. Listed. The builder's notes under the answer and in the math.

The tester's question, Home's "Free to spend": not a fault. Free to spend is the part of the plan's spending that is not bills. When take-home pay drops and spending stays, what goes to goals drops, and Free to spend stays until pay is under spending.
