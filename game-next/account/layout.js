/* ============================================================================
   SLAM the Game: account/layout.js
   PURPOSE     Read the live layout that the owner published in the admin app (SLAM Admin), and use it.
               Today the game uses one fact from it: a module that is off hides its rows in the Menu.
   INPUT       The database functions reg_live_v() and reg_live() (supabase/admin/003_publish.sql, the file
               LAY_FILE). The copy on the device (localStorage, the key LAY_KEY). MENU rows (screens/planner.js).
   OUTPUT      Data: LAY_KEY, LAY_FILE, LAY_KEEP. State: LAY. Functions: layCheck, layRead, layOff, laySet,
               layLoad. Parts of functions in other files: layMenu (menuItems in screens/planner.js).
   DEPENDS ON  core/report.js, account/supa.js (SUPA.on, SUPA.sb).
   RULES       The built-in layout of the game is the fallback. With no live release, no database, a
               database that has no such function yet, or an answer in a wrong shape, the game shows what
               it showed before this file. The game only hides a Menu row: it does not move a row and it
               does not change a screen. A row in LAY_KEEP never hides, so a player can always save the
               game, report a bug, read the privacy page and find the way. A row hides only when each
               module that names its screen is off.
   COMPAT      Nothing is kept on a profile. One key on the device: LAY_KEY, the last live layout as text.
   ========================================================================= */
const LAY_KEY = "slam_layout";
const LAY_FILE = "003_publish.sql";
/* The Menu rows that never hide. */
const LAY_KEEP = ["quest", "people", "backup", "themes", "dash", "tuprivacy", "fdshare", "flag", "lock"];
/* live: the live layout, or null. from: "built-in", "device" (the copy on the device) or "database". */
const LAY = { live: null, from: "built-in" };

/* Is this object a live layout? It needs a release number and a list of modules. */
function layCheck(o) {
  return !!o && typeof o === "object" && typeof o.v === "number" && Array.isArray(o.modules);
}
/* The layout from a text, or null when the text is not a layout. */
function layRead(text) {
  try {
    if (!text) return null;
    const o = JSON.parse(text);
    return layCheck(o) ? o : null;
  } catch (e) {
    return null;
  }
}
/* The screens that are off: each screen that a module names, when each module that names it is off. */
function layOff(live) {
  const on = {},
    off = {};
  if (!layCheck(live)) return off;
  live.modules.forEach(m => {
    if (!m || !Array.isArray(m.screens)) return;
    m.screens.forEach(s => {
      if (m.on === false) off[s] = true;
      else on[s] = true;
    });
  });
  Object.keys(on).forEach(s => delete off[s]);
  return off;
}
/* Part of menuItems() in planner.js: the rows without the rows of a module that is off. Only a row that opens
   a screen (the kind "act") can hide. */
function layMenu(items) {
  try {
    if (!LAY.live) return items;
    const off = layOff(LAY.live);
    return items.filter(m => m[2] !== "act" || LAY_KEEP.indexOf(m[1]) >= 0 || !off["screen." + m[1]]);
  } catch (e) {
    report(e, "layout.js: layMenu");
    return items;
  }
}
/* Use this layout from now on. null puts the built-in layout back. */
function laySet(live, from) {
  LAY.live = layCheck(live) ? live : null;
  LAY.from = LAY.live ? from : "built-in";
}
/* At page load: use the copy on the device at once, then ask the database for the number of the live release,
   and get the layout only when the number is new. sb and store are the database and the storage (a test gives
   its own). Each failure is quiet: the game keeps the layout it has. */
async function layLoad(sb, store) {
  try {
    if (!store) return LAY.from;
    const kept = layRead(store.getItem(LAY_KEY));
    if (kept) laySet(kept, "device");
    if (!sb) return LAY.from;
    const v = await sb.rpc("reg_live_v");
    if (!v || v.error) return LAY.from; /* no such function yet, or no network */
    if (v.data == null) {
      /* The database has no live release: the built-in layout. */
      laySet(null);
      store.setItem(LAY_KEY, "");
      return LAY.from;
    }
    if (kept && kept.v === Number(v.data)) return LAY.from;
    const r = await sb.rpc("reg_live");
    if (!r || r.error || !layCheck(r.data)) return LAY.from;
    laySet(r.data, "database");
    store.setItem(LAY_KEY, JSON.stringify(r.data));
    return LAY.from;
  } catch (e) {
    report(e, "layout.js: layLoad");
    return LAY.from;
  }
}
if (typeof window !== "undefined" && typeof localStorage !== "undefined")
  layLoad(typeof SUPA !== "undefined" && SUPA.on ? SUPA.sb : null, localStorage);
