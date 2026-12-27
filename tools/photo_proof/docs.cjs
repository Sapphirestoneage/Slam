// The made-up papers of the photo proof. Every number here comes from a household in app/test/clients.js and
// every paper adds up (gross minus deductions is net, Social Security is 6.2%, Medicare is 1.45%, and so on).
// The employers and banks are invented. The Social Security number and the account numbers are invented too.
// This file knows nothing about the reader: it only says what is printed on each paper.
//
// Each paper has:
//   id      its short name
//   kind    the card it belongs on: stub, w2, bank or card
//   fields  the answer key: what a careful person would copy from the paper, by the reader's field name
//           (Two names were added after the first run, when the reader turned out to have a field for something
//           already printed on the paper: "dental" on stub B and "w2_state" on the W-2. The values are the paper's.)
//   html    the drawing of the paper
//   aim     which printed values the rough pictures aim at (glare, thumb, pen)

const SSN = '523-45-6789';
const BANK_ACCOUNT = '4410 2298 7731';
const CARD_ACCOUNT = '5412 7534 9921 0468';
const EIN = '84-1234567';

// 3080 -> "3,080.00"
const money = n => n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const cents = n => Math.round(n * 100) / 100;

// A printed value that the picture tools can find again: one box for the value and one box for each character.
function val(name, text) {
  const chars = [...String(text)].map((c, i) => `<span data-i="${i}">${c}</span>`).join('');
  return `<span data-f="${name}">${chars}</span>`;
}

// Stop the run if a paper does not add up.
function mustEqual(a, b, what) {
  if (Math.abs(a - b) > 0.004) throw new Error(`${what}: ${a} is not ${b}`);
}

const page = (font, body) => `<!doctype html><html><head><meta charset="utf-8"><style>
  * { box-sizing: border-box; }
  body { margin: 0; width: 850px; height: 1100px; background: #fff; color: #111; font: ${font}; padding: 44px 48px; }
  table { border-collapse: collapse; width: 100%; }
  td, th { padding: 5px 8px; text-align: left; vertical-align: top; }
  .r { text-align: right; }
  .line td, .line th { border-bottom: 1px solid #999; }
  .box { border: 1px solid #333; }
  .box td, .box th { border: 1px solid #333; }
  h1 { font-size: 22px; margin: 0 0 4px; }
  h2 { font-size: 15px; margin: 18px 0 6px; }
  .small { font-size: 11px; color: #333; }
  .b { font-weight: bold; }
  .tight td.r, .tight th.r { width: 1%; white-space: nowrap; padding-left: 9px; padding-right: 0; }
</style></head><body>${body}</body></html>`;

// ---------------------------------------------------------------------------------------------------------------
// Pay stub A. Household "cards": take-home 2,150 every two weeks. Layout: one table, a row for each line,
// "Current" and "Year to date" side by side. Plain labels.
// tight (third run): the two number columns stand right beside each other, a small gap between them.
function stubA({ printedNet = null, tight = false } = {}) {
  const periods = 22;
  const gross = 3080, health = 80, k401 = 154, state = 131.5, federal = 335;
  const ficaWages = gross - health;
  const ss = cents(ficaWages * 0.062), medicare = cents(ficaWages * 0.0145);
  const net = gross - health - k401 - ss - medicare - state - federal;
  mustEqual(net, 2150, 'stub A net');
  const shownNet = printedNet ?? net; // the trap prints a net that does not agree with the lines
  const row = (label, name, amount) =>
    `<tr class="line"><td>${label}</td><td class="r">${val(name, money(amount))}</td><td class="r">${val('ytd_' + name, money(amount * periods))}</td></tr>`;
  const html = page('16px "Liberation Sans", Arial, sans-serif', `${tight ? '<div class="tight">' : ''}
    <h1>Harbor Lane Bakery Co.</h1>
    <div class="small">1180 Mill Race Road, Dunmore Falls</div>
    <h2>Earnings Statement</h2>
    <table><tr>
      <td>Employee: Dana Whitcombe<br>Employee ID: 004417<br>Social Security number: ${val('ssn', SSN)}</td>
      <td>Pay period: 10/18/2026 to 10/31/2026<br>Pay date: 11/06/2026<br>Pay frequency: Every two weeks</td>
    </tr></table>
    <h2>Earnings</h2>
    <table>
      <tr class="line"><th>Description</th><th class="r">Current</th><th class="r">Year to date</th></tr>
      <tr class="line"><td>Regular pay</td><td class="r">${money(gross)}</td><td class="r">${money(gross * periods)}</td></tr>
      <tr class="line b"><td>Gross pay</td><td class="r">${val('gross', money(gross))}</td><td class="r">${val('ytd_gross', money(gross * periods))}</td></tr>
    </table>
    <h2>Taxes</h2>
    <table>
      <tr class="line"><th>Description</th><th class="r">Current</th><th class="r">Year to date</th></tr>
      ${row('Federal income tax', 'federal', federal)}
      ${row('Social Security', 'ss', ss)}
      ${row('Medicare', 'medicare', medicare)}
      ${row('State income tax', 'state', state)}
    </table>
    <h2>Other deductions</h2>
    <table>
      <tr class="line"><th>Description</th><th class="r">Current</th><th class="r">Year to date</th></tr>
      ${row('401(k)', 'k401', k401)}
      ${row('Medical insurance', 'health', health)}
    </table>
    <h2>&nbsp;</h2>
    <table>
      <tr class="line b"><td>Net pay</td><td class="r">${val('net', money(shownNet))}</td><td class="r">${val('ytd_net', money(net * periods))}</td></tr>
    </table>
    <p class="small">Deposited to checking account ${val('acct', BANK_ACCOUNT)} at Cedar Point Savings Bank.</p>
  ${tight ? '</div>' : ''}`);
  return {
    id: 'stubA', kind: 'stub', title: 'Pay stub A (one table, plain labels)', household: 'cards',
    fields: { gross, federal, ss, medicare, state, k401, health, net: shownNet, ytd_gross: gross * periods, every: 'two_weeks' },
    html,
    aim: { glare: 'federal', thumb: 'net', note: 'net', pen: { field: 'net', char: 4 }, eight: { field: 'ss', char: 1 } },
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Pay stub B. Household "couple-kids": take-home 3,300 every two weeks, paid by the hour. Layout: earnings on the
// left and deductions on the right, typewriter letters, short labels ("Fed Withholding", "Net Check").
// pageOf: null draws the whole stub; 1 draws the earnings page; 2 draws the deductions and net page.
function stubB({ pageOf = null } = {}) {
  const periods = 23;
  const rate = 57.5, hours = 80;
  const gross = rate * hours, health = 180, dental = 20, k401 = 276, state = 187.4, federal = 300;
  const ficaWages = gross - health - dental;
  const ss = cents(ficaWages * 0.062), medicare = cents(ficaWages * 0.0145);
  const deductions = cents(health + dental + k401 + state + federal + ss + medicare);
  const net = cents(gross - deductions);
  mustEqual(net, 3300, 'stub B net');
  const head = `
    <h1>TALLGRASS LOGISTICS LLC</h1>
    <div class="small">Payroll Dept, 77 Granary Way, Port Ellery</div>
    <table style="margin-top:12px"><tr>
      <td>EMPLOYEE: MARCUS OYELARAN<br>EMP NO: 20318<br>SSN: ${val('ssn', SSN)}</td>
      <td>PERIOD BEGINNING: 11/01/2026<br>PERIOD ENDING: 11/14/2026<br>CHECK DATE: 11/20/2026</td>
    </tr></table>`;
  const earnings = `
    <table class="box">
      <tr><th>EARNINGS</th><th class="r">RATE</th><th class="r">HOURS</th><th class="r">THIS PERIOD</th><th class="r">YTD</th></tr>
      <tr><td>Regular</td><td class="r">${money(rate)}</td><td class="r">${money(hours)}</td><td class="r">${money(gross)}</td><td class="r">${money(gross * periods)}</td></tr>
      <tr><td>Overtime</td><td class="r">86.25</td><td class="r">0.00</td><td class="r">0.00</td><td class="r">0.00</td></tr>
      <tr><td>Total Gross</td><td></td><td class="r">${money(hours)}</td><td class="r">${val('gross', money(gross))}</td><td class="r">${val('ytd_gross', money(gross * periods))}</td></tr>
    </table>`;
  const drow = (label, name, amount) =>
    `<tr><td>${label}</td><td class="r">${val(name, money(amount))}</td><td class="r">${val('ytd_' + name, money(amount * periods))}</td></tr>`;
  const deduct = `
    <table class="box">
      <tr><th>DEDUCTIONS</th><th class="r">THIS PERIOD</th><th class="r">YTD</th></tr>
      ${drow('Fed Withholding', 'federal', federal)}
      ${drow('Soc Sec (OASDI)', 'ss', ss)}
      ${drow('Medicare', 'medicare', medicare)}
      ${drow('State W/H', 'state', state)}
      ${drow('401K Retirement', 'k401', k401)}
      ${drow('Health Ins Pre-Tax', 'health', health)}
      ${drow('Dental Pre-Tax', 'dental', dental)}
    </table>`;
  const totals = `
    <table class="box" style="margin-top:18px">
      <tr><th>TOTAL GROSS</th><th>TOTAL DEDUCTIONS</th><th>NET CHECK</th></tr>
      <tr><td>${val('gross2', money(gross))}</td><td>${val('deductions', money(deductions))}</td><td class="b">${val('net', money(net))}</td></tr>
    </table>
    <p class="small">DIRECT DEPOSIT ACCT ${val('acct', BANK_ACCOUNT)}</p>`;
  const font = '14px "Liberation Mono", "Courier New", monospace';
  let body, fields, id = 'stubB', title = 'Pay stub B (two columns, short labels, typewriter letters)';
  const all = { gross, federal, ss, medicare, state, k401, health, dental, net, ytd_gross: gross * periods, every: 'two_weeks' };
  if (pageOf === 1) {
    id = 'stubB_page1'; title = 'Two-page stub, page 1 (earnings)';
    body = `${head}<div style="margin-top:16px">${earnings}</div><p class="small">PAGE 1 OF 2</p>`;
    fields = { gross, ytd_gross: gross * periods, every: 'two_weeks' };
  } else if (pageOf === 2) {
    id = 'stubB_page2'; title = 'Two-page stub, page 2 (deductions and net)';
    body = `<h1>TALLGRASS LOGISTICS LLC</h1><div class="small">EMPLOYEE: MARCUS OYELARAN, CHECK DATE: 11/20/2026 (CONTINUED)</div>
      <div style="margin-top:16px">${deduct}</div>${totals}<p class="small">PAGE 2 OF 2</p>`;
    fields = { gross, federal, ss, medicare, state, k401, health, dental, net };
  } else {
    body = `${head}<table style="margin-top:16px"><tr><td style="width:56%;padding-left:0">${earnings}</td><td style="padding-right:0">${deduct}</td></tr></table>${totals}`;
    fields = all;
  }
  return {
    id, kind: 'stub', title, household: 'couple-kids', fields, html: page(font, body),
    aim: { glare: 'ss', thumb: 'net', note: 'net', pen: { field: 'federal', char: 1 }, eight: { field: 'ytd_gross', char: 4 } },
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Pay stub C. Household "one-income": take-home 2,900 twice a month. Layout: one wide strip, a column for each
// line, the year-to-date row above the current row. Very short labels (FIT, SS, MED, SIT).
function stubC() {
  const periods = 22;
  const gross = 3850, health = 250, k401 = 115.5, state = 139.1, federal = 170;
  const ficaWages = gross - health;
  const ss = cents(ficaWages * 0.062), medicare = cents(ficaWages * 0.0145);
  const net = cents(gross - health - k401 - state - federal - ss - medicare);
  mustEqual(net, 2900, 'stub C net');
  const cols = [['GROSS', 'gross', gross], ['FIT', 'federal', federal], ['SS', 'ss', ss], ['MED', 'medicare', medicare],
    ['SIT', 'state', state], ['401K', 'k401', k401], ['MED INS', 'health', health], ['NET PAY', 'net', net]];
  const html = page('13px "Liberation Serif", "Times New Roman", serif', `
    <table><tr>
      <td><h1>Quillon Design Studio</h1><div class="small">Statement of earnings and deductions</div></td>
      <td class="r">Advice no. 0098213<br>Pay date 11/30/2026</td>
    </tr></table>
    <table class="box" style="margin-top:14px"><tr>
      <td>Name<br><b>PRIYA ANDERHOLT</b></td>
      <td>Soc. Sec. No.<br><b>${val('ssn', SSN)}</b></td>
      <td>Period<br><b>11/16/2026 - 11/30/2026</b></td>
      <td>Frequency<br><b>Semi-Monthly</b></td>
    </tr></table>
    <h2>PAY SUMMARY</h2>
    <table class="box">
      <tr><th></th>${cols.map(c => `<th class="r">${c[0]}</th>`).join('')}</tr>
      <tr><td>YTD</td>${cols.map(c => `<td class="r">${val('ytd_' + c[1], money(c[2] * periods))}</td>`).join('')}</tr>
      <tr><td class="b">CURRENT</td>${cols.map(c => `<td class="r">${val(c[1], money(c[2]))}</td>`).join('')}</tr>
    </table>
    <h2>EARNINGS DETAIL</h2>
    <table class="box">
      <tr><th>Code</th><th>Description</th><th class="r">Current</th><th class="r">YTD</th></tr>
      <tr><td>SAL</td><td>Salary</td><td class="r">${money(gross)}</td><td class="r">${money(gross * periods)}</td></tr>
    </table>
    <p class="small" style="margin-top:20px">Net pay deposited: account ${val('acct', BANK_ACCOUNT)}, Cedar Point Savings Bank.</p>
  `);
  return {
    id: 'stubC', kind: 'stub', title: 'Pay stub C (one wide strip, year to date above current, FIT / SIT labels)', household: 'one-income',
    fields: { gross, federal, ss, medicare, state, k401, health, net, ytd_gross: gross * periods, every: 'twice' },
    html,
    aim: { glare: 'medicare', thumb: 'net', note: 'gross', pen: { field: 'gross', char: 4 } },
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Pay stub D (added for the second run, so the reader meets a layout it has not seen). Household "two-states":
// take-home 2,950 every two weeks. Layout: take-home pay first in a box at the top, then what comes out, and the
// earnings last. Other words for the same things ("Fed Income Tax", "Social Sec Tax", "Take Home Pay").
function stubD() {
  const periods = 24;
  const gross = 4200, health = 200, k401 = 200, state = 204, federal = 340;
  const ficaWages = gross - health;
  const ss = cents(ficaWages * 0.062), medicare = cents(ficaWages * 0.0145);
  const net = cents(gross - health - k401 - state - federal - ss - medicare);
  mustEqual(net, 2950, 'stub D net');
  const row = (label, name, amount) =>
    `<tr class="line"><td>${label}</td><td class="r">${val(name, money(amount))}</td><td class="r">${val('ytd_' + name, money(amount * periods))}</td></tr>`;
  const html = page('15px "DejaVu Sans", Verdana, sans-serif', `
    <table><tr>
      <td style="padding-left:0"><h1>Marlow &amp; Finch Outfitters</h1><div class="small">Pay advice. Keep for your records.</div></td>
      <td class="r">Paid on 12/04/2026<br>Period start 11/15/2026<br>Period end 11/28/2026</td>
    </tr></table>
    <table class="box" style="margin-top:12px"><tr>
      <td>Team member<br><b>Teodora Vance</b></td>
      <td>Tax ID (SSN)<br><b>${val('ssn', SSN)}</b></td>
      <td>Paid<br><b>Biweekly</b></td>
      <td style="background:#eee">Take Home Pay<br><b style="font-size:20px">${val('net', money(net))}</b></td>
    </tr></table>
    <h2>Withheld from this pay</h2>
    <table>
      <tr class="line"><th>Item</th><th class="r">Amount</th><th class="r">YTD Amount</th></tr>
      ${row('Health Plan', 'health', health)}
      ${row('401(k) Plan', 'k401', k401)}
      ${row('State Income Tax', 'state', state)}
      ${row('Medicare Tax', 'medicare', medicare)}
      ${row('Social Sec Tax', 'ss', ss)}
      ${row('Fed Income Tax', 'federal', federal)}
    </table>
    <h2>Earned this pay</h2>
    <table>
      <tr class="line"><th>Item</th><th class="r">Amount</th><th class="r">YTD Amount</th></tr>
      <tr class="line"><td>Salary</td><td class="r">${money(gross)}</td><td class="r">${money(gross * periods)}</td></tr>
      <tr class="line b"><td>Gross Earnings</td><td class="r">${val('gross', money(gross))}</td><td class="r">${val('ytd_gross', money(gross * periods))}</td></tr>
    </table>
    <p class="small" style="margin-top:18px">Sent to account ${val('acct', BANK_ACCOUNT)}.</p>
  `);
  return {
    id: 'stubD', kind: 'stub', title: 'Pay stub D (take-home first, deductions before earnings, other words)', household: 'two-states',
    fields: { gross, federal, ss, medicare, state, k401, health, net, ytd_gross: gross * periods, every: 'two_weeks' },
    html,
    aim: { glare: 'state', thumb: 'gross', note: 'federal', pen: { field: 'k401', char: 1 } },
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Pay stub E (added for the third run). Household "negative": take-home 720 every week, no retirement plan and no
// health cover at work. Layout: a narrow slip like a till receipt, each line a label, dots, and the amount; the
// year so far in a block of its own underneath. Words: "Total wages", "Federal withholding", "Amount paid".
function stubE() {
  const periods = 48;
  const gross = 900, state = 31.15, federal = 80;
  const ss = cents(gross * 0.062), medicare = cents(gross * 0.0145);
  const net = cents(gross - state - federal - ss - medicare);
  mustEqual(net, 720, 'stub E net');
  const line = (label, name, text) =>
    `<div style="display:flex;align-items:baseline;margin:7px 0"><span>${label}</span><span style="flex:1;border-bottom:2px dotted #777;margin:0 8px"></span>${val(name, text)}</div>`;
  const html = page('17px "DejaVu Sans Mono", "Liberation Mono", monospace', `
    <div style="width:470px;margin:0 auto;border:1px solid #333;padding:22px 26px">
      <div style="text-align:center"><b style="font-size:21px">PINEWATER CAR WASH</b><br><span class="small">Wage slip</span></div>
      <div style="margin-top:14px">Worker: Rosa Delacroix-Hume<br>SS no: ${val('ssn', SSN)}<br>Week: 11/22/2026 - 11/28/2026<br>Paid weekly, on 12/02/2026</div>
      <div style="margin-top:14px;border-top:2px solid #333;padding-top:6px"><b>THIS WEEK</b></div>
      ${line('Hours', 'hours', '40.00')}
      ${line('Rate', 'rate', '22.50')}
      ${line('Total wages', 'gross', money(gross))}
      ${line('Federal withholding', 'federal', money(federal))}
      ${line('Social security', 'ss', money(ss))}
      ${line('Medicare', 'medicare', money(medicare))}
      ${line('State withholding', 'state', money(state))}
      <div style="border-top:2px solid #333;margin-top:8px;padding-top:2px;font-weight:bold">${line('Amount paid', 'net', money(net))}</div>
      <div style="margin-top:18px;border-top:2px solid #333;padding-top:6px"><b>YEAR TO DATE</b></div>
      ${line('Total wages', 'ytd_gross', money(gross * periods))}
      ${line('Federal withholding', 'ytd_federal', money(federal * periods))}
      ${line('Social security', 'ytd_ss', money(ss * periods))}
      ${line('Medicare', 'ytd_medicare', money(medicare * periods))}
      ${line('State withholding', 'ytd_state', money(state * periods))}
      ${line('Amount paid', 'ytd_net', money(net * periods))}
      <div class="small" style="margin-top:14px">Paid to account ${val('acct', BANK_ACCOUNT)}</div>
    </div>
  `);
  return {
    id: 'stubE', kind: 'stub', title: 'Pay stub E (narrow slip, dotted lines, year so far in its own block)', household: 'negative',
    fields: { gross, federal, ss, medicare, state, net, ytd_gross: gross * periods, every: 'week' },
    html,
    aim: {},
  };
}

// ---------------------------------------------------------------------------------------------------------------
// W-2. Household "spark": take-home 2,700 every two weeks, 1,400 a month into the 401(k).
function w2() {
  const gross = 119600, health = 5200, k401 = 16800;
  const box1 = gross - health - k401, box3 = gross - health, box5 = box3;
  const box4 = cents(box3 * 0.062), box6 = cents(box5 * 0.0145);
  const box2 = 14208.4, box17 = 4440, healthCost = 9400;
  mustEqual(gross - health - k401 - box4 - box6 - box2 - box17, 2700 * 26, 'W-2 take-home of the year');
  const cell = (label, name, text) => `<td><div class="small">${label}</div>${val(name, text)}</td>`;
  const html = page('15px "Liberation Sans", Arial, sans-serif', `
    <table><tr><td style="padding-left:0"><b style="font-size:20px">Form W-2</b> &nbsp; Wage and Tax Statement</td><td class="r b" style="font-size:20px">2026</td></tr></table>
    <table class="box" style="margin-top:8px">
      <tr><td colspan="2"><div class="small">a Employee's social security number</div>${val('ssn', SSN)}</td></tr>
      <tr><td colspan="2"><div class="small">b Employer identification number (EIN)</div>${EIN}</td></tr>
      <tr><td colspan="2"><div class="small">c Employer's name, address, and ZIP code</div>Ironbridge Analytics Inc.<br>400 Copper Row, Suite 9<br>Saltmarsh City</td></tr>
      <tr><td colspan="2"><div class="small">e Employee's name, address, and ZIP code</div>Jordan Vellacott<br>18 Finch Lane, Apt 3<br>Saltmarsh City</td></tr>
      <tr>${cell('1 Wages, tips, other compensation', 'w2_1', money(box1))}${cell('2 Federal income tax withheld', 'w2_2', money(box2))}</tr>
      <tr>${cell('3 Social security wages', 'w2_3', money(box3))}${cell('4 Social security tax withheld', 'w2_4', money(box4))}</tr>
      <tr>${cell('5 Medicare wages and tips', 'w2_5', money(box5))}${cell('6 Medicare tax withheld', 'w2_6', money(box6))}</tr>
      <tr><td><div class="small">7 Social security tips</div>&nbsp;</td><td><div class="small">8 Allocated tips</div>&nbsp;</td></tr>
      <tr><td><div class="small">12a See instructions for box 12</div>D &nbsp; ${val('w2_12d', money(k401))}</td>
          <td><div class="small">12b</div>DD &nbsp; ${val('w2_12dd', money(healthCost))}</td></tr>
      <tr><td><div class="small">13 Statutory employee / Retirement plan / Third-party sick pay</div>Retirement plan: X</td><td><div class="small">14 Other</div>&nbsp;</td></tr>
    </table>
    <table class="box" style="margin-top:8px">
      <tr><td><div class="small">15 State / Employer's state ID number</div>NY &nbsp; 77-4410923</td>
          ${cell('16 State wages, tips, etc.', 'w2_16', money(box1))}${cell('17 State income tax', 'w2_17', money(box17))}</tr>
    </table>
    <p class="small">Copy C, for employee's records. This is a made-up form for testing.</p>
  `);
  return {
    id: 'w2', kind: 'w2', title: 'W-2', household: 'spark',
    fields: { w2_1: box1, w2_2: box2, w2_3: box3, w2_4: box4, w2_5: box5, w2_6: box6, w2_12d: k401, w2_12dd: healthCost, w2_16: box1, w2_17: box17, w2_state: 'NY' },
    html,
    aim: { glare: 'w2_4', thumb: 'w2_17', note: 'w2_1', pen: { field: 'w2_2', char: 4 } },
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Bank statement. Household "cards": checking ends the month at 1,800, two paychecks of 2,150 come in.
function bank({ printedEnd = null } = {}) {
  const begin = 1512.4;
  const lines = [
    ['11/02', 'Rent, Alder Court Apartments', -1750], ['11/03', 'Greenway Market', -212.36],
    ['11/06', 'Direct deposit, Harbor Lane Bakery payroll', 2150], ['11/07', 'Card payment, Northfield Card Services', -400],
    ['11/09', 'Student loan payment', -230], ['11/10', 'Lakeshore Electric', -96.14], ['11/11', 'Cash withdrawal', -200],
    ['11/12', 'Mobile phone bill', -85], ['11/13', 'Transfer to savings', -150], ['11/14', 'Greenway Market', -188.75],
    ['11/16', 'Transit pass', -64], ['11/17', 'Home internet', -60], ['11/18', 'Corner Noodle House', -58.4],
    ['11/20', 'Direct deposit, Harbor Lane Bakery payroll', 2150], ['11/21', 'Thread and Needle Clothing', -250],
    ['11/23', 'Greenway Market', -175], ['11/24', 'Gym membership', -45], ['11/25', 'Pharmacy', -31.76], ['11/27', 'Film streaming', -15.99],
  ];
  const moneyIn = cents(lines.filter(l => l[2] > 0).reduce((s, l) => s + l[2], 0));
  const moneyOut = cents(-lines.filter(l => l[2] < 0).reduce((s, l) => s + l[2], 0));
  const end = cents(begin + moneyIn - moneyOut);
  mustEqual(end, 1800, 'bank ending balance');
  const shownEnd = printedEnd ?? end; // the trap prints an ending balance that does not add up
  let running = begin;
  const rows = lines.map(l => {
    running = cents(running + l[2]);
    return `<tr class="line"><td>${l[0]}</td><td>${l[1]}</td><td class="r">${money(l[2])}</td><td class="r">${money(running)}</td></tr>`;
  }).join('');
  const html = page('14px "Liberation Sans", Arial, sans-serif', `
    <h1>Cedar Point Savings Bank</h1>
    <div class="small">Member statement. Questions: visit any branch.</div>
    <table style="margin-top:10px"><tr>
      <td style="padding-left:0">Dana Whitcombe<br>212 Alder Court, Apt 5<br>Dunmore Falls</td>
      <td>Everyday Checking<br>Account number: ${val('acct', BANK_ACCOUNT)}<br>Statement period: 11/01/2026 to 11/30/2026</td>
    </tr></table>
    <h2>Account summary</h2>
    <table style="width:60%">
      <tr class="line"><td>Beginning balance on 11/01/2026</td><td class="r">${val('bank_begin', money(begin))}</td></tr>
      <tr class="line"><td>Deposits and other additions</td><td class="r">${val('bank_in', money(moneyIn))}</td></tr>
      <tr class="line"><td>Withdrawals and other subtractions</td><td class="r">${val('bank_out', money(moneyOut))}</td></tr>
      <tr class="line b"><td>Ending balance on 11/30/2026</td><td class="r">${val('bank_end', money(shownEnd))}</td></tr>
    </table>
    <h2>Account activity</h2>
    <table style="font-size:12.5px">
      <tr class="line"><th>Date</th><th>Description</th><th class="r">Amount</th><th class="r">Balance</th></tr>
      ${rows}
    </table>
  `);
  return {
    id: 'bank', kind: 'bank', title: 'Bank statement', household: 'cards',
    fields: { bank_begin: begin, bank_in: moneyIn, bank_out: moneyOut, bank_end: shownEnd, bank_acct: '7731', bank_kind: 'checking' },
    html,
    aim: { glare: 'bank_in', thumb: 'bank_end', note: 'bank_end', pen: { field: 'bank_in', char: 3 }, eight: { field: 'bank_end', char: 2 } },
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Credit card statement. Household "cards": a card with 7,400 owed at 26%.
function card() {
  const previous = 7512.18, payments = 400, purchases = 129.54, interest = 158.28;
  const balance = cents(previous - payments + purchases + interest);
  mustEqual(balance, 7400, 'card new balance');
  const limit = 9000, minimum = 222, apr = 0.26;
  const html = page('14px "Liberation Sans", Arial, sans-serif', `
    <table><tr>
      <td style="padding-left:0"><h1>Northfield Card Services</h1><div class="small">Everyday Rewards card statement</div></td>
      <td class="r">Dana Whitcombe<br>Account number: ${val('acct', CARD_ACCOUNT)}<br>Statement closing date: 11/28/2026</td>
    </tr></table>
    <table style="margin-top:14px"><tr>
      <td style="width:50%;padding-left:0">
        <h2>Summary of account activity</h2>
        <table>
          <tr class="line"><td>Previous balance</td><td class="r">${val('card_prev', money(previous))}</td></tr>
          <tr class="line"><td>Payments and credits</td><td class="r">-${money(payments)}</td></tr>
          <tr class="line"><td>Purchases</td><td class="r">${money(purchases)}</td></tr>
          <tr class="line"><td>Fees charged</td><td class="r">0.00</td></tr>
          <tr class="line"><td>Interest charged</td><td class="r">${money(interest)}</td></tr>
          <tr class="line b"><td>New balance</td><td class="r">${val('card_bal', money(balance))}</td></tr>
          <tr class="line"><td>Credit limit</td><td class="r">${val('card_limit', money(limit))}</td></tr>
          <tr class="line"><td>Available credit</td><td class="r">${money(limit - balance)}</td></tr>
        </table>
      </td>
      <td style="padding-right:0">
        <h2>Payment information</h2>
        <table class="box">
          <tr><td>New balance</td><td class="r">${money(balance)}</td></tr>
          <tr><td>Minimum payment due</td><td class="r">${val('card_min', money(minimum))}</td></tr>
          <tr><td>Payment due date</td><td class="r">12/23/2026</td></tr>
        </table>
        <p class="small">If you make only the minimum payment each period, you will pay more in interest and it will take you longer to pay off your balance.</p>
      </td>
    </tr></table>
    <h2>Transactions</h2>
    <table style="font-size:12.5px">
      <tr class="line"><th>Date</th><th>Description</th><th class="r">Amount</th></tr>
      <tr class="line"><td>11/07</td><td>Payment received, thank you</td><td class="r">-400.00</td></tr>
      <tr class="line"><td>11/09</td><td>Bramble Books</td><td class="r">34.20</td></tr>
      <tr class="line"><td>11/15</td><td>Pedal Works Cycle Repair</td><td class="r">61.34</td></tr>
      <tr class="line"><td>11/22</td><td>Sunday Table Cafe</td><td class="r">34.00</td></tr>
    </table>
    <h2>Interest charge calculation</h2>
    <table style="width:80%">
      <tr class="line"><th>Type of balance</th><th class="r">Annual percentage rate (APR)</th><th class="r">Balance subject to interest</th><th class="r">Interest charge</th></tr>
      <tr class="line"><td>Purchases</td><td class="r">${val('card_apr', '26.00%')}</td><td class="r">7,305.23</td><td class="r">${money(interest)}</td></tr>
      <tr class="line"><td>Cash advances</td><td class="r">29.99%</td><td class="r">0.00</td><td class="r">0.00</td></tr>
    </table>
  `);
  return {
    id: 'card', kind: 'card', title: 'Card statement', household: 'cards',
    fields: { card_bal: balance, card_min: minimum, card_apr: apr, card_limit: limit, card_acct: '0468' },
    html,
    aim: { glare: 'card_bal', thumb: 'card_apr', note: 'card_min', pen: { field: 'card_limit', char: 2 } },
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Two pictures that are not papers at all.
const scene = `<!doctype html><html><body style="margin:0;width:850px;height:1100px;background:linear-gradient(#8ec5ee 0%,#d7ecf8 55%,#6fae5b 55%,#3f7f3a 100%);position:relative;overflow:hidden">
  <div style="position:absolute;left:600px;top:90px;width:130px;height:130px;border-radius:50%;background:#ffd84a"></div>
  <div style="position:absolute;left:-80px;top:420px;width:620px;height:420px;border-radius:50%;background:#4f9a4a"></div>
  <div style="position:absolute;left:380px;top:470px;width:700px;height:380px;border-radius:50%;background:#5aa653"></div>
  <div style="position:absolute;left:250px;top:560px;width:240px;height:190px;background:#c9773f"></div>
  <div style="position:absolute;left:220px;top:440px;width:0;height:0;border-left:150px solid transparent;border-right:150px solid transparent;border-bottom:130px solid #7b3f24"></div>
  <div style="position:absolute;left:340px;top:650px;width:60px;height:100px;background:#4a2a18"></div>
  <div style="position:absolute;left:275px;top:600px;width:50px;height:50px;background:#e8f4fb;border:4px solid #4a2a18"></div>
  <div style="position:absolute;left:620px;top:600px;width:30px;height:170px;background:#5b3a20"></div>
  <div style="position:absolute;left:545px;top:470px;width:180px;height:180px;border-radius:50%;background:#2f6f2c"></div>
  <div style="position:absolute;left:120px;top:150px;width:200px;height:60px;border-radius:40px;background:#fff"></div>
  <div style="position:absolute;left:180px;top:120px;width:120px;height:70px;border-radius:40px;background:#fff"></div>
</body></html>`;

const prose = page('17px "Liberation Serif", "Times New Roman", serif', `
  <h1>The Lighthouse Keeper's Dog</h1>
  ${[
    'The dog came to the lighthouse on a Tuesday, or so the keeper later said, though he had long since stopped keeping track of the days. It walked up the path from the cove as if it had an appointment, sat down on the step, and waited to be let in.',
    'The keeper was not a man who liked company. He liked the lamp, the logbook, and the sound of the sea when it was in a bad mood. But the dog did not ask for much. It wanted the warm spot by the stove and a share of whatever was in the pan, and in return it listened to everything he said.',
    'In the spring the supply boat brought letters, and one of them was from his sister, who asked whether he was lonely. He read it aloud to the dog. The dog yawned. He wrote back that he was not, and for the first time in many years it was true.',
    'When the storms came in autumn the two of them climbed the stairs together each evening, the man with the oil can and the dog with nothing at all, and they watched the beam sweep out over the water until the ships had all gone by.',
    'Years later, people in the village still told the story. They did not agree on the name of the dog, or the colour of its coat, or how long it stayed. They agreed only that the light had never once gone out.',
  ].map(p => `<p style="line-height:1.6;text-align:justify">${p}</p>`).join('')}
`);

function allDocs() {
  return {
    main: [stubA(), stubB(), stubC(), w2(), bank(), card()],
    pages: [stubB({ pageOf: 1 }), stubB({ pageOf: 2 })],
    // Traps: papers that disagree with themselves.
    trapNet: { ...stubA({ printedNet: 2110 }), id: 'trap_net', title: 'Trap: stub whose printed net pay is 40 less than its own lines give' },
    trapEnd: { ...bank({ printedEnd: 1980 }), id: 'trap_end', title: 'Trap: statement whose ending balance does not add up (180 too high)' },
    unseen: [stubD()],
    fresh: [stubE(), { ...stubA({ tight: true }), id: 'stubA_tight', title: 'Stub A with the two number columns close together' }],
    notDocs: [{ id: 'scene', title: 'A drawn scene (house, tree, sun)', html: scene }, { id: 'prose', title: 'A page of a story (plain prose)', html: prose }],
  };
}

module.exports = { allDocs, SSN, BANK_ACCOUNT, CARD_ACCOUNT, money };
