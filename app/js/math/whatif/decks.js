// SPDX-License-Identifier: AGPL-3.0-only
// Decks: cards that come from data/decks.json (gates, life events, fire drills, checks, exercises, credits). This
// file fills a deck in from the plan: which cards show, the words with the person's own numbers in them, what is
// ticked, and each typical number (grey until the person's real one replaces it). Pure, except tick and quote.
import { holds } from '../../flow.js?v=3ab1b293';
import { said } from '../today/audit.js?v=3ab1b293';
import { RULES } from '../core/rules.js?v=3ab1b293';
import { val, spending, takeHome, usableCash, netWorth, leftOver, minimums } from '../core/picture.js?v=3ab1b293';
import { retirement } from '../retire/retire.js?v=3ab1b293';
import { trueWage } from '../money/joy.js?v=3ab1b293';
import { money, pct, num, UNKNOWN, localDay } from '../core/fmt.js?v=3ab1b293';
import { totals } from '../core/waits.js?v=3ab1b293';
import { incomeCovers } from '../core/flow.js?v=3ab1b293';
import { CALCS, familyHelp } from '../plan/depth.js?v=3ab1b293';
import { learnsToSpend } from '../retire/spendlearn.js?v=3ab1b293';
import { rmdAge } from '../tax/taxrules.js?v=3ab1b293';
import { timeOff, thisMonth } from '../plan/forecast.js?v=3ab1b293';
/** @typedef {import('../../types.js').Plan} Plan */

const SHOW = { money, pct: v => pct(v, 2), share: v => pct(v), n: v => num(v, 1) };

// The person's own numbers, by name, for the words of a card: "{cash}" in a card's text becomes "$4,200".
/** @param {Plan} p */
export function numbers(p, now = new Date()) {
  const out = spending(p).v,
    cash = usableCash(p),
    needs = ['spend_home', 'spend_food', 'spend_move'].reduce((s, k) => s + (val(p, k) ?? 0), 0),
    help = familyHelp(p).counted ?? 0;
  return {
    left: money(leftOver(thisMonth(p, now)).v),
    takehome: money(takeHome(thisMonth(p, now)).v),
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
    fisay: incomeCovers(p) ? 'what comes in covers what goes out' : (retirement(p).fiSay ?? ''),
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

const SHARES = ['split', 'csp'];
// A deck, filled in. Cards of kind "check" can be ticked (or tick themselves when the plan shows it: auto). A card
// with "calc" gets its numbers from depth.js: they fill its rows, its math, and the sentence for its state.
/** @param {Plan} p */
export function deck(p, d, data, now = new Date(), all = null) {
  const n = numbers(p, now),
    off = timeOff(p, now);
  const cards = d.cards
    .filter(c => holds(c.if, p))
    .map(c => {
      const key = `${d.id}.${c.id}`,
        q = c.q ? data.questions.find(x => x.id === c.q) : null,
        answer = q ? p.a?.[c.q] : null,
        calc = c.calc ? CALCS[c.calc](p, now, all, p.sims?.[key] ?? {}) : null,
        t = { ...n, ...calc },
        fill = s => (s ?? '').replace(/\{(\w+)\}/g, (_, k) => t[k] ?? UNKNOWN),
        own = ['none', 'unsplit'].includes(calc?.state) ? [] : (c.rows ?? []).filter(r => !r[2] || t[r[2]] != null);
      return {
        ...c,
        key,
        title: q ? (q.short ?? q.ask) : fill(c.title),
        text: q
          ? answer == null
            ? 'Not answered yet.'
            : `You said: ${said(q, answer)}.`
          : // Shares of a month's pay stay on the card while a pay is stopped, named for what they are.
            (off && SHARES.includes(c.calc) ? `${off.say}. A month with pay looks like this. ` : '') +
            fill(calc ? c.lines?.[calc.state] : c.text),
        how: calc?.state === 'none' || calc?.bare ? '' : fill(c.how),
        rows: [...own.map(r => [fill(r[0]), fill(r[1])]), ...(calc?.rows ?? [])],
        // A calc can take the card's button away (to: null) or name another place.
        to: q ? `q/${c.q}?from=plan` : calc?.to === undefined ? c.to : calc.to,
        go: calc?.go ?? c.go,
        done: c.kind === 'check' ? !!p.ticks?.[key] || (c.auto ? holds(c.auto, p) : false) : null,
        // Choices to tap on the card (taps) and one-tap things to do (acts): choose() below keeps them.
        taps: calc?.taps ?? [],
        acts: calc?.acts ?? [],
        nums: [...(c.nums ?? []), ...(calc?.nums ?? [])].map(x => typical(p, key, x)),
      };
    });
  const checks = cards.filter(c => c.kind === 'check');
  return { ...d, cards, of: checks.length, done: checks.filter(c => c.done).length };
}

// A life event as a change the forecast can count (EFFECTS.event in sims.js), from the card's numbers. takes: the
// answer this event stands in for ('move_out'), so the forecast counts the move one time (forecast.js lifeChanges).
export const eventOf = (card, start) => ({
  id: `s${Date.now().toString(36)}`,
  sim: 'event',
  ...(card.takes ? { takes: card.takes } : {}),
  title: card.title,
  x: Object.fromEntries(card.nums.map(n => [n.k, n.v])),
  start,
});

// Tick a card, or take the tick off.
/** @param {Plan} p */
export function tick(p, key, now = new Date()) {
  if ((p.ticks ??= {})[key]) delete p.ticks[key];
  else p.ticks[key] = localDay(now);
}
// A real number in place of a typical one. An empty one brings the typical number back.
/** @param {Plan} p */
export function quote(p, key, v) {
  if (v == null || Number.isNaN(v)) delete (p.quotes ??= {})[key];
  else (p.quotes ??= {})[key] = v;
}

// A tap on a card's choices. set names where it is kept: a part of the plan (KEEP), else this card's own last choices.
/** @type {Record<string, (p: Plan, k: string, v: any, now: Date) => void>} */
const KEEP = {
  needs: (p, k, v) => ((p.needs ??= {})[k] = v),
  reflect: (p, k, v, now) => {
    const m = localDay(now).slice(0, 7);
    p.reflect = { ...p.reflect, [m]: { ...p.reflect?.[m], [k]: v } };
  },
  careful: (p, k, v, now) => {
    const day = localDay(now),
      had = p.careful?.days ?? [];
    if (k === 'start') p.careful = { at: day, days: [] };
    else if (k === 'stop') delete p.careful;
    else p.careful = { ...p.careful, days: v ? [...had, day] : had.filter(d => d !== day) };
  },
};
/** @param {Plan} p */
export function choose(p, key, { set = '', k }, v, now = new Date()) {
  if (KEEP[set]) KEEP[set](p, k, v, now);
  else (p.sims ??= {})[key] = { ...p.sims[key], [k]: v };
}
