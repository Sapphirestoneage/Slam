// Pictures of every screen of the SLAM app, to prove that a change of the styles or the layout code changed nothing
// you can see (or to see exactly what it changed).
// Run: node tools/e2e/app_shots.cjs <folder>              take the pictures (one made-up person, a fixed date)
//      node tools/e2e/app_shots.cjs --compare <a> <b>     list the pictures that differ between two folders
//      SHOTS_MEDIA=print ...                               the pictures as paper would show them
//      SHOTS_RULES=<file.json> ...                         also write which style rules were never used
//      SHOTS_PAIRS=<file.json> ...                         for pairs of selectors [{a, b}], write the pairs that land on
//                                                          one element somewhere (to <file>.hit.json)
//      SHOTS_AXE=<file.json> ...                           also run the accessibility rules (axe-core, WCAG 2.2 A and AA) on
//                                                          every picture at 390 and 1280, and write what they find
// Each screen is taken at 390, 1280 and 1440 wide, once as it opens and once with every fold open.
const fs = require('fs');
const path = require('path');
let chromium;
try { ({ chromium } = require('/opt/npm-tools/node_modules/playwright')); } catch { ({ chromium } = require('playwright')); }
const local = require('./local.cjs');

if (process.argv[2] === '--compare') {
  const [a, b] = process.argv.slice(3);
  const names = [...new Set([...fs.readdirSync(a), ...fs.readdirSync(b)])].filter(f => f.endsWith('.png')).sort();
  const differ = names.filter(f => !fs.existsSync(path.join(a, f)) || !fs.existsSync(path.join(b, f)) || !fs.readFileSync(path.join(a, f)).equals(fs.readFileSync(path.join(b, f))));
  console.log(differ.length ? `DIFFERENT: ${differ.length} of ${names.length}\n  ${differ.join('\n  ')}` : `SAME: ${names.length} pictures`);
  process.exit(differ.length ? 1 : 0);
}

// A made-up person with every part of the plan filled in, so every card has something to show.
const PERSON = {
  v: 1, started: '2026-09-02T14:00:00.000Z', revealed: true, at: '2026-12-01T15:00:00.000Z', st: { spend_food: 'rough' }, when: {}, log: [],
  a: { why: ['debt', 'cushion'], feel: 2, age: 34, couple: 'yes', work: 'job', p_work: 'job', dependents: ['kids'], kids: 2, home: 'rent', pay_every: 'two_weeks',
    pay_amt: 2400, p_pay_every: 'month', p_pay_amt: 3800, retire_monthly: 300, match: 'getting', match_amt: 150, spend_home: 2100, spend_food: 900, spend_move: 450,
    spend_bills: 380, spend_fun: 600, autopay: 'some', health: 'job', retire_age: 62, state: 'NY', accounts_done: true, debts_done: true, goal_kind: 'home', goal_amt: 40000,
    p_retire_monthly: 200, p_match_amt: 100, deductible: 2000, life: 'work', benef: 'no', behind: 'no', cover: 'm3' },
  accounts: [
    { id: 'c1', kind: 'checking', bal: 4200, name: 'Chase', role: 'pay' }, { id: 's1', kind: 'hysa', bal: 9000, apy: 0.04, name: 'Ally' },
    { id: 'k1', kind: 'k401', bal: 61000, own: 'me' }, { id: 'r1', kind: 'roth', bal: 12000, own: 'partner' }, { id: 'b1', kind: 'brokerage', bal: 5000 },
    { id: 'x1', kind: 'savings', bal: 0, name: 'Old bank', status: 'closed' },
  ],
  debts: [
    { id: 'd1', kind: 'card', bal: 6400, rate: 0.26, min: 190, name: 'Chase' }, { id: 'd2', kind: 'student', bal: 18000, rate: 0.055, min: 210, fed: true },
    { id: 'd3', kind: 'car', bal: 9000, rate: 0.07, min: 320 },
  ],
  done: { littlee: '2026-10-05' }, feels: [{ at: '2026-09-02', v: 2 }, { at: '2026-11-02', v: 3 }],
  months: {
    '2026-09': { g: { spend_home: 2100, spend_food: 860, spend_move: 430, spend_bills: 360, spend_fun: 640 }, pay: 9000, debt: 720, left: 400, rows: 84, days: 30 },
    '2026-10': { g: { spend_home: 2100, spend_food: 940, spend_move: 430, spend_bills: 340, spend_fun: 580 }, pay: 9000, debt: 720, left: 400, rows: 84, days: 30 },
    '2026-11': { g: { spend_home: 2100, spend_food: 905, spend_move: 430, spend_bills: 400, spend_fun: 700 }, pay: 9000, debt: 720, left: 400, rows: 84, days: 30 },
  },
  seen: { 'TRADER JOES': { g: 'spend_food', m: { '2026-09': 310, '2026-10': 280, '2026-11': 330 } }, NETFLIX: { g: 'spend_fun', m: { '2026-09': 23, '2026-10': 23, '2026-11': 23 } },
    'CON EDISON': { g: 'spend_bills', m: { '2026-09': 140, '2026-10': 120, '2026-11': 160 } } },
  joy: { 'place:NETFLIX': 2, 'place:TRADER JOES': 4 }, skills: { budget: true }, sims: {}, quiz: {},
};
// [person/address, what to tap (one selector or several in turn), the name of the picture]
const TAPS = [
  ['has/q/debts', '.ihead', 'item'], ['has/q/debts', ['.ihead', '.item.on details.later > summary'], 'itemmore'], ['has/q/debts', '.btn.add', 'add'],
  ['has/q/accounts', '.ihead', 'item'], ['has/q/accounts', '.pill.filter', 'filter'], ['has/q/spend_food', '.where', 'where'],
  ['new/q/debts', '.btn.add', 'add'], ['has/plan', 'button:has-text("I did this")', 'did'],
];
const NEW = ['start', 'q/why', 'q/age', 'q/pay_amt', 'q/debts', 'q/accounts', 'signin', 'profile'];
const HAS = ['path', 'profile', 'skills', 'sims', 'sims/roth', 'ratios', 'later', 'actual', 'export', 'joy', 'quiz', 'cards', 'checkin', 'statements', 'reveal',
  'q/spend_food', 'q/debts', 'q/accounts', 'q/health', 'q/safety', 'q/spend_split', 'q/balances', 'gather', 'docs', 'plan']; // plan last: its tap marks a move done

(async () => {
  const out = process.argv[2];
  if (!out) throw new Error('name a folder for the pictures');
  // Two check-ins, made by the app's own math so the snapshots have the shape the screens expect.
  const { snapshot } = await import('../../app/js/math/plan/outlook.js');
  const earlier = { ...PERSON, debts: PERSON.debts.map(d => ({ ...d, bal: d.bal + 900 })) };
  PERSON.history = [snapshot(earlier, new Date('2026-10-01T15:00:00Z')), snapshot(PERSON, new Date('2026-11-01T15:00:00Z'))];
  fs.mkdirSync(out, { recursive: true });
  const base = await local.serve();
  const browser = await require('./local.cjs').launch(chromium);
  const errors = [], used = new Map(), together = new Set();
  const found = new Map();
  const AXE = process.env.SHOTS_AXE ? fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8') : null;
  const pairs = process.env.SHOTS_PAIRS ? JSON.parse(fs.readFileSync(process.env.SHOTS_PAIRS, 'utf8')) : null;
  for (const width of [390, 1280, 1440]) {
    for (const [who, routes] of [['new', NEW], ['has', HAS]]) {
      const ctx = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
      const page = await ctx.newPage();
      if (process.env.SHOTS_MEDIA) await page.emulateMedia({ media: process.env.SHOTS_MEDIA }); // 'print' for the paper styles
      await page.clock.install({ time: new Date('2026-12-01T15:00:00Z') });
      // No sign-in library from here: the host is not reachable, and the pictures must not wait on it.
      await page.route('**/vendor/supabase.js', r => r.abort());
      page.on('pageerror', e => errors.push(`${who} ${width}: ${e.message}`));
      // Anything the content security policy refuses is an error too (tools/csp.mjs writes the policy).
      await page.exposeFunction('__refused', (what, by) => errors.push(`${who} ${width}: the content security policy refused ${what} (${by})`));
      await page.addInitScript(() => document.addEventListener('securitypolicyviolation', e => window.__refused(e.blockedURI || e.sample || 'inline', e.violatedDirective)));
      await page.addInitScript(plan => { if (plan) localStorage.setItem('slam_plan_v1', JSON.stringify(plan)); }, who === 'has' ? PERSON : null);
      // The same shuffle every run (the quiz picks its questions at random).
      await page.addInitScript(() => { let n = 7; Math.random = () => ((n = (n * 16807) % 2147483647) - 1) / 2147483646; });
      // For a change of the order of the rules: which of the given pairs of selectors land on one element.
      const fights = async () => {
        const hit = await page.evaluate(list => {
          const plain = one => one.replace(/::?[a-z-]+(\([^)]*\))?/g, m => (/^:(not|is|where|has|nth|first|last|only|empty|checked|disabled)/.test(m) ? m : '')).trim() || '*';
          const out = [];
          list.forEach((p, i) => {
            try { if ([...document.querySelectorAll(plain(p.a))].some(el => el.matches(plain(p.b)))) out.push(i); } catch { out.push(i); }
          });
          return out;
        }, pairs);
        hit.forEach(i => together.add(i));
      };
      // The accessibility rules on the screen as it stands. The tool's code goes in by evaluate: the page's content
      // security policy would refuse it as a script tag, and the policy is not what is being tested here.
      const rules = async name => {
        if (!AXE || width === 1440) return;
        await page.evaluate(AXE);
        const got = await page.evaluate(async () => {
          const res = await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'] } });
          return res.violations.flatMap(v => v.nodes.map(n => ({ id: v.id, impact: v.impact, help: v.help, target: n.target.join(' '), html: n.html.slice(0, 140),
            why: ((n.any[0] || n.all[0] || n.none[0] || {}).message || '').slice(0, 160) })));
        });
        for (const g of got) {
          const k = `${g.id} | ${g.target}`;
          const at = found.get(k) || { ...g, screens: [] };
          if (at.screens.length < 6 && !at.screens.includes(name)) at.screens.push(name);
          at.n = (at.n || 0) + 1;
          found.set(k, at);
        }
      };
      // Which style rules match something on the screen as it stands (states like hover are taken off the selector).
      const seen = async () => {
        const hit = await page.evaluate(() => {
          const out = [];
          const walk = (rules, file) => {
            for (const r of rules) {
              if (r.cssRules && !r.selectorText) walk(r.cssRules, file); // inside @media
              else if (r.selectorText)
                for (const one of r.selectorText.split(',')) {
                  const plain = one.replace(/::?[a-z-]+(\([^)]*\))?/g, m => (/^:(not|is|where|has|nth|first|last|only|empty|checked|disabled)/.test(m) ? m : '')).trim() || '*';
                  try { out.push([`${file} | ${one.trim()}`, !!document.querySelector(plain)]); } catch { out.push([`${file} | ${one.trim()}`, true]); }
                }
            }
          };
          for (const sheet of document.styleSheets) if (sheet.href) walk(sheet.cssRules, sheet.href.split('/').pop().split('?')[0]);
          return out;
        });
        for (const [k, u] of hit) used.set(k, used.get(k) || u);
      };
      for (const route of routes) {
        await page.goto(`${base}/app/#/${route}`);
        await page.reload();
        try { await page.waitForSelector('#app main:not(.start), #app main.start .btn, #app main.start h1', { timeout: 20000 }); }
        catch { errors.push(`${who} ${width} ${route}: no screen after 20 s: ${(await page.locator('#app').innerText()).slice(0, 80)}`); continue; }
        await page.waitForLoadState('networkidle').catch(() => {}); // a screen that fetches its own data has it
        await page.clock.runFor(1500); // toasts and timers settle
        await page.waitForTimeout(200);
        const words = await page.locator('#app').innerText();
        if (/Something broke|did not load/.test(words)) errors.push(`${who} ${width} ${route}: the error screen`);
        const name = `${who}-${route.replace(/\//g, '_')}-${width}`;
        await page.screenshot({ path: path.join(out, `${name}.png`), fullPage: true, animations: 'disabled' });
        if (process.env.SHOTS_RULES) await seen();
        if (pairs) await fights();
        await rules(name);
        await page.evaluate(() => { document.querySelectorAll('details').forEach(d => (d.open = true)); document.activeElement?.blur?.(); });
        await page.clock.runFor(1000);
        await page.waitForTimeout(150);
        await page.evaluate(() => document.activeElement?.blur?.()); // an opened fold can move the cursor into its box
        await page.waitForTimeout(100);
        await page.screenshot({ path: path.join(out, `${name}-open.png`), fullPage: true, animations: 'disabled' });
        if (process.env.SHOTS_RULES) await seen();
        if (pairs) await fights();
        await rules(`${name}-open`);
        // A few taps, so the parts that only show after a tap are in the pictures too.
        for (const [where, tap, what] of TAPS.filter(t => t[0] === `${who}/${route}`)) {
          try {
            await page.reload();
            await page.waitForSelector('#app main', { timeout: 20000 });
            await page.clock.runFor(800);
            for (const one of [].concat(tap)) { await page.locator(one).first().click({ timeout: 3000 }); await page.clock.runFor(500); }
            await page.evaluate(() => document.activeElement?.blur?.());
            await page.waitForTimeout(150);
            await page.screenshot({ path: path.join(out, `${name}-${what}.png`), fullPage: true, animations: 'disabled' });
            if (process.env.SHOTS_RULES) await seen();
            if (pairs) await fights();
            await rules(`${name}-${what}`);
          } catch (e) { errors.push(`${where} ${width} ${what}: ${String(e.message).split('\n')[0]}`); }
        }
      }
      await ctx.close();
    }
  }
  await browser.close();
  if (pairs) fs.writeFileSync(process.env.SHOTS_PAIRS.replace(/\.json$/, '.hit.json'), JSON.stringify([...together].map(i => pairs[i])));
  if (process.env.SHOTS_RULES) fs.writeFileSync(process.env.SHOTS_RULES, JSON.stringify([...used].filter(([, u]) => !u).map(([k]) => k)));
  if (AXE) {
    const list = [...found.values()].sort((x, y) => y.n - x.n);
    fs.writeFileSync(process.env.SHOTS_AXE, JSON.stringify(list, null, 1));
    const by = {};
    list.forEach(v => (by[`${v.impact} ${v.id}`] = (by[`${v.impact} ${v.id}`] || 0) + 1));
    console.log(list.length ? `accessibility: ${list.length} element(s) break a rule` : 'accessibility: no rule is broken on any screen');
    Object.entries(by).forEach(([k, n]) => console.log(`  ${k}: ${n} element(s)`));
    if (list.length) process.exitCode = 1;
  }
  console.log(`${fs.readdirSync(out).filter(f => f.endsWith('.png')).length} pictures in ${out}; page errors: ${errors.length}`);
  errors.slice(0, 5).forEach(e => console.log('  ' + e));
})().catch(e => { console.error(e); process.exit(1); });
