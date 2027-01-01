// SPDX-License-Identifier: AGPL-3.0-only
// Runs each made-up household through the app's real math (app/js/math) and compares every number with the
// answer worked out on its own in expected.js. Prints one table. Exits 1 when any row is FAIL. The rows marked TODO are
// reference answers for features not built yet (reference.js): shown and counted, never a FAIL.
// Usage: node tests/golden/run.js        (or: node tests/golden/run.js --json for the rows as JSON)
import { readFileSync, readdirSync } from 'node:fs';
import { expected } from './expected.js';
import { REFERENCE, agrees } from './reference.js';
import {
  takeHome,
  spending,
  leftOver,
  savingsRate,
  netWorth,
  littleE,
  bigE,
} from '../../app/js/math/core/picture.js';
import { taxes } from '../../app/js/math/tax/tax.js';
import { trueWage } from '../../app/js/math/money/joy.js';
import { safeToSpend } from '../../app/js/math/today/safe.js';
import { debtPlan } from '../../app/js/math/today/moves.js';
import { MONEY } from '../../app/js/math/whatif/sims-money.js';
import { hbPayment } from '../../app/js/math/shared/homebuy.js';
import { CALCS } from '../../app/js/math/plan/depth.js';
import { retirement } from '../../app/js/math/retire/retire.js';
import { forecast } from '../../app/js/math/plan/forecast.js';
import { kinds } from '../../app/js/math/retire/later.js';
import { path, currentStep } from '../../app/js/math/today/path.js';

// One fixed day, so every date is the same on every run: Dec 15 2026, noon.
export const NOW = new Date(2026, 11, 15, 12);

// Judgment calls: two reasonable answers, listed for Eli to pick. Shown as JUDGMENT, not counted as FAIL.
// Key: "<household> <number>". Each one is written up in PLANNER-REVIEW.md and the batch report.
export const JUDGMENT = {
  'A Debt plan: months to debt free': 'J1: a 0% offer lines up by its rate after the offer (app) or its rate today',
  'A Debt plan: interest paid': 'J1: a 0% offer lines up by its rate after the offer (app) or its rate today',
  'A Avalanche: months to debt free': 'J1: a 0% offer lines up by its rate after the offer (app) or its rate today',
  'A Avalanche: interest paid': 'J1: a 0% offer lines up by its rate after the offer (app) or its rate today',
};
const LEAN = 'J2: Lean FI counts bills as a need (app) or only home, food and getting around';
for (const x of 'ABCDEF') JUDGMENT[`${x} Lean FI`] = LEAN;

// "Dec 2028" to months from NOW.
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const monthsFrom = words => {
  const [mon, year] = words.split(' ');
  return (Number(year) - NOW.getFullYear()) * 12 + MONTHS.indexOf(mon) - NOW.getMonth();
};
const dollars = words => Number(String(words).replace(/[^0-9.-]/g, ''));

// The app's answer for every number expected.js works out.
export function app(p) {
  const a = {};
  a['Take-home a month'] = takeHome(p).v;
  a['Spending a month'] = spending(p).v;
  a['Left over a month'] = leftOver(p).v;
  a['Savings rate'] = savingsRate(p).v;
  a['Net worth'] = netWorth(p).v;
  a['Little e'] = littleE(p);
  a['Big e'] = bigE(p).v;
  a['Tax rate (all tax / gross pay)'] = taxes(p)?.effective ?? null;
  const w = trueWage(p);
  a['Hourly wage on paper'] = w?.paper ?? null;
  a['True hourly wage'] = w?.real ?? null;
  const s = safeToSpend(p, NOW);
  a['Safe to spend overall'] = s?.left ?? null;
  for (const r of s?.rows ?? []) a[`Safe to spend: ${r.k.replace('spend_', '')}`] = r.left;
  const plan = debtPlan(p, NOW);
  a['Debt plan: months to debt free'] = plan.months;
  a['Debt plan: interest paid'] = plan.interest;
  // "Which debt first?": the comparison the plan shows, with all of the left-over as the extra.
  const o = MONEY.order(p, { extra: Math.max(0, leftOver(p).v ?? 0) }, NOW);
  const row = label => o.rows.find(r => r[0] === label)?.[1];
  if (o.rows.length) {
    a['Avalanche: months to debt free'] = monthsFrom(row('Highest rate first: debt free'));
    a['Avalanche: interest paid'] = dollars(row('Highest rate first: interest'));
    a['Snowball: months to debt free'] = monthsFrom(row('Smallest first: debt free'));
    a['Snowball: interest paid'] = dollars(row('Smallest first: interest'));
  }
  const hs = CALCS.hassle(p);
  a['Return on Hassle: best $ an hour'] = hs.state === 'ok' ? dollars(hs.hour) : null;
  const ret = retirement(p, NOW),
    fc = forecast(p, NOW),
    k = kinds(p, {}, NOW) ?? [];
  a['FI number (Regular)'] = ret.fi;
  a['Lean FI'] = k.find(x => x.id === 'lean')?.number ?? null;
  a['Fat FI'] = k.find(x => x.id === 'fat')?.number ?? null;
  a['Coast FI'] = ret.coast;
  a['Quiet Quitting FI'] = ret.quiet;
  a['Years to FI (whole plan)'] = fc?.fiAge == null ? null : fc.fiAge - p.a.age;
  a['Years to FI (today’s pace)'] = ret.v == null ? null : ret.v - p.a.age;
  a['FOO step'] = currentStep(path(p))?.id ?? 'done';
  return a;
}

// Does the app's value pass for this kind of number?
export function passes(kind, got, want) {
  if (want == null || got == null) return want == null && got == null;
  if (kind === 'exact' || kind === 'month') return got === want; // FOO step, and dates by month
  if (kind === 'rate') return Math.abs(got - want) <= 0.001; // within 0.1 of a point
  if (kind === 'long') return Math.abs(got - want) <= Math.abs(want) * 0.005; // within 0.5%
  return Math.abs(got - want) <= 1; // cash and debt: within $1
}

const show = (kind, v) =>
  v == null
    ? 'none'
    : typeof v === 'string'
      ? v
      : kind === 'rate'
        ? `${(v * 100).toFixed(2)}%`
        : kind === 'month'
          ? `${v} mo`
          : kind === 'long' && Math.abs(v) < 200
            ? v.toFixed(2)
            : `$${v.toLocaleString('en-US', { maximumFractionDigits: 2, minimumFractionDigits: 2 })}`;

export function runAll() {
  const dir = new URL('./households/', import.meta.url);
  const rows = [];
  for (const f of readdirSync(dir).filter(x => x.endsWith('.json')).sort()) {
    const id = f.replace('.json', ''),
      h = JSON.parse(readFileSync(new URL(f, dir), 'utf8')),
      got = app(structuredClone(h));
    for (const e of expected(structuredClone(h), NOW)) {
      const ok = passes(e.kind, got[e.key], e.v),
        j = JUDGMENT[`${id} ${e.key}`];
      rows.push({
        household: id,
        number: e.key,
        app: show(e.kind, got[e.key]),
        expected: show(e.kind, e.v),
        result: ok ? 'PASS' : j ? 'JUDGMENT' : 'FAIL',
        note: !ok && j ? j : '',
      });
    }
  }
  return rows;
}

// Reference answers for features not built yet (reference.js). When a feature is built, add its function here under
// the case id: it takes the case's inputs and returns the app's answer for each row, by the row's key. Until then
// every row of the case is TODO: printed and counted, never a FAIL.
export const BUILT = {
  rentbuy2: ({ home, rents }) => {
    // A plan with nothing but a rent: the app's own return, and its owning costs, are the ones of the case.
    const at = rent => MONEY.rentbuy({ a: { spend_home: rent } }, { ...home, stay: 7 }),
      out = { 'Payment a month': hbPayment(home.price * (1 - home.down), home.rate * 100) };
    for (const r of rents)
      out[`Rent $${r.toLocaleString('en-US')}: year buying is ahead`] = at(r).even ?? 'not in 30 years';
    return out;
  },
};

export function runReference() {
  const rows = [];
  for (const c of REFERENCE) {
    const got = BUILT[c.id]?.(structuredClone(c.inputs));
    for (const r of c.rows) {
      const kind = typeof r.stated === 'string' || r.kind === 'exact' ? 'exact' : 'cash',
        hand = agrees(r.kind, r.hand, r.stated) ? '' : `hand math says ${show(kind, r.hand)}`;
      rows.push({
        household: 'ref',
        number: `${c.title}: ${r.key}`,
        app: got ? show(kind, got[r.key]) : 'not built',
        expected: kind === 'exact' ? String(r.stated) : show(kind, r.stated),
        result: !got ? 'TODO' : agrees(r.kind, got[r.key], r.stated) ? 'PASS' : 'FAIL',
        note: [got ? '' : `waiting for ${c.waitingFor}`, hand].filter(Boolean).join('; '),
      });
    }
  }
  return rows;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const rows = [...runAll(), ...runReference()];
  if (process.argv.includes('--json')) console.log(JSON.stringify(rows, null, 1));
  else {
    const cols = ['household', 'number', 'app', 'expected', 'result'];
    const width = cols.map(c => Math.max(c.length, ...rows.map(r => String(r[c]).length)));
    const line = r => cols.map((c, i) => String(r[c]).padEnd(width[i])).join(' | ');
    console.log(line(Object.fromEntries(cols.map(c => [c, c]))));
    console.log(width.map(w => '-'.repeat(w)).join('-|-'));
    for (const r of rows) console.log(line(r) + (r.note ? `  (${r.note})` : ''));
  }
  const count = result => rows.filter(r => r.result === result).length,
    fails = count('FAIL'),
    judged = count('JUDGMENT'),
    todo = count('TODO'),
    checked = rows.length - todo;
  console.log(
    `\n${checked} numbers checked: ${checked - fails - judged} PASS, ${fails} FAIL, ${judged} JUDGMENT ` +
      `(two reasonable answers, waiting for Eli). ${todo} TODO (reference answers, the feature is not built yet).`
  );
  if (fails) {
    console.error(`\n*** ${fails} FAIL: the app and the hand math disagree. ***`);
    process.exit(1);
  }
}
