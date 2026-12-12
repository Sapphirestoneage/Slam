/* ============================================================================
   tools/e2e/a11y_walk.cjs
   PURPOSE     The accessibility check of the first-visit path of SLAM the Game (Nov 30 2026, the top-tier batch).
               It opens game/index.html from a local server at phone width (390 x 844), walks landing, What you want, the
               four questions, What it is, the reveal and the result, and runs axe-core (WCAG 2.2 A and AA rules) on
               each screen. No network: outside addresses are blocked.
   RUN         node tools/e2e/a11y_walk.cjs            (prints each screen and its problems; exit 1 if any is serious)
   OUTPUT      One line a screen: the count of problems by impact, then each problem with an example element.
   ========================================================================= */
let chromium;
try {
  ({ chromium } = require("/opt/npm-tools/node_modules/playwright"));
} catch {
  ({ chromium } = require("playwright"));
}
const fs = require("fs");
const local = require("./local.cjs");
/* The code of the tool goes in by evaluate: as a script tag the page's content security policy would refuse it. */
const AXE = fs.readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");

async function check(p, name, out) {
  await p.evaluate(AXE);
  const r = await p.evaluate(async () => {
    /* eslint-disable no-undef */
    const res = await axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"] } });
    return res.violations.map(v => ({
      id: v.id,
      impact: v.impact,
      help: v.help,
      n: v.nodes.length,
      ex: v.nodes.slice(0, 3).map(x => x.target.join(" ") + " <" + x.html.slice(0, 120) + "> " + (x.any[0] && x.any[0].message ? " :: " + x.any[0].message.slice(0, 110) : "")),
    }));
  });
  out.push({ name, r });
  const by = {};
  r.forEach(v => (by[v.impact] = (by[v.impact] || 0) + v.n));
  console.log("\n== " + name + ": " + (r.length ? JSON.stringify(by) : "no problems"));
  r.forEach(v => console.log("  [" + v.impact + "] " + v.id + " (" + v.n + "): " + v.help + "\n     e.g. " + v.ex.join("\n          ")));
}

(async () => {
  const b = await require('./local.cjs').launch(chromium);
  const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  await p.goto((await local.serve()) + "/game/index.html");
  await p.waitForTimeout(2500);
  const out = [];
  await check(p, "landing", out);
  await p.click(".door-go");
  await p.waitForTimeout(800);
  await check(p, "What you want", out);
  await p.click('[data-a="wnpick"][data-v="early"]');
  await p.click('[data-a="wnnext"]');
  await p.waitForTimeout(600);
  await check(p, "question 1", out);
  for (let i = 0; i < 4; i++) {
    const ch = await p.$$('[data-fid="cb:chips"] .chip');
    await ch[Math.min(3, ch.length - 1)].click();
    await p.waitForTimeout(700);
  }
  await check(p, "What it is", out);
  await p.click(".cbnext");
  await p.waitForTimeout(700);
  await check(p, "the reveal", out);
  await p.click(".cbnext");
  await p.waitForTimeout(700);
  await check(p, "the result", out);
  await b.close();
  const serious = out.reduce((s, x) => s + x.r.filter(v => v.impact === "serious" || v.impact === "critical").length, 0);
  console.log("\nscreens " + out.length + ", serious or critical rules: " + serious);
  process.exit(serious ? 1 : 0);
})().catch(e => {
  console.error(e.message);
  process.exit(2);
});
