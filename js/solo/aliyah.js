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
import { aliyahOf, aliyahStart, aliyahLongRun, aliyahYears, aliyahLookUps, ils, ALIYAH_SCENARIOS, ALIYAH_LINES } from '../math/aliyah.js';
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
const KOSHER = [[0, 'Nothing extra'], [0.1, '10% more'], [0.2, '20% more'], [0.3, '30% more'], [0.5, '50% more']];
const YEARS = [[1, '1st'], [2, '2nd'], [3, '3rd'], [4, '4th'], [5, '5th'], [6, 'Later']];
const open = new Set(), openRows = new Set(); // which folds are open, kept across redraws (not saved)
let IL = null, FX = null, dirty = false; // dirty: a box was typed in since the last redraw, so the rows below are a beat behind

function draw(api) {
  foot(); const step = $('step'); if (step) step.textContent = 'On its own'; dirty = false;
  const m = api.mine().aliyah || {}, put = patch => api.remember({ aliyah: { ...(api.mine().aliyah || {}), ...patch } });
  const plan = { takeHome: onFile(api.store.doc, 'income', { ref: api.ref }).takeHome ?? null, ...onFile(api.store.doc, 'cash') };
  const filing = m.filing ?? 'Single', kids = m.kids ?? 0, sc = m.scenario ?? 'remote';
  const S = aliyahStart({ ...plan, filing, kids, usSpend: m.usSpend ?? null }, api.ref, IL); // the starting amounts: every one a Guess
  const D = { filing: 'Single', place: 'none', kids: 0, scenario: 'remote', year: 1, window: false, resident: S.resident.man, usGross: S.usGross, savings: S.savings,
    remoteTreat: 'israeli', landing: 6, kosher: false, kosherUs: 0, kosherIl: 0, self: false, age: 30, rate: Math.round(FX.rate * 100) / 100, arnona: S.arnona, grant: S.grant, ...Object.fromEntries(ALIYAH_LINES.flatMap(([k]) => [[`us_${k}`, S.spend[k]], [`il_${k}`, S.ilSpend[k]]])) };
  const val = k => m[k] ?? D[k] ?? null;
  const status = k => (has(m[k]) ? (m.close?.[k] ? 'Close' : m.guess?.[k] ? 'Guess' : 'Exact') : has(D[k]) ? (k.startsWith('us_') || k === 'rate' ? 'Close' : 'Guess') : null); // a US line is a share of the total the person typed
  const lines = ALIYAH_LINES.filter(([k]) => k !== 'kids' || kids > 0);
  // which starting amounts this answer rests on
  const taxed = sc !== 'none' && !(sc === 'remote' && val('remoteTreat') === 'foreign');
  const used = ['self', 'filing', 'place', 'kids', 'scenario', 'year', 'usGross', 'arnona', ...(has(val('savings')) ? ['savings', 'grant'] : []), ...(taxed ? ['resident', 'window'] : []), ...(sc === 'remote' ? ['remoteTreat'] : []), ...(sc === 'none' ? ['landing'] : []),
    ...lines.flatMap(([k]) => [`us_${k}`, `il_${k}`])];
  const guesses = () => used.filter(k => status(k) === 'Guess');
  const input = (over = {}) => {
    const cur = api.mine().aliyah || {}, live = aliyahStart({ ...plan, filing, kids, usSpend: cur.usSpend ?? null }, api.ref, IL).spend,
      v = k => (k in over ? over[k] : cur[k] ?? (k.startsWith('us_') ? live[k.slice(3)] : D[k]) ?? null); // read fresh: a second box typed in before a redraw keeps the first
    return { rate: v('rate'), filing: v('filing'), place: v('place'), stateTax: v('stateTax'), kids: v('kids'), usGross: v('usGross'), otherUs: v('otherUs'), otherIl: v('otherIl'), scenario: sc,
      remoteGross: v('remoteGross'), remoteTreat: v('remoteTreat'), self: !!v('self'), grant: v('grant'), salary: v('salary'), partPay: v('partPay'), side: v('side'), niOther: v('niOther'), resident: v('resident'), year: v('year'), window: v('window'),
      usTaxAbroad: v('usTaxAbroad'), debt: v('debt'), savings: v('savings'), moveCost: v('moveCost'), landing: v('landing'), kosher: !!v('kosher'), kosherUs: v('kosherUs'), kosherIl: v('kosherIl'), arnona: v('arnona'),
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
    if (!A.ready) { const want = [has('usGross' in over ? over.usGross : val('usGross')) ? null : 'what you earn', has((api.mine().aliyah || {}).usSpend) ? null : 'what you spend in a month', ...A.needs.map(t => ({ 'the Israeli salary': 'what the job in Israel pays', 'the part-time pay': 'what the part-time job pays', 'the side income': 'what your own work brings in' })[t] ?? t).filter(t => t !== 'your US pay' && !t.endsWith(' in the US'))].filter(Boolean);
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

  // ---- an expense row's two boxes: dollars in the US, shekels (or a share of the US amount) in Israel
  const costEdit = (k, label) => { const ik = `il_${k}`, cur = m[ik] ?? null, st = status(ik);
    const el = h('input', { type: 'text', inputmode: 'decimal', autocomplete: 'off', id: `f_${ik}`, 'aria-label': `${label} in Israel, shekels a month`, placeholder: st === 'Guess' && has(val(ik)?.ils) ? val(ik).ils.toLocaleString('en-US') : '0', value: st !== 'Guess' && has(cur?.ils) ? Number(cur.ils).toLocaleString('en-US') : '',
      onInput: e => { const n = e.target.value.replace(/[^\d.]/g, ''), v = n === '' || n === '.' ? null : { ils: Number(n) }; set(ik, v); dirty = true; typed({ [ik]: v }); }, onKeydown: e => { if (e.key === 'Enter') e.target.blur(); } });
    return h('div.al-two', {}, box(`${label} in the US, a month`, `us_${k}`, US_LINE[k]),
      h('div.st-field', {}, h('div.st-flabel', {}, `${label} in Israel, a month `, st ? tag(st) : h('span.st-later', {}, 'To fill')),
        h('div.al-boxrow', {}, h('div.st-box.narrow', {}, h('div.in', {}, h('span', {}, '₪'), el))),
        h('div.st-chips', { style: { marginTop: '8px' } }, SHARES.map(([v, text]) => chip(text, val(ik)?.of === v, () => tap(ik, { of: v }, 'close'))), k === 'health' ? chip('₪0: basic cover only', cur?.ils === 0, () => tap(ik, { ils: 0 })) : null),
        h('div.st-small.st-soft', { style: { marginTop: '4px' } }, k === 'health' ? 'Basic cover in Israel is paid through the health tax, on the Taxes rows. This is add-on plans, dental and medicine.' : k === 'home' ? 'Rent, utilities, internet and phone. Arnona, the city tax, has its own row. Rent moves this most: Jerusalem and Tel Aviv run well above Haifa and Be\'er Sheva.' : k === 'kids' ? 'A school and childcare allowance for the family. Full-time private preschool can run several thousand shekels a child.' : 'Type shekels, or tap a share of your US amount.')));
  };
  const arnonaEdit = () => box('Arnona (city tax), a month', 'arnona', ARNONA, { unit: '₪', help: 'A round guess. It depends on the city and the size of the home, and new immigrants can ask for up to 90% off for 12 months.' });

  // ---- the page
  // one pulse: the first thing still needed (its card is opened)
  const first = !has(val('usGross')) ? 'f_usGross' : !has(m.usSpend) && !R.ready ? 'f_usSpend' : sc === 'salary' && !has(m.salary) ? 'f_salary' : (sc === 'part' || sc === 'partSide') && !has(m.partPay) ? 'f_partPay' : sc === 'partSide' && !has(m.side) ? 'f_side' : null;
  const workBoxes = () => [
    sc === 'salary' ? box('The Israeli salary a month, before tax', 'salary', SALARY, { unit: '₪' }) : null,
    sc === 'part' || sc === 'partSide' ? box('The part-time pay a month, before tax', 'partPay', PART, { unit: '₪' }) : null,
    sc === 'partSide' ? box('Coaching, freelance or other work of your own, a month', 'side', SIDE, { unit: '₪', help: 'What is left after the costs of doing it, before tax.' }) : null,
    sc === 'none' ? choice('Months with no income', 'landing', [[3, '3'], [6, '6'], [9, '9'], [12, '12']]) : null];
  const hero = h('div.st-card.hero', {}, h('h1', {}, 'Thinking about moving to Israel?'),
    h('p', { style: { marginBottom: 0 } }, 'Let\'s see what it could do to your money. Give me two numbers and a few taps. Guesses are fine, and you can change anything later.'));
  // the day's rate by itself, or a longer view, or a typed one
  const two = v => Math.round(v * 100) / 100, dayWords = d => new Date(`${d}T12:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
  const VIEWS = [['Today', null, FX.rate], ['Past year, average', two(FX.year.average), FX.year.average], ['Past 10 years, average', two(FX.decade.average), FX.decade.average]];
  const rateField = () => h('div', {}, box('How many shekels is a dollar?', 'rate', [], { unit: '₪' }),
    h('div.st-chips.al-under', {}, VIEWS.map(([t, v, n]) => chip(`${t}: ₪${n.toFixed(2)}`, v === null ? !has(m.rate) : m.rate === v, () => tap('rate', v)))),
    h('p.st-small.st-soft', {}, `${DAILY ? 'This updates by itself each day. ' : ''}Last updated ${dayWords(FX.date)}.`));
  const part = (n, title, ...kids) => h('section.al-step', {}, h('h2', {}, h('span.al-n', { 'aria-hidden': 'true' }, String(n)), title), kids);
  const startCard = h('div.st-card', { id: 'start' },
    part(1, 'Your money today',
      h('div.al-two', {}, box('What do you earn a year?', 'usGross', GROSS, { help: 'Before tax, everyone in the household.' }), box('What do you spend a month?', 'usSpend', SPEND, { help: 'All of it: rent, food, car, insurance, fun. A rough number is fine.' })),
      h('div.al-two', {}, choice('How do you get paid?', 'self', [[false, 'A job (W-2)'], [true, 'I work for myself']]), choice('Where do you live now?', 'place', [['NYC', 'New York City'], ['NY', 'Elsewhere in New York'], ['other', 'Another state'], ['none', 'A state with no income tax']])),
      val('place') === 'other' ? box('Your state income tax a year', 'stateTax', STATE, { help: 'It\'s on last year\'s state return. I can only work out New York for you.' }) : null),
    part(2, 'Who\'s going?',
      h('div.al-two', {}, choice('Who\'s moving?', 'filing', [['Single', 'Just me'], ['Married jointly', 'Me and my spouse'], ['Head of household', 'Me and my kids']]), choice('How many kids at home?', 'kids', [[0, 'None'], [1, '1'], [2, '2'], [3, '3'], [4, '4']])),
      box('How old are you?', 'age', AGES, { unit: '', fmt: v => String(v) })),
    part(3, 'Your life there', scenarios(), workBoxes(),
      choice('When would you go?', 'window', [[true, `By ${S.windowTo}`], [false, 'Later than that']], { help: `It matters: settle there by ${S.windowTo} and you pay no Israeli income tax on work income, up to a yearly limit, through 2030.` }),
      rateField()));
  const cards = [
    card('D', 'Debts', 'What you owe keeps being paid, in dollars', box('Debt payments a month, all together', 'debt', OWED, { help: 'Cards, student loans, a car. A US debt is still paid in dollars from Israel.' }), s => s.rows.map(r => row(r, { fadeUs: false, fadeIl: false }))),
    card('A', 'Assets', 'What you have to lean on', [box('Savings you can reach', 'savings', SAVED, { help: status('savings') === 'Guess' ? 'From your plan: checking and savings.' : 'Cash you could spend in the first year. Not retirement accounts.' }),
      box('What the move itself costs, once', 'moveCost', MOVE, { help: 'Shipping, deposits, furniture, documents.' }),
      box('Sal klita, once', 'grant', [], { unit: '₪', help: 'The cash grant for new immigrants, over about the first six months. Children add to it. Type 0 if you will not get it.' })], s => s.rows.map(r => row(r, { fadeUs: status('savings') === 'Guess', fadeIl: soft }))),
    card('I', 'Income', 'What comes in before tax', [
      sc === 'remote' ? choice('How Israel sees that pay', 'remoteTreat', [['israeli', 'Israeli income: the work is done there'], ['foreign', 'Foreign income: exempt for 10 years']], { help: 'New immigrants pay no Israeli tax on foreign income for 10 years. Pay for work done while living in Israel is usually not foreign. A cross-border accountant can settle yours.' }) : null,
      fold('other', 'A partner\'s pay or other money', box('Other money a month in the US, after tax', 'otherUs', OTHER), box('Other money a month in Israel, after tax', 'otherIl', OTHER_IL, { unit: '₪', help: 'One earner is priced on the Israel side. A second earner\'s take-home goes here.' }))],
    s => s.rows.map(r => row(r))),
    card('T', 'Taxes', 'What each country takes from the pay', [
      taxed ? choice('Your own credit points in Israel', 'resident', [[S.resident.man, `A man: ${S.resident.man}`], [S.resident.woman, `A woman: ${S.resident.woman}`]], { help: 'Every resident gets these. The new immigrant points are added on top.' }) : null,
      choice('Which year in Israel to look at', 'year', YEARS, { help: 'New immigrants get extra tax credit points for the first 54 months, and the 0% ceiling falls each year to 2030.' }),
      sc === 'remote' || sc === 'partSide' || sc === 'none' ? box('Health tax and National Insurance on US-paid income, a month', 'niOther', NI, { unit: '₪', help: sc === 'none' ? 'Not worked out for someone with no income.' : 'Worked out for you. Type a number only to replace it.' }) : null,
      box('US tax you still expect to owe a year, living in Israel', 'usTaxAbroad', US_TAX, { help: 'Worked out for you below. Type a number only if an accountant gave you a better one.' })],
    s => s.rows.map(r => row(r))),
    card('E', 'Expenses', 'Food, Accommodation, Transportation, then the rest', [
      choice('Food', 'kosher', [[false, 'Regular'], [true, 'Kosher']], { id: 'kosher' }),
      val('kosher') ? h('div.al-two', {}, choice('Kosher adds, in the US', 'kosherUs', KOSHER), choice('Kosher adds, in Israel', 'kosherIl', KOSHER)) : null,
      val('kosher') ? h('p.st-small.st-soft', {}, 'If your US spending is already kosher, leave the US side at nothing extra.') : null,
      R.ready ? null : h('div.al-rows', {}, lines.map(([k, label]) => h('div.al-pending', {}, h('strong', {}, label), costEdit(k, label))))],
    s => s.rows.map(r => (r.key === 'arnona' ? row(r, { edit: arnonaEdit(), fadeUs: false, fadeIl: false }) : row(r, { edit: costEdit(r.key, r.label), fadeUs: status(`us_${r.key}`) === 'Guess', fadeIl: status(`il_${r.key}`) === 'Guess' || (status(`us_${r.key}`) === 'Guess' && has(m[`il_${r.key}`]?.of)) })))),
  ];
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
  const CARD = { salary: 'start', partPay: 'start', side: 'start', window: 'start', place: 'start', rate: 'start', moveCost: 'sec-A', grant: 'sec-A', niOther: 'sec-T' };
  const jump = f => { const card = CARD[f] ?? 'sec-E', row = f.startsWith('il_') ? f.slice(3) : f; if (card.startsWith('sec-')) open.add(card.slice(4)); if (card === 'sec-E') openRows.add(row); api.render(); const el = $(`f_${f}`) ?? $(card); el?.scrollIntoView({ block: 'center' }); if (el?.tagName === 'INPUT') el.focus({ preventScroll: true }); };
  const size = q => (q.dollars >= 3000 ? 'Big' : q.dollars >= 600 ? 'Medium' : 'Small'), about = v => money(v >= 1000 ? Math.round(v / 100) * 100 : Math.round(v / 10) * 10);
  const lookCard = () => { if (!R.ready) return null; const looked = m.looked || {}, all = aliyahLookUps(input(), api.ref, IL, FX).filter(q => q.dollars >= 50), done = q => !!looked[q.id], todo = all.filter(q => !done(q)), did = all.filter(done);
    const mark = q => { put({ looked: { ...looked, [q.id]: !done(q) } }); api.render(); };
    const line = q => { const [title, how, name, url] = ASK[q.id]; return h(`li.al-ask${done(q) ? '.did' : ''}`, {}, h('div.al-askhead', {}, h('strong', {}, title), h('span.al-worth', {}, h('b', {}, about(q.dollars)), h('small', {}, q.once ? 'one time' : 'a year'))),
      done(q) ? null : h('p.st-small', {}, h(`span.al-size.${size(q).toLowerCase()}`, {}, size(q)), ' ', how, url ? [' ', h('a', { href: url, target: '_blank', rel: 'noopener noreferrer' }, name), '.'] : null),
      h('div.st-row', {}, done(q) || q.id === 'state' || q.id === 'remote' ? null : btn(q.id === 'window' ? 'Change my answer' : 'Put in my number', () => jump(q.field), 'slim'), btn(done(q) ? 'Put it back on the list' : 'Done, I checked', () => mark(q), 'slim'))); };
    const said = h('span.st-small', { role: 'status' }, ''), text = () => ['What to look up before moving to Israel (most money first):', ...todo.map((q, i) => `${i + 1}. ${ASK[q.id][0]} (up to ${about(q.dollars)}${q.once ? ', one time' : ' a year'}). ${ASK[q.id][1]}`)].join('\n');
    const copy = async () => { try { await navigator.clipboard.writeText(text()); said.textContent = 'Copied.'; } catch { said.replaceChildren(h('textarea', { readonly: '', rows: '8', 'aria-label': 'Your list', style: { width: '100%' } }, text())); } };
    return h('div.st-card', { id: 'lookups' }, h('h2', { style: { marginTop: 0 } }, 'What should you look up first?'), h('p', {}, todo.length ? 'You don\'t need to figure this all out today. Start at the top. The dollar amount is roughly how much that one thing could change your answer.' : 'You checked everything. Nice work.'),
      h('ol.al-asks', {}, todo.slice(0, 5).map(line)), todo.length > 5 ? fold('morelook', `${todo.length - 5} smaller things`, h('ol.al-asks', { start: '6' }, todo.slice(5).map(line))) : null,
      did.length ? fold('didlook', `Checked (${did.length})`, h('ul.al-asks', {}, did.map(line))) : null, todo.length ? h('div.st-row', { style: { marginTop: '10px' } }, btn('Copy my list', copy, 'slim'), said) : null); };
  const picHost = h('div', { id: 'pictures' }, monthPicture(), yearPicture(), agePicture(), ratePicture(), lookCard());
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
  main.replaceChildren(hero, startCard, answer, picHost, h('h2.al-over', {}, 'Want to see every number?'), h('p.st-soft', {}, 'Open any of these to check it or change it. You don\'t have to.'), ...cards, sources, carry);
  if (first) $(first)?.closest('.in')?.classList.add('st-pulse');
}
Promise.all([fetch('data/sources/israel-2026.json').then(r => r.json()), savedRate()]).then(([il, fx]) => { IL = il; FX = fx; return boot('aliyah', draw); }).then(api => {
  document.title = 'US vs Israel: what does the move do to my money?: Stress Less About Money';
  // the day's rate arrives a moment later; never redraw under someone's typing
  if (DAILY) todaysRate(FX).then(fx => { if (fx.date === FX.date && fx.rate === FX.rate) return; FX = fx; if (document.activeElement?.tagName === 'INPUT') dirty = true; else api.render(); });
});
