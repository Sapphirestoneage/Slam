// SPDX-License-Identifier: AGPL-3.0-only
// One question per screen, drawn from data/questions.json. Tap a chip and it moves on; type a number if you know it.
import { fine } from '../../parts.js?v=fdb502f6';
import { h, btn, chip, bar, mount, toast } from '../../ui.js?v=fdb502f6';
import * as store from '../../store.js?v=fdb502f6';
import {
  steps,
  nextOpen,
  progress,
  leftShown,
  roundMap,
  subMap,
  because,
  levelOf,
  answered,
  holds,
  inPassMode,
} from '../../flow.js?v=fdb502f6';
import { ledger } from '../money/ledger.js?v=fdb502f6';
import { sharpened } from '../whatif/outlook.js?v=fdb502f6';
import { amount } from './amount.js?v=fdb502f6';
import { totalLink } from './total.js?v=fdb502f6';
import { sourceList } from '../money/sources.js?v=fdb502f6';
import { group, split, pad, rates } from './roads.js?v=fdb502f6';
import { fiveBeside } from './five.js?v=fdb502f6';
import { PARTS, partGraph } from '../../math/today/five.js?v=fdb502f6';
import { typicalOf } from '../../math/core/rough.js?v=fdb502f6';
import { terms } from '../../terms.js?v=fdb502f6';

// After "I did this": the line that asks for the new number, so the plan stays true.
export const CATCH = {
  littlee: 'Nice. You moved money into savings. Update the balance so the plan can see it.',
  bige: 'Nice. Your emergency fund grew. Update the balance so the plan can see it.',
  heavy: 'Noted. Every spare dollar goes to this debt. Update what is left when it changes, so the dates move.',
  invest: 'Nice. Update how much goes to retirement each month.',
  freeup: 'Nice. Update your Fun and everything else number to what it is now.',
  any: 'Nice. Update this answer so your plan stays true.',
};

// What the question before this one showed, for this plan: "about N left" never goes up (flow.js leftShown). Kept in
// this browser too (two counts and the question's key, nothing of the plan), so a reload keeps the count.
const LEFT = 'slam_left';
let shown = null;
const lastShown = () => {
  try {
    return JSON.parse(localStorage.getItem(LEFT)) ?? shown;
  } catch {
    return shown; // storage blocked (private mode): memory holds it for this visit
  }
};
const keepShown = v => {
  shown = v;
  try {
    localStorage.setItem(LEFT, JSON.stringify(v));
  } catch {
    /* storage blocked: see lastShown */
  }
};

export function ask(root, data, key, go, from, catchLine, at = null, homeName = null) {
  // A question that lives on a shared screen opens that screen.
  key = steps(store.get(), data).some(s => s.key === key) ? key : (data.questions.find(x => x.id === key)?.in ?? key);
  const level = levelOf(data, key),
    p = store.get(),
    list = steps(p, data, level),
    q = from && data.questions.find(x => x.id === key && x.if?.[1] === 'told'),
    // A question that is never asked on the way in (a setting, like how much shows at once) opens by its address.
    step = list.find(s => s.key === key) ?? (q ? { key, q, round: q.round, ask: q.ask } : null);
  if (!step) return go('plan');
  const i = list.indexOf(step),
    pr = progress(p, data, key),
    was = level === 1 ? lastShown() : null,
    mine = was?.plan === p.started ? was : null,
    seen = level !== 1 ? { left: pr.left, added: 0 } : leftShown(mine, pr, key);
  if (level === 1) keepShown({ ...seen, plan: p.started });
  // Opened from a page of the plan (Profile, the road, Statements, the tax view, any page with the blank-lines bar):
  // it works as from the plan (one question, then back) and goes back to that page. `from` names the page; the four
  // words below are ways through the questions, not pages.
  const home = from && !['plan', 'open', 'done', 'l2'].includes(from) ? from : 'plan';
  from = from === 'done' || home !== 'plan' ? 'plan' : from;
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
    const n = nextOpen(store.get(), data, key),
      now = store.get();
    // The end of a pass: what it gave you, once (screens/ask/pass.js).
    if (inPassMode(now) && /^p\d$/.test(step.round) && n?.round !== step.round && !now.saw?.[step.round])
      return go(`pass/${step.round}`);
    // The end of a part: its graph, once (screens/ask/part.js). Not for one open question picked once the plan is showing.
    if (
      !(from === 'open' && now.revealed) &&
      n?.round !== step.round &&
      PARTS.includes(step.round) &&
      !now.saw?.[step.round]
    )
      if (partGraph(now, step.round)) return go(`see/${step.round}`);
    go(n ? `q/${n.key}${from === 'open' ? '?from=open' : ''}` : store.get().revealed ? 'plan' : 'reveal');
  };
  const done = (v, st) => (save(step, v, st), next());
  const setAside = aside(step, done, next);
  // The question that holds the rough total this one is a part of, if it has one (math/core/guess.js).
  const tq = step.q.total ? data.questions.find(q => q.id === step.q.total) : null;
  const body = answers(step, p, data, done, next, at, from === 'plan');
  // Where you are in this round. Tapping it opens one small tab per question, to jump straight to any of them.
  const tray = subtabs(subMap(p, data, key), go),
    left = level === 1 && from !== 'plan' && seen.left > 1 ? ` \u00b7 about ${seen.left} left` : '',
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
    fiveBeside(
      level === 1 && (!from || from === 'open') ? p : null,
      go,
      h(
        'main',
        { class: 'ask' },
        catchLine ? h('p', { class: 'tip' }, catchLine) : null,
        where,
        seen.added
          ? fine(`That added ${seen.added} question${seen.added === 1 ? '' : 's'}.`)
          : null,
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
        tq && ['amount', 'sources'].includes(step.q.type) ? totalLink(step, tq, p, go) : null,
        // Every question can wait: a skipped one is a gap in the plan, never an error (SLAM-LIVECALL-1). One link, the
        // same words, under the answers of every kind of question. Today lists it as skipped until it is answered.
        btn(inPassMode(p) && level === 1 ? "I don't know. Park it and keep going" : 'Skip for now', setAside, 'link'),
        h(
          'p',
          { class: 'foot' },
          btn(
            home === 'profile'
              ? 'Back to Profile'
              : home !== 'plan'
                ? `Back${homeName ? ` to ${homeName}` : ''}`
                : from === 'plan' || level > 1
                  ? 'Back to my plan'
                  : "Stop here, I'll come back",
            () => go(store.get().started ? home : 'start'),
            'link'
          )
        )
      )
    )
  );
  // Opened on one line of a list (from Profile or the audit): bring that line into view.
  if (at) root.querySelector('.ihead[aria-expanded="true"]')?.scrollIntoView({ block: 'center' });
}

// "Skip for now". A list page has no one answer to leave empty: the page itself is marked as set aside.
const aside = (step, done, next) => () => {
  if (!step.of && !['ledger', 'sources'].includes(step.q.type)) return done(null, 'skip');
  // A shared screen: each of its questions with no answer yet is set aside.
  const keys = step.of?.map(m => m.id).filter(k => store.get().a[k] == null) ?? [step.key];
  store.change(pp => keys.forEach(k => (pp.st[k] = 'skip')), null, true);
  next();
};
// Save the answer to one question. A rough total stands in for its parts: they wait in the sharpen list.
function save(step, v, st) {
  const ask = step.ask.length > 28 ? step.ask.slice(0, 26) + '...' : step.ask;
  store.answer(step.q.into ?? step.key, v, st, `answer to "${ask}"`);
  if (step.q.skips && holds(step.q.skipsIf, store.get()))
    store.change(pp => step.q.skips.forEach(k => pp.a[k] == null && (pp.st[k] = 'skip')), null, true, false);
}
// The part of a question that takes the answer: taps, an amount, or a list. at: one line of a list to open.
function answers(step, p, data, done, next, at, sharpening) {
  const tq = step.q.total ? data.questions.find(q => q.id === step.q.total) : null;
  // A typical value for this question, if there is one: shown in grey, the person's own only once tapped.
  if (levelOf(data, step.key) === 1 && step.q.type === 'amount')
    step.typical = step.q.typical ?? typicalOf(p, step.key);
  return step.q.type === 'ledger'
    ? ledger(step, p, next, at, tq)
    : step.q.type === 'sources'
      ? sourceList(step, p, next, at)
      : { pick, multi, amount, rate: amount, group, split, pad, rates }[step.q.type](
          step,
          p,
          done,
          next,
          sharpening,
          data
        );
}
// One question inside a box of another screen (the map): the same parts as the screen above, with no bar and no
// way on. after(): what the box does once the answer is saved. null when this person is not asked the question.
export function askIn(data, key, after, at = null) {
  const p = store.get(),
    list = steps(p, data, levelOf(data, key)),
    home = data.questions.find(x => x.id === key)?.in, // a question that lives on a shared screen opens that screen
    step = list.find(s => s.key === key) ?? list.find(s => s.key === home);
  if (!step) return null;
  const done = (v, st) => (save(step, v, st), after());
  return h(
    'div',
    { class: 'askin' },
    h('h3', {}, terms(step.ask)),
    step.q.sub ? h('p', { class: 'muted qsub' }, terms(step.q.sub)) : null,
    step.q.i ? h('p', { class: 'iline' }, terms(step.q.i)) : null,
    answers(step, p, data, done, after, at, true),
    btn('Skip for now', aside(step, done, after), 'link')
  );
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
          class: `round${r.here ? ' here' : ''}${r.fill === 1 ? ' full' : ''}`,
          'aria-current': r.here ? 'step' : null,
          'aria-label': r.of
            ? `${r.title}: ${r.got} of ${r.of} answered. Go to its first question.`
            : `${r.title}: nothing to answer here`,
          title: r.of ? `${r.title}: ${r.got} of ${r.of}` : `${r.title}: nothing to answer here`,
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
