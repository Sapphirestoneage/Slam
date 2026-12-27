/* ============================================================================
   SLAM the Game: account/roles.js
   PURPOSE     Roles and hats. One login has up to three hats: Player (the game), Coach (coach.html)
               and Admin (admin.html). The control "switch hat" shows only the hats that the account
               has. This file also writes the lines of the audit log and reports a failed save. The
               game, the coach page and the admin page all load it.
   INPUT       SUPA (account/supa.js): on, sb, uid. The database functions my_roles, is_admin,
               is_coach, audit_write and the table save_failures
               (supabase/migrations/20261124170000_roles_audit_coach.sql).
   OUTPUT      Functions: roRoles, roHatsHTML, roAudit, roSaveFail, roLoad, menuSheetHats, roCan, roMenuOk,
               roGuardTo. Actions
               (ACT), in the game only: hat. State: ROLES.
   DEPENDS ON  core/report.js, account/supa.js.
   RULES       The database decides who is a coach or the admin. This file only decides what to show.
               A page for a role that the account does not have shows nothing and can change nothing.
               When the database functions are not there yet, each call fails quietly and the game
               works as before.
   ========================================================================= */
const ROLES = { admin: false, coach: false, known: false };
const RO_HATS = [
  ["player", "Player", "./"],
  ["coach", "Coach", "./coach.html"],
  ["admin", "Admin", "./admin.html"],
];
/* The menu rows that belong to a role. A player never sees them (UX pass, phase 2). */
const RO_ONLY = { session: "coach", built: "admin", testkit: "admin", thinkaloud: "admin" };
/* Can an account with roles r use a part for the role "need"? The admin has each role. */
function roCan(need, r) {
  r = r || ROLES;
  if (!need || need === "player") return true;
  if (need === "coach") return !!(r.coach || r.admin);
  return need === "admin" ? !!r.admin : false;
}
/* Can the account see the menu row with this action? */
function roMenuOk(act, r) {
  return roCan(RO_ONLY[act], r);
}
/* The route guard of the coach page and the admin page: null when the account has the role, else the
   address of Home. The page goes there at once. */
function roGuardTo(need, r) {
  return roCan(need, r) ? null : "./";
}
/* The hats of an account: Player always, Coach and Admin when the account has the role. */
function roRoles(r) {
  r = r || ROLES;
  return RO_HATS.filter(h => h[0] === "player" || r[h[0]]);
}
/* The control "switch hat". With one hat only, there is nothing to switch, and it shows nothing.
   cur is the hat of this page. link is true on the coach page and the admin page (plain links). */
function roHatsHTML(cur, r, link) {
  const hats = roRoles(r);
  if (hats.length < 2) return "";
  return `<div class="hats" role="group" aria-label="Switch hat"><span class="tiny muted hatlbl">Switch hat</span><span class="seg">${hats
    .map(h =>
      link
        ? `<a class="hat ${h[0] === cur ? "on" : ""}" href="${h[2]}" ${h[0] === cur ? 'aria-current="page"' : ""}>${h[1]}</a>`
        : `<button class="${h[0] === cur ? "on" : ""}" data-a="hat" data-v="${h[0]}" ${h[0] === cur ? 'aria-current="page"' : ""}>${h[1]}</button>`
    )
    .join("")}</span></div>`;
}
/* Ask the database which roles this account has. sb is a Supabase client. */
async function roLoad(sb) {
  try {
    let r = await sb.rpc("my_roles");
    if (r.error || !r.data) {
      /* before the migration: the two older functions */
      const a = await sb.rpc("is_admin"),
        c = await sb.rpc("is_coach");
      r = { data: { admin: a.data === true, coach: c.data === true } };
    }
    ROLES.admin = !!r.data.admin;
    ROLES.coach = !!r.data.coach;
    ROLES.known = true;
  } catch (e) {
    report(e, "roles.js: roLoad");
  }
  return ROLES;
}
/* One line in the audit log. It never stops the action that called it. */
async function roAudit(sb, act, target, note) {
  try {
    const r = await sb.rpc("audit_write", { act, tgt: target || null, nt: note || null });
    return !r.error;
  } catch (e) {
    report(e, "roles.js: roAudit");
    return false;
  }
}
/* Tell the admin that a save to the account failed. One line for each kind of failure in a visit. */
const RO_FAIL = {};
function roSaveFail(e) {
  try {
    const msg = String((e && (e.message || e.code)) || e || "unknown").slice(0, 200);
    if (RO_FAIL[msg] || typeof SUPA === "undefined" || !SUPA.on || !SUPA.sb || !SUPA.uid) return;
    RO_FAIL[msg] = 1;
    SUPA.sb
      .from("save_failures")
      .insert({ user_id: SUPA.me || SUPA.uid, msg })
      .then(
        () => {},
        () => {}
      );
  } catch (x) {
    report(x, "roles.js: roSaveFail");
  }
}
/* Part of menuSheet() in planner.js. The control "switch hat" at the top of the menu, for a coach or the admin. */
function menuSheetHats(h) {
  const hats = roHatsHTML("player", ROLES, false);
  if (!hats) return h;
  const i = h.indexOf('<div class="stack">');
  return i >= 0 ? h.slice(0, i) + hats + h.slice(i) : hats + h;
}
/* PICK YOUR COACH (Eli, 2026-12-13). A player sees the coaches who put themselves on the list, by the name the
   coach gave, and ties themselves to one of them, or leaves one. The database functions are coach_directory,
   pick_coach and leave_coach (supabase/migrations/20261213160000_pick_your_coach.sql). An invite link from a coach
   still works as before. */
const CPK = { list: null, wait: false, missing: false, msg: "" };
/* True only when the answer says that the function or the column is not there. A lost connection is not that. */
function roMissing(e) {
  return /PGRST20[245]|42883|42703|42P01|does not exist|could not find/i.test(
    ((e && e.code) || "") + " " + ((e && e.message) || "")
  );
}
/* The list in two parts: the coaches of this player, then the other coaches of the list. */
function cpkParts(list) {
  const L = (list || []).map(x => ({ coach: x.coach, name: x.name || "Your coach", mine: !!x.mine }));
  return { mine: L.filter(x => x.mine), others: L.filter(x => !x.mine) };
}
/* Part of suAcctSheet() in supa.js. The row that opens the sheet. */
function acctCoachRow() {
  return `<button class="rowbtn" data-a="coachpick"><span><b>Pick your coach</b><div class="tiny muted">Choose a coach from the list, or leave one</div></span><span class="caret"><i class="chev" aria-hidden="true"></i></span></button>`;
}
function cpkSheet() {
  const P = cpkParts(CPK.list),
    row = (x, mine) =>
      `<div class="tile row between" style="gap:8px"><span><b>${esc(x.name)}</b>${mine ? `<div class="tiny muted">Your coach</div>` : ""}</span><button class="${mine ? "ghost" : "primary"} slim" data-a="${mine ? "cpkleave" : "cpkpick"}" data-v="${esc(x.coach)}">${mine ? "Leave" : "Pick"}</button></div>`;
  return (
    head("Your account", "Pick your coach") +
    `<div class="small muted">A coach you pick sees your game only while "Share with my coach" is on. You can leave a coach at any time.</div>` +
    (CPK.wait
      ? `<div class="tile small">${CPK.missing ? "Picking a coach from a list isn't on yet. An invite link from your coach works now." : "The list of coaches did not load."}</div>` +
        (CPK.missing ? "" : `<button class="ghost" data-a="coachpick">Try again</button>`)
      : CPK.list === null
        ? `<div class="small muted">Looking for coaches…</div>`
        : (P.mine.length ? P.mine.map(x => row(x, true)).join("") : "") +
          (P.others.length
            ? `<b class="small">Coaches you can pick</b>` + P.others.map(x => row(x, false)).join("")
            : `<div class="tile small">${P.mine.length ? "No other coach is on the list now." : "No coach is on the list yet. A coach can also send you an invite link."}</div>`)) +
    (CPK.msg ? `<div class="small" style="color:var(--good)">${esc(CPK.msg)}</div>` : "")
  );
}
async function cpkLoad() {
  try {
    const r = await SUPA.sb.rpc("coach_directory");
    CPK.wait = !!r.error;
    CPK.missing = roMissing(r.error);
    CPK.list = r.error ? [] : r.data || [];
  } catch (e) {
    report(e, "roles.js: cpkLoad");
    CPK.wait = true;
    CPK.missing = roMissing(e);
    CPK.list = [];
  }
  if (typeof W !== "undefined" && W && W.kind === "coachpick") drawSheet();
}
async function cpkDo(fn, id, msg) {
  try {
    const r = await SUPA.sb.rpc(fn, { c: id });
    CPK.msg = r.error ? "That did not work. Try again." : msg;
  } catch (e) {
    report(e, "roles.js: cpkDo");
    CPK.msg = "That did not work. Try again.";
  }
  await cpkLoad();
}
/* On the coach page: the switch "Let players pick you", with the name that players see. RO_LIST_OFF: what the coach
   reads only when the answer says that the list is not there; RO_LIST_LOST: when it did not answer. */
const RO_LIST_OFF = "Picking a coach from a list isn't on yet. Your invite link works now.";
const RO_LIST_LOST = "Your place on the list did not load. Open this page again to try once more.";
/* NO CALLER IN THIS REPOSITORY. Keep this function: account/coachpage.js calls it on coach.html, which the map does not read. */
function roListingHTML(L) {
  if (!L || L.wait)
    return `<details class="card"><summary>Let players pick you</summary><div class="inner"><p class="muted">${L && L.missing ? RO_LIST_OFF : RO_LIST_LOST}</p></div></details>`;
  return `<details class="card"${L.open ? " open" : ""}><summary>Let players pick you${L.listed ? ` <span class="pill">On</span>` : ""}</summary><div class="inner"><p class="muted">Off by default. When it is on, a player sees this name in the game under My account, then Pick your coach. Players never see your email.</p><label for="lname">The name players see</label><input id="lname" type="text" maxlength="60" value="${String(L.display || "").replace(/[&<>"]/g, "")}"><div class="row"><button class="${L.listed ? "" : "primary"}" data-a="liston">${L.listed ? "Save the name" : "Show me on the list"}</button>${L.listed ? `<button data-a="listoff">Take me off the list</button>` : ""}</div></div></details>`;
}
if (typeof kitScreen === "function")
  kitScreen(
    "coachpick",
    "Pick your coach",
    "The coaches who are on the list, by the name each one gave.",
    "A coach you pick sees your game only while you share it."
  );
/* In the game: load the roles after sign-in, and wire the action. */
(function () {
  if (typeof window === "undefined" || typeof SUPA === "undefined" || !SUPA.on || !SUPA.ready) return;
  SUPA.ready.then(() => {
    if (SUPA.uid) roLoad(SUPA.sb);
  });
})();
if (typeof ACT !== "undefined")
  Object.assign(ACT, {
    coachpick: () => {
      CPK.list = null;
      CPK.msg = "";
      W = { kind: "coachpick" };
      sheet(cpkSheet);
      if (typeof SUPA !== "undefined" && SUPA.on && SUPA.sb) cpkLoad();
      else {
        CPK.list = [];
        CPK.wait = true;
        CPK.missing = false;
        drawSheet();
      }
    },
    cpkpick: t =>
      cpkDo("pick_coach", t.dataset.v, "Picked. Your coach sees your game while Share with my coach is on."),
    cpkleave: t => cpkDo("leave_coach", t.dataset.v, "You left that coach."),
    hat: t => {
      const h = RO_HATS.find(x => x[0] === t.dataset.v);
      if (h && h[0] !== "player" && typeof location !== "undefined") location.href = h[2];
    },
  });
