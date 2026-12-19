// SPDX-License-Identifier: AGPL-3.0-only
// THE page of a quiz on the public site (SLAM-LADDER-1, Run 5). One script draws every entry of data/site/quizzes.json:
// a quiz (first screen, one question a tap, the result card), the pair quiz (an invite link, then the match), and
// Higher or Lower. It works nothing out: the engine (js/math/quizcore.js), js/site/quizdef.js and js/math/ask.js do.
// A result is kept on this device beside the numbers (js/solo/shell.js keepSignal) and never becomes a money number.
import { h, money, btn, keepSignal } from '../solo/shell.js';
import { qzFlow, qzLast } from '../math/quizcore.js';
import { askCard } from '../quiz/page.js';
import { askTwins, askHiLo } from '../math/ask.js';
import { buildDef, siteCard, sharedCard, wantGap, twinPack, twinRead, twinStyle } from './quizdef.js';
import { shareCard, sendCard } from './share.js';
import { track, refOf } from './track.js';
import { mailSlot } from './mail.js';
import { TRUST_LINE } from '../trust.js';

const root = document.documentElement, ID = root.dataset.quiz, main = document.getElementById('main');
const J = r => r.json();
// each data file by its own literal path, so the build that packs the site can see every file a page asks for
const DEFS = { personality: () => fetch('data/site/quiz/personality.json').then(J), firetype: () => fetch('data/site/quiz/firetype.json').then(J), twins: () => fetch('data/site/quiz/twins.json').then(J), 'city-nyc': () => fetch('data/site/quiz/city-nyc.json').then(J), hilo: () => fetch('data/site/quiz/hilo.json').then(J) };
const SKINS = { address: () => import('../quiz/skins/address.js').then(m => m.ADDRESS), enneagram: () => import('../quiz/skins/enneagram.js').then(m => m.ENNEAGRAM), collapse: () => import('../quiz/skins/collapse.js').then(m => m.COLLAPSE_SKIN) };
const KEY = `slam.quiz.${ID}`;
const kept = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; } };
const keep = patch => { try { localStorage.setItem(KEY, JSON.stringify({ ...kept(), ...patch })); } catch { /* a browser that keeps nothing: the quiz still works */ } };
const here = () => `${location.origin}${location.pathname}`;
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const draw = (...kids) => { main.replaceChildren(...kids.flat().filter(Boolean)); main.focus({ preventScroll: true }); window.scrollTo(0, 0); };
const link = (label, href, kind = '') => h(`a.st-btn${kind ? '.' + kind.split(' ').join('.') : ''}`, { href }, label);
const readout = (label, text) => (text ? h('div.st-readout', {}, h('strong', {}, label), h('div', {}, text)) : null);
const fold = (label, lines) => h('details.st-fold.st-math', {}, h('summary', {}, label), h('ul.st-small', {}, lines.filter(Boolean).map(l => h('li', {}, l))));

(async () => {
  const [all, tools, ref] = await Promise.all([fetch('data/site/quizzes.json').then(J), fetch('data/site/tools.json').then(J), fetch('data/reference-2026.json').then(J)]);
  const entry = all.quizzes.find(q => q.id === ID);
  const raw = entry.def ? await DEFS[entry.def]() : null;
  const def = raw ? buildDef(raw, raw.extends ? await SKINS[raw.extends]() : null) : await SKINS[entry.skin]();
  const toolOf = id => tools.tools.find(t => t.id === id), pageOf = id => all.quizzes.find(q => q.id === id);
  const q = new URLSearchParams(location.search);
  refOf(location.search);
  if (q.get('from') === 'share') track('arrived_from_share', ID);

  // ---- the parts every result ends with: the coaching line, one tool to try, sharing, and the small print ----
  const coachCard = text => (text ? h('div.st-card', { id: 'coach' }, h('p', { style: { marginTop: 0 } }, text),
    root.dataset.work ? h('div.st-row', {}, h('a.st-btn.primary', { href: 'work.html', onClick: () => track('coaching_tapped', ID, { once: false }) }, 'Work with Eli')) : null) : null);
  function shareRow({ title, big, line, url, text }) {
    const say = h('span.st-small', { role: 'status', style: { marginLeft: '8px' } }, '');
    const copy = async () => { track('quiz_shared', ID, { once: false }); try { await navigator.clipboard.writeText(url); say.textContent = 'Link copied.'; } catch { say.replaceChildren(h('input', { readonly: '', value: url, 'aria-label': 'The link', style: { width: '100%' } })); } };
    const picture = async () => { track('quiz_shared', ID, { once: false }); const out = await sendCard(await shareCard({ title, big, line }), { text, url }); say.textContent = out === 'saved' ? 'Picture saved.' : out === 'shared' ? 'Shared.' : ''; };
    return h('div.st-row', { id: 'share' }, btn('Share a picture', picture, 'slim'), btn('Copy link', copy, 'slim'), say);
  }
  function tail(card, share) {
    const t = toolOf(card.tool ?? entry.tool), deeper = pageOf(entry.deeper);
    return h('div.st-card', { id: 'carry' }, h('h2', { style: { marginTop: 0 } }, 'What next?'),
      t ? h('div.st-row', {}, h('a.st-btn.primary', { id: 'nexttool', href: t.page }, `Try this tool next: ${t.q}`)) : null,
      deeper ? h('div.st-row', { style: { marginTop: '8px' } }, link(`Go deeper: ${deeper.title}`, deeper.page, 'slim')) : null,
      h('h2', {}, 'Share it'), h('p.st-small.st-soft', { style: { margin: '0 0 8px' } }, 'The picture and the link show your result only. No dollar amounts, none of your answers.'), shareRow(share),
      mailSlot(ID, card.id ?? null),
      h('div.st-row', { style: { marginTop: '12px' } }, btn('Take it again', () => { keep({ a: null, want: null }); start(); }, 'slim'), link('All quizzes', 'quizzes.html', 'slim')));
  }
  const small = () => h('p.st-small.st-soft', { style: { margin: '4px 4px 0' } }, `${def.credit ? `Where this comes from: ${def.credit} ` : ''}A quiz is a lens for fun and for thinking, not a test. ${TRUST_LINE}`);

  // ---- asking: one question for each tap, with Back ----
  function ask(answers, done, eyebrow = null) {
    const F = qzFlow(def, answers);
    if (F.done) return done(answers);
    const qn = F.next, n = F.answered;
    draw(askCard({ def: { ...def, name: entry.title }, q: qn, n, of: F.of, answer: answers[qn.id], eyebrow: eyebrow ? `${eyebrow}: ${n + 1} of ${F.of}` : `${n + 1} of ${F.of}`,
      onPick: v => ask({ ...answers, [qn.id]: v }, done, eyebrow), onBack: () => { const last = qzLast(def, answers), back = { ...answers }; delete back[last]; ask(back, done, eyebrow); } }));
  }
  function intro(lines, go, label, extra = null) {
    draw(h('div.st-card.hero', { id: 'ask' }, h('div.st-eyebrow', {}, 'Free. No sign-up.'), h('h1', {}, entry.title), lines.map(l => h('p', {}, l)), extra,
      h('div.st-row', {}, btn(label, () => { track('quiz_started', ID); go(); }, 'primary big'))), small());
  }
  const taps = () => `Start: ${def.questions.filter(x => !x.when).length === def.questions.length ? def.questions.length : `${def.questions.filter(x => !x.when).length} to ${def.questions.length}`} taps`;

  // ---- a quiz with one result card ----
  function result(answers) {
    const card = siteCard(def, answers, entry, all), K = kept();
    keep({ a: answers });
    if (!K.a) { track('quiz_finished', ID); keepSignal(ID, card.id, { title: card.title, ...(card.code ? { code: card.code } : {}) }); }
    const want = def.want && K.want ? siteCard(def, K.want, entry, all) : null, gap = want ? wantGap(card, want) : null, follow = pageOf(entry.follow);
    draw(h('div.st-card.hero', { id: 'answer' }, h('div.st-eyebrow', {}, entry.title), h('h1', {}, card.title),
      card.code ? h('p.st-code', { 'aria-label': `Your FI Address: ${card.code.split('').join(' ')}` }, card.code) : null,
      card.lines.map(l => h('p', {}, l)),
      card.chars ? h('div.st-field', { id: 'chars' }, h('div.st-flabel', {}, 'Your FI Address, one character at a time'),
        h('ul.st-chars', {}, card.chars.map(c => h('li', {}, h('b', {}, c.ch), h('span', {}, h('strong', {}, `${c.axis}: `), c.word, c.line ? h('span.st-small.st-soft', {}, ` ${c.line}`) : null))))) : null,
      readout('Your strength', card.strength), readout('Your blind spot', card.blind ? `${cap(card.blind)}.` : null),
      card.strong.length ? h('div.st-two', {}, h('div', {}, h('strong', {}, 'Strong against'), h('ul', {}, card.strong.map(x => h('li', {}, x)))), h('div', {}, h('strong', {}, 'Trips on'), h('ul', {}, card.weak.map(x => h('li', {}, x))))) : null,
      card.next ? readout('One next step', card.next) : null,
      fold('Show the math', [...card.ranked.map(r => `${r.name}: ${r.score} points`), card.how, card.confidence ? `${card.confidence.word}: ${card.confidence.why}` : null])),
    def.want ? h('div.st-card', { id: 'want' }, h('h2', { style: { marginTop: 0 } }, def.want.title),
      !want ? [h('p', {}, def.want.line), h('div.st-row', {}, btn(def.want.button, () => ask({}, w => { keep({ want: w }); result(answers); }, 'Who you want to be'), 'primary'))]
        : [h('p.st-code.two', {}, h('span', {}, card.code), h('i', { 'aria-hidden': 'true' }, '→'), h('span', {}, want.code)),
          gap.length ? h('ul.st-chars', {}, gap.map(g => h('li', {}, h('span', {}, h('strong', {}, `${g.axis}: `), `${g.now} now, ${g.want} as who you want to be.`)))) : h('p', {}, def.want.same),
          h('div.st-row', {}, follow ? link(def.want.next, follow.page, 'primary') : null, btn('Tap it again', () => { keep({ want: null }); result(answers); }, 'slim'))]) : null,
    coachCard(card.coach),
    tail(card, { title: entry.title, big: card.code ? `${card.title} · ${card.code}` : card.title, line: card.lines[0] ?? '', url: `${here()}?r=${encodeURIComponent(card.id)}&from=share`, text: `I got ${card.title}. ${entry.title}` }),
    small());
  }

  // ---- the pair quiz: A's taps travel in the invite link; B's taps come back in the link B sends ----
  function twins() {
    const A = twinRead(def, q.get('a')), B = twinRead(def, q.get('b'));
    const said = (who, row) => (who ? row.label : 'kept private');
    const match = (mine, theirs, mineShow, theirsShow, back) => {
      const M = askTwins(def, mine, theirs), row = r => h('li', {}, h('strong', {}, r.topic), h('div.st-small.st-soft', {}, `You: ${said(mineShow, r.mine)}. Them: ${said(theirsShow, r.theirs)}.`));
      const left = M.skipped.length ? `Left out, because one of you tapped "I'm not sure": ${M.skipped.map(x => x.topic).join(', ')}.` : null;
      // every question left out: no percent and no name for the pair, only what happened and one thing to talk about
      if (M.percent == null) return draw(h('div.st-card.hero', { id: 'answer' }, h('div.st-eyebrow', {}, entry.title), h('h1', {}, 'Nothing to compare yet'),
        h('p', {}, 'On every question, at least one of you tapped "I\'m not sure". So there is no match percent to show.'), readout('One thing to talk about', M.starter),
        fold('Show the math', [left, def.core.how])),
      back, coachCard(def.coach),
      tail({ tool: def.tool }, { title: entry.title, big: 'Nothing to compare yet', line: 'Eight taps each. See how you two match on money.', url: `${here()}?from=share`, text: entry.title }), small());
      draw(h('div.st-card.hero', { id: 'answer' }, h('div.st-eyebrow', {}, entry.title), h('p', { style: { margin: 0 } }, 'Your money match is'), h('div.st-big', {}, `${M.percent}%`),
        h('h1', {}, M.band.name), h('p', {}, M.band.line),
        h('div.st-two', {}, h('div', {}, h('strong', {}, 'Where you click'), h('ul', {}, M.click.map(row))), h('div', {}, h('strong', {}, 'Where you clash'), M.clash.length ? h('ul', {}, M.clash.map(row)) : h('p.st-small', {}, 'Nowhere. Same tap on every question.'))),
        left ? h('p.st-small.st-soft', { id: 'leftout' }, left) : null,
        readout('One thing to talk about', M.starter),
        fold('Show the math', [...M.rows.map(r => `${r.topic}: ${Math.round(r.gap * 100)}% apart`), left, def.core.how])),
      back, coachCard(def.coach),
      tail({ tool: def.tool }, { title: entry.title, big: `${M.percent}% · ${M.band.name}`, line: M.band.line, url: `${here()}?from=share`, text: `We are a ${M.percent}% money match. ${entry.title}` }), small());
    };
    const invite = mine => {
      keep({ a: mine });
      let show = false;
      const style = twinStyle(def, mine), say = h('span.st-small', { role: 'status', style: { marginLeft: '8px' } }, ''), url = () => `${here()}?a=${twinPack(def, mine, show)}`;
      const send = async () => { track('invite_sent', ID, { once: false }); const text = 'Are we money twins? Eight taps:';
        try { if (navigator.share) { await navigator.share({ text, url: url() }); return; } } catch { /* closed the sheet: the copy below still works */ }
        try { await navigator.clipboard.writeText(url()); say.textContent = 'Invite link copied. Send it to your person.'; } catch { say.replaceChildren(h('input', { readonly: '', value: url(), 'aria-label': 'Your invite link', style: { width: '100%' } })); } };
      draw(h('div.st-card.hero', { id: 'answer' }, h('div.st-eyebrow', {}, 'Your side is done'), h('h1', {}, 'Now invite your person'),
        style.some(s => s.word) ? [h('p', {}, 'Your money style, one word a topic:'), h('div.st-chips', {}, style.filter(s => s.word).map(s => h('span.st-tag', { title: s.topic }, s.word)))] : h('p', {}, 'You tapped "I\'m not sure" on every question, so there is no style to show yet. You can still send the link, or take it again.'),
        h('p', {}, 'Send the link to anyone. When they finish, they see your match and send it back to you with one tap.'),
        h('label.st-check', {}, h('input', { type: 'checkbox', id: 'showmine', onChange: e => { show = e.target.checked; } }), h('span', {}, 'Let them see my answers one by one')),
        h('p.st-small.st-soft', { style: { margin: '4px 0 8px' } }, 'Off: they see the match percent and the topics, not what you tapped.'),
        h('div.st-row', { id: 'invite' }, btn('Send my invite link', send, 'primary big'), say),
        h('div.st-row', { style: { marginTop: '12px' } }, btn('Take it again', () => { keep({ a: null }); twins(); }, 'slim'))), small());
    };
    if (A && B) return match(A.answers, B.answers, A.show, B.show, null);
    if (A) return intro(['Someone sent you this to see how the two of you match on money.', 'Eight taps, no dollar amounts. Then you both see the match.'], () => ask({}, mine => {
      track('invite_completed', ID); keepSignal(ID, 'pair', { title: 'Money twins' });
      let show = false;
      const say = h('span.st-small', { role: 'status', style: { marginLeft: '8px' } }, ''), url = () => `${here()}?a=${q.get('a')}&b=${twinPack(def, mine, show)}`;
      const send = async () => { try { if (navigator.share) { await navigator.share({ text: 'Our money match:', url: url() }); return; } } catch { /* the copy below still works */ }
        try { await navigator.clipboard.writeText(url()); say.textContent = 'Link copied. Send it back to them.'; } catch { say.replaceChildren(h('input', { readonly: '', value: url(), 'aria-label': 'The link to send back', style: { width: '100%' } })); } };
      match(mine, A.answers, true, A.show, h('div.st-card', { id: 'sendback' }, h('h2', { style: { marginTop: 0 } }, 'Send it back'), h('p', {}, 'They see the match when you send them this link.'),
        h('label.st-check', {}, h('input', { type: 'checkbox', id: 'showmine', onChange: e => { show = e.target.checked; } }), h('span', {}, 'Let them see my answers one by one')),
        h('div.st-row', { style: { marginTop: '8px' } }, btn('Send our match', send, 'primary'), say)));
    }), 'Start: 8 taps');
    const mine = kept().a;
    if (mine && twinRead(def, twinPack(def, mine))) return invite(mine);
    intro(def.intro, () => ask({}, invite), taps());
  }

  // ---- Higher or Lower ----
  function hilo(i = 0, right = 0) {
    const rounds = def.rounds;
    if (i >= rounds.length) {
      track('quiz_finished', ID, { once: false }); keepSignal(ID, `${right} of ${rounds.length}`);
      const end = def.ends.find(e => right >= e.from);
      return draw(h('div.st-card.hero', { id: 'answer' }, h('div.st-eyebrow', {}, entry.title), h('p', { style: { margin: 0 } }, 'You got'), h('div.st-big', {}, `${right} of ${rounds.length}`), h('p', {}, end.line),
        fold('Show the math', ['Every answer is what the monthly amount grows to, month by month, at 7% a year after inflation.', 'So each amount is in today\'s dollars. It is the same math as the growth tool.'])),
      coachCard(def.coach), tail({ tool: def.tool }, { title: entry.title, big: `${right} of ${rounds.length}`, line: end.line, url: `${here()}?from=share`, text: `I got ${right} of ${rounds.length}. ${entry.title}` }), small());
    }
    const R = askHiLo(rounds[i], ref), put = R.monthly * 12 * R.years;
    const reveal = pick => { const ok = pick === R.answer;
      draw(h('div.st-card.hero', { id: 'ask' }, h('div.st-eyebrow', {}, `Round ${i + 1} of ${rounds.length}`), h('h2.st-quizq', {}, R.text), h('p', { role: 'status' }, ok ? 'Yes.' : 'Not this time.', ` It grows to about ${money(Math.round(R.total / 1000) * 1000)}, ${R.answer} than ${money(R.guess)}.`),
        fold('Show the math', [`${money(R.monthly)} times 12 times ${R.years} years = ${money(put)} put in.`, `Growth at 7% a year after inflation adds ${money(Math.round((R.total - put) / 1000) * 1000)}.`]),
        h('div.st-row', {}, btn(i + 1 < rounds.length ? 'Next round' : 'See my score', () => hilo(i + 1, right + (ok ? 1 : 0)), 'primary big')))); };
    draw(h('div.st-card.hero', { id: 'ask' }, h('div.st-eyebrow', {}, `Round ${i + 1} of ${rounds.length}`), h('h2.st-quizq', {}, R.text), h('p', {}, `Does it grow to more or less than ${money(R.guess)}?`),
      h('div.st-row', { role: 'group', 'aria-label': 'Higher or lower' }, btn('Higher', () => reveal('higher'), 'primary big'), btn('Lower', () => reveal('lower'), 'primary big'))));
  }

  // ---- where a visit starts ----
  function start() {
    if (entry.kind === 'hilo') return intro(def.intro, () => hilo(), `Start: ${def.rounds.length} rounds`);
    if (def.pair) return twins();
    const shared = q.get('r') ? sharedCard(def, q.get('r')) : null, K = kept();
    if (K.a && siteCard(def, K.a, entry, all)) return result(K.a);
    if (shared) return intro(['Someone shared their result with you:', ...shared.lines], () => ask({}, result), `Find yours. ${taps().replace('Start: ', '')}`, h('p.st-code', {}, shared.title));
    intro(def.intro || [def.blurb], () => ask({}, result), taps());
  }
  start();
})();
