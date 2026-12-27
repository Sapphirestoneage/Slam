# Testing the public site (SLAM-LADDER-1, Run 9)

Written Dec 19 2026 on the `beta` branch. This page says what was tested, what was found and fixed, what a script
cannot judge, and gives Eli a short script for two or three friends on their own phones.

## What an honest reading of this test is

The seven people below are scripted walks in a real browser at 360 wide, plus Claude reading the screenshots the way a
first-time visitor would (Steve Krug's "don't make me think" questions: what is this, what can I do here, where do I
start). No real person has used the site yet. A script finds what is broken. It does not find what is confusing to a
tired person on a train. The friend script at the end is the real think-aloud, and it is still to do.

## Think-aloud mode for a real tester (ML.5, Dec 27 2026)

Send the tester a link with `?think=1` at its end (for example `planner.html?think=1`, or any calculator page). A bar
named "Think aloud" stays open at the foot of every page of the web app in that browser: Bug, Idea or Confusing, a
line of words, "Send note". The bar does not close after a note, and each note carries the screen and the last three
taps, like any report. "Stop" on the bar (or a link with `?think=0`) turns it off. The game is not changed.

## How to run it

| Check | Command | Result on Dec 19 |
|---|---|---|
| Seven people and every page | `node tools/e2e/persona_walk.cjs` | all seven finished; 44 pages passed |
| The public site, tool by tool | `node tools/e2e/site_walk.cjs` | passed at 360: home, Library, 20 questions, quizzes, a statement file, a shared link |
| The account, Work with Eli, admin | `node tools/e2e/account_walk.cjs` | passed at 360 and 1280 |
| Content security policy | `node tools/e2e/csp.cjs` | 141 pages, nothing refused |
| Accessibility rules | `node tools/e2e/a11y_pages.cjs` | 139 pages, no rule broken |
| Every test | `node --test` | 2,246 tests, 2,236 pass, 0 failed (7 skipped, 3 to do) |
| The game's tests | `npm run test:game` | 176 files, 7,195 checks, 0 failed |

The layout walk (`node tools/e2e/layout.cjs`, 33 minutes) covers the older coach's planner and the start pages, not
the new public site. It ended with nothing overflowing, covered or unlabeled, and 16 small findings that this prompt
did not touch: nine placeholder texts 2 to 5px wider than their box in the planner (credit cards, income, taxes,
scenarios, assets), six rows of `start.html#/tune` whose buttons do not line up, and one dropdown on `debt.html`.

Add `WALK_OUT=some/folder` in front of a walk to keep a screenshot of every step.

## Before the launch: every test and walk on the merged branch (SLAM-LAUNCH-1, Dec 25 2026)

The branch `launch-1`: beta with main merged in (the five places, the one-page plan, US vs Israel, What to gather,
How far you've come). Nothing here needed the network or a live account. Widths: 390, 1280 and 1440 where a walk
takes a width; a walk with one width built in ran at that width.

| Check | Command | Result |
|---|---|---|
| The app's tests | `npm test` (the same run as `node --test`) | 2,443 tests, 2,433 passed, 0 failed, 7 skipped, 3 to do |
| The game's tests | `npm run test:game` | 176 files, 7,203 checks, 0 failed |
| Layout | `node tools/e2e/layout.cjs` | 34 screens at 1440, 1280 and 390, light and dark: 0 findings in all nine checks |
| Content security policy | `node tools/e2e/csp.cjs` | 148 pages, nothing refused |
| Accessibility rules | `node tools/e2e/a11y_pages.cjs` | 145 pages, no rule broken |
| The public site | `WALK_WIDTHS=390,1280,1440 node tools/e2e/site_walk.cjs` | passed at all three |
| The account, Work with Eli, admin | `WALK_WIDTHS=390,1280,1440 node tools/e2e/account_walk.cjs` | passed |
| Krug walk | `WALK_WIDTH=390` (then 1280, 1440) `node tools/e2e/krug_walk.cjs` | passed at all three, 50 pages |
| The weekly tip screen | `WALK_WIDTH=...` `node tools/e2e/tip_walk.cjs` | passed at all three |
| The tip box | `WALK_WIDTH=...` `node tools/e2e/tipbox_walk.cjs` | passed at all three |
| Menu and top bar | `node tools/e2e/nav_walk.cjs` | passed at 390 |
| File links | `node tools/e2e/invite_walk.cjs`, `invite6_walk.cjs` | passed at 390 |
| Start here | `node tools/e2e/start_walk.cjs` | passed at 360 |
| The calculator and tools page | `node tools/e2e/tools_walk.cjs` | passed at 360 |
| The next question | `node tools/e2e/nextq_walk.cjs` | passed |
| Seven people and every page | `node tools/e2e/persona_walk.cjs` | all seven finished at 360; 50 pages passed |
| The SLAM app | `node tools/e2e/app_walk.cjs` | passed (390, then 1280) |
| Sixteen made-up clients | `node tools/e2e/clients_walk.cjs` | every tab opens, one sheet each |
| A plan with lines left blank | `node tools/e2e/blanks_walk.cjs` | every address of the app at 390 and 1280: no blank line read as zero |
| Every page opened once | a script of this run, 149 pages at 390, 1280 and 1440 | no console error, no dead link, see below |

What did not pass at first, and what was done:

- **`game/intake/` (the form before a call) was blank**: "NOT_SURE is not defined". The engine is 17 files and the
  page loaded the first one. It loads all of them now, and `game/tests/pre-call-intake.js` compares the page with the
  demo's list. The same defect is on main today.
- **The game's Me tab listed built parts under "Coming soon"** (mentors and the judge, guilds, fire drills). They left
  the list.
- **The weekly tip's send button was not one big button on a wide screen.** `.st-btn.wide` had no rule. It spans its
  card at every width now.
- **Four walks had fallen behind the screens** and were brought up to date, with no check made weaker: the site walk
  (a cost box now holds a second, folded box for its yearly rise, and the walk took that box's chip for the answer),
  the invite walk (Settings is in the place "Me" of the menu, not under More), the app walk (Today shows one thing to
  do on a phone; the walk now also checks the whole list of three on Tasks) and the layout walk (the bar of a
  stand-alone page counts as a top bar, so the column heads of US vs Israel that ride flush under it pass).

Still true, and not fixed:

- `staples.html` (the owner's gallery of the planner's pieces, no public link) scrolls sideways at 390, and by 33
  pixels at 1280.
- Three older walks of the game do not pass, in the same way on main: `launch_walk.cjs`, `door_walk.cjs` and
  `flow_walk.cjs` (12 of 592 checks). They are not in the table above. Question 727 (f).
- One time, at 1440, the tip walk measured "Save changes" under 44 pixels high. It did not happen again in three more
  runs.
- "Coming soon" shows in one place on purpose: `game/session.html`, while Live Session Mode is off (`ELI-TODO.md`).

## The tip sign-up keeps the address, "App settings" (SLAM-INVITE-5, Dec 20 2026)

- **`test/mail-fn.test.js`** (new, 4 tests): the deployed file itself is run against a stand-in database and a
  stand-in email service. With no key: the address is kept, waiting, with the date of its yes; a second tap writes
  nothing; nothing is sent. With the key: each waiting address gets one confirm email and never a second; the tip
  list stays empty until the link is tapped; a tap puts only that address on the list; an email that fails goes back
  to waiting; unsubscribing removes the waiting row and a new yes starts again.
- **Door tests** (`test/doors.test.js`, 39 tests): a visitor, a signed-in person and a coach cannot read, add,
  change or remove a row of `tip_waiting`; the admin reads and cannot write; the mail function's role holds exactly
  the grants the function uses and no others.
- **The deployed mail function (version 4), asked live with the public key:** a tip sign-up answers
  `{"status":"waiting","kept":true}`; the same address again gives the same answer and still one row; "is sending
  on?" answers `not_set_up`; a made-up confirm link reads "That link does not work anymore"; reading or adding to
  `tip_waiting` as a visitor is refused (401). The one test row was then removed; the table and the email list are
  empty.
- **`node tools/e2e/tipbox_walk.cjs`** (new, 390 wide, passed; the mail function is a stand-in): the home page box
  says "You're on the list. We'll email you to confirm once tips start.", with no error and no date; the Tips page
  and Resources say the same; with email on it says "Check your email. One tap there confirms it."; with no answer
  it says so and keeps what was typed.
- **`node tools/e2e/nav_walk.cjs`** (390 wide, passed): signed in on the website, the three-bar menu's Account
  section shows "App settings"; the line is tapped and opens the app's Settings screen, which offers the app's
  sign-in; that screen says it is the app's own sign-in.
- **Checks:** full tests 2,327 (0 failed); app tests 314; game tests 7,197 checks (0 failed); CSP 147 pages, nothing
  refused; the invite, tip screen, account and site walks still pass; layout walk: the same 16 known findings
  (9 clipped, 7 column), none on a page this prompt touched.
- **Not tried:** a real confirm email and a real tap on its link (there is no email key), and the confirm and
  unsubscribe steps on the live database (the grant they need was applied in SLAM-INVITE-6, question 716).

Scores against `QA.md` (Claude's reading): the tip box passes all 12 at 390: one box, one button, one line that
says what happened. The app sign-in screen passes 11 of 12: the new line sits under an empty gap left for messages
(spacing, low).

## One address, the mail function deployed, the tip button, the Settings screen (SLAM-INVITE-4, Dec 20 2026)

- **The deployed mail function, asked live with the public key:** "is sending on?" answers `{"status":"not_set_up"}`;
  a result, a weekly tip sign-up and a brief each answer `{"status":"not_set_up","sent":false}`; sending a tip as a
  visitor is refused (403, admin only). After those calls the email list holds no test address, no tip is saved,
  and the queue still holds its 12 tips.
- **`node tools/e2e/tip_walk.cjs`** (390 wide, passed): the send button is there, switched off, with "Sending turns
  on when email is set up"; the walk also asks the deployed function and reads `not_set_up`. An opened tip says
  "Ends with the button "Open: 401(k) match"".
- **`node tools/e2e/invite_walk.cjs`** (390 wide, passed): the Settings card is gone from Profile; one row opens the
  Settings screen, which shows who is signed in, the switch and Sign out. Sam turns coach off and on there. Bo, who
  has seen his plan, opens Settings from the app's menu (Menu, More, Settings) and turns coach off and on.
- **Not walked:** the "Settings" line in the public site's three-bar menu (it is tested as a link to the app's
  screen), and the game's share links in a browser (the game's own checks cover them).

Scores against `QA.md` (Claude's reading): the Settings screen passes all 12: one switch, one button, extras folded
under "More", fits 390. The tip screen is as scored before (11 of 12).

## The weekly tip screen, the line for someone new, Settings (SLAM-INVITE-3, Dec 20 2026)

- **Door tests** (`test/doors.test.js`, 38 tests): the new table `tip_queue` is read, added to, changed and emptied
  by the admin only; a link that is not a page of the site is refused; a title of two lines is refused; a sent tip
  keeps its link and a visitor reads it; the undo runs and the migration runs again after it.
- **Live, as a visitor with the public key** (after both migrations were applied): `sent_tips` reads (200, an empty
  list); adding, changing and removing a sent tip are refused (401). `tip_queue` is refused on reading, adding and
  removing (401). Twelve tips are in the queue.
- **`node tools/e2e/tip_walk.cjs`** (390 wide, practice mode, passed): the admin opens the screen on "Next tip" with
  the title and the words in bordered boxes; edits the title and words and saves (still there after a reload);
  moves one tip down and another up, which makes it the next tip; adds a tip with its tool, edits it, removes it;
  the send button is there, switched off, and reads "Sending turns on when email is set up". Every tap target is 44
  high or more, nothing is wider than the screen, no console error.
- **`node tools/e2e/invite_walk.cjs`** (390 wide, passed): Sam, who is new, reads "Eli can see this plan. You can
  change that in Settings." on the join screen and again on the one-button screen, is not asked the question,
  lands on Profile, opens "Settings" at its foot and finds the switch "Eli can see this plan" on. Turning it off
  there turns coach off for the plan, and on again.
- **Not walked:** a real send (the email service is not set up), and the recap and calendar links in a browser
  (they are tested as functions for the workers.dev address and the real one).

Scores against `QA.md` (Claude's reading): the weekly tip screen passes 11 of 12. One main action (the wide filled
button); boxes with borders and their helper text below; the queue folded to titles; plain words; fits 390. Low:
after a tap on an arrow the screen redraws, so the keyboard's place goes back to the top of the card. The claim
screen and Settings pass all 12.

## Answers to 711 and 712: the question on the claim screen, Joined, sent tips, the bar (SLAM-INVITE-2, Dec 20 2026)

- **Door tests** (`test/doors.test.js`, 37 tests): the new table `sent_tips` is read by anyone and added to, changed
  or removed by nobody signed in or out. The invite test still holds that only the token's sha256 is stored.
- **Live, as a visitor with the public key** (after the invite migration was applied): the rows of `file_invites`
  are refused (401), adding a row is refused (401), `claim_file` is refused (401), and `peek_invite` answers a
  made-up token with `{"status": "not_found"}` and nothing else.
- **`node tools/e2e/invite_walk.cjs`** (390 wide, passed): the link goes through a redirect from `/app/join?t=` to
  `/app/join/?t=` as the host makes it, and still lands on the join screen with its token. Someone with a plan is
  asked "Let Eli see this plan?" with Yes picked; "Not now" leaves coach off, Yes turns it on, and nothing is
  taken before the button is tapped. A person who joined 31 days ago sits in the folded "Joined: 1" section.
- **`node tools/e2e/nav_walk.cjs`** (390 wide, passed): scrolling down the bar is 56px, scrolling up 200px the full
  bar is back mid-page, down again it slims again. The footer's place, the page's height and the scroll position
  are the same every time. At step 2, "Using your $4,000 a month." shows with Change, and Change asks again.
- **Not walked:** the line for spending that was already on file before the calculator opened (the same line, fed
  from the saved amount). It was read in the code, not seen in a browser.

Scores against `QA.md` (Claude's reading): the claim screen passes all 12; one main action (the filled button), the
question has exactly two answers and one is always picked. The People list passes; "Joined" is folded by default.

## The spending question, the slim bar and the admin page (SLAM-NAV-2, Dec 20 2026)

`node tools/e2e/nav_walk.cjs` walks a phone 390 wide; parts (5), (6) and (7) are new. Screenshots: `docs/shots/nav-2/`.

- **(5) A first-time visitor** taps "Max my Roth IRA", is asked what they spend a month (four ranges, a folded exact
  box, Skip, and the step's own Back), taps "$3,000 to $4,999" and sees a plan that aims at $48,000 a year. "80% of
  today" moves it to $38,400. The "i" on the grey invested amount says whose typical amount it is. "Show my chart"
  reaches the chart: 4 taps from the page.
- **(6) Another taps Skip:** the plan says in grey that it uses a typical $60,000 a year, shows no spending chips, and
  reaches the chart in 3 taps.
- **(7) The home page scrolled:** the bar is 63px at the top and 56px once the heading is under it; the tagline
  hides. The footer's place on the page, the page's height and the scroll position are the same before and after,
  so nothing jumps. Back at the top the tagline returns.
- **The admin page at 360:** `node tools/e2e/account_walk.cjs` has 0 findings (it had 1: the page ran 9px wide).

Scores against `QA.md` for the calculator's step 2, the top bar and the tips page (Claude's reading, not a person's):

| # | Category | Score | Note |
|---|----------|-------|------|
| 1 | Purpose clear | Pass | "About what do you spend a month today?" with one line on why it is asked. |
| 2 | One main action | Pass | Four taps of equal weight, Skip beside them; no filled button until the plan shows. |
| 3 | Plain words | Pass | |
| 4 | Buttons look like buttons | Pass | Skip and "Answer it" are bordered buttons. |
| 5 | Inputs and labels | Pass | The exact box has its label above and its helper below. |
| 6 | Collapsed by default | Pass | The exact box and each past tip are folded. |
| 7 | Fits 390 | Pass | Also 360 for the admin page. |
| 8 | Errors and dead ends | Pass | Skip is always there; a skipped question can be answered later. |
| 9 | Keyboard and screen reader | Pass | The "i" says whether it is open; the note is a note. |
| 10 | No red, no verdict words | Pass | |
| 11 | One right answer | Pass | The ranges never share an edge and cover every amount; Skip is the "I'd rather not say". |
| 12 | Nothing jumps | Pass | Measured: the page under the bar does not move when the bar slims. |

## File links: add a person, text the link, they join (SLAM-INVITE-1, Dec 20 2026)

Three things were tried.

1. **The database's rules** (`test/doors.test.js`, the last test, on a scratch database built from the migration):
   only the admin makes, reads or cancels a link; a visitor learns the name and the status and nothing else; the
   first look is stamped; the table holds the hash, not the token, and the hash is not a working token; a new person
   gets a coach-on plan; a second person gets "used"; the same person can finish a claim cut off half way; expired;
   cancelled; a new link works and the old one does not; someone with a plan keeps their plan and their coach setting.
2. **The words and the token** (`app/test/invite.test.js`): the token, its sha256 (the same one the database makes),
   the link, the text message, the status chip, and the QR code.
3. **The screens** (`node tools/e2e/invite_walk.cjs`, a phone 390 wide, 44 checks, passed): create, open, new
   sign-up, claim; the email confirmed on another device; the same link twice; expired; cancelled; a link replaced by
   a newer one; a link that never was; someone who already has a plan (their answers win); already signed in.
   The walk's database is a stand-in kept in the script, so it shows that the screens ask and say the right things,
   not that the live database does. The live flow has not been tried: the migration is not applied yet.
   Screenshots: `docs/shots/invite-1/`.

Scores against `QA.md` for the coach page's People card and the join page (Claude's reading, not a person's):

| # | Category | Score | Note |
|---|----------|-------|------|
| 1 | Purpose clear | Pass | "Add a person"; "Hi Sam, Eli set up your plan. Make a login to see it." |
| 2 | One main action | Pass | One filled button on each screen; the link card has the three asked for. |
| 3 | Plain words | Pass | No "invite", "token" or "claim" on screen. |
| 4 | Buttons look like buttons | Pass | "Text it" is a link drawn as a button, 56px high. |
| 5 | Inputs and labels | Pass | Borders show; the label sits above, the helper line below. |
| 6 | Collapsed by default | Pass | The name field and the QR code are folded away. |
| 7 | Fits 390 | Pass | No sideways scroll on the coach page, the join page, Profile. 1280 and 1440 not looked at by eye. Severity: low. |
| 8 | Errors and dead ends | Pass | Every link that does not work says so and offers a way on. |
| 9 | Keyboard and screen reader | Minor | The link card is announced (role status). The QR picture has a label but no text version beside it other than the link. Severity: low. |
| 10 | No red, no verdict words | Pass | |
| 11 | Privacy | Pass | The token is never stored, never in history, never sent to another service. |
| 12 | Speed | Pass | The invite screens load only when opened. |

## The walk of Start here and of "none" answers (SLAM-HOME-2, Dec 19 2026)

`node tools/e2e/start_walk.cjs` walks a phone 360 wide by 640 high. It passed. The script checks the words and the
links on every step. Whether a stranger understands them is Claude's reading of the screenshots, not a person's.

### What Start here loaded before

The button linked to `game/era/`. That page is drawn with the game's style sheet (its font, colors and pulse), has
no top bar, opens on a hero that says "The game turns it into your real picture", and its last button, "Start my
first move", opens the game's Home. The words "New game" were not found on any screen of that flow.

### (a) Start here, with no debt and no retirement account

| Step | What the person sees | Result |
|---|---|---|
| Tap "Not sure what to ask? Start here" | `find-your-era.html`: the top bar (logo, tagline, Questions, Quizzes, Work with Eli, Sign in) and question 1, "How old are you?". No intro screen. | Pass |
| Age: 30 to 34 | Question 2, monthly spending, in whole-dollar ranges | Pass |
| Spending: $3,000 to $3,999 | Question 3, how long cash would last | Pass |
| Cash: 1 to 2 months | Question 4, debts. Next is grey until something is tapped. | Pass |
| Debts: Car loan, then None of these | None of these clears Car loan. Tapping Student loans clears None of these. | Pass |
| None of these, Next | Question 5, invested | Pass |
| Invested: I'm not sure | Question 6, monthly saving (the typical amount for the age is used) | Pass |
| Saving: I'm not sure | Question 7, "Do you put the most the law allows into your retirement accounts each year?" The "i" explains a 401(k) and an IRA. | Pass |
| I don't have a retirement account | The result: the era (Debt Free), one sentence why, one first move with a button to `emergency-fund-size.html`, then Save this and Work with Eli. | Pass |
| Tap the first move | The emergency fund tool, with the top bar | Pass |

On every step: the word "game" is not on the screen, no link goes into `game/`, nothing runs off the side, and the
browser never asked for the game's page or its style sheet.

### (b) One headline quiz, "none" every time

Money personality, all eight questions answered "None of these fit me". Each question moved on. The result is the
card "No clear element yet", which names no element and still offers a next tool. The other four quizzes with new
answers (FIRE type, Money twins, Money Mirror, the New York quiz) were walked the same way while they were changed:
each reached a result that says nothing is in front, and Back one and Take it again still worked.

### Found and fixed on the way

- The era check's ranges shared their edges (the top of one was the bottom of the next). They are whole dollars now:
  "$2,000 to $2,999".
- "1 to 3 months" and "3 to 6 months" shared an edge. The five answers now read from "Less than 1 week" to
  "6 months or more".
- With eight chips in a row the last one ran off a 360 screen. The chips wrap.
- The age chips of six tools stopped at 60, so a person of 67 had no answer. Age is a box that takes any age.

### Known and left

- The printed QR code still opens the game's own era page (question 707b).
- The weekly tip answers "not switched on yet" until the Resend key exists and the mail function is deployed.
- Tools outside the public site still ask by taps only. They wait for the new look.

### Checks run for SLAM-HOME-2

| Check | Result |
|---|---|
| `node --test` (through `npm test`) | 2,264 tests, 0 failed (7 skipped, 3 to do) |
| `npm run test:game` | 176 files, 7,197 checks, 0 failed |
| `node tools/e2e/csp.cjs` | 144 pages, nothing refused |
| `node tools/e2e/start_walk.cjs` | passed at 360 |
| `node tools/e2e/layout.cjs` | nothing overflowing, covered or unlabeled; the same 16 small findings as before (nine placeholders in the planner, six rows of `start.html#/tune`, one dropdown on `debt.html`). One new finding, the card checker's "None of these" chip read as a column, was a chip row and the walk now knows it. |
| The touched pages at 1440, 1280 and 390 | nothing runs off the side |

### QA.md scores for the screens SLAM-HOME-2 touched

| Category | Start here (era check) | Home page | Tool questions | Quizzes | Work with Eli questions |
|---|---|---|---|---|---|
| 1 Works | None | None | None | None | None |
| 2 Right | None: one era rule, tested (`test/site-era.test.js`, the game's own checks) | None | None: same math, new answers tested (`test/ask.test.js`, `test/solo.test.js`) | None: open answers tested (`test/quizcore.test.js`) | None |
| 3 One answer | None | None | Low: Roth filing has no "I'm not sure" | Low: Quantum Collapse cushion has no "I'm not sure" | None |
| 4 Looks right | None | Low: the box where Eli's photo goes | None | None | None |
| 5 Obvious | None: question 1 is the first screen | None | None | Low: "?" in an FI Address needs its "Still open" line to be read | None |
| 6 Findable | None | None: Together is a header | Low: rent split is listed under Together, outside the count of 20 | None | None |
| 7 Easy | None: seven taps and one Next | None | Low: debt or invest needs one more tap than before | None | None |
| 8 Plain words | None | None | None | Low: "FIRE" has no gloss on its card | None |
| 9 Tells you | None: Next is grey until a tap, and a line says what to tap | Medium: the weekly tip is not switched on yet | None: over 168 hours and age 65+ say why | None: an open result says so | None |
| 10 Fits everywhere | None at 360; layout walk at 390, 1280, 1440 | None | None | None | None |
| 11 Fast | None: the engine's scripts, no chart | None | None | None | None |
| 12 Coachable | For Eli | For Eli | For Eli | For Eli | For Eli |

## The Krug walk of the new home page (SLAM-HOME-1, Dec 19 2026)

`node tools/e2e/krug_walk.cjs` walks a phone 360 wide by 640 high. It passed: three tasks, and the trunk test on 45
pages. The script says where the words are. Whether a stranger understands them is Claude's reading of the
screenshot, not a person's. Tasks 1 to 3 are in the friend script at the end for a real person to try.

| # | Task | What happened | Result |
|---|---|---|---|
| 1 | After 5 seconds on the home page, say in one sentence what the site is | The first screen reads, top to bottom: "Stress Less About Money. Free money tools, plus a real coach when you want one." then "What's your money question? Straight answers. Math shown. No sign-up." That is 31 words, with the search box and the first question button in view and nothing to scroll for. Claude's one sentence as a stranger: "Free tools that answer money questions and show the math, and a coach if I want a person." | Passed by script; a person has not done it |
| 2 | Find "how much car fits my pay" using only search | After the 12 keys of "how much car" the first result is "How much car fits my pay?". One tap opens a page with that name. Enter keeps the results on screen. A search that finds nothing says so and offers the full list. | Passed, after two fixes below |
| 3 | From a deep tool page, get to Work with Eli without Back | On the car tool with an answer on screen, "Work with Eli" is in the top bar. One tap opens it, marked as the section you are in, with "Book a free 45-minute call" on the first screen. | Passed |

The trunk test, on each of the 45 written pages at 360: the site's name and tagline, one page name, Questions,
Quizzes, Work with Eli and Sign in in one row with every link 44 high or more and none cut off, one section marked at
most, a top bar no taller than 120, and nothing wider than the screen. All 45 pass. No Menu button was needed.

### What failed on the way, and the fix

- Task 2 could not be done at all: the car tool was only in the older library, which the public site does not link
  to. It is now a tool of the public site (`how-much-car.html`) with a chart and "Show the math".
- Typing "ca" found every question that starts with "Can". Small words (can, how, much, my) are no longer searched.
- A tool page did not always show the name that was tapped: "Am I behind for my age?" opened a page named "Is my net
  worth keeping up with my pay?". Each page now shows the question as its name, with one short line under it.
- On the first draw the phone top bar squeezed the name into a column one word wide. The name now takes the first
  row and the four links take the second.
- "Questions" meant two things (the money questions, and "Questions and contact"). The second is now "Help and
  contact".
- Two older walks looked for the old list of 20 on the home page. They now tap the six buttons.

### Known and left

- "Start here" opens the era check in the game's own look, which has no top bar (question 703).
- The weekly tip box answers "not switched on yet" until the mail function is deployed (question 700).
- The older tool pages are not in search and do not have the top bar (question 702).

### Checks run for SLAM-HOME-1

| Check | Result |
|---|---|
| `node --test` (through `npm test`) | 2,252 tests, 0 failed (7 skipped, 3 to do) |
| `node tools/e2e/csp.cjs` | 142 pages, nothing refused |
| `node tools/e2e/krug_walk.cjs` | passed at 360 |
| `node tools/e2e/site_walk.cjs` | passed at 360 |
| `node tools/e2e/persona_walk.cjs` | seven people finished; 45 pages passed |
| `node tools/e2e/account_walk.cjs` | passed at 360 and 1280 |
| `node tools/e2e/a11y_pages.cjs` | 140 pages, no rule broken |
| `node tools/e2e/layout.cjs` | nothing overflowing, covered or unlabeled; the same 16 small findings as Run 9 (nine placeholders in the planner, six rows of `start.html#/tune`, one dropdown on `debt.html`), none on a page this prompt touched |
| `npm run test:game` | 176 files, 7,195 checks, 0 failed |

### QA.md scores for the screens SLAM-HOME-1 touched

| Category | Home page | Top bar (every page) | Search | Car tool | Work with Eli |
|---|---|---|---|---|---|
| 1 Works | None | None | None | None | None |
| 2 Right | None (words tested: `test/site-home.test.js`) | None (section marks tested) | None (tested) | None: same math as before, by `carFitsOf` | None |
| 3 One answer | None | None | None | None | None |
| 4 Looks right | Low: a marked empty box where Eli's photo goes | None | None | None | None |
| 5 Obvious | None | None | None | None | None |
| 6 Findable | Low: 14 questions are one tap away, in the fold or by search | None | Low: the older tools are not found | None | None |
| 7 Easy | None | None: one tap to any section | None: results as you type | None | None |
| 8 Plain words | Low: "FIRE" in a quiz card has no gloss | None | None | None | None |
| 9 Tells you | Medium: the weekly tip says "not switched on yet" until the function is deployed | None | None: says when nothing matches | None | None |
| 10 Fits everywhere | None at 360, 390, 1280 and 1440 | None at 360 to 1440 | None | None | None |
| 11 Fast | None: one small file for search | None | None | None | None |
| 12 Coachable | For Eli | For Eli | For Eli | For Eli | For Eli |

## The guided retirement calculator and the tools page (SLAM-TOOLS-1, Dec 19 2026)

`node tools/e2e/tools_walk.cjs` walks a phone 360 wide. It passed (60 checks). The script checks the words, the
numbers and the links on every step, and that nothing runs off the side. Whether a stranger understands a screen is
Claude's reading of the screenshots, not a person's. The screenshots are in `docs/shots/tools-1/`.

### (1) A 24-year-old taps "Max my Roth IRA" and fixes two guesses

| Step | What the person sees | Result |
|---|---|---|
| Open "Am I on track to retire?" | Step 1 of 7: five ways to start, each one tap. The top bar of the site. | Pass |
| Tap Max my Roth IRA | Step 2: $625 a month (the 2027 limit of $7,500), and the rest in grey marked Guess: age 30, $21,000 invested, stop at 68, about $64,400 a year, 7% growth, 4% withdrawal | Pass |
| See the chart | Step 3: a growth curve, the target line, "At this pace you reach $1,609,888 by 68, enough for $64,396 a year." and Show the math | Pass |
| Make it real: type age 24, tap an invested amount | Age reads Exact, invested reads Close. The chart and the sentence follow. The gap line shows dollars a year and years. | Pass |
| Go on | Starting six years sooner leaves no gap. The last screen has Save this, Share this and Work with Eli | Pass |

### (2) A 35-year-old starts from $80,000 a year and plays this or that

| Step | What the person sees | Result |
|---|---|---|
| Tap Start from the goal | Chips $40,000, $60,000, $80,000, $100,000 and a box for another amount | Pass |
| Tap $80,000 | The goal is kept; the saving is worked out (about $1,040 a month from 30 to 65) | Pass |
| Change age to 35 | A gap opens: about $25,100 a year short, or 5 more years | Pass |
| Find the leak | One bar that names the cause, "Starting later". One line: "Your biggest lever: ___. The one change that matters most: ___." | Pass |
| This or that | Two choices on a card. Each pick redraws the chart and the gap. The gap closed after 3 cards. | Pass |
| The plan | Every pick is listed. Share this leaves the amounts out unless the box is ticked. A reload keeps the plan. | Pass |

### (3) Income above the Roth IRA phase-out

| Step | What the person sees | Result |
|---|---|---|
| Max my Roth IRA, then Make it real | An income row (asked only when the plan uses a Roth IRA). No note before an income is given. | Pass |
| Income $200,000 | "a direct Roth IRA contribution may not be allowed", with an "i" that gives $158,000 to $173,000 for 2027. No advice. | Pass |
| Income $100,000 | The note goes away | Pass |
| Go on | The rest of the steps work the same | Pass |

### (4) Start here, as a person in era 6

Under 25, spends $2,000 to $2,999, 6 months or more of cash, no debts, $10,000 to $49,999 invested, saves $250 to
$499 a month, puts in the most allowed. The result is Quiet Quitting FI, and its first move opens
`on-track-to-retire.html`, the guided calculator. Pass. (`node tools/e2e/start_walk.cjs` still passes too.)

### (5) The tools page

A search box on top, then Most used (six cards), then Debt and credit, Spending, Home, Your future, Safety net,
Work and pay, Together. A card opens its tool. The home page has no count, and "See all questions" opens this page.
Pass.

### What failed on the way, and the fix

- The start buttons had their words centered, which read as five headlines. They are left-aligned now.
- At 360 the rows of "Make it real" wrapped the Change button under the value. A row is three columns now.
- A typed income did not redraw the Roth IRA note until the next tap. Leaving the box redraws it.
- The last screen repeated the answer sentence twice. One of them is gone.
- The page description of the calculator was longer than search engines show (170 characters). It is 161.

### Known and left

- The grey guess for what is invested does not follow a changed age (question 708e).
- "Most used" shows the fixed six until the count function is applied to the live database (question 708a).
- The HOME-1 scores below mention "the fold" on the home page. It is a button to the tools page now.
- No person has walked any of this.

### Checks run for SLAM-TOOLS-1

| Check | Command | Result |
|---|---|---|
| Every test | `npm test` | 2,286 tests, 2,277 pass, 0 failed (6 skipped, 3 to do) |
| The game's tests | `npm run test:game` | 176 files, 7,197 checks, 0 failed |
| Content security policy | `node tools/e2e/csp.cjs` | 144 pages, nothing refused |
| The pages are current | `node tools/site_pages.mjs --check` | 49 pages current |
| This walk | `node tools/e2e/tools_walk.cjs` | passed at 360 |
| Start here | `node tools/e2e/start_walk.cjs` | passed at 360 |
| The public site | `node tools/e2e/site_walk.cjs`, `krug_walk.cjs` | passed at 360 |
| Layout | `node tools/e2e/layout.cjs` | nothing overflowing, covered or unlabeled; the same 16 small findings as before (nine planner placeholders, six rows of `start.html#/tune`, one dropdown on `debt.html`), none on a page this prompt touched |
| Other widths | the calculator and the tools page at 390, 1280 and 1440 | nothing runs off the side |

### QA.md scores for the screens SLAM-TOOLS-1 touched

| Category | Guided calculator | Tools page | Home page | Roth or traditional | Rent split | Quantum Collapse |
|---|---|---|---|---|---|---|
| 1 Works | None | Low: Most used is the fixed list until the function is live | None | None | None | None |
| 2 Right | Low: the 2027 limits are as given, not read from the IRS | None | None | None | None | None |
| 3 One answer | Low: the invested guess does not follow the age | None | None | None | None | None |
| 4 Looks right | None | None | None | None | None | None |
| 5 Obvious | Low: "withdrawal rate" needs its "i" to be understood | None | None | None | None | None |
| 6 Findable | None | None | None | None | None | None |
| 7 Easy | None: one tap to a chart | None | None | Low: one more tap, nothing is pre-tapped | None | None |
| 8 Plain words | Low: "biggest lever" is Eli's phrase from the prompt; a stranger may not use it | None (headed "Tools" since SLAM-TOOLS-2) | None | None | None | None |
| 9 Tells you | None | None | None | None: says when it assumed On my own | None | None |
| 10 Fits everywhere | None | None | None | None | None | None |
| 11 Fast | None | None | None | None | None | None |
| 12 Coachable | None: Work with Eli is on the last screen | None | None | None | None | None |

## Catch-up, married Roth range, the guess that follows the age (SLAM-TOOLS-2, Dec 19 2026)

Part (3b) of `node tools/e2e/tools_walk.cjs`, a phone 360 wide. It passed. Read by script and by Claude from the
screenshot (`docs/shots/tools-1/retire-4c-catch-up-married.png`), not by a person.

| Step | What the person sees | Result |
|---|---|---|
| Open the calculator | The first screen names the catch-up: $8,500 more in a 401(k) ($11,750 at 60 to 63), $1,100 more in an IRA | Pass |
| Tap Max both | At the grey age of 30: $2,750 a month, $21,000 invested (Guess) | Pass |
| Age 50 | The invested guess is $133,000, still marked Guess | Pass |
| Age 55 | $239,000 invested; $3,550 a month; a note: "$8,500 more in a 401(k) and $1,100 more in an IRA. That makes $42,600 a year." | Pass |
| Age 60 | The note says $11,750 more in a 401(k) | Pass |
| Tap $100,000 invested, then age 55 | The amount the person set stays | Pass |
| Income $255,000, filing not given | The note speaks to both: filing on your own, and married filing together | Pass |
| Tap Married, together | "married, filing together, a direct Roth IRA contribution may be smaller than the full amount"; the "i" gives $250,000 to $260,000 only | Pass |
| The tools page | Headed "Tools", "Pick the question you have." | Pass |

Checks: `npm test` 2,291 tests, 0 failed; `npm run test:game` not run again (no game file changed); CSP 144 pages,
nothing refused; start walk and site walk passed at 360; layout walk: the same 16 small findings as before, none on a page this prompt touched.

| Category | Guided calculator | Tools page |
|---|---|---|
| 1 Works | None | None: reads the live count function; fixed six until 20 opens |
| 2 Right | Low: the 2027 numbers are as given, not read from the IRS; the invested table is not checked against the Fed's own | None |
| 3 One answer | None: the invested guess follows the age now | None |
| 4 Looks right | None | None |
| 5 Obvious | Low: the leak can show two "gives back" lines next to one cause, which takes a second read | None |
| 6 Findable | None | None |
| 7 Easy | None | None |
| 8 Plain words | Low: "catch-up" is the IRS word; the note says who it is for | None |
| 9 Tells you | None: the catch-up and the filing each have a note | None |
| 10 Fits everywhere | None at 360 | None |
| 11 Fast | None | None |
| 12 Coachable | None | None |

## The top bar, the label strip and the menu (SLAM-NAV-1, Dec 19 2026)

`node tools/e2e/nav_walk.cjs` walks a phone 390 wide. It passed. Taps are counted by the script. Whether a stranger
finds the labels obvious is Claude's reading of the screenshots (`docs/shots/nav-1/`), not a person's.

| Task | The path | Taps | Result |
|---|---|---|---|
| (1) The credit card payoff tool, by the strip only | Tools, then the card "How fast can I get out of credit card debt?" | 2 | Pass |
| (2) The same tool, by the three-bar menu only | Menu, Tools, Debt and credit: the tools page opens at that heading with the card on the screen. The card is the 4th tap. | 3 to see it, 4 to open it | One tap over the target (question 710c) |
| (3) Signed out: how to book the free call | Resources, Free Money Fit Call: the booking part of Work with Eli | 2 | Pass |
| (3) again, by the menu | Menu, Resources, Free Money Fit Call | 3 | Pass |
| (4) Guided calculator: change spending in Make it real | In `tools_walk.cjs`: the plan holds, $100,000 a year opens "short of $100,000", the age to stop and the savings stay, $40,000 closes it | not counted | Pass |

Also checked by the walk: the menu starts closed and every section starts folded; an X replaces the three bars;
opening one section leaves the others open; Escape closes the panel and gives the focus back to the button; Enter and
Tab work it from the keyboard; a tap outside closes it; search and the menu are 44px buttons; the five labels are on
one line at 390, each 44 high; the page's label is bold and underlined; the strip scrolls away and the bar stays; at
300 wide the strip scrolls sideways with a fade and still does not wrap; signed in, the label reads My account and
the menu lists My results, My plan, My Wrapped, Sign out; no public page links into `game/`.

### What failed on the way, and the fix

- A link to a tools category landed with its heading behind the bar. Linked parts now land under it.
- Three older tests and four older walks described the old bar (Back, "Questions", "Work with Eli" in the row). They
  now describe the new one.
- A word check flagged "the person behind this" on the Resources page. It reads "who made this".
- The tools page's card check counted the unseen quiz cards as too small. It measures the cards that show.

### Known and left

- By the menu the tool is 4 taps, not 3 (question 710c).
- The bar is about 80px high on a phone and stays on screen (question 710e).
- The "80% of today" chip was tested in the math, not tapped in a browser: the walk has no spending on file.
- `admin.html` runs 9px wide at 360 once the funnel shows (`account_walk.cjs`). It did before this prompt.
- No person has walked any of this.

### Checks run for SLAM-NAV-1

| Check | Command | Result |
|---|---|---|
| Every test | `npm test` | 2,299 tests, 2,290 pass, 0 failed (6 skipped, 3 to do) |
| The game's tests | `npm run test:game` | 176 files, 7,197 checks, 0 failed |
| Content security policy | `node tools/e2e/csp.cjs` | 146 pages, nothing refused |
| Accessibility rules | `node tools/e2e/a11y_pages.cjs` | no rule broken on any page |
| This walk | `node tools/e2e/nav_walk.cjs` | passed at 390 |
| The calculator and tools page | `node tools/e2e/tools_walk.cjs` | passed at 360 |
| Start here, the public site, Krug, seven people | `start_walk`, `site_walk`, `krug_walk`, `persona_walk` | all passed at 360 |
| The account | `node tools/e2e/account_walk.cjs` | 1 finding: the admin page, 9px wide at 360 (there before) |
| Other widths | twelve pages at 1440, 1280 and 390, menu fully open | nothing runs off the side; the panel fits the screen |
| Layout | `node tools/e2e/layout.cjs` | the same 16 small findings as before, none on a page this prompt touched |

### QA.md scores for the screens SLAM-NAV-1 touched

| Category | Top bar and strip | Three-bar menu | Quizzes page | Resources and Tips | Guided calculator |
|---|---|---|---|---|---|
| 1 Works | None | None | None | None | None |
| 2 Right | None | None | None | None | Low: four age bands of the invested table are still to check |
| 3 One answer | None | None | None | None | None |
| 4 Looks right | Low: the bar is about 80px on a phone | None | None | None | None |
| 5 Obvious | None | Low: "Tips" sits alone under the folded sections | None | None | None |
| 6 Findable | None: a tool in 2 taps by the strip | Low: a tool is 4 taps by the menu | None | None | None |
| 7 Easy | Low: no Back in the bar any more | None | None | None | None |
| 8 Plain words | None | None | Low: "Quick games" is still a heading | None | None |
| 9 Tells you | None: the page's label is bold and underlined | None: an X while open | None | None | None: a change shows as a gap |
| 10 Fits everywhere | None at 1440, 1280, 390 and 300 | None | None | None | None |
| 11 Fast | None | None | None | None | None |
| 12 Coachable | None | None: Work with Eli is the button at the foot | None | None: the free call is one tap | None |

## The seven people

| # | Who | Task | Taps | Result |
|---|---|---|---|---|
| 1 | A stranger who opens a shared quiz card | See what was shared, take the quiz, open the next tool | 10 | Done. The card shows the friend's type and "Find yours. 8 taps". Their own result has a next tool, sharing, a coaching line, and no dollar amount. |
| 2 | Two friends, the pair quiz | A finishes and sends a link; B finishes on another phone | 9 for A | Done. B sees a match percent, where they click, where they clash, one thing to talk about, and a link to send back. A's answers stay private unless A allowed them. |
| 3 | A guest with "Can I afford this apartment?" who then signs up | Tap the question, get an answer, Save this, make an account | 4 to the answer | Done. One sentence, a chart, Show the math, a next tool. After sign-in (practice mode) the number typed as a guest is in the account. |
| 4 | A FIRE person | The FIRE quiz, then the fee X-Ray | 11 | Done. The FI Address shows with each character explained. The fee answer has its math and the trust line. |
| 5 | An account holder | Unlock three ratios, open Wrapped and the life plan | 19 | Done. Three numbers open three ratios with an unlock moment. Wrapped has 6 to 10 cards and ends with a way to a human. The life plan asks for one number (age) and then shows each wish in days. |
| 6 | A coaching prospect whose goal has not moved | See the invitation, answer the questions, pick a time | 14 | Done. After 70 days with no progress the path says so and offers a human. Five taps, then the Calendly address, then the prep page. No price on any screen. |
| 7 | A visitor from a partner link (`?ref=moishehouse`) | Use a tool, then book | 7 | Done. The partner word is remembered on the next page and rides along to the booking. |

No quiz took longer than two minutes. The longest is 10 taps.

## The Definition of Done, screen by screen

Checked by script on each of the 44 pages of the public site at 360 wide: the SLAM logo at the top, a Back button
(every page but the home page), nothing wider than the screen, no console error, no em dash, the line "Coaching and
education, not investment advice", no text under 12px, and something to tap (no dead end). All 44 pass.

Checked by script on every tool and quiz result: one sentence first, a chart, "Show the math", where the idea comes
from, a next tool, Save this (tools) or sharing and "Email me my full result" (quizzes).

Point 6 of the Definition of Done ("Eli could send it to Jonathan Mendonsa without saying it's still rough") is a
judgment only Eli can make. Claude's own reading: the home page, the tools, the quizzes and Work with Eli are at that
bar; the account is plain and correct but has had the least real use.

## What was found and fixed in Run 9

| Severity | Where | What was wrong | Fix |
|---|---|---|---|
| High | Spending map | The question promised "where does my money actually go" but only took three typed numbers | It now reads a statement (CSV, PDF, Rocket Money, Monarch) on the device and shows its math |
| Medium | My path | "Get the full match" and "Pay off high-interest debt" showed as Done for a person who never said anything about either, so the page read "2 of 8 steps done" on day one | Those steps now read "Nothing on file" with a button to check, and are not counted as done |
| Medium | My path | A step not open yet explained itself with words a new person has not met (Coast FI, SPARKS, big e) | Plain words: what opens it |
| Medium | My numbers | "Savings rate, with your employer's match" was locked with no button to the question that opens it, and the match tool did not open it | The card links to the match check, and that tool's answer now opens the ratio |
| Medium | Card checker | It ended with an old "Take it with you" card: no chart, next tool, Save this or Share this | It ends like every other tool |
| Medium | Spending map | The answer had no "Show the math" | Added |
| Low | Test walk | A hidden file input was mistaken for the first box on the page | The walk now skips hidden inputs |

## Known and left (low)

- FIRE result: in the FI Address list the small grey note follows its label with only a space. Readable; a line break would be cleaner.
- My numbers: a ratio below its usual range says "Outside the usual range". It is neutral and not red. A warmer line could say what moves it.
- The account has four tabs in a row at 360 wide. They fit. A longer tab name would not.

## QA.md scores for the screens Run 9 touched

Severity words are QA.md's. "None" means nothing open was found.

| Category | Spending map (statement) | Card checker ending | My path | My numbers |
|---|---|---|---|---|
| 1 Works | None | None | None | None |
| 2 Right | None (tested: `test/statement.test.js`) | None | None (tested: `test/account.test.js`) | None (tested) |
| 3 One answer | None: pay goes through the one profile | None | None | None |
| 4 Looks right | None | None | None | None |
| 5 Obvious | Low: the card is folded, a person may miss it | None | None | None |
| 6 Findable | None | None | None | None |
| 7 Easy | None: one file, no typing | None | None | None |
| 8 Plain words | None | None | None after the fix | Low: "Outside the usual range" |
| 9 Tells you | None: says rows, days, and what had no match | None | None | None |
| 10 Fits everywhere | None at 360 and 1280 | None | None | None |
| 11 Fast | None: the readers load only when a file is chosen | None | None | None |
| 12 Coachable | For Eli | For Eli | For Eli | For Eli |

## The math, before and after

Every number the plan works out (`metrics` and the order of operations) was computed for the 19 saved test households
on `main` and on `beta`: 96,783 numbers, none differ. The households test holds the same baseline inside `node --test`.
The database holds what it held before the prompt started: 4 games, 1 plan, 2 coaches. The prompt only added tables.

## Removed content, checked again

The tracked files were searched again on Dec 19: no sealed add-on file is in the tree, no swear word, no adult wording
on any page. The one add-on that remains is a row in the database, given only to an account the admin enabled.

## A script for two or three friends (15 minutes each)

Send them the preview address. Sit beside them or share screens. They use their own phone. Ask them to talk out loud.
Say nothing helpful. Write down where they stop, squint or sigh.

Say first: "I'm testing the site, not you. There are no wrong moves. Please say what you're thinking as you go."

1. "Look at this page for a few seconds. What is this site? What can you do here?" (Home page. Do not let them tap yet.)
2. "You're thinking about a new apartment. Find out if you can afford it." (Watch: do they find the question, do they tap amounts or type, do they read the answer out loud correctly.)
3. "How did it get that number?" (Do they find Show the math without help.)
4. "Take any quiz that looks fun." (Time it. Under two minutes?)
5. "Send your result to me." (Do they find sharing. Do they worry it shows their numbers.)
6. "Say you wanted to keep what you just did. What would you do?" (Do they find Save this. What do they expect an account to cost or ask for.)
7. "Find out what working with me looks like." (Do they find Work with Eli from where they are, without Back. Stop them before they book.)
8. "You're looking at a car. Find out how much car fits your pay, using only the search box." (What do they type. Is the first result the one they tap.)

Then ask three questions:

- "What was the most confusing moment?"
- "Was there a word you didn't know?"
- "Would you send this to a friend? Which part?"

What to write down for each person: the step, what they said, and whether they needed help (yes or no). Three people
who stumble in the same place is a fix. One person is a note.
