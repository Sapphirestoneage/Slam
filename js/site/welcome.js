// SPDX-License-Identifier: AGPL-3.0-only
// The return visit banner: "Welcome back. Want this saved on every device?" It shows to a guest who has answers on
// this device and has been here before, once a visit, and never again after "Not now" for 30 days.
// welcomeOf is pure; the rest reads and writes this device only.
export const WELCOME = { line: 'Welcome back. Want this saved on every device?', yes: 'Save it', no: 'Not now', quietDays: 30, gapHours: 6 };
const HOUR = 3600000;
// visits: { last, n, quietUntil } (times in ms). Returns { show, visits } with the visit counted.
export function welcomeOf({ visits = null, hasData = false, signedIn = false, now = Date.now() } = {}) {
  const v = visits ?? { last: 0, n: 0, quietUntil: 0 };
  const fresh = !v.last || now - v.last > WELCOME.gapHours * HOUR; // the same sitting is one visit
  const next = { ...v, last: now, n: v.n + (fresh ? 1 : 0) };
  return { show: !signedIn && hasData && next.n >= 2 && now >= (v.quietUntil || 0), visits: next };
}
export const quiet = (visits, now = Date.now()) => ({ ...visits, quietUntil: now + WELCOME.quietDays * 24 * HOUR });

const KEY = 'slam.visits';
const read = ls => { try { return JSON.parse(ls.getItem(KEY) || 'null'); } catch { return null; } };
const hasPlan = ls => { try { return Object.keys(ls).some(k => k.startsWith('slam.space.') && !k.endsWith('.at')); } catch { return false; } };
// Put the banner in `slot` when it is due. signUpUrl: where "Save it" goes.
export function showWelcome(slot, { signedIn = false, signUpUrl = 'account.html', ls = globalThis.localStorage, doc = globalThis.document } = {}) {
  if (!slot) return false;
  const res = welcomeOf({ visits: read(ls), hasData: hasPlan(ls), signedIn });
  try { ls.setItem(KEY, JSON.stringify(res.visits)); } catch { /* not kept */ }
  if (!res.show) return false;
  const el = (tag, cls, text) => { const n = doc.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; };
  const box = el('div', 'si-card si-welcome'), row = el('div', 'si-row'), yes = el('a', 'si-btn primary', WELCOME.yes), no = el('button', 'si-btn', WELCOME.no);
  box.setAttribute('role', 'status'); yes.href = signUpUrl; no.type = 'button';
  no.addEventListener('click', () => { try { ls.setItem(KEY, JSON.stringify(quiet(res.visits))); } catch { /* not kept */ } box.remove(); });
  row.append(yes, no); box.append(el('p', 'si-lead', WELCOME.line), row); slot.replaceChildren(box);
  return true;
}
