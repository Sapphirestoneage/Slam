// What a first visit costs on a phone: how many files, how many bytes over the wire, and how long until the first
// screen can be used. For the SLAM app (app/) and SLAM the Game (game/).
// Run: node tools/e2e/load.cjs            both pages, a table
//      node tools/e2e/load.cjs --json     the numbers as JSON (LOAD.md is written from them)
// How it measures: a fresh browser (nothing cached), a phone's screen, a processor slowed 4 times, and a mid-range
// phone network (1.6 megabits down, 150 ms of delay: Lighthouse's "slow 4G"). The page is served from this machine,
// gzipped as the live host sends it, but a few files at a time (the live host sends many at once), so the seconds
// are for comparing before with after, not a promise about the live site.
// "First screen" is when the first screen can be tapped. For the game, "all in" is when every script has run: until
// then a tap can reach a part that is not loaded yet.
let chromium;
try { ({ chromium } = require('/opt/npm-tools/node_modules/playwright')); } catch { ({ chromium } = require('playwright')); }
const zlib = require('zlib');
const local = require('./local.cjs');

const PAGES = [
  { name: 'SLAM app', path: '/app/', ready: 'main.start .btn, main .btn, .rail, .menubtn' },
  { name: 'SLAM the Game', path: '/game/', ready: '#app > *' },
];

async function measure(browser, base, pg) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true });
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Network.enable');
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8 });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const files = [];
  page.on('response', async res => {
    if (!res.url().startsWith(base)) return; // the sign-in host is not reachable from here, and is not ours to count
    try {
      const body = await res.body();
      files.push({ url: res.url().slice(base.length).split('?')[0], type: res.request().resourceType(), raw: body.length, wire: zlib.gzipSync(body, { level: 6 }).length });
    } catch { /* a response with no body */ }
  });
  const t0 = Date.now();
  await page.goto(base + pg.path, { waitUntil: 'commit' });
  await page.waitForSelector(pg.ready, { timeout: 120000 });
  const usable = Date.now() - t0;
  await page.waitForLoadState('load', { timeout: 180000 }).catch(() => {});
  const ran = Date.now() - t0; // every script named in the page has run
  await page.waitForLoadState('networkidle', { timeout: 120000 }).catch(() => {});
  const all = Date.now() - t0;
  await ctx.close();
  const sum = (k, f = () => true) => files.filter(f).reduce((n, x) => n + x[k], 0);
  return {
    name: pg.name, files: files.length, scripts: files.filter(f => f.type === 'script').length,
    rawKb: Math.round(sum('raw') / 1024), wireKb: Math.round(sum('wire') / 1024),
    scriptWireKb: Math.round(sum('wire', f => f.type === 'script') / 1024),
    usableS: +(usable / 1000).toFixed(1), ranS: +(ran / 1000).toFixed(1), allS: +(all / 1000).toFixed(1),
    biggest: files.sort((a, b) => b.wire - a.wire).slice(0, 8).map(f => `${f.url} ${Math.round(f.wire / 1024)} KB`),
  };
}

(async () => {
  const base = await local.serve();
  const browser = await require('./local.cjs').launch(chromium);
  const out = [];
  for (const pg of PAGES) out.push(await measure(browser, base, pg));
  await browser.close();
  if (process.argv.includes('--json')) return console.log(JSON.stringify(out, null, 1));
  for (const r of out) {
    console.log(`\n${r.name}: ${r.files} files (${r.scripts} scripts), ${r.wireKb} KB over the wire (${r.rawKb} KB unpacked), scripts ${r.scriptWireKb} KB`);
    console.log(`  first screen after ${r.usableS} s, page's own scripts run after ${r.ranS} s, everything in after ${r.allS} s`);
    console.log('  biggest: ' + r.biggest.join(', '));
  }
})().catch(e => { console.error(e); process.exit(1); });
