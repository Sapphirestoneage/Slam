// SPDX-License-Identifier: AGPL-3.0-only
// Coaching (SLAM-LADDER-1, Run 7): the few things the Work with Eli page works out. What coaching could be worth to
// this person (only from what is on file), the one-page brief that goes to the coach before a call, the line about
// founding spots, and the progress card a client may let the coach show. Pure: no DOM, no storage, no network.
import { tagsOf, signalsOf } from '../profile.js';
import { RULES } from '../registry/assumptions.js';
import { ratiosOf, pathOf, NUMBER_NAMES } from './account.js';

const usd = v => `$${Math.round(v).toLocaleString('en-US')}`;

// "X of 10 founding spots left". n comes from the database (site_settings). null when it is not a number in range.
export const spotsLine = (n, total = 10) => (Number.isInteger(n) && n >= 0 && n <= total ? (n === 0 ? 'The founding spots are taken. The call is still free.' : `${n} of ${total} founding spots left`) : null);

// What this could be worth in a first year: bonuses not yet claimed and fees the X-Ray found. An estimate from what is
// on file, never a promise. Returns { ready: false } with too little on file: a take-home number is the least.
// parts: [{ id, name, amount, math }]. The card bonus is left out while a card balance is carried.
export function worthOf(doc) {
  const T = tagsOf(doc), boxes = doc.settings?.start || {}, parts = [];
  if (!T.takeHome && boxes.feexray_fee == null) return { ready: false };
  if (T.takeHome) {
    parts.push({ id: 'bank', name: 'A bank bonus you have not claimed', amount: RULES.worthBankBonus, math: `A typical checking or savings bonus for moving a paycheck or a balance: ${usd(RULES.worthBankBonus)}.` });
    if (!(T['debt:Credit card']?.value > 0)) parts.push({ id: 'card', name: 'A card welcome bonus', amount: RULES.worthCardBonus, math: `A typical welcome bonus on a card with no yearly fee, for spending you already do: ${usd(RULES.worthCardBonus)}. Only for people who pay the card in full.` });
  }
  const inv = boxes.feexray_invested ?? T.invested?.value ?? null, fee = boxes.feexray_fee ?? null;
  if (inv > 0 && fee > 0) parts.push({ id: 'fee', name: 'The advisor fee the X-Ray found', amount: inv * fee, math: `${usd(inv)} invested times a ${Math.round(fee * 10000) / 100}% yearly fee = ${usd(inv * fee)} this year. A flat or hourly fee could replace much of it.` });
  const total = parts.reduce((s, p) => s + p.amount, 0);
  return { ready: parts.length > 0, parts, total, line: `About ${usd(total)} in the first year`, note: 'An estimate from the numbers on this device. Not a promise, and not investment advice.' };
}

// The brief for the coach: one page of plain text. answers: { questionId: optionText }. questions: the page's own list
// ([{ id, q }]). With sendNumbers the plan's numbers, ratios and goals come along; without it only the taps and the
// quiz types do. Kept under the size the database takes.
export function briefOf({ answers = {}, questions = [], doc = null, ref = null, sendNumbers = false, refName = null, now = new Date() } = {}) {
  const lines = [`Free call request, ${now.toISOString().slice(0, 10)}`, refName ? `Came through: ${refName}` : null, '', 'Their answers'];
  for (const q of questions) if (answers[q.id]) lines.push(`- ${q.q} ${answers[q.id]}`);
  if (doc) {
    const S = Object.entries(signalsOf(doc));
    if (S.length) lines.push('', 'Quiz types', ...S.map(([quiz, s]) => `- ${quiz}: ${s.title ?? s.result}`));
    if (sendNumbers && ref && Object.keys(tagsOf(doc)).length) {
      lines.push('', 'Numbers on file', ...Object.entries(tagsOf(doc)).map(([k, t]) => `- ${NUMBER_NAMES[k] ?? k}: ${usd(t.value)} (${t.conf})`));
      const R = ratiosOf(doc, ref, { now }).filter(r => r.value != null);
      if (R.length) lines.push('', 'Ratios', ...R.map(r => `- ${r.name}: ${r.unit === 'pct' ? `${Math.round(r.value * 1000) / 10}%` : r.unit === 'months' ? `${Math.round(r.value * 10) / 10} months` : usd(r.value)}`));
      const P = pathOf(doc, ref, { now });
      lines.push('', 'Path', `- ${P.done} of ${P.of} steps done`, P.current ? `- Goal now: ${P.current.name} (${Math.round(P.current.progress * 100)}%)` : '- No open goal');
      const block = doc.settings?.site?.block; if (block && block.kind !== 'none') lines.push(`- In the way: ${{ how: 'not sure how', fear: 'it scares them', people: 'someone else is involved' }[block.kind] ?? block.kind}`);
    }
  }
  return lines.filter(l => l != null).join('\n').slice(0, 5900);
}

// Proof, with consent. first and now: two snapshots (js/math/account.js snapshotOf). consent: { name, numbers }.
// The card says what moved: debt paid and months of cushion gained. Amounts show only with consent.numbers; with no
// consent at all there is no card.
export function progressCardOf(first, now, consent = {}) {
  if (!first || !now || !consent.ok) return null;
  const paid = first.debt != null && now.debt != null ? first.debt - now.debt : null, gained = first.cushion != null && now.cushion != null ? now.cushion - first.cushion : null;
  const lines = [];
  if (paid > 0) lines.push(consent.numbers ? `${usd(paid)} of debt paid off` : 'Debt paid down');
  if (gained >= 0.1) lines.push(consent.numbers ? `${Math.round(gained * 10) / 10} more months of cushion` : 'A bigger cushion');
  if (now.steps > first.steps) lines.push(`${now.steps - first.steps} ${now.steps - first.steps === 1 ? 'step' : 'steps'} of the path done`);
  return lines.length ? { title: consent.name ? `${consent.name}'s progress` : 'A client\'s progress', lines, since: first.at.slice(0, 10) } : null;
}
