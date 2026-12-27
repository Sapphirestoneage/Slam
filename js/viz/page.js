// SPDX-License-Identifier: AGPL-3.0-only
// One chart tool on its page: the answer, the chart, the sliders, Share. The numbers stay on this device and are
// there next time. A shared link carries numbers only when the person says so.
import { TOOLS } from './tools.js';
import { draw } from './draw.js';
import { game } from './game.js';
import { readValues, shareUrl, maskMoney } from '../site/share.js';
import { track, refOf } from '../site/track.js';

export const el = (tag, props = {}, ...kids) => { const { cls, on = {}, attrs = {}, ...rest } = props, n = Object.assign(document.createElement(tag), rest); if (cls) n.className = cls; for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v); for (const [k, f] of Object.entries(on)) n.addEventListener(k, f); n.append(...kids.filter(k => k != null)); return n; };
const tool = TOOLS.find(t => t.id === document.documentElement.dataset.viz), KEY = `slam.viz.${tool.id}`;
export const keep = { get() { try { return JSON.parse(localStorage.getItem(KEY)) || null; } catch { return null; } }, set(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* not kept this time */ } } };
const $ = id => document.getElementById(id), history = () => fetch('../data/history-returns.json').then(r => r.json()).then(d => d.years);
track('tool_opened', `viz-${tool.id}`); if (/[?&]from=share/.test(location.search)) track('arrived_from_share', `viz-${tool.id}`);

const near = (stops, v) => stops.reduce((b, q, i) => (Math.abs(q - v) < Math.abs(stops[b] - v) ? i : b), 0);
const okay = (i, v) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(i.stops[0], Math.min(i.stops[i.stops.length - 1], v)) : i.start);
const sent = readValues(location.search), kept = keep.get(), from = sent ?? kept ?? {};
const fresh = () => Object.fromEntries(tool.inputs.map(i => [i.key, i.start]));
let v = Object.fromEntries(tool.inputs.map(i => [i.key, okay(i, from[i.key])])), H = null, said = null, chart = null, mine = !!(sent ?? kept);
const texts = i => (x => (i.kind === 'pct' ? `${+(x * 100).toFixed(2)}` : Math.round(x).toLocaleString('en-US')));

function paint() {
  const R = tool.run(v, H); said = tool.say(R, v); chart = tool.chart(R, v, tool);
  $('vz-lead').textContent = said.lead; $('vz-big').textContent = said.big; $('vz-line').textContent = said.line;
  draw($('vz-chart'), chart); $('vz-chart').setAttribute('aria-label', `${said.lead} ${said.big}. ${said.line}`);
  $('vz-hint').textContent = mine ? 'Saved on this device.' : 'These are example numbers. Slide to make them yours.';
  $('vz-reset').hidden = !mine;
}
let wait = 0; const soon = () => { cancelAnimationFrame(wait); wait = requestAnimationFrame(paint); };
const set = (i, x) => { v[i.key] = okay(i, x); mine = true; keep.set(v); soon(); };

function inputRow(i) {
  const show = texts(i), box = el('input', { type: 'text', inputMode: 'decimal', autocomplete: 'off', value: show(v[i.key]), id: `n-${i.key}`, attrs: { 'aria-label': i.label } });
  const bar = el('input', { type: 'range', min: 0, max: i.stops.length - 1, step: 1, id: `r-${i.key}`, attrs: { 'aria-label': i.label } });
  const lit = () => { bar.style.setProperty('--at', `${bar.value / (i.stops.length - 1) * 100}%`); bar.setAttribute('aria-valuetext', `${i.kind === 'usd' ? '$' : ''}${show(v[i.key])}${i.kind === 'pct' ? '%' : ''}`); };
  bar.value = near(i.stops, v[i.key]); lit();
  bar.addEventListener('input', () => { set(i, i.stops[+bar.value]); box.value = show(v[i.key]); lit(); });
  box.addEventListener('focus', () => box.select());
  box.addEventListener('change', () => { const n = parseFloat(box.value.replace(/[^\d.]/g, '')); if (Number.isFinite(n)) set(i, i.kind === 'pct' ? n / 100 : n); box.value = show(v[i.key]); bar.value = near(i.stops, v[i.key]); lit(); });
  box.addEventListener('keydown', e => { if (e.key === 'Enter') box.blur(); });
  const name = el('label', { textContent: i.label, htmlFor: `n-${i.key}` }); if (i.color) name.prepend(el('i', { style: `background:${i.color}` }));
  return el('div', { cls: 'vz-in' }, name, bar, el('span', { cls: 'vz-box' }, i.kind === 'usd' ? '$' : null, box, i.kind === 'pct' ? '%' : null));
}
const rows = () => $('vz-inputs').replaceChildren(...tool.inputs.map(inputRow));

// The picture: the question, the answer and the chart, 1080 by 1080. Amounts are hidden unless the person says so.
async function picture(open) {
  const W = 1080, c = el('canvas', { width: W, height: W }), x = c.getContext('2d'), hide = t => (open ? t : maskMoney(t)), font = (w, z) => { x.font = `${w} ${z}px "Schibsted Grotesk", system-ui, sans-serif`; };
  const fit = (t, y, w, z, color, most = 960) => { font(w, z); while (x.measureText(t).width > most && z > 20) font(w, z -= 2); x.fillStyle = color; x.fillText(t, 60, y); };
  x.fillStyle = '#080d3f'; x.fillRect(0, 0, W, W);
  fit(tool.name, 118, 700, 58, '#ffffff'); const S = open || !tool.hidden ? said : tool.hidden(tool.run(v, H), v);
  fit(hide(S.lead), 192, 500, 36, '#c3cbf2'); fit(hide(S.big), 306, 700, 112, '#63e0c0'); fit(hide(S.line), 372, 500, 32, '#c3cbf2');
  const pad = el('div'); const svg = draw(pad, chart, { width: 480, height: 270 }); svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); svg.setAttribute('width', 960); svg.setAttribute('height', 540);
  if (!open) for (const t of svg.querySelectorAll('[data-money]')) t.remove();
  const img = new Image(); img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new window.XMLSerializer().serializeToString(svg))}`; await img.decode(); x.drawImage(img, 60, 420, 960, 540);
  fit(`Try yours: ${location.host}`, 1030, 600, 32, '#ffffff');
  return new Promise(done => c.toBlob(done, 'image/png'));
}
export function shareBox({ values = null, pic = picture, ask = true } = {}) {
  const note = el('p', { cls: 'vz-note', attrs: { role: 'status' } }), tick = el('input', { type: 'checkbox', id: 'vz-with' }), open = () => !ask || tick.checked;
  const url = () => shareUrl({ origin: location.origin, path: location.pathname, values: values?.() ?? null, withNumbers: !!values && open(), ref: refOf(location.search) });
  const go = async () => {
    track('chart_shared', `viz-${tool.id}`, { once: false });
    const file = new File([await pic(open())], `slam-${tool.id}.png`, { type: 'image/png' });
    try { if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], text: tool.name, url: url() }); note.textContent = 'Shared.'; return; } } catch (e) { if (e?.name === 'AbortError') return; }
    const href = URL.createObjectURL(file), a = el('a', { href, download: file.name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(href), 2000); note.textContent = 'Picture saved to your downloads.';
  };
  const copy = async () => { track('chart_shared', `viz-${tool.id}`, { once: false }); try { await navigator.clipboard.writeText(url()); note.textContent = values && open() ? 'Link copied, with your numbers in it.' : 'Link copied.'; } catch { note.textContent = url(); } };
  return el('div', { cls: 'vz-share' }, el('div', { cls: 'vz-acts' }, el('button', { type: 'button', cls: 'vz-btn', textContent: 'Share the picture', on: { click: go } }), el('button', { type: 'button', cls: 'vz-btn line', textContent: 'Copy link', on: { click: copy } })),
    ask ? el('label', { cls: 'vz-tick' }, tick, 'Show my dollar amounts') : null, note);
}

if (tool.game) game($('vz-app'), { tool, history, keep, el, shareBox, track });
else {
  if (tool.history) H = await history();
  rows(); $('vz-share').replaceWith(shareBox({ values: () => v }));
  $('vz-reset').addEventListener('click', () => { v = fresh(); mine = false; try { localStorage.removeItem(KEY); } catch { /* nothing kept */ } rows(); paint(); });
  let w = 0; new ResizeObserver(() => { const now = $('vz-chart').clientWidth; if (now && now !== w) { w = now; paint(); } }).observe($('vz-chart'));
  paint();
}
