const open = { releases: true };
const TBL = { modules: "Module", reg_modules: "Module", fields: "Field", reg_fields: "Field", flow_steps: "Flow step", reg_flow_steps: "Flow step",
  features: "Feature", reg_features: "Feature", charts: "Chart", reg_charts: "Chart", places: "Tab or area", reg_places: "Tab or area" };
const COL = { enabled: "On or off", sort_order: "Order", placement_tab: "Tab", placement_area: "Area", status: "Status", admin_note: "Note",
  module_id: "Module", admin_label: "Label words", admin_help: "Help words", title: "Title", kind: "Kind", field_ids: "Numbers", new: "New", gone: "Removed" };
const val = (c, v) => (v == null || v === "" ? "empty" : c === "enabled" ? (String(v) === "true" ? "On" : "Off") : c === "status" ? word(v) : String(v));
const when = (s) => { const d = new Date(s); return isNaN(d) ? String(s || "") : d.toLocaleString([], { dateStyle: "medium", timeStyle: "short" }); };
function sec(key, title, n, body) {
  return `<div class="sec ${open[key] ? "open" : ""}"><button class="sec-head" data-head="${key}"><span class="arrow">&#9656;</span>${title}<span class="n">${n}</span></button>` +
    (open[key] ? `<div class="sec-body">${body}</div>` : "") + `</div>`;
}
const diffLine = (r) => `<div class="line"><span>${esc(TBL[r.tbl] || r.tbl)}</span><span title="${esc(r.row_id)}">${esc(r.row_id)}</span><span>${esc(COL[r.col] || r.col)}</span>` +
  `<span title="${esc(val(r.col, r.was) + " to " + val(r.col, r.is_now))}"><span class="was">${esc(val(r.col, r.was))}</span> &rarr; ${esc(val(r.col, r.is_now))}</span></div>`;
const relName = (r) => r.note || (r.auto ? "Saved by itself" : "Save point");
function render() {
  const m = model(), ok = Array.isArray(m.releases);
  if (!ok) { $("#live").hidden = true; $("#what").textContent = ""; $("#body").innerHTML = notReady("the save points"); return; }
  const rel = m.releases, hist = arr(m.history), live = rel.find((r) => r.is_live);
  $("#live").hidden = false;
  $("#live").className = "pill " + (live ? "st-working" : "st-dead");
  $("#live").textContent = live ? "Live now" : "Nothing is live yet";
  $("#what").textContent = "Every change you make is live right away. Players see it the next time they open the game. To undo, go back to a save point.";
  const keepNote = ($("#note") || {}).value || "";
  $("#body").innerHTML =
    `<div class="card"><div class="big">Make a save point</div><div class="pubrow"><div class="notebox"><input class="box" id="note" placeholder="Name it (you can skip this)" value="${esc(keepNote)}"><div class="help">The app also makes a save point by itself, about every 30 minutes while you change things.</div></div>` +
    `<button class="btn on" data-save="1">Save this point</button></div></div>` +
    sec("releases", "Save points", rel.length, rel.length ? rel.map((r) =>
      `<div class="rel"><b>${esc(r.id)}</b><span class="muted">${esc(when(r.made_at))}</span><span class="rnote">${esc(relName(r))}</span>` +
      (r.is_live ? `<span class="pill st-working">Live now</span>` : `<button class="btn small" data-back="${esc(r.id)}">Go back to this</button>`) + `</div>`).join("") +
      `<div class="help">Go back to this: the game looks like it did at that save point. Charts you made later stay.</div>` : `<div class="muted">None yet. Change something and one shows up.</div>`) +
    sec("history", "Every change you made", hist.length, hist.length ? hist.map((r) => diffLine(r).replace(`<div class="line">`, `<div class="line" title="${esc(when(r.at))}">`)).join("") : `<div class="muted">Nothing yet.</div>`);
}
document.addEventListener("click", (e) => {
  const t = e.target;
  const h = t.closest("[data-head]"); if (h) { open[h.dataset.head] = !open[h.dataset.head]; render(); return; }
  if (t.closest("[data-save]")) {
    const note = ($("#note").value || "").trim();
    $("#note").value = ""; fire("onSavePoint", { note: note }); toast("Saved");
    return;
  }
  const b = t.closest("[data-back]");
  if (b) { ask(`Go back to save point ${b.dataset.back}? Players will see that one right away. Where you are now stays in the list, so you can come back.`, "Go back", () => { fire("onGoBack", { id: Number(b.dataset.back) }); toast("Done"); }); }
});
let sig = "";
appsmith.onReady(() => {
  render();
  appsmith.onModelChange(() => { const m = model(), s = JSON.stringify([m.releases, m.changes, m.history]); if (s !== sig) { sig = s; render(); } });
});
