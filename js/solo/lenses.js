// SPDX-License-Identifier: AGPL-3.0-only
// More of the canon as small calculators (SLAM-APP-ALL-1, sitting 3, Dec 27 2026), drawn by js/solo/calc.js like the
// canon pack: the drive to work (commute.html). The math is js/math/lenses.js, with tests; these specs only say what
// to ask and how to say the answer. Whose idea each one is, is in its fold, by author and title.
import { money } from './shell.js';
import { money as moneyOf } from '../format.js';
import { lnCommute, LN_COMMUTE, lnPocket, lnQuadrant } from '../math/lenses.js';
import { whoOf } from '../math/account.js';

const big = v => money(Math.round(v)), cents = v => moneyOf(v, { cents: true }); // cents: an hour's pay
const perMile = v => `${+(v * 100).toFixed(1)} cents`; // the IRS rate is said in cents (72.5 cents a mile)
const hrs = v => { const n = Math.round(v); return `${n.toLocaleString('en-US')} ${n === 1 ? 'hour' : 'hours'}`; };
const one = v => (+v.toFixed(1)).toLocaleString('en-US'), pct = v => `${+(v * 100).toFixed(1)}%`;
const MONTH = [0, 100, 300, 800, 1500, 3000], PAY = [0, 2000, 3500, 5000, 7500, 10000];
// What an hour of your work pays: the box on the page, else the real hourly wage the plan has on file.
const wageBox = { key: 'wage', label: 'What an hour of your work pays you', picks: [15, 20, 30, 45, 60, 90], optional: true, help: 'Take-home over the hours the job really takes. "What do I really make an hour?" works it out. Leave it empty to use the one on file, when there is one.' };
const wageOf = (v, api, ref) => { if (v.wage > 0) return { hourly: v.wage, from: 'box' }; let w = null; try { w = whoOf(api.store.doc, ref); } catch { w = null; } return w?.hourly > 0 ? { hourly: w.hourly, from: w.hourlyFrom } : { hourly: null, from: null }; };
const wageWords = from => (from === 'wage' ? 'your real hourly wage, from the wage tool' : from === 'usual' ? 'your take-home over a usual month of work' : 'the hourly pay you typed');

export const LENS_SPECS = {
  commute: {
    title: 'What does my drive to work cost in a year?', why: 'A commute is paid for twice: in the hours at the wheel, and in the hours worked to pay for the miles. Three taps show both.',
    fields: [{ key: 'miles', label: 'Miles to work, one way', unit: 'miles', picks: [3, 8, 15, 25, 40], help: 'A map app has it.' },
      { key: 'minutes', label: 'Minutes to work, one way', unit: 'minutes', picks: [10, 20, 30, 45, 60], help: 'On a usual day, door to door.' },
      { key: 'days', label: 'Days a week you drive there', options: [1, 2, 3, 4, 5, 6].map(d => [String(d), d]) }, wageBox],
    waiting: 'Tap the days a week, and the miles or the minutes. Rough numbers are fine.',
    run: (v, ref, api) => { const W = wageOf(v, api, ref); return { ...lnCommute({ miles: v.miles, minutes: v.minutes, days: v.days, perMile: ref.mileage.rate, hourly: W.hourly }), wageFrom: W.from }; },
    chart: R => (R.driveHours != null && R.payHours != null ? { kind: 'bars', caption: 'A year of the drive, in hours', items: [{ label: 'Driving', value: R.driveHours, text: hrs(R.driveHours), tone: 'second' }, { label: 'Working to pay for it', value: R.payHours, text: hrs(R.payHours) }] } : null),
    answer: R => ({ lead: R.hours != null ? 'In a year, the drive to work takes, driving and paying,' : R.driveHours != null ? 'In a year, you are at the wheel for' : 'In a year, the miles cost about',
      big: R.hours != null ? hrs(R.hours) : R.driveHours != null ? hrs(R.driveHours) : big(R.cost),
      line: [R.driveHours != null ? `${hrs(R.driveHours)} at the wheel.` : null, R.cost != null ? `${Math.round(R.milesYear).toLocaleString('en-US')} miles at ${perMile(R.perMile)} a mile is ${big(R.cost)} a year.` : null,
        R.payHours != null ? `That is ${hrs(R.payHours)} of work to pay for.` : R.cost != null ? 'Add what an hour of your work pays to see it in hours.' : null, R.workDays != null ? `All together, about ${one(R.workDays)} work days of ${LN_COMMUTE.workDay} hours.` : null].filter(Boolean).join(' '),
      rows: [...(R.driveHours != null ? [['At the wheel', `${R.trips} one-way trips of ${R.minutes} minutes`, hrs(R.driveHours)]] : []), ...(R.cost != null ? [['What the miles cost', `${perMile(R.perMile)} a mile, the IRS rate`, big(R.cost)]] : []),
        ...(R.payHours != null ? [['Work that pays for the miles', `at ${cents(R.hourly)} an hour`, hrs(R.payHours)]] : []),
        ...(R.closer.cost != null ? [['Each mile closer to work', R.closer.hours != null ? `and ${one(R.closer.hours)} hours of driving` : null, `${big(R.closer.cost)} a year`]] : [])],
      math: [`${R.days} ${R.days === 1 ? 'day' : 'days'} a week, there and back, for ${R.weeks} weeks is ${R.trips} one-way trips a year.`,
        ...(R.driveHours != null ? [`${R.trips} trips x ${R.minutes} minutes, divided by 60 = ${hrs(R.driveHours)} of driving.`] : []),
        ...(R.cost != null ? [`${R.trips} trips x ${R.miles} miles = ${Math.round(R.milesYear).toLocaleString('en-US')} miles. At ${perMile(R.perMile)} a mile that is ${big(R.cost)}.`] : []),
        ...(R.payHours != null ? [`${big(R.cost)} divided by ${cents(R.hourly)} an hour (${wageWords(R.wageFrom)}) = ${hrs(R.payHours)} of work.`] : []),
        ...(R.closer.cost != null ? [`One mile closer: ${R.trips} trips x ${perMile(R.perMile)} = ${big(R.closer.cost)} a year.`] : [])],
      small: `${perMile(R.perMile)} a mile is the IRS standard mileage rate for 2026: its figure for gas, upkeep, insurance and the car wearing out, all in. Your own car may cost more or less a mile. ${R.weeks} weeks of driving a year is SLAM's own guess.`,
      fold: [['Whose idea this is', 'Mr. Money Mustache\'s post "The True Cost of Commuting" prices a commute in dollars and in hours of life, and says a few miles of distance are worth far more than most people think when they choose where to live.', 'There is no right answer here. A longer drive can buy a home you love or a job that pays more; the number is here so the choice is made with it in view.']] }),
  },
  pocket: {
    title: 'Does it put money in my pocket, or take it out?', why: 'A net worth statement counts what a thing is worth. This counts what it does each month: the cash it brings in, less the cash it takes.',
    boxes: 'One thing you own',
    fields: [{ key: 'brings', label: 'What it brings in, in a month', picks: MONTH, optional: true, help: 'Rent, dividends, interest, what it earns. $0 is an answer.' },
      { key: 'payment', label: 'Its loan payment in a month', picks: MONTH, optional: true, help: 'A mortgage, a car loan. $0 when it is paid off.' },
      { key: 'costs', label: 'What else it costs in a month', picks: MONTH, optional: true, help: 'Tax, insurance, upkeep, fuel, fees. A yearly bill divided by 12.' },
      { key: 'value', label: 'What it is worth today', picks: [5000, 20000, 100000, 300000, 600000], optional: true, help: 'Leave it empty to leave net worth out.' },
      { key: 'owed', label: 'What is still owed on it', picks: [0, 10000, 50000, 200000, 400000], optional: true, when: v => v.value != null }],
    waiting: 'Tap what it brings in or what it costs in a month. A home you live in, a car, a rental, a fund: any one thing.',
    run: v => lnPocket(v),
    chart: R => ({ kind: 'bars', caption: 'A month of this one thing', items: [{ label: 'Comes in', value: R.in, text: big(R.in), tone: 'second' }, { label: 'Goes out', value: R.out, text: big(R.out) }] }),
    answer: R => ({ lead: R.side === 'in' ? 'Each month, this puts in your pocket' : R.side === 'out' ? 'Each month, this takes out of your pocket' : 'Each month, this comes out even:', big: `${big(Math.abs(R.net))} a month`,
      line: [`${big(R.in)} comes in and ${big(R.out)} goes out.`, R.side === 'even' ? null : `Over a year that is ${big(Math.abs(R.year))} ${R.side === 'in' ? 'in' : 'out'}.`,
        R.equity != null ? `On a net worth statement it counts as ${big(R.equity)} you own. Both are true at once: one is what it is worth, the other is what it does each month.` : null].filter(Boolean).join(' '),
      rows: [['Comes in', 'a month', big(R.in)], ['Loan payment', 'a month', big(R.payment)], ['Other costs', 'a month', big(R.costs)],
        ...(R.equity != null ? [['What you own of it', R.owed > 0 ? `${big(R.value)} less ${big(R.owed)} owed` : null, big(R.equity)]] : []),
        ...(R.cashOn != null ? [['A year of its cash, over what you own of it', null, pct(R.cashOn)]] : [])],
      math: [`${big(R.in)} in, less ${big(R.payment)} of loan payment and ${big(R.costs)} of other costs, is ${big(R.net)} a month.`, `Times 12 is ${big(R.year)} a year.`,
        ...(R.equity != null ? [`What you own of it: ${big(R.value)} less ${big(R.owed)} owed = ${big(R.equity)}.`] : []), ...(R.cashOn != null ? [`${big(R.year)} a year over ${big(R.equity)} = ${pct(R.cashOn)}.`] : []),
        'A rise or fall in what it is worth is not counted here, and neither is the part of a loan payment that pays the loan down. This is cash only.'],
      small: 'A home you live in often takes cash each month and is still worth owning to you: it is also where you live. The number is here so the choice is made with it in view.',
      fold: [['Whose idea this is', 'Robert Kiyosaki\'s "Rich Dad Poor Dad" sorts what a person owns by cash, not by price: an asset puts money in your pocket, and a liability takes it out.', 'Accountants use the words differently: on a net worth statement an asset is anything you own that is worth something. This page shows both numbers side by side.']] }),
  },
  quadrant: {
    title: 'Where does my income come from?', why: 'Four ways money comes in: a job, working for yourself, a business that runs without you, and investments. The mix shows how much of it needs your hours.',
    boxes: 'A month of income, by how it is earned',
    fields: [{ key: 'job', label: 'From a job (a paycheck)', picks: PAY, optional: true, help: 'Take-home in a month.' }, { key: 'self', label: 'From working for yourself', picks: PAY, optional: true, help: 'Freelance, gigs, a practice: it stops when you stop.' },
      { key: 'business', label: 'From a business that runs without you', picks: MONTH, optional: true, help: 'It has people or systems that do the work.' }, { key: 'investing', label: 'From investments', picks: MONTH, optional: true, help: 'Rent after costs, dividends, interest.' },
      { key: 'spending', plan: 'spending', label: 'What you spend in a month', picks: [2000, 3500, 5000, 7500], optional: true, help: 'Leave it empty to leave it out.' }],
    waiting: 'Tap what comes in each way in a month. Leave a box empty when nothing comes in that way.',
    run: v => lnQuadrant(v),
    chart: R => ({ kind: 'bars', caption: 'A month of income, by how it is earned', items: R.parts.map((p, i) => ({ label: `${p.letter}: ${p.label}`, value: p.amt, text: `${big(p.amt)} · ${pct(p.share)}`, tone: i < 2 ? 'soft' : 'second' })) }),
    answer: R => ({ lead: 'Of the money that comes in each month, the part that comes in without your hours is', big: pct(R.withoutShare),
      line: [`${big(R.without)} of ${big(R.total)} comes from a business that runs without you or from investments. ${big(R.working)} comes from your own hours.`, R.covered != null ? `That ${big(R.without)} covers ${pct(R.covered)} of the ${big(R.spending)} you spend in a month.` : null].filter(Boolean).join(' '),
      rows: R.parts.map(p => [`${p.letter}: ${p.label}`, pct(p.share), big(p.amt)]),
      math: [`${R.parts.map(p => big(p.amt)).join(' + ')} = ${big(R.total)} a month.`, `B + I: ${big(R.parts[2].amt)} + ${big(R.parts[3].amt)} = ${big(R.without)}, which is ${pct(R.withoutShare)} of ${big(R.total)}.`,
        ...(R.covered != null ? [`${big(R.without)} over ${big(R.spending)} of spending = ${pct(R.covered)}.`] : [])],
      small: 'No mix is the right one. A paycheck is steady and comes with benefits; the right side takes money or years to build.',
      fold: [['Whose idea this is', 'Robert Kiyosaki\'s "Rich Dad\'s Cashflow Quadrant" names four ways to earn: E for employee, S for self-employed, B for business owner, I for investor. The left side (E and S) trades hours for money; the right side (B and I) does not.', 'The book argues for moving to the right side. This page only shows the mix.']] }),
  },
};
// The shelf on the hub, in order: [page, what the button says].
export const LENS_SHELF = [['commute', 'What my drive to work costs'], ['pocket', 'In my pocket, or out of it?'], ['quadrant', 'Where my income comes from']];
