/* ============================================================================
   SLAM the Game, test: tests/skill-trees.js
   PURPOSE     Examine Skill trees: fifty trees with plain names (run SLAM-GAME-ALL-1, order item 6): each of
               the 25 short trees has five steps, every step opens a screen of the game that draws clean,
               no figure is typed in a step, plain words only; a short tree joins the path only when the
               player picks it, and it does not change the level of an area.
   INPUT       The game scripts, loaded by harness.cjs in the order of index.html. The clock is pinned.
   OUTPUT      One result for each chk() call. The harness prints each failed check.
   DEPENDS ON  tests/harness.cjs. Examines: data/skills2.js, core/engine-trees.js, core/engine-moves.js,
               features/connect.js (cxLink), screens/ui-home.js (treeView).
   ========================================================================= */
{
  pinClock("2026-12-10T15:00:00Z");
  const n0 = G.chars.length,
    act0 = G.active,
    demo0 = G.demo,
    T = Object.keys(SKILLS_SHORT),
    steps = [].concat(...T.map(t => SKILLS[t].skills.map((s, i) => ({ t, i, s, id: t + ":" + i }))));
  chk("50 trees: 25 long and 25 short", Object.keys(SKILLS).length === 50 && T.length === 25);
  chk(
    "each short tree is five whole steps, with a place on the map and one line of what it is",
    T.every(
      t =>
        SKILLS[t].skills.length === 5 &&
        SKILLS[t].skills.every(
          s => s.length === 7 && s.slice(0, 4).every(x => x.length > 3) && EFFT[s[4]] && LEVP[s[5]] && s[6].length === 3
        ) &&
        TREES[t] &&
        REGIONS.some(r => r.id === TREES[t].r) &&
        TREES[t].best &&
        TREE_ONE[t]
    )
  );
  const words = T.map(t =>
    [SKILLS[t].name, TREES[t].best, TREE_ONE[t], SKILLS[t].skills.flat(2).join(" ")].join(" ")
  ).join(" ");
  chk("no figure is typed in a tree", !/[0-9$%]/.test(words), (words.match(/.{20}[0-9$%].{10}/) || [])[0]);
  chk(
    "plain words: no em dash, no verdict word, no telling off",
    !/\u2014|\b(should|must not|lazy|stupid|failure|bad with money|guaranteed)\b/i.test(words),
    (words.match(/.{20}(\u2014|should|guaranteed).{10}/i) || [])[0]
  );
  const names = [].concat(...Object.keys(SKILLS).map(t => SKILLS[t].skills.map(s => s[0].toLowerCase()))),
    twice = steps.map(q => q.s[0].toLowerCase()).filter(x => names.filter(y => y === x).length > 1);
  chk("no step of a short tree has the name of another step", twice.length === 0, twice.join(" | "));
  chk("no tree has the name of another tree", new Set(Object.keys(SKILLS).map(t => SKILLS[t].name)).size === 50);
  chk(
    "each short tree has a way in on How it all connects",
    T.every(t => cxNeeds(t).length >= 1)
  );

  const kai = Object.assign(newChar(), {
    name: "Kai",
    led: true,
    placed: true,
    age: 30,
    ret: 60,
    take: 4200,
    spend: 3600,
    high: "no",
    spends: [{ k: "Home", amt: 1600, s: true }],
    cashes: [{ k: "Checking", amt: 5400, s: true }],
  });
  G.demo = false;
  G.chars.push(kai);
  G.active = G.chars.length - 1;
  D = derive(kai);
  /* every step: its own screen opens, and it draws clean */
  const seen = {},
    bad = [];
  steps.forEach(q => {
    const l = cxLink(q.t, q.i),
      k = l && l.a + "|" + l.v;
    if (!l || l.a !== q.s[6][0] || !l.l) return bad.push(q.id + " no link");
    if (seen[k]) return;
    seen[k] = 1;
    closeSheet();
    X("cxdo", l.v, l.a);
    const h = W ? ov() : app();
    if (h.length < 200 || !clean(h)) bad.push(q.id + " " + k + " " + junk(h));
  });
  closeSheet();
  chk(
    "each of the 125 steps opens a screen of the game, drawn clean",
    steps.length === 125 && !bad.length,
    bad.join(" / ")
  );

  /* the path and the levels */
  const has = () => candidates(kai, D, todayISO()).some(p => SKILLS_SHORT[String(p.id).split(":")[0]]);
  chk("a short tree is not on the path before the player picks it", !has());
  kai.garden = ["student-loans"];
  chk(
    "in focus, its next step is on the path",
    candidates(kai, D, todayISO()).some(p => p.id === "student-loans:0")
  );
  kai.garden = [];
  kai.skills["student-loans:0"] = todayISO();
  chk(
    "one step done: the next one is on the path",
    candidates(kai, D, todayISO()).some(p => p.id === "student-loans:1")
  );
  const lv0 = JSON.stringify([areaLevel(kai, D, "debt"), regionScore(kai, D, "debt")]);
  for (let i = 0; i < 5; i++) kai.skills["borrowing-well:" + i] = todayISO();
  chk(
    "a short tree does not change the level of its area",
    JSON.stringify([areaLevel(kai, D, "debt"), regionScore(kai, D, "debt")]) === lv0
  );
  MP = { r: "debt", t: "borrowing-well" };
  go("map");
  chk(
    "on the map: five levels of one step, finished, and the line that says what a short track is",
    app().includes("Borrowing with open eyes") &&
      app().includes("A short track: one step for each level") &&
      /5 of 5 done/.test(app()) &&
      clean(app()),
    junk(app())
  );
  X("skill", "student-loans:1");
  chk(
    "a step shows what to do, why, and the button of its screen",
    ov().includes("See your plans side by side") && clean(ov()),
    junk(ov())
  );
  closeSheet();
  const wb = WB.find(q => q[1] === "Skill trees");
  chk(
    "What's built: built, and it counts the trees",
    wb && wb[2] === "b" && wb[3]() === true && /^50 trees/.test(wb[4]())
  );

  MP = {};
  go("home");
  G.chars.length = n0;
  G.active = act0;
  G.demo = demo0;
  D = derive(C());
}
