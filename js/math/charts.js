// SPDX-License-Identifier: AGPL-3.0-only
// The math of the chart tools (charts/*.html): one function a tool. Each takes a few numbers and returns what the
// chart draws, so the pages only draw. Returns are after inflation, so every amount is in today's dollars.
// These pages are opened from links people send, so this file loads two small ones and no more. Where SLAM has a bigger
// engine for the same question (ask.askPayoff, solo.realWageOf), test/charts-tools.test.js holds the two to one answer.
import { qcGrow, qcMonthlyOf } from './quick.js';
import { coFlatVsAum } from './coachfee.js';

const YEAR = 12;
const at = (start, monthly, rate, years) => qcGrow(start, monthly, qcMonthlyOf(rate) * YEAR, years * YEAR);
const years = (n, f) => Array.from({ length: n + 1 }, (_, y) => f(y));

// Watch your money grow: the total each year, and how much of it was put in.
export function chGrow({ age, until, start, monthly, rate }) {
  const n = Math.max(1, until - age), total = years(n, y => at(start, monthly, rate, y)), put = years(n, y => start + monthly * YEAR * y);
  return { n, total, put, end: total[n], putEnd: put[n], growth: total[n] - put[n] };
}

// What waiting costs: the same monthly amount, started now and started `wait` years from now.
export function chWait({ monthly, wait, span, rate }) {
  const late = Math.min(wait, span), now = years(span, y => at(0, monthly, rate, y)), later = years(span, y => (y <= late ? 0 : at(0, monthly, rate, y - late)));
  return { now, later, late, end: now[span], endLater: later[span], cost: now[span] - later[span], notPut: monthly * YEAR * late };
}

// Card debt: the balance month by month at this payment, and with something added to it.
function payDown(balance, apr, payment) {
  const path = [balance]; let owed = balance, interest = 0;
  while (owed > 0.005 && path.length <= 1200) { const i = owed * apr / YEAR; interest += i; owed = Math.max(0, owed + i - payment); path.push(owed); }
  return { months: path.length - 1, interest, path };
}
export function chCards({ balance, apr, payment, extra }) {
  const need = Math.floor(balance * apr / YEAR) + 1, more = payment + extra, b = more >= need ? payDown(balance, apr, more) : null, second = { path2: b?.path ?? null, months2: b?.months ?? null, interest2: b?.interest ?? null };
  if (payment >= need) { const a = payDown(balance, apr, payment); return { never: false, need, ...a, ...second, sooner: a.months - b.months, saved: a.interest - b.interest }; }
  const path = [balance];
  for (let m = 0; m < 60; m++) path.push(path[m] * (1 + apr / YEAR) - payment);
  return { never: true, need, path, ...second };
}

// When work could be optional: what is kept each month is invested until it can pay the spending at `draw` a year.
export function chFree({ age, takeHome, spending, invested, rate, draw = 0.04 }) {
  const target = spending * YEAR / draw, kept = takeHome - spending, r = qcMonthlyOf(rate), most = 70 * YEAR;
  let have = invested, m = 0; const path = [invested];
  while (have < target && m < most) { have = have * (1 + r) + kept; m++; if (m % YEAR === 0) path.push(Math.max(0, have)); if (have <= 0 && kept <= 0) break; }
  const there = have >= target, n = there ? Math.max(1, Math.ceil(m / YEAR)) : 40;
  while (path.length <= n) path.push(Math.max(0, at(invested, kept, rate, path.length)));
  return { target, kept, there, months: there ? m : null, years: there ? m / YEAR : null, atAge: there ? age + m / YEAR : null, path: path.slice(0, n + 1), n };
}

// What a yearly fee takes: the same money with and without it.
export function chFee({ start, monthly, fee, span, rate }) {
  const run = coFlatVsAum({ start, add: monthly * YEAR, years: span, growth: rate, aum: fee }).rows, last = run[run.length - 1];
  return { without: run.map(x => x.none), with: run.map(x => x.aum), lost: last.none - last.aum, share: last.none > 0 ? (last.none - last.aum) / last.none : 0, end: last.aum, endWithout: last.none };
}

// A price in hours of work, at what an hour really pays once the commute is counted; and the same price invested.
export function chHours({ price, takeHome, hours, commute, span = 30, rate = 0.07 }) {
  const week = hours + commute, wage = week > 0 && week <= 168 ? takeHome * YEAR / 52 / week : 0;
  if (!(wage > 0)) return { ready: false };
  const h = price / wage, day = week / 5;
  return { ready: true, wage, hours: h, day, days: h / day, later: at(price, 0, rate, span), span };
}

// Where the paycheck goes: each group, and what is left (or short).
export function chFlow({ takeHome, ...groups }) {
  const out = Object.entries(groups).map(([key, value]) => ({ key, value })), spent = out.reduce((s, g) => s + g.value, 0), left = takeHome - spent;
  return { takeHome, out, spent, left, short: left < 0, share: takeHome > 0 ? left / takeHome : 0 };
}

// The market game: `n` years in a row from history, starting anywhere (pick is 0 to 1).
export function chDeal(history, n, pick) {
  const last = history.length - n, i = Math.min(last, Math.floor(pick * (last + 1)));
  return history.slice(i, i + n).map(y => ({ year: y.year, change: y.stocks }));
}
// Where the player stands after the years played, next to staying in the whole time. A year out keeps up with
// inflation and earns nothing on top.
export function chPlay(dealt, choices, start = 10000) {
  const you = [start], market = [start];
  choices.forEach((inIt, i) => { const g = 1 + dealt[i].change; you.push(you[i] * (inIt ? g : 1)); market.push(market[i] * g); });
  return { you, market, gap: you[you.length - 1] - market[market.length - 1] };
}

// All at once, or in equal parts at the start of each of `parts` years: both measured at the end of the last of those
// years, from every start year in history. Money still waiting keeps up with inflation and earns nothing on top.
export function chSpread(history, { amount, parts }) {
  const rows = [];
  for (let i = 0; i + parts <= history.length; i++) {
    let once = amount, bit = 0, wait = amount;
    for (let k = 0; k < parts; k++) { const g = 1 + history[i + k].stocks; bit = (bit + amount / parts) * g; wait -= amount / parts; once *= g; }
    rows.push({ year: history[i].year, once, bit: bit + Math.max(0, wait), diff: once - bit });
  }
  const wins = rows.filter(r => r.diff > 0).length, mid = [...rows].sort((a, b) => a.diff - b.diff)[Math.floor(rows.length / 2)];
  return { rows, wins, share: wins / rows.length, typical: mid.diff, best: rows.reduce((a, b) => (b.diff > a.diff ? b : a)), worst: rows.reduce((a, b) => (b.diff < a.diff ? b : a)) };
}
