// SPDX-License-Identifier: AGPL-3.0-only
// The front page's questions (SLAM-LADDER-1, Run 3): one small tool a question, drawn by js/solo/calc.js. Each spec is
// the question, a few boxes (taps first), the answer as one plain sentence, one chart, the math line by line, and
// whose idea it is. The math is js/math/ask.js, with tests. No verdict words: a rule is a line someone drew.
import { money } from './shell.js';
import { hbRun, hbBreakeven, hbFivePercent } from '../math/homebuy.js';
import { askRent, askDebtInvest, askPayoff, askFund, askRetire, askFire, askFreeSpend, askMatch, askRoth, askGrow, askCombine, askFee, askUneven, askJobLoss, askWindfall, ASK_STEPS, askMatters, askZombie, askScore, askLever } from '../math/ask.js';

const big = v => money(Math.round(v)), pct = (v, d = 0) => `${+(v * 100).toFixed(d)}%`, one = v => +v.toFixed(1);
const span = m => (m == null ? 'more than 70 years' : m < 24 ? `${m} ${m === 1 ? 'month' : 'months'}` : `${one(m / 12)} years`);
const PAY = [3000, 4000, 5000, 6500, 8000, 10000], SPEND = [2000, 3000, 4000, 5000, 6500], GROSS = [40000, 60000, 80000, 100000, 150000, 200000];
// A number a person knows exactly is a box with amounts to tap, so any number fits (SLAM-HOME-2): an age, a rate.
const AGES = [22, 25, 30, 35, 40, 45, 50, 55, 60], APRS = [0.04, 0.07, 0.1, 0.18, 0.24, 0.29];
const age = (picks = AGES) => ({ key: 'age', label: 'Your age', picks, unit: 'years', plain: true });
const rate = (f, picks) => ({ ...f, picks, unit: '%', scale: 100 });
const takeHome = { key: 'takeHome', plan: 'takeHome', label: 'What lands in your account in a month', picks: PAY, help: 'After taxes. A rough number is fine.' };
const spending = (help = 'Everything, in a normal month.') => ({ key: 'spending', plan: 'spending', label: 'What you spend in a month', picks: SPEND, help });
const invested = { key: 'invested', plan: 'invested', label: 'What you have invested today', picks: [0, 10000, 50000, 100000, 250000, 500000], help: '401(k), IRA and any other investments, added up.' };
const bars = (caption, items, mark = null) => ({ kind: 'bars', caption, items, mark });
const pace = R => `Growth is ${pct(R.r, 1)} a year after inflation, so every amount is in today's dollars.`;

// Rent or buy starts from these costs so that three taps give an answer. They are choices from the home tool's own
// lists (js/math/homebuy.js HB_OPTS), shown under Show the math, and every one can be set on home.html.
export const RENTBUY_START = { ratePct: 6.5, years: 30, taxPct: 1.5, insYear: 1800, pmiPct: 0.5, hoa: 0, maintPct: 1, repairsYear: 0, rentIns: 15, rentGrowthPct: 3, homeGrowthPct: 3, closingPct: 3, sellingPct: 6, retPct: 7 };
function rentBuyOf(v) {
  if (!(v.price > 0) || !(v.rent > 0) || !(v.stay >= 1 && v.stay <= RENTBUY_START.years)) return { ready: false }; // the comparison runs for the length of the loan at most
  const x = { ...RENTBUY_START, price: v.price, rent: v.rent, stay: v.stay, downPct: v.downPct ?? 20 }, run = hbRun(x), even = hbBreakeven(x), five = hbFivePercent(v.price, v.rent);
  const m = run.months, buyCost = -run.dBuy[m], rentCost = -run.dRent[m];
  return { ready: true, ...v, downPct: x.downPct, down: run.down, once: run.once, ownMonth: run.first.total, pmt: run.first.pi, buyCost, rentCost, ahead: run.ahead, buyWins: run.ahead >= 0, even: even?.year ?? null, never: !!even?.never, five };
}

export const ASK_SPECS = {
  rentbuy: {
    title: 'Should I rent or buy?', why: 'It mostly comes down to how long you stay. Three taps compare the two, all costs in, and give the year buying pulls ahead.',
    fields: [{ key: 'price', label: 'The price of a home you would buy', picks: [200000, 300000, 400000, 500000, 650000, 800000] }, { key: 'rent', label: 'Rent for a place like it, in a month', picks: [1000, 1500, 2000, 2500, 3000, 4000] }, { key: 'stay', label: 'How long you would stay', picks: [2, 3, 5, 7, 10, 15], unit: 'years', help: 'Your best guess, from 1 to 30 years.' }],
    picks: [{ key: 'downPct', label: 'Down payment', options: [5, 10, 20].map(a => [`${a}%`, a]), start: 20 }],
    run: v => rentBuyOf(v),
    waiting: v => (v.stay != null && !(v.stay >= 1 && v.stay <= RENTBUY_START.years) ? 'This comparison runs from 1 to 30 years. Put a number of years in that range.' : null),
    answer: R => ({ lead: R.buyWins ? `Staying ${R.stay} years, buying comes out ahead by about` : `Staying ${R.stay} years, renting comes out ahead by about`, big: big(Math.abs(R.ahead)),
      line: `${R.never ? 'With these costs, buying does not pull ahead within 30 years.' : `Buying pulls ahead in year ${R.even}.`} Owning would run about ${big(R.ownMonth)} a month all in, against ${money(R.rent)} of rent, and takes ${big(R.once)} up front.`,
      rows: [['The 5% rule', R.five.rentLess ? 'rent is under 5% of the price a year, which leans toward renting' : 'rent is over 5% of the price a year, which leans toward buying', `${big(R.five.line)} a month`]],
      math: [`Buying: ${pct(R.downPct / 100)} down (${big(R.down)}) plus ${RENTBUY_START.closingPct}% closing costs, a ${RENTBUY_START.years}-year loan at ${RENTBUY_START.ratePct}%, ${RENTBUY_START.taxPct}% property tax, ${big(RENTBUY_START.insYear)} of insurance a year and ${RENTBUY_START.maintPct}% upkeep.`, `The home grows ${RENTBUY_START.homeGrowthPct}% a year and costs ${RENTBUY_START.sellingPct}% to sell. Rent grows ${RENTBUY_START.rentGrowthPct}% a year.`, `Whoever pays less each month invests the difference at ${RENTBUY_START.retPct}% a year. So does the renter with the down payment.`, `After ${R.stay} years, counting what the home sells for: buying has cost ${big(R.buyCost)}, renting ${big(R.rentCost)}.`, 'These are starting costs, not yours. Set each one on the full home tool.'],
      fold: [['Set every cost yourself', 'The full home tool lets you change the rate, taxes, insurance, upkeep and growth, and shows what a lender would say fits.', 'Open it from Browse all tools: How much home fits?']] }),
    chart: R => bars(`What each one costs you over ${R.stay} years, after selling`, [{ label: 'Renting', value: Math.max(0, R.rentCost), text: big(R.rentCost), tone: 'second' }, { label: 'Buying', value: Math.max(0, R.buyCost), text: big(R.buyCost) }]),
    credit: 'the all-in comparison follows Ben Felix\'s 5% rule and the New York Times rent or buy calculator; the idea that time in the home decides it is JL Collins\' and Ramit Sethi\'s.',
  },
  rent: {
    title: 'Can I afford this apartment?', why: 'Two numbers. You get a yes or a not yet, how much room is left, and the pay a landlord will ask to see.',
    fields: [takeHome, { key: 'rent', label: 'The rent in a month', picks: [1200, 1600, 2000, 2500, 3000, 3800], help: 'Your share, if you split it.' }],
    run: v => askRent(v),
    answer: R => ({ lead: R.fits ? 'Yes, you can afford it, with' : 'It is a stretch. It runs', big: R.fits ? `${big(R.spare)} a month to spare` : `${big(-R.spare)} a month over the line`,
      line: `Rent would take ${pct(R.share)} of your pay. The line is ${pct(R.lineShare)}, which is ${big(R.line)} a month for you. After rent you keep ${big(R.left)} for everything else.`,
      rows: [['Most landlords ask for', `a year of pay before taxes of ${R.times} times the rent`, big(R.landlordYear)]],
      math: [`${pct(R.lineShare)} of ${money(R.takeHome)} take-home = ${big(R.line)} a month for housing.`, `${big(R.line)} minus ${money(R.rent)} rent = ${R.spare >= 0 ? big(R.spare) : `${big(-R.spare)} over`}.`, `${money(R.rent)} rent times ${R.times} = ${big(R.landlordYear)} a year before taxes, the landlord's rule.`] }),
    chart: R => bars('Your rent next to the line', [{ label: 'This rent', value: R.rent, text: big(R.rent) }], { value: R.line, label: `${pct(R.lineShare)} of take-home, ${big(R.line)}` }),
    credit: 'the housing line is SLAM\'s reference share of take-home pay; the 40 times rule is common practice among New York City landlords.',
  },
  debtinvest: {
    title: 'Should I pay off debt or invest?', why: 'A few taps. The order most planners agree on, on your rate, with what the same dollars come to either way.',
    fields: [rate({ key: 'apr', label: 'The interest rate on the debt', help: 'The highest one you carry. It is on the statement as APR.' }, APRS), { key: 'match', label: 'Is there 401(k) match money from your job that you are not getting yet?', options: [['Yes, I\'m missing some of it', 'missing'], ['No, I get all of it', 'all'], ['My job has no match', 'none'], ['I\'m not sure', 'unsure']], help: 'A match is money your job adds when you put money into its 401(k). The benefits packet or HR can tell you. Not sure counts as no for now.' },
      { key: 'extra', label: 'What you can put toward it in a month', picks: [50, 100, 200, 400, 800] }],
    // only "missing some" counts as a match to take first; a link saved before the four answers carries true or false
    run: (v, ref) => (v.match == null ? { ready: false } : askDebtInvest({ ...v, match: v.match === true || v.match === 'missing' }, ref)),
    waiting: 'Fill in the two boxes and tap the answer about the match. Rough numbers are fine.',
    answer: R => ({ lead: R.pick === 'match' ? 'First, take the match. Then' : R.pick === 'debt' ? 'Pay the debt first.' : 'Invest, and keep paying the debt on schedule.', big: R.pick === 'invest' ? `${pct(R.market, 1)} beats ${pct(R.apr, 1)}` : `${pct(R.apr, 1)} is a sure return`,
      line: R.pick === 'match' ? `A match is an instant gain no debt rate beats. Put in enough to get all of it, then send the rest to the ${pct(R.apr, 1)} debt${R.apr >= R.heavy ? '' : ' or invest it'}.` : R.pick === 'debt' ? `Debt at ${pct(R.heavy)} or more costs more than investing is likely to earn. ${money(R.extra)} a month for ${R.years} years saves about ${big(R.debtGain)} of interest.` : `Under ${pct(R.heavy)}, investing has usually come out ahead over long stretches. ${money(R.extra)} a month for ${R.years} years could grow by about ${big(R.marketGain)}.`,
      math: [`${money(R.extra)} a month for ${R.years} years is ${big(R.put)} put in.`, `Sent to a ${pct(R.apr, 1)} debt, it stops ${big(R.debtGain)} of interest: worth ${big(R.toDebt)}.`, `Invested at ${pct(R.market, 1)} a year (the long-run return before inflation), it could reach ${big(R.toMarket)}. That one is likely, not sure.`, `The line between the two is ${pct(R.heavy)}.`] }),
    chart: R => bars(`${money(R.extra)} a month after ${R.years} years`, [{ label: 'To the debt', value: R.toDebt, text: big(R.toDebt) }, { label: 'Invested', value: R.toMarket, text: big(R.toMarket), tone: 'second' }], { value: R.put, label: `what you put in, ${big(R.put)}` }),
    credit: 'the order is The Money Guy Show\'s Financial Order of Operations: the match, then high-interest debt, then investing.',
  },
  payoff: {
    title: 'How fast can I get out of credit card debt?', why: 'Three numbers give you the month it is gone, what it costs, and what a little more each month does.',
    fields: [{ key: 'balance', label: 'What you owe on cards', picks: [1000, 2500, 5000, 10000, 20000] }, rate({ key: 'apr', label: 'The interest rate', start: 0.22, help: 'APR, on the statement. Most cards are between 20% and 29%. Not sure? Leave it at 22%.' }, [0.18, 0.22, 0.25, 0.29]), { key: 'payment', label: 'What you pay in a month', picks: [100, 200, 300, 500, 800] }],
    run: v => askPayoff(v),
    answer: R => (R.never ? { lead: 'At this payment the balance never goes down. It needs at least', big: `${big(R.need)} a month`, line: `The card adds about ${big(R.monthInterest)} of interest a month, and ${money(R.payment)} does not cover it.`, math: [`${money(R.balance)} at ${pct(R.apr, 1)} a year adds ${big(R.monthInterest)} in a month.`, `A payment has to be more than that for the balance to fall.`] }
      : { lead: `Paying ${money(R.payment)} a month, you are out of card debt in`, big: span(R.months), line: `It costs ${big(R.interest)} in interest. Add ${money(R.more)} a month and it is ${span(R.months2)}: ${R.sooner} ${R.sooner === 1 ? 'month' : 'months'} sooner and ${big(R.saved)} less interest.`,
        math: [`Each month the card adds ${pct(R.apr, 1)} / 12 of what is left, then the payment comes off.`, `${money(R.payment)} a month: ${R.months} months, ${big(R.interest)} of interest.`, `${money(R.payment + R.more)} a month: ${R.months2} months, ${big(R.interest2)} of interest.`] }),
    chart: R => (R.never ? null : { kind: 'line', caption: 'What you owe, month by month', from: 'Today', to: `${span(R.months)}`, series: [{ name: `${money(R.payment)} a month`, points: R.path, text: span(R.months) }, { name: `${money(R.payment + R.more)} a month`, points: R.path2, tone: 'second', text: span(R.months2) }] }),
    credit: 'standard loan math; the push to pay cards before investing is step 3 of The Money Guy Show\'s Financial Order of Operations.',
  },
  efund: {
    title: 'How big should my emergency fund be?', why: 'The Rule of 5: your age divided by 5 is the number of months to hold. Three taps give you your number.',
    fields: [age(), spending('What it takes to get through a month.'), { key: 'cash', label: 'Cash you could reach this week', picks: [0, 1000, 5000, 10000, 20000, 40000], help: 'Checking and savings. Not investments.', optional: true }],
    run: v => askFund(v),
    answer: R => ({ lead: `At ${R.age}, a full emergency fund is ${one(R.months)} months of spending:`, big: big(R.target), line: R.cash == null ? `Start with ${big(R.starter)}, then build to the full amount. Add your cash above to see how far along you are.` : R.full ? `You have ${one(R.have)} months saved, so it is full. Anything more can go to work somewhere else.` : `You have ${one(R.have)} months saved. ${big(R.gap)} more fills it${R.cash < R.starter ? `, and the first ${big(R.starter)} matters most` : ''}.`,
      math: [`Age ${R.age} divided by 5 = ${one(R.months)} months.`, `${one(R.months)} months times ${money(R.spending)} = ${big(R.target)}.`, ...(R.cash == null ? [] : [`${money(R.cash)} divided by ${money(R.spending)} = ${one(R.have)} months saved.`]), `It grows with you: one more month every five years, about ${big(R.keepPace)} a month to keep pace.`] }),
    chart: R => (R.cash == null ? null : bars('Months of spending saved', [{ label: 'You have', value: R.have, text: `${one(R.have)} months` }], { value: R.months, label: `the Rule of 5, ${one(R.months)} months` })),
    credit: 'the Rule of 5 is Eli\'s rule of thumb (SLAM): an older household has more that can go wrong and takes longer to replace a paycheck.',
  },
  retire: {
    title: 'Am I on track to retire?', why: 'Four numbers show what you are on pace for at 65, next to what your life costs.',
    fields: [age(), invested, { key: 'monthly', label: 'What you add to it in a month', picks: [0, 200, 500, 1000, 1500, 2500], help: 'Your part and any match from work.' }, spending('What you would want to spend in a month once you stop working, in today\'s money.')],
    picks: [{ key: 'retireAge', label: 'Stop working at', options: [55, 60, 65, 70].map(a => [String(a), a]), start: 65 }],
    run: (v, ref) => askRetire(v, ref),
    answer: R => (R.now ? { lead: `At ${R.age} you are at or past ${R.retireAge}, the age picked, so there are no more years to add. You have`, big: big(R.at), line: R.onTrack ? `That covers ${money(R.spending)} a month with room: it could pay about ${big(R.pays)} a month. You need ${big(R.need)}.` : `It could pay about ${big(R.pays)} a month. Covering ${money(R.spending)} a month takes ${big(R.need)}, so the gap is ${big(R.gap)}. A later age below, or a smaller monthly number, changes it.`,
      math: [`${money(R.spending)} a month is ${big(R.spending * 12)} a year. Divided by ${pct(R.wr, 1)} = ${big(R.need)} needed.`, `${big(R.at)} times ${pct(R.wr, 1)} a year = ${big(R.pays)} a month it could pay.`] }
      : { lead: R.onTrack ? `Yes. By ${R.retireAge} you are on pace for` : `Not yet. By ${R.retireAge} you are on pace for`, big: big(R.at), line: R.onTrack ? `That covers ${money(R.spending)} a month with room: it could pay about ${big(R.pays)} a month. You need ${big(R.need)}.` : `You need ${big(R.need)} to cover ${money(R.spending)} a month. Adding ${big(R.more)} more a month closes the gap, or working a little longer does.`,
      math: [`${money(R.spending)} a month is ${big(R.spending * 12)} a year. Divided by ${pct(R.wr, 1)} = ${big(R.need)} needed.`, `${money(R.invested)} today plus ${money(R.monthly)} a month for ${R.years} years grows to ${big(R.at)}.`, pace(R), `${big(R.at)} times ${pct(R.wr, 1)} a year = ${big(R.pays)} a month it could pay.`] }),
    chart: R => (R.now ? bars('What you have next to what you need', [{ label: 'You have', value: R.at, text: big(R.at) }], { value: R.need, label: `what you need, ${big(R.need)}` }) : { kind: 'line', caption: `Your savings from ${R.age} to ${R.retireAge}`, from: `Age ${R.age}`, to: `Age ${R.retireAge}`, series: [{ name: 'On your pace', points: R.path, text: big(R.at) }, { name: 'What you need', points: R.path.map(() => R.need), tone: 'second', dash: true, text: big(R.need) }] }),
    credit: 'the 4% rule comes from William Bengen\'s 1994 study and the Trinity Study; it is a planning line, not a promise.',
  },
  fire: {
    title: 'What\'s my FIRE number?', why: 'FIRE means Financial Independence, Retire Early: enough invested that work is a choice. One number gets you yours.',
    fields: [spending('Everything, in a normal month. This is the number that matters most.'), { ...invested, optional: true }, { key: 'monthly', label: 'What you invest in a month', picks: [0, 250, 500, 1000, 2000, 3000], optional: true }],
    run: (v, ref) => askFire(v, ref),
    answer: R => ({ lead: `Your FIRE number is ${R.times} times a year of spending:`, big: big(R.number), line: R.months === 0 ? 'You are already there. Work is a choice.' : R.months == null ? `You are ${pct(R.share)} of the way. Add what you invest each month to see how many years it takes.` : `You are ${pct(R.share)} of the way. At ${money(R.monthly)} a month you get there in about ${span(R.months)}.`,
      rows: [['A roomier version', `${R.fatFactor} times the spending, often called Fat FIRE`, big(R.fat)]],
      math: [`${money(R.spending)} a month is ${big(R.spending * 12)} a year.`, `Divided by ${pct(R.wr, 1)}, the share you can take out each year = ${big(R.number)}.`, `${money(R.invested)} is ${pct(R.share)} of that.`, pace(R)] }),
    chart: R => (R.path ? { kind: 'line', caption: 'Your investments on the way to your number', from: 'Today', to: span(R.months), series: [{ name: 'Your investments', points: R.path }, { name: 'Your FIRE number', points: R.path.map(() => R.number), tone: 'second', dash: true, text: big(R.number) }] } : bars('How far along you are', [{ label: 'Invested', value: R.invested, text: big(R.invested) }], { value: R.number, label: `your number, ${big(R.number)}` })),
    credit: 'the 25 times rule is the 4% rule turned around (William Bengen, the Trinity Study), made popular by Mr. Money Mustache and ChooseFI.',
  },
  freespend: {
    title: 'How much can I spend guilt-free?', why: 'Pay the bills, pay your future, and the rest is yours with no guilt. Three numbers show what that is.',
    fields: [takeHome, { key: 'bills', label: 'Bills in a month', picks: v => (v.takeHome > 0 ? [0.4, 0.5, 0.6, 0.7].map(s => Math.round(v.takeHome * s / 50) * 50) : [1500, 2500, 3500, 4500]), help: 'Home, food at home, getting around, insurance, minimum debt payments.' }, { key: 'saving', label: 'Saving and investing in a month', picks: v => (v.takeHome > 0 ? [0.05, 0.1, 0.15, 0.2].map(s => Math.round(v.takeHome * s / 25) * 25) : [200, 400, 600, 1000]), help: 'Including extra debt payments.' }],
    run: v => askFreeSpend(v),
    answer: R => (R.free < 0 ? { lead: 'Right now nothing is left to spend freely. The month is short by', big: big(-R.free), line: `Bills and saving add up to ${big(R.bills + R.saving)} against ${money(R.takeHome)} coming in. A smaller saving number for now, or one bill cut, opens room.`, math: [`${money(R.takeHome)} minus ${money(R.bills)} bills minus ${money(R.saving)} saving = ${big(R.free)}.`] }
      : { lead: 'You can spend, with no guilt,', big: `${big(R.free)} a month`, line: `That is about ${big(R.week)} a week or ${big(R.day)} a day, ${pct(R.share)} of your pay. The usual range is ${pct(R.low)} to ${pct(R.high)}.`,
        math: [`${money(R.takeHome)} minus ${money(R.bills)} bills minus ${money(R.saving)} saving = ${big(R.free)} a month.`, `Times 12, divided by 52 = ${big(R.week)} a week. Divided by 365 = ${big(R.day)} a day.`, `Saving is ${pct(R.savingShare)} of your pay.`] }),
    chart: R => bars('Where a month of pay goes', [{ label: 'Bills', value: R.bills, text: big(R.bills), tone: 'soft' }, { label: 'Saving', value: R.saving, text: big(R.saving), tone: 'second' }, { label: 'Guilt-free', value: Math.max(0, R.free), text: big(R.free) }]),
    credit: 'guilt-free spending is from Ramit Sethi\'s Conscious Spending Plan (I Will Teach You to Be Rich).',
  },
  match: {
    title: 'Am I leaving free 401(k) money on the table?', why: 'A match is pay you only get if you put money in. Three taps show whether you are getting all of it.',
    fields: [{ key: 'grossYear', label: 'Your pay in a year, before taxes', picks: GROSS }, rate({ key: 'mine', label: 'What you put into the 401(k)', help: 'The share of each paycheck. It is on your pay stub. Nothing yet is 0%.' }, [0, 0.01, 0.02, 0.03, 0.04, 0.05, 0.06, 0.08, 0.1]),
      { key: 'plan', label: 'What your job matches (tap the closest)', options: [['50% of the first 6%', '0.5x0.06'], ['100% of the first 3%', '1x0.03'], ['100% of the first 4%', '1x0.04'], ['100% of the first 5%', '1x0.05'], ['100% of the first 6%', '1x0.06'], ['My job has no match', 'none'], ['I\'m not sure', 'unsure']], help: 'It is in the benefits packet. These are the common ones.' }],
    run: (v, ref) => { const [m, c] = String(v.plan ?? '').split('x').map(Number); return askMatch({ grossYear: v.grossYear, mine: v.mine, matchPct: m || null, capPct: c || null, noMatch: v.plan === 'none' }, ref); },
    waiting: v => (v.plan === 'unsure' ? 'Your match is in the benefits packet from your job, and HR can tell you in one line. Come back with it, or tap the closest one above to see what it would be worth.' : null),
    answer: R => (R.none ? { lead: 'No. Your job has no match, so there is', big: 'Nothing to miss', line: 'A match is the one part of a 401(k) that is free money, and yours has none. What you put in still grows and can lower your taxes, so the next question is which kind of account fits you.', math: ['No match from the job means the full match is $0 a year, and $0 is left behind.'] }
      : R.left <= 0 ? { lead: 'No. You are getting all of it:', big: `${big(R.full)} a year`, line: `Your ${pct(R.mine)} is at or over the ${pct(R.capPct)} your job matches. Nothing is left on the table.`, math: [`${pct(R.capPct)} of ${money(R.grossYear)} times ${pct(R.matchPct)} = ${big(R.full)} a year, and you get all of it.`] }
      : { lead: 'Yes. You are leaving', big: `${big(R.left)} a year`, line: `Putting in ${pct(R.capPct)} gets the full ${big(R.full)}. That takes ${big(R.costMonth)} more a month before taxes, and the unclaimed match alone could grow to ${big(R.later)} in ${R.years} years.`,
        math: [`The full match: ${pct(R.capPct)} of ${money(R.grossYear)} times ${pct(R.matchPct)} = ${big(R.full)} a year.`, `You get: ${pct(Math.min(R.mine, R.capPct))} of ${money(R.grossYear)} times ${pct(R.matchPct)} = ${big(R.got)}.`, `${big(R.full)} minus ${big(R.got)} = ${big(R.left)} a year left.`, `${big(R.left / 12)} a month invested for ${R.years} years, after inflation, is ${big(R.later)}.`] }),
    chart: R => (R.none ? null : bars('The match in a year', [{ label: 'You get', value: R.got, text: big(R.got) }, { label: 'Left behind', value: R.left, text: big(R.left), tone: 'soft' }], { value: R.full, label: `the full match, ${big(R.full)}` })),
    credit: 'taking the full match is step 2 of The Money Guy Show\'s Financial Order of Operations.',
  },
  roth: {
    title: 'Roth or traditional?', why: 'Both are the same account with the tax at a different end. A few taps compare your tax rate now with the one you expect later.',
    fields: [{ key: 'grossYear', label: 'Your pay in a year, before taxes', picks: GROSS }, { key: 'filing', label: 'How you file your taxes', options: [['On my own', 'single'], ['Married, together', 'joint'], ['Married, apart', 'apart'], ['Head of household', 'head']], start: 'single', help: 'Head of household: not married, and paying most of the cost of a home for a child or a relative. Never filed and not married: On my own.' },
      { key: 'later', label: 'Your tax rate once you stop working, next to today\'s', options: [['Lower', 'lower'], ['About the same', 'same'], ['Higher', 'higher'], ['I\'m not sure', 'unsure']], help: 'Nobody knows this one for sure. Most people spend less and pay less later. Lower and higher are worked out one tax bracket under or over yours.' }],
    run: (v, ref) => askRoth(v, ref),
    answer: R => ({ lead: R.pick === 'roth' ? 'Roth looks better for you.' : R.pick === 'traditional' ? 'Traditional looks better for you.' : 'It is a tie on taxes.', big: R.unsure ? `${pct(R.now)} now, later not known` : `${pct(R.now)} now, ${pct(R.later)} later`,
      line: R.pick === 'roth' ? `You pay ${pct(R.now)} on your last dollar today and expect ${pct(R.later)} later, so paying the tax now is cheaper. On ${money(R.amount)} of pay that is ${big(R.diff)} more to spend in ${R.years} years.` : R.pick === 'traditional' ? `You pay ${pct(R.now)} on your last dollar today and expect ${pct(R.later)} later, so putting the tax off is cheaper. On ${money(R.amount)} of pay that is ${big(R.diff)} more to spend in ${R.years} years.` : R.unsure ? 'With no guess about later, the two are worked out at the same rate, and then the math comes out the same. Many people split it, or pick Roth because money you can take out tax-free later is simpler to plan around.' : 'The math comes out the same. Many people split it, or pick Roth because money you can take out tax-free later is simpler to plan around.',
      math: [`Your pay less the standard deduction puts your last dollar in the ${pct(R.now)} bracket.`, `Roth: ${money(R.amount)} less ${pct(R.now)} tax, grown ${R.years} years = ${big(R.roth)} to spend.`, `Traditional: ${money(R.amount)} grown ${R.years} years, less ${pct(R.later)} tax = ${big(R.trad)} to spend.`, 'This compares federal income tax only. A match from work always goes in as traditional.'] }),
    chart: R => bars(`${money(R.amount)} of pay, after tax, in ${R.years} years`, [{ label: 'Roth', value: R.roth, text: big(R.roth) }, { label: 'Traditional', value: R.trad, text: big(R.trad), tone: 'second' }]),
    credit: 'the brackets are the IRS tables for 2026. Comparing today\'s rate with tomorrow\'s is the standard test (Bogleheads; The Money Guy Show).',
  },
  growth: {
    title: 'What does $100 a month turn into?', why: 'Small and steady is the whole trick. Two taps show what a monthly amount becomes.',
    fields: [{ key: 'monthly', label: 'The amount each month', picks: [50, 100, 250, 500, 1000], start: 100 }, { key: 'years', label: 'For how long', options: [5, 10, 20, 30, 40].map(a => [`${a} years`, a]), start: 30 }],
    run: (v, ref) => askGrow(v, ref),
    answer: R => ({ lead: `${money(R.monthly)} a month for ${R.years} years turns into about`, big: big(R.total), line: `You put in ${big(R.put)}. The other ${big(R.growth)} is growth: every dollar became ${one(R.times)}. Left alone, it could pay you about ${big(R.pays)} a month for good.`,
      math: [`${money(R.monthly)} times 12 times ${R.years} years = ${big(R.put)} put in.`, pace(R), `Each month's dollars grow for the months they have left. Added up: ${big(R.total)}.`, `${big(R.total)} times 4% a year, divided by 12 = ${big(R.pays)} a month.`] }),
    chart: R => ({ kind: 'line', caption: 'What you put in, and what it grows to', from: 'Today', to: `${R.years} years`, series: [{ name: 'What it grows to', points: R.path, text: big(R.total) }, { name: 'What you put in', points: R.putPath, tone: 'second', text: big(R.put) }] }),
    credit: 'compound growth; the habit of turning a monthly cost into its future value is from Mr. Money Mustache and Your Money or Your Life.',
  },
  combine: {
    title: 'Should my partner and I combine money?', why: 'There are three set-ups that work. Three taps point to the one that fits you two, and two numbers split the bills fairly.',
    boxes: 'A few taps',
    fields: [{ key: 'goals', label: 'Are you building toward the same big things?', options: [['Yes', 'yes'], ['Some of them', 'some'], ['Not really', 'no'], ['We have not talked about it', 'unsaid']], help: 'A home, kids, when to stop working.' }, { key: 'debt', label: 'Does one of you carry debt the other does not?', options: [['Yes', 'yes'], ['No', 'no'], ['I\'m not sure', 'unsure']], help: 'Neither of you has debt, or you both carry about the same: No.' }, { key: 'own', label: 'How much of your money do you want to keep as your own, no questions asked?', options: [['None, it is all ours', 'none'], ['Some', 'some'], ['Most or all of it', 'lots']], help: 'Your answer only. Your partner can tap theirs on their own phone.' },
      { key: 'mine', label: 'Your take-home in a month', picks: PAY, optional: true }, { key: 'theirs', label: 'Your partner\'s take-home in a month', picks: PAY, optional: true }, { key: 'shared', label: 'Bills you share in a month', picks: [1500, 2500, 3500, 5000], optional: true, help: 'Rent, food, utilities: what you both use.' }],
    run: v => askCombine(v),
    answer: R => ({ lead: 'The set-up that fits what you tapped:', big: R.name, line: R.model === 'one' ? 'Every paycheck lands in one place and every bill leaves from it. It is the simplest to run and works when you already plan as one.' : R.model === 'three' ? 'One shared account for the bills and goals, plus one each that is yours alone. Most couples land here: you plan together and still have room to breathe.' : 'Each keeps their own accounts and you split what you share. It protects each of you while debts or goals are far apart, and you can move closer later.',
      rows: R.split ? [['You put in', `${pct(R.myShare)} of the shared bills, matching your share of the pay`, big(R.split.mine)], ['Your partner puts in', null, big(R.split.theirs)], ['Split down the middle would be', 'each', big(R.split.even)]] : [],
      small: R.split ? null : 'Add both take-home numbers and the shared bills to see a fair split.',
      math: R.split ? [`Your pay is ${pct(R.myShare)} of the two together.`, `${pct(R.myShare)} of ${money(R.shared)} shared bills = ${big(R.split.mine)}. The rest, ${big(R.split.theirs)}, is your partner's.`, `After that you keep ${big(R.split.myLeft)} and your partner keeps ${big(R.split.theirLeft)}.`] : ['Same goals, no one-sided debt and no wish for money of your own each point toward one pot. The opposite answers point toward separate. Anything in between, a talk you have not had yet and a not sure included, is yours, mine and ours.'] }),
    chart: R => (R.split ? bars('Who pays what of the shared bills', [{ label: 'You', value: R.split.mine, text: big(R.split.mine) }, { label: 'Partner', value: R.split.theirs, text: big(R.split.theirs), tone: 'second' }], { value: R.split.even, label: `half each, ${big(R.split.even)}` }) : null),
    credit: 'yours, mine and ours is the set-up Ramit Sethi teaches in Money for Couples; splitting by share of pay is a common fairness rule.',
  },
  feexray: {
    title: 'Am I paying my advisor too much?', why: 'A fee of 1% sounds small because it is quoted on the wrong number. Three taps show it in dollars.',
    fields: [{ ...invested, picks: [50000, 100000, 250000, 500000, 1000000] }, rate({ key: 'fee', label: 'The yearly fee', help: 'Often called AUM or an advisory fee. It is on the statement or the contract. Fund fees come on top. Not sure? Tap one to see what each would cost.' }, [0.0025, 0.005, 0.01, 0.015, 0.02]), { key: 'monthly', label: 'What you add in a month', picks: [0, 500, 1000, 2000], start: 0, optional: true }],
    picks: [{ key: 'years', label: 'Over', options: [10, 20, 30].map(a => [`${a} years`, a]), start: 30 }],
    run: (v, ref) => askFee(v, ref),
    answer: R => ({ lead: `Over ${R.years} years, a ${pct(R.fee, 2)} fee costs you about`, big: big(R.lost), line: `That is ${pct(R.share)} of what the money would have grown to. This year alone it is ${big(R.firstYear)}. Whether that is too much depends on what you get for it: a flat or hourly fee buys the same advice for most people.`,
      math: [`Without the fee: ${money(R.invested)} growing ${R.years} years reaches ${big(R.without)}.`, `With ${pct(R.fee, 2)} taken every year: ${big(R.with)}.`, `${big(R.without)} minus ${big(R.with)} = ${big(R.lost)}. The fee also takes the growth those dollars would have had.`, 'Both lines use the same growth, 7% a year after inflation.'] }),
    chart: R => ({ kind: 'line', caption: 'The same money, with and without the fee', from: 'Today', to: `${R.years} years`, series: [{ name: 'Without the fee', points: R.path, text: big(R.without) }, { name: `With ${pct(R.fee, 2)} a year`, points: R.path2, tone: 'second', text: big(R.with) }] }),
    credit: 'the cost of a percent-of-assets fee is a John Bogle lesson (The Little Book of Common Sense Investing).',
  },
  uneven: {
    title: 'How do I budget with uneven income?', why: 'Pay yourself the same amount every month and let a buffer take the swings. Three numbers set it up.',
    fields: [{ key: 'low', label: 'A slow month\'s pay', picks: [1500, 2500, 3500, 5000], help: 'After taxes. The lowest you would expect.' }, { key: 'typical', label: 'A normal month\'s pay', picks: [3000, 4500, 6000, 8000, 10000], help: 'After taxes.' }, { key: 'bills', label: 'What a month has to cover', picks: SPEND, help: 'The bills that do not wait.' }],
    run: v => askUneven(v),
    waiting: 'Fill in the three boxes. A normal month should be at least as much as a slow one.',
    answer: R => ({ lead: 'Pay yourself the same amount every month:', big: `${big(R.steady)} a month`, line: R.buffer > 0 ? `A slow month is ${big(R.short)} short of that, so hold a buffer of ${big(R.buffer)}. A normal month has ${big(R.extra)} extra: it fills the buffer in about ${R.monthsToFill == null ? 'a long while' : `${R.monthsToFill} ${R.monthsToFill === 1 ? 'month' : 'months'}`}, then goes to your goals.` : `Even a slow month covers it, so no buffer is needed for the bills. A normal month leaves ${big(R.extra)} for goals.`,
      math: [`Your steady pay is the larger of a slow month (${money(R.low)}) and the bills (${money(R.bills)}).`, `${big(R.steady)} minus ${money(R.low)} = ${big(R.short)} short in a slow month.`, `${big(R.short)} times ${R.lean} slow months in a row = ${big(R.buffer)} buffer.`, `${money(R.typical)} minus ${big(R.steady)} = ${big(R.extra)} extra in a normal month.`] }),
    chart: R => bars('Your months next to your steady pay', [{ label: 'Slow month', value: R.low, text: big(R.low), tone: 'soft' }, { label: 'Normal month', value: R.typical, text: big(R.typical) }], { value: R.steady, label: `your steady pay, ${big(R.steady)}` }),
    credit: 'paying yourself a steady amount from a holding account is the idea behind Profit First (Mike Michalowicz) and YNAB\'s "age your money".',
  },
  jobloss: {
    title: 'What if I lose my job?', why: 'Two numbers show how many months you are covered, and two taps show what stretches them.',
    fields: [{ key: 'cash', label: 'Cash you could reach this week', picks: [1000, 5000, 10000, 20000, 40000], help: 'Checking and savings. Not investments.' }, spending('What it takes to get through a month.')],
    picks: [{ key: 'weekly', label: 'Unemployment pay a week', options: [['None', 0], ['$300', 300], ['$500', 500], ['$800', 800]], start: 0 }, { key: 'cut', label: 'Spending you would cut', options: [['None', 0], ['10%', 0.1], ['25%', 0.25]], start: 0 }],
    run: v => askJobLoss(v),
    answer: R => ({ lead: 'If the paychecks stopped today, you are covered for', big: `${one(R.months)} months`, line: R.added > 0.05 ? `Cash alone lasts ${one(R.without)} months at ${big(R.out)} a month. Unemployment pay for 26 weeks adds ${one(R.added)} more.` : `That is ${money(R.cash)} against ${big(R.out)} going out each month. Unemployment pay and a spending cut both stretch it: tap them above.`,
      math: [`${money(R.cash)} divided by ${big(R.out)} a month = ${one(R.without)} months on cash alone.`, ...(R.inMonth > 0 ? [`Unemployment pay of ${money(R.weekly)} a week is ${big(R.inMonth)} a month, for 26 weeks.`, `While it lasts the cash only covers the gap, so it stretches to ${one(R.months)} months.`] : []), ...(R.cut > 0 ? [`Spending is cut ${pct(R.cut)}: ${money(R.spending)} becomes ${big(R.out)}.`] : [])] }),
    chart: R => bars('Months covered', [{ label: 'Cash alone', value: R.without, text: `${one(R.without)} months`, tone: 'soft' }, { label: 'With what you tapped', value: R.months, text: `${one(R.months)} months` }]),
    credit: 'runway math; 26 weeks is the usual length of state unemployment pay. Your state\'s amount is on its labor department site.',
  },
  windfall: {
    title: 'What should I do with a raise or bonus?', why: 'Enjoy some, and send the rest to the next step of your plan. Three taps split it.',
    fields: [{ key: 'kind', label: 'What is it?', options: [['A bonus or other one-time money', 'bonus'], ['A raise', 'raise']], start: 'bonus' }, { key: 'amount', label: v => (v.kind === 'raise' ? 'How much more a month, after taxes' : 'How much, after taxes'), picks: v => (v.kind === 'raise' ? [100, 200, 400, 800] : [1000, 2500, 5000, 10000, 25000]) },
      { key: 'step', label: 'The first one of these you have not finished', options: [...ASK_STEPS.map(([id, name]) => [name, id]), ['I\'m not sure', 'unsure']], help: 'They go in order. A starter cushion is $1,000. All done: Investing for later. Not sure starts at the top.' }],
    run: (v, ref) => askWindfall(v, ref),
    answer: R => ({ lead: `Enjoy ${big(R.enjoy)}${R.kind === 'raise' ? ' a month' : ''}. Send the rest,`, big: `${big(R.work)}${R.kind === 'raise' ? ' a month' : ''}`, line: `to ${R.stepName.charAt(0).toLowerCase()}${R.stepName.slice(1)}. ${R.kind === 'raise' ? `Set it to move on payday so you never see it. Invested for 10 years it is about ${big(R.later)}.` : `Move it the day it lands. Left invested for 10 years it would be about ${big(R.later)}.`}`,
      math: [`${pct(R.share)} of ${money(R.amount)} = ${big(R.enjoy)} to enjoy.`, `${money(R.amount)} minus ${big(R.enjoy)} = ${big(R.work)} to the next step.`, 'The order: a starter cushion, the full match, debt at 8% or more, the full emergency fund, then investing.'] }),
    chart: R => bars('The split', [{ label: 'Enjoy', value: R.enjoy, text: big(R.enjoy), tone: 'second' }, { label: 'Next step', value: R.work, text: big(R.work) }]),
    credit: 'the order of steps is The Money Guy Show\'s Financial Order of Operations; saving half of every raise is a long-standing rule of thumb.',
  },
  // ---- Quick games and checkups (Run 5): the same frame, so each has its sentence, chart, math, Share and Next ----
  matters: {
    title: 'What matters most?', why: 'Start three years earlier, earn three points more, or add $100 a month. Guess which one wins for you, then tap your age.',
    fields: [age(AGES.filter(a => a < 60)), { key: 'monthly', label: 'What you invest in a month', picks: [100, 250, 500, 1000, 2000], start: 250 }],
    run: (v, ref) => askMatters(v, ref),
    waiting: v => (v.age >= 65 ? 'This one runs until 65, so it needs an age under 65.' : null),
    answer: R => ({ lead: `At ${R.age}, investing ${money(R.monthly)} a month until 65, the one that matters most is`, big: R.winner.label, line: `It adds about ${big(R.winner.extra)} by 65. ${R.winner.id === 'rate' ? 'Nobody controls the market, but fees and a steady hand are in your control.' : R.winner.id === 'early' ? 'Time does the heavy lifting, so the best day to start is today.' : 'At your age, what you add counts for more than how long it sits.'}`,
      rows: R.options.map(o => [o.label, `${big(o.total)} at 65`, `+${big(o.extra)}`]),
      math: [`As things are: ${money(R.monthly)} a month for ${R.years} years grows to ${big(R.base)}.`, ...R.options.map(o => `${o.label}: ${big(o.total)}, which is ${big(o.extra)} more.`), pace(R)] }),
    chart: R => bars('What each change adds by 65', R.options.map(o => ({ label: o.label, value: o.extra, text: `+${big(o.extra)}`, tone: o.id === R.winner.id ? undefined : 'second' }))),
    credit: 'the three-way comparison is a classic of the FIRE community; the lever game in SLAM is Eli\'s.',
  },
  zombie: {
    title: 'Zombie apocalypse: how long would you last?', why: 'The pay stops today. Three taps show how many months your cash carries you, next to other people.',
    fields: [age(), { key: 'cash', label: 'Cash you could reach this week', picks: [0, 1000, 5000, 10000, 20000, 40000], help: 'Checking and savings. Not investments.' }, spending('What it takes to get through a month.')],
    run: v => askZombie(v),
    answer: R => ({ lead: 'With no pay coming in, you would last about', big: R.months < 2 ? `${R.days} days` : `${one(R.months)} months`,
      line: `${R.withPeers ? `That puts you with the ${pct(R.peerShare)} of US adults who have ${R.peerMonths} months set aside.` : `About ${pct(R.peerShare)} of US adults say they have ${R.peerMonths} months set aside.`} ${R.past ? `It is past the Rule of 5 for your age, ${one(R.target)} months.` : `The Rule of 5 for your age is ${one(R.target)} months, so ${big(R.gap)} more gets you there.`}`,
      math: [`${money(R.cash)} divided by ${money(R.spending)} a month = ${one(R.months)} months, about ${R.days} days.`, `Rule of 5: age ${R.age} divided by 5 = ${one(R.target)} months.`, `The survey: Federal Reserve, Economic Well-Being of U.S. Households in 2023. ${pct(R.peerShare)} of adults said they had ${R.peerMonths} months of expenses set aside.`] }),
    chart: R => bars('Months you would last', [{ label: 'You', value: R.months, text: `${one(R.months)} months` }, { label: 'The survey\'s line', value: R.peerMonths, text: `${R.peerMonths} months`, tone: 'second' }], { value: R.target, label: `the Rule of 5, ${one(R.target)} months` }),
    credit: 'the Rule of 5 is Eli\'s rule of thumb (SLAM); the zombie framing is from Mr. Money Mustache readers; the peer number is the Federal Reserve\'s.',
  },
  score: {
    title: 'What\'s my money score?', why: 'Seven quick numbers, one score out of 10, and the one move that raises it the most.',
    fields: [age(), takeHome, spending(), { key: 'housing', label: 'Rent or mortgage in a month', picks: [0, 1000, 1500, 2000, 2500, 3500], help: 'Your share.' }, { key: 'cash', label: 'Cash you could reach this week', picks: [0, 1000, 5000, 10000, 20000, 40000] }, { key: 'heavyDebt', label: 'Card and other high-interest debt', picks: [0, 2000, 5000, 10000, 20000, 40000], help: 'Not a mortgage. Not low-rate student loans.' }, { key: 'investing', label: 'What you invest in a month', picks: [0, 200, 500, 1000, 1500, 2500], help: 'Your part of a 401(k) counts.' }],
    run: v => askScore({ ...v, debt: v.heavyDebt }),
    answer: R => ({ lead: 'Your money score is', big: `${R.score} out of ${R.max}`, line: R.raise ? `To raise it the most: ${R.raise.name.toLowerCase()}. Full marks there is ${R.raise.full}, which is ${big(R.raise.need)} ${R.raise.unit}.` : 'Every part is at full marks. The work now is keeping it there.',
      rows: R.parts.map(p => [p.name, `Full marks: ${p.full}`, `${p.points} of ${p.max}`]),
      math: ['Five parts, 2 points each. Each part climbs in a straight line from 0 to its full mark.', ...R.parts.map(p => `${p.name}: ${pct(p.share)} of the way to ${p.full} = ${p.points} points.`), `Added up: ${R.score} out of ${R.max}. The score is a snapshot of habits, not of you.`] }),
    chart: R => bars('Points for each part, out of 2', R.parts.map(p => ({ label: p.name, value: p.points, text: `${p.points}`, tone: R.raise && p.id === R.raise.id ? undefined : 'second' })), { value: 2, label: 'full marks' }),
    credit: 'one score out of 10 is from the show Financial Audit (Caleb Hammer). The formula is SLAM\'s own, not the show\'s.',
  },
  lever: {
    title: 'What\'s my biggest lever?', why: 'Spend less, earn more or keep more of your growth: three numbers show which one buys back the most years.',
    fields: [takeHome, spending(), invested],
    run: (v, ref) => askLever(v, ref),
    answer: R => (R.short ? { lead: 'Right now spending is at or over take-home, so nothing is being invested yet. Your biggest lever is', big: 'Close the gap', line: `${R.gap > 0 ? `That is ${big(R.gap)} a month. ` : ''}Once a little is left over each month, come back and the three levers have something to move.`, math: [`${money(R.takeHome)} coming in, ${money(R.spending)} going out.`] } : { lead: R.base == null ? 'On this path the finish is more than 70 years out. Your biggest lever is' : `You are about ${one(R.base)} years from work being a choice. Your biggest lever is`, big: R.top.label,
      line: R.top.saved > 0 ? `It takes about ${one(R.top.saved)} years off${R.top.what ? `, and is ${big(R.top.what)} a month` : ''}.` : 'Each lever is small on its own here. Two together move it.',
      rows: R.levers.map(l => [l.label, l.years == null ? 'more than 70 years' : `${one(l.years)} years to go`, l.saved > 0 ? `${one(l.saved)} years sooner` : 'about the same']),
      math: [`The finish line: ${money(R.spending)} a month times 12, divided by ${pct(R.wr, 1)} = ${big(R.spending * 12 / R.wr)}.`, `Today: ${money(R.invested)} invested, adding ${money(R.takeHome - R.spending)} a month.`, 'Spending less counts twice: more to invest each month, and a smaller finish line.', pace(R)] }),
    chart: R => (R.short ? null : bars('Years each lever takes off', R.levers.map(l => ({ label: l.label, value: Math.max(0, l.saved ?? 0), text: l.saved > 0 ? `${one(l.saved)} years` : '0', tone: l.id === R.top.id ? undefined : 'second' })))),
    credit: 'the savings-rate math is from Mr. Money Mustache\'s "Shockingly Simple Math"; the lever X-Ray is Eli\'s (SLAM).',
  },
};
