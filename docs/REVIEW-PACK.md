# SLAM: review pack for a planner

Written 2026-12-26 from the code on branch `beta`. Tax year 2026.

## 1. What this is and is not

- This pack shows how the SLAM app (the folder `app/`) works out its main numbers, so that a planner can check them.
- It lists each assumption with its source, the method for each main number, six made-up households with worked answers, and the limits we know.
- No planner has approved this. It is given for review.
- No regulator and no tax authority has reviewed it. The build assistant wrote the code and this pack.
- The households are made up. No real person's numbers are here.

## 2. How to read it in 30 minutes

| Minutes | Part | What to do |
|---|---|---|
| 3 | Sections 1 and 2 | Read. |
| 7 | Section 3, assumptions | Read 3.1 (the planning assumptions). Skim the tax tables. Look for the words "not confirmed". |
| 8 | Section 4, methods | Read 4.5 to 4.9 (the FI number, the replay, random markets). Skim the rest. |
| 6 | Section 5, households | Read one household in full. Household 4 or 5 is the most useful. Skim the others. |
| 4 | Sections 6, 7 and 8 | Read all. They are short. |
| 2 | Section 9, appendix | Skim. Read the "Gaps left" list. |

Three things to know before you start.

1. **Many source figures still wait for a person's check.** The build machine could not open irs.gov or the state sites. Many figures came through a web search of other sites, or from the memory of the build assistant. Each table says so.
2. **The proof checks the arithmetic, not the sources.** Section 6 compares the app with hand answers. Both sides could hold the same wrong figure.
3. **Money terms.** "FI" means financial independence. The "FI number" is the amount invested at which work becomes optional. "After inflation" means in today's dollars. "AGI" means adjusted gross income: income less a short list of amounts, before the deductions.

## 3. Assumptions

"Eli" is the owner of SLAM, a money coach. "SLAM rule" means a choice made for the app, with no outside source.

### 3.1 Planning assumptions

Source file for all rows: `app/js/math/core/rules.js` (`RULES` and `SIM`). The dates come from the comments in that file or from `js/registry/assumptions.js`.

| Assumption | Value | Source | Date | Where in code |
|---|---|---|---|---|
| Return a year, after inflation | 7% | Eli's client default. The registry lists presets of 6%, 7%, 8% and 12% | 2026-10-28 | `RULES.realReturn`; `presets.realReturn` in `data/reference-2026.json` |
| Withdrawal rate (the share of the money taken each year) | 4%. FI number = yearly spending / 0.04 = 25 times spending | The 4% rule (Trinity Study). The registry lists presets of 3%, 4%, 4.7% and 5.2% | 2026-10-28 | `RULES.withdrawal` |
| Inflation | 2% a year | Eli's planning number | 2026-10-28 | `SIM.inflation` |
| The age the money is tested to | 95 | Code comment: "longer than most lives, the usual planning age". No outside source is named | No date in code | `RULES.planToAge` |
| Default age to stop work | 65, until the person picks an age | SLAM rule | No date in code | `RULES.retireAge` |
| Full Social Security age | 67, for a person born in 1960 or later | ssa.gov | Read 2026-11-06 | `RULES.ssAge` |
| Medicare age | 65 | medicare.gov | No date in code | `RULES.medicareAge` |
| Spending after work stops, by age | 100% to age 75. 80% from 75 to 85. 70% from 85 to 95 | The three stretches are from Michael Stein, The Prosperous Retirement. The shares are SLAM's own | No date in code | `RULES.phases`. Note: `data/reference-2026.json` (`retirementPhases`) holds 85% and 75%. See the questions in section 7 |
| Needs (the spending that never eases) | Home, food, getting around, bills | Eli | 2026-12-05 and 2026-12-08 | `NEEDS` |
| Guardrails | When the share taken drifts 20% above its start, spend 10% less. When 20% below, spend 10% more | After Guyton and Klinger, Journal of Financial Planning, 2006, kept simple | No date in code | `RULES.guardBand`, `RULES.guardStep` |
| "Ease off" | Spend 10% less in a year that follows a down year | SLAM rule | No date in code | `RULES.flexCut` |
| Growth share of money taken from a regular investing account | 50% is counted as taxed growth | Code comment: "a middle guess" | No date in code | `RULES.gainShare` |
| Part-time pay after work stops | Counted for 10 years | SLAM rule | No date in code | `RULES.partYears` |
| Lean FI and Fat FI | Lean: the needs only. Fat: 150% of today's spending or more | SLAM rule | No date in code | `RULES.fatFi` |
| Little e (the first, small emergency fund) | $1,000, or the highest insurance deductible if that is smaller | Eli | 2026-11-03 | `RULES.littleE`; `littleE` in `picture.js` |
| Big e (the full emergency fund) | Age / 5 = months of what goes out each month | Eli ("Rule of 5") | 2026-11-05 | `RULES.bigEDivisor`; `bigE` in `picture.js` |
| Heavy debt | 8% APR or more, and any payday-type loan. APR is the yearly rate of a debt | Eli | 2026-11-03 | `RULES.heavyApr` |
| Card minimum, when the person does not know it | 1% of the balance plus a month of interest, at least $25 | Code comment: "common issuer formula" | No date in code | `RULES.cardMinPct`, `RULES.cardMinFloor` |
| Rate of a debt, when the person does not know it | Card 24%. Student loan 6.5%. Car loan 8%. Mortgage 6.5%. Personal loan 14%. The screen marks it "assumed" | No source is named in code | No date in code | `DEBT_KINDS` |
| The rough plan, before real spending is in | 80% of take-home is spent | The 50/30/20 rule. The split by group is a SLAM design call | 2026-12-12 | `RULES.roughSpend` |
| Help from family in an emergency | Counted at 100%, 50% or 25%, by how sure it is | Eli | 2026-12-12 | `RULES.familyPart` |
| Life insurance rule of thumb | 10 times a year of pay | Code comment: "a common planner rule of thumb" | No date in code | `RULES.lifeTimes` |
| Longest projection | 70 years | SLAM rule | No date in code | `RULES.maxMonths` |
| Index fund fee | 0.05% a year | Code comment: the total-market funds of the three largest fund companies | No date in code | `RULES.indexFee` |
| Home simulator costs | Property tax 1.1% of value a year. Insurance 0.5%. Upkeep 1%. PMI 0.5% of the loan. 3% to buy, 6% to sell. Home values and rents up 3% a year | Tax Foundation 2024 (property tax). NAIC averages (insurance). Urban Institute range 0.2% to 1.5% (PMI). The rest: rules of thumb and "typical ranges" | No date in code | `SIM` |
| Tax to set aside from side income | 25% | Self-employment tax 15.3% plus income tax, rounded | No date in code | `SIM.sideTax` |

### 3.2 Federal tax, 2026

Source file: `data/reference-2026.json`. The app reads a copy, `app/js/math/core/ref.js`. The "Source" column is the source text in `js/registry/assumptions.js` or in the reference file.

A row whose date ends "checked against the official page, 2026-12-26" was checked by Eli against the official page on that day, and is marked here at his word (the prompt SLAM-NIGHT-1). The build machine did not open the pages. The same mark is on one row of 3.4 and one row of 3.5. The 2027 figures are in 3.9.

| Assumption | Value | Source | Date | Where in code |
|---|---|---|---|---|
| Brackets, single | 10% from $0. 12% from $12,400. 22% from $50,400. 24% from $105,700. 32% from $201,775. 35% from $256,225. 37% from $640,600 | IRS 2026 inflation adjustments, via Journal of Accountancy | 2026-10-28; checked against the official page, 2026-12-26 | `tax.brackets.single` |
| Brackets, married filing jointly | 12% from $24,800. 22% from $100,800. 24% from $211,400. 32% from $403,550. 35% from $512,450. 37% from $768,700 | Same | 2026-10-28; checked against the official page, 2026-12-26 | `tax.brackets.joint` |
| Brackets, head of household | 12% from $17,700. 22% from $67,450. 24% from $105,700. 32% from $201,750. 35% from $256,200. 37% from $640,600 | IRS Rev. Proc. 2025-32, as quoted by fedratecalc.com and Current Federal Tax Developments | Read 2026-11-06 | `tax.brackets.head` |
| Standard deduction | $16,100 single. $32,200 joint. $24,150 head of household | IRS 2026 inflation adjustments, via Journal of Accountancy. Head of household: Rev. Proc. 2025-32 through other sites | 2026-10-28 and 2026-11-06; checked against the official page, 2026-12-26 | `tax.standardDeduction` |
| Extra standard deduction at 65 | $2,050 single or head of household. $1,650 each spouse | IRS Rev. Proc. 2025-32, read through a web search (Kiplinger, NerdWallet, ThinkAdvisor) | 2026-12-05; checked against the official page, 2026-12-26 | `tax.seniorExtra` |
| Added deduction at 65, tax years 2025 to 2028 | $6,000 a person, less 6% of income over $75,000 ($150,000 joint) | The 2025 tax law, read through a web search of IRS pages | 2026-12-05 | `tax.seniorBonus` |
| Social Security tax | 6.2% of pay up to $184,500, for each person | Rate: the law. Limit: SSA 2026 announcement | 2026-10-28. The pay limit, $184,500: checked against the official page, 2026-12-26 | `tax.socialSecurityRate`, `tax.socialSecurityWageBase` |
| Medicare tax | 1.45% of pay. 0.9% more on pay over $200,000 ($250,000 joint) | The law (IRC 3101) | 2026-10-28 | `tax.medicareRate`, `tax.additionalMedicareOver` |
| Self-employment tax | 15.3% of 92.35% of profit. Half comes off income | The law | 2026-10-28 | `tax.selfEmployedRate`, `tax.selfEmployedBase` |
| Child Tax Credit | $2,200 a child under 17. Up to $1,700 paid back, at 15% of earnings over $2,500. $500 for another dependent. Less $50 for each $1,000 over $200,000 ($400,000 joint) | IRC 24 as amended by P.L. 119-21. Rev. Proc. 2025-32, as quoted by Current Federal Tax Developments and fedratecalc.com | Read 2026-11-06 | `tax.ctc` |
| Child and dependent care credit | Costs up to $3,000 (one child) or $6,000 (two or more). Rate 50%, down to 35%, then down to 20% as income rises | IRC 21 after the 2025 tax law, read through a web search | 2026-12-05 | `tax.careCredit` |
| Saver's credit | 50%, 20% or 10% of up to $2,000 a person. Single lines: $24,250, $26,250, $40,250 | IRS Notice 2025-67, read through a web search (Ascensus and others) | 2026-12-05 | `tax.saversCredit` |
| Earned income credit | No child: most $664, ends at $19,540 ($26,820 joint). One child: most $4,427, ends at $51,593 ($58,863 joint) | IRS Rev. Proc. 2025-32 sec. 4, via Current Federal Tax Developments | Read 2026-11-06 | `cliff.eitc` |
| Long-term capital gains | 0% up to $49,450 of taxable income (single), $98,900 (joint). 15% up to $545,500 (single), $613,700 (joint). Then 20% | IRS Rev. Proc. 2025-32 sec. 4.03, read through a web search (Kiplinger, Experian) | 2026-11-27 | `tax.capitalGains` |
| Limit on the state and local tax deduction | $40,400 | P.L. 119-21 sec. 70120. The registry marks it "unverified: from memory" | 2026-11-06; checked against the official page, 2026-12-26 | `tax.saltCap` |
| Mortgage interest counts on debt up to | $750,000 | IRC 163(h)(3)(F). The registry marks it "unverified: from memory" | 2026-11-06 | `tax.mortgageDebtLimit` |
| Giving | When itemizing: only the part over 0.5% of income. Without itemizing: up to $1,000 ($2,000 joint) | P.L. 119-21 sec. 70425. IRS IR-2026-135 and Publication 6196, read through a web search | 2026-11-26 | `tax.charity` |
| Student loan interest | Up to $2,500. Fades from $85,000 to $100,000 (single), $175,000 to $205,000 (joint) | IRC 221. Rev. Proc. 2025-32 via beancount.io. The registry marks the income lines "unverified against the Rev. Proc. itself" | 2026-11-06 | `studentLoans.interestDeduction` |
| 401(k) limit and catch-up at 50 | $24,500, plus $8,000 at 50 | IRS Notice 2025-67 | 2026-10-28; checked against the official page, 2026-12-26 | `limits.401k` |
| 401(k) catch-up at 60 to 63 | $11,250, in place of the amount at 50 | IRS Notice 2025-67 | 2026-10-28 | `limits.401k.catchUp60to63` |
| IRA limit | $7,500 | IRS Notice 2025-67 | 2026-10-28; checked against the official page, 2026-12-26 | `limits.ira.base` |
| IRA catch-up at 50 | $1,100 | IRS Notice 2025-67 | 2026-10-28 | `limits.ira.catchUp50` |
| HSA limits | $4,400 self. $8,750 family. $1,000 more at 55 | IRS, via HR Morning | 2026-10-28 | `limits.hsa` |

### 3.3 New York State and New York City, 2026

| Assumption | Value | Source | Date | Where in code |
|---|---|---|---|---|
| State brackets, single | 3.9% from $0. 4.4% from $8,500. 5.15% from $11,700. 5.4% from $13,900. 5.9% from $80,650. 6.85% from $215,400. 9.65% from $1,077,550. 10.3% from $5,000,000. 10.9% from $25,000,000 | New York State 2026 Form IT-201-I, tax rate schedules, read through a web search. The same as NY Tax Law 601(c) | Checked 2026-12-27 | `tax.state.NY.brackets` |
| State brackets, joint and head of household | Same rates. Joint lines: $17,150, $23,600, $27,900, $161,550, $323,200, $2,155,350. Head lines: $12,800, $17,650, $20,900, $107,650, $269,300, $1,616,450 | New York State 2026 Form IT-201-I, tax rate schedules, read through a web search | Checked 2026-12-27 | Same |
| State rates, 2027 to 2032 (next year's tax view) | The same lines. 3.8%, 4.3%, 5.05%, 5.3%, 5.8% in place of the five lower rates. 6.85% and up do not change | New York Tax Law 601 as changed by chapter 59 of the laws of 2025, quoted in 2025 bills S8720 and A3009-C (nysenate.gov), read through a web search. The 2027 form is not out yet | Read 2026-12-27 | `rules2027.state` |
| The lower rates are taken back | Over $107,650 of income, across the next $50,000: all taxable income moves to one flat rate (5.9%, or 5.4% joint). Each higher bracket then takes back its own step across the $50,000 above its start | The tax computation worksheets of the same form (Tax Law 601(d)). The form's own amounts are a test: $568, $2,047, $30,172 single; $333, $807, $3,071, $60,350 joint; $787, $2,559, $45,260 head of household | Checked 2026-12-27 | `tax.state.NY.recapture`; `takenBack` in `js/math/taxcore.js` |
| State standard deduction | $8,000 single. $16,050 joint. $11,200 head of household | NY Tax Law (see the brackets note) | 2026-11-03 | `tax.state.NY.standardDeduction` |
| City brackets, single | 3.078% from $0. 3.762% from $12,000. 3.819% from $25,000. 3.876% from $50,000 | New York State 2026 Form IT-201-I, New York City tax rate schedule, read through a web search | Checked 2026-12-27 | `tax.local.NYC.brackets` |
| Other New York rules | See the payroll table, 3.7 | | | `app/data/payroll-2026.json` |

### 3.4 Social Security

Source for all rows: `socialSecurity` in `data/reference-2026.json`.

| Assumption | Value | Source | Date | Where in code |
|---|---|---|---|---|
| Benefit formula (the benefit at full retirement age) | 90% of the first $1,286 of average monthly pay, 32% up to $7,749, 15% above | ssa.gov/oact/cola/bendpoints.html and piaformula.html | Read 2026-11-06 | `bendPoint1`, `bendPoint2`, `piaRate1` to `piaRate3` |
| Years averaged | The best 35 years | Social Security Act sec. 215(b), via ssa.gov | Read 2026-11-06 | `computationYears` |
| First year of work in an estimate | Age 22 | SLAM rule | 2026-11-06 | `careerStartAge` |
| Start ages | 62 to 70 | ssa.gov/oact/quickcalc/early_late.html | Read 2026-11-06 | `earliestAge`, `latestAge` |
| Starting early | Less 5/9 of 1% a month for the first 36 months, then 5/12 of 1% a month | Same | Read 2026-11-06 | `earlyFirst36`, `earlyBeyond` |
| Waiting past full age | 8% more for each year, up to 70 | Same | Read 2026-11-06 | `delayedPerYear` |
| A spouse's benefit | Up to 50% of the partner's full benefit, less the person's own | ssa.gov/oact/quickcalc/spouse.html | Read 2026-11-06 | `spousalShare` |
| A survivor keeps | The larger benefit, never less than 82.5% of the full benefit of the one who died | SSA POMS RS 00615.320 | Read 2026-11-06 | `survivorFloor` |
| "The law as it stands" choice | 83% of benefits from 2034 | The 2026 Trustees Report, June 9 2026 | 2026-11-06 | `trustFund` |
| Tax on benefits | Lines of $25,000 and $34,000 (single), $32,000 and $44,000 (joint). Up to 50%, then up to 85% | IRC 86 and IRS Publication 915. "From the statute, not re-read on irs.gov" | Added 2026-12-05 | `taxation` |
| Limit on pay while a benefit has started early | $1 held back for each $2 earned over $24,480 | ssa.gov/oact/cola/rtea.html | Read 2026-12-08; the limit, $24,480: checked against the official page, 2026-12-26 | `earningsTest` |

### 3.5 Health costs after work stops

| Assumption | Value | Source | Date | Where in code |
|---|---|---|---|---|
| Health insurance before 65 (the benchmark plan for a 40-year-old, a month) | $703 US average. $1,041 New York. Plan year 2027 | KFF, Marketplace Average Monthly Benchmark Premiums, 2027 | Read 2026-11-06 | `cliff.aca.benchmarkUs`, `cliff.aca.benchmark40` |
| How the price rises with age | The federal age curve (about 3 times the age-21 price at 64). New York and Vermont do not price by age | 45 CFR 147.102, read from a CMS paper. The two states from KFF | Read 2026-12-08 | `cliff.acaAgeCurve` |
| Medicare Part B, a month | $202.90 | CMS 2026 premiums. "Checked against several published tables. Not yet read off the CMS notice itself" | 2026-11-14; checked against the official page, 2026-12-26 | `cliff.medicare.partB` |
| Medicare drug plan (Part D), a month | $38.99 | CMS 2026 national base premium, read through a web search | 2026-12-12 | `healthAfter65.partD` |
| Out of pocket on Medicare, a month | $271 ($3,250 a year, 2023 data) | MedPAC Data Book, July 2026, section 3 | 2026-12-12 | `healthAfter65.pocket` |
| Medicare supplement | Not added, so that it is not counted twice. About $190 a month if the person adds one | Four price guides, read through a web search | 2026-12-12 | `healthAfter65.supplement` |
| Long-term care, as a what-if | $74,400 a year (assisted living, national median) | CareScout Cost of Care Survey 2025, read through a web search | 2026-12-12 | `healthAfter65.care` |

### 3.6 Market history

| Assumption | Value | Source | Date | Where in code |
|---|---|---|---|---|
| Yearly returns after inflation, US stocks and 10-year government bonds | 152 years, 1871 to 2022 | Robert J. Shiller, Online Data, as published at github.com/datasets/s-and-p-500 | Fetched 2026-11-12 | `app/data/history.json` |
| Default mix in the replay | 75% stocks, 25% bonds. The person can pick 100% or 60% stocks | SLAM rule | No date in code | `MIXES` in `app/js/math/retire/later.js` |

### 3.7 Payroll and other tax rules

Source file: `app/data/payroll-2026.json`. Every rule in it has the date 2026-12-25.

**The file says this about itself:** "Written from the published rules as the build assistant knows them. irs.gov and the state sites do not open from the build machine, so each number waits for a person to check it against its source." No number in this table has been checked against its source by a person.

| Rule | Value | Source named in the file |
|---|---|---|
| Federal tax taken from a paycheck | A year of this paycheck, plus W-4 Step 4(a), less Step 4(b), less the standard deduction, through the year's brackets. Less Step 3. Spread over the paychecks. Step 4(c) is added to each. A ticked Step 2 box halves the standard deduction and each bracket | IRS Publication 15-T (2026), Worksheet 1A |
| Extra Medicare an employer takes | 0.9% on pay over $200,000 in the year | Internal Revenue Code 3102(f) |
| Which pay lines lower which tax | A 401(k) lowers income tax only. HSA, health, dental, vision, FSA and commuter lines lower income tax and payroll tax | IRS Publications 15-B and 15 (2026); W-2 instructions (2026) |
| New York disability (SDI) | 0.5% of wages, at most $0.60 a week | New York Workers' Compensation Law 209 |
| New York Paid Family Leave | 0.432% of gross pay, at most $411.91 a year | New York Department of Financial Services, 2026 rate decision |
| California disability (SDI) | 1.3% of all wages | California EDD, 2026 rates |
| The state and local tax limit at high income | The $40,400 limit falls by 30% of income over $505,000, never below $10,000 | Public Law 119-21, section 70120 |
| Standard deduction of a dependent | The larger of $1,350 and earned income plus $450 | IRS Rev. Proc. 2025-32 |
| Business income deduction | 20% of profit, counted in full under $201,775 (single) or $403,500 (joint). Over the line the app does not count it | IRC 199A; Rev. Proc. 2025-32 |
| Education credits | American Opportunity: 100% of the first $2,000 and 25% of the next $2,000; 40% can be paid back. Lifetime Learning: 20% of up to $10,000. Both fade from $80,000 to $90,000 (single), $160,000 to $180,000 (joint) | IRC 25A; IRS Publication 970 |
| IRA deduction with a plan at work | Fades from $81,000 to $91,000 (single), $129,000 to $149,000 (joint) | IRS Notice 2025-67 |
| Premium tax credit | The benchmark plan's price less a share of income (2.1% to 9.96%). None over 4 times the poverty line ($15,650 for one person, $5,500 for each more) | IRS Rev. Proc. 2025-25; 2025 HHS poverty guidelines |
| Required withdrawals | Start at 73. Last year's closing balance divided by the IRS factor for the age (27.4 at 72, 22.0 at 78) | IRS Publication 590-B, Table III; SECURE 2.0 Act |
| New York: pension and IRA exclusion | The first $20,000 from age 60 (the law says 59 and a half; the app knows whole ages) | Form IT-201 instructions |
| New York: dependents | $1,000 off for each. A dependent's own standard deduction is $3,100 | Form IT-201 instructions |
| New York: Empire State child credit | $500 a child, less $16.50 for each $1,000 over $75,000 ($110,000 joint) | Tax Law 606(c-1) as amended in 2025 |
| New York: child care credit | 20% of the federal credit | Form IT-216 |
| New York City school tax credits | Fixed: $63 ($125 joint) up to $250,000 of income. Rate reduction: $21 plus 0.228% over $12,000 (single), up to $500,000 | Form IT-201 instructions |

### 3.8 The random-markets engine

| Assumption | Value | Source | Where in code |
|---|---|---|---|
| Engine | The retirement engine of Zack Williams, MIT license, commit 09f6a13 of github.com/boatbomber/RetirementPlanner | `game/vendor/RETIRE-ENGINE-LICENSE.txt` | `game/vendor/retire-engine.js` |
| Number of runs and seed | 1,000 runs. Seed 20261123, so the same plan gives the same answer | SLAM rule | `RUNS`, `SEED` in `app/js/math/retire/retireplan.js` |
| Inflation | Fixed at 2% | `SIM.inflation` | `scenarioOf` in `retireplan.js` |
| Market returns | The engine's own defaults, as returns after inflation: the engine adds the 2% on top. US large companies: mean 5.5% a year, spread 18.5%. US small companies: 6.5%, 22%. Developed markets abroad: 6.5%, 19%. US bonds: 1.75%, 6.5%. Inflation-protected bonds: 1.8%, 5% | The engine's `DEFAULT_CMA`. SLAM did not choose these numbers | `E.defaults` |
| Mix | Stocks: 70% US large, 15% US small, 15% abroad. The rest: 85% bonds, 15% inflation-protected bonds. Default 75% stocks | SLAM rule | `mixOf` in `app/js/math/retire/retireways.js` |
| Target in the solver | 90 of 100 | SLAM rule | `TARGET` |

### 3.9 Next year: the 2027 figures in the data

Source file: `data/reference-2026.json`, the blocks `rules2027` and `limits2027`. The app reads a copy, `app/js/math/core/ref2027.js`, and lays it over the 2026 rules for next year in the tax view (`app/js/math/tax/taxrules.js`). Eli gave the first figures with their sources on 2026-12-26. The same day the IRS documents were opened on irs.gov from the build machine and every figure below was read off them; none of Eli's figures differed. One figure could not be checked: ssa.gov would not open, so the earnings limit is Eli's figure, and the tax view shows it with the tag "not confirmed yet". The 2026 rows above stay as they are, and this year's tax is worked out from them alone.

| Assumption | Value | Source | Date | Where in code |
|---|---|---|---|---|
| Standard deduction, 2027 | $16,600 single. $33,200 joint. $24,925 head of household | IRS Rev. Proc. 2026-35 (irs.gov/pub/irs-drop/rp-26-35.pdf; IR-2026-133, Nov. 5, 2026) | Read 2026-12-26 | `rules2027.standardDeduction` |
| Brackets, single, 2027 | 10% from $0. 12% from $12,800. 22% from $52,025. 24% from $109,125. 32% from $208,325. 35% from $264,550. 37% from $661,375 | IRS Rev. Proc. 2026-35 (irs.gov/pub/irs-drop/rp-26-35.pdf; IR-2026-133, Nov. 5, 2026) | Read 2026-12-26 | `rules2027.brackets.single` |
| Brackets, married filing jointly, 2027 | 12% from $25,600. 22% from $104,050. 24% from $218,250. 32% from $416,650. 35% from $529,100. 37% from $793,650 | IRS Rev. Proc. 2026-35 (irs.gov/pub/irs-drop/rp-26-35.pdf; IR-2026-133, Nov. 5, 2026) | Read 2026-12-26 | `rules2027.brackets.joint` |
| Brackets, head of household, 2027 | 12% from $18,250. 22% from $69,650. 24% from $109,100. 32% from $208,300. 35% from $264,550. 37% from $661,350 | IRS Rev. Proc. 2026-35 (irs.gov/pub/irs-drop/rp-26-35.pdf; IR-2026-133, Nov. 5, 2026) | Read 2026-12-26 | `rules2027.brackets.head` |
| Extra deduction at 65 or blind, 2027 | $2,100 unmarried. $1,700 each spouse | IRS Rev. Proc. 2026-35 (irs.gov/pub/irs-drop/rp-26-35.pdf; IR-2026-133, Nov. 5, 2026) | Read 2026-12-26 | `rules2027.seniorExtra` |
| Standard deduction of a dependent, 2027 | The larger of $1,400 and earned income plus $500 | IRS Rev. Proc. 2026-35 (irs.gov/pub/irs-drop/rp-26-35.pdf; IR-2026-133, Nov. 5, 2026) | Read 2026-12-26 | `rules2027.dependentStandard` |
| Child Tax Credit, 2027 | $2,300 a child. Up to $1,800 paid back | IRS Rev. Proc. 2026-35 (irs.gov/pub/irs-drop/rp-26-35.pdf; IR-2026-133, Nov. 5, 2026) | Read 2026-12-26 | `rules2027.ctc` |
| Earned income credit, 2027 | The most: $685 with no child, $4,573 with one, $7,552 with two, $8,496 with three or more. Ends at $20,164, $53,277, $60,519, $65,002 of income ($27,684, $60,787, $68,029, $72,512 joint) | IRS Rev. Proc. 2026-35 (irs.gov/pub/irs-drop/rp-26-35.pdf; IR-2026-133, Nov. 5, 2026) | Read 2026-12-26 | `rules2027.eitc.rows` |
| Long-term gains, 2027 | 0% up to $51,050 single, $102,100 joint, $68,350 head of household. 15% up to $563,200, $633,600, $598,400 | IRS Rev. Proc. 2026-35 (irs.gov/pub/irs-drop/rp-26-35.pdf; IR-2026-133, Nov. 5, 2026) | Read 2026-12-26 | `rules2027.capitalGains` |
| Student loan interest, 2027 | Up to $2,500. Fades from $90,000 to $105,000 ($180,000 to $210,000 joint) | IRS Rev. Proc. 2026-35 (irs.gov/pub/irs-drop/rp-26-35.pdf; IR-2026-133, Nov. 5, 2026) | Read 2026-12-26 | `rules2027.loanInterest` |
| Business income deduction, 2027: counted in full up to | $208,300 of taxable income. $416,600 joint | IRS Rev. Proc. 2026-35 (irs.gov/pub/irs-drop/rp-26-35.pdf; IR-2026-133, Nov. 5, 2026) | Read 2026-12-26 | `rules2027.qbiFullUnder` |
| Saver's credit, 2027: 50%, 20%, 10% up to | $25,000, $27,000, $41,500 single. $37,500, $40,500, $62,250 head of household. $50,000, $54,000, $83,000 joint. From 2027 for ABLE contributions only (see below) | IRS Notice 2026-66 (irs.gov/pub/irs-drop/n-26-66.pdf; IR-2026-136, Nov. 12, 2026), with its footnote 2 | Read 2026-12-26 | `rules2027.saversCredit` |
| Saver's Match, from 2027 | Up to 50% of the first $2,000 put in, at most $1,000 a person a year, paid into the retirement account. Named in the tax view, no amount worked out | IRS news release IR-2026-148, Dec. 3, 2026 (irs.gov/newsroom/irs-reminder-savers-match-begins-in-2027) | Read 2026-12-26 | `rules2027.saversMatch` |
| Traditional IRA deduction with a plan at work, 2027 | Fades from $83,000 to $93,000 single or head of household. $133,000 to $153,000 joint | IRS Notice 2026-66 (irs.gov/pub/irs-drop/n-26-66.pdf; IR-2026-136, Nov. 12, 2026) | Read 2026-12-26 | `rules2027.iraDeduction` |
| 401(k) limit, 2027 | $25,500, plus $8,500 at 50, or $11,750 at 60 to 63 | IRS Notice 2026-66 (irs.gov/pub/irs-drop/n-26-66.pdf; IR-2026-136, Nov. 12, 2026) | 2026-12-19, read 2026-12-26 | `limits2027` |
| IRA limit, 2027 | $7,500, plus $1,100 at 50 | IRS Notice 2026-66 (irs.gov/pub/irs-drop/n-26-66.pdf; IR-2026-136, Nov. 12, 2026) | 2026-12-19, read 2026-12-26 | `limits2027` |
| Roth IRA income range, 2027 | $158,000 to $173,000 single or head of household. $250,000 to $260,000 joint | IRS Notice 2026-66 (irs.gov/pub/irs-drop/n-26-66.pdf; IR-2026-136, Nov. 12, 2026) | 2026-12-19, read 2026-12-26 | `limits2027` |
| HSA limit, 2027 | $4,500 for one person. $9,000 for a family. $1,000 more at 55 | IRS Rev. Proc. 2026-24 (irs.gov/pub/irs-drop/rp-26-24.pdf, May 29, 2026) | Read 2026-12-26 | `benefits.hsa` |
| Tax taken from pay, 2027: Worksheet 1A line 1g | $12,900 joint. $8,600 otherwise | IRS Publication 15-T (2027), Dec. 2, 2026 (irs.gov/pub/irs-pdf/p15t.pdf) | Read 2026-12-26 | `rules2027.withholding` |
| Social Security pay limit, 2027 | $192,300, for each person | Checked against IRS Publication 15 (2027), Dec. 8, 2026 (irs.gov/pub/irs-pdf/p15.pdf). Eli gave the same figure from the SSA 2027 fact sheet | Read 2026-12-26 | `rules2027.socialSecurityWageBase` |
| Limit on pay while a benefit has started early, 2027 | $25,560 | Eli's figure, 2026-12-26 (SSA 2027 fact sheet); ssa.gov would not open from here, not checked against the SSA page | 2026-12-26 | `rules2027.earningsTestExempt` |

A rule that changes in 2027: the saver's credit. Footnote 2 of Notice 2026-66: for tax years that begin after December 31, 2026, Saver's Match contributions (section 6433) take the place of the saver's credit (section 25B) for money put in retirement plans and IRAs, and the credit stays for ABLE accounts only. So next year's tax view gives no saver's credit on 401(k) or IRA money. In its place it shows one row, "Saver's Match", with no dollar amount: IR-2026-148 gives the 50% and the $2,000, but the income lines of the match were not on a page that was opened, so the app does not work the amount out. This year (2026) is unchanged.

The tax taken from each paycheck next year runs the same rule as this year (4.3) on the 2027 standard deduction and brackets. No table is copied in. A test checks the rule against all 48 rows of the six 2027 tables of Publication 15-T, and against the 24 Step 2 rows of the 2026 edition, to the cent.

No 2027 figure is in the data for these, so next year's tax view keeps the 2026 number and marks the row "2026 rule":

- The limit on the state and local tax deduction ($40,400).
- The care credit and the education credits.
- New York's deduction and credits, New York City's tax, and the one flat rate for any other state. (New York State's rates are the 2027 ones, 3.3.)
- The poverty lines and income shares of the premium credit.
- Medicare Part B ($202.90 a month).
- Every other line and limit not in the table above.

Left out: married filing separately. The 2027 documents give it its own brackets and ranges, but the app has no such filing status.

## 4. Methods

Each method is in one math file. Each number on a screen has a "Show the math" line, which the code calls `how`. A missing input gives no number, never a made-up one.

### 4.1 Take-home and left over

File: `app/js/math/core/picture.js`.

- The app asks for take-home pay: the amount that lands in the bank. It does not work take-home out from gross pay.
- Take-home a month = one paycheck x paychecks a month (52/12 for weekly, 26/12 for every two weeks, 2 for twice a month).
- Spending a month = the five groups added: home, food, getting around, bills, fun. Yearly costs are added as 1/12.
- Left over = take-home - spending - debt minimums.
- A mortgage payment is in home spending, so it is not counted again as a minimum.

### 4.2 Tax for the year

Files: `app/js/math/tax/tax.js`, `app/js/math/tax/statetax.js`.

- Gross pay is the person's answer. If there is none, the app finds the gross pay that leaves the take-home they gave. The screen marks it as an estimate.
- AGI = gross pay - lines taken before tax - student loan interest - half of self-employment tax + the taxed part of Social Security.
- Deduction = the larger of the standard deduction and the itemized list (state and local tax up to the limit, mortgage interest, giving over 0.5% of AGI).
- Tax = taxable income through the brackets. Then the credits: care, education, saver's, child, earned income.
- Social Security and Medicare tax are worked out apart, for each person.
- State tax: New York State and City by their own brackets and rules. Any other state: (income - the federal standard deduction) x one rate the person gives.

### 4.3 The paycheck rebuild and the W-2 projection

File: `app/js/math/tax/paycheck.js`. Rules: `app/data/payroll-2026.json`.

- Taxed pay = gross pay - the lines that lower income tax.
- Federal tax for one paycheck follows IRS Publication 15-T, Worksheet 1A: ((taxed pay x paychecks a year + Step 4(a) - Step 4(b) - standard deduction) through the brackets - Step 3) / paychecks + Step 4(c).
- With the Step 2 box ticked, the standard deduction and every bracket edge are halved. Where half an edge ends in 50 cents, Publication 15-T prints the next whole dollar (2026, single: $108,937.50 is printed $108,938) and keeps the amount of the exact edge. Payroll systems run on the printed table, so the app rounds the edge up the same way. Against the exact halves this moves a year's withholding by at most 18 cents, and only for a single filer with Step 2 ticked and $108,938 to $328,350 of yearly pay in 2026. Source: IRS Publication 15-T, 2026 and 2027 editions, the Percentage Method Tables for Automated Payroll Systems.
- Social Security = 6.2% of pay that payroll tax reaches, until the year's limit. Medicare = 1.45%, plus 0.9% over $200,000.
- State and city income tax for one paycheck = a year of this pay through the state's brackets / paychecks. This line is an estimate: payroll tables differ a little from the tax.
- The app compares its stub with the real one. It flags a line that is off by more than $5 and gives a likely reason.
- The year: W-2 box 1 = taxed pay x paychecks. Boxes 3 and 5 = pay that payroll tax reaches. Refund or amount owed = the year's tax after credits - what the paychecks hold back.

### 4.4 The tax view in Form 1040 order

File: `app/js/math/tax/taxview.js`.

- It holds no tax rule. Every amount comes from the function in 4.2.
- It lays the year out by the lines of Form 1040: wages (1a), adjustments (10), AGI (11), deduction (12), taxable income (15), tax (16), credits (19, 20, 27), total tax (24), tax taken from pay (25), refund (34) or amount owed (37).
- It also shows the rate on the next dollar (the marginal rate), federal tax as a share of AGI, and the room left in the bracket.
- "Next year" uses the 2027 figures that are in the data (3.9), a full year of today's pay, and everyone one year older. A rule with no 2027 figure keeps its 2026 number. The screen lists the numbers next year runs on, each marked "2027" or "2026 rule". The marginal rate, the effective rate and the room left in the bracket use the 2027 bracket starts (single and joint).
- The screen shows the list of what it does not count (section 7).

### 4.5 The FI number

Files: `app/js/math/retire/retire.js`, `app/js/math/retire/after.js`.

- Everyday part = a year of spending once work is optional / the withdrawal rate. At 4% this is 25 times yearly spending.
- Health part, from 65: a year of Medicare costs for each person / the withdrawal rate. It is marked down by the plan's return for each year until 65.
- Health part, before 65: the benchmark plan's price from the month work stops until Medicare. Each later year is marked down the same way.
- Income for life comes off: a year of it / the withdrawal rate, marked down for the years until it starts. For a person still working, only a Social Security benefit they typed from their statement counts here. An estimate does not.
- FI number = everyday part + health part - income for life. It is in today's dollars.

### 4.6 The age work becomes optional

Files: `app/js/math/plan/forecast.js`, `app/js/math/retire/retire.js`.

- The forecast goes month by month. Each month the invested money grows by (1 + return)^(1/12), then that month's money goes in.
- The left-over money follows one order: the checking buffer, little e, heavy debt, big e, then investing. A payment freed by a debt that is gone joins in.
- The age work becomes optional is the first month in which the invested money covers the FI number for stopping in that month.
- This assumes that every left-over dollar follows the plan from today.
- "Today's pace" is a second, slower figure. It counts only what already goes to retirement accounts each month, plus any match.

### 4.7 Debt payoff date

File: `app/js/math/core/debt.js`. The plan is `debtPlan` in `app/js/math/today/moves.js`.

- Each month: interest = balance x rate / 12. Then each debt gets its own payment.
- The extra money (the left over) goes to the heavy debt with the highest rate first. It starts after the buffer and little e are full.
- When a debt is gone, its payment joins the extra.
- A 0% offer keeps its own rate until it ends. It is put in line by the rate that comes after.
- The payoff date is the month the last balance reaches $0. The run stops at 70 years.

### 4.8 Social Security estimate

File: `app/js/math/retire/social.js`. The rules are in `app/js/math/shared/socialsecurity.js`.

- If the person gives the benefit from their statement, the app uses it.
- If not: today's pay for every year from age 22 to the stop age, the best 35 years averaged (short careers count zeros), through the three-step formula in 3.4.
- The start age changes it: 70% of the full benefit at 62, 100% at 67, 124% at 70, for a person born in 1960 or later.
- A couple: a spouse's top-up, and what one keeps when the other dies.
- Three choices: as promised, 83% from 2034, or none.
- The app does not count Social Security in the tests in 4.9 and 4.10 until filing status and state are answered.

### 4.9 The history replay: "lasted in N of M stretches"

File: `app/js/math/retire/later.js`. Data: `app/data/history.json`.

- Start with the FI number at the age the plan gets there.
- Each year: take out what the plan needs, then grow what is left by that year's real return of the mix (75% stocks by default).
- What the plan needs each year = everyday spending (easing with age) + health costs + tax on what comes out - Social Security - part-time pay.
- The app runs this once for every starting year in the history that has enough years after it. M is the count of those stretches. N is the count in which money was left at 95.
- Returns are after inflation. Fees are not counted. The screen says: "The past is not a promise."

### 4.10 Random markets: "X of 100 work"

File: `app/js/math/retire/retireplan.js`. It is the one adapter to the MIT-licensed retirement engine of Zack Williams in `game/vendor`.

- The adapter turns the plan into the engine's scenario. The engine runs 1,000 random markets with a fixed seed. X = the share of runs in which the money lasted to 95, as a count out of 100.
- **The market assumptions are the engine's own defaults (3.8). They differ from SLAM's 7% after inflation.** The engine's mean for US large companies is 5.5% a year after inflation, and an average year has a spread around it (18.5%), so money left alone grows more slowly than that mean. Checked on 2026-12-27: with inflation set to 0%, 2% and 5%, the money in today's dollars is nearly the same, so the 5.5% is not reduced by inflation. (An earlier copy of this page said "before inflation". That was wrong.)
- Inflation is fixed at 2%, so every result can be turned back into today's dollars.
- This test starts where the replay in 4.9 starts: the same amount at the same stop age (for someone retired, what is invested today). The count from today, with the years of saving until the stop age made up too, is one tap below it. The two tests can still differ, because these markets grow less in an average year than history did (see section 5).
- On a fixed return, a test pins the engine and the replay to agree within 1% at every age (`app/test/retireplan.test.js`).
- The engine taxes Roth withdrawals over the amount put in. The adapter switches this off for a stop age of 60 or later.

### 4.11 Net worth and the emergency fund targets

File: `app/js/math/core/picture.js`.

- Net worth = cash + retirement accounts + other investments + home value - what is owed + (a business's cash - what the business owes).
- Little e = $1,000, or the highest insurance deductible if that is smaller.
- Big e = (age / 5) months x (spending + debt minimums) a month. At 30 that is 6 months. At 60 it is 12 months.
- Cushion = cash that can be reached this week / (spending + debt minimums). A locked account counts in net worth, not in the cushion.

## 5. Six households, worked

How to read each one.

- **Facts** come from `app/test/proof/households.js`.
- **Worked answer** is shortened from `app/test/proof/WORKED.md`. An independent agent wrote that file from public IRS, SSA and state rules. It did not read the app's math. Every step that changes a number is kept.
- **The app's answer** is what `node app/test/proof/compare.mjs` compares, run on 2026-12-26.
- **Plan numbers** come last. They are the app's own output for the same made-up household's plan in `app/test/clients.js`, with the filing status and state from the facts added. They were printed on 2026-12-26 by calling the app's functions (`retirement`, `debtPlan`, `afterWork`, `runPlan`). **No hand answer exists for the plan numbers, and no test pins them.**

### Household 1: single, one W-2 job (id `spark`)

**Facts.** Single, age 25, a state with no income tax. Wages $105,000. Paid every two weeks, gross $4,038.46. From pay before tax, a year: 401(k) $8,400, HSA $2,400, health premium $1,040. Roth 401(k) $8,400, after tax. Assets $80,000. No debts.

**Worked answer.**

1. Taxed wages (W-2 box 1) = 105,000 - (8,400 + 2,400 + 1,040) = 93,160. AGI = 93,160.
2. Taxable income = 93,160 - 16,100 = 77,060.
3. Tax = 10% x 12,400 + 12% x 38,000 + 22% x 26,660 = 1,240 + 4,560 + 5,865.20 = 11,665.20.
4. Pay for Social Security and Medicare = 105,000 - (2,400 + 1,040) = 101,560. The 401(k) does not lower it.
5. Social Security tax = 6.2% x 101,560 = 6,296.72. Medicare tax = 1.45% x 101,560 = 1,472.62.
6. One paycheck. Taxed pay = 4,038.46 - 455.39 = 3,583.07. A year: 3,583.07 x 26 = 93,159.82. Less 16,100 = 77,059.82. Through the brackets: 11,665.16. Each paycheck: 11,665.16 / 26 = 448.66.
7. Paycheck Social Security = 6.2% x 3,906.15 = 242.18. Medicare = 56.64.
8. Net pay = 4,038.46 - 455.39 - 448.66 - 242.18 - 56.64 - 323.08 (Roth) = 2,512.51.
9. Held back in the year = 26 x 448.66 = 11,665.16. Owed = 11,665.20 - 11,665.16 = 0.04.
10. Net worth = 80,000 - 0 = 80,000.

| Number | Worked answer | The app | Difference |
|---|---|---|---|
| AGI | 93,160.00 | 93,160.00 | 0 |
| Taxable income | 77,060.00 | 77,060.00 | 0 |
| Federal income tax after credits | 11,665.20 | 11,665.20 | 0 |
| Social Security tax | 6,296.72 | 6,296.72 | 0 |
| Medicare tax | 1,472.62 | 1,472.62 | 0 |
| Paycheck: federal tax | 448.66 | 448.66 | 0 |
| Paycheck: net pay | 2,512.51 | 2,512.52 | 0.01 |
| W-2 box 1 | 93,160.00 | 93,159.96 | -0.04 |
| Held back in the year | 11,665.16 | 11,665.16 | 0 |
| Refund or owed | 0.04 owed | 0.03 owed | -0.01 |
| Net worth | 80,000 | 80,000 | 0 |

All 30 numbers compared for this household agree. The cents differ because the app spreads yearly lines over 26 paychecks without rounding each one.

**Plan numbers (app only).** Take-home $5,850 a month. Spending $2,220. Left over $3,630. Big e = 25 / 5 = 5 months x $2,220 = $11,100. FI number = $26,640 a year / 4% = $666,000, plus $157,941 for health = $823,941. With every left-over dollar invested, the forecast reaches it at age 33. At today's pace ($1,750 a month to retirement accounts) it is age 42. Replay from 33 to 95: money lasted in 71 of 91 stretches. Random markets: 37 of 100 work.

### Household 2: couple with two children (id `couple-kids`)

**Facts.** Married filing jointly, ages 38 and 36, New York State outside the city. Wages $122,000 and $76,000. First person, before tax: 401(k) $7,200, health $5,200, dental $520, FSA $2,600. Spouse: 401(k) $3,000. W-4: Step 2 box ticked, Step 3 $4,400. Two children under 17. Child care $9,000 for one child. Mortgage interest $20,100. Property tax $9,800. Giving $1,500. Assets $702,500. Debts $369,500.

**Worked answer.**

1. Taxed wages = (122,000 - 15,520) + (76,000 - 3,000) = 106,480 + 73,000 = 179,480. AGI = 179,480.
2. New York first, because the state tax is a federal deduction. New York itemized list = 20,100 + 9,800 + 1,500 = 31,400. It is more than the New York standard deduction of 16,050.
3. New York taxable income = 179,480 - 31,400 - 2 x 1,000 (dependents) = 146,080.
4. New York tax by the brackets = 7,555.82. Income is over 107,650, so the lower rates are taken back in full: 5.4% x 146,080 = 7,888.32.
5. Empire State child credit: 2 x 500 = 1,000, less 70 x 16.50 = 1,155. Credit = 0. New York care credit = 20% x 810 = 162. New York tax after credits = 7,726.32.
6. Federal itemized list = mortgage interest 20,100 + taxes (9,800 + 7,726.32 = 17,526.32, under the 40,400 limit) + giving (1,500 - 0.5% x 179,480 = 602.60) = 38,228.92. It is more than 32,200.
7. Taxable income = 179,480 - 38,228.92 = 141,251.08.
8. Tax = 10% x 24,800 + 12% x 76,000 + 22% x 40,451.08 = 20,499.24.
9. Care credit: 3,000 counts for one child. Rate 27% at this income. Credit = 810.
10. Child Tax Credit = 2 x 2,200 = 4,400. Federal income tax after credits = 20,499.24 - 810 - 4,400 = 15,289.24.
11. Social Security tax = 6.2% x 113,680 + 6.2% x 76,000 = 11,760.16. Medicare tax = 1.45% x 189,680 = 2,750.36.
12. One paycheck (first person). Taxed pay = 4,692.31 - 596.92 = 4,095.39. A year = 106,480.14. Step 2 box: the first 16,100 at 0%, then brackets half as wide as the joint ones: 14,595.63. Each paycheck: 14,595.63 / 26 - 4,400 / 26 = 561.37 - 169.23 = 392.14.
13. New York disability = 1.20. Paid Family Leave = 0.432% x 4,692.31 = 20.27. Net pay before state income tax = 3,347.30.
14. Net worth = 702,500 - 369,500 = 333,000.

| Number | Worked answer | The app | Difference |
|---|---|---|---|
| AGI | 179,480.00 | 179,480.00 | 0 |
| Taxable income | 141,251.08 | 141,251.08 | 0 |
| Tax before credits | 20,499.24 | 20,499.24 | 0 |
| Child credits | 4,400.00 | 4,400.00 | 0 |
| Care credit | 810.00 | 810.00 | 0 |
| Federal income tax after credits | 15,289.24 | 15,289.24 | 0 |
| Social Security tax | 11,760.16 | 11,760.16 | 0 |
| Medicare tax | 2,750.36 | 2,750.36 | 0 |
| New York State tax | 7,726.32 | 7,726.32 | 0 |
| Paycheck: federal tax | 392.14 | 392.14 | 0 |
| Paycheck: net before state income tax | 3,347.30 | 3,347.30 | 0 |
| Net worth | 333,000 | 333,000 | 0 |

All 25 numbers compared agree. The spouse's paycheck is not in the facts, so no refund figure is compared. On the first run the app had three of these wrong (section 6, rows 1, 4 and 7).

**Plan numbers (app only).** Take-home $11,917 a month for the two. Spending $7,400. Car loan minimum $290. Left over $4,227. Big e = 38 / 5 = 7.6 months x $7,690 = $58,444. FI number = $88,800 a year / 4% = $2,220,000, plus about $346,000 for health = $2,565,682. The forecast reaches it at age 55. At today's pace it is age 67 to 68. Replay from 55: lasted in 113 of 113 stretches. Random markets: 53 of 100 work.

### Household 3: heavy card debt (id `cards`)

**Facts.** Single, age 28, New York City. Wages $78,000. Paid every two weeks, gross $3,000. Health premium $1,560 a year, before tax. Student loan interest $1,155. Assets $2,700. Debts $30,700: two cards ($7,400 at 26%, $2,300 at 29%) and a student loan ($21,000 at 5.5%).

**Worked answer.**

1. Taxed wages = 78,000 - 1,560 = 76,440.
2. AGI = 76,440 - 1,155 (student loan interest, under the 85,000 line) = 75,285.
3. Taxable income = 75,285 - 16,100 = 59,185.
4. Tax = 10% x 12,400 + 12% x 38,000 + 22% x 8,785 = 7,732.70.
5. Social Security tax = 6.2% x 76,440 = 4,739.28. Medicare tax = 1.45% x 76,440 = 1,108.38.
6. New York taxable income = 75,285 - 8,000 = 67,285. State tax by the brackets = 3,468.39.
7. City tax by the brackets = 2,483.14. School tax credits = 147.05 + 63.00 = 210.05. City tax = 2,273.09.
8. One paycheck. Taxed pay = 3,000 - 60 = 2,940. A year = 76,440. Less 16,100 = 60,340. Through the brackets: 7,986.80. Each paycheck: 307.18.
9. Paycheck Social Security 182.28. Medicare 42.63. New York disability 1.20. Paid Family Leave 12.96. Net pay before state income tax = 2,393.75.
10. Held back in the year = 26 x 307.18 = 7,986.68. Refund = 7,986.68 - 7,732.70 = 253.98.
11. Net worth = 2,700 - 30,700 = -28,000.

| Number | Worked answer | The app | Difference |
|---|---|---|---|
| AGI | 75,285.00 | 75,285.00 | 0 |
| Federal income tax after credits | 7,732.70 | 7,732.70 | 0 |
| New York State tax | 3,468.39 | 3,468.39 | 0 |
| New York City tax | 2,273.09 | 2,273.09 | 0 |
| Paycheck: federal tax | 307.18 | 307.18 | 0 |
| Paycheck: net before state income tax | 2,393.75 | 2,393.75 | 0 |
| Refund | 253.98 | 253.98 | 0 |
| Net worth | -28,000 | -28,000 | 0 |

All 30 numbers compared agree. On the first run the app's city tax was too high: it left out the school tax credits (section 6, row 3).

**Plan numbers (app only).** Take-home $4,658 a month. Spending $3,540. Minimums $544 (cards $234 and $79 by the formula in 3.1, student loan $231). Left over $574. Both cards are heavy debt (over 8%). The student loan is not. Payoff with the $574 going to the highest rate first: the 29% card is gone in month 4, the 26% card in month 13, the student loan in month 118 at its own payment. Interest in all: about $7,737. Big e = 28 / 5 = 5.6 months x $4,084 = $22,870. FI number $1,223,938. The forecast reaches it at age 61. At today's pace there is no date, because nothing goes to retirement accounts yet. Replay from 61: lasted in 119 of 119 stretches. Random markets: 53 of 100 work.

### Household 4: near retirement (id `near-retired`)

**Facts.** Single, age 61, born 1965, New York State outside the city. Wages $112,000. Before tax: 401(k) $14,400, health $2,600. Mortgage interest $2,170. Property tax $7,400. Social Security statement: $2,700 a month at full retirement age. Assets $1,010,000. Debts $62,000.

**Worked answer.**

1. Taxed wages = 112,000 - 17,000 = 95,000. AGI = 95,000.
2. New York itemized list = 2,170 + 7,400 = 9,570. It is more than 8,000. New York taxable income = 85,430. State tax by the brackets = 4,472.12.
3. Federal itemized list = 2,170 + (7,400 + 4,472.12) = 14,042.12. The standard deduction of 16,100 is larger.
4. Taxable income = 95,000 - 16,100 = 78,900.
5. Tax = 10% x 12,400 + 12% x 38,000 + 22% x 28,500 = 12,070.00.
6. Social Security tax = 6.2% x 109,400 = 6,782.80. Medicare tax = 1.45% x 109,400 = 1,586.30.
7. One paycheck. Taxed pay = 4,307.69 - 653.85 = 3,653.84. Federal tax each paycheck = 464.23. Net pay before state income tax = 2,847.91.
8. Held back in the year = 12,069.98. Owed = 12,070.00 - 12,069.98 = 0.02.
9. Social Security. Start at 62: 60 months early. 36 months x 5/9 of 1% = 20%. 24 months x 5/12 of 1% = 10%. 2,700 x 70% = 1,890 a month.
10. Start at 67: 2,700. Start at 70: 36 months late x 2/3 of 1% = 24%. 2,700 x 124% = 3,348.
11. Net worth = 1,010,000 - 62,000 = 948,000.

| Number | Worked answer | The app | Difference |
|---|---|---|---|
| AGI | 95,000.00 | 95,000.00 | 0 |
| Taxable income | 78,900.00 | 78,900.00 | 0 |
| Federal income tax after credits | 12,070.00 | 12,070.00 | 0 |
| New York State tax | 4,472.12 | 4,472.12 | 0 |
| Paycheck: federal tax | 464.23 | 464.23 | 0 |
| Refund or owed | 0.02 owed | 0.01 owed | -0.01 |
| Social Security at 62, a month | 1,890 | 1,890 | 0 |
| Social Security at 67 | 2,700 | 2,700 | 0 |
| Social Security at 70 | 3,348 | 3,348 | 0 |
| Net worth | 948,000 | 948,000 | 0 |

All 33 numbers compared agree. On the first run the app's New York tax was too high: it did not use New York's own itemized list (section 6, row 6).

**Plan numbers (app only).** Take-home $6,283 a month. Spending $3,300. Left over $2,983. Big e = 61 / 5 = 12.2 months x $3,300 = $40,260. FI number: $39,600 a year / 4% = $990,000 for everyday life, plus about $161,000 for health, less about $561,000 covered by the typed Social Security benefit = $589,971. Invested today: $540,000. The forecast reaches the number at age 61 to 62. Replay from 62: lasted in 120 of 120 stretches. Random markets: 99 of 100 work. Without filing status and state, the app does not count Social Security in these two tests, and the counts are much lower: 42 of 120 and 11 of 100.

### Household 5: already retired (id `retired`)

**Facts.** Single, age 78, born 1948, a state with no income tax. Social Security $25,200 a year. Takes $18,000 a year from a traditional IRA. The IRA held $265,000 at the end of 2025. Assets $694,000. No debts.

**Worked answer.**

1. IRA withdrawals: 18,000, all taxed.
2. Social Security: other income 18,000 + half of benefits 12,600 = 30,600. This is between the lines of 25,000 and 34,000. Taxed part = 50% x (30,600 - 25,000) = 2,800.
3. AGI = 18,000 + 2,800 = 20,800.
4. Standard deduction = 16,100 + 2,050 (age 65) = 18,150. Added deduction at 65 = 6,000.
5. Taxable income = 20,800 - 18,150 - 6,000, not below 0 = 0. Tax = 0.
6. Required withdrawal for 2026 = 265,000 / 22.0 (the factor at 78) = 12,045.45. The 18,000 taken covers it.
7. Net worth = 694,000.

| Number | Worked answer | The app | Difference |
|---|---|---|---|
| Taxed part of Social Security | 2,800.00 | 2,800.00 | 0 |
| AGI | 20,800.00 | 20,800.00 | 0 |
| Taxable income | 0.00 | 0.00 | 0 |
| Federal income tax | 0.00 | 0.00 | 0 |
| Required withdrawal | 12,045.45 | 12,045.45 | 0 |
| Net worth | 694,000 | 694,000 | 0 |

All 19 numbers compared agree.

**Plan numbers (app only).** Coming in: $2,100 a month. Spending $2,500. Left over: -$400 a month, which comes from savings. FI number: $30,000 a year / 4% = $750,000, plus $153,867 for Medicare costs, less $630,000 covered by what comes in now ($25,200 a year / 4%) = $273,867. Invested: $260,000 in the IRA. Replay from 79: lasted in 137 of 137 stretches. Random markets: 100 of 100 work.

One thing to check here. In the replay, the Social Security counted for this household is $19,229 a year. That is an estimate from pay, and the "pay" is worked back from the $2,100 a month that comes in. The household's real benefit is $25,200 a year. So the replay counts less income than the household has. This is listed as a question in section 7.

### Household 6: lives in one state, works in another (id `two-states`)

**Facts.** Single, age 36. Lives in New Jersey. Works every day in New York State, outside the city. Wages $104,000. Before tax: 401(k) $4,800, health $1,560. Assets $68,800. Debts $17,500.

**Worked answer.**

1. Taxed wages = 104,000 - 6,360 = 97,640. AGI = 97,640.
2. Taxable income = 97,640 - 16,100 = 81,540.
3. Tax = 10% x 12,400 + 12% x 38,000 + 22% x 31,140 = 12,650.80.
4. Social Security tax = 6.2% x 102,440 = 6,351.28. Medicare tax = 1,485.38.
5. New York taxes a nonresident on New York wages. All wages are earned there. New York taxable income = 97,640 - 8,000 = 89,640. Tax by the brackets = 4,720.51.
6. New Jersey taxes a resident on all wages. New Jersey wages = 104,000 - 4,800 = 99,200 (New Jersey taxes the health premium). Less the 1,000 exemption = 98,200. New Jersey tax = 4,129.09.
7. New Jersey credit for tax paid to New York = 4,129.09 x (97,640 / 99,200) = 4,064.16.
8. New Jersey tax after the credit = 4,129.09 - 4,064.16 = 64.93.
9. State tax for the two states = 4,720.51 + 64.93 = 4,785.44.
10. One paycheck. Federal tax = 486.57. New York disability 1.20. Paid Family Leave 17.28. Net pay before state income tax = 2,948.92.
11. Net worth = 68,800 - 17,500 = 51,300.

| Number | Worked answer | The app | Difference |
|---|---|---|---|
| AGI | 97,640.00 | 97,640.00 | 0 |
| Federal income tax after credits | 12,650.80 | 12,650.80 | 0 |
| Social Security tax | 6,351.28 | 6,351.28 | 0 |
| **State tax, the two states** | **4,785.44** | **4,720.51** | **-64.93** |
| Paycheck: federal tax | 486.57 | 486.57 | 0 |
| Paycheck: net before state income tax | 2,948.92 | 2,948.92 | 0 |
| Net worth | 51,300 | 51,300 | 0 |

29 of the 30 numbers compared agree. One differs, and it stays: the app has one state. It works out the New York tax. It does not work out the home state's tax or its credit ($64.93 here). This is known limit C in section 6.

**Plan numbers (app only).** Take-home $6,392 a month. Spending $3,980. Car loan minimum $350. Left over $2,062. The car loan (7.4%) is not heavy debt, so it is paid at its own payment: gone in month 60, with about $3,488 of interest. Big e = 36 / 5 = 7.2 months x $4,330 = $31,176. FI number $1,366,991. The forecast reaches it at age 54. At today's pace ($600 a month) it is age 69. Replay from 54: lasted in 112 of 112 stretches. Random markets: 54 of 100 work.

### What the six show

- On tax, paychecks, W-2 boxes, net worth, Social Security start ages and the required withdrawal, the app and the hand answers agree, with one known difference.
- The replay and the random markets can give different counts for the same plan. The two now start from the same amount at the same age, so the reason that is left is in 4.10: the engine's lower market returns. The count for Household 2 on this page (53 of 100) was worked out when the random markets still started from today.
- The FI number is 25 times spending plus health, less income for life. Reaching it is not the same as a count of 90 of 100 in random markets. A planner may want to say which figure a client should lean on.

## 6. Proof summary and mismatch log

**What the proof is.** 24 made-up households. For each, an independent agent worked out the answers by hand from public IRS, SSA, New York and New Jersey rules (`app/test/proof/WORKED.md`, `app/test/proof/expected.js`). It did not read the app's math. A test gives the same facts to the app and compares each number (`app/test/proof.test.js`).

**The count today** (`node app/test/proof/compare.mjs`, run 2026-12-26):

> 630 numbers compared, 626 agree, 4 differ

On the first run, 597 agreed and 33 differed.

**What the proof covers.** AGI, taxable income, tax, each credit, Social Security and Medicare tax, state and city tax, the marginal rate, one paycheck line by line, W-2 boxes 1, 3 and 5, tax held back, refund or owed, net worth, Social Security at 62, 67 and 70, and the required withdrawal.

**What the proof does not cover.** The FI number, the age work becomes optional, the debt payoff date, the replay, the random markets, and the emergency fund targets. Other tests in the repo check those against the older SLAM web app and against fixed cases. No independent hand answer exists for them.

**What agreement does not show.** `WORKED.md` marks many of its own figures "from memory, not confirmed", because the IRS and New York sites could not be opened. The app's figures have the same weakness (section 3). So both sides can agree on a figure that is wrong at its source. The proof shows that the arithmetic and the order of the steps match. It does not confirm the 2026 figures.

### What the app had wrong, now fixed

| # | Households | What differed | What was done |
|---|---|---|---|
| 1 | couple-kids, high-income | Social Security tax for a couple. The app took 6.2% of the first $184,500 of the two pays added together. The limit is for each person | Fixed in `tax.js` |
| 2 | high-income | Federal tax from a paycheck, W-4 Step 2 box ticked, married: off by $40.87 a paycheck. The app used the single table for a couple | Fixed in `paycheck.js` |
| 3 | cards, home-buyer, freelancer, negative, high-spender, job-change | New York City tax too high by $140 to $440. The app left out the city school tax credits | Fixed in `statetax.js` |
| 4 | home-buyer, high-spender, three-adults, high-income | New York State tax too low at higher income. Over $107,650 New York takes back the lower rates | Fixed. On Dec 27 2026 each higher bracket got its own step, as the form's worksheets have it |
| 5 | family-home, freelancer | New York tax too high for the self-employed. The app did not take half of the self-employment tax off New York income | Fixed |
| 6 | near-retired, three-adults | New York tax too high for a home owner. New York has its own itemized list | Fixed |
| 7 | couple-kids, single-parent | New York tax too high for families. The app left out the $1,000 for each dependent, the Empire State child credit and the New York child care credit | Fixed. The child credit uses $500 a child: the app does not know which children are under 4, where it is $1,000. The care credit uses 20% of the federal credit; at lower incomes New York pays more |
| 8 | student, retired-couple | New York tax wrong for a dependent student and for a pension | Fixed. The exclusion starts at 60 in the app, and it counts one exclusion, for the first person |

### What the hand side had wrong

No rule in the hand answers was found wrong. Two facts and one step of the comparison were.

| # | Household | What differed | What was done |
|---|---|---|---|
| 9 | part-time | Net worth. The facts left out $2,000 in the side business's own checking account | The fact was corrected to assets of $10,100 |
| 10 | high-spender | Net worth. The facts gave debts as $0, but the card's $4,100 balance is owed today | The fact was corrected to debts of $4,100 |
| 11 | between | One paycheck: taxed pay off by $16.67. The comparison spread the year's health premium over the wrong count of paychecks | The comparison was changed. The app was not wrong here |

No expected answer was changed to match the app.

### The 4 differences that remain

The test names each one. It fails if one of them starts to agree and the list is not updated.

| Limit | Household | Number | The app | Hand answer | Difference | Why it stays |
|---|---|---|---|---|---|---|
| A | family-home | New York State tax | 788.11 | 768.11 | 20.00 | The app does not count the New York household credit |
| B | high-income | New York State tax | 38,137.38 | 42,419.86 | -4,282.49 | New York limits itemized deductions at high income. The app applies no limit. The hand answer used the limit from memory and marked it as its least sure figure. Neither side is confirmed. This needs the 2026 Form IT-196 |
| B | high-income | New York City tax | 21,354.94 | 23,778.13 | -2,423.19 | The same limit, for the city |
| C | two-states | State tax | 4,720.51 | 4,785.44 | -64.93 | The app has one state. No second state and no credit for tax paid to it |

## 7. Known limits

**Sources.**

- Many 2026 figures were read through a web search of other sites, or written from memory. Section 3 marks them. No payroll rule in `app/data/payroll-2026.json` has been checked against its source by a person.
- New York's brackets and the take-back of the lower rates are checked against the 2026 form (read through a web search). Its other rules (the pension exclusion, the child and care credits, the school tax credits) are the 2025 form rules with the 2026 amounts.

**Tax.** The first five lines are the list the tax view shows on its screen (`LIMITS` in `app/js/math/tax/taxview.js`).

- Interest, dividends and gains from selling investments are not counted, unless the person adds them.
- No second state. New York is the only state with its own brackets. For any other state, one flat rate that the person gives stands in.
- No alternative minimum tax, and no extra tax on investment income at high pay.
- The new deductions for tips, overtime and car loan interest are not counted.
- Tax taken from pay by a partner's job is not counted, unless the person adds it.
- Next year's tax view uses the 2027 figures of 3.9 and the 2026 rule for everything else: the limit on state and local tax, the care and education credits, New York's deduction and credits, New York City's tax, the premium credit's poverty lines, Medicare Part B.
- Next year's Saver's Match is named with no amount: its income lines are not in the data.
- The 2027 earnings limit for Social Security ($25,560) is not checked against the SSA page.
- Married filing separately is not a filing status in the app, this year or next.
- The New York household credit is not counted (limit A).
- The limit on itemized deductions for very high New York income is not confirmed and not applied (limit B).
- The Empire State child credit uses $500 a child. A child under 4 gets $1,000 in the law.
- The New York pension exclusion starts at 60, not 59 and a half, and counts one person.
- The business income deduction is not counted over the income line.
- The extra deduction for blindness is not counted.
- State income tax on a paycheck is an estimate. Payroll tables differ a little from the tax.
- Medicare premium tiers by income are not counted.
- The paycheck page gives the refund or the amount owed. It does not give an amount to pay during the year to avoid a penalty.

**After work stops.**

- One return (7% after inflation) drives the FI number's markdowns and the age work becomes optional. The self-review in `MATH.md` (2026-11-06, by the build assistant) rates 7% as high for a mixed portfolio.
- The age work becomes optional assumes every left-over dollar is invested from today.
- Social Security is not counted in the replay or the random markets until filing status and state are answered. Tax on withdrawals is not counted until then either.
- A Social Security benefit that is held back for early work raises the benefit later. That raise is not counted.
- Fees are not counted in the replay.
- The market history ends in 2022.
- The random-markets engine uses its own market assumptions, not SLAM's.
- The engine taxes Roth withdrawals over the amount put in. The adapter switches this off for a stop age of 60 or later. For an earlier stop age the engine's rule stays.
- Roth conversions use one rule (up to the top of the 22% bracket). The withdrawal order is the engine's default.
- The price of health insurance before 65 is a state or US average for a benchmark plan. Six states and DC have their own age curves, which the app does not hold.
- Debt rates and minimums are typical values until the person types their own.

**Documents.**

- The document reader reads text PDFs, CSV files and photos. On a rough photo it misses about a third of the values, and marks the ones it is not sure of "Check this one" (`docs/PHOTO-PROOF.md`). It does not read 1099 forms.

**Questions this pack raised.**

1. Spending by age: the app uses 80% from 75 and 70% from 85 (`RULES.phases`). The reference file holds 85% and 75%, with a BLS source for the 85%. Which pair should the app use?
2. Household 5: for a person already retired, the replay estimates Social Security from pay worked back from the income that comes in ($19,229 a year, where the household has $25,200). Should it use the income as it is?
3. Replay and random markets give very different counts for the same plan (section 5). Which one should a screen lead with, and should the engine's market numbers be set to match SLAM's?

## 8. What the app does not do

- It does not give investment advice.
- It does not recommend products, funds, insurers or lenders.
- It does not file taxes or prepare a tax return.
- It does not write legal or estate documents.
- It does not do an insurance needs analysis. Life insurance is one rule of thumb (10 times pay).
- It does not link to bank or investment accounts. The person types numbers or brings in files.
- It does not store documents. A document is read in the browser and is not kept.
- It does not replace a planner, a tax preparer or a lawyer.
- It has not been reviewed or approved by any planner, any regulator or the IRS.

## 9. Appendix: benchmark map

This appendix is a compact copy of `docs/BENCHMARK.md` (written 2026-12-26). That file compares what six planning products take in and give back with what SLAM has. The six are RightCapital, eMoney, MoneyGuide, Holistiplan, Boldin and ProjectionLab.

**The vendor cells were not checked on vendor pages.** `docs/BENCHMARK.md` says: "The vendor sites could not be opened from this machine on 2026-12-26. ... So no cell in the six product columns was checked against a vendor's own help page in this run." Each vendor cell comes from a web search summary, from older notes of November 2026, or from memory. Treat them as likely, not confirmed. The full table with the six vendor columns is in that file. The copy below keeps four columns: area, item, SLAM status, note.

The SLAM column was filled by reading the code on branch `beta` on 2026-12-26.

Count: 108 rows. 51 "has it". 35 "has it differently". 22 "missing".

### Gaps left

Most useful first. Copied from `docs/BENCHMARK.md`.

1. **Next year's tax rules.** The tax view's next year uses the 2027 figures that are in the data (3.9) and the 2026 rule for the rest, marked row by row. There is no choice of future tax law. Still needs the income lines of the Saver's Match, the 2027 numbers of New York City and of New York's deduction and credits, the 2027 limit on state and local tax, the care and education credits and the premium credit's 2027 poverty lines.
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

### The table

| Area | Input or output | SLAM | Note |
|---|---|---|---|
| Input: household | Who is in the household (each adult, with age or birth date) | has it differently | On purpose: the plan asks for an age and whether there is a partner, not a name or a birth date. `app/data/questions.json` (`age`, `couple`, `p_age`). |
| Input: household | Children and other people who depend on the household | has it | `app/data/questions.json` (`dependents`, `kids_n`), used by `app/js/math/tax/tax.js`. |
| Input: household | The person can fill in the plan, not only the professional | has it | Alone, or with a coach on a call: `app/js/screens/people/call.js`, `app/js/screens/people/together.js`, `app/js/screens/people/invite.js`. |
| Input: household | Made-up data to start from before real numbers are in | has it differently | On purpose: typical numbers stand in, greyed, until each real answer replaces one. `app/js/math/core/rough.js`. |
| Input: household | The professional can change the intake questions | has it | The admin edits wording, order and when a question shows: `app/js/screens/people/editor.js`. |
| Input: income | Pay from a job | has it differently | On purpose: the plan asks for take-home pay, the number people know. Gross pay is worked back (`app/js/math/tax/tax.js`) or taken from the stub (`app/js/math/tax/paycheck.js`). |
| Input: income | How often pay arrives | has it | `pay_every` in `app/data/questions.json`; pay periods in `app/js/math/tax/paycheck.js`. |
| Input: income | One paycheck rebuilt from gross pay to net pay, line by line | has it | `app/js/math/tax/paycheck.js`, screen `#/paycheck`. It compares with the real stub and flags a line off by more than $5. Rules in `app/data/payroll-2026.json`. |
| Input: income | Form W-4 or other withholding settings | has it | `federalWithholding` in `app/js/math/tax/paycheck.js` (IRS Pub 15-T). |
| Input: income | Workplace plan saving as dollars, a percent of pay, or the yearly limit | has it differently | Gap: dollars only (`retire_monthly`, and the pre-tax lines of the stub in `app/js/math/tax/paycheck.js`). No percent of pay and no "up to the limit" choice. |
| Input: income | Employer match | has it differently | Gap: the plan asks whether the match is taken and for one amount (`match`, `match_amt`). It has no match formula by tiers. |
| Input: income | Income from self-employment or a business | has it | `work` answer and income sources (`app/js/math/core/income.js`); self-employment tax in `app/js/math/tax/tax.js`. |
| Input: income | Pay in company stock (options, units that vest, purchase plans) | missing | Later: `BACKLOG.md` BL.6 (vesting schedule). |
| Input: income | Rent from a property | has it differently | Gap: rent is one line under other income (`app/js/math/core/income.js`). The plan has no property costs and no rental tax lines. |
| Input: income | One-time money coming in (a windfall, an inheritance) | missing | Later: `SPEC-DRIFT.md` F210 (expected inheritance). |
| Input: taxes | Filing status | has it | `filing` in `app/data/questions.json`; `app/js/math/tax/tax.js`. |
| Input: taxes | State of residence, for state tax | has it differently | Gap: New York (state and city) by its own brackets and credits. Any other state by one rate. `app/js/math/tax/statetax.js`. |
| Input: taxes | Bring in a federal return (Form 1040) as a PDF | has it differently | On purpose: the browser reads a text PDF, nothing is uploaded, and the person confirms every value. A photo of a pay stub, a W-2 or a statement is read on the device as well (`app/js/math/docs/photoread.js`). `app/js/math/docs/docread.js`, screen `#/docs`. |
| Input: taxes | Bring in a W-2, a 1099 or a pay stub | has it differently | Gap: a pay stub and a W-2 as a text PDF or a photo, but no 1099. `app/js/math/docs/docread.js`, `app/js/math/docs/photoread.js`. |
| Input: taxes | Deductions: the standard amount or an itemized list | has it | `app/js/math/tax/tax.js` takes the larger one; `app/js/math/tax/taxview.js` shows which. `SPEC-DRIFT.md` F039 still lists this as not built. |
| Input: taxes | Choice of which future tax law to assume | missing | Gap: no choice of tax law. Next year in the tax view uses the 2027 figures that are in the data (3.9) and the 2026 rule for the rest. |
| Input: spending | Living costs as one total | has it | `spend_total`; `app/js/math/core/guess.js`. |
| Input: spending | A budget by category | has it | Five spending groups in `app/data/questions.json`; `app/js/math/today/safe.js`, `app/js/math/money/keep.js`. |
| Input: spending | Spending after work stops, set apart from spending today | has it | `ret_spend`; everyday spending by age in `app/js/math/retire/after.js`. |
| Input: spending | Health care and Medicare costs | has it | Own cover, then Medicare premiums and out-of-pocket costs, each person: `app/js/math/retire/after.js`. |
| Input: spending | Cost of long-term care | has it | A what-if late in life: `app/js/math/retire/after.js`, `app/js/screens/plan/later.js`. |
| Input: debts | Loans and cards with balance, rate and payment | has it | Ten debt kinds in `app/js/math/core/rules.js`; `app/js/screens/money/ledger.js`; `app/js/math/core/debt.js`. |
| Input: debts | A mortgage linked to its home | has it differently | Gap: the mortgage is a debt line and the home value is an account line. Nothing links the two. `app/js/math/core/rules.js`, `app/js/math/core/homes.js`. |
| Input: debts | Extra payments on a debt | has it | `extra` in `app/js/math/core/debt.js`; simulator "Pay extra on a debt, or invest it" (`app/data/sims.json`). |
| Input: debts | Order of payoff: highest rate first or smallest balance first | has it | Simulator "Which debt first": `app/js/math/whatif/sims-money.js`. |
| Input: debts | What a refinance would change | has it | Simulator "Refinance a debt": `app/js/math/whatif/sims-money.js`. |
| Input: accounts | Account kinds: workplace plan, IRA, Roth, HSA, education plan, taxable | has it differently | Gap: twelve kinds in `app/js/math/core/rules.js`, with no 529 and no 457 kind. Those go under "Something else". |
| Input: accounts | Holdings listed one by one, by ticker | missing | Later: `BACKLOG.md` BL.2 (look up tickers and fund data). |
| Input: accounts | What was paid for an investment (cost basis) | has it differently | Gap: one rule stands in for every taxable account. Half of what comes out counts as growth (`gainShare` in `app/js/math/core/rules.js`). |
| Input: accounts | Homes and other things owned | has it | Home value is an account kind (`app/js/math/core/rules.js`); amounts to tap in `app/js/math/core/homes.js`. |
| Input: accounts | Assumed return and inflation | has it differently | On purpose: one set of assumptions, each with its source, so every screen agrees (`app/js/math/core/rules.js`). The person picks the share in stocks (`app/js/math/retire/later.js`). |
| Input: insurance | Life insurance policies | has it differently | Gap: one answer and one amount (`life`, `life_amt`). No list of policies. |
| Input: insurance | Disability and long-term care policies | has it differently | Gap: one answer about disability cover (`disability`). No policy details and no long-term care policy. |
| Input: insurance | Home, car and umbrella policies | missing | Gap. |
| Input: insurance | Annuities | missing | Gap. ("Annuity math" in `app/js/math/retire/retireways.js` is a way to take money out, not an annuity the person owns.) |
| Input: goals | Age to stop working | has it | `retire_age`; simulator "Stop working earlier or later". |
| Input: goals | Paying for education | has it | Goal kinds for school and for the kids' tuition: `app/js/math/plan/goalplans.js`. |
| Input: goals | A large purchase | has it | `app/js/math/plan/goalplans.js`; simulators "Buy a car" and "A big one-time spend". |
| Input: goals | Goals put in order of importance | has it | The rank decides which goal gets spare money first: `app/js/math/plan/life.js`; drag to rank in `app/js/screens/plan/life.js`. |
| Input: goals | Life events on a timeline | has it | Each milestone has a "can" date and a "want" date: `app/js/math/plan/life.js`, `app/js/screens/plan/life.js`. |
| Input: goals | Money to leave behind | missing | Gap. |
| Input: retirement | The age the plan runs to | has it differently | On purpose: every plan is tested to age 95, longer than most lives (`planToAge` in `app/js/math/core/rules.js`). |
| Input: retirement | Which accounts money comes out of first | has it differently | Gap: the order is the engine's default (`app/js/math/retire/retireplan.js`). The person chooses how much comes out (eight ways), not from where. |
| Input: retirement | A plan to move pre-tax money to Roth | has it differently | Gap: one rule, up to the top of the 22% bracket each year (`tryConversions` in `app/js/math/retire/retireplan.js`). No other target. |
| Input: retirement | Withdrawals the IRS requires from pre-tax accounts | has it | `requiredOut` in `app/js/math/retire/retireplan.js`; `requiredWithdrawal` in `app/js/math/tax/taxview.js`. |
| Input: retirement | Early access to retirement money without a penalty (72(t) payments) | missing | Gap. A related idea is Later: `BACKLOG.md` (Roth conversion ladder). |
| Input: Social Security and pensions | Social Security benefit | has it | Estimated from pay, or the figure from the statement (`ss_pia`): `app/js/math/retire/social.js`. |
| Input: Social Security and pensions | Age to start Social Security | has it | `CLAIMS` in `app/js/math/retire/social.js`. |
| Input: Social Security and pensions | Pension | has it differently | Gap: a pension counts once it pays (`app/js/math/core/income.js`, `taxx.pension` in `app/js/math/tax/taxview.js`). A pension that starts in the future is Later (`SPEC-DRIFT.md` F209). |
| Input: estate | Checklist of papers: will, power of attorney, health care directive | has it differently | On purpose: the plan asks yes or no and turns a "no" into a thing to do. It does not hold the papers. `will`, `proxy`; `app/js/math/today/gaps.js`, `app/js/math/plan/outlook.js`. |
| Input: estate | Who inherits each account | has it differently | Gap: one yes or no for all retirement accounts (`benef`), not a name on each account. |
| Input: estate | Trusts and planned gifts | missing | Gap. |
| Output: net worth and cash flow | Net worth statement | has it | `app/js/screens/money/statements.js`; `app/js/math/core/picture.js`. |
| Output: net worth and cash flow | Net worth over time | has it | One row a month from check-ins and bank files: `app/js/math/today/progress.js`, `app/js/screens/today/progress.js`. |
| Output: net worth and cash flow | Cash flow table, year by year | has it differently | Gap: the forecast runs month by month (`app/js/math/plan/forecast.js`) and the years after work come from `app/js/math/retire/retireplan.js`. No one table shows every year of the plan. |
| Output: net worth and cash flow | Cash flow drawn as a flow diagram | has it differently | Gap: where the money goes each month is a list by account (`app/js/math/core/flow.js`), not a diagram. |
| Output: net worth and cash flow | Budget next to real spending | has it | From the money log and bank files: `app/js/math/today/safe.js`, `app/js/math/money/actual.js`. |
| Output: net worth and cash flow | Debt payoff schedule | has it | Month by month: `app/js/math/core/debt.js`; chart in `app/js/screens/plan/charts.js`. |
| Output: tax | The year's tax in the order of Form 1040 | has it | `app/js/math/tax/taxview.js`, screen `#/taxview`. From the plan's own numbers, each line with its math. |
| Output: tax | Reads an uploaded return, including scans | has it differently | On purpose: a text PDF is read in the browser, and a photo is read on the device. No server and no AI calls. The person confirms every value. `app/js/math/docs/docread.js`, `app/js/math/docs/photoread.js`. |
| Output: tax | Room left in the tax bracket | has it | `app/js/math/tax/taxview.js`; "bracket room" in `app/js/math/plan/depth.js`. |
| Output: tax | Marginal rate and effective rate | has it | `app/js/math/tax/taxview.js`. |
| Output: tax | What Roth conversions change, year by year | has it | The same plan with and without conversions: `tryConversions` in `app/js/math/retire/retireplan.js`. The screen is in the build now. |
| Output: tax | Medicare premium tiers by income (IRMAA) | missing | Gap. Medicare premiums are counted (`app/js/math/retire/after.js`), the income tiers are not. |
| Output: tax | Capital gains brackets and the 3.8% tax on investment income | has it differently | Gap: gains are taxed by their own lines after work stops (`app/js/math/tax/tax.js`, `app/js/math/retire/later.js`). The tax view has no gains lines and the 3.8% tax is not counted. |
| Output: tax | State tax estimate | has it | `app/js/math/tax/statetax.js`. New York in full; any other state by one rate (see the state row above). |
| Output: tax | Amount to pay during the year to avoid a penalty | missing | Gap. `app/js/math/tax/paycheck.js` gives the refund or the amount owed for the year, not the penalty-safe amount. |
| Output: tax | Two tax years or two cases side by side | has it differently | Gap: this year and next year side by side (`taxYears` in `app/js/math/tax/taxview.js`), and next year uses the 2027 figures that are in the data (3.9), with the 2026 rule for the rest. |
| Output: retirement | Random market runs | has it | 1,000 runs with a fixed seed: `app/js/math/retire/retireplan.js`, on the MIT-licensed engine of Zack Williams in `game/vendor`. The screen is in the build now. |
| Output: retirement | Replay of real market history | has it | Every stretch since 1871: `app/js/math/retire/later.js`, `app/js/screens/plan/later.js`, `app/data/history.json`. |
| Output: retirement | Share of runs in which the money lasts | has it differently | On purpose: shown as a count, "X of 100 work", which reads plainer than a percent and carries no verdict. `app/js/math/retire/retireplan.js`. |
| Output: retirement | Range of outcomes (bands or percentiles) | has it | Percentile bands in `summaryOf`, `app/js/math/retire/retireplan.js`. |
| Output: retirement | Tests against hard times | has it | The hardest stretch of history (`app/js/math/retire/later.js`); simulator "Lose my job". |
| Output: retirement | Spending that moves with the market inside limits | has it | Guardrails and seven other ways to take money out: `app/js/math/retire/retireways.js`, `app/js/math/retire/later.js`. |
| Output: retirement | One figure for how much is safe to spend a year after work | has it differently | Gap: the solver names the one change that reaches 90 of 100 (`oneChange` in `app/js/math/retire/retireplan.js`), which can be a spending change. No standing figure. (`app/js/math/today/safe.js` is this month's spending, a different number.) |
| Output: retirement | What-if cases or a solver | has it | Main and three sims (`app/js/math/whatif/scen.js`), 19 simulators (`app/data/sims.json`), and the solver in `app/js/math/retire/retireplan.js`. |
| Output: retirement | Switch between today's dollars and future dollars | has it differently | On purpose: every number is in today's dollars, so a person can compare it with prices they know. `app/js/math/retire/later.js`, `app/js/math/retire/retireplan.js`. |
| Output: Social Security | Starting ages compared side by side | has it | `claimTable` in `app/js/math/retire/later.js`. |
| Output: Social Security | What the survivor keeps if one partner dies | has it | `survivor` in `app/js/math/retire/social.js`. |
| Output: insurance | How much life insurance is needed | has it differently | Gap: a rule of thumb, ten times a year of pay when someone counts on it (`app/js/math/today/gaps.js`). Not worked from the survivor's cash flow. |
| Output: insurance | How much disability or long-term care cover is needed | has it differently | Gap: a thing to do ("price disability insurance", `app/js/math/today/gaps.js`) and a long-term care cost what-if (`app/js/math/retire/after.js`). No cover amount. |
| Output: insurance | Review of home, car and umbrella cover | missing | Gap. |
| Output: estate | Chart of who gets what | missing | Gap. |
| Output: estate | Federal estate tax estimate | missing | Gap. |
| Output: estate | A will or trust summed up in plain words | missing | Gap. |
| Output: the plan on paper | One-page summary | has it | `app/js/math/plan/onepage.js`, `app/js/screens/plan/onepage.js`. |
| Output: the plan on paper | Full report as a PDF | has it differently | On purpose: the plan is one page, printed or saved as a PDF by the browser. No server builds a file. `app/js/screens/plan/onepage.js`. |
| Output: the plan on paper | The client can open the plan online | has it | A share link with a read-only page and file links: `app/js/screens/people/together.js`, `app/js/screens/people/invite.js`. |
| Output: the plan on paper | The professional's own name and logo on reports | missing | Gap. |
| Output: export | Spreadsheet file (CSV or Excel) | has it | An .xlsx with live formulas, a changed file brought back, and a CSV: `app/js/screens/me/export.js`, `app/js/math/people/book.js`, `app/js/math/people/bookin.js`. |
| Output: export | PDF | has it | Print or save as PDF: `app/js/screens/plan/onepage.js`. |
| Output: export | Raw data file (JSON) or a programming interface | missing | Gap. The spreadsheet goes out and comes back, which covers part of the need. |
| Output: documents | A place that stores the household's documents | missing | Not planned: a document is read in the browser and is not uploaded or kept. |
| Output: documents | Reads statements into the plan | has it | Bank and card files and text PDF statements: `app/js/math/money/bankfile.js`, `app/js/math/money/pdf.js`, `app/js/math/money/actual.js`. More kinds in `app/js/math/docs/docread.js`. In the build now (not in the tree on 2026-12-26). |
| Output: documents | Reads insurance policy pages | missing | Gap. The document reader takes a benefits summary, not a policy page. |
| Output: documents | Reads estate documents | missing | Gap. |
| Output: documents | Reads pay stubs | has it differently | Gap: a pay stub as a text PDF only (`app/js/math/docs/docread.js`, in the build now (not in the tree on 2026-12-26)). A stub can also be typed in on `#/paycheck`. |
| Output: documents | Leaves out Social Security and account numbers when it reads | has it differently | On purpose: nothing leaves the browser, so no server sees these numbers. Not checked here: whether `app/js/math/docs/docread.js` drops them from what the plan keeps. |
| Output: documents | A phone photo as the source | has it | Read on the device and never uploaded. `app/js/math/docs/photoread.js`, `docs/PHOTO-PROOF.md`. |
| Output: documents | The client can add documents alone | has it | The person adds files in their own browser: `app/js/screens/money/actual.js`, and screen `#/docs`. |
| Output: linked data | Bank and investment accounts linked for live balances | has it differently | Gap: the person brings in bank and card files by hand (`app/js/math/money/actual.js`, `app/js/math/money/bankfile.js`). No live link. |
| Output: linked data | Insurance carriers linked | missing | Gap. |
| Output: linked data | Statements sent by a custodian straight into storage | missing | Gap. |
