// SPDX-License-Identifier: AGPL-3.0-only
// One page for a whole list (debts or accounts). Lines group by bank; tap one to edit it. Each line asks only what fits
// its kind: the bank (from banks that make that kind), a nickname (from that bank's cards), the balance, and for debts the rate (a 0% rate asks about the promo) and the minimum. Every number gets
// Guess / Close / Exact. The add buttons sit under the list.
import { h, btn, chip, status } from '../ui.js?v=8d16545a';
import * as store from '../store.js?v=8d16545a';
import { DEBT_KINDS, ACCOUNT_KINDS, STATUSES, GONE } from '../math/rules.js?v=8d16545a';
import { INST_BY_KIND, CARD_NAMES, PROMO_MONTHS, RATE_CHIPS, RATE_DEFAULT, APY_CHIPS } from '../lists.js?v=8d16545a';
import { hasJobs, jobName, jobPicker, applyJob, reorder } from './jobs.js?v=8d16545a';
import { itemName } from '../flow.js?v=8d16545a';
import { minimumOf, rateOf, afterRate } from '../math/picture.js?v=8d16545a';
import { money } from '../math/fmt.js?v=8d16545a';
import { rough } from './rough.js?v=8d16545a';

const BAL = { debts: [500, 2000, 5000, 10000, 25000], accounts: [0, 500, 2000, 10000, 50000] };
const MINS = [25, 50, 100, 200, 400];
const TOP = { debts: ['card', 'student', 'car', 'mortgage'], accounts: ['checking', 'savings', 'hysa', 'k401', 'roth'] };
const EARNS = ['savings', 'hysa', 'checking'];
const MFEES = [0, 5, 12, 15, 25], MINBALS = [500, 1500, 5000, 10000], BONUSES = [200, 300, 400, 500, 1000];
const OWNERS_ONLY = ['mortgage', 'home'];
const FEES = [0, 95, 250, 325, 550, 695];
const statusesOf = (x, isDebt) => (!isDebt ? STATUSES.accounts : x.kind === 'card' ? STATUSES.card : STATUSES.debt);
const statusName = (x, isDebt) => (statusesOf(x, isDebt).find(([k]) => k === x.status) ?? statusesOf(x, isDebt)[0])[1];
const NO_RATE = ['medical', 'bnpl', 'family'];
const NO_BIZ = ['student', 'mortgage', 'medical', 'family', 'payday', 'k401', 'ira', 'roth', 'hsa', 'home', 'cashhome']; // only personal
const LIMITS = [1000, 5000, 10000, 20000, 35000];
// What a line still needs, ranked. now: only the balance (the plan can't guess it). later: everything with a fair
// stand-in (a blank rate uses the typical one, a blank minimum is estimated) plus bank and fee. Paid off or closed:
// nothing. A $0 balance needs no rate or minimum at all.
export function missing(x, isDebt) {
  const out = { now: [], later: [] };
  if (GONE.includes(x.status)) return out;
  if (typeof x.bal !== 'number') out.now.push('balance');
  const carries = isDebt && !x.pif && !NO_RATE.includes(x.kind) && (x.bal ?? 1) > 0;
  if (carries && (x.promo ? !x.promoEnd : typeof x.rate !== 'number')) out.later.push(x.promo ? 'promo end' : 'rate');
  if (INST_BY_KIND[x.kind]?.length && !x.inst) out.later.push('bank');
  if (isDebt && carries && !x.promo && typeof x.min !== 'number' && !(DEBT_KINDS[x.kind] ?? {}).inSpending) out.later.push('minimum');
  if (x.kind === 'hysa' && typeof x.apy !== 'number') out.later.push('interest rate');
  if (x.apyPromo && !x.apyEnd) out.later.push('promo end');
  if (x.bonus && !x.bonusBy) out.later.push('bonus deadline');
  if (x.kind === 'card' && typeof x.fee !== 'number') out.later.push('annual fee (assumed $0)');
  if (x.kind === 'card' && !x.pif && typeof x.limit !== 'number') out.later.push('credit limit'); // charge cards have no preset limit
  return out;
}
const open = new Set(), more = new Set();
let newId = 0;

const ym = months => { const d = new Date(); d.setMonth(d.getMonth() + months, 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; };

export function ledger(step, p, next) {
  const list = step.q.list, isDebt = list === 'debts', KINDS = isDebt ? DEBT_KINDS : ACCOUNT_KINDS;
  const owner = p.a.home === 'own';
  const wrap = h('div', { class: 'ledger' });
  let all = false, picking = false, ordering = false, filt = null;
  const sel = new Map(); // kinds picked to add, with how many of each
  // Counters are filters: tap once to show only those lines, again to hide them, a third time to clear.
  // Counters are filters. Each tap moves one step: show only those, then hide those, then show all again.
  const tapCounter = key => {
    filt = filt?.key !== key ? { key, mode: 'only' } : filt.mode === 'only' ? { key, mode: 'hide' } : null;
    draw();
  };
  const picked = new Set();
  const empty = x => typeof x.bal !== 'number' && !x.inst && !x.name;
  const count = n => `${n} ${isDebt ? (n === 1 ? 'debt' : 'debts') : n === 1 ? 'account' : 'accounts'}`;
  const removePicked = () => { const n = picked.size; store.change(pp => { pp[list] = pp[list].filter(y => !picked.has(y.id)); }, `Removed ${count(n)}`); picked.clear(); picking = false; draw(); };
  // Pick several kinds, then add them all. Tap a kind to pick 1, then use the stepper (or type a number) for more.
  // Pick kinds to add: tap to pick one, then - and + (or type) for how many.
  const setKind = (k, n) => { n = Math.max(0, Math.min(30, Math.round(n) || 0)); n ? sel.set(k, n) : sel.delete(k); draw(); };
  const addPicked = () => {
    const lines = [...sel.entries()].flatMap(([k, n]) => Array.from({ length: n }, () => ({ id: `${k}${Date.now().toString(36)}${newId++}`, kind: k, st: {} })));
    store.change(pp => { pp[list] = [...(pp[list] || []), ...lines]; pp.a[`${list}_done`] = false; }, `Added ${count(lines.length)}`);
    sel.clear(); open.clear(); if (lines.length === 1) open.add(lines[0].id); draw();
  };
  const edit = (id, fn) => { const it = (store.get()[list] || []).find(y => y.id === id); store.change(pp => { const x = pp[list].find(y => y.id === id); if (x) fn(x); pp.a[`${list}_done`] = false; }, `edit to ${it ? itemName(it, KINDS) : 'a line'}`, true); draw(); };
  const set = (id, f, v, st) => edit(id, x => { x[f] = v; x.st = { ...(x.st || {}), [f]: st }; });

  function draw() {
    const items = store.get()[list] || [];
    const groups = new Map();
    for (const x of items) { const g = `${x.biz ? 'Business · ' : ''}${x.inst || ''}`; if (!groups.has(g)) groups.set(g, []); groups.get(g).push(x); }
    const ready = items.every(x => !missing(x, isDebt).now.length);
    const readyN = items.filter(x => !missing(x, isDebt).now.length).length;
    const done = items.filter(x => { const m = missing(x, isDebt); return !m.now.length && !m.later.length; }).length;
    const counts = new Map();
    for (const x of items) counts.set(statusName(x, isDebt), (counts.get(statusName(x, isDebt)) || 0) + 1);
    const is = (x, key) => { const m = missing(x, isDebt); return key === 'ready' ? !m.now.length : key === 'done' ? !m.now.length && !m.later.length : key === 'todo' ? m.now.length + m.later.length > 0 : statusName(x, isDebt) === key; };
    const shown = filt ? items.filter(x => (filt.mode === 'only') === is(x, filt.key)) : items;
    for (const [g, xs] of [...groups]) { const keep = xs.filter(x => shown.includes(x)); keep.length ? groups.set(g, keep) : groups.delete(g); }
    const counter = (key, text, cls = '') => h('button', { type: 'button', class: `pill filter ${cls}${filt?.key === key ? ` ${filt.mode}` : ''}`, 'aria-pressed': filt?.key === key ? 'true' : 'false', onclick: () => tapCounter(key) }, text);
    const kinds = Object.entries(KINDS).filter(([k]) => (owner || !OWNERS_ONLY.includes(k)) && (all || TOP[list].includes(k)));
    if (ordering) {
      wrap.replaceChildren(reorder(items, x => itemName(x, KINDS), ids => store.change(pp => { pp[list] = ids.map(id => pp[list].find(y => y.id === id)); }, 'New order saved'), () => { ordering = false; draw(); }));
      return;
    }
    wrap.replaceChildren(...[
      items.length > 1 ? h('div', { class: 'row pickbar' },
        picking
          ? [btn('Select empty ones', () => { items.filter(empty).forEach(x => picked.add(x.id)); draw(); }, 'ghost small'),
             btn(picked.size ? `Remove (${picked.size})` : 'Remove', removePicked, 'primary small', { disabled: picked.size ? null : true }),
             btn('Cancel', () => { picking = false; picked.clear(); draw(); }, 'link')]
          : [btn('Select to remove', () => { picking = true; open.clear(); draw(); }, 'ghost small'), btn('Reorder', () => { ordering = true; open.clear(); draw(); }, 'ghost small')]) : null,
      items.length ? h('div', { class: 'counters' },
        counter('ready', `${readyN} of ${items.length} ready`, readyN === items.length ? 'exact' : 'guess'),
        counter('done', `${done} fully complete`),
        items.length - done ? counter('todo', `${items.length - done} with details left`) : null,
        [...counts.entries()].map(([k, n]) => counter(k, `${n} ${k.toLowerCase()}`))) : null,
      filt ? h('div', { class: 'row filtbar' }, h('span', { class: 'muted small' }, `${filt.mode === 'only' ? 'Showing only' : 'Hiding'}: ${filt.key === 'ready' ? 'ready' : filt.key === 'done' ? 'fully complete' : filt.key === 'todo' ? 'details left' : filt.key.toLowerCase()} (${shown.length} of ${items.length} shown)`), btn('Clear', () => { filt = null; draw(); }, 'link'))
        : items.length > 2 ? h('p', { class: 'muted small hint' }, 'Tap a count to see only those. Tap it again to hide them.') : null,
      [...groups.entries()].sort(([a], [b]) => (a ? 0 : 1) - (b ? 0 : 1) || a.localeCompare(b)).map(([inst, xs]) =>
        h('section', { class: 'group' },
          h('div', { class: 'ghead' }, h('strong', {}, inst === 'Business · ' ? 'Business · bank not picked yet' : inst || 'Bank not picked yet'), h('span', { class: 'muted small' }, `${xs.length} · ${money(xs.reduce((s, x) => s + (x.bal ?? 0), 0))}`)),
          xs.map(item))),
      nudge(items),
      h('div', { class: 'label' }, `${items.length ? 'Add more' : 'Pick every kind you have'}: tap, then set how many`),
      h('div', { class: 'adds' }, kinds.map(([k, v]) => sel.get(k)
        ? h('span', { class: 'stepper' }, h('span', { class: 'sname' }, `\u2713 ${v.name}`),
            h('button', { type: 'button', class: 'btn ghost small', 'aria-label': `One fewer ${v.name}`, onclick: () => setKind(k, sel.get(k) - 1) }, '\u2212'),
            h('input', { type: 'text', inputmode: 'numeric', class: 'num count', value: String(sel.get(k)), 'aria-label': `How many ${v.name}`, onchange: e => setKind(k, +e.target.value) }),
            h('button', { type: 'button', class: 'btn ghost small', 'aria-label': `One more ${v.name}`, onclick: () => setKind(k, sel.get(k) + 1) }, '+'))
        : btn(`+ ${v.name}`, () => setKind(k, 1), 'ghost small add')), all ? null : btn('More kinds', () => { all = true; draw(); }, 'link')),
      sel.size ? (n => btn(`Add ${n} ${isDebt ? (n === 1 ? 'debt' : 'debts') : n === 1 ? 'account' : 'accounts'}`, addPicked, 'primary wide pulse'))([...sel.values()].reduce((a, b) => a + b, 0)) : null,
      sel.size ? null : items.length
        ? btn(ready ? 'Done, next' : 'Fill in what each one needs first', () => { store.change(pp => { pp.a[`${list}_done`] = true; }); next(); }, 'primary wide', { disabled: ready ? null : true })
        : [btn(step.q.none, () => { store.change(pp => { pp[list] = []; pp.a[`${list}_done`] = true; }); next(); }, 'ghost wide'), rough(list, next)]].flat(2).filter(Boolean));
  }

  function item(x) {
    const isOpen = open.has(x.id), kind = KINDS[x.kind] ?? Object.values(KINDS).pop(), need = missing(x, isDebt);
    const tag = need.now.length ? `Needs: ${need.now.join(', ')}` : need.later.length ? `Ready · to confirm: ${need.later.join(', ')}` : '\u2713 Complete';
    const same = (store.get()[list] || []).filter(y => y.kind === x.kind && !y.name && !y.inst);
    const label = itemName(x, KINDS) + (!x.name && !x.inst && same.length > 1 ? ` #${same.indexOf(x) + 1}` : '');
    const rate = isDebt && typeof x.bal === 'number' ? ` · ${x.pif ? 'paid in full' : x.promo ? '0% promo' : `${+(rateOf(x) * 100).toFixed(2)}%`}` : '';
    const head = h('button', { class: 'ihead', type: 'button', 'aria-expanded': String(isOpen), onclick: () => { isOpen ? open.delete(x.id) : open.add(x.id); draw(); } },
      h('span', {}, h('strong', {}, label), h('small', {}, [x.name || x.inst ? kind.name : kind.sub || '', x.biz ? 'Business' : '', x.status && !GONE.includes(x.status) ? statusName(x, isDebt) : '', jobName(x) ? `\u2605 ${jobName(x)}` : ''].filter(Boolean).join(' · '))),
      h('span', { class: 'r' }, GONE.includes(x.status) ? statusName(x, isDebt) : [typeof x.bal === 'number' ? money(x.bal) : 'No balance yet', rate, ' ', status(x.st?.bal)],
        h('span', { class: `tick${need.now.length ? '' : need.later.length ? ' ready' : ' done'}` }, tag), h('span', { class: 'caret' }, isOpen ? 'Hide' : 'Edit')));
    if (picking) return h('label', { class: `item pick${picked.has(x.id) ? ' on' : ''}` },
      h('input', { type: 'checkbox', checked: picked.has(x.id) ? true : null, onchange: e => { e.target.checked ? picked.add(x.id) : picked.delete(x.id); draw(); } }),
      h('span', {}, h('strong', {}, label), h('small', {}, empty(x) ? 'Nothing filled in' : [x.inst, typeof x.bal === 'number' ? money(x.bal) : ''].filter(Boolean).join(' · '))));
    if (!isOpen) return h('div', { class: `item${GONE.includes(x.status) ? ' gone' : need.now.length ? ' want' : ''}` }, head);
    const gone = GONE.includes(x.status), couple = store.get().a.couple === 'yes';
    const setStatus = (k, l, i) => { store.change(pp => { const y = pp[list].find(z => z.id === x.id); y.status = k; if (i === 0) delete y.status; pp.a[`${list}_done`] = false; }, `${label}: ${l.toLowerCase()}`); draw(); };
    // Up front: only what changes the plan (the balance, and the rate on a debt). Everything else waits behind More.
    return h('div', { class: 'item on' }, head, h('div', { class: 'fields' },
      gone ? h('p', { class: 'muted small' }, `${statusName(x, isDebt)}: out of your plan now. Change it under More, or tap Remove.`) : [
        field(isDebt ? 'How much is left' : 'Balance today', numPicker(x, 'bal', BAL[list].map(v => [v, money(v)]), '$')),
        isDebt && (x.bal ?? 1) > 0 && !kind.inSpending ? field('Interest rate', ratePicker(x, kind)) : null,
        isDebt && x.promo ? promoFields(x) : null,
        isDebt && kind.inSpending ? h('p', { class: 'muted small' }, 'Its payment is already in your Home spending, so it is not counted twice.') : null],
      h('details', { class: 'later', open: more.has(x.id) ? true : null, ontoggle: e => { e.target.open ? more.add(x.id) : more.delete(x.id); } },
        h('summary', {}, `More \u25B8 ${need.later.length ? `(${need.later.length} to confirm, all optional)` : '(optional)'}`),
        couple ? field('Whose is it?', h('div', { class: 'chips wrap' }, [['me', 'Mine'], ['partner', 'My partner\u2019s'], ['both', 'Both of ours']].map(([k, l]) => chip(l, null, (x.owner ?? 'me') === k, () => edit(x.id, y => { y.owner = k; }))))) : null,
        field('Status', h('div', { class: 'chips wrap' }, statusesOf(x, isDebt).map(([k, l], i) => chip(l, null, (x.status ?? statusesOf(x, isDebt)[0][0]) === k, () => setStatus(k, l, i))))),
        gone ? null : [
          INST_BY_KIND[x.kind]?.length ? field('Bank or company', pickText(x, 'inst', INST_BY_KIND[x.kind], 'Somewhere else? Type it')) : null,
          field('Nickname', pickText(x, 'name', x.kind === 'card' ? CARD_NAMES[x.inst] || [] : [], isDebt ? 'Like "Sapphire" or "Mom"' : 'Like "Emergency fund"')),
          hasJobs(x) ? field('Its job', jobPicker(x, (id, role) => { store.change(pp => applyJob(pp[list], id, role), role ? `${label} is now your ${(jobName({ kind: x.kind, role }) || '').toLowerCase()}` : `${label}: job cleared`); draw(); }, (id, b) => edit(id, y => { if (b) y.bucket = b; else delete y.bucket; }))) : null,
          isDebt && !kind.inSpending && !x.pif ? field('Minimum payment', numPicker(x, 'min', MINS.map(v => [v, money(v)]), '$', `Not sure? Leave it: we estimate ${money(minimumOf(x))} a month.`)) : null,
          x.kind === 'card' ? field('Annual fee', numPicker(x, 'fee', FEES.map(v => [v, v ? money(v) : 'No fee']), '$', 'Leave it: we count no fee until you confirm.')) : null,
          x.kind === 'card' ? field('Credit limit', numPicker(x, 'limit', LIMITS.map(v => [v, money(v)]), '$', 'Shows how much of your limits you use (it affects your credit score).')) : null,
          EARNS.includes(x.kind) ? bankFields(x) : null,
          NO_BIZ.includes(x.kind) ? null : h('label', { class: 'check biz' }, h('input', { type: 'checkbox', checked: x.biz ? true : null, onchange: e => edit(x.id, y => { y.biz = e.target.checked; }) }), ' For my business',
            h('small', { class: 'muted' }, ' (kept out of your personal plan, still counted in net worth)'))]),
      h('div', { class: 'row' }, btn('Done with this one', () => { open.delete(x.id); draw(); }, 'primary small'),
        btn('Remove', () => { store.change(pp => { pp[list] = pp[list].filter(y => y.id !== x.id); }, `Removed ${label}`); draw(); }, 'ghost small'))));
  }

  // Bank account details: interest, fees, the linked account, a bonus in progress.
  function bankFields(x) {
    return [
      field('Interest rate it pays (APY)', h('div', {}, numPicker(x, 'apy', APY_CHIPS.map(v => [v, `${+(v * 100).toFixed(2)}%`]), '%', 'On the account page or app, often listed as APY.'),
        h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: x.apyPromo ? true : null, onchange: e => edit(x.id, y => { y.apyPromo = e.target.checked; }) }), ' This is an intro rate that drops later'),
        x.apyPromo ? h('input', { type: 'month', value: x.apyEnd || '', 'aria-label': 'Month the intro rate ends', onchange: e => edit(x.id, y => { y.apyEnd = e.target.value; }) }) : null)),
      field('Monthly fee', numPicker(x, 'mfee', MFEES.map(v => [v, v ? money(v) : 'No fee']), '$', 'Leave it: we count no fee.')),
      (x.mfee ?? 0) > 0 ? field('Balance that waives the fee', numPicker(x, 'minbal', MINBALS.map(v => [v, money(v)]), '$')) : null,
      field('Linked for transfers to', linkPicker(x)),
      field('Sign-up bonus you are working on', h('div', {}, numPicker(x, 'bonus', BONUSES.map(v => [v, money(v)]), '$', 'Leave it if there is none.'),
        (x.bonus ?? 0) > 0 ? h('input', { type: 'month', value: x.bonusBy || '', 'aria-label': 'Month the bonus requirement is due', onchange: e => edit(x.id, y => { y.bonusBy = e.target.value; }) }) : null))];
  }

  // Which other bank account this one moves money with (a savings account linked to the hub, say).
  function linkPicker(x) {
    const others = (store.get().accounts || []).filter(y => y.id !== x.id && EARNS.includes(y.kind));
    return others.length ? h('div', { class: 'chips wrap' }, others.map(y => chip(itemName(y, KINDS), null, x.link === y.id, () => edit(x.id, z => { z.link = z.link === y.id ? null : y.id; }))))
      : h('small', { class: 'muted' }, 'Add your other bank accounts to link them.');
  }

  // Tap a chip or type your own (a bank, a nickname).
  function pickText(x, f, names, ph) {
    const other = x[f] && !names.includes(x[f]);
    return h('div', {},
      names.length ? h('div', { class: 'chips wrap' }, names.map(n => chip(n, null, x[f] === n, () => edit(x.id, y => { y[f] = y[f] === n ? '' : n; })))) : null,
      h('input', { type: 'text', value: other ? x[f] : '', placeholder: names.length ? `Not here? ${ph}` : ph, onchange: e => edit(x.id, y => { y[f] = e.target.value.trim(); }) }));
  }

  // Interest rate: a 0% promo chip, typical rates, or type it.
  function ratePicker(x, kind) {
    const promoChip = chip('0% promo', 'Ends on a date', !!x.promo, () => edit(x.id, y => { y.promo = !y.promo; y.pif = false; y.rate = 0; y.st = { ...(y.st || {}), rate: 'close' }; }));
    const pif = x.kind === 'card' ? chip('Paid in full each month', 'No interest, like a charge card', !!x.pif, () => edit(x.id, y => { y.pif = !y.pif; y.promo = false; })) : null;
    const zero = chip('0%, no interest ever', null, !x.promo && x.rate === 0, () => edit(x.id, y => { y.promo = false; y.rate = 0; y.st = { ...(y.st || {}), rate: 'close' }; }));
    return h('div', {}, h('div', { class: 'chips wrap' }, pif, promoChip, x.kind === 'card' ? null : zero),
      x.promo || x.pif ? null : numPicker(x, 'rate', (RATE_CHIPS[x.kind] ?? RATE_DEFAULT).map(v => [v, `${+(v * 100).toFixed(1)}%`]), '%', `Not sure? Leave it: we use ${+(kind.rate * 100).toFixed(1)}%.`, y => { y.promo = false; }));
  }

  function promoFields(x) {
    const left = x.promoEnd ? Math.round((new Date(`${x.promoEnd}-01`) - new Date()) / 2.63e9) : null;
    return h('div', { class: 'sub' },
      field('When does the 0% end?', h('div', {},
        h('div', { class: 'chips wrap' }, PROMO_MONTHS.map(m => chip(`In ${m} mo`, null, left === m, () => edit(x.id, y => { y.promoEnd = ym(m); })))),
        h('input', { type: 'month', value: x.promoEnd || '', 'aria-label': 'Month it ends', onchange: e => edit(x.id, y => { y.promoEnd = e.target.value; }) }))),
      field('Rate after it ends', numPicker(x, 'after', [[0.2, '20%'], [0.25, '25%'], [0.3, '30%']], '%', `Not sure? Leave it: we use ${+(afterRate(x) * 100).toFixed(1)}%.`)));
  }

  // Quick chips (a guess) or a typed number (close), then Guess / Close / Exact for whatever is there.
  function numPicker(x, f, chips, unit, hint, also) {
    const isPct = unit === '%', cur = x[f], has = typeof cur === 'number' && !(f === 'rate' && x.promo);
    const box = h('input', { type: 'text', inputmode: 'decimal', class: 'num', placeholder: isPct ? '6.66' : '0', value: has && !chips.some(([v]) => v === cur) ? (isPct ? +(cur * 100).toFixed(2) : cur) : '' });
    box.onchange = () => {
      const n = parseFloat(box.value.replace(/[$,%\s]/g, ''));
      if (Number.isFinite(n) && n >= 0) edit(x.id, y => { y[f] = isPct ? n / 100 : n; y.st = { ...(y.st || {}), [f]: 'close' }; also?.(y); });
    };
    const sure = ['guess', 'close', 'exact'].map(st => h('button', { type: 'button', class: x.st?.[f] === st ? 'on' : '', onclick: () => set(x.id, f, cur, st) }, st[0].toUpperCase() + st.slice(1)));
    return h('div', {},
      h('div', { class: 'chips wrap' }, chips.map(([v, l]) => chip(l, null, has && cur === v, () => edit(x.id, y => { y[f] = v; y.st = { ...(y.st || {}), [f]: 'guess' }; also?.(y); })))),
      h('div', { class: 'row' }, h('span', { class: 'unit' }, unit), box, has ? h('div', { class: 'seg mini', role: 'group', 'aria-label': 'How sure' }, sure) : null),
      hint && !has ? h('small', { class: 'muted' }, hint) : null);
  }

  function nudge(items) {
    if (!owner) return null;
    if (isDebt && !items.some(x => x.kind === 'mortgage')) return h('p', { class: 'tip' }, 'You own your home. Have a mortgage? Add it below. Its payment is already in Home spending, so it only counts toward what you owe.');
    if (!isDebt && !items.some(x => x.kind === 'home')) return h('p', { class: 'tip' }, 'You own your home. Add its value below so your net worth is real.');
    return null;
  }

  draw();
  return wrap;
}

const field = (label, control) => h('div', { class: 'field' }, h('div', { class: 'label' }, label), control);
