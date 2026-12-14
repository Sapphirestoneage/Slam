// What a walk needs to run with no set-up: the repository served on a free port, and a local copy of the chart
// library for machines that cannot reach its CDN. Use: const { base, ECHARTS } = require('./local.cjs');
//   const BASE = await base(8767);   // SLAM_URL when set, a server already on that port, or one started here
// The server started here stops with the script (it does not keep the script alive).
const http = require('http');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

// SLAM_ROOT serves another copy of the repository (an older checkout, to compare it with this one).
const ROOT = process.env.SLAM_ROOT ? path.resolve(process.env.SLAM_ROOT) : path.join(__dirname, '..', '..');
const TYPES = {
  html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', mjs: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8',
  json: 'application/json; charset=utf-8', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', ico: 'image/x-icon', csv: 'text/csv; charset=utf-8',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', webmanifest: 'application/manifest+json', txt: 'text/plain; charset=utf-8',
};

// The chart library the older app loads from a CDN (index.html names the version; package.json holds the same one).
const ECHARTS = process.env.ECHARTS || path.join(ROOT, 'node_modules', 'echarts', 'dist', 'echarts.min.js');

// Does something already answer on this port? (A server the person started by hand.)
const answers = port => new Promise(done => {
  const req = http.get({ host: '127.0.0.1', port, path: '/', timeout: 800 }, res => { res.resume(); done(true); });
  req.on('error', () => done(false));
  req.on('timeout', () => { req.destroy(); done(false); });
});

// Serve the repository's files, read-only, on a free port. Gives back the address.
function serve() {
  const server = http.createServer((req, res) => {
    let file = path.normalize(path.join(ROOT, decodeURIComponent(req.url.split('?')[0].split('#')[0])));
    if (!file.startsWith(ROOT)) { res.writeHead(403); return res.end(); }
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
    fs.readFile(file, (err, data) => {
      if (err) { res.writeHead(404); return res.end('Not found'); }
      const head = { 'Content-Type': TYPES[path.extname(file).slice(1)] || 'application/octet-stream', 'Cache-Control': 'no-store' };
      // Text goes out gzipped when the browser takes it, as the live host sends it (it matters for load.cjs).
      if (/text|json|svg/.test(head['Content-Type']) && /\bgzip\b/.test(req.headers['accept-encoding'] || '')) {
        head['Content-Encoding'] = 'gzip';
        data = zlib.gzipSync(data, { level: 6 });
      }
      res.writeHead(200, head);
      res.end(data);
    });
  });
  return new Promise(done => server.listen(0, '127.0.0.1', () => { server.unref(); done(`http://127.0.0.1:${server.address().port}`); }));
}

// The address a walk should open: SLAM_URL when set, else a server already running on the usual port, else one
// started here.
async function base(usualPort) {
  if (process.env.SLAM_URL) return process.env.SLAM_URL;
  if (usualPort && (await answers(usualPort))) return `http://localhost:${usualPort}`;
  return serve();
}

// A walk stays on this machine. The pages hold the public key of the live database, so a walk that could reach it
// would leave rows there (step counters, reports) from every run. launch() gives a browser whose every page asks
// the network for this machine only, and for the site of SLAM_URL when a walk is pointed at one. Anything else is
// stopped before it leaves. A stand-in that a walk serves itself (the chart library, by page.route) still works:
// a route added later is asked first.
const keep = ['127.0.0.1', 'localhost', ...(process.env.SLAM_URL ? [new URL(process.env.SLAM_URL).hostname] : [])];
const here = u => { try { return keep.includes(new URL(u).hostname); } catch { return false; } };
async function launch(chromium, opts) {
  const browser = await chromium.launch(opts);
  const newContext = browser.newContext.bind(browser);
  browser.newContext = async o => {
    const ctx = await newContext(o);
    await ctx.route('**/*', r => (here(r.request().url()) ? r.fallback() : r.abort()));
    if (ctx.routeWebSocket) await ctx.routeWebSocket(/.*/, ws => (here(ws.url()) ? ws.connectToServer() : ws.close()));
    return ctx;
  };
  browser.newPage = async o => (await browser.newContext(o)).newPage();
  return browser;
}

module.exports = { base, serve, ECHARTS, ROOT, launch, here };
