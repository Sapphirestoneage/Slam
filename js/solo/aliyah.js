// SPDX-License-Identifier: AGPL-3.0-only
// Standalone, off the seven steps: "US vs Israel: what does the move do to my money?" (ROADMAP Run 8, Aliyah Math).
// One household's month in the US next to the same month in Israel, in the D.A.I.T.E. order with Food, Accommodation
// and Transportation first inside Expenses, then the long run by age. Two typed numbers (pay and spending) give an
// answer; everything else opens as a Guess. The math is js/math/aliyah.js; this page only shows what it returns.
// Israeli figures come from data/sources/israel-2026.json, each with its source and how sure it is. A starting amount
// the person has not looked at is a Guess and shows faded; Use makes it Close, typing makes it Exact. What the
// data cannot price is named under the answer.
import { boot, h, btn, chip, money, copyLink, foot, KEEP, DAILY } from './shell.js';
import { onFile } from '../journey.js';
import { aliyahOf, aliyahStart, aliyahLongRun, aliyahYears, aliyahLookUps, aliyahGoals, aliyahEstimates, ils, ALIYAH_SCENARIOS, ALIYAH_LINES } from '../math/aliyah.js';
import { key, pairs, byAge, table, short } from './aliyah-charts.js';
import { savedRate, todaysRate } from './shekel-rate.js';

const $ = id => document.getElementById(id);
const has = v => v !== null && v !== undefined;
// Amounts to tap. They are a range to pick from, not a claim about anyone's costs; none is chosen until tapped.
const GROSS = [40000, 60000, 80000, 100000, 150000, 200000], SAVED = [5000, 15000, 30000, 60000, 100000];
const MOVE = [0, 5000, 10000, 20000], OWED = [0, 200, 500, 1000, 1500], STATE = [0, 2000, 5000, 10000], US_TAX = [0, 2000, 5000, 10000], SPEND = [2000, 3000, 4000, 5500, 7500, 10000], AGES = [22, 25, 30, 35, 40, 50, 60];
const SALARY = [8000, 12000, 16000, 22000, 30000], PART = [3000, 5000, 7000, 9000], SIDE = [2000, 4000, 6000, 10000], NI = [0, 200, 500, 1000], ARNONA = [0, 300, 500, 800], OTHER = [0, 1000, 2500, 4000], OTHER_IL = [0, 3000, 8000, 12000];
const US_LINE = { food: [400, 600, 850, 1200, 1600], home: [1200, 1800, 2300, 3000, 4000], move: [150, 400, 670, 900, 1200], health: [0, 200, 565, 800, 1200], kids: [0, 500, 1000, 1500, 2500], rest: [500, 800, 1200, 1800, 2500] };
const SHARES = [[1, 'Same as the US'], [0.9, '10% less'], [0.75, 'A quarter less'], [0.5, 'Half'], [1.25, 'A quarter more']];
const YEARS = [[1, '1st'], [2, '2nd'], [3, '3rd'], [4, '4th'], [5, '5th'], [6, 'Later']];
const open = new Set(), openRows = new Set(); // which folds are open, kept across redraws (not saved)
let IL = null, FX = null, dirty = false; // dirty: a box was typed in since the last redraw, so the rows below are a beat behind

function draw(api) {
  foot(); const step = $('step'); if (step) step.textContent = 'On its own'; dirty = false;
  const m = api.mine().aliyah || {}, put = patch => api.remember({ aliyah: { ...(api.mine().aliyah || {}), ...patch } });
  const plan = { takeHome: onFile(api.store.doc, 'income', { ref: api.ref }).takeHome ?? null, ...onFile(api.store.doc, 'cash') };
  const filing = m.filing ?? 'Single', kids = m.kids ?? 0, sc = m.scenario ?? 'remote';
  // what "I don't know" fills in, worked out fresh each time so it follows the pay
  const roughOf = cur => { const know = cur.dunno || {}, E = aliyahEstimates({ usGross: cur.usGross ?? (know.usGross || !plan.takeHome ? null : aliyahStart({ ...plan, filing }, api.ref, IL).usGross), takeHome: cur.takeHome ?? null, self: cur.self, filing, place: cur.place ?? 'none' }, api.ref, IL);
    return Object.fromEntries(Object.entries(E).filter(([k]) => know[k] || (k === 'usGross' && has(cur.takeHome)))); };
  const rough = roughOf(m), spendNow = m.usSpend ?? rough.usSpend ?? null;
  const S = aliyahStart({ ...plan, filing, kids, usSpend: spendNow }, api.ref, IL); // the starting amounts: every one a Guess
  const D = { filing: 'Single', place: 'none', kids: 0, scenario: 'remote', year: 1, window: false, resident: S.resident.man, usGross: S.usGross, savings: S.savings,
    remoteTreat: 'israeli', landing: 6, self: false, age: 30, rate: Math.round(FX.rate * 100) / 100, arnona: S.arnona, grant: S.grant, ...Object.fromEntries(ALIYAH_LINES.flatMap(([k]) => [[`us_${k}`, S.spend[k]], [`il_${k}`, S.ilSpend[k]]])), ...rough };
  const val = k => m[k] ?? D[k] ?? null;
  const status = k => (has(m[k]) ? (m.close?.[k] ? 'Close' : m.guess?.[k] ? 'Guess' : 'Exact') : has(D[k]) ? ((k.startsWith('us_') && has(m.usSpend)) || k === 'rate' ? 'Close' : 'Guess') : null); // a US line is a share of the total the person typed
  const lines = ALIYAH_LINES.filter(([k]) => k !== 'kids' || kids > 0);
  // which starting amounts this answer rests on
  const taxed = sc !== 'none' && !(sc === 'remote' && val('remoteTreat') === 'foreign');
  const used = ['self', 'filing', 'place', 'kids', 'scenario', 'year', 'usGross', 'arnona', ...(has(val('savings')) ? ['savings', 'grant'] : []), ...(taxed ? ['resident', 'window'] : []), ...(sc === 'remote' ? ['remoteTreat'] : []), ...(sc === 'none' ? ['landing'] : []),
    ...lines.flatMap(([k]) => [`us_${k}`, `il_${k}`])];
  const guesses = () => used.filter(k => status(k) === 'Guess');
  const input = (over = {}) => {
    const cur = api.mine().aliyah || {}, fill = roughOf({ ...cur, ...over }), live = aliyahStart({ ...plan, filing, kids, usSpend: cur.usSpend ?? fill.usSpend ?? null }, api.ref, IL).spend,
      v = k => (k in over ? over[k] : cur[k] ?? fill[k] ?? (k.startsWith('us_') ? live[k.slice(3)] : D[k]) ?? null); // read fresh: a second box typed in before a redraw keeps the first
    return { rate: v('rate'), filing: v('filing'), place: v('place'), stateTax: v('stateTax'), kids: v('kids'), usGross: v('usGross'), otherUs: v('otherUs'), otherIl: v('otherIl'), scenario: sc,
      remoteGross: v('remoteGross'), remoteTreat: v('remoteTreat'), self: !!v('self'), grant: v('grant'), salary: v('salary'), partPay: v('partPay'), side: v('side'), niOther: v('niOther'), resident: v('resident'), year: v('year'), window: v('window'),
      usTaxAbroad: v('usTaxAbroad'), debt: v('debt'), savings: v('savings'), moveCost: v('moveCost'), landing: v('landing'), arnona: v('arnona'),
      spend: Object.fromEntries(ALIYAH_LINES.map(([k]) => { const il = v(`il_${k}`); return [k, { us: v(`us_${k}`), il: il?.ils ?? null, ilOfUs: il?.of ?? null }]; })) };
  };
  const R = aliyahOf(input(), api.ref, IL), age = val('age');

  // ---- small parts
  const tag = st => (st ? h(`span.st-tag.al-tag${st === 'Exact' ? '.yours' : st === 'Close' ? '.al-close' : ''}`, {}, st) : null);
  const set = (k, v, how = null) => { const cur = api.mine().aliyah || {}, close = { ...(cur.close || {}) }, guess = { ...(cur.guess || {}) }; delete close[k]; delete guess[k]; if (how === 'close') close[k] = true; if (how === 'guess') guess[k] = true; put({ [k]: v, close, guess }); };
  const tap = (k, v, how = null) => { set(k, v, how); api.render(); };
  const useAll = () => { const patch = {}, close = { ...(m.close || {}) }, guess = { ...(m.guess || {}) }; for (const k of guesses()) { patch[k] = val(k); close[k] = true; delete guess[k]; } put({ ...patch, close, guess }); api.render(); };
  // a group of chips; a starting choice shows its Guess tag until one is tapped
  const choice = (label, k, options, { help = null, id = null } = {}) => h('div.st-field', { id }, h('div.st-flabel', {}, label),
    h('div.st-chips', {}, options.map(([v, text]) => chip(text, val(k) === v, () => tap(k, v)))), help ? h('div.st-small.st-soft', { style: { marginTop: '4px' } }, help) : null);
  // one number: Use (when it is a Guess) before the box, amounts to tap under it
  const box = (label, k, picks, { unit = '$', help = null, fmt = v => (unit === '$' ? money(v) : ils(v)), pickHow = null } = {}) => {
    const st = status(k), mine = has(m[k]) && st !== 'Guess', shown = mine ? m[k] : null, g = val(k);
    const el = h('input', { type: 'text', inputmode: 'decimal', autocomplete: 'off', id: `f_${k}`, 'aria-label': label, placeholder: !mine && has(g) ? Number(g).toLocaleString('en-US') : '0', value: has(shown) ? Number(shown).toLocaleString('en-US') : '',
      onInput: e => { const n = e.target.value.replace(/[^\d.]/g, ''), v = n === '' || n === '.' ? null : Number(n); set(k, v); dirty = true; typed(k === 'usSpend' ? { usSpend: v } : { [k]: v ?? D[k] ?? null }); }, onKeydown: e => { if (e.key === 'Enter') e.target.blur(); } });
    return h('div.st-field', {}, h('div.st-flabel', {}, label, ' ', tag(st)),
      h('div.al-boxrow', {}, st === 'Guess' ? btn('Use', () => tap(k, g, 'close'), 'slim') : null, h(`div.st-box.narrow${st === 'Guess' ? '.al-faded' : ''}`, {}, h('div.in', {}, h('span', {}, unit), el))),
      picks?.length ? h('div.st-chips', { style: { marginTop: '8px' } }, picks.map(v => chip(fmt(v), mine && m[k] === v, () => tap(k, v, pickHow)))) : null,
      help ? h('div.st-small.st-soft', { style: { marginTop: '4px' } }, help) : null);
  };
  // "I don't know": a rough number goes in, marked a guess; typing over it wins, a second tap takes it out
  const dunno = (k, words = 'I don\'t know') => { const on = !!m.dunno?.[k] && !has(m[k]); return h('div.al-dunno', {}, h('button.st-chip', { type: 'button', 'aria-pressed': on ? 'true' : 'false', onClick: () => { const cur = api.mine().aliyah || {}; put({ [k]: null, dunno: { ...(cur.dunno || {}), [k]: !on } }); api.render(); } }, words), on ? h('span.st-small.st-soft', {}, 'Rough guess filled in') : null); };
  const fillAll = () => { const cur = api.mine().aliyah || {}, need = ['usGross', 'usSpend', 'moveCost', ...(cur.place === 'other' ? ['stateTax'] : []), ...(sc === 'salary' ? ['salary'] : sc === 'part' ? ['partPay'] : sc === 'partSide' ? ['partPay', 'side'] : [])].filter(k => !has(cur[k])); put({ dunno: { ...(cur.dunno || {}), ...Object.fromEntries(need.map(k => [k, true])) } }); api.render(); $('answer')?.scrollIntoView({ block: 'start' }); };
  // the same box with no label row of its own, for a cell of the side by side table
  const bare = (label, k, { unit = '$', after = null } = {}) => { const el = box(label, k, [], { unit }); el.querySelector('.st-flabel')?.remove(); el.querySelector('.al-boxrow > .st-btn')?.remove(); el.classList.add('al-bare'); if (after) el.append(h('div.st-small.st-soft', {}, after)); return el; };
  const redrawIfBehind = () => { if (dirty && document.activeElement?.tagName !== 'INPUT') api.render(); }; // a fold opened after typing: bring its rows up to date, never under the keyboard
  const fold = (id, summary, ...kids) => h('details.st-fold', { open: open.has(id), onToggle: e => { if (e.target.open) open.add(id); else open.delete(id); redrawIfBehind(); } }, h('summary', {}, summary), kids);
  const months = v => (v == null ? 'No costs' : `${v.toFixed(1)} months`);
  const cell = (r, side, faded) => { const v = r[side]; return h(`span.al-num${faded ? '.al-fadednum' : ''}`, {}, v == null ? h('span.st-soft', {}, 'Not here') : r.months ? months(v) : money(Math.round(v)), side === 'il' && has(r.ilIls) && !r.months ? h('small', {}, ils(r.ilIls)) : null); };
  const soft = guesses().length > 0;
  // one result row: the label, the US, Israel; open it for the math (and, for a cost, its two boxes)
  const row = (r, { edit = null, fadeUs = soft, fadeIl = soft } = {}) => h(`details.al-row${r.sub ? '.sub' : ''}`, { open: openRows.has(r.key), onToggle: e => { if (e.target.open) openRows.add(r.key); else openRows.delete(r.key); redrawIfBehind(); } },
    h('summary', {}, h('span.al-what', {}, r.label, h('small', {}, edit ? 'Change it, show the math' : 'Show the math')), cell(r, 'us', fadeUs), cell(r, 'il', fadeIl)),
    h('div.al-body', {}, edit, r.math.map(t => h('p.st-small', {}, t))));
  const head = () => h('div.al-head', { 'aria-hidden': 'true' }, h('span', {}, ''), h('span', {}, 'US'), h('span', {}, 'Israel'));
  const total = (label, us, il) => h('div.al-total', {}, h('span', {}, label), h(`span.al-num${soft ? '.al-fadednum' : ''}`, {}, money(Math.round(us))), h(`span.al-num${soft ? '.al-fadednum' : ''}`, {}, money(Math.round(il)), h('small', {}, ils(il * R.rate))));
  const sec = letter => (R.ready ? R.sections.find(s => s.letter === letter) : null);
  // one D.A.I.T.E. card: the letter, its name, both totals in the summary; inputs and rows inside
  const card = (letter, name, blurb, inputs, rows) => { const s = sec(letter);
    return h('details.st-card.al-sec', { id: `sec-${letter}`, open: open.has(letter), onToggle: e => { if (e.target !== e.currentTarget) return; if (e.target.open) open.add(letter); else open.delete(letter); redrawIfBehind(); } },
      h('summary', {}, h('span.al-letter', { 'aria-hidden': 'true' }, letter), h('span.al-name', {}, name, h('small', {}, blurb)), s && s.us != null ? h(`span.al-sum${soft ? '.al-fadednum' : ''}`, {}, `${money(Math.round(s.us))} US`, h('small', {}, `${money(Math.round(s.il))} Israel`)) : h('span.al-sum', {}, ''), h('span.al-chev', { 'aria-hidden': 'true' }, '›')),
      inputs, s ? h('div.al-rows', {}, head(), rows(s), s.us != null ? total(`${name} a month`, s.us, s.il) : null) : h('p.st-small.st-soft', { style: { marginBottom: 0 } }, 'The two columns show here once the answer does.'));
  };

  // ---- the answer
  const scenarios = () => h('div.st-field', { id: 'scenario' }, h('div.st-flabel', {}, 'What would you do for work there?'), h('div.st-chips', {}, ALIYAH_SCENARIOS.map(([id, label]) => chip(label, sc === id, () => tap('scenario', id)))));
  const answerCard = (over = {}) => {
    const A = Object.keys(over).length ? aliyahOf(input(over), api.ref, IL) : R;
    if (!A.ready) { const want = [has('usGross' in over ? over.usGross : roughOf(api.mine().aliyah || {}).usGross ?? val('usGross')) ? null : 'what you earn', has((api.mine().aliyah || {}).usSpend ?? roughOf(api.mine().aliyah || {}).usSpend) ? null : 'what you spend in a month', ...A.needs.map(t => ({ 'the Israeli salary': 'what the job in Israel pays', 'the part-time pay': 'what the part-time job pays', 'the side income': 'what your own work brings in' })[t] ?? t).filter(t => t !== 'your US pay' && !t.endsWith(' in the US'))].filter(Boolean);
      return h('div.st-card', { id: 'answer' }, h('h2', { style: { marginTop: 0 } }, 'Almost there'), h('p.st-soft', { style: { marginBottom: 0 } }, want.length ? `Your answer shows up here once I know ${want.join(' and ')}.` : 'One cost is blank under Expenses, or the pay in Israel is missing. Fill it in and you\'re set.')); }
    const n = guesses().length, d = Math.round(A.diff), C = A.cushion;
    const near = v => money(Math.abs(v) >= 1000 ? Math.round(Math.abs(v) / 50) * 50 : Math.round(Math.abs(v) / 10) * 10), left = v => (v >= 0 ? `about ${near(v)} left` : `about ${near(v)} short`), even = Math.abs(d) < 50;
    return h('div.st-card.hero', { id: 'answer', 'aria-live': 'polite' }, h('div.st-soft', {}, even ? 'In Israel you\'d have' : 'In Israel you\'d have about'), h('div.st-big', {}, even ? 'About the same' : `${near(d)} a month ${d < 0 ? 'less' : 'more'}`),
      h('p', { style: { fontWeight: 600 } }, `After taxes and bills, you'd end each month with ${left(A.us.left)} here, and ${left(A.il.left)} there.`),
      A.il.left < 0 ? h('p', {}, C ? `That gap would come out of savings. Yours would last about ${months(C.lasts)}.` : 'That gap would have to come out of savings, cheaper rent or more pay.') : null,
      A.pensionUsd > 0 ? h('p', {}, `You'd also be putting about ${near(A.pensionUsd)} a month into an Israeli pension. It's yours, just locked until you retire.`) : null,
      Number(val('year')) === 1 && sc !== 'none' ? h('p', {}, 'This is your first year. New immigrants get help with taxes that changes each year and then ends. You\'ll see that below.') : null,
      n ? h('p.st-small', {}, `Some of this rests on my guesses about prices there. The list at the bottom shows which ones are worth checking first.`) : null,
      fold('math', 'How did you get this?', C ? h('p.st-small', {}, `Your ${money(C.savings)} of savings covers ${months(C.monthsUs)} of costs here and ${months(C.monthsIl)} there${C.moveCost ? `, after ${money(C.moveCost)} for the move` : ''}${C.grant ? `, counting ${money(Math.round(C.grant))} of sal klita` : ''}.${C.afterLanding != null ? (C.afterLanding >= 0 ? ` After ${C.landing} months with no pay, ${money(Math.round(C.afterLanding))} is left.` : ` It runs out before ${C.landing} months with no pay are up.`) : ''}`) : null,
        A.math.map(t => h('p.st-small', {}, t)), A.notPriced.length ? [h('p.st-small', {}, h('strong', {}, 'Not counted yet:')), h('ul.al-np', {}, A.notPriced.map(x => h('li.st-small', {}, x.text)))] : null,
        n ? h('div.al-guessline', {}, h('span.st-small', {}, `${n} ${n === 1 ? 'number is' : 'numbers are'} still a guess.`), btn('They look right to me', useAll, 'slim')) : null));
  };
  let answer = answerCard();
  // while typing only the answer card moves; the page redraws when the box is left
  const typed = over => { api.save(); const fresh = answerCard(over); answer.replaceWith(fresh); answer = fresh; };

  // ---- a cost in Israel: shekels typed, or a share of the US amount tapped
  const ilCost = (k, label) => { const ik = `il_${k}`, cur = m[ik] ?? null, st = status(ik), at = R.ready ? sec('E').rows.find(r => r.key === k) : null, g = has(val(ik)?.ils) ? val(ik).ils : at ? Math.round(at.ilIls) : null;
    const el = h('input', { type: 'text', inputmode: 'decimal', autocomplete: 'off', id: `f_${ik}`, 'aria-label': `${label} in Israel, shekels a month`, placeholder: has(g) ? g.toLocaleString('en-US') : '0', value: st !== 'Guess' && has(cur?.ils) ? Number(cur.ils).toLocaleString('en-US') : '',
      onInput: e => { const n = e.target.value.replace(/[^\d.]/g, ''), v = n === '' || n === '.' ? null : { ils: Number(n) }; set(ik, v); dirty = true; typed({ [ik]: v ?? D[ik] }); }, onKeydown: e => { if (e.key === 'Enter') e.target.blur(); } });
    return h('div.st-field.al-bare', {}, h('div.st-box.narrow', {}, h('div.in', {}, h('span', {}, '₪'), el)), h('div.st-small.st-soft', {}, at ? `${money(Math.round(at.il))}${st === 'Guess' ? ', my guess' : ''}` : st === 'Guess' ? 'My guess' : '')); };
  const ilShares = k => { const ik = `il_${k}`; return SHARES.map(([v, text]) => chip(text, val(ik)?.of === v && status(ik) !== 'Guess', () => tap(ik, { of: v }, 'close'))); };

  // ---- the page
  // one pulse: the first thing still needed (its card is opened)
  const first = !has(val('usGross')) ? 'f_usGross' : !has(spendNow) && !R.ready ? 'f_usSpend' : sc === 'salary' && !has(val('salary')) ? 'f_salary' : (sc === 'part' || sc === 'partSide') && !has(val('partPay')) ? 'f_partPay' : sc === 'partSide' && !has(val('side')) ? 'f_side' : null;
  const workBoxes = () => [
    sc === 'salary' ? box('The Israeli salary a month, before tax', 'salary', SALARY, { unit: '₪' }) : null,
    sc === 'part' || sc === 'partSide' ? box('The part-time pay a month, before tax', 'partPay', PART, { unit: '₪' }) : null,
    sc === 'partSide' ? box('Coaching, freelance or other work of your own, a month', 'side', SIDE, { unit: '₪', help: 'What is left after the costs of doing it, before tax.' }) : null,
    sc === 'none' ? choice('Months with no income', 'landing', [[3, '3'], [6, '6'], [9, '9'], [12, '12']]) : null];
  const hero = h('div.st-card.hero', {}, h('h1', {}, 'Thinking about moving to Israel?'),
    h('p', {}, 'Let\'s see what it could do to your money. Tap what you know, skip what you don\'t, and change anything later.'),
    h('div.st-row', {}, btn('Give me a rough estimate', fillAll, 'primary'), h('span.st-small', {}, 'I\'ll guess everything. You fix what\'s off.')));
  // the day's rate by itself, or a longer view, or a typed one
  const two = v => Math.round(v * 100) / 100, dayWords = d => new Date(`${d}T12:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
  const VIEWS = [['Today', null, FX.rate], ['Past year, average', two(FX.year.average), FX.year.average], ['Past 10 years, average', two(FX.decade.average), FX.decade.average]];
  const rateField = () => h('div', {}, box('How many shekels is a dollar?', 'rate', [], { unit: '₪' }),
    h('div.st-chips.al-under', {}, VIEWS.map(([t, v, n]) => chip(`${t}: ₪${n.toFixed(2)}`, v === null ? !has(m.rate) : m.rate === v, () => tap('rate', v)))),
    h('p.st-small.st-soft', {}, `${DAILY ? 'This updates by itself each day. ' : ''}Last updated ${dayWords(FX.date)}.`));
  const part = (n, title, ...kids) => h('section.al-step', {}, h('h2', {}, h('span.al-n', { 'aria-hidden': 'true' }, String(n)), title), kids);
  // ---- 1. what matters: three quick questions, all taps
  const GOALS = [['afford', 'Just knowing I can afford it'], ['keep', 'Keeping more of my pay'], ['later', 'Having more when I\'m older'], ['home', 'Buying a home'], ['less', 'Working less'], ['safe', 'A cushion, so I don\'t panic'], ['family', 'Visiting family in the US'], ['kids', 'Raising kids']];
  const goals = m.goals ?? [], flip = g => { put({ goals: goals.includes(g) ? goals.filter(q => q !== g) : [...goals, g].slice(-3) }); api.render(); };
  const roughCard = h('div.st-card', { id: 'rough' }, h('p', { style: { margin: '0 0 10px' } }, 'In a hurry, or not sure of your numbers? Fill in what you know and I\'ll guess the rest.'), btn('Give me a rough estimate', fillAll, 'primary'));
  const goalCard = h('div.st-card', { id: 'goals' }, part(1, 'What do you want out of this?',
    h('div.st-field', {}, h('div.st-flabel', {}, 'What matters most? Pick up to 3.'), h('div.st-chips', {}, GOALS.map(([g, t]) => chip(t, goals.includes(g), () => flip(g))))),
    choice('How serious is this?', 'sure', [['curious', 'Just curious'], ['thinking', 'Thinking about it'], ['planning', 'Making plans'], ['going', 'I\'m going']]),
    choice('What worries you most?', 'worry', [['money', 'Running out of money'], ['work', 'Finding work'], ['housing', 'Finding a place'], ['taxes', 'Taxes and paperwork']])));
  // ---- 2. asked once: it counts the same on both sides
  const bothCard = h('div.st-card', { id: 'both' }, part(2, 'True wherever you live', h('p.st-soft', {}, 'I only need these once. They change both sides.'),
    h('div.al-two', {}, choice('Who\'s moving?', 'filing', [['Single', 'Just me'], ['Married jointly', 'Me and my spouse'], ['Head of household', 'Me and my kids']]), choice('How many kids at home?', 'kids', [[0, 'None'], [1, '1'], [2, '2'], [3, '3'], [4, '4']])),
    box('How old are you?', 'age', AGES, { unit: '', fmt: v => String(v) }),
    h('div.al-two', {}, box('Savings you could use', 'savings', SAVED, { help: 'Cash, not retirement accounts.' }), box('Debt payments a month', 'debt', OWED, { help: 'Cards, loans, a car. These follow you, in dollars.' }))));
  // ---- 3. side by side: the same question, both countries
  const both = (label, us, il, picks = null) => h('div.al-side', {}, h('h3', {}, label), h('div.al-cols', {}, h('div', {}, us), h('div', {}, il)), picks ? fold(`pick_${label}`, 'Quick picks', h('div.al-cols', {}, h('div.st-chips', {}, picks[0]), h('div.st-chips', {}, picks[1]))) : null);
  const chips = (k, options, id = null) => h('div.st-chips', { id }, options.map(([v, t]) => chip(t, val(k) === v, () => tap(k, v))));
  const usPicks = (k, list) => list.map(v => chip(money(v), m[k] === v, () => tap(k, v)));
  const payThere = () => (sc === 'remote' ? bare('Your pay if you work from Israel, a year', 'remoteGross', { after: has(m.remoteGross) ? 'A year, before tax' : 'Leave blank if the pay stays the same' })
    : sc === 'none' ? [h('p.st-small', {}, 'Nothing coming in. For how many months?'), chips('landing', [[3, '3'], [6, '6'], [9, '9'], [12, '12']])]
      : [bare(sc === 'salary' ? 'The Israeli salary a month, before tax' : 'The part-time pay a month, before tax', sc === 'salary' ? 'salary' : 'partPay', { unit: '₪', after: 'A month, before tax' }), dunno(sc === 'salary' ? 'salary' : 'partPay'), sc === 'partSide' ? [bare('Your own work, a month, before tax', 'side', { unit: '₪', after: 'Your own work, a month' }), dunno('side')] : null]);
  const ilPicks = sc === 'salary' ? ['salary', SALARY] : sc === 'part' || sc === 'partSide' ? ['partPay', PART] : null;
  const NAMES = { food: 'Food', home: 'Home', move: 'Getting around', health: 'Health', kids: 'Kids', rest: 'Everything else' }, WHAT = { home: 'Rent, utilities, internet and phone. City tax in Israel is separate, below.', health: 'US: premiums and visits. Israel: extra plans, since basic cover comes out of taxes.', kids: 'School and childcare. Full-time private preschool costs much more than my guess.' };
  const taxFig = side => h('p.al-fig', {}, R.ready ? [`About ${money(Math.round(R[side].tax / 10) * 10)}`, h('small', {}, `a month${R[side].income > 0 ? `, ${Math.round(R[side].tax / R[side].income * 100)}% of pay` : ''}`)] : h('small', {}, 'Shows once I know your pay'));
  const sideCard = h('div.st-card', { id: 'start' }, part(3, 'Here and there, side by side', h('div.al-cols.al-colhead', {}, h('span', {}, h('i.us'), 'US'), h('span', {}, h('i.il'), 'Israel')),
    both('How would you earn?', chips('self', [[false, 'A job (W-2)'], [true, 'I work for myself']]), chips('scenario', ALIYAH_SCENARIOS, 'scenario')),
    both('What would you make?', [bare('Your US pay a year, before tax', 'usGross', { after: 'A year, before tax' }), dunno('usGross'), has(m.usGross) ? null : fold('paycheck', 'I only know my paycheck', bare('What lands in your bank a month', 'takeHome', { after: 'What lands in your bank a month. I\'ll work out the rest.' }))], payThere(), [usPicks('usGross', GROSS), ilPicks ? ilPicks[1].map(v => chip(ils(v), m[ilPicks[0]] === v, () => tap(ilPicks[0], v))) : []]),
    both('What decides your tax?', [h('p.st-small.st-soft', {}, 'Where you live now'), chips('place', [['NYC', 'New York City'], ['NY', 'Elsewhere in NY'], ['other', 'Another state'], ['none', 'No state tax']]), val('place') === 'other' ? [bare('Your state income tax a year', 'stateTax', { after: 'State tax last year' }), dunno('stateTax')] : null],
      [h('p.st-small.st-soft', {}, 'When you\'d settle there'), chips('window', [[true, `By ${S.windowTo}`], [false, 'After that']], 'c_window'), h('p.st-small.st-soft', { style: { margin: '6px 0 0' } }, 'By then: no Israeli income tax on work, up to a yearly limit, through 2030.')]),
    both('What would taxes take?', taxFig('us'), taxFig('il')),
    h('p.st-small.st-soft.al-what2', {}, 'You don\'t need to know this one. I work it out from your pay.'),
    both('What would you spend a month?', [bare('What you spend a month in the US', 'usSpend', { after: 'All of it, roughly. Not taxes.' }), dunno('usSpend')], h('p.al-fig', {}, R.ready ? [money(Math.round(R.il.spend)), h('small', {}, `${ils(R.il.spend * R.rate)}, added up below`)] : h('small', {}, 'Added up from the lines below')), [usPicks('usSpend', SPEND), []]),
    fold('lines', 'Break the spending down', h('p.st-small.st-soft', {}, 'The US side is your total, split the usual way. The Israel side is my starting guess. Change what you know.'),
      lines.map(([k]) => [both(NAMES[k], bare(`${NAMES[k]} in the US, a month`, `us_${k}`), ilCost(k, NAMES[k]), [usPicks(`us_${k}`, US_LINE[k]), ilShares(k)]), WHAT[k] ? h('p.st-small.st-soft.al-what2', {}, WHAT[k]) : null]))));
  // ---- 4. only in one country: what I did with it, and what to do about it
  const only = (title, how, doing, field = null) => (!field ? h('details.al-only', { open: open.has(`only_${title}`), onToggle: e => { if (e.target.open) open.add(`only_${title}`); else open.delete(`only_${title}`); } }, h('summary', {}, h('strong', {}, title), h('span.al-size', {}, how)), h('p.st-small', {}, doing)) : h('div.al-only', {}, h('div.al-askhead', {}, h('strong', {}, title), h('span.al-size', {}, how)), h('p.st-small', {}, doing), field));
  const perMonth = v => `${money(Math.round(v))} a month`, usPaid = sc === 'remote' || sc === 'partSide';
  const onlyCard = h('div.st-card', { id: 'only' }, part(4, 'Only in one place'), h('div.al-two', {},
    h('div', {}, h('h3.al-where', {}, h('i.il'), 'Only in Israel'),
      only('The shekel', 'Your call', 'Dollars turn into shekels at this rate.', rateField()),
      only('Arnona, the city tax', 'Your call', 'Renters pay it. Ask the city for the new immigrant discount, up to 90% off for 12 months.', bare('Arnona, a month', 'arnona', { unit: '₪', after: 'A month' })),
      only('Sal klita', 'Your call', 'A one-time cash grant for new immigrants. I add it to your savings. Kids add more.', bare('Sal klita, once', 'grant', { unit: '₪', after: 'One time. Type 0 to leave it out.' })),
      only('The move itself', 'Your call', 'Shipping, deposits, furniture. I take it out of your savings.', [box('What the move costs, once', 'moveCost', MOVE), dunno('moveCost')]),
      only('Health care', 'Counted', 'Basic cover comes out of a health tax, already in the tax line. You just pick a health fund when you land.'),
      only('Pension', R.pensionUsd > 0 ? 'Counted' : 'Not this time', R.pensionUsd > 0 ? `Jobs there take it out of your pay: ${perMonth(R.pensionUsd)}. It stays yours.` : 'Israeli jobs take 6% of pay for one. It only shows up if you take a job there.')),
    h('div', {}, h('h3.al-where', {}, h('i.us'), 'Only in the US'),
      only('US taxes follow you', 'Counted', R.ready ? `Citizens file every year, wherever they live. From Israel I count ${perMonth(sec('T').rows.find(r => r.key === 'usStill').il)}. Plan on an accountant who does both countries.` : 'Citizens file every year, wherever they live. I count what you\'d still owe.'),
      only('Social Security', usPaid ? 'Counted' : 'Stops', usPaid ? 'You keep paying in on US income, so you keep building credit for later.' : 'With an Israeli paycheck you stop paying in, so you stop building credit. Check how many years you have on ssa.gov.'),
      only('State tax', 'Counted', 'I drop it once you move. Your state may not agree until you really cut ties: home, license, voting.'),
      only('401(k) and IRA', 'Not counted', 'You can leave them where they are. Before you go, ask the company if it keeps customers with an address in Israel, and skip Israeli funds: the IRS taxes them harshly.'),
      only('Your US health plan', 'Counted', 'It\'s in the Health line, and it stops when you go. Keep it until your Israeli cover starts.'))));
  const rare = fold('rare', 'Fine tuning, for you or an accountant',
    choice('Which year in Israel should the answer show?', 'year', YEARS),
    taxed ? choice('Your own Israeli tax credit points', 'resident', [[S.resident.man, `A man: ${S.resident.man}`], [S.resident.woman, `A woman: ${S.resident.woman}`]]) : null,
    sc === 'remote' ? choice('How Israel sees your US pay', 'remoteTreat', [['israeli', 'Israeli income: the work is done there'], ['foreign', 'Foreign income: exempt for 10 years']], { help: 'Work you do while living there usually counts as Israeli.' }) : null,
    h('div.al-two', {}, box('A partner\'s or other money in the US, a month after tax', 'otherUs', OTHER), box('The same in Israel, a month after tax', 'otherIl', OTHER_IL, { unit: '₪' })),
    usPaid || sc === 'none' ? box('Israeli health tax and National Insurance on US-paid income, a month', 'niOther', NI, { unit: '₪', help: sc === 'none' ? 'Not worked out for someone with no income.' : 'Worked out for you. Type a number only to replace it.' }) : null,
    box('US tax you\'d still owe a year from Israel', 'usTaxAbroad', US_TAX, { help: 'Worked out for you. Type a number only if an accountant gave you a better one.' }));
  const plain = s => s.rows.map(r => row(r, { fadeUs: false, fadeIl: status(`il_${r.key}`) === 'Guess' }));
  const cards = [card('I', 'Income', 'What comes in before tax', null, plain), card('T', 'Taxes', 'What each country takes', null, plain), card('E', 'Expenses', 'What life costs', null, plain), card('D', 'Debts', 'What you owe, in dollars', null, plain), card('A', 'Assets', 'What you have to lean on', null, plain), h('div.st-card', {}, rare)];
  // ---- what the answer means for the goals they tapped
  const goalPicture = () => { const G = R.ready && goals.length ? aliyahGoals(input(), api.ref, IL) : null; if (!G) return null; const run = aliyahLongRun(input(), api.ref, IL, { age }), wait = v => (v == null ? 'not on this plan' : v > 240 ? '20+ years' : v < 24 ? `${Math.ceil(v)} months` : `${(v / 12).toFixed(1)} years`), cut = v => (v <= 0 ? 'no room' : `${Math.floor(v * 100)}% less`), stay = v => (v == null ? 'add savings' : v > 120 ? '10+ years' : `${Math.floor(v)} months`);
    const say = { afford: ['Can you afford it?', `${money(Math.round(G.us.left))} left a month`, `${money(Math.round(G.il.left))} left a month`, G.il.left >= 0 ? 'Yes, on these numbers. Your bills there are covered.' : 'Not yet. Cheaper rent or more pay would close it fastest.'],
      keep: ['Keeping more of your pay', money(Math.round(R.us.left + R.us.spend + R.us.debt)), money(Math.round(R.il.left + R.il.spend + R.il.debt)), 'What reaches you each month after taxes, before any bills.'],
      later: ['Having more when you\'re older', run.ready ? `${short(run.stay)} at ${run.to}` : 'pick work first', run.ready ? `${short(run.go)} at ${run.to}` : 'pick work first', 'If you invest what\'s left each month.'],
      home: ['Buying a home', wait(G.us.homeMonths), wait(G.il.homeMonths), `How long to save a first ${money(G.homeStart)} toward one.`],
      less: ['Working less', cut(G.us.slack), cut(G.il.slack), 'How much pay you could give up and still cover the bills.'],
      safe: ['A cushion', stay(G.us.runway), stay(G.il.runway), 'How long your savings would carry you with no pay at all.'],
      family: ['Visiting family', 'you\'re here', G.il.trips > 0 ? `${G.il.trips > 12 ? '12+' : G.il.trips} trips a year` : 'no room yet', `What your leftover money could buy, at about ${money(G.flight)} a trip.`],
      kids: ['Raising kids', has(G.us.kids) ? perMonth(G.us.kids) : 'add kids above', has(G.il.kids) ? perMonth(G.il.kids) : 'add kids above', 'School and childcare. The Israel side is a guess until you ask a school.'] };
    return h('div.st-card', { id: 'pic-goals' }, h('h2', { style: { marginTop: 0 } }, 'What this means for what you want'), h('div.al-cols.al-colhead', {}, h('span', {}, h('i.us'), 'US'), h('span', {}, h('i.il'), 'Israel')),
      goals.map(g => { const [t, us, il, note] = say[g]; return h('div.al-side', {}, h('h3', {}, t), h('div.al-cols', {}, h('p.al-fig', {}, us), h('p.al-fig', {}, il)), h('p.st-small.st-soft', { style: { margin: 0 } }, note)); })); };
  // ---- the pictures
  const monthPicture = () => { if (!R.ready) return null; const at = (l, k) => sec(l).rows.find(r => r.key === k), rows = [['Taxes', R.us.tax, R.il.tax], ...sec('E').rows.filter(r => r.key !== 'arnona').map(r => [r.label, r.us, r.il + (r.key === 'home' ? at('E', 'arnona')?.il ?? 0 : 0)]), ...(R.us.debt ? [['Debt payments', R.us.debt, R.il.debt]] : []), ...(R.pensionUsd ? [['Into a pension', null, R.pensionUsd]] : []), ['Left over', Math.max(0, R.us.left), Math.max(0, R.il.left)]];
    return h('div.st-card', { id: 'pic-month' }, h('h2', { style: { marginTop: 0 } }, 'Where would your money go each month?'), key(), pairs(rows.map(([label, us, il]) => ({ label, us, il })), { note: R.us.left < 0 || R.il.left < 0 ? 'Where more goes out than comes in, left over shows as $0.' : null })); };
  const yearPicture = () => { if (!R.ready || sc === 'none') return null; const Y = aliyahYears(input(), api.ref, IL), a = Y[0], z = Y.at(-1);
    return h('div.st-card', { id: 'pic-years' }, h('h2', { style: { marginTop: 0 } }, 'What happens to your taxes over time?'), key('US today'), h('p', {}, z.tax - a.tax > 1 ? `You'd pay about ${money(Math.round(a.tax))} a month in the first year. By year 6 the new immigrant help is over and it's about ${money(Math.round(z.tax))}.` : `You'd pay about ${money(Math.round(a.tax))} a month in the first year and about ${money(Math.round(z.tax))} by year 6.`),
      pairs([{ label: 'US today', us: R.us.tax, il: null }, ...Y.map(y => ({ label: y.year === 6 ? 'Year 6 on' : `Year ${y.year}`, us: null, il: y.tax }))]),
      fold('yeartable', 'What you\'d have left each year', table(['Israel', 'Taxes a month', 'Left a month'], Y.map(y => ({ cells: [y.year === 6 ? 'Year 6 on' : `Year ${y.year}`, money(Math.round(y.tax)), money(Math.round(y.left))] }))))); };
  const agePicture = () => { const run = R.ready ? aliyahLongRun(input(), api.ref, IL, { age }) : { ready: false };
    if (!run.ready) return R.ready && sc === 'none' ? h('div.st-card', {}, h('h2', { style: { marginTop: 0 } }, 'The long run, by age'), h('p.st-soft', { style: { marginBottom: 0 } }, 'Pick the work you expect to have in Israel at the top to see this.')) : null;
    const marks = [run.age, ...[25, 30, 35, 40, 45, 50, 55, 60].filter(a => a > run.age + 2 && a < run.to - 2 && (run.to - run.age <= 25 || a % 10 === 0)), run.to], pt = a => run.points.find(q => q.age === a), gap = v => (Math.abs(v) < 500 ? 'Even' : `${short(Math.abs(v))} ${v > 0 ? 'more' : 'less'}`);
    const later = [run.age, ...AGES.filter(a => a > run.age && a < run.to - 4)].slice(0, 6).map(a => [a, aliyahLongRun(input(), api.ref, IL, { age, moveAge: a })]);
    return [h('div.st-card', { id: 'pic-age' }, h('h2', { style: { marginTop: 0 } }, 'How does it add up as you get older?'), h('p', {}, `If you invest what's left each month, by ${run.to} you'd have about ${short(run.stay)} staying here, or ${short(run.go)} living there.`), key('Stay in the US', 'Move to Israel'), byAge(run),
      run.stayOut != null || run.goOut != null ? h('p.st-small', {}, [run.stayOut != null ? `Staying, spending passes pay and the savings are used up at ${run.stayOut}.` : '', run.goOut != null ? ` Moving, spending passes pay and the savings are used up at ${run.goOut}.` : ''].join('').trim()) : null,
      table(['Age', 'Stay', 'Move', 'Moving leaves you'], marks.map(a => { const q = pt(a); return { cells: [String(a), short(q.stay), short(q.go), gap(q.go - q.stay)] }; })),
      h('p.st-small.st-soft', { style: { marginBottom: 0 } }, `Everything left over each month, and your Israeli pension saving, is invested at ${Math.round(run.realReturn * 100)}% a year after inflation. In today's dollars, with pay and costs staying level. A 401(k) match and an Israeli employer's pension share are not counted. A picture of the choice, not a forecast.`)),
      h('div.st-card', { id: 'pic-when' }, h('h2', { style: { marginTop: 0 } }, 'What if you go later?'), h('p.st-small', {}, `What you'd have at ${run.to}, depending on when you move.${val('window') ? ' Only going now gets you the no-income-tax years.' : ''}`),
        pairs([{ label: 'Never move', us: run.stay, il: null }, ...later.map(([a, q]) => ({ label: a === run.age ? `Now, at ${a}` : `At ${a}`, us: null, il: q.go }))]))]; };
  const ratePicture = () => { if (!R.ready) return null; const rows = VIEWS.map(([t, v, n]) => { const q = aliyahOf(input({ rate: v ?? two(FX.rate) }), api.ref, IL); return { cells: [t, `₪${n.toFixed(2)}`, `${short(Math.abs(q.diffYear))} ${q.diffYear < 0 ? 'less' : 'more'}`] }; });
    return h('div.st-card', { id: 'pic-rate' }, h('h2', { style: { marginTop: 0 } }, 'What if the shekel moves?'), table(['Rate', 'To $1', 'Israel, a year'], rows),
      h('p.st-small.st-soft', {}, `Over the past year a dollar bought between ₪${FX.year.low.toFixed(2)} and ₪${FX.year.high.toFixed(2)}; over ten years, between ₪${FX.decade.low.toFixed(2)} and ₪${FX.decade.high.toFixed(2)}. If you earn dollars, a higher number is good news for you.`),
      fold('rateyears', 'The average, year by year', table(['Year', 'Shekels to $1'], [...FX.byYear].reverse().map(y => ({ cells: [String(y.year), `₪${y.average.toFixed(2)}`] }))))); };
  // ---- what to look up, the biggest dollars first
  const ASK = {
    pay: ['Your real US pay', 'It\'s on last year\'s W-2 or tax return.'], spend: ['What you really spend', 'Add up last month\'s bank and card statements. One month is enough to start.'],
    home: ['Real rents in the city you want', 'Look at a few listings the size you need, with utilities and internet.', 'Yad2 rentals', 'https://www.yad2.co.il/realestate/rent'],
    salary: ['What your job really pays there', 'Ask two people who do your work in Israel, or a recruiter. Ask for the monthly pay before tax.'],
    part: ['What the part-time job really pays', 'Ask someone who does it. Get the monthly pay before tax.'],
    side: ['How much of your own work will come with you', 'Which clients would stay? Count only those.'],
    remote: ['Will your job let you work from Israel, at the same pay?', 'Ask your employer in writing. Some say no, and some cut pay. This is what a 20% cut would do.'],
    window: [val('window') ? 'Do you really qualify for the 0% tax years?' : `Could you move by ${S.windowTo}?`, 'It goes by when your life moves to Israel, not only the flight.', 'Nefesh B\'Nefesh tax update', 'https://www.nbn.org.il/?p=112875'],
    insurance: ['Do you get the National Insurance break for Americans?', 'Ask the local National Insurance office for it in writing.', 'How it works', 'https://israellaw.info/articles/bituach-leumi-foreigners-israel'],
    state: ['Will your state stop taxing you?', 'New York and some others can keep going if it still looks like home. Ask an accountant what you have to cut.'],
    food: ['A real week of groceries', 'Ask a friend there for last month\'s total.'], car: ['Will you need a car?', 'A car costs several times what a bus and train pass does.'],
    kids: ['School and childcare prices', 'Ask the school or preschool you would use. Full-time private preschool is the big one.'], health: ['Health fund add-on plans', 'Ask a health fund what its extra plan costs at your age.'],
    rest: ['Everything else you spend on', 'Clothes, fun, trips home, gifts. Flights back to the US add up.'], arnona: ['Arnona, the city tax', 'Ask the landlord for the last bill, and ask the city about the new immigrant discount.', 'The discount', 'https://www.nbn.org.il/life-in-israel/government-services/rights-and-benefits/arnona-reduced-municipal-tax/'],
    rate: ['The shekel', 'You cannot look this one up ahead of time. Leave room for it to move.'], moveCost: ['What the move itself costs', 'Get one shipping quote, and add deposits and furniture.'],
    grant: ['Your exact sal klita', 'The amount depends on age and family.', 'The calculator', 'https://www.nbn.org.il/life-in-israel/government-services/rights-and-benefits/sal-klita-calculator/'],
  };
  const jump = f => { if (/^(il|us)_/.test(f)) open.add('lines'); if (f === 'niOther') open.add('rare'); api.render(); const el = $(`f_${f}`) ?? $(f === 'window' ? 'c_window' : 'only'); el?.scrollIntoView({ block: 'center' }); if (el?.tagName === 'INPUT') el.focus({ preventScroll: true }); };
  const size = q => (q.dollars >= 3000 ? 'Big' : q.dollars >= 600 ? 'Medium' : 'Small'), about = v => money(v >= 1000 ? Math.round(v / 100) * 100 : Math.round(v / 10) * 10);
  const lookCard = () => { if (!R.ready) return null; const looked = m.looked || {}, all = aliyahLookUps({ ...input(), guessed: { usGross: status('usGross') === 'Guess', usSpend: !has(m.usSpend) } }, api.ref, IL, FX).filter(q => q.dollars >= 50), done = q => !!looked[q.id], worry = { money: ['moveCost', 'grant'], work: ['remote', 'salary', 'part', 'side'], housing: ['home', 'arnona'], taxes: ['window', 'insurance', 'state'] }[m.worry] ?? [], mine = q => worry.includes(q.id),
      todo = all.filter(q => !done(q)).sort((a, b) => mine(b) - mine(a)), did = all.filter(done), few = { curious: 2, thinking: 3, going: 8 }[m.sure] ?? 5;
    const mark = q => { put({ looked: { ...looked, [q.id]: !done(q) } }); api.render(); };
    const line = q => { const [title, how, name, url] = ASK[q.id]; return h(`li.al-ask${done(q) ? '.did' : ''}`, {}, h('div.al-askhead', {}, h('strong', {}, title), h('span.al-worth', {}, h('b', {}, about(q.dollars)), h('small', {}, q.once ? 'one time' : 'a year'))),
      done(q) ? null : h('p.st-small', {}, h(`span.al-size.${size(q).toLowerCase()}`, {}, size(q)), mine(q) ? h('span.al-size', {}, 'Your worry') : null, ' ', how, url ? [' ', h('a', { href: url, target: '_blank', rel: 'noopener noreferrer' }, name), '.'] : null),
      h('div.st-row', {}, done(q) || q.id === 'state' ? null : btn(q.id === 'window' ? 'Change my answer' : 'Put in my number', () => jump(q.field), 'slim'), btn(done(q) ? 'Put it back on the list' : 'Done, I checked', () => mark(q), 'slim'))); };
    const said = h('span.st-small', { role: 'status' }, ''), text = () => ['What to look up before moving to Israel (most money first):', ...todo.map((q, i) => `${i + 1}. ${ASK[q.id][0]} (up to ${about(q.dollars)}${q.once ? ', one time' : ' a year'}). ${ASK[q.id][1]}`)].join('\n');
    const copy = async () => { try { await navigator.clipboard.writeText(text()); said.textContent = 'Copied.'; } catch { said.replaceChildren(h('textarea', { readonly: '', rows: '8', 'aria-label': 'Your list', style: { width: '100%' } }, text())); } };
    return h('div.st-card', { id: 'lookups' }, h('h2', { style: { marginTop: 0 } }, 'What should you look up first?'), h('p', {}, todo.length ? 'You don\'t need to figure this all out today. Start at the top. The dollar amount is roughly how much that one thing could change your answer.' : 'You checked everything on the list.'),
      h('ol.al-asks', {}, todo.slice(0, few).map(line)), todo.length > few ? fold('morelook', `${todo.length - few} more`, h('ol.al-asks', { start: String(few + 1) }, todo.slice(few).map(line))) : null,
      did.length ? fold('didlook', `Checked (${did.length})`, h('ul.al-asks', {}, did.map(line))) : null, todo.length ? h('div.st-row', { style: { marginTop: '10px' } }, btn('Copy my list', copy, 'slim'), said) : null); };
  const picHost = h('div', { id: 'pictures' }, goalPicture(), monthPicture(), yearPicture(), agePicture(), ratePicture(), lookCard());
  const C = IL, src = (label, sure, urls) => h('li.st-small', {}, h('strong', {}, label), `: ${sure}. `, urls.map((u, i) => [i ? ', ' : '', h('a', { href: u, target: '_blank', rel: 'noopener noreferrer' }, new URL(u).hostname.replace(/^www\./, ''))]));
  const sources = h('div.st-card', {}, h('h2', { style: { marginTop: 0 } }, 'Where the numbers come from'),
    h('p.st-small', {}, `Israeli figures are for tax year ${C.taxYear}. Each one names its source and how sure it is. "Secondary" means other sites agree and the Tax Authority's own table still has to be read.`),
    fold('src', 'The sources, one by one', h('ul.al-np', {},
      src('Income tax bands', `${C.incomeTax.confidence.bands20and31}; the other bands: ${C.incomeTax.confidence.otherBands}; the extra tax on high incomes: ${C.incomeTax.surtax.confidence}`, C.incomeTax.sources),
      src('Credit points and the new immigrant schedule', `${C.creditPoints.confidence}; the resident's own points: ${C.creditPoints.residentBase.confidence}`, C.creditPoints.sources),
      src('The 0% rate for new arrivals', C.olimZeroRate.confidence, C.olimZeroRate.sources),
      src('The 10-year exemption on foreign income', C.foreignIncomeExemption.confidence, C.foreignIncomeExemption.sources),
      src('National Insurance and health tax, salaried', C.nationalInsurance.confidence, C.nationalInsurance.sources),
      src('National Insurance on income US Social Security is paid on', C.nationalInsurance.usOlimExemption.confidence, C.nationalInsurance.usOlimExemption.sources),
      src('US tax from Israel', C.usAbroad.confidence, C.usAbroad.sources),
      src('Starting prices in Israel', C.startingPrices.confidence, C.startingPrices.sources),
      src('Sal klita', C.salKlita.confidence, C.salKlita.sources),
      src('The exchange rate', `European Central Bank reference rates, ${dayWords(FX.date)}`, ['https://frankfurter.dev/']),
      src('Pension from pay', C.other.pensionEmployeeTypical.confidence, [C.other.pensionEmployeeTypical.source])),
      h('p.st-small', {}, `Prices in Israel carry ${Math.round(C.other.vat.rate * 100)}% VAT. It is already inside whatever you type for a cost.`),
      h('p.st-small', {}, 'The US side uses the plan\'s 2026 federal brackets, Social Security and Medicare, New York where tapped, and the Child Tax Credit. Your US spending is split the way typical monthly lines split; change any line under Expenses.'),
      h('p.st-small', {}, 'The order is D.A.I.T.E.: Debts, Assets, Income, Taxes, Expenses, with Food, Accommodation and Transportation first, the same as the rest of Stress Less About Money.')),
    h('p.st-small.st-soft', { style: { marginBottom: 0 } }, 'Education, not tax advice. A move between two tax systems is worth an hour with an accountant who works in both.'));
  const carry = h('div.st-card', { id: 'carry' }, h('h2', { style: { marginTop: 0 } }, 'Come back to it later'), h('p.st-small', {}, KEEP),
    h('div.st-row', {}, copyLink(api)));
  const main = $('main');
  // leaving a box brings the rest of the page up to date, a beat later so a tap on a button still lands first
  if (!main.dataset.live) { main.dataset.live = '1'; main.addEventListener('focusout', e => { if (e.target.tagName === 'INPUT') setTimeout(() => { if (dirty && document.activeElement?.tagName !== 'INPUT') api.render(); }, 250); }); }
  main.replaceChildren(hero, goalCard, bothCard, sideCard, onlyCard, roughCard, answer, picHost, h('h2.al-over', {}, 'Want to see every number?'), h('p.st-soft', {}, 'US next to Israel, line by line, with the math. You don\'t have to.'), ...cards, sources, carry);
  if (first) $(first)?.closest('.in')?.classList.add('st-pulse');
}
Promise.all([fetch('data/sources/israel-2026.json').then(r => r.json()), savedRate()]).then(([il, fx]) => { IL = il; FX = fx; return boot('aliyah', draw); }).then(api => {
  document.title = 'US vs Israel: what does the move do to my money?: Stress Less About Money';
  // the day's rate arrives a moment later; never redraw under someone's typing
  if (DAILY) todaysRate(FX).then(fx => { if (fx.date === FX.date && fx.rate === FX.rate) return; FX = fx; if (document.activeElement?.tagName === 'INPUT') dirty = true; else api.render(); });
});
