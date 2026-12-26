# What if area: fixes (one line per finding of REPORT.md)

Checks: `npm run format:app` done; `npm run check:app` passes; `npm run test:app` 459 of 460 pass. The one failure is
"the app is under 30,000 lines" (30,8xx): the whole round of fixers added lines (HEAD was about 29,200; this area's net
is about +400, tests not counted). Not fixed here: it needs the lead's call on what to make smaller.
Not run: `node tools/e2e/layout.cjs`. Screens looked at in Playwright at 390 and 1280 (shots in `whatif/fix/shots/`).

1. FIXED. Student loan plans is no longer a dead end: the result names what is missing ("how you file, and where you
   pay state tax") and carries a button "Answer in My paycheck" (or "Open Money in" when no money comes in).
   `app/js/math/sims-money.js` (loans returns `to`, `go`), `app/js/screens/recur.js` (draws the button). Test in more.test.js.
2. LEFT (new feature) + made honest. No tuition calculator was built. The deck now says "A checklist, not a calculator",
   its first card says there is no calculator yet and what the plan can do, and "Add it as a goal" opens Goals and life
   with the goal form open and "The kids' tuition" picked (`life?goal=tuition`). The older-SLAM card says it opens in a
   new tab and does not read the plan. `app/data/decks.json`, `app/js/screens/goals.js`, `app/js/screens/decks.js`.
   For the owner: a real monthly tuition calculator.
3. FIXED. `cmprow` has its own style: three columns, a head row, moved rows in mint. Block at the end of `app/screens.css`.
4. FIXED. Keep stays. A line above the button says, live, what Keep will do ("Changes your real plan: work optional by
   age 47 (it was 65). Adds to your to-do list: Spend $350 less a month. Your spending and pay stay as they are until
   you change them."). With nothing moved, Keep says "Nothing to keep yet" and changes nothing. After Keep, the toast
   says the same and has Undo (checked: 65 to 47, Undo back to 65). The hub line now reads "Your plan stays as it is
   until you tap Keep this or Use this in my plan." Trying without Keep changes nothing (test: the plan is byte for
   byte the same). `app/js/math/scen.js` (`keepSays`), `app/js/screens/livecall.js`, `app/js/places.js`. Tests in live.test.js.
5. FIXED. The age slider now moves a row at once: "To stop at the age you picked: Age 47: $X a month" (new row in
   `sideBySide`, `app/js/math/live.js`; words from `pickedSay` in `app/js/math/outlook.js`). The slider is labelled
   "The age you want work to be optional" and the other row "Work optional, following your plan", so 65 beside 46 reads
   as two things. Quick sliders shows the same row when the age is moved.
6. FIXED (one bug, the rest labels). Each pair:
   - Change one thing "age 45" vs every simulator "age 46": the SAME thing (`forecast().fiAge`, the age the whole plan
     reaches). Change one thing cut it down (`Math.floor`), every other screen rounds. Bug, fixed in `live.js` with a test.
   - "age 46" vs "age 56" on simulators: different by design (`forecast().fiAge`, every spare dollar following the plan,
     vs `retirement().fiAge`, only what goes into retirement today). Already labelled "following your plan" / "at
     today's pace". No change.
   - "Age 65 (your plan)" on Stop working earlier or later: the age the person picked (`p.a.retire_age`), a third
     thing. Label is now "(the age you picked)" and the lead line says "Following your whole plan, work is optional
     around age 46", then that the rows answer a narrower question. `app/js/math/sims.js`. Test in recur.test.js.
   - Student "age 62" vs "age 63": the same floor/round bug as the first pair. Fixed by it.
   - "$1,218,867" (FI number) vs "$1,065,000, the everyday part" on The second engine: different things (the total vs
     its everyday part). Label now "FI number, the everyday part only (health comes on top)". `app/js/math/depth.js`.
     LEFT for the owner: "1 of 4 numbers agree" for the single parent comes from the plain way not counting the $300
     sent to a parent; whether it should is a rule.
   - Also: the FI number moving in a what-if now gets a line why ("moves with the age work stops: health and insurance
     are counted from that age"), only when everyday spending did not change. `fiMoved` in `outlook.js`.
7. FIXED (wiring, in math). Rent or buy starts from the plan: someone about to leave a home that costs nothing is
   measured against `own_place` ($3,600), the row is named "A place of your own, from your plan", and "Cash to get in"
   counts money others put toward a home goal ("you have $47,000, and $100,000 from others for your home goal").
   Price-to-rent for her at $600,000 is 13.9, was 125. `rentbuy` moved to `app/js/math/sims-money.js` (sims.js was at
   399 lines), `homeHelp` in `app/js/math/goalplans.js`. Test in recur.test.js. LEFT: an own price, an own rent, a down
   payment in dollars (new inputs).
8. FIXED. Each line of the hub has one sentence under its name. "What if" inside What if is now "Big decisions" (the
   menu follows). Pages carry the hub's names: "Change one thing" (with the side menu on a wide screen), "Big
   decisions", "Card vault" (its question is the line under it). `places.js`, `screens/place.js`, `livecall.js`,
   `recur.js`, `more.js`. LEFT: Big decisions and Calculators still share the same list; merging them is a redesign.
9. FIXED in words, ranking LEFT. Joy per $100 is the tap divided by the money by definition (shared core, not edited).
   The result now leads with the taps themselves ("By your own taps, Fun and everything else brings you the most joy
   (5 of 5) and Bills and subscriptions the least ... a small cost can rank above something you love"), each ranked
   row shows the tap, and two next steps follow ("Try spending less on one", "Change a number in Money out").
   `app/js/math/joy.js` (`tapLine`), `app/js/screens/joy.js`. Test in joy.test.js. For the owner: rank by tap first?
10. FIXED in part. Simulator result lines and row labels, deck card text and rows, and "FI number" in every compare
    now run through the glossary taps (little e, big e, FI, Coast FI, withdrawal rate ...). Added to the glossary: PMI,
    Price-to-rent ratio, IBR, RAP. `recur.js`, `decks.js`, `screens/outlook.js`, `app/data/glossary.json`. LEFT: 5/24,
    "Life premises", "Main and your sims" (wording for the owner; Main and sims has its explainer on the card).
11. FIXED. Side income: equal pay says "about the same"; with no job (student, carer, retired, between jobs with no
    paycheck) there is no made-up hourly pay: "No pay from work is in your plan today, so this would be the first".
    `hasPay` in `app/js/math/picture.js`, `side` in `sims.js`. Test. "Age 88 to age 89" with more money: NOT A BUG in the
    side sim; it is the "today's pace" age measured against an FI number that rose because the plan's age came sooner.
    It now carries the FI-number line of finding 6. LEFT for the owner: should today's pace be measured against a fixed number.
12. LEFT: with the today fixer (the Undo pill and toast in ui.js). From this area: Keep this and Use this in my plan now
    show their own toast with Undo and a quiet label, and the pill is not drawn on `#/sims`.
13. FIXED. Back, Keep and Discard on Change one thing go to the What if hub. Joy's back button is "What if". "Sim 1,
    2, 3" on a calculator stays on the calculator (toast: "Saved in Sim 1, beside Main on Big decisions"). A
    simulator's Back goes to where the person came from.
14. FIXED. "Use this in my plan" stays on the page, the toast says "Added to your real plan: Side income. Your dates
    now count it." with Undo, and the button is replaced by "In your real plan now, under Life ahead. You can remove it
    there." with "Open Goals and life". The page text says the plan stays as it is until that button. `recur.js`.
15. FIXED in part. When every card is "Not yet" for the same check, the reason is one card at the top. Otherwise a line
    says what "Could fit" means. "Year one, offer less fee: about $871 · fee $149 a year". Dates read "Nov 15, 2026".
    `app/js/screens/more.js`. LEFT (rules or new questions, owner): fee cards as "Could fit" for someone with no pay;
    somewhere to answer "Count yours" and the credit score; three Southwest cards first (sorted by year-one value).
16. FIXED. Student loan plans has a chip row "Pay before tax, for a year" (What comes in today, $30,000 to $120,000).
    A student who has not tapped one is told "This uses what comes in today. Tap a pay above ...". `app/data/sims.json`,
    `sims-money.js`. Test in more.test.js.
17. FIXED. Two ages that round the same now show the months between them ("age 46, 4 months later"), and the FI
    number says why it moved. `agesSay`, `fiMoved` in `app/js/math/outlook.js`, used by `compare`. Test.
18. FIXED. Take a break: the row is "Where it comes from" and counts investments only as far as there are any
    ("$1,200 from cash, $X still to find"). `sims.js`. Test.
19. FIXED. Refinance opens on the highest rate on offer under the rate of the debt (5% for her 5.5%), and a new loan
    that costs more says why (lower payment buys time / its rate is higher / it runs longer). `sims.js`, `sims-money.js`. Test.
20. FIXED. Show the math stays open from one chip tap to the next. `recur.js`. LEFT: one-sentence math on some simulators.
21. FIXED. "What it depends on" and "What you can do" are two lines. `recur.js`.
22. LEFT. The bars under a result (design call: drop them or give them numbers).
23. FIXED in part. "Paycheck: 11 to try". A page with one card opens it. An empty input card (Stop working earlier or
    later) is gone. LEFT: trimming the list to the person (a rule for each entry).
24. FIXED in part. A link to an older SLAM page opens in a new tab, so the app is not left. LEFT: Roommates in the app.
25. LEFT. Life events cards (Guess / Close / Exact on typed numbers is new work; the kid costing $1,500 here and
    $3,000 in Have a kid is a data decision for the owner).
26. FIXED in part. "The down payment is a goal on your plan" ticks itself when the plan has a home goal with an amount
    (`auto` in `decks.json`). LEFT: "High-interest debt is gone first" ticking itself (needs a new condition in flow.js).
27. FIXED. What a fee costs with nothing invested: "Nothing is invested yet and nothing is going in, so there is no
    fee to count." `sims-money.js`. Test.
28. FIXED. Change one thing uses the side menu at 1280 and its buttons sit in the page. Quick sliders is a fold with
    the arrow that turns. `livecall.js`, `screens/outlook.js`, `screens.css`.
29. FIXED in part. Joy no longer counts hours of work for someone with no pay for work. LEFT: the four buckets at 103%
    (not looked into), and the card check counting the $300 sent to a parent as card spending (a rule).
30. FIXED. One "Add a file" on Joy while the curve is still closed. `screens/joy.js`.

Also changed: `app/test/depth.test.js` (a deck link may name a goal), `app/PLAN.md` (rewritten by `node tools/app_plan.mjs`).
`app/js/math/sims.js` 381 lines, `sims-money.js` 399, `recur.js` 387.

Questions for the owner
- "Big decisions" as the name of the line that was "What if" inside What if: keep, or another name?
- Joy per dollar: rank by the tap first, with joy per $100 as the second number?
- Should "today's pace" be measured against a fixed FI number, so more money never reads as a later age?
- The second engine: should the plain way count money sent to family?
- Card vault: should a card with a fee be "Not yet" for someone with no pay?
