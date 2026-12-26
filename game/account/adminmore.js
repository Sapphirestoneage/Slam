/* ============================================================================
   SLAM the Game: account/adminmore.js
   PURPOSE     Four more sections of the admin page (admin.html): the Reports inbox (each bug, idea
               and confusing screen that a person reported, the newest first), the audit log (who did
               what to whom, the newest first), the health view (sign-ups, accounts with no saved game,
               failed saves), and "Export all data" (one backup file).
   INPUT       The Supabase client of the admin page (sb). The database functions admin_audit_list,
               admin_health and admin_backup (supabase/migrations/20261124170000_roles_audit_coach.sql).
               The table reports (supabase/migrations/20261125190000_reports.sql).
   OUTPUT      Functions: amAction, amAuditRows, amHealthRows, amLoad, amHTML, amClick, amReportsHTML,
               amReportWho, amReportClick, amFirstHTML (the time to the first number, core/firstnum.js),
               amCjHTML (the Confidence and Joy check, core/cjcore.js).
   DEPENDS ON  core/report.js, core/reportcore.js (the rows of the inbox). admin.html gives sb, esc, day
               and S (the accounts), and calls amLoad, amHTML and amClick.
               Only admin.html loads this file.
   RULES       Each section is collapsed until the admin opens it. The database checks is_admin()
               again for each function. Before the database file has run, each section says so.
   ========================================================================= */
const AM = {
  audit: null,
  health: null,
  ready: false,
  msg: "",
  reports: null,
  first: null,
  rpType: "all",
  rpAll: false,
  rpOpen: false,
  rpMsg: "",
  shots: {},
};
const AM_RP_COLS = "id,made_at,owner,type,note,app,screen,taps,width,device,browser,version,has_shot,status,fixed_at";
const AM_ACT = {
  open_game: "Opened the game of",
  view_roster: "Looked at the roster",
  assign_quest: "Assigned a quest to",
  session_note: "Wrote a session note about",
  invite: "Invited",
  export: "Exported the roster",
  reset_password: "Sent a password link to",
  coach_on: "Made a coach of",
  coach_off: "Took the coach role from",
  pack_on: "Turned on an add-on for",
  pack_off: "Turned off an add-on for",
  account_confirm: "Confirmed the email of",
  account_block: "Blocked",
  account_unblock: "Unblocked",
  account_delete: "Deleted the account of",
  backup: "Exported all data",
};
/* An action of the log in plain words. */
function amAction(a) {
  return AM_ACT[a] || String(a || "").replace(/_/g, " ");
}
/* The lines of the log, the newest first: [when, who, what]. */
function amAuditRows(list) {
  return (list || [])
    .slice()
    .sort((a, b) => (a.at < b.at ? 1 : -1))
    .map(r => ({
      at: r.at,
      who: (r.actor_email || "someone") + (r.role ? " (" + r.role + ")" : ""),
      what: amAction(r.action) + (r.target_email ? " " + r.target_email : "") + (r.note ? ": " + r.note : ""),
    }));
}
/* The numbers of the health view: [label, value]. */
function amHealthRows(h) {
  if (!h) return [];
  return [
    ["Accounts", h.accounts],
    ["With a confirmed email", h.confirmed],
    ["New in the last 7 days", h.signups7],
    ["New in the last 30 days", h.signups30],
    ["With a saved game", h.with_game],
    ["With no saved game yet", h.no_game],
    ["Failed saves in the last 7 days", h.fails7],
  ];
}
async function amLoad(sb) {
  try {
    const a = await sb.rpc("admin_audit_list", { n: 200 }),
      h = await sb.rpc("admin_health");
    AM.ready = !a.error && !h.error;
    AM.audit = a.error ? null : a.data || [];
    AM.health = h.error ? null : h.data;
    const r = await sb.from("reports").select(AM_RP_COLS).order("made_at", { ascending: false }).limit(300);
    AM.reports = r.error ? null : r.data || [];
    /* core/firstnum.js: the table of the time to the first number. null while its database file waits. */
    const f = await sb.from("first_numbers").select("id,secs,taps,version,signed").limit(5000);
    AM.first = f.error ? null : f.data || [];
    /* core/firstnum.js: the opens of the link (the first step of the funnel). null while its database file waits. */
    const o = await sb.from("link_opens").select("id,ref").limit(20000);
    AM.opens = o.error ? null : o.data || [];
  } catch (e) {
    report(e, "adminmore.js: amLoad");
    AM.ready = false;
  }
}
function amHTML() {
  const wait = `<p class="muted">This part waits for the database file of 2026-11-24 (supabase/migrations). Run it one time in the Supabase SQL Editor.</p>`,
    A = amAuditRows(AM.audit),
    H = AM.health;
  return (
    amReportsHTML() +
    amFirstHTML() +
    amCjHTML() +
    `<details class="card" style="padding:0 14px"><summary>Health${H && H.fails7 ? ` <span class="pill" style="border-color:#ffb648;color:#ffb648">${H.fails7} failed ${H.fails7 === 1 ? "save" : "saves"}</span>` : ""}</summary><div class="tools">${
      H
        ? `<div class="nums">${amHealthRows(H)
            .map(r => `<span>${esc(r[0])} <b>${esc(r[1])}</b></span>`)
            .join(
              ""
            )}</div><p class="muted">Last save by anyone: ${H.last_save ? new Date(H.last_save).toLocaleString() : "never"}.</p>${
            (H.fails || []).length
              ? `<p><b>Failed saves, the newest first</b></p><ul>${H.fails.map(f => `<li><span class="muted">${new Date(f.at).toLocaleString()}</span> ${esc(f.email || "someone")}: ${esc(f.msg)}</li>`).join("")}</ul>`
              : `<p class="muted">No failed saves on record.</p>`
          }`
        : wait
    }</div></details>` +
    `<details class="card" style="padding:0 14px"><summary>Audit log${AM.audit ? ` <span class="pill">${A.length}</span>` : ""}</summary><div class="tools">${
      AM.audit
        ? A.length
          ? `<p class="muted">Each admin action, and each time a coach or the admin opened the game of another person. The newest first.</p><ul>${A.map(r => `<li><span class="muted">${new Date(r.at).toLocaleString()}</span> ${esc(r.who)}: ${esc(r.what)}</li>`).join("")}</ul>`
          : `<p class="muted">Nothing in the log yet.</p>`
        : wait
    }</div></details>` +
    `<details class="card" style="padding:0 14px"><summary>Backup</summary><div class="tools"><button class="wide" data-a="ambackup">Export all data</button><p class="muted">One file with each account, each saved game and plan, homework, the coach notes, the reports, the card library and the audit log. Keep it somewhere private: it holds real money numbers. The weekly routine is in BACKUPS.md.</p>${AM.msg ? `<p class="ok">${esc(AM.msg)}</p>` : ""}</div></details>`
  );
}
/* TIME TO THE FIRST NUMBER (run CC-1, item 8): the median and the longest one, next to the target. The math is
   fnStats() in core/firstnum.js. games: the saved games of the admin page (S.games). Amber when the median is over
   the target: it needs attention. */
function amFirstHTML(games) {
  if (typeof fnStats !== "function") return "";
  const G1 = games || (typeof S !== "undefined" && S && S.games) || {},
    T = fnStats(fnRows(AM.first, G1)),
    amber = ' style="border-color:#ffb648;color:#ffb648"',
    row = (l, s, t) => `<span>${esc(l)} <b>${esc(fnWords(s))}</b>, ${esc(String(Math.round(t * 10) / 10))} taps</span>`;
  return (
    amFunnelHTML(G1, T) +
    `<details class="card" style="padding:0 14px"><summary>Time to first number${T.n ? ` <span class="pill"${T.late ? amber : ""}>${esc(fnWords(T.medS))}</span>` : ""}</summary><div class="tools"><p class="muted">From the first screen to the first real number (What it is), for each new player. Seconds count only while the page was in view. No personal details: seconds, taps, build version, signed in or not.</p>${
      T.n
        ? `<div class="nums">${row("Median", T.medS, T.medT)}${row("Longest", T.maxS, T.maxT)}<span>Players counted <b>${T.n}</b></span><span>Took over 2 minutes <b>${T.over}</b></span></div><p${T.late ? ' style="color:#ffb648"' : ""}>Target: under 2 minutes.${T.late ? " The median is over it now." : ""}</p>`
        : `<p class="muted">No new player has reached the first number yet. Target: under 2 minutes.</p>`
    }${AM.first ? "" : `<p class="muted">Visitors with no account are not counted yet: that part waits for the database file ${esc(typeof FN_FILE === "string" ? FN_FILE : "")} (supabase/migrations). Players with an account are counted from their saved game.</p>`}</div></details>`
  );
}
/* THE FUNNEL (Nov 29 2026, the marketing pass): opened the link, reached the first number, made an account. Opens:
   link_opens (one a device); first numbers: fnStats (T.n); accounts: the saved games of the admin page. By ref when a
   link had one (?ref=friends). Part of amFirstHTML(). */
function amFunnelHTML(G1, T) {
  try {
    const O = AM.opens,
      acc = Object.keys(G1 || {}).length,
      refs = {};
    (O || []).forEach(r => (refs[r.ref || "(no ref)"] = (refs[r.ref || "(no ref)"] || 0) + 1));
    const pct = (a, b) => (b ? " (" + Math.round((a / b) * 100) + "%)" : "");
    return `<details class="card" style="padding:0 14px"><summary>Funnel: opened, first number, account</summary><div class="tools">${
      O
        ? `<div class="nums"><span>Opened the link <b>${O.length}</b></span><span>Reached the first number <b>${T.n}</b>${esc(pct(T.n, O.length))}</span><span>Made an account <b>${acc}</b>${esc(pct(acc, O.length))}</span></div>${
            Object.keys(refs).length > 1 || !refs["(no ref)"]
              ? `<p class="muted">By link: ${Object.keys(refs)
                  .map(k => esc(k) + " " + refs[k])
                  .join(", ")}</p>`
              : ""
          }<p class="muted">Add ?ref=a-name to a link (for example ${esc(typeof fdLink === "function" ? fdLink("friends") : "?ref=friends")}) to see which link brought people.</p>`
        : `<p class="muted">Opens wait for the database file ${esc(typeof FN_OPEN_FILE === "string" ? FN_OPEN_FILE : "")} (supabase/migrations). Accounts so far: <b>${acc}</b>.</p>`
    }</div></details>`;
  } catch (e) {
    report(e, "adminmore.js: amFunnelHTML");
    return "";
  }
}
/* THE CONFIDENCE AND JOY CHECK (run CC-1, item 18): counts and averages across players. The math is cjStats() in
   core/cjcore.js. games: the saved games of the admin page (S.games). No name, no account, and no number at all
   while fewer than CJ_PLAYERS players answered, so no one person can be picked out. No color: a lower average is
   shown plainly. */
function amCjHTML(games) {
  if (typeof cjStats !== "function") return "";
  const G1 = games || (typeof S !== "undefined" && S && S.games) || {},
    T = cjStats(cjRows(G1)),
    one = v => String(Math.round(v * 10) / 10),
    part = (n, P) =>
      P.first === null
        ? `<span>${esc(n)} <b>fewer than ${CJ_PLAYERS} answers</b></span>`
        : `<span>${esc(n)} at the first check <b>${one(P.first)}</b></span><span>${esc(n)} at the latest check <b>${one(P.last)}</b></span><span>${esc(n)}, players with two checks <b>${P.n2}</b></span>${P.change === null ? "" : `<span>${esc(n)}, their average change <b>${P.change > 0 ? "+" : ""}${one(P.change)}</b></span>`}`;
  return `<details class="card" style="padding:0 14px"><summary>Confidence and joy${T.show ? ` <span class="pill">${T.n} players</span>` : ""}</summary><div class="tools"><p class="muted">Two tap scales, 1 to 10, at the start and then each month. Averages across players only: no name and no account is shown here.</p>${
    T.show
      ? `<div class="nums"><span>Players who answered <b>${T.n}</b></span>${part("Confidence", T.conf)}${part("Joy", T.joy)}</div>`
      : `<p class="muted">Fewer than ${CJ_PLAYERS} players answered so far. Nothing shows until ${CJ_PLAYERS} did, so that no one person can be picked out.</p>`
  }</div></details>`;
}
/* Who made a report: the email of the account, from the list of the admin page. */
function amReportWho(r, users) {
  if (!r.owner) return "A visitor, not signed in";
  const u = (users || []).find(x => x.id === r.owner);
  return u ? u.email : "An account that is gone";
}
/* The section "Reports inbox": the newest first, a filter by type, open the game at that screen, Mark Fixed. */
function amReportsHTML() {
  const users = typeof S !== "undefined" && S.data && S.data.users ? S.data.users : [],
    wait = `<p class="muted" style="overflow-wrap:anywhere">This part waits for the database file of 2026-11-25 (supabase/migrations/${RP_FILE}). Run it one time in the Supabase SQL Editor. Until then, each report stays on the device of the person who made it, and sends itself after.</p>`;
  if (!AM.reports)
    return `<details class="card" style="padding:0 14px"><summary>Reports inbox</summary><div class="tools">${wait}</div></details>`;
  const c = rpCounts(AM.reports),
    rows = rpInbox(AM.reports, AM.rpType, !AM.rpAll),
    f = (k, n) =>
      `<button class="${AM.rpType === k ? "on" : ""}" data-a="amrpf" data-v="${k}" aria-pressed="${AM.rpType === k}">${n} ${c[k]}</button>`;
  return `<details class="card" style="padding:0 14px"${AM.rpOpen ? " open" : ""}><summary>Reports inbox${c.open ? ` <span class="pill" style="border-color:#ffb648;color:#ffb648">${c.open} open</span>` : ` <span class="pill">${c.all}</span>`}</summary><div class="tools">
  <p class="muted">Each report a person sent with the Report button, the newest first. A report holds the screen, the last 3 taps, the device and the app version. It holds no money numbers.</p>
  <div class="seg" style="flex-wrap:wrap" role="group" aria-label="Filter by type">${f("all", "All")}${f("bug", "Bug")}${f("idea", "Idea")}${f("confusing", "Confusing")}</div>
  <button class="wide" data-a="amrpall">${AM.rpAll ? "Hide the fixed ones" : "Show the fixed ones too"}</button>
  ${AM.rpMsg ? `<p class="ok">${esc(AM.rpMsg)}</p>` : ""}
  ${
    rows.length
      ? rows
          .map(r => {
            const href = rpOpenHref(r),
              shot = AM.shots[r.id];
            return `<div class="who" data-rp="${esc(r.id)}"><div class="row" style="margin-top:0"><b>${esc(rpTypeLabel(r.type))}</b><span class="pill">${r.status === "fixed" ? "Fixed" : "Open"}</span><span class="muted">${new Date(r.made_at).toLocaleString()}</span></div>
            <p>${esc(amReportWho(r, users))}, on <b>${esc(r.screen || "a screen")}</b> (${r.app === "web" ? "the web app" : "the game"})</p>
            ${r.note ? `<p style="white-space:pre-wrap">${esc(r.note)}</p>` : `<p class="muted">No note.</p>`}
            <p class="muted">Last taps: ${esc((r.taps || []).join(", ") || "none")}. ${esc(r.device || "Device not known")}, ${esc(r.width || "?")} wide, ${esc(r.browser || "browser not known")}. Version ${esc(r.version || "not known")}.</p>
            ${shot ? `<img src="${esc(shot)}" alt="The picture sent with this report" style="max-width:100%;border:1px solid var(--line);border-radius:8px">` : ""}
            <div class="row">${r.has_shot && !shot ? `<button data-a="amrpshot" data-id="${esc(r.id)}">Show the picture</button>` : ""}${
              href && r.app !== "web"
                ? `<button data-a="amrpopen" data-id="${esc(r.id)}">Open their game at this screen</button>`
                : href
                  ? `<a class="btn" href="${esc(href)}">Open that page</a>`
                  : ""
            }<button data-a="amrpfix" data-id="${esc(r.id)}" data-v="${r.status === "fixed" ? "open" : "fixed"}">${r.status === "fixed" ? "Mark open again" : "Mark Fixed"}</button></div>
            ${r.status !== "fixed" && r.owner ? `<p class="muted">Mark Fixed shows them one note in their game: "${esc(RP_SAID.fixed)}"</p>` : ""}</div>`;
          })
          .join("")
      : `<p class="muted">${c.all ? "Nothing here with this filter." : "No reports yet."}</p>`
  }</div></details>`;
}
async function amReportClick(t, sb) {
  const a = t.dataset.a,
    r = (AM.reports || []).find(x => x.id === t.dataset.id);
  AM.rpOpen = true;
  AM.rpMsg = "";
  if (a === "amrpf") AM.rpType = t.dataset.v;
  else if (a === "amrpall") AM.rpAll = !AM.rpAll;
  else if (a === "amrpshot" && r) {
    const q = await sb.from("reports").select("shot").eq("id", r.id).limit(1);
    if (!q.error && q.data && q.data[0] && rpShotOk(q.data[0].shot)) AM.shots[r.id] = q.data[0].shot;
    else AM.rpMsg = "The picture did not come back. Try again.";
  } else if (a === "amrpfix" && r) {
    const fixed = t.dataset.v === "fixed",
      q = await sb
        .from("reports")
        .update({ status: fixed ? "fixed" : "open", fixed_at: fixed ? new Date().toISOString() : null })
        .eq("id", r.id);
    if (q.error) AM.rpMsg = "That did not save. Try again.";
    else {
      r.status = fixed ? "fixed" : "open";
      AM.rpMsg = fixed
        ? r.owner
          ? "Marked Fixed. They see one note the next time they open their game."
          : "Marked Fixed. This one came with no account, so there is nobody to tell."
        : "Open again.";
    }
  } else if (a === "amrpopen" && r && r.owner) {
    const u = typeof S !== "undefined" && S.data && S.data.users ? S.data.users.find(x => x.id === r.owner) : null;
    try {
      sessionStorage.setItem("su_as", r.owner);
      sessionStorage.setItem("su_as_n", u ? u.email : "");
      sessionStorage.setItem("rp_at", r.screen || "");
    } catch (e) {
      report(e, "adminmore.js: amReportClick");
    }
    location.href = rpOpenHref(r);
  }
}
async function amClick(t, sb) {
  if (/^amrp/.test(t.dataset.a)) return amReportClick(t, sb);
  if (t.dataset.a !== "ambackup") return;
  const r = await sb.rpc("admin_backup");
  if (r.error || !r.data) {
    AM.msg = "The backup did not come back. It waits for the database file of 2026-11-24.";
    return;
  }
  const url = URL.createObjectURL(new Blob([JSON.stringify(r.data, null, 1)], { type: "application/json" })),
    a = document.createElement("a");
  a.href = url;
  a.download = "slam-backup-" + new Date().toISOString().slice(0, 10) + ".json";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  AM.msg = "Saved. " + (r.data.accounts || []).length + " accounts and " + (r.data.games || []).length + " game rows.";
}
