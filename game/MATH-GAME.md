# The math of SLAM the Game: what each number is, where it comes from, how to check it

This page is for a reviewer: a programmer, a planner or a player who wants to redo a number. Each headline number of
the game is here with its formula, the file and function that computes it, the source of each constant, and the test
that proves it. The main web app has its own page, `MATH.md` at the root of the repository.

## Check it yourself in three commands

```
npm ci
npm run test:game                  # 7,000+ checks of the game, in Node.js, no browser
node tools/audit/run.mjs           # the second engine: about 10,000 made-up cases, each number worked out again in Python
```

`game/tests/math-sources-and-worked-example.js` holds the worked example below, with the arithmetic in its comments,
and checks each sourced constant against `data/reference-2026.json`. `docs/AUDIT.md` explains the second engine.

## Three kinds of number

Every constant is one of three kinds. The column "Kind" in the tables says which.

| Kind | Meaning | Where it lives |
|------|---------|----------------|
| **Law** | A number set by the IRS, the SSA or a state. It changes each year. | `data/reference-2026.json`, each row with its source and the date it was read. `game/data/limits2026.js` for the game. |
| **Study** | A number from published research that planners use as a default. | `data/reference-2026.json` (`presets`), with the reason. |
| **SLAM rule** | A choice of Eli's framework, not a law and not a study. Change it freely. | `js/registry/assumptions.js` (`RULES`) for the web app; the constant named in the table for the game. |

## The constants

| Constant | Value | Kind | Source | In code |
|----------|-------|------|--------|---------|
| Growth after inflation | 7% a year | Study | Long-run US stock return after inflation (Shiller data, `game/data/market.js`); presets 6%, 8%, 12% | `R` in `core/engine.js` |
| Withdrawal rate | 4% | Study | Bengen (1994) and the Trinity study (1998): 30-year retirements; presets 3%, 4.7%, 5.2% | `SWR` in `core/engine.js` |
| IRA limit 2026 | $7,500 | Law | IRS Notice 2025-67 | `ROTH` in `core/engine.js`, `LIMITS_2026.ira` |
| Social Security bend points 2026 | $1,286 and $7,749 | Law | ssa.gov/oact/cola/bendpoints.html | `SS_B1`, `SS_B2` |
| Social Security wage base 2026 | $184,500 a year | Law | SSA | `SS_MAX` (a month) |
| Social Security counted | 75% of the estimate | SLAM rule | More careful than the 2026 Trustees Report, which says about 83% is payable after 2034 | `passives()`, `c.x.ss` |
| Take-home to gross for Social Security | take-home / 0.8 | SLAM rule | A rough gross, used only for the Social Security estimate | `ssEst()` |
| Heavy debt | 8% APR or more | SLAM rule | Eli's line: above it, pay the debt before investing | `dbPlan()` filters, `c.high` |
| Big e (Rule of 5) | age / 5 months of spending | SLAM rule | Eli's framework | `d.target` in `deriveBase()` |
| Little e | $1,000, or 85% of a benefits savings limit when that is lower (SSI: $2,000, a couple $3,000), so saving never costs the benefit | SLAM rule (the SSI limit is Law) | Eli's framework; SSA for the SSI resource limit | `g[1]` in `deriveBase()`, `c.x.limit` |

A test fails when a Law or Study constant of `core/engine.js` and its sourced row disagree.

## The numbers, one by one

All money is in today's dollars, a month, unless the line says a year. `c` is one profile; `derive(c)` returns `d`.

| Number | Formula | Code |
|--------|---------|------|
| Cash | the cash lines, or months of cushion x spending before the ledger is on | `d.cash` |
| Net worth | cash + invested - debts | `d.nw` |
| Saved a year | (take-home - spending) x 12, never below 0 | `d.save` |
| Savings rate | (take-home - spending) / take-home | `d.rate` |
| FI number, plain | spending x 12 / 4% (25 times a year of spending) | `d.fiBase` |
| FI number to stop today | each year on its own: spending that year (an expense that ends, for example a mortgage, counts until it ends) less what is paid that year by Social Security, a pension or other income without work, never below 0, x 12. Each stretch of years is brought back to today at 4%, and the last one is paid for good (x 25) | `fiYears()`, `fiNeed(c, c.age)`, `d.fi` |
| Years to FI | the first whole year n in which invested x 1.07^n + saved a year x (1.07^n - 1) / 0.07 reaches the FI number of age + n | `yearsToFi()`, `d.yrs` |
| FI number on the FI date | `fiNeed(c, FI age)` | `d.fiAt` |
| Coast FI number | the FI number at the stop age / 1.07^(years to the stop age) | `d.coastNum` |
| Quiet Quitting FI | invested plus only $7,500 a year until the stop age reaches the FI number at the stop age | `d.qq` |
| Free to spend this month | when take-home covers spending: the flexible part of spending; else take-home - bills | `freeToSpend()` |
| Free of costly debt | the month the last debt at 8% or more ends, in the order of the player's debt plan (highest rate first when none is kept), at today's payments | `lkHome()` in `features/look.js`, `dbMine()` in `core/engine-life.js` |
| The plan run | month by month for up to 50 years. What is paid on debts now is a part of spending, so each debt gets its interest and its payment every month. Of the money left (take-home less spending, and the payments of the debts that are gone): goals on the path take their share, then the first $1,000, the debts at 8% or more, the full emergency fund, then it is invested. A plan with one total for what is owed counts the smallest card payment on it: the interest plus 1%, at least $25, never more than fun and everything else | `goalSim()`, `runDebts()`, `dbStep()` in `core/engine-life.js` |
| Work optional | the first month of the plan run in which the emergency fund is full, no debt at 8% or more is left, and the money invested reaches the FI number of that age | `workOptional()` in `core/engine-life.js` |
| Tax on the way out (way 3 of What it could be; only when it is counted) | each year after work: the federal tax on the traditional money taken out and moved to Roth plus the taxed part of Social Security, with 15% or 20% on the gains over the 0% line, and the state's tax on the first two without Social Security. A single person at 67 with $30,000 traditional, $24,000 of Social Security and $5,000 of gains: $15,550 of the benefit is taxed, $45,550 less $18,150 is $27,400, and 1,240 + 12% x 15,000 = $3,040 | `cbTaxYear()` in `features/couldbe.js`, `core/outtax.js` |
| The home that is sold one day (way 5 of What it could be; only when it is counted) | worth today, less 6% to sell, less the loan that is left at that age, less tax on a gain over $250,000 ($500,000 joint), less the next home with 3% to buy it. It goes into the taxable account at the end of that year; a rent goes on top of each year after. The number is never under what the years before the sale need. Worth $400,000 with $120,000 owed and a next home of $200,000: 400,000 - 24,000 - 120,000 - 206,000 = $50,000 | `cbHomeOf()` in `features/cbhome.js`, `core/homesale.js` |
| Era | the last gate passed in order: little e, the match, no heavy debt, big e, the tax step, Quiet Quitting FI, Coast FI, FI | `d.g`, `d.era` |

## The worked example

A made-up player: age 30, stops by 60, take-home $5,000 a month, spending $3,500, $40,000 invested, 3 months of spending
in cash, no debt, Social Security counted at 75%.

| Step | Arithmetic | Result |
|------|-----------|--------|
| Cash | 3 x 3,500 | $10,500 |
| Net worth | 10,500 + 40,000 | $50,500 |
| Saved a year | (5,000 - 3,500) x 12 | $18,000 |
| Savings rate | 1,500 / 5,000 | 30% |
| FI number, plain | 3,500 x 12 / 0.04 | $1,050,000 |
| Social Security at 67 | AIME = 5,000 / 0.8 = 6,250; 0.9 x 1,286 + 0.32 x (6,250 - 1,286) | $2,746 a month |
| Counted at 75% | 0.75 x 2,746 | $2,059.50 |
| The part it never covers | (3,500 - 2,059.50) x 12 / 0.04 | $432,150 |
| The bridge from 30 to 67 | (1 - 1.04^-37) / 0.04 = 19.1426; x 2,059.50 x 12 | $473,090 |
| FI number to stop today | 432,150 + 473,090 | $905,240 |
| FI number at 49 | 432,150 + 12.6593 x 24,714 | $745,012 |
| Invested after 19 years | 40,000 x 1.07^19 + 18,000 x (1.07^19 - 1) / 0.07 | about $817,500 |
| Years to FI | year 19 is the first that reaches its own age's number | 19, FI at 49 |
| Coast FI number | (432,150 + 6.0021 x 24,714) / 1.07^30 = 580,485 / 7.6123 | $76,257 |
| Big e | 30 / 5 | 6 months |

### Decision of Nov 29 2026: the FI date

Before Nov 29 2026, years to FI compared the money with the number to stop TODAY ($905,240). That number pays for 37
bridge years before Social Security, but a person who reaches FI at 49 only has 18 bridge years left. The game now
compares each year's money with that year's own FI number, the way FI planners (ProjectionLab, cFIREsim, a CFP's
retirement-income run) date FI. For the example the date moves from 51 to 49. With no Social Security, pension or
ending expense the two ways give the same year. The old way is one line in `deriveBase()` (`yearsTo(c.inv, d.save,
d.fi)`), named in the comment there.

## What this math does not do yet

These are known and listed so that nobody reads more into a number than it holds.

- Taxes on withdrawals and health insurance before 65 are not in the FI number (see `MATH.md`, the review table).
- The game counts one person's Social Security from their own take-home; a spouse's own record is not modelled
  (`KNOWN-WEAK.md`, C14).
- The simulators about loans count in future dollars; the rest of the game in today's dollars (`KNOWN-WEAK.md`, C9).
- The second engine at seed 7 (`node tools/audit/run.mjs 2000 7`, run Dec 27 2026) finds one rounding case of
  `cmYearsAtRate` (one month of 2,000 cases), which was there before Nov 29 2026. The 12 era months of `goalSim` that
  differed before are gone. The short run inside `node --test` passes.
