// Trust (run Launch ready, Part 4): the one line "Coaching and education, not investment advice." is the same in the web
// app and in the game, every footer of the web app shows it with the way to the privacy page, and the privacy page
// says only what the code does: with no account the web app keeps its answers in the browser; an account (data/cloud.json:
// the public address and key) is described on privacy.html. The game's page is game/privacy.html.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
const read = f => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const LINE = 'Coaching and education, not investment advice.';

test('the line is one sentence, the same in the web app and in the game', () => {
  assert.match(read('js/trust.js'), /export const TRUST_LINE = 'Coaching and education, not investment advice\.';/);
  assert.match(read('game/account/trust.js'), /const TRUST_LINE = "Coaching and education, not investment advice\.";/);
  for (const f of ['js/solo/shell.js', 'js/solo/hub.js', 'js/solo/debt.js', 'js/start/app.js'])
    assert.doesNotMatch(read(f), /Education, not advice|not personal financial advice/, `${f} has no second wording`);
});

test('every footer of the web app shows the line and links to the privacy page', () => {
  for (const f of ['js/solo/shell.js', 'js/solo/hub.js', 'js/solo/debt.js']) assert.match(read(f), /replaceChildren\(trustFoot\(/, f);
  const start = read('js/start/app.js');
  assert.ok(start.includes('${TRUST_LINE}') && start.includes("h('a', { href: PRIVACY_URL }, 'Privacy')"), 'the start page');
  for (const f of ['planner.html', 'staples.html']) { const t = read(f); assert.ok(t.includes(LINE) && t.includes('href="game/privacy.html"'), f); }
  // each page with a footer slot gets it from one of the scripts above
  const pages = readdirSync(new URL('../', import.meta.url)).filter(f => /\.html$/.test(f));
  for (const f of pages) assert.ok(/id="foot"/.test(read(f)) || read(f).includes(LINE), `${f} has a footer with the line`);
  assert.match(read('js/trust.js'), /PRIVACY_URL = 'game\/privacy\.html'/);
});

test('what the privacy pages say about the web app is true: nothing leaves the device without an account, and an account is described', () => {
  // data/cloud.json holds the public address and public key of the accounts (the same two the game ships). No secret.
  const cloud = JSON.parse(read('data/cloud.json'));
  assert.match(cloud.url, /^https:\/\/[a-z0-9]+\.supabase\.co$/);
  assert.match(cloud.key, /^sb_publishable_/, 'a public key only: never a secret or service key');
  const page = read('game/privacy.html');
  assert.match(page, /With no account, the web app sends your numbers nowhere/);
  assert.match(page, /answers travel inside that link/);
  // the site's own privacy page says what an account stores, who sees it and how to delete it
  const site = read('privacy.html');
  for (const words of ['Your email address', 'What you save: your numbers, your answers, your goals and your quiz results', 'Delete my account', 'Download my data']) assert.ok(site.includes(words), words);
});

test('the privacy page names each outside host that a page of either app loads from', () => {
  const page = read('game/privacy.html');
  const hosts = new Set();
  for (const f of ['planner.html', 'start.html', 'game/index.html', 'game/privacy.html'])
    for (const m of read(f).matchAll(/(?:src|href)="https:\/\/([a-z0-9.-]+)\//g)) hosts.add(m[1]);
  const named = { 'fonts.googleapis.com': 'Google Fonts', 'fonts.gstatic.com': 'Google Fonts', 'cdn.jsdelivr.net': 'jsDelivr', 'cdnjs.cloudflare.com': 'cdnjs' };
  for (const h of hosts) assert.ok(named[h] && page.includes(named[h]), `${h} is named on the privacy page`);
  assert.ok(page.includes('GitHub') && page.includes('Supabase'));
  // and no tracking script in the pages or the scripts of the game
  for (const f of ['planner.html', 'start.html', 'game/index.html', 'game/privacy.html', 'js/app.js'])
    assert.doesNotMatch(read(f), /gtag\(|google-analytics|googletagmanager|plausible|posthog|mixpanel|hotjar|sendBeacon/, f);
});
