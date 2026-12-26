// SPDX-License-Identifier: AGPL-3.0-only
// One question per screen, drawn from data/questions.json. Tap a chip and it moves on; type a number if you know it.
import { h, btn, chip, bar, mount, toast } from '../ui.js?v=a8fa482c';
import * as store from '../store.js?v=a8fa482c';
import { steps, nextOpen, progress, roundMap, subMap, because, levelOf, answered } from '../flow.js?v=a8fa482c';
import { ledger } from './ledger.js?v=a8fa482c';
import { sharpened } from './outlook.js?v=a8fa482c';
import { amount } from './amount.js?v=a8fa482c';
import { totalLink } from './total.js?v=a8fa482c';
import { sourceList } from './sources.js?v=a8fa482c';
import { roughPlan, typicalOf } from '../math/rough.js?v=a8fa482c';
import { terms } from '../terms.js?v=a8fa482c';

export function ask(root, data, key, go, from, catchLine, at = null) {
  const level = levelOf(data, key),
    p = store.get(),
    list = steps(p, data, level),
    q = from && data.questions.find(x => x.id === key && x.if?.[1] === 'told'),
    // A question that is never asked on the way in (a setting, like how much shows at once) opens by its address.
    step = list.find(s => s.key === key) ?? (q ? { key, q, round: q.round, ask: q.ask } : null);
  if (!step) return go('plan');
  const i = list.indexOf(step),
    pr = progress(p, data, key);
  // From Profile it works as from the plan (one question, then back), and goes back to Profile.
  // The same from a page of My money (Money in, Money out, What you owe, What you have, My paycheck).
  const HOMES = ['profile', 'tasks', 'onepage', 'call', 'gather', 'in', 'out', 'owe', 'have', 'paycheck'],
    home = HOMES.includes(from) ? from : 'plan';
  from = from === 'done' || HOMES.includes(from) ? 'plan' : from;
  // "open": the next open question, opened from Today. Back is Today; Next goes on to the one after it.
  const back = () =>
    from === 'plan' || from === 'open' || (level > 1 && i === 0)
      ? go(home)
      : i > 0
        ? go(`q/${list[i - 1].key}?from=${level > 1 ? 'l2' : ''}`)
        : go('start');
  const next = () => {
    // One question from the plan, then back; a question with a follow-up (family help: how sure) asks that first.
    const then = step.q.then && steps(store.get(), data, levelOf(data, step.q.then)).find(s => s.key === step.q.then);
    if (from === 'plan') return go(then ? `q/${then.key}?from=${home}` : home);
    // A later level runs through its own questions, then back to the plan showing what got sharper.
    if (level > 1) {
      const l2 = steps(store.get(), data, level),
        at = l2.findIndex(s => s.key === key);
      const n = [...l2.slice(at + 1), ...l2.slice(0, Math.max(0, at))].find(s => !answered(s, store.get()));
      if (n) return go(`q/${n.key}?from=l2`);
      // A short set asked from one page of the plan (the real hourly wage, from Money in) goes back to that page.
      const to = data.rounds.find(r => r.id === step.round)?.back;
      go(to ?? 'plan');
      return to ? null : toast(sharpened(store.get()), null);
    }
    const n = nextOpen(store.get(), data, key);
    go(n ? `q/${n.key}${from === 'open' ? '?from=open' : ''}` : store.get().revealed ? 'plan' : 'reveal');
  };
  const done = (v, st) => {
    store.answer(
      step.q.into ?? step.key,
      v,
      st,
      `answer to "${step.ask.length > 28 ? step.ask.slice(0, 26) + '...' : step.ask}"`
    );
    // A rough total stands in for its parts: they wait in the sharpen list, not in the way.
    if (step.q.skips)
      store.change(pp => step.q.skips.forEach(k => pp.a[k] == null && (pp.st[k] = 'skip')), null, true, false);
    next();
  };
  // The question that holds the rough total this one is a part of, if it has one (math/guess.js).
  const tq = step.q.total ? data.questions.find(q => q.id === step.q.total) : null;

  // A typical value for this question, if there is one: shown in grey, the person's own only once tapped.
  if (level === 1 && step.q.type === 'amount') step.typical = step.q.typical ?? typicalOf(p, step.key);
  const body =
    step.q.type === 'ledger'
      ? ledger(step, p, next, at, tq)
      : step.q.type === 'sources'
        ? sourceList(step, p, next, at)
        : { pick, multi, amount, rate: amount }[step.q.type](step, p, done, next, from === 'plan');
  // From age and work on, the rough plan rides along under the question: grey where a typical number stands in.
  const rp = level === 1 && !from ? roughPlan(p) : null;
  // Where you are in this round. Tapping it opens one small tab per question, to jump straight to any of them.
  const tray = subtabs(subMap(p, data, key), go),
    left = level === 1 && from !== 'plan' && pr.left > 1 ? ` \u00b7 about ${pr.left} left` : '',
    spot = q ? 'A setting' : `${pr.round.title} \u00b7 ${pr.at} of ${pr.of}${left}`;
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
  const help = step.q.i ? h('p', { class: 'iline', hidden: true }, terms(step.q.i)) : null;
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
      h('h1', {}, terms(step.ask)),
      help ? [btn('Help with this', () => (help.hidden = !help.hidden), 'link'), help] : null,
      step.q.sub ? h('p', { class: 'muted qsub' }, terms(step.q.sub)) : null,
      body,
      // A tap question can be set aside too, like an amount: Today lists it as skipped until it is answered.
      ['pick', 'multi'].includes(step.q.type) ? btn('Skip for now', () => done(null, 'skip'), 'link') : null,
      tq && ['amount', 'sources'].includes(step.q.type) ? totalLink(step, tq, p, go) : null,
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
            : home !== 'plan'
              ? 'Back'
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
    step.q.options
      // optionsFrom: only the choices the person picked on an earlier pick-all question.
      .filter(([v]) => !step.q.optionsFrom || [].concat(p.a[step.q.optionsFrom] ?? []).includes(v))
      .map(([v, label, sub]) => chip(label, sub, cur === v, () => done(v)))
  );
}

function multi(step, p, done) {
  let picked = [].concat(p.a[step.q.into ?? step.key] ?? []);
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

// One slim bar for the rounds: a segment each, filled as far as that round is answered (mint when all of it is),
// the one you are in marked. Tap a segment to go to that round's first question.
function rounds(list, go) {
  if (!list.length) return []; // a later level has no rounds: nothing is drawn (null would print as a word)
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
