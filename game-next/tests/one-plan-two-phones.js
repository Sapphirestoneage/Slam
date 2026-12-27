/* ============================================================================
   SLAM the Game, test: tests/one-plan-two-phones.js
   PURPOSE     Examine One plan, two phones: each person signs in to their own account, and two people change
               one plan. The parts of a person, the first look, two parts changed on two phones, one part
               changed on both (the later write stays, a note keeps both values, one tap puts the other one
               back), no connection, a database that does not have the tables yet, a removed part, leaving,
               the invite link, and a game with no account that works as before.
   INPUT       The game scripts, loaded by harness.cjs in the order of index.html. A stand-in for the
               database that this file makes (DUO.io): it follows the rules of
               supabase/migrations/20261227100000_together_plans.sql, whose real doors are tried in
               test/doors-together.test.js. Two phones are two accounts, each with its own person and its
               own memory of the plan.
   OUTPUT      One result for each chk() call. The harness prints each failed check.
   DEPENDS ON  tests/harness.cjs. Examines: account/duo.js, features/twophones.js, and their calls in
               screens/ui.js, screens/ui-home.js, screens/profiles.js, account/supa.js, account/door.js,
               account/cloud.js, features/built.js.
   ========================================================================= */
(async () => {
  const n0 = G.chars.length,
    act0 = G.active,
    demo0 = G.demo,
    supa0 = Object.assign({}, SUPA),
    R = r => Object.assign({ s: true }, r),
    kai = Object.assign(newChar(), {
      name: "Our home",
      led: true,
      placed: true,
      age: 30,
      take: 4200,
      spend: 3600,
      inv: 20000,
      incs: [R({ k: "A main job", amt: 4200 })],
      spends: [R({ k: "Home", amt: 1800 }), R({ k: "Food", amt: 1200 })],
      x: { es: { a: 1 }, plan: [{ id: "t1", st: "open" }] },
    });

  /* ---- the stand-in for the database ---- */
  const DB = {
    plans: {},
    members: {},
    fields: {},
    invites: {},
    t: Date.parse("2026-12-27T10:00:00Z"),
    down: false,
    missing: false,
    puts: 0,
  };
  const tick = () => new Date((DB.t += 1000)).toISOString(),
    who = () => SUPA.uid,
    gate = () => {
      if (DB.missing) throw { code: "PGRST202", message: "Could not find the function public.make_together" };
      if (DB.down) throw new Error("Failed to fetch");
    },
    member = p => {
      if (!(DB.members[p] || {})[who()]) throw new Error("not your plan");
    };
  const io = {
    make: async (name, mine) => {
      gate();
      const p = "plan" + (Object.keys(DB.plans).length + 1);
      DB.plans[p] = { id: p, name };
      DB.members[p] = { [who()]: mine };
      DB.fields[p] = {};
      return p;
    },
    invite: async p => {
      gate();
      member(p);
      const c = ("c" + Object.keys(DB.invites).length + "0".repeat(32)).slice(0, 32);
      DB.invites[c] = { p, used: null };
      return c;
    },
    join: async (code, mine) => {
      gate();
      const i = DB.invites[code];
      if (!i || i.used) throw new Error("this code is used, too old or unknown");
      i.used = who();
      DB.members[i.p][who()] = mine;
      return i.p;
    },
    put: async (p, changes) => {
      gate();
      member(p);
      DB.puts++;
      const t = tick();
      Object.keys(changes).forEach(k => {
        const f = DB.fields[p][k],
          v = JSON.parse(JSON.stringify(changes[k]));
        if (f && JSON.stringify(f.value) === JSON.stringify(v)) return;
        DB.fields[p][k] = {
          key: k,
          value: v,
          changed_by: who(),
          changed_at: t,
          prev: f ? f.value : null,
          prev_by: f ? f.changed_by : null,
        };
      });
      return t;
    },
    leave: async p => {
      gate();
      if (DB.members[p]) delete DB.members[p][who()];
      if (DB.members[p] && !Object.keys(DB.members[p]).length) {
        delete DB.plans[p];
        delete DB.fields[p];
        delete DB.members[p];
      }
    },
    plan: async p => {
      gate();
      member(p);
      return DB.plans[p];
    },
    members: async p => {
      gate();
      member(p);
      return Object.keys(DB.members[p]).map(u => ({ user_id: u, name: DB.members[p][u] }));
    },
    rows: async (p, since) => {
      gate();
      member(p);
      return Object.values(DB.fields[p])
        .filter(f => !since || f.changed_at > since)
        .sort((a, b) => (a.changed_at < b.changed_at ? -1 : 1))
        .map(f => JSON.parse(JSON.stringify(f)));
    },
  };
  /* A phone: one account, its own people and its own memory of the plan. use() makes it the phone in hand: the
     game then holds the people of that phone only, with the last one on screen. */
  const base = G.chars.slice(0, n0),
    phone = (uid, email, chars) => ({ uid, email, store: {}, chars: chars || [] }),
    A = phone("user-a", "dana@example.com", [kai]),
    B = phone("user-b", "sam.lee@example.com"),
    hold = ph => {
      G.chars = base.concat(ph.chars);
      G.active = G.chars.length - 1;
    },
    use = ph => {
      SUPA.on = true;
      SUPA.sb = {};
      SUPA.uid = ph.uid;
      SUPA.email = ph.email;
      SUPA.as = null;
      DUO.store = ph.store;
      DUO.err = "";
      hold(ph);
    },
    signOut = () => {
      SUPA.on = false;
      SUPA.sb = null;
      SUPA.uid = null;
      DUO.store = {};
    },
    /* a tap can start a round in the background: wait until it is over */
    settle = async () => {
      for (let i = 0; i < 200 && Object.values(DUO.busy).some(Boolean); i++) await new Promise(r => setTimeout(r, 2));
      await new Promise(r => setTimeout(r, 2));
    },
    tap = async (a, v) => {
      X(a, v);
      await settle();
    };
  DUO.quiet = true; /* no round starts by itself in this file; each round is called by name */
  DUO.io = io;

  /* ---- 1. the parts of a person ---- */
  const F = duoFlat(kai);
  chk(
    "parts: the name, the stamp and the mark stay on the device",
    !("name" in F) && !("mod" in F) && !("shared" in F) && !("demo" in F)
  );
  chk(
    "parts: the last taps and the numbers of the last visit stay on the device",
    !("x.trail" in duoFlat({ x: { trail: [1], wb: { d: 1 }, lastOpen: 5, es: 1 } })) &&
      Object.keys(duoFlat({ x: { trail: [1], wb: {}, lastOpen: 5, es: 1 } })).join() === "x.es"
  );
  chk("parts: one top-level field is one part", F.take === 4200 && Array.isArray(F.spends));
  chk("parts: the bag x is cut one level deeper", "x.es" in F && "x.plan" in F && !("x" in F));
  chk(
    "signature: the order of the keys does not count",
    duoSig({ a: 1, b: [1, { c: 2, d: 3 }] }) === duoSig({ b: [1, { d: 3, c: 2 }], a: 1 })
  );
  chk("signature: a changed value counts", duoSig({ a: 1 }) !== duoSig({ a: 2 }));
  const t1 = { x: { a: 1 }, take: 1 };
  duoPut(t1, "x.b", { z: 2 });
  duoPut(t1, "x.a", undefined);
  duoPut(t1, "take", 5);
  duoPut(t1, "name", "No");
  duoPut(t1, "x", undefined);
  chk("parts: an empty bag is no part, and the bag itself is never removed", !("x" in duoFlat({ x: {} })) && !!t1.x);
  chk(
    "put: a part of the bag, a removed part, a plain part; never the name",
    t1.x.b.z === 2 && !("a" in t1.x) && t1.take === 5 && !("name" in t1)
  );
  chk(
    "the link: letters and digits only, 20 to 64",
    duoJoinClean("ABCDEFGHIJ0123456789") === "abcdefghij0123456789" &&
      duoJoinClean("short") === "" &&
      duoJoinClean("abc<script>defghijklmnopqrs") === ""
  );
  chk(
    "the link: the code goes on the address of this page",
    duoLink("abcdefghij0123456789", "https://x.test/game/?a=1#b") === "https://x.test/game/?join=abcdefghij0123456789"
  );
  chk(
    "words: a part has a plain name, and an unknown part a calm one",
    duoLabel("months") === "Emergency fund" && duoLabel("x.zz") === "A part of the plan"
  );

  /* ---- 2. a game with no account works as before ---- */
  G.demo = false;
  hold(A);
  signOut();
  const asks0 = netAsks.length;
  save();
  chk("no account: the state is guest", duoState() === "guest", duoState());
  DUO.quiet = false;
  save();
  chk("no account: a save starts no round", DUO.timer == null && DB.puts === 0);
  DUO.quiet = true;
  chk(
    "no account: nothing is sent or read",
    (await duoSyncAll()) === 0 && (await duoSync(kai)) === null && netAsks.length === asks0
  );
  await tap("duo");
  chk("no account: the sheet draws clean", clean(ov()), junk(ov()));
  chk(
    "no account: one calm card and the way to an account",
    /each person needs their own free account/.test(ov()) && /stays as it is/.test(ov())
  );
  chk("no account: Home has no row of this feature", !/duo:home/.test(app()));
  X("close");
  G.demo = true;
  chk("the sample game: the state is demo", duoState() === "demo");
  G.demo = false;

  /* ---- 3. Dana shares the plan ---- */
  use(A);
  chk("signed in, not shared: the state is solo", duoState() === "solo");
  await tap("duo");
  chk(
    "solo: the three lines, and what the other person sees",
    /own account/.test(ov()) && /sees everything in <b>Our home<\/b>/.test(ov()) && clean(ov()),
    junk(ov())
  );
  await ACT.duoshare();
  const pid = kai.shared && kai.shared.id;
  chk("share: the person is a shared plan", !!pid && duoState() === "shared");
  chk(
    "share: each part went to the database",
    Object.keys(DB.fields[pid]).length === Object.keys(duoFlat(kai)).length && DB.fields[pid].take.value.v === 4200
  );
  chk("share: the name comes from the email address", DB.members[pid]["user-a"] === "Dana");
  chk(
    "share: the sheet shows the link, one use, 7 days",
    /\?join=c0/.test(ov()) && /one time, for 7 days/.test(ov()) && clean(ov()),
    junk(ov())
  );
  X("duocopy");
  chk("share: Copy the link says Copied", /Copied ✓/.test(ov()));
  const code = W.code;
  X("close");
  chk("share: a round with no change writes nothing", (await duoSync(kai)).sent === 0);

  /* ---- 4. Sam joins on a second phone ---- */
  use(B);
  const sam = await duoJoin(code, "Sam");
  B.chars = sam ? [sam] : [];
  chk(
    "join: the plan came in as one more person, and it is on screen",
    !!sam && G.chars[G.active] === sam && sam.shared.id === pid && sam.name === "Our home",
    sam && sam.name
  );
  chk(
    "join: the values of the plan, not the defaults",
    sam.take === 4200 &&
      sam.spend === 3600 &&
      sam.spends.length === 2 &&
      sam.x.plan[0].id === "t1" &&
      sam.placed === true
  );
  chk("join: a first look writes no note", duoMem(pid).notes.length === 0);
  chk("join: the code is used up", (await duoJoin(code, "Pat")) === null && DUO.err === "code");
  /* the same test game holds both people; each phone works on its own person */
  const put0 = DB.puts;
  chk("join: nothing waits", duoWaiting(sam) === 0 && (await duoSync(sam)).sent === 0 && DB.puts === put0);

  /* ---- 5. two different parts on two phones ---- */
  use(A);
  kai.take = 4500;
  use(B);
  sam.months = 3;
  const rb = await duoSync(sam);
  use(A);
  const ra = await duoSync(kai);
  use(B);
  const rb2 = await duoSync(sam);
  chk(
    "two parts: each phone has both changes",
    kai.take === 4500 && kai.months === 3 && sam.take === 4500 && sam.months === 3,
    JSON.stringify([ra, rb, rb2])
  );
  chk("two parts: no part was changed by both", ra.both === 0 && rb.both === 0 && rb2.both === 0);
  chk(
    "two parts: Sam's phone has a note with Dana's name",
    duoMem(pid).notes[0].kind === "theirs" &&
      duoWho(pid, duoMem(pid).notes[0].by) === "Dana" &&
      duoMem(pid).notes[0].key === "take"
  );
  use(A);
  chk(
    "two parts: Dana's phone has a note with Sam's name",
    duoMem(pid).notes[0].key === "months" && duoWho(pid, duoMem(pid).notes[0].by) === "Sam"
  );
  go("home");
  chk("Home: one slim row says who changed what", /duo:home/.test(app()) && /Sam changed Emergency fund/.test(app()));
  await tap("duo");
  chk(
    "the sheet: the people, the status, the note with its button",
    /Dana <span class="tiny muted">\(you\)/.test(ov()) &&
      /Sam/.test(ov()) &&
      /Both phones have the same plan/.test(ov()) &&
      /Sam changed <b>Emergency fund<\/b> to 3/.test(ov()) &&
      /Put .* back/.test(ov()) &&
      clean(ov()),
    junk(ov())
  );
  X("close");
  go("home");
  chk("Home: the row goes away after a look", !/duo:home/.test(app()));

  /* a small mark of a feature comes in with no note */
  use(B);
  const nn = duoMem(pid).notes.length;
  use(A);
  kai.x.zz = { seen: 1 };
  await duoSync(kai);
  use(B);
  await duoSync(sam);
  chk("a part with no plain name comes in, with no note", sam.x.zz.seen === 1 && duoMem(pid).notes.length === nn);

  /* ---- 6. the same part on both phones ---- */
  use(A);
  kai.spend = 4000;
  await duoSync(kai);
  use(B);
  sam.spend = 3900; /* Sam changed it before the phone heard of Dana's change */
  const r6 = await duoSync(sam);
  chk(
    "one part, two people: the write that arrives last stays",
    DB.fields[pid].spend.value.v === 3900 && sam.spend === 3900 && r6.both === 1
  );
  chk(
    "one part, two people: the database keeps the value before",
    DB.fields[pid].spend.prev.v === 4000 && DB.fields[pid].spend.prev_by === "user-a"
  );
  const nb = duoMem(pid).notes[0];
  chk(
    "one part, two people: Sam's note keeps both values",
    nb.kind === "both" && duoUnwrap(nb.theirs) === 4000 && duoUnwrap(nb.mine) === 3900
  );
  chk(
    "one part, two people: the words name both, with no verdict",
    /You and Dana both changed <b>Spending each month<\/b>\. Yours is kept: \$3,900\. Dana's was \$4,000\./.test(
      duoNoteLine(nb, pid)
    ) && /Use Dana's: \$4,000/.test(duoNoteLine(nb, pid)),
    duoNoteLine(nb, pid)
  );
  use(A);
  await duoSync(kai);
  const na = duoMem(pid).notes[0];
  chk(
    "one part, two people: Dana's phone takes Sam's value and says so",
    kai.spend === 3900 && na.kind === "theirs" && duoUnwrap(na.mine) === 4000
  );
  chk(
    "one part, two people: Dana's own number is one tap away",
    /Sam changed <b>Spending each month<\/b> to \$3,900\. Before: \$4,000\./.test(duoNoteLine(na, pid)) &&
      /Put \$4,000 back/.test(duoNoteLine(na, pid)),
    duoNoteLine(na, pid)
  );
  await tap("duo");
  X("duouse", na.id);
  chk(
    "put it back: the number is back on this phone, and the note says Done",
    kai.spend === 4000 && /Done ✓/.test(ov())
  );
  X("close");
  await duoSync(kai);
  use(B);
  await duoSync(sam);
  chk(
    "put it back: it reaches the other phone, with a note",
    sam.spend === 4000 && duoMem(pid).notes[0].kind === "theirs" && duoUnwrap(duoMem(pid).notes[0].mine) === 3900
  );
  await tap("duo");
  X("duouse", nb.id);
  chk(
    "an older note of a part that changed again has no button, and a tap on it changes nothing",
    sam.spend === 4000 &&
      !duoNoteLive(sam, duoMem(pid), nb) &&
      duoNoteLive(sam, duoMem(pid), duoMem(pid).notes[0]) &&
      /Spending each month changed again after this\./.test(duoNoteLine(nb, pid, Date.now(), false)) &&
      !/data-a="duouse"/.test(duoNoteLine(nb, pid, Date.now(), false)) &&
      !ov().includes('data-v="' + nb.id + '"') &&
      ov().includes('data-v="' + duoMem(pid).notes[0].id + '"'),
    junk(ov())
  );
  X("close");

  /* ---- 7. no connection: the change waits and goes out after ---- */
  DB.down = true;
  sam.inv = 25000;
  const r7 = await duoSync(sam);
  chk(
    "no connection: the change stays on the phone and waits",
    sam.inv === 25000 && r7.err === "offline" && duoWaiting(sam) === 1 && DB.fields[pid].inv.value.v === 20000
  );
  await tap("duo");
  chk(
    "no connection: the sheet says that it waits, in calm words",
    /1 change waits to go to the other phone\. It goes when this phone is back online\./.test(ov()) &&
      (ov().match(/back online/g) || []).length === 1 &&
      clean(ov()),
    junk(ov())
  );
  X("close");
  DB.down = false;
  const r7b = await duoSync(sam);
  chk(
    "back online: the change goes out",
    r7b.sent === 1 && DB.fields[pid].inv.value.v === 25000 && duoWaiting(sam) === 0 && DUO.err === ""
  );
  use(A);
  await duoSync(kai);
  chk("back online: it reaches the other phone", kai.inv === 25000);

  /* ---- 8. a removed part, and a list ---- */
  delete kai.x.es;
  kai.spends = kai.spends.concat([R({ k: "Fun", amt: 300 })]);
  await duoSync(kai);
  use(B);
  await duoSync(sam);
  chk("a removed part is removed on the other phone", !("es" in sam.x) && DB.fields[pid]["x.es"].value.d === 1);
  chk("a list goes over whole", sam.spends.length === 3 && sam.spends[2].k === "Fun");

  /* ---- 9. a new device of Dana, with an old copy: the database wins, nothing old goes out ---- */
  use(A);
  const A2 = phone("user-a", "dana@example.com"),
    old = Object.assign(JSON.parse(JSON.stringify(kai)), { take: 1111, spend: 2222 });
  use(A2);
  const put9 = DB.puts,
    r9 = await duoSync(old);
  chk(
    "a first look on a device: the plan of the database wins",
    old.take === 4500 && old.spend === 4000 && r9.sent === 0 && DB.puts === put9
  );

  /* ---- 10. the database does not have the tables yet ---- */
  use(A);
  const lone = Object.assign(newChar(), { name: "Solo", placed: true, led: true });
  A.chars = [kai, lone];
  hold(A);
  DB.missing = true;
  await tap("duo");
  await ACT.duoshare();
  chk(
    "not switched on: the person is not marked as shared",
    !lone.shared && DUO.off === true && duoState() === "waits"
  );
  chk(
    "not switched on: one calm line, and the game is as it was",
    /not switched on yet\. Your game works as before/.test(ov()) && clean(ov()),
    junk(ov())
  );
  X("close");
  DB.missing = false;
  DUO.off = false;
  DUO.err = "";
  A.chars = [kai];
  hold(A);

  /* ---- 11. the invite link, before and after the sign-in ---- */
  const store = { m: {}, getItem: k => (k in store.m ? store.m[k] : null), setItem: (k, v) => (store.m[k] = v) };
  chk(
    "the link: the code is kept from the address",
    duoJoinKeep("?join=ABCDEFGHIJ0123456789&x=1", store) === "abcdefghij0123456789" &&
      store.m.slam_join === "abcdefghij0123456789"
  );
  chk(
    "the link: an address with no code keeps nothing",
    duoJoinKeep("?ref=abc", { setItem: () => chk("kept", false) }) === ""
  );
  chk("the sign-up screen: no line with no invite", duoGateLine() === "" && !/invited/.test(suGateTop("new", false)));
  use(A);
  const code2 = await duoInvite(kai);
  signOut();
  DUO.joinDone = false;
  DUO.join = code2;
  chk(
    "the sign-up screen: one line for an invited person, on both forms",
    /You were invited to a shared plan/.test(suGateTop("new", false)) &&
      /You were invited to a shared plan/.test(suGateTop("in", false))
  );
  await tap("duo");
  chk(
    "invited, no account: the sheet says to make an account",
    duoState() === "guest" && /You were invited to a shared plan/.test(ov()) && /Make my free account/.test(ov())
  );
  X("close");
  const C3 = phone("user-c", "ori@example.com");
  use(C3);
  C3.chars = [Object.assign(newChar(), { name: "Ori", placed: true, led: true })];
  hold(C3);
  go("home");
  chk("invited, signed in: the state and the Home row", duoState() === "invited" && /duo:homeinv/.test(app()));
  await tap("duo");
  chk(
    "invited: the sheet says what joining means",
    /comes into your game as one more person/.test(ov()) && /Join the plan/.test(ov()) && clean(ov()),
    junk(ov())
  );
  await ACT.duojoin();
  const ori = G.chars[G.active];
  C3.chars.push(ori);
  chk(
    "invited: Join the plan opens the plan",
    ori.shared &&
      ori.shared.id === pid &&
      ori.take === 4500 &&
      duoJoinCode() === "" &&
      duoState() === "shared" &&
      DB.members[pid]["user-c"] === "Ori"
  );
  chk(
    "invited: three people are on the plan",
    /Dana/.test(ov()) && /Sam/.test(ov()) && /Ori <span class="tiny muted">\(you\)/.test(ov())
  );

  /* ---- 12. leaving ---- */
  X("duoleave");
  chk("leave: one question first, in plain words", /Leave this plan\?/.test(ov()) && /You keep a copy/.test(ov()));
  X("duoleaveno");
  chk("leave: Stay keeps the plan", !!ori.shared);
  X("duoleave");
  await ACT.duoleaveyes();
  chk(
    "leave: the copy stays, the mark goes, the database has one person less",
    !ori.shared && ori.take === 4500 && !("user-c" in DB.members[pid]) && duoState() === "solo"
  );
  X("close");
  ori.take = 9;
  chk("leave: a later change goes nowhere", (await duoSync(ori)) === null && DB.fields[pid].take.value.v === 4500);
  /* Dana took Sam off the plan in the database: Sam's phone says so and keeps the copy */
  delete DB.members[pid]["user-b"];
  use(B);
  sam.take = 4600;
  const r12 = await duoSync(sam);
  chk("no more on the plan: the phone says so, and the copy stays", r12.err === "gone" && sam.take === 4600);
  await tap("duo");
  chk(
    "no more on the plan: one line and one button",
    /You are not on this plan now\. Your copy of it is still here\./.test(ov()) && /Keep my copy as my own/.test(ov())
  );
  await ACT.duoleaveyes();
  chk("no more on the plan: the copy is an own person now", !sam.shared);
  X("close");

  /* ---- 13. a coach inside a client's game never syncs ---- */
  use(A);
  SUPA.as = "user-a";
  chk("a coach inside a game: nothing is sent", duoMe() === "" && (await duoSync(kai)) === null);
  chk("a coach inside a game: the state says so", duoState() === "coach");
  SUPA.as = null;

  /* ---- 14. the calls in the other files, and the list of what is built ---- */
  chk(
    "the menu: the row is in People and home",
    MENU.some(m => m[1] === "duo") && MENU_GROUPS.find(g => g[0] === "people")[3].includes("duo")
  );
  W = { kind: "prof" };
  chk(
    "the list of people has the way in",
    /duo:prof/.test(profSheet()) && /Give a person their own sign-in/.test(profSheet())
  );
  const rows = btRows(),
    r1 = rows.find(r => r.n === "Each person signs in to their own account"),
    r2 = rows.find(r => r.n === "Money together as a household");
  chk("What's built: own accounts is built and opens the screen", r1 && r1.st === "b" && r1.a === "duo", r1 && r1.st);
  chk(
    "What's built: one plan on two phones is built and opens the screen",
    r2 && r2.st === "b" && r2.a === "duo" && /own phones/.test(r2.note),
    r2 && r2.st
  );
  const sql = require("fs").readFileSync(GAME_DIR + "../supabase/migrations/20261227100000_together_plans.sql", "utf8");
  chk(
    "the database file: a signed-in person only reads the tables",
    (sql.match(/grant select on public\.together_/g) || []).length === 4 &&
      !/grant (insert|update|delete|all)/i.test(sql)
  );
  chk(
    "the database file: each function is closed to visitors",
    (sql.match(/from public, anon/g) || []).length >= 6 && !/to anon/.test(sql)
  );
  const src =
    require("fs").readFileSync(GAME_DIR + "features/twophones.js", "utf8") +
    require("fs").readFileSync(GAME_DIR + "account/duo.js", "utf8");
  chk(
    "calm words: no verdict word and no long dash in the two files",
    !/conflict|mistake|failed|wrong|\u2014/i.test(src)
  );

  /* ---- 9. the findings of the first sitting with a tester (docs/krug-game-all-1/SITTING-1.md) ---- */
  /* the stand-in learns the three reads and writes the fixes use */
  io.invites = async (p, me) => {
    gate();
    member(p);
    return Object.keys(DB.invites)
      .filter(c => DB.invites[c].p === p && DB.invites[c].by === me)
      .map(c => ({ code: c, made_at: DB.invites[c].at, used_by: DB.invites[c].used }));
  };
  const invite0 = io.invite;
  io.invite = async p => {
    const c = await invite0(p);
    DB.invites[c].by = who();
    DB.invites[c].at = new Date().toISOString();
    return c;
  };
  io.uninvite = async code => {
    gate();
    const i = DB.invites[code];
    if (!i || i.used || i.by !== who()) return false;
    delete DB.invites[code];
    return true;
  };
  /* a third phone */
  const T = phone("user-c", "tess@example.com", [Object.assign(newChar(), { name: "Tess", led: true, placed: true })]);
  use(A);
  await duoSync(kai);
  duoMem(pid).notes = [];
  await tap("duo");
  chk(
    "the strip What this answer moved stays off this sheet",
    /data-gfrip="off"/.test(ov()) && sheetRippleRow(ov()) === "" && !/gf:rip/.test(ov())
  );
  chk(
    "alone on the plan (the other person left): the sheet says so, and the one main button gets the link",
    /You are the only person on this plan now\./.test(ov()) &&
      !/Both phones have the same plan/.test(ov()) &&
      /class="primary wide slim" data-a="duoinvite"/.test(ov()),
    junk(ov())
  );
  await tap("duoinvite");
  const code9 = duoOpenCode();
  chk(
    "an open link: Copy, and Cancel this link",
    code9.length === 32 && /data-a="duocopy"/.test(ov()) && /data-a="duounlink"[^>]*>Cancel this link/.test(ov())
  );
  X("close");
  /* Tess joins with it */
  use(T);
  DUO.join = code9;
  DUO.joinDone = false;
  const tess = await duoJoin(code9, "Tess");
  T.chars = G.chars.slice(n0);
  chk(
    "a third person joins with the link",
    !!tess && tess.shared.id === pid && Object.keys(DB.members[pid]).length === 2
  );
  await tap("duo");
  chk(
    "the person who joined: the main button is not an invite, and the plan is the first thing on the sheet",
    !/class="primary[^"]*" data-a="duoinvite"/.test(ov()) &&
      /is a shared plan/.test(ov()) &&
      !/What this answer moved/.test(ov()) &&
      /This plan holds up to 6 people\. Each person on it can invite one more\./.test(ov()) &&
      /class="ghost slim" data-a="duoinvite"/.test(ov()) &&
      /Both phones have the same plan/.test(ov()),
    junk(ov())
  );
  X("close");
  /* Dana is told, with no number changed by anyone */
  use(A);
  const r9j = await duoSync(kai);
  chk(
    "the person who shared is told that the other joined: a note, the list, and the used link is gone",
    r9j.news === 1 &&
      duoMem(pid).notes[0].kind === "joined" &&
      duoMem(pid).notes[0].name === "Tess" &&
      Object.keys(duoMem(pid).names).length === 2 &&
      duoOpenCode() === "",
    JSON.stringify(duoMem(pid).notes[0])
  );
  go("home");
  chk(
    "Home says it directly under the top card, above the rows of Home",
    /data-fid="duo:home"/.test(app()) &&
      /Tess joined your plan/.test(app()) &&
      app().indexOf('data-fid="duo:home"') > app().indexOf('<div class="rstop') &&
      app().indexOf('data-fid="duo:home"') < app().indexOf('<div class="rsmore">') &&
      app().indexOf('data-fid="duo:home"') < app().indexOf("<!--homerows-->"),
    app().indexOf('data-fid="duo:home"') + " " + app().indexOf('<div class="rsmore">')
  );
  await tap("duo");
  chk(
    "the sheet: Tess is on the list, the note says she joined, and no used link offers Copy",
    (ov().match(/data-fid="duo:m"/g) || []).length === 2 &&
      /<b>Tess<\/b> joined this plan\./.test(ov()) &&
      !/data-a="duocopy"/.test(ov()) &&
      clean(ov()),
    junk(ov())
  );
  /* a link that is cancelled no longer works */
  await tap("duoinvite");
  const code9b = duoOpenCode();
  await tap("duounlink");
  chk(
    "cancel a link: it is gone from the sheet and from the database, with one calm line",
    !!code9b &&
      !DB.invites[code9b] &&
      duoOpenCode() === "" &&
      /That link no longer works\./.test(ov()) &&
      !/data-a="duocopy"/.test(ov()),
    junk(ov())
  );
  const un0 = io.uninvite;
  delete io.uninvite;
  await tap("duoinvite");
  await tap("duounlink");
  chk(
    "cancel a link before the database has that part: the sheet says so, and the link stays",
    DUO.err === "unlink" && /Cancelling a link is not switched on yet/.test(ov()) && duoOpenCode() !== "" && !DUO.off,
    DUO.err
  );
  io.uninvite = un0;
  await tap("duounlink");
  X("close");
  /* Tess leaves: Dana's list follows, and a note says so */
  use(T);
  await duoLeave(tess);
  use(A);
  await duoSync(kai);
  chk(
    "after a person leaves: the list follows and a note says so",
    Object.keys(duoMem(pid).names).length === 1 &&
      duoMem(pid).notes[0].kind === "left" &&
      duoMem(pid).notes[0].name === "Tess"
  );
  chk(
    "the words of the note: who left, and what it means for a change",
    /<b>Tess<\/b> left this plan and kept a copy\. A change here no longer reaches their phone\./.test(
      duoNoteLine(duoMem(pid).notes[0], pid)
    )
  );
  await tap("duo");
  chk(
    "after a person leaves: the sheet no longer says that both phones have the plan",
    /You are the only person on this plan now\./.test(ov()) &&
      !/Both phones have the same plan/.test(ov()) &&
      (ov().match(/data-fid="duo:m"/g) || []).length === 1,
    junk(ov())
  );
  X("close");
  /* a used or old link: the reason, and no other offer */
  use(T);
  T.chars = [Object.assign(newChar(), { name: "Tess", led: true, placed: true })];
  hold(T);
  DUO.join = code9;
  DUO.joinDone = false;
  await tap("duo");
  await tap("duojoin");
  chk(
    "a used link, with a game of your own: the reason is the whole sheet, with no offer to share a different plan",
    DUO.err === "code" &&
      /This invite link was used already, or it is more than 7 days old\. Ask for a new link\./.test(ov()) &&
      !/data-a="duoshare"/.test(ov()) &&
      !/id="duoname"/.test(ov()),
    junk(ov())
  );
  const demo9 = G.demo;
  G.demo = true;
  W = { kind: "duo" };
  sheet(duoSheet);
  chk(
    "a used link, in the sample game: the same reason, not the line about the sample game",
    /This invite link was used already/.test(ov()) && !/This is the sample game/.test(ov()),
    junk(ov())
  );
  G.demo = demo9;
  X("close");
  await tap("duo");
  chk(
    "the reason is read one time: the next visit to the sheet is the usual one",
    DUO.err === "" && /data-a="duoshare"/.test(ov())
  );
  chk(
    "before sharing: the sheet says how many people a plan holds, and that each can invite",
    /A plan holds up to 6 people, and each person on it can invite one more\./.test(ov())
  );
  X("close");
  /* not switched on: said before the tap on Share */
  io.probe = async () => {
    const e = new Error("Could not find the table public.together_plans in the schema cache");
    e.code = "PGRST205";
    throw e;
  };
  await tap("duo");
  chk(
    "not switched on yet: the sheet says so when it opens, with no Share button to tap first",
    DUO.off && /This part is not switched on yet\./.test(ov()) && !/data-a="duoshare"/.test(ov()),
    junk(ov())
  );
  X("close");
  io.probe = async () => [];
  await tap("duo");
  chk(
    "switched on: the Share button is there",
    !DUO.off && DUO.err === "" && /data-a="duoshare"[^>]*>Share Tess/.test(ov()),
    junk(ov())
  );
  X("close");
  delete io.probe;

  chk(
    "Find a tool: partner, spouse, couple, invite and share find One plan, two phones",
    ["partner", "spouse", "couple", "invite", "share", "two phones"].every(q =>
      menuFind(q, MENU).some(m => m[1] === "duo")
    )
  );
  chk(
    "the privacy page says it from the player's side, and names the person you share a plan with",
    (() => {
      const t = require("fs").readFileSync(GAME_DIR + "privacy.html", "utf8");
      return (
        !/database file\)/.test(t) &&
        /that screen tells you if it is not switched on yet/.test(t) &&
        /a person you share a plan with \(only that plan, in One plan, two phones\)/.test(t)
      );
    })()
  );

  /* ---- put the game back ---- */
  await (async () => {
    use(A);
    await duoLeave(kai);
  })();
  chk("the last one out: the plan is gone from the database", !DB.plans[pid]);
  DUO.io = null;
  DUO.store = null;
  DUO.join = "";
  DUO.err = "";
  DUO.off = false;
  clearTimeout(DUO.timer);
  DUO.timer = null;
  Object.keys(SUPA).forEach(k => delete SUPA[k]);
  Object.assign(SUPA, supa0);
  DUO.quiet = false;
  G.chars = base;
  G.active = act0;
  G.demo = demo0;
  save();
  go("home");
})();
