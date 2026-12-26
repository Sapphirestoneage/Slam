# 6. Consistency audit: does every screen say the same thing?

Read-only audit of /home/user/Slam, run on 2026-12-15. The question asked: what would make a client or a financial planner say "wait, the other screen said something different"?

How it was checked:
- Grep for every place each concept is worked out: `js/math`, the coach app views (`js/*.js`, `js/ui`), the self-serve journey (`start.html`, `js/journey.js`, `js/extras.js`), the standalone pages (`js/solo.js`, `js/solo/*`) and the separate app in `app/js/math`.
- Node harnesses fed the same households to every function: `run1.mjs`, `run3.mjs`, `run4.mjs`, plus `run2.mjs` for the `app/` forecast. All are in this folder.
- A Playwright walk loaded the coach app's Demo client and saved the rendered text of 20 screens (`walk.cjs`, output in `walk/*.txt` and three PNGs). Charts were stubbed: echarts is not in node_modules, so no chart pixels were read, only their inputs.

Households:
- A, "Brandon" (MATH.md): 24, take-home $3,170.35/mo, gut spending $1,737.35 (debt payments included), checking $8,745, brokerage $43,000, car $20,000, no debt, 7% real, 4% withdrawal.
- B: A plus a card ($6k @ 27%, $180/mo) and a car loan ($15k @ 7%, $220/mo). The gut number of $1,737.35 says it INCLUDES the $400 of payments.
- C: the same debts. The gut number is $1,337.35 and says it EXCLUDES the payments. B and C are the same money told two ways.
- K: A with a $60k gross W-2 job and 10% to the 401(k).
- Demo: `fixtures/demo.json` (29, take-home $4,800, gut $3,600 with debt included, three debts).

## Side-by-side table (households A, B, C)

`app/` is fed an equivalent plan: spending $1,737.35 for A, $1,337.35 plus $400 of minimums for B and C.

| Concept | Function (file) | A | B (gut incl.) | C (gut excl.) |
|---|---|---|---|---|
| Surplus | `metrics().surplus` M27 (js/math/spending.js:192) | 1,433 | 1,433 | 1,433 |
| | `flowOf().free` Cash flow strip (js/math/metrics.js:424) | 1,433 | 1,433 | 1,433 |
| | `paydayOf().month.free` "free to spend" (js/payday.js:45) | 3,170 | 3,170 | 3,170 |
| | `app leftOver` (app/js/math/picture.js) | 1,433 | 1,433 | 1,433 |
| Spending shown | Cash flow strip `flowOf.spending` | 1,737 | 1,737 | **1,737** |
| | spending used by runway / Rule of 5 / FI (`x.spending`) | 1,737 | 1,737 | **1,337** |
| Savings rate | M28 headline (spending.js:206) | 45.2% | 45.2% | 45.2% |
| | years.html `workYearsOf` (solo.js:179) | 45.2% | 45.2% | **57.8%** |
| | `app savingsRate` | 45% | 45% | 45% |
| Net worth | M40 / statements / `cmBalanceSheet` | 71,745 | 50,745 | 50,745 |
| | start.html "line by line" `seriesOf` (extras.js:282) | **51,745** | **30,745** | **30,745** |
| | `app netWorth` (no car bucket) | **51,745** | **30,745** | **30,745** |
| Liquid net worth | M41 | 51,745 | 45,745 | 45,745 |
| Runway (months) | M42 (assets.js:27) and runway.html `runwayOf` | 5.03 | 5.03 | **6.54** |
| | `app cushion` (cash / (spend + minimums)) | 5.03 | 5.03 | 5.03 |
| | F-You months, runway.html `cmFyou` | 29.8 | 29.8 | 38.7 |
| Rule of 5 target | M43 (assets.js:37) | 8,339 | 8,339 | **6,419** |
| | `app bigE` | 8,339 | 8,339 | 8,339 |
| FI number | M50 / Plan fiTargets / coast.html / designOf | 521,205 | 521,205 | **401,205** |
| | `app retirement().fi` (adds a health pile) | **702,104** | 569,991 | 569,991 |
| Months to FI | M53 (Home, Plan, start.html) | 172 | 164 | **135** |
| | Plan > Timeline chart line (`save = surplus`, plan-ui.js:350) | 171 | n/a | n/a |
| | start.html Design your life `ageOnPace` (extras.js:241) | age **39** (M53: 38) | 39 | 36 (M53: 35) |
| | `app forecast().fiAt` (plan) / "today's pace" age | **207 mo** / age 65 | 161 mo / age 62 | same |
| Years at savings rate | `simpleYears` / `cmYearsAtRate` / years.html | 16.6 | 16.6 | 16.6 / **11.9** (years.html) |
| Coast FI | M54 / coast.html | 32,529 | 32,529 | 25,040 |
| Debt-free | coach one debt plan (`debtFirstPlan`) | – | **88 mo**, $4,516 interest | 88 mo, $4,516 |
| | debt.html `debtFreeOf` (payoffPlan, no surplus) | – | **76 mo**, $9,215 interest | 76 mo, $9,215 |
| | start.html "Debt free (cards and other consumer debt)" | No debt | **Apr 2027 (4 mo)** | Apr 2027 |

Demo client, as rendered (walk/*.txt) and from run4.mjs:

| Concept | Where | Value |
|---|---|---|
| Debt free | Home hero, Net worth > Debt, Plan > Debt payoff, one-pager | Jun 2031 (54 mo, $3,537 interest) |
| | debt.html (`debtFreeOf`, same records) | **Jul 2030** (43 mo, $3,817) |
| | start.html numbers "Debt free" | **Apr 2027** (cards only) |
| Coast FI date | Home ladder, Plan > Goals ladder ("23.3% · Sep 2031"), FOO step 6 | **Sep 2031** |
| | Plan > FOO statuses ("◆ Coast $94,538, Dec 2033 · Exact") | **Dec 2033** |
| Free each month | Cash flow strip "Free" / Home "Monthly surplus" | $1,200 |
| | Home "Next paycheck": "$2,370 is free to spend" | **$2,370** |
| FI date | Home / Plan > Goals / FOO / Timeline text | Jun 2051 (294 mo) |
| | Plan > Timeline chart (surplus from today, no debt-first) | crosses at **303 mo** (Sep 2052) |
| Net worth | Home, Overview, one-pager, statements | $8,300 |
| | start.html "Your money, line by line" first point | **−$1,200** (car left out) |
| Must-pay a month | Net worth > Fire drill "all your spending" | $3,470 (vs spending $3,600: the card at its minimum) |

Household K (401(k) 10%): the M28 headline is **57.3%**. Plan > Timeline and years.html both read **51.3%**. On the Timeline card the FI text says 129 months and the chart line crosses at **149 months**.

## Critical: two screens, the same thing, values a user notices

**C1. Three different "debt free" dates for one household.**
- Coach side: `js/math/metrics.js:379` builds `debtFirstPlan`. The surplus goes to heavy debt only. When a heavy debt is gone, its payment is not rolled into the low-rate debts (`js/math/debt.js:174-186`: `freedHeavy` only feeds `heavyPool`).
- debt.html: `js/solo.js:44` `debtFreeOf` runs `payoffPlan` (rolls every freed payment, uses no surplus).
- start.html: `js/journey.js` numbersOf `debtFree` = the consumerFree milestone (cards only).
- Demo: Jun 2031 vs Jul 2030 vs Apr 2027. B: 88 months ($4,516) vs 76 months ($9,215) vs 4 months.
- Repro: `node run4.mjs`, `node run1.mjs`. Rendered values are in `walk/_home_session.txt` and `walk/_plan_debt-payoff.txt`.
- Fix: one debt-free function. debt.html calls `metrics().debtPlan` (with the surplus, or labels itself "minimum payments only"). start.html labels its row "Cards paid off", not "Debt free".

**C2. "Freed payments roll into the next debt" is printed, but the date does not include it.**
- The sentence appears at `js/ui/home-ui.js:136`, `js/ui/plan-ui.js:482` and `js/ui/lists.js:164`.
- Plan > Debt payoff shows the same Jun 2031 as its own "If only each debt's own payment is paid" line. The card's $250 and the $1,200 surplus go to big e and investing, not to the student loan.
- Fix: say "The card's payment then follows the plan (big e, then investing)", or roll freed heavy payments into the low-rate debts.

**C3. Coast FI has two dates.**
- `js/math/ladder.js:70` uses `monthsTo` toward a fixed target: Sep 2031 (Home ladder, Plan > Goals, FOO step 6).
- `js/math/destinations.js:166` uses `rcCoast` toward a target that grows each month: Dec 2033 (Plan > FOO statuses, "Exact").
- Both appear on Plan > FOO (`walk/_plan_foo.txt`, lines 36 and 67).
- Fix: the ladder marker uses `rcCoast`, the same as statuses.

**C4. "Free to spend" on Home is not the "Free" on every Cash flow strip.**
- `js/payday.js:45`: free = take-home minus fixed bills only. It counts the gut number's variable part and the surplus, which the plan sends to heavy debt, as free.
- Demo: "$2,370 is free to spend" (`js/ui/home-ui.js:504`) next to "Monthly surplus $1,200 ... goes to your heavy debt first". For Brandon, the whole paycheck reads as free.
- Fix: subtract variable spending (the gut remainder) and the plan's surplus destination, or rename it "after fixed bills".

**C5. Net worth on start.html disagrees with itself.**
- The numbers list shows M40 ($71,745 for A; $8,300 for Demo).
- The "Your money, line by line" Net worth line (`js/extras.js:282`, `netWorth: cash + inv - debt`) leaves out the car and other things: A $51,745, B $30,745, Demo −$1,200. It still subtracts the car loan.
- Fix: start the series from `m.netWorth.value` and carry `things` flat (or depreciate them), or label the line "Net worth without home and car".

**C6. The same household gets a $120,000 different FI number depending on one checkbox.**
- `inputsOf` (`js/math/metrics.js:286`, `310`) feeds `x.spending` into M50, M42 and M43. With "includes debt payments" (B), the $400 of payments are in spending forever: FI $521,205, 164 months. Told the other way (C): FI $401,205, 135 months. Runway goes 5.0 to 6.5 and Rule of 5 goes $8,339 to $6,419.
- The Cash flow strip shows Spending $1,737 in both cases (`flowOf` adds `debtOut`), so in C the runway text "cash divided by $1,337 spending" contradicts the strip.
- A planner expects the FI number to exclude debt that ends before FI, and runway and the Rule of 5 to include the minimums. `app/` does that: cushion and big e are 5.03 and $8,339 either way.
- Fix: one `spendingAllIn` (= `flowOf.spending`) for runway and the Rule of 5, and `spendingAllIn − payments of debts gone before FI` for M50.

## High: views or side math that drift in some case

**H1. Plan > Timeline does its own FI math.**
- `js/ui/plan-ui.js:316`: `sr = (surplus + extra) / takeHome`.
- `js/ui/plan-ui.js:350`: the chart line adds `save = m.surplus.value` from today, with no debt-first months, no 401(k) or match, and no freed payments.
- The headline above it uses `monthsTo`, which includes them.
- Demo: text Jun 2051 (294 months), line crosses Sep 2052 (303). K: text 129 months, line 149. K's savings rate reads 51.3% here and 57.3% on Home (M28 headline).
- Fix: draw from `fiDate(..., { path: true })` and show `m.savingsRate`.

**H2. years.html uses its own savings rate and prefills the gut number.**
- `js/solo.js:179` `workYearsOf` computes `(takeHome − spending) / takeHome`.
- It leaves out debt payments outside the gut number (C: 57.8% and 11.9 years vs 45.2% and 16.6) and the 401(k) and match (K: 51% vs 57%).
- Fix: prefill and compute from `metrics().savingsRate` / `flowOf.spending`.

**H3. runway.html and the F-You card count only the gut number.**
- `js/solo/runway.js:14`: `spending = spendNow.gut`.
- It drops debt payments when the gut number excludes them (6.5 months vs 5.0 in `app/`).
- Fix: use `flowOf.spending` (all in).

**H4. start.html "Design your life" never uses the plan's withdrawal rate.**
- `js/start/app.js:1139`: `pl.m.annualSpending?.value` is undefined because `annualSpending` is a plain number. So `rate` is always 0.04.
- At a 3% plan the "Invested by then" figure is 25 times spending, while Plan > Goals uses 33 times.
- `designOf` (`js/extras.js:241`) also compounds yearly and uses the surplus, not `investing.monthly`. "At today's pace this life starts at 39" while the plan says age 38 (C: 36 vs 35).
- Fix: `rate = x.withdrawalRate`, and the age from `fiDate` / `solveMonthlySaving`.

**H5. `app/` and the coach app give different answers for the same person.**
- FI number: $702,104 in `app/` (adds a health-cover pile, `app/js/math/retire.js:100`) vs $521,205 in the coach app.
- FI date: month 207 (age 41) vs 172 (age 38). The `app/` FI number for B and C is $569,991 (both).
- Net worth: no car (`ACCOUNT_KINDS` has no car bucket), $51,745 vs $71,745.
- Runway and big e: `app/` adds minimums, the coach app does not when the gut number excludes them.
- `app/test/parity.test.js` checks formulas only, never the inputs.
- Fix: a parity test on one household across both apps for net worth, FI number, FI months, runway and big e, with the definitional differences written in MATH.md.

**H6. The `app/` "today's pace" age reads like the plan.**
- `app/js/math/retire.js:67` `paceLine` counts only 401(k) plus match. Brandon gets "At today's pace: age 65" while the forecast plan says 41.
- Fix: word it as "with only what goes to retirement now".

**H7. The Contribution limits chart counts a paycheck as 26 a year.**
- `js/ui/money-lists.js:778`: `contribution * 26` for any pay frequency, and `age ?? 30`.
- The share of the limit used is wrong for weekly (×52), semi-monthly (×24) and monthly payers.
- Fix: use `PAYS[payFrequency]` via a math function (the same table metrics.js uses).

**H8. "Needs only" means three different things.**
- Lean FI (`js/plan.js:44`, `inFat`): food, housing and transport, with no debt minimums.
- The drills' needs-only runway (`js/drills.js:27`): the same three, with no minimums.
- The noodle budget (`js/math/canonmath.js` `CM_NOODLE_WORDS`): includes minimums, loans and insurance.
- Fire drill "must-pay": everything, with the card at its minimum ($3,470).
- Fix: one `needsOf(x)` in js/math that includes the minimum payments, used by all four.

## Medium: labels and units

**M1. Two "25%" milestones on Home.**
- The debt hero's "Next milestone 25% gone, $7,300 to go · Aug 2027" is 25% of all debt.
- The ladder's "25% of heavy debt paid, $1,050 to go · Jan 2027" is 25% of heavy debt.
- Fix: name the hero's one "25% of all debt".

**M2. The Coast FI label and age differ by screen.**
- The ladder says "still reach FI at the FI age" (`js/registry/ladder.js:19`). The math uses `retireAge` (65 by default). Plan > FIRE says "by the age you set".
- Plan > FIRE "Next status" skips Coast and shows Lean (Aug 2043), while FOO dates Coast at Dec 2033.
- Fix: one label, "by age {retireAge}", and the statuses list feeds "Next status".

**M3. "Debt free" on start.html means cards only.**
- The row label carries "(cards and other consumer debt)", but the `movedWords` sentence says "Debt free was ... Now it is ...".
- Fix: say "cards paid off" in the sentence.

**M4. The Barista number uses two different spending bases.**
- start.html numbersOf uses `m.annualSpending` (today's spending).
- Plan's `fiTargets` uses `retirementSpending`.
- They differ once a retirement spending is typed.
- Fix: `retirementSpending` in both.

**M5. The Shockingly Simple Math years use a different rate base.**
- `simpleYears` and the Timeline "Savings rate to years" chart feed the M28 headline (401(k) and match on a bigger base) into `cmYearsAtRate`, which is defined on the share of take-home.
- K: 57% vs 51%.
- Fix: pass `savingsRate.ofTakeHome`, or document the base.

**M6. The Month end plan table does not add up to Spending.**
- Month end's table lists Utilities $120 + Food $525 + Transportation $525 + Rent $1,650 = $2,820, under a strip that says Spending $3,600. The $780 of debt payments are in the gut split but not in the table (`walk/_cash-flow_close.txt`).
- Fix: show the debt payments row (From Debt) in the table, or a "plus $780 debt payments" footer.

**M7. Fallback returns of 5% in views.**
- `js/start/app.js:779`, `1140` and `js/extras.js:241`, `276`, `290` use `x.realReturn ?? 0.05` or a default of `ret = 0.05`. The house default is 7%.
- It only matters if realReturn is ever null, but it is a second default.
- Fix: read `ref.presets.realReturn.default`.

**M8. Real and nominal sit side by side on the debt screens.**
- Interest totals are nominal ("$3,537"). Only Plan > Debt payoff adds "($2,765 in today's dollars)". FI math is all real.
- A planner reading "push FI back 30 months" (real) next to nominal interest may mix them.
- Fix: one "today's dollars" note on every interest total, or the toggle the Goals screen already has.

## Low: rounding and display polish

**L1. One FI card, two year counts.** Home's FI card says "24.5 years from now" (`js/ui/report-ui.js:451`, toFixed(1)) and on the next line "about 25 years from now" (`js/sowhat.js:40`, Math.round). start.html says "24 years 6 months". Plan > FIRE says "in 16.7 years". Fix: one `duration()` formatter.

**L2. Percent precision.** Home shows "25.0%" with "25% of what comes in" right under it. Coach 45.2% vs `app/` 45% (toFixed(0)) vs years.html pct. Fix: one pct formatter and precision per concept.

**L3. Runway and Rule of 5 decimals.** MATH.md shows 5.0 months for runway. Some screens print 1.7, the ladder prints whole dollars. Consistent today, but drills (`js/drills.js:13`) switches to years at 24 months while others say "Past 10 years".

**L4. Net worth > Assets "Total assets".** `js/screens.js:186` sums raw `a.value`, while M40 subtracts `unvested`. Assets minus Debt then does not equal Total for anyone with unvested money. Fix: use the M40 asset sum.

**L5. start.html chart axis.** `short()` rounds to $k and $M ("$52k"), so the axis never matches the $51,745 printed above. That is acceptable, but the first point reads differently from the M40 figure (see C5).

## Views that calculate (house rule: views never calculate)

Places where screen code does money math itself. Each one is a place numbers can drift from `js/math`:
- `js/ui/plan-ui.js:316`, `350`: savings rate and the FI line (H1).
- `js/ui/money-lists.js:778`: yearly contributions (H7).
- `js/start/app.js:1139`: withdrawal rate derived in the view (H4).
- `js/start/app.js:779`, `1140`: return fallbacks (M7).
- `js/ui/spending-ui.js:137-141`: the Budget's own fixed, variable and set-aside totals, separate from `flowOf` fixed and variable. They agree for Demo: $2,430 and $120.
- `js/ui/lists.js:341`, `353-354`: yearly ÷ 12.
- `js/ui/lists.js:432`: utilization (M35 exists in `js/math/debt.js`).
- `js/ui/money-lists.js:359`: home equity.
- `js/ui/fire-ui.js:69`: invested ÷ coast.
- `js/ui/paycheck-ui.js:45`: take-home × 12 ÷ n.
- `js/ui/simple-math-ui.js:20`: months ÷ 12.
- `js/screens.js:186`: assets total (L4).
- `js/solo/runway.js:14`: spending choice (H3).
- `js/solo/runway.js:44`: cash + investments for F-You.
- `js/solo/invest.js:134`: spending × 12.
- `js/solo/canonfw.js:24`, `43`, `56`: × 12 and months × monthly.

Side math outside `js/math` that the views treat as math:
- `js/extras.js`: `seriesOf`, `designOf`, `affordOnce`, with their own compounding and net worth.
- `js/solo.js`: `runwayOf`, `workYearsOf`, `debtFreeOf`, `coastOf`, `tripCostOf` (its own FI target), `habitCostOf`, `loanCostOf` (FI number = payment × 12 / wr).
- `js/payday.js:45`: "free to spend".
- `js/drills.js:26-34`: runway and needs.
- `js/home.js:33`: mortgage payment, duplicating `js/math/lender.js` and `truecost.js` loanPayment.

These should move into `js/math` with tests, or call the metrics they duplicate.

## Duplicates by concept (who computes it, and do they agree)

| Concept | Canonical | Other implementations | Agree? |
|---|---|---|---|
| Surplus | M27 `monthlySurplus` | `flowOf.free` (adds savings goals), `payday free`, `app leftOver`, `workYearsOf.kept`, `splitOf.left` | free matches only with no goals; payday never; years.html drops debt payments outside the gut number |
| Savings rate | M28 `savingsRate` | `plan-ui.js:316`, `workYearsOf`, `app savingsRate`/`savedNow`, `peSaving` | No once there is a 401(k), match or debt outside the gut number |
| Spending total | `inputsOf.spending` | `flowOf.spending` (+ debt), `app spending` + minimums, Budget view totals, fire drill must-pay | No (C6) |
| Take-home | `inputsOf.takeHome` | `app takeHome`, `journey` pay answers | Yes for these inputs |
| Net worth | M40 / `netWorthStatement` / `cmBalanceSheet` | `seriesOf` (no things), `app netWorth` (no car), `screens.js` Total assets | No (C5, H5) |
| Liquid NW | M41 | `app usableCash` (cash only), `cmFyou` reach | Different definitions, each labelled |
| Runway | M42 | `runwayOf`, `app cushion`, `drills lasts`, `qcBenefitRunway`, transitions M90, `backupRunway` | No when the gut number excludes debt (C6, H3) |
| Rule of 5 / big e | M43 / `bigEMonthsOf` | `app bigE`, `layers` big-e | Coach vs app differ (C6) |
| FI number | M50 | `coastOf`, `designOf`, `tripCostOf`, `loanCostOf`, `app retirement` (+health), `projection.js:276` | App differs (H5); designOf uses 4% always (H4) |
| FI date | M53 `fiDate` | `app monthsTo`/`forecast`, Timeline chart, `designOf`, `cmYearsAtRate` (from $0), `extras.seriesOf` | No (H1, H4, H5) |
| Debt-free / interest | M34 `debtFirstPlan` | `payoffPlan` (debt.html), consumerFree marker, `app debtPlan` | No (C1, C2) |
| Coast FI | M54 | `rcCoast` (status), `coastOf`, `app coastNeed` (number for 65 incl. health) | Number agrees; dates do not (C3) |
| Rule of 5 target | M43 | `app bigE` | See C6 |

## Not covered

- The game (`game/`) copies canonmath and frameworks as scripts. The copy test exists, but its screens were not walked.
- Chart pixels: echarts was stubbed.
- `app/` screens were not rendered. They were checked through their math functions only.
