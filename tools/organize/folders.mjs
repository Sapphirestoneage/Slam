#!/usr/bin/env node
// SPDX-License-Identifier: AGPL-3.0-only
// Puts the SLAM app's files in folders by subject (Dec 26 2026), and fixes every link to them: imports, tests, tools
// and the names in the documents. Safe to run again: a file that is already in its folder stays there.
//
// README.md beside it says when to run it, and when to delete it.
import { readFileSync, writeFileSync, readdirSync, statSync, existsSync, mkdirSync, renameSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, dirname, relative, resolve } from 'node:path';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
export const MATH = {
  core: 'small fmt rules ref payref device guess income picture debt flow waits edges rough homes ref2027',
  today: 'today moves checks focus gaps todo levels path five sharpen safe progress audit daily worth passes',
  money: 'actual bankfile pdf keep stuff accounts cardfit joy found',
  plan: 'onepage outlook forecast life goalplans ratios depth goalmoves heartbeat layers map pieces rises states suggest values valuelist valuesplan',
  retire: 'retire fi later after social retired retireplan retireways spendlearn stopwork',
  tax: 'tax statetax taxview paycheck payyear moneyin taxcredits taxrules',
  whatif: 'sims sims-money loans scen decks advice budget habits timeoff',
  docs: 'docread docpaper docstatement doclist docfields doccheck docsums photocheck photoread gather doccredit',
  people: 'together invite qr coach live book bookin finish stage',
};
export const SCREENS = {
  ask: 'start ask amount part five reveal total pass roads',
  today: 'plan openbars setup recur progress place daily movecard',
  money: 'sections ledger ledger-line ledger-fields ledger-add jobs sources statements keep actual joy paycheck paycheck-year taxview tax-fields bestcard events',
  plan: 'path plan-cards onepage charts life road goals later later-top markets goalrank map rises states stops turn values valuesplan',
  whatif: 'decks outlook more',
  docs: 'docs docs-ask docs-taps docs-photo docs-call gather docs-credit',
  people: 'together invite editor session call livecall finish milecard',
  me: 'account profile kept export skills glossary gsheet',
};
const MOVES = new Map(); // app/js/math/tax.js -> app/js/math/tax/tax.js
for (const [part, folders] of [['math', MATH], ['screens', SCREENS]])
  for (const [folder, names] of Object.entries(folders))
    for (const n of names.split(' ')) MOVES.set(`app/js/${part}/${n}.js`, `app/js/${part}/${folder}/${n}.js`);

const walk = d => readdirSync(d).flatMap(f => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));
const rel = f => relative(ROOT, f).split('\\').join('/');
const BACK = new Map([...MOVES].map(([a, b]) => [b, a]));

const code = [...walk(join(ROOT, 'app')).filter(f => /\.(js|mjs)$/.test(f)), ...walk(join(ROOT, 'tools')).filter(f => /\.(m|c)?js$/.test(f))]
  .filter(f => !f.endsWith('folders.mjs'));
const docs = ['app/README.md', 'app/screens.css', 'app/base.css', 'app/shell.css', 'app/tokens.css', 'docs/FEATURES.md', 'docs/REVIEW-PACK.md', 'data/reference-2026.json', 'app/data/payroll-2026.json',
  'ENGINE.md', 'SECURITY.md', 'docs/BENCHMARK.md', 'tests/golden/MATH-MAP.md', 'vendor/read/CREDITS.md']
  .map(f => join(ROOT, f)).filter(existsSync);
const tests = ['test', 'tests'].flatMap(d => walk(join(ROOT, d))).filter(f => /\.m?js$/.test(f));

let links = 0;
// Every relative link in a script: worked out from where the file was, written again from where it goes.
for (const f of [...code, ...tests]) {
  const now = rel(f), was = BACK.get(now) ?? now, to = MOVES.get(now) ?? now;
  const before = readFileSync(f, 'utf8');
  const after = before.replace(/(['"`])(\.{1,2}\/[^'"`\s]+?(?:\.m?js|\/))(\?v=\w+)?\1/g, (all, q, path, v = '') => {
    const from = [now, was].map(x => rel(resolve(ROOT, dirname(x), path)));
    // A file outside the app's folders (js/, vendor/) counts too, when it is there. A link of the page itself does not.
    const hit = from.find(x => MOVES.has(x)) ?? from.find(x => existsSync(join(ROOT, x)));
    if (!hit || !(MOVES.has(hit) || BACK.has(hit) || MOVES.has(was))) return all;
    let link = relative(dirname(to), MOVES.get(hit) ?? hit).split('\\').join('/');
    if (!link.startsWith('.')) link = `./${link}`;
    if (path.endsWith('/')) link += '/';
    if (link !== path) links++;
    return `${q}${link}${v}${q}`;
  });
  if (after !== before) writeFileSync(f, after);
}
// The names in words: comments, documents, and the paths the tools read.
for (const f of [...code, ...docs, ...tests]) {
  // A tool that joins app/js/ to a name of its own (read_picture.cjs) is read like a file of the app.
  const own = rel(f).startsWith('app/') || readFileSync(f, 'utf8').includes('/app/js/${');
  if (rel(f).includes('/shared/')) continue;
  const before = readFileSync(f, 'utf8');
  const after = before.replace(/(['"`(\s\/}]|^)((?:app\/js\/|js\/)?)(math|screens)\/([\w-]+)\.js/g, (all, lead, base, part, n) => {
    const to = MOVES.get(`app/js/${part}/${n}.js`);
    if (!to || !(own || base === 'app/js/') || ('/}'.includes(lead) && lead && base !== 'app/js/')) return all;
    return `${lead}${base}${to.slice('app/js/'.length)}`;
  });
  if (after !== before) writeFileSync(f, after);
}
let moved = 0;
for (const [a, b] of MOVES) {
  if (!existsSync(join(ROOT, a))) continue;
  mkdirSync(dirname(join(ROOT, b)), { recursive: true });
  renameSync(join(ROOT, a), join(ROOT, b));
  moved++;
}
const loose = ['math', 'screens'].flatMap(p => readdirSync(join(ROOT, 'app/js', p)).filter(f => f.endsWith('.js')).map(f => `app/js/${p}/${f}`));
console.log(`${moved} files moved, ${links} links written again.${loose.length ? ` Not in a folder yet: ${loose.join(', ')}` : ''}`);
