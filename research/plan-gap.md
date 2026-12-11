# What the app already does for the plan and the session

Research for issue #20 (map: issue #19, Stage 2). Facts from the code in `app/` and `supabase/` on `main`,
Dec 11 2026. No proposals. Paths are under `app/js/` unless they start with `supabase/`.

Words: **works** = a person can see it today. **partly** = some of it is there. **not there** = nothing found.

## The 12 lines

| # | Stage 2 line | Today | Evidence | Missing (for partly) |
|---|---|---|---|---|
| 1 | Plan page: net worth, monthly surplus, tax rate, true hourly wage, FOO position, top 3 moves with dates, one could-be date, areas to work on | partly | `screens/plan.js` `plan()`: `tiles()` shows Left over, Cushion (or Your cash lasts), Work optional, Net worth; `stepBar()` shows "Step N of 9"; `moveCard()` shows each move with "by date" from `math/moves.js` `nextMoves()` (3 moves). | Tax rate and hourly wage are not on this page (see notes 1 and 2). A phone shows 1 move with the other 2 behind "Then 2 more moves"; the wide screen shows all 3. A move can have no date ("after move 1"). The could-be date is the Work optional age with "Today's pace: age X" under it, an age and not one date. No "areas to work on" block: ratios with "Room to grow" (`screens/more.js` `ratioRows`) and safety net gaps sit on the Path screen and Tools. |
| 2 | "Change this" and "keep doing this" | not there | No such lists or words. Closest: the 3 moves (things to do), `math/today.js` `HAVE` (one line for the last step done, shown as the headline), and the "In range" pill on a ratio. | |
| 3 | Life view: every milestone with its Can date and Want date | partly | `screens/outlook.js` `overTime()` Milestones tab lists `math/outlook.js` `keyDates()` (each debt paid off, Debt free, Little e full, Big e full, Work optional) with one date each and a "your guesses put it between" range. `screens/path.js` gives each step a date or age (`math/today.js` `pathView`). `lifeCard()` lists saved life changes (`p.stretches`). | One date per milestone only. No Can and Want pair. The only "want" inputs are `retire_age` and a goal's `when`. No single life view screen: the dates are spread over a chart tab, the Path screen and Statements. |
| 4 | Eli's FOO view with the path graphic (little e, match, heavy debt, big e by Rule of 5, Coast, SPARKS) | partly | `math/path.js` `path()` has 9 steps in order (note 3). `screens/path.js` draws them as a list of fold-open rows with a tick or number, a fill bar and a date. `screens/plan.js` `stepBar()` draws 9 short bars. Big e uses age / 5 months (`math/picture.js` `bigE`). | No path graphic: it is a list and a bar. No SPARKS step or word anywhere in `app/js`. No separate view for Eli: the coach sees the same Path screen, read only. |
| 5 | Milestones: net worth zero, 50% to debt free, $100k | not there | Only copy: "Zero is your first milestone" (`screens/reveal.js`) and "A milestone ahead, not a verdict" (`screens/plan.js`) when net worth is below zero. `keyDates()` has no net worth zero, no halfway to debt free, no $100k. No math projects net worth over time (`forecast()` tracks cash and invested money, not net worth). | |
| 6 | Always-on numbers: free to spend, time to next goal, net worth, debt-free date | partly | Today's `tiles()` shows "Left over each month" (sub line "Free to put to work") and Net worth. Debt-free date is computed (`math/moves.js` `debtPlan().months`, `outlook().debtFree`) and shown in the debts card, Milestones tab, Statements and the "You came for" line. | Nothing stays on screen across screens: the tiles are on Today only. No "free to spend" number (left over is income minus spending minus minimums, not what is safe to spend). No "time to next goal" number: the step bar names the step, the Path row has its date. Debt-free date is not a tile. |
| 7 | Protection check, goals (pick, rank, top 3), values check | partly | Protection: `math/outlook.js` `safety()` gives "N of M in place" from the answers `health`, `autopay`, `life`, `benef` (level 1) and `will`, `proxy`, `disability`, `life_amt` (level 4); shown on Reveal and the Path "More numbers" fold. Goals: `screens/goals.js` `goalsCard()` adds a goal in 3 taps (what, how much, when); `math/picture.js` `goalPlans()` gives each a monthly amount and says if they fit. | Goals have no rank and no top 3: `p.goals` is a plain list in the order added. No values check at all. Nearest things: the `why` answer ("What brought you here today?", `math/focus.js`) and joy taps. |
| 8 | What it is / what it could be | partly | Growth chart draws two lines, "Following your plan" and "At today's pace" (`math/outlook.js` `growth()`). Work optional tile shows plan age and today's pace age. Path "Savings rate" tile says "What you save now. Could be X%". `screens/outlook.js` `compare()` shows before → after rows in What if. | No one place that sets "what it is" next to "what it could be". The pairs are spread out and use different words. |
| 9 | 4 charts: growth, Sankey, milestone timeline, debt payoff | partly | `chart.js` has one function, `lineChart()` (SVG, 1 or 2 series, a target line, a readout). `overTime()` uses it for Growth and Debt payoff. | No Sankey: `screens/plan-cards.js` `flowCard()` is a list of bars from paycheck to each place the money goes (`math/flow.js` `moneyFlow`), and shows only when an account is marked Main hub. The milestone timeline is a text list (`ol.tl`), not a chart. The three tabs share one card, one visible at a time. |
| 10 | Session agenda and checklist, Answered vs Solid | partly | `screens/session.js` `session()` (coach only): agenda from `math/coach.js` `agenda()`, a "Covered" button per item (saves a note "Talked about: ..."), homework, private notes, next session date, recap to copy, print, CSV. Sureness: each typed answer has a status guess / close / exact / skip (`store.js` `answer`, `ui.js` `status` pill, shown in "Change my answers"); `screens/plan.js` `sureness()` puts "A rough estimate / A close estimate / Exact numbers" in the Today headline; `math/audit.js` marks each number guess, stale, assumed or ok. | The agenda is built from the plan each time, not a fixed session-1 agenda, and the client does not see it. The words "Answered" and "Solid" are nowhere; the app has three levels (Guess, Close, Exact), not two. The session is not shared live (note 6). |
| 11 | Account setup step, Confidence and Joy numbers | partly | Joy: `screens/joy.js` and `math/joy.js`: 1 to 5 taps per spending group, "An average dollar brings you X of 5", joy per $100, fulfillment curve and Enough number (opens after 3 months of bank files). Money feeling: the `feel` answer, 1 to 5 (Scared to Confident), kept with dates in `p.feels`, asked again after 30 days (`math/outlook.js` `feelCheck`). Accounts: each account can get a job (Main hub, Everyday spending, Savings bucket, Backup: `screens/jobs.js`, `math/rules.js` `JOBS`); moves `buffer` and `hysa` in `math/moves.js`. Sign-in: `screens/account.js` `signin()`, "Save my plan" on Reveal. | No step called account setup, as a path step or a session step. No Confidence number: only the 1 to 5 feeling. The Joy number lives in Tools, is not on the plan page, and is not asked right after the first plan. |
| 12 | Show the math, assumption presets, shareable plan page | partly | Show the math: `ui.js` `math(how)` is a closed fold under each tile and many cards; every math function returns a `how` sentence. Presets: `math/outlook.js` `RETURNS` (6, 7, 8, 12%) and `WITHDRAWALS` (4, 4.7, 5.2%), picked as chips in `screens/outlook.js` `whatIfCard()` and kept in `p.assume` with "Keep this return and withdrawal rate". | A tap on the number itself does not open the math; it is a separate "Show the math" line. Presets are single chips inside the What if sliders card, not named sets, and cover only return and withdrawal rate. No shareable plan page (note 5). |

Count: 0 works in full, 10 partly, 2 not there.

## Notes

1. **Effective tax rate: computed, shown in one fold.** `math/tax.js` `taxOn()` returns `effective` (total tax /
   gross pay) and `marginal`. `taxes(p)` returns null until the level 3 answers `filing` and `state` are in.
   It shows as "Taxes: $X a year, N% of your pay" in `taxCard()` (`screens/plan-cards.js`), which sits only
   inside the "Retire on time" step on the Path screen. Not on Today, not on Reveal.
2. **True hourly wage: not computed.** `math/joy.js` `hourly(p)` is take-home pay / 173.3 hours
   (`SIM.workHours` = 40 x 52 / 12 in `math/rules.js`). It does not count real hours, commute or work costs.
   It is used for "hours of work" on the Joy screen and in one simulator (`math/sims.js`). It is not shown as
   a number of its own anywhere.
3. **The path today, in order** (`math/path.js`): 1 Spend less than you bring in (or Runway when there is no
   income), 2 Little e ($1,000), 3 Full 401(k) match, 4 Heavy debt (8% and up), 5 Big e (Rule of 5: age / 5
   months of spending plus minimums), 6 Retire on time, 7 Quiet Quitting FI, 8 Coast FI, 9 FI. States: done,
   now, next, unknown, skip (no match offered), later (no job). The forecast sends spare money in the same
   order (`math/forecast.js`). The list on the map (little e, match, heavy debt, big e, Coast, SPARKS) differs:
   the code has steps 1, 6, 7 and 9 as extras and has no SPARKS.
4. **Charts that exist.** One chart kind, a line chart (`chart.js`). Used for: invested money by age, plan
   vs today's pace, with the FI line (`overTime`); what you owe month by month (`overTime`); and charts on
   "After work stops" (`screens/later.js`) and bank files (`screens/actual.js`). Everything else is bars made
   of CSS: net worth shape (`screens/statements.js`), money flow, ratio meters, step fill. No chart library
   is loaded in `app/index.html`.
5. **Share link: none.** The address holds only the screen name (`#/plan`); the plan is in localStorage and,
   when signed in, in the `plans` table (`supabase/migrations/20261201200000_plans.sql`). No token, no public
   read rule, no read-only page for someone without an account. What exists: the "Share my plan with my coach"
   tick (`p.share`, column `share_with_coach`), a recap text that ends with the app's plain address
   (`math/coach.js` `recap`), "Add to calendar" links, print or PDF, and export to .xlsx or CSV
   (`screens/export.js`).
6. **Sessions are read only for the coach, and not live.** The coach opens a client from "My clients"
   (`screens/account.js` `coach()`); `store.peek()` loads the client's saved copy and `store.change()` returns
   at once while peeking, with a "read only" banner (`main.js`). The `plans` rules let the owner write and the
   coach read. So the map's "Eli and the person are on the same file, and both can change it" is not in `app/`.
   The coach sees the plan as of the client's last save; nothing refreshes it during a call.
7. **Live sessions under `supabase/` belong to SLAM the Game.** `20261125210000_live_sessions.sql` (tables
   `live_invites`, `coach_clients`, `live_sessions`, `live_lines`, one Realtime channel per session, text
   transcript) says "NOT APPLIED" in its header and is behind a switch in `game/account/liveflag.js`.
   `supabase/functions/live-ai-pass` says "NOT DEPLOYED". Nothing in `app/js` uses them. What `app/` uses:
   `plans`, `app_steps`, `coach_notes`, `homework` (`auth.js`).
8. **Homework is the one two-way piece.** The coach taps a next move or types one in the session screen; it
   shows on the client's Today under "From your coach" with "I did this" (`screens/plan.js` `coachCard`,
   `supabase/migrations/20261208200000_homework.sql`).
9. **The "i" helper is not used.** `ui.js` `info(text)` (a round "i" that opens one line) is defined and
   called nowhere in `app/js`.
10. **Reveal comes before Today.** `screens/reveal.js` shows Left over, Savings rate (or Your cash lasts), Net
    worth, Work optional age, Safety net and "You've already done N of 9 steps", then the button "See my 3
    moves". Purpose tags and ranking of wants (carried over from Stage 1) are not asked anywhere after it.
11. **Moves.** `math/moves.js` `candidates()` builds the list in path order with protection gaps slotted in
    (autopay, health coverage, life insurance, beneficiaries). `nextMoves()` takes the first 3 not marked
    "I did this" or "Not for me". Dates are fixed offsets (7, 14 or 30 days) or worked out from the gap and
    the money left over. Marking a move done asks for the number that changed (`numberFor`).
12. **A small mismatch in the docs.** `app/PLAN.md` lists the sureness values as 'rough', 'close', 'exact',
    'skip'; the code writes and shows 'guess' (`ui.js` `status`, `screens/rough.js`).
