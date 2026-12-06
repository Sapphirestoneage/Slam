const FST = ["live", "hidden", "coming_soon", "dead"];
const F = { tab: "all", stage: "all", who: "all", status: "all" };
const FNAME = { tab: "Tab", stage: "Stage", who: "Who", status: "Status" };
let q = "", openF = null, selId = null, limit = 200, edits = {}, sig = "";
const raw = () => arr(model().fields);
const hasWords = () => Array.isArray(model().words);
const wordsOf = (id) => arr(model().words).find((w) => w.id === id) || {};
const fields = () => raw().map((f) => Object.assign({}, f, hasWords() ? { admin_label: wordsOf(f.id).admin_label || "", admin_help: wordsOf(f.id).admin_help || "" } : {}, edits[f.id] || {}));
const whoList = (f) => String(f.who || "").split(",").map((s) => s.trim()).filter(Boolean);
const valOf = (f, k) => (k === "tab" ? f.placement_tab : k === "stage" ? f.stage : k === "status" ? f.status : null) || "";
function modName(id) { const m = arr(model().modules).find((x) => x.id === id); return m ? m.name : (id || ""); }
function match(f, skip) {
  for (const k of Object.keys(F)) {
    if (k === skip || F[k] === "all") continue;
    if (k === "who") { if (!whoList(f).includes(F.who)) return false; }
    else if (valOf(f, k) !== F[k]) return false;
  }
  const ql = q.trim().toLowerCase();
  return !ql || ((f.label || "") + " " + f.id + " " + modName(f.module_id)).toLowerCase().includes(ql);
}
function options(k) {
  const c = {};
  fields().filter((f) => match(f, k)).forEach((f) => {
    (k === "who" ? whoList(f) : [valOf(f, k)]).forEach((v) => (c[v] = (c[v] || 0) + 1));
  });
  return Object.keys(c).sort().map((v) => [v, c[v]]);
}
const fword = (k, v) => (v === "all" ? "All" : v === "" ? "None" : k === "status" ? word(v) : v);
function renderFilters() {
  $("#fbtns").innerHTML = Object.keys(F).map((k) =>
    `<button class="btn ${openF === k || F[k] !== "all" ? "on" : ""}" data-fk="${k}">${FNAME[k]}:<span class="v">${esc(fword(k, F[k]))}</span> &#9662;</button>`).join("") +
    (Object.values(F).some((v) => v !== "all") ? `<button class="btn" data-clear="1">Clear filters</button>` : "");
  const box = $("#fopts");
  if (!openF) { box.hidden = true; box.innerHTML = ""; return; }
  box.hidden = false;
  const list = options(openF), total = fields().filter((f) => match(f, openF)).length;
  box.innerHTML = `<button class="btn ${F[openF] === "all" ? "on" : ""}" data-fv="all">All<span class="n">${total}</span></button>` +
    list.map(([v, n]) => `<button class="btn ${F[openF] === v ? "on" : ""}" data-fv="${esc(v)}">${esc(fword(openF, v))}<span class="n">${n}</span></button>`).join("");
}
function renderTable() {
  const rows = fields().filter((f) => match(f));
  $("#count").textContent = `Showing ${Math.min(rows.length, limit)} of ${rows.length} (${raw().length} in all)`;
  const head = `<div class="tr th"><span>Question</span><span>Module</span><span>Tab and area</span><span>Stage</span><span>Who</span><span>Status</span><span>On</span></div>`;
  $("#table").innerHTML = head + (rows.length ? rows.slice(0, limit).map((f) =>
    `<div class="tr td ${f.id === selId ? "sel" : ""}" data-id="${esc(f.id)}">` +
    `<span><div class="lbl" title="${esc(f.label)}">${esc(f.admin_label || f.label || f.id)}</div><div class="sub">${esc(f.id)}</div></span>` +
    `<span title="${esc(modName(f.module_id))}">${esc(modName(f.module_id)) || '<span class="muted">None</span>'}</span>` +
    `<span title="${esc((f.placement_tab || "") + " / " + (f.placement_area || ""))}"><div>${esc(f.placement_tab || "None")}</div><div class="sub">${esc(f.placement_area || "")}</div></span>` +
    `<span>${esc(f.stage || "")}</span><span title="${esc(f.who)}">${esc(whoList(f).join(", "))}</span>` +
    `<span><span class="pill st-${esc(f.status)}">${esc(word(f.status))}</span></span>` +
    `<span><span class="dot ${f.enabled ? "on" : ""}" title="${f.enabled ? "On" : "Off"}"></span></span></div>`).join("")
    : `<div class="empty">No fields match.</div>`) +
    (rows.length > limit ? `<div class="more"><button class="btn" data-more="1">Show more</button></div>` : "");
}
function sel(o, v, cur, label) { return `<option value="${esc(v)}" ${v === cur ? "selected" : ""}>${esc(label)}</option>`; }
function renderPanel() {
  const p = $("#panel"), f = fields().find((x) => x.id === selId);
  if (!f) { p.hidden = true; p.innerHTML = ""; return; }
  p.hidden = false;
  const all = fields();
  const tabs = Array.from(new Set(all.map((x) => x.placement_tab).filter(Boolean))).sort();
  const areas = Array.from(new Set(all.filter((x) => x.placement_tab === f.placement_tab).map((x) => x.placement_area).filter(Boolean))).sort();
  if (f.placement_area && !areas.includes(f.placement_area)) areas.unshift(f.placement_area);
  const mods = arr(model().modules);
  p.innerHTML =
    `<div class="phead"><h2>${esc(f.label || f.id)}</h2><button class="btn small" data-close="1">Close</button></div>` +
    `<div class="pid">${esc(f.id)}${f.what ? " | " + esc(f.what) : ""}${f.io ? " | " + esc(f.io) : ""}</div>` +
    `<div><div class="plab">Module</div><select class="box" id="pmod">${sel(0, "", f.module_id || "", "None")}${mods.map((m) => sel(0, m.id, f.module_id || "", m.name)).join("")}</select></div>` +
    `<div><div class="plab">Tab</div><select class="box" id="ptab">${sel(0, "", f.placement_tab || "", "None")}${tabs.map((t) => sel(0, t, f.placement_tab || "", t)).join("")}</select></div>` +
    `<div><div class="plab">Area</div><select class="box" id="parea">${sel(0, "", f.placement_area || "", "None")}${areas.map((a) => sel(0, a, f.placement_area || "", a)).join("")}</select><div class="help">Pick a tab first. Then pick an area in that tab.</div></div>` +
    `<div><div class="plab">Turned on</div><div class="inline"><button class="sw ${f.enabled ? "on" : ""}" id="pen"></button><span class="muted">${f.enabled ? "On" : "Off"}</span></div></div>` +
    `<div><div class="plab">Status</div><div class="chips">${FST.map((s) => `<button class="btn ${f.status === s ? "on" : ""}" data-pst="${s}">${word(s)}</button>`).join("")}</div></div>` +
    (hasWords() ? `<div><div class="plab">Your words for the label</div><input class="box" id="plabel" value="${esc(f.admin_label)}" placeholder="${esc(f.label || "")}">` +
      `<div class="help">Leave it empty to keep the game's own words.</div></div>` +
      `<div><div class="plab">Your words for the help line</div><textarea class="box" id="phelp" rows="2" placeholder="The small line under the question">${esc(f.admin_help)}</textarea>` +
      `<div class="help">These two save when you tap away.</div></div>` : "") +
    `<div class="help">Every other change saves as soon as you tap it.</div>`;
}
function setEdit(id, o) { edits[id] = Object.assign({}, edits[id] || {}, o); renderTable(); renderPanel(); }
function render() {
  const s = JSON.stringify([raw(), model().words]);
  if (s !== sig) { sig = s; edits = {}; }
  renderFilters(); renderTable();
  const a = document.activeElement;
  if (!a || (a.id !== "plabel" && a.id !== "phelp")) renderPanel();
}
document.addEventListener("click", (e) => {
  const t = e.target;
  const fk = t.closest("[data-fk]"); if (fk) { openF = openF === fk.dataset.fk ? null : fk.dataset.fk; renderFilters(); return; }
  const fv = t.closest("[data-fv]"); if (fv) { F[openF] = fv.dataset.fv; openF = null; limit = 200; renderFilters(); renderTable(); return; }
  if (t.closest("[data-clear]")) { Object.keys(F).forEach((k) => (F[k] = "all")); openF = null; renderFilters(); renderTable(); return; }
  if (t.closest("[data-more]")) { limit += 200; renderTable(); return; }
  if (t.closest("[data-close]")) { selId = null; renderTable(); renderPanel(); return; }
  const f = fields().find((x) => x.id === selId);
  if (f && t.closest("#pen")) { const v = !f.enabled; setEdit(f.id, { enabled: v }); fire("onEnabled", { id: f.id, enabled: v }); toast(v ? "Turned on" : "Turned off"); return; }
  const ps = t.closest("[data-pst]");
  if (f && ps) { setEdit(f.id, { status: ps.dataset.pst }); fire("onStatus", { id: f.id, status: ps.dataset.pst }); toast("Status saved"); return; }
  const row = t.closest(".td");
  if (row) { selId = row.dataset.id; renderTable(); renderPanel(); }
});
document.addEventListener("change", (e) => {
  const f = fields().find((x) => x.id === selId); if (!f) return;
  const v = e.target.value;
  if (e.target.id === "pmod") { setEdit(f.id, { module_id: v || null }); fire("onModule", { id: f.id, module_id: v }); toast("Module saved"); }
  if (e.target.id === "ptab") { setEdit(f.id, { placement_tab: v || null, placement_area: null }); fire("onPlacement", { id: f.id, tab: v, area: "" }); toast("Tab saved. Now pick an area."); }
  if (e.target.id === "parea") { setEdit(f.id, { placement_area: v || null }); fire("onPlacement", { id: f.id, tab: f.placement_tab || "", area: v }); toast("Area saved"); }
});
$("#q").addEventListener("input", (e) => { q = e.target.value; limit = 200; renderTable(); if (openF) renderFilters(); });
document.addEventListener("focusout", (e) => {
  if (e.target.id !== "plabel" && e.target.id !== "phelp") return;
  const f = fields().find((x) => x.id === selId); if (!f) return;
  const label = ($("#plabel") || {}).value || "", help = ($("#phelp") || {}).value || "";
  if (label.trim() === (f.admin_label || "") && help.trim() === (f.admin_help || "")) return;
  edits[f.id] = Object.assign({}, edits[f.id] || {}, { admin_label: label.trim(), admin_help: help.trim() });
  fire("onWords", { id: f.id, label: label.trim(), help: help.trim() }); toast("Words saved");
});
appsmith.onReady(() => { render(); appsmith.onModelChange(() => render()); });
