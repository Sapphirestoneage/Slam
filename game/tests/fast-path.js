/* ============================================================================
   SLAM the Game: tests/fast-path.js
   PURPOSE     The top-tier batch of Nov 30 2026 (DECISIONS 35 and 36): the two standard ways count from the start
               (cbAutoCount), so What it could be differs from What it is on the first view; What it is opens the
               reveal in one tap, and the chart and each way stay one tap away (See it step by step).
   ========================================================================= */
{
  const G0 = clone(G),
    fresh = () => {
      G = clone(G0);
      G.demo = true;
      W = null;
      SH = null;
      X("start");
      X("wnskip");
      X("cbset", "", "", { q: "age", i: 1 });
      X("cbset", "", "", { q: "spend", i: 2 });
      X("cbset", "", "", { q: "inv", i: 3 });
      X("cbset", "", "", { q: "save", i: 3 });
      return C();
    };
  CB_AUTO.on = true;
  const c = fresh(),
    N = cbNumbers(c),
    s = c.x.cb;
  chk("the first screen after the four answers is What it is", W && W.kind === "cb" && W.step === "is");
  chk(
    "the typical shape and part of Social Security count from the start, marked auto",
    !!s.count.shape && !!s.count.ss && s.auto && s.auto.shape && s.auto.ss
  );
  chk("Social Security counts the careful part, not all of it", c.x.ss > 0 && c.x.ss < 1);
  chk("What it could be is below What it is on the first view", N.could.shown < N.is.shown, [
    N.is.shown,
    N.could.shown,
  ]);
  const h = ov();
  chk(
    "What it is: the one main button opens the reveal",
    /cbnext" data-a="cbgo" data-v="reveal">See what it could be</.test(h)
  );
  chk("the steps stay one tap away", /data-fid="cb:steps">See it step by step</.test(h));
  X("cbgo", "reveal");
  chk("one tap: the reveal", W.step === "reveal" && W.from === "is");
  X("cbgo", "prev");
  chk("Back from the reveal goes back to What it is", W.step === "is");
  X("cbgo", "reveal");
  X("cbgo", "end");
  chk("two taps from What it is to the result", W.step === "end");
  /* a player who took a way out keeps that choice */
  const c2 = fresh();
  X("cbgo", "ss");
  X("cbdo", "no", "ss");
  CB_AUTO.on = true;
  cbAutoCount();
  chk("a way the player took out is never counted again by itself", !c2.x.cb.count.ss);
  G = clone(G0);
  W = null;
  SH = null;
}
/* moves rank by days closer for the effort (cbWorth, Nov 30 2026) */
{
  const e5 = data_strategies_effort(5),
    e1 = data_strategies_effort(1);
  function data_strategies_effort(n) {
    return (typeof STRATEGIES !== "undefined" ? STRATEGIES : []).find(S => +S.effort === n);
  }
  if (e5 && e1) {
    chk(
      "an effort-5 move needs 3 times the days of an effort-1 move",
      cbWorth({ src: "stg", key: e5.id, days: 300 }) === cbWorth({ src: "stg", key: e1.id, days: 100 })
    );
  }
  chk("a lever with no effort counts as 2", cbWorth({ src: "lv", key: "spend", days: 150 }) === 100);
}
