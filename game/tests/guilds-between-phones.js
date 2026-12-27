/* ============================================================================
   SLAM the Game, test: tests/guilds-between-phones.js
   PURPOSE     Examine a guild whose people are on their own phones: make one, join with a code (one time), the four
               switches (nothing shows until a tap, never a money number), the monthly money date, leave, a second
               guild, no connection, another person's text made safe, and a game with no account that works as before.
   INPUT       The game scripts, loaded by harness.cjs in the order of index.html. A stand-in for the database that
               this file makes (GN.io): it follows the rules of supabase/migrations/20261126120000_guilds.sql,
               whose real doors are tried in test/doors-guilds.test.js. The live database is never called.
   OUTPUT      One result for each chk() call. The harness prints each failed check.
   DEPENDS ON  tests/harness.cjs (oneSay). Examines: account/guildnet.js, features/guildfar.js, features/guild.js.
   ========================================================================= */
(async () => {
  const n0 = G.chars.length,
    act0 = G.active,
    demo0 = G.demo,
    guild0 = G.guild,
    chars0 = G.chars,
    supa0 = Object.assign({}, SUPA),
    today = todayISO(),
    R = r => Object.assign({ s: true }, r),
    person = (name, o) =>
      Object.assign(
        newChar(),
        {
          name,
          led: true,
          placed: true,
          age: 30,
          take: 4200,
          spend: 3600,
          inv: 20000,
          incs: [R({ k: "A main job", amt: 4200 })],
          spends: [R({ k: "Home", amt: 3600 })],
          x: {},
        },
        o
      ),
    trees = Object.keys(SKILLS),
    amount = trees
      .map(t => SKILLS[t].skills.map((s, i) => [t + ":" + i, s[0]]))
      .flat()
      .find(s => /\$1,000/.test(s[1])),
    plainStep = trees
      .map(t => SKILLS[t].skills.map((s, i) => [t + ":" + i, s[0]]))
      .flat()
      .find(s => !/\d/.test(s[1])),
    dana = person("Dana", { streak: 6, skills: { [plainStep[0]]: today.slice(0, 7) + "-01", [amount[0]]: today } }),
    sam = person("Sam"),
    flat = h => h.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");

  /* ---- the stand-in: the tables and their row rules ---- */
  const DB = { guilds: [], members: [], codes: [], t: 0, down: false, writes: 0, calls: 0 },
    me = () => SUPA.uid,
    inIt = g => DB.members.some(m => m.guild_id === g && m.user_id === me()),
    copy = v => JSON.parse(JSON.stringify(v)),
    gate = write => {
      DB.calls++;
      if (DB.down) throw new Error("Failed to fetch");
      if (write) DB.writes++;
    },
    refuse = () => {
      throw new Error("new row violates row-level security policy");
    };
  GN.io = {
    mine: async u => (gate(), copy(DB.members.filter(m => m.user_id === u)).reverse()),
    guilds: async ids => (
      gate(),
      copy(DB.guilds.filter(g => ids.includes(g.id) && (inIt(g.id) || g.made_by === me())))
    ),
    members: async g => (gate(), inIt(g) ? copy(DB.members.filter(m => m.guild_id === g)) : []),
    codes: async (g, u) => (
      gate(),
      inIt(g) ? copy(DB.codes.filter(c => c.guild_id === g && c.made_by === u && !c.used_by)) : []
    ),
    make: async (name, u) => {
      gate(1);
      if (u !== me() || name.length > 40) refuse();
      DB.guilds.push({ id: "g" + ++DB.t, name, date_day: null, made_by: u });
      return "g" + DB.t;
    },
    first: async (g, u, shown) => {
      gate(1);
      if (u !== me() || !DB.guilds.some(x => x.id === g && x.made_by === u)) refuse();
      DB.members.push({ guild_id: g, user_id: u, shown: copy(shown), mentor: false });
    },
    invite: async (code, g, u) => {
      gate(1);
      if (u !== me() || !inIt(g)) refuse();
      DB.codes.push({ code, guild_id: g, made_by: u, made_at: String(++DB.t), used_by: null });
    },
    join: async code => {
      gate(1);
      const c = DB.codes.find(x => x.code === code && !x.used_by);
      if (!c) throw new Error("this code is used or unknown");
      c.used_by = me();
      if (!inIt(c.guild_id)) DB.members.push({ guild_id: c.guild_id, user_id: me(), shown: {}, mentor: false });
      return c.guild_id;
    },
    share: async (g, u, shown) => {
      gate(1);
      const m = DB.members.find(x => x.guild_id === g && x.user_id === u && u === me());
      if (!m) throw new Error("not in this guild");
      m.shown = copy(shown);
    },
    edit: async (g, patch) => {
      gate(1);
      if (!inIt(g)) throw new Error("not in this guild");
      if (Object.keys(patch).some(k => k !== "name" && k !== "date_day")) refuse();
      Object.assign(
        DB.guilds.find(x => x.id === g),
        patch
      );
    },
    leave: async (g, u) => {
      gate(1);
      DB.members = DB.members.filter(m => !(m.guild_id === g && m.user_id === u && u === me()));
    },
    drop: async g => {
      gate(1);
      DB.guilds = DB.guilds.filter(x => !(x.id === g && x.made_by === me()));
    },
  };
  const use = (uid, c) => {
      Object.assign(SUPA, { on: true, sb: {}, uid, as: null });
      G.chars = [c];
      G.active = 0;
      G.demo = false;
      G.guild = undefined;
    },
    act = (a, v) => ACT[a]({ dataset: { v: v == null ? "" : v } });

  /* ---- no account: the guild of this device, as before ---- */
  use("", dana);
  SUPA.on = false;
  await act("guild");
  chk(
    "no account: the sheet is the guild of this device, and nothing is called",
    DB.calls === 0 &&
      !gfOn() &&
      /A guild is the people in this game/.test(ov()) &&
      !/Make a guild/.test(ov()) &&
      clean(ov()),
    junk(ov())
  );
  X("close");

  /* ---- Dana makes a guild ---- */
  use("u-dana", dana);
  await act("guild");
  chk(
    "signed in, in no guild: two buttons, make one or enter a code",
    /data-a="gfgo" data-v="new"/.test(ov()) && /data-a="gfgo" data-v="join"/.test(ov()) && clean(ov()),
    junk(ov())
  );
  chk("looking writes nothing", DB.writes === 0);
  X("gfgo", "new");
  chk(
    "the name of the guild is one small question, with why and where",
    /What do you call this guild\?/.test(ov()) && /Why we ask:/.test(ov()) && /Where to look:/.test(ov()) && clean(ov())
  );
  W.o.oqt = "The Tuesday table";
  X("oqsay");
  chk("then the name the others see, with the player's own name on one tap", />Use Dana</.test(ov()));
  X("oqidk");
  chk("the entry says what goes out before it goes", /All four switches start Hidden/.test(ov()) && DB.writes === 0);
  await act("gfmake");
  chk(
    "made: one guild, one member, only the name is shared",
    DB.guilds.length === 1 &&
      DB.guilds[0].name === "The Tuesday table" &&
      Object.keys(DB.members[0].shown).sort().join() === "at,name" &&
      DB.members[0].shown.name === "Dana",
    JSON.stringify(DB.members)
  );
  chk(
    "all four switches read Hidden, and there is no fifth",
    (ov().match(/data-a="gfshow"/g) || []).length === 4 && (ov().match(/>Hidden</g) || []).length === 4 && clean(ov()),
    junk(ov())
  );

  /* ---- the code, and Sam ---- */
  await act("gfcode");
  const code = DB.codes[0].code;
  chk(
    "a code: ten signs with no 0, O, 1 or I, shown in two halves",
    /^[A-HJ-NP-Z2-9]{10}$/.test(code) && ov().includes(code.slice(0, 5) + "-" + code.slice(5))
  );
  await act("gfcode");
  chk("an open code is used again, a second one is not made", DB.codes.length === 1);
  X("close");
  use("u-sam", sam);
  await act("guild");
  chk("Sam sees nothing of Dana's guild", !/Tuesday/.test(ov()) && !/Dana/.test(ov()));
  X("gfgo", "join");
  chk("the code has no way past it", W.oq.k === "code" && !/data-a="oqidk"/.test(ov()));
  W.o.oqt = "abcde-fghjk";
  X("oqsay");
  W.o.oqt = "Sam";
  X("oqsay");
  await act("gfenter");
  chk(
    "a code that is not one: a plain line, nothing joined, the entry stays",
    /That code is used already, or it is not a code of a guild/.test(ov()) && W.gn && DB.members.length === 1
  );
  W.gn.code = (code.slice(0, 5) + "-" + code.slice(5)).toLowerCase();
  await act("gfenter");
  chk(
    "the right code in small letters joins, and both names show",
    DB.members.length === 2 &&
      DB.members[1].shown.name === "Sam" &&
      /Dana/.test(ov()) &&
      /\(you\)/.test(ov()) &&
      clean(ov()),
    junk(ov())
  );
  X("close");

  /* ---- the switches ---- */
  use("u-dana", dana);
  await act("guild");
  chk("the used code is gone from the sheet", !ov().includes('data-fid="gf:code"') && /data-a="gfcode"/.test(ov()));
  for (const k of ["era", "steps", "streak", "win"]) await act("gfshow", k);
  const row = DB.members[0].shown;
  chk(
    "four taps, four facts: the era, 2 steps this month, a 6-day streak, a win",
    row.era === eraN(derive(dana).era) && row.steps === 2 && row.streak === 6 && row.win === plainStep[1],
    JSON.stringify(row)
  );
  chk(
    "never a money number: the newest step names an amount, so the one before it is the win",
    !/\$|\d{3,}/.test(JSON.stringify(Object.assign({}, row, { at: "" }))) &&
      gnFacts(dana, ["win"], "").win !== amount[1]
  );
  chk("the row holds nothing else", Object.keys(row).sort().join() === "at,era,name,steps,streak,win");
  await act("gfshow", "next");
  chk("a fifth thing cannot be switched on", Object.keys(DB.members[0].shown).length === 6);
  await act("gfshow", "streak");
  chk("Hidden takes it away in the database too", !("streak" in DB.members[0].shown) && "era" in DB.members[0].shown);
  const w0 = DB.writes;
  X("close");
  await act("guild");
  chk("opening it again the same day writes nothing", DB.writes === w0);
  DB.members[0].shown.at = addDays(today, -1);
  DB.members[0].shown.steps = 9;
  X("close");
  await act("guild");
  chk("the next day today's facts go out, one time", DB.writes === w0 + 1 && DB.members[0].shown.steps === 2);

  /* ---- what another person's row can hold ---- */
  DB.members[1].shown = {
    name: "<b>Sam</b>",
    at: addDays(today, -40),
    steps: 5,
    streak: 3,
    win: "I have $52,000",
    era: { a: 1 },
    pay: 5000,
  };
  X("close");
  await act("guild");
  const c1 = gnClean(DB.members[1].shown);
  chk(
    "another row is made safe: no code, no amount, no unknown part; last month's count is left out",
    Object.keys(c1).sort().join() === "at,name,streak" &&
      !ov().includes("<b>Sam</b>") &&
      !/52,000|5000/.test(ov()) &&
      /3-day streak · sent/.test(flat(ov())) &&
      clean(ov()),
    JSON.stringify(c1)
  );

  /* ---- the date ---- */
  await act("gfday", "15");
  chk("the day is the guild's, for everyone", DB.guilds[0].date_day === 15 && /-15$/.test(gfNext()));
  X("gfdate");
  chk(
    "the date: four prompts, each member in the first one",
    gfDateSteps().length === 4 && /Prompt 1 of 4/.test(ov()) && /Dana:/.test(flat(ov())) && clean(ov()),
    junk(ov())
  );
  for (let i = 1; i < 4; i++) X("gdstep", String(i));
  await act("gdheld");
  chk(
    "held: the next one is after today, and the guild of this device is not touched",
    gfNext() > today && !gdG().held.length
  );

  /* ---- no connection ---- */
  DB.down = true;
  await act("gfday", "20");
  chk(
    "no connection: a plain line, and the day stays",
    /No connection right now\. Nothing was changed\./.test(ov()) && gnGuild().date_day === 15 && clean(ov())
  );
  DB.down = false;

  /* ---- names, a second guild, leaving ---- */
  X("oqopen", "gfset", "n");
  W.o.oqt = "Tuesdays";
  X("oqsay");
  await new Promise(r => setTimeout(r, 0));
  chk("a member changes the name of the guild", DB.guilds[0].name === "Tuesdays" && gnGuild().name === "Tuesdays");
  X("close");
  await gnMake(dana, "Second", "Dana");
  await act("guild");
  chk("in two guilds, both show and one tap changes between them", (ov().match(/data-a="gfpick"/g) || []).length === 2);
  await act("gfpick", "g1");
  chk("the first one again", gnGuild().name === "Tuesdays");
  await act("gfpick", GN.guilds.find(g => g.name === "Second").id);
  X("gfleave");
  chk("leaving asks one time, and says the guild ends when you are alone in it", /so the guild ends/.test(ov()));
  await act("gfout");
  chk("the empty guild is gone", !DB.guilds.some(g => g.name === "Second") && gnGuild().name === "Tuesdays");
  X("gfleave");
  chk("with others in it, it stays with them", /The guild stays with them/.test(ov()));
  await act("gfout");
  chk(
    "left: Dana's row is gone, Sam's guild is there",
    DB.members.length === 1 && DB.members[0].user_id === "u-sam" && DB.guilds.length === 1 && /data-a="gfgo"/.test(ov())
  );
  chk(
    "two people in one game: the guild follows the one who joined",
    (() => {
      G.chars.push(sam);
      const none = gnPerson() === dana;
      delete dana.x.gnme;
      const ask = gnPerson() === null;
      gnBePerson(sam);
      return none && ask && gnPerson() === sam && !dana.x.gnme;
    })()
  );
  X("close");
  SUPA.as = "client";
  chk("a coach inside a client's game: nothing of it shows", !gfOn());

  /* ---- the real calls: only the columns the tables let a member change ---- */
  GN.io = null;
  SUPA.as = null;
  const log = [],
    chain = head => {
      const p = new Proxy(function () {}, {
        get: (t, k) =>
          k === "then"
            ? f => f({ data: [{ id: "g9", user_id: "u" }], error: null })
            : (...a) => (log.push(head + "." + String(k) + " " + JSON.stringify(a)), p),
      });
      return p;
    };
  SUPA.sb = { from: n => chain(n), rpc: (n, a) => (log.push("rpc " + n + " " + JSON.stringify(a)), chain(n)) };
  const io = gnIo();
  await io.make("A", "u");
  await io.first("g9", "u", { name: "D" });
  await io.share("g9", "u", { name: "D" });
  await io.edit("g9", { date_day: 5 });
  await io.invite("K", "g9", "u");
  await io.join("K");
  await io.leave("g9", "u");
  const said = log.join("\n");
  chk(
    "the real calls name the tables and columns of the migration, and each change is of the own row",
    /guilds\.insert \[\{"name":"A","made_by":"u"\}\]/.test(said) &&
      /guild_members\.insert \[\{"guild_id":"g9","user_id":"u","shown"/.test(said) &&
      /guild_members\.update \[\{"shown":\{"name":"D"\}\}\]\nguild_members\.eq \["guild_id","g9"\]\nguild_members\.eq \["user_id","u"\]/.test(
        said
      ) &&
      /guilds\.update \[\{"date_day":5\}\]\nguilds\.eq \["id","g9"\]/.test(said) &&
      /guild_invites\.insert \[\{"code":"K","guild_id":"g9","made_by":"u"\}\]/.test(said) &&
      /rpc join_guild \{"code_in":"K"\}/.test(said) &&
      /guild_members\.delete \[\]\nguild_members\.eq \["guild_id","g9"\]\nguild_members\.eq \["user_id","u"\]/.test(
        said
      ),
    said
  );

  /* ---- put the game back ---- */
  Object.assign(GN, { err: "", rows: [], guilds: [], g: "", members: [], codes: [], read: false, uid: "" });
  Object.keys(SUPA).forEach(k => delete SUPA[k]);
  Object.assign(SUPA, supa0);
  G.chars = chars0;
  G.chars.length = n0;
  G.active = act0;
  G.demo = demo0;
  G.guild = guild0;
  save();
  go("home");
})();
