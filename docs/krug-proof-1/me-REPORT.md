# Usability test: the place called Me (Krug think-aloud)

Tester area: `#/me`, Profile `#/profile`, Share `#/share`, Learn `#/skills`, Quizzes `#/quiz`, Export `#/export`,
Settings `#/settings`, Glossary `#/glossary`. Branch `beta`, 26 Dec 2026. Not signed in, no network (the walk blocks
every host but this machine, as `tools/e2e/local.cjs` does). Widths: 390x844 and 1280x800. Nothing in the repository
was changed.

Files: script `drive.cjs` (usage in its first lines; state per household and width in `state/`), screenshots in
`shots/`, exported files in `downloads/`. All under /tmp/claude-0/s/858274643774/scratchpad/krug/me/.

What only needs a sign-in (noted, not findings):
- Settings shows one card, "Sign in to see your settings", and nothing else.
- Share offers "Save your plan" (goes to the sign-in screen). I could not see what sharing looks like after sign-in.
- "Save" on Profile goes to the same sign-in screen.
- One slip of mine: on the sign-in screen I tapped Continue once with both boxes empty. Nothing was typed and the
  network was off, so nothing left the machine. It produced finding 17.
- The Excel export loads its spreadsheet tool from a CDN. With the network off the app says so in plain words
  ("The spreadsheet tool could not load. Check the connection and try again. The CSV file needs no connection."),
  which is right. I then served that one file from `node_modules` to test the real export.
- The only console error on any Me page was the blocked request to the database host. One page error: finding 18.

## 1. Households and tasks

Totals: 15 tasks. Done 6, done with trouble 6, failed 2, stopped at the sign-in 1.

### A. `family-home`: 23, gig work plus a job, lives with parents for free, owes family $4,000 (phone first)

| # | Task, in the person's words | Result |
|---|---|---|
| A1 | "I just turned 24. Fix my age." | Done |
| A2 | "Mum wants to see I am paying her back. Can I show her my plan?" | Done with trouble |
| A3 | "The home screen says 'big e'. What is that?" | Done |
| A4 | "I want to learn the basics. Where do I start?" | Done with trouble |
| A5 | "A quiz sounds fun. Let me do one." | Done |

- A1. Me, Profile, About you, Change beside "Your age". Lands on the age question with "18 to 24" lit and a box holding
  23. Typed 24, "Use this", back on Profile and the summary line reads 24. Hesitated once: the box has no label and sits
  above its button, not beside it. The Undo toast is cut short ("Undo: answer to ...") and lies over "After work
  stops" (finding 14). About you had closed again, so I had to trust the summary line.
- A2. Tapped Share because that is the word for it. The page says "Who can see your plan, and a copy to keep" and
  then shows no one and no way to add anyone: only "Save your plan" and "Export". "Save is not share. Do I need an
  account to show my mum?" Nothing says. Went to Export, read past a spreadsheet card and an import card, and found
  "One-page plan, to print or save as a PDF" last. That page is good and its numbers add up ($2,300 in, $1,350
  spending, $400 to debt, $550 left; 0.8 months of cushion from $1,400).
- A3. Glossary is the last row of Me. 62 words, A to Z, tap to open. "Big e" is there and reads well. Looked for
  "emergency fund" under E first (the one-page plan calls it that) and it is not there (finding 22).
- A4. Tapped Learn. The page has no title "Learn". It opens with "LEVEL 5 OF 9 · 0 SKILLS DONE" and "Big e (Rule of
  5)". "Is this the right page? Rule of 5?" The three "skills that move your step" are Save your first $1,000 (I
  already have $1,400 and the app knows), Get renters or home insurance (I live with my parents) and Move savings to
  a high-yield account. Below is "The whole skill tree": 25 groups of 25, all "0 of 25". Nothing to read or learn
  from, only "I did this" buttons. Tapped one: the row vanished and a toast "Skill: Save your first $1,000" sat over
  the next button for more than 7 seconds. I would stop here.
- A5. Quizzes: 14 cards. "FI Address" looked chosen already (brighter border), see finding 13. Took Build a Snack
  Plate: "Seven picture taps" has no pictures, but seven quick taps and a result ("You are The Hot Sauce") came
  easily, and the list then shows "Yours: You are The Hot Sauce". The small print "Close read. Playful: for fun. A
  game lens, not a test." meant nothing to me.

### B. `three-adults`: couple, 44 and 43, own their home, a brother pays $700 a month (laptop first)

| # | Task | Result |
|---|---|---|
| B1 | "Check the app has my brother right, and put his real name in." | Failed |
| B2 | "I want my partner to see this plan too." | Stopped at the sign-in |
| B3 | "Give me a spreadsheet of all this for our records." | Done |
| B4 | "We already do some of these. Let me tick off what we have done." | Done with trouble |
| B5 | "Do a quiz and follow what it tells me to do next." | Done with trouble |

- B1. Profile says "Everything you have told the app". Opened every section. The brother is nowhere: "Who it covers"
  reads "The two of us", "Who you support" reads "A partner", and his $700 is a line called "Family help". There is
  no list of people and no name to change. Gave up. Also noticed "Rent and utilities $2,900" although we own
  (finding 10), and "Other money in: 1 listed" with a button that says "Answer" (finding 16).
- B2. Share shows "Save your plan" and "Export" only. Save opens the sign-in. Nothing on Share says that a partner or a
  coach can be added, or that an account is what makes that possible (finding 4).
- B3. Export, "Export to a spreadsheet", then a choice of Excel or Google Sheets with "Pick the program you will open
  it in". Both gave a file; the Google choice adds two clear lines on how to open it. CSV and Copy also work. The
  spreadsheet is clean (three tabs, no broken cells). The CSV is less so (finding 11).
- B4. Learn, opened "Family money", tapped "I did this" on "Have a regular money date". The group snapped shut and
  the page jumped to the top. I had to find the group and open it again to see the tick. The done line reads "Done
  2026-12-26" and has no way to take it back (finding 7). The three lead skills are the same three the 23-year-old
  got, including "Save your first $1,000" for a household with $14,200 in the bank.
- B5. Money Letters, 12 taps, result "KPGS: the Keeper". "Next: Open the Financial Ops and Tooling skills" is plain
  text, not a link, and Learn has no group by that name (finding 9). Went to Learn anyway: nothing there had changed.

### C. `two-states`: 36, rents, lives in one state and works in another (phone and laptop)

| # | Task | Result |
|---|---|---|
| C1 | "Tell the app I live in one state and work in another." | Failed |
| C2 | "I changed two numbers in the spreadsheet. Bring them back in." | Done |
| C3 | "What does this keep about me, and how do I wipe it from this browser?" | Done with trouble |
| C4 | "My accountant wants the numbers. Send a file." | Done with trouble |
| C5 | "What is a marginal rate? What counts as take-home?" | Done |

- C1. Profile, Pay and taxes, "State for taxes: Answer". The screen shows the word "null" in the top left corner
  (finding 3). Four choices: New York City, New York State, a state with no income tax, Another state. No way to say
  two. Tapped "Another state" and was dropped back on Profile at once, never asked which state. Only by reopening Pay
  and taxes did I see a new line, "State tax rate: Not answered yet". That screen asks "About what is your state's
  income tax rate? The rate on your top dollars." I do not know that number for either state. Guessed 6%.
- C2. Exported, changed Food and Checking in the file, "Pick the changed file". The page listed "Food: $650 to $700"
  and "Checking: $4,800 to $5,300" and a button "Bring these in (2)". After it: "2 changes are in your plan now" and
  "Undo: bring my old plan back". Profile showed both. A wrong file gets "That file could not be read as a
  spreadsheet, so nothing was changed." The best flow in the area.
- C3. Tried Settings first: "Sign in to see your settings". No account, so a dead end. Found two small text links at
  the very bottom of Profile. "What is kept, and how to delete it" opens a long page about "SLAM the Game" that says
  what is stored is "your email address and your saved game" and that I can "delete your account on this page". I
  have neither. Its only way back, "Back to the game", opened a start screen for a different product with a Start
  button, and for a moment I believed my plan was gone (finding 5). Browser Back and then "Start over", "Tap again to
  clear every answer on this device", did wipe it.
- C4. Share has no send. Export, "Download as a CSV file". The file's answers are codes ("two_weeks", "m1", "okay"),
  not words (finding 11). The spreadsheet is the better file to send.
- C5. Glossary, tapped "Marginal rate" and "Take-home pay". Clear. At 1280 the left menu had gone and a phone tab bar
  sat at the bottom of the laptop screen (finding 12).

## 2. Findings, most serious first

Screenshots are in /tmp/claude-0/s/858274643774/scratchpad/krug/me/shots/.

**Blocks the task**

1. **A second person in the home cannot be seen or changed on Profile.** Profile, both widths, `three-adults`. The
   plan holds a person named "Brother"; Profile ("Everything you have told the app") has no line for him. His share
   shows as "Family help $700 a month" and the home reads "The two of us". Expected: a line for each person in the
   home, with Change. `ta-l-b-full-profile.png`, `ta-l-c-full-profile-all.png`
2. **Two states cannot be said, and "Another state" never asks which.** Reached from Profile, Pay and taxes, at 390
   and 1280, `two-states`. One answer only; "Another state" returns to Profile with no follow-up; a new line "State
   tax rate" appears unannounced inside a closed section and asks for "the rate on your top dollars". Expected: pick
   the state by name (the app looks up the rate), a way to say "I work in a different state", and the follow-up
   asked straight away. `ts-p-b-01-click_Help_with_this.png`, `ts-p-d-03-click_Answer.png`

**Slows the person**

3. **The word "null" is printed at the top left** of the state question and the state rate question, 390 and 1280.
   `ts-p-b-01-click_Help_with_this.png`, `ts-p-d-03-click_Answer.png`, `ts-l-e-01-goto_q_state_from_profile.png`
4. **Share does not share.** Share, both widths. The line under the title promises "Who can see your plan"; the page
   shows nobody and no way to add anyone, only Save (sign-in) and Export. Nothing says an account is needed or what
   sharing gives. Expected: one sentence ("Nobody but you. With a free account you can let a partner or coach see
   it.") and the print page offered here. `fh-p-j-03-click_Share.png`
5. **"What is kept, and how to delete it" leaves the app** for `/game/privacy.html`, a 7,500px page about "the game",
   an email address and an account the person does not have. Its only link back, "Back to the game", opens the Game's
   start screen, which reads as "your plan is gone". Profile, both widths. Expected: a short answer inside the app
   for someone with no account ("Your answers are in this browser only. Start over clears them.") and a way back to
   Profile. `ts-p-e-08-click_What_is_kept_and_how_to_.png`, `ts-p-f-03-click_Back_to_the_game.png`
6. **Settings holds nothing for a person with no account**, and the two things that person looks for there (clear my
   answers, what is kept) are small text links at the foot of Profile, 28px tall on a phone. Settings, both widths.
   `fh-p-u-04-click_Settings.png`, `ts-p-g-02-click_Start_over.png`
7. **Learn: "I did this" loses your place, cannot be undone, and its toast lingers.** Tapping it inside an open
   group closes the group and jumps the page to the top (scroll 1123 to 0 at 1280). A done skill shows "Done
   2026-12-26" with no way to take it back. The toast "Skill: Have a regular money date" does not say what happened,
   stays more than 7 seconds and lies over the next row. `ta-l-h-03-click_I_did_this.png`,
   `ta-l-h-05-click_Family_money.png`, `fh-p-q-05-wait.png`
8. **Learn is not what its name says, and does not fit the household.** No title "Learn"; the heading is "Big e (Rule
   of 5)" with no "i". Nothing to read: 625 rows (25 groups of 25), each with a bright blue "I did this". The three
   lead skills were identical for the 23-year-old and the couple: "Save your first $1,000" (they hold $1,400 and
   $14,200), "Get renters or home insurance" (one lives with parents for free). Groups like "Owning property" and
   "Living off your investments" sit open to someone with $1,400. `fh-p-o-full-learn.png`, `ta-l-h-01-goto_skills.png`
9. **A quiz's "one next step" is a dead end.** Money Letters result, 1280: "Next: Open the Financial Ops and Tooling
   skills" is not a link, and no group in Learn has that name. The small print says "The letters only change which
   skills lead"; Learn looked the same afterwards. `ta-l-i-full-letters.png`
10. **A homeowner's Profile says "Rent and utilities $2,900".** Profile, Spending, `three-adults` (answer "I own").
    The CSV calls the same line "Home: mortgage, property tax, insurance and utilities". `ta-l-c-full-profile-all.png`
11. **The CSV file speaks in codes and leaves money out.** Export, CSV. Answers read "okay", "two_weeks", "m1",
    "getting", "3"; "Who is this plan for?" is answered "yes". The "How sure" column is empty. The brother's $700 is
    not in the file, so the listed pay does not add up to "Take-home a month 10233.33".
    `downloads/three-adults-slam-plan.csv`
12. **Two Me pages change the whole frame on a laptop.** At 1280, Profile, Share, Learn, Quizzes and Export keep the
    left menu; Glossary and Settings (and the sign-in and the one-page plan) drop it for a Menu button, a Back
    button and a phone tab bar across the bottom. `ts-l-e-04-click_Take_home_pay.png`, `ts-l-e-08-click_Continue.png`
13. **Something looks chosen before you choose** (390, touch). After a tap, the item that lands under the same spot
    on the next screen has a bright border: "FI Address" on the quiz list, "An owl" on question 4 of Snack Plate.
    It reads as an answer already picked. The stylesheets have hover rules with no check for a touch screen; please
    confirm on a real phone. `fh-p-r-02-click_Quizzes.png`, `fh-p-t-03-sel_main_button.png`

**Polish**

14. **Toasts lie over things and one is cut short.** Profile 390: "Undo: answer to ..." is clipped and covers "After
    work stops". Export 1280: "Copied..." covers the One-page plan button; the CDN message covers the Google Sheets
    hint. `fh-p-i-02-click_Use_this.png`, `ta-l-f-05-click_Copy_to_paste_into_a_she.png`, `ta-l-f-04-wait.png`
15. **"1 thing to check" opens to "16 sharpening questions still open"** (20 for the couple). One or sixteen? The
    sections below count 25 "not answered" for the couple. "Sharpening" and "stand-ins" are the app's words.
    `fh-p-j-01-click_1_thing_to_check.png`
16. **"Other money in: 1 listed" has a button named "Answer"** and counts as "1 not answered yet", next to "Family
    help $700" (the same thing, shown twice). `ta-l-b-full-profile.png`
17. **Sign-in shows "Failed to fetch"** when it cannot reach the server, and sends an empty form without asking for
    an email first. `ts-l-e-08-click_Continue.png`
18. **Copy with the clipboard refused throws an error and shows nothing** (`NotAllowedError ... writeText`, uncaught).
    Export, 1280. No screenshot: nothing appears.
19. **The Me page is seven rows that all say "Open"**, with no line on what each holds (only Glossary explains
    itself). On a laptop it repeats the menu beside it word for word. `ta-l-a-02-goto_me.png`
20. **Export page order and words.** "Back to my plan" goes to Today, not back to Me or Share. "FIRE sheet", "My
    plan", "Over time" look like headings or links; they are the tabs of the file and nothing says so. "FIRE" has no
    "i". The simplest thing, the one-page plan, is last under "Other ways out". `fh-p-k-full-export.png`
21. **Copy that is the app talking to itself.** "Game lenses, not tests"; "Close read. Playful: for fun."; "Early
    read"; "Seven picture taps" (no pictures); "We guess your money superpower"; "The money sins" in lower case
    among title-case names; "Done 2026-12-26". `fh-p-r-02-click_Quizzes.png`, `fh-p-t-07-sel_main_button.png`
22. **Glossary gaps.** "Emergency fund" is not under E (it is an "also called" under Big e). The SPARKS entry leans
    on "Coast FI" and "FI". No search for 62 words. Today says "big e" and "big cushion", the one-page plan says
    "emergency fund", and the Glossary's "Cushion" means something else (months of cover). `fh-p-n-03-click_Cushion.png`
23. **No "i" and no "Show the math" on Me pages.** The Glossary says "In the app, an underlined word opens its
    meaning"; no word on Profile, Learn or Export is underlined (checked in the page). Profile totals ("$10,233 a
    month") have no "Show the math"; the question screen behind "Other money in" does show the sum, and well.
24. **Start over is two taps on the same spot** with no undo and no offer to export first. A double tap clears the
    plan. `ts-p-g-02-click_Start_over.png`, `ts-p-h-03-click_Tap_again_to_clear_every.png`
25. **Profile closes the section you were in** after each Change, so checking the new value takes another tap.
26. **Two numbers to ask the math owner about.** The emergency fund goal is 8.8 months ($51,920) for two steady
    paychecks but 4.6 months for the gig worker whose income varies; and moving the gig worker's age from 23 to 24
    raised the goal from $8,050 to $8,400. Both are shown consistently on every screen; they just look backwards.
    `sweep-three-adults-laptop-full-onepage.png`

## 3. Rule checklist

| Rule | Result |
|---|---|
| Buttons look like buttons | Pass, except "Start over" and "What is kept" (text links, finding 6) and the quiz "Next:" line that reads as a step but is not one (9) |
| Inputs have visible borders | Pass (age box, rate box, sign-in, name on the page) |
| Slim or collapsed by default | Pass on Profile, Glossary, Me. Learn is 625 rows behind 25 groups (8) |
| Tap over type | Pass (age ranges, rate chips, quizzes are all taps) |
| Every typed number has Guess / Close / Exact | Pass on the state rate. The age box has none (may be meant) |
| Every result has "Show the math" | Finding 23 |
| Money words have an "i" | Finding 23 |
| No red | Pass (checked colors on every screen; the sign-in error is orange) |
| No verdict words about the person | Pass. "on target" and "room to grow" on the one-page plan are about numbers |
| No em dashes | Pass |
| Copy from the person's side, plain words | Findings 15, 20, 21, 22 |
| No "probability" | Pass |
| No NaN, undefined, null, empty boxes | Finding 3 ("null") |
| Numbers make sense | Pass for income, spending, left over, net worth in all three. Finding 26 to ask about; 10 and 11 for labels |
| No sideways scroll | Pass on all 8 routes, 3 households, 390 and 1280 |
| Console errors | Only the blocked database request (expected); finding 18 |
| Machine-made filler | Findings 8 (625 skills, same three for everyone), 19 (seven "Open"), 21 (14 look-alike quizzes) |
| Dead ends | Findings 4, 5, 6, 9 |

## 4. What worked well

- Bring a changed sheet back: shows each difference, asks before changing, offers Undo, and a wrong file is refused kindly.
- Profile on both widths: every answer on one page, Change goes to the right question and comes back to Profile.
- Glossary definitions and the one-page plan read like a person wrote them, and the numbers agree across screens.
