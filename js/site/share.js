// SPDX-License-Identifier: AGPL-3.0-only
// "Share this": a link that reopens a tool with the same answers, and a picture of the result.
// Personal amounts are off by default: the plain link opens the tool empty and the picture hides every dollar amount.
// With "Include my numbers" on, the link carries this tool's boxes (and nothing else of the plan) after "?v=".
// packValues, readValues, maskMoney and shareUrl are pure.
import { SITE } from './config.js';
const enc = s => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const dec = s => decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/'))));
export const packValues = values => enc(JSON.stringify(Object.fromEntries(Object.entries(values).filter(([, v]) => v != null && (typeof v === 'number' || typeof v === 'string' || typeof v === 'boolean')))));
export function readValues(search = '') {
  const v = new URLSearchParams(search).get('v');
  if (!v) return null;
  try { const o = JSON.parse(dec(v)); return o && typeof o === 'object' && !Array.isArray(o) ? Object.fromEntries(Object.entries(o).filter(([k, x]) => /^[a-zA-Z0-9_]{1,40}$/.test(k) && ['number', 'string', 'boolean'].includes(typeof x) && String(x).length <= 60)) : null; } catch { return null; }
}
// Every dollar amount in a sentence becomes "$•••"; percents, months and years stay.
export const maskMoney = text => String(text ?? '').replace(/\$\s?\d[\d,]*(\.\d+)?(\s?(k|K|m|M|million|thousand)\b)?/g, '$•••');
export function shareUrl({ origin, path, values = null, withNumbers = false, ref = null }) {
  const q = new URLSearchParams();
  if (withNumbers && values) q.set('v', packValues(values));
  q.set('from', 'share'); if (ref) q.set('ref', ref);
  return `${origin}${path}?${q.toString()}`;
}

// The picture: 1200 by 630, dark sapphire, the logo, the question, the answer (amounts hidden unless asked), the site.
function wrap(ctx, text, max) { const words = String(text).split(/\s+/), lines = []; let line = ''; for (const w of words) { const t = line ? `${line} ${w}` : w; if (ctx.measureText(t).width > max && line) { lines.push(line); line = w; } else line = t; } if (line) lines.push(line); return lines; }
export async function shareCard({ title, big = '', line = '', site = globalThis.location?.host || new URL(SITE.ORIGIN).host, logo = 'img/logo-192.png', withNumbers = false, doc = globalThis.document }) {
  const c = doc.createElement('canvas'); c.width = 1200; c.height = 630;
  const x = c.getContext('2d'), show = t => (withNumbers ? String(t ?? '') : maskMoney(t));
  x.fillStyle = '#050B24'; x.fillRect(0, 0, 1200, 630);
  x.fillStyle = '#0A1638'; x.fillRect(40, 40, 1120, 550);
  try { const img = new Image(); img.src = logo; await img.decode(); x.drawImage(img, 80, 76, 84, 84); } catch { /* the card still reads without the logo */ }
  x.fillStyle = '#9BB0EA'; x.font = '600 30px Inter, system-ui, sans-serif'; x.fillText('Stress Less About Money', 184, 130);
  x.fillStyle = '#EEF3FF'; x.font = '800 54px Inter, system-ui, sans-serif';
  let y = 236; for (const l of wrap(x, title, 1040).slice(0, 2)) { x.fillText(l, 80, y); y += 64; }
  x.fillStyle = '#63E0C0'; x.font = '800 72px Inter, system-ui, sans-serif';
  if (big) { x.fillText(show(big), 80, y + 50); y += 110; }
  x.fillStyle = '#EEF3FF'; x.font = '500 32px Inter, system-ui, sans-serif';
  for (const l of wrap(x, show(line), 1040).slice(0, 3)) { x.fillText(l, 80, y + 16); y += 44; }
  x.fillStyle = '#9BB0EA'; x.font = '600 28px Inter, system-ui, sans-serif'; x.fillText(`Try it: ${site}`, 80, 556);
  return new Promise(res => c.toBlob(b => res(b), 'image/png'));
}
// Hand the picture to the phone's share sheet, or save it when there is none. Returns 'shared', 'saved' or 'none'.
export async function sendCard(blob, { name = 'slam-result.png', text = '', url = '', nav = globalThis.navigator, doc = globalThis.document } = {}) {
  if (!blob) return 'none';
  const file = new File([blob], name, { type: 'image/png' });
  try { if (nav.canShare?.({ files: [file] })) { await nav.share({ files: [file], text, url }); return 'shared'; } } catch (e) { if (e?.name === 'AbortError') return 'none'; }
  const a = doc.createElement('a'), href = URL.createObjectURL(blob); a.href = href; a.download = name; doc.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(href), 2000);
  return 'saved';
}
