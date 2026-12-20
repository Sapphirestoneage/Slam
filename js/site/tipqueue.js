// SPDX-License-Identifier: AGPL-3.0-only
// The weekly tip, on the admin page (SLAM-INVITE-3). Eli keeps a queue of tips in the table tip_queue (the admin only,
// test/doors.test.js). The first one is "Next tip": its title and words sit in boxes, ready to edit, over one big
// button that sends it. Sending is the mail function's job (kind send_tip): it emails the weekly list, keeps the tip
// in sent_tips for the Tips page, and then this screen takes the tip out of the queue. Until email is set up the
// button is there, switched off, and says so. The order and the checks are in js/site/tips.js.
import { h, btn } from '../solo/shell.js';
import { queueOf, moveTip, tipCheck, tipButton } from './tips.js';

const WAITING = 'Sending turns on when email is set up';

// cloud: the signed-in admin's calls (js/cloud.js). Returns the card; it redraws itself.
export async function tipCard(cloud) {
  const card = h('div.st-card', { id: 'tips' });
  const S = { tips: [], ready: false, pages: [], note: '', edit: null, adding: false, open: null };
  let live = null;
  const read = async () => { S.tips = queueOf(await cloud.rest('tip_queue?select=id,title,body,link,position,created_at&order=position,created_at')); };
  const pagesOf = async () => { // the public tools and quizzes a tip can point to
    const got = r => (r.ok ? r.json() : {}), none = () => ({});
    const [t, q] = await Promise.all([fetch('data/site/tools.json').then(got).catch(none), fetch('data/site/quizzes.json').then(got).catch(none)]);
    return [...(t.tools ?? []), ...(q.quizzes ?? []).filter(x => !x.hidden)].map(x => [x.page, x.short ?? x.q ?? x.title]).filter(([page, name]) => page && name);
  };
  const say = async (note, work) => { try { await work(); await read(); S.note = note; } catch { S.note = 'That did not save. Check your connection and try again.'; } draw(); };

  // The boxes of one tip: title, words, the tool it points to. `id` names the boxes so a label finds its box.
  const boxes = (tip, id) => {
    const title = h('input.ad-in', { type: 'text', id: `${id}title`, maxlength: '140', value: tip.title ?? '', autocomplete: 'off' });
    const body = h('textarea.ad-in', { id: `${id}body`, rows: '5', maxlength: '4000' }, tip.body ?? '');
    const known = S.pages.some(([page]) => page === tip.link), link = h('select.ad-in', { id: `${id}link` },
      h('option', { value: '' }, 'No tool'), tip.link && !known ? h('option', { value: tip.link, selected: true }, tip.link) : null,
      S.pages.map(([page, name]) => h('option', { value: page, selected: page === tip.link ? true : null }, name)));
    const field = (label, box, help) => h('div.st-field', {}, h('label.st-flabel', { for: box.id, style: { display: 'block' } }, label), box, help ? h('p.st-small.st-soft', { style: { margin: '4px 0 0' } }, help) : null);
    return { el: h('div', {}, field('Title', title, 'One line.'), field('The tip', body, '2 to 4 short sentences.'), field('The tool it ends with', link, 'The email and the Tips page end with a button: "Open: " and this name.')),
      value: () => ({ title: title.value.trim(), body: body.value.trim(), link: link.value || null }) };
  };
  const save = (tip, v) => { const miss = tipCheck(v); if (miss) { S.note = miss; return draw(); } S.edit = null;
    return say(`Saved: ${v.title}`, () => cloud.rest(`tip_queue?id=eq.${tip.id}`, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ ...v, updated_at: new Date().toISOString() }) })); };
  const add = v => { const miss = tipCheck(v); if (miss) { S.note = miss; return draw(); } S.adding = false;
    return say(`Added to the end of the queue: ${v.title}`, () => cloud.rest('tip_queue', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ ...v, position: Math.max(0, ...S.tips.map(t => t.position ?? 0)) + 1 }) })); };
  const remove = tip => { if (!globalThis.confirm(`Remove "${tip.title}" from the queue?`)) return null;
    return say(`Removed: ${tip.title}`, () => cloud.rest(`tip_queue?id=eq.${tip.id}`, { method: 'DELETE', headers: { Prefer: 'return=minimal' } })); };
  const move = (tip, by) => say(by < 0 ? `Moved up: ${tip.title}` : `Moved down: ${tip.title}`, async () => { S.open = null;
    for (const c of moveTip(S.tips, tip.id, by)) await cloud.rest(`tip_queue?id=eq.${c.id}`, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ position: c.position }) }); });
  // Send: the words in the boxes go out as they are, then the tip leaves the queue. Nothing leaves it unless it was sent.
  const send = async (tip, v) => {
    const miss = tipCheck(v); if (miss) { S.note = miss; return draw(); }
    S.note = 'Sending...'; draw();
    const r = await cloud.fn('mail', { kind: 'send_tip', ...v, button: tipButton(v.link, Object.fromEntries(S.pages)) });
    if (r?.status === 'not_set_up') { S.ready = false; S.note = 'Email is not set up yet, so nothing was sent. The tip stays in the queue.'; return draw(); }
    if (!r?.sent) { S.note = 'The tip did not go out, so it stays in the queue. Try again in a minute.'; return draw(); }
    return say(`Sent to ${r.sent} ${r.sent === 1 ? 'person' : 'people'}. It is on the Tips page now.`, () => cloud.rest(`tip_queue?id=eq.${tip.id}`, { method: 'DELETE', headers: { Prefer: 'return=minimal' } }));
  };

  function draw() {
    // What Eli typed in the Next tip boxes and has not saved yet stays through a redraw (a move, an add, a note).
    const [next, ...rest] = S.tips, typed = live && next && live.id === next.id ? live.form.value() : null;
    const form = next ? boxes({ ...next, ...typed }, 'next') : null, fresh = S.adding ? boxes({}, 'new') : null;
    live = next ? { id: next.id, form } : null;
    const row = (tip, i) => {
      const editing = S.edit === tip.id, b = editing ? boxes(tip, `e${i}`) : null, name = S.pages.find(([page]) => page === tip.link)?.[1] ?? tip.link;
      return h('div.ad-tip', {},
        h('details.si-fold', { open: editing || S.open === tip.id ? true : null, onToggle: e => { S.open = e.target.open ? tip.id : S.open === tip.id ? null : S.open; } }, h('summary', {}, tip.title),
          editing ? h('div', {}, b.el, h('div.st-row', {}, btn('Save', () => save(tip, b.value()), 'primary'), btn('Cancel', () => { S.edit = null; draw(); }, 'slim')))
            : h('div', {}, h('p', {}, tip.body), name ? h('p.st-small.st-soft', {}, `Ends with the button "Open: ${name}"`) : null,
              h('div.st-row', {}, btn('Edit', () => { S.edit = tip.id; S.note = ''; draw(); }, 'slim'), btn('Remove', () => remove(tip), 'slim')))),
        h('button.st-btn.slim.ad-move', { type: 'button', 'aria-label': `Move up: ${tip.title}`, onClick: () => move(tip, -1) }, '\u2191'),
        h('button.st-btn.slim.ad-move', { type: 'button', 'aria-label': `Move down: ${tip.title}`, disabled: i === rest.length - 1 ? true : null, onClick: () => move(tip, 1) }, '\u2193'));
    };
    card.replaceChildren(h('h2', { style: { marginTop: 0 } }, 'Weekly tip'),
      S.note ? h('p.st-note', { role: 'status', id: 'tipnote' }, S.note) : null,
      next ? h('div', { id: 'nexttip' }, h('h3', { style: { margin: '0 0 8px' } }, 'Next tip'), form.el,
        h('div.st-row', {}, btn('Save changes', () => save(next, form.value()), 'slim')),
        h('button.st-btn.primary.wide', { type: 'button', id: 'sendtip', style: { marginTop: '12px' }, disabled: S.ready ? null : true, onClick: () => send(next, form.value()) }, S.ready ? 'Send this week\u2019s tip' : WAITING),
        S.ready ? h('p.st-small.st-soft', { style: { margin: '6px 0 0' } }, 'It goes to everyone on the weekly list, then shows under Past tips.') : null)
        : h('p', {}, 'No tip is waiting. Add one below.'),
      h('h3', { style: { margin: '18px 0 8px' } }, rest.length ? `In the queue: ${rest.length}` : 'In the queue'),
      rest.length ? h('div', { id: 'tipqueue' }, rest.map(row)) : h('p.st-small.st-soft', {}, 'Nothing after the next tip yet.'),
      fresh ? h('div', { id: 'newtip', style: { marginTop: '12px' } }, h('h3', { style: { margin: '0 0 8px' } }, 'A new tip'), fresh.el, h('div.st-row', {}, btn('Add to the queue', () => add(fresh.value()), 'primary'), btn('Cancel', () => { S.adding = false; draw(); }, 'slim')))
        : h('div.st-row', { style: { marginTop: '12px' } }, btn('Add a tip', () => { S.adding = true; S.note = ''; draw(); document.getElementById('newtitle')?.focus(); })));
  }
  try { [S.pages] = await Promise.all([pagesOf(), read()]); S.ready = (await cloud.fn('mail', { kind: 'tip_ready' }))?.status === 'ready'; /* 'not_set_up' until the email key exists */ draw(); }
  catch { card.replaceChildren(h('h2', { style: { marginTop: 0 } }, 'Weekly tip'), h('p', {}, 'The tips could not be read just now. Try again in a minute.')); }
  return card;
}
