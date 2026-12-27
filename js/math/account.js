// SPDX-License-Identifier: AGPL-3.0-only
// The account of the public site (SLAM-LADDER-1, Run 6): what its four screens show, worked out from the one plan
// (the household file, js/records.js). Almost nothing here is new math: the numbers are the plan's own (js/math/
// metrics.js), the goals are the order of operations (js/math/foo.js), and each ratio carries the line that says how it
// was worked out and what it still needs. Pure: no DOM, no storage. The page is js/site/account.js.
import { metrics } from './metrics.js';
import { foo } from './foo.js';
import { factsOf } from './scorecard.js';
import { qcMonthlyOf } from './quick.js';
import { askMatch } from './ask.js';
import { tagsOf, signalsOf, CONF } from '../profile.js';
import { STEP_NAMES } from '../registry/foo.js';
import { RULES, bigEMonthsOf } from '../registry/assumptions.js';
import { ripplePace } from './ripple.js';
import { realWageOf } from '../solo.js';

// ---- the numbers of the plan, and the taps that fill them ----
// An ask is one thing the account can ask for by taps. key: the plan number it writes (js/profile.js). tool: the tool
// of the public site that answers it instead (data/site/tools.json).
export const ASKS = {
  takeHome: { key: 'takeHome', label: 'What lands in your account in a month', picks: [3000, 4000, 5000, 6500, 8000, 10000], help: 'After taxes. A rough number is fine.' },
  spending: { key: 'gut', label: 'What you spend in a month', picks: [2000, 3000, 4000, 5000, 6500], help: 'Everything, in a normal month.' },
  cash: { key: 'savings', label: 'Cash in checking and savings', picks: [0, 1000, 5000, 10000, 20000, 40000] },
  invested: { key: 'invested', label: 'What you have invested', picks: [0, 10000, 50000, 100000, 250000, 500000], help: '401(k), IRA and any other investments, added up.' },
  debt: { key: 'debt:Credit card', label: 'Credit card debt', picks: [0, 1000, 3000, 5000, 10000, 20000], help: 'Tap $0 when there is none.' },
  age: { age: true, label: 'Your age', options: [22, 25, 30, 35, 40, 45, 50, 55, 60] },
  housing: { tool: 'rent', label: 'Your rent or mortgage' },
  budget: { tool: 'freespend', label: 'Your bills and saving in a month' },
};
export const NUMBER_NAMES = { takeHome: 'Take-home pay a month', gut: 'Spending a month', checking: 'Checking', savings: 'Cash savings', invested: 'Invested', 'debt:Credit card': 'Credit card debt', 'debt:Student loan': 'Student loans', 'debt:Personal loan': 'Other debts' };
// The plan's words for what a number still needs, as asks.
const NEED = { 'take-home': ['takeHome'], spending: ['spending'], 'monthly surplus': ['takeHome', 'spending'], cash: ['cash'], invested: ['invested'], age: ['age'], 'rent or mortgage': ['housing'], 'an account or a debt': ['cash'], 'FI number': ['spending'] };
const asksOf = needs => [...new Set((needs || []).flatMap(n => NEED[n] || []))];
const leastSure = confs => confs.filter(Boolean).sort((a, b) => CONF.indexOf(a) - CONF.indexOf(b))[0] ?? null;

// The numbers on file, for the dashboard: [{ key, name, value, conf, source, at }]
export const numbersOf = doc => Object.entries(tagsOf(doc)).map(([key, t]) => ({ key, name: NUMBER_NAMES[key] ?? key, ...t }));

// ---- My numbers: the ratio registry ----
// Each ratio: { id, name, unit ('pct' | 'months' | 'money'), value (null while locked), math (the line that shows the
// work), range (the usual yardstick in plain words), where ('in' | 'out' | null: no red, no verdict), needs: [ask ids],
// conf }. `boxes` are the answers the tools keep with the plan (settings.start), read for the two ratios the plan
// itself cannot work out from five numbers.
export const RATIOS = ['savingsRate', 'savingsRateMatch', 'housing', 'dti', 'cushion', 'ruleOf5', 'netWorth', 'fiShare', 'freeSpend'];
export function ratiosOf(doc, ref, { now = new Date() } = {}) {
  const F = factsOf(doc, ref, { now }), m = F.m, x = F.x, T = tagsOf(doc), boxes = doc.settings?.start || {};
  const c = (...keys) => leastSure(keys.map(k => T[k]?.conf)), pc = v => `${Math.round(v * 1000) / 10}%`, usd = v => `$${Math.round(v).toLocaleString('en-US')}`;
  const out = [];
  const have = a => (ASKS[a]?.key ? !!T[ASKS[a].key] : a === 'age' ? F.x.age > 0 : false); // an answer already in is not asked for again
  const add = (id, name, unit, value, math, range, where, needs, conf) => out.push({ id, name, unit, value: value ?? null, math: value == null ? null : math, range, where: value == null ? null : where, needs: value == null ? [...new Set(needs)].filter(n => !have(n)) : [], conf: value == null ? null : conf });
  // The match: the job row's own, else the answer of the match tool (401k-match.html keeps its three taps with the plan).
  const [mp, mc] = String(boxes.match_plan ?? '').split('x').map(Number), tool = askMatch({ grossYear: boxes.match_grossYear, mine: boxes.match_mine, matchPct: mp || null, capPct: mc || null }, ref);
  const sr = m.savingsRate.value, match = m.matchMonthly?.value ?? (tool.ready ? tool.got / 12 : 0), take = x.takeHome;
  add('savingsRate', 'Savings rate', 'pct', sr, m.savingsRate.text, `${pc(RULES.scoreSaveFull)} or more is the saving part of the 50/30/20 budget. Any number above zero is moving forward.`, sr >= RULES.scoreSaveFull ? 'in' : 'out', asksOf(m.savingsRate.needs), c('takeHome', 'gut'));
  const srm = sr != null && take > 0 && match > 0 ? (sr * take + match) / (take + match) : null;
  add('savingsRateMatch', 'Savings rate, with your employer\'s match', 'pct', srm, srm == null ? null : `(${usd(sr * take)} you keep + ${usd(match)} match) divided by (${usd(take)} take-home + ${usd(match)} match) = ${pc(srm)}.`, 'The match is part of your pay. Counting it shows the full pace.', null, sr == null ? asksOf(m.savingsRate.needs) : ['match'], c('takeHome', 'gut'));
  const rent = m.housingPct.value != null ? null : boxes.rent_rent ?? boxes.score_housing ?? null, hs = m.housingPct.value ?? (rent != null && take > 0 ? rent / take : null);
  add('housing', 'Housing, as a share of take-home', 'pct', hs, m.housingPct.value != null ? m.housingPct.text : `${usd(rent ?? 0)} of housing divided by ${usd(take ?? 0)} take-home = ${pc(hs ?? 0)}.`, `${pc(RULES.housingLine)} or less leaves room for everything else.`, hs <= RULES.housingLine ? 'in' : 'out', [...(take > 0 ? [] : ['takeHome']), 'housing'], c('takeHome'));
  const debtsKnown = x.debts.length > 0 || Object.keys(T).some(k => k.startsWith('debt:')), dti = debtsKnown || F.payments != null ? F.dti ?? (take > 0 ? 0 : null) : null;
  add('dti', 'Debt payments, as a share of pay before taxes', 'pct', dti, `${usd(F.payments ?? 0)} of debt payments a month divided by ${usd(F.gross ?? 0)} of pay before taxes = ${pc(dti ?? 0)}.`, `Lenders look for ${pc(RULES.lenderBack)} or less.`, dti <= RULES.lenderBack ? 'in' : 'out', [...(take > 0 ? [] : ['takeHome']), ...(debtsKnown ? [] : ['debt'])], c('takeHome', 'debt:Credit card'));
  const months = m.runwayMonths.value;
  add('cushion', 'Months of cushion', 'months', months, m.runwayMonths.text, 'Three months covers most surprises. Your own target is the Rule of 5, below.', months >= RULES.peerCushionMonths ? 'in' : 'out', asksOf(m.runwayMonths.needs), c('savings', 'checking', 'gut'));
  const age = x.age, target = age > 0 ? bigEMonthsOf(age) : null, r5 = months != null && target ? months / target : null;
  add('ruleOf5', 'Emergency fund, against the Rule of 5', 'pct', r5, r5 == null ? null : `Age ${age} divided by 5 = ${target} months. You have ${Math.round(months * 10) / 10} months, which is ${pc(r5)} of it.`, 'The Rule of 5: your age divided by 5 is the number of months to hold. 100% is full.', r5 >= 1 ? 'in' : 'out', [...asksOf(m.runwayMonths.needs), ...(age > 0 ? [] : ['age'])], c('savings', 'checking', 'gut'));
  add('netWorth', 'Net worth', 'money', m.netWorth.value, m.netWorth.text, 'There is no right number. The direction over time is what counts.', null, asksOf(m.netWorth.needs), leastSure(Object.values(T).map(t => t.conf)));
  const fiN = m.fiNumber.value, inv = T.invested ? x.invested ?? 0 : null, fs = fiN > 0 && inv != null ? inv / fiN : null;
  add('fiShare', 'How far to work being a choice', 'pct', fs, fs == null ? null : `${m.fiNumber.text} ${usd(inv)} invested is ${pc(fs)} of it.`, 'Every point here is a share of your future spending already covered.', null, [...asksOf(m.fiNumber.needs), ...(inv == null ? ['invested'] : [])], c('invested', 'gut'));
  const bills = boxes.freespend_bills ?? null, saving = boxes.freespend_saving ?? null, free = take > 0 && bills != null && saving != null ? take - bills - saving : null, fshare = free != null ? free / take : null;
  add('freeSpend', 'Free to spend, with no guilt', 'money', free, free == null ? null : `${usd(take)} take-home minus ${usd(bills)} of bills minus ${usd(saving)} of saving = ${usd(free)} a month, ${pc(fshare)} of take-home.`, `${pc(RULES.freeSpendLow)} to ${pc(RULES.freeSpendHigh)} of take-home is the usual range.`, fshare >= RULES.freeSpendLow && fshare <= RULES.freeSpendHigh ? 'in' : 'out', [...(take > 0 ? [] : ['takeHome']), 'budget'], c('takeHome'));
  return out;
}
// "2 more answers to unlock this": the asks a locked ratio still needs, without the ones that cannot be asked here.
export const lockLine = r => (r.value != null ? null : r.needs.includes('match') ? 'One tool unlocks this: the 401(k) match check.' : `${r.needs.length} more ${r.needs.length === 1 ? 'answer' : 'answers'} to unlock this`);
// The ratios that opened since the list the page last saw. seen: [ids]. Returns the ids that are new.
export const newlyOpen = (ratios, seen = []) => ratios.filter(r => r.value != null && !seen.includes(r.id)).map(r => r.id);

// ---- My path: the goal chain ----
// The steps of SLAM's order of operations that the path shows, and the tool of the public site that works on each.
export const PATH = [['1', 'efund'], ['2', 'match'], ['3', 'payoff'], ['4', 'efund'], ['5', 'roth'], ['6', 'growth'], ['7', 'jobloss'], ['9', 'fire']];
// A tool's goal (data/site/tools.json) is one of these steps.
export const GOAL_STEP = { starter: '1', match: '2', debt: '3', fund: '4', invest: '5', coast: '6', fire: '9' };
// Why a step is not open yet, in plain words (the plan's own notes name eras a new person has not met).
const LOCK_WORDS = { 4: 'Opens once the high-interest debt is gone. The target is the Rule of 5: your age divided by 5, in months of spending.', 7: 'Opens when what you have invested can grow to cover retirement with nothing more added.' };
// site: the account's own notes kept with the plan (settings.site): { skip: { stepId: true }, goal: stepId }.
// Returns { goals: [{ id, name, sub, get, status, progress, left, date, why, tool }], current, done, of }.
// status: 'Done' | 'Skipped' | 'Now' | 'Next' | 'Locked'. A skipped step counts as passed, so the next one opens.
export function pathOf(doc, ref, { now = new Date() } = {}) {
  const site = doc.settings?.site || {}, skip = site.skip || {};
  let F = null; try { F = foo(doc, ref, { now }); } catch { F = null; }
  const hasNumbers = Object.keys(tagsOf(doc)).length > 0, boxes = doc.settings?.start || {}, debtSaid = Object.keys(tagsOf(doc)).some(k => k.startsWith('debt:')) || boxes.payoff_balance != null;
  const goals = PATH.map(([id, tool]) => { const s = F?.steps.find(x => x.id === id) || {}, N = STEP_NAMES[id];
    const base = !hasNumbers ? 'Next' : s.done ? 'Done' : s.locked ? 'Locked' : 'Next';
    // Done only because nothing was ever said about it (no match answered, no debt entered): the path says so and offers the check.
    const assumed = base === 'Done' && !skip[id] && ((id === '2' && boxes.match_plan == null) || (id === '3' && !debtSaid));
    return { assumed, id, name: N.headline, sub: `${N.name}: ${N.specifics}`, get: N.get, status: skip[id] ? 'Skipped' : base, progress: !hasNumbers ? 0 : s.done ? 1 : Math.max(0, Math.min(1, s.progress ?? 0)), left: hasNumbers && s.left > 0 ? s.left : null, date: hasNumbers ? s.date ?? null : null, why: LOCK_WORDS[id] ?? 'Opens when the steps before it are done.', tool }; });
  const open = goals.filter(g => g.status === 'Next'), pinned = open.find(g => g.id === site.goal), current = pinned ?? open[0] ?? null;
  if (current) current.status = 'Now';
  return { goals, current, done: goals.filter(g => (g.status === 'Done' && !g.assumed) || g.status === 'Skipped').length, of: goals.length };
}
// A goal with no progress for this long, or a big milestone, is a moment to offer a human (Run 7). progressLog:
// [{ at (ISO), id, progress }], one entry a visit. Returns { kind: 'stalled' | 'milestone', goal } or null.
export function inviteOf(path, progressLog = [], { now = new Date(), days = RULES.stallDays } = {}) {
  const g = path.current; if (!g) return path.done === path.of ? { kind: 'milestone', goal: null } : null;
  const mine = progressLog.filter(e => e.id === g.id).sort((a, b) => (a.at < b.at ? -1 : 1));
  const first = mine.find(e => Math.abs(e.progress - g.progress) < 0.005);
  if (first && mine.length && (now - new Date(first.at)) / 86400000 >= days && g.progress < 1) return { kind: 'stalled', goal: g };
  const last = mine.at(-1), justDone = path.goals.find(x => x.status === 'Done' && progressLog.some(e => e.id === x.id && e.progress < 1) && !progressLog.some(e => e.id === x.id && e.progress >= 1));
  return justDone ? { kind: 'milestone', goal: justDone } : last && g.progress >= 0.5 && last.progress < 0.5 ? { kind: 'milestone', goal: g } : null;
}

// ---- Home: one next step, the week-one win, and what changed ----
// The one next step: the first number still missing while the plan is thin, then the goal of now.
export function nextStepOf(doc, ref, { now = new Date() } = {}) {
  const T = tagsOf(doc), missing = ['takeHome', 'spending', 'cash'].find(a => !T[ASKS[a].key]);
  if (missing) return { kind: 'ask', ask: missing, line: `Add one number: ${ASKS[missing].label.toLowerCase()}.` };
  const g = pathOf(doc, ref, { now }).current;
  return g ? { kind: 'goal', goal: g, line: `${g.name}.`, tool: g.tool } : { kind: 'done', line: 'Every step of your path is done. Keep it steady.' };
}
// Week one: one small win that can be finished in a minute. since: the day the account was made (YYYY-MM-DD).
export function quickWinOf(doc, ref, { since = null, now = new Date() } = {}) {
  const days = since ? Math.floor((now - new Date(since)) / 86400000) : 0, T = tagsOf(doc), have = ['takeHome', 'gut', 'savings'].filter(k => T[k]).length;
  if (days > RULES.quickWinDays) return null;
  const months = have === 3 ? metrics(doc, ref, { now }).runwayMonths.value : null;
  return { daysLeft: Math.max(0, RULES.quickWinDays - days), have, of: 3, done: have === 3, line: have === 3 ? `Done. You know your cushion: ${Math.round((months ?? 0) * 10) / 10} months.` : 'Your first win: three numbers, and you know how many months your cash covers.', asks: ['takeHome', 'spending', 'cash'].filter(a => !T[ASKS[a].key]) };
}
// A snapshot of the numbers that matter, kept at each visit, and what moved since the last one.
export function snapshotOf(doc, ref, { now = new Date() } = {}) {
  const m = metrics(doc, ref, { now }), P = pathOf(doc, ref, { now });
  const ds = m.inputs.debts || [], debt = ds.length ? ds.reduce((t, d) => t + (d.balance ?? 0), 0) : null; // for the progress card (js/math/coaching.js)
  return { at: now.toISOString(), netWorth: m.netWorth.value, cushion: m.runwayMonths.value, savingsRate: m.savingsRate.value, debt, steps: P.done, numbers: Object.keys(tagsOf(doc)).length };
}
export function changesOf(before, after) {
  if (!before || !after) return [];
  const out = [], day = before.at.slice(0, 10), moved = (k, eps) => before[k] != null && after[k] != null && Math.abs(after[k] - before[k]) >= eps;
  const dir = d => (d > 0 ? 'up' : 'down'), usd = v => `$${Math.abs(Math.round(v)).toLocaleString('en-US')}`;
  if (moved('netWorth', 1)) out.push(`Net worth is ${dir(after.netWorth - before.netWorth)} ${usd(after.netWorth - before.netWorth)}.`);
  if (moved('cushion', 0.1)) out.push(`Your cushion is ${dir(after.cushion - before.cushion)} ${Math.abs(Math.round((after.cushion - before.cushion) * 10) / 10)} months.`);
  if (moved('savingsRate', 0.005)) out.push(`Your savings rate is ${dir(after.savingsRate - before.savingsRate)} ${Math.abs(Math.round((after.savingsRate - before.savingsRate) * 1000) / 10)} points.`);
  if (after.steps > before.steps) out.push(`${after.steps - before.steps} more ${after.steps - before.steps === 1 ? 'step' : 'steps'} of your path done.`);
  if (after.numbers > before.numbers) out.push(`${after.numbers - before.numbers} more ${after.numbers - before.numbers === 1 ? 'number' : 'numbers'} on file.`);
  return out.length ? [`Since ${day}:`, ...out] : [];
}

// ---- Wrapped ----
// Six to ten cards. Each: { id, title, big, line, share }. `share` is what the shareable summary says for that card:
// never a dollar amount. A card with nothing behind it asks for the one thing that would fill it.
export function wrappedOf(doc, ref, { now = new Date() } = {}) {
  const S = signalsOf(doc), T = tagsOf(doc), R = Object.fromEntries(ratiosOf(doc, ref, { now }).map(r => [r.id, r])), P = pathOf(doc, ref, { now });
  const pc = v => `${Math.round(v * 100)}%`, one = v => Math.round(v * 10) / 10, n = Object.keys(T).length, exact = Object.values(T).filter(t => t.conf === 'Exact').length;
  const cards = [
    S.personality ? { id: 'type', title: 'Your money type', big: S.personality.title, line: 'How you are wired around money.', share: `Money type: ${S.personality.title}` } : { id: 'type', title: 'Your money type', big: 'Not found yet', line: 'Eight taps find it.', ask: 'money-personality.html' },
    S.firetype ? { id: 'fire', title: 'Your FIRE type', big: `${S.firetype.title}${S.firetype.code ? ` · ${S.firetype.code}` : ''}`, line: 'Where you are headed, and your address on the way.', share: `FIRE type: ${S.firetype.title}` } : { id: 'fire', title: 'Your FIRE type', big: 'Not found yet', line: 'Ten taps find it.', ask: 'what-kind-of-fire.html' },
    { id: 'numbers', title: 'Numbers you know', big: `${n}`, line: n ? `${exact} of them exact. Every number you know is one less thing to wonder about.` : 'Add your first number on Home.', share: `${n} money numbers on file` },
    R.savingsRate.value != null ? { id: 'rate', title: 'Your savings rate', big: pc(R.savingsRate.value), line: 'Of every dollar that came in, this much stayed yours.', share: `Savings rate: ${pc(R.savingsRate.value)}` } : null,
    R.cushion.value != null ? { id: 'cushion', title: 'Your cushion', big: `${one(R.cushion.value)} months`, line: R.ruleOf5.value != null ? `That is ${pc(R.ruleOf5.value)} of your Rule of 5 target.` : 'How long you could go with no pay.', share: `Cushion: ${one(R.cushion.value)} months` } : null,
    R.fiShare.value != null ? { id: 'fi', title: 'On the way to work being a choice', big: pc(R.fiShare.value), line: 'This share of your future spending is already covered.', share: `${pc(R.fiShare.value)} of the way to financial independence` } : null,
    R.netWorth.value != null ? { id: 'worth', title: 'Your net worth', big: `$${Math.round(R.netWorth.value).toLocaleString('en-US')}`, line: 'What you own minus what you owe. Only you see this one.', share: null } : null,
    { id: 'path', title: 'Your path', big: `${P.done} of ${P.of} steps`, line: P.current ? `Now: ${P.current.name.toLowerCase()}.` : 'Every step is done.', share: `${P.done} of ${P.of} steps of my money path done` },
    P.current && P.current.progress > 0 ? { id: 'goal', title: 'Your goal right now', big: pc(P.current.progress), line: `${P.current.name}. ${P.current.date ? `On pace for ${P.current.date}.` : ''}`.trim(), share: `Current goal: ${pc(P.current.progress)} done` } : null,
    { id: 'next', title: 'One move for the next stretch', big: P.current ? P.current.name : 'Keep it steady', line: P.current ? P.current.get : 'The plan is working. Check in once a month.', share: null, human: true },
  ].filter(Boolean);
  return { cards, summary: ['My money year, wrapped:', ...cards.map(c => c.share).filter(Boolean)] };
}

// ---- Life plan: the path and a bucket list on one timeline ----
export const BUCKET = [['trip', 'A big trip', 5000], ['wedding', 'A wedding', 30000], ['home', 'A down payment', 60000], ['car', 'A car', 25000], ['sabbatical', 'A year off', 50000], ['school', 'Going back to school', 40000], ['kid', 'A child\'s first year', 20000], ['business', 'Starting a business', 25000]];
export const CHAPTER_YEARS = 10;
// What a one-time cost at a given age does to the day work becomes a choice: the days it adds. The cost is taken out
// of the investments in the year it happens; both paths then grow the same way until they reach the number.
export function costInDays({ cost, atAge }, { age, invested, monthly, need, r }) {
  if (!(cost > 0) || !(age > 0) || !(need > 0) || !(monthly > 0 || invested > 0)) return null;
  const rm = qcMonthlyOf(r), at = Math.max(0, Math.round((atAge - age) * 12));
  const months = spend => { let b = invested, n = 0; while (b < need && n < RULES.maxMonths) { b = b * (1 + rm) + monthly; n += 1; if (n === at) b -= spend; } return b >= need ? n : null; };
  const base = months(0), withIt = months(cost);
  return base == null || withIt == null ? null : Math.round((withIt - base) * 30.44);
}
// The timeline. bucket: [{ id, atAge, cost? }] (settings.site.bucket). Returns { ready, age, chapters: [{ from, to,
// items: [{ kind: 'goal' | 'bucket', name, atAge, cost, days }] }], base: the inputs of costInDays, totalDays }.
export function lifePlanOf(doc, ref, { now = new Date() } = {}) {
  const m = metrics(doc, ref, { now }), x = m.inputs, age = x.age;
  if (!(age > 0)) return { ready: false, needs: ['age'] };
  const base = { age, invested: x.invested ?? 0, monthly: Math.max(0, m.surplus.value ?? 0), need: m.fiNumber.value ?? 0, r: x.realReturn }, year = now.getFullYear();
  const goals = pathOf(doc, ref, { now }).goals.filter(g => g.date && g.status !== 'Done' && g.status !== 'Skipped').map(g => ({ kind: 'goal', id: g.id, name: g.name, atAge: age + (Number(g.date.slice(0, 4)) - year) + (Number(g.date.slice(5, 7)) - 1 - now.getMonth()) / 12, cost: null, days: null }));
  const bucket = (doc.settings?.site?.bucket || []).map(b => { const B = BUCKET.find(k => k[0] === b.id); if (!B) return null; const cost = b.cost ?? B[2]; return { kind: 'bucket', id: b.id, name: B[1], atAge: b.atAge, cost, days: costInDays({ cost, atAge: b.atAge }, base) }; }).filter(Boolean);
  const all = [...goals, ...bucket].sort((a, b) => a.atAge - b.atAge), last = Math.max(age + CHAPTER_YEARS, ...all.map(i => i.atAge));
  const chapters = [];
  for (let from = Math.floor(age / CHAPTER_YEARS) * CHAPTER_YEARS; from <= last; from += CHAPTER_YEARS) chapters.push({ from: Math.max(from, Math.floor(age)), to: from + CHAPTER_YEARS, items: all.filter(i => i.atAge >= from && i.atAge < from + CHAPTER_YEARS) });
  return { ready: true, age, chapters, base, totalDays: bucket.reduce((s, b) => s + (b.days ?? 0), 0) };
}
// Moving a bucket item by a number of years: the cost, and the days closer (negative) or further (positive) than now.
export function moveOf(item, years, base) {
  const was = costInDays(item, base), now = costInDays({ ...item, atAge: item.atAge + years }, base);
  return { atAge: item.atAge + years, cost: item.cost, days: was == null || now == null ? null : now - was };
}

// ---- Payday check-in ----
// Three taps on payday: did the usual pay land, how much goes to the goal of now, done. Returns the note to keep.
export const PAYDAY = { pay: [['The usual', 'same'], ['More than usual', 'more'], ['Less than usual', 'less']], share: [0.05, 0.1, 0.2] };
export function paydayOf(doc, ref, { pay = 'same', share = null, now = new Date() } = {}) {
  const take = tagsOf(doc).takeHome?.value ?? null, g = pathOf(doc, ref, { now }).current;
  const amount = take != null && share != null ? Math.round(take / 2 * share / 5) * 5 : null; // half a month of pay is one payday
  return { at: now.toISOString().slice(0, 10), pay, goal: g?.id ?? null, goalName: g?.name ?? null, amount, line: amount && g ? `Move $${amount.toLocaleString('en-US')} to: ${g.name.toLowerCase()}.` : g ? `This payday's job: ${g.name.toLowerCase()}.` : 'Nothing to move. Enjoy it.' };
}
// The monthly money date as a calendar file (no server, no email needed): the first given day of each month.
export function moneyDateIcs({ day = 1, start = new Date(), url = '' } = {}) {
  const d = new Date(Date.UTC(start.getFullYear(), start.getMonth() + (start.getDate() >= day ? 1 : 0), day)), s = d.toISOString().slice(0, 10).replace(/-/g, '');
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Stress Less About Money//Money date//EN', 'BEGIN:VEVENT', `UID:money-date-${s}@stresslessaboutmoney.com`, `DTSTAMP:${s}T090000Z`, `DTSTART;VALUE=DATE:${s}`, `RRULE:FREQ=MONTHLY;BYMONTHDAY=${day}`, 'SUMMARY:Money date', `DESCRIPTION:Fifteen minutes. Open your path and check one number. ${url}`, 'BEGIN:VALARM', 'TRIGGER:-PT0M', 'ACTION:DISPLAY', 'DESCRIPTION:Money date', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
}

// ---- Who is asking (NEXTQ-1): the person behind a tool's next questions ----
// What the plan has on file that a next question can use: age, the age work stops (the plan's own, else 65), pay,
// spending, cash, investments, debt, the real hourly wage (the wage tool's boxes when they are filled, else take-home
// over a usual month of hours), and the goal of now with what is left for it each month. null where nothing is on file.
export function whoOf(doc, ref, { now = new Date() } = {}) {
  const T = tagsOf(doc), v = k => T[k]?.value ?? null, boxes = doc.settings?.start || {};
  let x = {}; try { x = metrics(doc, ref, { now }).inputs; } catch { x = {}; }
  const takeHome = v('takeHome'), spending = v('gut'), cash = v('checking') == null && v('savings') == null ? null : (v('checking') ?? 0) + (v('savings') ?? 0);
  const debts = Object.keys(T).filter(k => k.startsWith('debt:')), spare = takeHome != null && spending != null ? takeHome - spending : null;
  const wage = realWageOf({ takeHome, hoursWeek: boxes.wage_hoursWeek, commuteWeek: boxes.wage_commuteWeek ?? 0, costs: boxes.wage_costs ?? 0 });
  let g = null; try { g = debts.length || takeHome != null || cash != null ? pathOf(doc, ref, { now }).current : null; } catch { g = null; }
  return { age: x.age ?? null, retireAge: x.retireAge ?? ref.defaults.retireAge, takeHome, spending, spare, cash, invested: v('invested'), debt: debts.length ? debts.reduce((t, k) => t + T[k].value, 0) : null,
    hourly: wage.ready ? wage.real : takeHome > 0 ? takeHome / ref.hoursPerMonthFallback : null, hourlyFrom: wage.ready ? 'wage' : takeHome > 0 ? 'usual' : null,
    goal: g ? { id: g.id, name: g.name, left: g.left ?? null, monthly: spare > 0 ? spare : null } : null, pace: ripplePace(ref) };
}
