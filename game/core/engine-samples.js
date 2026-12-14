/* ============================================================================
   SLAM the Game: core/engine-samples.js
   PURPOSE     The sample characters. All persons are invented.
   OUTPUT      1 functions. Names: sampleChars.
   DEPENDS ON  core/engine.js and the files before it. This file was a part of
               core/engine.js until 2026-12-11: the browser loads it right after, in the old
               order, so each name is found as before.
   RULES       The same rules as core/engine.js: no DOM, plain data in and out.
   ========================================================================= */
function sampleChars(today) {
  const mk = (o, months) => {
    const c = newChar(o);
    delete c.start;
    c.payKnown = true;
    c.placed = true;
    c.debts = o.debts || [];
    rowsFromNumbers(c, o.incs);
    c.demo = true;
    let d = derive(c);
    c.confEra = d.rawEra;
    c.peakEra = d.rawEra;
    const start = Object.assign({}, o.start || {});
    for (let i = months; i >= 0; i--) {
      const t = i / months,
        cc = Object.assign({}, c);
      ["debt", "inv", "months", "spend", "take"].forEach(k => {
        if (start[k] !== undefined) cc[k] = Math.round((c[k] + (start[k] - c[k]) * t) * 100) / 100;
      });
      cc.confEra = null;
      cc.led = false;
      const dd = derive(cc);
      const s = snapshot(cc, dd, addDays(today, -30 * i - 2), true);
      c.hist.push(s);
    }
    const feels = ["Okay", "Tight", "Okay", "Proud", "Stressed", "Okay", "Calm", "Okay", "Proud", "Okay"];
    for (let i = 9; i >= 1; i--)
      c.diary.push({ d: addDays(today, -i), feel: feels[i], what: ["Nothing much"], win: "Just showed up", note: "" });
    c.lastDaily = addDays(today, -1);
    c.streak = 9;
    c.calib = [72, 81, 88, 90, 93];
    for (let i = 4; i >= 1; i--)
      c.paydays.push({ d: addDays(today, -14 * i), score: i > 2 ? 50 : 100, quiz: i % 2 === 0 });
    c.badges.push({ id: "firstnode", label: "First step mastered", d: addDays(today, -60) });
    return c;
  };
  return [
    mk(
      {
        name: "Maya (sample)",
        age: 27,
        ret: 60,
        take: 4200,
        spend: 3600,
        months: 0.5,
        inv: 2000,
        debt: 9000,
        high: "yes",
        match: "yes",
        tax: "no",
        work: "First job",
        home: "Renting",
        rel: "Single, seeking",
        intent: "Partnered",
        element: "Fire",
        want: "saver",
        nodes: { cd_list: 1, cd_auto: 1, sf_buffer: 1 },
        muscles: { 8: "done", 12: "done" },
        debts: [{ k: "Credit card balance", amt: 9000, high: true }],
        accts: ["Checking", "Savings", "Retirement plan at work"],
        payNext: today,
        garden: [],
        start: { debt: 12400, months: 0.1, inv: 800 },
      },
      5
    ),
    mk(
      {
        name: "Sam (sample)",
        age: 24,
        ret: 62,
        payFreq: "It varies",
        steady: "Changes month to month",
        take: 2600,
        low: 1400,
        spend: 1700,
        moveOut: 1500,
        months: 1,
        inv: 500,
        debt: 3000,
        high: "no",
        match: "no match offered",
        tax: "no",
        work: "Self-employed",
        home: "With family",
        rel: "Single by choice",
        intent: "Single by choice",
        element: "Water",
        drive: "Freedom and fun",
        want: "saver",
        adv: "Low cost of living",
        incs: [
          { k: "Side gigs", amt: 1500, s: true },
          { k: "My own business", amt: 1100, s: true },
        ],
        debts: [{ k: "Owed to family or friends", amt: 3000, high: false }],
        live: ["Parents or family"],
        accts: ["Checking", "Savings"],
        nodes: { cd_list: 1, cd_auto: 1, sf_buffer: 1, cd_method: 1, cd_stop: 3, cd_apr: 1, cd_first: 1 },
        payNext: addDays(today, 3),
        start: { debt: 5200, months: 0.2, inv: 0 },
      },
      5
    ),
    mk(
      {
        name: "Dev (sample)",
        age: 41,
        ret: 60,
        take: 9800,
        spend: 5600,
        months: 9,
        inv: 520000,
        debt: 0,
        high: "no",
        match: "yes",
        tax: "yes",
        work: "Established",
        home: "Owning",
        rel: "Married",
        intent: "Married",
        samePage: "Yes",
        deps: "Kids",
        element: "Earth",
        drive: "Feeling secure",
        want: "free",
        live: ["A partner", "Kids"],
        share: "A partner",
        accts: ACCT_KINDS.slice(),
        nodes: {
          cd_list: 1,
          cd_auto: 1,
          cd_method: 1,
          cd_stop: 3,
          cd_apr: 1,
          cd_first: 1,
          cd_full: 3,
          cd_740: 1,
          sf_buffer: 1,
          sf_hysa: 1,
          sf_deduct: 1,
          sf_renters: 1,
          sf_disab: 1,
          sf_benef: 1,
        },
        muscles: { 0: "done", 4: "done", 8: "done", 11: "done", 12: "done" },
        garden: ["main-path", "tax-strategy"],
        skills: { "main-path:0": today, "main-path:1": today, "main-path:2": today, "tax-strategy:0": today },
        payNext: addDays(today, 6),
        start: { inv: 452000, months: 8 },
      },
      5
    ),
  ];
}
