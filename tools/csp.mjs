#!/usr/bin/env node
// SPDX-License-Identifier: AGPL-3.0-only
// Writes the content security policy into every page: one line in the head that tells the browser what the page may
// load and run. With it, a piece of HTML that slipped into a page cannot run code: only script files from this site
// run, plus the inline scripts whose exact text is listed here by hash.
// Run: node tools/csp.mjs           write the line into every page (the stamp tools of the app and the game call it)
//      node tools/csp.mjs --check   change nothing; exit 1 when a page's line is missing or out of date
// The site has no server of its own (GitHub Pages), so the policy is a <meta> tag and not a header.
// To allow something new (another host, a font): change POLICY below, run the tool, run node tools/e2e/csp.cjs.
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const DB = 'https://twuxggigsfsdczsyvupk.supabase.co'; // the database and sign-in (Supabase)
const FONTS_CSS = 'https://fonts.googleapis.com', FONTS = 'https://fonts.gstatic.com';

// What each kind of page may do. Anything not named is refused ("default-src 'none'").
//   script-src   where code may come from. 'self' is this site. No inline code, no eval.
//   style-src    'unsafe-inline' is for style="" on an element, which the screens use for widths and colors.
//                A style cannot run code.
//   connect-src  where the page may send and fetch data.
const POLICY = {
  app: {
    'script-src': ["'self'"],
    'style-src': ["'self'", "'unsafe-inline'"],
    'img-src': ["'self'", 'data:', 'blob:'],
    'font-src': ["'self'"],
    'connect-src': ["'self'", DB, DB.replace('https:', 'wss:')], // wss: plans that change live on a call (js/live.js)
    'manifest-src': ["'self'"],
  },
  game: {
    'script-src': ["'self'"],
    'style-src': ["'self'", "'unsafe-inline'", FONTS_CSS],
    'img-src': ["'self'", 'data:', 'blob:'],
    'font-src': ["'self'", FONTS, 'data:'],
    'connect-src': ["'self'", DB, DB.replace('https:', 'wss:')], // wss: the live session's channel
    'media-src': ["'self'", 'blob:', 'data:'],
    'manifest-src': ["'self'"],
    'worker-src': ["'self'"],
  },
  // The older web app at the root. Reading a PDF runs a worker from a blob. Code from another site is named by its
  // exact file, never by its host: the script files the page's own HTML names (the chart library, on the pages that
  // have it) and the spreadsheet library, which js/sheet/load.js adds the first time a spreadsheet is made or read.
  web: {
    'script-src': ["'self'"],
    'style-src': ["'self'", "'unsafe-inline'", FONTS_CSS],
    'img-src': ["'self'", 'data:', 'blob:'],
    'font-src': ["'self'", FONTS, 'data:'],
    'connect-src': ["'self'", DB],
    'manifest-src': ["'self'"],
    'worker-src': ["'self'", 'blob:'],
  },
};
const ALWAYS = { 'default-src': ["'none'"], 'base-uri': ["'none'"], 'form-action': ["'self'"], 'object-src': ["'none'"] };

export function pages() {
  const html = (dir, kind) => (existsSync(join(ROOT, dir)) ? readdirSync(join(ROOT, dir)).filter(f => f.endsWith('.html')).map(f => [join(dir, f), kind]) : []);
  return [...html('', 'web'), ...html('charts', 'web'), ...html('coaching', 'web'), ...html('app', 'app'), ...html(join('app', 'join'), 'app'), ...html('game', 'game'), ...['era', 'registry', 'intake'].flatMap(d => html(join('game', d), 'game'))];
}

const INLINE = /<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g;
// The address of the spreadsheet library, as js/sheet/excel.js has it (one exact version).
export const sheetLibrary = () => readFileSync(join(ROOT, 'js/sheet/excel.js'), 'utf8').match(/EXCELJS_URL = '(https:\/\/[^']+)'/)[1];
const OUTSIDE = /<script[^>]*\bsrc="(https:\/\/[^"]+)"/g;
// The live Google Sheets link (js/sheet/google.js). Its one switch is js/sheet/google-config.js: while it is off (or
// has no client id) nothing is added. When it is on, the page that draws its buttons (the one that loads js/app.js)
// may load Google's sign-in script, show its pop-up, and talk to the Drive API. The hosts are js/sheet/google.js's
// GOOGLE_POLICY, read here as text so this tool needs no browser code.
export function googleSheetsPolicy(configText = readFileSync(join(ROOT, 'js/sheet/google-config.js'), 'utf8'), linkText = readFileSync(join(ROOT, 'js/sheet/google.js'), 'utf8')) {
  const cfg = configText.match(/GOOGLE_SHEETS = \{\s*on:\s*(true|false),\s*clientId:\s*'([^']*)'/);
  if (!cfg || cfg[1] !== 'true' || !cfg[2].trim()) return null;
  const at = name => linkText.match(new RegExp(`${name}: '(https://[^']+)'`))[1];
  const gsi = at('gsi'), api = at('api'), frame = linkText.match(/'frame-src': \['(https:\/\/[^']+)'\]/)[1];
  return { 'script-src': [gsi], 'connect-src': [api, frame], 'frame-src': [frame] };
}
export function lineFor(html, kind) {
  const hashes = [...html.matchAll(INLINE)].map(m => `'sha256-${createHash('sha256').update(m[1]).digest('base64')}'`);
  const p = { ...ALWAYS, ...POLICY[kind] };
  // The SLAM app makes and reads a spreadsheet with the same library (app/js/screens/me/export.js), so its one file is named there too.
  const named = kind === 'web' ? [...[...html.matchAll(OUTSIDE)].map(m => m[1]), sheetLibrary()] : kind === 'app' ? [sheetLibrary()] : [];
  // The game's add-ons arrive sealed and are opened in the browser. The opened text runs as a file of the tab
  // (a blob address), on the one page that loads account/addon.js. Only code already running can make such an
  // address, so a piece of HTML that slipped into the page still cannot run anything.
  if (kind === 'game' && /<script[^>]*\bsrc="account\/addon\.js/.test(html)) named.push('blob:');
  // The game's Export and Import (game/features/book.js) make and read the plan's spreadsheet with the same
  // library, so the one game page that loads that script names the one file too.
  if (kind === 'game' && /<script[^>]*\bsrc="features\/book\.js/.test(html)) named.push(sheetLibrary());
  // aliyah.html (US vs Israel) reads the day's shekel rate; that one page may ask that one host, and sends nothing personal
  if (kind === 'web' && /<script[^>]*\bsrc="js\/solo\/aliyah\.js/.test(html)) p['connect-src'] = [...p['connect-src'], 'https://api.frankfurter.dev'];
  // The app's one page reads a picture of a paper on the device (app/js/screens/docs/docs-photo.js): the reading code is
  // a compiled file (WebAssembly) that runs in a worker, both from this site (vendor/read). 'wasm-unsafe-eval' lets
  // a compiled file run and nothing else: code made from text (eval) stays refused.
  if (kind === 'app' && /<script[^>]*\bsrc="js\/main\.js/.test(html)) {
    named.push("'wasm-unsafe-eval'");
    p['worker-src'] = ["'self'"];
  }
  const sheets = kind === 'web' && /<script[^>]*\bsrc="js\/app\.js/.test(html) ? googleSheetsPolicy() : null;
  if (sheets) { named.push(...sheets['script-src']); p['connect-src'] = [...p['connect-src'], ...sheets['connect-src']]; p['frame-src'] = sheets['frame-src']; }
  p['script-src'] = [...p['script-src'], ...new Set(named), ...new Set(hashes)];
  const text = Object.entries(p).map(([k, v]) => `${k} ${v.join(' ')}`).join('; ');
  return `<meta http-equiv="Content-Security-Policy" content="${text}">`;
}

const OLD = /<meta http-equiv="Content-Security-Policy"[^>]*>\n?/;
export function withLine(html, kind) {
  const bare = html.replace(OLD, '');
  const at = bare.match(/<meta charset=[^>]*>\n?/i);
  if (!at) throw new Error('no <meta charset> to put the policy after');
  const i = at.index + at[0].length;
  return bare.slice(0, i) + (at[0].endsWith('\n') ? '' : '\n') + lineFor(bare, kind) + '\n' + bare.slice(i);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const check = process.argv.includes('--check');
  let changed = 0;
  for (const [file, kind] of pages()) {
    const path = join(ROOT, file), html = readFileSync(path, 'utf8'), next = withLine(html, kind);
    if (next === html) continue;
    changed++;
    if (check) console.log(`${file}: the content security policy is missing or out of date`);
    else writeFileSync(path, next);
  }
  console.log(check ? (changed ? 'run: node tools/csp.mjs' : `the content security policy is current on ${pages().length} pages`) : `content security policy: ${changed} of ${pages().length} pages written`);
  if (check && changed) process.exit(1);
}
