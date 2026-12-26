// SPDX-License-Identifier: AGPL-3.0-only
// On a live call (SLAM-LIVECALL-1): the what-if sandbox next to the real plan, the recap at the end of the call, the
// one-page summary to print or save as a PDF, and the gentle way in on Today. The numbers come from math/live.js.
import { h, btn, chip, bar, rail, mount, toast } from '../ui.js?v=02f3c634';
import * as store from '../store.js?v=02f3c634';
import { simPlan, tryIn, promote, keepSays } from '../math/scen.js?v=02f3c634';
import { RETURNS, WITHDRAWALS } from '../math/outlook.js?v=02f3c634';
import { returnOf, drawOf } from '../math/retire.js?v=02f3c634';
import { sideBySide, changes, suggestedSteps, recapText } from '../math/live.js?v=02f3c634';
import { tryRow } from './decks.js?v=02f3c634';
import { money } from '../math/fmt.js?v=02f3c634';

// ---- What-if ----
// A copy of the plan to try things on. Nothing reaches the real plan until "Keep this".
let w = {};
export function whatIfScreen(root, go, now = new Date()) {
  const p = store.get(),
    age = p.a.age ?? 30,
    stop0 = p.a.retire_age ?? 65,
    table = h('div', { class: 'cmp' }),
    will = h('p', { class: 'muted small', role: 'status' });
  const redraw = () => {
    will.textContent = `Keep this: ${keepSays(p, w).line}`;
    table.replaceChildren(
      h('div', { class: 'cmprow head' }, h('span', {}, ''), h('strong', {}, 'Real plan'), h('strong', {}, 'What-if')),
      ...sideBySide(p, simPlan(p, { w, stretches: [] }), now).map(r =>
        h(
          'div',
          { class: `cmprow${r.real === r.what ? '' : ' moved'}` },
          h('span', {}, r.label),
          h('span', {}, r.real),
          h('strong', {}, r.what)
        )
      )
    );
  };
  const slider = (label, key, min, max, step, start, fmt) => {
    const shown = h('strong', {}, fmt(w[key] ?? start));
    return h(
      'label',
      { class: 'slide' },
      h('span', { class: 'srow' }, h('span', {}, label), shown),
      h('input', {
        type: 'range',
        min,
        max,
        step,
        value: w[key] ?? start,
        'aria-label': label,
        oninput: e => {
          w[key] = +e.target.value;
          shown.textContent = fmt(w[key]);
          redraw();
        },
      })
    );
  };
  const presets = (label, list, key, cur) => {
    const row = h('div', { class: 'chips wrap' });
    const draw = () =>
      row.replaceChildren(
        ...list.map(([v, l]) =>
          chip(l, null, (w[key] ?? cur) === v, () => {
            w[key] = v;
            draw();
            redraw();
          })
        )
      );
    draw();
    return h('div', { class: 'pre' }, h('span', { class: 'muted small' }, label), row);
  };
  redraw();
  // Back, Keep and Discard all stay in the What if place.
  const leave = () => {
    w = {};
    go('try');
  };
  mount(
    root,
    rail(go),
    h(
      'main',
      { class: 'plan' },
      btn('\u2190 What if', leave, 'ghost small'),
      h('h1', {}, 'Change one thing'),
      h(
        'p',
        { class: 'muted' },
        'Move a slider and see your plan beside the change. Nothing is saved until you tap Keep this.'
      ),
      h(
        'section',
        { class: 'card whatif' },
        slider('Spend less each month', 'spend', 0, 2000, 50, 0, money),
        slider('Earn more each month', 'earn', 0, 3000, 100, 0, money),
        slider('The age you want work to be optional', 'stop', Math.max(35, Math.ceil(age) + 5), 75, 1, stop0, v =>
          String(v)
        ),
        presets('Return after inflation', RETURNS, 'realReturn', returnOf(p)),
        presets('Withdrawal rate', WITHDRAWALS, 'withdrawal', drawOf(p))
      ),
      h('section', { class: 'card' }, h('h2', {}, 'Side by side'), table),
      will,
      h(
        'div',
        { class: 'row' },
        btn(
          'Keep this',
          () => {
            // The same step as promoting an experiment: dates and rates change now; spending less and earning more
            // go on the list as things to do, and the plan follows once those numbers change.
            const kept = { ...w },
              says = keepSays(p, kept);
            if (!says.any) return toast(says.line);
            store.change(
              pp => {
                const i = (pp.scen ??= []).length;
                tryIn(pp, i, { w: kept });
                promote(pp, i);
                pp.scen.length = Math.min(pp.scen.length, i);
              },
              'Kept a what-if',
              true
            );
            leave();
            toast(says.kept, () => store.undo());
          },
          'primary'
        ),
        btn('Discard', leave, 'ghost')
      ),
      tryRow(() => ({ w: { ...w } }), leave)
    )
  );
}

// ---- End call ----
const SUBJECT = 'Your SLAM plan: our call today';
// What changed in the plan during the call, 2 or 3 next steps the coach taps from the plan's own, the recap to
// copy or email, and a copy kept in the client's history.
export function endCall(root, go, data, start, email, now = new Date()) {
  const names = Object.fromEntries((data?.questions ?? []).map(q => [q.id, q.short ?? q.id])),
    p = store.get(),
    changed = changes(start ?? p, p, names),
    offered = suggestedSteps(p, now);
  let picked = offered.slice(0, 2),
    text = '';
  const area = h('textarea', { rows: 14, 'aria-label': 'The recap' });
  const write = () => {
    text = recapText(p, { changed, steps: picked }, now);
    area.value = text;
  };
  area.oninput = () => (text = area.value);
  const mail = () => `mailto:${email}?subject=${encodeURIComponent(SUBJECT)}&body=${encodeURIComponent(text)}`;
  const kept = () =>
    store.change(pp => {
      pp.recaps = [...(pp.recaps ?? []), { at: now.toISOString(), text }].slice(-20);
    }, 'Recap saved to their history');
  const stepsBox = h('div', {});
  const drawSteps = () => {
    stepsBox.replaceChildren(
      h(
        'div',
        { class: 'chips wrap' },
        offered.map(s =>
          chip(s, null, picked.includes(s), () => {
            picked = picked.includes(s) ? picked.filter(x => x !== s) : [...picked, s].slice(-3);
            drawSteps();
            write();
          })
        )
      ),
      ...picked.map((s, i) =>
        h('input', {
          type: 'text',
          value: s,
          'aria-label': `Next step ${i + 1}`,
          oninput: e => {
            picked[i] = e.target.value;
            write();
          },
        })
      )
    );
  };
  drawSteps();
  write();
  mount(
    root,
    bar('End call', () => go('plan')),
    h(
      'main',
      { class: 'plan' },
      h(
        'section',
        { class: 'card' },
        h('h2', {}, 'What changed in the plan this call'),
        changed.length
          ? h(
              'ul',
              { class: 'list' },
              changed.map(c => h('li', {}, c.line))
            )
          : h('p', { class: 'muted' }, 'Nothing changed. You looked it over together.')
      ),
      h(
        'section',
        { class: 'card' },
        h('h2', {}, 'Next steps'),
        h('p', { class: 'muted small' }, 'Tap 2 or 3. Change the words in the boxes if you like.'),
        stepsBox
      ),
      h('section', { class: 'card' }, h('h2', {}, 'The recap'), area),
      h(
        'div',
        { class: 'row' },
        btn(
          'Copy recap',
          async () => {
            kept();
            // A browser can refuse the clipboard: the recap is saved all the same, and the box can be copied by hand.
            const copied = await navigator.clipboard?.writeText(text).then(
              () => true,
              () => false
            );
            toast(
              copied
                ? 'Recap copied and saved to their history.'
                : 'Saved to their history. Select the recap to copy it.'
            );
          },
          'primary'
        ),
        email
          ? h(
              'a',
              {
                class: 'btn ghost',
                href: mail(),
                onclick: e => {
                  e.currentTarget.href = mail();
                  kept();
                },
              },
              'Open in email'
            )
          : null,
        btn('Back to my clients', () => go('coach'), 'ghost')
      )
    )
  );
}

// ---- The gentle way in ----
// On Today when net worth is under zero or FI is more than 20 years off: the next milestone leads; the big numbers
// are one tap down. The first step is not named here: "Your next thing to do" says it once, right under.
export const gentleHero = (ld, stepBar) =>
  h(
    'section',
    { class: 'hero' },
    h('div', { class: 'label' }, 'Your next milestone'),
    h('h1', {}, ld.milestone),
    stepBar
  );
// Once opened it stays open when Today is drawn again (after "I did this", or a phone turned on its side).
let bigOpen = false;
export const bigNumbers = (...kids) =>
  h(
    'details',
    { class: 'card fold', open: bigOpen || null, ontoggle: e => (bigOpen = e.target.open) },
    h('summary', {}, 'See the big numbers'),
    ...kids
  );
