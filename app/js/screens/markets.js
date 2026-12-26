// SPDX-License-Identifier: AGPL-3.0-only
// Random markets: the plan run through 1,000 made-up markets, shown as "X of 100 work". Under it: other ways to
// take money out, Roth conversions, required withdrawals, and the one change that gets the plan to 90 of 100.
// Every number comes from math/retireplan.js, the one adapter to the retirement engine of Zack Williams (MIT).
// The engine is a large file, so it loads when this page opens and not before. Nothing here is saved.
import { h, btn, rail, mount, math, loadGlobal } from '../ui.js?v=afc8da44';
import * as store from '../store.js?v=afc8da44';
import { lineChart } from '../chart.js?v=afc8da44';
import {
  factsOf,
  runPlan,
  tryWay,
  tryConversions,
  requiredOut,
  oneChange,
  WAYS,
  CREDIT,
} from '../math/retireplan.js?v=afc8da44';
import { money, short } from '../math/fmt.js?v=afc8da44';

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
  return h('section', { class: 'card' }, h('h2', {}, title), h('p', { class: 'muted' }, line), go, body);
}

export async function markets(root, go, now = new Date()) {
  const p = store.get(),
    f = factsOf(p, {}, now),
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
      h('p', { class: 'muted' }, 'Your plan, run through 1,000 made-up markets. Nothing here changes your plan.'),
      top,
      rest
    )
  );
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
      h('h2', {}, `${base.say}.`),
      h(
        'p',
        {},
        `In ${base.of100} of 100 markets the money lasted. In the other ${100 - base.of100} it ran out before ${f.end}.`
      ),
      lineChart({
        xs: base.bands.map(b => b.age),
        ys: base.bands.map(b => b.p50),
        ys2: base.bands.map(b => b.p10),
        names: ['A middle market', 'A poor market (the 10th of 100)'],
        cap: Math.max(...base.bands.map(b => b.p50)) * 1.5,
        xLabel: a => String(a),
        yLabel: short,
        tip: i => `Age ${base.bands[i].age}: ${short(base.bands[i].p50)} middle, ${short(base.bands[i].p10)} poor`,
        title: 'Your money by age, in a middle market and in a poor one',
      }),
      h(
        'ul',
        { class: 'list stmt' },
        row(`Money at ${f.stop}, a middle market`, money(base.atStop)),
        row(`Money at ${f.stop}, a poor market to a strong one`, bandAt(base, f.stop)),
        row(`Money left at ${f.end}, a middle market`, money(base.atEnd)),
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
  rest.replaceChildren(
    onTap(
      'Try another way to take money out',
      'The plan takes the same amount each year. There are other rules. Each one trades steady spending for money that lasts.',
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
              h('div', { class: 'vtop' }, h('strong', {}, w.name), h('span', { class: 'pill' }, w.say)),
              h('p', { class: 'muted small' }, w.line),
              h(
                'ul',
                { class: 'list stmt' },
                row('First year', money(w.first)),
                row('Leanest year, a poor market', money(w.lean))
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
          h(
            'ul',
            { class: 'list stmt' },
            row('With conversions', c.on.say),
            row('Without', c.off.say),
            row('Moved to Roth in all', money(c.moved)),
            row(`Left at ${f.end} with, a middle market`, money(c.on.atEnd)),
            row(`Left at ${f.end} without`, money(c.off.atEnd))
          ),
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
      'What one change gets this to 90 of 100?',
      'Three changes, each tried on its own: stop later, invest more, or spend less.',
      'Find the one change',
      async body => {
        body.replaceChildren(working('Working. This one takes up to half a minute.'));
        const one = await soon(() => oneChange(E, f));
        body.replaceChildren(
          one.done
            ? h('p', {}, `The plan is at ${one.now} of 100 already. No change is needed to reach ${one.want}.`)
            : h(
                'div',
                {},
                h(
                  'p',
                  {},
                  one.best
                    ? `The smallest change: ${one.best.say}.`
                    : `No one change reaches ${one.want} of 100. Try two together.`
                ),
                h(
                  'ul',
                  { class: 'list stmt' },
                  one.rows.map(x => row(x.say, x.ok ? `reaches ${one.want} of 100` : 'not enough on its own'))
                )
              ),
          math(
            `The plan is at ${one.now} of 100 now. The engine's solver moves one thing at a time (the stop age, the money ` +
              `invested a year, the spending a year) until ${one.want} of 100 markets work, then checks the answer on a ` +
              `fresh set of markets. ${CREDIT}`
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
        'Random markets are made up. The replay uses every real stretch of market history since 1871.'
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

// The money at one age, from a poor market to a strong one.
const bandAt = (r, age) => {
  const b = r.bands.find(x => x.age === age) ?? r.bands[0];
  return `${short(b.p10)} to ${short(b.p90)}`;
};
