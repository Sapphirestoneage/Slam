// SPDX-License-Identifier: AGPL-3.0-only
// Made-up documents for docread.test.js, as the printed lines a PDF gives. Every person, employer, bank and number
// here is invented. The Social Security and account numbers are fake and are there to prove they get removed.
export const SSN = '123-45-6789';

// Pay stub, layout A: a plain list, this period then the year so far.
export const STUB_A = [
  'Maple Hollow Bakery LLC Earnings Statement',
  'Employee: Dana Whitlock SSN: 123-45-6789',
  'Pay Period: 11/01/2026 - 11/14/2026 Pay Date: 11/20/2026',
  'Description Current Year to Date',
  'Gross Pay 2,500.00 55,000.00',
  'Federal Income Tax 210.00 4,620.00',
  'Social Security 151.28 3,328.16',
  'Medicare 35.38 778.36',
  'NY State Income Tax 98.40 2,164.80',
  'City Income Tax 61.15 1,345.30',
  '401(k) 125.00 2,750.00',
  'Medical 60.00 1,320.00',
  'Dental 12.50 275.00',
  'Vision 4.25 93.50',
  'Net Pay 1,742.04 38,324.88',
  'Direct deposit to account number 000123454321',
];

// Pay stub, layout B: hours and a rate on the earnings line, short labels, amounts with $, deductions as minus.
export const STUB_B = [
  'Pay Statement Tidewater Kayak Rentals Inc',
  'Jordan Pell Employee ID 4471 Social Security Number: XXX-XX-6789',
  'Pay Frequency: Semi-Monthly Check Date 10/15/2026',
  'Earnings Rate Hours This Period YTD',
  'Regular 36.0577 86.67 3,125.00 59,375.00',
  'Gross Earnings $3,125.00 $59,375.00',
  'Deductions This Period YTD',
  'Fed Withholdng -$301.11 -$5,721.09',
  'Soc Sec -$187.55 -$3,563.45',
  'Fed Med/EE -$43.86 -$833.34',
  'Medicare Tax -$43.86 -$833.34',
  'State Withholding -$120.03 -$2,280.57',
  '401K EE Pretax -$156.25 -$2,968.75',
  'Roth 401K -$62.50 -$1,187.50',
  'HSA -$50.00 -$950.00',
  'Health Ins Pre Tax -$100.00 -$1,900.00',
  'Net Check $2,103.70',
];

// Pay stub, layout C: two columns side by side, payroll short names, weekly.
export const STUB_C = [
  'PAYROLL ADVICE Quillfeather Print Shop',
  'Sam Okafor 123 45 6789 Period Beginning 12/07/2026 Period Ending 12/13/2026',
  'Total Earnings 960.00 48,000.00 Net Pay 772.11',
  'FITW 62.40 3,120.00 FICA - OASDI 59.52 2,976.00',
  'FICA - Medicare 13.92 696.00 SITW 28.05 1,402.50',
  'FSA 20.00 1,000.00 Vision 4.00 200.00',
];

export const W2 = [
  'Form W-2 Wage and Tax Statement 2025',
  "a Employee's social security number 123-45-6789",
  'b Employer identification number (EIN) 98-7654321',
  "c Employer's name: Maple Hollow Bakery LLC",
  '1 Wages, tips, other compensation 2 Federal income tax withheld',
  '61750.00 5460.00',
  '3 Social security wages 4 Social security tax withheld',
  '65000.00 4030.00',
  '5 Medicare wages and tips 6 Medicare tax withheld',
  '65000.00 942.50',
  '12a See instructions for box 12',
  'D 3250.00',
  '12b DD 7800.00',
  '12c W 1300.00',
  "15 State Employer's state ID number 16 State wages, tips, etc. 17 State income tax",
  'NY 98-7654321 61750.00 2558.40',
  '18 Local wages, tips, etc. 19 Local income tax 20 Locality name',
  '61750.00 1589.90 NYC',
];

export const RETURN = [
  'Form 1040 U.S. Individual Income Tax Return 2025',
  'Your first name and middle initial Dana Last name Whitlock Your social security number 123 45 6789',
  'Filing Status: Head of household',
  '1a Total amount from Form(s) W-2, box 1 (see instructions) 1a 61,750',
  '11 Subtract line 10 from line 9. This is your adjusted gross income 11 61,750',
  '12 Standard deduction or itemized deductions (from Schedule A) 12 23,625',
  '15 Subtract line 14 from line 11. If zero or less, enter -0-. This is your taxable income 15 38,125',
  '24 Add lines 22 and 23. This is your total tax 24 4,151',
  '25d Add lines 25a through 25c 25d 5,460',
  '34 If line 33 is more than line 24, subtract line 24 from line 33. This is the amount you overpaid 34 1,309',
  '37 Subtract line 33 from line 24. This is the amount you owe 37',
];

export const BANK = [
  'Harborlight Credit Union Checking Account Statement',
  'Dana Whitlock Account Number: 4400123498761234',
  'Statement period 11/01/2026 through 11/30/2026',
  'Beginning Balance on 11/01/2026 $1,804.12',
  'Deposits and Other Credits 3 $5,226.12',
  'Withdrawals and Other Debits 21 $4,684.57',
  'Ending Balance on 11/30/2026 $2,345.67',
  '11/06 Direct Deposit Maple Hollow Bakery 1,742.04 3,546.16',
  '11/09 Corner Grocer -84.20 3,461.96',
  '11/20 Direct Deposit Maple Hollow Bakery 1,742.04 5,204.00',
];

export const CARD = [
  'Copperleaf Rewards Card Statement',
  'Account ending in 9921 Card Number 5500 1234 5678 9921',
  'Previous Balance $1,950.40 Payments -$400.00',
  'New Balance $2,131.77',
  'Minimum Payment Due $64.00 Payment Due Date 12/22/2026',
  'Credit Limit $6,000 Available Credit $3,868',
  'Annual Percentage Rate (APR) for Purchases 24.99%',
];

export const INVEST = [
  'Larkspur Retirement Services 401(k) Savings Plan Quarterly Statement',
  'Participant: Dana Whitlock Account 77005512 SSN 123456789',
  'Beginning Balance $38,220.10',
  'Your Contributions $812.50',
  'Employer Contributions $406.25',
  'Change in Value $1,117.30',
  'Ending Balance $40,556.15',
  'Vested Balance $40,556.15',
];

export const LOAN = [
  'Stonebridge Home Lending Mortgage Statement',
  'Loan Number: 0098123477 Statement Date 12/01/2026',
  'Outstanding Principal Balance $248,310.55',
  'Interest Rate 6.125%',
  'Principal $298.14',
  'Interest $1,267.42',
  'Escrow (Taxes and Insurance) $455.00',
  'Regular Monthly Payment $2,020.56',
  'Total Amount Due $2,020.56',
];

export const BENEFITS = [
  'Maple Hollow Bakery LLC 2027 Benefits Summary Open Enrollment',
  '401(k): the company matches 50% of what you contribute, up to 6% of your pay.',
  'Medical: Silver PPO, employee only $62.00 per paycheck',
  'Dental: Basic $12.50 per paycheck',
  'Vision: $4.25 per paycheck',
  'HSA: employer contribution of $750 a year',
];

// The layouts below are ones a usability test found the readers got wrong. Same rule: every name is invented.

// Pay stub, layout D: a table with "Statement of Earnings and Deductions" for a title, the pay schedule under its
// label, a 401(k) line and "Take home pay". It was taken for a 401(k) statement.
export const STUB_D = [
  'Redwillow Surveying Group',
  'Statement of Earnings and Deductions',
  'Name Soc Sec # Check date Pay schedule',
  'Imani Brackett 123-45-6789 12/11/2026 Every two weeks (26 per year)',
  'Description This period YTD',
  'Salary 4,807.69 120,192.25',
  'Total earnings 4,807.69 120,192.25',
  'Federal W/H 512.33 12,808.25',
  'OASDI 285.06 7,126.50',
  'Medicare 66.67 1,666.75',
  'State W/H 156.71 3,917.75',
  '401(k) pre-tax contribution 276.92 6,923.00',
  'Health premium 210.00 5,250.00',
  'Take home pay 3,300.00 82,500.00',
  'Deposit account ending: full number 7730019284455 at Fernbank Community Bank',
];

// Pay stub, layout E: earnings on the left and taxes on the right of the same line, dots between a label and its
// amount, "Bi-Weekly" on the line under PAY FREQUENCY, and no year so far anywhere.
export const STUB_E = [
  'OSPREY FREIGHT CO. PAY ADVICE',
  'EMPLOYEE NAME SOCIAL SECURITY NUMBER',
  'LINDQVIST, TESS 123-45-6789',
  'PERIOD ENDING PAY FREQUENCY',
  '12/26/2026 Bi-Weekly',
  'EARNINGS TAXES AND DEDUCTIONS',
  'Regular Pay ............ 3,076.92 Fed Withholding ........ 368.10',
  'TOTAL GROSS ............ 3,076.92 FICA - OASDI ........... 190.77',
  'FICA - Medicare ........ 44.62',
  'State W/H .............. 104.03',
  'Medical Pre-Tax ........ 85.00',
  '401K Employee .......... 0.00',
  'NET PAY ............ 2,284.40',
  'Deposited: Acct No. 4400123454321',
];

// W-2, layout B: box 12 as "12a Code D 12b Code W" with both amounts on the line under it.
export const W2_B = [
  'W-2 Wage and Tax Statement 2025',
  "a Employee's social security number b Employer identification number",
  '123-45-6789 97-1234567',
  '1 Wages, tips, other compensation 2 Federal income tax withheld',
  '59,540.00 3,853.20',
  '3 Social security wages 4 Social security tax withheld',
  '61,700.00 3,825.40',
  '5 Medicare wages and tips 6 Medicare tax withheld',
  '61,700.00 894.65',
  '12a Code D 12b Code W',
  '2,160.00 1,800.00',
  '15 State 17 State income tax',
  'AZ 1,630.46',
  'Employee: Odalys Ferreira, 88 Saguaro Street, Mesa AZ 85201',
];

// Form 1040, layout B: a copy from tax software, "Line 11 Adjusted gross income: 59,540." with a full stop.
export const RETURN_B = [
  '1040 U.S. Individual Income Tax Return 2025',
  'Odalys M Ferreira SSN 123-45-6789',
  'Filing status: Head of household (HOH)',
  'Dependent: Nico Ferreira, SSN 987-65-4321, son',
  'Line 1a Wages: 59,540.',
  'Line 11 Adjusted gross income: 59,540.',
  'Line 12 Standard deduction: 22,500.',
  'Line 15 Taxable income: 37,040.',
  'Line 16 Tax: 4,118.',
  'Line 19 Child tax credit: 2,000.',
  'Line 24 Total tax: 2,118.',
  'Line 34 Refund: 1,735.',
  'Direct deposit account number: 5521002981',
];

// Card statement, layout B: the rate is in a table, in the row "Purchases" under the heading that names the APR.
export const CARD_B = [
  'Pelican Row Card Services',
  'Credit Card Statement',
  'Tess Lindqvist Account number: 5412 7534 9821 4407',
  'Statement closing date: 12/05/2026 Payment due date: 12/30/2026',
  'Previous balance $7,512.18',
  'Payments and credits -$250.00',
  'Purchases $0.00',
  'Interest charged $137.82',
  'New balance $7,400.00',
  'Minimum payment due $185.00',
  'Credit limit $9,000.00',
  'Interest charge calculation',
  'Type of balance Annual Percentage Rate (APR) Balance subject to interest',
  'Purchases 26.24% $7,398.11',
  'Cash advances 29.99% $0.00',
];

// Card statement, layout C: boxes, each label over its value. Two rates: the one for purchases is the card's.
export const CARD_C = [
  'Thistledown Bank Rewards Card',
  'ODALYS FERREIRA Account ending and full: 4929 1180 5563 8890',
  'New Balance Minimum Payment Due',
  '$1,900.00 $57.00',
  'Payment Due Date Purchase APR',
  'January 3, 2027 23.99% (v)',
  'Cash Advance APR Credit Line',
  '29.99% $4,000.00',
];

// 401(k) statement, layout B: the account number in three groups with dashes.
export const INVEST_B = [
  'Cairnstone Retirement Services',
  'Redwillow Surveying Group 401(k) Plan Quarterly Statement',
  'Participant: Imani Brackett SSN: 123-45-6789 Account number: 600412-778-0931',
  'Statement period: 07/01/2026 to 09/30/2026',
  'Beginning balance $121,406.12',
  'Your contributions $1,800.00',
  'Employer contributions $900.00',
  'Change in market value $3,893.88',
  'Ending balance $128,000.00',
  'Vested balance $128,000.00',
];

// 401(k) statement, layout C: its own words for the balance and for what the person put in.
export const INVEST_C = [
  'Loomfield Plan Administrators',
  'Thistle Street Dental Partners 401k Plan',
  'Odalys Ferreira | Participant SSN 123-45-6789 | Acct 9920044478',
  'Total account balance as of 09/30/2026: $9,000.00',
  'Employee deferrals this quarter: $540.00',
  'Employer match this quarter: $270.00',
  'Investment gain/loss: $212.45',
];

// A bank export (CSV), as the text of the file: the account number and a Social Security number in every row, a
// card number and the word savings inside two descriptions, the balance after each row in the last column.
export const BANK_CSV = [
  'Account Number,Account Holder SSN,Date,Description,Amount,Balance',
  '4400123454321,123-45-6789,10/02/2026,OSPREY FREIGHT PAYROLL,2150.00,4254.33',
  '4400123454321,123-45-6789,10/03/2026,ELMWOOD APARTMENTS RENT,-1750.00,2504.33',
  '4400123454321,123-45-6789,10/09/2026,PELICAN ROW CARD 5412753498214407 PAYMENT,-250.00,2254.33',
  '4400123454321,123-45-6789,10/14/2026,TRANSFER TO SAVINGS,-1250.00,1004.33',
  '4400123454321,123-45-6789,10/16/2026,OSPREY FREIGHT PAYROLL,2150.00,3154.33',
].join('\n');

// Benefits summary, layout B: the plan's name on one line and what it costs each paycheck on the line under it.
export const BENEFITS_B = [
  'Thistle Street Dental Partners',
  '2027 Benefits Summary for Odalys Ferreira',
  'Employee ID 2291 SSN on file: 123-45-6789',
  'Retirement plan',
  '401(k) employer match: 50% of the first 6% of pay you contribute.',
  'Health cover',
  'Medical plan HDHP Silver, employee + child',
  'Your cost per paycheck $112.00',
  'Annual deductible $3,300',
  'Out-of-pocket maximum $7,000',
  'Employer HSA contribution $500 per year',
  'HSA custodian account number: 31-0044-7760',
];

// The pieces a PDF page gives (js/import/pdf-text.js): { str, x, y }. Each line of text becomes two pieces.
export const asPages = lines => [
  lines.flatMap((l, i) => {
    const cut = Math.max(1, l.indexOf(' ', Math.floor(l.length / 2)));
    return [
      { str: l.slice(cut), x: 300, y: 760 - i * 14 },
      { str: l.slice(0, cut), x: 40, y: 760 - i * 14 },
    ];
  }),
];
