// SPDX-License-Identifier: AGPL-3.0-only
// "Am I on track to retire?", the guided calculator (SLAM-TOOLS-1, Part B). One screen at a time, all taps; a number
// is typed only when the person chooses to. The seven screens: the starting point, the rest filled in so the plan
// holds, the chart, make it real, find the leak, this or that, and the plan they land on.
// Every number comes from js/math/retireplan.js (with tests). This file shows what it returns and keeps the answers
// with the page (settings.start.rg), like every other tool: on this device for a guest, in the account when signed in.
// A value nobody has touched is a Guess and shows grey. A tapped amount is Close. A typed amount is Exact.
import { boot, h, btn, chip, money, numBox } from './shell.js';
import { onFile } from '../journey.js';
import { offer } from '../profile.js';
import { chartEl } from '../site/chart.js';
import { readValues, shareUrl } from '../site/share.js';
import { track, refOf } from '../site/track.js';
import { TRUST_LINE } from '../trust.js';
import { RP_RULES, RP_FILINGS, RP_SPEND_RANGES, rpSpendOf, rpLimits, rpRoth, rpRun, rpFill, rpChange, rpBase, rpLeak, rpLevers, rpChoice } from '../math/retireplan.js';

const ID = 'retire', STEPS = 7;
const $ = id => document.getElementById(id);
const big = v => money(Math.round(v)), near = (v, to) => money(Math.round(v / to) * to), pct = (v, d = 1) => `${+(v * 100).toFixed(d)}%`;
const yearsWords = n => `${n} ${n === 1 ? 'year' : 'years'}`;
const CREDIT = 'the 4% rule comes from William Bengen\'s 1994 study and the Trinity Study; it is a planning line, not a promise. The growth chart is inspired by Personal Finance Club. The limits are the IRS limits for 2027.';
const ui = { open: null, info: false, share: false, withNumbers: false, note: '', own: false, goal: false, typical: false };
const TYPICAL = 'The grey amount is the typical amount for your age among people who have retirement accounts (Federal Reserve survey of family finances, 2025). People with no account are not counted.';
let shared = readValues(globalThis.location?.search); // a shared plan: shown, kept only once something is changed

// The rows of "make it real": what each value is called, its amounts to tap, and how its box reads.
const ROWS = [
  { key: 'age', label: 'Your age', picks: [22, 25, 30, 35, 40, 45, 50, 55, 60], unit: 'years', plain: true, show: v => String(v) },
  { key: 'invested', label: 'What you have invested today', picks: [0, 10000, 50000, 100000, 250000, 500000], show: big, help: '401(k), IRA and any other investments, added up.' },
  { key: 'monthly', label: 'What you put in each month', picks: [0, 200, 500, 1000, 1500, 2500], show: v => `${big(v)} a month`, help: 'Your part and any match from work.' },
  { key: 'retireAge', label: 'The age you stop working', picks: [55, 60, 62, 65, 67, 70], unit: 'years', plain: true, show: v => String(v) },
  { key: 'spendYear', label: 'What you want to spend a year once you stop', picks: [40000, 60000, 80000, 100000, 120000], show: v => `${near(v, 100)} a year`, help: 'In today\'s dollars.' },
  { key: 'r', label: 'Growth a year, after inflation', picks: [0.05, 0.06, 0.07, 0.08], unit: '%', scale: 100, show: v => pct(v) },
  { key: 'wr', label: 'The share you take out a year', picks: [0.03, 0.035, 0.04, 0.045], unit: '%', scale: 100, show: v => pct(v), help: 'The 4% rule: take out 4% of the balance in the first year.' },
  { key: 'fee', label: 'Fees a year, if you know them', picks: [0, 0.0025, 0.005, 0.01], unit: '%', scale: 100, show: v => (v ? pct(v, 2) : 'None entered'), optional: true },
];
const OK = { age: v => v >= 16 && v <= 100, retireAge: v => v >= 16 && v <= 100, r: v => v >= 0 && v <= 0.15, wr: v => v > 0 && v <= 0.1, fee: v => v >= 0 && v <= 0.05 };
const fits = (key, v) => v != null && Number.isFinite(v) && v >= 0 && (OK[key] ? OK[key](v) : true);

function draw(api) {
  const S = { ...(shared ? fromShared(shared, api.ref) : api.mine().rg) };
  const mem0 = api.mine(), ageOnFile = mem0.retire_age ?? Object.entries(mem0).find(([k, v]) => /_age$/.test(k) && typeof v === 'number')?.[1] ?? null;
  const L = rpLimits(api.ref, S.plan?.age ?? ageOnFile), filing = RP_FILINGS.includes(S.filing) ? S.filing : S.filing == null && RP_FILINGS.includes(mem0.roth_filing) ? mem0.roth_filing : null;
  const keep = patch => { const next = { ...S, ...patch }; shared = null; api.remember({ rg: next }); };
  const go = (step, patch = {}) => { ui.open = null; ui.info = false; keep({ step, ...patch }); api.render(); const m = $('main'); m.focus({ preventScroll: true }); globalThis.scrollTo?.(0, 0); };
  const step = S.plan ? Math.min(STEPS, Math.max(2, S.step || 2)) : 1, P = S.plan, R = P ? rpRun(P) : null;
  const tagOf = key => (S.guess?.[key] ? 'Guess' : S.conf?.[key] ?? null);
  const tag = t => (t ? h(`span.st-tag${t === 'Exact' ? '.yours' : t === 'Close' ? '.rg-close' : ''}`, {}, t) : null);
  const head = (title, line) => h('div.st-card.hero', {}, h('div.st-eyebrow', {}, `Step ${step} of ${STEPS}`), h('h1', {}, title), line ? h('p', { style: { marginBottom: 0 } }, line) : null);
  const nav = (...kids) => h('div.st-row.rg-nav', {}, step > 1 ? btn('Back', () => go(step === 2 ? 1 : step - 1, step === 2 ? { plan: null } : {}), 'slim') : null, ...kids);

  // ---- the words of an answer, a gap and a lever (numbers from rpRun, rpLevers, rpChoice) ----
  const answer = r => (r.years === 0 ? `You have ${big(r.at)} today, enough for ${near(r.supports, 100)} a year.` : `At this pace you reach ${big(r.at)} by ${r.retireAge}, enough for ${near(r.supports, 100)} a year.`);
  const late = n => (n == null ? 'the goal is not reached by 100' : n > 0 ? `${yearsWords(n)} later than planned` : n < 0 ? `${yearsWords(-n)} sooner than planned` : 'on time');
  const gapWords = r => (r.closed && r.gapYear > -RP_RULES.roundSpend ? 'No gap. The plan holds.' : r.closed ? `No gap. There is room for ${near(-r.gapYear, 100)} more a year.` : `Gap: ${near(r.gapYear, 100)} a year short of ${near(r.spendYear, 100)}, or ${late(r.gapYears)}.`);
  const moveWords = m => (m.id === 'work' ? `Retire at ${m.to}` : m.id === 'save' ? `Save ${big(m.by)} more a month` : m.id === 'spend' ? `Spend ${big(m.by)} less a year in retirement` : S.start === 'roth' || S.start === 'both' ? `Max the 401(k) too: ${big(m.to)} a month in all` : `Max the 401(k): ${big(m.to)} a month`);
  const keepWords = m => (S.start === 'roth' && m.id === 'save' ? `Keep the Roth IRA max and add ${big(m.by)} a month` : moveWords(m));
  const leverName = { work: 'when you stop working', save: 'what you save each month', spend: 'what you spend in retirement' };
  const math = r => [
    r.years === 0 ? `You are ${r.age} and stop at ${r.retireAge}, so no more years are added: ${big(r.invested)} is what there is.` : `${big(r.invested)} today plus ${big(r.monthly)} a month for ${yearsWords(r.years)}, growing ${pct(r.r - r.fee, 2)} a year after inflation${r.fee ? ` (${pct(r.r)} less ${pct(r.fee, 2)} in fees)` : ''}, comes to ${big(r.at)}.`,
    `${big(r.at)} times ${pct(r.wr)} a year = ${big(r.supports)} a year to spend.`,
    `${big(r.spendYear)} a year divided by ${pct(r.wr)} = ${big(r.need)} needed.`,
    r.monthlyNeeded == null ? 'No years are left to add, so saving more a month does not change it.' : `Reaching ${big(r.need)} by ${r.retireAge} takes ${big(r.monthlyNeeded)} a month.`,
    'Every amount is in today\'s dollars.',
  ];
  const chart = r => (r.years === 0 ? { kind: 'bars', caption: 'What you have next to what you need', items: [{ label: 'You have', value: r.at, text: big(r.at) }], mark: { value: r.need, label: `what you need, ${big(r.need)}` } }
    : { kind: 'line', caption: `Your savings from ${r.age} to ${r.retireAge}`, from: `Age ${r.age}`, to: `Age ${r.retireAge}`, series: [{ name: 'Your savings', points: r.path, text: big(r.at) }, { name: 'The target', points: r.path.map(() => r.need), tone: 'second', dash: true, text: big(r.need) }] });
  // the chart with the one-sentence answer on top and the math under it; redrawn in place while a box is typed in
  const live = (r, { gap = false } = {}) => h('div.st-card', { id: 'answer', 'aria-live': 'polite' }, h('p.rg-answer', {}, answer(r)), gap ? h('p.rg-gap', { id: 'gap' }, gapWords(r)) : null, chartEl(chart(r)),
    h('details.st-fold', { id: 'math' }, h('summary', {}, 'Show the math'), h('ol.st-math', {}, math(r).map(m => h('li.st-small', {}, m)))), h('p.st-small.st-soft', { style: { margin: '10px 0 0' } }, TRUST_LINE));

  // ---- the Roth IRA income note (only when the plan uses a Roth IRA) ----
  const usesRoth = S.start === 'roth' || S.start === 'both', roth = usesRoth ? rpRoth(S.income ?? null, api.ref, filing) : null;
  const FILING = { single: 'filing on your own', joint: 'married, filing together', apart: 'married, filing apart' };
  const range = g => (g.from > 0 ? `${big(g.from)} to ${big(g.to)}` : `up to ${big(g.to)}`);
  const rothInfo = roth ? `A Roth IRA has an income limit. For ${L.year}, the amount you can put in shrinks across a range of income and reaches nothing at its top: ${roth.ranges.map(g => `${FILING[g.filing]}, ${range(g)}`).join('; ')}.${roth.filing ? '' : ' Married, filing apart, the range is lower. Tell us how you file under Make it real and this shows your range only.'}` : '';
  const STATUS = { full: 'the full amount is allowed', partial: 'a direct Roth IRA contribution may be smaller than the full amount', none: 'a direct Roth IRA contribution may not be allowed' };
  const rothLine = () => (roth.filing ? `With income of ${big(S.income)}, ${FILING[roth.filing]}, ${STATUS[roth.status]} for ${L.year}.` : `With income of ${big(S.income)}, for ${L.year}: ${roth.ranges.map(g => `${FILING[g.filing]}, ${STATUS[g.status]}`).join('; ')}.`);
  const rothNote = !roth || !roth.ranges.some(g => g.status && g.status !== 'full') ? null : h('div.st-card.rg-note', { id: 'rothnote', role: 'status' },
    h('div.rg-noteq', {}, h('p', { style: { margin: 0, fontWeight: 700 } }, rothLine()),
      h('button.st-wayinfo', { type: 'button', title: 'What this means', 'aria-label': 'What this means: the Roth IRA income limit', 'aria-expanded': ui.info ? 'true' : 'false', onClick: () => { ui.info = !ui.info; api.render(); } }, 'i')),
    ui.info ? h('p.st-readout', { role: 'note' }, rothInfo) : null, h('p.st-small.st-soft', { style: { margin: '6px 0 0' } }, 'The plan below still uses the amount you picked. This page does not say what to do about it.'));
  // the catch-up, named when the limit the person tapped includes it
  const catchUp = !P || !S.maxed || !(L.iraUp || L.k401Up) ? null : h('p.st-small.st-readout', { id: 'catchup', role: 'note' }, `At ${P.age} the ${L.year} limit includes the catch-up for people ${L.catchUpAge} and older: ${[S.start !== 'roth' ? `${big(L.k401Up)} more in a 401(k)` : null, S.start !== 'k401' ? `${big(L.iraUp)} more in an IRA` : null].filter(Boolean).join(' and ')}. That makes ${big(S.start === 'roth' ? L.ira : S.start === 'k401' ? L.k401 : L.both)} a year.`);

  // ---- step 1: the starting point ----
  // given: what the spending question got. { month, how: 'Close' (a range) or 'Exact' (typed) }, { skip: true }, or
  // nothing yet. With spending already on file the question is not asked.
  const begin = (start, amount = null, share = 1, given = {}) => {
    const age = ageOnFile, inv = onFile(api.store.doc, 'invested', { ref: api.ref }).invested ?? null, fromFile = onFile(api.store.doc, 'spending', { ref: api.ref }).gut ?? null, spendMonth = given.month ?? fromFile;
    const ask = start !== 'goal' && spendMonth == null && !given.skip;
    const F = rpFill(start, amount, api.ref, { age, invested: inv, spendMonth, share });
    if (!F) return;
    ui.own = false; ui.goal = false;
    go(2, { start, amount, share, ask, skipped: !!given.skip, spendMonth: given.month ?? null, spendHow: given.how ?? null, fileMonth: start !== 'goal' && given.month == null ? fromFile : null, today: start !== 'goal' && !F.guess.spendYear, plan: F.plan, base: null, maxed: ['roth', 'k401', 'both'].includes(start), filing: null, guess: F.guess, conf: { ...(age != null ? { age: 'Close' } : {}), ...(inv != null ? { invested: 'Close' } : {}), ...(start !== 'goal' && !F.guess.spendYear ? { spendYear: given.how ?? 'Close' } : {}), [start === 'goal' ? 'spendYear' : 'monthly']: 'Close' }, round: 0, picks: [], income: null });
  };
  const amountBox = (id, label, picks, onUse, unit) => { let typed = null; const use = btn('Use this amount', () => { if (typed > 0) onUse(typed); }, 'primary');
    use.disabled = true; return h('div.rg-other', { id }, numBox(label, null, picks, (v, typing) => { if (!typing && v != null) return onUse(v); typed = v; use.disabled = !(v > 0); }, { id: `${id}_box`, help: unit }), use); };
  const startCard = () => h('div.st-card', { id: 'ask' }, h('h2', { style: { marginTop: 0 } }, 'Where do you want to start?'), h('p.st-small.st-soft', {}, 'One tap. The rest is filled in for you, and you can change any of it after.'),
    h('div.rg-starts', {},
      h('button.st-btn.big.rg-start', { type: 'button', id: 'start_roth', onClick: () => begin('roth') }, h('b', {}, 'Max my Roth IRA'), h('span', {}, `${big(L.ira)} a year, the ${L.year} limit`)),
      h('button.st-btn.big.rg-start', { type: 'button', id: 'start_k401', onClick: () => begin('k401') }, h('b', {}, 'Max my 401(k)'), h('span', {}, `${big(L.k401)} a year, the ${L.year} limit`)),
      h('button.st-btn.big.rg-start', { type: 'button', id: 'start_both', onClick: () => begin('both') }, h('b', {}, 'Max both'), h('span', {}, `${big(L.both)} a year`)),
      h('button.st-btn.big.rg-start', { type: 'button', id: 'start_own', 'aria-expanded': ui.own ? 'true' : 'false', onClick: () => { ui.own = !ui.own; ui.goal = false; api.render(); } }, h('b', {}, 'My own amount'), h('span', {}, 'What I put in each month')),
      ui.own ? amountBox('own', 'What you put in each month', [100, 250, 500, 1000, 1500], v => begin('own', v), 'Tap an amount, or type your own.') : null,
      h('button.st-btn.big.rg-start', { type: 'button', id: 'start_goal', 'aria-expanded': ui.goal ? 'true' : 'false', onClick: () => { ui.goal = !ui.goal; ui.own = false; api.render(); } }, h('b', {}, 'Start from the goal'), h('span', {}, 'I want an amount a year in retirement')),
      ui.goal ? amountBox('goal', 'What you want to spend a year in retirement', [40000, 60000, 80000, 100000], v => begin('goal', v), 'Tap an amount. For another amount, type it in the box.') : null),
    h('p.st-small.st-soft', { style: { margin: '12px 0 0' } }, `The limits are the IRS limits for ${L.year}${L.iraUp ? `, with the catch-up for your age (${ageOnFile})` : ''}. From ${L.catchUpAge} the catch-up is added once you give your age: ${big(L.k401CatchUp)} more in a 401(k) (${big(L.k401CatchUpHigher)} at ${L.higherFrom} to ${L.higherTo}) and ${big(L.iraCatchUp)} more in an IRA.`));

  // ---- step 2: first, what they spend a month today (one tap, or Skip); then the rest, filled in ----
  const again = S.spendMonth != null ? { month: S.spendMonth, how: S.spendHow } : {};
  const using = S.start === 'goal' ? null : S.spendMonth ?? S.fileMonth ?? null; // what they spend a month: their answer here, or the one on file
  // the "i" beside a grey "invested" amount: whose typical amount it is
  const typical = r => (r.key !== 'invested' || tagOf('invested') !== 'Guess' ? null : [
    h('button.st-wayinfo', { type: 'button', id: 'typical_i', title: 'Where this amount comes from', 'aria-label': 'Where the grey amount comes from', 'aria-expanded': ui.typical ? 'true' : 'false', onClick: () => { ui.typical = !ui.typical; api.render(); } }, 'i'),
    ui.typical ? h('p.st-readout.rg-edit', { role: 'note', id: 'typical_note' }, TYPICAL) : null]);
  const askSpend = () => h('div.st-card', { id: 'askspend' }, h('h2', { style: { marginTop: 0 } }, 'About what do you spend a month today?'),
    h('p.st-small.st-soft', {}, 'One tap. Everything you spend: rent or mortgage, food, bills, fun. It sets what your savings have to pay for later.'),
    h('div.st-chips', {}, RP_SPEND_RANGES.map(x => chip(x.label, false, () => begin(S.start, S.amount, 1, { month: rpSpendOf(x.id), how: 'Close' })))),
    h('details.st-fold', { id: 'spendexact' }, h('summary', {}, 'Type an exact amount (optional)'), amountBox('spendbox', 'What you spend a month', [], v => begin(S.start, S.amount, 1, { month: v, how: 'Exact' }), 'A month, in dollars.')),
    h('div.st-row', { style: { marginTop: '12px' } }, btn('Skip', () => begin(S.start, S.amount, 1, { skip: true }), '')),
    h('p.st-small.st-soft', { style: { margin: '8px 0 0' } }, `Skip uses a typical ${big(RP_RULES.spendGuess)} a year.`));
  const rowsShown = ROWS.filter(r => !r.optional || P?.[r.key]);
  const filled = () => h('div.st-card', { id: 'filled' }, h('h2', { style: { marginTop: 0 } }, 'Your plan, with the rest filled in'),
    h('p.st-small.st-soft', {}, S.start === 'goal' ? 'You gave the goal. The monthly saving is worked out so the goal is met at 65. Everything in grey is a typical value, marked Guess.' : S.guess?.spendYear ? 'You gave the amount. The age you stop is the first age your savings cover a typical retirement, and the yearly spending is what they pay then. Everything in grey is a typical value, marked Guess.' : 'You gave the amount. The yearly spending is what you spend today, from your own numbers, and the age you stop is the first age your savings cover it. Everything in grey is a typical value, marked Guess.'),
    h('ul.rg-rows', {}, rowsShown.map(r => h(`li${tagOf(r.key) === 'Guess' ? '.rg-guess' : ''}`, {}, h('span.rg-lab', {}, r.label), h('span.rg-val', {}, r.show(P[r.key])), tag(tagOf(r.key)), typical(r)))),
    S.skipped ? h('p.st-small.st-soft', { id: 'skipnote' }, `You skipped the spending question, so the plan aims at a typical ${big(RP_RULES.spendGuess)} a year. `, h('button.st-btn.slim', { type: 'button', id: 'askagain', onClick: () => { keep({ ask: true }); api.render(); } }, 'Answer it')) : null,
    using != null ? h('p', { id: 'using', style: { display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' } }, h('span', {}, `Using your ${big(using)} a month.`), h('button.st-btn.slim', { type: 'button', id: 'changespend', 'aria-label': 'Change what you spend a month', onClick: () => { keep({ ask: true }); api.render(); } }, 'Change')) : null,
    S.today ? h('div.st-field', { id: 'aim' }, h('div.st-flabel', {}, 'Retirement spending to aim at'), h('div.st-chips', {}, chip('Today\'s spending', (S.share ?? 1) === 1, () => begin(S.start, S.amount, 1, again)), chip(`${pct(RP_RULES.spendShare)} of today`, S.share === RP_RULES.spendShare, () => begin(S.start, S.amount, RP_RULES.spendShare, again)))) : null,
    h('p.st-small.st-soft', { style: { margin: '10px 0 0' } }, `Growth of ${pct(P.r)} a year is after inflation, so every amount is in today's dollars. You can change both rates in step 4.`));

  // ---- step 4: make it real ----
  const setValue = (r, v, typing) => {
    if (!fits(r.key, v)) return;
    const maxed = !!S.maxed && r.key !== 'monthly', plan = rpChange(S.plan, r.key, v, api.ref, { guess: S.guess, start: S.start, maxed });
    Object.assign(S, { plan, maxed, guess: { ...S.guess, [r.key]: false }, conf: { ...S.conf, [r.key]: typing ? 'Exact' : 'Close' }, round: 0 });
    keep({});
    if (r.key === 'invested' && !typing) offer(api.store, 'invested', v, { source: 'tool' });
    if (!typing) { ui.open = null; return api.render(); }
    api.save(); $('answer')?.replaceWith(live(rpRun(plan), { gap: true }));
  };
  const realRow = r => { const open = ui.open === r.key, t = tagOf(r.key);
    return h(`li${t === 'Guess' ? '.rg-guess' : ''}${open ? '.rg-open' : ''}`, { id: `row_${r.key}` }, h('span.rg-lab', {}, r.label), h('span.rg-val', {}, r.show(P[r.key] ?? 0)), tag(t),
      h('button.st-btn.slim', { type: 'button', 'aria-expanded': open ? 'true' : 'false', 'aria-label': `${open ? 'Close' : 'Change'}: ${r.label}`, onClick: () => { ui.open = open ? null : r.key; api.render(); } }, open ? 'Close' : 'Change'),
      open ? h('div.rg-edit', {}, numBox(r.label, t === 'Guess' ? null : P[r.key] ?? null, r.picks, (v, typing) => setValue(r, v, typing), { id: `f_${r.key}`, unit: r.unit, scale: r.scale, plain: r.plain, help: r.key === 'invested' && t === 'Guess' ? `${r.help} ${TYPICAL}` : r.help ?? 'Tap an amount, or type your own.' })) : null); };
  const incomeRow = () => { const open = ui.open === 'income';
    return h(`li${open ? '.rg-open' : ''}`, { id: 'row_income' }, h('span.rg-lab', {}, 'Your income a year (optional)'), h('span.rg-val', {}, S.income == null ? 'Not entered' : big(S.income)), null,
      h('button.st-btn.slim', { type: 'button', 'aria-expanded': open ? 'true' : 'false', 'aria-label': `${open ? 'Close' : 'Change'}: your income a year`, onClick: () => { ui.open = open ? null : 'income'; api.render(); } }, open ? 'Close' : 'Change'),
      open ? h('div.rg-edit', {}, numBox('Your income a year, before tax', S.income ?? null, [60000, 100000, 140000, 180000, 220000], (v, typing) => { S.income = v; keep({}); if (!typing) { ui.open = null; api.render(); } else api.save(); }, { id: 'f_income', help: 'Only used to check the Roth IRA income limit. It does not change the plan.' })) : null); };
  const filingRow = () => h('li', { id: 'row_filing' }, h('span.rg-lab', {}, 'How you file your taxes (optional)'),
    h('div.rg-edit', {}, h('div.st-chips', {}, [['On my own', 'single'], ['Married, together', 'joint'], ['Married, apart', 'apart'], ['I\'m not sure', 'unsure']].map(([label, v]) => chip(label, (filing ?? (S.filing === 'unsure' ? 'unsure' : null)) === v, () => { keep({ filing: v }); api.render(); }))),
      h('p.st-small.st-soft', { style: { margin: '6px 0 0' } }, 'Only used to pick the Roth IRA income range. Not sure: both main ranges show.')));
  const real = () => { const left = ROWS.filter(r => tagOf(r.key) === 'Guess' && !r.optional).length;
    // leaving a box that was typed in redraws the rows and the note (a tap on a button inside the page redraws by itself)
    return h('div.st-card', { id: 'real', onFocusout: e => { const t = e.relatedTarget; if (e.target.tagName === 'INPUT' && (!t || !$('main').contains(t))) setTimeout(() => { ui.open = null; api.render(); }, 0); } }, h('h2', { style: { marginTop: 0 } }, 'Make it real'), h('p.st-small.st-soft', {}, left ? `${left} ${left === 1 ? 'value is' : 'values are'} still a guess. Change any that is not you. The chart follows.` : 'Nothing here is a guess now.'),
      h('ul.rg-rows', {}, ROWS.map(realRow), usesRoth ? incomeRow() : null, usesRoth ? filingRow() : null)); };

  // ---- step 5: find the leak ----
  const leak = () => { const K = rpLeak(P, rpBase(S.start, S.amount, api.ref)), levers = rpLevers(P, api.ref), top = levers[0];
    if (K.closed) return h('div.st-card', { id: 'leak' }, h('h2', { style: { marginTop: 0 } }, 'No leak to find'), h('p', { style: { marginBottom: 0 } }, gapWords(R)));
    return h('div.st-card', { id: 'leak' }, h('h2', { style: { marginTop: 0 } }, 'Where the gap comes from'), h('p.rg-gap', {}, gapWords(R)),
      chartEl({ kind: 'bars', caption: 'What widens the gap, in dollars a year of retirement spending', items: K.leaks.map(c => ({ label: c.label, value: c.amount, text: `${near(c.amount, 100)} a year` })) }),
      K.working.length ? h('details.st-fold', { id: 'working' }, h('summary', {}, `What's already working: gives back ${near(K.back, 100)} a year`),
        chartEl({ kind: 'bars', caption: 'What narrows the gap, in dollars a year', items: K.working.map(c => ({ label: c.label, value: -c.amount, text: `gives back ${near(-c.amount, 100)}`, tone: 'second' })) })) : null,
      h('p.st-small.st-soft', {}, `Each cause is measured against the same start made at ${RP_RULES.leakStartAge}, with a typical amount saved by then. That plan holds, so what differs is the gap. ${K.working.length ? `${near(K.leaked, 100)} less the ${near(K.back, 100)} that is already working` : 'Added up, the causes'} come to the whole gap: ${near(K.sum, 100)} a year.`),
      top ? h('p', { id: 'lever', style: { fontWeight: 700, marginBottom: 0 } }, `Your biggest lever: ${leverName[top.id]}. The one change that matters most: ${top.fix ? `${moveWords(top.fix).toLowerCase()}, and the gap is closed.` : `one more step of it closes about ${near(top.closes, 100)} a year of the gap.`}`) : null); };

  // ---- step 6: this or that ----
  const pick = m => { keep({ maxed: S.maxed && m.patch.monthly == null, plan: { ...P, ...m.patch }, guess: { ...S.guess, ...Object.fromEntries(Object.keys(m.patch).map(k => [k, false])) }, conf: { ...S.conf, ...Object.fromEntries(Object.keys(m.patch).map(k => [k, 'Close'])) }, round: (S.round || 0) + 1, picks: [...(S.picks || []), keepWords(m)] }); api.render(); $('main').focus({ preventScroll: true }); };
  const choice = () => { const C = rpChoice(P, S.round || 0, api.ref);
    if (!C) return h('div.st-card', { id: 'choice' }, h('h2', { style: { marginTop: 0 } }, R.closed ? 'The gap is closed' : 'No more moves to offer'), h('p', { style: { marginBottom: 0 } }, R.closed ? gapWords(R) : 'With no years left to add, the two things that move this are in step 4: when you stop, and what you want to spend.'));
    const option = (m, id) => h('button.st-btn.big.rg-option', { type: 'button', id, onClick: () => pick(m) }, h('b', {}, keepWords(m)), h('span', {}, m.closes ? 'Closes the gap' : `Gap after: ${near(m.gapAfter, 100)} a year`));
    return h('div.st-card', { id: 'choice' }, h('h2', { style: { marginTop: 0 } }, 'This or that?'), h('p.st-small.st-soft', {}, `Card ${(S.round || 0) + 1}. Each one closes part of the gap. Pick the one you would sooner live with. Neither is the better answer.`),
      h('div.rg-two', {}, option(C.a, 'opt_a'), C.b ? h('span.rg-or', { 'aria-hidden': 'true' }, 'or') : null, C.b ? option(C.b, 'opt_b') : null)); };

  // ---- step 7: the plan they land on ----
  const mine = () => ({ start: S.start, amount: S.amount, ...Object.fromEntries(ROWS.map(r => [r.key, P[r.key] ?? 0])), income: S.income });
  const url = () => shareUrl({ origin: location.origin, path: location.pathname, values: mine(), withNumbers: ui.withNumbers, ref: refOf(location.search) });
  const say = t => { ui.note = t; const n = $('sharenote'); if (n) n.textContent = t; };
  const copy = async () => { track('chart_shared', ID, { once: false }); try { await navigator.clipboard.writeText(url()); say(ui.withNumbers ? 'Link copied. It opens this plan with your numbers in it.' : 'Link copied. It opens the calculator with no numbers in it.'); } catch { say(url()); } };
  const summary = () => h('div.st-card', { id: 'summary' }, h('h2', { style: { marginTop: 0 } }, 'The plan you landed on'),
    S.picks?.length ? [h('div.st-flabel', {}, 'What you picked'), h('ol.rg-picks', {}, S.picks.map(p => h('li', {}, p)))] : null,
    h('ul.rg-rows', {}, rowsShown.map(r => h(`li${tagOf(r.key) === 'Guess' ? '.rg-guess' : ''}`, {}, h('span.rg-lab', {}, r.label), h('span.rg-val', {}, r.show(P[r.key])), tag(tagOf(r.key))))));
  const carry = () => h('div.st-card', { id: 'carry' }, h('h2', { style: { marginTop: 0 } }, 'What next?'),
    h('div.st-row', {}, h('a.st-btn.primary', { id: 'savethis', href: `account.html?from=${ID}`, onClick: () => track('save_tapped', ID, { once: false }) }, 'Save this'), btn(ui.share ? 'Close sharing' : 'Share this', () => { ui.share = !ui.share; ui.note = ''; api.render(); }, ''),
      h('a.st-btn', { id: 'workwith', href: 'work.html', onClick: () => track('coaching_tapped', ID, { once: false }) }, 'Work with Eli')),
    h('p.st-small.st-soft', { style: { margin: '8px 0 0' } }, 'Your answers are kept on this device. Save this puts them on every device you sign in on.'),
    ui.share ? h('div.st-share', { id: 'sharepanel' }, h('label.st-check', {}, h('input', { type: 'checkbox', id: 'withnumbers', checked: ui.withNumbers, onChange: e => { ui.withNumbers = e.target.checked; say(''); } }), h('span', {}, 'Include my numbers')),
      h('p.st-small.st-soft', { style: { margin: '4px 0 8px' } }, 'Off: the link opens the calculator with no amounts in it.'), h('div.st-row', {}, btn('Copy link', copy, 'slim')), h('p.st-small', { id: 'sharenote', role: 'status', style: { margin: '8px 0 0', overflowWrap: 'anywhere' } }, ui.note)) : null,
    h('p.st-small', { style: { margin: '10px 0 0' } }, h('a', { href: 'library.html' }, 'Browse all tools')));

  const credit = h('p.st-small.st-soft', { id: 'credit', style: { margin: '4px 4px 0' } }, `Where this comes from: ${CREDIT}`);
  const sharedNote = shared ? h('p.st-small.st-mode', { role: 'status' }, 'You opened a shared plan. Change anything to make it your own. Nothing here is saved until you do.') : null;
  const screens = {
    1: () => [h('div.st-card.hero', {}, h('div.st-eyebrow', {}, `Step 1 of ${STEPS}`), h('h1', {}, 'Am I on track to retire?'), h('p', { style: { marginBottom: 0 } }, 'One tap to start. You get a chart, your gap, and the moves that close it.')), startCard()],
    2: () => (S.ask ? [head('One question first', null), askSpend(), nav()] : [head('The rest, filled in so the plan holds', answer(R)), sharedNote, rothNote, filled(), catchUp, nav(btn('Show my chart', () => go(3), 'primary big'))]),
    3: () => [head('Your chart', null), live(R), nav(btn('Make it real', () => go(4), 'primary big'))],
    4: () => [head('Make it real', 'The grey values are guesses. Change the ones that are not you.'), rothNote, live(R, { gap: true }), catchUp, real(), nav(btn(R.closed ? 'See my plan' : 'Find the leak', () => go(R.closed ? 7 : 5), 'primary big'))],
    5: () => [head('Find the leak', null), leak(), nav(btn(R.closed ? 'See my plan' : 'Close the gap: this or that', () => go(R.closed ? 7 : 6), 'primary big'))],
    6: () => [head('This or that', null), choice(), live(R, { gap: true }), nav(btn(R.closed ? 'See my plan' : 'That\'s enough', () => go(7), R.closed ? 'primary big' : 'big'))],
    7: () => [head('Your plan', 'Where you landed, and what you picked on the way.'), rothNote, live(R, { gap: true }), summary(), carry(), h('div.st-row.rg-nav', {}, btn('Back', () => go(R.closed ? 4 : 6), 'slim'), btn('Start over', () => go(1, { plan: null, base: null, picks: [], round: 0, income: null }), 'slim'))],
  };
  const el = $('step'); if (el) el.textContent = `Step ${step} of ${STEPS}`;
  $('main').replaceChildren(...screens[step]().flat().filter(Boolean), credit);
  if (step >= 3 && !ui.shown) { ui.shown = true; track('result_shown', ID); }
}

// A shared link's values, read back into a plan. The starting plan is filled the same way it was for the sender.
function fromShared(v, ref) {
  const F = rpFill(v.start, v.amount ?? null, ref);
  if (!F) return {};
  const plan = { ...F.plan }; for (const r of ROWS) if (fits(r.key, v[r.key])) plan[r.key] = v[r.key];
  if (plan.retireAge < plan.age) plan.retireAge = plan.age;
  return { start: v.start, amount: v.amount ?? null, plan, base: null, guess: {}, conf: {}, step: 3, round: 0, picks: [], income: typeof v.income === 'number' ? v.income : null };
}

track('tool_opened', ID);
if (/[?&]from=share/.test(location.search)) track('arrived_from_share', ID);
if (document.documentElement.dataset.question) track('question_opened', ID);
boot(ID, draw);
