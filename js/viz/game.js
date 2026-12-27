// SPDX-License-Identifier: AGPL-3.0-only
// Beat the market: 20 real years in a row, from a year the player does not know. Before each one: stay in, or sit
// out. At the end, the years are named and the two lines are side by side. The record stays on this device.
import { chDeal, chPlay } from '../math/charts.js';
import { usd, C } from './tools.js';
import { draw } from './draw.js';
const YEARS = 20;

export async function game(app, { tool, history, keep, el, shareBox, track }) {
  const H = await history();
  let dealt, picks; const rec = keep.get() ?? { played: 0, beat: 0 };
  const lead = el('p', { id: 'vz-lead' }), big = el('div', { id: 'vz-big' }), line = el('p', { id: 'vz-line' }), chart = el('div', { id: 'vz-chart', attrs: { role: 'img' } }), acts = el('div', { cls: 'vz-play' }), after = el('div'), tally = el('p', { cls: 'vz-note' });
  app.replaceChildren(el('div', { cls: 'vz-say', attrs: { 'aria-live': 'polite' } }, lead, big, line), chart, acts, after, tally);
  const button = (text, cls, f) => el('button', { type: 'button', cls: `vz-btn ${cls}`, textContent: text, on: { click: f } });
  const spec = done => { const P = chPlay(dealt, picks); return { type: 'lines', series: [{ name: 'You', color: C.mint, values: P.you }, { name: 'Always in', color: C.rose, values: done ? P.market : P.market.slice(0, P.you.length) }], x: i => (done ? (i ? `End of ${dealt[i - 1].year}` : `Start of ${dealt[0].year}`) : i ? `Year ${i}` : 'Start') }; };
  const pad = c => ({ ...c, series: c.series.map(q => (q.values.length < 2 ? { ...q, values: [...q.values, q.values[0]] } : q)) });
  const paint = () => {
    const n = picks.length, done = n === YEARS, P = chPlay(dealt, picks), last = n ? dealt[n - 1].change : null;
    draw(chart, pad(spec(done)));
    if (!done) {
      lead.textContent = `Year ${n + 1} of ${YEARS}. You have`; big.textContent = usd(P.you[n]);
      line.textContent = n ? `Last year stocks went ${last >= 0 ? 'up' : 'down'} ${Math.abs(Math.round(last * 100))}%. You were ${picks[n - 1] ? 'in' : 'out'}. What now?` : 'Before each year, pick: stay in the market, or sit it out?';
      acts.replaceChildren(button('Stay in', '', () => go(true)), button('Sit out', 'line', () => go(false)), ...(n > 2 ? [button('Stay in for the rest', 'thin', () => { while (picks.length < YEARS) picks.push(true); end(); })] : []));
      after.replaceChildren();
    } else {
      const ahead = P.gap > 0.5, same = Math.abs(P.gap) <= 0.5;
      lead.textContent = `It was ${dealt[0].year} to ${dealt[YEARS - 1].year}. You finished`; big.textContent = same ? 'even with the market' : `${usd(Math.abs(P.gap))} ${ahead ? 'ahead' : 'behind'}`;
      line.textContent = `You: ${usd(P.you[YEARS])}. Always in: ${usd(P.market[YEARS])}. You sat out ${picks.filter(p => !p).length} years.`;
      acts.replaceChildren(button('Play again', '', start));
      after.replaceChildren(shareBox({ ask: false, pic: picture }));
    }
    chart.setAttribute('aria-label', `${lead.textContent} ${big.textContent}. ${line.textContent}`);
    tally.textContent = rec.played ? `You’ve beaten the market in ${rec.beat} of ${rec.played} ${rec.played === 1 ? 'game' : 'games'}.` : '';
  };
  const end = () => { rec.played++; if (chPlay(dealt, picks).gap > 0.5) rec.beat++; keep.set(rec); track('result_shown', 'viz-market', { once: false }); paint(); };
  const go = inIt => { picks.push(inIt); if (picks.length === YEARS) end(); else paint(); };
  const start = () => { dealt = chDeal(H, YEARS, Math.random()); picks = []; paint(); };
  async function picture() {
    const W = 1080, c = el('canvas', { width: W, height: W }), x = c.getContext('2d');
    const fit = (t, y, w, z, color) => { const f = () => { x.font = `${w} ${z}px "Schibsted Grotesk", system-ui, sans-serif`; }; f(); while (x.measureText(t).width > 960 && z > 26) { z -= 2; f(); } x.fillStyle = color; x.fillText(t, 60, y); };
    x.fillStyle = '#080d3f'; x.fillRect(0, 0, W, W); fit('I tried to beat the market', 118, 700, 58, '#ffffff'); fit(lead.textContent.replace('You', 'I'), 192, 500, 36, '#c3cbf2'); fit(big.textContent, 306, 700, 100, '#63e0c0'); fit(`My record: ${rec.beat} of ${rec.played}. Can you do better?`, 372, 500, 34, '#c3cbf2');
    const svg = draw(el('div'), spec(true), { width: 480, height: 270 }); svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); svg.setAttribute('width', 960); svg.setAttribute('height', 540);
    const img = new Image(); img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new window.XMLSerializer().serializeToString(svg))}`; await img.decode(); x.drawImage(img, 60, 420, 960, 540); fit(`Try it: ${location.host}`, 1030, 600, 32, '#ffffff');
    return new Promise(done => c.toBlob(done, 'image/png'));
  }
  start();
  let w = chart.clientWidth; new ResizeObserver(() => { if (chart.clientWidth && chart.clientWidth !== w) { w = chart.clientWidth; draw(chart, pad(spec(picks.length === YEARS))); } }).observe(chart);
}
