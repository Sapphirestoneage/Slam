/* ============================================================================
   SLAM the Game, test: tests/the-trade-off-board.js
   PURPOSE     Examine The trade-off board (run SLAM-GAME-ALL-1, order item 3): thirteen measures in four
               groups, the three money measures are the numbers of What if, the ten others are taps kept
               for each move, a second tap takes an answer away, no score and no verdict, the button in
               What if, the spreadsheet rows, What's built.
   INPUT       The game scripts, loaded by harness.cjs in the order of index.html. One sample profile that
               this file makes.
   OUTPUT      One result for each chk() call. The harness prints each failed check.
   DEPENDS ON  tests/harness.cjs. Examines: features/tradeoff.js, features/built.js.
   ========================================================================= */
{
  const n0 = G.chars.length,
    act0 = G.active,
    demo0 = G.demo,
    kai = Object.assign(newChar(), {
      name: "Kai",
      led: true,
      placed: true,
      age: 30,
      ret: 60,
      take: 4200,
      spend: 3000,
      inv: 20000,
      home: "Renting",
      cashes: [{ k: "Checking", amt: 30000, s: true }],
    });
  G.demo = false;
  G.chars.push(kai);
  G.active = G.chars.length - 1;
  const text = h => (h || ov()).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");

  /* ---- the measures ---- */
  chk(
    "ten measures to tap, in three groups",
    TRD_TAPS === 10 && TRD_GROUPS.map(g => g[0]).join() === "time,stress,people"
  );
  chk(
    "each measure has three plain answers and its own id",
    TRD_GROUPS.every(g => g[2].every(m => m[2].length === 3 && m[2].every(o => o && !/[_{}]/.test(o)))) &&
      new Set([].concat(...TRD_GROUPS.map(g => g[2].map(m => m[0])))).size === 10
  );
  const ms = movesFor(kai),
    one = ms.find(r => r.id === "half"),
    B = trdBoard(kai, "half");
  chk(
    "the board of one move: four groups, thirteen measures",
    B.groups.length === 4 && B.groups.reduce((a, g) => a + g.rows.length, 0) === 13
  );
  chk("a move that is not on the list has no board", trdBoard(kai, "nosuch") === null);
  const M = B.groups[0].rows;
  chk("money, left over each month: the number of What if", M[0].v === money(one.dm) + " more" && one.dm > 0, M[0].v);
  chk(
    "money, work is optional: the number of What if",
    M[1].v === durS(Math.abs(one.free)) + " sooner" && moveShort(one) === M[1].v,
    M[1].v + " | " + moveShort(one)
  );
  chk("money, the next era or goal is in words", typeof M[2].v === "string" && M[2].v.length > 0 && clean(M[2].v));
  chk(
    "the money words for no change, a later date and a date that goes on the calendar",
    trdMoney({ dm: 0, free: 0, on: null, nx: null, gl: null })
      .map(m => m[2])
      .join() === "No change,No change,No change" &&
      trdMoney({ dm: -200, free: -30, on: null, nx: null, gl: null })[0][2] === "$200 less" &&
      /later$/.test(trdMoney({ dm: -200, free: -30, on: null, nx: null, gl: null })[1][2]) &&
      /^On the calendar/.test(trdMoney({ dm: 50, free: null, on: 120, nx: null, gl: { n: "A trip", on: 3 } })[1][2]) &&
      trdMoney({ dm: 50, free: null, on: 120, nx: null, gl: { n: "A trip", on: 3 } })[2][2] ===
        "A trip: on the calendar"
  );
  chk(
    "nothing tapped yet",
    B.done === 0 && B.total === 10 && B.groups.slice(1).every(g => g.rows.every(r => r.cur === null))
  );

  /* ---- the sheet ---- */
  chk(
    "the menu has the row, after the three lines",
    MENU.some(m => m[1] === "tboard") &&
      MENU_GROUPS.some(g => g[0] === "plans" && g[3].indexOf("tboard") === g[3].indexOf("range") + 1)
  );
  X("tboard");
  let h = ov();
  chk(
    "the sheet opens clean on the first move that fits",
    clean(h) && text().indexOf(ms[0].mv.n) >= 0 && /0 of 10 tapped/.test(text()),
    junk(h)
  );
  chk("each move that fits is one chip", (h.match(/data-a="trdmove"/g) || []).length === ms.length);
  X("trdmove", "half");
  h = ov();
  chk("a tap puts another move on the board", kai.x.trd.mv === "half" && /Live on half/.test(text()));
  chk("thirty answers to tap", (h.match(/data-a="trdtap"/g) || []).length === 30);
  chk("the money side shows the numbers", text().indexOf(M[0].v) >= 0 && text().indexOf(M[1].v) >= 0);
  const before = JSON.stringify([derive(kai).nw, goalSim(kai).eraAt[8]]);
  X("trdtap", "2", "s_energy");
  X("trdtap", "0", "p_time");
  chk(
    "two taps are kept for this move and counted",
    kai.x.trd.t.half.s_energy === 2 && kai.x.trd.t.half.p_time === 0 && /2 of 10 tapped/.test(text())
  );
  chk("the tapped answer is marked", (ov().match(/aria-pressed="true"/g) || []).length === 3);
  X("trdtap", "1", "s_energy");
  chk(
    "another answer on the same measure replaces the first",
    kai.x.trd.t.half.s_energy === 1 && trdBoard(kai, "half").done === 2
  );
  X("trdtap", "1", "s_energy");
  chk("a second tap on an answer takes it away", !("s_energy" in kai.x.trd.t.half) && trdBoard(kai, "half").done === 1);
  X("trdtap", "5", "p_time");
  X("trdtap", "1", "nosuch");
  chk(
    "an answer or a measure that is not on the list is not kept",
    kai.x.trd.t.half.p_time === 0 && !("nosuch" in kai.x.trd.t.half)
  );
  chk("a tap changes no number of the plan", JSON.stringify([derive(kai).nw, goalSim(kai).eraAt[8]]) === before);
  X("trdmove", "raise");
  chk(
    "each move keeps its own taps",
    trdBoard(kai, "raise").done === 0 && trdBoard(kai, "half").done === 1 && /0 of 10 tapped/.test(text())
  );
  X("trdmove", "half");
  h = ov();
  chk(
    "no score, no total, no verdict word, no long dash",
    /The board gives no score/.test(text()) &&
      !/\bscore of\b|\btotal score\b|\bbad\b|\bgood\b|\bbetter\b|\bworse\b|mistake|failed|\u2014/i.test(text()) &&
      !/class="[^"]*\b(good|bad)\b/.test(h)
  );
  X("trdmove", "cheaper");
  chk(
    "a one-way door is named on the board",
    /One-way door\./.test(text()) && trdBoard(kai, "cheaper").door === DOORS.cheaper
  );
  X("trdmove", "half");
  X("mvpin", "half");
  chk("Pin this as my move pins it, as in What if", (kai.x.pins || [])[0] === "half" && /Unpin this move/.test(ov()));
  X("mvpin", "half");
  X("trdclear");
  chk("Clear my taps removes the taps of this move only", !kai.x.trd.t.half && /0 of 10 tapped/.test(text()));

  /* ---- from What if ---- */
  X("moves");
  X("mvopen", "raise");
  h = ov();
  chk(
    "the open move in What if has the button to its board, above the pin button",
    /data-a="tboard" data-v="raise"/.test(h) && h.indexOf('data-a="tboard"') < h.indexOf('data-a="mvpin"')
  );
  X("tboard", "raise");
  chk(
    "the button opens the board on that move",
    W.kind === "tboard" && kai.x.trd.mv === "raise" && /Get a 10% raise/.test(text())
  );
  X("tboard", "nosuch");
  chk("a move that is not on the list leaves the board as it is", kai.x.trd.mv === "raise");

  /* ---- a guess, nothing that fits, old saves ---- */
  kai.led = false;
  X("tboard");
  chk("rough numbers: the money side says it is a Guess", /From your numbers \(a Guess\)/.test(text()));
  kai.led = true;
  const old = Object.assign(newChar(), {
    name: "Old",
    led: true,
    placed: true,
    age: 70,
    work: "Retired",
    take: 3000,
    spend: 2500,
  });
  G.chars.push(old);
  G.active = G.chars.length - 1;
  X("tboard");
  h = ov();
  chk("a person with few or no moves that fit: the sheet is clean", clean(h), junk(h));
  G.chars.pop();
  G.active = G.chars.length - 1;

  /* ---- the spreadsheet rows and What's built ---- */
  chk("no taps: no rows in the spreadsheet", trdBook(kai).rows.length === 0 && BOOK_PARTS.includes(trdBook));
  X("tboard", "half");
  X("trdtap", "0", "t_work");
  const K = trdBook(kai);
  chk(
    "with a tap: the move, its three money measures and the tapped one, in words",
    K.rows.length === 5 &&
      K.rows[0].v === "Live on half" &&
      K.rows[4].v === "Fewer" &&
      K.rows[4].label === "Time: Hours of paid work a week"
  );
  X("trdclear");
  const row = btRows().find(x => /^The trade-off board/.test(x.n));
  chk(
    "What's built: the row is built and opens the screen",
    row && row.st === "b" && row.a === "tboard",
    row && row.st
  );
  chk(
    "Find a tool: tradeoff as one word finds it, and trade-off too",
    ["tradeoff", "trade-off", "trade off"].every(w => menuFind(w, MENU).some(m => m[1] === "tboard"))
  );
  X("close");

  G.chars.length = n0;
  G.active = act0;
  G.demo = demo0;
  save();
  go("home");
}
