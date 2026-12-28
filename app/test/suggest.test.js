// SPDX-License-Identifier: AGPL-3.0-only
// The travel agent (math/plan/suggest.js, data/suggest.json): a row shows only when its conditions hold, the three are
// ranked by what matters to the person, and what was marked "Not for me" or is already a goal stays off the list.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { suggest, fits, factsOf } from '../js/math/plan/suggest.js';
import { weights } from '../js/math/plan/values.js';
import { AREAS, IDEAL } from '../js/math/plan/valuelist.js';
import { GOALS, goalWhen, everyGoal } from '../js/math/plan/goalplans.js';
import { CLIENTS } from './clients.js';

const DATA = JSON.parse(readFileSync(new URL('../data/suggest.json', import.meta.url), 'utf8')),
  now = new Date('2026-12-01T12:00:00');
const planOf = id => structuredClone(CLIENTS.find(c => c.id === id).plan);

test('the file: 30 or more suggestions, each with conditions, areas, a cost marked as a guess with a source, a kind', () => {
  const areas = AREAS.map(a => a[0]),
    ideal = IDEAL.map(i => i[0]),
    p = planOf('cards');
  assert.ok(DATA.rows.length >= 30);
  assert.equal(new Set(DATA.rows.map(r => r.id)).size, DATA.rows.length);
  for (const r of DATA.rows) {
    assert.ok(r.areas.length && r.areas.every(a => areas.includes(a)), r.id);
    assert.ok(GOALS[r.kind] && r.cost > 0 && goalWhen(p, r.when), r.id);
    assert.ok(r.guess === true && /SLAM's own guess/.test(r.source) && r.date, r.id);
    assert.ok(
      (r.ideal ?? []).every(i => ideal.includes(i)),
      r.id
    );
    for (const k of Object.keys(r.if))
      assert.ok(['age', 'step', 'kids', 'partner', 'home', 'retired'].includes(k), r.id);
  }
  // Every condition is used by some row, and there are rows written for parents.
  for (const k of ['age', 'step', 'kids', 'partner', 'home', 'retired'])
    assert.ok(
      DATA.rows.some(r => k in r.if),
      k
    );
  assert.ok(DATA.rows.filter(r => r.if.kids === true).length >= 4);
});

test('all 25 clients: nothing written for parents, couples, owners or the retired reaches anyone else', () => {
  for (const c of CLIENTS) {
    const f = factsOf(c.plan, now),
      shown = [...DATA.rows.filter(r => fits(r, f)), ...suggest(c.plan, DATA.rows, now).list];
    assert.equal(f.kids, [].concat(c.plan.a.dependents).includes('kids'), c.id);
    for (const r of shown) {
      if (r.if.kids != null) assert.equal(r.if.kids, f.kids, `${c.id}: ${r.id}`);
      if (r.if.partner != null) assert.equal(r.if.partner, f.partner, `${c.id}: ${r.id}`);
      if (r.if.retired != null) assert.equal(r.if.retired, f.retired, `${c.id}: ${r.id}`);
      if (r.if.home) assert.ok(r.if.home.includes(c.plan.a.home), `${c.id}: ${r.id}`);
      if (r.if.age) assert.ok(c.plan.a.age >= r.if.age[0] && c.plan.a.age <= r.if.age[1], `${c.id}: ${r.id}`);
      if (r.if.step) assert.ok(f.step >= r.if.step[0] && f.step <= r.if.step[1], `${c.id}: ${r.id}`);
    }
    const s = suggest(c.plan, DATA.rows, now);
    assert.equal(s.list.length, 3, `${c.id} gets three`);
    for (const r of s.list) assert.ok(r.moves && r.title && r.goal.name === r.goal.name.trim(), `${c.id}: ${r.id}`);
  }
  // By hand: the parents see a row written for parents among everything that fits; a single renter sees none.
  const fit = id => DATA.rows.filter(r => fits(r, factsOf(planOf(id), now))).map(r => r.id);
  assert.ok(fit('one-income').includes('guardian') && !fit('one-income').includes('papers'));
  assert.ok(
    !fit('cards').some(id => ['guardian', 'camps', 'familytrip', 'tuition', 'teencar', 'twotrip'].includes(id))
  );
  assert.ok(
    fit('retired').includes('yearly') && !fit('retired').includes('course') && !fit('near-retired').includes('yearly')
  );
});

// Six made-up rows and a renter of 28 with no kids. Fun wins its three pairs: (3 + 1) / (3 + 2) = 0.8. Home, Work
// and Freedom each lost one: (0 + 1) / (1 + 2) = 0.333. People and Safety were not asked: 0.5. The sum is 2.8, so
// Fun weighs 0.286, People and Safety 0.179, Home 0.119.
// Scores: a (Fun) 0.286, c (Fun and Safety) (0.286 + 0.179) / 2 = 0.232, e and f (People) 0.179, b (Home) 0.119.
// d is for parents, so it is out. The best of each first area: a, then f (before e in the file), then b.
const row = (id, areas, more = {}) => ({
  id,
  goal: `goal ${id}`,
  kind: 'other',
  cost: 1000,
  when: 'y1',
  areas,
  if: {},
  ...more,
});
const ROWS = [
  row('b', ['home']),
  row('d', ['fun'], { if: { kids: true } }),
  row('f', ['people']),
  row('e', ['people'], { ideal: ['family'] }),
  row('c', ['fun', 'safety']),
  row('a', ['fun']),
];
test('ranking, by hand: the weights of the areas, an ideal-life pick, the most conditions, the order of the file', () => {
  const p = planOf('cards'),
    ids = q => suggest(q, ROWS, now).list.map(r => r.id);
  p.values = { pairs: { 'home|fun': 'fun', 'work|fun': 'fun', 'fun|freedom': 'fun' } };
  const w = Object.fromEntries(weights(p).rows.map(r => [r.id, Math.round(r.w * 1000) / 1000]));
  assert.deepEqual(w, { home: 0.119, work: 0.119, fun: 0.286, people: 0.179, safety: 0.179, freedom: 0.119 });
  assert.deepEqual(ids(p), ['a', 'f', 'b']);
  p.values.ideal = ['family']; // e fits a pick, so it passes f
  assert.deepEqual(ids(p), ['a', 'e', 'b']);
  p.values.no = ['a']; // Not for me: c is now the best of Fun
  assert.deepEqual(ids(p), ['c', 'e', 'b']);
  p.goals = [{ id: 'g1', kind: 'other', cost: 1000, when: 'y1', name: 'goal e' }]; // already a goal
  assert.deepEqual(ids(p), ['c', 'f', 'b']);
  assert.equal(everyGoal(p, now).find(g => g.id === 'g1').name, 'goal e');
  // No taps: every area counts the same, so the file's order decides, one area each.
  assert.deepEqual(ids(planOf('cards')), ['b', 'f', 'c']);
  // With kids the row for parents is in, and a plan with no age gets none and says why.
  // It has one condition and the others none, so with every area counting the same it leads: d, then b, then f.
  assert.deepEqual(ids(planOf('one-income')), ['d', 'b', 'f']);
  const blank = suggest({ a: {} }, DATA.rows, now);
  assert.deepEqual([blank.list, blank.say], [[], 'Suggestions show once your age is in.']);
});

test('a trip already in the plan: no second trip is suggested', () => {
  const p = planOf('one-income'),
    trips = q =>
      suggest(
        q,
        DATA.rows.filter(r => r.kind === 'travel'),
        now
      ).list.map(r => r.id);
  assert.ok(trips(p).length > 0);
  p.goals = [{ id: 'g1', kind: 'travel', cost: 3000, when: 'y2' }];
  assert.deepEqual(trips(p), []);
});

test('adding a suggestion makes a goal with its own name, and it leaves the list', () => {
  const p = planOf('high-spender'),
    first = suggest(p, DATA.rows, now).list[0];
  p.goals = [{ id: 'g1', ...first.goal }];
  assert.equal(everyGoal(p, now).find(g => g.id === 'g1').name, first.goal.name);
  assert.ok(!suggest(p, DATA.rows, now).list.some(r => r.id === first.id));
  assert.match(suggest(p, DATA.rows, now).how, /Each cost is a typical number and a guess/);
});
