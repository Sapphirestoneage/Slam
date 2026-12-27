/* ============================================================================
   SLAM the Game, test: tests/session-agenda.js
   PURPOSE     Examine A coach's session agenda and checklist (run SLAM-GAME-ALL-1, order item 5): the
               five parts in order, each line read from the person's own game; how money felt shows
               only with the player's switch; the checklist of six lines and its ticks; the one next
               step from the person's own Next Steps; the date of the next session by taps; closing a
               session keeps it and starts a clean checklist; the agenda of another person in the game
               changes that person only; the block in the coach view; no verdict word; the menu row,
               the spreadsheet rows, What's built.
   INPUT       The game scripts, loaded by harness.cjs in the order of index.html. Sample profiles that
               this file makes. The clock is pinned.
   OUTPUT      One result for each chk() call. The harness prints each failed check.
   DEPENDS ON  tests/harness.cjs. Examines: features/agenda.js, screens/ui-sheets.js (coachSheet),
               features/built.js.
   ========================================================================= */
{
  pinClock("2026-12-10T15:00:00Z");
  const n0 = G.chars.length,
    act0 = G.active,
    demo0 = G.demo,
    diary0 = G.coachDiary,
    mk = name =>
      Object.assign(newChar(), {
        name,
        led: true,
        placed: true,
        age: 30,
        ret: 60,
        take: 4200,
        spend: 3600,
        spends: [{ k: "Home", amt: 3600, s: true }],
        cashes: [{ k: "Checking", amt: 5400, s: true }],
      }),
    kai = mk("Kai"),
    ana = mk("Ana");
  G.demo = false;
  G.chars.push(kai, ana);
  const iKai = G.chars.length - 2,
    iAna = G.chars.length - 1;
  G.active = iKai;
  D = derive(kai);
  const text = h => (h || ov()).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");

  /* ---- the agenda ---- */
  G.coachDiary = false;
  let A = agOf(kai, derive(kai));
  chk("five parts, in the order of a session", A.parts.map(p => p.id).join() === "open,back,real,focus,next");
  chk(
    "the player's switch is off: how money felt is not shown, and the agenda says to ask",
    /Feelings are hidden from the coach view\. Ask how money has felt/.test(A.parts[0].lines[0])
  );
  kai.x.wx = { log: [{ at: "2026-12-08", a: [2, 2, 2, 0, 2, 0] }] };
  chk("off, with a reading: still not shown", !/Rough weather/.test(JSON.stringify(agOf(kai, derive(kai)).parts)));
  G.coachDiary = true;
  chk(
    "on: the last reading of Money weather with its day",
    agOf(kai, derive(kai)).parts[0].lines[0] ===
      "Money weather on Dec 8 2026: Rough weather today. Ask what it is made of.",
    agOf(kai, derive(kai)).parts[0].lines[0]
  );
  chk(
    "on, with no reading: it says so and says to ask",
    /No money weather answered yet/.test(agOf(ana, derive(ana)).parts[0].lines[0])
  );
  chk(
    "look back: the first session, and no update of the numbers",
    A.parts[1].lines.join(" ") === "This is the first session kept here. No update of the numbers yet."
  );
  chk(
    "make one number real: the guesses by their names in the game",
    A.guess.includes("take") &&
      A.parts[2].lines[0].startsWith("Still guesses: ") &&
      A.parts[2].lines[0].includes(SHARP_Q.take.toLowerCase()) &&
      !A.parts[2].lines[0].includes(SHARP_Q.spend.toLowerCase())
  );
  chk(
    "one focus: the step of the plan and the line of the next dollar, the same as Home",
    A.parts[3].lines[0] === "The step the plan is on: " + FW_STEP_HEAD[fwStepOf(kai).step] + "." &&
      A.parts[3].lines[1] === fwNextDollarLine(kai)
  );
  chk(
    "one next step: up to three of the person's own Next Steps",
    A.steps.length > 0 &&
      A.steps.length <= 3 &&
      A.steps.join() ===
        candidates(kai, derive(kai), "2026-12-10")
          .slice(0, 3)
          .map(p => p.title)
          .join()
  );
  chk("the checklist has six lines, none ticked", A.of === 6 && A.done === 0 && AG_CHECK.length === 6);

  /* ---- the sheet and the taps ---- */
  X("agenda");
  let h = ov();
  chk(
    "the sheet opens for the person who plays now, clean",
    W.kind === "agenda" &&
      W.o.i === iKai &&
      clean(h) &&
      /Session agenda: Kai/.test(text()) &&
      (h.match(/data-part="/g) || []).length === 5 &&
      (h.match(/data-a="agtick"/g) || []).length === 6,
    junk(h)
  );
  chk("nothing is kept before a tap, and Close this session is off", !kai.x.ag && /data-a="agclose" disabled/.test(h));
  X("agtick", "feel");
  X("agtick", "back");
  chk(
    "two ticks: kept in the person's game with the day",
    kai.x.ag.at === "2026-12-10" && kai.x.ag.ticks.feel && kai.x.ag.ticks.back && /2 of 6/.test(text())
  );
  X("agtick", "back");
  chk("a second tick takes it back", !kai.x.ag.ticks.back && agOf(kai).done === 1);
  X("agtick", "nosuch");
  chk("a line that does not exist changes nothing", Object.keys(kai.x.ag.ticks).join() === "feel");
  X("agstep", 1);
  chk(
    "the one next step: a tap on the second of the three",
    kai.x.ag.step === A.steps[1] && text().includes("Agreed: " + A.steps[1])
  );
  X("agstep", 0);
  chk("another tap changes the step: there is one", kai.x.ag.step === A.steps[0]);
  X("agstep", 9);
  chk("a step that does not exist changes nothing", kai.x.ag.step === A.steps[0]);
  X("agdate", 14);
  chk(
    "by hand: In 2 weeks from Dec 10 is Dec 24",
    kai.x.ag.next === "2026-12-24" && /Set for Dec 24 2026/.test(text())
  );
  X("agdate", 14);
  chk("a second tap takes the date back", kai.x.ag.next === "" && /Not set yet\./.test(text()));
  X("agdate", 28);
  X("agdate", 3);
  chk("by hand: In 4 weeks is Jan 7; days that are not offered change nothing", kai.x.ag.next === "2027-01-07");
  chk(
    "no verdict word, no long dash, no broken number",
    !/\bbad\b|\bgood\b|mistake|wrong|failed|\bbehind\b|should|must|lazy|score|grade|\u2014|\bNaN\b|undefined/i.test(
      text()
    ),
    text().match(
      /\bbad\b|\bgood\b|mistake|wrong|failed|\bbehind\b|should|must|lazy|score|grade|\u2014|\bNaN\b|undefined/i
    )
  );
  chk("a tick changes no number of the plan", kai.take === 4200 && kai.spend === 3600);
  X("agclose");
  chk(
    "Close this session: it is kept with its day, its count, its step and the next date",
    kai.x.ag.past.length === 1 &&
      kai.x.ag.past[0].at === "2026-12-10" &&
      kai.x.ag.past[0].done === 1 &&
      kai.x.ag.past[0].step === A.steps[0] &&
      kai.x.ag.past[0].next === "2027-01-07"
  );
  chk(
    "a clean checklist starts, and the next date stays",
    agOf(kai).done === 0 &&
      kai.x.ag.step === "" &&
      kai.x.ag.next === "2027-01-07" &&
      /Sessions before \(1\)/.test(text()) &&
      /Dec 10 2026: 1 of 6 ticked\. Step: /.test(text())
  );
  X("agclose");
  chk("an empty session is not kept", kai.x.ag.past.length === 1);
  pinClock("2027-01-07T15:00:00Z");
  A = agOf(kai, derive(kai));
  chk(
    "the next session: look back names the last session and its step",
    A.parts[1].lines[0] === "Last session, Dec 10 2026: the step was " + kai.x.ag.past[0].step + "."
  );
  kai.x.ag.past = Array.from({ length: 12 }, (_, i) => ({
    at: "2026-" + String(i + 1).padStart(2, "0") + "-05",
    done: 3,
    step: "",
    next: "",
  }));
  X("agtick", "feel");
  X("agclose");
  chk(
    "at most 12 sessions are kept, the newest last",
    kai.x.ag.past.length === 12 && kai.x.ag.past[11].at === "2027-01-07"
  );
  closeSheet();

  /* ---- another person in the game, and the coach view ---- */
  pinClock("2026-12-10T15:00:00Z");
  X("agenda", iAna);
  chk(
    "Open agenda for another person: the sheet is that person's",
    W.o.i === iAna && /Session agenda: Ana/.test(text())
  );
  X("agtick", "focus");
  chk(
    "a tick there is kept in that person's game only",
    ana.x.ag.ticks.focus === true && !kai.x.ag.ticks.focus && G.active === iKai
  );
  closeSheet();
  X("coach");
  h = ov();
  chk(
    "the coach view has one line for each person with the count, the next session and Open agenda",
    clean(h) &&
      /data-fid="ag:coach"/.test(h) &&
      (h.match(/data-agrow="/g) || []).length === G.chars.length &&
      new RegExp('data-a="agenda" data-v="' + iAna + '"').test(h),
    junk(h)
  );
  chk(
    "the line of each person: Ana 1 of 6, not set; Kai with the date",
    /Ana : 1 of 6 ticked, next session not set/.test(text()) &&
      /Kai : 0 of 6 ticked, next session Jan 7 2027/.test(text()),
    text().slice(0, 600)
  );
  chk(
    "the block sits under the title, and the rest of the coach view is still there",
    h.indexOf('data-fid="ag:coach"') < h.indexOf("Own minus owe") && /Show diary to coach/.test(h)
  );
  closeSheet();

  /* ---- the spreadsheet, the menu, What's built ---- */
  const B = agBook(ana);
  chk(
    "the spreadsheet: the count, the step, the next session, the sessions before",
    B.rows.find(r => r.id === "ag_done").v === 1 &&
      B.rows.find(r => r.id === "ag_next").note === "Not set yet" &&
      agBook(mk("New")).rows.length === 0 &&
      BOOK_PARTS.includes(agBook)
  );
  chk(
    "the menu row is in Coach, right after Coaching session",
    (g => g.indexOf("agenda") === g.indexOf("session") + 1)(MENU_GROUPS.find(g => g[0] === "coach")[3]) &&
      MENU.some(m => m[1] === "agenda")
  );
  chk(
    "find words: agenda, checklist",
    ["agenda", "checklist"].every(w => MENU_WORDS.agenda.includes(w))
  );
  const wb = WB.find(r => r[1] === "A coach's session agenda and checklist");
  chk(
    "What's built: the row is built, and its probe finds the parts",
    wb && wb[2] === "b" && wb[3]() === true,
    wb && wb[2]
  );

  /* ---- a profile with no numbers ---- */
  const nobody = newChar();
  nobody.take = 0;
  nobody.spend = 0;
  G.chars.push(nobody);
  G.active = G.chars.length - 1;
  D = derive(nobody);
  X("agenda");
  chk(
    "no numbers: the sheet opens clean",
    clean(ov()) && (ov().match(/data-part="/g) || []).length === 5 && !/\bNaN\b|undefined/.test(text()),
    junk(ov())
  );
  closeSheet();

  G.chars.length = n0;
  G.active = act0;
  G.demo = demo0;
  G.coachDiary = diary0;
  D = derive(C());
}
