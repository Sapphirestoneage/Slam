/* ============================================================================
   SLAM the Game: screens/ui-actions-forms.js
   PURPOSE     The second half of the table of actions (ACT): the actions of the sheets that
               take answers and save them. Sharpen, the credit check, the setup rounds, the
               daily check, a move, a row, payday, the cross-check, copy, import and reset.
   OUTPUT      0 functions. Adds entries to ACT.
   DEPENDS ON  screens/ui-actions.js and the files before it. This file was a part of
               screens/ui-actions.js until 2026-12-13 (and of screens/ui.js until
               2026-12-11): the browser loads it right after, in the old order, so each name
               is found as before.
   RULES       The same rules as screens/ui.js.
   ========================================================================= */
Object.assign(ACT, {
  sharp: t => openSharp(t.dataset.v),
  sharpskip: () => {
    if (!W) return; /* KNOWN-WEAK A12: a tap with no open sheet does nothing, never throws */
    const c = C();
    c.skip[W.q] = todayISO();
    save();
    const n = sharpNext(c, todayISO());
    render();
    if (n) openSharp(n);
    else if (typeof trNoMore === "function" && trNoMore(c)) return; /* track.js: the finish line, as far as it got */
    else closeSheet();
  },
  sharpdone: () => {
    if (!W) return; /* KNOWN-WEAK A12 */
    const w = W,
      c = C(),
      o = w.o,
      k = w.q,
      pr = D.realm;
    if ((k === "match" && !o.match) || (k === "tax" && !o.tax)) {
      w.err = true;
      drawSheet();
      return;
    }
    if (k === "take") {
      c.incs = o.incs;
      c.incs.forEach(x => (x.s = true));
      c.low = o.low;
      c.sharp.low = true;
    } else if (k === "spend") {
      o.spends[w.i].s = true;
      if (w.i < o.spends.length - 1) {
        w.i++;
        w.pad = null;
        drawSheet();
        return;
      }
      c.spends = o.spends;
      c.spends.forEach(x => (x.s = true));
    } else if (k === "cash") {
      c.cashes = o.cashes;
      c.cashes.forEach(x => (x.s = true));
    } else if (k === "inv") {
      c.invs = o.invs;
      c.invs.forEach(x => (x.s = true));
    } else if (k === "debt") {
      c.debts = o.debts;
      c.debts.forEach(x => (x.s = true));
    } else if (k === "match") {
      c.match =
        o.match === "Yes, and I get all of it" ? "yes" : o.match === "My job has no match" ? "no match offered" : "no";
      c.sharp.match = true;
    } else {
      c.tax = o.tax === "All of them are full" ? "yes" : o.tax === "I put in some" ? "some" : "no";
      c.sharp.tax = true;
    }
    afterMoney(c, pr, false);
    render();
    afterSharp(c);
  },
  creditsave: () => {
    const c = C();
    W.o.credit.forEach(id => {
      if (id[0] === "m") c.muscles[id.slice(1)] = todayISO();
      else c.nodes[id] = nodeMax(id);
    });
    const got = settle(c, null);
    save();
    render();
    celebrate(
      "Your numbers are real",
      ["Era confirmed: " + eraName(D)].concat(got.slice(0, 3)),
      "From here, eras move up on real numbers in your monthly session."
    );
  },
  wback: () => {
    if (W.kind === "setup") smStepBack(W);
    else W.step--;
    drawSheet();
  },
  wnext: () => {
    const w = W;
    if (w.kind === "setup") {
      if (!SETUP[w.step].req(w)) {
        w.err = true;
        drawSheet();
        return;
      }
      w.err = false;
      if (smIsLast(w) && !(typeof spRoundEnd === "function" && spRoundEnd(w))) finishSetup();
      else {
        if (!smIsLast(w)) smStepOn(w);
        drawSheet();
      }
    } else if (w.kind === "month") {
      if (w.step === 1) finishMonth();
      else {
        w.step++;
        w.pad = null;
        drawSheet();
      }
    } else if (w.kind === "pay") {
      if (w.step === 3) finishPay();
      else {
        w.step++;
        w.pad = null;
        drawSheet();
      }
    }
  },
  fset: t => {
    const k = t.dataset.k,
      v = t.dataset.v;
    W.o[k] = k === "age" ? +v : v;
    W.step++;
    drawSheet();
  },
  dlock: () => {
    W.step = 1;
    W.o.actual = W.o.guess;
    W.pad = "actual";
    W.fresh = true;
    drawSheet();
  },
  dskip: () => {
    W.step = 2;
    W.pad = null;
    drawSheet();
  },
  dreveal: () => {
    const o = W.o,
      a = o.actual;
    o.acc =
      a === 0 && o.guess === 0 ? 100 : Math.max(0, Math.round(100 - (Math.abs(o.guess - a) / Math.max(a, 1)) * 100));
    C().calib.push(o.acc);
    markDay(C());
    save();
    W.step = 2;
    W.pad = null;
    drawSheet();
  },
  dsave: () => {
    const o = W.o,
      c = C();
    if (!o.feel) {
      W.err = true;
      drawSheet();
      return;
    }
    c.spoons = o.spoons;
    c.slots = o.spoons <= 2 ? 3 : 5;
    c.diary.push({ d: todayISO(), feel: o.feel, note: o.note });
    markDay(c);
    const got = settle(c, null),
      acc = o.acc,
      mv = o.mv.slice(),
      feel = o.feel;
    save();
    render();
    if (mv.length) {
      MQ = mv;
      MSUM = [];
      openMove(MQ.shift());
    } else
      celebrate(
        "Today is logged",
        [
          acc !== null ? "Guess: " + acc + "% accurate" : null,
          "Streak: " + c.streak + " day" + (c.streak === 1 ? "" : "s"),
        ].concat(got),
        feel === "Stressed" || feel === "Tight" ? "Tough day. Showing up anyway is the skill." : null
      );
  },
  move: t => {
    const v = t.dataset.v;
    closeSheet();
    MQ = [];
    MSUM = [];
    openMove(v && MOVE_T[v] ? v : null);
  },
  mvtype: t => {
    const c = C();
    W.o.t = t.dataset.v;
    const rs = moveRows(c, W.o.t);
    if (rs.length === 1) W.o.row = rs[0].key;
    drawSheet();
  },
  mvsave: () => {
    const w = W,
      o = w.o,
      c = C(),
      pr = D.realm;
    if (!o.row) {
      w.err = "Tap which one first.";
      drawSheet();
      return;
    }
    if (!(o.amt > 0)) {
      w.err = "Tap in an amount first.";
      drawSheet();
      return;
    }
    const m = { d: todayISO(), t: o.t, amt: o.amt, row: o.row };
    applyMove(c, m);
    const got = afterMoney(c, pr, false);
    MSUM.push(m);
    MSUM.got = (MSUM.got || []).concat(got);
    render();
    if (MQ.length) openMove(MQ.shift());
    else moveSummary();
  },
  rowedit: t => rowEdit(t.dataset.k, +t.dataset.v),
  rowadd: t => rowAdd(t.dataset.v),
  rowaddk: t => {
    const c = C(),
      sec = t.dataset.k,
      k = t.dataset.v,
      S = SEC[sec],
      dk = DEBT_KINDS.find(x => x[0] === k);
    if (typeof rowAddCard === "function" && rowAddCard(sec, k)) return; /* mycards.js: the card questions */
    c[sec].push(sec === "debts" ? { k, amt: 0, high: dk ? dk[2] : false, s: false, was: 0 } : { k, amt: 0, s: false });
    if (S[4] && !c[S[4]].includes(k)) c[S[4]].push(k);
    afterMoney(c, D.realm, false);
    render();
    rowEdit(sec, c[sec].length - 1);
  },
  rowsave: () => {
    const w = W,
      c = C(),
      o = w.o,
      pr = D.realm,
      sec = w.sec;
    if (sec === "spend") {
      c.spend = Math.max(100, o.spend);
      c.sharp.spend = true;
    } else if (sec === "low") {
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
  rowdel: () => {
    const w = W,
      c = C(),
      S = SEC[w.sec],
      k = c[w.sec][w.i].k;
    if (w.sec === "debts") dbDrop(c, w.i); /* engine-life.js: its payment can still be inside the spending */
    else c[w.sec].splice(w.i, 1);
    if (S[4]) c[S[4]] = c[S[4]].filter(x => x !== k);
    afterMoney(c, D.realm, false);
    closeSheet();
    render();
  },
  padd: t => {
    const o = W.o,
      b = t.dataset.v,
      tot = BUCKETS.reduce((a, x) => a + (o.pick[x] || 0), 0);
    if (tot < 100) o.pick[b] = (o.pick[b] || 0) + 25;
    W.err = false;
    drawSheet();
  },
  pclear: () => {
    W.o.pick = {};
    drawSheet();
  },
  plock: () => {
    const o = W.o,
      tot = BUCKETS.reduce((a, x) => a + (o.pick[x] || 0), 0);
    if (tot < 100) {
      W.err = true;
      drawSheet();
      return;
    }
    o.locked = true;
    drawSheet();
  },
  pquiz: t => {
    W.o.choice = +t.dataset.v;
    drawSheet();
  },
  pmus: () => {
    W.o.mdone = !W.o.mdone;
    drawSheet();
  },
  crosssave: () => {
    const w = W,
      c = C();
    if (!w.o.pick) {
      w.err = true;
      drawSheet();
      return;
    }
    c["cross" + w.n] = w.o.pick;
    if (w.n === 7 && !c.cross6) c.cross6 = "Kept going to Coast";
    c.happy = w.o.happy || c.happy;
    save();
    render();
    celebrate("Path chosen", [w.o.pick], "You can change your mind any time.");
  },
  copy: () => {
    const txt = JSON.stringify(G);
    const ok = () => {
        if (W) {
          W.msg = "Copied. Paste it somewhere safe.";
          drawSheet();
        }
      },
      no = () => {
        if (W) {
          W.msg = "Couldn't copy on its own. Press and hold the text above to copy it.";
          drawSheet();
        }
      };
    try {
      navigator.clipboard.writeText(txt).then(ok, no);
    } catch (e) {
      no();
    }
  },
  import: () => {
    try {
      const g = JSON.parse(W.o.imp);
      if (!g || !Array.isArray(g.chars) || !g.chars.length || typeof g.chars[0].age !== "number") throw 0;
      g.chars = g.chars.map(c => {
        const n = migrate(c);
        if (!n.led) {
          n.debts = n.debts || [];
          rowsFromNumbers(n);
          n.placed = true;
        }
        return n;
      });
      G = Object.assign(fresh(), g);
      G.active = Math.min(G.active || 0, G.chars.length - 1);
      save();
      closeSheet();
      go("home");
    } catch (e) {
      W.err = "That doesn't look like a copied game. Copy the whole text and try again.";
      drawSheet();
    }
  },
  flagsave: t => {
    G.flags.push({ d: todayISO(), where: t.dataset.k, kind: t.dataset.v });
    save();
    closeSheet();
    render();
  },
  reset: () => {
    G = Object.assign(fresh(), { look: G.look, voice: G.voice, voice2: G.voice2, plain: G.plain });
    save();
    MP = { r: null, t: null };
    go("home");
  },
});
