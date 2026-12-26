// SPDX-License-Identifier: AGPL-3.0-only
// Bring your documents: what happens to a value once a document gave it (the reading is docread.js).
//   place      where each value goes in the plan (its homes), without changing anything
//   take       sorts the values into "put" (use it) and "clash" (two documents disagree: ask), changing nothing
//   keep       writes the put values: Close, until the person says they are right
//   confirm    the person tapped Yes, changed the number, or picked one of two: it is Exact now
//   enter      a value typed or tapped from the paper, with how sure it is (Guess, Close, Exact)
//   whichLine  a statement and a list that already has lines: which card (loan, account) is this? Asked first.
// The plan keeps p.docs = { values: { k: { v, from, sure, line } }, seen: [kinds] }: numbers and short picks only
// (line: the id of the card, loan or account the person said it belongs to). Never the file, never its name, never
// a line of its text.
// A value from a document replaces an empty field, a guess and a typed "close" number. Pure.
import { FIELDS, GROUPS, base, fieldOf } from './doclist.js?v=b047a86d';
import { ACCOUNT_KINDS, DEBT_KINDS, GONE, PAYS_A_MONTH } from '../core/rules.js?v=b047a86d';
import { PAY } from '../core/payref.js?v=b047a86d';
import { cents } from '../core/fmt.js?v=b047a86d';

/** @typedef {import('../../types.js').Plan} Plan */

const PERIODS = PAY.periods;
// Two amounts are the same when they are within a dollar; two rates within a twentieth of a point.
const NEAR = { money: 1, percent: 0.0005 };
const differs = (kind, a, b) => (NEAR[kind] && typeof a === 'number' ? Math.abs(a - b) > NEAR[kind] : a !== b);
const at = (o, path) => path.split('.').reduce((x, k) => x?.[k], o);
export const live = list => (list ?? []).filter(x => !GONE.includes(x.status) && !x.biz);
export const guess = st => !st || st === 'guess' || st === 'rough';

// One home, from its short form in doclist.js. With the line of a list it names the kind of line and its last 4.
// to: the line the person picked for this statement (its id), or 'new'.
export function homeOf(text, v, pick, acct, to = null) {
  const [part, ...rest] = text.split('.');
  if (part !== 'debts' && part !== 'accounts') return { part, path: rest.join('.'), v };
  const picked = { card: 'card', loan: pick('loan_kind'), bank: pick('bank_kind'), invest: pick('inv_type') }[rest[0]];
  return { part, path: rest[1], v, kind: picked ?? GROUPS[rest[0]].at(-1), acct, line: to };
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
export function place(p, kind, values, to = null) {
  const pick = k => values.find(x => x.k === k)?.v,
    acct = values.find(x => fieldOf(kind, x.k)?.kind === 'last4')?.v ?? null,
    key = f => (f.per && acct ? `${f.k}:${acct}` : f.k),
    fields = values.map(x => fieldOf(kind, x.k)).filter(Boolean),
    // The line the person picked now, else the one they picked when this account's statement was read before.
    line = to ?? fields.map(f => f.per && p.docs?.values?.[key(f)]?.line).find(Boolean) ?? null;
  return values
    .filter(x => fieldOf(kind, x.k))
    .map(x => {
      const f = fieldOf(kind, x.k),
        homes = [].concat(f.home ?? []).map(t => homeOf(t, x.v, pick, acct, line));
      return {
        k: key(f),
        label: f.label,
        kind: f.kind,
        v: x.v,
        homes: [...homes, ...follows(p, f.k, pick)],
        kept: !homes.length && !f.quiet,
        quiet: !!f.quiet,
      };
    });
}

// The line of a list a home means: the one the person picked, else the one with these last 4 in its name, else the
// only line of that kind that carries no number of its own (whichLine asks before it comes to that).
function lineOf(p, home) {
  if (home.line === 'new') return null;
  const picked = home.line && live(p[home.part]).find(x => x.id === home.line);
  if (picked) return picked;
  const mine = live(p[home.part]).filter(x => x.kind === home.kind);
  if (home.acct) {
    const named = mine.find(x => String(x.name ?? '').includes(home.acct));
    if (named) return named;
  }
  const plain = mine.filter(x => !/\d{4}/.test(String(x.name ?? '')));
  return plain.length === 1 ? plain[0] : null;
}

// What the plan holds at a home today, and how sure it is.
export function held(p, home) {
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
// Write one value at its home, with how sure it is. A line that is not on the list yet is added to it. Gives back
// the id of the line of a list it wrote on.
function write(p, home, st) {
  if (home.soft && held(p, home).v != null && held(p, home).st === 'exact') return null;
  if (home.part === 'a') {
    p.a[home.path] = home.v;
    (p.st ??= {})[home.path] = st;
    return null;
  }
  if (home.part === 'pay' || home.part === 'taxx') {
    const part = (p[home.part] ??= {}),
      keys = home.path.split('.'),
      last = keys.pop();
    keys.reduce((x, k) => (x[k] ??= {}), part)[last] = home.v;
    part.st = { ...(part.st ?? {}), [home.path]: st };
    return null;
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
  return line.id;
}

// A statement belongs to one line of a list (a card, a loan, an account). The plan has such lines and none carries
// the statement's last 4: the person says which one it is, or that it is a new one, before a number is written.
// Gives null when there is nothing to ask (the list is empty, the last 4 match, or the person said so before), else
// { ask, fresh, about, lines: [{ id, name, has }] } with the line whose balance is nearest first.
const LISTS = {
    card: ['debts', 'card'],
    loan: ['debts', 'loan'],
    bank: ['accounts', 'bank'],
    invest: ['accounts', 'invest'],
  },
  WORD = { card: 'card', loan: 'loan', bank: 'account', invest: 'account' };
/** @param {Plan} p */
export function whichLine(p, kind, values) {
  const [part, group] = LISTS[kind] ?? [],
    mine = part ? place(p, kind, values).filter(x => x.homes.some(home => home.part === part)) : [];
  // Nothing of this paper belongs to a list. The tap fields ask before a number is entered: values is empty then.
  if (!part || (values.some(x => !fieldOf(kind, x.k)?.quiet) && !mine.length)) return null;
  const acct = values.find(x => fieldOf(kind, x.k)?.kind === 'last4')?.v ?? null,
    lines = live(p[part]).filter(x => GROUPS[group].includes(x.kind)),
    said = mine.map(x => p.docs?.values?.[x.k]).find(x => x?.from === kind && lines.some(l => l.id === x.line));
  if (!lines.length || said || (acct && lines.some(x => String(x.name ?? '').includes(acct)))) return null;
  const bal = mine.find(x => x.homes[0].path === 'bal')?.v,
    far = x => (typeof bal === 'number' && typeof x.bal === 'number' ? Math.abs(x.bal - bal) : Infinity),
    names = part === 'debts' ? DEBT_KINDS : ACCOUNT_KINDS;
  return {
    ask: `Which ${WORD[kind]} is this?`,
    fresh: `A new ${WORD[kind]}`,
    // What the paper says about itself: "ending 4407, $7,400.00".
    about: [acct ? `ending ${acct}` : '', typeof bal === 'number' ? cents(bal) : ''].filter(Boolean).join(', '),
    lines: [...lines]
      .sort((a, b) => far(a) - far(b))
      .map(x => ({ id: x.id, name: x.name || names[x.kind].name, has: typeof x.bal === 'number' ? cents(x.bal) : '' })),
  };
}
// The line the person picked, as its id. 'new': the line is added to the list here, once, for all of the values.
function lineFor(p, kind, values, to) {
  if (to !== 'new') return to;
  const home = place(p, kind, values, to)
    .flatMap(x => x.homes)
    .find(x => x.part === 'debts' || x.part === 'accounts');
  if (!home) return null;
  const line = { id: `${home.kind}${Date.now().toString(36)}d${made++}`, kind: home.kind, st: {} };
  p[home.part] = [...(p[home.part] ?? []), line];
  return line.id;
}

// Sort the values of a document just read. Changes nothing. Gives back:
//   put    the values to use: [{ k, label, kind, v, kept, quiet }]
//   clash  the values where two sources disagree: [{ k, label, kind, a: { v, from }, b: { v, from } }]. a is what
//          the plan has (from another document, or 'you' for a number the person marked exact), b is this document.
// to: the line of a list the person picked for this statement (whichLine), or 'new'.
/** @param {Plan} p */
export function take(p, kind, values, to = null) {
  const put = [],
    clash = [];
  for (const x of place(p, kind, values, to)) {
    // A value kept for another line (two statements with no last 4, for two cards) is not this one's "before".
    const was = p.docs?.values?.[x.k],
      had = was && !(to && was.line && was.line !== to) ? was : null,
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

// Remember one value and write it at its homes. sure: the person said it is right. to: the line it belongs to.
// from: 'you' when the person typed the number over the one that was read.
function save(p, kind, values, key, st, to = null, from = kind) {
  const x = place(p, kind, values, to).find(y => y.k === key);
  if (!x) return;
  p.docs ??= { values: {}, seen: [] };
  if (!p.docs.seen.includes(kind)) p.docs.seen.push(kind);
  const line = x.homes.map(home => write(p, home, st)).find(Boolean) ?? to;
  p.docs.values[x.k] = { v: x.v, from, sure: st === 'exact', ...(line ? { line } : {}) };
}

// Write the values take() said to use. Each one is Close until the person confirms it. A value that was already
// confirmed and has not changed stays confirmed.
/** @param {Plan} p */
export function keep(p, kind, put, to = null) {
  const values = put.map(x => ({ k: base(x.k), v: x.v })),
    line = lineFor(p, kind, values, to);
  for (const x of put) {
    const was = p.docs?.values?.[x.k];
    // The same value from a second document changes nothing: the first source and its Yes stay.
    if (!was || differs(x.kind, was.v, x.v) || (line && was.line !== line)) save(p, kind, values, x.k, 'close', line);
  }
}

// The person looked at one value. answer: true (it is right), or the value it should be. from: the kind of document
// the value is from, when the person picked one of two that disagree ('you' for their own number). A number typed
// over the one that was read is the person's own from then on, and is written like any other.
/** @param {Plan} p */
export function confirm(p, k, answer, from = null) {
  const was = p.docs?.values?.[k],
    typed = answer !== true && from == null,
    paper = was?.from === 'you' && typed ? Object.keys(FIELDS).find(kind => fieldOf(kind, k)) : was?.from,
    kind = from && from !== 'you' ? from : (paper ?? null),
    v = answer === true ? was?.v : answer;
  if (v == null || !kind || kind === 'you') {
    // Their own number won: the plan already holds it. Only remember that this field is settled.
    if (v != null)
      (p.docs ??= { values: {}, seen: [] }).values[k] = {
        v,
        from: 'you',
        sure: true,
        ...(was?.line ? { line: was.line } : {}),
      };
    return;
  }
  const values = groupOf(p, kind, k).filter(x => x.k !== base(k));
  save(p, kind, [...values, { k: base(k), v }], k, 'exact', was?.line ?? null, typed ? 'you' : kind);
}

// A value the person entered from the paper by taps. values: everything entered on that card so far ([{ k, v }],
// with the last 4 and the kind of account when given). st: 'guess', 'close' or 'exact'.
// to: the line of a list the person tapped for this paper, or 'new'. Gives back the id of that line, so the next
// value entered from the same paper lands on it.
/** @param {Plan} p */
export function enter(p, kind, values, k, st, to = null) {
  const key = place(p, kind, values).find(x => base(x.k) === k)?.k,
    line = key ? lineFor(p, kind, values, to) : null;
  if (key) save(p, kind, values, key, st, line);
  return p.docs?.values?.[key]?.line ?? line;
}

// What a paper of this kind can show and the plan does not hold from a document yet. acct: the last 4 the values
// are kept under. line: the card, loan or account the person is entering (a number kept for another one does not
// count). Gives { need, more, all }: need is what a paper of this kind usually shows, more what not every paper prints.
/** @param {Plan} p */
export function openFields(p, kind, acct = null, line = null) {
  const kept = f => p.docs?.values?.[f.per && acct ? `${f.k}:${acct}` : f.k],
    mine = f => kept(f) && !(f.per && line && kept(f).line !== line),
    all = (FIELDS[kind] ?? []).filter(f => !f.quiet && !mine(f));
  return { need: all.filter(f => !f.opt), more: all.filter(f => f.opt), all };
}

// Forget one value a document gave. The plan keeps its number; it is only no longer marked as from a document.
/** @param {Plan} p */
export function forget(p, k) {
  delete p.docs?.values?.[k];
}
