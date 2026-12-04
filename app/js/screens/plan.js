// SPDX-License-Identifier: AGPL-3.0-only
// The plan: where you stand, your next 3 moves with dates, and the path. Views never calculate: every number here
// comes from math/.
import { h, btn, tile, status, bar, mount, math } from '../ui.js?v=1551202c';
import * as store from '../store.js?v=1551202c';
import { steps, answered, debtName, itemName } from '../flow.js?v=1551202c';
import { DEBT_KINDS, ACCOUNT_KINDS } from '../math/rules.js?v=1551202c';
import { leftOver, netWorth, cushion, savingsRate, business, annualFees, utilization, cashInterest, realDebts, rateOf, minimumOf, isHeavy, savedNow, slowLeft } from '../math/picture.js?v=1551202c';
import { ratios } from '../math/ratios.js?v=1551202c';
import { moneyFlow, hubBuffer, labelOf } from '../math/flow.js?v=1551202c';
import { rankGuesses, guesses } from '../math/sharpen.js?v=1551202c';
import { retirement, returnOf, drawOf } from '../math/retire.js?v=1551202c';
import { path, currentStep } from '../math/path.js?v=1551202c';
import { nextMoves, candidates, debtPlan, numberFor } from '../math/moves.js?v=1551202c';
import { focusAll } from '../math/focus.js?v=1551202c';
import { levelCard } from './skills.js?v=1551202c';
import { safety } from '../math/outlook.js?v=1551202c';
import { overTime, whatIfCard, feelCard, calLink, sharpenCard } from './outlook.js?v=1551202c';
import * as auth from '../auth.js?v=1551202c';
import { money, num, pct, dayMonth, monthYear, addMonths } from '../math/fmt.js?v=1551202c';

export function sureness(p, data) {
  const typed = steps(p, data).filter(s => ['amount', 'rate'].includes(s.q.type)).map(s => store.statusOf(s.key));
  const items = [...(p.debts || []), ...(p.accounts || [])].flatMap(x => Object.values(x.st || {}));
  const all = [...typed, ...items];
  const word = guesses(p).length ? 'Rough' : all.every(x => x === 'exact' || x === 'skip') ? 'Exact' : 'Close';
  return { word };
}

export function plan(root, data, go, menu) {
  DATA = data;
  const p = store.get(), now = new Date();
  const missing = steps(p, data).filter(s => !answered(s, p));
  if (missing.length) return go(`q/${missing[0].key}`);
  const left = leftOver(p), nw = netWorth(p), cu = cushion(p), ret = retirement(p), sr = savingsRate(p);
  const steps8 = path(p), cur = currentStep(steps8), moves = nextMoves(p, now), sure = sureness(p, data);
  const sn = savedNow(p), sl = slowLeft(p), at = steps8.indexOf(cur) + 1, f = focusAll(p, now), net = safety(p), again = () => go('plan'), rw = candidates(p, now).find(m => m.id === 'runway');

  mount(root,
    bar('Your plan', null, btn('Menu', menu, 'ghost')),
    h('main', { class: 'plan' },
      f.length ? h('section', { class: 'card came' }, f.map(x => h('div', { class: 'cameline' }, h('div', { class: 'label' }, `You came for: ${x.came}`), h('p', { class: 'lead' }, x.line)))) : null,
      h('section', { class: 'hero' },
        h('div', { class: 'label' }, `Am I okay? · ${sure.word} plan`),
        h('h1', {}, cur ? `You're on step ${at} of ${steps8.length}: ${cur.act.toLowerCase()}.` : 'Every step is done. Work is a choice.'),
        cur ? h('p', { class: 'muted' }, cur.get) : null),
      h('section', { class: 'mv' }, h('h2', {}, moves.length === 3 ? 'Your next 3 moves' : moves.length === 1 ? 'Your next move' : `Your next ${moves.length} moves`), h('ol', { class: 'moves' }, moves.map((m, i) => moveCard(m, i)))),
      levelCard(p, go),
      sharpenCard(p, data, go, now),
      h('section', { class: 'tiles' },
        tile('Left over each month', money(left.v), left.v > 0 ? 'Free to put to work' : 'Needs attention', left.how, left.v > 0 ? 'good' : 'warn'),
        sn.v != null ? tile('Savings rate', pct(sn.v), `What you save now. Could be ${pct(sr.v)}`, `${sn.how} If everything left over got saved: ${sr.how}`) : tile('Savings rate', pct(sr.v), 'If what is left over gets saved', sr.how),
        sl.v != null ? tile('In a slow month', money(sl.v), sl.v >= 0 ? 'Still covered' : 'Comes from your cushion', sl.how) : null,
        rw ? tile('Your cash lasts', `${num(rw.last)} mo`, 'Counting what still comes in', rw.why) : tile('Cushion', `${num(cu.v)} mo`, 'If income stopped today', cu.how),
        tile('Net worth', money(nw.v), nw.v < 0 ? 'A milestone ahead, not a verdict' : 'What you own minus what you owe', nw.how),
        tile('Safety net', `${net.have} of ${net.of}`, 'Protections in place', net.items.map(i => `${i.ok ? '\u2713' : '\u25cb'} ${i.label}`).join('  '), net.have === net.of ? 'good' : ''),
        tile('Work optional', ret.fiAge ? `Age ${Math.round(ret.fiAge)}` : 'Not yet in view', ret.fi ? `Goal: ${money(ret.fi)} invested` : '', ret.how, ret.onTrack ? 'good' : '')),
      feelCard(p, again),
      overTime(p, now),
      whatIfCard(p, again, now),
      ratioCard(p, go),
      flowCard(p),
      btn('See your statements: net worth, cash flow, key dates', () => go('statements'), 'ghost wide'),
      debtCard(p, left.v),
      bizCard(p),
      h('section', { class: 'card' }, h('h2', {}, 'The path'),
        h('ol', { class: 'path' }, steps8.map(s => h('li', { class: s.state }, h('span', { class: 'dot' }), h('div', {}, h('strong', {}, s.act), h('small', {}, `${s.name}${s.state === 'skip' ? ' · doesn’t apply' : s.state === 'later' ? ' · back to this once you have a job' : s.state === 'unknown' ? ' · needs a number' : ''}`)))))),
      sharpen(p, go),
      answers(p, data, go),
      keep(),
      h('p', { class: 'muted small' }, `Numbers are in today’s dollars. Returns assume ${pct(returnOf(p))} a year after inflation and a ${pct(drawOf(p), 1)} withdrawal rate. Not investment advice.`)));

  // Keep the plan, and a person to look at it with you.
  function keep() {
    const mail = `mailto:stresslessaboutmoney@gmail.com?subject=${encodeURIComponent('Can we look at my SLAM plan together?')}`;
    return h('section', { class: 'card keep' },
      auth.A.user ? null : h('div', {}, h('h2', {}, 'Save your plan'), h('p', { class: 'muted' }, 'Right now it lives only in this browser. A free account keeps it on every device.'), btn('Save my plan', () => go('signin'), 'primary wide')),
      h('h2', {}, 'Want a coach to look at it with you?'),
      h('p', { class: 'muted' }, auth.A.user ? 'Your saved plan can be shared with your coach from the menu.' : 'Save it first, then your coach can open the same plan.'),
      h('a', { class: 'btn ghost wide', href: mail }, 'Talk it through with a coach'),
      btn('Print or save as PDF', () => window.print(), 'link noprint'));
  }

  function moveCard(m, i) {
    const mark = how => { store.change(pp => { pp.done[m.id] = how; pp.log.push({ at: new Date().toISOString(), move: m.id, how }); }, `${how === 'done' ? 'Done' : 'Doesn\u2019t apply'}: ${m.title}`);
      const k = how === 'done' && numberFor(store.get(), m.id);
      go(k ? `q/${k}?from=done&m=${m.id}` : 'plan');
    };
    return h('li', { class: `move${i === 0 ? ' pulse' : ''}` },
      h('div', { class: 'mhead' }, h('strong', {}, m.title), h('span', { class: 'pill date' }, m.date ? `by ${when(m.date)}` : 'after move 1')),
      h('p', {}, m.why),
      m.id === 'payday' ? null : h('div', { class: 'row' }, btn('I did this', () => mark('done'), 'primary small'), calLink(m), btn('Doesn’t apply to me', () => mark('na'), 'ghost small')));
  }
}

const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

function debtCard(p, left) {
  const ds = realDebts(p);
  if (!ds.length) return null;
  const plan = debtPlan(p);
  const when = id => plan.debts.find(d => d.id === id)?.doneAt;
  const order = [...ds].sort((a, b) => rateOf(b) - rateOf(a));
  return h('section', { class: 'card' }, h('h2', {}, 'Your debts, in payoff order'),
    h('ul', { class: 'list' }, order.map(d => h('li', {},
      h('div', {}, h('strong', {}, cap(debtName(p, d))), h('small', {}, `${[d.inst, pct(rateOf(d), 1), d.kind === 'mortgage' ? 'in Home spending' : `${money(minimumOf(d))} a month`].filter(Boolean).join(' · ')}${isHeavy(d) ? ' · heavy' : ''}`)),
      h('div', { class: 'r' }, h('strong', {}, money(d.bal)), h('small', {}, when(d.id) ? `gone ${monthYear(addMonths(new Date(), when(d.id)))}` : 'needs a bigger payment'))))),
    utilization(p).v != null ? h('p', { class: 'muted small' }, `Credit used: ${pct(utilization(p).v)} of your limits${utilization(p).v > 0.3 ? '. Under 30% helps your score.' : '.'}`) : null,
    annualFees(p).total ? h('p', { class: 'muted small' }, `Card annual fees: ${money(annualFees(p).total)} a year across ${annualFees(p).cards.length} ${annualFees(p).cards.length === 1 ? 'card' : 'cards'}.`) : null,
    math(`Highest rate first. Each debt gets its minimum; once little e is full, ${money(Math.max(0, left ?? 0))} a month extra goes to the heavy debts in order, and each payment that frees up rolls to the next. Total interest: ${money(plan.interest)}.`));
}

// Guesses, ranked by how much each one can move the plan. The top three show; the rest wait behind a tap.
// Ratios with a benchmark next to each, Traditional or FIRE (one switch, remembered).
function ratioCard(p, go) {
  const mode = p.mode === 'fire' ? 'fire' : 'traditional', rows = ratios(p, mode);
  const seg = h('div', { class: 'seg mini', role: 'group', 'aria-label': 'Benchmarks' },
    [['traditional', 'Traditional'], ['fire', 'FIRE']].map(([k, l]) => h('button', { type: 'button', class: mode === k ? 'on' : '', onclick: () => { store.change(pp => { pp.mode = k; }, `Showing ${l} benchmarks`); go('plan'); } }, l)));
  return h('section', { class: 'card' }, h('div', { class: 'mhead' }, h('h2', {}, 'Your ratios'), seg),
    h('ul', { class: 'list ratios' }, rows.map(r => h('li', {},
      h('div', {}, h('strong', {}, r.label), h('small', {}, `${r.target} \u00b7 ${r.source}`), math(r.how)),
      h('div', { class: 'r' }, h('strong', {}, r.show), r.ok == null ? null : h('span', { class: `pill ${r.ok ? 'exact' : 'guess'}` }, r.ok ? 'In range' : 'Room to grow'))))));
}

// Where the money goes each month, by account: a simple flow from the paycheck through the main hub.
function flowCard(p) {
  const f = moneyFlow(p);
  if (!f) return null;
  const buf = hubBuffer(p);
  return h('section', { class: 'card' }, h('h2', {}, 'Where your money goes each month'),
    h('div', { class: 'flowin' }, h('strong', {}, `Paycheck ${money(f.inflow)}`), h('span', { class: 'arrow' }, '\u2192'), h('strong', {}, f.hub)),
    h('ul', { class: 'flow' }, f.outs.map(o => h('li', {},
      h('div', { class: 'frow' }, h('span', {}, o.label), h('strong', {}, money(o.amt))),
      h('div', { class: 'fbar' }, h('i', { style: `width:${Math.min(100, (100 * o.amt) / f.inflow)}%` })),
      h('small', { class: 'muted' }, `via ${o.via}`)))),
    buf.v ? h('p', { class: 'muted small' }, `Hub floor: keep ${money(buf.v)} in ${labelOf(buf.hub)} so nothing bounces${buf.short ? ` (${money(buf.short)} short now)` : ' (covered)'}.`) : null,
    cashInterest(p).v > 0 ? h('p', { class: 'muted small' }, `Your cash earns about ${money(cashInterest(p).v)} a year in interest.`) : null,
    buf.v ? math(buf.how) : h('p', { class: 'muted small' }, 'Tip: mark your main checking as "Main hub" in What you have to see the flow by account.'));
}

function bizCard(p) {
  const b = business(p);
  if (!b.any) return null;
  const line = (x, kinds, sign) => h('li', {}, h('span', {}, itemName(x, kinds)), h('strong', { class: 'r' }, `${sign}${money(x.bal)}`));
  return h('section', { class: 'card' }, h('h2', {}, `Your business: ${money(b.net)}`),
    h('p', { class: 'muted small' }, 'The business pays these, so they stay out of your cushion, minimums and moves. What it is worth is in your net worth.'),
    h('ul', { class: 'list' }, b.accounts.map(x => line(x, ACCOUNT_KINDS, '')), b.debts.map(x => line(x, DEBT_KINDS, '-'))));
}

function sharpen(p, go) {
  const ranked = rankGuesses(p);
  if (!ranked.length) return null;
  const label = g => (g.item ? `${g.field === 'rate' ? 'Rate on' : 'Balance of'} ${itemName(g.item, g.path[0] === 'debts' ? DEBT_KINDS : ACCOUNT_KINDS)}` : steps(p, DATA).find(s => s.key === g.key)?.ask ?? g.key);
  const to = g => (g.item ? `q/${g.path[0]}?from=plan` : `q/${g.key}?from=plan`);
  const row = g => h('li', {}, h('div', {}, h('strong', {}, label(g)), h('small', {}, g.why)), btn('Make it exact', () => go(to(g)), 'ghost small'));
  const top = ranked.filter(g => g.score > 0).slice(0, 3), rest = ranked.filter(g => !top.includes(g));
  return h('section', { class: 'card' }, h('h2', {}, top.length ? 'Make these exact first' : 'Your guesses'),
    h('p', { class: 'muted small' }, top.length ? 'Guesses are fine. These are the ones that can change your plan, so they are worth looking up.' : 'None of your guesses changes the plan much. They can stay guesses.'),
    h('ul', { class: 'list' }, top.map(row)),
    rest.length ? h('details', {}, h('summary', {}, `${rest.length} more guesses that barely move it`), h('ul', { class: 'list' }, rest.map(row))) : null);
}

const when = d => (d.getFullYear() === new Date().getFullYear() ? dayMonth(d) : monthYear(d));
let DATA = null;

function answers(p, data, go) {
  const show = s => {
    if (s.q.type === 'ledger') { const xs = p[s.q.list] || []; return xs.length ? `${xs.length} added` : 'None'; }
    const v = store.valueOf(s.key);
    if (s.q.type === 'rate') return v == null ? '-' : pct(v, 2);
    if (s.q.type === 'amount') return v == null ? 'Estimated' : s.q.unit === 'years' ? String(v) : money(v);
    const labels = Object.fromEntries((s.q.options || []).map(([k, l]) => [k, l]));
    return Array.isArray(v) ? v.map(x => labels[x]).join(', ') : labels[v] ?? '-';
  };
  return h('details', { class: 'card' }, h('summary', {}, 'Change my answers'),
    data.rounds.map(r => h('div', {}, h('div', { class: 'label' }, r.title),
      h('ul', { class: 'list' }, steps(p, data).filter(s => s.round === r.id).map(s =>
        h('li', {}, h('span', {}, s.ask), h('span', { class: 'r' }, show(s), ' ', status(store.statusOf(s.key)), ' ', btn('Change', () => go(`q/${s.key}?from=plan`), 'ghost small'))))))));
}
