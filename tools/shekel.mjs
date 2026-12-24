// Writes data/sources/shekel.json, the rates aliyah.html falls back on when the day's rates cannot be read. The page
// reads the day's rates itself each time it opens (js/solo/shekel-rate.js); run this now and then: node tools/shekel.mjs
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { shekelOf } from '../js/math/shekel.js';

const today = new Date().toISOString().slice(0, 10), from = `${Number(today.slice(0, 4)) - 10}${today.slice(4)}`;
const res = await fetch(`https://api.frankfurter.dev/v1/${from}..?base=USD&symbols=ILS`);
if (!res.ok) throw new Error(`frankfurter.dev answered ${res.status}`);
const out = shekelOf((await res.json()).rates, today);
writeFileSync(fileURLToPath(new URL('../data/sources/shekel.json', import.meta.url)), `${JSON.stringify(out, null, 2)}\n`);
console.log(`${out.date}: ${out.rate}. Past year ${out.year.average}, past ten years ${out.decade.average}.`);
