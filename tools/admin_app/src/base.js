const WORD = {
  all: "All", working: "Working", partial: "Partial", broken: "Broken", unfinished: "Unfinished",
  dead: "Dead", unsure: "Unsure", live: "Live", hidden: "Hidden", coming_soon: "Coming soon"
};
const word = (s) => WORD[s] || (s == null || s === "" ? "None" : String(s));
const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const $ = (s) => document.querySelector(s);
const model = () => appsmith.model || {};
const arr = (x) => (Array.isArray(x) ? x : []);
// Send an event to Appsmith. The data goes in the event (as p) and in the model (as last), so the handler can read either.
function fire(name, p, extra) {
  appsmith.updateModel(Object.assign({ last: p }, extra || {}));
  appsmith.triggerEvent(name, { p: p });
}
function toast(msg) {
  let t = $(".toast");
  if (!t) { t = document.createElement("div"); t.className = "toast"; document.body.appendChild(t); }
  t.textContent = msg; t.classList.add("show");
  clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove("show"), 1400);
}
// SortableJS from a CDN. If it can not load, the widget shows up and down buttons instead.
let SortableLib = null;
const sortableReady = import("https://cdn.jsdelivr.net/npm/sortablejs@1.15.2/+esm")
  .then((m) => { SortableLib = m.default || m.Sortable || null; return SortableLib; })
  .catch(() => null);
// Ask before a risky tap. It shows a bar at the bottom with two buttons.
function ask(text, yesWord, onYes) {
  let b = $(".askbar");
  if (!b) { b = document.createElement("div"); b.className = "askbar"; document.body.appendChild(b); }
  b.innerHTML = `<div class="asktext">${esc(text)}</div><div class="askbtns"><button class="btn" data-ask="no">Keep it</button><button class="btn on" data-ask="yes">${esc(yesWord)}</button></div>`;
  b.hidden = false;
  b.onclick = (e) => {
    const t = e.target.closest("[data-ask]"); if (!t) return;
    e.stopPropagation(); b.hidden = true;
    if (t.dataset.ask === "yes") onYes();
  };
}
const notReady = (what) => `<div class="empty">Loading ${what}.<div class="help">If this stays, run the file 003_publish.sql in Supabase first. The README says how.</div></div>`;
// Before a module goes off: say which other modules need it (model.needs maps a module id to their names).
function offCheck(id, turningOff, go) {
  const who = arr((model().needs || {})[id]);
  if (!turningOff || !who.length) return go();
  const names = who.slice(0, 4).join(", ") + (who.length > 4 ? " and " + (who.length - 4) + " more" : "");
  ask(`${who.length === 1 ? "1 other module needs" : who.length + " other modules need"} this one: ${names}. Turn it off anyway?`, "Turn it off", go);
}
