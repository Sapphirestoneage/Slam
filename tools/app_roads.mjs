// SPDX-License-Identifier: AGPL-3.0-only
// Screens to the plan (SLAM-ROADS-1): walks every made-up household in fixtures/personas through the app's questions,
// one answer at a time, the way the screen does (flow.js nextOpen), and counts the screens before the reveal.
// "Before" is the app as it is on a branch (default origin/beta), unpacked to a temp folder. "After" is this checkout.
// A persona file is in the older household format, so only what decides which questions show is read from it:
// how they earn, a partner and how the partner earns, kids, a parent they support, the kinds of accounts and debts.
// Every other question gets the same stand-in answer on both sides.
//   node tools/app_roads.mjs [branch]        prints a table (Markdown)
import { execSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const ACCT = { Checking: 'checking', Savings: 'savings', '401(k)': 'k401', '403(b)': 'k401', 'Roth IRA': 'roth' };
const DEBT = { 'Credit card': 'card', 'Student loan': 'student', 'Car loan': 'car', Mortgage: 'mortgage' };
const WORK = { 'Self-employed': ['self'], Mixed: ['job', 'gigs'], 'Between jobs': ['between'] };
// The same stand-in on both sides for what a persona file does not say.
const SAME = { why: ['okay'], match: 'getting', health: 'job', behind: 'no', cover: 'm1', retire_age: 65, feel: '3' };

// What a persona answers, as the app keeps it.
export function personaPlan(file) {
  const hh = JSON.parse(readFileSync(file, 'utf8')).household,
    pr = hh.profile,
    of = kind => hh.records.filter(r => r.kind === kind),
    lines = (kind, map, other) =>
      of(kind).map((r, i) => ({ id: `${kind}${i}`, kind: map[r.type] ?? other, bal: r.amount ?? 0, st: {} })),
    works = WORK[pr.workSituation] ?? ['job'],
    couple = pr.household === 'Couple',
    people = pr.people ?? [],
    dependents = [
      ...(pr.kidAges?.length ? ['kids'] : []),
      ...(people.some(x => /parent/i.test(x.role ?? '')) ? ['parent'] : []),
    ];
  return {
    who: `${couple ? 'Couple' : 'Single'}, ${pr.workSituation.toLowerCase()}${pr.kidAges?.length ? ', kids' : ''}`,
    a: {
      ...SAME,
      age: 2026 - pr.birthYear,
      works,
      work: works[0],
      work_main: works[0],
      couple: couple ? 'yes' : 'no',
      p_work: of('income').some(r => r.type === 'Partner job') ? 'job' : 'none',
      home: pr.housing === 'Own' ? 'own' : 'rent',
      dependents: dependents.length ? dependents : ['none'],
    },
    accounts: [
      ...lines('account', ACCT, 'brokerage'),
      ...of('asset')
        .filter(r => r.type === 'Home')
        .map((r, i) => ({ id: `home${i}`, kind: 'home', bal: r.amount ?? 0, st: {} })),
    ],
    debts: lines('debt', DEBT, 'other'),
  };
}

// One walk: answer whatever is next until the way in ends. Gives the question screens and the graph screens between
// parts. bare: the list pages take the kinds only (road 1), so their balances are still to come.
export async function walk(dir, persona, bare) {
  const at = f => pathToFileURL(join(dir, 'app', f)).href,
    flow = await import(at('js/flow.js')),
    five = await import(at('js/math/today/five.js')),
    guess = await import(at('js/math/core/guess.js')),
    data = JSON.parse(readFileSync(join(dir, 'app/data/questions.json'), 'utf8')),
    p = { a: {}, st: {}, debts: [], accounts: [], sources: [], done: {}, log: [], saw: {} },
    seen = [];
  let graphs = 0;
  for (let n = 0; n < 200; n += 1) {
    const s = flow.nextOpen(p, data);
    if (!s) break;
    seen.push(s.key);
    const q = s.q,
      mine = k => persona.a[k] ?? (q.type === 'multi' ? [q.options[0][0]] : q.options ? q.options[0][0] : 100);
    if (q.type === 'ledger') {
      const list = structuredClone(persona[q.list]);
      p[q.list] = bare && !q.fill ? list.map(({ bal, ...x }) => x) : list;
      p.a[`${q.list}_done`] = true;
      p.a[`${s.key}_done`] = true;
    } else if (q.type === 'sources') p.a.sources_done = true;
    else if (s.of) for (const m of s.of) p.a[m.id] = persona.a[m.id] ?? m.options[0][0];
    else if (q.parts) for (const k of q.parts) p.a[k] ??= 100;
    else if (q.type === 'pad') p.a.balances_done = true;
    // A rough total over a list: what the persona's own lines come to.
    else if (q.covers) p.a[s.key] = persona[q.covers].reduce((n, x) => n + (x.bal ?? 0), 0);
    else for (const k of new Set([s.key, q.into ?? s.key])) p.a[k] = k === s.key ? mine(k) : persona.a[k];
    guess.settle(p); // as the store does after each change: the rough total stands in for its blank lines
    // The graph that closes a part (screens/ask/ask.js): once, when the next question is in another part.
    const next = flow.nextOpen(p, data, s.key);
    if (next?.round !== s.round && five.PARTS.includes(s.round) && !p.saw[s.round] && five.partGraph(p, s.round)) {
      p.saw[s.round] = true;
      graphs += 1;
    }
  }
  return { questions: seen.length, graphs, seen };
}

// The app as it is on a branch, unpacked where nothing of this checkout is touched.
function unpack(branch) {
  const dir = mkdtempSync(join(tmpdir(), 'slam-roads-'));
  execSync(`git archive ${branch} app/js app/data | tar -x -C ${dir}`, { cwd: ROOT });
  return dir;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const branch = process.argv[2] ?? 'origin/beta',
    old = unpack(branch),
    dir = join(ROOT, 'fixtures/personas'),
    rows = [];
  for (const f of readdirSync(dir).filter(x => x.endsWith('.json'))) {
    const persona = personaPlan(join(dir, f)),
      before = await walk(old, persona, false),
      after = await walk(ROOT, persona, true);
    rows.push([f.replace('.json', ''), persona.who, before, after]);
  }
  const say = w => `${w.questions} (+${w.graphs})`;
  console.log(`| Persona | Who | Before (${branch}) | After | Fewer |\n|---|---|---|---|---|`);
  for (const [id, who, b, a] of rows) console.log(`| ${id} | ${who} | ${say(b)} | ${say(a)} | ${b.questions - a.questions} |`);
  console.log('\nQuestion screens to the plan, with the graph screens between parts in brackets.');
}
