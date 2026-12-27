// SPDX-License-Identifier: AGPL-3.0-only
// The chart tools, in one list. Each tool: its words, its inputs (10 at most, each a slider and a box, opening on an
// example), the math it asks (js/math/charts.js), and what to draw. No sums here and nothing on the page: a pure file.
import { chGrow, chWait, chCards, chFree, chFee, chHours, chFlow, chSpread } from '../math/charts.js';

export const usd = v => `${v < 0 ? '-' : ''}$${Math.abs(Math.round(v)).toLocaleString('en-US')}`;
export const short = v => { const a = Math.abs(v), s = v < 0 ? '-' : ''; return a >= 1e6 ? `${s}$${+(a / 1e6).toFixed(a < 1e7 ? 1 : 0)}M` : a >= 1000 ? `${s}$${+(a / 1000).toFixed(a < 1e4 ? 1 : 0)}k` : `${s}$${Math.round(a)}`; };
const pct = v => `${+(v * 100).toFixed(2)}%`, plural = (n, w) => `${n.toLocaleString('en-US')} ${w}${n === 1 ? '' : 's'}`;
export const spell = m => { const y = Math.floor(m / 12), r = m % 12; return [y ? plural(y, 'year') : '', r || !y ? plural(r, 'month') : ''].filter(Boolean).join(' '); };
const range = (a, b, by) => Array.from({ length: Math.round((b - a) / by) + 1 }, (_, i) => +(a + i * by).toFixed(6));
const steps = (...parts) => [...new Set(parts.flatMap(([a, b, by]) => range(a, b, by)))];

const MONTHLY = steps([0, 1000, 25], [1000, 5000, 100]), PILE = steps([0, 10000, 500], [10000, 50000, 1000], [50000, 250000, 5000], [250000, 1000000, 25000]);
const PAY = steps([1000, 10000, 100], [10000, 25000, 500]), BILL = steps([0, 4000, 50], [4000, 10000, 100]), RATE = range(0, 0.12, 0.005);
const rate = { key: 'rate', label: 'Growth a year', kind: 'pct', stops: RATE, start: 0.07 };
const AFTER = 'Growth is after inflation, so every amount is in today’s dollars. 7% is close to what US stocks have done over the long run. Real years jump around.';
export const C = { blue: '#8ea2ff', mint: '#63e0c0', rose: '#f0a8d0', violet: '#c9a7f5', gold: '#ffd27a', sky: '#7fd4e0', dim: '#5468a8' };

export const TOOLS = [
  { id: 'grow', name: 'Watch your money grow', line: 'See what a little a month turns into.', next: 'wait',
    inputs: [{ key: 'age', label: 'Your age', kind: 'num', stops: range(16, 70, 1), start: 25 }, { key: 'until', label: 'Grow it until age', kind: 'num', stops: range(30, 90, 1), start: 65 },
      { key: 'start', label: 'Already invested', kind: 'usd', stops: PILE, start: 5000 }, { key: 'monthly', label: 'Added each month', kind: 'usd', stops: MONTHLY, start: 300 }, rate],
    run: v => chGrow({ ...v, until: Math.max(v.until, v.age + 1) }),
    say: (R, v) => ({ lead: `At ${v.age + R.n} you could have`, big: usd(R.end), line: `You put in ${usd(R.putEnd)}. Growth adds ${usd(R.growth)}.` }),
    hidden: (R, v) => ({ lead: `By ${v.age + R.n}, what I put in could be`, big: `${(R.end / Math.max(1, R.putEnd)).toFixed(1)}x bigger`, line: `${plural(R.n, 'year')} of a little every month.` }),
    chart: (R, v) => ({ type: 'lines', fill: true, series: [{ name: 'Total', color: C.mint, values: R.total }, { name: 'What you put in', color: C.blue, values: R.put }], x: i => `Age ${v.age + i}` }), note: AFTER },

  { id: 'wait', name: 'The cost of waiting', line: 'Start now or start later? Watch the gap.', next: 'free',
    inputs: [{ key: 'monthly', label: 'Added each month', kind: 'usd', stops: MONTHLY.slice(1), start: 300 }, { key: 'wait', label: 'Years you wait', kind: 'num', stops: range(1, 20, 1), start: 5 }, { key: 'span', label: 'Years from now', kind: 'num', stops: range(5, 50, 1), start: 40 }, rate],
    run: chWait,
    say: (R, v) => ({ lead: `Waiting ${plural(R.late, 'year')} costs`, big: usd(R.cost), line: `You skip putting in ${usd(R.notPut)}, and end up with ${usd(R.cost)} less after ${plural(v.span, 'year')}.` }),
    hidden: R => ({ lead: `Waiting ${plural(R.late, 'year')} costs`, big: `${Math.round(R.cost / Math.max(1, R.end) * 100)}% of it`, line: 'Same amount every month. Only the start is different.' }),
    chart: R => ({ type: 'lines', gap: true, series: [{ name: 'Start now', color: C.mint, values: R.now }, { name: 'Start later', color: C.rose, values: R.later }], x: i => (i ? `Year ${i}` : 'Today') }), note: AFTER },

  { id: 'cards', name: 'Crush your card debt', line: 'See the day it’s gone, and what a bit more does.', next: 'paycheck',
    inputs: [{ key: 'balance', label: 'What you owe', kind: 'usd', stops: steps([500, 10000, 250], [10000, 50000, 1000]), start: 6000 }, { key: 'apr', label: 'Interest rate', kind: 'pct', stops: range(0.05, 0.36, 0.01), start: 0.24 },
      { key: 'payment', label: 'You pay a month', kind: 'usd', stops: steps([25, 1000, 25], [1000, 3000, 100]), start: 200 }, { key: 'extra', label: 'And if you added', kind: 'usd', stops: steps([25, 1000, 25]), start: 100 }],
    run: chCards,
    say: (R, v) => (R.never ? { lead: 'At this payment, it never goes away. It takes more than', big: `${usd(Math.ceil(R.need))} a month`, line: R.months2 ? `Add ${usd(v.extra)} and it’s gone in ${spell(R.months2)}.` : 'Slide the extra up until the second line comes down.' }
      : { lead: `Add ${usd(v.extra)} a month and you’re done`, big: R.sooner > 0 ? `${spell(R.sooner)} sooner` : 'at the same time', line: `Gone in ${spell(R.months2)}, not ${spell(R.months)}. You keep ${usd(R.saved)} that would have gone to interest.` }),
    hidden: R => (R.never ? { lead: 'My card payment', big: 'needs a boost', line: 'See what a little more does to yours.' } : { lead: 'Paying a little more, my card is gone', big: R.sooner > 0 ? `${spell(R.sooner)} sooner` : 'at the same time', line: `In ${spell(R.months2)}, not ${spell(R.months)}.` }),
    chart: (R, v) => ({ type: 'lines', fill: true, series: [{ name: `Paying ${usd(v.payment)}`, color: C.rose, values: R.path }, ...(R.path2 ? [{ name: `Paying ${usd(v.payment + v.extra)}`, color: C.mint, values: R.path2 }] : [])], x: i => (i ? `Month ${i}` : 'Today') }),
    note: 'Assumes no new spending on the card and the same rate the whole way.' },

  { id: 'market', name: 'Beat the market', line: 'A game. 20 real years. In or out?', next: 'spread', game: true, inputs: [],
    note: 'Real yearly returns of US stocks after inflation, 1871 to 2022 (Robert Shiller’s data). A year out keeps up with inflation and earns nothing on top. What happened before doesn’t tell you what happens next.' },

  { id: 'free', name: 'When could work be optional?', line: 'Slide your spending. Watch the year move.', next: 'fee',
    inputs: [{ key: 'age', label: 'Your age', kind: 'num', stops: range(16, 70, 1), start: 28 }, { key: 'takeHome', label: 'Take-home pay a month', kind: 'usd', stops: PAY, start: 5000 }, { key: 'spending', label: 'Spending a month', kind: 'usd', stops: steps([500, 10000, 100], [10000, 25000, 500]), start: 3800 },
      { key: 'invested', label: 'Already invested', kind: 'usd', stops: PILE, start: 20000 }, rate],
    run: chFree,
    say: (R, v) => (R.there ? { lead: 'Work could be optional at', big: R.months ? `age ${Math.floor(R.atAge)}` : 'your age now', line: `Keeping ${usd(R.kept)} a month, that’s ${R.months ? `${spell(R.months)} away` : 'already covered'}. You’d need ${usd(R.target)}.` }
      : { lead: 'You’d need', big: usd(R.target), line: R.kept > 0 ? `Keeping ${usd(R.kept)} a month takes more than 70 years. Slide spending down a little and watch.` : `Nothing is left to invest at ${usd(v.spending)} a month. Slide spending below your pay and watch.` }),
    chart: (R, v) => ({ type: 'lines', fill: true, series: [{ name: 'What you have', color: C.mint, values: R.path }], mark: { value: R.target, name: 'What you need' }, x: i => `Age ${v.age + i}` }),
    note: 'What you need is 25 times a year of spending (the 4% rule), a rule of thumb and not a promise. Growth is after inflation. Taxes on what you take out are not counted.' },

  { id: 'fee', name: 'What a 1% fee really costs', line: 'It sounds tiny. Look at the gap.', next: 'grow',
    inputs: [{ key: 'start', label: 'Invested today', kind: 'usd', stops: PILE, start: 50000 }, { key: 'monthly', label: 'Added each month', kind: 'usd', stops: MONTHLY, start: 500 }, { key: 'fee', label: 'Fee a year', kind: 'pct', stops: range(0.0005, 0.025, 0.0005), start: 0.01 }, { key: 'span', label: 'Years', kind: 'num', stops: range(5, 50, 1), start: 30 }, rate],
    run: chFee,
    say: (R, v) => ({ lead: `A ${pct(v.fee)} fee takes`, big: usd(R.lost), line: `That’s ${Math.round(R.share * 100)}% of what you’d have after ${plural(v.span, 'year')}: ${usd(R.end)}, not ${usd(R.endWithout)}.` }),
    hidden: (R, v) => ({ lead: `A ${pct(v.fee)} fee takes`, big: `${Math.round(R.share * 100)}% of the pile`, line: `After ${plural(v.span, 'year')}. It sounds tiny. Look at the gap.` }),
    chart: R => ({ type: 'lines', gap: true, series: [{ name: 'No fee', color: C.mint, values: R.without }, { name: 'With the fee', color: C.rose, values: R.with }], x: i => (i ? `Year ${i}` : 'Today') }),
    note: `${AFTER} An advisor may be worth a fee to you. This only shows what it adds up to.` },

  { id: 'hours', name: 'What does it cost in hours?', line: 'Any price, in hours of your life.', next: 'paycheck',
    inputs: [{ key: 'price', label: 'The price', kind: 'usd', stops: steps([5, 100, 5], [100, 1000, 25], [1000, 5000, 100], [5000, 50000, 500]), start: 1200 }, { key: 'takeHome', label: 'Take-home pay a month', kind: 'usd', stops: PAY, start: 4000 }, { key: 'hours', label: 'Hours you work a week', kind: 'num', stops: range(5, 80, 1), start: 40 }, { key: 'commute', label: 'Hours commuting a week', kind: 'num', stops: range(0, 25, 1), start: 5 }],
    run: chHours,
    say: R => (R.ready ? { lead: 'That costs you', big: R.hours < 1.5 ? plural(Math.round(R.hours * 60), 'minute') : `${R.hours < 10 ? +R.hours.toFixed(1) : Math.round(R.hours)} hours`, line: `You really make ${usd(R.wage)} an hour, commute included. Invested instead, it could be ${usd(R.later)} in ${R.span} years.` } : { lead: 'Slide your pay up to see it', big: '…', line: '' }),
    hidden: R => (R.ready ? { lead: 'Something I want costs me', big: R.hours < 1.5 ? plural(Math.round(R.hours * 60), 'minute') : `${Math.round(R.hours)} hours`, line: 'of my life. What does yours cost?' } : { lead: '', big: '', line: '' }),
    chart: R => (R.ready ? { type: 'blocks', hours: R.hours, day: R.day } : null), note: 'Invested instead: 7% a year after inflation, for 30 years.' },

  { id: 'paycheck', name: 'Where does your paycheck go?', line: 'Watch every dollar find its place.', next: 'hours',
    inputs: [{ key: 'takeHome', label: 'Take-home pay a month', kind: 'usd', stops: PAY, start: 4500 }, { key: 'home', label: 'Home', kind: 'usd', stops: BILL, start: 1500, color: C.blue }, { key: 'food', label: 'Food', kind: 'usd', stops: BILL, start: 600, color: C.gold }, { key: 'around', label: 'Getting around', kind: 'usd', stops: BILL, start: 400, color: C.sky }, { key: 'debt', label: 'Debt payments', kind: 'usd', stops: BILL, start: 300, color: C.violet }, { key: 'fun', label: 'Everything else', kind: 'usd', stops: BILL, start: 900, color: C.rose }],
    run: chFlow,
    say: R => (R.short ? { lead: 'Each month you come up short by', big: usd(-R.left), line: `${usd(R.spent)} goes out and ${usd(R.takeHome)} comes in. Slide one down and watch it close.` } : { lead: 'Left for future you', big: usd(R.left), line: `That’s ${Math.round(R.share * 100)}% of your pay, or ${usd(R.left * 12)} a year.` }),
    hidden: R => (R.short ? { lead: 'This month I come up', big: 'a bit short', line: 'Where does yours go?' } : { lead: 'Left for future me', big: `${Math.round(R.share * 100)}% of my pay`, line: 'Where does yours go?' }),
    chart: (R, v, t) => ({ type: 'flow', pay: R.takeHome, to: [...R.out.map(o => ({ name: t.inputs.find(i => i.key === o.key).label, value: o.value, color: t.inputs.find(i => i.key === o.key).color })), ...(R.left > 0 ? [{ name: 'Future you', value: R.left, color: C.mint }] : [])] }), note: 'Use a normal month. Rough numbers are fine.' },

  { id: 'spread', name: 'All at once, or bit by bit?', line: 'Tested from every year since 1871.', next: 'market', history: true,
    inputs: [{ key: 'amount', label: 'Money to invest', kind: 'usd', stops: steps([1000, 20000, 500], [20000, 100000, 5000]), start: 12000 }, { key: 'parts', label: 'Spread over (years)', kind: 'num', stops: range(2, 10, 1), start: 3 }],
    run: (v, H) => chSpread(H, v),
    say: (R, v) => ({ lead: 'All at once came out ahead', big: `${Math.round(R.share * 100)}% of the time`, line: `${R.wins} of ${R.rows.length} start years. The typical gap was ${usd(Math.abs(R.typical))} ${R.typical >= 0 ? 'more' : 'less'} on ${usd(v.amount)}.` }),
    chart: R => ({ type: 'split', rows: R.rows.map(r => ({ x: r.year, value: r.diff })), up: 'All at once ahead', down: 'Bit by bit ahead' }),
    note: 'Real yearly returns of US stocks after inflation, 1871 to 2022 (Robert Shiller’s data). Money still waiting keeps up with inflation. Many people still prefer bit by bit because it’s easier to stick with.' },
];
