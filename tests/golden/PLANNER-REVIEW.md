# Planner review pack: six made-up households

For a CFP, about 30 minutes. Each household has its inputs, the numbers the app shows, and the assumptions behind
them. Mark each number **OK** or **Question** in the last column. The step-by-step math for every number is in
`WORKED.md`; the code that checks them on every change is `run.js`.

**Assumptions for every household.** 7% a year after inflation (2% inflation inside it). FI number = 25 x a year of
spending (4% withdrawal) plus a health and insurance part: Medicare from 65 ($512.89 a month a person: Part B, a drug
plan, out of pocket) / 4%, discounted at 7% a year until 65, plus the marketplace benchmark plan from the day work
stops until 65 when work gave the cover. Little e = $1,000 or the highest deductible if smaller. Big e = (age / 5)
months of spending plus debt payments. Heavy debt = 8% APR and up; the surplus goes there first, after little e.
Fat FI = 150% of spending. Coast FI and Quiet Quitting FI are measured to 65. Giving is off unless switched on.
2026 federal tax, no state tax (all six live where there is none). All dollars are today's dollars.

**Two open choices (judgment calls) are marked J1 and J2.** Both answers are shown; neither has been picked.

- **J1. A 0% card in the payoff order.** The app pays a 0% offer first when its rate after the offer is the highest
  (so it is gone before the jump). The other way pays the card charging the most today first. For Household A the
  other way is 1 month sooner and $511 less interest.
- **J2. What Lean FI covers.** The app counts home, food, getting around **and bills** (Eli, Dec 8 2026: the phone
  and power do not stop in a bad market). The rule as written for this test names home, food and getting around only.

---

## A. Single renter, 24, salaried, card debt

Inputs: take-home $3,575 a month ($58,000 gross, single). Spending $2,650. Cards $6,000 at 24.99%, $3,000 at 18.99%,
$5,000 at 0% until Sep 2027 (then 26.99%). Cash $1,500. No investments, no match. Deductible $1,500.

| Number | App | OK / Question |
|---|---|---|
| Left over a month | $605 | |
| Savings rate | 16.9% | |
| Net worth | -$12,500 | |
| Little e / big e | $1,000 / $14,256 (4.8 months) | |
| Tax rate (all tax / gross) | 15.9% | |
| Hourly wage on paper / true hourly wage | $24.79 / $15.81 | |
| Safe to spend this month (after $120 of fun) | $230 | |
| Where on the road | Heavy debt | |
| Debt free (the plan, all $605 to the cards) | 18 months, $2,105 interest (J1: other way 17 months, $1,594) | |
| Snowball (smallest first) | 18 months, $1,895 interest | |
| Return on Hassle, best | Move a card to 0%: $900 an hour | |
| FI number | $1,003,496 ($795,000 everyday + $208,496 health), reached in 31.6 years | |
| Coast FI / Quiet Quitting FI | $59,220 / $7,500 | |
| Lean FI / Fat FI | $899,337 (J2: $840,016) / $1,385,902 | |

## B. Between jobs, 26, on unemployment

Inputs: unemployment $400 a week (6 months). Next job in about 3 months at $3,400 a month take-home. Spending
$1,900. Cash $6,000, Roth $4,000. No debt. State health program.

| Number | App | OK / Question |
|---|---|---|
| Take-home now / left over | $1,733 / -$167 a month | |
| Net worth | $10,000 | |
| Little e / big e | $1,000 / $9,880 (5.2 months) | |
| Safe to spend this month | $13 | |
| Where on the road | Money in, money out (make the cash last) | |
| FI number | $767,749, reached in 20.3 years (counting the next job) | |
| Coast FI / Quiet Quitting FI | $51,724 / $7,500 | |
| Lean FI / Fat FI | $712,758 (J2: $673,623) / $1,063,382 | |

## C. 22, lives with parents, weekly gig pay, small Roth

Inputs: about $520 a week after tax, no rent, spending $820. Cash $2,500 (of which $1,600 in high-yield), Roth $2,200.
No debt. Deductible $500. Gross not given: worked back from take-home with self-employment tax.

| Number | App | OK / Question |
|---|---|---|
| Take-home / left over | $2,253 / $1,433 a month | |
| Savings rate | 63.6% | |
| Little e / big e | $500 / $3,608 (4.4 months) | |
| Tax rate (self-employed, gross worked back to $33,272) | 18.7% | |
| Hourly wage on paper / true hourly wage | $21.33 / $14.48 | |
| Where on the road | Big e (no match with gig work) | |
| FI number | $411,337, reached in 14.2 years | |
| Coast FI / Quiet Quitting FI | $21,798 / $7,500 | |
| Lean FI / Fat FI | $315,670 (J2: $288,627) / $542,779 | |

Note for the planner: the 20% qualified business income deduction is not in the app (or the hand math).

## D. Married, 34 and 36, two kids, 401(k) match, mortgage, HSA

Inputs: take-home $11,000 a month ($168,000 gross, joint). 401(k)s $1,500 a month plus $750 match. HSA $3,600 a year
from pay. Spending $6,750 (mortgage payment inside Home). Mortgage $380,000 at 5.75%. Car $14,000 at 5.9%. Cash
$24,000, invested $154,000, home $520,000. Work gives the health cover.

| Number | App | OK / Question |
|---|---|---|
| Left over a month | $3,830 | |
| Savings rate | 45.9% | |
| Net worth | $304,000 | |
| Little e / big e | $1,000 / $48,756 (6.8 months) | |
| Tax rate (after the child credit; HSA free of payroll tax) | 13.5% | |
| Where on the road | Big e | |
| Debt free (minimums only, nothing is heavy) | 312 months (the mortgage) | |
| If all $3,830 went to debt (avalanche = snowball here) | 71 months, $71,218 interest | |
| FI number | $2,439,497 ($2,025,000 + $414,497 health for two), reached in 15.4 years; 24.3 at today's pace | |
| Coast FI / Quiet Quitting FI | $286,397 / $24,000 | |
| Lean FI / Fat FI | $2,168,128 (J2: $1,969,225) / $3,455,355 | |

## E. Three people sharing one household

Inputs: three incomes ($4,117 yours, $2,800 and about $1,300 from two housemates) = $8,217 a month. Shared spending
$6,350. Accounts tagged to each person and one shared; all count for the household. Student loan $22,000 at 5.5%
(a housemate's), card $2,500 at 22% (yours). This month food is $90 over.

| Number | App | OK / Question |
|---|---|---|
| Left over a month | $1,552 | |
| Savings rate | 18.9% | |
| Net worth (every account, whoever's) | -$10,500 | |
| Safe to spend this month (food $90 over, $200 fun spent) | $510 | |
| Where on the road | Heavy debt (the card) | |
| Debt free (the plan: extra to the card only) | 120 months (the loan at its minimum) | |
| Avalanche = snowball (all extra to debt) | 14 months, $877 interest | |
| FI number | $2,094,456, reached in 31.7 years | |
| Coast FI / Quiet Quitting FI | $180,224 / $82,460 | |
| Lean FI / Fat FI | $1,858,406 (J2: $1,728,298) / $3,011,367 | |

Question for the planner: should a shared household's FI number be one number, or one per person?

## F. High saver, 31, near Coast FI

Inputs: take-home $8,100 ($152,000 gross, single). 401(k) $1,950 a month plus $500 match. Spending $4,000; giving of
$2,400 a year set but switched off. Cash $31,000. Invested $125,000 (401(k), Roth, brokerage).

| Number | App | OK / Question |
|---|---|---|
| Left over a month | $4,100 | |
| Savings rate | 62.1% | |
| Tax rate | 20.5% | |
| Hourly wage on paper / true hourly wage | $69.60 / $39.63 | |
| Where on the road | Coast FI ($10,684 to go) | |
| FI number | $1,380,515, reached in 10.1 years; 17.4 at today's pace | |
| Coast FI / Quiet Quitting FI | $135,684 / $13,500 | |
| Lean FI / Fat FI | $1,181,973 (J2: $1,076,973) / $1,993,623 | |
