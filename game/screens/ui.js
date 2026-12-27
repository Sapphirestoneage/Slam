/* ============================================================================
   SLAM the Game: screens/ui.js
   PURPOSE     The base of the interface: the saved game (G), load() and save(), the active
               profile C(), and the words for money (money, signed, esc, nice). The main
               screens are in the files that the browser loads right after this one, in this
               order: ui-themes.js, ui-parts.js, ui-home.js, ui-money.js, ui-sheet.js,
               ui-setup.js, ui-month.js, ui-payday.js, ui-sheets.js, ui-render.js,
               ui-actions.js, ui-actions-forms.js, ui-wins.js, ui-livefixes.js, ui-frames.js,
               ui-routines.js, ui-rates.js, ui-statements.js, ui-moneytype.js, ui-time.js,
               ui-someday.js, ui-timeledger.js, ui-paygoals.js, ui-panels.js, ui-life.js,
               ui-machine.js.
   INPUT       The saved game in the storage of the browser (the key KEY).
   OUTPUT      5 functions (fresh, load, save, saveQuiet, saveBase) and the names KEY, $,
               roughOn, money, signed, esc, nice, clone, G, W, C.
   DEPENDS ON  core/report.js, account/supa.js, core/engine.js, account/gate.js.
   RULES       Plain words first. One next step that glows. One ledger that all screens
               read. Until 2026-12-11 this file held all the main screens (6,726 lines). The
               code did not change when it was cut: each part is a run of whole lines of the
               old file, in the old order.
   ========================================================================= */
const KEY = "slamgame4";
const $ = s => document.querySelector(s);
/* Rough numbers (features/enough.js, the one switch G.rough): a range in place of every exact amount. Display only. */
const roughOn = () => !!(G && G.rough && typeof enRough === "function");
const money = n =>
  roughOn() ? enRough(n) || "$0" : (n < 0 ? "-" : "") + "$" + Math.round(Math.abs(n)).toLocaleString();
const signed = n =>
  roughOn()
    ? (n >= 0 ? "+" : "") + (enRough(n) || "$0")
    : (n >= 0 ? "+" : "-") + "$" + Math.round(Math.abs(n)).toLocaleString();
const esc = s =>
  String(s == null ? "" : s).replace(/[&<>"]/g, m => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[m]);
const nice = s => parseISO(s).toLocaleDateString(undefined, { month: "short", day: "numeric" });
const clone = x => JSON.parse(JSON.stringify(x));
function fresh() {
  return {
    v: 4,
    chars: sampleChars(todayISO()),
    active: 0,
    house: { share: "No one" },
    gamer: false,
    coachDiary: true,
    flags: [],
    rpTold: [],
    demo: true,
  };
}
function load() {
  try {
    const s = localStorage.getItem(KEY);
    if (!s) return null;
    const g = JSON.parse(s);
    if (!(g && g.chars && g.chars.length)) return null;
    g.chars = g.chars.map(migrate);
    return g;
  } catch (e) {
    return null;
  }
}
/* SAVE THE GAME.
   save() is the full function. It calls each part by name.
   saveQuiet() saves and shows no "Saved" mark. ux.js uses it for its own notes.
   saveBase() writes the game to the browser storage. */
function save() {
  if (typeof saveCoachMark === "function") saveCoachMark(); /* supa.js: the admin changed the game of a player */
  if (typeof saveBackSnap === "function") saveBackSnap(); /* back.js: keep the numbers of today for the card */
  saveQuiet();
  if (typeof saveFlash === "function") saveFlash(); /* ux.js: show "Saved" for a moment */
}
function saveQuiet() {
  dbWatch(C()); /* engine-life.js: the payment of a debt that is gone, when the spending changed after it */
  if (typeof saveStamp === "function") saveStamp(); /* cloud.js: record the time of the save */
  saveBase();
  if (typeof clQueue === "function") clQueue(); /* cloud.js: send the game to the account a moment later */
  if (typeof duoQueue === "function") duoQueue(); /* duo.js: a shared plan goes to the other phone */
}
function saveBase() {
  try {
    localStorage.setItem(KEY, JSON.stringify(G));
  } catch (e) {
    report(e, "ui.js: saveBase");
  }
}
let G = load() || fresh(),
  tab = "home",
  MP = { r: null, t: null },
  mapMode = "orbit",
  SH = null,
  W = null,
  D = null,
  openUnf = false,
  MQ = [],
  MSUM = [];
const C = () => G.chars[G.active];
