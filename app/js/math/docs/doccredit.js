// SPDX-License-Identifier: AGPL-3.0-only
// A credit report as a document that can be read: every debt in the person's name as one row (who it is with, what
// kind it is, the balance, the limit, the payment).
//   readCredit   the printed lines of the report (scrubbed, as docread.js gives them) to rows
//   matchCredit  each row to the debt of the plan it most likely is, or 'new'. Changes nothing.
//   takeCredit   the person said Yes to one row: only then is it written, as Close (a report lags a statement)
// The three bureaus print the same things under different labels, so the reader goes by label, not by place on the
// page. A report it cannot make rows of gives none, and the screen offers the same rows as taps. Pure.
import { DEBT_KINDS, GONE } from '../core/rules.js?v=fdb502f6';
import { num } from './docpaper.js?v=fdb502f6';

/** @typedef {import('../../types.js').Plan} Plan */

const AMOUNT = String.raw`[^\d$]{0,12}\$?\s?(\d[\d,]*(?:\.\d{2})?)`,
  label = words => new RegExp(String.raw`(?:^|[^a-z])(?:${words})\b${AMOUNT}`, 'i'),
  // "High balance" and "original balance" are not what is owed today.
  BAL = label('(?:current |reported |account )?balance'),
  NOT_BAL = /(?:high(?:est)?|original|past due|balloon)\s+balance/i,
  LIMIT = label('credit limit|credit line|high credit'),
  PAY = label('monthly payment|scheduled payment(?: amount)?|payment amount'),
  NAME = /^(?:account name|creditor(?: name)?|company(?: name)?|subscriber(?: name)?)\s*[:-]?\s*(\S.*)$/i,
  // A line of capital letters with no amount on it: how a report prints the lender above its account.
  CAPS = /^[A-Z][A-Z0-9 &'./-]{2,39}$/,
  NOT_NAME = /^(?:ACCOUNT|BALANCE|STATUS|PAYMENT|CREDIT|DATE|TERMS|TYPE|PAGE|OPEN|CLOSED|OK|CURRENT|ND|NR)\b/,
  KINDS = /** @type {[string, RegExp][]} */ ([
    ['mortgage', /mortgage|real estate|home loan|home equity/i],
    ['student', /student|education/i],
    ['car', /auto|vehicle|car loan/i],
    ['card', /credit card|revolving|charge account|flexible spending/i],
    ['personal', /installment|personal|unsecured|line of credit/i],
  ]);
const title = s => s.toLowerCase().replace(/\b[a-z]/g, c => c.toUpperCase());

/** @param {string[]} lines */
export function readCredit(lines) {
  const rows = [];
  let cur = /** @type {any} */ (null);
  const close = () => {
    if (cur && typeof cur.bal === 'number') rows.push({ kind: 'other', ...cur });
    cur = null;
  };
  for (const raw of lines ?? []) {
    // "SYNCB/AMAZON #6045": the account number after the name is not part of it.
    const line = String(raw).trim(),
      bare = line.replace(/\s*#.*$/, ''),
      named = NAME.exec(line)?.[1] ?? (CAPS.test(bare) && !NOT_NAME.test(bare) ? bare : null);
    if (named) {
      // A line of capitals with no number under it (the person's own name, a heading) was not an account: the name
      // nearest the numbers is the lender.
      close();
      cur = { creditor: title(named.replace(/\s*#.*$/, '').trim()) };
      continue;
    }
    if (!cur) continue;
    const kind = KINDS.find(([, re]) => re.test(line))?.[0];
    if (kind && !cur.kind && /type|loan|account/i.test(line)) cur.kind = kind;
    const take = (key, re) => {
      const m = re.exec(line);
      if (m && cur[key] == null) cur[key] = num(m[1]);
    };
    if (!NOT_BAL.test(line)) take('bal', BAL);
    take('limit', LIMIT);
    take('pay', PAY);
  }
  close();
  return rows;
}

const live = p => (p.debts ?? []).filter(x => !GONE.includes(x.status) && !x.rough && !x.biz),
  plain = s =>
    String(s ?? '')
      .toLowerCase()
      .replace(/[^a-z0-9]/g, ''),
  // The same lender: one name holds the other's first word ("Chase" and "JPMCB Chase Card").
  sameName = (a, b) => !!plain(a) && !!plain(b) && (plain(a).includes(plain(b)) || plain(b).includes(plain(a))),
  fits = (row, x) => x.kind === row.kind || (row.kind === 'personal' && x.kind === 'other') || row.kind === 'other';

// Each row with the line it most likely is: the same lender, else a balance within 15%, else the only line of its
// kind with no balance yet, else a new one. No line is matched twice.
/** @param {Plan} p */
export function matchCredit(p, rows) {
  const taken = new Set();
  return rows.map(row => {
    const free = live(p).filter(x => fits(row, x) && !taken.has(x.id)),
      near = x => typeof x.bal === 'number' && Math.abs(x.bal - row.bal) <= 0.15 * Math.max(row.bal, 1),
      blank = free.filter(x => typeof x.bal !== 'number'),
      hit =
        free.find(x => sameName(x.inst ?? x.name, row.creditor)) ??
        free.find(near) ??
        (blank.length === 1 ? blank[0] : null);
    if (hit) taken.add(hit.id);
    return { ...row, to: hit?.id ?? 'new' };
  });
}

let made = 0;
// Write one row the person said Yes to, on the line they picked (to: its id, or 'new'). Gives the id of the line.
/** @param {Plan} p */
export function takeCredit(p, row, to) {
  let x = to === 'new' ? null : (p.debts ?? []).find(y => y.id === to);
  if (!x) {
    const kind = DEBT_KINDS[row.kind] ? row.kind : 'other';
    x = { id: `${kind}${Date.now().toString(36)}c${made++}`, kind, st: {} };
    p.debts = [...(p.debts ?? []), x];
  }
  const put = (k, v) => {
    if (typeof v !== 'number') return;
    x[k] = v;
    x.st = { ...(x.st ?? {}), [k]: 'close' };
  };
  put('bal', row.bal);
  if (x.kind === 'card') put('limit', row.limit);
  if (row.pay > 0) put('min', row.pay);
  if (!x.inst && row.creditor) x.inst = row.creditor;
  return x.id;
}
