/* ============================================================================
   SLAM the Game: account/guildnet.js
   PURPOSE     A guild between accounts: people on their own phones, each signed in. This file has the rules and
               the calls to the database. It has no screen (features/guildfar.js).
   INPUT       The account: SUPA.sb, SUPA.uid (through duoMe). The game: the person of this game who is in the
               guild (c.x.gnme = the account). The tables of supabase/migrations/20261126120000_guilds.sql.
   OUTPUT      GN (the state) and GN_KEYS (the four things a member can share). Functions: gnPerson, gnBePerson
               (which person of this game is in the guild), gnFacts (what is sent), gnClean (what is read),
               gnMine, gnGuild, gnOn, gnMembers, gnCodeClean, gnCodeShow, gnLoad, gnMake, gnJoin, gnInvite, gnShare,
               gnCall, gnEdit, gnLeave, gnRefresh.
   DEPENDS ON  core/report.js, account/duo.js (duoMe, duoMissing).
   USES LATER  Names from files that the browser loads later, used only after the page has loaded:
               account/supa.js (SUPA), screens/ui.js (G, C, saveQuiet, eraN), core/engine.js (derive).
   RULES       1. With no account, in the sample game and for a coach inside a client's game, nothing is called.
               2. Four things can be sent: the era, the steps of this month, the day streak, the latest win. Each
                  one only while its switch is on, with the name the member picked and the day it was sent. Never
                  a money number: a step whose name holds an amount is passed over.
               3. What comes from the database is another person's text: gnClean keeps only the known parts, short.
               4. The database is the one memory: a switch is on when its part is in the member's own row.
   STATE       GN (io: the stand-in of the tests, err, rows, guilds, g: the guild on the screen, members, codes,
               read, uid). The browser storage: slam_guild (the account that is in a guild on this device, so the
               page knows to send today's facts when it opens).
   WEAK        A code has no end date and cannot be taken back: the tables have no such door.
   ========================================================================= */
const GN = { io: null, err: "", rows: [], guilds: [], g: "", members: [], codes: [], read: false, uid: "" };
const GN_KEYS = ["era", "steps", "streak", "win"],
  GN_MARK = "slam_guild",
  GN_ABC = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/* ---------- the person of this game who is in the guild ---------- */
function gnPerson() {
  const me = duoMe(),
    L = (G.chars || []).filter(Boolean),
    c = me ? L.find(x => x.x && x.x.gnme === me) : null;
  return c || (L.length === 1 ? L[0] : null);
}
function gnBePerson(c) {
  const me = duoMe();
  if (!me || !c) return;
  (G.chars || []).forEach(x => {
    if (x && x.x && x.x.gnme) delete x.x.gnme;
  });
  c.x = c.x || {};
  c.x.gnme = me;
  saveQuiet();
}

/* ---------- what goes out, and what comes in ---------- */
const gnMoneyWords = s => /\$|€|£|\d[\d,.]{2,}/.test(String(s || ""));
/* The facts of one person for the switches that are on. A switch with no fact yet is sent as null. */
function gnFacts(c, on, name) {
  const t = todayISO(),
    S = (c && c.skills) || {},
    o = { name: String(name || "").slice(0, 24), at: t };
  if (on.includes("era")) o.era = eraN(derive(c).era);
  if (on.includes("steps")) o.steps = Object.keys(S).filter(k => String(S[k]).slice(0, 7) === t.slice(0, 7)).length;
  if (on.includes("streak")) o.streak = c.streak || 0;
  if (on.includes("win"))
    o.win =
      Object.keys(S)
        .filter(k => typeof S[k] === "string")
        .sort((a, b) => (S[a] < S[b] ? 1 : -1))
        .map(k => {
          const p = k.split(":"),
            s = SKILLS[p[0]] && SKILLS[p[0]].skills[+p[1]];
          return s ? s[0] : "";
        })
        .find(n => n && !gnMoneyWords(n)) || null;
  return o;
}
/* One row of the database, made safe: only the known parts, short, and never an amount. */
function gnClean(s) {
  const v = s && typeof s === "object" ? s : {},
    str = (x, n) => (typeof x === "string" ? x.slice(0, n) : ""),
    num = x => (Number.isInteger(x) && x >= 0 && x < 100000 ? x : null),
    at = /^\d{4}-\d\d-\d\d$/.test(v.at) ? v.at : "",
    o = { name: str(v.name, 24) || "Someone", at };
  if (str(v.era, 40) && !gnMoneyWords(v.era)) o.era = str(v.era, 40);
  /* a count of steps is of one month: an older one is left out */
  if (num(v.steps) !== null && at.slice(0, 7) === todayISO().slice(0, 7)) o.steps = v.steps;
  if (num(v.streak) !== null) o.streak = v.streak;
  if (str(v.win, 80) && !gnMoneyWords(v.win)) o.win = str(v.win, 80);
  return o;
}
const gnMine = () => GN.rows.find(r => r.guild_id === GN.g) || null;
const gnGuild = () => GN.guilds.find(g => g.id === GN.g) || null;
const gnOn = r => GN_KEYS.filter(k => r && r.shown && k in r.shown);
const gnMembers = () =>
  GN.members.map(m => Object.assign(gnClean(m.shown), { id: m.user_id, me: m.user_id === duoMe() }));

/* ---------- the codes ---------- */
const gnCodeClean = s =>
  String(s || "")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 40);
const gnCodeShow = s => (s.length === 10 ? s.slice(0, 5) + "-" + s.slice(5) : s);
function gnCodeNew() {
  const a = new Uint8Array(10);
  crypto.getRandomValues(a);
  return Array.from(a, b => GN_ABC[b % 32]).join("");
}

/* ---------- the database, behind one small object (the tests put a stand-in here) ---------- */
function gnIo() {
  if (GN.io) return GN.io;
  const t = n => SUPA.sb.from(n),
    one = async q => {
      const r = await q;
      if (r.error) throw r.error;
      return r.data;
    },
    some = async q => {
      if (!((await one(q)) || []).length) throw new Error("not in this guild");
    };
  return {
    mine: me =>
      one(
        t("guild_members").select("guild_id,shown,joined_at").eq("user_id", me).order("joined_at", { ascending: false })
      ),
    guilds: ids => one(t("guilds").select("id,name,date_day,made_by").in("id", ids)),
    members: g =>
      one(
        t("guild_members").select("user_id,shown,joined_at").eq("guild_id", g).order("joined_at", { ascending: true })
      ),
    codes: (g, me) =>
      one(t("guild_invites").select("code,made_at").eq("guild_id", g).eq("made_by", me).is("used_by", null)),
    make: async (name, me) => (await one(t("guilds").insert({ name, made_by: me }).select("id")))[0].id,
    first: (g, me, shown) => one(t("guild_members").insert({ guild_id: g, user_id: me, shown })),
    invite: (code, g, me) => one(t("guild_invites").insert({ code, guild_id: g, made_by: me })),
    join: code => one(SUPA.sb.rpc("join_guild", { code_in: code })),
    share: (g, me, shown) =>
      some(t("guild_members").update({ shown }).eq("guild_id", g).eq("user_id", me).select("user_id")),
    edit: (g, patch) => some(t("guilds").update(patch).eq("id", g).select("id")),
    leave: (g, me) => one(t("guild_members").delete().eq("guild_id", g).eq("user_id", me)),
    drop: g => one(t("guilds").delete().eq("id", g)),
  };
}
/* One call with its own answer for what went wrong. Returns false when it did not work (GN.err says why). */
async function gnTry(where, f) {
  if (!duoMe()) return false;
  try {
    const r = await f(gnIo(), duoMe());
    GN.err = "";
    return r === undefined || r === null ? true : r;
  } catch (e) {
    const s = String(e && e.message);
    GN.err = /used or unknown/i.test(s)
      ? "code"
      : /not in this guild|row-level security/i.test(s)
        ? "gone"
        : duoMissing(e)
          ? "waits"
          : "offline";
    if (GN.err !== "offline" && GN.err !== "code") report(e, "guildnet.js: " + where);
    return false;
  }
}
function gnMark(me) {
  try {
    if (typeof localStorage === "undefined") return;
    if (me) localStorage.setItem(GN_MARK, me);
    else localStorage.removeItem(GN_MARK);
  } catch (e) {
    report(e, "guildnet.js: gnMark");
  }
}
/* Read the guilds of this account, and the one on the screen (id, or the one joined last). */
function gnLoad(id) {
  return gnTry("gnLoad", async (io, me) => {
    const rows = (await io.mine(me)) || [],
      guilds = rows.length ? (await io.guilds(rows.map(r => r.guild_id))) || [] : [],
      want = id || GN.g,
      g = rows.some(r => r.guild_id === want) ? want : rows.length ? rows[0].guild_id : "",
      members = g ? (await io.members(g)) || [] : [],
      codes = g ? (await io.codes(g, me)) || [] : [];
    Object.assign(GN, {
      rows,
      guilds,
      g,
      members,
      codes: codes
        .slice()
        .sort((a, b) => (String(a.made_at) < String(b.made_at) ? 1 : -1))
        .map(x => x.code),
      read: true,
      uid: me,
    });
    gnMark(rows.length ? me : "");
  });
}
/* Make a guild: the guild, then the maker as its first member. Nothing is shared yet but the name. */
async function gnMake(c, name, mine) {
  let id = "";
  const ok = await gnTry("gnMake", async (io, me) => {
    const g = await io.make(String(name || "").slice(0, 40), me);
    try {
      await io.first(g, me, gnFacts(c, [], mine));
    } catch (e) {
      /* a guild with nobody in it helps no one: take it away, then say what went wrong */
      await io.drop(g).catch(x => report(x, "guildnet.js: gnMake (2)"));
      throw e;
    }
    id = g;
  });
  if (!ok) return false;
  gnBePerson(c);
  await gnLoad(id);
  return true;
}
async function gnJoin(c, code, mine) {
  let id = "";
  const ok = await gnTry("gnJoin", async io => {
    id = await io.join(gnCodeClean(code));
  });
  if (!ok || !id) return false;
  gnBePerson(c);
  /* the database made an empty row: put the picked name in it, with what was already switched on (a second join) */
  await gnLoad(id);
  await gnShare(gnOn(gnMine()), mine);
  return true;
}
/* A code for one more person. An open one is used again. */
function gnInvite() {
  return gnTry("gnInvite", async (io, me) => {
    if (GN.codes.length) return;
    const k = gnCodeNew();
    await io.invite(k, GN.g, me);
    GN.codes = [k];
  });
}
/* Send this person's row: the switches that are on, and the name the others see. */
function gnShare(on, name) {
  const c = gnPerson(),
    r = gnMine();
  if (!r || (!c && on.length)) return Promise.resolve(false);
  const shown = gnFacts(c, on, name != null ? name : (r.shown || {}).name);
  return gnTry("gnShare", async (io, me) => {
    await io.share(r.guild_id, me, shown);
    r.shown = shown;
    GN.members.forEach(m => {
      if (m.user_id === me) m.shown = shown;
    });
  });
}
/* The name of the guild (name) or the day of the month of its date (date_day). Each member can change both. */
function gnEdit(patch) {
  return gnTry("gnEdit", async io => {
    await io.edit(GN.g, patch);
    Object.assign(gnGuild() || {}, patch);
  });
}
/* Leave. What this person shared goes with the row. The last person out takes an empty guild away when they made it. */
async function gnLeave() {
  const g = gnGuild(),
    id = GN.g,
    last = GN.members.length <= 1;
  const ok = await gnTry("gnLeave", async (io, me) => {
    await io.leave(id, me);
    if (last && g && g.made_by === me) await io.drop(id).catch(e => report(e, "guildnet.js: gnLeave (2)"));
  });
  if (!ok) return false;
  GN.g = "";
  await gnLoad();
  return true;
}
/* Today's facts for the switches that are on, in each guild of this account. Writes only what changed. */
async function gnRefresh() {
  const c = gnPerson();
  if (!c) return 0;
  let n = 0;
  for (const r of GN.rows) {
    const on = gnOn(r);
    if (!on.length) continue;
    const shown = gnFacts(c, on, (r.shown || {}).name);
    if (JSON.stringify(gnClean(shown)) === JSON.stringify(gnClean(r.shown))) continue;
    const ok = await gnTry("gnRefresh", async (io, me) => {
      await io.share(r.guild_id, me, shown);
      r.shown = shown;
      if (r.guild_id === GN.g)
        GN.members.forEach(m => {
          if (m.user_id === me) m.shown = shown;
        });
    });
    if (ok) n++;
  }
  return n;
}
