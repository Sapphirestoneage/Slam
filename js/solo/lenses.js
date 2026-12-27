// SPDX-License-Identifier: AGPL-3.0-only
// More of the canon as small calculators (SLAM-APP-ALL-1, sitting 3, Dec 27 2026), drawn by js/solo/calc.js like the
// canon pack: the drive to work (commute.html). The math is js/math/lenses.js, with tests; these specs only say what
// to ask and how to say the answer. Whose idea each one is, is in its fold, by author and title.
import { money } from './shell.js';
import { money as moneyOf } from '../format.js';
import { lnCommute, LN_COMMUTE, lnPocket, lnQuadrant, lnStage, LN_STAGE, lnDreamline, LN_DREAM, lnValue, lnPopup, lnAlgebra, lnRegret } from '../math/lenses.js';
import { whoOf } from '../math/account.js';
import { csStages, CS_STAGES, CS_SPLITS } from '../math/couplestage.js'; // BL.10
import { federalTax } from '../math/income.js';

const big = v => money(Math.round(v)), cents = v => moneyOf(v, { cents: true }); // cents: an hour's pay
const perMile = v => `${+(v * 100).toFixed(1)} cents`; // the IRS rate is said in cents (72.5 cents a mile)
const hrs = v => { const n = Math.round(v); return `${n.toLocaleString('en-US')} ${n === 1 ? 'hour' : 'hours'}`; };
const one = v => (+v.toFixed(1)).toLocaleString('en-US'), pct = v => `${+(v * 100).toFixed(1)}%`;
const YEAR = [40000, 60000, 90000, 120000, 180000], MONTH = [0, 100, 300, 800, 1500, 3000], PAY = [0, 2000, 3500, 5000, 7500, 10000];
// What an hour of your work pays: the box on the page, else the real hourly wage the plan has on file.
const wageBox = { key: 'wage', label: 'What an hour of your work pays you', picks: [15, 20, 30, 45, 60, 90], optional: true, help: 'Take-home over the hours the job really takes. "What do I really make an hour?" works it out. Leave it empty to use the one on file, when there is one.' };
const wageOf = (v, api, ref) => { if (v.wage > 0) return { hourly: v.wage, from: 'box' }; let w = null; try { w = whoOf(api.store.doc, ref); } catch { w = null; } return w?.hourly > 0 ? { hourly: w.hourly, from: w.hourlyFrom } : { hourly: null, from: null }; };
const wageWords = from => (from === 'wage' ? 'your real hourly wage, from the wage tool' : from === 'usual' ? 'your take-home over a usual month of work' : 'the hourly pay you gave');

const pts = v => { const n = Math.round(Math.abs(v) * 100); return `${n} ${n === 1 ? 'point' : 'points'}`; };
const whole = v => `${Math.round(v * 100)}%`, two = v => (+v.toFixed(2)).toLocaleString('en-US');
// Five taps, 1 to 5, with a word on each end.
const FIVE = (low, high) => [[`1 · ${low}`, 1], ['2', 2], ['3', 3], ['4', 4], [`5 · ${high}`, 5]];
const VALUE_NAME = { outcome: 'They want it more', likely: 'They are surer of it', delay: 'They see it sooner', effort: 'It asks less of them' };
const STEP = { outcome: 'make the result one they want more.', likely: 'make them surer they will get it.', delay: 'get them a first result sooner.', effort: 'ask less work of them.' };
const ALG_NAME = { focus: 'Focus', stoicism: 'Stoicism', time: 'Time', diversification: 'Diversification' };
const ALG_STEP = { focus: 'That is the income side: the skill or the work that pays more.', stoicism: 'That is more months where spending stays under what comes in.', time: 'That is starting sooner and leaving the money in.', diversification: 'That is spreading what you own over more things, such as a broad fund.' };
const REGRET = [['Not at all', 'none'], ['Some', 'some'], ['A lot', 'alot']], REGRET_WORD = { none: 'no regret', some: 'some regret', alot: 'a lot of regret' };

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
      { key: 'owed', label: 'What is still owed on it', picks: [0, 10000, 50000, 200000, 400000], optional: true, help: 'The loan balance, from its statement. $0 when it is paid off.' }],
    waiting: 'Tap what it brings in or what it costs in a month. A home you live in, a car, a rental, a fund: any one thing.',
    run: v => lnPocket(v),
    chart: R => ({ kind: 'bars', caption: 'A month of this one thing', items: [{ label: 'Comes in', value: R.in, text: big(R.in), tone: 'second' }, { label: 'Goes out', value: R.out, text: big(R.out) }] }),
    answer: R => ({ lead: R.side === 'in' ? 'Each month, this puts in your pocket' : R.side === 'out' ? 'Each month, this takes out of your pocket' : 'Each month, this comes out even:', big: `${big(Math.abs(R.net))} a month`,
      line: [`${big(R.in)} comes in and ${big(R.out)} goes out.`, R.side === 'even' ? null : `Over a year that is ${big(Math.abs(R.year))} ${R.side === 'in' ? 'in' : 'out'}.`,
        R.equity != null ? R.equity < 0 ? `More is owed on it than it is worth, so on a net worth statement it takes ${big(-R.equity)} off. Both are true at once: one is what it is worth, the other is what it does each month.` : `On a net worth statement it counts as ${big(R.equity)} you own. Both are true at once: one is what it is worth, the other is what it does each month.` : R.needOwed ? 'It has a loan payment, so part of its worth is owed. Add what is still owed to see what you own of it.' : null].filter(Boolean).join(' '),
      rows: [['Comes in', 'a month', big(R.in)], ['Loan payment', 'a month', big(R.payment)], ['Other costs', 'a month', big(R.costs)],
        ...(R.equity != null ? [[R.equity < 0 ? 'Owed past what it is worth' : 'What you own of it', R.owed > 0 ? (R.equity < 0 ? `${big(R.owed)} owed less ${big(R.value)}` : `${big(R.value)} less ${big(R.owed)} owed`) : null, big(Math.abs(R.equity))]] : []),
        ...(R.cashOn != null ? [['A year of its cash, over what you own of it', null, pct(R.cashOn)]] : [])],
      math: [`${big(R.in)} in, less ${big(R.payment)} of loan payment and ${big(R.costs)} of other costs, is ${big(R.net)} a month.`, `Times 12 is ${big(R.year)} a year.`,
        ...(R.equity != null ? [R.equity < 0 ? `Owed past what it is worth: ${big(R.owed)} owed less ${big(R.value)} = ${big(-R.equity)}.` : `What you own of it: ${big(R.value)} less ${big(R.owed)} owed = ${big(R.equity)}.`] : []), ...(R.cashOn != null ? [`${big(R.year)} a year over ${big(R.equity)} = ${pct(R.cashOn)}.`] : []),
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
  stage: {
    title: 'Am I building my pile, or living on it?', why: 'Two stages, by which way the money moves: adding to your investments, or taking from them. Each stage goes with a different mix of stocks and bonds.',
    boxes: 'A month of your investments',
    fields: [{ key: 'adding', label: 'What you add to your investments in a month', picks: [0, 200, 500, 1000, 2000], optional: true, help: 'A 401(k), an IRA, a brokerage account: all of it together. $0 is an answer.' },
      { key: 'taking', label: 'What you take out of them in a month', picks: [0, 500, 1500, 3000, 5000], optional: true, help: '$0 while you are still working and adding.' },
      { key: 'invested', plan: 'invested', label: 'What you have invested', picks: [10000, 50000, 150000, 500000, 1000000], optional: true, help: 'Leave it empty to leave the dollars out.' },
      { key: 'stockNow', label: 'The share of it in stocks today', picks: [0.4, 0.6, 0.8, 0.9, 1], unit: '%', scale: 100, optional: true, help: 'Stock funds count. "What is in my investments?" works it out from your accounts.' }],
    waiting: 'Tap what you add in a month, or what you take out. $0 is an answer.',
    run: v => lnStage(v),
    chart: R => (R.stockNow != null ? { kind: 'bars', caption: 'The share in stocks', items: [{ label: 'Today', value: R.stockNow, text: whole(R.stockNow), tone: 'second' }, { label: 'This stage, by the book', value: R.stock, text: whole(R.stock) }] } : null),
    answer: R => ({ lead: R.stage === 'building' ? 'More goes in than comes out. The stage you are in is' : R.stage === 'living' ? 'More comes out than goes in. The stage you are in is' : 'As much comes out as goes in. You are', big: R.stage === 'building' ? 'building it' : R.stage === 'living' ? 'living on it' : 'between the two',
      line: [`${big(R.adding)} a month goes in and ${big(R.taking)} comes out.`, `For this stage the book's mix is about ${whole(R.stock)} in stocks${R.rest > 0 ? ` and ${whole(R.rest)} in bonds and cash` : ''}.`,
        R.gap != null ? (Math.abs(R.gap) < 0.05 ? `You hold ${whole(R.stockNow)} in stocks, which is close to it.` : `You hold ${whole(R.stockNow)} in stocks, ${pts(R.gap)} ${R.gap > 0 ? 'more' : 'less'} than that.`) : null,
        R.rate != null ? `What you take out in a year is ${pct(R.rate)} of the pile.` : null].filter(Boolean).join(' '),
      rows: [['Goes in', 'a month', big(R.adding)], ['Comes out', 'a month', big(R.taking)], ['The mix for this stage', 'stocks', whole(R.stock)], ...(R.stockNow != null ? [['Your mix today', 'stocks', whole(R.stockNow)]] : []),
        ...(R.move != null && Math.abs(R.gap) >= 0.05 ? [['The gap between the two, in dollars', R.move > 0 ? 'less in stocks today' : 'more in stocks today', big(Math.abs(R.move))]] : [])],
      math: [`${big(R.adding)} in less ${big(R.taking)} out = ${big(R.net)} a month. ${R.net > 0 ? 'Above zero: building.' : R.net < 0 ? 'Under zero: living on it.' : 'Zero: between the two.'}`,
        ...(R.gap != null ? [`${whole(R.stockNow)} today less ${whole(R.stock)} for the stage = ${pts(R.gap)} ${R.gap >= 0 ? 'more' : 'less'}.`] : []),
        ...(R.move != null ? [`${pts(R.gap)} of every 100, on ${big(R.invested)} = ${big(Math.abs(R.move))}.`] : []), ...(R.rate != null ? [`${big(R.taking - R.adding)} a month x 12, over ${big(R.invested)} = ${pct(R.rate)} a year.`] : [])],
      small: `${whole(LN_STAGE.building)} in stocks while building and about ${whole(LN_STAGE.living)} once living on it is SLAM's own guess at what the book has in mind, not a quote from it. The book is one author's view, not a rule: how you sleep when stocks fall counts too, and so does money you will need within a few years.`,
      fold: [['Whose idea this is', 'JL Collins\'s "The Simple Path to Wealth" splits an investing life in two: the wealth accumulation stage, while you work and add, and the wealth preservation stage, once you live on what you built. He holds nearly all stocks in the first and adds bonds in the second.', 'Most target-date funds do the same thing more slowly, by age. "What is in my investments?" shows that guide next to your own mix.']] }),
  },
  dreamline: {
    title: 'What would my dream life cost in a month?', why: 'Dreams feel far away until they have a price and a date. Price up to three, pick a timeline, and see the monthly income that pays for them and for life as it is.',
    boxes: 'Up to three dreams, and a timeline',
    fields: [{ key: 'd1', label: 'A thing you dream of having: what it costs', picks: [500, 2000, 5000, 15000, 40000], optional: true, help: 'One time. A rough price is fine.' },
      { key: 'd2', label: 'A thing you dream of doing: what it costs', picks: [500, 2000, 5000, 15000, 40000], optional: true, help: 'A trip, a course, a season somewhere.' },
      { key: 'd3', label: 'A thing you dream of being: what it costs', picks: [500, 2000, 5000, 15000, 40000], optional: true, help: 'Being is priced as doing: "fluent in Spanish" is the lessons.' },
      { key: 'monthly', label: 'What the dreams would add to each month', picks: [0, 100, 300, 800, 1500], optional: true, help: 'A payment, a membership, rent somewhere better.' },
      { key: 'months', label: 'The timeline', options: LN_DREAM.months.map(m => [`${m} months`, m]) },
      { key: 'spending', plan: 'spending', label: 'What you spend in a month now', picks: [2000, 3500, 5000, 7500] },
      { key: 'takeHome', plan: 'takeHome', label: 'What you bring home in a month', picks: PAY, optional: true, help: 'Leave it empty to leave the comparison out.' }],
    waiting: (v, R) => `This needs ${(R.needs ?? ['a dream with a cost']).join(', and ')}.`,
    run: v => lnDreamline({ dreams: [{ name: 'Having', cost: v.d1 }, { name: 'Doing', cost: v.d2 }, { name: 'Being', cost: v.d3 }], months: v.months, monthly: v.monthly, spending: v.spending, takeHome: v.takeHome }),
    chart: R => ({ kind: 'bars', caption: 'The month that pays for it', items: [{ label: 'Life as it is, with a cushion', value: R.life, text: big(R.life), tone: 'soft' }, { label: 'The dreams', value: R.dreamMonth, text: big(R.dreamMonth), tone: 'second' }] }),
    answer: R => ({ lead: `To pay for these dreams in ${R.months} months, and for life as it is, the month to aim for is`, big: `${big(R.tmi)} a month`,
      line: [`That is ${cents(R.tdi)} a day.`, `The dreams are ${big(R.dreamMonth)} of it; life as it is, with a cushion, is ${big(R.life)}.`,
        R.gap == null ? null : R.gap > 0 ? `You bring home ${big(R.takeHome)}, so the dreams ask for ${big(R.gap)} more a month.` : `You bring home ${big(R.takeHome)}, which already covers it with ${big(-R.gap)} to spare.`].filter(Boolean).join(' '),
      rows: [...R.rows.map(d => [d.name, `${big(d.cost)} over ${R.months} months`, `${big(d.month)} a month`]), ...(R.monthly > 0 ? [['Added to each month', null, `${big(R.monthly)} a month`]] : []), ['Life as it is', `${big(R.spending)} x ${R.buffer}`, `${big(R.life)} a month`]],
      math: [...R.rows.map(d => `${d.name}: ${big(d.cost)} divided by ${R.months} months = ${big(d.month)} a month.`), `The dreams: ${[...R.rows.map(d => big(d.month)), ...(R.monthly > 0 ? [big(R.monthly)] : [])].join(' + ')} = ${big(R.dreamMonth)} a month.`,
        `Life as it is: ${big(R.spending)} x ${R.buffer} = ${big(R.life)}.`, `${big(R.dreamMonth)} + ${big(R.life)} = ${big(R.tmi)} a month. Divided by ${LN_DREAM.days} days = ${cents(R.tdi)} a day.`, ...(R.gap != null ? [`${big(R.tmi)} less ${big(R.takeHome)} of take-home = ${big(R.gap)}.`] : [])],
      small: `The ${R.buffer} is the worksheet's cushion on monthly costs, and a month is counted as ${LN_DREAM.days} days. Both are SLAM's own guess at the worksheet, not a copy of it, so the book may differ a little. Paying for a dream over ${R.months} months means saving for it or financing it; this page prices it, it does not say which.`,
      fold: [['Whose idea this is', 'Tim Ferriss\'s "The 4-Hour Workweek" calls this dreamlining: list what you want to have, be and do in the next 6 or 12 months, price each one, and work out the target monthly income. His point is that the number is often far smaller than "being rich".', 'The book goes on to the first steps to take this week. Here, a dream worth keeping can go into your plan as a goal with a date.']] }),
  },
  offer: {
    title: 'How strong is my offer?', why: 'Four taps on something you sell, or want to sell: a service, a product, your own work. They show what a buyer weighs, and the one change that would lift it most.',
    boxes: 'Four taps, as your buyer sees it',
    fields: [{ key: 'outcome', label: 'How much do they want the result?', options: FIVE('A little', 'Badly') }, { key: 'likely', label: 'How sure are they that they will get it?', options: FIVE('Not sure', 'Certain'), help: 'Proof, a guarantee and a track record raise this.' },
      { key: 'delay', label: 'How long until they see it?', options: FIVE('Right away', 'A long wait') }, { key: 'effort', label: 'How much work does it ask of them?', options: FIVE('None', 'A lot'), help: 'What they must do, learn or give up.' }],
    waiting: (v, R) => `${R.left ?? 4} ${R.left === 1 ? 'tap' : 'taps'} to go.`,
    run: v => lnValue(v),
    chart: R => ({ kind: 'bars', caption: 'What a buyer weighs', items: [{ label: 'Pulls them in: want x sure', value: R.top, text: String(R.top), tone: 'second' }, { label: 'Holds them off: wait x work', value: R.bottom, text: String(R.bottom) }] }),
    answer: R => ({ lead: 'What pulls a buyer in, over what holds them off:', big: `${R.top} over ${R.bottom}`,
      line: [`That is ${two(R.value)}, on a scale that runs from 0.04 to 25.`, R.best ? `The one step that lifts it most: ${STEP[R.best.key]} It would go to ${two(R.best.value)} (${whole(R.best.gain)} more).` : 'Every tap is already at its end.'].join(' '),
      rows: R.steps.filter(x => x.to != null).map(x => [VALUE_NAME[x.key], `${R[x.key]} to ${x.to}`, `${two(x.value)} (${whole(x.gain)} more)`]),
      math: [`Want ${R.outcome} x sure ${R.likely} = ${R.top}.`, `Wait ${R.delay} x work ${R.effort} = ${R.bottom}.`, `${R.top} divided by ${R.bottom} = ${two(R.value)}.`, 'Each row above changes one tap by one step and works it out again.'],
      small: 'The taps are your own read of your buyer, so the number is only as good as that read. Asking three buyers the same four questions is the check. The number says nothing about price or cost.',
      fold: [['Whose idea this is', 'Alex Hormozi\'s "$100M Offers" calls this the value equation: the dream outcome times the perceived likelihood of getting it, divided by the time delay times the effort and sacrifice. He argues most sellers work on the top and the bottom is where the room is.', 'The book is about pricing and packaging an offer. This page is only the equation.']] }),
  },
  popup: {
    title: 'What did my side business test pay an hour?', why: 'A small test tells more than a long plan: sell the thing once, for a weekend or a week, with what you have. Then look at what an hour of it paid.',
    boxes: 'One small test',
    fields: [{ key: 'sales', label: 'What came in', picks: [0, 100, 300, 800, 2000], help: 'Real sales only. $0 is an answer, and a useful one.' }, { key: 'costs', label: 'What you spent on it', picks: [0, 20, 100, 300, 800], optional: true, help: 'Materials, fees, a stall, ads. The book\'s rule is to spend as close to nothing as you can.' },
      { key: 'hours', label: 'Hours it took', unit: 'hours', picks: [4, 10, 20, 40, 80], help: 'Making, selling, messages, travel: all of it.' }, wageBox],
    waiting: (v, R) => `This needs ${(R.needs ?? ['what came in', 'the hours it took']).join(' and ')}.`,
    run: (v, ref, api) => { const W = wageOf(v, api, ref); return { ...lnPopup({ sales: v.sales, costs: v.costs, hours: v.hours, wage: W.hourly }), wageFrom: W.from }; },
    chart: R => (R.wage != null ? { kind: 'bars', caption: 'An hour of each', items: [{ label: 'The test', value: Math.max(0, R.perHour), text: cents(R.perHour), tone: 'second' }, { label: 'Your main work', value: R.wage, text: cents(R.wage) }] } : null),
    answer: R => ({ lead: R.perHour >= 0 ? 'An hour of the test paid you' : 'An hour of the test cost you', big: `${cents(Math.abs(R.perHour))} an hour`,
      line: [`${big(R.sales)} came in and ${big(R.costs)} went out, over ${hrs(R.hours)}.`, R.margin != null ? `You kept ${whole(R.margin)} of each dollar of sales.` : null,
        R.vsWage != null ? `An hour of your main work pays ${cents(R.wage)}. For the same hours to pay that, the test would bring in ${big(R.salesToMatch)}.` : null].filter(Boolean).join(' '),
      rows: [['Came in', null, big(R.sales)], ['Spent', null, big(R.costs)], ['Kept', R.margin != null ? `${whole(R.margin)} of sales` : null, big(R.profit)], ['Hours', null, hrs(R.hours)]],
      math: [`${big(R.sales)} less ${big(R.costs)} = ${big(R.profit)} kept.`, `${big(R.profit)} divided by ${hrs(R.hours)} = ${cents(R.perHour)} an hour.`,
        ...(R.salesToMatch != null ? [`To match ${cents(R.wage)} an hour (${wageWords(R.wageFrom)}): ${big(R.costs)} + ${cents(R.wage)} x ${hrs(R.hours)} = ${big(R.salesToMatch)} of sales.`] : [])],
      small: 'This is before tax: money a side business keeps is taxed as self-employment income. A first test is slow, and the second run of the same thing often takes fewer hours. What it taught you about who buys is not in the number.',
      fold: [['Whose idea this is', 'Alan Donegan and the PopUp Business School teach starting a business with no money and no debt: sell first, make it after, and test an idea in days with what you already have, where the usual advice is to write a plan and borrow.', 'The hourly number is SLAM\'s way of reading a test, not theirs.']] }),
  },
  algebra: {
    title: 'Where is my wealth held back?', why: 'One author\'s sum for building wealth has four parts. Three of them multiply, so the lowest holds the others back. Four taps show which.',
    boxes: 'Four taps, as things are today',
    fields: [{ key: 'focus', label: 'Focus: how much of your working energy goes to your main income?', options: FIVE('A little', 'Nearly all'), help: 'A career or business you are getting better at, on purpose.' },
      { key: 'stoicism', label: 'Stoicism: how often does spending stay under what comes in?', options: FIVE('Rarely', 'Every month') },
      { key: 'time', label: 'Time: how many years has your money had to grow, and how many are ahead?', options: FIVE('Just starting', 'Decades') },
      { key: 'diversification', label: 'Diversification: how spread out is what you own?', options: FIVE('One or two things', 'Whole markets'), help: 'Broad funds are spread out. One stock, one property or one employer is not.' }],
    waiting: (v, R) => `${R.left ?? 4} ${R.left === 1 ? 'tap' : 'taps'} to go.`,
    run: v => lnAlgebra(v),
    chart: R => ({ kind: 'bars', caption: 'Your four taps, out of 5', items: [['focus', 'Focus'], ['stoicism', 'Stoicism'], ['time', 'Time'], ['diversification', 'Diversification']].map(([k, label]) => ({ label, value: R[k], text: `${R[k]} of 5`, tone: R.best?.key === k ? 'second' : 'soft' })) }),
    answer: R => ({ lead: R.best ? 'One step up here moves the sum most:' : 'Every tap is at 5:', big: R.best ? ALG_NAME[R.best.key] : 'all four',
      line: [`Your sum is ${R.focus} + (${R.stoicism} x ${R.time} x ${R.diversification}) = ${R.score}, on a scale from ${R.least} to ${R.most}.`, R.best ? `One step up on ${ALG_NAME[R.best.key].toLowerCase()} adds ${R.best.gain}. ${ALG_STEP[R.best.key]}` : null].filter(Boolean).join(' '),
      rows: R.steps.filter(x => x.to != null).map(x => [ALG_NAME[x.key], `${R[x.key]} to ${x.to}`, `adds ${x.gain}`]),
      math: [`Focus ${R.focus} + (stoicism ${R.stoicism} x time ${R.time} x diversification ${R.diversification}) = ${R.focus} + ${R.product} = ${R.score}.`, 'Each row above raises one tap by one step and works the sum out again.',
        'The three in the brackets multiply, so a step up on the lowest of them is worth the most. Focus is added, so a step on it is always worth 1.'],
      small: 'The author gives the sum as an idea, not as something to score; the 1 to 5 taps are SLAM\'s way to make it tappable. Time cannot be tapped up: its step is starting sooner and leaving the money in.',
      fold: [['Whose idea this is', 'Scott Galloway\'s "The Algebra of Wealth" puts it as: wealth = focus + (stoicism x time x diversification). Focus is the income you build, stoicism is living under your means, time is compounding, diversification is not betting it on one thing.', 'The other tools here put dollars on each part: savings rate, the investing mix, the years to work being optional.']] }),
  },
  regret: {
    title: 'Which would I regret more?', why: 'A decision you keep going around: a move, a job, a leap, a big purchase. Picture yourself at 80, looking back, and tap twice.',
    boxes: 'Looking back from 80',
    fields: [{ key: 'skip', label: 'If you never tried it, how much would you regret that?', options: REGRET }, { key: 'tried', label: 'If you tried it and it went badly, how much would you regret having tried?', options: REGRET },
      { key: 'undo', label: 'If it went badly, could you undo it?', options: [['Yes', 'yes'], ['Partly', 'partly'], ['No', 'no']] },
      { key: 'cost', label: 'What trying it would cost', picks: [500, 2000, 10000, 30000, 100000], optional: true, help: 'Leave it empty when it has no price.' }, { key: 'invested', plan: 'invested', label: 'What you have invested', picks: [10000, 50000, 150000, 500000], optional: true, when: v => v.cost != null }],
    waiting: (v, R) => `${R.left ?? 2} ${R.left === 1 ? 'tap' : 'taps'} to go.`,
    run: v => ({ ...lnRegret(v), cost: v.cost ?? null, invested: v.invested ?? null, share: v.cost > 0 && v.invested > 0 ? v.cost / v.invested : null }),
    answer: R => ({ lead: 'Looking back from 80, the regret is', big: R.lean === 'try' ? 'bigger if you never try' : R.lean === 'skip' ? 'bigger if it goes badly' : 'about the same each way',
      line: [`Never trying: ${REGRET_WORD[R.skip]}. Trying and it going badly: ${REGRET_WORD[R.tried]}.`,
        R.undo === 'yes' ? 'You said it can be undone, so the downside has an end.' : R.undo === 'partly' ? 'You said it can be partly undone.' : R.undo === 'no' ? 'You said it cannot be undone, which is worth sitting with before you move.' : null,
        R.cost != null ? `Its price is ${big(R.cost)}${R.share != null ? `, ${pct(R.share)} of what you have invested` : ''}.` : null].filter(Boolean).join(' '),
      rows: [['If you never try', null, REGRET_WORD[R.skip]], ['If you try and it goes badly', null, REGRET_WORD[R.tried]], ...(R.undo ? [['Can it be undone', null, R.undo === 'yes' ? 'Yes' : R.undo === 'partly' ? 'Partly' : 'No']] : [])],
      math: ['No regret counts as 0, some as 1, a lot as 2. The two are set side by side; nothing else goes into it.', ...(R.share != null ? [`${big(R.cost)} over ${big(R.invested)} invested = ${pct(R.share)}.`] : [])],
      small: 'This weighs regret only. It does not know the odds of it going well, or who else lives with the choice. It is a way to hear your own answer, not an answer.',
      fold: [['Whose idea this is', 'Jeff Bezos has described a "regret minimization framework" for his choice to leave a job and start Amazon: picture yourself at 80 and ask which choice you would regret. He found he would not regret trying and failing, and would regret never trying.', 'Bill Perkins\'s "Die With Zero" makes a near point about experiences: some can only be had at a certain age. "What is my money for?" has a regret view of the things you plan to buy.']] }),
  },
  couplestage: {
    title: 'What changes for the two of us at each step?', why: 'Four steps a couple can take: now, engaged, married, a house. Tap a step to see what you would share in a month, how you would split it, and what the federal income tax on your two pays becomes.',
    boxes: 'The step, the split, and a few numbers',
    fields: [{ key: 'stage', label: 'The step to look at', options: CS_STAGES.map(([id, name]) => [name, id]) }, { key: 'split', label: 'How you split what you share', options: CS_SPLITS.map(([id, name]) => [name, id]), help: 'One pot: all pay lands in one place. By share of pay: the one who earns more puts in more.' },
      { key: 'mine', label: 'Your pay in a year, before taxes', picks: YEAR }, { key: 'theirs', label: 'Your partner\'s pay in a year, before taxes', picks: YEAR },
      { key: 'bills', label: 'Bills you share in a month', picks: [1500, 2500, 3500, 5000], help: 'Rent, food, utilities: what you both use. Rent is in this number.' },
      { key: 'wedding', label: 'What the wedding costs', picks: [3000, 10000, 20000, 35000, 60000], optional: true, when: v => v.stage === 'engaged' }, { key: 'weddingMonths', label: 'Months until it', unit: 'months', picks: [6, 12, 18, 24], optional: true, when: v => v.stage === 'engaged' },
      { key: 'rent', label: 'The rent inside those bills', picks: [1000, 1500, 2000, 3000], optional: true, when: v => v.stage === 'house' }, { key: 'housePay', label: 'The house payment in a month, all in', picks: [1800, 2500, 3200, 4500], optional: true, when: v => v.stage === 'house', help: 'Loan, property tax, insurance, upkeep. "How much home can I afford?" works it out.' },
      { key: 'coverNow', label: 'Your two health plans together, a month', picks: [0, 200, 400, 700], optional: true, help: 'What comes out of your two paychecks. Leave it empty to leave health cover out.' },
      { key: 'coverOne', label: 'One health plan for both of you, a month', picks: [150, 300, 500, 800], optional: true, when: v => v.stage === 'married' || v.stage === 'house', help: 'From the benefits page of the better of your two plans. Empty: the cover stays as it is.' }],
    waiting: (v, R) => `This needs ${(R.needs?.length ? R.needs : ['your pay', 'your partner\'s pay', 'the bills you share']).join(', ')}.`,
    run: (v, ref) => { const R = csStages({ pay: [v.mine, v.theirs], bills: v.bills, rent: v.rent, wedding: v.wedding, weddingMonths: v.weddingMonths, housePay: v.housePay, coverNow: v.coverNow, coverOne: v.coverOne, split: v.split ?? 'pay' },
      { taxOf: (gross, status) => federalTax({ gross, filingStatus: status }, ref).value ?? 0 }); return R.ready ? { ...R, on: R.stages.find(s => s.id === (v.stage ?? 'now')) ?? R.stages[0], picked: v.split != null } : R; },
    chart: R => ({ kind: 'bars', caption: 'What you two share in a month, step by step', items: R.stages.filter(s => s.ready).map(s => ({ label: s.name, value: s.shared, text: big(s.shared), tone: s.id === R.on.id ? 'second' : 'soft' })) }),
    answer: R => { const S = R.on, splitName = CS_SPLITS.find(([k]) => k === R.split)[1].toLowerCase();
      const taxLine = S.filing === 'joint' ? (Math.abs(S.taxLess) < 1 ? `On one joint return the federal income tax on your two pays is the same as today: ${big(S.tax)} a year.` : `On one joint return the federal income tax on your two pays is ${big(S.tax)} a year, ${big(Math.abs(S.taxLess))} ${S.taxLess > 0 ? 'less' : 'more'} than as two single filers.`) : `You each file as single: ${big(S.tax)} a year of federal income tax on your two pays.`;
      return { lead: S.ready ? `${S.name}: what you two share in a month` : `${S.name}: this step needs`, big: S.ready ? `${big(S.shared)} a month` : S.needs.join(' and '),
        line: [S.ready ? (R.split === 'pot' ? 'It comes out of one pot.' : `Split ${splitName}: you put in ${big(S.mine)} and your partner ${big(S.theirs)}.`) : null, taxLine].filter(Boolean).join(' '),
        rows: R.stages.map(s => [s.name, s.ready ? [s.filing === 'joint' ? 'one joint return' : 'two single filers', s.extra > 0 ? `${big(s.extra)} a month for the wedding` : null, s.id === 'house' ? 'the house payment in place of rent' : null].filter(Boolean).join(', ') : `needs ${s.needs.join(' and ')}`, s.ready ? `${big(s.shared)} a month` : 'Not yet']),
        math: [...(S.ready ? [`${S.name}: ${big(S.bills)} of bills${S.extra > 0 ? ` + ${big(S.extra)} for the wedding` : ''}${S.cover != null ? ` + ${big(S.cover)} of health cover` : ''} = ${big(S.shared)} a month.`,
          ...(R.split === 'pot' ? [] : [R.split === 'half' ? `Half each: ${big(S.mine)} and ${big(S.theirs)}.` : `Your pay is ${pct(R.myShare)} of the two together (${big(R.pay[0])} of ${big(R.total)}). ${pct(R.myShare)} of ${big(S.shared)} = ${big(S.mine)}; the rest, ${big(S.theirs)}, is your partner's.`])] : []),
          `Two single filers: ${big(R.apart)} a year of federal income tax. One joint return on ${big(R.total)}: ${big(R.joint)}.`, 'The tax is the federal income tax on pay alone, with the standard deduction, for 2026.'],
        small: `${R.picked ? '' : 'No split tapped yet, so this uses share of pay. '}Not counted: state and city tax, Social Security and Medicare tax, credits, and anything a marriage changes in benefits or student loan payments. "Married or partners?" goes deeper on tax, health cover and Social Security.`,
        fold: [['Where the three splits come from', 'One pot, half each, and by share of pay are the three set-ups couples use most. Ramit Sethi\'s "Money for Couples" teaches a shared account plus one each; splitting by share of pay is a common fairness rule.', '"Should my partner and I combine money?" helps the two of you choose.']] }; },
  },
};
// The shelf on the hub, in order: [page, what the button says].
export const LENS_SHELF = [['commute', 'What my drive to work costs'], ['pocket', 'In my pocket, or out of it?'], ['quadrant', 'Where my income comes from'],
  ['stage', 'Building my pile, or living on it?'], ['dreamline', 'What my dream life costs'], ['offer', 'How strong my offer is'], ['popup', 'What my side business test paid'], ['algebra', 'Where my wealth is held back'], ['regret', 'Which I would regret more'], ['couplestage', 'The two of us, step by step']];
