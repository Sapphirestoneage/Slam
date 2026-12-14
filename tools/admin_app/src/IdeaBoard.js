const COLS = [["new", "New"], ["next", "Up next"], ["building", "Building"], ["done", "Done"]];
let items = [], sig = "", openId = null, sorters = [], showDropped = false;
function load() {
  const s = JSON.stringify(model().ideas); if (s === sig) return; sig = s;
  items = arr(model().ideas).map((x) => Object.assign({}, x));
}
const inCol = (st) => items.filter((x) => x.status === st).sort((a, b) => (a.sort_order == null ? 1e9 : a.sort_order) - (b.sort_order == null ? 1e9 : b.sort_order));
const modName = (id) => { const m = arr(model().modules).find((x) => x.id === id); return m ? m.name : ""; };
function card(x) {
  const isOpen = openId === x.id, mods = arr(model().modules);
  return `<li class="idea" data-id="${esc(x.id)}"><div class="ititle" data-open="${esc(x.id)}">${esc(x.title)}</div>` +
    (isOpen ? `<textarea class="box" data-note="${esc(x.id)}" rows="3" placeholder="More about it (you can skip this)">${esc(x.note || "")}</textarea>` +
      `<select class="box" data-mod="${esc(x.id)}"><option value="">No module</option>${mods.map((m) => `<option value="${esc(m.id)}" ${m.id === x.module_id ? "selected" : ""}>${esc(m.name)}</option>`).join("")}</select>` +
      `<div class="help">The note saves when you tap away. The module saves when you pick it.</div>` +
      `<div class="tools">${SortableLib ? "" : COLS.filter((c) => c[0] !== x.status).map((c) => `<button class="btn small" data-to="${c[0]}" data-idea="${esc(x.id)}">To ${c[1]}</button>`).join("")}` +
      `<button class="btn small" data-drop="${esc(x.id)}">${x.status === "dropped" ? "Bring back" : "Drop it"}</button><button class="btn small" data-del="${esc(x.id)}">Delete</button></div>`
      : `<div class="sub">${esc(modName(x.module_id))}${x.note ? (x.module_id ? " | " : "") + "has a note" : ""}</div>`) + `</li>`;
}
function render() {
  if (!Array.isArray(model().ideas)) { $("#cols").innerHTML = `<div style="grid-column:1/-1">${notReady("the ideas")}</div>`; return; }
  $("#how").textContent = SortableLib ? "Drag an idea to another column or up and down. Tap an idea to open it." : "Tap an idea to open it and move it.";
  const dropped = inCol("dropped");
  $("#cols").innerHTML = COLS.map(([k, w]) => { const l = inCol(k); return `<section class="col"><div class="colhead"><h2>${w}</h2><span class="n">${l.length}</span></div><ul class="list" data-col="${k}">${l.map(card).join("")}</ul></section>`; }).join("") +
    (dropped.length ? `<div style="grid-column:1/-1"><button class="btn small" data-showdrop="1">${showDropped ? "Hide" : "Show"} dropped ideas<span class="n">${dropped.length}</span></button>${showDropped ? `<ul class="list" data-col="dropped" style="margin-top:8px">${dropped.map(card).join("")}</ul>` : ""}</div>` : "");
  sorters.forEach((s) => { try { s.destroy(); } catch (e) {} }); sorters = [];
  if (SortableLib) document.querySelectorAll(".list").forEach((ul) => sorters.push(SortableLib.create(ul, { group: "ideas", animation: 150, ghostClass: "ghost",
    delay: 120, delayOnTouchOnly: true, filter: "textarea,select,.btn", preventOnFilter: false, onEnd: saveOrder })));
}
function saveOrder() {
  const rows = [];
  document.querySelectorAll(".list").forEach((ul) => Array.from(ul.querySelectorAll(".idea")).forEach((li, i) => {
    const x = items.find((y) => y.id === li.dataset.id); if (!x) return;
    x.status = ul.dataset.col; x.sort_order = (i + 1) * 10; rows.push({ id: x.id, status: x.status, sort_order: x.sort_order });
  }));
  fire("onOrder", { rows: rows }); render(); toast("Saved");
}
function addIdea() {
  const v = ($("#title").value || "").trim(); if (!v) { toast("Type a few words first"); return; }
  $("#title").value = ""; fire("onAdd", { title: v }); toast("Idea added");
}
function moveTo(x, st) {
  x.status = st; x.sort_order = inCol(st).reduce((m, y) => Math.max(m, y.sort_order || 0), 0) + 10;
  fire("onOrder", { rows: [{ id: x.id, status: x.status, sort_order: x.sort_order }] }); render(); toast("Moved");
}
document.addEventListener("click", (e) => {
  const t = e.target;
  if (t.closest("#add")) { addIdea(); return; }
  if (t.closest("[data-showdrop]")) { showDropped = !showDropped; render(); return; }
  const to = t.closest("[data-to]"); if (to) { moveTo(items.find((y) => y.id === to.dataset.idea), to.dataset.to); return; }
  const dr = t.closest("[data-drop]"); if (dr) { const x = items.find((y) => y.id === dr.dataset.drop); moveTo(x, x.status === "dropped" ? "new" : "dropped"); return; }
  const del = t.closest("[data-del]");
  if (del) { ask("Delete this idea for good?", "Delete", () => { items = items.filter((y) => y.id !== del.dataset.del); fire("onDelete", { id: del.dataset.del }); render(); toast("Deleted"); }); return; }
  const op = t.closest("[data-open]"); if (op) { openId = openId === op.dataset.open ? null : op.dataset.open; render(); }
});
$("#title").addEventListener("keydown", (e) => { if (e.key === "Enter") addIdea(); });
document.addEventListener("focusout", (e) => {
  const id = e.target.dataset && e.target.dataset.note; if (!id) return;
  const x = items.find((y) => y.id === id); if (!x || (x.note || "") === e.target.value.trim()) return;
  x.note = e.target.value.trim(); fire("onSave", { id: x.id, note: x.note, module_id: x.module_id || "" }); toast("Note saved");
});
document.addEventListener("change", (e) => {
  const id = e.target.dataset && e.target.dataset.mod; if (!id) return;
  const x = items.find((y) => y.id === id); x.module_id = e.target.value || null;
  const box = document.querySelector('[data-note="' + id + '"]'); if (box) x.note = box.value.trim();
  fire("onSave", { id: x.id, note: x.note || "", module_id: x.module_id || "" }); toast("Module saved");
});
appsmith.onReady(() => {
  load(); render();
  appsmith.onModelChange(() => { const b = sig; load(); if (sig !== b && !(document.activeElement && document.activeElement.dataset.note)) render(); });
  sortableReady.then(() => render());
});
