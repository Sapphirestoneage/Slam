# Worked answers for the 24 proof households, tax year 2026

Each answer here was worked out from public IRS, SSA, New York and New Jersey rules, with the facts in households.js and nothing else. The app's math was not read. Do not change a number here to match the app. If the app and this file differ, find out which side is wrong and write it in the mismatch log at the end.

The arithmetic was run by a small script kept outside the repository, so every figure is exact to the cent. Each step is written out so it can be followed with a calculator.

## How to read this

- All amounts are dollars for the whole of 2026 unless a line says "paycheck".
- Tax is figured from the rate schedules, to the cent. A real return under 100,000 of taxable income uses the printed tax table and whole dollars, so it can differ by a few dollars.
- Yearly pretax amounts are split evenly over the paychecks, each line rounded to the cent.
- The tax and withholding sites of the IRS and New York State could not be opened in this session. Web search could confirm some figures. The table below says which.

## Rules and figures used

| Figure | Source document | Confirmed or from memory |
| --- | --- | --- |
| Federal brackets 2026 (single 12,400 / 50,400 / 105,700 / 201,775 / 256,225 / 640,600; joint 24,800 / 100,800 / 211,400 / 403,550 / 512,450 / 768,700; head of household 17,700 / 67,450 / 105,700 / 201,750 / 256,200 / 640,600), rates 10, 12, 22, 24, 32, 35, 37% | Rev. Proc. 2025-32 | From memory, not confirmed (irs.gov not reachable) |
| Standard deduction 16,100 single, 32,200 joint, 24,150 head of household | Rev. Proc. 2025-32 as amended by the One Big Beautiful Bill Act | Given in the task |
| Extra standard deduction, age 65 or older: 2,050 single or head of household, 1,650 each if married | Rev. Proc. 2025-32 | From memory, not confirmed |
| Dependent standard deduction: larger of 1,350 or earned income plus 450 | Rev. Proc. 2025-32 | From memory, not confirmed |
| Senior deduction 6,000 a person aged 65 or older, 2025 through 2028; less 6% of income over 75,000 (150,000 joint) | One Big Beautiful Bill Act, section 70103 | Amount given in the task; phase-out from memory |
| Child tax credit 2,200 a child, up to 1,700 refundable (15% of earned income over 2,500); 500 for another dependent; phase-out 50 per 1,000 over 200,000 (400,000 joint) | Internal Revenue Code section 24; Rev. Proc. 2025-32 | Amounts given in the task; the rest from memory |
| Child and dependent care credit: expenses up to 3,000 (one) or 6,000 (two or more); rate 50%, less 1 point per 2,000 of AGI over 15,000 down to 35%, then less 1 point per 2,000 (4,000 joint) over 75,000 (150,000 joint) down to 20% | Internal Revenue Code section 21 as amended for 2026 | Outline given in the task; step sizes from memory, not confirmed |
| Earned income credit 2026: no child 7.65%, most 664, shrinks from 10,860 (18,140 joint), ends 19,540; one child most 4,427, ends 51,593 (58,863 joint); age 25 to 64 without a child | Rev. Proc. 2025-32 section 4.06; Pub 596 (2026) | Web search found 664, 10,860, 4,427 and 51,593 quoted from IRS pages; 19,540 from memory |
| Saver's credit 2026: head of household 50% to 36,375, 20% to 39,375, 10% to 60,375; single 24,250 / 26,250 / 40,250; joint 48,500 / 52,500 / 80,500; up to 2,000 of contributions | IRS Notice 2025-67 | Top lines confirmed by web search (secondary source); lower lines from memory |
| American opportunity credit: 100% of first 2,000 plus 25% of next 2,000; 40% refundable; phase-out 80,000 to 90,000 | Internal Revenue Code section 25A; Pub 970 | From memory (not indexed, long standing) |
| Student loan interest: up to 2,500; 2026 phase-out 85,000 to 100,000 (single) | Rev. Proc. 2025-32 | Confirmed by web search (secondary source) |
| Self-employment tax: 92.35% of profit x 15.3%; half is an adjustment | Schedule SE | From memory (long standing) |
| Qualified business income deduction: 20% of business income, at most 20% of taxable income before it | Internal Revenue Code section 199A | From memory (long standing) |
| Social Security wage base 184,500; 6.2% and 1.45%; extra 0.9% Medicare over 200,000 (250,000 joint) | SSA 2026 fact sheet; Internal Revenue Code section 3101 | Wage base given in the task; rates long standing |
| Taxable Social Security: base amounts 25,000 / 34,000 single, 32,000 / 44,000 joint; 50% and 85% tiers | Pub 915 | From memory (not indexed, long standing) |
| Premium tax credit 2026: none above 400% of the poverty line; 2025 guideline 15,650 for one person | Internal Revenue Code section 36B; Rev. Proc. 2025-25; HHS 2025 poverty guidelines | From memory, not confirmed |
| SALT cap 40,400 in 2026, less 30% of income over 505,000, never under 10,000 | One Big Beautiful Bill Act, section 70120 | Given in the task; the 30% and the 10,000 floor from memory |
| Gifts to charity when itemizing: only the part over 0.5% of AGI, from 2026 | One Big Beautiful Bill Act, section 70425 | Given in the task |
| Mortgage interest: loans after December 15 2017 limited to 750,000 of debt | Internal Revenue Code section 163(h); Pub 936 | From memory (long standing) |
| Uniform Lifetime Table factor at age 78: 22.0 | Pub 590-B, Table III | From memory |
| Social Security claiming, born 1960 or later: full age 67; early cut 5/9 of 1% a month for 36 months then 5/12 of 1%; delay credit 2/3 of 1% a month | SSA | From memory (long standing) |
| Withholding: Pub 15-T (2026) Worksheet 1A. Line 1g: 12,900 joint, 8,600 others, 0 if the Step 2 box is checked. Annual standard table starts at 7,500 single, 19,300 joint, 15,550 head of household; the Step 2 table starts at half the standard deduction and uses brackets half as wide as the joint ones | IRS Pub 15-T (2026) | Built from the 2026 brackets and standard deduction the way every earlier edition is built. The 2026 table itself was not opened. Not confirmed |
| New York State rates 2026: 3.9, 4.4, 5.15, 5.4, 5.9, 6.85% (single lines 8,500 / 11,700 / 13,900 / 80,650 / 215,400; joint 17,150 / 23,600 / 27,900 / 161,550 / 323,200; head of household 12,800 / 17,650 / 20,900 / 107,650 / 269,300) | New York Tax Law section 601; Form IT-201 instructions 2026 | Rates confirmed by web search (secondary source citing NYS-50-T-NYS 1/26); bracket lines from memory |
| New York standard deduction: 8,000 single (3,100 if a dependent), 16,050 joint, 11,200 head of household; 1,000 for each dependent | Form IT-201 instructions | From memory |
| New York tax computation worksheet: over 107,650 of New York AGI the gain from the lower rates is taken back across the next 50,000, ending in a flat rate (5.9% single up to 215,400 of taxable income; 5.4% joint up to 161,550; 6.85% joint from 323,200 once AGI is 50,000 past it) | Form IT-201 instructions 2026 | Method from memory of the 2025 worksheets with the 2026 rates put in. Not confirmed for 2026 |
| New York household credit (single, AGI 25,000 to 28,000: 20) | Form IT-201 instructions | From memory |
| Empire State child credit 2026: 1,000 under age 4, 500 aged 4 to 16; less 16.50 per 1,000 over 75,000 (110,000 joint) | Form IT-213 instructions 2026 | Amounts confirmed by web search; phase-out from the 2025 form, not confirmed for 2026 |
| New York child and dependent care credit: 20% of the federal credit at New York AGI of 65,000 or more | Form IT-216 instructions | From memory, not confirmed for 2026 |
| New York pension and annuity exclusion: up to 20,000 a person aged 59 and a half or older; Social Security not taxed | Form IT-201 instructions; Publication 36 | From memory |
| New York itemized deductions: federal rules of 2017 (Form IT-196), with the old 3% limit over 313,800 (joint) and a 50% cut between 475,000 and 1,000,000 of AGI | Form IT-196 instructions | From memory, not confirmed. The 313,800 line is the least sure figure in this file |
| New York City rates: 3.078, 3.762, 3.819, 3.876% (single lines 12,000 / 25,000 / 50,000; joint 21,600 / 45,000 / 90,000; head of household 14,400 / 30,000 / 60,000) | Form IT-201 instructions | From memory |
| New York City school tax credit: fixed 63 (125 joint) up to 250,000 of income; rate reduction 21 + 0.228% over 12,000 single (37 + 0.228% over 21,600 joint) up to 500,000 | Form IT-201 instructions | From memory |
| New York disability (SDI): 0.5% of wages, at most 0.60 a week | New York Workers Compensation Law section 209 | Given in the task |
| New York Paid Family Leave 2026: 0.432% of gross pay, at most 411.91 a year | paidfamilyleave.ny.gov, 2026 updates | Confirmed by web search |
| New Jersey rates (single): 1.4% to 20,000; 1.75% to 35,000; 3.5% to 40,000; 5.525% to 75,000; 6.37% to 500,000. Exemption 1,000. Health premiums taken from pay are taxed. Credit for tax paid to another state, limited to New Jersey tax times the share of income taxed by both | Form NJ-1040 instructions; Schedule NJ-COJ | From memory |

## Judgment calls that apply to more than one household

- State income tax as an itemized deduction: the year's state and city tax after credits, as worked out here, stands in for the amount withheld or paid in 2026, which the facts do not give.
- Children's ages are not given (except the child aged 9). They are read as aged 4 to 16.
- "FSA" is read as a health FSA, not a dependent care FSA.
- The W-4 filing box is read as matching the filing status of the return.
- With taxable income of 0 the bracket rate is given as 10% and the room as the whole first bracket.
- The senior deduction is reported in its own key, tax.seniorDeduction.

## cards

Facts: single, age 28, New York City resident.

### Federal income tax
- Taxable wages (W-2 box 1): 78,000.00 - pretax (health premium 1,560.00) 1,560.00 = 76,440.00.
- Total income = 76,440.00.
- Adjustment, student loan interest: 1,155.00 paid, limit 2,500.00, income 76,440.00 is under the 85,000.00 start of the phase-out. Deduction = 1,155.00.
- Adjusted gross income (AGI) = 76,440.00 - 1,155.00 = 75,285.00.
- Standard deduction (single): 16,100.00.
- Taxable income = 75,285.00 - 16,100.00 = 59,185.00.
- Tax from the 2026 rate schedule (single): 10% x 12,400.00 = 1,240.00; 12% x 38,000.00 = 4,560.00; 22% x 8,785.00 = 1,932.70. Sum 7,732.70.
- Federal income tax after all credits = 7,732.70 - nonrefundable 0.00 - refundable 0.00 = 7,732.70.
- Social Security and Medicare wages: 78,000.00 - cafeteria plan and transit lines 1,560.00 = 76,440.00 (the 401(k) does not reduce these).
- Social Security tax: 6.2% x 76,440.00 = 4,739.28.
- Medicare tax: 1.45% x 76,440.00 = 1,108.38.
- Bracket: taxable income 59,185.00 sits in the 22% bracket, which ends at 105,700.00. Room left = 105,700.00 - 59,185.00 = 46,515.00.

### New York State and New York City income tax
- New York AGI = federal AGI = 75,285.00 (no New York additions or subtractions in these facts).
- New York standard deduction (single): 8,000.00.
- New York taxable income = 75,285.00 - 8,000.00 = 67,285.00.
- New York rate schedule (single) on 67,285.00: 3.9% x 8,500.00 = 331.50; 4.4% x 3,200.00 = 140.80; 5.15% x 2,200.00 = 113.30; 5.4% x 53,385.00 = 2,882.79. Sum 3,468.39.
- New York State tax after credits = 3,468.39 - 0.00 = 3,468.39.
- New York City resident tax on 67,285.00: 3.078% x 12,000.00 = 369.36; 3.762% x 13,000.00 = 489.06; 3.819% x 25,000.00 = 954.75; 3.876% x 17,285.00 = 669.97. Sum 2,483.14.
- City school tax credit, rate reduction amount: 21.00 + 0.228% x (67,285.00 - 12,000.00) = 147.05.
- City school tax credit, fixed amount (income 250,000.00 or less): 63.00.
- City household credit: income is above its limit. 0.00.
- New York City tax after credits = 2,483.14 - 210.05 = 2,273.09.

### One paycheck
- Gross 3,000.00, paid every two weeks. Pretax lines: health premium 60.00. Federal taxable wages = 3,000.00 - 60.00 = 2,940.00.
- Worksheet 1A, step 1: 2,940.00 x 26 = 76,440.00 a year. Add Step 4(a) 0.00. Subtract Step 4(b) 0.00 and line 1g 8,600.00 (not married filing jointly, Step 2 box not checked). Adjusted annual wage = 67,840.00.
- Step 2, annual table (standard schedule, single): the first 7,500.00 is at 0%. Then 10% x 12,400.00 = 1,240.00; 12% x 38,000.00 = 4,560.00; 22% x 9,940.00 = 2,186.80. Sum 7,986.80.
- 7,986.80 / 26 = 307.1846. Step 3: 0.00 / 26 = 0.0000. Step 4(c): 0.00. Withholding for this paycheck = 307.18.
- Social Security: 6.2% x 2,940.00 = 182.28. Medicare: 1.45% x 2,940.00 = 42.63.
- New York disability (SDI): 0.5% x 3,000.00 = 15.00, at most 0.60 a week, which is 1.20 for this pay period: 1.20.
- New York Paid Family Leave: 0.432% x 3,000.00 = 12.96.
- Net before state income tax = 3,000.00 - pretax 60.00 - federal withholding 307.18 - Social Security 182.28 - Medicare 42.63 - SDI 1.20 - Paid Family Leave 12.96 = 2,393.75.
- Withholding for the year: 26 x 307.18 = 7,986.68.
- Refund or owed = federal income tax after credits 7,732.70 - withholding 7,986.68 = -253.98 (a refund).

### W-2
- Box 1 = 78,000.00 - 1,560.00 = 76,440.00. Box 5 = 78,000.00 - 1,560.00 = 76,440.00. Box 3 = 76,440.00. Box 12: D (401(k)) 0.00, W (HSA) 0.00, AA (Roth 401(k)) 0.00.

### Other figures
- Net worth = 2,700.00 - 30,700.00 = -28,000.00.

## family-home

Facts: single, age 23, New York State resident outside the city.

### Federal income tax
- Self-employment profit: 27,600.00.
- Self-employment tax (Schedule SE): 27,600.00 x 92.35% = 25,488.60. 25,488.60 x 15.3% = 3,899.76 (below the 184,500.00 wage base, so both parts apply in full).
- Total income = 27,600.00.
- Adjustment, half of self-employment tax: 3,899.76 / 2 = 1,949.88.
- Adjusted gross income (AGI) = 27,600.00 - 1,949.88 = 25,650.12.
- Standard deduction (single): 16,100.00.
- Taxable income before the business deduction: 25,650.12 - 16,100.00 = 9,550.12.
- Qualified business income deduction (section 199A, income is under the threshold): business income 27,600.00 - half of self-employment tax 1,949.88 = 25,650.12. 20% = 5,130.02. Limit: 20% x 9,550.12 = 1,910.02. Deduction = 1,910.02.
- Taxable income = 25,650.12 - 16,100.00 - 1,910.02 = 7,640.10.
- Tax from the 2026 rate schedule (single): 10% x 7,640.10 = 764.01. Sum 764.01.
- Earned income credit: no child and age 23. The rule without a child is age 25 to 64, and the income is also above 19,540.00. 0.00.
- Federal income tax after all credits = 764.01 - nonrefundable 0.00 - refundable 0.00 = 764.01.
- Bracket: taxable income 7,640.10 sits in the 10% bracket, which ends at 12,400.00. Room left = 12,400.00 - 7,640.10 = 4,759.90.

### New York State income tax
- New York AGI = federal AGI = 25,650.12 (no New York additions or subtractions in these facts).
- New York standard deduction (single): 8,000.00.
- New York taxable income = 25,650.12 - 8,000.00 = 17,650.12.
- New York rate schedule (single) on 17,650.12: 3.9% x 8,500.00 = 331.50; 4.4% x 3,200.00 = 140.80; 5.15% x 2,200.00 = 113.30; 5.4% x 3,750.12 = 202.51. Sum 788.11.
- New York household credit (single, federal AGI 25,650.12, in the 25,000.01 to 28,000.00 row of the table): 20.00.
- New York State tax after credits = 788.11 - 20.00 = 768.11.

### Other figures
- Net worth = 1,400.00 - 4,000.00 = -2,600.00.

## home-buyer

Facts: single, age 27, New York City resident.

### Federal income tax
- Taxable wages (W-2 box 1): 165,000.00 - pretax (traditional 401(k) 13,200.00, health premium 2,080.00, commuter (transit) 1,560.00) 16,840.00 = 148,160.00.
- Total income = 148,160.00.
- Adjusted gross income (AGI) = 148,160.00 - 0.00 = 148,160.00.
- Standard deduction (single): 16,100.00.
- Taxable income = 148,160.00 - 16,100.00 = 132,060.00.
- Tax from the 2026 rate schedule (single): 10% x 12,400.00 = 1,240.00; 12% x 38,000.00 = 4,560.00; 22% x 55,300.00 = 12,166.00; 24% x 26,360.00 = 6,326.40. Sum 24,292.40.
- Federal income tax after all credits = 24,292.40 - nonrefundable 0.00 - refundable 0.00 = 24,292.40.
- Social Security and Medicare wages: 165,000.00 - cafeteria plan and transit lines 3,640.00 = 161,360.00 (the 401(k) does not reduce these).
- Social Security tax: 6.2% x 161,360.00 = 10,004.32.
- Medicare tax: 1.45% x 161,360.00 = 2,339.72.
- Bracket: taxable income 132,060.00 sits in the 24% bracket, which ends at 201,775.00. Room left = 201,775.00 - 132,060.00 = 69,715.00.

### New York State and New York City income tax
- New York AGI = federal AGI = 148,160.00 (no New York additions or subtractions in these facts).
- New York standard deduction (single): 8,000.00.
- New York taxable income = 148,160.00 - 8,000.00 = 140,160.00.
- New York rate schedule (single) on 140,160.00: 3.9% x 8,500.00 = 331.50; 4.4% x 3,200.00 = 140.80; 5.15% x 2,200.00 = 113.30; 5.4% x 66,750.00 = 3,604.50; 5.9% x 59,510.00 = 3,511.09. Sum 7,701.19.
- New York AGI 148,160.00 is above 107,650.00, so the tax computation worksheet takes back the benefit of the lower rates. Flat tax: 5.9% x 140,160.00 = 8,269.44. Difference from the schedule: 568.25. Share taken back: (148,160.00 - 107,650.00) / 50,000 = 0.8102. 568.25 x 0.8102 = 460.40. New York tax = 8,161.59.
- New York State tax after credits = 8,161.59 - 0.00 = 8,161.59.
- New York City resident tax on 140,160.00: 3.078% x 12,000.00 = 369.36; 3.762% x 13,000.00 = 489.06; 3.819% x 25,000.00 = 954.75; 3.876% x 90,160.00 = 3,494.60. Sum 5,307.77.
- City school tax credit, rate reduction amount: 21.00 + 0.228% x (140,160.00 - 12,000.00) = 313.20.
- City school tax credit, fixed amount (income 250,000.00 or less): 63.00.
- City household credit: income is above its limit. 0.00.
- New York City tax after credits = 5,307.77 - 376.20 = 4,931.57.

### One paycheck
- Gross 6,346.15, paid every two weeks. Pretax lines: traditional 401(k) 507.69, health premium 80.00, commuter (transit) 60.00. Federal taxable wages = 6,346.15 - 647.69 = 5,698.46.
- Worksheet 1A, step 1: 5,698.46 x 26 = 148,159.96 a year. Add Step 4(a) 0.00. Subtract Step 4(b) 0.00 and line 1g 8,600.00 (not married filing jointly, Step 2 box not checked). Adjusted annual wage = 139,559.96.
- Step 2, annual table (standard schedule, single): the first 7,500.00 is at 0%. Then 10% x 12,400.00 = 1,240.00; 12% x 38,000.00 = 4,560.00; 22% x 55,300.00 = 12,166.00; 24% x 26,359.96 = 6,326.39. Sum 24,292.39.
- 24,292.39 / 26 = 934.3227. Step 3: 0.00 / 26 = 0.0000. Step 4(c): 0.00. Withholding for this paycheck = 934.32.
- Social Security: 6.2% x 6,206.15 = 384.78. Medicare: 1.45% x 6,206.15 = 89.99.
- New York disability (SDI): 0.5% x 6,346.15 = 31.73, at most 0.60 a week, which is 1.20 for this pay period: 1.20.
- New York Paid Family Leave: 0.432% x 6,346.15 = 27.42 (this is a paycheck before the yearly cap of 411.91 is reached).
- Net before state income tax = 6,346.15 - pretax 647.69 - federal withholding 934.32 - Social Security 384.78 - Medicare 89.99 - SDI 1.20 - Paid Family Leave 27.42 = 4,260.75.
- Withholding for the year: 26 x 934.32 = 24,292.32.
- Refund or owed = federal income tax after credits 24,292.40 - withholding 24,292.32 = 0.08 (owed).

### W-2
- Box 1 = 165,000.00 - 16,840.00 = 148,160.00. Box 5 = 165,000.00 - 3,640.00 = 161,360.00. Box 3 = 161,360.00. Box 12: D (401(k)) 13,200.00, W (HSA) 0.00, AA (Roth 401(k)) 0.00.

### Other figures
- Net worth = 104,000.00 - 0.00 = 104,000.00.

## part-time

Facts: single, age 26, a state with no income tax.

### Federal income tax
- Taxable wages (W-2 box 1): 12,500.00 - pretax (none) 0.00 = 12,500.00.
- Total income = 12,500.00.
- Adjusted gross income (AGI) = 12,500.00 - 0.00 = 12,500.00.
- Standard deduction (single): 16,100.00.
- Taxable income = 12,500.00 - 16,100.00 = -3,600.00, which cannot go below 0: 0.00.
- Tax from the 2026 rate schedule (single): nothing is taxed. 0.00.
- Earned income credit, no child, age 26 (the rule is 25 to 64): the full credit is 664.00 (7.65% of the first 8,680.00). It shrinks by 7.65% of income over 10,860.00: 7.65% x (12,500.00 - 10,860.00) = 125.46. Credit = 538.54.
- Federal income tax after all credits = 0.00 - nonrefundable 0.00 - refundable 538.54 = -538.54.
- Social Security and Medicare wages: 12,500.00 - cafeteria plan and transit lines 0.00 = 12,500.00 (the 401(k) does not reduce these).
- Social Security tax: 6.2% x 12,500.00 = 775.00.
- Medicare tax: 1.45% x 12,500.00 = 181.25.
- Bracket: taxable income 0.00 sits in the 10% bracket, which ends at 12,400.00. Room left = 12,400.00 - 0.00 = 12,400.00.

### One paycheck
- Gross 480.77, paid every two weeks. Pretax lines: none. Federal taxable wages = 480.77 - 0.00 = 480.77.
- Worksheet 1A, step 1: 480.77 x 26 = 12,500.02 a year. Add Step 4(a) 0.00. Subtract Step 4(b) 0.00 and line 1g 8,600.00 (not married filing jointly, Step 2 box not checked). Adjusted annual wage = 3,900.02.
- Step 2, annual table (standard schedule, single): the first 7,500.00 is at 0%. Then nothing is taxed. 0.00.
- 0.00 / 26 = 0.0000. Step 3: 0.00 / 26 = 0.0000. Step 4(c): 0.00. Withholding for this paycheck = 0.00.
- Social Security: 6.2% x 480.77 = 29.81. Medicare: 1.45% x 480.77 = 6.97.
- Net before state income tax = 480.77 - pretax 0.00 - federal withholding 0.00 - Social Security 29.81 - Medicare 6.97 = 443.99.
- Withholding for the year: 26 x 0.00 = 0.00.
- Refund or owed = federal income tax after credits -538.54 - withholding 0.00 = -538.54 (a refund).

### W-2
- Box 1 = 12,500.00 - 0.00 = 12,500.00. Box 5 = 12,500.00 - 0.00 = 12,500.00. Box 3 = 12,500.00. Box 12: D (401(k)) 0.00, W (HSA) 0.00, AA (Roth 401(k)) 0.00.

### Other figures
- Net worth = 8,100.00 - 0.00 = 8,100.00.

## between

Facts: single, age 25, New York State resident outside the city.

### Federal income tax
- Taxable wages (W-2 box 1): 54,000.00 - pretax (health premium 1,300.00) 1,300.00 = 52,700.00.
- Unemployment pay: 6,552.00, all taxable.
- Total income = 59,252.00.
- Adjusted gross income (AGI) = 59,252.00 - 0.00 = 59,252.00.
- Standard deduction (single): 16,100.00.
- Taxable income = 59,252.00 - 16,100.00 = 43,152.00.
- Tax from the 2026 rate schedule (single): 10% x 12,400.00 = 1,240.00; 12% x 30,752.00 = 3,690.24. Sum 4,930.24.
- Federal income tax after all credits = 4,930.24 - nonrefundable 0.00 - refundable 0.00 = 4,930.24.
- Social Security and Medicare wages: 54,000.00 - cafeteria plan and transit lines 1,300.00 = 52,700.00 (the 401(k) does not reduce these).
- Social Security tax: 6.2% x 52,700.00 = 3,267.40.
- Medicare tax: 1.45% x 52,700.00 = 764.15.
- Bracket: taxable income 43,152.00 sits in the 12% bracket, which ends at 50,400.00. Room left = 50,400.00 - 43,152.00 = 7,248.00.

### New York State income tax
- New York AGI = federal AGI = 59,252.00 (no New York additions or subtractions in these facts).
- New York standard deduction (single): 8,000.00.
- New York taxable income = 59,252.00 - 8,000.00 = 51,252.00.
- New York rate schedule (single) on 51,252.00: 3.9% x 8,500.00 = 331.50; 4.4% x 3,200.00 = 140.80; 5.15% x 2,200.00 = 113.30; 5.4% x 37,352.00 = 2,017.01. Sum 2,602.61.
- New York State tax after credits = 2,602.61 - 0.00 = 2,602.61.

### One paycheck
This job ran from April to December: 54,000.00 / 2,769.23 = 19.5 paychecks in 2026. The yearly pretax amount is spread over those 19.5 paychecks. The withholding formula still treats the pay as if it ran all year (26 periods).
- Gross 2,769.23, paid every two weeks. Pretax lines: health premium 66.67. Federal taxable wages = 2,769.23 - 66.67 = 2,702.56.
- Worksheet 1A, step 1: 2,702.56 x 26 = 70,266.56 a year. Add Step 4(a) 0.00. Subtract Step 4(b) 0.00 and line 1g 8,600.00 (not married filing jointly, Step 2 box not checked). Adjusted annual wage = 61,666.56.
- Step 2, annual table (standard schedule, single): the first 7,500.00 is at 0%. Then 10% x 12,400.00 = 1,240.00; 12% x 38,000.00 = 4,560.00; 22% x 3,766.56 = 828.64. Sum 6,628.64.
- 6,628.64 / 26 = 254.9477. Step 3: 0.00 / 26 = 0.0000. Step 4(c): 0.00. Withholding for this paycheck = 254.95.
- Social Security: 6.2% x 2,702.56 = 167.56. Medicare: 1.45% x 2,702.56 = 39.19.
- New York disability (SDI): 0.5% x 2,769.23 = 13.85, at most 0.60 a week, which is 1.20 for this pay period: 1.20.
- New York Paid Family Leave: 0.432% x 2,769.23 = 11.96.
- Net before state income tax = 2,769.23 - pretax 66.67 - federal withholding 254.95 - Social Security 167.56 - Medicare 39.19 - SDI 1.20 - Paid Family Leave 11.96 = 2,227.70.
- Withholding for the year: 19.5 x 254.95 = 4,971.53.
- Refund or owed = federal income tax after credits 4,930.24 - withholding 4,971.53 = -41.29 (a refund).

### W-2
- Box 1 = 54,000.00 - 1,300.00 = 52,700.00. Box 5 = 54,000.00 - 1,300.00 = 52,700.00. Box 3 = 52,700.00. Box 12: D (401(k)) 0.00, W (HSA) 0.00, AA (Roth 401(k)) 0.00.

### Other figures
- Net worth = 38,700.00 - 0.00 = 38,700.00.

## freelancer

Facts: single, age 34, New York City resident.

### Federal income tax
- Self-employment profit: 74,400.00.
- Self-employment tax (Schedule SE): 74,400.00 x 92.35% = 68,708.40. 68,708.40 x 15.3% = 10,512.39 (below the 184,500.00 wage base, so both parts apply in full).
- Total income = 74,400.00.
- Adjustment, half of self-employment tax: 10,512.39 / 2 = 5,256.20.
- Adjusted gross income (AGI) = 74,400.00 - 5,256.20 = 69,143.80.
- Standard deduction (single): 16,100.00.
- Taxable income before the business deduction: 69,143.80 - 16,100.00 = 53,043.80.
- Qualified business income deduction (section 199A, income is under the threshold): business income 74,400.00 - half of self-employment tax 5,256.20 = 69,143.80. 20% = 13,828.76. Limit: 20% x 53,043.80 = 10,608.76. Deduction = 10,608.76.
- Taxable income = 69,143.80 - 16,100.00 - 10,608.76 = 42,435.04.
- Tax from the 2026 rate schedule (single): 10% x 12,400.00 = 1,240.00; 12% x 30,035.04 = 3,604.20. Sum 4,844.20.
- Premium tax credit: household income 69,143.80. Poverty line for 1 (2025 guideline, used for 2026 coverage): 15,650.00. 69,143.80 / 15,650.00 = 441.8%. Above 400% (62,600.00) there is no credit in 2026. Credit = 0.00.
- Federal income tax after all credits = 4,844.20 - nonrefundable 0.00 - refundable 0.00 = 4,844.20.
- Bracket: taxable income 42,435.04 sits in the 12% bracket, which ends at 50,400.00. Room left = 50,400.00 - 42,435.04 = 7,964.96.

### New York State and New York City income tax
- New York AGI = federal AGI = 69,143.80 (no New York additions or subtractions in these facts).
- New York standard deduction (single): 8,000.00.
- New York taxable income = 69,143.80 - 8,000.00 = 61,143.80.
- New York rate schedule (single) on 61,143.80: 3.9% x 8,500.00 = 331.50; 4.4% x 3,200.00 = 140.80; 5.15% x 2,200.00 = 113.30; 5.4% x 47,243.80 = 2,551.17. Sum 3,136.77.
- New York State tax after credits = 3,136.77 - 0.00 = 3,136.77.
- New York City resident tax on 61,143.80: 3.078% x 12,000.00 = 369.36; 3.762% x 13,000.00 = 489.06; 3.819% x 25,000.00 = 954.75; 3.876% x 11,143.80 = 431.93. Sum 2,245.10.
- City school tax credit, rate reduction amount: 21.00 + 0.228% x (61,143.80 - 12,000.00) = 133.05.
- City school tax credit, fixed amount (income 250,000.00 or less): 63.00.
- City household credit: income is above its limit. 0.00.
- New York City tax after credits = 2,245.10 - 196.05 = 2,049.05.

### Other figures
- Net worth = 25,200.00 - 3,200.00 = 22,000.00.

## couple-kids

Facts: married filing jointly, age 38 and 36, New York State resident outside the city.

### Federal income tax
- Taxable wages (W-2 box 1), first person: 122,000.00 - pretax (traditional 401(k) 7,200.00, health premium 5,200.00, dental 520.00, FSA 2,600.00) 15,520.00 = 106,480.00.
- Taxable wages, spouse: 76,000.00 - pretax (traditional 401(k) 3,000.00) 3,000.00 = 73,000.00.
- Total income = 179,480.00.
- Adjusted gross income (AGI) = 179,480.00 - 0.00 = 179,480.00.
- Standard deduction (married filing jointly): 32,200.00.
- State and local taxes: property tax 9,800.00 + state and city income tax for the year 7,726.32 (worked out below, used here in place of the amount withheld, which the facts do not give) = 17,526.32. Cap for 2026: 40,400.00. Allowed: 17,526.32.
- Gifts to charity: 1,500.00 less the new floor of 0.5% of AGI (897.40) = 602.60.
- Itemized deductions = mortgage interest 20,100.00 + taxes 17,526.32 + gifts 602.60 = 38,228.92.
- Itemizing is larger. Deduction used: 38,228.92 (itemized).
- Taxable income = 179,480.00 - 38,228.92 = 141,251.08.
- Tax from the 2026 rate schedule (married filing jointly): 10% x 24,800.00 = 2,480.00; 12% x 76,000.00 = 9,120.00; 22% x 40,451.08 = 8,899.24. Sum 20,499.24.
- Child and dependent care credit: 9,000.00 paid for 1 child. Expense limit 3,000.00, so 3,000.00 counts. Rate: 50% less 1 point for each 2,000.00 (or part) of AGI over 15,000.00, which is 83 points, but not below 35%: 35%. Second stage: AGI over 150,000.00 by 29,480.00, 8 points of 1 for each 4,000.00 (or part), not below 20%: 27%. Credit = 3,000.00 x 27% = 810.00.
- Tax left after the care credit: 19,689.24.
- Child tax credit: 2 x 2,200.00 = 4,400.00. Phase-out: 50.00 for each 1,000.00 (or part) of AGI over 400,000.00: 0.00. Allowed: 4,400.00.
- All of it is used against tax (nonrefundable): 4,400.00. Tax left: 15,289.24.
- Federal income tax after all credits = 20,499.24 - nonrefundable 5,210.00 - refundable 0.00 = 15,289.24.
- Social Security and Medicare wages, first person: 122,000.00 - cafeteria plan and transit lines 8,320.00 = 113,680.00 (the 401(k) does not reduce these). Spouse: 76,000.00 - 0.00 = 76,000.00.
- Social Security tax: 6.2% x 113,680.00 = 7,048.16; spouse 6.2% x 76,000.00 = 4,712.00; together 11,760.16.
- Medicare tax: 1.45% x 189,680.00 = 2,750.36.
- Bracket: taxable income 141,251.08 sits in the 22% bracket, which ends at 211,400.00. Room left = 211,400.00 - 141,251.08 = 70,148.92.

### New York State income tax
- New York AGI = federal AGI = 179,480.00 (no New York additions or subtractions in these facts).
- New York itemized deductions (Form IT-196, the federal rules as they stood in 2017: no cap on property tax, state income tax not allowed): mortgage interest 20,100.00 + property tax 9,800.00 + gifts 1,500.00 = 31,400.00.
- New York standard deduction (married filing jointly): 16,050.00. New York lets a filer itemize even with the federal standard deduction. Larger of the two: 31,400.00 (itemized).
- Dependent exemptions: 2 x 1,000.00 = 2,000.00.
- New York taxable income = 179,480.00 - 31,400.00 - 2,000.00 = 146,080.00.
- New York rate schedule (married filing jointly) on 146,080.00: 3.9% x 17,150.00 = 668.85; 4.4% x 6,450.00 = 283.80; 5.15% x 4,300.00 = 221.45; 5.4% x 118,180.00 = 6,381.72. Sum 7,555.82.
- New York AGI 179,480.00 is above 107,650.00, so the tax computation worksheet takes back the benefit of the lower rates. Flat tax: 5.4% x 146,080.00 = 7,888.32. Difference from the schedule: 332.50. Share taken back: (179,480.00 - 107,650.00) / 50,000 = 1.0000 (at most 1). 332.50 x 1.0000 = 332.50. New York tax = 7,888.32.
- Empire State child credit (2026: 1,000.00 for a child under 4, 500.00 for a child aged 4 to 16). The facts give no child under 4, so 2 x 500.00 = 1,000.00. It shrinks by 16.50 for each 1,000.00 (or part) of AGI over 110,000.00: 70 x 16.50 = 1,155.00. Credit = 0.00.
- New York child and dependent care credit (Form IT-216): New York AGI is 65,000.00 or more, so 20% of the federal credit as figured before the tax limit: 20% x 810.00 = 162.00.
- New York State tax after credits = 7,888.32 - 162.00 = 7,726.32.

### One paycheck
- Gross 4,692.31, paid every two weeks. Pretax lines: traditional 401(k) 276.92, health premium 200.00, dental 20.00, FSA 100.00. Federal taxable wages = 4,692.31 - 596.92 = 4,095.39.
- Worksheet 1A, step 1: 4,095.39 x 26 = 106,480.14 a year. Add Step 4(a) 0.00. Subtract Step 4(b) 0.00 and line 1g 0.00 (the Step 2 box is checked, so 0). Adjusted annual wage = 106,480.14.
- Step 2, annual table (Step 2 checkbox schedule, married filing jointly): the first 16,100.00 is at 0%. Then 10% x 12,400.00 = 1,240.00; 12% x 38,000.00 = 4,560.00; 22% x 39,980.14 = 8,795.63. Sum 14,595.63.
- 14,595.63 / 26 = 561.3704. Step 3: 4,400.00 / 26 = 169.2308. Step 4(c): 0.00. Withholding for this paycheck = 392.14.
- Social Security: 6.2% x 4,372.31 = 271.08. Medicare: 1.45% x 4,372.31 = 63.40.
- New York disability (SDI): 0.5% x 4,692.31 = 23.46, at most 0.60 a week, which is 1.20 for this pay period: 1.20.
- New York Paid Family Leave: 0.432% x 4,692.31 = 20.27 (this is a paycheck before the yearly cap of 411.91 is reached).
- Net before state income tax = 4,692.31 - pretax 596.92 - federal withholding 392.14 - Social Security 271.08 - Medicare 63.40 - SDI 1.20 - Paid Family Leave 20.27 = 3,347.30.
- Withholding for the year (first person only): 26 x 392.14 = 10,195.64.
- The spouse's withholding is not in the facts, so no refund or owed figure is given.

### W-2 (first person)
- Box 1 = 122,000.00 - 15,520.00 = 106,480.00. Box 5 = 122,000.00 - 8,320.00 = 113,680.00. Box 3 = 113,680.00. Box 12: D (401(k)) 7,200.00, W (HSA) 0.00, AA (Roth 401(k)) 0.00.

### Other figures
- Net worth = 702,500.00 - 369,500.00 = 333,000.00.

## one-income

Facts: married filing jointly, age 32 and 30, a state with no income tax.

### Federal income tax
- Taxable wages (W-2 box 1): 92,000.00 - pretax (health premium 6,000.00, dental 480.00, vision 120.00) 6,600.00 = 85,400.00.
- Total income = 85,400.00.
- Adjusted gross income (AGI) = 85,400.00 - 0.00 = 85,400.00.
- Standard deduction (married filing jointly): 32,200.00.
- Taxable income = 85,400.00 - 32,200.00 = 53,200.00.
- Tax from the 2026 rate schedule (married filing jointly): 10% x 24,800.00 = 2,480.00; 12% x 28,400.00 = 3,408.00. Sum 5,888.00.
- Child tax credit: 2 x 2,200.00 = 4,400.00. Phase-out: 50.00 for each 1,000.00 (or part) of AGI over 400,000.00: 0.00. Allowed: 4,400.00.
- All of it is used against tax (nonrefundable): 4,400.00. Tax left: 1,488.00.
- Federal income tax after all credits = 5,888.00 - nonrefundable 4,400.00 - refundable 0.00 = 1,488.00.
- Social Security and Medicare wages: 92,000.00 - cafeteria plan and transit lines 6,600.00 = 85,400.00 (the 401(k) does not reduce these).
- Social Security tax: 6.2% x 85,400.00 = 5,294.80.
- Medicare tax: 1.45% x 85,400.00 = 1,238.30.
- Bracket: taxable income 53,200.00 sits in the 12% bracket, which ends at 100,800.00. Room left = 100,800.00 - 53,200.00 = 47,600.00.

### One paycheck
- Gross 3,833.33, paid twice a month. Pretax lines: health premium 250.00, dental 20.00, vision 5.00. Federal taxable wages = 3,833.33 - 275.00 = 3,558.33.
- Worksheet 1A, step 1: 3,558.33 x 24 = 85,399.92 a year. Add Step 4(a) 0.00. Subtract Step 4(b) 0.00 and line 1g 12,900.00 (married filing jointly, Step 2 box not checked). Adjusted annual wage = 72,499.92.
- Step 2, annual table (standard schedule, married filing jointly): the first 19,300.00 is at 0%. Then 10% x 24,800.00 = 2,480.00; 12% x 28,399.92 = 3,407.99. Sum 5,887.99.
- 5,887.99 / 24 = 245.3329. Step 3: 4,400.00 / 24 = 183.3333. Step 4(c): 0.00. Withholding for this paycheck = 62.00.
- Social Security: 6.2% x 3,558.33 = 220.62. Medicare: 1.45% x 3,558.33 = 51.60.
- Net before state income tax = 3,833.33 - pretax 275.00 - federal withholding 62.00 - Social Security 220.62 - Medicare 51.60 = 3,224.11.
- Withholding for the year: 24 x 62.00 = 1,488.00.
- Refund or owed = federal income tax after credits 1,488.00 - withholding 1,488.00 = 0.00 (even).

### W-2
- Box 1 = 92,000.00 - 6,600.00 = 85,400.00. Box 5 = 92,000.00 - 6,600.00 = 85,400.00. Box 3 = 85,400.00. Box 12: D (401(k)) 0.00, W (HSA) 0.00, AA (Roth 401(k)) 0.00.

### Other figures
- Net worth = 5,600.00 - 15,200.00 = -9,600.00.

## spark

Facts: single, age 25, a state with no income tax.

### Federal income tax
- Taxable wages (W-2 box 1): 105,000.00 - pretax (traditional 401(k) 8,400.00, HSA through payroll 2,400.00, health premium 1,040.00) 11,840.00 = 93,160.00.
- Total income = 93,160.00.
- Adjusted gross income (AGI) = 93,160.00 - 0.00 = 93,160.00.
- Standard deduction (single): 16,100.00.
- Taxable income = 93,160.00 - 16,100.00 = 77,060.00.
- Tax from the 2026 rate schedule (single): 10% x 12,400.00 = 1,240.00; 12% x 38,000.00 = 4,560.00; 22% x 26,660.00 = 5,865.20. Sum 11,665.20.
- Federal income tax after all credits = 11,665.20 - nonrefundable 0.00 - refundable 0.00 = 11,665.20.
- Social Security and Medicare wages: 105,000.00 - cafeteria plan and transit lines 3,440.00 = 101,560.00 (the 401(k) does not reduce these).
- Social Security tax: 6.2% x 101,560.00 = 6,296.72.
- Medicare tax: 1.45% x 101,560.00 = 1,472.62.
- Bracket: taxable income 77,060.00 sits in the 22% bracket, which ends at 105,700.00. Room left = 105,700.00 - 77,060.00 = 28,640.00.

### One paycheck
- Gross 4,038.46, paid every two weeks. Pretax lines: traditional 401(k) 323.08, HSA through payroll 92.31, health premium 40.00. Federal taxable wages = 4,038.46 - 455.39 = 3,583.07.
- Worksheet 1A, step 1: 3,583.07 x 26 = 93,159.82 a year. Add Step 4(a) 0.00. Subtract Step 4(b) 0.00 and line 1g 8,600.00 (not married filing jointly, Step 2 box not checked). Adjusted annual wage = 84,559.82.
- Step 2, annual table (standard schedule, single): the first 7,500.00 is at 0%. Then 10% x 12,400.00 = 1,240.00; 12% x 38,000.00 = 4,560.00; 22% x 26,659.82 = 5,865.16. Sum 11,665.16.
- 11,665.16 / 26 = 448.6600. Step 3: 0.00 / 26 = 0.0000. Step 4(c): 0.00. Withholding for this paycheck = 448.66.
- Social Security: 6.2% x 3,906.15 = 242.18. Medicare: 1.45% x 3,906.15 = 56.64.
- Net before state income tax = 4,038.46 - pretax 455.39 - federal withholding 448.66 - Social Security 242.18 - Medicare 56.64 - Roth 401(k) 323.08 = 2,512.51.
- Withholding for the year: 26 x 448.66 = 11,665.16.
- Refund or owed = federal income tax after credits 11,665.20 - withholding 11,665.16 = 0.04 (owed).

### W-2
- Box 1 = 105,000.00 - 11,840.00 = 93,160.00. Box 5 = 105,000.00 - 3,440.00 = 101,560.00. Box 3 = 101,560.00. Box 12: D (401(k)) 8,400.00, W (HSA) 2,400.00, AA (Roth 401(k)) 8,400.00.

### Other figures
- Net worth = 80,000.00 - 0.00 = 80,000.00.

## negative

Facts: single, age 31, New York City resident.

### Federal income tax
- Taxable wages (W-2 box 1): 46,800.00 - pretax (none) 0.00 = 46,800.00.
- Total income = 46,800.00.
- Adjustment, student loan interest: 2,040.00 paid, limit 2,500.00, income 46,800.00 is under the 85,000.00 start of the phase-out. Deduction = 2,040.00.
- Adjusted gross income (AGI) = 46,800.00 - 2,040.00 = 44,760.00.
- Standard deduction (single): 16,100.00.
- Taxable income = 44,760.00 - 16,100.00 = 28,660.00.
- Tax from the 2026 rate schedule (single): 10% x 12,400.00 = 1,240.00; 12% x 16,260.00 = 1,951.20. Sum 3,191.20.
- Federal income tax after all credits = 3,191.20 - nonrefundable 0.00 - refundable 0.00 = 3,191.20.
- Social Security and Medicare wages: 46,800.00 - cafeteria plan and transit lines 0.00 = 46,800.00 (the 401(k) does not reduce these).
- Social Security tax: 6.2% x 46,800.00 = 2,901.60.
- Medicare tax: 1.45% x 46,800.00 = 678.60.
- Bracket: taxable income 28,660.00 sits in the 12% bracket, which ends at 50,400.00. Room left = 50,400.00 - 28,660.00 = 21,740.00.

### New York State and New York City income tax
- New York AGI = federal AGI = 44,760.00 (no New York additions or subtractions in these facts).
- New York standard deduction (single): 8,000.00.
- New York taxable income = 44,760.00 - 8,000.00 = 36,760.00.
- New York rate schedule (single) on 36,760.00: 3.9% x 8,500.00 = 331.50; 4.4% x 3,200.00 = 140.80; 5.15% x 2,200.00 = 113.30; 5.4% x 22,860.00 = 1,234.44. Sum 1,820.04.
- New York State tax after credits = 1,820.04 - 0.00 = 1,820.04.
- New York City resident tax on 36,760.00: 3.078% x 12,000.00 = 369.36; 3.762% x 13,000.00 = 489.06; 3.819% x 11,760.00 = 449.11. Sum 1,307.53.
- City school tax credit, rate reduction amount: 21.00 + 0.228% x (36,760.00 - 12,000.00) = 77.45.
- City school tax credit, fixed amount (income 250,000.00 or less): 63.00.
- City household credit: income is above its limit. 0.00.
- New York City tax after credits = 1,307.53 - 140.45 = 1,167.08.

### One paycheck
- Gross 900.00, paid weekly. Pretax lines: none. Federal taxable wages = 900.00 - 0.00 = 900.00.
- Worksheet 1A, step 1: 900.00 x 52 = 46,800.00 a year. Add Step 4(a) 0.00. Subtract Step 4(b) 0.00 and line 1g 8,600.00 (not married filing jointly, Step 2 box not checked). Adjusted annual wage = 38,200.00.
- Step 2, annual table (standard schedule, single): the first 7,500.00 is at 0%. Then 10% x 12,400.00 = 1,240.00; 12% x 18,300.00 = 2,196.00. Sum 3,436.00.
- 3,436.00 / 52 = 66.0769. Step 3: 0.00 / 52 = 0.0000. Step 4(c): 0.00. Withholding for this paycheck = 66.08.
- Social Security: 6.2% x 900.00 = 55.80. Medicare: 1.45% x 900.00 = 13.05.
- New York disability (SDI): 0.5% x 900.00 = 4.50, at most 0.60 a week, which is 0.60 for this pay period: 0.60.
- New York Paid Family Leave: 0.432% x 900.00 = 3.89.
- Net before state income tax = 900.00 - pretax 0.00 - federal withholding 66.08 - Social Security 55.80 - Medicare 13.05 - SDI 0.60 - Paid Family Leave 3.89 - court order 75.00 = 685.58.
- Withholding for the year: 52 x 66.08 = 3,436.16.
- Refund or owed = federal income tax after credits 3,191.20 - withholding 3,436.16 = -244.96 (a refund).

### W-2
- Box 1 = 46,800.00 - 0.00 = 46,800.00. Box 5 = 46,800.00 - 0.00 = 46,800.00. Box 3 = 46,800.00. Box 12: D (401(k)) 0.00, W (HSA) 0.00, AA (Roth 401(k)) 0.00.

### Other figures
- Net worth = 140.00 - 53,400.00 = -53,260.00.

## single-parent

Facts: head of household, age 41, New York State resident outside the city.

### Federal income tax
- Taxable wages (W-2 box 1): 71,000.00 - pretax (traditional 401(k) 1,440.00, health premium 3,120.00) 4,560.00 = 66,440.00.
- Total income = 66,440.00.
- Adjusted gross income (AGI) = 66,440.00 - 0.00 = 66,440.00.
- Standard deduction (head of household): 24,150.00.
- Taxable income = 66,440.00 - 24,150.00 = 42,290.00.
- Tax from the 2026 rate schedule (head of household): 10% x 17,700.00 = 1,770.00; 12% x 24,590.00 = 2,950.80. Sum 4,720.80.
- Child and dependent care credit: 4,200.00 paid for 1 child. Expense limit 3,000.00, so 3,000.00 counts. Rate: 50% less 1 point for each 2,000.00 (or part) of AGI over 15,000.00, which is 26 points, but not below 35%: 35%. Second stage: AGI over 75,000.00 by 0.00, 0 points of 1 for each 2,000.00 (or part), not below 20%: 35%. Credit = 3,000.00 x 35% = 1,050.00.
- Tax left after the care credit: 3,670.80.
- Child tax credit: 1 x 2,200.00 + credit for other dependents 1 x 500.00 = 2,700.00. Phase-out: 50.00 for each 1,000.00 (or part) of AGI over 200,000.00: 0.00. Allowed: 2,700.00.
- All of it is used against tax (nonrefundable): 2,700.00. Tax left: 970.80.
- Federal income tax after all credits = 4,720.80 - nonrefundable 3,750.00 - refundable 0.00 = 970.80.
- Social Security and Medicare wages: 71,000.00 - cafeteria plan and transit lines 3,120.00 = 67,880.00 (the 401(k) does not reduce these).
- Social Security tax: 6.2% x 67,880.00 = 4,208.56.
- Medicare tax: 1.45% x 67,880.00 = 984.26.
- Bracket: taxable income 42,290.00 sits in the 12% bracket, which ends at 67,450.00. Room left = 67,450.00 - 42,290.00 = 25,160.00.

### New York State income tax
- New York AGI = federal AGI = 66,440.00 (no New York additions or subtractions in these facts).
- New York standard deduction (head of household): 11,200.00.
- Dependent exemptions: 2 x 1,000.00 = 2,000.00.
- New York taxable income = 66,440.00 - 11,200.00 - 2,000.00 = 53,240.00.
- New York rate schedule (head of household) on 53,240.00: 3.9% x 12,800.00 = 499.20; 4.4% x 4,850.00 = 213.40; 5.15% x 3,250.00 = 167.38; 5.4% x 32,340.00 = 1,746.36. Sum 2,626.34.
- Empire State child credit (2026: 1,000.00 for a child under 4, 500.00 for a child aged 4 to 16). The facts give no child under 4, so 1 x 500.00 = 500.00. It shrinks by 16.50 for each 1,000.00 (or part) of AGI over 75,000.00: 0 x 16.50 = 0.00. Credit = 500.00.
- New York child and dependent care credit (Form IT-216): New York AGI is 65,000.00 or more, so 20% of the federal credit as figured before the tax limit: 20% x 1,050.00 = 210.00.
- New York State tax after credits = 2,626.34 - 710.00 = 1,916.34.

### One paycheck
- Gross 2,730.77, paid every two weeks. Pretax lines: traditional 401(k) 55.38, health premium 120.00. Federal taxable wages = 2,730.77 - 175.38 = 2,555.39.
- Worksheet 1A, step 1: 2,555.39 x 26 = 66,440.14 a year. Add Step 4(a) 0.00. Subtract Step 4(b) 0.00 and line 1g 8,600.00 (not married filing jointly, Step 2 box not checked). Adjusted annual wage = 57,840.14.
- Step 2, annual table (standard schedule, head of household): the first 15,550.00 is at 0%. Then 10% x 17,700.00 = 1,770.00; 12% x 24,590.14 = 2,950.82. Sum 4,720.82.
- 4,720.82 / 26 = 181.5700. Step 3: 2,700.00 / 26 = 103.8462. Step 4(c): 0.00. Withholding for this paycheck = 77.72.
- Social Security: 6.2% x 2,610.77 = 161.87. Medicare: 1.45% x 2,610.77 = 37.86.
- New York disability (SDI): 0.5% x 2,730.77 = 13.65, at most 0.60 a week, which is 1.20 for this pay period: 1.20.
- New York Paid Family Leave: 0.432% x 2,730.77 = 11.80.
- Net before state income tax = 2,730.77 - pretax 175.38 - federal withholding 77.72 - Social Security 161.87 - Medicare 37.86 - SDI 1.20 - Paid Family Leave 11.80 = 2,264.94.
- Withholding for the year: 26 x 77.72 = 2,020.72.
- Refund or owed = federal income tax after credits 970.80 - withholding 2,020.72 = -1,049.92 (a refund).

### W-2
- Box 1 = 71,000.00 - 4,560.00 = 66,440.00. Box 5 = 71,000.00 - 3,120.00 = 67,880.00. Box 3 = 67,880.00. Box 12: D (401(k)) 1,440.00, W (HSA) 0.00, AA (Roth 401(k)) 0.00.

### Other figures
- Net worth = 23,300.00 - 3,900.00 = 19,400.00.

## near-retired

Facts: single, age 61, New York State resident outside the city.

### Federal income tax
- Taxable wages (W-2 box 1): 112,000.00 - pretax (traditional 401(k) 14,400.00, health premium 2,600.00) 17,000.00 = 95,000.00.
- Total income = 95,000.00.
- Adjusted gross income (AGI) = 95,000.00 - 0.00 = 95,000.00.
- Standard deduction (single): 16,100.00.
- State and local taxes: property tax 7,400.00 + state and city income tax for the year 4,472.12 (worked out below, used here in place of the amount withheld, which the facts do not give) = 11,872.12. Cap for 2026: 40,400.00. Allowed: 11,872.12.
- Itemized deductions = mortgage interest 2,170.00 + taxes 11,872.12 + gifts 0.00 = 14,042.12.
- The standard deduction is larger. Deduction used: 16,100.00 (standard).
- Taxable income = 95,000.00 - 16,100.00 = 78,900.00.
- Tax from the 2026 rate schedule (single): 10% x 12,400.00 = 1,240.00; 12% x 38,000.00 = 4,560.00; 22% x 28,500.00 = 6,270.00. Sum 12,070.00.
- Federal income tax after all credits = 12,070.00 - nonrefundable 0.00 - refundable 0.00 = 12,070.00.
- Social Security and Medicare wages: 112,000.00 - cafeteria plan and transit lines 2,600.00 = 109,400.00 (the 401(k) does not reduce these).
- Social Security tax: 6.2% x 109,400.00 = 6,782.80.
- Medicare tax: 1.45% x 109,400.00 = 1,586.30.
- Bracket: taxable income 78,900.00 sits in the 22% bracket, which ends at 105,700.00. Room left = 105,700.00 - 78,900.00 = 26,800.00.

### New York State income tax
- New York AGI = federal AGI = 95,000.00 (no New York additions or subtractions in these facts).
- New York itemized deductions (Form IT-196, the federal rules as they stood in 2017: no cap on property tax, state income tax not allowed): mortgage interest 2,170.00 + property tax 7,400.00 + gifts 0.00 = 9,570.00.
- New York standard deduction (single): 8,000.00. New York lets a filer itemize even with the federal standard deduction. Larger of the two: 9,570.00 (itemized).
- New York taxable income = 95,000.00 - 9,570.00 = 85,430.00.
- New York rate schedule (single) on 85,430.00: 3.9% x 8,500.00 = 331.50; 4.4% x 3,200.00 = 140.80; 5.15% x 2,200.00 = 113.30; 5.4% x 66,750.00 = 3,604.50; 5.9% x 4,780.00 = 282.02. Sum 4,472.12.
- New York State tax after credits = 4,472.12 - 0.00 = 4,472.12.

### One paycheck
- Gross 4,307.69, paid every two weeks. Pretax lines: traditional 401(k) 553.85, health premium 100.00. Federal taxable wages = 4,307.69 - 653.85 = 3,653.84.
- Worksheet 1A, step 1: 3,653.84 x 26 = 94,999.84 a year. Add Step 4(a) 0.00. Subtract Step 4(b) 0.00 and line 1g 8,600.00 (not married filing jointly, Step 2 box not checked). Adjusted annual wage = 86,399.84.
- Step 2, annual table (standard schedule, single): the first 7,500.00 is at 0%. Then 10% x 12,400.00 = 1,240.00; 12% x 38,000.00 = 4,560.00; 22% x 28,499.84 = 6,269.96. Sum 12,069.96.
- 12,069.96 / 26 = 464.2292. Step 3: 0.00 / 26 = 0.0000. Step 4(c): 0.00. Withholding for this paycheck = 464.23.
- Social Security: 6.2% x 4,207.69 = 260.88. Medicare: 1.45% x 4,207.69 = 61.01.
- New York disability (SDI): 0.5% x 4,307.69 = 21.54, at most 0.60 a week, which is 1.20 for this pay period: 1.20.
- New York Paid Family Leave: 0.432% x 4,307.69 = 18.61 (this is a paycheck before the yearly cap of 411.91 is reached).
- Net before state income tax = 4,307.69 - pretax 653.85 - federal withholding 464.23 - Social Security 260.88 - Medicare 61.01 - SDI 1.20 - Paid Family Leave 18.61 = 2,847.91.
- Withholding for the year: 26 x 464.23 = 12,069.98.
- Refund or owed = federal income tax after credits 12,070.00 - withholding 12,069.98 = 0.02 (owed).

### W-2
- Box 1 = 112,000.00 - 17,000.00 = 95,000.00. Box 5 = 112,000.00 - 2,600.00 = 109,400.00. Box 3 = 109,400.00. Box 12: D (401(k)) 14,400.00, W (HSA) 0.00, AA (Roth 401(k)) 0.00.

### Other figures
- Net worth = 1,010,000.00 - 62,000.00 = 948,000.00.
- Social Security claiming, born 1965: full retirement age is 67. Benefit at full retirement age 2,700.00 a month.
- Claim at 62: 60 months early. First 36 months at 5/9 of 1% each = 20%, the other 24 at 5/12 of 1% each = 10%. 2,700.00 x 70% = 1,890.00.
- Claim at 67: 2,700.00.
- Claim at 70: 36 months late, 2/3 of 1% each = 24%. 2,700.00 x 124% = 3,348.00.

## retired

Facts: single, age 78, a state with no income tax.

### Federal income tax
- Traditional IRA withdrawals: 18,000.00, all taxable.
- Social Security benefits: 25,200.00. Pub 915 worksheet: other income 18,000.00 + half of benefits 12,600.00 = 30,600.00 (provisional income). Base amounts for single: 25,000.00 and 34,000.00.
- Between the two base amounts: 50% x (30,600.00 - 25,000.00) = 2,800.00, and at most half the benefits 12,600.00. Taxable benefits = 2,800.00.
- Total income = 20,800.00.
- Adjusted gross income (AGI) = 20,800.00 - 0.00 = 20,800.00.
- Standard deduction (single): 16,100.00 + 1 x 2,050.00 for age 65 or older = 18,150.00.
- Senior deduction (2025 through 2028): 1 x 6,000.00 = 6,000.00. AGI is under 75,000.00, so no phase-out. It is on top of the deduction above.
- Taxable income = 20,800.00 - 18,150.00 - 6,000.00 = -3,350.00, which cannot go below 0: 0.00.
- Tax from the 2026 rate schedule (single): nothing is taxed. 0.00.
- Federal income tax after all credits = 0.00 - nonrefundable 0.00 - refundable 0.00 = 0.00.
- Bracket: taxable income 0.00 sits in the 10% bracket, which ends at 12,400.00. Room left = 12,400.00 - 0.00 = 12,400.00.

### Other figures
- Net worth = 694,000.00 - 0.00 = 694,000.00.
- Required withdrawal for 2026: Uniform Lifetime Table factor at age 78 is 22.0. 265,000.00 / 22.0 = 12,045.45. The 18,000.00 taken covers it.

## student

Facts: single, age 20, New York State resident outside the city.

### Federal income tax
- Taxable wages (W-2 box 1): 6,200.00 - pretax (none) 0.00 = 6,200.00.
- Total income = 6,200.00.
- Adjusted gross income (AGI) = 6,200.00 - 0.00 = 6,200.00.
- Standard deduction for a person who can be claimed as a dependent: the larger of 1,350.00 or earned income 6,200.00 + 450.00 = 6,650.00, and at most 16,100.00: 6,650.00.
- Taxable income = 6,200.00 - 6,650.00 = -450.00, which cannot go below 0: 0.00.
- Tax from the 2026 rate schedule (single): nothing is taxed. 0.00.
- Federal income tax after all credits = 0.00 - nonrefundable 0.00 - refundable 0.00 = 0.00.
- Social Security and Medicare wages: 6,200.00 - cafeteria plan and transit lines 0.00 = 6,200.00 (the 401(k) does not reduce these).
- Social Security tax: 6.2% x 6,200.00 = 384.40.
- Medicare tax: 1.45% x 6,200.00 = 89.90.
- Bracket: taxable income 0.00 sits in the 10% bracket, which ends at 12,400.00. Room left = 12,400.00 - 0.00 = 12,400.00.

### New York State income tax
- New York AGI = federal AGI = 6,200.00 (no New York additions or subtractions in these facts).
- New York standard deduction (single, can be claimed as a dependent): 3,100.00.
- New York taxable income = 6,200.00 - 3,100.00 = 3,100.00.
- New York rate schedule (single) on 3,100.00: 3.9% x 3,100.00 = 120.90. Sum 120.90.
- New York State tax after credits = 120.90 - 0.00 = 120.90.

### One paycheck
- Gross 238.46, paid every two weeks. Pretax lines: none. Federal taxable wages = 238.46 - 0.00 = 238.46.
- Worksheet 1A, step 1: 238.46 x 26 = 6,199.96 a year. Add Step 4(a) 0.00. Subtract Step 4(b) 0.00 and line 1g 8,600.00 (not married filing jointly, Step 2 box not checked). Adjusted annual wage = 0.00.
- Step 2, annual table (standard schedule, single): the first 7,500.00 is at 0%. Then nothing is taxed. 0.00.
- 0.00 / 26 = 0.0000. Step 3: 0.00 / 26 = 0.0000. Step 4(c): 0.00. Withholding for this paycheck = 0.00.
- Social Security: 6.2% x 238.46 = 14.78. Medicare: 1.45% x 238.46 = 3.46.
- New York disability (SDI): 0.5% x 238.46 = 1.19, at most 0.60 a week, which is 1.20 for this pay period: 1.19.
- New York Paid Family Leave: 0.432% x 238.46 = 1.03.
- Net before state income tax = 238.46 - pretax 0.00 - federal withholding 0.00 - Social Security 14.78 - Medicare 3.46 - SDI 1.19 - Paid Family Leave 1.03 = 218.00.
- Withholding for the year: 26 x 0.00 = 0.00.
- Refund or owed = federal income tax after credits 0.00 - withholding 0.00 = 0.00 (even).

### W-2
- Box 1 = 6,200.00 - 0.00 = 6,200.00. Box 5 = 6,200.00 - 0.00 = 6,200.00. Box 3 = 6,200.00. Box 12: D (401(k)) 0.00, W (HSA) 0.00, AA (Roth 401(k)) 0.00.

### Other figures
- Net worth = 1,200.00 - 18,000.00 = -16,800.00.

## high-spender

Facts: single, age 35, New York City resident.

### Federal income tax
- Taxable wages (W-2 box 1): 190,000.00 - pretax (traditional 401(k) 12,000.00, health premium 1,820.00) 13,820.00 = 176,180.00.
- Total income = 176,180.00.
- Adjusted gross income (AGI) = 176,180.00 - 0.00 = 176,180.00.
- Standard deduction (single): 16,100.00.
- Taxable income = 176,180.00 - 16,100.00 = 160,080.00.
- Tax from the 2026 rate schedule (single): 10% x 12,400.00 = 1,240.00; 12% x 38,000.00 = 4,560.00; 22% x 55,300.00 = 12,166.00; 24% x 54,380.00 = 13,051.20. Sum 31,017.20.
- Federal income tax after all credits = 31,017.20 - nonrefundable 0.00 - refundable 0.00 = 31,017.20.
- Social Security and Medicare wages: 190,000.00 - cafeteria plan and transit lines 1,820.00 = 188,180.00 (the 401(k) does not reduce these).
- Social Security tax: 6.2% x 184,500.00 (the 184,500.00 wage base) = 11,439.00.
- Medicare tax: 1.45% x 188,180.00 = 2,728.61.
- Bracket: taxable income 160,080.00 sits in the 24% bracket, which ends at 201,775.00. Room left = 201,775.00 - 160,080.00 = 41,695.00.

### New York State and New York City income tax
- New York AGI = federal AGI = 176,180.00 (no New York additions or subtractions in these facts).
- New York standard deduction (single): 8,000.00.
- New York taxable income = 176,180.00 - 8,000.00 = 168,180.00.
- New York rate schedule (single) on 168,180.00: 3.9% x 8,500.00 = 331.50; 4.4% x 3,200.00 = 140.80; 5.15% x 2,200.00 = 113.30; 5.4% x 66,750.00 = 3,604.50; 5.9% x 87,530.00 = 5,164.27. Sum 9,354.37.
- New York AGI 176,180.00 is above 107,650.00, so the tax computation worksheet takes back the benefit of the lower rates. Flat tax: 5.9% x 168,180.00 = 9,922.62. Difference from the schedule: 568.25. Share taken back: (176,180.00 - 107,650.00) / 50,000 = 1.0000 (at most 1). 568.25 x 1.0000 = 568.25. New York tax = 9,922.62.
- New York State tax after credits = 9,922.62 - 0.00 = 9,922.62.
- New York City resident tax on 168,180.00: 3.078% x 12,000.00 = 369.36; 3.762% x 13,000.00 = 489.06; 3.819% x 25,000.00 = 954.75; 3.876% x 118,180.00 = 4,580.66. Sum 6,393.83.
- City school tax credit, rate reduction amount: 21.00 + 0.228% x (168,180.00 - 12,000.00) = 377.09.
- City school tax credit, fixed amount (income 250,000.00 or less): 63.00.
- City household credit: income is above its limit. 0.00.
- New York City tax after credits = 6,393.83 - 440.09 = 5,953.74.

### One paycheck
- Gross 7,307.69, paid every two weeks. Pretax lines: traditional 401(k) 461.54, health premium 70.00. Federal taxable wages = 7,307.69 - 531.54 = 6,776.15.
- Worksheet 1A, step 1: 6,776.15 x 26 = 176,179.90 a year. Add Step 4(a) 0.00. Subtract Step 4(b) 0.00 and line 1g 8,600.00 (not married filing jointly, Step 2 box not checked). Adjusted annual wage = 167,579.90.
- Step 2, annual table (standard schedule, single): the first 7,500.00 is at 0%. Then 10% x 12,400.00 = 1,240.00; 12% x 38,000.00 = 4,560.00; 22% x 55,300.00 = 12,166.00; 24% x 54,379.90 = 13,051.18. Sum 31,017.18.
- 31,017.18 / 26 = 1192.9685. Step 3: 0.00 / 26 = 0.0000. Step 4(c): 0.00. Withholding for this paycheck = 1,192.97.
- Social Security: 6.2% x 7,237.69 = 448.74. Medicare: 1.45% x 7,237.69 = 104.95.
- New York disability (SDI): 0.5% x 7,307.69 = 36.54, at most 0.60 a week, which is 1.20 for this pay period: 1.20.
- New York Paid Family Leave: 0.432% x 7,307.69 = 31.57 (this is a paycheck before the yearly cap of 411.91 is reached).
- Net before state income tax = 7,307.69 - pretax 531.54 - federal withholding 1,192.97 - Social Security 448.74 - Medicare 104.95 - SDI 1.20 - Paid Family Leave 31.57 = 4,996.72.
- Withholding for the year: 26 x 1,192.97 = 31,017.22.
- Refund or owed = federal income tax after credits 31,017.20 - withholding 31,017.22 = -0.02 (a refund).

### W-2
- Box 1 = 190,000.00 - 13,820.00 = 176,180.00. Box 5 = 190,000.00 - 1,820.00 = 188,180.00. Box 3 = the wage base 184,500.00. Box 12: D (401(k)) 12,000.00, W (HSA) 0.00, AA (Roth 401(k)) 0.00.

### Other figures
- Net worth = 119,000.00 - 0.00 = 119,000.00.

## unsure

Facts: single, age 30, a state with no income tax.

### Federal income tax
- Taxable wages (W-2 box 1): 56,000.00 - pretax (none) 0.00 = 56,000.00.
- Total income = 56,000.00.
- Adjusted gross income (AGI) = 56,000.00 - 0.00 = 56,000.00.
- Standard deduction (single): 16,100.00.
- Taxable income = 56,000.00 - 16,100.00 = 39,900.00.
- Tax from the 2026 rate schedule (single): 10% x 12,400.00 = 1,240.00; 12% x 27,500.00 = 3,300.00. Sum 4,540.00.
- Federal income tax after all credits = 4,540.00 - nonrefundable 0.00 - refundable 0.00 = 4,540.00.
- Social Security and Medicare wages: 56,000.00 - cafeteria plan and transit lines 0.00 = 56,000.00 (the 401(k) does not reduce these).
- Social Security tax: 6.2% x 56,000.00 = 3,472.00.
- Medicare tax: 1.45% x 56,000.00 = 812.00.
- Bracket: taxable income 39,900.00 sits in the 12% bracket, which ends at 50,400.00. Room left = 50,400.00 - 39,900.00 = 10,500.00.

### One paycheck
- Gross 4,666.67, paid monthly. Pretax lines: none. Federal taxable wages = 4,666.67 - 0.00 = 4,666.67.
- Worksheet 1A, step 1: 4,666.67 x 12 = 56,000.04 a year. Add Step 4(a) 0.00. Subtract Step 4(b) 0.00 and line 1g 8,600.00 (not married filing jointly, Step 2 box not checked). Adjusted annual wage = 47,400.04.
- Step 2, annual table (standard schedule, single): the first 7,500.00 is at 0%. Then 10% x 12,400.00 = 1,240.00; 12% x 27,500.04 = 3,300.00. Sum 4,540.00.
- 4,540.00 / 12 = 378.3333. Step 3: 0.00 / 12 = 0.0000. Step 4(c): 0.00. Withholding for this paycheck = 378.33.
- Social Security: 6.2% x 4,666.67 = 289.33. Medicare: 1.45% x 4,666.67 = 67.67.
- Net before state income tax = 4,666.67 - pretax 0.00 - federal withholding 378.33 - Social Security 289.33 - Medicare 67.67 = 3,931.34.
- Withholding for the year: 12 x 378.33 = 4,539.96.
- Refund or owed = federal income tax after credits 4,540.00 - withholding 4,539.96 = 0.04 (owed).

### W-2
- Box 1 = 56,000.00 - 0.00 = 56,000.00. Box 5 = 56,000.00 - 0.00 = 56,000.00. Box 3 = 56,000.00. Box 12: D (401(k)) 0.00, W (HSA) 0.00, AA (Roth 401(k)) 0.00.

### Other figures
- Net worth = 2,000.00 - 9,000.00 = -7,000.00.

## three-adults

Facts: married filing jointly, age 44 and 43, New York State resident outside the city.

### Federal income tax
- Taxable wages (W-2 box 1), first person: 88,000.00 - pretax (traditional 401(k) 3,600.00, health premium 4,160.00) 7,760.00 = 80,240.00.
- Taxable wages, spouse: 64,000.00 - pretax (none) 0.00 = 64,000.00.
- Total income = 144,240.00.
- Adjusted gross income (AGI) = 144,240.00 - 0.00 = 144,240.00.
- Standard deduction (married filing jointly): 32,200.00.
- State and local taxes: property tax 8,200.00 + state and city income tax for the year 6,355.18 (worked out below, used here in place of the amount withheld, which the facts do not give) = 14,555.18. Cap for 2026: 40,400.00. Allowed: 14,555.18.
- Itemized deductions = mortgage interest 16,700.00 + taxes 14,555.18 + gifts 0.00 = 31,255.18.
- The standard deduction is larger. Deduction used: 32,200.00 (standard).
- Taxable income = 144,240.00 - 32,200.00 = 112,040.00.
- Tax from the 2026 rate schedule (married filing jointly): 10% x 24,800.00 = 2,480.00; 12% x 76,000.00 = 9,120.00; 22% x 11,240.00 = 2,472.80. Sum 14,072.80.
- Federal income tax after all credits = 14,072.80 - nonrefundable 0.00 - refundable 0.00 = 14,072.80.
- Social Security and Medicare wages, first person: 88,000.00 - cafeteria plan and transit lines 4,160.00 = 83,840.00 (the 401(k) does not reduce these). Spouse: 64,000.00 - 0.00 = 64,000.00.
- Social Security tax: 6.2% x 83,840.00 = 5,198.08; spouse 6.2% x 64,000.00 = 3,968.00; together 9,166.08.
- Medicare tax: 1.45% x 147,840.00 = 2,143.68.
- Bracket: taxable income 112,040.00 sits in the 22% bracket, which ends at 211,400.00. Room left = 211,400.00 - 112,040.00 = 99,360.00.

### New York State income tax
- New York AGI = federal AGI = 144,240.00 (no New York additions or subtractions in these facts).
- New York itemized deductions (Form IT-196, the federal rules as they stood in 2017: no cap on property tax, state income tax not allowed): mortgage interest 16,700.00 + property tax 8,200.00 + gifts 0.00 = 24,900.00.
- New York standard deduction (married filing jointly): 16,050.00. New York lets a filer itemize even with the federal standard deduction. Larger of the two: 24,900.00 (itemized).
- New York taxable income = 144,240.00 - 24,900.00 = 119,340.00.
- New York rate schedule (married filing jointly) on 119,340.00: 3.9% x 17,150.00 = 668.85; 4.4% x 6,450.00 = 283.80; 5.15% x 4,300.00 = 221.45; 5.4% x 91,440.00 = 4,937.76. Sum 6,111.86.
- New York AGI 144,240.00 is above 107,650.00, so the tax computation worksheet takes back the benefit of the lower rates. Flat tax: 5.4% x 119,340.00 = 6,444.36. Difference from the schedule: 332.50. Share taken back: (144,240.00 - 107,650.00) / 50,000 = 0.7318. 332.50 x 0.7318 = 243.32. New York tax = 6,355.18.
- New York State tax after credits = 6,355.18 - 0.00 = 6,355.18.

### One paycheck
- Gross 3,384.62, paid every two weeks. Pretax lines: traditional 401(k) 138.46, health premium 160.00. Federal taxable wages = 3,384.62 - 298.46 = 3,086.16.
- Worksheet 1A, step 1: 3,086.16 x 26 = 80,240.16 a year. Add Step 4(a) 0.00. Subtract Step 4(b) 0.00 and line 1g 0.00 (the Step 2 box is checked, so 0). Adjusted annual wage = 80,240.16.
- Step 2, annual table (Step 2 checkbox schedule, married filing jointly): the first 16,100.00 is at 0%. Then 10% x 12,400.00 = 1,240.00; 12% x 38,000.00 = 4,560.00; 22% x 13,740.16 = 3,022.84. Sum 8,822.84.
- 8,822.84 / 26 = 339.3400. Step 3: 0.00 / 26 = 0.0000. Step 4(c): 0.00. Withholding for this paycheck = 339.34.
- Social Security: 6.2% x 3,224.62 = 199.93. Medicare: 1.45% x 3,224.62 = 46.76.
- New York disability (SDI): 0.5% x 3,384.62 = 16.92, at most 0.60 a week, which is 1.20 for this pay period: 1.20.
- New York Paid Family Leave: 0.432% x 3,384.62 = 14.62.
- Net before state income tax = 3,384.62 - pretax 298.46 - federal withholding 339.34 - Social Security 199.93 - Medicare 46.76 - SDI 1.20 - Paid Family Leave 14.62 = 2,484.31.
- Withholding for the year (first person only): 26 x 339.34 = 8,822.84.
- The spouse's withholding is not in the facts, so no refund or owed figure is given.

### W-2 (first person)
- Box 1 = 88,000.00 - 7,760.00 = 80,240.00. Box 5 = 88,000.00 - 4,160.00 = 83,840.00. Box 3 = 83,840.00. Box 12: D (401(k)) 3,600.00, W (HSA) 0.00, AA (Roth 401(k)) 0.00.

### Other figures
- Net worth = 520,200.00 - 268,000.00 = 252,200.00.

## no-income

Facts: single, age 52, a state with no income tax.

### Federal income tax
- Interest: 1,640.00.
- Total income = 1,640.00.
- Adjusted gross income (AGI) = 1,640.00 - 0.00 = 1,640.00.
- Standard deduction (single): 16,100.00.
- Taxable income = 1,640.00 - 16,100.00 = -14,460.00, which cannot go below 0: 0.00.
- Tax from the 2026 rate schedule (single): nothing is taxed. 0.00.
- Federal income tax after all credits = 0.00 - nonrefundable 0.00 - refundable 0.00 = 0.00.
- Bracket: taxable income 0.00 sits in the 10% bracket, which ends at 12,400.00. Room left = 12,400.00 - 0.00 = 12,400.00.

### Other figures
- Net worth = 132,100.00 - 0.00 = 132,100.00.

## high-income

Facts: married filing jointly, age 45 and 44, New York City resident.

### Federal income tax
- Taxable wages (W-2 box 1), first person: 480,000.00 - pretax (traditional 401(k) 24,500.00, health premium 6,000.00) 30,500.00 = 449,500.00.
- Taxable wages, spouse: 240,000.00 - pretax (traditional 401(k) 24,500.00) 24,500.00 = 215,500.00.
- Total income = 665,000.00.
- Adjusted gross income (AGI) = 665,000.00 - 0.00 = 665,000.00.
- Standard deduction (married filing jointly): 32,200.00.
- Mortgage interest limit (loan from 2021, limit 750,000.00): 63,250.00 x 750,000 / 1,150,000.00 = 41,250.00.
- State and local taxes: property tax 31,000.00 + state and city income tax for the year 66,197.99 (worked out below, used here in place of the amount withheld, which the facts do not give) = 97,197.99. Cap for 2026: 40,400.00, less 30% x (665,000.00 - 505,000.00) = 48,000.00, but not below 10,000.00: 10,000.00. Allowed: 10,000.00.
- Gifts to charity: 12,000.00 less the new floor of 0.5% of AGI (3,325.00) = 8,675.00.
- Itemized deductions = mortgage interest 41,250.00 + taxes 10,000.00 + gifts 8,675.00 = 59,925.00.
- Itemizing is larger. Deduction used: 59,925.00 (itemized).
- Taxable income = 665,000.00 - 59,925.00 = 605,075.00.
- Tax from the 2026 rate schedule (married filing jointly): 10% x 24,800.00 = 2,480.00; 12% x 76,000.00 = 9,120.00; 22% x 110,600.00 = 24,332.00; 24% x 192,150.00 = 46,116.00; 32% x 108,900.00 = 34,848.00; 35% x 92,625.00 = 32,418.75. Sum 149,314.75.
- Child tax credit: 2 x 2,200.00 = 4,400.00. Phase-out: 50.00 for each 1,000.00 (or part) of AGI over 400,000.00: 13,250.00. Allowed: 0.00.
- All of it is used against tax (nonrefundable): 0.00. Tax left: 149,314.75.
- Federal income tax after all credits = 149,314.75 - nonrefundable 0.00 - refundable 0.00 = 149,314.75.
- Social Security and Medicare wages, first person: 480,000.00 - cafeteria plan and transit lines 6,000.00 = 474,000.00 (the 401(k) does not reduce these). Spouse: 240,000.00 - 0.00 = 240,000.00.
- Social Security tax: 6.2% x 184,500.00 (the 184,500.00 wage base) = 11,439.00; spouse 6.2% x 184,500.00 (the wage base) = 11,439.00; together 22,878.00.
- Medicare tax: 1.45% x 714,000.00 = 10,353.00.
- Additional Medicare tax: 0.9% x (714,000.00 - 250,000.00) = 4,176.00.
- Bracket: taxable income 605,075.00 sits in the 35% bracket, which ends at 768,700.00. Room left = 768,700.00 - 605,075.00 = 163,625.00.

### New York State and New York City income tax
- New York AGI = federal AGI = 665,000.00 (no New York additions or subtractions in these facts).
- New York itemized deductions (Form IT-196, the federal rules as they stood in 2017: no cap on property tax, state income tax not allowed): mortgage interest 63,250.00 x 1,000,000 / 1,150,000.00 = 55,000.00 (New York keeps the older 1,000,000.00 loan limit) + property tax 31,000.00 + gifts 12,000.00 = 98,000.00. Older federal limit kept by New York: 3% x (665,000.00 - 313,800.00) = 10,536.00, leaving 87,464.00. New York adjustment for AGI between 475,000.00 and 1,000,000.00: take away 50%, leaving 43,732.00.
- New York standard deduction (married filing jointly): 16,050.00. New York lets a filer itemize even with the federal standard deduction. Larger of the two: 43,732.00 (itemized).
- Dependent exemptions: 2 x 1,000.00 = 2,000.00.
- New York taxable income = 665,000.00 - 43,732.00 - 2,000.00 = 619,268.00.
- New York rate schedule (married filing jointly) on 619,268.00: 3.9% x 17,150.00 = 668.85; 4.4% x 6,450.00 = 283.80; 5.15% x 4,300.00 = 221.45; 5.4% x 133,650.00 = 7,217.10; 5.9% x 161,650.00 = 9,537.35; 6.85% x 296,068.00 = 20,280.66. Sum 38,209.21.
- New York AGI is far above the line where the lower rates are fully taken back (tax computation worksheet). The tax is the flat top rate that applies: 6.85% x 619,268.00 = 42,419.86.
- Empire State child credit (2026: 1,000.00 for a child under 4, 500.00 for a child aged 4 to 16). The facts give no child under 4, so 2 x 500.00 = 1,000.00. It shrinks by 16.50 for each 1,000.00 (or part) of AGI over 110,000.00: 555 x 16.50 = 9,157.50. Credit = 0.00.
- New York State tax after credits = 42,419.86 - 0.00 = 42,419.86.
- New York City resident tax on 619,268.00: 3.078% x 21,600.00 = 664.85; 3.762% x 23,400.00 = 880.31; 3.819% x 45,000.00 = 1,718.55; 3.876% x 529,268.00 = 20,514.43. Sum 23,778.13.
- City school tax credit, rate reduction amount: not allowed, income is over 500,000.00.
- City school tax credit, fixed amount: not allowed, income is over 250,000.00.
- City household credit: income is above its limit. 0.00.
- New York City tax after credits = 23,778.13 - 0.00 = 23,778.13.

### One paycheck
- Gross 20,000.00, paid twice a month. Pretax lines: traditional 401(k) 1,020.83, health premium 250.00. Federal taxable wages = 20,000.00 - 1,270.83 = 18,729.17.
- Worksheet 1A, step 1: 18,729.17 x 24 = 449,500.08 a year. Add Step 4(a) 0.00. Subtract Step 4(b) 0.00 and line 1g 0.00 (the Step 2 box is checked, so 0). Adjusted annual wage = 449,500.08.
- Step 2, annual table (Step 2 checkbox schedule, married filing jointly): the first 16,100.00 is at 0%. Then 10% x 12,400.00 = 1,240.00; 12% x 38,000.00 = 4,560.00; 22% x 55,300.00 = 12,166.00; 24% x 96,075.00 = 23,058.00; 32% x 54,450.00 = 17,424.00; 35% x 128,125.00 = 44,843.75; 37% x 49,050.08 = 18,148.53. Sum 121,440.28.
- 121,440.28 / 24 = 5060.0117. Step 3: 0.00 / 24 = 0.0000. Step 4(c): 0.00. Withholding for this paycheck = 5,060.01.
- Social Security: 6.2% x 19,750.00 = 1,224.50. Medicare: 1.45% x 19,750.00 = 286.38.
- New York disability (SDI): 0.5% x 20,000.00 = 100.00, at most 0.60 a week, which is 1.30 for this pay period: 1.30.
- New York Paid Family Leave: 0.432% x 20,000.00 = 86.40 (this is a paycheck before the yearly cap of 411.91 is reached).
- Net before state income tax = 20,000.00 - pretax 1,270.83 - federal withholding 5,060.01 - Social Security 1,224.50 - Medicare 286.38 - SDI 1.30 - Paid Family Leave 86.40 = 12,070.58.
- Withholding for the year (first person only): 24 x 5,060.01 = 121,440.24.
- The spouse's withholding is not in the facts, so no refund or owed figure is given.

### W-2 (first person)
- Box 1 = 480,000.00 - 30,500.00 = 449,500.00. Box 5 = 480,000.00 - 6,000.00 = 474,000.00. Box 3 = the wage base 184,500.00. Box 12: D (401(k)) 24,500.00, W (HSA) 0.00, AA (Roth 401(k)) 0.00.

### Other figures
- Net worth = 4,194,000.00 - 1,150,000.00 = 3,044,000.00.

## two-states

Facts: single, age 36, lives in New Jersey, works in New York State.

### Federal income tax
- Taxable wages (W-2 box 1): 104,000.00 - pretax (traditional 401(k) 4,800.00, health premium 1,560.00) 6,360.00 = 97,640.00.
- Total income = 97,640.00.
- Adjusted gross income (AGI) = 97,640.00 - 0.00 = 97,640.00.
- Standard deduction (single): 16,100.00.
- Taxable income = 97,640.00 - 16,100.00 = 81,540.00.
- Tax from the 2026 rate schedule (single): 10% x 12,400.00 = 1,240.00; 12% x 38,000.00 = 4,560.00; 22% x 31,140.00 = 6,850.80. Sum 12,650.80.
- Federal income tax after all credits = 12,650.80 - nonrefundable 0.00 - refundable 0.00 = 12,650.80.
- Social Security and Medicare wages: 104,000.00 - cafeteria plan and transit lines 1,560.00 = 102,440.00 (the 401(k) does not reduce these).
- Social Security tax: 6.2% x 102,440.00 = 6,351.28.
- Medicare tax: 1.45% x 102,440.00 = 1,485.38.
- Bracket: taxable income 81,540.00 sits in the 22% bracket, which ends at 105,700.00. Room left = 105,700.00 - 81,540.00 = 24,160.00.

### State income tax (New York and New Jersey)
New York taxes a nonresident on New York wages (Form IT-203). All the wages are earned in New York, so the income share is 100% and the tax is the same as a resident would figure on this income.
- New York AGI = federal AGI = 97,640.00 (no New York additions or subtractions in these facts).
- New York standard deduction (single): 8,000.00.
- New York taxable income = 97,640.00 - 8,000.00 = 89,640.00.
- New York rate schedule (single) on 89,640.00: 3.9% x 8,500.00 = 331.50; 4.4% x 3,200.00 = 140.80; 5.15% x 2,200.00 = 113.30; 5.4% x 66,750.00 = 3,604.50; 5.9% x 8,990.00 = 530.41. Sum 4,720.51.
- New York State tax after credits = 4,720.51 - 0.00 = 4,720.51.
- New Jersey (resident, Form NJ-1040): New Jersey wages = 104,000.00 - 401(k) 4,800.00 = 99,200.00. New Jersey taxes the health premium taken from pay (it does not follow section 125 for a salary reduction).
- Personal exemption 1,000.00. New Jersey taxable income = 98,200.00. No property tax deduction or credit is taken because the facts give no rent or property tax.
- New Jersey tax (single): 1.4% x 20,000.00 = 280.00; 1.75% x 15,000.00 = 262.50; 3.5% x 5,000.00 = 175.00; 5.525% x 35,000.00 = 1,933.75; 6.37% x 23,200.00 = 1,477.84. Sum 4,129.09.
- Credit for tax paid to New York (Schedule NJ-COJ): income taxed by both = 97,640.00 (New York does not tax the health premium). Share = 97,640.00 / 99,200.00 = 0.984274. Limit = 4,129.09 x 0.984274 = 4,064.16. New York tax paid = 4,720.51. Credit = the smaller = 4,064.16.
- New Jersey tax after the credit = 4,129.09 - 4,064.16 = 64.93.
- State income tax for the two states together = 4,720.51 + 64.93 = 4,785.44.

### One paycheck
- Gross 4,000.00, paid every two weeks. Pretax lines: traditional 401(k) 184.62, health premium 60.00. Federal taxable wages = 4,000.00 - 244.62 = 3,755.38.
- Worksheet 1A, step 1: 3,755.38 x 26 = 97,639.88 a year. Add Step 4(a) 0.00. Subtract Step 4(b) 0.00 and line 1g 8,600.00 (not married filing jointly, Step 2 box not checked). Adjusted annual wage = 89,039.88.
- Step 2, annual table (standard schedule, single): the first 7,500.00 is at 0%. Then 10% x 12,400.00 = 1,240.00; 12% x 38,000.00 = 4,560.00; 22% x 31,139.88 = 6,850.77. Sum 12,650.77.
- 12,650.77 / 26 = 486.5681. Step 3: 0.00 / 26 = 0.0000. Step 4(c): 0.00. Withholding for this paycheck = 486.57.
- Social Security: 6.2% x 3,940.00 = 244.28. Medicare: 1.45% x 3,940.00 = 57.13.
- New York disability (SDI): 0.5% x 4,000.00 = 20.00, at most 0.60 a week, which is 1.20 for this pay period: 1.20.
- New York Paid Family Leave: 0.432% x 4,000.00 = 17.28 (this is a paycheck before the yearly cap of 411.91 is reached).
- Net before state income tax = 4,000.00 - pretax 244.62 - federal withholding 486.57 - Social Security 244.28 - Medicare 57.13 - SDI 1.20 - Paid Family Leave 17.28 = 2,948.92.
- Withholding for the year: 26 x 486.57 = 12,650.82.
- Refund or owed = federal income tax after credits 12,650.80 - withholding 12,650.82 = -0.02 (a refund).

### W-2
- Box 1 = 104,000.00 - 6,360.00 = 97,640.00. Box 5 = 104,000.00 - 1,560.00 = 102,440.00. Box 3 = 102,440.00. Box 12: D (401(k)) 4,800.00, W (HSA) 0.00, AA (Roth 401(k)) 0.00.

### Other figures
- Net worth = 68,800.00 - 17,500.00 = 51,300.00.

## job-change

Facts: single, age 33, New York City resident.

### Federal income tax
- Taxable wages (W-2 box 1): 114,000.00 - pretax (traditional 401(k) 5,280.00, health premium 1,560.00) 6,840.00 = 107,160.00.
- Total income = 107,160.00.
- Student loan interest 563.00: income before this deduction is 107,160.00, above the 100,000.00 end of the 2026 phase-out for a single filer (85,000.00 to 100,000.00). Deduction = 0.00.
- Adjusted gross income (AGI) = 107,160.00 - 0.00 = 107,160.00.
- Standard deduction (single): 16,100.00.
- Taxable income = 107,160.00 - 16,100.00 = 91,060.00.
- Tax from the 2026 rate schedule (single): 10% x 12,400.00 = 1,240.00; 12% x 38,000.00 = 4,560.00; 22% x 40,660.00 = 8,945.20. Sum 14,745.20.
- Federal income tax after all credits = 14,745.20 - nonrefundable 0.00 - refundable 0.00 = 14,745.20.
- Social Security and Medicare wages: 114,000.00 - cafeteria plan and transit lines 1,560.00 = 112,440.00 (the 401(k) does not reduce these).
- Social Security tax: 6.2% x 112,440.00 = 6,971.28.
- Medicare tax: 1.45% x 112,440.00 = 1,630.38.
- Bracket: taxable income 91,060.00 sits in the 22% bracket, which ends at 105,700.00. Room left = 105,700.00 - 91,060.00 = 14,640.00.

### New York State and New York City income tax
- New York AGI = federal AGI = 107,160.00 (no New York additions or subtractions in these facts).
- New York standard deduction (single): 8,000.00.
- New York taxable income = 107,160.00 - 8,000.00 = 99,160.00.
- New York rate schedule (single) on 99,160.00: 3.9% x 8,500.00 = 331.50; 4.4% x 3,200.00 = 140.80; 5.15% x 2,200.00 = 113.30; 5.4% x 66,750.00 = 3,604.50; 5.9% x 18,510.00 = 1,092.09. Sum 5,282.19.
- New York State tax after credits = 5,282.19 - 0.00 = 5,282.19.
- New York City resident tax on 99,160.00: 3.078% x 12,000.00 = 369.36; 3.762% x 13,000.00 = 489.06; 3.819% x 25,000.00 = 954.75; 3.876% x 49,160.00 = 1,905.44. Sum 3,718.61.
- City school tax credit, rate reduction amount: 21.00 + 0.228% x (99,160.00 - 12,000.00) = 219.72.
- City school tax credit, fixed amount (income 250,000.00 or less): 63.00.
- City household credit: income is above its limit. 0.00.
- New York City tax after credits = 3,718.61 - 282.72 = 3,435.89.

### One paycheck
The paycheck asked for is one of job B. Job A is worked too, because the year's withholding needs it.
- Job A (January to June). Gross 3,692.31, paid every two weeks. Pretax lines: health premium 60.00. Federal taxable wages = 3,692.31 - 60.00 = 3,632.31.
- Worksheet 1A, step 1: 3,632.31 x 26 = 94,440.06 a year. Add Step 4(a) 0.00. Subtract Step 4(b) 0.00 and line 1g 8,600.00 (not married filing jointly, Step 2 box not checked). Adjusted annual wage = 85,840.06.
- Step 2, annual table (standard schedule, single): the first 7,500.00 is at 0%. Then 10% x 12,400.00 = 1,240.00; 12% x 38,000.00 = 4,560.00; 22% x 27,940.06 = 6,146.81. Sum 11,946.81.
- 11,946.81 / 26 = 459.4927. Step 3: 0.00 / 26 = 0.0000. Step 4(c): 0.00. Withholding for this paycheck = 459.49.
- Social Security: 6.2% x 3,632.31 = 225.20. Medicare: 1.45% x 3,632.31 = 52.67.
- New York disability (SDI): 0.5% x 3,692.31 = 18.46, at most 0.60 a week, which is 1.20 for this pay period: 1.20.
- New York Paid Family Leave: 0.432% x 3,692.31 = 15.95.
- Net before state income tax = 3,692.31 - pretax 60.00 - federal withholding 459.49 - Social Security 225.20 - Medicare 52.67 - SDI 1.20 - Paid Family Leave 15.95 = 2,877.80.
- Job B (July to December). Gross 5,076.92, paid every two weeks. Pretax lines: traditional 401(k) 406.15, health premium 60.00. Federal taxable wages = 5,076.92 - 466.15 = 4,610.77.
- Worksheet 1A, step 1: 4,610.77 x 26 = 119,880.02 a year. Add Step 4(a) 0.00. Subtract Step 4(b) 0.00 and line 1g 8,600.00 (not married filing jointly, Step 2 box not checked). Adjusted annual wage = 111,280.02.
- Step 2, annual table (standard schedule, single): the first 7,500.00 is at 0%. Then 10% x 12,400.00 = 1,240.00; 12% x 38,000.00 = 4,560.00; 22% x 53,380.02 = 11,743.60. Sum 17,543.60.
- 17,543.60 / 26 = 674.7538. Step 3: 0.00 / 26 = 0.0000. Step 4(c): 0.00. Withholding for this paycheck = 674.75.
- Social Security: 6.2% x 5,016.92 = 311.05. Medicare: 1.45% x 5,016.92 = 72.75.
- New York disability (SDI): 0.5% x 5,076.92 = 25.38, at most 0.60 a week, which is 1.20 for this pay period: 1.20.
- New York Paid Family Leave: 0.432% x 5,076.92 = 21.93.
- Net before state income tax = 5,076.92 - pretax 466.15 - federal withholding 674.75 - Social Security 311.05 - Medicare 72.75 - SDI 1.20 - Paid Family Leave 21.93 = 3,529.09.
- Withholding for the year: 13 x 459.49 + 13 x 674.75 = 5,973.37 + 8,771.75 = 14,745.12.
- Refund or owed = federal income tax after credits 14,745.20 - withholding 14,745.12 = 0.08 (owed).

### W-2
- Job A: Box 1 = 48,000.00 - 780.00 = 47,220.00. Box 5 = 48,000.00 - 780.00 = 47,220.00. Box 3 = 47,220.00. Box 12: D (401(k)) 0.00, W (HSA) 0.00, AA (Roth 401(k)) 0.00.
- Job B: Box 1 = 66,000.00 - 6,060.00 = 59,940.00. Box 5 = 66,000.00 - 780.00 = 65,220.00. Box 3 = 65,220.00. Box 12: D (401(k)) 5,280.00, W (HSA) 0.00, AA (Roth 401(k)) 0.00.
- Both together: Box 1 = 114,000.00 - 6,840.00 = 107,160.00. Box 5 = 114,000.00 - 1,560.00 = 112,440.00. Box 3 = 112,440.00. Box 12: D (401(k)) 5,280.00, W (HSA) 0.00, AA (Roth 401(k)) 0.00.

### Other figures
- Net worth = 84,100.00 - 12,500.00 = 71,600.00.

## variable

Facts: single, age 29, a state with no income tax.

### Federal income tax
- Taxable wages (W-2 box 1): 78,000.00 - pretax (traditional 401(k) 1,920.00, health premium 1,300.00) 3,220.00 = 74,780.00.
- Total income = 74,780.00.
- Adjusted gross income (AGI) = 74,780.00 - 0.00 = 74,780.00.
- Standard deduction (single): 16,100.00.
- Taxable income = 74,780.00 - 16,100.00 = 58,680.00.
- Tax from the 2026 rate schedule (single): 10% x 12,400.00 = 1,240.00; 12% x 38,000.00 = 4,560.00; 22% x 8,280.00 = 1,821.60. Sum 7,621.60.
- Federal income tax after all credits = 7,621.60 - nonrefundable 0.00 - refundable 0.00 = 7,621.60.
- Social Security and Medicare wages: 78,000.00 - cafeteria plan and transit lines 1,300.00 = 76,700.00 (the 401(k) does not reduce these).
- Social Security tax: 6.2% x 76,700.00 = 4,755.40.
- Medicare tax: 1.45% x 76,700.00 = 1,112.15.
- Bracket: taxable income 58,680.00 sits in the 22% bracket, which ends at 105,700.00. Room left = 105,700.00 - 58,680.00 = 47,020.00.

### One paycheck
- Gross 2,000.00, paid every two weeks. Pretax lines: traditional 401(k) 73.85, health premium 50.00. Federal taxable wages = 2,000.00 - 123.85 = 1,876.15.
- Worksheet 1A, step 1: 1,876.15 x 26 = 48,779.90 a year. Add Step 4(a) 0.00. Subtract Step 4(b) 0.00 and line 1g 8,600.00 (not married filing jointly, Step 2 box not checked). Adjusted annual wage = 40,179.90.
- Step 2, annual table (standard schedule, single): the first 7,500.00 is at 0%. Then 10% x 12,400.00 = 1,240.00; 12% x 20,279.90 = 2,433.59. Sum 3,673.59.
- 3,673.59 / 26 = 141.2919. Step 3: 0.00 / 26 = 0.0000. Step 4(c): 0.00. Withholding for this paycheck = 141.29.
- Social Security: 6.2% x 1,950.00 = 120.90. Medicare: 1.45% x 1,950.00 = 28.28.
- Net before state income tax = 2,000.00 - pretax 123.85 - federal withholding 141.29 - Social Security 120.90 - Medicare 28.28 = 1,585.68.
- Withholding for the year: 26 x 141.29 = 3,673.54.
- Refund or owed = federal income tax after credits 7,621.60 - withholding 3,673.54 = 3,948.06 (owed).

### W-2
- Box 1 = 78,000.00 - 3,220.00 = 74,780.00. Box 5 = 78,000.00 - 1,300.00 = 76,700.00. Box 3 = 76,700.00. Box 12: D (401(k)) 1,920.00, W (HSA) 0.00, AA (Roth 401(k)) 0.00.

### Other figures
- Net worth = 21,900.00 - 15,800.00 = 6,100.00.

## retired-couple

Facts: married filing jointly, age 68 and 66, New York State resident outside the city.

### Federal income tax
- Pension: 15,000.00, all taxable.
- Traditional IRA withdrawals: 30,000.00, all taxable.
- Social Security benefits: 51,600.00. Pub 915 worksheet: other income 45,000.00 + half of benefits 25,800.00 = 70,800.00 (provisional income). Base amounts for married filing jointly: 32,000.00 and 44,000.00.
- Above the second base amount: 85% x (70,800.00 - 44,000.00) = 22,780.00, plus the smaller of 6,000.00 and 25,800.00 = 6,000.00. That is 28,780.00. Limit: 85% x 51,600.00 = 43,860.00. Taxable benefits = 28,780.00.
- Total income = 73,780.00.
- Adjusted gross income (AGI) = 73,780.00 - 0.00 = 73,780.00.
- Standard deduction (married filing jointly): 32,200.00 + 2 x 1,650.00 for age 65 or older = 35,500.00.
- Senior deduction (2025 through 2028): 2 x 6,000.00 = 12,000.00. AGI is under 150,000.00, so no phase-out. It is on top of the deduction above.
- Taxable income = 73,780.00 - 35,500.00 - 12,000.00 = 26,280.00.
- Tax from the 2026 rate schedule (married filing jointly): 10% x 24,800.00 = 2,480.00; 12% x 1,480.00 = 177.60. Sum 2,657.60.
- Federal income tax after all credits = 2,657.60 - nonrefundable 0.00 - refundable 0.00 = 2,657.60.
- Bracket: taxable income 26,280.00 sits in the 12% bracket, which ends at 100,800.00. Room left = 100,800.00 - 26,280.00 = 74,520.00.

### New York State income tax
- New York AGI: federal AGI 73,780.00 - taxable Social Security 28,780.00 (New York does not tax it) - pension and annuity exclusion 20,000.00 = 25,000.00. The exclusion is up to 20,000.00 for each person aged 59 and a half or older, on that person's own pension and IRA payments. The facts name one pension and one IRA and no owner, so both are read as the first person's: one exclusion of 20,000.00.
- New York standard deduction (married filing jointly): 16,050.00.
- New York taxable income = 25,000.00 - 16,050.00 = 8,950.00.
- New York rate schedule (married filing jointly) on 8,950.00: 3.9% x 8,950.00 = 349.05. Sum 349.05.
- New York State tax after credits = 349.05 - 0.00 = 349.05.

### Other figures
- Net worth = 1,395,000.00 - 0.00 = 1,395,000.00.

## head-hsa

Facts: head of household, age 34, a state with no income tax.

### Federal income tax
- Taxable wages (W-2 box 1): 58,000.00 - pretax (traditional 401(k) 2,160.00, HSA through payroll 1,300.00, health premium 2,080.00) 5,540.00 = 52,460.00.
- Total income = 52,460.00.
- Adjusted gross income (AGI) = 52,460.00 - 0.00 = 52,460.00.
- Standard deduction (head of household): 24,150.00.
- Taxable income = 52,460.00 - 24,150.00 = 28,310.00.
- Tax from the 2026 rate schedule (head of household): 10% x 17,700.00 = 1,770.00; 12% x 10,610.00 = 1,273.20. Sum 3,043.20.
- Child and dependent care credit: 7,800.00 paid for 1 child. Expense limit 3,000.00, so 3,000.00 counts. Rate: 50% less 1 point for each 2,000.00 (or part) of AGI over 15,000.00, which is 19 points, but not below 35%: 35%. Second stage: AGI over 75,000.00 by 0.00, 0 points of 1 for each 2,000.00 (or part), not below 20%: 35%. Credit = 3,000.00 x 35% = 1,050.00.
- Tax left after the care credit: 1,993.20.
- American opportunity credit (first four years, at least half time, AGI under 80,000.00): 100% of the first 2,000.00 + 25% of the next 1,000.00 = 2,250.00. 40% is refundable: 900.00. The other 1,350.00 is nonrefundable.
- Tax left after the education credit: 643.20.
- Saver's credit: AGI 52,460.00 is in the 10% band for head of household (39,375.01 to 60,375.00). 401(k) money in: 2,160.00, at most 2,000.00 counts. 10% x 2,000.00 = 200.00. (Half-time study does not block the credit. Full-time study would.)
- Tax left after the saver's credit: 443.20.
- Child tax credit: 1 x 2,200.00 = 2,200.00. Phase-out: 50.00 for each 1,000.00 (or part) of AGI over 200,000.00: 0.00. Allowed: 2,200.00.
- Used against tax: 443.20. Not used: 1,756.80. Additional child tax credit (refundable): the smallest of the unused 1,756.80, 1 x 1,700.00 = 1,700.00, and 15% x (earned income 58,000.00 - 2,500.00) = 8,325.00. That is 1,700.00.
- Earned income credit, one child: AGI 52,460.00 is above 51,593.00, where the credit ends for one child. 0.00.
- Federal income tax after all credits = 3,043.20 - nonrefundable 3,043.20 - refundable 2,600.00 = -2,600.00.
- Social Security and Medicare wages: 58,000.00 - cafeteria plan and transit lines 3,380.00 = 54,620.00 (the 401(k) does not reduce these).
- Social Security tax: 6.2% x 54,620.00 = 3,386.44.
- Medicare tax: 1.45% x 54,620.00 = 791.99.
- Bracket: taxable income 28,310.00 sits in the 12% bracket, which ends at 67,450.00. Room left = 67,450.00 - 28,310.00 = 39,140.00.

### One paycheck
- Gross 2,230.77, paid every two weeks. Pretax lines: traditional 401(k) 83.08, HSA through payroll 50.00, health premium 80.00. Federal taxable wages = 2,230.77 - 213.08 = 2,017.69.
- Worksheet 1A, step 1: 2,017.69 x 26 = 52,459.94 a year. Add Step 4(a) 0.00. Subtract Step 4(b) 0.00 and line 1g 8,600.00 (not married filing jointly, Step 2 box not checked). Adjusted annual wage = 43,859.94.
- Step 2, annual table (standard schedule, head of household): the first 15,550.00 is at 0%. Then 10% x 17,700.00 = 1,770.00; 12% x 10,609.94 = 1,273.19. Sum 3,043.19.
- 3,043.19 / 26 = 117.0458. Step 3: 2,200.00 / 26 = 84.6154. Step 4(c): 0.00. Withholding for this paycheck = 32.43.
- Social Security: 6.2% x 2,100.77 = 130.25. Medicare: 1.45% x 2,100.77 = 30.46.
- Net before state income tax = 2,230.77 - pretax 213.08 - federal withholding 32.43 - Social Security 130.25 - Medicare 30.46 = 1,824.55.
- Withholding for the year: 26 x 32.43 = 843.18.
- Refund or owed = federal income tax after credits -2,600.00 - withholding 843.18 = -3,443.18 (a refund).

### W-2
- Box 1 = 58,000.00 - 5,540.00 = 52,460.00. Box 5 = 58,000.00 - 3,380.00 = 54,620.00. Box 3 = 54,620.00. Box 12: D (401(k)) 2,160.00, W (HSA) 1,300.00, AA (Roth 401(k)) 0.00.

### Other figures
- Net worth = 15,400.00 - 1,900.00 = 13,500.00.

## Mismatch log

Filled in by the comparer (the build assistant that wrote the app's math), Dec 25 2026. The comparison is
`node app/test/proof/compare.mjs`: 630 numbers for the 24 households. On the first run 597 agreed and 33 differed.
Each difference is below: who was wrong, and what was done. No expected answer was changed to match the app. Two
facts in `households.js` were wrong (9 and 10); they were corrected, and the answer that follows from them by the
same rule was written again, with a note in `expected.js`.

| # | Households | What differed | Who was wrong | What was done |
|---|------------|---------------|---------------|---------------|
| 1 | couple-kids, high-income | Social Security tax for a couple (the app took 6.2% of the first $184,500 of the two pays added together) | The app. The limit is for each person. | Fixed: `taxOn` takes `second` (the partner's share of pay) and applies the limit to each (`js/math/tax.js`). |
| 2 | high-income | Federal tax taken from a paycheck with the W-4 Step 2 box ticked, married (off by $40.87 a paycheck) | The app. It used the single table for a couple; Pub 15-T halves the couple's own table. They differ at the top rates. | Fixed in `js/math/paycheck.js`. |
| 3 | cards, home-buyer, freelancer, negative, high-spender, job-change | New York City tax too high by $140 to $440 | The app. It left out the city school tax credits (the fixed amount and the rate reduction). | Fixed: `js/math/statetax.js`, amounts in `app/data/payroll-2026.json` (NY.schoolTax). |
| 4 | home-buyer, high-spender, three-adults, high-income | New York State tax too low at higher income | The app. Over $107,650 of income New York takes back the lower rates. | Fixed: the take-back comes in over the next $50,000. On Dec 27 2026 each higher bracket got its own step too, as the form's worksheets have it (`takenBack` in `js/math/taxcore.js`), and the 2026 form's dollar amounts are in `test/nytax.test.js`. |
| 5 | family-home, freelancer | New York tax too high for the self-employed | The app. It did not take half of the self-employment tax off New York income. | Fixed: state tax starts from federal adjusted gross income. |
| 6 | near-retired, three-adults | New York tax too high for a home owner | The app. New York has its own itemized list (property tax, mortgage interest, giving). | Fixed: the larger of that list and the New York standard deduction. |
| 7 | couple-kids, single-parent | New York tax too high for families | The app. It left out the $1,000 exemption for each dependent, the Empire State child credit and the New York child care credit. | Fixed. The child credit uses $500 a child (the app does not know which children are under 4, where it is $1,000). The care credit uses 20% of the federal credit, the share at these incomes; at lower incomes New York pays more. |
| 8 | student, retired-couple | New York tax wrong for a dependent student ($0 in the app, $120.90 expected) and for a pension (too high) | The app. A dependent's New York standard deduction is $3,100; the first $20,000 of a pension or IRA payment is not taxed from 59 and a half. | Fixed. The app knows whole ages, so the exclusion starts at 60. It counts one exclusion, for the first person. |
| 9 | part-time | Net worth: app $10,100, expected $8,100 | The fact. `households.js` left out the $2,000 in the side business's own checking account. A sole owner's business cash is theirs. | Fact corrected to assets $10,100. The rule (assets less debts) did not change. |
| 10 | high-spender | Net worth: app $114,900, expected $119,000 | The fact. `households.js` gave debts as $0, but the card's $4,100 balance is owed today even though it is paid in full each month. | Fact corrected to debts $4,100. |
| 11 | between | One paycheck: taxed pay off by $16.67 | The comparison, not the app. The year's health premium is spread over the 19.5 paychecks the job really pays, as the checker read it. | The comparison (`compare.mjs`) now spreads it the same way. |

Still different, and left that way on purpose. The test (`app/test/proof.test.js`) names each one, and fails if
one of them starts to agree without the list being updated.

| # | Household | What differs | Why it stays |
|---|-----------|--------------|--------------|
| A | family-home | New York State tax: app $788.11, expected $768.11 | The app does not count the New York household credit ($20 here). A known limit. |
| B | high-income | New York State and City tax: the app is about $6,700 lower | New York limits itemized deductions at high income. The checker used the limit from memory and marked it as the least sure figure in the file. The app does not apply a limit. Neither side is confirmed: this needs the 2026 Form IT-196. A known limit, and a question for Eli. |
| C | two-states | State tax: app $4,720.51, expected $4,785.44 | The app has one state. It does not work out the home state's tax and its credit for tax paid to the other state ($64.93 here). A known limit. |
