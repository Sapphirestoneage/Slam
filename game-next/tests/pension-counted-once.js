/* ============================================================================
   SLAM the Game, test: tests/pension-counted-once.js
   PURPOSE     Examine the retirement number of a player with two payments that start later (Social Security
               and a pension): each year of life after work is counted one time. Until Dec 27 2026 the years
               before each payment were filled on their own, so the same dollars were counted twice and a
               larger pension could raise the number. Ben by hand; the rules that must hold over a grid of
               players, ages and amounts; the number of a player with one payment, or none, is the old one.
   INPUT       The game scripts, loaded by harness.cjs in the order of index.html. Invented players.
   OUTPUT      One result for each chk() call. The harness prints each failed check.
   DEPENDS ON  tests/harness.cjs. Examines: core/engine-life.js (fiYears, fiNeed, goalSim),
               core/engine-derive.js (derive).
   ========================================================================= */
{
  const row = (k, amt, o) => Object.assign({ k, amt, s: true }, o),
    P = {
      ana: { age: 26, ret: 60, take: 3100, spend: 2900, inv: 0, debt: 7800, months: 0 },
      ben: { age: 38, ret: 60, take: 5600, spend: 4300, inv: 120000, debt: 9000, months: 14000 / 4300 },
      cora: { age: 61, ret: 66, take: 6200, spend: 4400, inv: 640000, debt: 0, high: "no", months: 40000 / 4400 },
    },
    debts = {
      ana: [row("Credit card", 7800, { rate: 26, high: true, pay: 190 })],
      ben: [row("Student loan", 9000, { rate: 5, pay: 180 })],
      cora: [],
    },
    make = (k, x) => {
      const c = Object.assign(newChar(), JSON.parse(JSON.stringify(P[k])), {
        name: k,
        led: true,
        debts: JSON.parse(JSON.stringify(debts[k])),
      });
      c.cashes = c.months > 0 ? [row("Savings", Math.round(c.months * c.spend))] : [];
      c.invs = c.inv > 0 ? [row("Retirement plan at work", c.inv)] : [];
      c.spends = [row("Home", c.spend)];
      c.x = Object.assign({}, x);
      return c;
    },
    pen = (amt, age) => (amt > 0 ? { pen: { amt, age: age || 65 } } : {}),
    need = (k, amt) => Math.round(derive(make(k, pen(amt))).fi);

  /* ---- Ben by hand, $4,000 a month from 65 ---- */
  const ben = make("ben", pen(4000)),
    ss = passives(ben).ss;
  /* 38 to 65: 27 years of 4,300 x 12 = 51,600. A dollar a year for 27 years at 4% is (1 - 1.04^-27) / 0.04 = 16.3296
     today: 842,607. 65 to 67: the pension pays 4,000 of the 4,300, so 300 x 12 = 3,600 for two years. For 29 years a
     dollar is worth 16.9837, less the first 27: 0.6541, so 2,355. From 67 the pension and Social Security pay it all.
     842,607 + 2,355 = 844,962, to the dollar with the parts not rounded: 844,961.
     His student loan (Dec 27 2026: a debt payment counts until the debt is gone). The 180 is inside the 4,300, and 9,000 at
     5% ends in -ln(1 - 9,000 x 0.0041667 / 180) / ln(1.0041667) = 56.2, month 57. So 2,160 a year is not needed from 4.75
     to 27 years: 16.3296 less 4.2491 = 12.0805, or 26,094; and in the two years of 300 a month, 180 less: 0.6541 x 2,160 =
     1,413. 844,961 - 26,094 - 1,413 = 817,454, with the parts not rounded: 817,455. */
  chk("Ben gets Social Security in this plan, so from 67 nothing is left to pay", ss + 4000 > 4300, ss);
  chk("Ben by hand, a pension of $4,000 a month from 65: $817,455", need("ben", 4000) === 817455, need("ben", 4000));
  const Y = fiYears(ben, 38);
  chk(
    "Ben's years: 4.75 with 4,300 to pay, then 4,120 to 65, two years with 120, then nothing",
    Y.length === 4 &&
      Y.map(s => s.gap).join() === "4300,4120,120,0" &&
      Y.map(s => s.n1).join() === "4.75,27,29,Infinity",
    JSON.stringify(Y)
  );
  const steps = [0, 2000, 3000, 4000].map(a => need("ben", a));
  chk(
    "Ben, no pension, $2,000, $3,000, $4,000: each one lower than the one before",
    steps.join() === "1029749,833154,825305,817455",
    steps
  );

  /* ---- with one payment, or none, the number is the one of before ---- */
  const before = (c, age) => {
    const p = passives(c),
      pv = n => (n <= 0 ? 0 : (1 - Math.pow(1 + SWR, -n)) / SWR),
      from = p.ss > 0 ? 67 : p.pen ? p.pen.age : age,
      amt = p.ss > 0 ? p.ss : p.pen ? p.pen.amt : 0;
    return (Math.max(0, c.spend - amt) * 12) / SWR + pv(from - age) * Math.min(amt, c.spend) * 12;
  };
  let one = 0;
  const moved = [];
  Object.keys(P).forEach(k =>
    [22, 38, 55, 63, 66, 70].forEach(age =>
      [
        { ss: 0 },
        { ss: 0.5 },
        { ss: 1 },
        Object.assign({ ss: 0 }, pen(1500, 60)),
        Object.assign({ ss: 0 }, pen(6000, 70)),
      ].forEach(x => {
        const c = make(k, x);
        c.age = age;
        c.ret = Math.max(age, 62);
        c.debts = []; /* this rule is about what comes in: no debt payment ends */
        one++;
        if (Math.abs(before(c, age) - fiNeed(c, age)) > 0.5) moved.push([k, age, JSON.stringify(x)]);
      })
    )
  );
  chk("Social Security only, a pension only, or neither: not one dollar moved", one === 90 && !moved.length, moved[0]);

  /* ---- the rules, over a grid ---- */
  const bad = {},
    hit = (k, i) => (bad[k] = bad[k] || i.join(" ")),
    when = c => {
      const m = goalSim(c).eraAt[8];
      return m == null ? Infinity : m;
    };
  let n = 0;
  Object.keys(P).forEach(k =>
    [0, 0.5, 0.75, 1].forEach(share =>
      [24, 38, 55, 63].forEach(age => {
        const at = x => {
            const c = make(k, Object.assign({ ss: share }, x));
            c.age = age;
            c.ret = Math.max(age, 62);
            return c;
          },
          none = fiNeed(at({ ss: 0 }), age),
          early = {};
        [55, 60, 65, 67, 70].forEach(from => {
          let last = [Infinity, Infinity];
          [0, 500, 1500, 2500, 4000, 6000].forEach(amt => {
            const c = at(pen(amt, from)),
              now = [fiNeed(c, age), when(c)],
              id = [k, share, age, from, amt];
            n++;
            if (now[0] > last[0] + 0.01) hit("a larger pension raises the number", id);
            if (now[1] > last[1]) hit("a larger pension makes the date later", id);
            if (now[0] > none + 0.01) hit("the number is above the one with no other income", id);
            if (early[amt] && (early[amt][0] > now[0] + 0.01 || early[amt][1] > now[1]))
              hit("a pension that starts sooner raises the number or the date", id);
            const more = at(Object.assign(pen(amt, from), { ss: Math.min(1, share + 0.25) }));
            if (fiNeed(more, age) > now[0] + 0.01 || when(more) > now[1])
              hit("more Social Security raises the number or the date", id);
            early[amt] = now;
            last = now;
          });
        });
      })
    )
  );
  chk("the grid ran: 3 players, 4 shares, 4 ages, 5 start ages, 6 amounts", n === 1440, n);
  [
    "a larger pension raises the number",
    "a larger pension makes the date later",
    "a pension that starts sooner raises the number or the date",
    "more Social Security raises the number or the date",
    "the number is above the one with no other income",
  ].forEach(k => chk("never: " + k, !bad[k], bad[k]));

  /* ---- a payment that ends, next to one that starts ---- */
  const cora = make("cora", Object.assign({ ss: 0, ends: [{ k: "Mortgage", amt: 1500, yrs: 10 }] }, pen(3500, 62)));
  /* by hand at 61: one year of 4,400; years 2 to 10: 4,400 - 3,500 = 900; after that 2,900 is less than the pension.
     4,400 x 12 x 0.961538 = 50,769. 900 x 12 x (8.110896 - 0.961538) = 77,213. Together 127,982. */
  chk(
    "a loan that ends after the pension starts, by hand: $127,982",
    Math.round(fiNeed(cora, 61)) === 127982,
    fiNeed(cora, 61)
  );
}
