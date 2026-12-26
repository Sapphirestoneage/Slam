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
  const comesIn = b ?? 0, out = (p ?? 0) + (c ?? 0), net = lnRound(comesIn - out), equity = v === null ? null : lnRound(v - (o ?? 0));
  return { ready: true, in: comesIn, payment: p ?? 0, costs: c ?? 0, out, net, year: lnRound(net * 12), side: net > 0 ? 'in' : net < 0 ? 'out' : 'even',
    value: v, owed: v === null ? null : o ?? 0, equity,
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
