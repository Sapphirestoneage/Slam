/* ============================================================================
   SLAM the Game: screens/ui-machine.js
   PURPOSE     Version 14, the second part: the money machine (what pays you against what
               charges you), growth, drawdown, the tax buckets, the deadlines, and the
               actions of these cards.
   OUTPUT      6 functions. Names: machineCard, growSheet, drawdownCard, taxCard, dlNote,
               deadlineBlock.
   DEPENDS ON  screens/ui-life.js and the files before it. This file was a part of
               screens/ui-life.js until 2026-12-13 (and of screens/ui.js until 2026-12-11):
               the browser loads it right after, in the old order, so each name is found as
               before.
   RULES       The same rules as screens/ui.js.
   ========================================================================= */
/* the Rich Dad picture: what pays you against what charges you */
function machineCard(c, d) {
  if (typeof tlMachineCard === "function") return tlMachineCard(c, d); /* tally.js: net first */
  const tl = timeLedger(c, d),
    pays = (c.inv * SWR) / 12,
    costs = tl.dy / 12,
    h = netWorthHome(c, d),
    mx = Math.max(pays, costs, 1),
    gap = pays - costs;
  return `<div class="card stack"><div class="row between"><h3>Your money machine</h3>${ib("term:machine")}</div><div class="small muted">What you own that pays you, against what you owe that charges you.</div>
 <div class="grid2"><div class="tile"><div class="tiny muted">What you own can pay you</div><div class="big good ${tl.rm ? "" : "guess"}" data-fid="v:pays">+${money(pays)}</div><div class="tiny muted">a month, for good</div>${bar((pays / mx) * 100)}</div><div class="tile"><div class="tiny muted">What you owe charges you</div><div class="big bad ${tl.rd ? "" : "guess"}" data-fid="v:costs">-${money(costs)}</div><div class="tiny muted">a month in interest</div>${bar((costs / mx) * 100)}</div></div>
 <div class="small">${gap >= 0 ? (pays > 0 ? `Your money can pay you ${money(gap)} a month more than your debts take. That's a second paycheck, and it grows.` : "Nothing is pulling against you. The first dollar invested starts the machine.") : `Right now your debts take ${money(-gap)} a month more than your money makes. Every dollar of debt paid tips it back.`} Every <b>$30,000</b> invested can pay about <b>$100 a month</b> for good.</div>
 ${h ? `<div class="tile small"><b>Your home:</b> worth about ${money(h.eq + ((c.x.home || {}).bal || 0))}, with ${money((c.x.home || {}).bal || 0)} left to pay. That's ${money(h.eq)} that's yours. It counts in what you have (${money(h.nw)} in all), but it doesn't pay you while you live in it.</div>` : ""}
 ${mathBox(["Pays you: " + money(c.inv) + " invested × 4% a year ÷ 12 = " + money(pays) + " a month. 4% is what history says you can take and not run out.", "Charges you: each debt × its yearly rate, added up, ÷ 12 = " + money(costs) + " a month.", "$30,000 × 4% = $1,200 a year = $100 a month."])}
 <button class="ghost wide slim" data-a="grow">Watch a monthly amount grow</button></div>`;
}
function growSheet() {
  const o = W.o,
    n = o.yrs,
    pts = [],
    put = [];
  let v = 0;
  for (let y = 0; y <= n; y++) {
    pts.push(v);
    put.push(o.amt * 12 * y);
    for (let m = 0; m < 12; m++) v = v * (1 + RM) + o.amt;
  }
  const mx = Math.max(1, pts[n]),
    X = i => 10 + (300 * i) / n,
    Y = x => 150 - (135 * x) / mx,
    path = a => a.map((x, i) => (i ? "L" : "M") + X(i).toFixed(1) + " " + Y(x).toFixed(1)).join(" ");
  return (
    head("Watch it grow", "Two taps, one picture") +
    q(
      "How much goes in each month?",
      `<div class="chips">${[50, 100, 200, 500, 1000].map(a => `<button class="chip ${o.amt === a ? "on" : ""}" data-a="growset" data-k="amt" data-v="${a}">${money(a)}</button>`).join("")}</div>`
    ) +
    q(
      "For how many years?",
      `<div class="chips">${[10, 20, 30, 40].map(a => `<button class="chip ${o.yrs === a ? "on" : ""}" data-a="growset" data-k="yrs" data-v="${a}">${a} years</button>`).join("")}</div>`
    ) +
    `
 <svg viewBox="0 0 320 160" style="width:100%;height:auto;border:1px solid var(--line);border-radius:12px;background:var(--panel2)"><path d="${path(pts)} L310 150 L10 150 Z" fill="rgba(var(--glow),.35)"/><path d="${path(pts)}" fill="none" stroke="var(--a3)" stroke-width="3"/><path d="${path(put)}" fill="none" stroke="var(--muted)" stroke-width="2" stroke-dasharray="5 4"/></svg>
 <div class="grid2"><div class="tile"><div class="tiny muted">You put in (dashed line)</div><div class="big" data-fid="gr:put">${money(put[n])}</div></div><div class="tile"><div class="tiny muted">It grows to</div><div class="big good" data-fid="gr:tot">${money(pts[n])}</div></div></div>
 <div class="small">The growth did ${money(pts[n] - put[n])} of the work. That much invested can pay about <b>${money((pts[n] * SWR) / 12)} a month</b> for good.</div>${mathBox(["Grows 7% a year after inflation, added monthly. That's a long-run average for a broad stock fund, not a promise. Some years are down a lot.", "Everything is in today's dollars."])}<button class="primary wide" data-a="close">Done</button>`
  );
}
function drawdownCard(c, d, sec) {
  const dd = drawdown(c, d);
  return `<div class="tile" ${sec || ""}><div class="row between"><span class="tiny muted">Your paycheck from savings</span>${ib("term:draw")}</div><div class="row"><span class="lamp ${dd.light}"></span><div class="big" data-fid="v:draw">${dd.gap > 0 ? Math.round(dd.rate * 1000) / 10 + "% a year" : "Savings untouched"}</div></div><div class="tiny muted">${dd.gap > 0 ? `${money(c.take)} comes in and ${money(c.spend)} goes out, so ${money(dd.gap)} a month comes from savings. ${dd.toAge ? "At that pace they last to about age " + dd.toAge + "." : "At that pace they should outlast you."} Around 4% a year, ${money(dd.safe)} a month for you, has held up through most of history.` : "Your income covers your spending, so your savings aren't being drawn down."}</div>${mathBox([money(dd.gap) + " a month × 12 ÷ " + money(c.inv) + " in savings = " + Math.round(dd.rate * 1000) / 10 + "% a year.", "How long it lasts assumes the rest grows 4% a year after inflation. That's cautious on purpose."])}</div>`;
}
function taxCard(c, d) {
  if (!c.invs.length) return "";
  const s = txSplit(c),
    br = bridge(c, d),
    tot = Math.max(1, c.inv);
  return `<details><summary>Tax buckets${br ? " and the early bridge" : ""}</summary><div class="inner stack"><div class="small muted">Which kind of account each one is. It decides when you can reach the money and whether it's taxed.</div>${c.invs.map((r, i) => `<div class="row between small"><span>${esc(r.k)}<div class="tiny muted">${TX_N[txOf(r)]}</div></span><span class="row"><b>${money(r.amt)}</b><button class="ghost slim" data-a="txset" data-v="${i}">Switch type</button></span></div>`).join("")}
 ${["pre", "roth", "tax", "hsa"]
   .filter(k => s[k] > 0)
   .map(
     k =>
       `<div><div class="row between tiny"><span>${TX_N[k]}</span><span>${Math.round((s[k] / tot) * 100)}%</span></div>${bar((s[k] / tot) * 100)}</div>`
   )
   .join("")}
 ${br ? `<div class="tile small"><b>The bridge.</b> You plan to stop at ${br.stop}. Retirement accounts open up at 59 and a half, so about ${money(br.need)} has to cover the ${Math.round(br.yrs * 10) / 10} years in between. About ${money(br.reach)} sits where you can reach it. ${br.short > 0 ? "Short by about " + money(br.short) + "." : "That's covered."}<div class="tiny muted" style="margin-top:4px">People bridge this with a regular account, Roth money, or special withdrawal rules. This one is a conversation with a tax pro.</div></div>` : ""}</div></details>`;
}
function dlNote(c, g, sim) {
  const n = goalNeed(c, g, sim);
  return !n ? "" : n.ok ? " · on time" : " · needs " + money(n.need) + " a month to make the date";
}
function deadlineBlock(c, g, sim) {
  const n = goalNeed(c, g, sim),
    w = W,
    M = Math.max(0, sim.M),
    pc = n && n.shareNeed != null ? Math.ceil(n.shareNeed * 20) * 5 : null;
  return `<div class="tile stack" style="gap:6px"><div class="row between small"><span><b>Needed by</b></span><span>${g.byDate ? parseISO(g.byDate).toLocaleDateString(undefined, { month: "long", year: "numeric" }) : "No date set"}</span></div>${n ? (n.ok ? `<div class="small good">On time${n.late != null && n.late < -0.5 ? ", with about " + fmtDur(-n.late) + " to spare" : ""}.</div>` : `<div class="small">To make the date it needs <b>${money(n.need)} a month</b>. It's getting ${money(n.have)}${n.late != null ? ", so it lands about " + fmtDur(n.late) + " late" : ""}.</div>${pc != null && pc <= 100 ? `<button class="primary wide slim" data-a="gshare2" data-v="${pc}">Send ${pc}% of what's left over to goals</button>` : `<div class="small muted">That's more than the ${money(M)} left over each month. Move the date, shrink the price, or try a move.</div><button class="ghost wide slim" data-a="moves">Try a move</button>`}`) : ""}
 <div class="chips">${[
   ["No date", 0],
   ["6 months", 6],
   ["1 year", 12],
   ["18 months", 18],
   ["2 years", 24],
   ["3 years", 36],
   ["5 years", 60],
 ]
   .map(x => `<button class="chip" data-a="gbyset" data-v="${x[1]}">${x[0]}</button>`)
   .join("")}</div></div>`;
}
(() => {
  const pmoved = ACT.pmoved,
    gplace = ACT.gplace;
  Object.assign(ACT, {
    life: () => {
      W = { kind: "life", edit: null, moved: null };
      sheet(lifeSheet);
    },
    lifeans: t => {
      const c = C(),
        pr = D.realm,
        f0 = freeAt(c);
      lifeSet(c, t.dataset.k, +t.dataset.v);
      afterMoney(c, pr, false);
      render();
      const f1 = freeAt(C());
      W.edit = null;
      W.moved =
        f0 == null && f1 != null
          ? "Work-optional is on the calendar now: about " + fmtDur(f1) + " away."
          : f0 != null && f1 != null && Math.abs(f0 - f1) > 0.5
            ? "That moved work-optional " +
              fmtDur(Math.abs(f0 - f1)) +
              (f1 < f0 ? " closer." : " further out. Better to know.")
            : "Saved. Your dates are a little truer now.";
      drawSheet();
    },
    lifeskip: t => {
      const c = C();
      c.x.skip = c.x.skip || {};
      c.x.skip[t.dataset.k] = true;
      W.edit = null;
      W.moved = null;
      save();
      render();
      drawSheet();
    },
    lifeedit: t => {
      W.edit = t.dataset.k;
      W.moved = null;
      drawSheet();
    },
    moves: () => {
      W = { kind: "moves", tab: "moves", open: null };
      sheet(movesSheet);
    },
    mvtab: t => {
      W.tab = t.dataset.v;
      W.open = null;
      drawSheet();
    },
    mvopen: t => {
      W.open = W.open === t.dataset.v ? null : t.dataset.v;
      drawSheet();
    },
    mvpin: t => {
      const c = C(),
        id = t.dataset.v;
      c.x.pins = (c.x.pins || []).includes(id) ? [] : [id];
      save();
      render();
      drawSheet();
    },
    shape: t => {
      const c = C();
      c.x.shape = c.x.shape === t.dataset.v ? null : t.dataset.v;
      save();
      render();
      drawSheet();
    },
    grow: () => {
      W = { kind: "grow", o: { amt: 200, yrs: 30 } };
      sheet(growSheet);
    },
    growset: t => {
      W.o[t.dataset.k] = +t.dataset.v;
      drawSheet();
    },
    txset: t => {
      const c = C(),
        r = c.invs[+t.dataset.v],
        ord = ["pre", "roth", "tax", "hsa"];
      if (r) {
        r.tx = ord[(ord.indexOf(txOf(r)) + 1) % 4];
        save();
        render();
      }
    },
    gby: t => {
      W.o.by = +t.dataset.v;
      drawSheet();
    },
    gbyset: t => {
      const g = curGoal(),
        v = +t.dataset.v;
      g.byDate = v ? addDays(todayISO(), Math.round(v * 30.44)) : null;
      save();
      render();
      drawSheet();
    },
    gshare2: t => {
      C().goalShare = +t.dataset.v / 100;
      save();
      render();
      drawSheet();
    },
    gplace: t => {
      const by = W.o.by;
      gplace(t);
      if (by && W && W.kind === "goal") {
        const g = curGoal();
        if (g) {
          g.byDate = addDays(todayISO(), Math.round(by * 30.44));
          save();
          render();
          drawSheet();
        }
      }
    },
    pmoved: t => {
      pmoved(t);
      const o = W.o,
        c = C(),
        m = payMath(o);
      if (o.moved && !o.taxed && m.tax > 0 && c.led) {
        o.taxed = true;
        let r = c.cashes.find(x => x.hold);
        if (!r) {
          r = { k: "Tax money set aside", amt: 0, s: true, hold: true };
          c.cashes.push(r);
        }
        r.amt += m.tax;
        o.done.push("Set aside " + money(m.tax) + " for taxes. " + money(r.amt) + " held. It isn't counted as yours.");
        save();
        render();
        drawSheet();
      }
    },
  });
})();
