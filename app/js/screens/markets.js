// SPDX-License-Identifier: AGPL-3.0-only
// Random markets: the plan run through 1,000 made-up markets, shown as "X of 100 work". It starts where After work stops
// starts: the same amount at the same age. Under it, each on a tap: the same from today with the years before made up
// too, the one change that gets that to 90 of 100, other ways to take money out, Roth conversions, required withdrawals.
// Every number comes from math/retireplan.js, the one adapter to the retirement engine of Zack Williams (MIT).
// The engine is a large file, so it loads when this page opens and not before. Nothing here is saved.
import { h, btn, rail, mount, math, loadGlobal } from '../ui.js?v=5b3d6728';
import * as store from '../store.js?v=5b3d6728';
import { terms } from '../terms.js?v=5b3d6728';
import { lineChart } from '../chart.js?v=5b3d6728';
import {
  factsOf,
  runPlan,
  tryWay,
  tryConversions,
  requiredOut,
  oneChange,
  WAYS,
  CREDIT,
} from '../math/retireplan.js?v=5b3d6728';
import { fromStop, totalOf, beforeSay, harderSay, leftOut } from '../math/retireways.js?v=5b3d6728';
import { stopAges, startWords } from '../math/fi.js?v=5b3d6728';
import { afterWork } from '../math/later.js?v=5b3d6728';
import { gapNote } from '../math/waits.js?v=5b3d6728';
import { notCounted, stopChips, gapCard, keep, loadQuestions, loadHistory } from './later-top.js?v=5b3d6728';
import { money, short, pct } from '../math/fmt.js?v=5b3d6728';

const loadEngine = () => loadGlobal('../game/vendor/retire-engine.js', 'RetireEngine');
// Let the page draw its "Working" line before a long sum starts.
const soon = work => new Promise(done => setTimeout(() => done(work()), 30));
const row = (label, value) => h('li', {}, h('span', {}, label), h('strong', {}, value));
const working = text => h('p', { class: 'muted', role: 'status' }, text);

// A card that stays closed until its button is tapped: the work behind it takes a moment.
function onTap(title, line, label, fill) {
  const body = h('div', {}),
    go = btn(label, async () => {
      go.disabled = true;
      try {
        await fill(body);
        go.remove();
      } catch {
        go.disabled = false;
        body.replaceChildren(h('p', { class: 'muted' }, 'That did not finish. Tap to try again.'));
      }
    });
  return h('section', { class: 'card' }, h('h2', {}, title), h('p', { class: 'muted' }, terms(line)), go, body);
}

export async function markets(root, go, now = new Date()) {
  const p = store.get(),
    data = await loadQuestions(),
    history = await loadHistory(),
    ages = stopAges(p, now),
    gap = gapNote(p, now), // short each month: no plan to test yet, on this page and on After work stops
    // What was picked on After work stops counts here too, as far as the engine can take it. The stop age: tapped here
    // or there, while it is still one of the choices.
    stop = ages?.list.some(([a]) => a === p.later?.stop) ? p.later.stop : undefined,
    { draw, health, claim, stocks } = p.later ?? {},
    // The replay of After work stops says where both tests start. today: the same plan from today, with the years until
    // work stops still ahead.
    replay = gap ? null : afterWork(p, history, { stop, draw, health }, now),
    covered = replay?.covered,
    today = replay && !covered ? factsOf(p, { stop: replay.stop, health, claim, stocks }, now) : null,
    start = replay && startWords(p, replay, now),
    f = today && fromStop(p, today, replay.start, start.name),
    again = () => markets(root, go, now),
    top = h('div', {}, working('Working. 1,000 markets take a moment.')),
    rest = h('div', {});
  mount(
    root,
    rail(go),
    h(
      'main',
      { class: 'plan markets' },
      btn('\u2190 Back to After work stops', () => go('later'), 'ghost small'),
      h('h1', {}, 'Random markets'),
      h(
        'p',
        { class: 'muted' },
        'Your plan, run through 1,000 made-up markets. The choices are for trying: your plan stays as it is.'
      ),
      f
        ? notCounted(p, data, again, {
            ss: f.benefit > 0 && { v: f.benefit, estimated: f.estimated, claim: f.claim },
            retired: f.retired,
            tax:
              `Until these two are answered, tax here is worked out for ` +
              `${f.filing === 'joint' ? 'a couple filing together' : 'a single person'} with no state income tax.`,
          })
        : null,
      replay
        ? stopChips(
            ages,
            replay.stop,
            a => {
              keep({ ...(store.get().later ?? {}), stop: a });
              again();
            },
            again
          )
        : null,
      top,
      rest
    )
  );
  if (gap) return top.replaceChildren(gapCard(gap, go));
  if (covered)
    return top.replaceChildren(h('section', { class: 'card big' }, h('h2', {}, replay.say), math(replay.how)));
  if (!f) {
    top.replaceChildren(h('p', { class: 'muted' }, 'This needs your age, spending and what you have invested.'));
    return;
  }
  let E;
  try {
    E = await loadEngine();
  } catch {
    top.replaceChildren(
      h('p', { class: 'muted' }, 'The random markets did not load. Check the connection and open this page again.')
    );
    return;
  }
  const base = await soon(() => runPlan(E, f));
  top.replaceChildren(
    h(
      'section',
      { class: 'card big' },
      h('div', { class: 'label' }, `To age ${f.end}, in 1,000 random markets`),
      h('h2', {}, `${base.say}${start.less ? `, with ${money(base.have)} at ${f.stop}` : ''}.`),
      h(
        'p',
        {},
        base.of100 === 100
          ? `In all 100 of 100 markets the money lasted to ${f.end}. `
          : `In ${base.of100} of 100 markets the money lasted. In the other ${base.rest} it ran out before ${f.end}. `,
        f.retired
          ? `It starts today from the ${money(base.have)} you have invested, with ${money(f.comes)} a year coming in.`
          : `It starts as After work stops does: ${money(base.have)} at ${f.stop}, ${start.name}. ${start.say}`
      ),
      h('p', { class: 'muted small' }, `${harderSay(base.market, history, f.stocks)} ${leftOut(p.later)}`),
      lineChart({
        xs: base.bands.map(b => b.age),
        ys: base.bands.map(b => b.p50),
        ys2: base.bands.map(b => b.p10),
        names: ['A middle market', 'A bad stretch of years'],
        cap: Math.max(...base.bands.map(b => b.p50)) * 1.5,
        xLabel: a => String(a),
        yLabel: short,
        tip: i =>
          `Age ${base.bands[i].age}: ${short(base.bands[i].p50)} middle, ${short(base.bands[i].p10)} bad stretch`,
        title: 'Your money by age, in a middle market and in a bad stretch of years',
      }),
      h(
        'ul',
        { class: 'list stmt' },
        row(`Money left at ${f.end}, a middle market`, money(base.atEnd)),
        row(`Money left at ${f.end}, a bad stretch of years`, money(base.bands.at(-1).p10)),
        row('Spending in the first year, with health costs', money(base.first))
      ),
      math(base.how),
      h(
        'p',
        { class: 'muted small' },
        'This is a test of the plan, not a promise. Real markets will differ from all 1,000.'
      )
    )
  );
  // From today: the years until work stops are made up too, so the plan's own amount may not be there by then.
  const early = !f.retired && today.age < f.stop,
    from = early
      ? `Starting today, with the years before ${f.stop} made up too. `
      : f.retired
        ? ''
        : 'Starting with what you have now. ';
  rest.replaceChildren(
    f.retired
      ? ''
      : onTap(
          early ? `What if the years before ${f.stop} are made up too?` : 'What if you start with what you have now?',
          early
            ? `The count above starts at ${f.stop} with the money in place. The years until then are not certain ` +
                'either. This one starts today, with what you have and what your plan adds each month.'
            : `The count above starts with ${money(base.have)}. You have ${money(totalOf(today))} invested now.`,
          early ? 'Start from today' : 'Start with what I have',
          async body => {
            body.replaceChildren(working('Working.'));
            const r = await soon(() => runPlan(E, today));
            body.replaceChildren(
              h('p', {}, h('strong', {}, `${r.say}.`), ` ${beforeSay(today, r)}`),
              h(
                'ul',
                { class: 'list stmt' },
                early ? row(`Your plan at ${f.stop}, at a steady ${pct(today.grow)} a year`, money(today.plan)) : null,
                early ? row(`Money at ${f.stop}, a middle market`, money(r.atStop)) : null,
                early
                  ? row(`Money at ${f.stop}, from a bad stretch of years to a strong one`, bandAt(r, f.stop))
                  : null,
                row(`Money left at ${f.end}, a middle market`, money(r.atEnd))
              ),
              math(r.how)
            );
          }
        ),
    onTap(
      'Try another way to take money out',
      'Your plan spends what it needs each year. Here a rule sets the spending instead, so these counts differ from ' +
        'the one above. Each rule trades steady spending for money that lasts.',
      'Try the other ways',
      async body => {
        const list = h('ul', { class: 'list ways' });
        body.replaceChildren(list, working('Working through 8 ways.'));
        for (const [id] of WAYS) {
          const w = await soon(() => tryWay(E, f, id, base));
          list.append(
            h(
              'li',
              { class: 'way' },
              h('div', { class: 'vtop' }, h('strong', {}, terms(w.name)), h('span', { class: 'pill' }, w.say)),
              h('p', { class: 'muted small' }, w.line),
              h(
                'ul',
                { class: 'list stmt' },
                row('First year', money(w.first)),
                row('Leanest year, a bad stretch of years', w.leanSay)
              ),
              math(w.how)
            )
          );
        }
        body.lastChild.remove();
      }
    ),
    onTap(
      'Roth conversions',
      'Move pre-tax money to Roth in the years your tax rate is low, and pay the tax then.',
      'Try it with conversions',
      async body => {
        body.replaceChildren(working('Working.'));
        const c = await soon(() => tryConversions(E, f));
        body.replaceChildren(
          h('p', {}, c.say),
          c.moved > 0
            ? h(
                'ul',
                { class: 'list stmt' },
                row('With conversions', c.on.say),
                row('Without', c.off.say),
                row(`Left at ${f.end} with, a middle market`, money(c.on.atEnd)),
                row(`Left at ${f.end} without`, money(c.off.atEnd))
              )
            : null,
          math(c.how)
        );
      }
    ),
    onTap(
      'Required withdrawals',
      'From a set age the IRS makes you take money out of pre-tax accounts each year.',
      'Show what has to come out',
      async body => {
        body.replaceChildren(working('Working.'));
        const r = await soon(() => requiredOut(E, f));
        body.replaceChildren(
          r.rows.length
            ? h(
                'ul',
                { class: 'list stmt' },
                r.rows.filter((_, i) => i % 3 === 0).map(x => row(`At ${x.age}`, money(x.mid)))
              )
            : '',
          h('p', {}, r.how)
        );
      }
    ),
    onTap(
      f.retired ? 'What one change gets this to 90 of 100?' : 'What one change gets it to 90 of 100 from today?',
      f.retired
        ? 'Spending less, tried on its own.'
        : `${from}Three changes, each tried on its own: stop later, invest more, or spend less.`,
      'Find the one change',
      async body => {
        body.replaceChildren(working('Working. This one takes up to half a minute.'));
        const one = await soon(() => oneChange(E, today));
        body.replaceChildren(
          one.done
            ? h('p', {}, `${from}The plan is at ${one.now} of 100 already. No change is needed to reach ${one.want}.`)
            : h(
                'div',
                {},
                h(
                  'p',
                  {},
                  one.best
                    ? `One change is enough. The lightest: ${one.best.say}.`
                    : one.lever
                      ? `No one change gets there. The biggest lever is "${one.lever.name}": on its own it gets ` +
                        `the plan to ${one.lever.top} of 100.`
                      : 'No one change gets there, and none of these moves the count on its own.'
                ),
                h(
                  'ul',
                  { class: 'list stmt' },
                  one.rows.map(x =>
                    row(x.ok ? x.say : x.name, x.ok ? `reaches ${one.want} of 100` : 'Not enough on its own')
                  )
                ),
                one.best ? null : btn('Try changes together in Change one thing', () => go('whatif'), 'ghost')
              ),
          math(
            `${from}The plan is at ${one.now} of 100 now. Each change is tried on its own, on the same random markets, ` +
              `up to a limit: stopping at ${one.latest}, investing half of your pay more, spending half of what you ` +
              `spend now. A change that reaches ${one.want} of 100 inside its limit is shown with its number. ${CREDIT}`
          )
        );
      }
    ),
    h(
      'section',
      { class: 'card' },
      h('h2', {}, 'The same plan through real history'),
      h(
        'p',
        { class: 'muted' },
        'Random markets are made up. The replay takes the same start through every real stretch of market history since 1871.'
      ),
      btn('Open After work stops', () => go('later'), 'ghost')
    ),
    h(
      'p',
      { class: 'muted small' },
      `${CREDIT} `,
      h(
        'a',
        { href: '../game/vendor/RETIRE-ENGINE-LICENSE.txt', target: '_blank', rel: 'noopener' },
        'Read the license'
      )
    )
  );
}

// The money at one age, from a bad stretch of years (the 10th of 100 markets) to a strong one (the 90th).
const bandAt = (r, age) => {
  const b = r.bands.find(x => x.age === age) ?? r.bands[0];
  return `${short(b.p10)} to ${short(b.p90)}`;
};
