// SPDX-License-Identifier: AGPL-3.0-only
// The day's shekel rate for aliyah.html. The page opens on the saved file (data/sources/shekel.json), then asks
// frankfurter.dev for the European Central Bank's rates, once a day per browser. The request holds dates and two
// currency codes, nothing about the person. No answer, or an odd one: the saved file stays.
import { shekelOf } from '../math/shekel.js';
const SPOT = 'shekel-rate-1';
export const savedRate = () => fetch('data/sources/shekel.json').then(r => r.json());
export async function todaysRate(saved) {
  const today = new Date().toISOString().slice(0, 10);
  try { const kept = JSON.parse(localStorage.getItem(SPOT) || 'null'); if (kept?.asked === today && kept.fx?.date >= saved.date) return kept.fx; } catch { /* nothing kept: ask */ }
  try {
    const res = await fetch(`https://api.frankfurter.dev/v1/${Number(today.slice(0, 4)) - 10}${today.slice(4)}..?base=USD&symbols=ILS`);
    if (!res.ok) return saved;
    const fx = shekelOf((await res.json()).rates, today, saved);
    try { localStorage.setItem(SPOT, JSON.stringify({ asked: today, fx })); } catch { /* asked again next time */ }
    return fx.date >= saved.date ? fx : saved;
  } catch { return saved; }
}
