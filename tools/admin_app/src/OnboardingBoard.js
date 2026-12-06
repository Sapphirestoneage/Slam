let lib = [], use = [], sig = "", q = "", sorters = [];
function load() {
  const rows = arr(model().rows);
  const s = JSON.stringify(rows);
  if (s === sig) return;
  sig = s;
  const by = (a, b) => (a.sort_order == null ? 1e9 : a.sort_order) - (b.sort_order == null ? 1e9 : b.sort_order) || String(a.id).localeCompare(String(b.id));
  use = rows.filter((r) => r.enabled).sort(by);
  lib = rows.filter((r) => !r.enabled).sort(by);
}
function card(r, i, inUse) {
  const arrows = !SortableLib;
  const btns = arrows ? (inUse
    ? `<button class="btn small" data-up="${i}" title="Move up">&#8593;</button><button class="btn small" data-down="${i}" title="Move down">&#8595;</button><button class="btn small" data-out="${i}" title="Take out">Take out</button>`
    : `<button class="btn small" data-in="${i}" title="Add">Add</button>`) : "";
  return `<li class="card" data-id="${esc(r.id)}"><span class="num">${i + 1}.</span><span class="txt">` +
    `<div class="lbl" title="${esc(r.label)}">${esc(r.label || r.id)}</div>` +
    `<div class="sub">${esc([r.placement_tab, r.placement_area].filter(Boolean).join(" / "))}${r.what ? " | " + esc(r.what) : ""}</div></span>${btns}</li>`;
}
function render() {
  const total = lib.length + use.length;
  $("#count").textContent = `${use.length} of ${total} in use`;
  $("#nlib").textContent = lib.length; $("#nuse").textContent = use.length;
  $("#how").textContent = SortableLib ? "Drag a question across or up and down. It saves when you let go." : "Tap Add, Take out, or the arrows. It saves right away.";
  const ql = q.trim().toLowerCase();
  $("#lib").innerHTML = lib.map((r, i) => card(r, i, false)).join("");
  $("#use").innerHTML = use.length ? use.map((r, i) => card(r, i, true)).join("") : "";
  if (ql) document.querySelectorAll("#lib .card").forEach((li) => {
    const r = lib.find((x) => x.id === li.dataset.id);
    li.hidden = !((r.label || "") + " " + r.id).toLowerCase().includes(ql);
  });
  sorters.forEach((s) => { try { s.destroy(); } catch (e) {} });
  sorters = [];
  if (SortableLib) {
    const opts = { group: "onboarding", animation: 150, ghostClass: "ghost", delay: 120, delayOnTouchOnly: true, onEnd: fromDom };
    sorters = [SortableLib.create($("#lib"), opts), SortableLib.create($("#use"), opts)];
  }
}
function fromDom() {
  const all = lib.concat(use);
  const pick = (sel) => Array.from(document.querySelectorAll(sel + " .card")).map((li) => all.find((r) => r.id === li.dataset.id)).filter(Boolean);
  use = pick("#use"); lib = pick("#lib");
  save();
}
function save() {
  const rows = use.map((r, i) => ({ id: r.id, enabled: true, sort_order: (i + 1) * 10 }))
    .concat(lib.map((r, i) => ({ id: r.id, enabled: false, sort_order: (use.length + i + 1) * 10 })));
  rows.forEach((x) => { const r = lib.concat(use).find((y) => y.id === x.id); r.enabled = x.enabled; r.sort_order = x.sort_order; });
  fire("onSave", { rows: rows });
  render();
  toast("Saved");
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-up],[data-down],[data-in],[data-out]");
  if (!b) return;
  const d = b.dataset;
  if (d.in != null) { use.push(lib.splice(Number(d.in), 1)[0]); }
  else if (d.out != null) { lib.unshift(use.splice(Number(d.out), 1)[0]); }
  else {
    const i = Number(d.up != null ? d.up : d.down), k = d.up != null ? i - 1 : i + 1;
    if (k < 0 || k >= use.length) return;
    const t = use[i]; use[i] = use[k]; use[k] = t;
  }
  save();
});
$("#q").addEventListener("input", (e) => { q = e.target.value; render(); });
appsmith.onReady(() => {
  load(); render();
  appsmith.onModelChange(() => { const before = sig; load(); if (sig !== before) render(); });
  sortableReady.then(() => render());
});
