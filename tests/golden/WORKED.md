# The hand math, household by household

Each household is made up (no real person's numbers). The plan files are in `households/`. The day of the
calculation is **Dec 15 2026**. Every step can be done with a calculator; the month-by-month ones (debt payoff, the
forecast) are written out as the rule plus the result, because they run for hundreds of months.
`expected.js` does exactly these steps.

**The rules used (Eli's):** 7% a year after inflation, take 4% a year (FI number = 25 x a year of spending), 2%
inflation (already inside the 7%), little e = $1,000 or the highest deductible if smaller, big e = (age / 5) months of
spending plus debt payments, heavy debt = 8% APR and up and the surplus goes there first, Fat FI = 150% of spending,
the FI number includes health and insurance, giving is off unless switched on.

**Published figures used (2026):** standard deduction $16,100 single, $32,200 joint. Brackets single 10% to $12,400,
12% to $50,400, 22% to $105,700, 24% to $201,775; joint 10% to $24,800, 12% to $100,800, 22% to $211,400. Social
Security 6.2%, Medicare 1.45% (self-employed: both halves, on 92.35% of earnings). Child Tax Credit $2,200 a child.
Medicare a month: Part B $202.90 + drug plan $38.99 + out of pocket $271.00 = $512.89. Marketplace benchmark plan at
40: $703 a month, rising with age on the federal curve (24: x 1.000 / 1.278; 55: x 2.230 / 1.278; 64: x 3.000 / 1.278).

**The health part of the FI number, in one place** (the same for every household):

- From 65, Medicare for life: $512.89 x 12 = $6,154.68 a year / 4% = **$153,867 per person**, needed at 65. Stopping
  earlier, it is divided by 1.07 for each year until 65.
- Before 65, when the job gave the cover (health "job", "family" or "gov"): the benchmark plan, month by month from the
  day work stops until 65, for each person under 65. The first 12 months count in full, the next 12 are divided by
  1.07, the next 12 by 1.07 x 1.07, and so on. When the person already buys their own ("market"), it is in their
  spending and adds nothing.

---

## A. Single renter, 24, salaried, $14,000 on three cards

**Inputs.** Pay $1,650 every 2 weeks. Gross $58,000, single, no state tax. Spending: home $1,400, food $450, getting
around $250, bills $200, fun $350. Cash: checking $1,200, savings $300. No investments, no 401(k) match. Deductible
$1,500. Cards: $6,000 at 24.99% (min $180), $3,000 at 18.99% (min $90), $5,000 at 0% until Sep 2027 then 26.99%
(min $50). Works 45 hours a week, 5 hours of commute, $150 a month of work costs. Logged this month: food $180, fun $120.

| Step | Math | Answer |
|---|---|---|
| Take-home | $1,650 x 26 / 12 | **$3,575.00** |
| Spending | 1,400 + 450 + 250 + 200 + 350 | **$2,650.00** |
| Debt payments | 180 + 90 + 50 | $320.00 |
| Left over | 3,575 - 2,650 - 320 | **$605.00** |
| Savings rate | 605 / 3,575 | **16.92%** |
| Net worth | 1,200 + 300 - 14,000 | **-$12,500** |
| Little e | smaller of $1,000 and $1,500 | **$1,000** |
| Big e | 24 / 5 = 4.8 months x (2,650 + 320) | **$14,256.00** |
| Tax | Payroll 58,000 x 7.65% = 4,437. Taxable 58,000 - 16,100 = 41,900. Income tax 1,240 + (41,900 - 12,400) x 12% = 4,780. Total 9,217 / 58,000 | **15.89%** |
| Hourly wage on paper | 58,000 / 12 = 4,833.33; 45 x 52 / 12 = 195 hours; 4,833.33 / 195 | **$24.79** |
| True hourly wage | (3,575 - 150) / ((45 + 5) x 52 / 12) = 3,425 / 216.67 | **$15.81** |
| Safe to spend, overall | 3,575 - 2,100 needs - 200 bills - 320 debts - 605 saved = 350; less 120 fun spent | **$230.00** |
| Safe to spend, by category | home 1,400; food 450 - 180 = 270; getting around 250; bills 200; fun 350 - 120 = 230 | as listed |
| FOO step | Left over > 0 (done). Cash 1,500 >= 1,000 (little e done). No match at this job (passed). Cards at 8%+: yes | **Heavy debt** |

**Debt payoff (the plan).** Little e is full, so all $605 goes to the heavy cards from month 1. Each month: interest
(balance x rate / 12), the minimum, then the $605 to the card first in line, plus each minimum freed by a card that is
gone. *Hand math* puts the extra on the card charging the most **this month**: the 24.99% card (gone month 9), then
the 0% card, which jumps to 26.99% in month 10 (gone month 15), then the 18.99% card (gone month 17).
**17 months, $1,594.09 interest.** The app lines the 0% card up by its rate *after* the offer, so it is paid first:
**18 months, $2,105.34**. Both are reasonable (judgment call J1).

**Avalanche vs Snowball** (all $605 as extra, every card). Avalanche is the same as above (J1). Snowball, smallest
balance first: $3,000 card gone month 5, $5,000 card month 11 (paid before its offer ends), $6,000 card month 18.
**18 months, $1,894.64 interest.**

**Return on Hassle.** Cash at under 1%: $1,500 x 3.5% = $52.50 a year for 1 hour. Cards charging 8%+ today: $9,000
(the 0% card has nothing to save yet). Call for a lower rate: 9,000 x 3% = $270 for half an hour = $540 an hour. Move
to a 0% offer: 6,000 x (24.99% - 3%) + 3,000 x (18.99% - 3%) = 1,319.40 + 479.70 = $1,799.10 for 2 hours. Best:
**$899.55 an hour** (move a balance).

**FI numbers.** Everyday: 2,650 x 12 / 4% = $795,000. The forecast: $605 to the cards until month 17, then $925
(605 + the freed $320) to big e ($14,256), then to investing at 7%. Invested covers the number in month 379:
**31.58 years** (age 55.6). Health for stopping at 55.6: Medicare 153,867 / 1.07^9.4 plus the benchmark from 55.6 to
65 (about $1,283 to $1,650 a month, each year discounted) = $208,496. **FI number $1,003,496.**
Today's pace: nothing goes to retirement, so **never** (shown as none).
Coast FI: number at 65 = 795,000 + 153,867 = 948,867; / 1.07^41 = **$59,220**.
Quiet Quitting FI: 7,500 a year for 41 years grows to 7,500 x (1.07^41 - 1) / 0.07 = 1,555,869, more than 948,867,
so it is the floor of one year: **$7,500**.
Lean FI (home, food, getting around only: 2,100 x 12 / 4% = 630,000) + health for its age = **$840,016**; the app
also counts bills (2,300 x 300 = 690,000): $899,337 (judgment call J2).
Fat FI: 795,000 x 1.5 = 1,192,500 + health for its age = **$1,385,902**.

---

## B. Between jobs, 26, on unemployment

**Inputs.** Unemployment $400 a week for 6 months. Next job expected in 3 months at $3,400 a month take-home.
Spending: home $1,100, food $350, getting around $150, bills $120, fun $180. Cash: checking $2,500, savings $3,500.
Roth IRA $4,000. No debt. No deductible. Health from the state program.

| Step | Math | Answer |
|---|---|---|
| Take-home now | 400 x 52 / 12 | **$1,733.33** |
| Spending | 1,100 + 350 + 150 + 120 + 180 | **$1,900.00** |
| Left over | 1,733.33 - 1,900 | **-$166.67** |
| Savings rate | nothing left over, nothing to retirement | **0%** |
| Net worth | 2,500 + 3,500 + 4,000 | **$10,000** |
| Little e | no deductible | **$1,000** |
| Big e | 26 / 5 = 5.2 x 1,900 | **$9,880.00** |
| Safe to spend, overall | 1,733.33 - 1,600 needs - 120 bills - 0 = 13.33 | **$13.33** |
| FOO step | More goes out than comes in, no job yet | **Money in, money out (runway)** |

**FI numbers.** Everyday: 1,900 x 300 = $570,000. The forecast: $166.67 a month comes out of cash for 3 months,
then the new pay adds 3,400 - 1,733.33 = $1,666.67, so $1,500 a month is spare: it fills big e ($9,880), then
investing. Reached in month 244: **20.33 years** (age 46.3). Health for stopping at 46.3: $197,749.
**FI number $767,749.** Coast: (570,000 + 153,867) / 1.07^39 = **$51,724**. Quiet Quitting FI: **$7,500** (floor).
Lean FI **$673,623** (app $712,758 with bills, J2). Fat FI **$1,063,382**.

**Return on Hassle.** (Rule of Dec 27 2026.) Cash at under 1%: 6,000 less 1,900 that goes out in a month = $4,100. Each month
$166.67 of it is spent: over 12 months 12 x 4,100 - 166.67 x 66 = 38,200, / 12 = 3,183.33 on average, x 3.5% = $111.42 for 1
hour: **$111.42 an hour**.

---

## C. 22, lives with parents, gig work paid weekly, no debt, small Roth

**Inputs.** A typical week of gigs: $520 take-home. No rent. Food $250, getting around $180, bills $90, fun $300.
Checking $900, high-yield savings $1,600 at 4%, Roth IRA $2,200. Deductible $500. Single, no state tax, gross not
given. 30 hours a week, 4 hours of driving between gigs, $120 a month of work costs.

| Step | Math | Answer |
|---|---|---|
| Take-home | 520 x 52 / 12 | **$2,253.33** |
| Spending | 0 + 250 + 180 + 90 + 300 | **$820.00** |
| Left over | 2,253.33 - 820 | **$1,433.33** |
| Savings rate | 1,433.33 / 2,253.33 | **63.61%** |
| Net worth | 900 + 1,600 + 2,200 | **$4,700** |
| Little e | smaller of $1,000 and $500 | **$500** |
| Big e | 22 / 5 = 4.4 x 820 | **$3,608.00** |
| Tax | Gross worked back so that gross - tax = 27,040 a year: gross $33,272. Self-employment tax on 92.35%: 3,810 + 891 = 4,701; half of it (2,351) comes off income; taxable 30,921 - 16,100 = 14,821; income tax 1,531. Total 6,232 / 33,272 | **18.73%** |
| Hourly wage on paper | 33,272 / 12 / (30 x 52 / 12 = 130) | **$21.33** |
| True hourly wage | (2,253.33 - 120) / (34 x 52 / 12 = 147.33) | **$14.48** |
| Safe to spend, overall | the fun budget (nothing logged) | **$300.00** |
| FOO step | Left over (done), little e (done), gig work has no match (later), no debt (done), cash 2,500 < 3,608 | **Big e** |

**FI numbers.** Everyday 820 x 300 = $246,000. Spare $1,433.33 fills big e in month 1, then is invested. Reached in
month 170: **14.17 years** (age 36.2). Health for stopping at 36.2: $165,337. **FI number $411,337.**
Coast: (246,000 + 153,867) / 1.07^43 = **$21,798**. Quiet Quitting FI **$7,500**. Lean **$288,627** (app $315,670,
J2). Fat **$542,779**.

**Return on Hassle.** (Rule of Dec 27 2026.) Cash at under 1%: 900 less 820 that goes out in a month = $80, under a whole
hundred, so there is nothing to move: **none**.

---

## D. Married, 34 and 36, two kids, 401(k)s with match, mortgage, HSA

**Inputs.** Pay $3,100 and $2,400, each twice a month. Gross $168,000 together, filing jointly, no state tax. 401(k)
from pay $900 and $600 a month (pre-tax), match $450 and $300. HSA $3,600 a year from pay. Spending: home $3,200
(the mortgage is in it), food $1,300, getting around $700, bills $650, fun $900. Mortgage $380,000 at 5.75%
(payment $2,350, inside Home). Car loan $14,000 at 5.9% (min $420). Checking $6,000, savings $18,000, 401(k)s $85,000
and $60,000, HSA $9,000, home worth $520,000. Deductible $3,000. Health through work.

| Step | Math | Answer |
|---|---|---|
| Take-home | (3,100 + 2,400) x 2 | **$11,000.00** |
| Spending | 3,200 + 1,300 + 700 + 650 + 900 | **$6,750.00** |
| Debt payments | car only (the mortgage is in Home) | $420.00 |
| Left over | 11,000 - 6,750 - 420 | **$3,830.00** |
| Savings rate | (1,500 + 750 + 3,830) / (11,000 + 1,500 + 750) = 6,080 / 13,250 | **45.89%** |
| Net worth | 24,000 + 145,000 + 9,000 + 520,000 - 380,000 - 14,000 | **$304,000** |
| Little e | smaller of $1,000 and $3,000 | **$1,000** |
| Big e | 34 / 5 = 6.8 x (6,750 + 420) | **$48,756.00** |
| Tax | Payroll on 168,000 - 3,600 HSA = 164,400 x 7.65% = 12,577. Income: 168,000 - 18,000 401(k) - 3,600 HSA = 146,400; taxable 146,400 - 32,200 = 114,200; tax 2,480 + 9,120 + 13,400 x 22% = 14,548; less 2 x 2,200 child credit = 10,148. Total 22,725 / 168,000 | **13.53%** |
| Safe to spend, overall | the fun budget | **$900.00** |
| FOO step | All done up to big e: cash 24,000 < 48,756 | **Big e** |

**Debt payoff.** No debt is heavy, so the plan pays only minimums: car gone in month 37, mortgage in month 312.
**312 months, $354,252.20 interest.** Avalanche (all $3,830 extra): car (5.9%) first, gone month 4, then the
mortgage, gone month 71: **71 months, $71,217.88**. Snowball gives the same order and the same answer here.

**Return on Hassle.** (Rule of Dec 27 2026: a month of what goes out stays in checking.) $24,000 of cash at under 1%
less 6,750 spending and 420 car = $16,830, so $16,800 moves. x 3.5% = $588 for 1 hour: **$588 an hour**.

**FI numbers.** Everyday 6,750 x 300 = $2,025,000. The forecast: $3,830 fills big e, then is invested with the $2,250
from pay and match each month. Reached in month 185: **15.42 years** (age 49.4). Health for two, stopping at 49.4
(the partner is 51.4): Medicare for two, discounted, plus the benchmark for both until each is 65: $414,497.
**FI number $2,439,497.** Today's pace ($2,250 a month only): 291 months, **24.25 years**.
Coast: number at 65 = 2,025,000 + 2 x 153,867 = 2,332,734; / 1.07^31 = **$286,397**.
Quiet Quitting FI: 2 x 7,500 + 750 x 12 = $24,000 a year, which grows past 2,332,734 in 31 years, so the floor:
**$24,000**. Lean **$1,969,225** (app $2,168,128, J2). Fat **$3,455,355**.

---

## E. Three people sharing one household

**Inputs.** You: $1,900 every 2 weeks. Housemate one: a job, $2,800 a month. Housemate two: gigs, about $300 a week.
Shared spending: home $3,300, food $1,200, getting around $600, bills $450, fun $800. Accounts: checking $4,000
(shared), savings $2,500 (yours), Roth $6,000 (housemate one), brokerage $1,500 (housemate two). Debts: student loan
$22,000 at 5.5%, min $240 (housemate one); card $2,500 at 22%, min $75 (yours). Logged this month: food $1,290, fun
$200.

| Step | Math | Answer |
|---|---|---|
| Take-home | 1,900 x 26 / 12 + 2,800 + 300 x 52 / 12 = 4,116.67 + 2,800 + 1,300 | **$8,216.67** |
| Spending | 3,300 + 1,200 + 600 + 450 + 800 | **$6,350.00** |
| Debt payments | 240 + 75 | $315.00 |
| Left over | 8,216.67 - 6,350 - 315 | **$1,551.67** |
| Savings rate | 1,551.67 / 8,216.67 | **18.88%** |
| Net worth | 4,000 + 2,500 + 6,000 + 1,500 - 22,000 - 2,500 (every account, whoever's) | **-$10,500** |
| Little e | $1,000 | **$1,000** |
| Big e | 29 / 5 = 5.8 x 6,665 | **$38,657.00** |
| Safe to spend, by category | food 1,200 - 1,290 = **-$90** (over); fun 800 - 200 = **$600**; the rest their full amount | |
| Safe to spend, overall | 800 free for wants - 200 fun spent - 90 food over | **$510.00** |
| FOO step | Left over, little e done; no match; the 22% card | **Heavy debt** |

**Debt payoff.** The plan: $1,551.67 extra goes to the card (heavy) only: gone month 2. The student loan (5.5%, not
heavy) keeps its $240 minimum: gone month 120. **120 months, $6,664.55.** Avalanche (all extra, every debt): card
month 2, loan month 14: **14 months, $876.61**. Snowball: same order, same answer.

**Return on Hassle.** Call about the 22% card: 2,500 x 3% / 0.5 = $150 an hour. Move it to 0%: 2,500 x 19% / 2 =
$237.50 an hour. The cash goes to that card first (rule of Dec 27 2026). Best: **$237.50 an hour**.

**FI numbers.** Everyday 6,350 x 300 = $1,905,000. Reached in month 380: **31.67 years**. Health: $189,456.
**FI number $2,094,456.** Coast **$180,224**. Quiet Quitting FI: (2,058,867 - 7,500 x (1.07^36 - 1) / 0.07) / 1.07^36
= **$82,460**. Lean **$1,728,298** (app $1,858,406, J2). Fat **$3,011,367**.

---

## F. High saver, 31, near Coast FI

**Inputs.** Take-home $4,050 twice a month. Gross $152,000, single, no state tax. 401(k) $1,950 a month pre-tax,
match $500. Spending: home $2,100, food $600, getting around $300, bills $350, fun $650. Giving set at $2,400 a year
but the switch is off. Checking $9,000, high-yield $22,000 at 4.2%, 401(k) $70,000, Roth $30,000, brokerage $25,000.
42 hours a week, 4 of commute, $200 a month of work costs.

| Step | Math | Answer |
|---|---|---|
| Take-home | 4,050 x 2 | **$8,100.00** |
| Spending | 2,100 + 600 + 300 + 350 + 650 (giving off) | **$4,000.00** |
| Left over | 8,100 - 4,000 | **$4,100.00** |
| Savings rate | (1,950 + 500 + 4,100) / (8,100 + 1,950 + 500) = 6,550 / 10,550 | **62.09%** |
| Net worth | 31,000 + 100,000 + 25,000 | **$156,000** |
| Big e | 31 / 5 = 6.2 x 4,000 | **$24,800.00** |
| Tax | Payroll 152,000 x 7.65% = 11,628. Taxable 152,000 - 23,400 - 16,100 = 112,500; tax 1,240 + 4,560 + 12,166 + 6,800 x 24% = 19,598. Total 31,226 / 152,000 | **20.54%** |
| Hourly wage on paper | 152,000 / 12 / (42 x 52 / 12 = 182) | **$69.60** |
| True hourly wage | (8,100 - 200) / (46 x 52 / 12 = 199.33) | **$39.63** |
| FOO step | Little e, match, no debt, big e (31,000 >= 24,800), on track by 65, Quiet Quitting FI ($125,000 invested >= $13,500) all done; $125,000 < Coast FI | **Coast FI** |

**FI numbers.** Everyday 4,000 x 300 = $1,200,000. Reached in month 121: **10.08 years** (age 41.1). Health for
stopping at 41.1: $180,515. **FI number $1,380,515.** Today's pace ($2,450 a month only): 209 months, **17.42 years**.
Coast: (1,200,000 + 153,867) / 1.07^34 = **$135,684** (F has $125,000: $10,684 to go).
Quiet Quitting FI: floor of one year, 7,500 + 6,000 = **$13,500**. Lean **$1,076,973** (app $1,181,973, J2).
Fat **$1,993,623**.

**Return on Hassle.** (Rule of Dec 27 2026.) Cash at under 1%: 9,000 less 4,000 that goes out in a month = $5,000. Their own
high-yield account pays 4.2%: $210 for 1 hour: **$210 an hour**.

---

## Corrections to the hand math

None were needed. Every difference found was an app bug (fixed, see PLANNER-REVIEW.md) or a judgment call (J1, J2).
