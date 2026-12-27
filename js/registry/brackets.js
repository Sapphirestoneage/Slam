// SPDX-License-Identifier: AGPL-3.0-only
// Two sums over a bracket table of the Assumptions tab, as formula text: the workbook's own versions of byBrackets and
// takenBack in js/math/taxcore.js. t is taxable income, a is New York adjusted gross income, table the table's name.

// The tax on t by a table's brackets.
export const bracket = (t, table) => `SUMPRODUCT((${t}>${table}_over)*(${t}-${table}_over)*${table}_step)`;

// What New York takes back of its lower rates over NY_backOver of income. Row by row: the smaller of t and the row's
// start, times its rate step, for the rows under the line and the rows t reaches, times the share that has come in
// (0 to 1 across NY_backSpan of income above the row's From). ABS stands in for MIN and MAX, which would add a list up.
export const takeBack = (t, a, table) => `SUMPRODUCT(${table}_step*(${t}+${table}_over-ABS(${t}-${table}_over))/2*(((${table}_over<=NY_backOver)+(${t}>${table}_over))>0)`
  + `*(ABS(${a}-${table}_from)-ABS(${a}-${table}_from-NY_backSpan)+NY_backSpan)/(2*NY_backSpan))`;

// New York State's tax on a of income: k is single, joint or head.
export const nyTax = (a, k) => { const t = `MAX(0,${a}-NY_std_${k})`; return `(${bracket(t, `NY_${k}`)}+${takeBack(t, a, `NY_${k}`)})`; };
// New York City's tax on the same income (the city takes nothing back).
export const nycTax = (a, k) => bracket(`MAX(0,${a}-NY_std_${k})`, `NYC_${k}`);
