// SPDX-License-Identifier: AGPL-3.0-only
// The start pages (Plan, See, One page, the side card) for someone who has stopped work: how long the money lasts, in
// the Lifetime plan's own words and numbers, in place of a date work becomes optional. It shows what
// js/lifetime/retiree.js returns and works out nothing.
import { h } from '../ui/dom.js';
import { fmt as fmt0 } from '../math/result.js';
import { LC_MARKET } from '../math/lifechange.js';
import { yearRows } from '../lifetime/retiree.js';
import { guessNote } from './life-ui.js';
import { lifeChart, flowChart } from './charts-ui.js';

const fmt = { ...fmt0, pct: v => fmt0.pct(v).replace(/\.0%$/, '%') };
const money = v => fmt.money(Math.round(v));
export const lastsWords = V => (V.ok ? `to age ${V.last}` : `until age ${V.short}`);
const historyLine = (V, first) => (V.success == null ? null : `Run through every stretch of market history since ${first}, it held in ${fmt.pct(V.success)} of them.`);
// 62 or older with no pay on file, and nothing said about work: this counts them as retired, so it says so each time.
const ASSUMED = 'No pay from work is on file, so this counts you as retired.';
const assumedLine = V => (V.assumed ? h('div.st-small', { style: { margin: '6px 0 8px' } }, `${ASSUMED} If you still work, put in your pay.`) : null);
const stillWorking = (V, { go, btn }) => (V.assumed ? h('div.st-row', {}, h('span.st-small', {}, `${ASSUMED} Still working?`), btn('Put in your pay', () => go('numbers', { q: 'income' }), 'slim')) : null);
export const yearTable = V => h('div.st-rows', {}, yearRows(V).map(r => h(`div.st-srow.${r.kind}`, {}, h('span', {}, r.label), h('span.v', {}, r.value))));

// The side card on Your numbers.
export const sideRows = (V, pl) => [
  h('div.st-soft.st-small', {}, 'Your money lasts'), h('div.st-big', {}, lastsWords(V)),
  { rows: [['Debt free', pl.words.debtFree ?? 'Not yet known'], ['Emergency cash', pl.words.efMonths ?? 'Not yet known'], ['From savings', `${money(V.month.savings)} a month`]] },
  assumedLine(V),
];

// The cards of Plan: the same names as for someone who works (js/mirror.js order), other words.
export function planCards(V, { L, pl, hist, go, btn, tag, tile, runway, netWorth, credit, flash }) {
  const M = V.month, s = V.step;
  return {
    hero: h('div.st-card.hero', {}, h('div.st-eyebrow', {}, 'Your plan'), h('div.st-soft', {}, `From today, at ${V.age}, ${LC_MARKET}, your money`),
      h('div.st-big', {}, V.ok ? `lasts to age ${V.last}` : `runs short at ${V.short}`), guessNote(L, { go, btn }),
      V.ok && V.until.partnerAge ? h('p', {}, `Your partner is ${V.until.partnerAge} then.`) : null,
      historyLine(V, hist.first) ? h('p', {}, historyLine(V, hist.first)) : null, stillWorking(V, { go, btn }),
      h('div.st-row', {}, tag, btn('See it year by year', () => go('life'), 'slim primary'))),
    step: h(`div.st-card${flash === 'next' ? '.flash' : ''}`, {}, h('div.st-eyebrow', {}, 'Your next step'), h('h1', {}, s.name), h('p', {}, s.why),
      s.left > 0 ? h('dl.st-kv', { style: { maxWidth: '420px' } }, h('dt', {}, 'Left to go'), h('dd', {}, money(s.left)), s.date ? [h('dt', {}, 'Done by about'), h('dd', {}, s.date)] : null) : null,
      s.act ? h('div.st-do', {}, h('div.st-eyebrow', {}, s.id === 'done' ? 'Once a year' : 'Do this week'), h('div', {}, s.act)) : null, credit('foo'),
      pl.steps.length ? h('details.st-fold', { style: { marginTop: '10px' } }, h('summary', {}, 'See the whole order'),
        h('ol.st-list', {}, pl.steps.map((x, i) => h(`li${x.status === 'Done' ? '.done' : x.status === 'You are here' ? '.here' : ''}`, {}, h('span.dot', {}, x.status === 'Done' ? '✓' : i + 1), h('span', {}, x.name), h('span.when', {}, x.status))))) : null),
    tiles: h('div.st-tiles', {}, tile('Social Security a month', { value: M.benefit > 0.5 ? money(M.benefit) : 'Not started' }), tile('From your savings a month', { value: money(M.savings) }), tile('How long your cash lasts', runway), tile('Net worth', netWorth)),
    safe: h('div.st-card.hero', {}, h('div.st-eyebrow', {}, 'If something goes sideways'), h('div.st-soft', {}, 'Your cash covers'), h('div.st-big', {}, runway?.value ?? 'Needs an answer'),
      h('p', {}, 'That is how long you could pay for everything from cash alone, with no need to sell investments in a poor market.'), h('div.st-row', {}, btn('Practice it', () => go('drills'), 'primary'), btn('Test my plan against history', () => go('life', { flash: 'stress' })))),
    enjoy: h('div.st-card.hero', {}, h('div.st-eyebrow', {}, 'Yours to enjoy'), h('div.st-soft', {}, 'What this plan spends each month'), h('div.st-big', {}, money(M.spend)),
      h('p', {}, V.ok ? `${LC_MARKET[0].toUpperCase()}${LC_MARKET.slice(1)}, that lasts to age ${V.last}. See what you love spending on and what you only put up with.` : `${LC_MARKET[0].toUpperCase()}${LC_MARKET.slice(1)}, that lasts until ${V.short}. See what you love spending on, and what could go.`),
      h('div.st-row', {}, btn('What do I love spending on?', () => go('tune', { flash: 'values' }), 'primary'))),
  };
}

// The two pictures of See that are about this person: how long the money lasts, and what pays for a month.
export function lastsPicture(V, { L, hist, go, btn, views }) {
  const table = () => h('div.st-rows', {}, h('div.st-srow3.head', {}, h('span', {}, 'Age'), h('span', {}, 'Spent'), h('span', {}, 'Money left')),
    L.run.years.filter((r, i) => i === 0 || i === L.run.years.length - 1 || r.age % 5 === 0 || r.age === V.short).map(r => h('div.st-srow3', {}, h('span', {}, `${r.age}${i0(r, V) ? ' (today)' : ''}`), h('span', {}, money(r.spend)), h('strong', {}, money(r.total)))));
  return [h('p', { style: { fontWeight: 700 } }, V.ok ? `${LC_MARKET[0].toUpperCase()}${LC_MARKET.slice(1)}, your money lasts to age ${V.last}.` : `${LC_MARKET[0].toUpperCase()}${LC_MARKET.slice(1)}, your money runs short at ${V.short}.`),
    guessNote(L, { go, btn }), stillWorking(V, { go, btn }), views('lasts', [['chart', 'Chart', () => lifeChart(L.run, V.age, 'Today')], ['table', 'Numbers', table]]),
    historyLine(V, hist.first) ? h('p.st-small.st-soft', {}, historyLine(V, hist.first)) : null, h('div.st-row', {}, btn('Try a change on your Lifetime plan', () => go('life'), 'slim primary'))];
}
const i0 = (r, V) => r.age === V.age;
export const monthPicture = (V, { views }) => views('lastsflow', [['chart', 'Chart', () => flowChart(V.flow)], ['list', 'List', () => h('div.st-rows', {}, V.flow.parts.map(x => h('div.st-srow', {}, h('span', {}, x.label), h('strong', {}, `${money(x.amount)} a month`))))]]);
