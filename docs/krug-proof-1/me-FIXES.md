# Fixes: the place Me

Counts: FIXED 21 (six of them in part: 1, 2, 8, 20, 21, 22), NOT A BUG 1 (25), LEFT 4 (3, 14, 23, 26). Screenshots of the fixes:
/tmp/claude-0/s/858274643774/scratchpad/krug/me/fix/shots/ (sheet1.png, sheet2.png, sheet3.png, ta-l-full-profile.png).

1. FIXED in part, LEFT in part. Profile, About you, now has one line for each other person on the plan ("Brother: On
   this plan", note "Added on Share. Money they bring in is a line under Money in.", Change opens Share). Share, not
   signed in, names them ("On this plan now: Brother. Sign in to change who is on it."). Files: app/js/math/audit.js
   (profile), app/js/screens/kept.js (shareNote). Test: app/test/me.test.js. LEFT for the owner: a person on the plan
   can only be added, renamed or removed on Share after sign-in (the names are kept with the account), and "Who it
   covers" has only "Just me" and "The two of us". Question 1 below.
2. FIXED in part, LEFT in part. "Another state" now asks the rate at once (`"then": "state_rate"` on the question) and
   its chip says "Next you pick its tax rate". The state question says "SLAM counts one state for now. If you live in
   one state and work in another, pick the one you live in." The rate question says why it asks for a rate ("SLAM has
   the tax tables of New York only, so for any other state it uses one rate ... Not sure? Tap the closest one.").
   File: app/data/questions.json. Test: app/test/me.test.js. LEFT: the plan cannot hold a state by name or two
   states (`p.a.state` is NYC, NY, none or other, plus `state_rate`). Questions 2 and 3 below.
3. LEFT: with the today fixer (ask.js).
4. FIXED. Share with no account now opens with "Nobody but you can see this plan. It lives in this browser, on this
   device. Sharing needs a free account: add a partner or someone in your home, make a link, or let a coach see it."
   and the button "Sign in or make an account". The One-page plan ("To show someone today: print it or save it as a
   PDF") is a row on Share. Files: app/js/screens/kept.js, app/js/screens/sections.js.
5. FIXED. The answer is in the app now: Settings has "What is kept" (in this browser only; the one thing counted is
   each step reached, with a random id) and "How to clear it". The row at the foot of Profile opens it. The full
   privacy page is still linked, and opens in a new tab so the plan stays open ("opens in a new tab. Your plan stays
   open here."). The same link in Menu, Help also opens in a new tab now (as does "The original SLAM the Game").
   Files: app/js/screens/kept.js, account.js, profile.js, app/js/ui.js (one line in `menuParts`), app/screens.css
   (the unused `.smalllinks` rules removed). No privacy page of the app's own exists: question 4.
6. FIXED. Settings with no account: "You have no account on this device yet", the sign-in button, then What is kept
   and Start over as real buttons. Profile's two small text links are one row with an Open button.
   Files: app/js/screens/account.js, kept.js, profile.js.
7. FIXED. "I did this" keeps the group open and the page where it was (scroll 1166 before and after at 1280, 1821 at
   390). A done skill has a "Not done" button. No toast: the line shows the tick in place, and the lead card says
   "Marked done: X" with "Not done after all". File: app/js/screens/skills.js.
8. FIXED in part, LEFT in part. The page is titled "Learn" with one line on what it is; the step line reads "You are
   on step 5 of 9: Big e (Rule of 5)" with Big e as a tap that opens its meaning. "I did this" is a quiet button, not
   625 bright ones. The lead three no longer offer "Save your first $1,000" to someone with $1,000 or more in cash,
   nor renters or home insurance to someone living with family for free (app/js/math/levels.js, `BEHIND`; test in
   app/test/me.test.js). LEFT: nothing to read behind a skill, 25 groups all open to everyone, and a real fit of
   skills to the household are content work. Question 5.
9. FIXED. The result has a button "Open it in Learn": it opens Learn with that group open and in view, and the line
   names the group as Learn names it ("Next: Open the Earning more at work skills"). Files: app/js/screens/more.js,
   skills.js (`#/skills?at=`). LEFT: the small print "The letters only change which skills lead" is the quiz's own
   text, shared with the game, and is not true in the app. Question 6.
10. FIXED. A homeowner's line reads "Home and utilities" (living with family: "Utilities and what you chip in").
    Files: app/data/questions.json (`shortBy` on spend_home), app/js/math/audit.js. Test: app/test/me.test.js.
11. FIXED. The CSV says each choice in words ("The two of us", "Every 2 weeks") and lists every source under "Other
    money in", so the lines add up to the take-home. File: app/js/math/coach.js. Test: app/test/me.test.js. The
    "How sure" column is empty only where the plan holds no sureness (the seeded households have none).
12. FIXED for Glossary and Settings: once the plan is shown they keep the left menu like the rest of Me.
    Files: app/js/screens/glossary.js, account.js. LEFT: the sign-in screen and the one-page plan (one job each, the
    second is a sheet of paper) keep their own frame.
13. FIXED. The two hover rules that put a bright border on a chip or a row now apply only where a pointer can hover
    (`@media (hover: hover)`). File: app/base.css. Please confirm on a real phone.
14. LEFT: with the today fixer (the toast and the Undo bar are in ui.js). The Learn toast is gone (finding 7).
15. FIXED. On Profile the line reads "More questions you can answer" with "16 are open. Each answer replaces a typical
    number." and the fold says "Guesses, old numbers, and typical numbers used for now". Files: app/js/math/audit.js
    (profile only; the audit's own label is tested by today.test.js and was left), profile.js. Test: me.test.js.
16. FIXED. "Other money in: 1 listed" says Change and is not counted as open. File: app/js/math/audit.js. Test:
    app/test/me.test.js. The two lines stay: one is the source, the other is the list (add or remove).
17. FIXED. Continue and Email me a link send nothing until there is an email (and a password for Continue): "Type your
    email first." "Failed to fetch" reads "That did not reach the server. Check your connection and try again."
    File: app/js/screens/account.js. Not run here: no sign-in form was submitted.
18. FIXED. A refused clipboard shows "This browser did not allow the copy. The CSV file holds the same numbers."
    File: app/js/screens/export.js.
19. FIXED. Each row of Me has one line on what it holds. File: app/js/places.js (the third part of a line, the same
    way the What if rows got theirs).
20. FIXED in part. "The file has these tabs:" stands above the three names, the FIRE sheet line starts "FIRE is short
    for financial independence, retire early" (a tap on the term), the card is "Other ways to take it out" and the
    One-page plan is its first button. File: app/js/screens/export.js. NOT A BUG: "Back to my plan" goes to Today,
    which is the plan (tools/e2e/app_walk.cjs uses that button).
21. FIXED in part. Quizzes: "For fun, not tests. A few taps each. Each ends on a card with one next step." Learn:
    "Done Dec 26". LEFT: the quiz names, blurbs and small print ("Close read", "Seven picture taps", "The money sins")
    are in js/quiz/skins, shared with the game.
22. FIXED in part. Every "also called" word has its own line under its own letter ("Emergency fund: see Big e").
    File: app/js/screens/glossary.js. LEFT: a search box (written, then taken out for the line budget), the SPARKS
    wording and the two meanings of "cushion" (glossary.json and Today are shared).
23. LEFT. Needs a decision: which words on Profile get a tap, and "Show the math" on Profile totals (the math is on
    Money in and Money out, one tap from each line).
24. FIXED. Start over is a button on Settings. The first tap asks "This clears every answer on this device." and shows
    Keep my answers, Export a copy first, Clear every answer; the clearing button is not where the first one was.
    File: app/js/screens/kept.js.
25. NOT A BUG. The open sections stay open while the app is open (checked: Pay and taxes stayed open after a Change
    at 390). The tester's script starts a new browser for each run, which is what closed them.
26. LEFT for the math owner. Question 7.

Also changed
- `cardFit` moved from app/js/math/audit.js to a new app/js/math/cardfit.js (audit.js was at 399 lines), and the new
  app/js/screens/kept.js keeps account.js under 400. Both have a row in app/README.md.
- app/PLAN.md rewritten by `node tools/app_plan.mjs`.

Checks
- `npm run format:app`: done.
- `npm run test:app` (last run, with every fixer's changes in the tree): 454 pass, 6 fail, none in a file of this
  area. All 7 tests of app/test/me.test.js pass.
  - "the app is under 30,000 lines": 31,004 in the last run. This area adds about 200 (kept.js 85, cardfit.js 51
    moved out of audit.js, skills.js 40, export.js 12, glossary.js 11, more.js 10, levels.js 9).
  - "no line over 140": js/math/later.js:317. "README.md names every script": js/math/docstatement.js.
  - two Social Security tests ("waiting to claim pays more", "the claim table runs ... 62, 67 and 70").
  - "PLAN.md is current": other fixers change the plan's keys while this runs; run `node tools/app_plan.mjs` last.
- `npm run check:app`: that one error in goalplans.js, nothing in this area.
- Looked at in Playwright at 390 and 1280: Profile, Share, Settings (with Start over), the state question and the
  rate question, Learn (tick, untick, place kept), a quiz result and its button, Glossary, Export, Me.

Questions for the owner
1. People in the home: should a third adult be added and renamed without an account (a list on Profile), and should
   "Who it covers" offer more than "Just me" and "The two of us"?
2. Two states: should the plan hold a state to live in and a state to work in? Until then the app says "pick the one
   you live in". Is that the right one to pick?
3. Should "Another state" be a list of the 50 states with their rates looked up, in place of a typed rate?
4. Should the app have its own short privacy page? Today it links the game's, which talks about "your saved game".
5. Learn: 625 skills with nothing to read behind them. Which should a person see, and what should a skill open?
6. Quizzes say "The letters only change which skills lead". In the app a quiz changes nothing in Learn. Change the
   words for the app, or make the result lead Learn?
7. The emergency fund goal is 8.8 months for two steady paychecks and 4.6 for a gig worker whose pay varies, and a
   birthday (23 to 24) moved the goal from $8,050 to $8,400. Are both meant?
