// Coaching and the funnel (SLAM-LADDER-1, Runs 7 and 8): the Work with Eli page says the two guarantees word for word
// and no price, the questions before a call are taps, the estimate of what coaching could be worth shows only with
// numbers on file, the brief carries amounts only when the person says so, a progress card needs consent, the funnel's
// drop-off is worked out from counts, and the mail function holds no key and sends only the site's own words.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { Store, newHousehold } from '../js/records.js';
import { offer, signal } from '../js/profile.js';
import { spotsLine, worthOf, briefOf, progressCardOf } from '../js/math/coaching.js';
import { funnelOf, biggestDrop, ROADS, STEP_WORDS } from '../js/math/funnel.js';
import { STEPS } from '../js/site/track.js';
import { RULES } from '../js/registry/assumptions.js';
import { SITE } from '../js/site/config.js';
const read = f => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const ref = JSON.parse(read('data/reference-2026.json')), W = JSON.parse(read('data/site/work.json'));
const plan = () => { const s = new Store(newHousehold({ name: 'My plan' })); for (const [k, v] of [['takeHome', 5000], ['gut', 4000], ['savings', 6000], ['invested', 100000]]) offer(s, k, v, { source: 'tool' }); return s; };

test('Work with Eli: the headline, both guarantees word for word, the stack, and no price anywhere', () => {
  const page = read('work.html').replace(/&#39;|&apos;/g, '\'');
  assert.ok(page.includes('Know you\'re okay, and know your next move'));
  assert.ok(page.includes('If I don\'t find you at least my fee in bank bonuses, card bonuses, or cut fees, you don\'t pay.'));
  assert.ok(page.includes('Do the homework, and if you don\'t feel clearer by session 3, full refund.'));
  assert.ok(page.includes('rolls over toward the full program if you join within 30 days'));
  assert.equal(W.stack.length, 6); for (const words of ['spending map', 'FIRE date', 'partner money session', 'fee X-Ray', 'free yearly reset', 'bank and card bonus map']) assert.ok(page.toLowerCase().includes(words.toLowerCase()), words);
  assert.ok(page.includes(SITE.PROGRAM_NAME)); assert.match(page, /data-spots hidden/); assert.match(page, /Coaching and education, not investment advice\./);
  for (const f of ['work.html', 'booked.html', 'guarantee.html', 'about.html', 'faq.html']) assert.doesNotMatch(read(f).replace(/<div class="si-menu"[\s\S]*?<\/header>/, ''), /\$\s?\d|\d+\s?(dollars|USD)|per (session|month|hour)/i, `${f} names no price`); // the menu names every quiz, one with an amount in its name
  for (const p of W.proof) assert.ok(page.includes(p), p);
  assert.deepEqual(W.testimonials, [], 'the testimonials section is ready to fill and shows nothing until it is');
});
test('the questions before a call: five, all taps, and they cover what the run names', () => {
  assert.deepEqual(W.questions.map(q => q.id), ['going', 'worry', 'tried', 'timing', 'paid']);
  for (const q of W.questions) { assert.ok(q.options.length >= 3 && q.options.length <= 7, q.id); assert.match(q.q, /\?$/); }
  const js = read('js/site/work.js');
  assert.doesNotMatch(js, /textarea|type: 'text'/, 'no typing'); assert.match(js, /SITE\.CALENDLY_URL/); assert.match(js, /qualify_finished/); assert.match(js, /call_booked/);
  assert.equal(SITE.CALENDLY_URL, 'https://calendly.com/stresslessaboutmoney/free-money-fit-call');
  const prep = read('booked.html'); assert.match(prep, /What to bring/); assert.match(prep, /Three things to think about/); assert.equal(W.think.length, 3); assert.match(prep, /noindex/);
});
test('founding spots: "X of 10 founding spots left", and nothing when the number cannot be read', () => {
  assert.equal(spotsLine(7, 10), '7 of 10 founding spots left'); assert.equal(spotsLine(10, 10), '10 of 10 founding spots left');
  assert.match(spotsLine(0, 10), /taken/); for (const bad of [NaN, -1, 11, 2.5, null]) assert.equal(spotsLine(bad, 10), null);
});
test('what this could be worth: only with numbers on file, each part with its math, the card bonus never beside card debt', () => {
  assert.deepEqual(worthOf(new Store(newHousehold({ name: 'x' })).doc), { ready: false });
  const s = plan(), w = worthOf(s.doc);
  assert.deepEqual(w.parts.map(p => p.id), ['bank', 'card']); assert.equal(w.total, RULES.worthBankBonus + RULES.worthCardBonus); for (const p of w.parts) assert.ok(p.math.length > 20);
  s.setDoc('settings', { start: { feexray_fee: 0.01 } });
  const f = worthOf(s.doc); assert.equal(f.parts.at(-1).amount, 1000); assert.equal(f.total, RULES.worthBankBonus + RULES.worthCardBonus + 1000); assert.match(f.note, /Not a promise/);
  offer(s, 'debt:Credit card', 3000, { source: 'tool' }); assert.ok(!worthOf(s.doc).parts.some(p => p.id === 'card'));
});
test('the brief for the coach: the taps and quiz types always, amounts only when the person says so', () => {
  const s = plan(); signal(s, 'personality', 'water', { title: 'Water: the Feeler' });
  const answers = Object.fromEntries(W.questions.map(q => [q.id, q.options[0]]));
  const lean = briefOf({ answers, questions: W.questions, doc: s.doc, ref, sendNumbers: false, refName: 'moishehouse', now: new Date('2026-12-19T12:00:00Z') });
  assert.match(lean, /Came through: moishehouse/); assert.match(lean, /What is the main thing going on\? Debt I want gone/); assert.match(lean, /personality: Water: the Feeler/); assert.doesNotMatch(lean, /\$/);
  const full = briefOf({ answers, questions: W.questions, doc: s.doc, ref, sendNumbers: true });
  assert.match(full, /Take-home pay a month: \$5,000 \(Close\)/); assert.match(full, /Savings rate: 20%/); assert.match(full, /steps done/); assert.ok(full.length < 6000);
});
test('a progress card needs consent, and shows amounts only with a second yes', () => {
  const first = { at: '2026-09-01T00:00:00Z', debt: 9000, cushion: 1, steps: 1 }, now = { at: '2026-12-19T00:00:00Z', debt: 5000, cushion: 2.5, steps: 3 };
  assert.equal(progressCardOf(first, now, {}), null); assert.equal(progressCardOf(first, now, { numbers: true }), null, 'no card without the first yes');
  const plain = progressCardOf(first, now, { ok: true }); assert.deepEqual(plain.lines, ['Debt paid down', 'A bigger cushion', '2 steps of the path done']); assert.doesNotMatch(JSON.stringify(plain), /\$|Ana/);
  const full = progressCardOf(first, now, { ok: true, numbers: true, name: 'Ana' }); assert.equal(full.title, 'Ana\'s progress'); assert.deepEqual(full.lines.slice(0, 2), ['$4,000 of debt paid off', '1.5 more months of cushion']);
  assert.equal(progressCardOf(first, first, { ok: true }), null, 'nothing moved, no card');
  const page = read('js/site/account.js'); assert.match(page, /Ask for a testimonial/); assert.match(page, /Eli may share this with my first name/);
});
test('the funnel: every step has words and a road, and the drop-off comes from the counts', () => {
  for (const s of STEPS) assert.ok(STEP_WORDS[s], s);
  assert.deepEqual([...new Set(ROADS.flatMap(r => r.steps))].sort(), [...STEPS].filter(s => s !== 'question_opened').sort(), 'every step but the first tap is on a road');
  const F = funnelOf({ steps: [{ step: 'tool_opened', people: 40 }, { step: 'result_shown', people: 30 }, { step: 'save_tapped', people: 6 }], items: [{ step: 'tool_opened', item: 'rent', people: 14 }, { step: 'tool_opened', item: 'payoff', people: 20 }, { step: 'quiz_finished', item: 'personality', people: 3 }], refs: [{ ref: 'moishehouse', step: 'tool_opened', people: 7 }, { ref: 'moishehouse', step: 'call_booked', people: 1 }, { ref: 'abc', step: 'quiz_started', people: 9 }], emails: 2, calls: 1 });
  const road = F.roads[0]; assert.equal(road.steps[0].kept, null); assert.equal(road.steps[1].kept, 0.75); assert.equal(road.steps[2].lost, 24); assert.equal(road.steps[3].people, 0);
  assert.equal(biggestDrop(road), '24 people stopped before "Tapped Save this".');
  assert.deepEqual(F.tops.tools.map(t => t.item), ['payoff', 'rent']); assert.deepEqual(F.partners.map(p => [p.ref, p.arrived, p.calls]), [['abc', 9, 0], ['moishehouse', 7, 1]]);
  assert.equal(funnelOf(null).empty, true); assert.equal(biggestDrop(funnelOf(null).roads[0]), null);
});
test('the mail function: no key in code, only the site\'s own words, consent and a way out on every follow-up', () => {
  const fn = read('supabase/functions/mail/index.ts');
  assert.doesNotMatch(fn, /re_[A-Za-z0-9]{8,}|sb_secret|eyJ[A-Za-z0-9_-]{20,}/, 'no key'); assert.match(fn, /Deno\.env\.get/); assert.match(fn, /RESEND_API_KEY/);
  assert.match(fn, /body\.consent !== true/); assert.match(fn, /List-Unsubscribe-Post/); assert.match(fn, /unsubscribed_at/);
  assert.doesNotMatch(fn, /body\.(extra|text|html|subject|lines)/, 'nothing a visitor types goes into an email');
  assert.match(fn, /send\(COACH,/, 'the brief goes to the coach only');
  assert.equal(execFileSync('node', ['tools/mail_content.mjs', '--check'], { cwd: new URL('..', import.meta.url), encoding: 'utf8' }).trim(), 'the mail content is current');
  const M = JSON.parse(read('data/site/mail.json'));
  assert.equal(M.story.ready, false, 'the client story is a placeholder and is skipped until Eli writes it');
  for (const id of ['personality:water', 'firetype:coast', 'rent', 'twins']) assert.ok(M.content[id]?.title && M.content[id].page, id);
  assert.doesNotMatch(JSON.stringify(M), /\u2014/);
});
test('the admin page: closed unless the database says admin, and it sets the spots and exports', () => {
  const js = read('js/site/admin.js');
  assert.match(js, /cloud\.rpc\('is_admin'\)/); assert.match(js, /founding_spots_left/); assert.match(js, /admin_funnel/); assert.match(js, /admin_backup_site/);
  for (const words of ['7 days', '30 days', 'All time', 'Partner links', 'Call requests', 'Export all data']) assert.ok(js.includes(words), words);
  assert.match(read('admin.html'), /noindex/);
});

// SLAM-INVITE-6: the admin page's one line about the weekly tip. Counts only.
test('the weekly tip in two counts: still to confirm (waiting or asked), and confirmed', async () => {
  const { tipCounts } = await import('../js/math/funnel.js');
  assert.deepEqual(tipCounts([{ status: 'waiting' }, { status: 'asked' }, { status: 'confirmed' }, { status: 'confirmed' }]), { waiting: 2, confirmed: 2 });
  assert.deepEqual(tipCounts(null), { waiting: 0, confirmed: 0 });
  const page = (await import('node:fs')).readFileSync(new URL('../js/site/admin.js', import.meta.url), 'utf8');
  assert.match(page, /tip_waiting\?select=status'/, 'the page asks for the status alone, never an address');
  assert.match(page, /`Tips: \$\{ui\.tipCounts\.waiting\} waiting, \$\{ui\.tipCounts\.confirmed\} confirmed`/);
});
