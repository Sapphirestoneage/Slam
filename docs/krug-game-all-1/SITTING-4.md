# SLAM the Game: usability sitting 4 (15 new rows, a check of every tax figure, and four re-tests)

A think-aloud sitting in the style of Steve Krug, and a fact check. The tester did not build the game and changed no code.

- What was tested: the clean checkout at commit `03cdb114`, folder `game/`, served on this machine, port 8814.
- Browser: Chromium through Playwright, at 390 by 844, 1280 by 800 and 1440 by 900, deviceScaleFactor 1.
- The database: the stand-in of `tools/game_shot.cjs` (one signed-in person, an empty database). Every request to a host that is not this machine was stopped. Two hosts were asked for and stopped: the font host and the live database host. Nothing reached the live database.
- The players, all made up:
  - Ana, 26, just starting. Take-home $3,100, spending $2,900, a $7,800 card at 26%. No answer for cash and none for investments.
  - Ben, 38, mid-path. Take-home $5,600, spending $4,300, $14,000 in cash, $120,000 in a 401(k), a $9,000 student loan at 5%.
  - Cora, 61, near retirement. Take-home $6,200, spending $4,400, $40,000 in savings, $640,000 in a 401(k), owns a home with no value given.
  - Dee and Lee, 35, a married couple with kids. Take-home $8,200, spending $6,400, $22,000 in cash, $90,000 in a 401(k), a $2,500 card at 21%, a $12,000 car loan.
- Screenshots: `/tmp/claude-0/s/858274643774/scratchpad/gametest4/shots/` (about 250 files). The names below are files in that folder.
- The players were put into the game in the shape of a saved game, not through the opening questions. Not every row was opened by every player: the row says which.

## Counts

| | Count |
|---|---|
| Blocker | 4 |
| Major | 10 |
| Minor | 24 |
| Part B: figures confirmed | 50 of 50 |
| Part B: figures wrong | 0 |
| Part B: sources that could not be opened | 0 of 13 |
| Part B: rules stated wrongly in words | 3 |
| Part C: re-tests passed | 4 of 4 |

On the screens that were opened: no console error, no "Something broke", no sideways scroll, no em dash, no "undefined", "NaN", "null" or "$?", and no red text.

## Part A. The 15 rows

### Finding them

Every row is in the Menu, three taps from Home. Three things slowed me down:

- "Tools and calculators" has 39 rows. Tax chains, Strategy library, Safety and Check the math are 2,000 to 2,700 px down at 390, about three screens. Small wins is about 3,800 px down.
- Way 5 of "What it could be" is behind that row in Tools. Typing "pension" in Find a tool finds nothing.
- "skill tree" finds nothing. "skill" finds Galaxy.

### 1. Catch cards (Ana, Ben, Cora)

- Expected: a list of offers to stay away from. Saw: twelve ways to reach for more, each with what it offers, the risk, and one question to answer first. It tells nobody what to do. Good.
- All tool buttons that the cards use open a working screen, and each says "You came here from Catch cards. Back takes you there."
- "Before any extra return" says "High-interest debt: $7,800" for Ana but never her 26%, the number the whole card is about. For her blank cash it says "your cash covers 0 months of your spending". (Major 5, minor 1) `catch-mine-ana-390-full.png`

### 2. Tax chains (Ben, Cora, the couple)

- Expected: a tax form. Saw: five short paths, each link with Know, Follow, Keep, and your own income next to the line. The guess about pay before taxes is said each time. Clear.
- By hand, the couple: $123,000 less the $33,200 standard deduction is $89,800; $102,100 less $89,800 is $12,300 under the line. Agrees.
- One link in the first chain is wrong (blocker 2). `ch-pretax-cora-1280-full.png`, `ch-pretax-duo-390-full.png`

### 3. Arrange Home (Ana, Ben)

- Five modes, each changes Home at once, and each is easy to understand. My own order was still there after a reload. A card I hid can be shown again. Tapping "The usual" brings back the first Home.
- "Put it back the way it was" does not put everything back. The cards under Your next win stayed as I had set them. (Major 7) `arr-usual-390-full.png`, `arr-reload-390.png`

### 4. Money weather (Ana)

- Six quick lines, "Not lately, Sometimes, A lot". After four, a weather word shows, and it changes as you answer. It says how money feels and does not grade. On a phone the result shows under the last question, out of view. (Minor 10) `weather-done-ana-390-full.png`

### 5. One number, three shapes (Ana, Ben)

- By hand: age 26 divided by 5 is 5.2 months; 5.2 times $2,900 is $15,080. Ben: 7.6 times $4,300 is $32,680. Both agree.
- Ana never answered cash. The bucket says "You have $0 of $15,080. That is 0%". (Major 5) `shape-cushion-bucket-ana-390.png`

### 6. Needs first (Ana)

- The best new screen of this batch. I moved Fun up a level, and it said $300, 14%, with the base at 86%. By hand $300 of $2,200 is 13.6%. Agrees. With no spending it says "Not known yet" and offers "Add my spending". `pyr-set-ana-390-full.png`, `blank-pyramid-390.png`

### 7. Small wins, one sitting (Ben)

- Five small fixes with the reason for each. For one it says "The game sees no reason of yours for this one", which is honest. A tick with no amount says "not known yet", not zero. Tapping "Nothing" then says $0. Undo works. `smallwins-tick-390-full.png`

### 8. The coach's session agenda (as a coach and as a client)

- As a coach: in the Menu group Coach. Five lines filled from the client's own game, six ticks, one step, the next date. It closed and kept the session, and the next agenda showed that step and date. `agenda-ticked-390-full.png`
- As a client: no Coach group, no row, and the search words "agenda" and "checklist" find nothing. The client cannot open it from anywhere I found.
- The note says "It is kept in this game, so the client sees it too." The client has no screen that shows it. (Minor 12)
- If the action is started by hand (not from a button that exists), the sheet still opens for a client. It holds only that person's own numbers. Not a finding for a player, but the lock is on the menu, not on the sheet.

### 9. The card board (Ben)

- Limit set to 1. The second card did not move, and the board said "1 card is in play, and your limit is 1. Finish one, or put one back, and this one can move in." Done moved it to Done. The limit and the cards were still there after a reload. `wip-limit1-390-full.png`, `wip-1280.png`

### 10. Skill trees, the 25 new ones (Ben)

- All 125 step buttons were pressed by script. All 125 open a working screen: no error, no empty sheet. 12 steps were also opened and looked at, one from each of 12 trees.
- Working is not the same as right. Four steps land on a tool that cannot do the step. (Major 8)

| Step | Button | Where it lands |
|---|---|---|
| Comparing job offers 3, ask for more in writing | Practice the words | Hard moments, on the breakup tab. No words for asking for pay |
| Renting well 4, ask before you renew | Find the words | The same sheet. Nothing on a rent renewal |
| Renting well 2, photos on the first day | Write down your deposit | The ledger, which says "This screen only reads" |
| Health savings accounts 4, save your receipts | Open your ledger | The same ledger. No place for a receipt |

### 11. The strategy library (Ana, Cora, the couple)

- The cards are clear: who it fits, who it does not, the rule, how people do it, what to watch. All 15 buttons land on a working tool. Adding "ask about this" to Next Steps works. The 12 that wait each say what is not checked. Good and honest.
- The sorting lets it down. Under "Your numbers meet the first test. Read these first", Ana, with no investments and a 26% card, gets "Take gains in a year with no tax on them" and "Move money to Roth in low years". Ben and Cora get "Use a loss to lower the tax", when all they own is in a 401(k), and the card itself says it does not fit then. (Major 6) `strategylibrary-ana-390-full.png`, `prolib-cora-1440b.png`

### 12. Safety, access and taxes (Ana, Ben, Cora)

- What is not answered says "Not known yet" with the reason, and the button asks for it. Cora at 61 reads "You are past the age when taking it costs extra. Tax is due on pre-tax money." Right. `places-cora-1440b.png`

### 13. What you own next to what you owe (Ana, Ben, Cora)

- Cora: "You own your home. Its value is not known yet, so it is not in the picture." The right way to do it. By hand $40,000 plus $640,000 is $680,000. Agrees. `ownowe-cora-1440b.png`
- Ana's blank side says "You own $0". (Major 5) `ownnexttoowe-ana-390-full.png`

### 14. Check the math twice (all four players)

- "All 4 agree" on every player. But the screen's "Retirement number, The game" is not the number the game shows elsewhere. (Major 1)

| Player | Here, "The game" | FIRE dashboard and Three shapes |
|---|---|---|
| Ana | $423,150 | $780,506 |
| Ben | $618,150 | $1,074,570 |
| Cora | $594,150 | $746,350 |
| The couple | $1,109,775 | $1,689,039 |

- The reason (it leaves out the years before Social Security) is only inside "How each one works". A person who came here to feel sure leaves less sure. `checkthemathtwice-ben-1280-full.png`

### 15. What it could be, way 5, the pension age (all four players)

- The new question "What age does the pension start?" works, and a later age gives a smaller drop. By hand, Ben, $2,000 a month: 25 times $24,000 is $600,000. From 70, with work stopping at 57, his own money pays 13 years: $24,000 times 9.99 is $240,000. $600,000 less $240,000 is $360,000. The screen says $360,000. From 62: $456,000, agrees. From 55: $577,000, agrees. `way5-ben-390-full.png`
- Then I looked at the FIRE dashboard with the same pension, and the other number went the wrong way (blocker 1). `pension4000-fire-390.png`

### A game with nothing answered

A new saved game starts from the game's own guesses (age 27, pay $4,200, spending $3,600, a $9,000 debt, $2,000 invested), not from blanks. They are marked Guess on most screens. On that game, What you own next to what you owe says "$2,000 more than you owe", Home says -$7,000, and Check the math twice says "Apart, -$7,000 and $0". A real player answers debts early, so this is minor 11.

## Part B. The tax figures and the rules

I opened the 13 sources that the game names, all on www.irs.gov, and read each figure there: the amount, the year and who it is for.

### Tally: 50 of 50 confirmed, 0 wrong, 0 could not open

| Source opened | Figures | Result |
|---|---|---|
| Notice 2026-66 (2027) | 401(k) $25,500; from 50 $8,500 more; ages 60 to 63 $11,750 in its place; IRA $7,500, from 50 $1,100 more; Roth IRA $158,000 to $173,000 single or head, $250,000 to $260,000 joint | 10 confirmed |
| Notice 2026-66 (2027) | IRA deduction with a plan at work: $83,000 to $93,000 single or head, $133,000 to $153,000 joint | 2 confirmed |
| Notice 2026-66 (2027) | All money into a plan $75,000; Roth catch-up over $155,000 of pay the year before; IRA deduction for the spouse of a covered worker $250,000 to $260,000; gift straight from an IRA $114,000 | 5 confirmed |
| Rev. Proc. 2026-35 (2027) | Standard deduction $16,600, $33,200, $24,925; 0% on gains to $51,050, $102,100, $68,350; 15% to $563,200, $633,600, $598,400; 12% bracket to $52,025, $104,050, $69,650; student loan interest $90,000 to $105,000 and $180,000 to $210,000; business income line $208,300 and $416,600; Child Tax Credit $2,300, up to $1,800 paid back; earned income credit most $4,573, $7,552, $8,496 and where it ends for each | 12 confirmed |
| Rev. Proc. 2026-35 (2027) | Health FSA $3,500, carry over $700; school help $5,400; transit $350; parking $350; yearly gift $20,000 | 6 confirmed |
| Rev. Proc. 2026-24 (2027) | HSA $4,500 and $9,000; deductible $1,750 and $3,500 | 4 confirmed |
| Topic 409 | Loss against other income $3,000 | 1 confirmed |
| Publication 550 | 30 days before or after | 1 confirmed |
| Publication 590-B | 5 years; 59 and a half; 10%; 70 and a half | 4 confirmed |
| Publication 969 | HSA $1,000 more from 55 | 2 confirmed |
| Early distribution exceptions | Leaving the job in or after the year of 55 | 1 confirmed |
| One-participant 401(k) plans | 25% of pay from the business | 1 confirmed |
| Working families tax cuts | Cash gifts with no list $1,000, $2,000 joint | 1 confirmed |

The page dates the game gives match the pages.

### Rules stated wrongly (each one a blocker)

1. **Tax chains, Pre-tax pay first, link 2:** "A deducted IRA lowers your income again, for the links after this one." The next link is the Roth IRA. For the Roth line the IRA deduction is added back (Publication 590-A, worksheet for Roth IRA income). It does not help there. (Blocker 2)
2. **The big backdoor Roth, and A 401(k) for one person:** "stops at $25,500", "stops at $75,000". From 50 the catch-up is on top of both (IRS one-participant page: "not counting catch-up contributions"). Cora, 61, reads "your own money stops at $25,500", and the next card says she can add $11,750. (Blocker 3)
3. **The HSA card:** "The plan has to be one with a deductible of at least $1,750." Since January 1 2026 bronze and catastrophic plans count too (IRS newsroom, and the Working families page the game itself names). A person with such a plan reads that they cannot have an HSA. (Blocker 4)

### Rules stated well

The pro-rata rule for the backdoor Roth, Form 8606, the wash sale rule with the IRA and the spouse, the five-year clock on conversions, the age 55 rule with the job you leave, gifts straight from an IRA, the Roth catch-up by pay, and FSA next to HSA.

The Saver's Credit is right to be missing. Notice 2026-66 says that for 2027 it is left only for ABLE accounts. The Saver's Match card says the pages opened do not give its income lines. IRS Notice 2026-48 does: the match fades from $20,500 to $35,500 single, $30,750 to $53,250 head, $41,000 to $71,000 joint. That card can stop waiting.

### Exceptions left out

Important enough to call major (major 9), because each can cost money or give false hope:

- **HSA:** no more money can go in once Medicare starts, and Medicare can start up to six months back. Money used for something else before 65 is taxed, with 20% on top. A receipt counts only if the cost came after the HSA was opened.
- **Child chain:** the child has to be under 17 at the end of the year. The $1,800 is paid back only from earned income over $2,500, not to everyone "when you owe no tax". The earned income credit is lost with investment income over $12,600.
- **Move money to Roth, and Take gains with no tax:** both raise income. That can make more of Social Security taxed. A Roth move cannot be undone.
- **Pre-tax chain and Birthdays:** the extra from 50 has to go in as Roth when last year's pay from that employer was over $155,000. The library card says it, the chains do not.

Small (minor 24):

- Gains at 15% leave out the 3.8% tax on investment income over $200,000 single, $250,000 joint.
- A loss is limited to $1,500 for a married person filing alone. A loss stopped by the 30-day rule is added to the cost of the new shares, not lost.
- After buying back, the one-year clock starts again.
- IRA deductions taken after 70 and a half lower the gift from an IRA. The gift counts toward the yearly withdrawal.
- The age 55 rule is 50 for many public safety workers.
- An FSA can give extra weeks in place of the carry over.
- The business income link never says how large the deduction is (20%).

## Part C. Re-tests

| What | Now | What I saw |
|---|---|---|
| One work-optional age on Best case likely worst case, FIRE dashboard and Plan report | Passed, 4 of 4 players | Ben 56, 56, 56. Cora 62, 62, 62. The couple 57, 57, 57. Ana: none on all three, in three wordings that say the same. `range-ben-390.png`, `fire-ben-390.png`, `report-ben-390.png` |
| A risk guess due today is on Home's first view | Passed | It is right under the four top numbers: 436 to 566 px of 844 at 390, 285 to 350 px at 1280 and 1440. "What happened?" opens the guess with three answers. `gudue-390.png`, `gudue-1280.png`, `gudue-open-390.png` |
| The advice sheet uses the player's own card rate | Passed | Ana: "cash past the first $1,000 earns far less than the 26% that debt charges." `advice-ana-390-full.png` |
| Printing the report from the browser's own menu | Passed | Two pages on Letter and A4, for Ana from 390 and Cora from 1280. No Home page in any of the four. `report-ana-Letter.pdf`, `report-cora-A4.pdf` |

Seen on the way: with the FIRE dashboard tab open (not the report), the browser's print still puts Home on page 1. `firedash-ana.pdf` (minor 13)

## Findings

### Blocker

1. **A larger pension raises the number you need.** FIRE dashboard and Home math, all widths. Ben, FI number: no pension $1,074,570; pension from 65 of $2,000 a month $866,480; $3,000 $1,044,285; $4,000 $1,240,240. He is told he needs $165,670 more because he gets $4,000 a month for life. The age moves the wrong way too: 51 with $2,000, 54 with $4,000. The same for Ana ($2,000: $827,383, up from $780,506) and, more mildly, Cora ($2,000: $239,318; $4,000: $326,435). By hand, Ben with $4,000: about 27 years of $51,600 at 4% is about $843,000, plus a few thousand. Cause, read in `core/engine-life.js` lines 64 and 65: the years before Social Security and the years before the pension are each filled up to the whole spending, so when the two together are more than the spending, the same dollars are counted twice. Check the math twice does not catch it. `pension4000-fire-390.png`
2. **Tax chains: a deducted IRA does not lower the income for the Roth line.** Pre-tax pay first, link 2. All widths. `ch-pretax-duo-390-full.png`
3. **Two library cards give a hard stop that is too low from age 50.** The big backdoor Roth, A 401(k) for one person. `pr-bigbackdoor-cora-1280-full.png`
4. **The HSA card shuts out bronze and catastrophic plans.** Strategy library, The HSA as a retirement account. Seen on screen, no picture kept of this card; the words are in `features/prolib.js` line 87.

### Major

1. **Check the math twice shows a "Retirement number, The game" that the game shows nowhere else.** Same for the Coast number: Ben $779,449 here, $175,932 as his coast number elsewhere. The reason is behind a tap. `checkthemathtwice-ben-1280-full.png`
2. **Ana's debt is gone at two different times.** Check the math twice says her high-interest debt is paid in 2.7 years. Home says July 2035, at today's payments. Neither says why they differ. `checkthemathtwice-ana-390-full.png`
3. **One plain number, two ages.** Ben's $1,290,000 is reached "at age 60" on What it is and at 59 on the FIRE dashboard. Cora's $1,320,000: 69 and 78. Ana's $870,000: 75 and "Not yet". `whatitis-cora-1440.png`, `fire-cora-390.png`
4. **Ana's first screens skip her rate.** Catch cards names her $7,800 but not the 26% she typed. `catch-mine-ana-390-full.png`
5. **A blank reads as zero in four places.** Cash not answered: Catch cards "0 months", Money weather "Emergency fund: 0 months", Three shapes "$0 of $15,080, 0%", and What you own "$0, Nothing here yet". The other new screens say "not known yet". `shape-cushion-bucket-ana-390.png`, `ownnexttoowe-ana-390-full.png`
6. **The library puts strategies that cannot fit under "Read these first".** For a person with no investments, or with a 401(k) only. `strategylibrary-ana-390-full.png`
7. **"Put it back the way it was" leaves the Home cards changed.** Arrange Home, 390. "The usual" does bring them back. `arr-usual-390-full.png`
8. **Four skill steps lead to a tool that cannot do the step.** The table in row 10. `skill-job-offers-2-390.png`, `skill-renting-well-1-390.png`
9. **Exceptions left out that can cost money.** HSA and Medicare, the child's age and the earned income rules, Social Security after a Roth move, the Roth catch-up rule in the chains. See Part B.
10. **Find a tool does not know "pension".** Way 5, the taxes on a pension and the FIRE dashboard all use the word. All widths.

### Minor

1. Catch cards, Ana: "covers 0 months" and the debt line sit in one paragraph, with no way to add the missing number from there.
2. "I like numbers" shows two cards that are both called Emergency fund, one 74% and one 9.1 months. `arr-numbers-390-full.png`
3. Home, "By the end of this month": when net worth is a range, the words are squeezed to one word a line, at 390 and at 1280. `arr-numbers-390-full.png`, `pr-bigyears-cora-1280.png`
4. A red triangle on the Needs first card and an orange to red ring on Emergency fund. The house rule is no red. `arr-needs-390-full.png`
5. The name in the top bar is cut to one letter at 390. `gudue-390.png`
6. The button says "Arrange Home", the Menu row and the sheet say "Rearrange this screen".
7. The small "i" buttons on What it could be, FIRE dashboard and the tools are 26 px high. A thumb needs 32 or more. `way5-ben-390.png`
8. Tools and calculators has 39 rows in one list.
9. "skill tree" finds nothing.
10. Money weather: the result shows below the questions at 390, with no move to it. `weather-done-ana-390.png`
11. A new game with nothing answered: What you own says $2,000 ahead, Home says -$7,000, Check the math says Apart. `blank-ownowe-390.png`, `blank-mathcheck-390.png`
12. Session agenda says the client sees the checklist. No client screen shows it. `agenda-ticked-390.png`
13. Printing with the FIRE dashboard tab open still prints Home first. `firedash-ana.pdf`
14. The Plan report says "No step is waiting" while Home names the next win and the card board offers three steps. `report-ana-Letter.pdf`
15. Way 5: until an age is tapped, 65 is used and no age is lit. It is said only in Show the math. `way5-asks-ben-390-full.png`
16. Way 5: answering the pension question shows "New era: Debt Free". A pension answer does not pay a debt, so it reads as a mistake. `pension4000-strip-390.png`
17. Way 5: "What it could be" does not move until "Count this" is tapped, one screen further down, while the strip on top already says "1,583 days closer". Two answers at once. `way5-asks-ben-390-full.png`
18. Three shapes, Ana, Retirement number: "You have -$7,800 of $780,506". A bucket cannot hold less than nothing. Say what is invested. `shape-fi-bucket-ana-390.png`
19. Tax chains, Cora: "$0 over the second line ($93,000)". Say "right at the line". `ch-pretax-cora-1280-full.png`
20. The card board offers "All 8%+ debt gone" to Ben, whose only debt is at 5%. `wip-limit1-390-full.png`
21. Skill steps carry the number twice: "Level 4 / 4. Pick your plan". `skill-health-cover-3-390-full.png`
22. "Graduate: who to call next", where two new skill steps land, says the names are placeholders and names the owner. A player does not know who that is.
23. Library and chain cards, Ana: 4 to 5 screens of text at 390 once a chain is open. Good words, long read.
24. The small exceptions listed at the end of Part B.

## QA table (the 12 categories of QA.md)

B is blocker, M is major, m is minor, with the number of the finding.

| Screen | Works | Right | One answer | Looks | Obvious | Findable | Easy | Words | Tells | Fits | Fast | Coachable |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Catch cards | pass | M 5 | M 4 | pass | pass | pass | pass | pass | M 5, m 1 | pass | pass | M 4 |
| Tax chains | pass | B 2, M 9 | pass | pass | pass | m 8 | m 23 | m 19 | pass | pass | pass | B 2 |
| Arrange Home | M 7 | pass | m 2 | m 3, m 4 | m 6 | pass | pass | m 6 | M 7 | m 3, m 5 | pass | pass |
| Money weather | pass | M 5 | pass | pass | pass | pass | pass | pass | m 10 | m 10 | pass | pass |
| One number, three shapes | pass | M 5, m 18 | pass | pass | pass | pass | pass | pass | M 5 | pass | pass | pass |
| Needs first | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass |
| Small wins | pass | pass | pass | pass | pass | m 8 | pass | pass | pass | pass | pass | pass |
| Session agenda | pass | m 12 | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass |
| The card board | pass | m 20 | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass |
| Skill trees | M 8 | pass | pass | pass | m 21 | m 9 | pass | m 22 | M 8 | pass | pass | M 8 |
| Strategy library | pass | B 3, B 4, M 6, M 9 | B 3 | pass | pass | m 8 | m 23 | pass | pass | pass | pass | B 3, B 4 |
| Safety, access and taxes | pass | pass | pass | pass | pass | m 8 | pass | pass | pass | pass | pass | pass |
| What you own next to what you owe | pass | M 5 | m 11 | pass | pass | pass | pass | pass | M 5 | pass | pass | pass |
| Check the math twice | pass | B 1 (not caught) | M 1, M 2 | pass | M 1 | m 8 | pass | pass | M 1 | pass | pass | M 1 |
| What it could be, way 5 | pass | pass (hand sums agree) | M 3, m 17 | pass | m 15 | M 10 | pass | m 16 | m 15, m 17 | m 7 | pass | pass |
| FIRE dashboard and Plan report | pass | B 1 | M 3, m 14 | pass | pass | pass | pass | pass | pass | m 7 | pass | B 1 |
| Report on paper | m 13 | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass |
| Home: a guess is due | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass |

"Fast" means that no screen kept me waiting on this machine. It was not timed.

## What I could not test

- A real phone, a real finger, Safari and Firefox, and the light look.
- The opening questions as the way in. The players were put in as saved games.
- The real coach account and the coach page. The coach role was switched on in the test, and no client was shared through the database.
- The tax rules of states, and any source outside www.irs.gov.
- The 12 strategies that wait: they show no figures, so only their words were read.
- Way 5's home loan questions, and a pension together with Social Security for the couple beyond the sums above.
- Every skill step was opened by script. Whether each tool fits its step was judged from the words, and looked at on screen for 12.

## Fixes

Made on Dec 27 2026 in the game and its tools. Tests: `game/tests/pension-counted-once.js` and `game/tests/one-plan-one-answer.js`, with the earlier tests of each screen.

Blocker

1. Fixed. The retirement number walks the years: spending that year less what is paid that year, never below zero. Ben with $4,000 a month from 65: $844,961 (before: $1,240,240). By hand: 27 years of $51,600 are $842,607, two years of $3,600 are $2,355. Check the math twice replays the years and finds the old number.
2. Fixed. The link says that a deducted IRA is added back for the Roth IRA line (Publication 590-A).
3. Fixed. Both cards show the extra by age and the player's own limits: at 61, $37,250 and $86,750.
4. Fixed. Bronze and catastrophic plans count since January 2026.

Major

1. Fixed. Check the math twice shows the retirement number and the coast number of every other screen (Ben: $1,074,570 and $175,932).
2. Fixed. One debt-free date everywhere, from the player's own debt plan (Ana: July 2035). The route's Debt Free stop is a second method, and says "if all the money left goes there".
3. Fixed. The plain number has one age, the one of What it is (Ben 60, Cora 69, Ana 75), and says what it leaves out right beside it.
4. Fixed. Catch cards names her 26%.
5. Fixed. No cash answer reads "not known yet" on all four screens, with a button to add it on Catch cards.
6. Fixed. A loss, a gain and a Roth move first look for the account they need.
7. Fixed. "Put it back the way it was" puts the cards back too.
8. Fixed. The four steps open the job offers, the calendar, the money log and the health quests, with the words to say in the step.
9. Fixed. One plain line for each exception. The Saver's Match is now a card, with the 2027 lines of IRS Notice 2026-48.
10. Fixed. "pension" finds What it could be, Your tax view and the FIRE dashboard.

Minor

- Fixed: 1, 2, 6, 9, 11, 12, 13, 14, 15, 16, 18, 19, 20, 21, 22. The triangle of 4 is blue now; the ring on Emergency fund is not looked at again.
- 17: the line under the question says that What it could be does not count the pension until "Count this" is tapped.
- 24: fixed but for two: how large the business income deduction is, and the two extra rules for gifts from an IRA.
- Open: 3 (squeezed words when net worth is a range), 5 (the name cut at 390), 7 (26 px "i" buttons), 8 (39 rows in one list), 10 (the weather result below the questions), 23 (long cards).

## Re-test

Done on Dec 27 2026 on a clean checkout at commit `9423b633`, folder `game/`, port 8817, at 390 and 1280, by a tester who did not build the game. Same four players, put in as saved games. Every host but this machine was stopped (the font host and the live database host were asked for and stopped). No code was changed. Screenshots: `/tmp/claude-0/s/858274643774/scratchpad/gametest5/shots/`.

### Counts

| | Fixed | Partly | Not fixed |
|---|---|---|---|
| Blockers (4) | 4 | 0 | 0 |
| Majors (10) | 6 | 4 | 0 |

New in this re-test: 1 blocker, 3 majors, 6 minors. The blocker is in the new Saver's Match card.

### The 4 blockers

1. **Fixed.** By hand, Ben with $4,000 from 65: 27 years of $51,600 at 4%, plus 2 years of $3,600, is $844,961. Ana with $2,000: 39 years of $34,800, plus 2 years of $10,800, is $685,953. Both are on the FIRE dashboard and on Check the math twice, to the dollar. For all four players and pensions of $0 to $5,000 the number never goes up, and the age never gets later. `pen-ben-390.png`, `pen-ana-390.png`
2. **Fixed.** Link 2 says a deducted IRA is added back for the Roth line. Publication 590-A, Worksheet 2-1, does add it back, with the student loan interest deduction. `ch-pretax-cora-390-full.png`
3. **Fixed.** Cora, 61: $25,500 + $11,750 = $37,250, and $75,000 + $11,750 = $86,750. Both cards show both. The space stays $49,500. `pr-bigbackdoor-cora-390-full.png`, `pr-solo-cora-390-full.png`
4. **Fixed.** Bronze and catastrophic plans count since January 2026, through the marketplace or not. The IRS page says the same. `pr-hsalater-cora-390-full.png`

### The 10 majors

1. **Fixed.** Check the math twice shows the retirement and coast numbers of the other screens, for all four.
2. **Partly.** Home, the debt plan and Check the math agree (Ana July 2035, the couple March 2028 for costly debt). The Map does not. See new major 1.
3. **Partly.** The plain number has one age everywhere (75, 60, 69, 61). For Ben, Cora and the couple the reason beside it is right. For Ana it is not. See new major 2.
4. **Fixed.** "$7,800 at up to 26%".
5. **Partly.** No cash answer reads "not known yet" on all four screens. But Home and other screens still count it as zero, and a debt that was never asked about still reads "$0, Nothing here". See new major 3.
6. **Fixed.** Ana's list has no "Read these first" group. Ben and Cora no longer get the loss card there.
7. **Fixed.** Home after "Put it back" is the same as Home before, word for word, at 390 and 1280. `m7-back-390-full.png`
8. **Partly.** Three of four steps land well. "Ask before you renew" has the button "See your notice date", and lands on The next few months, which has no notice date and no place to put one. `m8-renting-3-lands-full.png`
9. **Fixed.** Each exception of Part B is there. The card that was added with it, the Saver's Match, has a wrong income line (the new blocker).
10. **Fixed.** "pension" finds What it could be, the FIRE dashboard and Your tax view.

### The Saver's Match by hand (IRS Notice 2026-48)

| | By hand | The card | The Notice |
|---|---|---|---|
| Single, $30,000, nothing before tax | 50 x 9,500 / 15,000 = 31.67, down to 31. 50 less 31 = 19%, up to $380 | 19%, $380 | Example 1: 19% |
| Couple, $63,000, nothing before tax | 50 x 22,000 / 30,000 = 36.67, down to 36. 50 less 36 = 14%, up to $280 each | 14%, $280 | Example 2: 14% |
| Single, $36,000, with $3,600 into a 401(k) before tax | Income counts as $36,000. No match | **11%, up to $220** | Q&A B-3 and B-4 |
| Single, $30,000, with $2,400 before tax | 19%, up to $380 | **27%, up to $540** | Q&A B-3 |
| Couple, $75,000, with $6,000 before tax | Over $71,000. No match | **4%, up to $80** | Q&A B-3 and B-4 |

### New or still open, by rank

**Blocker**

1. **Saver's Match: the income line leaves out money that the IRS adds back.** The card uses pay less what goes in before tax. Notice 2026-48, Q&A B-3, says the income for this match is adjusted gross income PLUS pre-tax money put into a plan at work PLUS a deducted IRA. So the people the match is for, those who save in a 401(k), read a match that is too large, or one they do not get. It also puts the card under "Read these first" for them. `match-pre-36000-390-full.png`, `match-pre-75000-1280-full.png`

**Major**

1. **The Map shows a second debt-free date and a second coast date, with no word on why.** All widths.

   | Player | Debt-free: Home | Debt-free: Map, era 3 | Coast: status, on Home and the Map | Coast: Map, era 7 |
   |---|---|---|---|---|
   | Ana | July 2035 | May 2038, age 37 | none | none |
   | Ben | now | reached | Feb 2031 | Sep 2032, age 44 |
   | Cora | now | reached | reached | Aug 2027, age 62 |
   | The couple | March 2028 | Feb 2027, age 35 | May 2033 | March 2035, age 43 |

   Both coast dates stand on the same screen. Home says "if all the money left goes there" for the couple; the Map does not. Trips and the journey, and You and people like you, repeat the era dates. `tab-map-ben-390-full.png`, `era3-ana-390.png`, `era7-cora-390.png`
2. **Ana: the reason for "age 75" next to "no FI age" is the wrong one.** What it is and the FIRE dashboard say that the plain number leaves out Social Security. Counting that makes her number smaller ($780,506), so it should come sooner, not never. The real reason is that her plan pays the card and fills the emergency fund first, and the plain rows do not. No screen says so, and What it is never says that her own plan has no age yet. `whatitis-ana-390-full.png`, `fire-ana-390-full.png`
3. **A blank still reads as zero, on Home too.**
   - Ana, cash not answered: Home, Your numbers, "Months of cushion 0 mo", marked Close and not Guess. Am I okay: "Your bills are covered for under a month. You would need to borrow for it today", also Close. Insurance needs: "your cushion of $0". Daily challenge: "You have 0.0 months of spending in cash today". What depends on what: "Your cushion 0 months". Our household: "$0 cash". If the pay stopped: "under a month".
   - A real new player after the four opening taps, debts not asked: Home says "Not asked yet", which is right. Then What you own: "You owe $0, Nothing here". Which account next: "High-interest debt, Done ✓". Our household: "$0 owed". What each debt costs you: "$0". Trips: "Debt free: $0 owed, reached".
   - `z-homeopen-ana-full.png`, `z-okay-ana-full.png`, `z-ownowe-real4-full.png`, `z-nxa-real4-full.png`

**Minor**

1. Renting well, step 4: no notice date where the button lands (rest of major 8).
2. "Use a loss to lower the tax" now says a stopped loss "is then added to the price of the new one, for later". Not when the new one is bought in an IRA: Publication 550 leaves that case out, so that loss is gone. The Watch line names the IRA but says only that it can "break the rule".
3. Saver's Match: "It is paid into the account and not to you" is not so for a match under $100, which can come as a refund (Q&A D-2). The match also cannot go straight into a Roth account (Q&A D-1). The card says neither.
4. The 401(k) total "stops at $75,000". It also stops at your own pay, which matters for a small business (one-participant page: up to 100% of pay for the worker's part).
5. "A low-income year" and "Move money to Roth": from 65 the standard deduction is larger. Not said, and those are the years after work the card is for (Rev. Proc. 2026-35, Sec. 3.15).
6. Best case, likely, worst case, Show the math: "The amount you need for work to be optional is the same on all three lines." It is not: Ben needs $853,579 at 56 and $817,967 at 58.

### One number, one answer: the seven screens

- Retirement number: one for each player on Home, Map, FIRE dashboard, Plan report and Check the math ($780,506, $1,074,570, $746,350, $1,689,039). The plain number is always next to words that say what it leaves out.
- Coast number: one for each player ($53,159, $175,932, $443,525, $201,815). The coast date is not (major 1).
- Work-optional age: none, 56, 62, 57 on every screen, Best / likely / worst too. The plain age is named as the plain way. Only Ana's reason is wrong (major 2).
- Debt-free date: not one (major 1).

### Every row of the Menu, on an empty game

All 125 rows were opened by script, each from its own row in the Menu, at 390 and 1280, on two games: nothing answered, and only income answered. Then again at 390 on a real new game after the four opening taps, the same game with an income, and the four players.

| Looked for | Hits |
|---|---|
| Console or page errors, "Something broke" | 0 |
| undefined, NaN, null, Infinity | 0 |
| Sideways scroll | 0 |
| Red in text, borders, backgrounds, drawings (emoji not checked) | 0 |
| Em dashes | 0 |
| A blank shown as zero | See below |

Blank as zero, nothing answered (and the same with only income):

| Row or screen | What it says | Picture |
|---|---|---|
| Home | "Free of costly debt: Now", and "Debt-free date: Now, Exact", while net worth is -$7,000 because of a guessed debt | `z-homeopen-blank-full.png` |
| Money audit score | "High-interest debt, $0, None, Full points" | `z-audit-blank-full.png` |
| Which account next | "High-interest debt, Done ✓" | `z-nxa-blank-full.png` |
| What each debt costs you | "$0. You don't owe anything the game knows about" | `z-owed-blank-full.png` |
| Insurance needs | "your cushion of $0" | `z-cover-blank-full.png` |
| Strengths and your element | "0 months of cushion" (marked Guess) | no picture kept |
| Our household; If the pay stopped; What depends on what; Daily challenge; Trips | $0 cash; $0 / $3,600 = 0.0 months; 0 months; 0.0 months; $0 owed, reached | the same screens for Ana: `z-house-ana-full.png`, `z-ladder-ana-full.png`, `z-dep-ana-full.png`, `z-lsopen-ana-full.png` |

This "nothing answered" game is one the script made. Closing the opening leaves a player on the start page, so a real player gets the four-tap game above.

### The tax words, read once more

Read in full: the 5 chains and the 16 cards. Opened again on www.irs.gov: Notices 2026-48 and 2026-66, Rev. Proc. 2026-35, Publications 550, 590-A, 590-B and 969, the one-participant page, the child credit page and the Working families page. One wrong rule (the blocker) and four gaps (minors 2 to 5). The new sentences on Medicare and the HSA, the Roth catch-up over $155,000, the $2,500 of pay for the child credit, the $12,600 of investment income and "cannot be undone" are right. Still open from before: how large the business income deduction is, and the two extra rules for gifts from an IRA.

### What I could not test

- A real phone, Safari, Firefox, the light look, a real coach account, state tax rules.
- The rows for a coach and for the admin.
- Only the first screen of each Menu row was opened on the empty games, with its closed parts opened. Buttons deeper inside were not pressed.
- How the Saver's Match will be claimed: Notice 2026-48 says the final rules and the form are still to come.

## Fixes after the re-test

Done on Dec 27 2026. Every item has a check in `game/tests/after-the-retest.js`, run on the code of before first: 49 checks failed there, all pass now. The IRS pages were opened on Dec 27 2026.

- **Blocker, Saver's Match.** The income now has pre-tax money into a plan at work and a deducted IRA in it (Notice 2026-48, Q&A B-3, page 16). Single $36,000 with $3,600: no match (was 11%). Couple $75,000 with $6,000: no match (was 4%). Single $30,000 with $2,400: 19%, up to $380 (was 27%).
- **Major 1, one debt-free date and one Coast date.** The Map, the route, the journey and You and people like you read the debt plan and the plan run. Ana debt-free July 2035 everywhere (the Map said May 2038). The couple March 2028 everywhere (the Map said Feb 2027). Ben Coast Sep 2032 everywhere (the status said Feb 2031). The couple Coast March 2035 everywhere (the status said May 2033). Cora: Coast number reached, and the Map says that the era opens when her cushion is full. "With all the money left going there" is a what-if beside the date.
- **Major 2, Ana's 75.** What it is and the FIRE dashboard say that 75 is for the plain number, that her own plan has no age yet, and why: it pays the card ($7,800) and fills the emergency fund first. Checked: without the card and with a full fund her plan has an age (65).
- **Major 3, a blank is not a zero.** One helper, `balKnown` in `game/core/engine-profile.js`, says if cash, investments or debts were answered; `balTxt` writes the amount or "Not known yet". It now knows that the four opening taps do not ask about debts. Used by Home, My Money, Key numbers, Am I okay, Insurance needs, the daily challenge, What depends on what, Our household, Households together, If the pay stopped, Fire drills, Break in case of emergency, Which account next, What each debt costs you, the debt plan, the journey, Quest mode, Ledger, the statement, Got extra money, Life event blocks, Taking money out, One page for a planner. Net worth with a part missing is a Guess and names the part.
- **Minor 1.** Renting well: the steps say to put the notice date in the calendar on your phone; the button says what it opens, your next few months. The game has no place that holds a date like this.
- **Minor 2.** A loss bought back in an IRA or a Roth IRA is gone (Publication 550, Wash Sales).
- **Minor 3.** The match cannot go straight into a Roth account (D-1); under $100 it can come as a refund (D-2).
- **Minor 4.** The 401(k) total also stops at your pay (one-participant plan page), on both cards.
- **Minor 5.** From 65 the standard deduction is $2,100 more for a single person and $1,700 more for each spouse (Rev. Proc. 2026-35, Sec. 3.15), on the card and in the chain.
- **Minor 6.** Best case, likely, worst case: Show the math gives the amount needed on each line and says why they differ.
- **What's built.** "The 10 levels"; one plan, two phones is built and waits on a database file that only the owner can run; city tax is in Your tax view.

Two tests of before had the second Coast date in them (`fi-ratio-and-coast-card.js` 3 months, `fire-statuses.js` rcCoast). The sum is redone by hand in each: the emergency fund takes months 1 to 6, so 9 and 13 months.

Still open: the plan run takes the smallest debt payment out of the money left although spending may hold it already, so an age of a player with debt can be later than the debt plan implies. Changing it moves the age of every player with debt, so it waits for the owner.
