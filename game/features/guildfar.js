/* ============================================================================
   SLAM the Game: features/guildfar.js
   PURPOSE     The screens of a guild whose people are on their own phones: make one, join with a code, pick what
               the others may see (the four switches), the monthly money date, a code for one more person, leave.
               A part of the sheet "Your guild" (guild.js) for a player who is signed in.
   INPUT       account/guildnet.js (GN and its functions). The open sheet: W.kind guild, W.gn (a new guild or a
               code that is being answered: { how, n, code, me }), W.gnleave.
   OUTPUT      Functions: gfOn (this part shows), gfAsk (the open small question), gfPart (the tile and cards), gfOpen
               (reads the guild when the sheet opens), gfNext (the next date), gfDateSteps (the prompts of the
               date), gfHeld. Lists of questions (oqAdd): gfnew, gfjoin, gfset. Actions (ACT): gfgo, gfno, gfmake,
               gfenter, gfshow, gfwho, gfpick, gfcode, gfcopy, gfsend, gfday, gfdate, gfleave, gfstay, gfout,
               gfagain.
   DEPENDS ON  core/report.js, core/play.js (plNextMonthly), account/duo.js (duoMe), account/guildnet.js,
               screens/ui.js (esc, sheet, drawSheet, nice), screens/dash.js, features/oneq.js, features/ask.js,
               features/guild.js (gdG, gdSheet, gdDateSheet).
   RULES       Everything starts Hidden. Only four things can be shown and none of them is a money number. The
               one-device guild of guild.js stays as it is; with no account this file shows nothing.
   ========================================================================= */
const GF_SHOW = [
  ["era", "My era", "The name of the stage you are at"],
  ["steps", "Steps done this month", "A count, no names"],
  ["streak", "My day streak", "Days in a row you checked in"],
  ["win", "My latest win", "The name of the last step you finished"],
];
const GF_ERR = {
  code: "That code is used already, or it is not a code of a guild. Ask for a new one.",
  gone: "You are not in this guild now, so nothing was changed.",
  waits: "Guilds between phones are not on right now. Nothing was changed.",
  offline: "No connection right now. Nothing was changed. Try again in a moment.",
};
const gfOn = () => !!(duoMe() && !G.demo);
const gfErr = () => (GN.err ? `<div class="tile small" role="status" data-fid="gf:err">${GF_ERR[GN.err]}</div>` : "");
const gfMyName = c => String((c && c.name) || "").slice(0, 24);

/* ---------- the small questions ---------- */
const gfQName = (c, put, now) => ({
  k: "me",
  n: "Your name there",
  q: "What should the others call you?",
  plain: true,
  opts: [],
  typed: "text",
  max: 24,
  ph: "A first name or a nickname",
  idk: gfMyName(c) && !now ? "Use " + esc(gfMyName(c)) : false,
  now: now ? { v: now, cf: 3 } : null,
  show: v => esc(v),
  put,
  drop: () => put(gfMyName(c)),
  why: "It is the name on your row. The others see it even when you show nothing else.",
  find: "Any name they know you by. It does not have to be your full name.",
});
const gfQGuild = (put, now) => ({
  k: "n",
  n: "The guild's name",
  q: "What do you call this guild?",
  plain: true,
  opts: [],
  typed: "text",
  max: 40,
  ph: "For example: The Tuesday table",
  idk: "Leave the name out",
  now: now ? { v: now, cf: 3 } : null,
  show: v => esc(v),
  put,
  drop: () => put(""),
  why: "So each of you knows which group it is.",
  find: "What do you call this group when you talk about it? Only its members see the name.",
});
const gfDraft = k => v => {
  W.gn[k] = v;
  GN.err = "";
};
oqAdd("gfnew", c => (W && W.gn ? [gfQGuild(gfDraft("n"), W.gn.n), gfQName(c, gfDraft("me"), W.gn.me)] : []), {
  draft: true,
  done: "See this guild",
  back: ["gfno", ""],
});
oqAdd(
  "gfjoin",
  c =>
    W && W.gn
      ? [
          {
            k: "code",
            n: "The code",
            q: "Which code did you get?",
            plain: true,
            opts: [],
            typed: "text",
            max: 40,
            ph: "ABCDE-FGHJK",
            idk: false,
            now: W.gn.code ? { v: W.gn.code, cf: 3 } : null,
            show: v => esc(gnCodeShow(gnCodeClean(v))),
            put: gfDraft("code"),
            drop: () => {},
            why: "A guild is private. The code opens it for one person, one time.",
            find: "The message from the person who invited you. Small or capital letters both work.",
          },
          gfQName(c, gfDraft("me"), W.gn.me),
        ]
      : [],
  { draft: true, done: "See this code", back: ["gfno", ""] }
);
/* A guild you are in: its name, and your name there. Each answer goes to the database at once. */
oqAdd(
  "gfset",
  c => {
    const g = gnGuild(),
      r = gnMine();
    if (!g || !r) return [];
    return [
      gfQGuild(v => gfRun(() => gnEdit({ name: v })), g.name),
      gfQName(c, v => gfRun(() => gnShare(gnOn(r), v)), (r.shown || {}).name),
    ];
  },
  { draft: true }
);
function gfAsk(c) {
  if (!gfOn()) return "";
  return oqBody("gfnew", c) || oqBody("gfjoin", c) || oqBody("gfset", c);
}

/* ---------- the date ---------- */
function gfNext() {
  const g = gnGuild(),
    held = (gdG().farHeld || {})[GN.g];
  return g && g.date_day ? plNextMonthly(todayISO(), g.date_day, held === todayISO()) : null;
}
/* The prompts of the date, filled with what each member shows. */
function gfDateSteps() {
  const V = gnMembers();
  return [
    { t: "One win each", l: V.map(v => v.name + ": " + (v.win || "say one thing that went well this month")) },
    {
      t: "The guild this month",
      l: V.map(
        v =>
          v.name +
          (v.steps != null
            ? ": " + v.steps + (v.steps === 1 ? " step" : " steps") + " done"
            : ": share what you worked on") +
          (v.streak != null ? ", a " + v.streak + "-day streak" : "")
      ),
    },
    { t: "One next turn each", l: V.map(v => v.name + ": pick one thing before next time") },
    { t: "Set the next one, and end with something nice", l: ["The next date is the same day next month."] },
  ];
}
async function gfHeld() {
  const X = gdG(),
    g = gnGuild();
  X.farHeld = Object.assign({}, X.farHeld, { [GN.g]: todayISO() });
  save();
  ACT.guild();
  if (g && !g.date_day) await gfRun(() => gnEdit({ date_day: Math.min(28, +todayISO().slice(8, 10)) }));
}

/* ---------- the screen ---------- */
function gfFacts(v) {
  const L = [
    v.era,
    v.steps != null ? v.steps + (v.steps === 1 ? " step" : " steps") + " this month" : null,
    v.streak != null ? v.streak + "-day streak" : null,
    v.win ? "Latest win: " + v.win : null,
  ].filter(Boolean);
  if (!L.length) return "Shows only a name";
  return L.join(" · ") + (v.at && v.at !== todayISO() ? " · sent " + nice(v.at) : "");
}
function gfNew(c) {
  const o = W.gn,
    join = o.how === "join",
    id = join ? "gfjoin" : "gfnew",
    ok = join ? o.code && o.me : o.me,
    dis = W.busy || !ok ? " disabled" : "";
  return dkCard(
    join ? "Join a guild" : "A new guild",
    `<div class="stack" style="gap:6px">${oqRows(id, c)}<div class="tiny muted">The others see your name. All four switches start Hidden, and no money number is ever sent.</div>${gfErr()}<button class="primary wide" data-a="${join ? "gfenter" : "gfmake"}"${dis}>${W.busy ? "One moment" : join ? "Join this guild" : "Make this guild"}</button><button class="ghost wide slim" data-a="gfno">Not now</button></div>`
  );
}
function gfPart(c) {
  if (!gfOn()) return "";
  if (W.gn) return gfNew(c);
  if (!GN.read || GN.uid !== duoMe())
    return GN.err
      ? gfErr() + `<button class="ghost wide slim" data-a="gfagain">Try again</button>`
      : `<div class="tile small" role="status">Looking for your guild.</div>`;
  const g = gnGuild(),
    r = gnMine();
  if (!g || !r)
    return dkCard(
      "A guild on your own phones",
      `<div class="stack" style="gap:6px"><div class="small">People you trust, each on their own account. You all pick what the others see, and you meet once a month.</div>${gfErr()}<button class="primary wide" data-a="gfgo" data-v="new">Make a guild</button><button class="ghost wide" data-a="gfgo" data-v="join">I have a code</button></div>`
    );
  const dis = W.busy ? " disabled" : "",
    V = gnMembers(),
    on = gnOn(r),
    who = gnPerson(),
    nx = gfNext(),
    code = GN.codes[0],
    name = g.name || "Your guild";
  if (W.gnleave)
    return dkCard(
      "Leave " + name + "?",
      `<div class="stack" style="gap:6px"><div class="small">Your name and what you showed go away for the others. ${V.length > 1 ? "The guild stays with them. To come back you need a new code." : "You are the only one in it, so the guild ends."}</div>${gfErr()}<button class="primary wide" data-a="gfout"${dis}>Leave this guild</button><button class="ghost wide slim" data-a="gfstay">Stay</button></div>`
    );
  const pick =
      GN.guilds.length > 1
        ? `<div class="chips">${GN.guilds.map(x => `<button class="chip ${x.id === g.id ? "on" : ""}" data-a="gfpick" data-v="${esc(x.id)}">${esc(x.name || "A guild with no name")}</button>`).join("")}</div>`
        : "",
    people = dkCard(
      name,
      `<div class="stack" style="gap:6px">${V.map(v => `<div class="tile stack" style="gap:2px" data-fid="gf:m"><b class="small">${esc(v.name)}${v.me ? ` <span class="tiny muted">(you)</span>` : ""}</b><div class="tiny muted">${esc(gfFacts(v))}</div></div>`).join("")}${
        code
          ? `<div class="tile stack" style="gap:6px" data-fid="gf:code"><b class="small">A code for one more person</b><div class="bignum" style="letter-spacing:2px">${esc(gnCodeShow(code))}</div><div class="tiny muted">It works one time. They open Your guild on their phone, signed in, and tap I have a code. Send it only to the person it is for: it has no end date.</div><div class="row" style="gap:8px;flex-wrap:wrap"><button class="ghost slim" data-a="gfcopy" style="min-height:44px">${W.copied ? "Copied ✓" : "Copy the code"}</button>${typeof navigator !== "undefined" && navigator.share ? `<button class="ghost slim" data-a="gfsend" style="min-height:44px">Send it</button>` : ""}</div></div>`
          : `<button class="${V.length > 1 ? "ghost" : "primary"} wide" data-a="gfcode"${dis}>Invite one more person</button>`
      }</div>`,
      { right: dkPill(V.length === 1 ? "Just you" : V.length + " people") }
    ),
    share = dkCard(
      "What the others may see",
      (who
        ? ""
        : `<div class="small">Which person of this game are you?</div><div class="chips">${G.chars.map((x, i) => `<button class="chip" data-a="gfwho" data-v="${i}">${esc(x.name)}</button>`).join("")}</div>`) +
        `<div class="stack" style="gap:6px">` +
        GF_SHOW.map(
          s =>
            `<div class="row between" style="gap:8px"><span class="small">${s[1]}<div class="tiny muted">${s[2]}</div></span><button class="chip ${on.includes(s[0]) ? "on" : ""}" data-a="gfshow" data-v="${s[0]}" aria-pressed="${on.includes(s[0])}"${W.busy || !who ? " disabled" : ""}>${on.includes(s[0]) ? "Shown" : "Hidden"}</button></div>`
        ).join("") +
        `</div><div class="tiny muted" style="margin-top:6px">${who && G.chars.length > 1 ? "From " + esc(who.name) + ". " : ""}Never a money number. Hidden takes it away for the others too.</div>`
    ),
    date = dkCard(
      "The monthly money date",
      `<div class="small">${nx ? "Next one: " + esc(nice(nx)) + (nx === todayISO() ? " (today)" : "") : "Pick a day of the month. It is the same for all of you."}</div><div class="chips">${[1, 5, 10, 15, 20, 25].map(d => `<button class="chip ${g.date_day === d ? "on" : ""}" data-a="gfday" data-v="${d}"${dis}>The ${d}${d === 1 ? "st" : "th"}</button>`).join("")}</div><button class="ghost wide" data-a="gfdate">Start the money date</button><div class="tiny muted">About 20 minutes, together or on a call, four prompts.</div>`
    ),
    more = `<details class="tile"><summary>Names, or leave</summary><div class="stack" style="gap:6px;margin-top:8px">${oqRows("gfset", c)}<button class="ghost wide slim" data-a="gfleave">Leave this guild</button></div></details>`;
  return pick + gfErr() + people + share + date + more;
}

/* ---------- the actions ---------- */
/* One call at a time. The sheet is drawn before and after; a sheet that was closed stays closed. */
async function gfRun(f) {
  const w = W;
  if (!w || w.busy) return false;
  w.busy = true;
  drawSheet();
  const ok = await f();
  w.busy = false;
  if (W === w) drawSheet();
  return ok;
}
async function gfOpen() {
  if (!gfOn()) return;
  const w = W;
  if (GN.uid && GN.uid !== duoMe())
    Object.assign(GN, { read: false, g: "", rows: [], guilds: [], members: [], codes: [] });
  const ok = await gnLoad();
  if (W === w) drawSheet();
  if (ok && (await gnRefresh()) && W === w) drawSheet();
}
Object.assign(ACT, {
  gfgo: t => {
    const how = t.dataset.v === "join" ? "join" : "new";
    W.gn = { how };
    GN.err = "";
    ACT.oqopen({ dataset: { v: how === "join" ? "gfjoin" : "gfnew" } });
  },
  gfno: () => {
    W.gn = null;
    W.oq = null;
    GN.err = "";
    drawSheet();
  },
  gfmake: () =>
    gfRun(async () => {
      if (await gnMake(C(), W.gn.n, W.gn.me)) W.gn = null;
    }),
  gfenter: () =>
    gfRun(async () => {
      if (await gnJoin(C(), W.gn.code, W.gn.me)) W.gn = null;
    }),
  gfshow: t => {
    const k = t.dataset.v,
      on = gnOn(gnMine());
    if (!GN_KEYS.includes(k)) return;
    return gfRun(() => gnShare(on.includes(k) ? on.filter(x => x !== k) : on.concat([k])));
  },
  gfwho: t => {
    gnBePerson(G.chars[+t.dataset.v]);
    drawSheet();
  },
  gfpick: t => gfRun(() => gnLoad(t.dataset.v)),
  gfcode: () => gfRun(gnInvite),
  gfcopy: () => {
    try {
      const p = navigator.clipboard.writeText(gnCodeShow(GN.codes[0]));
      if (p && p.catch) p.catch(e => report(e, "guildfar.js: gfcopy (2)"));
    } catch (e) {
      report(e, "guildfar.js: gfcopy");
    }
    W.copied = true;
    drawSheet();
  },
  gfsend: () => {
    try {
      navigator
        .share({
          title: "SLAM the Game",
          text: "Join my guild in SLAM the Game: Menu, Your guild, I have a code. The code: " + gnCodeShow(GN.codes[0]),
        })
        .then(
          () => {},
          () => {}
        );
    } catch (e) {
      report(e, "guildfar.js: gfsend");
    }
  },
  gfday: t => gfRun(() => gnEdit({ date_day: +t.dataset.v })),
  gfdate: () => {
    W = { kind: "gddate", step: 0, far: true };
    sheet(gdDateSheet);
  },
  gfleave: () => {
    W.gnleave = true;
    drawSheet();
  },
  gfstay: () => {
    W.gnleave = false;
    drawSheet();
  },
  gfout: () =>
    gfRun(async () => {
      if (await gnLeave()) W.gnleave = false;
    }),
  gfagain: () => {
    GN.err = "";
    drawSheet();
    return gfOpen();
  },
});
/* When the page opens on a device whose account is in a guild, today's facts go out one time. */
function gfBoot() {
  if (typeof document === "undefined" || !document.getElementById || !document.getElementById("app")) return;
  try {
    if (typeof localStorage === "undefined" || !localStorage.getItem(GN_MARK)) return;
    setTimeout(async () => {
      if (gfOn() && localStorage.getItem(GN_MARK) === duoMe() && (await gnLoad())) await gnRefresh();
    }, 8000);
  } catch (e) {
    report(e, "guildfar.js: gfBoot");
  }
}
gfBoot();
