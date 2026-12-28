// SPDX-License-Identifier: AGPL-3.0-only
// Fix round 2 (docs/krug-app-all-1/SITTING-2.md): N1, N3, N4.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CLIENTS } from './clients.js';
import { afterWork, stopAges } from '../js/math/retire/later.js';

const history = JSON.parse(readFileSync(new URL('../data/history.json', import.meta.url), 'utf8'));
const NOW = new Date(2026, 11, 26, 12);
const PENSIONS = [
  {},
  { pension: 'yes', pension_amt: 1500, pension_age: 62, pension_cola: 'yes' },
  { pension: 'yes', pension_amt: 4000, pension_age: 60, pension_cola: 'no' },
];

test('N1: with age, spending and investments known, no stop age empties After work stops (25 clients, with and without a pension)', () => {
  let covered = 0,
    tried = 0;
  for (const c of CLIENTS)
    for (const pen of PENSIONS) {
      const p = { ...structuredClone(c.plan), a: { ...c.plan.a, ...pen } },
        base = afterWork(p, history, {}, NOW),
        ages = stopAges(p, NOW)?.list.map(([a]) => a) ?? [];
      if (!base) continue; // a plan the page cannot read at all (no age, spending or investments)
      for (const stop of ages) {
        const r = afterWork(p, history, { stop }, NOW);
        tried++;
        assert.ok(r, `${c.id} pension ${pen.pension_amt ?? 'none'} stop ${stop}: the page has a result`);
        if (r.covered) {
          covered++;
          assert.ok(r.start < r.spend / 12);
          assert.match(
            r.say,
            new RegExp(
              `^When work stops at ${stop}, your spending is covered by .+\\. Nothing has to come out of savings`
            )
          );
          assert.doesNotMatch(r.say + r.how, /undefined|NaN|null/);
        } else assert.ok(r.runs > 0 && r.start >= r.spend / 12);
      }
    }
  assert.ok(tried > 100 && covered > 0, `tried ${tried}, covered ${covered}`);
});

test('N3: health cover before 65: the years are true years, and first, between, last add to the total', async () => {
  const { healthPile, benchmarkAt } = await import('../js/math/retire/after.js');
  const { afterLines } = await import('../js/math/retire/stopwork.js');
  for (const c of CLIENTS) {
    const p = c.plan,
      stop = Math.max(p.a.age ?? 99, 62);
    if (p.a.age == null || stop >= 65) continue;
    const hp = healthPile(p, { draw: 0.04, grow: 0.05, at: stop });
    if (!hp.months) continue;
    // by hand: each month's price is the first month's, moved with the benchmark; twelve of them make a year
    const scale = hp.first / benchmarkAt(p, stop + 1e-9),
      byHand = [];
    for (let k = 0; k < hp.months; k++)
      byHand[Math.floor(k / 12)] = (byHand[Math.floor(k / 12)] ?? 0) + scale * benchmarkAt(p, stop + k / 12 + 1e-9);
    assert.equal(hp.years.length, byHand.length, c.id);
    hp.years.forEach((v, i) =>
      assert.ok(Math.abs(v - byHand[i]) < 0.01, `${c.id} year ${i + 1}: ${v} against ${byHand[i]}`)
    );
    assert.ok(
      Math.abs(hp.years.reduce((s, v) => s + v, 0) - hp.bridgeFull) < 0.01,
      `${c.id}: the years add to the total`
    );
  }
  const near =
    CLIENTS.find(c => /near/.test(c.id)) ?? CLIENTS.find(c => (c.plan.a.age ?? 0) >= 55 && (c.plan.a.age ?? 0) < 62);
  const row = afterLines(near.plan, NOW).find(r => r.id === 'bridge');
  if (row) {
    assert.match(row.value, /in the first year$/);
    const nums = [...row.how.matchAll(/\$([\d,]+)/g)].map(m => +m[1].replace(/,/g, ''));
    assert.ok(nums.length >= 3, row.how);
  }
});

// Fix round 3 (docs/krug-app-all-1/SITTING-3.md).
test('round 3: Today\u2019s two never offers a retired client a question the plan no longer asks them', async () => {
  const { two } = await import('../js/math/today/daily.js'),
    { askNext } = await import('../js/math/people/coach.js'),
    { holds } = await import('../js/flow.js'),
    { isRetired } = await import('../js/math/core/income.js'),
    read = f => JSON.parse(readFileSync(new URL(`../data/${f}`, import.meta.url), 'utf8')),
    data = { ...read('questions.json'), ...read('decks.json') };
  const retired = CLIENTS.filter(c => isRetired(c.plan));
  assert.ok(retired.length >= 2);
  // Each retired client as kept, as stored the other way a retired person can be (no work, "retired" among the
  // kinds), and with the question set aside or left as a guess: every way it could come back.
  for (const c of retired)
    for (const over of [
      {},
      { a: { work: 'none', works: ['retired'] } },
      { st: { ret_spend: 'skip' } },
      { filled: { ret_spend: 'guess' } },
    ]) {
      const p = { ...structuredClone(c.plan), ...over, a: { ...c.plan.a, ...over.a } };
      assert.ok(isRetired(p));
      for (const x of [...two(p, data, NOW), ...askNext(p, data, NOW, 50)]) {
        const q = data.questions.find(k => `q/${k.id}` === x.to.split('?')[0]);
        assert.notEqual(q?.id, 'ret_spend', `${c.id}: ${x.label}`);
        if (q) assert.ok(holds(q.if, p), `${c.id}: ${q.id} is not asked of this person`);
      }
    }
  // Someone still working is asked it.
  const w = CLIENTS.find(c => c.id === 'near-retired').plan;
  assert.ok(holds(data.questions.find(q => q.id === 'ret_spend').if, w));
});

test('round 3: a retired client 65 or older: the needed number uses the same spending as the plan line', async () => {
  const { kinds } = await import('../js/math/retire/fi.js'),
    { retirement } = await import('../js/math/retire/retire.js'),
    { factsOf } = await import('../js/math/retire/retireways.js'),
    { twoLines, medicareAt, onTop } = await import('../js/math/retire/after.js');
  // Retired, 78: $2,500 a month out, $2,100 in. By hand: 30,000 / 4% = 750,000 for everyday life, nothing added for
  // health, less 25,200 / 4% = 630,000 that comes in for life: 120,000 needed. The plan line: $2,500 + $0 health.
  const p = CLIENTS.find(c => c.id === 'retired').plan,
    fi = kinds(p, {}, NOW).find(k => k.id === 'fi');
  assert.deepEqual([fi.everyday, fi.health, Math.round(fi.number)], [750000, 0, 120000]);
  assert.match(fi.note, /\$750k for everyday life, health costs in it, less \$630k covered by what comes in now/);
  assert.equal(Math.round(retirement(p, NOW).fi), 120000);
  const line = twoLines(p, 78).lines[0];
  assert.deepEqual([Math.round(line.everyday), line.health], [2500, 0]);
  assert.equal((fi.everyday * 0.04) / 12, Math.round(line.everyday), 'one spending figure in both');
  assert.equal(medicareAt(p, 80), 0);
  assert.equal(onTop(p, 80).length, 0);
  assert.equal(factsOf(p, {}, NOW).medicare, 0, 'and none in the savings each year');
  // The couple, 68 and 66, both on Medicare: nothing on top for either. Someone still working: counted, as before.
  for (const k of kinds(CLIENTS.find(c => c.id === 'retired-couple').plan, {}, NOW)) assert.equal(k.health, 0, k.id);
  const w = CLIENTS.find(c => c.id === 'near-retired').plan;
  assert.ok(kinds(w, {}, NOW).find(k => k.id === 'fi').health > 100000);
  assert.ok(medicareAt(w, 66) > 0);
});

test('round 3, minor 3: cover that costs more with age is named as the price it starts at', async () => {
  const { twoLines } = await import('../js/math/retire/after.js'),
    p = CLIENTS.find(c => c.id === 'near-retired').plan;
  assert.match(twoLines(p, 62).rows[0][1], /^\$[\d,]+ \+ \$1,580 health = \$[\d,]+ a month at first \(health cover/);
  // From 65 the price is the same every month, and New York does not price by age: neither says "at first".
  assert.doesNotMatch(twoLines(p, 62).rows[1][1], /at first/);
  const ny = { ...p, a: { ...p.a, state: 'NYC' } };
  assert.doesNotMatch(twoLines(ny, 62).rows[0][1], /at first/);
});
