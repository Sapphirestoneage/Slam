# SLAM the Game: usability sitting 1 (five new rows)

A think-aloud sitting in the style of Steve Krug. The tester did not build the game and changed no code.

- What was tested: the game at commit `08d870ef` (branch beta), exported to a scratch folder and served on this machine, port 8821.
- Browser: Chromium through Playwright, at 390 by 844 and 1280 by 800, deviceScaleFactor 1.
- The database: a stand-in that lives in the test process (the one in `tools/game_duo_walk.cjs`). Every request to a host that is not this machine was stopped. Two hosts were asked for and stopped: the font host and the live database host. Nothing reached the live database.
- The player: a made-up one (Kai, 30, take-home $4,200 a month, spending $3,600, $20,000 invested, a $9,000 card, $5,400 in checking). For two phones: two made-up people, Alex (shares the plan "Our home") and Sam (joins).
- Screenshots: `/tmp/claude-0/s/858274643774/scratchpad/gametest/shots/` (143 files). The names below are files in that folder.
- A tap inside 450 ms of a screen change is dropped by the game on purpose. The script waits about one second before each tap, as a person would.

## Counts

| Rank | Count |
|---|---|
| Blocker | 1 |
| Major | 21 |
| Minor | 17 |

On every screen of the five rows, at both widths: no console error from the game, no sideways scroll, no red, no em dash, no "undefined", "NaN" or "null" on screen. The words good, bad, wrong, behind and fail were not on these screens. The word "should" is on one (Your apps, finding 32).

## Finding each row from the menus

| Row | Path | Taps | Wrong turns and hesitations |
|---|---|---|---|
| 1 and 2. One plan, two phones | Menu, People and home, One plan, two phones | 3 | None by the menu. It is row 9 of the group, below the fold at 390. Also 2 taps from the list of people (the name at the top, then the last row) and 2 taps from Me (under "Your people"). |
| 3. FIRE dashboard and reports | Menu, Plans and what-ifs, first row | 3 | None. |
| 4. Side by side | Menu, Plans and what-ifs, Career and education (row 14 of 18), tab Side by side | 4 | One wrong turn: the sheet opens on the Launch window content with no tab lit (finding 14). |
| 5. Your apps: fees and payouts | Menu, Tools and calculators, row 14 of 34 | 3, plus two screens of scrolling | "I earn money from an app, so I look in My money first." It is not there. In Tools and calculators the row is 1,704 px down at 390. |

"Find a tool" in the Menu (what I typed, and if the row came up):

| Row | Found with | Not found with |
|---|---|---|
| One plan, two phones | two phones | partner, spouse, couple, invite, share (share gives three other tools) |
| FIRE dashboard and reports | FIRE, report, print, summary | pdf |
| Career and education | degree | college, compare, side by side (side by side gives five other tools) |
| Your apps | apps, fees, payout | uber, doordash, etsy; gig gives "Working for yourself", and Your apps is two more taps inside it (More, Your apps) |

## Rows 1 and 2. One plan, two phones

### What I did, said and saw

**Before sharing (Alex, 390).** "I expect it to tell me what the other person will see." It does: three numbered lines, then "The other person sees everything in Our home: each number, list and note. Other people in your game stay yours." That is clear, and it is above the button. The name box is filled in with "Alex" from the email. One primary button: "Share Our home with one more person". (`duo-02-alex-solo-390.png`, `duo-31-alex-solo-1280.png`)

**Share.** One tap. The sheet becomes "Our home is a shared plan. Both phones have the same plan. Checked just now.", my name with "(you)", the invite link with "It works one time, for 7 days", and "Copy the link" (it turns to "Copied ✓"). 135 parts of the plan were in the stand-in database. The link carries a code and no money number. (`duo-03-alex-link-390.png`)

**Sam opens the link with no account (390).** First thing Sam sees: "Create your account", and in a box "You were invited to a shared plan. Make your own account, or sign in, and the plan opens." Good. Under it: the game saves to the account and a person named by first name only "can see it to support you". Sam does not know who that is. (`duo-04-sam-noaccount-390.png`)

**Sam signed in.** The invite opens by itself: "You were invited to a shared plan. It comes into your game as one more person. You both see and change it. Your other people in this game stay yours." Name box "Sam". "Join the plan" and "Not now". Clear. (`duo-05-sam-invited-390.png`)

**Sam joins.** "I expect to see the plan." The top half of the sheet is a strip "What this answer moved: Net worth +$16,200, Before -$5,200, Now $11,000, 1,309 days closer to FI, Months of cushion 0.5 mo to 0 mo". Sam answered nothing. The strip compares the sample game with the plan Sam just joined. The shared plan with both names starts half way down. The primary button for Sam is "Invite one more person". (`duo-06-sam-joined-390.png`, `duo-51-sam-joined-1280.png`)

**Back on Alex's phone, before Sam changes anything.** "I expect to see Sam on my plan now." I tapped "Check now" twice. The list still shows only "Alex (you)", and the used link still shows with "Copy the link". Alex cannot tell that Sam is in. (`duo-52-alex-after-join-390.png`)

**Sam changes take-home pay to $5,100.** On Alex's Home, after the next check: a row "Sam changed Take-home pay, just now" with a "See" button. At 390 the row is 1,307 px down the page (the screen is 844 high); at 1280 it is 882 px down (the screen is 800 high). The top of Home shows nothing about it. (`duo-07-alex-home-note-390.png`, `duo-37-alex-home-note-390-full.png`, `duo-38-alex-home-note-1280.png`)

**The note.** "Sam changed **Take-home pay** to $5,100. Before: $4,200. just now" and a button "Put $4,200 back". One tap: "Done ✓ The earlier one is back in the plan." The database had $4,200, and Sam's phone then said "Alex changed Take-home pay to $4,200. Before: $5,100." with "Put $5,100 back". This works and reads well. (`duo-08-alex-note-390.png`, `duo-09-alex-putback-390.png`, `duo-10-sam-sees-putback-390.png`)

**Two different parts at once.** Alex set spending to $3,700 while Sam set investments to $25,000. Both phones ended with both: spending $3,700, investments $25,000. Each phone had one note for the other person's change. Nothing was lost. (`duo-11-alex-diffparts-390.png`, `duo-11-sam-diffparts-390.png`)

**The same part on both.** Alex set pay to $4,500, Sam to $4,800 a moment later. Both phones ended at $4,800. Sam: "You and Alex both changed Take-home pay. Yours is kept: $4,800. Alex's was $4,500." with "Use Alex's: $4,500". Alex: "Sam changed Take-home pay to $4,800. Before: $4,500." with "Put $4,500 back". True on both phones. (`duo-12-alex-samepart-390.png`, `duo-12-sam-samepart-390.png`)

**Offline.** Alex's phone went offline (the browser's offline switch, and the stand-in refused Alex). Alex set spending to $4,000. Home said nothing about it. The sheet said "1 change waits to go to the other phone. They go when this phone is back online." and, lower, "This phone could not reach your account just now. Your changes are kept here, and they go out when it is back online." "Check now" changed nothing, calmly. Sam set spending to $3,900 meanwhile. Alex came back online: with no tap, within 3 seconds, "You and Sam both changed Spending each month. Yours is kept: $4,000. Sam's was $3,900." with "Use Sam's: $3,900". Sam's phone: "Alex changed Spending each month to $4,000. Before: $3,900." Sam tapped "Put $3,900 back": the database had $3,900. (`duo-13-alex-offline-390.png`, `duo-14-alex-back-390.png`, `duo-14-alex-back-1280.png`, `duo-15-sam-after-offline-390.png`, `duo-16-sam-used-390.png`)

**Old notes.** After these rounds Sam's list still had a live button "Put $5,100 back" on the first note, though pay had since moved twice and was $4,800. Nothing marks that note as old. (`duo-15-sam-after-offline-390-full.png`)

**A used link.** A third person opened the same link. In the sample game the sheet says "This is the sample game. Start your own game first. Then you can share it with one more person." It does not say the link was used. With a game of their own they see the right line ("This invite link was used already, or it is more than 7 days old. Ask for a new link.") but on the screen that offers to share their own plan, with "Share Third with one more person" as the main button. (`duo-17-usedlink-390.png`, `duo-39-usedlink-owngame-390.png`)

**Leaving.** "Leave this plan" is on the sheet for both people. The question: "Leave this plan? You keep a copy of Our home in your game. The other person keeps the plan. From then on, a change on one phone does not reach the other." Buttons "Leave, and keep my copy" and "Stay on the plan". Sam left: Sam kept a copy, and a later change by Sam did not reach Alex. On Alex's phone, after two checks: Sam is still listed and the line still says "Both phones have the same plan." The person who shared can leave too; then the plan has nobody. There is no way to take the other person off, and no way to cancel a link that was sent. (`duo-18-sam-leave-390.png`, `duo-41-alex-after-sam-left-390.png`, `duo-21-alex-leave-390.png`)

**Not switched on.** With no database functions the sheet first looks ready: the three lines, the name box, the Share button. After the tap on Share it says "This part is not switched on yet. Your game works as before, on this phone and in your account." and the name box and the button go away. Pay stayed $4,200 and nothing was shared. The sentence is there, at both widths, but only after the tap. (`duo-00-off-before-390.png`, `duo-00-off-after-390.png`, `duo-00-off-after-1280.png`)

**Privacy page.** It has a line for this: a person you share a plan with sees "Only the plan you shared in One plan, two phones, and only while you are both on it." And a longer one: the plan is kept one part at a time, with the name you gave, and for each part who changed it last and the value before; each person on the plan sees all of that plan; other people in your game are not in it; when you leave or delete your account you are off it; the plan is removed when the last person leaves. Plain and complete. Two things: the first line of "Who sees it" names you, your coach and the admin, and not the person you share a plan with; and the longer line says the part works "once [the owner's first name] runs its database file", which is a note for the builder. No sideways scroll at 390 or 1280. (`privacy-390.png`, `privacy-1280.png`)

### Answers to the questions asked

- Is it clear what is shared before you share? Yes: the whole plan of that one person of the game, each number, list and note. Not clear: that the other person can invite more people (the plan holds 6), and that you cannot take a person off.
- Can you leave? Yes, either person, in two taps, with a copy kept. The other phone is not told.
- What does the second person see first? With no account: the sign-up screen with the invite line. Signed in: the invite sheet. After Join: the strip "What this answer moved", then the plan.

## Row 3. FIRE dashboard and reports

### What I did, said and saw

**FIRE dashboard tab.** "I expect one row a year and a few big numbers." Four tiles, a chart with a dotted line, one sentence, a box about the game's own plan, the table folded ("Each year, as a table (61 rows)"), and Show the math. Fits at 390 and 1280. The table fits 390 with no sideways scroll. (`fire-01-dash-390-full.png`, `fire-11-dash-1280.png`, `fire-06-table-390.png`)

Tiles for Kai: FI number $1,080,000; Invested today 2%; Reaches it Age 71, in 2067; When work stops $853,917, invested at 60. Under the chart: "The game's own plan: FI number $952,109, reached at about age 58. It counts what this table leaves out: Social Security when you count it, a cost that ends, a home with family. The table is the plain spreadsheet way, so you can check each row by hand."

**Session summary tab.** "Your numbers as they are today, and your next steps. When a number moves, this page says by how much." Three lines: Monthly surplus today: $600. Savings rate today: 14.3%. FI date: Dec 2054. "No step is waiting." Buttons "Open Next Steps" and "Copy the summary" (turns to "Copied ✓"). I then moved spending from $3,600 to $3,300 and opened it again: surplus $900, savings rate 21.4%, FI date Dec 2050. It did not say by how much anything moved. The copied text is the three lines and ends "Coach, not a licensed financial advisor." (`fire-03-recap-390.png`, `fire-09-recap-moved-390.png`)

**Plan report tab.** Where you stand (net worth $16,400, savings rate 14%, FI number $952,109 "the game's own", FI age about 58), your numbers today, next steps, top gaps, the years ahead (each fifth year), what this rests on, and "Print or save as a PDF". (`fire-04-report-390-full.png`, `fire-13-report-1280.png`)

**Print.** The button calls the browser's print. With print media on, and as a PDF on Letter paper: 3 pages. Page 1 is the Home screen behind the sheet, with its buttons and numbers gone (the headings "Free to spend", "Next goal", "Your next win" with empty tiles). The report starts on page 2 and runs to page 3. With "background graphics" on, the four "Where you stand" tiles print navy with black numbers; with it off they read well. (`fire-05-pdf1280-1.png`, `fire-05-pdf1280-2.png`, `fire-10-bgfalse-2.png`, `fire-05-report-1280.pdf`)

### Hand sums

Inputs the rows use: $20,000 invested, pay $50,400 a year, spending $43,200 a year, so $7,200 a year saved ($600 a month); 7% a year after inflation; 4% taken a year; stop work at 60.

Tiles against the table:

| Tile | Hand sum | Agrees |
|---|---|---|
| FI number $1,080,000 | $43,200 x 25 = $1,080,000 (the same as $43,200 / 4%) | yes |
| Invested today 2% | $20,000 / $1,080,000 = 1.85% | yes |
| Reaches it, age 71, in 2067 | first row at or over $1,080,000: age 70 is $1,067,787 (99%), age 71 is $1,096,308 (102%). Age 30 is 2026, so 71 is 2067 | yes |
| When work stops $853,917, invested at 60 | the end of the row for age 59 | yes, but the row labeled 60 shows $867,467 |

Two rows from the row before:

- Row age 31 (a working year), from row age 30 = $28,828. Rule in Show the math: invested x 1.07, plus what you save, "added a twelfth each month". $28,828 x 1.07 = $30,845.96. $600 a month for 12 months with growth inside the year: monthly growth = 1.07^(1/12) - 1 = 0.5654%; $600 x (0.07 / 0.005654) = $600 x 12.380 = $7,428. $30,846 + $7,428 = **$38,274**. The table says $38,274.
- Row age 61 (a year after work), from row age 60 = $867,467. Rule: what you need comes out at the start of the year, then the rest grows 7%. ($867,467 - $43,200) x 1.07 = $824,267 x 1.07 = **$881,966**. The table says $881,966.
- Also the row where work stops, age 60, from row 59 = $853,917: ($853,917 - $43,200) x 1.07 = **$867,467**. The table says $867,467.
- Note: the short sum most people would do (x 1.07, plus $7,200) gives $28,600 for the first row, $228 under the table. The rule that explains it is only inside Show the math.

The two FI ages. The rows say age 71. The game's own plan says about 58. The box names three things that make the game's FI number smaller ($952,109 against $1,080,000). But at age 58 the table has $791,111, which is 83% of even the game's own number. So most of the 13 years is that the game's plan has more money by 58 than these rows do, and the box does not say why. The session summary ("FI date: Dec 2054") and the report ("About 58") agree with the game's own plan and with Home.

## Row 4. Career and education, Side by side

### What I did, said and saw

**Opening from the Menu.** "I expect Pays back, the first tab." No tab is lit, and the content is "The launch window" (the fifth tab). Opened another way, it starts on Pays back. (`car-01-open-390.png`)

**Side by side, first look.** "Three paths, each with its own answers. Pick the three below." Path 1 "Stay as I am: No change", Path 2 "Trade school: Tap yours, Still needed 2 answers", Path 3 "A 4-year degree" the same. Above the columns sit the four tiles of the Pays back tab ("Tap yours" four times). At 390 the first column starts 505 px down. (`car-02-side-first-390.png`)

**Answering.** "Answer its questions" took me to the Pays back tab with that path picked. Chips: what it costs, how long, pay you keep, pay now, pay after, tax rate. I tapped cost and pay after. To see the columns again I tapped the Side by side tab; there is no button back. For three paths (certificate $5,000 then $50,000 a year; trade school $15,000 then $65,000; a 4-year degree $100,000 then $80,000) it took 18 taps from Home.

**"Your pay now".** No chip is lit under "Your pay now, before taxes, a year", and no number shows. The math used $63,000. I only saw that inside Show the math. So my "pay after" of $50,000 for the certificate, which looked like a raise next to take-home pay of $50,400 a year, came out as "The raise after tax: -$11,440 a year".

**The three columns.** (`car-10-side-cols-390.png`, `car-10-side-cols-1280.png`)

| | Path 1: A certificate | Path 2: Trade school | Path 3: A 4-year degree |
|---|---|---|---|
| Big line | No payback | 55.8 years | 21.5 years |
| The whole price | $5,000 | $98,160 | $321,760 |
| The raise after tax | -$11,440 a year | $1,760 a year | $14,960 a year |
| Lifetime value | -$342,480 | -$48,000 | $67,200 |
| Freedom date | no date yet | no date yet | no date yet |

At 390 the three are one under the other. At 1280 the sheet is 518 px wide, so they are two across and one below. They are never three across.

Freedom date said "no date yet" on all three, with no reason. A fourth try (One skill or course, $2,000, then $80,000, keep working) said "3,805 days sooner", so the row can work.

**What differs the most.** The box is cut: line 1 shows, line 2 ends "the bigge.. more", and line 3 is sliced through the middle of its letters. Same at both widths. (`car-11-side-diff-390.png`, `car-10-side-cols-1280.png`). The three lines, read from the page text:

- A certificate and Trade school: the biggest difference is the lifetime value, $294,480.
- A certificate and A 4-year degree: the biggest difference is the lifetime value, $409,680.
- Trade school and A 4-year degree: the biggest difference is the whole price, $223,600.

Is it true of the numbers shown?

| Pair | Whole price apart | Raise apart, a year | Lifetime value apart | The box says | True |
|---|---|---|---|---|---|
| Certificate, trade school | $93,160 | $13,200 | $294,480 | lifetime value, $294,480 | yes |
| Certificate, 4-year degree | $316,760 | $26,400 | $409,680 | lifetime value, $409,680 | yes |
| Trade school, 4-year degree | $223,600 | $13,200 | $115,200 | whole price, $223,600 | yes |

True each time. It does not say which of the two is the higher one. The raise is a year's amount next to whole amounts, so it can almost never be the biggest.

### Hand sum: Trade school, from what the screen shows

Shown: costs $15,000; 18 months, no pay kept; pay now $63,000; pay after $65,000; tax 12%; age 30, work to 60.

- Pay given up: $63,000 x 18 / 12 = $94,500. After 12% tax: $94,500 x 0.88 = **$83,160**.
- The whole price: $15,000 + $83,160 = **$98,160**. Screen: $98,160.
- The raise: $65,000 - $63,000 = $2,000; x 0.88 = **$1,760** a year. Screen: $1,760.
- Payback: $98,160 / $1,760 = **55.8 years**. Screen: 55.8 years. Age then: 30 + 1.5 + 55.8 = 87.3. Screen: "about age 87, after the age of 60 you picked".
- Lifetime value: years of work after = 60 - 30 - 1.5 = 28.5. $1,760 x 28.5 = $50,160. $50,160 - $98,160 = **-$48,000**. Screen: -$48,000.

All agree. One small thing on another path: One skill or course shows "$14,960 x 29.8 years ... - $2,000 = $443,060". By hand that line gives $443,808. The game used 29.75 years and showed 29.8.

## Row 5. Your apps: fees and payouts

### What I did, said and saw

**Arriving.** The sheet is "Working for yourself", with a row of four tabs (More is lit) and a second row of three (Your apps is lit). "These numbers cover: A week / A month". "No app yet. Add one below: what it showed as earned, and what it kept." (`gig-01-empty-390.png`)

**The form at 390.** With no app yet, "Add an app" starts 475 px down: the app chips (Uber, DoorDash, Upwork, Another app) and the first two boxes show on the first screen; "Tips inside that", "What reached your bank" and the button "Add the app" are below the fold (the button is about 1,000 px down). With two apps added, the form starts about 2,000 px down, more than two screens. The boxes have clear borders and labels. Each helper line sits right on top of the next label, so "What the app kept" looks like it belongs to the box above it. (`gig-01-empty-390.png`, `gig-02-add-empty-390.png`, `gig-08-rows-390.png`)

**Adding.** "Add the app" with nothing typed: "Tap which app it is first." under the button. Letters in a box: "Type what the app shows you earned." A fee larger than the earnings: "What the app kept is more than what it shows you earned. Check the two numbers." All calm, all with a next step. I added Uber (earned $1,200, kept $300, tips $150, bank $800) and DoorDash (earned $600, kept $90, bank left empty). Each new row shows at once, and the form empties. "Remove" has an "Undo: put back Uber ($1,200)" button, and it works. (`gig-06-after-add1-390.png`, `gig-12-removed-390.png`)

**Two apps, "A week".** (`gig-07-two-apps-390.png`, `gig-07-two-apps-1280.png`)

- Tiles: Earned $1,800; Kept by the apps $390, 22% of app earnings; Reached the bank $800, of the rows you checked; Can be on its way $1,410, at most.
- Uber: "The app kept $300 (25%). Should reach you: $900. Tips inside: $150. The bank got $800. $100 is not there yet, and up to $900 can still be on its way." Then when it pays, from the app's own help page, with the day it was read.
- DoorDash: "The app kept $90 (15%). Should reach you: $510. Add what reached the bank, and this row checks it."

"$100 is not there yet, and up to $900 can still be on its way." I read that twice. If $900 was coming and $800 came, how can $900 still be on its way?

### Hand sums

Fee percent = kept / earned:

| | Kept / earned | By hand | Screen |
|---|---|---|---|
| Uber | $300 / $1,200 | 25.0% | 25% |
| DoorDash | $90 / $600 | 15.0% | 15% |
| Both | $390 / $1,800 | 21.7% | 22% |

Earned: $1,200 + $600 = $1,800 (screen $1,800). With cash tips $50: $1,850 (screen $1,850, "cash tips in"; the 22% stays on app earnings). Should reach you: $1,200 - $300 = $900; $600 - $90 = $510 (screen the same).

"Can be on its way, at most". Rule in Show the math: should reach you x (days of one payout + days to land) / days of the stretch, never more than all of it.

| Stretch | Uber (weekly, 1 day to land) | DoorDash (weekly, 3 days) | Sum by hand | Tile |
|---|---|---|---|---|
| A week (7 days) | $900 x 8/7 = $1,029, capped at $900 | $510 x 10/7 = $729, capped at $510 | $1,410 | $1,410 |
| A month (30 days) | $900 x 8/30 = $240 | $510 x 10/30 = $170 | $410 | $410 |
| A month, DoorDash set to each day | $240 | $510 x 4/30 = $68 | $308 | $308 |

So the tile adds up by its own rule. It does not add up as money: at "A week", Reached the bank $800 plus Can be on its way $1,410 is $2,210, more than the $1,800 the apps showed. The tile is a ceiling that takes no account of what already arrived. What a person wants here is "not in the bank yet": $1,410 - $800 = $610 ($100 from Uber, and $510 from DoorDash not checked yet). No tile says that. At "A week" with apps that pay each week, the ceiling is always the whole amount, so it tells nothing.

A row that is short by more than its ceiling (month, DoorDash bank $200): "The bank got $200. $310 is not there, more than the $170 that can be on its way. The app's list of payouts shows where it is." Calm, with a next step. $510 - $200 = $310, correct. (`gig-11-short-row-390.png`)

## Findings

Screen, width, what I saw, screenshot.

### Blocker

1. **Plan report, 390 and 1280 and on paper.** The page shows "FI number $952,109" (the game's own) and, a few lines down, a table whose "Of FI" column is a share of a different number, $1,080,000, which is nowhere on the report. So the page says $950,845 is 88% of FI, and $1,067,787 is 99% of FI, under an FI number of $952,109. It also says "FI age about 58" over a table that reads 73% at 58 and reaches 100% after 70. Each number is right by its own rule, but on this page they read as one wrong number, and this is the page that gets printed and handed over. The dashboard tab explains the two; the report does not. `fire-04-report-390-full.png`, `fire-10-bgfalse-2.png`

### Major

2. **Plan report, print.** The PDF is 3 pages on Letter. Page 1 is the Home screen that sits behind the sheet, with its numbers and buttons removed. The report starts on page 2. With background graphics on, the four "Where you stand" tiles print navy with black numbers. `fire-05-pdf1280-1.png`, `fire-05-pdf1280-2.png`
3. **Plan report, a person with no numbers yet, 390.** The dashboard tab says "The dashboard needs your spending." The report tab shows FI number $0, FI age about 30, "FI date: Dec 2026", and "The cushion is not full ($6 to go)" as if they were real. `fire-14-empty-390.png` (the report text is in the sitting log)
4. **FIRE dashboard, the two FI ages (71 and 58), both widths.** The reason given covers the smaller FI number. It does not cover most of the 13 years: at 58 the rows have $791,111, 83% of the game's own number. The reader cannot tell why the game's plan gets there sooner. `fire-01-dash-390-full.png`
5. **Session summary, 390.** The page says "When a number moves, this page says by how much." I moved spending by $300 a month and it showed only the new numbers. This may be because the made-up player has no "start of this visit" numbers; a real returning player was not tested. `fire-09-recap-moved-390.png`
6. **One plan, two phones: the person who shared is not told the other joined, 390.** After Sam joined, and two taps on "Check now", Alex's list shows only "Alex (you)" and the used link still offers "Copy the link". Sam shows only after Sam changes a number. `duo-52-alex-after-join-390.png`
7. **One plan, two phones: the person who stays is not told the other left, 390.** After Sam left, and two checks, Alex still sees Sam under "People on this plan" and "Both phones have the same plan." Alex's later changes go nowhere and nothing says so. `duo-41-alex-after-sam-left-390.png`
8. **Home, the note from the other phone, 390 and 1280.** "Sam changed Take-home pay" is the second to last row of Home: 1,307 px down at 390, 882 px down at 1280, below the first screen at both. The top tiles changed with no word of why. `duo-37-alex-home-note-390-full.png`, `duo-38-alex-home-note-1280-full.png`
9. **One plan, two phones: the strip "What this answer moved" on top of the sheet, 390 and 1280.** It fills the top half of the sheet each time a number moved, also when the other person moved it. It is the first thing the second person sees after Join, with "Net worth +$16,200, Before -$5,200", which compares the sample game with the joined plan. `duo-06-sam-joined-390.png`, `duo-51-sam-joined-1280.png`, `duo-13-alex-offline-390.png`
10. **One plan, two phones: "one more person", 390.** Before sharing the button says "with one more person" and the link text says "the one person you want". After joining, Sam's main button is "Invite one more person", and the plan holds 6. Alex is not told the other person can bring in more people. There is no way to take a person off or to cancel a link. `duo-06-sam-joined-390.png`
11. **One plan, two phones: old notes keep a live button, 390.** "Put $5,100 back" stayed on Sam's list after pay had moved twice more and was $4,800. One tap would bring back a number two changes old, with no sign that it is old. `duo-15-sam-after-offline-390-full.png`
12. **A used or old invite link, in the sample game, 390.** The sheet says "This is the sample game. Start your own game first. Then you can share it with one more person." The reason (the link was used) is not shown. `duo-17-usedlink-390.png`
13. **A used or old invite link, with a game of your own, 390.** The reason shows, but between a name box and the main button "Share Third with one more person". The person came to join and is offered to share their own plan. `duo-39-usedlink-owngame-390.png`
14. **Career and education, opened from the Menu, 390 and 1280.** No tab is lit and the content is the Launch window, not Pays back. `car-01-open-390.png`
15. **Side by side: "what differs the most" is cut off, 390 and 1280.** Line 2 ends in ".. more" and line 3 is sliced through its letters. The answer the tab exists for cannot be read without a tap on a small "more". `car-11-side-diff-390.png`, `car-10-side-cols-1280.png`
16. **Side by side is never three across.** One under the other at 390 (three screens of scrolling to compare); two and one at 1280 because the sheet is 518 px wide. `car-10-side-cols-390.png`, `car-10-side-cols-1280.png`
17. **Pays back, "Your pay now", 390.** The math uses $63,000 and the screen does not show it: no chip is lit, no number is written. It is only inside Show the math. A "pay after" of $50,000 then reads as a pay cut of $11,440 a year. `car-05-trade-answered-390-full.png`
18. **Side by side, Freedom date, 390 and 1280.** "no date yet" on all three paths I picked (certificate, trade school, 4-year degree), with no reason. One of the four things the tab compares gave nothing. `car-10-side-cols-390.png`
19. **Your apps, the tile "Can be on its way", 390 and 1280.** $1,410 "at most" next to "Reached the bank $800" under "Earned $1,800": the two add to more than was earned. The Uber row says "$100 is not there yet, and up to $900 can still be on its way." The number is a ceiling by its own rule; it reads as money still coming. What is not in the bank yet ($610) is not shown. `gig-07-two-apps-390.png`, `gig-07-two-apps-1280.png`
20. **Your apps, finding it, 390.** Row 14 of 34 in Tools and calculators, 1,704 px down. Not under My money. "uber" and "doordash" in Find a tool give nothing. `gig-00-menu-tools-390.png`
21. **Find a tool, One plan, two phones.** "partner", "spouse", "couple" and "invite" give nothing; "share" gives three other tools. `menu-find-fees-390.png` shows the search box.
22. **Your apps, the add form at 390 with apps on the list.** With two apps the form starts about 2,000 px down. There is no "Add an app" button near the top to jump to it. `gig-08-rows-390.png`

### Minor

23. **One plan, two phones, not switched on, 390 and 1280.** The sentence "This part is not switched on yet. Your game works as before, on this phone and in your account." shows only after the person reads three steps, checks a name and taps Share. `duo-00-off-before-390.png`, `duo-00-off-after-390.png`
24. **Sheet header at 390.** The small word between the buttons is cut to "Pe.." (People) on the two phones sheet. `duo-02-alex-solo-390.png`
25. **Menu, 390 and 1280.** The group "People and home" shows the count 9 and has 10 rows. `menu-people-390.png`, `duo-30-menu-people-1280.png`
26. **Offline words, 390.** "1 change waits to go to the other phone. They go when this phone is back online." (one change, then "They"). The same thing is said twice on the sheet. Home says nothing while offline. `duo-13-alex-offline-390.png`
27. **Sign-up screen for an invited person, 390.** It says a person, by first name only, "can see it to support you". The invited person has no idea who that is. The invite line is in the muted color. `duo-04-sam-noaccount-390.png`
28. **Privacy page.** "once [the owner's first name] runs its database file" is a builder's note in a page for players. The first "Who sees it" line leaves out the person you share a plan with (it is listed lower down). `privacy-390.png`
29. **The invite link box, 390 and 1280.** The link is cut in the box (549 px of text in 314 at 390, in 444 at 1280). Copy works, so nobody is stuck. `duo-03-alex-link-390.png`
30. **FIRE dashboard, checking by hand.** The box says "you can check each row by hand", but the plain sum (x 1.07, plus $7,200) is $228 under row 1; the rule about monthly deposits is only in Show the math. "When work stops $853,917, invested at 60" is the row labeled 59; the row labeled 60 says $867,467. The table has no year column. `fire-06-table-390.png`, `fire-07-math-390.png`
31. **Session summary, the copied text.** It ends "Coach, not a licensed financial advisor." Every screen says "Coaching and education, not investment advice." Two lines for one thing; the first reads oddly when a player sends it. `fire-03b-recap-copied-390.png`
32. **Your apps, words.** "Should reach you" uses a word from the list to avoid. "the tax share worked out by the tax engine", "the web app's small pages" and "Solo 401(k), SEP or IRA" are in plain view with no plain meaning and no link. The sheet title is "Working for yourself", not the name on the Menu row. `gig-02-add-empty-390.png`
33. **Your apps, the form, 390.** A helper line touches the label of the next box, so the label seems to belong to the box above. `gig-01-empty-390.png`
34. **Side by side, the four tiles on top, 390 and 1280.** They show the path that was edited last, with no name. For the certificate they say "Pays back: Tap yours" though every answer is in and the column says "No payback". `car-07-side-three-390.png`
35. **Side by side, getting back.** "Answer its questions" goes to the Pays back tab; the way back is the tab itself. 18 taps for three paths.
36. **Side by side, the difference lines.** They do not say which path is the higher one. A raise is a year's amount next to whole amounts.
37. **Pays back, Show the math.** "x 29.8 years" is shown where 29.75 was used; the line by hand is $748 off.
38. **Taps.** A tap inside 450 ms of a screen change is dropped with no sign. A fast person can tap "Share" and see nothing happen.
39. **Home, outside the five rows, seen on the way.** For the same change the strip said "Before Apr 2056, Now Nov 2046" and the Home row said "Work optional is now Dec 2046 (was Dec 2054)". Home's "Free to spend $700" sits beside My Money's "$600 left" for the sample player. Two names and two dates near one idea. `duo-08-alex-note-390.png`, `duo-37-alex-home-note-390-full.png`

## QA table (the 12 categories of QA.md)

A cell is "pass" or the finding number with its rank. B = blocker, M = major, m = minor. Fast was judged by eye only: no screen made me wait.

| Screen | Works | Right | One answer | Looks | Obvious | Findable | Easy | Words | Tells | Fits | Fast | Coachable |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Menu and Find a tool (the way to the five rows) | pass | m 25 | pass | pass | pass | M 20, M 21 | pass | pass | pass | pass | pass | pass |
| Two phones: before sharing | pass | pass | pass | m 24 | M 10 | M 21 | pass | pass | m 23 | pass | pass | pass |
| Two phones: invite, sign-up, join | pass | pass | pass | m 29 | M 9 | pass | pass | m 27 | M 12, M 13 | pass | pass | M 9 |
| Two phones: shared plan and notes | M 11 | pass | pass | M 9 | M 9 | pass | pass | m 26 | M 6, M 7 | pass | pass | M 6, M 7 |
| Home: the row from the other phone | pass | pass | m 39 | pass | M 8 | M 8 | pass | pass | M 8 | pass | pass | pass |
| Privacy page | pass | pass | pass | pass | pass | pass | pass | m 28 | pass | pass | pass | pass |
| FIRE dashboard tab | pass | pass (hand sums agree) | M 4 | pass | pass | pass | pass | pass | pass | pass | pass | M 4, m 30 |
| Session summary tab | M 5 | pass | pass | pass | pass | pass | pass | m 31 | M 5 | pass | pass | pass |
| Plan report tab and print | M 2 | M 3 | B 1 | M 2 | pass | pass | pass | pass | M 3 | M 2 | pass | B 1 |
| Career: Side by side | M 14 | pass (hand sums agree) | m 34 | M 15 | M 16, M 17 | m (side by side, compare, college not found) | m 35 | m 36 | M 18 | M 16 | pass | M 17 |
| Your apps: fees and payouts | pass | M 19 | M 19 | m 33 | pass | M 20 | M 22 | m 32 | pass | pass | pass | M 19 |

## What I could not test

- Real sign-up, sign-in and email: a stand-in answered for the sign-in library.
- The real database and its doors: only the stand-in of `tools/game_duo_walk.cjs`. The migration is not applied, so the live site is in the "not switched on" state.
- Changing take-home pay through the game's own boxes. The made-up person has no pay line to tap (My Money shows "Money coming in $4,200" with only "Add another source"), so the walk changed the number in the data, the way the walk tool does.
- The real clipboard, the phone's share sheet ("Send it" did not show in this browser), and a real print dialog. Print was checked with print media and a PDF on Letter paper; A4 was not tried.
- Offline for the whole page: the service worker was blocked for the test, so only "the account cannot be reached" was tested.
- 1440 wide, the light look, the keyboard and tab order, a screen reader, contrast by measure.
- A returning player with "start of this visit" numbers (finding 5).
- The "not vibecoded" rules: `DESIGN.md` at this commit has no part by that name, so the screens were held to its numbered rules and to QA.md only.
- More than two people on one plan, and a plan too large to share.
