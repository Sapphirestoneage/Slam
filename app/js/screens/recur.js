// SPDX-License-Identifier: AGPL-3.0-only
// The two places you come back to: the monthly check-in (new balances, how money feels, what moved) and the
// simulators (the game's twelve, on your plan). The numbers come from math/outlook.js and math/sims.js.
import { h, btn, chip, math, rail, mount, loadSims, toast, back } from '../ui.js?v=fdb502f6';
import { terms } from '../terms.js?v=fdb502f6';
import * as store from '../store.js?v=fdb502f6';
import { lineChart } from '../chart.js?v=fdb502f6';
import { snapshot, checkin, checkedIn, outlook, FEELS, feelCheck, likelyNow } from '../math/outlook.js?v=fdb502f6';
import { audit, HOW } from '../math/audit.js?v=fdb502f6';
import { monthOf } from '../math/forecast.js?v=fdb502f6';
import { runSim, mine, EFFECTS } from '../math/sims.js?v=fdb502f6';
import { breakWho } from '../math/timeoff.js?v=fdb502f6';
import { realDebts } from '../math/picture.js?v=fdb502f6';
import { homeAmounts } from '../math/homes.js?v=fdb502f6';
import { level } from '../math/levels.js?v=fdb502f6';
import { labelOf } from '../math/flow.js?v=fdb502f6';
import { GONE } from '../math/rules.js?v=fdb502f6';
import { money, pct, num, dayMonth, typed, localDay } from '../math/fmt.js?v=fdb502f6';
import { compare } from './outlook.js?v=fdb502f6';
import { library, scenCard, tryRow, graph, deckCard } from './decks.js?v=fdb502f6';
import { stillCard } from './keep.js?v=fdb502f6';

const signed = v => (Math.round(v) === 0 ? 'the same' : `${v > 0 ? 'up' : 'down'} ${money(Math.abs(v))}`);
// One change since the check-in before. An amount missing then or now has no change to show.
const say = (name, v) => (v == null ? `${name} waits for an amount.` : `${name} is ${signed(v)}.`);
const day = iso => dayMonth(new Date(`${iso}T12:00:00`));

// On the plan: one slim line that says when the next check-in is.
export function checkinCard(p, go, now = new Date()) {
  const c = checkin(p, now);
  return h(
    'section',
    { class: `card slim${c.due ? ' due' : ''}` },
    h(
      'div',
      {},
      h('strong', {}, c.due ? 'Time for your monthly check-in' : `Next check-in in ${30 - c.days} days`),
      h('small', { class: 'muted' }, 'New balances, one minute. See what moved.')
    ),
    btn(c.due ? 'Start' : 'Do it now', () => go('checkin'), c.due ? 'primary small' : 'ghost small')
  );
}

export function checkinScreen(root, go, data, now = new Date()) {
  const p = store.get(),
    c = checkin(p, now),
    f = feelCheck(p, now),
    edits = {},
    lines = [...(p.accounts ?? []), ...(p.debts ?? [])].filter(x => !GONE.includes(x.status));
  let feel = null;
  const feels = h('div', { class: 'chips wrap' });
  const drawFeels = () =>
    feels.replaceChildren(
      ...FEELS.map((l, i) =>
        chip(l, null, feel === i + 1, () => {
          feel = i + 1;
          drawFeels();
        })
      )
    );
  drawFeels();
  // One balance: tap a little less or more, tap what the plan expects, or type it. A tap is a guess; typing is close.
  const balance = x => {
    const id = `ck-${x.id}`,
      likely = likelyNow(p, x, now);
    const box = h('input', {
      id,
      class: 'num',
      type: 'text',
      inputmode: 'decimal',
      value: x.bal == null ? '' : num(x.bal, 2), // with its commas, like every other amount
      oninput: e => {
        const n = typed(e.target.value);
        edits[x.id] = Number.isFinite(n) && n >= 0 ? { bal: n, st: 'close' } : null;
      },
    });
    const set = v => {
      edits[x.id] = { bal: v, st: 'guess' };
      box.value = num(v, 2);
    };
    const step = by => {
      const at = () => edits[x.id]?.bal ?? x.bal ?? 0,
        nudge = () => set(Math.max(0, at() + by * (at() >= 2000 ? 100 : 25))),
        name = `${labelOf(x)}: a little ${by > 0 ? 'more' : 'less'}`;
      return btn(by > 0 ? '+' : '\u2212', nudge, 'ghost small', { 'aria-label': name });
    };
    return h(
      'li',
      {},
      h('label', { for: id }, labelOf(x)),
      h('span', { class: 'row' }, step(-1), h('span', { class: 'unit' }, '$'), box, step(1)),
      likely == null || likely === Math.round(x.bal)
        ? null
        : btn(`Paid the minimum? About ${money(likely)}`, () => set(likely), 'ghost small')
    );
  };
  const save = () => {
    store.change(pp => {
      const was = snapshot(pp, now);
      for (const x of [...(pp.accounts ?? []), ...(pp.debts ?? [])].filter(y => !GONE.includes(y.status))) {
        const e = edits[x.id];
        if (e && e.bal !== x.bal) {
          x.bal = e.bal;
          x.st = { ...x.st, bal: e.st };
        }
        x.at = localDay(now); // looked at today, changed or not
      }
      if (feel) {
        pp.a.feel = String(feel);
        pp.feels = [...(pp.feels ?? []), { v: String(feel), at: now.toISOString() }];
      }
      pp.history = checkedIn(pp.history, was, snapshot(pp, now));
    }, 'Monthly check-in');
    go('checkin');
  };
  const m = c.moved,
    L = level(p),
    hist = c.history.filter(s => s.nw != null), // a check-in with an amount missing has no point on the line
    au = audit(p, data, now);
  mount(
    root,
    rail(go),
    h(
      'main',
      { class: 'plan' },
      h('h1', {}, 'Monthly check-in'),
      h('p', { class: 'muted' }, 'New balances, one minute. Then this page shows what moved.'),
      m
        ? h(
            'section',
            { class: 'card came' },
            h('div', { class: 'label' }, `Since ${day(m.since)}`),
            h(
              'p',
              { class: 'lead' },
              [say('Net worth', m.nw), say('Debt', m.owe), say('Cash', m.cash), say('Invested', m.inv)].join(' ')
            ),
            h(
              'p',
              { class: 'muted small' },
              `Step ${L.no} of ${L.of}: ${L.name}.${f.moved ? ` Money felt "${f.from}" at the start. Now: "${f.to}".` : ''}`
            )
          )
        : null,
      hist.length > 1
        ? h(
            'section',
            { class: 'card' },
            h('h2', {}, 'Net worth, check-in by check-in'),
            lineChart({
              title: 'Net worth at each check-in',
              xs: hist.map((_, i) => i),
              ys: hist.map(s => s.nw),
              xLabel: i => day(hist[i].at),
              yLabel: money,
              tip: i => `${day(hist[i].at)}: ${money(hist[i].nw)}`,
            })
          )
        : null,
      h(
        c.days === 0 ? 'details' : 'section',
        { class: 'card' },
        c.days === 0 ? h('summary', {}, h('strong', {}, 'Checked in today. Update again \u25b8')) : null,
        h(
          'div',
          { class: 'label' },
          c.days == null
            ? 'Your first check-in'
            : c.days === 0
              ? 'Today'
              : `Last check-in ${c.days} ${c.days === 1 ? 'day' : 'days'} ago`
        ),
        h('h2', {}, 'What are the balances now?'),
        h('p', { class: 'muted small' }, 'Leave the ones that did not move. Tap or type; rough is fine.'),
        h('ul', { class: 'list ck' }, lines.map(balance)),
        h('h2', {}, 'How do you feel about money right now?'),
        feels,
        btn('Save check-in', save, 'primary wide'),
        btn('Add this month\u2019s bank file, so the plan learns', () => go('actual'), 'ghost wide')
      ),
      deckCard(go, data, 'four', now),
      stillCard(p, data, go, () => checkinScreen(root, go, data, now), now),
      // The audit: every number, how old it is and how sure. Only the ones that need a look are listed.
      h(
        'details',
        { class: 'card fold', open: au.todo.length && c.days === 0 ? true : null },
        h(
          'summary',
          {},
          `Is everything up to date? ${au.todo.length ? `${au.of - au.ok} of ${au.of} to look at` : 'All current'}`
        ),
        h('p', { class: 'muted small' }, HOW),
        h(
          'ul',
          { class: 'list' },
          au.todo.map(i =>
            h(
              'li',
              { class: 'skill' },
              h('div', {}, h('strong', {}, i.label), h('small', { class: 'muted' }, i.note)),
              i.to ? btn(i.state === 'stale' ? 'Update' : 'Fix', () => go(i.to), 'ghost small') : null
            )
          )
        )
      )
    )
  );
}

const WHEN = [0, 1, 2, 3, 5].map(y => [y * 12, y > 1 ? `In ${y} years` : y ? 'In a year' : 'Now']);

// The simulators. One list, then one screen each: tap the answers, the result redraws.
const show = (i, v) => ({ money: money(v), pct: pct(v), pct1: pct(v, 1), n: String(v) })[i.f] ?? String(v);

export async function sims(root, go, id, now = new Date()) {
  const list = await loadSims(),
    p = store.get(),
    sim = list.find(s => s.id === id);
  if (!sim)
    return mount(
      root,
      rail(go),
      h(
        'main',
        { class: 'plan' },
        btn('\u2190 What if', () => go('try'), 'ghost small'),
        h('h1', {}, 'Big decisions'),
        h(
          'p',
          { class: 'muted' },
          'Try a decision before you make it. Your plan stays as it is until you tap "Use this in my plan" or make a sim your Main.'
        ),
        scenCard(p, () => sims(root, go, id, now), now),
        btn('Change one thing: spend less, earn more, another age', () => go('whatif'), 'ghost wide'),
        await library(go)
      )
    );
  const own = mine(p, sim),
    x = { ...(p.sims?.[id] ?? {}) },
    out = h('div', {}),
    base = outlook(p, now),
    debts = realDebts(p);
  // A life change that can be saved into the plan gets a "When?" and an "Add to my plan".
  const canSave = !!EFFECTS[id],
    stretch = r => ({
      id: `s${Date.now().toString(36)}`,
      sim: id,
      title: r.title ?? sim.title,
      x: r.x,
      start: monthOf(now, when),
    });
  let when = 0,
    added = false;
  const whenRow = h('div', { class: 'chips wrap' });
  const paintWhen = () =>
    whenRow.replaceChildren(
      ...WHEN.map(([months, label]) =>
        chip(label, null, when === months, () => {
          when = months;
          paintWhen();
          draw();
        })
      )
    );
  // With this change in the plan from the month picked. One with its own debt (a car loan) keeps the dates that count it.
  const withIt = r => {
    const after = outlook(r.q ?? p, now);
    if (!canSave) return after;
    const later = outlook({ ...p, stretches: [...(p.stretches ?? []), stretch(r)] }, now),
      { heavyFree, debtFree } = (r.q?.debts?.length ?? 0) > (p.debts?.length ?? 0) ? after : later;
    return { ...after, heavyFree, debtFree, planAge: later.planAge, fi: later.fi ?? after.fi };
  };
  const draw = () => {
    const r = runSim(p, sim, x, now),
      shown = out.querySelector('details.math')?.open; // Show the math stays open from one tap to the next
    out.replaceChildren(
      h(
        'section',
        { class: 'card came' },
        h('p', { class: 'lead' }, terms(r.line)),
        // A result that cannot be worked out yet says where its missing answers are.
        r.to ? btn(r.go, () => go(r.to), 'primary') : null,
        h(
          'ul',
          { class: 'list stmt' },
          r.rows.map(([a, b]) => h('li', {}, h('span', {}, terms(a)), h('strong', {}, b)))
        ),
        graph(r.rows),
        r.q && !added
          ? [
              h('div', { class: 'label' }, 'Your plan, today → with this'),
              compare(base, withIt(r), now),
              outlook(r.q, now).left < 0
                ? h(
                    'p',
                    { class: 'muted small' },
                    outlook(r.q, now).left >= base.left
                      ? 'More still goes out than comes in each month, by less than it does today.'
                      : 'More would go out than comes in each month, so something else would have to give.'
                  )
                : null,
            ]
          : null,
        math(r.how),
        sim.needs
          ? [
              h('p', { class: 'muted small' }, `What it depends on: ${sim.needs}`),
              h('p', { class: 'muted small' }, `What you can do: ${sim.do}`),
            ]
          : null,
        canSave && !added && !r.to ? tryRow(() => ({ stretch: stretch(r) }), draw) : null,
        // This one does change the real plan, so it says so, says where the change lives, and offers Undo.
        canSave && !added && !r.to
          ? btn(
              'Use this in my plan',
              () => {
                store.change(
                  pp => void (pp.stretches ??= []).push(stretch(r)),
                  `Added to your plan: ${sim.title}`,
                  true
                );
                added = true;
                draw();
                toast(`Added to your real plan: ${sim.title}. Your dates now count it.`, () => {
                  store.undo();
                  sims(root, go, id, now);
                });
              },
              'primary wide'
            )
          : null,
        added
          ? h(
              'div',
              { class: 'row' },
              h('span', { class: 'muted small' }, 'In your real plan now, under Life ahead. You can remove it there.'),
              btn('Open Goals and life', () => go('life'), 'ghost small')
            )
          : null
      )
    );
    if (shown) out.querySelector('details.math').open = true;
  };
  if (canSave) paintWhen();
  const input = i => {
    const yours = own[i.k],
      LISTS = { debts: () => debts.map(d => [d.id, labelOf(d)]), homes: () => homeAmounts(p), who: () => breakWho(p) },
      listed = LISTS[i.opts]?.() ?? i.opts,
      // A number from your own plan gets its own chip when it is not one of the usual choices.
      opts =
        yours != null && !listed.some(o => o[0] === yours) ? [[yours, `Yours: ${pct(yours, 1)}`], ...listed] : listed,
      row = h('div', { class: 'chips wrap' });
    if (!opts.length) return null;
    const paint = () =>
      row.replaceChildren(
        ...opts.map(([v, l]) =>
          chip(l || show(i, v), null, (x[i.k] ?? yours ?? i.d ?? opts[0][0]) === v, () => {
            x[i.k] = v;
            store.change(
              pp => {
                (pp.sims ??= {})[id] = { ...x };
              },
              null,
              true,
              false
            );
            paint();
            draw();
          })
        )
      );
    paint();
    return h('div', { class: 'pre' }, h('div', { class: 'label' }, i.label), row);
  };
  draw();
  mount(
    root,
    rail(go),
    h(
      'main',
      { class: 'plan' },
      btn('← Back', back, 'ghost small'),
      h('h1', {}, sim.title),
      h('p', { class: 'muted' }, sim.sub),
      sim.inputs.length || canSave // nothing to tap: no empty card
        ? h(
            'section',
            { class: 'card' },
            sim.inputs.map(input),
            canSave ? h('div', { class: 'pre' }, h('div', { class: 'label' }, 'When?'), whenRow) : null
          )
        : null,
      out
    )
  );
}
