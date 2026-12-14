/* ============================================================================
   SLAM the Game: screens/ui-start.js
   PURPOSE     The start of the page. It listens for each tap, each key and each typed value,
               sends a tap to its action through soonTap(), and draws the page the first time.
   OUTPUT      0 functions. It adds three listeners to the document and calls render().
   DEPENDS ON  screens/ui.js and the files before this one. This file was the end of screens/ui.js
               until 2026-12-11: the browser loads it after the last part, in the old order.
   RULES       The same rules as screens/ui.js. Each tap of the game goes through this one handler.
   ========================================================================= */
if (typeof document !== "undefined") {
  document.addEventListener("input", e => {
    const el = e.target;
    if (el.dataset && el.dataset.k && W) W.o[el.dataset.k] = el.value;
  });
  document.addEventListener("click", e => {
    const t = e.target.closest("[data-a]");
    if (!t || t.disabled) return;
    /* ux.js: a fast second tap on a screen that just moved on is dropped (it would answer the next question) */
    if (typeof uxTapDrop === "function" && uxTapDrop()) return;
    const tp = typeof uxTapStart === "function" ? uxTapStart(t.dataset.a) : null;
    if (typeof rcpTapStart === "function") rcpTapStart(); /* receipt.js: the numbers before a move, for its receipt */
    if (typeof fwUsed === "function")
      fwUsed(t.dataset.a, t); /* firstweek.js: a menu row that was used stays in the short menu */
    /* soon.js: runs ACT[name]. A tap with no action, or an action that throws, shows "Coming soon". */
    soonTap(t.dataset.a, t);
    if (tp) uxTapEnd(tp); /* ux.js: Undo after a change of the money */
  });
  document.addEventListener("keydown", e => {
    if ((e.key === "Enter" || e.key === " ") && e.target.matches && e.target.matches("g[data-a]")) {
      e.preventDefault();
      soonTap(e.target.dataset.a, e.target);
    }
  });
  render();
}
