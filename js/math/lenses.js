// SPDX-License-Identifier: AGPL-3.0-only
// Lenses: other ways to look at numbers the plan already has (SLAM-APP-ALL-1, sitting 3, Dec 27 2026). Pure, no DOM,
// no import. Nothing here works out spending, income, net worth or an FI date a second way: the caller reads those
// from the plan's own engine (js/math/metrics.js) and hands in plain rows. Empty is not zero: a lens with nothing to
// read says what it needs and shows no number.
//
//   the Life Pyramid    lnPyramid: each Budget category on one of five levels (the levels of the Money Pyramid quiz,
//                       js/quiz/skins/pyramid.js: Basics, Safety, Belonging, Growth, Purpose), and the month's
//                       spending on each level as a share. Where a category starts is SLAM's own starting guess
//                       (LN_PYRAMID_START); one tap makes it the person's.
//   the drive to work   lnCommute: the hours a year at the wheel, what the miles cost at a rate a mile, and the
//                       hours of work that pays for (Mr. Money Mustache, "The True Cost of Commuting").
//   in or out of pocket lnPocket: one thing you own by the cash it moves each month, next to what it is worth on a
//                       net worth statement (Robert Kiyosaki, "Rich Dad Poor Dad").
//   the four quadrants  lnQuadrant: a month of income by how it is earned: a job, self-employed, a business that runs
//                       without you, investments (Robert Kiyosaki, "Rich Dad's Cashflow Quadrant").
//   the stage           lnStage: still adding to the pile, or living on it, and the stock share that goes with each
//                       (JL Collins, "The Simple Path to Wealth").
//   dreamlining         lnDreamline: dreams with costs, spread over months, and the monthly income that pays for
//                       them and for life as it is (Tim Ferriss, "The 4-Hour Workweek").
//   the value equation  lnValue: four taps on an offer, and the one tap that moves it most (Alex Hormozi,
//                       "$100M Offers").
//   a pop-up test       lnPopup: a small test of a side business by what an hour of it paid (Alan Donegan, the
//                       PopUp Business School).
//   algebra of wealth   lnAlgebra: four taps, one sum (Scott Galloway, "The Algebra of Wealth").
//   the regret check    lnRegret: a decision by the regret each way, looking back from 80 (Jeff Bezos's regret
//                       minimization framework).
import { fiMoveOf } from './fi.js';

const lnBlank = v => v === null || v === undefined || v === '' || (typeof v === 'number' && !Number.isFinite(v));
const lnNum = v => (lnBlank(v) || typeof v !== 'number' ? null : v);
const lnRound = v => Math.round(v * 100) / 100;

// ---------- the Life Pyramid ----------
// The base first. The words are the quiz skin's, so one thing has one name.
export const LN_PYRAMID = [['basics', 'Basics'], ['safety', 'Safety'], ['belonging', 'Belonging'], ['growth', 'Growth'], ['purpose', 'Purpose']];
export const LN_PYRAMID_WORDS = { basics: 'a roof, food, getting around', safety: 'cover for when something breaks', belonging: 'your people', growth: 'learning, earning, building', purpose: 'what it is all for' };
// SLAM's own starting guess (not a source: Maslow's pyramid of 1943 is about needs, not about budget lines). A
// category named here starts on that level; any other starts on its group's level; one with neither starts unplaced.
export const LN_PYRAMID_START = {
  group: { Accommodation: 'basics', Food: 'basics', Transportation: 'basics', Taxes: 'basics', Therapy: 'safety' },
  cat: { 'Renters or home insurance': 'safety', 'Car insurance': 'safety', 'Health insurance': 'safety', Buffer: 'safety', Fees: 'basics', 'Yearly fees': 'basics', Phone: 'basics',
    'Dining out': 'belonging', Dates: 'belonging', 'Nights out': 'belonging', Gifts: 'belonging', Kids: 'belonging', Pets: 'belonging', 'Family support': 'belonging',
    Education: 'growth', Tech: 'growth', 'Gym or fitness': 'growth', Hobbies: 'growth', Giving: 'purpose', Travel: 'purpose' },
};
export const lnPyramidStart = (cat, key) => LN_PYRAMID_START.cat[cat] ?? LN_PYRAMID_START.group[key] ?? null;

// cats: [{ cat, key (the Budget group), amt (a month) }]; place: { [cat]: a level id } (the person's own taps).
export function lnPyramid(cats, place = {}) {
  const ids = LN_PYRAMID.map(l => l[0]);
  const C = (cats || []).filter(c => c && lnNum(c.amt) !== null && c.amt > 0).map(c => {
    const own = ids.includes(place?.[c.cat]) ? place[c.cat] : null;
    return { cat: c.cat || 'Not sorted', amt: c.amt, at: own ?? lnPyramidStart(c.cat, c.key), own: own !== null };
  });
  const total = lnRound(C.reduce((s, c) => s + c.amt, 0)), P = C.filter(c => c.at !== null), placedTotal = lnRound(P.reduce((s, c) => s + c.amt, 0));
  const levels = LN_PYRAMID.map(([id, label]) => { const mine = P.filter(c => c.at === id), amt = lnRound(mine.reduce((s, c) => s + c.amt, 0)); return { id, label, amt, share: placedTotal > 0 ? amt / placedTotal : null, cats: mine.map(c => c.cat) }; });
  if (!P.length) return { ready: false, need: C.length ? 'a level tapped for at least one category' : 'amounts on your Budget lines', total, of: C.length, placed: 0, own: 0, levels, cats: C };
  const widest = [...levels].sort((a, b) => b.amt - a.amt)[0];
  return { ready: true, total, placedTotal, unplaced: lnRound(total - placedTotal), of: C.length, placed: P.length, own: C.filter(c => c.own).length, levels, cats: C,
    widest: widest.id, base: levels[0].share, // the share on Basics: the base of the pyramid
    above: lnRound(placedTotal - levels[0].amt - levels[1].amt) }; // a month on Belonging, Growth and Purpose together
}

// ---------- the drive to work ----------
// weeks: the weeks a year a person drives to work. SLAM's own guess (52 less about four weeks of holidays, vacation and
// sick days), to be checked against the Bureau of Labor Statistics' paid leave figures. workDay: hours in a work day.
export const LN_COMMUTE = { weeks: 48, workDay: 8 };
// miles and minutes are one way; days is the days a week driven there; perMile is dollars a mile (the caller hands in
// the IRS standard mileage rate from the reference data); hourly is what an hour of the person's work pays.
export function lnCommute({ miles = null, minutes = null, days = null, weeks = LN_COMMUTE.weeks, perMile = null, hourly = null } = {}) {
  const d = lnNum(days), mi = lnNum(miles), min = lnNum(minutes);
  if (d === null || !(d > 0) || ((mi === null || !(mi > 0)) && (min === null || !(min > 0)))) return { ready: false };
  const trips = 2 * d * weeks, rate = lnNum(perMile), w = lnNum(hourly) > 0 ? hourly : null;
  const driveHours = min > 0 ? (trips * min) / 60 : null, milesYear = mi > 0 ? trips * mi : null;
  const cost = milesYear === null || rate === null ? null : milesYear * rate, payHours = cost === null || w === null ? null : cost / w;
  const hours = driveHours === null || payHours === null ? null : driveHours + payHours; // driving and paying: only with both
  return { ready: true, days: d, weeks, trips, miles: mi > 0 ? mi : null, minutes: min > 0 ? min : null, perMile: rate, hourly: w, driveHours, milesYear, cost, payHours, hours,
    workDays: hours === null ? (driveHours === null ? null : driveHours / LN_COMMUTE.workDay) : hours / LN_COMMUTE.workDay,
    // living one mile closer, over a year: the dollars, and the hours at this drive's own pace
    closer: { cost: rate === null ? null : trips * rate, hours: mi > 0 && min > 0 ? (trips * (min / mi)) / 60 : null } };
}

// ---------- in or out of your pocket ----------
// brings: what it brings in a month (rent, dividends, interest). payment: its loan payment a month. costs: tax,
// insurance, upkeep and fees a month. value and owed are optional: what a net worth statement counts.
export function lnPocket({ brings = null, payment = null, costs = null, value = null, owed = null } = {}) {
  const b = lnNum(brings), p = lnNum(payment), c = lnNum(costs), v = lnNum(value), o = lnNum(owed);
  if (b === null && p === null && c === null) return { ready: false };
  // needOwed: it has a loan payment and a worth but nothing typed for what is owed, so what you own of it is not
  // known: empty is not zero (the tester's major 3, sitting 3: the page said "less $0 owed" on a thing with a loan).
  const needOwed = v !== null && o === null && (p ?? 0) > 0;
  const comesIn = b ?? 0, out = (p ?? 0) + (c ?? 0), net = lnRound(comesIn - out), equity = v === null || needOwed ? null : lnRound(v - (o ?? 0));
  return { ready: true, in: comesIn, payment: p ?? 0, costs: c ?? 0, out, net, year: lnRound(net * 12), side: net > 0 ? 'in' : net < 0 ? 'out' : 'even',
    value: v, owed: v === null || needOwed ? null : o ?? 0, equity, needOwed,
    cashOn: equity !== null && equity > 0 ? (net * 12) / equity : null }; // a year of its cash over what you own of it
}

// ---------- the four quadrants ----------
// The letters are the book's: E an employee, S self-employed, B a business that runs without you, I an investor.
export const LN_QUADRANT = [['job', 'E', 'A job'], ['self', 'S', 'Self-employed'], ['business', 'B', 'A business that runs without you'], ['investing', 'I', 'Investments']];
// Each is a month of income. spending is optional: a month of spending, for the share the right side covers.
export function lnQuadrant({ job = null, self = null, business = null, investing = null, spending = null } = {}) {
  const got = { job: lnNum(job), self: lnNum(self), business: lnNum(business), investing: lnNum(investing) };
  const total = lnRound(LN_QUADRANT.reduce((t, [id]) => t + Math.max(0, got[id] ?? 0), 0));
  if (!(total > 0)) return { ready: false };
  const parts = LN_QUADRANT.map(([id, letter, label]) => { const amt = Math.max(0, got[id] ?? 0); return { id, letter, label, amt, share: amt / total }; });
  const without = lnRound(parts[2].amt + parts[3].amt), sp = lnNum(spending); // B and I: it comes in in a month you do not work
  return { ready: true, total, parts, widest: [...parts].sort((a, b) => b.amt - a.amt)[0].id, working: lnRound(parts[0].amt + parts[1].amt), without, withoutShare: without / total,
    spending: sp > 0 ? sp : null, covered: sp > 0 ? without / sp : null };
}

// ---------- the stage: building it, or living on it ----------
// The stock share that goes with each stage. SLAM's own reading of JL Collins, "The Simple Path to Wealth" (all in
// stocks while you are adding; about three quarters in stocks, the rest in bonds and cash, once you live on it), to be
// checked against the book. between: the middle of the two, for a month that neither adds nor takes.
export const LN_STAGE = { building: 1, living: 0.75, between: 0.875 };
// adding, taking: dollars a month into and out of the investments. invested: the pile. stockNow: the share in stocks
// today (0 to 1). The stage is read from the money's direction, not from age.
export function lnStage({ adding = null, taking = null, invested = null, stockNow = null } = {}) {
  const a = lnNum(adding), t = lnNum(taking), inv = lnNum(invested), now = lnNum(stockNow);
  if (a === null && t === null) return { ready: false };
  const net = lnRound((a ?? 0) - (t ?? 0)), stage = net > 0 ? 'building' : net < 0 ? 'living' : 'between', stock = LN_STAGE[stage];
  return { ready: true, adding: a ?? 0, taking: t ?? 0, net, stage, stock, rest: lnRound(1 - stock), invested: inv, stockNow: now,
    gap: now === null ? null : lnRound(now - stock), move: now === null || inv === null ? null : lnRound((stock - now) * inv), // dollars to move into stocks (minus: out of them)
    rate: stage === 'living' && inv > 0 ? (-net * 12) / inv : null }; // the share of the pile taken out in a year
}

// ---------- dreamlining ----------
// buffer: the worksheet multiplies monthly expenses by 1.3 (a 30% cushion) and divides the month by 30 for a day.
// As SLAM recalls the worksheet in Tim Ferriss, "The 4-Hour Workweek"; to be checked against the book.
export const LN_DREAM = { buffer: 1.3, days: 30, months: [6, 12] };
// dreams: [{ name, cost }] one-time costs (empty ones are left out). months: the timeline (6 or 12). monthly: what the
// dreams cost each month once they are running. spending: a month of life as it is. takeHome: optional, for the gap.
export function lnDreamline({ dreams = [], months = null, monthly = null, spending = null, takeHome = null } = {}) {
  const D = dreams.map((d, i) => ({ name: d?.name || `Dream ${i + 1}`, cost: lnNum(d?.cost) })).filter(d => d.cost !== null && d.cost > 0);
  const mo = lnNum(months), each = lnNum(monthly), sp = lnNum(spending), th = lnNum(takeHome);
  const needs = [!D.length && !(each > 0) ? 'a dream with a cost' : null, D.length && !(mo > 0) ? 'a timeline' : null, sp === null ? 'what you spend in a month' : null].filter(Boolean);
  if (needs.length) return { ready: false, needs };
  const rows = D.map(d => ({ ...d, month: lnRound(d.cost / mo) })), oneTime = lnRound(rows.reduce((t, d) => t + d.cost, 0)), dreamMonth = lnRound(rows.reduce((t, d) => t + d.month, 0) + (each ?? 0));
  const life = lnRound(sp * LN_DREAM.buffer), tmi = lnRound(dreamMonth + life);
  return { ready: true, months: mo, rows, oneTime, monthly: each ?? 0, dreamMonth, spending: sp, life, buffer: LN_DREAM.buffer, tmi, tdi: lnRound(tmi / LN_DREAM.days),
    takeHome: th, gap: th === null ? null : lnRound(tmi - th) };
}

// ---------- the value equation ----------
// Four taps, 1 to 5. Up is more: outcome (how much the buyer wants the result), likely (how sure they are they will
// get it), delay (how long until they see it), effort (how much work and giving up it asks of them).
// value = (outcome x likely) / (delay x effort). best: the one tap, one step, that raises it most.
export const LN_VALUE = [['outcome', 'top', 1], ['likely', 'top', 1], ['delay', 'bottom', -1], ['effort', 'bottom', -1]];
export function lnValue(x = {}) {
  const v = Object.fromEntries(LN_VALUE.map(([k]) => [k, lnNum(x[k])]));
  if (LN_VALUE.some(([k]) => v[k] === null || v[k] < 1 || v[k] > 5)) return { ready: false, left: LN_VALUE.filter(([k]) => v[k] === null).length };
  const of = o => (o.outcome * o.likely) / (o.delay * o.effort), value = of(v);
  const steps = LN_VALUE.map(([k, , by]) => { const to = v[k] + by; return to < 1 || to > 5 ? { key: k, to: null, value: null, gain: null } : { key: k, to, value: of({ ...v, [k]: to }), gain: of({ ...v, [k]: to }) / value - 1 }; });
  const open = steps.filter(s => s.to !== null);
  return { ready: true, ...v, top: v.outcome * v.likely, bottom: v.delay * v.effort, value, steps, best: open.length ? [...open].sort((a, b) => b.gain - a.gain)[0] : null };
}

// ---------- a pop-up test of a side business ----------
// sales: money that came in from the test. costs: money spent on it. hours: hours it took. wage: what an hour of your
// main work pays (optional).
export function lnPopup({ sales = null, costs = null, hours = null, wage = null } = {}) {
  const s = lnNum(sales), c = lnNum(costs), hr = lnNum(hours), w = lnNum(wage);
  const needs = [s === null ? 'what came in' : null, hr === null || !(hr > 0) ? 'the hours it took' : null].filter(Boolean);
  if (needs.length) return { ready: false, needs };
  const profit = lnRound(s - (c ?? 0)), perHour = profit / hr;
  return { ready: true, sales: s, costs: c ?? 0, hours: hr, profit, perHour, wage: w > 0 ? w : null, vsWage: w > 0 ? perHour / w : null,
    margin: s > 0 ? profit / s : null, // the share of each sale that is kept
    // the sales the same hours would need for an hour of it to pay what an hour of the main work pays
    salesToMatch: w > 0 ? lnRound((c ?? 0) + w * hr) : null };
}

// ---------- the algebra of wealth ----------
// Four taps, 1 to 5. wealth = focus + (stoicism x time x diversification). The three in the brackets multiply, so the
// lowest of them holds the others back; best: the one tap, one step up, that raises the sum most.
export const LN_ALGEBRA = ['focus', 'stoicism', 'time', 'diversification'];
export function lnAlgebra(x = {}) {
  const v = Object.fromEntries(LN_ALGEBRA.map(k => [k, lnNum(x[k])]));
  if (LN_ALGEBRA.some(k => v[k] === null || v[k] < 1 || v[k] > 5)) return { ready: false, left: LN_ALGEBRA.filter(k => v[k] === null).length };
  const of = o => o.focus + o.stoicism * o.time * o.diversification, score = of(v);
  const steps = LN_ALGEBRA.map(k => (v[k] >= 5 ? { key: k, to: null, gain: null } : { key: k, to: v[k] + 1, gain: of({ ...v, [k]: v[k] + 1 }) - score }));
  const open = steps.filter(s => s.to !== null);
  return { ready: true, ...v, product: v.stoicism * v.time * v.diversification, score, most: 5 + 125, least: 2, steps, best: open.length ? [...open].sort((a, b) => b.gain - a.gain)[0] : null };
}

// ---------- the regret check ----------
// Looking back from 80. skip: how much you would regret never having tried ('none' | 'some' | 'alot', the same three
// words as the regret view in js/math/enough.js). tried: how much you would regret having tried if it went badly.
// undo: can it be undone ('yes' | 'partly' | 'no').
export const LN_REGRET = { none: 0, some: 1, alot: 2 };
export function lnRegret({ skip = null, tried = null, undo = null } = {}) {
  const a = LN_REGRET[skip], b = LN_REGRET[tried];
  if (a === undefined || b === undefined) return { ready: false, left: (a === undefined ? 1 : 0) + (b === undefined ? 1 : 0) };
  return { ready: true, skip, tried, undo: ['yes', 'partly', 'no'].includes(undo) ? undo : null, skipScore: a, triedScore: b, lean: a > b ? 'try' : a < b ? 'skip' : 'even', by: Math.abs(a - b) };
}

// ---------- the price tag in FI days ----------
// Life energy (Vicki Robin and Joe Dominguez, "Your Money or Your Life") prices a thing in hours of work. This prices
// it in days of the plan's own FI date (M53 through fiMoveOf, M9Z; one engine): the price is paid today out of what is
// invested, and the date is worked out again. back: the money is put in today where it was taken out (looking back at
// something bought: what the same money would do if it were invested now). m is metrics().
// Returns { days (whole days the date moves; later when buying, sooner with back), later, before, after (months) },
// or null without an FI date or a price.
export function lnPriceFi(m, price, { from = new Date(), back = false } = {}) {
  const p = lnNum(price);
  if (p === null || !(p > 0)) return null;
  const r = fiMoveOf(m, { once: back ? -p : p }, { from });
  if (r == null || r.never || r.fineDays == null) return null;
  // rate, monthly, wait: what that date is worked out with, for Show the math. wait: the months before the plan starts
  // investing (heavy debt, then the emergency fund, M79); a hand sum that leaves them out lands a day or two apart.
  const w = m.investing.before, wait = w?.months > 0 ? { months: w.months, debt: (w.heavyMonths ?? 0) > 0, fund: (w.heavyMonths ?? 0) < w.months } : null;
  return { days: Math.abs(r.fineDays), later: r.fineDays > 0, before: r.before, after: r.after, rate: m.inputs.realReturn, monthly: m.investing.monthly, wait };
}
