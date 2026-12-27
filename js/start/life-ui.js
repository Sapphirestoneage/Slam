// SPDX-License-Identifier: AGPL-3.0-only
// The Lifetime plan screen (start.html): the year-by-year plan from js/math/lifetime.js, with scenario blocks to layer on, the
// choices about the future, and the stress tests. It only shows what the engine returns. The choices and blocks are
// this screen's own (kept in the browser beside the plan, not in the household file yet: QUESTIONS.md).
import { h } from '../ui/dom.js';
import { fmt as fmt0 } from '../math/result.js';
const fmt = { ...fmt0, pct: v => fmt0.pct(v).replace(/\.0%$/, '%') }; // 22%, not 22.0%: a whole percent reads as one
import { lifeOf, leastOf, stressOf, strategiesOf, fillsOf, claimsOf, cliffsOf, taxNowOf, DEFAULTS } from '../lifetime/inputs.js';
import { STRATEGIES, FILLS } from '../math/lifetime.js';
import { LC_MARKET, lcUntil } from '../math/lifechange.js';
import { lifeChart } from './charts-ui.js';
import { waysCard } from './ways-ui.js';

const money = v => fmt.money(Math.round(v / 100) * 100);
const TEMPLATES = [
  { kind: 'kid', name: 'A kid', years: 18, field: 'spending', ask: 'What it adds a year', picks: [10000, 15000, 20000, 25000] },
  { kind: 'off', name: 'Time off work', years: 1, field: 'spending', ask: 'What a year without pay costs you', picks: [30000, 45000, 60000] },
  { kind: 'part', name: 'Part-time work', years: 5, field: 'income', ask: 'What it pays a year', picks: [10000, 20000, 30000] },
  { kind: 'home', name: 'A home down payment', years: 1, field: 'once', ask: 'How much', picks: [30000, 60000, 100000] },
  { kind: 'big', name: 'A big trip or purchase', years: 1, field: 'once', ask: 'How much', picks: [5000, 10000, 25000] },
];
let cache = { key: null, life: null, extra: {} };
const openFolds = new Set(); // which choices are unfolded: kept across a change, so a tap inside one does not close it

// The numbers a plan is guessing, by name, each with its way to answer it. A guess is never shown as the person's own.
export function guessNote(L, { go, btn }) {
  const amount = g => `about ${fmt.money(Math.round(g.amount / 100) * 100)}${g.per ? ` ${g.per}` : ''}`, said = L.guesses.map(g => `${g.label} (${amount(g)})`);
  return L.guesses.length || L.left ? h('div.st-guess', { role: 'note', style: { margin: '10px 0' } },
    L.guesses.length ? [h('p', { style: { margin: '0 0 8px', fontWeight: 700 } }, `This uses ${L.guesses.length === 1 ? 'a guess' : `${L.guesses.length} guesses`}, not your own ${L.guesses.length === 1 ? 'number' : 'numbers'}: ${said.length > 1 ? `${said.slice(0, -1).join(', ')} and ${said.at(-1)}` : said[0]}. ${L.guesses.length === 1 ? 'It is' : 'They are'} typical for your age.`),
      h('div.st-row', {}, L.guesses.map(g => btn(`Put in ${g.label}`, () => go('numbers', { q: g.key }), 'slim')))] : null,
    L.left ? h('p', { style: { margin: L.guesses.length ? '8px 0 0' : 0 } }, L.left) : null) : null;
}

export function lifeScreen({ pl, store, ref, hist, mine, remember, render, go, btn, chip, credit, views, flash }) {
  const s = { ...DEFAULTS, ...(mine().life || {}) };
  const choose = patch => { remember({ life: { ...(mine().life || {}), ...patch } }); render(); };
  const key = JSON.stringify([s, store.doc._rev, store.doc.updatedAt]);
  if (cache.key !== key) cache = { key, life: lifeOf(pl, store.doc, ref, hist, s), extra: {} };
  const L = cache.life, lazy = (name, f) => (cache.extra[name] ??= f());
  if (!L.ready) return [h('div.st-card.hero', {}, h('div.st-eyebrow', {}, 'Lifetime plan'), h('h1', {}, 'This needs your spending first'), btn('Answer it', () => go('numbers', { q: 'spending' }), 'primary'))];
  const guessed = guessNote(L, { go, btn }), U = lcUntil(L.x), end = U.age; // the plan's last year: the couple's is the year the younger one reaches it
  if (L.age == null) return [h('div.st-card.hero', {}, h('div.st-eyebrow', {}, 'Lifetime plan'), h('h1', {}, 'No age works yet on these numbers'), guessed,
    h('p', { style: { marginBottom: 0 } }, `From any stopping age up to 80, with what is left over each month today, the money does not last to ${U.text}. Spending less, earning more, or a scenario like part-time work changes that. Try the sliders on See it.`))];
  const own = s.retireAge != null, st = STRATEGIES.find(x => x.id === s.strategy);
  // The least that lasts from this age, on a steady market: the same figure Plan, Goals gives. What the plan would hold
  // that day is a different number, so each is said by its own name.
  const least = lazy('least', () => leastOf(L, ref)), atLeast = least == null ? '' : least < 50 ? `Nothing more is needed to last to ${end} ${LC_MARKET}.` : `The least that lasts from ${L.retired ? 'today' : `age ${L.age}`} to ${end}, ${LC_MARKET}: about ${fmt.money(Math.round(least / 1000) * 1000)}.`;
  const history = L.safe?.replay ? `Run through every stretch of market history since ${hist.first}, it held in ${fmt.pct(L.safe.replay.success)} of them.` : null;
  const hero = L.retired ? h('div.st-card.hero', {},
    h('h1.st-eyebrow', {}, 'Lifetime plan'), h('div.st-soft', {}, `From today, at ${L.age}, ${LC_MARKET}, your money`),
    h('div.st-big', {}, L.run.ok ? `lasts to age ${end}` : `runs short at ${L.run.ranOutAge}`), guessed,
    L.run.ok && U.partnerAge ? h('p', {}, `Your partner is ${U.partnerAge} then: the plan runs until the younger of you gets there.`) : null, history ? h('p', {}, history) : null,
    h('p', { style: { fontWeight: 700 } }, `You have ${money(L.need)} invested. ${atLeast}`))
    : h('div.st-card.hero', {},
    h('h1.st-eyebrow', {}, 'Lifetime plan'), h('div.st-soft', {}, own ? 'If you stop work at' : 'Work can become optional at'),
    h('div.st-big', {}, `age ${L.age}`), h('div.st-soft', {}, own ? 'The age you picked.' : L.safe?.replay ? 'On market history.' : `${LC_MARKET[0].toUpperCase()}${LC_MARKET.slice(1)}.`), guessed,
    own ? h('p', {}, L.run.ok ? `On a steady market the money lasts to ${U.text}.` : `On a steady market the money runs short at ${L.run.ranOutAge}.`, L.safe.age != null ? ` History would have carried age ${L.safe.age}.` : '')
      : L.safe?.replay ? h('p', {}, `Planned one year at a time to ${U.text}, then run through every stretch of market history since ${hist.first}. It held in ${fmt.pct(L.safe.replay.success)} of them. On a steady market it would be age ${L.smooth.age}${L.guesses.length || s.strategy !== 'fixed' ? '' : ', the age Plan, Goals in the full app shows'}.`)
        : h('p', {}, `This is the age a steady market gives. Run through every stretch of market history since ${hist.first}, no stopping age up to 80 held often enough yet on these numbers. More left over each month changes that.`),
    h('p', { style: { fontWeight: 700 } }, `By then you would have about ${money(L.need)}. ${atLeast} The 25 times rule, money that lasts for good, says ${money(L.rule25)}.`),
    h('div.st-row', {}, h('span.st-small', { style: { fontWeight: 700 } }, 'Try another age:'), [-2, 2, 5].filter(d => L.age + d >= L.x.age).map(d => chip(`${L.age + d}`, false, () => choose({ retireAge: L.age + d }))), own ? btn('Back to the age history carries', () => choose({ retireAge: null }), 'slim') : null));

  // ---- scenario blocks
  const blocks = s.blocks || [], put = list => choose({ blocks: list, retireAge: null });
  const edit = (id, patch) => put(blocks.map(b => (b.id === id ? { ...b, ...patch, toAge: (patch.fromAge ?? b.fromAge) + (patch.years ?? b.years) - 1 } : b)));
  const step = (label, value, onMinus, onPlus) => h('span.st-step', {}, h('button', { type: 'button', 'aria-label': `${label}: less`, onClick: onMinus }, '−'), h('span', {}, value), h('button', { type: 'button', 'aria-label': `${label}: more`, onClick: onPlus }, '+'));
  const blockRow = b => { const t = TEMPLATES.find(x => x.kind === b.kind), amount = b[t.field];
    return h('div.st-block', {}, h('div.st-row.end', {}, h('strong', {}, b.name), btn('Remove', () => put(blocks.filter(x => x.id !== b.id)), 'slim')),
      h('div.st-row', {}, step('Starts at age', `Age ${b.fromAge}`, () => edit(b.id, { fromAge: Math.max(pl.age, b.fromAge - 1) }), () => edit(b.id, { fromAge: Math.min(89, b.fromAge + 1) })),
        t.field === 'once' ? null : step('For how long', `${b.years} ${b.years === 1 ? 'year' : 'years'}`, () => edit(b.id, { years: Math.max(1, b.years - 1) }), () => edit(b.id, { years: Math.min(40, b.years + 1) }))),
      h('div.st-small', { style: { fontWeight: 700, margin: '8px 0 6px' } }, t.ask), h('div.st-chips', {}, t.picks.map(v => chip(money(v), amount === v, () => edit(b.id, { [t.field]: v })))),
      amount ? null : h('p.st-small.st-soft', { style: { margin: '6px 0 0' } }, 'Pick an amount to add it to the plan.')); };
  const add = t => put([...blocks, { id: `b${Date.now().toString(36)}`, kind: t.kind, name: t.name, fromAge: Math.min(89, pl.age + 5), years: t.years, toAge: Math.min(89, pl.age + 5) + t.years - 1 }]);
  const scenarios = h(`div.st-card${flash === 'scenarios' ? '.flash' : ''}`, {}, h('div.st-eyebrow', {}, 'Scenarios'), h('h2', {}, 'Layer your life on top'),
    h('p.st-soft.st-small', {}, `Add a stretch of life, set when it starts and how long it lasts, ${L.retired ? 'and see how long the money lasts with it' : 'and the age above moves'}. Stack as many as you like.`),
    blocks.map(blockRow), h('div.st-chips', { style: { marginTop: '10px' } }, TEMPLATES.filter(t => !(L.retired && t.kind === 'off')).map(t => h('button.st-chip', { type: 'button', onClick: () => add(t) }, `+ ${t.name}`))));

  // ---- choices, each folded; the heavier comparisons are worked out when opened
  const fold = (id, title, body) => h('details.st-fold.st-stmt', { open: openFolds.has(id) ? true : null, onToggle: e => { if (e.target.open && !openFolds.has(id)) { openFolds.add(id); render(); } else if (!e.target.open) openFolds.delete(id); } }, h('summary', {}, title), openFolds.has(id) ? body() : null);
  const opt = (on, title, lines, onPick) => h('button.st-opt', { type: 'button', 'aria-pressed': on ? 'true' : 'false', onClick: onPick }, h('b', {}, title), lines.filter(Boolean).map(l => h('span', {}, l)));
  const choices = h('div.st-card', {}, h('div.st-eyebrow', {}, 'Choices'), h('h2', {}, 'How the free years work'),
    fold('strategy', `How you take money out: ${st.name}`, () => h('div', {}, h('p.st-small.st-soft', {}, L.retired ? 'Each one shows how often it lasted in market history, and the deepest cut it ever asked for.' : 'Each one shows the age history would have carried, what you would have by then, and the deepest cut it ever asked for.'),
      h('div.st-opts', {}, lazy('strategies', () => strategiesOf(L, ref, hist)).map(x => opt(s.strategy === x.id, x.name, [L.retired ? (x.lasted == null ? null : `Held in ${fmt.pct(x.lasted)} of market history`) : x.age == null ? 'No age works' : `Age ${x.age}, with ${money(x.need)} by then`, x.deepestCut == null ? null : x.deepestCut >= 0.999 ? 'Never a cut' : `Deepest cut: to ${fmt.pct(x.deepestCut)} of your spending`, x.plain], () => choose({ strategy: x.id, retireAge: null })))), credit('guardrails'))),
    fold('ss', `Social Security: claim at ${s.claimAge}`, () => h('div', {}, h('div.st-opts', {}, lazy('claims', () => claimsOf(pl, store.doc, ref, hist, s)).map(c => opt(s.claimAge === c.claimAge, `Claim at ${c.claimAge}`, [`About ${money(c.yearly / 12)} a month`, c.replace?.value != null ? `Replaces about ${fmt.pct(c.replace.value)} of your pay today` : null, L.retired || c.age == null ? null : `Work optional at ${c.age}`], () => choose({ claimAge: c.claimAge, retireAge: null })))),
      h('p.st-small.st-soft', { style: { margin: '8px 0 0' } }, 'An estimate from your pay today and the age you stop. Stopping sooner lowers it. The share it replaces is the benefit a year over your pay before taxes a year, today\'s dollars on both sides; the rest of the gap is what savings and other income cover.'))),
    fold('two', s.partnerGap == null ? 'Planning for: just me' : `Planning for: two of us (${s.partnerGap === 0 ? 'same age' : `${Math.abs(s.partnerGap)} ${s.partnerGap < 0 ? 'younger' : 'older'}`})`, () => h('div', {},
      h('div.st-chips', {}, [[null, 'Just me'], [0, 'Two, same age'], [-2, '2 years younger'], [-5, '5 younger'], [-10, '10 younger'], [2, '2 older'], [5, '5 older']].map(([v, l]) => chip(l, (s.partnerGap ?? null) === v, () => choose({ partnerGap: v, retireAge: null })))),
      s.partnerGap != null ? [h('h3', { style: { marginTop: '12px' } }, 'Their Social Security a month, in today\'s dollars'), h('div.st-chips', {}, [0, 1000, 1500, 2000, 2500, 3000].map(v => chip(v ? fmt.money(v) : 'None', (s.partnerSs ?? 0) === v, () => choose({ partnerSs: v, retireAge: null })))),
        h('p.st-small.st-soft', {}, 'Your spending, savings and investments above are already the household\'s. This adds their benefit, joint taxes, and their years.')] : null)),
    fold('tax', `Taxes in the free years: ${(FILLS.find(f => f.id === String(s.fill))?.name ?? 'No conversions').toLowerCase()}`, () => h('div', {},
      (t => (t ? h('p.st-small', { style: { fontWeight: 700 } }, `This year your next dollar of pay lands in the ${fmt.pct(t.rate)} federal bracket.`, t.room != null ? ` ${money(t.room)} more fits before the ${fmt.pct(t.nextRate)} one.` : '') : null))(taxNowOf(pl, store.doc, ref)),
      h('p.st-small.st-soft', {}, 'In low-income years you can move taxed-later money into Roth at a low rate. It then comes out tax-free, and after five years without the early penalty. Each choice below is the same plan, side by side. Money left that is still to be taxed is worth less than it looks: whoever takes it out pays the tax then.'),
      h('div.st-opts', {}, lazy('fills', () => fillsOf(L, ref)).map(f => opt(String(s.fill) === f.id, f.name, [
        `Paid over your life: ${money(f.cost)}`, [f.tax > 0.5 ? `income tax ${money(f.tax)}` : null, f.medicare > 0.5 ? `extra Medicare premium ${money(f.medicare)}` : null, f.penalties > 0.5 ? `early penalties ${money(f.penalties)}` : null].filter(Boolean).join(', ') || null,
        f.id === 'none' ? 'The others are measured against this one.' : f.converted < 0.5 ? 'Nothing to move on these numbers.' : f.payback != null ? `Ahead from age ${f.payback}. ${money(Math.max(0, f.saves))} less paid by ${end}.` : `${money(Math.max(0, -f.saves))} more paid by ${end} on these numbers.`,
        `Left at ${end}: ${money(f.end)}${f.endTaxedLater > 0.5 ? `, ${money(f.endTaxedLater)} of it still to be taxed` : ', none of it still to be taxed'}`, f.plain], () => choose({ fill: f.id })))),
      (marks => (marks.length ? [h('h3', { style: { marginTop: '12px' } }, 'Dates to know on this plan'), h('ul.st-small', { style: { margin: '0', paddingLeft: '18px' } }, marks.map(m => h('li', {}, h('b', {}, `Age ${m.age}: `), { seasoned: `the first ${money(m.amount)} you moved to Roth can come out with no early penalty.`, credit: 'income is over the line for the Marketplace credit this year, so cover is full price.', medicare: 'Medicare starts. Marketplace cover and its credit end.', claim: `Social Security starts, about ${money(m.amount / 12)} a month.`, extra: `Medicare costs about ${money(m.amount)} more this year, set by income two years earlier. Income just under the line avoids all of it.`, rmd: `required withdrawals start, about ${money(m.amount)} that year, taxed whether you need the money or not.` }[m.id])))] : null))(lazy('cliffs', () => cliffsOf(L))),
      h('h3', { style: { marginTop: '12px' } }, 'Health cover a month before 65, each person (the full price)'), h('div.st-chips', {}, [0, 400, 600, 900, 1200].map(v => chip(v ? fmt.money(v) : 'Not counted', s.health === v, () => choose({ health: v, retireAge: null })))),
      s.health ? [h('h3', { style: { marginTop: '12px' } }, 'The Marketplace credit on that cover'), h('div.st-chips', {}, [[true, 'Count it'], [false, 'Leave it out']].map(([v, l]) => chip(l, (s.aca !== false) === v, () => choose({ aca: v, retireAge: null })))), h('p.st-small.st-soft', {}, 'The credit shrinks as income rises and ends past four times the poverty line, so a low-income year before 65 costs much less for cover.')] : null, credit('rothLadder'))),
    fold('spend', `Spending later in life: ${s.eras ? 'eases with age' : 'stays the same'}`, () => h('div', {}, h('div.st-opts', {}, opt(s.eras, 'Eases with age', [`Full to ${ref.retirementPhases.slowGoAge}, then ${fmt.pct(ref.retirementPhases.slowGo)}, then ${fmt.pct(ref.retirementPhases.noGo)} from ${ref.retirementPhases.noGoAge}`], () => choose({ eras: true, retireAge: null })), opt(!s.eras, 'Stays the same', [`The same spending every year to ${end}`], () => choose({ eras: false, retireAge: null }))), credit('eras'))),
    fold('mix', `Your mix: ${fmt.pct(s.stocks)} stocks`, () => h('div', {}, h('p.st-small.st-soft', {}, 'Used for the history test only. The rest is in bonds.'), h('div.st-chips', {}, [0.6, 0.8, 1].map(v => chip(`${fmt.pct(v)} stocks`, s.stocks === v, () => choose({ stocks: v, retireAge: null })))))));

  // ---- stress test
  const stress = lazy('stress', () => stressOf(L, ref, hist)), R = stress.replay, n = R.cycles.length, good = n - R.failed.length;
  const stressCard = h(`div.st-card${flash === 'stress' ? '.flash' : ''}`, {}, h('div.st-eyebrow', {}, 'Stress test'), h('h2', {}, `${L.retired ? `From ${L.age}` : `Stopping at ${L.age}`}: held in ${good} of ${n} stretches of real history`),
    h('p', {}, `Every start year from ${R.from} on, with the markets that really followed. `, R.failed.length ? `It came up short starting in ${R.failed.slice(0, 8).join(', ')}${R.failed.length > 8 ? ' and others' : ''}. The hardest start was ${R.worst.start}.` : 'It never came up short.'),
    h('p', {}, `Shuffled: the same real years in random order, ${stress.shuffle.runs.toLocaleString('en-US')} times. It held in ${fmt.pct(stress.shuffle.success)}.`),
    h('p.st-small.st-soft', { style: { marginBottom: 0 } }, 'The past is not a forecast. It shows what this plan would have lived through.'), credit('replay'));

  return [hero,
    L.notes.length ? h('div.st-card', {}, L.notes.map(nt => h('p.st-small.st-soft', { style: { margin: '0 0 6px' } }, nt))) : null,
    h('div.st-card', {}, h('div.st-eyebrow', {}, 'Year by year'), h('h2', {}, `Your money from now to ${end}`), views('life', [['chart', 'Chart', () => lifeChart(L.run, L.age, L.retired ? 'Today' : undefined)], ['table', 'Numbers', () => h('div.st-rows', {}, h('div.st-srow3.head', {}, h('span', {}, 'Age'), h('span', {}, 'Spent from it'), h('span', {}, 'Money left')), L.run.years.filter((r, i) => i === 0 || i === L.run.years.length - 1 || r.age % 5 === 0 || r.age === L.age).map(r => h('div.st-srow3', {}, h('span', {}, `${r.age}${r.age === L.age ? (L.retired ? ' (today)' : ' (work optional)') : ''}`), h('span', {}, r.spend != null ? money(Math.round(r.spend)) : ''), h('strong', {}, money(Math.round(r.total))))))]]),
      h('p.st-small.st-soft', { style: { margin: '8px 0 0' } }, 'This picture is the steady-market path. If it ends with a lot left over, that margin is what carried the plan through the hard stretches of history below.')),
    scenarios, choices, waysCard({ L, ref, hist, s, save: compare => remember({ life: { ...(mine().life || {}), compare } }), chip, btn }), stressCard,
    h('div.st-row', {}, btn('Sharpen it', () => go('sharpen'), 'primary'), btn('See all your numbers', () => go('all')))];
}
