// SPDX-License-Identifier: AGPL-3.0-only
// One renderer for the small calculators (docs/KIT.md): the question, a few boxes with amounts to tap, the answer card
// (redrawn while typing; the boxes are not), what changes it, the fold, and the link to take away. A calculator is a
// spec: { title, why, fields, run(values, ref), answer(result, values), more(api) }. The math is in js/solo.js, with tests.
// A field with `unit` is a count, not money; one with `when` shows only for some answers. `picks` and `help` may be
// functions of the answers and the reference data (tuition.html: the dated childcare row of the state tapped).
// `options` may be a function too, and `run` gets the page's api as its third argument (cutinvest.html: the plan's own
// return as a tap, and the plan's own FI date). An answer with `pair` shows two numbers side by side in place of one.
// A field with `plan` reads and writes the plan's own answer (take-home, spending, invested), so nothing is typed twice.
// A private spec (the hard moments, js/solo/hard.js) keeps nothing until the person turns on Keep this (boot's private
// mode); its `keep(api)` card stands in for the link card, `first(api)` cards come before the boxes, and a spec with no
// boxes or no run shows only its own cards.
// A cost box with `grow` (rent, carInsurance: a key of the reference file's costGrowth) carries a yearly rise, folded
// under the box and grey as typical until the person taps their own. It reaches run() as `<key>Growth` (NEXTQ-1).
// `ladder`: the next questions, [{ q, answer(values, profile, result) -> { text, number, math } or null }], shown under
// the answer: one sentence and one number a rung, the math behind a tap. profile is js/math/account.js whoOf: the
// plan's own age, pay, goal and real hourly wage where they are on file.
// `effects(values, result, profile)`: what the answer does to money over time (js/math/effects.js). A tool that has it
// shows Stack it under its answer: one tap sets the answer in the stack last used (Main at first), then Main, Sim 1,
// Sim 2 or Sim 3 can be picked. The stack is kept by js/profile.js and shown on stack.html.
import { boot, h, btn, chip, money, numBox, copyLink, foot } from './shell.js';
import { onFile } from '../journey.js';
import { offer } from '../profile.js';
import { chartEl } from '../site/chart.js';
import { readValues, shareUrl, shareCard, sendCard } from '../site/share.js';
import { track, refOf } from '../site/track.js';
import { TRUST_LINE } from '../trust.js';
import { costGrowthOf } from '../math/ripple.js';
import { whoOf } from '../math/account.js';
import { effectsOf } from '../math/effects.js';
import { STACK_SLOTS } from '../math/stack.js';
import { stackOf, stackPut, stackTake } from '../profile.js';

// A page of the public site names its tool (<html data-site="rent">). Its row in data/site/tools.json (the one config
// of every tool) says the next tool and whose idea it is; the page then ends with Next tool, Save this and Share this.
// A page without the name (the older library) keeps its own last card.
const SITE_ID = globalThis.document?.documentElement.dataset.site ?? null;
const SITE = SITE_ID ? fetch('data/site/tools.json').then(r => r.json()).catch(() => null) : Promise.resolve(null);
// The page's own name and line, as the generator wrote them from data/site/questions.json: the tool shows these, so
// the title on the page is the question that was tapped (the trunk test: every page says what it is).
const OWN = SITE_ID ? { title: document.querySelector?.('#main h1')?.textContent || null, intro: document.querySelector?.('#main [data-intro]')?.textContent || null } : {};
let shared = SITE_ID ? readValues(globalThis.location?.search) : null; // a shared answer: shown, never saved, until a box is changed

const $ = id => document.getElementById(id);
const PLAN = { takeHome: ['income', 'takeHome'], spending: ['spending', 'gut'], invested: ['invested', 'invested'] };
export function calcPage(id, spec) { return SITE.then(site => calcPageWith(id, spec, site)); }
function calcPageWith(id, spec, site) {
  const me = site?.tools.find(t => t.id === SITE_ID) ?? null, next = me ? site.tools.find(t => t.id === me.next) ?? null : null, ui = { share: false, withNumbers: false, note: '' };
  if (me) { track('tool_opened', me.id); if (/[?&]from=share/.test(location.search)) track('arrived_from_share', me.id); if (document.documentElement.dataset.question) track('question_opened', me.id); }
  function draw(api) {
    foot(); const step = $('step'); if (step) step.textContent = 'On its own';
    const key = k => `${id}_${k}`, mem = () => api.mine();
    // a plan box goes through the one profile (js/profile.js): more exact wins, then newer. When the number on file
    // stays (a statement or the coach was more exact), the typed one is used for this page only and nothing is overwritten.
    const filed = f => onFile(api.store.doc, PLAN[f.plan][0], { ref: api.ref })[PLAN[f.plan][1]] ?? null, trying = () => mem()[key('try')] === true;
    const get = f => (shared && f.key in shared ? shared[f.key] : f.plan ? mem()[key(f.key)] ?? filed(f) : mem()[key(f.key)] ?? f.start ?? null);
    // Trying other numbers keeps every box on this page only. Otherwise a plan box goes through the one profile.
    const put = (f, v) => { if (shared) { const rest = { ...shared }; delete rest[f.key]; shared = Object.keys(rest).length ? rest : null; }
      if (!f.plan || trying() || v == null) return api.remember({ [key(f.key)]: v });
      const kept = !offer(api.store, PLAN[f.plan][1], v, { source: 'tool' }).wrote; api.remember({ [key(f.key)]: kept ? v : null }); };
    const grows = spec.fields.filter(f => f.grow).map(f => ({ key: `${f.key}Growth`, of: f, typical: costGrowthOf(api.ref, f.grow) }));
    const ownGrow = g => (shared && g.key in shared ? shared[g.key] : mem()[key(g.key)] ?? null);
    const values = (over = {}) => ({ ...Object.fromEntries(spec.fields.map(f => [f.key, get(f)])), ...Object.fromEntries(grows.map(g => [g.key, ownGrow(g) ?? g.typical?.rate ?? 0])), ...Object.fromEntries((spec.picks || []).map(p => [p.key, (shared && p.key in shared ? shared[p.key] : null) ?? mem()[key(p.key)] ?? p.start])), ...over, ...Object.fromEntries(grows.filter(g => g.key in over && over[g.key] == null).map(g => [g.key, g.typical?.rate ?? 0])) }); // an emptied rise box falls back to typical
    let last = null; // the answer on screen, for the share picture
    // this tool's own boxes, for a shared link: a yearly rise goes along only when it is the person's own
    const mineOf = V => Object.fromEntries([...spec.fields.map(f => [f.key, V[f.key]]), ...(spec.picks || []).map(p => [p.key, V[p.key]]), ...grows.filter(g => ownGrow(g) != null).map(g => [g.key, V[g.key]])]);
    // The next question: each rung is one sentence and one number; a tap opens its math.
    const ladderCard = (R, V) => {
      const who = spec.ladder?.length ? whoOf(api.store.doc, api.ref) : null, rungs = (spec.ladder || []).map(l => ({ q: l.q, a: l.answer(V, who, R) })).filter(x => x.a);
      if (!rungs.length) return null;
      return h('div.st-card', { id: 'ladder' }, h('h2', { style: { marginTop: 0 } }, 'The next question'), h('p.st-small.st-soft', { style: { margin: '0 0 6px' } }, 'Tap one to show the math.'),
        rungs.map((x, i) => h('details.st-rung', { open: ui.rung === i, onToggle: e => { ui.rung = e.target.open ? i : ui.rung === i ? null : ui.rung; } },
          h('summary', {}, h('span.st-rq', {}, x.q), h('span.st-rtext', {}, x.a.text), h('span.st-rnum', {}, x.a.number)),
          h('div.st-small.st-soft', { style: { margin: '2px 0 4px' } }, 'The math'), h('ol.st-math', {}, (x.a.math || []).map(m => h('li.st-small', {}, m))))),
        rungs.some(x => x.a.number === 'Add your numbers') ? h('p.st-small', { id: 'laddernumbers', style: { margin: '10px 0 0' } }, h('a', { href: 'account.html#numbers' }, 'Add your numbers'), ' and every question here gets an answer.') : null);
    };
    // Stack it: the answer as a piece of My stack. One tap adds it; the four chips say where it sits and move it.
    const stackCard = (R, V) => {
      if (!me || !spec.effects) return null;
      const fx = effectsOf(spec.effects(V, R, whoOf(api.store.doc, api.ref)));
      if (!fx.length) return null;
      const mine = mineOf(V), sig = JSON.stringify(mine), at = ui.stacked?.sig === sig ? ui.stacked.slot : null, name = id => STACK_SLOTS.find(x => x[0] === id)[1];
      // the link carries the file itself, so a tap that follows Stack it at once still finds the piece there
      const add = id => { if (at && at !== id) stackTake(api.store, at, me.id); stackPut(api.store, id, { tool: me.id, name: me.short, page: me.page, values: mine, effects: fx }); api.remember({ stack_slot: id }); ui.stacked = { sig, slot: id }; api.render(); };
      return h('div.st-card', { id: 'stackit' }, h('h2', { style: { marginTop: 0 } }, 'Stack it'),
        at ? h('p', { role: 'status', style: { margin: '0 0 10px' } }, `Added to ${name(at)}.`) : h('p.st-small', { style: { margin: '0 0 10px' } }, 'Set this answer beside your other answers and see what they add up to.'),
        at ? h('div.st-row', {}, h('a.st-btn.primary', { id: 'seestack', href: `stack.html?slot=${at}`, onClick: async e => { e.preventDefault(); const u = await api.link(); location.href = `stack.html?slot=${at}${u.slice(u.indexOf('#'))}`; } }, 'See my stack ›')) : h('div.st-row', {}, btn('Stack it', () => add(mem().stack_slot ?? 'main'), 'primary')),
        at ? h('div.st-field', { style: { margin: '12px 0 0' } }, h('div.st-flabel', { id: 'slotlabel' }, 'Which stack it is in'), h('div.st-chips', { role: 'group', 'aria-labelledby': 'slotlabel' }, STACK_SLOTS.map(([id, label]) => chip(label, at === id, () => add(id)))),
          h('div.st-small.st-soft', { style: { marginTop: '4px' } }, 'Main is the one you mean to live. Sim 1, 2 and 3 are for trying things out.')) : null);
    };
    const answerCard = (over = {}) => {
      if (!spec.run) return null;
      const V = values(over), R = spec.run(V, api.ref, api);
      if (!R.ready) return h('div.st-card', { id: 'answer' }, h('h2', { style: { marginTop: 0 } }, 'Your answer shows here'), h('p.st-soft', { style: { marginBottom: 0 } }, (typeof spec.waiting === 'function' ? spec.waiting(V, R) : spec.waiting) ?? 'Fill in the boxes above and it appears. Rough numbers are fine.'));
      const A = spec.answer(R, V);
      if (!A) return null;
      last = { A, V }; if (me) track('result_shown', me.id);
      return h('div', { id: 'answerwrap' }, h('div.st-card.hero', { id: 'answer', 'aria-live': 'polite' }, h('div.st-eyebrow', {}, 'Your answer'), h('div.st-soft', {}, A.lead), A.pair ? h('div.st-pair', {}, A.pair.map(([label, value]) => h('div', {}, h('div.st-small.st-soft', {}, label), h('div.st-big', {}, value)))) : h('div.st-big', {}, A.big), h('p', { style: { fontWeight: 700 } }, A.line), chartEl(spec.chart?.(R, V) ?? null),
        (spec.picks || []).map(p => h('div.st-field', {}, h('div.st-flabel', {}, p.label), h('div.st-chips', {}, p.options.map(([label, v]) => chip(label, V[p.key] === v, () => { api.remember({ [key(p.key)]: v }); api.render(); }))))),
        A.rows?.length ? h('ul.st-list', {}, A.rows.map(([label, small, value]) => h('li', {}, h('span.dot', {}, ''), h('span', {}, label, small ? h('small', {}, small) : null), h('span.when', {}, value)))) : null,
        A.small ? h('p.st-small.st-soft', {}, A.small) : null,
        A.math?.length ? h('details.st-fold', { id: 'math' }, h('summary', {}, 'Show the math'), h('ol.st-math', {}, A.math.map(m => h('li.st-small', {}, m)))) : null,
        (A.fold || []).map(([summary, ...paras]) => h('details.st-fold', {}, h('summary', {}, summary), paras.map(p => h('p.st-small', {}, p)))),
        me ? h('p.st-small.st-soft', { style: { margin: '10px 0 0' } }, TRUST_LINE) : null), ladderCard(R, V), stackCard(R, V));
    };
    // The last card of a public tool: one next step, Save this, Share this. Save and share show once there is an answer.
    const tail = (api, values) => {
      const ready = !!last, V = values(), mine = mineOf(V);
      const url = () => shareUrl({ origin: location.origin, path: location.pathname, values: mine, withNumbers: ui.withNumbers, ref: refOf(location.search) });
      const say = t => { ui.note = t; const n = $('sharenote'); if (n) n.textContent = t; };
      const copy = async () => { track('chart_shared', me.id, { once: false }); try { await navigator.clipboard.writeText(url()); say(ui.withNumbers ? 'Link copied. It opens this tool with your numbers in it.' : 'Link copied. It opens this tool with no numbers in it.'); } catch { say(url()); } };
      const picture = async () => { track('chart_shared', me.id, { once: false }); const blob = await shareCard({ title: spec.title, big: last.A.pair ? last.A.pair.map(p => p[1]).join(' / ') : last.A.big, line: last.A.line, withNumbers: ui.withNumbers }); const how = await sendCard(blob, { name: `slam-${me.id}.png`, url: url() }); say(how === 'saved' ? 'Picture saved to your downloads.' : how === 'shared' ? 'Shared.' : ''); };
      const panel = !ui.share ? null : h('div.st-share', { id: 'sharepanel' },
        h('label.st-check', {}, h('input', { type: 'checkbox', id: 'withnumbers', checked: ui.withNumbers, onChange: e => { ui.withNumbers = e.target.checked; say(''); } }), h('span', {}, 'Include my numbers')),
        h('p.st-small.st-soft', { style: { margin: '4px 0 8px' } }, 'Off: the link opens the tool empty and the picture hides every dollar amount.'),
        h('div.st-row', {}, btn('Copy link', copy, 'slim'), btn('Share a picture', picture, 'slim')), h('p.st-small', { id: 'sharenote', role: 'status', style: { margin: '8px 0 0', overflowWrap: 'anywhere' } }, ui.note));
      return h('div.st-card', { id: 'carry' }, h('h2', { style: { marginTop: 0 } }, 'What next?'),
        next ? h('div.st-row', {}, h('a.st-btn.primary.big', { id: 'nexttool', href: next.page }, `Next: ${next.q} ›`)) : null,
        ready ? h('div.st-row', { style: { marginTop: '10px' } }, h('a.st-btn.slim', { id: 'savethis', href: `account.html?from=${me.id}`, onClick: () => track('save_tapped', me.id, { once: false }) }, 'Save this'), btn(ui.share ? 'Close sharing' : 'Share this', () => { ui.share = !ui.share; ui.note = ''; api.render(); }, 'slim')) : null,
        ready ? h('p.st-small.st-soft', { style: { margin: '8px 0 0' } }, 'Your answers are kept on this device. Save this puts them on every device you sign in on.') : null,
        panel, h('p.st-small', { style: { margin: '10px 0 0' } }, h('a', { href: 'library.html' }, 'Browse all tools'), STACK_SLOTS.some(([id]) => stackOf(api.store.doc, id).length) ? [' · ', h('a', { href: 'stack.html' }, 'My stack')] : null));
    };
    const shown = () => { const V = values(); return spec.fields.filter(f => !f.when || f.when(V)); }; // when: a field that only shows for some answers (roommates: the third room)
    let card = answerCard();
    const set = f => (v, typing) => { put(f, v); if (!typing) return api.render(); api.save(); for (const c of document.getElementById(`f_${f.key}`)?.closest('.st-field')?.querySelectorAll('.st-chip[data-v]') ?? []) c.setAttribute('aria-pressed', String(+c.dataset.v === v)); // the lit chip follows what is typed
      const fresh = answerCard({ [f.key]: v }); if (card && fresh) { card.replaceWith(fresh); card = fresh; } spec.typed?.(api); };
    const lab = f => (typeof f.label === 'function' ? f.label(values()) : f.label);
    // The yearly rise of a cost box: folded, grey as typical until tapped, the source under the box.
    const pc1 = v => `${+(v * 100).toFixed(1)}%`;
    const growBox = g => { const own = ownGrow(g), T = g.typical, v = own ?? T?.rate ?? 0, gf = { key: g.key };
      return h('details.st-fold.st-grow', { id: `g_${g.of.key}`, open: ui.grow === g.key, onToggle: e => { ui.grow = e.target.open ? g.key : ui.grow === g.key ? null : ui.grow; } },
        h('summary', {}, 'Goes up each year: ', h(`span${own == null ? '.st-typical' : ''}`, {}, own == null ? `${pc1(v)}, typical` : pc1(v))),
        numBox('How much it goes up in a year', v, [...new Set([T?.rate, 0, 0.02, 0.03, 0.04, 0.05])].filter(x => x != null).sort((a, b) => a - b), set(gf), { id: `f_${g.key}`, unit: '%', scale: 100,
          help: !T ? null : T.guess ? `${pc1(T.rate)} is a starting guess. There is no dated source for this one yet.` : `Typical: ${pc1(T.rate)} a year. ${T.source.split(':')[0]}, read ${T.date}.` }),
        own != null ? btn('Back to typical', () => { put(gf, null); api.render(); }, 'slim') : null); };
    const withGrow = (f, el) => { const g = grows.find(x => x.of === f); if (g) el.append(growBox(g)); return el; };
    const field = f => (f.options
      ? h('div.st-field', {}, h('div.st-flabel', {}, lab(f)), h('div.st-chips', {}, (typeof f.options === 'function' ? f.options(values(), api.ref, api) : f.options).map(([label, v]) => chip(label, get(f) === v, () => { put(f, v); api.render(); }))), f.help ? h('div.st-small.st-soft', { style: { marginTop: '4px' } }, f.help) : null)
      : withGrow(f, numBox(lab(f), get(f), typeof f.picks === 'function' ? f.picks(values(), api.ref) : f.picks, set(f), { id: `f_${f.key}`, help: typeof f.help === 'function' ? f.help(values(), api.ref) : f.help, unit: f.unit, scale: f.scale, plain: f.plain })));
    // Using your numbers: a plan box that opened filled from the profile says so, with a way to try other numbers
    // that changes nothing on file.
    ui.mineAtOpen ??= spec.fields.some(f => f.plan && filed(f) != null); // on file when the page opened, not typed here a moment ago
    const mineOn = !shared && ui.mineAtOpen;
    const tryOff = () => { api.remember({ [key('try')]: null, ...Object.fromEntries(spec.fields.filter(f => f.plan).map(f => [key(f.key), null])) }); api.render(); };
    const modeRow = shared ? h('p.st-small.st-mode', { role: 'status' }, /[?&]from=stack/.test(location.search) ? 'These are the numbers of a piece of your stack. Change a box, then tap Stack it to update the piece.' : 'You opened a shared answer. Change any box to try your own numbers. Nothing here is saved to your plan until you do.')
      : trying() ? h('div.st-row.st-mode', {}, h('span.st-small', {}, 'Trying other numbers. Your saved numbers are not changed.'), btn('Back to my numbers', tryOff, 'slim'))
      : mineOn && me ? h('div.st-row.st-mode', {}, h('span.st-tag', {}, 'Using your numbers'), btn('Try other numbers', () => { api.remember({ [key('try')]: true }); api.render(); }, 'slim')) : null;
    const inputs = !spec.fields.length ? null : h('div.st-card', { onFocusout: e => { const t = e.relatedTarget, main = $('main'); if (!t || t === main || !main.contains(t)) setTimeout(() => api.render(), 0); } },
      h('h2', { style: { marginTop: 0 } }, spec.boxes ?? (spec.fields.length === 1 ? 'One number' : 'A few numbers')), modeRow, shown().map(field));
    const carry = spec.keep ? spec.keep(api) : me ? tail(api, values) : h('div.st-card', { id: 'carry' }, h('h2', { style: { marginTop: 0 } }, 'Take it with you'), h('p.st-small', {}, 'Your link keeps this answer.'),
      h('div.st-row', {}, copyLink(api), btn('All the steps', async () => { location.href = `one.html#/d/${await api.packed()}`; }, 'slim')));
    $('main').replaceChildren(h('div.st-card.hero', {}, me ? null : h('div.st-eyebrow', {}, spec.eyebrow ?? 'One thing, done right'), h('h1', {}, OWN.title ?? spec.title), h('p', { style: { marginBottom: 0 } }, OWN.intro ?? spec.why)), ...(spec.first ? spec.first(api) : []), ...[inputs, card].filter(Boolean), ...(spec.more ? spec.more(api) : []), carry, me && (spec.credit ?? me.credit) ? h('p.st-small.st-soft', { id: 'credit', style: { margin: '4px 4px 0' } }, `Where this comes from: ${spec.credit ?? me.credit}`) : null); // more: a page's own cards after the answer (home.html: buying and renting)
    spec.drawn?.(api);
    const empty = inputs && shown().find(f => !f.options && !f.optional && get(f) == null);
    if (empty) inputs.querySelector(`#f_${empty.key}`)?.closest('.in')?.classList.add('st-pulse');
  }
  return boot(id, draw, { private: !!spec.private });
}
