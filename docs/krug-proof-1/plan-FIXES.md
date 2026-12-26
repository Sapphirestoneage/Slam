# Fixes: Plan (`#/results` and its pages)

One line per finding of REPORT.md. Counts: 20 FIXED (4 of them in part), 2 NOT A BUG, 8 LEFT.

## Blocks

1. FIXED. Social Security is now counted before the tax taps, and what is still missing is said at the top.
   - Math: `app/js/math/social.js` new `payFacts(p)` (pay before tax worked back from take-home with the usual
     filing status and no state income tax, marked `guessed`), and `socialSecurity` uses it. A statement number
     (`ss_pia`) is used as it is. Result carries `estimated` and says so in `how`. Null only when there is no pay
     and no statement number, when the person chose "Count none of it", or for someone already retired.
   - `afterWork` (later.js) and `factsOf` (now in retireways.js) both read it. Dana before the taps: 120 of 120
     and 99 of 100 (was 42 of 120 and 11 of 100). After the taps: 120 of 120 and 99 of 100.
   - Screens: new `app/js/screens/later-top.js`, a "Not counted yet" card above the count on both pages. It
     holds the tax line with "Answer with two taps" (the same two taps as Tax view, in place, the page redraws),
     and, when a benefit is an estimate or missing, the box for the number on the statement.
   - Kept unchanged: tax on what comes out is still not counted on After work stops until the two taps
     (`later.test.js` holds that), and it is now said at the top.
   - Golden run: 150 PASS, 0 FAIL, no number moved.
2. FIXED in the calling screens, plus LEFT: for the lead, in ask.js.
   - Fixed: After work stops no longer sends anyone to `q/filing?from=plan`. The two taps are on the page
     (`later-top.js` uses `facts()` of tax-fields.js), so the person never leaves and nothing loops.
   - LEFT: for the lead, in ask.js. Diagnosis: `app/js/screens/ask.js`, in `ask()`, `next()` has
     `if (from === 'plan') return go(then ? ... : home)`. `from=plan` means "one question, then back", and `home`
     is `'plan'` (Today) unless `from` is in `HOMES`. Skip runs the same `next()`. So a button that promises
     several questions and passes `from=plan` always shows question 1 and lands on Today. Proposed fix: add
     `'later'`, `'markets'`, `'taxview'` to `HOMES` so one question from those pages comes back to them; a run of
     several questions should pass `from=l2` and set the round's `back`. The dead pills were not looked into.
     Nothing in my area calls it now. `sections.js` "Your tax rate" still uses `q/filing?from=l2`.
3. FIXED. `afterWork` (later.js): someone already retired (`isRetired`) starts today from the money they have
   invested and counts what comes in now every year; no benefit is added on top (it is in what comes in). The
   couple: starts from $810,000, $66,600 a year in, 126 of 126. Random markets (`factsOf`, `scenarioOf`) does the
   same with an income line "What comes in now": 100 of 100 before and after the tax taps. One-page plan,
   After work stops and Random markets now agree. Working-age behaviour and its tests are unchanged.
   "When to start Social Security" and "How much you start with" are hidden for the retired (also finding 30).
4. FIXED. New `stopAges` (`app/js/math/fi.js`): the age the plan gets there, the age the person said, 65, 67,
   70. Chips "The age work stops" on both pages, with "Your plan gets there at 62. You said 66." when they
   differ. `afterWork` takes `x.stop` (the FI number for that age) and `factsOf` already took it. The tap is
   kept in `p.later.stop` (types.js, PLAN.md), so both pages use the same age. The default stays the plan's age.
5. FIXED. `oneChange` (retireplan.js) rewritten. The engine's own solver was the cause of the impossible rows:
   it moves his retirement age and scales some of his costs, but this scenario carries the stop age in its
   costs, accounts and pay ("Stop at 75" did not move spending; "$833" was his floor). Each change is now tried
   by rebuilding the scenario from changed facts, by halving, on the same markets. Limits: stop at 75, invest
   half of pay more, spend half of today's spending. A row that cannot get there shows its name and "Not enough
   on its own", no number. When none works: "No one change gets there. The biggest lever is ..." (largest gain
   in the count, from math) with a button to Change one thing. Rows that do not apply are not shown (retired:
   spending only). "The plan is at N of 100 now" now matches the headline (same runs and seed).
   High-income now: stop at 60, or invest $18,364 more a month, or spend $14,479 in place of $21,000.

## Slows

6. FIXED in part. One count in each headline: the random-order line left the After work stops headline (it is
   in Show the math). Each page says what it starts from, and After work stops says why the two counts can
   differ (FI number against the money the plan has by then). The ways card says its counts differ because the
   rule sets the spending. Still two pages with two tests: that is the design.
7. FIXED. `stressRandom` returns `of100`; the line reads "lasted in N of 100 tries". "42 of 120" stays: those
   are real stretches of history, counted (NOT A BUG for that part).
8. FIXED in part (`retireways.js`, `markets.js`). Copy: "Ratchet up" no longer says "Start low"; "Keep the count
   in a band" is "Aim for a band ... It does not always get there"; plain lines for "Annuity math" and "The IRS
   table". "Leanest year $0" reads "$0: nothing left to take". Show the math no longer repeats the card.
   Still eight cards: fewer is a product call.
9. FIXED. Cause found: the engine needs a Roth account to convert into, and the adapter dropped an empty one.
   `scenarioOf` keeps it when conversions are asked for, so Dana and the high-income couple now get real
   conversions. `tryConversions` returns `say`, shown first: amount a year, years, total, tax with and without,
   and whether it leaves more or less at 95. The table shows only when money moved.
10. FIXED by 1. The required withdrawals no longer swing: Dana $17,967 rising to $27,899 before and after.
11. FIXED in part (`screens/taxview.js`): the tile is "Federal marginal rate ... before state and city".
    LEFT for the money fixer (math/taxview.js): one all-in rate, and the rate and room when taxable income is $0.
12. FIXED (`screens/taxview.js`). When every number of the two years is the same: one card "2026 and 2027" and
    "Nothing the plan knows changes in 2027". "Also this year" is "Also in <year>".
13. FIXED (`screens/taxview.js`): under an estimated year, "A higher state tax means more pay before tax for
    the same take-home, so the federal lines move with it."
14. FIXED in part (`screens/taxview.js`): retired people get no pay stub button, no "$0 from your pay" row, and
    their three lines first in the drawer. LEFT for the money fixer: "a full year of your pay" in `years.note`
    and the pension counted as Social Security until split (math/taxview.js).
15. FIXED (`screens/charts.js`): the cap is gone, the axis reaches the top of the line ($1.8M for Dana).
16. LEFT: the today fixer's (ask.js).
17. NOT A BUG, with a question. No payment was typed for the mortgage, so a 30-year level payment stands in
    (`picture.js` line 163) and the plan does not pay a 3.5% loan early. Question 1 below.
18. FIXED (`places.js`, `sections.js`, `between.test.js`): a line under each row, Random markets in the list,
    "Nothing here is typed" reworded, Back on Charts, Show the math and Tasks. LEFT: the name "Show the math"
    used for a page and a link.
19. FIXED in part (`data/glossary.json`, `later.js`, `markets.js`): new terms Lean FI, Barista FI, Fat FI,
    Guardrails, Pre-tax, Roth conversion, tappable on both pages. LEFT: one name for big cushion, Big e,
    emergency fund, cushion (a wording call across the app).
20. LEFT for the money fixer (tax.js): mortgage interest above the $750,000 limit.

## Polish

21. LEFT: the Undo toast is the today fixer's (ui.js).
22. NOT A BUG now: `terms.js` already closes the sheet on a tap elsewhere (another fixer's change).
23. FIXED (`screens.css`, class `after` on the page): charts on the two pages stop at 520px wide.
24. FIXED (`chart.js`): a long name with its amount is drawn narrower so it ends inside the chart.
25. LEFT for the money fixer (row order comes from math/taxview.js).
26. LEFT for the money fixer (the state rate box is amount.js and tax-fields.js).
27. FIXED in part: the Roth top-up uses the limit for the age ($8,600 from 50), `math/path.js`, with a test.
    The doubled "Keep it in" was already fixed in moves.js by another fixer. LEFT: the match tip (moves.js).
28. LEFT: rewording the Work optional sentence touches text that tests and other screens match.
29. LEFT: main.js redraws the page when the layout changes width, and main.js is at its line limit.
30. FIXED by 3.

## Checks

- `npm run test:app`: 467 pass, 1 fail. The one failure is "the app is under 30,000 lines": 31,314 now, 29,191
  at HEAD. About 380 of the added lines are mine; the rest are other fixers' files. Needs the lead.
- `npm run check:app`: passes. `node tests/golden/run.js`: 150 PASS, 0 FAIL.
- `node tools/e2e/csp.cjs`: 148 pages, nothing refused.
- `LAYOUT_QUICK=1 node tools/e2e/layout.cjs`: all checks 0 except sticky: 2 (1 distinct). It walks the older web
  app at the repository root, not `app/`, so that one is not from this area (report in /tmp/slam-layout/report.md).
- Seen in Playwright at 390 and 1280: After work stops (Dana, the couple), Random markets with one change and
  conversions, Tax view (couple, high-income), the Plan list, Charts (Growth, Where it goes).
- Tests changed because the lead asked for the new behaviour: `later.test.js` (a benefit is estimated before
  the tax questions; the claim table follows), `retireplan.test.js` (words for "nothing to move"),
  `between.test.js` (Random markets in the Plan list).

## Questions

1. A mortgage with no payment typed is paid on an assumed 30-year schedule ("paid off Dec 2056" at age 91).
   Should Key dates say the payment is assumed, or ask for it?
2. The one-change limits are mine: stop no later than 75, invest no more than half of pay, spend no less than
   half of today's spending. Are those the right limits?
3. For someone retired, a benefit that has not started yet is not counted (only what comes in now). Should a
   typed `ss_pia` be added from 67 for a retired person who has not claimed?
4. Conversions now run for everyone with pre-tax money and often leave less at 95 (Dana: 96 of 100 with,
   99 without). The card says so. Is that the message wanted?
