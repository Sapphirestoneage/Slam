/* ============================================================================
   SLAM the Game: account/duo.js
   PURPOSE     One plan on two phones. Each person signs in to their own account. One person of a game can be
               a shared plan: its parts are kept one by one in the database, and each member's game reads and
               writes them. This file has the rules and the sync. It has no screen (features/twophones.js).
   INPUT       The game: G.chars (a shared person has c.shared = { id }). The account: SUPA.sb, SUPA.uid.
               The link of an invite: ?join=code.
   OUTPUT      Functions. The parts of a person: duoFlat, duoSig, duoPut. The sync: duoSync, duoSyncAll, duoQueue
               (a part of saveQuiet in ui.js). Start and join: duoShare, duoInvite, duoUninvite (cancel an open
               link), duoProbe (is the database part there), duoJoin, duoLeave. duoNoteLive (does a note still
               offer its button). The link:
               duoJoinClean, duoJoinKeep, duoJoinCode, duoJoinDone, duoGateLine (a part of suGateTop in supa.js).
               The words: duoLabel, duoValText, duoWho, duoAgo.
   DEPENDS ON  core/report.js.
   USES LATER  Names from files that the browser loads later, used only after the page has loaded:
               account/supa.js (SUPA), screens/ui.js (G, save, render), core/engine.js (newChar),
               account/cloud.js (clApply).
   RULES       1. A game with no account, a sample game and a game with no shared person never call the
                  database from this file. They work as before.
               2. One part of the plan is one top-level field of the person (pay, spending, each list). The
                  bag c.x is cut one level deeper, because each feature keeps its own part there.
               3. For one part, the write that reaches the database last stays. The database keeps the value
                  before it. This file writes a note for each change by a different person, and for each part
                  that two people changed, with both values. Thus no value is lost without a word.
               4. A device that sees a plan for the first time takes the values of the database. It sends
                  only the parts that the database does not have.
               5. The name of the person, the stamp of the save, the mark c.shared and the parts in DUO_LOCAL
                  stay on the device.
   STATE       DUO (store, busy, timer, poll, io, off, err). The browser storage: slam_duo (for each plan: the
               signature of each part at the last sync, the time seen, the notes, the names of the members,
               the open invite links this person made),
               slam_join (the code of an invite that waits for the sign-in).
   WEAK        Two devices of one person and a second person who all change the same part in the same
               minute: the save of the account (cloud.js) can bring back an older value of that part. The
               note shows it, with the other value one tap away.
   ========================================================================= */
const DUO = { store: null, busy: {}, timer: null, poll: null, io: null, off: false, err: "", at: 0 };
const DUO_KEY = "slam_duo",
  DUO_JOIN = "slam_join",
  DUO_SKIP = { name: 1, mod: 1, shared: 1, demo: 1 },
  DUO_DEEP = { x: 1 },
  /* Parts that belong to one device and one sitting, not to the plan: the last taps (for a report), the numbers
     of the last visit (for "While you were away"), the time of the last visit. They are never sent or read. */
  DUO_LOCAL = { "x.gnme": 1, "x.trail": 1, "x.wb": 1, "x.lastOpen": 1 },
  DUO_BIG = 100000,
  DUO_NOTES = 30;

/* ---------- the parts of one person ---------- */
function duoPlain(v) {
  return !!v && typeof v === "object" && !Array.isArray(v);
}
/* A person as a flat list: the name of each part and its value. */
function duoFlat(c) {
  const o = {};
  Object.keys(c || {}).forEach(k => {
    if (DUO_SKIP[k] || c[k] === undefined) return;
    const v = c[k];
    if (DUO_DEEP[k]) {
      /* the bag itself is never a part: only what is in it */
      if (duoPlain(v))
        Object.keys(v).forEach(s => {
          if (v[s] !== undefined && !DUO_LOCAL[k + "." + s]) o[k + "." + s] = v[s];
        });
    } else o[k] = v;
  });
  return o;
}
/* A short signature of one value: enough to see a change. Keys are sorted, so the order of the keys of an
   object does not count as a change. */
function duoText(v) {
  if (v === undefined) return "";
  if (v === null || typeof v !== "object") return JSON.stringify(v);
  if (Array.isArray(v)) return "[" + v.map(x => (x === undefined ? "null" : duoText(x))).join(",") + "]";
  return (
    "{" +
    Object.keys(v)
      .filter(k => v[k] !== undefined)
      .sort()
      .map(k => JSON.stringify(k) + ":" + duoText(v[k]))
      .join(",") +
    "}"
  );
}
function duoSig(v) {
  const s = duoText(v);
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return s.length + ":" + h;
}
/* The database keeps each value in a small wrap: { v: value }, or { d: 1 } for a part that was removed. */
function duoWrap(v) {
  return v === undefined ? { d: 1 } : { v: v };
}
function duoUnwrap(w) {
  return w && !w.d && "v" in w ? w.v : undefined;
}
/* Put one part into a person. "v" undefined removes the part. */
function duoPut(c, key, v) {
  const i = key.indexOf("."),
    top = i > 0 ? key.slice(0, i) : key,
    sub = i > 0 ? key.slice(i + 1) : "";
  if (DUO_SKIP[top] || DUO_LOCAL[key] || (DUO_DEEP[top] && !sub)) return;
  const val = v === undefined ? undefined : JSON.parse(JSON.stringify(v));
  if (DUO_DEEP[top]) {
    if (!duoPlain(c[top])) {
      if (val === undefined) return;
      c[top] = {};
    }
    if (val === undefined) delete c[top][sub];
    else c[top][sub] = val;
    return;
  }
  if (val === undefined) delete c[key];
  else c[key] = val;
}

/* ---------- the words ---------- */
const DUO_LABEL = {
  take: "Take-home pay",
  low: "Lowest month of pay",
  spend: "Spending each month",
  inv: "Investments",
  debt: "Debt",
  months: "Emergency fund",
  age: "Age",
  ret: "Age to stop work",
  death: "Age the plan runs to",
  payFreq: "How often pay comes",
  payNext: "Next payday",
  spends: "Spending lines",
  incs: "Income lines",
  cashes: "Cash accounts",
  invs: "Investment accounts",
  debts: "Debts",
  accts: "Accounts",
  goals: "Goals",
  moves: "Next steps",
  plate: "What's on your plate",
  diary: "The diary",
  hist: "The history",
  nodes: "Skills",
  skills: "Skills",
  paydays: "Paydays",
  home: "Home",
  work: "Work",
  rel: "Relationship",
  deps: "People who depend on you",
  mort: "Home loan",
  sharp: "How exact each number is",
  "x.plan": "Tasks",
};
const DUO_MONEY = { take: 1, low: 1, spend: 1, inv: 1, debt: 1, moveOut: 1 };
function duoLabel(key) {
  return DUO_LABEL[key] || "A part of the plan";
}
/* The value of a part in words, for a note. Lists and bags have no short words: the note names the part only. */
function duoValText(key, v) {
  if (v === undefined || v === null) return "";
  if (typeof v === "number" && isFinite(v))
    return DUO_MONEY[key] && typeof money === "function" ? money(v) : String(Math.round(v * 100) / 100);
  if (typeof v === "string" && v.length <= 40) return v;
  return "";
}
function duoAgo(at, now) {
  const s = Math.max(0, Math.round(((now || Date.now()) - new Date(at).getTime()) / 1000));
  return s < 90
    ? "just now"
    : s < 3600
      ? Math.round(s / 60) + " min ago"
      : s < 86400
        ? Math.round(s / 3600) + " hr ago"
        : Math.round(s / 86400) + " days ago";
}

/* ---------- what this device remembers of each plan ---------- */
function duoStore() {
  if (DUO.store) return DUO.store;
  let s = null;
  try {
    const t = typeof localStorage !== "undefined" ? localStorage.getItem(DUO_KEY) : null;
    s = t ? JSON.parse(t) : null;
  } catch (e) {
    report(e, "duo.js: duoStore");
  }
  DUO.store = s && typeof s === "object" ? s : {};
  return DUO.store;
}
function duoKeep() {
  try {
    if (typeof localStorage !== "undefined") localStorage.setItem(DUO_KEY, JSON.stringify(duoStore()));
  } catch (e) {
    report(e, "duo.js: duoKeep");
  }
}
function duoMem(id, make) {
  const S = duoStore();
  if (!S[id] && make) S[id] = { sig: null, seen: "", notes: [], names: {}, wait: 0, at: 0 };
  return S[id] || null;
}
function duoWho(id, uid) {
  const m = duoMem(id);
  return (m && m.names && m.names[uid]) || "Someone on this plan";
}
function duoNote(m, n) {
  /* the name as it is now stays with the note: the words still say who, after that person left the plan */
  if (!n.name && n.by && m.names && m.names[n.by]) n.name = m.names[n.by];
  n.id = "n" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  m.notes = [n].concat(m.notes || []).slice(0, DUO_NOTES);
}

/* ---------- who is asking ---------- */
/* The account that is signed in on this device, or "" (a visitor, a sample game, a coach inside a client's game). */
function duoMe() {
  try {
    if (typeof SUPA === "undefined" || !SUPA || !SUPA.on || !SUPA.sb || !SUPA.uid || SUPA.as) return "";
    return SUPA.uid;
  } catch (e) {
    report(e, "duo.js: duoMe");
    return "";
  }
}
function duoShared() {
  try {
    return typeof G !== "undefined" && G && !G.demo && G.chars ? G.chars.filter(c => c && c.shared && c.shared.id) : [];
  } catch (e) {
    report(e, "duo.js: duoShared");
    return [];
  }
}

/* ---------- the database, behind one small object (the tests put a stand-in here) ---------- */
function duoIo() {
  if (DUO.io) return DUO.io;
  const sb = () => SUPA.sb,
    one = async q => {
      const r = await q;
      if (r.error) throw r.error;
      return r.data;
    };
  return {
    make: (name, mine) => one(sb().rpc("make_together", { name_in: name, my_name: mine })),
    invite: p => one(sb().rpc("together_invite", { p })),
    join: (code, mine) => one(sb().rpc("join_together", { code_in: code, my_name: mine })),
    put: (p, changes) => one(sb().rpc("together_put", { p, changes })),
    leave: p => one(sb().rpc("leave_together", { p })),
    plan: async p => (await one(sb().from("together_plans").select("id,name").eq("id", p).limit(1)))[0] || null,
    members: p => one(sb().from("together_members").select("user_id,name").eq("plan_id", p)),
    invites: (p, me) =>
      one(sb().from("together_invites").select("code,made_at,used_by").eq("plan_id", p).eq("made_by", me)),
    uninvite: code => one(sb().rpc("together_uninvite", { code_in: code })),
    probe: () => one(sb().from("together_plans").select("id").limit(1)),
    rows: (p, since) => {
      let q = sb().from("together_fields").select("key,value,changed_by,changed_at,prev,prev_by").eq("plan_id", p);
      if (since) q = q.gt("changed_at", since);
      return one(q.order("changed_at", { ascending: true }));
    },
  };
}
/* True when the database does not have the tables of this feature yet (the file of 2026-12-27 was not run). */
function duoMissing(e) {
  const s = String((e && (e.code || "")) + " " + (e && (e.message || "")));
  return /PGRST202|PGRST205|42883|42P01|does not exist|Could not find/i.test(s);
}
function duoFail(e, where) {
  if (duoMissing(e)) DUO.off = true;
  DUO.err = duoMissing(e)
    ? "waits"
    : /not your plan/i.test(String(e && e.message))
      ? "gone"
      : /too many parts/i.test(String(e && e.message))
        ? "large"
        : "offline";
  if (DUO.err !== "offline") report(e, "duo.js: " + where);
}

/* ---------- the sync of one shared person ---------- */
/* One round: read what changed in the database, set it against what changed here, write what is left to send.
   Returns { got, sent, both } (counts), or null when the round did not run. */
async function duoSync(c) {
  const me = duoMe(),
    id = c && c.shared && c.shared.id;
  if (!me || !id || DUO.busy[id]) return null;
  DUO.busy[id] = true;
  const out = { got: 0, sent: 0, both: 0, news: 0 };
  try {
    const io = duoIo(),
      m = duoMem(id, true),
      first = !m.sig,
      rows = (await io.rows(id, first ? "" : duoSince(m.seen))) || [];
    /* Who is on the plan, read each round: the list follows a person who joined or left, and a note says so. */
    {
      const was = m.names || {},
        knew = Object.keys(was).length > 0,
        names = {};
      ((await io.members(id)) || []).forEach(x => (names[x.user_id] = x.name || "Someone on this plan"));
      if (knew && !first) {
        const at = new Date().toISOString();
        Object.keys(names).forEach(u => {
          if (!was[u] && u !== me) {
            duoNote(m, { kind: "joined", by: u, name: names[u], at });
            out.news++;
          }
        });
        Object.keys(was).forEach(u => {
          if (!names[u] && u !== me) {
            duoNote(m, { kind: "left", by: u, name: was[u], at });
            out.news++;
          }
        });
      }
      m.names = names;
    }
    /* The invite links this person made that are still open (not used, under 7 days old), the newest first. A
       stand-in with no such read keeps what the sheet has. */
    if (io.invites) {
      const week = Date.now() - 7 * 86400000,
        all = (await io.invites(id, me)) || [];
      m.inv = all
        .filter(x => !x.used_by && new Date(x.made_at).getTime() > week)
        .sort((a, b) => (a.made_at < b.made_at ? 1 : -1))
        .map(x => x.code);
      m.invRead = true;
    }
    const sig = m.sig || {},
      ver = m.ver || {},
      local = duoFlat(c),
      lsig = {};
    Object.keys(local).forEach(k => (lsig[k] = duoSig(local[k])));
    /* what changed here since the last round */
    const pend = {};
    if (!first) {
      Object.keys(lsig).forEach(k => {
        if (sig[k] !== lsig[k]) pend[k] = 1;
      });
      Object.keys(sig).forEach(k => {
        if (!(k in lsig)) pend[k] = 1;
      });
    }
    const had = {};
    rows.forEach(r => {
      const k = r.key,
        rv = duoUnwrap(r.value),
        rs = rv === undefined ? undefined : duoSig(rv);
      had[k] = 1;
      if (r.changed_at > (m.seen || "")) m.seen = r.changed_at;
      if (ver[k] && r.changed_at <= ver[k]) return; /* this write was read before (the look goes back 30 seconds) */
      ver[k] = r.changed_at;
      if (rs === lsig[k]) {
        /* the same value on both sides */
        if (rs === undefined) delete sig[k];
        else sig[k] = rs;
        delete pend[k];
        return;
      }
      if (pend[k] && r.changed_by !== me) {
        /* two people changed this part: the value of this device goes out last and stays; the note keeps both */
        out.both++;
        duoNote(m, {
          kind: "both",
          key: k,
          by: r.changed_by,
          at: r.changed_at,
          theirs: duoWrap(rv),
          mine: duoWrap(local[k]),
        });
        return;
      }
      if (pend[k]) return; /* an older write of this same person: the newer value of this device goes out */
      duoPut(c, k, rv);
      if (rs === undefined) delete sig[k];
      else sig[k] = rs;
      out.got++;
      /* a note for a part with a plain name (a number, a list); the small marks of a feature come in with no note */
      if (r.changed_by !== me && !first && DUO_LABEL[k])
        duoNote(m, {
          kind: "theirs",
          key: k,
          by: r.changed_by,
          at: r.changed_at,
          theirs: duoWrap(rv),
          mine: r.prev && r.prev_by === me ? r.prev : duoWrap(local[k]),
        });
    });
    /* A first look. A plan with no part yet (the person who shares it): each part goes out. A plan that has
       parts: the database wins, and a part that only this device has is not sent. */
    if (first)
      Object.keys(lsig).forEach(k => {
        if (had[k]) return;
        if (rows.length) sig[k] = lsig[k];
        else pend[k] = 1;
      });
    const now = duoFlat(c),
      changes = {},
      big = [];
    Object.keys(pend).forEach(k => {
      const w = duoWrap(now[k]);
      if (JSON.stringify(w).length > DUO_BIG) big.push(k);
      else changes[k] = w;
    });
    m.big = big;
    if (Object.keys(changes).length) {
      const t = await io.put(id, changes);
      Object.keys(changes).forEach(k => {
        if (t) ver[k] = String(t);
        if (changes[k].d) delete sig[k];
        else sig[k] = duoSig(changes[k].v);
      });
      out.sent = Object.keys(changes).length;
    }
    m.sig = sig;
    m.ver = ver;
    m.wait = 0;
    m.at = Date.now();
    DUO.err = "";
    DUO.off = false;
    duoKeep();
  } catch (e) {
    duoFail(e, "duoSync");
    const m = duoMem(id);
    if (m) m.wait = duoWaiting(c);
    out.err = DUO.err;
  }
  DUO.busy[id] = false;
  return out;
}
/* The next look starts 30 seconds before the last write seen: a write that was under way at that moment is not
   missed. m.ver keeps the time of the last write read for each part, so no write is read two times. */
function duoSince(seen) {
  const t = new Date(seen || 0).getTime();
  return t > 0 ? new Date(t - 30000).toISOString() : "";
}
/* How many parts of this person wait to go to the database. */
function duoWaiting(c) {
  const m = duoMem(c && c.shared && c.shared.id);
  if (!m || !m.sig) return 0;
  const local = duoFlat(c);
  let n = 0;
  Object.keys(local).forEach(k => {
    if (m.sig[k] !== duoSig(local[k])) n++;
  });
  Object.keys(m.sig).forEach(k => {
    if (!(k in local)) n++;
  });
  return n;
}
/* Sync each shared person of this game. When a value from the other phone came in, save the game and draw it. */
async function duoSyncAll() {
  const L = duoShared();
  if (!L.length || !duoMe()) return 0;
  let got = 0,
    told = 0;
  for (const c of L) {
    const r = await duoSync(c);
    if (r) {
      got += r.got;
      told += r.got + r.both + r.sent + (r.news || 0);
    }
  }
  DUO.at = Date.now();
  try {
    if (got && typeof save === "function") {
      DUO.quiet = true; /* this save came from the other phone: it does not start a new round */
      save();
      DUO.quiet = false;
      if (typeof clApply === "function") clApply();
      else if (typeof render === "function") render();
    } else if (told && typeof duoPaint === "function") duoPaint(); /* twophones.js: the open sheet and the Home row */
  } catch (e) {
    DUO.quiet = false;
    report(e, "duo.js: duoSyncAll");
  }
  return got;
}
/* Part of saveQuiet() in ui.js. Each save of a game with a shared person goes to the database a moment later. */
function duoQueue() {
  if (DUO.quiet || !duoMe() || !duoShared().length) return;
  clearTimeout(DUO.timer);
  DUO.timer = setTimeout(() => {
    DUO.timer = null;
    duoSyncAll();
  }, 1500);
}

/* ---------- start, invite, join, leave ---------- */
/* A name for the other people to see: one short word from the email address. */
function duoMyName() {
  try {
    const e =
      String((typeof SUPA !== "undefined" && SUPA && SUPA.email) || "")
        .split("@")[0]
        .replace(/[^A-Za-z]+/g, " ")
        .trim()
        .split(" ")[0] || "";
    return e ? e.charAt(0).toUpperCase() + e.slice(1, 20).toLowerCase() : "";
  } catch (e) {
    report(e, "duo.js: duoMyName");
    return "";
  }
}
/* Make person c a shared plan. Returns the id of the plan, or "" (DUO.err says why). */
async function duoShare(c, mine) {
  if (!duoMe() || !c || c.demo || (c.shared && c.shared.id)) return "";
  try {
    const id = await duoIo().make(
      String(c.name || "Our plan").slice(0, 40),
      String(mine || duoMyName() || "Me").slice(0, 40)
    );
    if (!id) return "";
    c.shared = { id: id, at: Date.now() };
    duoMem(id, true);
    DUO.err = "";
    DUO.off = false;
    const r = await duoSync(c);
    if (typeof save === "function") {
      DUO.quiet = true;
      save();
      DUO.quiet = false;
    }
    return r && r.err ? "" : id;
  } catch (e) {
    DUO.quiet = false;
    duoFail(e, "duoShare");
    return "";
  }
}
/* A one-time code for one more person, as a link to this page. */
function duoLink(code, href) {
  const h = String(href || (typeof location !== "undefined" ? location.origin + location.pathname : ""))
    .split("?")[0]
    .split("#")[0];
  return h + "?join=" + encodeURIComponent(code);
}
async function duoInvite(c) {
  const id = c && c.shared && c.shared.id;
  if (!duoMe() || !id) return "";
  try {
    const code = duoJoinClean(await duoIo().invite(id)),
      m = duoMem(id, true);
    if (code) m.inv = [code].concat((m.inv || []).filter(x => x !== code));
    duoKeep();
    DUO.err = "";
    return code;
  } catch (e) {
    duoFail(e, "duoInvite");
    return "";
  }
}
/* Cancel an open invite link that this person made. True when it no longer works. DUO.err says why not: "unlink"
   when the database does not have this one function yet (the link then stops by itself after 7 days). */
async function duoUninvite(c, code) {
  const id = c && c.shared && c.shared.id,
    k = duoJoinClean(code);
  if (!duoMe() || !id || !k) return false;
  try {
    const io = duoIo();
    if (!io.uninvite) throw { code: "PGRST202", message: "Could not find the function together_uninvite" };
    await io.uninvite(k);
    const m = duoMem(id, true);
    m.inv = (m.inv || []).filter(x => x !== k);
    duoKeep();
    DUO.err = "";
    return true;
  } catch (e) {
    if (duoMissing(e)) DUO.err = "unlink";
    else duoFail(e, "duoUninvite");
    return false;
  }
}
/* Is the database part of this feature there? Asked when the sheet opens, so "not switched on yet" shows before a
   tap on Share. True, false, or null when nothing could be asked (offline, a stand-in with no such read). */
async function duoProbe() {
  if (!duoMe()) return null;
  try {
    const io = duoIo();
    if (!io.probe) return null;
    await io.probe();
    DUO.off = false;
    if (DUO.err === "waits") DUO.err = "";
    return true;
  } catch (e) {
    if (duoMissing(e)) {
      DUO.off = true;
      DUO.err = "waits";
      return false;
    }
    return null;
  }
}
/* Is this note still about the value the plan has now? Only the newest note of a part offers its button, and only
   while the part still has the value that note left in it. */
function duoNoteLive(c, m, n) {
  if (!n || n.done || !n.key) return false;
  if ((m.notes || []).find(x => x.key === n.key) !== n) return false;
  const sig = v => (v === undefined ? "none" : duoSig(v));
  return sig(duoFlat(c)[n.key]) === sig(duoUnwrap(n.kind === "both" ? n.mine : n.theirs));
}
/* A name that no person of this game has. */
function duoFreeName(want) {
  const base = String(want || "Shared plan").slice(0, 34) || "Shared plan",
    has = n => G.chars.some(c => c.name === n);
  if (!has(base)) return base;
  for (let i = 2; i < 50; i++) if (!has(base + " " + i)) return base + " " + i;
  return base + " " + Date.now();
}
/* Join the plan of a code. The plan comes into this game as one more person, and that person is opened.
   Returns the person, or null (DUO.err says why). */
async function duoJoin(code, mine) {
  const k = duoJoinClean(code);
  if (!duoMe() || !k) return null;
  try {
    const io = duoIo(),
      id = await io.join(k, String(mine || duoMyName() || "Me").slice(0, 40));
    if (!id) return null;
    let c = duoShared().find(x => x.shared.id === id);
    if (!c) {
      const p = await io.plan(id);
      if (G.demo) {
        /* only the sample game is on this device: the shared plan becomes the game of this account */
        G.chars = [];
        G.demo = false;
        G.active = 0;
      }
      c = newChar({ name: duoFreeName(p && p.name), shared: { id: id, at: Date.now() } });
      G.chars.push(c);
      G.active = G.chars.length - 1;
      const m = duoMem(id, true);
      m.sig = null; /* a first look: the values of the database win */
    }
    DUO.err = "";
    DUO.off = false;
    const r = await duoSync(c);
    duoJoinDone();
    if (typeof save === "function") {
      DUO.quiet = true;
      save();
      DUO.quiet = false;
    }
    return r && r.err ? null : c;
  } catch (e) {
    DUO.quiet = false;
    duoFail(e, "duoJoin");
    if (/used, too old or unknown/i.test(String(e && e.message))) {
      DUO.err = "code";
      duoJoinDone();
    } else if (/full/i.test(String(e && e.message))) DUO.err = "full";
    return null;
  }
}
/* Leave the plan. The person stays in this game as an own copy, and nothing more is sent or read. */
async function duoLeave(c) {
  const id = c && c.shared && c.shared.id;
  if (!id) return false;
  try {
    if (duoMe()) await duoIo().leave(id);
  } catch (e) {
    duoFail(e, "duoLeave");
    if (DUO.err === "offline") return false;
  }
  delete c.shared;
  delete duoStore()[id];
  duoKeep();
  if (typeof save === "function") save();
  return true;
}

/* ---------- the link of an invite ---------- */
function duoJoinClean(s) {
  const c = String(s == null ? "" : s)
    .trim()
    .toLowerCase();
  return /^[a-z0-9]{20,64}$/.test(c) ? c : "";
}
/* The code of the link is kept on this device from the first page load until the plan is joined, because the
   link in the confirmation email does not carry it. */
function duoJoinKeep(search, store) {
  try {
    const q = duoJoinClean(new URLSearchParams(search || "").get("join"));
    if (q && store) store.setItem(DUO_JOIN, q);
    return q;
  } catch (e) {
    report(e, "duo.js: duoJoinKeep");
    return "";
  }
}
function duoJoinCode() {
  if (DUO.joinDone) return "";
  try {
    return DUO.join || (typeof localStorage === "undefined" ? "" : duoJoinClean(localStorage.getItem(DUO_JOIN)));
  } catch (e) {
    report(e, "duo.js: duoJoinCode");
    return "";
  }
}
function duoJoinDone() {
  DUO.join = "";
  DUO.joinDone = true;
  try {
    if (typeof localStorage !== "undefined" && localStorage.removeItem) localStorage.removeItem(DUO_JOIN);
  } catch (e) {
    report(e, "duo.js: duoJoinDone");
  }
}
/* Part of suGateTop() in supa.js: one line on the sign-up screen for a person who came by an invite link. */
function duoGateLine() {
  return duoJoinCode()
    ? `<p class="su-join" style="margin:0 0 12px;padding:10px 12px;border:1px solid var(--line,#3a55a0);border-radius:12px;font-size:14px"><b>You were invited to a shared plan.</b> Make your own account, or sign in, and the plan opens.</p>`
    : "";
}
if (typeof location !== "undefined" && typeof localStorage !== "undefined")
  DUO.join = duoJoinKeep(location.search, localStorage);
