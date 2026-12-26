// SPDX-License-Identifier: AGPL-3.0-only
// Decks: cards that come from data/decks.json (gates, life events, fire drills, checks, exercises, credits). This
// file fills a deck in from the plan: which cards show, the words with the person's own numbers in them, what is
// ticked, and each typical number (grey until the person's real one replaces it). Pure, except tick and quote.
import { holds } from '../flow.js?v=54e725ae';
import { said } from './audit.js?v=54e725ae';
import { RULES } from './rules.js?v=54e725ae';
import { val, spending, takeHome, usableCash, netWorth, leftOver, minimums } from './picture.js?v=54e725ae';
import { retirement } from './retire.js?v=54e725ae';
import { trueWage } from './joy.js?v=54e725ae';
import { money, pct, num, UNKNOWN } from './fmt.js?v=54e725ae';
import { totals } from './waits.js?v=54e725ae';
import { CALCS, familyHelp } from './depth.js?v=54e725ae';
import { learnsToSpend } from './spendlearn.js?v=54e725ae';
import { rmdAge } from './taxrules.js?v=54e725ae';
/** @typedef {import('../types.js').Plan} Plan */

const SHOW = { money, pct: v => pct(v, 2), n: v => num(v, 1) };

// The person's own numbers, by name, for the words of a card: "{cash}" in a card's text becomes "$4,200".
/** @param {Plan} p */
export function numbers(p) {
  const out = spending(p).v,
    cash = usableCash(p),
    needs = ['spend_home', 'spend_food', 'spend_move'].reduce((s, k) => s + (val(p, k) ?? 0), 0),
    help = familyHelp(p).counted ?? 0;
  return {
    left: money(leftOver(p).v),
    takehome: money(takeHome(p).v),
    spending: money(out),
    needs: money(needs),
    cash: money(cash),
    months: out && cash != null ? num(cash / out) : UNKNOWN,
    withhelp: out && cash != null ? num((cash + help) / out) : UNKNOWN,
    help: money(help),
    networth: money(netWorth(p).v),
    owed: totals(p).owe,
    minimums: money(minimums(p).v),
    wage: money(trueWage(p)?.real),
    fi: money(retirement(p).fi),
    fisay: retirement(p).fiSay ?? '',
    age: String(val(p, 'age') ?? UNKNOWN),
    rmdage: val(p, 'age') == null ? UNKNOWN : String(rmdAge(new Date().getFullYear() - val(p, 'age'))),
    stop: String(val(p, 'retire_age') ?? RULES.retireAge),
  };
}

// A deck marked "only": "nearStop" (Learning to spend) shows within five years of work stopping, and after.
/** @param {Plan} p */
export const shown = (p, d) => d.only !== 'nearStop' || learnsToSpend(p);

// One typical number of a card. A profile rule can move it (a[0]: when, a[1]: by how much, a[2]: why); the
// person's own number (a real quote, kept in p.quotes) replaces it.
const typical = (p, key, x) => {
  const id = x.key ?? `${key}.${x.k}`,
    own = p.quotes?.[id],
    // A number the plan already holds (x.own: an answer, less another) comes before a typical one.
    told = val(p, x.own?.[0]) != null ? val(p, x.own[0]) - (val(p, x.own[1]) ?? 0) : null,
    moved = (x.adj ?? []).filter(a => holds(a[0], p)),
    v = own ?? told ?? x.v + moved.reduce((s, a) => s + a[1], 0);
  return {
    ...x,
    key: id,
    v,
    show: SHOW[x.f ?? 'money'](v),
    assumed: own == null && told == null,
    note:
      own != null || told != null
        ? `${own != null ? 'Your own number' : x.ownNote}.`
        : [x.date ? `Typical, as of ${x.date}` : 'A typical number', x.source, ...moved.map(a => a[2])]
            .filter(Boolean)
            .join('. ') + '.',
  };
};

// A deck, filled in. Cards of kind "check" can be ticked (or tick themselves when the plan shows it: auto). A card
// with "calc" gets its numbers from depth.js: they fill its rows, its math, and the sentence for its state.
/** @param {Plan} p */
export function deck(p, d, data, now = new Date(), all = null) {
  const n = numbers(p);
  const cards = d.cards
    .filter(c => holds(c.if, p))
    .map(c => {
      const key = `${d.id}.${c.id}`,
        q = c.q ? data.questions.find(x => x.id === c.q) : null,
        answer = q ? p.a?.[c.q] : null,
        calc = c.calc ? CALCS[c.calc](p, now, all) : null,
        t = { ...n, ...calc },
        fill = s => (s ?? '').replace(/\{(\w+)\}/g, (_, k) => t[k] ?? UNKNOWN),
        own = calc?.state === 'none' ? [] : (c.rows ?? []).filter(r => !r[2] || t[r[2]] != null);
      return {
        ...c,
        key,
        title: q ? (q.short ?? q.ask) : fill(c.title),
        text: q
          ? answer == null
            ? 'Not answered yet.'
            : `You said: ${said(q, answer)}.`
          : fill(calc ? c.lines?.[calc.state] : c.text),
        how: calc?.state === 'none' ? '' : fill(c.how),
        rows: [...own.map(r => [fill(r[0]), fill(r[1])]), ...(calc?.rows ?? [])],
        to: q ? `q/${c.q}?from=plan` : c.to,
        done: c.kind === 'check' ? !!p.ticks?.[key] || (c.auto ? holds(c.auto, p) : false) : null,
        nums: [...(c.nums ?? []), ...(calc?.nums ?? [])].map(x => typical(p, key, x)),
      };
    });
  const checks = cards.filter(c => c.kind === 'check');
  return { ...d, cards, of: checks.length, done: checks.filter(c => c.done).length };
}

// A life event as a change the forecast can count (EFFECTS.event in sims.js), from the card's numbers.
export const eventOf = (card, start) => ({
  id: `s${Date.now().toString(36)}`,
  sim: 'event',
  title: card.title,
  x: Object.fromEntries(card.nums.map(n => [n.k, n.v])),
  start,
});

// Tick a card, or take the tick off.
/** @param {Plan} p */
export function tick(p, key, now = new Date()) {
  if ((p.ticks ??= {})[key]) delete p.ticks[key];
  else p.ticks[key] = now.toISOString().slice(0, 10);
}
// A real number in place of a typical one. An empty one brings the typical number back.
/** @param {Plan} p */
export function quote(p, key, v) {
  if (v == null || Number.isNaN(v)) delete (p.quotes ??= {})[key];
  else (p.quotes ??= {})[key] = v;
}
