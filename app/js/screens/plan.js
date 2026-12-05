// SPDX-License-Identifier: AGPL-3.0-only
// The plan: where you stand, your next 3 moves with dates, and the path. Views never calculate: every number here
// comes from math/.
import { h, btn, tile, tabs, mount } from '../ui.js?v=d699842d';
import * as store from '../store.js?v=d699842d';
import { steps, answered } from '../flow.js?v=d699842d';
import { leftOver, netWorth, cushion, savingsRate, savedNow, slowLeft } from '../math/picture.js?v=d699842d';
import { guesses } from '../math/sharpen.js?v=d699842d';
import { retirement, returnOf, drawOf } from '../math/retire.js?v=d699842d';
import { path, currentStep } from '../math/path.js?v=d699842d';
import { nextMoves, candidates, numberFor } from '../math/moves.js?v=d699842d';
import { focusAll } from '../math/focus.js?v=d699842d';
import { levelCard } from './skills.js?v=d699842d';
import { safety, outlook, fiRange } from '../math/outlook.js?v=d699842d';
import { checkinCard } from './recur.js?v=d699842d';
import { goalsCard } from './goals.js?v=d699842d';
import { overTime, calLink, sharpenCard, lifeCard } from './outlook.js?v=d699842d';
import * as auth from '../auth.js?v=d699842d';
import { taxCard, debtCard, ratioCard, flowCard, bizCard, sharpen, answers } from './plan-cards.js?v=d699842d';
import { money, num, pct, dayMonth, monthYear } from '../math/fmt.js?v=d699842d';

export function sureness(p, data) {
  const typed = steps(p, data)
    .filter(s => ['amount', 'rate'].includes(s.q.type))
    .map(s => store.statusOf(s.key));
  const items = [...(p.debts || []), ...(p.accounts || [])].flatMap(x => Object.values(x.st || {}));
  const all = [...typed, ...items];
  const word = guesses(p).length ? 'Rough' : all.every(x => x === 'exact' || x === 'skip') ? 'Exact' : 'Close';
  return { word };
}

// What the path says next to a step that is not simply done or next.
const STATE_NOTE = {
  skip: ' · doesn’t apply',
  later: ' · back to this once you have a job',
  unknown: ' · needs a number',
};

export function plan(root, data, go, menu) {
  const p = store.get(),
    now = new Date();
  const missing = steps(p, data).filter(s => !answered(s, p));
  if (missing.length) return go(`q/${missing[0].key}`);
  const left = leftOver(p),
    nw = netWorth(p),
    cu = cushion(p),
    ret = retirement(p),
    sr = savingsRate(p);
  const steps8 = path(p),
    cur = currentStep(steps8),
    moves = nextMoves(p, now),
    sure = sureness(p, data);
  const sn = savedNow(p),
    sl = slowLeft(p),
    at = steps8.indexOf(cur) + 1,
    f = focusAll(p, now),
    net = safety(p),
    look = outlook(p, now),
    fiSure = fiRange(p, now),
    rw = candidates(p, now).find(m => m.id === 'runway');

  mount(
    root,
    tabs('plan', go),
    h(
      'main',
      { class: 'plan' },
      f.length
        ? h(
            'section',
            { class: 'card came' },
            f.map(x =>
              h(
                'div',
                { class: 'cameline' },
                h('div', { class: 'label' }, `You came for: ${x.came}`),
                h('p', { class: 'lead' }, x.line)
              )
            )
          )
        : null,
      h(
        'section',
        { class: 'hero' },
        h('div', { class: 'label' }, `Am I okay? · ${sure.word} plan`),
        h(
          'h1',
          {},
          cur
            ? `You're on step ${at} of ${steps8.length}: ${cur.act.toLowerCase()}.`
            : 'Every step is done. Work is a choice.'
        ),
        cur ? h('p', { class: 'muted' }, cur.get) : null
      ),
      h(
        'section',
        { class: 'mv' },
        h(
          'h2',
          {},
          moves.length === 3
            ? 'Your next 3 moves'
            : moves.length === 1
              ? 'Your next move'
              : `Your next ${moves.length} moves`
        ),
        h(
          'ol',
          { class: 'moves' },
          moves.map((m, i) => moveCard(m, i))
        )
      ),
      checkinCard(p, go, now),
      levelCard(p, go),
      sharpenCard(p, data, go, now),
      h(
        'section',
        { class: 'tiles' },
        tile(
          'Left over each month',
          money(left.v),
          left.v > 0 ? 'Free to put to work' : 'Needs attention',
          left.how,
          left.v > 0 ? 'good' : 'warn'
        ),
        sn.v != null
          ? tile(
              'Savings rate',
              pct(sn.v),
              `What you save now. Could be ${pct(sr.v)}`,
              `${sn.how} If everything left over got saved: ${sr.how}`
            )
          : tile('Savings rate', pct(sr.v), 'If what is left over gets saved', sr.how),
        sl.v != null
          ? tile('In a slow month', money(sl.v), sl.v >= 0 ? 'Still covered' : 'Comes from your cushion', sl.how)
          : null,
        rw
          ? tile('Your cash lasts', `${num(rw.last)} mo`, 'Counting what still comes in', rw.why)
          : tile('Cushion', `${num(cu.v)} mo`, 'If income stopped today', cu.how),
        tile(
          'Net worth',
          money(nw.v),
          nw.v < 0 ? 'A milestone ahead, not a verdict' : 'What you own minus what you owe',
          nw.how
        ),
        tile(
          'Safety net',
          `${net.have} of ${net.of}`,
          'Protections in place',
          net.items.map(i => `${i.ok ? '\u2713' : '\u25cb'} ${i.label}`).join('  '),
          net.have === net.of ? 'good' : ''
        ),
        tile(
          'Work optional',
          look.planAge ? `Age ${Math.round(look.planAge)}` : 'Not yet in view',
          [
            fiSure ? `Likely ${fiSure.low} to ${fiSure.high}` : null,
            ret.fiAge ? `Today\u2019s pace: age ${Math.round(ret.fiAge)}` : null,
          ]
            .filter(Boolean)
            .join(' \u00b7 ') || (look.fi ? `Goal: ${money(look.fi)} invested` : ''),
          'Following your plan: every left-over dollar goes where the path says (little e, heavy debt, big e, then ' +
            `investing), toward ${money(look.fi)} invested. Today\u2019s pace counts only what already goes to retirement. ` +
            ret.how,
          look.planAge && look.planAge <= ret.stop ? 'good' : ''
        )
      ),
      overTime(p, now),
      lifeCard(p, go),
      goalsCard(p, go, () => plan(root, data, go, menu)),
      ratioCard(p, go),
      taxCard(p, go),
      flowCard(p),
      btn('See your statements: net worth, cash flow, key dates', () => go('statements'), 'ghost wide'),
      btn('After work stops: will the money last?', () => go('later'), 'ghost wide'),
      btn('Joy per dollar: is the money going where the joy is?', () => go('joy'), 'ghost wide'),
      btn('Export: your plan as a spreadsheet', () => go('export'), 'ghost wide'),
      debtCard(p, left.v),
      bizCard(p),
      h(
        'section',
        { class: 'card' },
        h('h2', {}, 'The path'),
        h(
          'ol',
          { class: 'path' },
          steps8.map(s =>
            h(
              'li',
              { class: s.state },
              h('span', { class: 'dot' }),
              h('div', {}, h('strong', {}, s.act), h('small', {}, s.name + (STATE_NOTE[s.state] ?? '')))
            )
          )
        )
      ),
      sharpen(p, data, go),
      answers(p, data, go),
      keep(),
      h(
        'p',
        { class: 'muted small' },
        `Numbers are in today’s dollars. Returns assume ${pct(returnOf(p))} a year after ` +
          `inflation and a ${pct(drawOf(p), 1)} withdrawal rate. Not investment advice.`
      )
    )
  );

  // Keep the plan, and a person to look at it with you.
  function keep() {
    const mail = `mailto:stresslessaboutmoney@gmail.com?subject=${encodeURIComponent('Can we look at my SLAM plan together?')}`;
    return h(
      'section',
      { class: 'card keep' },
      auth.A.user
        ? null
        : h(
            'div',
            {},
            h('h2', {}, 'Save your plan'),
            h(
              'p',
              { class: 'muted' },
              'Right now it lives only in this browser. A free account keeps it on every device.'
            ),
            btn('Save my plan', () => go('signin'), 'primary wide')
          ),
      h('h2', {}, 'Want a coach to look at it with you?'),
      h(
        'p',
        { class: 'muted' },
        auth.A.user
          ? 'Your saved plan can be shared with your coach from the menu.'
          : 'Save it first, then your coach can open the same plan.'
      ),
      h('a', { class: 'btn ghost wide', href: mail }, 'Talk it through with a coach'),
      btn('Print or save as PDF', () => window.print(), 'link noprint')
    );
  }

  function moveCard(m, i) {
    const mark = how => {
      store.change(
        pp => {
          pp.done[m.id] = how;
          pp.log.push({ at: new Date().toISOString(), move: m.id, how });
        },
        `${how === 'done' ? 'Done' : 'Doesn\u2019t apply'}: ${m.title}`
      );
      const k = how === 'done' && numberFor(store.get(), m.id);
      go(k ? `q/${k}?from=done&m=${m.id}` : 'plan');
    };
    return h(
      'li',
      { class: `move${i === 0 ? ' pulse' : ''}` },
      h(
        'div',
        { class: 'mhead' },
        h('strong', {}, m.title),
        h('span', { class: 'pill date' }, m.date ? `by ${when(m.date)}` : 'after move 1')
      ),
      h('p', {}, m.why),
      m.id === 'payday'
        ? null
        : h(
            'div',
            { class: 'row' },
            btn('I did this', () => mark('done'), 'primary small'),
            calLink(m),
            btn('Doesn’t apply to me', () => mark('na'), 'ghost small')
          )
    );
  }
}

const when = d => (d.getFullYear() === new Date().getFullYear() ? dayMonth(d) : monthYear(d));
