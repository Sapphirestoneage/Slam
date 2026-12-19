// SPDX-License-Identifier: AGPL-3.0-only
// Start here: the 60-second era check of the public site (find-your-era.html, SLAM-HOME-2). It opens on question 1,
// in the website's look, under the site's top bar. One question a screen, answered by a tap; then one result: the
// era, one sentence on why, one first move that opens the public tool that fits it, Save this and Work with Eli.
// It works nothing out. The questions, the era and the first move come from the one era rule: the page loads the
// engine and game/features/erain.js as plain scripts before this one, and this file shows what erAsked() and
// erResult() return. The words that belong to the website are in data/site/era.json. Nothing is sent: the answers
// stay on this device. The result is kept beside the person's numbers (keepSignal), like a quiz result.
/* global ER_QS, ER_TAX, ER_TYP, ER_KEY, CB_QS, CB_RNG, DEBT_KINDS, ERAS, erAsked, erResult, erCb, erCushOpts, erPack, cbRng */
import { h, btn, chip, money, keepSignal } from '../solo/shell.js';
import { track, refOf } from './track.js';
import { TRUST_LINE } from '../trust.js';
import { rangeLabel, tapMany } from './eradef.js';

const main = document.getElementById('main'), J = r => r.json();
const fill = (s, o) => String(s).replace(/\{(\w+)\}/g, (_, k) => o[k] ?? '');

if (main && typeof erAsked === 'function' && typeof erResult === 'function') {
  const [W, tools] = await Promise.all([fetch('data/site/era.json').then(J), fetch('data/site/tools.json').then(J)]);
  refOf(location.search);
  const S = { A: {}, at: 0, info: false, un: {}, none: {}, stay: false, kept: null, started: false };
  const own = id => W.questions[id] || {};
  const draw = (...kids) => { main.replaceChildren(...kids.flat().filter(Boolean)); main.focus({ preventScroll: true }); window.scrollTo(0, 0); };

  // The words and the answers of one question: the engine's, with the website's words on top where it has them.
  function wordsOf(q) {
    const o = own(q.id);
    if (q.kind === 'cb') {
      const Q = CB_QS.find(x => x.id === q.id), last = CB_RNG[q.id].length - 1;
      return { l: o.q ?? Q.l, i: o.i ?? Q.h, opts: CB_RNG[q.id].map((_, i) => ({ v: i, l: i === last && o.last ? o.last : rangeLabel(q.id, i, cbRng(q.id, i), Q.zero, money) })) };
    }
    const opts = q.id === 'cush' ? erCushOpts().map(x => ({ v: x.id, l: x.l })) : q.id === 'debts' ? DEBT_KINDS.map(d => ({ v: d[0], l: d[0] })) : ER_TAX.map(t => ({ v: t[1], l: t[0] }));
    return { l: o.q ?? q.l, i: o.i ?? q.h, opts: opts.map(x => ({ v: x.v, l: o.answers?.[x.v] ?? x.l })) };
  }
  // an answer that takes a later question away also takes its answer away
  const prune = () => ER_QS.filter(x => x.when && !x.when(S.A)).forEach(x => { delete S.A[x.id]; delete S.un[x.id]; });
  const go = () => { S.info = false; S.stay = false; S.at += 1; show(); };

  function question(list, i) {
    const q = list[i], Q = wordsOf(q), cur = S.A[q.id], many = q.kind === 'many', unsure = own(q.id).notSure !== false;
    const pick = v => { delete S.un[q.id]; S.A[q.id] = v; prune(); if (!S.started) { S.started = true; track('quiz_started', 'era'); } go(); };
    const notSure = () => {
      // a range question takes the typical amount for the age; any other question keeps nothing
      const typ = q.kind === 'cb' && Number.isInteger(S.A.age) && erCb({ age: S.A.age, [q.id]: ER_TYP })[q.id];
      if (q.kind === 'cb' && !typ) { S.stay = true; return show(); }
      if (typ) S.A[q.id] = ER_TYP; else delete S.A[q.id];
      S.un[q.id] = true; delete S.none[q.id]; prune(); go();
    };
    const tap = id => { const next = tapMany({ picked: cur || [], none: !!S.none[q.id] }, id); S.A[q.id] = next.picked; S.none[q.id] = next.none; delete S.un[q.id]; S.info = false; show(); };
    const answered = many && ((cur || []).length > 0 || !!S.none[q.id]);
    return h('div.st-card', { id: 'ask' }, h('div.st-eyebrow', {}, `${W.eyebrow}: ${i + 1} of ${list.length}`),
      h('div.st-collapse', { 'aria-hidden': 'true' }, h('b', { style: { width: `${i / list.length * 100}%` } })),
      h('div.si-eraq', {}, h('h1.st-quizq', {}, Q.l), h('button.st-wayinfo', { type: 'button', title: 'What this means', 'aria-expanded': S.info ? 'true' : 'false', 'aria-label': `What this means: ${Q.l}`, onClick: () => { S.info = !S.info; show(); } }, 'i')),
      S.info ? h('p.st-readout', { role: 'note' }, Q.i) : null,
      h('div.st-chips', { role: 'group', 'aria-label': many ? 'Tap each one that fits' : 'Tap one' },
        Q.opts.map(o => (many ? chip(o.l, (cur || []).includes(o.v), () => tap(o.v)) : chip(o.l, cur === o.v && !S.un[q.id], () => pick(o.v)))),
        many ? chip(W.none, !!S.none[q.id] && !(cur || []).length, () => tap(null)) : null,
        unsure ? chip(W.notSure, !!S.un[q.id], notSure) : null),
      S.stay ? h('p.st-readout', { role: 'status' }, W.noTypical) : null,
      many ? h('p.st-small.st-soft', { style: { margin: '10px 0 0' } }, W.many) : null,
      h('div.st-row', { style: { marginTop: '12px' } }, i > 0 ? btn('‹ Back one', () => { S.info = false; S.stay = false; S.at -= 1; show(); }, 'slim') : null,
        many ? Object.assign(btn('Next', go, 'primary'), { disabled: !answered }) : null));
  }

  function result() {
    const R = erResult(S.A), n = R.next, X = W.result, tool = tools.tools.find(t => t.id === W.tools[n ? n.era : 'last']) ?? null;
    if (S.kept !== R.name) { S.kept = R.name; track('quiz_finished', 'era', { once: false }); keepSignal('era', R.name, { title: R.name }).catch(() => {}); }
    // Save this: the answers wait on this device, so nothing is asked twice after sign-in. A browser that keeps nothing still opens the account.
    const save = () => { track('save_tapped', 'era', { once: false }); try { localStorage.setItem(ER_KEY, erPack(S.A)); } catch { /* private mode: the account page still opens */ } };
    draw(h('div.st-card.hero', { id: 'answer' }, h('div.st-eyebrow', {}, X.eyebrow), h('h1', {}, R.name), h('p', { id: 'why', style: { fontWeight: 700 } }, R.one),
      h('div.st-pips', { role: 'img', 'aria-label': fill(X.step, { N: R.era + 1, OF: ERAS.length }) }, ERAS.map((_, k) => h(`i${k <= R.era ? '.on' : ''}`, {}))),
      h('p.st-small.st-soft', { style: { margin: '8px 0 0' } }, `${fill(X.step, { N: R.era + 1, OF: ERAS.length })} ${X.read}`)),
    h('div.st-card', { id: 'move' }, h('div.st-eyebrow', {}, X.move), h('h2', {}, n ? n.t : X.lastTitle), h('p', {}, n ? n.why : X.lastLine),
      tool ? h('div.st-row', {}, h('a.st-btn.primary.big', { id: 'nexttool', href: tool.page, onClick: () => track('tool_opened', tool.id, { once: false }) }, fill(X.open, { TOOL: tool.q }))) : null),
    h('div.st-card', { id: 'carry' },
      h('p', { style: { marginTop: 0 } }, X.saveLine), h('div.st-row', {}, h('a.st-btn', { id: 'savethis', href: 'account.html?from=era', onClick: save }, X.save)),
      h('p', { style: { margin: '14px 0 12px' } }, X.workLine), h('div.st-row', {}, h('a.st-btn', { id: 'workwith', href: 'work.html', onClick: () => track('coaching_tapped', 'era', { once: false }) }, X.work)),
      h('div.st-row', { style: { marginTop: '16px' } }, btn(`‹ ${X.back}`, () => { S.at -= 1; show(); }, 'slim'), btn(X.again, () => { Object.assign(S, { A: {}, at: 0, un: {}, none: {}, info: false, stay: false }); show(); }, 'slim'))),
    h('p.st-small.st-soft', { style: { margin: '4px 4px 0' } }, `Your answers stay on this device. ${TRUST_LINE}`));
  }

  function show() {
    const list = erAsked(S.A);
    S.at = Math.max(0, Math.min(list.length, S.at));
    if (S.at < list.length) draw(question(list, S.at)); else result();
  }
  track('question_opened', 'era');
  show();
} else if (main) {
  main.querySelector('[data-loading]')?.replaceChildren('This page did not load all the way. Check your connection, then reload it.');
}
