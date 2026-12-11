/* ============================================================================
   SLAM the Game: screens/ui-panels.js
   PURPOSE     Version 13: the panel fixes on Home, Money and Me.
   OUTPUT      7 functions. Names: freeAt, leverCard, rateTile, big3Card, toneCard,
               toughLine, GWINS, gwinSheet.
   DEPENDS ON  screens/ui.js and the files before it. This file was a part of screens/ui.js
               until 2026-12-11: the browser loads it right after, in the old order, so each
               name is found as before.
   RULES       The same rules as screens/ui.js.
   ========================================================================= */
/* ---- panel fixes on Home, Money and Me ---- */
function freeAt(c, opt) {
  const d = derive(c);
  if (d.era >= 8) return 0;
  const at = goalSim(c, opt).eraAt[8];
  return at == null ? null : at;
}
function leverCard(c, d) {
  const cn = constraint(c, d);
  if (!cn || !(c.placed || G.demo)) return "";
  return `<div class="card"><div class="row between"><div class="eyebrow">Your biggest lever</div>${ib("term:lever")}</div><h3 style="margin:4px 0">${cn.t}</h3><div class="small muted">${cn.d}</div>${cn.k === "income" ? `<div class="tiny muted" style="margin-top:6px">So one earning step leads your path each day.</div><button class="ghost wide slim" style="margin-top:8px" data-a="mp" data-l="r" data-id="earn">See the earning skills</button>` : `<button class="ghost wide slim" style="margin-top:8px" data-a="tab" data-v="money">See what goes out</button>`}</div>`;
}
function rateTile(c, d, sec) {
  if (c.work === "Retired") return drawdownCard(c, d, sec);
  const k = keepRate(c),
    real = isSharp(c, "take") && isSharp(c, "spend"),
    f1 = freeAt(c),
    f2 = freeAt(c, { monthly: -c.take * 0.05 }),
    cut = f1 != null && f2 != null ? f1 - f2 : 0;
  return `<div class="tile" ${sec || ""}><div class="row between"><span class="tiny muted">What you keep</span>${ib("term:keep")}</div><div class="big ${real ? "" : "guess"}" data-fid="v:keep">${k.pct > 0 ? k.pct + "% of what comes in" : k.pct === 0 ? "Nothing yet" : Math.abs(k.pct) + "% more goes out than comes in"}</div><div class="tiny muted">${k.pct > 0 ? (f1 == null ? "" : f1 <= 0 ? "At this rate work is already optional. " : "Keep this up and work becomes optional in about " + fmtDur(f1) + ". ") + (cut > 0.5 ? "Keep 5% more and it's " + fmtDur(cut) + " sooner." : "") : "The first goal is a gap between in and out. Any gap."}${k.own !== null ? " Home costs you nothing right now. Paying your own way (about " + money(c.moveOut) + " a month) you'd keep " + (k.own > 0 ? k.own + "%" : "nothing") + ", so use this window." : ""}</div>${mathBox(["Comes in each month: " + money(c.take) + ". Goes out: " + money(c.spend) + ". Kept: " + money(c.take - c.spend) + ".", "Kept ÷ comes in = " + k.pct + "%.", "Work is optional when investments reach 25 times a year of spending (" + money(d.fi) + ")." + (c.home === "With family" ? " That counts " + money(c.moveOut) + " a month for when you pay for your own place." : ""), ssNote(c), "Investments are assumed to grow 7% a year after inflation. A long-run average, not a promise."])}</div>`;
}
function big3Card(c) {
  if (typeof tlBig3Card === "function") return tlBig3Card(c); /* tally.js: share of spending */
  if (!c.spends.length) return "";
  const b = bigThree(c),
    real = isSharp(c, "spend"),
    sl = shiftLine(timeShift(c, { monthly: -100 }));
  return `<div class="card stack"><div class="row between"><h3>The big three</h3>${ib("term:big3")}</div><div class="small muted">Home, getting around and food take <b class="${real ? "" : "guess"}">${b.pct}%</b> of what comes in. The biggest is ${b.top.k.toLowerCase()}.</div>${b.rows.map(r => `<div><div class="row between small"><span>${r.k}</span><span class="${real ? "" : "guess"}">${money(r.amt)} · ${r.pct}%</span></div>${bar(r.pct)}</div>`).join("")}<div class="small">Every <b>$100 a month</b> you spend takes about <b>$30,000</b> invested to cover for good.${sl ? " Trim $100 a month here and " + sl + "." : ""}</div>${mathBox(["$100 a month is $1,200 a year.", "$1,200 ÷ 4% = $30,000. At 4% a year, $30,000 invested can pay out $1,200 a year for good.", "The 4% figure comes from research on 30-year retirements in US history. It's a rule of thumb, not a promise."])}</div>`;
}
function toneCard(c) {
  return `<div class="card stack"><div class="tiny muted">How the game talks to you</div><div class="row between"><div><b>Gentle mode</b><div class="tiny muted">Starts with one small win, saves the hard numbers for last, and softens the labels.</div></div>${onoff("gentle", !!c.gentle)}</div><div class="row between"><div><b>Tough love</b><div class="tiny muted">When you log spending, it shows what that money would have grown to, and what date it moved.</div></div>${onoff("tough", !!G.tough)}</div></div>`;
}
function toughLine(o) {
  const c = C();
  if (!G.tough || o.t !== "out" || !(o.amt > 0) || !["Food", "Fun and everything else"].includes(o.cat)) return null;
  const sl = shiftLine(timeShift(c, { once: o.amt }));
  return (
    "Tough love: " +
    money(o.amt) +
    " today is about " +
    money(futureCost(o.amt, 30)) +
    " in 30 years." +
    (sl ? " And " + sl + "." : "")
  );
}
const GWINS = [
  ["Open your bank app and look at one balance", "That's the whole task. Looking counts."],
  ["Find one thing you pay for every month", "Say its price out loud. Nothing else."],
  ["Put any amount somewhere you won't touch it", "Even one dollar. It's the direction that matters."],
];
function gwinSheet() {
  W = { kind: "gwin", o: { pick: null } };
  sheet(() => {
    const o = W.o;
    return (
      head("Before any numbers", "One small win first") +
      `<div class="small muted">Pick one. Do it now if you can. It takes about a minute.</div><div class="stack">${GWINS.map((g, i) => `<button class="rowbtn ${o.pick === i ? "sel" : ""}" data-a="gwpick" data-v="${i}"><span><b>${g[0]}</b><div class="tiny muted">${g[1]}</div></span><b>${o.pick === i ? "This one" : ""}</b></button>`).join("")}</div>${o.pick !== null ? `<button class="primary wide go" data-a="gwdone">I did it</button>` : ""}<button class="ghost wide" data-a="gwskip">Skip this and show me the game</button>`
    );
  });
}
OPT_DESC["Mostly fine"] = "Good. The game runs at normal speed.";
OPT_DESC["A bit stressed"] = "That's most people. One step at a time.";
OPT_DESC["I'd rather not look"] =
  "Got it. The game starts with one small win and saves the hard numbers for last. You can switch this off under Me.";
(b0 => {
  SETUP[6].b = w =>
    b0(w) +
    qs(w, "ssq", "Should the game count Social Security in your plan?", [
      "Yes, at three quarters, to be careful",
      "Yes, in full",
      "No, leave it out",
    ]) +
    qs(w, "feel0", "When you think about your money, what's closest? (optional)", [
      "Mostly fine",
      "A bit stressed",
      "I'd rather not look",
    ]);
})(SETUP[6].b);
OPT_DESC["Yes, at three quarters, to be careful"] = "The game estimates it from what you earn and counts 75% of it.";
OPT_DESC["Yes, in full"] = "Counts all of it.";
OPT_DESC["No, leave it out"] = "Your dates will look later. Many early-retirement planners do this to be safe.";

(() => {
  const plock = ACT.plock,
    pmoved = ACT.pmoved,
    fsave = ACT.fsave;
  Object.assign(ACT, {
    safe: () => openSafe(),
    safeamt: t => {
      W.o.amt = +t.dataset.v;
      W.pad = null;
      drawSheet();
    },
    safemode: t => {
      W.o.mode = t.dataset.v;
      drawSheet();
    },
    safelog: () => {
      const a = W.o.amt;
      openFlow("out");
      W.o.amt = a;
      W.t = { amt: true };
      drawSheet();
    },
    gadd: () => openGoalAdd(),
    gkind: t => {
      const o = W.o;
      o.k = t.dataset.v;
      o.cost = goalTypical(C(), o.k);
      o.s = false;
      W.t = {};
      W.step = 1;
      drawSheet();
    },
    gamt: t => {
      W.o.cost = +t.dataset.v;
      W.o.s = true;
      W.pad = null;
      drawSheet();
    },
    gstep: t => {
      W.step = Math.max(0, W.step + +t.dataset.v);
      W.pad = null;
      drawSheet();
    },
    gplace: t => {
      const o = W.o,
        c = C(),
        v = t.dataset.v,
        g = {
          id: gid(),
          k: o.k,
          n: (String(o.n || "").trim() || o.k).slice(0, 18),
          cost: Math.max(1, o.cost),
          s: !!o.s,
          era: v === "" ? null : +v,
          fund: 0,
          blk: null,
          d: todayISO(),
        };
      c.goals.push(g);
      save();
      render();
      goalSheet(g.id);
    },
    goal: t => goalSheet(t.dataset.v),
    ged: t => {
      W.ed = W.ed === t.dataset.v ? null : t.dataset.v;
      W.pad = null;
      if (W.ed === "cost") W.o.cost = curGoal().cost;
      drawSheet();
    },
    gcost: t => {
      const g = curGoal();
      g.cost = Math.max(1, t.dataset.v ? +t.dataset.v : W.o.cost);
      g.s = true;
      W.ed = null;
      W.pad = null;
      save();
      render();
      drawSheet();
    },
    gblk: t => {
      const g = curGoal();
      g.blk = t.dataset.v || null;
      W.ed = null;
      save();
      render();
      drawSheet();
    },
    gmove: t => {
      const g = curGoal();
      g.era = t.dataset.v === "" ? null : +t.dataset.v;
      save();
      render();
      drawSheet();
    },
    gdone: () => {
      const c = C(),
        g = curGoal();
      g.done = todayISO();
      const got = settle(c, null);
      if (typeof grPromote === "function") grPromote(c); /* goalrank.js: the next goal moves up */
      save();
      render();
      celebrate(
        g.n + ": done",
        ["A Someday goal, crossed off"].concat(got.slice(0, 2)),
        "You decided what your money was for, and then it did it.",
        "★"
      );
    },
    gdel: () => {
      const c = C(),
        id = W.id;
      c.goals = c.goals.filter(x => x.id !== id);
      if (typeof grPromote === "function") grPromote(c); /* goalrank.js: the next goal moves up */
      save();
      closeSheet();
      render();
    },
    gshare: t => {
      C().goalShare = +t.dataset.v / 100;
      save();
      render();
    },
    hrs: () => {
      W = { kind: "hrs" };
      sheet(hrsSheet);
    },
    hset: t => {
      const c = C();
      c.hrs = c.hrs || { w: null, cm: null, s: false };
      c.hrs[t.dataset.k] = +t.dataset.v;
      c.hrs.s = c.hrs.w != null && c.hrs.cm != null;
      const got = settle(c, null);
      save();
      render();
      drawSheet();
    },
    tp: () => openTp(),
    tpa: t => {
      const w = W;
      w.o.ans[w.i] = t.dataset.v;
      w.i++;
      if (w.i >= 10) {
        const c = C();
        c.tp = tpAll(w.o.ans);
        c.tpa = w.o.ans.slice();
        save();
        render();
      }
      drawSheet();
    },
    tpback: () => {
      W.i = Math.max(0, W.i - 1);
      drawSheet();
    },
    gentle: t => {
      const c = C();
      c.gentle = t.dataset.v === "1";
      if (c.gentle) G.tough = false;
      save();
      render();
    },
    tough: t => {
      G.tough = t.dataset.v === "1";
      if (G.tough) C().gentle = false;
      save();
      render();
    },
    gwin: () => gwinSheet(),
    gwpick: t => {
      W.o.pick = +t.dataset.v;
      drawSheet();
    },
    gwdone: () => {
      const c = C();
      c.gwin = todayISO();
      markDay(c);
      save();
      render();
      celebrate(
        "First win",
        ["You looked. Most people never do."],
        "Every step in this game works like that one. Small, and then done."
      );
    },
    gwskip: () => {
      C().gwin = "skip";
      save();
      closeSheet();
      render();
    },
    sharewin: () => {
      if (LASTWIN) shareCard(LASTWIN.title, LASTWIN.lines);
    },
    sharewrap: () => {
      const c = C(),
        w = wrapped(c, todayISO());
      shareCard("My " + w.year + " with money", [
        w.days + " days I showed up",
        w.paydays + " payday rounds played",
        w.skills + " skills learned",
        w.eras > 0 ? w.eras + " era" + (w.eras === 1 ? "" : "s") + " climbed" : w.badges + " badges earned",
      ]);
    },
    copyshare: () => {
      const txt = W.o.txt;
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt);
      } catch (e) {
        report(e, "ui.js: copyshare");
      }
      W.copied = true;
      drawSheet();
    },
    plock: () => {
      plock();
    },
    pmoved: t => {
      pmoved(t);
      const o = W.o,
        c = C();
      if (o.moved && !o.gfund) {
        o.gfund = true;
        Object.keys(GB).forEach(b => {
          const a = o.alloc[b] || 0,
            g = c.goals.find(x => x.id === GB[b]);
          if (a > 0 && g) {
            g.fund = (g.fund || 0) + a;
            o.done.push(
              "Put " +
                money(a) +
                " toward " +
                g.n +
                ". " +
                money(g.fund) +
                " of " +
                money(g.cost) +
                " saved" +
                (g.fund >= g.cost ? ". Fully funded." : ".")
            );
          }
        });
        save();
        render();
        drawSheet();
      }
    },
    fsave: () => {
      CEL_NOTE = W && W.o ? toughLine(W.o) : null;
      fsave();
      if (SH === flowSheet) CEL_NOTE = null;
    },
  });
})();
if (typeof document !== "undefined") {
  let tx = null;
  document.addEventListener(
    "touchstart",
    e => {
      tx = W && W.kind === "tp" && e.touches && e.touches[0] ? e.touches[0].clientX : null;
    },
    { passive: true }
  );
  document.addEventListener(
    "touchend",
    e => {
      if (tx === null || !W || W.kind !== "tp" || W.i >= 10) return;
      const x = e.changedTouches && e.changedTouches[0] ? e.changedTouches[0].clientX : tx,
        dx = x - tx;
      tx = null;
      if (Math.abs(dx) > 70) ACT.tpa({ dataset: { v: dx < 0 ? "money" : "time" } });
    },
    { passive: true }
  );
}
