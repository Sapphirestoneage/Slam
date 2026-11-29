# Decisions of the overnight build (2026-11-24)

One line each: the call, then the reason.

1. Work that was already built was left alone. Reason: the prompt says to skip it, and `game/features/built.js` plus the code show what is there.
2. Pushed to `main` with no pull request, and to the session branch too. Reason: `CLAUDE.md` says so, and the phone can only open the live site.
3. The Tier 7 tools were built outside the repository and handed over as a zip file. Reason: `CLAUDE.md` forbids add-on words in this public repository, and a push cannot be taken back. One word from the owner moves them in.
4. The US vs Israel calculator is a page of the web app (`aliyah.html`), not a screen of the game. Reason: the roadmap already puts it there (Run 8) with its data file, and the game keeps that subject for an add-on.
5. Extra calendars in the game were not touched. Reason: they come from an add-on that this repository cannot open. The web app's own calendar code already has tests.
6. The three client names of the prompt appear only as first names of invented test personas. Reason: no real client data in the repository.
7. The money element comes from the Money Chart when it is done, then the player's own pick, then a guess from setup taps. Reason: the quiz already has five elements, so no second quiz was added.
8. Strengths and weak spots are an order of five literal numbers, each marked Guess until the numbers are real. Reason: a number is checkable, and the house rule gives no verdict on a guess.
9. Unemployment pay has no typical value in Break in case of emergency. Reason: each state sets its own amount, and a made-up figure would be wrong for most people.
10. Family help counts at 100%, 75% or 50% by how sure it is. Reason: YNAB and Monarch do not count money that is not in hand; counting a share keeps it an asset with a risk. The shares are the game's own rule and the screen says so.
11. A kid profile is not a player and holds no money numbers. Reason: Duolingo-style lessons need a name and a streak only, and a kid must not change household math.
12. The lesson streak forgives one missed day. Reason: "never miss twice" keeps a kid coming back after a gap; a streak that resets punishes.
13. The fire drill for a missed payment has no real dose that misses a payment. Reason: a late mark lasts seven years. The dose is a reminder and a payment by hand.
14. Safe to spend and the money log use one list of amounts ($20 to $1,000, with $200). Reason: one answer for one thing, and the usability walk hit the gap.
15. The spreadsheet comes back as a CSV file or pasted rows, not through a Google sign-in. Reason: no keys in the repository and no new permission to ask a beginner for.
16. The product X-ray never says to cancel. Reason: ending cover or an annuity can cost a surrender charge or leave people uncovered; eMoney shows two paths and leaves the call to the planner.
17. In the card plan, a point is worth its cash value by default; the fine-tune chips for a higher value were left in. Reason: removing a working control is the owner's call (question 4).

# Decisions of the run "Ready for the Nov 30 event" (2026-11-29)

Each one is also a `DECISION (Nov 29 2026)` comment in the code, with how to undo it.

18. An early tap on Start keeps the landing with "Loading your game" until the last script has loaded (`account/door.js`, `doorWait`). Reason: on slow event wifi the game takes about 10 seconds to load, and a blank page reads as broken. Industry practice (Duolingo, YNAB web): a splash with a loading state, never an empty screen.
19. The Supabase library is a file of the game (`game/vendor/supabase.js`, 2.119.2), not a CDN address. Reason: a pinned version cannot change the sign-in overnight, and one less outside site can hold up the first screen. To update: the note in `game/vendor/SUPABASE-JS-LICENSE.txt`.
20. The debt tile on Home says "Not asked yet" before setup asks about debts. Reason: "Now" read as "you have no costly debt" to a player who picked "Get out of debt" (revealed preference: the pick says they have debt).
21. The first move is the top-3 move that matches the player's pick, when one does (`features/cbreveal.js`, `cbFirstMove`). Reason: revealed preference; the first screen must show the game heard the pick. Only the top 3 count, so a weak move never jumps ahead.
22. When no debt move is in the top 3 for "Get out of debt" (setup has not asked about debts yet), the first move stays as it is. Reason: Home already shows the card that continues setup, and the debt tile says debts are asked next. This answers QUESTIONS 666 (g).
23. Years to FI compares each year's money with the FI number of that year's age (`core/engine.js`, `yearsToFi`). Reason: this is how FI planners date FI (ProjectionLab, cFIREsim, a CFP retirement-income run). The old way paid for every bridge year to Social Security from today, so the date came out late: 2 years late for the worked example in `game/MATH-GAME.md`. With no Social Security, pension or ending expense the two ways agree. Every card that compares a date with the plan's date uses the same way, so a change is like for like.
24. The FI number the screens show is still the number to stop today (`d.fi`). The number on the FI date is new as `d.fiAt` and not on a screen yet. Reason: changing the headline number the night before an event is Eli's call (QUESTIONS 667, a).
25. Social Security still counts at 75% by default. Reason: more careful than the 2026 Trustees Report (83% payable after 2034), and a player can change it under Assumptions. QUESTIONS 667 (b).
26. The service worker was left as it is (KNOWN-WEAK C7). Reason: a cache for offline play needs a safe update path, and a wrong one serves old code at the event. Not worth the risk this week.
27. The first name is one optional box on the first screen (What you want), not a screen of its own (`features/hello.js`). Reason: Duolingo and Rocket Money ask for a name at once; a box keeps the first number at the sixth tap.
28. The email (a free account) and About you (work, home, people) are asked once, on one sheet right after "Start my first move", never before the first number. Reason: an email asked before any value loses most visitors; asked right after the payoff it converts best (Duolingo asks to save the profile after the first lesson). Both stay on Home after "Later".
29. The logo is Eli's dollar-sign circle with "SLAM" in place of "Not a Finance Bro", and "STRESS LESS ABOUT MONEY" and "LEVEL UP YOUR MONEY" around the ring (`game/logo.svg`, drawn by `tools/logo_gen.py`). It is the app icon, the favicon and the badge on the landing. To change the ring words: edit the two `ring(...)` lines of `tools/logo_gen.py` and render again.
30. The marketing pass (Nov 29 2026), each to undo in one place: the link preview tags and `game/share.png` (index.html); the promise "When could work become optional for you?" with the FI number named under it (`account/door.js`); the four starting points folded under "Or start from a typical situation"; an example result on the landing, labeled "Example result"; no menus, tabs or "Where am I" before the first number (`hlOnb` in `features/hello.js`); four goals first and "More goals" (`WN_TOP` in `features/wants.js`); the account offered as "Unlock your full plan"; "Send it to a friend" shares the FI age and the link, never an amount (`hlFriendText`); the funnel on the admin page (opened, first number, account) with `?ref=` on a link (`supabase/migrations/20261129100000_link_opens.sql`, not applied); the next button is the one bright control (`button.primary.go` in index.html); a simple logo mark at small sizes (`game/logo-mark.svg`).
