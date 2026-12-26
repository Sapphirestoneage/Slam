// SPDX-License-Identifier: AGPL-3.0-only
// Bring your documents: what happens to a value once a document gave it (the reading is docread.js).
//   place      where each value goes in the plan (its homes), without changing anything
//   take       sorts the values into "put" (use it) and "clash" (two documents disagree: ask), changing nothing
//   keep       writes the put values: Close, until the person says they are right
//   confirm    the person tapped Yes, changed the number, or picked one of two: it is Exact now
//   enter      a value typed or tapped from the paper, with how sure it is (Guess, Close, Exact)
//   checklist  every field of every card: what is in, and what is still needed
// The plan keeps p.docs = { values: { k: { v, from, sure } }, seen: [kinds] }: numbers and short picks only. Never
// the file, never its name, never a line of its text.
// A value from a document replaces an empty field, a guess and a typed "close" number. Pure.
import { FIELDS, DOCS, GROUPS, base, fieldOf } from './doclist.js?v=afc8da44';
import { ACCOUNT_KINDS, DEBT_KINDS, GONE, PAYS_A_MONTH } from './rules.js?v=afc8da44';
import { PAY } from './payref.js?v=afc8da44';
import { cents, pct } from './fmt.js?v=afc8da44';

/** @typedef {import('../types.js').Plan} Plan */

const PERIODS = PAY.periods;
// Two amounts are the same when they are within a dollar; two rates within a twentieth of a point.
const NEAR = { money: 1, percent: 0.0005 };
const differs = (kind, a, b) => (NEAR[kind] && typeof a === 'number' ? Math.abs(a - b) > NEAR[kind] : a !== b);
const at = (o, path) => path.split('.').reduce((x, k) => x?.[k], o);
const live = list => (list ?? []).filter(x => !GONE.includes(x.status) && !x.biz);
const guess = st => !st || st === 'guess' || st === 'rough';

// One home, from its short form in doclist.js. With the line of a list it names the kind of line and its last 4.
function homeOf(text, v, pick, acct) {
  const [part, ...rest] = text.split('.');
  if (part !== 'debts' && part !== 'accounts') return { part, path: rest.join('.'), v };
  const picked = { card: 'card', loan: pick('loan_kind'), bank: pick('bank_kind'), invest: pick('inv_type') }[rest[0]];
  return { part, path: rest[1], v, kind: picked ?? GROUPS[rest[0]].at(-1), acct };
}

// More homes that follow from a pay stub or a benefits summary: answers the questions would ask for, worked out
// from the value and what the plan already holds. They are "soft": never written over a number marked exact.
function follows(p, k, pick) {
  const every = pick('every') ?? p.pay?.every ?? p.a?.pay_every,
    n = PERIODS[every],
    one = id => pick(id) ?? at(p.pay ?? {}, id === 'roth401k' ? 'after.roth401k' : `pretax.${id}`) ?? 0,
    gross = pick('gross') ?? p.pay?.gross,
    soft = (path, v) => ({ part: 'a', path, v, soft: true }),
    out = [];
  if (!n) return out;
  if (k === 'gross' && p.a?.couple !== 'yes') out.push(soft('gross', Math.round(gross * n)));
  if (k === 'k401' || k === 'roth401k') {
    const before = one('k401'),
      roth = one('roth401k');
    out.push(soft('retire_monthly', Math.round((before + roth) * PAYS_A_MONTH[every])));
    out.push(soft('roth_split', before > 0 && roth > 0 ? 'both' : roth > 0 ? 'roth' : 'pretax'));
  }
  if (k === 'hsa') out.push(soft('hsa_ok', 'yes'), soft('hsa_put', Math.round(one('hsa') * n)));
  // The match in dollars a month: the share of pay the person puts in, up to the cap, times what the job adds.
  if ((k === 'match_pct' || k === 'match_cap') && gross > 0 && pick('match_pct') != null && pick('match_cap') != null) {
    const share = (one('k401') + one('roth401k')) / gross;
    if (share > 0) {
      out.push(soft('match', share + 1e-9 >= pick('match_cap') ? 'getting' : 'partly'));
      const month = gross * PAYS_A_MONTH[every] * Math.min(share, pick('match_cap')) * pick('match_pct');
      out.push(soft('match_amt', Math.round(month)));
    }
  }
  return out;
}

// Where each value of one document goes. values: [{ k, v }] as a reader gives them. Gives back, for each value:
// { k (with the last 4 after a colon when it belongs to one account), label, kind, v, homes, kept, quiet }.
// kept: it has no home in the plan yet, so it stays in p.docs.values for the tax view.
/** @param {Plan} p */
export function place(p, kind, values) {
  const pick = k => values.find(x => x.k === k)?.v,
    acct = values.find(x => fieldOf(kind, x.k)?.kind === 'last4')?.v ?? null;
  return values
    .filter(x => fieldOf(kind, x.k))
    .map(x => {
      const f = fieldOf(kind, x.k),
        homes = [].concat(f.home ?? []).map(t => homeOf(t, x.v, pick, acct));
      return {
        k: f.per && acct ? `${f.k}:${acct}` : f.k,
        label: f.label,
        kind: f.kind,
        v: x.v,
        homes: [...homes, ...follows(p, f.k, pick)],
        kept: !homes.length && !f.quiet,
        quiet: !!f.quiet,
      };
    });
}

// The line of a list a home means: the one with these last 4 in its name, else the only line of that kind that
// carries no number of its own.
function lineOf(p, home) {
  const mine = live(p[home.part]).filter(x => x.kind === home.kind);
  if (home.acct) {
    const named = mine.find(x => String(x.name ?? '').includes(home.acct));
    if (named) return named;
  }
  const plain = mine.filter(x => !/\d{4}/.test(String(x.name ?? '')));
  return plain.length === 1 ? plain[0] : null;
}

// What the plan holds at a home today, and how sure it is.
function held(p, home) {
  if (home.part === 'a') return { v: p.a?.[home.path], st: p.st?.[home.path] };
  if (home.part === 'pay' || home.part === 'taxx')
    return { v: at(p[home.part] ?? {}, home.path), st: p[home.part]?.st?.[home.path] };
  const line = lineOf(p, home);
  return {
    v: line?.[home.path],
    st: line?.st?.[home.path] ?? (home.path === 'bal' && line?.rough ? 'guess' : undefined),
  };
}

let made = 0;
// Write one value at its home, with how sure it is. A line that is not on the list yet is added to it.
function write(p, home, st) {
  if (home.soft && held(p, home).v != null && held(p, home).st === 'exact') return;
  if (home.part === 'a') {
    p.a[home.path] = home.v;
    (p.st ??= {})[home.path] = st;
    return;
  }
  if (home.part === 'pay' || home.part === 'taxx') {
    const part = (p[home.part] ??= {}),
      keys = home.path.split('.'),
      last = keys.pop();
    keys.reduce((x, k) => (x[k] ??= {}), part)[last] = home.v;
    part.st = { ...(part.st ?? {}), [home.path]: st };
    return;
  }
  const kinds = home.part === 'debts' ? DEBT_KINDS : ACCOUNT_KINDS;
  let line = lineOf(p, home);
  if (!line) {
    line = { id: `${home.kind}${Date.now().toString(36)}d${made++}`, kind: home.kind, st: {} };
    p[home.part] = [...(p[home.part] ?? []), line];
  }
  if (!line.name && home.acct) line.name = `${kinds[home.kind].name} ending ${home.acct}`;
  line[home.path] = home.v;
  line.st = { ...(line.st ?? {}), [home.path]: st };
  if (home.path === 'bal') delete line.rough;
}

// Sort the values of a document just read. Changes nothing. Gives back:
//   put    the values to use: [{ k, label, kind, v, kept, quiet }]
//   clash  the values where two sources disagree: [{ k, label, kind, a: { v, from }, b: { v, from } }]. a is what
//          the plan has (from another document, or 'you' for a number the person marked exact), b is this document.
/** @param {Plan} p */
export function take(p, kind, values) {
  const put = [],
    clash = [];
  for (const x of place(p, kind, values)) {
    const had = p.docs?.values?.[x.k],
      mine = x.homes[0] ? held(p, x.homes[0]) : {},
      a = had
        ? { v: had.v, from: had.from }
        : mine.v != null && mine.st === 'exact'
          ? { v: mine.v, from: 'you' }
          : null;
    if (a && differs(x.kind, a.v, x.v))
      clash.push({ k: x.k, label: x.label, kind: x.kind, a, b: { v: x.v, from: kind } });
    else put.push({ k: x.k, label: x.label, kind: x.kind, v: x.v, kept: x.kept, quiet: x.quiet });
  }
  return { put, clash };
}

// The values one document gave that belong together (the same account), as a reader would give them.
function groupOf(p, kind, key) {
  const tailOf = k => (k.includes(':') ? k.slice(k.indexOf(':')) : ''),
    mine = ([k, x]) => x.from === kind && fieldOf(kind, k) && (!fieldOf(kind, k).per || tailOf(k) === tailOf(key));
  return Object.entries(p.docs?.values ?? {})
    .filter(mine)
    .map(([k, x]) => ({ k: base(k), v: x.v }));
}

// Remember one value and write it at its homes. sure: the person said it is right.
function save(p, kind, values, key, st) {
  const x = place(p, kind, values).find(y => y.k === key);
  if (!x) return;
  p.docs ??= { values: {}, seen: [] };
  p.docs.values[x.k] = { v: x.v, from: kind, sure: st === 'exact' };
  if (!p.docs.seen.includes(kind)) p.docs.seen.push(kind);
  for (const home of x.homes) write(p, home, st);
}

// Write the values take() said to use. Each one is Close until the person confirms it. A value that was already
// confirmed and has not changed stays confirmed.
/** @param {Plan} p */
export function keep(p, kind, put) {
  const values = put.map(x => ({ k: base(x.k), v: x.v }));
  for (const x of put) {
    const was = p.docs?.values?.[x.k];
    // The same value from a second document changes nothing: the first source and its Yes stay.
    if (!was || differs(x.kind, was.v, x.v)) save(p, kind, values, x.k, 'close');
  }
}

// The person looked at one value. answer: true (it is right), or the value it should be. from: the kind of document
// the value is from, when the person picked one of two that disagree ('you' for their own number).
/** @param {Plan} p */
export function confirm(p, k, answer, from = null) {
  const was = p.docs?.values?.[k],
    kind = from && from !== 'you' ? from : (was?.from ?? null),
    v = answer === true ? was?.v : answer;
  if (v == null || !kind || kind === 'you') {
    // Their own number won: the plan already holds it. Only remember that this field is settled.
    if (v != null) (p.docs ??= { values: {}, seen: [] }).values[k] = { v, from: 'you', sure: true };
    return;
  }
  const values = groupOf(p, kind, k).filter(x => x.k !== base(k));
  save(p, kind, [...values, { k: base(k), v }], k, 'exact');
}

// A value the person entered from the paper by taps. values: everything entered on that card so far ([{ k, v }],
// with the last 4 and the kind of account when given). st: 'guess', 'close' or 'exact'.
/** @param {Plan} p */
export function enter(p, kind, values, k, st) {
  const key = place(p, kind, values).find(x => base(x.k) === k)?.k;
  if (key) save(p, kind, values, key, st);
}

// Forget one value a document gave. The plan keeps its number; it is only no longer marked as from a document.
/** @param {Plan} p */
export function forget(p, k) {
  delete p.docs?.values?.[k];
}

// Does the plan already hold this field, from the questions or the lists?
function inPlan(p, f) {
  const home = [].concat(f.home ?? [])[0];
  if (!home) return false;
  const [part, group, field] = home.split('.');
  if (part !== 'debts' && part !== 'accounts')
    return (
      held(
        p,
        homeOf(home, null, () => null, null)
      ).v != null
    );
  const real = x => typeof x[field] === 'number' && !(field === 'bal' && x.rough) && !guess(x.st?.[field] ?? 'close');
  return live(p[part]).some(x => GROUPS[group].includes(x.kind) && real(x));
}
// A field of a list is not needed when the person finished that list and has no such line (no card, no loan).
function notMine(p, f) {
  const [part, group] = String([].concat(f.home ?? [])[0] ?? '').split('.');
  if (part !== 'debts' && part !== 'accounts') return false;
  return p.a?.[`${part}_done`] === true && !live(p[part]).some(x => GROUPS[group].includes(x.kind));
}

// One list over every field of every card. got: [{ k, label, from }] (from: the kind of document, or 'answers'
// when the plan already held it). need: [{ k, label, doc }] (doc: the card that gives it).
/** @param {Plan} p */
export function checklist(p) {
  const got = [],
    need = [],
    seen = new Set(),
    values = Object.entries(p.docs?.values ?? {});
  for (const d of DOCS)
    for (const f of d.fields) {
      if (f.quiet || seen.has(f.k)) continue;
      seen.add(f.k);
      const mine = values.find(([k]) => base(k) === f.k);
      if (mine) got.push({ k: f.k, label: f.label, from: mine[1].from });
      else if (inPlan(p, f)) got.push({ k: f.k, label: f.label, from: 'answers' });
      else if (!f.opt && !notMine(p, f)) need.push({ k: f.k, label: f.label, doc: d.id });
    }
  return { got, need };
}

// A value in words: dollars and cents, a percent, or the name of a pick.
export function show(kind, key, v) {
  const f =
    fieldOf(kind, key) ??
    Object.values(FIELDS)
      .flat()
      .find(x => x.k === base(key));
  if (v == null) return '';
  if (f?.kind === 'money') return cents(v);
  if (f?.kind === 'percent') return pct(v, 2).replace(/\.?0+%$/, '%');
  if (f?.kind === 'pick') return f.picks.find(o => o[0] === v)?.[1] ?? String(v);
  return String(v);
}

// The values a card has in the plan, for its list: [{ k, label, kind (of field), from, v, sure, kept, quiet }].
/** @param {Plan} p */
export function valuesOf(p, card) {
  return Object.entries(p.docs?.values ?? {})
    .map(([k, x]) => ({ k, x, f: card.fields.find(y => y.k === base(k)) }))
    .filter(y => y.f && (card.kinds.includes(y.x.from) || y.x.from === 'you'))
    .map(({ k, x, f }) => ({
      k,
      label: f.label,
      kind: f.kind,
      picks: f.picks ?? null,
      from: x.from,
      v: x.v,
      sure: !!x.sure,
      kept: !f.home && !f.quiet,
      quiet: !!f.quiet,
    }));
}
