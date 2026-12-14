const KINDS = [["number", "One number"], ["bar", "Bars"], ["line", "Line"], ["donut", "Donut"], ["progress", "Progress bar"]];
const KW = { number: "Number", bar: "Bars", line: "Line", donut: "Donut", progress: "Progress" };
const PAL = ["#3f6dff", "#63e0c0", "#ffd27a", "#c9a7ff", "#ffb36b", "#7d9cff"];
let charts = [], sig = "", selId = null, nq = "", want = null, sorter = null;
function load() {
  const s = JSON.stringify(model().charts); if (s === sig) return; sig = s;
  charts = arr(model().charts).map((c) => Object.assign({}, c, { field_ids: arr(typeof c.field_ids === "string" ? JSON.parse(c.field_ids || "[]") : c.field_ids) }));
  if (want) { const c = charts.filter((x) => x.title === want).pop(); if (c) { selId = c.id; want = null; } }
  if (!charts.find((c) => c.id === selId)) selId = charts[0] ? charts[0].id : null;
}
const cur = () => charts.find((c) => c.id === selId);
const numLabel = (id) => { const n = arr(model().numbers).find((x) => x.id === id); return n ? n.label || n.id : id; };
function preview(c) {
  const n = Math.max(1, Math.min(6, c.field_ids.length)), v = [62, 38, 80, 51, 27, 70];
  if (c.kind === "number") return `<svg viewBox="0 0 300 150"><text x="150" y="85" text-anchor="middle" font-size="46" font-weight="700" fill="#f5f8ff">1,234</text><text x="150" y="115" text-anchor="middle" font-size="13" fill="#8fa3e6">${esc(numLabel(c.field_ids[0] || "Your number")).slice(0, 40)}</text></svg>`;
  if (c.kind === "progress") return `<svg viewBox="0 0 300 150"><rect x="20" y="62" width="260" height="22" rx="11" fill="#0b1a47" stroke="#1d3684"/><rect x="20" y="62" width="161" height="22" rx="11" fill="#63e0c0"/><text x="150" y="112" text-anchor="middle" font-size="13" fill="#8fa3e6">62 of 100</text></svg>`;
  if (c.kind === "donut") { let a = 0; const tot = v.slice(0, n).reduce((x, y) => x + y, 0), C = 2 * Math.PI * 45;
    return `<svg viewBox="0 0 300 150"><g transform="translate(150 75) rotate(-90)">` + v.slice(0, n).map((x, i) => { const len = (x / tot) * C, s = `<circle r="45" fill="none" stroke="${PAL[i]}" stroke-width="22" stroke-dasharray="${len - 2} ${C - len + 2}" stroke-dashoffset="${-a}"/>`; a += len; return s; }).join("") + `</g></svg>`; }
  if (c.kind === "line") return `<svg viewBox="0 0 300 150"><line x1="20" y1="130" x2="285" y2="130" stroke="#1d3684"/>` + Array.from({ length: Math.min(n, 3) }, (_, k) => `<polyline fill="none" stroke="${PAL[k]}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" points="${[0, 1, 2, 3, 4, 5].map((i) => `${25 + i * 51},${125 - v[(i + k * 2) % 6] * (0.7 + k * 0.1) - i * 3}`).join(" ")}"/>`).join("") + `</svg>`;
  const bw = Math.min(46, 240 / n - 8);
  return `<svg viewBox="0 0 300 150"><line x1="20" y1="130" x2="285" y2="130" stroke="#1d3684"/>` + v.slice(0, n).map((x, i) => `<rect x="${30 + i * (240 / n) + (240 / n - bw) / 2}" y="${130 - x * 1.3}" width="${bw}" height="${x * 1.3}" rx="4" fill="${PAL[i]}"/>`).join("") + `</svg>`;
}
function renderList() {
  $("#list").innerHTML = charts.length ? charts.map((c) => `<div class="crow ${c.id === selId ? "sel" : ""}" data-id="${esc(c.id)}"><span class="name" title="${esc(c.title)}">${esc(c.title)}</span><span class="pill st-unsure">${KW[c.kind] || c.kind}</span><span class="pill ${c.enabled ? "st-working" : "st-dead"}">${c.enabled ? "On" : "Off"}</span></div>`).join("")
    : `<div class="empty">No charts yet. Type a name above and tap New chart.</div>`;
}
function results() {
  const c = cur(), ql = nq.trim().toLowerCase(), all = arr(model().numbers).filter((n) => !c.field_ids.includes(n.id));
  const hit = (ql ? all.filter((n) => ((n.label || "") + " " + n.id).toLowerCase().includes(ql)) : all).slice(0, 40);
  $("#results").innerHTML = hit.length ? hit.map((n) => `<button data-pick="${esc(n.id)}">${esc(n.label || n.id)}<div class="sub">${esc(n.id)}${n.placement_tab ? " | " + esc(n.placement_tab) : ""}</div></button>`).join("") : `<div class="empty">No number matches.</div>`;
}
function renderEdit() {
  const c = cur();
  if (!c) { $("#edit").innerHTML = `<div class="empty">Tap a chart on the left, or make a new one.</div>`; return; }
  const P = arr(model().places), tabs = Array.from(new Set(P.map((p) => p.tab).filter(Boolean))).sort();
  const areas = Array.from(new Set(P.filter((p) => p.tab === c.placement_tab).map((p) => p.area).filter(Boolean))).sort();
  if (c.placement_area && !areas.includes(c.placement_area)) areas.unshift(c.placement_area);
  const opt = (v, curv, w) => `<option value="${esc(v)}" ${v === (curv || "") ? "selected" : ""}>${esc(w)}</option>`;
  $("#edit").innerHTML =
    `<div class="field"><div class="lab">Name</div><div><input class="box" id="ctitle" value="${esc(c.title)}"><div class="help">It saves when you tap away.</div></div></div>` +
    `<div class="field"><div class="lab">Kind</div><div class="chips">${KINDS.map(([k, w]) => `<button class="btn ${c.kind === k ? "on" : ""}" data-kindv="${k}">${w}</button>`).join("")}</div></div>` +
    `<div class="field"><div class="lab">Looks like</div><div><div class="preview">${preview(c)}</div><div class="help">A sample shape. The real numbers come from the game.</div></div></div>` +
    `<div class="field"><div class="lab">Numbers</div><div><ul class="chosen" id="chosen">${c.field_ids.map((id, i) => `<li data-id="${esc(id)}"><span title="${esc(id)}">${esc(numLabel(id))}</span>${SortableLib ? "" : `<button class="btn small" data-nup="${i}">&#8593;</button>`}<button class="btn small" data-unpick="${esc(id)}">Take out</button></li>`).join("")}</ul>` +
      `<input class="box" id="nq" type="search" placeholder="Search the numbers the game works out" value="${esc(nq)}"><div class="results" id="results"></div><div class="help">Tap a number to add it. ${SortableLib ? "Drag the picked ones to set their order." : ""}</div></div></div>` +
    `<div class="field"><div class="lab">Place</div><div><div class="two"><select class="box" id="ctab">${opt("", c.placement_tab, "No tab yet")}${tabs.map((t) => opt(t, c.placement_tab, t)).join("")}</select>` +
      `<select class="box" id="carea">${opt("", c.placement_area, "No area yet")}${areas.map((a) => opt(a, c.placement_area, a)).join("")}</select></div><div class="help">Pick a tab first. Then pick an area in that tab.</div></div></div>` +
    `<div class="field"><div class="lab">Turned on</div><div class="inline"><button class="sw ${c.enabled ? "on" : ""}" id="cen"></button><span class="muted">${c.enabled ? "On" : "Off"}</span><span class="grow"></span><button class="btn small" data-del="1">Delete this chart</button></div></div>`;
  results();
  if (sorter) { try { sorter.destroy(); } catch (e) {} sorter = null; }
  if (SortableLib && $("#chosen")) sorter = SortableLib.create($("#chosen"), { animation: 150, ghostClass: "ghost", filter: ".btn", preventOnFilter: false,
    onEnd: () => { c.field_ids = Array.from(document.querySelectorAll("#chosen li")).map((li) => li.dataset.id); save(c, "Order saved"); } });
}
function render() {
  if (!Array.isArray(model().charts)) { $("#list").innerHTML = ""; $("#edit").innerHTML = notReady("the charts"); return; }
  renderList(); renderEdit();
}
function save(c, msg) {
  fire("onSave", { id: c.id, title: c.title, kind: c.kind, field_ids: c.field_ids, tab: c.placement_tab || "", area: c.placement_area || "", enabled: !!c.enabled });
  render(); toast(msg || "Saved");
}
function add() {
  const v = ($("#title").value || "").trim(); if (!v) { toast("Type a name first"); return; }
  $("#title").value = ""; want = v; fire("onAdd", { title: v }); toast("Chart added");
}
document.addEventListener("click", (e) => {
  const t = e.target;
  if (t.closest("#add")) { add(); return; }
  const row = t.closest(".crow"); if (row) { selId = row.dataset.id; nq = ""; render(); return; }
  const c = cur(); if (!c) return;
  const k = t.closest("[data-kindv]"); if (k) { c.kind = k.dataset.kindv; save(c, "Kind saved"); return; }
  const p = t.closest("[data-pick]"); if (p) { c.field_ids.push(p.dataset.pick); save(c, "Number added"); return; }
  const u = t.closest("[data-unpick]"); if (u) { c.field_ids = c.field_ids.filter((x) => x !== u.dataset.unpick); save(c, "Taken out"); return; }
  const up = t.closest("[data-nup]"); if (up) { const i = Number(up.dataset.nup); if (i > 0) { const x = c.field_ids[i]; c.field_ids[i] = c.field_ids[i - 1]; c.field_ids[i - 1] = x; save(c, "Order saved"); } return; }
  if (t.closest("#cen")) { c.enabled = !c.enabled; save(c, c.enabled ? "Turned on" : "Turned off"); return; }
  if (t.closest("[data-del]")) ask(`Delete the chart "${c.title}" for good?`, "Delete", () => { charts = charts.filter((x) => x.id !== c.id); selId = null; fire("onDelete", { id: c.id }); load(); render(); toast("Deleted"); });
});
document.addEventListener("input", (e) => { if (e.target.id === "nq") { nq = e.target.value; results(); } });
document.addEventListener("change", (e) => {
  const c = cur(); if (!c) return;
  if (e.target.id === "ctab") { c.placement_tab = e.target.value || null; c.placement_area = null; save(c, "Tab saved. Now pick an area."); }
  if (e.target.id === "carea") { c.placement_area = e.target.value || null; save(c, "Area saved"); }
});
document.addEventListener("focusout", (e) => {
  if (e.target.id !== "ctitle") return;
  const c = cur(), v = e.target.value.trim(); if (!c || !v || v === c.title) return;
  c.title = v; save(c, "Name saved");
});
$("#title").addEventListener("keydown", (e) => { if (e.key === "Enter") add(); });
appsmith.onReady(() => {
  load(); render();
  appsmith.onModelChange(() => { const b = sig; load(); const a = document.activeElement; if (sig !== b && !(a && (a.id === "ctitle" || a.id === "nq"))) render(); });
  sortableReady.then(() => render());
});
