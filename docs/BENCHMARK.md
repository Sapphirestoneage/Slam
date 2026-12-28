# Benchmark map: what six planning products take in and give back, and where SLAM stands

Written 2026-12-26.

## How to read this

- One table. Each row is one input (something a person or a professional enters) or one output (a report or an export).
- Six columns say whether each product has it. The SLAM column says "has it", "has it differently" or "missing". SLAM here means the app in `app/`.
- Every "has it differently" has a note that starts "On purpose:" (with the reason) or "Gap:". Every "has it" names the file or screen.
- The rows are in this document's own words. No vendor wording and no vendor screen is copied.

## About the sources

The vendor sites could not be opened from this machine on 2026-12-26. The network allowlist of the session does not include them. So no cell in the six product columns was checked against a vendor's own help page in this run. Each cell carries a mark that says where it came from:

| Mark | Where the cell came from |
|---|---|
| (s) | A web search summary of a public page, read 2026-12-25. The page itself was not opened. |
| (o) | The older notes (Part 2 of this file), researched November 2026, when the pages were opened. |
| (m) | Memory. Not checked again. |

Cell values: "yes", "no", "partly" (a narrower form, or it comes from a document and is not typed), "unknown" (the sources reached did not describe it, the feature may still exist), "n/a" (the question does not fit that kind of product). Treat every (s) and (m) cell as likely, not confirmed.

To check each cell against the vendor's own pages, allow these hosts in the session's network settings:

- help.rightcapital.com
- www.rightcapital.com
- emoneyadvisor.com
- www.moneyguidepro.com
- www.envestnet.com
- help.holistiplan.com
- www.holistiplan.com
- help.boldin.com
- www.boldin.com
- projectionlab.com

Other limits: MoneyGuide has the most (m) cells. eMoney's help center needs an advisor login, so its cells lean on press releases and news. Holistiplan reads documents and works on tax; it is not a full planner, so most planner rows read "no" for it. The count of 1,000 runs for MoneyGuide comes from plans that advisory firms published, not from a vendor page.

The SLAM column was filled by reading the code on branch `beta` on 2026-12-26. Two parts of this batch were still in the build then: the document reader (`app/js/math/docs/docread.js`, screen `#/docs`) was not in the tree, and the retirement engine adapter (`app/js/math/retire/retireplan.js`) had no screen yet. Rows that depend on them say so.

## Part 1: the table

108 rows: 51 "has it", 35 "has it differently", 22 "missing".

| Area | Input or output | RightCapital | eMoney | MoneyGuide | Holistiplan | Boldin | ProjectionLab | SLAM | Note |
|---|---|---|---|---|---|---|---|---|---|
| Input: household | Who is in the household (each adult, with age or birth date) | yes (o) | yes (o) | yes (m) | yes (s) | yes (o) | yes (o) | has it differently | On purpose: the plan asks for an age and whether there is a partner, not a name or a birth date. `app/data/questions.json` (`age`, `couple`, `p_age`). |
| Input: household | Children and other people who depend on the household | yes (o) | yes (m) | yes (m) | partly (m) | yes (m) | yes (m) | has it | `app/data/questions.json` (`dependents`, `kids_n`), used by `app/js/math/tax/tax.js`. |
| Input: household | The person can fill in the plan, not only the professional | yes (o) | yes (o) | yes (m) | partly (s) | yes (o) | yes (o) | has it | Alone, or with a coach on a call: `app/js/screens/people/call.js`, `app/js/screens/people/together.js`, `app/js/screens/people/invite.js`. |
| Input: household | Made-up data to start from before real numbers are in | yes (o) | yes (o) | unknown | yes (s) | unknown | yes (o) | has it differently | On purpose: typical numbers stand in, greyed, until each real answer replaces one. `app/js/math/core/rough.js`. |
| Input: household | The professional can change the intake questions | yes (o) | yes (s) | unknown | no (s) | no (s) | no (s) | has it | The admin edits wording, order and when a question shows: `app/js/screens/people/editor.js`. |
| Input: income | Pay from a job | yes (o) | yes (o) | yes (m) | partly (s) | yes (o) | yes (o) | has it differently | On purpose: the plan asks for take-home pay, the number people know. Gross pay is worked back (`app/js/math/tax/tax.js`) or taken from the stub (`app/js/math/tax/paycheck.js`). |
| Input: income | How often pay arrives | no (o) | unknown | no (m) | no (s) | unknown | yes (o) | has it | `pay_every` in `app/data/questions.json`; pay periods in `app/js/math/tax/paycheck.js`. |
| Input: income | One paycheck rebuilt from gross pay to net pay, line by line | no (s) | unknown | no (m) | unknown | no (o) | no (s) | has it | `app/js/math/tax/paycheck.js`, screen `#/paycheck`. It compares with the real stub and flags a line off by more than $5. Rules in `app/data/payroll-2026.json`. |
| Input: income | Form W-4 or other withholding settings | no (o) | unknown | unknown | unknown | unknown | yes (o) | has it | `federalWithholding` in `app/js/math/tax/paycheck.js` (IRS Pub 15-T). |
| Input: income | Workplace plan saving as dollars, a percent of pay, or the yearly limit | yes (o) | yes (m) | yes (m) | no (s) | yes (o) | yes (m) | has it differently | Gap: dollars only (`retire_monthly`, and the pre-tax lines of the stub in `app/js/math/tax/paycheck.js`). No percent of pay and no "up to the limit" choice. |
| Input: income | Employer match | yes (o) | yes (m) | yes (m) | no (s) | yes (o) | unknown (o) | has it differently | Gap: the plan asks whether the match is taken and for one amount (`match`, `match_amt`). It has no match formula by tiers. |
| Input: income | Income from self-employment or a business | yes (m) | yes (m) | yes (m) | partly (s) | yes (m) | yes (m) | has it | `work` answer and income sources (`app/js/math/core/income.js`); self-employment tax in `app/js/math/tax/tax.js`. |
| Input: income | Pay in company stock (options, units that vest, purchase plans) | yes (m) | yes (m) | yes (m) | no (s) | unknown | yes (m) | missing | Later: `BACKLOG.md` BL.6 (vesting schedule). |
| Input: income | Rent from a property | yes (m) | yes (m) | yes (m) | partly (m) | yes (s) | yes (s) | has it differently | Gap: rent is one line under other income (`app/js/math/core/income.js`). The plan has no property costs and no rental tax lines. |
| Input: income | One-time money coming in (a windfall, an inheritance) | yes (m) | yes (m) | yes (m) | no (s) | yes (s) | yes (m) | missing | Later: `SPEC-DRIFT.md` F210 (expected inheritance). |
| Input: taxes | Filing status | yes (m) | yes (m) | yes (m) | partly (s) | yes (m) | yes (m) | has it | `filing` in `app/data/questions.json`; `app/js/math/tax/tax.js`. |
| Input: taxes | State of residence, for state tax | yes (m) | yes (m) | yes (m) | partly (s) | yes (m) | yes (s) | has it differently | Gap: New York (state and city) by its own brackets and credits. Any other state by one rate. `app/js/math/tax/statetax.js`. |
| Input: taxes | Bring in a federal return (Form 1040) as a PDF | yes (s) | yes (s) | unknown | yes (s) | no (s) | no (s) | has it differently | On purpose: the browser reads a text PDF, nothing is uploaded, and the person confirms every value. A photo of a pay stub, a W-2 or a statement is read on the device as well (`app/js/math/docs/photoread.js`). `app/js/math/docs/docread.js`, screen `#/docs`. |
| Input: taxes | Bring in a W-2, a 1099 or a pay stub | partly (s) | unknown | unknown | unknown | no (s) | no (s) | has it differently | Gap: a pay stub and a W-2 as a text PDF or a photo, but no 1099. `app/js/math/docs/docread.js`, `app/js/math/docs/photoread.js`. |
| Input: taxes | Deductions: the standard amount or an itemized list | yes (m) | yes (m) | partly (m) | partly (s) | partly (m) | yes (m) | has it | `app/js/math/tax/tax.js` takes the larger one; `app/js/math/tax/taxview.js` shows which. `SPEC-DRIFT.md` F039 still lists this as not built. |
| Input: taxes | Choice of which future tax law to assume | yes (s) | unknown | unknown | yes (m) | unknown | unknown | missing | Gap: there is no choice of future tax law. Next year in the tax view uses the 2027 numbers read off the IRS documents on 2026-12-26; a row with no 2027 figure is marked "2026 rule". |
| Input: spending | Living costs as one total | yes (o) | yes (o) | yes (m) | no (s) | yes (o) | yes (o) | has it | `spend_total`; `app/js/math/core/guess.js`. |
| Input: spending | A budget by category | yes (o) | yes (o) | yes (m) | no (s) | yes (o) | partly (o) | has it | Five spending groups in `app/data/questions.json`; `app/js/math/today/safe.js`, `app/js/math/money/keep.js`. |
| Input: spending | Spending after work stops, set apart from spending today | yes (o) | yes (m) | yes (m) | no (s) | yes (m) | yes (o) | has it | `ret_spend`; everyday spending by age in `app/js/math/retire/after.js`. |
| Input: spending | Health care and Medicare costs | yes (o) | yes (m) | yes (m) | partly (s) | yes (o) | yes (m) | has it | Own cover, then Medicare premiums and out-of-pocket costs, each person: `app/js/math/retire/after.js`. |
| Input: spending | Cost of long-term care | yes (o) | yes (m) | yes (m) | no (s) | yes (s) | unknown | has it | A what-if late in life: `app/js/math/retire/after.js`, `app/js/screens/plan/later.js`. |
| Input: debts | Loans and cards with balance, rate and payment | yes (o) | yes (m) | yes (m) | no (s) | yes (o) | yes (o) | has it | Ten debt kinds in `app/js/math/core/rules.js`; `app/js/screens/money/ledger.js`; `app/js/math/core/debt.js`. |
| Input: debts | A mortgage linked to its home | yes (m) | yes (m) | yes (m) | partly (m) | yes (s) | yes (o) | has it differently | Gap: the mortgage is a debt line and the home value is an account line. Nothing links the two. `app/js/math/core/rules.js`, `app/js/math/core/homes.js`. |
| Input: debts | Extra payments on a debt | yes (o) | unknown (o) | unknown | no (s) | yes (o) | yes (o) | has it | `extra` in `app/js/math/core/debt.js`; simulator "Pay extra on a debt, or invest it" (`app/data/sims.json`). |
| Input: debts | Order of payoff: highest rate first or smallest balance first | yes (o) | unknown (o) | unknown | no (s) | unknown (o) | unknown (o) | has it | Simulator "Which debt first": `app/js/math/whatif/sims-money.js`. |
| Input: debts | What a refinance would change | yes (o) | unknown | unknown | no (s) | unknown | unknown | has it | Simulator "Refinance a debt": `app/js/math/whatif/sims-money.js`. |
| Input: accounts | Account kinds: workplace plan, IRA, Roth, HSA, education plan, taxable | yes (o) | yes (o) | yes (m) | no (s) | yes (o) | yes (o) | has it differently | Gap: twelve kinds in `app/js/math/core/rules.js`, with no 529 and no 457 kind. Those go under "Something else". |
| Input: accounts | Holdings listed one by one, by ticker | yes (m) | yes (o) | yes (m) | no (s) | unknown | no (m) | missing | Later: `BACKLOG.md` BL.2 (look up tickers and fund data). |
| Input: accounts | What was paid for an investment (cost basis) | yes (m) | yes (m) | yes (m) | no (s) | yes (m) | yes (o) | has it differently | Gap: one rule stands in for every taxable account. Half of what comes out counts as growth (`gainShare` in `app/js/math/core/rules.js`). |
| Input: accounts | Homes and other things owned | yes (m) | yes (o) | yes (m) | no (s) | yes (s) | yes (o) | has it | Home value is an account kind (`app/js/math/core/rules.js`); amounts to tap in `app/js/math/core/homes.js`. |
| Input: accounts | Assumed return and inflation | yes (m) | yes (m) | yes (m) | no (s) | yes (o) | yes (o) | has it differently | On purpose: one set of assumptions, each with its source, so every screen agrees (`app/js/math/core/rules.js`). The person picks the share in stocks (`app/js/math/retire/later.js`). |
| Input: insurance | Life insurance policies | yes (o) | yes (o) | yes (m) | no (s) | partly (o) | unknown (o) | has it differently | Gap: one answer and one amount (`life`, `life_amt`). No list of policies. |
| Input: insurance | Disability and long-term care policies | yes (o) | yes (m) | yes (s) | no (s) | partly (m) | no (s) | has it differently | Gap: one answer about disability cover (`disability`). No policy details and no long-term care policy. |
| Input: insurance | Home, car and umbrella policies | yes (o) | yes (m) | unknown | yes (s) | no (s) | partly (o) | missing | Gap. |
| Input: insurance | Annuities | yes (m) | yes (m) | yes (s) | no (s) | yes (s) | unknown | missing | Gap. ("Annuity math" in `app/js/math/retire/retireways.js` is a way to take money out, not an annuity the person owns.) |
| Input: goals | Age to stop working | yes (o) | yes (m) | yes (m) | no (s) | yes (o) | yes (o) | has it | `retire_age`; simulator "Stop working earlier or later". |
| Input: goals | Paying for education | yes (o) | yes (m) | yes (m) | no (s) | yes (m) | yes (m) | has it | Goal kinds for school and for the kids' tuition: `app/js/math/plan/goalplans.js`. |
| Input: goals | A large purchase | yes (o) | yes (o) | yes (m) | no (s) | yes (m) | yes (o) | has it | `app/js/math/plan/goalplans.js`; simulators "Buy a car" and "A big one-time spend". |
| Input: goals | Goals put in order of importance | unknown | unknown | yes (m) | no (s) | partly (o) | partly (o) | has it | The rank decides which goal gets spare money first: `app/js/math/plan/life.js`; drag to rank in `app/js/screens/plan/life.js`. |
| Input: goals | Life events on a timeline | yes (o) | yes (m) | unknown | no (s) | yes (o) | yes (o) | has it | Each milestone has a "can" date and a "want" date: `app/js/math/plan/life.js`, `app/js/screens/plan/life.js`. |
| Input: goals | Money to leave behind | yes (m) | yes (m) | yes (m) | no (s) | yes (s) | unknown | missing | Gap. |
| Input: retirement | The age the plan runs to | yes (m) | yes (m) | yes (m) | no (s) | yes (o) | yes (m) | has it differently | On purpose: every plan is tested to age 95, longer than most lives (`planToAge` in `app/js/math/core/rules.js`). |
| Input: retirement | Which accounts money comes out of first | yes (m) | yes (m) | yes (m) | no (s) | yes (s) | yes (s) | has it differently | Gap: the order is the engine's default (`app/js/math/retire/retireplan.js`). The person chooses how much comes out (eight ways), not from where. |
| Input: retirement | A plan to move pre-tax money to Roth | yes (s) | yes (s) | yes (m) | yes (s) | yes (s) | yes (s) | has it differently | Gap: one rule, up to the top of the 22% bracket each year (`tryConversions` in `app/js/math/retire/retireplan.js`). No other target. |
| Input: retirement | Withdrawals the IRS requires from pre-tax accounts | yes (m) | yes (m) | yes (m) | partly (m) | yes (s) | yes (m) | has it | `requiredOut` in `app/js/math/retire/retireplan.js`; `requiredWithdrawal` in `app/js/math/tax/taxview.js`. |
| Input: retirement | Early access to retirement money without a penalty (72(t) payments) | unknown | unknown | unknown | no (s) | unknown | yes (s) | missing | Gap. A related idea is Later: `BACKLOG.md` (Roth conversion ladder). |
| Input: Social Security and pensions | Social Security benefit | yes (m) | yes (m) | yes (s) | partly (s) | yes (s) | yes (s) | has it | Estimated from pay, or the figure from the statement (`ss_pia`): `app/js/math/retire/social.js`. |
| Input: Social Security and pensions | Age to start Social Security | yes (m) | yes (m) | yes (s) | no (s) | yes (s) | yes (s) | has it | `CLAIMS` in `app/js/math/retire/social.js`. |
| Input: Social Security and pensions | Pension | yes (m) | yes (m) | yes (m) | partly (s) | yes (s) | yes (s) | has it differently | Gap: a pension counts once it pays (`app/js/math/core/income.js`, `taxx.pension` in `app/js/math/tax/taxview.js`). A pension that starts in the future is Later (`SPEC-DRIFT.md` F209). |
| Input: estate | Checklist of papers: will, power of attorney, health care directive | yes (s) | yes (m) | unknown | yes (s) | yes (m) | unknown | has it differently | On purpose: the plan asks yes or no and turns a "no" into a thing to do. It does not hold the papers. `will`, `proxy`; `app/js/math/today/gaps.js`, `app/js/math/plan/outlook.js`. |
| Input: estate | Who inherits each account | partly (s) | yes (m) | yes (m) | partly (s) | unknown | unknown | has it differently | Gap: one yes or no for all retirement accounts (`benef`), not a name on each account. |
| Input: estate | Trusts and planned gifts | yes (s) | yes (m) | yes (s) | partly (s) | no (s) | unknown | missing | Gap. |
| Output: net worth and cash flow | Net worth statement | yes (o) | yes (o) | yes (m) | no (s) | yes (o) | yes (o) | has it | `app/js/screens/money/statements.js`; `app/js/math/core/picture.js`. |
| Output: net worth and cash flow | Net worth over time | yes (o) | unknown (o) | unknown | no (s) | unknown (o) | yes (o) | has it | One row a month from check-ins and bank files: `app/js/math/today/progress.js`, `app/js/screens/today/progress.js`. |
| Output: net worth and cash flow | Cash flow table, year by year | yes (o) | yes (m) | yes (m) | no (s) | yes (m) | yes (s) | has it differently | Gap: the forecast runs month by month (`app/js/math/plan/forecast.js`) and the years after work come from `app/js/math/retire/retireplan.js`. No one table shows every year of the plan. |
| Output: net worth and cash flow | Cash flow drawn as a flow diagram | unknown | unknown | unknown | no (s) | unknown | yes (s) | has it differently | Gap: where the money goes each month is a list by account (`app/js/math/core/flow.js`), not a diagram. |
| Output: net worth and cash flow | Budget next to real spending | yes (o) | yes (o) | unknown | no (s) | unknown | no (s) | has it | From the money log and bank files: `app/js/math/today/safe.js`, `app/js/math/money/actual.js`. |
| Output: net worth and cash flow | Debt payoff schedule | yes (o) | unknown (o) | unknown | no (s) | unknown (o) | yes (o) | has it | Month by month: `app/js/math/core/debt.js`; chart in `app/js/screens/plan/charts.js`. |
| Output: tax | The year's tax in the order of Form 1040 | yes (s) | yes (m) | yes (m) | yes (s) | partly (m) | yes (s) | has it | `app/js/math/tax/taxview.js`, screen `#/taxview`. From the plan's own numbers, each line with its math. |
| Output: tax | Reads an uploaded return, including scans | yes (s) | yes (s) | unknown | yes (s) | no (s) | no (s) | has it differently | On purpose: a text PDF is read in the browser, and a photo is read on the device. No server and no AI calls. The person confirms every value. `app/js/math/docs/docread.js`, `app/js/math/docs/photoread.js`. |
| Output: tax | Room left in the tax bracket | yes (s) | yes (s) | yes (s) | yes (s) | yes (m) | yes (s) | has it | `app/js/math/tax/taxview.js`; "bracket room" in `app/js/math/plan/depth.js`. |
| Output: tax | Marginal rate and effective rate | yes (m) | yes (m) | unknown | yes (m) | yes (m) | yes (s) | has it | `app/js/math/tax/taxview.js`. |
| Output: tax | What Roth conversions change, year by year | yes (s) | yes (s) | yes (m) | yes (s) | yes (s) | yes (s) | has it | The same plan with and without conversions: `tryConversions` in `app/js/math/retire/retireplan.js`. The screen is in the build now. |
| Output: tax | Medicare premium tiers by income (IRMAA) | yes (s) | unknown | yes (s) | yes (s) | yes (s) | yes (s) | missing | Gap. Medicare premiums are counted (`app/js/math/retire/after.js`), the income tiers are not. |
| Output: tax | Capital gains brackets and the 3.8% tax on investment income | yes (s) | unknown | unknown | yes (m) | unknown | yes (s) | has it differently | Gap: gains are taxed by their own lines after work stops (`app/js/math/tax/tax.js`, `app/js/math/retire/later.js`). The tax view has no gains lines and the 3.8% tax is not counted. |
| Output: tax | State tax estimate | yes (m) | yes (m) | yes (m) | partly (s) | yes (m) | yes (s) | has it | `app/js/math/tax/statetax.js`. New York in full; any other state by one rate (see the state row above). |
| Output: tax | Amount to pay during the year to avoid a penalty | unknown | unknown | unknown | yes (s) | unknown | unknown | missing | Gap. `app/js/math/tax/paycheck.js` gives the refund or the amount owed for the year, not the penalty-safe amount. |
| Output: tax | Two tax years or two cases side by side | yes (s) | yes (m) | yes (s) | yes (s) | yes (o) | yes (o) | has it differently | Gap: this year and next year side by side (`taxYears` in `app/js/math/tax/taxview.js`), and next year uses the 2027 numbers that are published (standard deduction, brackets for all three filing statuses, credits, account limits, Social Security limits, the tax taken from pay); the other rows are marked "2026 rule". |
| Output: retirement | Random market runs | yes (o) | yes (o) | yes (s) | no (s) | yes (o) | yes (s) | has it | 1,000 runs with a fixed seed: `app/js/math/retire/retireplan.js`, on the MIT-licensed engine of Zack Williams in `game/vendor`. The screen is in the build now. |
| Output: retirement | Replay of real market history | unknown | unknown | no (m) | no (s) | no (m) | yes (o) | has it | Every stretch since 1871: `app/js/math/retire/later.js`, `app/js/screens/plan/later.js`, `app/data/history.json`. |
| Output: retirement | Share of runs in which the money lasts | yes (o) | yes (o) | yes (s) | no (s) | yes (o) | yes (o) | has it differently | On purpose: shown as a count, "X of 100 work", which reads plainer than a percent and carries no verdict. `app/js/math/retire/retireplan.js`. |
| Output: retirement | Range of outcomes (bands or percentiles) | partly (o) | yes (o) | unknown | no (s) | yes (o) | yes (o) | has it | Percentile bands in `summaryOf`, `app/js/math/retire/retireplan.js`. |
| Output: retirement | Tests against hard times | yes (o) | yes (o) | yes (s) | no (s) | yes (o) | yes (o) | has it | The hardest stretch of history (`app/js/math/retire/later.js`); simulator "Lose my job". |
| Output: retirement | Spending that moves with the market inside limits | yes (m) | unknown | unknown | no (s) | yes (s) | unknown | has it | Guardrails and seven other ways to take money out: `app/js/math/retire/retireways.js`, `app/js/math/retire/later.js`. |
| Output: retirement | One figure for how much is safe to spend a year after work | unknown | unknown | unknown | no (s) | yes (o) | unknown | has it differently | Gap: the solver names the one change that reaches 90 of 100 (`oneChange` in `app/js/math/retire/retireplan.js`), which can be a spending change. No standing figure. (`app/js/math/today/safe.js` is this month's spending, a different number.) |
| Output: retirement | What-if cases or a solver | yes (o) | yes (o) | yes (s) | yes (s) | yes (o) | yes (o) | has it | Main and three sims (`app/js/math/whatif/scen.js`), 19 simulators (`app/data/sims.json`), and the solver in `app/js/math/retire/retireplan.js`. |
| Output: retirement | Switch between today's dollars and future dollars | yes (o) | unknown | unknown | no (s) | partly (o) | yes (o) | has it differently | On purpose: every number is in today's dollars, so a person can compare it with prices they know. `app/js/math/retire/later.js`, `app/js/math/retire/retireplan.js`. |
| Output: Social Security | Starting ages compared side by side | yes (o) | yes (s) | yes (s) | no (s) | yes (s) | partly (s) | has it | `claimTable` in `app/js/math/retire/later.js`. |
| Output: Social Security | What the survivor keeps if one partner dies | unknown | unknown | yes (s) | no (s) | unknown | unknown | has it | `survivor` in `app/js/math/retire/social.js`. |
| Output: insurance | How much life insurance is needed | yes (o) | yes (o) | yes (s) | no (s) | no (s) | no (s) | has it differently | Gap: a rule of thumb, ten times a year of pay when someone counts on it (`app/js/math/today/gaps.js`). Not worked from the survivor's cash flow. |
| Output: insurance | How much disability or long-term care cover is needed | yes (o) | yes (m) | yes (s) | no (s) | partly (m) | no (s) | has it differently | Gap: a thing to do ("price disability insurance", `app/js/math/today/gaps.js`) and a long-term care cost what-if (`app/js/math/retire/after.js`). No cover amount. |
| Output: insurance | Review of home, car and umbrella cover | unknown | unknown | unknown | yes (s) | no (s) | no (s) | missing | Gap. |
| Output: estate | Chart of who gets what | yes (s) | yes (s) | yes (m) | partly (s) | no (s) | no (s) | missing | Gap. |
| Output: estate | Federal estate tax estimate | yes (s) | yes (m) | yes (s) | unknown | partly (m) | unknown | missing | Gap. |
| Output: estate | A will or trust summed up in plain words | no (s) | unknown | unknown | yes (s) | no (s) | no (s) | missing | Gap. |
| Output: the plan on paper | One-page summary | yes (o) | yes (o) | yes (m) | yes (m) | yes (o) | yes (o) | has it | `app/js/math/plan/onepage.js`, `app/js/screens/plan/onepage.js`. |
| Output: the plan on paper | Full report as a PDF | yes (o) | yes (o) | yes (s) | yes (s) | yes (o) | yes (o) | has it differently | On purpose: the plan is one page, printed or saved as a PDF by the browser. No server builds a file. `app/js/screens/plan/onepage.js`. |
| Output: the plan on paper | The client can open the plan online | yes (o) | yes (o) | yes (m) | no (m) | yes (o) | yes (o) | has it | A share link with a read-only page and file links: `app/js/screens/people/together.js`, `app/js/screens/people/invite.js`. |
| Output: the plan on paper | The professional's own name and logo on reports | yes (m) | yes (m) | yes (m) | yes (m) | no (s) | unknown | missing | Gap. |
| Output: export | Spreadsheet file (CSV or Excel) | yes (m) | yes (m) | unknown | unknown | partly (o) | yes (s) | has it | An .xlsx with live formulas, a changed file brought back, and a CSV: `app/js/screens/me/export.js`, `app/js/math/people/book.js`, `app/js/math/people/bookin.js`. |
| Output: export | PDF | yes (o) | yes (o) | yes (s) | yes (s) | yes (o) | yes (s) | has it | Print or save as PDF: `app/js/screens/plan/onepage.js`. |
| Output: export | Raw data file (JSON) or a programming interface | unknown | unknown | unknown | unknown | unknown | yes (o) | missing | Gap. The spreadsheet goes out and comes back, which covers part of the need. |
| Output: documents | A place that stores the household's documents | yes (o) | yes (o) | unknown | partly (m) | no (s) | no (s) | missing | Not planned: a document is read in the browser and is not uploaded or kept. |
| Output: documents | Reads statements into the plan | yes (s) | yes (s) | unknown | no (s) | no (s) | no (s) | has it | Bank and card files and text PDF statements: `app/js/math/money/bankfile.js`, `app/js/math/money/pdf.js`, `app/js/math/money/actual.js`. More kinds in `app/js/math/docs/docread.js`. In the build now (not in the tree on 2026-12-26). |
| Output: documents | Reads insurance policy pages | partly (s) | unknown | unknown | yes (s) | no (s) | no (s) | missing | Gap. The document reader takes a benefits summary, not a policy page. |
| Output: documents | Reads estate documents | unknown | unknown | unknown | yes (s) | no (s) | no (s) | missing | Gap. |
| Output: documents | Reads pay stubs | unknown | unknown | unknown | unknown | no (s) | no (s) | has it differently | Gap: a pay stub as a text PDF only (`app/js/math/docs/docread.js`, in the build now (not in the tree on 2026-12-26)). A stub can also be typed in on `#/paycheck`. |
| Output: documents | Leaves out Social Security and account numbers when it reads | yes (s) | unknown | unknown | unknown | n/a | n/a | has it differently | On purpose: nothing leaves the browser, so no server sees these numbers. Not checked here: whether `app/js/math/docs/docread.js` drops them from what the plan keeps. |
| Output: documents | A phone photo as the source | partly (s) | unknown | unknown | no (m) | no (s) | no (s) | has it | Read on the device and never uploaded. `app/js/math/docs/photoread.js`, `docs/PHOTO-PROOF.md`. |
| Output: documents | The client can add documents alone | partly (o) | yes (o) | unknown | yes (s) | n/a | n/a | has it | The person adds files in their own browser: `app/js/screens/money/actual.js`, and screen `#/docs`. |
| Output: linked data | Bank and investment accounts linked for live balances | yes (o) | yes (o) | yes (s) | no (s) | yes (s) | partly (o) | has it differently | Gap: the person brings in bank and card files by hand (`app/js/math/money/actual.js`, `app/js/math/money/bankfile.js`). No live link. |
| Output: linked data | Insurance carriers linked | unknown | unknown | unknown | yes (s) | no (s) | no (s) | missing | Gap. |
| Output: linked data | Statements sent by a custodian straight into storage | unknown | yes (s) | unknown | no (s) | no (s) | no (s) | missing | Gap. |

## Gaps fixed in this batch

These rows were gaps before this batch (Tasks 2 to 5).

- **Paycheck rebuilder.** `app/js/math/tax/paycheck.js`, screen `#/paycheck`, rules in `app/data/payroll-2026.json`. Federal withholding by IRS Pub 15-T, Social Security, Medicare, state and city tax, New York disability and paid family leave, net pay. It compares with the real stub and flags a line off by more than $5. It also gives the W-2 boxes and the refund or amount owed. Rows: paycheck rebuilt line by line, W-4 settings, how often pay arrives. None of the six products was found to rebuild a paycheck.
- **Tax view.** `app/js/math/tax/taxview.js`, screen `#/taxview`. This year and next year in Form 1040 order: standard or itemized, child and dependent credits, saver's credit, education credits, HSA, IRA, student loan interest, premium tax credit, marginal rate, effective rate, room left in the bracket. Rows: tax in Form 1040 order, room left in the bracket, marginal and effective rate, two tax years side by side. Next year uses the published 2027 figures and names the Saver's Match in place of the saver's credit, with no amount. Still a gap: state tax, the limit on state and local tax, the care and education credits and the premium credit's poverty lines are 2026 rules next year.
- **Bring your documents.** `app/js/math/docs/docread.js`, screen `#/docs`, built. Text PDFs, CSV and photos read in the browser: pay stub, W-2, Form 1040, bank and card statements, 401(k), IRA and brokerage statements, loan statement, benefits summary. Nothing is uploaded. The person confirms every value. Rows: bring in a return, bring in a W-2 or pay stub, reads statements, reads pay stubs, the client adds documents alone. Still a gap: no 1099.
- **Retirement engine adapter.** `app/js/math/retire/retireplan.js`, on the MIT-licensed engine of Zack Williams in `game/vendor`. 1,000 seeded random markets with percentile bands, shown as "X of 100 work". Eight ways to take money out. Roth conversions up to the top of the 22% bracket. Required withdrawals. A solver for the one change that reaches 90 of 100. Next to it, SLAM's own replay of real market history (`app/js/math/retire/later.js`). The screen is in the build now. Rows: random market runs, range of outcomes, what Roth conversions change, required withdrawals, what-if or solver.
- **Independent proof.** `app/test/proof`: 24 made-up households, with expected answers worked by hand from IRS and SSA rules (`WORKED.md`). This is not a row of the table. It checks the tax and paycheck rows above.

## Gaps left

Most useful first.

1. **Next year's tax rules.** There is no choice of future tax law. The tax view's next year uses the 2027 numbers read off the IRS documents on 2026-12-26, for all three filing statuses and for the tax taken from pay. The limit on state and local tax, the care and education credits, state and city tax, the premium credit's poverty lines and Medicare Part B still use the 2026 rules and say so. The Saver's Match is named with no amount.
2. **1099 forms.** The document reader takes a text PDF, a CSV or a photo of a pay stub, a W-2, a tax return or a statement. It has no 1099.
3. **Medicare premium tiers by income.** Not counted, in the tax view or with Roth conversions.
4. **Amount to pay during the year to avoid a penalty.** The paycheck page gives the refund or the amount owed only.
5. **States other than New York.** One rate stands in for the state's brackets.
6. **Roth conversion targets and withdrawal order.** One rule (top of the 22% bracket) and the engine's default order.
7. **Income that is not here yet.** A future pension (Later, F209), an inheritance (Later, F210), pay in company stock (Later, BL.6), rent with its costs.
8. **Capital gains.** No gains lines in the tax view, no 3.8% tax, and one rule in place of each account's cost basis.
9. **A yearly safe-to-spend figure after work,** and one cash flow table for every year of the plan.
10. **Workplace plan details.** Saving as a percent of pay or up to the limit, and a match formula.
11. **Accounts.** No 529 or 457 kind. No holdings by ticker (Later, BL.2). The mortgage is not linked to its home.
12. **Insurance.** No policy list, no home, car or umbrella cover, no annuities, and the life insurance need is a rule of thumb.
13. **Estate.** No heir by account, no trusts or gifts, no money to leave behind, no estate tax estimate, no chart of who gets what.
14. **Early access to retirement money (72(t)).**
15. **Linked data and reports.** No live account link, no JSON export, no name and logo of the professional on the page.

Not planned: a place that stores documents. A document is read in the browser and is not kept.

## Part 2: the older notes

These are the notes from November 2026, kept as they were. Only the heading levels changed, so they sit under this part. They cover eight products and fifteen coaching jobs, and they are the source of every (o) mark above.

### Financial Coaching Jobs: How Leading Software Handles Them

A benchmark of eight personal finance and planning products, built to compare against SLAM (a coach-run planning app). Each table covers one job a coach does with a client. Cells describe where the feature lives, what the user enters, the controls, and the default behavior, paraphrased from each product's own help center, product pages or blog, with reputable reviews filling gaps.

**Products:** YNAB, Monarch Money, Rocket Money, eMoney Advisor, RightCapital, Boldin (formerly NewRetirement), ProjectionLab. Copilot Money appears only in the recurring bills and budget rows.

**Rules used:** "not found" means the sources I could reach did not describe it (the feature may still exist). "Does not do this" is used only where the sources make clear the product has no such feature. Research done November 2026.

**Source caveats:** eMoney's help center sits behind an advisor login, so eMoney cells rely on eMoney's blog and press releases plus a client portal user guide hosted on simplebooklet (likely written by an advisory firm, not eMoney itself). Many Boldin help articles are video-only, so their text could not be read.

---

#### 1. First-run onboarding and first data entry

| Product | How it works | Source |
|---|---|---|
| YNAB | Web: answers a few spending questions, YNAB builds starter categories and targets, then you add accounts (linked or unlinked). Mobile: add checking and active cards first, then YNAB suggests targets from linked history. Last step is assigning the checking balance until Ready to Assign hits $0. | [YNAB: Getting Started](https://support.ynab.com/en_us/getting-started-with-ynab-BJBFUjkUGg) |
| Monarch | Getting Started Guide lists five stages you can do in any order: connect accounts (checking, savings, main cards first), review categories, create a budget (Flex or Category), set a goal, personalize. Linking accounts comes first. | [Monarch: Getting Started Guide](https://help.monarch.com/hc/en-us/articles/360048393272-Getting-Started-Guide) |
| Rocket Money | You must link at least one checking account. Plaid pulls transactions, then the app finds recurring bills and shows what is left to spend. | [Motley Fool review](https://www.fool.com/money/personal-finance/rocket-money-review), [Rocket Money blog](https://www.rocketmoney.com/learn/personal-finance/get-the-most-from-rocket-money) |
| eMoney | Advisor sends a portal invite. The client registers (2FA, security questions). eMoney's suggested workflow: welcome kit with a document checklist, intro meeting, help connecting accounts and uploading documents, then portal tasks such as a fact-finding worksheet. The advisor side flags missing fact fields. | [Portal user guide](https://simplebooklet.com/emoney2025usersguidepdf?textonly=1), [eMoney fact-finding infographic](https://emoneyadvisor.com/wp-content/uploads/2024/08/Infographic_FactFinding_Workflow.pdf), [Financial Planning review](https://www.financial-planning.com/news/tech-review-emoneys-next-generation) |
| RightCapital | Fixed six-step interview: Family, Income, Savings, Net Worth, Expenses, Goals. Some cards come pre-filled (salary, 401(k), retirement age) to fill or skip. Advisors can customize the steps with Onboarding templates. | [RightCapital: default onboarding](https://help.rightcapital.com/faq/advisor-portal/clients/client-onboarding/client-onboarding2), [RightCapital: data entry](https://help.rightcapital.com/data-entry/creating-plans-and-data-entry) |
| Boldin | A "first month" milestone guide: profile first (name, age, retirement goal, partner), then accounts (link or manual), investments, income, spending, then review the Overview (chance of success, safe spending target, net worth), then check assumptions. | [Boldin: First Month guide](https://help.boldin.com/en/articles/16963882-your-first-month-with-boldin-a-milestone-guide) |
| ProjectionLab | Choose Sandbox Mode (sample data) or the Normal Walkthrough (guided entry of age, income, assets, liabilities). No bank linking needed. Leaving the sandbox means wiping the sample data in Settings. | [ProjectionLab: account setup](https://projectionlab.com/help/account-setup) |

#### 2. Adding accounts and how they are grouped

| Product | How it works | Source |
|---|---|---|
| YNAB | Sidebar groups: Cash (checking, savings, cash), Credit (card, line of credit), Loans (mortgage, auto, student, etc.), Tracking (asset or liability), Closed. Investment and retirement accounts go in Tracking and stay off-budget. Groups collapse with an arrow. No 401(k), IRA or HSA subtypes found. | [YNAB: Account Types](https://support.ynab.com/en_us/account-types-an-overview-BkmGM0qCq) |
| Monarch | "Add account" (web) or + (mobile) on the Accounts page. Search the institution, or create a manual account. Special manual types for a home (Zillow value) and company equity. How the Accounts page groups accounts, and 401(k)/IRA/HSA subtypes: not found. | [Monarch: Connect or Manually Add](https://help.monarch.com/hc/en-us/articles/360048393392-Connect-or-Manually-Add-Accounts) |
| Rocket Money | Link checking, savings, cards and investments through Plaid. Net Worth splits into Summary, Assets and Debt views. Manual assets and loans get an Update button. Retirement subtypes: not found. | [Motley Fool review](https://www.fool.com/money/personal-finance/rocket-money-review), [Rocket Money: net worth](https://help.rocketmoney.com/en/articles/5350243-how-is-net-worth-calculated), [Rocket Money: update balance](https://help.rocketmoney.com/en/articles/5350313-how-do-i-update-the-balance-of-an-asset-or-loan) |
| eMoney | Client portal: Add Account from Home or Organizer > Accounts. Search an institution, or pick "I don't have an online login" for manual entry (holdings by ticker). Home shows accounts in collapsible categories; Investments splits Taxable from Tax Advantaged. | [Portal user guide](https://simplebooklet.com/emoney2025usersguidepdf?textonly=1) |
| RightCapital | Accounts are added in the Net Worth step with "Add Account" and a type picker (aggregation on higher tiers). Contributions are entered separately in Savings ("Add Saving": IRA, HSA, 529), and each feeds a matching account bucket. | [RightCapital: data entry](https://help.rightcapital.com/data-entry/creating-plans-and-data-entry), [RightCapital: Savings](https://help.rightcapital.com/data-entry/savings) |
| Boldin | My Plan > Assets and Debts. 15 account types including 401(k), 403(b), 457(b), IRAs, HSA, 529. Manual entry, or linking on the paid tier. How accounts are grouped on screen: not found. | [Rob Berger Boldin review](https://robberger.com/?p=5431), [Boldin: Assets and Debts articles](https://help.boldin.com/en/collections/2491184-assets-and-debts) |
| ProjectionLab | Current Finances (pie chart icon) holds savings, investments, real assets and debts, all typed in by hand. Investments > Add Investments > Employer Retirement Accounts lists 401(k), Roth 401(k), 403(b), Roth 403(b), 457(b), Roth 457(b), 401(a), each with balance, owner and cost basis. Plugins can sync balances from YNAB or Monarch. | [ProjectionLab: employer accounts](https://projectionlab.com/help/how-do-i-add-employer-retirement-accounts), [ProjectionLab: update balances](https://projectionlab.com/help/update-account-balances) |

#### 3. Income and paychecks

| Product | How it works | Source |
|---|---|---|
| YNAB | No paycheck model. One "Your Expected Income" number in Edit Plan, shown next to the month's target total. Real income lands as transactions in Ready to Assign. Gross vs net, pay frequency, match, raises: not found. | [YNAB: Edit Plan and Cost to Be Me](https://support.ynab.com/en_us/plan-and-adjust-with-edit-plan-and-cost-to-be-me-ByR7vpqPyx) |
| Monarch | The budget total starts from expected monthly income (income categories). Forecasting asks for take-home income. Gross, frequency, employer match: not found. | [Monarch: Budget](https://help.monarch.com/hc/en-us/articles/360048883631-Budget), [Monarch: Forecasting](https://help.monarch.com/hc/en-us/articles/48344305092244-Forecasting-in-Monarch) |
| Rocket Money | Budget setup step 1 estimates monthly income from detected paychecks. Adjust with a slider or +/- buttons, and review the transactions behind it. Gross, frequency, match: not found. | [Rocket Money: Creating a Budget](https://help.rocketmoney.com/en/articles/2649810-creating-a-budget) |
| eMoney | Portal Organizer has Employment, Income and Savings sections; advisor facts cover income and savings. Specific fields (gross, match, raises): not found. | [Portal user guide](https://simplebooklet.com/emoney2025usersguidepdf?textonly=1), [Financial Planning review](https://www.financial-planning.com/news/tech-review-emoneys-next-generation) |
| RightCapital | Salary drawer: name, owner, gross annual pre-tax amount (taxes applied for you), start and end (default "already started" to retirement), annual increase. Annual only. The 401(k) card sets contribution as fixed $, % of income or max, plus primary and secondary employer match, flat match, and a yearly increase rate. | [RightCapital: Salary](https://help.rightcapital.com/data-entry/income/salary-income), [RightCapital: 401(k)](https://help.rightcapital.com/data-entry/savings/401k/401-k-savings) |
| Boldin | Work income with growth rates. Paycheck contributions ("Income Linked") take $, %, or both, with auto-escalation, an IRS-limit cap, and a stop date that follows the work end date. Employer money goes in as a Non Elective Contribution. Help treats income as gross with pre-tax benefits subtracted. | [Boldin: contribution types](https://help.boldin.com/en/articles/6139975-what-types-of-contributions-can-i-enter), [Boldin: payroll deductions](https://help.boldin.com/en/articles/8560570-how-do-i-account-for-health-insurance-premiums-and-other-payroll-deductions) |
| ProjectionLab | Income stream: amount in today's or actual currency, frequency (yearly default; monthly, quarterly and others), start and end tied to a date or milestone, growth (inflation default, fixed %, inflation plus %, custom), withholding (automatic, fixed rate, none). Employer match: not found. | [ProjectionLab: Adding Income](https://projectionlab.com/help/add-income-to-your-plan) |

#### 4. Recurring bills: amount, frequency, due date, calendar

| Product | How it works | Source |
|---|---|---|
| YNAB | Scheduled transaction from an account register (Add Transaction). Date picker sets the next occurrence; "Repeat" defaults to Never, with Daily, Weekly, Every other week, Twice a month, Every four weeks, Monthly, Every other month, Every three months, Every four months, Twice a year, Yearly, Every other year. Appears in a collapsible "Scheduled" section of the register. No bills calendar found. | [YNAB: Scheduled Transactions](https://support.ynab.com/en_us/scheduled-transactions-a-guide-BygrAIFA9) |
| Monarch | Recurring page: "Manage recurring" (web) or + (mobile). Link synced cards and loans, search a merchant, or let Monarch find patterns. Amount, frequency and date are edited in "Edit merchant details". "Twice a month" means the 1st and 15th, moved earlier on weekends. List or calendar toggle: green check paid, yellow paid a different amount, blue upcoming. Full list of frequencies: not found. | [Monarch: Recurring](https://help.monarch.com/hc/en-us/articles/4890751141908) |
| Rocket Money | Recurring tab, + (mobile only). Pick a service or type a name, use Find Transactions to attach past charges, review next due date and amount, Save. The Upcoming tab is a two-week calendar (Premium); the All tab lists everything, with an Inactive section. Frequency labels: not found. | [Rocket Money: bills and subscriptions](https://help.rocketmoney.com/en/articles/2185531-managing-your-bills-and-subscriptions) |
| Copilot | Create from the Recurring view (+, then search a transaction) or from a transaction. Copilot guesses the frequency (for example "Every month"; weekly, bi-weekly, monthly, non-monthly) and sets match filters (name, amount range, day-of-month window). Matches get an [R] tag; the Dashboard shows an "Upcoming" strip. | [Copilot: Create Recurrings](https://help.copilot.money/en/articles/3760068-create-recurrings), [Copilot: Dashboard](https://help.copilot.money/en/articles/6045480-dashboard-tab-overview) |
| eMoney | No bills calendar or due-date control found. Recurring charges are handled with spending rules that auto-categorize them; alerts and reminders are configurable. | [eMoney blog: Spending area](https://blog.emoneyadvisor.com/best-practices/emoneys-client-site-spending-area/), [Portal user guide](https://simplebooklet.com/emoney2025usersguidepdf?textonly=1) |
| RightCapital | Living expenses go in as a total on an Expenses card ("Add Expense" for extras). Extra debt payments carry amount, frequency and date. No bill due dates or calendar found. | [RightCapital: data entry](https://help.rightcapital.com/data-entry/creating-plans-and-data-entry), [RightCapital: Debt](https://help.rightcapital.com/module-overview/client-portal/more-menu/debt) |
| Boldin | Recurring expenses in My Plan. Detailed Budgeter lines are added by how often they occur (help covers annual, monthly, quarterly), in today's dollars with inflation. No due dates or calendar found. | [Boldin: Basic vs Detailed Budgeter](https://help.boldin.com/en/articles/4303030-what-is-the-difference-between-the-basic-and-the-detailed-budgeter) |
| ProjectionLab | "+ Add Expense" below the chart, 15 types, start and end by date or milestone. Plans run yearly, so no due dates or calendar found; expense frequency labels: not found. | [ProjectionLab: Adding Expenses](https://projectionlab.com/help/adding-expenses-to-your-plan) |

#### 5. Budget categories: structure, totals, starter amounts

| Product | How it works | Source |
|---|---|---|
| YNAB | Category groups hold categories; Ready to Assign at top. Each category can have a target: cadence Weekly, Monthly, Yearly or Custom, behavior "Set aside another..." or "Refill up to...", and Custom adds "Have a balance of..." by a date. Starter targets come from onboarding answers or linked history. "Cost to Be Me" totals all targets. | [YNAB: Targets](https://support.ynab.com/en_us/getting-started-with-targets-ryAEP08xC), [YNAB: Basics](https://support.ynab.com/en_us/getting-started-ynab-basics-and-key-terms-BJCaIHaTZe), [YNAB: Cost to Be Me](https://support.ynab.com/en_us/plan-and-adjust-with-edit-plan-and-cost-to-be-me-ByR7vpqPyx) |
| Monarch | Three tiers: type (Income, Expenses, Transfers, fixed) > group > category, about 60 starter categories. First visit pre-fills each category with its 6-month average ("Recalculate default budgets" reruns it). Flex mode (default) uses Fixed, Flexible and Non-monthly buckets. Group budgeting swaps the category lines for one group amount. | [Monarch: Budget](https://help.monarch.com/hc/en-us/articles/360048883631-Budget), [Monarch: Group Budgeting](https://help.monarch.com/hc/en-us/articles/18345219809940-Group-Budgeting) |
| Rocket Money | Three-step setup: Income, Bills (choose from detected recurring), Spending categories with a suggested monthly amount equal to average spend. Total budget and projected savings update as you edit. Free tier gets 2 custom categories, Premium unlimited. Groups: not found. | [Rocket Money: Creating a Budget](https://help.rocketmoney.com/en/articles/2649810-creating-a-budget), [Motley Fool review](https://www.fool.com/money/personal-finance/rocket-money-review) |
| Copilot | Category groups (for example Food) have their own budget plus an "unassigned" amount on top of subcategory budgets. Budgets can be the same for all months or set per month; a change cascades to later months that have no amount of their own. Rollovers optional. | [Copilot: Groups](https://help.copilot.money/en/articles/3767655-groups-of-categories), [Copilot: Editing budgets by month](https://help.copilot.money/en/articles/6206293-editing-budgets-by-month) |
| eMoney | Portal Spending tab: auto-categorized transactions, a custom budget per category, or Auto-Budget from about 6 months of spending. Transfers and card payments are neutral. "Estimate from Spending" fills the Organizer's living expenses. Groups: not found. | [Portal user guide](https://simplebooklet.com/emoney2025usersguidepdf?textonly=1), [eMoney blog: budgeting basics](https://blog.emoneyadvisor.com/best-practices/emoney-tip-week-client-portal-budgeting-basics/) |
| RightCapital | Dashboard > Budget: each category has a monthly field, total in the lower right, and an Avg. monthly spend column for reference (time frame dropdown). "Copy From" imports amounts from Profile expenses. Categories edited in Settings > Budget Categories or advisor templates. Groups: not found. | [RightCapital: Creating a Budget](https://help.rightcapital.com/knowledge-base/client-portal/dashboard/budget/creating-a-budget-budget-analysis) |
| Boldin | Choose Basic Budgeter (one total) or Detailed Budgeter (sections of line items). Two parallel budgets, "Must Spend" and "Like to Spend". Healthcare is its own category with a higher inflation rate. Starter amounts: not found. | [Boldin: Basic vs Detailed Budgeter](https://help.boldin.com/en/articles/4303030-what-is-the-difference-between-the-basic-and-the-detailed-budgeter), [Boldin: First Month guide](https://help.boldin.com/en/articles/16963882-your-first-month-with-boldin-a-milestone-guide) |
| ProjectionLab | No monthly budget. Expenses are typed and tagged Essential, Discretionary or Hybrid (discretionary is cut first in a shortfall). Cash flow priorities set where surplus goes. | [ProjectionLab: Adding Expenses](https://projectionlab.com/help/adding-expenses-to-your-plan), [ProjectionLab: Getting Started](https://projectionlab.com/blog/getting-started-with-projectionlab) |

#### 6. Editing a line or category

| Product | How it works | Source |
|---|---|---|
| YNAB | Web: select the category row in the plan, then edit in the right-side Inspector ("Create Target", "Edit Target", "Save Target"). Mobile: the category's Details screen, or Edit Plan (pencil). | [YNAB: How to Use Targets](https://support.ynab.com/en_us/how-to-use-targets-rk5kkI9ks), [YNAB: Inspector](https://support.ynab.com/en_us/the-inspector-an-overview-ryylY7OCq) |
| Monarch | Inline: click the amount box and type; a popup shows past spending for that category. Click a red remaining amount to move money from another category. Setting $0 tucks the row to the bottom of its group. | [Monarch: Budget](https://help.monarch.com/hc/en-us/articles/360048883631-Budget) |
| Rocket Money | Tap a category to edit its amount; income and bills are changed from a filter icon. | [Rocket Money: Creating a Budget](https://help.rocketmoney.com/en/articles/2649810-creating-a-budget) |
| eMoney | Budget amounts set in the Budgets section; open a transaction to recategorize it and create a rule from Details. Inline vs modal: not found. | [eMoney blog: budgeting basics](https://blog.emoneyadvisor.com/best-practices/emoney-tip-week-client-portal-budgeting-basics/) |
| RightCapital | Data lives on cards; click a card to open an entry "drawer". Blue buttons top right add cards. | [RightCapital: data entry](https://help.rightcapital.com/data-entry/creating-plans-and-data-entry), [RightCapital: Salary](https://help.rightcapital.com/data-entry/income/salary-income) |
| Boldin | not found | [Boldin help center](https://help.boldin.com/en/) |
| ProjectionLab | Items are edited in sections below the chart on the Plan tab, and the chart updates right away. An events icon excludes an item temporarily. Side panel vs dialog: not found. | [ProjectionLab: Getting Started](https://projectionlab.com/blog/getting-started-with-projectionlab) |

#### 7. Debts and payoff plans

| Product | How it works | Source |
|---|---|---|
| YNAB | Loan Planner lives inside each loan account (simulator on web only). Test extra monthly, one-time and round-up payments; a burndown chart shows time and interest saved. Avalanche/snowball: not found. | [YNAB: Loan Planner](https://ynab.com/blog/ynab-loan-planner) |
| Monarch | Goals > Pay down: every liability shows up as a goal. Uses each account's rate, minimum and planned payment. Pick Avalanche, Snowball or Planned payments; a savings calculator tests recurring or one-time extras without changing real payments. Summary cards show the debt-free date; "Save to Budget" copies the plan into the budget. | [Monarch: Pay Down Goals](https://help.monarch.com/hc/en-us/articles/44373293932052-Using-Pay-Down-Goals) |
| Rocket Money | Does not do this. Help has an educational avalanche vs snowball article but describes no in-app payoff planner. | [Rocket Money: Avalanche vs Snowball](https://help.rocketmoney.com/en/articles/5857262-accelerate-your-debt-payoff-avalanche-vs-snowball-method) |
| eMoney | not found (eMoney said debt reduction was still under development for its Needs Analysis tool) | [InvestmentNews](https://www.investmentnews.com/fintech/emoney-supports-focused-financial-planning-with-enhanced-needs-analysis/259881) |
| RightCapital | More menu > Debt, with Strategy, Payment and Details subtabs. Priority is highest interest first or smallest balance first; freed payments roll to the next debt; spare cash flow can be added. One-time or recurring extra payments (amount, loan, frequency, date) toggle on and off. Refinance modeling. Payoff shows in the chart and amortization schedules. | [RightCapital: Debt module](https://help.rightcapital.com/module-overview/client-portal/more-menu/debt) |
| Boldin | Debts sit in Assets and Debts. Extra or lump-sum payments are a Transfer: My Plan > Money Flows > "Add a Transfer +", then from account, to debt, amount, year. Avalanche/snowball and payoff date display: not found. | [Boldin: lump sum payments](https://help.boldin.com/en/articles/4312672-how-do-i-make-lump-sum-debt-payments) |
| ProjectionLab | A debt has balance, APR and monthly payment. Extra payments are a Flow ("Extra Financed Asset Payments") sized as max budget allows, % of remaining income, fixed $, or % of balance, limited to years or milestones. The plan shows the new payoff year. Avalanche/snowball: not found. | [ProjectionLab: early loan payoff](https://projectionlab.com/help/early-loan-pay-off) |

#### 8. Credit cards and credit health

| Product | How it works | Source |
|---|---|---|
| YNAB | Each card account gets an automatic Credit Card Payment category that collects money as you spend from funded categories. Score, utilization, rewards: not found. | [YNAB: Handling Credit Cards](https://support.ynab.com/en_us/handling-credit-cards-overview-ry7cNub1s) |
| Monarch | Dashboard credit score widget: VantageScore 3.0 from Equifax, refreshed monthly, with factors listed. Utilization appears as a progress bar per card on Accounts, from the card limit (editable). Rewards: not found. | [Monarch: Credit Score](https://help.monarch.com/hc/en-us/articles/38550304735508-Viewing-Your-Credit-Score), [Monarch: Utilization](https://help.monarch.com/hc/en-us/articles/39587584456596-Tracking-Credit-Utilization) |
| Rocket Money | Experian FICO Score 2, refreshed monthly with a history chart; Premium adds the full report, refreshed monthly when you open it. A Credit Report Card shows five factors, with utilization under amounts owed. Rewards: not found. | [Rocket Money: FICO 101](https://help.rocketmoney.com/en/articles/8887948-fico-credit-score-101), [Rocket Money: refresh](https://help.truebill.com/en/articles/3980129-how-often-is-my-credit-score-report-refreshed) |
| eMoney | not found | [Portal user guide](https://simplebooklet.com/emoney2025usersguidepdf?textonly=1) |
| RightCapital | not found | [RightCapital: modules](https://help.rightcapital.com/getting-started/client-plan-overview) |
| Boldin | not found | [Boldin: Assets and Debts articles](https://help.boldin.com/en/collections/2491184-assets-and-debts) |
| ProjectionLab | not found | [ProjectionLab help](https://projectionlab.com/help) |

#### 9. Goals

| Product | How it works | Source |
|---|---|---|
| YNAB | Goals are category targets: a Custom target with "Have a balance of..." by a "Due on" date asks for the remainder over time. Mobile Home lets you pin a current goal. Linking goals to accounts: not found. | [YNAB: Targets](https://support.ynab.com/en_us/getting-started-with-targets-ryAEP08xC), [YNAB: mobile spaces](https://support.ynab.com/en_us/spaces-in-the-mobile-app-S1iIZQoqgg) |
| Monarch | Save Up goal: target amount, target date and planned monthly contribution (all three needed for On track, Ahead or At risk). Fund from chosen accounts fully or partly. A dotted projection line, and Monarch can recommend a monthly amount. | [Monarch: Save Up Goals](https://help.monarch.com/hc/en-us/articles/44373182867476-Using-Save-Up-Goals) |
| Rocket Money | Financial Goals (Premium, mobile only): Savings > Start Saving, pick a type, name it, enter a target amount, then Smart Savings (Comfy, Moderate, Aggressive pace) or a fixed monthly amount, and link checking. No target date field found. | [Rocket Money: Creating a Goal](https://help.rocketmoney.com/en/articles/2621011-creating-a-financial-goal) |
| eMoney | Portal My Plan shows a ribbon of goal topics; Add Goal if the advisor allows it; a View dropdown shows probability of success. Mobile marks goals green (on track) or red (shortfall). Advisor Goal Planner compares up to four scenarios. | [Portal user guide](https://simplebooklet.com/emoney2025usersguidepdf?textonly=1), [eMoney blog: Monte Carlo](https://blog.emoneyadvisor.com/best-practices/monte-carlo-analysis-in-emoney/) |
| RightCapital | Goals step: cards for retirement age, retirement expenses, healthcare and long-term care; "Add Goal" for education or purchases. Monthly-needed display and account linking: not found. | [RightCapital: data entry](https://help.rightcapital.com/data-entry/creating-plans-and-data-entry) |
| Boldin | Retirement goal set in the profile; a Summary and Milestones area tracks life goals. Target, date and monthly-needed fields: not found. | [Boldin: planner tour](https://www.boldin.com/retirement/video-get-started-series-1-a-tour-of-the-boldin-planner/), [Boldin: First Month guide](https://help.boldin.com/en/articles/16963882-your-first-month-with-boldin-a-milestone-guide) |
| ProjectionLab | Milestones with criteria: presets for FI, FIRE, CoastFIRE, LeanFIRE, FatFIRE, or custom (for example liquid net worth reaching a multiple of expenses). They appear on the chart with an icon and color and start or stop linked events. Monte Carlo lists when each was reached. | [ProjectionLab: Milestones](https://projectionlab.com/blog/milestones) |

#### 10. Retirement / FI projection

| Product | How it works | Source |
|---|---|---|
| YNAB | not found (no projection feature in the help docs reviewed) | [YNAB: mobile spaces](https://support.ynab.com/en_us/spaces-in-the-mobile-app-S1iIZQoqgg) |
| Monarch | Forecasting: year-by-year net worth and cash flow to age 90. Shows inflation (3%), growth by account type (for example 7% investments, 2% savings), tax rates and withdrawal order. Drag retirement on the chart, add life events, save scenarios. One projected line, no ranges found; today's or future dollars toggle. | [Monarch: Forecasting](https://help.monarch.com/hc/en-us/articles/48344305092244-Forecasting-in-Monarch) |
| Rocket Money | Does not do this (no retirement or FI projection in its feature overview). | [Rocket Money blog](https://www.rocketmoney.com/learn/personal-finance/get-the-most-from-rocket-money) |
| eMoney | Monte Carlo (1,000 trials) in Decision Center, Goal Planner and Reports. Probability of success; Asset Spread shows 80/50/20 outcome bands; Confidence Age for longevity. What-ifs via a Plans/Techniques toggle, with color-coded techniques you switch on and off; stress tests such as an early death. Scoring ranges and colors are set in Settings. | [eMoney blog: Monte Carlo](https://blog.emoneyadvisor.com/best-practices/monte-carlo-analysis-in-emoney/), [eMoney blog: Decision Center](https://blog.emoneyadvisor.com/best-practices/demonstrate-your-value-to-prospects-with-decision-center/) |
| RightCapital | Retirement > Analysis puts the Current and Proposed plans side by side, each with probability of success (1,000 Monte Carlo trials) and median ending assets. Action Items below change inputs for the proposal. Tabs include Stress Test, Social Security, Health Care and Cash Flows; today's or future dollars toggle. | [RightCapital: Retirement](https://help.rightcapital.com/module-overview/client-portal/retirement/retirement), [RightCapital: Probability tab](https://help.rightcapital.com/knowledge-base/client-portal/retirement/analysis/probability-tab-retirement-analysis) |
| Boldin | Chance of success (1,000 Monte Carlo runs on the paid tier) with an optimistic, average or pessimistic assumptions switch, and a Safe Spending Target at 80% success. Up to 10 saved scenarios (compare 3), plus Explorers for market risk, Roth conversions and Social Security. | [Rob Berger Boldin review](https://robberger.com/?p=5431), [Boldin: Monte Carlo](https://www.boldin.com/retirement/sp-plp-monte-carlo/) |
| ProjectionLab | Chance of Success tab runs Monte Carlo or historical backtests, showing outcome percentiles, milestone timing and failed trials. Custom return distributions and success labels. Compare plans side by side (Premium); today's or actual currency. | [ProjectionLab: Getting Started](https://projectionlab.com/blog/getting-started-with-projectionlab), [ProjectionLab: Monte Carlo](https://projectionlab.com/monte-carlo), [Rob Berger ProjectionLab review](https://robberger.com/projectionlab-review) |

#### 11. Net worth view and history

| Product | How it works | Source |
|---|---|---|
| YNAB | Reflect > Net Worth: a line graph over monthly asset and debt bars, using month-end balances (today's for the current month). Filter by date range and accounts; export from web. | [YNAB: Net Worth](https://support.ynab.com/en_us/net-worth-BkwQO5WA5) |
| Monarch | Net worth charted over time across all linked and manual accounts; dashboard widget; reports can zoom by time frame. Each account has "Hide from net worth". | [Monarch: Net Worth](https://www.monarch.com/landing/net-worth), [Monarch: Reports](https://help.monarch.com/hc/en-us/articles/21846787088916-Using-Reports) |
| Rocket Money | More > Net Worth (mobile) or the sidebar (web): Summary, Assets and Debt views; tracked over time (Premium). | [Rocket Money: net worth](https://help.rocketmoney.com/en/articles/5350243-how-is-net-worth-calculated), [Rocket Money blog](https://www.rocketmoney.com/learn/personal-finance/get-the-most-from-rocket-money) |
| eMoney | Net Worth tile on the portal Home summarizes assets and liabilities (gear icon to customize). History view: not found. | [Portal user guide](https://simplebooklet.com/emoney2025usersguidepdf?textonly=1) |
| RightCapital | Dashboard > Balance Sheet shows assets, liabilities and net worth; Snapshot offers a historical net worth tile. | [RightCapital: modules](https://help.rightcapital.com/getting-started/client-plan-overview), [RightCapital: Snapshot](https://help.rightcapital.com/module-overview/client-portal/dashboard/snapshot-module) |
| Boldin | Net worth is one of the first Overview metrics; paid tier adds real-time net worth analysis. History: not found. | [Boldin: First Month guide](https://help.boldin.com/en/articles/16963882-your-first-month-with-boldin-a-milestone-guide), [Rob Berger Boldin review](https://robberger.com/?p=5431) |
| ProjectionLab | Each day you change balances, a dated progress point is saved. Progress shows a net worth graph and a list of points (net worth, assets, liabilities) you can edit or delete. | [ProjectionLab: update balances](https://projectionlab.com/help/update-account-balances) |

#### 12. Insurance / protection coverage entry

| Product | How it works | Source |
|---|---|---|
| YNAB | not found | [YNAB: Account Types](https://support.ynab.com/en_us/account-types-an-overview-BkmGM0qCq) |
| Monarch | not found | [Monarch: Getting Started Guide](https://help.monarch.com/hc/en-us/articles/360048393272-Getting-Started-Guide) |
| Rocket Money | not found | [Rocket Money blog](https://www.rocketmoney.com/learn/personal-finance/get-the-most-from-rocket-money) |
| eMoney | Portal has a Protection tile (mobile shows the three highest-value policies). Advisor facts track insurance; Decision Center can model a new life policy (type, death benefit) to see if it closes a gap. | [Portal user guide](https://simplebooklet.com/emoney2025usersguidepdf?textonly=1), [eMoney blog: Decision Center](https://blog.emoneyadvisor.com/best-practices/demonstrate-your-value-to-prospects-with-decision-center/) |
| RightCapital | Current policies are entered in Net Worth. The Insurance module covers life, disability, long-term care and property. Life analysis computes the survivor's protection need; proposed coverage goes in Action Items. | [RightCapital: Life Insurance](https://help.rightcapital.com/module-overview/client-portal/insurance/life-insurance-analysis), [RightCapital: modules](https://help.rightcapital.com/getting-started/client-plan-overview) |
| Boldin | No insurance section. Enter a term policy's death benefit as a windfall at the insured's longevity age; cash value as an Other Asset or a manual account. | [Boldin: Life Insurance Policies](https://help.boldin.com/en/articles/5946765-life-insurance-policies) |
| ProjectionLab | Home and vehicle insurance are expense assumptions on the real asset. Life or disability policy entry: not found. | [ProjectionLab: Getting Started](https://projectionlab.com/blog/getting-started-with-projectionlab) |

#### 13. Finding things: search, navigation, top-level tabs

| Product | How it works | Source |
|---|---|---|
| YNAB | Mobile tabs: Home, Plan, Spending, Accounts, Reflect. Search in Spending (multiple terms and filters) and inside each account. Focused Views filter the plan. | [YNAB: mobile spaces](https://support.ynab.com/en_us/spaces-in-the-mobile-app-S1iIZQoqgg), [YNAB: Inspector](https://support.ynab.com/en_us/the-inspector-an-overview-ryylY7OCq) |
| Monarch | Dashboard, Accounts, Transactions, Cash Flow, Reports, Budget, Recurring, Goals, Investments, Advice, Settings. Command K opens search and shortcuts (web). | [Monarch: Getting Started Guide](https://help.monarch.com/hc/en-us/articles/360048393272-Getting-Started-Guide) |
| Rocket Money | Mobile: Dashboard, Recurring, Spending and a More tab (Net Worth lives there); web uses a left sidebar. A search icon exists; details not found. | [Rocket Money: net worth](https://help.rocketmoney.com/en/articles/5350243-how-is-net-worth-calculated), [Rocket Money: bills](https://help.rocketmoney.com/en/articles/2185531-managing-your-bills-and-subscriptions), [Motley Fool review](https://www.fool.com/money/personal-finance/rocket-money-review) |
| eMoney | Portal top bar: Home, Organizer, My Plan, Spending, Investments, Vault, Reports, Settings, plus Tasks and Alerts icons. Search only in Vault and by ticker. | [Portal user guide](https://simplebooklet.com/emoney2025usersguidepdf?textonly=1) |
| RightCapital | Module tabs: Profile, Dashboard, Investment, Retirement, Insurance, Education, Tax, Estate, a More menu, and a Vault icon. Search: not found. | [RightCapital: modules](https://help.rightcapital.com/getting-started/client-plan-overview) |
| Boldin | Overview, My Plan, Summary and Milestones, Digital Coach, Insights Library, Explorers, Scenario Manager, Plan Reporter. Web only. Search: not found. | [Boldin: planner tour](https://www.boldin.com/retirement/video-get-started-series-1-a-tour-of-the-boldin-planner/) |
| ProjectionLab | Dashboard, Current Finances, Progress, Plans. Inside a plan: Plan, Cash Flow, Tax Analytics, Chance of Success tabs, with top-bar shortcuts for milestones and rates. Search: not found. | [ProjectionLab: Getting Started](https://projectionlab.com/blog/getting-started-with-projectionlab) |

#### 14. Client-facing report or shareable summary

| Product | How it works | Source |
|---|---|---|
| YNAB | not found | [YNAB: Net Worth](https://support.ynab.com/en_us/net-worth-BkwQO5WA5) |
| Monarch | Charts download as PNG, the mobile share sheet shares chart images, and web exports report transactions as CSV. Report setups can be saved. | [Monarch: Reports](https://help.monarch.com/hc/en-us/articles/21846787088916-Using-Reports) |
| Rocket Money | not found | [Rocket Money blog](https://www.rocketmoney.com/learn/personal-finance/get-the-most-from-rocket-money) |
| eMoney | Plan Summary Report: the advisor picks a layout, metrics and visuals and saves templates. Presentation View sends a Decision Center plan to the client's My Plan page in one click (20 reports supported). Reports can also go to the client's Vault. | [eMoney: Plan Summary](https://emoneyadvisor.com/resources/news/emoney-advisor-enhances-plan-summary-report-with-customizable-features), [eMoney: Presentation View](https://emoneyadvisor.com/resources/news/emoney-advisor-advances-digital-plan-delivery-with-launch-of-presentation-view-in-decision-center/), [Financial Planning review](https://www.financial-planning.com/news/tech-review-emoneys-next-generation) |
| RightCapital | Snapshot opens by default on the Dashboard: the advisor adds and drags tiles (net worth, probability of success, budget, insurance, text, images), saves templates, and each tile's "Open Item" jumps to its module. PDF via gear > Report. A Blueprint tab gives a client-friendly summary of inputs. | [RightCapital: Snapshot](https://help.rightcapital.com/module-overview/client-portal/dashboard/snapshot-module), [RightCapital: modules](https://help.rightcapital.com/getting-started/client-plan-overview) |
| Boldin | Plan Reporter downloads reports and plan data; printing and export on the paid tier. | [Boldin: planner tour](https://www.boldin.com/retirement/video-get-started-series-1-a-tour-of-the-boldin-planner/), [Rob Berger Boldin review](https://robberger.com/?p=5431) |
| ProjectionLab | Downloadable reports (Premium). Pro advisor dashboard: invite clients by link, then set "Only You Can Edit" (client can test but not save) or "Client Can Edit". | [Rob Berger ProjectionLab review](https://robberger.com/projectionlab-review), [ProjectionLab: Pro dashboard](https://projectionlab.com/help/pro-dashboard) |

#### 15. How uncertain or estimated numbers are marked

| Product | How it works | Source |
|---|---|---|
| YNAB | Progress bar colors: green funded, yellow underfunded, red overspent, grey empty. Scheduled transactions don't touch the plan until their date. A "Next Month's Targets" preview appears only when next month needs more. | [YNAB: Progress Bars](https://support.ynab.com/en_us/progress-bars-a-guide-SkDEhot09), [YNAB: Scheduled](https://support.ynab.com/en_us/scheduled-transactions-a-guide-BygrAIFA9), [YNAB: Cost to Be Me](https://support.ynab.com/en_us/plan-and-adjust-with-edit-plan-and-cost-to-be-me-ByR7vpqPyx) |
| Monarch | Goal projections are a dotted line, with status words (On track, At risk). Forecast year-one balances carry an (i) explaining the estimate, plus "hypothetical" disclaimers. Recurring calendar colors separate paid, paid-different and upcoming. | [Monarch: Save Up Goals](https://help.monarch.com/hc/en-us/articles/44373182867476-Using-Save-Up-Goals), [Monarch: Forecasting](https://help.monarch.com/hc/en-us/articles/48344305092244-Forecasting-in-Monarch), [Monarch: Recurring](https://help.monarch.com/hc/en-us/articles/4890751141908) |
| Rocket Money | Income and bill totals are presented as estimates from detected transactions, adjustable, with the source transactions viewable. Bills with no recent payment move to Inactive. | [Rocket Money: Creating a Budget](https://help.rocketmoney.com/en/articles/2649810-creating-a-budget), [Rocket Money: bills](https://help.rocketmoney.com/en/articles/2185531-managing-your-bills-and-subscriptions) |
| eMoney | Monte Carlo bands (80/50/20) and configurable score labels and colors. Proposed techniques are color-coded (green, red, blue) to separate them from facts. | [eMoney blog: Monte Carlo](https://blog.emoneyadvisor.com/best-practices/monte-carlo-analysis-in-emoney/), [eMoney blog: Decision Center](https://blog.emoneyadvisor.com/best-practices/demonstrate-your-value-to-prospects-with-decision-center/) |
| RightCapital | Proposed vs Current columns keep what-ifs apart from facts; probability of success and median trial shown. An estimate flag on individual inputs: not found. | [RightCapital: Probability tab](https://help.rightcapital.com/knowledge-base/client-portal/retirement/analysis/probability-tab-retirement-analysis) |
| Boldin | Optimistic, average and pessimistic return sets (accounts carry optimistic and pessimistic rates); a digital coach flags possible errors. | [Boldin: Monte Carlo](https://www.boldin.com/retirement/sp-plp-monte-carlo/), [Boldin: Life Insurance Policies](https://help.boldin.com/en/articles/5946765-life-insurance-policies), [Rob Berger Boldin review](https://robberger.com/?p=5431) |
| ProjectionLab | Today's vs actual currency toggle; Monte Carlo percentiles; dated progress points (actuals) kept apart from plan projections. | [ProjectionLab: Getting Started](https://projectionlab.com/blog/getting-started-with-projectionlab), [ProjectionLab: update balances](https://projectionlab.com/help/update-account-balances) |

---

#### Conventions

Patterns most of these products share, with who does each.

1. **Onboarding splits by product type.** Consumer apps lead with linking accounts (Monarch, Rocket Money, YNAB mobile, eMoney portal). Planners run a fixed interview order instead: profile, accounts, income, savings, expenses, goals (RightCapital, Boldin, ProjectionLab).
2. **Starter amounts come from trailing averages.** About 6 months of spending pre-fills the budget (Monarch, eMoney Auto-Budget, Rocket Money); RightCapital shows an Avg. monthly spend column beside the field; YNAB suggests targets from history.
3. **Three levels: group > category > line.** Groups are collapsible containers (YNAB, Monarch, Copilot). Monarch adds a fixed type tier above groups.
4. **A group total is either the sum of its lines or replaces them, never both.** Monarch's group budgeting hides the category lines; Copilot lets a group hold an explicit "unassigned" amount on top of its lines; RightCapital shows one total in the corner.
5. **One headline number answers "what's left."** Ready to Assign (YNAB), remaining from income (Monarch), projected savings (Rocket Money), budget total (RightCapital), Cost to Be Me for the total of targets (YNAB).
6. **Quick edits inline, rich edits in a panel.** Amounts are typed straight into the row (Monarch, Rocket Money); settings open in a side Inspector or drawer (YNAB, RightCapital) or in sections below a chart (ProjectionLab). Mobile uses a details screen (YNAB).
7. **Timing is a plain-English frequency plus a next date.** "Repeat: Every other week" with a next-date picker (YNAB), "Twice a month" meaning 1st and 15th with weekend shift (Monarch), next due date (Rocket Money), "Every month" (Copilot). Planners use start and end points instead (RightCapital, ProjectionLab, Boldin).
8. **Recurring items are detected from transactions, then confirmed.** Monarch, Rocket Money and Copilot find patterns and let the user accept or edit them, rather than starting from a blank form.
9. **Bills calendars use status colors.** Paid green, upcoming blue, paid-a-different-amount yellow (Monarch); a two-week Upcoming calendar (Rocket Money); an Upcoming strip (Copilot); a collapsible Scheduled section (YNAB).
10. **Planners take gross annual income plus a growth rate and compute taxes; budget apps use take-home deposits.** Gross (RightCapital, ProjectionLab, Boldin) vs detected paychecks or a single expected-income number (Rocket Money, Monarch, YNAB).
11. **Retirement contributions live on the income or savings side, not on the account.** Contribution as $, % or max, with employer match tiers and an IRS cap (RightCapital, Boldin). Accounts just hold balances (RightCapital Net Worth vs Savings, ProjectionLab Current Finances).
12. **Start and end are tied to life events, with sensible defaults.** "Already started" to retirement (RightCapital); milestone-linked start and end that move together (ProjectionLab); draggable retirement age (Monarch); work stop date drives contribution stop (Boldin).
13. **Debt payoff is a strategy toggle plus separate extra payments.** Avalanche or snowball (Monarch, RightCapital); extra payments are their own items you switch on and off, not edits to the minimum (Monarch, RightCapital, YNAB, ProjectionLab, Boldin). Output is a debt-free date or time and interest saved.
14. **Status words and color, not just numbers.** On track, Ahead, At risk (Monarch); green or red goal status (eMoney); green, yellow, red bars (YNAB).
15. **Projections show a probability from about 1,000 Monte Carlo trials, plus bands.** eMoney, RightCapital, Boldin and ProjectionLab; Monarch shows a single line with a disclaimer.
16. **What-ifs never overwrite facts.** Current vs Proposed (RightCapital), toggleable color-coded techniques (eMoney), saved scenarios or plans (Boldin, ProjectionLab, Monarch), simulators that don't change real payments (YNAB Loan Planner, Monarch savings calculator).
17. **Today's dollars vs future dollars is a visible toggle.** Monarch, RightCapital, ProjectionLab; Boldin enters budgets in today's dollars.
18. **One source of truth, with explicit copy actions between modules.** Monarch "Save to Budget" from the debt plan; RightCapital "Copy From" profile expenses into the budget; eMoney "Estimate from Spending" fills planning expenses from transactions. This avoids two answers to the same question.
19. **Net worth is a line over time, with include and exclude controls.** Month-end snapshots with asset and debt bars (YNAB), "Hide from net worth" (Monarch), dated progress points (ProjectionLab), Summary, Assets and Debt views (Rocket Money).
20. **Client summaries are tile boards that link back to the detail.** RightCapital Snapshot ("Open Item"), eMoney Plan Summary and Presentation View, both with reusable templates; advisor-set edit permissions for the client (ProjectionLab Pro, eMoney spending access None, Limited or Full).

Empty states are handled with pre-filled cards to fill or skip (RightCapital), sample or sandbox data (ProjectionLab Sandbox, eMoney sample clients), and $0 rows tucked to the bottom of a group (Monarch).

---

#### Sources

**YNAB**
- https://support.ynab.com/en_us/getting-started-with-ynab-BJBFUjkUGg
- https://support.ynab.com/en_us/account-types-an-overview-BkmGM0qCq
- https://support.ynab.com/en_us/scheduled-transactions-a-guide-BygrAIFA9
- https://support.ynab.com/en_us/getting-started-with-targets-ryAEP08xC
- https://support.ynab.com/en_us/how-to-use-targets-rk5kkI9ks
- https://support.ynab.com/en_us/the-inspector-an-overview-ryylY7OCq
- https://support.ynab.com/en_us/plan-and-adjust-with-edit-plan-and-cost-to-be-me-ByR7vpqPyx
- https://support.ynab.com/en_us/getting-started-ynab-basics-and-key-terms-BJCaIHaTZe
- https://support.ynab.com/en_us/progress-bars-a-guide-SkDEhot09
- https://support.ynab.com/en_us/handling-credit-cards-overview-ry7cNub1s
- https://support.ynab.com/en_us/net-worth-BkwQO5WA5
- https://support.ynab.com/en_us/spaces-in-the-mobile-app-S1iIZQoqgg
- https://ynab.com/blog/ynab-loan-planner

**Monarch Money**
- https://help.monarch.com/hc/en-us/articles/360048393272-Getting-Started-Guide
- https://help.monarch.com/hc/en-us/articles/360048393392-Connect-or-Manually-Add-Accounts
- https://help.monarch.com/hc/en-us/articles/4890751141908
- https://help.monarch.com/hc/en-us/articles/360048883631-Budget
- https://help.monarch.com/hc/en-us/articles/18345219809940-Group-Budgeting
- https://help.monarch.com/hc/en-us/articles/44373182867476-Using-Save-Up-Goals
- https://help.monarch.com/hc/en-us/articles/44373293932052-Using-Pay-Down-Goals
- https://help.monarch.com/hc/en-us/articles/48344305092244-Forecasting-in-Monarch
- https://help.monarch.com/hc/en-us/articles/38550304735508-Viewing-Your-Credit-Score
- https://help.monarch.com/hc/en-us/articles/39587584456596-Tracking-Credit-Utilization
- https://help.monarch.com/hc/en-us/articles/21846787088916-Using-Reports
- https://www.monarch.com/landing/net-worth

**Rocket Money**
- https://help.rocketmoney.com/en/articles/2649810-creating-a-budget
- https://help.rocketmoney.com/en/articles/2185531-managing-your-bills-and-subscriptions
- https://help.rocketmoney.com/en/articles/2621011-creating-a-financial-goal
- https://help.rocketmoney.com/en/articles/5350243-how-is-net-worth-calculated
- https://help.rocketmoney.com/en/articles/5350313-how-do-i-update-the-balance-of-an-asset-or-loan
- https://help.rocketmoney.com/en/articles/8887948-fico-credit-score-101
- https://help.truebill.com/en/articles/3980129-how-often-is-my-credit-score-report-refreshed
- https://help.rocketmoney.com/en/articles/5857262-accelerate-your-debt-payoff-avalanche-vs-snowball-method
- https://www.rocketmoney.com/learn/personal-finance/get-the-most-from-rocket-money
- https://www.fool.com/money/personal-finance/rocket-money-review

**Copilot Money**
- https://help.copilot.money/en/articles/3760068-create-recurrings
- https://help.copilot.money/en/articles/6206293-editing-budgets-by-month
- https://help.copilot.money/en/articles/3767655-groups-of-categories
- https://help.copilot.money/en/articles/6045480-dashboard-tab-overview

**eMoney Advisor**
- https://simplebooklet.com/emoney2025usersguidepdf?textonly=1 (client portal user guide, third-party hosted)
- https://emoneyadvisor.com/wp-content/uploads/2024/08/Infographic_FactFinding_Workflow.pdf
- https://blog.emoneyadvisor.com/best-practices/emoney-tip-week-client-portal-budgeting-basics/
- https://blog.emoneyadvisor.com/best-practices/emoneys-client-site-spending-area/
- https://blog.emoneyadvisor.com/best-practices/monte-carlo-analysis-in-emoney/
- https://blog.emoneyadvisor.com/best-practices/demonstrate-your-value-to-prospects-with-decision-center/
- https://emoneyadvisor.com/resources/news/emoney-advisor-enhances-plan-summary-report-with-customizable-features
- https://emoneyadvisor.com/resources/news/emoney-advisor-advances-digital-plan-delivery-with-launch-of-presentation-view-in-decision-center/
- https://www.investmentnews.com/fintech/emoney-supports-focused-financial-planning-with-enhanced-needs-analysis/259881
- https://www.financial-planning.com/news/tech-review-emoneys-next-generation (2014 review, older interface)

**RightCapital**
- https://help.rightcapital.com/data-entry/creating-plans-and-data-entry
- https://help.rightcapital.com/faq/advisor-portal/clients/client-onboarding/client-onboarding2
- https://help.rightcapital.com/data-entry/income/salary-income
- https://help.rightcapital.com/data-entry/savings/401k/401-k-savings
- https://help.rightcapital.com/data-entry/savings
- https://help.rightcapital.com/getting-started/client-plan-overview
- https://help.rightcapital.com/module-overview/client-portal/retirement/retirement
- https://help.rightcapital.com/knowledge-base/client-portal/retirement/analysis/probability-tab-retirement-analysis
- https://help.rightcapital.com/module-overview/client-portal/more-menu/debt
- https://help.rightcapital.com/module-overview/client-portal/insurance/life-insurance-analysis
- https://help.rightcapital.com/knowledge-base/client-portal/dashboard/budget/creating-a-budget-budget-analysis
- https://help.rightcapital.com/module-overview/client-portal/dashboard/snapshot-module

**Boldin**
- https://help.boldin.com/en/
- https://help.boldin.com/en/articles/16963882-your-first-month-with-boldin-a-milestone-guide
- https://help.boldin.com/en/collections/2491184-assets-and-debts
- https://help.boldin.com/en/articles/6139975-what-types-of-contributions-can-i-enter
- https://help.boldin.com/en/articles/8560570-how-do-i-account-for-health-insurance-premiums-and-other-payroll-deductions
- https://help.boldin.com/en/articles/4303030-what-is-the-difference-between-the-basic-and-the-detailed-budgeter
- https://help.boldin.com/en/articles/4312672-how-do-i-make-lump-sum-debt-payments
- https://help.boldin.com/en/articles/5946765-life-insurance-policies
- https://www.boldin.com/retirement/video-get-started-series-1-a-tour-of-the-boldin-planner/
- https://www.boldin.com/retirement/sp-plp-monte-carlo/
- https://robberger.com/?p=5431 (Rob Berger, Boldin review)

**ProjectionLab**
- https://projectionlab.com/blog/getting-started-with-projectionlab
- https://projectionlab.com/help
- https://projectionlab.com/help/account-setup
- https://projectionlab.com/help/how-do-i-add-employer-retirement-accounts
- https://projectionlab.com/help/update-account-balances
- https://projectionlab.com/help/add-income-to-your-plan
- https://projectionlab.com/help/adding-expenses-to-your-plan
- https://projectionlab.com/help/early-loan-pay-off
- https://projectionlab.com/help/pro-dashboard
- https://projectionlab.com/blog/milestones
- https://projectionlab.com/monte-carlo
- https://robberger.com/projectionlab-review (Rob Berger, ProjectionLab review)
