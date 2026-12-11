/* ============================================================================
   SLAM the Game: screens/ui-wins.js
   PURPOSE     The catch sheets (one quick follow-up after a step), the win sheet, and the wins
               of a profile.
   OUTPUT      3 functions. Names: catchSheet, WIN_Q, winSheet, winsOf, progLine.
   DEPENDS ON  screens/ui.js and the files before it. This file was a part of screens/ui.js
               until 2026-12-11: the browser loads it right after, in the old order, so each
               name is found as before.
   RULES       The same rules as screens/ui.js.
   ========================================================================= */
/* catches: one quick follow-up so the game records what actually happened */
function catchSheet(id, after) {
  const k = NODE_CATCH[id];
  W = { kind: "catch", id, after };
  sheet(
    () =>
      head("One quick thing", esc(nodeTitle(id))) +
      q(
        k.q,
        `<div class="stack">${k.opts.map(o => `<button class="rowbtn" data-a="caught" data-v="${o}"><span>${o}</span><span class="caret"><i class=chev aria-hidden=true></i></span></button>`).join("")}</div>`,
        k.h || "So the game remembers what actually happened."
      ) +
      `<button class="ghost wide" data-a="caught" data-v="">Skip this</button>`
  );
}
const WIN_Q = [
  "No, it's a habit or a setup",
  "Yes, one-time money",
  "Yes, a lower bill every month",
  "Yes, more income every month",
];
function winSheet(id, after) {
  W = { kind: "win", id, after, pad: "amt", fresh: true, o: { kind: null, amt: 0 } };
  sheet(() => {
    const w = W,
      o = w.o;
    if (!o.kind)
      return (
        head("One quick thing", esc(skillOf(id)[0])) +
        q(
          "Did this put money in your pocket?",
          `<div class="stack">${WIN_Q.map(x => `<button class="rowbtn" data-a="winkind" data-v="${x}"><span>${x}</span><span class="caret"><i class=chev aria-hidden=true></i></span></button>`).join("")}</div>`,
          "The game keeps a running total of what your skills earned you."
        )
      );
    return (
      head("One quick thing", esc(skillOf(id)[0])) +
      numq("amt", o.kind === WIN_Q[1] ? "About how much, one time?" : "About how much a month?", "") +
      `<button class="primary wide go" data-a="winsave">Save it</button><button class="ghost wide" data-a="winskip">Not sure, skip</button>`
    );
  });
}
function winsOf(c) {
  const o = { once: 0, month: 0, n: 0 };
  (c.wins || []).forEach(x => {
    o.n++;
    if (x.kind === "once") o.once += x.amt;
    else o.month += x.amt;
  });
  return o;
}
const progLine = (a, b) =>
  a.e === b.e && b.total ? "On the way to " + b.n + ": " + a.pct + "% → " + b.pct + "%" : null;
Object.assign(ACT, {
  themes: () => {
    /* A sheet of its own: on Me the theme card can sit under "Show more", so the button opened a hidden card. */
    W = { kind: "themes" };
    sheet(themeSheet);
  },
  thshow: t => {
    const c = C();
    c.x = c.x || {};
    c.x.thShow = Object.assign({}, c.x.thShow, { [t.dataset.v]: true });
    save();
    render();
    thRedraw();
  },
  theme: t => {
    G.look = t.dataset.v;
    G.voice = t.dataset.v;
    save();
    render();
    thRedraw();
  },
  look: t => {
    const v = VC();
    G.look = t.dataset.v;
    G.voice = v;
    save();
    render();
    thRedraw();
  },
  voice: t => {
    const l = LK();
    G.voice = t.dataset.v;
    G.look = l;
    save();
    render();
    thRedraw();
  },
  detail: t => openDetail(t.dataset.v || null),
  dans: t => {
    const w = W,
      c = C(),
      v = t.dataset.v,
      key = w.ks[w.i],
      p = key.split(":"),
      i = +p[1],
      pr = D.realm;
    if (p[0] === "apr") {
      const x = c.debts[i];
      if (v === "I'll find out") {
        x.apr = "?";
        c.skip[key] = todayISO();
      } else {
        /* a rate that a live session heard (x.ratecf) gives way to the band that the player taps */
        if (x.ratecf != null) {
          delete x.rate;
          delete x.ratecf;
        }
        x.apr = v;
        x.high = !(v === "Under 8%" || v === "No interest");
      }
    } else if (p[0] === "hy") c.cashes[i].hy = v;
    else c.prot[p[1]] = v;
    const got = afterMoney(c, pr, false);
    render();
    if (w.i < w.ks.length - 1) {
      w.i++;
      drawSheet();
    } else {
      const lv = depthLevel(c);
      if (w.ks.length === 1 && lv <= w.lv0 && !got.length) {
        closeSheet();
        render();
      } else
        celebrate(
          lv > w.lv0 ? "Level " + lv + " complete" : "Saved",
          [lv > w.lv0 ? "Your picture: Level " + w.lv0 + " → Level " + lv + " of 5" : null].concat(got),
          "Your numbers are updated everywhere.",
          lv > w.lv0 ? "L" + lv : "✓"
        );
    }
  },
  dapr: t => {
    const x = W.o.debts[+t.dataset.k],
      v = t.dataset.v;
    x.apr = v;
    x.high = !(v === "Under 8%" || v === "No interest");
    drawSheet();
  },
  dhy: t => {
    W.o.cashes[+t.dataset.k].hy = t.dataset.v;
    drawSheet();
  },
  rowsave: () => {
    const w = W,
      c = C(),
      o = w.o,
      pr = D.realm,
      sec = w.sec;
    if (sec === "low") {
      c.low = o.low;
      c.sharp.low = true;
    } else if (sec === "moveOut") c.moveOut = o.moveOut;
    else {
      const x = o[sec][w.i];
      x.s = true;
      c[sec][w.i] = x;
    }
    const got = afterMoney(c, pr, false);
    closeSheet();
    render();
    if (!c.placed && sharpPct(c) >= 100) afterSharp(c);
    else if (got.length) celebrate("Updated", got, "Your numbers are updated everywhere.");
  },
  rankup: t => {
    const c = C(),
      id = t.dataset.v,
      n = NODES.find(x => x.id === id),
      pr = D.realm,
      p0 = eraProg(c, D);
    c.nodes[id] = Math.min(n.r, rank(id) + 1);
    D = derive(c);
    const done = rank(id) >= n.r;
    if (done) c.plate = c.plate.filter(x => x !== id);
    const got = settle(c, pr);
    save();
    render();
    if (!done) {
      drawSheet();
      return;
    }
    const fin = v => {
      const p1 = eraProg(C(), D),
        up = p1.e === p0.e ? p1.pct - p0.pct : 0;
      celebrate(
        n.n,
        [n.w, progLine(p0, p1), v ? "Noted: " + v : null].concat(got),
        "Step done.",
        up > 0 ? "+" + up + "%" : "✓"
      );
    };
    if (NODE_CATCH[id]) catchSheet(id, fin);
    else fin();
  },
  caught: t => {
    const w = W,
      c = C(),
      v = t.dataset.v,
      k = NODE_CATCH[w.id];
    if (v) {
      c.caught[k.key] = v;
      if (k.key === "hysa") {
        const r = c.cashes.find(x => /Savings/.test(x.k));
        if (r) r.hy = "Yes";
      }
      if (k.key === "score" && ["740 to 799", "800 or more"].includes(v)) c.nodes.cd_740 = 1;
      save();
    }
    w.after(v);
  },
  skilldone: t => {
    const c = C(),
      id = t.dataset.v,
      tr = id.split(":")[0],
      z = treeSize(tr),
      b0 = treeDone(c, tr);
    c.skills[id] = todayISO();
    c.saved = c.saved.filter(x => x !== id);
    const b1 = treeDone(c, tr),
      fin = b1 >= z;
    if (fin) c.garden = c.garden.filter(x => x !== tr);
    const got = settle(c, null);
    save();
    render();
    winSheet(id, wl =>
      celebrate(
        skillOf(id)[0],
        [trackN(tr) + ": " + b0 + " → " + b1 + " of " + z + " done", fin ? "Track finished" : null, wl].concat(got),
        "Skill learned.",
        "+" + Math.max(1, Math.round(((b1 - b0) / z) * 100)) + "%"
      )
    );
  },
  winkind: t => {
    const w = W;
    if (t.dataset.v === WIN_Q[0]) {
      w.after(null);
      return;
    }
    w.o.kind = t.dataset.v;
    drawSheet();
  },
  winskip: () => W.after(null),
  winsave: () => {
    const w = W,
      o = w.o,
      c = C();
    if (!(o.amt > 0)) {
      w.after(null);
      return;
    }
    const once = o.kind === WIN_Q[1];
    c.wins.push({ d: todayISO(), id: w.id, kind: once ? "once" : "month", amt: o.amt });
    save();
    const s = winsOf(c);
    w.after(
      "Worth " +
        money(o.amt) +
        (once ? " one time" : " a month") +
        ". Skills so far: " +
        money(s.once) +
        " one-time, " +
        money(s.month) +
        " a month"
    );
  },
  popen: t => {
    W.o.open = W.o.open === t.dataset.v ? null : t.dataset.v;
    W.pad = null;
    drawSheet();
  },
  pset: t => {
    const o = W.o,
      b = t.dataset.k,
      m = payMath(o),
      cap = m.rem + (o.alloc[b] || 0);
    o.alloc[b] = t.dataset.v === "rest" ? cap : Math.min(Math.round((m.free * +t.dataset.v) / 100), cap);
    W.err = false;
    W.pad = null;
    const m2 = payMath(o);
    o.open = m2.rem > 0 ? o.ord.find(x => x !== b && !o.alloc[x]) || null : null;
    drawSheet();
  },
  pclear: () => {
    const o = W.o;
    o.alloc = {};
    o.open = o.ord[0];
    W.pad = null;
    drawSheet();
  },
  pplan: () => {
    const o = W.o;
    o.alloc = planAmounts(o);
    ACT.plock();
  },
  plock: () => {
    const o = W.o,
      m = payMath(o);
    if (!(m.placed > 0)) {
      W.err = true;
      drawSheet();
      return;
    }
    if (m.rem > 0) o.alloc.Fun = (o.alloc.Fun || 0) + m.rem;
    o.score = payScore(payPicks(o), payPlan(o).split);
    o.locked = true;
    o.open = null;
    W.pad = null;
    drawSheet();
  },
  set: t => {
    if (!W) return;
    W.o[t.dataset.k] = t.dataset.v;
    W.err = false;
    if (W.kind === "sharp" && (W.q === "match" || W.q === "tax")) {
      ACT.sharpdone();
      return;
    }
    drawSheet();
  },
  pmoved: t => {
    const o = W.o,
      c = C(),
      pr = D.realm;
    o.moved = t.dataset.v === "1";
    if (o.moved) {
      payTargets(c, o).forEach(x => {
        const m = { d: todayISO(), t: x.t, amt: x.amt, row: x.row };
        applyMove(c, m);
        const r = rowsOf(c, x.row.split(":")[0])[+x.row.split(":")[1]];
        o.done.push(
          (x.t === "paid" ? "Paid " + money(x.amt) + " off " : "Put " + money(x.amt) + " into ") +
            x.k +
            ". Now " +
            money(r.amt) +
            "."
        );
      });
      if ((o.alloc.Invest || 0) > 0 && !c.invs.length)
        o.done.push(
          "No investment account is listed yet, so the " +
            money(o.alloc.Invest) +
            " wasn't recorded. Add one under Money."
        );
      afterMoney(c, pr, false);
      render();
    }
    drawSheet();
  },
  dreveal: () => {
    const o = W.o,
      a = o.actual,
      c = C(),
      pr = D.realm;
    o.acc =
      a === 0 && o.guess === 0 ? 100 : Math.max(0, Math.round(100 - (Math.abs(o.guess - a) / Math.max(a, 1)) * 100));
    c.calib.push(o.acc);
    markDay(c);
    const r = c.placed ? c.cashes.find(x => x.k === "Checking") : null;
    if (r && r.amt !== a) {
      o.was = r.amt;
      r.amt = a;
      r.s = true;
      afterMoney(c, pr, false);
      render();
    } else save();
    W.step = 2;
    W.pad = null;
    drawSheet();
  },
});
