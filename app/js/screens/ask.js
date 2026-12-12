// SPDX-License-Identifier: AGPL-3.0-only
// One question per screen, drawn from data/questions.json. Tap a chip and it moves on; type a number if you know it.
import { h, btn, chip, bar, mount, toast } from '../ui.js?v=de4a516d';
import * as store from '../store.js?v=de4a516d';
import {
  steps,
  chipsOf,
  nextOpen,
  progress,
  roundMap,
  subMap,
  because,
  levelOf,
  answered,
} from '../flow.js?v=de4a516d';
import { ledger } from './ledger.js?v=de4a516d';
import { money } from '../math/fmt.js?v=de4a516d';
import { sharpened } from './outlook.js?v=de4a516d';
import { perMonth } from '../math/picture.js?v=de4a516d';
import { roughPlan } from '../math/rough.js?v=de4a516d';

export function ask(root, data, key, go, from, catchLine, at = null) {
  const level = levelOf(data, key),
    p = store.get(),
    list = steps(p, data, level),
    step = list.find(s => s.key === key);
  if (!step) return go('plan');
  const i = list.indexOf(step),
    pr = progress(p, data, key);
  // From Profile it works as from the plan (one question, then back), and goes back to Profile.
  const home = from === 'profile' ? 'profile' : 'plan';
  from = from === 'done' || from === 'profile' ? 'plan' : from;
  const back = () =>
    from === 'plan' || (level > 1 && i === 0)
      ? go(home)
      : i > 0
        ? go(`q/${list[i - 1].key}?from=${level > 1 ? 'l2' : ''}`)
        : go('start');
  const next = () => {
    if (from === 'plan') return go(home);
    // A later level runs through its own questions, then back to the plan showing what got sharper.
    if (level > 1) {
      const l2 = steps(store.get(), data, level),
        at = l2.findIndex(s => s.key === key);
      const n = [...l2.slice(at + 1), ...l2.slice(0, Math.max(0, at))].find(s => !answered(s, store.get()));
      if (n) return go(`q/${n.key}?from=l2`);
      go('plan');
      return toast(sharpened(store.get()), null);
    }
    const n = nextOpen(store.get(), data, key);
    go(n ? `q/${n.key}` : store.get().revealed ? 'plan' : 'reveal');
  };
  const done = (v, st) => {
    store.answer(step.key, v, st, `answer to "${step.ask.length > 28 ? step.ask.slice(0, 26) + '...' : step.ask}"`);
    next();
  };

  const body =
    step.q.type === 'ledger'
      ? ledger(step, p, next, at)
      : { pick, multi, amount, rate: amount }[step.q.type](step, p, done, next, from === 'plan');
  // From age and work on, the rough plan rides along under the question: grey where a typical number stands in.
  const rp = level === 1 && !from ? roughPlan(p) : null;
  // Where you are in this round. Tapping it opens one small tab per question, to jump straight to any of them.
  const tray = subtabs(subMap(p, data, key), go),
    left = level === 1 && from !== 'plan' && pr.left > 1 ? ` \u00b7 about ${pr.left} left` : '',
    spot = `${pr.round.title} \u00b7 ${pr.at} of ${pr.of}${left}`;
  if (tray) tray.hidden = true;
  const where = tray
    ? h(
        'button',
        {
          type: 'button',
          class: 'where',
          'aria-expanded': 'false',
          onclick: () => {
            tray.hidden = !tray.hidden;
            where.setAttribute('aria-expanded', String(!tray.hidden));
          },
        },
        spot
      )
    : h('div', { class: 'label' }, spot);
  const help = step.q.i ? h('p', { class: 'iline', hidden: true }, step.q.i) : null;
  mount(
    root,
    bar('Am I okay?', back),
    rounds(roundMap(p, data, key), go),
    h(
      'main',
      { class: 'ask' },
      catchLine ? h('p', { class: 'tip' }, catchLine) : null,
      where,
      tray,
      (why =>
        why
          ? h(
              'p',
              { class: 'because' },
              why,
              ' \u00b7 ',
              btn('Change', () => go(`q/${step.q.if[0]}`), 'link')
            )
          : null)(because(step, p, data)),
      h('h1', {}, step.ask),
      help ? [btn('Help with this', () => (help.hidden = !help.hidden), 'link'), help] : null,
      step.q.sub ? h('p', { class: 'muted qsub' }, step.q.sub) : null,
      body,
      rp
        ? h(
            'details',
            { class: 'card roughplan' },
            h(
              'summary',
              {},
              h('span', { class: 'label' }, rp.rough ? 'Your rough plan \u25b8' : 'Your plan so far \u25b8'),
              h('small', { class: 'muted' }, rp.summary)
            ),
            h(
              'ul',
              { class: 'list' },
              rp.lines.map(l =>
                h(
                  'li',
                  { class: l.solid ? '' : 'typical' },
                  h('span', {}, l.label),
                  h('strong', {}, l.value),
                  h('small', {}, l.solid ? 'From your answers' : 'Typical for now')
                )
              )
            ),
            h('p', { class: 'muted small' }, rp.note)
          )
        : null,
      h(
        'p',
        { class: 'foot' },
        btn(
          home === 'profile'
            ? 'Back to Profile'
            : from === 'plan' || level > 1
              ? 'Back to my plan'
              : "Stop here, I'll come back",
          () => go(store.get().started ? home : 'start'),
          'link'
        )
      )
    )
  );
  // Opened on one line of a list (from Profile or the audit): bring that line into view.
  if (at) root.querySelector('.ihead[aria-expanded="true"]')?.scrollIntoView({ block: 'center' });
}

function pick(step, p, done) {
  // A likely answer from an earlier one (picked "Getting on the same page" → "The two of us") starts highlighted.
  const cur =
    p.a[step.key] ??
    Object.entries(step.q.suggest ?? {})
      .map(([k, m]) =>
        []
          .concat(p.a[k] ?? [])
          .map(v => m[v])
          .find(Boolean)
      )
      .find(Boolean);
  return h(
    'div',
    { class: 'chips col' },
    step.q.options.map(([v, label, sub]) => chip(label, sub, cur === v, () => done(v)))
  );
}

function multi(step, p, done) {
  let picked = [...(p.a[step.key] || [])];
  const wrap = h('div');
  const draw = () =>
    wrap.replaceChildren(
      h(
        'div',
        { class: 'chips col' },
        step.q.options.map(([v, label, sub]) =>
          chip(label, sub, picked.includes(v), () => {
            picked =
              v === 'none'
                ? ['none']
                : picked.includes(v)
                  ? picked.filter(x => x !== v)
                  : [...picked.filter(x => x !== 'none'), v];
            draw();
          })
        )
      ),
      btn('Next', () => done(picked), 'primary wide', { disabled: picked.length ? null : true })
    );
  draw();
  return wrap;
}

// Amounts and rates: chips are a guess, a typed number is close, typed and checked is exact.
function amount(step, p, done, next, sharpening) {
  const isRate = step.q.type === 'rate',
    cur = p.a[step.key];
  // A plain number, with no $ in front: an age, or how many.
  const plain = ['years', 'count'].includes(step.q.unit);
  const show = v => (isRate ? `${+(v * 100).toFixed(2)}%` : plain ? String(v) : money(v));
  const input = h('input', {
    type: 'text',
    inputmode: 'decimal',
    class: 'num',
    placeholder: isRate ? '6.66' : '0',
    'aria-label': 'Type the number',
  });
  if (typeof cur === 'number' && !(step.q.chips || []).some(([v]) => v === cur))
    input.value = isRate ? +(cur * 100).toFixed(2) : cur;
  let sure = 'close';
  const seg = h('div', { class: 'seg mini', role: 'group', 'aria-label': 'How sure' });
  const drawSeg = () =>
    seg.replaceChildren(
      ...['guess', 'close', 'exact'].map(st =>
        h(
          'button',
          {
            type: 'button',
            class: sure === st ? 'on' : '',
            onclick: () => {
              sure = st;
              drawSeg();
            },
          },
          st[0].toUpperCase() + st.slice(1)
        )
      )
    );
  drawSeg();
  // Paid by the week (unemployment): one tap says so, and the plan keeps the month (week x 52 / 12).
  let per = 'month';
  const perSeg = step.q.per ? h('div', { class: 'seg mini', role: 'group', 'aria-label': 'How often' }) : null;
  const drawPer = () =>
    perSeg?.replaceChildren(
      ...[
        ['week', 'A week'],
        ['month', 'A month'],
      ].map(([k, l]) =>
        h(
          'button',
          {
            type: 'button',
            class: per === k ? 'on' : '',
            'aria-pressed': String(per === k),
            onclick: () => {
              per = k;
              drawPer();
              ranges();
            },
          },
          l
        )
      )
    );
  const use = () => {
    const n = parseFloat(String(input.value).replace(/[$,%\s]/g, ''));
    if (!Number.isFinite(n) || n < 0) {
      input.focus();
      input.classList.add('want');
      return;
    }
    done(isRate ? n / 100 : perMonth(n, per), sure);
  };
  input.addEventListener('keydown', e => {
    if (e.key === 'Enter') use();
  });
  // A range chip (age 25 to 29) opens its exact numbers: one more tap makes it exact, or keep the middle.
  const grid = h('div', { class: 'chips grid' });
  const ranges = () =>
    grid.replaceChildren(
      ...(per === 'week' ? weekChipsOf(step) : chipsOf(step, p)).map(([v, label, range]) =>
        chip(
          label || show(v),
          label && step.q.unit !== 'years' ? show(v) : null,
          (per === 'month' && cur === v) || (range && cur >= range[0] && cur <= range[1]),
          () => (range ? exact(range, v) : done(perMonth(v, per), per === 'week' ? 'close' : 'guess'))
        )
      )
    );
  const exact = ([lo, hi], mid) =>
    grid.replaceChildren(
      ...Array.from({ length: hi - lo + 1 }, (_, i) => lo + i).map(n =>
        chip(String(n), null, cur === n, () => done(n, 'exact'))
      ),
      chip('Somewhere in there', null, false, () => done(mid, 'guess')),
      chip('\u2190 Other ages', null, false, ranges)
    );
  ranges();
  drawPer();
  return h(
    'div',
    {},
    perSeg ? h('div', { class: 'row' }, h('span', { class: 'muted small' }, 'It comes in'), perSeg) : null,
    grid,
    step.q.skip ? btn(step.q.skip, () => done(null, 'skip'), 'ghost wide') : null,
    // Chips first. The box to type in opens on its own when there is something typed, or when sharpening.
    h(
      'details',
      { class: 'typed', open: sharpening || input.value !== '' || !chipsOf(step, p).length ? true : null },
      h('summary', {}, 'Know the number? Type it'),
      h(
        'div',
        { class: 'row' },
        h('span', { class: 'unit' }, isRate ? '%' : plain ? '' : '$'),
        input,
        btn('Use this', use, 'primary')
      ),
      // Typing a number counts as close. Exact is for sharpening, from the plan, when the statement is open.
      plain || !sharpening ? null : h('div', { class: 'row' }, h('span', { class: 'muted small' }, 'How sure?'), seg)
    )
  );
}

// One slim bar for the rounds: a segment each, filled as far as that round is answered (mint when all of it is),
// the one you are in marked. Tap a segment to go to that round's first question.
function rounds(list, go) {
  if (!list.length) return null;
  return h(
    'nav',
    { class: 'rounds', 'aria-label': 'Rounds' },
    list.map(r =>
      h(
        'button',
        {
          type: 'button',
          class: `round${r.here ? ' here' : ''}${r.got === r.of ? ' full' : ''}`,
          'aria-current': r.here ? 'step' : null,
          'aria-label': `${r.title}: ${r.got} of ${r.of} answered. Go to its first question.`,
          title: `${r.title}: ${r.got} of ${r.of}`,
          onclick: () => r.first && go(`q/${r.first}`),
        },
        h('span', { class: 'track' }, h('i', { style: `width:${Math.round(r.fill * 100)}%` })),
        h('small', {}, r.short)
      )
    )
  );
}

// One small tab per question in this round. Filled when answered; tap to go to it.
function subtabs(subs, go) {
  if (subs.length < 2) return null;
  return h(
    'nav',
    { class: 'subtabs', 'aria-label': 'Questions in this round' },
    subs.map(s =>
      h(
        'button',
        {
          type: 'button',
          class: `qtab${s.done ? ' done' : ''}${s.here ? ' here' : ''}`,
          'aria-current': s.here ? 'step' : null,
          'aria-label': `Question ${s.no}: ${s.ask}${s.done ? ' (answered)' : ''}`,
          title: s.ask,
          onclick: () => go(`q/${s.key}`),
        },
        String(s.no)
      )
    )
  );
}
