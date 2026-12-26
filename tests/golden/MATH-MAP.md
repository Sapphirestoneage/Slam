# Where the plan's numbers come from

Every number on the plan is worked out by one function in `app/js/math/`. A screen never does math: it shows what
the function gives back. This page lists the functions behind the numbers the golden tests check, what each gives
back, and in plain words how.

Words you will see: **take-home** is pay after tax. **A month** means every number is per month unless it says a year.
**Invested** is retirement accounts plus other investments (not cash, not the home).

| Number on the plan | Function | File | What it gives back, in plain words |
|---|---|---|---|
| Take-home a month | `takeHome` | `picture.js` | Each paycheck times the paychecks in a month (every 2 weeks = 26 / 12), plus every other source of money (unemployment, a gig, a housemate's pay). |
| Spending a month | `spending` | `picture.js` | Home + food + getting around + bills + fun. Giving is added only when its switch is on. |
| Debt payments | `minimums` | `picture.js` | Each debt's minimum. A mortgage is already inside Home, so it is not added again. |
| Left over (monthly surplus) | `leftOver` | `picture.js` | Take-home minus spending minus debt payments. |
| Savings rate | `savingsRate` | `picture.js` | (Retirement money from pay + the employer match + what is left over) divided by (take-home + retirement from pay + match). |
| Net worth | `netWorth` | `picture.js` | Every account and the home, minus everything owed. |
| Little e | `littleE` | `picture.js` | $1,000, or your highest deductible if that is smaller. |
| Big e | `bigE` | `picture.js` | (Your age / 5) months of spending plus debt payments. At 30 that is 6 months. |
| Tax rate | `taxes` (uses `taxOn`) | `tax.js` | All tax for the year (federal income tax after credits, Social Security, Medicare, state) divided by pay before tax. |
| True hourly wage | `trueWage` | `joy.js` | On paper: pay before tax divided by hours worked. Real: take-home minus what work costs, divided by hours worked plus the commute. |
| Safe to spend, overall | `safeToSpend` (uses `freeToSpend`) | `safe.js` | What is left for wants this month after needs, bills, debt payments and what the plan saves, minus wants already spent and anything another category went over. |
| Safe to spend, each category | `safeToSpend` | `safe.js` | The plan's amount for the category minus what was logged in it this month. |
| Debt payoff date and interest (the plan) | `debtPlan` (uses `payoff`) | `moves.js`, `debt.js` | Month by month: every debt gets its minimum, and what is left over goes to the heavy debts (8% and up), highest rate first, after little e is full. |
| Avalanche and Snowball | `MONEY.order` (uses `payoff`) | `sims-money.js` | The same payoff twice with the same extra: highest rate first, then smallest balance first. Both dates and both interest totals. |
| Return on Hassle | `CALCS.hassle` | `depth.js` | Four chores (move cash to high-yield savings, call for a lower card rate, move a card to 0%, drop a card's yearly fee): what each saves a year, divided by the hours it takes. The best hour wins. |
| FOO step (where you are on the road) | `path`, `currentStep` | `path.js` | The nine steps in Eli's order: money in and out, little e, the match, heavy debt, big e, retire on time, Quiet Quitting FI, Coast FI, FI. The step shown is the first one not done. |
| FI number (Regular) | `retirement` (uses `forecast`, `healthPile`) | `retire.js`, `forecast.js`, `after.js` | 25 times a year of spending (the 4% rule), plus a health and insurance part: Medicare from 65, and your own cover from the day work stops until 65. |
| Health and insurance part | `healthPlan`, `healthPile` | `after.js` | Medicare a year / 4%, for each person, discounted at 7% a year until 65. Plus the marketplace price month by month until 65 (when work gave the cover), each year discounted at 7% for the years it waits. |
| Lean FI, Fat FI | `kinds` | `later.js` | Lean: 25 times a year of the needs only. Fat: 150% of today's spending. Each with its own health part. |
| Coast FI | `retirement` | `retire.js` | The number for stopping at 65, divided by 1.07 for each year until 65: invested today, it grows there with nothing added. |
| Quiet Quitting FI | `retirement` (uses `quietNeed`) | `retire.js` | What has to be invested today so that only a full Roth IRA a year (plus any match) still gets you to the 65 number. Never less than one year of that. |
| Years to FI, whole plan | `forecast` | `forecast.js` | Month by month, every spare dollar follows the road (little e, heavy debt, big e, then investing) and grows at 7%. The first month invested covers the FI number. |
| Years to FI, today's pace | `retirement` (uses `monthsTo`) | `retire.js` | Only what already goes to retirement each month (your part plus the match), growing at 7%. |

The assumptions all of these read are in one place: `app/js/math/core/rules.js` (7% after inflation, 4% withdrawal, the
8% heavy-debt line, little e, Rule of 5, Fat at 150%).

## What the golden tests do not reach

These are worked out by the app but are not in the six households, and why:

- **The stress test against market history and the guardrails** (`later.js`): it replays every stretch since 1871
  from `data/history.json`. Checking it by hand means replaying 150 years of returns; it has its own tests in
  `app/test/later.test.js`.
- **Social Security estimates** (`social.js`, shared core `shared/socialsecurity.js`): an estimate from pay needs the
  earnings history. The core is shared and tested in `test/`.
- **State and city tax, the earned income credit, child care credit, saver's credit**: the six households live in a
  state with no income tax and earn above the credit lines. Checked elsewhere against the older engine
  (`app/test/tax.test.js`, `parity.test.js`).
- **The runway** (how long cash lasts between jobs, `flow.js`): Household B's FOO step is the runway step, but the
  number of months has its own between-jobs tests.
- **Barista FI**, the net worth path chart, the safety net, student loan plans (IDR, PSLF): outside the numbers asked
  for.
- **Self-employed tax**: Household C's tax counts both halves of payroll tax. The 20% deduction for qualified business
  income (Section 199A) is not in the app or in the hand math; a CPA would add it.
