// SPDX-License-Identifier: AGPL-3.0-only
// One home, the same person, through each copy of the rent-or-buy math. Prints where the copies differ.
// Run: node tools/audit/copies.mjs. It changes nothing. First step of "one math engine" (agents/QUEUE.md).
// The copies:
//   app:  app/js/math/whatif/sims-money.js  MONEY.rentbuy   (yearly steps; the cash put in costs its return each year)
//   web:  js/math/homebuy.js                hbRun, hbBreakeven  (monthly steps; both sides' money grows at the return)
//   game: game/core/homebuy.js              a built copy of the web file (a test fails when it is stale)
import { MONEY } from '../../app/js/math/whatif/sims-money.js';
import { SIM } from '../../app/js/math/core/rules.js';
import { returnOf } from '../../app/js/math/retire/retire.js';
import { CLIENTS } from '../../app/test/clients.js';
import { hbRun, hbBreakeven } from '../../js/math/homebuy.js';

const HOMES = [
  { price: 415_000, down: 0.1, rate: 0.065, stay: 7 },
  { price: 750_000, down: 0.2, rate: 0.065, stay: 7 },
  { price: 300_000, down: 0.05, rate: 0.07, stay: 5 },
];
const usd = n => (n == null ? 'n/a' : `$${Math.round(n).toLocaleString('en-US')}`);
const rows = [];
for (const id of ['home-buyer', 'cards', 'family-home']) {
  const p = CLIENTS.find(c => c.id === id)?.plan;
  if (!p) continue;
  for (const x of HOMES) {
    const a = MONEY.rentbuy(p, x),
      aheadApp = /after year (\d+)/.exec(a.rows.find(r => r[0] === 'Buying comes out ahead')[1])?.[1] ?? 'never',
      stayApp = Number(a.line.replace(/[^0-9]/g, '').slice(String(x.stay).length)) * (/renting comes out/.test(a.line) ? -1 : 1),
      rent = Number(/\$([\d,]+)/.exec(a.rows[2][1])[1].replace(/,/g, '')),
      // The same assumptions, in the web tool's words: shares of the price, and the return with inflation on it.
      w = {
        price: x.price, downPct: x.down * 100, ratePct: x.rate * 100, years: 30, stay: x.stay, rent, rentIns: 0,
        taxPct: SIM.propTax * 100, insYear: SIM.insure * x.price, pmiPct: SIM.pmi * 100, hoa: 0,
        maintPct: SIM.maintain * 100, repairsYear: 0, rentGrowthPct: SIM.rentUp * 100, homeGrowthPct: SIM.homeUp * 100,
        closingPct: SIM.buyCost * 100, sellingPct: SIM.sellCost * 100, retPct: (returnOf(p) + SIM.inflation) * 100,
      },
      b = hbBreakeven(w),
      r = hbRun(w);
    rows.push({
      client: id, home: `${usd(x.price)}, ${Math.round(x.down * 100)}% down, ${Math.round(x.rate * 1000) / 10}%, rent ${usd(rent)}`,
      'app: buying ahead': aheadApp === 'never' ? 'never' : `year ${aheadApp}`,
      'web: buying ahead': b?.year ? `year ${b.year}` : 'never',
      [`app: at the stay`]: `${usd(Math.abs(stayApp))} ${stayApp >= 0 ? 'buy' : 'rent'}`,
      [`web: at the stay`]: `${usd(Math.abs(r.ahead))} ${r.ahead >= 0 ? 'buy' : 'rent'}`,
      stay: x.stay,
    });
  }
}
console.table(rows);
const differ = rows.filter(r => r['app: buying ahead'] !== r['web: buying ahead']).length;
console.log(`${differ} of ${rows.length} homes: the app and the web tool name a different year for the same home and the same assumptions.`);
