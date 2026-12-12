/* ============================================================================
   tools/game_walk/shots.cjs
   PURPOSE     Take a screenshot of each main screen of one copy of the game, at phone width (390),
               laptop width (1280) and desktop width (1440). Two copies with the same look give the
               same files, byte for byte.
   USAGE       node tools/game_walk/shots.cjs --dir <game folder> --out <folder> [--views phone390,desktop1440]
                 [--axe <file.json>]       Also run the accessibility rules (axe-core, WCAG 2.2 A and AA) on each
                                           screen, and write each element that breaks a rule. Exit 1 when any does.
               Then compare two folders: node tools/game_walk/shotcmp.cjs old-folder new-folder
   INPUT       One copy of the folder game/. Three starts: a new player, a saved game, a household of three.
   OUTPUT      One PNG file for the first screen, for each tab, and for each sheet of the menu.
               _log.txt has one line for each file, and the errors of the page.
   DEPENDS ON  walk.cjs (the fixed clock and the local server), the package "playwright".
   RULES       The multipliers board has a coin that moves all the time. Its screenshot differs from run to run.
   ========================================================================= */
let chromium;
try {
  ({ chromium } = require("/opt/npm-tools/node_modules/playwright"));
} catch {
  ({ chromium } = require("playwright"));
}
const fs = require("fs"),
  path = require("path"),
  http = require("http");
const arg = (k, d) => {
  const i = process.argv.indexOf("--" + k);
  return i < 0 ? d : process.argv[i + 1];
};
const DIR = path.resolve(arg("dir")),
  OUT = path.resolve(arg("out"));
const { prelude } = require("./walk.cjs");
const NOW0 = Date.UTC(2026, 10, 18, 15, 0, 0);
const T = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json",
  ".png": "image/png",
};
const STATES = [
  ["new", null],
  ["saved", fs.readFileSync(path.join(__dirname, "states/g_h2_h002.json"), "utf8")],
  ["house3", fs.readFileSync(path.join(__dirname, "states/c0_house3.json"), "utf8")],
];
const VIEWS = (arg("views", "") ? arg("views").split(",") : ["phone390", "desktop1440", "laptop1280"]).map(v => [
  v,
  {
    phone390: { width: 390, height: 844 },
    desktop1440: { width: 1440, height: 900 },
    laptop1280: { width: 1280, height: 800 },
  }[v],
]);
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const srv = http.createServer((q, r) => {
    let p = decodeURIComponent(q.url.split("?")[0]);
    if (p.endsWith("/")) p += "index.html";
    const f = path.join(DIR, p);
    if (!f.startsWith(DIR) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) {
      r.writeHead(404);
      r.end("no");
      return;
    }
    r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream", "cache-control": "no-store" });
    r.end(fs.readFileSync(f));
  });
  await new Promise(res => srv.listen(0, "127.0.0.1", res));
  const base = `http://127.0.0.1:${srv.address().port}/`;
  const browser = await chromium.launch({
    args: [
      "--font-render-hinting=none",
      "--disable-lcd-text",
      "--disable-font-subpixel-positioning",
      "--disable-gpu",
      "--force-color-profile=srgb",
      "--disable-partial-raster",
    ],
  });
  const log = [],
    found = new Map(),
    AXE = arg("axe", "") ? fs.readFileSync(require.resolve("axe-core/axe.min.js"), "utf8") : null;
  for (const [vn, vp] of VIEWS)
    for (const [sn, st] of STATES) {
      const ctx = await browser.newContext({
        viewport: vp,
        timezoneId: "America/New_York",
        locale: "en-US",
        serviceWorkers: "block",
        deviceScaleFactor: 1,
      });
      if (st) await ctx.addInitScript("window.__STATE = " + st + ";");
      await ctx.addInitScript("(" + prelude.toString() + ")(7," + NOW0 + ");");
      /* The tool stays on the game. An item of the menu that opens another page of the site (the privacy page)
         is stopped at the door and noted, so the screens after it are still screens of the game. */
      await ctx.route("**/*", route => {
        const q = route.request(),
          u = q.url();
        if (!u.startsWith(base)) return route.abort();
        if (q.isNavigationRequest() && !q.frame().parentFrame() && !/^(index\.html)?([?#]|$)/.test(u.slice(base.length))) {
          log.push(`${vn} ${sn}: a menu item opens ${u.slice(base.length)} (not followed)`);
          return route.fulfill({ status: 204 }); /* "no content": the browser keeps the page it is on */
        }
        return route.continue();
      });
      const page = await ctx.newPage();
      const errs = [];
      page.on("pageerror", e => errs.push(e.message));
      await page.goto(base + "index.html", { waitUntil: "load" });
      await page.addStyleTag({
        content:
          "*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important;scroll-behavior:auto!important}",
      });
      const settle = () =>
        page.evaluate(() => {
          const P = window.__P;
          if (!P) return;
          for (let k = 0; k < 30; k++) {
            const due = P.timers.filter(t => !t.every && t.at <= P.now + 400).sort((a, b) => a.at - b.at);
            if (!due.length) break;
            for (const t of due) {
              P.timers = P.timers.filter(x => x !== t);
              P.now = Math.max(P.now, t.at);
              try {
                t.fn(...(t.args || []));
              } catch (e) {
                P.errors.push(String(e));
              }
            }
          }
        });
      let n = 0;
      const still = "*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important;scroll-behavior:auto!important}";
      /* The accessibility rules on the screen as it stands. The code of the tool goes in by evaluate: as a script
         tag the page's content security policy would refuse it. */
      const rules = async name => {
        if (!AXE) return;
        await page.evaluate(AXE);
        /* The clock of the page is fixed and its timers wait for settle() (walk.cjs: prelude), and the rules wait
           on timers. So the rules are started, and the timers are run until the rules have answered. */
        await page.evaluate(() => {
          window.__axe = null;
          axe
            .run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"] } })
            .then(res => {
              window.__axe = res.violations.flatMap(v =>
                v.nodes.map(x => ({
                  id: v.id,
                  impact: v.impact,
                  target: x.target.join(" "),
                  html: x.html.slice(0, 140),
                  why: ((x.any[0] || x.all[0] || x.none[0] || {}).message || "").slice(0, 170),
                }))
              );
            })
            .catch(e => {
              window.__axe = [{ id: "the rules did not run", impact: "tool", target: String(e).slice(0, 80), html: "", why: "" }];
            });
        });
        let got = null;
        for (let k = 0; k < 400 && !got; k++) {
          await settle();
          await page.waitForTimeout(15);
          got = await page.evaluate(() => window.__axe);
        }
        if (!got) got = [{ id: "the rules did not answer", impact: "tool", target: name, html: "", why: "" }];
        for (const g of got) {
          const k = g.id + " | " + g.target,
            at = found.get(k) || Object.assign(g, { screens: [], n: 0 });
          if (at.screens.length < 5 && !at.screens.includes(name)) at.screens.push(name);
          at.n++;
          found.set(k, at);
        }
      };
      const shot = async name => {
        await settle();
        await page.waitForTimeout(30);
        const file = `${vn}__${sn}__${String(n++).padStart(2, "0")}_${name}.png`;
        await page.screenshot({ path: path.join(OUT, file), fullPage: true, animations: "disabled", caret: "hide" });
        const text = await page.evaluate(() => {
          const b = document.body.cloneNode(true);
          b.querySelectorAll("script,style").forEach(x => x.remove());
          return b.innerText.length;
        });
        log.push(file + " text " + text);
        await rules(`${vn} ${sn} ${name}`);
      };
      await shot("load");
      const info = await page.evaluate(() => ({
        tabs: typeof UX_TABS !== "undefined" ? UX_TABS.map(x => x[0]) : [],
        menu: typeof MENU !== "undefined" ? MENU.map(m => m[1]) : [],
        demo: typeof G !== "undefined" ? !!G.demo : null,
      }));
      for (const t of info.tabs) {
        await page.evaluate(t => {
          try {
            ACT.tab({ dataset: { a: "tab", v: t } });
          } catch (e) {
            window.__P.errors.push("tab " + t + ": " + e.message);
          }
        }, t);
        await shot("tab-" + t);
      }
      for (const a of info.menu) {
        /* An item of the menu can leave the page (a link to another page, a reload). Then the tool notes it,
           opens the game again and goes on with the next item. */
        try {
          await page.evaluate(a => {
            try {
              if (typeof ACT[a] === "function") ACT[a]({ dataset: { a } });
            } catch (e) {
              window.__P.errors.push("menu " + a + ": " + e.message);
            }
          }, a);
          await shot("sheet-" + a);
          await page.evaluate(() => {
            try {
              closeSheet();
            } catch (e) {
              window.__P.errors.push("close: " + e.message);
            }
          });
          await settle();
        } catch (e) {
          log.push(`${vn} ${sn}: menu ${a} left the page (${String(e.message).split("\n")[0].slice(0, 90)})`);
          /* let the move to the other page finish, then come back (a second try if the first is cut short) */
          await page.waitForLoadState("load").catch(() => {});
          for (let k = 0; k < 3; k++) {
            const back = await page.goto(base + "index.html", { waitUntil: "load" }).catch(() => null);
            if (back) break;
            await page.waitForTimeout(300);
          }
          await page.addStyleTag({ content: still });
        }
      }
      const perr = await page.evaluate(() =>
        (window.__P ? window.__P.errors : []).concat(
          typeof ERRLOG !== "undefined" ? ERRLOG.map(r => "ERRLOG " + r.where + ": " + r.msg) : []
        )
      );
      log.push(
        `${vn} ${sn}: ${n} screens, tabs ${info.tabs.length}, menu ${info.menu.length}, demo ${info.demo}, page errors ${errs.length}, recorded errors ${perr.length}` +
          (errs.length ? " | " + errs.slice(0, 3).join(" | ") : "") +
          (perr.length ? " | " + perr.slice(0, 4).join(" | ") : "")
      );
      await ctx.close();
    }
  await browser.close();
  srv.close();
  fs.writeFileSync(path.join(OUT, "_log.txt"), log.join("\n") + "\n");
  console.log(log.filter(l => / screens, | left the page | \(not followed\)/.test(l)).join("\n"));
  if (AXE) {
    const list = [...found.values()].sort((x, y) => y.n - x.n),
      by = {};
    fs.writeFileSync(path.resolve(arg("axe")), JSON.stringify(list, null, 1));
    list.forEach(v => (by[v.impact + " " + v.id] = (by[v.impact + " " + v.id] || 0) + 1));
    console.log(list.length ? `accessibility: ${list.length} element(s) break a rule` : "accessibility: no rule is broken on any screen");
    Object.keys(by).forEach(k => console.log("  " + k + ": " + by[k] + " element(s)"));
    if (list.length) process.exitCode = 1;
  }
})();
