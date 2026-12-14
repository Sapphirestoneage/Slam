/* ============================================================================
   SLAM the Game: screens/ui-rates.js
   PURPOSE     Version 9: exact rates, the statement of a month, and calmer buttons.
   OUTPUT      4 functions. Names: bandOf, ratePad, monthStatement, glossaryList,
               glossarySheet.
   DEPENDS ON  screens/ui.js and the files before it. This file was a part of screens/ui.js
               until 2026-12-11: the browser loads it right after, in the old order, so each
               name is found as before.
   RULES       The same rules as screens/ui.js.
   ========================================================================= */
/* ---------- v9: exact rates, month statement, calmer buttons ---------- */
const bandOf = r =>
  r <= 0 ? "No interest" : r < 8 ? "Under 8%" : r < 15 ? "8% to 15%" : r <= 25 ? "15% to 25%" : "Over 25%";
function ratePad() {
  const w = W;
  if (!w.rp) return `<button class="ghost wide" data-a="ropen">Type the exact rate instead</button>`;
  return `<div class="numopen"><div style="font-size:26px;font-weight:700">${w.rs || "0"}%</div><div class="pad">${["1", "2", "3", "4", "5", "6", "7", "8", "9", ".", "0", "del"].map(x => `<button class="key" data-a="rkey" data-v="${x}">${x === "del" ? "Delete" : x}</button>`).join("")}</div><button class="primary wide go" style="margin-top:8px" data-a="ruse">Use ${w.rs || "0"}% a year</button></div>`;
}
function monthStatement(c) {
  const t = todayISO(),
    mf = monthFlow(c, t.slice(0, 7)),
    now = rsum(c.cashes) + c.inv,
    out = mf.out + mf.debt,
    start = now - mf.inn + out;
  return `<div class="card"><div class="row between"><h3>This month</h3><span class="tiny muted">from what you logged</span></div><div class="stack" style="gap:4px;margin-top:6px"><div class="row between small"><span>Had at the start of the month</span><b>${money(start)}</b></div><div class="row between small"><span>Came in</span><b style="color:var(--good)">+${money(mf.inn)}</b></div><div class="row between small"><span>Went out, debt payments included</span><b style="color:var(--bad)">-${money(out)}</b></div><div class="row between"><b>Have now</b><b class="big" data-fid="v:have">${money(now)}</b></div></div><div class="tiny muted" style="margin-top:4px">Cash plus investments. Moving money between your own accounts doesn't change it.</div></div>`;
}
Object.assign(ACT, {
  ropen: () => {
    W.rp = true;
    W.rs = "";
    drawSheet();
  },
  rkey: t => {
    const x = t.dataset.v;
    let r = W.rs || "";
    if (x === "del") r = r.slice(0, -1);
    else if (x === ".") {
      if (!r.includes(".")) r = (r || "0") + ".";
    } else {
      const n = r + x;
      if (parseFloat(n) < 100 && !/\.\d{3}/.test(n)) r = n;
    }
    W.rs = r;
    drawSheet();
  },
  ruse: () => {
    const w = W,
      r = parseFloat(w.rs || "0") || 0,
      c = C();
    if (w.kind === "detail") {
      const p = w.ks[w.i].split(":"),
        i = +p[1];
      w.rp = false;
      if (p[0] === "apr") {
        c.debts[i].rate = r;
        delete c.debts[i].ratecf; /* typed by hand: not a rate that a live session heard */
        ACT.dans({ dataset: { v: bandOf(r) } });
      } else {
        c.cashes[i].apy = r;
        ACT.dans({ dataset: { v: r >= 4 ? "Yes" : "No" } });
      }
      return;
    }
    const x = w.o[w.sec][w.i];
    if (w.sec === "debts") {
      x.rate = r;
      delete x.ratecf;
      x.apr = bandOf(r);
      x.high = r >= 8;
    } else {
      x.apy = r;
      x.hy = r >= 4 ? "Yes" : "No";
    }
    w.rp = false;
    drawSheet();
  },
});
/* glossary: every word the game uses, one tap away from any screen */
function glossaryList() {
  const out = [],
    seen = {};
  const put = (t, d) => {
    const k = t.toLowerCase();
    if (!seen[k] && d) {
      seen[k] = 1;
      out.push([t, d]);
    }
  };
  ERAS.forEach((e, i) =>
    put(
      VO().eras ? EP(i) + " (" + VO().eras[i] + ")" : EP(i),
      "Era " + i + " of 9. " + e.one + " To get here: " + e.gate + "."
    )
  );
  Object.keys(GLOSS).forEach(k => {
    if (adKey(k)) put(GLOSS[k][0], GLOSS[k][1]);
  });
  Object.keys(GLOSSARY).forEach(k => put(k, GLOSSARY[k]));
  put("Underground", "You owe more than you own. The first job is getting back to zero.");
  put("Surface", "You own more than you owe.");
  put(
    "Level 1 to 5",
    "Each area of money has five levels, from the basics to expert. Finish most of a level and you move up."
  );
  put("Time frames", "Your path is split by how long things take: today, this week, this month, this year.");
  put("Schedule", "Something that repeats, like a debt payment. On the day it's due it shows up under Today.");
  put("Cash flow", "Money coming in and money going out. Logging it keeps your account balances right.");
  return out.sort((a, b) => (a[0].toLowerCase() < b[0].toLowerCase() ? -1 : 1));
}
function glossarySheet() {
  const ls = glossaryList();
  let last = "";
  return (
    head("Glossary", "Every word, in plain English") +
    `<div class="small muted">${ls.length} words, A to Z. If something on a screen isn't here, tap "Something looks wrong" and tell us.</div>` +
    ls
      .map(x => {
        const L = x[0][0].toUpperCase(),
          h = L !== last ? `<div class="eyebrow" style="margin-top:8px">${L}</div>` : "";
        last = L;
        return h + `<div class="tile small"><b>${esc(x[0])}</b><div>${esc(x[1])}</div></div>`;
      })
      .join("")
  );
}
ACT.glossary = () => {
  W = null;
  sheet(glossarySheet);
};
