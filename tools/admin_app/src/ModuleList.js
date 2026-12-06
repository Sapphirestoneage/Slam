const ST = ["working", "partial", "broken", "unfinished", "dead", "unsure"];
let filter = "all", q = "", local = {}, sig = "";
const mods = () => arr(model().modules);
function renderFilters() {
  const all = mods(), n = { all: all.length };
  ST.forEach((s) => (n[s] = all.filter((x) => x.status === s).length));
  $("#filters").innerHTML = ["all"].concat(ST).map((s) =>
    `<button class="btn ${filter === s ? "on" : ""}" data-f="${s}">${word(s)}<span class="n">${n[s]}</span></button>`).join("");
}
function renderList() {
  const sel = model().selectedId, ql = q.trim().toLowerCase();
  const rows = mods().filter((x) => (filter === "all" || x.status === filter) &&
    (!ql || (x.name + " " + x.id).toLowerCase().includes(ql)));
  $("#list").innerHTML = rows.length ? rows.map((x) => {
    const on = x.id in local ? local[x.id] : !!x.enabled;
    return `<div class="row ${x.id === sel ? "sel" : ""} ${on ? "" : "off"}" data-id="${esc(x.id)}">` +
      `<span class="name" title="${esc(x.name)}">${esc(x.name)}</span>` +
      `<span class="pill st-${esc(x.status)}">${esc(word(x.status))}</span>` +
      `<button class="sw ${on ? "on" : ""}" data-tog="${esc(x.id)}" title="${on ? "On. Tap to turn off." : "Off. Tap to turn on."}"></button></div>`;
  }).join("") : `<div class="empty">No modules here.</div>`;
}
function render() {
  const s = JSON.stringify(mods());
  if (s !== sig) { sig = s; local = {}; }
  renderFilters(); renderList();
}
document.addEventListener("click", (e) => {
  const f = e.target.closest("[data-f]");
  if (f) { filter = f.dataset.f; renderFilters(); renderList(); return; }
  const t = e.target.closest("[data-tog]");
  if (t) {
    e.stopPropagation();
    const id = t.dataset.tog, m = mods().find((x) => x.id === id);
    const next = !(id in local ? local[id] : !!(m && m.enabled));
    offCheck(id, !next, () => {
      local[id] = next; renderList();
      fire("onToggle", { id: id, enabled: next });
      toast(next ? "Turned on" : "Turned off");
    });
    return;
  }
  const r = e.target.closest(".row");
  if (r) {
    document.querySelectorAll(".row.sel").forEach((x) => x.classList.remove("sel"));
    r.classList.add("sel");
    fire("onSelect", { id: r.dataset.id }, { selectedId: r.dataset.id });
  }
});
$("#q").addEventListener("input", (e) => { q = e.target.value; renderList(); });
appsmith.onReady(() => { render(); appsmith.onModelChange(() => render()); });
